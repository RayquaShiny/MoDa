/* MoDa : service worker (inspiré de Securechat)
   - Ouverture instantanée : la page, app.js et les bibliothèques viennent du cache.
   - Mises à jour rapides : à chaque ouverture, index.html et app.js sont re-téléchargés en contournant
     tous les caches ; s'ils ont changé, la page est prévenue et se recharge (sans jamais couper une partie).
   - Les appels Firebase ne sont jamais mis en cache (aucune donnée de jeu n'est stockée ici). */
const VERSION = 'moda-v552';   // ← LE SEUL numéro de version à changer (affiché sur le site)
const SHELL = 'shell-' + VERSION;
const LIBS = 'libs-' + VERSION;
const FILES = ['./', 'index.html', 'app.js', 'i18n.js', 'sim.js', 'simcore.js', 'sumo.js', 'barre.js', 'fruit.js', 'fruitcore.js', 'voice.js', 'amog.js', 'blockdash.js', 'fishgrow.js', 'highway.js', 'highwaycore.js', 'dino.js', 'IMG_4185.jpeg', 'sta.js', 'sta2.js', 'sta3.js', 'sta3-map.js', 'sta3-trafic.js', 'sta3-gps.js', 'autos/berline.glb', 'autos/coupe.glb', 'autos/sport.glb', 'autos/suv-luxe.glb', 'autos/sedan.glb', 'autos/taxi.glb', 'autos/suv.glb', 'autos/van.glb', 'autos/police.glb', 'autos/hatchback-sports.glb', 'autos/Textures/colormap.png', 'sta3-relief.bin', 'sta3-solara.json', 'sta3-solara-sol.jpg', 'sta3-solara-carte.jpg', 'solara.js', 'solara-sol.jpg', 'civil.glb', 'jet.glb', 'heli.glb', 'arme-pistolet.glb', 'arme-m4.glb', 'armes-quaternius.glb', 'arme-roquette.glb', 'arme-katana.glb', 'pnj1.glb', 'pnj2.glb', 'pnj3.glb', 'pnj4.glb', 'pnj5.glb', 'sapin.glb', 'sapin-noel.glb', 'ambiance.js', 'advent.js', 'candy.js', 'platine.js', 'pricedown.otf', 'manifest.json', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png', 'casual-man.glb', 'casual-woman.glb', 'business-man.glb', 'business-woman.glb', 'construction-worker.glb', 'doctor.glb', 'runner-woman.glb', 'realistic-modern-car 2.glb', "./lowpoly_rigged_colt_1911%202.glb", 'smg.glb', 'shotgun.glb', 'assault-rifle.glb', 'swat.glb', 'park-props.glb', 'jetski.glb', 'bateau.glb', 'helico.glb', 'suspension-bridge.glb', './sta2-assets/forest/Free Forest Nature Pack/Trees/Oak/Flat_Tree_Oak_large_green.glb', './sta2-assets/forest/Free Forest Nature Pack/Trees/Birch/Flat_Tree_Birch_large_green.glb', './sta2-assets/forest/Free Forest Nature Pack/Trees/Park Trees/Flat_Tree_Park_large_green.glb', './sta2-assets/forest/Free Forest Nature Pack/Trees/Cypress/Flat_Tree_Cypress_large.glb', './sta2-assets/forest/Free Forest Nature Pack/Trees/Pine/Flat_Tree_Pine_large.glb', './sta2-assets/forest/Free Forest Nature Pack/Bushes/Flat_Bush_medium.glb', './sta2-assets/forest/Free Forest Nature Pack/Bushes/Flat_Bush_large.glb', './sta2-assets/animations/Universal Animation Library[Standard]/Unreal-Godot/UAL1_Standard.glb', './sta2-assets/benches/bench1.glb', './sta2-assets/forest/Free Forest Nature Pack/Bushes/Flat_Bush_Clumps_large.glb', './sta2-assets/forest/Free Forest Nature Pack/Bushes/Flat_Bush_Clumps_medium.glb', './sta2-assets/forest/Free Forest Nature Pack/Bushes/Flat_Bush_Clumps_small.glb', './sta2-assets/forest/Free Forest Nature Pack/Bushes/Flat_Bush_small.glb', './sta2-assets/forest/Free Forest Nature Pack/Bushes/Flat_Bush_with_Flowers.glb', './sta2-assets/forest/Free Forest Nature Pack/Extras/Flat_Fallen_Log.glb', './sta2-assets/forest/Free Forest Nature Pack/Extras/Flat_Flowers_red.glb', './sta2-assets/forest/Free Forest Nature Pack/Extras/Flat_Forest_Ground.glb', './sta2-assets/forest/Free Forest Nature Pack/Extras/Flat_Tree_Stump.glb', './sta2-assets/forest/Free Forest Nature Pack/Grass/Flat_Grass_large.glb', './sta2-assets/forest/Free Forest Nature Pack/Grass/Flat_Grass_medium.glb', './sta2-assets/forest/Free Forest Nature Pack/Grass/Flat_Grass_small.glb', './sta2-assets/forest/Free Forest Nature Pack/Mushrooms/Flat_Mushroom_Brown_large.glb', './sta2-assets/forest/Free Forest Nature Pack/Mushrooms/Flat_Mushroom_Brown_medium.glb', './sta2-assets/forest/Free Forest Nature Pack/Mushrooms/Flat_Mushroom_Brown_small.glb', './sta2-assets/forest/Free Forest Nature Pack/Mushrooms/Flat_Mushroom_Red_large.glb', './sta2-assets/forest/Free Forest Nature Pack/Mushrooms/Flat_Mushroom_Red_small.glb', './sta2-assets/forest/Free Forest Nature Pack/Rocks/Flat_Boulder_01.glb', './sta2-assets/forest/Free Forest Nature Pack/Rocks/Flat_Boulder_02.glb', './sta2-assets/forest/Free Forest Nature Pack/Rocks/Flat_Boulder_03.glb', './sta2-assets/forest/Free Forest Nature Pack/Rocks/Flat_Rock_01.glb', './sta2-assets/forest/Free Forest Nature Pack/Rocks/Flat_Rock_02.glb', './sta2-assets/forest/Free Forest Nature Pack/Rocks/Flat_Rock_03.glb', './sta2-assets/forest/Free Forest Nature Pack/Rocks/Flat_Rock_04.glb', './sta2-assets/forest/Free Forest Nature Pack/Rocks/Flat_Rock_05.glb', './sta2-assets/forest/Free Forest Nature Pack/Rocks/Flat_Rock_06.glb', './sta2-assets/forest/Free Forest Nature Pack/Rocks/Flat_Rock_07.glb', './sta2-assets/forest/Free Forest Nature Pack/Rocks/Flat_Rock_08.glb', './sta2-assets/forest/Free Forest Nature Pack/Rocks/Flat_Rock_09.glb', './sta2-assets/forest/Free Forest Nature Pack/Rocks/Flat_Rock_10.glb', './sta2-assets/forest/Free Forest Nature Pack/Trees/Birch/Flat_Tree_Birch_hero_green.glb', './sta2-assets/forest/Free Forest Nature Pack/Trees/Birch/Flat_Tree_Birch_medium_green.glb', './sta2-assets/forest/Free Forest Nature Pack/Trees/Birch/Flat_Tree_Birch_small_green.glb', './sta2-assets/forest/Free Forest Nature Pack/Trees/Cypress/Flat_Tree_Cypress_medium.glb', './sta2-assets/forest/Free Forest Nature Pack/Trees/Cypress/Flat_Tree_Cypress_small.glb', './sta2-assets/forest/Free Forest Nature Pack/Trees/Oak/Flat_Tree_Oak_hero_green.glb', './sta2-assets/forest/Free Forest Nature Pack/Trees/Oak/Flat_Tree_Oak_medium_green.glb', './sta2-assets/forest/Free Forest Nature Pack/Trees/Oak/Flat_Tree_Oak_small_green.glb', './sta2-assets/forest/Free Forest Nature Pack/Trees/Other /Flat_Tree_Elm_green.glb', './sta2-assets/forest/Free Forest Nature Pack/Trees/Other /Flat_Tree_Maple_red.glb', './sta2-assets/forest/Free Forest Nature Pack/Trees/Other /Flat_Tree_Windswept_dark_green.glb', './sta2-assets/forest/Free Forest Nature Pack/Trees/Other /Flat_Tree_with_Mistletoe.glb', './sta2-assets/forest/Free Forest Nature Pack/Trees/Park Trees/Flat_Tree_Park_medium_green.glb', './sta2-assets/forest/Free Forest Nature Pack/Trees/Park Trees/Flat_Tree_Park_small_green.glb', './sta2-assets/forest/Free Forest Nature Pack/Trees/Pine/Flat_Tree_Pine_hero.glb', './sta2-assets/forest/Free Forest Nature Pack/Trees/Pine/Flat_Tree_Pine_medium.glb', './sta2-assets/forest/Free Forest Nature Pack/Trees/Pine/Flat_Tree_Pine_small.glb', './sta2-assets/forest/Free Forest Nature Pack/Trees/Simple Trees/Flat_Tree_Simple_large.glb', './sta2-assets/forest/Free Forest Nature Pack/Trees/Simple Trees/Flat_Tree_Simple_medium.glb', './sta2-assets/forest/Free Forest Nature Pack/Trees/Simple Trees/Flat_Tree_Simple_small.glb', './sta2-assets/forest/Free Forest Nature Pack/Trees/Spruce/Flat_Tree_Spruce_large.glb', './sta2-assets/forest/Free Forest Nature Pack/Trees/Spruce/Flat_Tree_Spruce_medium.glb', './sta2-assets/forest/Free Forest Nature Pack/Trees/Spruce/Flat_Tree_Spruce_small.glb', './sta2-assets/benches/Bench3_Bolts_Dmg.glb', './sta2-assets/benches/Bench3_Handles_Dmg.glb', './sta2-assets/benches/bench2_bolts.glb', './sta2-assets/benches/bench2_handles.glb'];
const WATCHED = ['index.html', 'app.js', 'i18n.js', 'sim.js', 'simcore.js', 'sumo.js', 'barre.js', 'fruit.js', 'fruitcore.js', 'voice.js', 'amog.js', 'blockdash.js', 'fishgrow.js', 'highway.js', 'highwaycore.js', 'dino.js', 'sta.js', 'sta2.js', 'sta3.js', 'sta3-map.js', 'sta3-trafic.js', 'sta3-gps.js', 'solara.js', 'ambiance.js', 'advent.js', 'candy.js', 'platine.js']; // les fichiers dont un changement déclenche la mise à jour
const LIB_HOSTS = ['www.gstatic.com', 'fonts.googleapis.com', 'fonts.gstatic.com', 'cdnjs.cloudflare.com', 'cdn.jsdelivr.net'];   // cdnjs : Three.js (Highway Builder)

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(SHELL)
      .then((c) => Promise.all(FILES.map((f) => c.add(new Request(f, { cache: 'reload' })).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => {
      const hadOld = keys.some((k) => k !== SHELL && k !== LIBS && k.indexOf('shell-') === 0);
      return Promise.all(keys.filter((k) => k !== SHELL && k !== LIBS).map((k) => caches.delete(k)))
        .then(() => self.clients.claim())
        .then(() => (hadOld ? notifyClients() : null));
    })
  );
});

