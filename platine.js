/* MoDa : trophées platine 🏆 — chaque jeu a ses trophées ; les avoir tous donne son platine.
   Jeux à sauvegarde : lus dans la sauvegarde existante. Jeux à manches : parties et victoires comptées depuis le lobby.
   Données : users/<uid>/plat {u:{trophée:date}, g:{jeu:{p,w}}} + copie locale en secours. */
const MIN_ROUND = 30000;   // une manche de moins de 30 s ne compte pas (anti-triche simple)
const T = (name, goal, val) => ({ name, goal, val });
const num = v => (Number.isFinite(+v) ? +v : 0);
const list = v => (Array.isArray(v) ? v : Object.values(v || {}));
const json = v => { if (typeof v !== "string") return v || {}; try { return JSON.parse(v) || {}; } catch { return {}; } };
const sum = v => list(v).reduce((a, b) => a + num(b), 0);
const bits = v => (num(v) >>> 0).toString(2).split("1").length - 1;

const played = (...g) => g.map(n => T(n === 1 ? "Joue ta première manche" : `Joue ${n} manches`, n, s => s.p));
const won = (...g) => g.map(n => T(n === 1 ? "Gagne une manche" : `Gagne ${n} manches`, n, s => s.w));
const versus = () => [...played(1, 25), ...won(1, 10, 25)];
const coop = () => played(1, 10, 25, 50);

export const GAMES = {
  snake: { n: "🐍 Snake", t: versus() },
  br: { n: "🪂 Battle Royale", t: versus() },
  tk: { n: "💥 Tanks", t: versus() },
  sumo: { n: "🤼 Sumo Arena", t: versus() },
  amog: { n: "🚀 Amog Us", t: versus() },
  surv: { n: "🧟 Survie coop", t: coop() },
  lab: { n: "🗝️ Évasion coop", t: coop() },
  barre: { n: "🌀 La barre malicieuse", t: coop() },
  blockdash: { n: "🧱 Block Dash", t: coop() },
  sim: { n: "⛏️ Mine Simulator", save: ["sim"], t: [
    T("Gagne 10 000 pièces au total", 1e4, s => s.sim.total), T("Débloque les 4 zones", 4, s => s.sim.zones),
    T("Obtiens un pet brillant", 1, s => +list(s.sim.pets).some(p => p >= 17)),
    T("Fais une renaissance", 1, s => s.sim.rb), T("Fais 5 renaissances", 5, s => s.sim.rb)] },
  fruit: { n: "🍎 Fruit Forager", save: ["fruit"], t: [
    T("Atteins le niveau 5", 5, s => s.fruit.lvl), T("Atteins le niveau 15", 15, s => s.fruit.lvl),
    T("Achète le plus grand sac", 2, s => s.fruit.bag), T("Achète les Iron Boots", 2, s => s.fruit.boots),
    T("Gagne 5 000 pièces au total", 5000, s => s.fruit.total)] },
  highway: { n: "🛣️ Highway Builder", save: ["highway"], t: [
    T("Termine une autoroute", 1, s => s.highway.done), T("Termine 3 autoroutes", 3, s => s.highway.done),
    T("Termine 10 autoroutes", 10, s => s.highway.done), T("Possède 25 unités", 25, s => sum(s.highway.units))] },
  dino: { n: "🦖 Dino game", save: ["dino"], t: [
    T("Score de 500", 500, s => s.dino.best), T("Score de 2 000", 2000, s => s.dino.best), T("Score de 5 000", 5000, s => s.dino.best),
    T("Bats un boss", 1, s => s.dino.boss), T("Bats 10 boss", 10, s => s.dino.boss)] },
  fish: { n: "🐟 Feed & Grow: Fish", save: ["fish", "rank"], t: [
    T("Mange 1 poisson en une vie", 1, s => s.rank.k), T("Mange 10 poissons en une vie", 10, s => s.rank.k),
    T("Nage 5 000 m", 5000, s => s.rank.d), T("Possède 3 poissons", 3, s => list(s.fish.o).length),
    T("Possède 6 poissons", 6, s => list(s.fish.o).length)] },
  candy: { n: "🍬 Sell Candy", save: ["candy"], t: [
    T("Aie 50 gemmes", 50, s => s.candy.g), T("Aie 200 gemmes", 200, s => s.candy.g),
    T("Achète 1 amélioration", 1, s => sum(s.candy.u)), T("Achète 10 améliorations", 10, s => sum(s.candy.u)),
    T("Toutes les améliorations au max", 25, s => sum(s.candy.u))] },
  sta: { n: "STA I", save: ["sta", "sta2"], t: [
    T("Aie $10 000", 1e4, s => s.sta), T("Aie $100 000", 1e5, s => s.sta), T("Aie $1 000 000", 1e6, s => s.sta),
    T("Achète le garage", 1, s => s.sta2.g), T("Achète une maison", 1, s => bits(s.sta2.ho))] },
  sta2: { n: "STA II", save: ["sta2"], t: [
    T("Réussis le casse", 11, s => s.sta2.step), T("Termine le chapitre « Dossier brûlant »", 23, s => s.sta2.step),
    T("Termine la saison 1", 42, s => s.sta2.step), T("Termine la saison 2", 500, s => s.sta2.arcv)] }
};

