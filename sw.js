// 給料の使いみち Service Worker
// 方針: 自分のファイルは「ネット優先・オフライン時はキャッシュ」。
//       cache:'no-cache' で毎回サーバーに確認するので、GitHub Pagesの10分キャッシュに引っかからない。
//       Webフォントは「キャッシュ優先・裏で更新」で、オフラインでも同じ見た目にする。
// ASSETS にファイルを足したら CACHE の v番号を上げること。
const CACHE = 'kyuryo-tsukaimichi-v2';
// 同じ masatopapa.github.io のほかのゲームと保存場所を共有しているので、消すのは自分の古い版だけ（2026-12-12）
const PREFIX = 'kyuryo-tsukaimichi-';
const ASSETS = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);

  if (FONT_HOSTS.includes(url.hostname)) {
    e.respondWith(
      caches.open(CACHE).then((c) =>
        c.match(e.request).then((hit) => {
          const net = fetch(e.request)
            .then((res) => { if (res.ok || res.type === 'opaque') c.put(e.request, res.clone()); return res; })
            .catch(() => null);
          return hit || net.then((res) => res || Response.error());
        })
      )
    );
    return;
  }

  if (url.origin !== self.location.origin) return;

  e.respondWith(
    fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' })
      .then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
        return res;
      })
      .catch(() =>
        caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('./index.html'))
      )
  );
});
