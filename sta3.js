/* MoDa : STA III (réservé à rayqua). Animations et escalade reprises de sta2.js.
   RÈGLE DE RANGEMENT : les seuls fichiers de code de STA III sont sta3.js et sta3-map.js.
   - sta3.js (ce fichier) : tout ce qui n'est PAS en rapport avec la carte (commandes, personnages, trafic,
     véhicules, armes, réseau, courses, météo, crocodiles…).
   - sta3-map.js : uniquement ce qui est en rapport avec la carte (relief, routes, bâtiments, décor, lieux,
     grande carte, mini-carte, GPS, téléportation et données).
   Ne pas créer d'autre fichier de code : tout nouvel ajout va dans l'un de ces deux fichiers. */
import { loadSolara, creerCarte, graphe, chemin, BOUNDS, SEA, COURSES, MARAIS } from "./sta3-map.js";

let meteoType = "clair"; // météo affichée, lue par les sons d’ambiance
let adherence = 1; // 1 = route sèche, moins quand il pleut

// ==================== mode histoire : « Le Dernier Vol » ====================
// Étape : [type, texte, point [x, z] ou nombre, chrono en secondes]
const HISTOIRE = [
  ["Retour au pays", [["Résumé", "Tu rentres en ville : Sami, ton frère, a disparu. Nadia, son amie, veut t'aider."], ["Nadia", "Sami a disparu il y a trois jours. Je sais où chercher."], ["Nadia", "Prends une voiture et retrouve-moi à Val-Corail."]],
    [["monte", "Trouve une voiture et monte dedans"], ["auto", "Conduis jusqu'à Nadia, à Val-Corail", [1550, -890]]]],
  ["Les Corbeaux", [["Résumé", "Nadia pense savoir qui retient Sami."], ["Nadia", "Sami doit de l'argent à Victor Kane, le chef du gang des Corbeaux."], ["Nadia", "Bats ses hommes, Kane comprendra qu'il doit te parler."]],
    [["ko", "Frappe les Corbeaux : mets 4 hommes K.O.", 4], ["va", "Retourne à l'aérodrome, Kane t'y attend", [0, 0]]]],
  ["Le marché de Kane", [["Résumé", "Tu as battu ses hommes : Kane veut passer un marché."], ["Kane", "C'est moi qui tiens ton frère. Livre ce colis à Néon Bay et je le libère."], ["Kane", "Tu as quatre minutes."]],
    [["monte", "Monte dans une voiture pour livrer le colis"], ["auto", "Livre le colis de Kane à Néon Bay", [1883, 2310], 240]]],
  ["La piste du port", [["Résumé", "Colis livré, mais Kane n'a pas libéré Sami. Il a menti."], ["Nadia", "J'avais caché un traceur dans le colis. Il est à Port Rouille, au sud."], ["Nadia", "Va fouiller le quai à pied. Des gardes surveillent."]],
    [["va", "Suis le traceur : va au carrefour du sud", [-1650, 2843]], ["pied", "Sors de voiture et fouille le quai de Port Rouille", [-1517, 5710]], ["ko", "Des gardes arrivent : mets-en 5 K.O.", 5]]],
  ["Le marais", [["Résumé", "Sami n'est plus au port, mais il réussit à t'appeler."], ["Sami (radio)", "Ils m'emmènent dans le marais… dépêche-toi !"], ["Nadia", "Par la route c'est trop long. Prends un avion ou l'hélico."]],
    [["avion", "Va à l'aérodrome et monte dans un avion ou l'hélico", [0, 20]], ["vol", "Vole jusqu'au marais", [-4850, 4377]], ["pied", "Pose-toi et va chercher Sami à pied", [-4850, 4377]]]],
  ["Le Dernier Vol", [["Résumé", "Sami est libre. Kane essaie de fuir la ville en avion."], ["Sami", "Kane s'enfuit ! Si on le laisse partir, il reviendra."], ["Toi", "Alors on le rattrape."]],
    [["avion", "Monte dans un avion ou un hélico"], ["vol", "Rattrape l'avion de Kane", [0, 1500], 200], ["vol", "Coupe la route à Kane", [900, 1100], 90], ["va", "C'est fini : ramène Sami à l'aérodrome", [0, 0]]]]
];
const HIST_CLE = "moda-sta3-histoire";
// qui attend le joueur, et où, pour lancer chaque chapitre (là où le précédent se termine)
const CONTACTS = [["Nadia", -8, 8], ["Nadia", 1550, -890], ["Kane", -8, 8], ["Nadia", 1883, 2310], ["Nadia", -1517, 5710], ["Sami", -4850, 4377]];

function creerHistoire({ THREE, scene, el, on, map, cam, npcs, etat, son, get, box, man, animer, guider, gpsLibre }) {
  let ch = 0, pas = 0, actif = false, lignes = [], suite = null, reste = 0, kos = 0, fini = false, mort = false, argent = 0, t = 0, plan = 0, lettres = 0, surPlace = false, carton = 0, but3 = "", indique = -1;
  const debout = new Map(), acteurs = {};
  try { const v = JSON.parse(localStorage.getItem(HIST_CLE)); if (v) { argent = v.argent || 0; fini = !!v.fini || v.ch >= HISTOIRE.length; if (HISTOIRE[v.ch]) { ch = v.ch; pas = v.pas || 0; } } } catch {}
  const sauver = () => { try { localStorage.setItem(HIST_CLE, JSON.stringify({ ch, pas, fini, argent })); } catch {} };
  const css = document.createElement("style"); css.textContent = "#s3.cine>*:not(canvas):not(.cn):not(style){visibility:hidden!important}"; box.appendChild(css);
  const cn = (c, texte) => { const d = el(c, texte); d.className = "cn"; return d; };
  const fond = "background:#000c;color:#fff;border-radius:10px;font:600 14px/1.5 sans-serif;z-index:6;";
  const bouton = el("left:8px;top:calc(118px + env(safe-area-inset-top));padding:6px 12px;cursor:pointer;" + fond);
  const solde = el("left:8px;top:calc(112px + env(safe-area-inset-top));pointer-events:none;z-index:3;color:#6fcf5a;font-size:24px;text-shadow:2px 2px 0 #000"); solde.className = "pd";
  bouton.style.top = "calc(146px + env(safe-area-inset-top))";
  const but = el("left:50%;bottom:calc(16px + env(safe-area-inset-bottom));transform:translateX(-50%);width:max-content;max-width:60vw;text-align:center;pointer-events:none;display:none;color:#fff;font:700 15px sans-serif;text-shadow:0 0 4px #000,0 0 4px #000;z-index:3");
  const bandes = ["top", "bottom"].map(c => cn(`left:0;right:0;${c}:0;height:12%;background:#000;display:none;z-index:10`));
  const boite = cn("left:50%;bottom:13%;transform:translateX(-50%);width:min(640px,92vw);text-align:center;cursor:pointer;display:none;color:#fff;font:600 17px/1.4 sans-serif;text-shadow:0 0 4px #000,0 1px 3px #000;z-index:11");
  const passer = cn("right:12px;bottom:3%;padding:6px 14px;cursor:pointer;display:none;z-index:11;" + fond, "Passer ⏭");
  const titreGta = cn("left:0;right:0;top:34%;text-align:center;pointer-events:none;display:none;z-index:11;color:#ffc940;font-size:42px;text-shadow:3px 3px 0 #000");
  const annoncer = (grand, petit, couleur = "#ffc940") => { titreGta.textContent = ""; for (const [x, px] of [[grand, 44], [petit, 20]]) { const d = document.createElement("div"); d.className = "pd"; d.style.fontSize = px + "px"; d.textContent = x; titreGta.appendChild(d); } titreGta.style.color = couleur; titreGta.style.display = "block"; carton = 3; };

  // ---------- personnages de l'histoire (chargés à la première apparition) ----------
  const MODELES = { Nadia: "acteur-nadia-v2", Sami: "acteur-sami-v2", Kane: "acteur-kane", Comptable: "acteur-comptable" };
  const taille = o => { let a = Infinity, b = -Infinity; const v = new THREE.Vector3(); o.updateMatrixWorld(true); o.traverse(q => { if (q.isBone) { q.getWorldPosition(v); a = Math.min(a, v.y); b = Math.max(b, v.y); } }); return [a, b - a]; };
  const [piedRef, hautRef] = taille(man.scene);
  const acteur = nom => {
    if (acteurs[nom]) return acteurs[nom];
    const a = acteurs[nom] = { root: new THREE.Group(), mx: null }; a.root.visible = false; scene.add(a.root);
    const poser = (gl, copie) => {
      const corps = THREE.SkeletonUtils.clone(gl.scene), [pied, haut] = taille(corps), k = haut > 0 ? hautRef / haut : 1;
      corps.scale.multiplyScalar(k); corps.position.y = piedRef - pied * k;
      corps.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = true; if (o.material.map) o.material.map.encoding = THREE.LinearEncoding; } });
      a.root.add(corps); a.mx = animer(corps, copie ? [] : gl.animations);
    };
    get(`./${MODELES[nom]}.glb`).then(g => poser(g)).catch(() => poser(man, true)); // fichier absent : modèle de base
    return a;
  };
  const cacher = () => { for (const k in acteurs) acteurs[k].root.visible = false; };
  const libre = (x, z, y) => !map.around(x, z, y).some(b => b.h > y + 1 && map.inside(b, x, z, 0.3));
  const placer = (nom, x, z, vers) => { const a = acteur(nom); a.root.position.set(x, map.floor(x, z, vers.y + 2), z); a.root.rotation.y = Math.atan2(vers.x - x, vers.z - z); a.root.visible = true; return a; };
  const devant = (P, d) => { for (const e of [0, 0.8, -0.8, 1.6, -1.6, 3.14]) { const x = P.x + Math.sin(P.ry + e) * d, z = P.z + Math.cos(P.ry + e) * d; if (libre(x, z, P.y)) return [x, z]; } return [P.x, P.z + d]; };

  // ---------- cinématiques ----------
  const nomDe = qui => qui.split(" ")[0];
  const cine = v => { box.classList.toggle("cine", v); for (const e of [...bandes, boite, passer]) e.style.display = v ? "block" : "none"; if (v && document.pointerLockElement) document.exitPointerLock(); };
  const montrer = () => { t = 0; lettres = 0; plan++; son("clic"); };
  const parler = (l, apres) => { lignes = l.slice(); suite = apres || null; cine(true); montrer(); };
  const finir = () => { lignes = []; cine(false); cacher(); const f = suite; suite = null; if (f) f(); };
  const avancer = () => { if (!lignes.length) return; if (lettres < lignes[0][1].length) { lettres = lignes[0][1].length; return; } lignes.shift(); lignes.length ? montrer() : finir(); };
  const filmer = dt => {
    const [qui, texte] = lignes[0], { P, engin } = etat(), nom = nomDe(qui), present = MODELES[nom] && !qui.includes("radio") && !engin;
    t += dt; lettres = Math.min(texte.length, lettres + dt * 45);
    boite.textContent = ""; const n = document.createElement("div"); n.textContent = (qui.includes("radio") ? "📻 " : "") + qui; n.style.color = qui === "Toi" ? "#7fd0ff" : "#ffc940"; boite.append(n, texte.slice(0, Math.floor(lettres)) + (lettres >= texte.length ? " ▸" : ""));
    let autre = Object.values(acteurs).find(a => a.root.visible);
    if (present) { let a = acteurs[nom]; if (!a?.root.visible) { cacher(); const [x, z] = devant(P, 2.6); a = placer(nom, x, z, P); } autre = a; }
    const J = new THREE.Vector3(P.x, P.y, P.z), O = autre ? autre.root.position : J.clone().add(new THREE.Vector3(Math.sin(P.ry) * 3, 0, Math.cos(P.ry) * 3));
    const S = present ? O : J, L = present ? J : O, f = L.clone().sub(S).setY(0).normalize(), d = new THREE.Vector3(-f.z, 0, f.x), mi = S.clone().lerp(L, 0.5);
    let pos, vise = S.clone(); vise.y += 1.5;
    if (engin) { pos = J.clone().add(new THREE.Vector3(Math.sin(t * 0.25 + plan) * 16, 5, Math.cos(t * 0.25 + plan) * 16)); vise = J; }
    else if (plan % 3 === 1) { pos = mi.clone().addScaledVector(d, 4.5 - t * 0.15).setY(mi.y + 1.7); vise = mi.clone().setY(mi.y + 1.2); }
    else if (plan % 3 === 2) pos = S.clone().addScaledVector(f, 2.1 - Math.min(0.5, t * 0.08)).addScaledVector(d, 0.6).setY(S.y + 1.65);
    else pos = L.clone().addScaledVector(f, 1.3).addScaledVector(d, 0.8).setY(L.y + 1.85);
    if (!engin && !libre(pos.x, pos.z, pos.y - 1)) pos.addScaledVector(d, -2 * pos.clone().sub(mi).dot(d)); // mur : on passe de l'autre côté
    cam.position.copy(pos); cam.lookAt(vise); cam.fov = 45; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  };

  // ---------- missions ----------
  const balise = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false, fog: false }));
  balise.visible = false; scene.add(balise);
  const halo = (x, z, r, h) => { balise.visible = true; balise.scale.set(r, h, r); balise.position.set(x, Math.max(map.H(x, z), SEA) + h / 2, z); };
  const etape = () => HISTOIRE[ch][2][pas];
  const titre = () => { solde.textContent = "$" + String(argent).padStart(8, "0"); bouton.textContent = actif ? "✕ Abandonner (O)" : "↺ Rejouer l'histoire (O)"; bouton.style.display = "none"; };
  // grande lettre flottante au-dessus du contact
  const lettre = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false, transparent: true })); lettre.scale.set(1.1, 1.1, 1); lettre.visible = false; scene.add(lettre);
  const ecrire = l => { if (lettre.userData.l === l) return; lettre.userData.l = l; const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"); g.fillStyle = "#ffc940"; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill(); g.fillStyle = "#000"; g.font = "900 82px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(l, 64, 69); lettre.material.map?.dispose(); lettre.material.map = new THREE.CanvasTexture(c); lettre.material.needsUpdate = true; };
  const preparer = () => { reste = etape()[3] || 0; kos = 0; debout.clear(); but3 = ""; };
  const chapitre = () => { preparer(); annoncer(HISTOIRE[ch][0], `Chapitre ${ch + 1} / ${HISTOIRE.length}`); parler(HISTOIRE[ch][1]); };
  const stopper = () => { indique = -1; actif = false; lignes = []; suite = null; cine(false); cacher(); but.style.display = "none"; balise.visible = false; guider(null); titre(); };
  const basculer = () => {
    if (actif) return stopper();
    lettre.visible = false; guider(null);
    if (fini) { ch = pas = 0; fini = false; sauver(); }
    actif = true; titre(); if (pas === 0) chapitre(); else preparer();
  };
  const reussir = () => {
    pas++; guider(null); but3 = ""; cacher();
    if (pas < HISTOIRE[ch][2].length) { son("balise"); sauver(); return preparer(); }
    pas = 0; const gain = 1000 * (ch + 1); argent += gain; ch++; son("victoire");
    annoncer("Mission réussie", `+ ${gain} $ · total ${argent} $`);
    if (ch < HISTOIRE.length) { sauver(); actif = false; indique = -1; titre(); but.style.display = "none"; balise.visible = false; surPlace = true; return; }
    ch = 0; fini = true; sauver();
    parler([["Sami", "On est rentrés. Merci, frérot."], ["Nadia", "Kane est fini. La ville peut respirer."]], stopper);
  };
  on(bouton, "click", basculer); on(boite, "click", avancer); on(passer, "click", finir);
  on(window, "keydown", e => { if (e.repeat) return; if (e.code === "KeyO") basculer(); else if (e.code === "Enter" || e.code === "NumpadEnter") { e.preventDefault(); avancer(); } }, true);
  titre();

  return {
    get actif() { return actif; },
    get cine() { return lignes.length > 0; },
    basculer, action: () => actif ? "Abandonner la mission" : fini ? "Rejouer l'histoire" : "",
    maj(dt) {
      if (carton > 0 && (carton -= dt) <= 0) titreGta.style.display = "none";
      for (const k in acteurs) if (acteurs[k].root.visible) acteurs[k].mx?.update(dt);
      const { P, uid, voiture, engin, ko } = etat();
      if (lignes.length) { but.style.display = "none"; balise.visible = false; return filmer(dt); }
      if (!actif) { // le contact du chapitre attend dans le monde : le rejoindre à pied lance la mission
        balise.visible = lettre.visible = false; if (fini) { but.style.display = "none"; return; }
        const [nom, x, z] = CONTACTS[ch], d = Math.hypot(P.x - x, P.z - z); if (d > 5) surPlace = false;
        but.style.display = "block"; but.textContent = `Histoire : rejoins ${nom} à pied (lettre ${nom[0]}) · ${Math.round(d)} m`;
        if (indique !== ch && !surPlace) { indique = ch; guider([x, z], "Rejoins " + nom); }
        if (d < 150 && !engin) {
          halo(x, z, 1.4, 2.5); const c = placer(nom, x, z - 2, P);
          ecrire(nom[0]); lettre.position.set(x, c.root.position.y + 2.7, z - 2); lettre.visible = true;
        } else cacher();
        if (d < 1.6 && !surPlace && !voiture && !engin && !ko) { surPlace = true; basculer(); }
        return;
      }
      const [type, texte, cible, chrono] = etape(), point = Array.isArray(cible) ? cible : null, tombe = ko && !mort; mort = ko;
      let info = "", ok = false;
      if (chrono) {
        reste -= dt;
        if (reste <= 0 || tombe) { son("echec"); annoncer("Mission échouée", reste <= 0 ? "Trop tard" : "Tu es tombé", "#d9342b"); if (pas) pas--; sauver(); preparer(); return; }
        info = ` · ⏱ ${Math.ceil(reste)} s`;
      }
      if (type === "ko") {
        for (const q of npcs) {
          const d = Math.hypot(q.root.position.x - P.x, q.root.position.z - P.z);
          if (debout.get(q) && q.down > 0 && d < 40) kos++;
          debout.set(q, q.down <= 0);
          if (d < 10 && q.down <= 0) { q.angry = 10; q.who = uid; }
        }
        info += ` · ${Math.min(kos, cible)}/${cible}`; ok = kos >= cible;
      }
      balise.visible = false;
      if (point) {
        const d = Math.hypot(point[0] - P.x, point[1] - P.z);
        if (but3 !== texte || (gpsLibre() && d > 45)) { but3 = texte; guider(point, texte); } // trajet tracé sur le GPS
        halo(point[0], point[1], type === "vol" ? 25 : 3, type === "vol" ? 600 : 60);
        const qui = /Nadia/.test(texte) ? "Nadia" : /Sami/.test(texte) && type === "pied" ? "Sami" : null;
        if (qui && d < 150 && !engin) placer(qui, point[0] + 2, point[1] + 2, P);
        info += ` · ${Math.round(d)} m`;
        ok = type === "va" ? d < 25 : type === "auto" ? d < 25 && voiture : type === "pied" ? d < 25 && !voiture && !engin : d < 120 && engin;
      }
      if (type === "monte") ok = voiture;
      if (type === "avion") ok = engin;
      but.style.display = "block"; but.textContent = `${texte}${info}`;
      const ou = document.createElement("div"); ou.textContent = `${HISTOIRE[ch][0]} · chapitre ${ch + 1}/${HISTOIRE.length} · étape ${pas + 1}/${HISTOIRE[ch][2].length}`; ou.style.cssText = "color:#ff6fae;font-size:12px"; but.prepend(ou);
      if (ok && !ko) reussir();
    }
  };
}

// ==================== avions de ligne et bateaux (décor animé, identique pour tous les joueurs) ====================
function creerAnimation({ THREE, scene, map, P }) {
  const mat = c => new THREE.MeshLambertMaterial({ color: c });
  const blanc = mat(0xf4f6f8), bleu = mat(0x1d4ed8), gris = mat(0x6b7280), rouge = mat(0xb91c1c);
  const bloc = (g, m, w, h, l, x, y, z, ry = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), m); o.position.set(x, y, z); o.rotation.y = ry; g.add(o); return o; };
  const avion = () => modeleAvion(THREE, scene);
  const bateau = k => {
    const g = new THREE.Group();
    bloc(g, k % 2 ? rouge : bleu, 9, 4, 34, 0, 1, 0); bloc(g, blanc, 7, 3, 12, 0, 4.5, -7); bloc(g, blanc, 5, 2, 6, 0, 7, -8); bloc(g, rouge, 1.6, 3, 1.6, 0, 9.4, -10);
    scene.add(g); return g;
  };
  // ronds en eau profonde, du plus proche de l'aéroport au plus loin
  const candidats = [], ronds = [];
  for (let x = BOUNDS.x0 + 200; x < BOUNDS.x1 - 200; x += 350) for (let z = BOUNDS.z0 + 200; z < BOUNDS.z1 - 200; z += 350)
    if (Array.from({ length: 16 }, (_, i) => i * Math.PI / 8).every(a => map.H(x + Math.cos(a) * 160, z + Math.sin(a) * 160) < SEA - 2)) candidats.push([x, z]);
  candidats.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
  for (const c of candidats) if (ronds.length < 8 && ronds.every(r => Math.hypot(r[0] - c[0], r[1] - c[1]) > 700)) ronds.push(c);
  const bateaux = ronds.map((c, k) => ({ c, m: bateau(k) }));
  // piste de l'aérodrome : un départ toutes les 45 s
  const A = [-783, 17], L = Math.hypot(1600, 267), ux = 1600 / L, uz = -267 / L;
  const avions = [avion(), avion()];
  return t => {
    avions.forEach((m, k) => {
      const u = (t + k * 45) % 90, acc = 3, roule = 24, v = acc * roule; // 24 s de course, puis montée
      const d = u < roule ? acc * u * u / 2 : acc * roule * roule / 2 + v * (u - roule);
      const air = Math.max(0, u - roule), y = air < 6 ? air * air : 36 + (air - 6) * 12;
      m.position.set(A[0] + ux * d, Math.max(0, map.H(A[0], A[1])) + y, A[1] + uz * d);
      m.rotation.set(-Math.min(0.17, air * 0.04), Math.atan2(ux, uz), 0);
      m.visible = Math.hypot(m.position.x - P.x, m.position.z - P.z) < 4000;
    });
    bateaux.forEach(({ c, m }, k) => {
      const a = t * (7 + k % 3) / 150 + k;
      m.position.set(c[0] + Math.cos(a) * 150, SEA + Math.sin(t + k) * 0.25, c[1] + Math.sin(a) * 150);
      m.rotation.y = -a; // tangent au rond
      m.visible = Math.hypot(m.position.x - P.x, m.position.z - P.z) < 3000;
    });
  };
}

// ==================== effondrement des immeubles et gravats ====================
function creerRuines({ THREE, scene, map, sol, fumee, secousse }) {
  const N = 700, im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff }), N);
  im.frustumCulled = false; scene.add(im);
  const o = new THREE.Object3D(), teinte = new THREE.Color(), blocs = [], chutes = new Map();
  o.scale.setScalar(0); o.updateMatrix(); for (let i = 0; i < N; i++) { im.setMatrixAt(i, o.matrix); im.setColorAt(i, teinte); }
  let suivant = 0;
  const placer = d => { o.position.set(d.x, d.y, d.z); o.rotation.set(d.rx, d.ry, d.rz); o.scale.set(...d.t); o.updateMatrix(); im.setMatrixAt(d.i, o.matrix); im.instanceMatrix.needsUpdate = true; };
  const hasard = (a, b) => a + Math.random() * (b - a);
  const jeter = (b, haut, force, pose) => {
    const i = suivant = (suivant + 1) % N, [x, z] = map.world(b, hasard(-b.hw, b.hw), hasard(-b.hd, b.hd));
    const a = Math.atan2(z - b.z, x - b.x) + hasard(-0.5, 0.5), v = hasard(0.3, 1) * force, gros = hasard(0.35, 1.6);
    const d = { i, b, x, z, y: sol(x, z) + haut, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: hasard(0, force * 0.6), rx: hasard(0, 6), ry: hasard(0, 6), rz: hasard(0, 6),
      t: Math.random() < 0.2 ? [gros * 2.4, 0.22, 0.22] : [gros, gros * hasard(0.25, 0.7), gros * hasard(0.5, 1.2)], vit: true };
    if (pose) { d.x += Math.cos(a) * v; d.z += Math.sin(a) * v; d.y = sol(d.x, d.z) + d.t[1] / 2; d.vit = false; }
    im.setColorAt(i, teinte.setHex(Math.random() < 0.4 ? b.color : [0x8d8a84, 0x6e6a64, 0xa7a29a, 0x7a4a38, 0x2f2d2b][i % 5])); im.instanceColor.needsUpdate = true;
    const vieux = blocs.findIndex(q => q.i === i); if (vieux >= 0) blocs.splice(vieux, 1);
    blocs.push(d); placer(d);
  };
  return {
    dessiner(b, n, frais) {
      if (chutes.has(b)) return;
      const avant = b.hits || 0;
      if (n >= 3 && avant < 3 && frais) { chutes.set(b, { t: 0, h0: b.h0, poussiere: 0 }); secousse(b); return; }
      map.draw(b, n);
      if (n >= 3 && avant < 3) for (let k = 0; k < 45; k++) jeter(b, 1, 6, true); // déjà détruit à notre arrivée
      else if (n > avant && frais) for (let k = 0; k < 14; k++) jeter(b, hasard(2, Math.max(3, b.h - b.base)), 8);
      if (!n && avant) for (let k = blocs.length - 1; k >= 0; k--) if (blocs[k].b === b) { blocs[k].t = [0, 0, 0]; placer(blocs[k]); blocs.splice(k, 1); }
    },
    maj(dt) {
      for (const [b, c] of chutes) { // l'immeuble s'affaisse de plus en plus vite, en crachant ses étages
        c.t += dt; const f = Math.max(0.2, 1 - (c.t / 2.6) ** 2), haut = (c.h0 - b.base) * f;
        b.h0 = b.base + haut; map.draw(b, 2); b.h0 = c.h0;
        for (let k = 0; k < 3; k++) jeter(b, haut * hasard(0.4, 1), 9);
        if ((c.poussiere -= dt) <= 0) { c.poussiere = 0.12; for (let k = 0; k < 3; k++) { const [x, z] = map.world(b, hasard(-1.4, 1.4) * b.hw, hasard(-1.4, 1.4) * b.hd); fumee(new THREE.Vector3(x, sol(x, z) + hasard(0.5, 4), z), hasard(2, 5), 0xb8b0a3, hasard(1.2, 2.5)); } }
        if (c.t >= 2.6) { chutes.delete(b); map.draw(b, 3); for (let k = 0; k < 40; k++) jeter(b, hasard(1, 4), 11); }
      }
      for (const d of blocs) {
        if (!d.vit) continue;
        d.vy -= 18 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.rx += d.vz * dt; d.rz -= d.vx * dt;
        const bas = sol(d.x, d.z) + d.t[1] / 2;
        if (d.y < bas) { d.y = bas; d.vy *= -0.25; d.vx *= 0.5; d.vz *= 0.5; if (Math.abs(d.vy) < 1) { d.vit = false; d.rx = hasard(-0.3, 0.3); d.rz = hasard(-0.3, 0.3); } }
        placer(d);
      }
    }
  };
}

// ==================== avion de ligne (modèle) et police ====================
function modeleAvion(THREE, scene) { // nez vers +z, roues au sol
  const mat = c => new THREE.MeshLambertMaterial({ color: c }), blanc = mat(0xf4f6f8), bleu = mat(0x1d4ed8), gris = mat(0x6b7280), g = new THREE.Group();
  const bloc = (m, w, h, l, x, y, z, ry = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), m); o.position.set(x, y, z); o.rotation.y = ry; g.add(o); };
  const tube = (m, r1, r2, l, x, y, z) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, l, 12), m); o.rotation.x = Math.PI / 2; o.position.set(x, y, z); g.add(o); };
  tube(blanc, 2.2, 2.2, 30, 0, 4, 0); tube(blanc, 0.4, 2.2, 5, 0, 4, 17.5); tube(blanc, 2.2, 0.5, 8, 0, 4, -19);
  for (const c of [-1, 1]) { bloc(blanc, 17, 0.4, 5, c * 9, 3.4, -1, c * 0.35); bloc(blanc, 7, 0.3, 2.6, c * 4, 4.6, -20, c * 0.3); tube(gris, 1.1, 1, 4.5, c * 7, 2.3, 1); bloc(gris, 0.5, 3, 0.8, c * 2.5, 1.3, -3); }
  bloc(gris, 0.4, 3, 0.7, 0, 1.3, 12); bloc(bleu, 0.5, 7, 4.5, 0, 8.5, -20); bloc(bleu, 4.45, 0.6, 28, 0, 4.3, 0);
  g.rotation.order = "YXZ"; scene.add(g); (scene.userData.avions ||= []).push(g); return g;
}

function creerPolice({ THREE, scene, map, get, el, npcs, etat, blesser, publier }) {
  let etoiles = 0, calme = 0, tir = 0, modele = null, horloge = 0, reseau = null, envoi = 0, publie = false;
  const debout = new Map(), barre = el("right:88px;top:calc(84px + env(safe-area-inset-top));font:700 20px sans-serif;color:#ffd23f;text-shadow:0 1px 3px #000;pointer-events:none;z-index:6");
  get("./autos/police.glb").then(gl => {
    const sc = gl.scene;
    sc.traverse(o => { if (o.isMesh) { const m = o.material; if (m.map) m.map.encoding = THREE.LinearEncoding; o.material = new THREE.MeshLambertMaterial({ color: m.color, map: m.map }); if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals(); } });
    const b = new THREE.Box3().setFromObject(sc), t = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
    sc.position.set(-c.x, -b.min.y, -c.z); modele = new THREE.Group(); modele.add(sc); modele.scale.setScalar(4.6 / t.z);
  }).catch(() => {});
  const voiture = () => { const g = new THREE.Group(), m = modele.clone(), feu = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.2, 0.3), new THREE.MeshBasicMaterial()); feu.position.y = 2; g.add(m, feu); g.userData.feu = feu; scene.add(g); return g; };
  const agent = () => {
    const g = new THREE.Group(), mat = c => new THREE.MeshLambertMaterial({ color: c }), bleu = mat(0x1e3a8a), noir = mat(0x111827), peau = mat(0xd9a57b);
    const bloc = (m, w, h, d, x, y, parent = g) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, 0); parent.add(o); };
    bloc(bleu, 0.5, 0.65, 0.28, 0, 1.18); bloc(peau, 0.28, 0.3, 0.28, 0, 1.67); bloc(noir, 0.34, 0.1, 0.34, 0, 1.87);
    g.userData.membres = [[-0.14, 0.85, noir, 0.85], [0.14, 0.85, noir, 0.85], [-0.34, 1.47, bleu, 0.62], [0.34, 1.47, bleu, 0.62]].map(([x, y, m, h]) => { const p = new THREE.Group(); p.position.set(x, y, 0); bloc(m, 0.18, h, 0.2, 0, -h / 2, p); g.add(p); return p; });
    scene.add(g); return g;
  };
  const autos = [], agents = [], autres = new Map(); // autres : la police des autres joueurs
  const ajuster = (liste, n, creer) => { while (liste.length < n) liste.push(creer()); while (liste.length > n) scene.remove(liste.pop()); };
  const animer = (a, marche) => a.userData.membres.forEach((p, i) => p.rotation.x = marche ? Math.sin(horloge * 9) * (i === 1 || i === 2 ? -0.7 : 0.7) : 0);
  const clignoter = (g, k) => g.userData.feu.material.color.setHex(Math.floor(horloge * 4 + k) % 2 ? 0xff1a1a : 0x1a4dff);
  const rechercher = n => { etoiles = Math.min(5, etoiles + n); calme = 0; };
  const avancer = (o, x, z, v) => { const dx = x - o.position.x, dz = z - o.position.z, d = Math.hypot(dx, dz), p = Math.min(d, v); if (d > 0.01) { o.position.x += dx / d * p; o.position.z += dz / d * p; o.rotation.y = Math.atan2(dx, dz); } return d - p; };
  return {
    rechercher,
    sirene(P) { return [...autos, ...[...autres.values()].flatMap(q => q.c)].reduce((m, g) => Math.min(m, Math.hypot(g.position.x - P.x, g.position.z - P.z)), Infinity); },
    recevoir(tous, moi, heure) {
      const vus = new Set();
      for (const [id, v] of Object.entries(tous || {})) {
        if (id === moi || !modele || heure - v.t > 3000) continue;
        vus.add(id); const q = autres.get(id) || { c: [], a: [] }; autres.set(id, q);
        const d = JSON.parse(v.l);
        ajuster(q.c, d.c.length, voiture); ajuster(q.a, d.a.length, agent);
        for (const [objs, pos] of [[q.c, d.c], [q.a, d.a]]) pos.forEach(([x, y, z, r], k) => { objs[k].position.set(x, y, z); objs[k].rotation.y = r; });
      }
      for (const [id, q] of autres) if (!vus.has(id)) { ajuster(q.c, 0); ajuster(q.a, 0); autres.delete(id); }
    },
    maj(dt) {
      if (!modele) return;
      const { P, uid, ko, engin } = etat(); horloge += dt;
      for (const q of npcs) { const couche = q.down > 0; if (couche && debout.get(q) === false && q.who === uid) rechercher(1); debout.set(q, couche); }
      if (ko) etoiles = 0;
      const voulu = Math.ceil(etoiles);
      if (voulu && !reseau) reseau = graphe(map.voies);
      while (autos.length < voulu) { // elle arrive par la route, à 80-200 m
        const bons = []; reseau.X.forEach((x, n) => { const d = Math.hypot(x - P.x, reseau.Z[n] - P.z); if (d > 80 && d < 200) bons.push(n); });
        const n = bons[Math.floor(Math.random() * bons.length)], g = voiture();
        g.position.set(n === undefined ? P.x + 90 : reseau.X[n], 0, n === undefined ? P.z : reseau.Z[n]); g.userData.route = []; g.userData.quand = 0; autos.push(g);
      }
      ajuster(autos, voulu); ajuster(agents, engin ? 0 : Math.min(voulu * 2, agents.length), agent);
      let proche = Infinity; tir -= dt;
      autos.forEach((g, k) => {
        const u = g.userData, direct = Math.hypot(P.x - g.position.x, P.z - g.position.z); proche = Math.min(proche, direct);
        if ((u.quand -= dt) <= 0) { u.quand = 1.5 + k * 0.1; u.route = chemin(reseau, [g.position.x, g.position.z], [P.x, P.z]).slice(1); }
        let pas = (direct > 60 ? 28 : 16) * dt, arrivee = false;
        if (direct > 8 + k * 6) { while (u.route.length && pas > 0) { const [x, z] = u.route[0], avant = Math.hypot(x - g.position.x, z - g.position.z); if (avancer(g, x, z, pas) > 0.01) break; pas -= avant; u.route.shift(); } arrivee = !u.route.length; }
        else arrivee = true;
        g.position.y = map.sol(g.position.x, g.position.z, Math.sin(g.rotation.y), Math.cos(g.rotation.y)) + 0.1; clignoter(g, k);
        if (arrivee && !engin && direct < 90 && agents.length < voulu * 2 && !u.descendu) { u.descendu = true; for (const c of [-1.6, 1.6]) { const a = agent(); a.position.set(g.position.x + Math.cos(g.rotation.y) * c, g.position.y, g.position.z - Math.sin(g.rotation.y) * c); agents.push(a); } }
        if (direct > 90 || engin) u.descendu = false;
      });
      agents.forEach((a, k) => {
        const d = Math.hypot(P.x - a.position.x, P.z - a.position.z), marche = d > 9 + k; proche = Math.min(proche, d);
        if (marche) avancer(a, P.x + (k % 3 - 1) * 2, P.z + (k % 2) * 2, 4.5 * dt); else a.rotation.y = Math.atan2(P.x - a.position.x, P.z - a.position.z);
        for (const b of map.around(a.position.x, a.position.z)) if (!b.mince && map.inside(b, a.position.x, a.position.z, 0.4)) { const ex = a.position.x - b.x, ez = a.position.z - b.z, e = Math.hypot(ex, ez) || 1; a.position.x += (ex - ez) / e * 6 * dt; a.position.z += (ez + ex) / e * 6 * dt; }
        a.position.y = map.floor(a.position.x, a.position.z, P.y + 1); animer(a, marche); if (!marche) a.userData.membres[3].rotation.x = -1.5;
      });
      if (proche < 25 && tir <= 0 && !engin) { tir = Math.max(0.5, 1.8 - etoiles * 0.25); if (Math.random() < 0.5) blesser(5); }
      if (etoiles && proche > 60) { if ((calme += dt) > 15) { etoiles = Math.max(0, voulu - 1); calme = 0; } } else calme = 0;
      if (!etoiles) ajuster(agents, 0);
      for (const q of autres.values()) { q.c.forEach(clignoter); q.a.forEach(a => animer(a, true)); }
      barre.textContent = etoiles ? "★".repeat(voulu) + "☆".repeat(5 - voulu) : "";
      if ((envoi -= dt) <= 0 && (autos.length || publie)) { // les autres joueurs voient la même police
        envoi = 0.2; publie = autos.length > 0;
        const pos = o => [+o.position.x.toFixed(1), +o.position.y.toFixed(1), +o.position.z.toFixed(1), +o.rotation.y.toFixed(2)];
        publier({ c: autos.map(pos), a: agents.map(pos) });
      }
    }
  };
}

// ==================== commandes souris et clavier ====================
const { PC, commandesPc } = (() => {
/* MoDa : STA III, commandes souris et clavier sur ordinateur. */
const PC = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

const AIDE = [
  ["À pied", "ZQSD : avancer · Maj : courir · Espace : sauter"],
  ["Souris", "Clic : tirer ou frapper · Clic droit : viser · Molette : changer d'arme"],
  ["Armes", "1 à 8 : choisir · R : recharger · F : tirer sans la souris · V : viser"],
  ["Véhicules", "E : monter ou descendre · en voiture qui roule : sauter en marche"],
  ["Voiture", "Z : accélérer · S : freiner et reculer · Q D : tourner · Espace : frein à main · En l’air : appuie sur Z (piquer), S (cabrer) ou Q D (vrille)"],
  ["Avion", "Espace : gaz · Maj : frein · Q D : pencher · S : cabrer · Z : piquer · G : train · J : éjecter"],
  ["Hélico", "Espace : monter · Maj : descendre · ZQSD : se diriger"],
  ["Courses", "Va voir l’organisateur au sommet de la montagne (K pour lui parler)"],
  ["Histoire", "Rejoins le contact (GPS) · O : abandonner · Entrée : dialogue suivant"],
  ["Cartes", "M : grande carte · N : GPS · H : cette aide · Échap : libérer la souris et fermer"],
  ["Divers", "P : réglages · X : klaxon"]
];

function commandesPc({ box, el, on, canvas, keys, msg, tactile, tourner, tirer, lacher, viser, arme, carte, gps }) {
  const aide = el("left:50%;top:50%;transform:translate(-50%,-50%);width:min(560px,92vw);max-height:86vh;overflow-y:auto;box-sizing:border-box;padding:16px 20px;border-radius:12px;background:#000e;color:#fff;font:600 14px/1.5 sans-serif;display:none;z-index:7");
  for (const [titre, texte] of AIDE) {
    const d = document.createElement("div"), b = document.createElement("b");
    b.textContent = titre + " : "; b.style.color = "#ffd21f"; d.style.margin = "5px 0"; d.append(b, texte); aide.appendChild(d);
  }
  const lacherSouris = () => { if (document.pointerLockElement) document.exitPointerLock(); };
  const fermerAide = () => { aide.style.display = "none"; };
  on(window, "keydown", e => {
    if (e.repeat || e.ctrlKey || e.metaKey) return;
    if (e.code === "Escape") { fermerAide(); gps.fermerPanneau(); carte.fermer(); }
    else if (e.key.toLowerCase() === "m") { lacherSouris(); fermerAide(); gps.fermerPanneau(); carte.basculer(); } // e.key : le M change de place sur AZERTY
    else if (e.code === "KeyN") { lacherSouris(); fermerAide(); gps.basculerPanneau(); }
    else if (e.code === "KeyH") { lacherSouris(); gps.fermerPanneau(); aide.style.display = aide.style.display === "none" ? "block" : "none"; }
  }, true);
  on(window, "blur", () => { for (const k in keys) keys[k] = false; lacher(); viser(false); }); // pas de touche coincée
  if (!PC) return;

  // les boutons tactiles ne servent pas sur ordinateur
  box.classList.add("pc");
  const style = document.createElement("style"); style.textContent = "#s3.pc .tactile{display:none!important}"; box.appendChild(style);
  tactile.forEach(b => b.classList.add("tactile"));
  msg.textContent = "Clique pour jouer à la souris · H : toutes les commandes";

  const prise = () => document.pointerLockElement === canvas;
  on(canvas, "mousedown", e => {
    fermerAide(); gps.fermerPanneau();
    if (!prise()) { // le premier clic attrape la souris, sans tirer
      try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch {}
      return;
    }
    if (e.button === 0) tirer(); else if (e.button === 2) viser(true);
  });
  on(window, "mouseup", e => { if (e.button === 0) lacher(); else if (e.button === 2) viser(false); });
  on(document, "mousemove", e => { if (prise()) tourner(e.movementX, e.movementY); });
  on(document, "pointerlockchange", () => { if (!prise()) { lacher(); viser(false); } });
  on(box, "contextmenu", e => e.preventDefault());
  let molette = 0;
  on(canvas, "wheel", e => {
    e.preventDefault();
    if (performance.now() - molette < 120) return; molette = performance.now();
    arme(e.deltaY > 0 ? 1 : -1);
  }, { passive: false });
}
return { PC, commandesPc };
})();

// ==================== trafic et piétons ====================
const { creerTrafic } = (() => {
/* MoDa : STA III, trafic (voitures conduites par des PNJ) et piétons des villes.
   Les positions sont calculées à partir de l'heure partagée : tous les joueurs voient la même chose,
   sans rien écrire dans Firebase. Seuls les arrêts devant un joueur sont locaux. */

// Modèles facultatifs (Kenney « Car Kit », CC0) : à déposer dans autos/ avec son dossier autos/Textures/.
// S'ils sont absents, des voitures dessinées en code les remplacent.
const MODELES = ["sedan", "taxi", "suv", "van", "police", "hatchback-sports"];
const COULEURS = [0xd9342b, 0x2e6fd9, 0xf2f2f2, 0x22252b, 0xf2b705, 0x2f9e62, 0x8e5bd0, 0xe8782f];
const VOITURES = 30, PIETONS = 14;            // nombre maximum affiché autour du joueur (baisser si ça rame)
const ECART = 140;                            // mètres entre deux voitures d'une même file
const hasard = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

async function creerTrafic({ THREE, scene, map, get, floorAt, pieton, effet, exploser }) {
  const lam = (color, extra) => new THREE.MeshLambertMaterial({ color, ...extra });
  const boite = new THREE.BoxGeometry(1, 1, 1), boule = new THREE.SphereGeometry(0.17, 10, 8);
  const roue = new THREE.CylinderGeometry(0.36, 0.36, 0.28, 12); roue.rotateZ(Math.PI / 2);
  const noir = lam(0x17181b), vitre = lam(0x9fd0ea, { transparent: true, opacity: 0.35, depthWrite: false });
  const peau = lam(0xc99572), phare = new THREE.MeshBasicMaterial({ color: 0xfff1b8 }), feu = new THREE.MeshBasicMaterial({ color: 0xc8201c });
  const peintures = COULEURS.map(c => lam(c));
  const piece = (dans, geo, mat, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); dans.add(m); return m; };

  // ---------- voitures ----------
  // Voitures réalistes de vinish.dev (CC BY 4.0) à déposer dans autos/ ; sinon les voitures Kenney.
  const charger = noms => Promise.all(noms.map(n => get(`./autos/${n}.glb`).catch(() => get(`./${n}.glb`)).then(g => (g.nom = n, g)).catch(() => null))).then(l => l.filter(Boolean));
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
    // vitesse de pointe (m/s) et accélération selon le modèle
    const [top, acc] = { sport: [61, 20], coupe: [52, 17], berline: [45, 13], "suv-luxe": [39, 11], police: [52, 16], "hatchback-sports": [46, 15], sedan: [42, 13], taxi: [40, 12], suv: [37, 11], van: [31, 8] }[g.nom] || [42, 13];
    Object.assign(pose.userData, { top, acc });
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
  const routes = [...map.routes, ...map.ilots.map(pts => ({ pts, w: 9, ville: true }))].map(({ pts, w, ville }, id) => {
    const s = [0]; let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    pts.forEach(([x, z], k) => { if (k) s.push(s[k - 1] + Math.hypot(x - pts[k - 1][0], z - pts[k - 1][1])); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); });
    const L = s[s.length - 1], n = Math.max(1, Math.floor(L / ECART));
    return { pts, s, L, n: ville ? 2 : n, w, id, ville, x0, x1, z0, z1, v: w > 10 ? 14 : 9 };
  });
  // bouchons : sur la route la plus proche de ces points
  const bouchons = [[60, 80], [-1650, 2843], [1550, -890], [1883, 2310]].map(([x, z]) => {
    let best = null;
    for (const r of routes) if (!r.ville && r.L > 200) r.pts.forEach(([a, b], k) => { const e = Math.hypot(a - x, b - z); if (!best || e < best.e) best = { e, r, d: r.s[k] }; });
    return best && { r: best.r, fin: Math.max(100, Math.min(best.r.L - 5, best.d + 45)) };
  }).filter(Boolean);
  const surRoute = (r, d) => { // point et direction à la distance d
    let a = 0, b = r.s.length - 1;
    while (b - a > 1) { const m = (a + b) >> 1; if (r.s[m] > d) b = m; else a = m; }
    const [ax, az] = r.pts[a], [bx, bz] = r.pts[b], l = r.s[b] - r.s[a] || 1, t = (d - r.s[a]) / l;
    return [ax + (bx - ax) * t, az + (bz - az) * t, (bx - ax) / l, (bz - az) / l];
  };
  const retard = new Map(); // secondes perdues par chaque voiture arrêtée

  const degats = new Map(); // par voiture : { hp, fin }
  const epave = cle => degats.get(cle)?.hp <= 0;
  let toileFelee = null;
  const felures = () => { // éclats en étoile, dessinés une fois
    if (toileFelee) return toileFelee;
    const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d");
    g.fillStyle = "rgba(120,160,185,.45)"; g.fillRect(0, 0, 256, 256); g.strokeStyle = "rgba(255,255,255,.9)";
    for (const [x, y] of [[70, 80], [190, 170]]) {
      for (let k = 0; k < 11; k++) { const a = k * 0.571 + x, l = 60 + (k * 37) % 70; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l * 0.5 + 8, y + Math.sin(a) * l * 0.5); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
      for (const r of [14, 30]) { g.beginPath(); for (let k = 0; k <= 11; k++) { const a = k * 0.571 + x, q = r * (0.8 + (k % 3) * 0.2); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.stroke(); }
    }
    toileFelee = new THREE.CanvasTexture(c); toileFelee.wrapS = toileFelee.wrapT = THREE.RepeatWrapping;
    return toileFelee;
  };
  const debris = [], eclat = new THREE.BoxGeometry(1, 1, 1);
  const matEclats = [new THREE.MeshBasicMaterial({ color: 0xbfe6ff }), lam(0x222326), new THREE.MeshBasicMaterial({ color: 0xffb12b })]; // verre, plastique, étincelles
  const lancer = (objet, x, y, z, duree, petit) => {
    objet.position.set(x, y, z); scene.add(objet);
    debris.push({ objet, petit, duree, sol: floorAt(x, z, y), v: new THREE.Vector3((Math.random() - 0.5) * 7, 2 + Math.random() * 4, (Math.random() - 0.5) * 7), tour: (Math.random() - 0.5) * 12 });
    while (debris.length > 90) scene.remove(debris.shift().objet);
  };
  // cote : 20 = toit ; 10 + angle = côté touché (0 = avant, π/2 = flanc gauche) ; 1 ou -1 = avant ou arrière
  const angleChoc = cote => cote === 1 ? 0 : cote === -1 ? Math.PI : cote - 10;
  const gicler = (m, cote, force) => {
    const a = angleChoc(cote), loin = cote === 20 ? 0 : Math.abs(Math.sin(a)) > 0.7 ? 1 : 2.2;
    const x = m.position.x + Math.sin(m.rotation.y + a) * loin, z = m.position.z + Math.cos(m.rotation.y + a) * loin;
    for (let k = 0; k < Math.min(26, 6 + force); k++) {
      const type = k % 3, e = new THREE.Mesh(eclat, matEclats[type]);
      e.scale.set(type === 2 ? 0.04 : 0.1, 0.03, type === 1 ? 0.22 : type === 2 ? 0.2 : 0.08);
      lancer(e, x, m.position.y + (cote === 20 ? 1.6 : 0.8), z, type === 2 ? 0.45 : 2.5 + Math.random(), true);
    }
  };
  const arracher = o => { // la pièce tombe vraiment au lieu de disparaître
    o.updateWorldMatrix(true, true);
    const piece = o.clone(), p = new THREE.Vector3(); o.matrixWorld.decompose(p, piece.quaternion, piece.scale);
    lancer(piece, p.x, p.y, p.z, 8, false);
  };
  const voler = dt => {
    for (let i = debris.length - 1; i >= 0; i--) {
      const d = debris[i], o = d.objet;
      if ((d.duree -= dt) <= 0) { scene.remove(o); debris.splice(i, 1); continue; }
      d.v.y -= 18 * dt; o.position.addScaledVector(d.v, dt);
      const bas = d.sol + (d.petit ? 0.03 : 0.25);
      if (o.position.y < bas) { o.position.y = bas; d.v.y *= -0.3; d.v.x *= 0.6; d.v.z *= 0.6; d.tour *= 0.5; if (Math.abs(d.v.y) < 0.6) d.v.y = d.tour = 0; }
      o.rotateX(d.tour * dt); o.rotateZ(d.tour * 0.6 * dt);
    }
  };
  // tôle froissée : la zone touchée est redécoupée finement, écrasée, rayée ; pare-chocs qui pend, phares cassés
  const ferraille = lam(0x222326), verreCasse = lam(0x0b0d10);
  const froisser = (voiture, cote, force, graine) => {
    const pose = voiture.position.clone(), rot = voiture.rotation.clone();
    voiture.position.set(0, 0, 0); voiture.rotation.set(0, 0, 0); voiture.updateMatrixWorld(true); // on travaille dans le repère de la voiture
    const boiteV = new THREE.Box3(); voiture.traverse(o => { if (o.isMesh && !o.isSkinnedMesh && !o.userData.casse) boiteV.expandByObject(o); });
    const large = boiteV.max.x - boiteV.min.x, haut = boiteV.max.y, milieuV = boiteV.getCenter(new THREE.Vector3());
    // point d'impact sur la carrosserie (I) et direction d'où vient le choc (d)
    const toit = cote === 20, a = toit ? 0 : angleChoc(cote), d = toit ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
    const portee = toit ? 0 : Math.min(large / 2 / Math.max(1e-6, Math.abs(d.x)), (boiteV.max.z - boiteV.min.z) / 2 / Math.max(1e-6, Math.abs(d.z)));
    const I = toit ? new THREE.Vector3(milieuV.x, haut, milieuV.z - 0.3) : new THREE.Vector3(milieuV.x + d.x * portee, haut * 0.4, milieuV.z + d.z * portee);
    const creux = Math.min(0.7, 0.18 + force / 80) * (toit ? 0.4 : Math.abs(d.x) > 0.7 ? 0.55 : 1), zone = 0.6 + creux; // toit et flancs s'enfoncent moins : l'habitacle résiste
    const plein = toit ? 1 : 0.35, fondu = 0.8; // largeur de la zone écrasée, puis du raccord
    const ecart = new THREE.Vector3();
    const autour = p => { // [profondeur sous le point d'impact, distance sur le côté]
      ecart.copy(p).sub(I); if (!toit) ecart.y = 0;
      const s = ecart.dot(d); return [Math.abs(s), ecart.addScaledVector(d, -s).length()];
    };
    // plis larges et réguliers (bruit doux, entre -0.5 et 0.5)
    const bruit = p => 0.3 * Math.sin(p.x * 5.3 + p.y * 3.1 + graine) * Math.cos(p.z * 4.7 + p.x * 2.3 + graine * 2) + 0.2 * Math.sin(p.x * 9.1 - p.y * 7.7 + p.z * 6.3 + graine);
    const meshes = [];
    voiture.traverse(o => {
      if (!o.isMesh || o.isSkinnedMesh || o.userData.casse) return;
      for (let q = o; q && q !== voiture; q = q.parent) if (/^wheel/i.test(q.name)) return;
      meshes.push(o);
    });
    for (const o of meshes) {
      const M = o.matrixWorld, R = M.clone().invert(), src = o.geometry, b = new THREE.Box3().setFromObject(o);
      if (b.distanceToPoint(I) > zone + plein + fondu) continue;
      const att = ["position", "normal", "uv", "color"].filter(n => src.attributes[n]);
      const lire = (a, i) => { const t = (a.data || a).array.constructor, k = a.normalized ? 1 / (t === Int16Array ? 32767 : t === Uint16Array ? 65535 : t === Int8Array ? 127 : 255) : 1; return [a.getX, a.getY, a.getZ].slice(0, a.itemSize).map(f => f.call(a, i) * k); };
      const sommet = i => { const s = {}; for (const n of att) s[n] = lire(src.attributes[n], i); if (!s.color) s.color = [1, 1, 1]; s.p = new THREE.Vector3(...s.position).applyMatrix4(M); return s; };
      const milieu = (a, c) => { const s = { p: a.p.clone().add(c.p).multiplyScalar(0.5) }; for (const n in a) if (n !== "p") s[n] = a[n].map((v, k) => (v + c[n][k]) / 2); return s; };
      const sortie = [], groupes = src.groups.length ? src.groups : [{ start: 0, count: (src.index || src.attributes.position).count, materialIndex: 0 }], nouveaux = [];
      const couper = (t, niveau) => { // coupe le plus long côté tant qu'il est trop grand près du choc
        let best = -1, long = 0.2;
        for (let k = 0; k < 3; k++) { const a = t[k].p, c = t[(k + 1) % 3].p, l = a.distanceTo(c); if (l <= long) continue; const [s, t2] = autour(a.clone().add(c).multiplyScalar(0.5)); if (s < zone + l / 2 && t2 < plein + fondu + l / 2) { long = l; best = k; } }
        if (best < 0 || niveau > 9) { sortie.push(t); return; }
        const a = t[best], c = t[(best + 1) % 3], d = t[(best + 2) % 3], m = milieu(a, c);
        couper([a, m, d], niveau + 1); couper([m, c, d], niveau + 1);
      };
      for (const g of groupes) {
        const debut = sortie.length;
        for (let i = g.start; i + 2 < g.start + g.count; i += 3) couper([0, 1, 2].map(k => sommet(src.index ? src.index.getX(i + k) : i + k)), 0);
        nouveaux.push([debut * 3, (sortie.length - debut) * 3, g.materialIndex]);
      }
      const tri = new THREE.Triangle(), nor = new THREE.Vector3(), versLocal = new THREE.Matrix3().getNormalMatrix(R);
      const donnees = { position: [], normal: [], uv: [], color: [] };
      for (const t of sortie) {
        let touche = false;
        const points = t.map(s => {
          const p = s.p.clone(), [prof, lat] = autour(p), f = Math.max(0, 1 - prof / zone) * Math.max(0, Math.min(1, 1 - (lat - plein) / fondu)), r = bruit(p) * (toit ? 0.4 : 1);
          if (f > 0) {
            touche = true;
            p.addScaledVector(d, -f * creux * (1 + r * 0.9) * (1 + 0.35 * Math.sin((p.x + p.z) * 2.2 + graine))); p.x += r * f * creux * 0.25;
            if (!toit) p.y += (r * 0.3 + (p.y > haut * 0.4 ? Math.sin(f * 8) * 0.3 : 0)) * f * creux; // la tôle se plie
          }
          return { p, f, r };
        });
        if (touche) { tri.set(points[0].p, points[1].p, points[2].p).getNormal(nor).applyMatrix3(versLocal).normalize(); }
        points.forEach(({ p, f, r }, k) => {
          const l = p.clone().applyMatrix4(R), raye = f > 0.15 && Math.abs(Math.sin(p.y * 23 + p.x * 4 + p.z * 7 + graine)) < 0.16, ombre = (1 - f * 0.22) * (raye ? 0.45 : 1); // peinture éraflée
          donnees.position.push(l.x, l.y, l.z);
          donnees.normal.push(...(touche ? [nor.x, nor.y, nor.z] : t[k].normal));
          if (t[k].uv) donnees.uv.push(...t[k].uv);
          donnees.color.push(...t[k].color.slice(0, 3).map(v => v * Math.min(1, ombre)));
        });
      }
      const geo = new THREE.BufferGeometry();
      for (const n of att.includes("color") ? att : [...att, "color"]) geo.setAttribute(n, new THREE.Float32BufferAttribute(donnees[n], n === "uv" ? 2 : 3));
      for (const g of nouveaux) if (src.groups.length) geo.addGroup(...g);
      const u = o.userData;
      if (!u.tole) {
        u.tole = src; u.peinture = u.neuf || o.material;
        const raye = m => { const c = m.clone(); c.vertexColors = true; return c; };
        u.neuf = Array.isArray(u.peinture) ? u.peinture.map(raye) : raye(u.peinture); o.material = u.neuf;
      } else src.dispose();
      o.geometry = geo;
    }
    voiture.traverse(o => {
      const m = o.material, u = o.userData; if (!o.isMesh || Array.isArray(m) || u.casse) return;
      const vitre = /^glass/i.test(m.name), feu = /^(lens|lamp|led|projector)/i.test(m.name);
      if (!vitre && !feu) return;
      const b = new THREE.Box3().setFromObject(o);
      if (b.distanceToPoint(I) > 1.2) return;
      if (!u.tole) { u.tole = o.geometry; o.geometry = o.geometry.clone(); u.peinture = u.neuf || o.material; u.neuf = u.peinture.clone(); o.material = u.neuf; }
      if (feu) { u.neuf.color.multiplyScalar(0.18); u.neuf.emissive?.setHex(0); o.material = u.neuf; return; }
      if (force < 7 && !u.fele) return;
      u.fele = true;
      const pos = o.geometry.attributes.position, uv = new Float32Array(pos.count * 2), p = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) { p.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld); uv.set([(p.x + p.z * 0.35) * 0.9, (p.y + p.z * 0.5) * 0.9], i * 2); }
      o.geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
      Object.assign(u.neuf, { map: felures(), transparent: true, opacity: 0.85, depthWrite: false, needsUpdate: true });
      u.neuf.color.setHex(0xffffff); o.material = u.neuf;
    });
    const ajouter = (w, h, d, mat, x, y, z, rz = 0, ry = 0) => { const p = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); p.position.set(x, y, z); p.rotation.set(0, ry, rz); p.userData.casse = true; voiture.add(p); return p; };
    const bord = I.clone().addScaledVector(d, -creux * 0.85);
    if (!toit) {
      if (Math.abs(d.z) > 0.85) { // choc bien à l'avant ou à l'arrière : le pare-chocs est touché
        const sens = Math.sign(d.z), nom = "parechoc" + sens, ancien = voiture.children.find(c => c.name === nom);
        if (ancien) voiture.remove(ancien); // deuxième choc : le pare-chocs est arraché
        else if (force >= 8) ajouter(large * 0.7, 0.1, 0.09, ferraille, 0.12, 0.3, bord.z + sens * 0.04, -0.2, sens * 0.1).name = nom; // il pend d'un côté
      }
      for (let k = 0; k < 8; k++) { // éraflures et trous à l'endroit du choc
        const t = (k - 3.5) * 0.11;
        ajouter(0.11 + (k % 4) * 0.02, 0.05, 0.04, k % 2 ? verreCasse : ferraille, bord.x + d.z * t + d.x * 0.08, 0.6 + ((k * 7 + graine) % 3) * 0.07, bord.z - d.x * t + d.z * 0.08, k * 1.3, a);
      }
      if (d.z > 0.7 && force >= 15) voiture.userData.capot = true;
    }
    voiture.userData.stade = -1; // réapplique l'assombrissement et les portes
    voiture.position.copy(pose); voiture.rotation.copy(rot); voiture.updateMatrixWorld(true);
  };
  const habiller = (m, cle, dt) => { // tôle froissée, portes entrouvertes puis arrachées, fumée, feu, puis carcasse
    const e = degats.get(cle);
    if (m.userData.dg !== e) { // voiture réparée ou réutilisée : tôle neuve
      m.traverse(o => { const u = o.userData; if (u.tole) { o.geometry.dispose(); o.geometry = u.tole; o.material = u.peinture; u.neuf = null; delete u.tole; delete u.fele; } });
      for (const c of m.children.filter(c => c.userData.casse)) m.remove(c);
      m.userData.capot = false; m.userData.stade = -1;
      m.userData.dg = e; m.userData.bosses = 0;
    }
    const neuves = e ? e.bosses.length - m.userData.bosses : 0; // un seul jet de débris, au moment du choc
    while (e && m.userData.bosses < e.bosses.length) { const [cote, force] = e.bosses[m.userData.bosses]; froisser(m, cote, force, ++m.userData.bosses + cle); if (neuves === 1 && m.visible) gicler(m, cote, force); }
    if (e && e.hp > 0 && e.hp <= 15) abimer(cle, dt * 1.5); // en feu : elle finit par exploser
    const hp = e ? e.hp : 100, stade = hp <= 0 ? 3 : hp < 30 ? 2 : hp < 65 ? 1 : 0;
    if (stade !== (m.userData.stade || 0)) {
      m.userData.stade = stade;
      m.traverse(o => {
        const u = o.userData;
        if (o.isMesh) {
          u.neuf = u.neuf || o.material;
          const sombre = x => { const c = x.clone(); c.color.multiplyScalar(stade === 3 ? 0.12 : stade === 2 ? 0.7 : 0.9); return c; };
          o.material = !stade ? u.neuf : Array.isArray(u.neuf) ? u.neuf.map(sombre) : sombre(u.neuf);
        }
        if (u.casse) return;
        if (/^(door|bonnet|boot|tailgate|sliding|rear_door)/i.test(o.name)) {
          u.q = u.q || o.quaternion.clone(); o.quaternion.copy(u.q); const avant = o.visible; o.visible = stade < 2 || /_(FR|RL)/.test(o.name);
          if (stade && u.open) o.quaternion.setFromAxisAngle(new THREE.Vector3(...u.open.axis).normalize(), u.open.deg * Math.PI / 180 * (stade === 1 ? 0.2 : 0.6));
          if (/^bonnet/i.test(o.name) && m.userData.capot) { // capot sauté et tordu
            o.visible = true;
            if (u.open) o.quaternion.setFromAxisAngle(new THREE.Vector3(...u.open.axis).normalize(), u.open.deg * Math.PI / 180 * 0.55);
            o.rotateZ(0.12);
          }
          if (avant && !o.visible && stade === 2) arracher(o);
        }
      });
    }
    if (stade >= 1 && Math.random() < dt * (stade === 1 ? 4 : 9)) { // fumée du capot : blanche, puis noire, puis des flammes
      const feu = hp <= 15 && Math.random() < 0.55, avant = stade === 3 ? 0 : 1.6;
      effet(new THREE.Vector3(m.position.x + Math.sin(m.rotation.y) * avant, m.position.y + 1.1, m.position.z + Math.cos(m.rotation.y) * avant), feu ? 0.3 : 0.45, feu ? 0xff6a00 : stade === 1 ? 0xd8d8d8 : 0x2b2b2b, feu ? 0.5 : 1.1);
    }
  };
  const tourner = (m, v, dt) => m.traverse(o => { if (/^wheel/i.test(o.name)) o.rotation.x += v * dt / 0.38; });
  const abimer = (cle, n, cote) => {
    let e = degats.get(cle); if (!e) degats.set(cle, e = { hp: 100, fin: 0, bosses: [] });
    if (e.hp <= 0) return;
    if (cote && n >= 3 && e.bosses.length < 10) e.bosses.push([cote, n]);
    e.hp -= n; if (e.hp > 0) return;
    e.fin = performance.now() + 20000; // carcasse 20 s, puis réparée
    const m = affichees.get(cle) || garees.find(g => g.cle === cle)?.m || lancees.find(l => l.s.cle === cle)?.s.m || (moi?.cle === cle ? moi.m : [...distantes.values()].find(d => d.cle === cle)?.m);
    if (m) exploser(m.position.clone().setY(m.position.y + 1));
  };
  const lancees = []; // voitures qui roulent sans conducteur : { s: état de conduite, P: position, age, calme }
  const libres = () => [...garees, ...lancees.map(l => l.s)].map(g => [g.cle, g.m]);
  const vehicules = () => [...affichees, ...libres()].filter(([cle]) => !epave(cle)).map(([cle, m]) => ({ auto: cle, p: m.position, ry: m.rotation.y }));

  const allure = new Map(); // par voiture : part de sa vitesse normale (0 = arrêtée)
  function rouler(t, dt, P, aPied) {
    voler(dt); map.feux(t);
    for (const [cle, e] of degats) if (e.hp <= 0 && performance.now() > e.fin) degats.delete(cle);
    for (const g of garees) habiller(g.m, g.cle, dt);
    for (const l of lancees) habiller(l.s.m, l.s.cle, dt);
    if (moi) habiller(moi.m, moi.cle, dt);
    for (const d of distantes.values()) habiller(d.m, d.cle, dt);
    const occupees = new Set([...distantes.values()].map(d => d.cle));
    const proches = [];
    for (const r of routes) {
      if (P.x < r.x0 - 350 || P.x > r.x1 + 350 || P.z < r.z0 - 350 || P.z > r.z1 + 350) continue;
      for (const sens of r.ville ? [1] : [1, -1]) for (let k = 0; k < r.n; k++) {
        const cle = r.id * 1000 + k * 2 + (sens > 0 ? 0 : 1);
        if (prises.has(cle) || occupees.has(cle)) continue;
        let d, vit = r.v;
        if (r.ville) { // un côté d'îlot par feu vert : 12 s de route, puis arrêt à la ligne jusqu'au vert
          const u = t - (retard.get(cle) || 0), m = Math.floor(u / 15), a = Math.min(1, (u - m * 15) / 12), cote = r.L / 4;
          d = ((((m + 2 * k) % 4) + 1) * cote - 10 + cote * a * a * (3 - 2 * a)) % r.L;
          vit = cote * 6 * a * (1 - a) / 12;
        } else { const brut = (k * r.L / r.n + r.v * (t - (retard.get(cle) || 0))) % r.L; d = sens > 0 ? brut : r.L - brut; }
        let [x, z, dx, dz] = surRoute(r, d); dx *= sens; dz *= sens;
        if (!r.ville) { x -= dz * r.w / 4; z += dx * r.w / 4; } // on roule à droite (les boucles de ville sont déjà dans leur voie)
        const loin = Math.hypot(x - P.x, z - P.z);
        if (loin < 300) proches.push({ cle, x, z, dx, dz, loin, vit, r, sens, d });
      }
    }
    // bouchons temporaires, au même moment pour tous : les voitures arrivent une à une puis repartent
    const hasard = n => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
    bouchons.forEach(({ r, fin }, j) => {
      const horloge = t + j * 67, tour = Math.floor(horloge / 240), u = horloge - tour * 240, graine = tour * 7 + j;
      if (hasard(graine) < 0.4) return; // pas de bouchon ici cette fois
      const taille = 5 + Math.floor(hasard(graine + 0.5) * 10);
      for (let i = 0; i < taille; i++) {
        const cle = 9000000 + j * 100 + i, attente = Math.max(0, 10 + i * 4 - u) * 9, depart = Math.max(0, u - 150 - i * 2.5), parti = 1.5 * depart * depart;
        if (prises.has(cle) || occupees.has(cle) || attente > 120 || parti > 150) continue;
        const phase = t * 0.7 - i * 0.6, calme = !attente && !depart;
        const d = fin - i * 6.5 - attente + parti + (calme ? Math.sin(phase) * 0.7 : 0);
        if (d < 0 || d > r.L) continue;
        let [x, z, dx, dz] = surRoute(r, d); x -= dz * r.w / 4; z += dx * r.w / 4;
        const loin = Math.hypot(x - P.x, z - P.z);
        if (loin < 300) proches.push({ cle, x, z, dx, dz, loin, vit: attente ? 9 : depart ? 3 * depart : Math.cos(phase) * 0.49, r, sens: 1, d });
      }
    });
    // conduite « intelligente » : freinage progressif selon la distance libre devant, puis redémarrage en douceur
    const gens = marcheurs.filter(q => q.root.visible && !q.couche).map(q => q.root.position);
    if (aPied || moi) gens.push(P);
    for (const c of proches) {
      if (c.cle >= 9000000) continue; // les bouchons ont leur propre mouvement
      const marge = (c.vit * 1.2 + 4) / adherence; // distance de freinage : plus longue quand on roule vite
      let cible = 1;
      const freiner = (distance, arret) => { cible = Math.min(cible, Math.max(0, (distance - arret) / marge)); };
      for (const o of proches) {
        if (o === c || o.r !== c.r || o.sens !== c.sens) continue;
        let e = (o.d - c.d) * c.sens; if (c.r.ville) e = (e + c.r.L) % c.r.L;
        if (e > 0 && e < 40) freiner(e, 7);
      }
      const devantMoi = (p, large, arret) => { const ex = p.x - c.x, ez = p.z - c.z, av = ex * c.dx + ez * c.dz; if (av > 0 && av < 40 && Math.abs(ez * c.dx - ex * c.dz) < large) freiner(av, arret); };
      if (!c.r.ville) for (const g of garees) devantMoi(g.m.position, 2, 7);
      for (const p of gens) if (p !== P || Math.abs(P.y - map.sol(c.x, c.z, c.dx, c.dz)) <= 2) devantMoi(p, 1.8, 5);
      const avant = allure.get(c.cle) ?? 1, f = cible < avant ? cible : Math.min(cible, avant + dt * 0.5); // freine vite, repart doucement
      allure.set(c.cle, f);
      let pris = (retard.get(c.cle) || 0) + dt * (1 - f);
      if (c.r.ville && f === 1) { // en ville : à la ligne d'arrêt, on attend de revenir dans le rythme des feux
        const decale = pris % 15, u = (((t - pris) % 15) + 15) % 15;
        if (decale > 0.001 && u >= 12) pris += Math.min(dt, 15 - decale);
      }
      if (pris) retard.set(c.cle, pris);
      c.vit *= f;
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
      tourner(m, c.vit, dt);
      const y = map.sol(c.x, c.z, c.dx, c.dz);
      m.position.set(c.x, y + 0.17, c.z);
      m.rotation.y = Math.atan2(c.dx, c.dz);
      m.rotation.x = -Math.atan2(map.sol(c.x + c.dx * 2, c.z + c.dz * 2, c.dx, c.dz) - map.sol(c.x - c.dx * 2, c.z - c.dz * 2, c.dx, c.dz), 4);
      const devant = (P.x - c.x) * c.dx + (P.z - c.z) * c.dz, cote = (P.z - c.z) * c.dx - (P.x - c.x) * c.dz;
      if (Math.abs(P.y - y) > 2 || (!aPied && !moi)) return;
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
    for (const l of lancees) if (Math.abs(l.s.v) < 5 && !l.s.enAir) voir(l.s.m, l.s.cle); // on peut la rattraper quand elle ralentit
    return best;
  };
  const monter = P => {
    const c = voisine(P); if (!c) return false;
    const n = lancees.findIndex(l => l.s.m === c.m);
    if (n >= 0) { // on reprend le volant d'une voiture encore en mouvement : elle garde sa vitesse
      const [l] = lancees.splice(n, 1); moi = l.s;
      P.x = l.P.x; P.y = l.P.y; P.z = l.P.z; P.ry = l.P.ry; P.vy = 0;
      return true;
    }
    const i = garees.findIndex(g => g.m === c.m);
    const toit = garees[i]?.toit;
    if (i >= 0) garees.splice(i, 1); else { affichees.delete(c.cle); prises.add(c.cle); }
    moi = { cle: c.cle, m: c.m, v: 0, toit };
    c.m.userData.car = true; moteurs.add(c.m);
    P.x = c.m.position.x; P.y = c.m.position.y - (toit ? 1.57 : 0); P.z = c.m.position.z; P.ry = c.m.rotation.y; P.vy = 0;
    return true;
  };
  const garer = (s, y) => { // la voiture reste là, à l'arrêt
    s.v = 0; s.m.userData.driver = null; s.m.userData.speed = 0; s.m.rotation.x = 0; s.m.rotation.z = s.toit ? Math.PI : 0;
    s.m.position.y = floorAt(s.m.position.x, s.m.position.z, y + 0.5) + 0.17 + (s.toit ? 1.4 : 0); // pas de voiture qui flotte
    garees.push(s);
    if (garees.length > 4) { const g = garees.shift(); scene.remove(g.m); moteurs.delete(g.m); prises.delete(g.cle); }
  };
  // côté de sortie : conducteur (à gauche), ou à droite si un mur gêne, 0 si les deux sont bouchés
  const porte = (P, ecart) => [1, -1].find(c => { const x = P.x + Math.cos(P.ry) * ecart * c, z = P.z - Math.sin(P.ry) * ecart * c; return !map.around(x, z, P.y).some(b => b.h > P.y + 0.5 && map.inside(b, x, z, 0.4)); }) || 0;
  const descendre = P => {
    if (!moi) return;
    const s = moi; moi = null;
    garer(s, P.y);
    const c = porte(P, 2), ry = P.ry;
    P.x += Math.cos(ry) * 2 * c; P.z -= Math.sin(ry) * 2 * c;
  };
  // saut en marche : la voiture continue seule ; renvoie l'élan que garde le joueur
  const sauter = P => {
    if (!moi) return null;
    const s = moi; moi = null;
    const cap = s.cap ?? P.ry, c = porte(P, 1.7), ry = P.ry;
    lancees.push({ s, P: { x: P.x, y: P.y, z: P.z, ry, vy: 0 }, age: 0, calme: 0 });
    if (lancees.length > 3) { const l = lancees.shift(); garer(l.s, l.P.y); }
    s.m.userData.driver = "seule"; // le moteur s'entend encore
    P.x += Math.cos(ry) * 1.7 * c; P.z -= Math.sin(ry) * 1.7 * c;
    return { vx: Math.sin(cap) * s.v + Math.cos(ry) * 3 * c, vz: Math.cos(cap) * s.v - Math.sin(ry) * 3 * c, vy: s.vy || 0, vitesse: Math.abs(s.v) };
  };
  // fait avancer les voitures abandonnées avec la même physique que la conduite ; renvoie leurs chocs
  const seules = (dt, bornes) => {
    const chocs = [];
    for (let i = lancees.length - 1; i >= 0; i--) {
      const l = lancees[i], s = l.s; l.age += dt;
      if (epave(s.cle)) { lancees.splice(i, 1); garer(s, l.P.y); continue; }
      const garde = moi; moi = s;
      const v = conduire(dt, l.P, 0, false, false, l.age > 20, bornes); // après 20 s, frein à main
      moi = garde;
      s.m.userData.speed = v;
      if (s.coup || s.impact > 12) chocs.push({ cle: s.cle, coup: s.coup, choc: s.impact, zone: s.zone });
      l.calme = !s.enAir && Math.abs(v) < 0.4 ? l.calme + dt : 0;
      if (l.calme > 0.5 || (l.age > 30 && !s.enAir)) { lancees.splice(i, 1); garer(s, l.P.y); }
    }
    return chocs;
  };
  const borner = (v, a, b) => Math.max(a, Math.min(b, v));
  const angle = a => Math.atan2(Math.sin(a), Math.cos(a));
  // ressort amorti (caisse sur ses suspensions) : renvoie [position, vitesse]
  const ressort = (x, vx, but, raideur, amorti, dt) => { vx += ((but - x) * raideur - vx * amorti) * dt; return [x + vx * dt, vx]; };
  // volant : -1 (gauche) à 1 (droite) ; gaz et frein : vrai ou faux. Freiner à l'arrêt = marche arrière.
  // bascule : en l'air, positif = lever le nez, négatif = piquer.
  function conduire(dt, P, volant, gaz, frein, main, bornes, bascule = 0) {
    if (!moi) return 0;
    if (epave(moi.cle)) { moi.v = 0; descendre(P); return 0; }
    let v = moi.v;
    const avantV = v;
    moi.impact = 0; moi.coup = null;
    if (P.y < SEA - 0.4) { v *= Math.exp(-dt * 0.9); v = Math.max(-5, Math.min(11, v)); moi.vy = Math.max(-4, moi.vy || 0); } // sous l'eau : lourd et lent
    const pv = degats.get(moi.cle)?.hp ?? 100, f = pv >= 65 ? 1 : pv >= 30 ? 0.75 : 0.45; // moteur abîmé
    // le sol sous les quatre roues : pente en long (gravité) et dévers (la voiture penche)
    const relief = () => {
      const s = Math.sin(P.ry), c = Math.cos(P.ry), h = (av, ga) => map.floor(P.x + s * av + c * ga, P.z + c * av - s * ga, P.y + 0.5, true);
      let long = (h(1.6, 0) - h(-1.6, 0)) / 3.2, travers = (h(0, 0.85) - h(0, -0.85)) / 1.7;
      if (Math.abs(long) > 0.65) long = 0;      // un bord de pont ou un fossé n'est pas une pente
      if (Math.abs(travers) > 0.65) travers = 0;
      return [long, travers];
    };
    let [pente, devers] = relief();
    const enVol = moi.enAir && moi.vol > 0.25; // un petit sursaut ne coupe pas le volant
    if (!enVol) { // le poids de la voiture : freine en montée, pousse en descente
      let pesanteur = -32 * pente / Math.hypot(1, pente);
      // le moteur garde toujours un peu de marge : on grimpe lentement, mais on ne reste pas bloqué
      if (gaz && pesanteur < 0) pesanteur = Math.max(pesanteur, -0.7 * (moi.m.userData.acc || 13) * f);
      if (frein && !gaz && v <= 0.5 && pesanteur > 0) pesanteur = Math.min(pesanteur, 5); // marche arrière en côte
      v += pesanteur * dt;
    }
    // dérapage : vite, en tournant, avec le frein (ou Espace sur ordinateur)
    moi.derive = !enVol && !moi.toit && Math.abs(v) > 14 && Math.abs(volant) > 0.5 && (main || frein);
    if (enVol) v -= v * 0.02 * dt; // en l'air : ni moteur ni frein, juste l'air
    else if (moi.toit && !moi.enAir) v -= Math.sign(v) * Math.min(Math.abs(v), 14 * dt); // sur le toit : ça racle
    else if (moi.derive) v -= Math.sign(v) * 7 * dt;
    else if (main) v -= Math.sign(v) * Math.min(Math.abs(v), 28 * dt);
    else if (gaz) v += (v < 0 ? 30 : (moi.m.userData.acc || 13) * f * Math.max(0, 1 - v / ((moi.m.userData.top || 42) * f + 2))) * dt;
    else if (frein) v -= (v > 0.5 ? 26 * adherence : 7) * dt;
    else v -= Math.sign(v) * Math.min(Math.abs(v), (0.6 + Math.abs(v) * 0.1) * dt); // roue libre : la pente l'emporte
    const maxi = (moi.m.userData.top || 42) * f;
    if (v > maxi && pente > -0.03 && !enVol) v -= 8 * dt; // l'élan de la descente s'use sur le plat
    v = Math.max(-9, Math.min(maxi * 1.2, v)); // en descente, on dépasse un peu la vitesse maximale

    // ---------- en l'air : la voiture a de l'inertie en rotation, mais file sur sa lancée (moi.cap) ----------
    if (enVol) {
      moi.cap ??= P.ry;
      // une touche déjà tenue au décollage (accélérer, tourner) ne fait rien tant qu'on ne l'a pas relâchée
      if (Math.abs(volant) < 0.25 || Math.sign(volant) !== moi.tenuV) moi.tenuV = 0;
      if (Math.abs(bascule) < 0.25 || Math.sign(bascule) !== moi.tenuB) moi.tenuB = 0;
      const tourne = moi.tenuV ? 0 : volant, penche = moi.tenuB || Math.abs(bascule) < 0.25 ? 0 : bascule;
      moi.wy = borner((moi.wy || 0) * Math.exp(-dt * 1.2) - tourne * 5 * dt, -1.4, 1.4); // en l'air : pas plus vite qu'au sol
      moi.wx = borner(moi.wx * Math.exp(-dt * 0.6) - penche * 7 * dt, -3.5, 3.5);
      moi.wz *= Math.exp(-dt * 0.8);
      // sans commande, la voiture revient doucement vers sa trajectoire (le moteur pèse à l'avant)
      const nez = borner(-Math.atan2(moi.vy, Math.max(14, Math.abs(v))) * Math.sign(v), -0.4, 0.5);
      if (!penche && Math.abs(angle(nez - moi.ax)) < 0.9) moi.wx += angle(nez - moi.ax) * 2.5 * dt;
      if (Math.abs(angle(moi.az)) < 0.9) moi.wz -= angle(moi.az) * 2 * dt;
      moi.vrille = (moi.vrille || 0) + Math.abs(moi.wy) * dt + (penche ? Math.abs(moi.wx) * dt : 0);
    }
    const virage = enVol ? moi.wy * dt : moi.toit ? 0 : -volant * Math.sign(v) * Math.min(1, Math.abs(v) / 7) * (1.9 - Math.min(1, Math.abs(v) / 40)) * dt * (Math.abs(v) > 12 ? adherence : 1) * (moi.derive ? 1.5 : 1);
    const ry = P.ry + virage;
    const fx = Math.sin(moi.cap ?? ry), fz = Math.cos(moi.cap ?? ry);
    const x = Math.max(bornes.x0, Math.min(bornes.x1, P.x + fx * v * dt)), z = Math.max(bornes.z0, Math.min(bornes.z1, P.z + fz * v * dt)), sol = map.floor(x, z, P.y + 0.5, true);
    const noyade = false, dansEau = P.y < SEA - 0.4; // la plage arrête la voiture, mais on peut tomber à l'eau de haut
    const bout = Math.sign(v) * 2.1;
    // on balaie tout le trajet de l'avant : à pleine vitesse, un tronc ou une glissière ne doit pas être sauté
    const pas = Math.max(1, Math.ceil(Math.abs(v) * dt / 0.3)), heurtes = [];
    const touches = [-0.85, 0, 0.85].filter(c => {
      for (let n = 1; n <= pas; n++) {
        const px = P.x + (x - P.x) * n / pas + fx * bout + fz * c, pz = P.z + (z - P.z) * n / pas + fz * bout - fx * c;
        const b = map.around(px, pz, P.y).find(b => b.h > P.y + 0.5 && map.inside(b, px, pz));
        if (b) { heurtes.push({ b, c }); return true; }
      }
      return false;
    });
    let mur = touches.length > 0;
    // glissière prise en biais : on la longe en frottant au lieu de s'arrêter net
    if (mur && !enVol && heurtes.every(h => h.b.rail)) {
      const b = heurtes[0].b, long = fx * b.c - fz * b.s; // cosinus entre ma route et la glissière
      if (Math.abs(long) > 0.6) {
        const cote = Math.sign((P.x - b.x) * b.s + (P.z - b.z) * b.c) || 1; // de quel côté je suis
        const cap = Math.atan2(b.c * Math.sign(long), -b.s * Math.sign(long)); // la direction de la glissière, dans mon sens
        const nx = b.s * cote, nz = b.c * cote; // vers l'extérieur de la glissière
        let recul = 0;
        for (const c of [-0.85, 0.85]) { // les deux coins avant, une fois redressé, restent hors de la barre
          const qx = P.x + Math.sin(cap) * bout + Math.cos(cap) * c, qz = P.z + Math.cos(cap) * bout - Math.sin(cap) * c;
          recul = Math.max(recul, b.hd + 0.05 - ((qx - b.x) * nx + (qz - b.z) * nz));
        }
        const avance = Math.abs(v * long) * dt * Math.sign(v);
        P.x += nx * recul + Math.sin(cap) * avance; P.z += nz * recul + Math.cos(cap) * avance; P.ry = cap;
        v *= 1 - (1 - Math.abs(long)) * 0.5 - dt * 0.5;
        mur = false; heurtes.length = 0; moi.frotte = true;
      }
    }
    const choc = [...affichees, ...libres()].find(([, m]) => { const d = Math.hypot(m.position.x - x, m.position.z - z); return d < 2.8 && d < Math.hypot(m.position.x - P.x, m.position.z - P.z) && Math.abs(m.position.y - P.y) < 2; });
    if (mur || choc || noyade) {
      const force = Math.abs(v);
      if (force > 6 && !noyade) {
        const c = touches.length === 1 ? touches[0] : 0, m2 = choc?.[1];
        const wx = m2 ? m2.position.x - x : fx * bout + fz * c, wz = m2 ? m2.position.z - z : fz * bout - fx * c;
        moi.coup = { force, cote: 10 + angle(Math.atan2(wx, wz) - ry - (moi.glisse || 0)), autre: choc?.[0], coteAutre: m2 && 10 + angle(Math.atan2(-wx, -wz) - m2.rotation.y) };
      }
      v = -v * 0.2; if (enVol) P.ry = ry; } // mur, autre voiture ou mer : on rebondit (en l'air, on continue de tourner)
    else if (!moi.frotte) { P.x = x; P.z = z; P.ry = ry; }
    moi.frotte = false;

    // ---------- gravité : lourde, avec élan aux bosses, puis les suspensions encaissent ----------
    [pente, devers] = relief();
    const solX = -Math.atan(pente), solZ = Math.atan(devers);
    if (moi.sx === undefined) { moi.sx = solX; moi.sz = solZ; }
    const dessous = map.floor(P.x, P.z, P.y + 0.5, true), monte = Math.max(-16, Math.min(16, v * pente));
    const vy = moi.vy || 0, g = moi.enAir ? (vy > 0 ? 17 : 24) : 12; // monte avec élan, retombe lourdement
    const libre = P.y + (vy - g * dt / 2) * dt;
    // on décolle au sommet d'une côte (élan vertical en trop) ou quand le sol se dérobe
    if (moi.enAir ? libre > dessous : libre > dessous + 0.35 || (vy - monte > 2.2 && libre > dessous + 0.004)) {
      if (!moi.enAir) { // décollage : la voiture garde le mouvement de rotation qu'elle avait
        moi.ax = moi.sx + moi.bx; moi.az = moi.sz + moi.bz + (moi.toit ? Math.PI : 0);
        moi.wx = borner(moi.vsx || 0, -1.2, 1.2) + 0.15; moi.wz = borner(moi.vsz || 0, -1.2, 1.2); moi.wy = borner(virage / dt, -1.4, 1.4);
        moi.tenuV = Math.abs(volant) > 0.25 ? Math.sign(volant) : 0; moi.tenuB = Math.abs(bascule) > 0.25 ? Math.sign(bascule) : 0;
      }
      moi.vy = Math.max(-55, (!moi.enAir && vy > 1 ? vy * 1.15 : vy) - g * dt);
      moi.enAir = true; P.y = libre; moi.vol = P.y - dessous;
      moi.ax += moi.wx * dt; moi.az += moi.wz * dt;
    } else {
      const choc = monte - vy; // vitesse à laquelle on tape le sol
      const atterrit = moi.enAir;
      P.y = dessous; moi.vol = 0;
      if (atterrit) {
        // retombé après un salto, nez vers l'arrière : on garde la direction du nez (même posture, écrite à l'endroit du nouveau cap)
        if (Math.cos(moi.ax) < 0) { P.ry += Math.PI; moi.ax = Math.PI - moi.ax; moi.az += Math.PI; moi.wx = -moi.wx; }
        moi.toit = Math.cos(moi.az) < 0;
        const cibleZ = solZ + (moi.toit ? Math.PI : 0);
        const ex = angle(moi.ax - solX), ez = angle(moi.az - cibleZ), ecart = Math.max(Math.abs(ex), Math.abs(ez));
        // partie qui touche le sol : toit, nez, coffre ou flanc (à plat : dessous, rien à froisser)
        moi.zone = moi.toit ? 20 : ex > 0.5 ? 10 : ex < -0.5 ? 10 + Math.PI : ez > 0.5 ? 10 - Math.PI / 2 : ez < -0.5 ? 10 + Math.PI / 2 : 0;
        moi.bx = borner(ex, -0.35, 0.35); moi.bz = borner(ez, -0.3, 0.3); moi.bxv = borner(moi.wx, -3, 3); moi.bzv = borner(moi.wz, -3, 3);
        moi.sx = solX; moi.sz = solZ;
        moi.susV = -Math.min(choc, 16) * 0.16; // les suspensions s'écrasent
        if (choc > 4 || ecart > 0.5) {
          moi.impact = choc * 0.75; // les voitures encaissent bien les chutes
          for (let k = 0; k < Math.min(10, choc / 2); k++) effet(new THREE.Vector3(P.x + (Math.random() - 0.5) * 2.4, P.y + 0.25, P.z + (Math.random() - 0.5) * 3.4), 0.25 + Math.random() * 0.3, k % 3 || choc < 11 ? 0xb9ab90 : 0xffb12b, 0.35 + Math.random() * 0.3);
        }
        if (ecart > 1) { moi.impact = Math.max(moi.impact, 16); v *= 0.3; moi.bx = moi.bz = moi.bxv = moi.bzv = 0; } // sur le nez ou sur le toit
        else if (ecart > 0.5) v *= 0.8;
        if (moi.toit) { moi.impact = Math.max(moi.impact, 16); v *= 0.5; }
      }
      if (dessous < SEA - 1 && atterrit) { v *= 0.5; moi.enAir = false; moi.vy = 0; }
      else if (atterrit && choc > 7) { // grosse chute : petit rebond
        moi.vy = monte + Math.min(5, choc * 0.18); P.y += 0.02; v *= choc > 14 ? 0.8 : 0.95;
        moi.ax = solX + moi.bx; moi.az = solZ + moi.bz + (moi.toit ? Math.PI : 0); moi.wx = moi.bxv * 0.4; moi.wz = moi.bzv * 0.4;
      } else { moi.enAir = false; moi.vy = atterrit ? monte : vy + (monte - vy) * Math.min(1, dt * 14); }
    }
    // retour au sol : la voiture garde l'angle où elle est tournée et repart dans cette direction
    if (moi.cap != null && !moi.enAir) {
      v *= 0.6 + 0.4 * Math.max(0, Math.cos(P.ry - moi.cap)); // posée de travers : on perd un peu de vitesse
      moi.cap = null;
    }
    // coincé sur le toit : à l'arrêt, maintenir gauche ou droite pour se remettre sur les roues
    moi.redresse = moi.toit && !moi.enAir && Math.abs(v) < 1 && Math.abs(volant) > 0.5 ? (moi.redresse || 0) + dt : 0;
    if (moi.redresse > 1.5) { moi.toit = false; moi.redresse = 0; moi.susV = -2; }
    moi.v = v;

    // ---------- la caisse : suit le sol, s'écrase, se cabre à l'accélération, plonge au freinage, penche en virage ----------
    const m = moi.m, vole = moi.enAir && moi.vol > 0.25;
    [moi.sus, moi.susV] = ressort(moi.sus || 0, moi.susV || 0, 0, 140, 10, dt);
    moi.sus = borner(moi.sus, -0.16, 0.22);
    if (moi.bx === undefined) moi.bx = moi.bxv = moi.bz = moi.bzv = 0;
    if (!moi.enAir) {
      const k = Math.min(1, dt * 16), sx = moi.sx + (solX - moi.sx) * k, sz = moi.sz + (solZ - moi.sz) * k;
      moi.vsx = (moi.vsx || 0) + ((sx - moi.sx) / dt - (moi.vsx || 0)) * Math.min(1, dt * 10);
      moi.vsz = (moi.vsz || 0) + ((sz - moi.sz) / dt - (moi.vsz || 0)) * Math.min(1, dt * 10);
      moi.sx = sx; moi.sz = sz;
      const accel = borner((v - avantV) / dt, -28, 28), lateral = v * virage / dt;
      [moi.bx, moi.bxv] = ressort(moi.bx, moi.bxv, borner(-accel * 0.0028, -0.06, 0.07), 90, 9, dt);
      [moi.bz, moi.bzv] = ressort(moi.bz, moi.bzv, borner(lateral * 0.0035, -0.09, 0.09), 80, 8, dt);
    }
    const rx = moi.enAir ? moi.ax : moi.sx + moi.bx, rz = moi.enAir ? moi.az : moi.sz + moi.bz + (moi.toit ? Math.PI : 0);
    moi.tg = vole ? moi.ax : null; // envoyé aux autres joueurs
    m.position.set(P.x, P.y + 0.17 + moi.sus + (vole || moi.toit ? 0.7 * (1 - Math.cos(rx) * Math.cos(rz)) : 0), P.z);
    m.rotation.set(rx, P.ry + (moi.glisse = (moi.glisse || 0) + ((moi.derive ? -volant * 0.5 : 0) - (moi.glisse || 0)) * Math.min(1, dt * 7)), rz);
    tourner(m, v, dt);
    return v;
  }
  const donner = (P, x, z, ry, meilleure) => { // voiture au hasard (ou la plus rapide), posée sous le joueur
    let cle = 9000000 + Math.floor(Math.random() * 900000);
    if (meilleure && charges.length) { // le numéro fixe le modèle : les autres joueurs voient la même voiture
      const top = charges.reduce((b, c, i) => c.userData.top > charges[b].userData.top ? i : b, 0);
      cle += top - cle % charges.length;
    }
    const m = fabrique(cle % APPARENCES), y = floorAt(x, z, 1e5);
    m.position.set(x, y + 0.17, z); m.rotation.set(0, ry, 0);
    garees.push({ cle, m, v: 0 }); P.x = x; P.y = y; P.z = z; monter(P);
  };
  // les autres joueurs : cle = null quand ils descendent ou s'en vont
  const distante = (id, cle, pos, ry, tg) => {
    let d = distantes.get(id);
    if (d && d.cle !== cle) { d.m.userData.driver = null; moteurs.delete(d.m); scene.remove(d.m); distantes.delete(id); d = null; }
    if (cle === null) return;
    if (!d) { distantes.set(id, d = { cle, m: fabrique(cle % APPARENCES) }); const m = affichees.get(cle); if (m) { m.visible = false; reserve.push(m); affichees.delete(cle); } }
    const avance = Math.hypot(pos.x - d.m.position.x, pos.z - d.m.position.z), dy = pos.y + 0.1 - d.m.position.y;
    const nez = avance > 0.05 ? Math.max(-0.45, Math.min(0.6, -Math.atan2(dy, avance))) : 0;
    d.m.rotation.x += Math.atan2(Math.sin(nez - d.m.rotation.x), Math.cos(nez - d.m.rotation.x)) * 0.15; // pas de tour complet à l'envers après un salto
    const ici = performance.now(), brut = d.vu ? avance / Math.max(0.008, (ici - d.vu) / 1000) : 0; d.vu = ici;
    Object.assign(d.m.userData, { car: true, driver: id, speed: (d.m.userData.speed || 0) * 0.9 + Math.min(60, brut) * 0.1 }); moteurs.add(d.m);
    d.m.position.set(pos.x, pos.y + 0.1, pos.z); d.m.rotation.y = ry;
    if (tg) { d.m.rotation.x = tg; d.m.position.y += 0.7 * (1 - Math.cos(tg)); }
  };

  return {
    update(t, dt, P, aPied) { rouler(t, dt, P, aPied); marcher(t, dt, P); },
    pietons, toucher, vehicules, abimer, sante: cle => degats.get(cle)?.hp ?? 100, moteurs, proche: voisine, monter, descendre, sauter, seules, donner, conduire, distante,
    get voiture() { return moi; }
  };
}
return { creerTrafic };
})();

// ==================== courses, météo et crocodiles ====================
const { creerPlus } = (() => {
/* MoDa : STA III, courses, météo et crocodiles.
   Les tracés des courses et la position du marais sont dans sta3-map.js. */
const METEO = ["clair", "clair", "pluie", "clair", "brouillard", "orage"];

function creerPlus(o) {
  const { THREE, scene, map, el, on, off, P, cam, floorAt, SEA, get, damage, etat, heure, net, WORLD, depart, pnj, panel, son } = o;
  const { R, set, onValue, uid, name } = net;
  const rien = e => console.warn("[STA III plus]", e);
  const bouton = (parent, texte, fn) => { const b = document.createElement("button"); b.textContent = texte; b.style.cssText = "display:block;width:100%;margin:5px 0;padding:9px 12px;border:1px solid #fff6;border-radius:8px;background:#222d;color:#fff;font:700 13px sans-serif"; on(b, "pointerdown", e => { e.stopPropagation(); fn(b); }); parent.appendChild(b); return b; };

  // ---------- courses ----------
  const coin = el("right:90px;top:calc(112px + env(safe-area-inset-top));width:130px");
  const panneau = el("left:50%;top:50%;transform:translate(-50%,-50%);width:min(340px,90vw);max-height:80vh;overflow:auto;padding:12px;border-radius:12px;background:#000e;color:#fff;font:600 13px sans-serif;display:none;z-index:8");
  const info = el("left:0;right:0;top:calc(46px + env(safe-area-inset-top));text-align:center;pointer-events:none;color:#fff;font:800 18px sans-serif;text-shadow:0 0 4px #000");
  const fleche = el("left:50%;top:calc(72px + env(safe-area-inset-top));width:30px;margin-left:-15px;text-align:center;pointer-events:none;color:#ffd21f;font:900 30px sans-serif;text-shadow:0 0 4px #000;display:none", "▲");
  const balise = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd21f, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false, fog: false }));
  balise.visible = false; scene.add(balise);
  let reseau = null, course = null, records = {}, message = "", finMessage = 0, minuterie = 0;
  const dire = (t, s = 5) => { message = t; finMessage = performance.now() + s * 1000; };
  const chrono = ms => (ms / 1000).toFixed(1) + " s";

  const tracer = (air, pts) => {
    if (air) return pts.map(([x, z]) => [x, z]);
    reseau = reseau || graphe(map.voies);
    const route = chemin(reseau, pts[0], pts[1]), out = [route[1] || route[0]];
    let d = 0;
    for (let i = 2; i < route.length - 1; i++) { d += Math.hypot(route[i][0] - route[i - 1][0], route[i][1] - route[i - 1][1]); if (d >= 220) { out.push(route[i]); d = 0; } }
    out.push(route[route.length - 2]);
    return out;
  };
  const arreter = () => { course = null; stop.style.display = "none"; balise.visible = false; fleche.style.display = "none"; };
  const rejoindre = i => { const [nom, air, pts] = COURSES[i]; course = { i, nom, air, pts: tracer(air, pts), n: 0, debut: 0 };
    panneau.style.display = "none";
    const erreur = depart(air, course.pts[0], course.pts[1]);
    if (erreur) { arreter(); dire(erreur); return false; }
    stop.style.display = "block"; dire(nom + " : le chrono démarre dès que tu bouges"); return true; };
  const menu = () => {
    if (panneau.style.display !== "none") { panneau.style.display = "none"; return; }
    if (document.pointerLockElement) document.exitPointerLock();
    panneau.textContent = ""; panneau.style.display = "block";
    const meilleurs = Object.values(records.cascade || {}).sort((a, b) => b.t - a.t).slice(0, 3), c = document.createElement("div");
    c.textContent = "Cascades : " + (meilleurs.map((r, k) => `${k + 1}. ${r.n} ${r.t}`).join(" · ") || "aucun record"); panneau.appendChild(c);
    COURSES.forEach(([nom], i) => {
      const top = Object.values(records[i] || {}).sort((a, b) => a.t - b.t).slice(0, 3);
      bouton(panneau, nom, () => { if (rejoindre(i)) set(R(`${WORLD}/race`), { i, n: name || "?", u: uid, at: Math.round(heure() * 1000) }).catch(rien); });
      const d = document.createElement("div"); d.textContent = top.map((r, k) => `${k + 1}. ${r.n} ${chrono(r.t)}`).join(" · ") || "Aucun record"; panneau.appendChild(d);
    });
    bouton(panneau, "Fermer", () => { panneau.style.display = "none"; });
  };
  // l'organisateur attend au point de route le plus haut de la carte
  let som = null;
  for (const { pts, w } of map.routes) pts.forEach(([x, z], k) => { const y = floorAt(x, z, 1e5); if (!som || y > som.y) som = { x, z, y, w, a: pts[k - 1] || pts[k + 1] }; });
  const dx = som.x - som.a[0], dz = som.z - som.a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l;
  const gars = pnj("COURSES"), gx = som.x + nx * (som.w / 2 + 2), gz = som.z + nz * (som.w / 2 + 2), gy = floorAt(gx, gz, 1e5);
  gars.root.position.set(gx, gy, gz); gars.root.rotation.y = Math.atan2(-nx, -nz);
  const repere = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 250, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0x35c8ff, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false, fog: false }));
  repere.position.set(gx, gy + 128, gz); scene.add(repere);
  const pres = () => !etat().ko && Math.hypot(P.x - gx, P.z - gz) < 8 && Math.abs(P.y - gy) < 6;
  const parler = bouton(coin, "PARLER (K)", menu), stop = bouton(coin, "Abandonner", () => arreter());
  parler.style.display = stop.style.display = "none";
  on(window, "keydown", e => { if (e.code === "KeyK" && !e.repeat && (pres() || panneau.style.display !== "none")) menu(); }, true);
  const organisateur = dt => {
    gars.mx.update(dt);
    const la = pres(); parler.style.display = la ? "block" : "none";
    if (!la) panneau.style.display = "none";
    repere.visible = !course;
  };
  const invite = bouton(coin, "", () => { invite.style.display = "none"; rejoindre(+invite.dataset.i); }); invite.style.display = "none";
  off.push(onValue(R(`${WORLD}/race`), s => {
    const r = s.val(); if (!r || r.u === uid || !COURSES[r.i] || heure() * 1000 - r.at > 60000) return;
    invite.dataset.i = r.i; invite.textContent = `Rejoindre ${r.n} : ${COURSES[r.i][0]}`; invite.style.display = "block";
    son("balise"); clearTimeout(minuterie); minuterie = setTimeout(() => { invite.style.display = "none"; }, 30000);
  }, rien));
  off.push(onValue(R(`${WORLD}/records`), s => { records = s.val() || {}; }, rien));

  const courir = now => {
    info.textContent = now < finMessage ? message : "";
    if (!course) return;
    if (!course.n && Math.hypot(course.pts[0][0] - P.x, course.pts[0][1] - P.z) > 3) { course.n = 1; course.debut = now; }
    const [x, z] = course.pts[course.n], d = Math.hypot(x - P.x, z - P.z), rayon = course.air ? 60 : 18, v = etat().vehicule;
    const bon = course.air ? v === "air" : v === "auto";
    const y = course.air ? 0 : floorAt(x, z, 1000);
    balise.visible = true; balise.position.set(x, course.air ? 150 : y + 30, z); balise.scale.set(rayon / 2, course.air ? 300 : 60, rayon / 2);
    const f = cam.getWorldDirection(new THREE.Vector3());
    fleche.style.display = "block"; fleche.style.transform = `rotate(${Math.atan2(f.x, f.z) - Math.atan2(x - P.x, z - P.z)}rad)`;
    if (now >= finMessage) info.textContent = `${course.n}/${course.pts.length - 1} · ${Math.round(d)} m` + (course.debut ? " · " + chrono(now - course.debut) : " (départ)") + (bon ? "" : course.air ? " · prends un avion ou un hélico" : " · prends une voiture");
    if (!course.n || d > rayon || !bon) return;
    if (++course.n < course.pts.length) return son("balise");
    son("victoire");
    const t = Math.round(now - course.debut), ancien = records[course.i]?.[uid]?.t;
    dire(`Arrivée ! ${chrono(t)}` + (!ancien || t < ancien ? " · record perso" : ""), 8);
    if (!ancien || t < ancien) set(R(`${WORLD}/records/${course.i}/${uid}`), { n: name || "?", t }).catch(rien);
    arreter();
  };

  // ---------- météo (la même pour tous : elle dépend de l'heure) ----------
  let choix = "auto";
  const bloc = document.createElement("div"); bloc.style.cssText = "max-width:230px;margin-top:10px;color:#fff;font:700 13px sans-serif"; bloc.append("Météo (pour tous)", document.createElement("br")); panel.appendChild(bloc);
  const boutonsMeteo = ["auto", "clair", "pluie", "orage", "brouillard"].map(type => {
    const b = document.createElement("button"); b.textContent = type[0].toUpperCase() + type.slice(1); b.style.cssText = "padding:9px 10px;margin:6px 4px 0 0;border:1px solid #fff6;border-radius:6px;background:#333;color:#fff;font-weight:700";
    on(b, "pointerdown", e => { e.stopPropagation(); set(R(`${WORLD}/meteo`), type).catch(rien); }); bloc.appendChild(b); return [type, b];
  });
  off.push(onValue(R(`${WORLD}/meteo`), s => { choix = s.val() || "auto"; boutonsMeteo.forEach(([type, b]) => { b.style.background = type === choix ? "#c8202a" : "#333"; }); }, rien));
  const N = 1500, pos = new Float32Array(N * 6);
  for (let i = 0; i < N; i++) { const x = Math.random() * 50 - 25, y = Math.random() * 30, z = Math.random() * 50 - 25; pos.set([x, y, z, x, y - 0.7, z], i * 6); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const pluie = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xbfd4ee, transparent: true, opacity: 0.55 }));
  pluie.frustumCulled = false; scene.add(pluie);
  const gris = new THREE.Color(), BLANC = new THREE.Color(0xffffff);
  let eclair = 0;
  const meteo = dt => {
    const k = Math.floor(heure() / 240), type = choix === "auto" ? METEO[(k * 7 + (k >> 2)) % METEO.length] : choix;
    const mouille = type === "pluie" || type === "orage";
    pluie.visible = mouille; meteoType = type;
    const route = scene.userData.route;
    if (route) { // le bitume se mouille vite et sèche lentement
      const cible = type === "orage" ? 1 : type === "pluie" ? 0.8 : type === "brouillard" ? 0.3 : 0, m = route.uMouille.value;
      route.uMouille.value = m + Math.max(-dt / 60, Math.min(dt / 12, cible - m));
      if (scene.background && scene.background.isColor) route.uCiel.value.copy(scene.background);
    }
    if (mouille) {
      for (let i = 1; i < pos.length; i += 6) { let y = pos[i] - 28 * dt; if (y < 0) y += 30; pos[i] = y; pos[i + 3] = y - 0.7; }
      geo.attributes.position.needsUpdate = true;
      pluie.position.set(cam.position.x, cam.position.y - 12, cam.position.z);
    }
    if (scene.fog) [scene.fog.near, scene.fog.far] = type === "brouillard" ? [10, 160] : mouille ? [40, 900] : [250, 3800];
    if (type !== "clair") { // la couleur et la lumière sont remises à neuf à chaque image par le jeu
      const b = scene.background, l = (b.r + b.g + b.b) / 3 * (type === "orage" ? 0.5 : 0.85);
      b.lerp(gris.setRGB(l, l, l * 1.05), 0.8);
      o.hemi.intensity *= type === "orage" ? 0.65 : 0.85; o.sun.intensity *= 0.4;
      if (type === "orage" && Math.random() < dt * 0.12) { eclair = 0.15; son("tonnerre"); }
      if ((eclair -= dt) > 0) { o.hemi.intensity += 1.2; b.lerp(BLANC, 0.6); }
      if (scene.fog) scene.fog.color.copy(b);
    }
    return type === "orage" ? 0.55 : type === "pluie" ? 0.7 : 1; // adhérence
  };

  // ---------- crocodiles (chacun voit les siens) ----------
  let crocos = null;
  // crocodile du Nil construit en code (longueur ≈ 4,3 m, museau vers +Z, pattes au sol à y = 0)
  let modele = null;
  const fabriquer = () => {
    const bruit = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
    const teinte = new THREE.Color();
    const peindre = (geo, fn) => {
      const p = geo.attributes.position, c = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) { teinte.set(fn(p.getX(i), p.getY(i), p.getZ(i), i)); c.set([teinte.r, teinte.g, teinte.b], i * 3); }
      geo.setAttribute("color", new THREE.BufferAttribute(c, 3)); return geo;
    };
    const fusion = liste => {
      const pos = [], nor = [], col = [];
      for (const g of liste) { const q = g.index ? g.toNonIndexed() : g; pos.push(...q.attributes.position.array); nor.push(...q.attributes.normal.array); col.push(...q.attributes.color.array); }
      const out = new THREE.BufferGeometry();
      for (const [n, a] of [["position", pos], ["normal", nor], ["color", col]]) out.setAttribute(n, new THREE.Float32BufferAttribute(a, 3));
      return out;
    };
    // peau : dessus olive sombre à bandes, flancs tachetés, ventre crème ; chaque écaille a sa nuance
    const peau = (x, y, z, ventre) => {
      if (y < ventre) return new THREE.Color(0xb5a676).multiplyScalar(0.85 + bruit(Math.round(x * 14), Math.round(z * 9)) * 0.25);
      const bande = Math.sin(z * 7 + Math.sin(x * 5)) > 0.55 ? 0.62 : 1, ecaille = 0.75 + bruit(Math.round(x * 17) + Math.round(y * 19), Math.round(z * 13)) * 0.45;
      return new THREE.Color(y < ventre + 0.1 ? 0x7d7a48 : 0x4c5230).multiplyScalar(bande * ecaille);
    };
    // tube à sections aplaties dessous ; profil : [z, demi-largeur, bas, haut]
    const tube = (profil, n, couleur) => {
      const pos = [], idx = [], M = 24, N = profil.length;
      const courbe = k => new THREE.CatmullRomCurve3(profil.map(p => new THREE.Vector3(p[k], p[0], 0))).getPoints(n);
      const zs = new THREE.SplineCurve(profil.map((p, i) => new THREE.Vector2(i, p[0]))), ws = [1, 2, 3].map(k => new THREE.SplineCurve(profil.map((p, i) => new THREE.Vector2(i, p[k]))));
      for (let i = 0; i <= n; i++) {
        const t = i / n, z = zs.getPoint(t).y, [w, bas, haut] = ws.map(s => s.getPoint(t).y), cy = (bas + haut) / 2, h = (haut - bas) / 2;
        for (let j = 0; j < M; j++) {
          const a = j / M * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), rugueux = 1 + (s > -0.3 ? (bruit(i, j) - 0.5) * 0.11 : 0);
          pos.push(Math.sign(c) * Math.abs(c) ** 0.8 * w * rugueux, cy + Math.sign(s) * Math.abs(s) ** (s < 0 ? 0.55 : 0.85) * h * rugueux, z);
          if (i < n) { const q = i * M + j, r = i * M + (j + 1) % M; idx.push(q, r, q + M, r, r + M, q + M); }
        }
      }
      for (const [i, sens] of [[0, 1], [n, 0]]) for (let j = 1; j < M - 1; j++) idx.push(i * M, i * M + (sens ? j + 1 : j), i * M + (sens ? j : j + 1));
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      return peindre(g, couleur);
    };
    const bosse = (x, y, z, sx, sy, sz, couleur, geo = new THREE.SphereGeometry(1, 8, 6)) => { geo.scale(sx, sy, sz); geo.computeVertexNormals(); geo.translate(x, y, z); return peindre(geo, () => couleur); };
    const pointe = (x, y, z, r, h, couleur, bas) => { const g = new THREE.ConeGeometry(r, h, 5); if (bas) g.rotateX(Math.PI); g.translate(x, y, z); return peindre(g, () => couleur); };

    const CORPS = [[-2.6, 0.015, 0.2, 0.24], [-2.1, 0.06, 0.15, 0.3], [-1.5, 0.13, 0.12, 0.42], [-0.9, 0.24, 0.14, 0.55], [-0.45, 0.36, 0.15, 0.62], [0.05, 0.44, 0.12, 0.66], [0.5, 0.37, 0.15, 0.62], [0.8, 0.24, 0.22, 0.56], [1.0, 0.23, 0.25, 0.55]];
    const dos = z => { for (let i = 1; i < CORPS.length; i++) if (z <= CORPS[i][0]) { const a = CORPS[i - 1], b = CORPS[i], t = (z - a[0]) / (b[0] - a[0]); return [a[1] + (b[1] - a[1]) * t, a[3] + (b[3] - a[3]) * t]; } return [0.2, 0.55]; };
    const corps = [tube(CORPS, 80, (x, y, z) => peau(x, y, z, 0.25))];
    for (let z = -2.45; z < 0.9; z += 0.13) { // écailles dorsales : une crête double qui se réunit sur la queue
      const [w, h] = dos(z), queue = z < -1.1;
      for (const x of queue ? [0] : [-0.09, 0.09, -w * 0.6, w * 0.6]) corps.push(pointe(x, h + (Math.abs(x) > 0.1 ? -0.07 : 0.015), z, queue ? 0.035 : 0.05, queue ? 0.17 : 0.09, 0x3a4024));
    }
    // tête : mâchoire du haut et du bas, articulées en z = 0 (repère de la tête)
    const HAUT = [[-0.05, 0.23, -0.02, 0.15], [0.25, 0.24, -0.02, 0.17], [0.45, 0.18, -0.02, 0.095], [0.8, 0.13, -0.02, 0.065], [1.02, 0.14, -0.02, 0.07], [1.1, 0.04, -0.01, 0.04]];
    const haut = [tube(HAUT, 40, (x, y, z) => y < 0.005 ? 0xc99a86 : peau(x, y, z, -1))];
    const bas = [tube(HAUT.map(([z, w]) => [z, w * 0.93, -0.13 + Math.max(0, z - 0.3) * 0.08, -0.025]), 40, (x, y, z) => y > -0.035 ? 0xc99a86 : peau(x, y, z, -0.06))];
    for (const s of [-1, 1]) {
      haut.push(bosse(s * 0.13, 0.15, 0.2, 0.075, 0.065, 0.11, 0x454b2b), bosse(s * 0.178, 0.165, 0.23, 0.035, 0.038, 0.045, 0xd8a91e), bosse(s * 0.211, 0.168, 0.235, 0.006, 0.033, 0.012, 0x050505),
        bosse(s * 0.04, 0.072, 1.01, 0.028, 0.022, 0.035, 0x23270f), bosse(s * 0.13, 0.14, 0.0, 0.04, 0.035, 0.09, 0x3a4024));
      for (let k = 0; k < 15; k++) {
        const z = 0.28 + k * 0.055, w = z < 0.45 ? 0.24 - (z - 0.25) * 0.3 : z < 0.8 ? 0.18 - (z - 0.45) * 0.143 : 0.13 + Math.min(z - 0.8, 0.2) * 0.05, g = k % 4 === 2 ? 1.6 : 1;
        haut.push(pointe(s * w * 0.95, -0.035, z, 0.013 * g, 0.055 * g, 0xece4c8, true));
        bas.push(pointe(s * w * 0.88, -0.008, z + 0.027, 0.011 * g, 0.045 * g, 0xe0d6b4));
      }
    }
    // patte droite (le modèle gauche est son miroir), origine à l'épaule
    const patte = [bosse(0.13, -0.05, 0, 0.19, 0.1, 0.13, 0x4c5230), bosse(0.28, -0.16, 0.05, 0.085, 0.15, 0.085, 0x454b2b), bosse(0.3, -0.27, 0.13, 0.11, 0.04, 0.13, 0x5d5e38)];
    for (const [x, a] of [[0.2, -0.3], [0.27, 0], [0.34, 0.2], [0.4, 0.5]]) {
      patte.push(bosse(x, -0.285, 0.26, 0.026, 0.022, 0.09, 0x55572f), pointe(0, 0, 0, 0.014, 0.07, 0x1d1a10).rotateX(Math.PI / 2).translate(x + a * 0.04, -0.29, 0.37));
    }
    const jambe = fusion(patte), gauche = jambe.clone().scale(-1, 1, 1);
    for (const n of ["position", "normal", "color"]) { const a = gauche.attributes[n].array; for (let i = 0; i < a.length; i += 9) for (let k = 0; k < 3; k++) { const t = a[i + 3 + k]; a[i + 3 + k] = a[i + 6 + k]; a[i + 6 + k] = t; } } // le miroir retourne les faces
    return { corps: fusion(corps), haut: fusion(haut), bas: fusion(bas), jambe, gauche, mat: new THREE.MeshLambertMaterial({ vertexColors: true }) };
  };
  const creerCroco = () => {
    modele = modele || fabriquer();
    const g = new THREE.Group(), maille = (geo, parent) => { const m = new THREE.Mesh(geo, modele.mat); m.castShadow = true; parent.add(m); return m; };
    const geo = modele.corps.clone(), repos = modele.corps.attributes.position.array, corps = maille(geo, g);
    corps.frustumCulled = false;
    const tete = new THREE.Group(), machoire = new THREE.Group(), gueule = new THREE.Group();
    tete.position.set(0, 0.4, 0.95); tete.add(gueule, machoire); g.add(tete); maille(modele.haut, gueule); maille(modele.bas, machoire);
    const pattes = [[1, 0.5, 0], [-1, 0.5, Math.PI], [1, -0.65, Math.PI], [-1, -0.65, 0]].map(([s, z, dephasage]) => {
      const p = maille(s > 0 ? modele.jambe : modele.gauche, g); p.position.set(s * (z > 0 ? 0.28 : 0.22), 0.31, z); return { p, s, dephasage };
    });
    let pas = 0, temps = Math.random() * 20;
    // vitesse en m/s ; chasse : gueule menaçante ; morsure : secondes depuis le dernier coup de mâchoire
    const animer = (dt, vitesse, chasse, morsure) => {
      temps += dt; pas += dt * (vitesse > 0.05 ? 2 + vitesse * 2 : 0);
      const marche = Math.min(1, vitesse / 0.6), a = geo.attributes.position.array;
      for (let i = 0; i < a.length; i += 3) { // la queue ondule, de plus en plus fort vers la pointe
        const q = Math.max(0, (0.2 - repos[i + 2]) / 2.8);
        a[i] = repos[i] + q * q * (marche ? (0.25 + vitesse * 0.05) * Math.sin(pas + q * 4) : 0.22 * Math.sin(temps * 0.8 + q * 3)) + (marche && repos[i + 2] > -1 ? 0.025 * Math.sin(pas) : 0);
      }
      geo.attributes.position.needsUpdate = true;
      for (const { p, s, dephasage } of pattes) {
        const c = pas + dephasage;
        p.rotation.y = -s * Math.sin(c) * 0.45 * marche; p.position.y = 0.31 + Math.max(0, Math.cos(c)) * 0.08 * marche;
      }
      const respire = 1 + Math.sin(temps * 1.6) * 0.012; corps.scale.set(respire, 1, 1);
      tete.rotation.y = Math.sin(marche ? pas + 2.5 : temps * 0.5) * (marche ? 0.09 : 0.12);
      // gueule : claque après une morsure, grande ouverte en chasse, bâille au repos
      const ouvert = morsure < 0.3 ? 0.7 * (1 - morsure / 0.3) : chasse ? 0.55 : Math.max(0, Math.sin(temps * 0.35) - 0.85) * 3.5;
      gueule.rotation.x += (-ouvert * 0.8 - gueule.rotation.x) * Math.min(1, dt * (morsure < 0.3 ? 30 : 6));
      machoire.rotation.x += (ouvert * 0.25 - machoire.rotation.x) * Math.min(1, dt * 10);
      tete.position.z = 0.95 + (morsure < 0.3 ? Math.sin(morsure / 0.3 * Math.PI) * 0.18 : 0);
    };
    return { g, animer };
  };
  const creerCrocos = async () => {
    crocos = [];
    const points = [];
    for (let i = 0; i < 800; i++) { const x = MARAIS[0] + Math.random() * 500 - 250, z = MARAIS[1] + Math.random() * 500 - 250; points.push([x, z, floorAt(x, z, 100)]); }
    points.sort((a, b) => Math.abs(a[2] - SEA) - Math.abs(b[2] - SEA));
    for (const [x, z] of points) {
      if (crocos.length >= 10) break;
      if (crocos.some(c => Math.hypot(c.x - x, c.z - z) < 30)) continue;
      const { g: root, animer } = creerCroco(); root.position.set(x, Math.max(floorAt(x, z, 100), SEA - 0.15), z);
      scene.add(root);
      crocos.push({ root, animer, x, z, x0: x, z0: z, cap: Math.random() * 6.28, pv: 3, mort: 0, morsure: 0 });
    }
  };
  const marais = dt => {
    const loin = Math.hypot(P.x - MARAIS[0], P.z - MARAIS[1]) > 700;
    if (!crocos) { if (!loin) creerCrocos().catch(rien); return; }
    if (loin) return;
    const { vehicule, ko } = etat();
    for (const c of crocos) {
      if (c.mort > 0) { c.root.position.y = Math.max(floorAt(c.x, c.z, 100), SEA - 0.15) + 0.6; if ((c.mort -= dt) <= 0) { c.pv = 3; c.x = c.x0; c.z = c.z0; c.root.rotation.z = 0; } continue; }
      const d = Math.hypot(P.x - c.x, P.z - c.z), chasse = !vehicule && ko <= 0 && d < 22 && Math.abs(P.y - floorAt(c.x, c.z, 100)) < 4;
      if (vehicule === "auto" && d < 3) { c.mort = 60; c.root.rotation.z = Math.PI; continue; }
      if (chasse) c.cap = Math.atan2(P.x - c.x, P.z - c.z);
      else if (Math.hypot(c.x - c.x0, c.z - c.z0) > 15) c.cap = Math.atan2(c.x0 - c.x, c.z0 - c.z);
      else if (Math.random() < dt * 0.3) c.cap = Math.random() * 6.28;
      const v = chasse ? (d > 2.6 ? 4.2 : 0) : 0.6;
      c.x += Math.sin(c.cap) * v * dt; c.z += Math.cos(c.cap) * v * dt;
      c.root.position.set(c.x, Math.max(floorAt(c.x, c.z, 100), SEA - 0.15), c.z); c.root.rotation.y = c.cap;
      c.morsure -= dt;
      if (chasse && !c.vu) son("croco", c.root.position); c.vu = chasse;
      if (chasse && d < 3 && c.morsure <= 0) { c.morsure = 1.2; son("morsure", c.root.position); damage(15); }
      c.animer(dt, v, chasse, 1.2 - c.morsure);
    }
  };
  const ligne = new THREE.Line3(), proche = new THREE.Vector3(), centre = new THREE.Vector3();

  return {
    tir(de, vers) { // trois balles pour un croco
      for (const c of crocos || []) {
        if (c.mort > 0) continue;
        centre.copy(c.root.position).y += 0.5;
        ligne.set(de, vers).closestPointToPoint(centre, true, proche);
        if (proche.distanceTo(centre) < 1.6 && --c.pv <= 0) { c.mort = 60; c.root.rotation.z = Math.PI; }
      }
    },
    cascade(total) { // meilleure série de chaque joueur, visible par tous (t = les points)
      if (total <= (records.cascade?.[uid]?.t || 0)) return false;
      set(R(`${WORLD}/records/cascade/${uid}`), { n: name || "?", t: total }).catch(rien);
      return true;
    },
    maj(dt, now) { organisateur(dt); courir(now); marais(dt); return meteo(dt); }
  };
}
return { creerPlus };
})();

// ==================== réglages (propres à chaque appareil) ====================
const REG_CLE = "moda-sta3-reglages";
const REG_DEFAUT = { volume: 80, effets: 100, moteurs: 100, ambiance: 100, interface: 100,
  souris: 100, tactile: 100, inverserY: false, boutons: 100,
  fov: 60, lumiere: 100, secousses: true, inclinaison: true, fps: 0, compteur: false, aide: true };
const REG_BORNES = { volume: [0, 100], effets: [0, 100], moteurs: [0, 100], ambiance: [0, 100], interface: [0, 100], souris: [30, 250], tactile: [30, 250], boutons: [80, 115], fov: [50, 80], lumiere: [60, 150], fps: [0, 60] };
function lireReglages() {
  const r = { ...REG_DEFAUT };
  try {
    const v = JSON.parse(localStorage.getItem(REG_CLE)) || {};
    for (const k in r) if (typeof v[k] === typeof r[k]) r[k] = REG_BORNES[k] ? Math.max(REG_BORNES[k][0], Math.min(REG_BORNES[k][1], v[k])) : v[k];
  } catch {}
  return r;
}

function creerReglages({ el, on, REG, appliquer, gfx, gps, histoire }) {
  const panneau = el("left:50%;top:50%;transform:translate(-50%,-50%);width:min(380px,92vw);max-height:84%;overflow-y:auto;box-sizing:border-box;padding:14px 16px;border-radius:14px;background:#000e;color:#fff;font:600 13px sans-serif;display:none;z-index:9;touch-action:pan-y");
  const ouvrir = el("right:12px;top:calc(124px + env(safe-area-inset-top));padding:8px 12px;border-radius:8px;background:#000a;color:#fff;font:700 13px sans-serif", "RÉGLAGES");
  const garder = () => { try { localStorage.setItem(REG_CLE, JSON.stringify(REG)); } catch {} appliquer(); };
  const creer = (balise, css, texte, dans = panneau) => { const e = document.createElement(balise); if (css) e.style.cssText = css; if (texte) e.textContent = texte; dans.appendChild(e); return e; };
  const style = "padding:8px 11px;margin:3px 4px 0 0;border:1px solid #fff5;border-radius:8px;color:#fff;font:700 12px sans-serif;background:";
  const bouton = (texte, actif, clic, dans) => { const b = creer("button", style + (actif ? "#c8202a" : "#333"), texte, dans); on(b, "click", e => { e.stopPropagation(); clic(); }); return b; };
  const titre = t => creer("div", "margin:14px 0 4px;color:#ffd21f;font-weight:800", t);
  const curseur = (cle, nom, unite = " %") => {
    const ligne = creer("label", "display:block;margin:7px 0"), texte = creer("span", "", "", ligne), i = creer("input", "display:block;width:100%;accent-color:#c8202a", "", ligne);
    i.type = "range"; [i.min, i.max] = REG_BORNES[cle]; i.step = 5; if (cle === "fov") i.step = 1; i.value = REG[cle];
    const montrer = () => { texte.textContent = `${nom} : ${REG[cle]}${unite}`; };
    on(i, "input", () => { REG[cle] = +i.value; montrer(); garder(); }); montrer();
  };
  const oui = (cle, nom) => bouton(`${nom} : ${REG[cle] ? "oui" : "non"}`, REG[cle], () => { REG[cle] = !REG[cle]; garder(); remplir(); });
  const remplir = () => {
    const defile = panneau.scrollTop; panneau.textContent = "";
    bouton("Fermer", true, () => fermer());
    titre("Son");
    curseur("volume", "Volume général"); curseur("effets", "Effets"); curseur("moteurs", "Moteurs"); curseur("ambiance", "Ambiance"); curseur("interface", "Alertes et interface");
    titre("Commandes");
    curseur("souris", "Sensibilité souris"); curseur("tactile", "Sensibilité au doigt"); curseur("boutons", "Taille des boutons tactiles"); oui("inverserY", "Inverser haut / bas");
    titre("Caméra et affichage");
    curseur("fov", "Champ de vision", "°"); curseur("lumiere", "Luminosité");
    oui("secousses", "Secousses"); oui("inclinaison", "Caméra penchée en avion"); oui("compteur", "Compteur d’images"); oui("aide", "Aide au démarrage");
    titre("Images par seconde");
    for (const [v, nom] of [[0, "Illimité"], [60, "60"], [30, "30 (économie)"]]) bouton(nom, REG.fps === v, () => { REG.fps = v; garder(); remplir(); });
    titre("Graphismes");
    for (const [k, nom] of gfx.liste()) bouton(nom, k === gfx.choix(), () => { gfx.choisir(k); remplir(); });
    creer("div", "margin-top:4px;opacity:.7", `${gfx.info()} · l’anticrénelage change au prochain lancement`);
    titre("Autres");
    gps.choisir(titre, (texte, actif, clic) => bouton(texte, actif, clic), remplir);
    const h = histoire.action(); if (h) { titre("Histoire"); bouton(h, false, () => { fermer(); histoire.basculer(); }); }
    titre("Remise à zéro");
    bouton("Tout remettre par défaut", false, () => { Object.assign(REG, REG_DEFAUT); gfx.choisir("auto"); garder(); remplir(); });
    panneau.scrollTop = defile;
  };
  const fermer = () => { panneau.style.display = "none"; };
  const basculer = () => {
    if (panneau.style.display !== "none") return fermer();
    if (document.pointerLockElement) document.exitPointerLock();
    remplir(); panneau.style.display = "block";
  };
  on(ouvrir, "click", basculer);
  on(window, "keydown", e => { if (e.repeat || e.ctrlKey || e.metaKey) return; if (e.code === "KeyP") basculer(); else if (e.code === "Escape") fermer(); }, true);
}

// ==================== sons (fabriqués en direct, aucun fichier) ====================
function creerSons(ac, REG) {
  if (!ac) return { sfx() {}, ecoute() {}, moteurs() {}, ambiance() {}, boucles() {}, regler() {} };
  const gainNode = (v, to) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; };
  const filtre = (type, f, to, q = 0.7) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n; };
  const comp = ac.createDynamicsCompressor(); comp.connect(ac.destination);
  const sousEau = filtre("lowpass", 20000, comp);
  const master = gainNode(0, sousEau), bus = { effets: gainNode(1, master), moteurs: gainNode(1, master), ambiance: gainNode(1, master), interface: gainNode(1, master) };
  const regler = () => { master.gain.value = REG.volume / 100; for (const k in bus) bus[k].gain.value = REG[k] / 100; };
  regler();
  const noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
  { const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const boucleBruit = to => { const n = ac.createBufferSource(); n.buffer = noise; n.loop = true; n.connect(to); n.start(0, Math.random()); return n; };
  // deux briques : un souffle filtré (b) et une note (n). d : durée, f → fin : fréquence, v : volume, r : retard
  const enveloppe = (g, t, v, a, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.001, t + d); };
  const b = (out, t, { d, f, fin = f, v = 1, type = "lowpass", q = 0.7, a = 0.004, r = 0 }) => {
    const g = gainNode(0, out), flt = filtre(type, f, g, q), s = ac.createBufferSource(); s.buffer = noise; s.loop = true; s.connect(flt);
    t += r; enveloppe(g, t, v, a, d); flt.frequency.setValueAtTime(f, t); flt.frequency.exponentialRampToValueAtTime(Math.max(30, fin), t + d);
    s.start(t, Math.random()); s.stop(t + d + 0.02); s.onended = () => g.disconnect();
  };
  const n = (out, t, { d, f, fin = f, v = 1, w = "sine", a = 0.004, r = 0 }) => {
    const g = gainNode(0, out), o = ac.createOscillator(); o.type = w; o.connect(g);
    t += r; enveloppe(g, t, v, a, d); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, fin), t + d);
    o.start(t); o.stop(t + d + 0.02); o.onended = () => g.disconnect();
  };
  const alea = k => 1 + (Math.random() - 0.5) * k; // pas deux fois exactement le même son
  // nom : [portée en mètres (0 = son d'interface, sans position), durée, recette]
  const coup = (o, t, corps, clac, d) => { b(o, t, { d: 0.04, f: 5000 * alea(0.2), type: "highpass", v: clac }); b(o, t, { d, f: 2600 * alea(0.15), fin: 300, v: 0.5 }); n(o, t, { d: d * 0.8, f: corps * alea(0.1), fin: 40, v: 0.6, w: "triangle" }); b(o, t, { d: d * 2, f: 900, fin: 200, v: 0.08, r: 0.06 }); };
  const SONS = {
    pistolet: [25, 0.45, (o, t) => coup(o, t, 190, 0.35, 0.16)],
    eagle: [32, 0.8, (o, t) => coup(o, t, 130, 0.5, 0.34)],
    fusil: [35, 0.35, (o, t) => coup(o, t, 220, 0.4, 0.12)],
    ak: [38, 0.45, (o, t) => coup(o, t, 160, 0.45, 0.17)],
    missile: [35, 1.2, (o, t) => { b(o, t, { d: 1.1, f: 600, fin: 3200, type: "bandpass", q: 1.2, v: 0.7, a: 0.08 }); n(o, t, { d: 0.4, f: 120, fin: 45, v: 0.5 }); }],
    boom: [70, 2.6, (o, t) => { b(o, t, { d: 0.12, f: 6000, fin: 1000, v: 1 }); n(o, t, { d: 1.2, f: 90 * alea(0.2), fin: 28, v: 1.2 }); b(o, t, { d: 2, f: 700 * alea(0.3), fin: 60, v: 1.4 }); for (let i = 0; i < 6; i++) b(o, t, { d: 0.12, f: 1500 * alea(0.8), type: "bandpass", v: 0.25, r: 0.25 + Math.random() * 1.2 }); }],
    tonnerre: [0, 3.5, (o, t) => { b(o, t, { d: 0.25, f: 2500, fin: 300, v: 0.5, r: 0.3 }); b(o, t, { d: 2.8, f: 220, fin: 50, v: 0.9, a: 0.15, r: 0.4 }); }],
    pas: [8, 0.14, (o, t) => { b(o, t, { d: 0.07, f: 800 * alea(0.5), fin: 200, v: 0.4 }); b(o, t, { d: 0.03, f: 3000 * alea(0.4), type: "highpass", v: 0.06 }); }],
    nage: [10, 0.45, (o, t) => b(o, t, { d: 0.4, f: 900 * alea(0.4), fin: 2200, type: "bandpass", q: 1, v: 0.25, a: 0.08 })],
    plouf: [18, 1, (o, t) => { b(o, t, { d: 0.6, f: 3000, fin: 300, v: 0.7 }); n(o, t, { d: 0.25, f: 220, fin: 60, v: 0.4 }); b(o, t, { d: 0.5, f: 1500, type: "highpass", v: 0.15, r: 0.2, a: 0.1 }); }],
    saut: [10, 0.2, (o, t) => b(o, t, { d: 0.18, f: 500, fin: 1500, type: "bandpass", v: 0.3, a: 0.03 })],
    atterrir: [12, 0.25, (o, t) => { n(o, t, { d: 0.14, f: 110, fin: 45, v: 0.6 }); b(o, t, { d: 0.18, f: 700, fin: 150, v: 0.4 }); }],
    souffle: [10, 0.2, (o, t) => b(o, t, { d: 0.17, f: 500 * alea(0.2), fin: 1600, type: "bandpass", q: 2, v: 0.5, a: 0.05 })],
    katana: [16, 0.5, (o, t) => { b(o, t, { d: 0.22, f: 1500, fin: 6000, type: "bandpass", q: 3, v: 0.7, a: 0.08 }); n(o, t, { d: 0.35, f: 3400, fin: 3100, v: 0.08, r: 0.08 }); }],
    impact: [12, 0.25, (o, t) => { n(o, t, { d: 0.12, f: 150 * alea(0.3), fin: 55, v: 0.8 }); b(o, t, { d: 0.09, f: 1200, fin: 300, v: 0.6 }); }],
    tole: [35, 0.9, (o, t) => { b(o, t, { d: 0.35, f: 2500, fin: 200, v: 0.9 }); n(o, t, { d: 0.3, f: 95, fin: 40, v: 0.8 }); for (const f of [410, 633, 987]) n(o, t, { d: 0.5 * alea(0.5), f: f * alea(0.2), w: "square", v: 0.07 }); }],
    verre: [25, 0.8, (o, t) => { b(o, t, { d: 0.18, f: 5000, type: "highpass", v: 0.5 }); for (let i = 0; i < 9; i++) n(o, t, { d: 0.09, f: 2500 + Math.random() * 4000, v: 0.08, r: Math.random() * 0.55 }); }],
    portiere: [10, 0.35, (o, t) => { b(o, t, { d: 0.05, f: 2000, v: 0.3 }); n(o, t, { d: 0.14, f: 140, fin: 70, v: 0.6, r: 0.12 }); b(o, t, { d: 0.09, f: 900, v: 0.5, r: 0.12 }); }],
    klaxon: [60, 0.65, (o, t) => { for (const f of [415, 523]) n(o, t, { d: 0.6, f, w: "square", v: 0.14, a: 0.02 }); }],
    charger: [12, 0.6, (o, t) => { b(o, t, { d: 0.05, f: 3000, type: "bandpass", q: 3, v: 0.9 }); n(o, t, { d: 0.04, f: 900, fin: 500, w: "square", v: 0.1, r: 0.02 }); b(o, t, { d: 0.07, f: 1800, type: "bandpass", q: 2, v: 0.8, r: 0.38 }); }],
    train: [20, 1.3, (o, t) => { n(o, t, { d: 1.1, f: 180, fin: 260, w: "sawtooth", v: 0.12, a: 0.15 }); b(o, t, { d: 0.12, f: 600, v: 0.5, r: 1.1 }); }],
    ejection: [40, 1, (o, t) => { b(o, t, { d: 0.1, f: 5000, v: 0.9 }); b(o, t, { d: 0.8, f: 800, fin: 3000, type: "bandpass", v: 0.7, r: 0.05 }); }],
    toile: [12, 0.6, (o, t) => { b(o, t, { d: 0.5, f: 1800, fin: 300, v: 0.6, a: 0.02 }); n(o, t, { d: 0.2, f: 90, fin: 50, v: 0.4 }); }],
    mal: [10, 0.3, (o, t) => { n(o, t, { d: 0.22, f: 210 * alea(0.25), fin: 110, w: "sawtooth", v: 0.18, a: 0.02 }); b(o, t, { d: 0.08, f: 900, v: 0.3 }); }],
    mort: [0, 2, (o, t) => { for (const [i, f] of [220, 174, 130].entries()) n(o, t, { d: 0.9, f, fin: f * 0.94, w: "triangle", v: 0.22, r: i * 0.35, a: 0.04 }); n(o, t, { d: 1.8, f: 60, fin: 30, v: 0.5 }); }],
    croco: [30, 1.2, (o, t) => { n(o, t, { d: 1, f: 75, fin: 50, w: "sawtooth", v: 0.35, a: 0.15 }); b(o, t, { d: 1, f: 350, fin: 150, v: 0.5, a: 0.2 }); }],
    morsure: [15, 0.35, (o, t) => { b(o, t, { d: 0.06, f: 2500, v: 0.9 }); n(o, t, { d: 0.2, f: 100, fin: 45, v: 0.8 }); }],
    clic: [0, 0.08, (o, t) => n(o, t, { d: 0.05, f: 1100, fin: 800, v: 0.12 })],
    arme: [0, 0.2, (o, t) => { b(o, t, { d: 0.04, f: 2500, type: "bandpass", q: 4, v: 0.5 }); b(o, t, { d: 0.05, f: 1500, type: "bandpass", q: 4, v: 0.5, r: 0.08 }); }],
    vide: [0, 0.1, (o, t) => b(o, t, { d: 0.04, f: 3500, type: "bandpass", q: 6, v: 0.7 })],
    touche: [0, 0.1, (o, t) => n(o, t, { d: 0.06, f: 1900, v: 0.1, w: "triangle" })],
    balise: [0, 0.35, (o, t) => { n(o, t, { d: 0.12, f: 880, v: 0.18 }); n(o, t, { d: 0.22, f: 1320, v: 0.18, r: 0.09 }); }],
    mission: [0, 0.9, (o, t) => { for (const [i, f] of [523, 659, 784, 1046].entries()) n(o, t, { d: 0.35, f, w: "triangle", v: 0.18, r: i * 0.11 }); }],
    victoire: [0, 1.6, (o, t) => { for (const [i, f] of [523, 523, 523, 659, 784, 1046].entries()) n(o, t, { d: i === 5 ? 0.7 : 0.18, f, w: "square", v: 0.08, r: i * 0.13 }); }],
    echec: [0, 0.9, (o, t) => { for (const [i, f] of [330, 262, 196].entries()) n(o, t, { d: 0.35, f, w: "sawtooth", v: 0.09, r: i * 0.17 }); }],
    verrou: [0, 0.25, (o, t) => { for (const r of [0, 0.09]) n(o, t, { d: 0.06, f: 1500, w: "square", v: 0.07, r }); }],
    alarme: [0, 0.3, (o, t) => n(o, t, { d: 0.22, f: 620, w: "square", v: 0.09 })]
  };
  const INTERFACE = ["clic", "arme", "vide", "touche", "balise", "mission", "victoire", "echec", "verrou", "alarme", "mort"];
  let cam = null, voix = 0;
  const near01 = (p, reach) => cam ? 1 / (1 + ((cam.position.distanceTo(p) / reach) ** 2)) : 0;
  const sfx = (type, p, force = 1) => {
    const s = SONS[type]; if (!s || ac.state !== "running") return;
    const [reach, dur, jouer] = s, ui = INTERFACE.includes(type);
    const v = force * (reach && p ? near01(p, reach) : 1); if (v < 0.01 || (voix > 40 && !ui)) return;
    let sortie = ui ? bus.interface : bus.effets, pan = null;
    if (reach && p && cam && ac.createStereoPanner) { // à gauche ou à droite selon la caméra
      const e = cam.matrixWorld.elements, dx = p.x - cam.position.x, dy = p.y - cam.position.y, dz = p.z - cam.position.z;
      pan = ac.createStereoPanner(); pan.pan.value = Math.max(-0.8, Math.min(0.8, (dx * e[0] + dy * e[1] + dz * e[2]) / (Math.hypot(dx, dy, dz) || 1))); pan.connect(sortie); sortie = pan;
    }
    const g = gainNode(v, sortie); voix++;
    jouer(g, ac.currentTime);
    setTimeout(() => { voix--; g.disconnect(); pan?.disconnect(); }, dur * 1000 + 200);
  };
  // moteurs des voitures, avions, hélicos et bateaux
  const engines = new Map();
  const makeEngine = heli => {
    const out = gainNode(0, bus.moteurs), chop = gainNode(heli ? 0.6 : 1, out), filter = filtre("lowpass", heli ? 380 : 900, chop);
    const sources = [boucleBruit(gainNode(0.55, filter))];
    const osc = ac.createOscillator(); osc.type = "sawtooth"; osc.frequency.value = heli ? 55 : 220; osc.connect(gainNode(heli ? 0.3 : 0.08, filter)); osc.start();
    const sub = ac.createOscillator(); sub.type = "square"; sub.frequency.value = heli ? 28 : 110; sub.connect(gainNode(0.06, filter)); sub.start();
    sources.push(osc, sub);
    if (heli) { const lfo = ac.createOscillator(), depth = ac.createGain(); lfo.frequency.value = 12; depth.gain.value = 0.6; lfo.connect(depth); depth.connect(chop.gain); lfo.start(); sources.push(lfo); } // le « tchop tchop » du rotor
    return { out, filter, osc, sub, sources };
  };
  const moteurs = list => {
    for (const [c, e] of engines) if (!c.parent) { e.sources.forEach(s => s.stop()); e.out.disconnect(); engines.delete(c); } // véhicule retiré : on libère
    if (ac.state !== "running") return;
    for (const c of list) {
      if (!c.parent) continue;
      const u = c.userData, manned = c.visible && !!u.driver; let e = engines.get(c);
      if (!e) { if (!manned) continue; engines.set(c, e = makeEngine(u.heli)); }
      const t = ac.currentTime;
      if (u.car) { const v = Math.abs(u.speed || 0), f = 38 + (v % 13) * 6 + v; e.out.gain.setTargetAtTime(manned ? 0.55 * near01(c.position, 30) : 0, t, 0.15); e.osc.frequency.setTargetAtTime(f, t, 0.08); e.sub.frequency.setTargetAtTime(f / 2, t, 0.08); e.filter.frequency.setTargetAtTime(240 + v * 14, t, 0.2); continue; }
      e.out.gain.setTargetAtTime(manned ? (u.heli ? 0.9 : 0.7) * near01(c.position, 30) : 0, t, 0.15);
      if (!u.heli) { const f = u.bateau ? 90 : u.thrust ? 420 : 220; e.osc.frequency.setTargetAtTime(f, t, 0.4); e.sub.frequency.setTargetAtTime(f / 2, t, 0.4); e.filter.frequency.setTargetAtTime(u.bateau ? 500 : u.thrust ? 2200 : 900, t, 0.4); }
    }
  };
  // sons continus : crissement des pneus, vent de la vitesse, sirène, vagues
  let boucle = null;
  const boucles = ({ crisse, vitesse, sirene, mer, plongee }) => {
    if (ac.state !== "running") return;
    if (!boucle) {
      boucle = { crisse: gainNode(0, bus.effets), vent: gainNode(0, bus.moteurs), sirene: gainNode(0, bus.effets), mer: gainNode(0, bus.ambiance) };
      boucleBruit(filtre("bandpass", 2100, boucle.crisse, 9));
      boucleBruit(filtre("lowpass", 650, boucle.vent));
      boucleBruit(filtre("lowpass", 480, boucle.mer));
      boucle.osc = ac.createOscillator(); boucle.osc.type = "square"; boucle.osc.connect(filtre("lowpass", 1800, boucle.sirene)); boucle.osc.start();
    }
    const t = ac.currentTime;
    boucle.crisse.gain.setTargetAtTime(crisse ? 0.5 : 0, t, 0.05);
    boucle.vent.gain.setTargetAtTime(Math.min(0.35, Math.max(0, vitesse - 8) / 140), t, 0.2);
    boucle.sirene.gain.setTargetAtTime(sirene < 300 ? 0.09 / (1 + (sirene / 50) ** 2) : 0, t, 0.2);
    boucle.osc.frequency.setTargetAtTime(Math.floor(t / 0.55) % 2 ? 930 : 690, t, 0.03);
    boucle.mer.gain.setTargetAtTime(mer * (0.16 + 0.1 * Math.sin(t * 0.8)), t, 0.4);
    sousEau.frequency.setTargetAtTime(plongee ? 500 : 20000, t, 0.1);
  };
  // pluie, vent, oiseaux le jour et grillons la nuit
  let sonPluie = null, sonVent = null, chant = 0;
  const ambiance = (jour, type) => {
    if (ac.state !== "running") return;
    if (!sonPluie) {
      sonPluie = gainNode(0, bus.ambiance); boucleBruit(filtre("lowpass", 3500, sonPluie));
      sonVent = gainNode(0, bus.ambiance); boucleBruit(filtre("lowpass", 280, sonVent));
    }
    const t = ac.currentTime, orage = type === "orage", pluvieux = orage || type === "pluie";
    sonPluie.gain.setTargetAtTime(orage ? 0.22 : pluvieux ? 0.13 : 0, t, 1.5);
    sonVent.gain.setTargetAtTime((orage ? 0.3 : 0.07) * (1 + 0.5 * Math.sin(t * 0.3)), t, 1);
    if (type !== "clair" || t < chant) return;
    const nuit = jour < 0.5; chant = t + (nuit ? 0.6 + Math.random() * 1.4 : 2 + Math.random() * 6);
    const cote = ac.createStereoPanner ? ac.createStereoPanner() : null, sortie = gainNode(1, cote || bus.ambiance);
    if (cote) { cote.pan.value = Math.random() * 1.6 - 0.8; cote.connect(bus.ambiance); }
    const hauteur = nuit ? 4300 + Math.random() * 500 : 2600 + Math.random() * 1800;
    for (let i = 0, k = nuit ? 4 : 2 + Math.floor(Math.random() * 3); i < k; i++) n(sortie, t, nuit ? { d: 0.035, f: hauteur, v: 0.015, r: i * 0.055 } : { d: 0.1, f: hauteur, fin: hauteur * 1.35, v: 0.03, a: 0.02, r: i * 0.14 });
    setTimeout(() => { sortie.disconnect(); cote?.disconnect(); }, 1000);
  };
  return { sfx, ecoute: c => { cam = c; }, moteurs, ambiance, boucles, regler };
}

// ==================== le jeu ====================
const CDN = "https://cdn.jsdelivr.net/npm/three@0.126.0/examples/js/";
const load = src => new Promise((ok, ko) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); ko(new Error(src)); }; document.head.appendChild(s); });
let running = false;
const REPRISE = "moda-sta3-reprise-solara"; // sauvegarde pour revenir en partie après une mise à jour
export async function openSta3(net) {
  if (running) return; running = true;
  const box = document.createElement("div");
  box.style.cssText = "position:fixed;inset:0;z-index:9999;background:#9fc4e8;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none";
  const btn = (t, css) => `<button style="position:absolute;width:64px;height:64px;border-radius:50%;border:2px solid #fff6;font-size:14px;font-weight:700;background:#0008;color:#fff;${css}">${t}</button>`;
  box.innerHTML = '<div style="position:absolute;top:calc(10px + env(safe-area-inset-top));left:12px;color:#fff;font:700 18px sans-serif;text-shadow:0 1px 3px #000"><span class="pd">STA III</span><div id="s3msg" style="font-size:13px">Chargement…</div></div>' +
    btn("×", "right:12px;top:calc(10px + env(safe-area-inset-top))") + btn("SAUT", "right:20px;bottom:40px") + btn("COUP", "right:100px;bottom:40px") +
    '<div style="position:absolute;left:24px;bottom:32px;width:120px;height:120px;border-radius:50%;background:#0004"></div>';
  box.id = "s3";
  const look = document.createElement("style");
  look.textContent = `@font-face{font-family:s3pd;src:url("${new URL("./pricedown.otf", import.meta.url).href}")}#s3 *{font-family:"Avenir Next Condensed","Arial Narrow",sans-serif;letter-spacing:.04em;text-transform:uppercase}#s3 .pd{font-family:s3pd,sans-serif;font-size:24px}`;
  box.insertBefore(look, box.firstChild);
  document.body.appendChild(box);
  const [quit, jumpB, punchB] = box.querySelectorAll("button"), joy = box.lastElementChild, msg = box.querySelector("#s3msg");
  const off = [], on = (el, ev, fn, o) => { el.addEventListener(ev, fn, o); off.push(() => el.removeEventListener(ev, fn, o)); };
  let stop = false, renderer = null;
  // ---------- son (fabriqué en direct, aucun fichier) : voir creerSons ----------
  const REG = lireReglages();
  const AC = window.AudioContext || window.webkitAudioContext, ac = AC ? new AC() : null;
  if (ac) { try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch {} } // iPhone : son même en mode silencieux
  const sons = creerSons(ac, REG), sfx = sons.sfx;
  if (ac) {
    const wake = () => { if (ac.state !== "running" && ac.state !== "closed") ac.resume().catch(() => {}); };
    ["pointerdown", "touchend", "keydown"].forEach(ev => on(document, ev, wake, true));
    on(document, "visibilitychange", () => { if (document.hidden) ac.suspend().catch(() => {}); else wake(); });
    off.push(() => { try { if (navigator.audioSession) navigator.audioSession.type = "auto"; } catch {} ac.close().catch(() => {}); });
    wake();
  }
  on(box, "pointerdown", e => { if (e.target.tagName === "BUTTON") sfx("clic"); });
  let leave = () => {};
  const close = () => { try { localStorage.removeItem(REPRISE); } catch {} leave(); stop = true; running = false; off.forEach(f => f()); if (renderer) { renderer.dispose(); renderer.forceContextLoss(); } box.remove(); };
  quit.onclick = close;
  try {
    // Tous les fichiers se téléchargent ensemble dès le début ; l'analyse des modèles garde son rythme (mémoire du téléphone)
    const octets = new Map(), adresse = u => new URL(u, import.meta.url).href, t0 = performance.now();
    let recus = 0;
    const telecharger = u => {
      const k = adresse(u);
      if (!octets.has(k)) octets.set(k, fetch(k).then(r => { if (!r.ok) throw new Error(u); return r.arrayBuffer(); }).then(b => {
        recus++; if (octets.size > 1 && !pret) msg.textContent = `Chargement… ${Math.min(90, Math.round(recus / 20 * 90))} %`;
        return b; }));
      return octets.get(k);
    };
    let pret = false;
    ["./civil.glb", "./sta2-assets/animations/Universal Animation Library[Standard]/Unreal-Godot/UAL1_Standard.glb",
      ...[1, 2, 3, 4, 5].map(i => `./pnj${i}.glb`), ...["arme-pistolet", "arme-m4", "arme-roquette", "arme-katana", "armes-quaternius", "jet", "heli", "jetski", "bateau"].map(n => `./${n}.glb`),
      ...["berline", "coupe", "sport", "suv-luxe"].map(n => `./autos/${n}.glb`)].forEach(u => telecharger(u).catch(() => {}));
    if (!window.THREE) await load("https://cdnjs.cloudflare.com/ajax/libs/three.js/r126/three.min.js");
    const THREE = window.THREE;
    if (!THREE.GLTFLoader) await load(CDN + "loaders/GLTFLoader.js");
    if (!THREE.SkeletonUtils) await load(CDN + "utils/SkeletonUtils.js");
    const loader = new THREE.GLTFLoader();
    // Téléphone : peu de modèles à la fois, sinon le navigateur manque de mémoire et recharge la page
    const mobile = navigator.maxTouchPoints > 0;
    const ua = navigator.userAgent, apple = /iP(hone|ad|od)/.test(ua) || (/Safari/.test(ua) && !/Chrom|Android/.test(ua)) || (mobile && /Mac/.test(ua));
    const mates = gltf => { // Safari : matières mates, sans reflets (qui virent au noir quand la mémoire manque)
      const faites = new Map();
      for (const sc of gltf.scenes) sc.traverse(o => {
        if (!o.isMesh) return;
        const mat = m => {
          if (!m.isMeshStandardMaterial) return m;
          const k = m.uuid + !!o.isSkinnedMesh;
          if (!faites.has(k)) faites.set(k, new THREE.MeshLambertMaterial({ name: m.name, color: m.color, map: m.map, transparent: m.transparent, opacity: m.opacity, side: m.side, vertexColors: m.vertexColors, alphaTest: m.alphaTest, emissive: m.emissive, emissiveMap: m.emissiveMap, skinning: !!o.isSkinnedMesh, morphTargets: !!o.geometry.morphAttributes.position }));
          return faites.get(k);
        };
        o.material = Array.isArray(o.material) ? o.material.map(mat) : mat(o.material);
      });
    };
    const maxTex = mobile ? 1024 : 2048;
    // seules les très grandes images (plus de 2048 px) sont réduites
    const alleger = gltf => {
      const faites = new Map();
      for (const sc of gltf.scenes) sc.traverse(o => {
        for (const m of [].concat(o.material || [])) for (const k of ["map", "normalMap", "roughnessMap", "metalnessMap", "emissiveMap", "aoMap"]) {
          const t = m[k], img = t && t.image, max = img ? Math.max(img.width, img.height) : 0;
          if (!(max > maxTex)) continue;
          if (!faites.has(img)) {
            const c = document.createElement("canvas"); c.width = Math.round(img.width * maxTex / max); c.height = Math.round(img.height * maxTex / max);
            c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); faites.set(img, c);
          }
          t.image = faites.get(img); t.needsUpdate = true;
        }
      });
      for (const img of faites.keys()) if (img.close) img.close();
    };
    let places = mobile ? 1 : 8; const attente = [];
    const suivant = () => { while (places > 0 && attente.length) { places--; attente.shift()(); } };
    const get = u => new Promise((ok, ko) => {
      const fin = () => { places++; suivant(); };
      const rate = e => { octets.delete(adresse(u)); fin(); ko(e); };
      attente.push(() => telecharger(u).then(b => loader.parse(b, THREE.LoaderUtils.extractUrlBase(adresse(u)), g => { octets.delete(adresse(u)); if (mobile) try { alleger(g); } catch {} if (apple) try { mates(g); } catch {} fin(); ok(g); }, rate)).catch(rate));
      suivant();
    });
    const etapes = [], etape = nom => etapes.push(`${nom} ${((performance.now() - t0) / 1000).toFixed(1)}`);
    const [man, ual] = await Promise.all([get("./civil.glb"), get("./sta2-assets/animations/Universal Animation Library[Standard]/Unreal-Godot/UAL1_Standard.glb")]);
    if (stop) return;

      const UAL_BONE_MAP = {
        Hips:"pelvis", Spine:"spine_01", Chest:"spine_03", Neck:"neck_01", Head:"Head",
        UpperArm_L:"upperarm_l", LowerArm_L:"lowerarm_l", Hand_L:"hand_l",
        UpperArm_R:"upperarm_r", LowerArm_R:"lowerarm_r", Hand_R:"hand_r",
        UpperLeg_L:"thigh_l", LowerLeg_L:"calf_l", Foot_L:"foot_l",
        UpperLeg_R:"thigh_r", LowerLeg_R:"calf_r", Foot_R:"foot_r"
      };
      // Retargeting UAL -> rigs MoDa, calculé dans l'espace monde (indépendant des axes locaux et de la T-pose / A-pose).
      const makeUalRetargeter = (THREE) => {
        const _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _m = new THREE.Matrix4(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
        // Table cible -> source (les os de la cible sont insensibles à la casse / aux « _ »).
        // mode : "full" = delta complet depuis la pose de repos (tronc, tête) ; "swing" = aligne la direction de l'os sur celle de la source (bras, jambes) ;
        //        "leaf" = mouvement propre de l'os par rapport à son parent (mains, pieds).
        const SPEC = [
          ["Hips", "pelvis", "full"], ["Spine", "spine_01", "full"], ["Chest", "spine_03", "full"], ["Neck", "neck_01", "full"], ["Head", "Head", "leaf"],
          ["UpperArm_L", "upperarm_l", "swing", "LowerArm_L"], ["LowerArm_L", "lowerarm_l", "swing", "Hand_L"], ["Hand_L", "hand_l", "leaf"],
          ["UpperArm_R", "upperarm_r", "swing", "LowerArm_R"], ["LowerArm_R", "lowerarm_r", "swing", "Hand_R"], ["Hand_R", "hand_r", "leaf"],
          ["UpperLeg_L", "thigh_l", "swing", "LowerLeg_L"], ["LowerLeg_L", "calf_l", "swing", "Foot_L"], ["Foot_L", "foot_l", "leaf"],
          ["UpperLeg_R", "thigh_r", "swing", "LowerLeg_R"], ["LowerLeg_R", "calf_r", "swing", "Foot_R"], ["Foot_R", "foot_r", "leaf"]
        ];
        const norm = n => String(n).toLowerCase().replace(/[^a-z0-9]/g, "");
        const quatOf = m => { m.decompose(_p, _q, _s); return _q.clone(); };
        const posOf = m => new THREE.Vector3().setFromMatrixPosition(m);

        // Repos d'un squelette, dans l'espace du modèle : { bone: {q, pos} } d'après skeleton.boneInverses (indépendant de la pose actuelle).
        const restOf = (mesh, frame) => {
          mesh.updateMatrixWorld(true); frame.updateMatrixWorld(true);
          const frameInv = new THREE.Matrix4().copy(frame.matrixWorld).invert();
          const bindInv = new THREE.Matrix4().copy(mesh.bindMatrix).invert();
          const meshToFrame = new THREE.Matrix4().multiplyMatrices(frameInv, mesh.matrixWorld);
          const out = new Map();
          mesh.skeleton.bones.forEach((b, i) => {
            const w = new THREE.Matrix4().copy(mesh.skeleton.boneInverses[i]).invert();        // monde au moment du bind
            const inFrame = new THREE.Matrix4().multiplyMatrices(meshToFrame, new THREE.Matrix4().multiplyMatrices(bindInv, w));
            out.set(b, { q: quatOf(inFrame), pos: posOf(inFrame) });
          });
          return out;
        };

        const srcCache = new WeakMap();
        const prepare = (targetModel, targetMesh, srcRoot, srcMesh) => {
          const tRest = restOf(targetMesh, targetModel);
          let sRest = srcCache.get(srcMesh); if (!sRest) { sRest = restOf(srcMesh, srcRoot); srcCache.set(srcMesh, sRest); }
          const tBy = new Map(), sBy = new Map();
          targetMesh.skeleton.bones.forEach(b => tBy.set(norm(b.name), b));
          srcMesh.skeleton.bones.forEach(b => sBy.set(norm(b.name), b));
          const items = [], missing = [];
          for (const [tn, sn, mode, childName] of SPEC) {
            const t = tBy.get(norm(tn)), s = sBy.get(norm(sn));
            if (!t || !s) { missing.push(tn + (t ? "" : " (cible)") + (s ? "" : " (source)")); continue; }
            const it = { t, s, mode, tn };
            if (mode === "swing") { const ct = tBy.get(norm(childName)), cs = sBy.get(norm(SPEC.find(x => x[0] === childName)[1])); if (!ct || !cs) { it.mode = "full"; } else { it.ct = ct; it.cs = cs; } }
            items.push(it);
          }
          // Ordre : parents d'abord (ordre de profondeur dans la hiérarchie de la cible).
          const depth = b => { let d = 0; for (let o = b; o && o !== targetModel; o = o.parent) d++; return d; };
          items.sort((a, b) => depth(a.t) - depth(b.t));
          return { tRest, sRest, items, missing };
        };

        // Retourne un THREE.AnimationClip dont les pistes se nomment « Os.quaternion » (mixer sur le modèle entier).
        const retarget = (ctx, targetModel, targetMesh, srcRoot, srcMesh, srcClip, fps = 24) => {
          const { tRest, sRest, items } = ctx;
          const mixer = new THREE.AnimationMixer(srcRoot);
          const action = mixer.clipAction(srcClip); action.play();
          const frameInv = new THREE.Matrix4(), srcInv = new THREE.Matrix4();
          targetModel.updateMatrixWorld(true);
          const nF = Math.max(2, Math.round(srcClip.duration * fps) + 1);
          const times = new Float32Array(nF), vals = items.map(() => new Float32Array(nF * 4));
          // Orientation monde (dans le modèle) du parent hors-squelette (Armature…), constante.
          const armQ = new Map();
          items.forEach(it => { const p = it.t.parent; if (p && !p.isBone && !armQ.has(p)) { frameInv.copy(targetModel.matrixWorld).invert(); armQ.set(p, quatOf(new THREE.Matrix4().multiplyMatrices(frameInv, p.matrixWorld))); } });
          const newW = new Map();   // os cible -> quaternion monde recalculé pour l'image courante
          const worldOf = b => { if (newW.has(b)) return newW.get(b); const p = b.parent; const pq = p && p.isBone ? worldOf(p) : (armQ.get(p) || new THREE.Quaternion()); const r = tRest.get(b); const rp = p && p.isBone ? tRest.get(p).q : (armQ.get(p) || new THREE.Quaternion()); const q = pq.clone().multiply(rp.clone().invert()).multiply(r.q); newW.set(b, q); return q; };   // os non piloté : garde sa rotation locale de repos
          for (let f = 0; f < nF; f++) {
            const t = Math.min(srcClip.duration, f / fps); times[f] = t;
            mixer.setTime(t); srcRoot.updateMatrixWorld(true);
            srcInv.copy(srcRoot.matrixWorld).invert();
            const sQ = new Map(), sP = new Map();
            items.forEach(it => { _m.multiplyMatrices(srcInv, it.s.matrixWorld); sQ.set(it.s, quatOf(_m)); sP.set(it.s, posOf(_m)); });
            newW.clear();
            const delta = new Map();   // delta monde de chaque os piloté (pour les « leaf »)
            items.forEach((it, i) => {
              const tr = tRest.get(it.t), sr = sRest.get(it.s);
              let q;
              if (it.mode === "full") {
                q = sQ.get(it.s).clone().multiply(sr.q.clone().invert()).multiply(tr.q);
                delta.set(it.t, q.clone().multiply(tr.q.clone().invert()));
              } else if (it.mode === "swing") {
                const p = it.t.parent; const pq = p && p.isBone ? worldOf(p) : (armQ.get(p) || new THREE.Quaternion()); const rp = p && p.isBone ? tRest.get(p).q : (armQ.get(p) || new THREE.Quaternion());
                const q0 = pq.clone().multiply(rp.clone().invert()).multiply(tr.q);        // sans mouvement propre
                const restDirW = tRest.get(it.ct).pos.clone().sub(tr.pos).normalize();
                const restDirLocal = restDirW.clone().applyQuaternion(tr.q.clone().invert());
                const cur = restDirLocal.clone().applyQuaternion(q0).normalize();
                const want = sP.get(it.cs).clone().sub(sP.get(it.s)).normalize();
                q = new THREE.Quaternion().setFromUnitVectors(cur, want).multiply(q0);
                delta.set(it.t, q.clone().multiply(tr.q.clone().invert()));
              } else {   // leaf : suit son parent, plus son mouvement propre
                const par = it.t.parent; const pd = par && delta.get(par) ? delta.get(par) : new THREE.Quaternion();
                const srcPar = it.s.parent; const sd = (srcPar && sQ.has(srcPar) && sRest.get(srcPar)) ? sQ.get(srcPar).clone().multiply(sRest.get(srcPar).q.clone().invert()) : new THREE.Quaternion();
                const own = sQ.get(it.s).clone().multiply(sr.q.clone().invert());
                const rel = own.clone().multiply(sd.clone().invert());                       // mouvement propre dans le repère monde
                q = rel.multiply(pd).multiply(tr.q);
                delta.set(it.t, q.clone().multiply(tr.q.clone().invert()));
              }
              newW.set(it.t, q);
            });
            items.forEach((it, i) => {
              const p = it.t.parent; const pq = p && p.isBone ? worldOf(p) : (armQ.get(p) || new THREE.Quaternion());
              const local = pq.clone().invert().multiply(newW.get(it.t)).normalize();
              vals[i].set([local.x, local.y, local.z, local.w], f * 4);
            });
          }
          mixer.stopAllAction(); mixer.uncacheRoot(srcRoot);
          const tracks = items.map((it, i) => new THREE.QuaternionKeyframeTrack(it.t.name + ".quaternion", times, vals[i]));
          return new THREE.AnimationClip(srcClip.name, srcClip.duration, tracks);
        };
        return { prepare, retarget };
      };
    renderer = new THREE.WebGLRenderer({ antialias: (() => { let v; try { v = localStorage.getItem("sta3Gfx"); } catch {} return mobile ? v === "ultra" || v === "uk" : v !== "faible"; })(), powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(mobile ? 1 : 1.5, devicePixelRatio)); renderer.shadowMap.enabled = true;
    renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;aspect-ratio:auto!important;margin:0;border:0;border-radius:0";
    box.prepend(renderer.domElement);
    on(renderer.domElement, "webglcontextlost", e => { e.preventDefault(); msg.style.display = ""; msg.textContent = "Mémoire saturée, image en cours de récupération…"; });
    on(renderer.domElement, "webglcontextrestored", () => { msg.style.display = "none"; });
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x9fc4e8);
    const cam = new THREE.PerspectiveCamera(60, 1, 0.8, 9000);
    const hemi = new THREE.HemisphereLight(0xffffff, 0x555560, 0.85); scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xffffff, 0.7); sun.position.set(15, 30, 10); sun.castShadow = true;
    sun.shadow.mapSize.setScalar(mobile ? 512 : 1024); Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, far: 90 }); scene.add(sun, sun.target);

    // ---------- ciel réaliste (dégradé, soleil, nuages, étoiles) et reflets ----------
    const ciel = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      uniforms: { horizon: { value: new THREE.Color() }, soleil: { value: new THREE.Vector3(0, 1, 0) }, jour: { value: 1 }, temps: { value: 0 } },
      vertexShader: "varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `varying vec3 vD; uniform vec3 horizon, soleil; uniform float jour, temps;
        float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.0), f.x), f.y); }
        void main() {
          vec3 d = normalize(vD); float y = max(d.y, 0.0), s = max(dot(d, soleil), 0.0);
          vec3 c = mix(horizon, horizon * vec3(0.38, 0.58, 0.95), pow(y, 0.5));
          c += vec3(1.0, 0.75, 0.45) * (pow(s, 8.0) * 0.22 + pow(s, 180.0) * 0.5) * jour;
          c = mix(c, vec3(1.0, 0.97, 0.88), smoothstep(0.9993, 0.9997, s) * jour);
          vec2 p = d.xz / (y + 0.12) * 1.6 + temps * 0.008; float f = 0.0, a = 0.5;
          for (int i = 0; i < 5; i++) { f += a * n(p); p = p * 2.03 + 7.1; a *= 0.5; }
          float nuage = smoothstep(0.48, 0.75, f) * smoothstep(0.0, 0.18, y);
          c = mix(c, mix(horizon, vec3(1.0), 0.75 * jour + 0.05), nuage * 0.85);
          c += step(0.997, h(floor(d.xz / (y + 0.2) * 260.0))) * (1.0 - jour) * (1.0 - nuage) * y;
          gl_FragColor = vec4(c, 1.0);
          #include <encodings_fragment>
        }`,
    });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(4500, 32, 16), ciel);
    dome.frustumCulled = false; dome.renderOrder = -1; scene.add(dome);
    const pmrem = new THREE.PMREMGenerator(renderer), sceneReflet = new THREE.Scene();
    sceneReflet.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), ciel));
    let reflet = null, jourReflet = -1;
    dome.onBeforeRender = (r, sc, camera) => {
      const u = ciel.uniforms, jour = Math.max(0, Math.min(1, (hemi.intensity - 0.25) / 0.6));
      dome.position.copy(camera.position); dome.updateMatrixWorld();
      dome.modelViewMatrix.multiplyMatrices(camera.matrixWorldInverse, dome.matrixWorld);
      if (scene.background && scene.background.isColor) u.horizon.value.copy(scene.background);
      u.soleil.value.set(0.6, 0.12 + 0.5 * jour, 0.45).normalize(); u.jour.value = jour; u.temps.value = performance.now() / 1000;
      if (!apple && Math.abs(jour - jourReflet) > 0.2) { // reflets recalculés quand la lumière change
        jourReflet = jour;
        setTimeout(() => { const ancien = reflet; reflet = pmrem.fromScene(sceneReflet, 0.02); scene.environment = reflet.texture; if (ancien) ancien.dispose(); }, 0);
      }
    };

    // ---------- la carte Côte Solara ----------
    etape("base");
    const map = await loadSolara(THREE, scene, get);
    etape("carte");
    if (stop) return;
    const boxes = map.boxes, relief = map.H, floorAt = (x, z, y) => map.floor(x, z, y);
    const player = new THREE.Group(), model = THREE.SkeletonUtils.clone(man.scene), g = player;
    model.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
    let srcMesh = null, mesh = null;
    ual.scene.updateMatrixWorld(true);
    ual.scene.traverse(o => { if (!srcMesh && o.isSkinnedMesh) srcMesh = o; });
    model.traverse(o => { if (!mesh && o.isSkinnedMesh) mesh = o; });
    const RT = makeUalRetargeter(THREE), ctx = RT.prepare(model, mesh, ual.scene, srcMesh);
    const mixer = new THREE.AnimationMixer(model), acts = {}, weights = {};
    for (const n of ["Idle_Loop", "Walk_Loop", "Sprint_Loop", "Jump_Loop", "Punch_Jab", "Punch_Cross", "Hit_Chest"]) {
      const clip = ual.animations.find(c => c.name === n); if (!clip) continue;
      const full = RT.retarget(ctx, model, mesh, ual.scene, srcMesh, clip, 24);
      // coups de poing : haut du corps seulement, les jambes continuent de marcher ou courir
      if (/^(Punch|Hit)/.test(n)) full.tracks = full.tracks.filter(k => /^(Spine|Chest|Neck|Head|UpperArm|LowerArm|Hand)/.test(k.name));
      acts[n] = mixer.clipAction(full);
      acts[n].play(); weights[n] = n === "Idle_Loop" ? 1 : 0; acts[n].setEffectiveWeight(weights[n]);
    }
    model.traverse(o => { if (o.material && o.material.map) o.material.map.encoding = THREE.LinearEncoding; }); // couleurs fidèles sans changer le décor
    player.add(model); scene.add(player); mixer.update(0);
    const norm = n => String(n).toLowerCase().replace(/[^a-z0-9]/g, "");
    const findBone = names => { for (const n of names) { let f = null; model.traverse(o => { if (!f && o.isBone && norm(o.name) === norm(n)) f = o; }); if (f) return f; } return null; };
    const target = { key: "civil" }, ualActs = acts, ualWeights = weights, aimBones = {};
        const climbBones = { right: findBone(["mixamorigRightArm","RightArm","UpperArm_R"]), rightFore: findBone(["mixamorigRightForeArm","RightForeArm","LowerArm_R"]), left: findBone(["mixamorigLeftArm","LeftArm","UpperArm_L"]), leftFore: findBone(["mixamorigLeftForeArm","LeftForeArm","LowerArm_L"]), rightLeg: findBone(["mixamorigRightUpLeg","RightUpLeg","UpperLeg_R"]), leftLeg: findBone(["mixamorigLeftUpLeg","LeftUpLeg","UpperLeg_L"]), spine: findBone(["mixamorigSpine","Spine","spine"]), hips: findBone(["mixamorigHips","Hips","hips"]), rightKnee: findBone(["mixamorigRightLeg","RightLeg","LowerLeg_R"]), leftKnee: findBone(["mixamorigLeftLeg","LeftLeg","LowerLeg_L"]), chest: findBone(["mixamorigSpine2","Spine2","spine.002"]), head: findBone(["mixamorigHead","Head","head"]), rightHand: findBone(["mixamorigRightHand","RightHand","Hand_R","HandR"]), leftHand: findBone(["mixamorigLeftHand","LeftHand","Hand_L","HandL"]), rightFoot: findBone(["mixamorigRightFoot","RightFoot","Foot_R","FootR"]), leftFoot: findBone(["mixamorigLeftFoot","LeftFoot","Foot_L","FootL"]) };
        const climbBase = {};
        for (const [name, bone] of Object.entries(climbBones)) if (bone) climbBase[name] = bone.quaternion.clone();
        const actor = { g, key: target.key, model, mixer, acts, w: { idle: 1, walk: 0, run: 0 }, ualActs, ualWeights, speed: 0, aimBones, climbBones, climbBase, aimWeight: 0, aimTarget: 0, aimSupport: 0 };
        if (climbBones.rightFoot) { g.updateMatrixWorld(true); actor.ankle = Math.max(0.04, Math.min(0.2, climbBones.rightFoot.getWorldPosition(new THREE.Vector3()).y - g.getWorldPosition(new THREE.Vector3()).y)); }
        actor.legRef = new Map();
        try {
          model.updateMatrixWorld(true);
          const qm = model.getWorldQuaternion(new THREE.Quaternion()).invert(), V3 = () => new THREE.Vector3();
          const relInv = bone => bone.getWorldQuaternion(new THREE.Quaternion()).premultiply(qm).invert();
          for (const [a, b] of [[climbBones.rightLeg, climbBones.rightKnee], [climbBones.rightKnee, climbBones.rightFoot], [climbBones.leftLeg, climbBones.leftKnee], [climbBones.leftKnee, climbBones.leftFoot]]) {
            if (!a || !b) continue;
            const axis = b.getWorldPosition(V3()).sub(a.getWorldPosition(V3())).applyQuaternion(qm).normalize();
            const ref = new THREE.Vector3(0, 0, 1).addScaledVector(axis, -axis.z);        // devant du genou au repos
            if (ref.lengthSq() > 1e-3) actor.legRef.set(a, ref.normalize().applyQuaternion(relInv(a)));
          }
          for (const f of [climbBones.rightFoot, climbBones.leftFoot]) if (f) actor.legRef.set(f, new THREE.Vector3(0, 0, 1).applyQuaternion(relInv(f)));   // pointe du pied au repos
        } catch (e) { actor.legRef = new Map(); }
      const climbRamp = (t, a, b) => { const v = Math.max(0, Math.min(1, (t - a) / (b - a))); return v * v * (3 - 2 * v); };
      // Courbe lisse (Hermite monotone) passant par des clés [t, valeur] : pas d'arrêt net à chaque étape.
      const climbCurve = (keys, t) => {
        const n = keys.length, sl = i => (keys[i + 1][1] - keys[i][1]) / (keys[i + 1][0] - keys[i][0]);
        const tan = i => { if (i === 0 || i === n - 1) return 0; const a = sl(i - 1), b = sl(i); return a * b <= 0 ? 0 : 2 * a * b / (a + b); };
        let i = 0; while (i < n - 2 && t > keys[i + 1][0]) i++;
        const h = keys[i + 1][0] - keys[i][0], u = Math.max(0, Math.min(1, (t - keys[i][0]) / h)), u2 = u * u, u3 = u2 * u;
        return (2 * u3 - 3 * u2 + 1) * keys[i][1] + (u3 - 2 * u2 + u) * h * tan(i) + (-2 * u3 + 3 * u2) * keys[i + 1][1] + (u3 - u2) * h * tan(i + 1);
      };
      // Remet les os comme avant l'IK (le mixer ne réécrit pas les pistes restées constantes).
      const restoreClimbPose = actor => {
        if (!actor || !actor.ikSaved) return;
        for (const [bone, q] of actor.ikSaved) bone.quaternion.copy(q);
        actor.ikSaved = null;
      };
      const poseModelClimb = (actor, c, rad) => {
        if (!actor || !actor.climbBones) return;
        const B = actor.climbBones, t = c.t, V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
        actor.ikSaved = Object.values(B).filter(Boolean).map(b => [b, b.quaternion.clone()]);
        actor.g.updateMatrixWorld(true);
        const pos = o => o.getWorldPosition(V());
        const up = new THREE.Vector3(0, 1, 0), fwd = new THREE.Vector3(c.nx, 0, c.nz), right = new THREE.Vector3(-c.nz, 0, c.nx);
        // Rebord : face de l'obstacle, à la hauteur où les pieds finiront.
        const edge = new THREE.Vector3(c.fx, c.ledgeW, c.fz);
        const at = (d, side, y) => edge.clone().addScaledVector(fwd, d).addScaledVector(right, side).addScaledVector(up, y);
        const setWorld = (bone, q) => { bone.quaternion.copy(bone.parent.getWorldQuaternion(Q()).invert().multiply(q)); bone.updateMatrixWorld(true); };
        const turn = (bone, angle) => { if (bone) setWorld(bone, Q().setFromAxisAngle(right.clone().negate(), angle).multiply(bone.getWorldQuaternion(Q()))); };
        // Oriente « bone » pour que son enfant pointe vers « goal ».
        const aim = (bone, child, goal) => {
          const o = pos(bone), a = pos(child).sub(o).normalize(), b = goal.clone().sub(o).normalize();
          setWorld(bone, Q().setFromUnitVectors(a, b).multiply(bone.getWorldQuaternion(Q())));
        };
        const under = (o, root) => { for (let p = o.parent; p; p = p.parent) if (p === root) return true; return false; };
        // Empêche la jambe de vriller : le devant du genou garde la direction « pole » autour de l'axe de l'os.
        const twist = (bone, child, want) => {
          const ref = actor.legRef && actor.legRef.get(bone); if (!ref) return;
          const ax = pos(child).sub(pos(bone)).normalize(), wq = bone.getWorldQuaternion(Q());
          const r = ref.clone().applyQuaternion(wq).addScaledVector(ax, -ref.clone().applyQuaternion(wq).dot(ax)), p = want.clone().addScaledVector(ax, -want.dot(ax));
          if (r.lengthSq() < 1e-6 || p.lengthSq() < 1e-6) return;
          r.normalize(); p.normalize();
          setWorld(bone, Q().setFromAxisAngle(ax, Math.atan2(ax.dot(r.clone().cross(p)), r.dot(p))).multiply(wq));
        };
        // Pied : la pointe regarde dans le sens de la marche, sans roulis.
        const flatFoot = foot => {
          const ref = actor.legRef && actor.legRef.get(foot); if (!ref) return;
          const wq = foot.getWorldQuaternion(Q()), cur = ref.clone().applyQuaternion(wq);
          setWorld(foot, Q().setFromUnitVectors(cur.normalize(), fwd).multiply(wq));
        };
        // IK à deux os (épaule-coude-main ou hanche-genou-pied) ; « pole » indique où pointe le coude ou le genou.
        const reach = (a, b, end, goal, pole, w, leg) => {
          if (!a || !b || !end || !under(b, a) || !under(end, b) || w < 0.001) return;
          const qa = a.quaternion.clone(), qb = b.quaternion.clone(), qe = end.quaternion.clone();
          const A = pos(a), J = pos(b), la = A.distanceTo(J), lb = J.distanceTo(pos(end));
          const dir = goal.clone().sub(A), d = Math.max(Math.abs(la - lb) + 0.01, Math.min(la + lb - 0.01, dir.length()));
          dir.normalize();
          if (leg) pole = fwd.clone().multiplyScalar(-dir.y).addScaledVector(up, dir.dot(fwd)).addScaledVector(right, pole.dot(right) * 0.5);
          const hinge = leg ? dir.clone().cross(pole).normalize() : null;
          const front = (from, to) => hinge.clone().cross(pos(to).sub(pos(from)).normalize());
          const side = pole.clone().addScaledVector(dir, -pole.dot(dir)); if (side.lengthSq() < 1e-4) side.copy(right).addScaledVector(dir, -right.dot(dir)); side.normalize();
          const cos = Math.max(-1, Math.min(1, (la * la + d * d - lb * lb) / (2 * la * d)));
          const joint = A.clone().addScaledVector(dir, la * cos).addScaledVector(side, la * Math.sqrt(1 - cos * cos));
          aim(a, b, joint);
          if (leg) twist(a, b, front(a, b));
          aim(b, end, A.clone().addScaledVector(dir, d));
          if (leg) { twist(b, end, front(b, end)); flatFoot(end); }
          a.quaternion.copy(qa.slerp(a.quaternion.clone(), w)); b.quaternion.copy(qb.slerp(b.quaternion.clone(), w)); if (leg) end.quaternion.copy(qe.slerp(end.quaternion.clone(), w));
          a.updateMatrixWorld(true);
        };
        // Buste penché vers l'avant pendant le passage du poids sur le rebord ; la tête reste droite.
        const lean = c.vault ? climbCurve([[0, 0], [0.38, 0.45], [0.65, 0.35], [1, 0]], t)
          : climbCurve([[0, 0], [0.2, 0.05], [0.45, 0.22], [0.72, 0.7], [1, 0]], t);
        turn(B.spine, lean * 0.6); turn(B.chest, lean * 0.4); turn(B.head, -lean * 0.65);
        // Mains : posées sur le dessus (inutiles sur un tout petit caillou).
        const L = c.ty - c.sy;
        const hw = c.vault ? (L > 0.85 ? climbRamp(t, 0.08, 0.3) * (1 - climbRamp(t, 0.55, 0.78)) : 0)
          : climbRamp(t, 0, c.mid ? 0.24 : 0.17) * (1 - climbRamp(t, c.mid ? 0.64 : 0.7, 0.88));
        for (const [s, a, b, e] of [[1, B.right, B.rightFore, B.rightHand], [-1, B.left, B.leftFore, B.leftHand]]) {
          const pole = right.clone().multiplyScalar(s).addScaledVector(fwd, -0.5).addScaledVector(up, -0.3);
          reach(a, b, e, at(0.08, s * 0.24, 0.05), pole, hw);
        }
        // Jambes : prise contre la paroi, puis un pied monte sur le rebord, puis l'autre.
        const legs = [
          [1, B.rightLeg, B.rightKnee, B.rightFoot, c.vault ? [0.06, 0.4] : c.mid ? [0.42, 0.66] : [0.52, 0.74], 0.2, 0.5],
          [-1, B.leftLeg, B.leftKnee, B.leftFoot, c.vault ? [0.48, 0.84] : c.mid ? [0.66, 0.9] : [0.73, 0.94], 0.45, 0.25]
        ];
        const ankle = actor.ankle || 0.1;
        for (const [s, a, b, e, win, depth, wallY] of legs) {
          if (!e) continue;
          let from = pos(e), w = climbRamp(t, win[0], win[0] + 0.08);
          if (!c.vault) {
            const onWall = climbRamp(t, 0.12, 0.26);
            const wall = at(-0.08, s * 0.14, 0); wall.y = Math.min(edge.y - 0.2, actor.g.position.y + wallY);
            from.lerp(wall, onWall); w = Math.max(w, onWall);
          }
          const k = climbRamp(t, win[0], win[1]), top = at(depth, s * 0.14, ankle + c.topOff);
          const goal = from.clone().lerp(top, k * k);           // le pied monte d'abord, avance ensuite
          goal.y = from.y + (top.y - from.y) * (1 - (1 - k) * (1 - k)) + Math.sin(Math.PI * k) * 0.14;
          reach(a, b, e, goal, fwd.clone().addScaledVector(up, 0.9).addScaledVector(right, s * 0.08), w * (1 - climbRamp(t, 0.9, 1)), true);
        }
      };
      const climbTrack = (c, t) => {
        const L = c.ty - c.sy, end = c.endD, d0 = (c.sx - c.fx) * c.nx + (c.sz - c.fz) * c.nz;
        let dk, yk;
        if (c.vault) {          // grande enjambée : un pied sur le support, on pousse dessus, l'autre suit
          dk = [[0, d0], [0.35, -0.26], [0.72, 0.14], [1, end]];
          yk = [[0, 0], [0.16, -0.07], [0.42, L * 0.22], [0.75, L * 0.9], [1, L]];
        } else if (c.mid) {     // mains sur le rebord, petite impulsion, un genou puis l'autre
          dk = [[0, d0], [0.22, -0.32], [0.55, -0.27], [0.78, 0.05], [1, end]];
          yk = [[0, 0], [0.16, -0.09], [0.52, L - 0.62], [0.76, L - 0.3], [1, L]];
        } else {                // saut d'accroche, traction, pied sur le rebord, on se redresse
          const hang = Math.max(0, L - 1.7);
          dk = [[0, d0], [0.18, -0.32], [0.55, -0.27], [0.76, -0.02], [1, end]];
          yk = [[0, 0], [0.1, -0.1], [0.24, hang + 0.1], [0.32, hang + 0.04], [0.6, L - 0.8], [0.76, L - 0.4], [1, L]];
        }
        const d = climbCurve(dk, t), k = climbRamp(t, 0, 0.25);
        const lat = c.nx ? c.sz + (c.tz - c.sz) * k : c.sx + (c.tx - c.sx) * k;
        return { x: c.nx ? c.fx + c.nx * d : lat, z: c.nz ? c.fz + c.nz * d : lat, y: c.sy + climbCurve(yk, t) };
      };
    // Passants immobiles : on peut les frapper, ils tombent au 3e coup puis se relèvent
    const npcs = [];
    etape("persos");
    const loaded = await Promise.all([1, 2, 3, 4, 5].map(i => get(`./pnj${i}.glb`).catch(() => null)));
    if (stop) return;
    // Morphologie : déplace les sommets d'une copie de la géométrie (repère du modèle : z = haut, -y = avant)
    const reshape = (mesh, type) => {
      const geo = mesh.geometry = mesh.geometry.clone(), V = geo.attributes.position, J = geo.attributes.skinIndex, Wt = geo.attributes.skinWeight;
      const bones = mesh.skeleton.bones, at = bones.map((_, k) => new THREE.Vector3().setFromMatrixPosition(mesh.skeleton.boneInverses[k].clone().invert()));
      const id = n => bones.findIndex(q => q.name === n), chest = at[id("Chest")], spine = at[id("Spine")];
      const fat = type === "gros" ? 1 : type === "rond" ? 0.5 : type === "mince" ? -0.4 : 0, bust = type === "poitrine" ? 0.075 : type === "poitrine+" ? 0.095 : 0;
      const limbs = [];
      for (const s of ["L", "R"]) for (const [u, v, k] of [["UpperLeg", "LowerLeg", 0.28], ["LowerLeg", "Foot", 0.14], ["UpperArm", "LowerArm", 0.3], ["LowerArm", "Hand", 0.15]]) limbs.push([id(u + "_" + s), at[id(u + "_" + s)], at[id(v + "_" + s)], k]);
      const p = new THREE.Vector3(), d = new THREE.Vector3(), near = new THREE.Vector3(), line = new THREE.Line3();
      for (let i = 0; i < V.count; i++) {
        p.fromBufferAttribute(V, i); d.set(0, 0, 0);
        const w = {}; for (const c of ["X", "Y", "Z", "W"]) w[J["get" + c](i)] = (w[J["get" + c](i)] || 0) + Wt["get" + c](i);
        let torso = 0; for (const k in w) if (/^(Hips|Spine|Chest)$|Spine1/.test(bones[k].name)) torso += w[k];
        if (fat) {
          d.x = p.x * 0.38 * torso; d.y = (p.y - spine.y) * 0.35 * torso;
          if (p.y < spine.y) d.y -= 0.11 * Math.exp(-(((p.z - spine.z) / 0.2) ** 2)) * torso;
          for (const [k, A, B, amount] of limbs) if (w[k]) { line.set(A, B).closestPointToPoint(p, true, near); d.addScaledVector(near.subVectors(p, near), amount * w[k]); }
          d.multiplyScalar(fat);
        }
        if (bust && p.y < chest.y - 0.02) for (const x of [-0.085, 0.085]) { const g = Math.exp(-(((p.x - x) / 0.085) ** 2 + ((p.z - chest.z + 0.07) / 0.11) ** 2)) * Math.min(1, torso); d.y -= bust * g; d.z -= bust * 0.05 * g; }
        V.setXYZ(i, p.x + d.x, p.y + d.y, p.z + d.z);
      }
    };
    // Couleurs des vêtements : on permute les canaux de la texture, sans toucher aux tons de peau
    const teintes = new Map(); // une seule image par modèle et par couleur, partagée entre les personnages
    const recolor = (mat, style) => {
      const cle = mat.map.uuid + style.join(), deja = teintes.get(cle);
      if (deja) { const m = mat.clone(); m.map = deja; return m; }
      const img = mat.map.image, cv = document.createElement("canvas"); const k = Math.min(1, (mobile || apple ? 512 : 1024) / Math.max(img.width, img.height)); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
      const cx = cv.getContext("2d"); cx.drawImage(img, 0, 0, cv.width, cv.height);
      const px = cx.getImageData(0, 0, cv.width, cv.height), a = px.data, [order, light] = style;
      for (let i = 0; i < a.length; i += 4) {
        const c = [a[i], a[i + 1], a[i + 2]];
        if (c[0] > 95 && c[0] > c[1] + 15 && c[1] > c[2] + 5) continue;
        for (let k = 0; k < 3; k++) a[i + k] = c[order[k]] * light;
      }
      cx.putImageData(px, 0, 0);
      const tex = new THREE.CanvasTexture(cv); tex.flipY = false; teintes.set(cle, tex);
      const m = mat.clone(); m.map = tex; return m;
    };
    const STYLES = [[[0, 1, 2], 1], [[2, 1, 0], 1], [[1, 0, 2], 1], [[1, 2, 0], 0.9], [[2, 0, 1], 1.1], [[0, 1, 2], 0.45], [[0, 1, 2], 1.4]];
    const cache = [];
    // ---------- armes (modélisées ici, canon vers +z) ----------
    const ARMS = [ // nom, dégâts au torse (sur 100), -, portée, délai
      ["Poings", 8, 0, 1.4, 0.45], ["Pistolet", 34, 0, 30, 0.4], ["Desert Eagle", 53, 0, 35, 0.8], ["Fusil d’assaut", 40, 0, 45, 0.12],
      ["AK-47", 45, 0, 45, 0.14], ["Lance-roquettes", 200, 0, 50, 2.6], ["Katana", 60, 0, 2, 0.55], ["AK-47 OG", 45, 0, 45, 0.14]];
    const isGun = w => (w >= 1 && w <= 5) || w === 7;
    const MULT = { tete: 4, torse: 1, bras: 0.6, jambe: 0.7 };
    const randomZone = () => { const r = Math.random(); return r < 0.05 ? "tete" : r < 0.55 ? "torse" : r < 0.75 ? "bras" : "jambe"; };
    const zoneAt = (h, ecart) => h > 1.5 ? (ecart < 0.18 ? "tete" : "bras") : h < 0.85 ? "jambe" : ecart < 0.22 ? "torse" : "bras";
    const damageFor = (w, zone) => Math.round(ARMS[w][1] * (w === 0 && zone === "tete" ? 2 : MULT[zone]));
    const blast = (max, rayon, d) => Math.round(max * Math.max(0, 1 - d / rayon)); // explosion : moins forte de loin
    const [mPistol, mM4, mRpg, mKatana, mKit] = await Promise.all(["arme-pistolet", "arme-m4", "arme-roquette", "arme-katana", "armes-quaternius"].map(n => get(`./${n}.glb`).catch(() => null)));
    const mAK = mKit && { scene: mKit.scene.getObjectByName("AK") };
    if (stop) return;
    const KIT = { 1: [mPistol, 1, [0, -0.05, 0.07]], 2: [mPistol, 1.3, [0, -0.065, 0.09], 0xc9ccd2], 5: [mRpg, 1, [0, -0.05, 0.05]] };
    // M4 et katana dessinés en code (toujours visibles, à la bonne taille) ; l'AK est remis à l'échelle. Le canon pointe vers +Z.
    const piece = (g, w, h, d, color, x, y, z, rx = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color })); m.position.set(x, y, z); m.rotation.x = rx; m.castShadow = true; g.add(m); };
    const rifle = g => {
      const noir = 0x23262b, gris = 0x3c4149;
      piece(g, 0.055, 0.1, 0.34, gris, 0, 0.09, 0.1);            // boîtier
      piece(g, 0.065, 0.075, 0.24, noir, 0, 0.09, 0.39);         // garde-main
      piece(g, 0.025, 0.025, 0.22, noir, 0, 0.1, 0.61);          // canon
      piece(g, 0.045, 0.085, 0.22, noir, 0, 0.07, -0.17);        // crosse
      piece(g, 0.04, 0.12, 0.055, noir, 0, -0.01, 0, 0.3);       // poignée
      piece(g, 0.04, 0.17, 0.075, gris, 0, -0.03, 0.18, -0.2);   // chargeur
      piece(g, 0.02, 0.05, 0.14, noir, 0, 0.165, 0.08);          // viseur
      return g;
    };
    const katana = g => { // lame vers le haut, la main à l'origine
      piece(g, 0.04, 0.26, 0.04, 0x1c1c22, 0, -0.02, 0);         // poignée
      piece(g, 0.11, 0.025, 0.11, 0xc9a227, 0, 0.12, 0);         // garde
      piece(g, 0.016, 0.72, 0.045, 0xdfe6ee, 0, 0.49, 0);        // lame
      piece(g, 0.016, 0.075, 0.032, 0xdfe6ee, 0, 0.875, -0.007, -0.25); // pointe
      return g;
    };
    let plus = null;
    const fit = (model, length, turn, cy, cz) => { // taille réelle voulue, quelles que soient les unités du fichier
      const pivot = new THREE.Group(), m = model.clone(true); m.position.set(0, 0, 0); pivot.add(m); pivot.rotation.y = turn;
      const size = new THREE.Box3().setFromObject(pivot).getSize(new THREE.Vector3()), longest = Math.max(size.x, size.y, size.z);
      if (!longest || !isFinite(longest)) return null;
      pivot.scale.setScalar(length / longest);
      const c = new THREE.Box3().setFromObject(pivot).getCenter(new THREE.Vector3()); pivot.position.set(-c.x, cy - c.y, cz - c.z);
      m.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
      return pivot;
    };
    const weapon = i => {
      const g3 = new THREE.Group();
      if (i === 3) return rifle(g3);
      if (i === 6) return katana(g3);
      if (i === 7) { // AK-47 OG : l'ancienne, énorme, exactement comme avant
        if (!mAK || !mAK.scene) return rifle(g3);
        const m = mAK.scene.clone(true); m.scale.setScalar(0.62); m.position.set(0, 0, 0); m.rotation.y = -Math.PI / 2; g3.add(m);
        m.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g3;
      }
      if (i === 4) { const ak = mAK && mAK.scene && fit(mAK.scene, 0.88, -Math.PI / 2, 0.06, 0.16); if (!ak) return rifle(g3); g3.add(ak); return g3; }
      const [file, size, offset, tint] = KIT[i]; if (!file) return g3;
      const m = file.scene.clone(true); m.scale.setScalar(size); m.position.set(...offset); g3.add(m); g3.userData.rocket = i === 5 ? m.getObjectByName("rocket") : null;
      m.traverse(o => {
        if (!o.isMesh) return; o.castShadow = true;
        if (tint && (i === 2 || /matte/.test(o.name + o.parent.name))) { o.material = o.material.clone(); o.material.color.set(tint); }
      });
      return g3;
    };
    const va = new THREE.Vector3(), vb = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion();
    const aim = (bone, child, dir) => { // tourne un os pour que son prolongement vise dir
      bone.updateWorldMatrix(true, true); bone.getWorldPosition(va); child.getWorldPosition(vb).sub(va).normalize();
      qa.setFromUnitVectors(vb, dir.clone().normalize()); bone.getWorldQuaternion(qb); bone.parent.getWorldQuaternion(qc).invert();
      bone.quaternion.copy(qc.multiply(qa).multiply(qb));
    };
    const POSE = [0, [0.25, 0.35], [0.4, 0.8], [0.3, 0.07], [0.3, 0.1], [0.9, 0.5], [0.5, 0], [0.3, 0.1]]; // [durée, force du recul]
    const newRocket = () => {
      const g3 = new THREE.Group(), node = mRpg && mRpg.scene.getObjectByName("rocket");
      if (node) { const m = node.clone(true), c = new THREE.Box3().setFromObject(m).getCenter(new THREE.Vector3()); m.position.sub(c); g3.add(m); }
      return g3;
    };
    const launch = (from, to, done) => { sfx("missile", from); const m = newRocket(); m.position.copy(from); m.lookAt(to); const life = from.distanceTo(to) / 28 + 0.01; effect(m, life); Object.assign(fx[fx.length - 1], { from: from.clone(), to: to.clone(), total: life, done }); };
    const launchMissile = (from, to, done) => {
      sfx("missile", from);
      const m = new THREE.Group();
      const part = (geo, color, z) => { const q = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color })); q.position.z = z; m.add(q); return q; };
      part(new THREE.CylinderGeometry(0.16, 0.16, 1.7, 10), 0xd9dde2, 0).rotation.x = Math.PI / 2;
      part(new THREE.ConeGeometry(0.16, 0.45, 10), 0xc8202a, 1.07).rotation.x = Math.PI / 2;
      part(new THREE.BoxGeometry(0.75, 0.04, 0.35), 0x40464d, -0.65); part(new THREE.BoxGeometry(0.04, 0.75, 0.35), 0x40464d, -0.65);
      m.position.copy(from); m.lookAt(to);
      const life = 0.2 + from.distanceTo(to) / 100; m.userData.jetable = true; effect(m, life);
      Object.assign(fx[fx.length - 1], { from: from.clone(), to: to.clone(), total: life, done, ease: 1.7, trail: 0 });
    };
    const reload = (who, v, L1) => { // 2,4 s : la main prend une roquette à la hanche, puis l'enfile dans le tube
      const tube = who.gunMesh.userData.rocket, left = who.reload ? (who.reload - performance.now()) / 2400 : 0;
      if (tube) tube.visible = left <= 0;
      if (left <= 0 || left > 0.85) { if (who.spare) who.spare.visible = false; return; }
      if (!who.spare) { who.spare = newRocket(); scene.add(who.spare); }
      const s = 1 - left / 0.85, up = Math.max(0, Math.min(1, (s - 0.3) / 0.4));
      aim(L1[0], L1[1], v(0.1 + 0.9 * up, 0.5, -1 + 1.1 * up)); aim(L1[1], L1[2], v(0.3 + 0.7 * up, 0.5 * up, -0.8 + 1.2 * up));
      who.spare.visible = true; L1[2].updateWorldMatrix(true, false); L1[2].getWorldPosition(who.spare.position);
      if (s > 0.75) { const e = (s - 0.75) / 0.25, g = who.gunMesh; g.updateMatrixWorld(true); who.spare.position.lerp(g.localToWorld(new THREE.Vector3(0, 0.17, 0.9 - 0.4 * e)), Math.min(1, e * 3)); }
      who.spare.quaternion.copy(who.gunMesh.quaternion);
    };
    const hold = (who, body, wi, yaw, show, pitch = 0) => {
      if (who.spare && (!show || wi !== 5)) who.spare.visible = false;
      if (who.wi !== wi) { if (who.gunMesh) scene.remove(who.gunMesh); who.gunMesh = wi ? weapon(wi) : null; if (who.gunMesh) scene.add(who.gunMesh); who.wi = wi; who.k = 0; }
      if (!who.gunMesh) return;
      who.gunMesh.visible = show; if (!show) return;
      if (!who.bones) { const bone = n => body.getObjectByName(n); who.bones = ["R", "L"].map(s => [bone("UpperArm_" + s), bone("LowerArm_" + s), bone("Hand_" + s)]); }
      const now = performance.now(); who.k = Math.max(0, (who.k || 0) - (now - (who.last || now)) / 1000 / POSE[wi][0]); who.last = now;
      const k = who.k, kick = k * k * POSE[wi][1], [R1, L1] = who.bones;
      const f = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), right = new THREE.Vector3(-f.z, 0, f.x);
      const v = (fw, rt, up) => f.clone().multiplyScalar(fw).addScaledVector(right, rt).add(new THREE.Vector3(0, up, 0));
      if (!R1[2]) return;
      let tilt = -pitch - kick;
      if (wi === 6) { // katana : garde à deux mains, puis coupe de haut à droite vers le bas à gauche
        const s = k > 0 ? 1 - k : 0, cutting = k > 0;
        const d = cutting ? v(0.7, 0.8 - 1.6 * s, 0.9 - 1.9 * s) : v(0.6, 0.1, -0.5);
        aim(R1[0], R1[1], d); aim(R1[1], R1[2], d.clone().add(v(0.5, -0.2, 0.2)));
        aim(L1[0], L1[1], v(0.5, 0.3, -0.7)); aim(L1[1], L1[2], v(0.7, 0.7, cutting ? 0.4 - s : 0));
        tilt = cutting ? -1.2 + 2.8 * s : -0.9;
      } else if (wi === 5) { // lance-roquettes sur l'épaule
        aim(R1[0], R1[1], v(0.3, 0.6, -0.7)); aim(R1[1], R1[2], v(0.3, -0.4, 0.9 + kick));
        aim(L1[0], L1[1], v(0.8, 0.4, -0.2)); aim(L1[1], L1[2], v(0.6, 0.6, 0.3));
      } else if (wi >= 3) { // fusils : épaulés, à deux mains, secousse à chaque balle
        aim(R1[0], R1[1], v(0.2 - kick, 0.25, -0.9)); aim(R1[1], R1[2], v(1, -0.3, pitch + kick));
        aim(L1[0], L1[1], v(0.9, 0.35, -0.45)); aim(L1[1], L1[2], v(0.8, 0.65, 0.1 + pitch));
      } else { // pistolets : bras tendu ; l'Eagle se tient à deux mains et se cabre fort
        aim(R1[0], R1[1], v(1, 0.15, pitch - 0.1 + kick)); aim(R1[1], R1[2], v(1, -0.05, pitch + kick * 1.5));
        if (wi === 2) { aim(L1[0], L1[1], v(1, 0.45, pitch - 0.35)); aim(L1[1], L1[2], v(1, 0.55, pitch + kick)); }
      }
      R1[2].updateWorldMatrix(true, false); R1[2].getWorldPosition(who.gunMesh.position).addScaledVector(f, 0.07 - (wi !== 6 ? kick * 0.08 : 0));
      if (wi === 5) who.gunMesh.position.y -= 0.08;
      who.gunMesh.rotation.set(wi === 6 ? Math.PI / 2 + tilt : tilt, yaw, 0, "YXZ");
      if (wi === 5) reload(who, v, L1);
    };
    const fx = [];
    // partage : chaque tir / explosion est envoyé aux autres comptes
    const out = []; let fxSeq = 0, fxDirty = false, fxSent = 0;
    const share = (type, a, b) => { const r = v => [+v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(2)]; out.push([++fxSeq, type, r(a), b ? r(b) : 0]); if (out.length > 12) out.shift(); fxDirty = true; };
    const effect = (mesh, life) => { scene.add(mesh); fx.push({ mesh, life }); };
    const ARME_SON = { 1: "pistolet", 2: "eagle", 3: "fusil", 4: "ak", 5: "pistolet", 7: "ak" };
    const tracer = (from, to, w = 1) => (plus?.tir(from, to), sfx(ARME_SON[w] || "pistolet", from), fire(from.clone(), 0.18, 0xffe08a, 0.06), effect(new THREE.Line(new THREE.BufferGeometry().setFromPoints([from, to]), new THREE.LineBasicMaterial({ color: 0xffdd66 })), 0.07));
    let shake = 0;
    const boom = at => {
      sfx("boom", at);
      shake = Math.max(shake, 1 - Math.hypot(at.x - P.x, at.y - P.y, at.z - P.z) / 60); // l'écran tremble si c'est près
      const m = new THREE.Mesh(new THREE.SphereGeometry(2.2, 16, 12), new THREE.MeshBasicMaterial({ color: 0xff8a1e, transparent: true, opacity: 0.85 })); m.position.copy(at); m.userData.boom = true; effect(m, 0.4);
      for (let k = 0; k < 9; k++) { const q = new THREE.Mesh(new THREE.SphereGeometry(0.8 + Math.random() * 1.6, 8, 6), new THREE.MeshBasicMaterial({ color: [0xffd23a, 0xff5a00, 0x2f2f2f][k % 3], transparent: true, opacity: 0.75 })); q.position.set(at.x + (Math.random() - 0.5) * 6, at.y + Math.random() * 4, at.z + (Math.random() - 0.5) * 6); effect(q, 0.5 + Math.random() * 1.3); }
    };
    const blocked = p => p.y < relief(p.x, p.z) - 0.05 || map.around(p.x, p.z, p.y).some(b => p.y < b.h && map.inside(b, p.x, p.z));
    let wi = 0, firing = false, aiming = false;
    const mJet = await get("./jet.glb").catch(() => null);
    if (stop) return;
    const realJet = () => { // oriente, met à la taille et pose au sol le modèle téléchargé
      const jet = new THREE.Group(), turner = new THREE.Group(), m = mJet.scene.clone(true); turner.add(m);
      const measure = () => { turner.updateMatrixWorld(true); return new THREE.Box3().setFromObject(turner); };
      let size = measure().getSize(new THREE.Vector3());
      if (size.x > size.z) turner.rotation.y = Math.PI / 2; // le fuselage (le plus long) passe sur Z
      const box = measure(), len = box.max.z - box.min.z, front = [Infinity, -Infinity], back = [Infinity, -Infinity], v = new THREE.Vector3();
      m.traverse(o => { // le nez est le bout le plus étroit : s'il est derrière, on retourne l'avion
        if (!o.isMesh) return; o.castShadow = true;
        const a = o.geometry.attributes.position;
        for (let k = 0; k < a.count; k++) {
          v.fromBufferAttribute(a, k).applyMatrix4(o.matrixWorld);
          const end = v.z > box.max.z - len * 0.1 ? front : v.z < box.min.z + len * 0.1 ? back : null;
          if (end) { end[0] = Math.min(end[0], v.x); end[1] = Math.max(end[1], v.x); }
        }
      });
      if (front[1] - front[0] > back[1] - back[0]) turner.rotation.y += Math.PI;
      turner.scale.setScalar(10 / len);
      const fitted = measure(), c = fitted.getCenter(new THREE.Vector3()); turner.position.set(-c.x, -fitted.min.y, -c.z);
      jet.add(turner); return jet;
    };
    const makeJet = () => {
      if (mJet) { const real = realJet(); real.rotation.order = "YXZ"; scene.add(real); return real; }
      const jet = new THREE.Group(), grey = 0x7d8893;
      const part = (geo, color, x, y, z) => { const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide })); m.position.set(x, y, z); m.castShadow = true; jet.add(m); return m; };
      const flat = (pts, depth) => { const s = new THREE.Shape(); pts.forEach(([x, y], k) => s[k ? "lineTo" : "moveTo"](x, y)); return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }); };
      part(new THREE.CylinderGeometry(0.55, 0.65, 6, 14), grey, 0, 1.3, 0).rotation.x = Math.PI / 2;
      part(new THREE.ConeGeometry(0.55, 2.2, 14), 0x5d6670, 0, 1.3, 4.1).rotation.x = Math.PI / 2;
      part(new THREE.SphereGeometry(0.45, 14, 10), 0x16324a, 0, 1.75, 1.7).scale.set(0.8, 0.8, 2.2);
      part(flat([[-4, -1.6], [-4, -0.9], [0, 1.8], [4, -0.9], [4, -1.6]], 0.1), grey, 0, 1.25, 0).rotation.x = Math.PI / 2;
      part(flat([[-2, -3.3], [-2, -2.9], [0, -1.8], [2, -2.9], [2, -3.3]], 0.08), grey, 0, 1.35, 0).rotation.x = Math.PI / 2;
      for (const x of [-0.5, 0.5]) part(flat([[-3.2, 0], [-1.5, 0], [-2.7, 1.5], [-3.3, 1.5]], 0.08), 0x5d6670, x, 1.7, 0).rotation.set(0, -Math.PI / 2, 0);
      part(new THREE.CylinderGeometry(0.45, 0.38, 0.5, 14), 0x222222, 0, 1.3, -3.2).rotation.x = Math.PI / 2;
      for (const [x, z] of [[0, 2.5], [-0.9, -0.8], [0.9, -0.8]]) part(new THREE.CylinderGeometry(0.22, 0.22, 0.18, 10), 0x111111, x, 0.22, z).rotation.z = Math.PI / 2;
      jet.rotation.order = "YXZ"; scene.add(jet); return jet;
    };
    // hélicoptère : heli.glb s'il est dans le dépôt, sinon un hélico dessiné en code
    const mHeli = await get("./heli.glb").catch(() => null);
    if (stop) return;
    const makeHeli = () => {
      const heli = new THREE.Group(); let spin = () => {}, top3 = 3;
      if (mHeli) {
        const turner = new THREE.Group(), m = THREE.SkeletonUtils.clone(mHeli.scene); turner.add(m);
        const mx = new THREE.AnimationMixer(m); mHeli.animations.forEach(a => mx.clipAction(a).play()); mx.update(0); spin = dt => mx.update(dt);
        const measure = () => { // mesure les vrais sommets affichés (les modèles animés trompent Box3)
          turner.updateMatrixWorld(true);
          const box = new THREE.Box3(), v = new THREE.Vector3();
          m.traverse(o => {
            if (!o.isMesh) return;
            if (o.isSkinnedMesh) o.skeleton.update();
            const a = o.geometry.attributes.position;
            for (let k = 0; k < a.count; k++) { v.fromBufferAttribute(a, k); if (o.isSkinnedMesh) o.boneTransform(k, v); box.expandByPoint(v.applyMatrix4(o.matrixWorld)); }
          });
          return box;
        };
        let size = measure().getSize(new THREE.Vector3());
        if (size.x > size.z * 1.3) turner.rotation.y = Math.PI / 2;
        turner.scale.setScalar(16 / Math.max(size.x, size.z));
        const box = measure(), c = box.getCenter(new THREE.Vector3()); turner.position.set(-c.x, -box.min.y, -c.z); top3 = box.max.y - box.min.y;
        m.traverse(o => { // faces visibles des deux côtés : l'intérieur de la cabine n'est plus vide
          if (!o.isMesh) return; o.castShadow = true; o.frustumCulled = false;
          [].concat(o.material).forEach(mat => { mat.side = THREE.DoubleSide; mat.depthWrite = true; mat.needsUpdate = true; });
        });
        heli.add(turner);
      } else {
        const part = (w, h, d, color, x, y, z, to = heli) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color })); q.position.set(x, y, z); q.castShadow = true; to.add(q); return q; };
        const vert = 0x4b5a3a;
        part(1.8, 1.7, 3.2, vert, 0, 1.5, 0.3); part(1.5, 1, 1, 0x16324a, 0, 1.55, 2.1); part(0.45, 0.45, 3.8, vert, 0, 1.8, -3); part(0.12, 1.3, 0.7, vert, 0, 2.4, -4.8);
        for (const x of [-0.9, 0.9]) { part(0.12, 0.12, 3.4, 0x222222, x, 0.06, 0.4); part(0.1, 0.65, 0.1, 0x222222, x * 0.9, 0.4, 1.2); part(0.1, 0.65, 0.1, 0x222222, x * 0.9, 0.4, -0.5); }
        const top = new THREE.Group(), tail = new THREE.Group(); top.position.set(0, 2.65, 0.2); tail.position.set(0.3, 2.1, -4.8); heli.add(top, tail);
        part(8.6, 0.05, 0.28, 0x1b1b1b, 0, 0, 0, top); part(0.28, 0.05, 8.6, 0x1b1b1b, 0, 0, 0, top); part(0.05, 1.6, 0.14, 0x1b1b1b, 0, 0, 0, tail);
        spin = dt => { top.rotation.y += dt * 22; tail.rotation.x += dt * 30; };
      }
      const pilot = THREE.SkeletonUtils.clone(man.scene); pilot.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
      pilot.position.set(0.45, mHeli ? top3 * 0.2 - 0.35 : 0.5, mHeli ? 2.6 : 1.2); pilot.visible = false; heli.add(pilot);
      heli.userData = { heli: true, spin, pilot, reach: mHeli ? 7 : 4, top: mHeli ? top3 * 0.9 : 2.4 }; heli.rotation.order = "YXZ"; scene.add(heli); return heli;
    };
    const HOME = [[-18, 18], [18, 18], [0, 22]]; // places de parking : 2 avions + 1 hélico
    // bateaux et jet-skis : amarrés dans l'eau la plus proche du départ (même calcul chez tous les joueurs)
    const [mSki, mBoat] = await Promise.all(["jetski", "bateau"].map(n => get(`./${n}.glb`).catch(() => null)));
    const makeBoat = (src, long, couleur) => {
      const g = new THREE.Group();
      if (src) {
        const o = src.scene.clone(true); let box = new THREE.Box3().setFromObject(o), t = box.getSize(new THREE.Vector3());
        const p = new THREE.Group(); p.add(o); if (t.x > t.z) p.rotation.y = Math.PI / 2; p.scale.setScalar(long / Math.max(t.x, t.z));
        box = new THREE.Box3().setFromObject(p); const c = box.getCenter(new THREE.Vector3()); p.position.set(-c.x, -box.min.y - 0.25, -c.z); g.add(p);
      } else { const h = new THREE.Mesh(new THREE.BoxGeometry(long * 0.38, 0.7, long), new THREE.MeshLambertMaterial({ color: couleur })); h.position.y = 0.2; g.add(h); }
      const pilot = THREE.SkeletonUtils.clone(man.scene); pilot.traverse(o => { if (o.isMesh) o.frustumCulled = false; }); pilot.position.set(0, 0.15, -long * 0.1); pilot.visible = false; g.add(pilot);
      g.userData = { bateau: true, pilot, reach: long / 2, top: long < 5 ? 26 : 19 }; g.rotation.order = "YXZ"; scene.add(g); return g;
    };
    const quais = [];
    for (let r = 30; r < 9000 && quais.length < 5; r += 15) for (let k = 0; k < 64 && quais.length < 5; k++) {
      const x = Math.cos(k / 64 * 6.283) * r, z = Math.sin(k / 64 * 6.283) * r;
      if (x > BOUNDS.x0 && x < BOUNDS.x1 && z > BOUNDS.z0 && z < BOUNDS.z1 && map.H(x, z) < SEA - 1.4 && !quais.some(q => Math.hypot(q[0] - x, q[1] - z) < 12)) quais.push([x, z, SEA]);
    }
    HOME.push(...quais);
    const jets = [makeJet(), makeJet(), makeHeli(), ...quais.map((q, k) => k < 3 ? makeBoat(mSki, 3.2, 0xe8452c) : makeBoat(mBoat, 7, 0xf2f2f2))];
    for (const x of [-30, 30]) { const a = modeleAvion(THREE, scene); a.userData.liner = true; HOME.push([x, 62]); jets.push(a); } // avions de ligne au terminal
    jets.forEach((m, k) => { m.position.set(HOME[k][0], HOME[k][2] || 0, HOME[k][1]); m.rotation.y = Math.PI; });
    let ride = null, speed3 = 0, jp = 0, gas = false, missileAt = 0;
    const near = () => jets.find(j => j.visible && !(j.userData.driver && j.userData.driver !== uid && remotes.has(j.userData.driver)) && Math.hypot(j.position.x - P.x, j.position.z - P.z) < (j.userData.liner ? 16 : j.userData.heli ? 7 : 4.5) && Math.abs(j.position.y - P.y) < 2);
    const surface = (x, z, y) => Math.max(floorAt(x, z, y), SEA); // les appareils se posent sur l'eau et y flottent
    const canExit = () => P.y >= SEA && P.y <= Math.max(ground(), SEA) + 0.1 && Math.abs(speed3) <= 6;
    let trafic = null, autoUi = false, camY = null, camLift = 0, roule = null; // roule : roulade après un saut en marche
    const quitterAuto = () => { roule = null; if (trafic?.voiture) trafic.descendre(P); };
    const board = () => {
      if (trafic?.voiture) { if (Math.abs(trafic.voiture.v) < 5 && !trafic.voiture.enAir) quitterAuto(); else if (ko <= 0) sauterEnMarche(); return; }
      if (roule) return;
      if (!ride && !near() && ko <= 0 && !climb) { if (trafic?.monter(P)) { camRy = P.ry; punchT = 0; struck = true; firing = false; setAim(false); chute = false; } return; }
      if (ride) { if (!canExit()) return; const k = jets.indexOf(ride); ride.userData.driver = null; ride.userData.thrust = 0; ride.userData.to = null; ride = null; pubVeh(k); P.x += Math.cos(P.ry) * 3; P.z -= Math.sin(P.ry) * 3; speed3 = jp = roll = vy = 0; return; }
      const j = near(); if (!j || ko > 0 || climb) return; j.userData.driver = uid; j.userData.to = null; ride = j; delete j.userData.plv; speed3 = jp = vy = 0; P.x = j.position.x; P.z = j.position.z; P.y = j.position.y; P.ry = j.rotation.y;
    };
    // pilotage façon GTA : manche à gauche/droite = roulis (l'avion tourne en s'inclinant), bas = cabrer, haut = piquer
    let roll = 0, braking = false, lock = null, wing = 1, camRy = 0, camP = 0;
    renderer.localClippingEnabled = true;
    const respawns = [];
    const puffGeo = new THREE.SphereGeometry(1, 8, 6), puffMats = new Map();
    const fire = (at, size, color, life) => {
      if (fx.length > 160) return;
      let mat = puffMats.get(color); if (!mat) puffMats.set(color, mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.75 }));
      const m = new THREE.Mesh(puffGeo, mat); m.userData.shared = true; m.scale.setScalar(size); m.position.copy(at); effect(m, life);
    };
    // aile cassée : on coupe visuellement le côté touché (marche avec n'importe quel modèle d'avion)
    const updateWing = craft => {
      const u = craft.userData; if (!u.plane || !u.side) return;
      const n = new THREE.Vector3(1, 0, 0).applyQuaternion(craft.quaternion), at = craft.position.clone().addScaledVector(n, u.side * 1.6);
      u.plane.setFromNormalAndCoplanarPoint(n.multiplyScalar(-u.side), at);
    };
    const setWing = (craft, side) => {
      const u = craft.userData; u.side = side; u.repair = 0;
      if (u.heli || u.bateau) return;
      u.plane = side ? new THREE.Plane() : null;
      craft.traverse(o => {
        if (!o.isMesh) return;
        const list = [].concat(o.material).map(m => { const c = m.clone(); c.clippingPlanes = u.plane ? [u.plane] : null; return c; });
        o.material = Array.isArray(o.material) ? list : list[0];
      });
      updateWing(craft);
    };
    const debris = from => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(2, 0.12, 1.2), new THREE.MeshLambertMaterial({ color: 0x7d8893 })); m.position.copy(from); m.rotation.set(0.6, P.ry, 0.9); scene.add(m);
      fx.push({ mesh: m, life: 1.4, total: 1.4, from: from.clone(), to: new THREE.Vector3(from.x, floorAt(from.x, from.z), from.z) });
    };
    const crash = () => {
      const k = jets.indexOf(ride), craft = ride, at = craft.position.clone().add(new THREE.Vector3(0, 1, 0));
      boom(at); for (let n = 0; n < 6; n++) fire(at.clone().add(new THREE.Vector3((Math.random() - 0.5) * 4, Math.random() * 2, (Math.random() - 0.5) * 4)), 0.5 + Math.random(), n % 2 ? 0xff6a00 : 0x333333, 2 + Math.random() * 2);
      share("c", at); mark(at); craft.visible = false; craft.userData.driver = null; craft.userData.thrust = 0; pubVeh(k); respawns.push({ k, t: 8, mine: true }); // l'appareil réapparaît au parking après 8 s
      ride = null; speed3 = jp = roll = vy = 0; P.vy = 0;
      shield = 0; hp = 0; hurt = 0.35; ko = 4.5; punchT = 0; // on meurt là où on s'est écrasé
    };
    const pubVeh = k => {
      const c = jets[k], u = c.userData, r = v => Math.round(v * 100) / 100;
      set(R(`${WORLD}/veh/${k}`), JSON.stringify([r(c.position.x), r(c.position.y), r(c.position.z), r(c.rotation.x), r(c.rotation.y), r(c.rotation.z), u.side || 0, c.visible ? 1 : 0, u.driver || "", u.thrust ? 1 : 0, u.ammo ?? 8, u.gear === false ? 0 : 1, u.hp ?? 100])).catch(fail);
    };
    const applyVeh = all => jets.forEach((c, k) => {
      const u = c.userData, raw = all && all[k];
      if (!raw || raw === u.seen) return;
      const first = !u.seen; u.seen = raw;
      if (ride === c) return;
      const [x, y, z, rx, ry, rz, side, vis, driver, thrust, ammo, gear, hp = 100] = JSON.parse(raw); u.hp = hp; u.ammo = ammo ?? 8; u.gear = gear !== 0;
      u.driver = driver || null; u.thrust = thrust; u.to = [x, y, z, rx, ry, rz];
      if ((u.side || 0) !== side) setWing(c, side);
      if (first || (vis && !c.visible)) { c.position.set(x, y, z); c.rotation.set(rx, ry, rz); }
      if (!vis && !respawns.some(q => q.k === k)) respawns.push({ k, t: 8 });
      if (vis) for (let n = respawns.length - 1; n >= 0; n--) if (respawns[n].k === k) respawns.splice(n, 1);
      c.visible = !!vis;
    });
    const joined = performance.now();
    const tickCraft = dt => {
      for (let n = respawns.length - 1; n >= 0; n--) {
        const r = respawns[n]; if ((r.t -= dt) > 0) continue;
        const c = jets[r.k]; c.visible = true; setWing(c, 0); c.position.set(HOME[r.k][0], HOME[r.k][2] || 0, HOME[r.k][1]); c.userData.ammo = 8; c.userData.gear = true; c.userData.hp = 100; c.rotation.set(0, Math.PI, 0); c.userData.to = null; respawns.splice(n, 1); if (r.mine) pubVeh(r.k);
      }
      for (const c of jets) {
        const u = c.userData; if (!c.visible) continue;
        const other = u.driver && u.driver !== uid;
        if (ride !== c && u.to) { // on suit le pilote distant en douceur
          const k = Math.min(1, dt * 12), [x, y, z, rx, ry, rz] = u.to, turn = (a, b) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
          c.position.x += (x - c.position.x) * k; c.position.y += (y - c.position.y) * k; c.position.z += (z - c.position.z) * k;
          c.rotation.set(turn(c.rotation.x, rx), turn(c.rotation.y, ry), turn(c.rotation.z, rz));
        }
        if (other && !remotes.has(u.driver) && performance.now() - joined > 4000) { u.driver = null; u.to = null; u.thrust = 0; c.position.y = surface(c.position.x, c.position.z); c.rotation.x = c.rotation.z = 0; } // pilote parti
        if (other && u.thrust && !u.heli && !u.bateau && Math.random() < dt * 30) fire(new THREE.Vector3(0, 1.3, -4.6).applyQuaternion(c.quaternion).add(c.position), 0.28, 0x66aaff, 0.07);
        if (u.pilot) {
          const manned = ride === c || other; u.spin?.(manned ? dt : 0); u.pilot.visible = !!manned;
          if (manned) {
            const f = new THREE.Vector3(Math.sin(c.rotation.y), 0, Math.cos(c.rotation.y)), down = new THREE.Vector3(f.x * 0.15, -1, f.z * 0.15), flat = f.clone().setY(-0.1);
            for (const side of ["R", "L"]) {
              const [a, b, e] = ["UpperLeg_", "LowerLeg_", "Foot_"].map(n => u.pilot.getObjectByName(n + side));
              if (a && b && e) { aim(a, b, flat); aim(b, e, down); }
            }
          }
        }
        const n = jets.indexOf(c), away = Math.hypot(c.position.x - HOME[n][0], c.position.z - HOME[n][1]) > 1 || !u.bateau && c.position.y > floorAt(c.position.x, c.position.z) + 0.5 || (u.hp ?? 100) < 100;
        if (u.driver || !away) u.idle = 0;
        else if ((u.idle = (u.idle || 0) + dt) > 60 && isHost()) {
          u.idle = 0; u.to = null; u.thrust = 0; u.ammo = 8; u.gear = true; u.hp = 100; setWing(c, 0); c.position.set(HOME[n][0], HOME[n][2] || 0, HOME[n][1]); c.rotation.set(0, Math.PI, 0); pubVeh(n);
        }
        if ((u.hp ?? 100) < 50 && Math.random() < dt * 10) fire(c.position.clone().add(new THREE.Vector3(0, 2, 0)), 0.5, 0x222222, 0.9);
        if (!u.side) continue;
        updateWing(c);
        if (Math.random() < dt * 14) fire(c.position.clone().add(new THREE.Vector3(0, 1.6, 0)), 0.35, 0x444444, 0.9); // fumée
        // réparation : posé et arrêté sur la plaque pendant 3 s
        if (!other && c.position.y < 0.3 && c.position.y > -0.5 && (ride !== c || Math.abs(speed3) < 1) && Math.abs(c.position.x) <= 30 && Math.abs(c.position.z) <= 30) { if ((u.repair += dt) > 3) { setWing(c, 0); pubVeh(jets.indexOf(c)); } } else u.repair = 0;
      }
    };
    const damageCraft = side => { // une aile (ou le rotor) touche : une fois on vole mal, l'autre côté ensuite = crash
      const u = ride.userData;
      if (u.side) { if (!u.heli && u.side !== side) crash(); return; }
      const tip = new THREE.Vector3(P.x + Math.cos(P.ry) * side * 3, P.y + 1.3, P.z - Math.sin(P.ry) * side * 3);
      fire(tip, 0.8, 0xffaa22, 0.4); if (!u.heli) debris(tip); share(u.heli ? "h" : "w", tip); sfx("tole", tip);
      setWing(ride, side);
    };
    const wingTouches = () => {
      const u = ride.userData, reach = u.heli ? u.reach : 3.4;
      for (const side of [1, -1]) {
        const y = P.y + (u.heli ? u.top : 1.3 + side * Math.sin(roll) * reach);
        const tip = { x: P.x + Math.cos(P.ry) * side * reach, y, z: P.z - Math.sin(P.ry) * side * reach };
        if (blocked(tip) || (!u.heli && y < surface(tip.x, tip.z, P.y) + 0.05 && speed3 > 20)) return side;
      }
      return 0;
    };
    const flyHeli = (dt, ix, iz) => {
      const up = gas || keys.Space, down = braking || keys.ShiftLeft || keys.ShiftRight, hurtRotor = ride.userData.side || 0, floor = Math.max(ground(), SEA), air = P.y > floor + 0.05, clampX = v => Math.max(BOUNDS.x0, Math.min(BOUNDS.x1, v)), clampZ = v => Math.max(BOUNDS.z0, Math.min(BOUNDS.z1, v));
      vy += ((up ? (hurtRotor ? 6 : 12) : down ? -9 : hurtRotor && air ? -1.5 : 0) - vy) * Math.min(1, dt * 2.5);
      speed3 += ((air ? -iz * (hurtRotor ? 20 : 34) : 0) - speed3) * Math.min(1, dt * 1.2);
      if (air) P.ry -= (ix * 1.4 - hurtRotor * 0.7) * dt; // rotor abîmé : l'hélico part en vrille
      roll += ((air ? ix * 0.25 : 0) - roll) * Math.min(1, dt * 3);
      const ox = P.x, oz = P.z;
      P.x = clampX(P.x + Math.sin(P.ry) * speed3 * dt); P.z = clampZ(P.z + Math.cos(P.ry) * speed3 * dt);
      if (blocked({ x: P.x, y: P.y + 0.6, z: P.z })) { if (Math.abs(speed3) > 8) return crash(); P.x = ox; P.z = oz; speed3 = 0; }
      P.y = Math.min(1500, P.y + vy * dt);
      const under = Math.max(ground(), SEA);
      if (under - P.y > 2 && Math.abs(speed3) > 8) return crash(); // flanc de montagne
      if (P.y <= under) { if (air && vy < -7.5) return crash(); P.y = under; vy = Math.max(0, vy); roll = 0; }
      ride.position.set(P.x, P.y, P.z); ride.rotation.set(speed3 / 34 * 0.28, P.ry, roll);
      const side = wingTouches(); if (side) { speed3 *= -0.3; damageCraft(side); }
    };
    const sail = (dt, ix, iz) => {
      const gaz = gas || keys.Space || iz < -0.25, frein = braking || keys.ShiftLeft || keys.ShiftRight || iz > 0.35, top = ride.userData.top;
      speed3 += (gaz ? 11 : frein ? -14 : -Math.sign(speed3) * Math.min(5, Math.abs(speed3) / dt)) * dt;
      speed3 = Math.max(-6, Math.min(top, speed3));
      P.ry -= ix * 1.5 * Math.min(1, Math.abs(speed3) / 6) * Math.sign(speed3) * dt;
      const x = P.x + Math.sin(P.ry) * speed3 * dt, z = P.z + Math.cos(P.ry) * speed3 * dt, av = Math.sign(speed3) * ride.userData.reach;
      if (x < BOUNDS.x0 || x > BOUNDS.x1 || z < BOUNDS.z0 || z > BOUNDS.z1 || map.H(x + Math.sin(P.ry) * av, z + Math.cos(P.ry) * av) > SEA - 0.5 || blocked({ x, y: SEA + 0.6, z })) speed3 *= -0.25;
      else { P.x = x; P.z = z; }
      P.y = SEA; vy = jp = 0; roll += (ix * speed3 / top * 0.35 - roll) * Math.min(1, dt * 4);
      ride.position.set(P.x, SEA + Math.sin(performance.now() / 420) * 0.07, P.z); ride.rotation.set(-Math.max(0, speed3) / top * 0.1, P.ry, roll);
    };
    let vy = 0, flame = 0, avantY = 0, avantT = 0;
    // l'eau amortit : à moins de 180 km/h, avion et hélico s'enfoncent puis remontent sans dégâts
    const plouf = (dt, chute) => {
      const u = ride.userData;
      u.plv += ((SEA - P.y) * 7 - u.plv * 3.5) * dt; P.y = Math.max(map.H(P.x, P.z), SEA - 3, P.y + u.plv * dt);
      speed3 *= Math.exp(-dt * 1.6); roll *= Math.exp(-dt * 4); jp *= Math.exp(-dt * 4); vy = 0;
      const x = P.x + Math.sin(P.ry) * speed3 * dt, z = P.z + Math.cos(P.ry) * speed3 * dt;
      if (map.H(x, z) < SEA - 0.5) { P.x = x; P.z = z; } else speed3 = 0;
      ride.position.set(P.x, P.y, P.z); ride.rotation.set(-jp, P.ry, roll);
      if (Math.abs(SEA - P.y) < 0.12 && Math.abs(u.plv) < 0.6) { P.y = SEA; delete u.plv; }
    };
    const fly = (dt, ix, iz) => {
      if (ride.userData.bateau) return sail(dt, ix, iz);
      const now = performance.now(), v = now - avantT < 200 ? (P.y - avantY) / dt : 0; avantY = P.y; avantT = now;
      if (ride.userData.plv !== undefined) return plouf(dt);
      if (v < -0.8 && Math.abs(speed3) < 30 && P.y - SEA < Math.max(1.2, -v * 0.12) && P.y > SEA - 1 && map.H(P.x, P.z) < SEA - 1) {
        ride.userData.plv = Math.max(-12, v);
        for (let n = 0; n < 10; n++) fire(new THREE.Vector3(P.x + (Math.random() - 0.5) * 6, SEA + Math.random(), P.z + (Math.random() - 0.5) * 6), 0.5 + Math.random(), 0xe8f6ff, 0.6 + Math.random() * 0.5);
        return plouf(dt);
      }
      if (ride.userData.heli) return flyHeli(dt, ix, iz);
      const thrust = gas || keys.Space, brake = braking || keys.ShiftLeft || keys.ShiftRight, fl = surface(P.x, P.z, P.y), air = P.y > fl + 0.05, broken = ride.userData.side || 0;
      speed3 += (thrust ? (broken ? 14 : 22) : brake ? -26 : air ? (speed3 > 45 ? -3 : 0) : -8) * dt;
      if (air) speed3 -= Math.sin(jp) * 14 * dt; // on perd de la vitesse en montant, on en gagne en piquant
      speed3 = Math.max(0, Math.min(broken ? 55 : air && ride.userData.gear !== false ? 60 : 90, speed3));
      // aile cassée : l'avion penche du côté touché et répond moins bien, il faut compenser au manche
      roll += ((air ? ix * (broken ? 0.85 : 1.15) - broken * 0.45 : 0) - roll) * Math.min(1, dt * (broken ? 1.8 : 3.5));
      P.ry -= (air ? Math.sin(roll) * 1.5 : ix * Math.min(1, speed3 / 10)) * dt;
      if (air) { jp += iz * (broken ? 0.7 : 1.2) * dt; if (Math.abs(iz) < 0.15) jp -= jp * dt * 0.6; if (broken) jp -= 0.07 * dt; }
      else jp = speed3 > 28 ? Math.max(0, iz) * 0.45 : 0; // décollage
      if (air && speed3 < 22) { jp -= 0.6 * dt; P.y -= (22 - speed3) * 0.8 * dt; } // décrochage
      jp = Math.max(-1.2, Math.min(1.2, jp));
      P.x = Math.max(BOUNDS.x0, Math.min(BOUNDS.x1, P.x + Math.sin(P.ry) * Math.cos(jp) * speed3 * dt)); P.z = Math.max(BOUNDS.z0, Math.min(BOUNDS.z1, P.z + Math.cos(P.ry) * Math.cos(jp) * speed3 * dt));
      P.y = Math.min(1500, P.y + Math.sin(jp) * speed3 * dt);
      const under = surface(P.x, P.z, P.y), water = floorAt(P.x, P.z, P.y) < SEA;
      const rough = under - P.y > 3 || (air && P.y <= under && (speed3 > 48 || jp < -0.35 || Math.abs(roll) > 0.55 || (!water && ride.userData.gear === false))); // sur l'eau, on amerrit train sorti ou rentré
      if (P.y <= under || (!air && P.y - under < 1.5 && jp <= 0)) { P.y = under; if (air && !rough) { jp = 0; roll = 0; } } // au sol, on suit la pente
      ride.position.set(P.x, P.y, P.z); ride.rotation.set(-jp, P.ry, roll);
      if (rough || (speed3 > 20 && blocked({ x: P.x, y: P.y + 0.5, z: P.z }))) return crash();
      if (air && P.y <= under && !water && !map.onRunway(P.x, P.z) && !(Math.abs(P.x) <= 30 && Math.abs(P.z) <= 30)) damageCraft(1); // posé hors piste
      if (!ride) return; // l’appareil vient de s’écraser
      if (thrust && (flame -= dt) <= 0) { flame = 0.03; fire(new THREE.Vector3(P.x - Math.sin(P.ry) * Math.cos(jp) * 4.6, P.y + 1.3 - Math.sin(jp) * 4.6, P.z - Math.cos(P.ry) * Math.cos(jp) * 4.6), 0.28, 0x66aaff, 0.07); } // postcombustion
      const side = wingTouches(); if (side) damageCraft(side);
    };
    const findLock = () => { // cible la plus proche du nez de l'avion
      const f = new THREE.Vector3(Math.sin(P.ry) * Math.cos(jp), Math.sin(jp), Math.cos(P.ry) * Math.cos(jp)), me = new THREE.Vector3(P.x, P.y + 1, P.z);
      let best = null, score = 0.93;
      const test = pos => { const d = pos.clone().setY(pos.y + 1).sub(me), len = d.length(); if (len < 8 || len > 160) return; const c = d.dot(f) / len; if (c > score) { score = c; best = pos; } };
      npcs.forEach(q => { if (q.fall < 0.3) test(q.root.position); });
      for (const [, q] of remotes) if (q.to && !q.to.d) test(q.root.position);
      return best;
    };
    const missile = () => {
      const now = performance.now(); if (now - missileAt < 500) return; if ((ride.userData.ammo ?? 8) <= 0) { missileAt = now; return sfx("vide"); } ride.userData.ammo = (ride.userData.ammo ?? 8) - 1; missileAt = now; punches++; wing = -wing;
      const f = new THREE.Vector3(Math.sin(P.ry) * Math.cos(jp), Math.sin(jp), Math.cos(P.ry) * Math.cos(jp)), from = new THREE.Vector3(P.x - Math.cos(P.ry) * 2.5 * wing, P.y + 1, P.z + Math.sin(P.ry) * 2.5 * wing).addScaledVector(f, 2);
      let d = 1; while (d < 160 && from.y + f.y * d > relief(from.x + f.x * d, from.z + f.z * d)) d++;
      const to = lock ? lock.clone().setY(lock.y + 1) : from.clone().addScaledVector(f, d);
      // le missile explose sur le premier immeuble qu'il rencontre
      const dir = to.clone().sub(from), len = dir.length(); dir.normalize();
      for (let k = 2; k < len; k += 1) { const q = from.clone().addScaledVector(dir, k); if (blocked(q)) { to.copy(q); break; } }
      share("M", from, to);
      launchMissile(from, to, () => {
        boom(to);
        mark(to); blastCraft(to);
        const hit = p => Math.hypot(p.x - to.x, p.z - to.z) < 6 && Math.abs(p.y + 1 - to.y) < 6;
        const power = p => blast(300, 7, Math.hypot(p.x - to.x, p.z - to.z));
        const civils = []; npcs.forEach((q, k) => { if (q.fall < 0.3 && hit(q.root.position)) civils.push([k, power(q.root.position)]); });
        for (const [id, q] of remotes) if (q.to && hit(q.root.position)) { dealt[id] = (dealt[id] || 0) + power(q.root.position); set(R(`sta3hits/${CODE}/${id}/${uid}`), { s: SESS, n: dealt[id], t: Date.now() }).catch(fail); }
        hurtCivils(civils);
        for (const o of trafic.pietons()) if (hit(o.p)) hurtPed(o.ped, power(o.p));
        for (const o of trafic.vehicules()) if (hit(o.p)) hurtCar(o.auto, power(o.p), vise(o, to));
      });
    };
    const me3 = {};
    const rng = s => () => { s = (s + 0x6D2B79F5) | 0; let v = Math.imul(s ^ (s >>> 15), 1 | s); v = (v + Math.imul(v ^ (v >>> 7), 61 | v)) ^ v; return ((v ^ (v >>> 14)) >>> 0) / 4294967296; };
    const spawn = (i, x, z, type, style) => {
      const file = loaded[i]; if (!file) return;
      const body = THREE.SkeletonUtils.clone(file.scene), root = new THREE.Group(), tilt = new THREE.Group();
      let sk = null;
      body.traverse(o => {
        if (!o.isSkinnedMesh) return;
        sk = sk || o; o.castShadow = true; o.frustumCulled = false;
        if (o.material.map) o.material.map.encoding = THREE.LinearEncoding;
        if (type !== "normal") reshape(o, type);
        if (style && /body/.test(o.material.name)) o.material = recolor(o.material, style);
      });
      if (!cache[i]) { const c = RT.prepare(body, sk, ual.scene, srcMesh); cache[i] = ["Idle_Loop", "Hit_Chest", "Hit_Head", "Walk_Loop", "Punch_Jab", "Sprint_Loop"].map(n => { const clip = ual.animations.find(q => q.name === n); return clip && [n, RT.retarget(c, body, sk, ual.scene, srcMesh, clip, 24)]; }).filter(Boolean); }
      const mx = new THREE.AnimationMixer(body), a = {};
      for (const [n, clip] of cache[i]) a[n] = mx.clipAction(clip);
      for (const n of ["Idle_Loop", "Walk_Loop", "Sprint_Loop"]) if (a[n]) { a[n].play(); a[n].setEffectiveWeight(n === "Idle_Loop" ? 1 : 0); }
      tilt.add(body); root.add(tilt); root.position.set(x, 0, z); scene.add(root);
      npcs.push({ hp: 100, female: i === 1 || i === 3, root, tilt, mx, a, home: [x, z], to: null, st: 0, hits: 0, down: 0, fall: 0, stun: 0, angry: 0, flee: 0, turn: 0, wait: 0, sw: 0, ht: 0, seenSw: 0, seenHt: 0, busy: 0, blow: 0, who: "" });
    };
    // civil n° k : identique pour tout le monde
    const civil = k => {
      if (k < 5) return spawn(k, -4.8 + k * 2.4, 0, ["gros", "poitrine", "normal", "normal", "normal"][k], null);
      const r = rng(k * 7919), pick = l => l[Math.floor(r() * l.length)], i = Math.floor(r() * 5), female = i === 1 || i === 3;
      const type = pick(female ? ["normal", "mince", "rond", "gros", "poitrine", "poitrine+"] : ["normal", "mince", "rond", "gros"]), style = pick(STYLES);
      spawn(i, k < 10 ? -4.8 + (k - 5) * 2.4 : -12 + r() * 24, k < 10 ? -2.5 : 10 + r() * 10, type, style);
    };
    let count = 10, rage = false;
    const build = k => { const before = npcs.length; civil(k); const q = npcs[before], r = rng(k * 104729 + 7); if (q) q.gun = r() < 0.1 ? 1 + Math.floor(r() * 6) : 0; };
    for (let k = 0; k < count; k++) build(k);
    const grow = n => { for (let k = count; k < Math.min(25, n); k++) build(k); count = Math.max(count, Math.min(25, n)); };
    // voitures et piétons des villes : les piétons réutilisent les personnages, sans entrer dans la liste des civils frappables
    trafic = await creerTrafic({ THREE, scene, map, get, floorAt, effet: (...a) => fire(...a), exploser: at => boom(at), pieton: k => {
      const avant = npcs.length; spawn(k % 5, 0, 0, "normal", STYLES[k % STYLES.length]);
      return npcs.length > avant ? npcs.pop() : null;
    } });
    if (stop) return;
    let punchT = 0, punchN = "Punch_Jab", struck = true;
    const punch = () => {
      if (histoire.cine) return;
      if (ride) return ride.userData.bateau || ride.userData.liner ? undefined : missile(); // pas de missiles sur un avion de ligne
      if (climb || roule || punchT > 0 || ko > 0 || trafic.voiture) return;
      if (!useAmmo()) return;
      if (wi) { punches++; punchT = ARMS[wi][4]; struck = true; me3.k = 1; strike(); return; }
      punches++; punchN = punches % 2 ? "Punch_Jab" : "Punch_Cross"; struck = false;
      const act = acts[punchN]; punchT = act ? Math.min(0.7, act.getClip().duration / 1.3) : 0.4;
      if (act) { act.reset().setLoop(THREE.LoopOnce); act.clampWhenFinished = true; act.timeScale = 1.3; act.play(); }
    };
    const facing = (x, z) => { const dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz); return d < 1.4 && (dx * Math.sin(P.ry) + dz * Math.cos(P.ry)) / (d || 1) >= 0.5; };
    const hitCivil = (q, by, from, amount = 0) => {
      const r = q.root.position, dx = r.x - from.x, dz = r.z - from.z, d = Math.hypot(dx, dz) || 1;
      if (q.down > 0) return;
      r.x += dx / d * 0.25; r.z += dz / d * 0.25; q.root.rotation.y = Math.atan2(-dx, -dz);
      q.ht++; q.stun = 0.45; q.busy = 0;
      if (q.angry <= 0 && Math.random() < (q.gun ? 1 : q.female ? 0.04 : 0.85)) { q.angry = 10; q.wait = 0.6; } else if (q.angry > 0) q.angry = 10;
      q.who = by; q.flee = q.female && !q.gun && q.angry <= 0 ? 8 : 0;
      if ((q.hp -= amount) <= 0) { q.down = 5; q.hp = 100; }
    };
    const hurtCivils = list => { // liste de [n° du civil, dégâts]
      if (!list.length) return;
      if (isHost()) list.forEach(([k, n]) => hitCivil(npcs[k], uid, P, n));
      else set(R(`${WORLD}/hit/${uid}`), { l: list.map(c => c.join(":")).join(), p: 1, x: P.x, z: P.z, t: Date.now() }).catch(fail);
    };
    const heure = () => (Date.now() + skew) / 1000;
    const hurtPed = (k, n) => { trafic.toucher(k, n, heure()); share("p", new THREE.Vector3(k, n, 0)); }; // envoyé aussi aux autres joueurs
    const hurtCar = (k, n, cote = 0) => { trafic.abimer(k, n, cote); share("v", new THREE.Vector3(k, n, cote)); };
    // côté d'une voiture tourné vers un tir ou une explosion
    const vise = (o, d) => 10 + Math.atan2(Math.sin(Math.atan2(d.x - o.p.x, d.z - o.p.z) - o.ry), Math.cos(Math.atan2(d.x - o.p.x, d.z - o.p.z) - o.ry));
    const strike = () => {
      const w = wi, [, , , range] = ARMS[w], gun = isGun(wi), sight = aiming && gun;
      const from = sight ? cam.position.clone() : new THREE.Vector3(P.x, P.y + 1.35, P.z);
      const f = sight ? cam.getWorldDirection(new THREE.Vector3()) : new THREE.Vector3(Math.sin(P.ry), 0, Math.cos(P.ry));
      const targets = [];
      npcs.forEach((q, k) => { if (q.fall < 0.3) targets.push({ k, p: q.root.position }); });
      for (const [id, q] of remotes) if (q.to && !q.to.d) targets.push({ id, p: q.root.position });
      targets.push(...trafic.pietons(), ...trafic.vehicules());
      const flat = f.x * f.x + f.z * f.z || 1;
      const along = o => ((o.p.x - from.x) * f.x + (o.p.z - from.z) * f.z) / flat;
      const side = o => Math.abs((o.p.x - from.x) * f.z - (o.p.z - from.z) * f.x) / Math.sqrt(flat);
      const tall = o => { if (!sight) return Math.abs(o.p.y - P.y) < (gun ? 2 : 1); const y = from.y + f.y * along(o); return y > o.p.y && y < o.p.y + 1.85; };
      const skip = sight ? Math.hypot(P.x - from.x, P.z - from.z) : 0;
      let reach = range;
      if (gun) for (let d = 0.5 + skip; d < range; d += 0.25) { const p = from.clone().addScaledVector(f, d); if (blocked(p)) { reach = d; break; } }
      let list = targets.filter(o => tall(o) && along(o) > skip && along(o) <= reach && side(o) < (sight ? 0.4 : gun ? 0.8 : 0.9)).sort((x, y) => along(x) - along(y));
      const muzzle = me3.gunMesh ? me3.gunMesh.position.clone().addScaledVector(f, 0.3) : from;
      let end = from.clone().addScaledVector(f, list[0] ? along(list[0]) : reach);
      if (gun && wi !== 5) { // une balle peut toucher un avion ou un hélico
        let best = null, near = list[0] ? along(list[0]) : reach;
        jets.forEach((c, k) => { if (!c.visible) return; const to = c.position.clone().setY(c.position.y + 1.3).sub(from), t = to.dot(f); if (t > 0 && t < near && to.addScaledVector(f, -t).length() < (c.userData.heli ? 2.5 : 3)) { near = t; best = k; } });
        if (best !== null) { end = from.clone().addScaledVector(f, near); list = []; hitCraft(best, ARMS[wi][1] / 2); fire(end, 0.25, 0xffcc55, 0.12); }
      }
      if (wi === 5) { me3.reload = performance.now() + 2400; list = targets.filter(o => Math.hypot(o.p.x - end.x, o.p.z - end.z) < 4); }
      else if (gun) { list = list.slice(0, 1); tracer(muzzle, end, w); share("t", muzzle, end); }
      else if (!gun) sfx(w === 6 ? "katana" : "souffle", from);
      const amount = o => {
        if (w === 5) return blast(ARMS[5][1], 6, Math.hypot(o.p.x - end.x, o.p.z - end.z));
        // en visant, la zone dépend de l'endroit touché ; sans viser, elle est tirée au sort
        return damageFor(w, sight ? zoneAt(from.y + f.y * along(o) - o.p.y, side(o)) : randomZone());
      };
      const hits = list.map(o => ({ id: o.id, k: o.k, ped: o.ped, auto: o.auto, n: amount(o), cote: o.auto !== undefined ? vise(o, w === 5 ? end : from) : 0 })); // calculé au moment du tir
      const apply = () => {
        if (hits.length && w !== 5) { sfx(gun ? "touche" : "impact", end); if (w === 6) sfx("impact", end); }
        for (const o of hits) if (o.id) { dealt[o.id] = (dealt[o.id] || 0) + o.n; set(R(`sta3hits/${CODE}/${o.id}/${uid}`), { s: SESS, n: dealt[o.id], t: Date.now() }).catch(fail); }
        hits.forEach(o => { if (o.ped !== undefined) hurtPed(o.ped, o.n); if (o.auto !== undefined) hurtCar(o.auto, o.n, o.cote); });
        hurtCivils(hits.filter(o => o.k !== undefined).map(o => [o.k, o.n]));
      };
      if (wi === 5) { share("m", muzzle, end); launch(muzzle, end, () => { boom(end); police.rechercher(2); mark(end); apply(); blastCraft(end); }); } else apply();
    };
    const think = (q, dt) => { // hôte uniquement
      const r = q.root.position, all = players().filter(p => !p.dead);
      q.stun = Math.max(0, q.stun - dt); q.wait = Math.max(0, q.wait - dt); q.angry = Math.max(0, q.angry - dt);
      if (q.down > 0 && (q.down -= dt) <= 0) { r.set(q.home[0], 0, q.home[1]); q.root.rotation.y = 0; q.down = q.angry = q.flee = q.stun = q.busy = 0; q.hp = 100; q.who = ""; q.st = 0; return; }
      let p = all.find(o => o.id === q.who);
      if (rage || (q.angry > 0 && !p)) p = all.sort((a, b) => Math.hypot(a.x - r.x, a.z - r.z) - Math.hypot(b.x - r.x, b.z - r.z))[0];
      q.st = 0; if (q.down > 0 || q.stun > 0) return;
      q.busy = Math.max(0, q.busy - dt);
      if (!p) return;
      const dx = p.x - r.x, dz = p.z - r.z, d = Math.hypot(dx, dz);
      if (!rage && q.flee > 0) {
        q.flee -= dt;
        const dir = Math.atan2(-dx, -dz) + q.turn, ox = r.x, oz = r.z;
        r.x += Math.sin(dir) * 4.5 * dt; r.z += Math.cos(dir) * 4.5 * dt; unclip(r, r.y);
        if (Math.hypot(r.x - ox, r.z - oz) < 2.7 * dt) q.turn += Math.PI / 3;
        q.root.rotation.y = Math.atan2(r.x - ox, r.z - oz); q.st = 2; return;
      }
      q.turn = 0;
      if (!rage && (q.angry <= 0 || d > 12)) return;
      q.who = p.id; q.root.rotation.y = Math.atan2(dx, dz);
      const near = q.gun && q.gun < 6 ? 8 : 1.05;
      if (d > near && q.busy <= 0) { const v = d > 4 ? 4.2 : 2; r.x += dx / d * v * dt; r.z += dz / d * v * dt; unclip(r, r.y); q.st = v > 3 ? 2 : 1; }
      else if (d <= near + 0.1 && q.wait <= 0 && Math.abs(p.y - r.y) < 2) { q.sw++; q.busy = 0.6; q.wait = q.gun ? [0, 1.2, 2, 0.7, 0.7, 4, 1.2][q.gun] : 1.3; }
      for (const o of npcs) { // ils ne s'empilent pas
        const ex = r.x - o.root.position.x, ez = r.z - o.root.position.z, e = Math.hypot(ex, ez);
        if (o !== q && o.down <= 0 && e && e < 0.55) { r.x += ex / e * (0.55 - e) * 0.5; r.z += ez / e * (0.55 - e) * 0.5; }
      }
    };
    const play = (q, n) => { const a = q.a[n]; if (a) { a.reset().setLoop(THREE.LoopOnce); a.setEffectiveWeight(8); a.play(); } };
    let sentW = 0;
    const updateNpcs = (dt, now) => {
      const host = isHost(), r2 = v => Math.round(v * 100) / 100;
      npcs.forEach(q => {
        const r = q.root.position;
        if (host) { think(q, dt); r.y = floorAt(r.x, r.z, r.y + 0.5); }
        else if (q.to) {
          const [x, z, ry, st, down, sw, ht, who, mad] = q.to, k = Math.min(1, dt * 10);
          if (Math.hypot(x - r.x, z - r.z) > 2) r.set(x, 0, z); r.x += (x - r.x) * k; r.z += (z - r.z) * k; r.y = floorAt(r.x, r.z, r.y + 0.5); q.root.rotation.y = ry; q.st = st; q.down = down; q.sw = sw; q.ht = ht; q.who = who; q.angry = mad;
        }
        if (q.ht !== q.seenHt) { q.seenHt = q.ht; play(q, q.ht % 2 ? "Hit_Chest" : "Hit_Head"); }
        const gunner = q.gun && q.gun < 6;
        if (q.sw !== q.seenSw) {
          q.seenSw = q.sw; if (!gunner) { play(q, "Punch_Jab"); sfx(q.gun === 6 ? "katana" : "souffle", r); } if (q.who === uid) q.blow = 0.3;
          const p = players().find(o => o.id === q.who);
          q.k = q.gun ? 1 : 0;
          if (gunner && p) { const from = new THREE.Vector3(r.x, r.y + 1.35, r.z), to = new THREE.Vector3(p.x, p.y + 1.1, p.z); tracer(from, to, q.gun); if (q.gun === 5) { q.reload = performance.now() + 2400; launch(from, to, () => boom(to)); } }
        }
        if (q.blow > 0 && (q.blow -= dt) <= 0 && ko <= 0 && !climb && Math.abs(P.y - r.y) < 1 && Math.hypot(P.x - r.x, P.z - r.z) < (gunner ? 10 : q.gun === 6 ? 2 : 1.5)) damage(damageFor(q.gun || 0, randomZone()));
        q.fall = q.down > 0 ? q.fall + (1 - q.fall) * Math.min(1, dt * 7) : 0;
        q.tilt.rotation.x = -q.fall * Math.PI / 2; q.tilt.position.y = q.fall * 0.14;
        ["Idle_Loop", "Walk_Loop", "Sprint_Loop"].forEach((n, k) => { if (q.a[n]) q.a[n].setEffectiveWeight(q.st === k ? 1 : 0); });
        q.mx.update(dt);
        hold(q, q.tilt, q.gun || 0, q.root.rotation.y, (rage || q.angry > 0) && q.down <= 0);
      });
      if (host && now - sentW > 120) {
        sentW = now;
        set(R(`${WORLD}/s`), JSON.stringify(npcs.map(q => [r2(q.root.position.x), r2(q.root.position.z), r2(q.root.rotation.y), q.st, r2(q.down), q.sw, q.ht, q.who, rage || q.angry > 0 ? 1 : 0]))).catch(fail);
      }
    };
    // sort un personnage des blocs, même si son centre est déjà à l'intérieur
    const unclip = (o, y) => {
      for (let pass = 0; pass < 3; pass++) for (const b of map.around(o.x, o.z, y)) {
        if (b.h <= y + 0.3 || !map.inside(b, o.x, o.z, 0.42)) continue;
        let [u, v] = map.local(b, o.x, o.z);
        const l = u + b.hw + 0.42, r = b.hw + 0.42 - u, t = v + b.hd + 0.42, d = b.hd + 0.42 - v, m = Math.min(l, r, t, d);
        if (m <= 0.001) continue;
        if (m === l) u -= l; else if (m === r) u += r; else if (m === t) v -= t; else v += d;
        [o.x, o.z] = map.world(b, u, v);
      }
    };
    let shield = 0, hp = 100, hurt = 0, ko = 0, fall = 0, regen = 0;
    const damage = n => {
      if (ko > 0 || shield > 0) return;
      hp = Math.max(0, hp - n); hurt = 0.35; regen = 5; sfx(hp ? "mal" : "mort", hp ? P : null);
      const act = acts.Hit_Chest; if (act) { act.reset().setLoop(THREE.LoopOnce); act.play(); }
      if (!hp) { ko = 4; punchT = 0; }
    };
    const el = (css, text) => { const d = document.createElement("div"); d.style.cssText = "position:absolute;" + css; if (text) d.textContent = text; box.appendChild(d); return d; };
    const flash = el("inset:0;pointer-events:none;box-shadow:inset 0 0 90px 30px #c00;opacity:0");
    const bar = el("right:88px;top:calc(22px + env(safe-area-inset-top));width:150px;height:12px;background:#000a;border:2px solid #000"), life = el(""); bar.appendChild(life); life.style.cssText = "height:100%;background:#5cb85c";
    const wasted = el("left:0;right:0;top:38%;text-align:center;pointer-events:none;font:900 64px Impact,sans-serif;letter-spacing:4px;color:#c8202a;text-shadow:0 0 6px #000;display:none", "WASTED");
    // panneau admin et AK-47 OG : réservés aux owners
    const adminB = el("right:12px;top:calc(84px + env(safe-area-inset-top));padding:8px 12px;border-radius:8px;background:#000a;color:#fff;font:700 13px sans-serif", "ADMIN");
    const panel = el("right:12px;top:calc(124px + env(safe-area-inset-top));padding:10px;border-radius:10px;background:#000d;display:none;max-height:calc(100% - 140px);overflow-y:auto;z-index:6"), rageB = document.createElement("button");
    rageB.style.cssText = "padding:10px;border:0;border-radius:8px;background:#c8202a;color:#fff;font:700 14px sans-serif"; panel.appendChild(rageB);
    const label = () => { rageB.textContent = rage ? "Calmer les civils" : "Tous les civils nous attaquent"; };
    let timeMode = "auto", skew = 0;
    const timeBtns = [["day", "Jour"], ["night", "Nuit"], ["auto", "Auto"]].map(([mode, text]) => {
      const b = document.createElement("button"); b.textContent = text; b.style.cssText = "padding:9px 12px;margin:8px 4px 0 0;border:1px solid #fff6;border-radius:6px;background:#333;color:#fff;font-weight:700";
      panel.appendChild(b); on(b, "pointerdown", () => set(R(`${WORLD}/time`), mode).catch(fail)); return [mode, b];
    });
    const showTime = () => timeBtns.forEach(([mode, b]) => { b.style.background = mode === timeMode ? "#c8202a" : "#333"; });
    showTime();
    if (!net.owner) adminB.style.display = "none";
    label(); on(adminB, "pointerdown", () => { panel.style.display = panel.style.display === "none" ? "block" : "none"; });
    // ---------- multijoueur : chemins Firebase propres à STA III (sta3players, sta3hits) ----------
    const { get: dbGet, R, set, remove, onValue, onDisconnect, uid, name } = net, CODE = "MAIN", SESS = Math.floor(Math.random() * 1e9);
    const mine = `sta3players/${CODE}/${uid}`, remotes = new Map(), dealt = {}, seen = {};
    const fail = e => { console.warn("[STA III] réseau", e); msg.textContent = "Multijoueur refusé par Firebase"; msg.style.display = ""; };
    onDisconnect(R(mine)).remove(); onDisconnect(R(`sta3hits/${CODE}/${uid}`)).remove();
    const drop = id => { trafic?.distante(id, null); const q = remotes.get(id); if (q) { scene.remove(q.root); if (q.jet) scene.remove(q.jet); if (q.heli) scene.remove(q.heli); if (q.gunMesh) scene.remove(q.gunMesh); if (q.spare) scene.remove(q.spare); remotes.delete(id); } };
    const newRemote = label => {
      const body = THREE.SkeletonUtils.clone(man.scene), root = new THREE.Group(), tilt = new THREE.Group(), mx = new THREE.AnimationMixer(body), a = {};
      body.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = true; } });
      for (const n in acts) { a[n] = mx.clipAction(acts[n].getClip()); a[n].play(); a[n].setEffectiveWeight(n === "Idle_Loop" ? 1 : 0); }
      const cv = document.createElement("canvas"); cv.width = 256; cv.height = 64;
      const cx = cv.getContext("2d"); cx.font = "bold 36px sans-serif"; cx.textAlign = "center"; cx.lineWidth = 6; cx.strokeText(label, 128, 44); cx.fillStyle = "#fff"; cx.fillText(label, 128, 44);
      const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true })); tag.position.y = 2.1; tag.scale.set(1.6, 0.4, 1);
      tilt.add(body); root.add(tilt, tag); scene.add(root);
      return { root, tilt, mx, a, to: null, punch: null, swing: 0, fall: 0, at: performance.now() };
    };
    const offP = onValue(R(`sta3players/${CODE}`), snap => {
      const all = snap.val() || {};
      for (const id of remotes.keys()) if (!all[id]) drop(id);
      for (const id in all) {
        const d = all[id]; if (id === uid) continue;
        let q = remotes.get(id);
        if (!q) { q = newRemote(String(d.n || "owner")); q.love = String(d.n || "").trim().toLowerCase() === "lele"; remotes.set(id, q); q.root.position.set(d.x, d.y || 0, d.z); }
        if (q.to && q.to.t !== d.t) q.at = performance.now();
        const shots = Math.floor((d.vc % 1e7) / 10), held = d.vc % 10 === 8 ? 7 : d.vc % 10;
        if (q.punch !== null && shots !== q.punch) { q.swing = 0.45; q.k = 1; if (held === 5) q.reload = performance.now() + 2400; if (held === 0 || held === 6) sfx(held ? "katana" : "souffle", q.root.position); }
        q.punch = shots; q.to = d;
      }
    }, fail);
    let first = true, punches = 0, sent = 0;
    const offH = onValue(R(`sta3hits/${CODE}/${uid}`), snap => {
      const all = snap.val() || {};
      for (const from in all) {
        const h = all[from], old = seen[from];
        const dmg = old && old.s === h.s ? h.n - old.n : first ? 0 : h.n;
        seen[from] = { s: h.s, n: h.n };
        if (dmg > 0) damage(dmg);
      }
      first = false;
    }, fail);
    let lastState = "", lastBeat = 0;
    const send = (now, speed) => {
      if (now - sent < 100) return; sent = now;
      const n2 = v => Math.round(v * 100) / 100; // vc = compteur de coups
      const state = [P.x, P.y, P.z, P.ry, speed, punches, wi, ride ? 1 : 0, ko > 0, chute, trafic.voiture?.cle ?? -1].map(v => Number(v).toFixed(2)).join();
      if (state === lastState && now - lastBeat < 2000) return; lastState = state; lastBeat = now;
      set(R(mine), { n: name, x: n2(P.x), y: n2(P.y), z: n2(P.z), ry: n2(trafic.voiture ? trafic.voiture.m.rotation.y : P.ry), s: n2(speed), vc: punches * 10 + (ride ? (ride.userData.heli ? 9 : 7) : wi === 7 ? 8 : wi) + (trafic.voiture?.tg != null ? (Math.round(trafic.voiture.tg * 180 / Math.PI) % 360 + 360) % 360 * 1e7 : 0), d: ko > 0 ? 1 : 0, ...(trafic.voiture ? { p: 2 + trafic.voiture.cle } : chute && { p: 1 }), t: Date.now() }).catch(fail);
    };
    const updateRemotes = (dt, now) => {
      for (const [id, q] of remotes) {
        const d = q.to; if (!d) continue;
        if (now - q.at > 8000) { drop(id); continue; }
        const k = Math.min(1, dt * 12), p = q.root.position;
        p.x += (d.x - p.x) * k; p.y += ((d.y || 0) - p.y) * k; p.z += (d.z - p.z) * k;
        q.root.rotation.y += Math.atan2(Math.sin(d.ry - q.root.rotation.y), Math.cos(d.ry - q.root.rotation.y)) * k;
        q.swing = Math.max(0, q.swing - dt); q.fall += ((d.d ? 1 : 0) - q.fall) * Math.min(1, dt * 5);
        q.tilt.rotation.x = -q.fall * Math.PI / 2; q.tilt.position.y = q.fall * 0.14;
        const move = d.y - floorAt(d.x, d.z, d.y + 0.5) > 0.4 ? "Jump_Loop" : d.s > 4 ? "Sprint_Loop" : d.s > 0.2 ? "Walk_Loop" : "Idle_Loop";
        const punchName = Math.floor((d.vc % 1e7) / 10) % 2 ? "Punch_Jab" : "Punch_Cross";
        if (q.swing > 0.4 && q.a[punchName]) { q.a[punchName].reset().setLoop(THREE.LoopOnce); q.a[punchName].play(); }
        for (const n in q.a) q.a[n].setEffectiveWeight(n.startsWith("Punch") ? (q.swing > 0 && n === punchName ? 8 : 0) : n === move ? 1 : 0);
        q.mx.update(dt); const flying = d.vc % 10 === 7, inHeli = d.vc % 10 === 9;
        q.tilt.visible = !flying && !inHeli && !(d.p >= 2);
        trafic.distante(id, d.p >= 2 ? d.p - 2 : null, p, q.root.rotation.y, Math.floor(d.vc / 1e7) * Math.PI / 180);
        if (d.p === 1 && !q.chute) q.root.add(q.chute = canopy()); if (q.chute) q.chute.visible = d.p === 1;
        hold(q, q.tilt, flying || inHeli ? 0 : d.vc % 10 === 8 ? 7 : d.vc % 10, q.root.rotation.y, !d.d);
      }
    };
    const WORLD = `sta3world/${CODE}`;
    const isHost = () => [...remotes.keys()].every(id => uid < id);
    const players = () => [{ id: uid, x: P.x, y: P.y, z: P.z, dead: ko > 0 }, ...[...remotes].filter(([, q]) => q.to).map(([id, q]) => ({ id, x: q.to.x, y: q.to.y, z: q.to.z, dead: !!q.to.d }))];
    let save = null;
    try { const v = JSON.parse(localStorage.getItem(REPRISE)); if (v && v.uid === uid && Date.now() - v.t < 600000) save = v; } catch {}
    const read = async path => (await dbGet(R(path)).catch(() => null))?.val();
    const here = await read(`sta3players/${CODE}`);
    const alone = !Object.keys(here || {}).some(id => id !== uid);
    let world = save && save.world;
    if (!alone) { // d'autres joueurs sont là : leur monde fait foi
      const [n, st, mad] = await Promise.all([read(`${WORLD}/n`), read(`${WORLD}/s`), read(`${WORLD}/rage`)]);
      if (st) world = { n: n || 10, rage: !!mad, npcs: JSON.parse(st) };
    } else Promise.all(["n", "s", "rage", "veh", "fx", "hit", "time", "race", "dmg", "vhit", "meteo", "police"].map(c => remove(R(`${WORLD}/${c}`)).catch(() => {}))); // personne : monde neuf (ou restauré)
    if (stop) return;
    if (world) {
      grow(world.n); rage = world.rage; label();
      world.npcs.forEach(([x, z, ry, st, down, sw, ht, who, mad, life], k) => {
        const q = npcs[k]; if (!q) return;
        q.root.position.set(x, 0, z); q.root.rotation.y = ry; q.st = st; q.down = down; q.sw = q.seenSw = sw; q.ht = q.seenHt = ht; q.who = who; q.angry = mad ? 10 : 0; q.hp = life ?? 100; q.fall = down > 0 ? 1 : 0;
      });
      if (alone) { set(R(`${WORLD}/n`), count).catch(fail); set(R(`${WORLD}/rage`), rage).catch(fail); }
    }
    const fxSeen = {}; let firstFx = true;
    const hitSeen = {}; let firstHit = true;
    const offs = [
      onValue(R(`${WORLD}/s`), s => { if (!isHost() && s.val()) JSON.parse(s.val()).forEach((v, k) => { if (npcs[k]) npcs[k].to = v; }); }, fail),
      onValue(R(`${WORLD}/n`), s => grow(s.val() || 10), fail),
      onValue(R(`${WORLD}/veh`), s => applyVeh(s.val()), fail),
      onValue(R(`${WORLD}/fx`), s => {
        for (const [id, v] of Object.entries(s.val() || {})) {
          if (id === uid) continue;
          const list = JSON.parse(v.l), old = fxSeen[id], last = old && old.s === v.s ? old.n : 0;
          fxSeen[id] = { s: v.s, n: list.length ? list[list.length - 1][0] : last };
          if (firstFx) continue;
          for (const [n, type, a, b] of list) {
            if (n <= last) continue;
            const from = new THREE.Vector3(...a), to = b ? new THREE.Vector3(...b) : null;
            if (type === "t") { const h = remotes.get(id)?.to?.vc % 10; tracer(from, to, h === 8 ? 7 : h); }
            else if (type === "k") sfx("klaxon", from);
            else if (type === "m") launch(from, to, () => boom(to));
            else if (type === "M") launchMissile(from, to, () => boom(to));
            else if (type === "c") { boom(from); for (let k = 0; k < 4; k++) fire(from.clone().add(new THREE.Vector3((Math.random() - 0.5) * 4, Math.random() * 2, (Math.random() - 0.5) * 4)), 1.2, 0x333333, 3); }
            else if (type === "r") sfx("charger", from);
            else if (type === "v") trafic?.abimer(a[0], a[1], a[2]);
            else if (type === "p") trafic?.toucher(a[0], a[1], (Date.now() + skew) / 1000);
            else { fire(from, 0.8, 0xffaa22, 0.4); if (type === "w") debris(from); }
          }
        }
        firstFx = false;
      }, fail),
      onValue(R(`${WORLD}/rage`), s => { rage = !!s.val(); label(); }, fail),
      onValue(R(`${WORLD}/hit`), s => {
        for (const [id, h] of Object.entries(s.val() || {})) {
          if (h.t === hitSeen[id]) continue; hitSeen[id] = h.t;
          if (!firstHit && isHost() && id !== uid) String(h.l).split(",").forEach(c => { const [k, n] = c.split(":"); if (npcs[k]) hitCivil(npcs[k], id, h, +n || 0); });
        }
        firstHit = false;
      }, fail)
    ];
    on(rageB, "pointerdown", () => set(R(`${WORLD}/rage`), !rage).catch(fail));
    leave = () => { if (ride) { const k = jets.indexOf(ride); ride.userData.driver = null; ride.userData.thrust = 0; ride.position.y = floorAt(ride.position.x, ride.position.z) < SEA ? SEA : 0; ride.rotation.x = ride.rotation.z = 0; ride = null; pubVeh(k); } offs.forEach(f => f()); offP(); offH(); for (const path of [mine, `sta3hits/${CODE}/${uid}`]) remove(R(path)).catch(() => {}); };
    const keys = {}, P = { x: 0, z: 4, y: 0, vy: 0, ry: Math.PI };
    let climb = null, yaw = 0, pitch = 0.35, jx = 0, jy = 0, jid = null, cid = null, lx = 0, ly = 0, orbX = 0, orbY = 0, tape = 0; // orbX, orbY : caméra tournée en véhicule
    const orbite = (a, recul, hauteur, nez) => { // tourne librement autour du véhicule
      const r = Math.hypot(recul, hauteur), e = Math.max(-1.5, Math.min(1.5, Math.atan2(hauteur, recul) - nez + orbY)), x = P.x - Math.sin(a) * Math.cos(e) * r, z = P.z - Math.cos(a) * Math.cos(e) * r;
      cam.position.set(x, Math.max(floorAt(x, z, P.y + 1.2 + Math.sin(e) * r) + 0.8, P.y + 1.2 + Math.sin(e) * r), z); cam.lookAt(P.x, P.y + 1.2, P.z);
    };
    const borne = v => Math.max(-1.5, Math.min(1.5, v)); // juste avant la verticale, pour ne pas retourner l’image
    const regarder = (x, y, k = REG.tactile / 100) => { x *= k; y *= REG.inverserY ? -k : k; if (ride || trafic.voiture) { orbX -= x; orbY = borne(orbY + y); } else { yaw -= x; pitch = borne(pitch + y); } };
    const ground = () => map.around(P.x, P.z, P.y).reduce((t, b) => b.h <= P.y + 0.3 && map.inside(b, P.x, P.z) ? Math.max(t, b.h) : t, floorAt(P.x, P.z, P.y));
    let plongeur = false;
    const plongeB = el("left:50%;transform:translateX(-50%);bottom:calc(90px + env(safe-area-inset-bottom));padding:10px 16px;border-radius:10px;background:#0a3a5ccc;color:#fff;font:700 13px sans-serif;display:none;touch-action:none", "PLONGER (C)");
    on(plongeB, "pointerdown", () => { plongeur = true; }); for (const e of ["pointerup", "pointercancel"]) on(window, e, () => { plongeur = false; });
    const voile = el("inset:0;background:#06405e88;pointer-events:none;display:none;z-index:1");
    const jump = () => { if (!ride && !trafic.voiture && !climb && !roule && ko <= 0 && P.y <= ground() + 0.02) { P.vy = 6.9; sfx("saut", P); } };
    on(window, "keydown", e => { if (e.ctrlKey || e.metaKey || /^F\d+$/.test(e.code)) return; e.stopPropagation(); e.preventDefault(); keys[e.code] = true; if (e.code === "Space" && !e.repeat) jump(); if (e.code === "KeyF" && !e.repeat) punch(); }, true);
    on(window, "keyup", e => { keys[e.code] = false; }, true);
    const maintien = (bouton, etat) => { // vrai tant que le doigt posé sur CE bouton n'est pas levé
      const doigts = new Set(), fin = e => { if (doigts.delete(e.pointerId) && !doigts.size) etat(false); };
      on(bouton, "pointerdown", e => { e.preventDefault(); doigts.add(e.pointerId); etat(true); });
      on(window, "pointerup", fin); on(window, "pointercancel", fin); on(window, "blur", () => { doigts.clear(); etat(false); });
    };
    on(jumpB, "pointerdown", jump); on(punchB, "pointerdown", punch); maintien(punchB, v => { firing = v; });
    const armB = el("right:180px;bottom:52px;padding:10px 14px;border-radius:20px;background:#000a;color:#fff;font:700 14px sans-serif");
    const cross = el("left:50%;top:50%;width:22px;height:22px;margin:-11px;border:2px solid #fff;border-radius:50%;box-shadow:0 0 3px #000;pointer-events:none;display:none", "");
    const aimB = el("right:180px;bottom:100px;padding:10px 14px;border-radius:20px;background:#000a;color:#fff;font:700 14px sans-serif", "Viser");
    const setAim = v => { aiming = v; aimB.style.background = v ? "#c8202a" : "#000a"; };
    const jetB = el("right:150px;bottom:200px;width:140px;text-align:center;padding:10px;border-radius:20px;background:#c8202a;color:#fff;font:700 14px sans-serif;display:none");
    on(jetB, "pointerdown", board); on(window, "keydown", e => { if (e.code === "KeyE" && !e.repeat) board(); }, true);
    maintien(jumpB, v => { gas = v; });
    on(aimB, "pointerdown", () => setAim(!aiming && !ride));
    on(window, "keydown", e => { if (e.code === "KeyV" && !e.repeat) setAim(!aiming && !ride); }, true);
    const brakeB = el("right:100px;bottom:120px;width:64px;height:64px;line-height:64px;text-align:center;border-radius:50%;background:#0007;color:#fff;font:700 13px sans-serif;display:none", "FREIN");
    const hud = el("left:12px;top:calc(70px + env(safe-area-inset-top));color:#fff;font:700 15px sans-serif;text-shadow:0 1px 3px #000;display:none");
    // ---------- cascades : sauts et dérapages ----------
    const score = el("left:0;right:0;top:calc(108px + env(safe-area-inset-top));text-align:center;pointer-events:none;color:#ffd21f;font:900 22px sans-serif;text-shadow:0 1px 4px #000;display:none");
    let fig = { pts: 0, n: 0, air: 0, haut: 0, vrille: 0, derive: false, pause: 0 }, annonce = 0;
    const zero = () => { fig = { pts: 0, n: 0, air: 0, haut: 0, vrille: 0, derive: false, pause: 0 }; };
    const dire = (texte, duree) => { score.textContent = texte; score.style.display = "block"; annonce = duree; };
    const cascades = (dt, auto) => {
      if (annonce > 0 && (annonce -= dt) <= 0) score.style.display = "none";
      if (!auto) return zero();
      if (auto.coup || auto.impact > 12) { // choc : la série est perdue
        if (fig.pts) dire("Raté !", 1.5);
        return zero();
      }
      if (auto.enAir) { fig.air += dt; fig.haut = Math.max(fig.haut, auto.vol || 0); fig.vrille = auto.vrille || 0; }
      else {
        if (fig.air > 0.5) { const tours = Math.floor((fig.vrille + 0.6) / (Math.PI * 2)); fig.pts += fig.air * 100 + fig.haut * 50 + tours * 400; fig.n += 1 + tours; fig.pause = 1.5; }
        fig.vrille = 0; auto.vrille = 0;
        fig.air = fig.haut = 0;
      }
      if (auto.derive) { if (!fig.derive) fig.n++; fig.pts += Math.abs(auto.v) * dt * 5; fig.pause = 1.5; }
      fig.derive = auto.derive;
      if (!fig.pts) return;
      const fois = Math.min(5, fig.n), total = Math.round(fig.pts * fois);
      if (!auto.enAir && !auto.derive && (fig.pause -= dt) <= 0) {
        if (total >= 50) dire(plus.cascade(total) ? `Record ! ${total} points` : `+ ${total} points`, 2.5);
        return zero();
      }
      dire(`${Math.round(fig.pts)}${fois > 1 ? ` × ${fois}` : ""}`, 0.3);
    };
    maintien(brakeB, v => { braking = v; });
    let flying = false;
    const flightUi = () => { // en avion : seule arme, le missile
      if (!!ride === flying) return;
      flying = !!ride; orbX = orbY = 0; brakeB.textContent = ride?.userData.heli ? "DESC." : "FREIN";
      brakeB.style.display = hud.style.display = flying ? "block" : "none"; aimB.style.display = flying ? "none" : "";
      if (flying) { setAim(false); armB.textContent = "Missile"; punchB.textContent = "FEU"; camRy = P.ry; camP = jp; }
      else { braking = false; lock = null; roll = 0; cross.style.left = cross.style.top = "50%"; cross.style.borderColor = "#fff"; arm(wi); }
    };
    const nbArmes = net.owner ? ARMS.length : ARMS.length - 1; // l’AK-47 OG est la dernière
    const arm = i => { if (ride) return; const avant = wi; wi = (i || 0) % nbArmes; if (wi !== avant) sfx("arme"); armB.textContent = ARMS[wi][0] + " ›"; punchB.textContent = wi === 0 ? "COUP" : wi === 6 ? "LAME" : "TIR"; };
    on(armB, "pointerdown", () => arm(wi + 1)); arm(0);
    on(window, "keydown", e => { const n = /^(Digit|Numpad)([1-8])$/.exec(e.code); if (n && n[2] <= nbArmes) arm(n[2] - 1); if (e.code === "KeyF") firing = true; }, true);
    on(window, "keyup", e => { if (e.code === "KeyF") firing = false; }, true);
    const stick = e => { const r = joy.getBoundingClientRect(); jx = (e.clientX - r.left - r.width / 2) / (r.width * 5 / 12); jy = (e.clientY - r.top - r.height / 2) / (r.height * 5 / 12); const l = Math.hypot(jx, jy); if (l > 1) { jx /= l; jy /= l; } };
    on(joy, "pointerdown", e => { jid = e.pointerId; joy.setPointerCapture(jid); stick(e); });
    on(joy, "pointermove", e => { if (e.pointerId === jid) stick(e); });
    const end = e => { if (e.pointerId === jid) { jid = null; jx = jy = 0; } if (e.pointerId === cid) cid = null; };
    on(window, "pointerup", end); on(window, "pointercancel", end);
    on(renderer.domElement, "pointerdown", e => { const t = performance.now(); if (t - tape < 300 && Math.hypot(e.clientX - lx, e.clientY - ly) < 30) orbX = orbY = 0; tape = t; cid = e.pointerId; lx = e.clientX; ly = e.clientY; }); // double toucher : recentrer
    on(window, "pointermove", e => { if (e.pointerId !== cid) return; regarder((e.clientX - lx) * 0.006, (e.clientY - ly) * 0.004); lx = e.clientX; ly = e.clientY; });
    // taille réellement affichée, revérifiée à chaque image (rotation du téléphone, barre du navigateur…)
    let W = 0, H = 0, vuW = 0, vuH = 0, depuis = 0;
    const resize = () => {
      const w = renderer.domElement.clientWidth, h = renderer.domElement.clientHeight;
      if (!w || !h || (w === W && h === H)) return;
      if (W) { // rotation : on attend que la taille ne bouge plus, pour ne pas recréer l'image plusieurs fois de suite
        if (w !== vuW || h !== vuH) { vuW = w; vuH = h; depuis = performance.now(); return; }
        if (performance.now() - depuis < 400) return;
      }
      W = w; H = h; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    };
    resize();
    // ---------- qualité graphique (réglage propre à chaque appareil) ----------
    const gfx = (() => {
      const CLE = "sta3Gfx";
      // nom, résolution (pixel ratio visé), ombres, anisotropie
      const Q = { auto: ["Auto", 0, mobile ? 1024 : 2048, 8], faible: ["Faible", 0.75, 0, 2], moyen: ["Moyen", 1, 1024, 4], eleve: ["Élevé", 1.5, 2048, 8], ultra: ["Ultra", 2, 4096, 16], uk: ["Ultra 4K", 9, 4096, 16] };
      let choix = "auto"; try { const v = localStorage.getItem(CLE); if (Q[v]) choix = v; } catch {}
      let ratio = 1, images = 0, somme = 0, avant = 0, vu = "";
      // jamais plus que les pixels réels de l'écran, ni plus que 3840 × 2160
      const natif = () => { const a = Math.max(W, H) || 1, b = Math.min(W, H) || 1; return Math.min(devicePixelRatio, 3840 / a, 2160 / b); };
      const poser = r => { ratio = r; renderer.setPixelRatio(r); };
      const textures = () => {
        const n = Math.min(Q[choix][3], renderer.capabilities.getMaxAnisotropy());
        scene.traverse(o => { for (const m of [].concat(o.material || [])) for (const t of [m.map, m.normalMap, m.roughnessMap])
          if (t && t.image && t.anisotropy !== n) { t.anisotropy = n; t.needsUpdate = true; } });
      };
      const info = () => { vu = `Rendu : ${Math.round(W * ratio)} × ${Math.round(H * ratio)}`; };
      const appliquer = () => {
        const [, vise, ombre] = Q[choix];
        poser(Math.min(vise || (mobile ? 1 : 1.5), natif()));
        const taille = Math.min(ombre, apple && choix === "auto" ? 0 : mobile ? 2048 : 4096, renderer.capabilities.maxTextureSize);
        sun.castShadow = taille > 0;
        if (taille && sun.shadow.mapSize.x !== taille) { sun.shadow.mapSize.setScalar(taille); sun.shadow.map?.dispose(); sun.shadow.map = null; }
        textures(); info();
      };
      appliquer();
      for (const ms of [8000, 30000]) setTimeout(() => { if (!stop) textures(); }, ms); // modèles chargés après coup
      let w0 = W, h0 = H;
      return {
        liste: () => Object.entries(Q).map(([k, [nom]]) => [k, nom]), choix: () => choix, info: () => vu,
        choisir(k) { choix = k; try { localStorage.setItem(CLE, k); } catch {} appliquer(); },
        tick(now) {
        if (W !== w0 || H !== h0) { w0 = W; h0 = H; appliquer(); }
        const d = now - avant; avant = now;
        if (choix !== "auto" || d > 250) return; // onglet masqué ou gros à-coup : ignoré
        somme += d; if (++images < 120) return;
        const fps = 1000 * images / somme; images = somme = 0;
        const cible = REG.fps || 60, r = fps < cible * 0.75 ? Math.max(0.65, ratio * 0.85) : fps > cible * 0.95 ? Math.min(natif(), ratio * 1.08) : ratio;
        if (Math.abs(r - ratio) > 0.02) { poser(r); info(); }
      } };
    })();
    if (save) {
      const p = save.p; P.x = +p.x || 0; P.y = +p.y || 0; P.z = +p.z || 0; P.ry = +p.ry || 0; yaw = +p.yaw || 0; pitch = +p.pitch || 0.35; hp = p.hp > 0 ? p.hp : 100; arm(p.wi);
      save.jets.forEach(([x, y, z, rx, ry, rz, side], k) => { if (jets[k]) { jets[k].position.set(x ?? HOME[k][0], y ?? 0, z ?? HOME[k][1]); jets[k].rotation.set(rx || 0, ry ?? Math.PI, rz || 0); if (side) setWing(jets[k], side); } });
      if (save.ride >= 0) { ride = jets[save.ride]; speed3 = save.speed; jp = save.jp; }
      if (ride) ride.userData.driver = uid;
      shield = 3; // 3 s à l'abri, avion figé, le temps de reprendre la manette
    }
    if (alone) jets.forEach((_, k) => pubVeh(k));
    let savedAt = 0, vehSent = 0;
    const persist = () => {
      if (stop) return;
      const a = v => [v.x, v.y, v.z];
      try {
        localStorage.setItem(REPRISE, JSON.stringify({ uid, t: Date.now(),
          p: { x: P.x, y: P.y, z: P.z, ry: P.ry, yaw, pitch, hp: ko > 0 ? 100 : hp, wi },
          jets: jets.map((j, k) => [...(j.visible ? a(j.position) : [HOME[k][0], 0, HOME[k][1]]), j.rotation.x, j.rotation.y, j.rotation.z, j.userData.side || 0]), ride: jets.indexOf(ride), speed: speed3, jp,
          world: { n: count, rage, npcs: npcs.map(q => [q.root.position.x, q.root.position.z, q.root.rotation.y, q.st, q.down, q.sw, q.ht, q.who, q.angry > 0 ? 1 : 0, q.hp]) } }));
      } catch {}
    };
    persist();
    on(window, "pagehide", persist); on(document, "visibilitychange", persist);
    if (navigator.serviceWorker) on(navigator.serviceWorker, "message", e => { if (e.data && e.data.type === "sw-update") persist(); });
    const histoire = creerHistoire({ THREE, scene, el, on, map, cam, npcs, son: sfx, get, box, man,
      guider: (p, n) => p ? gps.aller(p[0], p[1], n, true) : gps.arreterMission(), gpsLibre: () => gps.libre(),
      animer: (corps, propres) => {
        const mx = new THREE.AnimationMixer(corps); let clip = propres.find(c => /idle/i.test(c.name)), sk = null;
        corps.traverse(o => { if (!sk && o.isSkinnedMesh) sk = o; });
        if (!clip && sk) try { const source = ual.animations.find(c => c.name === "Idle_Loop"); clip = RT.retarget(RT.prepare(corps, sk, ual.scene, srcMesh), corps, sk, ual.scene, srcMesh, source, 24); } catch (e) { console.warn("[STA III] acteur", e); }
        if (clip) mx.clipAction(clip).play();
        return mx;
      },
      etat: () => ({ P, uid, voiture: !!trafic.voiture, engin: !!ride && !ride.userData.bateau, ko: ko > 0 }) });
    const animation = creerAnimation({ THREE, scene, map, P });
    // vrai modèle 3D : il remplace l'avion dessiné dès que le fichier avion-ligne.glb est à côté du jeu
    get("./avion-ligne.glb").then(gl => {
      const boite = new THREE.Box3().setFromObject(gl.scene), t = boite.getSize(new THREE.Vector3()), c = boite.getCenter(new THREE.Vector3());
      const tourner = 0; // Math.PI / 2 ou Math.PI si le nez part de travers
      for (const g of scene.userData.avions || []) {
        const m = gl.scene.clone(true), pose = new THREE.Group(); m.position.set(-c.x, -boite.min.y, -c.z); pose.add(m);
        pose.rotation.y = tourner; pose.scale.setScalar(40 / Math.max(t.x, t.z));
        g.children.forEach(o => o.visible = false); g.add(pose); g.userData.train = pose.getObjectByName("train");
      }
    }).catch(() => {});
    // carte, mini-carte et GPS : voir sta3-map.js
    const { gps, ouvrirCarte, hide, basculer } = creerCarte({ map, el, on, joy, P, cam, panel, offs,
      autres: () => [...remotes.values()].map(q => [q.root.position.x, q.root.position.z]),
      bloque: () => !!(ride || ko > 0 || climb || histoire?.actif), // pas de téléportation pendant une mission
      teleporter: (x, z) => { quitterAuto(); P.x = x; P.z = z; P.y = Math.max(relief(x, z), SEA); P.vy = 0; chute = false; unclip(P, P.y); shield = 2; } });
    commandesPc({ box, el, on, canvas: renderer.domElement, keys, msg, tactile: [joy, jumpB, punchB, brakeB, aimB], gps,
      tourner: (x, y) => regarder(x * 0.0025, y * 0.002, REG.souris / 100),
      tirer: () => { firing = true; punch(); }, lacher: () => { firing = false; },
      viser: v => setAim(v && !ride && !trafic?.voiture), arme: sens => arm((wi + sens + nbArmes) % nbArmes),
      carte: { fermer: hide, basculer } });
    msg.textContent = "ZQSD / flèches · Maj : courir · Espace : sauter · F : frapper · avance vers un cube pour grimper";

    const RAD = 0.42;
    let last = performance.now();
    // ---------- saut d'une voiture en marche ----------
    const sauterEnMarche = () => {
      const fov = cam.fov - REG.fov, recul = cam.position.clone().sub(new THREE.Vector3(P.x, P.y, P.z));
      const e = trafic.sauter(P); if (!e) return;
      const h = Math.hypot(e.vx, e.vz), k = h ? Math.min(h * 0.75, 22) / h : 0;
      if (h > 0.5) P.ry = Math.atan2(e.vx, e.vz);
      yaw = camRy + orbX + Math.PI; pitch = 0.35; orbX = orbY = 0; // la caméra reste derrière
      P.y += 0.6; P.vy = Math.max(e.vy, 0) + 2.5;
      roule = { t: 0, vx: e.vx * k, vz: e.vz * k, vitesse: e.vitesse, angle: 0, touche: false, releve: null, poussiere: 0, fov, recul };
      braking = gas = firing = false; punchT = 0; struck = true; setAim(false); chute = false;
    };
    const roulade = dt => {
      const r = roule; r.t += dt;
      const autos = trafic.vehicules();
      const n = Math.max(1, Math.ceil(Math.hypot(r.vx, r.vz) * dt / 0.2)); // petits pas : on ne traverse rien
      const heurte = (nx, nz) => { const contre = r.vx * nx + r.vz * nz; if (contre < 0) { r.vx = (r.vx - contre * nx) * 0.6; r.vz = (r.vz - contre * nz) * 0.6; } };
      for (let i = 0; i < n; i++) {
        P.x += r.vx * dt / n; P.z += r.vz * dt / n;
        for (const b of map.around(P.x, P.z, P.y)) {
          if (b.h - P.y <= 0.3 || !map.inside(b, P.x, P.z, RAD)) continue;
          const [u, v] = map.local(b, P.x, P.z), cu = Math.max(-b.hw, Math.min(b.hw, u)), cv = Math.max(-b.hd, Math.min(b.hd, v)), eu = u - cu, ev = v - cv, d = Math.hypot(eu, ev);
          if (d >= RAD || !d) continue;
          const [bx, bz] = map.world(b, cu, cv), [ux, uz] = map.world(b, cu + eu / d, cv + ev / d);
          [P.x, P.z] = map.world(b, cu + eu / d * RAD, cv + ev / d * RAD);
          heurte(ux - bx, uz - bz);
        }
        for (const a of autos) {
          const ex = P.x - a.p.x, ez = P.z - a.p.z, d = Math.hypot(ex, ez);
          if (!d || d >= 1.5 || Math.abs(P.y - a.p.y) > 1.6) continue;
          P.x = a.p.x + ex / d * 1.5; P.z = a.p.z + ez / d * 1.5; heurte(ex / d, ez / d);
        }
      }
      P.x = Math.max(BOUNDS.x0, Math.min(BOUNDS.x1, P.x)); P.z = Math.max(BOUNDS.z0, Math.min(BOUNDS.z1, P.z));
      P.vy -= 18 * dt; P.y += P.vy * dt;
      const gy = ground(), auSol = P.y <= gy || (r.touche && P.vy <= 0 && P.y - gy < 0.6), eau = gy < SEA;
      if (auSol) {
        if (!r.touche) { // premier contact : la vitesse et la hauteur font mal
          r.touche = true;
          if (!eau) damage(Math.round(Math.max(0, r.vitesse - 18) * 1.5 + Math.max(0, -P.vy - 11) * 9));
          sfx("pas", new THREE.Vector3(P.x, gy, P.z));
        }
        P.y = gy; P.vy = 0;
      }
      const v = Math.hypot(r.vx, r.vz), reste = Math.max(0, v - (eau && P.y < SEA ? 30 : auSol ? 13 : 1) * dt), k = v ? reste / v : 0;
      r.vx *= k; r.vz *= k;
      if (auSol && !eau && reste > 4 && (r.poussiere -= dt) <= 0) { r.poussiere = 0.07; fire(new THREE.Vector3(P.x + (Math.random() - 0.5) * 0.8, P.y + 0.15, P.z + (Math.random() - 0.5) * 0.8), 0.2 + Math.random() * 0.2, 0xb9ab90, 0.35); }
      if (!r.releve) {
        r.angle += Math.max(6, Math.min(11, reste / 0.8)) * dt;
        if ((auSol && reste < 2.5 && r.t > 0.6) || r.t > 6) r.releve = { t: 0, de: r.angle, a: Math.ceil((r.angle + 0.8) / (Math.PI * 2)) * Math.PI * 2 };
      } else {
        const q = r.releve; q.t += dt;
        const u = Math.min(1, q.t / 0.5);
        r.angle = q.de + (q.a - q.de) * u * (2 - u);
        if (u >= 1) roule = null;
      }
    };
    // le corps se met en boule (os pliés par-dessus l'animation) et tourne autour de son centre
    const plis = [["Spine", 0.55], ["Chest", 0.45], ["Neck", 0.35], ["Head", 0.3], ["UpperArm_L", -0.9], ["UpperArm_R", -0.9], ["LowerArm_L", -1.4], ["LowerArm_R", -1.4], ["UpperLeg_L", -1.9], ["UpperLeg_R", -1.9], ["LowerLeg_L", 2.1], ["LowerLeg_R", 2.1]];
    let os = null; const avantPli = [];
    const deplier = () => { while (avantPli.length) { const [o, q] = avantPli.pop(); o.quaternion.copy(q); } };
    const bouler = () => {
      const r = roule, k = r.releve ? Math.max(0, 1 - r.releve.t / 0.5) : Math.min(1, r.t / 0.18), c = 0.9, h = c - 0.4 * k, a = r.angle;
      player.position.set(P.x - Math.sin(P.ry) * c * Math.sin(a), P.y + h - c * Math.cos(a), P.z - Math.cos(P.ry) * c * Math.sin(a));
      player.rotation.set(a, P.ry, 0, "YXZ");
      player.updateMatrixWorld(true);
      os ||= plis.map(([nom, pli]) => [findBone([nom]), pli]).filter(e => e[0]); // parents d'abord
      const axe = new THREE.Vector3(1, 0, 0).applyQuaternion(player.quaternion);
      for (const [o, pli] of os) {
        avantPli.push([o, o.quaternion.clone()]);
        const monde = new THREE.Quaternion().setFromAxisAngle(axe, pli * k).multiply(o.getWorldQuaternion(new THREE.Quaternion()));
        o.quaternion.copy(o.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(monde));
        o.updateMatrixWorld(true);
      }
    };
    const ball = (to, color, size, x, y, z) => { const m = new THREE.Mesh(new THREE.SphereGeometry(size, 8, 6), new THREE.MeshBasicMaterial({ color })); m.position.set(x, y, z); to.add(m); return m; };
    // ---------- cratères et immeubles abîmés (partagés, réparés après 10 min) ----------
    let damages = {}, dmgN = Math.floor(Math.random() * 20), craters = [], nextCheck = 0, dmgSig = "", damaged = [];
    const police = creerPolice({ THREE, scene, map, get, el, npcs, etat: () => ({ P, uid, ko: ko > 0, engin: !!ride }), blesser: n => damage(n),
      publier: d => set(R(`${WORLD}/police/${uid}`), { t: Date.now() + skew, l: JSON.stringify(d) }).catch(() => {}) });
    offs.push(onValue(R(`${WORLD}/police`), v => police.recevoir(v.val(), uid, Date.now() + skew), () => {}));
    const mark = p => set(R(`${WORLD}/dmg/${uid}_${dmgN++ % 20}`), { x: +p.x.toFixed(1), y: +p.y.toFixed(1), z: +p.z.toFixed(1), t: Date.now() }).catch(fail);
    const ruines = creerRuines({ THREE, scene, map, sol: relief, fumee: (...a) => fire(...a),
      secousse: b => { shake = Math.max(shake, 1.2 - Math.hypot(b.x - P.x, b.z - P.z) / 120); } });
    const showDamage = () => {
      const list = Object.values(damages).filter(d => Date.now() - d.t < 600000);
      const sig = list.map(d => d.t).join(); if (sig === dmgSig) return; dmgSig = sig;
      craters.forEach(m => { scene.remove(m); m.geometry.dispose(); m.material.dispose(); }); craters = [];
      for (const d of list) if (d.y < relief(d.x, d.z) + 2 && relief(d.x, d.z) > SEA) {
        const m = new THREE.Mesh(new THREE.CircleGeometry(3, 14), new THREE.MeshBasicMaterial({ color: 0x1b1612, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -24 })); m.rotation.x = -Math.PI / 2;
        m.position.set(d.x, relief(d.x, d.z) + 0.2, d.z); scene.add(m); craters.push(m);
      }
      // seules les maisons proches d'une explosion, ou déjà abîmées, sont recalculées
      const touched = new Set(damaged); for (const d of list) for (const b of map.around(d.x, d.z)) if (b.mesh) touched.add(b);
      damaged = [];
      for (const b of touched) {
        const n = list.filter(d => map.inside(b, d.x, d.z, 2) && d.y < b.h0 + 2).length;
        ruines.dessiner(b, n, list.some(d => Date.now() - d.t < 15000 && map.inside(b, d.x, d.z, 2))); if (n) damaged.push(b);
      }
    };
    offs.push(onValue(R(`${WORLD}/time`), v => { timeMode = v.val() || "auto"; showTime(); }, fail));
    try { offs.push(onValue(R(".info/serverTimeOffset"), v => { skew = v.val() || 0; }, () => {})); } catch {}
    offs.push(onValue(R(`${WORLD}/dmg`), v => { damages = v.val() || {}; showDamage(); }, fail));
    // ---------- jour et nuit (même heure pour tous : horloge de l'appareil, cycle de 8 min) ----------
    const gears = jets.map(c => { if (c.userData.heli || c.userData.bateau || c.userData.liner) return null; const g = new THREE.Group(); for (const [x, z] of [[0, 2.6], [1.3, -1], [-1.3, -1]]) { ball(g, 0x111111, 0.28, x, -0.62, z); const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.6, 0.1), new THREE.MeshLambertMaterial({ color: 0x999999 })); leg.position.set(x, -0.3, z); g.add(leg); } g.position.y = 0.9; c.add(g); return g; });
    const night = new THREE.Color(0x0b1024), dusk = new THREE.Color(0xf08a4b), day = new THREE.Color(0x9fc4e8);
    // ---------- parachute et siège éjectable ----------
    let chute = false, wreck = null;
    const canopy = () => { const m = new THREE.Mesh(new THREE.SphereGeometry(1.8, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2.4), new THREE.MeshLambertMaterial({ color: 0xff5722, side: THREE.DoubleSide })); m.position.y = 2.4; return m; };
    const myChute = canopy(); scene.add(myChute);
    const eject = () => {
      if (!ride || ride.userData.heli || ride.userData.bateau || P.y - ground() < 8 || wreck) return;
      wreck = { c: ride, vx: Math.sin(P.ry) * speed3, vz: Math.cos(P.ry) * speed3, vy: 0, sent: 0 };
      share("m", ride.position, ride.position.clone().add(new THREE.Vector3(0, 8, 0)));
      ride.userData.thrust = 0; sfx("ejection", ride.position); ride = null; speed3 = jp = roll = vy = 0; P.y += 4; P.vy = 9; chute = true; climb = null;
    };
    const ejectB = el("right:150px;bottom:200px;padding:10px 14px;border-radius:16px;background:#e67e00;color:#fff;font:700 14px sans-serif;display:none", "Éjecter");
    const gearB = el("right:10px;bottom:200px;padding:10px;border-radius:16px;background:#0008;color:#fff;font:700 13px sans-serif;display:none");
    const ammoHud = el("left:12px;top:calc(92px + env(safe-area-inset-top));color:#fff;font:700 15px sans-serif;text-shadow:0 1px 3px #000");
    const gear = () => { if (!ride || ride.userData.heli || ride.userData.bateau || P.y - ground() < 1) return; ride.userData.gear = ride.userData.gear === false; sfx("train", ride.position); share("r", ride.position); };
    on(ejectB, "pointerdown", eject); on(gearB, "pointerdown", gear);
    on(window, "keydown", e => { if (e.repeat) return; if (e.code === "KeyJ") eject(); if (e.code === "KeyG") gear(); if (e.code === "KeyR") refillMag(); }, true);
    // ---------- chargeurs et recul ----------
    const MAG = { 1: 12, 2: 7, 3: 30, 4: 30, 7: 30 }, ammo = { ...MAG }; let loading = null, kick = 0, refill = 0;
    const refillMag = () => { if (ride || loading || !MAG[wi] || ammo[wi] === MAG[wi]) return; loading = { w: wi, end: performance.now() + 1800 }; const at = new THREE.Vector3(P.x, P.y + 1, P.z); sfx("charger", at); share("r", at); };
    const useAmmo = () => {
      if (MAG[wi]) { if (loading && loading.w === wi) return false; if (!ammo[wi]) { sfx("vide"); refillMag(); return false; } ammo[wi]--; }
      if (isGun(wi)) kick = Math.min(0.12, kick + (wi === 5 ? 0.09 : wi === 2 ? 0.06 : 0.025));
      return true;
    };
    ammoHud.className = "pd";
    on(ammoHud, "pointerdown", refillMag);
    scene.fog = new THREE.Fog(0x9fc4e8, 250, 3800); // brume au loin
    let smokeAt = 0; const steps = new Map();
    const stepSound = (key, p, grounded) => { // un pas tous les 1,5 m
      const last = steps.get(key); if (!last) return steps.set(key, new THREE.Vector3().copy(p));
      const d = last.distanceTo(p); if (d < 1.5) return; last.copy(p); if (d < 4 && p.y < SEA - 0.3) sfx("nage", p); else if (grounded && d < 4) sfx("pas", p);
    };
    // dégâts sur les appareils : chacun publie ses touches, le pilote (ou l'hôte si vide) les applique
    const mineHits = Array(12).fill(0), seenHits = {}; let firstVhit = true;
    const hitCraft = (k, n) => { mineHits[k] += Math.round(n); set(R(`${WORLD}/vhit/${uid}`), { s: SESS, n: mineHits }).catch(fail); };
    const blastCraft = at => jets.forEach((c, k) => { if (c.visible && c !== ride && c.position.distanceTo(at) < 7) hitCraft(k, 100); });
    const hurtCraft = (k, n) => {
      const c = jets[k], u = c.userData; if (!c.visible) return;
      if (ride !== c && (u.driver && remotes.has(u.driver) || !u.driver && !isHost())) return;
      u.hp = (u.hp ?? 100) - n;
      if (u.hp > 0) return pubVeh(k);
      if (ride === c) return crash(); // le pilote meurt avec son appareil
      const at = c.position.clone().setY(c.position.y + 1);
      boom(at); share("c", at); mark(at); c.visible = false; u.driver = null; u.thrust = 0; respawns.push({ k, t: 8, mine: true }); pubVeh(k);
    };
    offs.push(onValue(R(`${WORLD}/vhit`), v => {
      for (const [id, h] of Object.entries(v.val() || {})) {
        const old = seenHits[id]; seenHits[id] = h;
        if (!old && firstVhit) continue;
        jets.forEach((c, k) => { const d = (h.n[k] || 0) - (old && old.s === h.s ? old.n[k] || 0 : 0); if (d > 0) hurtCraft(k, d); });
      }
      firstVhit = false;
    }, fail));
    const extras = (dt, now) => {
      stepSound(uid, new THREE.Vector3(P.x, P.y, P.z), !ride && !trafic.voiture && !chute && ko <= 0 && P.y <= ground() + 0.05);
      for (const [id, q] of remotes) if (q.to && q.tilt.visible && !q.to.d && !q.to.p) { const r = q.root.position; stepSound(id, r, Math.abs(r.y - floorAt(r.x, r.z, r.y + 0.5)) < 0.3); }
      if (now > smokeAt) { smokeAt = now + 250; for (const b of damaged) { // fumée et flammes des immeubles touchés
        const at = new THREE.Vector3(b.x + (Math.random() - 0.5) * b.hw * 2, b.h + Math.random() * 3, b.z + (Math.random() - 0.5) * b.hd * 2);
        if (at.distanceTo(cam.position) < 180) fire(at, 0.6 + Math.random() * b.hits * 0.4, Math.random() < 0.15 ? 0xff7a1a : 0x3a3a3a, 1.2);
      } }
      if (loading && now > loading.end) { ammo[loading.w] = MAG[loading.w]; loading = null; }
      ammoHud.textContent = ride ? `${ride.userData.ammo ?? 8}/8` : MAG[wi] ? (loading && loading.w === wi ? "Rechargement…" : `${ammo[wi]}/${MAG[wi]} · recharger`) : "";
      if (kick) { cam.rotateX(kick); cam.updateMatrixWorld(); kick = kick < 0.002 ? 0 : kick * Math.exp(-dt * 9); }
      // recharge des missiles : posé et arrêté au parking pendant 3 s
      if (ride && (ride.userData.ammo ?? 8) < 8 && P.y < 0.3 && P.y > -0.5 && Math.abs(speed3) < 1 && Math.abs(P.x) <= 30 && Math.abs(P.z) <= 30) { if ((refill += dt) > 3) { ride.userData.ammo = 8; refill = 0; } } else refill = 0;
      if (ko > 0) chute = false;
      myChute.visible = chute; myChute.position.set(P.x, P.y + 2.4, P.z);
      if (wreck) { // l'avion abandonné tombe et explose
        const w = wreck, c = w.c; w.vy -= 14 * dt; c.position.x += w.vx * dt; c.position.z += w.vz * dt; c.position.y += w.vy * dt; c.rotation.x += 0.5 * dt; c.rotation.z += 1.2 * dt;
        const hitGround = c.position.y <= surface(c.position.x, c.position.z, c.position.y + 1) || blocked(c.position), k = jets.indexOf(c);
        if (hitGround) { const at = c.position.clone(); at.y = Math.max(surface(at.x, at.z), at.y); boom(at); share("c", at); mark(at); c.visible = false; c.userData.driver = null; respawns.push({ k, t: 8, mine: true }); wreck = null; pubVeh(k); }
        else if (now - w.sent > 100) { w.sent = now; pubVeh(k); }
      }
      ejectB.style.display = ride && !ride.userData.heli && P.y - ground() >= 8 ? "block" : "none";
      gearB.style.display = ride && !ride.userData.heli && !ride.userData.bateau ? "block" : "none"; if (ride) gearB.textContent = ride.userData.gear === false ? "Train rentré" : "Train sorti";
      gears.forEach((g, k) => { if (!g) return; const goal = jets[k].userData.gear === false ? 0 : 1; g.scale.y += (goal - g.scale.y) * Math.min(1, dt * 3); g.visible = g.scale.y > 0.05; });
      const a = timeMode === "day" ? 0 : timeMode === "night" ? Math.PI : ((Date.now() + skew) / 480000 % 1) * Math.PI * 2, light = Math.max(0, Math.min(1, Math.cos(a) * 1.5 + 0.5));
      if (light < 0.5) scene.background.copy(night).lerp(dusk, light * 2); else scene.background.copy(dusk).lerp(day, light * 2 - 1);
      if (scene.fog) scene.fog.color.copy(scene.background);
      hemi.intensity = 0.25 + 0.6 * light; sun.intensity = 0.08 + 0.62 * light;
      map.update(P, now, light < 0.5);
      sun.position.set(P.x + 15, P.y + 30, P.z + 10); sun.target.position.set(P.x, P.y, P.z); // les ombres suivent le joueur
      if (now > nextCheck) { nextCheck = now + 10000; showDamage(); }
    };
    const depart = (air, [x, z], [sx, sz], heli = Math.random() < 0.5, meilleure = false) => {
      if (ko > 0) return "Impossible pour le moment";
      const libres = jets.filter(j => j.visible && !j.userData.bateau && j !== wreck?.c && !(j.userData.driver && j.userData.driver !== uid && remotes.has(j.userData.driver)));
      if (air && !libres.length) return "Aucun appareil libre";
      if (ride) { // l'appareil actuel retourne au parking
        const k = jets.indexOf(ride); ride.userData.driver = null; ride.userData.thrust = 0; ride.userData.to = null;
        ride.position.set(HOME[k][0], HOME[k][2] || 0, HOME[k][1]); ride.rotation.set(0, Math.PI, 0); ride = null; pubVeh(k);
      }
      quitterAuto(); climb = null; chute = false; speed3 = jp = roll = vy = 0; P.vy = 0; orbX = orbY = 0; punchT = 0; struck = true; firing = false; setAim(false);
      const ry = Math.atan2(sx - x, sz - z); camRy = ry; yaw = ry + Math.PI;
      if (!air) { trafic.donner(P, x, z, ry, meilleure); return; }
      const voulus = libres.filter(j => !!j.userData.heli === heli), choix = voulus.length ? voulus : libres;
      const j = choix[Math.floor(Math.random() * choix.length)], k = jets.indexOf(j), y = surface(x, z, 1e5);
      setWing(j, 0); Object.assign(j.userData, { driver: uid, to: null, thrust: 0, hp: 100, ammo: 8, gear: true });
      j.position.set(x, y, z); j.rotation.set(0, ry, 0); ride = j; P.x = x; P.y = y; P.z = z; P.ry = ry; pubVeh(k);
    };
    plus = creerPlus({ son: sfx, depart, pnj: newRemote, panel, THREE, scene, map, el, on, off, P, cam, floorAt, SEA, get, damage, net, WORLD, hemi, sun,
      heure: () => (Date.now() + skew) / 1000,
      etat: () => ({ vehicule: ride ? "air" : trafic.voiture ? "auto" : null, ko }) });
    // ---------- menu admin : faire apparaître un véhicule là où je suis ----------
    const apparaitre = type => {
      const air = type !== "auto", heli = type === "heli";
      // il n'y a que 2 avions et 1 hélico, partagés : on fait venir un appareil libre
      if (air && !jets.some(j => j.visible && !j.userData.bateau && j !== wreck?.c && !!j.userData.heli === heli && !(j.userData.driver && j.userData.driver !== uid && remotes.has(j.userData.driver)))) return dire(heli ? "Hélico indisponible" : "Aucun avion libre", 2);
      if (!air && floorAt(P.x, P.z, 1e5) < SEA + 0.3) return dire("Pas de voiture dans l’eau", 2);
      const erreur = depart(air, [P.x, P.z], [P.x + Math.sin(P.ry), P.z + Math.cos(P.ry)], heli, true);
      if (erreur) return dire(erreur, 2);
      flying = false; // remet les boutons de vol à jour si on change d'appareil
      panel.style.display = "none";
    };
    const garage = document.createElement("div"); garage.style.cssText = "max-width:230px;margin-top:10px;color:#fff;font:700 13px sans-serif"; garage.append("Faire apparaître", document.createElement("br")); panel.insertBefore(garage, rageB.nextSibling);
    for (const [type, texte] of [["auto", "Voiture"], ["avion", "Avion"], ["heli", "Hélico"]]) {
      const b = document.createElement("button"); b.textContent = texte; b.style.cssText = "padding:9px 10px;margin:6px 4px 0 0;border:1px solid #fff6;border-radius:6px;background:#333;color:#fff;font-weight:700";
      on(b, "pointerdown", e => { e.stopPropagation(); apparaitre(type); }); garage.appendChild(b);
    }
    // ---------- klaxon, compteur d'images, menu Réglages ----------
    let dernierKlaxon = 0;
    const klaxon = () => { const t = performance.now(); if (!trafic.voiture || t - dernierKlaxon < 700) return; dernierKlaxon = t; const at = new THREE.Vector3(P.x, P.y + 1, P.z); sfx("klaxon", at); share("k", at); };
    const klaxonB = el("right:100px;bottom:40px;width:64px;height:64px;line-height:64px;text-align:center;border-radius:50%;border:2px solid #fff6;background:#0008;color:#fff;font:700 11px sans-serif;display:none", "KLAXON");
    on(klaxonB, "pointerdown", klaxon); on(window, "keydown", e => { if (e.code === "KeyX" && !e.repeat) klaxon(); }, true);
    if (PC) klaxonB.classList.add("tactile");
    const compteur = el("right:12px;bottom:calc(8px + env(safe-area-inset-bottom));color:#fff;font:700 12px sans-serif;text-shadow:0 1px 3px #000;pointer-events:none");
    let cadres = 0, depuisCadres = performance.now(), aideFin = performance.now() + 12000;
    const appliquerReglages = () => {
      sons.regler();
      for (const b of [joy, jumpB, punchB, brakeB, aimB, armB, klaxonB]) b.style.scale = REG.boutons / 100;
      compteur.style.display = REG.compteur ? "block" : "none";
      if (!REG.aide) msg.style.display = "none";
    };
    creerReglages({ el, on, REG, appliquer: appliquerReglages, gfx, gps, histoire });
    appliquerReglages();
    // sons suivant la situation
    let mouille = false, parachute = false, enAuto = false, cible = false, decroche = 0, merProche = 0, merQuand = 0;
    const sonner = (now, auto) => {
      const libre = !ride && !trafic.voiture;
      const dansEau = libre && P.y < SEA - 0.3; if (dansEau && !mouille) sfx("plouf", P); mouille = dansEau;
      if (chute && !parachute) sfx("toile", P); parachute = chute;
      if (!!auto !== enAuto) { enAuto = !!auto; sfx("portiere", P); }
      if (!!lock !== cible) { cible = !!lock; if (cible) sfx("verrou"); }
      if (ride && !ride.userData.heli && !ride.userData.bateau && P.y - surface(P.x, P.z, P.y) > 3 && speed3 < 24 && now > decroche) { decroche = now + 450; sfx("alarme"); }
      if (now > merQuand) { merQuand = now + 600; let k = 0; for (let i = 0; i < 8; i++) if (map.H(P.x + Math.cos(i * 0.785) * 60, P.z + Math.sin(i * 0.785) * 60) < SEA) k++; merProche = P.y < 30 ? Math.min(1, k / 4) : 0; }
      sons.boucles({
        crisse: !!auto && !auto.enAir && Math.abs(auto.v) > 12 && (auto.derive || braking),
        vitesse: ride ? Math.abs(speed3) : auto ? Math.abs(auto.v) : chute || P.vy < -8 ? 30 : 0,
        sirene: police.sirene(P), mer: merProche, plongee: cam.position.y < SEA
      });
    };
    const loop = now => {
      if (stop) return; requestAnimationFrame(loop);
      if (REG.fps && now - last < 1000 / REG.fps - 3) return;
      cadres++; if (now - depuisCadres > 500) { if (REG.compteur) compteur.textContent = `${Math.round(cadres * 1000 / (now - depuisCadres))} images/s`; cadres = 0; depuisCadres = now; }
      if (aideFin && now > aideFin) { aideFin = 0; msg.style.display = "none"; }
      gfx.tick(now);
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      // e.code désigne la position physique : KeyW = Z sur un clavier AZERTY
      let ix = jx + (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
      let iz = jy + (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
      const cine = histoire.cine; if (cine) { ix = iz = 0; firing = gas = braking = false; shield = Math.max(shield, 0.3); } // tout est figé pendant les dialogues
      const len = Math.hypot(ix, iz); if (len > 1) { ix /= len; iz /= len; }
      const run = keys.ShiftLeft || keys.ShiftRight || (jid !== null && len > 0.95), speed = (run ? 6.5 : 2.6) * (P.y < SEA ? 0.55 : 1), grounded = P.vy === 0;
      if (ko > 0) ix = iz = 0;
      const dx = ix * Math.cos(yaw) + iz * Math.sin(yaw), dz = iz * Math.cos(yaw) - ix * Math.sin(yaw), moving = Math.hypot(dx, dz) > 0.1;
      if (ko > 0) { ix = iz = 0; if ((ko -= dt) <= 0) { hp = 100; P.x = 0; P.z = 4; P.y = 0; P.vy = 0; climb = null; } }
      else if (hp < 50 && (regen -= dt) <= 0) { hp++; regen = 0.25; } // comme GTA V : remonte jusqu'à la moitié
      hurt = Math.max(0, hurt - dt);
      life.style.width = hp + "%"; life.style.background = hp > 25 ? "#5cb85c" : "#d9342b"; flash.style.opacity = hurt * 2.5;
      wasted.style.display = ko > 0 && ko < 3.2 ? "block" : "none";
      const filtre = (ko > 0 ? "grayscale(1) " : "") + (REG.lumiere !== 100 ? `brightness(${REG.lumiere}%)` : ""); if (renderer.domElement.style.filter !== filtre) renderer.domElement.style.filter = filtre;
      restoreClimbPose(actor);
      deplier();
      if (ride && ko > 0) crash();
      if (ko > 0 || ride) roule = null;
      if (ko > 0) quitterAuto();
      tickCraft(dt);
      shield = Math.max(0, shield - dt);
      if (now - savedAt > 500) { savedAt = now; persist(); }
      if (ride) { if (shield <= 0) fly(dt, ix, iz); }
      else if (trafic.voiture) {
        const auto = trafic.voiture;
        auto.m.userData.driver = uid;
        auto.m.userData.speed = trafic.conduire(dt, P, Math.max(-1, Math.min(1, ix)), gas || iz < -0.25, braking || iz > 0.35, cine || !!keys.Space, BOUNDS, iz);
        const choc = trafic.voiture?.impact || 0; // atterrissage trop brutal
        if (choc > 3) { shake = Math.max(shake, Math.min(0.8, choc / 22)); sfx(choc > 10 ? "tole" : "atterrir", P, Math.min(1, choc / 12)); } // l'écran encaisse aussi
        const coup = trafic.voiture?.coup; // collision : les deux voitures encaissent selon la vitesse
        if (coup) {
          const n = Math.round((coup.force - 5) * 1.3);
          hurtCar(auto.cle, n, coup.cote); if (coup.autre !== undefined) hurtCar(coup.autre, n, coup.coteAutre);
          if (coup.force > 22) damage(Math.round((coup.force - 22) * 2));
          sfx("tole", P, Math.min(1, coup.force / 20)); if (coup.force > 16) sfx("verre", P);
        }
        if (choc > 12) { hurtCar(auto.cle, Math.round((choc - 12) * 4), auto.zone); if (choc > 15) damage(Math.round((choc - 15) * 4)); }
      }
      else if (roule) roulade(dt);
      else if (climb) {
        climb.t = Math.min(1, climb.t + dt / climb.duration);
        const p = climbTrack(climb, climb.t); P.x = p.x; P.z = p.z; P.y = p.y;
        P.ry = Math.atan2(climb.nx, climb.nz);
        if (climb.t >= 1) { P.x = climb.tx; P.z = climb.tz; P.y = climb.ty; P.vy = 0; climb = null; }
      } else {
        if (moving) { P.ry = Math.atan2(dx, dz); P.x += dx * speed * dt; P.z += dz * speed * dt; }
        for (const b of map.around(P.x, P.z, P.y)) {
          const rel = b.h - P.y; if (rel <= 0.3 || !map.inside(b, P.x, P.z, RAD)) continue;
          const [u, v] = map.local(b, P.x, P.z), cu = Math.max(-b.hw, Math.min(b.hw, u)), cv = Math.max(-b.hd, Math.min(b.hd, v)), eu = u - cu, ev = v - cv, d = Math.hypot(eu, ev);
          if (d >= RAD || !d) continue;
          [P.x, P.z] = map.world(b, cu + eu / d * RAD, cv + ev / d * RAD);
          if (b.rot) continue; // on ne grimpe que les obstacles droits (les caisses)
          const cx = b.x + cu, cz = b.z + cv, alongX = Math.abs(eu) > Math.abs(ev), nx = alongX ? -Math.sign(eu) : 0, nz = alongX ? 0 : -Math.sign(ev);
          if (!moving || rel > 2.1 || (dx * nx + dz * nz) / Math.hypot(dx, dz) < 0.8) continue;
          const vault = rel < 1.05, mid = !vault && rel < 1.5;
          climb = { t: 0, vault, mid, nx, nz, sx: P.x, sz: P.z, sy: P.y, fx: cx, fz: cz, ledgeW: b.h, ty: b.h, tx: cx + nx * (RAD + 0.14), tz: cz + nz * (RAD + 0.14),
            endD: RAD + 0.14, topOff: 0, duration: vault ? 0.75 : mid ? 1.05 : 1.45 };
          break;
        }
        P.x = Math.max(BOUNDS.x0, Math.min(BOUNDS.x1, P.x)); P.z = Math.max(BOUNDS.z0, Math.min(BOUNDS.z1, P.z)); // on peut marcher sur toute la carte, et nager
        const bas = map.H(P.x, P.z), plonge = keys.KeyC || plongeur;
        if (!climb && ko <= 0 && bas < SEA - 1.4 && P.y < SEA && (plonge || P.y < -5.25)) { P.vy = 0; P.y = Math.max(bas, Math.min(-5.2, P.y + (plonge ? -3.5 : 3) * dt)); }
        else if (!climb) { P.vy -= 18 * dt; if (chute) P.vy = Math.max(P.vy, -5); P.y += P.vy * dt; const gy = ground(); if (P.y <= gy || (grounded && P.vy <= 0 && P.y - gy < 0.6)) { if (P.vy < -5 && gy > SEA - 1) sfx("atterrir", P); if (P.vy < -11 && ko <= 0 && gy > SEA - 1) damage(Math.round((-P.vy - 11) * 9)); P.y = gy; P.vy = 0; chute = false; } }
      }
      for (const c of trafic.seules(dt, BOUNDS)) { // les voitures abandonnées s'abîment aussi
        if (c.coup) { const n = Math.round((c.coup.force - 5) * 1.3); hurtCar(c.cle, n, c.coup.cote); if (c.coup.autre !== undefined) hurtCar(c.coup.autre, n, c.coup.coteAutre); }
        if (c.choc > 12) hurtCar(c.cle, Math.round((c.choc - 12) * 4), c.zone);
      }
      const air = !climb && P.y > ground() + 0.05;
      if (climb) { punchT = 0; struck = true; } // l’escalade interrompt le coup
      if (punchT > 0) { punchT -= dt; if (!struck && punchT < 0.3) { struck = true; strike(); } }
      for (const q of npcs) { // on ne traverse pas les passants debout
        const ex = P.x - q.root.position.x, ez = P.z - q.root.position.z, d = Math.hypot(ex, ez);
        if (!climb && !trafic.voiture && q.down <= 0 && d && d < 0.65 && Math.abs(P.y - q.root.position.y) < 1.6) { P.x += ex / d * (0.65 - d); P.z += ez / d * (0.65 - d); }
      }
      updateNpcs(dt, now); trafic.update((Date.now() + skew) / 1000, dt, P, !ride && !trafic.voiture && !climb && !roule && ko <= 0); updateRemotes(dt, now); send(now, roule ? 6.5 : moving && !climb ? speed : 0);
      if (ride && now - vehSent > 100) { vehSent = now; ride.userData.thrust = gas || keys.Space ? 1 : 0; pubVeh(jets.indexOf(ride)); }
      if (fxDirty && now - fxSent > 80) { fxSent = now; fxDirty = false; set(R(`${WORLD}/fx/${uid}`), { s: SESS, l: JSON.stringify(out) }).catch(fail); }
      if (!climb && !ride && !trafic.voiture) unclip(P, P.y);
      const want = climb || roule ? "Idle_Loop" : air ? "Jump_Loop" : moving ? (run ? "Sprint_Loop" : "Walk_Loop") : "Idle_Loop";
      for (const n in acts) { // le coup pèse bien plus lourd que la marche sur le haut du corps
        const goal = n.startsWith("Hit") ? (hurt > 0.05 ? 8 : 0) : n.startsWith("Punch") ? (punchT > 0.08 && n === punchN ? 8 : 0) : (n === want ? 1 : 0);
        weights[n] += (goal - weights[n]) * Math.min(1, dt * (/^(Punch|Hit)/.test(n) ? 18 : 10)); acts[n].setEffectiveWeight(weights[n]); }
      mixer.update(dt);
      fall += ((ko > 0 ? 1 : 0) - fall) * Math.min(1, dt * 5);
      player.position.set(P.x, P.y + fall * 0.14, P.z); player.rotation.set(-fall * Math.PI / 2, P.ry, 0, "YXZ");
      if (climb) poseModelClimb(actor, climb, RAD);
      if (roule) bouler();
      if (firing && (ride || wi === 3 || wi === 4 || wi === 7)) punch();
      if (aiming && !climb && !roule && ko <= 0 && isGun(wi)) { P.ry = yaw + Math.PI; player.rotation.y = P.ry; }
      model.visible = !ride && !trafic.voiture;
      plongeB.style.display = !ride && !trafic.voiture && P.y < SEA && map.H(P.x, P.z) < SEA - 1.4 ? "block" : "none";
      hold(me3, model, wi, P.ry, !ride && !trafic.voiture && !climb && !roule && ko <= 0, aiming ? -Math.sin(pitch) : 0);
      for (let k = fx.length - 1; k >= 0; k--) { const e = fx[k]; e.life -= dt; if (e.to) { const t = 1 - Math.max(0, e.life) / e.total; e.mesh.position.lerpVectors(e.from, e.to, e.ease ? Math.pow(t, e.ease) : t); } if (e.trail !== undefined && (e.trail -= dt) <= 0) { e.trail = 0.025; fire(e.mesh.position, 0.22, 0xff9a22, 0.08); fire(e.mesh.position, 0.32, 0xbbbbbb, 0.55); } if (e.mesh.userData.boom) e.mesh.scale.setScalar(1 + (0.4 - e.life) * 8); if (e.life <= 0) { scene.remove(e.mesh); if (e.mesh.userData.jetable) e.mesh.children.forEach(c => { c.geometry.dispose(); c.material.dispose(); }); if (!e.mesh.userData.shared) { if (e.mesh.geometry) e.mesh.geometry.dispose(); if (e.mesh.material?.dispose) e.mesh.material.dispose(); } fx.splice(k, 1); if (e.done) e.done(); } }
      let far = 0.6;
      const haut = Math.max(0.05, pitch), at = k => [P.x + Math.sin(yaw) * Math.cos(haut) * k, P.y + 1.3 + Math.sin(haut) * k, P.z + Math.cos(yaw) * Math.cos(haut) * k];
      while (far < 6.5) { const [x, y, z] = at(far + 0.2); if (y < relief(x, z) + 0.2 || map.around(x, z).some(q => !q.mince && y < q.h + 0.15 && map.inside(q, x, z, 0.15))) break; far += 0.2; }
      cam.position.set(...at(far));
      const sight = aiming && !roule && isGun(wi) && ko <= 0;
      cross.style.display = sight ? "block" : "none";
      const fov = sight ? 45 : REG.fov; if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
      if (sight) { // caméra à l'épaule
        const d = new THREE.Vector3(-Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
        cam.position.set(P.x + Math.cos(yaw) * 0.6, P.y + 1.65, P.z - Math.sin(yaw) * 0.6).addScaledVector(d, -2.2);
        cam.lookAt(cam.position.clone().add(d));
      } else if (pitch < 0.05) cam.lookAt(cam.position.x - Math.sin(yaw) * Math.cos(pitch), cam.position.y - Math.sin(pitch), cam.position.z - Math.cos(yaw) * Math.cos(pitch));
      else cam.lookAt(P.x, P.y + 1.2, P.z);
      if (roule && roule.t < 0.6) { // la caméra glisse de la voiture vers le joueur, sans à-coup
        const u = roule.t / 0.6, doux = u * u * (3 - 2 * u);
        cam.position.lerpVectors(new THREE.Vector3(P.x, P.y, P.z).add(roule.recul), cam.position.clone(), doux);
        cam.lookAt(P.x, P.y + 1.2, P.z);
        cam.fov = REG.fov + roule.fov * (1 - doux); cam.updateProjectionMatrix();
      }
      flightUi();
      if (ride) { // caméra qui suit avec un léger retard, s'incline dans les virages et s'ouvre avec la vitesse
        const k = Math.min(1, dt * 4);
        camRy += Math.atan2(Math.sin(P.ry - camRy), Math.cos(P.ry - camRy)) * k; camP += (jp - camP) * k;
        const back = (ride.userData.liner ? 55 : ride.userData.heli ? 21 : 13) + Math.abs(speed3) * 0.05, fx3 = Math.sin(camRy) * Math.cos(camP), fz3 = Math.cos(camRy) * Math.cos(camP), fy3 = Math.sin(camP);
        cam.position.set(P.x - fx3 * back, Math.max(floorAt(P.x - fx3 * back, P.z - fz3 * back) + 0.8, P.y + 4 - fy3 * back), P.z - fz3 * back); cam.lookAt(P.x + fx3 * 6, P.y + 1.5 + fy3 * 6 - Math.max(0, Math.min(P.y, 150)) * 0.05, P.z + fz3 * 6); // plus haut = on regarde un peu vers le sol
        if (orbX || orbY) orbite(camRy + orbX, back, 4, camP);
        else if (REG.inclinaison) cam.rotateZ(-roll * 0.35);
        cam.fov = REG.fov + Math.abs(speed3) * 0.18; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
        lock = findLock();
        const aimAt = lock ? lock.clone().setY(lock.y + 1) : new THREE.Vector3(P.x + Math.sin(P.ry) * Math.cos(jp) * 60, P.y + 1 + Math.sin(jp) * 60, P.z + Math.cos(P.ry) * Math.cos(jp) * 60);
        aimAt.project(cam);
        cross.style.display = aimAt.z < 1 ? "block" : "none"; cross.style.left = (aimAt.x + 1) * 50 + "%"; cross.style.top = (1 - aimAt.y) * 50 + "%"; cross.style.borderColor = lock ? "#ff2b2b" : "#fff";
        hud.textContent = `${Math.round(Math.abs(speed3) * 6)} km/h · ${Math.round(P.y - SEA)} m${ride.userData.side ? (ride.userData.heli ? " · ROTOR ABÎMÉ" : " · AILE CASSÉE") : ""}`;
      }
      const auto = trafic.voiture;
      cascades(dt, auto);
      if (!!auto !== autoUi) {
        autoUi = !!auto; orbX = orbY = 0;
        jumpB.textContent = auto ? "GAZ" : "SAUT"; brakeB.textContent = ride?.userData.heli ? "DESC." : "FREIN"; brakeB.style.display = hud.style.display = auto || ride ? "block" : "none";
        punchB.style.display = armB.style.display = auto ? "none" : ""; klaxonB.style.display = auto ? "block" : "none"; aimB.style.display = auto || ride ? "none" : "";
        if (!auto) braking = gas = false;
      }
      if (!auto) camY = null;
      if (auto) { // caméra derrière la voiture
        camRy += Math.atan2(Math.sin((auto.cap ?? P.ry) - camRy), Math.cos((auto.cap ?? P.ry) - camRy)) * Math.min(1, dt * 4);
        const back = 9 + Math.abs(auto.v) * 0.08, haut = 3.8, x = P.x - Math.sin(camRy) * back, z = P.z - Math.cos(camRy) * back;
        if (camY === null) { camY = P.y; camLift = 0; }
        camY += (P.y - camY) * Math.min(1, dt * 4);
        camY = Math.max(P.y - 2.5, Math.min(P.y + 2.5, camY)); // en chute, la caméra suit sans jamais sauter
        // si le sol est plus haut que la caméra (bord de falaise), elle monte puis redescend en douceur
        camLift = Math.max(floorAt(x, z, camY + haut) + 0.8 - (camY + haut), camLift * Math.exp(-dt * 5), 0);
        cam.position.set(x, camY + haut + camLift, z); cam.lookAt(P.x, (camY + P.y) / 2 + 1.3, P.z);
        if (orbX || orbY) orbite(camRy + orbX, back, haut, 0);
        cam.fov = REG.fov + Math.abs(auto.v) * 0.3; cam.updateProjectionMatrix();
        cross.style.display = "none"; hud.textContent = `${Math.round(Math.abs(auto.v) * 3.6)} km/h · état ${Math.max(0, Math.ceil(trafic.sante(auto.cle)))} %`;
      }
      const conduite = !ride && !roule && (auto ? ko <= 0 : !near() && !climb && ko <= 0 && !!trafic.proche(P));
      jetB.style.display = (ride ? canExit() : auto ? conduite : !roule && (!!near() || conduite)) ? "block" : "none";
      jetB.textContent = auto && (Math.abs(auto.v) >= 5 || auto.enAir) ? "Sauter (E)" : ride || auto ? "Descendre (E)" : near() ? "Piloter (E)" : "Conduire (E)";
      if (!REG.secousses) shake = 0;
      if (shake > 0) { cam.position.x += (Math.random() - 0.5) * shake * 0.9; cam.position.y += (Math.random() - 0.5) * shake * 0.9; shake = Math.max(0, shake - dt * 1.8); }
      cam.updateMatrixWorld();
      voile.style.display = cam.position.y < SEA ? "block" : "none";
      sons.ecoute(cam); sons.moteurs([...jets, ...trafic.moteurs]); extras(dt, now); sonner(now, auto);
      resize();
      gps.update(now, ride ? Math.abs(speed3) : auto ? Math.abs(auto.v) : 0);
      adherence = plus.maj(dt, now);
      sons.ambiance(ciel.uniforms.jour.value, meteoType);
      { // rôle ❤️ : traînée de cœurs derrière lele
        const U = scene.userData, t = performance.now();
        if (!U.coeurs) { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"); g.font = "48px serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("❤️", 32, 34);
          U.coeurs = []; U.matCoeur = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }); U.avant = new Map(); U.prochain = 0; }
        if (t > U.prochain) { U.prochain = t + 140;
          const qui = [...remotes.values()].filter(q => q.love && q.root.visible).map(q => [q, q.root.position]);
          if (String(net.name || "").trim().toLowerCase() === "lele") qui.push(["moi", P]);
          for (const [k, p] of qui) { const a = U.avant.get(k); U.avant.set(k, [p.x, p.y, p.z]);
            if (!a || Math.hypot(p.x - a[0], p.y - a[1], p.z - a[2]) < 0.25) continue; // seulement en mouvement
            const s = new THREE.Sprite(U.matCoeur); s.position.set(a[0], a[1] + 0.7, a[2]); s.scale.set(0.6, 0.6, 1); scene.add(s); U.coeurs.push([s, t]); } }
        U.coeurs = U.coeurs.filter(([s, ne]) => { const v = (t - ne) / 1500; if (v >= 1) { scene.remove(s); return false; } s.position.y += 0.012; s.scale.setScalar(0.6 * (1 - v)); return true; });
      }
      histoire.maj(dt);
      ruines.maj(dt);
      police.maj(dt);
      animation((Date.now() + skew) / 1000);
      for (const g of scene.userData.avions || []) if (g.userData.train) g.userData.train.visible = g.userData.liner ? g.userData.gear !== false : g.position.y < 40; // train rentré en vol
      renderer.render(scene, cam);
    };
    pret = true; octets.clear();
    msg.textContent += " · P : réglages";
    console.info(`[STA III] prêt en ${((performance.now() - t0) / 1000).toFixed(1)} s (${etapes.join(" · ")})`);
    requestAnimationFrame(loop);
  } catch (e) { console.warn("[STA III]", e); msg.textContent = "Chargement impossible : " + (e && e.message || "erreur réseau"); }
}

