/* একবার খোলার পর ইন্টারনেট ছাড়াও চলে (ফন্টসহ) */
const CACHE = 'news-studio-v3';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  // ব্যক্তিগত অ্যাকাউন্ট ও ডিজাইনের API কখনো ক্যাশে রাখা যাবে না
  if (new URL(e.request.url).pathname.startsWith('/api/')) return;
  // আগে নেটওয়ার্ক, না পেলে সেভ করা কপি
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request)),
  );
});
