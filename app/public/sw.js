// Offline copy of the player itself. Game files live in IndexedDB, never here.
const CACHE = 'dinopark-__VERSION__', FILES = "__FILES__";
addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./', ...FILES])).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('dinopark-') && n !== CACHE).map(n => caches.delete(n)))).then(() => clients.claim())));
addEventListener('fetch', e => { if (e.request.method === 'GET' && new URL(e.request.url).origin === location.origin) e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r ?? fetch(e.request))); });
