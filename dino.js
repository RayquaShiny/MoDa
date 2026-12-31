// dino.js — « Dino game » de MoDa : le jeu hors-ligne de Chrome, version 100× plus dure.
// Mode Aventure (solo) + Défi entre potes (lobbys de 2 à 10 joueurs, dernier en vie). Canvas 2D (#cv, 800×560).
// Progression solo (record, os, améliorations) sauvegardée dans users/<uid>/dino ; les lobbys vivent dans dinoLobbies/.
// Les sprites sont redessinés en pixel art (même style que le jeu officiel) et générés par sprites.py.
const ART = {"dino_idle":["..............########","..............#o######","..............########","..............########","..............########","..............#####...","..............#######.","............#########.","............#######...","#..........########...","#.........##########..","##........##########..","##.......###########.#","###......###########.#","###.....##########..#.","####....#########.....",".####..#########......","..#############.......","...###########........","....##########........","....###..###..........","....##...##...........","....##...##...........","....##...##...........","....##...###..........","....###..###.........."],"dino_blink":["..............########","..............########","..............########","..............########","..............########","..............#####...","..............#######.","............#########.","............#######...","#..........########...","#.........##########..","##........##########..","##.......###########.#","###......###########.#","###.....##########..#.","####....#########.....",".####..#########......","..#############.......","...###########........","....##########........","....###..###..........","....##...##...........","....##...##...........","....##...##...........","....##...###..........","....###..###.........."],"dino_run1":["..............########","..............#o######","..............########","..............########","..............########","..............#####...","..............#######.","............#########.","............#######...","#..........########...","#.........##########..","##........##########..","##.......###########.#","###......###########.#","###.....##########..#.","####....#########.....",".####..#########......","..#############.......","...###########........","....##########........","....###..###..........","....##...##...........","....###..##...........",".........##...........",".........##...........",".........###.........."],"dino_run2":["..............########","..............#o######","..............########","..............########","..............########","..............#####...","..............#######.","............#########.","............#######...","#..........########...","#.........##########..","##........##########..","##.......###########.#","###......###########.#","###.....##########..#.","####....#########.....",".####..#########......","..#############.......","...###########........","....##########........","....###..###..........","....##...##...........","....##..###...........","....##................","....##................","....###..............."],"dino_dead":["..............########","..............#o#o####","..............##o#####","..............#o#o####","..............########","..............#####...","..............#...###.","............#########.","............#######...","#..........########...","#.........##########..","##........##########..","##.......###########.#","###......###########.#","###.....##########..#.","####....#########.....",".####..#########......","..#############.......","...###########........","....##########........","....###..###..........","....##...##...........","....##...##...........","....##...##...........","....##...###..........","....###..###.........."],"duck_a":["......................###########","......................#o#########","......................###########","......................###########","..##..........############.######","..###........##############......","..#####....################......","..##########################.....","...########################......","....#######################......","......###################........","........##############...........",".......###..###..................",".......##...##..................."],"duck_b":["......................###########","......................#o#########","......................###########","......................###########","..##..........############.######","..###........##############......","..#####....################......","..##########################.....","...########################......","....#######################......","......###################........","........##############...........",".......###...##..................",".......##....###................."],"duck_dead":["......................###########","......................#o#o#######","......................###########","......................###########","..##..........############.######","..###........##############......","..#####....################......","..##########################.....","...########################......","....#######################......","......###################........","........##############...........",".......###..###..................",".......##...##..................."],"cactus_s":[".......###......", "......#####.....", "......#####.....", "......#####.....", "......#####.....", "......#####...#.", "......#####..###", "......#####..###", "......#####..###", ".#....#####..###", "###...#####..###", "###...#####..###", "###...#####..###", "###...#####..###", "###...#####..###", "###...#####..###", "###...#####..###", "###...##########", "###...#########.", "###...########..", "###...#####.....", "###########.....", ".##########.....", "..#########.....", "......#####.....", "......#####.....", "......#####.....", "......#####.....", "......#####.....", "......#####.....", "......#####.....", "......#####.....", "......#####.....", "......#####.....", "......#####.....", "......#####....."],"cactus_s2":[".......###......", "......#####.....", "......#####.....", "......#####.....", "......#####.....", ".###..#####...#.", "####..#####..###", "####..#####..###", "####..#####..###", "####..#####..###", "####..#####..###", "####..#####..###", "####..#####..###", "###########..###", "###########..###", ".##########..###", "..#########..###", "...########..###", "......#####..###", "......##########", "......#########.", "......########..", "......#####.....", "......#####.....", "......#####.....", "......#####.....", "......#####.....", "......#####.....", "......#####.....", "......#####.....", "......#####.....", "......#####.....", "......#####.....", "......#####.....", "......#####.....", "......#####....."],"cactus_l":["..........#####..........", ".........#######.........", ".........#######.........", ".........#######.........", ".........#######.........", ".........#######.........", ".........#######.........", ".........#######.........", ".........#######.........", ".........#######.........", ".........#######.........", ".........#######.....###.", ".........#######....#####", "..##.....#######....#####", ".####....#######....#####", "######...#######....#####", "######...#######....#####", "######...#######....#####", "######...#######....#####", "######...#######....#####", "######...#######....#####", "######...#######....#####", "######...#######....#####", "######...#######....#####", "######...#######....#####", "######...#######....#####", "######...#######....#####", "######...#######....#####", "########################.", "#######################..", ".######################..", "..####################...", "...#################.....", "....############.........", ".........#######.........", ".........#######.........", ".........#######.........", ".........#######.........", ".........#######.........", ".........#######.........", ".........#######.........", ".........#######.........", ".........#######.........", ".........#######.........", ".........#######.........", ".........#######.........", ".........#######.........", ".........#######.........", ".........#######.........", ".........#######........."],"cactus_l2":["..........#####..........", ".........#######.........", ".........#######.........", ".........#######.........", ".........#######.........", ".........#######.........", ".........#######.........", ".........#######.........", ".........#######.........", ".........#######.........", ".........#######.........", ".###.....#######.........", "#####....#######.........", "#####....#######.....##..", "#####....#######....####.", "#####....#######...######", "#####....#######...######", "#####....#######...######", "#####....#######...######", "#####....#######...######", "#####....#######...######", "#####....#######...######", "#####....#######...######", "#####....#######...######", "#####....#######...######", "#####....#######...######", "#####....#######...######", "#####....#######...######", ".########################", "..#######################", "..######################.", "...####################..", ".....#################...", ".........############....", ".........#######.........", ".........#######.........", ".........#######.........", ".........#######.........", ".........#######.........", ".........#######.........", ".........#######.........", ".........#######.........", ".........#######.........", ".........#######.........", ".........#######.........", ".........#######.........", ".........#######.........", ".........#######.........", ".........#######.........", ".........#######........."],"ptero_a":["...............",".............#.","...........##..","..........###..",".........####..",".......#####...",".....#######...","##o##########..",".##############","..#..#######.#.","...............","...............","..............."],"ptero_b":["...............","...............","...............",".....#######...","##o##########..",".##############","..#..#######.#.","......######...","........####...",".........####..","...........##..","............##.","..............."],"cloud":["......###......","...###...##....",".##.......####.","#............##",".#############."],"star_a":[".#.","###",".#."],"star_b":["..#..","..#..","#####","..#..","..#.."],"moon0":[".....###.....","...#######...","..#########..","..##########.","...#########.","...##########","...##########","...##########","...#########.","..##########.","..#########..","...#######...",".....###....."],"moon1":[".....###.....","....######...",".....######..","......######.","......######.","......#######","......#######","......#######","......######.","......######.",".....######..","....######...",".....###....."],"moon2":[".....###.....",".......###...","........###..",".........###.",".........###.",".........####",".........####",".........####",".........###.",".........###.","........###..",".......###...",".....###....."],"moon3":[".....###.....","...#######...","..#########..",".###########.",".###########.","#############","#############","#############",".###########.",".###########.","..#########..","...#######...",".....###....."],"moon4":[".....###.....","...###.......","..###........",".###.........",".###.........","####.........","####.........","####.........",".###.........",".###.........","..###........","...###.......",".....###....."],"moon5":[".....###.....","...######....","..######.....",".######......",".######......","#######......","#######......","#######......",".######......",".######......","..######.....","...######....",".....###....."],"moon6":[".....###.....","...#######...","..#########..",".##########..",".#########...","##########...","##########...","##########...",".#########...",".##########..","..#########..","...#######...",".....###....."],"restart":["....#####...","..###...###.",".##.......##","##.........#","#####......#",".####......#","..###......#","...#.......#",".##.......##","..###...###.","....#####..."],"heart":[".rr.rr.","rrrrrrr","rrrrrrr",".rrrrr.","..rrr..","...r..."],"heart_e":[".ee.ee.","eeeeeee","eeeeeee",".eeeee.","..eee..","...e..."],"shield":["bbbbbbb","bwwbbbb","bwbbbbb","bbbbbbb","bbbbbbb",".bbbbb.","..bbb..","...b..."],"bone":["OO...OO","OOOOOOO",".OOOOO.","OOOOOOO","OO...OO"],"bone_big":["OOO.....OOO","OOOOOOOOOOO","OOwOOOOOOOO","OOOOOOOOOOO","OOO.....OOO"],"magnet":["rr...rr.","rr...rr.","rr...rr.","ee...ee.","eee.eee.",".eeeee..","..eee...","........"],"clock":["..ccccc..",".ccwwwcc.","ccwwcwwcc","ccwwcwwcc","ccwwccwcc","ccwwwwwcc",".ccwwwcc.","..ccccc.."],"star_pu":["....y....","....y....","...yyy...","yyyyyyyyy",".yyyyyyy.","..yyyyy..",".yyy.yyy.",".yy...yy."],"x2":["ggggggggg","gwgwgwwwg","ggwggggwg","gwgwgwwwg","gggggwggg","gwgwgwwwg","ggggggggg"],"boulder":[".....####.....","...########...","..##########..",".######o#####.",".###oo#######.","##############","##############","##############","#########oo###",".##o######o##.",".###o########.","..##########..","...########...",".....####....."],"tumble":["....####....","..########..",".#######o##.",".##oo######.","############","#######oo###","#####o######","##o#########",".##o####oo#.",".#####o####.","..###o####..","....####...."],"meteor":[".........O..","........OO..",".......OOO..","......rOOO..",".....rrOOy..","....rrOOyy..","...rrOOOy...","..rrOOOy....",".rrOOOy.....","rrOOy.......","rOy.........","y..........."],"wifi":[".........gg",".........gg","......gg.gg","......gg.gg","...gg.gg.gg","...gg.gg.gg","gg.gg.gg.gg","gg.gg.gg.gg"],"explode":["..O..y..O..","...OyyyO...",".O.yyyyy.O.","..yyOOOyy..","yyyOOrOOyyy","..yyOOOyy..",".O.yyyyy.O.","...OyyyO...","..O..y..O.."]};
const FONT = {"A":"01110 10001 10001 11111 10001 10001 10001","B":"11110 10001 10001 11110 10001 10001 11110","C":"01110 10001 10000 10000 10000 10001 01110","D":"11110 10001 10001 10001 10001 10001 11110","E":"11111 10000 10000 11110 10000 10000 11111","F":"11111 10000 10000 11110 10000 10000 10000","G":"01110 10001 10000 10111 10001 10001 01111","H":"10001 10001 10001 11111 10001 10001 10001","I":"01110 00100 00100 00100 00100 00100 01110","J":"00111 00010 00010 00010 00010 10010 01100","K":"10001 10010 10100 11000 10100 10010 10001","L":"10000 10000 10000 10000 10000 10000 11111","M":"10001 11011 10101 10101 10001 10001 10001","N":"10001 11001 10101 10011 10001 10001 10001","O":"01110 10001 10001 10001 10001 10001 01110","P":"11110 10001 10001 11110 10000 10000 10000","Q":"01110 10001 10001 10001 10101 10010 01101","R":"11110 10001 10001 11110 10100 10010 10001","S":"01111 10000 10000 01110 00001 00001 11110","T":"11111 00100 00100 00100 00100 00100 00100","U":"10001 10001 10001 10001 10001 10001 01110","V":"10001 10001 10001 10001 10001 01010 00100","W":"10001 10001 10001 10101 10101 11011 10001","X":"10001 10001 01010 00100 01010 10001 10001","Y":"10001 10001 01010 00100 00100 00100 00100","Z":"11111 00001 00010 00100 01000 10000 11111","0":"01110 10001 10011 10101 11001 10001 01110","1":"00100 01100 00100 00100 00100 00100 01110","2":"01110 10001 00001 00010 00100 01000 11111","3":"11110 00001 00001 01110 00001 00001 11110","4":"00010 00110 01010 10010 11111 00010 00010","5":"11111 10000 11110 00001 00001 10001 01110","6":"00110 01000 10000 11110 10001 10001 01110","7":"11111 00001 00010 00100 01000 01000 01000","8":"01110 10001 10001 01110 10001 10001 01110","9":"01110 10001 10001 01111 00001 00010 01100"," ":"00000 00000 00000 00000 00000 00000 00000",".":"00000 00000 00000 00000 00000 01100 01100",":":"00000 01100 01100 00000 01100 01100 00000",",":"00000 00000 00000 00000 01100 00100 01000","!":"00100 00100 00100 00100 00100 00000 00100","?":"01110 10001 00001 00010 00100 00000 00100","-":"00000 00000 00000 11111 00000 00000 00000","+":"00000 00100 00100 11111 00100 00100 00000","x":"00000 00000 10001 01010 00100 01010 10001","/":"00001 00010 00010 00100 01000 01000 10000","%":"11001 11010 00010 00100 01000 01011 10011","(":"00010 00100 01000 01000 01000 00100 00010",")":"01000 00100 00010 00010 00010 00100 01000","'":"00100 00100 01000 00000 00000 00000 00000",">":"01000 00100 00010 00001 00010 00100 01000","<":"00010 00100 01000 10000 01000 00100 00010","=":"00000 00000 11111 00000 11111 00000 00000","*":"00000 10101 01110 11111 01110 10101 00000","[":"01110 01000 01000 01000 01000 01000 01110","]":"01110 00010 00010 00010 00010 00010 01110"};


const W = 800, H = 560, GY = 430, S = 3, DT = 1 / 60;
const rnd = (a, b) => a + Math.random() * (b - a), ri = n => Math.floor(Math.random() * n);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

// ---------- couleurs : jour / nuit ----------
const MAIN = { d: [83, 83, 83], n: [172, 172, 172] }, BG = { d: [247, 247, 247], n: [32, 33, 36] };
const rgbOf = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const hex = a => "#" + a.map(v => Math.round(v).toString(16).padStart(2, "0")).join("");
const lerpC = (a, b, t) => hex(a.map((v, i) => v + (b[i] - v) * t));
const PAL = { r: "#e8453c", y: "#ffd23f", b: "#4285f4", g: "#34a853", O: "#d99a1e", c: "#3ec8e6", n: "#8d5a2b", e: "#bdbdbd", w: "#ffffff" };

