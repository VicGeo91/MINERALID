/* MineralID · pantallas. Usa el motor de motor.js, que se carga antes. */
'use strict';
/* ---------- Interfaz ---------- */
const $ = id => document.getElementById(id);
const expSay = t => document.querySelectorAll('.exp-msg').forEach(p => { p.textContent = t; p.hidden = !t; });
const f2 = x => x.toFixed(2).replace('.', ',');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const state = { rows: [], example: false, label: '', wb: null, min: [], tabs: [], tab: '', open: [], propio: null };
const isGroup = g => Object.prototype.hasOwnProperty.call(GROUPS, g);
let uid = 1;
const labFe = (k, feT) => k === 'FeO' && feT ? 'FeO total' : lab(k);
const labExp = (k, l) => k === 'FeO' && l.length && l.every(x => x.feT) ? 'FeOT' : k;                    /* cabecera al copiar y exportar */
const plural = n => `${n} muestra${n === 1 ? '' : 's'}`;

/* ---------- Pestaña Análisis: grupos que se despliegan ---------- */
function rowHTML(r, i) {
  const tot = r.total == null ? '—' : f2(r.total) + ' %';
  const chipCls = r.check === 'OK' ? '' : (r.check ? 'warn' : 'none');
  const chipTxt = r.check === 'OK' ? 'OK' : (r.check ? 'Revisar total' : '');
  const oxs = KEYS.filter(k => r.ox[k] > 0).map(k => `<li><span>${labFe(k, r.feT)}</span><b>${f2(r.ox[k])}</b></li>`).join('');
  const ready = isGroup(r.sel);
  const opts = (ready ? '' : `<option value="" selected>${esc(r.group)}</option>`) +
    Object.keys(GROUPS).map(g => `<option${g === r.sel ? ' selected' : ''}>${g}</option>`).join('');
  return `<div class="row" data-i="${i}">
    <span class="r-name">${esc(r.name)}</span>
    <span class="r-tot"><span class="chip ${chipCls}"><b>${tot}</b>${chipTxt ? `<span>${chipTxt}</span>` : ''}</span></span>
    <label class="r-move"><span>Grupo</span><select class="r-sel" aria-label="Grupo de ${esc(r.name)}"${r.bad.length ? ' disabled' : ''}>${opts}</select></label>
    <details class="r-more"><summary>Por qué</summary><div class="r-body">
      <p class="r-why">${ready && r.sel !== r.group ? 'Grupo elegido a mano. Propuesta de la app: ' + esc(r.group) + '. ' : ''}${esc(r.reason)}</p>
      ${r.formula ? `<p class="r-formula">Composición teórica de ${esc(r.formula)}.</p>` : ''}
      ${r.ld && r.ld.length ? `<p class="r-flag">Bajo el límite de detección, tratado como 0: ${r.ld.map(lab).join(', ')}.</p>` : ''}
      ${oxs ? `<ul class="r-ox">${oxs}</ul>` : ''}
    </div></details></div>`;
}
function groupHTML(g, items) {
  const open = state.open.includes(g), real = isGroup(g), id = 'grp-' + Object.keys(GROUPS).indexOf(g);
  return `<section class="grp${open ? ' open' : ''}">
    <button type="button" class="grp-head" data-open="${g}" aria-expanded="${open}" aria-controls="${id}"><span class="grp-name">${g}</span><span class="grp-n">${plural(items.length)}</span><span class="grp-ico" aria-hidden="true"></span></button>
    <div id="${id}" class="grp-body"${open ? '' : ' hidden'}>${open ? (real
      ? `<div class="grp-act"><button type="button" class="btn primary" data-go="${g}">Analizar ${g.toLowerCase()}</button><span>Abre una pestaña con el nombre de cada mineral.</span></div>`
      : `<div class="grp-act"><span>La química no encaja en ningún grupo del catálogo. Si sabes cuál es, elígelo en la lista de la muestra.</span></div>`) +
      items.map(x => rowHTML(x.r, x.i)).join('') : ''}</div></section>`;
}
/* movil.js se carga después: hasta entonces no existe */
/* Aviso de los ejemplos, con la vuelta a los datos propios si los hay */
function pintarBanner(t) {
  const n = state.propio ? state.propio.rows.length + state.propio.min.length : 0;
  $('banner').hidden = !state.example;
  $('banner').innerHTML = esc(t) + (n ? '<button type="button" class="btn" id="volver-min">Volver a mis datos</button>' : '');
}
$('banner').addEventListener('click', e => { if (e.target.id === 'volver-min') { ponMineral(datosMineral()); showNotes([]); } });
const enMovil = () => typeof MOVIL !== 'undefined' && MOVIL.activo();
function render() {
  if (enMovil()) { MOVIL.pintar(); return; }
  const rows = state.rows, by = {};
  rows.forEach((r, i) => { const g = isGroup(r.sel) ? r.sel : NOGROUP; (by[g] = by[g] || []).push({ r, i }); });
  const found = Object.keys(GROUPS).filter(g => by[g]);
  $('res-title').textContent = state.example ? 'Ejemplos de referencia' : (state.label || 'Resultado del análisis');
  $('res-sum').textContent = rows.length ? `${plural(rows.length)} en ${found.length} grupo${found.length === 1 ? '' : 's'}. Toca un grupo para desplegarlo.` : 'Sin muestras cargadas';
  pintarBanner('Estás viendo composiciones teóricas de minerales puros, solo para probar. Carga o pega tu tabla para analizar tus muestras.');
  $('res-examples').hidden = state.example;
  $('res-copy').hidden = !rows.length; $('res-clear').hidden = state.example || !(rows.length + state.min.length);
  $('res-export').hidden = !rows.length; expSay('');
  $('send-all').hidden = !found.length;
  const classes = [...new Set(Object.values(GROUPS).map(G => G.cls))];
  $('list').innerHTML = rows.length
    ? classes.map(c => { const gs = found.filter(g => GROUPS[g].cls === c); return gs.length ? `<h3 class="cls">${c}</h3><div class="grps">${gs.map(g => groupHTML(g, by[g])).join('')}</div>` : ''; }).join('') +
      (by[NOGROUP] ? `<h3 class="cls">Sin grupo</h3><div class="grps">${groupHTML(NOGROUP, by[NOGROUP])}</div>` : '')
    : `<div class="empty list"><p>No hay muestras. Carga un archivo, pega una tabla o prueba con los ejemplos.</p><button class="btn primary" type="button" id="empty-ex">Ver ejemplos</button></div>`;
  const e = $('empty-ex'); if (e) e.addEventListener('click', showExamples);
}

/* Lleva las muestras de un grupo a su pestaña */
function analyse(g) {
  state.rows.forEach(r => {
    if (r.sel !== g || r.sent) return;
    const id = uid++;
    state.min.push({ id, name: r.name, group: g, ox: Object.assign({}, r.ox), feT: !!r.feT, feFijo: !!r.feFijo });
    r.sent = id;
  });
  if (!state.tabs.includes(g)) state.tabs.push(g);
}
$('list').addEventListener('click', e => {
  const h = e.target.closest('[data-open]'), go = e.target.closest('[data-go]');
  if (go) { analyse(go.dataset.go); showTab(go.dataset.go, true); return; }
  if (!h) return;
  const g = h.dataset.open;
  state.open = state.open.includes(g) ? state.open.filter(x => x !== g) : state.open.concat(g);
  render(); $('list').querySelector(`[data-open="${g}"]`).focus();
});
$('list').addEventListener('change', e => {
  if (!e.target.matches('.r-sel')) return;
  const r = state.rows[+e.target.closest('.row').dataset.i];
  r.sel = e.target.value;
  const m = r.sent && state.min.find(x => x.id === r.sent);
  if (m && isGroup(r.sel)) { m.group = r.sel; if (!state.tabs.includes(r.sel)) state.tabs.push(r.sel); }
  if (!state.open.includes(r.sel)) state.open.push(r.sel);
  render(); renderTabs();
});
$('send-all').addEventListener('click', () => {
  Object.keys(GROUPS).filter(g => state.rows.some(r => r.sel === g)).forEach(analyse);
  showTab(state.tabs[0], true);
});

