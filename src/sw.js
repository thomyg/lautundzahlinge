// Keeps the game playable without a network. Files under /a/ and /data/ never change under the same address;
// the page and the settings come fresh when there is a network and from the last visit when there is none.
const CACHE = 'lautlinge-%VERSION%', DATA = 'lautlinge-data', ALL = '%ALL%';
addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(ALL)).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== DATA).map(k => caches.delete(k)))).then(() => clients.claim())));
addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const keep = async r => { if (r.ok) await (await caches.open(DATA)).put(e.request, r.clone()); return r; };
  if (u.pathname.startsWith('/a/') || u.pathname.startsWith('/data/')) e.respondWith(caches.match(e.request).then(hit => hit ?? fetch(e.request).then(keep)));
  else e.respondWith(fetch(e.request).then(keep).catch(async () => (await caches.match(e.request)) ?? Response.error()));
});
