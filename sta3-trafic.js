/* MoDa : STA III, trafic (voitures conduites par des PNJ) et piétons des villes.
   Les positions sont calculées à partir de l'heure partagée : tous les joueurs voient la même chose,
   sans rien écrire dans Firebase. Seuls les arrêts devant un joueur sont locaux. */

// Modèles facultatifs (Kenney « Car Kit », CC0) : à déposer dans autos/ avec son dossier autos/Textures/.
// S'ils sont absents, des voitures dessinées en code les remplacent.
const MODELES = ["sedan", "taxi", "suv", "van", "police", "hatchback-sports"];
const COULEURS = [0xd9342b, 0x2e6fd9, 0xf2f2f2, 0x22252b, 0xf2b705, 0x2f9e62, 0x8e5bd0, 0xe8782f];
const VOITURES = 24, PIETONS = 14;            // nombre maximum affiché autour du joueur (baisser si ça rame)
const ECART = 140;                            // mètres entre deux voitures d'une même file
const hasard = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

const SEA = -4;
export async function creerTrafic({ THREE, scene, map, get, floorAt, pieton, effet, exploser }) {
  const lam = (color, extra) => new THREE.MeshLambertMaterial({ color, ...extra });
  const boite = new THREE.BoxGeometry(1, 1, 1), boule = new THREE.SphereGeometry(0.17, 10, 8);
  const roue = new THREE.CylinderGeometry(0.36, 0.36, 0.28, 12); roue.rotateZ(Math.PI / 2);
  const noir = lam(0x17181b), vitre = lam(0x9fd0ea, { transparent: true, opacity: 0.35, depthWrite: false });
  const peau = lam(0xc99572), phare = new THREE.MeshBasicMaterial({ color: 0xfff1b8 }), feu = new THREE.MeshBasicMaterial({ color: 0xc8201c });
  const peintures = COULEURS.map(c => lam(c));
  const piece = (dans, geo, mat, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); dans.add(m); return m; };

  // ---------- voitures ----------
  // Voitures réalistes de vinish.dev (CC BY 4.0) à déposer dans autos/ ; sinon les voitures Kenney.
  const charger = noms => Promise.all(noms.map(n => get(`./autos/${n}.glb`).catch(() => get(`./${n}.glb`)).catch(() => null))).then(l => l.filter(Boolean));
  let fichiers = await charger(["berline", "coupe", "sport", "suv-luxe"]);
  const reelles = fichiers.length > 0;
  if (!reelles) fichiers = await charger(MODELES);
  const charges = fichiers.map(g => {
    const sc = (reelles && (g.scenes[2] || g.scenes[1])) || g.scene; // version allégée, pour rester fluide
    sc.updateMatrixWorld(true);
    // Sans reflets d'environnement, les matières « métal » du glTF s'affichent noires : on les remplace par les matières mates du jeu.
    const mat = m => {
      if (m.map) m.map.encoding = THREE.LinearEncoding;
      const color = m.color.clone().convertLinearToSRGB(); // la peinture : texture presque blanche × couleur « linéaire », à convertir dans les deux cas
      return new THREE.MeshLambertMaterial({ name: m.name, color, map: m.map, transparent: m.transparent, opacity: m.opacity, side: m.side, vertexColors: m.vertexColors, alphaTest: m.alphaTest, emissive: m.emissive.clone().convertLinearToSRGB(), emissiveMap: m.emissiveMap });
    };
    sc.traverse(o => { if (o.isMesh && !o.geometry.attributes.normal) o.geometry.computeVertexNormals(); }); // sans normales, une matière mate reste noire
    sc.traverse(o => { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(mat) : mat(o.material); });
    const b = new THREE.Box3().setFromObject(sc), t = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
    const pose = new THREE.Group(); sc.position.set(-c.x, -b.min.y, -c.z); pose.add(sc); pose.scale.setScalar(reelles ? 1 : 4.4 / (t.z || 1));
    return pose;
  });
  const dessinee = n => { // avant vers +z, conducteur visible derrière les vitres
    const g = new THREE.Group(), p = peintures[n % peintures.length];
    piece(g, boite, p, 0, 0.66, 0, 1.9, 0.55, 4.3);            // caisse
    piece(g, boite, p, 0, 1.62, -0.35, 1.7, 0.1, 2.0);         // toit
    for (const x of [-0.82, 0.82]) for (const z of [-1.3, 0.6]) piece(g, boite, p, x, 1.25, z, 0.09, 0.66, 0.09); // montants
    piece(g, boite, vitre, 0, 1.25, -0.35, 1.68, 0.64, 1.95);
    for (const x of [-0.92, 0.92]) for (const z of [-1.4, 1.4]) piece(g, roue, noir, x, 0.36, z);
    for (const x of [-0.62, 0.62]) { piece(g, boite, phare, x, 0.72, 2.16, 0.34, 0.16, 0.04); piece(g, boite, feu, x, 0.72, -2.16, 0.34, 0.16, 0.04); }
    piece(g, boite, lam(COULEURS[(n * 3 + 1) % COULEURS.length]), 0.42, 1.1, 0, 0.5, 0.42, 0.28); // buste du conducteur (à gauche)
    piece(g, boule, peau, 0.42, 1.45, 0);
    return g;
  };
  // modèles réalistes : chaque modèle existe dans toutes les couleurs, la même pour tous les joueurs
  const APPARENCES = reelles ? charges.length * COULEURS.length : charges.length || COULEURS.length;
  const teintes = new Map();
  const peindre = (voiture, c) => voiture.traverse(o => { // seule la peinture principale change (pas le toit argenté de la berline)
    const m = o.material; if (!o.isMesh || !/^Paint_(?!Silver)/.test(m.name)) return;
    const cle = m.uuid + c; let t = teintes.get(cle);
    if (!t) { t = m.clone(); t.color.setHex(COULEURS[c]); teintes.set(cle, t); }
    o.material = t;
  });
  const fabrique = n => { const m = charges.length ? charges[n % charges.length].clone() : dessinee(n);
    if (reelles) peindre(m, Math.floor(n / charges.length)); m.rotation.order = "YXZ"; m.userData.n = n; scene.add(m); return m; };
  const affichees = new Map(), reserve = []; // chaque voiture garde la même carrosserie tant qu'elle est visible
  const prises = new Set();                  // voitures du trafic que j'ai empruntées
  const garees = [];                         // voitures que j'ai laissées
  const distantes = new Map();               // voitures conduites par les autres joueurs
  const moteurs = new Set();                 // voitures que j'ai conduites (pour le son)
  let moi = null;                            // ma voiture : { cle, m, v }

  // routes : longueur cumulée de chaque point et boîte englobante
  const routes = map.routes.map(({ pts, w }, id) => {
    const s = [0]; let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    pts.forEach(([x, z], k) => { if (k) s.push(s[k - 1] + Math.hypot(x - pts[k - 1][0], z - pts[k - 1][1])); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); });
    const L = s[s.length - 1], n = Math.max(1, Math.floor(L / ECART));
    return { pts, s, L, n, w, id, x0, x1, z0, z1, v: w > 10 ? 14 : 9 };
  });
  const surRoute = (r, d) => { // point et direction à la distance d
    let a = 0, b = r.s.length - 1;
    while (b - a > 1) { const m = (a + b) >> 1; if (r.s[m] > d) b = m; else a = m; }
    const [ax, az] = r.pts[a], [bx, bz] = r.pts[b], l = r.s[b] - r.s[a] || 1, t = (d - r.s[a]) / l;
    return [ax + (bx - ax) * t, az + (bz - az) * t, (bx - ax) / l, (bz - az) / l];
  };
  const retard = new Map(); // secondes perdues par chaque voiture arrêtée

  const degats = new Map(); // par voiture : { hp, fin }
  const epave = cle => degats.get(cle)?.hp <= 0;
  const habiller = (m, cle, dt) => { // portes entrouvertes, puis arrachées, fumée, puis carcasse
    const e = degats.get(cle), hp = e ? e.hp : 100, stade = hp <= 0 ? 3 : hp < 30 ? 2 : hp < 65 ? 1 : 0;
    if (stade !== (m.userData.stade || 0)) {
      m.userData.stade = stade;
      m.traverse(o => {
        const u = o.userData;
        if (o.isMesh) {
          u.neuf = u.neuf || o.material;
          const sombre = x => { const c = x.clone(); c.color.multiplyScalar(stade === 3 ? 0.12 : stade === 2 ? 0.55 : 0.8); return c; };
          o.material = !stade ? u.neuf : Array.isArray(u.neuf) ? u.neuf.map(sombre) : sombre(u.neuf);
        }
        if (/^(door|bonnet|boot|tailgate|sliding|rear_door)/i.test(o.name)) {
          u.q = u.q || o.quaternion.clone(); o.quaternion.copy(u.q); o.visible = stade < 2 || /_(FR|RL)/.test(o.name);
          if (stade && u.open) o.quaternion.setFromAxisAngle(new THREE.Vector3(...u.open.axis).normalize(), u.open.deg * Math.PI / 180 * (stade === 1 ? 0.2 : 0.6));
        }
      });
    }
    if (stade >= 2 && Math.random() < dt * 8) effet(new THREE.Vector3(m.position.x, m.position.y + 1.3, m.position.z), 0.5, stade === 3 && Math.random() < 0.4 ? 0xff6a00 : 0x333333, 1.1);
  };
  const tourner = (m, v, dt) => m.traverse(o => { if (/^wheel/i.test(o.name)) o.rotation.x += v * dt / 0.38; });
  const abimer = (cle, n) => {
    let e = degats.get(cle); if (!e) degats.set(cle, e = { hp: 100, fin: 0 });
    if (e.hp <= 0) return;
    e.hp -= n; if (e.hp > 0) return;
    e.fin = performance.now() + 20000; // carcasse 20 s, puis réparée
    const m = affichees.get(cle) || garees.find(g => g.cle === cle)?.m || (moi?.cle === cle ? moi.m : [...distantes.values()].find(d => d.cle === cle)?.m);
    if (m) exploser(m.position.clone().setY(m.position.y + 1));
  };
  const vehicules = () => [...affichees, ...garees.map(g => [g.cle, g.m])].filter(([cle]) => !epave(cle)).map(([cle, m]) => ({ auto: cle, p: m.position }));

  function rouler(t, dt, P, aPied) {
    for (const [cle, e] of degats) if (e.hp <= 0 && performance.now() > e.fin) degats.delete(cle);
    for (const g of garees) habiller(g.m, g.cle, dt);
    if (moi) habiller(moi.m, moi.cle, dt);
    for (const d of distantes.values()) habiller(d.m, d.cle, dt);
    const occupees = new Set([...distantes.values()].map(d => d.cle));
    const proches = [];
    for (const r of routes) {
      if (P.x < r.x0 - 350 || P.x > r.x1 + 350 || P.z < r.z0 - 350 || P.z > r.z1 + 350) continue;
      for (const sens of [1, -1]) for (let k = 0; k < r.n; k++) {
        const cle = r.id * 1000 + k * 2 + (sens > 0 ? 0 : 1);
        if (prises.has(cle) || occupees.has(cle)) continue;
        const brut = (k * r.L / r.n + r.v * (t - (retard.get(cle) || 0))) % r.L, d = sens > 0 ? brut : r.L - brut;
        let [x, z, dx, dz] = surRoute(r, d); dx *= sens; dz *= sens;
        x -= dz * r.w / 4; z += dx * r.w / 4; // on roule à droite
        const loin = Math.hypot(x - P.x, z - P.z);
        if (loin < 300) proches.push({ cle, x, z, dx, dz, loin });
      }
    }
    proches.sort((a, b) => a.loin - b.loin);
    proches.length = Math.min(proches.length, VOITURES);
    const gardees = new Set(proches.map(c => c.cle));
    for (const [cle, m] of affichees) if (!gardees.has(cle)) { m.visible = false; reserve.push(m); affichees.delete(cle); }
    proches.forEach(c => {
      let m = affichees.get(c.cle);
      if (!m) { const n = c.cle % APPARENCES, i = reserve.findIndex(q => q.userData.n === n); m = i >= 0 ? reserve.splice(i, 1)[0] : fabrique(n); m.visible = true; affichees.set(c.cle, m); }
      habiller(m, c.cle, dt);
      if (epave(c.cle)) { retard.set(c.cle, (retard.get(c.cle) || 0) + dt); return; }
      tourner(m, routes[Math.floor(c.cle / 1000)].v, dt);
      const y = floorAt(c.x, c.z, 1);
      m.position.set(c.x, y + 0.17, c.z);
      m.rotation.y = Math.atan2(c.dx, c.dz);
      m.rotation.x = -Math.atan2(floorAt(c.x + c.dx * 2, c.z + c.dz * 2, 1) - floorAt(c.x - c.dx * 2, c.z - c.dz * 2, 1), 4);
      const devant = (P.x - c.x) * c.dx + (P.z - c.z) * c.dz, cote = (P.z - c.z) * c.dx - (P.x - c.x) * c.dz;
      if (Math.abs(P.y - y) > 2 || (!aPied && !moi)) return;
      if (devant > 0 && devant < 10 && Math.abs(cote) < 1.8) { retard.set(c.cle, (retard.get(c.cle) || 0) + dt); tourner(m, -routes[Math.floor(c.cle / 1000)].v, dt); } // elle s'arrête devant toi
      if (aPied && Math.abs(devant) < 2.5 && Math.abs(cote) < 1.3) { // on ne traverse pas la carrosserie
        const pousse = (1.3 - Math.abs(cote)) * (cote < 0 ? -1 : 1); P.x -= c.dz * pousse; P.z += c.dx * pousse;
      }
    });
  }

  // ---------- piétons : ils font le tour des maisons des villes ----------
  const marcheurs = Array.from({ length: PIETONS }, (_, k) => pieton(k)).filter(Boolean);
  marcheurs.forEach(q => { q.root.visible = false; if (q.a.Idle_Loop) q.a.Idle_Loop.setEffectiveWeight(0); if (q.a.Walk_Loop) q.a.Walk_Loop.setEffectiveWeight(1); });
  const maisons = map.boxes.filter(b => (b.roof === "tile" || b.roof === "flat"));
  let choisies = [], prochainChoix = 0;
  const sante = new Map(); // piétons blessés, par maison : { hp, debut, fin, retard }
  const etat = k => { let e = sante.get(k); if (!e) sante.set(k, e = { hp: 100, debut: 0, fin: 0, retard: 0 }); return e; };
  const jouer = (q, n) => { const a = q.a[n]; if (a) { a.reset().setLoop(THREE.LoopOnce); a.setEffectiveWeight(8); a.play(); } };
  const toucher = (k, degats, t) => {
    if (!maisons[k]) return;
    const e = etat(k); if (t < e.fin) return; // déjà à terre
    e.hp -= degats;
    const q = marcheurs[choisies.indexOf(maisons[k])];
    if (e.hp <= 0) { e.debut = t; e.fin = t + 8; e.hp = 100; e.retard += 8; } // à terre 8 s, puis il repart
    else if (q) jouer(q, "Hit_Chest");
  };
  const pietons = () => marcheurs.map((q, i) => q.root.visible && choisies[i] && !q.couche ? { ped: maisons.indexOf(choisies[i]), p: q.root.position } : null).filter(Boolean);

  function marcher(t, dt, P) {
    if (t > prochainChoix || t < prochainChoix - 5) { // nouveau choix des maisons les plus proches, toutes les 2 s
      prochainChoix = t + 2;
      const proches = maisons.map(b => [b, Math.hypot(b.x - P.x, b.z - P.z)]).filter(e => e[1] < 220).sort((a, b) => a[1] - b[1]).slice(0, marcheurs.length).map(e => e[0]);
      // une maison déjà occupée garde son piéton
      const gardees = marcheurs.map((_, i) => proches.includes(choisies[i]) ? choisies[i] : null);
      const libres = proches.filter(b => !gardees.includes(b));
      choisies = gardees.map(b => b || libres.shift() || null);
    }
    marcheurs.forEach((q, i) => {
      const b = choisies[i]; q.root.visible = !!b; if (!b) return;
      const a = b.hw + 1.2, c = b.hd + 1.2, tour = 4 * (a + c), h = hasard(b.x + b.z), sens = h < 0.5 ? 1 : -1;
      const e = sante.get(maisons.indexOf(b)), couche = !!e && t < e.fin;
      const marche = couche ? e.debut - (e.retard - 8) : t - (e ? e.retard : 0); // temps de marche, figé quand il est à terre
      let s = (h * tour + marche * (1.1 + h * 0.5)) % tour; if (sens < 0) s = tour - s;
      let u, v, du = 0, dv = 0;
      if (s < 2 * a) { u = s - a; v = -c; du = 1; }
      else if (s < 2 * a + 2 * c) { u = a; v = s - 2 * a - c; dv = 1; }
      else if (s < 4 * a + 2 * c) { u = a - (s - 2 * a - 2 * c); v = c; du = -1; }
      else { u = -a; v = c - (s - 4 * a - 2 * c); dv = -1; }
      const [x, z] = map.world(b, u, v), [x2, z2] = map.world(b, u + du * sens, v + dv * sens);
      q.root.position.set(x, floorAt(x, z, 1), z);
      q.root.rotation.y = Math.atan2(x2 - x, z2 - z);
      q.couche = couche;
      q.chute = couche ? (q.chute || 0) + (1 - (q.chute || 0)) * Math.min(1, dt * 7) : 0;
      q.tilt.rotation.x = -q.chute * Math.PI / 2; q.tilt.position.y = q.chute * 0.14;
      if (q.a.Walk_Loop) q.a.Walk_Loop.setEffectiveWeight(couche ? 0 : 1);
      if (q.a.Idle_Loop) q.a.Idle_Loop.setEffectiveWeight(couche ? 1 : 0);
      q.mx.update(dt);
    });
  }

  // ---------- conduite ----------
  const voisine = P => { // la voiture la plus proche que je peux prendre
    let best = null, d = 4;
    const voir = (m, cle) => { const l = Math.hypot(m.position.x - P.x, m.position.z - P.z); if (!epave(cle) && l < d && Math.abs(m.position.y - P.y) < 2) { d = l; best = { m, cle }; } };
    for (const [cle, m] of affichees) voir(m, cle);
    for (const g of garees) voir(g.m, g.cle);
    return best;
  };
  const monter = P => {
    const c = voisine(P); if (!c) return false;
    const i = garees.findIndex(g => g.m === c.m);
    if (i >= 0) garees.splice(i, 1); else { affichees.delete(c.cle); prises.add(c.cle); }
    moi = { cle: c.cle, m: c.m, v: 0 };
    c.m.userData.car = true; moteurs.add(c.m);
    P.x = c.m.position.x; P.y = c.m.position.y; P.z = c.m.position.z; P.ry = c.m.rotation.y; P.vy = 0;
    return true;
  };
  const descendre = P => {
    if (!moi) return;
    moi.m.userData.driver = null; moi.m.rotation.x = 0;
    garees.push(moi);
    if (garees.length > 4) { const g = garees.shift(); scene.remove(g.m); prises.delete(g.cle); }
    moi = null;
    // on sort côté conducteur (à gauche), ou à droite si un mur gêne
    const libre = s => { const x = P.x + Math.cos(P.ry) * 2 * s, z = P.z - Math.sin(P.ry) * 2 * s; return !map.around(x, z).some(b => b.h > P.y + 0.5 && map.inside(b, x, z, 0.4)) && [x, z]; };
    const sortie = libre(1) || libre(-1);
    if (sortie) [P.x, P.z] = sortie;
  };
  // volant : -1 (gauche) à 1 (droite) ; gaz et frein : vrai ou faux. Freiner à l'arrêt = marche arrière.
  function conduire(dt, P, volant, gaz, frein, main, bornes) {
    if (!moi) return 0;
    if (epave(moi.cle)) { moi.v = 0; descendre(P); return 0; }
    let v = moi.v;
    if (main) v -= Math.sign(v) * Math.min(Math.abs(v), 28 * dt);
    else if (gaz) v += (v < 0 ? 30 : 13 * (1 - v / 42)) * dt;
    else if (frein) v -= (v > 0.5 ? 26 : 7) * dt;
    else v -= Math.sign(v) * Math.min(Math.abs(v), (2 + Math.abs(v) * 0.08) * dt);
    v = Math.max(-9, Math.min(40, v));
    const ry = P.ry - volant * Math.sign(v) * Math.min(1, Math.abs(v) / 7) * (1.9 - Math.min(1, Math.abs(v) / 40)) * dt;
    const fx = Math.sin(ry), fz = Math.cos(ry);
    const x = Math.max(bornes.x0, Math.min(bornes.x1, P.x + fx * v * dt)), z = Math.max(bornes.z0, Math.min(bornes.z1, P.z + fz * v * dt)), y = floorAt(x, z, P.y + 0.5);
    const bout = Math.sign(v) * 2.1;
    const mur = [-0.85, 0.85].some(c => { const px = x + fx * bout + fz * c, pz = z + fz * bout - fx * c; return map.around(px, pz).some(b => b.h > P.y + 0.5 && map.inside(b, px, pz)); });
    const choc = [...affichees.values(), ...garees.map(g => g.m)].some(m => { const d = Math.hypot(m.position.x - x, m.position.z - z); return d < 2.8 && d < Math.hypot(m.position.x - P.x, m.position.z - P.z) && Math.abs(m.position.y - P.y) < 2; });
    if (mur || choc || y < SEA + 0.3) { if (Math.abs(v) > 12) abimer(moi.cle, Math.round(Math.abs(v))); v = -v * 0.2; } // mur, autre voiture ou mer : on rebondit
    else { P.x = x; P.z = z; P.y = y; P.ry = ry; }
    moi.v = v;
    const m = moi.m;
    m.position.set(P.x, P.y + 0.17, P.z); m.rotation.y = P.ry;
    m.rotation.x = -Math.atan2(floorAt(P.x + Math.sin(P.ry) * 2, P.z + Math.cos(P.ry) * 2, P.y + 0.5) - floorAt(P.x - Math.sin(P.ry) * 2, P.z - Math.cos(P.ry) * 2, P.y + 0.5), 4);
    tourner(m, v, dt);
    return v;
  }
  // les autres joueurs : cle = null quand ils descendent ou s'en vont
  const distante = (id, cle, pos, ry) => {
    let d = distantes.get(id);
    if (d && d.cle !== cle) { scene.remove(d.m); distantes.delete(id); d = null; }
    if (cle === null) return;
    if (!d) { distantes.set(id, d = { cle, m: fabrique(cle % APPARENCES) }); const m = affichees.get(cle); if (m) { m.visible = false; reserve.push(m); affichees.delete(cle); } }
    d.m.position.set(pos.x, pos.y + 0.1, pos.z); d.m.rotation.y = ry;
  };

  return {
    update(t, dt, P, aPied) { rouler(t, dt, P, aPied); marcher(t, dt, P); },
    pietons, toucher, vehicules, abimer, moteurs, proche: voisine, monter, descendre, conduire, distante,
    get voiture() { return moi; }
  };
}
