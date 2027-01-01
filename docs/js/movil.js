/* MineralID · pantallas para el teléfono. Usa el motor (motor.js) y las funciones de interfaz.js.
   La clasificación es la misma que en el ordenador: aquí solo cambia cómo se enseña. */
'use strict';
const MOVIL = (() => {
  const mq = window.matchMedia('(max-width: 680px), (max-height: 500px) and (pointer: coarse)');
  const TANDA = 100;                                /* tarjetas que se pintan de una vez */
  const abiertas = new Set();
  let limite = TANDA, filtro = '';
  const activo = () => mq.matches;
  const enCarga = () => document.body.classList.contains('en-carga');

  /* ---------- Química: una tarjeta por muestra ---------- */
  /* Cada muestra con grupo se analiza sola. Las demás se enseñan como «Sin clasificar» */
  function fichas() {
    Object.keys(GROUPS).filter(g => state.rows.some(r => r.sel === g && !r.sent)).forEach(analyse);
    const usadas = new Set(), l = [], porId = new Map(state.min.map(m => [m.id, m]));
    state.rows.forEach((r, i) => {
      const m = r.sent && porId.get(r.sent);
      if (m) usadas.add(m.id);
      l.push(m ? { clave: 'm' + m.id, m, r } : { clave: 'r' + i, r });
    });
    return state.min.filter(m => !usadas.has(m.id)).map(m => ({ clave: 'm' + m.id, m })).concat(l);
  }
  const SIN = 'Sin clasificar';
  const mineralDe = f => {
    if (!f.m) return SIN;
    const n = classifyMineral(f.m.group, f.m.ox, f.m.feT, f.m.obs).mineral;
    return n === '—' ? SIN : n;
  };
  function cabecera(f) {
    const n = mineralDe(f), ox = f.m ? f.m.ox : f.r.ox;
    const s = f.m && structural(f.m.group, f.m.ox, f.m.feT, f.m.feFijo);
    const c = f.r && f.r.bad.length ? '' : classifyGroup(ox).check;
    const chips = (s ? `<span class="fit ${s.ok ? 'ok' : 'no'}">${s.ok ? 'Fórmula cuadra' : 'Fórmula no cuadra'}</span>` : '') +
      (c && c !== 'OK' ? '<span class="fit no">Revisar total</span>' : '');
    return `<span class="mt-t"><b class="${n === SIN ? 'off' : ''}">${esc(n)}</b><span>${esc(f.m ? f.m.name : f.r.name)}${f.m ? ' · ' + esc(f.m.group) : ''}</span>${chips ? `<span class="mt-c">${chips}</span>` : ''}</span><span class="grp-ico" aria-hidden="true"></span>`;
  }
  function selGrupo(f) {
    const g = f.m ? f.m.group : '', nombre = esc(f.m ? f.m.name : f.r.name);
    return `<div class="fld"><label for="${f.clave}-grupo">Grupo</label><select id="${f.clave}-grupo" class="mt-grupo" aria-label="Grupo de ${nombre}"${f.r && f.r.bad.length ? ' disabled' : ''}>${g ? '' : '<option value="">Elegir grupo…</option>'}${Object.keys(GROUPS).map(k => `<option${k === g ? ' selected' : ''}>${k}</option>`).join('')}</select></div>`;
  }
  function cuerpo(f) {
    const m = f.m, porque = f.r ? `<p class="r-why">${f.r.sel && f.r.sel !== f.r.group ? 'Grupo elegido a mano. Propuesta de la app: ' + esc(f.r.group) + '. ' : ''}${esc(f.r.reason)}</p>` +
      (f.r.ld && f.r.ld.length ? `<p class="r-flag">Bajo el límite de detección, tratado como 0: ${f.r.ld.map(lab).join(', ')}.</p>` : '') : '';
    if (!m) {
      const ox = KEYS.filter(k => f.r.ox[k] > 0).map(k => `<li><span>${labFe(k, f.r.feT)}</span><b>${f2(f.r.ox[k])}</b></li>`).join('');
      return porque + (ox ? `<ul class="r-ox">${ox}</ul>` : '') + selGrupo(f) + '<div class="actions"><button type="button" class="btn mt-quitar">Quitar</button></div>';
    }
    const cols = colsOf(m.group, [m]);
    return `<div class="m-min">${mineralCell(m)}</div><div class="m-fx">${formulaCell(m)}</div>${porque ? `<details class="more"><summary>Por qué este grupo</summary>${porque}</details>` : ''}
      <h3>Composición (%)</h3>
      <div class="grid-ox">${cols.map(k => `<label for="${f.clave}-${k}"><span>${labFe(k, m.feT)}</span><input class="num" id="${f.clave}-${k}" data-k="${k}" inputmode="decimal" autocomplete="off" value="${m.ox[k] == null ? '' : String(m.ox[k]).replace('.', ',')}"></label>`).join('')}</div>
      ${selGrupo(f)}<div class="actions"><button type="button" class="btn mt-quitar">Quitar</button></div>`;
  }
  const fichaDe = el => { const d = el.closest('.mt'); return d && fichas().find(f => f.clave === d.dataset.clave); };

  function pintar() {
    $('list').textContent = ''; $('g-table').textContent = '';
    const l = fichas(), n = {};
    l.forEach(f => { f.n = mineralDe(f); n[f.n] = (n[f.n] || 0) + 1; });
    const nombres = Object.keys(n).sort((a, b) => (a === SIN) - (b === SIN) || n[b] - n[a] || a.localeCompare(b, 'es'));
    if (!n[filtro]) filtro = '';
    const ver = filtro ? l.filter(f => f.n === filtro) : l;
    pintarBanner('Son composiciones teóricas de minerales puros, solo para probar.');
    $('m-titulo').textContent = state.example ? 'Ejemplos' : 'Muestras';
    $('m-sum').textContent = l.length ? plural(l.length) + (state.label ? ' · ' + state.label : '') : '';
    $('m-filtro').hidden = nombres.length < 2;
    $('m-filtro').innerHTML = `<option value="">Todos los minerales (${l.length})</option>` + nombres.map(k => `<option value="${esc(k)}"${k === filtro ? ' selected' : ''}>${esc(k)} (${n[k]})</option>`).join('');
    $('m-lista').innerHTML = l.length
      ? ver.slice(0, limite).map(f => `<details class="mt" data-clave="${f.clave}"${abiertas.has(f.clave) ? ' open' : ''}><summary>${cabecera(f)}</summary><div class="mt-b">${abiertas.has(f.clave) ? cuerpo(f) : ''}</div></details>`).join('')
      : '<div class="empty list"><p>Aún no hay análisis. Añade el tuyo o mira cómo funciona con los ejemplos.</p><button class="btn" type="button" id="m-ejemplos">Ver ejemplos</button></div>';
    $('m-mas').hidden = ver.length <= limite;
    $('m-mas').textContent = `Ver más (quedan ${ver.length - limite})`;
    $('m-export').hidden = !l.length; $('m-vaciar').hidden = $('m-guardar').hidden = state.example || !l.length;
    $('m-hierro').textContent = $('fe-modo').value ? $('fe-modo').selectedOptions[0].textContent : 'Hierro: como viene en la tabla';
    expSay('');
  }
  $('m-lista').addEventListener('toggle', e => {
    const d = e.target; if (!d.matches('.mt')) return;
    const c = d.querySelector('.mt-b');
    if (d.open) { abiertas.add(d.dataset.clave); if (!c.firstChild) c.innerHTML = cuerpo(fichaDe(d)); }
    else abiertas.delete(d.dataset.clave);
  }, true);
  $('m-lista').addEventListener('input', e => {
    const k = e.target.dataset.k; if (!k) return;
    const d = e.target.closest('.mt'), f = fichaDe(d), m = f.m, p = parseNumber(e.target.value);
    e.target.classList.toggle('bad', p.kind === 'bad'); m.edit = true;
    if (p.kind === 'num') m.ox[k] = p.v; else if (p.kind === 'ld') m.ox[k] = 0; else delete m.ox[k];
    d.querySelector('.m-min').innerHTML = p.kind === 'bad' ? '<b class="off">—</b><small>Hay un valor que no es un número.</small>' : mineralCell(m);
    d.querySelector('.m-fx').innerHTML = p.kind === 'bad' ? '' : formulaCell(m);
    d.querySelector('summary').innerHTML = cabecera(f);
  });
  $('m-lista').addEventListener('change', e => {
    const f = fichaDe(e.target); if (!f) return;
    if (e.target.matches('.m-obs')) {
      f.m.obs = e.target.value;
      const d = e.target.closest('.mt');
      d.querySelector('.m-min').innerHTML = mineralCell(f.m); d.querySelector('summary').innerHTML = cabecera(f);
    } else if (e.target.matches('.mt-grupo') && isGroup(e.target.value)) {
      const g = e.target.value;
      if (f.r) f.r.sel = g;
      if (f.m) { f.m.group = g; f.m.obs = ''; if (!state.tabs.includes(g)) state.tabs.push(g); }
      else { analyse(g); abiertas.delete(f.clave); abiertas.add('m' + f.r.sent); }
      filtro = ''; pintar();
      const s = $((f.m ? f.clave : 'm' + f.r.sent) + '-grupo'); if (s) s.focus();
    }
  });
  $('m-lista').addEventListener('click', e => {
    if (e.target.id === 'm-ejemplos') { showExamples(); return; }
    if (!e.target.matches('.mt-quitar')) return;
    const f = fichaDe(e.target);
    if (!window.confirm(`¿Quitar «${(f.m || f.r).name}»?`)) return;
    abiertas.clear();                               /* las claves de las filas sin grupo se corren */
    state.rows = state.rows.filter(r => r !== f.r);
    if (f.m) drop1(new Set([f.m.id]));
    pintar();
  });
  $('m-filtro').addEventListener('change', e => { filtro = e.target.value; limite = TANDA; pintar(); });
  $('m-mas').addEventListener('click', () => { limite += TANDA; pintar(); });
  $('m-vaciar').addEventListener('click', () => {
    if (limpiarMineral()) { abiertas.clear(); window.scrollTo(0, 0); }
  });
  $('m-export').addEventListener('click', () => {
    const l = fichas(), ox = f => (f.m || f.r).ox, used = KEYS.filter(k => l.some(f => ox(f)[k] != null));
    exportTable([['Muestra', 'Grupo', 'Mineral', 'Detalle', 'Fórmula estructural', 'Control'].concat(used.map(k => labExp(k, l.map(f => f.m || f.r))))].concat(l.map(f => {
      const v = used.map(k => num2(ox(f)[k]));
      if (!f.m) return [f.r.name, f.r.group, SIN, f.r.reason, '', ''].concat(v);
      const c = classifyMineral(f.m.group, f.m.ox, f.m.feT, f.m.obs), s = structural(f.m.group, f.m.ox, f.m.feT, f.m.feFijo);
      return [f.m.name, f.m.group, c.mineral, c.detail, formulaText(s), s ? (s.ok ? 'Cuadra' : 'No cuadra: ' + s.bad) : ''].concat(v);
    })), 'Minerales');
  });

  /* ---------- Pantalla «Añadir análisis»: el botón Atrás del teléfono la cierra ---------- */
  function abrirCarga(foco) {
    if (!enCarga()) { history.pushState({ carga: true }, ''); document.body.classList.add('en-carga'); showNotes([]); }
    window.scrollTo(0, 0);
    (foco ? $(foco) : $('carga-volver')).focus({ preventScroll: !foco });
    if (foco) $(foco).scrollIntoView({ block: 'center' });
  }
  function cerrarCarga() {
    if (!enCarga()) return;
    document.body.classList.remove('en-carga');
    if (history.state && history.state.carga) history.back();
    window.scrollTo(0, 0);
  }
  history.scrollRestoration = 'manual';
  window.addEventListener('popstate', () => { if (enCarga()) { document.body.classList.remove('en-carga'); window.scrollTo(0, 0); } });
  $('m-add').addEventListener('click', () => abrirCarga());
  $('m-hierro').addEventListener('click', () => abrirCarga('fe-modo'));
  $('carga-volver').addEventListener('click', cerrarCarga);
  /* Antes de pintar muestras nuevas: fuera la pantalla de carga y lista desde el principio */
  function cargado() { filtro = ''; limite = TANDA; abiertas.clear(); cerrarCarga(); window.scrollTo(0, 0); }

  /* ---------- Foto ---------- */
  $('ph-cam-go').addEventListener('click', () => $('ph-cam').click());
  $('ph-gal-go').addEventListener('click', () => $('ph-in').click());
  $('ph-cam').addEventListener('change', e => { phAdd(e.target.files); e.target.value = ''; });
  /* Pruebas de visu: un botón por prueba y debajo sus respuestas. Mandan sobre los mismos selectores del ordenador */
  const PRUEBAS = [['dur', 'Dureza'], ['raya', 'Raya'], ['brillo', 'Brillo'], ['acido', 'Ácido'], ['iman', 'Imán']];
  let prueba = '';
  function pintarPruebas() {
    $('m-pruebas').innerHTML = PRUEBAS.map(([i, t]) => {
      const s = $('ph-' + i);
      return `<button type="button" class="btn" data-prueba="${i}" aria-expanded="${prueba === i}" aria-controls="m-respuestas"><b>${t}</b><small>${s.value ? esc(s.selectedOptions[0].textContent) : 'Sin probar'}</small></button>`;
    }).join('');
    const s = prueba && $('ph-' + prueba);
    $('m-respuestas').hidden = !s;
    $('m-respuestas').innerHTML = s ? Array.from(s.options).map(o => `<button type="button" class="btn" data-valor="${esc(o.value)}" aria-pressed="${o.value === s.value}">${esc(o.textContent)}</button>`).join('') : '';
  }
  $('m-pruebas').addEventListener('click', e => {
    const b = e.target.closest('[data-prueba]'); if (!b) return;
    prueba = prueba === b.dataset.prueba ? '' : b.dataset.prueba; pintarPruebas();
    $('m-pruebas').querySelector(`[data-prueba="${b.dataset.prueba}"]`).focus({ preventScroll: true });
    if (prueba) $('m-respuestas').scrollIntoView({ block: 'nearest' });
  });
  $('m-respuestas').addEventListener('click', e => {
    const b = e.target.closest('[data-valor]'); if (!b) return;
    const s = $('ph-' + prueba), i = prueba;
    s.value = b.dataset.valor; prueba = ''; s.dispatchEvent(new Event('change')); pintarPruebas();
    $('m-pruebas').querySelector(`[data-prueba="${i}"]`).focus({ preventScroll: true });
  });
  /* Con fotos ya puestas, otra foto se promedia con ellas: para otro mineral hay que empezar de nuevo */
  function fotos() {
    const hay = ph.list.length > 0;
    $('ph-cam-go').textContent = hay ? 'Otra foto de esta muestra' : 'Hacer foto';
    $('ph-cam-go').classList.toggle('primary', !hay);
    $('ph-nueva').hidden = !hay;
  }
  $('ph-nueva').addEventListener('click', () => {
    if (ph.busy) return;
    ph.list = []; ph.last = null; prueba = ''; phSinSitio();
    PRUEBAS.forEach(([i]) => { $('ph-' + i).value = ''; });
    phMsg(''); $('ph-go').textContent = 'Identificar'; phDraw(); pintarPruebas(); window.scrollTo(0, 0);
  });
  function fotoLista() { if (activo()) $('ph-res').scrollIntoView({ block: 'start' }); }

  /* ---------- Cambio entre teléfono y ordenador ---------- */
  /* Estos bloques son los mismos en los dos: solo cambian de sitio */
  const SITIOS = [['sheet-pick', 'm-hoja'], ['foot', 'm-ayuda-cuerpo'], ['estado-red', 'm-ayuda-cuerpo']].map(([id, destino]) => {
    const marca = document.createComment(id); $(id).before(marca); return { el: $(id), marca, destino: $(destino) };
  });
  function colocar() {
    SITIOS.forEach(s => (activo() ? s.destino.append(s.el) : s.marca.after(s.el)));
    if (!activo()) cerrarCarga();
    showTab(''); phShow(); pintarPruebas(); fotos();
  }
  mq.addEventListener('change', colocar);
  return { activo, pintar, cargado, fotos, fotoLista, colocar };
})();
/* En el teléfono se empieza con la lista vacía, no con los ejemplos */
if (MOVIL.activo() && state.example) { state.rows = []; state.example = false; }
MOVIL.colocar();
