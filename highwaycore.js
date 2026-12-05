/* MoDa : Highway Builder, logique pure (aucun accès à la page : testable seul)
   Montagne en blocs (colonnes de hauteur variable) à dégager pour faire passer une autoroute.
   Sauvegarde : { v, tier, money, total, tool, force, sell, units:{id:n}, heights:"…", pool, t, best, stars } */
export const GRID0 = 26;         // montagne du chantier n°1 : 26 × 26 colonnes
export const GROW_MAX = 3;       // la montagne double (en blocs) à chaque chantier, jusqu'au chantier n°4 (puis elle garde cette taille : ~8× la première)
// côté de la montagne pour un chantier : ×√2 par côté = ×2 en nombre de colonnes (toujours pair : le tracé reste centré). 26 → 36 → 52 → 74
export const gridOf = tier => 2 * Math.round(13 * Math.pow(Math.SQRT2, Math.min(GROW_MAX, Math.max(0, Math.floor(+tier) || 0))));
export const MAXH = 26;          // hauteur max (nombre de couches)
export const GROWTH = 1.15;      // coût des améliorations : +15 % à chaque achat
export const VAL_RATIO = 2.0;    // valeur d'un bloc : ×2 à chaque couche plus profonde
export const HP_RATIO = 2.15;    // dureté d un bloc : x2,15 a chaque couche plus profonde
export const OFFLINE_CAP = 8 * 3600, OFFLINE_RATE = 0.5;

export const TOOLS = [
  { n: "Mains", e: "✋", p: 1, c: 0 },
  { n: "Pelle", e: "🥄", p: 4, c: 80 },
  { n: "Pioche", e: "⛏️", p: 16, c: 1500 },
  { n: "Marteau-piqueur", e: "🔨", p: 100, c: 40000 },
  { n: "Perforatrice", e: "🛠️", p: 700, c: 1.5e6 }
];
// auto : unités qui creusent toutes seules (uniquement dans le couloir de l'autoroute) (dégâts par seconde). lock : "prog" = 20 % de la route dégagée, "star" = une autoroute déjà finie
export const UNITS = [
  { id: 0, n: "Ouvrier", e: "👷", c: 15, d: 1.2 },
  { id: 1, n: "Équipe de chantier", e: "👷‍♂️", c: 600, d: 9 },
  { id: 2, n: "Mini-pelle", e: "🚜", c: 12000, d: 75 },
  { id: 3, n: "Bulldozer", e: "🏗️", c: 260000, d: 650 },
  { id: 4, n: "Camion benne", e: "🚛", c: 6e6, d: 5600 },
  { id: 5, n: "Convoyeur", e: "🛤️", c: 1.5e8, d: 48000, lock: "prog" },
  { id: 6, n: "Foreuse géante", e: "🌀", c: 4e9, d: 410000, lock: "prog" },
  { id: 7, n: "Dynamite", e: "🧨", c: 1e11, d: 3.5e6, lock: "star" }
];
export const CORR_W = 4;          // largeur de l'autoroute : 4 colonnes, d'un bout à l'autre de la montagne (axe ouest → est)
export const corrZ0 = tier => (gridOf(tier) - CORR_W) / 2;
export const inCorr = (x, z, tier) => { const z0 = corrZ0(tier); return z >= z0 && z < z0 + CORR_W && x >= 0 && x < gridOf(tier); };
export const CM = 10;             // multiplicateur de prix global (réglage d'équilibrage)
export const MILES = [10, 25, 50, 100, 200];   // paliers : ×2 les dégâts de l'unité

export const BLOCKS = [   // aspect selon la profondeur relative (0 = surface)
  { n: "Terre", c: 0x8b5a2b },
  { n: "Roche", c: 0x8d8d97 },
  { n: "Minerai", c: 0x4aa3a8 },
  { n: "Roche dure", c: 0x3a3a52 },
  { n: "Coffre caché", c: 0xffc83d }
];