const cacheable = (res) => res && (res.ok || res.type === 'opaque');

function notifyClients() {
  return self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    .then((list) => list.forEach((c) => c.postMessage({ type: 'sw-update' })));
}

// Re-télécharge un fichier en contournant le cache HTTP (GitHub Pages garde 10 min), compare, met à jour, prévient si changé
async function revalidate(req) {
  try {
    const cache = await caches.open(SHELL);
    const cached = await cache.match(req);
    const res = await fetch(req, { cache: 'reload' });
    if (!cacheable(res)) return;
    let changed = false;
    if (cached && res.type !== 'opaque') {
      const [a, b] = await Promise.all([cached.clone().text(), res.clone().text()]);
      changed = a !== b;
    }
    await cache.put(req, res.clone());
    return changed;
  } catch (err) { return false; /* hors ligne : on garde la version en cache */ }
}

// Met à jour TOUS les fichiers surveillés, puis prévient la page une seule fois (évite de recharger un app.js périmé)
async function refreshAll(force) {
  const res = await Promise.all(['./', ...WATCHED].map((f) => revalidate(new Request(new URL(f, self.registration.scope).href))));
  if (force || res.some(Boolean)) await notifyClients();
}

const isWatched = (url) => url.origin === self.location.origin &&
  (url.pathname.endsWith('/') || WATCHED.some((f) => url.pathname.endsWith('/' + f)));

