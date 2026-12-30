/* MoDa : calendrier de l'avent 🎄
   - 25 cases (1er → 25 décembre 2026). La case N s'ouvre à minuit, heure de Paris, le N décembre.
   - L'heure vient du serveur Firebase (.info/serverTimeOffset) : changer l'heure de son téléphone ne débloque rien.
   - Chaque case est disponible uniquement pendant sa journée (minuit à minuit, heure de Paris). Une case non récupérée se reverrouille définitivement le lendemain. Progression : users/<uid>/advent = { d1:1, d5:1, … , sel:"🎄" }
   - Récompenses : pièces Mine Simulator / Fish, œufs et pets de Noël (Mine Simulator), badges à côté du pseudo, neige sur l'accueil.
   - Aucune exception : owners et testeurs ont exactement les mêmes cases et horaires que les autres joueurs. */
import * as C from "./simcore.js";

export const ADV_YEAR = 2026;
export const openAt = d => Date.UTC(ADV_YEAR, 11, d) - 3600000;   // minuit à Paris (UTC+1 en décembre)
const PET = { lutin: 12, renne: 13, pere: 14, pingouin: 15, bonhomme: 16 };   // indices dans PETS (simcore.js)
// Rôle VIP : réservé au compte « kalapa370 », débloqué en récupérant la case du 20 décembre (en plus de la récompense de base)
export const VIP_NAME = "kalapa370", VIP_DAY = 20, VIP_EMOJI = "💸";
export const isVipAccount = (name, a) => String(name || "").toLowerCase() === VIP_NAME && !!(a && a["d" + VIP_DAY]);
// Rôle ❤️ « Coup de cœur » : mêmes réglages que le VIP, en rose
export const LOVE_NAME = "lele", LOVE_EMOJI = "❤️";
export const isLoveName = name => String(name || "").trim().toLowerCase() === LOVE_NAME;
// Pseudo VIP : nom en jaune brillant + emoji. Le 💸 garde ses couleurs ; tout autre emoji prend la couleur du pseudo.
export function fillVipName(el, name, badge, prefix) {
  el.textContent = ""; if (prefix) el.append(prefix);
  const n = document.createElement("span"); const love = isLoveName(name); n.className = love ? "role-love" : "role-vip"; n.textContent = name; el.append(n);
  if (badge) { el.append(" "); const e = document.createElement("span"); e.className = "vip-emo" + (badge === VIP_EMOJI || badge === LOVE_EMOJI ? "" : love ? " love-tint" : " vip-tint"); e.textContent = badge; el.append(e); }
}
export const FX = { flake: { c: "❄", n: "Flocons classiques" }, star: { c: "✨", n: "Étincelles" }, gift: { c: "🎁", n: "Pluie de cadeaux" } };

// Une récompense = une liste d'éléments :
//  coin (n améliorations d'outil en pièces) · tool (n niveaux d'outil) · bag (n niveaux de sac) · fish (pièces Fish)
//  egg (œuf offert, x fois) · pet · mystery (tirage au sort) · badge · color (couleur du pseudo) · snow · snowfx (style de neige)
export const REWARDS = [
  { d: 1,  e: "❄️", n: "Neige sur MoDa",            items: [{ k: "snow" }] },
  { d: 2,  e: "⛏️", n: "Pioche du lutin",           items: [{ k: "tool", n: 3 }] },
  { d: 3,  e: "🐠", n: "Petit sac de pièces Fish",   items: [{ k: "fish", v: 40 }] },
  { d: 4,  e: "🥚", n: "Œuf de ferme offert",       items: [{ k: "egg", i: 0 }] },
  { d: 5,  e: "🎄", n: "Badge Sapin",               items: [{ k: "badge", e: "🎄" }] },
  { d: 6,  e: "🎒", n: "Sac du Père Noël",          items: [{ k: "bag", n: 3 }] },
  { d: 7,  e: "🎨", n: "Pseudo rouge Noël",         items: [{ k: "color", c: "#ff6b6b", n: "Rouge Noël" }] },
  { d: 8,  e: "🧝", n: "Lutin (pet de Noël)",       items: [{ k: "pet", p: PET.lutin }] },
  { d: 9,  e: "⛄", n: "Badge Bonhomme de neige",   items: [{ k: "badge", e: "⛄" }] },
  { d: 10, e: "🎲", n: "Cadeau mystère",            items: [{ k: "mystery" }] },
  { d: 11, e: "🐧", n: "Pingouin (pet de Noël)",    items: [{ k: "pet", p: PET.pingouin }] },
  { d: 12, e: "✨", n: "Neige étincelante",         items: [{ k: "snowfx", s: "star" }, { k: "fish", v: 120 }] },
  { d: 13, e: "🎁", n: "Badge Cadeau",              items: [{ k: "badge", e: "🎁" }, { k: "coin", n: 4 }] },
  { d: 14, e: "🪺", n: "Œuf des bois offert",       items: [{ k: "egg", i: 1 }] },
  { d: 15, e: "🐟", n: "Pièces Fish",                items: [{ k: "fish", v: 200 }] },
  { d: 16, e: "🦌", n: "Renne (pet de Noël)",       items: [{ k: "pet", p: PET.renne }] },
  { d: 17, e: "🧊", n: "Pseudo bleu glacé",         items: [{ k: "color", c: "#8fd8ff", n: "Bleu glacé" }] },
  { d: 18, e: "🔔", n: "Badge Cloche",              items: [{ k: "badge", e: "🔔" }, { k: "coin", n: 8 }] },
  { d: 19, e: "🛠️", n: "Kit complet du mineur",    items: [{ k: "tool", n: 6 }, { k: "bag", n: 2 }, { k: "fish", v: 150 }] },
  { d: 20, e: "🪺", n: "Deux œufs des bois",        items: [{ k: "egg", i: 1, x: 2 }] },
  { d: 21, e: "👑", n: "Pseudo doré",               items: [{ k: "color", c: "#ffd23f", n: "Or" }] },
  { d: 22, e: "⭐", n: "Badge Étoile + Bonhomme",   items: [{ k: "badge", e: "⭐" }, { k: "pet", p: PET.bonhomme }] },
  { d: 23, e: "💎", n: "Trésor du mineur",          items: [{ k: "badge", e: "🧦" }, { k: "egg", i: 2 }, { k: "coin", n: 30 }] },
  { d: 24, e: "🎅", n: "Grand final du Père Noël",  items: [{ k: "pet", p: PET.pere }, { k: "badge", e: "🎅" }, { k: "snowfx", s: "gift" }, { k: "fish", v: 300 }] },
  { d: 25, e: "🎮", n: "STA II complet", items: [{ k: "sta2" }] }
];
// Tirage au sort de la case « Cadeau mystère »
const MYSTERY = [{ k: "coin", n: 6 }, { k: "coin", n: 10 }, { k: "tool", n: 4 }, { k: "bag", n: 3 }, { k: "fish", v: 150 }, { k: "egg", i: 0 }, { k: "egg", i: 1 }];

