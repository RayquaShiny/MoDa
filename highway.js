/* MoDa : Highway Builder (solo, 3D). Perce une montagne de blocs de part en part pour faire passer l'autoroute (vue à pied obligatoire).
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
#hwcv{display:block;width:100%;aspect-ratio:800/560;border-radius:var(--r);background:linear-gradient(180deg,#63b7f4 0%,#c9e8f7 65%,#7ba85b 100%);box-shadow:0 12px 35px #0005,inset 0 0 0 1px #ffffff55;touch-action:none;-webkit-user-select:none;user-select:none}
body.gm #hwcv{border-radius:0}
#hwui{position:absolute;inset:0;pointer-events:none;font-size:clamp(11px,1.9vw,15px);color:#fff;text-shadow:0 1px 4px #000a}
#hwui button{pointer-events:auto}
.hwhud{position:absolute;left:8px;right:8px;top:6px;display:flex;flex-direction:column;gap:4px;align-items:flex-start}
.hwm{font:800 clamp(18px,3.6vw,28px) 'Bricolage Grotesque',sans-serif;background:linear-gradient(135deg,#17263bef,#31445ddd);padding:4px 14px;border:1px solid #ffffff44;border-radius:13px;box-shadow:0 4px 16px #0005;backdrop-filter:blur(8px)}
.hwi{background:#17263bcc;padding:4px 11px;border:1px solid #ffffff33;border-radius:10px;backdrop-filter:blur(7px)}
.hwbar{position:relative;width:min(340px,70%);height:18px;border-radius:9px;background:#0009;overflow:hidden}
.hwbar i{position:absolute;left:0;top:0;bottom:0;width:0;background:linear-gradient(90deg,#ffd23f,#ff9f1c);transition:width .3s}
.hwbar span{position:absolute;inset:0;text-align:center;font-weight:700;font-size:.9em;line-height:18px}
.hwbtns{position:absolute;right:8px;top:6px;display:flex;gap:6px}
.hwbtns button{min-width:40px;padding:6px 10px;font-size:1em}
.hwpanel{position:absolute;left:0;right:0;bottom:0;height:52%;background:linear-gradient(160deg,#171d35f5,#101629f7);border-top:2px solid #7eb7d8;border-radius:18px 18px 0 0;box-shadow:0 -12px 35px #0006;display:flex;flex-direction:column;pointer-events:auto;text-shadow:none;touch-action:pan-y}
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
#hwWalkUI{position:absolute;inset:0;pointer-events:none;display:none}
#hwJoy{position:absolute;left:18px;bottom:22px;width:120px;height:120px;border-radius:50%;background:#0005;border:2px solid #fff6;pointer-events:auto;touch-action:none}
#hwKnob{position:absolute;left:50%;top:50%;width:52px;height:52px;border-radius:50%;background:#fffc;transform:translate(-50%,-50%);pointer-events:none}
#hwJump,#hwDig{position:absolute;bottom:26px;width:72px;height:72px;border-radius:50%;font-size:28px;pointer-events:auto;touch-action:none;padding:0}
#hwJump{right:18px}#hwDig{right:104px}
#hwCross{position:absolute;left:50%;top:50%;width:16px;height:16px;margin:-8px;border:2px solid #fff;border-radius:50%;opacity:.75}
#hwTip{position:absolute;left:50%;bottom:8px;transform:translateX(-50%);font-size:.8em;background:#0007;padding:2px 10px;border-radius:10px;white-space:nowrap}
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
    $("ghelp").textContent = "Joystick ou ZQSD / flèches : te déplacer · glisse pour regarder · ⛏️ ou E : creuser · ⬆️ ou Espace : sauter (×3) · Dégage le couloir doré pour que l'autoroute traverse la montagne d'un bout à l'autre · 🛒 : boutique";
    ui.innerHTML = '<div class="hwhud"><div class="hwm">💰 <span id="hwMoney">0</span></div><div class="hwi" id="hwInfo"></div><div class="hwbar"><i id="hwFill"></i><span id="hwKm"></span></div></div>' +
      '<div class="hwbtns"><button class="alt mini" id="hwShop" aria-label="Boutique">🛒</button></div>';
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
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.outputEncoding = THREE.sRGBEncoding || renderer.outputEncoding;
      renderer.toneMapping = THREE.ACESFilmicToneMapping || renderer.toneMapping;
      renderer.toneMappingExposure = 1.08;
      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x8bcaf1);
      scene.fog = new THREE.Fog(0xa9d7ed, 105, 190);
      const cam = new THREE.PerspectiveCamera(45, 800 / 560, 0.5, 300);
      scene.add(new THREE.HemisphereLight(0xeaf7ff, 0x526b43, 1.15));
      const sun = new THREE.DirectionalLight(0xffedc2, 1.35); sun.position.set(-28, 48, 22); scene.add(sun);
      const fill = new THREE.DirectionalLight(0xb9dcff, 0.38); fill.position.set(25, 18, -30); scene.add(fill);
      // Textures procédurales : aucun téléchargement d'images, donc chargement rapide et hors ligne.
      function makeTexture(base, seed, count, size = 256) {
        const c = document.createElement("canvas"); c.width = c.height = size;
        const g = c.getContext("2d"); g.fillStyle = base; g.fillRect(0, 0, size, size);
        let n = seed >>> 0; const rnd = () => { n = (n * 1664525 + 1013904223) >>> 0; return n / 4294967296; };
        for (let i = 0; i < count; i++) {
          const a = rnd(), x = rnd() * size, y = rnd() * size, r = 0.5 + rnd() * 3.2;
          g.globalAlpha = 0.035 + a * 0.12; g.fillStyle = a > 0.52 ? "#ffffff" : "#18251a";
          g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
        }
        g.globalAlpha = 1;
        const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(2, 2); t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
        if (THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding;
        return t;
      }
      const grassTex = makeTexture("#648b4c", 31, 1700);
      const soilTex = makeTexture("#796047", 73, 1250);
      const rockTex = makeTexture("#8a8174", 119, 1900);
      const skyCanvas = document.createElement("canvas"); skyCanvas.width = 16; skyCanvas.height = 256;
      const skyCtx = skyCanvas.getContext("2d"), skyGrad = skyCtx.createLinearGradient(0, 0, 0, 256);
      skyGrad.addColorStop(0, "#438bc8"); skyGrad.addColorStop(0.58, "#a9d8f0"); skyGrad.addColorStop(1, "#f4dfb6");
      skyCtx.fillStyle = skyGrad; skyCtx.fillRect(0, 0, 16, 256);
      const sky = new THREE.Mesh(new THREE.SphereGeometry(220, 24, 16), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(skyCanvas), side: THREE.BackSide, depthWrite: false }));
      sky.renderOrder = -10; scene.add(sky);
      const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 300, 1, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, map: grassTex, roughness: 1 }));
      ground.rotation.x = -Math.PI / 2; scene.add(ground);
      const dirt = new THREE.Mesh(new THREE.CircleGeometry(GRID * 0.78, 56), new THREE.MeshStandardMaterial({ color: 0xffffff, map: soilTex, roughness: 1 }));
      dirt.rotation.x = -Math.PI / 2; dirt.position.y = 0.025; scene.add(dirt);
      const far = new THREE.Group(); scene.add(far);
      [[-42,-34,18,24],[38,-42,24,30],[-48,35,22,28],[48,38,19,25],[0,-58,28,34]].forEach(([x,z,r,h],i)=>{
        const hill=new THREE.Mesh(new THREE.ConeGeometry(r,h,7),new THREE.MeshStandardMaterial({color:[0x789b78,0x668b73,0x8aa47c][i%3],roughness:1}));
        hill.position.set(x,h*0.42,z);hill.rotation.y=i*0.7;far.add(hill);
      });
      // Lisière d'arbres low-poly pour donner de l'échelle et encadrer le chantier.
      const forest = new THREE.Group(); scene.add(forest);
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x70503a, roughness: 1 });
      const leafMats = [0x477b4c, 0x5d914f, 0x789c58].map(color => new THREE.MeshStandardMaterial({ color, roughness: 1 }));
      for (let i = 0; i < 22; i++) {
        const a = i * 2.399, radius = 43 + (i % 4) * 4, x = Math.cos(a) * radius, z = Math.sin(a) * radius;
        const h = 3.8 + (i % 5) * 0.55, tree = new THREE.Group();
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, h * 0.48, 6), trunkMat); trunk.position.y = h * 0.24; tree.add(trunk);
        for (let j = 0; j < 3; j++) { const crown = new THREE.Mesh(new THREE.ConeGeometry(1.25 - j * 0.12, h * 0.48, 7), leafMats[(i + j) % leafMats.length]); crown.position.y = h * (0.48 + j * 0.19); tree.add(crown); }
        tree.position.set(x, 0, z); tree.rotation.y = a; forest.add(tree);
      }
      const sunBall=new THREE.Mesh(new THREE.SphereGeometry(3.2,20,16),new THREE.MeshBasicMaterial({color:0xffe6a1}));
      sunBall.position.set(-38,38,-55);far.add(sunBall);
      for(let i=0;i<7;i++){
        const cloud=new THREE.Group(),cx=-42+i*14,cy=25+(i%3)*5,cz=-45-(i%2)*18;
        for(let j=0;j<4;j++){const puff=new THREE.Mesh(new THREE.SphereGeometry(2.2+(j%2)*0.7,12,8),new THREE.MeshLambertMaterial({color:0xffffff,transparent:true,opacity:0.82}));puff.position.set((j-1.5)*2.1,(j%2)*0.8,0);cloud.add(puff);}
        cloud.position.set(cx,cy,cz);far.add(cloud);
      }

      // ---------- montagne ----------
      const dummy = new THREE.Object3D();
      let mesh = null, snowMesh = null, ids = null, ix, iz, iy, it, hp, N = 0, dirty = false;
      const off = GRID / 2 - 0.5;
      const hide = i => { dummy.position.set(0, -500, 0); dummy.scale.set(0, 0, 0); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); if (snowMesh) snowMesh.setMatrixAt(i, dummy.matrix); dirty = true; };
      function build() {
        if (mesh) { scene.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); mesh.dispose && mesh.dispose(); }
        if (snowMesh) { scene.remove(snowMesh); snowMesh.geometry.dispose(); snowMesh.material.dispose(); snowMesh = null; }
        const tier = s.tier, list = [];
        ids = new Int32Array(GRID * GRID * MAXH).fill(-1);
        for (let z = 0; z < GRID; z++) for (let x = 0; x < GRID; x++) { const h0 = C.initH(x, z, tier); for (let y = 0; y < h0; y++) list.push([x, z, y]); }
        N = list.length; ix = new Uint8Array(N); iz = new Uint8Array(N); iy = new Uint8Array(N); it = new Uint8Array(N); hp = new Float32Array(N);
        mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.985, 0.985, 0.985), new THREE.MeshStandardMaterial({ color: 0xffffff, map: rockTex, roughness: 0.94, metalness: 0.015 }), N);
        mesh.frustumCulled = false;
        const col = new THREE.Color(), tint = new THREE.Color(0xffd84a);
        list.forEach(([x, z, y], i) => {
          const h0 = C.initH(x, z, tier);
          ix[i] = x; iz[i] = z; iy[i] = y; ids[(z * GRID + x) * MAXH + y] = i;
          const t = C.blockType(x, z, y, tier); it[i] = t; hp[i] = C.hpOf(x, z, y, tier);
          col.setHex(C.BLOCKS[t].c);
          const v = 0.78 + ((x * 7 + z * 13 + y * 5) % 13) * 0.025; col.multiplyScalar(v);
          if (y === h0 - 1 && t === 0) col.lerp(new THREE.Color(0x6fa34d), 0.76);
          else if (t === 2) col.lerp(new THREE.Color(0x62d4d1), 0.16);
          else if (t === 3) col.lerp(new THREE.Color(0x272b42), 0.18);
          if (C.inCorr(x, z)) col.lerp(tint, 0.22);   // tracé de l'autoroute : teinté en doré
          mesh.setColorAt(i, col);
          if (y >= s.heights[z * GRID + x]) hide(i);
          else { dummy.position.set(x - off, y + 0.5, z - off); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); }
        });
        mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        snowMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.99, 0.13, 0.99), new THREE.MeshStandardMaterial({ color: 0xf3f8ff, roughness: 0.92 }), N);
        snowMesh.frustumCulled = false;
        list.forEach(([x, z, y], i) => {
          const h0 = C.initH(x, z, tier);
          if (y === h0 - 1 && h0 >= 16 && y < s.heights[z * GRID + x]) { dummy.position.set(x - off, y + 0.99, z - off); dummy.scale.set(1, 1, 1); }
          else { dummy.position.set(0, -500, 0); dummy.scale.set(0, 0, 0); }
          dummy.updateMatrix(); snowMesh.setMatrixAt(i, dummy.matrix);
        });
        snowMesh.instanceMatrix.needsUpdate = true;
        scene.add(mesh, snowMesh);
        buildRoad(); buildCrew();
        if (walk) { P.y = footH(P.x, P.z); P.vy = 0; }
      }

      // ---------- route et voitures ----------
      const roadG = new THREE.Group(); scene.add(roadG);
      const APP = 4, SEC = GRID + 2 * APP, SL = 1, RZ = 0;   // route : 4 de plateforme à chaque bout + une tranche par colonne de montagne, au centre
      const road = [];
      {
        const am = new THREE.MeshStandardMaterial({ color: 0x343b47, roughness: 0.82 }), lm = new THREE.MeshStandardMaterial({ color: 0xf6d66b, roughness: 0.7 }), gm = new THREE.MeshStandardMaterial({ color: 0x8b8067, roughness: 1 });
        for (let i = 0; i < SEC; i++) {
          const x = -(GRID + 8) / 2 + (i + 0.5) * SL;
          const g = new THREE.Mesh(new THREE.BoxGeometry(SL, 0.05, C.CORR_W), gm); g.position.set(x, 0.03, RZ); roadG.add(g);
          const a = new THREE.Mesh(new THREE.BoxGeometry(SL, 0.25, C.CORR_W), am); a.position.set(x, 0.14, RZ); a.visible = false; roadG.add(a);
          const l = new THREE.Mesh(new THREE.BoxGeometry(SL * 0.5, 0.02, 0.14), lm); l.position.set(x, 0.28, RZ); l.visible = false; roadG.add(l);
          road.push({ a, l });
        }
      }
      const cars = [];
      {
        const cc = [0xff4d6d, 0x3ec6ff, 0xffd23f, 0x7bff7b, 0xffffff, 0xb48cff];
        cc.forEach((c, i) => {
          const g = new THREE.Group();
          const paint = new THREE.MeshStandardMaterial({ color: c, roughness: 0.38, metalness: 0.18 });
          const glass = new THREE.MeshStandardMaterial({ color: 0x243b50, roughness: 0.2, metalness: 0.25 });
          const dark = new THREE.MeshStandardMaterial({ color: 0x202631, roughness: 0.9 });
          const b = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.42, 0.82), paint); b.position.y = 0.43;
          const t = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.38, 0.68), glass); t.position.set(-0.08, 0.81, 0);
          const hood = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.12, 0.78), paint); hood.position.set(0.55,0.68,0);
          g.add(b,t,hood);
          for(const z of [-0.43,0.43]) for(const x of [-0.48,0.48]){
            const w=new THREE.Mesh(new THREE.CylinderGeometry(0.19,0.19,0.12,12),dark);w.rotation.x=Math.PI/2;w.position.set(x,0.25,z);g.add(w);
          }
          const lampMat = new THREE.MeshBasicMaterial({color:0xfff0b0});
          for(const z of [-0.25,0.25]){const lamp=new THREE.Mesh(new THREE.BoxGeometry(0.06,0.1,0.16),lampMat);lamp.position.set(0.84,0.49,z);g.add(lamp);}
          g.visible = false; scene.add(g);
          cars.push({ g, x: Math.random() * 30 - 15, sp: (4 + Math.random() * 3) * (i % 2 ? 1 : -1), z: RZ + (i % 2 ? 0.9 : -0.9) });
        });
      }
      let shown = "";
      function buildRoad() {
        // une tranche d'asphalte apparaît quand les 4 colonnes de ce tronçon sont dégagées ; les bouts (hors montagne) sont toujours là
        const vis = road.map((r, i) => i < APP || i >= SEC - APP || C.sliceClear(s, i - APP));
        const key = vis.map(v => v ? 1 : 0).join("");
        if (key === shown) return; shown = key;
        road.forEach((r, i) => { r.a.visible = r.l.visible = vis[i]; });
        const done = C.roadDone(s);   // les voitures ne roulent que quand l'autoroute traverse toute la montagne
        cars.forEach(c => { c.g.visible = done; });
      }

      // ---------- équipe (décor) ----------
      const crewG = new THREE.Group(); scene.add(crewG);
      let crew = [], crewKey = "";
      const cm = (color, roughness=0.78, metalness=0) => new THREE.MeshStandardMaterial({color,roughness,metalness});
      function workerModel() {
        const g=new THREE.Group(), orange=cm(0xf07825), yellow=cm(0xffc928), skin=cm(0xe9b58e), navy=cm(0x26374e), white=cm(0xf3edcf);
        const torso=new THREE.Mesh(new THREE.BoxGeometry(0.48,0.58,0.3),orange);torso.position.y=0.86;g.add(torso);
        const vest=new THREE.Mesh(new THREE.BoxGeometry(0.5,0.36,0.32),yellow);vest.position.y=0.91;g.add(vest);
        for(const y of [0.79,1.04]){const stripe=new THREE.Mesh(new THREE.BoxGeometry(0.51,0.045,0.33),white);stripe.position.y=y;g.add(stripe);}
        const head=new THREE.Mesh(new THREE.SphereGeometry(0.19,16,12),skin);head.position.y=1.35;g.add(head);
        for(const x of [-0.07,0.07]){const eye=new THREE.Mesh(new THREE.SphereGeometry(0.02,8,6),navy);eye.position.set(x,1.39,0.17);g.add(eye);}
        const helmet=new THREE.Mesh(new THREE.SphereGeometry(0.22,16,10,0,Math.PI*2,0,Math.PI/2),yellow);helmet.position.y=1.53;g.add(helmet);
        const brim=new THREE.Mesh(new THREE.CylinderGeometry(0.28,0.28,0.04,16),yellow);brim.position.y=1.5;g.add(brim);
        const arms=[];
        for(const x of [-0.3,0.3]){const pivot=new THREE.Group();pivot.position.set(x,1.08,0);const arm=new THREE.Mesh(new THREE.CylinderGeometry(0.07,0.085,0.43,8),orange);arm.position.y=-0.2;pivot.add(arm);const hand=new THREE.Mesh(new THREE.SphereGeometry(0.075,8,6),skin);hand.position.y=-0.43;pivot.add(hand);g.add(pivot);arms.push(pivot);}
        for(const x of [-0.13,0.13]){const leg=new THREE.Mesh(new THREE.CylinderGeometry(0.08,0.09,0.38,8),navy);leg.position.set(x,0.29,0);g.add(leg);const boot=new THREE.Mesh(new THREE.BoxGeometry(0.2,0.12,0.29),navy);boot.position.set(x,0.08,0.06);g.add(boot);}
        const pack=new THREE.Mesh(new THREE.BoxGeometry(0.28,0.4,0.17),navy);pack.position.set(0,0.88,-0.22);g.add(pack);
        return {g,arms};
      }
      function machineModel(kind) {
        const g=new THREE.Group(), yellow=cm(0xffc928,0.55), steel=cm(0x87939b,0.42,0.45), glass=cm(0x25465b,0.22,0.2), rubber=cm(0x20242a);
        const track=new THREE.Mesh(new THREE.BoxGeometry(1.5,0.38,1.16),rubber);track.position.y=0.27;g.add(track);
        for(const z of [-0.61,0.61])for(let x=-0.48;x<=0.49;x+=0.32){const wheel=new THREE.Mesh(new THREE.CylinderGeometry(0.17,0.17,0.13,12),steel);wheel.rotation.x=Math.PI/2;wheel.position.set(x,0.25,z);g.add(wheel);}
        const body=new THREE.Mesh(new THREE.BoxGeometry(1.02,0.45,0.9),yellow);body.position.set(-0.08,0.65,0);g.add(body);
        const cab=new THREE.Mesh(new THREE.BoxGeometry(0.58,0.68,0.66),glass);cab.position.set(0.35,1.14,0);g.add(cab);
        const roof=new THREE.Mesh(new THREE.BoxGeometry(0.72,0.1,0.8),yellow);roof.position.set(0.35,1.53,0);g.add(roof);
        if(kind==="dozer"){const blade=new THREE.Mesh(new THREE.BoxGeometry(0.16,0.72,1.5),steel);blade.position.set(0.92,0.52,0);g.add(blade);}
        else {const boom=new THREE.Mesh(new THREE.BoxGeometry(0.95,0.16,0.18),yellow);boom.position.set(-0.72,1.14,0);boom.rotation.z=-0.48;g.add(boom);const arm=new THREE.Mesh(new THREE.BoxGeometry(0.16,0.76,0.18),yellow);arm.position.set(-1.12,0.78,0);arm.rotation.z=-0.3;g.add(arm);const bucket=new THREE.Mesh(new THREE.BoxGeometry(0.38,0.22,0.34),steel);bucket.position.set(-1.32,0.4,0);g.add(bucket);}
        return g;
      }
      function dumpTruckModel() {
        const g=new THREE.Group(),yellow=cm(0xf5b91e),steel=cm(0x87939b,0.45,0.4),glass=cm(0x25465b,0.2),rubber=cm(0x20242a);
        const chassis=new THREE.Mesh(new THREE.BoxGeometry(1.9,0.22,0.86),steel);chassis.position.y=0.48;g.add(chassis);
        const cab=new THREE.Mesh(new THREE.BoxGeometry(0.72,0.78,0.82),yellow);cab.position.set(0.58,0.88,0);g.add(cab);
        const wind=new THREE.Mesh(new THREE.BoxGeometry(0.04,0.42,0.64),glass);wind.position.set(0.96,0.95,0);g.add(wind);
        const bed=new THREE.Mesh(new THREE.BoxGeometry(1.05,0.56,0.84),steel);bed.position.set(-0.48,0.88,0);g.add(bed);
        const bedfloor=new THREE.Mesh(new THREE.BoxGeometry(0.98,0.06,0.76),cm(0x59636a));bedfloor.position.set(-0.48,1.18,0);g.add(bedfloor);
        for(const x of [-0.76,0.56])for(const z of [-0.48,0.48]){const w=new THREE.Mesh(new THREE.CylinderGeometry(0.26,0.26,0.15,14),rubber);w.rotation.x=Math.PI/2;w.position.set(x,0.25,z);g.add(w);const hub=new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.1,0.16,12),steel);hub.rotation.x=Math.PI/2;hub.position.copy(w.position);g.add(hub);}
        return g;
      }
      function buildCrew() {
        const w=C.owned(s,0)+C.owned(s,1), m=C.owned(s,2)+C.owned(s,3)+C.owned(s,4), a=C.owned(s,5)+C.owned(s,6)+C.owned(s,7);
        const nw=Math.min(10,w?1+Math.floor(Math.log2(w+1)):0),nm=Math.min(5,m?1+Math.floor(Math.log2(m+1)/1.5):0),na=Math.min(3,a);
        const key=nw+","+nm+","+na;if(key===crewKey)return;crewKey=key;
        while(crewG.children.length)crewG.remove(crewG.children[0]);crew=[];
        const R=GRID/2+1.6;
        for(let i=0;i<nw;i++){const worker=workerModel();crewG.add(worker.g);crew.push({g:worker.g,arms:worker.arms,a:i/Math.max(1,nw)*6.283,sp:0.07+(i%3)*0.02,r:R});}
        for(let i=0;i<nm;i++){const kind=i%3===2?"truck":i%3===1?"dozer":"excavator",g=kind==="truck"?dumpTruckModel():machineModel(kind);crewG.add(g);crew.push({g,a:3.14+i*1.3,sp:-0.045,r:R+2.4,big:true,kind});}
        for(let i=0;i<na;i++){const g=machineModel("excavator");g.scale.setScalar(1.2);crewG.add(g);crew.push({g,a:i*2.1+0.5,sp:0,r:R+5,big:true,kind:"heavy"});}
      }

      // ---------- débris, textes flottants, sons ----------
      const dgeo = new THREE.BoxGeometry(0.32, 0.32, 0.32), dmat = C.BLOCKS.map(b => new THREE.MeshLambertMaterial({ color: b.c }));
      const deb = []; for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(dgeo, dmat[0]); m.visible = false; scene.add(m); deb.push({ m, v: new THREE.Vector3(), life: 0 }); }
      let debN = 0;
      const spawnDebris = (x, y, z, t) => {
        for (let k = 0; k < 5; k++) {
          const d = deb[debN++ % deb.length]; d.m.material = dmat[t]; d.m.position.set(x, y, z); d.m.visible = true; d.life = 0.7;
          d.v.set((Math.random() - 0.5) * 6, 3.5 + Math.random() * 4, (Math.random() - 0.5) * 6);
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
      function afterChange() { if (!completeShown && C.roadDone(s)) { completeShown = true; showDone(); } }
      const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
      let autoT = 0;
      function autoTick(dt) {
        const d = C.dps(s); if (d <= 0 || completeShown) return;
        autoT += dt; if (autoT < 0.2) return;
        const dmg = d * autoT; autoT = 0;
        let sum = 0, lx = 0, lz = 0, ly = 0;
        const n = C.autoDig(s, dmg, Math.random, 150, (x, z, y, g) => { removeVisual(x, z, y, g, false); sum += g; lx = x; lz = z; ly = y; });
        if (n) { if (sum > 0) floatText(lx - off, ly + 1.2, lz - off, "+" + C.fmt(sum)); snd(90 + Math.random() * 40, 0.03, 0.02); afterChange(); }
      }

      // ---------- balade à pied (personnage jouable) ----------
      ui.insertAdjacentHTML("beforeend", '<div id="hwWalkUI"><div id="hwCross"></div><div id="hwJoy"><div id="hwKnob"></div></div><button id="hwDig" aria-label="Creuser">⛏️</button><button id="hwJump" aria-label="Sauter">⬆️</button><div id="hwTip">ZQSD / flèches · Espace : saut (×3) · E : creuser · glisse pour regarder</div></div>');
      let walk = true, wyaw = 0, wpitch = 0.45, jumpReq = false, digHeld = false, wdT = 0, lookId = -1, lx = 0, ly = 0, joyId = -1, bob = 0;
      const P = { x: -(GRID / 2 + 3), y: 0, z: 0, vy: 0, on: false, jumps: 0, face: Math.PI / 2 }, keys = {}, joy = { x: 0, y: 0 }, PR = 0.3;
      const colH = (x, z) => { const cx = Math.floor(x + off + 0.5), cz = Math.floor(z + off + 0.5); return cx < 0 || cz < 0 || cx >= GRID || cz >= GRID ? 0 : s.heights[cz * GRID + cx]; };
      const footH = (x, z) => Math.max(colH(x - PR, z - PR), colH(x + PR, z - PR), colH(x - PR, z + PR), colH(x + PR, z + PR));
      const player = new THREE.Group();
      {
        const orange = new THREE.MeshStandardMaterial({color:0xf07825,roughness:0.78});
        const skin = new THREE.MeshStandardMaterial({color:0xf0bd91,roughness:0.9});
        const navy = new THREE.MeshStandardMaterial({color:0x26374e,roughness:0.9});
        const yellow = new THREE.MeshStandardMaterial({color:0xffc928,roughness:0.65});
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22,0.27,0.68,10),orange); body.position.y=0.83;
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.19,16,12),skin); head.position.y=1.35;
        const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.23,0.25,0.13,12),yellow); hat.position.y=1.51;
        const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.29,0.29,0.045,12),yellow); brim.position.y=1.45;
        const pack = new THREE.Mesh(new THREE.BoxGeometry(0.27,0.42,0.18),navy); pack.position.set(0,0.91,-0.23);
        const armGeo = new THREE.CylinderGeometry(0.075,0.09,0.48,8);
        const armL = new THREE.Mesh(armGeo,orange); armL.position.set(-0.29,0.88,0); armL.rotation.z=-0.2;
        const armR = new THREE.Mesh(armGeo,orange); armR.position.set(0.29,0.88,0); armR.rotation.z=0.2;
        const legGeo = new THREE.CylinderGeometry(0.085,0.09,0.38,8);
        const legL = new THREE.Mesh(legGeo,navy); legL.position.set(-0.13,0.28,0);
        const legR = new THREE.Mesh(legGeo,navy); legR.position.set(0.13,0.28,0);
        const bootL = new THREE.Mesh(new THREE.BoxGeometry(0.2,0.12,0.3),navy); bootL.position.set(-0.13,0.08,0.07);
        const bootR = new THREE.Mesh(new THREE.BoxGeometry(0.2,0.12,0.3),navy); bootR.position.set(0.13,0.08,0.07);
        player.add(body,head,hat,brim,pack,armL,armR,legL,legR,bootL,bootR);
         const vest = new THREE.Mesh(new THREE.BoxGeometry(0.47,0.38,0.29),yellow); vest.position.set(0,0.9,0.025); player.add(vest);
         const stripeMat = new THREE.MeshStandardMaterial({color:0xf4edc9,roughness:0.5});
         for (const y of [0.78,1.02]) { const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.48,0.045,0.3),stripeMat); stripe.position.set(0,y,0.03); player.add(stripe); }
         for (const x of [-0.07,0.07]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(0.02,8,6),navy); eye.position.set(x,1.39,0.17); player.add(eye); }
         player.visible=false; scene.add(player);
      }
      // La vue à pied est la seule vue : on apparaît à l'entrée ouest de l'autoroute, face à la montagne
      function spawn() { P.x = -(GRID / 2 + 3); P.z = 0; P.y = footH(P.x, P.z); P.vy = 0; P.on = true; P.jumps = 0; P.face = Math.PI / 2; wyaw = -Math.PI / 2; wpitch = 0.45; }
      function setWalk() {
        walk = true; player.visible = true; spawn();
        panelOpen = false; panel.hidden = true;
        cam.fov = 60; cam.updateProjectionMatrix();
        ui.querySelector("#hwWalkUI").style.display = "block";
      }
      const won = (t, ev, fn) => { t.addEventListener(ev, fn); offList.push(() => t.removeEventListener(ev, fn)); };
      const joyEl = ui.querySelector("#hwJoy"), knob = ui.querySelector("#hwKnob");
      function joyMove(e) {
        const r = joyEl.getBoundingClientRect(), R = r.width / 2; let dx = e.clientX - (r.left + R), dy = e.clientY - (r.top + R); const l = Math.hypot(dx, dy);
        if (l > R) { dx = dx / l * R; dy = dy / l * R; }
        joy.x = dx / R; joy.y = -dy / R; knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
      }
      const joyEnd = e => { if (e.pointerId !== joyId) return; joyId = -1; joy.x = joy.y = 0; knob.style.transform = "translate(-50%,-50%)"; };
      joyEl.addEventListener("pointerdown", e => { e.preventDefault(); joyId = e.pointerId; try { joyEl.setPointerCapture(e.pointerId); } catch { } joyMove(e); });
      joyEl.addEventListener("pointermove", e => { if (e.pointerId === joyId) joyMove(e); });
      joyEl.addEventListener("pointerup", joyEnd); joyEl.addEventListener("pointercancel", joyEnd);
      ui.querySelector("#hwJump").addEventListener("pointerdown", e => { e.preventDefault(); jumpReq = true; });
      const dg = ui.querySelector("#hwDig");
      dg.addEventListener("pointerdown", e => { e.preventDefault(); digHeld = true; });
      ["pointerup", "pointerleave", "pointercancel"].forEach(t => dg.addEventListener(t, () => { digHeld = false; }));
      won(window, "keydown", e => {
        if (!walk) return;
        if (e.code === "Space") { if (!e.repeat) jumpReq = true; e.preventDefault(); return; }
        if (/^(Arrow(Up|Down|Left|Right)|Key[WASDE])$/.test(e.code)) { keys[e.code] = true; e.preventDefault(); }
      });
      won(window, "keyup", e => { keys[e.code] = false; });
      won(window, "blur", () => { for (const k in keys) keys[k] = false; digHeld = false; });
      const pc = new THREE.Vector3();
      function pickCenter() {
        ndc.set(0, 0); ray.setFromCamera(ndc, cam);
        const hit = ray.intersectObject(mesh, false)[0];
        if (!hit || hit.instanceId == null) return -1;
        pc.set(P.x, P.y + 0.6, P.z); if (hit.point.distanceTo(pc) > 9) return -1;
        return iz[hit.instanceId] * GRID + ix[hit.instanceId];
      }
      function walkStep(dt) {
        let jx = joy.x + ((keys.KeyD || keys.ArrowRight) ? 1 : 0) - ((keys.KeyA || keys.ArrowLeft) ? 1 : 0);
        let jy = joy.y + ((keys.KeyW || keys.ArrowUp) ? 1 : 0) - ((keys.KeyS || keys.ArrowDown) ? 1 : 0);
        const m = Math.hypot(jx, jy); if (m > 1) { jx /= m; jy /= m; }
        if (m < 0.15) { jx = jy = 0; }
        const fx = -Math.sin(wyaw), fz = -Math.cos(wyaw), rx = Math.cos(wyaw), rz = -Math.sin(wyaw);
        const vx = (fx * jy + rx * jx) * 6, vz = (fz * jy + rz * jx) * 6;
        const nx = P.x + vx * dt; if (footH(nx, P.z) <= P.y + 0.05) P.x = nx;
        const nz = P.z + vz * dt; if (footH(P.x, nz) <= P.y + 0.05) P.z = nz;
        P.x = Math.max(-70, Math.min(70, P.x)); P.z = Math.max(-70, Math.min(70, P.z));
        if (jumpReq) { jumpReq = false; if (P.on) { P.vy = 8.6; P.on = false; P.jumps = 0; } else if (P.jumps < 2) { P.vy = 8.6; P.jumps++; snd(420, 0.06, 0.03); } }
        P.vy -= 26 * dt; P.y += P.vy * dt;
        const g = footH(P.x, P.z);
        if (P.y <= g && P.vy <= 0) { P.y = g; P.vy = 0; P.on = true; P.jumps = 0; } else P.on = false;
        const mv = jx !== 0 || jy !== 0;
        if (mv) { const tg = Math.atan2(vx, vz); let d = tg - P.face; d = Math.atan2(Math.sin(d), Math.cos(d)); P.face += d * Math.min(1, dt * 12); bob += dt * 12; }
        player.position.set(P.x, P.y + (P.on && mv ? Math.abs(Math.sin(bob)) * 0.08 : 0), P.z); player.rotation.y = P.face;
        if ((digHeld || keys.KeyE) && !completeShown) { wdT += dt; if (wdT >= 0.11) { wdT = 0; const c = pickCenter(); if (c >= 0) hitCol(c, C.power(s)); } }
        wpitch = Math.max(0.05, Math.min(1.2, wpitch));
        const hx = P.x, hy = P.y + 1.3, hz = P.z, d = 7;
        const cx = hx + d * Math.cos(wpitch) * Math.sin(wyaw), cz = hz + d * Math.cos(wpitch) * Math.cos(wyaw);
        const cy = Math.max(hy + d * Math.sin(wpitch), colH(cx, cz) + 0.6);
        cam.position.set(cx, cy, cz); cam.lookAt(hx, hy, hz);
      }

      // ---------- commandes (regarder autour de soi) ----------
      const on = (t, ev, fn, o) => { t.addEventListener(ev, fn, o); offList.push(() => t.removeEventListener(ev, fn, o)); };
      on(canvas, "contextmenu", e => e.preventDefault());
      on(canvas, "pointerdown", e => {
        e.preventDefault(); try { canvas.setPointerCapture(e.pointerId); } catch { }
        if (lookId < 0) { lookId = e.pointerId; lx = e.clientX; ly = e.clientY; }
      });
      on(canvas, "pointermove", e => {
        if (e.pointerId === lookId) { wyaw -= (e.clientX - lx) * 0.006; wpitch += (e.clientY - ly) * 0.004; lx = e.clientX; ly = e.clientY; }
      });
      const up = e => { if (e.pointerId === lookId) lookId = -1; };
      on(canvas, "pointerup", up); on(canvas, "pointercancel", up);
      on(canvas, "wheel", e => e.preventDefault(), { passive: false });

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
        if (!C.unlocked(s, u)) return { html: `🔒 <b>${u.n}</b><small>${u.lock === "prog" ? "Se débloque à 20 % de route dégagée" : "Se débloque après ta première autoroute terminée"}</small>`, btn: "🔒", can: false };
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
          statEl.innerHTML = `<b>Chantier n°${s.tier + 1}</b> · autoroute : ${(pr * 12).toFixed(1)} / 12 km<br>Blocs restants sur le tracé : ${C.corridorLeft(s)}<br>Total gagné : 💰 ${C.fmt(s.total)}<br>Autoroutes terminées : ${s.done} · bonus permanent ×${C.starMult(s).toFixed(2)}<br><small>Hors-ligne, tes machines continuent jusqu'à 8 h à moitié de leur rythme.</small>`;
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
      setWalk();

      // ---------- fin de chantier / retour hors-ligne ----------
      function showDone() {
        save();
        const d = document.createElement("div"); d.className = "hwdone";
        d.innerHTML = `<b>🛣️ Autoroute terminée !</b><span>Le chantier n°${s.tier + 1} est fini : la route traverse la montagne d'un bout à l'autre. Le suivant est une montagne plus grosse, plus dure et qui rapporte plus, avec un bonus permanent de +25 % sur tout.</span>`;
        const b = document.createElement("button"); b.textContent = "🏗️ Nouveau chantier (+25 % permanent)";
        b.onclick = () => { s = C.rebirth(s); completeShown = false; build(); spawn(); save(); d.remove(); drawList(); };
        d.appendChild(b); ui.appendChild(d);
      }
      const off0 = !C.roadDone(s) ? C.offlineGain(s) : { sec: 0, money: 0, breaks: 0 };   // gain hors-ligne calculé AVANT de construire la montagne
      build();
      ui.querySelector("#hwLoad").remove();
      if (off0.sec > 0 && off0.money > 0) {
        const m = Math.floor(off0.sec / 60), d = document.createElement("div"); d.className = "hwdone";
        d.innerHTML = `<b>👷 Bon retour !</b><span>Pendant ton absence (${m >= 60 ? Math.floor(m / 60) + " h " + (m % 60) + " min" : m + " min"}), tes machines ont dégagé ${off0.breaks} blocs et gagné 💰 ${C.fmt(off0.money)}.</span>`;
        const b = document.createElement("button"); b.textContent = "Super !"; b.onclick = () => { d.remove(); };
        d.appendChild(b); ui.appendChild(d); save();
      }
      if (C.roadDone(s)) { completeShown = true; showDone(); }

      // ---------- boucle ----------
      let last = performance.now(), uiT = 0, svT = 0, W = 0, Hh = 0;
      function frame(now) {
        if (stop) return;
        raf = requestAnimationFrame(frame);
        if (window.MoDaPerfFrame && !window.MoDaPerfFrame("highway", now)) return;
        const dt = Math.min(0.1, (now - last) / 1000); last = now;
        const w = canvas.clientWidth, hh = canvas.clientHeight;
        if (w && hh && (w !== W || hh !== Hh)) { W = w; Hh = hh; renderer.setSize(w, hh, false); cam.aspect = w / hh; cam.updateProjectionMatrix(); }
        autoTick(dt);
        walkStep(dt);
        const t = now / 1000;
        crew.forEach((c, i) => {
          c.a += c.sp * dt; const x = Math.cos(c.a) * c.r, z = Math.sin(c.a) * c.r;
          c.g.position.set(x, c.big ? 0 : Math.abs(Math.sin(t * 6 + i)) * 0.15, z); c.g.rotation.y = -c.a + (c.sp < 0 ? 0 : Math.PI);
        });
        cars.forEach(c => { if (!c.g.visible) return; const lo = -SEC / 2, end = SEC / 2; c.x += c.sp * dt; if (c.x > end) c.x = lo; if (c.x < lo) c.x = end; c.g.position.set(c.x, 0.27, c.z); c.g.rotation.y = c.sp > 0 ? 0 : Math.PI; });
        deb.forEach(d => { if (!d.m.visible) return; d.life -= dt; d.v.y -= 14 * dt; d.m.position.addScaledVector(d.v, dt); d.m.rotation.x += dt * 6; if (d.life <= 0 || d.m.position.y < 0) d.m.visible = false; });
        if (dirty && mesh) { mesh.instanceMatrix.needsUpdate = true; if (snowMesh) snowMesh.instanceMatrix.needsUpdate = true; dirty = false; }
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
