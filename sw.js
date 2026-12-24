// Service worker de la PWA. Hace dos cosas:
//  1. Guarda una copia de la página para que abra rápido y tolere una conexión
//     intermitente (los datos siguen viniendo de Supabase en línea).
//  2. Muestra las notificaciones push cuando están configuradas (VAPID +
//     Edge Function). Sin push configurado, este bloque simplemente no se usa.
const CACHE = "moral-y-disciplina-v93-roles-en-lote";
const APP_SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./config.js",
  "./manifest.webmanifest",
  "./favicon.svg",
  "./icon.svg",
];

self.addEventListener("install", (event) => {
  // "reload": del servidor y no de la copia del navegador, que puede tener 10 minutos.
  const archivos = APP_SHELL.map((ruta) => new Request(ruta, { cache: "reload" }));
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(archivos)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k.startsWith("moral-y-disciplina-") && k !== CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Red primero; si falla (sin señal), se responde con la copia guardada.
// Nunca se guardan las llamadas a la API de Supabase, ni el instalador de Android (pesa
// varios megas), ni una página con datos en la dirección (Google devuelve ahí su código).
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return; // deja pasar Supabase, esm.sh, etc.
  if (url.pathname.endsWith(".apk")) return;
  const esPagina = event.request.mode === "navigate";
  // cache: "no-cache" = revalidar con el servidor en cada carga (petición
  // condicional: si no cambió responde 304 y casi no cuesta). Sin esto el
  // navegador reutilizaba archivos de la caché HTTP hasta 10 minutos (GitHub
  // Pages los sirve con max-age=600), así que tras publicar un arreglo se
  // seguía viendo la versión anterior de app.js / styles.css.
  event.respondWith(
    fetch(event.request, { cache: "no-cache" })
      .then((resp) => {
        if (resp.ok && !(esPagina && url.search)) {
          const copia = resp.clone();
          caches.open(CACHE).then((cache) => cache.put(event.request, copia)).catch(() => {});
        }
        return resp;
      })
      .catch(() => caches.match(event.request).then(async (c) => c ||
        (esPagina ? await caches.match("./index.html") : null) ||
        new Response("Sin conexión", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } })))
  );
});

self.addEventListener("push", (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; }
  catch (_) { data = { body: event.data ? event.data.text() : "Tiene una tarea pendiente." }; }
  event.waitUntil(
    self.registration.showNotification(data.title || "Faltos", {
      body: data.body || "Tiene un expediente pendiente de revisión.",
      icon: "assets/icono-192.png",
      badge: "assets/insignia-96.png",
      tag: data.tag || "expediente-pendiente",
      renotify: true,
      data: { url: data.url || "./" },
    })
  );
});

// Si la página ya está abierta no se recarga (se perdería lo que se esté escribiendo): se
// pasa al frente y se le dice qué abrir.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const inicio = self.registration.scope;
  let destino = new URL(event.notification.data?.url || "./", inicio);
  if (!destino.href.startsWith(inicio)) destino = new URL(inicio);
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((ventanas) => {
      const abierta = ventanas.find((v) => v.url.startsWith(inicio));
      if (!abierta) return self.clients.openWindow(destino.href);
      if (destino.hash) abierta.postMessage({ abrir: destino.hash });
      return abierta.focus();
    })
  );
});