const pad = n => String(n).padStart(2, "0");
const fmtCd = ms => { const s = Math.max(0, Math.floor(ms / 1000)), d = Math.floor(s / 86400); return (d ? d + " j " : "") + pad(Math.floor(s % 86400 / 3600)) + " h " + pad(Math.floor(s % 3600 / 60)) + " min " + pad(s % 60) + " s"; };
const dayName = d => new Date(openAt(d) + 7200000).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Paris" });

// Texte d'un élément (avant récupération : « ≈ » car les pièces dépendent de ton niveau)
export function itemText(it) {
  switch (it.k) {
    case "snow": return "❄️ Neige sur l'accueil (réglable dans 🎨 Personnalisation)";
    case "snowfx": return `✨ Style de neige : ${FX[it.s].n} (🎨 Personnalisation)`;
    case "sta2": return "🎮 STA II complet débloqué : accès immédiat au jeu !";
    case "vip": return "💸 Rôle VIP : pseudo jaune brillant, emoji 💸 et accès à tous les jeux (⚙️ Settings)";
    case "coin": return `⛏️ Mine Simulator : environ ${it.n} améliorations d'outil en pièces`;
    case "tool": return `⛏️ Mine Simulator : +${it.n} niveaux d'outil`;
    case "bag": return `🎒 Mine Simulator : +${it.n} niveaux de sac`;
    case "fish": return `🐟 Fish : +${it.v} pièces`;
    case "egg": return `${C.EGGS[it.i].e} Mine Simulator : ${it.x > 1 ? it.x + " × " : ""}${C.EGGS[it.i].n} offert (éclos tout de suite)`;
    case "pet": return `${C.PETS[it.p].e} Mine Simulator : pet ${C.PETS[it.p].n} (+${Math.round(C.PETS[it.p].m * 100)}% de gains)`;
    case "badge": return `${it.e} Badge à côté de ton pseudo (🎨 Personnalisation)`;
    case "color": return `🎨 Couleur de pseudo : ${it.n} (🎨 Personnalisation)`;
    case "mystery": return "🎲 Surprise tirée au sort : pièces, outils, sac, Fish ou œuf !";
  }
  return "";
}

