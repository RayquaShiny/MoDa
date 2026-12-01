/* MoDa : Highway Builder (solo, 3D). Dégage une montagne de blocs pour faire passer l'autoroute.
   Dessiné avec Three.js (chargé à la demande depuis cdnjs, mis en cache par sw.js).
   Sauvegarde : localStorage (instantané, hors ligne) + users/<uid>/highway (autre appareil). */
import * as C from "./highwaycore.js";

const THREE_URL = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";
let thP = null;
const loadThree = () => window.THREE ? Promise.resolve(window.THREE) : thP || (thP = new Promise((ok, ko) => {
  const s = document.createElement("script");
  s.src = THREE_URL; s.onload = () => ok(window.THREE);
  s.onerror = () => { thP = null; ko(new Error("three")); };
  document.head.appendChild(s);
}));

const CSS = `
body[data-g=highway] #cv,body[data-g=highway] #pad,body[data-g=highway] #gctl,body[data-g=highway] #score{display:none!important}
#hwcv{display:block;width:100%;aspect-ratio:800/560;border-radius:var(--r);background:#9fd8ff;touch-action:none;-webkit-user-select:none;user-select:none}
body.gm #hwcv{border-radius:0}
#hwui{position:absolute;inset:0;pointer-events:none;font-size:clamp(11px,1.9vw,15px);color:#fff;text-shadow:0 1px 4px #000a}
#hwui button{pointer-events:auto}
.hwhud{position:absolute;left:8px;right:8px;top:6px;display:flex;flex-direction:column;gap:4px;align-items:flex-start}
.hwm{font:800 clamp(18px,3.6vw,28px) 'Bricolage Grotesque',sans-serif;background:#0008;padding:2px 12px;border-radius:12px}
.hwi{background:#0007;padding:2px 10px;border-radius:10px}
.hwbar{position:relative;width:min(340px,70%);height:18px;border-radius:9px;background:#0009;overflow:hidden}
.hwbar i{position:absolute;left:0;top:0;bottom:0;width:0;background:linear-gradient(90deg,#ffd23f,#ff9f1c);transition:width .3s}
.hwbar span{position:absolute;inset:0;text-align:center;font-weight:700;font-size:.9em;line-height:18px}
.hwbtns{position:absolute;right:8px;top:6px;display:flex;gap:6px}
.hwbtns button{min-width:40px;padding:6px 10px;font-size:1em}
.hwpanel{position:absolute;left:0;right:0;bottom:0;height:52%;background:#14102bf0;border-top:2px solid var(--s2);border-radius:14px 14px 0 0;display:flex;flex-direction:column;pointer-events:auto;text-shadow:none;touch-action:pan-y}
.hwtabs{display:flex;gap:4px;padding:6px 8px 0;flex-wrap:wrap}.hwtabs button{padding:5px 9px;font-size:.95em}.hwtabs button.on{background:var(--a);color:var(--on-a)}
.hwlist{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:6px 8px 10px;display:flex;flex-direction:column;gap:6px;-webkit-overflow-scrolling:touch}
.hwr{display:flex;align-items:center;justify-content:space-between;gap:8px;background:var(--s1);border-radius:12px;padding:8px 10px}
.hwr small{color:var(--mute);display:block}.hwr button{white-space:nowrap;flex:none;min-width:84px}
.hwbulk{display:flex;gap:6px;align-items:center}
.hwbulk button{padding:3px 10px;font-size:.9em}.hwbulk button.on{background:var(--b);color:var(--on-b)}
.hwdone{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;background:#000b;text-align:center;padding:16px;pointer-events:auto}
.hwdone b{font:800 clamp(22px,5vw,38px) 'Bricolage Grotesque',sans-serif}
.hwft{position:absolute;pointer-events:none;font:800 1.05em 'Bricolage Grotesque',sans-serif;color:#ffe066;text-shadow:0 1px 3px #000;transform:translate(-50%,-50%);animation:hwf .9s ease-out forwards;white-space:nowrap}
@keyframes hwf{to{opacity:0;margin-top:-34px}}
`;

