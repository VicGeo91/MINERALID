'use strict';
/* MineralID · apartado «Gráfico libre» de Química de roca. Usa libre.js (cálculos), exportar.js e interfaz.js (utilidades). */
const PANTALLA_LIBRE = (() => {
  const W = 340, H = 270, L = 46, R = 12, T = 10, B = 36;
  const st = { tipo: 'xy', x: { a: 'o:SiO2', b: '', log: false }, y: { a: 'o:MgO', b: '', log: false }, v: ['t:Zr', 't:Nb', 't:Y'], anhidra: false, sel: -1 };
  let filas = [], ejemplo = '', ops = { ox: [], tr: [] };
  const sim = k => (k === 'o:FeOT' ? 'FeO total' : k[0] === 'o' ? lab(k.slice(2)) : k.slice(2)), ud = k => (k[0] === 'o' ? '%' : 'ppm');
  const nomEje = e => (e.b ? (ud(e.a) === ud(e.b) ? `${sim(e.a)} / ${sim(e.b)}` : `${sim(e.a)} (${ud(e.a)}) / ${sim(e.b)} (${ud(e.b)})`) : `${sim(e.a)} (${ud(e.a)})`);
  const corto = e => (e.b ? `${sim(e.a)}/${sim(e.b)}` : sim(e.a)), cifra = v => String(+v.toPrecision(4)).replace('.', ','), marca = v => String(v).replace('.', ',');
  const POR = { sin: 'falta un dato', ld: 'hay un valor bajo el límite de detección', mas: 'hay un valor por encima del máximo que mide el laboratorio', total: 'solo hay hierro total, así que elige «FeO total»', seco: 'no se puede recalcular sin agua ni CO₂', cero: 'habría que dividir entre cero', log: 'el cero no cabe en una escala logarítmica' };
  function faltan(l) {
    const n = {}; l.forEach(q => { if (q.por) n[q.por] = (n[q.por] || 0) + 1; });
    return Object.entries(n).map(([k, c]) => `${plural(c)} sin dibujar: ${POR[k]}.`).join(' ');
  }
  const circulo = (i, x, y) => `<circle class="pt${i === st.sel ? ' sel' : ''}" data-i="${i}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${i === st.sel ? 5 : 3.5}"><title>${esc(filas[i].name)}</title></circle>`;
  const encima = l => l.slice().sort((a, b) => (a.i === st.sel) - (b.i === st.sel));       /* la destacada, la última */
  function figura(titulo, svg, alto, q, notas) {
    const sel = q.find(p => p.i === st.sel && !p.por), base = st.anhidra ? 'Óxidos recalculados a 100 % sin agua ni CO₂; las trazas, como vienen.' : 'Datos tal como vienen en la tabla.', n = q.filter(p => !p.por).length;
    return `<figure class="rc-dia"><figcaption><b>${esc(titulo)}</b></figcaption>${n ? `<svg viewBox="0 0 ${W} ${alto}" role="img" aria-label="${esc(titulo)}, con ${n} punto${n === 1 ? '' : 's'}">${svg}</svg>${EXPORTAR.boton(titulo, [sel ? `Punto rojo: ${filas[st.sel].name}.` : '', ejemplo ? `Datos de ejemplo. ${ejemplo}` : ''].filter(Boolean).join(' '))}` : '<p class="hint">Ninguna muestra se puede dibujar con esta elección.</p>'}
      ${[...notas, base, faltan(q)].filter(Boolean).map(t => `<p class="hint">${esc(t)}</p>`).join('')}</figure>`;
  }
  function dosEjes(ex, ey) {
    const q = filas.map((r, i) => Object.assign({ i }, LIBRE.xy(r, ex, ey, st.anhidra))), con = q.filter(p => !p.por), titulo = `${corto(ey)} – ${corto(ex)}`;
    if (!con.length) return figura(titulo, '', H, q, []);
    const mx = LIBRE.marcas(con.map(p => p.x), ex.log), my = LIBRE.marcas(con.map(p => p.y), ey.log), f = (v, log) => (log ? Math.log10(v) : v);
    const pos = (v, m, log, a, z) => a + (f(v, log) - f(m[0], log)) / (f(m[m.length - 1], log) - f(m[0], log)) * (z - a);
    const X = v => pos(v, mx, ex.log, L, W - R), Y = v => pos(v, my, ey.log, H - B, T);
    const svg = mx.slice(1, -1).map(v => `<path class="tr-rej" d="M${X(v).toFixed(1)} ${T}V${H - B}"/>`).join('') + my.slice(1, -1).map(v => `<path class="tr-rej" d="M${L} ${Y(v).toFixed(1)}H${W - R}"/>`).join('') +
      `<rect class="eje" x="${L}" y="${T}" width="${W - L - R}" height="${H - T - B}"/>` +
      mx.map(v => `<text x="${X(v).toFixed(1)}" y="${H - B + 13}" text-anchor="middle">${marca(v)}</text>`).join('') + my.map(v => `<text x="${L - 5}" y="${(Y(v) + 3).toFixed(1)}" text-anchor="end">${marca(v)}</text>`).join('') +
      `<text x="${(L + W - R) / 2}" y="${H - 5}" text-anchor="middle">${esc(nomEje(ex))}</text><text transform="translate(10 ${(T + H - B) / 2}) rotate(-90)" text-anchor="middle">${esc(nomEje(ey))}</text>` +
      encima(con).map(p => circulo(p.i, X(p.x), Y(p.y))).join('');
    const s = con.find(p => p.i === st.sel), l = [ex.log && 'horizontal', ey.log && 'vertical'].filter(Boolean);
    return figura(titulo, svg, H, q, [s ? `${filas[s.i].name}: ${corto(ex)} ${cifra(s.x)}; ${corto(ey)} ${cifra(s.y)}.` : '', l.length ? `Escala logarítmica en el eje ${l.join(' y en el ')}.` : '']);
  }
  function triangulo() {
    const titulo = st.v.map(sim).join(' – '), A = 300, l = 26, t = 24, b = 30, X = x => l + x / 100 * (W - 2 * l), Y = y => A - b - y / 86.6 * (A - t - b);
    if (new Set(st.v).size < 3) return '<p class="note">Elige tres datos distintos.</p>';
    if (new Set(st.v.map(ud)).size > 1) return '<p class="note">Los tres vértices deben tener la misma unidad: tres óxidos o tres trazas.</p>';
    const q = filas.map((r, i) => Object.assign({ i }, LIBRE.tri(r, st.v, st.anhidra))), con = q.filter(p => !p.por), P = (a, d) => `${X(d + a / 2).toFixed(1)} ${Y(a * 0.866).toFixed(1)}`;
    const rej = [20, 40, 60, 80].map(k => `<path class="tr-rej" d="M${P(k, 0)}L${P(k, 100 - k)}M${P(0, k)}L${P(100 - k, k)}M${P(0, 100 - k)}L${P(100 - k, 0)}"/>`).join('');
    const svg = rej + `<path class="eje" d="M${P(0, 0)}L${P(100, 0)}L${P(0, 100)}Z"/><text x="${X(50)}" y="${Y(86.6) - 8}" text-anchor="middle">${esc(sim(st.v[0]))}</text><text x="${X(0) - 20}" y="${Y(0) + 18}">${esc(sim(st.v[1]))}</text><text x="${X(100) + 14}" y="${Y(0) + 18}" text-anchor="end">${esc(sim(st.v[2]))}</text>` + encima(con).map(p => circulo(p.i, X(p.x), Y(p.y))).join('');
    const s = con.find(p => p.i === st.sel);
    return figura(titulo, svg, A, q, [s ? `${filas[s.i].name}: ${st.v.map((k, n) => `${sim(k)} ${cifra(s.p[n])} %`).join('; ')}.` : '', `Los tres datos, en ${ud(st.v[0])}, llevados a que sumen 100. Cada línea de la rejilla es un 20 %.`]);
  }
  function dibujar() {
    const caja = $('li-res');
    if (st.tipo === 'harker') {
      const ys = LIBRE.HARKER.map(k => 'o:' + k).filter(k => ops.ox.includes(k));
      caja.innerHTML = ops.ox.includes('o:SiO2') && ys.length ? ys.map(a => dosEjes({ a: 'o:SiO2' }, { a })).join('') : '<p class="note">Para los gráficos de Harker hace falta SiO₂ y algún otro óxido.</p>';
    } else caja.innerHTML = st.tipo === 'tri' ? triangulo() : dosEjes(st.x, st.y);
  }
  const grupo = (k, sel, l) => (l.length ? `<optgroup label="${k}">${l.map(q => `<option value="${q}"${q === sel ? ' selected' : ''}>${esc(sim(q))}</option>`).join('')}</optgroup>` : '');
  const lista = (id, nom, sel, vacio) => `<label for="${id}"><span>${nom}</span><select id="${id}">${vacio ? `<option value="">${vacio}</option>` : ''}${grupo('Óxidos (%)', sel, ops.ox)}${grupo('Trazas (ppm)', sel, ops.tr)}</select></label>`;
  const eje = (q, nom) => `<fieldset class="li-eje"><legend>${nom}</legend><div class="rc-gr-ops">${lista(`li-${q}-a`, 'Dato', st[q].a)}${lista(`li-${q}-b`, 'Dividido entre', st[q].b, 'Nada')}<label for="li-${q}-log"><span>Escala</span><select id="li-${q}-log"><option value="">Normal</option><option value="1"${st[q].log ? ' selected' : ''}>Logarítmica</option></select></label></div></fieldset>`;
  function controles() {
    document.querySelectorAll('#rc-libre [data-li]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.li === st.tipo)));
    $('li-ops').innerHTML = (st.tipo === 'xy' ? `<div class="rc-gr-dos">${eje('x', 'Eje horizontal')}${eje('y', 'Eje vertical')}</div>` : st.tipo === 'tri' ? `<div class="rc-gr-ops">${['Arriba', 'Izquierda', 'Derecha'].map((n, i) => lista(`li-v-${i}`, n, st.v[i])).join('')}</div>` : '') +
      `<div class="rc-gr-ops"><label for="li-base"><span>Óxidos</span><select id="li-base"><option value="">Tal como vienen</option><option value="1"${st.anhidra ? ' selected' : ''}>A 100 % sin agua ni CO₂</option></select></label><label for="li-sel"><span>Muestra destacada</span><select id="li-sel"><option value="-1">Ninguna</option>${filas.map((f, i) => `<option value="${i}"${i === st.sel ? ' selected' : ''}>${esc(f.name)}</option>`).join('')}</select></label></div>`;
  }
  $('rc-libre').addEventListener('click', e => {
    const b = e.target.closest('[data-li]'), g = e.target.closest('#li-res svg');
    /* El punto más cercano al dedo, a 24 píxeles como mucho */
    const p = g && [...g.querySelectorAll('circle')].map(c => { const r = c.getBoundingClientRect(); return { c, d: Math.hypot(r.x + r.width / 2 - e.clientX, r.y + r.height / 2 - e.clientY) }; }).filter(q => q.d <= 24).sort((u, v) => u.d - v.d).map(q => q.c)[0];
    if (b) { st.tipo = b.dataset.li; controles(); dibujar(); } else if (p) { st.sel = +p.dataset.i; $('li-sel').value = String(st.sel); dibujar(); }
  });
  $('rc-libre').addEventListener('change', e => {
    const [, q, k] = e.target.id.split('-'), v = e.target.value;
    if (q === 'base') st.anhidra = !!v; else if (q === 'sel') st.sel = +v; else if (q === 'v') st.v[+k] = v; else if (q === 'x' || q === 'y') st[q][k] = k === 'log' ? !!v : v; else return;
    dibujar();
  });
  /* La llama pantalla_roca.js cada vez que cambian las muestras o la elegida */
  let antes = null;
  function pintar(f, sel, ej) {
    if (f !== antes) st.sel = sel; else if (sel >= 0) st.sel = sel;
    antes = filas = f; ejemplo = ej; ops = LIBRE.opciones(f);
    const todo = ops.ox.concat(ops.tr); $('rc-libre').hidden = todo.length < 2; if (todo.length < 2) return;
    /* Si la tabla nueva no trae lo elegido, otra cosa que sí tenga */
    if (!todo.includes(st.x.a)) st.x.a = todo.find(k => k === 'o:SiO2') || todo[0];
    if (!todo.includes(st.y.a)) st.y.a = ['o:MgO', 'o:K2O'].find(k => todo.includes(k)) || todo.find(k => k !== st.x.a);
    for (const q of [st.x, st.y]) if (q.b && !todo.includes(q.b)) q.b = '';
    if (!st.v.every(k => todo.includes(k))) { const de = [['t:Zr', 't:Nb', 't:Y'], ['o:CaO', 'o:Na2O', 'o:K2O'], ops.ox, ops.tr].find(l => l.length > 2 && l.slice(0, 3).every(k => todo.includes(k))); st.v = (de || [todo[0], todo[1], todo[2] || todo[0]]).slice(0, 3); }
    controles(); dibujar();
  }
  return { pintar };
})();