// ---------- mode construction (usine) : bras à pics, électricité, convoyeurs, brûleur, dépôt ----------
// c : prix de base (×CM). g : hausse du prix à chaque exemplaire posé. d : dégâts/s du bras. pw : électricité consommée. reach : portée en cases.
export const FAC = {
  belt:   { n: "Convoyeur", e: "🛤️", c: 15, g: 1.0, info: "Pose une ligne de A à B (coude auto). Transporte les blocs dans le sens des flèches ; un bras en dépose jusqu'à 2 cases autour de lui" },
  pylon:  { n: "Pylône", e: "🗼", c: 100, g: 1.04, info: "Relais électrique (portée 5 cases)" },
  burner: { n: "Brûleur", e: "🔥", c: 3000, g: 1.12, info: "Brûle les blocs reçus pour produire 30 ⚡" },
  depot:  { n: "Dépôt", e: "📦", c: 1500, g: 1.1, info: "Vend les blocs reçus par convoyeur" },
  arm1:   { n: "Bras à pics", e: "🦾", c: 2500, g: 1.1, d: 30, pw: 3, reach: 3, lvl: 0 },
  arm2:   { n: "Bras hydraulique", e: "🦾", c: 40000, g: 1.1, d: 300, pw: 8, reach: 3, lvl: 1 },
  arm3:   { n: "Bras titan", e: "🦾", c: 8e5, g: 1.1, d: 3000, pw: 20, reach: 4, lvl: 2, lock: "prog" },
  arm4:   { n: "Bras colosse", e: "🦾", c: 1.6e7, g: 1.1, d: 30000, pw: 50, reach: 5, lvl: 3, lock: "star" }
};
export const FAC_IDS = Object.keys(FAC);
export const BURN_PW = 30, BURN_SEC = 6, FUEL_CAP = 5, FAC_MAX = 140, FAC_RANGE = 5, FAC_PAD = 3;
export const isArm = k => k.indexOf("arm") === 0;

