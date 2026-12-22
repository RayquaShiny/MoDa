/* MoDa : STA II, les petits détails qui font vrai.
   Rien ici ne touche au gameplay : sons synthétisés (aucun fichier à télécharger), animaux, traces, bulles.
   Tout est local à l'appareil (rien n'est envoyé à Firebase). */

const MUTE_KEY = "moda.sta2.son";
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[(Math.random() * a.length) | 0];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function createAmbiance(THREE, env) {
  const { scene, ui, on, boxes, inSea, typing, coarse, HALF, ISL, parks } = env;
  const dummy = new THREE.Object3D();
  let st = null, P = { x: 0, z: 0 }, tm = 0;

  // ================= sons =================
  let ac = null, master = null, noise = null, sea = null, engine = null, siren = null;
  let muted = false;
  try { muted = localStorage.getItem(MUTE_KEY) === "0"; } catch { }

  const gainTo = (dest, v) => { const g = ac.createGain(); g.gain.value = v; g.connect(dest); return g; };
  const filter = (type, f, dest) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = f; n.connect(dest); return n; };
  const loopNoise = (dest) => { const s = ac.createBufferSource(); s.buffer = noise; s.loop = true; s.connect(dest); s.start(); return s; };
  const initAudio = () => {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (ac || muted || !AC) { if (ac && !muted && ac.state === "suspended" && !document.hidden) ac.resume(); return; }
    ac = new AC();
    master = gainTo(ac.destination, 0.7);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // la mer : bruit filtré en continu
    { const g = gainTo(master, 0); loopNoise(filter("lowpass", 520, g)); sea = g; }
    // le moteur : deux oscillateurs graves
    { const g = gainTo(master, 0), lp = filter("lowpass", 420, g), o1 = ac.createOscillator(), o2 = ac.createOscillator();
      o1.type = "sawtooth"; o2.type = "square"; o1.frequency.value = 50; o2.frequency.value = 25; o1.connect(lp); o2.connect(lp); o1.start(); o2.start();
      engine = { g, lp, o1, o2 }; }
    // la sirène de police
    { const g = gainTo(master, 0), o = ac.createOscillator(); o.type = "triangle"; o.frequency.value = 700; o.connect(g); o.start(); siren = { g, o }; }
    if (ac.state === "suspended") ac.resume();
  };
  const set = (param, v, k) => param.setTargetAtTime(v, ac.currentTime, k || 0.1);
  const live = () => ac && !muted && ac.state === "running";
  // volume selon la distance au joueur
  const near = (x, z, max) => clamp(1 - Math.hypot(x - P.x, z - P.z) / max, 0, 1);
  const tone = (type, f0, f1, dur, vol, delay) => {
    if (!live() || vol <= 0.005) return;
    const t = ac.currentTime + (delay || 0), o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.03, dur / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
  };
  const burst = (type, f, dur, vol, delay) => {
    if (!live() || vol <= 0.005) return;
    const t = ac.currentTime + (delay || 0), s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise; fl.type = type; fl.frequency.value = f;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(master); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  };

  // bouton son + klaxon
  const btn = (css, label, title) => {
    const b = document.createElement("button"); b.textContent = label; b.setAttribute("aria-label", title); b.title = title;
    b.style.cssText = "position:absolute;width:44px;height:44px;border-radius:14px;border:1px solid #ffffff66;background:#10192de0;color:#fff;font-size:20px;padding:0;pointer-events:auto;cursor:pointer;touch-action:none;" + css;
    ui.insertBefore(b, ui.firstChild); return b;   // sous le téléphone et les dialogues
  };
  const sndB = btn("left:60px;top:118px", muted ? "🔇" : "🔊", "Son (M)");
  const hornB = btn("right:152px;bottom:104px;display:none", "📢", "Klaxon (H)");
  const toggle = () => {
    muted = !muted; sndB.textContent = muted ? "🔇" : "🔊";
    try { localStorage.setItem(MUTE_KEY, muted ? "0" : "1"); } catch { }
    if (muted) { if (ac) ac.suspend(); } else initAudio();
  };
  let hornT = 0;
  const horn = () => {
    if (!st || !st.drv || hornT > 0) return;
    hornT = 0.45; tone("square", 392, 390, 0.4, 0.12); tone("square", 494, 492, 0.4, 0.1);
    for (const k of st.peds) if (!k.dead && Math.hypot(k.x - P.x, k.z - P.z) < 9) { say(k, pick(["Ça va, ça va !", "Hé ho !", "Du calme !"])); }
    for (const p of pigeons) if (near(p.x, p.z, 16) > 0) flyOff(p);
  };
  on(sndB, "pointerdown", e => { e.preventDefault(); e.stopPropagation(); toggle(); });
  on(hornB, "pointerdown", e => { e.preventDefault(); e.stopPropagation(); initAudio(); horn(); });
  on(window, "pointerdown", initAudio);
  on(window, "keydown", e => {
    if (typing(e) || e.repeat) return;
    initAudio();
    if (e.code === "KeyH") horn(); else if (e.key === "m" || e.key === "M") toggle();
  });
  on(document, "visibilitychange", () => { if (!ac) return; if (document.hidden) ac.suspend(); else if (!muted) ac.resume(); });

  // ================= particules et traces (réserves fixes : la mémoire ne grossit jamais) =================
  const dot = (() => { const c = document.createElement("canvas"); c.width = c.height = 32; const g = c.getContext("2d"), r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, "#ffffffff"); r.addColorStop(1, "#ffffff00"); g.fillStyle = r; g.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
  const parts = [];
  for (let i = 0; i < 150; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, transparent: true, depthWrite: false })); s.visible = false; scene.add(s); parts.push({ s, l: 0, L: 1, vx: 0, vy: 0, vz: 0, g: 0, size: 1, grow: 0, op: 1 }); }
  let pi = 0;
  const emit = (x, y, z, col, size, life, vx, vy, vz, grav, grow, op) => {
    const p = parts[pi = (pi + 1) % parts.length];
    p.s.position.set(x, y, z); p.s.material.color.setHex(col); p.s.visible = true;
    Object.assign(p, { l: life, L: life, vx: vx || 0, vy: vy || 0, vz: vz || 0, g: grav || 0, size, grow: grow || 0, op: op === undefined ? 0.8 : op });
  };
  const decals = (n, geo, color, opacity) => {
    const m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }), n);
    m.frustumCulled = false; dummy.position.set(0, -50, 0); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix();
    for (let i = 0; i < n; i++) m.setMatrixAt(i, dummy.matrix);
    scene.add(m);
    let k = 0;
    return (x, y, z, rx, ry) => { dummy.position.set(x, y, z); dummy.rotation.set(rx, ry, 0, "YXZ"); dummy.scale.setScalar(1); dummy.updateMatrix(); m.setMatrixAt(k = (k + 1) % n, dummy.matrix); m.instanceMatrix.needsUpdate = true; };
  };
  const flat = (w, h) => { const g = new THREE.PlaneGeometry(w, h); g.rotateX(-Math.PI / 2); return g; };
  const footprint = decals(80, flat(0.16, 0.34), 0x6b5a32, 0.45);
  const skid = decals(240, flat(0.26, 0.75), 0x07080a, 0.22);
  const wetStep = decals(50, flat(0.17, 0.36), 0x141c26, 0.38);   // empreintes mouillées en sortant de l'eau
  const hole = decals(60, new THREE.CircleGeometry(0.09, 8), 0x0c0c0e, 0.85);
  // douilles
  const shells = [];
  { const g = new THREE.BoxGeometry(0.05, 0.05, 0.11), m = new THREE.MeshLambertMaterial({ color: 0xd9a93c });
    for (let i = 0; i < 30; i++) { const s = new THREE.Mesh(g, m); s.visible = false; scene.add(s); shells.push({ s, vx: 0, vy: 0, vz: 0, l: 0 }); } }
  let si = 0;
  // ronds dans l'eau
  const ripples = [];
  { const g = new THREE.RingGeometry(0.8, 1, 24); g.rotateX(-Math.PI / 2);
    for (let i = 0; i < 12; i++) { const r = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })); r.visible = false; scene.add(r); ripples.push({ r, l: 0 }); } }
  let ri = 0;
  const ripple = (x, z) => { const o = ripples[ri = (ri + 1) % ripples.length]; o.r.position.set(x, -0.45, z); o.r.visible = true; o.l = 1.4; };
  const splash = (x, z, n) => { for (let i = 0; i < n; i++) emit(x, -0.4, z, 0xdff4ff, rand(0.15, 0.4), rand(0.4, 0.9), rand(-2, 2), rand(2, 5), rand(-2, 2), 11, 0, 0.9); ripple(x, z); burst("lowpass", 1400, 0.5, 0.25); };

  // ================= animaux, bateaux, avion =================
  const lm = (c) => new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide });
  const bird = (body, wing, s) => {
    const g = new THREE.Group();
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), lm(body)); b.scale.set(1, 0.85, 1.9); g.add(b);
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), lm(body)); h.position.set(0, 0.12, 0.27); g.add(h);
    const bk = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.12, 5), lm(0xf0a020)); bk.position.set(0, 0.11, 0.39); bk.rotation.x = Math.PI / 2; g.add(bk);
    const wg = [-1, 1].map(sd => { const p = new THREE.Group(); p.position.set(sd * 0.1, 0.04, 0); const w = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.02, 0.24), lm(wing)); w.position.x = sd * 0.27; p.add(w); g.add(p); return p; });
    g.scale.setScalar(s); scene.add(g); return { g, wg };
  };
  const flap = (b, a) => { b.wg[0].rotation.z = -a; b.wg[1].rotation.z = a; };
  const gulls = [];
  for (let i = 0; i < 9; i++) gulls.push({ b: bird(0xf4f4f4, 0xb9c2cc, 1.6), r: rand(HALF - 8, ISL + 25), a: rand(0, 6.28), sp: rand(0.08, 0.16) * (i % 2 ? 1 : -1), y: rand(12, 30), ph: rand(0, 6) });
  const pigeons = [];
  for (const [px, pz] of parks) for (let i = 0; i < 7; i++) {
    const p = { b: bird(0x7d8494, 0x5b6170, 0.75), hx: px + rand(-2, 2) + (i < 4 ? 4 : -4), hz: pz + rand(-4, 4), x: 0, z: 0, y: 0.32, ry: rand(0, 6), mode: 0, t: rand(0, 3), vx: 0, vz: 0, walk: 0 };
    p.x = p.hx + rand(-1.5, 1.5); p.z = p.hz + rand(-1.5, 1.5); pigeons.push(p);
  }
  const flyOff = (p) => {
    if (p.mode) return;
    const a = Math.atan2(p.x - P.x, p.z - P.z) + rand(-0.8, 0.8);
    p.mode = 1; p.t = rand(7, 14); p.vx = Math.sin(a) * rand(4, 7); p.vz = Math.cos(a) * rand(4, 7); p.ry = a;
    burst("bandpass", 900, 0.35, 0.18 * near(p.x, p.z, 25));
  };
  const flies = [];
  for (const [px, pz] of parks) for (let i = 0; i < 6; i++) { const b = bird(pick([0xffd23a, 0xff7ab0, 0xffffff, 0x6ac8ff]), pick([0xffb020, 0xff5a96, 0xf2f2f2, 0x3aa0f0]), 0.22); flies.push({ b, x: px + rand(-8, 8), z: pz + rand(-8, 8), ph: rand(0, 20) }); }
  const boats = [];
  for (let i = 0; i < 4; i++) {
    const g = new THREE.Group(), add = (geo, c, x, y, z) => { const o = new THREE.Mesh(geo, lm(c)); o.position.set(x, y, z); g.add(o); return o; };
    add(new THREE.BoxGeometry(2.2, 1, 6), pick([0xb33a3a, 0x2c5f9e, 0xe8e2d0]), 0, 0.2, 0);
    add(new THREE.CylinderGeometry(0.09, 0.09, 6, 6), 0x6f522f, 0, 3.5, 0);
    add(new THREE.ConeGeometry(2, 4.8, 3), 0xfaf6ea, 0, 3.8, 0.2).scale.x = 0.06;
    scene.add(g); boats.push({ g, r: rand(125, 165), a: i * 1.6 + rand(0, 0.8), sp: rand(0.008, 0.016) * (i % 2 ? 1 : -1) });
  }
  const plane = new THREE.Group();
  { const m = new THREE.MeshBasicMaterial({ color: 0xf4f7fb, fog: false }), box = (w, h, d, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); plane.add(o); };
    box(1, 1, 9, 0, 0, 0); box(11, 0.2, 1.8, 0, 0, 0.3); box(4, 0.2, 1, 0, 0, -4); box(0.2, 1.8, 1.2, 0, 1, -4);
    const trail = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 60), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, fog: false, depthWrite: false })); trail.position.z = -36; plane.add(trail);
    scene.add(plane); }
  let planeX = -140;

  // ================= petits détails (rien d'utile, tout pour le réalisme) =================
  // crabes : ils trottinent de côté sur le sable et filent se cacher quand on approche
  const crabs = [];
  {
    const bm = lm(0xd2562e), em = lm(0x15110e);
    const mk = (w, h, d, m, x, y, z, g) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); g.add(o); return o; };
    for (let i = 0; i < 7; i++) {
      const g = new THREE.Group(); mk(0.2, 0.07, 0.14, bm, 0, 0.06, 0, g);
      const claws = [-1, 1].map(sd => mk(0.07, 0.05, 0.09, bm, sd * 0.13, 0.08, 0.1, g));
      for (const sd of [-1, 1]) mk(0.025, 0.05, 0.025, em, sd * 0.05, 0.12, 0.06, g);
      const s4 = i % 4, rad = rand(HALF + 6, ISL + 1), along = rand(-HALF * 0.8, HALF * 0.8);
      const x = s4 < 2 ? (s4 ? 1 : -1) * rad : along, z = s4 < 2 ? along : (s4 % 2 ? 1 : -1) * rad;
      g.position.set(x, -0.04, z); scene.add(g);
      crabs.push({ g, claws, x, z, mode: 0, t: rand(0, 2), sp: 0, dx: 0, dz: 1, ph: rand(0, 6) });
    }
  }
  // bouches d'égout : un peu de vapeur s'en échappe
  const vents = [];
  {
    const geo = new THREE.CircleGeometry(0.42, 14); geo.rotateX(-Math.PI / 2);
    const ring = new THREE.RingGeometry(0.42, 0.55, 14); ring.rotateX(-Math.PI / 2);
    const dm = new THREE.MeshBasicMaterial({ color: 0x1b1d20 }), rm = new THREE.MeshBasicMaterial({ color: 0x4a4e55 });
    for (const [i, j, ox, oz] of [[1, 1, 1.2, -1], [3, 2, -1, 1.2], [2, 3, 1, 1], [1, 3, -1.2, -1], [3, 0, 1.2, 1.2]]) {
      const x = (i - 2) * HALF / 2 + ox, z = (j - 2) * HALF / 2 + oz;
      const a = new THREE.Mesh(geo, dm), b = new THREE.Mesh(ring, rm); a.position.set(x, 0.03, z); b.position.set(x, 0.035, z); scene.add(a); scene.add(b);
      vents.push({ x, z, t: rand(0, 2) });
    }
  }
  // papiers qui volent au gré des rafales
  const litter = [];
  {
    const geo = new THREE.PlaneGeometry(0.28, 0.2), mat = new THREE.MeshLambertMaterial({ color: 0xf2efe6, side: THREE.DoubleSide });
    for (let i = 0; i < 7; i++) { const s = new THREE.Mesh(geo, mat); scene.add(s); litter.push({ s, x: 9999, z: 9999, y: 0.2, ph: rand(0, 6), sx: rand(-0.3, 0.3), sz: rand(-0.3, 0.3) }); }
  }
  // poissons qui sautent au large
  const fishes = [];
  {
    const m = lm(0x9fb7c8);
    for (let i = 0; i < 2; i++) {
      const g = new THREE.Group(), b = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), m); b.scale.set(0.45, 0.5, 1.4); g.add(b);
      const t = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.18, 4), m); t.rotation.x = -Math.PI / 2; t.position.z = -0.28; g.add(t);
      g.rotation.order = "YXZ"; g.visible = false; scene.add(g); fishes.push({ g, on: false, x: 0, y: -0.5, z: 0, vx: 0, vy: 0, vz: 0 });
    }
  }
  // reflets du soleil sur l'eau
  const glints = [];
  for (let i = 0; i < 18; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    s.scale.setScalar(0.5); s.visible = false; scene.add(s); glints.push({ s, l: 0, L: 1 });
  }

  // ================= les passants parlent =================
  const texts = {}, bubbles = [];
  const bubbleMat = (t) => {
    if (texts[t]) return texts[t];
    const c = document.createElement("canvas"); c.width = 512; c.height = 96; const g = c.getContext("2d");
    g.font = "700 40px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    const w = Math.min(500, g.measureText(t).width + 44);
    g.fillStyle = "#ffffffee"; g.fillRect(256 - w / 2, 14, w, 68); g.fillStyle = "#14161c"; g.fillText(t, 256, 50);
    return texts[t] = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false });
  };
  for (let i = 0; i < 4; i++) { const s = new THREE.Sprite(); s.scale.set(3.4, 0.64, 1); s.visible = false; scene.add(s); bubbles.push({ s, k: null, l: 0 }); }
  const quiet = new WeakMap();   // chaque passant ne parle pas sans arrêt
  const say = (k, t) => {
    if ((quiet.get(k) || 0) > tm) return;
    const b = bubbles.find(o => o.l <= 0); if (!b) return;
    quiet.set(k, tm + rand(6, 12)); b.k = k; b.l = 2.4; b.s.material = bubbleMat(t); b.s.visible = true;
  };

  // ================= la nage : corps dans l'eau, crawl en avançant, surplace à l'arrêt =================
  // Les os sont orientés d'après des directions du monde : ça marche quel que soit le squelette du modèle.
  const WATER = -0.55;
  let swimW = 0, moveW = 0, stroke = 0, rig = null, headH = 1.55, gunsHidden = false;
  const posed = [];
  const findRig = (player) => {
    const found = {};
    player.traverse(o => {
      if (!o.isBone) return;
      const n = o.name.toLowerCase().replace(/mixamorig|[^a-z]/g, "");
      const is = (...l) => l.includes(n);
      if (is("upperarmr", "rightarm", "armr")) found.armR = found.armR || o;
      else if (is("upperarml", "leftarm", "arml")) found.armL = found.armL || o;
      else if (is("lowerarmr", "forearmr", "rightforearm")) found.foreR = found.foreR || o;
      else if (is("lowerarml", "forearml", "leftforearm")) found.foreL = found.foreL || o;
      else if (is("upperlegr", "uplegr", "rightupleg", "thighr")) found.legR = found.legR || o;
      else if (is("upperlegl", "uplegl", "leftupleg", "thighl")) found.legL = found.legL || o;
      else if (is("head")) found.head = found.head || o;
    });
    return found;
  };
  // à appeler AVANT l'animation du modèle : remet les os comme elle les avait laissés
  const restore = () => { for (const [bone, q] of posed) bone.quaternion.copy(q); posed.length = 0; };
  let V = null;
  const pointBone = (bone, x, y, z, w) => {
    const child = bone && (bone.children.find(c => c.isBone) || bone.children[0]);
    if (!child) return;
    V = V || { a: new THREE.Vector3(), b: new THREE.Vector3(), c: new THREE.Vector3(), q: new THREE.Quaternion(), w: new THREE.Quaternion(), p: new THREE.Quaternion() };
    posed.push([bone, bone.quaternion.clone()]);
    bone.updateWorldMatrix(true, true);
    bone.getWorldPosition(V.a); child.getWorldPosition(V.b);
    V.b.sub(V.a).normalize(); V.c.set(x, y, z).normalize();
    V.q.setFromUnitVectors(V.b, V.c);
    bone.getWorldQuaternion(V.w); V.w.premultiply(V.q);
    bone.parent.getWorldQuaternion(V.p); V.p.invert().multiply(V.w);
    bone.quaternion.slerp(V.p, w);
  };
  const swimPose = (dt, s, speed) => {
    const { player, pl, swimming, drv, dead } = s;
    const want = swimming && !drv && !dead ? 1 : 0;
    player.rotation.order = "YXZ";
    swimW = drv || dead ? 0 : clamp(swimW + (want ? 3 : -4) * dt, 0, 1);
    if (swimW <= 0) { if (gunsHidden) { gunsHidden = false; s.showGun(); } return; }
    for (const g of s.guns) if (g) g.visible = false;
    gunsHidden = true;
    // Le jeu joue déjà de vraies animations de nage (UAL : crawl à plat ventre / surplace) et cale la hauteur lui-même.
    // Dans ce cas on ne touche plus au modèle : l'ancienne pose procédurale (inclinaison du joueur jusqu'à 75°, hauteur,
    // bras et jambes forcés) s'ajoutait au crawl déjà couché et retournait le personnage : on ne voyait plus que les fesses.
    if (s.animSwim) { player.rotation.x = 0; player.rotation.z = 0; return; }
    if (!rig || !rig.armR) {
      rig = findRig(player);
      if (rig.head && swimW < 0.2) { player.updateWorldMatrix(true, true); const h = rig.head.getWorldPosition(new THREE.Vector3()).y - player.position.y; if (h > 0.8 && h < 2.5) headH = h; }
    }
    moveW += ((speed > 0.6 ? 1 : 0) - moveW) * Math.min(1, dt * 5);
    stroke += dt * (2 + moveW * 3.5);
    const k = swimW, m = moveW, tilt = 0.12 + 1.2 * m, st = Math.sin(tilt), ct = Math.cos(tilt);
    const fx = Math.sin(player.rotation.y), fz = Math.cos(player.rotation.y), rx = -fz, rz = fx;
    // hauteur : la tête reste juste au-dessus de l'eau, le reste est immergé
    const y = WATER + 0.1 - headH * ct + Math.sin(tm * 2.4) * 0.05;
    player.position.y += (y - player.position.y) * k;
    player.position.x -= fx * headH * 0.55 * st * k; player.position.z -= fz * headH * 0.55 * st * k;
    player.rotation.x = tilt * k;
    player.rotation.z = Math.sin(stroke) * 0.18 * m * k;   // roulis du crawl

    // modèle de secours (sans squelette)
    const a = stroke % (Math.PI * 2);
    pl.armR.rotation.x = -(m * a + (1 - m) * 1.2); pl.armL.rotation.x = -(m * (a + Math.PI) + (1 - m) * 1.2);
    pl.legR.rotation.x = Math.sin(stroke * 2) * 0.4; pl.legL.rotation.x = -pl.legR.rotation.x;

    for (const [sd, arm, fore, leg] of [[1, "armR", "foreR", "legR"], [-1, "armL", "foreL", "legL"]]) {
      const ph = stroke + (sd > 0 ? 0 : Math.PI), sc = Math.sin(stroke * 1.6 + sd);
      // bras : grand cercle devant / sous l'eau / derrière / au-dessus, ou godille sur les côtés à l'arrêt
      const dir = (lag, fwd) => {
        const c = Math.cos(ph - lag), v = Math.sin(ph - lag);
        return [m * (fx * c + rx * sd * 0.3) + (1 - m) * (rx * sd * (1 - fwd * 0.6) + fx * (fwd + sc * 0.45)),
          m * -v + (1 - m) * -0.25,
          m * (fz * c + rz * sd * 0.3) + (1 - m) * (rz * sd * (1 - fwd * 0.6) + fz * (fwd + sc * 0.45))];
      };
      pointBone(rig[arm], ...dir(0, 0.25), k);
      pointBone(rig[fore], ...dir(0.45, 0.8), k);
      // jambes : battements rapides en crawl, pédalage à l'arrêt
      const kick = Math.sin(stroke * 2 + (sd > 0 ? 0 : Math.PI)) * 0.35, ped = Math.sin(stroke * 1.4 + (sd > 0 ? 0 : Math.PI)) * 0.5 * (1 - m);
      pointBone(rig[leg], -fx * st + fx * ped + rx * sd * 0.12, -ct + kick * m, -fz * st + fz * ped + rz * sd * 0.12, k);
    }
  };

  // ================= mise à jour =================
  let lastX = null, lastZ = 0, stride = 0, foot = 1, wasSwim = false, ripT = 0, gullT = 4, chatT = 5, stepBy = 0, wasSunk = false, wet = 0, bubT = 0, dogT = rand(15, 35), ambT = rand(70, 140), fishT = 6;
  const carMem = new WeakMap();
  const update = (dt, s) => {
    st = s; P = s.P; tm += dt; hornT -= dt;
    const { drv, swimming, cars, peds, pcars, wanted } = s;
    const moved = lastX === null ? 0 : Math.hypot(P.x - lastX, P.z - lastZ), vx = P.x - (lastX === null ? P.x : lastX), vz = P.z - (lastX === null ? P.z : lastZ);
    lastX = P.x; lastZ = P.z;
    swimPose(dt, s, dt > 0 && moved < 1 ? moved / dt : 0);
    const sand = Math.max(Math.abs(P.x), Math.abs(P.z)) > HALF + 3;
    const hb = drv && coarse ? "block" : "none"; if (hornB.style.display !== hb) hornB.style.display = hb;

    // pas, empreintes, nage
    if (!drv && moved > 0 && moved < 1) {
      stride += moved;
      if (stride > (swimming ? 0.9 : 1.15)) {
        stride = 0; foot = -foot;
        if (swimming) { splash(P.x, P.z, 3); wet = 18; }
        else {
          const a = Math.atan2(vx, vz), px = P.x + Math.cos(a) * 0.15 * foot, pz = P.z - Math.sin(a) * 0.15 * foot;
          if (wet > 0) {   // il sort de l'eau : empreintes mouillées, gouttes, petit « floc »
            wet--; wetStep(px, sand ? -0.03 : 0.03, pz, 0, a);
            emit(P.x + rand(-0.2, 0.2), 0.6, P.z + rand(-0.2, 0.2), 0xcfe9ff, 0.1, 0.45, 0, 0, 0, 9, 0, 0.85);
            burst("lowpass", 900, 0.1, 0.1);
          } else if (sand) footprint(px, -0.035, pz, 0, a);
          if (sand) { burst("lowpass", 700, 0.13, 0.1); emit(P.x, 0.08, P.z, 0xe8d9a8, 0.3, 0.45, 0, 0.5, 0, 0, 1.2, 0.5); }
          else burst("bandpass", 1500 + foot * 200, 0.07, 0.09);
        }
      }
    }
    if (swimming && !wasSwim) splash(P.x, P.z, 18);
    wasSwim = swimming;
    if (swimming && (ripT -= dt) <= 0) { ripT = 0.6; ripple(P.x, P.z); }
    const sunk = !!(drv && (drv.fl || drv.sink > 0.15));
    if (sunk && !wasSunk) splash(drv.x, drv.z, 40);
    wasSunk = sunk;

    // voitures : feux stop, fumée, traces de pneus
    for (const c of cars.concat(pcars)) {
      if (c.on === false) continue;
      let mem = carMem.get(c);
      if (!mem) {
        const lamps = [-1, 1].map(sd => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: 0xff2015, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sp.userData.sta2Wheel = true; sp.position.set(sd * 0.62, 0.76, -2.3); sp.scale.setScalar(0.75); sp.visible = false; c.m.g.add(sp); return sp; });
        carMem.set(c, mem = { v: c.v, lamps, brake: 0, smoke: rand(0, 0.3), honk: 0 });
      }
      const dec = dt > 0 ? (Math.abs(mem.v) - Math.abs(c.v)) / dt : 0;
      mem.v = c.v; mem.honk -= dt;
      if (dec > 7) mem.brake = 0.25; else mem.brake -= dt;
      for (const l of mem.lamps) l.visible = mem.brake > 0 && !c.sink && !c.fl;
      if (c.sink || c.fl || Math.hypot(c.x - P.x, c.z - P.z) > 45) continue;
      const fx = Math.sin(c.h), fz = Math.cos(c.h), rx = fz, rz = -fx, running = c === drv || c.civ || c.ai;
      if (running && (mem.smoke -= dt) <= 0) {
        mem.smoke = Math.abs(c.v) < 2 ? 0.5 : 0.3;
        emit(c.x - fx * 2.3 + rx * 0.6, 0.4, c.z - fz * 2.3 + rz * 0.6, 0xaab0b8, 0.18, 0.5, -fx * 0.6, 0.4, -fz * 0.6, 0, 1, 0.12);
      }
      const speed = Math.abs(c.v), sliding = (speed > 11 && Math.abs(c.steer) > 0.55) || (mem.brake > 0 && speed > 9 && dec > 12);
      if (speed > 4 && Math.max(Math.abs(c.x), Math.abs(c.z)) > HALF + 3 && !inSea(c.x, c.z, 0) && ((mem.dust = (mem.dust || 0) - dt) <= 0)) {   // la plage : ça soulève du sable
        mem.dust = 0.12; emit(c.x - fx * 2, 0.15, c.z - fz * 2, 0xe3d3a0, 0.4, 0.55, rand(-0.4, 0.4), 0.8, rand(-0.4, 0.4), 0, 1.5, 0.22);
      }
      if (sliding && !inSea(c.x, c.z, -3)) {
        const y = Math.max(Math.abs(c.x), Math.abs(c.z)) > HALF + 3 ? -0.03 : 0.04;
        for (const sd of [-0.9, 0.9]) skid(c.x - fx * 1.35 + rx * sd, y, c.z - fz * 1.35 + rz * sd, 0, c.h);
        if (c === drv) { burst("bandpass", 2400, 0.09, 0.07); emit(c.x - fx * 1.6, 0.3, c.z - fz * 1.6, 0xd5d8dc, 0.45, 0.5, 0, 0.6, 0, 0, 2, 0.18); }
      }
    }

    // particules, douilles, ronds
    for (const p of parts) {
      if (p.l <= 0) continue;
      if ((p.l -= dt) <= 0) { p.s.visible = false; continue; }
      p.vy -= p.g * dt; p.s.position.x += p.vx * dt; p.s.position.y += p.vy * dt; p.s.position.z += p.vz * dt;
      p.s.scale.setScalar(p.size * (1 + p.grow * (1 - p.l / p.L))); p.s.material.opacity = p.op * Math.min(1, p.l / p.L * 1.5);
    }
    for (const c of shells) {
      if (c.l <= 0) continue;
      if ((c.l -= dt) <= 0) { c.s.visible = false; continue; }
      if (c.s.position.y > 0.19 || c.vy > 0) {
        c.vy -= 14 * dt; c.s.position.x += c.vx * dt; c.s.position.y += c.vy * dt; c.s.position.z += c.vz * dt; c.s.rotation.x += dt * 12; c.s.rotation.y += dt * 7;
        if (c.s.position.y <= 0.19) { c.s.position.y = 0.19; c.vy = 0; c.s.rotation.x = 0; tone("sine", 3200, 2600, 0.08, 0.04 * near(c.s.position.x, c.s.position.z, 15)); }
      }
    }
    for (const o of ripples) {
      if (o.l <= 0) continue;
      if ((o.l -= dt) <= 0) { o.r.visible = false; continue; }
      o.r.scale.setScalar(0.4 + (1.4 - o.l) * 1.8); o.r.material.opacity = 0.45 * o.l / 1.4;
    }

    // mouettes, pigeons, papillons
    for (const g of gulls) {
      g.a += g.sp * dt;
      g.b.g.position.set(Math.cos(g.a) * g.r, g.y + Math.sin(tm * 0.6 + g.ph) * 1.5, Math.sin(g.a) * g.r);
      g.b.g.rotation.y = g.sp > 0 ? -g.a : Math.PI - g.a;
      flap(g.b, Math.sin(tm * 6 + g.ph) * (Math.sin(tm * 0.5 + g.ph) > 0 ? 0.6 : 0.08));   // alterne battements et vol plané
    }
    if ((gullT -= dt) <= 0) {
      gullT = rand(4, 11);
      const v = 0.04 + 0.08 * clamp(Math.max(Math.abs(P.x), Math.abs(P.z)) / ISL, 0, 1);
      for (let i = 0, n = 2 + (Math.random() * 3 | 0); i < n; i++) tone("sawtooth", rand(1500, 1900), rand(850, 1100), 0.22, v * 0.6, i * 0.27);
    }
    for (const p of pigeons) {
      const g = p.b.g;
      if (p.mode === 0) {
        const danger = Math.hypot(p.x - P.x, p.z - P.z) < (drv ? 7 : 3) || (s.shooting && near(p.x, p.z, 30) > 0);
        if (danger) { flyOff(p); continue; }
        if ((p.t -= dt) <= 0) { p.t = rand(0.8, 3); p.walk = Math.random() < 0.5 ? 0 : 0.35; p.ry = Math.hypot(p.x - p.hx, p.z - p.hz) > 2.5 ? Math.atan2(p.hx - p.x, p.hz - p.z) : rand(0, 6.28); }
        p.x += Math.sin(p.ry) * p.walk * dt; p.z += Math.cos(p.ry) * p.walk * dt;
        g.rotation.x = !p.walk && Math.sin(tm * 7 + p.hx) > 0.3 ? 0.5 : 0;   // il picore
        flap(p.b, -1.35);
      } else {
        p.t -= dt; g.rotation.x = 0;
        if (p.t > 2) { p.y = Math.min(14, p.y + dt * 4); if (p.y > 9) { p.vx *= 1 - dt; p.vz *= 1 - dt; } p.x += p.vx * dt; p.z += p.vz * dt; }
        else {   // retour au sol
          const k = Math.min(1, dt * 2.2); p.x += (p.hx - p.x) * k; p.z += (p.hz - p.z) * k; p.y += (0.32 - p.y) * k;
          if (p.t <= 0) { p.mode = 0; p.y = 0.32; p.t = 1; p.walk = 0; }
        }
        flap(p.b, Math.sin(tm * 22 + p.hz) * 0.9);
      }
      g.position.set(p.x, p.y, p.z); g.rotation.y = p.ry;
    }
    for (const f of flies) {
      const t = tm * 0.5 + f.ph;
      f.b.g.position.set(f.x + Math.sin(t) * 1.8 + Math.sin(t * 2.7) * 0.5, 0.9 + Math.sin(t * 3.3) * 0.35, f.z + Math.cos(t * 1.3) * 1.8);
      f.b.g.rotation.y = t * 1.5; flap(f.b, Math.sin(tm * 18 + f.ph) * 1.1);
    }

    // bateaux et avion au loin
    for (const b of boats) {
      b.a += b.sp * dt;
      // l'île Aurore et son pont sont à l'est (angle 0) : arrivé près de ce secteur, le bateau fait demi-tour
      b.a = ((b.a % 6.2832) + 6.2832) % 6.2832;
      if (b.a < 0.75) { b.a = 0.75; b.sp = Math.abs(b.sp); } else if (b.a > 5.53) { b.a = 5.53; b.sp = -Math.abs(b.sp); }
      b.g.position.set(Math.cos(b.a) * b.r, -0.5 + Math.sin(tm + b.r) * 0.12, Math.sin(b.a) * b.r);
      b.g.rotation.set(0, b.sp > 0 ? -b.a : Math.PI - b.a, Math.sin(tm * 0.8 + b.r) * 0.05);
    }
    planeX += dt * 7; if (planeX > 190) planeX = -190;
    plane.position.set(planeX, 80, -110); plane.rotation.y = Math.PI / 2;

    // petits détails : crabes, vapeur, papiers, poissons, reflets
    for (const c of crabs) {
      if (c.mode === 2) { if (Math.hypot(c.x - P.x, c.z - P.z) > 12 && (c.t -= dt) <= 0) { c.mode = 0; c.g.visible = true; c.t = rand(1, 3); c.sp = 0; } continue; }
      const d = Math.hypot(c.x - P.x, c.z - P.z);
      if (c.mode === 0 && d < (drv ? 9 : 4.5)) { c.mode = 1; c.t = rand(1.2, 2); const a = Math.atan2(c.x - P.x, c.z - P.z) + rand(-0.6, 0.6); c.dx = Math.sin(a); c.dz = Math.cos(a); c.sp = 3.4; }
      else if ((c.t -= dt) <= 0) {
        if (c.mode === 1) { c.mode = 2; c.g.visible = false; c.t = rand(4, 8); continue; }   // il file dans son trou
        c.t = rand(0.6, 2.6); c.sp = Math.random() < 0.55 ? 0.5 : 0; const a = rand(0, 6.28); c.dx = Math.sin(a); c.dz = Math.cos(a);
      }
      c.x += c.dx * c.sp * dt; c.z += c.dz * c.sp * dt;
      if (Math.abs(c.x) > Math.abs(c.z)) { c.x = (c.x < 0 ? -1 : 1) * clamp(Math.abs(c.x), HALF + 5, ISL + 2); c.z = clamp(c.z, -HALF * 0.85, HALF * 0.85); }
      else { c.z = (c.z < 0 ? -1 : 1) * clamp(Math.abs(c.z), HALF + 5, ISL + 2); c.x = clamp(c.x, -HALF * 0.85, HALF * 0.85); }
      c.g.position.set(c.x, -0.04 + (c.sp > 0 ? Math.abs(Math.sin(tm * 18 + c.ph)) * 0.025 : 0), c.z);
      if (c.sp > 0) c.g.rotation.y = Math.atan2(c.dx, c.dz) + Math.PI / 2;   // il marche de côté
      for (const cl of c.claws) cl.rotation.y = c.sp > 0 ? Math.sin(tm * 16 + c.ph) * 0.35 : 0;
    }
    for (const v of vents) {
      if (Math.hypot(v.x - P.x, v.z - P.z) > 26) continue;
      if ((v.t -= dt) <= 0) { v.t = rand(0.5, 0.9); emit(v.x + rand(-0.1, 0.1), 0.1, v.z + rand(-0.1, 0.1), 0xffffff, 0.45, 2.4, 0.5 + rand(0, 0.3), 1.1, 0.2, 0, 3, 0.22); }
    }
    for (const L of litter) {
      const gust = 0.5 + 0.5 * Math.sin(tm * 0.35 + L.ph), sp = 0.6 + 3.2 * gust * gust;   // le vent souffle par rafales
      L.x += (sp * 0.9 + L.sx) * dt; L.z += (sp * 0.35 + L.sz) * dt; L.y = 0.15 + gust * Math.abs(Math.sin(tm * 2.6 + L.ph)) * 0.9;
      let bad = Math.hypot(L.x - P.x, L.z - P.z) > 38 || inSea(L.x, L.z, -2);
      if (!bad) for (const b of boxes) if (L.x > b.x0 - 0.2 && L.x < b.x1 + 0.2 && L.z > b.z0 - 0.2 && L.z < b.z1 + 0.2) { bad = true; break; }
      if (bad) { L.x = P.x - rand(10, 30); L.z = P.z + rand(-25, 25); }
      L.s.visible = !inSea(L.x, L.z, -2);
      L.s.position.set(L.x, L.y, L.z); L.s.rotation.set(tm * 3 * gust + L.ph, tm * 2 + L.ph, tm * 1.7 * gust);
    }
    if ((fishT -= dt) <= 0) {
      fishT = rand(7, 16); const f = fishes.find(o => !o.on);
      for (let n = 0; f && n < 8; n++) {
        const x = P.x + rand(-26, 26), z = P.z + rand(-26, 26); if (!inSea(x, z, 3)) continue;
        Object.assign(f, { on: true, x, z, y: -0.5, vx: rand(-1.6, 1.6), vz: rand(-1.6, 1.6), vy: rand(5, 7) }); f.g.visible = true; ripple(x, z); break;
      }
    }
    for (const f of fishes) {
      if (!f.on) continue;
      f.vy -= 14 * dt; f.x += f.vx * dt; f.z += f.vz * dt; f.y += f.vy * dt;
      f.g.position.set(f.x, f.y, f.z); f.g.rotation.y = Math.atan2(f.vx, f.vz); f.g.rotation.x = -clamp(Math.atan2(f.vy, Math.hypot(f.vx, f.vz) + 1), -1.2, 1.2);
      if (f.y < -0.5 && f.vy < 0) {
        f.on = false; f.g.visible = false;
        for (let i = 0; i < 5; i++) emit(f.x, -0.4, f.z, 0xdff4ff, rand(0.12, 0.3), rand(0.4, 0.8), rand(-1, 1), rand(1.5, 3.5), rand(-1, 1), 10, 0, 0.9);
        ripple(f.x, f.z); burst("lowpass", 1400, 0.3, 0.12 * near(f.x, f.z, 40));
      }
    }
    if (Math.random() < dt * 12) {
      const g = glints.find(o => o.l <= 0), x = P.x + rand(-30, 30), z = P.z + rand(-30, 30);
      if (g && inSea(x, z, 2)) { g.s.position.set(x, -0.45, z); g.l = g.L = rand(0.5, 1.2); g.s.visible = true; }
    }
    for (const g of glints) {
      if (g.l <= 0) continue;
      if ((g.l -= dt) <= 0) { g.s.visible = false; continue; }
      g.s.material.opacity = Math.sin(Math.PI * (1 - g.l / g.L)) * 0.9;
    }
    // bruits lointains : un chien qui aboie, parfois une ambulance
    if ((dogT -= dt) <= 0) { dogT = rand(18, 50); for (let i = 0, n = 2 + (Math.random() * 3 | 0); i < n; i++) { burst("bandpass", 650, 0.1, 0.05, i * 0.28); tone("sawtooth", 420, 260, 0.11, 0.03, i * 0.28); } }
    if ((ambT -= dt) <= 0) { ambT = rand(80, 160); if (wanted === 0) for (let k = 0; k < 6; k++) { tone("triangle", 880, 880, 0.35, 0.02, k * 0.7); tone("triangle", 660, 660, 0.35, 0.02, k * 0.7 + 0.35); } }
    // voiture qui coule : glouglou ; sous l'eau, tout est étouffé
    if (drv && drv.sink > 0.15 && (bubT -= dt) <= 0) { bubT = rand(0.15, 0.4); tone("sine", rand(250, 450), rand(600, 900), 0.12, 0.05); }

    // passants
    chatT -= dt;
    for (const k of peds) {
      if (k.dead) continue;
      const d = Math.hypot(k.x - P.x, k.z - P.z);
      if (d > 14) continue;
      if (k.flee > 0) say(k, pick(["Au secours !", "Courez !", "Appelez la police !"]));
      else if (!drv && d < 1.4) say(k, pick(["Hé, attention !", "Pardon…", "Regarde où tu vas !"]));
      else if (d < 7 && chatT <= 0) { chatT = rand(6, 11); say(k, swimming ? "Elle est bonne ?" : pick(["Belle journée !", "Je vais être en retard…", "Vivement le 25 !", "T’as vu les pigeons ?", "J’ai encore oublié mes clés.", "Salut !"])); }
    }
    for (const b of bubbles) {
      if (b.l <= 0) continue;
      b.l -= dt; if (b.l <= 0 || b.k.dead) { b.l = 0; b.s.visible = false; continue; }
      b.s.position.set(b.k.x, 2.55, b.k.z);
    }

    // sons continus
    if (live()) {
      const edge = clamp(Math.max(Math.abs(P.x), Math.abs(P.z)) / ISL, 0, 1.2);
      set(sea.gain, (0.02 + 0.16 * edge * edge) * (0.75 + 0.25 * Math.sin(tm * 0.9)), 0.3);
      const sp = drv && !drv.sink ? Math.abs(drv.v) : 0, flo = !!(drv && drv.fl), rpm = (45 + (sp % 8) * 6 + sp * 2.2) * (flo ? 0.8 + 0.5 * Math.random() : 1);   // à flot, le moteur tousse
      set(master.gain, ((drv && drv.sink > 1.2) || s.player.position.y < -2.5) ? 0.22 : 0.7, 0.12);   // « passages de vitesses »
      set(engine.g.gain, drv && !drv.sink ? (flo ? (Math.sin(tm * 21) > 0.2 ? 0.05 : 0.008) : 0.05 + sp * 0.002) : 0, 0.08); set(engine.o1.frequency, rpm, 0.06); set(engine.o2.frequency, rpm / 2, 0.06); set(engine.lp.frequency, 300 + sp * 30);
      let v = 0; if (wanted > 0) for (const c of pcars) if (c.on) v = Math.max(v, near(c.x, c.z, 70));
      set(siren.g.gain, v * 0.07); set(siren.o.frequency, Math.sin(tm * 3.4) > 0 ? 960 : 720, 0.02);
    }
  };

  return {
    update,
    restore,
    // un tir : détonation et douille
    shot(w, x, y, z, ry) {
      burst("lowpass", w === 3 ? 900 : 2200, w === 3 ? 0.35 : 0.14, w === 3 ? 0.5 : 0.3); tone("triangle", 180, 50, 0.12, 0.2);
      const c = shells[si = (si + 1) % shells.length]; c.s.position.set(x, y - 0.1, z); c.s.visible = true; c.l = 6;
      c.vx = Math.cos(ry) * -rand(1.5, 2.5); c.vz = Math.sin(ry) * rand(1.5, 2.5); c.vy = rand(1.5, 3);
    },
    // une balle qui touche un mur : impact et poussière
    impact(x, y, z) {
      for (const b of boxes) {
        if (b.x1 - b.x0 < 3 || y > b.h || x < b.x0 - 0.1 || x > b.x1 + 0.1 || z < b.z0 - 0.1 || z > b.z1 + 0.1) continue;
        const d = [Math.abs(x - b.x0), Math.abs(x - b.x1), Math.abs(z - b.z0), Math.abs(z - b.z1)], i = d.indexOf(Math.min(...d));
        const nx = i === 0 ? -1 : i === 1 ? 1 : 0, nz = i === 2 ? -1 : i === 3 ? 1 : 0;
        hole(i === 0 ? b.x0 - 0.03 : i === 1 ? b.x1 + 0.03 : x, y, i === 2 ? b.z0 - 0.03 : i === 3 ? b.z1 + 0.03 : z, 0, Math.atan2(nx, nz));
        for (let n = 0; n < 4; n++) emit(x + nx * 0.1, y, z + nz * 0.1, 0xc8c2b8, 0.2, 0.5, nx * rand(0.5, 2), rand(0, 1.5), nz * rand(0.5, 2), 6, 1.5, 0.7);
        return;
      }
    },
    // klaxon d'une voiture bloquée
    honk(c) {
      const mem = carMem.get(c); if (!mem || mem.honk > 0) return;
      mem.honk = rand(2.5, 4.5);
      const v = 0.11 * near(c.x, c.z, 40); tone("square", 370, 368, 0.18, v); tone("square", 370, 368, 0.4, v, 0.24);
    },
    dispose() { if (ac) { ac.close().catch(() => { }); ac = null; } }
  };
}
