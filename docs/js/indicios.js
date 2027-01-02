'use strict';
/* MineralID · indicios mineros del IGME (BDMIN) sobre el mapa. Los datos van con la app (datos/indicios.json,
   los genera herramientas/mapa/indicios.py) y por eso se ven sin conexión. Usa mapa.js e igme.js. */
const INDICIOS = (() => {
  /* Grupos tal como los da el IGME: siglas y color del símbolo. Las siglas bastan para distinguirlos sin el color */
  const GRUPOS = {
    'Pb, Zn, Ag': ['Pb', '#3B4A8C'], 'Fe, Mn, Ti': ['Fe', '#8C2F1B'], 'Cu': ['Cu', '#0B6B52'], 'Sn, W, Mo, Bi': ['Sn', '#5B3A8E'],
    'Energéticos (carbones)': ['C', '#1F1F1F'], 'Au, Ag, As': ['Au', '#7A5200'], 'F, Ba, Sr': ['F', '#0F6080'], 'Minerales industriales': ['MI', '#5A5A5A'],
    'Pyr, S, sulfuros complejos': ['Py', '#6B5E00'], 'Sb (As, Ag, Hg, Au)': ['Sb', '#4B5D2A'], 'Sales: de Mg, Na, K; glauberita, thenardita, yeso': ['Sal', '#A0355F'],
    'U, radiactivos': ['U', '#3E6B00'], 'P': ['P', '#7A4B2E'], 'Energéticos (rocas bituminosas)': ['RB', '#3D2B1F'], 'Hg': ['Hg', '#B3121D'],
    'Co, Ni, Bi, Ag': ['Co', '#1747B0'], 'Cr, Ni, Pt, EGP': ['Cr', '#00605F'], 'Al, alunita, bauxita': ['Al', '#9A3D12'], 'Energéticos (petróleos)': ['Pe', '#2B2B45'],
    'Piedras preciosas y semipreciosas': ['Gm', '#8A1E8A'], 'Li, Be, Nb, Ta, Zr, Ti, tierras raras': ['Li', '#7B2D52']
  };
  const grupo = a => GRUPOS[a] || ['?', '#444444'];
  const LADO = 72;   /* píxeles de cada casilla: lo que cae en la misma se junta */

  /* «Halita, sal gema» es una sola sustancia con dos nombres */
  const sustancias = t => t.replace('Halita, sal gema', 'Halita (sal gema)').split(', ').filter(Boolean);
  function abrir(j) {
    const c = j.campos, v = (p, k) => j.dic[k][p[4 + c.indexOf(k)]];
    return j.puntos.map(p => ({
      lon: p[0], lat: p[1], codigo: p[2], nombre: p[3], sustancias: sustancias(v(p, 'Sustancia')), grupo: v(p, 'Asociacion_mineral'), forma: v(p, 'Morfologia'),
      tam: v(p, 'Tamaño_indicio'), edad: IGME.edades(v(p, 'Edad_inferior'), v(p, 'Edad_superior')), municipio: v(p, 'Municipio'), provincia: v(p, 'Provincia')
    }));
  }
  const contar = l => { const n = new Map(); l.forEach(p => p.sustancias.forEach(s => n.set(s, (n.get(s) || 0) + 1))); return [...n].sort((a, b) => a[0].localeCompare(b[0], 'es')); };
  /* Casillas fijas sobre el terreno: al mover el mapa los grupos no cambian */
  function juntar(l, aPixel) {
    const m = new Map();
    for (const p of l) { const q = aPixel(p), k = Math.floor(q.x / LADO) + '_' + Math.floor(q.y / LADO); if (m.has(k)) m.get(k).push(p); else m.set(k, [p]); }
    return [...m.values()];
  }
  if (typeof module !== 'undefined') { module.exports = { GRUPOS, abrir, contar, juntar, sustancias }; return module.exports; }

  /* ---------- Pantalla ---------- */
  const caja = $('in-caja'), ver = $('in-ver'), filtro = $('in-filtro');
  let mapa = null, todos = null, datos = null, capa = null, carga = null;
  const num = n => n.toLocaleString('es-ES', { useGrouping: 'always' }), nuevo = (e, t, c) => { const x = document.createElement(e); if (t) x.textContent = t; if (c) x.className = c; return x; };
  const titulo = p => p.sustancias.join(', ') || p.grupo;
  const sitio = p => (p.municipio ? `${p.municipio} (${MAPA.nombre(p.provincia)})` : MAPA.nombre(p.provincia));
  const globo = (p, d) => { d.append(MAPA.cerrar()); return L.popup({ closeButton: false, minWidth: 200, maxWidth: 240, maxHeight: 360, offset: [0, -8], autoPanPaddingTopLeft: [62, 8], autoPanPaddingBottomRight: [8, 8] }).setLatLng([p.lat, p.lon]).setContent(d).openOn(mapa); };

  function ficha(p) {
    const d = nuevo('div', '', 'in-ficha'), l = nuevo('dl');
    d.append(nuevo('b', titulo(p)));
    for (const [k, v] of [['Mina o lugar', p.nombre], ['Grupo', p.grupo], ['Forma', p.forma], ['Tamaño', p.tam], ['Edad', p.edad], ['Municipio', sitio(p)], ['Código IGME', p.codigo]]) l.append(nuevo('dt', k), nuevo('dd', v || 'sin dato'));
    d.append(l, nuevo('small', `Fuente: IGME, BDMIN (${datos.revision})`)); globo(p, d);
  }
  function relacion(l) {
    const d = nuevo('div', '', 'in-ficha'); d.append(nuevo('b', `${l.length} indicios en este sitio`));
    l.forEach(p => { const b = nuevo('button', p.nombre ? `${titulo(p)}. ${p.nombre}` : titulo(p), 'btn'); b.type = 'button'; b.addEventListener('click', e => { e.stopPropagation(); ficha(p); }); d.append(b); });
    globo(l[0], d);
  }
  function acercar(l) {
    const b = L.latLngBounds(l.map(p => [p.lat, p.lon])), z = mapa.getZoom(), max = mapa.getMaxZoom();
    if (z >= max || b.getNorth() - b.getSouth() + b.getEast() - b.getWest() < 2e-4) relacion(l);
    else mapa.setView(b.getCenter(), Math.min(max, Math.max(z + 1, mapa.getBoundsZoom(b))));
  }
  function pintar() {
    if (capa) { capa.remove(); capa = null; }
    if (!mapa || !todos || !ver.checked) return;
    const s = filtro.value, l = s ? todos.filter(p => p.sustancias.includes(s)) : todos, v = mapa.getBounds(), m = v.pad(0.15), z = mapa.getZoom();
    capa = L.layerGroup();
    for (const g of juntar(l.filter(p => m.contains([p.lat, p.lon])), p => mapa.project([p.lat, p.lon], z))) {
      const uno = g.length === 1, p = g[0], [sigla, color] = grupo(p.grupo), t = uno ? `Indicio de ${titulo(p)}` : `${num(g.length)} indicios mineros`;
      const c = uno ? [p.lat, p.lon] : [g.reduce((a, q) => a + q.lat, 0) / g.length, g.reduce((a, q) => a + q.lon, 0) / g.length];
      L.marker(c, { title: t, alt: t, zIndexOffset: -1000, icon: L.divIcon({ className: 'in-marca', iconSize: [44, 44], html: uno ? `<b style="background:${color}">${sigla}</b>` : `<b class="in-varios">${num(g.length)}</b>` }) }).on('click', () => (uno ? ficha(p) : acercar(g))).addTo(capa);
    }
    capa.addTo(mapa);
    const n = l.filter(p => v.contains([p.lat, p.lon])).length;
    $('in-cuenta').textContent = `${s || 'Indicios mineros'}: ${num(n)} en esta vista, ${num(l.length)} en toda España.${n || !l.length ? '' : ' Aleja el mapa para verlos.'}`;
  }
  async function cargar() {
    const r = await fetch('datos/indicios.json'); if (!r.ok) throw new Error('respuesta ' + r.status);
    datos = await r.json(); todos = abrir(datos);
    for (const [s, n] of contar(todos)) filtro.append(new Option(`${s} (${num(n)})`, s));
    for (const [g, [sigla, color]] of Object.entries(GRUPOS)) { const li = nuevo('li'), b = nuevo('b', sigla); b.style.background = color; li.append(b, nuevo('span', g)); $('in-siglas').append(li); }
    $('in-fuente').textContent = `Origen de los datos: ${datos.fuente}. Última revisión: ${datos.revision}; consultado el ${new Date(datos.consulta + 'T12:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })}. De ${num(datos.total)} indicios se muestran ${num(todos.length)}: los otros ${num(datos.total - todos.length)} tienen coordenadas que no caen en la provincia que indica su ficha.`;
  }
  ver.addEventListener('change', async () => {
    caja.hidden = !ver.checked; if (mapa) mapa.closePopup();
    if (ver.checked && !todos) {
      $('in-cuenta').textContent = 'Cargando los indicios…';
      try { await (carga = carga || cargar()); } catch (e) { carga = null; $('in-cuenta').textContent = 'No se han podido cargar los indicios. Cierra la app, ábrela con conexión y prueba otra vez.'; return; }
    }
    pintar();
  });
  filtro.addEventListener('change', () => { if (mapa) mapa.closePopup(); pintar(); });
  MAPA.alCrear(m => { mapa = m; mapa.on('moveend', pintar); pintar(); });
  return { GRUPOS };
})();
