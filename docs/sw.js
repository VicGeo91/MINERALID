/* MineralID · guarda la app en el dispositivo para usarla sin conexión.
   VERSION y ARCHIVOS los escribe «npm run preparar»: no los edites a mano. */
/* <generado> */
const VERSION = '79d9d51c256f';
const ARCHIVOS = [
  "creditos.html",
  "datos/indicios.json",
  "estilos.css",
  "foto/ejemplo-roca.jpg",
  "foto/ejemplo.jpg",
  "foto/motor_foto.js",
  "foto/ort-wasm-simd-threaded.mjs",
  "foto/ort.wasm.min.js",
  "foto/rocas-2.json",
  "foto/rocas.json",
  "fuentes/plex-mono-400.woff2",
  "fuentes/plex-mono-500.woff2",
  "fuentes/plex-sans.woff2",
  "iconos/icono-192.png",
  "iconos/icono-512-maskable.png",
  "iconos/icono-512.png",
  "index.html",
  "js/almacen.js",
  "js/alteracion.js",
  "js/creditos.js",
  "js/exportar.js",
  "js/foto_roca.js",
  "js/guia.js",
  "js/igme.js",
  "js/indicios.js",
  "js/instalacion.js",
  "js/interfaz.js",
  "js/leyendas.js",
  "js/libre.js",
  "js/libreta.js",
  "js/mapa.js",
  "js/minerales.js",
  "js/motor.js",
  "js/movil.js",
  "js/norma.js",
  "js/pantalla_almacen.js",
  "js/pantalla_guia.js",
  "js/pantalla_libre.js",
  "js/pantalla_libreta.js",
  "js/pantalla_roca.js",
  "js/pantalla_temperatura.js",
  "js/pantalla_trazas.js",
  "js/pantalla_zonas.js",
  "js/respaldo.js",
  "js/roca.js",
  "js/temperatura.js",
  "js/trazas.js",
  "js/ubicacion.js",
  "js/zonas.js",
  "manifest.webmanifest",
  "vendor/leaflet.css",
  "vendor/leaflet.js",
  "vendor/xlsx.full.min.js"
];
const VERSION_FOTO = '4d57555b0890';
const ARCHIVOS_FOTO = [
  "foto/ort-wasm-simd-threaded.wasm",
  "foto/red-1.bin",
  "foto/red-2.bin",
  "foto/red-3.bin",
  "foto/roca-1.bin",
  "foto/roca-2.bin",
  "foto/roca-3.bin"
];
/* </generado> */
const CACHE = 'mineralid-' + VERSION;
/* La red de la foto va aparte: se guarda al usarla y no se vuelve a bajar con cada versión de la app */
const CACHE_FOTO = 'mineralid-foto-' + VERSION_FOTO;
const esFoto = url => ARCHIVOS_FOTO.some(a => new URL(a, self.registration.scope).href === url.split('?')[0]);

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS.map(a => new Request(a, { cache: 'reload' })))));
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('mineralid-') && k !== CACHE && k !== CACHE_FOTO) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('message', e => { if (e.data === 'activar') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  if (esFoto(e.request.url)) { e.respondWith(foto(e)); return; }
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    // Solo la portada abre index.html; créditos y textos de licencia son páginas propias
    const portada = e.request.mode === 'navigate' && new URL(e.request.url).pathname === new URL(self.registration.scope).pathname;
    const guardado = await cache.match(portada ? 'index.html' : e.request, { ignoreSearch: true });
    return guardado || fetch(e.request);
  })());
});

async function foto(e) {
  const cache = await caches.open(CACHE_FOTO);
  const guardado = await cache.match(e.request);
  if (guardado) return guardado;
  const r = await fetch(e.request);
  // Si no cabe en el dispositivo, la foto funciona igual, pero con internet
  if (r.status === 200) e.waitUntil(cache.put(e.request, r.clone()).catch(() => {}));
  return r;
}
