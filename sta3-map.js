/* MoDa : STA III, la carte Côte Solara (16 × 11,3 km).
   Repère du jeu : x vers l’est, z vers le sud, origine au parking de l’aérodrome. y = altitude − 4 m (la plaine est à 0). */
const W = 16000, D = 11333, NX = 401, NY = 285, SX = 8050, SZ = 3290;
const CX = W / (NX - 1), CZ = D / (NY - 1);
export const SEA = -4;                         // niveau de la mer
const SWIM = -5.2;                             // hauteur des pieds quand on nage
export const BOUNDS = { x0: -SX + 10, x1: W - SX - 10, z0: -SZ + 10, z1: D - SZ - 10 };

export async function loadSolara(THREE, scene, get) {
  const url = f => new URL(f, import.meta.url).href;
  const need = async f => { const r = await fetch(url(f)); if (!r.ok) throw new Error(f); return r; };
  const image = f => new Promise((ok, ko) => new THREE.TextureLoader().load(url(f), ok, undefined, () => ko(new Error(f))));
  const [bin, data, sol] = await Promise.all([need("./sta3-relief.bin").then(r => r.arrayBuffer()), need("./sta3-solara.json").then(r => r.json()), image("./sta3-solara-sol.jpg")]);
  const raw = new Int16Array(bin, 0, NX * NY), cls = new Uint8Array(bin, NX * NY * 2, NX * NY);

  // ---------- relief : mêmes triangles que le maillage affiché ----------
  const hAt = (i, j) => raw[j * NX + i] / 10;
  const H = (x, z) => {
    const u = Math.max(0, Math.min(NX - 1.001, (x + SX) / CX)), v = Math.max(0, Math.min(NY - 1.001, (z + SZ) / CZ)), i = u | 0, j = v | 0, a = u - i, b = v - j;
    return a + b <= 1 ? hAt(i, j) + (hAt(i + 1, j) - hAt(i, j)) * a + (hAt(i, j + 1) - hAt(i, j)) * b
      : hAt(i + 1, j + 1) + (hAt(i, j + 1) - hAt(i + 1, j + 1)) * (1 - a) + (hAt(i + 1, j) - hAt(i + 1, j + 1)) * (1 - b);
  };
  const zone = (x, z) => { const i = Math.round((x + SX) / CX), j = Math.round((z + SZ) / CZ); return i < 0 || j < 0 || i >= NX || j >= NY ? 0 : cls[j * NX + i]; };

  // ---------- terrassement : chaque route a son assise, plate en travers, avec une pente adoucie ----------
  const rails = [];
  {
    const PENTE = 0.10, PORTEE = 130;
    for (let passe = 0; passe < 3; passe++) { // chaque passe repart du relief déjà adouci
    const acc = new Map();
    for (const r of data.routes) {
      if (r.type === "pont") continue;
      const pts = [];
      for (let k = 0; k < r.points.length - 1; k++) {
        const [ax, az] = r.points[k], [bx, bz] = r.points[k + 1], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 10));
        for (let i = 0; i < n + (k === r.points.length - 2 ? 1 : 0); i++) pts.push([ax + (bx - ax) * i / n - SX, az + (bz - az) * i / n - SZ]);
      }
      const nat = pts.map(([x, z]) => H(x, z)), last = pts.length - 1;
      const h = nat.map((v, k) => { const m = Math.min(12, k, last - k); let t = 0; for (let i = k - m; i <= k + m; i++) t += nat[i]; return t / (2 * m + 1); });
      const limit = (from, to) => Math.max(to - PENTE * 10, Math.min(to + PENTE * 10, from));
      const f = h.slice(), g = h.slice();
      for (let k = 1; k <= last; k++) f[k] = limit(f[k], f[k - 1]);
      for (let k = last - 1; k >= 0; k--) g[k] = limit(g[k], g[k + 1]);
      const prof = f.map((v, k) => (v + g[k]) / 2), best = new Map();
      pts.forEach(([x, z], k) => {
        for (let j = Math.max(0, Math.ceil((z + SZ - PORTEE) / CZ)); j <= Math.min(NY - 1, (z + SZ + PORTEE) / CZ); j++)
          for (let i = Math.max(0, Math.ceil((x + SX - PORTEE) / CX)); i <= Math.min(NX - 1, (x + SX + PORTEE) / CX); i++) {
            const d = Math.hypot(i * CX - SX - x, j * CZ - SZ - z), n = j * NX + i, o = best.get(n);
            if (d < PORTEE && (!o || d < o[0])) best.set(n, [d, prof[k]]);
          }
      });
      for (const [n, [d, y]] of best) {
        const a = acc.get(n) || [0, 0, 0], p = 1 / (d * d * d * d + 1e4), t = Math.max(0, Math.min(1, (PORTEE - d) / (PORTEE - 62)));
        acc.set(n, [a[0] + y * p, a[1] + p, Math.max(a[2], t * t * (3 - 2 * t))]);
      }
      // glissières du côté du vide (relevé sur le relief d'origine)
      for (let k = 1; passe === 0 && k <= last; k++) {
        const [ax, az] = pts[k - 1], [bx, bz] = pts[k], l = Math.hypot(bx - ax, bz - az) || 1, ox = -(bz - az) / l, oz = (bx - ax) / l;
        for (const c of [-1, 1]) if (nat[k] - H(bx + c * ox * 45, bz + c * oz * 45) > 7) {
          const e = c * (r.largeur_m / 2 + 0.8); rails.push([ax + ox * e, az + oz * e, bx + ox * e, bz + oz * e]);
        }
      }
    }
    for (const [n, [s, p, t]] of acc) if (raw[n] > 0) raw[n] = Math.max(1, Math.round(raw[n] + (s / p * 10 - raw[n]) * t)); // le littoral ne bouge pas
    }
  }

  const lam = (color, extra) => new THREE.MeshLambertMaterial({ color, ...extra });
  const paint = draw => { const c = document.createElement("canvas"); c.width = c.height = 256; draw(c.getContext("2d")); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };

  // ---------- sol, par dalles de 40 × 40 cases ----------
  sol.anisotropy = 4;
  const grain = paint(g => { g.fillStyle = "#e6e6e6"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 3000; i++) { const v = 190 + Math.random() * 65 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 4, 2 + Math.random() * 4); } });
  const ground = lam(0xffffff, { map: sol });
  ground.onBeforeCompile = s => { // grain fin par-dessus la photo aérienne, sinon le sol est flou de près
    s.uniforms.grain = { value: grain };
    s.fragmentShader = "uniform sampler2D grain;\n" + s.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\n diffuseColor.rgb *= texture2D(grain, vUv * vec2(1600.0, 1133.0)).rgb * 1.04;");
  };
  const STEP = 40;
  for (let j0 = 0; j0 < NY - 1; j0 += STEP) for (let i0 = 0; i0 < NX - 1; i0 += STEP) {
    const nx = Math.min(STEP, NX - 1 - i0), nz = Math.min(STEP, NY - 1 - j0), pos = [], uv = [], idx = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { pos.push((i0 + i) * CX - SX, hAt(i0 + i, j0 + j), (j0 + j) * CZ - SZ); uv.push((i0 + i) / (NX - 1), 1 - (j0 + j) / (NY - 1)); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1; idx.push(a, c, b, b, c, c + 1); }
    const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, ground); m.receiveShadow = true; m.matrixAutoUpdate = false; scene.add(m);
  }
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(60000, 60000), lam(0x1d5f86, { transparent: true, opacity: 0.86 }));
  sea.rotation.x = -Math.PI / 2; sea.position.set(W / 2 - SX, SEA, D / 2 - SZ); scene.add(sea);

  // ---------- routes, ponts et piste : des rubans posés sur le relief ----------
  const flatMat = (color, k) => lam(color, { polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -k * 4 });
  // Chaque morceau de route est découpé le long des triangles du relief : il épouse exactement le sol, sans jamais passer dessous.
  const clip = (poly, a, b, c) => { // garde la partie du polygone où a·u + b·v + c >= 0
    const out = [];
    for (let k = 0; k < poly.length; k++) {
      const p = poly[k], q = poly[(k + 1) % poly.length], dp = a * p[0] + b * p[1] + c, dq = a * q[0] + b * q[1] + c;
      if (dp >= 0) out.push(p);
      if ((dp >= 0) !== (dq >= 0)) { const t = dp / (dp - dq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
    }
    return out;
  };
  const drape = (poly, y, pos, uv, at) => { // poly : polygone convexe en (x, z)
    const g = poly.map(([x, z]) => [(x + SX) / CX, (z + SZ) / CZ]), us = g.map(p => p[0]), vs = g.map(p => p[1]);
    for (let j = Math.floor(Math.min(...vs)); j <= Math.floor(Math.max(...vs)); j++) for (let i = Math.floor(Math.min(...us)); i <= Math.floor(Math.max(...us)); i++) {
      const cell = clip(clip(clip(clip(g, 1, 0, -i), -1, 0, i + 1), 0, 1, -j), 0, -1, j + 1);
      for (const s of [-1, 1]) { // les deux triangles de la case
        const part = clip(cell, s, s, -s * (i + j + 1));
        for (let n = 1; n < part.length - 1; n++) for (const [u, v] of [part[0], part[n], part[n + 1]]) { const x = u * CX - SX, z = v * CZ - SZ; pos.push(x, y(x, z), z); if (uv) uv.push(...at(x, z)); }
      }
    }
  };
  const surface = (pos, mat, uv) => {
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); if (uv && uv.length) g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    mat.side = THREE.DoubleSide;
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m); return m;
  };
  const ribbon = (pts, width, y, mat) => {
    const pos = [], uv = [];
    let avant = null, long = 0;
    for (let k = 0; k < pts.length; k++) {
      const [x, z] = pts[k], a = pts[Math.max(0, k - 1)], b = pts[Math.min(pts.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ox = -(b[1] - a[1]) / l * width / 2, oz = (b[0] - a[0]) / l * width / 2;
      const bords = [[x + ox, z + oz], [x - ox, z - oz]];
      if (avant) {
        const [px, pz] = pts[k - 1], dx = x - px, dz = z - pz, l = Math.hypot(dx, dz) || 1, d0 = long;
        // u : en travers de la chaussée, v : le long (un motif tous les 12 m)
        const at = (qx, qz) => [0.5 + ((qx - px) * dz - (qz - pz) * dx) / l / width, (d0 + ((qx - px) * dx + (qz - pz) * dz) / l) / 12];
        drape([avant[0], avant[1], bords[0]], y, pos, uv, at); drape([avant[1], bords[1], bords[0]], y, pos, uv, at); long += l;
      }
      avant = bords;
    }
    return surface(pos, mat, uv);
  };
  const dense = list => { // un point tous les 10 m
    const out = [];
    for (let k = 0; k < list.length - 1; k++) {
      const [ax, az] = [list[k][0] - SX, list[k][1] - SZ], [bx, bz] = [list[k + 1][0] - SX, list[k + 1][1] - SZ], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 10));
      for (let i = 0; i < n; i++) out.push([ax + (bx - ax) * i / n, az + (bz - az) * i / n]);
    }
    const e = list[list.length - 1]; out.push([e[0] - SX, e[1] - SZ]); return out;
  };
  // revêtement peint : grain, traces de roues et marquage
  const chaussee = (fond, rives, k) => {
    const c = document.createElement("canvas"); c.width = 512; c.height = 512; const g = c.getContext("2d");
    g.fillStyle = fond; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 14000; i++) { g.fillStyle = Math.random() < 0.5 ? "rgba(0,0,0,0.18)" : "rgba(255,255,255,0.10)"; g.fillRect(Math.random() * 512, Math.random() * 512, 2, 3); }
    g.fillStyle = "rgba(0,0,0,0.10)"; for (const u of [90, 180, 300, 390]) g.fillRect(u, 0, 34, 512);
    g.fillStyle = "#e9e6da"; g.fillRect(252, 0, 8, 220);
    if (rives) { g.fillRect(20, 0, 8, 512); g.fillRect(484, 0, 8, 512); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (sol.colorSpace) t.colorSpace = sol.colorSpace; else if (sol.encoding) t.encoding = sol.encoding;
    const m = flatMat(0xffffff, k); m.map = t; return m;
  };
  const grande = chaussee("#46484d", true, 4), petite = chaussee("#66645f", false, 3);
  const roads = [], routes = [], ponts = [], bridges = [], asphalt = flatMat(0x424449, 4), track = flatMat(0x62605b, 3), white = flatMat(0xf2f0e6, 6), deck = lam(0xb9bcc0);
  const roadGrid = new Map(), key = (x, z) => `${Math.floor(x / 64)},${Math.floor(z / 64)}`;
  const nearRoad = (x, z, pad) => {
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [px, pz, w] of roadGrid.get(key(x + a * 64, z + b * 64)) || []) if (Math.hypot(px - x, pz - z) < w / 2 + pad) return true;
    return false;
  };
  const register = (pts, w) => { for (const [x, z] of pts) { const k = key(x, z); if (!roadGrid.has(k)) roadGrid.set(k, []); roadGrid.get(k).push([x, z, w]); } };
  const smooth = list => { // courbe qui passe par tous les points de la carte, sans angles cassés
    const out = [list[0]];
    for (let k = 0; k < list.length - 1; k++) {
      const a = list[Math.max(0, k - 1)], b = list[k], c = list[k + 1], d = list[Math.min(list.length - 1, k + 2)];
      for (let i = 1; i <= 6; i++) { const t = i / 6; out.push([0, 1].map(n => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t))); }
    }
    return out;
  };
  const disc = (x, z, radius, y, mat) => {
    const pos = []; drape(Array.from({ length: 16 }, (_, n) => [x + Math.cos(n * Math.PI / 8) * radius, z + Math.sin(n * Math.PI / 8) * radius]), (a, b) => H(a, b) + y, pos); surface(pos, mat);
  };
  const street = flatMat(0x55575c, 2);
  // rues : le tour de chaque îlot de la carte (quadrillage de 133 m, tourné comme la ville)
  const PITCH = 400 / 3, towns = new Map();
  for (const lot of data.batiments) { const k = lot.rotation_deg; if (!towns.has(k)) towns.set(k, []); towns.get(k).push([lot.centre[0] - SX, lot.centre[1] - SZ]); }
  const nodes = [];
  for (const [deg, lots] of towns) {
    const rot = -deg * Math.PI / 180, c = Math.cos(rot), sn = Math.sin(rot);
    const uv = lots.map(([x, z]) => [x * c - z * sn, x * sn + z * c]);
    const phase = n => { let a = 0, b = 0; for (const q of uv) { const t = q[n] / PITCH * Math.PI * 2; a += Math.sin(t); b += Math.cos(t); } return Math.atan2(a, b) / (Math.PI * 2) * PITCH; };
    const u0 = phase(0), v0 = phase(1), edges = new Set();
    for (const [u, v] of uv) { const i = Math.round((u - u0) / PITCH), j = Math.round((v - v0) / PITCH); for (const e of [`h,${i},${j}`, `h,${i},${j + 1}`, `v,${i},${j}`, `v,${i + 1},${j}`]) edges.add(e); }
    const at = (i, j) => { const u = u0 + (i - 0.5) * PITCH, v = v0 + (j - 0.5) * PITCH; return [u * c + v * sn, -u * sn + v * c]; };
    for (const e of edges) {
      const [dir, i, j] = e.split(","), a = at(+i, +j), b = dir === "h" ? at(+i + 1, +j) : at(+i, +j + 1);
      const pts = []; for (let n = 0; n <= 14; n++) pts.push([a[0] + (b[0] - a[0]) * n / 14, a[1] + (b[1] - a[1]) * n / 14]);
      if (pts.some(([x, z]) => H(x, z) < -0.5 || Math.hypot(x, z) < 90)) continue;
      register(pts, 9); roads.push(pts); ribbon(pts, 9, (x, z) => H(x, z) + 0.09, street);
      for (const [x, z] of [a, b]) { disc(x, z, 4.5, 0.09, street); nodes.push([x, z]); }
    }
  }
  const ends = [];
  for (const r of data.routes) {
    const raw = r.points.map(([x, z]) => [x - SX, z - SZ]);
    const pts = dense((r.type === "pont" ? raw : smooth(raw)).map(([x, z]) => [x + SX, z + SZ])), bridge = r.type === "pont", w = r.largeur_m;
    register(pts, w);
    for (const e of [pts[0], pts[pts.length - 1]]) ends.push({ e, w, bridge, r });
    if (bridge) {
      for (let k = 0; k < r.points.length - 1; k++) bridges.push({ ax: r.points[k][0] - SX, az: r.points[k][1] - SZ, bx: r.points[k + 1][0] - SX, bz: r.points[k + 1][1] - SZ, w });
      const y = (x, z) => Math.max(0.12, H(x, z) + 0.2);
      ribbon(pts, w, y, deck);
      ponts.push(pts);
      const pier = new THREE.BoxGeometry(1.6, 9, 1.6);
      pts.forEach(([x, z], k) => { if (k % 5 === 0 && H(x, z) < SEA) { const m = new THREE.Mesh(pier, deck); m.position.set(x, -4.6, z); scene.add(m); } });
    } else {
      roads.push(pts); routes.push({ pts, w });
      ribbon(pts, w, (x, z) => H(x, z) + (r.type === "principale" ? 0.16 : 0.13), r.type === "principale" ? grande : petite);
    }
  }
  if (rails.length) { // une lisse et un poteau par tronçon de 10 m
    const metal = lam(0xc4c8cc), lisse = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.35, 0.12), metal, rails.length), poteau = new THREE.InstancedMesh(new THREE.BoxGeometry(0.15, 0.9, 0.15), metal, rails.length), o = new THREE.Object3D();
    rails.forEach(([ax, az, bx, bz], k) => {
      const ya = H(ax, az), yb = H(bx, bz), l = Math.hypot(bx - ax, yb - ya, bz - az);
      o.position.set((ax + bx) / 2, (ya + yb) / 2 + 0.8, (az + bz) / 2); o.lookAt(bx, yb + 0.8, bz); o.rotateY(Math.PI / 2); o.scale.set(l, 1, 1); o.updateMatrix(); lisse.setMatrixAt(k, o.matrix);
      o.position.set(bx, yb + 0.45, bz); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); o.updateMatrix(); poteau.setMatrixAt(k, o.matrix);
    });
    lisse.frustumCulled = poteau.frustumCulled = false; scene.add(lisse, poteau);
  }
  // chaque bout de route est raccordé : carrefour rond, et rue d'accès après les ponts des îles
  for (const { e: [x, z], w, bridge, r } of ends) {
    if (H(x, z) < -0.5) continue;
    disc(x, z, w / 2, r.type === "principale" ? 0.17 : 0.14, r.type === "principale" ? asphalt : bridge ? street : track);
    const touches = ends.some(o => o.r !== r && Math.hypot(o.e[0] - x, o.e[1] - z) < 20);
    if (!bridge || touches) continue;
    let best = null, d = 900; for (const n of nodes) { const l = Math.hypot(n[0] - x, n[1] - z); if (l < d) { d = l; best = n; } }
    if (!best || d < 8) continue;
    const link = dense([[x + SX, z + SZ], [best[0] + SX, best[1] + SZ]]);
    register(link, 10); roads.push(link); ribbon(link, 10, (a, b) => H(a, b) + 0.13, street); disc(best[0], best[1], 5, 0.13, street);
  }
  const [ra, rb] = data.piste_aerodrome.points.map(([x, z]) => [x - SX, z - SZ]), rw = data.piste_aerodrome.largeur_m;
  ribbon(dense(data.piste_aerodrome.points), rw, (x, z) => Math.max(0, H(x, z)) + 0.14, asphalt);
  { const n = 30; for (let k = 0; k < n; k++) { const p = t => [ra[0] + (rb[0] - ra[0]) * t, ra[1] + (rb[1] - ra[1]) * t]; ribbon([p((k + 0.2) / n), p((k + 0.7) / n)], 1.2, (x, z) => Math.max(0, H(x, z)) + 0.18, white); } }
  const toSegment = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
  const onRunway = (x, z) => toSegment(x, z, ra[0], ra[1], rb[0], rb[1]) < rw / 2 + 4;
  // hauteur sur laquelle on marche (ou roule) : relief, pont, ou surface de l'eau quand on nage
  const floor = (x, z, y = Infinity) => {
    let f = Math.max(H(x, z), SWIM);
    if (y > -1.2) for (const b of bridges) if (toSegment(x, z, b.ax, b.az, b.bx, b.bz) < b.w / 2) return Math.max(f, 0.12);
    return f;
  };

  // ---------- bâtiments : chaque volume de la carte devient un îlot de maisons ----------
  let seed = 4321; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const boxes = [], grid = new Map();
  const add = b => { // b : centre, demi-tailles, rotation, sommet h
    b.c = Math.cos(b.rot || 0); b.s = Math.sin(b.rot || 0); b.r = Math.hypot(b.hw, b.hd); boxes.push(b);
    for (let i = Math.floor((b.x - b.r - 1) / 64); i <= Math.floor((b.x + b.r + 1) / 64); i++) for (let j = Math.floor((b.z - b.r - 1) / 64); j <= Math.floor((b.z + b.r + 1) / 64); j++) {
      const k = `${i},${j}`; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(b);
    }
    return b;
  };
  const none = [];
  const around = (x, z) => grid.get(key(x, z)) || none;
  const local = (b, x, z) => { const dx = x - b.x, dz = z - b.z; return [dx * b.c - dz * b.s, dx * b.s + dz * b.c]; };
  const world = (b, u, v) => [b.x + u * b.c + v * b.s, b.z - u * b.s + v * b.c];
  const inside = (b, x, z, pad = 0) => { const [u, v] = local(b, x, z); return Math.abs(u) < b.hw + pad && Math.abs(v) < b.hd + pad; };

  const places = Object.fromEntries(data.lieux.map(l => [l.nom, [l.etiquette[0] - SX, l.etiquette[1] - SZ]]));
  // centre de la métropole : moyenne des cases rouges
  let mx = 0, mz = 0, mn = 0; for (let k = 0; k < cls.length; k++) if (cls[k] === 4) { mx += (k % NX) * CX - SX; mz += Math.floor(k / NX) * CZ - SZ; mn++; }
  mx /= mn; mz /= mn;
  const PASTEL = [0xf2d7b6, 0xe8a598, 0xbfe0d8, 0xf6e7a8, 0xd9c7e8, 0xffffff], TOWN = [0xd8c7a8, 0xe0b59a, 0xe6e2da, 0xcfd8c0, 0xc9a24b], GLASS = [0x9fc7de, 0xcfd6dd, 0x7fa9c9, 0xe8e2d4, 0xb7b0c9], RUST = [0xb5653c, 0x8d8f93, 0x9a7b62, 0x5f7d8c];
  const pick = l => l[Math.floor(rnd() * l.length)];
  const clear = (x, z, r) => H(x, z) > -0.5 && !nearRoad(x, z, r) && !onRunway(x, z) && toSegment(x, z, ra[0], ra[1], rb[0], rb[1]) > rw / 2 + r + 15 && Math.hypot(x, z) > 90;
  for (const lot of data.batiments) {
    const cx = lot.centre[0] - SX, cz = lot.centre[1] - SZ, [w, d] = lot.taille_m, rot = -lot.rotation_deg * Math.PI / 180, c = Math.cos(rot), s = Math.sin(rot);
    const nx = Math.max(1, Math.round(w / 30)), nz = Math.max(1, Math.round(d / 30)), sw = w / nx, sd = d / nz;
    const metro = zone(cx, cz) === 4, tower = metro && Math.hypot(cx - mx, cz - mz) < 550, port = Math.hypot(cx - places["PORT ROUILLE"][0], cz - places["PORT ROUILLE"][1]) < 900, marsh = Math.hypot(cx - places["MARAIS DU CAÏMAN"][0], cz - places["MARAIS DU CAÏMAN"][1]) < 1300, isle = cx + SX > 12500;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const u = (i + 0.5) * sw - w / 2, v = (j + 0.5) * sd - d / 2, x = cx + u * c + v * s, z = cz - u * s + v * c;
      let bw = sw * (0.55 + rnd() * 0.2), bd = sd * (0.55 + rnd() * 0.2), h, color, roof = "flat";
      if (tower) { h = 30 + rnd() * rnd() * 130; color = pick(GLASS); }
      else if (metro) { h = 9 + rnd() * 18; color = pick([...GLASS, ...PASTEL]); }
      else if (port) { h = 5 + rnd() * 5; color = pick(RUST); }
      else if (marsh) { h = 3.2 + rnd(); color = 0x8a6b47; bw = Math.min(bw, 8); bd = Math.min(bd, 7); roof = "tile"; }
      else { h = 4 + rnd() * 4; color = pick(isle ? PASTEL : TOWN); bw = Math.min(bw, 13); bd = Math.min(bd, 12); roof = "tile"; }
      const r = Math.hypot(bw, bd) / 2;
      if (!clear(x, z, Math.min(bw, bd) / 2 + 1) || [-1, 0, 1].some(p => [-1, 0, 1].some(q => { const du = p * (bw / 2 + 1.6), dv = q * (bd / 2 + 1.6); return nearRoad(x + du * c + dv * s, z - du * s + dv * c, 0.3); })) || around(x, z).some(o => Math.hypot(o.x - x, o.z - z) < (o.r + r) * 0.75)) continue;
      const base = Math.min(H(x, z), H(x - r, z), H(x + r, z), H(x, z - r), H(x, z + r)) - 0.5, top = H(x, z) + h;
      add({ x, z, hw: bw / 2, hd: bd / 2, rot, h: top, h0: top, base, color, roof });
    }
  }
  // docks et grues au sud de Port Rouille
  const [px, pz] = places["PORT ROUILLE"];
  let shore = pz + 200; while (shore < pz + 3000 && H(px, shore) > -1) shore += 10;
  for (let k = -3; k <= 3; k++) {
    let z = shore - 300; while (z < shore + 300 && H(px + k * 70, z) > -1) z += 5;
    add({ x: px + k * 70 + 14, z: z - 30, hw: 6, hd: 3, h: 2.6, h0: 2.6, base: -0.2, color: pick(RUST), roof: "none" }); // conteneur
    if (k % 2) continue;
    for (const [w, h, d, y, dz] of [[2.5, 26, 2.5, 13, -8], [3, 2, 34, 26, 4], [0.4, 9, 0.4, 20.5, 18]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), lam(0xe0a12a)); m.position.set(px + k * 70, y, z + dz); scene.add(m); }
    add({ x: px + k * 70, z: z - 8, hw: 1.3, hd: 1.3, h: 27, h0: 27, base: 0, color: 0xe0a12a, roof: "none" });
    ribbon([[px + k * 70, z - 12], [px + k * 70, z + 45]], 9, () => 0.1, track);
  }

  // façades : 4 × 4 fenêtres ; la nuit, certaines s’allument. Les UV suivent la taille réelle de chaque maison.
  const cells = draw => paint(g => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) draw(g, x * 64, y * 64, (x * 7 + y * 5) % 3); });
  const wallMap = cells((g, x, y) => { g.fillStyle = "#f4f1ea"; g.fillRect(x, y, 64, 64); g.fillStyle = "#c9c4b8"; g.fillRect(x, y + 60, 64, 4); g.fillStyle = "#fff"; g.fillRect(x + 14, y + 12, 36, 42); g.fillStyle = "#3d5873"; g.fillRect(x + 17, y + 15, 30, 36); g.fillStyle = "#8fb3cf"; g.fillRect(x + 17, y + 15, 30, 12); g.fillStyle = "#fff"; g.fillRect(x + 31, y + 15, 2, 36); });
  const litMap = cells((g, x, y, r) => { g.fillStyle = "#000"; g.fillRect(x, y, 64, 64); if (r) return; g.fillStyle = "#ffcf70"; g.fillRect(x + 17, y + 15, 30, 36); });
  const walls = lam(0xffffff, { map: wallMap, emissiveMap: litMap, emissive: 0x000000 });
  walls.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace("#include <uv_vertex>", `#include <uv_vertex>
      vec3 sz = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
      vUv = abs(normal.y) > 0.5 ? vec2(0.01) : uv * vec2(abs(normal.x) > 0.5 ? sz.z : sz.x, sz.y) / 12.0;`);
  };
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const cone = new THREE.BufferGeometry(); { // toit à deux pans, avec pignons
    const A = [-0.5, -0.5, -0.5], B = [0.5, -0.5, -0.5], C = [0.5, -0.5, 0.5], E = [-0.5, -0.5, 0.5], F = [-0.5, 0.5, 0], G = [0.5, 0.5, 0];
    cone.setAttribute("position", new THREE.Float32BufferAttribute([E, C, G, E, G, F, B, A, F, B, F, G, A, E, F, C, B, G].flat(), 3)); cone.computeVertexNormals(); }
  const dummy = new THREE.Object3D(), tint = new THREE.Color();
  const place = (m, i, x, y, z, sx, sy, sz, ry = 0) => { dummy.position.set(x, y, z); dummy.scale.set(sx, sy, sz); dummy.rotation.set(0, ry, 0); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); };
  const instances = (geo, mat, count, into) => { const m = new THREE.InstancedMesh(geo, mat, count); m.frustumCulled = false; into.add(m); return m; };
  const tile = lam(0x9c4a32, { side: THREE.DoubleSide }), slab = lam(0x55585e), chunks = [];
  const pave = flatMat(0xb9b4a9, 1), plinth = lam(0x8a857c), door = lam(0x3b2a20), awning = lam(0xb8433a), metal = lam(0xaeb3b8), brick = lam(0x8d5040);
  const byChunk = new Map();
  for (const b of boxes) { const k = `${Math.floor(b.x / 500)},${Math.floor(b.z / 500)}`; if (!byChunk.has(k)) byChunk.set(k, []); byChunk.get(k).push(b); }
  const draw = (b, hits) => { // hits : nombre d’explosions subies
    const k = hits >= 3 ? 0.2 : 1, height = (b.h0 - b.base) * k;
    b.hits = hits; b.h = b.base + height;
    place(b.mesh, b.i, b.x, b.base + height / 2, b.z, b.hw * 2, height, b.hd * 2, b.rot || 0); b.mesh.instanceMatrix.needsUpdate = true;
    b.mesh.setColorAt(b.i, tint.setHex(b.color).multiplyScalar(hits === 0 ? 1 : hits === 1 ? 0.5 : 0.25)); b.mesh.instanceColor.needsUpdate = true;
    if (!b.top) return;
    const [m, i] = b.top;
    if (hits >= 3 && b.fine) b.fine.slice(2).forEach(f => { if (!f) return; const mat = new THREE.Matrix4(), pos = new THREE.Vector3(); for (let n = 0; n < f.count; n++) { f.getMatrixAt(n, mat); pos.setFromMatrixPosition(mat); if (Math.hypot(pos.x - b.x, pos.z - b.z) < b.r + 1) f.setMatrixAt(n, mat.makeScale(0, 0, 0)); } f.instanceMatrix.needsUpdate = true; });
    if (hits >= 3) place(m, i, b.x, -50, b.z, 0, 0, 0);
    else if (b.roof === "tile") place(m, i, b.x, b.h + 1.1, b.z, b.hw * 2 + 0.6, 2.2, b.hd * 2 + 0.6, b.rot || 0);
    else place(m, i, b.x, b.h + 0.25, b.z, b.hw * 2 + 0.5, 0.5, b.hd * 2 + 0.5, b.rot || 0);
    m.instanceMatrix.needsUpdate = true;
  };
  for (const list of byChunk.values()) {
    const group = new THREE.Group(), mesh = instances(cube, walls, list.length, group);
    const tiles = list.filter(b => b.roof === "tile"), slabs = list.filter(b => b.roof === "flat");
    const tm = tiles.length && instances(cone, tile, tiles.length, group), sm = slabs.length && instances(cube, slab, slabs.length, group);
    tiles.forEach((b, i) => b.top = [tm, i]); slabs.forEach((b, i) => b.top = [sm, i]);
    list.forEach((b, i) => { b.mesh = mesh; b.i = i; draw(b, 0); });
    // détails : visibles seulement de près
    const fine = new THREE.Group(), houses = list.filter(b => b.roof !== "none");
    const deco = (items, mat, fn) => { if (!items.length) return; const m = instances(cube, mat, items.length, fine); items.forEach((b, i) => { const [x, y, z, sx, sy, sz] = fn(b); place(m, i, x, y, z, sx, sy, sz, b.rot); }); return m; };
    const at = (b, u, v) => world(b, u, v), floorY = b => H(b.x, b.z);
    const extra = [
      deco(houses, pave, b => [b.x, floorY(b) + 0.03, b.z, b.hw * 2 + 3.2, 0.1, b.hd * 2 + 3.2]),                       // parvis
      deco(houses, plinth, b => [b.x, (b.base + floorY(b) + 0.7) / 2, b.z, b.hw * 2 + 0.3, floorY(b) + 0.7 - b.base, b.hd * 2 + 0.3]), // soubassement
      deco(houses, door, b => { const [x, z] = at(b, 0, b.hd + 0.06); return [x, floorY(b) + 1.15, z, 1.4, 2.3, 0.16]; }),
      deco(houses, awning, b => { const [x, z] = at(b, 0, b.hd + 0.6); return [x, floorY(b) + 2.65, z, Math.min(b.hw * 1.5, 7), 0.16, 1.3]; }),
      deco(houses.filter(b => b.roof === "flat"), plinth, b => [b.x, b.h0 - 0.15, b.z, b.hw * 2 + 0.7, 0.35, b.hd * 2 + 0.7]),       // corniche
      deco(houses.filter(b => b.roof === "flat"), metal, b => { const [x, z] = at(b, b.hw * 0.4, -b.hd * 0.3); return [x, b.h0 + 1, z, 2.4, 1.2, 2]; }),
      deco(houses.filter(b => b.roof === "tile"), brick, b => { const [x, z] = at(b, b.hw * 0.5, -b.hd * 0.4); return [x, b.h0 + 1.6, z, 0.8, 1.8, 0.8]; })
    ];
    list.forEach(b => b.fine = extra);
    group.add(fine); scene.add(group); chunks.push({ group, fine, x: list[0].x, z: list[0].z, range: 3200 });
  }

  // ---------- végétation : créée seulement autour de la caméra ----------
  // Deux niveaux : de près les modèles du pack de forêt, de loin des formes simples (pour rester fluide).
  const FOREST = "./sta2-assets/forest/Free Forest Nature Pack/";
  const models = {};
  const flatten = gltf => { // un modèle -> une liste de [géométrie, matière], posée au sol et haute de 1
    gltf.scene.updateMatrixWorld(true);
    const parts = [], box = new THREE.Box3();
    gltf.scene.traverse(o => {
      if (!o.isMesh) return;
      const g = o.geometry.clone().applyMatrix4(o.matrixWorld); g.computeBoundingBox(); box.union(g.boundingBox);
      const src = [].concat(o.material)[0], color = src.color.clone();
      if (src.map) src.map.encoding = THREE.LinearEncoding; else color.convertLinearToSRGB();
      parts.push([g, new THREE.MeshLambertMaterial({ color, map: src.map, vertexColors: src.vertexColors, alphaTest: src.alphaTest || (src.transparent ? 0.5 : 0), side: src.side })]);
    });
    const size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3()), k = 1 / (size.y || 1);
    for (const [g] of parts) g.translate(-c.x, -box.min.y, -c.z).scale(k, k, k);
    return parts;
  };
  const veg = new Map();
  if (get) for (const [name, file] of Object.entries({
    oak: "Trees/Oak/Flat_Tree_Oak_large_green", birch: "Trees/Birch/Flat_Tree_Birch_large_green", park: "Trees/Park Trees/Flat_Tree_Park_large_green",
    pine: "Trees/Pine/Flat_Tree_Pine_large", cypress: "Trees/Cypress/Flat_Tree_Cypress_large", bush: "Bushes/Flat_Bush_medium", rock: "Rocks/Flat_Rock_01", boulder: "Rocks/Flat_Boulder_01"
  })) get(FOREST + file + ".glb").then(g => { models[name] = flatten(g); for (const t of veg.values()) scene.remove(t); veg.clear(); }).catch(() => {});

  const trunkG = new THREE.CylinderGeometry(0.22, 0.35, 1, 6), leafG = new THREE.IcosahedronGeometry(1, 0), rockG = new THREE.DodecahedronGeometry(1, 0);
  const trunkM = lam(0x6b4a30), leafM = lam(0x3f7d34), mangM = lam(0x38614a), rockM = lam(0x7d756b), palmM = lam(0x4f9a45, { side: THREE.DoubleSide }), poleM = lam(0x4a4f55);
  const crownG = new THREE.BufferGeometry(); { // palmier : 8 palmes qui retombent
    const pos = [];
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4, p = (r, y, side) => [Math.cos(a) * r - Math.sin(a) * side, y, Math.sin(a) * r + Math.cos(a) * side];
      const q = [p(0, 0, 0), p(0.5, 0.18, 0.16), p(0.5, 0.18, -0.16), p(1, -0.22, 0)];
      pos.push(...q[0], ...q[1], ...q[2], ...q[1], ...q[3], ...q[2]);
    }
    crownG.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); crownG.computeVertexNormals(); }
  const TILE = 200;
  const grow = (i, j) => {
    let s = ((i * 73856093) ^ (j * 19349663)) >>> 0 || 1; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const spots = [];
    for (let n = 0; n < 80; n++) {
      const x = (i + r()) * TILE, z = (j + r()) * TILE, k = zone(x, z), size = 0.75 + r() * 0.6, h = H(x, z), a = r(), pick = r();
      if (!k || h < -0.5 || !clear(x, z, 3) || Math.hypot(x, z) < 120 || around(x, z).some(b => inside(b, x, z, 4))) continue;
      if ((k === 4 && n % 8) || (k === 5 && n % 4)) continue;
      const isle = x + SX > 12500, beach = isle || H(x + 60, z) < SEA || H(x - 60, z) < SEA || H(x, z + 60) < SEA || H(x, z - 60) < SEA;
      let type;
      if (beach || k === 4) type = "palm";
      else if (k === 3) type = pick < 0.6 ? "mangrove" : "bush";
      else if (k === 2) type = pick < 0.6 ? "pine" : pick < 0.75 ? "boulder" : "rock";
      else if (k === 5) type = pick < 0.5 ? "park" : "cypress";
      else type = pick < 0.34 ? "oak" : pick < 0.54 ? "birch" : pick < 0.68 ? "pine" : pick < 0.92 ? "bush" : "rock";
      const tall = { oak: 9, birch: 9, park: 7, pine: 11, cypress: 10, bush: 1.6, rock: 1.3, boulder: 3, palm: 8, mangrove: 4 }[type] * size;
      spots.push({ type, x, y: h, z, tall, turn: a * 6.28 });
    }
    const group = new THREE.Group(), near = new THREE.Group(), far = new THREE.Group(); group.add(near, far);
    const many = (list, geo, mat, into, fn, shadow) => { if (!list.length) return; const m = instances(geo, mat, list.length, into); m.castShadow = !!shadow; list.forEach((q, n) => { const [x, y, z, sx, sy, sz] = fn(q); place(m, n, x, y, z, sx, sy, sz, q.turn); }); };
    const of = (...t) => spots.filter(q => t.includes(q.type));
    const trunks = of("oak", "birch", "park", "pine", "cypress"), rocks = of("rock", "boulder");
    // de loin
    many(trunks, trunkG, trunkM, far, q => [q.x, q.y + q.tall * 0.2, q.z, 1, q.tall * 0.4, 1]);
    many(trunks, leafG, leafM, far, q => [q.x, q.y + q.tall * 0.65, q.z, q.tall * 0.26, q.tall * 0.36, q.tall * 0.26]);
    // de près : le modèle s'il est chargé, sinon la forme simple
    for (const name of ["oak", "birch", "park", "pine", "cypress", "bush", "rock", "boulder"]) {
      const list = of(name); if (!list.length) continue;
      if (models[name]) for (const [g, m] of models[name]) many(list, g, m, near, q => [q.x, q.y - 0.05, q.z, q.tall, q.tall, q.tall], true);
      else if (name === "rock" || name === "boulder") many(list, rockG, rockM, near, q => [q.x, q.y + q.tall * 0.2, q.z, q.tall, q.tall * 0.6, q.tall], true);
      else { many(list, trunkG, trunkM, near, q => [q.x, q.y + q.tall * 0.2, q.z, 0.8, q.tall * 0.4, 0.8]); many(list, leafG, leafM, near, q => [q.x, q.y + q.tall * 0.62, q.z, q.tall * 0.26, q.tall * 0.38, q.tall * 0.26], true); }
    }
    // palmiers et mangroves (absents du pack), visibles aux deux distances
    many(of("palm"), trunkG, trunkM, group, q => [q.x, q.y + q.tall / 2, q.z, 0.8, q.tall, 0.8], true);
    many(of("palm"), crownG, palmM, group, q => [q.x, q.y + q.tall, q.z, q.tall * 0.45, q.tall * 0.45, q.tall * 0.45], true);
    many(of("mangrove"), trunkG, trunkM, group, q => [q.x, q.y + q.tall * 0.2, q.z, 2, q.tall * 0.4, 2]);
    many(of("mangrove"), leafG, mangM, group, q => [q.x, q.y + q.tall * 0.55, q.z, q.tall * 0.7, q.tall * 0.35, q.tall * 0.7], true);
    // lampadaires de cette zone
    const posts = lamps.filter(p => Math.floor(p.x / TILE) === i && Math.floor(p.z / TILE) === j && p.y > 1).map(p => ({ x: p.x, y: p.y, z: p.z, turn: 0 }));
    many(posts, trunkG, poleM, group, q => [q.x, q.y - 2.5, q.z, 0.4, 5, 0.4]);
    scene.add(group); group.userData = { near, far, i, j }; return group;
  };
  // aérodrome : aire de stationnement, hangars et tour de contrôle
  { const apron = new THREE.Mesh(new THREE.BoxGeometry(70, 0.06, 56), flatMat(0x6c6f74, 3)); apron.position.set(0, 0.04, 14); apron.receiveShadow = true; scene.add(apron);
    const shed = (x, z, w, h, d, color) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), lam(color)); m.position.set(x, h / 2, z); m.castShadow = m.receiveShadow = true; scene.add(m); add({ x, z, hw: w / 2, hd: d / 2, h }); };
    for (const x of [-62, -84]) { shed(x, 40, 18, 7, 22, 0xc7ccd1); const roof = new THREE.Mesh(new THREE.CylinderGeometry(9.3, 9.3, 22, 18, 1, false, -Math.PI / 2, Math.PI), lam(0x7d8893, { side: THREE.DoubleSide })); roof.rotation.x = -Math.PI / 2; roof.scale.z = 0.35; roof.position.set(x, 7, 40); scene.add(roof); }
    shed(62, 46, 6, 20, 6, 0xd9d4c8); shed(62, 46, 10, 1, 10, 0x55585e);
    const cab = new THREE.Mesh(new THREE.CylinderGeometry(5, 3.8, 3.4, 8), lam(0x2f5f7f)); cab.position.set(62, 22, 46); scene.add(cab);
    const lid = new THREE.Mesh(new THREE.ConeGeometry(5.6, 1.6, 8), lam(0x8a2f2a)); lid.position.set(62, 24.5, 46); scene.add(lid); }

  // lampadaires des routes et balises de piste (visibles la nuit)
  const lamps = [];
  for (const pts of roads) pts.forEach(([x, z], k) => { if (k % (pts.length === 15 ? 14 : 5) === 0) lamps.push(new THREE.Vector3(x + 5, H(x + 5, z) + 3, z)); });
  for (let k = 0; k <= 40; k++) { const t = k / 40, dx = rb[0] - ra[0], dz = rb[1] - ra[1], l = Math.hypot(dx, dz); for (const s of [-1, 1]) lamps.push(new THREE.Vector3(ra[0] + dx * t - s * dz / l * (rw / 2 + 1), 0.3, ra[1] + dz * t + s * dx / l * (rw / 2 + 1))); }
  const glow = new THREE.Points(new THREE.BufferGeometry().setFromPoints(lamps), new THREE.PointsMaterial({ color: 0xffdf80, size: 1.6 })); scene.add(glow);

  let nextVeg = 0;
  const update = (at, now, dark) => {
    glow.visible = dark; walls.emissive.setHex(dark ? 0xffffff : 0);
    if (now < nextVeg) return; nextVeg = now + 120;
    for (const c of chunks) { const d = Math.hypot(c.x - at.x, c.z - at.z); c.group.visible = d < c.range; c.fine.visible = d < 800; }
    const ci = Math.floor(at.x / TILE), cj = Math.floor(at.z / TILE), R = 3; let made = 0;
    for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) {
      const k = `${ci + a},${cj + b}`;
      if (!veg.has(k) && made < 3) { veg.set(k, grow(ci + a, cj + b)); made++; }
    }
    for (const [k, g] of veg) { const { i, j, near, far } = g.userData, close = Math.hypot((i + 0.5) * TILE - at.x, (j + 0.5) * TILE - at.z) < 260 && at.y < 150; near.visible = close; far.visible = !close; if (Math.abs(i - ci) > R + 1 || Math.abs(j - cj) > R + 1) { scene.remove(g); veg.delete(k); } }
  };

  return { voies: [...roads, ...ponts], routes, H, floor, onRunway, zone, boxes, around, add, near: (x, z) => Object.entries(places).reduce((b, [n, [a, c]]) => Math.hypot(a - x, c - z) < b[1] ? [n, Math.hypot(a - x, c - z)] : b, ["", 1500])[0], local, world, inside, draw, update, places, carte: url("./sta3-solara-carte.jpg"), toMap: (x, z) => [(x + SX) / W, (z + SZ) / D], fromMap: (u, v) => [u * W - SX, v * D - SZ] };
}