/* ---------- Pestañas de grupo: el nombre de cada mineral ---------- */
function mineralCell(m) {
  const c = classifyMineral(m.group, m.ox, m.feT, m.obs);
  const g = classifyGroup(m.ox).group;
  const off = c.mineral === '—' || /indetermin/.test(c.mineral);
  const warn = isGroup(g) && g !== m.group ? `<small class="r-flag">Ojo: la química apunta al grupo ${esc(g)}.</small>` : '';
  const kfs = m.group === 'Feldespatos' && /^An \d+ · Ab \d+ · Or/.test(c.detail) && (KFS[m.obs] || c.mineral === 'Feldespato potásico')
    ? `<select class="m-obs" id="m${m.id}-obs" aria-label="Observación de ${esc(m.name)}"><option value="">Añadir observación…</option>${Object.keys(KFS).map(k => `<option value="${k}"${m.obs === k ? ' selected' : ''}>${KFS[k][0]}</option>`).join('')}</select>` : '';
  return `<b class="${off ? 'off' : ''}">${esc(c.mineral)}</b><small>${esc(c.detail)}</small>${warn}${kfs}`;
}
function formulaCell(m) {
  const s = structural(m.group, m.ox, m.feT, m.feFijo);
  if (!s) return '<small>Faltan datos para calcularla.</small>';
  return `<span class="fx">${formulaText(s, true)}</span><span class="fit ${s.ok ? 'ok' : 'no'}">${s.ok ? 'Cuadra' : 'No cuadra'}</span>` +
    `<small>${s.ok ? s.sites.filter(x => typeof x[4] === 'number' && x[4] > 0).map(x => `${x[0]}: ${f2(x[1])} de ${x[4]}`).join(' · ') : esc(s.sites.length ? s.bad : '')}</small>${s.note ? `<small>${esc(s.note)}</small>` : ''}`;
}
/* Resumen de la pestaña: minerales y fórmulas que no cuadran */
function summary() {
  const list = state.min.filter(x => x.group === state.tab);
  const st = list.map(m => structural(m.group, m.ox, m.feT, m.feFijo)).filter(Boolean), no = st.filter(x => !x.ok).length;
  $('g-sum').innerHTML = tallyText(list);
  $('g-fit').textContent = !st.length ? '' : no ? `Fórmula estructural: ${st.length - no} cuadran y ${no} no. Las que no cuadran pueden ser mezclas, minerales alterados o errores de medida.` : `Fórmula estructural: cuadran las ${st.length}.`;
}
function renderTabs() {
  $('gtabs').innerHTML = `<button type="button" class="gt" data-tab="" aria-pressed="${!state.tab}">Análisis</button>` +
    state.tabs.map(g => `<span class="gt-w${g === state.tab ? ' on' : ''}"><button type="button" class="gt" data-tab="${g}" aria-pressed="${g === state.tab}">${g} <b>${state.min.filter(m => m.group === g).length}</b></button><button type="button" class="gt-x" data-close="${g}" aria-label="Cerrar la pestaña ${g}">×</button></span>`).join('');
  const rest = Object.keys(GROUPS).filter(g => !state.tabs.includes(g));
  $('g-open').innerHTML = '<option value="">Abrir otro grupo…</option>' + rest.map(g => `<option>${g}</option>`).join('');
  $('g-open').hidden = !rest.length;
}
function tallyText(list) {
  const t = {}; list.forEach(m => { const x = classifyMineral(m.group, m.ox, m.feT, m.obs).mineral; if (x !== '—') t[x] = (t[x] || 0) + 1; });
  return Object.keys(t).sort((a, b) => t[b] - t[a]).map(k => `<li><b>${esc(k)}</b> ${t[k]}</li>`).join('');
}
/* Columnas del grupo más las que traigan las muestras y no estén */
function colsOf(g, list) {
  const c = colsBase(g, list), hay = k => list.some(m => m.ox[k] > 0), i = c.indexOf('FeO');
  if (i < 0 || !hay('Fe2O3') || c.includes('Fe2O3')) return c;
  return c.slice(0, hay('FeO') ? i + 1 : i).concat('Fe2O3', c.slice(i + 1));
}
function colsBase(g, list) {
  const el = list.length && list.every(m => isElemental(m.ox) || !KEYS.some(k => m.ox[k] > 0)) && list.some(m => isElemental(m.ox));
  const base = GROUPS[g].ox.filter(k => !el || ELEMS.includes(k) || list.some(m => m.ox[k] > 0));
  return RULED.includes(g) && !list.some(m => usesCat(g, catHit(g, m.ox))) ? base : base.concat(KEYS.filter(k => !base.includes(k) && list.some(m => m.ox[k] >= 0.05)));
}
function renderGroup() {
  const g = state.tab, list = state.min.filter(m => m.group === g), G = { ox: colsOf(g, list), how: GROUPS[g].how };
  $('g-title').textContent = g;
  $('g-how').textContent = G.how;
  summary();
  $('g-copy').hidden = !list.length;
  $('g-export').hidden = !list.length; expSay('');
  $('g-table').innerHTML = list.length
    ? `<table><thead><tr><th class="name">Muestra</th><th>Mineral</th><th>Fórmula estructural</th>${G.ox.map(k => `<th class="n">${labFe(k, list.every(m => m.feT))}</th>`).join('')}<th></th></tr></thead><tbody>` +
      list.map(m => `<tr data-id="${m.id}"><td class="name"><input type="text" class="m-name" id="m${m.id}-name" value="${esc(m.name)}" aria-label="Nombre de la muestra"></td>
        <td class="m-min">${mineralCell(m)}</td><td class="m-fx">${formulaCell(m)}</td>${G.ox.map(k => `<td class="n"><input class="num" id="m${m.id}-${k}" data-k="${k}" inputmode="decimal" autocomplete="off" aria-label="${lab(k)} de ${esc(m.name)}" value="${m.ox[k] == null ? '' : String(m.ox[k]).replace('.', ',')}"></td>`).join('')}
        <td><button type="button" class="m-del" aria-label="Quitar ${esc(m.name)}">Quitar</button></td></tr>`).join('') + '</tbody></table>'
    : `<div class="empty"><p>No hay muestras en ${esc(g)}. Analízalas desde la pestaña Análisis o añade una a mano.</p></div>`;
}
function showTab(g, top) {
  state.tab = isGroup(g) && state.tabs.includes(g) ? g : '';
  $('paso1').hidden = !!state.tab; $('paso2').hidden = !state.tab;
  renderTabs();
  if (state.tab) renderGroup(); else render();
  if (top) $('gtabs').scrollIntoView({ block: 'nearest' });
}
$('gtabs').addEventListener('click', e => {
  const x = e.target.closest('[data-close]'), t = e.target.closest('[data-tab]');
  if (x) { const g = x.dataset.close; state.tabs = state.tabs.filter(k => k !== g); showTab(state.tab === g ? '' : state.tab); }
  else if (t) showTab(t.dataset.tab);
});
$('g-open').addEventListener('change', e => { const g = e.target.value; if (!g) return; analyse(g); showTab(g); });
$('g-table').addEventListener('input', e => {
  const tr = e.target.closest('tr[data-id]'); if (!tr) return;
  const m = state.min.find(x => x.id === +tr.dataset.id);
  m.edit = true;
  if (e.target.matches('.m-name')) { m.name = e.target.value; return; }
  const k = e.target.dataset.k; if (!k) return;
  const p = parseNumber(e.target.value);
  e.target.classList.toggle('bad', p.kind === 'bad');
  if (p.kind === 'num') m.ox[k] = p.v; else if (p.kind === 'ld') m.ox[k] = 0; else delete m.ox[k];
  tr.querySelector('.m-min').innerHTML = p.kind === 'bad' ? '<b class="off">—</b><small>Hay un valor que no es un número.</small>' : mineralCell(m);
  tr.querySelector('.m-fx').innerHTML = p.kind === 'bad' ? '' : formulaCell(m);
  summary();
});
const drop1 = ids => { state.min = state.min.filter(m => !ids.has(m.id)); state.rows.forEach(r => { if (ids.has(r.sent)) r.sent = 0; }); };
$('g-table').addEventListener('click', e => {
  if (!e.target.closest('.m-del')) return;
  const id = +e.target.closest('tr').dataset.id, q = state.min.find(m => m.id === id);
  if (!window.confirm(`¿Quitar «${q.name}» de este grupo?`)) return;
  drop1(new Set([id])); renderTabs(); renderGroup();
});
$('g-table').addEventListener('change', e => {
  if (!e.target.matches('.m-obs')) return;
  const tr = e.target.closest('tr'), m = state.min.find(x => x.id === +tr.dataset.id);
  m.obs = e.target.value; tr.querySelector('.m-min').innerHTML = mineralCell(m); $(`m${m.id}-obs`).focus(); summary();
});
$('g-add').addEventListener('click', () => {
  const id = uid++, g = state.tab;
  state.min.push({ id, name: `Muestra ${state.min.filter(m => m.group === g).length + 1}`, group: g, ox: {}, feT: hierro() === 'total', feFijo: !!hierro(), manual: true });
  renderTabs(); renderGroup(); $(`m${id}-${GROUPS[g].ox[0]}`).focus();
});
$('g-copy').addEventListener('click', e => {
  const g = state.tab, G = { ox: colsOf(g, state.min.filter(m => m.group === g)) };
  const head = ['Muestra', 'Grupo', 'Mineral', 'Detalle', 'Fórmula estructural', 'Control'].concat(G.ox.map(k => labExp(k, state.min.filter(m => m.group === g)))).join('\t');
  copyText([head].concat(state.min.filter(m => m.group === g).map(m => {
    const c = classifyMineral(m.group, m.ox, m.feT, m.obs);
    const s = structural(m.group, m.ox, m.feT, m.feFijo);
    return [m.name, m.group, c.mineral, c.detail, formulaText(s), s ? (s.ok ? 'Cuadra' : 'No cuadra: ' + s.bad) : ''].concat(G.ox.map(k => m.ox[k] == null ? '' : f2(m.ox[k]))).join('\t');
  })).join('\n'), e.currentTarget);
});

/* Lo propio, aunque se estén viendo los ejemplos: es lo que se guarda en el dispositivo */
function datosMineral() {
  const p = state.example ? state.propio || { rows: [], min: [], tabs: [], label: '' } : state, mano = state.example ? state.min.filter(m => m.manual) : [];
  return { rows: p.rows, min: p.min.concat(mano), tabs: [...new Set(p.tabs.concat(mano.map(m => m.group)))], label: p.label, hierro: hierro() };
}
/* Pone unos datos guardados en lugar de lo que haya */
function ponMineral(d) {
  const min = (d.min || []).filter(m => m && m.ox && isGroup(m.group)), ids = new Set(min.map(m => m.id));
  const rows = (d.rows || []).filter(r => r && r.ox && r.ld && r.bad); rows.forEach(r => { if (!ids.has(r.sent)) r.sent = 0; });
  uid = Math.max(uid, 1 + Math.max(0, ...min.map(m => +m.id || 0)));
  if (d.hierro in FE_TXT) { $('fe-modo').value = d.hierro; feAviso(); }
  Object.assign(state, { rows, min, tabs: (d.tabs || []).filter(isGroup), label: d.label || '', example: false, propio: null, open: [] });
  showTab('');
}
/* Suma muestras a las propias. Devuelve cuántas eran nuevas */
function sumarFilas(rows, label) {
  const d = datosMineral(), n = ALMACEN.nuevas(rows, d.rows);
  n.forEach(r => { if (r.sel === undefined) r.sel = isGroup(r.group) ? r.group : ''; });
  ponMineral(Object.assign(d, { label: d.rows.length && d.label !== label ? 'Varias cargas' : label, rows: n.concat(d.rows) }));
  return n.length;
}
function limpiarMineral() {
  const d = datosMineral(), n = d.rows.length + d.min.filter(m => !d.rows.some(r => r.sent === m.id)).length;
  if (!window.confirm(`¿Borrar ${n === 1 ? 'la muestra' : `las ${n} muestras`} de Química mineral? Los análisis guardados con nombre y tus archivos no se tocan.`)) return false;
  $('sheet-pick').hidden = true; $('paste-in').value = ''; ponMineral({ hierro: hierro() }); showNotes([]); return true;
}

/* Cambia las filas que se ven. Lo añadido o corregido a mano en un grupo se conserva */
function setRows(rows, opts) {
  opts = opts || {};
  rows.forEach(r => { if (r.sel === undefined) r.sel = isGroup(r.group) ? r.group : ''; });
  if (!opts.keep) {
    state.min = state.min.filter(m => m.manual || m.edit);
    state.tabs = state.tabs.filter(g => state.min.some(m => m.group === g));
    state.open = [];
  }
  state.rows = rows; state.example = !!opts.example; state.label = opts.label || '';
  showTab('');
}
function showExamples() {
  if (!state.example) state.propio = datosMineral();
  else state.propio = Object.assign({}, state.propio, datosMineral());
  state.min = []; state.tabs = []; setRows(classifyReferences(), { example: true }); showNotes([]);
}

