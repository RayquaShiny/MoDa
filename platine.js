/* MoDa : trophées platine 🏆 — chaque jeu a ses trophées ; les avoir tous donne son platine.
   Jeux à sauvegarde : lus dans la sauvegarde existante. Jeux à manches : parties et victoires comptées depuis le lobby.
   Données : users/<uid>/plat {u:{trophée:date}, g:{jeu:{p,w}}} + copie locale en secours. */
const MIN_ROUND = 10000;   // une manche de moins de 10 s ne compte pas (anti-triche simple)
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
    T("Achète 1 amélioration à gemmes", 1, s => sum(s.candy.u)), T("Achète 10 améliorations à gemmes", 10, s => sum(s.candy.u)),
    T("Toutes les améliorations à gemmes au max", 30, s => ["b", "v", "p", "m", "money", "g"].reduce((a, k) => a + Math.min(5, num((s.candy.u || {})[k])), 0))] },
  sta: { n: "STA I", save: ["sta", "sta2"], t: [
    T("Aie $10 000", 1e4, s => s.sta), T("Aie $100 000", 1e5, s => s.sta), T("Aie $1 000 000", 1e6, s => s.sta),
    T("Achète le garage", 1, s => s.sta2.g), T("Achète une maison", 1, s => bits(s.sta2.ho))] },
  sta2: { n: "STA II", save: ["sta2story"], t: [
    T("Réussis le casse", 11, s => s.sta2story.step), T("Termine le chapitre « Dossier brûlant »", 23, s => s.sta2story.step),
    T("Termine la saison 1", 42, s => s.sta2story.step), T("Termine la saison 2", 500, s => s.sta2story.arcv)] }
};

const grade = (i, n) => (i >= n - 1 ? "or" : i >= n - 3 ? "argent" : "bronze");
for (const [id, G] of Object.entries(GAMES)) G.t.forEach((t, i) => { t.m = grade(i, G.t.length); });
const add = (id, m, title, name, goal, val) => GAMES[id].t.push({ name, goal, val, m, title });
for (const id of ["snake", "br", "tk", "sumo", "amog"]) {
  add(id, "bronze", "Échauffement", "Joue 5 manches", 5, s => s.p); add(id, "bronze", "Sur une lancée", "Gagne 5 manches", 5, s => s.w);
  add(id, "argent", "Habitué", "Joue 50 manches", 50, s => s.p); add(id, "or", "Champion", "Gagne 50 manches", 50, s => s.w);
  add(id, "or", "Infatigable", "Joue 100 manches", 100, s => s.p);
}
for (const id of ["surv", "lab", "barre", "blockdash"]) {
  add(id, "bronze", "Échauffement", "Joue 5 manches", 5, s => s.p); add(id, "argent", "Fidèle au poste", "Joue 75 manches", 75, s => s.p);
  add(id, "or", "Centenaire", "Joue 100 manches", 100, s => s.p);
}
const pets = s => list(s.sim.pets).length, units = s => sum(s.highway.units), owned = s => list(s.fish.o).length;
add("sim", "bronze", "Ménagerie", "Possède 10 pets", 10, pets); add("sim", "argent", "Pioche affûtée", "Pioche niveau 20", 20, s => s.sim.tool);
add("sim", "argent", "Filon d'or", "Gagne 100 000 pièces au total", 1e5, s => s.sim.total); add("sim", "or", "Magnat minier", "Gagne 1 000 000 de pièces au total", 1e6, s => s.sim.total);
add("fruit", "bronze", "Premier panier", "Gagne 500 pièces au total", 500, s => s.fruit.total); add("fruit", "bronze", "Main verte", "Atteins le niveau 10", 10, s => s.fruit.lvl);
add("fruit", "argent", "Expert des bois", "Atteins le niveau 25", 25, s => s.fruit.lvl); add("fruit", "or", "Fortune fruitée", "Gagne 20 000 pièces au total", 20000, s => s.fruit.total);
add("highway", "bronze", "Équipe de départ", "Possède 10 unités", 10, units); add("highway", "argent", "Gros outillage", "Obtiens le marteau-piqueur", 3, s => s.highway.tool);
add("highway", "argent", "Cinq sur cinq", "Termine 5 autoroutes", 5, s => s.highway.done); add("highway", "or", "Tour du monde", "Termine 20 autoroutes", 20, s => s.highway.done);
add("dino", "bronze", "Bien lancé", "Score de 1 000", 1000, s => s.dino.best); add("dino", "bronze", "Persévérant", "Fais 50 courses", 50, s => s.dino.runs);
add("dino", "argent", "Marathonien", "Parcours 10 000 de distance", 1e4, s => s.dino.dist); add("dino", "or", "Hors du temps", "Score de 10 000", 1e4, s => s.dino.best);
add("fish", "bronze", "Petit plongeon", "Nage 1 000 m", 1000, s => s.rank.d); add("fish", "bronze", "Chasseur", "Mange 5 poissons en une vie", 5, s => s.rank.k);
add("fish", "argent", "Prédateur", "Mange 25 poissons en une vie", 25, s => s.rank.k); add("fish", "or", "Tout l'océan", "Possède les 10 poissons", 10, owned);
add("candy", "bronze", "Apprenti confiseur", "Achète 5 améliorations à gemmes", 5, s => sum(s.candy.u)); add("candy", "argent", "Bocal plein", "Aie 100 gemmes", 100, s => s.candy.g);
add("candy", "argent", "Chaîne de montage", "Achète 20 améliorations à gemmes", 20, s => sum(s.candy.u)); add("candy", "or", "Trésor de sucre", "Aie 500 gemmes", 500, s => s.candy.g);
add("sta", "bronze", "Premiers billets", "Aie $50 000", 5e4, s => s.sta); add("sta", "bronze", "Au chaud", "Range une voiture au garage", 1, s => +!!s.sta2.c);
add("sta", "argent", "Double place", "Achète le 2e emplacement du garage", 1, s => s.sta2.g2); add("sta", "argent", "Pilote", "Débloque l'hélicoptère", 1, s => s.sta2.h);
add("sta", "or", "Empire", "Aie $5 000 000", 5e6, s => s.sta);
add("sta2", "bronze", "Au bout du fil", "Termine le premier contact", 7, s => s.sta2story.step); add("sta2", "bronze", "Collectionneur", "Livre la voiture de collection", 15, s => s.sta2story.step);
add("sta2", "argent", "Contre la montre", "Atteins le chapitre 9", 31, s => s.sta2story.step); add("sta2", "argent", "L'homme au manteau gris", "Termine le 1er chapitre de Kessler", 100, s => s.sta2story.arcv);