export function createHighwayClient(env) {
  const $ = env.$;
  let alive = false, s = null, uid = "", raf = 0, cleanup = null;

  const LK = u => "moda.highway." + u;
  const within = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r(null), ms))]);

  async function loadSave() {
    let loc = null, rem = null;
    try { loc = JSON.parse(localStorage.getItem(LK(uid)) || "null"); } catch { }
    try { const r = await within(env.get(env.R(`users/${uid}/highway`)), 4000); rem = r && r.val ? r.val() : null; } catch { }
    const a = loc ? C.clean(loc) : null, b = rem ? C.clean(rem) : null;
    if (a && b) return (b.stars > a.stars || (b.stars === a.stars && (b.total > a.total || (b.total === a.total && b.t > a.t)))) ? b : a;
    return a || b || C.newSave();
  }
  function save() {
    if (!s || !uid) return Promise.resolve();
    s.t = Date.now();
    const p = C.pack(s);
    try { localStorage.setItem(LK(uid), JSON.stringify(p)); } catch { }
    return env.set(env.R(`users/${uid}/highway`), p).catch(() => { });
  }

  function enter() {
    const me = env.getMe();
    uid = me.uid; alive = true;
    const gw = $("gw");
    if (!document.getElementById("hwstyle")) { const st = document.createElement("style"); st.id = "hwstyle"; st.textContent = CSS; document.head.appendChild(st); }
    const canvas = document.createElement("canvas"); canvas.id = "hwcv"; gw.insertBefore(canvas, gw.firstChild);
    const ui = document.createElement("div"); ui.id = "hwui"; gw.appendChild(ui);
    $("ghelp").textContent = "Appuie ou maintiens sur la montagne pour creuser · Deux doigts (ou clic droit) : tourner la vue · Pince ou molette : zoom · 🛒 : boutique (outils, ouvriers, machines)";
    ui.innerHTML = '<div class="hwhud"><div class="hwm">💰 <span id="hwMoney">0</span></div><div class="hwi" id="hwInfo"></div><div class="hwbar"><i id="hwFill"></i><span id="hwKm"></span></div></div>' +
      '<div class="hwbtns"><button class="alt mini" id="hwL" aria-label="Tourner à gauche">⟲</button><button class="alt mini" id="hwR" aria-label="Tourner à droite">⟳</button><button class="alt mini" id="hwShop" aria-label="Boutique">🛒</button></div>';
    ui.insertAdjacentHTML("beforeend", '<div class="hwdone" id="hwLoad"><b>🏗️ Chargement du chantier…</b></div>');
    try { env.played("highway", true); } catch { }

    let stop = false, rendererRef = null, offList = [];
    cleanup = () => { stop = true; alive = false; cancelAnimationFrame(raf); offList.forEach(f => { try { f(); } catch { } }); save(); try { rendererRef && rendererRef.dispose(); } catch { } canvas.remove(); ui.remove(); };

    Promise.all([loadThree(), loadSave()]).then(([THREE, sv]) => { if (!stop) run(THREE, sv); }).catch(() => {
      const l = ui.querySelector("#hwLoad");
      if (l) l.innerHTML = "<b>⚠️ Impossible de charger la 3D</b><span>Vérifie ta connexion puis relance le jeu.</span>";
    });

    function run(THREE, sv) {
      s = sv;
      const { GRID, MAXH } = C;
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
      rendererRef = renderer;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x9fd8ff);
      scene.fog = new THREE.Fog(0x9fd8ff, 70, 140);
      const cam = new THREE.PerspectiveCamera(45, 800 / 560, 0.5, 300);
      scene.add(new THREE.HemisphereLight(0xffffff, 0x6a8a5a, 0.85));
      const sun = new THREE.DirectionalLight(0xfff2d6, 0.9); sun.position.set(-20, 40, 25); scene.add(sun);
      const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), new THREE.MeshLambertMaterial({ color: 0x5c9a52 }));
      ground.rotation.x = -Math.PI / 2; scene.add(ground);
      const dirt = new THREE.Mesh(new THREE.CircleGeometry(GRID * 0.62, 40), new THREE.MeshLambertMaterial({ color: 0x7a5a38 }));
      dirt.rotation.x = -Math.PI / 2; dirt.position.y = 0.02; scene.add(dirt);

      // ---------- montagne ----------
      const dummy = new THREE.Object3D();
      let mesh = null, ids = null, ix, iz, iy, it, hp, N = 0, dirty = false;
      const off = GRID / 2 - 0.5;
      const hide = i => { dummy.position.set(0, -500, 0); dummy.scale.set(0, 0, 0); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); dirty = true; };
      function build() {
        if (mesh) { scene.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); mesh.dispose && mesh.dispose(); }
        const tier = s.tier, list = [];
        ids = new Int32Array(GRID * GRID * MAXH).fill(-1);
        for (let z = 0; z < GRID; z++) for (let x = 0; x < GRID; x++) { const h0 = C.initH(x, z, tier); for (let y = 0; y < h0; y++) list.push([x, z, y]); }
        N = list.length; ix = new Uint8Array(N); iz = new Uint8Array(N); iy = new Uint8Array(N); it = new Uint8Array(N); hp = new Float32Array(N);
        mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff }), N);
        mesh.frustumCulled = false;
        const col = new THREE.Color();
        list.forEach(([x, z, y], i) => {
          ix[i] = x; iz[i] = z; iy[i] = y; ids[(z * GRID + x) * MAXH + y] = i;
          const t = C.blockType(x, z, y, tier); it[i] = t; hp[i] = C.hpOf(x, z, y, tier);
          col.setHex(C.BLOCKS[t].c);
          const v = 0.86 + ((x * 7 + z * 13 + y * 5) % 9) * 0.02; col.multiplyScalar(v);
          mesh.setColorAt(i, col);
          if (y >= s.heights[z * GRID + x]) hide(i);
          else { dummy.position.set(x - off, y + 0.5, z - off); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); }
        });
        mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        scene.add(mesh);
        buildRoad(); buildCrew();
      }

      // ---------- route et voitures ----------
      const roadG = new THREE.Group(); scene.add(roadG);
      const SEC = 12, SL = (GRID + 8) / SEC, RZ = GRID / 2 + 4.5;
      const road = [];
      {
        const am = new THREE.MeshLambertMaterial({ color: 0x3a3d46 }), lm = new THREE.MeshLambertMaterial({ color: 0xf2f2f2 }), gm = new THREE.MeshLambertMaterial({ color: 0x8a7a55 });
        for (let i = 0; i < SEC; i++) {
          const x = -(GRID + 8) / 2 + (i + 0.5) * SL;
          const g = new THREE.Mesh(new THREE.BoxGeometry(SL, 0.05, 4.6), gm); g.position.set(x, 0.03, RZ); roadG.add(g);
          const a = new THREE.Mesh(new THREE.BoxGeometry(SL, 0.25, 4.6), am); a.position.set(x, 0.14, RZ); a.visible = false; roadG.add(a);
          const l = new THREE.Mesh(new THREE.BoxGeometry(SL * 0.5, 0.02, 0.14), lm); l.position.set(x, 0.28, RZ); l.visible = false; roadG.add(l);
          road.push({ a, l });
        }
      }
      const cars = [];
      {
        const cc = [0xff4d6d, 0x3ec6ff, 0xffd23f, 0x7bff7b, 0xffffff, 0xb48cff];
        cc.forEach((c, i) => {
          const g = new THREE.Group();
          const b = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.45, 0.8), new THREE.MeshLambertMaterial({ color: c })); b.position.y = 0.45;
          const t = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.35, 0.7), new THREE.MeshLambertMaterial({ color: 0x1b2230 })); t.position.set(-0.1, 0.8, 0);
          g.add(b, t); g.visible = false; scene.add(g);
          cars.push({ g, x: Math.random() * 20 - 10, sp: (4 + Math.random() * 3) * (i % 2 ? 1 : -1), z: RZ + (i % 2 ? 0.9 : -0.9) });
        });
      }
      let shown = -1;
      function buildRoad() {
        const n = Math.floor(C.progress(s) * SEC + 1e-6);
        if (n === shown) return; shown = n;
        road.forEach((r, i) => { r.a.visible = r.l.visible = i < n; });
        cars.forEach((c, i) => { c.g.visible = n > 0 && i < Math.min(cars.length, 1 + n); });
      }

      // ---------- équipe (décor) ----------
      const crewG = new THREE.Group(); scene.add(crewG);
      let crew = [], crewKey = "";
      function buildCrew() {
        const w = C.owned(s, 0) + C.owned(s, 1), m = C.owned(s, 2) + C.owned(s, 3) + C.owned(s, 4), a = C.owned(s, 5) + C.owned(s, 6) + C.owned(s, 7);
        const nw = Math.min(10, w ? 1 + Math.floor(Math.log2(w + 1)) : 0), nm = Math.min(5, m ? 1 + Math.floor(Math.log2(m + 1) / 1.5) : 0), na = Math.min(3, a);
        const key = nw + "," + nm + "," + na; if (key === crewKey) return; crewKey = key;
        while (crewG.children.length) crewG.remove(crewG.children[0]); crew = [];
        const R = GRID / 2 + 1.6;
        for (let i = 0; i < nw; i++) {
          const g = new THREE.Group();
          const b = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.8, 0.4), new THREE.MeshLambertMaterial({ color: 0xff8a1c })); b.position.y = 0.4;
          const hd = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshLambertMaterial({ color: 0xffd23f })); hd.position.y = 0.95;
          g.add(b, hd); crewG.add(g); crew.push({ g, a: i / Math.max(1, nw) * 6.283, sp: 0.07 + (i % 3) * 0.02, r: R });
        }
        for (let i = 0; i < nm; i++) {
          const g = new THREE.Group();
          const b = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.9, 1.1), new THREE.MeshLambertMaterial({ color: 0xffc400 })); b.position.y = 0.7;
          const sc = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 1.1), new THREE.MeshLambertMaterial({ color: 0x555a66 })); sc.position.set(1.0, 0.35, 0);
          g.add(b, sc); crewG.add(g); crew.push({ g, a: 3.14 + i * 1.3, sp: -0.045, r: R + 2.4, big: true });
        }
        for (let i = 0; i < na; i++) {   // automatisation : tours-foreuses lumineuses autour du chantier
          const g = new THREE.Group();
          const b = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 2.2, 10), new THREE.MeshLambertMaterial({ color: 0x3ee6c4, emissive: 0x0b6a58 })); b.position.y = 1.1;
          g.add(b); crewG.add(g); crew.push({ g, a: i * 2.1 + 0.5, sp: 0, r: R + 5 });
        }
      }

      // ---------- débris, textes flottants, sons ----------
      const dgeo = new THREE.BoxGeometry(0.3, 0.3, 0.3), dmat = C.BLOCKS.map(b => new THREE.MeshLambertMaterial({ color: b.c }));
      const deb = []; for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(dgeo, dmat[0]); m.visible = false; scene.add(m); deb.push({ m, v: new THREE.Vector3(), life: 0 }); }
      let debN = 0;
      const spawnDebris = (x, y, z, t) => {
        for (let k = 0; k < 3; k++) {
          const d = deb[debN++ % deb.length]; d.m.material = dmat[t]; d.m.position.set(x, y, z); d.m.visible = true; d.life = 0.7;
          d.v.set((Math.random() - 0.5) * 5, 3 + Math.random() * 3, (Math.random() - 0.5) * 5);
        }
      };
      const fts = []; let ftN = 0;
      const floatText = (wx, wy, wz, txt) => {
        if (fts.length > 14) return;
        const v = new THREE.Vector3(wx, wy, wz).project(cam);
        if (v.z > 1) return;
        const el = document.createElement("div"); el.className = "hwft"; el.textContent = txt;
        el.style.left = (v.x * 0.5 + 0.5) * 100 + "%"; el.style.top = (-v.y * 0.5 + 0.5) * 100 + "%";
        ui.appendChild(el); fts.push(el); ftN++;
        setTimeout(() => { el.remove(); const k = fts.indexOf(el); if (k >= 0) fts.splice(k, 1); }, 900);
      };
      let lastSnd = 0;
      const snd = (f, d = 0.05, vol = 0.05) => {
        const now = performance.now(); if (now - lastSnd < 70 || env.muted()) return; lastSnd = now;
        try { const ac = env.audio(), o = ac.createOscillator(), g = ac.createGain(); o.type = "square"; o.frequency.value = f; g.gain.value = vol; g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + d); o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + d); } catch { }
      };

      // ---------- creuser ----------
      function removeVisual(x, z, y, g, manual) {
        const i = ids[(z * GRID + x) * MAXH + y];
        if (i >= 0) { spawnDebris(x - off, y + 0.5, z - off, it[i]); hide(i); }
        if (manual && g) floatText(x - off, y + 1.2, z - off, "+" + C.fmt(g));
      }
      function hitCol(col, dmg) {
        let loops = 0;
        while (dmg > 0 && s.heights[col] > 0 && loops++ < 10) {
          const x = col % GRID, z = Math.floor(col / GRID), y = s.heights[col] - 1, i = ids[col * MAXH + y];
          if (i < 0) break;
          if (dmg >= hp[i]) { dmg -= hp[i]; const g = C.breakAt(s, x, z); removeVisual(x, z, y, g, true); snd(180 + Math.random() * 80); }
          else {
            hp[i] -= dmg; dmg = 0; snd(120, 0.03, 0.03);
            dummy.position.set(x - off, y + 0.5, z - off); const k = 0.9 + Math.random() * 0.1; dummy.scale.set(k, k, k); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); dirty = true;
            setTimeout(() => { if (mesh && s.heights[col] === y + 1) { dummy.scale.set(1, 1, 1); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); dirty = true; } }, 80);
          }
        }
        afterChange();
      }
      let completeShown = false;
      function afterChange() { if (!completeShown && C.blocksLeft(s) <= 0) { completeShown = true; showDone(); } }
      const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
      function pick(cx, cy) {
        const r = canvas.getBoundingClientRect();
        ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
        ray.setFromCamera(ndc, cam);
        const h = ray.intersectObject(mesh, false)[0];
        return h && h.instanceId != null ? iz[h.instanceId] * GRID + ix[h.instanceId] : -1;
      }
      let autoT = 0;
      function autoTick(dt) {
        const d = C.dps(s); if (d <= 0 || completeShown) return;
        autoT += dt; if (autoT < 0.2) return;
        const dmg = d * autoT; autoT = 0;
        let sum = 0, lx = 0, lz = 0, ly = 0;
        const n = C.autoDig(s, dmg, Math.random, 150, (x, z, y, g) => { removeVisual(x, z, y, g, false); sum += g; lx = x; lz = z; ly = y; });
        if (n) { if (sum > 0) floatText(lx - off, ly + 1.2, lz - off, "+" + C.fmt(sum)); snd(90 + Math.random() * 40, 0.03, 0.02); afterChange(); }
      }

      // ---------- caméra et commandes ----------
      let az = 0.6, el = 0.85, dist = 40;
      const tgt = new THREE.Vector3(0, 3, 2);
      const camUpdate = () => {
        el = Math.max(0.25, Math.min(1.35, el)); dist = Math.max(14, Math.min(80, dist));
        cam.position.set(tgt.x + dist * Math.cos(el) * Math.sin(az), tgt.y + dist * Math.sin(el), tgt.z + dist * Math.cos(el) * Math.cos(az));
        cam.lookAt(tgt);
      };
      const ptrs = new Map(); let digging = false, dPos = null, dT = 0, gest = null;
      const on = (t, ev, fn, o) => { t.addEventListener(ev, fn, o); offList.push(() => t.removeEventListener(ev, fn, o)); };
      on(canvas, "contextmenu", e => e.preventDefault());
      on(canvas, "pointerdown", e => {
        e.preventDefault(); try { canvas.setPointerCapture(e.pointerId); } catch { }
        ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, b: e.button });
        if (ptrs.size === 1 && e.button === 0 && !completeShown) { digging = true; dPos = { x: e.clientX, y: e.clientY }; dT = 0; const c = pick(e.clientX, e.clientY); if (c >= 0) hitCol(c, C.power(s)); }
        else { digging = false; gest = null; }
      });
      on(canvas, "pointermove", e => {
        const p = ptrs.get(e.pointerId); if (!p) return;
        const dx = e.clientX - p.x, dy = e.clientY - p.y;
        if (ptrs.size === 1) {
          if (p.b === 2 || p.b === 1) { az -= dx * 0.008; el += dy * 0.005; }
          else dPos = { x: e.clientX, y: e.clientY };
        } else if (ptrs.size === 2) {
          const o = [...ptrs.entries()].find(([k]) => k !== e.pointerId)[1];
          const d0 = Math.hypot(p.x - o.x, p.y - o.y), d1 = Math.hypot(e.clientX - o.x, e.clientY - o.y);
          az -= dx * 0.004; el += dy * 0.0025; dist *= d0 > 0 && d1 > 0 ? d0 / d1 : 1;
        }
        p.x = e.clientX; p.y = e.clientY;
      });
      const up = e => { ptrs.delete(e.pointerId); if (ptrs.size === 0) digging = false; };
      on(canvas, "pointerup", up); on(canvas, "pointercancel", up);
      on(canvas, "wheel", e => { e.preventDefault(); dist *= e.deltaY > 0 ? 1.08 : 0.925; }, { passive: false });
      let rot = 0;
      const rb = (id, v) => { const b = ui.querySelector(id); ["pointerdown"].forEach(t => on(b, t, () => { rot = v; })); ["pointerup", "pointerleave", "pointercancel"].forEach(t => on(b, t, () => { rot = 0; })); };
      rb("#hwL", -1); rb("#hwR", 1);

      // ---------- boutique ----------
      let tab = 0, bulk = 1, panelOpen = true;
      const panel = document.createElement("div"); panel.className = "hwpanel"; ui.appendChild(panel);
      const tabsEl = document.createElement("div"); tabsEl.className = "hwtabs";
      const listEl = document.createElement("div"); listEl.className = "hwlist";
      panel.append(tabsEl, listEl);
      const TABS = ["⛏️ Outils", "👷 Équipe", "🤖 Auto", "📊 Chantier"];
      TABS.forEach((n, i) => { const b = document.createElement("button"); b.className = "alt mini"; b.textContent = n; b.onclick = () => { tab = i; drawList(); }; tabsEl.appendChild(b); });
      const bl = document.createElement("div"); bl.className = "hwbulk"; bl.style.marginLeft = "auto";
      [[1, "×1"], [10, "×10"], [0, "Max"]].forEach(([v, t]) => { const b = document.createElement("button"); b.className = "alt mini"; b.textContent = t; b.onclick = () => { bulk = v; refresh(); }; b.dataset.v = v; bl.appendChild(b); });
      tabsEl.appendChild(bl);
      const bump = () => { snd(520, 0.08, 0.05); };
      function plan(id) {
        const saved = s.units[id] || 0, lim = bulk || 1e4; let k = 0, cost = 0;
        for (; k < lim; k++) { const c = C.unitCost(s, id); if (cost + c > s.money) break; cost += c; s.units[id] = (s.units[id] || 0) + 1; }
        s.units[id] = saved;
        if (k === 0) cost = C.unitCost(s, id);
        return { k, cost };
      }
      function buyUnit(id) {
        const p = plan(id); if (!p.k) return;
        s.money -= p.cost; s.units[id] = (s.units[id] || 0) + p.k; bump(); buildCrew(); save();
      }
      const nextMile = n => { const m = C.MILES.find(k => k > n); return m ? "×2 à " + m : "palier max"; };
      const rowsDef = {
        0: [
          () => { const nt = s.tool + 1 < C.TOOLS.length ? C.TOOLS[s.tool + 1] : null, cst = C.toolCost(s);
            return nt ? { html: `${nt.e} <b>${nt.n}</b><small>Puissance de base ${C.TOOLS[s.tool].p} → ${nt.p} · actuel : ${C.TOOLS[s.tool].e} ${C.TOOLS[s.tool].n}</small>`, btn: "💰 " + C.fmt(cst), can: s.money >= cst, buy: () => { s.money -= cst; s.tool++; bump(); save(); } }
              : { html: `${C.TOOLS[s.tool].e} <b>${C.TOOLS[s.tool].n}</b><small>Meilleur outil : maximum atteint</small>`, btn: "Max", can: false }; },
          () => { const cst = C.forceCost(s); return { html: `💪 <b>Force</b> niv. ${s.force}<small>Dégâts ×1,1 par niveau (coups et machines) · total ×${C.forceMult(s).toFixed(2)}</small>`, btn: "💰 " + C.fmt(cst), can: s.money >= cst, buy: () => { s.money -= cst; s.force++; bump(); save(); } }; },
          () => { const cst = C.sellCost(s); return { html: `💵 <b>Prix de vente</b> niv. ${s.sell}<small>Chaque bloc rapporte ×1,15 par niveau · total ×${C.sellMult(s).toFixed(2)}</small>`, btn: "💰 " + C.fmt(cst), can: s.money >= cst, buy: () => { s.money -= cst; s.sell++; bump(); save(); } }; }
        ]
      };
      const unitDef = id => () => {
        const u = C.UNITS[id], n = C.owned(s, id);
        if (!C.unlocked(s, u)) return { html: `🔒 <b>${u.n}</b><small>${u.lock === "prog" ? "Se débloque à 20 % de montagne dégagée" : "Se débloque après ta première autoroute terminée"}</small>`, btn: "🔒", can: false };
        const p = plan(id), each = u.d * C.mile(n || 1) * C.forceMult(s) * C.starMult(s);
        return { html: `${u.e} <b>${u.n}</b> × ${n}<small>${C.fmt(each)} dégâts/s chacun · ${C.fmt(C.unitDps(s, id) * C.forceMult(s) * C.starMult(s))}/s au total · ${nextMile(n)}</small>`, btn: (p.k > 1 ? "×" + p.k + " " : "") + "💰 " + C.fmt(p.cost), can: p.k > 0, buy: () => buyUnit(id) };
      };
      rowsDef[1] = [0, 1, 2, 3, 4].map(unitDef); rowsDef[2] = [5, 6, 7].map(unitDef);
      let rows = [], statEl = null;
      function drawList() {
        [...tabsEl.children].forEach((b, i) => { if (i < TABS.length) b.classList.toggle("on", i === tab); });
        bl.style.display = tab === 1 || tab === 2 ? "" : "none";
        listEl.textContent = ""; rows = []; statEl = null;
        if (tab === 3) { statEl = document.createElement("div"); statEl.className = "hwr"; statEl.style.display = "block"; listEl.appendChild(statEl); }
        else (rowsDef[tab] || []).forEach(def => {
          const d = document.createElement("div"); d.className = "hwr";
          const t = document.createElement("div"); const b = document.createElement("button");
          d.append(t, b); listEl.appendChild(d);
          let cur = null; b.onclick = () => { if (cur && cur.can && cur.buy) { cur.buy(); refresh(); } };
          rows.push({ t, b, def, set(o) { cur = o; } });
        });
        refresh();
      }
      function refresh() {
        [...bl.children].forEach(b => b.classList.toggle("on", +b.dataset.v === bulk));
        rows.forEach(r => { const o = r.def(); r.set(o); if (r.t._h !== o.html) { r.t.innerHTML = o.html; r.t._h = o.html; } r.b.textContent = o.btn; r.b.disabled = !o.can; });
        if (statEl) {
          const pr = C.progress(s);
          statEl.innerHTML = `<b>Chantier n°${s.tier + 1}</b> · autoroute : ${(pr * 12).toFixed(1)} / 12 km<br>Blocs restants : ${s.heights.reduce((a, b) => a + b, 0)}<br>Total gagné : 💰 ${C.fmt(s.total)}<br>Autoroutes terminées : ${s.done} · bonus permanent ×${C.starMult(s).toFixed(2)}<br><small>Hors-ligne, tes machines continuent jusqu'à 8 h à moitié de leur rythme.</small>`;
        }
        hud();
      }
      const hud = () => {
        const pr = C.progress(s);
        $("hwMoney").textContent = C.fmt(s.money);
        $("hwInfo").textContent = `⛏️ ${C.fmt(C.power(s))}/coup · 🤖 ${C.fmt(C.dps(s))}/s`;
        $("hwFill").style.width = pr * 100 + "%";
        $("hwKm").textContent = `🛣️ ${(pr * 12).toFixed(1)} km sur 12`;
      };
      ui.querySelector("#hwShop").onclick = () => { panelOpen = !panelOpen; panel.hidden = !panelOpen; };
      drawList();

      // ---------- fin de chantier / retour hors-ligne ----------
      function showDone() {
        save();
        const d = document.createElement("div"); d.className = "hwdone";
        d.innerHTML = `<b>🛣️ Autoroute terminée !</b><span>Le chantier n°${s.tier + 1} est fini. Le suivant est une montagne plus grosse, plus dure et qui rapporte plus, avec un bonus permanent de +25 % sur tout.</span>`;
        const b = document.createElement("button"); b.textContent = "🏗️ Nouveau chantier (+25 % permanent)";
        b.onclick = () => { s = C.rebirth(s); completeShown = false; build(); save(); d.remove(); drawList(); };
        d.appendChild(b); ui.appendChild(d);
      }
      const off0 = C.blocksLeft(s) > 0 ? C.offlineGain(s) : { sec: 0, money: 0, breaks: 0 };   // gain hors-ligne calculé AVANT de construire la montagne
      build();
      ui.querySelector("#hwLoad").remove();
      if (off0.sec > 0 && off0.money > 0) {
        const m = Math.floor(off0.sec / 60), d = document.createElement("div"); d.className = "hwdone";
        d.innerHTML = `<b>👷 Bon retour !</b><span>Pendant ton absence (${m >= 60 ? Math.floor(m / 60) + " h " + (m % 60) + " min" : m + " min"}), tes machines ont dégagé ${off0.breaks} blocs et gagné 💰 ${C.fmt(off0.money)}.</span>`;
        const b = document.createElement("button"); b.textContent = "Super !"; b.onclick = () => { d.remove(); };
        d.appendChild(b); ui.appendChild(d); save();
      }
      if (C.blocksLeft(s) <= 0) { completeShown = true; showDone(); }

      // ---------- boucle ----------
      let last = performance.now(), uiT = 0, svT = 0, W = 0, Hh = 0;
      function frame(now) {
        if (stop) return;
        raf = requestAnimationFrame(frame);
        const dt = Math.min(0.1, (now - last) / 1000); last = now;
        const w = canvas.clientWidth, hh = canvas.clientHeight;
        if (w && hh && (w !== W || hh !== Hh)) { W = w; Hh = hh; renderer.setSize(w, hh, false); cam.aspect = w / hh; cam.updateProjectionMatrix(); }
        if (rot) az += rot * dt * 1.4;
        if (digging && dPos && ptrs.size === 1 && !completeShown) { dT += dt; if (dT >= 0.11) { dT = 0; const c = pick(dPos.x, dPos.y); if (c >= 0) hitCol(c, C.power(s)); } }
        autoTick(dt);
        camUpdate();
        const t = now / 1000;
        crew.forEach((c, i) => {
          c.a += c.sp * dt; const x = Math.cos(c.a) * c.r, z = Math.sin(c.a) * c.r;
          c.g.position.set(x, c.big ? 0 : Math.abs(Math.sin(t * 6 + i)) * 0.15, z); c.g.rotation.y = -c.a + (c.sp < 0 ? 0 : Math.PI);
        });
        const n = Math.max(0, shown);
        cars.forEach(c => { if (!c.g.visible) return; const end = -(GRID + 8) / 2 + n * SL; c.x += c.sp * dt; const lo = -(GRID + 8) / 2; if (c.x > end) c.x = lo; if (c.x < lo) c.x = end; c.g.position.set(c.x, 0.27, c.z); c.g.rotation.y = c.sp > 0 ? 0 : Math.PI; });
        deb.forEach(d => { if (!d.m.visible) return; d.life -= dt; d.v.y -= 14 * dt; d.m.position.addScaledVector(d.v, dt); d.m.rotation.x += dt * 6; if (d.life <= 0 || d.m.position.y < 0) d.m.visible = false; });
        if (dirty && mesh) { mesh.instanceMatrix.needsUpdate = true; dirty = false; }
        uiT += dt; if (uiT > 0.25) { uiT = 0; buildRoad(); refresh(); }
        svT += dt; if (svT > 15) { svT = 0; save(); }
        renderer.render(scene, cam);
      }
      raf = requestAnimationFrame(frame);
      on(document, "visibilitychange", () => { if (document.hidden) save(); });
      on(window, "pagehide", () => save());
      on(window, "beforeunload", () => save());
    }
    return () => { if (cleanup) { cleanup(); cleanup = null; } s = null; };
  }

  return { enter, save: () => (alive ? save() : Promise.resolve()) };
}
