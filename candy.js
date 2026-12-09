/* Sell Candy : jeu coop 3D À LA PREMIÈRE PERSONNE, inspiré de Sell Fries (Roblox).
   Le sucre s'accumule au fond du jardin : on le ramasse, on le transforme en bonbons à la machine,
   puis on sert les clients au comptoir. Tout le monde partage l'argent. Partie sans fin : le jour et la nuit se suivent (les anomalies ne sortent que la nuit et n'attaquent que dehors).
   Commandes : souris (clic = verrouille le pointeur, Échap = libère) ou glisser à droite sur mobile pour regarder ;
   ZQSD / WASD / flèches ou joystick (moitié gauche de l'écran) pour marcher ; U = améliorations ; B = boutique. */
const DAYMS = 150000, NIGHTMS = 90000, CYC = DAYMS + NIGHTMS, PAT = 45000, CAP = 6, PRICE = 12, LEAD = 4000;
const UPG = [["b", "Sac plus grand", 40], ["v", "Vitesse", 50], ["p", "Ramassage du sucre", 40], ["m", "Machine plus rapide", 45], ["money", "Gain d'argent", 50]], UMAX = 5;
const GUPG = [["b", "Sac plus grand", 12], ["v", "Vitesse", 15], ["p", "Ramassage du sucre", 12], ["m", "Machine plus rapide", 14], ["money", "Gain d'argent", 16], ["g", "Bonus de gemmes", 20]], GMAX = 5;
const gemI = (z) => `<svg width="${z || 14}" height="${z || 14}" viewBox="0 0 24 24" style="vertical-align:-2px;margin:0 2px"><polygon points="12,2 22,9 12,22 2,9" fill="#e11d48" stroke="#7f1021" stroke-width="1.5"/><polygon points="12,2 17,9 12,22 7,9" fill="#fb5d7c" opacity=".75"/></svg>`;
const HUBPAD = { x: 0, z: -4, r: 3.2 }, HB = { x0: -14, x1: 14, z0: -9.5, z1: 10 };
const THREE_URL = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";
const NRAMP = 12000, WALLZ = -13, DOORX = 2.6;   // un cycle = jour (2 min 30) puis nuit (1 min 30), sans fin ; le ciel change sur NRAMP ms ; mur du fond de la cuisine avec une porte ; le sucre est DEHORS
const BIG = 2.3;   // le tas de sucre est une montagne : modèle agrandi 2,3 fois
const PILE = { x: 0, z: -27, r: 11 }, MACH = { x: 0, z: -4, r: 3.2 };
const BOUND = { x0: -15, x1: 15, z0: -40, z1: 7.2 };
const CUSTZ = 12.2, HOR = 0xcfeeff;
const PMAX = 50, PREFILL = 0.8;   // le tas : 50 sucres au départ, +0,8 sucre/s qui se remet doucement
const CAUL = { x: -6.5, z: -9.5, r: 3 };   // chaudron : le sucre y cuit en sirop avant la machine
// Classes (comme Sell Fries) : tirées dans le hub contre des gemmes, gardées sur le compte : [nom, emoji, rareté, poids, couleur, bonus]
const CLS = [
  ["Apprenti", "🍭", "Commun", 40, "#cfd8e3", { p: 1 }],
  ["Sprinter", "👟", "Commun", 25, "#cfd8e3", { v: 2 }],
  ["Costaud", "💪", "Rare", 15, "#4da3ff", { b: 2 }],
  ["Chimiste", "⚗️", "Rare", 10, "#4da3ff", { m: 2 }],
  ["Marchand", "💼", "Épique", 7, "#c084fc", { money: 2, v: 1 }],
  ["Confiseur Tycoon", "👑", "Mythique", 3, "#ffb020", { money: 3, b: 1, m: 1, p: 1 }]
];
const ROLLC = 10;   // prix d'un tirage de classe (gemmes)
const rollIdx = () => { let r = Math.random() * 100, a = 0; for (let i = 0; i < CLS.length; i++) { a += CLS[i][3]; if (r < a) return i; } return 0; };
const clockTxt = (tc) => { const h = tc < DAYMS ? 6 + 14 * tc / DAYMS : 20 + 10 * (tc - DAYMS) / (CYC - DAYMS), hh = Math.floor(h) % 24, mn = Math.floor((h % 1) * 6) * 10; return ("0" + hh).slice(-2) + ":" + ("0" + mn).slice(-2); };   // horloge du jeu : jour 6 h → 20 h, nuit 20 h → 6 h
const bonusTxt = (b) => Object.keys(b).map((k) => ({ b: "sac", v: "vitesse", p: "ramassage", m: "machine", money: "gains" }[k] + " +" + b[k])).join(" · ");

let threeP = null;
function loadThree() {
  if (window.THREE) return Promise.resolve();
  return threeP || (threeP = new Promise((ok, ko) => {
    const s = document.createElement("script");
    s.src = THREE_URL; s.onload = ok; s.onerror = () => { threeP = null; ko(new Error("three")); };
    document.head.appendChild(s);
  }));
}

// Clients déterministes : mêmes arrivées et mêmes commandes pour tout le monde
const hash = (i) => { let h = Math.imul(i + 1, 2654435761) >>> 0; h ^= h >>> 13; h = Math.imul(h, 1274126177) >>> 0; h ^= h >>> 15; return (h & 1023) / 1024; };
const ARR = []; { let t = 3000; for (let i = 0; i < 2500; i++) { ARR.push(t); t += Math.max(2200, 6000 - i * 110); } }
const want = (i) => 1 + Math.floor(hash(i) * 3);

export async function startCandy(env) {   // (le jeu démarre maintenant depuis le hub 3D : on lance la manche directement)
  const c = env.getCode(), l = env.getLobby(), me = env.getMe();
  if (!l || !me || l.host !== me.uid) return;
  try { await env.remove(env.R(`games/${c}/an`)).catch(() => { }); await env.set(env.R(`games/${c}/state`), { phase: "play", t0: Date.now() + LEAD, sz: 8, m: 0, tot: 0 }); await env.update(env.R(`lobbies/${c}`), { status: "playing" }); }
  catch (e) { env.toast("Sell Candy : impossible de lancer la partie (" + (e && e.message ? e.message : e) + ")"); }
}