add("sta", "argent", "Artificier", "Débloque les munitions du lance-roquettes", 1, s => s.sta2.rau);
// Secrets (cachés tant qu'on ne les a pas) : quêtes cachées de STA I et toute l'histoire de STA II
GAMES.sta.t.forEach(t => { if (t.title === "Pilote" || t.title === "Artificier") t.secret = true; });
GAMES.sta2.t.forEach(t => { t.secret = true; });

// Platine de chaque jeu : nom, emblème, couleur, puis le titre de chaque trophée
const SKIN = {
  snake: ["Roi des serpents", "🐍", "#4ade80", "Premiers anneaux|Sang froid|Première morsure|Constricteur|Anaconda"],
  br: ["Dernier debout", "🪂", "#f59e0b", "Grand saut|Vétéran du terrain|Survivant|Traqueur|Légende de l'île"],
  tk: ["Général d'acier", "💥", "#a3b18a", "Première chenille|Blindé|Tir au but|As du ricochet|Forteresse"],
  sumo: ["Yokozuna", "🤼", "#fb7185", "Premier salut|Habitué du cercle|Hors du ring|Ozeki|Montagne"],
  amog: ["Maître à bord", "🚀", "#ef4444", "Embarquement|Équipage fidèle|Mission réussie|Fin limier|Insoupçonnable"],
  surv: ["Dernier rempart", "🧟", "#84cc16", "Première nuit|Résistant|Vétéran|Increvable"],
  lab: ["Passe-muraille", "🗝️", "#eab308", "Première clé|Complices|Serrurier|Évadé professionnel"],
  barre: ["Jamais balayé", "🌀", "#22d3ee", "Premier saut|Bons réflexes|Jambes d'acier|Intouchable"],
  blockdash: ["Mur infranchissable", "🧱", "#fb923c", "Premier mur|Esquive|Funambule|Roc"],
  sim: ["Cœur de la montagne", "⛏️", "#60a5fa", "Ruée vers l'or|Spéléologue|Ça brille !|Nouvelle vie|Éternel recommencement"],
  fruit: ["Verger d'or", "🍎", "#f43f5e", "Cueilleur|Maître cueilleur|Grandes poches|Semelles de fer|Marchand de fruits"],
  highway: ["Ruban d'asphalte", "🛣️", "#94a3b8", "Premier péage|Chef de chantier|Bâtisseur d'empire|Grosse équipe"],
  dino: ["Ère du dino", "🦖", "#34d399", "Petites pattes|Sprint jurassique|Météore|Chasseur de géants|Extinction des boss"],
  fish: ["Terreur des abysses", "🐟", "#38bdf8", "Premier casse-croûte|Gros appétit|Grande traversée|Aquarium|Collection marine"],
  candy: ["Empire sucré", "🍬", "#f472b6", "Poche à gemmes|Coffre sucré|Petit investissement|Entrepreneur|Usine parfaite"],
  sta: ["Parrain de la ville", "💵", "#22c55e", "Argent de poche|Gros bonnet|Millionnaire|Place au chaud|Propriétaire"],
  sta2: ["Ville en cendres", "🔥", "#f97316", "Le casse du siècle|Dossier classé|Fin de saison|Les cendres"]
};
for (const [id, G] of Object.entries(GAMES)) G.t.forEach((t, i) => { t.title = t.title || SKIN[id][3].split("|")[i]; });
const METALS = { bronze: ["Bronze", "#e09a63", "#7a4320", 15], argent: ["Argent", "#eef2f7", "#8a97a8", 30], or: ["Or", "#ffe27a", "#b07d0c", 90], platine: ["Platine", "#e8fbff", "#5f8fb8", 300] };
// Coupe dessinée pour MoDa ; le platine porte l'emblème et la couleur du jeu
const cup = (m, skin) => `<svg viewBox="0 0 48 48" class="pt-cup" aria-hidden="true"><path fill="${METALS[m][1]}" stroke="${METALS[m][2]}" stroke-width="2" d="M13 5h22v13c0 7-5 11-9 12v6l7 3v5H15v-5l7-3v-6c-4-1-9-5-9-12z"/><path fill="none" stroke="${METALS[m][2]}" stroke-width="3" d="M13 9H6c0 7 3 11 9 11M35 9h7c0 7-3 11-9 11"/>${skin ? `<circle cx="24" cy="17" r="10" fill="${skin[2]}"/><text x="24" y="21.5" font-size="12" text-anchor="middle">${skin[1]}</text>` : ""}</svg>`;

