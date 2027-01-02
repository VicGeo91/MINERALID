/* MineralID · mapa geológico de la pantalla de Ubicación (hojas MAGNA 50 unidas y límites del IGN).
   Las imágenes están en mapa/ y las genera herramientas/mapa/teselas.py. Sin ellas, el mapa no se muestra. */
'use strict';
const MAPA = (() => {
  const RAIZ = ZONAS.RAIZ, TABLA = 683;   /* enteros al principio de cada paquete: ver teselas.py */
  const caja = $('ub-mapa'), marco = $('ub-mapa-caja');
  let mapa = null, datos = null, limites = null, quitar = null, punto = null, circulo = null, ultimo = '', pendiente = null, avisar = null;
  const MENORES = /^(de|del|la|las|el|los|y|en|a)$/;
  const nombre = t => t.toLowerCase().split(' ').map((p, i) => (i && MENORES.test(p) ? p : p.replace(/^\p{L}/u, c => c.toUpperCase()))).join(' ');
  const dentro = (c, p) => p.lon >= c[0] && p.lat >= c[1] && p.lon <= c[2] && p.lat <= c[3];
  const hoja = p => (datos ? datos.hojas.find(h => dentro(h.caja, p)) : undefined);
  const titulo = h => `${h.n.includes(' y ') ? 'Hojas' : 'Hoja'} ${h.n}, ${nombre(h.nombre)}`;

  /* ---------- Paquetes: se pide solo el trozo de cada tesela ---------- */
  const tablas = new Map();
  async function trozo(url, desde, hasta) {
    const r = await fetch(url, { headers: { Range: `bytes=${desde}-${hasta - 1}` } });
    if (!r.ok) throw new Error('respuesta ' + r.status);
    const b = await r.arrayBuffer();
    return r.status === 206 ? b : b.slice(desde, hasta);   /* si el servidor no admite trozos, llega entero */
  }
  function tabla(k, g) {
    const c = g ? `${k}:${g.size}` : k;                                     /* la copia guardada puede ser de otra versión del mapa */
    if (!tablas.has(c)) {
      const t = (g ? g.slice(0, TABLA * 4).arrayBuffer() : trozo(`${RAIZ}p/${k}.bin`, 0, TABLA * 4)).then(b => { const v = new DataView(b); return Array.from({ length: TABLA }, (x, i) => v.getUint32(i * 4, true)); });
      t.catch(() => tablas.delete(c));
      tablas.set(c, t);
    }
    return tablas.get(c);
  }
  async function imagen(capa, z, x, y) {
    if (z < datos.zpaq) { const u = `${RAIZ}${capa ? 'limites' : 'magna'}/${z}/${x}/${y}.webp`, g = await ZONAS.suelta(u); if (g) return g; const r = await fetch(u); return r.ok ? r.blob() : null; }
    const d = z - datos.zpaq, px = x >> d, py = y >> d, k = `${px}_${py}`;
    if (!(k in datos.paquetes)) return null;
    const g = await ZONAS.paquete(k), t = await tabla(k, g), i = (4 ** d - 1) / 3 + (y - (py << d)) * 2 ** d + x - (px << d) + 341 * capa;
    return t[i + 1] > t[i] ? g ? g.slice(t[i], t[i + 1], 'image/webp') : new Blob([await trozo(`${RAIZ}p/${k}.bin`, t[i], t[i + 1])], { type: 'image/webp' }) : null;
  }
  const crearCapa = (capa, o) => {
    const c = L.gridLayer(o);
    c.createTile = (p, listo) => {
      const im = document.createElement('img'); im.alt = '';
      const fin = e => { if (im.src) URL.revokeObjectURL(im.src); listo(e || null, im); };
      im.onload = () => fin(); im.onerror = () => fin(new Error('imagen'));
      imagen(capa, p.z, p.x, p.y).then(b => { if (b) im.src = URL.createObjectURL(b); else { im.style.display = 'none'; listo(null, im); } }, e => listo(e, im));
      return im;
    };
    return c;
  };

  function citar() {
    const c = mapa.getCenter(), h = hoja({ lat: c.lat, lon: c.lng });
    $('ub-mapa-autores').textContent = h ? `${titulo(h)}. ${h.autores ? `Autores: ${h.autores}.` : 'El IGME no indica los autores en la ficha de esta hoja.'}` : '';
    $('ub-mapa-hoja').textContent = h ? titulo(h) : 'Sin hoja MAGNA en el centro del mapa'; LEYENDAS.de(h);
  }
  function crear() {
    const z = datos.caja, zona = L.latLngBounds([z[1], z[0]], [z[3], z[2]]);
    mapa = L.map(caja, { attributionControl: false, zoomControl: false, minZoom: datos.zmin, maxZoom: datos.zmax + 2, maxBounds: zona.pad(0.1), maxBoundsViscosity: 0.8 });
    L.control.zoom({ zoomInTitle: 'Acercar', zoomOutTitle: 'Alejar' }).addTo(mapa);
    const yo = L.control({ position: 'topleft' });
    yo.onAdd = () => { const b = L.DomUtil.create('button', 'btn ub-yo'); b.type = 'button'; b.title = 'Ver mi posición'; b.setAttribute('aria-label', 'Ver mi posición'); b.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><circle cx="12" cy="12" r="6"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg>'; L.DomEvent.disableClickPropagation(b); b.addEventListener('click', seguir); return b; };
    yo.addTo(mapa);
    quitar = L.control({ position: 'topright' });
    quitar.onAdd = () => { const b = L.DomUtil.create('button', 'btn ub-quitar'); b.type = 'button'; b.textContent = 'Cerrar'; b.title = 'Quitar el punto consultado'; L.DomEvent.disableClickPropagation(b); b.addEventListener('click', () => UBICACION.cerrar()); return b; };
    L.control.scale({ imperial: false }).addTo(mapa);
    const capa = (n, o) => crearCapa(n, Object.assign({ bounds: zona, minZoom: datos.zmin, maxZoom: datos.zmax + 2, maxNativeZoom: datos.zmax }, o));
    capa(0).addTo(mapa);
    limites = capa(1, { zIndex: 2 });
    if ($('ub-limites').checked) limites.addTo(mapa);
    mapa.on('moveend', citar);
    mapa.on('click', e => preguntar({ lat: e.latlng.lat, lon: e.latlng.lng }));
    mapa.fitBounds([[36, -9.3], [43.8, 3.3]]);   /* la Península; a las islas se llega moviendo el mapa */
    pintarPuntos(); pintarZonas(); mapa.on('zoomend', pintarZonas);
    if (pendiente) { const p = pendiente; pendiente = null; marcar(p); }
    if (avisar) avisar(mapa);
  }
  /* Los mensajes del mapa se quitan sin tener que tocar otro punto */
  function cerrar() { const c = document.createElement('button'); c.type = 'button'; c.className = 'btn'; c.textContent = 'Cerrar'; c.addEventListener('click', e => { e.stopPropagation(); mapa.closePopup(); caja.focus({ preventScroll: true }); }); return c; }
  /* Tocar no consulta directamente: así no se envía nada al IGME por un toque sin querer */
  function preguntar(p) {
    const d = L.DomUtil.create('div', 'ub-pregunta'), h = hoja(p), b = document.createElement('button'), t = document.createElement('p');
    t.textContent = h ? titulo(h) : 'Sin hoja MAGNA aquí';
    b.type = 'button'; b.className = 'btn primary'; b.textContent = 'Qué roca hay aquí';
    b.addEventListener('click', () => { mapa.closePopup(); UBICACION.consultar(p); });
    const a = document.createElement('button'); a.type = 'button'; a.className = 'btn'; a.textContent = 'Anotar este punto';
    a.addEventListener('click', () => { mapa.closePopup(); PANTALLA_LIBRETA.nuevo(p); });
    d.append(t, b, a, cerrar()); L.popup({ closeButton: false, minWidth: 180, maxWidth: 240, autoPanPaddingTopLeft: [62, 8], autoPanPaddingBottomRight: [8, 8] }).setLatLng([p.lat, p.lon]).setContent(d).openOn(mapa);
  }
  /* Señala el punto consultado; el círculo es la precisión del GPS */
  function marcar(p) {
    if (!mapa) { pendiente = p; return; }
    const k = p ? `${p.lat},${p.lon}` : '';
    if (k === ultimo) return;
    ultimo = k;
    [punto, circulo].forEach(x => x && x.remove()); punto = circulo = null; quitar.remove();
    $('ub-mapa-fuera').hidden = !p || !!hoja(p);
    if (!p || !hoja(p)) return;
    if (p.error) circulo = L.circle([p.lat, p.lon], { radius: p.error, color: '#234E9B', weight: 1, fillOpacity: 0.12, interactive: false }).addTo(mapa);
    punto = L.marker([p.lat, p.lon], { interactive: false, keyboard: false, icon: L.divIcon({ className: 'ub-pin', iconSize: [22, 22] }) }).addTo(mapa);
    quitar.addTo(mapa); mapa.setView([p.lat, p.lon], Math.max(mapa.getZoom(), datos.zmax), { animate: false });
  }
  $('ub-limites').addEventListener('change', e => { if (limites) { if (e.target.checked) limites.addTo(mapa); else limites.remove(); } });

  /* ---------- Puntos de la libreta ---------- */
  let campo = null, lista = [], alTocar = null;
  /* Símbolo de dirección y buzamiento: la raya sigue la dirección de la capa y el diente apunta hacia donde buza */
  function simbolo(q) {
    const d = q.buz === 0 ? 'M-13 0H13M0-13V13' : q.buz === 90 ? 'M-15 0H15M0-7V7' : 'M-15 0H15M0 0V-9', g = q.hacia * Math.PI / 180, x = 20 * Math.sin(g), y = -20 * Math.cos(g);
    return `<svg viewBox="-30 -30 60 60" width="60" height="60" aria-hidden="true"><g transform="rotate(${q.hacia})"><path d="${d}" stroke="#FFFFFF" stroke-width="7"/><path d="${d}" stroke="#111111" stroke-width="3"/></g>${q.buz % 90 ? `<text x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}">${q.buz}</text>` : ''}</svg>`;
  }
  function pintarPuntos() {
    if (!mapa) return;
    if (campo) campo.remove();
    campo = L.layerGroup();
    for (const p of lista) {
      const q = p.medidas.find(m => m.clase !== 'lineacion'), t = LIBRETA.TIPOS[p.tipo];
      L.marker([p.lat, p.lon], { title: `${p.codigo}, ${t[0].toLowerCase()}`, alt: `${p.codigo}, ${t[0].toLowerCase()}`, riseOnHover: true, icon: L.divIcon({ className: 'lb-marca', iconSize: q ? [60, 60] : [44, 44], html: q ? simbolo(q) : `<b class="lb-${p.tipo}">${t[1]}</b>` }) }).on('click', () => alTocar(p)).addTo(campo);
    }
    campo.addTo(mapa);
  }
  const puntos = (l, f) => { lista = l; alTocar = f; pintarPuntos(); };
  const ver = p => { if (mapa) mapa.setView([p.lat, p.lon], Math.max(mapa.getZoom(), datos.zmax), { animate: false }); };

  /* ---------- Posición por GPS: no consulta nada, funciona sin cobertura ---------- */
  let reloj = null, yoP = null, yoC = null, centrar = false, parado = false, ultima = null;
  const avisa = t => { $('ub-mapa-yo').textContent = t; $('ub-mapa-yo').hidden = !t; };
  function parar() { if (reloj !== null) navigator.geolocation.clearWatch(reloj); reloj = null; ultima = null; }
  /* Si el mapa ya sigue el GPS, vale su posición: quieto, puede que no llegue otra lectura y pedirla se quedaría esperando */
  const posicion = (ok, mal) => { if (ultima) ok(ultima); else navigator.geolocation.getCurrentPosition(ok, mal, { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }); };
  function seguir() {
    if (!navigator.geolocation) { avisa('Este navegador no da la ubicación.'); return; }
    centrar = true; parar(); avisa('Buscando tu posición…');
    reloj = navigator.geolocation.watchPosition(r => {
      ultima = r;
      const c = [r.coords.latitude, r.coords.longitude], e = r.coords.accuracy;
      if (!yoP) { yoC = L.circle(c, { radius: e, color: '#0B6E8F', weight: 1, fillOpacity: 0.12, interactive: false }).addTo(mapa); yoP = L.marker(c, { interactive: false, keyboard: false, icon: L.divIcon({ className: 'ub-pin ub-pin-yo', iconSize: [20, 20] }) }).addTo(mapa); }
      yoP.setLatLng(c); yoC.setLatLng(c).setRadius(e);
      const h = hoja({ lat: c[0], lon: c[1] }); avisa(`Estás en ${c[0].toFixed(5).replace('.', ',')}; ${c[1].toFixed(5).replace('.', ',')} (±${Math.round(e)} m)${h ? '' : '. Aquí el mapa no tiene ninguna hoja'}.`);
      if (centrar) { centrar = false; if (h) mapa.setView(c, Math.max(mapa.getZoom(), datos.zmax), { animate: false }); }
    }, e => { ultima = null; if (e.code === 1) parar(); avisa(e.code === 1 ? 'La app no tiene permiso para ver tu ubicación. Actívalo en los ajustes del navegador.' : 'No se encuentra tu posición. Sal a cielo abierto y espera un momento.'); }, { enableHighAccuracy: true, timeout: 30000, maximumAge: 5000 });
  }
  /* Con la app en segundo plano se para, para no gastar batería */
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (reloj !== null) { parar(); parado = true; } } else if (parado) { parado = false; seguir(); centrar = false; } });

  /* ---------- Zonas guardadas ---------- */
  let marcos = null, guardadas = [];
  const limitesDe = k => { const [x, y] = k.split('_').map(Number), n = 2 ** datos.zpaq, la = v => Math.atan(Math.sinh(Math.PI * (1 - 2 * v / n))) * 180 / Math.PI; return [[la(y + 1), x / n * 360 - 180], [la(y), (x + 1) / n * 360 - 180]]; };
  /* De lejos se ve qué parte está guardada; de cerca estorbaría */
  function pintarZonas() {
    if (!mapa) return; if (marcos) marcos.remove(); marcos = L.layerGroup(); if (mapa.getZoom() > 10) return;
    new Set(guardadas.flatMap(z => z.paquetes)).forEach(k => L.rectangle(limitesDe(k), { color: '#234E9B', weight: 2, dashArray: '5 4', fillOpacity: 0.08, interactive: false }).addTo(marcos)); marcos.addTo(mapa);
  }
  const zonas = l => { guardadas = l; pintarZonas(); };
  const vista = () => { if (!mapa) return []; const b = mapa.getBounds(); return ZONAS.enVista({ o: b.getWest(), s: b.getSouth(), e: b.getEast(), n: b.getNorth() }, datos.paquetes, datos.zpaq); };
  const lugar = () => { if (!mapa) return ''; const c = mapa.getCenter(), h = hoja({ lat: c.lat, lon: c.lng }); return h ? nombre(h.nombre).slice(0, 60) : ''; };
  const encuadrar = l => { if (!mapa || !l.length) return; const b = L.latLngBounds(l.flatMap(limitesDe)); mapa.setView(b.getCenter(), Math.max(datos.zpaq, mapa.getBoundsZoom(b)), { animate: false }); };
  const red = () => { $('ub-sinred').hidden = navigator.onLine; };

  async function preparar() {
    try { datos = await ZONAS.indice(); } catch (e) { datos = null; }
    if (!datos) return;
    marco.hidden = false; red(); ['online', 'offline'].forEach(e => window.addEventListener(e, red)); PANTALLA_ZONAS.pintar();
    /* La pestaña empieza oculta: el mapa se crea cuando ya tiene tamaño */
    new ResizeObserver(() => { if (!caja.clientWidth) return; if (mapa) mapa.invalidateSize(); else crear(); }).observe(caja);
  }
  document.addEventListener('DOMContentLoaded', preparar);
  return { marcar, cerrar, hoja, nombre, puntos, ver, posicion, zonas, vista, lugar, encuadrar, alCrear: f => { avisar = f; if (mapa) f(mapa); }, datos: () => datos };
})();