export function createCandyClient(env) {
  function enter(c) {
    const me = env.getMe(), gw = env.$("gw"), cv = env.$("cv");
    const touchy = !!(window.matchMedia && matchMedia("(pointer:coarse)").matches);
    let dead = false, wantPick = 0, tapT = 0, tapX = 0, tapY = 0, raf = 0, S = { phase: "hub", t0: 0, sz: 4, m: 0, tot: 0, pt: 0, c: {}, u: {}, p: {} }, subs = [], timers = [], T3 = null, yaw = 0, pitch = 0;
    let morning = {}, morningDay = 1, perkOfferDay = 1, perkOfferOptions = [];
    cv.style.visibility = "hidden";
    const root = document.createElement("div");
    root.style.cssText = "position:absolute;inset:0;background:#9bdcff;touch-action:none;overflow:hidden;user-select:none;-webkit-user-select:none";
    gw.appendChild(root);
    const FONT = "'Bricolage Grotesque',sans-serif";
    const hud = document.createElement("div");
    hud.style.cssText = `position:absolute;left:0;right:0;top:0;display:flex;gap:8px;justify-content:center;flex-wrap:wrap;padding:8px;pointer-events:none;font:800 15px ${FONT};color:#fff;text-shadow:0 2px 6px #000b`;
    root.appendChild(hud);
    const big = document.createElement("div");
    big.style.cssText = `position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;pointer-events:none;font:900 44px ${FONT};color:#fff;text-shadow:0 3px 14px #000;text-align:center;z-index:3`;
    root.appendChild(big);
    const cross = document.createElement("div");   // viseur
    cross.style.cssText = "position:absolute;left:50%;top:50%;width:10px;height:10px;margin:-5px 0 0 -5px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1.5px #0008;opacity:.85;pointer-events:none";
    root.appendChild(cross);
    const vig = document.createElement("div");   // halo rouge : danger / dégâts
    vig.style.cssText = "position:absolute;inset:0;pointer-events:none;opacity:0;z-index:2;background:radial-gradient(ellipse at center,#0000 35%,#c0001f 100%)";
    root.appendChild(vig);
    const hintEl = document.createElement("div");   // astuce sous le viseur
    hintEl.style.cssText = `position:absolute;left:0;right:0;top:57%;text-align:center;pointer-events:none;font:800 19px ${FONT};color:#fff;text-shadow:0 2px 8px #000d`;
    root.appendChild(hintEl);
    const alertEl = document.createElement("div");   // « RUN INSIDE! » : alerte rouge quand on est dehors la nuit
    alertEl.style.cssText = `position:absolute;left:0;right:0;top:22%;text-align:center;pointer-events:none;font:900 40px ${FONT};color:#ff3b3b;text-shadow:0 3px 12px #000;opacity:0;z-index:3`;
    root.appendChild(alertEl);
    const capEl = document.createElement("div");   // sac
    capEl.style.cssText = `position:absolute;left:0;right:0;bottom:10px;text-align:center;pointer-events:none;font:800 14px ${FONT};color:#fff;text-shadow:0 2px 6px #000b`;
    root.appendChild(capEl);
    const arrow = document.createElement("div");   // boussole vers l'objectif
    arrow.style.cssText = `position:absolute;left:50%;top:50px;width:54px;margin-left:-27px;text-align:center;pointer-events:none;font:800 12px ${FONT};color:#fff;text-shadow:0 2px 6px #000d;display:none`;
    arrow.innerHTML = `<div data-a style="font-size:30px;line-height:30px;transform-origin:50% 55%;color:#ffe14d">▲</div><div data-d></div>`;
    root.appendChild(arrow);
    const lockEl = document.createElement("div");
    lockEl.style.cssText = `position:absolute;left:0;right:0;bottom:44px;text-align:center;pointer-events:none;font:800 14px ${FONT};color:#fff;text-shadow:0 2px 6px #000d;display:none`;
    lockEl.textContent = "🖱️ Clique pour regarder autour · Échap pour libérer la souris";
    root.appendChild(lockEl);
    env.$("ghelp").textContent = "Vue à la première personne. Souris : clique pour regarder (Échap pour libérer) · ZQSD/WASD ou flèches : marcher · U : améliorations · B : boutique (hub). Mobile : joystick à gauche, glisse à droite pour regarder. Hub : marche sur la plateforme PLAY (chef de groupe) pour choisir Solo, Duo, Trio ou Squad. En partie : sors par la porte au fond de la cuisine et clique (ou touche, ou Espace/E) sur le gros tas de sucre dehors pour en prendre : il diminue à chaque fois, puis se remplit doucement, fais cuire le sucre au chaudron (sirop), moule-le en bonbons à la machine, puis sers les clients au comptoir. La partie n'a pas de fin : le jour et la nuit se suivent (l'horloge est en haut). La nuit, des anomalies rôdent dehors : elles n'attaquent que si tu es dehors, jamais dans la cuisine. Si l'une t'attrape tu perds ton sac, alors rentre vite et ressors au lever du jour ! Le chef de groupe peut revenir au hub avec le bouton rouge. Dans le hub, marche sur le cercle CLASSES (ou touche C) pour tirer une classe contre des gemmes (Commun → Mythique) : elle te donne des bonus à chaque manche, et tu peux garder une classe en stockage pour l'échanger ensuite. Chaque client servi (par n'importe qui) rapporte de l'argent à tout le monde, mais chacun a sa propre cagnotte pour acheter ses améliorations, qui disparaissent après la partie. Tu gagnes aussi des gemmes rouges, gardées sur ton compte : dépense-les dans la Boutique du hub pour des améliorations permanentes.";

    let perkSubKey = "";
    subs.push(env.onValue(env.R(`games/${c}/state`), (s) => { const v = s.val(); if (v) {
      S.phase = v.phase || "hub"; S.t0 = v.t0 || 0; S.sz = v.sz || 4; S.m = v.m || 0; S.tot = v.tot || 0; S.pt = v.pt || 0; S.c = v.c || {}; S.u = v.u || {};
      if (S.phase === "play" && S.t0 && perkSubKey !== String(S.t0)) {
        perkSubKey = String(S.t0);
        morning = {}; morningDay = 1; perkOfferDay = 1;
        subs.push(env.onValue(env.R(`games/${c}/morning/${S.t0}/${me.uid}`), (ps) => {
          const saved = ps.val() || {};
          morning = saved.bonus || {};
          morningDay = Number(saved.day) || 1;
          perkOfferDay = Math.max(perkOfferDay, morningDay);
        }));
      }
    } else { S.phase = "hub"; if (isHost()) env.set(env.R(`games/${c}/state`), { phase: "hub", m: 0, tot: 0 }).catch(() => { }); } gotState = true; }));
    subs.push(env.onValue(env.R(`games/${c}/p`), (s) => { S.p = s.val() || {}; }));
    subs.push(env.onValue(env.R(`games/${c}/an`), (s) => { S.an = s.val() || null; }));

    // ---------- entrées : clavier, souris (pointer lock), tactile ----------
    const keys = new Set(); let jx = 0, jz = 0, joyId = null, jo = null, lookId = null, lx = 0, ly = 0, md = false;
    const clampP = () => { pitch = Math.max(-1.35, Math.min(1.35, pitch)); };
    const kd = (e) => {
      if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return; const k = e.key.toLowerCase(); keys.add(k); if ((k === " " || k === "e") && S.phase === "play") { wantPick = 1; if (k === " ") e.preventDefault(); }
      if (k === "u" && S.phase === "play") upBtn.click(); else if (k === "b" && S.phase === "hub") shBtn.click(); else if (k === "c" && S.phase === "hub") openCl();
    };
    const ku = (e) => keys.delete(e.key.toLowerCase());
    addEventListener("keydown", kd); addEventListener("keyup", ku);
    const ring = document.createElement("div"), knob = document.createElement("div");
    ring.style.cssText = "position:absolute;width:110px;height:110px;margin:-55px 0 0 -55px;border-radius:50%;border:3px solid #fff8;display:none;pointer-events:none";
    knob.style.cssText = "position:absolute;width:50px;height:50px;margin:-25px 0 0 -25px;border-radius:50%;background:#fffb;display:none;pointer-events:none";
    root.append(ring, knob);
    const unlock = () => { if (document.pointerLockElement) try { document.exitPointerLock(); } catch { } };
    const pd = (e) => {
      if (e.target.closest && e.target.closest("button,[data-ui]")) return;
      if (e.pointerType === "mouse") { md = true; if (document.pointerLockElement && !panelOpen()) wantPick = 1; return; }
      const r = root.getBoundingClientRect(), left = e.clientX - r.left < r.width * 0.5;
      if (left && joyId === null) { joyId = e.pointerId; jo = { x: e.clientX, y: e.clientY }; ring.style.left = e.clientX - r.left + "px"; ring.style.top = e.clientY - r.top + "px"; ring.style.display = knob.style.display = "block"; knob.style.left = ring.style.left; knob.style.top = ring.style.top; }
      else if (!left && lookId === null) { lookId = e.pointerId; lx = e.clientX; ly = e.clientY; tapT = performance.now(); tapX = e.clientX; tapY = e.clientY; }
    };
    const pm = (e) => {
      if (e.pointerType === "mouse") { if (document.pointerLockElement || md) { yaw -= (e.movementX || 0) * 0.0022; pitch -= (e.movementY || 0) * 0.0022; clampP(); } return; }
      if (e.pointerId === joyId) { let dx = e.clientX - jo.x, dy = e.clientY - jo.y; const d = Math.hypot(dx, dy), m = 50; if (d > m) { dx *= m / d; dy *= m / d; } jx = dx / m; jz = dy / m; const r = root.getBoundingClientRect(); knob.style.left = jo.x + dx - r.left + "px"; knob.style.top = jo.y + dy - r.top + "px"; }
      else if (e.pointerId === lookId) { yaw -= (e.clientX - lx) * 0.006; pitch -= (e.clientY - ly) * 0.006; lx = e.clientX; ly = e.clientY; clampP(); }
    };
    const pu = (e) => {
      if (e.pointerType === "mouse") { md = false; return; }
      if (e.pointerId === joyId) { joyId = null; jx = jz = 0; ring.style.display = knob.style.display = "none"; }
      if (e.pointerId === lookId) { lookId = null; if (performance.now() - tapT < 350 && Math.hypot(e.clientX - tapX, e.clientY - tapY) < 14 && !panelOpen()) wantPick = 1; }
    };
    const clk = (e) => { if (touchy || (e.target.closest && e.target.closest("button,[data-ui]")) || panelOpen() || document.pointerLockElement) return; wantPick = 1; const d = root.querySelector("canvas"); if (d && d.requestPointerLock) try { d.requestPointerLock(); } catch { } };
    root.addEventListener("pointerdown", pd); root.addEventListener("pointermove", pm); root.addEventListener("pointerup", pu); root.addEventListener("pointercancel", pu); root.addEventListener("click", clk);

    const isHost = () => ((env.getLobby() || {}).host === me.uid);
    let gotState = false, lastUp = 0, hostSeen = false, earned = 0, money = 0, myTot = 0, seenInit = false; const bu = {}, seen = {};   // argent et améliorations de la manche : à moi seul, jamais partagés
    const my = { g: 0, u: {}, cls: 0, st: -1, pd: -1 };   // cls : classe équipée · st : classe en stockage · pd : tirage en attente de décision
    subs.push(env.onValue(env.R(`users/${me.uid}/candy`), (s) => { const v = s.val() || {}; my.g = v.g || 0; my.u = v.u || {}; my.cls = v.cls || 0; my.st = v.st == null ? -1 : v.st; my.pd = v.pd == null ? -1 : v.pd; }));
    const btnCss = `border:0;border-radius:10px;font:800 15px ${FONT};color:#fff;padding:10px;cursor:pointer;pointer-events:auto`;
    const newPan = document.createElement("div");
    newPan.setAttribute("data-ui", "1");
    newPan.style.cssText = "position:absolute;inset:0;display:none;align-items:center;justify-content:center;background:#0006;z-index:5";
    newPan.innerHTML = `<div style="background:#16204a;border:3px solid #0a1030;border-radius:16px;padding:26px 14px 14px;width:min(92%,400px);color:#fff;font:800 15px ${FONT};position:relative">
      <div style="position:absolute;left:50%;top:-16px;transform:translateX(-50%);background:#f59e42;border-radius:10px;padding:4px 22px;font-size:18px">NEW GAME</div>
      <div style="display:flex;gap:10px;margin-bottom:10px"><div style="flex:1;height:110px;border-radius:10px;border:3px solid #ffd166;background:radial-gradient(circle,#ffb347,#c8661a);display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding:6px"><div style="display:flex;gap:4px;margin-bottom:8px"><i style="width:26px;height:26px;border-radius:50%;background:#ff3d8b;box-shadow:inset 0 -4px 0 #0004"></i><i style="width:26px;height:26px;border-radius:50%;background:#fff;box-shadow:inset 0 -4px 0 #0004"></i></div>Chapter 1</div>
      <div style="flex:1;display:flex;flex-direction:column;gap:10px;justify-content:center"><button data-fo style="${btnCss};background:#2f7ff0">Friends only : non</button><div style="text-align:center;font-size:13px;opacity:.8"><span data-cnt></span></div></div></div>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px">${[["SOLO", 1], ["DUO", 2], ["TRIO", 3], ["SQUAD", 4]].map(([t, n]) => `<button data-n="${n}" style="${btnCss};background:#4cc34f;padding:10px 2px;display:flex;flex-direction:column;align-items:center;gap:6px">${Array.from({ length: n }, () => "<i style='display:inline-block;width:12px;height:12px;border-radius:50%;background:#16204a'></i>").join("")}<span>${t}</span></button>`).join("")}</div>
      <button data-lv style="${btnCss};background:#e5484d;display:block;margin:12px auto 0;padding:8px 26px">Leave</button></div>`;
    root.appendChild(newPan);
    const upBtn = document.createElement("button");
    upBtn.setAttribute("data-ui", "1");
    upBtn.textContent = "Upgrades (U)"; upBtn.style.cssText = btnCss + ";position:absolute;right:8px;top:58px;background:#4cc34f;display:none;z-index:4";
    root.appendChild(upBtn);
    const upPan = document.createElement("div");
    upPan.setAttribute("data-ui", "1");
    upPan.style.cssText = `position:absolute;right:8px;top:100px;width:min(92%,300px);max-height:calc(100% - 120px);overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;box-sizing:border-box;background:#16204aee;border:3px solid #0a1030;border-radius:14px;padding:10px;color:#fff;font:800 14px ${FONT};display:none;z-index:4`;
    root.appendChild(upPan);
    const shBtn = document.createElement("button");
    shBtn.setAttribute("data-ui", "1");
    shBtn.textContent = "Boutique (B)"; shBtn.style.cssText = btnCss + ";position:absolute;right:8px;top:58px;background:#e11d48;z-index:4";
    root.appendChild(shBtn);
    const shPan = document.createElement("div");
    shPan.setAttribute("data-ui", "1");
    shPan.style.cssText = `position:absolute;right:8px;top:100px;width:min(92%,320px);max-height:calc(100% - 120px);overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;box-sizing:border-box;background:#16204aee;border:3px solid #0a1030;border-radius:14px;padding:10px;color:#fff;font:800 14px ${FONT};display:none;z-index:4`;
    root.appendChild(shPan);
    const quitBtn = document.createElement("button");   // partie sans fin : le chef de groupe ramène tout le monde au hub, les autres quittent
    quitBtn.setAttribute("data-ui", "1");
    quitBtn.style.cssText = btnCss + ";position:absolute;left:8px;top:58px;background:#e5484d;display:none;z-index:4";
    let quitT = 0;
    const goHub = () => { if (dead) return; env.remove(env.R(`games/${c}/an`)).catch(() => { }); env.set(env.R(`games/${c}/state`), { phase: "hub", m: 0, tot: 0 }).catch(() => { }); };
    quitBtn.onclick = () => {
      if (!((env.getLobby() || {}).host === me.uid)) return env.leave();
      if (Date.now() - quitT > 3000) { quitT = Date.now(); quitBtn.textContent = "Sûr ? Clique encore"; later(() => { quitBtn.textContent = "Retour au hub"; }, 3000); }
      else { quitT = 0; goHub(); }
    };
    root.appendChild(quitBtn);
    const perkPan = document.createElement("div");
    perkPan.setAttribute("data-ui", "1");
    perkPan.style.cssText = `position:absolute;inset:0;display:none;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;background:#07101dcc;z-index:8;font:800 15px ${FONT}`;
    perkPan.innerHTML = `<div style="width:min(94%,440px);max-height:90%;overflow:auto;background:linear-gradient(145deg,#24345f,#111a36);border:3px solid #ffd166;border-radius:18px;padding:18px;color:#fff;text-align:center;box-shadow:0 12px 40px #0009">
      <div style="font-size:12px;letter-spacing:2px;color:#ffd166">NOUVEAU JOUR</div>
      <div style="font-size:28px;margin:4px 0 8px">☀️ Bonus du matin !</div>
      <div style="font-size:13px;font-weight:600;opacity:.85;margin-bottom:12px">Choisis une amélioration gratuite pour cette partie. Les bonus se cumulent chaque matin.</div>
      <div data-perk-options style="display:grid;grid-template-columns:1fr;gap:8px"></div>
    </div>`;
    root.appendChild(perkPan);
    const perkDefs = [
      { k: "b", icon: "🎒", title: "Sac renforcé", desc: "+2 places dans ton sac" },
      { k: "v", icon: "👟", title: "Pas rapides", desc: "Déplacement plus rapide" },
      { k: "p", icon: "🍬", title: "Récolte améliorée", desc: "Ramasse plus de sucre" },
      { k: "m", icon: "⚙️", title: "Machines rapides", desc: "Chaudron et machine accélérés" },
      { k: "money", icon: "💰", title: "Pourboires", desc: "Gagne plus d'argent par vente" }
    ];
    const panelOpen = () => perkPan.style.display === "flex" || newPan.style.display !== "none" || clPan.style.display === "block" || upPan.style.display === "block" || shPan.style.display === "block";
    const closePanels = () => { perkPan.style.display = "none"; clPan.style.display = "none"; newPan.style.display = "none"; upPan.style.display = "none"; shPan.style.display = "none"; };
    const openMorningBonus = (day) => {
      if (day <= perkOfferDay || perkPan.style.display === "flex") return;
      perkOfferDay = day;
      const pool = perkDefs.slice();
      perkOfferOptions = [];
      while (pool.length && perkOfferOptions.length < 3) perkOfferOptions.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
      const list = perkPan.querySelector("[data-perk-options]");
      list.replaceChildren();
      perkOfferOptions.forEach((p) => {
        const b = document.createElement("button");
        b.setAttribute("data-ui", "1");
        b.style.cssText = btnCss + ";display:flex;align-items:center;gap:12px;text-align:left;background:#334b7c;border:2px solid #7188b8;padding:12px;width:100%;";
        b.innerHTML = `<span style="font-size:28px">${p.icon}</span><span><b>${p.title}</b><br><small style="font-weight:600;opacity:.85">${p.desc}</small></span>`;
        b.onclick = () => {
          if (morningDay >= day) return;
          morning = Object.assign({}, morning, { [p.k]: (Number(morning[p.k]) || 0) + 1 });
          morningDay = day;
          perkPan.style.display = "none";
          env.set(env.R(`games/${c}/morning/${S.t0}/${me.uid}`), { day: morningDay, bonus: morning }).catch((e) => env.toast("Bonus non sauvegardé : " + (e.message || e)));
          pop(p.icon + " " + p.title + " obtenu !", "#ffe08a");
          sfx(760, 0.18, "triangle", 0.06, 1180);
        };
        list.appendChild(b);
      });
      closePanels();
      perkPan.style.display = "flex";
    };
    const renderUp = () => {
      upPan.replaceChildren(); const t = document.createElement("div"); t.textContent = "Améliorations de la manche (ton argent : " + money + " $)"; t.style.marginBottom = "8px"; upPan.appendChild(t);
      UPG.forEach(([k, name, base]) => {
        const lvl = bu[k] || 0, cost = Math.round(base * (1 + lvl * 1.2)), row = document.createElement("div"), b = document.createElement("button");
        row.style.cssText = "display:flex;justify-content:space-between;align-items:center;gap:8px;margin:5px 0";
        row.textContent = name + " " + lvl + "/" + UMAX;
        b.style.cssText = btnCss + ";background:" + (lvl >= UMAX ? "#555" : money >= cost ? "#4cc34f" : "#8a5a2b") + ";padding:6px 10px";
        b.textContent = lvl >= UMAX ? "Max" : cost + " $";
        b.onclick = () => { if (lvl >= UMAX || money < cost || S.phase !== "play") return; money -= cost; bu[k] = lvl + 1; renderUp(); sfx(660, 0.12, "triangle", 0.05, 990); };
        row.appendChild(b); upPan.appendChild(row);
      });
    };
    upBtn.onclick = () => { if (upPan.style.display === "block") upPan.style.display = "none"; else { unlock(); renderUp(); upPan.style.display = "block"; } };
    const renderShop = () => {
      shPan.replaceChildren(); const t = document.createElement("div"); t.innerHTML = "Boutique : " + gemI(16) + " " + my.g + "<div style='font-weight:600;font-size:12px;opacity:.8'>Améliorations permanentes, pour toi. Les gemmes se gagnent en vendant des bonbons.</div>"; t.style.marginBottom = "8px"; shPan.appendChild(t);
      GUPG.forEach(([k, name, base]) => {
        const lvl = my.u[k] || 0, cost = base * (1 + lvl), row = document.createElement("div"), b = document.createElement("button");
        row.style.cssText = "display:flex;justify-content:space-between;align-items:center;gap:8px;margin:5px 0";
        row.textContent = name + " " + lvl + "/" + GMAX;
        b.style.cssText = btnCss + ";background:" + (lvl >= GMAX ? "#555" : my.g >= cost ? "#e11d48" : "#6b3a45") + ";padding:6px 10px";
        b.innerHTML = lvl >= GMAX ? "Max" : cost + gemI(13);
        b.onclick = async () => {
          if (b.disabled || lvl >= GMAX || my.g < cost) return;
          b.disabled = true;
          try {
            // Achat atomique : solde et niveau sont vérifiés/modifiés ensemble.
            // Une écriture concurrente ne peut donc plus écraser le niveau de Gain d'argent.
            const tx = await env.runTransaction(env.R(`users/${me.uid}/candy`), (v) => {
              v = v || { g: 0, u: {} };
              v.u = v.u || {};
              const currentLevel = Number(v.u[k]) || 0;
              const gems = Number(v.g) || 0;
              const currentCost = base * (1 + currentLevel);
              if (currentLevel >= GMAX || gems < currentCost) return;
              v.g = gems - currentCost;
              v.u[k] = currentLevel + 1;
              return v;
            });
            const saved = (tx.snapshot && tx.snapshot.val()) || {};
            my.g = Number(saved.g) || 0;
            my.u = saved.u || {};
            if (tx.committed) sfx(660, 0.12, "triangle", 0.05, 990);
            else env.toast("Pas assez de gemmes ou amélioration déjà au maximum.");
            renderShop();
          } catch (e) {
            console.error("Sell Candy - achat amélioration Firebase :", e);
            const detail = [e && e.code, e && e.message].filter(Boolean).join(" : ");
            env.toast("Erreur sauvegarde : " + (detail || String(e)));
          } finally {
            b.disabled = false;
          }
        };
        row.appendChild(b); shPan.appendChild(row);
      });
    };
    shBtn.onclick = () => { if (shPan.style.display === "block") shPan.style.display = "none"; else { unlock(); renderShop(); shPan.style.display = "block"; } };

    // ---------- classes : tirage dans le hub contre des gemmes ----------
    const clBtn = document.createElement("button");
    clBtn.setAttribute("data-ui", "1");
    clBtn.textContent = "Classes (C)"; clBtn.style.cssText = btnCss + ";position:absolute;right:140px;top:58px;background:#f59e42;z-index:4";
    root.appendChild(clBtn);
    const clPan = document.createElement("div");
    clPan.setAttribute("data-ui", "1");
    clPan.style.cssText = `position:absolute;left:50%;top:100px;transform:translateX(-50%);width:min(92%,340px);max-height:calc(100% - 120px);overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;box-sizing:border-box;background:#16204aee;border:3px solid #0a1030;border-radius:14px;padding:12px;color:#fff;font:800 14px ${FONT};display:none;z-index:4;text-align:center`;
    root.appendChild(clPan);
    let rolling = false;
    const clCard = (c, title) => `<div style="margin:6px 0;padding:10px;border-radius:12px;border:3px solid ${c[4]};background:#0a1030"><div style="font-size:12px;opacity:.8">${title}</div><div style="font-size:30px">${c[1]}</div><div style="font-size:18px;color:${c[4]}">${c[0]}</div><div style="font-size:12px;color:${c[4]}">${c[2]}</div><div style="font-size:12px;font-weight:600;opacity:.85">${bonusTxt(c[5])}</div></div>`;
    const clBt = (id, txt, col, dis) => `<button data-act="${id}" style="${btnCss};flex:1;background:${dis ? "#555" : col};padding:8px 4px;font-size:13px">${txt}</button>`;
    const renderCl = (spin) => {
      const cur = CLS[my.cls] || CLS[0], st = CLS[my.st], pd = CLS[my.pd], can = !rolling && my.pd < 0 && my.g >= ROLLC;
      clPan.innerHTML = `<div>Classes · ${gemI(16)} ${my.g}</div>` + (spin ? clCard(spin, "Tirage en cours…") : pd ? clCard(pd, "Nouvelle classe ! Que veux-tu en faire ?") : "") +
        (pd && !spin ? `<div style="display:flex;gap:6px;margin-bottom:4px">${clBt("eq", "Équiper", "#4cc34f")}${clBt("sto", "Stocker", "#2f7ff0")}${clBt("del", "Jeter", "#e5484d")}</div><div style="font-weight:600;font-size:11px;opacity:.8">Équiper : ta classe actuelle passe en stockage · Stocker : la nouvelle va en stockage (l'ancien stock est perdu)</div>` : "") +
        clCard(cur, "Classe équipée") +
        (st ? `<button data-act="sw" style="${btnCss};width:100%;background:${rolling ? "#555" : "#9b6bff"}">⇅ Intervertir équipée / stockage</button>` + clCard(st, "Stockage") : `<div style="margin:6px 0;padding:10px;border-radius:12px;border:2px dashed #ffffff55;font-size:12px;opacity:.8">Stockage vide</div>`) +
        `<button data-roll style="${btnCss};width:100%;background:${can ? "#e11d48" : "#6b3a45"}">${rolling ? "Tirage…" : pd ? "Décide d'abord de ta nouvelle classe" : "Tirer une classe · " + ROLLC + gemI(14)}</button>` +
        `<div style="text-align:left;font-size:12px;font-weight:600;margin-top:8px">` + CLS.map((c) => `<div style="color:${c[4]}">${c[1]} ${c[0]} · ${c[2]} · ${c[3]} %</div>`).join("") + `</div>`;
      const b = clPan.querySelector("[data-roll]"); if (b) b.onclick = doRoll;
      clPan.querySelectorAll("[data-act]").forEach((x) => x.onclick = () => clAct(x.dataset.act));
    };
    const clTx = async (fn) => {   // transaction sur mon compte : solde, classe, stockage et tirage en attente restent cohérents
      const tx = await env.runTransaction(env.R(`users/${me.uid}/candy`), (v) => { v = v || { g: 0, u: {} }; return fn(v); });
      const sv = (tx.snapshot && tx.snapshot.val()) || {}; my.g = Number(sv.g) || 0; my.cls = sv.cls || 0; my.st = sv.st == null ? -1 : sv.st; my.pd = sv.pd == null ? -1 : sv.pd;
      return tx.committed;
    };
    const clAct = async (a) => {
      if (rolling) return;
      try {
        const ok = await clTx((v) => {
          const pd = v.pd == null ? -1 : v.pd, st = v.st == null ? -1 : v.st, cl = v.cls || 0;
          if (a === "eq" && pd >= 0) { v.st = cl; v.cls = pd; v.pd = -1; }
          else if (a === "sto" && pd >= 0) { v.st = pd; v.pd = -1; }
          else if (a === "del" && pd >= 0) { v.pd = -1; }
          else if (a === "sw" && st >= 0) { v.st = cl; v.cls = st; }
          else return;
          return v;
        });
        if (ok) sfx(660, 0.1, "triangle", 0.05, 990);
      } catch (e) { console.error("Sell Candy - classe :", e); env.toast("Erreur sauvegarde : " + ((e && e.message) || e)); }
      renderCl();
    };
    const doRoll = async () => {
      if (rolling || my.pd >= 0) return;
      if (my.g < ROLLC) return env.toast("Pas assez de gemmes (" + ROLLC + " nécessaires)");
      rolling = true; const idx = rollIdx(); renderCl(CLS[0]);
      try {
        const ok = await clTx((v) => { const g = Number(v.g) || 0; if (g < ROLLC || (v.pd != null && v.pd >= 0)) return; v.g = g - ROLLC; v.pd = idx; return v; });
        if (!ok) { rolling = false; env.toast("Tirage impossible (gemmes ou classe en attente)"); renderCl(); return; }
        let n = 0; const iv = setInterval(() => {
          if (dead) return clearInterval(iv);
          if (++n < 16) { renderCl(CLS[Math.floor(Math.random() * CLS.length)]); sfx(400 + n * 30, 0.05, "square", 0.03); }
          else { clearInterval(iv); rolling = false; renderCl(); sfx(660, 0.12, "triangle", 0.06, 990); later(() => sfx(990, 0.25, "triangle", 0.06, 1320), 110); }
        }, 100); timers.push(iv);
      } catch (e) { rolling = false; console.error("Sell Candy - tirage de classe :", e); env.toast("Erreur sauvegarde : " + ((e && e.message) || e)); renderCl(); }
    };
    const openCl = () => { unlock(); closePanels(); renderCl(); clPan.style.display = "block"; };
    clBtn.onclick = () => { if (clPan.style.display === "block") clPan.style.display = "none"; else openCl(); };
    const openNew = () => {
      unlock();
      const fo = !!((env.getLobby() || {}).opts || {}).fo; newPan.querySelector("[data-fo]").textContent = "Friends only : " + (fo ? "oui" : "non");
      newPan.querySelector("[data-cnt]").textContent = Object.keys((env.getLobby() || {}).players || {}).length + " joueur(s) dans ton groupe"; newPan.style.display = "flex";
    };
    newPan.querySelector("[data-lv]").onclick = () => { newPan.style.display = "none"; };
    newPan.querySelector("[data-fo]").onclick = (e) => { const o = ((env.getLobby() || {}).opts || {}), v = o.fo ? 0 : 1; e.target.textContent = "Friends only : " + (v ? "oui" : "non"); if (isHost()) env.update(env.R(`lobbies/${c}/opts`), { fo: v }).catch(() => { }); };
    newPan.querySelectorAll("[data-n]").forEach((b) => b.onclick = () => {
      const n = +b.dataset.n, cnt = Object.keys((env.getLobby() || {}).players || {}).length;
      if (cnt > n) return env.toast("Vous êtes " + cnt + " dans le groupe : choisis un mode plus grand");
      newPan.style.display = "none";
      env.remove(env.R(`games/${c}/an`)).catch(() => { });
      env.set(env.R(`games/${c}/state`), { phase: "play", t0: Date.now() + LEAD, sz: n, m: 0, tot: 0 }).catch((e) => env.toast("Sell Candy : " + (e && e.message ? e.message : e)));
    });

    // ---------- sons (via l'audio de l'appli : respecte le bouton muet) ----------
    function sfx(f, d, type, v, f2) {
      try {
        if (env.muted && env.muted()) return; const A = env.audio && env.audio(); if (!A) return; if (A.state === "suspended") A.resume();
        const o = A.createOscillator(), g = A.createGain(), t = A.currentTime; o.type = type || "sine"; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
        g.gain.setValueAtTime(v || 0.06, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(A.destination); o.start(t); o.stop(t + d);
      } catch { }
    }
    const later = (fn, ms) => { timers.push(setTimeout(() => { if (!dead) fn(); }, ms)); };
    const pop = (html, col) => {   // petit texte flottant à l'écran
      const d = document.createElement("div"); d.innerHTML = html;
      d.style.cssText = `position:absolute;left:${48 + Math.random() * 4}%;top:60%;transform:translate(-50%,0);font:900 28px ${FONT};color:${col || "#fff"};text-shadow:0 2px 8px #000c;pointer-events:none;opacity:1;transition:transform .9s ease-out,opacity .9s ease-in;z-index:3`;
      root.appendChild(d); requestAnimationFrame(() => requestAnimationFrame(() => { d.style.transform = "translate(-50%,-80px)"; d.style.opacity = "0"; })); later(() => d.remove(), 1000);
    };

    loadThree().then(() => { if (!dead) init(); }).catch(() => env.toast("Sell Candy : impossible de charger la 3D (connexion ?)"));

    function init() {
      const THREE = window.THREE;
      const renderer = new THREE.WebGLRenderer({ antialias: !touchy });
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, touchy ? 1 : 1.5));
      renderer.shadowMap.enabled = !touchy; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12; renderer.outputEncoding = THREE.sRGBEncoding; renderer.autoClear = false;
      root.insertBefore(renderer.domElement, hud); renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
      const scene = new THREE.Scene(); scene.background = new THREE.Color(HOR); scene.fog = new THREE.Fog(HOR, 42, 120);
      const cam = new THREE.PerspectiveCamera(72, 1, 0.1, 420); cam.rotation.order = "YXZ";
      const vmScene = new THREE.Scene(), vcam = new THREE.PerspectiveCamera(60, 1, 0.05, 10);   // mains et plateau : dessinés par-dessus le décor
      vmScene.add(new THREE.HemisphereLight(0xffffff, 0x9988aa, 1.05)); { const vl = new THREE.DirectionalLight(0xffffff, 0.5); vl.position.set(1, 2, 1); vmScene.add(vl); }
      const size = () => { const w = root.clientWidth || 800, h = root.clientHeight || 560, a = w / h; renderer.setSize(w, h, false); cam.aspect = vcam.aspect = a; cam.fov = a < 1 ? 88 : 72; vcam.fov = a < 1 ? 70 : 60; cam.updateProjectionMatrix(); vcam.updateProjectionMatrix(); };
      size(); addEventListener("resize", size); const ro = window.ResizeObserver ? new ResizeObserver(size) : null; if (ro) ro.observe(root);
      const hemi = new THREE.HemisphereLight(0xffffff, 0x9bc48a, 0.85); scene.add(hemi);
      const dayC = new THREE.Color(HOR), duskC = new THREE.Color(0xff9a6b), nightC = new THREE.Color(0x0a1030), tmpC = new THREE.Color();
      const sun = new THREE.DirectionalLight(0xfff3d6, 0.8); sun.position.set(14, 34, 14); sun.target.position.set(0, 0, -14); sun.castShadow = !touchy;
      sun.shadow.mapSize.set(touchy ? 1024 : 2048, touchy ? 1024 : 2048); { const s = sun.shadow.camera; s.left = -55; s.right = 55; s.top = 55; s.bottom = -55; s.near = 5; s.far = 100; } sun.shadow.bias = -0.0006;
      scene.add(sun, sun.target);

      // ----- aides : textures, matériaux partagés, boîtes -----
      const ctex = (w, h, fn, rep) => { const cn = document.createElement("canvas"); cn.width = w; cn.height = h; fn(cn.getContext("2d"), w, h); const t = new THREE.CanvasTexture(cn); if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } t.anisotropy = 4; return t; };
      const mats = {}, geos = {};
      const M = (col) => mats[col] || (mats[col] = new THREE.MeshStandardMaterial({ color: col, roughness: 0.68, metalness: 0.025 }));
      const G = (w, h, d) => { const k = w + "|" + h + "|" + d; return geos[k] || (geos[k] = new THREE.BoxGeometry(w, h, d)); };
      const decoG = new THREE.Group(), gameG = new THREE.Group(), hubG = new THREE.Group(); scene.add(decoG, gameG, hubG); let P = gameG;
      const mesh = (geo, col, x, y, z, p) => { const m = new THREE.Mesh(geo, col && col.isMaterial ? col : M(col)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; (p || P).add(m); return m; };
      const box = (w, h, d, col, x, y, z, p) => mesh(G(w, h, d), col, x, y, z, p);
      const poly = { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 };
      const flat = (w, d, col, x, y, z, p) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshLambertMaterial(Object.assign({ color: col }, poly))); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; (p || P).add(m); return m; };
      const checker = (c1, c2, rep) => ctex(128, 128, (g) => { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) & 1 ? c1 : c2; g.fillRect(i * 64, j * 64, 64, 64); } for (let k = 0; k < 220; k++) { g.fillStyle = k & 1 ? "rgba(255,255,255,.13)" : "rgba(0,0,0,.06)"; g.fillRect(Math.random() * 128, Math.random() * 128, 2, 3); } }, rep);
      const stripes = (c1, c2, n, w, h, rep) => ctex(w, h, (g) => { const s = w / n; for (let i = 0; i < n; i++) { g.fillStyle = i & 1 ? c1 : c2; g.fillRect(i * s, 0, s + 1, h); } }, rep);
      const swirls = {}; const swirl = (col) => swirls[col] || (swirls[col] = ctex(128, 128, (g) => { for (let r = 64; r > 0; r -= 8) { g.fillStyle = (r / 8) & 1 ? col : "#fff"; g.beginPath(); g.arc(64, 64, r, 0, 7); g.fill(); } }));
      const setLabel = (sp, txt, col) => { const u = sp.userData; if (u.txt === txt && !col) return; u.txt = txt; if (col) u.col = col; const g = u.cvs.getContext("2d"); g.clearRect(0, 0, 512, 128); g.font = "bold 72px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 12; g.lineJoin = "round"; g.strokeStyle = "#000b"; g.strokeText(txt, 256, 64); g.fillStyle = u.col; g.fillText(txt, 256, 64); sp.material.map.needsUpdate = true; };
      const label = (txt, col, sc) => {
        const cvs = document.createElement("canvas"); cvs.width = 512; cvs.height = 128; const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cvs), transparent: true, depthTest: false }));
        sp.scale.set(sc || 4, (sc || 4) * 0.25, 1); sp.renderOrder = 5; sp.userData = { cvs, col: col || "#fff", txt: null }; setLabel(sp, txt); return sp;
      };
      const killLabel = (sp) => { if (!sp) return; if (sp.material && sp.material.map) sp.material.map.dispose(); if (sp.material) sp.material.dispose(); };
      // Libère aussi les ressources GPU des véhicules clients retirés de la scène.
      const disposeGroup = (group) => { if (!group) return; const geometries = new Set(), materials = new Set(); group.traverse((o) => { if (o.geometry) geometries.add(o.geometry); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => materials.add(m)); }); geometries.forEach((g) => g.dispose()); materials.forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); }); };
      const addLab = (txt, x, y, z, sc) => { const s = label(txt, "#fff", sc); s.position.set(x, y, z); P.add(s); return s; };
      const signTex = (t, sub, c1, c2) => ctex(512, 640, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = "#fff"; g.lineWidth = 14; g.strokeRect(18, 18, w - 36, h - 36); g.fillStyle = "#fff"; g.textAlign = "center"; g.shadowColor = "#0008"; g.shadowBlur = 10; g.font = "900 78px sans-serif"; t.split(" ").forEach((wd, i, a) => g.fillText(wd, w / 2, h / 2 - (a.length - 1) * 45 + i * 90 - 30)); g.font = "700 38px sans-serif"; sub.split("|").forEach((l, i) => g.fillText(l, w / 2, h - 170 + i * 46)); });

      // ----- ciel, soleil, nuages (suivent la caméra) -----
      const dome = new THREE.Group(); scene.add(dome); let skyM, sunM, glowM;
      { const skyT = ctex(8, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#3f95ff"); gr.addColorStop(0.42, "#9fd8ff"); gr.addColorStop(0.5, "#cfeeff"); gr.addColorStop(1, "#cfeeff"); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
        const sk = skyM = new THREE.Mesh(new THREE.SphereGeometry(250, 24, 16), new THREE.MeshBasicMaterial({ map: skyT, side: THREE.BackSide, fog: false, depthWrite: false })); sk.renderOrder = -2; dome.add(sk);
        const sn = sunM = new THREE.Mesh(new THREE.SphereGeometry(10, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff6b8, fog: false })); sn.position.set(60, 110, 150); dome.add(sn);
        const gl = glowM = new THREE.Mesh(new THREE.SphereGeometry(18, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff1a8, transparent: true, opacity: 0.3, fog: false, depthWrite: false })); gl.position.copy(sn.position); dome.add(gl); }
      const moonM = new THREE.Mesh(new THREE.SphereGeometry(8, 16, 12), new THREE.MeshBasicMaterial({ color: 0xe8efff, fog: false })); moonM.position.set(-70, 120, -140); moonM.visible = false; dome.add(moonM);
      const stars = (() => { const n = 220, pa = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = hash(i * 3 + 500) * 6.283, b = 0.15 + hash(i * 3 + 501) * 1.2, r = 235; pa[i * 3] = Math.cos(a) * Math.cos(b) * r; pa[i * 3 + 1] = Math.sin(b) * r; pa[i * 3 + 2] = Math.sin(a) * Math.cos(b) * r; } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pa, 3)); const st = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 2.4, sizeAttenuation: false, fog: false, transparent: true, opacity: 0, depthWrite: false })); dome.add(st); return st; })();
      const clouds = new THREE.Group(); dome.add(clouds); const cmat = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
      for (let i = 0; i < 14; i++) { const cg = new THREE.Group(), a = hash(i * 7 + 1) * 6.28, r = 110 + hash(i * 7 + 2) * 70; cg.position.set(Math.cos(a) * r, 55 + hash(i * 7 + 3) * 40, Math.sin(a) * r); cg.lookAt(0, cg.position.y, 0); for (let k = 0; k < 5; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(5 + hash(i * 11 + k) * 5, 10, 8), cmat); s.position.set((k - 2) * 7, hash(i * 5 + k) * 3, hash(i * 3 + k) * 3); s.scale.y = 0.6; cg.add(s); } clouds.add(cg); }

      // ----- décor lointain (toujours visible) : collines, lollipops, arbres à gommes, cannes, maisons -----
      P = decoG;
      { const hc = [0xffc2e0, 0xc7b2ff, 0xb5f0d8, 0xffe3a8, 0xa8dcff];
        for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28 + 0.3, r = 95 + hash(i + 40) * 15, s = 20 + hash(i + 50) * 14, h = new THREE.Mesh(new THREE.SphereGeometry(s, 18, 12), M(hc[i % 5])); h.position.set(Math.cos(a) * r, -s * 0.45, 4 + Math.sin(a) * r); h.scale.y = 0.7; decoG.add(h); } }
      const lolli = (x, z, h, col, ry) => { const gp = new THREE.Group(); gp.position.set(x, 0, z); gp.rotation.y = ry; P.add(gp); mesh(new THREE.CylinderGeometry(0.14, 0.14, h, 8), 0xffffff, 0, h / 2, 0, gp); const hd = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.36, h * 0.36, 0.3, 28), [M(0xffffff), new THREE.MeshLambertMaterial({ map: swirl(col) }), M(0xffffff)]); hd.rotation.x = Math.PI / 2; hd.position.y = h; hd.castShadow = true; gp.add(hd); return gp; };
      const gum = (x, z, h, col) => { mesh(new THREE.CylinderGeometry(0.22, 0.3, h * 0.5, 8), 0x9b6b43, x, h * 0.25, z); const s = mesh(new THREE.SphereGeometry(h * 0.38, 16, 12), col, x, h * 0.72, z); s.scale.y = 0.85; };
      const caneTex = ctex(32, 64, (g) => { g.fillStyle = "#fff"; g.fillRect(0, 0, 32, 64); g.fillStyle = "#ff3d5a"; for (let i = -1; i < 4; i++) { g.beginPath(); g.moveTo(0, i * 20 + 10); g.lineTo(32, i * 20 - 2); g.lineTo(32, i * 20 + 12); g.lineTo(0, i * 20 + 24); g.fill(); } }, [1, 3]);
      const caneM = new THREE.MeshLambertMaterial({ map: caneTex });
      const cane = (x, z, h) => { mesh(new THREE.CylinderGeometry(0.18, 0.18, h, 10), caneM, x, h / 2, z); const t = mesh(new THREE.TorusGeometry(0.7, 0.18, 8, 16, Math.PI), caneM, x - 0.7, h, z); };
      const LC = ["#ff4f8b", "#35c7e8", "#ffb020", "#9b6bff", "#4cc34f"], GC = [0xff8fb8, 0x8fe0ff, 0xffd36b, 0xc4a3ff, 0x9ff0a6];
      for (let i = 0; i < 70; i++) {
        const a = hash(i * 3 + 1) * 6.28, r = 40 + hash(i * 3 + 2) * 42, x = Math.cos(a) * r, z = 4 + Math.sin(a) * r; if (z > 22 && z < 50) continue; if (Math.abs(x) < 22 && z < -18) continue;
        const k = Math.floor(hash(i * 3 + 3) * 3), h = 5 + hash(i + 200) * 5;
        if (k === 0) lolli(x, z, h, LC[i % 5], hash(i) * 6); else if (k === 1) gum(x, z, h, GC[i % 5]); else cane(x, z, h);
      }
      for (let i = 0; i < 9; i++) {   // maisons de bonbons derrière la rue des clients
        const x = -48 + i * 12, w = 8, h = 6 + hash(i + 300) * 4, z = 46, hc = [0xffc2e0, 0xfff0a8, 0xb5f0d8, 0xc7b2ff, 0xa8dcff];
        box(w, h, 6, hc[i % 5], x, h / 2, z); const rf = mesh(new THREE.ConeGeometry(6.3, 3, 4), [0xff4f8b, 0x35c7e8, 0xffb020][i % 3], x, h + 1.5, z); rf.rotation.y = Math.PI / 4;
        box(1.6, 2.6, 0.2, 0x7a4a2b, x, 1.3, z - 3.05); box(1.4, 1.4, 0.2, 0xcff3ff, x - 2.4, h * 0.6, z - 3.05); box(1.4, 1.4, 0.2, 0xcff3ff, x + 2.4, h * 0.6, z - 3.05);
      }

      // ================= JEU : jardin à sucre, machine, comptoir =================
      P = gameG;
      { const gT = checker("#b9eb9f", "#a5de8c", [35, 35]); const gr = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), new THREE.MeshLambertMaterial({ map: gT })); gr.rotation.x = -Math.PI / 2; gr.receiveShadow = true; gameG.add(gr); }
      flat(4, 46, 0xffe3f0, 0, 0.03, -15);   // chemin sucré entre le sucre et le comptoir
      flat(26, 40, 0xf6a5c8, 0, 0.03, 32); box(26, 0.12, 0.8, 0xffffff, 0, 0.06, 12); for (let i = 0; i < 8; i++) box(0.5, 0.05, 2, 0xffffff, 0, 0.08, 16 + i * 5, gameG, false);   // rue des clients
      // clôture bonbon
      { const fm = new THREE.MeshLambertMaterial({ map: caneTex.clone() }); fm.map.needsUpdate = true; fm.map.repeat.set(1, 1);
        const post = (x, z) => mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.7, 8), caneM, x, 0.85, z);
        for (let z = -41; z <= 8; z += 4) { post(-16.5, z); post(16.5, z); } for (let x = -16; x <= 16; x += 4) post(x, -41);
        box(0.25, 0.2, 49, 0xffffff, -16.5, 1.3, -16.5); box(0.25, 0.2, 49, 0xffffff, 16.5, 1.3, -16.5); box(33, 0.2, 0.25, 0xffffff, 0, 1.3, -41);
        box(0.25, 0.2, 49, 0xff9ec7, -16.5, 0.7, -16.5); box(0.25, 0.2, 49, 0xff9ec7, 16.5, 0.7, -16.5); box(33, 0.2, 0.25, 0xff9ec7, 0, 0.7, -41); }
      // cuisine fermée : murs, porte sur le jardin, sol carrelé, lampes (qui s'allument la nuit)
      { const wallC = 0xffb3d4, WH = 7;
        { const fl = new THREE.Mesh(new THREE.PlaneGeometry(32, 21.4), new THREE.MeshLambertMaterial(Object.assign({ map: checker("#ffe3ee", "#fff7fa", [16, 10]) }, poly))); fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0.04, -2.4); fl.receiveShadow = true; gameG.add(fl); }
        for (const sx of [-1, 1]) {
          box(13.9, WH, 0.8, wallC, sx * 9.55, WH / 2, WALLZ); box(14.2, 0.35, 1.1, 0xffffff, sx * 9.55, WH + 0.17, WALLZ);
          box(0.8, WH, 21.2, wallC, sx * 16.1, WH / 2, -2.4); box(1.1, 0.35, 21.5, 0xffffff, sx * 16.1, WH + 0.17, -2.4);
          box(0.5, 5.4, 0.9, 0xffffff, sx * DOORX, 2.7, WALLZ);
        }
        box(5.7, 1.6, 0.9, wallC, 0, 6.2, WALLZ); box(5.7, 0.3, 1.0, 0xffffff, 0, 5.4, WALLZ);
        for (const [z, ry, txt] of [[WALLZ + 0.5, 0, "SORTIE ➜ SUCRE"], [WALLZ - 0.5, Math.PI, "🍬 CUISINE 🍬"]]) { const sg = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1.1), new THREE.MeshBasicMaterial({ map: ctex(512, 110, (g, w, h) => { g.fillStyle = "#ff4f8b"; g.fillRect(0, 0, w, h); g.strokeStyle = "#fff"; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = "#fff"; g.font = "900 56px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, w / 2, h / 2 + 3); }) })); sg.position.set(0, 6.2, z); sg.rotation.y = ry; gameG.add(sg); }
      }
      const lamps = [[-8, 5.8, -2, 28], [8, 5.8, -2, 28], [0, 5.6, WALLZ - 2.5, 24]].map(([x, y, z, d]) => {
        const l = new THREE.PointLight(0xffd9a0, 0, d, 1); l.position.set(x, y, z); gameG.add(l);
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff2c0 })); b.position.set(x, y, z); gameG.add(b); box(0.06, 7 - y, 0.06, 0x333344, x, (7 + y) / 2, z);
        return l;
      });
      // tas de sucre
      const pile = new THREE.Group(); pile.position.set(PILE.x, 0, PILE.z); gameG.add(pile);
      { const sm = new THREE.MeshLambertMaterial({ color: 0xfff9fd }); mesh(new THREE.ConeGeometry(4.2, 4.6, 28), sm, 0, 2.3, 0, pile); mesh(new THREE.ConeGeometry(2.6, 3, 18), sm, 2.7, 1.5, 1.4, pile); mesh(new THREE.ConeGeometry(2.3, 2.5, 18), sm, -2.8, 1.25, 0.9, pile);
        for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 0.8 + (i % 8) * 0.5; box(0.3 + (i % 3) * 0.1, 0.3, 0.3, 0xffffff, Math.cos(a) * r, 0.8 + (i % 6) * 0.45, Math.sin(a) * r, pile).rotation.set(a, a * 2, 0); }
        for (let i = 0; i < 120; i++) { const y = 0.2 + hash(i * 5 + 7) * 4, r = 4.2 * (1 - y / 4.6) * 0.96, a = i * 2.399, sz = 0.35 + hash(i * 3 + 11) * 0.4; box(sz, sz, sz, 0xffffff, Math.cos(a) * r, y, Math.sin(a) * r, pile).rotation.set(a, a * 2, a * 0.5); }   // gros cristaux sur les flancs
        for (const [x, z] of [[-7, -39], [7, -39.2], [-5, -39.6]]) { box(1.2, 1.3, 0.9, 0xd9b27c, x, 0.65, z); box(0.5, 0.3, 0.4, 0xc79a60, x, 1.4, z); } }
      const sparks = []; { const spm = new THREE.MeshBasicMaterial({ color: 0xffffff }); for (let i = 0; i < 26; i++) { const s = new THREE.Mesh(G(0.14, 0.14, 0.14), spm); s.userData = { a: i * 0.7, r: 1.5 + (i % 6) * 0.6, y: 1 + (i % 5) * 0.9, sp: 0.6 + (i % 4) * 0.3 }; pile.add(s); sparks.push(s); } }
      // machine à bonbons
      const mach = new THREE.Group(); mach.position.set(MACH.x, 0, MACH.z); gameG.add(mach);
      box(4, 2, 3, 0xff5fa8, 0, 1, 0, mach); box(4.3, 0.25, 3.3, 0xffd166, 0, 2.1, 0, mach); box(4.3, 0.25, 3.3, 0xffd166, 0, 0.12, 0, mach); box(2.8, 0.9, 0.12, 0x2a2f4a, 0, 1.15, 1.52, mach);
      const mlights = [0xff4f4f, 0x4fff7a, 0x4fc3ff].map((cl, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshBasicMaterial({ color: cl })); m.position.set(-0.8 + i * 0.8, 1.15, 1.62); mach.add(m); return m; });
      const glass = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 1.9, 28), new THREE.MeshLambertMaterial({ color: 0xbff3ff, transparent: true, opacity: 0.35 })); glass.position.y = 3.15; mach.add(glass);
      const swirlG = new THREE.Group(); swirlG.position.y = 3.15; mach.add(swirlG); { const CC = [0xff3d8b, 0x7ee8fa, 0xffd166, 0xb28bff, 0x7dff9a]; for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.35 + (i % 4) * 0.17, b = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), M(CC[i % 5])); b.position.set(Math.cos(a) * r, ((i % 5) - 2) * 0.3, Math.sin(a) * r); swirlG.add(b); } }
      box(2.6, 0.2, 2.6, 0xffd166, 0, 4.2, 0, mach); { const hop = new THREE.Mesh(new THREE.ConeGeometry(1.3, 1.1, 24, 1, true), new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide })); hop.rotation.x = Math.PI; hop.position.y = 4.95; hop.castShadow = true; mach.add(hop); }
      const gears = [-2.25, 2.25].map((x) => { const g = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.18, 10), M(0xffe08a)); g.rotation.z = Math.PI / 2; g.position.set(x, 1.1, 0); g.castShadow = true; mach.add(g); return g; });
      const beltT = ctex(64, 64, (g) => { g.fillStyle = "#3a3f5c"; g.fillRect(0, 0, 64, 64); g.fillStyle = "#59608a"; for (let i = 0; i < 4; i++) g.fillRect(0, i * 16, 64, 6); }, [1, 3]);
      { const bt = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.7), new THREE.MeshLambertMaterial(Object.assign({ map: beltT }, poly))); bt.rotation.x = -Math.PI / 2; bt.position.set(0, 0.06, 2.55); mach.add(bt); }
      // Finitions de la machine : écran, commandes, aérations, tuyaux et bec verseur.
      const screen = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.62, 0.09), new THREE.MeshStandardMaterial({ color: 0x101b32, metalness: 0.25, roughness: 0.3 }));
      screen.position.set(0, 1.55, 1.62); mach.add(screen);
      const screenFace = new THREE.Mesh(new THREE.PlaneGeometry(0.94, 0.43), new THREE.MeshBasicMaterial({ map: ctex(256, 120, (g, w, h) => { g.fillStyle = "#102d46"; g.fillRect(0,0,w,h); g.fillStyle = "#7dffcf"; g.font = "bold 46px sans-serif"; g.textAlign = "center"; g.fillText("CANDY",w/2,52); g.fillStyle = "#ffcf70"; g.fillRect(24,78,208,8); }) }));
      screenFace.position.set(0, 1.56, 1.672); mach.add(screenFace);
      for (let i = 0; i < 3; i++) {
        const button = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.07, 16), new THREE.MeshStandardMaterial({ color: [0xff4f8b,0xffd166,0x7dff9a][i], metalness: 0.15, roughness: 0.28 }));
        button.rotation.x = Math.PI / 2; button.position.set(-0.62 + i * 0.62, 0.68, 1.62); mach.add(button);
      }
      for (let i = 0; i < 7; i++) {
        const vent = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.38, 0.035), M(0x59627c));
        vent.position.set(-1.35 + i * 0.45, 1.18, 1.62); mach.add(vent);
      }
      for (const sx of [-1,1]) {
        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.09,1.35,12), M(0xdce6f2));
        pipe.position.set(sx * 1.86, 2.75, -0.75); mach.add(pipe);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.13,12,10), M(0xffd166));
        cap.position.set(sx * 1.86, 3.43, -0.75); mach.add(cap);
      }
      const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.22,0.12,0.42,16), M(0xe9edf5));
      nozzle.position.set(0, 4.35, 0.12); mach.add(nozzle);
      const nozzleTip = new THREE.Mesh(new THREE.TorusGeometry(0.13,0.035,8,18), M(0xff4f8b));
      nozzleTip.position.set(0,4.12,0.12); nozzleTip.rotation.x = Math.PI/2; mach.add(nozzleTip);
      for (const sx of [-1,1]) for (const y of [0.35,1.82]) {
        const bolt = new THREE.Mesh(new THREE.SphereGeometry(0.075,10,8), M(0xffe6a3));
        bolt.position.set(sx * 1.96,y,1.56); mach.add(bolt);
      }
      // comptoir + auvent + enseigne
      box(14, 1.6, 1.6, 0xff9ec7, 0, 0.8, 8.6); box(14.6, 0.3, 2.1, 0xffffff, 0, 1.75, 8.6);
      for (let i = 0; i < 7; i++) box(2, 0.55, 0.15, i & 1 ? 0xff4f8b : 0xffffff, -6 + i * 2, 1.0, 7.77);
      { const jc = [0xff3d8b, 0x7ee8fa, 0xffd166, 0xb28bff, 0x7dff9a];
        for (let i = 0; i < 5; i++) { const x = -6 + i * 3, j = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.9, 16), new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.4 })); j.position.set(x, 2.45, 8.9); gameG.add(j); for (let k = 0; k < 6; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), M(jc[(i + k) % 5])); b.position.set(x + Math.cos(k * 1.05) * 0.22, 2.1 + (k % 3) * 0.22, 8.9 + Math.sin(k * 1.05) * 0.22); gameG.add(b); } }
        box(0.9, 0.6, 0.7, 0x2a2f4a, -6.5, 2.2, 8.2); box(0.7, 0.35, 0.05, 0x7dff9a, -6.5, 2.4, 7.84); }
      const awT = stripes("#ff3d5a", "#ffffff", 8, 256, 8, [2, 1]);
      { const aw = new THREE.Mesh(new THREE.BoxGeometry(15.4, 0.25, 4.6), new THREE.MeshLambertMaterial({ map: awT })); aw.position.set(0, 5.1, 9.8); aw.rotation.x = 0.16; aw.castShadow = true; gameG.add(aw);
        for (const x of [-7.4, 7.4]) mesh(new THREE.CylinderGeometry(0.2, 0.2, 5.2, 10), 0xffffff, x, 2.6, 7.7);
        for (let i = 0; i < 16; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), new THREE.MeshBasicMaterial({ color: i & 1 ? 0xfff0a0 : 0xffc2e0 })); b.position.set(-7.2 + i * 0.96, 4.5, 12.05); gameG.add(b); }
        const sg = new THREE.Mesh(new THREE.PlaneGeometry(9, 2.1), new THREE.MeshBasicMaterial({ map: ctex(1024, 240, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, "#ff4f8b"); gr.addColorStop(1, "#ff9a3d"); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = "#fff"; g.lineWidth = 14; g.strokeRect(10, 10, w - 20, h - 20); g.fillStyle = "#fff"; g.font = "900 130px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.shadowColor = "#0007"; g.shadowBlur = 12; g.fillText("🍬 SELL CANDY 🍬", w / 2, h / 2 + 6); }) })); sg.position.set(0, 7.2, 9.7); gameG.add(sg);
        const sg2 = sg.clone(); sg2.rotation.y = Math.PI; sg2.position.z = 9.55; gameG.add(sg2);
        // Finition de l'auvent : embouts métalliques et petites ampoules.
        for (const x of [-7.55,7.55]) {
          const cap = new THREE.Mesh(new THREE.SphereGeometry(0.22,12,10), M(0xffd166)); cap.position.set(x,5.08,9.8); gameG.add(cap);
        }
        for (let i=0;i<15;i++) {
          const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.105,10,8), new THREE.MeshBasicMaterial({ color: i%2 ? 0xfff0a0 : 0xffffff }));
          bulb.position.set(-6.8 + i*0.97,4.42,12.12); gameG.add(bulb);
        }
      }
      const caul = new THREE.Group(); caul.position.set(CAUL.x, 0, CAUL.z); gameG.add(caul);
      for (const a of [0.8, 2.4, 4.0, 5.5]) box(0.25, 0.8, 0.25, 0x3a3f5c, Math.cos(a) * 1.1, 0.4, Math.sin(a) * 1.1, caul);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.8, 0.9, 12), new THREE.MeshBasicMaterial({ color: 0xff7a1a })); flame.position.y = 0.55; caul.add(flame);
      mesh(new THREE.CylinderGeometry(1.7, 1.35, 1.4, 24), 0x2a2f4a, 0, 1.5, 0, caul); mesh(new THREE.TorusGeometry(1.7, 0.14, 8, 28), 0x59608a, 0, 2.2, 0, caul).rotation.x = Math.PI / 2;
      const syrupTop = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.55, 0.06, 24), new THREE.MeshBasicMaterial({ color: 0xffa530 })); syrupTop.position.y = 1.95; caul.add(syrupTop);
      // Détails du chaudron : poignées, pieds métalliques, rivets et louche.
      for (const sx of [-1,1]) {
        const handle = new THREE.Mesh(new THREE.TorusGeometry(0.34,0.075,10,20), M(0x8792a8));
        handle.position.set(sx * 1.62,1.72,0); handle.rotation.y = Math.PI/2; caul.add(handle);
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.13,0.18,0.48,12), M(0x3a3f5c));
        foot.position.set(sx * 0.9,0.24,0.65); caul.add(foot);
        for (let j=0;j<4;j++) {
          const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.055,8,8), M(0xffd166));
          rivet.position.set(sx * 1.48,1.35 + j * 0.22,0.38); caul.add(rivet);
        }
      }
      const ladle = new THREE.Group(); ladle.position.set(1.25,2.1,0.25); ladle.rotation.z = -0.55; caul.add(ladle);
      const ladleHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.035,0.045,1.05,10), M(0xc7d1df));
      ladleHandle.position.y = 0.48; ladle.add(ladleHandle);
      const ladleBowl = new THREE.Mesh(new THREE.SphereGeometry(0.2,14,10), M(0xffc15b));
      ladleBowl.scale.set(1,0.45,1); ladleBowl.position.y = -0.08; ladle.add(ladleBowl);
      const bubbles = []; for (let i = 0; i < 8; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd36b })); b.userData = { t: i / 8, x: Math.cos(i * 2.4) * 1.0, z: Math.sin(i * 2.4) * 1.0 }; gameG.add(b); bubbles.push(b); }
      addLab("CHAUDRON", CAUL.x, 5.0, CAUL.z, 4.5); const pileLab = addLab("SUCRE", PILE.x, 14, PILE.z, 9); addLab("MACHINE", MACH.x, 5.9, MACH.z, 4.5);
      // zones au sol
      const zoneMat = (cl) => new THREE.MeshBasicMaterial({ color: cl, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      const ringZ = (r0, r1, x, z, cl) => { const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 56), zoneMat(cl)); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.05, z); gameG.add(m); return m; };
      const zCaul = ringZ(2.7, 3, CAUL.x, CAUL.z, 0xffa530), zPile = ringZ(0.95, 1, PILE.x, PILE.z, 0xffffff), zMach = ringZ(2.9, 3.2, MACH.x, MACH.z, 0x7ee8fa);
      const zServe = new THREE.Mesh(new THREE.PlaneGeometry(16, 2.6), zoneMat(0xff4f8b)); zServe.rotation.x = -Math.PI / 2; zServe.position.set(0, 0.05, 5.9); gameG.add(zServe);

      // ================= HUB =================
      P = hubG;
      { const hT = checker("#7cc4ff", "#69b6f5", [30, 30]); const hf = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshLambertMaterial({ map: hT })); hf.rotation.x = -Math.PI / 2; hf.receiveShadow = true; hubG.add(hf); }
      box(40, 0.03, 0.4, 0xf2c230, 0, 0.02, 7); box(40, 0.03, 0.4, 0xf2c230, 0, 0.02, 9);
      [[-9, "CLASSES", "Marche sur le cercle|pour tirer une|classe (gemmes)", "#ffb020", "#ff4f8b"], [0, "SELL CANDY", "Marche sur PLAY|pour lancer|une partie", "#ff4f8b", "#ff9a3d"], [9, "MANCHES", "bientôt|disponible", "#2c9fd0", "#4cc34f"]].forEach(([x, t, sub, c1, c2]) => {
        box(4.6, 5.4, 0.4, 0x1d2a44, x, 4.2, -10.4); box(0.4, 2.2, 0.4, 0x667, x - 1.7, 1.1, -10.4); box(0.4, 2.2, 0.4, 0x667, x + 1.7, 1.1, -10.4);
        const pl = new THREE.Mesh(new THREE.PlaneGeometry(4.1, 5.1), new THREE.MeshBasicMaterial({ map: signTex(t, sub, c1, c2) })); pl.position.set(x, 4.2, -10.18); hubG.add(pl); });
      for (const [x, z, h, i] of [[-12, -7, 6, 0], [12, -7, 6, 1], [-12.5, 6, 5, 2], [12.5, 5, 7, 3]]) lolli(x, z, h, LC[i], i);
      for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; box(0.9, 0.9, 0.9, GC[i % 5], Math.cos(a) * 5.4, 0.45, HUBPAD.z + Math.sin(a) * 5.4).rotation.y = a; }
      const padM = new THREE.Mesh(new THREE.CylinderGeometry(HUBPAD.r, HUBPAD.r, 0.3, 40), M(0xffffff)); padM.position.set(HUBPAD.x, 0.15, HUBPAD.z); padM.receiveShadow = true; hubG.add(padM);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(HUBPAD.r + 0.1, 0.18, 8, 48), new THREE.MeshBasicMaterial({ color: 0x22d3ee })); rim.rotation.x = Math.PI / 2; rim.position.set(HUBPAD.x, 0.3, HUBPAD.z); hubG.add(rim);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(HUBPAD.r * 0.9, HUBPAD.r * 0.9, 10, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })); beam.position.set(HUBPAD.x, 5.3, HUBPAD.z); hubG.add(beam);
      addLab("PLAY", HUBPAD.x, 6.4, HUBPAD.z, 5);
      const clRing = new THREE.Mesh(new THREE.RingGeometry(2.1, 2.6, 40), new THREE.MeshBasicMaterial({ color: 0xffb020, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })); clRing.rotation.x = -Math.PI / 2; clRing.position.set(-9, 0.06, -6.5); hubG.add(clRing); addLab("CLASSES", -9, 2.6, -6.5, 4);
      P = gameG; hubG.visible = true; gameG.visible = false;

      // ----- personnages (clients et autres joueurs) -----
      const mkPerson = (col, hat, skin) => {
        const g = new THREE.Group(), u = g.userData;
        const mat = (color, roughness = 0.72, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
        const cloth = mat(col), skinMat = mat(skin || 0xffd4b8), dark = mat(0x263044), sole = mat(0x202431), white = mat(0xffffff), eye = new THREE.MeshBasicMaterial({ color: 0x182033 });
        const add = (geo, material, x, y, z, parent = g) => {
          const o = new THREE.Mesh(geo, material); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o;
        };
        // Silhouette plus épaules, col et veste pour éviter l'ancien corps cylindrique uniforme.
        const torso = add(THREE.CapsuleGeometry ? new THREE.CapsuleGeometry(0.42, 0.55, 4, 10) : new THREE.CylinderGeometry(0.43, 0.5, 1.15, 18), cloth, 0, 1.16, 0);
        torso.rotation.z = Math.PI;
        add(new THREE.SphereGeometry(0.45, 18, 14), cloth, 0, 1.55, 0);
        add(new THREE.CylinderGeometry(0.16, 0.18, 0.2, 14), mat(0xf4f0e8), 0, 1.82, 0);
        u.head = add(new THREE.SphereGeometry(0.39, 24, 18), skinMat, 0, 2.12, 0.02);
        // Oreilles, yeux avec reflets, sourcils et sourire.
        for (const sx of [-1, 1]) {
          add(new THREE.SphereGeometry(0.09, 12, 10), skinMat, sx * 0.38, 2.12, 0.02);
          add(new THREE.SphereGeometry(0.065, 12, 10), eye, sx * 0.14, 2.17, 0.355);
          add(new THREE.SphereGeometry(0.022, 8, 6), white, sx * 0.14 - 0.018, 2.195, 0.376);
          add(new THREE.BoxGeometry(0.13, 0.025, 0.035), dark, sx * 0.14, 2.29, 0.35);
        }
        const smile = add(new THREE.TorusGeometry(0.105, 0.018, 6, 16, Math.PI), mat(0x9b4355), 0, 2.005, 0.365);
        smile.rotation.z = Math.PI;
        // Bras articulés, mains et manches.
        const limb = (sx, y, radius, length, material, parent = g) => {
          const pivot = new THREE.Group(); pivot.position.set(sx, y, 0); parent.add(pivot);
          add(new THREE.CylinderGeometry(radius * 0.82, radius, length, 12), material, 0, -length / 2, 0, pivot);
          add(new THREE.SphereGeometry(radius, 12, 10), material, 0, -length, 0, pivot);
          return pivot;
        };
        u.aL = limb(-0.53, 1.62, 0.13, 0.55, cloth); u.aR = limb(0.53, 1.62, 0.13, 0.55, cloth);
        add(new THREE.SphereGeometry(0.13, 12, 10), skinMat, -0.53, 0.94, 0);
        add(new THREE.SphereGeometry(0.13, 12, 10), skinMat, 0.53, 0.94, 0);
        u.lL = limb(-0.22, 0.76, 0.15, 0.58, dark); u.lR = limb(0.22, 0.76, 0.15, 0.58, dark);
        for (const sx of [-1, 1]) {
          add(new THREE.BoxGeometry(0.34, 0.16, 0.48), sole, sx * 0.22, 0.12, 0.1);
          add(new THREE.BoxGeometry(0.32, 0.12, 0.42), mat(0x59657a), sx * 0.22, 0.2, 0.08);
        }
        if (hat) {
          add(new THREE.CylinderGeometry(0.43, 0.43, 0.09, 24), mat(hat), 0, 2.48, 0);
          add(new THREE.SphereGeometry(0.34, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat(hat), 0, 2.48, 0);
          add(new THREE.SphereGeometry(0.07, 12, 8), mat(0xffe08a), 0, 2.83, 0);
        } else {
          add(new THREE.SphereGeometry(0.4, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x4a2d28), 0, 2.3, -0.035);
        }
        u.ph = 0;
        return g;
      };
      const mkCandyCar = (col) => {
        const g = new THREE.Group(), u = g.userData;
        const mat = (color, roughness = 0.35, metalness = 0.05, extra = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness, metalness }, extra));
        const paint = mat(col, 0.24, 0.12), trim = mat(0x253047, 0.5), glass = mat(0x9de8ff, 0.16, 0.08, { transparent: true, opacity: 0.76 }), chrome = mat(0xdce6f2, 0.22, 0.72), rubber = mat(0x171b25, 0.88), candy = mat(0xffe08a, 0.22);
        const add = (geo, material, x, y, z, parent = g) => { const o = new THREE.Mesh(geo, material); o.position.set(x, y, z); o.castShadow = false; o.receiveShadow = false; parent.add(o); return o; };
        // Carrosserie arrondie visuellement, bas de caisse, capot et coffre.
        add(new THREE.BoxGeometry(2.35, 0.66, 4.1), paint, 0, 0.72, 0);
        add(new THREE.BoxGeometry(2.18, 0.2, 1.12), mat(col, 0.28, 0.1), 0, 1.08, 1.42);
        add(new THREE.BoxGeometry(2.18, 0.2, 0.82), mat(col, 0.28, 0.1), 0, 1.08, -1.58);
        add(new THREE.BoxGeometry(2.46, 0.16, 3.2), trim, 0, 0.43, 0);
        // Habitacle et vitrages.
        add(new THREE.BoxGeometry(1.72, 0.76, 2.05), trim, 0, 1.32, -0.18);
        add(new THREE.BoxGeometry(1.54, 0.53, 0.055), glass, 0, 1.39, 0.86);
        add(new THREE.BoxGeometry(1.54, 0.5, 0.055), glass, 0, 1.39, -1.22);
        for (const sx of [-1, 1]) {
          add(new THREE.BoxGeometry(0.055, 0.48, 1.72), glass, sx * 0.87, 1.38, -0.18);
          add(new THREE.BoxGeometry(0.08, 0.82, 0.09), chrome, sx * 0.87, 1.31, 0.82);
          add(new THREE.BoxGeometry(0.08, 0.82, 0.09), chrome, sx * 0.87, 1.31, -1.18);
          add(new THREE.BoxGeometry(0.42, 0.17, 0.1), mat(0xfff2bd, 0.2, 0), sx * 0.78, 0.84, 2.08);
          add(new THREE.BoxGeometry(0.4, 0.16, 0.1), mat(0xff334f, 0.2, 0), sx * 0.78, 0.84, -2.08);
          add(new THREE.BoxGeometry(0.08, 0.14, 0.28), chrome, sx * 1.19, 1.08, 0.25);
        }
        add(new THREE.BoxGeometry(0.82, 0.24, 0.08), trim, 0, 0.66, 2.09);
        for (let i = 0; i < 5; i++) add(new THREE.BoxGeometry(0.09, 0.13, 0.025), chrome, -0.3 + i * 0.15, 0.67, 2.14);
        add(new THREE.BoxGeometry(2.38, 0.18, 0.2), chrome, 0, 0.47, 2.08);
        add(new THREE.BoxGeometry(2.38, 0.18, 0.2), trim, 0, 0.47, -2.08);
        // Quatre roues détaillées avec pneus, jantes et écrous.
        u.wheels = [];
        for (const x of [-1.2, 1.2]) for (const z of [-1.35, 1.35]) {
          const wheel = new THREE.Group(); wheel.position.set(x, 0.43, z); g.add(wheel); u.wheels.push(wheel);
          const tire = add(new THREE.CylinderGeometry(0.43, 0.43, 0.24, 24), rubber, 0, 0, 0, wheel); tire.rotation.z = Math.PI / 2;
          const rim = add(new THREE.CylinderGeometry(0.28, 0.28, 0.255, 24), chrome, 0, 0, 0, wheel); rim.rotation.z = Math.PI / 2;
          const hub = add(new THREE.CylinderGeometry(0.13, 0.13, 0.27, 16), candy, 0, 0, 0, wheel); hub.rotation.z = Math.PI / 2;
          for (let j = 0; j < 8; j++) {
            const a = j * Math.PI / 4;
            const spoke = add(new THREE.BoxGeometry(0.035, 0.19, 0.035), trim, 0, Math.cos(a) * 0.17, Math.sin(a) * 0.17, wheel);
            spoke.rotation.x = a;
          }
        }
        // Petit conducteur visible derrière le pare-brise.
        const driver = new THREE.Group(); driver.position.set(0, 1.08, 0.1); g.add(driver);
        add(new THREE.SphereGeometry(0.25, 18, 14), mat(0xffd4b8), 0, 0.35, 0.05, driver);
        add(new THREE.SphereGeometry(0.27, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x49302c), 0, 0.43, 0.04, driver);
        add(new THREE.BoxGeometry(0.48, 0.35, 0.24), mat(0x344c75), 0, 0.03, 0, driver);
        for (const sx of [-1, 1]) add(new THREE.SphereGeometry(0.035, 8, 6), mat(0x182033), sx * 0.09, 0.38, 0.275, driver);
        // Décoration bonbon sur le toit.
        const topper = new THREE.Group(); topper.position.set(0, 1.82, -0.15); g.add(topper);
        add(new THREE.CylinderGeometry(0.035, 0.035, 0.24, 10), chrome, 0, 0.08, 0, topper);
        add(new THREE.SphereGeometry(0.22, 18, 14), candy, 0, 0.25, 0, topper);
        add(new THREE.TorusGeometry(0.23, 0.035, 8, 20), mat(0xff4f8b), 0, 0.25, 0, topper);
        u.head = driver.children[0]; u.ph = 0;
        return g;
      };
      const swing = (u, ph, a) => { u.lL.rotation.x = Math.sin(ph) * a; u.lR.rotation.x = -Math.sin(ph) * a; u.aL.rotation.x = -Math.sin(ph) * a; u.aR.rotation.x = Math.sin(ph) * a; };
      const others = {}, custs = {}, hAn = [], anM = [];
      const anB = new THREE.MeshStandardMaterial({ color: 0x171323, roughness: 0.92 });
      const anE = new THREE.MeshBasicMaterial({ color: 0xff183c });
      const anW = new THREE.MeshStandardMaterial({ color: 0xe9d9e8, roughness: 0.5 });
      const mkAnom = () => {   // silhouette plus détaillée : longues mains, griffes, épines et visage lumineux
        const g = new THREE.Group();
        const add = (geo, material, x, y, z, parent = g) => {
          const o = new THREE.Mesh(geo, material); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o;
        };
        const core = add(new THREE.CylinderGeometry(0.32, 0.62, 2.45, 18, 1), anB, 0, 1.55, 0);
        core.rotation.z = -0.06;
        add(new THREE.SphereGeometry(0.55, 20, 16), anB, 0, 3.08, 0);
        add(new THREE.SphereGeometry(0.36, 16, 12), anB, 0, 2.75, 0.24);
        for (const sx of [-1, 1]) {
          const eye = add(new THREE.SphereGeometry(0.13, 14, 10), anE, sx * 0.2, 3.18, 0.45);
          eye.scale.set(1, 1.25, 0.55);
          add(new THREE.SphereGeometry(0.045, 10, 8), anW, sx * 0.2 - 0.025, 3.2, 0.51);
          add(new THREE.ConeGeometry(0.065, 0.2, 8), anW, sx * 0.12, 2.86, 0.53).rotation.x = Math.PI;
        }
        // Bouche sombre et dents irrégulières.
        add(new THREE.BoxGeometry(0.42, 0.13, 0.08), new THREE.MeshBasicMaterial({ color: 0x05030a }), 0, 2.91, 0.49);
        for (let i = 0; i < 5; i++) add(new THREE.ConeGeometry(0.035, 0.12 + (i % 2) * 0.04, 6), anW, -0.16 + i * 0.08, 2.9, 0.55);
        // Épaules, bras articulés et doigts effilés.
        const arm = (sx) => {
          const pivot = new THREE.Group(); pivot.position.set(sx * 0.55, 2.55, 0); g.add(pivot);
          const upper = add(new THREE.CylinderGeometry(0.13, 0.2, 1.0, 12), anB, sx * 0.12, -0.5, 0, pivot);
          upper.rotation.z = sx * -0.12;
          const fore = add(new THREE.CylinderGeometry(0.08, 0.14, 0.95, 12), anB, sx * 0.18, -1.35, 0.02, pivot);
          fore.rotation.z = sx * -0.22;
          add(new THREE.SphereGeometry(0.17, 12, 10), anB, sx * 0.2, -1.88, 0.03, pivot);
          for (let j = 0; j < 4; j++) {
            const finger = add(new THREE.CylinderGeometry(0.025, 0.065, 0.42, 8), anB, sx * (0.02 + j * 0.09), -2.12, 0.12, pivot);
            finger.rotation.z = sx * (j - 1.5) * 0.12;
            add(new THREE.ConeGeometry(0.035, 0.18, 7), anW, sx * (0.02 + j * 0.09), -2.39, 0.12, pivot);
          }
          return pivot;
        };
        const aL = arm(-1), aR = arm(1);
        // Épines dorsales irrégulières.
        for (let i = 0; i < 7; i++) {
          const y = 1.0 + i * 0.34;
          const spike = add(new THREE.ConeGeometry(0.13, 0.48 + (i % 3) * 0.12, 8), anB, 0, y, -0.48);
          spike.rotation.x = -Math.PI / 2.5;
        }
        const l = label("ANOMALIE", "#ff4d4d", 3.2); l.position.y = 4.55; g.add(l); g.scale.setScalar(1.12);
        return { g, l, aL, aR, ph: Math.random() * 6 };
      };

      // ----- mains + plateau (vue FPS) -----
      const vm = new THREE.Group(); vmScene.add(vm); const NSLOT = 28, items = [];
      { const sleeve = me.color || "#ff6fb5", skin = new THREE.MeshLambertMaterial({ color: 0xffd9b3 }), sl = new THREE.MeshLambertMaterial({ color: sleeve });
        for (const sx of [-1, 1]) { const a = new THREE.Group(); a.rotation.order = "YXZ"; a.position.set(sx * 0.5, -0.58, -0.3); a.rotation.set(0.5, sx * 0.32, 0); const s = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.17, 0.6), sl); s.position.z = -0.3; a.add(s); const h = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.12, 0.17), skin); h.position.z = -0.66; a.add(h); vm.add(a); }
        const tray = new THREE.Group(); tray.position.set(0, -0.38, -0.72); tray.rotation.x = 0.14; vm.add(tray); const wd = new THREE.MeshLambertMaterial({ color: 0xc98a4b });
        const tb = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wd); m.position.set(x, y, z); tray.add(m); };
        tb(0.96, 0.04, 0.58, 0, 0, 0); tb(0.96, 0.07, 0.04, 0, 0.04, 0.29); tb(0.96, 0.07, 0.04, 0, 0.04, -0.29); tb(0.04, 0.07, 0.58, 0.48, 0.04, 0); tb(0.04, 0.07, 0.58, -0.48, 0.04, 0);
        const cm = new THREE.MeshLambertMaterial({ color: 0xffffff }), bm = new THREE.MeshLambertMaterial({ color: 0xff3d8b });
        for (let i = 0; i < NSLOT; i++) { const g = new THREE.Group(), cb = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), cm), bl = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), bm.clone()); g.add(cb, bl); g.position.set(((i % 7) - 3) * 0.12, 0.09, (Math.floor(i / 7) - 1.5) * 0.12); g.visible = false; tray.add(g); items.push({ g, cb, bl }); }
        // Plateau avec bordure et poignée visibles à la première personne.
        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.28,0.07,0.12), new THREE.MeshStandardMaterial({ color: 0x8c572e, roughness: 0.6 }));
        handle.position.set(0,-0.01,-0.36); tray.add(handle);
        const trim = new THREE.Mesh(new THREE.BoxGeometry(1.02,0.035,0.64), new THREE.MeshStandardMaterial({ color: 0xe7b978, roughness: 0.55 }));
        trim.position.y = 0.055; tray.add(trim);
        vm.userData.tray = tray; }
      let vS = -1, vK = -1, vY = -1; const CC2 = [0xff3d8b, 0x7ee8fa, 0xffd166, 0xb28bff, 0x7dff9a];
      const setVM = (s, y, k) => { if (s === vS && k === vK && y === vY) return; vS = s; vK = k; vY = y; items.forEach((it, i) => { if (i < s) { it.g.visible = true; it.cb.visible = true; it.bl.visible = false; } else if (i < s + y) { it.g.visible = true; it.cb.visible = false; it.bl.visible = true; it.bl.material.color.setHex(0xffa530); } else if (i < s + y + k) { it.g.visible = true; it.cb.visible = false; it.bl.visible = true; it.bl.material.color.setHex(CC2[i % 5]); } else it.g.visible = false; }); };

      // ----- particules et textes flottants -----
      const parts = [], floats = [], pgeo = new THREE.BoxGeometry(0.16, 0.16, 0.16), pm = {};
      const burst = (x, y, z, col, n, sp, up) => { const m0 = pm[col] || (pm[col] = new THREE.MeshBasicMaterial({ color: col })); for (let i = 0; i < n && parts.length < 160; i++) { const m = new THREE.Mesh(pgeo, m0); m.position.set(x, y, z); scene.add(m); parts.push({ m, vx: (Math.random() - 0.5) * sp, vy: Math.random() * sp * 0.6 + (up || 2), vz: (Math.random() - 0.5) * sp, life: 0.7 + Math.random() * 0.4, max: 1 }); } };
      const floatText = (txt, col, x, y, z, sc) => { const s = label(txt, col, sc || 3); s.position.set(x, y, z); scene.add(s); floats.push({ s, life: 1.2 }); };

      const pos = { x: 0, z: 5 }, vel = { x: 0, z: 0 }; let hAnT = 0, hitF = 0, invul = 0, stun = 0, tAlarm = 0, lastVig = 0, lastNight = false, pileF = 1, pileR = 8.5, sugar = 0, syrup = 0, candy = 0, cls = CLS[0], lastBig = "", clLatch = true, tCaul = 0, lastSend = 0, tPile = 0, tMach = 0, tServe = 0, last = performance.now(), ended = false, lastPh = null, padLatch = true, checked = false, endTimer = 0, time = 0, bob = 0, kickY = 0, kickZ = 0, lastYaw = 0, yawV = 0, lastHud = "", lastCap = "", lastHint = "", lastAl = "";
      const lv = (k) => (bu[k] || 0) + (my.u[k] || 0) + (cls[5][k] || 0) + (morning[k] || 0);   // améliorations achetées + bonus permanents + choix du matin
      const setPhase = (ph) => {
        lastPh = ph; hubG.visible = ph === "hub"; gameG.visible = ph === "play"; ended = false; sugar = syrup = candy = 0; earned = 0; money = 0; myTot = 0; seenInit = false; for (const k in bu) delete bu[k]; for (const k in seen) delete seen[k];
        for (const k in custs) { gameG.remove(custs[k].g); disposeGroup(custs[k].g); killLabel(custs[k].l); delete custs[k]; }
        big.textContent = ""; closePanels(); clearTimeout(endTimer); pos.x = 0; pos.z = ph === "hub" ? 2 : 5; vel.x = vel.z = 0; yaw = pitch = 0; padLatch = true; clLatch = true; hAn.length = 0; while (anM.length) { const m = anM.pop(); gameG.remove(m.g); killLabel(m.l); } hitF = invul = stun = 0; clBtn.style.display = ph === "hub" ? "block" : "none"; upBtn.style.display = ph === "play" ? "block" : "none"; shBtn.style.display = ph === "hub" ? "block" : "none"; quitBtn.style.display = ph === "play" ? "block" : "none"; quitBtn.textContent = isHost() ? "Retour au hub" : "Quitter"; lastHint = lastCap = lastHud = ""; perkPan.style.display = "none"; if (ph === "hub") { morning = {}; morningDay = 1; perkOfferDay = 1; perkSubKey = ""; }
      };
      const back = () => { if (!dead && isHost()) { env.remove(env.R(`games/${c}/an`)).catch(() => { }); env.set(env.R(`games/${c}/state`), { phase: "hub", m: 0, tot: 0 }).catch(() => { }); } };   // tout est remis à zéro : rien n'est gardé d'une partie à l'autre
      const solid = (ph) => {   // le sucre et la machine sont solides
        if (ph !== "play") return;
        { const wz = pos.z - WALLZ; if (Math.abs(wz) < 0.75 && Math.abs(pos.x) > DOORX - 0.15) pos.z = WALLZ + (wz < 0 ? -0.75 : 0.75); }   // le mur du fond (sauf la porte)
        let dx = pos.x - PILE.x, dz = pos.z - PILE.z, d = Math.hypot(dx, dz); if (d < pileR) { if (d < 0.01) { dx = 0; dz = 1; d = 1; } pos.x = PILE.x + dx / d * pileR; pos.z = PILE.z + dz / d * pileR; }
        { const cx = pos.x - CAUL.x, cz = pos.z - CAUL.z, cd = Math.hypot(cx, cz); if (cd < 1.9) { const k = cd < 0.01 ? 0 : 1 / cd; pos.x = CAUL.x + (cd < 0.01 ? 1.9 : cx * k * 1.9); pos.z = CAUL.z + (cd < 0.01 ? 0 : cz * k * 1.9); } }
        const hx = 2.6, hz = 2.1, ex = pos.x - MACH.x, ez = pos.z - MACH.z; if (Math.abs(ex) < hx && Math.abs(ez) < hz) { if (hx - Math.abs(ex) < hz - Math.abs(ez)) pos.x = MACH.x + (ex < 0 ? -hx : hx); else pos.z = MACH.z + (ez < 0 ? -hz : hz); }
      };
      const dAng = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
      const capHtml = (s, y, k, cap) => { let h = ""; for (let i = 0; i < cap; i++) h += `<i style="display:inline-block;width:17px;height:17px;border-radius:${i < s ? "4px" : "50%"};background:${i < s ? "#fff" : i < s + y ? "#ffa530" : i < s + y + k ? "#ff3d8b" : "#ffffff33"};margin:0 2px;box-shadow:inset 0 -3px 0 #0004"></i>`; return h; };
      const pill = (h) => `<span style="background:#0008;padding:5px 12px;border-radius:999px">${h}</span>`;

      const frame = (nowP) => {
        if (dead) return; raf = requestAnimationFrame(frame);
        const dt = Math.min(0.05, (nowP - last) / 1000); last = nowP; time += dt;
        cls = CLS[my.cls] || CLS[0]; const ph = S.phase; if (ph !== lastPh) setPhase(ph);
        const now = Date.now(), T = ph === "play" ? now - S.t0 : -1, play = ph === "play" && T >= 0, Tc = play ? T % CYC : 0, dayN = play ? Math.floor(T / CYC) + 1 : 1,
          nfv = !play ? 0 : Tc < DAYMS - NRAMP ? 0 : Tc < DAYMS ? (Tc - (DAYMS - NRAMP)) / NRAMP : Tc < CYC - NRAMP ? 1 : 1 - (Tc - (CYC - NRAMP)) / NRAMP,   // 0 = plein jour, 1 = pleine nuit
          night = play && Tc >= DAYMS && Tc < CYC - NRAMP, dusk = play && Tc >= DAYMS - NRAMP && Tc < DAYMS;   // night : les anomalies rôdent ; dusk : le soir tombe
        if (ph === "play" && play && dayN > 1 && dayN > morningDay && perkPan.style.display !== "flex") openMorningBonus(dayN);
        const lob = env.getLobby() || {}, pl = lob.players || {}; hostSeen = lob.host === me.uid; const nPl = Object.keys(pl).length;
        if (!checked && gotState) {   // vérifications à l'arrivée : partie complète / réservée aux amis
          checked = true;
          if (lob.host !== me.uid) {
            if (nPl > (ph === "play" ? S.sz : 4)) { env.toast("Cette partie est complète"); env.leave(); }
            else if (lob.opts && lob.opts.fo) env.get(env.R(`friends/${me.uid}/${lob.host}`)).then((sn) => { if (!sn.exists()) { env.toast("Partie réservée aux amis du chef de groupe"); env.leave(); } }).catch(() => { });
          }
        }
        // déplacement : relatif à la direction du regard
        let ix = jx + ((keys.has("d") || keys.has("arrowright")) ? 1 : 0) - ((keys.has("q") || keys.has("a") || keys.has("arrowleft")) ? 1 : 0);
        let iz = jz + ((keys.has("s") || keys.has("arrowdown")) ? 1 : 0) - ((keys.has("z") || keys.has("w") || keys.has("arrowup")) ? 1 : 0);
        const il = Math.hypot(ix, iz); if (il > 1) { ix /= il; iz /= il; }
        const B = ph === "hub" ? HB : BOUND, spd = 8 * (1 + 0.12 * lv("v")), canMove = (ph === "hub" || T >= -LEAD) && now >= stun && !panelOpen();
        const sy = Math.sin(yaw), cy = Math.cos(yaw); let tx = 0, tz = 0; if (canMove && il > 0.05) { tx = (ix * cy + iz * sy) * spd; tz = (-ix * sy + iz * cy) * spd; }
        const sm = Math.min(1, dt * 14); vel.x += (tx - vel.x) * sm; vel.z += (tz - vel.z) * sm;
        pos.x = Math.max(B.x0, Math.min(B.x1, pos.x + vel.x * dt)); pos.z = Math.max(B.z0, Math.min(B.z1, pos.z + vel.z * dt)); solid(ph);
        const sp = Math.hypot(vel.x, vel.z); bob += dt * sp * 1.25;
        const cap = CAP + 2 * lv("b");
        // clients actifs
        const act = []; let lost = 0, sold = 0, shown = {}; const served = [];
        if (ph === "play") for (let i = 0; i < ARR.length && ARR[i] <= T; i++) {
          const d = (S.c && S.c[i] && S.c[i].d) || 0, rem = want(i) - d; sold += d;
          if (d > (seen[i] || 0)) {   // chaque client servi (par n'importe qui) rapporte de l'argent à TOUT le monde, selon les boosts de chacun
            if (seenInit) { const g = Math.round(PRICE * (1 + Math.max(0, 1 - (T - ARR[i]) / PAT)) * (1 + 0.15 * lv("money"))) * (d - (seen[i] || 0)); money += g; myTot += g; served.push({ i, g }); }
            seen[i] = d;
          }
          if (rem > 0) { if (T >= ARR[i] + PAT) lost++; else act.push({ i, rem }); }
        }
        if (ph === "play" && gotState) seenInit = true;
        const inCaul = Math.hypot(pos.x - CAUL.x, pos.z - CAUL.z) < CAUL.r, inPile = Math.hypot(pos.x - PILE.x, pos.z - PILE.z) < pileR + 2.4, inMach = Math.hypot(pos.x - MACH.x, pos.z - MACH.z) < MACH.r, inServe = pos.z > 4.6 && Math.abs(pos.x) < 8;
        const pileN = ph === "play" ? Math.max(0, Math.min(PMAX, PMAX + PREFILL * Math.max(0, T) / 1000 - (S.pt || 0))) : PMAX;   // stock partagé : refill continu moins tout ce que l'équipe a pris
        const pfx = PILE.x - pos.x, pfz = PILE.z - pos.z, pfd = Math.hypot(pfx, pfz) || 1, facing = (-Math.sin(yaw) * pfx - Math.cos(yaw) * pfz) / pfd > 0.45;
        const wp = wantPick; wantPick = 0;
        if (play) {
          if (wp && inPile && facing && now - tPile > 110) {   // il faut CLIQUER pour prendre du sucre
            const tot = sugar + syrup + candy, room = cap - tot, avail = Math.floor(pileN + 1e-6);
            if (room <= 0) { pop("Sac plein !", "#ffd166"); tPile = now; }
            else if (avail < 1) { pop("Tas vide… patiente", "#ffd166"); tPile = now; sfx(160, 0.12, "sawtooth", 0.03); }
            else {
              const n = Math.min(1 + Math.floor(lv("p") / 2), room, avail);   // « Ramassage » : plus de sucre par clic
              sugar += n; tPile = now; kickY = 0.07; kickZ = -0.12; sfx(480 + sugar * 40, 0.07, "triangle", 0.05);
              env.update(env.R(`games/${c}/state`), { pt: env.increment(n) }).catch(() => { });
              const fx = -Math.sin(yaw), fz = -Math.cos(yaw); burst(PILE.x - (PILE.x - pos.x) / pfd * (pileR * 0.9), 1.8, PILE.z - (PILE.z - pos.z) / pfd * (pileR * 0.9), 0xffffff, 4 + n * 2, 3, 2); burst(pos.x + fx * 1.3, 1.1, pos.z + fz * 1.3, 0xffffff, 3, 2, 1.5);
            }
          }
          if (inCaul && sugar > 0 && now - tCaul > 300 / (1 + 0.35 * lv("m"))) { sugar--; syrup++; tCaul = now; kickY = 0.04; sfx(200, 0.16, "sawtooth", 0.03, 330); burst(CAUL.x, 2.2, CAUL.z, 0xffa530, 5, 2.5, 3); }
          if (inMach && syrup > 0 && now - tMach > 330 / (1 + 0.35 * lv("m"))) { syrup--; candy++; tMach = now; kickY = 0.04; sfx(320, 0.14, "square", 0.035, 640); burst(MACH.x, 1.3, MACH.z + 2.4, CC2[candy % 5], 7, 3.5, 3); }
          if (inServe && candy > 0 && act.length && now - tServe > 320) {
            const f = act[0], frac = 1 - (T - ARR[f.i]) / PAT;
            tServe = now; candy--; f.rem--; kickZ = -0.3; kickY = 0.02;
            env.update(env.R(`games/${c}/state`), { [`c/${f.i}/d`]: env.increment(1) }).catch(() => { });
            const base = 1 + (frac > 0.6 ? 1 : 0), n = Math.floor(base * (1 + 0.25 * (my.u.g || 0)) + Math.random());   // gemmes : plus si on sert vite
            if (n > 0) { earned += n; my.g += n; pop("+" + n + " " + gemI(26), "#ff8aa5"); env.update(env.R(`users/${me.uid}/candy`), { g: env.increment(n) }).catch(() => { }); }
          }
        }
        if (ph === "hub") {   // cercle CLASSES
          if (Math.hypot(pos.x + 9, pos.z + 6.5) >= 2.6) clLatch = false; else if (!clLatch) { clLatch = true; openCl(); }
        }
        if (ph === "hub") {   // plateforme PLAY : le chef de groupe choisit le mode
          if (Math.hypot(pos.x - HUBPAD.x, pos.z - HUBPAD.z) >= HUBPAD.r) padLatch = false;
          else if (!padLatch) { padLatch = true; if (isHost()) openNew(); else env.toast("Le chef de groupe choisit le mode de jeu"); }
        }
        // ciel / lumières : jour → nuit
        { const k = nfv; if (k < 0.5) tmpC.lerpColors(dayC, duskC, k * 2); else tmpC.lerpColors(duskC, nightC, (k - 0.5) * 2); scene.background.copy(tmpC); scene.fog.color.copy(tmpC); skyM.material.color.setScalar(1 - 0.92 * k); cmat.color.setScalar(1 - 0.88 * k);
          sunM.visible = glowM.visible = k < 0.5; moonM.visible = k > 0.4; stars.material.opacity = k; sun.intensity = 0.8 - 0.68 * k; hemi.intensity = 0.85 - 0.58 * k; lamps.forEach((l) => { l.intensity = k * 1.3; });
          if (night && !lastNight) { sfx(220, 0.8, "sawtooth", 0.05, 90); } else if (!night && lastNight) { sfx(520, 0.5, "triangle", 0.05, 880); later(() => sfx(880, 0.6, "triangle", 0.05, 1320), 200); } lastNight = night; }
        // animations du décor
        const mAct = now - tMach < 450; swirlG.rotation.y += dt * (mAct ? 6 : 1.2); glass.scale.y += (1 - glass.scale.y) * 0.2; if (mAct) glass.scale.y = 1.06;
        gears.forEach((g, i) => g.rotateY(dt * (mAct ? 5 : 0.6) * (i ? -1 : 1))); beltT.offset.y -= dt * (mAct ? 1.4 : 0.15);
        mlights.forEach((l, i) => l.material.color.setHex(mAct ? [0xff4f4f, 0x4fff7a, 0x4fc3ff][(Math.floor(time * 8) + i) % 3] : [0xff4f4f, 0x4fff7a, 0x4fc3ff][i]));
        sparks.forEach((s) => { const u = s.userData; u.a += dt * u.sp; s.position.set(Math.cos(u.a) * u.r, u.y + Math.sin(time * 2 + u.a) * 0.4, Math.sin(u.a) * u.r); s.rotation.y += dt * 3; s.rotation.x += dt * 2; });
        const pulse = 0.22 + 0.12 * Math.sin(time * 3.2); const fT = pileN / PMAX; pileF += (fT - pileF) * Math.min(1, dt * 6); const pxz = 0.4 + 0.6 * Math.sqrt(pileF), py = 0.12 + 0.88 * pileF; pile.scale.set(pxz * BIG, py * BIG, pxz * BIG); pileR = (1.3 + 2.4 * pxz) * BIG; zPile.scale.set(pileR + 2.4, pileR + 2.4, 1); pileLab.position.y = 4.6 * py * BIG + 2.5; setLabel(pileLab, "SUCRE " + Math.floor(pileN) + "/" + PMAX); zCaul.material.opacity = inCaul ? 0.6 : pulse; const cA = now - tCaul < 450; syrupTop.position.y = 1.95 + Math.sin(time * (cA ? 14 : 3)) * (cA ? 0.05 : 0.015); bubbles.forEach((b, i) => { const u = b.userData; u.t = (u.t + dt * (cA ? 1.6 : 0.5)) % 1; b.position.set(CAUL.x + u.x * (0.6 + u.t * 0.2), 2 + u.t * (cA ? 1.2 : 0.5), CAUL.z + u.z * (0.6 + u.t * 0.2)); b.scale.setScalar(Math.max(0.01, 1 - u.t)); }); flame.scale.y = 1 + Math.sin(time * 18) * 0.2; zPile.material.opacity = inPile ? 0.55 : pulse; zMach.material.opacity = inMach ? 0.6 : pulse; zServe.material.opacity = inServe ? 0.5 : pulse * 0.8;
        rim.rotation.z += dt; beam.material.opacity = 0.18 + 0.07 * Math.sin(time * 2); clouds.rotation.y += dt * 0.004;
        // clients
        act.slice(0, 7).forEach((a, k) => {
          shown[a.i] = 1; let o = custs[a.i];
          if (!o) { const col = new THREE.Color().setHSL(hash(a.i + 99), 0.6, 0.6), skin = [0xffd4b8, 0xf0bd91, 0xc98d68, 0x8d5b45][a.i % 4], hat = [0xff4f8b, 0x35c7e8, 0xffb020, 0x9b6bff, 0x4cc34f][a.i % 5], g = mkPerson(col.getHex(), hat, skin), l = label("", "#ffe14d", 2.8); g.position.set(-9 + k * 3.2, 0, 26); l.position.y = 3.65; g.add(l); gameG.add(g); const bg = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.2, 0.08), new THREE.MeshBasicMaterial({ color: 0x1a1a2e })), fl = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.13, 0.1), new THREE.MeshBasicMaterial({ color: 0x4cc34f })); bg.position.y = fl.position.y = 3.15; g.add(bg, fl); o = custs[a.i] = { g, l, fl, ph: 0 }; }
          const nx = -9 + k * 3.2, dz = CUSTZ - o.g.position.z; o.g.position.x += (nx - o.g.position.x) * Math.min(1, dt * 4); o.g.position.z += dz * Math.min(1, dt * 3);
          const moving = Math.abs(dz) > 0.25 || Math.abs(nx - o.g.position.x) > 0.25; if (moving) { o.ph += dt * 9; swing(o.g.userData, o.ph, 0.6);  } else swing(o.g.userData, 0, 0);
          o.g.position.y = moving ? Math.abs(Math.sin(o.ph)) * 0.08 : 0; o.g.rotation.y = Math.PI; setLabel(o.l, "🍬x" + a.rem);
          const fr = Math.max(0, 1 - (T - ARR[a.i]) / PAT); o.g.userData.head.material.color.setHSL(0.09 * fr + 0.01 * (1 - fr), 0.5, 0.75);
          o.fl.scale.x = Math.max(0.01, fr); o.fl.position.x = -(1 - fr) * 0.7; o.fl.material.color.setHSL(fr * 0.33, 0.8, 0.5);
        });
        for (const k in custs) if (!shown[k]) { gameG.remove(custs[k].g); disposeGroup(custs[k].g); killLabel(custs[k].l); delete custs[k]; }
        served.forEach((sv) => { const o = custs[sv.i], x = o ? o.g.position.x : 0, z = o ? o.g.position.z : CUSTZ; floatText("+" + sv.g + " $", "#7dff9a", x, 3.8, z, 3); burst(x, 2.4, z, 0xffd166, 8, 3, 3); if (seenInit) { sfx(880, 0.09, "square", 0.04); later(() => sfx(1320, 0.18, "square", 0.04), 90); } });
        // anomalies de la nuit : le chef de groupe les simule, tout le monde les voit, les dégâts sont locaux
        if (night && isHost()) {
          const nA = Math.min(1 + (S.sz >= 4 ? 2 : S.sz >= 2 ? 1 : 0) + Math.floor((dayN - 1) / 2), 1 + Math.floor((Tc - DAYMS) / 20000));   // plus d'anomalies au fil des nuits
          while (hAn.length < nA) hAn.push({ x: hAn.length % 2 ? -9 : 9, z: -39, wx: 0, wz: -28 });
          const tg = []; if (pos.z < WALLZ - 0.5) tg.push(pos); for (const u in S.p || {}) { if (u === me.uid || !pl[u]) continue; const q = S.p[u]; if (q && q.z < WALLZ - 0.5) tg.push(q); }
          hAn.forEach((a) => {
            let best = null, bd = 42; tg.forEach((q) => { const d = Math.hypot(q.x - a.x, q.z - a.z); if (d < bd) { bd = d; best = q; } });
            let tx, tz, sp2; if (best) { tx = best.x; tz = best.z; sp2 = 5.6; } else { if (Math.hypot(a.wx - a.x, a.wz - a.z) < 1.5) { a.wx = (Math.random() - 0.5) * 24; a.wz = -18 - Math.random() * 18; } tx = a.wx; tz = a.wz; sp2 = 2.4; }
            const dx = tx - a.x, dz = tz - a.z, dd = Math.hypot(dx, dz) || 1; if (dd > 0.3) { a.x += dx / dd * sp2 * dt; a.z += dz / dd * sp2 * dt; }
            a.x = Math.max(-15, Math.min(15, a.x)); a.z = Math.max(-40, Math.min(WALLZ - 1.2, a.z));
            const px = a.x - PILE.x, pz = a.z - PILE.z, pd2 = Math.hypot(px, pz); if (pd2 < pileR + 0.8) { const k = (pileR + 0.8) / (pd2 || 1); a.x = PILE.x + (pd2 < 0.01 ? 1 : px) * k; a.z = PILE.z + (pd2 < 0.01 ? 0 : pz) * k; }
          });
          if (now - hAnT > 140) { hAnT = now; env.set(env.R(`games/${c}/an`), { t0: S.t0, a: hAn.map((a) => ({ x: +a.x.toFixed(1), z: +a.z.toFixed(1) })) }).catch(() => { }); }
        } else if (!night && hAn.length && isHost()) { hAn.length = 0; env.remove(env.R(`games/${c}/an`)).catch(() => { }); }   // le jour se lève : les anomalies disparaissent
        const anList = night && S.an && S.an.t0 === S.t0 ? (Array.isArray(S.an.a) ? S.an.a : Object.values(S.an.a || {})).filter(Boolean) : [];
        const outside = ph === "play" && pos.z < WALLZ - 0.5;   // dehors = derrière le mur de la cuisine (la porte compte comme à l'abri)
        let nearD = 99, nearM = null;
        anList.forEach((a, i) => {
          let m = anM[i]; if (!m) { m = anM[i] = mkAnom(); m.g.position.set(a.x, 0, a.z); gameG.add(m.g); }
          const dx = a.x - m.g.position.x, dz = a.z - m.g.position.z, mv = Math.hypot(dx, dz);
          m.g.position.x += dx * Math.min(1, dt * 7); m.g.position.z += dz * Math.min(1, dt * 7);
          if (mv > 0.05) m.g.rotation.y += dAng(m.g.rotation.y, Math.atan2(dx, dz)) * Math.min(1, dt * 6);
          m.ph += dt * (mv > 0.05 ? 7 : 2); m.aL.rotation.x = Math.sin(m.ph) * 0.5 - 0.3; m.aR.rotation.x = -Math.sin(m.ph) * 0.5 - 0.3; m.g.position.y = Math.abs(Math.sin(m.ph)) * (mv > 0.05 ? 0.12 : 0.03);
          const d = Math.hypot(m.g.position.x - pos.x, m.g.position.z - pos.z); if (d < nearD) { nearD = d; nearM = m; }
        });
        while (anM.length > anList.length) { const m = anM.pop(); gameG.remove(m.g); killLabel(m.l); }
        if (play && night && outside && nearM && nearD < 1.7 && now > invul) {   // les anomalies n'attaquent QUE si on est dehors   // attrapé : sac perdu, recul, étourdi
          invul = now + 4000; stun = now + 1000; hitF = 1; sugar = syrup = candy = 0; const kx = pos.x - nearM.g.position.x, kz = pos.z - nearM.g.position.z, kd = Math.hypot(kx, kz) || 1; vel.x = kx / kd * 16; vel.z = kz / kd * 16;
          pop("🩸 Une anomalie t'a attrapé ! Sac perdu", "#ff6b6b"); sfx(130, 0.45, "sawtooth", 0.07, 45); burst(pos.x, 1.2, pos.z, 0xff2040, 14, 5, 3);
        }
        const dgr = outside && nearD < 22 ? 1 - nearD / 22 : 0; hitF = Math.max(0, hitF - dt * 1.2);
        const vo = Math.min(0.85, dgr * 0.5 * (0.75 + 0.25 * Math.sin(time * 9)) + hitF * 0.6 + (night && outside ? 0.2 : 0)); if (Math.abs(vo - lastVig) > 0.02) { lastVig = vo; vig.style.opacity = vo; }
        if (dgr > 0.55 && now - tAlarm > 800) { tAlarm = now; sfx(110 + dgr * 60, 0.25, "sawtooth", 0.03, 70); }
        // autres joueurs
        for (const u in S.p || {}) {
          if (u === me.uid || !pl[u]) continue; const p = S.p[u]; let o = others[u];
          if (!o) { o = others[u] = { g: mkPerson(pl[u].color || "#6fb5ff", 0xff9966), l: label(pl[u].name || "", "#fff", 3.4), k: label("", "#ffe14d", 2.6), ph: 0 }; o.l.position.y = 3.35; o.k.position.y = 2.95; o.g.add(o.l, o.k); o.g.position.set(p.x, 0, p.z); scene.add(o.g); }
          const dx = p.x - o.g.position.x, dz = p.z - o.g.position.z, mv = Math.hypot(dx, dz);
          const ty = p.r != null ? p.r + Math.PI : (mv > 0.05 ? Math.atan2(dx, dz) : o.g.rotation.y); o.g.rotation.y += dAng(o.g.rotation.y, ty) * Math.min(1, dt * 10);
          o.g.position.x += dx * Math.min(1, dt * 8); o.g.position.z += dz * Math.min(1, dt * 8);
          if (mv > 0.04) { o.ph += dt * 10; swing(o.g.userData, o.ph, 0.7); } else swing(o.g.userData, 0, 0);
          setLabel(o.k, (p.s ? p.s + "s " : "") + (p.y ? p.y + "🍯 " : "") + (p.k ? p.k + "b" : "") || " ");
        }
        for (const u in others) if (!pl[u] || !(S.p && S.p[u])) { scene.remove(others[u].g); killLabel(others[u].l); killLabel(others[u].k); delete others[u]; }
        if (now - lastSend > 130) { lastSend = now; env.set(env.R(`games/${c}/p/${me.uid}`), { x: +pos.x.toFixed(2), z: +pos.z.toFixed(2), r: +yaw.toFixed(2), s: sugar, y: syrup, k: candy }).catch(() => { }); }
        // particules / textes flottants
        for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.life -= dt; p.vy -= 9 * dt; p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt; p.m.position.z += p.vz * dt; p.m.scale.setScalar(Math.max(0.01, p.life / 0.9)); if (p.life <= 0 || p.m.position.y < 0) { scene.remove(p.m); parts.splice(i, 1); } }
        for (let i = floats.length - 1; i >= 0; i--) { const f = floats[i]; f.life -= dt; f.s.position.y += dt * 1.6; f.s.material.opacity = Math.min(1, f.life / 0.5); if (f.life <= 0) { scene.remove(f.s); killLabel(f.s); floats.splice(i, 1); } }
        // caméra FPS + mains
        yawV += (dAng(lastYaw, yaw) / Math.max(dt, 0.001) - yawV) * Math.min(1, dt * 8); lastYaw = yaw;
        const bobA = Math.min(1, sp / 8);
        cam.position.set(pos.x, 1.7 + Math.sin(bob * 2) * 0.05 * bobA, pos.z); cam.rotation.set(pitch, yaw, Math.sin(bob) * 0.006 * bobA);
        kickY *= Math.pow(0.001, dt); kickZ *= Math.pow(0.001, dt);
        vm.position.set(Math.sin(bob) * 0.012 * bobA, Math.sin(bob * 2) * 0.014 * bobA - kickY, kickZ); vm.rotation.set(Math.max(-0.3, Math.min(0.3, -pitch * 0.15)), 0, Math.max(-0.08, Math.min(0.08, yawV * 0.02)));
        setVM(sugar, syrup, candy);
        dome.position.set(pos.x, 0, pos.z);
        // HUD
                const hs = ph === "hub" ? pill(`${gemI(16)} ${my.g}`) + pill(`<span style="color:${cls[4]}">${cls[1]} ${cls[0]}</span>`) + pill(`Hub · ${nPl} joueur${nPl > 1 ? "s" : ""} dans le groupe`) + pill(isHost() ? "Marche sur la plateforme PLAY" : "Le chef de groupe lance la partie")
          : pill(`${gemI(16)} ${my.g}`) + pill(`<span style="color:${cls[4]}">${cls[1]} ${cls[0]}</span>`) + pill(`💰 ${money} $`) + pill(T < 0 ? "Départ…" : `<span style="${night ? "color:#c9b8ff" : dusk ? "color:#ffb36b" : ""}">${nfv > 0.5 ? "🌙" : "☀️"} ${clockTxt(Tc)}</span> · Jour ${dayN}`) + pill(`Vendus ${sold}`) + pill(`Perdus ${lost}`) + (night ? pill("🌙 Nuit : reste à l'abri") : dusk ? pill("🌅 Le soir tombe") : "");
        if (hs !== lastHud) { hud.innerHTML = hs; lastHud = hs; }
        const cs = ph === "play" ? `Sac ${sugar + syrup + candy}/${cap}<br>${capHtml(sugar, syrup, candy, cap)}` : ""; if (cs !== lastCap) { capEl.innerHTML = cs; lastCap = cs; }
        let hint = "", tgt = null;
        if (ph === "play" && T >= 0) {
          const tot = sugar + syrup + candy;
          if (inPile && tot >= cap) hint = "Sac plein !"; else if (inPile && pileN < 1) hint = "Tas vide… il se remplit doucement"; else if (inPile) hint = facing ? (touchy ? "Touche pour prendre du sucre" : "Clique pour prendre du sucre") : "Regarde le tas de sucre"; else if (inCaul && sugar > 0) hint = "Cuisson du sirop…"; else if (inMach && syrup > 0) hint = "Moulage des bonbons…"; else if (inServe && candy > 0) hint = act.length ? "Service !" : "Aucun client pour l'instant"; else if (tot === 0) hint = night ? "🌙 Nuit : prudence dehors, le sucre est derrière la porte du fond" : "Sors par la porte du fond pour chercher du sucre";
          else if (sugar > 0) hint = "Fais cuire le sucre au chaudron"; else if (syrup > 0) hint = "Apporte le sirop à la machine"; else hint = "Sers les clients au comptoir";
          tgt = tot === 0 ? PILE : sugar > 0 ? CAUL : syrup > 0 ? MACH : { x: 0, z: 7 };
          if (tot < cap && sugar === 0 && syrup === 0 && candy > 0 && act.length === 0) tgt = PILE;
        } else if (ph === "hub" && isHost()) { hint = "Marche sur PLAY pour commencer"; tgt = HUBPAD; }
        if (night && outside && nearD < 18) hint = "⚠️ Anomalie ! Cours te mettre à l'abri dans la cuisine";
        if (outside && (night || dusk)) tgt = { x: 0, z: WALLZ };   // dehors la nuit / au crépuscule : la flèche montre la porte de la cuisine
        { const al = outside && night && nearD < 24 ? `RUN INSIDE!<div style="font-size:18px">Rentre dans la cuisine !</div>` : outside && dusk ? `<span style="color:#ffb36b">🌅 Le soir tombe</span><div style="font-size:18px;color:#fff">Rentre avant la nuit !</div>` : outside && night ? `<span style="font-size:26px">🌙 Nuit : les anomalies rôdent</span>` : ""; if (al !== lastAl) { alertEl.innerHTML = al; lastAl = al; } alertEl.style.opacity = al ? 0.78 + 0.22 * Math.sin(time * 8) : 0; }
        if (tgt && ph === "play") { if (tgt.z < WALLZ - 1 && pos.z > WALLZ + 1) tgt = { x: 0, z: WALLZ }; else if (tgt.z > WALLZ + 1 && pos.z < WALLZ - 1) tgt = { x: 0, z: WALLZ }; }   // la flèche passe par la porte
        if (hint !== lastHint) { hintEl.textContent = hint; lastHint = hint; }
        if (tgt) { const vx = tgt.x - pos.x, vz = tgt.z - pos.z, dd = Math.hypot(vx, vz), a = Math.atan2(vx * cy - vz * sy, vx * -sy + vz * -cy); arrow.style.display = dd > 4.5 ? "block" : "none"; arrow.firstChild.style.transform = `rotate(${a}rad)`; arrow.lastChild.textContent = Math.round(dd) + " m"; } else arrow.style.display = "none";
        lockEl.style.display = !touchy && !document.pointerLockElement && !panelOpen() ? "block" : "none";
        if (upPan.style.display === "block" && now - lastUp > 300) { lastUp = now; renderUp(); }
        if (ph === "hub") { if (big.textContent) big.textContent = ""; }
        else if (T < 0) {
          const c0 = cls, bs = Math.ceil(-T / 1000) + `<div style="font-size:34px;color:${c0[4]}">${c0[1]} ${c0[0]}</div><div style="font-size:18px;color:${c0[4]}">${c0[2]} · ${bonusTxt(c0[5])}</div>`;
          if (bs !== lastBig) { big.innerHTML = bs; lastBig = bs; }
        }
        else if (T < 1200) { lastBig = ""; big.textContent = "Vendez des bonbons !"; }
        else {
          const nT = Tc - DAYMS; let msg = "";
          if (nT >= 0 && nT < 3500) msg = `🌙 La nuit tombe…<div style="font-size:22px">Des anomalies rôdent dehors : reste dans la cuisine !</div>`;
          else if (dayN > 1 && Tc < 3500) msg = `☀️ Jour ${dayN}<div style="font-size:22px">Le soleil se lève : les anomalies ont disparu</div>`;
          if (msg !== lastBig || (!msg && big.firstChild)) { big.innerHTML = msg; lastBig = msg; }
        }
        renderer.clear(); renderer.render(scene, cam); renderer.clearDepth(); renderer.render(vmScene, vcam);
      };
      T3 = { renderer, ro, size, scene, vmScene };
      raf = requestAnimationFrame(frame);
    }

    return () => {
      dead = true; cancelAnimationFrame(raf); timers.forEach(clearTimeout); subs.forEach((u) => { try { u(); } catch { } });
      removeEventListener("keydown", kd); removeEventListener("keyup", ku); unlock();
      if (T3) {
        removeEventListener("resize", T3.size); if (T3.ro) T3.ro.disconnect();
        [T3.scene, T3.vmScene].forEach((sc) => sc.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); }); }));
        T3.renderer.dispose();
      }
      root.remove(); cv.style.visibility = "";
      env.remove(env.R(`games/${c}/p/${me.uid}`)).catch(() => { });
      if (hostSeen) env.remove(env.R(`games/${c}`)).catch(() => { });   // rien ne reste en base quand on arrête
    };
  }
  return { enter };
}