// Exploits : meilleures valeurs d'une manche (s.x), envoyées par le jeu dans lobbies/<code>/ft/<uid>
const X = (key, m, title, name, goal, f = key) => ({ key, m, title, name, goal, val: s => num(s.x[f]) });
const wins = () => [["g1", 1, "bronze"], ["g10", 10, "argent"], ["g50", 50, "or"]].map(([key, n, m]) => ({ key, m, title: n === 1 ? "Première victoire" : n === 10 ? "Habitué du podium" : "Champion", name: n === 1 ? "Gagne une manche" : `Gagne ${n} manches`, goal: n, val: s => s.w }));
const EXPLOITS = {
  snake: [...wins(), X("len", "argent", "Anaconda", "Atteins une longueur de 30 dans une manche", 30), X("big", "or", "Roi des serpents", "Gagne contre 3 adversaires ou plus", 1)],
  br: [...wins(), X("k3", "argent", "Triplé", "Fais 3 éliminations en une manche", 3, "kill"), X("ras", "or", "Sur le fil", "Gagne avec 20 PV ou moins", 1)],
  tk: [...wins(), X("k3", "argent", "Casseur de blindés", "Détruis 3 tanks en une manche", 3, "kill"), X("net", "or", "Intouchable", "Gagne sans être touché", 1)],
  sumo: [...wins(), X("k3", "argent", "Grand ménage", "Éjecte 3 adversaires en une manche", 3, "kill"), X("row", "or", "Yokozuna", "Gagne 3 manches d'affilée", 3)],
  amog: [...wins(), X("crew", "bronze", "Loyal", "Gagne en équipier", 1), X("imp", "argent", "Double jeu", "Gagne en imposteur", 1), X("k3", "or", "Sans pitié", "Élimine 3 joueurs en une partie", 3, "kill")],
  surv: [X("v5", "bronze", "Première horde", "Atteins la vague 5", 5, "wave"), X("v10", "argent", "Vétéran", "Atteins la vague 10", 10, "wave"), X("v20", "or", "Increvable", "Atteins la vague 20", 20, "wave"), X("k100", "or", "Exterminateur", "Tue 100 zombies en une partie", 100, "kill")],
  lab: [X("n3", "bronze", "Évadé", "Réussis 3 niveaux", 3, "lvl"), X("n5", "argent", "Passe-partout", "Réussis 5 niveaux", 5, "lvl"), X("n10", "or", "Roi de l'évasion", "Réussis 10 niveaux", 10, "lvl"), X("perfect", "argent", "Sans une égratignure", "Réussis un niveau sans perdre de vie", 1)],
  barre: [X("s60", "bronze", "Bons réflexes", "Survis 1 minute", 60, "sec"), X("s120", "argent", "Jambes d'acier", "Survis 2 minutes", 120, "sec"), X("big", "or", "Dernier debout", "Gagne contre 3 joueurs ou plus", 1)],
  blockdash: [X("s60", "bronze", "Esquive", "Tiens 1 minute", 60, "sec"), X("s180", "argent", "Roc", "Tiens 3 minutes", 180, "sec"), X("big", "or", "Mur infranchissable", "Gagne contre 3 adversaires ou plus", 1)]
};
for (const [id, t] of Object.entries(EXPLOITS)) GAMES[id].t = t.map(q => ({ ...q, key: "x_" + q.key }));
const tid = (id, i) => `${id}_${GAMES[id].t[i].key ?? i}`;

