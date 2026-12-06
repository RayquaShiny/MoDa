/* MoDa : STA II (en préparation).
   - Serveurs persistants STAII1, STAII2… (24 joueurs max chacun), comme STA I : on arrive directement dans le serveur, l'hôte = le plus ancien joueur (voir joinSta2 dans app.js).
   - Tout le monde : compte à rebours jusqu'au début des vacances de Noël (samedi 19 décembre 2026, après les cours).
   - Owners : le vrai jeu (ville en 3D, vue à la troisième personne, mode histoire : chapitre 1 « Livraison urgente »).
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
.s2q{position:absolute;left:10px;top:44px;max-width:min(62%,340px);padding:7px 12px;border-radius:12px;background:#10192de0;border:1px solid #ffffff44;display:flex;flex-direction:column;gap:1px;font-size:clamp(11px,2vw,14px);text-shadow:0 1px 3px #000a;pointer-events:none}
.s2q b{font-size:clamp(12px,2.2vw,16px);color:#ffd978}
.s2q em{font-style:normal;opacity:.8}
.s2q em:empty{display:none}
.s2arr{position:absolute;left:50%;top:10px;width:46px;height:46px;margin-left:-23px;border-radius:50%;background:#10192db8;border:1px solid #ffffff44;display:flex;align-items:center;justify-content:center;pointer-events:none}
.s2arr i{display:block;width:0;height:0;border-left:9px solid transparent;border-right:9px solid transparent;border-bottom:20px solid #ffd24a;filter:drop-shadow(0 0 4px #ffb700aa)}
.s2mon{position:absolute;right:10px;top:42px;padding:3px 10px;border-radius:10px;background:#10192de0;border:1px solid #ffffff44;font-weight:800;font-size:clamp(11px,2vw,14px);pointer-events:none}
.s2rst{position:absolute;right:10px;top:74px;width:30px;height:30px;padding:0;border-radius:50%;background:#10192db0;border:1px solid #ffffff44;color:#fff;font-size:16px;line-height:1;cursor:pointer;pointer-events:auto}
.s2spd{position:absolute;right:48px;top:76px;padding:3px 10px;border-radius:10px;background:#10192de0;border:1px solid #ffffff44;font-weight:800;font-size:clamp(11px,2vw,14px);font-variant-numeric:tabular-nums;display:none;pointer-events:none}
.s2act{position:absolute;right:16px;bottom:34px;display:none;padding:12px 20px;border-radius:999px;border:0;background:#ffd24a;color:#1b1b1b;font-weight:800;font-size:clamp(13px,2.4vw,17px);box-shadow:0 6px 20px #0006;pointer-events:auto;cursor:pointer}
.s2dlg{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);width:min(94%,660px);padding:12px 18px 14px;border-radius:16px;background:#0a1424ee;border:1px solid #ffffff55;display:none;pointer-events:auto;cursor:pointer;box-shadow:0 10px 30px #0008}
.s2dlg b{display:block;color:#ffd978;font-size:clamp(12px,2.2vw,16px);margin-bottom:2px}
.s2dlg p{margin:0;font-size:clamp(13px,2.4vw,18px);line-height:1.35}
.s2dlg p.nar{font-style:italic;opacity:.92}
.s2dlg small{position:absolute;right:12px;bottom:6px;opacity:.7}
#s2ui.dlgOn .s2tip,#s2ui.dlgOn #s2joy,#s2ui.dlgOn .s2act,#s2ui.dlgOn .s2arr{display:none!important}
.s2ban{position:absolute;left:0;right:0;top:26%;text-align:center;opacity:0;pointer-events:none;display:flex;flex-direction:column;gap:4px;text-shadow:0 3px 12px #000c}
.s2ban b{font-size:clamp(14px,3vw,24px);letter-spacing:.2em;color:#ffd978}
.s2ban span{font-size:clamp(24px,6vw,52px);font-weight:800}
.s2ban.on{animation:s2ban 3.6s ease forwards}
@keyframes s2ban{0%{opacity:0;transform:translateY(10px)}12%,78%{opacity:1;transform:none}100%{opacity:0}}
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
    const on = (t, ev, fn, o) => { t.addEventListener(ev, fn, o); offList.push(() => t.removeEventListener(ev, fn, o)); };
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
      ? "STA II · histoire (aperçu owner) : ZQSD / flèches pour te déplacer · glisse (ou clic maintenu) pour tourner la caméra · E pour parler / interagir / conduire"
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
      ui.innerHTML = '<div class="s2tag">🛠️ STA II · histoire (aperçu owner)</div>' +
        '<div class="s2q"><b id="s2qt"></b><span id="s2qo"></span><em id="s2qd"></em></div>' +
        '<div class="s2arr" id="s2arr"><i></i></div><div class="s2mon" id="s2mon">💵 0 $</div>' +
        '<button class="s2rst" id="s2rst" title="Recommencer l\'histoire">↺</button>' +
        '<div class="s2ban" id="s2ban"><b></b><span></span></div>' +
        '<div class="s2tip">ZQSD / flèches : bouger · glisse : caméra · E : interagir</div>' +
        '<div class="s2dlg" id="s2dlg"><b></b><p></p><small></small></div>' +
        '<div class="s2spd" id="s2spd"></div><button class="s2act" id="s2act"></button><div id="s2joy"><div id="s2knob"></div></div>';
      const q = id => ui.querySelector("#" + id);
      const coarse = !!(window.matchMedia && matchMedia("(pointer:coarse)").matches);

      const small = Math.min(window.innerWidth, window.innerHeight) < 600;
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: !small, powerPreference: "high-performance" });
      rendererRef = renderer;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2));
      renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
      const scene = new THREE.Scene();
      const SKY = 0x9fc4e8;
      scene.background = new THREE.Color(SKY);
      scene.fog = new THREE.Fog(SKY, 45, 150);
      const cam = new THREE.PerspectiveCamera(62, 800 / 560, 0.1, 260);

      scene.add(new THREE.HemisphereLight(0xe6f1ff, 0x6b7280, 0.95));
      const sun = new THREE.DirectionalLight(0xffffff, 0.85); sun.position.set(-14, 26, 12); sun.castShadow = true;
      sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
      Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 5, far: 90 });
      sun.shadow.camera.updateProjectionMatrix(); sun.shadow.bias = -0.0008;
      scene.add(sun, sun.target);

      const mat = (c) => new THREE.MeshLambertMaterial({ color: c });
      let seed = 20261219;
      const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;

      // ================= la ville : 4 × 4 blocs, rues de 8 m, immeubles solides =================
      const PITCH = 28, BLK = 20, NB = 4, HALF = NB * PITCH / 2, TILE = 8;
      const cc = i => (i - (NB - 1) / 2) * PITCH;
      const boxes = [];   // collisions : { x0, x1, z0, z1, h }
      const mkTexEarly = (draw) => {
        const c = document.createElement("canvas"); c.width = c.height = 256; draw(c.getContext("2d"));
        const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
      };
      const mkTex = mkTexEarly;
      // ---- l'île : asphalte au centre, plage de sable autour, falaise de roche, mer tout autour ----
      const ISL = HALF + 9;   // demi-côté jouable (la plage)
      const rrect = (h, r) => { const s = new THREE.Shape(); s.moveTo(-h + r, -h); s.lineTo(h - r, -h); s.quadraticCurveTo(h, -h, h, -h + r); s.lineTo(h, h - r); s.quadraticCurveTo(h, h, h - r, h); s.lineTo(-h + r, h); s.quadraticCurveTo(-h, h, -h, h - r); s.lineTo(-h, -h + r); s.quadraticCurveTo(-h, -h, -h + r, -h); return s; };
      const slabOf = (h, r, depth, top, topMat, sideMat2) => {
        const g = new THREE.ExtrudeGeometry(rrect(h, r), { depth, bevelEnabled: false, curveSegments: 10 });
        const m = new THREE.Mesh(g, [topMat, sideMat2]); m.rotation.x = -Math.PI / 2; m.position.y = top - depth; m.receiveShadow = true; scene.add(m); return m;
      };
      // fond marin (sable sombre) + sable + asphalte
      slabOf(ISL + 7, 26, 3, -0.5, mat(0xc9b78a), mat(0x6f6a62));
      slabOf(ISL + 4, 22, 3, -0.06, mat(0xe3d3a1), mat(0xb7a574));
      slabOf(HALF + 3, 12, 3, 0, mat(0x3b3f45), mat(0x2a2d32));
      // la mer : grand plan bleu, texture de vagues qui défile doucement
      const waterTex = mkTexEarly(g => {
        g.fillStyle = "#2a78b8"; g.fillRect(0, 0, 256, 256);
        for (let n = 0; n < 70; n++) { g.strokeStyle = n % 3 ? "#4b9ad4" : "#7bb8e6"; g.globalAlpha = 0.35; g.lineWidth = 2; const x = Math.random() * 256, y = Math.random() * 256; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 14, y - 6, x + 28, y); g.stroke(); }
        g.globalAlpha = 1;
      });
      waterTex.repeat.set(70, 70);
      const water = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshLambertMaterial({ map: waterTex, color: 0xcfe6ff }));
      water.rotation.x = -Math.PI / 2; water.position.y = -0.55; water.receiveShadow = true; scene.add(water);
      // écume autour de la plage
      const foam = new THREE.Mesh(new THREE.ShapeGeometry(rrect(ISL + 8.6, 27)), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.28, depthWrite: false }));
      foam.rotation.x = -Math.PI / 2; foam.position.y = -0.5; scene.add(foam);
      // limite de déplacement : rectangle arrondi (on reste sur l'île)
      const clampIsland = (o, mg) => {
        o = o || P; const R = 22, L = ISL - (mg || 0.6);
        o.x = Math.max(-L, Math.min(L, o.x)); o.z = Math.max(-L, Math.min(L, o.z));
        const cx = Math.max(-(L - R), Math.min(L - R, o.x)), cz = Math.max(-(L - R), Math.min(L - R, o.z));
        const dx = o.x - cx, dz = o.z - cz, d = Math.hypot(dx, dz);
        if (d > R) { o.x = cx + dx / d * R; o.z = cz + dz / d * R; }
      };
      // palmiers et rochers sur la plage
      { const palm = (x, z) => {
          const g = new THREE.Group(); g.position.set(x, 0, z);
          const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 4.6, 7), mat(0x8a6a43)); tr.position.y = 2.3; tr.rotation.z = (rnd() - 0.5) * 0.25; tr.castShadow = true; g.add(tr);
          for (let n = 0; n < 7; n++) { const lf = new THREE.Mesh(new THREE.ConeGeometry(0.55, 3.2, 4), mat(n % 2 ? 0x2f8f3c : 0x3fa84a)); const a = n / 7 * Math.PI * 2; lf.position.set(Math.cos(a) * 1.3, 4.6, Math.sin(a) * 1.3); lf.rotation.set(Math.sin(a) * 1.25, 0, -Math.cos(a) * 1.25); lf.castShadow = true; g.add(lf); }
          scene.add(g); boxes.push({ x0: x - 0.4, x1: x + 0.4, z0: z - 0.4, z1: z + 0.4, h: 5 });
        };
        const rock = (x, z, s) => { const r = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), mat(0x7b7d82)); r.position.set(x, s * 0.45, z); r.rotation.set(rnd() * 3, rnd() * 3, 0); r.scale.y = 0.7; r.castShadow = true; scene.add(r); boxes.push({ x0: x - s * 0.8, x1: x + s * 0.8, z0: z - s * 0.8, z1: z + s * 0.8, h: s * 1.2 }); };
        for (let n = 0; n < 26; n++) {   // le long des 4 côtés de la plage
          const side = n % 4, t = (rnd() - 0.5) * (HALF * 2 - 8), off = HALF + 4.2 + rnd() * 3;
          const x = side < 2 ? t : (side === 2 ? off : -off), z = side < 2 ? (side === 0 ? off : -off) : t;
          if (n % 3 === 0) rock(x, z, 0.7 + rnd() * 0.9); else palm(x, z);
        }
      }

      const baseTex = {}, sideMats = {};
      const sideMat = (col, w, h) => {   // une tuile = 8 × 8 m = 2 × 2 fenêtres ; répétée selon la taille de la façade
        const k = col + "|" + w + "|" + h; if (sideMats[k]) return sideMats[k];
        if (!baseTex[col]) baseTex[col] = mkTex(g => {
          g.fillStyle = col; g.fillRect(0, 0, 256, 256);
          for (let cy = 0; cy < 2; cy++) for (let cx = 0; cx < 2; cx++) {
            const x = cx * 128 + 22, y = cy * 128 + 26, lit = rnd() < 0.35;
            g.fillStyle = "#1c2230"; g.fillRect(x - 4, y - 4, 88, 80);
            g.fillStyle = lit ? "#ffe6a0" : "#35516f"; g.fillRect(x, y, 80, 72);
            g.fillStyle = "#ffffff26"; g.fillRect(x, y, 80, 14);
            g.fillStyle = "#00000030"; g.fillRect(0, cy * 128 + 120, 256, 8);
          }
        });
        const t = baseTex[col].clone(); t.needsUpdate = true; t.repeat.set(w / TILE, h / TILE);
        return (sideMats[k] = new THREE.MeshLambertMaterial({ map: t }));
      };
      const roofMat = mat(0x6d7178), slabMat = mat(0x9a9da3), parkMat = mat(0x4f8f4b);
      const building = (x, z, w, d, h, side) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, roofMat, roofMat, side, side]);
        m.position.set(x, h / 2 + 0.15, z); m.castShadow = m.receiveShadow = true; scene.add(m);
        boxes.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, h: h + 0.15 });
        if (rnd() < 0.7) {   // petit local technique sur le toit
          const r = new THREE.Mesh(new THREE.BoxGeometry(3, 1.4, 3), mat(0x888d94));
          r.position.set(x + (rnd() - 0.5) * (w - 5), h + 0.85, z + (rnd() - 0.5) * (d - 5)); r.castShadow = true; scene.add(r);
        }
        return m;
      };
      const PAL = ["#c9b99a", "#a9b4c2", "#c98f7a", "#8fa98f", "#b7a2c4", "#d6c27a"];
      const hsh = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return (h ^ (h >>> 16)) >>> 0; };
      const trunkMat = mat(0x6b4a2b), leafA = mat(0x3f8a3f), leafB = mat(0x4aa04a);
      const WH = { i: 3, j: 0 }, TW = { i: 0, j: 3 };
      for (let i = 0; i < NB; i++) for (let j = 0; j < NB; j++) {
        const x = cc(i), z = cc(j), park = (i === 1 && j === 1) || (i === 3 && j === 2);
        const slab = new THREE.Mesh(new THREE.BoxGeometry(BLK, 0.3, BLK), park ? parkMat : slabMat);
        slab.receiveShadow = true; scene.add(slab);
        slab.position.set(x, 0, z);
        if (park) {
          for (let n = 0; n < 11; n++) {
            const tx = x + (rnd() - 0.5) * 15, tz = z + (rnd() - 0.5) * 15;
            const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.32, 2.2, 6), trunkMat); tr.position.set(tx, 1.25, tz); tr.castShadow = true; scene.add(tr);
            const lf = new THREE.Mesh(new THREE.ConeGeometry(1.5, 3.6, 7), n % 2 ? leafA : leafB); lf.position.set(tx, 3.9, tz); lf.castShadow = true; scene.add(lf);
            boxes.push({ x0: tx - 0.35, x1: tx + 0.35, z0: tz - 0.35, z1: tz + 0.35, h: 3 });
          }
        } else if (i === WH.i && j === WH.j) {   // l'entrepôt (colis)
          const t = mkTex(g => { g.fillStyle = "#c77f2a"; g.fillRect(0, 0, 256, 256); for (let a = 0; a < 256; a += 16) { g.fillStyle = (a / 16) % 2 ? "#b3701f" : "#d89040"; g.fillRect(a, 0, 16, 256); } g.fillStyle = "#00000040"; g.fillRect(0, 0, 256, 6); });
          t.repeat.set(16 / TILE, 1);
          building(x, z, 16, 16, 8, new THREE.MeshLambertMaterial({ map: t }));
        } else if (i === TW.i && j === TW.j) {   // la Tour Mercier (livraison)
          building(x, z, 16, 16, 40, sideMat("#8fa6bf", 16, 40));
          const an = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 7, 5), mat(0xcc3333)); an.position.set(x, 44, z); scene.add(an);
        } else {
          const hh = TILE * (1 + hsh(i, j) % 4);   // 8, 16, 24 ou 32 m
          building(x, z, 16, 16, hh, sideMat(PAL[hsh(j, i + 7) % PAL.length], 16, hh));
        }
      }
      // marquage au sol : pointillés jaunes au milieu des rues (un seul InstancedMesh)
      const roadsC = [-PITCH, 0, PITCH], dashes = [];
      for (const r of roadsC) for (let t = -HALF + 2; t < HALF - 1; t += 4) { if (roadsC.some(o => Math.abs(t - o) < 6)) continue; dashes.push([r, t, 0], [t, r, 1]); }
      const dgeo = new THREE.PlaneGeometry(0.35, 2); dgeo.rotateX(-Math.PI / 2);
      const dm = new THREE.InstancedMesh(dgeo, new THREE.MeshBasicMaterial({ color: 0xe9d36a }), dashes.length);
      const dummy = new THREE.Object3D();
      dashes.forEach((d, n) => { dummy.position.set(d[0], 0.03, d[1]); dummy.rotation.set(0, d[2] ? Math.PI / 2 : 0, 0); dummy.updateMatrix(); dm.setMatrixAt(n, dummy.matrix); });
      dm.instanceMatrix.needsUpdate = true; dm.frustumCulled = false; scene.add(dm);

      // panneaux (sprites dessinés en canvas) + portes des deux bâtiments de la quête
      const label = (text, col, sw) => {
        const c = document.createElement("canvas"); c.width = 512; c.height = 128; const g = c.getContext("2d");
        g.font = "800 56px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
        const tw = Math.min(496, g.measureText(text).width + 56);
        g.fillStyle = "#0c1424d8"; g.fillRect(256 - tw / 2, 14, tw, 100); g.strokeStyle = col; g.lineWidth = 4; g.strokeRect(256 - tw / 2, 14, tw, 100);
        g.fillStyle = col; g.fillText(text, 256, 66);
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
        sp.scale.set(sw, sw / 4, 1); return sp;
      };
      const prop = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; scene.add(o); return o; };
      const glow = c => new THREE.MeshLambertMaterial({ color: c, emissive: 0x332a10 });
      { const x = cc(WH.i), z = cc(WH.j) + 8.1;
        prop(new THREE.BoxGeometry(6, 5, 0.3), mat(0x23262c), x, 2.65, z); prop(new THREE.BoxGeometry(6.8, 0.4, 0.4), glow(0xffc928), x, 5.3, z);
        const s = label("ENTREPÔT", "#ffc928", 8); s.position.set(x, 6.9, z + 0.4); scene.add(s); }
      { const x = cc(TW.i) + 8.1, z = cc(TW.j);
        prop(new THREE.BoxGeometry(0.3, 5, 4.4), new THREE.MeshLambertMaterial({ color: 0x20344d, emissive: 0x16324f }), x, 2.65, z); prop(new THREE.BoxGeometry(0.4, 0.4, 5.2), glow(0xffc928), x, 5.3, z);
        const s = label("TOUR MERCIER", "#9ad0ff", 9); s.position.set(x + 0.4, 7, z); scene.add(s); }

      // ================= personnages (boîtes simples, membres articulés) =================
      const smat = (c, r) => new THREE.MeshStandardMaterial({ color: c, roughness: r === undefined ? 0.8 : r, metalness: 0 });
      // opt : { shirt, pants, skin, hair, shoes, cap (couleur ou null), hairStyle: "short"|"long"|"bald", beard, shades, belt }
      const makeChar = (o) => {
        const g = new THREE.Group(), root = new THREE.Group(); g.add(root); root.scale.setScalar(0.92);
        const sM = smat(o.shirt), pM = smat(o.pants), kM = smat(o.skin, 0.6), hrM = smat(o.hair, 0.9), shM = smat(o.shoes || 0x1d1f24, 0.5), dk = smat(0x14161a, 0.4);
        const add = (geo, m, x, y, z, parent) => { const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); mesh.castShadow = true; (parent || root).add(mesh); return mesh; };
        const cyl = (rt, rb, h, seg) => new THREE.CylinderGeometry(rt, rb, h, seg || 12);
        const sph = (r, ws, hs, a, b) => new THREE.SphereGeometry(r, ws || 14, hs || 10, 0, Math.PI * 2, a || 0, b || Math.PI);
        // jambes : cuisse/mollet en un cylindre fuselé + chaussure ; pivot à la hanche
        const leg = (x) => { const p = new THREE.Group(); p.position.set(x, 0.9, 0); root.add(p);
          add(cyl(0.125, 0.1, 0.78), pM, 0, -0.42, 0, p); add(sph(0.125), pM, 0, -0.03, 0, p);
          const sh = add(new THREE.BoxGeometry(0.2, 0.12, 0.34), shM, 0, -0.84, 0.05, p); sh.geometry.translate(0, 0, 0.0);
          add(new THREE.BoxGeometry(0.2, 0.05, 0.36), smat(0xeeeeee, 0.9), 0, -0.9, 0.05, p); return p; };
        const legL = leg(-0.15), legR = leg(0.15);
        // buste : cylindre aplati (large d'épaules, plus étroit à la taille) + ceinture
        const torso = add(cyl(0.36, 0.28, 0.74, 16), sM, 0, 1.27, 0); torso.scale.z = 0.62;
        add(sph(0.36, 16, 8, 0, Math.PI / 2), sM, 0, 1.64, 0).scale.set(1, 0.35, 0.62);   // épaules arrondies
        const belt = add(cyl(0.29, 0.29, 0.07, 16), o.belt ? smat(o.belt, 0.5) : dk, 0, 0.93, 0); belt.scale.z = 0.62;
        add(cyl(0.07, 0.09, 0.14, 8), kM, 0, 1.72, 0);   // cou
        // bras : pivot à l'épaule, manche + avant-bras + main
        const arm = (x) => { const p = new THREE.Group(); p.position.set(x, 1.6, 0); root.add(p);
          add(sph(0.12), sM, 0, 0, 0, p); add(cyl(0.1, 0.085, 0.4), sM, 0, -0.22, 0, p);
          add(cyl(0.075, 0.065, 0.34), kM, 0, -0.56, 0, p); add(sph(0.08), kM, 0, -0.76, 0, p); return p; };
        const armL = arm(-0.45), armR = arm(0.45);
        // tête
        const head = new THREE.Group(); head.position.set(0, 1.97, 0); root.add(head);
        const skull = add(sph(0.25, 18, 14), kM, 0, 0, 0, head); skull.scale.set(0.95, 1.08, 1);
        add(sph(0.045, 8, 6), kM, 0, -0.02, 0.255, head).scale.set(1, 1, 1.1);                                   // nez
        for (const sx of [-1, 1]) { add(sph(0.045, 10, 8), smat(0xffffff, 0.3), sx * 0.09, 0.04, 0.215, head).scale.z = 0.5;
          add(sph(0.024, 8, 6), dk, sx * 0.09, 0.04, 0.238, head); add(new THREE.BoxGeometry(0.1, 0.018, 0.02), hrM, sx * 0.09, 0.11, 0.225, head); }   // yeux + sourcils
        add(new THREE.BoxGeometry(0.1, 0.018, 0.02), smat(0x8a3b3b, 0.6), 0, -0.1, 0.235, head);                  // bouche
        for (const sx of [-1, 1]) add(sph(0.05, 8, 6), kM, sx * 0.245, 0, 0, head);                                // oreilles
        if (o.hairStyle !== "bald") {
          const hair = add(sph(0.265, 18, 12, 0, Math.PI * 0.56), hrM, 0, 0.015, -0.01, head); hair.scale.set(0.97, 1.08, 1.03);
          if (o.hairStyle === "long") { add(cyl(0.22, 0.2, 0.34, 14), hrM, 0, -0.1, -0.1, head).scale.z = 0.7; }
        }
        if (o.beard) { const b = add(sph(0.2, 14, 8, Math.PI * 0.5, Math.PI * 0.42), hrM, 0, -0.04, 0.05, head); b.scale.set(1.03, 0.9, 1.02); }
        if (o.shades) { add(new THREE.BoxGeometry(0.4, 0.07, 0.05), dk, 0, 0.04, 0.225, head); }
        if (o.cap) { const cm = smat(o.cap, 0.7);
          const dome = add(sph(0.275, 18, 10, 0, Math.PI * 0.5), cm, 0, 0.06, -0.01, head); dome.scale.set(0.97, 0.95, 1.03);
          const brim = add(new THREE.CylinderGeometry(0.22, 0.22, 0.025, 16, 1, false, -Math.PI / 2, Math.PI), cm, 0, 0.065, 0.1, head); brim.scale.set(1.25, 1, 1.15); }
        scene.add(g);
        return { g, legL, legR, armL, armR, head, torso, part: (geo, m, x, y, z) => add(geo, m, x, y, z) };
      };
      const pl = makeChar({ shirt: 0xf07825, pants: 0x26374e, skin: 0xf0bd98, hair: 0x3a2a1c, cap: 0xffc928, hairStyle: "short", belt: 0x1a1d22 }), player = pl.g;
      const pack = pl.part(new THREE.BoxGeometry(0.5, 0.4, 0.5), smat(0xb98a4e), 0, 1.25, 0.5); pack.visible = false;   // le colis porté
      const MARCO = { x: 5, z: 5 };
      const mc = makeChar({ shirt: 0x2e7d6b, pants: 0x3a3a46, skin: 0xc68642, hair: 0x1c1512, hairStyle: "short", beard: true, shades: true, belt: 0x6b4a2b, shoes: 0x3a2a1c }); mc.g.position.set(MARCO.x, 0.15, MARCO.z);
      const ml = label("MARCO", "#ffffff", 2.6); ml.position.set(MARCO.x, 2.6, MARCO.z); scene.add(ml);
      const P = { x: 1, z: 1, ry: Math.PI / 4, vx: 0, vz: 0, ph: 0 };

      // marqueur d'objectif : faisceau + anneau au sol
      const mk = new THREE.Group();
      const beamM = new THREE.MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false });
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 18, 20, 1, true), beamM); beam.position.y = 9; mk.add(beam);
      const ring = new THREE.Mesh(new THREE.RingGeometry(1.2, 1.7, 32), new THREE.MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.2; mk.add(ring); scene.add(mk);

      // ================= mode histoire : chapitre 1, une seule quête =================
      const POS = { marco: { x: MARCO.x, z: MARCO.z }, wh: { x: cc(WH.i), z: cc(WH.j) + 10.4 }, tw: { x: cc(TW.i) + 10.4, z: cc(TW.j) } };
      const SKEY = "moda.sta2.story." + ((me && me.uid) || "x");
      let story = { step: 0, money: 0 };
      try { const v = JSON.parse(localStorage.getItem(SKEY) || "null"); if (v && typeof v.step === "number") story = { step: Math.max(0, Math.min(4, v.step | 0)), money: +v.money || 0 }; } catch { }
      const saveStory = () => { try { localStorage.setItem(SKEY, JSON.stringify(story)); } catch { } };
      const QO = ["Parle à Marco", "Récupère le colis à l'entrepôt", "Livre le colis à la Tour Mercier", "Retourne voir Marco", "Quête terminée ✔"];
      const setT = (el, t) => { if (el.textContent !== t) el.textContent = t; };
      const hud = () => {
        setT(q("s2qt"), "📦 Livraison urgente"); setT(q("s2qo"), QO[story.step]);
        setT(q("s2qd"), story.step === 4 ? "La suite arrive bientôt…" : "");
        setT(q("s2mon"), "💵 " + story.money + " $"); pack.visible = story.step === 2;
      };
      const ban = q("s2ban");
      const banner = (a, b) => { ban.firstChild.textContent = a; ban.lastChild.textContent = b; ban.classList.remove("on"); void ban.offsetWidth; ban.classList.add("on"); };
      let dlg = null; const dEl = q("s2dlg"), dN = dEl.querySelector("b"), dP = dEl.querySelector("p"), dS = dEl.querySelector("small");
      const showLine = () => { const l = dlg.lines[dlg.i]; dN.style.display = l[0] ? "" : "none"; setT(dN, l[0]); setT(dP, l[1]); dP.className = l[0] ? "" : "nar"; setT(dS, dlg.i < dlg.lines.length - 1 ? "▶" : "✔"); };
      const say = (lines, done) => { dlg = { lines, i: 0, done }; showLine(); dEl.style.display = "block"; ui.classList.add("dlgOn"); };
      const next = () => {
        if (!dlg) return;
        if (++dlg.i < dlg.lines.length) return showLine();
        const d = dlg.done; dlg = null; dEl.style.display = "none"; ui.classList.remove("dlgOn"); if (d) d();
      };
      const go = s => { story.step = s; saveStory(); hud(); };
      const ACT = {
        marco() {
          const s = story.step;
          if (s === 0) say([["Marco", "Eh, toi ! Tu tombes bien. J'ai un petit service à te demander."],
            ["Marco", "Un colis m'attend à l'entrepôt, tout au bout de la ville. Je ne peux pas aller le chercher moi-même : on me surveille."],
            ["Marco", "Apporte-le ensuite à la Tour Mercier. Pas de questions, pas de détour."],
            ["Marco", "Je te donne 500 $ à ton retour. Allez, file ! Suis la flèche pour trouver ton chemin."]], () => go(1));
          else if (s === 1) say([["Marco", "Le colis t'attend à l'entrepôt. Suis la flèche et ne traîne pas !"]]);
          else if (s === 2) say([["Marco", "Tu l'as ? Parfait. Maintenant, direction la Tour Mercier, vite !"]]);
          else if (s === 3) say([["Marco", "Alors, tout s'est bien passé ? Je savais que je pouvais compter sur toi."],
            ["Marco", "Voilà tes 500 $. Tu les as bien mérités."],
            ["Marco", "Garde l'oreille ouverte : j'aurai d'autres affaires pour toi très bientôt."]],
            () => { story.money += 500; go(4); banner("🏁 Chapitre 1 terminé", "+500 $"); });
          else say([["Marco", "Reviens me voir plus tard, je prépare la suite…"]]);
        },
        car() { if (nearCar >= 0) enterCar(cars[nearCar]); },
        wh() { say([["", "Tu entres dans l'entrepôt et attrapes le colis posé sur l'établi. Il est plus lourd que prévu…"], ["", "Direction la Tour Mercier !"]], () => go(2)); },
        tw() { say([["Réceptionniste", "Un colis pour la Tour Mercier ? Donnez, je préviens monsieur Mercier tout de suite."], ["", "Tu poses le colis sur le comptoir. Retourne voir Marco pour ta récompense."]], () => go(3)); }
      };
      const tgt = () => story.step === 1 ? POS.wh : story.step === 2 ? POS.tw : story.step === 4 ? null : POS.marco;
      let near = null; const actB = q("s2act");
      const doAct = () => { if (dlg) return next(); if (drv) return exitCar(); if (near) ACT[near](); };
      on(actB, "click", e => { e.preventDefault(); doAct(); });
      on(dEl, "click", () => next());
      on(q("s2rst"), "click", () => { if (window.confirm("Recommencer l'histoire depuis le début ?")) { dlg = null; dEl.style.display = "none"; ui.classList.remove("dlgOn"); story = { step: 0, money: 0 }; saveStory(); hud(); banner("CHAPITRE 1", "Livraison urgente"); } });
      hud(); if (story.step === 0) setTimeout(() => { if (!stop) banner("CHAPITRE 1", "Livraison urgente"); }, 600);

      // ---------- commandes ----------
      let yaw = Math.PI / 4 + Math.PI, pitch = 0.3, camD = 4.6; const DIST = 4.6;
      const keys = {}, joy = { x: 0, y: 0 };
      const typing = e => /^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || "");
      on(window, "keydown", e => {
        if (typing(e)) return;
        if (/^(Arrow(Up|Down|Left|Right)|Key[WASD])$/.test(e.code)) { keys[e.code] = true; e.preventDefault(); }
        else if ((e.code === "KeyE" || e.code === "Enter") && !e.repeat) { e.preventDefault(); doAct(); }
      });
      on(window, "keyup", e => { keys[e.code] = false; });
      on(window, "blur", () => { for (const k in keys) keys[k] = false; lookId = -1; joyId = -1; joy.x = joy.y = 0; });

      let lookId = -1, lx = 0, ly = 0;
      on(canvas, "contextmenu", e => e.preventDefault());
      on(canvas, "pointerdown", e => { e.preventDefault(); try { canvas.setPointerCapture(e.pointerId); } catch { } if (lookId < 0) { lookId = e.pointerId; lx = e.clientX; ly = e.clientY; } });
      on(canvas, "pointermove", e => { if (e.pointerId !== lookId) return; yaw -= (e.clientX - lx) * 0.006; pitch = Math.max(0.05, Math.min(1.1, pitch + (e.clientY - ly) * 0.004)); lx = e.clientX; ly = e.clientY; });
      const lookEnd = e => { if (e.pointerId === lookId) lookId = -1; };
      on(canvas, "pointerup", lookEnd); on(canvas, "pointercancel", lookEnd); on(canvas, "lostpointercapture", lookEnd);
      on(canvas, "wheel", e => e.preventDefault(), { passive: false });

      const joyEl = ui.querySelector("#s2joy"), knob = ui.querySelector("#s2knob");
      if (coarse) joyEl.style.display = "block";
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

      const RAD = 0.42;
      // ================= voitures conduisibles =================
      const CAR_R = 1.0, CAR_OFF = 1.15, MAXV = 24, REV = 7;
      const makeCar = (col) => {
        const g = new THREE.Group();
        const body = smat(col, 0.3); body.metalness = 0.35;
        const glass = new THREE.MeshStandardMaterial({ color: 0x1b2a3a, roughness: 0.12, metalness: 0.5 });
        const dk = smat(0x15171b, 0.6), tire = smat(0x111214, 0.95), rim = smat(0xc9ced6, 0.3);
        const hl = new THREE.MeshStandardMaterial({ color: 0xfff2c0, emissive: 0xffe9a0, emissiveIntensity: 0.9 });
        const tl = new THREE.MeshStandardMaterial({ color: 0xff3030, emissive: 0xaa0000, emissiveIntensity: 0.9 });
        const add = (geo, m, x, y, z, parent) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; (parent || g).add(o); return o; };
        const bx = (w, h, d) => new THREE.BoxGeometry(w, h, d);
        add(bx(1.9, 0.55, 4.3), body, 0, 0.62, 0);
        add(bx(1.7, 0.18, 1.3), body, 0, 0.95, 1.3);                  // capot
        add(bx(1.62, 0.5, 2.2), glass, 0, 1.17, -0.25);               // habitacle vitré
        add(bx(1.68, 0.08, 1.9), body, 0, 1.46, -0.3);                // toit
        add(bx(1.95, 0.22, 0.2), dk, 0, 0.42, 2.15); add(bx(1.95, 0.22, 0.2), dk, 0, 0.42, -2.15);   // pare-chocs
        for (const sx of [-1, 1]) { add(bx(0.42, 0.16, 0.06), hl, sx * 0.62, 0.72, 2.16); add(bx(0.42, 0.14, 0.06), tl, sx * 0.62, 0.74, -2.16); }
        const wheel = (x, z) => {
          const p = new THREE.Group(); p.position.set(x, 0.38, z); g.add(p);
          const spin = new THREE.Group(); p.add(spin);
          const t = add(new THREE.CylinderGeometry(0.38, 0.38, 0.26, 16), tire, 0, 0, 0, spin); t.rotation.z = Math.PI / 2;
          const r = add(new THREE.CylinderGeometry(0.22, 0.22, 0.28, 10), rim, 0, 0, 0, spin); r.rotation.z = Math.PI / 2;
          add(bx(0.3, 0.07, 0.34), dk, 0, 0, 0, spin);
          return { p, spin };
        };
        const w = { fl: wheel(-0.95, 1.35), fr: wheel(0.95, 1.35), rl: wheel(-0.95, -1.35), rr: wheel(0.95, -1.35) };
        scene.add(g);
        return { g, w };
      };
      const carSpecs = [[-26, -42, 0, 0xc0392b], [2, -14, Math.PI, 0x2f6fd6], [30, 14, 0, 0xeeeeee], [-2, 42, Math.PI, 0xf1c40f],
        [-42, 26, Math.PI / 2, 0x22262c], [14, 2, -Math.PI / 2, 0x2e9e5b], [-14, -30, Math.PI / 2, 0x8e44ad], [55.5, -14, 0, 0xe67e22]];
      const cars = carSpecs.map(([x, z, h, col]) => { const c = makeCar(col); const o = { x, z, h, v: 0, steer: 0, m: c }; c.g.position.set(x, 0, z); c.g.rotation.y = h; return o; });
      let drv = null, nearCar = -1;
      const syncCar = (c, dt) => {
        c.m.g.position.set(c.x, 0, c.z); c.m.g.rotation.y = c.h;
        const sa = -c.steer * 0.5; c.m.w.fl.p.rotation.y = sa; c.m.w.fr.p.rotation.y = sa;
        const sp = c.v * dt / 0.38; for (const k in c.m.w) c.m.w[k].spin.rotation.x += sp;
      };
      const clamp1 = (v, a, b) => Math.max(a, Math.min(b, v));
      const circleVsBoxes = (px, pz, r) => {
        let ox = 0, oz = 0;
        for (const b of boxes) {
          const x = px + ox, z = pz + oz, cx = clamp1(x, b.x0, b.x1), cz = clamp1(z, b.z0, b.z1), dx = x - cx, dz = z - cz, d2 = dx * dx + dz * dz;
          if (d2 >= r * r) continue;
          if (d2 > 1e-8) { const d = Math.sqrt(d2); ox += dx / d * (r - d); oz += dz / d * (r - d); }
          else { const l = x - b.x0, rr = b.x1 - x, t = z - b.z0, bt = b.z1 - z, mn = Math.min(l, rr, t, bt); if (mn === l) ox -= l + r; else if (mn === rr) ox += rr + r; else if (mn === t) oz -= t + r; else oz += bt + r; }
        }
        return [ox, oz];
      };
      const driveCar = (c, jx, jy, dt) => {
        let a = 0;
        if (jy > 0.1) a = c.v < 0 ? 30 : 15 * jy * (1 - Math.max(0, c.v) / MAXV);
        else if (jy < -0.1) a = c.v > 0.5 ? -30 : (c.v > -REV ? 9 * jy : 0);
        c.v += a * dt;
        c.v -= c.v * (Math.abs(jy) > 0.1 ? 0.12 : 1.1) * dt;
        if (Math.abs(jy) <= 0.1) c.v -= Math.sign(c.v) * Math.min(Math.abs(c.v), 3 * dt);
        c.steer += (jx - c.steer) * Math.min(1, dt * 7);
        const lim = 0.62 / (1 + Math.abs(c.v) / 9);
        c.h -= (c.v / 2.7) * Math.tan(c.steer * lim) * dt;
        c.x += Math.sin(c.h) * c.v * dt; c.z += Math.cos(c.h) * c.v * dt;
        let hit = false;
        for (let it = 0; it < 3; it++) for (const s of [CAR_OFF, -CAR_OFF]) {
          const px = c.x + Math.sin(c.h) * s, pz = c.z + Math.cos(c.h) * s;
          let [ox, oz] = circleVsBoxes(px, pz, CAR_R);
          for (const o of cars) {
            if (o === c) continue;
            for (const s2 of [CAR_OFF, -CAR_OFF]) {
              const qx = o.x + Math.sin(o.h) * s2, qz = o.z + Math.cos(o.h) * s2, dx = px + ox - qx, dz = pz + oz - qz, d = Math.hypot(dx, dz);
              if (d < CAR_R * 2 && d > 1e-6) { ox += dx / d * (CAR_R * 2 - d); oz += dz / d * (CAR_R * 2 - d); }
            }
          }
          if (ox || oz) { c.x += ox; c.z += oz; hit = true; }
        }
        const cx0 = c.x, cz0 = c.z; clampIsland(c, 3); if (Math.abs(c.x - cx0) + Math.abs(c.z - cz0) > 1e-4) hit = true;
        if (hit) c.v *= Math.max(0, 1 - dt * 6);
      };
      const enterCar = (c) => { drv = c; player.visible = false; P.vx = P.vz = 0; near = null; };
      const exitCar = () => {
        const c = drv, sx = Math.sin(c.h), sz = Math.cos(c.h), rx2 = -sz, rz2 = sx;
        const tries = [[rx2, rz2], [-rx2, -rz2], [-sx, -sz], [sx, sz]];
        let best = null;
        for (const [ux, uz] of tries) {
          const px = c.x + ux * 2.2, pz = c.z + uz * 2.2, [ox, oz] = circleVsBoxes(px, pz, RAD);
          if (Math.abs(ox) + Math.abs(oz) < 1e-6 && Math.abs(px) < ISL - 1 && Math.abs(pz) < ISL - 1) { best = [px, pz]; break; }
        }
        if (!best) best = [c.x + rx2 * 2.2, c.z + rz2 * 2.2];
        P.x = best[0]; P.z = best[1]; P.ry = c.h; P.vx = P.vz = 0; c.v = 0; c.steer = 0; drv = null; near = null; player.visible = true;
        clampIsland(); resolve(); clampIsland();
      };
      // ---------- collisions (cercle contre rectangles) ----------
      const resolve = () => {
        for (let it = 0; it < 2; it++) for (const b of boxes) {
          const cx = Math.max(b.x0, Math.min(b.x1, P.x)), cz = Math.max(b.z0, Math.min(b.z1, P.z)), dx = P.x - cx, dz = P.z - cz, d2 = dx * dx + dz * dz;
          if (d2 >= RAD * RAD) continue;
          if (d2 > 1e-8) { const d = Math.sqrt(d2); P.x += dx / d * (RAD - d); P.z += dz / d * (RAD - d); }
          else { const l = P.x - b.x0, r = b.x1 - P.x, t = P.z - b.z0, bt = b.z1 - P.z, m = Math.min(l, r, t, bt); if (m === l) P.x = b.x0 - RAD; else if (m === r) P.x = b.x1 + RAD; else if (m === t) P.z = b.z0 - RAD; else P.z = b.z1 + RAD; }
        }
        for (const c of cars) for (const s of [CAR_OFF, -CAR_OFF]) {
          const dx = P.x - (c.x + Math.sin(c.h) * s), dz = P.z - (c.z + Math.cos(c.h) * s), d = Math.hypot(dx, dz), R = CAR_R + RAD;
          if (d < R && d > 1e-6) { P.x += dx / d * (R - d); P.z += dz / d * (R - d); }
        }
      };

      // ---------- boucle ----------
      let last = performance.now(), W = 0, H = 0, tm = 0;
      const SPEED = 6.5, ang = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
      const arr = q("s2arr"), qd = q("s2qd"), spd = q("s2spd"), tip = ui.querySelector(".s2tip");
      function frame(now) {
        if (stop) return;
        raf = requestAnimationFrame(frame);
        if (window.MoDaPerfFrame && !window.MoDaPerfFrame("sta2", now)) return;
        const dt = Math.min(0.1, (now - last) / 1000); last = now; tm += dt;
        waterTex.offset.set(tm * 0.004, tm * 0.0025);
        const w = canvas.clientWidth, h = canvas.clientHeight;
        if (w && h && (w !== W || h !== H)) { W = w; H = h; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }

        let jx = joy.x + ((keys.KeyD || keys.ArrowRight) ? 1 : 0) - ((keys.KeyA || keys.ArrowLeft) ? 1 : 0);
        let jy = joy.y + ((keys.KeyW || keys.ArrowUp) ? 1 : 0) - ((keys.KeyS || keys.ArrowDown) ? 1 : 0);
        const m = Math.hypot(jx, jy); if (m > 1) { jx /= m; jy /= m; }
        if (m < 0.12 || dlg) { jx = jy = 0; }
        if (drv) {
          driveCar(drv, jx, jy, dt); syncCar(drv, dt);
          P.x = drv.x; P.z = drv.z; P.vx = P.vz = 0;
          if (lookId < 0 && drv.v > 1.5) yaw += ang(yaw, drv.h + Math.PI) * Math.min(1, dt * 2.2 * Math.min(1, drv.v / 10));   // la caméra se replace derrière
          const kmh = Math.round(Math.abs(drv.v) * 3.6) + " km/h"; setT(spd, kmh);
        }
        const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
        if (!drv) {
        const tx = (fx * jy + rx * jx) * SPEED, tz = (fz * jy + rz * jx) * SPEED, k = Math.min(1, dt * 12);
        P.vx += (tx - P.vx) * k; P.vz += (tz - P.vz) * k;
        P.x += P.vx * dt; P.z += P.vz * dt;
        clampIsland();
        resolve();
        clampIsland();
        const sp = Math.hypot(P.vx, P.vz);
        if (sp > 0.3) P.ry += ang(P.ry, Math.atan2(P.vx, P.vz)) * Math.min(1, dt * 12);
        P.ph += sp * dt * 1.6;
        const sw = Math.sin(P.ph) * Math.min(1, sp / SPEED) * 0.9;
        pl.legL.rotation.x = sw; pl.legR.rotation.x = -sw; pl.armL.rotation.x = -sw; pl.armR.rotation.x = sw;
        if (story.step === 2) { pl.armL.rotation.x = pl.armR.rotation.x = -1.1; }   // il porte le colis à deux mains
        player.position.set(P.x, 0.15 + Math.abs(Math.sin(P.ph)) * 0.06 * Math.min(1, sp / SPEED), P.z); player.rotation.y = P.ry;
        }
        for (const c of cars) if (c !== drv && c.m.g.position.x !== c.x) syncCar(c, dt);

        // Marco se tourne vers le joueur quand il est proche, et respire doucement
        const mdx = P.x - MARCO.x, mdz = P.z - MARCO.z;
        if (Math.hypot(mdx, mdz) < 10) mc.g.rotation.y += ang(mc.g.rotation.y, Math.atan2(mdx, mdz)) * Math.min(1, dt * 6);
        mc.g.position.y = 0.15 + Math.sin(tm * 2) * 0.015;

        // objectif : marqueur, flèche, distance, bouton d'interaction
        const tg = tgt();
        mk.visible = !!tg;
        if (tg) {
          mk.position.set(tg.x, 0.15, tg.z); ring.scale.setScalar(1 + 0.12 * Math.sin(tm * 4)); beamM.opacity = 0.2 + 0.07 * Math.sin(tm * 3);
          const ddx = tg.x - P.x, ddz = tg.z - P.z, rel = Math.atan2(ddx, ddz) - Math.atan2(fx, fz);
          arr.style.transform = "rotate(" + (-rel * 180 / Math.PI).toFixed(1) + "deg)"; arr.style.display = "";
          setT(qd, Math.round(Math.hypot(ddx, ddz)) + " m");
        } else arr.style.display = "none";
        let cand = null, cd = 3.4;
        if (drv) cand = "exit";
        else for (let i = 0; i < cars.length; i++) { const dd = Math.hypot(P.x - cars[i].x, P.z - cars[i].z) - 0.6; if (dd < cd) { cand = "car"; cd = dd; nearCar = i; } }
        if (drv) { spd.style.display = "block"; setT(tip, "ZQSD / flèches : conduire · E : sortir"); }
        else { spd.style.display = "none"; setT(tip, "ZQSD / flèches : bouger · glisse : caméra · E : interagir"); }
        if (!drv) { const dd = Math.hypot(P.x - MARCO.x, P.z - MARCO.z); if (dd < cd) { cand = "marco"; cd = dd; } }
        if (!drv && tg && story.step === 1) { const dd = Math.hypot(P.x - tg.x, P.z - tg.z); if (dd < cd) { cand = "wh"; cd = dd; } }
        if (!drv && tg && story.step === 2) { const dd = Math.hypot(P.x - tg.x, P.z - tg.z); if (dd < cd) { cand = "tw"; cd = dd; } }
        if (cand !== near) {
          near = cand;
          if (near) { setT(actB, (coarse ? "" : "E · ") + (near === "marco" ? "Parler" : near === "car" ? "Conduire" : near === "exit" ? "Sortir" : near === "wh" ? "Récupérer le colis" : "Livrer le colis")); actB.style.display = "block"; } else actB.style.display = "none";
        }

        // caméra à la 3e personne : par-dessus l'épaule ; l'épaule est rabattue si un mur gêne, la distance se raccourcit
        // instantanément contre un obstacle (jamais de traversée) et se rallonge en douceur
        const cp = Math.cos(pitch), dx = Math.sin(yaw) * cp, dy = Math.sin(pitch), dz = Math.cos(yaw) * cp;
        const solid = (qx, qy, qz, m) => {
          if (qy < 0.3) return true;
          for (const b of boxes) if (qy < b.h + 0.3 && qx > b.x0 - m && qx < b.x1 + m && qz > b.z0 - m && qz < b.z1 + m) return true;
          return false;
        };
        let sh = drv ? 0 : 0.55;
        while (sh > 0.05 && solid(P.x + rx * sh, 1.55, P.z + rz * sh, 0.2)) sh -= 0.1;
        if (sh < 0.05) sh = 0;
        const ox = P.x + rx * sh, oy = drv ? 2.1 : 1.6, oz = P.z + rz * sh, DD = drv ? 7.5 : DIST;
        let want = DD;
        for (let t = 0.3; t <= DD; t += 0.2) {
          if (solid(ox + dx * t, oy + dy * t, oz + dz * t, 0.3)) { want = Math.max(0.5, t - 0.35); break; }
        }
        if (want < camD) camD = want; else camD += (want - camD) * Math.min(1, dt * 3);
        cam.position.set(ox + dx * camD, Math.max(0.35, oy + dy * camD), oz + dz * camD);
        cam.lookAt(ox, drv ? 1.3 : 1.6, oz);
        player.visible = !drv && camD > 1.0;   // caméra collée au perso : on le cache pour ne pas voir l'intérieur
        sun.position.set(P.x - 14, 26, P.z + 12); sun.target.position.set(P.x, 0, P.z);
        renderer.render(scene, cam);
      }
      raf = requestAnimationFrame(frame);
    }
    return () => { if (cleanup) { cleanup(); cleanup = null; } };
  }

  return { enter, save: () => Promise.resolve() };
}
