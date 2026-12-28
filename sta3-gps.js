/* MoDa : STA III, mini-carte façon GTA et GPS (personnels : rien n'est envoyé à Firebase). */
const W = 16000, D = 11333, CLE = "moda-sta3-gps";
const CHOIX = {
  visible: ["Mini-carte", [[true, "Affichée"], [false, "Cachée"]]],
  taille: ["Taille", [[0, "Petite"], [1, "Moyenne"], [2, "Grande"]]],
  zoom: ["Zoom", [["auto", "Auto"], [120, "Près"], [300, "Moyen"], [900, "Loin"]]],
  tourne: ["Sens", [[true, "Suit la vue"], [false, "Nord en haut"]]],
  couleur: ["Itinéraire", [["#b64dff", "Violet"], ["#ffd21f", "Jaune"], ["#25d5ff", "Bleu"], ["#ff2d87", "Rose"]]],
  voix: ["Voix", [[false, "Coupée"], [true, "Activée"]]]
};
const TAILLES = [[128, 92], [156, 112], [196, 140]];
// le centre réel des lieux (les étiquettes de la carte sont parfois à côté de la ville)
const CENTRES = { "NÉON BAY": [9933, 5600], "PORT ROUILLE": [6533, 9000], "MARAIS DU CAÏMAN": [3200, 7667], "SAINT-AMBRE": [2400, 5867], "VAL-CORAIL": [9600, 2400], "CARREFOUR-LES-PINS": [6400, 6133], "MONTS BRÛLÉS": [4000, 4933], "AÉRODROME SUD-VENT": [8050, 3290], "ÎLE FLAMANT": [14067, 4000], "LES CAYES PERDUES": [12200, 9573] };

// réseau routier : les points proches de deux voies différentes sont reliés (carrefours)
export function graphe(voies) {
  const X = [], Z = [], liens = [], voie = [], cases = new Map(), bouts = [];
  const lier = (a, b) => { const d = Math.hypot(X[a] - X[b], Z[a] - Z[b]); liens[a].push([b, d]); liens[b].push([a, d]); };
  voies.forEach((pts, v) => pts.forEach(([x, z], k) => {
    const n = X.push(x) - 1; Z.push(z); liens.push([]); voie.push(v);
    if (k) lier(n - 1, n);
    if (!k || k === pts.length - 1) bouts.push(n);
  }));
  const C = 24, cle = (i, j) => i * 100000 + j;
  X.forEach((x, n) => { const k = cle(Math.floor(x / C), Math.floor(Z[n] / C)); if (!cases.has(k)) cases.set(k, []); cases.get(k).push(n); });
  const autour = (n, rayon) => { // le point le plus proche de chaque autre voie
    const best = new Map(), i = Math.floor(X[n] / C), j = Math.floor(Z[n] / C);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const m of cases.get(cle(i + a, j + b)) || []) {
      const d = Math.hypot(X[m] - X[n], Z[m] - Z[n]);
      if (voie[m] !== voie[n] && d <= rayon && (!best.has(voie[m]) || d < best.get(voie[m])[1])) best.set(voie[m], [m, d]);
    }
    for (const [m] of best.values()) lier(n, m);
  };
  X.forEach((_, n) => autour(n, 11));
  bouts.forEach(n => autour(n, 24));
  return { X, Z, liens };
}

export function chemin({ X, Z, liens }, depart, arrivee) { // A*
  const proche = ([x, z]) => { let n = 0, best = Infinity; for (let i = 0; i < X.length; i++) { const d = (X[i] - x) ** 2 + (Z[i] - z) ** 2; if (d < best) { best = d; n = i; } } return n; };
  const a = proche(depart), b = proche(arrivee), cout = new Float64Array(X.length).fill(Infinity), avant = new Int32Array(X.length).fill(-1), tas = [[0, a]];
  const reste = n => Math.hypot(X[n] - X[b], Z[n] - Z[b]);
  const pousser = e => { let i = tas.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (tas[p][0] <= e[0]) break; tas[i] = tas[p]; i = p; } tas[i] = e; };
  const tirer = () => {
    const top = tas[0], e = tas.pop();
    if (tas.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= tas.length) break; if (c + 1 < tas.length && tas[c + 1][0] < tas[c][0]) c++; if (tas[c][0] >= e[0]) break; tas[i] = tas[c]; i = c; } tas[i] = e; }
    return top;
  };
  cout[a] = 0;
  while (tas.length) {
    const [f, n] = tirer();
    if (n === b) break;
    if (f > cout[n] + reste(n) + 0.01) continue;
    for (const [m, d] of liens[n]) if (cout[n] + d < cout[m]) { cout[m] = cout[n] + d; avant[m] = n; pousser([cout[m] + reste(m), m]); }
  }
  if (a !== b && avant[b] < 0) return [depart, arrivee]; // aucune route : ligne droite
  const out = [arrivee];
  for (let n = b; n >= 0; n = avant[n]) out.push([X[n], Z[n]]);
  out.push(depart);
  return out.reverse();
}

