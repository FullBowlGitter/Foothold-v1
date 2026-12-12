const CACHE_VERSION = 'foothold-v4';
const CACHE_NAME = `foothold-static-${CACHE_VERSION}`;
const PRECACHE_URLS = [
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './css/themes.css',
  './css/main.css',
  './css/hud.css',
  './css/menus.css',
  './js/main.js',
  './js/engine/audio.js',
  './js/engine/content-id.js',
  './js/engine/dom.js',
  './js/engine/events.js',
  './js/engine/input.js',
  './js/engine/loop.js',
  './js/engine/renderer.js',
  './js/engine/rng.js',
  './js/engine/storage.js',
  './js/game/abilities.js',
  './js/game/behaviours/attacks.js',
  './js/game/behaviours/index.js',
  './js/game/behaviours/traits.js',
  './js/game/combat.js',
  './js/game/economy.js',
  './js/game/entities.js',
  './js/game/hazards.js',
  './js/game/pathing.js',
  './js/game/status.js',
  './js/game/unlocks.js',
  './js/game/validator.js',
  './js/game/waves.js',
  './js/game/world.js',
  './js/ui/buildpanel.js',
  './js/ui/campaignmap.js',
  './js/ui/hud.js',
  './js/ui/infopanel.js',
  './js/ui/menus.js',
  './js/content/index.js',
  './js/content/abilities/index.js',
  './js/content/modifiers/index.js',
  './js/content/projectiles/index.js',
  './js/content/statuses/index.js',
  './js/content/tech/index.js',
  './js/content/towers/arc-coil.js',
  './js/content/towers/cryo-emitter.js',
  './js/content/towers/fabricator.js',
  './js/content/towers/flak-array.js',
  './js/content/towers/flame-projector.js',
  './js/content/towers/mortar-battery.js',
  './js/content/towers/pulse-turret.js',
  './js/content/towers/railgun-spire.js',
  './js/content/towers/seismic-pulser.js',
  './js/content/towers/sensor-mast.js',
  './js/content/towers/toxin-sprayer.js',
  './js/content/enemies/ash-wraith.js',
  './js/content/enemies/aurora-jelly.js',
  './js/content/enemies/dune-wurm.js',
  './js/content/enemies/dust-skimmer.js',
  './js/content/enemies/frostmite.js',
  './js/content/enemies/glacier-shell.js',
  './js/content/enemies/glass-sprite.js',
  './js/content/enemies/magma-crawler.js',
  './js/content/enemies/mire-colossus.js',
  './js/content/enemies/phase-stalker.js',
  './js/content/enemies/sand-burrower.js',
  './js/content/enemies/skitterling.js',
  './js/content/enemies/slag-brute.js',
  './js/content/enemies/slagling.js',
  './js/content/enemies/spore-drifter.js',
  './js/content/enemies/thornback.js',
  './js/content/enemies/warden.js',
  './js/content/planets/cinder/planet.js',
  './js/content/planets/cinder/sectors/ash-skyway.js',
  './js/content/planets/cinder/sectors/caldera-divide.js',
  './js/content/planets/cinder/sectors/cinder-heart.js',
  './js/content/planets/cinder/sectors/emberfall-basin.js',
  './js/content/planets/cinder/sectors/forge-road.js',
  './js/content/planets/gloam/planet.js',
  './js/content/planets/gloam/sectors/echoing-gallery.js',
  './js/content/planets/gloam/sectors/prism-conduit.js',
  './js/content/planets/gloam/sectors/shattered-verge.js',
  './js/content/planets/gloam/sectors/umbra-vault.js',
  './js/content/planets/gloam/sectors/warden-core.js',
  './js/content/planets/hoarfrost/planet.js',
  './js/content/planets/hoarfrost/sectors/aurora-pass.js',
  './js/content/planets/hoarfrost/sectors/bitter-reach.js',
  './js/content/planets/hoarfrost/sectors/nightglass-ridge.js',
  './js/content/planets/hoarfrost/sectors/shatterfjord.js',
  './js/content/planets/hoarfrost/sectors/white-crown.js',
  './js/content/planets/keplers-rest/planet.js',
  './js/content/planets/keplers-rest/sectors/canopy-ridge.js',
  './js/content/planets/keplers-rest/sectors/landing-zone.js',
  './js/content/planets/keplers-rest/sectors/mire-heart.js',
  './js/content/planets/keplers-rest/sectors/river-crossing.js',
  './js/content/planets/keplers-rest/sectors/vein-basin.js',
  './js/content/planets/sirocco/planet.js',
  './js/content/planets/sirocco/sectors/canyon-crossing.js',
  './js/content/planets/sirocco/sectors/dune-approach.js',
  './js/content/planets/sirocco/sectors/glass-flats.js',
  './js/content/planets/sirocco/sectors/sunscar-basin.js',
  './js/content/planets/sirocco/sectors/wurm-temple.js',
];
const PRECACHE_PATHS = new Set(
  PRECACHE_URLS.map((url) => new globalThis.URL(url, globalThis.location.href).pathname),
);

