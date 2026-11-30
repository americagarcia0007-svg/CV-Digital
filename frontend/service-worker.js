
const CACHE_NAME = "cv-digital-v1";

const ARCHIVOS = [
    "./",
    "./index.html",
    "./manifest.json",
    "./css/style.css",
    "./css/modulos.css",
    "./js/app.js",
    "./js/auth.js",
    "./js/database.js",
    "./js/perfil.js",
    "./js/formacion.js",
    "./js/extracurricular.js",
    "./js/experiencia.js",
    "./js/proyectos.js",
    "./js/habilidades.js",
    "./js/intereses.js",
    "./js/mi-cv.js",
    "./pages/perfil.html",
    "./pages/formacion.html",
    "./pages/extracurricular.html",
    "./pages/experiencia.html",
    "./pages/proyectos.html",
    "./pages/habilidades.html",
    "./pages/intereses.html",
    "./pages/mi-cv.html",
    "./assets/icons/icon-192.png",
    "./assets/icons/icon-512.png"
];

// INSTALAR SERVICE WORKER
self.addEventListener("install", (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            return cache.addAll(ARCHIVOS);
        })
    );

    self.skipWaiting();
});

// ACTIVAR SERVICE WORKER
self.addEventListener("activate", (event) => {
    event.waitUntil(
        caches.keys().then((nombres) => {
            return Promise.all(
                nombres
                    .filter(nombre => nombre !== CACHE_NAME)
                    .map(nombre => caches.delete(nombre))
            );
        })
    );

    self.clients.claim();
});

// CONSULTAR ARCHIVOS
self.addEventListener("fetch", (event) => {
    if (event.request.method !== "GET") return;

    event.respondWith(
        fetch(event.request).catch(() => {
            return caches.match(event.request);
        })
    );
});