// ---------- fonctions utilitaires ----------
export const fmt = n => {
  n = Math.floor(n);
  if (n < 1000) return String(n);
  const s = ["", "k", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc"];
  let i = 0, v = n;
  while (v >= 1000 && i < s.length - 1) { v /= 1000; i++; }
  return (v < 10 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : v.toFixed(0)) + s[i];
};
const hash = (a, b, c, d) => {
  let h = (a * 374761393 + b * 668265263 + c * 2147483647 + d * 1274126177) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
};
const legacyInitH = (x, z, tier) => {
  const cx = (GRID0 - 1) / 2, d = Math.hypot(x - cx, z - cx) / (GRID0 * 0.5);
  const top = Math.min(MAXH, 22 + Math.min(tier, 4));
  const n = hash(x, z, 7, tier) * 1.6 - 0.8;
  return Math.max(0, Math.round((1 - d * d) * top + n));
};
// Ancienne montagne (v2), gardée uniquement pour convertir les anciennes sauvegardes.
const initH2 = (x, z, tier) => {
  const u=x/(GRID0-1), v=z/(GRID0-1), top=Math.min(MAXH,21+Math.min(tier,4));
  const peaks=[[0.27,0.34,0.94,0.19],[0.53,0.48,1,0.22],[0.76,0.30,0.78,0.18],[0.42,0.76,0.72,0.20],[0.76,0.72,0.68,0.19]];
  let h=0;
  for(const [px,pz,strength,spread] of peaks){const dx=(u-px)/(spread*1.35),dz=(v-pz)/spread;h=Math.max(h,strength*Math.exp(-(dx*dx+dz*dz)*1.45));}
  const ridge=Math.max(0,1-Math.abs(v-(0.43+0.12*Math.sin(u*7.5)))*5.2)*0.34;
  const edge=Math.min(1,u*4.2,(1-u)*4.2,v*4.2,(1-v)*4.2);
  const noise=(hash(x,z,7,tier)-0.5)*1.8;
  return Math.max(0,Math.min(MAXH,Math.round((h+ridge)*top*Math.pow(edge,0.55)+noise)));
};
// ---------- nouvelle montagne (v3) ----------
const vnoise = (x, z, sd, t) => {
  const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi, u = fx * fx * (3 - 2 * fx), w = fz * fz * (3 - 2 * fz);
  const a = hash(xi, zi, sd, t), b = hash(xi + 1, zi, sd, t), c = hash(xi, zi + 1, sd, t), d = hash(xi + 1, zi + 1, sd, t);
  return a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w;
};
const fbm = (x, z, sd, t, oct = 3) => {
  let a = 0, amp = 0.5, f = 1, n = 0;
  for (let i = 0; i < oct; i++) { a += amp * vnoise(x * f, z * f, sd + i * 17, t); n += amp; amp *= 0.5; f *= 2.03; }
  return a / n;
};
const sstep = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
// sommets : [x, z, force, rayon] (0..1). Profil en pointe (pas en cloche) pour de vraies cimes.
const PEAKS = [[0.50, 0.47, 1.00, 0.36], [0.27, 0.33, 0.82, 0.24], [0.75, 0.32, 0.74, 0.23], [0.32, 0.71, 0.60, 0.22], [0.73, 0.70, 0.64, 0.22], [0.11, 0.54, 0.30, 0.16], [0.90, 0.50, 0.30, 0.16], [0.52, 0.12, 0.26, 0.16]];
const rawH = (x, z, tier) => {
  const G = gridOf(tier), u = x / (G - 1), v = z / (G - 1), top = Math.min(MAXH, 22 + Math.min(tier, 4));
  // déformation du plan : les flancs ne sont plus symétriques
  const wu = u + (fbm(u * 3.1, v * 3.1, 5, tier, 2) - 0.5) * 0.14, wv = v + (fbm(u * 3.1 + 9, v * 3.1 + 4, 6, tier, 2) - 0.5) * 0.14;
  let mx = 0, sum = 0;
  for (const [px, pz, st, r] of PEAKS) {
    const dx = (wu - px) / (r * 1.25), dz = (wv - pz) / r, t = Math.max(0, 1 - Math.hypot(dx, dz)), p = st * Math.pow(t, 1.2);
    sum += p; if (p > mx) mx = p;
  }
  let h = Math.min(1.04, mx + 0.34 * (sum - mx));                 // sommets reliés par des cols
  const ridge = 1 - Math.abs(2 * fbm(wu * 5.2, wv * 5.2, 11, tier, 3) - 1);   // arêtes et couloirs rocheux
  h += (ridge - 0.5) * 0.36 * sstep(0.04, 0.5, h);
  h += (fbm(wu * 2.4, wv * 2.4, 19, tier, 2) - 0.5) * 0.14;      // ondulations des contreforts
  h = Math.max(h, 0.16 * fbm(wu * 3.3, wv * 3.3, 23, tier, 2) * sstep(0, 0.2, Math.min(u, 1 - u, v, 1 - v)));   // piémont bas
  const edge = sstep(0, 0.26, Math.min(u, 1 - u, v, 1 - v));
  const noise = (hash(x, z, 7, tier) - 0.5) * 0.7;
  return Math.max(0, Math.min(MAXH, Math.round(h * top * Math.pow(edge, 0.7) + noise)));
};
const hCache = {};
export const initH = (x, z, tier) => {
  const G = gridOf(tier);
  let a = hCache[tier];
  if (!a) { a = hCache[tier] = new Int16Array(G * G); for (let k = 0; k < G; k++) for (let i = 0; i < G; i++) a[k * G + i] = rawH(i, k, tier); }
  return a[z * G + x];
};
export const newHeights = tier => {
  const a = [], G = gridOf(tier);
  for (let z = 0; z < G; z++) for (let x = 0; x < G; x++) a.push(initH(x, z, tier));
  return a;
};
// profondeur d'un bloc = distance depuis la surface d'origine de sa colonne
export const depthOf = (x, z, y, tier) => initH(x, z, tier) - 1 - y;
export const blockType = (x, z, y, tier) => {
  const d = depthOf(x, z, y, tier), r = hash(x, z, y, tier + 31);
  if (r > 0.985) return 4;
  if (d <= 1) return 0;
  if (d <= 3) return r > 0.9 ? 2 : 1;
  if (d <= 6) return r > 0.7 ? 2 : 1;
  return r > 0.8 ? 3 : 2;
};
export const siteMult = tier => Math.pow(3, tier);        // les chantiers suivants rapportent plus et résistent plus
export const hpOf = (x, z, y, tier) => {
  const t = blockType(x, z, y, tier), d = Math.max(0, depthOf(x, z, y, tier));
  return Math.max(1, Math.pow(HP_RATIO, d) * (t === 4 ? 2 : 1) * Math.pow(2.4, tier));
};
export const valueOf = (x, z, y, tier) => {
  const t = blockType(x, z, y, tier), d = Math.max(0, depthOf(x, z, y, tier));
  return Math.pow(VAL_RATIO, d) * (t === 4 ? 40 : 1) * siteMult(tier);
};

// ---------- sauvegarde ----------
export const START_COINS = 100;      // pièces offertes au début de chaque chantier, × le bonus permanent
export const newSave = () => ({ v: 3, tier: 0, money: START_COINS, total: 0, tool: 0, force: 0, sell: 0, units: {}, heights: newHeights(0), pool: 0, t: Date.now(), best: 0, stars: 0, done: 0, fac: [] });
export const clean = s => {
  const d = newSave();
  if (!s || typeof s !== "object") return d;
  const num = (v, def) => (Number.isFinite(+v) && +v >= 0 ? +v : def);
  const oldVersion = Math.floor(num(s.v, 1));
  d.v = 3;
  d.tier = Math.floor(num(s.tier, 0)); d.money = num(s.money, 0); d.total = num(s.total, 0);
  d.tool = Math.min(TOOLS.length - 1, Math.floor(num(s.tool, 0))); d.force = Math.floor(num(s.force, 0)); d.sell = Math.floor(num(s.sell, 0));
  d.pool = num(s.pool, 0); d.t = num(s.t, Date.now()); d.best = num(s.best, 0); d.stars = Math.floor(num(s.stars, 0)); d.done = Math.floor(num(s.done, 0));
  d.units = {};
  if (s.units) UNITS.forEach(u => { const n = Math.floor(num(s.units[u.id], 0)); if (n) d.units[u.id] = n; });
  const G = gridOf(d.tier);
  let h = s.heights;
  if (typeof h === "string") h = h.split(",").map(Number);
  if (Array.isArray(h) && h.length === G * G && G === GRID0 && oldVersion < 3) {   // ancienne montagne → nouvelle : on garde la même part de blocs restants
    const prev = oldVersion < 2 ? legacyInitH : initH2;
    h = h.map((v, i) => { const x = i % G, z = Math.floor(i / G), before = prev(x, z, d.tier), after = initH(x, z, d.tier), remaining = Math.max(0, Math.min(before, Math.floor(+v) || 0)); return before ? Math.round(remaining / before * after) : after; });
  }
  let f = s.fac;
  if (typeof f === "string") f = f ? f.split(";").map(q => q.split(":")) : [];
  d.fac = [];
  if (Array.isArray(f)) { const seen = new Set(); for (const b of f) { if (!Array.isArray(b)) continue; const k = String(b[0]), x = Math.floor(+b[1]), z = Math.floor(+b[2]), dir = (((Math.floor(+b[3]) || 0) % 4) + 4) % 4, key = x + "," + z; if (!FAC[k] || !(x >= -FAC_PAD && x < G + FAC_PAD && z >= -FAC_PAD && z < G + FAC_PAD) || seen.has(key) || d.fac.length >= FAC_MAX) continue; seen.add(key); d.fac.push(k === "burner" ? [k, x, z, dir, Math.max(0, Math.min(FUEL_CAP, Math.floor(+b[4]) || 0))] : [k, x, z, dir]); } }
  d.heights = Array.isArray(h) && h.length === G * G ? h.map((v, i) => Math.max(0, Math.min(initH(i % G, Math.floor(i / G), d.tier), Math.floor(+v) || 0))) : newHeights(d.tier);
  return d;
};
export const pack = s => ({ ...s, heights: s.heights.join(","), fac: (s.fac || []).map(b => b.join(":")).join(";") });

// ---------- économie ----------
export const owned = (s, id) => s.units[id] || 0;
export const facOwned = (s, k) => (s.fac || []).reduce((a, b) => a + (b[0] === k ? 1 : 0), 0);
export const facCost = (s, k) => Math.ceil(FAC[k].c * CM * Math.pow(FAC[k].g, facOwned(s, k)));
export const facUnlocked = (s, k) => unlocked(s, FAC[k]);
export const unitCost = (s, id) => Math.ceil(UNITS[id].c * CM * Math.pow(GROWTH, owned(s, id)));
export const mile = n => MILES.reduce((m, k) => (n >= k ? m * 2 : m), 1);
export const unitDps = (s, id) => UNITS[id].d * owned(s, id) * mile(owned(s, id));
export const starMult = s => 1 + 0.25 * s.stars;            // bonus permanent à chaque autoroute terminée
export const forceMult = s => Math.pow(1.1, s.force);
export const sellMult = s => Math.pow(1.15, s.sell) * starMult(s);
export const forceCost = s => Math.ceil(30 * CM * Math.pow(GROWTH, s.force) * Math.pow(1.35, s.force));
export const sellCost = s => Math.ceil(120 * CM * Math.pow(2.1, s.sell));
export const toolCost = s => (s.tool + 1 < TOOLS.length ? TOOLS[s.tool + 1].c * CM : 0);
export const power = s => TOOLS[s.tool].p * forceMult(s) * starMult(s);
export const dps = s => UNITS.reduce((a, u) => a + unitDps(s, u.id), 0) * forceMult(s) * starMult(s);
export const blocksLeft = s => s.heights.reduce((a, b) => a + b, 0);
export const corridorLeft = s => { let a = 0; const G = gridOf(s.tier), z0 = corrZ0(s.tier); for (let z = z0; z < z0 + CORR_W; z++) for (let x = 0; x < G; x++) a += s.heights[z * G + x]; return a; };
export const corridorAll = tier => { let a = 0; const G = gridOf(tier), z0 = corrZ0(tier); for (let z = z0; z < z0 + CORR_W; z++) for (let x = 0; x < G; x++) a += initH(x, z, tier); return a; };
export const sliceClear = (s, x) => { const G = gridOf(s.tier), z0 = corrZ0(s.tier); for (let z = z0; z < z0 + CORR_W; z++) if (s.heights[z * G + x] > 0) return false; return true; };
export const roadDone = s => corridorLeft(s) <= 0;           // l'autoroute traverse la montagne de part en part
export const blocksAll = tier => newHeights(tier).reduce((a, b) => a + b, 0);
export const progress = s => { const all = corridorAll(s.tier); return all ? 1 - corridorLeft(s) / all : 1; };   // avancement = couloir de l'autoroute dégagé
export const unlocked = (s, u) => !u.lock || (u.lock === "prog" ? (progress(s) >= 0.2 || s.stars > 0 || s.best >= 0.2) : s.stars > 0);
export const km = s => progress(s) * 12;                    // 12 km d'autoroute par chantier

// Un bloc est cassé : argent (prix de vente) et statistiques
export const gain = (s, x, z, y) => valueOf(x, z, y, s.tier) * sellMult(s);
export const breakAt = (s, x, z) => {
  const i = z * gridOf(s.tier) + x, h = s.heights[i];
  if (h <= 0) return 0;
  const g = gain(s, x, z, h - 1);
  s.heights[i] = h - 1; s.money += g; s.total += g;
  s.best = Math.max(s.best, progress(s));
  return g;
};
// Creuse « dmg » points de dégâts au hasard sur les sommets de colonne (automatisation et hors-ligne). rnd = () => [0,1[
export const autoDig = (s, dmg, rnd = Math.random, maxBreaks = 400, onBreak, focus) => {   // focus : colonnes visées en priorité (barres de vie des machines), la moins dure d'abord
  let pool = s.pool + dmg, n = 0;
  const cols = [], G = gridOf(s.tier);
  s.heights.forEach((h, i) => { if (h > 0 && inCorr(i % G, Math.floor(i / G), s.tier)) cols.push(i); });   // les machines ne creusent que le tracé de l'autoroute
  while (pool > 0 && cols.length && n < maxBreaks) {
    let k = -1, best = Infinity;
    if (focus && focus.length) for (const f of focus) { const kk = cols.indexOf(f); if (kk < 0) continue; const h2 = hpOf(f % G, Math.floor(f / G), s.heights[f] - 1, s.tier); if (h2 < best) { best = h2; k = kk; } }
    if (k < 0) k = Math.floor(rnd() * cols.length);
    const i = cols[k], x = i % G, z = Math.floor(i / G), y = s.heights[i] - 1;
    const hp = hpOf(x, z, y, s.tier);
    if (pool < hp) break;
    pool -= hp;
    const g = breakAt(s, x, z);
    if (onBreak) onBreak(x, z, y, g);
    if (s.heights[i] <= 0) cols.splice(k, 1);
    n++;
  }
  s.pool = n >= maxBreaks ? 0 : Math.min(pool, 1e18);
  return n;
};
export const offlineGain = (s, now = Date.now()) => {
  const sec = Math.max(0, Math.min(OFFLINE_CAP, (now - s.t) / 1000));
  if (sec < 30 || dps(s) <= 0) return { sec: 0, money: 0, breaks: 0 };
  const m0 = s.money;
  let left = dps(s) * sec * OFFLINE_RATE, breaks = 0;
  for (let r = 0; r < 60 && left > 0; r++) {   // par tranches, pour ne pas figer l'appareil
    const chunk = Math.min(left, Math.max(left / 8, 1));
    breaks += autoDig(s, chunk, Math.random, 5000);
    left -= chunk;
    if (roadDone(s)) break;
  }
  return { sec, money: s.money - m0, breaks };
};
// Autoroute terminée : nouveau chantier plus gros, bonus permanent
export const startCoins = stars => Math.round(START_COINS * (1 + 0.25 * stars));   // = 100 × bonus permanent (125 au chantier 2, 150 au 3…)
export const rebirth = s => {
  const stars = s.stars + 1, tier = s.tier + 1, best = 0, done = s.done + 1, total = s.total;
  const n = newSave();
  Object.assign(n, { stars, tier, done, total, best, money: startCoins(stars), t: Date.now(), heights: newHeights(tier), fac: [] });
  return n;
};
