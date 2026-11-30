/* MoDa : calendrier de l'avent 🎄
   - 24 cases (1er → 24 décembre 2026). La case N s'ouvre à minuit, heure de Paris, le N décembre.
   - L'heure vient du serveur Firebase (.info/serverTimeOffset) : changer l'heure de son téléphone ne débloque rien.
   - Les cases ratées restent récupérables plus tard. Progression : users/<uid>/advent = { d1:1, d5:1, … , sel:"🎄" }
   - Récompenses : pièces Mine Simulator / Fish, œufs et pets de Noël (Mine Simulator), badges à côté du pseudo, neige sur l'accueil.
   - Les owners voient tout avant l'heure et peuvent « tester » une récompense (elle est donnée mais la case n'est pas marquée). */
import * as C from "./simcore.js";

export const ADV_YEAR = 2026;
export const openAt = d => Date.UTC(ADV_YEAR, 11, d) - 3600000;   // minuit à Paris (UTC+1 en décembre)
const PET = { lutin: 12, renne: 13, pere: 14 };                     // indices dans PETS (simcore.js)

// Une récompense = une liste d'éléments : coin (n améliorations d'outil en pièces), fish (pièces Fish), egg (œuf offert), pet, badge, snow
export const REWARDS = [
  { d: 1,  e: "❄️", n: "Neige sur MoDa",            items: [{ k: "snow" }] },
  { d: 2,  e: "⛏️", n: "Coup de pouce du mineur",   items: [{ k: "coin", n: 5 }] },
  { d: 3,  e: "🐠", n: "Petit sac de pièces Fish",   items: [{ k: "fish", v: 40 }] },
  { d: 4,  e: "🥚", n: "Œuf de ferme offert",       items: [{ k: "egg", i: 0 }] },
  { d: 5,  e: "🎄", n: "Badge Sapin",               items: [{ k: "badge", e: "🎄" }] },
  { d: 6,  e: "💰", n: "Cadeau du mineur",          items: [{ k: "coin", n: 8 }] },
  { d: 7,  e: "🐟", n: "Pièces Fish",                items: [{ k: "fish", v: 90 }] },
  { d: 8,  e: "🧝", n: "Lutin (pet de Noël)",       items: [{ k: "pet", p: PET.lutin }] },
  { d: 9,  e: "⛄", n: "Badge Bonhomme de neige",   items: [{ k: "badge", e: "⛄" }] },
  { d: 10, e: "🥚", n: "Œuf de ferme offert",       items: [{ k: "egg", i: 0 }, { k: "coin", n: 3 }] },
  { d: 11, e: "💎", n: "Pièces pour tes outils",    items: [{ k: "coin", n: 12 }] },
  { d: 12, e: "🐡", n: "Pièces Fish",                items: [{ k: "fish", v: 160 }] },
  { d: 13, e: "🎁", n: "Badge Cadeau",              items: [{ k: "badge", e: "🎁" }] },
  { d: 14, e: "🪺", n: "Œuf des bois offert",       items: [{ k: "egg", i: 1 }] },
  { d: 15, e: "🪙", n: "Grosse poignée de pièces",  items: [{ k: "coin", n: 15 }] },
  { d: 16, e: "🦌", n: "Renne (pet de Noël)",       items: [{ k: "pet", p: PET.renne }] },
  { d: 17, e: "🦈", n: "Pièces Fish",                items: [{ k: "fish", v: 260 }] },
  { d: 18, e: "🧦", n: "Badge Chaussette",          items: [{ k: "badge", e: "🧦" }] },
  { d: 19, e: "⛏️", n: "Cadeau du mineur",          items: [{ k: "coin", n: 20 }, { k: "fish", v: 100 }] },
  { d: 20, e: "🪺", n: "Œuf des bois offert",       items: [{ k: "egg", i: 1 }] },
  { d: 21, e: "🐋", n: "Pièces Fish",                items: [{ k: "fish", v: 400 }] },
  { d: 22, e: "⭐", n: "Badge Étoile de Noël",      items: [{ k: "badge", e: "⭐" }] },
  { d: 23, e: "💎", n: "Trésor du mineur",          items: [{ k: "coin", n: 30 }, { k: "egg", i: 0 }] },
  { d: 24, e: "🎅", n: "Père Noël (pet) + badge",   items: [{ k: "pet", p: PET.pere }, { k: "badge", e: "🎅" }, { k: "fish", v: 300 }] }
];

