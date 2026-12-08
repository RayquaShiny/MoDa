/* Sell Candy : jeu coop 3D inspiré de Sell Fries (Roblox).
   Le sucre s'accumule au fond du jardin : on le ramasse, on le transforme en bonbons à la machine,
   puis on sert les clients au comptoir. Tout le monde partage l'argent. 3 minutes par manche. */
const DUR = 180000, PAT = 45000, CAP = 6, PRICE = 12, LEAD = 4000;
const UPG = [["b", "Sac plus grand", 40], ["v", "Vitesse", 50], ["p", "Ramassage du sucre", 40], ["m", "Machine plus rapide", 45], ["$", "Gain d'argent", 50]], UMAX = 5;
const GUPG = [["b", "Sac plus grand", 12], ["v", "Vitesse", 15], ["p", "Ramassage du sucre", 12], ["m", "Machine plus rapide", 14], ["$", "Gain d'argent", 16], ["g", "Bonus de gemmes", 20]], GMAX = 5;
const gemI = (z) => `<svg width="${z || 14}" height="${z || 14}" viewBox="0 0 24 24" style="vertical-align:-2px;margin:0 2px"><polygon points="12,2 22,9 12,22 2,9" fill="#e11d48" stroke="#7f1021" stroke-width="1.5"/><polygon points="12,2 17,9 12,22 7,9" fill="#fb5d7c" opacity=".75"/></svg>`;
const HUBPAD = { x: 0, z: -4, r: 3.2 }, HB = { x0: -14, x1: 14, z0: -12, z1: 10 };
const THREE_URL = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";
const PILE = { x: 0, z: -15, r: 5 }, MACH = { x: 0, z: -4, r: 3.2 };
const BOUND = { x0: -15, x1: 15, z0: -19, z1: 7.2 };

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
const ARR = []; { let t = 3000; for (let i = 0; i < 400; i++) { ARR.push(t); t += Math.max(2200, 6000 - i * 110); } }
const want = (i) => 1 + Math.floor(hash(i) * 3);

export async function startCandy(env) {   // (le jeu démarre maintenant depuis le hub 3D : on lance la manche directement)
  const c = env.getCode(), l = env.getLobby(), me = env.getMe();
  if (!l || !me || l.host !== me.uid) return;
  try { await env.set(env.R(`games/${c}/state`), { phase: "play", t0: Date.now() + LEAD, sz: 8, m: 0, tot: 0 }); await env.update(env.R(`lobbies/${c}`), { status: "playing" }); }
  catch (e) { env.toast("Sell Candy : impossible de lancer la partie (" + (e && e.message ? e.message : e) + ")"); }
}

