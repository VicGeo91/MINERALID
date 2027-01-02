/* MineralID · «Ver leyenda»: la leyenda original de cada hoja MAGNA, a pantalla completa.
   Las imágenes están en mapa/l/ y las genera herramientas/mapa/leyendas.py. */
'use strict';
const LEYENDAS = (() => {
  const dlg = $('ly-dlg'), caja = $('ly-vista'), elige = $('ly-elige'), boton = $('ly-abrir');
  let visor = null, dibujo = null, hoja = null, turno = 0, libre = '';
  const di = t => { $('ly-msg').textContent = t; $('ly-msg').hidden = !t; };
  const medir = u => new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok([i.naturalWidth, i.naturalHeight]); i.onerror = () => mal(new Error('imagen')); i.src = u; });
  function limpiar() { if (dibujo) dibujo.remove(); dibujo = null; if (libre) URL.revokeObjectURL(libre); libre = ''; }
  async function mostrar() {
    const n = ++turno, [clave, rotulo, , distinta] = hoja.l[+elige.value || 0];
    limpiar(); di('Cargando la leyenda…');
    $('ly-h').textContent = `Leyenda de la hoja ${hoja.l.length > 1 || !/ y /.test(hoja.n) ? rotulo : hoja.n}`;
    $('ly-color').hidden = !distinta;
    let u = '';
    try {
      const u0 = ZONAS.urlLeyenda(clave), g = await ZONAS.suelta(u0), b = g || await fetch(u0).then(r => { if (!r.ok) throw new Error('respuesta ' + r.status); return r.blob(); });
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
    $('ly-autores').textContent = `${$('ub-mapa-autores').textContent} Origen de los datos: ©CN Instituto Geológico y Minero de España (IGME), MAGNA 50, 2.ª serie. Modificado: imagen recortada y comprimida.`;
    dlg.showModal(); mostrar();
  });
  elige.addEventListener('change', mostrar);
  $('ly-x').addEventListener('click', () => dlg.close());
  dlg.addEventListener('close', () => { turno++; limpiar(); });
  window.addEventListener('resize', () => { if (dlg.open && visor) visor.invalidateSize(); });
  return { de };
})();
