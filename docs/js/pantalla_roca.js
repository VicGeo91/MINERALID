'use strict';
/* MineralID · pantalla de Química de roca. Usa motor.js (leer tablas), interfaz.js (utilidades), roca.js (roca sana), alteracion.js (roca alterada) y pantalla_trazas.js (oro, tierras raras y trazas). */
const PANTALLA_ROCA = (() => {
  const st = { estado: '', ambiente: '', tipo: '', origen: '', textura: '', ver: {}, filas: [], notas: [], ejemplo: '', libro: null, sel: 0, propias: null, mal: false };
  const alt = () => st.estado === 'alterada';
  const mod = () => (alt() ? ALTERACION : ROCA);                   /* los dos módulos tienen la misma forma */
  const base = () => (alt() ? st.ambiente : st.tipo === 'metamorfica' ? st.origen : st.tipo);
  const listo = () => !!st.estado && !!mod().TIPOS[base()];

  /* Diagramas a la vista: los del ambiente, salvo que se elijan otros */
  const propios = () => mod().TIPOS[base()].diagramas;
  const clave = () => st.estado + '|' + base();
  const vistos = () => st.ver[clave()] || propios();
  const visibles = c => c.puntos.filter(q => vistos().includes(q.id));

  /* «?» que abre la guía en un diagrama (pantalla_guia.js) */
  const duda = id => `<button type="button" class="q" data-guia="${id}" aria-label="Explicación de ${esc(mod().DIAG[id].titulo)}">?</button>`;

  /* ---------- Preguntas ---------- */
  function pintarPreguntas() {
    document.querySelectorAll('#panel-roca [data-rc]').forEach(b => b.setAttribute('aria-pressed', String(st[b.dataset.rc] === b.dataset.v)));
    $('rc-tipo').hidden = st.estado !== 'sana';
    $('rc-alterada').hidden = !alt();
    $('rc-meta').hidden = st.estado !== 'sana' || st.tipo !== 'metamorfica';
    $('rc-nose').hidden = !(st.estado === 'sana' && st.tipo === 'metamorfica' && st.origen === 'nose');
    $('rc-datos').hidden = !listo();
    if (listo()) {
      const D = mod().DIAG, ids = propios(), pide = [...new Set(ids.flatMap(i => D[i].pide))], met = base() === 'sedex' ? ', cinc, plomo y talio (en ppm, con la unidad en la cabecera)' : '';
      $('rc-usa').innerHTML = `<b>Diagramas:</b> ${ids.map(i => esc(D[i].titulo)).join(' · ')}.<br><b>Necesitan:</b> ${pide.map(k => (k === 'Fe' ? 'hierro (FeO, Fe₂O₃ o total)' : lab(k))).join(', ')}${base() === 'protolito' ? 'niobio, itrio y circonio en ppm, y titanio (TiO₂ o Ti en ppm); para el segundo, cobalto y torio en ppm' : met}. ${base() === 'protolito' ? 'Escribe la unidad en la cabecera: «Nb ppm». Aquí no hacen falta los demás óxidos.' : alt() ? `${base() === 'nose' ? 'Calculo lo que permitan tus datos. ' : ''}${base() === 'meteorizacion' ? 'Añade también el P₂O₅ y el CO₂, si los tienes, para corregir el calcio' : pide.includes('SiO2') ? 'Añade todos los óxidos que tengas' : 'Añade también el SiO₂'}${base() === 'alta' || base() === 'nose' ? ', y el azufre como SO₃ si lo tienes (S × 2,5)' : ''}. Si puedes, incluye una muestra sana de la misma roca para comparar.` : base() === 'detritica' ? '' : base() === 'carbonatada' ? 'Añade también la sílice, los demás óxidos que tengas y el CO₂ o la pérdida por calcinación (LOI): sirven para comprobar que el calcio y el magnesio están en los carbonatos.' : 'Añade todos los óxidos que tengas, y el agua y el CO₂ o la pérdida por calcinación (LOI): sirven para comprobar que está sana.'}`;
      $('rc-paste-go').textContent = alt() ? 'Analizar la tabla' : 'Clasificar la tabla';
      $('rc-man-go').textContent = alt() ? 'Analizar' : 'Clasificar';
      document.querySelector('[for="rc-in-SO3"]').hidden = !alt();
      if (['sedex', 'protolito'].includes(base())) $('rc-mas').open = true;
    }
  }
  $('panel-roca').addEventListener('click', e => {
    const b = e.target.closest('[data-rc]'); if (!b) return;
    st[b.dataset.rc] = b.dataset.v; $('rc-falta').hidden = true;
    pintarPreguntas(); pintar();
    const ultima = alt() ? 'ambiente' : st.tipo === 'metamorfica' ? 'textura' : 'tipo';
    if (listo() && !st.filas.length && b.dataset.rc === ultima) $('rc-datos').scrollIntoView({ block: 'start' });   /* en el móvil los datos quedan debajo de los botones */
  });

  /* Botón del teléfono: lleva a los datos o a la pregunta que falta. Se esconde mientras los datos están a la vista. */
  $('rc-add').addEventListener('click', () => {
    if (listo()) { $('rc-datos').scrollIntoView({ block: 'start' }); return; }
    const nose = !$('rc-nose').hidden;
    const pide = !st.estado ? 'Primero elige si la roca está sana o alterada.' : alt() ? 'Primero elige el ambiente.' : st.tipo === 'metamorfica' ? 'Primero elige de qué roca viene.' : 'Primero elige el tipo de roca.';
    $('rc-falta').textContent = nose ? 'Con esta elección todavía no hay diagrama. Elige otra para añadir análisis.' : pide;
    $('rc-falta').hidden = false;
    $('rc-falta').scrollIntoView({ block: 'center' });
  });
  new IntersectionObserver(v => { $('rc-add').hidden = v[v.length - 1].isIntersecting; }, { rootMargin: '0px 0px -140px 0px' }).observe($('rc-datos'));

  /* ---------- Diagramas ---------- */
  const W = 340, H = 270, L = 40, B = 36, T = 8, R = 10;
  function centro(p) {
    let a = 0, x = 0, y = 0;
    p.forEach(([x1, y1], i) => { const [x2, y2] = p[(i + 1) % p.length], c = x1 * y2 - x2 * y1; a += c; x += (x1 + x2) * c; y += (y1 + y2) * c; });
    return a ? [x / (3 * a), y / (3 * a)] : p[0];
  }
  const recorta = (v, [a, b]) => Math.min(b, Math.max(a, v));
  const ejemploPie = () => (st.ejemplo ? `Datos de ejemplo. ${st.ejemplo}` : '');       /* que nadie tome un ejemplo por datos propios */
  function dibujo(id, res) {
    const d = mod().DIAG[id], tri = !!d.ternario, ex = tri ? [0, 100] : d.x, ey = tri ? [0, 86.6] : d.y, h = tri ? 300 : H, t = tri ? 24 : T, l = tri ? 26 : L, r = tri ? 26 : R, b = tri ? 30 : B;
    const X = x => l + (d.inverso ? ex[1] - x : x - ex[0]) / (ex[1] - ex[0]) * (W - l - r), Y = y => h - b - (y - ey[0]) / (ey[1] - ey[0]) * (h - t - b);
    const con = new Set(res.map(q => q.p.campo).filter(Boolean).map(c => c.cod));
    const pol = c => c.poly.map(([x, y]) => [recorta(x, ex), recorta(y, ey)]);
    let s = d.campos.map(c => `<polygon class="${con.has(c.cod) ? 'on' : ''}" points="${pol(c).map(([x, y]) => X(x).toFixed(1) + ',' + Y(y).toFixed(1)).join(' ')}"/>`).join('');
    if (tri) {
      s += `<path class="eje" d="M${X(0)} ${Y(0)}L${X(50)} ${Y(86.6)}L${X(100)} ${Y(0)}Z"/><text x="${X(0) - 20}" y="${Y(0) + 18}">${d.ternario[0]}</text><text x="${X(50)}" y="${Y(86.6) - 8}" text-anchor="middle">${d.ternario[1]}</text><text x="${X(100) + 14}" y="${Y(0) + 18}" text-anchor="end">${d.ternario[2]}</text>`;
    } else {
      const pasos = ([a, z, p]) => Array.from({ length: Math.floor((z - a) / p + 1e-6) + 1 }, (_, i) => a + i * p), f = v => String(Math.round(v * 100) / 100).replace('.', ',').replace('-', '−');
      const dec = (e, v) => ((d.log10 || '').includes(e) ? String(+(10 ** v).toPrecision(1)).replace('.', ',') : f(v));
      s += `<rect class="eje" x="${l}" y="${t}" width="${W - l - r}" height="${h - t - b}"/>` + pasos(d.x).map(v => `<text x="${X(v)}" y="${h - b + 13}" text-anchor="middle">${dec('x', v)}</text>`).join('') + pasos(d.y).map(v => `<text x="${l - 5}" y="${Y(v) + 3}" text-anchor="end">${dec('y', v)}</text>`).join('') +
        `<text x="${(l + W - r) / 2}" y="${h - 5}" text-anchor="middle">${esc(d.x[3])}</text><text transform="translate(10 ${(t + h - b) / 2}) rotate(-90)" text-anchor="middle">${esc(d.y[3])}</text>`;
    }
    s += d.campos.map(c => { const [x, y] = c.et || centro(pol(c)); return `<text class="cod" x="${X(x).toFixed(1)}" y="${(Y(y) + 3).toFixed(1)}" text-anchor="middle">${c.cod}</text>`; }).join('');
    /* Minerales: rombo y nombre, hacia dentro del dibujo (en los lados de un triángulo, hacia fuera) */
    s += (d.lineas || []).map(q => `<path class="guia" d="M${X(q.de[0]).toFixed(1)} ${Y(q.de[1]).toFixed(1)}L${X(q.a[0]).toFixed(1)} ${Y(q.a[1]).toFixed(1)}"/>`).join('');
    s += (d.rotulos || []).map(q => `<text class="min" x="${X(q.x).toFixed(1)}" y="${Y(q.y).toFixed(1)}" text-anchor="middle">${esc(q.t)}</text>`).join('');
    s += (d.nodos || []).map(n => { const x = X(n.x), y = Y(n.y), der = tri && n.y > 35 && n.y < 80 ? n.x < 50 : x > W * 0.6, sube = !n.abajo && n.y < ey[0] + (ey[1] - ey[0]) * 0.9; return `<path class="nodo" d="M${x.toFixed(1)} ${(y - 4).toFixed(1)}l4 4l-4 4l-4 -4Z"/><text class="min" x="${(x + (der ? -7 : 7) + (n.dx || 0)).toFixed(1)}" y="${(y + (sube ? -5 : 12)).toFixed(1)}"${der ? ' text-anchor="end"' : ''}>${esc(n.t)}</text>`; }).join('');
    let fuera = 0;
    const pts = res.slice().sort((a, z) => (a.i === st.sel) - (z.i === st.sel)).map(q => {
      const { x, y } = q.p; if (x < ex[0] || x > ex[1] || y < ey[0] || y > ey[1]) { fuera++; return ''; }
      const u = q.i === st.sel;
      return `<circle class="pt${u ? ' sel' : ''}" cx="${X(x).toFixed(1)}" cy="${Y(y).toFixed(1)}" r="${u ? 5 : 3.5}"><title>${esc(q.n)}</title></circle>`;
    }).join('');
    const leyenda = d.campos.map(c => `<span${con.has(c.cod) ? ' class="on"' : ''}><b>${c.cod}</b> ${esc(c.nombre)}</span>`).join('');
    return `<figure class="rc-dia"><figcaption><b>${esc(d.titulo)}</b>${duda(id)}</figcaption>
      <svg viewBox="0 0 ${W} ${h}" role="img" aria-label="Diagrama ${esc(d.titulo)} con ${res.length} punto${res.length === 1 ? '' : 's'}">${s}${pts}</svg>${EXPORTAR.boton(d.titulo, [res.length > 1 && res.some(q => q.i === st.sel) ? `Punto rojo: ${st.filas[st.sel].name}.` : '', ejemploPie()].filter(Boolean).join(' '))}
      ${leyenda ? `<p class="rc-ley">${leyenda}</p>` : ''}
      ${d.unidad || d.nota ? `<p class="hint">${esc([d.unidad, d.nota].filter(Boolean).join(' '))}</p>` : ''}
      ${res.length ? '' : '<p class="hint">Ninguna muestra tiene los datos que necesita este diagrama.</p>'}
      ${fuera ? `<p class="hint">${plural(fuera)} fuera del dibujo.</p>` : ''}
      ${d.hierro ? `<p class="hint">Usa todo el hierro como ${d.hierro}. La conversión es solo para situar el punto: tus datos no cambian.</p>` : ''}
      ${d.nodos ? '<p class="hint">Los rombos marcan dónde cae cada mineral puro.</p>' : ''}
      ${d.limites ? `<p class="hint">${esc(d.limites)}.</p>` : ''}
      <p class="hint">Fuente: ${esc(d.fuente)}.</p></figure>`;
  }

  /* ---------- Resultados ---------- */
  let res = [];
  const solo = r => base() !== 'protolito' && !r.fallo && !r.bad.length && !Object.keys(r.ox).some(k => OXIDES.includes(k));      /* muestra sin óxidos: solo trazas */
  const minus = t => t[0].toLowerCase() + t.slice(1);
  const tablaNorma = t => `<div class="rc-gr-tab rc-norma"><table><thead><tr><th scope="col">Mineral normativo</th><th scope="col">% en peso</th></tr></thead><tbody>${t.map(([n, k, v]) => `<tr><th scope="row">${esc(n)} <small>(${k})</small></th><td>${v.toFixed(1).replace('.', ',')}</td></tr>`).join('')}</tbody></table></div>`;
  function linea(q) {
    const d = mod().DIAG[q.id];
    return `<li><span>${esc(d.titulo)}${d.campos ? '' : duda(q.id)}</span><b>${q.campo ? esc(q.campo.nombre) : q.valor ? '' : '—'}${q.valor ? `${q.campo ? ' · ' : ''}${esc(q.valor)}` : ''}</b>${q.cerca.length ? `<small>Muy cerca de: ${esc(q.cerca.map(c => minus(c.nombre)).join(', '))}.</small>` : ''}${q.texto ? `<small>${esc(q.texto)}</small>` : ''}${d.campos ? '' : `<small>${d.limites ? esc(d.limites) + '. ' : ''}Fuente: ${esc(d.fuente)}.</small>`}${q.tabla ? tablaNorma(q.tabla) : ''}</li>`;
  }
  function tarjeta(c, i) {
    const f = st.filas[i];
    return `<button type="button" class="rc-fila" data-i="${i}" aria-expanded="${i === st.sel}"><span><b class="${c.nombre === ROCA.SIN || /^Sin /.test(c.nombre) ? 'off' : ''}">${esc(c.nombre)}</b><span>${esc(f.name)}</span></span><span class="grp-ico" aria-hidden="true"></span></button>` +
      (i !== st.sel ? '' : `<div class="rc-det">${c.razon ? `<p>${esc(c.razon)}</p>` : ''}${c.cerca.length ? `<p>Está muy cerca del límite con ${esc(c.cerca.map(minus).join(' y '))}: podría ser cualquiera de ellas.</p>` : ''}
        ${visibles(c).length ? `<ul class="rc-lin">${visibles(c).map(linea).join('')}</ul>` : ''}
        ${c.avisos.length ? `<div class="note"><ul>${c.avisos.map(a => `<li>${esc(a)}</li>`).join('')}</ul></div>` : ''}${st.ejemplo ? '' : `<div><button type="button" class="btn" data-quitar="${i}">Quitar esta muestra</button></div>`}</div>`);
  }
  /* Botones para elegir diagramas. En roca alterada se puede añadir cualquiera; en roca sana, los de su tipo */
  function pintarElegir() {
    const D = mod().DIAG, ids = propios(), otros = alt() ? Object.keys(D).filter(i => !ids.includes(i)) : [], v = vistos();
    const boton = i => `<button type="button" class="btn rc-ver" data-dia="${i}" aria-pressed="${v.includes(i)}">${esc(D[i].titulo)}</button>`;
    $('rc-elegir').innerHTML = `<legend>Diagramas que quieres ver</legend><div class="rc-vers">${ids.map(boton).join('')}</div>${otros.length ? `<details${otros.some(i => v.includes(i)) ? ' open' : ''}><summary>Añadir otros diagramas</summary><div class="rc-vers">${otros.map(boton).join('')}</div></details>` : ''}<p class="hint">Elegir diagramas no cambia la propuesta de cada muestra.</p>`;
  }
  const conTemp = () => !alt() && ['volcanica', 'plutonica'].includes(base()) && !st.filas.every(solo);           /* solo roca ígnea sana */
  function pintar() {
    const ver = listo() && st.filas.length > 0;
    $('rc-res').hidden = !ver;
    $('rc-notas').innerHTML = listo() ? st.notas.map(t => `<p class="note${ver && !st.mal ? '' : ' bad'}">${esc(t)}</p>`).join('') : '';
    if (!ver) return;
    const todas = st.filas.every(solo);
    res = st.filas.map(r => solo(r) ? { nombre: 'Solo trazas', razon: 'Esta muestra no tiene óxidos: sus resultados están en «Oro, tierras raras y trazas».', cerca: [], avisos: [], puntos: [] } : mod().clasificar(r, Object.assign({}, st, { extra: vistos() })));
    ['rc-lista', 'rc-elegir', 'rc-dias'].forEach(k => { $(k).hidden = todas; });
    $('rc-h').textContent = todas ? 'Oro, tierras raras y trazas' : base() === 'protolito' ? 'Qué roca era cada muestra' : alt() ? 'Alteración de cada muestra' : 'Roca de cada muestra';
    st.sel = Math.min(st.sel, res.length - 1);
    $('rc-sum').textContent = `${plural(res.length)}${st.ejemplo ? '. Ejemplos con análisis publicados' : ''}. ${todas ? 'Sin óxidos no puedo proponer la roca ni la alteración.' : 'Es una propuesta: contrástala con la muestra.'}`;
    $('rc-vaciar').hidden = $('rc-guardar').hidden = !!st.ejemplo; $('rc-volver').hidden = !st.ejemplo; $('rc-volver').textContent = st.propias ? 'Volver a mis datos' : 'Quitar el ejemplo';
    $('rc-ej-fuente').hidden = !st.ejemplo; $('rc-ej-fuente').textContent = st.ejemplo;
    $('rc-lista').innerHTML = res.map(tarjeta).join('');
    pintarElegir();
    $('rc-dias').innerHTML = vistos().filter(id => mod().DIAG[id].campos).map(id => dibujo(id, res.map((c, i) => ({ i, n: st.filas[i].name, p: c.puntos.find(q => q.id === id) || {} })).filter(q => isFinite(q.p.x) && isFinite(q.p.y)))).join('');
    PANTALLA_LIBRE.pintar(st.filas, st.sel, st.ejemplo);
    PANTALLA_TEMPERATURA.pintar(st.filas, st.sel, conTemp(), base());
    pintarGrant();
    PANTALLA_TRAZAS.pintar(st.filas, st.sel, alt(), st.ejemplo);
  }
  /* ---------- Isocona de Grant: una muestra alterada frente a una fresca ---------- */
  const gr = { o: 0, a: 1, k: 'Al2O3' }, nomG = k => (k === 'FeOT' ? 'FeO total' : lab(k));
  function pintarGrant() {
    const n = st.filas.length, ver = alt() && n > 1 && !st.filas.every(solo);
    $('rc-grant').hidden = !ver; if (!ver) return;
    if (gr.o >= n) gr.o = 0;
    if (gr.a >= n || gr.a === gr.o) gr.a = gr.o ? 0 : 1;
    const mala = i => st.filas[i].fallo || st.filas[i].bad.length;
    const r = mala(gr.o) || mala(gr.a) ? { posibles: [] } : (q => (q.filas || !q.posibles.length ? q : ALTERACION.grant(st.filas[gr.o], st.filas[gr.a], gr.k = q.posibles.includes('Al2O3') ? 'Al2O3' : q.posibles[0])))(ALTERACION.grant(st.filas[gr.o], st.filas[gr.a], gr.k));
    const op = s => st.filas.map((f, i) => `<option value="${i}"${i === s ? ' selected' : ''}>${esc(f.name)}</option>`).join('');
    $('rc-gr-o').innerHTML = op(gr.o); $('rc-gr-a').innerHTML = op(gr.a);
    $('rc-gr-k').innerHTML = r.posibles.map(k => `<option value="${k}"${k === gr.k ? ' selected' : ''}>${nomG(k)}</option>`).join('');
    if (!r.filas) { $('rc-gr-res').innerHTML = '<p class="hint">Estas dos muestras no tienen óxidos en común que sirvan para comparar.</p>'; return; }
    const sg = (v, d) => (v > 0 && +v.toFixed(d) ? '+' : '') + (+v.toFixed(d) || 0).toFixed(d).replace('.', ',').replace('-', '−');
    const dec2 = v => String(num2(v)).replace('.', ',');
    const otros = ['Al2O3', 'TiO2'].filter(k => k !== gr.k && r.posibles.includes(k)).map(k => `con ${nomG(k)} saldría ${sg(ALTERACION.grant(st.filas[gr.o], st.filas[gr.a], k).masa, 0)} %`);
    /* Ejes logarítmicos de 0,01 a 100: la isocona es una recta paralela a la diagonal */
    const X = v => L + (Math.log10(v) + 2) / 4 * (W - L - R), Y = v => H - B - (Math.log10(v) + 2) / 4 * (H - T - B), dec = [0.01, 0.1, 1, 10, 100], tx = v => String(v).replace('.', ',');
    const x0 = Math.max(0.01, 0.01 / r.pend), x1 = Math.min(100, 100 / r.pend), pts = r.filas.filter(f => f.co >= 0.01 && f.ca >= 0.01 && f.co <= 100 && f.ca <= 100);
    /* Cada nombre va al primer hueco libre alrededor de su punto */
    const ocupado = pts.map(f => [X(f.co) - 4, Y(f.ca) - 4, 8, 8]);
    const sitio = (x, y, an) => {
      const c = [6, 12, 20].flatMap(r => [[x + r, y], [x - r - an, y], [x + r, y + r], [x - r - an, y - r], [x + r, y - r], [x - r - an, y + r], [x - an / 2, y - r - 3], [x - an / 2, y + r + 3]]);
      const libre = ([a, b]) => a > L + 1 && a + an < W - R - 1 && b > T + 5 && b < H - B - 5 && !ocupado.some(([p, q, w, h]) => a < p + w && p < a + an && b - 5 < q + h && q < b + 5);
      const s = c.find(libre) || c[0]; ocupado.push([s[0], s[1] - 5, an, 10]); return s;
    };
    const svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Isocona de Grant con ${pts.length} óxidos"><rect class="eje" x="${L}" y="${T}" width="${W - L - R}" height="${H - T - B}"/>` +
      dec.map(v => `<text x="${X(v)}" y="${H - B + 13}" text-anchor="middle">${tx(v)}</text><text x="${L - 5}" y="${Y(v) + 3}" text-anchor="end">${tx(v)}</text>`).join('') +
      `<text x="${(L + W - R) / 2}" y="${H - 5}" text-anchor="middle">Muestra fresca (%)</text><text transform="translate(10 ${(T + H - B) / 2}) rotate(-90)" text-anchor="middle">Muestra alterada (%)</text>` +
      `<path class="guia" d="M${X(x0).toFixed(1)} ${Y(x0 * r.pend).toFixed(1)}L${X(x1).toFixed(1)} ${Y(x1 * r.pend).toFixed(1)}"/>` +
      pts.map(f => `<circle class="pt${f.k === gr.k ? ' sel' : ''}" cx="${X(f.co).toFixed(1)}" cy="${Y(f.ca).toFixed(1)}" r="3.5"/>`).join('') +
      pts.map(f => { const c = sitio(X(f.co), Y(f.ca), nomG(f.k).length * 5); return `<text class="min" x="${c[0].toFixed(1)}" y="${(c[1] + 3).toFixed(1)}">${nomG(f.k)}</text>`; }).join('') + '</svg>';
    $('rc-gr-res').innerHTML = `${st.ejemplo ? '<p class="hint">Estás con los ejemplos, que no siempre son de la misma roca: sirven para ver cómo funciona, no para sacar conclusiones.</p>' : ''}<p><b>Cambio de masa: ${sg(r.masa, 0)} %</b> si el ${nomG(gr.k)} no se ha movido${otros.length ? ` (${otros.join('; ')})` : ''}.</p>
      <div class="rc-gr-dos"><div class="rc-dia">${svg}${EXPORTAR.boton('Isocona de Grant', `${st.filas[gr.o].name} (fresca) y ${st.filas[gr.a].name} (alterada). Cambio de masa: ${sg(r.masa, 0)} % si el ${nomG(gr.k)}, en rojo, no se ha movido. Fuente: Grant (1986, 2005). ${ejemploPie()}`)}<p class="hint">Ejes logarítmicos. Por encima de la línea, lo que ha entrado; por debajo, lo que ha salido.</p></div>
      <div class="rc-gr-tab"><table><thead><tr><th scope="col">Óxido</th><th scope="col">Fresca</th><th scope="col">Alterada</th><th scope="col">Ganancia o pérdida (g por 100 g)</th><th scope="col">Cambio</th></tr></thead><tbody>${r.filas.map(f => `<tr><th scope="row">${nomG(f.k)}</th><td>${dec2(f.co)}</td><td>${dec2(f.ca)}</td><td>${sg(f.d, 2)}</td><td>${f.rel == null ? '—' : sg(f.rel, 0) + ' %'}</td></tr>`).join('')}</tbody></table></div></div>
      <p class="hint">Solo vale si las dos muestras eran la misma roca antes de alterarse. Si el aluminio y el titanio dan cambios de masa muy distintos, uno de los dos se ha movido o las rocas no eran iguales. Fuente: Grant (1986, 2005).</p>`;
  }
  $('rc-grant').addEventListener('change', e => {
    const k = { 'rc-gr-o': 'o', 'rc-gr-a': 'a', 'rc-gr-k': 'k' }[e.target.id]; if (!k) return;
    const antes = gr[k]; gr[k] = k === 'k' ? e.target.value : +e.target.value;
    if (gr.o === gr.a) gr[k === 'o' ? 'a' : 'o'] = antes;          /* si se elige la misma, se intercambian */
    pintarGrant();
  });

  $('rc-lista').addEventListener('click', e => {
    const q = e.target.closest('[data-quitar]');
    if (q) {
      if (!window.confirm(`¿Quitar «${st.filas[+q.dataset.quitar].name}»?`)) return;
      st.filas = st.filas.filter((f, k) => k !== +q.dataset.quitar); st.sel = -1; st.notas = []; pintar(); return;
    }
    const b = e.target.closest('.rc-fila'); if (!b) return;
    const i = +b.dataset.i; st.sel = i === st.sel ? -1 : i; pintar();
    $('rc-lista').querySelector(`[data-i="${i}"]`).focus({ preventScroll: true });
  });

  $('rc-elegir').addEventListener('click', e => {
    const b = e.target.closest('[data-dia]'); if (!b) return;
    const i = b.dataset.dia, v = vistos();
    st.ver[clave()] = v.includes(i) ? v.filter(q => q !== i) : Object.keys(mod().DIAG).filter(q => v.includes(q) || q === i).sort((a, z) => propios().includes(z) - propios().includes(a));
    pintar();
    $('rc-elegir').querySelector(`[data-dia="${i}"]`).focus({ preventScroll: true });
  });

  /* ---------- Entrada de datos ---------- */
  /* Quita los avisos de lectura que solo valen para minerales, y la pérdida por calcinación, que aquí sí se usa */
  const LOI = /^(l\.?\s?o\.?\s?i|p\.?\s?p\.?\s?c|p[eé]rdida (por|al) )/i;
  function avisosLectura(notas, hayPpc, metales) {
    const con = metales.filter(q => q.f).map(q => q.h), elem = notas.some(n => /^La tabla trae elementos/.test(n)), sin = metales.filter(q => !q.f && !(elem && headerToElement(q.h))).map(q => q.h);
    const lista = notas.filter(n => !/^El hierro viene como total/.test(n)).map(n => {
      const m = n.match(/^(Columnas ignoradas|No uso estas columnas porque no están en % en peso): (.*?)\.( Para .*)?$/); if (!m) return n;
      const q = m[2].split(', ').filter(h => !(hayPpc && LOI.test(h.trim())) && !con.includes(h.trim()) && !sin.includes(h.trim()));
      return q.length ? `${m[1]}: ${q.join(', ')}.${m[3] || ''}` : '';
    }).filter(Boolean);
    if (con.length) lista.push(`He leído ${con.length} columna${con.length === 1 ? '' : 's'} de trazas: ${[...new Set(metales.filter(q => q.f).map(q => q.k))].join(', ')}. Están abajo, en «Oro, tierras raras y trazas».`);
    if (sin.length) lista.push(`No uso ${sin.join(', ')} porque la cabecera no dice la unidad. Escribe «ppm» o «%» detrás del nombre y vuelve a cargar la tabla.`);
    return lista;
  }
  const propias = () => (st.ejemplo ? st.propias || [] : st.filas);
  function cargar(matriz, ejemplo, abrir) {
    let t = parseTable(matriz, '');
    /* Sin óxidos puede ser una tabla solo de trazas, como las de laboratorio */
    if (!t.rows.some(r => r.fallo || Object.keys(r.ox).some(k => OXIDES.includes(k)))) {
      const q = leerTrazas(matriz);
      if (q.rows.some(r => Object.keys(r.metales).length)) t = Object.assign(q, { notes: q.girada ? ['Los elementos venían en filas: he girado la tabla para leer una muestra por fila.'] : [] });
      else if (q.metales.length && !t.rows.length) { st.notas = avisosLectura([], false, q.metales); st.mal = true; pintar(); $('rc-notas').scrollIntoView({ block: 'start' }); return; }
    }
    st.notas = avisosLectura(t.notes, t.rows.some(r => r.ppc != null), t.metales || []);
    st.mal = !t.rows.length;
    if (t.rows.length) {
      /* Un ejemplo no toca los datos propios, y una tabla nueva se suma a ellos */
      const mias = propias(), n0 = ejemplo ? t.rows : ALMACEN.nuevas(t.rows, mias), rep = t.rows.length - n0.length;
      st.propias = ejemplo && mias.length ? mias : null; st.filas = ejemplo ? n0 : n0.concat(mias); st.sel = 0; st.ejemplo = ejemplo || '';
      if (rep) st.notas.unshift(rep === 1 ? '1 muestra ya estaba cargada y no la he repetido.' : `${rep} muestras ya estaban cargadas y no las he repetido.`);
      PANTALLA_TRAZAS.nueva(st.filas.every(solo) || !!abrir, !!abrir && alt());
      if (abrir) st.sel = alt() ? 2 : 0;
      const n = t.rows.filter(r => r.ld.length).length;
      if (n) st.notas.push(`${plural(n)} con valores bajo el límite de detección: ${alt() ? 'cuentan como 0.' : 'cuentan como 0 en las sumas y no se usan en los cocientes.'}`);
    }
    pintar();
    $(abrir ? 'rc-trazas' : t.rows.length ? 'rc-res' : 'rc-notas').scrollIntoView({ block: 'start' });
  }
  const error = t => { st.notas = [t]; st.mal = true; pintar(); $('rc-notas').scrollIntoView({ block: 'center' }); };
  const hoja = n => cargar(XLSX.utils.sheet_to_json(st.libro.Sheets[n], { header: 1, raw: true, defval: '' }));
  async function archivo(f) {
    $('rc-hojas').hidden = true;
    if (/^image\/|pdf$/.test(f.type) || /\.pdf$/i.test(f.name)) { error('No puedo leer tablas de un PDF ni de una imagen. Usa un CSV o Excel, o pega la tabla.'); return; }
    try {
      const buf = await f.arrayBuffer();
      if (/\.xls[xm]?$/i.test(f.name)) {
        st.libro = XLSX.read(buf, { type: 'array' });
        $('rc-hoja').innerHTML = st.libro.SheetNames.map(n => `<option>${esc(n)}</option>`).join('');
        $('rc-hojas').hidden = st.libro.SheetNames.length < 2;
        hoja(st.libro.SheetNames[0]);
      } else {
        let t; try { t = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch (e) { t = new TextDecoder('windows-1252').decode(buf); }
        cargar(parseDelimited(t));
      }
    } catch (e) { error('No he podido leer el archivo. Guárdalo como CSV o Excel y prueba de nuevo.'); }
  }
  const pegar = t => { $('rc-hojas').hidden = true; if (/\S/.test(t)) cargar(parseDelimited(t)); else error('Pega primero la tabla con su cabecera.'); };
  $('rc-file').addEventListener('change', e => { const f = e.target.files[0]; if (f) archivo(f); e.target.value = ''; });
  $('rc-hoja').addEventListener('change', e => hoja(e.target.value));
  ['dragover', 'dragleave', 'drop'].forEach(t => $('rc-drop').addEventListener(t, e => { e.preventDefault(); $('rc-drop').classList.toggle('over', t === 'dragover'); if (t === 'drop' && e.dataTransfer.files[0]) archivo(e.dataTransfer.files[0]); }));
  $('rc-paste-go').addEventListener('click', () => pegar($('rc-paste').value));
  $('rc-paste').addEventListener('paste', () => setTimeout(() => { const t = $('rc-paste').value; if (/[\t;,].*\n/.test(t)) pegar(t); }, 0));

  const CAJAS = ['SiO2', 'TiO2', 'Al2O3', 'Fe2O3', 'FeO', 'FeOT', 'MnO', 'MgO', 'CaO', 'Na2O', 'K2O', 'P2O5', 'H2O', 'CO2', 'SO3', 'LOI'], PPB = ['Au', 'Pt', 'Pd'], METAL = [...new Set(['Au', 'Ag'].concat(TRAZAS.REE, TRAZAS.ORO, TRAZAS.ARANA))].filter(k => !['K', 'P', 'Ti'].includes(k)), udM = k => (PPB.includes(k) ? 'ppb' : 'ppm');
  $('rc-grid').innerHTML = CAJAS.map(k => `<label for="rc-in-${k}"><span>${k === 'FeOT' ? 'FeO total' : lab(k)}</span><input class="num" id="rc-in-${k}" inputmode="decimal" autocomplete="off"></label>`).join('');
  $('rc-grid-tr').innerHTML = METAL.map(k => `<label for="rc-in-${k}"><span>${k} (${udM(k)})</span><input class="num" id="rc-in-${k}" autocomplete="off"></label>`).join('');
  $('rc-man-go').addEventListener('click', () => {
    const k = CAJAS.filter(q => (q !== 'SO3' || alt()) && $('rc-in-' + q).value.trim()), m = METAL.filter(q => $('rc-in-' + q).value.trim());
    if (!k.length && !m.length) { error('Escribe al menos un óxido o una traza.'); return; }
    const n = $('rc-man-name').value.trim() || `Muestra ${propias().length + 1}`;
    cargar([['Muestra'].concat(k, m.map(q => q + ' ' + udM(q))), [n].concat(k.concat(m).map(q => $('rc-in-' + q).value))], '');
    $('rc-man-name').value = '';
  });
  $('rc-ejemplo').addEventListener('click', () => cargar(mod().tablaEjemplo(base()), mod().EJEMPLOS[base()].fuente));
  $('rc-ej-tr').addEventListener('click', () => cargar(TRAZAS.tablaEjemplo(st.estado), TRAZAS.EJEMPLOS[st.estado].fuente, true));
  /* Lo propio, para guardarlo en el dispositivo, y su vuelta a la pantalla */
  const PREG = ['estado', 'ambiente', 'tipo', 'origen', 'textura'];
  const datos = () => Object.assign(Object.fromEntries(PREG.map(k => [k, st[k]])), { ver: st.ver, filas: propias() });
  function pon(d) {
    PREG.forEach(k => { st[k] = typeof d[k] === 'string' ? d[k] : ''; });
    Object.assign(st, { ver: d.ver || {}, filas: (d.filas || []).filter(f => f && f.ox && f.ld && f.bad), propias: null, ejemplo: '', notas: [], mal: false, sel: 0 });
    for (const k in st.ver) { const [e, b] = k.split('|'), D = (e === 'alterada' ? ALTERACION : ROCA); if (!D.TIPOS[b] || !Array.isArray(st.ver[k]) || st.ver[k].some(i => !D.DIAG[i])) delete st.ver[k]; }
    PANTALLA_TRAZAS.nueva(false); pintarPreguntas(); pintar();
  }
  $('rc-volver').addEventListener('click', () => pon(datos()));
  $('rc-vaciar').addEventListener('click', () => {
    const n = st.filas.length;
    if (!window.confirm(`¿Borrar ${n === 1 ? 'la muestra' : `las ${n} muestras`} de Química de roca? Los análisis guardados con nombre y tus archivos no se tocan.`)) return;
    $('rc-paste').value = ''; $('rc-hojas').hidden = true; pon(Object.assign(datos(), { filas: [] })); $('rc-datos').scrollIntoView({ block: 'start' });
  });
  $('rc-export').addEventListener('click', () => {
    const normas = res.map(c => (vistos().includes('norma') && (c.puntos.find(q => q.id === 'norma') || {}).min) || null), mins = Object.keys(NORMA.MIN).filter(k => normas.some(m => m && m[k] >= 0.005));
    const D = mod().DIAG, ids = vistos(), used = KEYS.filter(k => st.filas.some(r => r.ox[k] != null)), tr = PANTALLA_TRAZAS.columnas(st.filas), tp = PANTALLA_TEMPERATURA.columnas(st.filas, conTemp());
    exportTable([['Muestra', base() === 'protolito' ? 'Roca original propuesta' : alt() ? 'Alteración propuesta' : 'Roca propuesta', 'Cerca del límite con', 'Avisos'].concat(ids.map(i => D[i].titulo), mins.map(k => `${NORMA.MIN[k]}, norma (%)`), used.map(k => labExp(k, st.filas)), tr.cab, tp.cab)].concat(res.map((c, i) =>
      [st.filas[i].name, c.nombre, c.cerca.join(', '), [c.razon].concat(c.avisos).filter(Boolean).join(' ')].concat(
        ids.map(id => { const q = c.puntos.find(z => z.id === id); return q ? [q.campo && q.campo.nombre, q.valor, q.texto].filter(Boolean).join('. ') : ''; }), mins.map(k => (normas[i] ? num2(normas[i][k]) : '')), used.map(k => num2(st.filas[i].ox[k])), tr.fila(i), tp.fila(i)))), alt() ? 'Alteracion' : 'Rocas');
  });
  pintarPreguntas();
  return { st, datos, pon, enUso: () => (listo() ? vistos() : []) };
})();
