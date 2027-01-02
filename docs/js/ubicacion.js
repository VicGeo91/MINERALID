/* MineralID · pantalla de Ubicación. Las consultas están en igme.js y, si GEODE falla, en respaldo.js. */
'use strict';
const UBICACION = (() => {
  const CLAVE = 'mineralid-puntos', MAX = 50;
  const PARTES = ['geode', 'magna', 'indicios'];
  let turno = 0, actual = null, todos = false;
  const hoy = () => new Date().toLocaleDateString('es-ES');
  const dist = m => (m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1).replace('.', ',')} km`);
  const coord = p => `${p.lat.toFixed(5).replace('.', ',')}; ${p.lon.toFixed(5).replace('.', ',')}`;

  /* ---------- Puntos guardados, solo en este dispositivo ---------- */
  const leer = () => { try { const l = JSON.parse(localStorage.getItem(CLAVE)); return Array.isArray(l) ? l.filter(p => p && isFinite(p.lat) && isFinite(p.lon)) : []; } catch (e) { return []; } };
  const escribir = l => { try { localStorage.setItem(CLAVE, JSON.stringify(l.slice(0, MAX))); return true; } catch (e) { return false; } };
  function guardar(p) {
    const u = p.geode || p.respaldo;
    if (!u || !u.unidades.length) return;
    const { lat, lon, error, fecha, geode, respaldo, magna, indicios } = p;
    /* El mismo sitio (menos de 20 m) se sustituye */
    escribir([{ lat, lon, error, fecha, geode, respaldo, magna, indicios }].concat(leer().filter(q => IGME.distancia(p, q) > 20)));
    pintarGuardados();
  }
  function pintarGuardados() {
    const l = leer();
    $('ub-guardados').hidden = !l.length;
    $('ub-lista').innerHTML = l.map((p, i) => `<li><button type="button" class="btn" data-punto="${i}"><b>${esc((((p.geode || p.respaldo || {}).unidades || [])[0] || {}).nombre || 'Sin unidad')}</b><small>${p.geode ? '' : 'Mapa 1:1.000.000 · '}${esc(p.magna && p.magna.hoja ? `Hoja ${p.magna.hoja.n}, ${p.magna.hoja.nombre} · ` : '')}${esc(p.fecha || '')}</small></button></li>`).join('');
  }

  /* ---------- Resultado ---------- */
  const enlacesHoja = n => { const d = 'https://info.igme.es/cartografiadigital/datos/magna50/'; return [['Mapa de la hoja (JPG)', `${d}jpgs/d${Math.floor(n / 100)}_G50/Editado_MAGNA50_${n}.jpg`], ['Memoria (PDF)', `${d}memorias/MMagna${String(n).padStart(4, '0')}.pdf`]]; };
  function msg(t, mal) { const m = $('ub-msg'); m.textContent = t; m.hidden = !t; m.className = 'banner' + (mal ? ' no' : ''); }
  const espera = '<p class="sum">Consultando…</p>', fallo = '<p class="r-flag">No se pudo consultar. Prueba otra vez dentro de un momento.</p>';
  function pintar() {
    const p = actual; $('ub-res').hidden = !p; MAPA.marcar(p); if (!p) return;
    const g = p.geode, r = !g && p.respaldo, m = p.magna, d = p.indicios, est = k => (!p.falla ? '<p class="sum">Este dato no se pudo consultar al guardar el punto.</p>' : p.falla[k] ? fallo : espera);   /* los guardados no llevan «falla» */
    $('ub-punto').textContent = `Punto ${coord(p)}${p.error ? ` · precisión ±${Math.round(p.error)} m` : ''}${p.fecha ? ` · consultado el ${p.fecha}` : ''}`;
    $('ub-titulo').textContent = r ? 'Litología general (mapa 1:1.000.000)' : 'Unidad geológica (GEODE)';
    $('ub-escala').textContent = r ? 'Mapa a escala 1:1.000.000: da la litología general de la zona. No sirve para situar contactos ni para rocas de poca extensión.' : 'Mapas a escala 1:50.000: cerca de un contacto, la roca real puede ser la de la unidad vecina.';
    $('ub-geode').innerHTML = r ? (!r.unidades.length ? '<p>El mapa de respaldo no tiene datos en este punto. Puede estar en el mar o fuera de España.</p>'
      : r.unidades.map(u => `<h2>${esc(u.nombre)}</h2>${u.original ? '<p class="sum">Texto original en inglés.</p>' : ''}${u.edad ? `<p>${esc(u.edad)}</p>` : ''}`).join('') + (r.canarias ? '<p class="sum">Sin edad: las de este mapa no son fiables en Canarias.</p>' : ''))
      : !g && p.falla && p.falla.geode && !p.falla.respaldo ? '<p class="sum">GEODE no responde. Consultando el mapa de respaldo…</p>'
      : !g ? est('geode') : !g.unidades.length ? '<p>GEODE no tiene ninguna unidad en este punto. Puede estar en el mar o fuera de España.</p>'
      : g.unidades.map(u => `<h2>${esc(u.nombre)}</h2>${u.edad ? `<p>${esc(u.edad)}</p>` : ''}`).join('') + (g.zona ? `<p class="sum">${esc(g.zona)}</p>` : '');
    $('ub-aviso').hidden = !(g && g.vecinas.length);
    $('ub-aviso').innerHTML = g && g.vecinas.length ? `<p><b>Estás cerca de un contacto.</b> A menos de ${Math.round(Math.min(300, Math.max(IGME.CERCA_M, p.error || 0)))} m también hay:</p><ul>${g.vecinas.map(v => `<li>${esc(v.nombre)}${v.edad ? ` <span class="cf">(${esc(v.edad)})</span>` : ''}</li>`).join('')}</ul>` : '';
    $('ub-magna').innerHTML = !m ? est('magna') : !m.hoja ? '<p>Sin hoja MAGNA en este punto.</p>'
      : `<p><b>Hoja ${esc(m.hoja.n)}, ${esc(m.hoja.nombre)}</b></p>${m.rocas.length ? m.rocas.map(r => `<p>${r.n ? `Unidad ${esc(r.n)}: ` : ''}${esc(r.nombre)}</p>`).join('') : '<p>El servicio no da la litología de esta hoja.</p>'}` +
        (m.rocas.length && /^\d+$/.test(m.hoja.n) ? `<p>${enlacesHoja(+m.hoja.n).map(([t, u]) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`).join(' · ')}</p>` : '');
    const lista = l => { const t = l.map(x => (x === 'Arcillas' ? 'minerales de la arcilla (illita, caolinita, montmorillonita)' : x.toLowerCase())).join(', '); return esc(t[0].toUpperCase() + t.slice(1)); };
    const e = MINERALES.esperables(p), hay = (g && g.unidades.length) || (m && m.rocas.length) || (r && r.unidades.length);
    $('ub-min-caja').hidden = !hay;
    $('ub-minerales').innerHTML = !e ? '<p>Sin datos: la descripción del mapa no concreta una roca de la tabla.</p>'
      : e.rocas.map(x => `<div><b>${esc(x.roca)}</b><p>${lista(x.habituales)}.</p>${x.posibles.length ? `<p class="sum">También posibles: ${lista(x.posibles).replace(/^./, c => c.toLowerCase())}.</p>` : ''}</div>`).join('') +
        (e.sueltos ? '<p class="note">En gravas, conglomerados y aluviales, los minerales dependen de las rocas de las que vienen.</p>' : '') +
        `<p class="sum">Lista orientativa por el tipo de roca que indica ${e.mapa}; no son hallazgos en este punto. Fuentes: <a href="https://www.ugr.es/~agcasco/personal/rocasyminerales/Rocas/mag.htm" target="_blank" rel="noopener">A. García-Casco, Universidad de Granada</a>, y <a href="https://opengeology.org/petrology/" target="_blank" rel="noopener">Open Geology</a>.</p>`;
    const ver = d && (todos ? d : d.slice(0, 5));
    $('ub-indicios').innerHTML = !d ? est('indicios') : !d.length ? `<p>No hay indicios registrados a menos de ${IGME.RADIO_KM} km.</p>`
      : `<ul class="ub-ind">${ver.map(i => `<li><div><b>${esc(i.sustancia || i.asociacion || 'Sin sustancia indicada')}</b><span>${dist(i.m)} al ${i.rumbo}</span></div><p class="sum">${esc([i.nombre, i.asociacion && i.asociacion !== i.sustancia ? 'Asociación: ' + i.asociacion : '', i.forma && !/^desconocid/i.test(i.forma) ? i.forma : '', i.municipio].filter(Boolean).join(' · '))}</p></li>`).join('')}</ul>` +
        (d.length > 5 ? `<button type="button" class="btn" id="ub-todos">${todos ? 'Ver menos' : `Ver los ${d.length}`}</button>` : '');
    /* Se cita solo lo que se enseña */
    const fuentes = [r && 'Mapa Geológico de la Península Ibérica, Baleares y Canarias a escala 1:1.000.000 (1995), servido por <a href="https://macrostrat.org" target="_blank" rel="noopener">Macrostrat</a> (<a href="https://creativecommons.org/licenses/by/4.0/deed.es" target="_blank" rel="noopener">CC BY 4.0</a>) y traducido del inglés por MineralID', !r && 'GEODE, Mapa Geológico Continuo de España a escala 1:50.000', m && `MAGNA 50, 2.ª serie${m.hoja ? `, hoja nº ${esc(m.hoja.n)} (${esc(m.hoja.nombre)})` : ''}`, d && 'BDMIN, Base de Datos de Recursos Minerales'].filter(Boolean);
    $('ub-cita').innerHTML = `<p>Origen de los datos: ©CN Instituto Geológico y Minero de España (IGME). ${fuentes.join('. ')}. Consulta: ${esc(p.fecha)}. <a href="https://www.igme.es/condiciones-de-uso/" target="_blank" rel="noopener">Condiciones de uso</a>.</p><p>Ni el IGME ni Macrostrat participan en MineralID ni la respaldan.</p>`;
  }

  /* ---------- Consulta ---------- */
  function sinRed(p) {
    const c = leer().map(q => ({ q, m: IGME.distancia(p, q) })).sort((a, b) => a.m - b.m)[0];
    if (!c || c.m > 2000) { actual = null; pintar(); msg(navigator.onLine ? 'No responden ni el IGME ni el mapa de respaldo. Prueba otra vez dentro de un momento.' : 'Sin conexión, y no hay ningún punto guardado a menos de 2 km. Consulta la zona antes de salir.', true); return; }
    actual = c.q; todos = false; pintar();
    msg(`${navigator.onLine ? 'El IGME no responde' : 'Sin conexión'}. ${c.m < 20 ? 'Este punto ya lo tenías guardado.' : `Este es el punto guardado más cercano, a ${dist(c.m)}: la geología puede ser otra.`}`, c.m >= 20);
  }
  async function consultar(p) {
    const n = ++turno;
    p = { lat: +p.lat.toFixed(5), lon: +p.lon.toFixed(5), error: p.error, fecha: hoy(), falla: {} };
    if (!navigator.onLine) { sinRed(p); return actual; }
    let guardado = null;
    $('ub-gps').disabled = false; actual = p; todos = false; msg(''); pintar(); $('ub-res').scrollIntoView({ block: 'start' });
    await Promise.all(PARTES.map(async k => {
      try { p[k] = await IGME.consultas[k](p); } catch (e) { p.falla[k] = true; }
      if (n !== turno) return;
      pintar();
      if (k !== 'geode' || !p.falla.geode) return;
      /* Un punto ya guardado con GEODE vale más que el mapa de respaldo */
      const q = leer().find(x => x.geode && IGME.distancia(p, x) < 20);
      if (q) { turno++; actual = guardado = q; pintar(); msg('GEODE no responde. Este punto ya lo tenías guardado.'); return; }
      try { p.respaldo = await RESPALDO.consultar(p); } catch (e) { p.falla.respaldo = true; }
      if (n !== turno) return;
      pintar();
      if (p.respaldo && p.respaldo.unidades.length) msg('GEODE no responde. Esta litología sale de un mapa mucho menos detallado. Vuelve a consultar más tarde para ver la unidad exacta.', true);
    }));
    if (n !== turno) return guardado;
    if (PARTES.every(k => p.falla[k]) && !p.respaldo) { sinRed(p); return actual; }
    if (p.geode && p.error > 100) msg(`La posición es poco precisa (±${Math.round(p.error)} m): la unidad puede ser otra. Prueba otra vez a cielo abierto.`, true);
    guardar(p);
    return p;
  }

  /* Devuelve el punto consultado, o null si no se pudo; el motivo queda en el mensaje */
  const aqui = () => new Promise(listo => {
    if (!navigator.geolocation) { msg('Este navegador no da la ubicación. Escribe las coordenadas.', true); listo(null); return; }
    const n = ++turno, b = $('ub-gps');
    b.disabled = true; msg('Buscando tu posición…');
    const fin = f => x => { b.disabled = false; if (n === turno) f(x); else listo(null); };
    MAPA.posicion(
      fin(r => listo(consultar({ lat: r.coords.latitude, lon: r.coords.longitude, error: r.coords.accuracy }))),
      fin(e => { msg(e.code === 1 ? 'La app no tiene permiso para ver tu ubicación. Actívalo en los ajustes del navegador o escribe las coordenadas.' : 'No se ha podido obtener la posición. Sal a cielo abierto, prueba otra vez o escribe las coordenadas.', true); listo(null); }));
  });
  $('ub-gps').addEventListener('click', aqui);
  const manual = () => {
    const p = IGME.leerCoordenadas($('ub-lat').value, $('ub-lon').value);
    if (!p) { msg('No entiendo esas coordenadas. Van en grados decimales, por ejemplo 40,21 y -5,09.', true); return; }
    consultar(p);
  };
  $('ub-go').addEventListener('click', manual);
  ['ub-lat', 'ub-lon'].forEach(i => $(i).addEventListener('keydown', e => { if (e.key === 'Enter') manual(); }));
  $('ub-indicios').addEventListener('click', e => { if (e.target.id === 'ub-todos') { todos = !todos; pintar(); } });
  $('ub-lista').addEventListener('click', e => {
    const b = e.target.closest('[data-punto]'); if (!b) return;
    turno++; $('ub-gps').disabled = false; actual = leer()[+b.dataset.punto]; todos = false; msg(''); pintar(); $('ub-res').scrollIntoView({ block: 'start' });
  });
  /* Quita lo consultado y deja el mapa limpio; el punto sigue en la lista de guardados */
  function cerrar() { turno++; $('ub-gps').disabled = false; actual = null; todos = false; msg(''); pintar(); }
  $('ub-cerrar').addEventListener('click', () => { cerrar(); const m = $('ub-mapa-caja'); if (!m.hidden) m.scrollIntoView({ block: 'start' }); });
  $('ub-borrar').addEventListener('click', () => { if (window.confirm('¿Borrar los puntos guardados en este dispositivo?')) { escribir([]); pintarGuardados(); } });
  pintarGuardados();
  return { aqui, consultar, cerrar, leer, coord, dist, aviso: () => $('ub-msg').textContent };
})();