function showNotes(list, kind) {
  $('notes').innerHTML = list.map(t => `<p class="note${kind === 'bad' ? ' bad' : ''}">${esc(t)}</p>`).join('');
}

function applyResult(res, label, extra) {
  if (!res.rows.length) { showNotes(res.notes, 'bad'); return; }
  const notes = (extra ? [extra] : []).concat(res.notes);
  const nld = res.rows.filter(r => r.ld.length).length;
  if (nld) notes.push(`${nld} muestra${nld === 1 ? '' : 's'} con valores bajo el límite de detección (<x, n.d.). Los he tratado como 0.`);
  if (enMovil()) MOVIL.cargado();
  const n = sumarFilas(res.rows, label), rep = res.rows.length - n;
  if (rep) notes.unshift(rep === 1 ? '1 muestra ya estaba cargada y no la he repetido.' : `${rep} muestras ya estaban cargadas y no las he repetido.`);
  showNotes(notes);
}

/* Hierro del análisis: al cambiarlo se recalculan las muestras cargadas, sin volver a leer la tabla */
const FE_TXT = {
  '': 'FeO se lee como Fe²⁺ y Fe₂O₃ como Fe³⁺. Una columna de hierro total se queda como total. En granates, piroxenos y algunos óxidos se estima el Fe³⁺ si solo hay FeO.',
  fe2: 'Todo el hierro se calcula como Fe²⁺ (FeO), sin estimar Fe³⁺.',
  fe3: 'Todo el hierro se calcula como Fe³⁺ (Fe₂O₃). Si la tabla lo trae como FeO, se pasa a Fe₂O₃. Los minerales de Fe²⁺, como el almandino o la ilmenita, quedarán sin nombre.',
  total: 'El hierro se queda como total y no se reparte entre Fe²⁺ y Fe³⁺. Se anota como FeO total. No separa magnetita de hematita.'
};
const hierro = () => $('fe-modo').value;
const feAviso = () => { $('fe-hint').textContent = FE_TXT[hierro()] + (hierro() ? ' Las muestras con FeO y Fe₂O₃ medidos por separado, o corregidas a mano, no cambian.' : ''); };
$('fe-modo').addEventListener('change', () => {
  feAviso();
  if (state.example || !state.rows.length) return;
  const mias = new Set(state.min.filter(m => m.edit).map(m => m.id));
  state.rows.forEach(r => {
    if (mias.has(r.sent)) return;
    const mano = isGroup(r.sel) && r.sel !== r.group ? r.sel : '';        /* grupo elegido a mano: se respeta */
    clasificarFila(r, hierro());
    r.sel = mano || (isGroup(r.group) ? r.group : ''); r.sent = 0;
  });
  setRows(state.rows, { label: state.label });
});
$('fe-hint').textContent = FE_TXT[''];

