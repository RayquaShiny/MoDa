/* MoDa : Highway Builder (solo, 3D). Perce une montagne de blocs de part en part pour faire passer l'autoroute (vue à la première personne obligatoire).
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
#hwcv{display:block;width:100%;aspect-ratio:800/560;border-radius:var(--r);background:linear-gradient(180deg,#3f86d0 0%,#cfe6f4 62%,#7ba85b 100%);box-shadow:0 14px 40px #0006,inset 0 0 0 1px #ffffff55;touch-action:none;-webkit-user-select:none;user-select:none}
body.gm #hwcv{border-radius:0}
#hwui{position:absolute;inset:0;pointer-events:none;font-size:clamp(11px,1.9vw,15px);color:#fff;text-shadow:0 1px 4px #000a;border-radius:inherit;overflow:hidden}
#hwui::before{content:"";position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 45%,transparent 58%,#0a1a3033 100%)}
#hwui button{pointer-events:auto}
.hwhud{position:absolute;left:8px;right:8px;top:6px;display:flex;flex-direction:column;gap:5px;align-items:flex-start}
.hwm{font:800 clamp(18px,3.6vw,28px) 'Bricolage Grotesque',sans-serif;background:linear-gradient(135deg,#17263bf2,#2c4263dd);padding:4px 16px 4px 12px;border:1px solid #ffffff55;border-radius:14px;box-shadow:0 5px 18px #0006,inset 0 1px 0 #ffffff33}
.hwm span{color:#ffe58a;text-shadow:0 0 12px #ffb70055,0 1px 3px #000a}
.hwi{background:linear-gradient(135deg,#17263bd9,#243650cc);padding:4px 12px;border:1px solid #ffffff3a;border-radius:11px;box-shadow:0 3px 12px #0004}
.hwbar{position:relative;width:min(340px,70%);height:20px;border-radius:10px;background:#0b1424b8;border:1px solid #ffffff44;overflow:hidden;box-shadow:0 3px 12px #0005,inset 0 2px 5px #0008}
.hwbar i{position:absolute;left:0;top:0;bottom:0;width:0;background:repeating-linear-gradient(-45deg,#ffd23f 0 9px,#2b2b2b 9px 13px,#ffd23f 13px 22px);background-size:31px 31px;transition:width .3s;box-shadow:2px 0 8px #ffb70099}
.hwbar::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,#ffffff40,transparent 55%,#0003);pointer-events:none}
@keyframes hwst{to{background-position:31px 0}}
#hwHp{position:absolute;left:50%;top:calc(50% + 38px);width:min(230px,56%);transform:translateX(-50%) scale(.92);opacity:0;transition:opacity .15s,transform .15s;pointer-events:none;text-align:center;text-shadow:0 1px 3px #000}
#hwHp.on{opacity:1;transform:translateX(-50%) scale(1)}
#hwHp .hwhn{display:flex;justify-content:space-between;align-items:baseline;font:800 .86em 'Bricolage Grotesque',sans-serif;margin-bottom:3px;padding:0 3px}
#hwHp .hwhn em{font-style:normal;color:#ffe58a}
#hwHp .hwhb{position:relative;height:15px;border-radius:9px;background:#0a1220c8;border:1.5px solid #ffffff66;overflow:hidden;box-shadow:0 3px 10px #0007,inset 0 2px 4px #000a}
#hwHp .hwhb b,#hwHp .hwhb i{position:absolute;left:0;top:0;bottom:0;border-radius:8px}
#hwHp .hwhb b{width:100%;background:#fff;opacity:.85;transition:width .5s .2s ease-out}
#hwHp .hwhb i{width:100%;background:linear-gradient(180deg,hsl(var(--h) 95% 68%),hsl(var(--h) 85% 46%) 55%,hsl(var(--h) 90% 36%));box-shadow:0 0 10px hsl(var(--h) 90% 50% / .7);transition:width .12s ease-out}
#hwHp .hwhb::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,#ffffff55,transparent 50%,#0003);pointer-events:none}
#hwHp .hwhb u{position:absolute;inset:0;z-index:2;font:800 .78em/15px 'Bricolage Grotesque',sans-serif;text-decoration:none;text-shadow:0 1px 2px #000,0 0 4px #000}
.hwwb{position:absolute;width:46px;height:8px;border-radius:5px;background:#0a1220d0;border:1px solid #ffffffb0;box-shadow:0 2px 6px #0009;pointer-events:none;overflow:hidden;z-index:1}
.hwwb i{display:block;height:100%;width:100%;border-radius:4px;background:linear-gradient(180deg,hsl(var(--h) 95% 66%),hsl(var(--h) 85% 42%));transition:width .2s}
#hwui.hwcine>*:not(.hwskip):not(.hwcap){opacity:0!important;pointer-events:none!important}
.hwcap{position:absolute;left:50%;top:11%;transform:translateX(-50%);white-space:nowrap;font:800 clamp(1.3em,5vw,2.1em) 'Bricolage Grotesque',sans-serif;color:#ffe066;text-shadow:0 0 18px #ff9f1c,0 3px 6px #000;opacity:0;pointer-events:none}
#hwui.hwcine>.hwcap{animation:hwcap 1s ease-out .3s both}
@keyframes hwcap{from{opacity:0;transform:translateX(-50%) scale(.7)}to{opacity:1;transform:translateX(-50%) scale(1)}}
.hwskip{position:absolute;right:14px;bottom:14px;padding:7px 14px;border-radius:12px;border:1px solid #ffffff66;background:#0f1a2ecc;color:#fff;font-weight:700}
#hwHp.low .hwhb{animation:hwpulse .5s ease-in-out infinite alternate}
@keyframes hwpulse{to{border-color:#ff5a4acc;box-shadow:0 0 12px #ff3b2e99,inset 0 2px 4px #000a}}
.hwbar span{position:absolute;inset:0;z-index:2;text-align:center;font-weight:800;font-size:.9em;line-height:20px;text-shadow:0 1px 3px #000,0 0 6px #000a}
.hwbtns{display:flex;gap:6px;flex-wrap:wrap;align-items:center;align-self:flex-start}
.hwbtns button{min-width:42px;padding:6px 10px;font-size:1.05em;border-radius:12px;box-shadow:0 4px 14px #0005}
.hwpanel{position:absolute;left:0;right:0;bottom:0;height:52%;background:linear-gradient(165deg,#1a2342f6,#0f1730f8);border-top:2px solid #8fc4e6;border-radius:20px 20px 0 0;box-shadow:0 -14px 40px #0007,inset 0 1px 0 #ffffff40;display:flex;flex-direction:column;pointer-events:auto;text-shadow:none;touch-action:pan-y}
.hwpanel::before{content:"";align-self:center;width:44px;height:4px;margin-top:6px;border-radius:3px;background:#ffffff40;flex:none}
.hwtabs{display:flex;gap:4px;padding:6px 8px 0;flex-wrap:wrap}.hwtabs button{padding:5px 10px;font-size:.95em;border-radius:10px}.hwtabs button.on{background:var(--a);color:var(--on-a);box-shadow:0 0 14px #ffffff40}
.hwlist{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:6px 8px 10px;display:flex;flex-direction:column;gap:7px;-webkit-overflow-scrolling:touch}
.hwr{display:flex;align-items:center;justify-content:space-between;gap:8px;background:linear-gradient(135deg,#ffffff14,#ffffff08);border:1px solid #ffffff1c;border-radius:14px;padding:8px 11px;transition:background .15s,transform .1s}
.hwr:hover{background:linear-gradient(135deg,#ffffff1f,#ffffff0d)}
.hwr small{color:var(--mute);display:block}
.hwr button,.hwtabs button,.hwbulk button,.hwbtns button,#hwJump,#hwDig,.hwskip{touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.hwr button{white-space:nowrap;flex:none;min-width:88px;border-radius:11px;font-weight:800;transition:transform .08s,filter .15s}
.hwr button:not(:disabled){background:linear-gradient(180deg,#ffd757,#f59e0b);color:#2b1a00;border:1px solid #ffe9a0;box-shadow:0 3px 0 #b45309,0 6px 14px #0005;text-shadow:0 1px 0 #fff6}
.hwr button:not(:disabled):active{transform:translateY(2px);box-shadow:0 1px 0 #b45309}
.hwr button:disabled{opacity:.55}
.hwbulk{display:flex;gap:6px;align-items:center}
.hwbulk button{padding:3px 10px;font-size:.9em;border-radius:9px}.hwbulk button.on{background:var(--b);color:var(--on-b)}
.hwpanel.hwb{height:auto;max-height:62%;min-height:0;background:linear-gradient(165deg,#1a2342f0,#0f1730f4)}
.hwpanel.hwb .hwlist{flex-direction:row;flex-wrap:wrap;align-content:flex-start;overflow-x:hidden;overflow-y:auto;gap:6px;padding:6px 8px 10px}
.hwpanel.hwb .hwr{flex-direction:column;align-items:stretch;justify-content:space-between;flex:1 1 104px;max-width:150px;gap:4px;padding:6px 7px;cursor:pointer}
.hwpanel.hwb .hwr>div:first-child{font-size:.88em;line-height:1.2}
.hwpanel.hwb .hwr small{display:none}
.hwpanel.hwb .hwr button{min-width:0;width:100%;padding:5px 3px;font-size:.85em}
.hwpanel.hwb .hwr button:empty{display:none}
.hwpanel.hwb .hwr:has(button:empty){flex:1 1 100%;max-width:none}
.hwpanel.hwb .hwr:has(button:empty) small{display:block;overflow-y:auto;max-height:70px}
.hwpanel.hwb .hwr .hwk{float:right;opacity:.6;font-size:.8em}
.hwfb{box-shadow:0 6px 18px #0007;border:1px solid #ffffff33}
.hwdone{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;background:radial-gradient(circle at 50% 40%,#12203ae6,#050a14f2);text-align:center;padding:16px;pointer-events:auto;animation:hwin .35s ease-out}
@keyframes hwin{from{opacity:0;transform:scale(1.04)}}
.hwdone b{font:800 clamp(22px,5vw,38px) 'Bricolage Grotesque',sans-serif;text-shadow:0 0 24px #ffc83d88,0 2px 6px #000}
.hwft{position:absolute;pointer-events:none;font:800 1.15em 'Bricolage Grotesque',sans-serif;color:#ffe066;text-shadow:0 0 8px #ff9f1caa,0 2px 3px #000,0 0 2px #000;transform:translate(-50%,-50%);animation:hwf .95s ease-out forwards;white-space:nowrap}
@keyframes hwf{0%{transform:translate(-50%,-50%) scale(.6)}18%{transform:translate(-50%,-50%) scale(1.2)}to{opacity:0;margin-top:-40px;transform:translate(-50%,-50%) scale(1)}}
#hwWalkUI{position:absolute;inset:0;pointer-events:none;display:none}
#hwJoy{position:absolute;left:18px;bottom:22px;width:120px;height:120px;border-radius:50%;background:radial-gradient(circle,#ffffff1a 0,#0006 72%);border:2px solid #ffffff77;box-shadow:0 6px 20px #0005,inset 0 0 18px #0006;pointer-events:auto;touch-action:none}
#hwKnob{position:absolute;left:50%;top:50%;width:52px;height:52px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#c9d6e6);box-shadow:0 4px 12px #0007;transform:translate(-50%,-50%);pointer-events:none}
#hwJump,#hwDig{position:absolute;bottom:26px;width:72px;height:72px;border-radius:50%;font-size:28px;pointer-events:auto;touch-action:none;padding:0;border:3px solid #ffffffcc;box-shadow:0 5px 0 #0006,0 10px 22px #0006;transition:transform .07s}
#hwJump:active,#hwDig:active{transform:translateY(3px) scale(.96)}
#hwDig{right:104px;background:radial-gradient(circle at 35% 28%,#ffe08a,#e08a00)}
#hwJump{right:18px;background:radial-gradient(circle at 35% 28%,#a5dcff,#2a7fd6)}
#hwCross{position:absolute;left:50%;top:50%;width:18px;height:18px;margin:-9px;border:2px solid #fff;border-radius:50%;opacity:.8;box-shadow:0 0 6px #000a,inset 0 0 4px #0008}
#hwCross::after{content:"";position:absolute;left:50%;top:50%;width:4px;height:4px;margin:-2px;border-radius:50%;background:#ffd23f}
#hwTip{position:absolute;left:50%;bottom:8px;transform:translateX(-50%);font-size:.8em;background:#0a1424a8;border:1px solid #ffffff2a;padding:2px 12px;border-radius:10px;white-space:nowrap}
.hwfb{position:absolute;left:50%;transform:translateX(-50%);bottom:88px;gap:6px;align-items:center;padding:6px 10px;border-radius:14px;background:#0f1a2ed8;color:#fff;font-weight:700;font-size:.9em;pointer-events:auto;flex-wrap:wrap;justify-content:center;max-width:94%}
.hwadm{position:absolute;left:50%;top:48px;transform:translateX(-50%);width:min(92%,420px);max-height:70%;overflow:auto;padding:10px;border-radius:16px;background:#101830f2;border:2px solid #ff5a5a;color:#fff;pointer-events:auto;z-index:5}
.hwadmh{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px}
.hwadmg{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.hwadmg button{font-size:.85em;padding:8px 6px}
`;

export function createHighwayClient(env) {
  const $ = env.$;
  let alive = false, s = null, uid = "", raf = 0, cleanup = null, coop = null;   // coop : salle coopérative en cours (null = solo)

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
  let fbT = 0, fbPend = false;
  function save(force) {
    if (!s || !uid) return Promise.resolve();
    s.t = Date.now();
    const p = C.pack(coop ? { ...s, tier: coop.solo.tier, heights: coop.solo.heights } : s);   // en coop, la montagne solo n'est jamais écrasée
    try { localStorage.setItem(LK(uid), JSON.stringify(p)); } catch { }
    const now = Date.now();
    if (!force && now - fbT < 4000) {   // spam d'achats : on n'envoie pas une écriture réseau par clic
      if (!fbPend) { fbPend = true; setTimeout(() => { fbPend = false; if (s && uid) save(true); }, 4000 - (now - fbT)); }
      return Promise.resolve();
    }
    fbT = now;
    return env.set(env.R(`users/${uid}/highway`), p).catch(() => { });
  }

  function enter() {
    const me = env.getMe();
    uid = me.uid; alive = true; coop = null;
    const gw = $("gw");
    if (!document.getElementById("hwstyle")) { const st = document.createElement("style"); st.id = "hwstyle"; st.textContent = CSS; document.head.appendChild(st); }
    const canvas = document.createElement("canvas"); canvas.id = "hwcv"; gw.insertBefore(canvas, gw.firstChild);
    const ui = document.createElement("div"); ui.id = "hwui"; gw.appendChild(ui);
    $("ghelp").textContent = "Vue à la première personne : joystick ou ZQSD / flèches pour te déplacer · glisse (ou souris : clic pour la verrouiller) pour regarder · ⛏️, E ou clic gauche : creuser · ⬆️ ou Espace : sauter (×3) · Dégage le couloir doré pour que l'autoroute traverse la montagne d'un bout à l'autre · approche la cabane bleue (bouton 🏪 ou touche F) : boutique · 🏗️ (ou touche B) : menu de construction";
    ui.innerHTML = '<div class="hwhud"><div class="hwm">💰 <span id="hwMoney">0</span></div><div class="hwbtns"><button class="alt mini" id="hwShop" aria-label="Boutique">🛒</button><button class="alt mini" id="hwBuild" aria-label="Construction">🏗️</button></div><div class="hwi" id="hwInfo"></div><div class="hwbar"><i id="hwFill"></i><span id="hwKm"></span></div></div>';
    ui.insertAdjacentHTML("beforeend", '<div class="hwdone" id="hwLoad"><b>🏗️ Chargement du chantier…</b></div>');
    try { env.played("highway", true); } catch { }

    let stop = false, rendererRef = null, offList = [];
    cleanup = () => { stop = true; alive = false; cancelAnimationFrame(raf); offList.forEach(f => { try { f(); } catch { } }); try { document.exitPointerLock && document.exitPointerLock(); } catch { } save(true); try { rendererRef && rendererRef.dispose(); } catch { } canvas.remove(); ui.remove(); };

    Promise.all([loadThree(), loadSave()]).then(([THREE, sv]) => { if (!stop) run(THREE, sv); }).catch(() => {
      const l = ui.querySelector("#hwLoad");
      if (l) l.innerHTML = "<b>⚠️ Impossible de charger la 3D</b><span>Vérifie ta connexion puis relance le jeu.</span>";
    });

    function run(THREE, sv) {
      s = sv;
      let GRID = C.gridOf(s.tier), K = GRID / C.GRID0;   // taille de la montagne : change à chaque chantier (voir syncWorld)
      const MAXH = C.MAXH;
      // ---------- rendu : couleurs corrigées (sRGB → linéaire), ombres douces, tons cinéma ----------
      const lin = hex => new THREE.Color(hex).convertSRGBToLinear();
      const std = (hex, roughness = 0.85, metalness = 0, o) => new THREE.MeshStandardMaterial(Object.assign({ color: lin(hex), roughness, metalness }, o || {}));
      const small = Math.min(window.innerWidth, window.innerHeight) < 600;
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: !small, powerPreference: "high-performance" });
      rendererRef = renderer;
      let dprCap = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2), dpr = dprCap, perfT = 0, perfN = 0, perfAcc = 0, lastDown = -99, lastUp = -99;   // résolution adaptative
      renderer.setPixelRatio(dpr);
      renderer.outputEncoding = THREE.sRGBEncoding;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.2;
      renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
      renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;   // ombres recalculées ~20×/s seulement
      const scene = new THREE.Scene();
      const HORIZON = 0xd9eaf4;
      scene.background = new THREE.Color(HORIZON);
      scene.fog = new THREE.Fog(HORIZON, 75, 215);
      const cam = new THREE.PerspectiveCamera(45, 800 / 560, 0.5, 420);
      scene.add(new THREE.HemisphereLight(0xdff1ff, 0x5a6b45, 0.95));
      const sun = new THREE.DirectionalLight(0xfff0cf, 1.9); sun.position.set(-32, 52, 26); sun.castShadow = true;
      sun.shadow.mapSize.set(small ? 1024 : 1536, small ? 1024 : 1536);
      Object.assign(sun.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42, near: 5, far: 150 });
      sun.shadow.camera.updateProjectionMatrix();
      sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
      scene.add(sun, sun.target);
      const fill = new THREE.DirectionalLight(0xb9dcff, 0.4); fill.position.set(28, 18, -30); scene.add(fill);
      const sunDir = sun.position.clone().normalize();

      // ---------- textures procédurales (aucun téléchargement : chargement rapide et hors ligne) ----------
      const mkRnd = seed => { let n = seed >>> 0; return () => { n = (n * 1664525 + 1013904223) >>> 0; return n / 4294967296; }; };
      const cnv = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; };
      const texOf = (c, rx, ry) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); t.encoding = THREE.sRGBEncoding; return t; };
      function blockTex(seed, light) {   // pierre grenue, taches, fissures et arêtes biseautées
        const S = 128, [c, g] = cnv(S, S), r = mkRnd(seed);
        g.fillStyle = light ? "#f2f2ee" : "#e6e4df"; g.fillRect(0, 0, S, S);
        for (let i = 0; i < 26; i++) { const x = r() * S, y = r() * S, rad = 10 + r() * 28, a = r() > 0.5, gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, a ? "rgba(255,255,255,.22)" : "rgba(30,24,18,.2)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
        for (let y = 0; y < S; y += 4) for (let x = 0; x < S; x += 4) { const v = r(); g.fillStyle = v > 0.5 ? `rgba(255,255,255,${((v - 0.5) * 0.34).toFixed(3)})` : `rgba(35,28,22,${((0.5 - v) * 0.3).toFixed(3)})`; g.fillRect(x, y, 4, 4); }
        g.strokeStyle = "rgba(35,28,22,.3)"; g.lineWidth = 1.3;
        for (let k = 0; k < 3; k++) { let x = r() * S, y = r() * S; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 5; j++) { x += (r() - 0.5) * 34; y += (r() - 0.5) * 34; g.lineTo(x, y); } g.stroke(); }
        const e = 6;
        g.fillStyle = "rgba(255,255,255,.2)"; g.fillRect(0, 0, S, e); g.fillRect(0, 0, e, S);
        g.fillStyle = "rgba(0,0,0,.26)"; g.fillRect(0, S - e, S, e); g.fillRect(S - e, 0, e, S);
        g.strokeStyle = "rgba(0,0,0,.4)"; g.lineWidth = 2; g.strokeRect(1, 1, S - 2, S - 2);
        return texOf(c, 1, 1);
      }
      const grassDetail = (() => {
        const S = 256, [c, g] = cnv(S, S), r = mkRnd(31);
        g.fillStyle = "#e6ebdc"; g.fillRect(0, 0, S, S);
        for (let i = 0; i < 40; i++) { const x = r() * S, y = r() * S, rad = 14 + r() * 40, gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, r() > 0.5 ? "rgba(255,255,255,.2)" : "rgba(40,70,30,.18)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
        for (let i = 0; i < 1800; i++) { const x = r() * S, y = r() * S, l = 2 + r() * 5, a = (r() - 0.5) * 0.8; g.strokeStyle = r() > 0.5 ? "rgba(255,255,230,.28)" : "rgba(30,60,20,.3)"; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(a) * l, y - Math.cos(a) * l); g.stroke(); }
        return texOf(c, 70, 70);
      })();

      // ---------- ciel : dégradé, halo et disque du soleil ----------
      const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { sunDir: { value: sunDir } },
        vertexShader: "varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: `varying vec3 vD; uniform vec3 sunDir;
          void main(){
            vec3 d = normalize(vD); float h = d.y;
            vec3 hor = vec3(0.85, 0.92, 0.96), mid = vec3(0.50, 0.74, 0.93), top = vec3(0.17, 0.43, 0.80);
            vec3 c = mix(hor, mid, smoothstep(0.0, 0.22, h)); c = mix(c, top, smoothstep(0.18, 0.85, h));
            float s = max(dot(d, normalize(sunDir)), 0.0);
            c += vec3(1.0, 0.78, 0.45) * pow(s, 6.0) * 0.28 + vec3(1.0, 0.9, 0.7) * pow(s, 64.0) * 0.45;
            c = mix(c, vec3(1.0, 0.97, 0.88), smoothstep(0.9993, 0.9998, s));
            if (h < 0.0) c = hor;
            gl_FragColor = vec4(c, 1.0);
          }`
      }));
      sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);

      // ---------- relief : plaine plate autour du chantier, grandes collines et massifs lointains ----------
      const nz = (x, z) => {
        const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi, u = fx * fx * (3 - 2 * fx), w = fz * fz * (3 - 2 * fz);
        const q = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
        return q(xi, zi) * (1 - u) * (1 - w) + q(xi + 1, zi) * u * (1 - w) + q(xi, zi + 1) * (1 - u) * w + q(xi + 1, zi + 1) * u * w;
      };
      const tfbm = (x, z) => (nz(x, z) * 0.5 + nz(x * 2.1, z * 2.1) * 0.25 + nz(x * 4.3, z * 4.3) * 0.125) / 0.875;
      let terrainM = null, dirtM = null, siteG = null, worldFor = 0; const pondMs = [];
      const sst = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
      {
        const tg = new THREE.PlaneGeometry(420, 420, 105, 105); tg.rotateX(-Math.PI / 2);
        const tp = tg.attributes.position, tc = new Float32Array(tp.count * 3), cc = new THREE.Color();
        const gA = lin(0x5a9a42), gB = lin(0x8db451), gF = lin(0x3b7040), gR = lin(0x8b8479), gS = lin(0xf2f7ff);
        for (let i = 0; i < tp.count; i++) {
          const x = tp.getX(i), z = tp.getZ(i), rr = Math.hypot(x, z), ramp = sst(100, 175, rr);
          const rid = 1 - Math.abs(2 * tfbm(x * 0.018 + 3, z * 0.018 + 7) - 1);
          const h = ramp * (10 + 52 * Math.pow(rid, 1.5)) + ramp * 8 * tfbm(x * 0.05, z * 0.05);
          tp.setY(i, h);
          const n1 = tfbm(x * 0.03 + 11, z * 0.03 + 5);
          cc.copy(gA).lerp(gB, n1);
          cc.lerp(gF, sst(3, 18, h) * 0.9);
          cc.lerp(gR, sst(22, 38, h + (n1 - 0.5) * 8));
          cc.lerp(gS, sst(40, 56, h + (n1 - 0.5) * 10));
          tc[i * 3] = cc.r; tc[i * 3 + 1] = cc.g; tc[i * 3 + 2] = cc.b;
        }
        tg.setAttribute("color", new THREE.BufferAttribute(tc, 3));
        const terrain = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ color: 0xffffff, map: grassDetail, vertexColors: true, roughness: 1, flatShading: true }));
        terrain.receiveShadow = true; scene.add(terrain); terrainM = terrain;
      }
      // aire de chantier : terre battue aux bords fondus
      {
        const [dc, dg] = cnv(512, 512), r = mkRnd(73);
        dg.fillStyle = "#8a6d4d"; dg.fillRect(0, 0, 512, 512);
        for (let i = 0; i < 2600; i++) { dg.globalAlpha = 0.1 + r() * 0.22; dg.fillStyle = r() > 0.5 ? "#b09370" : "#5c4630"; const x = r() * 512, y = r() * 512, d = 1 + r() * 4; dg.fillRect(x, y, d, d); }
        for (let i = 0; i < 16; i++) { const x = r() * 512, y = r() * 512, rad = 30 + r() * 60, gr = dg.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, r() > 0.5 ? "rgba(190,160,120,.35)" : "rgba(70,50,30,.3)"); gr.addColorStop(1, "rgba(0,0,0,0)"); dg.globalAlpha = 1; dg.fillStyle = gr; dg.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
        dg.globalAlpha = 1; dg.globalCompositeOperation = "destination-in";
        const mg = dg.createRadialGradient(256, 256, 130, 256, 256, 256); mg.addColorStop(0, "rgba(0,0,0,1)"); mg.addColorStop(0.7, "rgba(0,0,0,.95)"); mg.addColorStop(1, "rgba(0,0,0,0)");
        dg.fillStyle = mg; dg.fillRect(0, 0, 512, 512);
        const dt = texOf(dc, 1, 1); dt.wrapS = dt.wrapT = THREE.ClampToEdgeWrapping;
        const dirt = new THREE.Mesh(new THREE.PlaneGeometry(C.GRID0 * 1.75, C.GRID0 * 1.75), new THREE.MeshStandardMaterial({ map: dt, transparent: true, roughness: 1, depthWrite: false }));
        dirt.rotation.x = -Math.PI / 2; dirt.position.y = 0.02; dirt.receiveShadow = true; scene.add(dirt); dirtM = dirt;
      }
      // lacs
      const ponds = [[-38, 30, 9.5], [44, -34, 7]];
      ponds.forEach(([px, pz, pr]) => {
        const shore = new THREE.Mesh(new THREE.CircleGeometry(pr + 1.3, 40), std(0xcdbb8a, 1)); shore.rotation.x = -Math.PI / 2; shore.position.set(px, 0.03, pz); shore.receiveShadow = true; scene.add(shore);
        const w = new THREE.Mesh(new THREE.CircleGeometry(pr, 40), std(0x3f8fc4, 0.15, 0.1, { transparent: true, opacity: 0.92 })); w.rotation.x = -Math.PI / 2; w.position.set(px, 0.06, pz); scene.add(w);
        pondMs.push({ shore, w, px, pz });
      });

      // ---------- végétation et rochers (instances : très léger) ----------
      const dummy = new THREE.Object3D(), rr = mkRnd(2024), decor = new THREE.Group(); scene.add(decor);
      const okSpot = (x, z, pad) => {
        if (Math.abs(z) < 5.5 + pad && Math.abs(x) < GRID / 2 + 49) return false;           // couloir dégagé le long de la route
        if (Math.hypot(x - (-21 - (GRID - C.GRID0) / 2), z + 8.5) < 5 + pad) return false;   // cabane de chantier
        for (const [px, pz, pr] of ponds) if (Math.hypot(x - px * K, z - pz * K) < pr * K + pad + 1.6) return false;
        return true;
      };
      function spots(n, r0, r1, bias, pad) {
        const out = []; let tries = 0;
        while (out.length < n && tries++ < n * 40) {
          const a = rr() * 6.2832, rad = r0 + (r1 - r0) * Math.sqrt(rr()) + (K - 1) * 22, x = Math.cos(a) * rad, z = Math.sin(a) * rad;
          if (!okSpot(x, z, pad || 0)) continue;
          if (bias && nz(x * 0.07 + 5, z * 0.07 + 9) < bias) continue;
          out.push([x, z]);
        }
        return out;
      }
      const mk = (g, m, n, shadow) => { const im = new THREE.InstancedMesh(g, m, n); im.castShadow = !!shadow; im.frustumCulled = false; decor.add(im); return im; };
      const put = (im, i, x, y, z, sx, sy, sz, ry, color) => { dummy.position.set(x, y, z); dummy.scale.set(sx, sy, sz); dummy.rotation.set(0, ry || 0, 0); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); if (color) im.setColorAt(i, color); };
      const tmpC = new THREE.Color();
      function buildDecor() {
        while (decor.children.length) { const o = decor.children[0]; decor.remove(o); if (o.geometry) o.geometry.dispose(); }
        const greens = [0x2f6b3d, 0x3d7a43, 0x4c8a4a, 0x2a5e3a].map(lin);
        const pines = spots(260, 25, 92, 0.42, 0), n = pines.length, trunkG = new THREE.CylinderGeometry(0.16, 0.24, 1, 6), coneG = new THREE.ConeGeometry(1, 1, 8);
        const pT = mk(trunkG, std(0x6e4f38, 1), n, true), pC = [0, 1, 2].map(() => mk(coneG, std(0xffffff, 0.95, 0, { flatShading: true }), n, true));
        pines.forEach(([x, z], i) => {
          const h = 3.6 + rr() * 3.4, w = (0.85 + rr() * 0.5) * (h / 5), ry = rr() * 6.28, g = greens[Math.floor(rr() * greens.length)];
          put(pT, i, x, h * 0.2, z, 1, h * 0.4, 1, ry);
          for (let j = 0; j < 3; j++) { const ch = h * 0.42, base = h * (0.3 + j * 0.2); tmpC.copy(g).multiplyScalar(0.9 + j * 0.1); put(pC[j], i, x, base + ch / 2, z, (1.55 - j * 0.34) * w, ch, (1.55 - j * 0.34) * w, ry, tmpC); }
        });
        const crowns = [0x5f9c45, 0x78a84a, 0x4d8c47, 0xd98a2f, 0xc9a23a].map(lin);
        const round = spots(75, 24, 85, 0.5, 1), m = round.length, rT = mk(trunkG, std(0x6a4a33, 1), m, true), rC = mk(new THREE.IcosahedronGeometry(1, 1), std(0xffffff, 0.95, 0, { flatShading: true }), m, true);
        round.forEach(([x, z], i) => {
          const h = 2.6 + rr() * 2, r = 1.3 + rr() * 0.9, c = crowns[Math.floor(Math.pow(rr(), 1.6) * crowns.length)];
          put(rT, i, x, h * 0.25, z, 1.3, h * 0.5, 1.3, 0); tmpC.copy(c).multiplyScalar(0.85 + rr() * 0.3);
          put(rC, i, x, h * 0.5 + r * 0.7, z, r * 1.1, r * 0.9, r * 1.1, rr() * 6.28, tmpC);
        });
        const rocks = spots(60, 22, 80, 0, 0), rk = mk(new THREE.DodecahedronGeometry(1, 0), std(0xffffff, 0.95, 0, { flatShading: true }), rocks.length, true);
        rocks.forEach(([x, z], i) => { const s1 = 0.5 + Math.pow(rr(), 2) * 1.5; dummy.rotation.set(rr() * 3, rr() * 3, rr() * 3); dummy.position.set(x, s1 * 0.35, z); dummy.scale.set(s1, s1 * (0.55 + rr() * 0.4), s1 * (0.8 + rr() * 0.4)); dummy.updateMatrix(); rk.setMatrixAt(i, dummy.matrix); tmpC.set(lin(0x8d887e)).multiplyScalar(0.75 + rr() * 0.4); rk.setColorAt(i, tmpC); });
        const bushes = spots(100, 22, 70, 0.4, 0), bu = mk(new THREE.IcosahedronGeometry(1, 1), std(0xffffff, 1, 0, { flatShading: true }), bushes.length, false);
        bushes.forEach(([x, z], i) => { const s1 = 0.45 + rr() * 0.5; tmpC.set(lin(rr() > 0.5 ? 0x3f7a40 : 0x5a9145)); put(bu, i, x, s1 * 0.5, z, s1 * 1.2, s1 * 0.8, s1 * 1.2, rr() * 6, tmpC); });
        const fl = spots(260, 21, 66, 0.3, 0), fc = [0xffffff, 0xffd93b, 0xff7aa8, 0xb98cff, 0xff8a4d].map(lin), fm = mk(new THREE.SphereGeometry(0.1, 6, 5), std(0xffffff, 0.8), fl.length, false);
        fl.forEach(([x, z], i) => put(fm, i, x, 0.13, z, 1, 1, 1, 0, fc[Math.floor(rr() * fc.length)]));
      }
      buildDecor();

      // ---------- nuages qui dérivent et oiseaux ----------
      const clouds = [], birds = [];
      {
        const cm0 = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true, transparent: true, opacity: 0.94 });
        for (let i = 0; i < 10; i++) {
          const g = new THREE.Group(), n = 4 + (i % 3);
          for (let j = 0; j < n; j++) { const p = new THREE.Mesh(new THREE.IcosahedronGeometry(2.6 + rr() * 2.2, 1), cm0); p.position.set((j - n / 2) * 3.4 + rr(), rr() * 1.4, (rr() - 0.5) * 3.5); p.scale.y = 0.6; g.add(p); }
          g.scale.setScalar(1.3 + rr() * 0.9); scene.add(g);
          clouds.push({ g, a: i / 10 * 6.283 + rr(), r: 115 + rr() * 60, y: 58 + rr() * 26, sp: 0.0035 + rr() * 0.004 });
        }
        const wingGeo = sgn => { const gg = new THREE.BufferGeometry(); gg.setAttribute("position", new THREE.BufferAttribute(new Float32Array([0, 0, -0.16, 0, 0, 0.16, sgn * 0.85, 0, 0.02]), 3)); gg.computeVertexNormals(); return gg; };
        const bm = new THREE.MeshBasicMaterial({ color: 0x2a3440, side: THREE.DoubleSide, fog: false });
        for (let i = 0; i < 7; i++) {
          const g = new THREE.Group(), wl = new THREE.Mesh(wingGeo(-1), bm), wr = new THREE.Mesh(wingGeo(1), bm); g.add(wl, wr); g.scale.setScalar(1.6); scene.add(g);
          birds.push({ g, wl, wr, a: rr() * 6.28, r: 22 + rr() * 40, y: 22 + rr() * 16, sp: (0.22 + rr() * 0.2) * (i % 2 ? 1 : -1), ph: rr() * 6, cx: (rr() - 0.5) * 30, cz: (rr() - 0.5) * 30 });
        }
      }

      // ---------- la montagne double à chaque chantier : tout ce qui dépend de sa taille suit ----------
      function syncWorld() {
        const g = C.gridOf(s.tier);
        if (g === worldFor) return;
        const first = worldFor === 0;
        worldFor = g; GRID = g; K = g / C.GRID0; off = GRID / 2 - 0.5; SEC = GRID + 2 * APP; CK = GRID * GRID;
        const F = Math.max(1, K * 0.85);   // vue, brouillard et ombres s'élargissent avec la montagne
        scene.fog.near = 75 * F; scene.fog.far = 215 * F; cam.far = 420 * F; cam.updateProjectionMatrix();
        sun.position.set(-32 * F, 52 * F, 26 * F);
        Object.assign(sun.shadow.camera, { left: -42 * F, right: 42 * F, top: 42 * F, bottom: -42 * F, near: 5, far: 150 * F }); sun.shadow.camera.updateProjectionMatrix();
        if (terrainM) terrainM.scale.set(K, 1, K);
        if (dirtM) dirtM.scale.set(K, K, 1);
        pondMs.forEach(p => { p.shore.position.set(p.px * K, 0.03, p.pz * K); p.shore.scale.set(K, K, 1); p.w.position.set(p.px * K, 0.06, p.pz * K); p.w.scale.set(K, K, 1); });
        if (siteG) siteG.position.x = -(GRID - C.GRID0) / 2;
        if (!first) { makeRoad(); shown = ""; buildDecor(); crewKey = ""; }
      }
      // ---------- montagne ----------
      let mesh = null, capMesh = null, ids = null, capOf = null, ix, iz, iy, it, hp, N = 0, dirty = false;
      let off = GRID / 2 - 0.5;
      const bt = blockTex(119);
      const blockMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: bt, bumpMap: bt, bumpScale: 0.5, roughness: 0.92, metalness: 0.02 });
      // minerai (aKind 1) : éclats turquoise qui brillent · coffre (aKind 2) : or étincelant
      blockMat.onBeforeCompile = sh => {
        sh.vertexShader = sh.vertexShader
          .replace("#include <common>", "#include <common>\nattribute float aKind;\nvarying float vKind;\nvarying vec2 vUvB;")
          .replace("#include <begin_vertex>", "#include <begin_vertex>\nvKind = aKind; vUvB = uv;");
        sh.fragmentShader = sh.fragmentShader
          .replace("#include <common>", "#include <common>\nvarying float vKind;\nvarying vec2 vUvB;\nfloat hh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }")
          .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
            if (vKind > 0.5) {
              vec2 q = vUvB * 4.0; vec2 cell = floor(q); vec2 f = fract(q) - 0.5;
              float on = step(0.52, hh(cell + vKind * 13.0)) * smoothstep(0.36, 0.12, length(f - (vec2(hh(cell + 3.1), hh(cell + 7.7)) - 0.5) * 0.3));
              vec3 gem = vKind > 1.5 ? vec3(1.0, 0.82, 0.25) : vec3(0.35, 1.0, 0.95);
              totalEmissiveRadiance += gem * on * 0.9;
              diffuseColor.rgb = mix(diffuseColor.rgb, gem * 0.8, on);
              if (vKind > 1.5) totalEmissiveRadiance += vec3(0.5, 0.36, 0.05) * 0.35;
            }`);
      };
      const capMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: blockTex(211, true), roughness: 0.96 });
      const hide = i => { dummy.position.set(0, -500, 0); dummy.scale.set(0, 0, 0); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); if (capMesh && capOf[i] >= 0) capMesh.setMatrixAt(capOf[i], dummy.matrix); dirty = true; };
      const CAPS = [[0, 0x4f9a3f], [6, 0x6fae47], [11, 0x93a95a], [14, 0xa9a995], [17, 0xf2f7ff]].map(([a, h]) => [a, lin(h)]);
      const capColor = (alt, out) => {   // prairie → alpage → roche → neige selon l'altitude
        if (alt <= CAPS[0][0]) return out.copy(CAPS[0][1]);
        for (let k = 1; k < CAPS.length; k++) if (alt <= CAPS[k][0]) return out.copy(CAPS[k - 1][1]).lerp(CAPS[k][1], (alt - CAPS[k - 1][0]) / (CAPS[k][0] - CAPS[k - 1][0]));
        return out.copy(CAPS[CAPS.length - 1][1]);
      };
      function build() {
        if (mesh) { scene.remove(mesh); mesh.geometry.dispose(); mesh.dispose && mesh.dispose(); }
        if (capMesh) { scene.remove(capMesh); capMesh.geometry.dispose(); capMesh = null; }
        syncWorld();   // la montagne change de taille d'un chantier à l'autre
        const tier = s.tier, list = [], caps = [];
        ids = new Int32Array(GRID * GRID * MAXH).fill(-1);
        for (let z = 0; z < GRID; z++) for (let x = 0; x < GRID; x++) { const h0 = C.initH(x, z, tier); for (let y = 0; y < h0; y++) list.push([x, z, y]); }
        N = list.length; ix = new Uint8Array(N); iz = new Uint8Array(N); iy = new Uint8Array(N); it = new Uint8Array(N); hp = new Float32Array(N); capOf = new Int32Array(N).fill(-1);
        const kind = new Float32Array(N), geo = new THREE.BoxGeometry(0.985, 0.985, 0.985);
        geo.setAttribute("aKind", new THREE.InstancedBufferAttribute(kind, 1));
        mesh = new THREE.InstancedMesh(geo, blockMat, N);
        mesh.frustumCulled = false; mesh.castShadow = true; mesh.receiveShadow = true;
        const col = new THREE.Color(), tint = lin(0xffd84a), warm = lin(0xb9b2a4), teal = lin(0x62d4d1), dark = lin(0x272b42);
        list.forEach(([x, z, y], i) => {
          const h0 = C.initH(x, z, tier);
          ix[i] = x; iz[i] = z; iy[i] = y; ids[(z * GRID + x) * MAXH + y] = i;
          const t = C.blockType(x, z, y, tier); it[i] = t; hp[i] = C.hpOf(x, z, y, tier);
          kind[i] = t === 4 ? 2 : t === 2 ? 1 : 0;
          col.setHex(C.BLOCKS[t].c).convertSRGBToLinear();
          const rel = y / Math.max(1, h0 - 1);
          col.multiplyScalar((0.80 + ((x * 7 + z * 13 + y * 5) % 13) * 0.022) * (0.76 + 0.24 * rel));   // variation + ombre douce vers le bas
          if (t === 1) col.lerp(warm, Math.max(0, Math.min(1, (y - 9) / 16)) * 0.3);                    // roche plus claire en altitude
          else if (t === 2) col.lerp(teal, 0.14);
          else if (t === 3) col.lerp(dark, 0.18);
          if (C.inCorr(x, z, tier)) col.lerp(tint, 0.2);   // tracé de l'autoroute : teinté en doré
          mesh.setColorAt(i, col);
          if (y === h0 - 1 && t === 0) { capOf[i] = caps.length; caps.push(i); }
        });
        // couche d'herbe / neige sur le dessus des colonnes
        capMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.15, 1), capMat, Math.max(1, caps.length));
        capMesh.frustumCulled = false; capMesh.castShadow = true; capMesh.receiveShadow = true;
        caps.forEach((i, k) => {
          const x = ix[i], z = iz[i], y = iy[i], rn = ((x * 73 + z * 151 + y * 31) % 97) / 97;
          capColor(y + 1 + (rn - 0.5) * 3.2, col); col.multiplyScalar(0.92 + rn * 0.16);
          capMesh.setColorAt(k, col);
          dummy.position.set(x - off, y + 0.93, z - off); dummy.scale.set(1, 1, 1); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); capMesh.setMatrixAt(k, dummy.matrix);
        });
        list.forEach(([x, z, y], i) => {
          if (y >= s.heights[z * GRID + x]) hide(i);
          else { dummy.position.set(x - off, y + 0.5, z - off); dummy.scale.set(1, 1, 1); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); }
        });
        mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        capMesh.instanceMatrix.needsUpdate = true; if (capMesh.instanceColor) capMesh.instanceColor.needsUpdate = true;
        scene.add(mesh, capMesh);
        buildRoad(); buildCrew();
        if (walk) { P.y = footH(P.x, P.z); P.vy = 0; }
      }

      // ---------- route et voitures ----------
      const roadG = new THREE.Group(); scene.add(roadG);
      const APP = 4, SL = 1, RZ = 0; let SEC = GRID + 2 * APP;   // route : 4 de plateforme à chaque bout + une tranche par colonne de montagne, au centre
      const road = [];
      function makeRoad() {
        while (roadG.children.length) { const o = roadG.children[0]; roadG.remove(o); if (o.geometry) o.geometry.dispose(); }
        road.length = 0;
        const [ac, ag] = cnv(64, 256), ar = mkRnd(5);   // bitume : grain fin, 1 × 4 unités
        ag.fillStyle = "#454c59"; ag.fillRect(0, 0, 64, 256);
        for (let i = 0; i < 1500; i++) { ag.fillStyle = ar() > 0.5 ? "rgba(255,255,255,.07)" : "rgba(0,0,0,.14)"; ag.fillRect(ar() * 64, ar() * 256, 1 + ar() * 2, 1 + ar() * 2); }
        const am = std(0xffffff, 0.85, 0, { map: texOf(ac, 1, 1) });
        const lm = std(0xf6f6f0, 0.6), gm = std(0x9a8f74, 1), curb = std(0xd9d9d2, 0.9), rail = std(0xc3ccd6, 0.35, 0.75), post = std(0x6b7480, 0.7, 0.4);
        const poleM = std(0x59616b, 0.5, 0.6), lampM = std(0xffffff, 0.4, 0, { emissive: lin(0xfff1b0), emissiveIntensity: 1.4 });
        const HW = C.CORR_W / 2;
        const box = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; roadG.add(b); return b; };
        for (let i = 0; i < SEC; i++) {
          const x = -(GRID + 8) / 2 + (i + 0.5) * SL, parts = [];
          const g = box(SL, 0.05, C.CORR_W + 1.4, gm, x, 0.03, RZ); g.castShadow = false;
          parts.push(box(SL, 0.25, C.CORR_W, am, x, 0.14, RZ));
          parts.push(box(SL * 0.5, 0.02, 0.1, lm, x, 0.275, RZ));
          for (const sz of [-1, 1]) {
            parts.push(box(SL, 0.02, 0.1, lm, x, 0.275, RZ + sz * (HW - 0.2)));
            parts.push(box(SL, 0.12, 0.3, curb, x, 0.31, RZ + sz * (HW + 0.15)));
            parts.push(box(SL, 0.1, 0.04, rail, x, 0.62, RZ + sz * (HW + 0.3)));
            parts.push(box(0.06, 0.4, 0.06, post, x + 0.35, 0.47, RZ + sz * (HW + 0.3)));
          }
          if (i % 6 === 2) {   // lampadaire (un côté sur deux)
            const sz = (Math.floor(i / 6) % 2) ? 1 : -1, zz = RZ + sz * (HW + 0.7);
            parts.push(box(0.1, 3, 0.1, poleM, x, 1.5, zz));
            parts.push(box(0.1, 0.1, 0.9, poleM, x, 3.0, zz - sz * 0.4));
            { const lp = box(0.3, 0.1, 0.3, lampM, x, 2.93, zz - sz * 0.8); lp.castShadow = false; parts.push(lp); }
          }
          parts.forEach(p => { p.visible = false; });
          road.push({ parts });
        }
      }
      makeRoad();
      // chantier : cabane, cônes, barrières et panneau
      {
        const site = new THREE.Group(); scene.add(site); siteG = site;
        const sb = (w, h, d, m, x, y, z, ry) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); if (ry) b.rotation.y = ry; b.castShadow = true; b.receiveShadow = true; site.add(b); return b; };
        const cab = new THREE.Group(); cab.position.set(-21, 0, -8.5); cab.rotation.y = 0.45; site.add(cab);
        const cb = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; cab.add(b); return b; };
        cb(4.2, 2.1, 2.1, std(0x3f7fc0, 0.6, 0.2), 0, 1.15, 0); cb(4.4, 0.16, 2.3, std(0xdfe5ea, 0.5, 0.3), 0, 2.28, 0);
        cb(0.8, 1.5, 0.06, std(0x2a4766, 0.7), 1.2, 0.85, 1.07); cb(1.1, 0.7, 0.06, std(0xbfe6ff, 0.15, 0.2, { emissive: lin(0x7fb8e0), emissiveIntensity: 0.35 }), -0.9, 1.35, 1.07);
        cb(0.5, 0.5, 0.5, std(0x2a4766, 0.7), -1.6, 0.25, 1.4);
        const cone = new THREE.Group(), cmat = std(0xff6a1a, 0.6), wmat = std(0xffffff, 0.6);
        { const a = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.7, 12), cmat); a.position.y = 0.4; const b = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.19, 0.13, 12), wmat); b.position.y = 0.4; const c = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.05, 0.62), std(0x2c2c2c, 0.9)); c.position.y = 0.03; cone.add(a, b, c); }
        [[-18, -3.2], [-16, -3.2], [-14.2, -3.2], [-18, 3.2], [-16, 3.2], [-14.2, 3.2], [-19.5, -1.2], [-19.5, 1.2]].forEach(([x, z]) => { const c = cone.clone(); c.position.set(x, 0, z); c.traverse(o => { if (o.isMesh) o.castShadow = true; }); site.add(c); });
        const [bc, bg] = cnv(128, 32); for (let k = 0; k < 8; k++) { bg.fillStyle = k % 2 ? "#fff" : "#e8421c"; bg.beginPath(); bg.moveTo(k * 16, 0); bg.lineTo(k * 16 + 16, 0); bg.lineTo(k * 16 + 4, 32); bg.lineTo(k * 16 - 12, 32); bg.fill(); }
        const stripe = std(0xffffff, 0.7, 0, { map: texOf(bc, 1, 1) });
        [[-18, -4.4], [-18, 4.4]].forEach(([x, z]) => { sb(0.08, 0.9, 0.08, std(0x3a3a3a), x, 0.45, z - 0.8); sb(0.08, 0.9, 0.08, std(0x3a3a3a), x, 0.45, z + 0.8); sb(0.08, 0.34, 1.9, stripe, x, 0.78, z); });
        const [pc, pg] = cnv(256, 160); pg.fillStyle = "#1c5fb0"; pg.fillRect(0, 0, 256, 160); pg.strokeStyle = "#fff"; pg.lineWidth = 6; pg.strokeRect(8, 8, 240, 144);
        pg.fillStyle = "#fff"; pg.textAlign = "center"; pg.font = "800 62px sans-serif"; pg.fillText("A1", 128, 72); pg.font = "700 26px sans-serif"; pg.fillText("AUTOROUTE", 128, 106); pg.fillStyle = "#ffd23f"; pg.font = "800 24px sans-serif"; pg.fillText("CHANTIER", 128, 140);
        sb(0.1, 2.6, 0.1, std(0x59616b, 0.5, 0.5), -20, 1.3, 5.6);
        const board = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.375), new THREE.MeshStandardMaterial({ map: (() => { const t = new THREE.CanvasTexture(pc); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; })(), roughness: 0.5, side: THREE.DoubleSide }));
        board.position.set(-20, 2.9, 5.6); board.rotation.y = -Math.PI / 2 + 0.25; board.castShadow = true; site.add(board);
      }
      const cars = [];
      {
        const cc = [0xff4d6d, 0x3ec6ff, 0xffd23f, 0x7bff7b, 0xf2f2f2, 0xb48cff];
        const glass = std(0x1f3345, 0.12, 0.35), dark = std(0x202631, 0.9), lampMat = new THREE.MeshBasicMaterial({ color: 0xfff0b0 }), tail = new THREE.MeshBasicMaterial({ color: 0xff2a2a });
        cc.forEach((c, i) => {
          const g = new THREE.Group(), paint = std(c, 0.3, 0.35);
          const b = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.42, 0.82), paint); b.position.y = 0.43;
          const t = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.38, 0.68), glass); t.position.set(-0.08, 0.81, 0);
          const hood = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.12, 0.78), paint); hood.position.set(0.55, 0.68, 0);
          const roof = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.05, 0.62), paint); roof.position.set(-0.08, 1.02, 0);
          g.add(b, t, hood, roof);
          for (const z of [-0.43, 0.43]) for (const x of [-0.48, 0.48]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.12, 14), dark); w.rotation.x = Math.PI / 2; w.position.set(x, 0.25, z); g.add(w); }
          for (const z of [-0.25, 0.25]) { const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 0.16), lampMat); lamp.position.set(0.84, 0.49, z); g.add(lamp); const tl = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.09, 0.15), tail); tl.position.set(-0.84, 0.5, z); g.add(tl); }
          g.traverse(o => { if (o.isMesh) o.castShadow = true; });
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
        road.forEach((r, i) => { r.parts.forEach(p => { p.visible = vis[i]; }); });
        const done = C.roadDone(s);   // les voitures ne roulent que quand l'autoroute traverse toute la montagne
        cars.forEach(c => { c.g.visible = done; });
      }

      // ---------- équipe (décor) ----------
      const crewG = new THREE.Group(); scene.add(crewG);
      let crew = [], crewKey = "";
      const cm = (color, roughness=0.78, metalness=0) => std(color, roughness, metalness);
      const mkm = (g, geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
      // ressources partagées pour les modèles de l'équipe (évite des centaines de géométries / matériaux identiques)
      const GSc = new Map(), GS = {};
      ["Box", "Cylinder", "Sphere", "Torus", "Cone"].forEach(k => { GS[k] = (...a) => { const key = k + a.join(","); let g = GSc.get(key); if (!g) { g = new THREE[k + "Geometry"](...a); GSc.set(key, g); } return g; }; });
      const cmSc = new Map(), mbSc = new Map(); let reflM = null;
      const cmS = (color, roughness = 0.78, metalness = 0) => { const key = color + "," + roughness + "," + metalness; let m = cmSc.get(key); if (!m) { m = std(color, roughness, metalness); cmSc.set(key, m); } return m; };
      const mbS = color => { let m = mbSc.get(color); if (!m) { m = new THREE.MeshBasicMaterial({ color }); mbSc.set(color, m); } return m; };
      function workerModel() {
        const g=new THREE.Group(), orange=cmS(0xf07825,0.7), yellow=cmS(0xffc928,0.5), skin=cmS(0xf0bd98,0.6), navy=cmS(0x26374e,0.8), brown=cmS(0x5a3a22,0.85), steel=cmS(0x9aa6ae,0.35,0.6), pink=cmS(0xe89a8a,0.8);
        const lampM=mbS(0xfff2a8), white=mbS(0xffffff), black=mbS(0x1a1d22);
        const refl=reflM||(reflM=new THREE.MeshStandardMaterial({color:lin(0xe8f0f4),roughness:0.25,metalness:0.4,emissive:lin(0x223344)}));
        for(const x of [-0.13,0.13]){ mkm(g,GS.Cylinder(0.085,0.095,0.36,10),navy,x,0.3,0); mkm(g,GS.Box(0.2,0.12,0.26),brown,x,0.07,0.04); mkm(g,GS.Sphere(0.1,10,8),brown,x,0.09,0.16).scale.set(1,0.75,0.8); }
        mkm(g,GS.Cylinder(0.25,0.27,0.52,14),orange,0,0.82,0);
        mkm(g,GS.Cylinder(0.28,0.285,0.3,14),yellow,0,0.86,0);
        for(const y of [0.78,0.95]){ const r=mkm(g,GS.Torus(0.287,0.02,6,18),refl,0,y,0); r.rotation.x=Math.PI/2; }
        mkm(g,GS.Cylinder(0.275,0.275,0.06,14),brown,0,0.6,0); mkm(g,GS.Box(0.08,0.07,0.02),steel,0,0.6,0.275);
        mkm(g,GS.Cylinder(0.07,0.08,0.08,8),skin,0,1.12,0);
        mkm(g,GS.Sphere(0.2,18,14),skin,0,1.3,0);
        for(const x of [-0.075,0.075]){ mkm(g,GS.Sphere(0.048,10,8),white,x,1.33,0.165).scale.set(1,1.15,0.6); mkm(g,GS.Sphere(0.026,8,6),black,x,1.33,0.195); mkm(g,GS.Sphere(0.035,8,6),pink,x*1.9,1.26,0.15).scale.set(1,0.7,0.5); mkm(g,GS.Box(0.08,0.016,0.02),brown,x,1.4,0.185).rotation.z=x>0?0.15:-0.15; }
        mkm(g,GS.Sphere(0.034,8,6),skin,0,1.285,0.2);
        const sm=mkm(g,GS.Torus(0.06,0.011,6,12,Math.PI),black,0,1.255,0.185); sm.rotation.z=Math.PI;
        mkm(g,GS.Sphere(0.235,18,10,0,Math.PI*2,0,Math.PI/2),yellow,0,1.36,0);
        mkm(g,GS.Cylinder(0.275,0.275,0.035,18),yellow,0,1.37,0);
        mkm(g,GS.Box(0.06,0.05,0.4),yellow,0,1.6,0);
        mkm(g,GS.Cylinder(0.04,0.04,0.05,10),lampM,0,1.5,0.235).rotation.x=Math.PI/2;
        const arms=[];
        for(const x of [-0.31,0.31]){const p=new THREE.Group();p.position.set(x,1.05,0);mkm(p,GS.Cylinder(0.065,0.075,0.4,10),orange,0,-0.2,0);mkm(p,GS.Sphere(0.08,10,8),brown,0,-0.43,0);
          if(x>0){const st=mkm(p,GS.Cylinder(0.018,0.018,0.62,6),brown,0,-0.43,0.2);st.rotation.x=Math.PI/2;mkm(p,GS.Box(0.05,0.05,0.34),steel,0,-0.43,0.52).rotation.y=0;const ph=mkm(p,GS.Box(0.34,0.05,0.05),steel,0,-0.43,0.5);ph.rotation.z=0;}
          g.add(p);arms.push(p);}
        mkm(g,GS.Box(0.28,0.4,0.17),navy,0,0.88,-0.26);
        return {g,arms};
      }
      function machineModel(kind) {
        const g=new THREE.Group(), yellow=cmS(0xffc928,0.5,0.1), dark=cmS(0x353b44,0.55,0.35), steel=cmS(0x8e9aa2,0.35,0.55), glass=cmS(0x2a5f80,0.1,0.4), rubber=cmS(0x1b1e23,0.95);
        const beaconM=mbS(0xff8a1c), lampM=mbS(0xfff2b0);
        for(const z of [-0.6,0.6]){
          mkm(g,GS.Box(1.0,0.34,0.28),rubber,0,0.25,z);
          for(const x of [-0.5,0.5]){ mkm(g,GS.Cylinder(0.17,0.17,0.28,16),rubber,x,0.25,z).rotation.x=Math.PI/2; mkm(g,GS.Cylinder(0.085,0.085,0.3,10),steel,x,0.25,z).rotation.x=Math.PI/2; }
          for(let x=-0.5;x<=0.51;x+=0.2){ mkm(g,GS.Box(0.09,0.04,0.3),dark,x,0.43,z); mkm(g,GS.Box(0.09,0.04,0.3),dark,x,0.07,z); }
          for(const x of [-0.25,0,0.25]) mkm(g,GS.Cylinder(0.07,0.07,0.3,8),steel,x,0.18,z).rotation.x=Math.PI/2;
        }
        mkm(g,GS.Box(1.0,0.14,0.98),dark,0,0.42,0);
        mkm(g,GS.Box(1.0,0.4,0.88),yellow,-0.05,0.69,0);
        mkm(g,GS.Box(1.01,0.05,0.89),dark,-0.05,0.8,0);
        mkm(g,GS.Box(0.34,0.5,0.86),dark,0.62,0.7,0);
        mkm(g,GS.Box(0.6,0.62,0.66),glass,0.3,1.2,0);
        for(const x of [0.01,0.59])for(const z of [-0.33,0.33]) mkm(g,GS.Box(0.05,0.66,0.05),yellow,x,1.2,z);
        mkm(g,GS.Box(0.72,0.07,0.8),yellow,0.3,1.55,0);
        for(const z of [-0.25,0.25]) mkm(g,GS.Box(0.06,0.08,0.14),lampM,-0.04,1.52,z);
        mkm(g,GS.Cylinder(0.06,0.07,0.04,10),dark,0.5,1.6,0.25);
        g.userData.beacon=mkm(g,GS.Sphere(0.075,10,8),beaconM,0.5,1.67,0.25);
        mkm(g,GS.Cylinder(0.035,0.035,0.42,8),dark,0.72,1.18,-0.3);
        if(kind==="dozer"){
          const bl=new THREE.Group(); bl.position.set(-0.92,0,0); g.add(bl); g.userData.blade=bl;
          mkm(bl,GS.Box(0.12,0.62,1.5),steel,0,0.5,0); mkm(bl,GS.Box(0.2,0.1,1.5),yellow,-0.03,0.84,0); mkm(bl,GS.Box(0.16,0.06,1.5),dark,-0.02,0.19,0);
          for(const z of [-0.55,0.55]){ mkm(g,GS.Box(0.5,0.1,0.1),steel,-0.68,0.42,z); const h=mkm(g,GS.Cylinder(0.035,0.035,0.5,8),steel,-0.7,0.78,z*0.7); h.rotation.z=1.2; }
        } else {
          const bp=new THREE.Group(); bp.position.set(-0.5,0.9,0); g.add(bp); g.userData.boom=bp;
          mkm(bp,GS.Box(0.95,0.17,0.2),yellow,-0.22,0.24,0).rotation.z=-0.48;
          mkm(bp,GS.Cylinder(0.03,0.03,0.45,8),steel,-0.22,0.12,0.13).rotation.z=0.62;
          mkm(bp,GS.Box(0.16,0.76,0.18),yellow,-0.62,-0.12,0).rotation.z=-0.3;
          mkm(bp,GS.Box(0.34,0.24,0.5),steel,-0.82,-0.5,0);
          for(const z of [-0.18,0,0.18]) mkm(bp,GS.Box(0.1,0.1,0.06),dark,-1.0,-0.58,z);
        }
        return g;
      }
      function dumpTruckModel() {
        const g=new THREE.Group(),yellow=cmS(0xf5b91e),steel=cmS(0x87939b,0.45,0.4),glass=cmS(0x25465b,0.2),rubber=cmS(0x20242a);
        const chassis=new THREE.Mesh(GS.Box(1.9,0.22,0.86),steel);chassis.position.y=0.48;g.add(chassis);
        const cab=new THREE.Mesh(GS.Box(0.72,0.78,0.82),yellow);cab.position.set(0.58,0.88,0);g.add(cab);
        const wind=new THREE.Mesh(GS.Box(0.04,0.42,0.64),glass);wind.position.set(0.96,0.95,0);g.add(wind);
        const bed=new THREE.Mesh(GS.Box(1.05,0.56,0.84),steel);bed.position.set(-0.48,0.88,0);g.add(bed);
        const bedfloor=new THREE.Mesh(GS.Box(0.98,0.06,0.76),cmS(0x59636a));bedfloor.position.set(-0.48,1.18,0);g.add(bedfloor);
        for(const x of [-0.76,0.56])for(const z of [-0.48,0.48]){const w=new THREE.Mesh(GS.Cylinder(0.26,0.26,0.15,14),rubber);w.rotation.x=Math.PI/2;w.position.set(x,0.25,z);g.add(w);const hub=new THREE.Mesh(GS.Cylinder(0.1,0.1,0.16,12),steel);hub.rotation.x=Math.PI/2;hub.position.copy(w.position);g.add(hub);}
        mkm(g,GS.Box(1.1,0.06,0.9),cmS(0xf5b91e),-0.48,1.18,0);
        for(const z of [-0.36,0.36]) mkm(g,GS.Cylinder(0.03,0.03,0.6,8),cmS(0xaab4bb,0.3,0.7),0.2,1.15,z);
        mkm(g,GS.Cylinder(0.06,0.07,0.04,10),cmS(0x353b44),0.55,1.28,0.22);
        g.userData.beacon=mkm(g,GS.Sphere(0.075,10,8),mbS(0xff8a1c),0.55,1.35,0.22);
        return g;
      }
      // les ouvriers et les machines vont sur les blocs du tracé et creusent vraiment à côté (ceux visés par les barres de vie en priorité)
      function crewPick(c, i) {
        c.age = Math.random() * 3; c.col = -1;
        const wc = workCols();
        if (wc.length && Math.random() < 0.8) c.col = wc[i % wc.length];
        else for (let q = 0; q < 14; q++) { const x = Math.floor(Math.random() * GRID), z = C.corrZ0(s.tier) + Math.floor(Math.random() * C.CORR_W), k = z * GRID + x; if (s.heights[k] > 0) { c.col = k; break; } }
      }
      function buildCrew() {
        const w=C.owned(s,0)+C.owned(s,1), m=C.owned(s,2)+C.owned(s,3)+C.owned(s,4), a=C.owned(s,5)+C.owned(s,6)+C.owned(s,7);
        const nw=Math.min(10,w?1+Math.floor(Math.log2(w+1)):0),nm=Math.min(5,m?1+Math.floor(Math.log2(m+1)/1.5):0),na=Math.min(3,a);
        const key=nw+","+nm+","+na;if(key===crewKey)return;crewKey=key;
        while(crewG.children.length)crewG.remove(crewG.children[0]);crew=[];
        const R=GRID/2+1.6, mkc=(g,a,r,i,o)=>Object.assign({g,x:Math.cos(a)*r,z:Math.sin(a)*r,y:0,ry:0,col:-1,age:99,side:i%2?1:-1,j:((i*37)%10)/10*0.8-0.4},o);
        for(let i=0;i<nw;i++){const worker=workerModel();crewG.add(worker.g);crew.push(mkc(worker.g,i/Math.max(1,nw)*6.283,R,i,{arms:worker.arms,kind:"worker",spd:2.0+(i%3)*0.25}));}
        for(let i=0;i<nm;i++){const kind=i%3===2?"truck":i%3===1?"dozer":"excavator",g=kind==="truck"?dumpTruckModel():machineModel(kind);crewG.add(g);crew.push(mkc(g,3.14+i*1.3,R+2.4,i,{big:true,kind,spd:1.4}));}
        for(let i=0;i<na;i++){const g=machineModel("excavator");g.scale.setScalar(1.2);crewG.add(g);crew.push(mkc(g,i*2.1+0.5,R+5,i,{big:true,kind:"heavy",spd:1.0}));}
        crew.forEach(c=>{if(c.kind!=="worker")c.g.traverse(o=>{if(o.isMesh)o.castShadow=true;});});
      }

      // ---------- débris, poussière, effets, textes flottants, sons ----------
      const dgeo = new THREE.BoxGeometry(0.28, 0.28, 0.28), dmat = C.BLOCKS.map(b => new THREE.MeshLambertMaterial({ color: lin(b.c) }));
      const deb = []; for (let i = 0; i < 90; i++) { const m = new THREE.Mesh(dgeo, dmat[0]); m.visible = false; scene.add(m); deb.push({ m, v: new THREE.Vector3(), life: 0, sp: 6 }); }
      let debN = 0;
      const dust = [], dustTex = (() => { const [c, g] = cnv(64, 64), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,.9)"); gr.addColorStop(0.5, "rgba(255,255,255,.35)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
      for (let i = 0; i < 30; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: dustTex, transparent: true, depthWrite: false, opacity: 0 })); sp.visible = false; scene.add(sp); dust.push({ s: sp, v: new THREE.Vector3(), life: 0, max: 1, s0: 0.5 }); }
      let dustN = 0;
      const spawnDebris = (x, y, z, t) => {
        for (let k = 0; k < 6; k++) {
          const d = deb[debN++ % deb.length]; d.m.material = dmat[t]; d.m.position.set(x, y, z); d.m.visible = true; d.life = 0.8; d.sp = 4 + Math.random() * 8;
          d.m.scale.setScalar(0.6 + Math.random() * 0.6); d.m.rotation.set(Math.random() * 3, Math.random() * 3, 0);
          d.v.set((Math.random() - 0.5) * 6, 3.5 + Math.random() * 4, (Math.random() - 0.5) * 6);
        }
        const p = dust[dustN++ % dust.length];
        p.s.material.color.copy(dmat[t].color).lerp(new THREE.Color(1, 1, 1), 0.55); p.s.position.set(x, y + 0.2, z); p.s.visible = true;
        p.life = p.max = 0.7; p.s0 = 0.6; p.v.set((Math.random() - 0.5) * 0.8, 1.1 + Math.random() * 0.6, (Math.random() - 0.5) * 0.8);
      };
      function fxStep(dt, t) {
        deb.forEach(d => {
          if (!d.m.visible) return; d.life -= dt; d.v.y -= 16 * dt; d.m.position.addScaledVector(d.v, dt);
          d.m.rotation.x += dt * d.sp; d.m.rotation.z += dt * d.sp * 0.7; d.m.scale.setScalar(Math.max(0.01, Math.min(1, d.life * 3)) * 0.9);
          if (d.life <= 0 || d.m.position.y < 0.05) d.m.visible = false;
        });
        dust.forEach(p => {
          if (!p.s.visible) return; p.life -= dt; if (p.life <= 0) { p.s.visible = false; return; }
          const k = 1 - p.life / p.max; p.s.position.addScaledVector(p.v, dt); p.s.scale.setScalar(p.s0 + k * 1.6); p.s.material.opacity = (1 - k) * 0.55;
        });
        clouds.forEach(c => { c.a += c.sp * dt; c.g.position.set(Math.cos(c.a) * c.r, c.y, Math.sin(c.a) * c.r); c.g.rotation.y = -c.a; });
        birds.forEach(b => {
          b.a += b.sp * dt; const x = b.cx + Math.cos(b.a) * b.r, z = b.cz + Math.sin(b.a) * b.r;
          b.g.position.set(x, b.y + Math.sin(t * 0.7 + b.ph) * 1.2, z); b.g.rotation.y = -b.a + (b.sp > 0 ? 0 : Math.PI);
          const f = Math.sin(t * 9 + b.ph) * 0.55; b.wl.rotation.z = -f; b.wr.rotation.z = f;
        });
      }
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
      // replace un bloc à SA place (position, rotation, taille) : ne dépend jamais de l'état du « dummy » partagé
      const placeBlock = (i, k) => { dummy.position.set(ix[i] - off, iy[i] + 0.5, iz[i] - off); dummy.rotation.set(0, 0, 0); dummy.scale.set(k, k, k); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); dirty = true; };
      function hitCol(col, dmg) {
        let loops = 0;
        while (dmg > 0 && s.heights[col] > 0 && loops++ < 10) {
          const x = col % GRID, z = Math.floor(col / GRID), y = s.heights[col] - 1, i = ids[col * MAXH + y];
          if (i < 0) break;
          if (dmg >= hp[i]) { dmg -= hp[i]; const g = C.breakAt(s, x, z); removeVisual(x, z, y, g, true); snd(180 + Math.random() * 80); }
          else {
            hp[i] -= dmg; dmg = 0; snd(120, 0.03, 0.03);
            placeBlock(i, 0.9 + Math.random() * 0.1);
            const m0 = mesh;
            setTimeout(() => { if (m0 === mesh && s.heights[col] === y + 1 && ids[col * MAXH + y] === i) placeBlock(i, 1); }, 80);
          }
        }
        aimT = 1; afterChange();
      }
      let completeShown = false;
      function afterChange() { if (!completeShown && C.roadDone(s)) { completeShown = true; cineStart(); } }
      const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
      let autoT = 0;
      function autoTick(dt) {
        const d = C.dps(s); if (d <= 0 || completeShown) return;
        autoT += dt; if (autoT < 0.2) return;
        const dmg = d * autoT; autoT = 0;
        let sum = 0, lx = 0, lz = 0, ly = 0;
        const n = C.autoDig(s, dmg, Math.random, 150, (x, z, y, g) => { removeVisual(x, z, y, g, false); sum += g; lx = x; lz = z; ly = y; }, workCols());
        if (n) { if (sum > 0) floatText(lx - off, ly + 1.2, lz - off, "+" + C.fmt(sum)); snd(90 + Math.random() * 40, 0.03, 0.02); afterChange(); }
      }

      // barres de vie flottantes : les 3 blocs sur lesquels les machines travaillent
      const wb = []; for (let k = 0; k < 3; k++) { const el = document.createElement("div"); el.className = "hwwb"; el.innerHTML = "<i></i>"; el.style.display = "none"; ui.appendChild(el); wb.push({ el, f: el.firstChild, col: -1, age: 0 }); }
      const workCols = () => wb.map(w => w.col).filter(c => c >= 0 && s.heights[c] > 0);
      const wv = new THREE.Vector3();
      function workBars(dt) {
        const on = C.dps(s) > 0 && !completeShown;
        for (const w of wb) {
          if (!on) { w.el.style.display = "none"; w.col = -1; continue; }
          w.age += dt;
          if (w.col < 0 || s.heights[w.col] <= 0 || w.age > 9) {
            w.col = -1; w.age = 0;
            for (let q = 0; q < 12; q++) { const x = Math.floor(Math.random() * GRID), z = C.corrZ0(s.tier) + Math.floor(Math.random() * C.CORR_W), c = z * GRID + x; if (s.heights[c] > 0 && !wb.some(o => o.col === c)) { w.col = c; break; } }
            if (w.col < 0) { w.el.style.display = "none"; continue; }
          }
          const x = w.col % GRID, z = Math.floor(w.col / GRID), y = s.heights[w.col] - 1;
          const k = Math.max(0, Math.min(1, 1 - s.pool / C.hpOf(x, z, y, s.tier)));
          wv.set(x - off, y + 1.5, z - off); const d = wv.distanceTo(cam.position); wv.project(cam);
          if (wv.z > 1 || d > 45 || Math.abs(wv.x) > 1.1 || Math.abs(wv.y) > 1.1) { w.el.style.display = "none"; continue; }
          w.el.style.display = ""; w.el.style.left = (wv.x * 0.5 + 0.5) * 100 + "%"; w.el.style.top = (-wv.y * 0.5 + 0.5) * 100 + "%";
          w.el.style.transform = "translate(-50%,-50%) scale(" + Math.max(0.55, Math.min(1.1, 14 / d)) + ")";
          w.f.style.width = k * 100 + "%"; w.el.style.setProperty("--h", Math.round(k * 120));
        }
      }

      // ---------- balade à pied (personnage jouable) ----------
      ui.insertAdjacentHTML("beforeend", '<div id="hwWalkUI"><div id="hwCross"></div><div id="hwJoy"><div id="hwKnob"></div></div><button id="hwDig" aria-label="Creuser">⛏️</button><button id="hwJump" aria-label="Sauter">⬆️</button><div id="hwTip">ZQSD / flèches · Espace : saut (×3) · E / clic : creuser · glisse ou souris pour regarder</div></div>');
      let walk = true, wyaw = 0, wpitch = 0.45, jumpReq = false, digHeld = false, wdT = 0, lookId = -1, lx = 0, ly = 0, joyId = -1, bob = 0;
      const P = { x: -(GRID / 2 + 3), y: 0, z: 0, vy: 0, on: false, jumps: 0, face: Math.PI / 2 }, keys = {}, joy = { x: 0, y: 0 }, PR = 0.3;
      const colH = (x, z) => { const cx = Math.floor(x + off + 0.5), cz = Math.floor(z + off + 0.5); return cx < 0 || cz < 0 || cx >= GRID || cz >= GRID ? 0 : s.heights[cz * GRID + cx]; };
      const footH = (x, z) => Math.max(colH(x - PR, z - PR), colH(x + PR, z - PR), colH(x - PR, z + PR), colH(x + PR, z + PR));
      const player = new THREE.Group();
      {
        const orange = cm(0xf07825,0.78);
        const skin = cm(0xf0bd91,0.9);
        const navy = cm(0x26374e,0.9);
        const yellow = cm(0xffc928,0.65);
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
         const stripeMat = cm(0xf4edc9,0.5);
         for (const y of [0.78,1.02]) { const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.48,0.045,0.3),stripeMat); stripe.position.set(0,y,0.03); player.add(stripe); }
         for (const x of [-0.07,0.07]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(0.02,8,6),navy); eye.position.set(x,1.39,0.17); player.add(eye); }
         player.traverse(o=>{if(o.isMesh){o.castShadow=true;o.material.colorWrite=false;o.material.depthWrite=false;}}); player.visible=false; scene.add(player);
      }
      // La vue à pied est la seule vue : on apparaît à l'entrée ouest de l'autoroute, face à la montagne
      function spawn() { P.x = -(GRID / 2 + 3); P.z = 0; P.y = footH(P.x, P.z); P.vy = 0; P.on = true; P.jumps = 0; P.face = Math.PI / 2; wyaw = -Math.PI / 2; wpitch = 0.08; }
      function setWalk() {
        walk = true; player.visible = true; spawn();
        { const k = env.kept && env.kept(); if (k) { Object.assign(P, k.P); wyaw = k.wyaw; wpitch = k.wpitch; } }
        if (env.keep) env.keep(() => ({ P: { x: P.x, y: P.y, z: P.z, face: P.face }, wyaw, wpitch }));
        panelOpen = false; panel.hidden = true;
        cam.fov = 75; cam.near = 0.1; cam.updateProjectionMatrix(); buildHand();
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
        if (/^(Arrow(Up|Down|Left|Right)|Key[WASDE])$/.test(e.code)) { if (!e.repeat) keys[e.code] = true; e.preventDefault(); }
      });
      won(window, "keyup", e => { keys[e.code] = false; });
      won(window, "blur", () => { for (const k in keys) keys[k] = false; digHeld = false; });
      const pc = new THREE.Vector3();
      function pickCenter() {   // DDA sur la grille de colonnes : quasi gratuit (l'ancien raycast testait chaque bloc instancié)
        ndc.set(0, 0); ray.setFromCamera(ndc, cam);
        const o = ray.ray.origin, d = ray.ray.direction, H = s.heights;
        const px = o.x + off + 0.5, py = o.y, pz = o.z + off + 0.5;
        let cx = Math.floor(px), cy = Math.floor(py), cz = Math.floor(pz);
        const sx = d.x > 0 ? 1 : -1, sy = d.y > 0 ? 1 : -1, sz = d.z > 0 ? 1 : -1;
        const tdx = d.x !== 0 ? Math.abs(1 / d.x) : Infinity, tdy = d.y !== 0 ? Math.abs(1 / d.y) : Infinity, tdz = d.z !== 0 ? Math.abs(1 / d.z) : Infinity;
        let tmx = d.x !== 0 ? (d.x > 0 ? cx + 1 - px : px - cx) * tdx : Infinity;
        let tmy = d.y !== 0 ? (d.y > 0 ? cy + 1 - py : py - cy) * tdy : Infinity;
        let tmz = d.z !== 0 ? (d.z > 0 ? cz + 1 - pz : pz - cz) * tdz : Infinity;
        let t = 0;
        for (let n = 0; n < 48 && t <= 7.5; n++) {
          if (cx >= 0 && cz >= 0 && cx < GRID && cz < GRID && cy >= 0 && cy < H[cz * GRID + cx]) return cz * GRID + cx;
          if (cy < 0 && d.y <= 0) return -1;
          if (tmx < tmy && tmx < tmz) { t = tmx; tmx += tdx; cx += sx; }
          else if (tmy < tmz) { t = tmy; tmy += tdy; cy += sy; }
          else { t = tmz; tmz += tdz; cz += sz; }
        }
        return -1;
      }
      // ---------- outil en main (vue subjective) ----------
      const hand = new THREE.Group(); cam.add(hand); scene.add(cam);
      let handTool = -1, handRoot = null, hwt = 0;
      function buildHand() {
        while (hand.children.length) hand.remove(hand.children[0]);
        handTool = s.tool;
        const root = new THREE.Group(), T = s.tool, wood = cm(0x8a5a33, 0.8), steel = cm(0xb7c0c8, 0.35, 0.7), orange = cm(0xf07825, 0.75), skin = cm(0xf0bd91, 0.9), yellow = cm(0xffc928, 0.55, 0.2), dk = cm(0x2b3138, 0.6, 0.4);
        const bx = (w, h, d, m, x, y, z, rx, rz) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); if (rx) b.rotation.x = rx; if (rz) b.rotation.z = rz; root.add(b); return b; };
        const cy = (r1, r2, h, m, x, y, z) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 12), m); c.rotation.x = Math.PI / 2; c.position.set(x, y, z); root.add(c); return c; };
        bx(0.13, 0.13, 0.5, orange, 0, -0.02, 0.28);                       // manche
        const fist = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), skin); root.add(fist);
        if (T === 0) { fist.position.set(0, 0.02, -0.02); fist.scale.set(1.2, 1, 1.3); }
        else if (T === 1) { cy(0.022, 0.022, 0.95, wood, 0, 0.0, -0.3); bx(0.2, 0.03, 0.26, steel, 0, 0.0, -0.84); }
        else if (T === 2) { cy(0.024, 0.024, 0.85, wood, 0, 0, -0.25); bx(0.52, 0.06, 0.06, steel, 0, 0.0, -0.68); bx(0.06, 0.1, 0.06, steel, 0.27, -0.04, -0.68); bx(0.06, 0.1, 0.06, steel, -0.27, -0.04, -0.68); }
        else if (T === 3) { bx(0.2, 0.26, 0.55, yellow, 0, 0.03, -0.12); cy(0.03, 0.03, 0.5, steel, 0, 0.02, -0.62); bx(0.04, 0.24, 0.04, dk, 0, 0.22, -0.05); fist.position.set(0, 0.2, -0.05); }
        else { bx(0.26, 0.26, 0.7, orange, 0, 0.03, -0.2); const c = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.5, 12), steel); c.rotation.x = -Math.PI / 2; c.position.set(0, 0.03, -0.8); root.add(c); bx(0.3, 0.05, 0.3, dk, 0, 0.18, -0.2); }
        root.traverse(o => { if (o.isMesh) { o.material.depthTest = false; o.renderOrder = 999; } });
        root.position.set(0.34, -0.34, -0.55); root.rotation.set(0.3, 0.12, 0);
        hand.add(root); handRoot = root;
      }
      let hSw = 0, hMv = 0;   // amplitudes lissées (coup de pioche / marche) : plus de saut brusque quand on commence ou arrête de creuser
      function handStep(dt, moving, digging) {
        if (handTool !== s.tool) buildHand();
        dt = Math.min(dt, 0.05);
        hwt += dt * (digging ? 11 : moving ? 8 : 1.6);
        hSw += ((digging ? 1 : 0) - hSw) * Math.min(1, dt * 14);
        hMv += ((moving && !digging ? 1 : 0) - hMv) * Math.min(1, dt * 10);
        const k = (0.5 - 0.5 * Math.cos(hwt * 2)) * hSw, shake = s.tool >= 3 ? (Math.random() - 0.5) * 0.012 * hSw : 0;   // courbe douce : pas de cassure en haut du geste
        const bx0 = Math.min(0.34, 0.26 * cam.aspect);   // écran étroit (portrait) : la main reste visible
        handRoot.rotation.x = 0.3 - k * 0.85 + Math.sin(hwt) * 0.03 * hMv;
        handRoot.position.set(bx0 + shake + Math.cos(hwt * 0.5) * 0.015 * hMv, -0.34 + Math.abs(Math.sin(hwt)) * 0.02 * hMv + Math.sin(hwt) * 0.004 * (1 - hMv) * (1 - hSw) + shake, -0.55 + k * 0.1);
      }
      // cinématique : la caméra tourne autour de la montagne, feux d'artifice dorés
      const cine = { on: false, t: 0, dur: 8, a0: 0, fx: 0, p0: new THREE.Vector3(), pv: true };
      const hwSkip = document.createElement("button"); hwSkip.className = "hwskip"; hwSkip.textContent = "Passer ›"; hwSkip.style.display = "none"; hwSkip.onclick = () => { cine.t = cine.dur; }; ui.appendChild(hwSkip);
      ui.insertAdjacentHTML("beforeend", '<div class="hwcap">🛣️ Autoroute terminée !</div>');
      function cineStart() { cine.on = true; cine.t = 0; cine.fx = 0; cine.a0 = Math.atan2(cam.position.x, cam.position.z); cine.p0.copy(cam.position); cine.pv = player.visible; player.visible = false; hand.visible = false; ui.classList.add("hwcine"); hwSkip.style.display = ""; snd(660, 0.25, 0.05); }
      function cineEnd() { cine.on = false; player.visible = cine.pv; hand.visible = true; ui.classList.remove("hwcine"); hwSkip.style.display = "none"; showDone(); }
      function cineStep(dt) {
        if (!cine.on) return;
        cine.t += dt;
        const k = Math.min(1, cine.t / cine.dur), e = k * k * (3 - 2 * k), b = Math.min(1, cine.t / 1.4), bb = b * b * (3 - 2 * b);
        const ang = cine.a0 + e * 2.6, r = 46 - 12 * e, h = 13 + 9 * Math.sin(Math.PI * e) + 3 * e;
        cam.position.set(Math.sin(ang) * r, h, Math.cos(ang) * r);
        if (bb < 1) cam.position.lerpVectors(cine.p0, cam.position, bb);
        cam.lookAt(0, 6 + 2 * e, 0);
        cine.fx -= dt;
        if (cine.fx <= 0) { cine.fx = 0.12; const px = (Math.random() - 0.5) * GRID, py = 4 + Math.random() * 7, pz = (Math.random() - 0.5) * 5; for (let q = 0; q < 3; q++) spawnDebris(px, py, pz, 4); snd(500 + Math.random() * 500, 0.08, 0.03); }
        if (cine.t >= cine.dur) cineEnd();
      }
      // surbrillance du bloc visé (rafraîchie ~14 fois par seconde)
      const aimBox = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.04, 1.04, 1.04)), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, fog: false }));
      aimBox.visible = false; scene.add(aimBox);
      let aimT = 0;
      // fissures : 3 niveaux de dégâts, dessinés une fois
      const crackTex = [0.35, 0.7, 1].map((k, n) => {
        const [c, g] = cnv(128, 128); let sd = 17 + n * 5; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
        g.lineCap = "round";
        const n_ = 4 + Math.round(k * 9);
        for (let j = 0; j < n_; j++) {
          let x = 64 + (r() - 0.5) * 60, y = 64 + (r() - 0.5) * 60, a = r() * 6.28;
          g.beginPath(); g.moveTo(x, y);
          for (let q = 0; q < 5; q++) { a += (r() - 0.5) * 1.3; x += Math.cos(a) * (8 + r() * 14); y += Math.sin(a) * (8 + r() * 14); g.lineTo(x, y); }
          g.strokeStyle = "rgba(10,8,6,.85)"; g.lineWidth = 2.4; g.stroke();
          g.strokeStyle = "rgba(255,255,255,.18)"; g.lineWidth = 0.8; g.stroke();
        }
        const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
      });
      const crackMat = new THREE.MeshBasicMaterial({ map: crackTex[0], transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, fog: false });
      const crackBox = new THREE.Mesh(new THREE.BoxGeometry(1.012, 1.012, 1.012), crackMat); crackBox.visible = false; scene.add(crackBox);
      ui.insertAdjacentHTML("beforeend", '<div id="hwHp"><div class="hwhn"><span></span><em></em></div><div class="hwhb"><b></b><i></i><u></u></div></div>');
      const hpEl = ui.querySelector("#hwHp"), hpN = hpEl.querySelector(".hwhn span"), hpV = hpEl.querySelector(".hwhn em"), hpG = hpEl.querySelector("b"), hpF = hpEl.querySelector("i"), hpT = hpEl.querySelector("u");
      let hpShown = -1;
      function hpBar(i, x, z, y) {
        const max = C.hpOf(x, z, y, s.tier), cur = Math.max(0, hp[i]), k = Math.max(0, Math.min(1, cur / max));
        const dmg = 1 - k;
        crackBox.visible = dmg > 0.02;
        if (crackBox.visible) { crackMat.map = crackTex[dmg > 0.66 ? 2 : dmg > 0.33 ? 1 : 0]; crackMat.opacity = 0.35 + dmg * 0.65; crackBox.position.copy(aimBox.position); }
        const key = i + ":" + Math.ceil(cur);
        if (key !== hpShown) {
          if (hpShown === -1 || +String(hpShown).split(":")[0] !== i) { hpG.style.transition = "none"; hpG.style.width = k * 100 + "%"; void hpG.offsetWidth; hpG.style.transition = ""; }
          else hpG.style.width = k * 100 + "%";
          hpShown = key;
          hpF.style.width = k * 100 + "%"; hpEl.style.setProperty("--h", Math.round(k * 120));
          hpN.textContent = C.BLOCKS[it[i]].e || C.BLOCKS[it[i]].n; if (!C.BLOCKS[it[i]].e) hpN.textContent = C.BLOCKS[it[i]].n;
          hpV.textContent = "+" + C.fmt(C.gain(s, x, z, y));
          hpT.textContent = C.fmt(Math.max(1, Math.ceil(cur))) + " / " + C.fmt(max);
        }
        hpEl.classList.toggle("low", k < 0.25 && k < 1);
        hpEl.classList.add("on");
      }
      const hpHide = () => { hpEl.classList.remove("on"); crackBox.visible = false; hpShown = -1; };
      function aimStep(dt, t) {
        aimBox.material.opacity = 0.65 + 0.3 * Math.sin(t * 8);
        aimT += dt; if (aimT < 0.07) return; aimT = 0;
        const c = completeShown ? -1 : pickCenter();
        const y = c >= 0 ? s.heights[c] - 1 : -1;
        if (y < 0) { aimBox.visible = false; hpHide(); return; }
        aimBox.position.set(c % GRID - off, y + 0.5, Math.floor(c / GRID) - off); aimBox.visible = true;
        const bi = ids[c * MAXH + y]; if (bi >= 0) hpBar(bi, c % GRID, Math.floor(c / GRID), y); else hpHide();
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
        const LIM = Math.max(70, GRID / 2 + 40); P.x = Math.max(-LIM, Math.min(LIM, P.x)); P.z = Math.max(-LIM, Math.min(LIM, P.z));
        if (jumpReq) { jumpReq = false; if (P.on) { P.vy = 8.6; P.on = false; P.jumps = 0; } else if (P.jumps < 2) { P.vy = 8.6; P.jumps++; snd(420, 0.06, 0.03); } }
        P.vy -= 26 * dt; P.y += P.vy * dt;
        const g = footH(P.x, P.z);
        if (P.y <= g && P.vy <= 0) { P.y = g; P.vy = 0; P.on = true; P.jumps = 0; } else P.on = false;
        const mv = jx !== 0 || jy !== 0;
        if (mv) { const tg = Math.atan2(vx, vz); let d = tg - P.face; d = Math.atan2(Math.sin(d), Math.cos(d)); P.face += d * Math.min(1, dt * 12); bob += dt * 12; }
        player.position.set(P.x, P.y + (P.on && mv ? Math.abs(Math.sin(bob)) * 0.08 : 0), P.z); player.rotation.y = P.face;
        const digging = (digHeld || keys.KeyE) && !completeShown;
        if (digging) { wdT += dt; if (wdT >= 0.11) { wdT = 0; const c = pickCenter(); if (c >= 0) hitCol(c, C.power(s)); } }
        wpitch = Math.max(-1.45, Math.min(1.45, wpitch));
        const e = -wpitch, ce = Math.cos(e), hx = P.x, hy = P.y + 1.6 + (P.on && mv ? Math.sin(bob * 2) * 0.035 : 0), hz = P.z;
        cam.position.set(hx, hy, hz);
        cam.lookAt(hx - Math.sin(wyaw) * ce, hy + Math.sin(e), hz - Math.cos(wyaw) * ce);
        handStep(dt, mv, digging);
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
      on(canvas, "pointerdown", e => { if (e.pointerType !== "mouse") return; if (document.pointerLockElement !== canvas) { try { canvas.requestPointerLock(); } catch { } } else if (e.button === 0) { if (fb.tool) facPlace(); else digHeld = true; } else if (e.button === 2 && fb.tool) fbRot(); });
      on(canvas, "contextmenu", e => e.preventDefault());
      on(canvas, "pointerup", e => { if (e.pointerType === "mouse") digHeld = false; });
      on(document, "mousemove", e => { if (document.pointerLockElement === canvas) { wyaw -= e.movementX * 0.0025; wpitch += e.movementY * 0.0025; } });
      on(document, "pointerlockchange", () => { if (document.pointerLockElement !== canvas) { digHeld = false; for (const k in keys) keys[k] = false; } });

      // ---------- boutique ----------
      let tab = 0, bulk = 1, panelOpen = true;
      const panel = document.createElement("div"); panel.className = "hwpanel"; ui.appendChild(panel);
      const tabsEl = document.createElement("div"); tabsEl.className = "hwtabs";
      const listEl = document.createElement("div"); listEl.className = "hwlist";
      panel.append(tabsEl, listEl);
      const TABS = ["⛏️ Outils", "👷 Équipe", "🤖 Auto", "📊 Chantier", "👥 Coop"];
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
      let rows = [], brows = [], bOpen = false, statEl = null, coopCnt = null;
      function drawList() {
        [...tabsEl.children].forEach((b, i) => { if (i < TABS.length) b.classList.toggle("on", i === tab); });
        bl.style.display = tab === 1 || tab === 2 ? "" : "none";
        listEl.textContent = ""; rows = []; statEl = null; coopCnt = null;
        if (tab === 4) coopUI();
        else if (tab === 3) { statEl = document.createElement("div"); statEl.className = "hwr"; statEl.style.display = "block"; listEl.appendChild(statEl); }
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
        if (coopCnt) coopCnt.textContent = coopInfo();
        [...bl.children].forEach(b => b.classList.toggle("on", +b.dataset.v === bulk));
        if (!panel.hidden || !bpanel.hidden) rows.concat(brows).forEach(r => { const o = r.def(); r.set(o); if (r.t._h !== o.html) { r.t.innerHTML = o.html; r.t._h = o.html; } if (r.b._t !== o.btn) { r.b.textContent = o.btn; r.b._t = o.btn; } const dis = !o.can; if (r.b.disabled !== dis) r.b.disabled = dis; });
        if (statEl) {
          const pr = C.progress(s);
          const sh = `<b>Chantier n°${s.tier + 1}</b> · autoroute : ${(pr * 12).toFixed(1)} / 12 km<br>Blocs restants sur le tracé : ${C.corridorLeft(s)}<br>Total gagné : 💰 ${C.fmt(s.total)}<br>Autoroutes terminées : ${s.done} · bonus permanent ×${C.starMult(s).toFixed(2)}<br><small>Hors-ligne, tes machines continuent jusqu'à 8 h à moitié de leur rythme.</small>`; if (statEl._h !== sh) { statEl.innerHTML = sh; statEl._h = sh; }
        }
        hud();
      }
      const hud = () => {
        const pr = C.progress(s);
        $("hwMoney").textContent = C.fmt(s.money);
        $("hwInfo").textContent = `⛏️ ${C.fmt(C.power(s))}/coup · 🤖 ${C.fmt(C.dps(s))}/s` + (coop ? ` · 👥 ${coop.code}` : "");
        $("hwFill").style.width = pr * 100 + "%";
        $("hwKm").textContent = `🛣️ ${(pr * 12).toFixed(1)} km sur 12`;
      };
      ui.querySelector("#hwShop").onclick = () => { panelOpen = !panelOpen; panel.hidden = !panelOpen; if (panelOpen) { setBuild(false); try { document.exitPointerLock && document.exitPointerLock(); } catch { } refresh(); } };
      drawList();
      setWalk();


      // ---------- mode construction : bras à pics ⚡ électricité, convoyeurs, brûleur, dépôt ----------
      // Les bras cassent les blocs du tracé, les posent sur un convoyeur ; le convoyeur les amène au dépôt (argent) ou au brûleur (électricité).
      let admFree = false, shopStep = () => { };   // owners : construction gratuite
      const DX = [1, 0, -1, 0], DZ = [0, 1, 0, -1], facObjs = new Map(), FR = C.FAC_RANGE;
      const fk = (x, z) => x + "," + z, facAt = (x, z) => facObjs.get(fk(x, z));
      const surf = (cx, cz) => (cx < 0 || cz < 0 || cx >= GRID || cz >= GRID) ? 0 : s.heights[cz * GRID + cx];
      const facG = new THREE.Group(); scene.add(facG);
      const fm = { dark: cm(0x2c313a, 0.7, 0.3), steel: cm(0x8e9aa2, 0.4, 0.6), yellow: cm(0xffc928, 0.5), brick: cm(0x8a4b32, 0.85), wood: cm(0x7a5230, 0.85), red: cm(0xc23b2c, 0.6), gold: cm(0xffd34a, 0.3, 0.7), glow: new THREE.MeshBasicMaterial({ color: 0xff7a1c }), flame: new THREE.MeshBasicMaterial({ color: 0xffc23a, transparent: true, opacity: 0.9 }), bulb: new THREE.MeshBasicMaterial({ color: 0xffe27a }),
        bulbOn: new THREE.MeshBasicMaterial({ color: 0xffe27a }), bulbOff: cm(0x6b6558, 0.6), ledG: new THREE.MeshBasicMaterial({ color: 0x3dff7a }), ledR: new THREE.MeshBasicMaterial({ color: 0xff3b2e }), ledA: new THREE.MeshBasicMaterial({ color: 0xffb02e }), ledOff: new THREE.MeshBasicMaterial({ color: 0x3a1a1a }),
        smoke: new THREE.MeshBasicMaterial({ color: 0x9aa0a8, transparent: true, opacity: 0.4, depthWrite: false }), concrete: cm(0x9a9a94, 0.95), gold2: cm(0xc99a2c, 0.4, 0.6) };
      // texture animée du tapis : un chevron qui défile dans le sens des flèches (partagée par tous les convoyeurs)
      const beltTex = (() => { const c = document.createElement("canvas"); c.width = 128; c.height = 64; const q = c.getContext("2d"); q.fillStyle = "#262b33"; q.fillRect(0, 0, 128, 64); q.fillStyle = "#2f3540"; q.fillRect(0, 0, 128, 8); q.fillRect(0, 56, 128, 8); q.strokeStyle = "#ffc928"; q.lineWidth = 7; q.lineCap = "round"; q.lineJoin = "round"; for (let i = 0; i < 2; i++) { const ox = i * 64 + 16; q.beginPath(); q.moveTo(ox, 17); q.lineTo(ox + 24, 32); q.lineTo(ox, 47); q.stroke(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; })();
      const beltMat = new THREE.MeshStandardMaterial({ map: beltTex, roughness: 0.85 });
      const bx_ = (g, geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; g.add(o); return o; };
      function facModel(k, dir) {
        const g = new THREE.Group(), o = { g };
        if (k === "belt") {
          bx_(g, new THREE.BoxGeometry(1, 0.1, 0.86), fm.dark, 0, 0.06, 0);
          const tp = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.66), beltMat); tp.rotation.x = -Math.PI / 2; tp.position.y = 0.116; tp.receiveShadow = true; g.add(tp);
          for (const z of [-0.39, 0.39]) { bx_(g, new THREE.BoxGeometry(1, 0.15, 0.07), fm.steel, 0, 0.125, z); bx_(g, new THREE.BoxGeometry(1, 0.025, 0.075), fm.yellow, 0, 0.205, z); }
          for (const x of [-0.5, 0.5]) { const r = bx_(g, new THREE.CylinderGeometry(0.075, 0.075, 0.7, 10), fm.steel, x, 0.125, 0); r.rotation.x = Math.PI / 2; }
          g.rotation.y = -dir * Math.PI / 2; o.items = [];
        } else if (k === "pylon") {
          bx_(g, new THREE.CylinderGeometry(0.24, 0.28, 0.1, 10), fm.concrete, 0, 0.05, 0);
          const mast = bx_(g, new THREE.CylinderGeometry(0.05, 0.2, 1.55, 4), fm.steel, 0, 0.87, 0); mast.rotation.y = Math.PI / 4;
          for (const [y, w] of [[0.38, 0.3], [0.78, 0.22], [1.15, 0.14]]) { bx_(g, new THREE.BoxGeometry(w, 0.035, w), fm.dark, 0, y, 0); }
          bx_(g, new THREE.BoxGeometry(0.95, 0.06, 0.08), fm.steel, 0, 1.52, 0); bx_(g, new THREE.BoxGeometry(0.6, 0.05, 0.07), fm.steel, 0, 1.3, 0);
          o.bulbs = [];
          for (const x of [-0.44, 0.44]) { bx_(g, new THREE.CylinderGeometry(0.035, 0.035, 0.14, 6), fm.dark, x, 1.43, 0); o.bulbs.push(bx_(g, new THREE.SphereGeometry(0.075, 10, 8), fm.bulbOff, x, 1.35, 0)); }
          bx_(g, new THREE.CylinderGeometry(0.02, 0.03, 0.22, 6), fm.steel, 0, 1.68, 0); o.bulbs.push(bx_(g, new THREE.SphereGeometry(0.1, 10, 8), fm.bulbOff, 0, 1.83, 0)); o.top = 1.8;
        } else if (k === "burner") {
          bx_(g, new THREE.BoxGeometry(0.96, 0.1, 0.96), fm.concrete, 0, 0.05, 0);
          bx_(g, new THREE.BoxGeometry(0.9, 0.74, 0.9), fm.brick, 0, 0.47, 0);
          for (const y of [0.3, 0.52, 0.74]) bx_(g, new THREE.BoxGeometry(0.925, 0.025, 0.925), fm.dark, 0, y, 0);
          bx_(g, new THREE.BoxGeometry(0.98, 0.08, 0.98), fm.dark, 0, 0.88, 0);
          bx_(g, new THREE.CylinderGeometry(0.14, 0.18, 0.85, 12), fm.brick, 0.25, 1.3, -0.25); bx_(g, new THREE.CylinderGeometry(0.2, 0.2, 0.07, 12), fm.dark, 0.25, 1.76, -0.25);
          bx_(g, new THREE.BoxGeometry(0.52, 0.42, 0.05), fm.steel, 0, 0.44, 0.46);
          o.mouth = bx_(g, new THREE.BoxGeometry(0.4, 0.3, 0.06), fm.glow, 0, 0.44, 0.48);
          o.flame = bx_(g, new THREE.ConeGeometry(0.14, 0.4, 8), fm.flame, 0, 0.58, 0.4);
          o.gauge = bx_(g, new THREE.BoxGeometry(0.07, 0.5, 0.04), fm.gold, -0.36, 0.45, 0.47);
          bx_(g, new THREE.BoxGeometry(0.11, 0.56, 0.03), fm.dark, -0.36, 0.45, 0.455);
          o.smoke = [0, 1, 2].map(() => { const m = bx_(g, new THREE.SphereGeometry(1, 8, 6), fm.smoke, 0.25, 1.8, -0.25); m.castShadow = false; m.visible = false; return m; });
          o.top = 1.9; o.fuelSec = 0; o.fuelBuf = 0; o.load = 0;
        } else if (k === "depot") {
          bx_(g, new THREE.BoxGeometry(0.96, 0.07, 0.96), fm.gold2, 0, 0.035, 0);
          bx_(g, new THREE.BoxGeometry(0.9, 0.5, 0.9), fm.wood, 0, 0.32, 0);
          for (const [x, z] of [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]]) bx_(g, new THREE.BoxGeometry(0.08, 0.56, 0.08), fm.gold2, x, 0.32, z);
          bx_(g, new THREE.BoxGeometry(0.98, 0.07, 0.98), fm.gold, 0, 0.62, 0);
          const f = bx_(g, new THREE.ConeGeometry(0.42, 0.42, 4, 1, true), fm.steel, 0, 0.88, 0); f.rotation.x = Math.PI; f.rotation.y = Math.PI / 4; f.material = fm.steel;
          o.coin = bx_(g, new THREE.CylinderGeometry(0.15, 0.15, 0.03, 18), fm.gold, 0, 0.34, 0.46); o.coin.rotation.x = Math.PI / 2; o.top = 1.2; o.pulse = 0;
        } else {
          const d = C.FAC[k], col = [0xf07825, 0x2f86d4, 0xd23b3b, 0x8a4fd6][d.lvl], cmat = cm(col, 0.45, 0.25), l = d.reach * 0.8;
          bx_(g, new THREE.BoxGeometry(0.96, 0.12, 0.96), fm.dark, 0, 0.06, 0); bx_(g, new THREE.CylinderGeometry(0.4, 0.44, 0.1, 18), fm.steel, 0, 0.17, 0);
          bx_(g, new THREE.CylinderGeometry(0.28, 0.34, 0.6, 14), cmat, 0, 0.52, 0); bx_(g, new THREE.CylinderGeometry(0.31, 0.31, 0.04, 14), fm.yellow, 0, 0.35, 0);
          o.led = bx_(g, new THREE.SphereGeometry(0.06, 8, 6), fm.ledOff, 0, 0.88, 0.27);
          const root = new THREE.Group(); root.position.y = 0.95; g.add(root);
          const sh = new THREE.Group(); root.add(sh); bx_(sh, new THREE.SphereGeometry(0.18, 12, 10), fm.steel, 0, 0, 0);
          const up = bx_(sh, new THREE.BoxGeometry(l, 0.16, 0.16), cmat, l / 2, 0, 0);
          const hy = bx_(up, new THREE.CylinderGeometry(0.035, 0.035, l * 0.7, 6), fm.steel, 0, 0.13, 0); hy.rotation.z = Math.PI / 2;
          const el = new THREE.Group(); el.position.x = l; sh.add(el); bx_(el, new THREE.SphereGeometry(0.14, 10, 8), fm.steel, 0, 0, 0);
          const lo = bx_(el, new THREE.BoxGeometry(l, 0.13, 0.13), cmat, l / 2, 0, 0);
          const pk = new THREE.Group(); pk.position.x = l; el.add(pk); bx_(pk, new THREE.BoxGeometry(0.16, 0.3, 0.3), fm.dark, 0, 0, 0);
          for (const z of [-0.09, 0.09]) { const c = bx_(pk, new THREE.ConeGeometry(0.06, 0.4, 6), fm.steel, 0.25, 0, z); c.rotation.z = -Math.PI / 2; }
          Object.assign(o, { root, sh, el, up, lo, pk, Ld: l, l, d, out: [], dmg: 0, tc: -1, eff: 0, ph: Math.random() * 6, rr: 0, act: 0, top: 1.2 });
        }
        return o;
      }
      function facAdd(b, pop) {
        const [k, cx, cz, dir] = b, o = facModel(k, dir);
        Object.assign(o, { type: k, cx, cz, dir, b, key: fk(cx, cz) });
        if (k === "burner") o.fuelBuf = Math.max(0, Math.min(C.FUEL_CAP, Math.floor(+b[4]) || 0));
        if (pop) { o.pop = 0.35; o.g.scale.setScalar(0.05); }
        o.g.position.set(cx - off, surf(cx, cz), cz - off); facG.add(o.g); facObjs.set(o.key, o);
        powerDirty = true;
      }
      function facRemove(o) { facG.remove(o.g); facObjs.delete(o.key); const i = s.fac.indexOf(o.b); if (i >= 0) s.fac.splice(i, 1); powerDirty = true; }
      // ----- électricité -----
      let powerDirty = true, powerT = 0, nPow = 0;
      const cab = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ vertexColors: true }));
      const cabP = new Float32Array(1500 * 6), cabC = new Float32Array(1500 * 6);
      cab.geometry.setAttribute("position", new THREE.BufferAttribute(cabP, 3)); cab.geometry.setAttribute("color", new THREE.BufferAttribute(cabC, 3)); cab.frustumCulled = false; scene.add(cab);
      function powerCalc() {
        const all = [...facObjs.values()], nodes = all.filter(o => o.type === "burner" || o.type === "pylon"), arms = all.filter(o => C.isArm(o.type));
        const par = nodes.map((_, i) => i), find = i => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; };
        const dist = (a, b) => Math.hypot(a.cx - b.cx, a.cz - b.cz), links = [], cand = [];
        for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) { const dd = dist(nodes[i], nodes[j]); if (dd <= FR) { par[find(i)] = find(j); cand.push([dd, i, j]); } }
        cand.sort((u, v) => u[0] - v[0]);   // on ne dessine que les câbles utiles (arbre couvrant), pas tous les couples
        const p2 = nodes.map((_, i) => i), f2 = i => { while (p2[i] !== i) { p2[i] = p2[p2[i]]; i = p2[i]; } return i; };
        for (const [, i, j] of cand) { const ra = f2(i), rb = f2(j); if (ra !== rb) { p2[ra] = rb; links.push([nodes[i], nodes[j]]); } }
        const sup = {}, dem = {};
        nodes.forEach((n, i) => { if (n.type === "burner" && (n.fuelSec > 0 || n.fuelBuf > 0)) { const r = find(i); sup[r] = (sup[r] || 0) + C.BURN_PW; } n.root_ = find(i); });
        for (const a of arms) {
          let best = -1, bd = 1e9, bp = false; nodes.forEach((n, i) => { const d = dist(a, n); if (d > FR) return; const pw = !!sup[find(i)]; if ((pw && !bp) || (pw === bp && d < bd)) { bp = pw; bd = d; best = i; } });
          a.node = best >= 0 ? nodes[best] : null; a.comp = best >= 0 ? find(best) : -1;
          if (a.comp >= 0) dem[a.comp] = (dem[a.comp] || 0) + a.d.pw;
        }
        for (const a of arms) a.eff = a.comp >= 0 && sup[a.comp] ? Math.min(1, sup[a.comp] / dem[a.comp]) : 0;
        for (const n of nodes) { const r = find(nodes.indexOf(n)); n.load = n.type === "burner" && sup[r] ? Math.min(1, (dem[r] || 0) / sup[r]) : 0; n.lit = !!sup[r]; }
        let k = 0; const MAXSEG = 1500, NS = 5;
        const put = (a, b, on) => {
          const ax = a.g.position.x, ay = a.g.position.y + (a.top || 1.2), az = a.g.position.z, bx = b.g.position.x, by = b.g.position.y + (b.top || 1.2), bz = b.g.position.z;
          const sag = Math.min(0.55, Math.hypot(bx - ax, bz - az) * 0.1), c = on ? [1, 0.85, 0.2] : [0.45, 0.45, 0.52];
          let px = ax, py = ay, pz = az;
          for (let i = 1; i <= NS; i++) { const u = i / NS, x = ax + (bx - ax) * u, z = az + (bz - az) * u, y = ay + (by - ay) * u - sag * 4 * u * (1 - u); if (k >= MAXSEG) return; cabP.set([px, py, pz, x, y, z], k * 6); cabC.set([...c, ...c], k * 6); k++; px = x; py = y; pz = z; }
        };
        for (const [a, b] of links) put(a, b, !!sup[a.root_]);
        for (const a of arms) if (a.node) put(a.node, a, a.eff > 0);
        nPow = k; cab.geometry.setDrawRange(0, k * 2); cab.geometry.attributes.position.needsUpdate = true; cab.geometry.attributes.color.needsUpdate = true; powerDirty = false;
      }
      // ----- objets transportés -----
      const itemGeo = new THREE.BoxGeometry(0.2, 0.2, 0.2), itemMats = Array.from({ length: 12 }, (_, i) => new THREE.MeshLambertMaterial({ color: new THREE.Color().setHSL(0.08 + i * 0.07, 0.65, 0.5).convertSRGBToLinear() }));
      const itemPool = []; for (let i = 0; i < 220; i++) { const m = new THREE.Mesh(itemGeo, itemMats[0]); m.visible = false; facG.add(m); itemPool.push(m); }
      const beltRoom = o => o.items.length < 3 && (!o.items.length || o.items[o.items.length - 1].t >= 0.34);
      function deliver(it, nx) {
        if (!nx) return false;
        if (nx.type === "belt") { if (!beltRoom(nx)) return false; nx.items.push({ t: 0, v: it.v }); return true; }
        if (nx.type === "depot") { nx.pulse = 0.3; s.money += it.v; s.total += it.v; floatText(nx.g.position.x, nx.g.position.y + 1.3, nx.g.position.z, "+" + C.fmt(it.v)); snd(700, 0.04, 0.03); return true; }
        if (nx.type === "burner") { if (nx.fuelBuf >= C.FUEL_CAP) return false; nx.fuelBuf++; powerDirty = true; return true; }
        return false;
      }
      let facClock = 0;
      function facStep(dt, t) {
        if (!facObjs.size) { cab.visible = false; itemPool.forEach(m => m.visible = false); return; }
        cab.visible = true; powerT += dt; beltTex.offset.x = (beltTex.offset.x - 1.7 * dt) % 1;
        if (powerDirty || powerT > 0.25) { powerT = 0; powerCalc(); }
        const mult = C.forceMult(s) * C.starMult(s); let pi = 0;
        for (const o of facObjs.values()) {
          o.g.position.y = surf(o.cx, o.cz);
          if (o.pop > 0) { o.pop = Math.max(0, o.pop - dt); const u = 1 - o.pop / 0.35, c1 = 1.70158, e = 1 + (c1 + 1) * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); o.g.scale.setScalar(Math.max(0.05, e)); }
          if (o.type === "belt") {
            const nx = facAt(o.cx + DX[o.dir], o.cz + DZ[o.dir]); let lim = 1;
            for (let k = 0; k < o.items.length; k++) {
              const it = o.items[k]; it.t = Math.min(it.t + 1.7 * dt, lim);
              if (k === 0 && it.t >= 1 && deliver(it, nx)) { o.items.shift(); k--; lim = 1; continue; }
              lim = it.t - 0.34;
              if (pi < itemPool.length) { const m = itemPool[pi++]; m.visible = true; m.material = itemMats[Math.max(0, Math.min(11, Math.floor(Math.log10(it.v + 1) * 1.6)))]; m.position.set(o.g.position.x + DX[o.dir] * (it.t - 0.5), o.g.position.y + 0.27, o.g.position.z + DZ[o.dir] * (it.t - 0.5)); }
            }
          } else if (o.type === "burner") {
            if (o.load > 0) { o.fuelSec -= dt * o.load; if (o.fuelSec <= 0 && o.fuelBuf > 0) { o.fuelBuf--; o.fuelSec += C.BURN_SEC; powerDirty = true; } if (o.fuelSec < 0) o.fuelSec = 0; }
            else if (o.fuelSec <= 0 && o.fuelBuf > 0 && o.lit) { /* en veille : on garde le combustible */ }
            const on = o.fuelSec > 0 || (o.load > 0 && o.fuelBuf > 0); o.flame.visible = on; o.mouth.material = on ? fm.glow : fm.dark; if (on) o.flame.scale.set(1, 0.8 + Math.sin(t * 17) * 0.25, 1);
            const fr = o.fuelBuf / C.FUEL_CAP; o.gauge.scale.y = Math.max(0.001, fr); o.gauge.position.y = 0.2 + 0.25 * fr;
            o.smoke.forEach((m, i) => { m.visible = on; if (on) { const ph = (t * 0.55 + i / 3) % 1; m.position.set(0.25 + ph * 0.3, 1.85 + ph * 1.3, -0.25 + ph * 0.12); m.scale.setScalar(0.09 + ph * 0.3); } });
            if (o.b[4] !== o.fuelBuf) o.b[4] = o.fuelBuf;   // le carburant est sauvegardé avec le bâtiment
          } else if (o.type === "pylon") {
            const m = o.lit ? fm.bulbOn : fm.bulbOff; if (o.bm !== m) { o.bm = m; o.bulbs.forEach(b2 => { b2.material = m; }); }
          } else if (o.type === "depot") {
            o.pulse = Math.max(0, o.pulse - dt); o.coin.scale.setScalar(1 + o.pulse * 1.2);
          } else if (o.d) {
            let tgt = null;
            if (o.eff > 0 && o.out.length < 6) {
              o.dmg += o.d.d * o.eff * dt * mult;
              if (o.tc < 0 || s.heights[o.tc] <= 0) {
                o.tc = -1; let bd = 1e9;
                for (let z = Math.max(0, o.cz - o.d.reach); z <= Math.min(GRID - 1, o.cz + o.d.reach); z++) for (let x = Math.max(0, o.cx - o.d.reach); x <= Math.min(GRID - 1, o.cx + o.d.reach); x++) {
                  const c = z * GRID + x, d = Math.hypot(x - o.cx, z - o.cz); if (s.heights[c] > 0 && d > 0 && d <= o.d.reach + 0.5 && d < bd) { bd = d; o.tc = c; }
                }
              }
              let n = 0;
              while (o.tc >= 0 && n++ < 3) {
                const x = o.tc % GRID, z = Math.floor(o.tc / GRID), y = s.heights[o.tc] - 1, hp0 = C.hpOf(x, z, y, s.tier);
                if (o.dmg < hp0) break;
                o.dmg -= hp0; const g = C.breakAt(s, x, z); s.money -= g; s.total -= g; o.out.push(g);   // l'argent n'arrive qu'au dépôt
                removeVisual(x, z, y, 0, false); snd(160 + Math.random() * 60, 0.04, 0.025); o.act = 0.5;
                if (s.heights[o.tc] <= 0) { o.tc = -1; break; }
              }
              if (n > 1 || o.act > 0) afterChange();
              if (o.out.length >= 6) o.dmg = Math.min(o.dmg, 1);
              if (o.tc >= 0) tgt = o.tc;
            }
            o.act = Math.max(0, o.act - dt);
            if (o.out.length) {   // pose sur un convoyeur voisin
              let bn = null, bd2 = 1e9;   // convoyeur le plus proche (jusqu'à 2 cases) qui a de la place
              for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) { const nb = (dx || dz) && facAt(o.cx + dx, o.cz + dz); if (nb && nb.type === "belt" && beltRoom(nb)) { const d2 = dx * dx + dz * dz; if (d2 < bd2) { bd2 = d2; bn = nb; } } }
              if (bn) bn.items.push({ t: 0, v: o.out.shift() });
            }
            const st = o.eff <= 0 ? (Math.sin(t * 6) > 0 ? fm.ledR : fm.ledOff) : tgt !== null ? fm.ledG : fm.ledA;   // LED : vert = mine, orange = rien à faire, rouge = pas de courant
            if (o.ledM !== st) { o.ledM = st; o.led.material = st; }
            // pose du bras : le pic va sur le bloc visé (cinématique inverse à deux segments)
            const bxw = o.g.position.x, bzw = o.g.position.z, byw = o.g.position.y + 0.95;
            let txw, tyw, tzw;
            if (tgt !== null) { txw = tgt % GRID - off; tzw = Math.floor(tgt / GRID) - off; tyw = s.heights[tgt]; if (!o.had) { o.had = true; } }
            else { o.had = false; const a = o.root.rotation.y; txw = bxw + Math.cos(a) * o.l * 1.1; tzw = bzw - Math.sin(a) * o.l * 1.1; tyw = byw - 0.5; }
            const dxw = txw - bxw, dzw = tzw - bzw, D = Math.hypot(dxw, dzw);
            const H = tyw - byw + (tgt !== null ? Math.sin(t * 9 + o.ph) * 0.3 : 0), D3 = Math.hypot(D, H);
            o.Ld += (Math.max(o.l, D3 / 2 + 0.03) - o.Ld) * Math.min(1, dt * 10);   // le bras est télescopique : il atteint le bloc visé, même en hauteur
            if (o.Ld < D3 / 2 + 0.02 && D3 > 2 * o.l) o.Ld = D3 / 2 + 0.03;
            const Ld = o.Ld, sc = Ld / o.l; o.up.scale.x = sc; o.up.position.x = Ld / 2; o.lo.scale.x = sc; o.lo.position.x = Ld / 2; o.el.position.x = Ld; o.pk.position.x = Ld;
            const dd = Math.min(D3, 2 * Ld - 0.03), ang = Math.atan2(H, D), kk = Math.acos(Math.max(-1, Math.min(1, dd / (2 * Ld))));
            if (D > 0.05) { let want = Math.atan2(-dzw, dxw), da = want - o.root.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); o.root.rotation.y += da * Math.min(1, dt * 8); }
            o.sh.rotation.z += (ang + kk - o.sh.rotation.z) * Math.min(1, dt * 12); o.el.rotation.z += (-2 * kk - o.el.rotation.z) * Math.min(1, dt * 12);
            if (tgt !== null && Math.sin(t * 9 + o.ph) > 0.92 && Math.random() < 0.5) spawnDebris(txw, tyw + 0.1, tzw, 1);
          }
        }
        for (; pi < itemPool.length; pi++) { if (!itemPool[pi].visible) break; itemPool[pi].visible = false; }
      }
      // ----- placement : visée au centre de l'écran, convoyeurs posés en ligne de A à B -----
      const fb = { tool: null, dir: 0, auto: true, cx: 0, cz: 0, ok: false, start: null, path: [], flip: false };
      const ghost = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.05, 0.98), new THREE.MeshBasicMaterial({ color: 0x44ff88, transparent: true, opacity: 0.55, depthWrite: false })); ghost.visible = false; scene.add(ghost);
      // aperçu : le vrai modèle du bâtiment en transparent (vert = ok, rouge = impossible) + cercle de portée
      const gms = {}, gOk = new THREE.MeshBasicMaterial({ color: 0x55ff99, transparent: true, opacity: 0.5, depthWrite: false }), gBad = new THREE.MeshBasicMaterial({ color: 0xff5555, transparent: true, opacity: 0.5, depthWrite: false });
      const ringM = new THREE.MeshBasicMaterial({ color: 0x6fe0ff, transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide }), discM = new THREE.MeshBasicMaterial({ color: 0x6fe0ff, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide });
      const rangeG = new THREE.Group(); { const r1 = new THREE.Mesh(new THREE.RingGeometry(0.96, 1, 64), ringM), r2 = new THREE.Mesh(new THREE.CircleGeometry(1, 64), discM); r1.rotation.x = r2.rotation.x = -Math.PI / 2; rangeG.add(r1, r2); rangeG.visible = false; scene.add(rangeG); }
      function hideGhostModels() { Object.keys(gms).forEach(q => { gms[q].g.visible = false; }); rangeG.visible = false; }
      function ghostModel(k) {
        if (!gms[k]) { const m = facModel(k, 0); m.meshes = []; m.g.traverse(q => { if (q.isMesh) { q.castShadow = false; q.receiveShadow = false; m.meshes.push(q); } }); if (m.smoke) m.smoke.forEach(q => { q.visible = false; }); m.g.visible = false; scene.add(m.g); gms[k] = m; }
        return gms[k];
      }
      function updateGhostModel(k, cx, cz) {
        Object.keys(gms).forEach(q => { if (q !== k) gms[q].g.visible = false; });
        if (k === "del" || (k === "belt" && fb.start)) { if (gms[k]) gms[k].g.visible = false; rangeG.visible = false; return; }
        const m = ghostModel(k), y = surf(cx, cz), F = C.FAC[k];
        m.g.visible = true; m.g.position.set(cx - off, y, cz - off); if (k === "belt") m.g.rotation.y = -fb.dir * Math.PI / 2;
        const mat = fb.ok ? gOk : gBad; m.meshes.forEach(q => { q.material = mat; });
        const r = F.reach ? F.reach + 0.5 : (k === "pylon" || k === "burner") ? FR : 0;
        if (r) { rangeG.visible = true; rangeG.position.set(cx - off, y + 0.06, cz - off); rangeG.scale.set(r, 1, r); const col = F.reach ? 0xffb04a : 0x6fe0ff; ringM.color.set(col); discM.color.set(col); } else rangeG.visible = false;
      }
      const pwTxt = (k, cx, cz) => k.indexOf("arm") === 0 ? ([...facObjs.values()].some(q => (q.type === "pylon" || q.type === "burner") && Math.hypot(q.cx - cx, q.cz - cz) <= FR) ? " · ⚡ relié" : " · ⚠️ aucun pylône à portée") : "";
      const ghostArrow = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.5, 3), new THREE.MeshBasicMaterial({ color: 0xffffff })); ghostArrow.visible = false; scene.add(ghostArrow);
      const pOk = new THREE.MeshBasicMaterial({ color: 0x44ff88, transparent: true, opacity: 0.55, depthWrite: false }), pBad = new THREE.MeshBasicMaterial({ color: 0xff4444, transparent: true, opacity: 0.55, depthWrite: false }), pArw = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const pathG = [];
      for (let i = 0; i < 40; i++) {
        const g = new THREE.Group(), bxm = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.14, 0.92), pOk); bxm.position.y = 0.1;
        const ar = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.4, 3), pArw); ar.position.y = 0.24; ar.rotation.z = -Math.PI / 2;
        g.add(bxm, ar); g.visible = false; g.userData.bx = bxm; scene.add(g); pathG.push(g);
      }
      const hidePath = () => pathG.forEach(g => { g.visible = false; });
      const fbar = document.createElement("div"); fbar.className = "hwfb"; fbar.style.display = "none"; ui.appendChild(fbar);
      const fbInfo = document.createElement("span"); fbar.appendChild(fbInfo);
      const fbBtn = (t, f) => { const b = document.createElement("button"); b.className = "alt mini"; b.textContent = t; b.onclick = f; fbar.appendChild(b); return b; };
      const fbRot = () => { if (fb.tool === "belt" && fb.start) fb.flip = !fb.flip; else { fb.auto = false; fb.dir = (fb.dir + 1) % 4; } };
      const fbMain = fbBtn("✅ Placer", () => facPlace()); fbBtn("↻", fbRot); fbBtn("↩️", () => { fb.start = null; });
      fbBtn("🗑️", () => { fb.tool = fb.tool === "del" ? null : "del"; fbShow(); }); fbBtn("✖", () => { fb.tool = null; fbShow(); });
      const fbShow = () => { fbar.style.display = fb.tool && !bOpen ? "flex" : "none"; if (!fb.tool) { fb.start = null; ghost.visible = ghostArrow.visible = false; hidePath(); hideGhostModels(); } };
      // choisir un bâtiment (ou 🗑️) dans le menu Construction : ferme le menu et passe en mode placement
      function fbSelect(k) {
        fb.tool = k; fb.start = null; fb.auto = true; fb.flip = false;
        setBuild(false); fbShow();
      }
      // rayon parti du centre de l'écran : la première case touchée est la case visée
      function aimCell() {
        const pad = C.FAC_PAD, cl = v => Math.max(-pad, Math.min(GRID - 1 + pad, v));
        const e = -wpitch, ce = Math.cos(e), dx = -Math.sin(wyaw) * ce, dy = Math.sin(e), dz = -Math.cos(wyaw) * ce;
        const ox = cam.position.x, oy = cam.position.y, oz = cam.position.z;
        for (let tt = 0.6; tt <= 14; tt += 0.12) {
          const x = ox + dx * tt, y = oy + dy * tt, z = oz + dz * tt, cx = Math.round(x + off), cz = Math.round(z + off);
          if (y <= surf(cx, cz) + 0.02 || y <= 0) return [cl(cx), cl(cz)];
        }
        return null;
      }
      const dirOf = (px, pz) => px > 0 ? 0 : pz > 0 ? 1 : px < 0 ? 2 : 3;
      function facAim() {
        if (!fb.tool) return;
        const fx = -Math.sin(wyaw), fz = -Math.cos(wyaw), pad = C.FAC_PAD, cl = v => Math.max(-pad, Math.min(GRID - 1 + pad, v));
        const hit = aimCell(), cx = hit ? hit[0] : cl(Math.round(P.x + fx * 3 + off)), cz = hit ? hit[1] : cl(Math.round(P.z + fz * 3 + off));
        fb.cx = cx; fb.cz = cz;
        if (fb.auto) fb.dir = Math.abs(fx) > Math.abs(fz) ? (fx > 0 ? 0 : 2) : (fz > 0 ? 1 : 3);
        const here = facAt(cx, cz), k = fb.tool, unit = k === "del" || admFree ? 0 : C.facCost(s, k), unl = k === "del" || C.facUnlocked(s, k);
        let msg = "", cost = unit; hidePath(); fb.path = [];
        if (k === "belt" && fb.start) {
          const a = fb.start, adx = Math.abs(cx - a[0]), adz = Math.abs(cz - a[1]), sx = Math.sign(cx - a[0]), sz = Math.sign(cz - a[1]);
          const cells = [[a[0], a[1]]]; let x = a[0], z = a[1];
          const mx = () => { for (let i = 0; i < adx; i++) { x += sx; cells.push([x, z]); } }, mz = () => { for (let i = 0; i < adz; i++) { z += sz; cells.push([x, z]); } };
          if ((adx >= adz) !== fb.flip) { mx(); mz(); } else { mz(); mx(); }
          const dirs = cells.map((c, i) => { const nx = cells[i + 1], pv = cells[i - 1]; return nx ? dirOf(nx[0] - c[0], nx[1] - c[1]) : pv ? dirOf(c[0] - pv[0], c[1] - pv[1]) : fb.dir; });
          let lo = 0, hi = cells.length - 1;
          if (cells.length > 1 && facAt(cells[0][0], cells[0][1])) lo++;                       // départ sur une machine : la ligne commence juste à côté
          if (cells.length > 1 && facAt(cells[hi][0], cells[hi][1])) hi--;                     // arrivée sur une machine : la ligne s'arrête devant et la vise
          const use = []; let bad = false;
          for (let i = lo; i <= hi; i++) { const occ = !!facAt(cells[i][0], cells[i][1]); if (occ) bad = true; use.push([cells[i][0], cells[i][1], dirs[i], occ]); }
          cost = unit * use.length;
          const tooLong = use.length > 40;
          fb.ok = !bad && use.length > 0 && !tooLong && unl && s.fac.length + use.length <= C.FAC_MAX && (admFree || s.money >= cost);
          msg = !use.length ? "rien à poser" : tooLong ? "trop long (40 max)" : bad ? "case occupée sur le trajet" : !unl ? "verrouillé" : s.fac.length + use.length > C.FAC_MAX ? "limite de bâtiments atteinte" : (!admFree && s.money < cost) ? "pas assez" : "";
          fb.path = fb.ok ? use : [];
          use.slice(0, 40).forEach(([ux, uz, ud, occ], j) => { const g = pathG[j]; g.visible = true; g.position.set(ux - off, surf(ux, uz), uz - off); g.rotation.y = -ud * Math.PI / 2; g.userData.bx.material = occ || !fb.ok ? pBad : pOk; });
          fbInfo.textContent = `🛤️ ${use.length} convoyeur${use.length > 1 ? "s" : ""} · 💰 ${C.fmt(cost)}${msg ? " · " + msg : ""}`;
          fbMain.textContent = "✅ Poser la ligne";
        } else if (k === "belt") {
          fb.ok = unl && s.fac.length < C.FAC_MAX;
          fbInfo.textContent = `🛤️ Convoyeur · 💰 ${C.fmt(unit)} chacun · vise le DÉPART, puis 📍`; fbMain.textContent = "📍 Départ";
        } else {
          fb.ok = k === "del" ? !!here : !here && s.fac.length < C.FAC_MAX && (admFree || s.money >= unit) && unl;
          fbInfo.textContent = k === "del" ? (here ? "Démolir " + C.FAC[here.type].n : "Vise un bâtiment") : `${C.FAC[k].e} ${C.FAC[k].n} · 💰 ${C.fmt(unit)}${here ? " · case occupée" : s.money < unit && !admFree ? " · pas assez" : !unl ? " · verrouillé" : ""}`;
          fbMain.textContent = k === "del" ? "🗑️ Démolir" : "✅ Placer";
        }
        if (k !== "belt" && k !== "del" && fbInfo.textContent) fbInfo.textContent += pwTxt(k, cx, cz);
        ghost.visible = true; ghost.position.set(cx - off, surf(cx, cz) + 0.04, cz - off); ghost.material.color.set(fb.ok ? (k === "del" ? 0xff9a3a : (k === "belt" && fb.start ? 0xffe27a : 0x44ff88)) : 0xff4444);
        ghost.scale.setScalar(k === "belt" && fb.start ? 0.5 : 1);
        ghostArrow.visible = false; updateGhostModel(k, cx, cz);
      }
      function facPlace() {
        if (!fb.tool || !fb.ok) { snd(120, 0.08, 0.04); return; }
        if (fb.tool === "belt") {
          if (!fb.start) { fb.start = [fb.cx, fb.cz]; snd(640, 0.06, 0.04); return; }
          const n = fb.path.length; if (!n) { snd(120, 0.08, 0.04); return; }
          s.money -= admFree ? 0 : C.facCost(s, "belt") * n;
          fb.path.forEach(([x, z, d]) => { const b = ["belt", x, z, d]; s.fac.push(b); facAdd(b, true); });
          fb.start = null; snd(520, 0.08, 0.05); save(); hud(); return;
        }
        const here = facAt(fb.cx, fb.cz);
        if (fb.tool === "del") { if (!admFree) s.money += Math.floor(C.FAC[here.type].c * C.CM * 0.5); spawnDebris(fb.cx - off, surf(fb.cx, fb.cz) + 0.4, fb.cz - off, 1); facRemove(here); }
        else { const k = fb.tool; s.money -= admFree ? 0 : C.facCost(s, k); const b = [k, fb.cx, fb.cz, fb.dir]; s.fac.push(b); facAdd(b, true); spawnDebris(fb.cx - off, surf(fb.cx, fb.cz) + 0.3, fb.cz - off, 2); }
        snd(520, 0.08, 0.05); save(); hud();
      }
      won(window, "keydown", e => {
        if (e.repeat || /INPUT|TEXTAREA/.test((e.target && e.target.tagName) || "")) return;
        const dg = /^(Digit|Numpad)([1-9])$/.exec(e.code);
        if (e.code === "KeyB") setBuild(!bOpen);
        else if (dg && (fb.tool || bOpen)) { const ids = C.FAC_IDS.concat("del"), k = ids[+dg[2] - 1]; if (k && (k === "del" || C.facUnlocked(s, k))) fbSelect(k); }
        else if (fb.tool && e.code === "KeyG") facPlace();
        else if (fb.tool && e.code === "KeyR") fbRot();
        else if (fb.tool && e.code === "Escape") { if (fb.start) fb.start = null; else { fb.tool = null; fbShow(); } }
      });
      const fuelCost = () => 40 * C.CM;
      rowsDef[5] = [
        ...C.FAC_IDS.map(k => () => {
          const f = C.FAC[k], n = C.facOwned(s, k), cost = C.facCost(s, k), ok = C.facUnlocked(s, k);
          const desc = f.info || `${C.fmt(f.d)} dégâts/s · ⚡ ${f.pw} · portée ${f.reach} cases`;
          if (!ok) return { html: `🔒 <b>${f.n}</b><small>${f.lock === "prog" ? "Se débloque à 20 % de route dégagée" : "Se débloque après ta première autoroute"}</small>`, btn: "🔒", can: false };
          return { html: `<span class="hwk">${C.FAC_IDS.indexOf(k) + 1}</span>${f.e} <b>${f.n}</b> × ${n}<small>${desc}</small>`, btn: "🏗️ 💰 " + C.fmt(cost), can: (admFree || s.money >= cost) && s.fac.length < C.FAC_MAX, buy: () => fbSelect(k) };
        }),
        () => ({ html: `<span class="hwk">${C.FAC_IDS.length + 1}</span>🗑️ <b>Démolir</b><small>Rembourse 50 % du prix de base</small>`, btn: "Choisir", can: true, buy: () => fbSelect("del") }),
        () => { const nb = [...facObjs.values()].filter(o => o.type === "burner"), cost = fuelCost() * Math.max(1, nb.length); return { html: `🪵 <b>Charbon</b> (remplit les brûleurs)<small>Pour démarrer : le convoyeur prend ensuite le relais · ${nb.length} brûleur(s) · ⚡ ${C.BURN_PW} chacun</small>`, btn: "💰 " + C.fmt(cost), can: nb.length > 0 && s.money >= cost, buy: () => { s.money -= cost; nb.forEach(o => { o.fuelBuf = C.FUEL_CAP; }); powerDirty = true; bump(); } }; },
        () => ({ html: `ℹ️ <b>Comment ça marche</b><small>🔥 Brûleur ⚡ → 🗼 pylônes (≤ 5 cases) → 🦾 bras (casse les blocs du tracé autour de lui) → 🛤️ convoyeur → 📦 dépôt (argent) ou 🔥 brûleur (carburant). Convoyeur : vise avec le centre de l'écran, 📍 pour le départ, puis vise l'arrivée et ✅ : toute la ligne se pose (↻ change le coude). Si l'arrivée est une machine, la ligne s'arrête devant.</small>`, btn: "", can: false })
      ];
      // ---------- menu de construction : à part de la boutique (bouton 🏗️ ou touche B) ----------
      const bpanel = document.createElement("div"); bpanel.className = "hwpanel hwb"; bpanel.hidden = true; ui.appendChild(bpanel);
      const bhead = document.createElement("div"); bhead.className = "hwtabs"; bhead.innerHTML = "<b style=\"align-self:center;padding:0 6px\">🏗️ Construction</b>";
      const bclose = document.createElement("button"); bclose.className = "alt mini"; bclose.textContent = "✖"; bclose.style.marginLeft = "auto"; bclose.onclick = () => setBuild(false); bhead.appendChild(bclose);
      const blist = document.createElement("div"); blist.className = "hwlist"; bpanel.append(bhead, blist); blist.addEventListener("wheel", e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { blist.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
      function drawBuild() {
        blist.textContent = ""; brows = [];
        rowsDef[5].forEach(def => {
          const d = document.createElement("div"), t2 = document.createElement("div"), b = document.createElement("button"); d.className = "hwr";
          d.append(t2, b); blist.appendChild(d);
          let cur = null; const go = () => { if (cur && cur.can && cur.buy) { cur.buy(); refresh(); } };
          b.onclick = e => { e.stopPropagation(); go(); }; d.onclick = go;
          brows.push({ t: t2, b, def, set(o) { cur = o; } });
        });
        refresh();
      }
      function setBuild(v) {
        bOpen = v; bpanel.hidden = !v; bpanel.classList.toggle("hwtiny", ui.clientHeight < 420); fbShow();
        if (v) { panelOpen = false; panel.hidden = true; try { document.exitPointerLock && document.exitPointerLock(); } catch { } drawBuild(); } else brows = [];
      }
      ui.querySelector("#hwBuild").onclick = () => setBuild(!bOpen);

      const facWipe = () => { [...facObjs.values()].forEach(facRemove); s.fac = []; powerDirty = true; if (fb.tool) { fb.tool = null; fbShow(); } };   // nouvelle montagne : plus rien de construit
      const facInit = () => { s.fac = s.fac || []; s.fac.forEach(b => { if (!facObjs.has(fk(b[1], b[2]))) facAdd(b); }); };



      // ---------- la boutique, c'est la cabane bleue de la map ----------
      {
        const SZ = -8.5, sx = () => -21 - (GRID - C.GRID0) / 2, shopBtn = ui.querySelector("#hwShop");
        shopBtn.textContent = "🏪 Boutique"; shopBtn.style.display = "none";
        const cv = document.createElement("canvas"); cv.width = 256; cv.height = 64; const cx2 = cv.getContext("2d");
        cx2.fillStyle = "#1c5fb0"; cx2.fillRect(0, 0, 256, 64); cx2.strokeStyle = "#fff"; cx2.lineWidth = 4; cx2.strokeRect(3, 3, 250, 58);
        cx2.fillStyle = "#fff"; cx2.font = "800 34px sans-serif"; cx2.textAlign = "center"; cx2.fillText("🏪 BOUTIQUE", 128, 44);
        const tex = new THREE.CanvasTexture(cv); tex.encoding = THREE.sRGBEncoding;
        const lab = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex })); lab.scale.set(3.4, 0.85, 1); lab.position.set(sx(), 3.5, SZ); scene.add(lab);
        const near = () => Math.hypot(P.x - sx(), P.z - SZ) < 5.5;
        shopStep = () => {
          lab.position.x = sx(); const n = near(), dsp = n ? "" : "none"; if (shopBtn._d !== dsp) { shopBtn._d = dsp; shopBtn.style.display = dsp; }
          if (!n && panelOpen) { panelOpen = false; panel.hidden = true; }
        };
        won(window, "keydown", e => { if (e.code === "KeyF" && near() && !e.repeat) shopBtn.click(); });
      }

      // ---------- panneau admin : réservé aux owners (jamais aux testeurs) ----------
      const isOwn = () => { const m = env.getMe(); return !!(m && m.owner); };
      {
        const bar = ui.querySelector(".hwbtns");
        const box = document.createElement("div"); box.className = "hwadm"; box.hidden = true; ui.appendChild(box);
        const head = document.createElement("div"); head.className = "hwadmh"; head.innerHTML = "<b>🛡️ Admin · Highway Builder</b>"; box.appendChild(head);
        const closeB = document.createElement("button"); closeB.className = "alt mini"; closeB.textContent = "✖"; closeB.onclick = () => { box.hidden = true; }; head.appendChild(closeB);
        const grid = document.createElement("div"); grid.className = "hwadmg"; box.appendChild(grid);
        const act = (label, fn) => { const b = document.createElement("button"); b.className = "alt mini"; b.textContent = label; b.onclick = () => { if (!isOwn()) { box.hidden = true; return; } fn(b); hud(); refresh(); save(); }; grid.appendChild(b); return b; };
        [["+1 k", 1e3], ["+1 M", 1e6], ["+1 B", 1e9], ["+1 T", 1e12], ["+1 Qa", 1e15], ["×10", 0]].forEach(([l, v]) => act("💰 " + l, () => { const g = v || s.money * 9; s.money += g; s.total += g; bump(); }));
        act("⛏️ Meilleur outil", () => { s.tool = C.TOOLS.length - 1; });
        act("💪 Force +10", () => { s.force += 10; });
        act("💎 Prix de vente +10", () => { s.sell += 10; });
        act("🤖 +10 de chaque machine", () => { C.UNITS.forEach(u => { s.units[u.id] = (s.units[u.id] || 0) + 10; }); });
        act("⭐ +1 étoile", () => { s.stars++; });
        act("🏔️ Dégager le tracé", () => {
          for (let z = C.corrZ0(s.tier); z < C.corrZ0(s.tier) + C.CORR_W; z++) for (let x = 0; x < GRID; x++) { const i = z * GRID + x; for (let y = s.heights[i] - 1; y >= 0; y--) removeVisual(x, z, y, 0, false); s.heights[i] = 0; }
          afterChange();
        });
        act("🔄 Remettre la montagne", () => { if (coop) return env.toast("Indisponible en coop"); s.heights = C.newHeights(s.tier); completeShown = false; ui.querySelectorAll(".hwdone").forEach(d => d.remove()); build(); spawn(); });
        act("➡️ Chantier suivant", () => { if (coop) return env.toast("Indisponible en coop"); facWipe(); s.tier++; s.best = 0; s.heights = C.newHeights(s.tier); completeShown = false; ui.querySelectorAll(".hwdone").forEach(d => d.remove()); build(); spawn(); drawList(); });
        const fr = act("🏭 Construction gratuite : non", () => { admFree = !admFree; fr.textContent = "🏭 Construction gratuite : " + (admFree ? "oui" : "non"); });
        act("🔥 Remplir les brûleurs", () => { facObjs.forEach(o => { if (o.type === "burner") o.fuelBuf = C.FUEL_CAP; }); powerDirty = true; });
        act("🧹 Vider l'usine", () => { if (!confirm("Supprimer tous les bâtiments ?")) return; [...facObjs.values()].forEach(facRemove); });
        const ab = document.createElement("button"); ab.textContent = "🛡️"; ab.title = "Admin (owners)"; ab.hidden = true;
        ab.onclick = () => { if (isOwn()) box.hidden = !box.hidden; };
        if (bar) bar.appendChild(ab);
        const chk = () => { const o = isOwn(); ab.hidden = !o; if (!o) box.hidden = true; };
        chk(); const ti = setInterval(chk, 3000); offList.push(() => clearInterval(ti));
      }

      // ---------- mode coopératif : une montagne partagée (Firebase : highwayCoop/<code>) ----------
      // Chaque joueur garde son argent, ses outils et ses machines. Seuls les blocs dégagés et les positions sont partagés.
      let CK = GRID * GRID; const coopAv = new Map();
      const coopInfo = () => coop ? `Salle ${coop.code} · ${1 + [...coopAv.values()].filter(a => a.ok).length} joueur(s) · chantier n°${s.tier + 1}` : "Pas de salle";
      function coopUI() {
        const box = document.createElement("div"); box.className = "hwr"; box.style.display = "block"; listEl.appendChild(box);
        const mkb = (txt, fn) => { const b = document.createElement("button"); b.className = "alt mini"; b.textContent = txt; b.onclick = fn; b.style.margin = "4px 4px 0 0"; return b; };
        const info = document.createElement("div"); info.style.margin = "4px 0"; box.appendChild(info); coopCnt = info;
        if (coop) {
          const tip = document.createElement("small"); tip.textContent = "Donne ce code à tes amis : ils creusent la même montagne que toi. L'argent reste personnel."; tip.style.display = "block"; box.appendChild(tip);
          box.appendChild(mkb("🚪 Quitter la salle", () => coopLeave()));
        } else {
          const tip = document.createElement("small"); tip.textContent = "Creuse la même montagne que tes amis : les blocs cassés par l'un disparaissent chez tous. Ta montagne solo est mise de côté et revient quand tu quittes."; tip.style.display = "block"; box.appendChild(tip);
          box.appendChild(mkb("➕ Créer une salle", () => coopCreate()));
          const inp = document.createElement("input"); inp.placeholder = "CODE"; inp.maxLength = 4; inp.style.cssText = "width:70px;margin:4px 4px 0 0;text-transform:uppercase"; box.appendChild(inp);
          box.appendChild(mkb("▶ Rejoindre", () => coopJoin(inp.value.trim().toUpperCase())));
        }
        refresh();
      }
      async function coopCreate() {
        const A = "ABCDEFGHJKMNPQRSTUVWXYZ"; let code = "";
        for (let i = 0; i < 4; i++) code += A[Math.floor(Math.random() * A.length)];
        try { await env.set(env.R(`highwayCoop/${code}`), { host: uid, tier: s.tier, created: Date.now() }); } catch (e) { return env.toast("Coop impossible (règles Firebase : voir highwayCoop)"); }
        coopStart(code, s.tier);
      }
      async function coopJoin(code) {
        if (code.length !== 4) return env.toast("Entre le code à 4 lettres");
        let r = null;
        try { r = await within(env.get(env.R(`highwayCoop/${code}`)), 5000); } catch { }
        const v = r && r.val ? r.val() : null;
        if (!v || !Number.isFinite(+v.tier)) return env.toast("Salle introuvable");
        coopStart(code, Math.floor(+v.tier));
      }
      function coopStart(code, tier) {
        if (coop) return;
        save();
        coop = { code, solo: { tier: s.tier, heights: s.heights.slice() }, last: [], t: 0, subs: [], unH: null, tierSeen: -1 };
        s.tier = tier; s.heights = C.newHeights(tier); completeShown = false; coop.last = s.heights.slice();
        ui.querySelectorAll(".hwdone").forEach(d => d.remove());
        build(); spawn(); tab = 4; drawList(); hud();
        coop.subs.push(env.onValue(env.R(`highwayCoop/${code}/tier`), sn => { const v = sn.val(); if (coop && coop.code === code && Number.isFinite(+v)) coopTier(Math.floor(+v)); }));
        coop.subs.push(env.onValue(env.R(`highwayCoop/${code}/p`), sn => { if (coop) coopPlayers(sn.val() || {}); }));
        env.toast("👥 Salle " + code + " rejointe");
      }
      function coopTier(v) {
        if (v !== s.tier) {
          if (v > s.tier && C.roadDone(s)) { s.stars++; s.done++; s.money += C.startCoins(s.stars); env.toast("🎁 +" + C.fmt(C.startCoins(s.stars)) + " coins de départ"); }
          if (v !== s.tier) facWipe();   // chantier coop terminé : bonus pour tous
          s.tier = v; s.heights = C.newHeights(v); completeShown = false;
          ui.querySelectorAll(".hwdone").forEach(d => d.remove());
          build(); spawn(); drawList();
        }
        coop.last = s.heights.slice();
        if (coop.unH) { try { coop.unH(); } catch { } }
        coop.unH = env.onValue(env.R(`highwayCoop/${coop.code}/h/${v}`), sn => coopApply(sn.val() || {}));
      }
      function coopApply(o) {
        if (!coop) return; let ch = false;
        for (let i = 0; i < CK; i++) {
          const x = i % GRID, z = Math.floor(i / GRID), full = C.initH(x, z, s.tier), r = o[i] == null ? full : Math.min(full, Math.max(0, Math.floor(+o[i]) || 0)), l = s.heights[i];
          if (r < l) { for (let y = l - 1; y >= r; y--) removeVisual(x, z, y, 0, false); s.heights[i] = r; coop.last[i] = r; ch = true; }
          else if (r > l) coop.last[i] = -1;   // un autre a écrit une valeur plus haute : on republie la nôtre
        }
        if (ch) { aimT = 1; afterChange(); snd(140, 0.04, 0.02); }
      }
      let avG = null;
      function coopPlayers(o) {
        const now = Date.now();
        for (const [id, d] of Object.entries(o)) {
          if (id === uid || !d) continue;
          let a = coopAv.get(id);
          if (!a) {
            const g = new THREE.Group(), hue = (parseInt(id.slice(0, 6), 36) || 1) % 360, col = new THREE.Color().setHSL(hue / 360, 0.7, 0.55);
            const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 1.0, 12), std(0xffffff, 0.6)); body.material.color.copy(col.clone().convertSRGBToLinear()); body.position.y = 0.75; body.castShadow = true;
            const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), std(0xf0bd98, 0.6)); head.position.y = 1.5;
            const hat = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), std(0xffc928, 0.5)); hat.position.y = 1.55;
            const cv = document.createElement("canvas"); cv.width = 256; cv.height = 64; const cx = cv.getContext("2d");
            cx.font = "bold 34px sans-serif"; cx.textAlign = "center"; cx.fillStyle = "rgba(0,0,0,.55)"; cx.fillRect(0, 8, 256, 48); cx.fillStyle = "#fff"; cx.fillText(String(d.n || "Joueur").slice(0, 14), 128, 44);
            const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true })); sp.scale.set(2.4, 0.6, 1); sp.position.y = 2.25;
            g.add(body, head, hat, sp); g.visible = false; scene.add(g);
            a = { g, tx: 0, tz: 0, ty: 0, ok: false }; coopAv.set(id, a);
          }
          a.tx = +d.x || 0; a.tz = +d.z || 0; a.ty = +d.y || 0; a.t = +d.t || 0; a.ok = now - a.t < 12000;
          if (a.ok && !a.g.visible) { a.g.visible = true; a.g.position.set(a.tx, a.ty, a.tz); }
        }
        for (const [id, a] of coopAv) if (!o[id] || !a.ok) { a.ok = false; a.g.visible = false; }
      }
      function coopStep(dt) {
        const nowT = Date.now();
        for (const a of coopAv.values()) { if (a.ok && nowT - a.t > 12000) { a.ok = false; a.g.visible = false; } }
        for (const a of coopAv.values()) if (a.ok) { const k = Math.min(1, dt * 8); a.g.position.x += (a.tx - a.g.position.x) * k; a.g.position.y += (a.ty - a.g.position.y) * k; a.g.position.z += (a.tz - a.g.position.z) * k; a.g.visible = true; }
        if (!coop) return;
        coop.t += dt; if (coop.t < 0.4) return; coop.t = 0;
        let u = null;
        for (let i = 0; i < CK; i++) if (s.heights[i] !== coop.last[i]) { (u = u || {})[i] = s.heights[i]; coop.last[i] = s.heights[i]; }
        if (u) env.update(env.R(`highwayCoop/${coop.code}/h/${s.tier}`), u).catch(() => { });
        env.set(env.R(`highwayCoop/${coop.code}/p/${uid}`), { n: env.getMe().name || "Joueur", x: +P.x.toFixed(2), y: +P.y.toFixed(2), z: +P.z.toFixed(2), t: Date.now() }).catch(() => { });
      }
      function coopDrop() {   // coupe les écouteurs et retire nos traces (sans toucher à la montagne)
        if (!coop) return;
        coop.subs.forEach(f => { try { f(); } catch { } }); coop.subs = [];
        if (coop.unH) { try { coop.unH(); } catch { } coop.unH = null; }
        env.remove(env.R(`highwayCoop/${coop.code}/p/${uid}`)).catch(() => { });
        for (const a of coopAv.values()) scene.remove(a.g); coopAv.clear();
      }
      function coopLeave(silent) {
        if (!coop) return;
        const solo = coop.solo; coopDrop(); coop = null;
        if (silent) return;
        s.tier = solo.tier; s.heights = solo.heights; completeShown = C.roadDone(s);
        ui.querySelectorAll(".hwdone").forEach(d => d.remove());
        build(); spawn(); drawList(); hud(); save();
        if (completeShown) showDone();
      }
      offList.push(() => coopDrop());

      // ---------- fin de chantier / retour hors-ligne ----------
      function showDone() {
        save();
        const d = document.createElement("div"); d.className = "hwdone";
        d.innerHTML = `<b>🛣️ Autoroute terminée !</b><span>Le chantier n°${s.tier + 1} est fini : la route traverse la montagne d'un bout à l'autre. Le suivant est une montagne deux fois plus grosse (jusqu'au chantier n°4), plus dure et qui rapporte plus, avec un bonus permanent de +25 % sur tout.</span>`;
        const b = document.createElement("button"); b.textContent = "🏗️ Nouveau chantier (+25 % permanent)";
        b.onclick = () => { facWipe(); s = C.rebirth(s); completeShown = false; build(); spawn(); save(true); d.remove(); drawList(); env.toast("🎁 +" + C.fmt(s.money) + " coins de départ"); };
        if (coop) { b.textContent = "🏗️ Chantier coop suivant (+25 % permanent)"; b.onclick = () => { env.set(env.R(`highwayCoop/${coop.code}/tier`), s.tier + 1).catch(() => { }); d.remove(); }; }
        d.appendChild(b); ui.appendChild(d);
      }
      const off0 = !C.roadDone(s) ? C.offlineGain(s) : { sec: 0, money: 0, breaks: 0 };   // gain hors-ligne calculé AVANT de construire la montagne
      build(); facInit();
      ui.querySelector("#hwLoad").remove();
      if (off0.sec > 0 && off0.money > 0) {
        const m = Math.floor(off0.sec / 60), d = document.createElement("div"); d.className = "hwdone";
        d.innerHTML = `<b>👷 Bon retour !</b><span>Pendant ton absence (${m >= 60 ? Math.floor(m / 60) + " h " + (m % 60) + " min" : m + " min"}), tes machines ont dégagé ${off0.breaks} blocs et gagné 💰 ${C.fmt(off0.money)}.</span>`;
        const b = document.createElement("button"); b.textContent = "Super !"; b.onclick = () => { d.remove(); };
        d.appendChild(b); ui.appendChild(d); save();
      }
      if (C.roadDone(s)) { completeShown = true; showDone(); }

      // ---------- boucle ----------
      let last = performance.now(), uiT = 0, svT = 0, W = 0, Hh = 0, shT = 1;
      function frame(now) {
        if (stop) return;
        raf = requestAnimationFrame(frame);
        if (window.MoDaPerfFrame && !window.MoDaPerfFrame("highway", now)) return;
        const raw = (now - last) / 1000, dt = Math.min(0.1, raw); last = now;
        if (raw < 0.25 && !document.hidden) {   // résolution adaptative : on baisse si < 45 fps, on remonte doucement si tout va bien
          perfAcc += raw; perfN++;
          if (perfAcc >= 1.2) {
            const avg = perfAcc / perfN; perfAcc = 0; perfN = 0;
            if (avg > 1 / 45 && dpr > 0.7) { if (now / 1000 - lastUp < 6) dprCap = Math.max(0.7, dpr * 0.85); dpr = Math.max(0.7, dpr * 0.85); lastDown = now / 1000; renderer.setPixelRatio(dpr); W = 0; }
            else if (avg < 1 / 55 && dpr < dprCap && now / 1000 - lastDown > 8) { dpr = Math.min(dprCap, dpr + 0.15); lastUp = now / 1000; renderer.setPixelRatio(dpr); W = 0; }
          }
        }
        const w = canvas.clientWidth, hh = canvas.clientHeight;
        if (w && hh && (w !== W || hh !== Hh)) { W = w; Hh = hh; renderer.setSize(w, hh, false); cam.aspect = w / hh; cam.updateProjectionMatrix(); }
        autoTick(dt);
        walkStep(dt);
        const t = now / 1000;
        sky.position.copy(cam.position);
        crew.forEach((c, i) => {
          c.age += dt;
          if (c.col < 0 || s.heights[c.col] <= 0 || c.age > (c.big ? 14 : 8)) crewPick(c, i);
          let fx = 0, fz = 1, moving = false, work = false, bx = 0, bz = 0;
          if (c.col >= 0) {
            bx = c.col % GRID - off; bz = Math.floor(c.col / GRID) - off;
            const tx = bx + c.j, tz = bz + c.side * (c.big ? 2.6 : 1.25), dx = tx - c.x, dz = tz - c.z, L = Math.hypot(dx, dz);
            if (L > 0.08) { const st = Math.min(L, c.spd * dt); c.x += dx / L * st; c.z += dz / L * st; moving = true; fx = dx; fz = dz; }
            else { work = true; fx = bx - c.x; fz = bz - c.z; }
          }
          const gy = footH(c.x, c.z); c.y += (gy - c.y) * Math.min(1, dt * 10);
          const want = c.kind === "worker" ? Math.atan2(fx, fz) : c.kind === "truck" ? Math.atan2(-fz, fx) : Math.atan2(fz, -fx);
          let dA = want - c.ry; dA = Math.atan2(Math.sin(dA), Math.cos(dA)); c.ry += dA * Math.min(1, dt * 6);
          c.g.position.set(c.x, c.y + (c.kind === "worker" && moving ? Math.abs(Math.sin(t * 9 + i)) * 0.12 : 0), c.z); c.g.rotation.y = c.ry;
          if (c.arms) {
            if (work) { c.arms[1].rotation.x = -1.0 + Math.sin(t * 10 + i) * 0.95; c.arms[0].rotation.x = Math.sin(t * 10 + i + 1.5) * 0.25; }
            else { const sw = Math.sin(t * 8 + i * 1.7) * (moving ? 0.8 : 0.1); c.arms[0].rotation.x = sw; c.arms[1].rotation.x = -sw; }
          }
          const u = c.g.userData; if (u.boom) u.boom.rotation.z = Math.sin(t * (work ? 2.6 : 1.2) + i) * (work ? 0.3 : 0.1); if (u.blade) u.blade.position.y = Math.sin(t * (work ? 4 : 2.2) + i) * (work ? 0.07 : 0.03); if (u.beacon) u.beacon.visible = Math.sin(t * 10 + i) > -0.2;
          if (work && s.heights[c.col] > 0 && Math.random() < dt * (c.big ? 1.2 : 2)) spawnDebris(bx, s.heights[c.col] + 0.1, bz, 1);
        });
        cars.forEach(c => { if (!c.g.visible) return; const lo = -SEC / 2, end = SEC / 2; c.x += c.sp * dt; if (c.x > end) c.x = lo; if (c.x < lo) c.x = end; c.g.position.set(c.x, 0.27, c.z); c.g.rotation.y = c.sp > 0 ? 0 : Math.PI; });
        fxStep(dt, t); aimStep(dt, t); workBars(dt); cineStep(dt); coopStep(dt); facAim(); facStep(dt, t); shopStep();
        shT += dt; if (dirty && mesh) { mesh.instanceMatrix.needsUpdate = true; if (capMesh) capMesh.instanceMatrix.needsUpdate = true; dirty = false; shT = 1; }
        if (shT >= 0.05) { shT = 0; renderer.shadowMap.needsUpdate = true; }
        uiT += dt; if (uiT > 0.25) { uiT = 0; buildRoad(); refresh(); }
        svT += dt; if (svT > 15) { svT = 0; save(); }
        renderer.render(scene, cam);
      }
      raf = requestAnimationFrame(frame);
      on(document, "visibilitychange", () => { if (document.hidden) save(true); });
      on(window, "pagehide", () => save(true));
      on(window, "beforeunload", () => save(true));
    }
    return () => { if (cleanup) { cleanup(); cleanup = null; } s = null; };
  }

  return { enter, save: () => (alive ? save(true) : Promise.resolve()) };
}
