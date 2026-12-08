/* Service worker: giúp app mở được khi không có mạng.
   Có mạng → luôn lấy bản mới nhất (và cất một bản).
   Mất mạng → dùng bản đã cất.
   Không đụng gì đến nhật ký của bạn (nhật ký nằm trong localStorage). */

const BAN_CAT = "nhatky-v1";
const CAC_TEP = [
  "./",
  "index.html",
  "dung-thu.html",
  "style.css",
  "app.js",
  "manifest.webmanifest",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/apple-touch-icon.png",
];

self.addEventListener("install", (ev) => {
  ev.waitUntil(caches.open(BAN_CAT).then((c) => c.addAll(CAC_TEP)));
  self.skipWaiting();
});

self.addEventListener("activate", (ev) => {
  ev.waitUntil(
    caches.keys()
      .then((ds) => Promise.all(ds.filter((k) => k !== BAN_CAT).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (ev) => {
  const yeuCau = ev.request;
  if (yeuCau.method !== "GET" || new URL(yeuCau.url).origin !== location.origin) return;

  ev.respondWith(
    fetch(yeuCau)
      .then((traLoi) => {
        if (traLoi.ok) {
          const banSao = traLoi.clone();
          caches.open(BAN_CAT).then((c) => c.put(yeuCau, banSao));
        }
        return traLoi;
      })
      .catch(() =>
        caches.match(yeuCau, { ignoreSearch: true })
          .then((r) => r || (yeuCau.mode === "navigate" ? caches.match("index.html") : undefined))
          .then((r) => r || new Response("Không có mạng", { status: 503 }))
      )
  );
});
