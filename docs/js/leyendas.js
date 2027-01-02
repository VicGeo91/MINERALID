/* MineralID · «Ver leyenda»: la leyenda de cada hoja MAGNA, a pantalla completa. Si está digitalizada se abre como lista
   (mapa/l/<clave>.json, de herramientas/mapa/digital.py; con «b», versión rápida de base.py: solo número y descripción); si no, o si se pide, la imagen original (.webp, de leyendas.py). */
'use strict';
const LEYENDAS = (() => {
  const dlg = $('ly-dlg'), caja = $('ly-vista'), elige = $('ly-elige'), boton = $('ly-abrir');
  let visor = null, dibujo = null, hoja = null, turno = 0, libre = '', datos = null, autores = '';
  const di = t => { $('ly-msg').textContent = t; $('ly-msg').hidden = !t; };
  const SVG = (n, a) => { const e = document.createElementNS('http://www.w3.org/2000/svg', n); for (const k in a) e.setAttribute(k, a[k]); return e; };
  const el = (n, c, ...h) => { const e = document.createElement(n); if (c) e.className = c; e.append(...h); return e; };
  const llano = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[_^{}]/g, '').toLowerCase();

  /* ---------- Leyenda digital ---------- */
  /* «Q_{1W_{A}}» con sus subíndices */
  function rotular(t) {
    const pila = [document.createDocumentFragment()];
    for (const q of t.match(/[_^]\{|\}|[^_^{}]+/g) || []) { if (q[1] === '{') { const e = document.createElement(q[0] === '_' ? 'sub' : 'sup'); pila[0].append(e); pila.unshift(e); } else if (q === '}') { if (pila.length > 1) pila.shift(); } else pila[0].append(q); }
    return pila.at(-1);
  }
  function casilla([n, color, an, al, tinta, d], simbolo) {
    if (!color) return el('span', 'ly-uni', el('b', '', n));   /* sin color leído */
    const filon = an === 'dique', s = SVG('svg', { class: 'ly-casilla', viewBox: an && !filon ? `0 0 ${an} ${al}` : '0 0 48 32', preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': 'true' });
    s.append(SVG('rect', { width: '100%', height: '100%', fill: filon ? '#FFFFFF' : color }));
    if (filon) s.append(SVG('path', { d: 'M26 0H44L22 32H4z', fill: color })); else if (d) s.append(SVG('path', { d, fill: tinta, 'fill-rule': 'evenodd' }));
    return el('span', 'ly-uni', ...(simbolo ? [] : [el('b', '', n)]), s);
  }
  function signo([an, al, ...tintas], escala) {
    const s = SVG('svg', { viewBox: `0 0 ${an} ${al}`, width: Math.max(1, an * escala).toFixed(1), height: Math.max(1, al * escala).toFixed(1), 'aria-hidden': 'true' });
    for (let i = 0; i < tintas.length; i += 2) s.append(SVG('path', { d: tintas[i + 1], fill: tintas[i], 'fill-rule': 'evenodd' }));
    return el('span', 'ly-signo', s);
  }
  /* Filas que cumplen la búsqueda: un número solo busca esa unidad; lo demás, en el texto, la edad y el grupo */
  function pintar(j, busca) {
    const q = llano(busca.trim()), num = /^\d+$/.test(q), palabras = q.split(/\s+/).filter(Boolean), va = (ns, ...t) => !q || (num ? ns.includes(q) : palabras.every(p => llano(t.join(' ')).includes(p)));
    const l = [], escala = 104 / Math.max(1, ...j.s.flatMap(g => g[1].map(x => x[1][0]))); let hay = 0;
    for (const [g, edades] of j.g) {
      const f = [];
      for (const [edad, duda, filas] of edades) {
        const r = filas.filter(([us, t]) => va(us.map(u => llano(u[0])), ...us.map(u => u[0]), t, edad, g)); if (!r.length) continue;
        if (edad) f.push(el('h4', '', edad, ...(duda ? [el('small', '', ' Edad sin comprobar: la lámina no la deja clara.')] : [])));
        f.push(el('ul', 'ly-filas', ...r.map(([us, t, corto]) => { hay += us.length; const s = us.some(u => !/^\d/.test(u[0])); return el('li', us.length > 1 ? 'ly-muchas' : s ? 'ly-letras' : j.b && !j.c ? 'ly-solo' : '', el('span', 'ly-unis', ...us.map(u => casilla(u, s))), el('span', '', ...(s && us.some(u => u[0]) ? [el('b', 'ly-simbolo', rotular(us.map(u => u[0]).join(' ')))] : []), ...(t ? [rotular(t)] : [el('small', '', 'Sin descripción en la base del IGME. Mira la lámina original.')]), ...(corto ? ['… ', el('small', '', 'Puede faltar el final.')] : []))); })));
      }
      if (f.length) l.push(el('h3', '', g), ...f);
    }
    if (!num) for (const [g, ss] of j.s) { const r = ss.filter(([t]) => va([], t, g)); if (r.length) { hay += r.length; l.push(el('h3', '', g), el('ul', 'ly-filas ly-signos', ...r.map(([t, s]) => el('li', '', signo(s, escala), el('span', '', rotular(t)))))); } }
    $('ly-lista').replaceChildren(...l); $('ly-nada').textContent = hay ? '' : 'No hay nada con eso en esta leyenda.'; $('ly-nada').hidden = !!hay;
  }
  const medir = u => new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok([i.naturalWidth, i.naturalHeight]); i.onerror = () => mal(new Error('imagen')); i.src = u; });
  function limpiar() { if (dibujo) dibujo.remove(); dibujo = null; if (libre) URL.revokeObjectURL(libre); libre = ''; }
  async function pieza(u0) { return await ZONAS.suelta(u0) || fetch(u0).then(r => { if (!r.ok) throw new Error('respuesta ' + r.status); return r.blob(); }); }
  function modo(digital) { $('ly-digital').hidden = !digital; caja.hidden = !!digital; $('ly-rapida').hidden = !(digital && datos.b); if (digital && datos.b) $('ly-rapida').textContent = `Versión rápida, con los textos de la base de datos del IGME. ${datos.c ? 'La casilla enseña el color de la unidad en el mapa, sin su trama; falta donde no se ha podido leer con seguridad. Las edades, las tramas y los signos' : 'Las edades, los colores y los signos'} están en la lámina original. Si la lámina usa letras en vez de números, guíate por la descripción.`; $('ly-autores').textContent = autores + (digital && datos.b ? ` Modificado: textos de su base de datos, con las tildes reparadas${datos.c ? ', y colores leídos en el mapa' : ''}.` : digital ? ' Modificado: textos, colores y signos pasados a digital a partir de la lámina, con tildes y abreviaturas corregidas. Las edades se han leído en el cuadro de la lámina.' : ' Modificado: imagen recortada y comprimida.'); }
  async function mostrar(imagen) {
    const n = ++turno, [clave, rotulo, , distinta, digital] = hoja.l[+elige.value || 0];
    limpiar(); datos = null; di('Cargando la leyenda…'); $('ly-cambia').hidden = !digital; $('ly-cambia').textContent = imagen === true ? 'Ver la leyenda digital' : 'Ver la lámina original';
    $('ly-h').textContent = `Leyenda de la hoja ${hoja.l.length > 1 || !/ y /.test(hoja.n) ? rotulo : hoja.n}`;
    $('ly-color').hidden = !distinta;
    if (digital && imagen !== true) try {
      const j = JSON.parse(await (await pieza(ZONAS.urlDigital(clave))).text()); if (n !== turno) return;
      datos = j; modo(true); $('ly-busca').value = ''; pintar(j, ''); $('ly-digital').scrollTop = 0; di(''); return;
    } catch (e) { if (n !== turno) return; $('ly-cambia').textContent = 'Ver la leyenda digital'; }   /* si falla, queda la lámina */
    modo(false); let u = '';
    try {
      const b = await pieza(ZONAS.urlLeyenda(clave));
      u = URL.createObjectURL(b); const [an, al] = await medir(u);
      if (n !== turno) { URL.revokeObjectURL(u); return; }
      libre = u; const c = [[-al, 0], [0, an]];
      if (!visor) { visor = L.map(caja, { crs: L.CRS.Simple, attributionControl: false, zoomControl: false, zoomSnap: 0, zoomDelta: 0.75, maxBoundsViscosity: 1, wheelPxPerZoomLevel: 90 }); L.control.zoom({ position: 'bottomright', zoomInTitle: 'Ampliar', zoomOutTitle: 'Reducir' }).addTo(visor); }
      visor.invalidateSize(); visor.setMinZoom(-10); visor.setMaxBounds(null);
      const entera = visor.getBoundsZoom(c), ancho = Math.log2(caja.clientWidth / an), z = Math.min(0, Math.max(entera, ancho));
      visor.setMaxZoom(1.5); visor.setView([-caja.clientHeight / 2 ** z / 2, an / 2], z, { animate: false });   /* empieza por arriba, a lo ancho */
      visor.setMinZoom(Math.min(entera, z)); visor.setMaxBounds(L.latLngBounds(c).pad(0.05));
      dibujo = L.imageOverlay(u, c, { alt: $('ly-h').textContent }).addTo(visor); di('');
    } catch (e) { if (u && u !== libre) URL.revokeObjectURL(u); if (n === turno) di(navigator.onLine ? 'No se ha podido cargar la leyenda. Prueba otra vez dentro de un momento.' : 'Sin conexión, y esta leyenda no está guardada. Se guardan con las zonas de «Usar sin conexión».'); }
  }
  /* El botón sigue a la hoja del centro del mapa */
  function de(h) { hoja = h && h.l && h.l.length ? h : null; boton.hidden = !hoja; }
  boton.addEventListener('click', () => {
    if (!hoja) return;
    elige.replaceChildren(...hoja.l.map(([, r], i) => new Option(`Hoja ${r}`, i))); $('ly-varias').hidden = hoja.l.length < 2;
    autores = `${$('ub-mapa-autores').textContent} Origen de los datos: ©CN Instituto Geológico y Minero de España (IGME), MAGNA 50, 2.ª serie.`;
    dlg.showModal(); mostrar();
  });
  elige.addEventListener('change', () => mostrar());
  $('ly-cambia').addEventListener('click', () => mostrar(!!datos));
  $('ly-busca').addEventListener('input', () => { if (datos) { pintar(datos, $('ly-busca').value); $('ly-digital').scrollTop = 0; } });
  $('ly-x').addEventListener('click', () => dlg.close());
  dlg.addEventListener('close', () => { turno++; limpiar(); });
  window.addEventListener('resize', () => { if (dlg.open && visor) visor.invalidateSize(); });
  return { de };
})();
