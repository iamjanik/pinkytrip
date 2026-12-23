// Hält die App-Dateien auf dem Gerät, damit sie auch ohne Netz startet. Daten von Supabase gehen immer direkt ins Netz.
const NAME = "pinkytrip-c5cc3ae3b9", FILES = ["./","./app-bb590405ce.js","./app-fd0d701744.css","./apple-touch-icon.png","./datenschutz.html","./icon-192.png","./icon-512.png","./icon-maskable-512.png","./impressum.html","./manifest.webmanifest","./nutzungsregeln.html","./quellen.html"];
self.addEventListener("install", e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => /^pinkytrip-[0-9a-f]+$/.test(n) && n !== NAME).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  // Seite: erst Netz (neue Version), sonst die gespeicherte. Dateien mit Prüfsumme im Namen: erst Speicher.
  if (e.request.mode === "navigate") e.respondWith(fetch(e.request).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r ?? caches.match("./"))));
  else e.respondWith(caches.match(e.request).then(r => r ?? fetch(e.request)));
});