export function createAdvent(env) {
  const { R, get, update, onValue, increment, runTransaction, $, h, toast, getMe, beep } = env;   // env.openSta2 : lance STA II (fourni par app.js)
  let pv = false, pvGot = false, welcomed = false, undo = [], tSnow = false, tBadge = "", tCol = "", tFx = "", off = 0, cl = {}, un = [], tk = 0, sel = 0, started = false, lastBadge = "", lastFx = "", panelOn = false, panelB = false, panelR = false, msg = "";
  const now = () => Date.now() + off;
  const christmasDay = () => pv || (now() >= openAt(25) && now() < openAt(26));
  let christmasTheme = false, previousSeason = null, prevTc = null, xPhase = 0, xBuilt = false, xTimer = 0;
  const has25 = () => has(25) || pvGot;
  const isOpen = d => now() >= openAt(d) && now() < openAt(d + 1);
  const has = d => !!cl["d" + d];
  const path = (...a) => R(`users/${getMe().uid}/${a.join("/")}`);
  // ----- rôle VIP (compte kalapa370, case 20) -----
  const vipName = () => { const m = getMe(); return !!m && String(m.name || "").toLowerCase() === VIP_NAME; };
  const isVip = () => vipName() && has(VIP_DAY);
  const isLove = () => isLoveName((getMe() || {}).name);
  const vipDecoOn = () => (isVip() || isLove()) && cl.roleDeco === "vip";
  const itemsOf = r => r.d === VIP_DAY && vipName() ? r.items.concat([{ k: "vip" }]) : r.items;   // récompense de base + VIP, seulement pour kalapa370
  let vipLast = false;
  function syncVip() { const m = getMe(); if (!m) return; const v = isVip(); m.vip = v; if (v !== vipLast) { vipLast = v; try { env.onVip && env.onVip(v); } catch { } } }

  // ----- petits utilitaires de sauvegarde (les jeux relisent leur sauvegarde à chaque entrée) -----
  async function readSim() { return C.sanitize((await get(path("sim"))).val()); }
  function addPet(s, p) {
    s.pets.push(p);
  }
  async function give(it) {
    switch (it.k) {
      case "coin": { const s = await readSim(), raw = Math.round(it.n * C.toolCost(s.tool)), v = Math.min(1e15, Math.max(150, raw || 150)); await update(path("sim"), { coins: increment(v) }); undo.push(() => update(path("sim"), { coins: increment(-v) })); return `⛏️ +${C.fmt(v)} pièces (Mine Simulator)`; }
      case "tool": { const s = await readSim(); await update(path("sim"), { tool: increment(it.n) }); undo.push(() => update(path("sim"), { tool: increment(-it.n) })); return `⛏️ Outil +${it.n} niveaux : niveau ${s.tool + it.n} (Mine Simulator)`; }
      case "bag": { const s = await readSim(); await update(path("sim"), { bagL: increment(it.n) }); undo.push(() => update(path("sim"), { bagL: increment(-it.n) })); return `🎒 Sac +${it.n} niveaux : niveau ${s.bagL + it.n} (Mine Simulator)`; }
      case "fish": await update(path("fish"), { c: increment(it.v) }); undo.push(() => update(path("fish"), { c: increment(-it.v) })); return `🐟 +${it.v} pièces (Fish)`;
      case "egg": {
        const s = await readSim(), e = C.EGGS[it.i], out = [];
        for (let j = 0; j < (it.x || 1); j++) { s.coins = e.cost; out.push(C.hatch(s, it.i)); }
        const before = s.pets.slice(0, s.pets.length - out.length);
        await update(path("sim"), { pets: s.pets }); undo.push(() => update(path("sim"), { pets: before }));
        return `${e.e} Œuf${out.length > 1 ? "s" : ""} éclos : ` + out.map(p => `${C.PETS[p].e} ${C.PETS[p].n} (${C.PETS[p].r})`).join(", ") + " !";
      }
      case "pet": { const s = await readSim(); const before = s.pets.slice(); addPet(s, it.p); await update(path("sim"), { pets: s.pets }); undo.push(() => update(path("sim"), { pets: before })); return `${C.PETS[it.p].e} ${C.PETS[it.p].n} rejoint ta collection !`; }
      case "mystery": return "🎲 " + await give(MYSTERY[Math.floor(Math.random() * MYSTERY.length)]);
      case "badge": return `${it.e} Badge débloqué : choisis-le dans 🎨 Personnalisation`;
      case "color": return `🎨 Couleur « ${it.n} » débloquée : 🎨 Personnalisation`;
      case "snow": return "❄️ Neige débloquée : règle-la dans 🎨 Personnalisation";
      case "snowfx": return `✨ Style de neige « ${FX[it.s].n} » débloqué : 🎨 Personnalisation`;
      case "sta2": return "🎮 STA II complet est maintenant débloqué pour ton compte !";
      case "vip": return "💸 Rôle VIP débloqué : équipe-le dans Settings";
    }
    return "";
  }

  async function claim(d) {
    const m = getMe(), r = REWARDS[d - 1]; if (!m || !r) return;
    if (has(d)) { toast("Déjà récupéré 🎁"); return false; }
    if (!isOpen(d)) { toast(now() < openAt(d) ? "Cette case n'est pas encore ouverte." : "Cette case était disponible uniquement le jour indiqué."); return; }
    let tx; try { tx = await runTransaction(path("advent", "d" + d), v => v ? undefined : 1); } catch { toast("Connexion impossible, réessaie"); return; }
    if (!tx.committed) { toast("Déjà récupéré 🎁"); return false; }
    undo = [];
    try {
      const out = []; for (const it of itemsOf(r)) { try { out.push(await give(it)); } catch (e) { console.error("[MoDa Avent] élément de récompense en échec", { day: d, item: it, error: e }); throw e; } }
      msg = "🎁 " + out.join(" · ");
      try { beep && beep(660, .15, "triangle", .05, 990); } catch { }
      toast(msg);
    } catch (e) {
      for (const u of undo.reverse()) { try { await u(); } catch (ue) { console.error("[MoDa Avent] annulation d'un élément impossible", ue); } }
      undo = [];
      try { await update(path("advent"), { ["d" + d]: null }); } catch (rollbackError) { console.error("[MoDa Avent] rollback impossible", rollbackError); }
      console.error(`[MoDa Avent] échec récompense case ${d}`, e);
      toast("Récompense non enregistrée" + (e && e.code ? ` (${e.code})` : "") + " — réessaie");
      render(); return false;
    }
    render(); return true;
  }

  // ----- neige et badge -----
  const snowUnlocked = () => has(1) || tSnow || cosm("snowfx").length > 0;   // un style de neige gagné (case 12, 24…) débloque aussi la neige, même sans la case 1
  function snowOn() { try { return localStorage.getItem("moda.snow") !== "0"; } catch { return true; } }
  // ----- cadeaux cosmétiques : tout est déduit des cases récupérées, la sélection est dans users/<uid>/advent { sel, col, fx } -----
  const cosm = k => REWARDS.filter(r => has(r.d)).flatMap(r => r.items.filter(i => i.k === k));
  const badgesUnlocked = () => cosm("badge").map(i => i.e).concat(isVip() ? [VIP_EMOJI] : [], isLove() ? [LOVE_EMOJI] : []);
  const colorsUnlocked = () => cosm("color").map(i => i.c);
  const fxUnlocked = () => ["flake", ...cosm("snowfx").map(i => i.s)];
  const curBadge = () => tBadge || (badgesUnlocked().includes(cl.sel) ? cl.sel : "");
  const curCol = () => tCol || (colorsUnlocked().includes(cl.col) ? cl.col : "");
  const curFx = () => tFx || (fxUnlocked().includes(cl.fx) ? cl.fx : "flake");
  function applySnow() {
    const box = $("snow"); if (!box) return;
    const on = (snowUnlocked() || christmasDay()) && snowOn() && !matchMedia("(prefers-reduced-motion:reduce)").matches;
    if (!on) { box.textContent = ""; lastFx = ""; return; }
    const fx = curFx(); if (box.childElementCount && lastFx === fx) return;
    box.textContent = ""; lastFx = fx;
    const n = (window.innerWidth < 700) ? 14 : 26;
    for (let i = 0; i < n; i++) { const f = document.createElement("i"); f.textContent = FX[fx].c; f.style.cssText = `left:${Math.random() * 100}%;font-size:${10 + Math.random() * 14}px;animation-duration:${8 + Math.random() * 10}s;animation-delay:${-Math.random() * 14}s;color:#dff3ff`; box.append(f); }
  }
  function applyRoleDeco() {
    const w = $("who"), m = getMe(); if (!w || !m) return;
    const d = m.owner && cl.roleDeco === "owner" ? "owner" : m.tester && cl.roleDeco === "tester" ? "tester" : "";
    w.classList.toggle("role-owner", d === "owner"); w.classList.toggle("role-tester", d === "tester");
  }
  function applyBadge() {
    const w = $("who"); if (!w || !getMe()) return;
    const mv = getMe();
    if (vipDecoOn()) {   // pseudo VIP : jaune brillant, emoji rendu à part (💸 garde ses couleurs, les autres prennent le jaune)
      fillVipName(w, mv.name, curBadge()); w.dataset.vipOn = "1"; lastBadge = ""; w.style.color = ""; applyRoleDeco(); return;
    }
    if (w.dataset.vipOn) { delete w.dataset.vipOn; w.textContent = mv.name + (mv.owner ? " ★" : mv.tester ? " 🔨" : ""); lastBadge = ""; }
    let t = w.textContent; if (lastBadge && t.endsWith(" " + lastBadge)) t = t.slice(0, -(lastBadge.length + 1));
    const b = curBadge(); lastBadge = b; w.textContent = t + (b ? " " + b : ""); w.style.color = curCol(); applyRoleDeco();
  }

  // ----- Noël : accueil animé et déblocage de STA II -----
  function setSeasonSafe(k) { if (window.__setSeason) window.__setSeason(k); else if (k) document.documentElement.setAttribute("data-season", k); else document.documentElement.removeAttribute("data-season"); }
  function clearXmasUI() { const old = document.getElementById("xmasWelcome"); if (old) old.remove(); const ch = document.getElementById("xmasChoice"); if (ch) ch.remove(); const arrow = document.getElementById("xmasArrow"); if (arrow) arrow.remove(); if (window.__clearMoDaXmasGuide) window.__clearMoDaXmasGuide(); }
  function christmasThemeTick() {
    const active = christmasDay();
    if (active && !christmasTheme) { previousSeason = window.__seasonCur ? window.__seasonCur() : document.documentElement.getAttribute("data-season"); setSeasonSafe("winter"); document.documentElement.setAttribute("data-xmas", "1"); christmasTheme = true; const tc = document.querySelector('meta[name="theme-color"]'); if (tc) { prevTc = tc.getAttribute("content"); tc.setAttribute("content", "#4a0f1c"); } applySnow(); }
    if (!active && christmasTheme) { setSeasonSafe(previousSeason); document.documentElement.removeAttribute("data-xmas"); christmasTheme = false; const tc = document.querySelector('meta[name="theme-color"]'); if (tc && prevTc != null && !window.__setSeason) tc.setAttribute("content", prevTc); clearXmasUI(); applySnow(); }
  }
  function xmasModal(title, message, buttons) {
    const old = document.getElementById("xmasChoice"); if (old) old.remove();
    const shade = h("div"); shade.id = "xmasChoice"; shade.className = "xmas-shade";
    const card = h("div"); card.className = "xmas-choice";
    const close = h("button", "✕", () => shade.remove()); close.className = "xmas-close"; close.setAttribute("aria-label", "Fermer");
    card.append(close, h("div", "🎄✨🎁"), h("h2", title), h("p", message));
    const row = h("div"); row.className = "xmas-actions"; buttons.forEach(({label, cls, fn}) => { const b=h("button",label,fn); b.className=cls||""; b.type="button"; row.append(b); });
    card.append(row); shade.append(card); document.body.append(shade); return shade;
  }
  function welcome(force) {
    const m = getMe();
    if (!christmasDay()) return;
    const welcomeKey="moda.xmas.welcome.2026."+(m&&m.uid||"guest");
    let seen=false; try { seen=localStorage.getItem(welcomeKey)==="1"; } catch {}
    if ((seen && !force) || document.getElementById("xmasWelcome")) return;
    if (!force) { try { localStorage.setItem(welcomeKey,"1"); } catch {} }
    const shade=h("div"); shade.id="xmasWelcome"; shade.className="xmas-shade xmas-welcome";
    const card=h("div"); card.className="xmas-choice xmas-greeting";
    card.append(h("div","🎅🏻 ✨ 🎄"),h("div","JOYEUX NOËL !"),h("p","Un cadeau spécial t’attend dans le calendrier de l’Avent !"));
    const go=h("button","Montrer l’onglet Avent 🎁",()=>{
      shade.remove();
      const target=$("tbAdv");
      if (!target) return;
      window.__clearMoDaXmasGuide?.(); try { target.scrollIntoView({ block: "nearest", inline: "center" }); } catch {}
      const arrow=h("div","👇"); arrow.id="xmasArrow"; arrow.style.right="auto";
      const placeArrow=()=>{
        const rect=target.getBoundingClientRect(),pointsUp=rect.top<110;
        arrow.textContent=pointsUp?"👆":"👇";
        arrow.style.left=(rect.left+rect.width/2-24)+"px";
        arrow.style.top=(pointsUp?Math.min(window.innerHeight-58,rect.bottom+4):Math.max(70,rect.top-62))+"px";
      };
      document.body.append(arrow); placeArrow();
      arrow.setAttribute("aria-hidden","true");
      arrow.classList.add("xmas-arrow-pulse");
      target.classList.add("xmas-tab-guide");
      window.addEventListener("scroll",placeArrow,{passive:true}); window.addEventListener("resize",placeArrow);
      const timer=setTimeout(()=>{if(window.__clearMoDaXmasGuide===cleanup)window.__clearMoDaXmasGuide=null;cleanup()},30000); const cleanup=()=>{clearTimeout(timer);window.removeEventListener("scroll",placeArrow);window.removeEventListener("resize",placeArrow);arrow.remove();target.classList.remove("xmas-tab-guide")}; window.__clearMoDaXmasGuide=cleanup;
    });
    go.className="xmas-yes"; go.type="button"; card.append(go);
    shade.append(card); document.body.append(shade);
  }

  // ----- case 25 : débloque STA II (sta2.js écoute users/<uid>/advent/d25) -----
  function openSta2() { try { env.openSta2 && env.openSta2(); } catch (e) { console.error("[MoDa Avent] ouverture de STA II impossible", e); } }
  async function askSta2() {
    if (pv) {   // aperçu owner : on simule, rien n'est écrit dans Firebase
      if (pvGot) { openSta2(); return; }
      pvGot = true; toast("🧪 Aperçu : STA II débloqué (rien n'est enregistré)"); dot(); render(); return;
    }
    if (has(25)) { openSta2(); return; }
    const ok = await claim(25);
    if (ok) openSta2();
  }
  // Aperçu réservé aux owners : simule le 25 décembre (thème, message de bienvenue, case 25) sans rien écrire
  function previewXmas(on) {
    const m = getMe(); if (!m || !m.owner) return null;
    on = !!on; if (on === pv) return pv;
    pv = on; pvGot = false;
    christmasThemeTick(); dot();
    if (on) { welcome(true); try { window.__placePerso && window.__placePerso(); } catch { } } else clearXmasUI();
    clearTimeout(xTimer); xPhase = 0; xBuilt = false; const bx = $("advBox"); if (bx) delete bx.dataset.x25;
    if (panelOn) render();
    return pv;
  }

  // ----- affichage -----
  function dot() {
    const el = $("advDot"); if (!el) return;
    const m = getMe(), any = m && (REWARDS.some(r => isOpen(r.d) && !has(r.d)) || (pv && !pvGot));
    el.hidden = !any;
  }
  function door(d) {
    const r = REWARDS[d - 1], op = isOpen(d), got = has(d);
    const b = h("button", null, () => { sel = d; msg = ""; render(); }); b.type = "button";
    b.className = "advd" + (got ? " ok" : op ? " can" : " lock") + (sel === d ? " sel" : "");
    b.append(h("span", String(d)), h("small", got ? r.e : op ? "🎁" : "🔒"));
    b.setAttribute("aria-label", `Case ${d}`); return b;
  }
  function detail() {
    const box = h("div"); box.className = "advcard";
    if (!sel) { box.append(h("div", "Touche une case pour voir ta récompense 🎄")); return box; }
    const r = REWARDS[sel - 1], op = isOpen(sel), got = has(sel);
    box.append(h("div", `Case ${sel} · ${dayName(sel)}`)); box.lastChild.className = "hint";
    if (sel === 25) { box.append(h("div", "🎮"), h("b", "STA II complet"), h("div", "Le cadeau de Noël : ouvre-le le 25 décembre pour jouer à STA II en avance !")); box.lastChild.className = "hint"; return box; }
    if (!op && !got) {
      const expired = now() >= openAt(sel + 1);
      box.append(h("div", "🔒"), h("b", expired ? "Case refermée" : "Récompense surprise !"),
        h("div", expired ? "Cette case était disponible uniquement le " + dayName(sel) + ". Elle n'a pas été récupérée à temps." : "S'ouvre dans " + fmtCd(openAt(sel) - now())));
      box.lastChild.className = "hint"; return box;
    }
    const big = h("div", r.e); big.className = "advemo"; box.append(big, h("b", r.n));
    itemsOf(r).forEach(it => { const p = h("div", itemText(it)); p.className = "hint"; box.append(p); });
    const row = h("div"); row.className = "row"; row.style.justifyContent = "center";
    if (op || got) {
      const b = h("button", got ? "✅ Déjà récupéré" : "🎁 Récupérer", () => claim(sel)); b.type = "button"; b.disabled = got; row.append(b);
    } else { const t = h("div", (now() >= openAt(sel + 1) ? "Case refermée : elle n'est plus récupérable." : "Pas encore ouverte : " + fmtCd(openAt(sel) - now()))); t.className = "hint"; box.append(t); }
    box.append(row);
    if (msg) { const m = h("div", msg); m.className = "hint good"; box.append(m); }
    return box;
  }
  // ----- 🎨 Personnalisation : badge, couleur du pseudo, neige -----
  async function setPref(key, val) { try { await update(path("advent"), { [key]: val || null }); } catch { toast("Impossible de changer ce réglage"); } }
  function tile(emoji, sub, cls, fn, label) {
    const b = h("button", null, fn); b.type = "button"; b.className = "bdg " + cls; b.setAttribute("aria-label", label);
    if (typeof emoji === "string") b.append(h("span", emoji)); else b.append(emoji);
    b.append(h("small", sub)); if (cls.includes("sel")) b.setAttribute("aria-pressed", "true"); return b;
  }
  const state = d => has(d) ? "got" : isOpen(d) ? "can" : "lock";
  const shown = d => has(d) || isOpen(d);
  function section(root, title, hint, tiles) {
    const t = h("h3", title); t.className = "gh"; root.append(t);
    if (hint) { const p = h("div", hint); p.className = "hint"; root.append(p); }
    const g = h("div"); g.className = "bdgrid"; tiles.forEach(x => g.append(x)); root.append(g);
  }
  async function chooseRoleDeco(value) {
    const m = getMe(); if (!m || (value === "owner" && !m.owner) || (value === "tester" && !m.tester) || (value === "vip" && !isVip() && !isLove())) return;
    try { await update(path("advent"), { roleDeco: value || null }); }
    catch { toast("Impossible de changer cette décoration"); }
  }
  function renderRoleDeco() {
    const root = $("setRoleDeco"), heading = $("setRoleDecoH"), m = getMe(); if (!root) return;
    const vip = isVip(), love = isLove(), allowed = !!(m && (m.owner || m.tester || vip || love));
    root.textContent = ""; root.hidden = !allowed; if (heading) heading.hidden = !allowed; if (!allowed) return;
    const tiles = [tile("🚫", "Aucun", !cl.roleDeco ? "sel" : "", () => chooseRoleDeco(""), "Aucune décoration de rôle")];
    if (m.owner || m.tester) {
      const role = m.owner ? "owner" : "tester", title = m.owner ? "🌈 Owner" : "🔨 Testeur";
      tiles.push(tile(m.owner ? "🌈" : "🔨", title, cl.roleDeco === role ? "sel" : "", () => chooseRoleDeco(role), title));
    }
    if (vip) tiles.push(tile("💸", "VIP", cl.roleDeco === "vip" ? "sel" : "", () => chooseRoleDeco("vip"), "Décoration VIP"));
    if (!love || m.owner || m.tester) section(root, "✨ Décorations de rôle", "Ces décorations remplacent la couleur de pseudo de Noël lorsqu'elles sont équipées.", tiles);
    if (love) {
      tiles.push(tile("💗", "Coup de cœur", cl.roleDeco === "vip" ? "sel" : "", () => chooseRoleDeco("vip"), "Pseudo rose brillant"));
      const b = curBadge(), pick = v => () => { tBadge = ""; update(path("advent"), { sel: v }).catch(() => toast("Impossible de changer cet emoji")); };
      section(root, "❤️ Coup de cœur", "Le pseudo rose brillant remplace la couleur de Noël.", [tiles[0], tiles[tiles.length - 1]]);
      section(root, "❤️ Emoji", "Affiché à côté de ton pseudo.", [
        tile("🚫", "Aucun", b ? "" : "sel", pick(null), "Aucun emoji"),
        tile(LOVE_EMOJI, b === LOVE_EMOJI ? "Équipé" : "Équiper", b === LOVE_EMOJI ? "sel" : "", pick(LOVE_EMOJI), "Emoji cœur")
      ]);
      return;
    }
    if (vip) {   // emoji VIP : même emplacement que les badges de Noël (un seul emoji à côté du pseudo)
      const b = curBadge();
      section(root, "💸 Emoji VIP", "Le 💸 garde ses couleurs. Avec la décoration VIP, tout autre emoji (🎄…) prend la couleur jaune du pseudo.", [
        tile("🚫", "Aucun", b ? "" : "sel", () => { tBadge = ""; update(path("advent"), { sel: null }).catch(() => toast("Impossible de changer cet emoji")); }, "Aucun emoji"),
        tile(VIP_EMOJI, b === VIP_EMOJI ? "Équipé" : "Équiper", b === VIP_EMOJI ? "sel" : "", () => { tBadge = ""; update(path("advent"), { sel: VIP_EMOJI }).catch(() => toast("Impossible de changer cet emoji")); }, "Emoji 💸")
      ]);
    }
  }
  function renderBadges() {
    const root = $("badgeBox"); if (!root || !getMe()) return;
    root.textContent = "";
    const m = getMe();
    // Avant l'ouverture publique, seuls les owners et testeurs peuvent consulter les badges.
    if (now() < openAt(1) && !(m.owner || m.tester)) {
      const head = h("div"); head.className = "advhd";
      const title = h("div", "🎨 La personnalisation ouvre bientôt !");
      title.className = "advt";
      const countdown = h("div", fmtCd(openAt(1) - now()));
      countdown.className = "advcd";
      head.append(title, countdown);
      const note = h("div", "Les owners et testeurs peuvent accéder à la personnalisation avant l'ouverture.");
      note.className = "hint"; note.style.textAlign = "center"; note.style.marginTop = "10px";
      root.append(head, note);
      return;
    }
    const b = curBadge(), c = curCol();
    const pv = h("div", m.name + (m.owner ? " ★" : m.tester ? " 🔨" : "") + (b ? " " + b : "")); pv.className = "bdprev"; if (c) pv.style.color = c;
    if (vipDecoOn()) { fillVipName(pv, m.name, b); pv.style.color = ""; }
    const ph = h("div", "Aperçu de ton pseudo"); ph.className = "hint"; ph.style.textAlign = "center"; root.append(pv, ph);
    // Badges
    const bt = [tile("🚫", "Aucun", b ? "" : "sel", () => { tBadge = ""; update(path("advent"), { sel: null }).catch(() => toast("Impossible de changer ce badge")); }, "Aucun badge")];
    REWARDS.forEach(r => r.items.filter(i => i.k === "badge").forEach(i => {
      const st = state(r.d), on = st === "got";
      if (!shown(r.d)) { bt.push(tile("❓", `Case ${r.d}`, "lock", () => { }, `Badge de la case ${r.d}`)); return; }
      bt.push(tile(i.e, on ? (b === i.e ? "Équipé" : "Choisir") : st === "can" ? `Case ${r.d} 🎁` : `Case ${r.d}`, (on ? "" : st === "can" ? "can" : "lock") + (b === i.e ? " sel" : ""),
        on ? () => { tBadge = ""; update(path("advent"), { sel: i.e }).catch(() => toast("Impossible de changer ce badge")); } : () => toast(st === "can" ? `Récupère d'abord la case ${r.d} dans l'onglet 🎄 Avent` : `Ce badge s'ouvre le ${r.d} décembre`), `Badge ${i.e}`));
    }));
    if (isVip()) bt.push(tile(VIP_EMOJI, b === VIP_EMOJI ? "Équipé" : "VIP", b === VIP_EMOJI ? "sel" : "", () => { tBadge = ""; update(path("advent"), { sel: VIP_EMOJI }).catch(() => toast("Impossible de changer ce badge")); }, "Emoji VIP 💸"));
    section(root, `🏅 Badge (${badgesUnlocked().length} / ${bt.length - 1})`, "Affiché à côté de ton pseudo.", bt);
    // Couleurs : conservées mais verrouillées pendant une décoration de rôle (Owner / Testeur / VIP).
    const roleActive = (m.owner && cl.roleDeco === "owner") || (m.tester && cl.roleDeco === "tester") || vipDecoOn();
    const sw = col => { const s = h("span"); s.className = "bdsw"; s.style.background = col; return s; };
    const colorHint = roleActive ? "🔒 Déséquipe la décoration de rôle pour modifier la couleur. Ta couleur actuelle sera conservée." : "Visible en haut de l’écran."; 
    const colorTile = (emoji, sub, cls, fn, label) => tile(emoji, sub, cls + (roleActive ? " lock" : ""), roleActive ? () => toast("🔒 Déséquipe d’abord la décoration de rôle.") : fn, label);
    const ct = [colorTile(sw("var(--ink)"), "Normal", c ? "" : "sel", () => { tCol = ""; setPref("col", ""); }, "Couleur normale")];
    REWARDS.forEach(r => r.items.filter(i => i.k === "color").forEach(i => {
      const st = state(r.d), on = st === "got";
      if (!shown(r.d)) { ct.push(colorTile("❓", `Case ${r.d}`, "lock", () => { }, `Couleur de la case ${r.d}`)); return; }
      ct.push(colorTile(sw(i.c), on ? i.n : `Case ${r.d}`, (on ? "" : st === "can" ? "can" : "lock") + (c === i.c ? " sel" : ""),
        on ? () => { tCol = ""; setPref("col", i.c); } : () => toast(st === "can" ? `Récupère d'abord la case ${r.d} dans l'onglet 🎄 Avent` : `Cette couleur s'ouvre le ${r.d} décembre`), `Couleur ${i.n}`));
    }));
    section(root, "🎨 Couleur du pseudo", "Visible en haut de l'écran.", ct);
    // Neige
    const snow = snowUnlocked(), fx = curFx();
    const sh = h("h3", "❄️ Neige"); sh.className = "gh"; root.append(sh);
    if (!snow) {
      const p = h("div", shown(1) ? "Récupère la case 1 dans l'onglet 🎄 Avent pour débloquer la neige." : (now() >= openAt(25) ? "La neige était un cadeau du calendrier de l'avent, qui est terminé." : "La neige arrive avec la case 1 du calendrier.")); p.className = "hint"; root.append(p);
    } else {
      const row = h("div"); row.className = "setrow";
      const l = h("div"); l.append(h("b", "Neige sur l'accueil"));
      const t = h("button", null, () => { try { localStorage.setItem("moda.snow", snowOn() ? "0" : "1"); } catch { } applySnow(); renderBadges(); }); t.type = "button"; t.className = "tgl"; t.setAttribute("role", "switch"); t.setAttribute("aria-checked", String(snowOn())); t.setAttribute("aria-label", "Neige");
      row.append(l, t); root.append(row);
      const ft = Object.keys(FX).map(k => {
        const un = fxUnlocked().includes(k) || tFx === k;
        if (un) return tile(FX[k].c, FX[k].n, fx === k ? "sel" : "", () => { tFx = ""; setPref("fx", k === "flake" ? "" : k); }, FX[k].n);
        const r = REWARDS.find(r => r.items.some(i => i.k === "snowfx" && i.s === k));
        return shown(r.d) ? tile(FX[k].c, `Case ${r.d}`, "lock", () => toast(`À débloquer avec la case ${r.d} de l'avent`), FX[k].n) : tile("❓", `Case ${r.d}`, "lock", () => { }, "Style de neige à débloquer");
      });
      const g = h("div"); g.className = "bdgrid"; ft.forEach(x => g.append(x)); root.append(g);
    }
  }
  function render() {
    const root = $("advBox"); if (!root || !getMe()) return;
    const sig25 = () => (has25() ? 1 : 0) + "" + (pv ? 1 : 0);
    if (christmasDay()) {   // pendant l'animation, ou quand rien n'a changé, on ne reconstruit pas (sinon ça clignote et le clic est perdu)
      if (xPhase === 1 && xBuilt) return;
      if (xPhase === 2 && root.dataset.x25 === sig25() && root.querySelector(".adv25")) return;
    }
    const firstBuild = !root.dataset.x25; delete root.dataset.x25;
    root.textContent = "";
    const before = !pv && now() < openAt(1);
    const head = h("div"); head.className = "advhd";
    if (before) {
      head.append(h("div", "🎄 Le calendrier de l'avent ouvre bientôt !"), h("div", fmtCd(openAt(1) - now())));
      head.firstChild.className = "advt"; head.lastChild.className = "advcd";
    } else {
      const tot = christmasDay() ? 25 : 24, n = REWARDS.filter(r => r.d <= tot && has(r.d)).length, av = REWARDS.filter(r => isOpen(r.d) && !has(r.d)).length + (pv && !pvGot ? 1 : 0);
      head.append(h("div", `🎄 ${n + (pvGot && !has(25) ? 1 : 0)} / ${tot} cadeaux récupérés`), h("div", av ? `🎁 ${av} case${av > 1 ? "s" : ""} à ouvrir !` : "Reviens demain à minuit pour la prochaine case."));
      head.firstChild.className = "advt"; head.lastChild.className = "hint";
    }
    root.append(head);
    if (before) {   // avant décembre, aucune case 25 visible
      const g = h("div"); g.className = "advg advblur"; for (let d = 1; d <= 24; d++) g.append(door(d)); root.append(g); root.append(detail()); return;
    }
    if (christmasDay()) {
      if (xPhase === 0) { let reduced = false; try { reduced = matchMedia("(prefers-reduced-motion:reduce)").matches; } catch { } xPhase = reduced ? 2 : 1; }
      if (xPhase === 1) {   // les 24 cases s'envolent une par une, puis la 25 apparaît
        const grid = h("div"); grid.className = "advg"; grid.style.pointerEvents = "none";
        for (let d = 1; d <= 24; d++) grid.append(door(d));
        root.append(grid); xBuilt = true;
        const doors = Array.from(grid.children), order = doors.map((_, i) => i).sort(() => Math.random() - 0.5), STEP = 70, DUR = 450;
        requestAnimationFrame(() => requestAnimationFrame(() => order.forEach((idx, n) => {
          const e = doors[idx]; e.style.transition = `opacity ${DUR}ms ease, transform ${DUR}ms ease`; e.style.transitionDelay = (n * STEP) + "ms";
          e.style.opacity = "0"; e.style.transform = "scale(.2) rotate(30deg)";
        })));
        clearTimeout(xTimer); xTimer = setTimeout(() => { xPhase = 2; xBuilt = false; if (panelOn) render(); }, 24 * STEP + DUR + 300);
        return;
      }
      const special = h("button", null); special.type = "button"; special.className = "adv25" + (firstBuild ? " adv25-in" : ""); special.setAttribute("aria-label", "Ouvrir la case 25 et débloquer STA II");
      special.append(h("strong", "25"), h("span", "🎮"), h("b", has25() ? "STA II débloqué !" : "Ton cadeau de Noël"), h("small", has25() ? "Clique pour lancer STA II" : "Clique pour découvrir ton cadeau"));
      special.onclick = askSta2; root.append(special); root.dataset.x25 = sig25();
      if (pv) { const t = h("div", "🧪 Aperçu owner : rien n'est enregistré."); t.className = "hint"; t.style.cssText = "text-align:center;margin-top:8px"; const stop = h("button", "⏹️ Arrêter l'aperçu", () => { previewXmas(false); const b = $("thXmas"); if (b) b.textContent = "🎄 Tester le 25 décembre"; render(); }); stop.type = "button"; stop.className = "alt mini"; stop.style.marginTop = "6px"; root.append(t, stop); }
      return;
    }
    const g = h("div"); g.className = "advg"; for (let d = 1; d <= 24; d++) g.append(door(d));
    root.append(g, detail());
    const hn = h("div", "🎨 Badges, couleurs de pseudo et neige : onglet « Personnalisation »."); hn.className = "hint"; hn.style.textAlign = "center"; hn.style.marginTop = "10px"; root.append(hn);
  }
  function loop() { clearInterval(tk); tk = setInterval(() => { christmasThemeTick(); dot(); if (panelOn) render(); if (panelB) renderBadges(); if (panelR) renderRoleDeco(); }, 1000); }

  return {
    start() {
      if (started) return; started = true; cl = {};
      un.push(onValue(R(".info/serverTimeOffset"), s => { off = +s.val() || 0; christmasThemeTick(); if (!welcomed) { welcomed = true; welcome(); } dot(); if (panelOn) render(); if (panelB) renderBadges(); if (panelR) renderRoleDeco(); }));
      un.push(onValue(path("advent"), s => { cl = s.val() || {}; syncVip(); dot(); applySnow(); applyBadge(); try { env.onDeco && env.onDeco(); } catch { } if (panelOn) render(); if (panelB) renderBadges(); if (panelR) renderRoleDeco(); }, () => { }));
      loop(); christmasThemeTick();
    },
    stop() { started = false; welcomed = false; clearTimeout(xTimer); xPhase = 0; xBuilt = false; pv = false; pvGot = false; if (christmasTheme) { setSeasonSafe(previousSeason); document.documentElement.removeAttribute("data-xmas"); christmasTheme = false; } clearXmasUI(); panelOn = false; panelB = false; panelR = false; un.forEach(f => { try { f(); } catch { } }); un = []; clearInterval(tk); tk = 0; cl = {}; { const mm = getMe(); if (mm) mm.vip = false; } vipLast = false; lastBadge = ""; lastFx = ""; tSnow = false; tBadge = ""; tCol = ""; tFx = ""; sel = 0; const s = $("snow"); if (s) s.textContent = ""; const d = $("advDot"); if (d) d.hidden = true; const w = $("who"); if (w) w.style.color = ""; },
    open() { panelOn = true; clearTimeout(xTimer); xPhase = 0; xBuilt = false; const bx = $("advBox"); if (bx) delete bx.dataset.x25; if (!sel) { const f = REWARDS.find(r => isOpen(r.d) && !has(r.d)); if (f) sel = f.d; } render(); },
    welcome,
    previewXmas,
    isPreview: () => pv,
    serverNow: now,
    close() { panelOn = false; clearTimeout(xTimer); xPhase = 0; xBuilt = false; },
    openBadges() { panelB = true; renderBadges(); },
    closeBadges() { panelB = false; },
    openRoleDeco() { panelR = true; renderRoleDeco(); },
    closeRoleDeco() { panelR = false; },
    refreshBadge: applyBadge,
    vipTag: () => vipDecoOn() ? { vp: 1, ...(curBadge() ? { ve: curBadge() } : {}) } : {},   // étiquette VIP écrite dans le lobby (purement visuelle)
    refreshRoleDeco: applyRoleDeco,
    isOver: () => !pv && now() >= openAt(26)   // l'avent est fini le 26 décembre à minuit (Paris) : la personnalisation passe dans Settings
  };
}