const pad = n => String(n).padStart(2, "0");
const fmtCd = ms => { const s = Math.max(0, Math.floor(ms / 1000)), d = Math.floor(s / 86400); return (d ? d + " j " : "") + pad(Math.floor(s % 86400 / 3600)) + " h " + pad(Math.floor(s % 3600 / 60)) + " min " + pad(s % 60) + " s"; };
const dayName = d => new Date(openAt(d) + 7200000).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Paris" });

// Texte d'un élément (avant récupération : « ≈ » car les pièces dépendent de ton niveau)
export function itemText(it) {
  switch (it.k) {
    case "snow": return "❄️ Neige sur l'accueil (réglable ici)";
    case "coin": return `⛏️ Mine Simulator : environ ${it.n} améliorations d'outil en pièces`;
    case "fish": return `🐟 Fish : +${it.v} pièces`;
    case "egg": return `${C.EGGS[it.i].e} Mine Simulator : ${C.EGGS[it.i].n} offert (éclos tout de suite)`;
    case "pet": return `${C.PETS[it.p].e} Mine Simulator : pet ${C.PETS[it.p].n} (+${Math.round(C.PETS[it.p].m * 100)}% de gains)`;
    case "badge": return `${it.e} Badge à côté de ton pseudo`;
  }
  return "";
}