// Envoi en direct des exploits par l'hôte (au plus toutes les 2 s, seulement s'ils changent)
let ftAt = 0, ftLast = "";
export function liveFt(code, make, write) {
  if (Date.now() - ftAt < 2000) return;
  ftAt = Date.now();
  const ft = make(), sig = code + JSON.stringify(ft);
  if (sig !== ftLast) { ftLast = sig; write(ft); }
}

export function createPlatine({ R, get, update, increment, $, getMe, hidden, beep }) {
  let data = { u: {}, g: {} }, saves = {}, uid = "", seen = null, timer = 0, box = null, busy = null;
  const key = () => "moda.plat." + uid;
  const keep = () => { try { localStorage.setItem(key(), JSON.stringify(data)); } catch { } };
  const read = async p => { try { return (await get(R(p))).val(); } catch { return null; } };
  const stats = id => {
    const g = data.g[id] || {}, s = { p: num(g.p), w: num(g.w), x: g.x || {} };
    for (const k of GAMES[id].save || []) s[k] = saves[k] || {};
    if (s.sta !== undefined) s.sta = num(saves.sta);
    return s;
  };
  const done = (id, i) => !!data.u[tid(id, i)];
  const isPlat = id => GAMES[id].t.every((_, i) => done(id, i));

  async function load() {
    const me = getMe(); if (!me) return false;
    if (uid !== me.uid) { uid = me.uid; data = { u: {}, g: {} }; try { data = { ...data, ...JSON.parse(localStorage.getItem(key()) || "{}") }; } catch { } }
    const remote = await read(`users/${uid}/plat`) || {};
    data.u = { ...data.u, ...(remote.u || {}) };
    for (const [id, g] of Object.entries(remote.g || {})) {
      const l = data.g[id] || {}; const x = { ...(l.x || {}) }; for (const [k, v] of Object.entries(g.x || {})) x[k] = Math.max(num(x[k]), num(v));
      data.g[id] = { p: Math.max(num(l.p), num(g.p)), w: Math.max(num(l.w), num(g.w)), st: num(l.st ?? g.st), x };
    }
    const [sim, fruit, highway, dino, fish, candy, sta, sta2, story, rank] = await Promise.all(
      ["sim", "fruit", "highway", "dino", "fish", "candy", "sta", "sta2", "sta2story"].map(k => read(`users/${uid}/${k}`)).concat(read(`fishRank/${uid}`)));
    let local = null; try { local = JSON.parse(localStorage.getItem("moda.sta2.story." + uid)); } catch { }
    const sta2story = story || (json(sta2).step != null ? json(sta2) : local);
    saves = { sta2story, sim, fruit, highway, dino, fish, candy, sta, sta2: json(sta2), rank };
    return true;
  }

  // Débloque ce qui est atteint. Un trophée acquis le reste (même après une renaissance).
  function unlock() {
    const fresh = {}, plats = [];
    for (const [id, G] of Object.entries(GAMES)) {
      const before = isPlat(id), s = stats(id);
      G.t.forEach((t, i) => { if (!done(id, i) && num(t.val(s)) >= t.goal) fresh[tid(id, i)] = data.u[tid(id, i)] = Date.now(); });
      if (!before && isPlat(id)) plats.push(G.n);
    }
    const keys = Object.keys(fresh);
    if (!keys.length) return;
    keep(); update(R(`users/${uid}/plat/u`), fresh).catch(() => { });
    const news = keys.filter(k => !hidden(k.split("_")[0])).map(k => {
      const id = k.split("_")[0], i = GAMES[id].t.findIndex((_, j) => tid(id, j) === k), m = GAMES[id].t[i].m;
      return [m, GAMES[id].t[i].title, `Trophée ${METALS[m][0].toLowerCase()} obtenu`];
    });
    if (news.length > 3) news.splice(3, news.length, ["argent", `${news.length - 3} autres trophées`, "Voir ta collection"]);
    for (const [id, G] of Object.entries(GAMES)) if (!hidden(id) && isPlat(id) && keys.some(k => k.startsWith(id + "_"))) news.push(["platine", SKIN[id][0], `Platine de ${G.n}`, SKIN[id]]);
    queue.push(...news); if (!showing) pop();
  }
  const queue = []; let showing = false;
  function pop() {
    const item = queue.shift(); showing = !!item; if (!item) return;
    const [m, title, sub, skin] = item, e = el("div", "pt-pop");
    e.setAttribute("role", "status"); e.innerHTML = cup(m, skin);
    const txt = el("div"); txt.append(el("small", "", sub), el("b", "", title)); e.append(txt); document.body.append(e);
    void e.offsetWidth; e.className = "pt-pop pt-on";   // force un premier rendu, puis lance l'entrée
    beep(880, .12, "sine", .05); setTimeout(() => beep(m === "platine" ? 1760 : 1320, .3, "sine", .05), 120);
    const life = m === "platine" ? 5000 : 3000;
    setTimeout(() => { e.className = "pt-pop"; }, life);
    setTimeout(() => { e.remove(); pop(); }, life + 400);
  }
  const check = () => (busy = busy || load().then(ok => { if (ok) unlock(); }).finally(() => { busy = null; }));

  // Appelé à chaque changement du lobby : compte les manches finies et mes victoires.
  function lobby(code, l, me) {
    const p = l && l.players && l.players[me]; if (!p || !GAMES[l.game] || GAMES[l.game].save) return;
    if (!seen || seen.code !== code) seen = { code, status: l.status, wins: num(p.wins), at: Date.now(), end: l.end, done: false };
    if (l.status === "playing" && seen.status !== "playing") { seen.at = Date.now(); seen.wins = num(p.wins); seen.end = l.end; seen.done = false; }
    // La manche compte dès l'écran de fin (l.end) ; le retour au lobby reste en secours.
    const over = (l.status === "playing" && l.end !== seen.end) || (l.status === "lobby" && seen.status === "playing");
    if (over && !seen.done) {
      seen.done = true;
      const id = l.game, w = num(p.wins) > seen.wins ? 1 : 0, feat = (l.ft && l.ft[me]) || {}, long = Date.now() - seen.at >= MIN_ROUND ? 1 : 0;
      load().then(ok => {
        if (!ok) return;
        const g = data.g[id] || {}, x = { ...(g.x || {}) }, st = w ? num(g.st) + 1 : 0;
        for (const [k, v] of Object.entries(feat)) x[k] = Math.max(num(x[k]), num(v));
        x.row = Math.max(num(x.row), st);
        data.g[id] = { p: num(g.p) + long, w: num(g.w) + w * long, st, x }; keep();
        update(R(`users/${uid}/plat/g/${id}`), { p: increment(long), w: increment(w * long), st, x }).catch(() => { });
        unlock();
      });
    }
    seen.status = l.status;
    // En pleine partie : les exploits déjà réussis sont donnés tout de suite, même si on quitte ensuite.
    if (l.status === "playing" && !seen.done && l.ft && l.ft[me]) {
      const g = data.g[l.game] || {}, x = { ...(g.x || {}) }; let up = false;
      for (const [k, v] of Object.entries(l.ft[me])) if (num(v) > num(x[k])) { x[k] = num(v); up = true; }
      if (up) { data.g[l.game] = { ...g, x }; keep(); update(R(`users/${uid}/plat/g/${l.game}`), { x }).catch(() => { }); unlock(); }
    }
  }

  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  function render() {
    const ids = Object.keys(GAMES), card = box.firstChild;
    const count = { platine: 0, or: 0, argent: 0, bronze: 0 };
    for (const id of ids) { GAMES[id].t.forEach((_, i) => { if (done(id, i)) count[GAMES[id].t[i].m]++; }); if (isPlat(id)) count.platine++; }
    const pts = Object.entries(count).reduce((a, [m, n]) => a + METALS[m][3] * n, 0);
    const head = el("div", "pt-head"), close = el("button", "pt-x", "Fermer");
    close.onclick = () => box.remove();
    head.append(el("h2", "", `Niveau ${1 + Math.floor(pts / 150)}`), close);
    const bar = el("progress"); bar.max = 150; bar.value = pts % 150;
    const tally = el("div", "pt-tally");
    for (const [m, n] of Object.entries(count)) { const c = el("span"); c.innerHTML = cup(m); c.append(` ${n}`); c.title = METALS[m][0]; tally.append(c); }
    card.replaceChildren(head, bar, tally);
    for (const id of ids) {
      const G = GAMES[id], K = SKIN[id], secret = hidden(id), got = G.t.filter((_, i) => done(id, i)).length, plat = isPlat(id);
      const d = el("details", plat ? "pt-plat" : ""), sm = el("summary"), ic = el("span"), mid = el("div", "pt-mid");
      d.style.setProperty("--c", secret ? "#667" : K[2]);
      ic.innerHTML = cup("platine", secret ? null : K); if (!plat) ic.className = "pt-lock";
      const prog = el("progress"); prog.max = G.t.length; prog.value = got;
      mid.append(el("b", "", secret ? "❓ ???" : K[0]), el("small", "", secret ? "Jeu secret" : G.n), prog);
      sm.append(ic, mid, el("span", "", `${Math.round(100 * got / G.t.length)} %`)); d.append(sm);
      if (!secret) { G.t.forEach((t, i) => {
        const ok = done(id, i), row = el("div", ok ? "pt-t pt-ok" : "pt-t"), ri = el("span"), txt = el("div", "pt-mid");
        ri.innerHTML = cup(t.m);
        if (t.secret && !ok) txt.append(el("b", "", "Trophée secret"), el("small", "", "Découvre-le en jouant"));
        else txt.append(el("b", "", t.title), el("small", "", t.name), el("small", "", ok ? `Obtenu le ${new Date(data.u[tid(id, i)]).toLocaleDateString("fr-FR")}` : `${Math.min(Math.floor(num(t.val(stats(id)))), t.goal)} / ${t.goal}`));
        row.append(ri, txt); d.append(row);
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

  const style = el("style", "", `.pt-back{position:fixed;inset:0;z-index:9999;background:#000b;display:flex;align-items:center;justify-content:center;padding:12px}
.pt-card{width:min(480px,100%);max-height:90vh;overflow:auto;background:linear-gradient(#14336b,#070d1f 60%);color:#fff;border-radius:6px;padding:14px}
.pt-head,.pt-card summary,.pt-t{display:flex;align-items:center;gap:12px}.pt-head{justify-content:space-between}
.pt-head h2{margin:0;font-weight:300;font-size:1.6em}.pt-x{width:auto;margin:0}
.pt-card progress{width:100%;height:5px;accent-color:var(--c,#7cc4ff)}
.pt-tally{display:flex;justify-content:space-around;margin:8px 0 12px}.pt-tally span{display:flex;align-items:center;gap:4px}
.pt-cup{width:44px;height:44px;flex:none;display:block}.pt-tally .pt-cup{width:28px;height:28px}
.pt-mid{flex:1;display:flex;flex-direction:column;min-width:0;text-align:left}.pt-mid small{opacity:.7}
.pt-card details{background:#ffffff0d;margin-top:6px;border-left:3px solid var(--c)}.pt-card summary{cursor:pointer;padding:8px 10px;list-style:none}
.pt-card .pt-plat{background:linear-gradient(90deg,#bfeaff40,#ffffff0d)}
.pt-t{padding:8px 10px 8px 22px;border-top:1px solid #ffffff14}.pt-t:not(.pt-ok) .pt-cup,.pt-lock .pt-cup{filter:grayscale(1);opacity:.35}
.pt-pop{position:fixed;box-sizing:border-box;top:calc(12px + env(safe-area-inset-top,0px));right:12px;left:auto;bottom:auto;margin:0;z-index:2147483647;display:flex;flex-direction:row;align-items:center;gap:12px;width:min(320px,calc(100vw - 24px));height:68px;overflow:hidden;background:#10151f;color:#fff;padding:0 16px;border-radius:34px;box-shadow:0 6px 24px #0008;pointer-events:none;text-align:left;line-height:1.3;opacity:0;transform:translateY(-16px);transition:opacity .3s,transform .3s}
.pt-pop.pt-on{opacity:1;transform:none}
.pt-pop div{display:flex;flex-direction:column;flex:1;min-width:0;margin:0}.pt-pop small,.pt-pop b{display:block;margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pt-pop small{opacity:.7}
@media(prefers-reduced-motion:reduce){.pt-pop{transition:none;transform:none}}
.pt-open{width:100%;margin-bottom:10px}`);
  document.head.append(style);
  const btn = el("button", "pt-open", "🏆 Mes trophées"); btn.onclick = open; $("hGames").prepend(btn);

  // ----- Classement entre amis -----
  const PTS = u => Object.entries(GAMES).reduce((a, [id, G]) => { let got = 0; G.t.forEach((t, i) => { if (u[tid(id, i)]) { got++; a.n++; a.pts += METALS[t.m][3]; } }); if (got === G.t.length) { a.plat++; a.pts += METALS.platine[3]; } return a; }, { pts: 0, n: 0, plat: 0 });
  const clock = s => s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, "0")}`;
  const xr = (id, k) => p => num(p.g[id]?.x?.[k]);
  const RECORDS = [["snake", "Plus long serpent", xr("snake", "len")], ["br", "Éliminations en une manche", xr("br", "kill")], ["tk", "Tanks détruits en une manche", xr("tk", "kill")], ["sumo", "Victoires d'affilée", xr("sumo", "row")], ["amog", "Manches gagnées", p => num(p.g.amog?.w)], ["surv", "Meilleure vague", xr("surv", "wave")], ["lab", "Niveaux réussis", xr("lab", "lvl")], ["barre", "Plus longue survie", xr("barre", "sec"), clock], ["blockdash", "Plus longue survie", xr("blockdash", "sec"), clock], ["dino", "Meilleur score", p => num(p.dino)]];
  const face = name => { const a = el("span", "pr-face", [...name][0].toUpperCase()); a.style.background = `hsl(${[...name].reduce((h, c) => h * 31 + c.charCodeAt(0) | 0, 7) % 360} 65% 45%)`; return a; };
  const row = (rank, p, value, ratio) => {
    const r = el("div", p.me ? "pr-row pr-me" : "pr-row"), mid = el("div", "pt-mid"), bar = el("i", "pr-bar"), fill = el("i");
    fill.style.width = `${Math.round(100 * ratio)}%`; bar.append(fill); mid.append(el("b", "", p.me ? `${p.name} (toi)` : p.name), bar);
    r.append(el("span", "pr-rank", ["🥇", "🥈", "🥉"][rank] || `${rank + 1}`), face(p.name), mid, el("strong", "", value));
    return r;
  };
  async function ranking() {
    if (box) box.remove();
    const back = box = el("div", "pt-back"), card = el("div", "pt-card pr-card", "Chargement du classement…");
    back.append(card); document.body.append(back); back.onclick = e => { if (e.target === back) back.remove(); };
    await check();
    const ids = Object.keys((await read(`friends/${uid}`)) || {});
    const people = await Promise.all([uid, ...ids].map(async f => {
      const [name, plat, dino] = await Promise.all([read(`users/${f}/name`), read(`users/${f}/plat`), read(`users/${f}/dino/best`)]);
      const me = f === uid, p = me ? { u: data.u, g: data.g } : { u: plat?.u || {}, g: plat?.g || {} };
      return { ...p, me, dino, name: String(name || "?"), ...PTS(p.u) };
    }));
    people.sort((a, b) => b.pts - a.pts || b.n - a.n);
    const head = el("div", "pt-head"), close = el("button", "pt-x", "Fermer"), tabs = el("div", "pr-tabs"), body = el("div");
    close.onclick = () => back.remove(); head.append(el("h2", "", "👑 Classement"), close);
    const trophies = () => {
      const podium = el("div", "pr-podium");
      for (const k of [1, 0, 2]) {
        const p = people[k]; if (!p) continue;
        const c = el("div", `pr-step pr-s${k}${p.me ? " pr-me" : ""}`);
        c.append(face(p.name), el("b", "", p.name), el("small", "", `${p.pts} pts`), el("div", "pr-block", ["🥇", "🥈", "🥉"][k]));
        podium.append(c);
      }
      const top = people[0].pts || 1;
      body.replaceChildren(podium, ...people.map((p, i) => { const r = row(i, p, `${p.pts} pts`, p.pts / top); r.querySelector(".pt-mid").append(el("small", "", `${p.n} trophées · ${p.plat} platine${p.plat > 1 ? "s" : ""}`)); return r; }));
      if (!ids.length) body.append(el("p", "", "Ajoute des amis pour te mesurer à eux !"));
    };
    const records = () => body.replaceChildren(...RECORDS.filter(([id]) => !hidden(id)).map(([id, label, val, fmt = String]) => {
      const sec = el("section", "pr-rec"), list = people.filter(p => val(p) > 0).sort((a, b) => val(b) - val(a)).slice(0, 3);
      sec.style.setProperty("--c", SKIN[id][2]); sec.append(el("h3", "", GAMES[id].n), el("small", "", label));
      if (list.length) sec.append(...list.map((p, i) => row(i, p, fmt(val(p)), val(p) / val(list[0])))); else sec.append(el("p", "", "Aucun record pour l'instant"));
      return sec;
    }));
    const tab = (label, show) => { const b = el("button", "", label); b.onclick = () => { for (const o of tabs.children) o.classList.toggle("pr-on", o === b); show(); card.scrollTop = 0; }; tabs.append(b); return b; };
    const first = tab("🏆 Trophées", trophies); tab("📈 Records", records);
    card.replaceChildren(head, tabs, body); first.click();
  }
  document.head.append(el("style", "", `.pr-card .pr-tabs{display:flex;gap:6px;margin:10px 0}.pr-tabs button{flex:1;margin:0;background:#ffffff14;color:#fff;border-radius:20px}.pr-tabs button.pr-on{background:#7cc4ff;color:#07101f}
.pr-podium{display:flex;align-items:flex-end;justify-content:center;gap:8px;margin:14px 0}.pr-step{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:3px}.pr-step b{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pr-block{width:100%;border-radius:8px 8px 0 0;text-align:center;font-size:1.8em;padding-top:6px;height:46px;background:linear-gradient(#c98b55,#6d4526)}.pr-s0 .pr-block{height:78px;background:linear-gradient(#ffd85a,#9a7412)}.pr-s1 .pr-block{height:60px;background:linear-gradient(#dfe6ee,#6f7c8c)}
.pr-face{width:36px;height:36px;flex:none;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:700;border:2px solid #ffffff55}.pr-s0 .pr-face{width:52px;height:52px;font-size:1.4em;border-color:#ffd85a}
.pr-row{display:flex;align-items:center;gap:10px;padding:8px 10px;margin-top:6px;background:#ffffff0d;border-radius:10px}.pr-row.pr-me{background:#7cc4ff2e;box-shadow:inset 0 0 0 1px #7cc4ff}.pr-step.pr-me b{color:#7cc4ff}.pr-rank{width:24px;text-align:center}
.pr-bar{display:block;height:5px;margin:4px 0;border-radius:3px;background:#ffffff1c;overflow:hidden}.pr-bar i{display:block;height:100%;background:var(--c,#7cc4ff)}
.pr-rec{margin-top:10px;padding:10px;border-left:3px solid var(--c);background:#ffffff08;border-radius:8px}.pr-rec h3{margin:0}.pr-rec small,.pr-rec p{opacity:.7}`));
  const rankBtn = el("button", "pt-open", "👑 Classement entre amis"); rankBtn.onclick = ranking; btn.after(rankBtn);


  // Pendant les parties aussi : vérification régulière, pour que l'animation sorte en plein jeu.
  setInterval(() => { if (getMe() && !document.hidden) check(); }, 8000);

  // Au retour à l'accueil, on laisse le temps au jeu d'écrire sa sauvegarde avant de vérifier.
  return { lobby, open, home: () => { clearTimeout(timer); timer = setTimeout(check, 2500); } };
}
