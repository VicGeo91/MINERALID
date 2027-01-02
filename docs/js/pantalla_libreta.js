'use strict';
/* MineralID · pantalla de la libreta de campo: la ficha de cada punto, la lista y los símbolos del mapa.
   Usa libreta.js, mapa.js, igme.js y exportar.js. */
const PANTALLA_LIBRETA = (() => {
  const dlg = $('lb-dlg'), lst = $('lb-lista-dlg'), LADO = 2048;
  const SIN_SITIO = 'No se ha podido guardar: falta espacio o el navegador no lo permite (por ejemplo, en modo incógnito).';
  let puntos = [], f = null, urls = [];
  const di = (t, mal) => { $('lb-msg').textContent = t; $('lb-msg').className = mal ? 'note bad' : 'hint'; };
  const diL = (t, mal) => { $('lb-l-msg').textContent = t; $('lb-l-msg').className = mal ? 'note bad' : 'hint'; };
  const coord = p => `${p.lat.toFixed(5).replace('.', ',')}; ${p.lon.toFixed(5).replace('.', ',')}`;

  /* ---------- Posición ---------- */
  const gps = () => new Promise((ok, mal) => {
    if (!navigator.geolocation) { mal(new Error('Este navegador no da la ubicación.')); return; }
    navigator.geolocation.getCurrentPosition(r => ok({ lat: +r.coords.latitude.toFixed(6), lon: +r.coords.longitude.toFixed(6), error: r.coords.accuracy }),
      e => mal(new Error(e.code === 1 ? 'La app no tiene permiso para ver tu ubicación. Actívalo en los ajustes del navegador.' : 'No se ha podido obtener la posición. Sal a cielo abierto y prueba otra vez.')), { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
  });

  /* ---------- Ficha ---------- */
  const estado = () => JSON.stringify([leerFicha(), f.nuevas.length, f.quitar.length, $('lb-medida').value, $('lb-mineral').value]);
  function leerFicha() {
    return Object.assign({}, f.p, { tipo: $('lb-tipo').value, codigo: $('lb-codigo').value.trim().slice(0, 40), litologia: $('lb-lito').value.trim(), notas: $('lb-notas').value.trim() });
  }
  function pintarSitio() {
    const p = f.p;
    $('lb-sitio').textContent = coord(p) + (p.error != null ? ` · precisión ±${Math.round(p.error)} m` : ' · marcado en el mapa');
    $('lb-impreciso').hidden = !(p.error > 30);
    $('lb-unidad').textContent = p.unidad ? `${p.unidad}${p.hoja ? ` (hoja ${p.hoja})` : ''}` : 'Sin consultar.';
    $('lb-usar').hidden = !p.unidad || $('lb-lito').value.trim() === p.unidad;
  }
  function pintarMedidas() {
    $('lb-medidas').innerHTML = f.p.medidas.map((q, i) => `<li><span><b>${LIBRETA.CLASES[q.clase]}</b><small>${LIBRETA.textoMedida(q)}</small></span><button type="button" class="btn" data-quita="${i}" aria-label="Quitar esta medida">Quitar</button></li>`).join('');
  }
  function pintarIndicios() {
    $('lb-indicios').innerHTML = f.p.indicios.map((q, i) => `<li><span><b>${esc(q.mineral)}</b><small>${esc([q.forma && LIBRETA.FORMAS[q.forma], q.dudoso && 'Dudoso'].filter(Boolean).join(' · '))}</small></span><button type="button" class="btn" data-quita="${i}" aria-label="Quitar ${esc(q.mineral)}">Quitar</button></li>`).join('');
  }
  async function pintarFotos() {
    const de = f, l = []; 
    for (const id of de.p.fotos) { const n = de.nuevas.find(x => x.id === id), r = n || await LIBRETA.foto(id).catch(() => null); if (r) l.push([id, r.blob]); }
    if (de !== f) return;                                                   /* se ha abierto otra ficha mientras tanto */
    urls.forEach(URL.revokeObjectURL); urls = [];
    $('lb-fotos').innerHTML = '';
    for (const [id, b] of l) {
      const u = URL.createObjectURL(b), li = document.createElement('li'); urls.push(u);
      li.innerHTML = `<a href="${u}" target="_blank" rel="noopener"><img src="${u}" alt="Foto del punto"></a><button type="button" class="btn" data-foto="${id}">Quitar</button>`; $('lb-fotos').append(li);
    }
  }
  function abrir(p, nuevo) {
    f = { p: JSON.parse(JSON.stringify(p)), nuevo, nuevas: [], quitar: [] }; f.p.indicios = f.p.indicios || [];
    $('lb-h').textContent = nuevo ? 'Punto nuevo' : p.codigo; $('lb-tipo').value = p.tipo; $('lb-codigo').value = p.codigo; $('lb-lito').value = p.litologia; $('lb-notas').value = p.notas; $('lb-medida').value = ''; $('lb-lee').textContent = ''; $('lb-mineral').value = ''; $('lb-forma').value = ''; $('lb-dudoso').checked = false;
    $('lb-borrar').hidden = nuevo; di(''); pintarSitio(); pintarMedidas(); pintarIndicios(); $('lb-fotos').innerHTML = ''; pintarFotos();
    f.antes = estado(); if (!dlg.open) dlg.showModal(); dlg.querySelector('.ex-cuerpo').scrollTop = 0; dlg.scrollTop = 0;
  }
  function nuevo(sitio) {
    const tipo = 'afloramiento', ahora = Date.now();
    abrir({ id: LIBRETA.id(), tipo, codigo: LIBRETA.codigo(tipo, puntos), lat: +sitio.lat.toFixed(6), lon: +sitio.lon.toFixed(6), error: sitio.error == null ? null : sitio.error, fecha: ahora, cambio: ahora, litologia: '', unidad: '', hoja: '', notas: '', indicios: [], medidas: [], fotos: [] }, true);
  }
  function cerrar() { if (estado() !== f.antes && !window.confirm('Hay cambios sin guardar. ¿Salir sin guardarlos?')) return; dlg.close(); }
  $('lb-x').addEventListener('click', cerrar);
  dlg.addEventListener('cancel', e => { e.preventDefault(); cerrar(); });
  dlg.addEventListener('close', () => { urls.forEach(URL.revokeObjectURL); urls = []; $('lb-fotos').innerHTML = ''; });

  /* El código sigue al tipo mientras nadie lo haya escrito a mano */
  $('lb-tipo').addEventListener('change', () => { if (f.nuevo && (!$('lb-codigo').value.trim() || /^[AMCFN]-\d+$/.test($('lb-codigo').value.trim()))) $('lb-codigo').value = LIBRETA.codigo($('lb-tipo').value, puntos); });
  $('lb-lito').addEventListener('input', pintarSitio);
  $('lb-usar').addEventListener('click', () => { $('lb-lito').value = f.p.unidad.slice(0, 300); pintarSitio(); });
  $('lb-gps').addEventListener('click', async () => {
    const de = f; $('lb-gps').disabled = true; di('Buscando tu posición…');
    try { const s = await gps(); if (de === f) { Object.assign(f.p, s, { unidad: '', hoja: '' }); pintarSitio(); di('Posición cambiada a la actual.'); } } catch (e) { if (de === f) di(e.message, true); }
    $('lb-gps').disabled = false;
  });
  $('lb-igme').addEventListener('click', async () => {
    const de = f; $('lb-igme').disabled = true; di('Consultando al IGME…');
    const [g, m] = await Promise.all([IGME.consultas.geode(f.p), IGME.consultas.magna(f.p)].map(x => x.catch(() => null)));
    $('lb-igme').disabled = false; if (de !== f) return;
    /* La unidad de la hoja es más concreta que la del mapa continuo */
    const u = (m && m.rocas.length ? m.rocas.map(r => r.nombre) : g ? g.unidades.map(x => x.nombre) : []).filter(Boolean).join(' / ');
    if (!u) { di(g || m ? 'El IGME no tiene ninguna unidad en este punto.' : 'El IGME no responde o no hay conexión. Puedes guardar el punto y consultarlo después.', true); return; }
    f.p.unidad = u.slice(0, 500); f.p.hoja = m && m.hoja ? `${m.hoja.n}, ${MAPA.nombre(m.hoja.nombre)}` : ''; pintarSitio();
    di(g && g.vecinas.length ? 'Estás cerca de un contacto: la roca puede ser la de la unidad vecina. Decide por lo que ves.' : 'Es lo que dice el mapa 1:50.000. La última palabra es lo que ves en el afloramiento.');
  });

  /* ---------- Medidas ---------- */
  const leida = () => LIBRETA.leerMedida($('lb-medida').value, $('lb-clase').value);
  const interpretar = () => { const t = $('lb-medida').value.trim(), q = t && leida(); $('lb-lee').textContent = !t ? '' : q.error || LIBRETA.textoMedida(Object.assign({ clase: $('lb-clase').value }, q)); $('lb-lee').className = q && q.error ? 'note' : 'hint'; };
  $('lb-medida').addEventListener('input', interpretar); $('lb-clase').addEventListener('change', interpretar);
  function ponerMedida() {
    if (!$('lb-medida').value.trim()) return true;
    const q = leida(); if (q.error) { interpretar(); $('lb-medida').focus(); return false; }
    f.p.medidas.push({ clase: $('lb-clase').value, hacia: q.hacia, buz: q.buz }); $('lb-medida').value = ''; interpretar(); pintarMedidas(); return true;
  }
  $('lb-mas').addEventListener('click', ponerMedida);
  $('lb-medida').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ponerMedida(); } });
  $('lb-medidas').addEventListener('click', e => { const b = e.target.closest('[data-quita]'); if (b) { f.p.medidas.splice(+b.dataset.quita, 1); pintarMedidas(); } });

  /* ---------- Indicios de minerales ---------- */
  const llano = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(), MINS = [...new Set(CAT.map(m => m.name))].sort((a, b) => a.localeCompare(b, 'es'));
  $('lb-mins').innerHTML = MINS.map(n => `<option value="${esc(n)}"></option>`).join('');
  $('lb-forma').innerHTML = Object.entries(LIBRETA.FORMAS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
  function ponerIndicio() {
    const t = $('lb-mineral').value.replace(/\s+/g, ' ').trim(); if (!t) return;
    /* Con o sin tilde, se guarda el nombre del catálogo si existe */
    f.p.indicios.push({ mineral: MINS.find(n => llano(n) === llano(t)) || t[0].toUpperCase() + t.slice(1), forma: $('lb-forma').value, dudoso: $('lb-dudoso').checked });
    $('lb-mineral').value = ''; $('lb-dudoso').checked = false; pintarIndicios();
  }
  $('lb-mas-min').addEventListener('click', () => { if (!$('lb-mineral').value.trim()) $('lb-mineral').focus(); ponerIndicio(); });
  $('lb-mineral').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ponerIndicio(); } });
  $('lb-indicios').addEventListener('click', e => { const b = e.target.closest('[data-quita]'); if (b) { f.p.indicios.splice(+b.dataset.quita, 1); pintarIndicios(); } });

  /* ---------- Fotos: se reducen a 2048 píxeles para que quepan muchas ---------- */
  async function reducir(archivo) {
    const im = await createImageBitmap(archivo, { imageOrientation: 'from-image' }), k = Math.min(1, LADO / Math.max(im.width, im.height)), cv = document.createElement('canvas');
    cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); im.close();
    const b = await new Promise(ok => cv.toBlob(ok, 'image/jpeg', 0.85)); cv.width = cv.height = 0; if (!b) throw new Error('foto'); return b;
  }
  ['lb-camara', 'lb-galeria'].forEach(i => $(i).addEventListener('change', async e => {
    const de = f, l = [...e.target.files]; e.target.value = ''; let mal = 0; if (!l.length) return; di('Preparando la foto…');
    for (const a of l) try { const b = await reducir(a); if (de !== f) return; const id = LIBRETA.id(); f.nuevas.push({ id, blob: b }); f.p.fotos.push(id); } catch (x) { mal++; }
    di(mal ? 'Alguna foto no se ha podido leer. Prueba con JPG o PNG.' : '', !!mal); pintarFotos();
  }));
  $('lb-fotos').addEventListener('click', e => {
    const b = e.target.closest('[data-foto]'); if (!b) return; const id = b.dataset.foto;
    f.p.fotos = f.p.fotos.filter(x => x !== id); if (f.nuevas.some(x => x.id === id)) f.nuevas = f.nuevas.filter(x => x.id !== id); else f.quitar.push(id); pintarFotos();
  });

  /* ---------- Guardar y borrar ---------- */
  $('lb-form').addEventListener('submit', async e => {
    e.preventDefault(); if (!ponerMedida()) { di('Revisa la medida antes de guardar.', true); return; }
    ponerIndicio();                                                         /* lo escrito sin pulsar «Añadir» también se guarda */
    const p = leerFicha(); p.cambio = Date.now(); if (!p.codigo) { di('Ponle un código o un nombre.', true); $('lb-codigo').focus(); return; }
    if (puntos.some(q => q.id !== p.id && q.codigo === p.codigo) && !window.confirm(`Ya tienes otro punto con el código «${p.codigo}». ¿Guardarlo igualmente?`)) return;
    $('lb-guardar').disabled = true;
    try { await LIBRETA.guardar(p, f.nuevas, f.quitar); } catch (x) { di(SIN_SITIO, true); $('lb-guardar').disabled = false; return; }
    $('lb-guardar').disabled = false; dlg.close(); await cargar(); MAPA.ver(p);
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});      /* que el navegador no lo borre para hacer sitio */
  });
  $('lb-borrar').addEventListener('click', async () => {
    if (!window.confirm(`¿Borrar «${f.p.codigo}» con sus fotos y medidas? No se puede deshacer.`)) return;
    const o = puntos.find(q => q.id === f.p.id); try { await LIBRETA.borrar(o || f.p); } catch (x) { di('No se ha podido borrar.', true); return; }
    dlg.close(); cargar();
  });

  /* ---------- Lista, exportar y recuperar ---------- */
  async function cargar() {
    try { puntos = await LIBRETA.lista(); } catch (e) { puntos = []; }
    $('lb-abrir').textContent = puntos.length ? `Mi libreta (${puntos.length})` : 'Mi libreta';
    $('lb-lista').innerHTML = puntos.map(p => `<li><button type="button" class="btn" data-punto="${p.id}"><b>${esc(p.codigo)}</b> <span>${LIBRETA.TIPOS[p.tipo][0]}</span><small>${esc([p.litologia, LIBRETA.indicios(p).map(q => q.mineral + (q.dudoso ? ' (?)' : '')).join(', '), p.medidas.length && `${p.medidas.length} medida${p.medidas.length > 1 ? 's' : ''}`, p.fotos.length && `${p.fotos.length} foto${p.fotos.length > 1 ? 's' : ''}`, LIBRETA.fechaTxt(p.fecha)].filter(Boolean).join(' · '))}</small></button></li>`).join('') || '<li class="hint">Aún no hay puntos. Pulsa «Anotar donde estoy» o toca el mapa.</li>';
    $('lb-exportar').disabled = !puntos.length; MAPA.puntos(puntos, p => abrir(p, false));
  }
  $('lb-abrir').addEventListener('click', () => { diL(''); lst.showModal(); });
  $('lb-l-x').addEventListener('click', () => lst.close());
  lst.addEventListener('click', e => { if (e.target === lst) { lst.close(); return; } const b = e.target.closest('[data-punto]'); if (b) { const p = puntos.find(q => q.id === b.dataset.punto); lst.close(); MAPA.ver(p); abrir(p, false); } });
  $('lb-aqui').addEventListener('click', async () => {
    $('lb-aqui').disabled = true; $('lb-estado').hidden = false; $('lb-estado').textContent = 'Buscando tu posición…'; $('lb-estado').className = 'hint';
    try { const s = await gps(); $('lb-estado').hidden = true; nuevo(s); } catch (e) { $('lb-estado').textContent = e.message; $('lb-estado').className = 'note'; }
    $('lb-aqui').disabled = false;
  });
  $('lb-exportar').addEventListener('click', async () => {
    $('lb-exportar').disabled = true; diL('Preparando el archivo…');
    try {
      const b = await LIBRETA.exportar(EXPORTAR.zip), a = document.createElement('a'), u = URL.createObjectURL(b), kb = b.size / 1024;
      a.href = u; a.download = `MineralID_libreta_${LIBRETA.fechaTxt(Date.now()).slice(0, 10)}.zip`; lst.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
      diL(`Listo: ${a.download} (${kb < 1000 ? Math.max(1, Math.round(kb)) + ' KB' : (kb / 1024).toFixed(1).replace('.', ',') + ' MB'}). Está en las descargas.`);
    } catch (e) { diL('No se ha podido crear el archivo.', true); }
    $('lb-exportar').disabled = false;
  });
  $('lb-recuperar').addEventListener('change', async e => {
    const a = e.target.files[0]; e.target.value = ''; if (!a) return; diL('Leyendo la copia…');
    let b; try { b = new Uint8Array(await a.arrayBuffer()); } catch (x) { diL('No se ha podido leer el archivo.', true); return; }
    try { const r = await LIBRETA.recuperar(b); await cargar(); diL(r.nuevos ? `Recuperados ${r.nuevos} de ${r.leidos} puntos. ${r.nuevos < r.leidos ? 'El resto ya lo tenías.' : ''}` : 'Ya tenías todos los puntos de esta copia.'); }
    catch (x) { diL(x && x.name === 'QuotaExceededError' ? SIN_SITIO : 'Ese archivo no es una copia de la libreta de MineralID.', true); }
  });
  $('lb-tipo').innerHTML = Object.entries(LIBRETA.TIPOS).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('');
  $('lb-clase').innerHTML = Object.entries(LIBRETA.CLASES).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
  cargar();
  return { nuevo };
})();