export function createCandyClient(env) {
  function enter(c) {
    const me = env.getMe(), gw = env.$("gw"), cv = env.$("cv");
    let dead = false, raf = 0, S = { phase: "hub", t0: 0, sz: 4, m: 0, tot: 0, c: {}, u: {}, p: {} }, subs = [], timers = [], T3 = null;
    cv.style.visibility = "hidden";
    const root = document.createElement("div");
    root.style.cssText = "position:absolute;inset:0;background:#9bdcff;touch-action:none;overflow:hidden;user-select:none;-webkit-user-select:none";
    gw.appendChild(root);
    const hud = document.createElement("div");
    hud.style.cssText = "position:absolute;left:0;right:0;top:0;display:flex;gap:8px;justify-content:center;flex-wrap:wrap;padding:8px;pointer-events:none;font:800 15px 'Bricolage Grotesque',sans-serif;color:#fff;text-shadow:0 2px 6px #000b";
    root.appendChild(hud);
    const big = document.createElement("div");
    big.style.cssText = "position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;pointer-events:none;font:900 44px 'Bricolage Grotesque',sans-serif;color:#fff;text-shadow:0 3px 14px #000;text-align:center";
    root.appendChild(big);
    const dot = (col) => `<i style="display:inline-block;width:12px;height:12px;border-radius:50%;background:${col};margin:0 1px;box-shadow:inset 0 -2px 0 #0004"></i>`;
    env.$("ghelp").textContent = "Hub : marche sur la plateforme PLAY (chef de groupe) pour choisir Solo, Duo, Trio ou Squad. En partie : va au tas de sucre au fond du jardin pour en ramasser, passe à la machine pour le transformer en bonbons, puis apporte-les aux clients au comptoir. Chaque client servi (par n'importe qui) rapporte de l'argent à tout le monde, mais chacun a sa propre cagnotte pour acheter ses améliorations, qui disparaissent après la partie. Tu gagnes aussi des gemmes rouges, gardées sur ton compte : dépense-les dans la Boutique du hub pour des améliorations permanentes.";

    subs.push(env.onValue(env.R(`games/${c}/state`), (s) => { const v = s.val(); if (v) { S.phase = v.phase || "hub"; S.t0 = v.t0 || 0; S.sz = v.sz || 4; S.m = v.m || 0; S.tot = v.tot || 0; S.c = v.c || {}; S.u = v.u || {}; } else { S.phase = "hub"; if (isHost()) env.set(env.R(`games/${c}/state`), { phase: "hub", m: 0, tot: 0 }).catch(() => { }); } gotState = true; }));
    subs.push(env.onValue(env.R(`games/${c}/p`), (s) => { S.p = s.val() || {}; }));

    const keys = new Set(); let jx = 0, jz = 0, joyId = null, jo = null;
    const kd = (e) => { if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return; keys.add(e.key.toLowerCase()); };
    const ku = (e) => keys.delete(e.key.toLowerCase());
    addEventListener("keydown", kd); addEventListener("keyup", ku);
    const ring = document.createElement("div"), knob = document.createElement("div");
    ring.style.cssText = "position:absolute;width:110px;height:110px;margin:-55px 0 0 -55px;border-radius:50%;border:3px solid #fff8;display:none;pointer-events:none";
    knob.style.cssText = "position:absolute;width:50px;height:50px;margin:-25px 0 0 -25px;border-radius:50%;background:#fffb;display:none;pointer-events:none";
    root.append(ring, knob);
    const pd = (e) => { if (e.pointerType === "mouse" || joyId !== null) return; joyId = e.pointerId; const r = root.getBoundingClientRect(); jo = { x: e.clientX, y: e.clientY }; ring.style.left = e.clientX - r.left + "px"; ring.style.top = e.clientY - r.top + "px"; ring.style.display = knob.style.display = "block"; knob.style.left = ring.style.left; knob.style.top = ring.style.top; };
    const pm = (e) => { if (e.pointerId !== joyId) return; let dx = e.clientX - jo.x, dy = e.clientY - jo.y; const d = Math.hypot(dx, dy), m = 50; if (d > m) { dx *= m / d; dy *= m / d; } jx = dx / m; jz = dy / m; const r = root.getBoundingClientRect(); knob.style.left = jo.x + dx - r.left + "px"; knob.style.top = jo.y + dy - r.top + "px"; };
    const pu = (e) => { if (e.pointerId !== joyId) return; joyId = null; jx = jz = 0; ring.style.display = knob.style.display = "none"; };
    root.addEventListener("pointerdown", pd); root.addEventListener("pointermove", pm); root.addEventListener("pointerup", pu); root.addEventListener("pointercancel", pu);


    const isHost = () => ((env.getLobby() || {}).host === me.uid);
    let gotState = false, lastUp = 0, hostSeen = false, earned = 0, money = 0, myTot = 0, seenInit = false; const bu = {}, seen = {};   // argent et améliorations de la manche : à moi seul, jamais partagés
    const my = { g: 0, u: {} };
    subs.push(env.onValue(env.R(`users/${me.uid}/candy`), (s) => { const v = s.val() || {}; my.g = v.g || 0; my.u = v.u || {}; }));
    const btnCss = "border:0;border-radius:10px;font:800 15px 'Bricolage Grotesque',sans-serif;color:#fff;padding:10px;cursor:pointer;pointer-events:auto";
    const newPan = document.createElement("div");
    newPan.style.cssText = "position:absolute;inset:0;display:none;align-items:center;justify-content:center;background:#0006;z-index:5";
    newPan.innerHTML = `<div style="background:#16204a;border:3px solid #0a1030;border-radius:16px;padding:26px 14px 14px;width:min(92%,400px);color:#fff;font:800 15px 'Bricolage Grotesque',sans-serif;position:relative">
      <div style="position:absolute;left:50%;top:-16px;transform:translateX(-50%);background:#f59e42;border-radius:10px;padding:4px 22px;font-size:18px">NEW GAME</div>
      <div style="display:flex;gap:10px;margin-bottom:10px"><div style="flex:1;height:110px;border-radius:10px;border:3px solid #ffd166;background:radial-gradient(circle,#ffb347,#c8661a);display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding:6px"><div style="display:flex;gap:4px;margin-bottom:8px"><i style="width:26px;height:26px;border-radius:50%;background:#ff3d8b;box-shadow:inset 0 -4px 0 #0004"></i><i style="width:26px;height:26px;border-radius:50%;background:#fff;box-shadow:inset 0 -4px 0 #0004"></i></div>Chapter 1</div>
      <div style="flex:1;display:flex;flex-direction:column;gap:10px;justify-content:center"><button data-fo style="${btnCss};background:#2f7ff0">Friends only : non</button><div style="text-align:center;font-size:13px;opacity:.8"><span data-cnt></span></div></div></div>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px">${[["SOLO", 1], ["DUO", 2], ["TRIO", 3], ["SQUAD", 4]].map(([t, n]) => `<button data-n="${n}" style="${btnCss};background:#4cc34f;padding:10px 2px;display:flex;flex-direction:column;align-items:center;gap:6px">${Array.from({ length: n }, () => "<i style='display:inline-block;width:12px;height:12px;border-radius:50%;background:#16204a'></i>").join("")}<span>${t}</span></button>`).join("")}</div>
      <button data-lv style="${btnCss};background:#e5484d;display:block;margin:12px auto 0;padding:8px 26px">Leave</button></div>`;
    root.appendChild(newPan);
    const upBtn = document.createElement("button");
    upBtn.textContent = "Upgrades"; upBtn.style.cssText = btnCss + ";position:absolute;right:8px;top:58px;background:#4cc34f;display:none;z-index:4";
    root.appendChild(upBtn);
    const upPan = document.createElement("div");
    upPan.style.cssText = "position:absolute;right:8px;top:100px;width:min(92%,300px);background:#16204aee;border:3px solid #0a1030;border-radius:14px;padding:10px;color:#fff;font:800 14px 'Bricolage Grotesque',sans-serif;display:none;z-index:4";
    root.appendChild(upPan);
    const closePanels = () => { newPan.style.display = "none"; upPan.style.display = "none"; shPan.style.display = "none"; };
    const renderUp = () => {
      upPan.replaceChildren(); const t = document.createElement("div"); t.textContent = "Améliorations de la manche (ton argent : " + money + " $)"; t.style.marginBottom = "8px"; upPan.appendChild(t);
      UPG.forEach(([k, name, base]) => {
        const lvl = bu[k] || 0, cost = Math.round(base * (1 + lvl * 1.2)), row = document.createElement("div"), b = document.createElement("button");
        row.style.cssText = "display:flex;justify-content:space-between;align-items:center;gap:8px;margin:5px 0";
        row.textContent = name + " " + lvl + "/" + UMAX;
        b.style.cssText = btnCss + ";background:" + (lvl >= UMAX ? "#555" : money >= cost ? "#4cc34f" : "#8a5a2b") + ";padding:6px 10px";
        b.textContent = lvl >= UMAX ? "Max" : cost + " $";
        b.onclick = () => { if (lvl >= UMAX || money < cost || S.phase !== "play") return; money -= cost; bu[k] = lvl + 1; renderUp(); };
        row.appendChild(b); upPan.appendChild(row);
      });
    };
    upBtn.onclick = () => { if (upPan.style.display === "block") upPan.style.display = "none"; else { renderUp(); upPan.style.display = "block"; } };
    const shBtn = document.createElement("button");
    shBtn.textContent = "Boutique"; shBtn.style.cssText = btnCss + ";position:absolute;right:8px;top:58px;background:#e11d48;z-index:4";
    root.appendChild(shBtn);
    const shPan = document.createElement("div");
    shPan.style.cssText = "position:absolute;right:8px;top:100px;width:min(92%,320px);background:#16204aee;border:3px solid #0a1030;border-radius:14px;padding:10px;color:#fff;font:800 14px 'Bricolage Grotesque',sans-serif;display:none;z-index:4";
    root.appendChild(shPan);
    const renderShop = () => {
      shPan.replaceChildren(); const t = document.createElement("div"); t.innerHTML = "Boutique : " + gemI(16) + " " + my.g + "<div style='font-weight:600;font-size:12px;opacity:.8'>Améliorations permanentes, pour toi. Les gemmes se gagnent en vendant des bonbons.</div>"; t.style.marginBottom = "8px"; shPan.appendChild(t);
      GUPG.forEach(([k, name, base]) => {
        const lvl = my.u[k] || 0, cost = base * (1 + lvl), row = document.createElement("div"), b = document.createElement("button");
        row.style.cssText = "display:flex;justify-content:space-between;align-items:center;gap:8px;margin:5px 0";
        row.textContent = name + " " + lvl + "/" + GMAX;
        b.style.cssText = btnCss + ";background:" + (lvl >= GMAX ? "#555" : my.g >= cost ? "#e11d48" : "#6b3a45") + ";padding:6px 10px";
        b.innerHTML = lvl >= GMAX ? "Max" : cost + gemI(13);
        b.onclick = () => { if (lvl >= GMAX || my.g < cost) return; my.g -= cost; my.u[k] = lvl + 1; renderShop(); env.update(env.R(`users/${me.uid}/candy`), { g: env.increment(-cost), [`u/${k}`]: env.increment(1) }).catch(() => { }); };
        row.appendChild(b); shPan.appendChild(row);
      });
    };
    shBtn.onclick = () => { if (shPan.style.display === "block") shPan.style.display = "none"; else { renderShop(); shPan.style.display = "block"; } };
    const openNew = () => {
      const fo = !!((env.getLobby() || {}).opts || {}).fo; newPan.querySelector("[data-fo]").textContent = "Friends only : " + (fo ? "oui" : "non");
      newPan.querySelector("[data-cnt]").textContent = Object.keys((env.getLobby() || {}).players || {}).length + " joueur(s) dans ton groupe"; newPan.style.display = "flex";
    };
    newPan.querySelector("[data-lv]").onclick = () => { newPan.style.display = "none"; };
    newPan.querySelector("[data-fo]").onclick = (e) => { const o = ((env.getLobby() || {}).opts || {}), v = o.fo ? 0 : 1; e.target.textContent = "Friends only : " + (v ? "oui" : "non"); if (isHost()) env.update(env.R(`lobbies/${c}/opts`), { fo: v }).catch(() => { }); };
    newPan.querySelectorAll("[data-n]").forEach((b) => b.onclick = () => {
      const n = +b.dataset.n, cnt = Object.keys((env.getLobby() || {}).players || {}).length;
      if (cnt > n) return env.toast("Vous êtes " + cnt + " dans le groupe : choisis un mode plus grand");
      newPan.style.display = "none";
      env.set(env.R(`games/${c}/state`), { phase: "play", t0: Date.now() + LEAD, sz: n, m: 0, tot: 0 }).catch((e) => env.toast("Sell Candy : " + (e && e.message ? e.message : e)));
    });
    loadThree().then(() => { if (!dead) init(); }).catch(() => env.toast("Sell Candy : impossible de charger la 3D (connexion ?)"));

    function init() {
      const THREE = window.THREE;
      const renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
      root.insertBefore(renderer.domElement, hud); renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
      const scene = new THREE.Scene(); scene.background = new THREE.Color(0x9bdcff); scene.fog = new THREE.Fog(0x9bdcff, 38, 80);
      const cam = new THREE.PerspectiveCamera(55, 1, 0.1, 200);
      const size = () => { const w = root.clientWidth || 800, h = root.clientHeight || 560; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
      size(); addEventListener("resize", size); const ro = window.ResizeObserver ? new ResizeObserver(size) : null; if (ro) ro.observe(root);
      scene.add(new THREE.HemisphereLight(0xffffff, 0x88aa88, 0.95));
      const sun = new THREE.DirectionalLight(0xffffff, 0.6); sun.position.set(8, 20, 10); scene.add(sun);
      const gameG = new THREE.Group(), hubG = new THREE.Group(); scene.add(gameG, hubG); let P = gameG;
      const M = (col) => new THREE.MeshLambertMaterial({ color: col });
      const box = (w, h, d, col, x, y, z, p) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(col)); m.position.set(x, y, z); (p || P).add(m); return m; };
      // sol en damier
      for (let i = -8; i < 8; i++) for (let j = -10; j < 14; j++) box(4, 0.2, 4, (i + j) & 1 ? 0xb7e8a3 : 0xa6dd91, i * 4 + 2, -0.1, j * 4 + 2);
      // clôture du fond + côtés
      box(34, 1.4, 0.5, 0xffffff, 0, 0.7, -20); box(0.5, 1.4, 28, 0xffffff, -16.5, 0.7, -6); box(0.5, 1.4, 28, 0xffffff, 16.5, 0.7, -6);
      // tas de sucre
      const pile = new THREE.Group(); pile.position.set(PILE.x, 0, PILE.z); gameG.add(pile);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(4.2, 4, 24), M(0xfff6fb)); cone.position.y = 2; pile.add(cone);
      for (let i = 0; i < 28; i++) { const a = i * 2.4, r = 1 + (i % 7) * 0.45; box(0.35, 0.35, 0.35, 0xffffff, Math.cos(a) * r, 0.9 + (i % 5) * 0.5, Math.sin(a) * r, pile).rotation.set(a, a * 2, 0); }
      // machine à bonbons
      const mach = new THREE.Group(); mach.position.set(MACH.x, 0, MACH.z); gameG.add(mach);
      box(4, 2, 3, 0xff5fa8, 0, 1, 0, mach); box(3.4, 0.4, 2.4, 0xffd166, 0, 2.2, 0, mach);
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 1.4, 20), M(0x7ee8fa)); drum.position.set(0, 3, 0); mach.add(drum);
      const ar = box(1.8, 0.1, 1.2, 0x333333, 0, 0.05, 2.2, mach); ar.material.transparent = true; ar.material.opacity = 0.35;
      // comptoir
      box(14, 1.6, 1.6, 0xff9ec7, 0, 0.8, 8.6); box(14.6, 0.3, 2.1, 0xffffff, 0, 1.7, 8.6);
      for (let i = 0; i < 7; i++) box(2, 0.4, 2.1, i & 1 ? 0xff4f8b : 0xffffff, -6 + i * 2, 2.05, 8.6);
      // étiquettes
      const label = (txt, col, sc) => {
        const cvs = document.createElement("canvas"); cvs.width = 256; cvs.height = 96; const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cvs), transparent: true, depthTest: false }));
        sp.scale.set(sc || 4, (sc || 4) * 0.375, 1); sp.userData = { cvs, col: col || "#fff", txt: null }; setLabel(sp, txt); return sp;
      };
      const setLabel = (sp, txt, col) => { const u = sp.userData; if (u.txt === txt && !col) return; u.txt = txt; if (col) u.col = col; const g = u.cvs.getContext("2d"); g.clearRect(0, 0, 256, 96); g.font = "bold 56px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 10; g.strokeStyle = "#000b"; g.strokeText(txt, 128, 48); g.fillStyle = u.col; g.fillText(txt, 128, 48); sp.material.map.needsUpdate = true; };
      const addLab = (txt, x, y, z, sc) => { const s = label(txt, "#fff", sc); s.position.set(x, y, z); P.add(s); return s; };
      addLab("SUCRE", PILE.x, 5.6, PILE.z, 4.5); addLab("MACHINE", MACH.x, 4.9, MACH.z, 4.5); addLab("COMPTOIR", 0, 3.6, 8.6, 5);
      // hub 3D : plateforme PLAY, panneaux, route
      P = hubG;
      for (let i = -8; i < 8; i++) for (let j = -8; j < 8; j++) box(4, 0.2, 4, (i + j) & 1 ? 0x35507e : 0x2e4875, i * 4 + 2, -0.1, j * 4 + 2);
      box(40, 0.03, 0.4, 0xf2c230, 0, 0.02, 7); box(40, 0.03, 0.4, 0xf2c230, 0, 0.02, 9);
      for (const x of [-9, 0, 9]) { box(4.4, 5.2, 0.4, 0x1d2a44, x, 4.1, -11); box(3.8, 4.4, 0.1, 0x2c9fd0, x, 4.2, -10.75); box(0.4, 2, 0.4, 0x667, x - 1.6, 1, -11); box(0.4, 2, 0.4, 0x667, x + 1.6, 1, -11); }
      addLab("CLASSEMENT", -9, 7.4, -11, 5); addLab("SELL CANDY", 0, 7.4, -11, 6); addLab("MANCHES", 9, 7.4, -11, 5);
      const padM = new THREE.Mesh(new THREE.CylinderGeometry(HUBPAD.r, HUBPAD.r, 0.3, 32), M(0xffffff)); padM.position.set(HUBPAD.x, 0.15, HUBPAD.z); hubG.add(padM);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(HUBPAD.r + 0.1, 0.18, 8, 40), new THREE.MeshBasicMaterial({ color: 0x22d3ee })); rim.rotation.x = Math.PI / 2; rim.position.set(HUBPAD.x, 0.3, HUBPAD.z); hubG.add(rim);
      addLab("PLAY", HUBPAD.x, 3.2, HUBPAD.z, 4); P = gameG;
      hubG.visible = true; gameG.visible = false;
      // joueurs
      const mkPerson = (col, hat) => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 1.3, 14), M(col)); b.position.y = 0.65; g.add(b); const h = new THREE.Mesh(new THREE.SphereGeometry(0.45, 14, 12), M(0xffd9b3)); h.position.y = 1.65; g.add(h); if (hat) { const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.7, 12), M(hat)); c2.position.y = 2.25; g.add(c2); } return g; };
      const others = {}; const mine = mkPerson(me.color || "#ff6fb5", 0xffee66); scene.add(mine);
      const myLab = label(me.name || "", "#fff", 3.4); myLab.position.y = 3.2; mine.add(myLab);
      const myCarry = label("", "#ffe14d", 2.6); myCarry.position.y = 2.7; mine.add(myCarry);
      const custs = {};
      const pos = { x: 0, z: 2 }; let sugar = 0, candy = 0, lastSend = 0, tPile = 0, tMach = 0, tServe = 0, last = performance.now(), ended = false, lastPh = null, padLatch = true, checked = false, endTimer = 0;
      const lv = (k) => (bu[k] || 0) + (my.u[k] || 0);   // niveau de la manche (argent) + niveau permanent (boutique, gemmes)
      const setPhase = (ph) => {
        lastPh = ph; hubG.visible = ph === "hub"; gameG.visible = ph === "play"; ended = false; sugar = candy = 0; earned = 0; money = 0; myTot = 0; seenInit = false; for (const k in bu) delete bu[k]; for (const k in seen) delete seen[k];
        for (const k in custs) { gameG.remove(custs[k].g); delete custs[k]; }
        big.textContent = ""; closePanels(); clearTimeout(endTimer); pos.x = 0; pos.z = ph === "hub" ? 2 : 5; padLatch = true; upBtn.style.display = ph === "play" ? "block" : "none"; shBtn.style.display = ph === "hub" ? "block" : "none";
      };
      const back = () => { if (!dead && isHost()) env.set(env.R(`games/${c}/state`), { phase: "hub", m: 0, tot: 0 }).catch(() => { }); };   // tout est remis à zéro : rien n'est gardé d'une partie à l'autre

      const frame = (nowP) => {
        if (dead) return; raf = requestAnimationFrame(frame);
        const dt = Math.min(0.05, (nowP - last) / 1000); last = nowP;
        const ph = S.phase; if (ph !== lastPh) setPhase(ph);
        const now = Date.now(), T = ph === "play" ? now - S.t0 : -1, play = ph === "play" && T >= 0 && T < DUR;
        const lob = env.getLobby() || {}, pl = lob.players || {}; hostSeen = lob.host === me.uid; const nPl = Object.keys(pl).length;
        if (!checked && gotState) {   // vérifications à l'arrivée : partie complète / réservée aux amis
          checked = true;
          if (lob.host !== me.uid) {
            if (nPl > (ph === "play" ? S.sz : 4)) { env.toast("Cette partie est complète"); env.leave(); }
            else if (lob.opts && lob.opts.fo) env.get(env.R(`friends/${me.uid}/${lob.host}`)).then((sn) => { if (!sn.exists()) { env.toast("Partie réservée aux amis du chef de groupe"); env.leave(); } }).catch(() => { });
          }
        }
        // déplacement
        let ix = jx + ((keys.has("d") || keys.has("arrowright")) ? 1 : 0) - ((keys.has("q") || keys.has("a") || keys.has("arrowleft")) ? 1 : 0);
        let iz = jz + ((keys.has("s") || keys.has("arrowdown")) ? 1 : 0) - ((keys.has("z") || keys.has("w") || keys.has("arrowup")) ? 1 : 0);
        const il = Math.hypot(ix, iz); if (il > 1) { ix /= il; iz /= il; }
        const B = ph === "hub" ? HB : BOUND, spd = 8 * (1 + 0.12 * lv("v")), canMove = ph === "hub" || (T >= -LEAD && T < DUR);
        if (canMove && il > 0.05) { pos.x = Math.max(B.x0, Math.min(B.x1, pos.x + ix * spd * dt)); pos.z = Math.max(B.z0, Math.min(B.z1, pos.z + iz * spd * dt)); mine.rotation.y = Math.atan2(ix, iz); }
        mine.position.set(pos.x, 0, pos.z);
        const cap = CAP + 2 * lv("b");
        // clients actifs
        const act = []; let lost = 0, sold = 0, shown = {};
        if (ph === "play") for (let i = 0; i < ARR.length && ARR[i] <= T; i++) {
          const d = (S.c && S.c[i] && S.c[i].d) || 0, rem = want(i) - d; sold += d;
          if (d > (seen[i] || 0)) {   // chaque client servi (par n'importe qui) rapporte de l'argent à TOUT le monde, selon les boosts de chacun
            if (seenInit) { const g = Math.round(PRICE * (1 + Math.max(0, 1 - (T - ARR[i]) / PAT)) * (1 + 0.15 * lv("$"))) * (d - (seen[i] || 0)); money += g; myTot += g; }
            seen[i] = d;
          }
          if (rem > 0) { if (T >= ARR[i] + PAT) lost++; else act.push({ i, rem }); }
        }
        if (ph === "play" && gotState) seenInit = true;
        if (play) {
          if (Math.hypot(pos.x - PILE.x, pos.z - PILE.z) < PILE.r && sugar + candy < cap && now - tPile > 200 / (1 + 0.3 * lv("p"))) { sugar++; tPile = now; }
          if (Math.hypot(pos.x - MACH.x, pos.z - MACH.z) < MACH.r && sugar > 0 && now - tMach > 330 / (1 + 0.35 * lv("m"))) { sugar--; candy++; tMach = now; drum.scale.y = 1.4; }
          if (pos.z > 4.6 && Math.abs(pos.x) < 8 && candy > 0 && act.length && now - tServe > 320) {
            const f = act[0], frac = 1 - (T - ARR[f.i]) / PAT;
            tServe = now; candy--; f.rem--;
            env.update(env.R(`games/${c}/state`), { [`c/${f.i}/d`]: env.increment(1) }).catch(() => { });
            const base = 1 + (frac > 0.6 ? 1 : 0), n = Math.floor(base * (1 + 0.25 * (my.u.g || 0)) + Math.random());   // gemmes : plus si on sert vite
            if (n > 0) { earned += n; my.g += n; env.update(env.R(`users/${me.uid}/candy`), { g: env.increment(n) }).catch(() => { }); }
          }
        }
        if (ph === "hub") {   // plateforme PLAY : le chef de groupe choisit le mode
          if (Math.hypot(pos.x - HUBPAD.x, pos.z - HUBPAD.z) >= HUBPAD.r) padLatch = false;
          else if (!padLatch) { padLatch = true; if (isHost()) openNew(); else env.toast("Le chef de groupe choisit le mode de jeu"); }
        }
        drum.scale.y += (1 - drum.scale.y) * 0.2; drum.rotation.y += dt * 2;
        act.slice(0, 7).forEach((a, k) => {
          shown[a.i] = 1; let o = custs[a.i];
          if (!o) { const col = new THREE.Color().setHSL(hash(a.i + 99), 0.6, 0.6); o = custs[a.i] = { g: mkPerson(col, 0), l: label("", "#ffe14d", 2.6) }; o.g.position.set(-9 + k * 3.2, 0, 24); o.l.position.y = 2.9; o.g.add(o.l); gameG.add(o.g); }
          o.g.position.x += (-9 + k * 3.2 - o.g.position.x) * Math.min(1, dt * 4); o.g.position.z += (12.2 - o.g.position.z) * Math.min(1, dt * 4);
          o.g.rotation.y = Math.PI; setLabel(o.l, "x" + a.rem);
          const fr = Math.max(0, 1 - (T - ARR[a.i]) / PAT); o.g.children[1].material.color.setHSL(0.09 * fr + 0.01 * (1 - fr), 0.5, 0.75);
        });
        for (const k in custs) if (!shown[k]) { gameG.remove(custs[k].g); delete custs[k]; }
        for (const u in S.p || {}) {
          if (u === me.uid || !pl[u]) continue; const p = S.p[u]; let o = others[u];
          if (!o) { o = others[u] = { g: mkPerson(pl[u].color || "#6fb5ff", 0xff9966), l: label(pl[u].name || "", "#fff", 3.4), k: label("", "#ffe14d", 2.6) }; o.l.position.y = 3.2; o.k.position.y = 2.7; o.g.add(o.l, o.k); o.g.position.set(p.x, 0, p.z); scene.add(o.g); }
          const dx = p.x - o.g.position.x, dz = p.z - o.g.position.z; if (Math.hypot(dx, dz) > 0.05) o.g.rotation.y = Math.atan2(dx, dz);
          o.g.position.x += dx * Math.min(1, dt * 8); o.g.position.z += dz * Math.min(1, dt * 8);
          setLabel(o.k, (p.s ? p.s + "s " : "") + (p.k ? p.k + "b" : "") || " ");
        }
        for (const u in others) if (!pl[u] || !(S.p && S.p[u])) { scene.remove(others[u].g); delete others[u]; }
        setLabel(myCarry, (sugar ? sugar + "s " : "") + (candy ? candy + "b" : "") || " ");
        if (now - lastSend > 130) { lastSend = now; env.set(env.R(`games/${c}/p/${me.uid}`), { x: +pos.x.toFixed(2), z: +pos.z.toFixed(2), s: sugar, k: candy }).catch(() => { }); }
        cam.position.set(pos.x * 0.8, 15, pos.z + 13); cam.lookAt(pos.x * 0.8, 0, pos.z - 2);
        // HUD
        const left = Math.max(0, Math.ceil((DUR - T) / 1000));
        if (ph === "hub") hud.innerHTML = `<span>${gemI(16)} ${my.g}</span><span>Hub · ${nPl} joueur${nPl > 1 ? "s" : ""} dans le groupe</span><span>${isHost() ? "Marche sur la plateforme PLAY" : "Le chef de groupe lance la partie"}</span>`;
        else hud.innerHTML = `<span>${gemI(16)} ${my.g}</span><span>Argent : ${money} $</span><span>Vendus : ${sold}</span><span>Perdus : ${lost}</span><span>${T < 0 ? "Départ…" : left + " s"}</span><span>Sucre ${dot("#fff")}${sugar} · Bonbons ${dot("#ff3d8b")}${candy} / ${cap}</span>`;
        if (upPan.style.display === "block" && now - lastUp > 300) { lastUp = now; renderUp(); }
        if (ph === "hub") { if (big.textContent) big.textContent = ""; }
        else if (T < 0) big.textContent = Math.ceil(-T / 1000) + "";
        else if (T < 1200) big.textContent = "Vendez des bonbons !";
        else if (T < DUR) big.textContent = "";
        else if (!ended) {
          ended = true; sugar = candy = 0; upPan.style.display = "none";
          big.innerHTML = `<div>Manche terminée</div><div style="font-size:24px">${myTot} $ gagnés · ${sold} bonbons vendus (équipe) · ${lost} clients perdus</div><div style="font-size:26px">+${earned} ${gemI(24)}</div>`;
          if (isHost()) { const b = document.createElement("button"); b.textContent = "Retour au hub"; b.style.cssText = "pointer-events:auto;font:800 18px sans-serif;padding:10px 20px;border-radius:12px;border:0;background:#ff4f8b;color:#fff"; b.onclick = back; big.appendChild(b); endTimer = setTimeout(back, 30000); timers.push(endTimer); }
          else { const p = document.createElement("div"); p.style.fontSize = "18px"; p.textContent = "Le chef de groupe te ramène au hub…"; big.appendChild(p); }
        }
        renderer.render(scene, cam);
      };
      T3 = { renderer, ro, size };
      raf = requestAnimationFrame(frame);
    }

    return () => {
      dead = true; cancelAnimationFrame(raf); timers.forEach(clearTimeout); subs.forEach((u) => { try { u(); } catch { } });
      removeEventListener("keydown", kd); removeEventListener("keyup", ku);
      if (T3) { removeEventListener("resize", T3.size); if (T3.ro) T3.ro.disconnect(); T3.renderer.dispose(); }
      root.remove(); cv.style.visibility = "";
      env.remove(env.R(`games/${c}/p/${me.uid}`)).catch(() => { });
      if (hostSeen) env.remove(env.R(`games/${c}`)).catch(() => { });   // rien ne reste en base quand on arrête
    };
  }
  return { enter };
}
