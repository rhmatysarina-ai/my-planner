// Works offline: shows the saved copy, then refreshes it in the background.
const C = 'planner-21', FILES = ['./', 'index.html', 'add.html', 'css/app.css', 'manifest.webmanifest', 'vendor/adhan.min.js', 'icons/icon-192.png', ...['libre-caslon-text-latin-400-normal', 'libre-caslon-text-latin-700-normal', 'libre-caslon-text-latin-ext-400-normal', 'libre-caslon-text-latin-ext-700-normal', 'schibsted-grotesk-latin-wght-normal', 'schibsted-grotesk-latin-ext-wght-normal', 'amiri-quran-arabic-400-normal'].map(f => `fonts/${f}.woff2`), ...['icons', 'core', 'scenes', 'forms', 'lists', 'calendar', 'pages', 'notes', 'train', 'body', 'chal', 'steps', 'deendata', 'deen', 'year', 'events', 'social', 'agenda', 'examples', 'start'].map(f => `js/${f}.js`)];
// Surah texts never change, so they keep their own store across updates.
const QURAN = 'quran-1';
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C && x !== QURAN).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (/\/quran\/\d+\.json$/.test(u.pathname)) return e.respondWith(caches.open(QURAN).then(async c => { const hit = await c.match(e.request); if (hit) return hit; const r = await fetch(e.request); if (r.ok) c.put(e.request, r.clone()); return r; }));
  e.respondWith(caches.open(C).then(async c => { const hit = await c.match(e.request), net = fetch(e.request).then(r => { if (r.ok || r.type === 'opaque') c.put(e.request, r.clone()); return r; }); if (hit) { net.catch(() => {}); return hit; } return net; }));
});
