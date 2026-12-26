/* renstek-posm service worker — v0.11.3
   Sayfa ve dosyalar her açılışta önce ağdan alınır (güncellemeler hemen gelir); bağlantı yoksa önbellekteki sürüm açılır.
   /api/ istekleri (Renstek Server eşitlemesi) asla önbelleğe alınmaz. */
const CACHE = 'renstek-posm-0.11.3';
const CORE = ['./', 'pwa.js?v=5', 'manifest.webmanifest', 'assets/icon.svg', 'assets/icon-192.png', 'assets/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('renstek-posm-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  const same = u.origin === location.origin;
  if (same && u.pathname.startsWith('/api/')) return;
  if (r.mode === 'navigate') {
    e.respondWith(fetch(r).then(res => {
      if (res.ok) { const c = res.clone(); caches.open(CACHE).then(x => x.put('./', c)); }
      return res;
    }).catch(() => caches.match('./')));
    return;
  }
  if (same || u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') {
    // önce ağ: güncel dosyalar hemen gelir; bağlantı yoksa önbellek
    e.respondWith(fetch(r).then(res => {
      if (res.ok || res.type === 'opaque') { const c = res.clone(); caches.open(CACHE).then(x => x.put(r, c)); }
      return res;
    }).catch(() => caches.match(r)));
  }
});