// Répond tout de suite avec le cache s'il existe, et rafraîchit en arrière-plan
function staleWhileRevalidate(event, cacheName, watched) {
  const req = event.request;
  event.respondWith(
    caches.open(cacheName).then(async (cache) => {
      const cached = await cache.match(req);
      if (watched) {
        const refresh = revalidate(req).then((ch) => (ch ? refreshAll(true) : null));
        if (cached) { event.waitUntil(refresh); return cached; }
        await refresh;
        return (await cache.match(req)) || fetch(req).catch(() => Response.error());
      }
      const network = fetch(req).then((res) => { if (cacheable(res)) cache.put(req, res.clone()); return res; }).catch(() => null);
      if (cached) { event.waitUntil(network); return cached; }
      return (await network) || Response.error();
    })
  );
}

// Bibliothèques versionnées (…/10.14.1/…) : le cache gagne toujours
function cacheFirst(event, cacheName) {
  const req = event.request;
  event.respondWith(
    caches.open(cacheName).then(async (cache) => {
      const cached = await cache.match(req);
      if (cached) return cached;
      try {
        const res = await fetch(req);
        if (cacheable(res)) cache.put(req, res.clone());
        return res;
      } catch (err) { return Response.error(); }
    })
  );
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
  if (req.headers.has('range')) return; // audio/vidéo (voix des cinématiques) : le navigateur gère lui-même les requêtes partielles

  if (url.origin === self.location.origin) {
    if (url.pathname.endsWith('/sw.js')) return;
    if (url.pathname.indexOf('/__/') === 0) return; // pages d'authentification Firebase
    staleWhileRevalidate(event, SHELL, isWatched(url));
    return;
  }
  if (LIB_HOSTS.includes(url.hostname)) {
    if (/\/(\d+\.\d+\.\d+|r\d+)\//.test(url.pathname) || url.hostname === 'fonts.gstatic.com') cacheFirst(event, LIBS);
    else staleWhileRevalidate(event, LIBS, false);
  }
  // Firebase Auth / Realtime Database : directement par le réseau
});

// La page peut demander une vérification (retour au premier plan, vérification périodique)
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'version' && event.ports && event.ports[0]) {
    event.ports[0].postMessage({ version: VERSION.replace('moda-v', '') });   // la page affiche cette version
    return;
  }
  if (event.data && event.data.type === 'check') {
    event.waitUntil(refreshAll(false));
  }
});
