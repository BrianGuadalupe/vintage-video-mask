/* Uso sin conexión. Sirve la copia guardada y la actualiza por detrás:
   los cambios publicados se ven la segunda vez que se abre la app.
   Si añades o quitas archivos, cambia ARCHIVOS y sube el número de CACHE. */
const CACHE = "cinta-1";
const ARCHIVOS = ["./", "mediabunny.js", "manifest.webmanifest", "fuentes/saira.woff2", "fuentes/vt323.woff2",
  "iconos/icono.svg", "iconos/icono-180.png", "iconos/icono-192.png", "iconos/icono-512.png"];

self.addEventListener("install", e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting())));

self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("cinta-") && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())));

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || !url.href.startsWith(self.registration.scope)) return;
  const clave = e.request.mode === "navigate" ? self.registration.scope : url.origin + url.pathname;
  const red = caches.open(CACHE).then(async c => {
    const r = await fetch(clave, { cache: "no-cache" });
    if (r.ok) await c.put(clave, r.clone());
    return r;
  });
  e.waitUntil(red.catch(() => {}));
  e.respondWith(caches.open(CACHE).then(c => c.match(clave)).then(r => r || red));
});
