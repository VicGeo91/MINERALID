'use strict';
/* MineralID · zonas del mapa guardadas para usarlas sin conexión. Cada zona es una lista de paquetes (ver teselas.py).
   La caché no empieza por «mineralid-»: así no se borra al actualizar la app. */
const ZONAS = (() => {
  /* Publicado, el mapa vive en su propio repositorio: no cabe junto a la app */
  const RAIZ = (typeof location !== 'undefined' && location.hostname.endsWith('.github.io') ? '../MINERALID-mapa/' : 'mapa/'), CACHE = 'mapa-mineralid', CLAVE = 'mineralid-zonas';
  const urlLeyenda = k => `${RAIZ}l/${k}.webp`, urlDigital = k => `${RAIZ}l/${k}.json`, url = k => (k.startsWith('l/') ? urlLeyenda(k.slice(2)) : k.startsWith('d/') ? urlDigital(k.slice(2)) : `${RAIZ}p/${k}.bin`);   /* una pieza es un paquete del mapa (x_y) o una leyenda: su imagen (l/clave) o la digital (d/clave) */
  const MB = b => (b < 1e5 ? '0,1 MB' : b < 9.95e6 ? `${(b / 1e6).toFixed(1).replace('.', ',')} MB` : `${Math.round(b / 1e6)} MB`);

  /* ---------- Cuentas: sin tocar el dispositivo ---------- */
  /* Teselas sueltas (zooms menores) que hacen falta para ver el paquete al alejarse */
  function sueltas(k, zpaq, zmin) {
    const [x, y] = k.split('_').map(Number), l = [];
    for (let z = zpaq - 1; z >= zmin; z--) for (const c of ['magna', 'limites']) l.push(`${RAIZ}${c}/${z}/${x >> zpaq - z}/${y >> zpaq - z}.webp`);
    return l;
  }
  /* Paquetes que tocan un rectángulo { o, s, e, n } en grados */
  function enVista(c, paquetes, zpaq) {
    const n = 2 ** zpaq, X = v => Math.floor((v + 180) / 360 * n), Y = v => Math.floor((1 - Math.asinh(Math.tan(v * Math.PI / 180)) / Math.PI) / 2 * n), l = [];
    for (let y = Y(c.n); y <= Y(c.s); y++) for (let x = X(c.o); x <= X(c.e); x++) if (`${x}_${y}` in paquetes) l.push(`${x}_${y}`);
    return l;
  }
  /* Leyendas de las hojas que tocan los paquetes: { 'l/clave': bytes, 'd/clave': bytes } */
  function leyendas(paquetes, datos) {
    const n = 2 ** datos.zpaq, la = v => Math.atan(Math.sinh(Math.PI * (1 - 2 * v / n))) * 180 / Math.PI, r = {};
    const C = paquetes.map(k => { const [x, y] = k.split('_').map(Number); return [x / n * 360 - 180, la(y + 1), (x + 1) / n * 360 - 180, la(y)]; });
    for (const h of datos.hojas) if (h.l && C.some(c => h.caja[0] < c[2] && h.caja[2] > c[0] && h.caja[1] < c[3] && h.caja[3] > c[1])) for (const [k, , b, , d] of h.l) { r['l/' + k] = b; if (d) r['d/' + k] = d; }
    return r;
  }
  /* Al borrar una zona, solo sobran los paquetes que no usa ninguna otra */
  const sobran = (zona, resto) => zona.paquetes.filter(k => !resto.some(z => z.paquetes.includes(k)));
  const puro = { sueltas, enVista, sobran, MB, leyendas, urlLeyenda, urlDigital };
  if (typeof document === 'undefined') return puro;

  /* ---------- Lista ---------- */
  const lista = () => { try { const l = JSON.parse(localStorage.getItem(CLAVE)); return Array.isArray(l) ? l.filter(z => z && Array.isArray(z.paquetes)) : []; } catch (e) { return []; } };
  const escribir = l => localStorage.setItem(CLAVE, JSON.stringify(l));
  const cache = () => (window.caches ? caches.open(CACHE) : Promise.reject(new Error('sin caché')));

  /* ---------- Lectura ---------- */
  const abiertos = new Map();
  async function guardado(u) { try { const r = await (await cache()).match(u); return r ? r.blob() : null; } catch (e) { return null; } }
  /* El paquete entero si está guardado; si no, null. Se recuerda la respuesta: se pregunta por cada tesela */
  function paquete(k) { if (!abiertos.has(k)) abiertos.set(k, guardado(url(k))); return abiertos.get(k); }
  /* El índice se guarda al verlo con conexión; sin ella se usa esa copia */
  async function indice() {
    const u = RAIZ + 'mapa.json';
    try { const r = await fetch(u); if (r.ok) { const c = r.clone(); cache().then(q => q.put(u, c)).catch(() => {}); return await r.json(); } if (r.status === 404) return null; } catch (e) { /* sin conexión */ }
    const b = await guardado(u); return b ? JSON.parse(await b.text()) : null;
  }
  /* Qué piezas siguen en el dispositivo: el navegador puede borrarlos si falta espacio */
  async function presentes() { try { return new Set((await (await cache()).keys()).map(r => /\/p\/(\d+_\d+)\.bin$|\/l\/([^/]+)\.(webp|json)$/.exec(r.url)).filter(Boolean).map(m => m[1] || (m[3] === 'webp' ? 'l/' : 'd/') + m[2])); } catch (e) { return new Set(); } }

  /* ---------- Guardar y borrar ---------- */
  async function bajar(u, corte, avance) {
    const r = await fetch(u, { signal: corte, cache: 'no-store' }); if (!r.ok) throw new Error('respuesta ' + r.status);
    const l = r.body.getReader(), p = []; for (;;) { const { done, value } = await l.read(); if (done) break; p.push(value); avance(value.length); }
    return new Blob(p);
  }
  async function guardar(nombre, paquetes, datos, corte, avance) {
    const c = await cache(), ya = await presentes(), ley = leyendas(paquetes, datos), pesa = k => (k in ley ? ley[k] : datos.paquetes[k]), viejos = new Set(lista().filter(z => z.version !== datos.version).flatMap(z => z.paquetes)), faltan = paquetes.concat(Object.keys(ley)).filter(k => !ya.has(k) || viejos.has(k)), total = faltan.reduce((s, k) => s + pesa(k), 0), nuevos = []; let n = 0;
    try {
      for (const k of faltan) {
        const b = await bajar(url(k), corte, x => { n += x; avance(n, total); });
        if (b.size !== pesa(k)) throw new Error('incompleto');
        if (!ya.has(k)) nuevos.push(k);
        await c.put(url(k), new Response(b)); abiertos.delete(k);
      }
      for (const u of new Set(paquetes.flatMap(k => sueltas(k, datos.zpaq, datos.zmin)))) { const r = await fetch(u, { signal: corte }); if (r.ok) await c.put(u, r); else if (r.status !== 404) throw new Error('respuesta ' + r.status); }
      const z = { id: Date.now().toString(36), nombre, paquetes, bytes: paquetes.concat(Object.keys(ley)).reduce((s, k) => s + pesa(k), 0), fecha: Date.now(), version: datos.version };
      /* Las zonas que comparten todos sus paquetes con esta quedan también al día */
      escribir([z].concat(lista().map(q => (q.paquetes.every(k => paquetes.includes(k)) ? Object.assign(q, { version: datos.version }) : q)))); return z;
    } catch (e) { for (const k of nuevos) { await c.delete(url(k)).catch(() => {}); abiertos.delete(k); } throw e; }
  }
  async function borrar(id, datos) {
    const l = lista(), z = l.find(q => q.id === id); if (!z) return; const resto = l.filter(q => q !== z), c = await cache();
    const usadas = leyendas(resto.flatMap(q => q.paquetes), datos), l2 = [...await presentes()].filter(k => k.includes('/') && !(k in usadas));   /* las leyendas que ya no usa ninguna zona */
    escribir(resto); for (const k of sobran(z, resto).concat(l2)) { await c.delete(url(k)); abiertos.delete(k); }
  }
  async function renovar(z, datos, corte, avance) { const c = await guardar(z.nombre, z.paquetes.filter(k => k in datos.paquetes), datos, corte, avance); escribir(lista().filter(q => q.id !== z.id)); return c; }
  return Object.assign({ RAIZ, lista, paquete, suelta: guardado, indice, presentes, guardar, borrar, renovar }, puro);
})();
if (typeof module !== 'undefined' && module.exports) module.exports = ZONAS;