// ---------- sprites ----------
const cache = new Map();
const SC = { cactus_s: 1.5, cactus_s2: 1.5, cactus_l: 1.5, cactus_l2: 1.5 }; // taille d'un pixel de sprite (S par defaut)
// Véritable planche de sprites Dino (jour/nuit) fournie dans le dépôt.
const dinoSheet = new Image();
let dinoSheetReady = false;
dinoSheet.onload = () => { dinoSheetReady = true; cache.clear(); };
dinoSheet.src = "./IMG_4185.jpeg";
const DINO_CROPS = { // [x, y, largeur, hauteur] mesurés sur la planche ; tout vient des sprites de jour (propres), recolorés la nuit
  dino_idle: [45, 399, 121, 131],
  dino_blink: [45, 399, 121, 131],
  dino_run1: [185, 399, 121, 131],
  dino_run2: [324, 399, 121, 131],
  dino_dead: [452, 399, 121, 131],
  duck_a: [37, 565, 163, 81],
  duck_b: [211, 565, 163, 81],
  duck_dead: [37, 565, 163, 81]
};
function spr(name, mode, colr) {
  const k = name + mode + (colr || ""); let c = cache.get(k); if (c) return c;
  const rows = ART[name];
  c = document.createElement("canvas");
  const crop = DINO_CROPS[name];
  if (crop && dinoSheetReady) {
    const [sx, sy, sw0, sh0] = crop, mcol = colr ? rgbOf(colr) : MAIN[mode];
    // 1) découpe à la résolution d'origine : on garde seulement le Dino, recoloré à la couleur du jeu
    const src = document.createElement("canvas"); src.width = sw0; src.height = sh0;
    const sctx = src.getContext("2d"); sctx.drawImage(dinoSheet, sx, sy, sw0, sh0, 0, 0, sw0, sh0);
    const pixels = sctx.getImageData(0, 0, sw0, sh0), p = pixels.data, w = sw0, h = sh0, N = w * h;
    const lum = i => (p[i * 4] + p[i * 4 + 1] + p[i * 4 + 2]) / 3;
    const edge = []; for (let xx = 0; xx < w; xx++) { edge.push(lum(xx), lum((h - 1) * w + xx)) } for (let yy = 0; yy < h; yy++) { edge.push(lum(yy * w), lum(yy * w + w - 1)) }
    edge.sort((u, v) => u - v); const lb = edge[edge.length >> 1];
    const dist = new Float32Array(N); for (let i = 0; i < N; i++) dist[i] = Math.abs(lum(i) - lb);
    const sorted = Float32Array.from(dist).sort(); const thr = Math.max(30, sorted[Math.floor(N * .85)] * .5);
    const solid = new Uint8Array(N); for (let i = 0; i < N; i++) if (dist[i] > thr) solid[i] = 1;
    const lab = new Int32Array(N), stack = new Int32Array(N); let best = 0, bestSize = 0, nl = 0;
    for (let s0 = 0; s0 < N; s0++) {
      if (!solid[s0] || lab[s0]) continue;
      nl++; let sp = 0, size = 0; stack[sp++] = s0; lab[s0] = nl;
      while (sp) {
        const i = stack[--sp]; size++; const px = i % w, py = (i / w) | 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue; const nx = px + dx, ny = py + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const j = ny * w + nx; if (solid[j] && !lab[j]) { lab[j] = nl; stack[sp++] = j }
        }
      }
      if (size > bestSize) { bestSize = size; best = nl }
    }
    for (let i = 0; i < N; i++) {
      const k4 = i * 4;
      if (best && lab[i] === best) { p[k4] = mcol[0]; p[k4 + 1] = mcol[1]; p[k4 + 2] = mcol[2]; p[k4 + 3] = 255 } else p[k4 + 3] = 0;
    }
    sctx.putImageData(pixels, 0, 0);
    // 2) réduction lissée à la taille du jeu, puis bords re-durcis (pas de gris ni de franges)
    c.width = rows[0].length * S; c.height = rows.length * S;
    const x = c.getContext("2d"); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high";
    x.drawImage(src, 0, 0, c.width, c.height);
    const out = x.getImageData(0, 0, c.width, c.height), q = out.data;
    for (let i = 0; i < q.length; i += 4) {
      if (q[i + 3] >= 120) { q[i] = mcol[0]; q[i + 1] = mcol[1]; q[i + 2] = mcol[2]; q[i + 3] = 255 } else q[i + 3] = 0;
    }
    x.putImageData(out, 0, 0);
    cache.set(k, c); return c;
  }
  const cs = SC[name] || S, R = v => Math.round(v * cs);
  c.width = R(rows[0].length); c.height = R(rows.length);
  const x = c.getContext("2d");
  for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) {
    const ch = rows[j][i]; if (ch === "." || ch === " ") continue;
    x.fillStyle = ch === "#" ? (colr || hex(MAIN[mode])) : ch === "o" ? hex(BG[mode]) : (PAL[ch] || "#f0f");
    x.fillRect(R(i), R(j), R(i + 1) - R(i), R(j + 1) - R(j));
  }
  cache.set(k, c); return c;
}
const sw = n => Math.round(ART[n][0].length * (SC[n] || S)), sh = n => Math.round(ART[n].length * (SC[n] || S));

// ---------- police pixel 5×7 ----------
const GL = {}; for (const k in FONT) GL[k] = FONT[k].split(" ");
const plain = s => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/…/g, "...").replace(/[’‘]/g, "'").replace(/×/g, "x").replace(/œ/gi, "oe").replace(/→/g, ">").toUpperCase();

// ---------- améliorations de la boutique ----------
const dashCd = l => 340 - 60 * l, roarCd = l => 330 - 45 * l;
const UPS = [
  { k: "hp", n: "Coeurs max", max: 5, base: 45, d: l => `${3 + l} > ${4 + l} coeurs` },
  { k: "dj", n: "Double saut", max: 1, base: 160, d: () => "Saute une 2e fois en l'air" },
  { k: "dash", n: "Roulade (C)", max: 3, base: 90, d: l => l ? `Recharge ${(dashCd(l) / 60).toFixed(1)}s > ${(dashCd(l + 1) / 60).toFixed(1)}s` : "Debloque : invincible 0.4s" },
  { k: "roar", n: "Souffle (X)", max: 3, base: 70, d: l => `Recharge ${(roarCd(l) / 60).toFixed(1)}s > ${(roarCd(l + 1) / 60).toFixed(1)}s` },
  { k: "mag", n: "Aimant", max: 3, base: 60, d: l => l ? "Attire les os de plus loin" : "Attire les os autour de toi" },
  { k: "shd", n: "Bouclier", max: 3, base: 110, d: l => l === 0 ? "Commence chaque partie protege" : l === 1 ? "Se recharge apres 40s" : "Se recharge apres 25s" },
  { k: "coin", n: "Butin", max: 3, base: 80, d: l => `Os x${(1 + .25 * l).toFixed(2)} > x${(1.25 + .25 * l).toFixed(2)}` },
  // ---- ajoutees par les versions de la boutique (v = version qui les debloque : 1 = v2.00, 2 = v3.00 ...)
  { k: "reg", n: "Regeneration", max: 3, base: 200, v: 1, d: l => l === 0 ? "Regagne 1 coeur toutes les 40s" : l === 1 ? "1 coeur toutes les 40s > 30s" : l === 2 ? "1 coeur toutes les 30s > 20s" : "1 coeur toutes les 20s" },
  { k: "cg", n: "Garde du chaos", max: 3, base: 180, v: 1, d: l => l >= 3 ? "Invincible 5.5s quand le chaos commence" : l === 0 ? "Invincible 2.5s quand le chaos commence" : `Invincible ${(1 + 1.5 * l).toFixed(1)}s > ${(2.5 + 1.5 * l).toFixed(1)}s au chaos` },
  { k: "cmb", n: "Combo tenace", max: 3, base: 220, v: 2, d: l => l >= 3 ? "Le combo dure 14.5s" : `Le combo dure ${(7 + 2.5 * l).toFixed(1)}s > ${(9.5 + 2.5 * l).toFixed(1)}s` },
  { k: "roarw", n: "Souffle geant", max: 3, base: 240, v: 2, d: l => l >= 3 ? "Souffle +120% plus grand" : l === 0 ? "Souffle plus grand (+40%)" : `Souffle +${l * 40}% > +${l * 40 + 40}%` },
  { k: "rev", n: "Seconde chance", max: 1, base: 500, v: 3, d: () => "Reviens 1 fois par partie avec 2 coeurs" },
  { k: "wf", n: "Radar wifi", max: 3, base: 400, v: 3, d: l => l >= 3 ? "Barres wifi x2.5 plus frequentes" : `Barres wifi x${(1 + .5 * l).toFixed(1)} > x${(1.5 + .5 * l).toFixed(1)}` },
  { k: "dashl", n: "Roulade longue", max: 3, base: 450, v: 4, d: l => l >= 3 ? "Roulade invincible 0.8s" : `Roulade invincible ${((24 + 8 * l) / 60).toFixed(2)}s > ${((32 + 8 * l) / 60).toFixed(2)}s` },
  { k: "sc", n: "Score plus", max: 3, base: 500, v: 4, d: l => l >= 3 ? "Score x1.3" : `Score x${(1 + .1 * l).toFixed(1)} > x${(1.1 + .1 * l).toFixed(1)}` },
];
const SHOP_MAX = 4, LIST_T = 74, LIST_B = 494, WIFI_H = 90;
const upCost = (u, l) => Math.round(u.base * (1 + .9 * l));

// ---------- client ----------
export function createDinoClient(env) {
  let game = null;
  return {
    enter(c) { game = makeGame(env); return game.start(); },
    save() { return game ? game.save() : Promise.resolve(); },
    debug() { return game && game.debug(); },
  };
}

