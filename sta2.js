/* MoDa : STA II (en préparation).
   - Serveurs persistants STAII1, STAII2… (24 joueurs max chacun), comme STA I : on arrive directement dans le serveur, l'hôte = le plus ancien joueur (voir joinSta2 dans app.js).
   - Tout le monde : compte à rebours jusqu'au début des vacances de Noël (samedi 19 décembre 2026, après les cours).
   - Owners : le vrai jeu (pour l'instant une plaque grise + un personnage à déplacer en 3D, vue à la troisième personne).
   Dessiné avec Three.js (chargé à la demande depuis cdnjs, mis en cache par sw.js, comme Highway Builder). */

const THREE_URL = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";
let thP = null;
const loadThree = () => window.THREE ? Promise.resolve(window.THREE) : thP || (thP = new Promise((ok, ko) => {
  const s = document.createElement("script");
  s.src = THREE_URL; s.onload = () => ok(window.THREE);
  s.onerror = () => { thP = null; ko(new Error("three")); };
  document.head.appendChild(s);
}));

// Samedi 19 décembre 2026 à 00 h 00 (heure de l'appareil) : début des vacances de Noël, identique pour les zones A, B et C
const TARGET = new Date(2026, 11, 19, 0, 0, 0).getTime();

const CSS = `
body[data-g=sta2] #cv,body[data-g=sta2] #pad,body[data-g=sta2] #gctl,body[data-g=sta2] #score{display:none!important}
#s2box{position:relative;display:block;width:100%;aspect-ratio:800/560;border-radius:var(--r);overflow:hidden;background:linear-gradient(180deg,#0b1634 0%,#1b2f5e 60%,#2d4a7c 100%);box-shadow:0 14px 40px #0006,inset 0 0 0 1px #ffffff33;-webkit-user-select:none;user-select:none;color:#fff;font-family:'Bricolage Grotesque',system-ui,sans-serif}
body.gm #s2box{border-radius:0}
#s2cv{position:absolute;inset:0;width:100%;height:100%;max-width:none;border-radius:0;display:block;touch-action:none;background:#9fc4e8}
#s2ui{position:absolute;inset:0;pointer-events:none;overflow:hidden}
#s2ui button{pointer-events:auto}
.s2tag{position:absolute;left:10px;top:8px;padding:4px 12px;border-radius:12px;background:#10192de0;border:1px solid #ffffff44;font-weight:800;font-size:clamp(12px,2.2vw,16px);text-shadow:0 1px 3px #000a}
.s2srv{position:absolute;right:10px;top:8px;padding:4px 12px;border-radius:12px;background:#10192de0;border:1px solid #ffffff44;font-weight:700;font-size:clamp(10px,1.9vw,14px);text-shadow:0 1px 3px #000a;pointer-events:none;z-index:2}
.s2srv.cd{top:auto;bottom:8px}
.s2tip{position:absolute;left:50%;bottom:8px;transform:translateX(-50%);padding:2px 12px;border-radius:10px;background:#0a1424b0;border:1px solid #ffffff2a;font-size:clamp(10px,1.8vw,13px);white-space:nowrap;max-width:94%;overflow:hidden;text-overflow:ellipsis}
#s2joy{position:absolute;left:18px;bottom:26px;width:120px;height:120px;border-radius:50%;background:radial-gradient(circle,#ffffff1a 0,#0006 72%);border:2px solid #ffffff77;box-shadow:0 6px 20px #0005,inset 0 0 18px #0006;pointer-events:auto;touch-action:none;display:none}
#s2knob{position:absolute;left:50%;top:50%;width:52px;height:52px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#c9d6e6);box-shadow:0 4px 12px #0007;transform:translate(-50%,-50%);pointer-events:none}
.s2load{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;padding:16px;font-weight:800;font-size:clamp(16px,3vw,24px);background:#0b1634}
.s2cd{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(8px,2.4vw,18px);text-align:center;padding:12px}
.s2t{font-weight:800;font-size:clamp(34px,9vw,84px);line-height:1;letter-spacing:.02em;background:linear-gradient(180deg,#fff,#ffd978);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 4px 14px #ffb70055)}
.s2s{font-size:clamp(13px,2.6vw,22px);opacity:.92}
.s2n{display:flex;gap:clamp(6px,1.8vw,16px);justify-content:center}
.s2n>div{min-width:clamp(58px,15vw,118px);padding:clamp(6px,1.6vw,14px) 6px;border-radius:16px;background:linear-gradient(160deg,#ffffff24,#ffffff0d);border:1px solid #ffffff3a;box-shadow:0 8px 24px #0005}
.s2n b{display:block;font-size:clamp(24px,7vw,60px);line-height:1.05;font-variant-numeric:tabular-nums;color:#ffe9a8;text-shadow:0 0 18px #ffb70066}
.s2n span{font-size:clamp(10px,2vw,15px);opacity:.8;text-transform:uppercase;letter-spacing:.08em}
.s2f{font-size:clamp(11px,2.1vw,16px);opacity:.8}
.s2snow{position:absolute;top:-10px;width:var(--w);height:var(--w);border-radius:50%;background:#fff;opacity:.75;left:var(--x);animation:s2fall var(--d) linear var(--l) infinite;pointer-events:none}
@keyframes s2fall{to{transform:translate(var(--dx),calc(var(--bh,600px) + 20px))}}
`;

