'use strict';
/* MineralID · cuadro «Usar sin conexión»: guarda lo que se ve en el mapa y enseña las zonas guardadas. */
const PANTALLA_ZONAS = (() => {
  const dlg = $('zn-dlg'), MAX = 200e6; let vista = [], corte = null;
  const di = (t, mal) => { $('zn-msg').textContent = t; $('zn-msg').className = mal ? 'note bad' : 'hint'; };
  const dia = f => new Date(f).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
  async function pintar() {
    const d = MAPA.datos(), l = ZONAS.lista(), hay = await ZONAS.presentes(), ley = ZONAS.leyendas(vista, d), piezas = vista.concat(Object.keys(ley)), faltan = piezas.filter(k => !hay.has(k)), peso = faltan.reduce((s, k) => s + (k in ley ? ley[k] : d.paquetes[k]), 0), todo = vista.length && !faltan.length && l.some(z => z.version === d.version && vista.every(k => z.paquetes.includes(k)));
    $('zn-abrir').textContent = l.length ? `Usar sin conexión (${l.length})` : 'Usar sin conexión';
    const grande = peso > MAX;
    $('zn-que').textContent = !vista.length ? 'En esta parte del mapa no hay hojas.' : todo ? 'Lo que ves en el mapa ya está guardado.' : grande ? `Lo que ves en el mapa ocupa ${ZONAS.MB(peso)}. Es demasiado: cierra este cuadro, acércate a tu zona y vuelve a probar.` : `Se guardará lo que ves en el mapa y sus alrededores: ${ZONAS.MB(peso)}${faltan.length < piezas.length ? '. El resto ya lo tienes' : ''}.`;
    $('zn-form').hidden = !vista.length || todo || grande;
    $('zn-lista').innerHTML = l.map(z => {
      const rota = z.paquetes.some(k => !hay.has(k)), vieja = z.version !== d.version, sin = !rota && !vieja && Object.keys(ZONAS.leyendas(z.paquetes, d)).some(k => !hay.has(k));
      return `<li data-id="${esc(z.id)}"><div><b>${esc(z.nombre)}</b><small>${ZONAS.MB(z.bytes)} · ${dia(z.fecha)}${rota ? ' · Incompleta: el navegador ha borrado una parte' : vieja ? ' · Hay un mapa más nuevo' : sin ? ' · Faltan las leyendas' : ''}</small></div><div class="actions"><button type="button" class="btn" data-zn="ver">Ver</button>${rota || vieja ? '<button type="button" class="btn" data-zn="renovar">Volver a bajar</button>' : sin ? '<button type="button" class="btn" data-zn="renovar">Añadir leyendas</button>' : ''}<button type="button" class="btn" data-zn="borrar">Borrar</button></div></li>`;
    }).join('') || '<li class="hint">Aún no has guardado ninguna.</li>';
    MAPA.zonas(l);
  }
  /* Una descarga cada vez, con avance y botón para pararla */
  async function bajar(f, hecho) {
    if (!navigator.onLine) { di('Ahora no hay conexión. Guarda la zona antes de salir al campo.', true); return; }
    corte = new AbortController(); dlg.classList.add('ocupado'); $('zn-parar').hidden = false; $('zn-barra').hidden = false; $('zn-barra').value = 0; di('Empezando…');
    try {
      if (navigator.storage && navigator.storage.persist) await navigator.storage.persist().catch(() => {});   /* que el navegador no lo borre para hacer sitio */
      const z = await f(corte.signal, (n, t) => { $('zn-barra').value = t ? n / t : 1; di(`Bajando ${ZONAS.MB(n)} de ${ZONAS.MB(t)}. No cierres la app.`); });
      di(`${hecho}: ${z.nombre}.`);
    } catch (e) {
      di(e.name === 'AbortError' ? 'Descarga parada. No se ha guardado nada.' : e.name === 'QuotaExceededError' ? 'No hay espacio en el dispositivo. Borra alguna zona o acércate más en el mapa.' : 'La descarga se ha cortado y no se ha guardado. Prueba otra vez con mejor conexión.', e.name !== 'AbortError');
    }
    corte = null; dlg.classList.remove('ocupado'); $('zn-parar').hidden = $('zn-barra').hidden = true; await pintar();
  }
  $('zn-abrir').addEventListener('click', async () => { vista = MAPA.vista(); $('zn-nombre').value = MAPA.lugar(); if (!corte) di(''); await pintar(); dlg.showModal(); });
  $('zn-form').addEventListener('submit', e => { e.preventDefault(); if (corte) return; const n = $('zn-nombre').value.trim() || 'Zona guardada'; bajar((c, a) => ZONAS.guardar(n, vista, MAPA.datos(), c, a), 'Guardada'); });
  $('zn-parar').addEventListener('click', () => corte && corte.abort());
  $('zn-lista').addEventListener('click', async e => {
    const b = e.target.closest('[data-zn]'); if (!b || corte) return; const z = ZONAS.lista().find(q => q.id === b.closest('li').dataset.id); if (!z) return;
    if (b.dataset.zn === 'ver') { dlg.close(); MAPA.encuadrar(z.paquetes); }
    else if (b.dataset.zn === 'renovar') bajar((c, a) => ZONAS.renovar(z, MAPA.datos(), c, a), 'Al día');
    else if (window.confirm(`¿Borrar «${z.nombre}» de este dispositivo? Podrás volver a bajarla con conexión. Tus puntos de la libreta no se tocan.`)) { try { await ZONAS.borrar(z.id, MAPA.datos()); di('Borrada.'); } catch (x) { di('No se ha podido borrar.', true); } pintar(); }
  });
  $('zn-x').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  return { pintar };
})();