function makeGame(env) {
  const { R, get, update, $, toast } = env;
  const me = env.getMe();
  const cv = $("cv"), ctx = cv.getContext("2d");
  const TOUCH = (typeof matchMedia === "function" && matchMedia("(pointer:coarse)").matches) || ("ontouchstart" in window);

  // ----- données du compte -----
  let data = { best: 0, bones: 0, up: {}, runs: 0, dist: 0, deaths: 0, boss: 0 }, ready = false, newRec = false;
  // en partie multi : les boosts sont la moyenne du salon (G.bo), jamais les tiens
  const up = k => ((G && G.mp && scr === "play" ? G.bo : data.up) || {})[k] | 0;
  const canRoar = () => G.adv || !!(G.mp && (up("roar") || up("roarw")));
  // moyenne arrondie des boosts de tous les participants
  const avgUps = players => { const r = {}; for (const u of UPS) { const v = Math.round(players.reduce((s, p) => s + Math.min(u.max, (p && p.up && p.up[u.k]) | 0), 0) / players.length); if (v > 0) r[u.k] = v } return r };
  async function load() {
    try { const v = (await get(R(`users/${me.uid}/dino`))).val(); if (v) data = { ...data, ...v, up: { ...(v.up || {}) } }; } catch { }
    ready = true;
  }
  function save() {
    bank();
    if (!me) return Promise.resolve();
    const d = data;
    return Promise.resolve(update(R(`users/${me.uid}/dino`), { best: d.best | 0, bones: d.bones | 0, up: d.up || {}, runs: d.runs | 0, dist: Math.round(d.dist || 0), deaths: d.deaths | 0, boss: d.boss | 0 })).catch(() => { });
  }
  function bank() { if (G && G.bones > G.banked) { data.bones += G.bones - G.banked; G.banked = G.bones; } }

  // ----- son -----
  function tone(f0, f1, dur, type, vol, delay) {
    try {
      if (env.muted && env.muted()) return;
      const ac = env.audio(); if (!ac) return;
      const t = ac.currentTime + (delay || 0), o = ac.createOscillator(), g = ac.createGain();
      o.type = type || "square"; o.frequency.setValueAtTime(f0, t);
      if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(vol || .05, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + dur + .03);
    } catch { }
  }
  const SFX = {
    jump: () => tone(420, 820, .13, "square", .045),
    djump: () => tone(620, 1100, .12, "square", .04),
    land: () => tone(120, 70, .07, "triangle", .05),
    hit: () => { tone(220, 40, .35, "sawtooth", .08); tone(90, 40, .3, "square", .06) },
    point: () => { tone(880, 880, .07, "square", .045); tone(1320, 1320, .09, "square", .045, .08) },
    coin: () => tone(1250, 1650, .07, "square", .03),
    pick: () => { tone(660, 990, .09, "square", .05); tone(990, 1480, .1, "square", .05, .09) },
    roar: () => { tone(240, 80, .28, "sawtooth", .07); tone(120, 60, .3, "square", .04) },
    dash: () => tone(500, 120, .2, "sawtooth", .04),
    shield: () => tone(500, 180, .2, "triangle", .07),
    die: () => { tone(400, 300, .15, "square", .06); tone(300, 200, .15, "square", .06, .16); tone(200, 70, .45, "square", .06, .32) },
    boss: () => { tone(90, 60, .6, "sawtooth", .08); tone(180, 120, .5, "square", .04, .15) },
    boom: () => tone(150, 35, .4, "sawtooth", .07),
    smash: () => tone(700, 200, .12, "square", .05),
    buy: () => { tone(800, 1200, .08, "square", .05); tone(1200, 1800, .12, "square", .05, .09) },
    no: () => tone(160, 120, .15, "square", .05),
  };
  const sfx = k => { try { SFX[k]() } catch { } };

  // ----- état -----
  let scr = "title", G = null, T = 0, raf = 0, last = 0, acc = 0, alive = true, shake = 0, flashT = 0, lockT = 0, shopMsg = "", shopMsgT = 0, shopMsgCol = "#e8453c", shopScroll = 0, shopDrag = null;
  const K = { jump: false, duck: false };
  const ptr = new Map();           // pointeurs tactiles : id → rôle
  let buttons = [];                // boutons cliquables de l'écran courant
  // décor commun (titre + partie)
  const world = { gx: 0, clouds: [], stars: [], nt: 0, night: false, moon: 0, moonX: 600 };
  for (let i = 0; i < 4; i++) world.clouds.push({ x: rnd(0, W), y: rnd(50, 200), v: rnd(.25, .5) });
  for (let i = 0; i < 26; i++) world.stars.push({ x: rnd(0, W), y: rnd(30, 330), t: ri(2), ph: rnd(0, 6.3) });

  const maxHp = () => 3 + up("hp");
  function newRun() {
    const adv = true, mh = maxHp();
    G = {
      mode: "adv", adv, chaos: false, rev: false, wifi: 0, regT: 0, t: 0, speed: 7, sm: 1, dist: 0, sf: 0, bonus: 0, score: 0, zone: 1, blink: 0,
      hp: mh, mh, inv: 0, jbuf: 0, shield: adv && up("shd") > 0, shRegen: 0, banked: 0, bones: 0, kills: 0,
      d: { x: 110, y: GY, vy: 0, on: true, duck: false, jumps: 0, coyote: 0, dash: 0, dashCd: 0, roarCd: 0, fr: 0, ft: 0, pitImm: 0, jumping: false, dead: false },
      fx: { slow: 0, star: 0, x2: 0, mag: 0 },
      obs: [], pick: [], coins: [], shots: [], parts: [], pops: [], mets: [], hist: [],
      nextIn: 650, combo: 0, comboT: 0, bestCombo: 0,
      boss: null, bossN: 0, nextBoss: 900, bossWarn: 0,
      wx: { t: "", left: 0, a: 0 }, wxCd: rnd(900, 1500), metCd: 0,
      paused: false, over: 0, pits: 0, tstart: Date.now(), doneBoss: 0,
    };
    world.gx = 0; world.night = false; world.nt = 0; world.moon = 0;
    K.jump = K.duck = false;
    data.runs++; try { env.played("dino", true) } catch { }
  }

  // ----- dino -----
  const DW = 66, DH = 72, DKW = 99, DKH = 42;
  function dBoxes() {
    const D = G.d;
    if (D.duck || D.dash > 0) return [{ x: D.x + 8, y: D.y - 38, w: 86, h: 36 }];
    return [{ x: D.x + 40, y: D.y - 72, w: 22, h: 26 }, { x: D.x + 14, y: D.y - 48, w: 36, h: 46 }];
  }
  const oBox = o => { if (o.t === "cs" || o.t === "cl") { const mx = Math.round(o.uw * .17); return { x: o.x + mx, y: o.y + 3, w: o.w - 2 * mx, h: o.h - 3 } } const m = o.t === "pt" ? 6 : (o.t === "cs" || o.t === "cl") ? 4 : 5; return { x: o.x + m, y: o.y + m, w: o.w - 2 * m, h: o.h - 2 * m } };
  const overPit = () => { const cx = G.d.x + 33; return G.obs.some(o => o.t === "pit" && cx > o.x + 8 && cx < o.x + o.w - 8) };

  function jump() {
    const D = G.d;
    D.vy = -15.6; D.on = false; D.jumping = true; D.coyote = 0; D.duck = false; sfx("jump");
    puff(D.x + 30, D.y, 5);
  }
  function doJump() {
    const D = G.d;
    if (D.dead || G.cd > 0) return;
    if (D.on || D.coyote > 0) { jump(); G.jbuf = 0; }
    else if ((G.adv || G.mp) && up("dj") && D.jumps < 1) { D.jumps++; D.vy = -13.8; D.jumping = true; sfx("djump"); puff(D.x + 30, D.y - 10, 7, "#ffd23f"); G.jbuf = 0; }
    else G.jbuf = 7;
  }
  function doRoar() {
    const D = G.d; if (!canRoar() || D.roarCd > 0 || D.dead) return;
    D.roarCd = roarCd(up("roar")); sfx("roar");
    const kw = 1 + .4 * up("roarw"); G.shots.push({ x: D.x + 62, y: D.y - (D.duck ? 38 : 62) - (56 * kw - 56) / 2, w: 40 * kw, h: 56 * kw, k: kw, vx: 18, life: 30 });
  }
  function doDash() {
    const D = G.d; if (!(G.adv || G.mp) || !up("dash") || D.dashCd > 0 || D.dash > 0 || D.dead) return;
    D.dash = 24 + 8 * up("dashl"); D.dashCd = dashCd(up("dash")); D.duck = false; sfx("dash");
    for (let i = 0; i < 8; i++) G.parts.push({ x: D.x, y: D.y - rnd(4, 40), vx: rnd(-4, -1), vy: rnd(-.5, .5), life: 20, max: 20, c: "#bdbdbd", s: 3 });
  }
  function puff(x, y, n, c) { for (let i = 0; i < n; i++) G.parts.push({ x, y: y - 2, vx: rnd(-2.2, 1.2), vy: rnd(-1.6, -.2), life: 18, max: 18, c: c || "#bdbdbd", s: 3 }) }
  const pop = (x, y, txt, col) => G.pops.push({ x, y, txt, col: col || "#535353", life: 55 });
  function boom(x, y, n, cols) { for (let i = 0; i < (n || 14); i++) { const a = rnd(0, 6.28), v = rnd(1, 6); G.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, life: rnd(20, 40), max: 40, c: (cols || ["#ffd23f", "#ff9f1c", "#e8453c", "#535353"])[ri((cols || [0, 0, 0, 0]).length)], s: 3 + ri(2) * 3, g: .18 }) } }

  function award(n, x, y, col) {
    n = Math.round(n * (G.fx.x2 > 0 ? 2 : 1) * (1 + Math.min(G.combo, 10) * .1)); G.bonus += n;
    if (x != null) pop(x, y, "+" + n, col);
  }
  function hurt(dmg, src) {
    const D = G.d;
    if (D.dead || G.inv > 0 || D.dash > 0 || G.fx.star > 0) return false;
    if (G.shield) { G.shield = false; G.inv = 50; shake = 8; sfx("shield"); boom(D.x + 33, D.y - 40, 10, ["#4285f4", "#ffffff"]); pop(D.x + 10, D.y - 90, "BOUCLIER!", "#4285f4"); const l = up("shd"); G.shRegen = l >= 3 ? 1500 : l === 2 ? 2400 : 0; return false; }
    G.hp -= dmg; G.inv = 95; G.sm = .55; shake = 14; flashT = 10; G.combo = 0; G.comboT = 0; sfx("hit");
    boom(D.x + 33, D.y - 40, 10);
    if (G.hp <= 0) {
      if ((G.adv || G.mp) && up("rev") && !G.rev) { G.rev = true; G.hp = Math.min(2, G.mh); G.inv = 180; shake = 12; sfx("shield"); boom(D.x + 33, D.y - 40, 24, ["#4285f4", "#ffffff", "#34a853"]); pop(D.x - 10, D.y - 110, "SECONDE CHANCE !", "#34a853") }
      else { G.hp = 0; if (G.mp) mpDie(); else die(src) }
    }
    return true;
  }
  function die() {
    const D = G.d; D.dead = true; D.duck = false; D.dash = 0; D.vy = D.on ? -8 : Math.min(D.vy, -2); D.on = false;
    sfx("die"); scr = "dead"; lockT = 45; shake = 18;
    bank(); data.deaths++; data.dist += G.dist;
    const sc = G.score; newRec = false;
    if (sc > data.best) { data.best = sc; newRec = true }
    G.over = 0; save();
  }

  // ----- apparition des obstacles -----
  function pickType() {
    const sp = G.speed, z = G.chaos ? Math.max(G.zone, 3) : 0, L = [["cs", 3], ["cl", 3]];
    if (sp >= 9.2) L.push(["pt", 2.2]);
    if (G.adv) {
      if (z >= 2 && sp >= 9.8 && !G.boss) L.push(["bo", 1.8]);
      if (z >= 3 && !G.boss) { L.push(["tw", 1.6]); L.push(["pit", 1.2]) }
    }
    const h = G.hist, a = h[h.length - 1], b = h[h.length - 2];
    const L2 = L.filter(([t]) => !(t === a && t === b));
    const pool = L2.length ? L2 : L; let tot = 0; for (const p of pool) tot += p[1];
    let r = Math.random() * tot; for (const p of pool) { r -= p[1]; if (r <= 0) return p[0] } return pool[0][0];
  }
  function spawn(type) {
    const x = W + 30; let o;
    if (type === "cs" || type === "cl") {
      const lg = type === "cl", maxN = G.speed < 9 ? 1 : G.speed < 12 ? 2 : 3, n = 1 + ri(maxN), uw = lg ? 38 : 24, uh = lg ? 66 : 41;
      o = { t: type, x, w: n * uw + (n - 1) * 3, h: uh, y: GY - uh, n, uw };
    } else if (type === "pt") {
      const lv = [[GY - 39, 3], [GY - 85, 3], [GY - 125, 2.2]]; let tot = 8.2, r = Math.random() * tot, y = lv[0][0];
      for (const p of lv) { r -= p[1]; if (r <= 0) { y = p[0]; break } }
      o = { t: "pt", x, y, w: 45, h: 39, fr: 0, dv: rnd(.4, 1.6) };
    } else if (type === "bo") o = { t: "bo", x, y: GY - 42, w: 42, h: 42, rot: 0, v: 1.35 };
    else if (type === "tw") o = { t: "tw", x, y: GY - 36, w: 36, h: 36, ph: 0, v: 1.12, rot: 0 };
    else { const w = Math.round(rnd(150, 210)); o = { t: "pit", x, y: GY, w, h: 0 }; }
    G.hist.push(type); if (G.hist.length > 4) G.hist.shift();
    G.obs.push(o);
    const air = 36.5 * G.speed; let gap = (air * .58 + o.w * .2) * rnd(1, 1.55);
    if (G.boss) gap *= 1.35;
    G.nextIn = o.w + gap;
    if (G.adv && G.chaos) extras(o, gap);
  }
  function extras(o, gap) {
    if (Math.random() < .55 && o.t !== "pt") {   // arc d'os au-dessus de l'obstacle
      const n = 5 + ri(3), x0 = o.x - 26, x1 = o.x + o.w + 26;
      for (let i = 0; i < n; i++) { const t = i / (n - 1); G.coins.push({ x: x0 + (x1 - x0) * t, y: GY - 62 - 92 * Math.sin(Math.PI * t), big: false, ph: i }) }
    } else if (Math.random() < .35) { for (let i = 0; i < 4; i++) G.coins.push({ x: o.x - 140 - i * 34, y: GY - 34, big: false, ph: i }) }
    if (Math.random() < .007 * (1 + .5 * up("wf"))) G.pick.push({ k: "wifi", x: o.x + o.w + gap * .5 + 60, y: GY - 100, ph: 0 });
    if (Math.random() < (G.hp < G.mh ? .17 : .1)) {
      const L = [["bone_big", 2]]; if (G.hp < G.mh) L.push(["heart", 4]); if (!G.shield) L.push(["shield", 2.2]);
      L.push(["magnet", 2], ["clock", 1.6], ["star_pu", 1.1], ["x2", 1.6]);
      let tot = 0; for (const p of L) tot += p[1]; let r = Math.random() * tot, k = L[0][0];
      for (const p of L) { r -= p[1]; if (r <= 0) { k = p[0]; break } }
      G.pick.push({ k, x: o.x + o.w + gap * .5, y: Math.random() < .5 ? GY - 46 : GY - 118, ph: rnd(0, 6) });
    }
  }
  function spawnMeteor(tx) {
    const Tm = 70, x0 = tx + 260, y0 = -50;
    G.mets.push({ x: x0, y: y0, tx, vx: (tx - x0) / Tm, vy: (GY - 34 - y0) / Tm, t: 0, tm: Tm });
  }

  // ----- boss : le Ptéro Roi -----
  function bossStart() {
    const n = G.bossN++, hp = 5 + 2 * n;
    G.boss = { x: W + 140, y: 130, hp, max: hp, t: 0, st: "in", cd: 110, fl: 0, life: 0, sw: null, tele: 0, ic: 0 };
    G.bossWarn = 130; G.nextBoss = G.score + 1500 + n * 400; sfx("boss");
  }
  function bossUpdate(ts) {
    const b = G.boss, D = G.d; b.t++; b.life++; if (b.fl > 0) b.fl--;
    if (b.life > 3300 && b.st !== "out") { b.st = "out"; pop(W / 2 - 60, 120, "IL S'ENFUIT...", "#535353") }
    if (b.st === "in") { b.x -= 4 * ts; if (b.x <= 600) { b.x = 600; b.st = "idle" } }
    else if (b.st === "idle") {
      b.y = 130 + Math.sin(b.t * .05) * 26; b.x = 600 + Math.sin(b.t * .03) * 44; b.cd -= ts;
      if (b.cd <= 0) { const r = Math.random(); b.st = r < .4 ? "tele" : r < .75 ? "rain" : "roll"; b.tele = 0; b.cd = 0 }
    }
    else if (b.st === "tele") { b.tele++; b.y += (130 - b.y) * .1; if (b.tele > 48) { b.st = "swoop"; b.sw = { p: 0, x0: b.x, y0: b.y } } }
    else if (b.st === "swoop") {
      const s = b.sw; s.p += ts / 80; const p = Math.min(1, s.p), e = p < .35 ? p / .35 : 1, dy = GY - 50 - 78 - s.y0;
      b.x = s.x0 + (-170 - s.x0) * p; b.y = s.y0 + dy * (p < .35 ? e * e * (3 - 2 * e) : 1) + (p > .75 ? -(p - .75) / .25 * dy : 0);
      if (p >= 1) { b.st = "back"; b.x = W + 140; b.y = 130 }
    }
    else if (b.st === "back") { b.st = "in"; b.cd = rnd(90, 140) }
    else if (b.st === "rain") { b.cd++; if (b.cd % 22 === 1 && b.cd < 70) spawnMeteor(clamp(D.x + 33 + rnd(-100, 240), 160, 740)); if (b.cd > 95) { b.st = "idle"; b.cd = rnd(110, 170) } }
    else if (b.st === "roll") { b.cd++; if (b.cd === 20) { G.obs.push({ t: "bo", x: b.x, y: GY - 42, w: 42, h: 42, rot: 0, v: 1.2 }) } if (b.cd > 60) { b.st = "idle"; b.cd = rnd(110, 170) } }
    else if (b.st === "out") { b.x += 5 * ts; b.y -= 1.5 * ts; if (b.x > W + 200) { award(150, W / 2, 140, "#d99a1e"); G.boss = null; return } }
    // contact
    if (b.ic > 0) b.ic--;
    else if (b.st === "swoop" || b.st === "in" || b.st === "idle") {
      const bx = { x: b.x + 14, y: b.y + 12, w: 62, h: 52 };
      if (dBoxes().some(r => hit(r, bx))) { if (G.fx.star > 0) bossDamage(2); else hurt(1, "boss"); b.ic = 40 }
    }
  }
  function bossDamage(n) {
    const b = G.boss; if (!b || b.hp <= 0) return;
    b.hp -= n; b.fl = 8; sfx("smash"); boom(b.x + 45, b.y + 38, 10, ["#535353", "#e8453c", "#ffd23f"]); pop(b.x + 20, b.y - 10, "-" + n, "#e8453c"); award(50);
    if (b.hp <= 0) {
      sfx("boom"); shake = 22; boom(b.x + 45, b.y + 38, 40);
      for (let i = 0; i < 9; i++) G.coins.push({ x: 300 + i * 50, y: GY - 40 - (i % 3) * 36, big: true, ph: i });
      G.pick.push({ k: "heart", x: W + 40, y: GY - 46, ph: 0 }); award(500, W / 2 - 40, 150, "#d99a1e"); G.doneBoss++; data.boss++; save(); G.boss = null; G.nextIn = Math.max(G.nextIn, 500);
    }
  }

  // ----- boucle d'une partie -----
  function stepRun() {
    const D = G.d, adv = G.adv, ts = G.fx.slow > 0 ? .62 : 1;
    G.t++;
    // 10 premieres secondes : Dino tout normal. A la 10eme seconde, tout part en chaos d'un coup.
    if (adv && !G.chaos && G.t >= 600) {
      G.chaos = true; G.speed = Math.max(G.speed, 9.8); G.nextBoss = Math.min(G.nextBoss, G.score + 250); G.wxCd = 240;
      if (up("cg")) { G.inv = Math.max(G.inv, Math.round(60 * (1 + 1.5 * up("cg")))); pop(D.x, D.y - 110, "GARDE DU CHAOS", "#4285f4") }
      shake = 16; flashT = 10; sfx("boss"); pop(W / 2 - 60, 110, "ET LA ... CA PART EN VRILLE !", "#e8453c");
    }
    // vitesse
    G.speed = Math.min(adv ? 17 : 15, G.speed + (adv ? .0011 : .0013) * ts);
    if (G.sm < 1) G.sm = Math.min(1, G.sm + .006);
    const vx = G.speed * G.sm * ts * (D.dash > 0 ? 1.35 : 1);
    G.dist += vx; world.gx += vx;
    // score
    const prev = G.score, mult = 1 + Math.min(G.combo, 10) * .1;
    G.sf += vx * .0215 * mult * (G.fx.x2 > 0 ? 2 : 1) * (adv ? 1 + .1 * up("sc") : 1); G.score = Math.floor(G.sf) + G.bonus;
    if (Math.floor(G.score / 100) > Math.floor(prev / 100)) { G.blink = 60; sfx("point") }
    if (G.blink > 0) G.blink--;
    G.zone = Math.min(12, 1 + Math.floor(G.score / 500));
    // jour / nuit
    const night = Math.floor(G.score / 700) % 2 === 1; if (night !== world.night) { world.night = night; if (night) world.moon = (world.moon + 1) % 7 }
    world.nt += ((world.night ? 1 : 0) - world.nt) * .03;
    // timers
    if (G.inv > 0) G.inv--; if (G.jbuf > 0) G.jbuf--;
    for (const k in G.fx) if (G.fx[k] > 0) G.fx[k]--;
    if (D.dashCd > 0) D.dashCd--; if (D.roarCd > 0) D.roarCd--;
    if (G.comboT > 0 && --G.comboT === 0) G.combo = 0;
    if (G.shRegen > 0 && --G.shRegen === 0) { G.shield = true; pop(D.x, D.y - 90, "BOUCLIER PRET", "#4285f4") }
    if (D.pitImm > 0) D.pitImm--;
    if (adv && up("reg") && G.hp < G.mh && !D.dead) { if (++G.regT >= [0, 2400, 1800, 1200][up("reg")]) { G.regT = 0; G.hp++; sfx("pick"); pop(D.x, D.y - 90, "+1 COEUR", "#e8453c") } } else G.regT = 0;
    // --- dino ---
    D.duck = K.duck && D.on && D.dash <= 0;
    if (D.on) D.coyote = 6; else if (D.coyote > 0) D.coyote--;
    if (G.jbuf > 0 && (D.on || D.coyote > 0)) { jump(); G.jbuf = 0 }
    if (D.dash > 0) { D.dash--; D.vy *= .8; if (D.dash === 0) D.vy = Math.max(D.vy, 0) }
    else {
      D.vy += (D.duck ? 0 : (!D.on && K.duck ? 2.6 : 1)) * .85 * ts;
      if (D.jumping && !K.jump && D.vy < -5.5) D.vy = -5.5;
    }
    if (D.dash > 0) D.pitImm = Math.max(D.pitImm, 12);
    D.y += D.vy * ts;
    if (D.y >= GY) {
      if (adv && D.pitImm <= 0 && overPit()) { hurt(2, "pit"); D.pitImm = 100; D.vy = -15.2; D.y = GY - 1; D.on = false; D.jumping = false; shake = Math.max(shake, 10) }
      else {
        if (!D.on && D.vy > 4) { sfx("land"); puff(D.x + 25, GY, 4) }
        D.y = GY; D.vy = 0; D.on = true; D.jumping = false; D.jumps = 0;
      }
    } else D.on = false;
    D.ft += ts; if (D.ft >= 6) { D.ft = 0; D.fr ^= 1 }
    if (D.on && G.t % 7 === 0 && !D.dead) G.parts.push({ x: D.x + 6, y: GY - 2, vx: -vx * .4, vy: rnd(-.8, -.1), life: 14, max: 14, c: "#bdbdbd", s: 3 });
    // --- apparition ---
    G.nextIn -= vx; if (G.nextIn <= 0) spawn(pickType());
    // --- obstacles ---
    const boxes = dBoxes(), body = boxes[boxes.length - 1];
    for (const o of G.obs) {
      if (o.t === "pt") { o.x -= vx + o.dv * ts; o.ft = (o.ft || 0) + ts; if (o.ft >= 9) { o.ft = 0; o.fr ^= 1 } }
      else if (o.t === "bo") { o.x -= vx * o.v; o.rot -= vx * o.v / 21 }
      else if (o.t === "tw") { o.x -= vx * o.v; o.ph += .09 * ts; o.y = GY - 36 - Math.abs(Math.sin(o.ph)) * 80; o.rot -= vx * o.v / 18 }
      else o.x -= vx;
      if (o.t === "pit" || o.dead) continue;
      const ob = oBox(o);
      // frôlement : on mesure l'écart vertical tant que l'obstacle est à notre hauteur
      if (!o.nm) {
        if (ob.x < D.x + 54 && ob.x + ob.w > D.x + 14) { for (const b of boxes) { const g = Math.max(0, ob.y - (b.y + b.h), b.y - (ob.y + ob.h)); o.mg = Math.min(o.mg == null ? 999 : o.mg, g) } }
        else if (ob.x + ob.w <= D.x + 14 && o.mg != null) { o.nm = 1; if (!o.hit && o.mg > 0 && o.mg < 14) { G.combo++; G.comboT = 420 + (adv ? 150 * up("cmb") : 0); G.bestCombo = Math.max(G.bestCombo, G.combo); award(15 * G.combo, D.x + 40, D.y - 100, "#e8453c"); pop(D.x + 10, D.y - 122, "FROLE x" + G.combo, "#e8453c") } }
      }
      if (!o.hit && boxes.some(b => hit(b, ob))) {
        if (G.fx.star > 0) { o.dead = true; G.kills++; sfx("smash"); boom(o.x + o.w / 2, o.y + o.h / 2, 12); award(25, o.x, o.y - 10) }
        else if (D.dash > 0) { /* invincible */ }
        else { o.hit = true; hurt(o.t === "bo" ? 1 : 1, o.t) }
      }
    }
    G.obs = G.obs.filter(o => !o.dead && o.x + o.w > -120);
    // --- pièces ---
    const magR = (G.fx.mag > 0 ? 220 + 40 * up("mag") : 0) + (adv ? 35 * up("mag") : 0), cx = D.x + 33, cy = D.y - 36, bm = 1 + .25 * up("coin");
    for (const c of G.coins) {
      c.x -= vx;
      if (magR) { const dx = cx - c.x, dy = cy - c.y, d = Math.hypot(dx, dy); if (d < magR && d > 1) { const s = Math.min(d, 9 + (1 - d / magR) * 8); c.x += dx / d * s; c.y += dy / d * s } }
      const cb = { x: c.x, y: c.y, w: c.big ? 33 : 21, h: c.big ? 15 : 15 };
      if (boxes.some(b => hit(b, cb)) || hit({ x: D.x + 10, y: D.y - 70, w: 46, h: 70 }, cb)) { c.got = 1; const v = Math.max(1, Math.round((c.big ? 5 : 1) * bm)); G.bones += v; sfx("coin"); pop(c.x, c.y - 8, "+" + v, "#d99a1e") }
    }
    G.coins = G.coins.filter(c => !c.got && c.x > -60);
    // --- bonus ---
    for (const p of G.pick) {
      p.x -= vx; p.ph += .08;
      const pb = { x: p.x, y: p.y + Math.sin(p.ph) * 5, w: sw(p.k), h: sh(p.k) };
      if (boxes.some(b => hit(b, pb)) || hit({ x: D.x + 10, y: D.y - 70, w: 46, h: 70 }, pb)) { p.got = 1; pickup(p) }
    }
    G.pick = G.pick.filter(p => !p.got && p.x > -60);
    // --- souffle ---
    for (const s of G.shots) {
      s.x += s.vx; s.life--;
      for (const o of G.obs) {
        if (o.dead || o.t === "pit" || o.t === "bo") continue;
        if (hit(s, o)) { o.dead = true; G.kills++; sfx("smash"); boom(o.x + o.w / 2, o.y + o.h / 2, 10); award(o.t === "pt" ? 100 : 30, o.x, o.y - 12, "#e8453c") }
      }
      for (const m of G.mets) if (!m.dead && hit(s, { x: m.x, y: m.y, w: 36, h: 36 })) { m.dead = true; boom(m.x + 18, m.y + 18, 12); award(40, m.x, m.y, "#e8453c") }
      if (G.boss && G.boss.st !== "in" && G.boss.st !== "out" && hit(s, { x: G.boss.x + 8, y: G.boss.y + 6, w: 76, h: 66 })) { s.life = 0; bossDamage(1) }
    }
    G.shots = G.shots.filter(s => s.life > 0);
    // --- météores ---
    for (const m of G.mets) {
      m.t++; m.x += m.vx * ts; m.y += m.vy * ts;
      if (!m.dead && hit({ x: m.x + 6, y: m.y + 6, w: 24, h: 24 }, body) || !m.dead && boxes.some(b => hit(b, { x: m.x + 6, y: m.y + 6, w: 24, h: 24 }))) { m.dead = true; boom(m.x + 18, m.y + 18, 16); sfx("boom"); hurt(1, "meteor") }
      else if (!m.dead && m.t >= m.tm) { m.dead = true; boom(m.tx, GY - 10, 16); sfx("boom"); shake = Math.max(shake, 6); if (D.on && Math.abs(D.x + 33 - m.tx) < 48) hurt(1, "meteor") }
    }
    G.mets = G.mets.filter(m => !m.dead);
    // --- boss & météo ---
    if (adv) {
      if (G.chaos && !G.boss && G.score >= G.nextBoss) bossStart();
      if (G.boss) bossUpdate(ts);
      if (G.bossWarn > 0) G.bossWarn--;
      if (G.chaos) weather(ts);
    }
    // --- particules ---
    for (const p of G.parts) { p.x += p.vx; p.y += p.vy; p.vy += p.g || 0; p.life-- }
    G.parts = G.parts.filter(p => p.life > 0);
    for (const p of G.pops) { p.y -= .6; p.life-- }
    G.pops = G.pops.filter(p => p.life > 0);
    if (G.parts.length > 260) G.parts.splice(0, G.parts.length - 260);
  }
  function pickup(p) {
    const D = G.d; sfx("pick"); boom(p.x + 10, p.y + 10, 8, ["#ffd23f", "#ffffff"]);
    switch (p.k) {
      case "heart": if (G.hp < G.mh) { G.hp++; pop(p.x, p.y - 14, "+1 COEUR", "#e8453c") } else { award(50, p.x, p.y - 14) } break;
      case "shield": G.shield = true; G.shRegen = 0; pop(p.x, p.y - 14, "BOUCLIER", "#4285f4"); break;
      case "magnet": G.fx.mag = 600; pop(p.x, p.y - 14, "AIMANT", "#e8453c"); break;
      case "clock": G.fx.slow = 480; pop(p.x, p.y - 14, "RALENTI", "#3ec8e6"); break;
      case "star_pu": G.fx.star = 360; G.inv = Math.max(G.inv, 0); pop(p.x, p.y - 14, "INVINCIBLE!", "#d99a1e"); break;
      case "x2": G.fx.x2 = 600; pop(p.x, p.y - 14, "SCORE x2", "#34a853"); break;
      case "wifi": data.up.wifi = up("wifi") + 1; G.wifi++; sfx("buy"); shake = Math.max(shake, 8); flashT = 6; boom(p.x + 16, p.y + 12, 26, ["#34a853", "#ffffff", "#ffd23f"]); pop(p.x - 40, p.y - 24, "+1 BARRE WIFI !", "#34a853"); save(); break;
      case "bone_big": { const v = Math.max(5, Math.round(10 * (1 + .25 * up("coin")))); G.bones += v; pop(p.x, p.y - 14, "+" + v + " OS", "#d99a1e"); break }
    }
  }
  function weather(ts) {
    const w = G.wx;
    if (w.left > 0) {
      w.left -= 1; w.a = Math.min(1, w.a + .02); if (w.left < 60) w.a = Math.max(0, w.a - .04);
      if (w.t === "meteor" && !G.boss) { G.metCd--; if (G.metCd <= 0) { spawnMeteor(clamp(G.d.x + 33 + rnd(-150, 330), 160, 740)); G.metCd = rnd(55, 90) } }
      if (w.left <= 0) { w.t = ""; w.a = 0; G.wxCd = rnd(1200, 2100) }
    } else if (!G.boss && --G.wxCd <= 0) {
      const L = ["sand", "rain", "meteor", "meteor"];
      w.t = L[ri(L.length)]; w.left = w.t === "meteor" ? 760 : 700; w.a = 0; G.metCd = 60;
      pop(W / 2 - 70, 100, w.t === "sand" ? "TEMPETE DE SABLE" : w.t === "rain" ? "PLUIE" : "PLUIE DE METEORES", "#535353");
    }
  }
  function stepDead() {
    const D = G.d; if (!D.on) { D.vy += .85; D.y += D.vy; if (D.y >= GY) { D.y = GY; D.vy = 0; D.on = true; puff(D.x + 30, GY, 6) } }
    for (const p of G.parts) { p.x += p.vx; p.y += p.vy; p.vy += p.g || 0; p.life-- } G.parts = G.parts.filter(p => p.life > 0);
    for (const p of G.pops) { p.y -= .6; p.life-- } G.pops = G.pops.filter(p => p.life > 0);
    for (const m of G.mets) { m.x += m.vx * .3; m.y += m.vy * .3 } if (lockT > 0) lockT--;
    G.over++;
  }
  function stepIdle() { world.gx += 1.2; world.nt += (0 - world.nt) * .05 }

  // ----- dessin -----
  const mainCol = () => lerpC(MAIN.d, MAIN.n, world.nt), bgCol = () => lerpC(BG.d, BG.n, world.nt), md = () => world.nt > .5 ? "n" : "d";
  function ds(name, x, y, o) {
    o = o || {}; const im = spr(name, o.m || md(), o.col), w = im.width * (o.sc || 1), h = im.height * (o.sc || 1);
    ctx.save(); if (o.a != null) ctx.globalAlpha = o.a;
    if (o.rot) { ctx.translate(Math.round(x + w / 2), Math.round(y + h / 2)); ctx.rotate(o.rot); ctx.drawImage(im, -w / 2, -h / 2, w, h) }
    else if (o.flip) { ctx.translate(Math.round(x + w), Math.round(y)); ctx.scale(-1, 1); ctx.drawImage(im, 0, 0, w, h) }
    else ctx.drawImage(im, Math.round(x), Math.round(y), w, h);
    ctx.restore();
  }
  function txt(s, x, y, sc, col, al) {
    s = plain(s); const w = s.length * 6 * sc - sc; if (al === "c") x -= w / 2; else if (al === "r") x -= w;
    ctx.fillStyle = col || mainCol();
    for (let i = 0; i < s.length; i++) {
      const g = GL[s[i]] || GL["?"]; const gx = x + i * 6 * sc;
      for (let r = 0; r < 7; r++) { const row = g[r]; for (let c = 0; c < 5; c++) if (row[c] === "1") ctx.fillRect(gx + c * sc, y + r * sc, sc, sc) }
    }
    return w;
  }
  const num = (n, d) => String(Math.max(0, n | 0)).padStart(d || 5, "0");
  function button(x, y, w, h, label, act, sub) {
    buttons.push({ x, y, w, h, act });
    ctx.fillStyle = md() === "n" ? "#35363a" : "#ececec"; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = mainCol(); ctx.fillRect(x, y, w, 3); ctx.fillRect(x, y + h - 3, w, 3); ctx.fillRect(x, y, 3, h); ctx.fillRect(x + w - 3, y, 3, h);
    txt(label, x + w / 2, y + (sub ? 9 : h / 2 - 7), 2, null, "c"); if (sub) txt(sub, x + w / 2, y + h - 20, 2, "#d99a1e", "c");
  }
  function groundSeg() {
    const gx = world.gx; ctx.fillStyle = mainCol();
    ctx.fillRect(0, GY, W, 3);
    const t0 = Math.floor(gx / 70), off = gx - t0 * 70;
    for (let i = -1; i < Math.ceil(W / 70) + 2; i++) {
      const id = t0 + i, hsh = (id * 2654435761 >>> 0), x = i * 70 - off + (hsh % 50), w = 6 + (hsh >> 7) % 18, y = GY + 9 + ((hsh >> 12) % 3) * 9;
      ctx.fillRect(Math.round(x), y, w, 3); if ((hsh >> 5) % 3 === 0) ctx.fillRect(Math.round(x + 40), GY - 3, 6, 3);
    }
  }
  function drawWorld(live) {
    const nt = world.nt, bg = bgCol(), mc = mainCol();
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    if (nt > .02) { ctx.globalAlpha = nt; for (const s of world.stars) { if ((T + s.ph * 20) % 90 < 70) ds(s.t ? "star_b" : "star_a", s.x, s.y, { m: "n" }) } ctx.globalAlpha = 1; ds("moon" + world.moon, world.moonX, 60, { a: nt, m: "n" }) }
    for (const c of world.clouds) { if ((scr === "title" || scr === "lobbies" || scr === "room" || scr === "mpend") && c.y < 150) continue; ds("cloud", c.x, c.y, { a: .9 }) }
    groundSeg();
    if (live) { // fosses
      for (const o of G.obs) if (o.t === "pit") {
        ctx.fillStyle = bg; ctx.fillRect(o.x, GY - 1, o.w, 6); ctx.fillStyle = mc;
        ctx.fillRect(o.x - 3, GY, 3, 70); ctx.fillRect(o.x + o.w, GY, 3, 70);
        ctx.globalAlpha = .13; ctx.fillRect(o.x, GY + 4, o.w, 66); ctx.globalAlpha = 1;
        for (let i = 0; i < o.w; i += 12) { ctx.fillRect(o.x + i, GY + 20 + (i % 24 ? 14 : 0), 6, 3) }
      }
    }
  }
  function dinoSprite() {
    const D = G.d;
    if (D.dead) return D.duck ? "duck_dead" : "dino_dead";
    if (G.cd > 0) return "dino_idle";
    if (D.dash > 0 || D.duck) return D.fr ? "duck_b" : "duck_a";
    if (!D.on) return "dino_idle";
    return D.fr ? "dino_run1" : "dino_run2";
  }
  function drawDino() {
    const D = G.d, n = dinoSprite(), duck = n.startsWith("duck"), h = duck ? DKH : DH;
    let a = 1; if (G.inv > 0 && !D.dead && (G.inv >> 2) % 2) a = .35;
    if (G.fx.star > 0 && !D.dead) { ctx.save(); ctx.globalAlpha = .35; ctx.fillStyle = ["#ffd23f", "#e8453c", "#34a853", "#4285f4"][(T >> 2) & 3]; ctx.fillRect(D.x - 6, D.y - h - 6, (duck ? DKW : DW) + 12, h + 8); ctx.restore() }
    ds(n, D.x, D.y - h, { a, col: G.mp ? myCol() : undefined });
    if (G.shield && !D.dead) { ctx.save(); ctx.globalAlpha = .3 + .1 * Math.sin(T * .15); ctx.strokeStyle = "#4285f4"; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(D.x + 33, D.y - 36, 50, 56, 0, 0, 6.3); ctx.stroke(); ctx.globalAlpha = .1; ctx.fillStyle = "#4285f4"; ctx.fill(); ctx.restore() }
  }
  function drawRun() {
    drawWorld(true);
    const D = G.d, mc = mainCol();
    for (const o of G.obs) {
      if (o.t === "cs" || o.t === "cl") for (let i = 0; i < o.n; i++) ds((o.t === "cl" ? "cactus_l" : "cactus_s") + (i % 2 ? "2" : ""), o.x + i * (o.uw + 3), o.y);
      else if (o.t === "pt") ds(o.fr ? "ptero_b" : "ptero_a", o.x, o.y);
      else if (o.t === "bo") ds("boulder", o.x, o.y, { rot: o.rot });
      else if (o.t === "tw") ds("tumble", o.x, o.y, { rot: o.rot });
    }
    for (const c of G.coins) ds(c.big ? "bone_big" : "bone", c.x, c.y + Math.sin((T + c.ph * 5) * .12) * 3);
    for (const p of G.pick) { const y = p.y + Math.sin(p.ph) * 5; ctx.save(); ctx.globalAlpha = .16 + .08 * Math.sin(p.ph * 2); ctx.fillStyle = p.k === "wifi" ? "#34a853" : "#ffd23f"; if (p.k === "wifi") ctx.globalAlpha = .3 + .12 * Math.sin(p.ph * 2); ctx.beginPath(); ctx.arc(p.x + sw(p.k) / 2, y + sh(p.k) / 2, p.k === "wifi" ? 36 : 26, 0, 6.3); ctx.fill(); ctx.restore(); ds(p.k, p.x, y) }
    for (const m of G.mets) { // ombre d'impact + météore
      const k = Math.min(1, m.t / m.tm); ctx.save(); ctx.globalAlpha = .25 + .35 * k; ctx.fillStyle = "#e8453c"; ctx.beginPath(); ctx.ellipse(m.tx, GY + 4, 14 + 30 * k, 5 + 5 * k, 0, 0, 6.3); ctx.fill(); ctx.restore();
      ds("meteor", m.x, m.y);
    }
    if (G.boss) drawBoss();
    if (G.mp) drawGhosts();
    drawDino();
    if (G.mp) drawTag();
    for (const s of G.shots) { const a = clamp(s.life / 12, 0, 1); ctx.save(); ctx.globalAlpha = a; const ssc = Math.round(7 * (s.k || 1)); txt(")", s.x, s.y + 4 - Math.round((ssc - 7) * 3.5), ssc, "#e8453c"); txt(")", s.x - 16, s.y + 10, 5, mc); txt(")", s.x - 30, s.y + 16, 3, mc); ctx.restore() }
    for (const p of G.parts) { ctx.globalAlpha = clamp(p.life / p.max, 0, 1); ctx.fillStyle = p.c; ctx.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s) } ctx.globalAlpha = 1;
    drawWeather();
    for (const p of G.pops) { ctx.globalAlpha = clamp(p.life / 20, 0, 1); txt(p.txt, p.x, p.y, 2, p.col); } ctx.globalAlpha = 1;
  }
  function drawBoss() {
    const b = G.boss;
    if (b.st === "tele") { const on = (b.tele >> 2) % 2; if (on) { txt("!", G.d.x + 28, GY - 150, 9, "#e8453c"); ctx.save(); ctx.globalAlpha = .18; ctx.fillStyle = "#e8453c"; ctx.fillRect(0, GY - 130, W, 80); ctx.restore() } }
    ds(Math.floor(b.t / 8) % 2 ? "ptero_b" : "ptero_a", b.x, b.y, { sc: 2, a: b.fl > 0 && (b.fl >> 1) % 2 ? .45 : 1 });
    // barre de vie
    const bw = 320, x = W / 2 - bw / 2; ctx.fillStyle = "#bdbdbd"; ctx.fillRect(x, 56, bw, 10); ctx.fillStyle = "#e8453c"; ctx.fillRect(x, 56, bw * Math.max(0, b.hp) / b.max, 10);
    txt("PTERO ROI", W / 2, 40, 2, null, "c");
  }
  function drawWeather() {
    const w = G.wx; if (!w.t || w.a <= 0) return;
    ctx.save();
    if (w.t === "sand") { ctx.globalAlpha = .28 * w.a; ctx.fillStyle = "#c9a45a"; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = .5 * w.a; ctx.fillStyle = "#a8853f"; for (let i = 0; i < 46; i++) { const x = (i * 97 - T * (9 + i % 5)) % (W + 60); ctx.fillRect(x < 0 ? x + W + 60 : x, (i * 53) % H, 22, 3) } }
    else if (w.t === "rain") { ctx.globalAlpha = .12 * w.a; ctx.fillStyle = "#4285f4"; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = .55 * w.a; ctx.fillStyle = "#4285f4"; for (let i = 0; i < 60; i++) { const x = (i * 71 - T * 3) % W, y = (i * 37 + T * 14) % H; ctx.fillRect(x < 0 ? x + W : x, y, 2, 12) } }
    else { ctx.globalAlpha = .2 * w.a; ctx.fillStyle = "#1a1a2e"; ctx.fillRect(0, 0, W, H) }
    ctx.restore();
  }
  function drawHearts(top) {
    const gap = G.mh > 6 ? 22 : 25; for (let i = 0; i < G.mh; i++) ds(i < G.hp ? "heart" : "heart_e", 14 + i * gap, top, i === G.hp - 1 && G.hp === 1 && (T >> 3) % 2 ? { sc: 1.15 } : null);
    if (G.shield) ds("shield", 14 + G.mh * gap + 6, top - 4);
  }
  function drawSkills() {
    const mc = mainCol();
      const D = G.d, bx = [[W - 80, "X", "SOUFFLE", D.roarCd, roarCd(up("roar")), canRoar()], [W - 190, "C", "ROULADE", D.dashCd, dashCd(up("dash") || 1), !!up("dash")]];
      for (const [cx, key, lbl, cd, tot, on] of bx) {
        const cy = H - 68; ctx.save(); ctx.fillStyle = md() === "n" ? "#35363a" : "#ececec"; ctx.beginPath(); ctx.arc(cx, cy, 40, 0, 6.3); ctx.fill();
        if (on && cd > 0) { ctx.fillStyle = "#bdbdbd"; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, 40, -1.57, -1.57 + 6.283 * (cd / tot)); ctx.fill() }
        ctx.strokeStyle = on && cd <= 0 ? "#34a853" : mc; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx, cy, 40, 0, 6.3); ctx.stroke(); ctx.restore();
        txt(on ? key : "?", cx, cy - 11, 4, mc, "c"); txt(lbl, cx, cy + 46, 2, mc, "c");
      }
  }
  function drawHud() {
    const adv = G.adv, mc = mainCol();
    // coeurs
    if (adv) {
      drawHearts(14);
      let y = 44; const fxl = [["slow", "clock", 480], ["star", "star_pu", 360], ["x2", "x2", 600], ["mag", "magnet", 600]];
      for (const [k, ic, tot] of fxl) if (G.fx[k] > 0) { ds(ic, 14, y); ctx.fillStyle = "#bdbdbd"; ctx.fillRect(48, y + 8, 50, 6); ctx.fillStyle = mc; ctx.fillRect(48, y + 8, 50 * G.fx[k] / tot, 6); y += 28 }
    }
    // score
    const hi = data.best, blinkOff = G.blink > 0 && (G.blink >> 3) % 2 === 1;
    let x = W - 14;
    if (!blinkOff) txt(num(G.score), x, 14, 3, mc, "r");
    txt("HI " + num(Math.max(hi, G.score)), x - 5 * 18 - 30, 14, 3, md() === "n" ? "#6d6d6d" : "#9a9a9a", "r");
    if (adv) {
      txt("ZONE " + G.zone, W - 14, 42, 2, md() === "n" ? "#6d6d6d" : "#9a9a9a", "r");
      if (G.combo > 0) txt("COMBO " + G.combo + "  x" + (1 + Math.min(G.combo, 10) * .1).toFixed(1), W - 14, 62, 2, "#e8453c", "r");
    }
    if (G.bossWarn > 0 && (G.bossWarn >> 3) % 2) txt("ATTENTION !", W / 2, 200, 5, "#e8453c", "c");
    // capacités
    if (adv) {
      drawSkills();
      if (TOUCH) { ctx.save(); ctx.globalAlpha = .5; ctx.fillStyle = md() === "n" ? "#35363a" : "#ececec"; ctx.fillRect(20, H - 100, 230, 80); ctx.restore(); txt("BAISSER", 135, H - 70, 3, mc, "c") }
    } else if (TOUCH) { ctx.save(); ctx.globalAlpha = .5; ctx.fillStyle = md() === "n" ? "#35363a" : "#ececec"; ctx.fillRect(20, H - 100, 230, 80); ctx.restore(); txt("BAISSER", 135, H - 70, 3, mc, "c") }
    if (TOUCH) { ctx.fillStyle = mc; ctx.fillRect(W - 40, 80, 8, 24); ctx.fillRect(W - 26, 80, 8, 24); buttons.push({ x: W - 56, y: 70, w: 52, h: 44, act: "pause" }) }
  }
  function drawTitle() {
    drawWorld(false); const mc = mainCol();
    const D = { x: 110, y: GY }, blink = T % 200 < 8;
    ds(blink ? "dino_blink" : "dino_idle", D.x, D.y - DH);
    txt("DINO GAME", W / 2, 50, 8, mc, "c"); txt("LE JEU HORS-LIGNE... EN 100 FOIS PLUS DUR", W / 2, 122, 2, "#9a9a9a", "c");
    if (!ready) { txt("CHARGEMENT...", W / 2, 250, 3, mc, "c"); return }
    if ((T >> 5) % 2 === 0) txt(TOUCH ? "TOUCHE L'ECRAN POUR JOUER" : "APPUIE SUR ESPACE POUR JOUER", W / 2, 200, 3, mc, "c");
    const L = TOUCH ? ["TOUCHE : SAUTER (MAINTIENS = PLUS HAUT)", "BAISSER : ZONE EN BAS A GAUCHE", "SOUFFLE ET ROULADE : BOUTONS EN BAS A DROITE"] : ["ESPACE / HAUT : SAUTER (MAINTIENS = PLUS HAUT)", "BAS : SE BAISSER / PLONGER EN L'AIR", "X : SOUFFLE   C : ROULADE   P : PAUSE"];
    L.forEach((s, i) => txt(s, W / 2, 262 + i * 22, 2, "#9a9a9a", "c"));
    txt("RECORD AVENTURE " + num(data.best), W / 2, 350, 2, mc, "c");
    button(24, 462, 240, 56, "MODE AVENTURE", "start", "[ESPACE] SOLO");
    button(280, 462, 270, 56, "DEFI ENTRE POTES", "mp", "[D] 2 A 10 JOUEURS");
    button(566, 462, 210, 56, "BOUTIQUE", "shop", "[B] " + data.bones + " OS");
  }
  // ----- boutique (avec versions : v1.00, v2.00 ...) -----
  const shopV = () => Math.min(SHOP_MAX, up("shopv"));
  const visUps = () => { const sv = shopV(), r = []; UPS.forEach((u, i) => { if ((u.v | 0) <= sv) r.push(i) }); return r };
  const shopContentH = () => 4 + visUps().length * 56 + 6 + WIFI_H + 12;
  const scrollArea = () => scr === "shop" ? [LIST_T, LIST_B, shopContentH()] : scr === "lobbies" ? [LB_T, LB_B, lobRows.length * LB_H + 8] : null;
  const clampScroll = v => { const a = scrollArea(); return a ? Math.max(0, Math.min(v, Math.max(0, a[2] - (a[1] - a[0])))) : 0 };
  function drawShop() {
    const mc = mainCol(), night = md() === "n", sv = shopV(), vis = visUps(); ctx.fillStyle = bgCol(); ctx.fillRect(0, 0, W, H);
    shopScroll = clampScroll(shopScroll);
    ctx.save(); ctx.beginPath(); ctx.rect(0, LIST_T, W, LIST_B - LIST_T); ctx.clip();
    const clipBtn = (x, y, w, h, act) => { const y0 = Math.max(y, LIST_T), y1 = Math.min(y + h, LIST_B); if (y1 > y0) buttons.push({ x, y: y0, w, h: y1 - y0, act }) };
    vis.forEach((ui, n) => {
      const u = UPS[ui], y = LIST_T + 4 + n * 56 - shopScroll, lv = up(u.k), maxed = lv >= u.max, cost = upCost(u, lv), ok = !maxed && data.bones >= cost;
      if (y > LIST_B || y + 50 < LIST_T) return;
      clipBtn(24, y, W - 48, 50, "buy" + ui);
      ctx.fillStyle = night ? "#35363a" : "#ececec"; ctx.fillRect(24, y, W - 48, 50); ctx.fillStyle = ok ? "#34a853" : mc; ctx.fillRect(24, y, 4, 50);
      const nm = (n + 1) + ". " + u.n; txt(nm, 40, y + 8, 2, mc); if (u.v) txt("V" + (u.v + 1) + ".00", 40 + nm.length * 12 + 12, y + 8, 2, "#34a853");
      txt(u.d(lv), 40, y + 30, 2, "#9a9a9a");
      for (let p = 0; p < u.max; p++) { ctx.fillStyle = p < lv ? "#34a853" : "#bdbdbd"; ctx.fillRect(420 + p * 20, y + 10, 14, 14) }
      txt(maxed ? "MAX" : cost + " OS", W - 40, y + 17, 3, maxed ? "#34a853" : ok ? "#d99a1e" : "#9a9a9a", "r");
    });
    // gros bouton : ameliorer la boutique avec des barres wifi
    const wy = LIST_T + 4 + vis.length * 56 + 6 - shopScroll, maxV = sv >= SHOP_MAX, wc = sv + 1, wok = !maxV && up("wifi") >= wc;
    if (wy < LIST_B && wy + WIFI_H > LIST_T) {
      if (!maxV) clipBtn(24, wy, W - 48, WIFI_H, "shopv");
      ctx.fillStyle = night ? "#243a2c" : "#e3f3e6"; ctx.fillRect(24, wy, W - 48, WIFI_H);
      ctx.fillStyle = "#34a853"; ctx.fillRect(24, wy, W - 48, 4); ctx.fillRect(24, wy + WIFI_H - 4, W - 48, 4); ctx.fillRect(24, wy, 4, WIFI_H); ctx.fillRect(W - 28, wy, 4, WIFI_H);
      ds("wifi", 46, wy + 21, { sc: 2 });
      txt(maxV ? "SHOP V" + (sv + 1) + ".00" : "SHOP V" + (sv + 1) + ".00 > V" + (sv + 2) + ".00", 140, wy + 14, 3, mc);
      const nw = UPS.filter(u => (u.v | 0) === sv + 1).map(u => u.n);
      txt(maxV ? "TOUTES LES AMELIORATIONS SONT DEBLOQUEES" : "AJOUTE : " + nw.join(", "), 140, wy + 44, 2, "#9a9a9a");
      txt("TES BARRES WIFI : " + up("wifi") + (maxV ? "" : "   [V]"), 140, wy + 64, 2, "#34a853");
      if (!maxV) txt(wc + " BARRE" + (wc > 1 ? "S" : ""), W - 40, wy + 16, 3, wok ? "#34a853" : "#9a9a9a", "r"); else txt("A JOUR !", W - 40, wy + 16, 3, "#34a853", "r");
    }
    ctx.restore();
    // barre de defilement
    const ch = shopContentH(), vh = LIST_B - LIST_T;
    if (ch > vh) { const th = Math.max(30, vh * vh / ch), ty = LIST_T + (vh - th) * (shopScroll / (ch - vh)); ctx.fillStyle = "#bdbdbd"; ctx.fillRect(W - 12, ty, 5, th) }
    // en-tete
    ctx.fillStyle = bgCol(); ctx.fillRect(0, 0, W, LIST_T);
    txt("BOUTIQUE", 24, 20, 5, mc); txt("V" + (sv + 1) + ".00", 280, 28, 3, "#34a853");
    txt(data.bones + " OS", W - 24, 12, 3, "#d99a1e", "r"); ds("bone", W - 24 - String(data.bones + " OS").length * 18 - 30, 14);
    const wt = "x" + up("wifi"); txt(wt, W - 24, 46, 3, "#34a853", "r"); ds("wifi", W - 24 - wt.length * 18 - 40, 44);
    // pied
    ctx.fillStyle = bgCol(); ctx.fillRect(0, LIST_B, W, H - LIST_B);
    if (shopMsgT > 0) txt(shopMsg, W - 24, 514, 2, shopMsgCol, "r");
    button(24, 500, 240, 46, "RETOUR", "back", "[ECHAP]");
  }
  function drawDead() {
    drawRun(); const mc = mainCol(), ctxA = ctx;
    ctxA.save(); ctxA.globalAlpha = .55; ctxA.fillStyle = bgCol(); ctxA.fillRect(0, 0, W, H); ctxA.restore();
    txt("GAME OVER", W / 2, 70, 6, mc, "c"); ds("restart", W / 2 - 18, 128, { sc: 1 });
    buttons.push({ x: W / 2 - 40, y: 120, w: 80, h: 60, act: "again" });
    if (newRec && (T >> 4) % 2) txt("NOUVEAU RECORD !", W / 2, 192, 3, "#e8453c", "c");
    const secs = Math.round((Date.now() - G.tstart) / 1000);
    txt("SCORE " + num(G.score) + "     RECORD " + num(data.best), W / 2, 226, 3, mc, "c");
    if (G.adv) {
      txt("OS +" + G.bones + "   ZONE " + G.zone + "   COMBO MAX " + G.bestCombo, W / 2, 262, 2, mc, "c");
      txt("DISTANCE " + (G.dist / 400).toFixed(0) + " M   TEMPS " + secs + " S   OBSTACLES DETRUITS " + G.kills, W / 2, 284, 2, "#9a9a9a", "c");
      if (G.wifi) txt("BARRES WIFI +" + G.wifi, W / 2, 308, 2, "#34a853", "c");
    }
    if (lockT <= 0) {
      button(60, 452, 200, 56, "REJOUER", "again", "[ESPACE]"); button(300, 452, 200, 56, "BOUTIQUE", "shop", "[B]"); button(540, 452, 200, 56, "MENU", "menu", "[M]");
    }
  }
  // ======================================================================
  // ----- DEFI ENTRE POTES : lobbys (2 a 10 joueurs), le dernier en vie gagne -----
  // Firebase : dinoLobbies/rooms/<id> = { name, max, status: wait|play|over, round, seed, go, win, created,
  //   players: { <uid>: { n: pseudo, c: couleur 0-9, j: ordre d'arrivee, hb: battement, d: mort 0/1, sc: score, y, k: pose } } }
  //   dinoLobbies/ping/<uid> sert seulement a mesurer l'ecart avec l'horloge du serveur.
  // Pas d'ecoute temps reel : chacun lit la salle ~6 fois/s (get) et ecrit son etat ~10 fois/s (update).
  // Le monde est deterministe (graine commune) : tout le monde affronte exactement les memes obstacles.
  const ROOMS = "dinoLobbies/rooms", SV = { ".sv": "timestamp" };
  const DCOL = [["ROUGE", "#e8453c"], ["BLEU", "#2f6df0"], ["VERT", "#2fa84f"], ["JAUNE", "#f2c200"], ["ORANGE", "#ff8a1f"], ["VIOLET", "#9b4fd6"], ["ROSE", "#ff6fb5"], ["CYAN", "#19b8d9"], ["MARRON", "#8d5a2b"], ["GRIS", "#8e8e8e"]];
  const MP_POSE = ["dino_idle", "dino_run1", "dino_run2", "duck_a", "duck_b", "dino_dead", "duck_dead"];
  const LB_T = 112, LB_B = 392, LB_H = 52;
  let srvOff = 0, roomId = null, room = null, roster = [], lobRows = [], lobMax = 4, lobBusy = false, joinBusy = false, hbTimer = 0;
  let runRound = -1, netBusy = false, wrBusy = false, resList = [], lobSeen = 0, mpPlace = 0;
  const ghosts = new Map();
  const now = () => Date.now() + srvOff;
  const pseudo = () => String((me && (me.name || me.pseudo || me.username || me.displayName || me.nick)) || "JOUEUR").slice(0, 10);
  const colOf = i => (DCOL[i | 0] || DCOL[0])[1];
  const myCol = () => { const p = roster.find(q => me && q.id === me.uid); return colOf(p ? p.c : 0) };
  const roomRef = sub => R(ROOMS + "/" + roomId + (sub ? "/" + sub : ""));
  const pRef = () => roomRef("players/" + me.uid);
  const isHost = () => !!(me && roster[0] && roster[0].id === me.uid);

  async function syncClock() {
    try { const r = R("dinoLobbies/ping/" + me.uid); await update(r, { t: SV }); const v = (await get(r)).val(); if (v && v.t) srvOff = v.t - Date.now() } catch { }
  }
  // joueurs presents (battement de coeur recent), dans l'ordre d'arrivee : le 1er est l'hote
  function rosterOf(v, t) {
    const thr = v.status === "play" ? 7000 : 12000, out = [];
    for (const id in (v.players || {})) {
      const p = v.players[id]; if (!p || p.n == null || t - (p.hb || 0) > thr) continue;
      out.push({ ...p, id });
    }
    out.sort((a, b) => (a.j || 0) - (b.j || 0) || (a.id < b.id ? -1 : 1));
    return out;
  }
  // classement : en vie d'abord, puis par score (le score croit avec le temps survecu)
  function rankOf(v) {
    const live = new Set(rosterOf(v, now()).map(p => p.id)), out = [];
    for (const id in (v.players || {})) { const p = v.players[id]; if (p && p.n != null) out.push({ ...p, id, alive: live.has(id) && !p.d }) }
    out.sort((a, b) => (b.alive - a.alive) || ((b.sc | 0) - (a.sc | 0)) || (a.id < b.id ? -1 : 1));
    return out;
  }
  function liveRows() {
    if (!room) return [];
    const rows = rankOf(room).map(p => p.id === me.uid ? { ...p, alive: !G.d.dead, sc: G.score } : p);
    rows.sort((a, b) => (b.alive - a.alive) || ((b.sc | 0) - (a.sc | 0)) || (a.id < b.id ? -1 : 1));
    return rows;
  }

  // ----- liste des salons -----
  async function openLobbies() {
    if (!ready) return;
    if (!me) return warn("CONNECTE-TOI POUR JOUER A PLUSIEURS");
    scr = "lobbies"; shopScroll = 0; lobRows = []; lobSeen = 0;
    await syncClock(); refreshRooms();
  }
  async function refreshRooms() {
    if (lobBusy) return; lobBusy = true;
    try {
      const all = (await get(R(ROOMS))).val() || {}, t = now(), rows = [], junk = {};
      for (const id in all) {
        const r = all[id], ros = rosterOf(r, t);
        if (!ros.length) { if (t - (r.created || 0) > 20000) junk[id] = null; continue }
        rows.push({ id, name: r.name || "SALON", n: ros.length, max: (r.max | 0) || 10, st: r.status, host: ros[0].n, cr: r.created || 0 });
      }
      rows.sort((a, b) => ((b.st === "wait") - (a.st === "wait")) || a.cr - b.cr);
      lobRows = rows; lobSeen = T; shopScroll = clampScroll(shopScroll);
      if (Object.keys(junk).length) Promise.resolve(update(R(ROOMS), junk)).catch(() => { });
    } catch { }
    lobBusy = false;
  }
  async function createRoom() {
    if (!me || joinBusy) return; joinBusy = true;
    try {
      await syncClock();
      const id = me.uid.replace(/[^A-Za-z0-9]/g, "").slice(0, 6) + Date.now().toString(36);
      const rec = { name: "PARTIE DE " + pseudo(), max: lobMax, status: "wait", round: 0, seed: 0, go: 0, win: "", created: SV, players: { [me.uid]: { n: pseudo(), c: 0, j: SV, hb: SV, d: 0, sc: 0, y: GY, k: 0 } } };
      await update(R(ROOMS), { [id]: rec });
      enterRoom(id);
    } catch { warn("CREATION IMPOSSIBLE (REGLES FIREBASE ?)") }
    finally { joinBusy = false }
  }
  async function joinRoom(id) {
    if (!me || joinBusy) return; joinBusy = true;
    try {
      const v = (await get(R(ROOMS + "/" + id))).val();
      if (!v) { warn("CE SALON N'EXISTE PLUS"); return }
      if (v.status !== "wait") { warn("PARTIE DEJA EN COURS"); return }
      const ros = rosterOf(v, now());
      if (ros.length >= ((v.max | 0) || 10)) { warn("SALON COMPLET"); return }
      const taken = new Set(ros.map(p => p.c | 0)); let c = 0; while (taken.has(c)) c++;
      await update(R(ROOMS + "/" + id + "/players/" + me.uid), { n: pseudo(), c, j: SV, hb: SV, d: 0, sc: 0, y: GY, k: 0 });
      // anti-doublon : si trop de monde est arrive en meme temps, le dernier arrive repart
      const v2 = (await get(R(ROOMS + "/" + id))).val(), ros2 = v2 ? rosterOf(v2, now()) : [], idx = ros2.findIndex(p => p.id === me.uid);
      if (idx < 0 || idx >= (((v2 && v2.max) | 0) || 10)) { Promise.resolve(update(R(ROOMS + "/" + id + "/players"), { [me.uid]: null })).catch(() => { }); warn("SALON COMPLET"); return }
      enterRoom(id);
    } catch { warn("IMPOSSIBLE DE REJOINDRE") }
    finally { joinBusy = false }
  }
  function enterRoom(id) { roomId = id; room = null; roster = []; runRound = -1; ghosts.clear(); scr = "room"; shopScroll = 0; Promise.resolve(update(pRef(), { up: data.up || {} })).catch(() => warn("BOOSTS NON PARTAGES (REGLES FIREBASE ?)")); pollRoom() }
  function leaveRoom() {
    const id = roomId; if (!id) return;
    const uid = me && me.uid, last = roster.filter(p => p.id !== uid).length === 0;
    roomId = null; room = null; roster = []; ghosts.clear(); runRound = -1;
    if (G && G.mp) G = { d: { dead: false }, bones: 0, banked: 0 };
    K.jump = K.duck = false;
    if (!uid) return;
    try {
      Promise.resolve(update(R(ROOMS + "/" + id + "/players"), { [uid]: null })).catch(() => { });
      if (last) Promise.resolve(update(R(ROOMS), { [id]: null })).catch(() => { });
    } catch { }
  }
  function quitMp() { leaveRoom(); scr = "lobbies"; shopScroll = 0; refreshRooms() }

  // ----- synchronisation de la salle -----
  async function pollRoom() {
    if (!roomId || netBusy) return; netBusy = true; const id = roomId;
    try { const v = (await get(roomRef())).val(); if (id === roomId) onRoom(v) } catch { }
    netBusy = false;
  }
  function onRoom(v) {
    if (!v || !v.players || !v.players[me.uid]) { const m = !v ? "LE SALON A ETE FERME" : "TU AS ETE RETIRE DU SALON"; leaveRoom(); scr = "lobbies"; shopScroll = 0; warn(m); refreshRooms(); return }
    room = v; const t = now(); roster = rosterOf(v, t);
    // deux joueurs avec la meme couleur : le dernier arrive en prend une libre
    const used = new Set();
    for (const p of roster) {
      if (used.has(p.c | 0) && p.id === me.uid && v.status === "wait") {
        const taken = new Set(roster.filter(q => q.id !== me.uid).map(q => q.c | 0)); let c = 0; while (taken.has(c)) c++;
        p.c = c; Promise.resolve(update(pRef(), { c })).catch(() => { });
      }
      used.add(p.c | 0);
    }
    syncGhosts();
    const st = v.status;
    if (st === "wait") { if (scr === "play" || scr === "mpend") toRoom() }
    else if (st === "play") {
      if (runRound !== v.round && (scr === "room" || scr === "mpend")) beginRun(v);
      else if (scr === "play" && G && G.mp && !G.d.dead && !roster.some(p => p.id === me.uid)) mpDie();   // onglet reste cache trop longtemps : elimine
    } else if (st === "over") { if (scr === "play" || scr === "room") endToResults() }
    // l'hote decide de la fin : il reste 1 seul joueur en vie (ou personne)
    if (isHost() && st === "play" && v.go > 0 && t - v.go > 3600 && roster.filter(p => !p.d).length <= 1) endRound();
  }
  function syncGhosts() {
    const ids = new Set();
    for (const p of roster) {
      if (p.id === me.uid) continue; ids.add(p.id);
      let g = ghosts.get(p.id); if (!g) { g = { x: 110, y: p.y == null ? GY : p.y, vy: 0, ty: GY, dead: false, on: true }; ghosts.set(p.id, g) }
      g.ty = p.y == null ? GY : p.y; g.k = p.k | 0; g.c = p.c | 0; g.n = p.n; g.sc = p.sc | 0;
      if (p.d && !g.dead) { g.dead = true; g.on = false; g.vy = -6 }
    }
    for (const id of [...ghosts.keys()]) if (!ids.has(id)) ghosts.delete(id);
  }
  function toRoom() { scr = "room"; if (G && G.mp) G = { d: { dead: false }, bones: 0, banked: 0 }; ghosts.clear(); K.jump = K.duck = false }
  function endRound() {
    const rk = rankOf(room); if (!rk.length) return;
    Promise.resolve(update(roomRef(), { status: "over", win: rk[0].id })).catch(() => { });
  }
  function endToResults() {
    resList = rankOf(room); const w = room.win, i = resList.findIndex(p => p.id === w);
    if (i > 0) resList.unshift(resList.splice(i, 1)[0]);
    scr = "mpend"; K.jump = K.duck = false; sfx(w === me.uid ? "pick" : "hit");
  }
  function heartbeat() {
    if (!roomId || !me) return;
    if (scr === "play" && document.hidden) return;   // onglet cache en pleine partie : on ne donne plus signe de vie
    Promise.resolve(update(roomRef("players/" + me.uid), { hb: SV })).catch(() => { });
  }
  function pushState(force) {
    if (!roomId || !G || !G.mp || (wrBusy && !force)) return; wrBusy = true; const D = G.d;
    Promise.resolve(update(pRef(), { y: Math.round(D.y), k: Math.max(0, MP_POSE.indexOf(dinoSprite())), sc: G.score, d: D.dead ? 1 : 0, hb: SV }))
      .catch(() => { }).then(() => { wrBusy = false });
  }
  function mpNet() {
    if (!roomId) { if (scr === "lobbies" && T % 150 === 0) refreshRooms(); return }
    if (scr === "play") { if (T % 9 === 0) pollRoom(); if (T % 6 === 0) pushState() }
    else if (T % 20 === 0) pollRoom();
  }

  // ----- actions de l'hote / des joueurs -----
  function launch() {
    if (!room || room.status !== "wait" || !isHost()) return warn("SEUL L'HOTE PEUT LANCER");
    if (roster.length < 2) return warn("IL FAUT AU MOINS 2 JOUEURS");
    const up = { status: "play", round: (room.round | 0) + 1, seed: 1 + Math.floor(Math.random() * 2147483000), go: SV, win: "" }, keep = new Set(roster.map(p => p.id));
    for (const id in room.players) {
      if (keep.has(id)) { up["players/" + id + "/d"] = 0; up["players/" + id + "/sc"] = 0; up["players/" + id + "/y"] = GY; up["players/" + id + "/k"] = 0 }
      else up["players/" + id] = null;
    }
    const bo = avgUps(roster.map(p => room.players[p.id]));
    Promise.resolve(update(roomRef(), { ...up, bo })).catch(() => Promise.resolve(update(roomRef(), up)).then(() => warn("BOOSTS REFUSES PAR FIREBASE")).catch(() => warn("ECHEC DU LANCEMENT")));
  }
  function resetRoom() {
    if (!room || !isHost()) return warn("EN ATTENTE DE L'HOTE");
    const up = { status: "wait", win: "" }, keep = new Set(roster.map(p => p.id));
    for (const id in room.players) { if (keep.has(id)) { up["players/" + id + "/d"] = 0; up["players/" + id + "/sc"] = 0 } else up["players/" + id] = null }
    Promise.resolve(update(roomRef(), up)).catch(() => { });
  }
  function pickColor(i) {
    if (!room || room.status !== "wait" || i < 0 || i > 9) return;
    if (roster.some(p => p.id !== me.uid && (p.c | 0) === i)) return warn("COULEUR DEJA PRISE");
    const m = roster.find(p => p.id === me.uid); if (m) m.c = i;
    Promise.resolve(update(pRef(), { c: i })).catch(() => { });
  }
  function mpAct(a) {
    if (scr === "lobbies") {
      if (a === "back" || a === "menu") scr = "title";
      else if (a === "mkroom" || a === "start") createRoom();
      else if (a === "mpminus") lobMax = Math.max(2, lobMax - 1);
      else if (a === "mpplus") lobMax = Math.min(10, lobMax + 1);
      else if (a.startsWith("join:")) joinRoom(a.slice(5));
      else if (a === "full") warn("SALON COMPLET OU PARTIE EN COURS");
    } else if (scr === "room") {
      if (a === "back" || a === "menu") quitMp();
      else if (a === "launch" || a === "start" || a === "jump") launch();
      else if (a.startsWith("col:")) pickColor(+a.slice(4));
    } else if (scr === "mpend") {
      if (a === "back" || a === "menu") quitMp();
      else if (a === "again" || a === "start" || a === "jump") resetRoom();
    }
  }

  // ----- la partie -----
  function mulberry32(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
  function beginRun(v) {
    runRound = v.round; ghosts.clear(); syncGhosts();
    const cd = clamp(Math.round(((v.go || 0) + 3000 - now()) / 16.667), 0, 240);   // tout le monde part au meme moment
    newMpRun(v.seed | 0, cd, v.bo || {}); scr = "play"; newRec = false; mpPlace = 0;
    try { env.played("dino", true) } catch { }
    pushState(true);
  }
  function newMpRun(seed, cd, bo) {
    const hp = 1 + (bo.hp | 0);   // base multi : 1 coeur + les coeurs bonus moyens
    G = {
      mode: "mp", mp: true, adv: false, chaos: false, wifi: 0, t: 0, speed: 7, sm: 1, dist: 0, sf: 0, bonus: 0, score: 0, zone: 1, blink: 0,
      hp, mh: hp, bo, regT: 0, rev: false, inv: 0, jbuf: 0, shield: !!bo.shd, shRegen: 0, banked: 0, bones: 0, kills: 0,
      d: { x: 110, y: GY, vy: 0, on: true, duck: false, jumps: 0, coyote: 0, dash: 0, dashCd: 0, roarCd: 0, fr: 0, ft: 0, pitImm: 0, jumping: false, dead: false },
      fx: { slow: 0, star: 0, x2: 0, mag: 0 }, obs: [], pick: [], coins: [], shots: [], parts: [], pops: [], mets: [], hist: [],
      nextIn: 520, combo: 0, comboT: 0, bestCombo: 0, boss: null, bossN: 0, nextBoss: 0, bossWarn: 0, wx: { t: "", left: 0, a: 0 }, wxCd: 0, metCd: 0,
      paused: false, over: 0, pits: 0, tstart: Date.now(), doneBoss: 0, rng: mulberry32(seed), cd,
    };
    world.gx = 0; world.night = false; world.nt = 0; world.moon = 0; K.jump = K.duck = false;
  }
  function mpType() {
    const sp = G.speed, L = [["cs", 3], ["cl", 3]];
    if (sp >= 8.2) L.push(["pt", 2.2]);
    if (sp >= 11) { L.push(["bo", 1.4]); L.push(["tw", 1.4]) }
    const h = G.hist, a = h[h.length - 1], b = h[h.length - 2];
    const L2 = L.filter(([t]) => !(t === a && t === b)), pool = L2.length ? L2 : L; let tot = 0; for (const p of pool) tot += p[1];
    let r = G.rng() * tot; for (const p of pool) { r -= p[1]; if (r <= 0) return p[0] } return pool[0][0];
  }
  function mpSpawn(type) {
    const x = W + 30, rr = (a, b) => a + G.rng() * (b - a), rI = n => Math.floor(G.rng() * n); let o;
    if (type === "cs" || type === "cl") {
      const lg = type === "cl", maxN = G.speed < 9 ? 1 : G.speed < 12 ? 2 : 3, n = 1 + rI(maxN), uw = lg ? 38 : 24, uh = lg ? 66 : 41;
      o = { t: type, x, w: n * uw + (n - 1) * 3, h: uh, y: GY - uh, n, uw };
    } else if (type === "pt") {
      const lv = [[GY - 39, 3], [GY - 85, 3], [GY - 125, 2.2]]; let r = G.rng() * 8.2, y = lv[0][0];
      for (const p of lv) { r -= p[1]; if (r <= 0) { y = p[0]; break } }
      o = { t: "pt", x, y, w: 45, h: 39, fr: 0, dv: rr(.4, 1.6) };
    } else if (type === "bo") o = { t: "bo", x, y: GY - 42, w: 42, h: 42, rot: 0, v: 1.35 };
    else o = { t: "tw", x, y: GY - 36, w: 36, h: 36, ph: 0, v: 1.12, rot: 0 };
    G.hist.push(type); if (G.hist.length > 4) G.hist.shift();
    G.obs.push(o);
    G.nextIn = o.w + (36.5 * G.speed * .58 + o.w * .2) * rr(1, 1.55);
  }
  function mpDie() {
    const D = G.d; if (D.dead) return;
    D.dead = true; D.duck = false; D.vy = D.on ? -8 : Math.min(D.vy, -2); D.on = false;
    sfx("die"); shake = 14; K.jump = K.duck = false;
    mpPlace = roster.filter(p => p.id !== me.uid && !p.d).length + 1;
    pushState(true);
  }
  function fxStep() {
    if (G.mp) { for (const p of G.pops) { p.y -= .6; p.life-- } G.pops = G.pops.filter(p => p.life > 0) }
    for (const p of G.parts) { p.x += p.vx; p.y += p.vy; p.vy += p.g || 0; p.life-- }
    G.parts = G.parts.filter(p => p.life > 0);
    if (G.parts.length > 260) G.parts.splice(0, G.parts.length - 260);
  }
  function ghostStep(vx) {
    for (const g of ghosts.values()) {
      if (g.dead) { if (!g.on) { g.vy += .85; g.y += g.vy; if (g.y >= GY) { g.y = GY; g.vy = 0; g.on = true } } else g.x -= vx }
      else g.y += ((g.ty == null ? GY : g.ty) - g.y) * .45;
    }
  }
  function stepMp() {
    const D = G.d;
    if (G.cd > 0) { G.cd--; world.gx += 1.2; ghostStep(0); fxStep(); return }
    G.t++;
    G.speed = Math.min(19, G.speed + .0016);
    const vx = G.speed; G.dist += vx; world.gx += vx;
    const prev = G.score; G.sf += vx * .0215 * (1 + .1 * up("sc")); G.score = Math.floor(G.sf);
    if (!D.dead && Math.floor(G.score / 100) > Math.floor(prev / 100)) { G.blink = 60; sfx("point") }
    if (G.blink > 0) G.blink--;
    const night = Math.floor(G.score / 700) % 2 === 1; if (night !== world.night) { world.night = night; if (night) world.moon = (world.moon + 1) % 7 }
    world.nt += ((world.night ? 1 : 0) - world.nt) * .03;
    if (G.jbuf > 0) G.jbuf--;
    if (G.inv > 0) G.inv--; if (D.dashCd > 0) D.dashCd--; if (D.roarCd > 0) D.roarCd--;
    if (G.shRegen > 0 && --G.shRegen === 0) { G.shield = true; pop(D.x, D.y - 90, "BOUCLIER PRET", "#4285f4") }
    if (up("reg") && G.hp < G.mh && !D.dead) { if (++G.regT >= [0, 2400, 1800, 1200][up("reg")]) { G.regT = 0; G.hp++; sfx("pick") } } else G.regT = 0;
    // --- dino ---
    if (!D.dead) {
      D.duck = K.duck && D.on && D.dash <= 0;
      if (D.on) D.coyote = 6; else if (D.coyote > 0) D.coyote--;
      if (G.jbuf > 0 && (D.on || D.coyote > 0)) { jump(); G.jbuf = 0 }
      if (D.dash > 0) { D.dash--; D.vy *= .8; if (D.dash === 0) D.vy = Math.max(D.vy, 0) }
      else {
        D.vy += (D.duck ? 0 : (!D.on && K.duck ? 2.6 : 1)) * .85;
        if (D.jumping && !K.jump && D.vy < -5.5) D.vy = -5.5;
      }
      D.y += D.vy;
      if (D.y >= GY) { if (!D.on && D.vy > 4) { sfx("land"); puff(D.x + 25, GY, 4) } D.y = GY; D.vy = 0; D.on = true; D.jumping = false; D.jumps = 0 } else D.on = false;
      D.ft += 1; if (D.ft >= 6) { D.ft = 0; D.fr ^= 1 }
      if (D.on && G.t % 7 === 0) G.parts.push({ x: D.x + 6, y: GY - 2, vx: -vx * .4, vy: rnd(-.8, -.1), life: 14, max: 14, c: "#bdbdbd", s: 3 });
    } else if (!D.on) { D.vy += .85; D.y += D.vy; if (D.y >= GY) { D.y = GY; D.vy = 0; D.on = true; puff(D.x + 30, GY, 6) } }
    else D.x -= vx;   // le dino mort reste colle au sol, qui defile
    // --- obstacles (memes pour tout le monde) ---
    G.nextIn -= vx; if (G.nextIn <= 0) mpSpawn(mpType());
    const boxes = dBoxes();
    for (const o of G.obs) {
      if (o.t === "pt") { o.x -= vx + o.dv; o.ft = (o.ft || 0) + 1; if (o.ft >= 9) { o.ft = 0; o.fr ^= 1 } }
      else if (o.t === "bo") { o.x -= vx * o.v; o.rot -= vx * o.v / 21 }
      else if (o.t === "tw") { o.x -= vx * o.v; o.ph += .09; o.y = GY - 36 - Math.abs(Math.sin(o.ph)) * 80; o.rot -= vx * o.v / 18 }
      else o.x -= vx;
      if (!D.dead && !o.hit && !o.dead && boxes.some(b => hit(b, oBox(o))) && D.dash <= 0) { o.hit = true; hurt(1, o.t) }
    }
    // --- souffle (ne detruit que chez toi) ---
    for (const s of G.shots) { s.x += s.vx; s.life--; for (const o of G.obs) if (!o.dead && o.t !== "bo" && hit(s, o)) { o.dead = true; sfx("smash"); boom(o.x + o.w / 2, o.y + o.h / 2, 10) } }
    G.shots = G.shots.filter(s => s.life > 0);
    G.obs = G.obs.filter(o => !o.dead && o.x + o.w > -120);
    ghostStep(vx); fxStep();
  }

  // ----- dessin multijoueur -----
  function drawGhosts() {
    for (const g of ghosts.values()) {
      if (g.x < -90) continue;
      const k = g.dead ? 5 : g.k, f = (T >> 3) & 1;
      const name = k === 5 ? "dino_dead" : k === 3 || k === 4 ? (f ? "duck_b" : "duck_a") : k === 1 || k === 2 ? (f ? "dino_run1" : "dino_run2") : "dino_idle";
      ds(name, g.x, g.y - (name.startsWith("duck") ? DKH : DH), { a: g.dead ? .35 : .55, col: colOf(g.c) });
    }
  }
  function drawTag() {
    const D = G.d; if (D.dead || G.t > 150) return;
    const x = D.x + 33, y = D.y - DH, col = myCol();
    txt("TOI", x, y - 26, 2, col, "c"); ctx.fillStyle = col; ctx.fillRect(x - 5, y - 8, 10, 4);
  }
  function drawMpHud() {
    const mc = mainCol(), D = G.d, sub = md() === "n" ? "#6d6d6d" : "#9a9a9a", rows = liveRows(), alive = rows.filter(p => p.alive).length;
    if (!(G.blink > 0 && (G.blink >> 3) % 2 === 1)) txt(num(G.score), W - 14, 14, 3, mc, "r");
    rows.forEach((p, i) => {
      const y = 14 + i * 18; ctx.save(); ctx.globalAlpha = p.alive ? 1 : .45;
      ctx.fillStyle = colOf(p.c); ctx.fillRect(14, y, 12, 12);
      txt((i + 1) + " " + String(p.n).slice(0, 7), 32, y - 1, 2, p.id === me.uid ? mc : sub);
      txt(p.alive ? num(p.sc, 5) : "X", 226, y - 1, 2, p.id === me.uid ? mc : sub, "r"); ctx.restore();
    });
    txt(alive + " EN VIE", W / 2, 14, 3, mc, "c");
    drawHearts(22 + rows.length * 18);   // sous le classement
    if (!D.dead && (canRoar() || up("dash"))) drawSkills();
    if (G.cd > 0) { const l = UPS.filter(u => up(u.k)).map(u => u.n + " " + up(u.k)); txt("BOOSTS MOYENS" + (l.length ? "" : " : AUCUN"), W / 2, 295, 2, mc, "c"); l.forEach((b, i) => txt(b.toUpperCase(), W / 2 + (i % 2 ? 150 : -150), 320 + 20 * (i >> 1), 2, mc, "c")) }
    if (G.cd > 0) { txt(String(Math.ceil(G.cd / 60)), W / 2, 140, 14, mc, "c"); txt("PREPARE-TOI !", W / 2, 262, 3, sub, "c") }
    else if (G.t < 45 && (G.t >> 2) % 2 === 0) txt("GO !", W / 2, 150, 10, "#34a853", "c");
    if (D.dead) {
      txt("ELIMINE !", W / 2, 70, 6, "#e8453c", "c");
      txt("TU ES " + mpPlace + (mpPlace === 1 ? "ER" : "E"), W / 2, 130, 3, mc, "c");
      txt("REGARDE LA SUITE...  [ECHAP] QUITTER", W / 2, 162, 2, sub, "c");
      button(W - 190, H - 66, 170, 46, "QUITTER", "quitmp");
    } else if (TOUCH) { ctx.save(); ctx.globalAlpha = .5; ctx.fillStyle = md() === "n" ? "#35363a" : "#ececec"; ctx.fillRect(20, H - 100, 230, 80); ctx.restore(); txt("BAISSER", 135, H - 70, 3, mc, "c") }
  }
  function lbBtn(x, y, w, h, act, t, b) { const y0 = Math.max(y, t), y1 = Math.min(y + h, b); if (y1 > y0) buttons.push({ x, y: y0, w, h: y1 - y0, act }) }
  function drawLobbies() {
    drawWorld(false); const mc = mainCol(), sub = "#9a9a9a", night = md() === "n";
    txt("DEFI ENTRE POTES", W / 2, 16, 5, mc, "c");
    txt("2 A 10 JOUEURS - LE DERNIER EN VIE GAGNE", W / 2, 62, 2, sub, "c");
    txt("SALONS OUVERTS", 24, 90, 2, mc);
    ctx.save(); ctx.beginPath(); ctx.rect(0, LB_T, W, LB_B - LB_T); ctx.clip();
    if (!lobRows.length) {
      txt(lobSeen ? "AUCUN SALON POUR LE MOMENT" : "RECHERCHE DES SALONS...", W / 2, LB_T + 90, 3, mc, "c");
      if (lobSeen) txt("CREE LE TIEN AVEC LE BOUTON EN BAS !", W / 2, LB_T + 128, 2, sub, "c");
    }
    lobRows.forEach((r, i) => {
      const y = LB_T + 4 + i * LB_H - shopScroll; if (y > LB_B || y + 46 < LB_T) return;
      const open = r.st === "wait" && r.n < r.max;
      lbBtn(24, y, W - 48, 46, open ? "join:" + r.id : "full", LB_T, LB_B);
      ctx.fillStyle = night ? "#35363a" : "#ececec"; ctx.fillRect(24, y, W - 48, 46);
      ctx.fillStyle = open ? "#34a853" : "#bdbdbd"; ctx.fillRect(24, y, 4, 46);
      txt(r.name, 40, y + 8, 2, mc); txt("HOTE : " + r.host, 40, y + 28, 2, sub);
      txt(r.n + "/" + r.max, 590, y + 14, 3, open ? "#34a853" : sub, "r");
      txt(r.st !== "wait" ? "EN COURS" : r.n >= r.max ? "COMPLET" : "REJOINDRE", W - 40, y + 17, 2, open ? "#34a853" : sub, "r");
    });
    ctx.restore();
    const ch = lobRows.length * LB_H + 8, vh = LB_B - LB_T;
    if (ch > vh) { const th = Math.max(30, vh * vh / ch), ty = LB_T + (vh - th) * (shopScroll / (ch - vh)); ctx.fillStyle = "#bdbdbd"; ctx.fillRect(W - 12, ty, 5, th) }
    if (shopMsgT > 0) txt(shopMsg, W / 2, 402, 2, shopMsgCol, "c");
    txt("JOUEURS MAX", 300, 440, 2, sub, "c");
    button(24, 462, 170, 56, "RETOUR", "back", "[ECHAP]");
    button(214, 462, 56, 56, "-", "mpminus"); txt(String(lobMax), 300, 476, 4, mc, "c"); button(330, 462, 56, 56, "+", "mpplus");
    button(410, 462, 366, 56, "CREER UN SALON", "mkroom", "[ENTREE]");
  }
  function drawRoom() {
    drawWorld(false); const mc = mainCol(), sub = "#9a9a9a", night = md() === "n";
    if (!room) { txt("CONNEXION AU SALON...", W / 2, 200, 3, mc, "c"); button(24, 462, 200, 56, "QUITTER", "back", "[ECHAP]"); return }
    const max = (room.max | 0) || 10, host = isHost();
    txt(room.name || "SALON", W / 2, 16, 4, mc, "c");
    txt(roster.length + " / " + max + " JOUEURS", W / 2, 58, 3, sub, "c");
    for (let i = 0; i < max; i++) {
      const x = 15 + (i % 5) * 154, y = 92 + ((i / 5) | 0) * 108, p = roster[i];
      ctx.fillStyle = night ? "#35363a" : "#ececec"; ctx.fillRect(x, y, 148, 100);
      if (p) {
        const col = colOf(p.c); ctx.fillStyle = col; ctx.fillRect(x, y, 148, 5);
        ds("dino_idle", x + 74 - 23, y + 22, { sc: .7, col });
        txt(p.n, x + 74, y + 82, 2, mc, "c");
        if (i === 0) txt("HOTE", x + 8, y + 8, 2, "#d99a1e");
        if (p.id === me.uid) txt("TOI", x + 140, y + 8, 2, col, "r");
      } else { ctx.save(); ctx.globalAlpha = .5; txt("LIBRE", x + 74, y + 42, 2, sub, "c"); ctx.restore() }
    }
    txt("TA COULEUR", W / 2, 308, 2, sub, "c");
    const mine = roster.find(p => p.id === me.uid);
    for (let i = 0; i < 10; i++) {
      const cx = W / 2 - 4.5 * 66 + i * 66, cy = 352, taken = roster.some(p => p.id !== me.uid && (p.c | 0) === i);
      buttons.push({ x: cx - 24, y: cy - 24, w: 48, h: 48, act: "col:" + i });
      ctx.save(); ctx.globalAlpha = taken ? .25 : 1; ctx.fillStyle = colOf(i); ctx.beginPath(); ctx.arc(cx, cy, 18, 0, 6.3); ctx.fill(); ctx.restore();
      if (mine && (mine.c | 0) === i) { ctx.strokeStyle = mc; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx, cy, 24, 0, 6.3); ctx.stroke() }
    }
    if (shopMsgT > 0) txt(shopMsg, W / 2, 396, 2, shopMsgCol, "c");
    button(24, 462, 200, 56, "QUITTER", "back", "[ECHAP]");
    if (host) button(250, 462, 526, 56, "LANCER LA PARTIE", "launch", roster.length < 2 ? "IL FAUT AU MOINS 2 JOUEURS" : "[ENTREE]");
    else txt("EN ATTENTE DE L'HOTE...", 513, 482, 3, sub, "c");
  }
  function drawMpEnd() {
    drawWorld(false); const mc = mainCol(), sub = "#9a9a9a", win = room && room.win, won = win === me.uid;
    const w = resList.find(p => p.id === win) || resList[0];
    txt(won ? "VICTOIRE !" : "FIN DE PARTIE", W / 2, 18, 6, won ? "#34a853" : "#e8453c", "c");
    if (w) txt(won ? "TU ES LE DERNIER EN VIE !" : w.n + " EST LE DERNIER EN VIE", W / 2, 80, 2, colOf(w.c), "c");
    resList.forEach((p, i) => {
      const y = 112 + i * 29, col = colOf(p.c);
      if (p.id === win) { ctx.save(); ctx.globalAlpha = .18; ctx.fillStyle = col; ctx.fillRect(150, y - 3, 500, 27); ctx.restore() }
      ds("dino_idle", 160, y - 1, { sc: .3, col });
      txt((i + 1) + ".", 192, y + 4, 2, mc); txt(p.n, 232, y + 4, 2, p.id === me.uid ? col : mc);
      if (p.id === win) txt("GAGNANT", 390, y + 4, 2, "#d99a1e");
      txt(num(p.sc, 5) + " PTS", 640, y + 4, 2, sub, "r");
    });
    if (shopMsgT > 0) txt(shopMsg, W / 2, 410, 2, shopMsgCol, "c");
    button(24, 462, 200, 56, "QUITTER", "back", "[ECHAP]");
    if (isHost()) button(250, 462, 526, 56, "REJOUER", "again", "[ESPACE]");
    else txt("L'HOTE RELANCE LA PARTIE...", 513, 482, 2, sub, "c");
  }

  function render() {
    buttons = [];
    ctx.save(); ctx.imageSmoothingEnabled = false;
    if (shake > 0 && scr !== "shop") ctx.translate(rnd(-shake, shake) * .5, rnd(-shake, shake) * .5);
    if (scr === "title") drawTitle();
    else if (scr === "shop") drawShop();
    else if (scr === "dead") drawDead();
    else if (scr === "lobbies") drawLobbies();
    else if (scr === "room") drawRoom();
    else if (scr === "mpend") drawMpEnd();
    else {
      drawRun(); if (G.mp) drawMpHud(); else drawHud();
      if (G.paused) { ctx.save(); ctx.globalAlpha = .6; ctx.fillStyle = bgCol(); ctx.fillRect(0, 0, W, H); ctx.restore(); txt("PAUSE", W / 2, 190, 8, mainCol(), "c"); txt(TOUCH ? "TOUCHE POUR REPRENDRE" : "P POUR REPRENDRE", W / 2, 270, 3, mainCol(), "c"); buttons = [{ x: 0, y: 0, w: W, h: H, act: "pause" }] }
    }
    ctx.restore();
    if (flashT > 0) { ctx.save(); ctx.globalAlpha = flashT / 20; ctx.fillStyle = "#e8453c"; ctx.fillRect(0, 0, W, H); ctx.restore() }
    if (scr === "play" && G.adv && G.hp === 1 && !G.d.dead) { ctx.save(); ctx.globalAlpha = .08 + .06 * Math.sin(T * .2); ctx.strokeStyle = "#e8453c"; ctx.lineWidth = 26; ctx.strokeRect(0, 0, W, H); ctx.restore() }
  }

  // ----- boucle -----
  function tick() {
    T++; if (shake > 0) shake -= .8; if (flashT > 0) flashT--; if (shopMsgT > 0) shopMsgT--;
    for (const c of world.clouds) { c.x -= c.v + (scr === "play" ? G.speed * .05 : 0); if (c.x < -60) { c.x = W + rnd(0, 200); c.y = rnd(50, 200) } }
    world.moonX -= .05; if (world.moonX < -60) world.moonX = W + 40;
    if (scr === "play") { if (G.mp) stepMp(); else if (!G.paused) stepRun() } else if (scr === "dead") stepDead(); else stepIdle();
    mpNet();
  }
  function frame(t) {
    if (!alive) return; raf = requestAnimationFrame(frame);
    const dt = Math.min(.1, (t - last) / 1000); last = t; acc += dt; let n = 0;
    while (acc >= DT && n < 5) { tick(); acc -= DT; n++ } if (n === 5) acc = 0;
    render();
  }

  // ----- actions / entrées -----
  function start() { if (!ready) return; newRun(); scr = "play"; newRec = false }
  const warn = m => { shopMsg = m; shopMsgCol = "#e8453c"; shopMsgT = 80; sfx("no") };
  function buy(i) {
    const u = UPS[i]; if (!u || (u.v | 0) > shopV()) return; const lv = up(u.k);
    if (lv >= u.max) return warn("DEJA AU MAXIMUM");
    const c = upCost(u, lv); if (data.bones < c) return warn("PAS ASSEZ D'OS");
    data.bones -= c; data.up[u.k] = lv + 1; sfx("buy"); shopMsg = ""; save();
  }
  function buyShop() {
    const sv = shopV(); if (sv >= SHOP_MAX) return warn("BOUTIQUE AU MAXIMUM");
    const c = sv + 1; if (up("wifi") < c) return warn("IL TE FAUT " + c + " BARRE" + (c > 1 ? "S" : "") + " WIFI");
    data.up.wifi = up("wifi") - c; data.up.shopv = sv + 1; sfx("buy"); shopMsg = "BOUTIQUE V" + (sv + 2) + ".00 !"; shopMsgCol = "#34a853"; shopMsgT = 120; save();
  }
  function act(a, down) {
    if (scr === "play") {
      if (G.mp) { if (down && a === "quitmp" && G.d.dead) quitMp(); if (a === "pause" || a === "quitmp") return }
      if (G.paused) { if (down && (a === "pause" || a === "jump")) G.paused = false; return }
      if (a === "jump") { K.jump = down; if (down) doJump() } else if (a === "duck") K.duck = down;
      else if (down && a === "roar") doRoar(); else if (down && a === "dash") doDash(); else if (down && a === "pause") { G.paused = true; K.jump = K.duck = false }
      return;
    }
    if (!down) return;
    if (scr === "lobbies" || scr === "room" || scr === "mpend") return mpAct(a);
    if (scr === "title") {
      if (a === "jump" || a === "start") start(); else if (a === "mp") openLobbies(); else if (a === "shop") { scr = "shop"; shopScroll = 0 }
    } else if (scr === "shop") {
      if (a === "back" || a === "menu") { scr = G && G.d && G.d.dead ? "dead" : "title" } else if (a === "shopv") buyShop(); else if (a.startsWith("buy")) buy(+a.slice(3));
    } else if (scr === "dead") {
      if (lockT > 0) return;
      if (a === "jump" || a === "again" || a === "start") start(); else if (a === "shop") { scr = "shop"; shopScroll = 0 } else if (a === "menu" || a === "back") scr = "title";
    }
  }
  const KEYS = { " ": "jump", arrowup: "jump", w: "jump", z: "jump", enter: "start", arrowdown: "duck", s: "duck", x: "roar", e: "roar", c: "dash", shift: "dash", p: "pause", escape: "back", m: "menu", d: "mp", b: "shop" };
  function onKey(e, down) {
    if (/^(INPUT|TEXTAREA)$/.test((e.target && e.target.tagName) || "")) return;
    const k = String(e.key).toLowerCase();
    let a = KEYS[k];
    if (scr === "shop") {
      if (/^[1-9]$/.test(k)) { if (down) { e.preventDefault(); const vi = visUps()[+k - 1]; if (vi != null) act("buy" + vi, true) } return }
      if (k === "v") { if (down) act("shopv", true); return }
      if (k === "arrowdown" || k === "arrowup") { e.preventDefault(); if (down) shopScroll = clampScroll(shopScroll + (k === "arrowdown" ? 56 : -56)); return }
    }
    if (scr === "lobbies" && (k === "arrowdown" || k === "arrowup")) { e.preventDefault(); if (down) shopScroll = clampScroll(shopScroll + (k === "arrowdown" ? LB_H : -LB_H)); return }
    if (scr === "play" && G.mp && k === "escape") { if (down && G.d.dead) quitMp(); return }
    if (!a) return;
    if (scr === "play") { if (a === "menu" || a === "shop" || a === "mp") return; if (a === "back") a = "pause"; if (a === "start") a = "jump" }
    if (e.repeat) { if (k === " " || k.startsWith("arrow")) e.preventDefault(); return }
    if (k === " " || k.startsWith("arrow")) e.preventDefault();
    act(a, down);
  }
  const kd = e => onKey(e, true), ku = e => onKey(e, false);
  function toCv(e) { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height } }
  function pdown(e) {
    const p = toCv(e); e.preventDefault(); try { cv.setPointerCapture(e.pointerId) } catch { }
    const b = buttons.find(b => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
    const sa = scrollArea(); if (sa && p.y >= sa[0] && p.y <= sa[1]) { shopDrag = { id: e.pointerId, y0: p.y, s0: shopScroll, moved: false, b }; ptr.set(e.pointerId, null); return }
    if (b) { act(b.act, true); ptr.set(e.pointerId, null); return }
    if (scr !== "play") { if (scr === "title" || scr === "dead") act("start", true); ptr.set(e.pointerId, null); return }
    let role = "jump";
    const adv = G.adv || G.mp, d1 = Math.hypot(p.x - (W - 80), p.y - (H - 68)), d2 = Math.hypot(p.x - (W - 190), p.y - (H - 68));
    if (canRoar() && d1 < 52) role = "roar"; else if ((G.adv || (adv && up("dash"))) && d2 < 52) role = "dash"; else if (p.x < 270 && p.y > H - 110) role = "duck";
    ptr.set(e.pointerId, role); act(role, true);
  }
  function pmove(e) { if (!shopDrag || shopDrag.id !== e.pointerId) return; const dy = toCv(e).y - shopDrag.y0; if (Math.abs(dy) > 8) shopDrag.moved = true; if (shopDrag.moved) shopScroll = clampScroll(shopDrag.s0 - dy) }
  function wheel(e) { if (!scrollArea()) return; e.preventDefault(); shopScroll = clampScroll(shopScroll + e.deltaY) }
  function pup(e) {
    if (shopDrag && shopDrag.id === e.pointerId) { const d = shopDrag; shopDrag = null; ptr.delete(e.pointerId); if (!d.moved && d.b && e.type !== "pointercancel") act(d.b.act, true); return }
    const r = ptr.get(e.pointerId); ptr.delete(e.pointerId); if (r && scr === "play") act(r, false) }
  const vis = () => { if (document.hidden && scr === "play" && G && !G.mp && !G.paused) G.paused = true };
  const blur = () => { if (scr === "play" && G && !G.mp && !G.paused) G.paused = true };

  // ----- cycle de vie -----
  function startGame() {
    cv.width = W; cv.height = H; cv.style.imageRendering = "pixelated";
    try { $("ov").textContent = "" } catch { }
    try { $("ghelp").textContent = "Dino game · ESPACE / HAUT : sauter (maintenu = plus haut) · BAS : se baisser, ou plonger en l'air · X : souffle (détruit les obstacles, blesse le Ptéro Roi) · C : roulade invincible · P : pause · Les os (💰) achètent des améliorations dans la boutique · Les barres wifi (ultra rares) font évoluer la boutique (v1.00, v2.00...) · Frôle les obstacles pour faire monter ton combo · Défi entre potes : crée ou rejoins un salon (2 à 10 joueurs, chacun sa couleur), mêmes obstacles pour tous, le dernier en vie gagne" } catch { }
    addEventListener("keydown", kd); addEventListener("keyup", ku); addEventListener("blur", blur); document.addEventListener("visibilitychange", vis);
    cv.addEventListener("pointerdown", pdown); cv.addEventListener("pointermove", pmove); cv.addEventListener("wheel", wheel, { passive: false }); cv.addEventListener("pointerup", pup); cv.addEventListener("pointercancel", pup);
    cv.style.touchAction = "none";
    hbTimer = setInterval(heartbeat, 2000);
    load().then(() => {   // après une mise à jour : la course en cours revient, en pause
      const k = env.kept && env.kept(); if (k) { G = k.G; Object.assign(world, k.world); scr = "play"; G.paused = true; }
      if (env.keep) env.keep(() => (scr === "play" && !G.mp ? { G, world } : null));
    }); setTimeout(() => { ready = true }, 3000); last = performance.now(); raf = requestAnimationFrame(frame);
    G = { d: { dead: false }, bones: 0, banked: 0 };
    return function stop() {
      alive = false; cancelAnimationFrame(raf); clearInterval(hbTimer); leaveRoom();
      removeEventListener("keydown", kd); removeEventListener("keyup", ku); removeEventListener("blur", blur); document.removeEventListener("visibilitychange", vis);
      cv.removeEventListener("pointerdown", pdown); cv.removeEventListener("pointermove", pmove); cv.removeEventListener("wheel", wheel); cv.removeEventListener("pointerup", pup); cv.removeEventListener("pointercancel", pup);
      cv.style.imageRendering = ""; cv.style.touchAction = "";
    // Course quittée avant la mort : le record et la distance comptent quand même
    if (scr === "play" && G && G.d && !G.d.dead) { data.dist += G.dist || 0; if (G.score > data.best) data.best = G.score; }
      save();
    };
  }
  return { start: startGame, save, debug: () => ({ mp: { openLobbies, createRoom, joinRoom, launch, resetRoom, quitMp, pickColor, state: () => ({ scr, roomId, room, roster, ghosts, lobRows, G }) }, G, data, scr, world, act, step: stepRun, K, setScr: s => { scr = s }, newRun, UPS, buy, update: tick, render, hurt }) };
}