export function createSta2Client(env) {
  const $ = env.$;
  let cleanup = null;

  function enter() {
    const me = env.getMe();
    const owner = !!(me && me.owner);
    const gw = $("gw");
    if (!document.getElementById("s2style")) { const st = document.createElement("style"); st.id = "s2style"; st.textContent = CSS; document.head.appendChild(st); }
    const box = document.createElement("div"); box.id = "s2box"; gw.insertBefore(box, gw.firstChild);
    let stop = false, raf = 0, timer = 0, rendererRef = null;
    const offList = [];
    // étiquette du serveur (« Serveur STAII1 · 3 joueurs »), mise à jour régulièrement
    const srv = document.createElement("div"); srv.className = "s2srv";
    const srvTick = () => { const l = env.getLobby && env.getLobby(), n = l && l.players ? Object.keys(l.players).length : 1; const t = "Serveur " + (env.getCode() || "") + " · " + n + (n > 1 ? " joueurs" : " joueur"); if (srv.textContent !== t) srv.textContent = t; };
    srvTick(); const srvTimer = setInterval(srvTick, 2000); offList.push(() => clearInterval(srvTimer));
    cleanup = () => {
      stop = true; cancelAnimationFrame(raf); clearInterval(timer);
      offList.forEach(f => { try { f(); } catch { } });
      try { rendererRef && rendererRef.dispose(); } catch { }
      box.remove();
    };
    $("ghelp").textContent = owner
      ? "Aperçu owner de STA II : joystick ou ZQSD / flèches pour te déplacer · glisse (ou clic maintenu) pour tourner la caméra"
      : "STA II arrive bientôt : le compte à rebours indique le début des vacances de Noël";
    if (owner) startGame(); else startCountdown();

    // ---------- compte à rebours (tous les joueurs) ----------
    function startCountdown() {
      box.innerHTML = '<div class="s2cd"><div class="s2t">STA II</div><div class="s2s" id="s2msg">Le prochain jeu arrive avec les vacances de Noël</div>' +
        '<div class="s2n"><div><b id="s2d">--</b><span>jours</span></div><div><b id="s2h">--</b><span>heures</span></div><div><b id="s2m">--</b><span>minutes</span></div><div><b id="s2s2">--</b><span>secondes</span></div></div>' +
        '<div class="s2f">🎄 Début des vacances : samedi 19 décembre 2026</div></div>';
      const cd = box.firstChild; box.appendChild(srv); srv.classList.add("cd");
      for (let i = 0; i < 16; i++) {   // quelques flocons (animation CSS : aucun coût JavaScript)
        const f = document.createElement("i"); f.className = "s2snow";
        f.style.cssText = `--w:${(2 + Math.random() * 4).toFixed(1)}px;--x:${(Math.random() * 100).toFixed(1)}%;--d:${(7 + Math.random() * 7).toFixed(1)}s;--l:-${(Math.random() * 12).toFixed(1)}s;--dx:${((Math.random() - 0.5) * 60).toFixed(0)}px`;
        box.appendChild(f);
      }
      const setH = () => { const h = box.clientHeight || 400; box.style.setProperty("--bh", h + "px"); box.querySelectorAll(".s2snow").forEach(f => f.style.setProperty("--bh", h + "px")); };
      setH();
      const p2 = n => String(n).padStart(2, "0");
      const tick = () => {
        let diff = TARGET - Date.now();
        const over = diff <= 0; if (over) diff = 0;
        const sec = Math.floor(diff / 1000), d = Math.floor(sec / 86400), h = Math.floor(sec % 86400 / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
        const set = (id, v) => { const el = cd.querySelector("#" + id); if (el && el.textContent !== v) el.textContent = v; };
        set("s2d", String(d)); set("s2h", p2(h)); set("s2m", p2(m)); set("s2s2", p2(s));
        const msg = cd.querySelector("#s2msg"), t = over ? "🎉 Les vacances de Noël ont commencé ! STA II arrive très bientôt." : "Le prochain jeu arrive avec les vacances de Noël";
        if (msg && msg.textContent !== t) msg.textContent = t;
      };
      tick(); timer = setInterval(tick, 1000);
      const onRs = () => setH(); window.addEventListener("resize", onRs); offList.push(() => window.removeEventListener("resize", onRs));
    }

    // ---------- le vrai jeu (owners) : plaque grise + personnage en 3D ----------
    function startGame() {
      box.innerHTML = '<div class="s2load">Chargement de STA II…</div>';
      loadThree().then(THREE => { if (!stop) run(THREE); }).catch(() => {
        const l = box.querySelector(".s2load"); if (l) l.textContent = "⚠️ Impossible de charger la 3D : vérifie ta connexion puis relance le jeu.";
      });
    }

    function run(THREE) {
      box.innerHTML = ""; box.appendChild(srv); srv.classList.remove("cd");
      const canvas = document.createElement("canvas"); canvas.id = "s2cv"; box.appendChild(canvas);
      const ui = document.createElement("div"); ui.id = "s2ui"; box.appendChild(ui);
      ui.innerHTML = '<div class="s2tag">🛠️ STA II · aperçu owner</div><div class="s2tip">ZQSD / flèches : bouger · glisse pour tourner la caméra</div><div id="s2joy"><div id="s2knob"></div></div>';

      const small = Math.min(window.innerWidth, window.innerHeight) < 600;
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: !small, powerPreference: "high-performance" });
      rendererRef = renderer;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2));
      renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
      const scene = new THREE.Scene();
      const SKY = 0x9fc4e8;
      scene.background = new THREE.Color(SKY);
      scene.fog = new THREE.Fog(SKY, 40, 110);
      const cam = new THREE.PerspectiveCamera(60, 800 / 560, 0.1, 200);

      scene.add(new THREE.HemisphereLight(0xe6f1ff, 0x6b7280, 0.9));
      const sun = new THREE.DirectionalLight(0xffffff, 0.85); sun.position.set(-14, 26, 12); sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 5, far: 80 });
      sun.shadow.camera.updateProjectionMatrix(); sun.shadow.bias = -0.0008;
      scene.add(sun, sun.target);

      // la plaque grise (40 × 40) + un quadrillage léger pour sentir le déplacement
      const HALF = 20;
      const plate = new THREE.Mesh(new THREE.BoxGeometry(HALF * 2, 0.6, HALF * 2), new THREE.MeshLambertMaterial({ color: 0x8a8f96 }));
      plate.position.y = -0.3; plate.receiveShadow = true; scene.add(plate);
      const grid = new THREE.GridHelper(HALF * 2, 20, 0x6d7279, 0x777c83); grid.position.y = 0.01; scene.add(grid);

      // personnage (boîtes simples, membres articulés)
      const mat = (c) => new THREE.MeshLambertMaterial({ color: c });
      const orange = mat(0xf07825), navy = mat(0x26374e), skin = mat(0xf0bd98), yellow = mat(0xffc928), dark = mat(0x1a1d22);
      const player = new THREE.Group();
      const part = (g, m, x, y, z, parent) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; (parent || player).add(o); return o; };
      const limb = (w, h, d, m, x, y, z) => { const piv = new THREE.Group(); piv.position.set(x, y, z); player.add(piv); part(new THREE.BoxGeometry(w, h, d), m, 0, -h / 2, 0, piv); return piv; };
      const legL = limb(0.24, 0.62, 0.26, navy, -0.15, 0.68, 0), legR = limb(0.24, 0.62, 0.26, navy, 0.15, 0.68, 0);
      part(new THREE.BoxGeometry(0.62, 0.66, 0.36), orange, 0, 1.0, 0);
      part(new THREE.BoxGeometry(0.64, 0.12, 0.38), yellow, 0, 0.86, 0);
      const armL = limb(0.2, 0.6, 0.22, orange, -0.42, 1.3, 0), armR = limb(0.2, 0.6, 0.22, orange, 0.42, 1.3, 0);
      part(new THREE.BoxGeometry(0.44, 0.44, 0.44), skin, 0, 1.58, 0);
      part(new THREE.BoxGeometry(0.5, 0.16, 0.5), yellow, 0, 1.84, 0);
      part(new THREE.BoxGeometry(0.08, 0.08, 0.04), dark, -0.1, 1.6, 0.23); part(new THREE.BoxGeometry(0.08, 0.08, 0.04), dark, 0.1, 1.6, 0.23);
      scene.add(player);
      const P = { x: 0, z: 0, ry: 0, vx: 0, vz: 0, ph: 0 };

      // ---------- commandes ----------
      let yaw = 0, pitch = 0.5; const DIST = 8.5;
      const keys = {}, joy = { x: 0, y: 0 };
      const on = (t, ev, fn, o) => { t.addEventListener(ev, fn, o); offList.push(() => t.removeEventListener(ev, fn, o)); };
      const typing = e => /^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || "");
      on(window, "keydown", e => { if (typing(e)) return; if (/^(Arrow(Up|Down|Left|Right)|Key[WASD])$/.test(e.code)) { keys[e.code] = true; e.preventDefault(); } });
      on(window, "keyup", e => { keys[e.code] = false; });
      on(window, "blur", () => { for (const k in keys) keys[k] = false; });

      let lookId = -1, lx = 0, ly = 0;
      on(canvas, "contextmenu", e => e.preventDefault());
      on(canvas, "pointerdown", e => { e.preventDefault(); try { canvas.setPointerCapture(e.pointerId); } catch { } if (lookId < 0) { lookId = e.pointerId; lx = e.clientX; ly = e.clientY; } });
      on(canvas, "pointermove", e => { if (e.pointerId !== lookId) return; yaw -= (e.clientX - lx) * 0.006; pitch = Math.max(0.15, Math.min(1.25, pitch + (e.clientY - ly) * 0.004)); lx = e.clientX; ly = e.clientY; });
      const lookEnd = e => { if (e.pointerId === lookId) lookId = -1; };
      on(canvas, "pointerup", lookEnd); on(canvas, "pointercancel", lookEnd);
      on(canvas, "wheel", e => e.preventDefault(), { passive: false });

      const joyEl = ui.querySelector("#s2joy"), knob = ui.querySelector("#s2knob");
      if (window.matchMedia && matchMedia("(pointer:coarse)").matches) joyEl.style.display = "block";
      let joyId = -1;
      const joyMove = e => {
        const r = joyEl.getBoundingClientRect(), R = r.width / 2; let dx = e.clientX - (r.left + R), dy = e.clientY - (r.top + R); const l = Math.hypot(dx, dy);
        if (l > R) { dx = dx / l * R; dy = dy / l * R; }
        joy.x = dx / R; joy.y = -dy / R; knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
      };
      const joyEnd = e => { if (e.pointerId !== joyId) return; joyId = -1; joy.x = joy.y = 0; knob.style.transform = "translate(-50%,-50%)"; };
      on(joyEl, "pointerdown", e => { e.preventDefault(); joyId = e.pointerId; try { joyEl.setPointerCapture(e.pointerId); } catch { } joyMove(e); });
      on(joyEl, "pointermove", e => { if (e.pointerId === joyId) joyMove(e); });
      on(joyEl, "pointerup", joyEnd); on(joyEl, "pointercancel", joyEnd);

      // ---------- boucle ----------
      let last = performance.now(), W = 0, H = 0;
      const SPEED = 6.5, ang = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
      function frame(now) {
        if (stop) return;
        raf = requestAnimationFrame(frame);
        if (window.MoDaPerfFrame && !window.MoDaPerfFrame("sta2", now)) return;
        const dt = Math.min(0.1, (now - last) / 1000); last = now;
        const w = canvas.clientWidth, h = canvas.clientHeight;
        if (w && h && (w !== W || h !== H)) { W = w; H = h; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }

        let jx = joy.x + ((keys.KeyD || keys.ArrowRight) ? 1 : 0) - ((keys.KeyA || keys.ArrowLeft) ? 1 : 0);
        let jy = joy.y + ((keys.KeyW || keys.ArrowUp) ? 1 : 0) - ((keys.KeyS || keys.ArrowDown) ? 1 : 0);
        const m = Math.hypot(jx, jy); if (m > 1) { jx /= m; jy /= m; }
        if (m < 0.12) { jx = jy = 0; }
        const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
        const tx = (fx * jy + rx * jx) * SPEED, tz = (fz * jy + rz * jx) * SPEED, k = Math.min(1, dt * 12);
        P.vx += (tx - P.vx) * k; P.vz += (tz - P.vz) * k;
        P.x = Math.max(-HALF + 0.4, Math.min(HALF - 0.4, P.x + P.vx * dt));
        P.z = Math.max(-HALF + 0.4, Math.min(HALF - 0.4, P.z + P.vz * dt));
        const sp = Math.hypot(P.vx, P.vz);
        if (sp > 0.3) P.ry += ang(P.ry, Math.atan2(P.vx, P.vz)) * Math.min(1, dt * 12);
        P.ph += sp * dt * 1.6;
        const sw = Math.sin(P.ph) * Math.min(1, sp / SPEED) * 0.9;
        legL.rotation.x = sw; legR.rotation.x = -sw; armL.rotation.x = -sw; armR.rotation.x = sw;
        player.position.set(P.x, Math.abs(Math.sin(P.ph)) * 0.06 * Math.min(1, sp / SPEED), P.z); player.rotation.y = P.ry;

        const cp = Math.cos(pitch);
        const gx = P.x + Math.sin(yaw) * cp * DIST, gy = 1.4 + Math.sin(pitch) * DIST, gz = P.z + Math.cos(yaw) * cp * DIST;
        const ck = Math.min(1, dt * 10);
        cam.position.x += (gx - cam.position.x) * ck; cam.position.y += (gy - cam.position.y) * ck; cam.position.z += (gz - cam.position.z) * ck;
        cam.lookAt(P.x, 1.2, P.z);
        sun.position.set(P.x - 14, 26, P.z + 12); sun.target.position.set(P.x, 0, P.z);
        renderer.render(scene, cam);
      }
      cam.position.set(0, 1.4 + Math.sin(pitch) * DIST, Math.cos(pitch) * DIST);
      raf = requestAnimationFrame(frame);
    }
    return () => { if (cleanup) { cleanup(); cleanup = null; } };
  }

  return { enter, save: () => Promise.resolve() };
}