export function creerGps({ map, el, on, joy, P, cam, autres, ouvrirCarte }) {
  const reglages = { visible: true, taille: 1, zoom: "auto", tourne: true, couleur: "#b64dff", voix: false };
  try { Object.assign(reglages, JSON.parse(localStorage.getItem(CLE))); } catch {}
  const garder = () => { try { localStorage.setItem(CLE, JSON.stringify(reglages)); } catch {} };

  const mini = el("left:calc(10px + env(safe-area-inset-left));bottom:calc(10px + env(safe-area-inset-bottom));border:3px solid #000c;border-radius:6px;overflow:hidden;background:#0a1f38;z-index:2"), cv = document.createElement("canvas");
  cv.style.cssText = "display:block"; mini.appendChild(cv);
  const info = el("left:calc(10px + env(safe-area-inset-left));padding:3px 8px;border-radius:6px;background:#000c;color:#fff;font:700 13px sans-serif;pointer-events:none;display:none;white-space:nowrap;z-index:2");
  const sol = new Image(); sol.src = new URL("./sta3-solara-sol.jpg", import.meta.url).href;
  const g = cv.getContext("2d");
  let LW = 0, LH = 0;
  const placer = () => { // la mini-carte va dans le coin, le manche monte juste au-dessus
    [LW, LH] = TAILLES[reglages.taille] || TAILLES[1];
    const k = Math.min(2, window.devicePixelRatio || 1);
    cv.width = LW * k; cv.height = LH * k; cv.style.width = LW + "px"; cv.style.height = LH + "px"; g.setTransform(k, 0, 0, k, 0, 0);
    mini.style.display = reglages.visible ? "block" : "none";
    const haut = reglages.visible ? LH + 16 : 0;
    info.style.bottom = `calc(${haut + 14}px + env(safe-area-inset-bottom))`;
    joy.style.bottom = `calc(${reglages.visible ? haut + 36 : 40}px + env(safe-area-inset-bottom))`;
  };
  placer();
  on(mini, "pointerdown", () => ouvrirCarte());

  let reseau = null, but = null, nom = "", route = null, ici = 0, recalcul = 0, dessin = 0, dit = "";
  const parler = texte => {
    if (!reglages.voix || !window.speechSynthesis) return;
    speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(texte); u.lang = "fr-FR"; speechSynthesis.speak(u);
  };
  const calculer = () => {
    reseau = reseau || graphe(map.voies);
    route = chemin(reseau, [P.x, P.z], but); ici = 0; recalcul = performance.now();
  };
  const aller = (x, z, libelle) => { but = [x, z]; nom = libelle || map.near(x, z) || "destination"; dit = ""; calculer(); parler("Itinéraire vers " + nom); };
  const arreter = () => { but = route = null; info.style.display = "none"; };

  // où j'en suis sur l'itinéraire (avec la distance qui m'en sépare)
  const suivre = () => {
    let best = Infinity;
    for (let k = ici; k < Math.min(route.length - 1, ici + 40); k++) {
      const [ax, az] = route[k], [bx, bz] = route[k + 1], dx = bx - ax, dz = bz - az;
      const t = Math.max(0, Math.min(1, ((P.x - ax) * dx + (P.z - az) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(P.x - ax - dx * t, P.z - az - dz * t);
      if (d < best) { best = d; ici = k; }
    }
    return best;
  };
  const suite = () => [[P.x, P.z], ...route.slice(ici + 1)];
  const consigne = pts => { // premier vrai virage devant moi
    const cumul = [0]; for (let k = 1; k < pts.length; k++) cumul.push(cumul[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
    const total = cumul[cumul.length - 1];
    const a = d => { let k = 1; while (k < pts.length - 1 && cumul[k] < d) k++; const t = Math.max(0, Math.min(1, (d - cumul[k - 1]) / (cumul[k] - cumul[k - 1] || 1))); return [0, 1].map(n => pts[k - 1][n] + (pts[k][n] - pts[k - 1][n]) * t); };
    for (let k = 1; k < pts.length - 1 && cumul[k] < 600; k++) {
      const d = cumul[k]; if (d < 8 || total - d < 25) continue;
      const p = a(d), q = a(d - 20), r = a(d + 20), ux = p[0] - q[0], uz = p[1] - q[1], vx = r[0] - p[0], vz = r[1] - p[1];
      const angle = Math.atan2(ux * vz - uz * vx, ux * vx + uz * vz);
      if (Math.abs(angle) > 0.75) return { total, d, sens: angle > 0 ? "droite" : "gauche", cle: `${Math.round(p[0] / 30)},${Math.round(p[1] / 30)}` };
    }
    return { total };
  };
  const metres = d => d > 950 ? `${(d / 1000).toFixed(1).replace(".", ",")} km` : `${Math.round(d / 10) * 10} m`;

  const trait = (pts, largeur, couleur) => { g.beginPath(); pts.forEach(([x, z], k) => k ? g.lineTo(x, z) : g.moveTo(x, z)); g.lineWidth = largeur; g.strokeStyle = couleur; g.lineCap = g.lineJoin = "round"; g.stroke(); };
  let boites = null;
  const dessiner = (vitesse, pts) => {
    const rayon = reglages.zoom === "auto" ? Math.min(900, 150 + vitesse * 6) : reglages.zoom, k = LW / 2 / rayon;
    const dir = cam.getWorldDirection(dir3 || (dir3 = cam.position.clone())), tour = reglages.tourne ? -Math.PI / 2 - Math.atan2(dir.z, dir.x) : 0;
    const cx = LW / 2, cy = reglages.tourne ? LH * 0.62 : LH / 2, portee = Math.hypot(LW, LH) / k;
    g.fillStyle = "#0f3050"; g.fillRect(0, 0, LW, LH);
    g.save(); g.translate(cx, cy); g.rotate(tour); g.scale(k, k); g.translate(-P.x, -P.z);
    const [u0, v0] = map.toMap(0, 0), x0 = -u0 * W, z0 = -v0 * D;
    if (sol.complete && sol.naturalWidth) g.drawImage(sol, x0, z0, W, D);
    boites = boites || map.boxes || [];
    g.fillStyle = "#cfc8bb";
    for (const b of boites) if (Math.abs(b.x - P.x) < portee && Math.abs(b.z - P.z) < portee && b.hw > 2) {
      g.beginPath(); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([i, j]) => g.lineTo(...map.world(b, i * b.hw, j * b.hd))); g.fill();
    }
    for (const v of map.voies) { // seules les voies autour de moi sont tracées
      const [ax, az] = v[0], [bx, bz] = v[v.length - 1], l = v.length * 10;
      if (Math.min(Math.abs(ax - P.x), Math.abs(bx - P.x)) > portee + l || Math.min(Math.abs(az - P.z), Math.abs(bz - P.z)) > portee + l) continue;
      trait(v, Math.max(9, 2.5 / k), "#f4f1e6");
    }
    if (pts) trait(pts, 5 / k, reglages.couleur);
    g.restore();
    const ecran = (x, z) => { const dx = (x - P.x) * k, dz = (z - P.z) * k; return [cx + dx * Math.cos(tour) - dz * Math.sin(tour), cy + dx * Math.sin(tour) + dz * Math.cos(tour)]; };
    const rond = (x, z, couleur, r, texte) => { // reste collé au bord quand c'est loin
      let [u, v] = ecran(x, z); u = Math.max(r + 1, Math.min(LW - r - 1, u)); v = Math.max(r + 1, Math.min(LH - r - 1, v));
      g.beginPath(); g.arc(u, v, r, 0, Math.PI * 2); g.fillStyle = couleur; g.fill(); g.lineWidth = 1.5; g.strokeStyle = "#fff"; g.stroke();
      if (texte) { g.fillStyle = "#fff"; g.font = "bold 9px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(texte, u, v); }
    };
    for (const [x, z] of autres()) rond(x, z, "#2196f3", 4);
    if (but) rond(but[0], but[1], reglages.couleur, 6);
    rond(P.x, P.z - 100000, "#000c", 7, "N");
    g.save(); g.translate(cx, cy); g.rotate(Math.atan2(Math.cos(P.ry), Math.sin(P.ry)) + Math.PI / 2 + tour);
    g.beginPath(); g.moveTo(0, -8); g.lineTo(6, 7); g.lineTo(0, 3); g.lineTo(-6, 7); g.closePath(); g.fillStyle = "#fff"; g.fill(); g.lineWidth = 1.5; g.strokeStyle = "#000"; g.stroke(); g.restore();
  };
  let dir3 = null;

  // tracé sur la grande carte
  const NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg"), ligne = document.createElementNS(NS, "polyline");
  svg.setAttribute("viewBox", `0 0 ${W} ${D}`); svg.setAttribute("preserveAspectRatio", "none");
  svg.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
  for (const [n, v] of [["fill", "none"], ["stroke-width", "5"], ["stroke-linejoin", "round"], ["stroke-linecap", "round"], ["vector-effect", "non-scaling-stroke"]]) ligne.setAttribute(n, v);
  svg.appendChild(ligne);
  const tracer = () => {
    ligne.setAttribute("stroke", reglages.couleur);
    ligne.setAttribute("points", route ? suite().map(([x, z]) => { const [u, v] = map.toMap(x, z); return `${u * W},${v * D}`; }).join(" ") : "");
  };

  // panneau de réglages
  const panneau = el("left:50%;top:50%;transform:translate(-50%,-50%);width:min(340px,92vw);max-height:80vh;overflow-y:auto;box-sizing:border-box;padding:12px;border-radius:12px;background:#000e;color:#fff;font:700 14px sans-serif;display:none;z-index:6;touch-action:pan-y");
  const bouton = (texte, fond, parent, clic) => { const b = document.createElement("button"); b.textContent = texte; b.style.cssText = `padding:9px 11px;margin:3px;border:1px solid #fff5;border-radius:8px;background:${fond};color:#fff;font:700 13px sans-serif`; parent.appendChild(b); on(b, "click", clic); return b; };
  const titre = t => { const d = document.createElement("div"); d.textContent = t; d.style.margin = "10px 3px 2px"; panneau.appendChild(d); };
  const remplir = () => {
    panneau.textContent = "";
    bouton("Fermer", "#c8202a", panneau, () => { panneau.style.display = "none"; });
    if (but) bouton("Arrêter le GPS", "#555", panneau, () => { arreter(); remplir(); });
    titre("Aller à");
    for (const [n, etiquette] of Object.entries(map.places)) { const c = CENTRES[n], [x, z] = c ? map.fromMap(c[0] / W, c[1] / D) : etiquette; bouton(n, n === nom && but ? "#2e8b3d" : "#333", panneau, () => { aller(x, z, n); panneau.style.display = "none"; }); }
    for (const [cle, [t, choix]] of Object.entries(CHOIX)) {
      titre(t);
      for (const [val, texte] of choix) bouton(texte, reglages[cle] === val ? "#c8202a" : "#333", panneau, () => { reglages[cle] = val; garder(); placer(); if (cle === "voix") parler("Voix activée"); remplir(); });
    }
  };
  const ouvrir = el("right:168px;top:calc(46px + env(safe-area-inset-top));padding:8px 12px;border-radius:8px;background:#000a;color:#fff;font:700 13px sans-serif", "GPS");
  on(ouvrir, "pointerdown", () => { if (panneau.style.display === "none") { remplir(); panneau.style.display = "block"; } else panneau.style.display = "none"; });

  const update = (now, vitesse) => {
    if (now - dessin < 60) return; dessin = now;
    let pts = null;
    if (but) {
      if (Math.hypot(P.x - but[0], P.z - but[1]) < 30) { parler("Vous êtes arrivé"); arreter(); }
      else {
        if (suivre() > 45 && now - recalcul > 3000) calculer();
        pts = suite();
        const c = consigne(pts), virage = c.sens ? `${c.sens === "droite" ? "↱" : "↰"} ${metres(c.d)} · ` : "";
        info.textContent = `${virage}${nom} ${metres(c.total)}`; info.style.display = "block";
        if (c.sens && c.d < 120 && dit !== c.cle) { dit = c.cle; parler(`${c.d > 40 ? `Dans ${Math.round(c.d / 10) * 10} mètres, ` : ""}tournez à ${c.sens}`); }
      }
    }
    if (reglages.visible) dessiner(vitesse, pts);
  };
  return { update, aller, arreter, tracer, svg, fermer: () => { if (window.speechSynthesis) speechSynthesis.cancel(); } };
}
