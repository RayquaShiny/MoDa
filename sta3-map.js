/* MoDa : STA III, la carte Côte Solara (16 × 11,3 km).
   Repère du jeu : x vers l’est, z vers le sud, origine au parking de l’aérodrome. y = altitude − 4 m (la plaine est à 0). */
const W = 16000, D = 11333, NX = 401, NY = 285, SX = 8050, SZ = 3290;
const CX = W / (NX - 1), CZ = D / (NY - 1);
export const SEA = -4;                         // niveau de la mer
const SWIM = -5.2;                             // hauteur des pieds quand on nage
export const BOUNDS = { x0: -SX + 10, x1: W - SX - 10, z0: -SZ + 10, z1: D - SZ - 10 };

export async function loadSolara(THREE, scene) {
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
  const ribbon = (pts, width, y, mat) => {
    const pos = [], idx = [];
    for (let k = 0; k < pts.length; k++) {
      const [x, z] = pts[k], a = pts[Math.max(0, k - 1)], b = pts[Math.min(pts.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ox = -(b[1] - a[1]) / l * width / 2, oz = (b[0] - a[0]) / l * width / 2;
      pos.push(x + ox, y(x + ox, z + oz), z + oz, x - ox, y(x - ox, z - oz), z - oz);
      if (k) { const n = k * 2; idx.push(n - 2, n - 1, n, n - 1, n + 1, n); }
    }
    const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    mat.side = THREE.DoubleSide;
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m); return m;
  };
  const dense = list => { // un point tous les 10 m
    const out = [];
    for (let k = 0; k < list.length - 1; k++) {
      const [ax, az] = [list[k][0] - SX, list[k][1] - SZ], [bx, bz] = [list[k + 1][0] - SX, list[k + 1][1] - SZ], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 10));
      for (let i = 0; i < n; i++) out.push([ax + (bx - ax) * i / n, az + (bz - az) * i / n]);
    }
    const e = list[list.length - 1]; out.push([e[0] - SX, e[1] - SZ]); return out;
  };
  const roads = [], bridges = [], asphalt = flatMat(0x3b3d42, 2), track = flatMat(0x8d8472, 1), white = flatMat(0xf2f0e6, 4), deck = lam(0xb9bcc0);
  const roadGrid = new Map(), key = (x, z) => `${Math.floor(x / 64)},${Math.floor(z / 64)}`;
  const nearRoad = (x, z, pad) => {
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [px, pz, w] of roadGrid.get(key(x + a * 64, z + b * 64)) || []) if (Math.hypot(px - x, pz - z) < w / 2 + pad) return true;
    return false;
  };
  for (const r of data.routes) {
    const pts = dense(r.points), bridge = r.type === "pont", w = r.largeur_m;
    for (const [x, z] of pts) { const k = key(x, z); if (!roadGrid.has(k)) roadGrid.set(k, []); roadGrid.get(k).push([x, z, w]); }
    if (bridge) {
      for (let k = 0; k < r.points.length - 1; k++) bridges.push({ ax: r.points[k][0] - SX, az: r.points[k][1] - SZ, bx: r.points[k + 1][0] - SX, bz: r.points[k + 1][1] - SZ, w });
      const y = (x, z) => Math.max(0.12, H(x, z) + 0.2);
      ribbon(pts, w, y, deck);
      const pier = new THREE.BoxGeometry(1.6, 9, 1.6);
      pts.forEach(([x, z], k) => { if (k % 5 === 0 && H(x, z) < SEA) { const m = new THREE.Mesh(pier, deck); m.position.set(x, -4.6, z); scene.add(m); } });
    } else {
      roads.push(pts);
      ribbon(pts, w, (x, z) => H(x, z) + 0.12, r.type === "principale" ? asphalt : track);
      if (r.type === "principale") ribbon(pts, 0.4, (x, z) => H(x, z) + 0.16, white);
    }
  }
  const [ra, rb] = data.piste_aerodrome.points.map(([x, z]) => [x - SX, z - SZ]), rw = data.piste_aerodrome.largeur_m;
  ribbon(dense(data.piste_aerodrome.points), rw, () => 0.14, asphalt);
  { const n = 30; for (let k = 0; k < n; k++) { const p = t => [ra[0] + (rb[0] - ra[0]) * t, ra[1] + (rb[1] - ra[1]) * t]; ribbon([p((k + 0.2) / n), p((k + 0.7) / n)], 1.2, () => 0.18, white); } }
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
      if (!clear(x, z, Math.min(bw, bd) / 2 + 1) || around(x, z).some(o => Math.hypot(o.x - x, o.z - z) < (o.r + r) * 0.75)) continue;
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
  const cube = new THREE.BoxGeometry(1, 1, 1), cone = new THREE.ConeGeometry(0.72, 1, 4); cone.rotateY(Math.PI / 4);
  const dummy = new THREE.Object3D(), tint = new THREE.Color();
  const place = (m, i, x, y, z, sx, sy, sz, ry = 0) => { dummy.position.set(x, y, z); dummy.scale.set(sx, sy, sz); dummy.rotation.set(0, ry, 0); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); };
  const instances = (geo, mat, count, into) => { const m = new THREE.InstancedMesh(geo, mat, count); m.frustumCulled = false; into.add(m); return m; };
  const tile = lam(0x9c4a32), slab = lam(0x55585e), chunks = [];
  const byChunk = new Map();
  for (const b of boxes) { const k = `${Math.floor(b.x / 500)},${Math.floor(b.z / 500)}`; if (!byChunk.has(k)) byChunk.set(k, []); byChunk.get(k).push(b); }
  const draw = (b, hits) => { // hits : nombre d’explosions subies
    const k = hits >= 3 ? 0.2 : 1, height = (b.h0 - b.base) * k;
    b.hits = hits; b.h = b.base + height;
    place(b.mesh, b.i, b.x, b.base + height / 2, b.z, b.hw * 2, height, b.hd * 2, b.rot || 0); b.mesh.instanceMatrix.needsUpdate = true;
    b.mesh.setColorAt(b.i, tint.setHex(b.color).multiplyScalar(hits === 0 ? 1 : hits === 1 ? 0.5 : 0.25)); b.mesh.instanceColor.needsUpdate = true;
    if (!b.top) return;
    const [m, i] = b.top;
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
    scene.add(group); chunks.push({ group, x: list[0].x, z: list[0].z, range: 3200 });
  }

  // ---------- végétation : créée seulement autour de la caméra ----------
  const trunkG = new THREE.CylinderGeometry(0.22, 0.35, 1, 6), leafG = new THREE.IcosahedronGeometry(1, 0), palmG = new THREE.ConeGeometry(1, 0.45, 7), rockG = new THREE.DodecahedronGeometry(1, 0);
  const trunkM = lam(0x6b4a30), leafM = lam(0x3f7d34), palmM = lam(0x4f9a45), mangM = lam(0x38614a), rockM = lam(0x7d756b);
  const TILE = 200, veg = new Map();
  const grow = (i, j) => {
    let s = ((i * 73856093) ^ (j * 19349663)) >>> 0 || 1; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const spots = { 1: [], 2: [], 3: [], 4: [], 5: [], palm: [] };
    for (let n = 0; n < 70; n++) {
      const x = (i + r()) * TILE, z = (j + r()) * TILE, k = zone(x, z), size = 0.7 + r() * 0.8, h = H(x, z);
      if (!k || h < -0.5 || !clear(x, z, 3) || Math.hypot(x, z) < 120 || around(x, z).some(b => inside(b, x, z, 3))) continue;
      if ((k === 4 && n % 8) || (k === 5 && n % 4)) continue;
      const beach = k === 5 ? x + SX > 12500 : x + SX > 12500 || H(x + 60, z) < SEA || H(x - 60, z) < SEA || H(x, z + 60) < SEA || H(x, z - 60) < SEA;
      spots[beach || k === 4 ? "palm" : k].push([x, h, z, size, r()]);
    }
    const group = new THREE.Group(), wood = [...spots[1], ...spots[2], ...spots[5]], trunks = [...wood, ...spots[3], ...spots.palm];
    if (trunks.length) { const m = instances(trunkG, trunkM, trunks.length, group); trunks.forEach(([x, y, z, k], n) => { const tall = (n < wood.length ? 2.6 : n < wood.length + spots[3].length ? 1.6 : 5.5) * k; place(m, n, x, y + tall / 2, z, k, tall, k); }); }
    if (wood.length) { const m = instances(leafG, leafM, wood.length, group); wood.forEach(([x, y, z, k, a], n) => place(m, n, x, y + 3.6 * k, z, 1.9 * k, 2.2 * k, 1.9 * k, a * 6)); }
    if (spots[3].length) { const m = instances(leafG, mangM, spots[3].length, group); spots[3].forEach(([x, y, z, k, a], n) => place(m, n, x, y + 1.9 * k, z, 2.6 * k, 1.1 * k, 2.6 * k, a * 6)); }
    if (spots.palm.length) { const m = instances(palmG, palmM, spots.palm.length, group); spots.palm.forEach(([x, y, z, k, a], n) => place(m, n, x, y + 5.7 * k, z, 2.8 * k, 2.8 * k, 2.8 * k, a * 6)); }
    const rocks = spots[2].filter(p => p[4] < 0.35);
    if (rocks.length) { const m = instances(rockG, rockM, rocks.length, group); rocks.forEach(([x, y, z, k, a], n) => place(m, n, x + 4, y + 0.3, z, 2.2 * k, 1.4 * k, 1.8 * k, a * 18)); }
    scene.add(group); return group;
  };

  // lampadaires des routes et balises de piste (visibles la nuit)
  const lamps = [];
  for (const pts of roads) pts.forEach(([x, z], k) => { if (k % 5 === 0) lamps.push(new THREE.Vector3(x + 5, H(x + 5, z) + 3, z)); });
  for (let k = 0; k <= 40; k++) { const t = k / 40, dx = rb[0] - ra[0], dz = rb[1] - ra[1], l = Math.hypot(dx, dz); for (const s of [-1, 1]) lamps.push(new THREE.Vector3(ra[0] + dx * t - s * dz / l * (rw / 2 + 1), 0.3, ra[1] + dz * t + s * dx / l * (rw / 2 + 1))); }
  const street = new THREE.Points(new THREE.BufferGeometry().setFromPoints(lamps), new THREE.PointsMaterial({ color: 0xffdf80, size: 1.6 })); scene.add(street);

  let nextVeg = 0;
  const update = (at, now, dark) => {
    street.visible = dark; walls.emissive.setHex(dark ? 0xffffff : 0);
    if (now < nextVeg) return; nextVeg = now + 120;
    for (const c of chunks) c.group.visible = Math.hypot(c.x - at.x, c.z - at.z) < c.range;
    const ci = Math.floor(at.x / TILE), cj = Math.floor(at.z / TILE), R = 3; let made = 0;
    for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) {
      const k = `${ci + a},${cj + b}`;
      if (!veg.has(k) && made < 4) { veg.set(k, grow(ci + a, cj + b)); made++; }
    }
    for (const [k, g] of veg) { const [i, j] = k.split(",").map(Number); if (Math.abs(i - ci) > R + 1 || Math.abs(j - cj) > R + 1) { scene.remove(g); veg.delete(k); } }
  };

  return { H, floor, onRunway, zone, boxes, around, add, local, world, inside, draw, update, places, carte: url("./sta3-solara-carte.jpg"), toMap: (x, z) => [(x + SX) / W, (z + SZ) / D], fromMap: (u, v) => [u * W - SX, v * D - SZ] };
}