/* Archivos */
async function handleFile(file) {
  const isPdf = /\.pdf$/i.test(file.name) || file.type === 'application/pdf';
  const isImg = /^image\//.test(file.type) || /\.(png|jpe?g|webp|gif)$/i.test(file.name);
  if (isPdf || isImg) { showNotes(['No puedo leer tablas de un PDF ni de una imagen. Sube un CSV o Excel, o pega la tabla.'], 'bad'); return; }
  try {
    const buf = await file.arrayBuffer();
    if (/\.(xlsx|xls|xlsm)$/i.test(file.name)) {
      if (!window.XLSX) { showNotes(['No se pudo cargar el lector de Excel. Guarda la hoja como CSV y súbela de nuevo.'], 'bad'); return; }
      state.wb = XLSX.read(buf, { type: 'array' });
      const sel = $('sheet-sel');
      sel.innerHTML = state.wb.SheetNames.map(n => `<option>${esc(n)}</option>`).join('');
      $('sheet-pick').hidden = state.wb.SheetNames.length < 2;
      state.fileName = file.name;
      loadSheet(state.wb.SheetNames[0]);
    } else {
      let text;
      try { text = new TextDecoder('utf-8', { fatal: true }).decode(buf); }
      catch (e) { text = new TextDecoder('windows-1252').decode(buf); }
      $('sheet-pick').hidden = true;
      applyResult(parseTable(parseDelimited(text), hierro()), file.name);
    }
  } catch (err) {
    showNotes(['No he podido leer el archivo: ' + (err && err.message ? err.message : 'formato no reconocido') + '.'], 'bad');
  }
}
function loadSheet(name) {
  const ws = state.wb.Sheets[name];
  const matrix = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: '' });
  const label = state.wb.SheetNames.length > 1 ? `${state.fileName} · ${name}` : state.fileName;
  applyResult(parseTable(matrix, hierro()), label);
}
document.addEventListener('paste', e => {
  if ($('panel-quimica').hidden) return;
  if (state.tab) return;
  const cd = e.clipboardData; if (!cd) return;
  const box = e.target === $('paste-in'), field = !box && e.target.closest && e.target.closest('input, textarea');
  let t = cd.getData('text/plain');
  if (!/\S/.test(t)) {                       /* sin texto plano: la tabla puede venir solo como HTML */
    const doc = new DOMParser().parseFromString(cd.getData('text/html') || '', 'text/html');
    t = Array.from(doc.querySelectorAll('tr')).map(r => Array.from(r.cells).map(c => c.textContent.trim()).join('\t')).join('\n');
  }
  if (/\S/.test(t)) {
    if (field && !/[\t\n]/.test(t.trim())) return;       /* un solo valor en una casilla: pegado normal */
    if (!box && !/[\t\n]/.test(t.trim())) return;
    if (box && $('paste-in').value.trim() && !/\n/.test(t.trim())) return;
    e.preventDefault(); $('paste-in').value = t.replace(/\s+$/, ''); pasteTable(t); return;
  }
  const f = Array.from(cd.files || []).find(x => /^image\//.test(x.type));
  if (f) { e.preventDefault(); handleFile(f); }
});

$('file-in').addEventListener('change', e => { const f = e.target.files[0]; if (f) handleFile(f); e.target.value = ''; });
$('sheet-sel').addEventListener('change', e => loadSheet(e.target.value));
const drop = $('drop');
['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('over'); }));
['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('over'); }));
drop.addEventListener('drop', e => { const f = e.dataTransfer && e.dataTransfer.files[0]; if (f) handleFile(f); });

/* Pegar tabla. Excel pone en el portapapeles el texto y también una imagen de las celdas: manda siempre el texto. */
function pasteTable(t) {
  $('sheet-pick').hidden = true;
  const res = parseTable(parseDelimited(t), hierro());
  applyResult(res, 'Tabla pegada');
  $(res.rows.length ? 'res-title' : 'notes').scrollIntoView({ block: 'start' });
}
$('paste-go').addEventListener('click', () => {
  const t = $('paste-in').value;
  if (!t.trim()) { showNotes(['Pega primero la tabla con su cabecera.'], 'bad'); return; }
  pasteTable(t);
});

/* Entrada manual */
const cell = k => `<label for="in-${k}"><span>${lab(k)}</span><input class="num" id="in-${k}" inputmode="decimal" autocomplete="off"></label>`;
$('grid-ox').innerHTML = MAIN.map(cell).join('');
$('grid-el').innerHTML = ELEMS.map(cell).join('');
$('grid-more').innerHTML = MORE.map(cell).join('');
$('man-go').addEventListener('click', () => {
  const name = $('man-name').value.trim() || `Muestra ${datosMineral().rows.length + 1}`;
  const used = KEYS.filter(k => $('in-' + k).value.trim() !== '');
  if (!used.length) { showNotes(['Escribe al menos un valor.'], 'bad'); return; }
  const res = parseTable([['Muestra'].concat(used), [name].concat(used.map(k => $('in-' + k).value))], hierro());
  if (!res.rows.length) { showNotes(res.notes, 'bad'); return; }
  if (enMovil()) MOVIL.cargado();
  if (!sumarFilas(res.rows, 'Muestras introducidas')) { showNotes(['Esa muestra ya estaba cargada y no la he repetido.']); return; }
  const r = res.rows[0];
  showNotes(r.ld.length ? ['Los valores bajo el límite de detección se han tratado como 0.'] : []);
  $('man-name').value = '';
});

/* Exportar: un Excel por fase. Los números van como números, no como texto */
const num2 = x => (x == null || !isFinite(x) ? null : Math.round(x * 1000) / 1000);
function groupsMatrix() {
  const used = KEYS.filter(k => state.rows.some(r => r.ox[k] != null));
  return [['Muestra', 'Grupo', 'Total (%)', 'Control del total', 'Motivo'].concat(used.map(k => labExp(k, state.rows)))].concat(
    state.rows.map(r => [r.name, r.sel || r.group, num2(r.total), r.check, r.reason].concat(used.map(k => num2(r.ox[k])))));
}
function groupMatrix(g) {
  const list = state.min.filter(m => m.group === g), cols = colsOf(g, list);
  return [['Muestra', 'Grupo', 'Mineral', 'Detalle', 'Fórmula estructural', 'Control'].concat(cols.map(k => labExp(k, list)))].concat(list.map(m => {
    const c = classifyMineral(m.group, m.ox, m.feT, m.obs), s = structural(m.group, m.ox, m.feT, m.feFijo);
    return [m.name, m.group, c.mineral, c.detail, formulaText(s), s ? (s.ok ? 'Cuadra' : 'No cuadra: ' + s.bad) : ''].concat(cols.map(k => num2(m.ox[k])));
  }));
}
/* Descarga normal del navegador */
const saver = {
  save: async ({ filename, data }) => {
    const u = URL.createObjectURL(new Blob([data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    const a = document.createElement('a'); a.href = u; a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 10000);
  }
};
async function exportTable(matrix, sheet) {
  const say = expSay;
  if (!window.XLSX) { say('No se pudo cargar el generador de Excel. Recarga la página o usa «Copiar tabla».'); return; }
  try {
    const ws = XLSX.utils.aoa_to_sheet(matrix);
    ws['!cols'] = matrix[0].map((h, i) => ({ wch: Math.min(60, Math.max(8, ...matrix.map(r => String(r[i] == null ? '' : r[i]).length + 2))) }));
    ws['!autofilter'] = { ref: ws['!ref'] };
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, sheet.slice(0, 31));
    const file = 'MineralID_' + sheet.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '_') + '.xlsx';
    say('');
    await saver.save({ filename: file, data: XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) });
    say('Exportado: ' + file);
  } catch (e) { say('No se pudo exportar. Usa «Copiar tabla» y pégala en Excel.'); }
}
$('res-export').addEventListener('click', () => exportTable(groupsMatrix(), 'Grupos'));
$('g-export').addEventListener('click', () => exportTable(groupMatrix(state.tab), state.tab));

/* Copiar */
async function copyText(text, btn) {
  const old = btn.textContent;
  try {
    await navigator.clipboard.writeText(text);
    $('fallback').hidden = true;
    btn.textContent = 'Copiado';
    setTimeout(() => { btn.textContent = old; }, 1600);
  } catch (e) {
    $('fallback').hidden = false;
    const ta = $('fallback-ta'); ta.value = text; ta.focus(); ta.select();
  }
}
$('tpl-copy').addEventListener('click', e => {
  const head = ['Muestra'].concat(MAIN).join('\t');
  const ex = ['Ejemplo albita'].concat(MAIN.map(k => ({ SiO2: '67,8', Al2O3: '19,6', Fe2O3: '0,1', CaO: '0,4', Na2O: '11,6', K2O: '0,2' }[k] || ''))).join('\t');
  copyText(head + '\n' + ex, e.currentTarget);
});
$('res-copy').addEventListener('click', e => {
  const used = KEYS.filter(k => state.rows.some(r => r.ox[k] > 0));
  const head = ['Muestra', 'Total', 'Grupo', 'Control del total', 'Motivo'].concat(used.map(k => labExp(k, state.rows))).join('\t');
  const lines = state.rows.map(r => [r.name, r.total == null ? '' : f2(r.total), r.sel || r.group, r.check, r.reason]
    .concat(used.map(k => (r.ox[k] > 0 ? f2(r.ox[k]) : ''))).join('\t'));
  copyText([head].concat(lines).join('\n'), e.currentTarget);
});
$('res-examples').addEventListener('click', showExamples);
$('res-clear').addEventListener('click', limpiarMineral);


/* ---------- Foto ---------- */
const FOTO = {"minerales": [["Acantita (argentita)", "Ag2S", 2.0, 2.5, "negra", "7,2", "metálico", "", "Negra, se corta con navaja como el plomo", "acanthite"], ["Actinolita", "Ca2(Mg,Fe)5Si8O22(OH)2", 5.0, 6.0, "blanca", "3,1", "vítreo", "", "Prismas verdes alargados o fibras", "actinolite"], ["Adamita", "Zn2AsO4(OH)", 3.5, 3.5, "blanca", "4,4", "vítreo", "T", "Abanicos amarillo verdosos, fluorescente en verde", "adamite"], ["Albita", "NaAlSi3O8", 6.0, 6.5, "blanca", "2,62", "vítreo", "", "Maclas polisintéticas finas, blanca", "albite"], ["Almandino", "Fe3Al2(SiO4)3", 7.0, 7.5, "blanca", "4,3", "vítreo", "", "Granate rojo vino, en esquistos", "almandine"], ["Amatista (cuarzo)", "SiO2", 7.0, 7.0, "blanca", "2,65", "vítreo", "", "Cuarzo violeta: raya el vidrio", "amethyst"], ["Amazonita (microclina)", "KAlSi3O8", 6.0, 6.5, "blanca", "2,56", "vítreo", "", "Verde azulada con vetas blancas", "amazonite"], ["Andalucita", "Al2SiO5", 6.5, 7.5, "blanca", "3,15", "vítreo", "", "Prismas casi cuadrados; quiastolita con cruz negra", "andalusite"], ["Andradita", "Ca3Fe2(SiO4)3", 6.5, 7.0, "blanca", "3,86", "vítreo a adamantino", "", "Granate: dodecaedros sin exfoliación", "andradite"], ["Anglesita", "PbSO4", 2.5, 3.0, "blanca", "6,3", "adamantino", "", "Muy pesada; no efervesce, a diferencia de la cerusita", "anglesite"], ["Apatito", "Ca5(PO4)3(F,OH,Cl)", 5.0, 5.0, "blanca", "3,2", "vítreo", "", "Prismas hexagonales que se rayan con la navaja", "apatite"], ["Aragonito", "CaCO3", 3.5, 4.0, "blanca", "2,94", "vítreo", "A", "Efervesce como la calcita, pero sin su exfoliación", "aragonite"], ["Arsenopirita", "FeAsS", 5.5, 6.0, "negra", "6,07", "metálico", "T", "Blanco estaño; huele a ajo al golpearla", "arsenopyrite"], ["Arsénico", "As", 3.5, 3.5, "gris", "5,7", "metálico", "T", "Costras en capas, gris oscuro", "arsenic"], ["Atacamita", "Cu2Cl(OH)3", 3.0, 3.5, "verde", "3,8", "vítreo a adamantino", "", "Verde oscuro; no efervesce", "atacamite"], ["Augita", "(Ca,Na)(Mg,Fe,Al)(Si,Al)2O6", 5.5, 6.0, "gris", "3,3", "vítreo", "", "Prismas cortos negros, exfoliación a casi 90°", "augite"], ["Auricalcita", "(Zn,Cu)5(CO3)2(OH)6", 1.0, 2.0, "azul", "3,9", "sedoso a perlado", "A", "Penachos azul verdosos delicados; efervesce", "aurichalcite"], ["Azufre", "S", 1.5, 2.5, "amarilla", "2,07", "resinoso", "", "Amarillo, ligero, arde con llama azul", "sulphur"], ["Azurita", "Cu3(CO3)2(OH)2", 3.5, 4.0, "azul", "3,77", "vítreo", "A", "Azul intenso, junto a malaquita; efervesce", "azurite"], ["Baritina", "BaSO4", 3.0, 3.5, "blanca", "4,5", "vítreo", "", "Pesada para ser clara; tablillas y crestas", "baryte"], ["Berilo", "Be3Al2Si6O18", 7.5, 8.0, "blanca", "2,7", "vítreo", "", "Prismas hexagonales, normalmente lisos", "beryl"], ["Bismuto", "Bi", 2.0, 2.5, "gris", "9,8", "metálico", "", "Blanco rosado, muy pesado", "bismuth"], ["Blenda (esfalerita)", "ZnS", 3.5, 4.0, "marrón", "4,0", "resinoso a adamantino", "", "Seis exfoliaciones; la raya, más clara, huele a azufre", "sphalerite"], ["Boracita", "Mg3B7O13Cl", 7.0, 7.5, "blanca", "2,9", "vítreo", "", "Cristales pseudocúbicos duros en evaporitas", "boracite"], ["Bournonita", "PbCuSbS3", 2.5, 3.0, "gris", "5,8", "metálico", "", "Maclas en rueda dentada", "bournonite"], ["Brasilianita", "NaAl3(PO4)2(OH)4", 5.5, 5.5, "blanca", "2,98", "vítreo", "", "Verde amarillenta, en pegmatitas", "brazilianite"], ["Calcedonia", "SiO2", 6.5, 7.0, "blanca", "2,6", "céreo", "", "Sin cristales visibles, superficies botroidales, brillo céreo", "chalcedony"], ["Calcita", "CaCO3", 3.0, 3.0, "blanca", "2,71", "vítreo", "A", "Efervesce con ácido clorhídrico frío y se exfolia en romboedros", "calcite"], ["Calcopirita", "CuFeS2", 3.5, 4.0, "negra", "4,2", "metálico", "", "Amarillo latón con irisaciones; se raya con navaja", "chalcopyrite"], ["Calcosina", "Cu2S", 2.5, 3.0, "negra", "5,7", "metálico", "", "Gris plomo, algo séctil", "chalcocite"], ["Cancrinita", "Na6Ca2Al6Si6O24(CO3)2", 5.0, 6.0, "blanca", "2,45", "vítreo a graso", "a", "Amarilla o naranja, en sienitas nefelínicas", "cancrinite"], ["Casiterita", "SnO2", 6.0, 7.0, "blanca", "7,0", "adamantino", "", "Muy pesada, brillo adamantino y maclas en codo", "cassiterite"], ["Cavansita", "Ca(VO)Si4O10·4H2O", 3.0, 4.0, "azul", "2,3", "vítreo", "", "Rosetas azul intenso sobre zeolitas", "cavansite"], ["Celestina", "SrSO4", 3.0, 3.5, "blanca", "3,97", "vítreo", "", "Tablillas azul pálido, algo pesada", "celestine"], ["Cerusita", "PbCO3", 3.0, 3.5, "blanca", "6,55", "adamantino", "a", "Maclas en estrella o reticuladas, muy pesada", "cerussite"], ["Cianita", "Al2SiO5", 4.5, 7.0, "blanca", "3,6", "vítreo a perlado", "", "Láminas azules: se raya a lo largo pero no a lo ancho", "kyanite"], ["Cinabrio", "HgS", 2.0, 2.5, "roja", "8,1", "adamantino", "T", "Rojo, raya escarlata, pesadísimo", "cinnabar"], ["Circón", "ZrSiO4", 7.5, 7.5, "blanca", "4,65", "adamantino", "", "Prismas cortos con pirámide, duro y pesado", "zircon"], ["Cobaltita", "CoAsS", 5.5, 5.5, "negra", "6,3", "metálico", "T", "Blanco plata rosado, cubos estriados", "cobaltite"], ["Cobre", "Cu", 2.5, 3.0, "roja", "8,9", "metálico", "", "Rojizo, maleable, con pátina verde o negra", "copper"], ["Corindón", "Al2O3", 9.0, 9.0, "blanca", "4,0", "adamantino a vítreo", "", "Raya al topacio; prismas hexagonales en barril", "corundum"], ["Cornalina (calcedonia)", "SiO2", 6.5, 7.0, "blanca", "2,6", "céreo", "", "Calcedonia roja anaranjada, translúcida", "carnelian"], ["Covellina", "CuS", 1.5, 2.0, "negra", "4,68", "submetálico", "", "Azul añil con irisaciones, láminas blandas", "covellite"], ["Creedita", "Ca3Al2SO4(F,OH)10·2H2O", 4.0, 4.0, "blanca", "2,7", "vítreo", "", "Esferas de púas naranjas, blancas o violetas", "creedite"], ["Crisoberilo", "BeAl2O4", 8.5, 8.5, "blanca", "3,7", "vítreo", "", "Durísimo, maclas pseudohexagonales", "chrysoberyl"], ["Crisocola", "(Cu,Al)2H2Si2O5(OH)4·nH2O", 2.5, 3.5, "verde", "2,2", "céreo a terroso", "", "Costras azul verdosas; no efervesce", "chrysocolla"], ["Crisoprasa (calcedonia)", "SiO2", 6.5, 7.0, "blanca", "2,6", "céreo", "", "Calcedonia verde manzana", "chrysoprase"], ["Crocoíta", "PbCrO4", 2.5, 3.0, "naranja", "6,0", "adamantino", "T", "Prismas largos rojo anaranjados, pesados", "crocoite"], ["Cromita", "FeCr2O4", 5.5, 5.5, "marrón", "4,6", "submetálico", "m", "Negra con raya parda, en rocas ultrabásicas", "chromite"], ["Cuarzo", "SiO2", 7.0, 7.0, "blanca", "2,65", "vítreo", "", "Raya el vidrio, fractura concoidea y sin exfoliación", "quartz"], ["Cuprita", "Cu2O", 3.5, 4.0, "roja", "6,1", "adamantino", "", "Rojo oscuro, raya pardo rojiza", "cuprite"], ["Danburita", "CaB2Si2O8", 7.0, 7.5, "blanca", "3,0", "vítreo", "", "Prismas como el topacio, sin su exfoliación", "danburite"], ["Datolita", "CaBSiO4(OH)", 5.0, 5.5, "blanca", "3,0", "vítreo", "", "Cristales con muchas caras, verde pálido", "datolite"], ["Descloizita", "PbZnVO4(OH)", 3.0, 3.5, "marrón", "6,2", "graso", "", "Cristales pardos en punta de flecha, pesados", "descloizite"], ["Diamante", "C", 10.0, 10.0, "blanca", "3,52", "adamantino", "", "Raya todo lo demás; octaedros", "diamond"], ["Dioptasa", "CuSiO3·H2O", 5.0, 5.0, "verde", "3,3", "vítreo", "", "Verde esmeralda, pero se raya con la navaja", "dioptase"], ["Diópsido", "CaMgSi2O6", 5.5, 6.5, "blanca", "3,3", "vítreo", "", "Exfoliación a casi 90°, verde claro", "diopside"], ["Dolomita", "CaMg(CO3)2", 3.5, 4.0, "blanca", "2,85", "vítreo a perlado", "a", "Romboedros curvos; efervesce solo en polvo o caliente", "dolomite"], ["Egirina", "NaFeSi2O6", 6.0, 6.5, "amarilla", "3,55", "vítreo", "", "Prismas negros verdosos acabados en punta", "aegirine"], ["Epidota", "Ca2(Al,Fe)3(SiO4)3(OH)", 6.0, 7.0, "gris", "3,4", "vítreo", "", "Verde pistacho, prismas estriados", "epidote"], ["Eritrina", "Co3(AsO4)2·8H2O", 1.5, 2.5, "roja", "3,1", "vítreo a terroso", "T", "Rosa carmín, sobre minerales de cobalto", "erythrite"], ["Escapolita", "(Na,Ca)4(Al,Si)12O24(Cl,CO3,SO4)", 5.5, 6.0, "blanca", "2,65", "vítreo", "", "Prismas cuadrados, a menudo fluorescente", "scapolite"], ["Escorodita", "FeAsO4·2H2O", 3.5, 4.0, "blanca", "3,28", "vítreo", "T", "Verde azulada, alteración de arsenopirita", "scorodite"], ["Espesartina", "Mn3Al2(SiO4)3", 7.0, 7.5, "blanca", "4,19", "vítreo", "", "Granate naranja, sin exfoliación", "spessartine"], ["Espinela", "MgAl2O4", 7.5, 8.0, "blanca", "3,6", "vítreo", "", "Octaedros muy duros", "spinel"], ["Espodumena", "LiAlSi2O6", 6.5, 7.0, "blanca", "3,15", "vítreo", "", "Prismas aplastados y estriados, exfoliación prismática", "spodumene"], ["Estibina", "Sb2S3", 2.0, 2.0, "gris", "4,63", "metálico", "", "Prismas largos en haces, blanda, tizna", "stibnite"], ["Estilbita", "NaCa4(Si27Al9)O72·28H2O", 3.5, 4.0, "blanca", "2,2", "perlado", "", "Haces en forma de gavilla o pajarita", "stilbite"], ["Etringita", "Ca6Al2(SO4)3(OH)12·26H2O", 2.0, 2.5, "blanca", "1,77", "vítreo", "", "Prismas hexagonales amarillos muy ligeros", "ettringite"], ["Eudialita", "Na15Ca6Fe3Zr3Si26O73(OH)5", 5.0, 6.0, "blanca", "2,9", "vítreo", "", "Granos rojos o rosas en sienitas nefelínicas", "eudialyte"], ["Fluorita", "CaF2", 4.0, 4.0, "blanca", "3,18", "vítreo", "", "Cubos u octaedros, exfoliación octaédrica perfecta", "fluorite"], ["Fosfofilita", "Zn2Fe(PO4)2·4H2O", 3.0, 3.5, "blanca", "3,1", "vítreo", "", "Azul verdosa transparente y frágil", "phosphophyllite"], ["Franckeíta", "Pb5Sn3Sb2S14", 2.5, 3.0, "negra", "5,9", "metálico", "", "Rosetas de láminas negras flexibles", "franckeite"], ["Galena", "PbS", 2.5, 2.75, "gris", "7,5", "metálico", "", "Exfoliación cúbica perfecta y muy pesada", "galena"], ["Goethita", "FeO(OH)", 5.0, 5.5, "marrón", "4,3", "submetálico a terroso", "", "Botroidal o fibrosa, raya pardo amarillenta", "goethite"], ["Grafito", "C", 1.0, 2.0, "negra", "2,23", "metálico", "", "Tizna el papel; tacto graso y ligero", "graphite"], ["Grosularia", "Ca3Al2(SiO4)3", 6.5, 7.0, "blanca", "3,59", "vítreo", "", "Granate de skarn, sin exfoliación", "grossular"], ["Hedenbergita", "CaFeSi2O6", 5.5, 6.5, "gris", "3,6", "vítreo", "", "Agregados radiados verde negruzcos, en skarn", "hedenbergite"], ["Hematites", "Fe2O3", 5.0, 6.5, "roja", "5,26", "metálico o terroso", "m", "Raya rojo cereza, sea cual sea su color", "hematite"], ["Hemimorfita", "Zn4Si2O7(OH)2·H2O", 4.5, 5.0, "blanca", "3,45", "vítreo", "", "Abanicos de tablillas o costras azules; no efervesce", "hemimorphite"], ["Hornblenda", "Ca2(Mg,Fe,Al)5(Si,Al)8O22(OH)2", 5.0, 6.0, "gris", "3,2", "vítreo", "", "Dos exfoliaciones a 56° y 124°", "hornblende"], ["Ilmenita", "FeTiO3", 5.0, 6.0, "negra", "4,72", "metálico", "m", "Negra, magnetismo débil, raya negra a parda", "ilmenite"], ["Jade nefrita", "Ca2(Mg,Fe)5Si8O22(OH)2", 6.0, 6.5, "blanca", "3,0", "graso", "", "Verde, compacta y muy tenaz", "nephrite"], ["Jaspe", "SiO2", 6.5, 7.0, "blanca", "2,6", "mate", "", "Opaco, rojo o verde, raya el vidrio", "jasper"], ["Labradorita", "(Ca,Na)(Si,Al)4O8", 6.0, 6.5, "blanca", "2,7", "vítreo", "", "Reflejos azules y verdes al girarla", "labradorite"], ["Lazurita (lapislázuli)", "Na6Ca2(Al6Si6O24)(SO4,S)2", 5.0, 5.5, "azul", "2,4", "mate a vítreo", "", "Azul intenso con puntos de pirita y vetas blancas", "lazurite"], ["Legrandita", "Zn2AsO4(OH)·H2O", 4.5, 5.0, "blanca", "4,0", "vítreo", "T", "Haces de prismas amarillo canario", "legrandite"], ["Limonita", "FeO(OH)·nH2O", 4.0, 5.5, "marrón", "3,8", "terroso", "", "Masas pardo amarillentas, raya ocre", "limonite"], ["Ludlamita", "Fe3(PO4)2·4H2O", 3.5, 3.5, "blanca", "3,15", "vítreo", "", "Tablillas verde manzana", "ludlamite"], ["Magnetita", "Fe3O4", 5.5, 6.5, "negra", "5,18", "metálico", "M", "La atrae con fuerza un imán", "magnetite"], ["Malaquita", "Cu2CO3(OH)2", 3.5, 4.0, "verde", "4,0", "sedoso", "A", "Verde con bandas; efervesce", "malachite"], ["Manganita", "MnO(OH)", 4.0, 4.0, "marrón", "4,3", "submetálico", "", "Prismas negros estriados en haces", "manganite"], ["Marcasita", "FeS2", 6.0, 6.5, "negra", "4,9", "metálico", "", "Crestas de gallo; se altera a polvo blanco", "marcasite"], ["Microclina", "KAlSi3O8", 6.0, 6.5, "blanca", "2,56", "vítreo", "", "Dos exfoliaciones casi a 90°", "microcline"], ["Millerita", "NiS", 3.0, 3.5, "negra", "5,5", "metálico", "", "Agujas finísimas amarillo latón", "millerite"], ["Mimetita", "Pb5(AsO4)3Cl", 3.5, 4.0, "blanca", "7,2", "resinoso", "T", "Prismas hexagonales en barril, amarillos, muy pesada", "mimetite"], ["Molibdenita", "MoS2", 1.0, 1.5, "gris", "4,7", "metálico", "", "Láminas blandas gris azuladas; más pesada que el grafito", "molybdenite"], ["Moscovita", "KAl2(AlSi3O10)(OH)2", 2.0, 2.5, "blanca", "2,8", "perlado", "", "Láminas flexibles y elásticas, plateadas", "muscovite"], ["Natrolita", "Na2Al2Si3O10·2H2O", 5.0, 5.5, "blanca", "2,25", "vítreo a sedoso", "", "Agujas blancas en cavidades de basalto", "natrolite"], ["Oligoclasa", "(Na,Ca)(Si,Al)4O8", 6.0, 6.5, "blanca", "2,65", "vítreo", "", "Plagioclasa: maclas finas en la exfoliación", "oligoclase"], ["Olivino", "(Mg,Fe)2SiO4", 6.5, 7.0, "blanca", "3,3", "vítreo", "", "Granos verde oliva en basalto o peridotita", "olivine"], ["Olmiíta", "CaMnSiO3(OH)2", 5.0, 5.5, "blanca", "3,05", "vítreo", "", "Rosa salmón, de N'Chwaning (Sudáfrica)", "olmiite"], ["Oro", "Au", 2.5, 3.0, "amarilla", "19,3", "metálico", "", "Maleable y pesadísimo; la raya es amarilla, no negra", "gold"], ["Oropimente", "As2S3", 1.5, 2.0, "amarilla", "3,49", "perlado a resinoso", "T", "Amarillo oro, láminas blandas; suele ir con rejalgar", "orpiment"], ["Ortosa", "KAlSi3O8", 6.0, 6.5, "blanca", "2,56", "vítreo", "", "Dos exfoliaciones a 90°, sin maclas finas", "orthoclase"], ["Pectolita", "NaCa2Si3O8(OH)", 4.5, 5.0, "blanca", "2,8", "sedoso", "", "Agujas blancas radiadas que pinchan", "pectolite"], ["Pirargirita", "Ag3SbS3", 2.5, 2.5, "roja", "5,85", "adamantino", "", "Rojo oscuro, raya roja, muy pesada", "pyrargyrite"], ["Pirita", "FeS2", 6.0, 6.5, "negra", "5,02", "metálico", "", "Cubos estriados; amarillo latón y no se raya con navaja", "pyrite"], ["Piromorfita", "Pb5(PO4)3Cl", 3.5, 4.0, "blanca", "7,0", "resinoso", "", "Prismas hexagonales en tonel, muy pesada", "pyromorphite"], ["Pirrotina", "Fe1−xS", 3.5, 4.5, "negra", "4,6", "metálico", "M", "Bronce; la atrae el imán", "pyrrhotite"], ["Plata", "Ag", 2.5, 3.0, "gris", "10,5", "metálico", "", "Muy pesada, maleable, se empaña de negro", "silver"], ["Pollucita", "(Cs,Na)2Al2Si4O12·H2O", 6.5, 7.0, "blanca", "2,9", "vítreo", "", "Masas blancas en pegmatitas con litio", "pollucite"], ["Prehnita", "Ca2Al2Si3O10(OH)2", 6.0, 6.5, "blanca", "2,9", "vítreo a perlado", "", "Bolas verde manzana en cavidades de basalto", "prehnite"], ["Proustita", "Ag3AsS3", 2.0, 2.5, "roja", "5,57", "adamantino", "T", "Rojo vivo, raya bermellón", "proustite"], ["Rodocrosita", "MnCO3", 3.5, 4.0, "blanca", "3,7", "vítreo", "a", "Rosa, exfoliación romboédrica; efervesce en caliente", "rhodochrosite"], ["Rodonita", "MnSiO3", 5.5, 6.5, "blanca", "3,6", "vítreo", "", "Rosa con venas negras; más dura que la rodocrosita", "rhodonite"], ["Rosasita", "(Cu,Zn)2CO3(OH)2", 4.0, 4.0, "verde", "4,1", "sedoso", "A", "Bolitas azul verdosas; efervesce", "rosasite"], ["Rutilo", "TiO2", 6.0, 6.5, "marrón", "4,23", "adamantino", "", "Agujas o prismas rojizos con maclas en rodilla", "rutile"], ["Scheelita", "CaWO4", 4.5, 5.0, "blanca", "6,1", "adamantino", "", "Muy pesada; fluorescencia azul con luz ultravioleta corta", "scheelite"], ["Siderita", "FeCO3", 3.5, 4.5, "blanca", "3,9", "vítreo", "a", "Romboedros pardos; efervesce en caliente", "siderite"], ["Smithsonita", "ZnCO3", 4.0, 4.5, "blanca", "4,4", "vítreo a perlado", "a", "Masas botroidales, pesada para ser carbonato", "smithsonite"], ["Sílex", "SiO2", 6.5, 7.0, "blanca", "2,6", "céreo a mate", "", "Nódulos en calizas, fractura concoidea cortante", "flint"], ["Tetraedrita", "(Cu,Fe,Zn)12Sb4S13", 3.0, 4.5, "negra", "4,9", "metálico", "", "Tetraedros grises, sin exfoliación", "tetrahedrite"], ["Titanita", "CaTiSiO5", 5.0, 5.5, "blanca", "3,5", "adamantino", "", "Cristales en cuña", "titanite"], ["Topacio", "Al2SiO4(F,OH)2", 8.0, 8.0, "blanca", "3,5", "vítreo", "", "Muy duro, exfoliación basal perfecta y estriado vertical", "topaz"], ["Tremolita", "Ca2Mg5Si8O22(OH)2", 5.0, 6.0, "blanca", "3,0", "sedoso", "", "Blanca, fibrosa o en láminas largas", "tremolite"], ["Turmalina", "(Na,Ca)(Mg,Fe,Li,Al)3Al6(BO3)3Si6O18(OH)4", 7.0, 7.5, "blanca", "3,0–3,2", "vítreo", "", "Prismas estriados a lo largo con sección de triángulo curvo", "tourmaline"], ["Uvarovita", "Ca3Cr2(SiO4)3", 6.5, 7.0, "blanca", "3,8", "vítreo", "", "Granate verde esmeralda diminuto, con cromita", "uvarovite"], ["Vanadinita", "Pb5(VO4)3Cl", 3.0, 4.0, "amarilla", "6,9", "adamantino", "", "Prismas hexagonales rojos, muy pesada", "vanadinite"], ["Vauxita", "FeAl2(PO4)2(OH)2·6H2O", 3.5, 3.5, "blanca", "2,4", "vítreo", "", "Azul cielo, de Llallagua (Bolivia)", "vauxite"], ["Vesubiana (idocrasa)", "Ca19(Al,Mg,Fe)13Si18O68(OH,O,F)10", 6.5, 6.5, "blanca", "3,4", "vítreo", "", "Prismas cuadrados estriados, en skarn", "vesuvianite"], ["Vivianita", "Fe3(PO4)2·8H2O", 1.5, 2.0, "azul", "2,68", "vítreo a perlado", "", "Blanda, azul verdosa; se oscurece con la luz", "vivianite"], ["Wavellita", "Al3(PO4)2(OH)3·5H2O", 3.5, 4.0, "blanca", "2,36", "vítreo", "", "Esferas radiadas verdes o amarillas", "wavellite"], ["Wolframita", "(Fe,Mn)WO4", 4.0, 4.5, "marrón", "7,3", "submetálico", "m", "Láminas negras muy pesadas con una exfoliación perfecta", "wolframite"], ["Wollastonita", "CaSiO3", 4.5, 5.0, "blanca", "2,9", "sedoso", "", "Fibras blancas en skarn; sin efervescencia", "wollastonite"], ["Wulfenita", "PbMoO4", 2.5, 3.0, "blanca", "6,8", "adamantino", "", "Tablillas cuadradas anaranjadas o amarillas, pesadas", "wulfenite"], ["Yeso", "CaSO4·2H2O", 1.5, 2.0, "blanca", "2,32", "vítreo a sedoso", "", "Se raya con la uña", "gypsum"], ["Zoisita", "Ca2Al3(SiO4)3(OH)", 6.0, 7.0, "blanca", "3,35", "vítreo", "", "Prismas estriados; la tanzanita es azul violeta", "zoisite"], ["Ágata", "SiO2", 6.5, 7.0, "blanca", "2,6", "céreo", "", "Bandas concéntricas de colores", "agate"], ["Ámbar", "resina fósil", 2.0, 2.5, "blanca", "1,08", "resinoso", "", "Ligerísimo: flota en agua con sal", "amber"], ["Ópalo", "SiO2·nH2O", 5.5, 6.5, "blanca", "2,1", "vítreo a resinoso", "", "Ligero, sin cristales, a veces con juego de colores", "opal"]], "partes": ["red-1.bin", "red-2.bin", "red-3.bin"], "total": 61527609, "temp": 0.8500000000000003};
const FN = FOTO.minerales;                       /* [nombre, fórmula, dmin, dmax, raya, densidad, brillo, marcas, clave, inglés] */
const ph = { list: [], worker: null, busy: false, last: null, ras: null, ras2: null, run: 0, ready: false, modo: 'roca' };
/* Segunda red, solo para rocas */
const FOTO2 = { partes: ['roca-1.bin', 'roca-2.bin', 'roca-3.bin'], total: 51385232 };
const FSIZE = 280;
function phAdd(files) {
  const ok = Array.from(files).filter(f => /^image\//.test(f.type) || /\.(jpe?g|png|webp|gif|bmp|heic)$/i.test(f.name)).slice(0, 4 - ph.list.length);
  if (!ok.length) { phMsg(ph.list.length >= 4 ? 'Ya hay 4 fotos. Quita alguna para añadir otra.' : 'Elige una foto en JPG, PNG o WebP.', 'bad'); return; }
  ok.forEach(f => {
    const im = new Image(), u = URL.createObjectURL(f);
    im.onload = () => { ph.list.push({ im, file: f, z: 1, x: 0.5, y: 0.5 }); ph.last = null; phMsg(''); phDraw(); };
    im.onerror = () => { URL.revokeObjectURL(u); phMsg(`No se pudo abrir «${f.name}». Las fotos HEIC del iPhone hay que pasarlas antes a JPG.`, 'bad'); };
    im.src = u;
  });
}
function phMsg(t, k) { const m = $('ph-msg'); m.textContent = t; m.hidden = !t; m.className = 'banner' + (k === 'bad' ? ' no' : ''); }
/* Cuadrado visible de cada foto: es justo lo que ve la red */
function phBox(p) {
  const s = Math.min(p.im.naturalWidth, p.im.naturalHeight) / p.z, hx = s / 2 / p.im.naturalWidth, hy = s / 2 / p.im.naturalHeight;
  p.x = Math.min(1 - hx, Math.max(hx, p.x)); p.y = Math.min(1 - hy, Math.max(hy, p.y));
  return [p.x * p.im.naturalWidth - s / 2, p.y * p.im.naturalHeight - s / 2, s];
}
function phPaint(p, cv) {
  const [x, y, s] = phBox(p), c = cv.getContext('2d'); c.imageSmoothingQuality = 'high';
  c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height); c.drawImage(p.im, x, y, s, s, 0, 0, cv.width, cv.height);
}
function phDraw() {
  const box = $('ph-list'); box.textContent = '';
  ph.list.forEach((p, i) => {
    const d = document.createElement('div'); d.className = 'ph-item';
    const cv = document.createElement('canvas'); cv.width = cv.height = FSIZE * 2; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', `Foto ${i + 1}: arrastra para centrar la muestra`);
    const z = document.createElement('input'); z.type = 'range'; z.min = 1; z.max = 6; z.step = 0.05; z.value = p.z; z.setAttribute('aria-label', `Zoom de la foto ${i + 1}`);
    const b = document.createElement('button'); b.className = 'btn'; b.type = 'button'; b.textContent = 'Quitar';
    const row = document.createElement('div'); row.className = 'ph-row'; row.append(z, b); d.append(cv, row); box.append(d); phPaint(p, cv);
    let q = null; const dirty = () => { phPaint(p, cv); if (ph.last) phStale(); };
    z.oninput = () => { p.z = +z.value; dirty(); };
    cv.onpointerdown = e => { q = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); };
    cv.onpointermove = e => { if (!q) return; const s = phBox(p)[2], k = s / cv.clientWidth; p.x -= (e.clientX - q[0]) * k / p.im.naturalWidth; p.y -= (e.clientY - q[1]) * k / p.im.naturalHeight; q = [e.clientX, e.clientY]; dirty(); };
    cv.onpointerup = cv.onpointercancel = () => { q = null; };
    cv.addEventListener('wheel', e => { e.preventDefault(); p.z = Math.min(6, Math.max(1, p.z * (e.deltaY < 0 ? 1.1 : 0.91))); z.value = p.z; dirty(); }, { passive: false });
    b.onclick = () => { ph.list.splice(i, 1); ph.last = null; if (!ph.list.length) phSinSitio(); phDraw(); };
  });
  $('ph-tools').hidden = !ph.list.length; if (!ph.last) $('ph-res').hidden = true;
  if (typeof MOVIL !== 'undefined') MOVIL.fotos();
}
function phStale() { $('ph-go').textContent = 'Identificar de nuevo'; }
/* Reducción bicúbica con suavizado, igual a la del entrenamiento: la del navegador cambia algo el resultado */
function phResize(src, S, D) {
  const k = S / D, sup = 2 * Math.max(1, k), sc = Math.max(1, k), W = [];
  const cub = x => { x = Math.abs(x); return x < 1 ? (1.5 * x - 2.5) * x * x + 1 : x < 2 ? ((-0.5 * x + 2.5) * x - 4) * x + 2 : 0; };
  for (let i = 0; i < D; i++) { const c = (i + 0.5) * k, a = Math.max(0, Math.floor(c - sup + 0.5)), b = Math.min(S, Math.floor(c + sup + 0.5)), w = []; let t = 0; for (let j = a; j < b; j++) { const v = cub((j + 0.5 - c) / sc); w.push(v); t += v; } W.push([a, w.map(v => v / t)]); }
  const clip = v => Math.min(255, Math.max(0, Math.round(v))), m = new Float32Array(D * S * 3), o = new Float32Array(3 * D * D);
  for (let y = 0; y < S; y++) for (let i = 0; i < D; i++) for (let c = 0; c < 3; c++) { let v = 0; const [a, w] = W[i]; for (let j = 0; j < w.length; j++) v += w[j] * src[(y * S + a + j) * 4 + c]; m[(y * D + i) * 3 + c] = clip(v); }
  for (let i = 0; i < D; i++) for (let x = 0; x < D; x++) for (let c = 0; c < 3; c++) { let v = 0; const [a, w] = W[i]; for (let j = 0; j < w.length; j++) v += w[j] * m[((a + j) * D + x) * 3 + c]; o[c * D * D + i * D + x] = clip(v) / 127.5 - 1; }
  return o;
}
function phTensor(p) {
  const S = Math.max(224, Math.min(320, Math.round(phBox(p)[2]))), cv = document.createElement('canvas'); cv.width = cv.height = S; phPaint(p, cv);
  return phResize(cv.getContext('2d').getImageData(0, 0, S, S).data, S, 224);
}
/* La foto y su espejo: promediar las dos da un resultado más estable */
function phFlip(t) { const o = new Float32Array(t.length), D = 224; for (let i = 0; i < t.length; i += D) for (let x = 0; x < D; x++) o[i + x] = t[i + D - 1 - x]; return o; }
/* Recorte más cerrado, un poco por debajo del centro: solo lo usan las rocas, que mejoran al ver el grano */
const phCerca = p => phTensor({ im: p.im, z: p.z * 1.7, x: p.x, y: p.y + 0.05 / p.z });
function phRun() {
  if (ph.busy || !ph.list.length) return;
  if (!ph.worker) { phStart(); return; }
  phSend();
}
const phScript = f => new Promise((ok, no) => { const s = document.createElement('script'); s.src = f; s.onload = ok; s.onerror = no; document.head.append(s); });
async function phStart(plain) {
  ph.busy = true; $('ph-go').disabled = true; phMsg('Cargando la red…');
  try {
    if (plain) { await phScript('foto/ort.wasm.min.js'); await phScript('foto/motor_foto.js'); ph.worker = window.motorFoto; }
    else { ph.worker = new Worker('foto/motor_foto.js'); ph.worker.onerror = () => { if (!ph.ready) phStart(true); }; }
  } catch (e) {
    if (!plain) return phStart(true);
    ph.busy = false; ph.worker = null; $('ph-go').disabled = false; phMsg('Este navegador no deja cargar el reconocimiento por foto.', 'bad'); return;
  }
    ph.worker.onmessage = e => {
      const m = e.data;
      if (m.t === 'pct') { phMsg(`Descargando la red de reconocimiento: ${Math.round(m.v * 100)} % de ${Math.round(m.total / 1e6)} MB. Solo la primera vez.`); return; }
      if (m.t === 'dos') { phMsg('Comparando con la segunda red…'); return; }
      if (m.t === 'ini') { phMsg('Preparando la red…'); return; }
      ph.busy = false; $('ph-go').disabled = false; $('ph-go').textContent = 'Identificar';
      if (m.t === 'err') { if (!ph.ready && !plain) { ph.worker.terminate(); phStart(true); return; } phMsg(ph.ready || navigator.onLine ? 'No se pudo analizar la foto: ' + m.msg : 'La primera vez hace falta internet para descargar la red. Después funciona sin conexión.', 'bad'); if (!ph.ready) ph.worker = null; return; }
      ph.ready = true; phMsg('');
      if (ph.modo === 'roca' && !m.ras2 && !m.falta) { phSend(); return; }   /* se pasó a «Roca» con el análisis a medias */
      /* varias fotos de la misma muestra: se promedian */
      const min = m.out.filter((_, k) => k % 3 < 2);         /* los minerales, como siempre: foto y espejo */
      ph.last = FN.map((_, i) => min.reduce((s, o) => s + o[i], 0) / min.length);
      ph.ras = m.ras[0].map((_, i) => m.ras.reduce((s, o) => s + o[i], 0) / m.ras.length);
      ph.ras2 = m.ras2 && m.ras2[0].map((_, i) => m.ras2.reduce((s, o) => s + o[i], 0) / m.ras2.length); phShow(); if (enMovil()) MOVIL.fotoLista();
    };
  phSend();
}
function phSend() {
  const fotos = ph.list.map(phTensor);
  ph.busy = true; $('ph-go').disabled = true; phMsg('Analizando la foto…');
  ph.worker.postMessage({ id: ++ph.run, parts: FOTO.partes, total: FOTO.total, fotos: fotos.flatMap((t, i) => [t, phFlip(t), phCerca(ph.list[i])]), segunda: ph.modo === 'roca' ? { parts: FOTO2.partes, total: FOTO2.total, fotos } : null });
}
/* Las pruebas de visu corrigen el parecido: lo que contradice una prueba baja mucho, pero no desaparece */
function phFactor(r) {
  const [, , lo, hi, raya, , brillo, mk] = r, v = id => $('ph-' + id).value; let f = 1; const no = [];
  const bad = (t, k) => { f *= k || 0.06; no.push(t); };
  const d = v('dur'); if (d === 'una' && lo > 2.5) bad('dureza'); if (d === 'nav' && (lo >= 5.5 || hi <= 2)) bad('dureza'); if (d === 'vid' && hi < 5.5) bad('dureza'); if (d === 'cua' && hi < 7.5) bad('dureza');
  const y = v('raya'); if (y && raya !== y && !(y === 'gris' && raya === 'negra') && !(y === 'negra' && raya === 'gris') && !(y === 'marrón' && raya === 'amarilla') && !(y === 'amarilla' && raya === 'marrón')) bad('raya', 0.12);
  const a = v('acido'); if (a === 'si' && !mk.includes('A')) bad('ácido', mk.includes('a') ? 0.3 : 0.05); if (a === 'poco' && !/[aA]/.test(mk)) bad('ácido'); if (a === 'no' && mk.includes('A')) bad('ácido', 0.08);
  const i = v('iman'); if (i === 'si' && !mk.includes('M')) bad('imán', mk.includes('m') ? 0.4 : 0.05); if (i === 'no' && mk.includes('M')) bad('imán', 0.08);
  const b = v('brillo'), met = /met[aá]lico/.test(brillo); if (b === 'met' && !met) bad('brillo', 0.12); if (b === 'nomet' && met && !/terroso|resinoso/.test(brillo)) bad('brillo', 0.12);
  return { f, no };
}
/* Sitio donde se recogió la muestra: reordena, pero no elimina */
const phAjuste = () => (ph.sitio ? MINERALES.ajuste(ph.sitio, FN.map(r => r[0])) : null);
const pct = v => (v < 0.01 ? '<1' : Math.round(v * 100)) + ' %';
const PH_NIVEL = { habitual: () => 'habitual en esta roca', posible: () => 'posible en esta roca', indicio: x => `hay un indicio de ${esc((x.indicio.sustancia ? x.indicio.sustancia.toLowerCase() : x.indicio.asociacion).replace(/, ([^,]*)$/, ' y $1'))} a ${UBICACION.dist(x.indicio.m)}`, fuera: () => 'no figura en la lista de esta roca' };
function phSitio() {
  const c = $('ph-sitio'), a = phAjuste();
  if (ph.sitio) {
    const u = ((ph.sitio.geode || ph.sitio.respaldo || {}).unidades || [])[0];
    c.innerHTML = `<p><b>${a.factor ? 'Con la ubicación: ' + esc(a.e.rocas.map(r => r.roca.toLowerCase()).join('; ')) : 'La ubicación no cambia el resultado'}</b></p>` +
      `<p class="sum">${a.factor ? `Suben los minerales habituales de la roca que indica ${a.e.mapa}. Los demás bajan, pero siguen contando.` : a.motivo + '.'}</p>` +
      `<p class="sum">${u ? esc(u.nombre) + ' · ' : ''}${UBICACION.coord(ph.sitio)}</p>${ph.sitioAviso ? `<p class="note">${esc(ph.sitioAviso)}</p>` : ''}<button type="button" class="btn" data-sitio="quitar">Quitar la ubicación</button>`;
    return;
  }
  const l = ph.sitioAbierto ? UBICACION.leer() : [];
  c.innerHTML = `<button type="button" class="btn" data-sitio="abrir" aria-expanded="${!!ph.sitioAbierto}">Usar la ubicación de esta muestra</button>` + (!ph.sitioAbierto ? '' :
    `<p class="sum">Elige el lugar donde la recogiste, no donde haces la foto.</p><button type="button" class="btn" data-sitio="aqui"${ph.sitioEspera ? ' disabled' : ''}>${ph.sitioEspera ? 'Consultando el mapa…' : 'La he recogido aquí'}</button><p class="sum">Al pulsar, las coordenadas se envían al IGME y, si no responde, redondeadas a Macrostrat.</p>` +
    (ph.sitioAviso ? `<p class="note" role="alert">${esc(ph.sitioAviso)}</p>` : '') +
    (l.length ? `<p class="sum">O un punto guardado:</p><ul class="ub-lista ph-puntos">${l.map((p, i) => `<li><button type="button" class="btn" data-sitio="${i}"><b>${esc((((p.geode || p.respaldo || {}).unidades || [])[0] || {}).nombre || 'Sin unidad')}</b><small>${UBICACION.coord(p)} · ${esc(p.fecha || '')}</small></button></li>`).join('')}</ul>` : ''));
}
$('ph-sitio').addEventListener('click', async e => {
  const b = e.target.closest('[data-sitio]'); if (!b) return;
  const v = b.dataset.sitio;
  if (v === 'abrir') { const abierto = ph.sitioAbierto; phSinSitio(); ph.sitioAbierto = !abierto; }
  else if (v === 'quitar') { ph.sitio = null; ph.sitioAbierto = false; ph.sitioAviso = ''; }
  else if (v === 'aqui') {
    const n = ph.sitioTurno = (ph.sitioTurno || 0) + 1;
    ph.sitioEspera = true; ph.sitioAviso = ''; phSitio();
    const p = await UBICACION.aqui();
    if (n !== ph.sitioTurno) return;                 /* mientras tanto se empezó con otra muestra */
    ph.sitioEspera = false; ph.sitio = p; ph.sitioAviso = UBICACION.aviso() || (p ? '' : 'No se pudo consultar. Prueba otra vez.');
  } else { ph.sitioTurno = (ph.sitioTurno || 0) + 1; ph.sitioEspera = false; ph.sitio = UBICACION.leer()[+v] || null; ph.sitioAviso = ''; }
  phShow(); const f = $('ph-sitio').querySelector('.btn'); if (f) f.focus({ preventScroll: true });
});
const phSinSitio = () => { ph.sitio = null; ph.sitioAbierto = ph.sitioEspera = false; ph.sitioAviso = ''; ph.sitioTurno = (ph.sitioTurno || 0) + 1; };
function phRank() {
  const T = FOTO.temp, mx = Math.max(...ph.last), e = ph.last.map(x => Math.exp((x - mx) / T)), s = e.reduce((a, b) => a + b, 0);
  const a = phAjuste(), l = FN.map((r, i) => { const k = phFactor(r), v = e[i] / s * k.f; return { r, sin: v, p: v * (a && a.factor ? a.factor[i] : 1), no: k.no, nivel: a && a.nivel && a.nivel[i], indicio: a && a.indicio && a.indicio[i] }; });
  const t = l.reduce((x, y) => x + y.p, 0), t0 = l.reduce((x, y) => x + y.sin, 0);
  l.forEach(x => { x.p /= t; x.sin /= t0; }); return l.sort((a, b) => b.p - a.p);
}
const plain = n => n.replace(/\s*\(.*/, '').toLowerCase();
const LINKS = r => { const n = encodeURIComponent(plain(r[0])), en = encodeURIComponent(r[9]); return [['Galería FMF', 'https://www.mineralogia.es/index.php?level=search&searchterms=' + n + '&searchauthor=-'], ['Mindat', 'https://www.mindat.org/search.php?search=' + en], ['Wikimedia Commons', 'https://commons.wikimedia.org/w/index.php?search=' + en + '+mineral&ns6=1']]; };
function phShow() {
  if (!ph.last) return;
  if (ph.modo === 'roca') { FOTO_ROCA.mostrar(); return; }
  const l = phRank(), top = l.slice(0, 5).filter((x, i) => i < 3 || x.p >= 0.01), p = top[0].p, obs = ['dur', 'raya', 'brillo', 'acido', 'iman'].some(i => $('ph-' + i).value);
  $('ph-res').hidden = false; phSitio();
  const conSitio = l[0].nivel !== undefined && l[0].nivel !== null;
  $('ph-verd').textContent = p >= 0.7 ? `Lo más probable es ${top[0].r[0].toLowerCase()}.` : p >= 0.35 ? `Se parece sobre todo a ${top[0].r[0].toLowerCase()}, pero no es seguro.` : 'La foto no basta: ninguno destaca con claridad.';
  $('ph-sub').textContent = (conSitio ? (obs ? 'Con la foto, tus pruebas y la ubicación.' : 'Con la foto y la ubicación. Añade pruebas de visu para afinar.') : obs ? 'Con la foto y tus pruebas.' : 'Solo con la foto. Añade pruebas de visu para afinar.') + ' El porcentaje es el reparto entre los ' + FN.length + ' minerales que conoce la red, no una garantía.';
  $('ph-cand').innerHTML = top.map((x, n) => { const r = x.r, h = r[2] === r[3] ? f1(r[2]).replace(',0', '') : (r[2] + '–' + r[3]).replace(/\./g, ',');
    const plega = n > 0 && enMovil();                /* en el teléfono, solo el primero sale desplegado */
    return `<li>${plega ? '<details><summary>' : ''}<div class="ph-h"><b>${esc(r[0])}</b><span class="cf">${esc(subF(r[1]))}</span><span class="ph-p">${x.p < 0.01 ? '<1' : Math.round(x.p * 100)} %</span></div>
      <div class="ph-bar"><i style="width:${Math.max(1, x.p * 100).toFixed(1)}%"></i></div>${conSitio ? `<p class="sum">Sin la ubicación, ${pct(x.sin)}: ${PH_NIVEL[x.nivel](x)}.</p>` : ''}${plega ? '</summary>' : ''}
      <p>${esc(r[8])}.</p><p class="sum">Dureza ${h} · raya ${esc(r[4])} · densidad ${esc(r[5])} · brillo ${esc(r[6])}${r[7].includes('T') ? ' · <b>tóxico: lávate las manos</b>' : ''}</p>
      ${x.no.length ? `<p class="fit no">No cuadra: ${x.no.join(', ')}</p>` : ''}
      <p class="sum">Comparar fotos: ${LINKS(r).map(([t, u]) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`).join(' · ')}</p>${plega ? '</details>' : ''}</li>`; }).join('');
}
$('ph-in').addEventListener('change', e => { phAdd(e.target.files); e.target.value = ''; });
['dragover', 'dragleave', 'drop'].forEach(t => $('ph-drop').addEventListener(t, e => { e.preventDefault(); $('ph-drop').classList.toggle('over', t === 'dragover'); if (t === 'drop') phAdd(e.dataTransfer.files); }));
document.addEventListener('paste', e => { if ($('panel-foto').hidden) return; const f = Array.from((e.clipboardData || {}).files || []); if (f.length) { e.preventDefault(); e.stopImmediatePropagation(); phAdd(f); } }, true);
$('ph-eg').addEventListener('click', async () => {
  try { const r = await fetch(ph.modo === 'roca' ? 'foto/ejemplo-roca.jpg' : 'foto/ejemplo.jpg'); if (!r.ok) throw 0; const b = await r.blob(); phAdd([new File([b], 'ejemplo.jpg', { type: 'image/jpeg' })]); } catch (e) { phMsg('No se pudo cargar la foto de ejemplo.', 'bad'); }
});
$('ph-go').addEventListener('click', phRun);
['dur', 'raya', 'brillo', 'acido', 'iman'].forEach(i => $('ph-' + i).addEventListener('change', phShow));

/* Pestañas */
const tabs = Array.from(document.querySelectorAll('[role=tab]'));
function selectTab(id) {
  tabs.forEach(t => { const on = t.dataset.tab === id; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; });
  ['roca', 'quimica', 'foto', 'ubicacion'].forEach(p => { $('panel-' + p).hidden = p !== id; });
}
tabs.forEach((t, i) => {
  t.addEventListener('click', () => selectTab(t.dataset.tab));
  t.addEventListener('keydown', e => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
    selectTab(n.dataset.tab); n.focus();
  });
});

/* Arranque */
(function init() {
  const st = selfTest(), ct = catalogTest(false);
  $('foot').innerHTML =
    `<p>Autoverificación: <span class="${st.failures.length ? 'bad' : 'ok'}">${st.passed} de ${st.total}</span> composiciones teóricas bien clasificadas${st.failures.length ? ' (fallan: ' + esc(st.failures.join(', ')) + ')' : ''}.</p>` +
    `<p>Catálogo: ${ct.passed} de ${ct.total} minerales reconocidos a partir de su fórmula ideal, además de los que llevan regla propia.</p>` +
    `<p>Con análisis reales, las mezclas y las alteraciones pueden mover el resultado: en «Por qué» tienes la razón que decidió el grupo.</p>` +
    `<details class="more"><summary>Ver los ${CAT.length} minerales del catálogo</summary>${Object.keys(CATALOG).map(g => `<p><b>${g}:</b> ${CAT.filter(c => c.g === g).map(c => `${c.name} <span class="cf">${subF(c.f)}</span>`).join(', ')}.</p>`).join('')}</details>`;
  showExamples();
})();