export function createPlatine({ R, get, update, increment, $, toast, getMe, hidden }) {
  let data = { u: {}, g: {} }, saves = {}, uid = "", seen = null, timer = 0, box = null, busy = null;
  const key = () => "moda.plat." + uid;
  const keep = () => { try { localStorage.setItem(key(), JSON.stringify(data)); } catch { } };
  const read = async p => { try { return (await get(R(p))).val(); } catch { return null; } };
  const stats = id => {
    const g = data.g[id] || {}, s = { p: num(g.p), w: num(g.w) };
    for (const k of GAMES[id].save || []) s[k] = saves[k] || {};
    if (s.sta !== undefined) s.sta = num(saves.sta);
    return s;
  };
  const done = (id, i) => !!data.u[`${id}_${i}`];
  const isPlat = id => GAMES[id].t.every((_, i) => done(id, i));

  async function load() {
    const me = getMe(); if (!me) return false;
    if (uid !== me.uid) { uid = me.uid; data = { u: {}, g: {} }; try { data = { ...data, ...JSON.parse(localStorage.getItem(key()) || "{}") }; } catch { } }
    const remote = await read(`users/${uid}/plat`) || {};
    data.u = { ...data.u, ...(remote.u || {}) };
    for (const [id, g] of Object.entries(remote.g || {})) {
      const l = data.g[id] || {}; data.g[id] = { p: Math.max(num(l.p), num(g.p)), w: Math.max(num(l.w), num(g.w)) };
    }
    const [sim, fruit, highway, dino, fish, candy, sta, sta2, rank] = await Promise.all(
      ["sim", "fruit", "highway", "dino", "fish", "candy", "sta", "sta2"].map(k => read(`users/${uid}/${k}`)).concat(read(`fishRank/${uid}`)));
    saves = { sim, fruit, highway, dino, fish, candy, sta, sta2: json(sta2), rank };
    return true;
  }

  // Débloque ce qui est atteint. Un trophée acquis le reste (même après une renaissance).
  function unlock() {
    const fresh = {}, plats = [];
    for (const [id, G] of Object.entries(GAMES)) {
      const before = isPlat(id), s = stats(id);
      G.t.forEach((t, i) => { if (!done(id, i) && num(t.val(s)) >= t.goal) fresh[`${id}_${i}`] = data.u[`${id}_${i}`] = Date.now(); });
      if (!before && isPlat(id)) plats.push(G.n);
    }
    const n = Object.keys(fresh).length;
    if (!n) return;
    keep(); update(R(`users/${uid}/plat/u`), fresh).catch(() => { });
    toast(plats.length ? `💠 Platine obtenu : ${plats.join(", ")} !` : `🏆 ${n} trophée${n > 1 ? "s" : ""} débloqué${n > 1 ? "s" : ""}`);
  }
  const check = () => (busy = busy || load().then(ok => { if (ok) unlock(); }).finally(() => { busy = null; }));

  // Appelé à chaque changement du lobby : compte les manches finies et mes victoires.
  function lobby(code, l, me) {
    const p = l && l.players && l.players[me]; if (!p || !GAMES[l.game] || GAMES[l.game].save) return;
    if (!seen || seen.code !== code) seen = { code, status: l.status, wins: num(p.wins), at: Date.now() };
    if (l.status === "playing" && seen.status !== "playing") { seen.at = Date.now(); seen.wins = num(p.wins); }
    if (l.status === "lobby" && seen.status === "playing" && Date.now() - seen.at >= MIN_ROUND) {
      const id = l.game, w = num(p.wins) > seen.wins ? 1 : 0;
      load().then(ok => {
        if (!ok) return;
        const g = data.g[id] || {}; data.g[id] = { p: num(g.p) + 1, w: num(g.w) + w }; keep();
        update(R(`users/${uid}/plat/g/${id}`), { p: increment(1), w: increment(w) }).catch(() => { });
        unlock();
      });
    }
    seen.status = l.status;
  }

  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  function render() {
    const ids = Object.keys(GAMES), card = box.firstChild;
    const head = el("div", "pt-head"), close = el("button", "pt-x", "Fermer");
    close.onclick = () => box.remove();
    head.append(el("h2", "", `💠 ${ids.filter(isPlat).length} / ${ids.length} platines`), close);
    card.replaceChildren(head);
    for (const id of ids) {
      const G = GAMES[id], secret = hidden(id), got = G.t.filter((_, i) => done(id, i)).length;
      const d = el("details", isPlat(id) ? "pt-plat" : ""), sm = el("summary");
      sm.append(el("span", "", secret ? "❓ ???" : G.n), el("span", "", isPlat(id) ? "💠 Platine" : `${got} / ${G.t.length}`));
      d.append(sm);
      if (!secret) { const s = stats(id); G.t.forEach((t, i) => {
        const ok = done(id, i), row = el("div", ok ? "pt-t pt-ok" : "pt-t");
        row.append(el("span", "", (ok ? "✅ " : "🔒 ") + t.name), el("span", "", ok ? "" : `${Math.min(Math.floor(num(t.val(s))), t.goal)} / ${t.goal}`));
        d.append(row);
      }); }
      card.append(d);
    }
  }
  async function open() {
    if (box) box.remove();
    box = el("div", "pt-back"); box.append(el("div", "pt-card", "Chargement des trophées…")); document.body.append(box);
    box.onclick = e => { if (e.target === box) box.remove(); };
    await check(); render();
  }

  const style = el("style", "", `.pt-back{position:fixed;inset:0;z-index:9999;background:#000a;display:flex;align-items:center;justify-content:center;padding:14px}
.pt-card{width:min(460px,100%);max-height:88vh;overflow:auto;background:#171c2e;color:#eef2ff;border:2px solid #b9d4e8;border-radius:16px;padding:14px}
.pt-head,.pt-card summary,.pt-t{display:flex;justify-content:space-between;align-items:center;gap:10px}
.pt-head h2{margin:0;font-size:1.25em}.pt-x{width:auto;margin:0}
.pt-card details{border-top:1px solid #ffffff1f}.pt-card summary{cursor:pointer;padding:11px 2px;font-weight:700}
.pt-plat summary{color:#bfeaff}.pt-t{padding:5px 8px;font-size:.92em;opacity:.75}.pt-ok{opacity:1}
.pt-open{width:100%;margin-bottom:10px}`);
  document.head.append(style);
  const btn = el("button", "pt-open", "💠 Mes trophées platine"); btn.onclick = open; $("hGames").prepend(btn);

  // Au retour à l'accueil, on laisse le temps au jeu d'écrire sa sauvegarde avant de vérifier.
  return { lobby, open, home: () => { clearTimeout(timer); timer = setTimeout(check, 2500); } };
}