export function createAdvent(env) {
  const { R, get, update, onValue, increment, runTransaction, $, h, toast, getMe, beep } = env;
  let tSnow = false, tBadge = "", off = 0, cl = {}, un = [], tk = 0, sel = 0, started = false, lastBadge = "", panelOn = false, msg = "";
  const now = () => Date.now() + off;
  const isOpen = d => now() >= openAt(d);
  const owner = () => { const m = getMe(); return !!(m && m.owner); };
  const has = d => !!cl["d" + d];
  const path = (...a) => R(`users/${getMe().uid}/${a.join("/")}`);

  // ----- petits utilitaires de sauvegarde (les jeux relisent leur sauvegarde à chaque entrée) -----
  async function readSim() { return C.sanitize((await get(path("sim"))).val()); }
  function addPet(s, p) {
    s.pets.push(p);
    if (s.pets.length > C.MAXPETS) { let w = 0; s.pets.forEach((q, j) => { if (C.PETS[q].m < C.PETS[s.pets[w]].m) w = j; }); s.pets.splice(w, 1); }
  }
  async function give(it) {
    switch (it.k) {
      case "coin": { const s = await readSim(), v = Math.max(150, it.n * C.toolCost(s.tool)); await update(path("sim"), { coins: increment(v) }); return `⛏️ +${C.fmt(v)} pièces (Mine Simulator)`; }
      case "fish": await update(path("fish"), { c: increment(it.v) }); return `🐟 +${it.v} pièces (Fish)`;
      case "egg": { const s = await readSim(), e = C.EGGS[it.i]; s.coins = e.cost; const p = C.hatch(s, it.i); await update(path("sim"), { pets: s.pets }); return `${e.e} Œuf éclos : ${C.PETS[p].e} ${C.PETS[p].n} (${C.PETS[p].r}) !`; }
      case "pet": { const s = await readSim(); addPet(s, it.p); await update(path("sim"), { pets: s.pets }); return `${C.PETS[it.p].e} ${C.PETS[it.p].n} rejoint ta collection !`; }
      case "badge": return `${it.e} Badge débloqué : choisis-le plus bas`;
      case "snow": return "❄️ Neige débloquée : active-la plus bas";
    }
    return "";
  }

  async function claim(d, test) {
    const m = getMe(), r = REWARDS[d - 1]; if (!m || !r) return;
    if (!test) {
      if (!isOpen(d) && !owner()) return;
      let tx; try { tx = await runTransaction(path("advent", "d" + d), v => v ? undefined : 1); } catch { toast("Connexion impossible, réessaie"); return; }
      if (!tx.committed) { toast("Déjà récupéré 🎁"); return; }
    }
    if (test) { r.items.forEach(it => { if (it.k === "snow") { tSnow = true; applySnow(); } if (it.k === "badge") { tBadge = it.e; applyBadge(); } }); }
    try {
      const out = []; for (const it of r.items) out.push(await give(it));
      msg = (test ? "🛠️ TEST (case non marquée) : " : "🎁 ") + out.join(" · ");
      try { beep && beep(660, .15, "triangle", .05, 990); } catch { }
      toast(msg);
    } catch (e) {
      if (!test) { try { await update(path("advent"), { ["d" + d]: null }); } catch { } }   // on annule : la récompense n'a pas pu être donnée
      toast("Impossible de donner la récompense (règles Firebase ?), réessaie");
    }
    render();
  }

  // ----- neige et badge -----
  function snowOn() { try { return localStorage.getItem("moda.snow") !== "0"; } catch { return true; } }
  function applySnow() {
    const box = $("snow"); if (!box) return;
    const on = (has(1) || tSnow) && snowOn() && !matchMedia("(prefers-reduced-motion:reduce)").matches;
    if (!on) { box.textContent = ""; return; }
    if (box.childElementCount) return;
    const n = (window.innerWidth < 700) ? 14 : 26;
    for (let i = 0; i < n; i++) { const f = document.createElement("i"); f.textContent = "❄"; f.style.cssText = `left:${Math.random() * 100}%;font-size:${10 + Math.random() * 14}px;animation-duration:${8 + Math.random() * 10}s;animation-delay:${-Math.random() * 14}s;color:#dff3ff`; box.append(f); }
  }
  function applyBadge() {
    const w = $("who"); if (!w || !getMe()) return;
    let t = w.textContent; if (lastBadge && t.endsWith(" " + lastBadge)) t = t.slice(0, -(lastBadge.length + 1));
    const b = tBadge || (badgesUnlocked().includes(cl.sel) ? cl.sel : ""); lastBadge = b; w.textContent = t + (b ? " " + b : "");
  }
  const badgesUnlocked = () => REWARDS.filter(r => has(r.d)).flatMap(r => r.items.filter(i => i.k === "badge").map(i => i.e));

  // ----- affichage -----
  function dot() {
    const el = $("advDot"); if (!el) return;
    const m = getMe(), any = m && REWARDS.some(r => isOpen(r.d) && !has(r.d));
    el.hidden = !any;
  }
  function door(d) {
    const r = REWARDS[d - 1], op = isOpen(d), got = has(d), test = !op && owner();
    const b = h("button", null, () => { sel = d; msg = ""; render(); }); b.type = "button";
    b.className = "advd" + (got ? " ok" : op ? " can" : test ? " tst" : " lock") + (sel === d ? " sel" : "");
    b.append(h("span", String(d)), h("small", got ? r.e : op ? "🎁" : test ? "🛠️" : "🔒"));
    b.setAttribute("aria-label", `Case ${d}`); return b;
  }
  function detail() {
    const box = h("div"); box.className = "advcard";
    if (!sel) { box.append(h("div", "Touche une case pour voir ta récompense 🎄")); return box; }
    const r = REWARDS[sel - 1], op = isOpen(sel), got = has(sel), ow = owner();
    box.append(h("div", `Case ${sel} · ${dayName(sel)}`)); box.lastChild.className = "hint";
    if (!op && !ow) {
      box.append(h("div", "🔒"), h("b", "Récompense surprise !"), h("div", "S'ouvre dans " + fmtCd(openAt(sel) - now())));
      box.lastChild.className = "hint"; return box;
    }
    const big = h("div", r.e); big.className = "advemo"; box.append(big, h("b", r.n));
    r.items.forEach(it => { const p = h("div", itemText(it)); p.className = "hint"; box.append(p); });
    const row = h("div"); row.className = "row"; row.style.justifyContent = "center";
    if (op) {
      const b = h("button", got ? "✅ Déjà récupéré" : "🎁 Récupérer", () => claim(sel, false)); b.type = "button"; b.disabled = got; row.append(b);
    } else { const t = h("div", "Pas encore ouvert pour les joueurs : " + fmtCd(openAt(sel) - now())); t.className = "hint"; box.append(t); }
    if (ow) { const t = h("button", "🛠️ Tester (owner)", () => claim(sel, true)); t.type = "button"; t.className = "alt"; row.append(t); }
    box.append(row);
    if (msg) { const m = h("div", msg); m.className = "hint good"; box.append(m); }
    return box;
  }
  function extras() {
    const box = h("div"); const bs = badgesUnlocked(), snow = has(1) || tSnow;
    if (!bs.length && !snow) return box;
    box.append(h("h3", "🎀 Mes cadeaux")); box.lastChild.className = "gh";
    if (snow) {
      const row = h("div"); row.className = "setrow";
      const l = h("div"); l.append(h("b", "❄️ Neige sur l'accueil"));
      const t = h("button", null, () => { try { localStorage.setItem("moda.snow", snowOn() ? "0" : "1"); } catch { } applySnow(); render(); }); t.type = "button"; t.className = "tgl"; t.setAttribute("role", "switch"); t.setAttribute("aria-checked", String(snowOn())); t.setAttribute("aria-label", "Neige");
      row.append(l, t); box.append(row);
    }
    if (bs.length) {
      const l = h("div", "Badge affiché à côté de ton pseudo :"); l.className = "hint"; box.append(l);
      const row = h("div"); row.className = "row";
      [["", "Aucun"], ...bs.map(e => [e, e])].forEach(([e, lab]) => {
        const b = h("button", lab, async () => { try { await update(path("advent"), { sel: e || null }); } catch { toast("Impossible de changer le badge"); } }); b.type = "button";
        b.className = ((cl.sel || "") === e ? "" : "alt") + " mini"; row.append(b);
      }); box.append(row);
    }
    return box;
  }
  function render() {
    const root = $("advBox"); if (!root || !getMe()) return;
    root.textContent = "";
    const ow = owner(), before = now() < openAt(1);
    const head = h("div"); head.className = "advhd";
    if (before) {
      head.append(h("div", "🎄 Le calendrier de l'avent ouvre bientôt !"), h("div", fmtCd(openAt(1) - now())));
      head.firstChild.className = "advt"; head.lastChild.className = "advcd";
      if (ow) { const o = h("div", "🛠️ Mode owner : tu vois toutes les cases et tu peux tester les récompenses avant l'ouverture."); o.className = "hint good"; head.append(o); }
    } else {
      const n = REWARDS.filter(r => has(r.d)).length, av = REWARDS.filter(r => isOpen(r.d) && !has(r.d)).length;
      head.append(h("div", `🎄 ${n} / 24 cadeaux récupérés`), h("div", av ? `🎁 ${av} case${av > 1 ? "s" : ""} à ouvrir !` : "Reviens demain à minuit pour la prochaine case."));
      head.firstChild.className = "advt"; head.lastChild.className = "hint";
    }
    root.append(head);
    if (before && !ow) {   // joueurs : cases visibles mais verrouillées, minuteur par-dessus
      const g = h("div"); g.className = "advg advblur"; for (let d = 1; d <= 24; d++) g.append(door(d)); root.append(g); root.append(detail()); return;
    }
    const g = h("div"); g.className = "advg"; for (let d = 1; d <= 24; d++) g.append(door(d));
    root.append(g, detail(), extras());
  }
  function loop() { clearInterval(tk); tk = setInterval(() => { dot(); if (panelOn) render(); }, 1000); }

  return {
    start() {
      if (started) return; started = true; cl = {};
      un.push(onValue(R(".info/serverTimeOffset"), s => { off = +s.val() || 0; dot(); if (panelOn) render(); }));
      un.push(onValue(path("advent"), s => { cl = s.val() || {}; dot(); applySnow(); applyBadge(); if (panelOn) render(); }, () => { }));
      loop();
    },
    stop() { started = false; panelOn = false; un.forEach(f => { try { f(); } catch { } }); un = []; clearInterval(tk); tk = 0; cl = {}; lastBadge = ""; tSnow = false; tBadge = ""; sel = 0; const s = $("snow"); if (s) s.textContent = ""; const d = $("advDot"); if (d) d.hidden = true; },
    open() { panelOn = true; if (!sel) { const f = REWARDS.find(r => isOpen(r.d) && !has(r.d)); if (f) sel = f.d; } render(); },
    close() { panelOn = false; },
    refreshBadge: applyBadge
  };
}