async function putIfSuccessful(cache, request, response) {
  if (response.ok && response.type !== 'opaque') {
    await cache.put(request, response.clone());
  }
}

async function networkFirst(request) {
  const cache = await globalThis.caches.open(CACHE_NAME);
  try {
    const response = await globalThis.fetch(request, { cache: 'no-store' });
    await putIfSuccessful(cache, request, response);
    return response;
  } catch (error) {
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) return cached;
    throw error;
  }
}

async function offlineNavigation(request) {
  const cache = await globalThis.caches.open(CACHE_NAME);
  try {
    return await networkFirst(request);
  } catch {
    const cached = await cache.match('./index.html');
    if (cached) return cached;
    return new globalThis.Response('Foothold is not yet available offline.', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
}

async function discoverRuntimeGraph(seedUrls) {
  const queue = [...seedUrls];
  const found = new Set(seedUrls.map((url) => new globalThis.URL(url, globalThis.location.href).href));
  const importPattern = /(?:import\s*(?:[^'";]+?\s+from\s*)?|export\s*[^'";]+?\s+from\s*)['"]([^'"]+)['"]|import\s*\(['"]([^'"]+)['"]\)/g;

  while (queue.length > 0) {
    const current = queue.shift();
    const url = new globalThis.URL(current, globalThis.location.href);
    if (url.origin !== globalThis.location.origin) continue;
    let response;
    try {
      response = await globalThis.fetch(url, { cache: 'no-store' });
    } catch {
      continue;
    }
    if (!response.ok) continue;

    const text = await response.text();
    let match;
    while ((match = importPattern.exec(text))) {
      const specifier = match[1] || match[2];
      if (!specifier || /^https?:\/\//.test(specifier) || specifier.startsWith('data:')) continue;
      const dependency = new globalThis.URL(specifier, url).href;
      if (new globalThis.URL(dependency).origin !== globalThis.location.origin || found.has(dependency)) continue;
      found.add(dependency);
      queue.push(dependency);
    }
  }
  return [...found];
}

globalThis.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await globalThis.caches.open(CACHE_NAME);
    const graph = await discoverRuntimeGraph(['./index.html', './js/main.js', ...PRECACHE_URLS]);
    await Promise.all(graph.map(async (url) => {
      try {
        const response = await globalThis.fetch(url, { cache: 'no-store' });
        if (response.ok && response.type !== 'opaque') await cache.put(url, response.clone());
      } catch {
        // The static seed list below still reports a deterministic install failure.
      }
    }));
    await cache.addAll(PRECACHE_URLS);
    await globalThis.skipWaiting();
  })());
});

globalThis.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const cacheNames = await globalThis.caches.keys();
    await Promise.all(cacheNames
      .filter((name) => name.startsWith('foothold-static-') && name !== CACHE_NAME)
      .map((name) => globalThis.caches.delete(name)));
    await globalThis.clients.claim();
  })());
});

globalThis.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new globalThis.URL(request.url);
  if (url.origin !== globalThis.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(offlineNavigation(request));
    return;
  }

  if (PRECACHE_PATHS.has(url.pathname)
      || url.pathname.endsWith('.js')
      || url.pathname.endsWith('.css')
      || url.pathname.endsWith('.webmanifest')) {
    event.respondWith(networkFirst(request));
  }
});
