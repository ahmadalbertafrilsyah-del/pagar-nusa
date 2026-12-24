/*
 * Service worker minimal: hanya menampilkan /offline.html (berisi permainan Pesilat Runner)
 * ketika halaman gagal dimuat karena jaringan terputus atau gateway server bermasalah.
 * Tidak menyimpan cache halaman lain, sehingga konten situs selalu terbaru.
 */
// Naikkan versi ini setiap kali offline.html / game / sprite diubah.
const CACHE = "pn-offline-v3";
const OFFLINE_URL = "/offline.html";
const ASSETS = [OFFLINE_URL, "/game/pesilat-runner.js", "/karakter/pesilat.webp", "/icon.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(ASSETS.map((u) => new Request(u, { cache: "reload" }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k.startsWith("pn-offline-") && k !== CACHE).map((k) => caches.delete(k)));
      if (self.registration.navigationPreload) await self.registration.navigationPreload.enable();
      await self.clients.claim();
    })(),
  );
});

async function offlineResponse() {
  const cached = await caches.match(OFFLINE_URL);
  return cached || new Response("Tidak ada koneksi internet.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const preloaded = await event.preloadResponse;
          const res = preloaded || (await fetch(request));
          // Gateway bermasalah (server tidak dapat dijangkau) → tampilkan halaman offline
          if (res.status === 502 || res.status === 503 || res.status === 504) return offlineResponse();
          return res;
        } catch {
          return offlineResponse();
        }
      })(),
    );
    return;
  }

  const url = new URL(request.url);
  if (url.origin === self.location.origin && ASSETS.includes(url.pathname)) {
    event.respondWith(caches.match(request).then((hit) => hit || fetch(request)));
  }
});
