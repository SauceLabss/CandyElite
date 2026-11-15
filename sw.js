/* CANDY ELITE service worker: makes the site load fast and keep working offline.
   If you ever change the icons or this file, change v1 below to v2 so phones refresh their saved copy. */
const CACHE = 'candy-elite-v1';
const CORE = ['./', 'index.html', 'offline.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'gallery-1.jpg', 'gallery-2.jpg', 'gallery-3.jpg'];
const EXTRA_HOSTS = ['images.unsplash.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  // One missing file never blocks the install
  e.waitUntil(caches.open(CACHE).then(c => Promise.allSettled(CORE.map(u => c.add(u)))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;                       // bookings (POST) always go straight to the internet
  const u = new URL(r.url);
  if (!/^https?:$/.test(u.protocol)) return;
  const same = u.origin === self.location.origin;
  if (!same && !EXTRA_HOSTS.includes(u.hostname)) return;

  // Pages: newest version first, saved copy if offline, friendly offline page as last resort
  if (r.mode === 'navigate') {
    e.respondWith(
      fetch(r).then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(r, copy)); } return res; })
        .catch(() => caches.match(r).then(m => m || caches.match('index.html')).then(m => m || caches.match('offline.html')))
    );
    return;
  }

  // Images, fonts, icons: show the saved copy instantly, refresh it quietly in the background
  e.respondWith(caches.match(r).then(hit => {
    const net = fetch(r).then(res => {
      if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(r, copy)); }
      return res;
    }).catch(() => hit);
    return hit || net;
  }));
});
