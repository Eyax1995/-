// عامل الخدمة: يحفظ هيكل التطبيق ليفتح فوراً وبلا اتصال. بيانات /api لا تُخزَّن أبداً.
const CACHE = 'eyax-shell-v17';
const SHELL = ['/app/', '/app.css?v=17', '/app/app.js?v=17', '/vendor/scene.js', '/icons/icon.svg',
  '/fonts/readex-pro-arabic-wght-normal.woff2', '/fonts/readex-pro-latin-wght-normal.woff2',
  '/fonts/jetbrains-mono-latin-wght-normal.woff2'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  // الشبكة أولاً، والنسخة المحفوظة عند انقطاع الاتصال
  e.respondWith(fetch(e.request).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
    return res;
  }).catch(() => caches.match(e.request).then((hit) => hit || caches.match('/app/'))));
});
