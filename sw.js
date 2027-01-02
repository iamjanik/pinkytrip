// Hält die App-Dateien auf dem Gerät, damit sie auch ohne Netz startet. Daten von Supabase gehen immer direkt ins Netz.
const NAME = "pinkytrip-7e12ac129e", FILES = ["./","./app-5476b782e8.js","./app-9a4204f2d0.css","./app-karte-FEOTIC4G.js","./app-karte-FH566UJD.js","./app-karte-S3TCSPXC.js","./app-karte-Z4MECQCD.js","./apple-touch-icon.png","./datenschutz.html","./icon-192.png","./icon-512.png","./icon-maskable-512.png","./impressum.html","./manifest.webmanifest","./nutzungsregeln.html","./quellen.html"];
self.addEventListener("install", e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => /^pinkytrip-[0-9a-f]+$/.test(n) && n !== NAME).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  // Seite: erst Netz (neue Version), sonst die gespeicherte. Dateien mit Prüfsumme im Namen: erst Speicher.
  // Antwortet das Netz nicht binnen 2,5 Sekunden, startet die gespeicherte Seite.
  if (e.request.mode === "navigate") {
    const net = fetch(e.request), saved = () => caches.match(e.request, { ignoreSearch: true }).then(r => r ?? caches.match("./"));
    e.respondWith(Promise.race([net.catch(() => null), new Promise(r => setTimeout(r, 2500))]).then(r => r ?? saved()).then(r => r ?? net));
  }
  else e.respondWith(caches.match(e.request).then(r => r ?? fetch(e.request)));
});
// Mitteilungen: anzeigen und beim Antippen an die richtige Stelle springen
self.addEventListener("push", e => {
  let m = {}; try { m = e.data.json(); } catch { /* ohne lesbaren Inhalt */ }
  e.waitUntil(Promise.all([
    self.registration.showNotification(m.title || "Pinkytrip", { body: m.body || "Es gibt etwas Neues.", icon: "./icon-192.png", lang: "de", data: { link: m.link || "start" } }),
    navigator.setAppBadge?.().catch(() => {}),
  ]));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const link = /^[a-z0-9-]+$/.test(e.notification.data?.link ?? "") ? e.notification.data.link : "start";
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(open => {
    const app = open.find(c => c.url.startsWith(registration.scope)); if (!app) return clients.openWindow(`./#${link}`);
    app.postMessage({ link }); return app.focus();
  }));
});
