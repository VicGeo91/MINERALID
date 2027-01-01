'use strict';
/* MineralID · apartado «Oro, tierras raras y trazas» de Química de roca. Usa trazas.js (cálculos) e interfaz.js (utilidades). */
const PANTALLA_TRAZAS = (() => {
  const W = 340, H = 270, L = 42, R = 8, T = 8, B = 46, COL = 6;
  const st = { m: 0, ref: 'PM', base: 'UCC', inm: '' };
  let filas = [], alterada = false, ejemplo = false;
  const coma = s => String(s).replace('.', ',');
  const cifras = (v, n = 3) => (v == null ? '—' : coma(v >= 100 ? Math.round(v) : +v.toPrecision(n)));
  const dec = v => (v == null ? '—' : v.toFixed(2).replace('.', ','));
  const conTrazas = () => filas.map((f, i) => i).filter(i => TRAZAS.hay(filas[i]));
  /* Con más de seis muestras solo se colorea la elegida: más colores no se distinguen */
  const clase = (i, lista) => (lista.length > COL ? (i === st.m ? 'c0' : 'gris') : 'c' + lista.indexOf(i));
  const FORMA = [(x, y) => `M${x - 3} ${y}a3 3 0 1 0 6 0a3 3 0 1 0 -6 0Z`, (x, y) => `M${x - 3} ${y - 3}h6v6h-6Z`, (x, y) => `M${x} ${y - 4}l4 7h-8Z`, (x, y) => `M${x} ${y - 4}l4 4l-4 4l-4 -4Z`, (x, y) => `M${x} ${y + 4}l4 -7h-8Z`, (x, y) => `M${x - 1.2} ${y - 4}h2.4v2.8h2.8v2.4h-2.8v2.8h-2.4v-2.8h-2.8v-2.4h2.8Z`];
  const marca = (c, x, y) => `<path class="tr-pt ${c}" d="${FORMA[+c.slice(1)] ? FORMA[+c.slice(1)](+x.toFixed(1), +y.toFixed(1)) : FORMA[0](+x.toFixed(1), +y.toFixed(1))}"/>`;

  /* Curva normalizada con eje logarítmico. Donde falta un elemento no hay punto: la línea de puntos solo une los vecinos. */
  function curva(orden, ref, lista, titulo) {
    const series = lista.map(i => ({ i, p: TRAZAS.normalizar(TRAZAS.valores(filas[i]), ref, orden) })).filter(s => s.p.some(q => q.y));
    const ys = series.flatMap(s => s.p.map(q => q.y).filter(Boolean)); if (!ys.length) return '';
    let a = Math.floor(Math.log10(Math.min(...ys)) + 1e-9), z = Math.ceil(Math.log10(Math.max(...ys)) - 1e-9); if (a > 0) a = 0; if (z < 1) z = 1; if (z - a < 2) z = a + 2;
    const an = (W - L - R) / orden.length, X = k => L + an * (k + 0.5), Y = v => H - B - (Math.log10(v) - a) / (z - a) * (H - T - B);
    const movil = k => alterada && TRAZAS.MOVILES.includes(k);
    let s = orden.map((k, i) => (movil(k) ? `<rect class="tr-mov" x="${(L + an * i).toFixed(1)}" y="${T}" width="${an.toFixed(1)}" height="${H - T - B}"/>` : '')).join('');
    for (let d = a; d <= z; d++) {
      const y = Y(10 ** d).toFixed(1);
      s += (d > a && d < z ? `<path class="${d === 0 ? 'guia' : 'tr-rej'}" d="M${L} ${y}H${W - R}"/>` : '') + `<text x="${L - 5}" y="${+y + 3}" text-anchor="end">${coma(d < 0 ? (10 ** d).toFixed(-d) : 10 ** d)}</text>`;
    }
    s += `<rect class="eje" x="${L}" y="${T}" width="${W - L - R}" height="${H - T - B}"/>`;
    /* Nombres en dos alturas cuando hay muchos */
    const dos = an < 16;
    s += orden.map((k, i) => `<text class="tr-el${movil(k) ? ' mov' : ''}" x="${X(i).toFixed(1)}" y="${H - B + (dos && i % 2 ? 25 : 13)}" text-anchor="middle">${k}</text>`).join('');
    s += `<text transform="translate(10 ${(T + H - B) / 2}) rotate(-90)" text-anchor="middle">Muestra / ${esc(TRAZAS.REF[ref].corto)}</text>`;
    s += series.slice().sort((p, q) => (p.i === st.m) - (q.i === st.m)).map(q => {
      const c = clase(q.i, lista), pts = q.p.map((e, k) => (e.y ? [X(k), Y(e.y), k] : null)).filter(Boolean); let d = '', g = '';
      pts.forEach((p, k) => { if (!k) return; const o = pts[k - 1], t = `M${o[0].toFixed(1)} ${o[1].toFixed(1)}L${p[0].toFixed(1)} ${p[1].toFixed(1)}`; if (p[2] - o[2] === 1) d += t; else g += t; });
      return `<g${q.i === st.m ? ' class="sel"' : ''}><title>${esc(filas[q.i].name)}</title>${d ? `<path class="tr-ln ${c}" d="${d}"/>` : ''}${g ? `<path class="tr-ln hueco ${c}" d="${g}"/>` : ''}${pts.map(p => marca(c, p[0], p[1])).join('')}</g>`;
    }).join('');
    return `<figure class="rc-dia"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(titulo)} con ${series.length} muestra${series.length === 1 ? '' : 's'}">${s}</svg>${EXPORTAR.boton(titulo, ejemplo ? `Datos de ejemplo. ${ejemplo}` : '')}${leyenda(lista)}${series.some(q => q.p.some((e, k) => !e.y && q.p.slice(0, k).some(o => o.y) && q.p.slice(k).some(o => o.y))) ? '<p class="hint">La línea de puntos salta los elementos sin dato.</p>' : ''}<p class="hint">Normalizado a: ${esc(TRAZAS.REF[ref].fuente)}.</p></figure>`;
  }
  const leyenda = lista => (lista.length > COL ? `<p class="rc-ley"><span><svg class="tr-ley" viewBox="0 0 12 12" aria-hidden="true">${marca('c0', 6, 6)}</svg>${esc(filas[st.m].name)}</span><span>En gris, las demás</span></p>`
    : `<p class="rc-ley">${lista.map(i => `<span><svg class="tr-ley" viewBox="0 0 12 12" aria-hidden="true">${marca(clase(i, lista), 6, 6)}</svg>${esc(filas[i].name)}</span>`).join('')}</p>`);

  const tabla = (cab, cuerpo) => `<div class="rc-gr-tab"><table><thead><tr>${cab.map(c => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${cuerpo.map(f => `<tr><th scope="row">${f[0]}</th>${f.slice(1).map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;

  function tierras(lista) {
    const con = lista.filter(i => TRAZAS.REE.some(k => TRAZAS.valores(filas[i])[k])); if (!con.length) return '';
    const ix = con.map(i => TRAZAS.indices(TRAZAS.valores(filas[i]))), corta = ix.some(q => q.n < 14), hay = k => ix.some(q => q[k] != null);
    const cols = [['eu', 'Eu/Eu*'], ['ce', 'Ce/Ce*'], ['laYb', '(La/Yb)<sub>N</sub>']].filter(([k]) => hay(k));
    return `<section><h3>Tierras raras<button type="button" class="q" data-guia="ree" aria-label="Qué es: tierras raras">?</button></h3><div class="rc-gr-dos">${curva(TRAZAS.REE, 'CH', lista, 'Tierras raras')}<div>${tabla(['Muestra'].concat(cols.map(c => c[1]), 'Suma (ppm)'), con.map((i, n) => [esc(filas[i].name)].concat(cols.map(([k]) => dec(ix[n][k])), cifras(ix[n].suma) + (ix[n].n < 14 ? ` <small>(${ix[n].n} de 14)</small>` : ''))))}
      <p class="hint">Eu/Eu* y Ce/Ce*: por debajo de 1 hay una caída en la curva; por encima, un pico. La «N» quiere decir normalizado a condrita.${hay('ce') ? ' El Ce/Ce* engaña si el lantano también es anómalo.' : ''}${corta ? ' Cuando faltan tierras raras, la suma es solo de las medidas.' : ''} Fórmulas: McLennan (1989).</p></div></div></section>`;
  }

  function spider(lista) {
    /* Solo los elementos que tiene alguna muestra */
    const vs = lista.map(i => TRAZAS.valores(filas[i])), orden = TRAZAS.ARANA.filter(k => vs.some(v => v[k]));
    if (orden.length < 4) return '';
    const faltan = TRAZAS.ARANA.filter(k => !orden.includes(k)), v = TRAZAS.valores(filas[st.m]), pk = TRAZAS.picos(v);
    const frase = q => (dec(q.v) === dec(1) ? 'igual' : q.v < 1 ? 'caída' : 'pico');
    return `<section><h3>Diagrama spider<button type="button" class="q" data-guia="spider" aria-label="Qué es: diagrama spider">?</button></h3><div class="rc-gr-ops"><label for="tr-ref"><span>Dividir entre</span><select id="tr-ref">${['PM', 'NMORB', 'UCC'].map(k => `<option value="${k}"${k === st.ref ? ' selected' : ''}>${TRAZAS.REF[k].nombre}</option>`).join('')}</select></label></div>
      <div class="rc-gr-dos">${curva(orden, st.ref, lista, 'Diagrama spider')}<div>
      ${pk.length ? `<p><b>Picos y caídas de ${esc(filas[st.m].name)}</b></p>${tabla(['Elemento', 'Frente a sus vecinos', ''], pk.map(q => [`${q.k} <small>(${q.a} y ${q.b})</small>`, dec(q.v), frase(q)]))}<p class="hint">Calculado siempre con el manto primitivo. Por encima de 1 es un pico y por debajo, una caída (Peters y Day, 2014). Cerca de 1 la diferencia puede ser solo el error del análisis.</p>` : ''}
      ${alterada ? '<p class="hint">Las franjas marcan los elementos que se mueven con facilidad en la alteración (Cs, Rb, Ba, K, Sr, Pb y a menudo U). Para conocer la roca original fíjate en Th, Nb, Ta, Zr, Hf, Ti, Y y las tierras raras, aunque en alteraciones fuertes también pueden moverse.</p>' : ''}
      <p class="hint">La app no da el ambiente tectónico: la forma de la curva la interpretas tú.${faltan.length ? ` Sin datos: ${faltan.join(', ')}.` : ''}</p></div></div></section>`;
  }

  function comparacion() {
    const v = TRAZAS.valores(filas[st.m]), ref = st.base === 'UCC', b = ref ? TRAZAS.REF.UCC.v : TRAZAS.valores(filas[+st.base]), c = TRAZAS.comparar(v, b, st.inm);
    if (!c.posibles.includes(st.inm)) st.inm = '';
    const ud = (k, x) => (k === 'Au' || k === 'Pt' || k === 'Pd' ? cifras(x * 1000) + ' ppb' : cifras(x) + ' ppm');
    const veces = x => (x >= 0.995 ? `× ${cifras(x, 2)}` : `÷ ${cifras(1 / x, 2)}`);
    const otras = conTrazas().filter(i => i !== st.m), ld = filas[st.m].ldT || {}, mas = filas[st.m].masT || [];
    const bajo = Object.keys(ld).map(k => k + (ld[k] ? ` (<${ud(k, ld[k])})` : ''));
    return `<section><h3>¿Qué ha aumentado y qué ha bajado?<button type="button" class="q" data-guia="comparar" aria-label="Qué es: comparación de elementos">?</button></h3><div class="rc-gr-ops">
      <label for="tr-base"><span>Comparar con</span><select id="tr-base"><option value="UCC"${ref ? ' selected' : ''}>Corteza continental superior (media)</option>${otras.map(i => `<option value="${i}"${String(i) === st.base ? ' selected' : ''}>${esc(filas[i].name)}</option>`).join('')}</select></label>
      ${ref ? '' : `<label for="tr-inm"><span>Elemento que no se ha movido</span><select id="tr-inm"><option value="">No corregir</option>${c.posibles.map(k => `<option value="${k}"${k === st.inm ? ' selected' : ''}>${{ Al: 'Aluminio', Ti: 'Titanio', Zr: 'Circonio', Nb: 'Niobio', Th: 'Torio' }[k]}</option>`).join('')}</select></label>`}</div>
      ${c.filas.length ? tabla(['Elemento', 'Muestra', ref ? 'Corteza' : 'Comparada', 'Veces'], c.filas.map(f => [f.k + (alterada && TRAZAS.MOVILES.includes(f.k) ? ' <small>móvil</small>' : ''), (mas.includes(f.k) ? '> ' : '') + ud(f.k, f.v), ud(f.k, f.b), f.veces >= 2 || f.veces <= 0.5 ? `<b>${veces(f.veces)}</b>` : veces(f.veces)])) : '<p class="hint">No hay elementos en común para comparar.</p>'}
      ${bajo.length ? `<p class="hint">Por debajo del límite de detección, sin calcular: ${esc(bajo.join(', '))}.</p>` : ''}
      <p class="hint">En negrita, lo que al menos se ha doblado o ha quedado en la mitad. ${ref ? `${alterada ? 'Si tienes una muestra sana de la misma roca, compara con ella: dice mucho más. ' : ''}Referencia: ${TRAZAS.REF.UCC.fuente}.` : 'Solo vale si las dos muestras eran la misma roca.'} Esto no dice si hay un yacimiento ni si es rentable.</p></section>`;
  }

  function pintar(f, sel, esAlterada, esEjemplo) {
    filas = f; alterada = esAlterada; ejemplo = esEjemplo;
    const lista = conTrazas(); $('rc-trazas').hidden = !lista.length; if (!lista.length) return;
    if (sel != null && lista.includes(sel)) st.m = sel;
    if (!lista.includes(st.m)) st.m = lista[0];
    if (st.base !== 'UCC' && (!lista.includes(+st.base) || +st.base === st.m)) st.base = 'UCC';
    $('tr-m').innerHTML = lista.map(i => `<option value="${i}"${i === st.m ? ' selected' : ''}>${esc(filas[i].name)}</option>`).join('');
    $('tr-res').innerHTML = tierras(lista) + spider(lista) + comparacion();
  }
  $('rc-trazas').addEventListener('change', e => {
    const k = { 'tr-m': 'm', 'tr-ref': 'ref', 'tr-base': 'base', 'tr-inm': 'inm' }[e.target.id]; if (!k) return;
    const antes = st.m; st[k] = k === 'm' ? +e.target.value : e.target.value;
    if (k === 'm' && st.base === String(st.m)) st.base = String(antes);      /* si se elige la misma, se intercambian */
    pintar(filas, null, alterada, ejemplo); $(e.target.id).focus({ preventScroll: true });
  });
  /* Al cargar otra tabla se empieza de cero. El ejemplo alterado trae su roca poco alterada en primer lugar. */
  const nueva = (abrir, conSana) => { Object.assign(st, { m: conSana ? 2 : 0, base: conSana ? '0' : 'UCC', inm: '' }); $('rc-trazas').open = abrir; };
  /* Columnas para el Excel */
  function columnas(f) {
    const ks = [...new Set(TRAZAS.REE.concat(TRAZAS.ORO, TRAZAS.ARANA, 'Al'))].filter(k => f.some(r => r.metales && r.metales[k] != null));
    const ix = f.map(r => TRAZAS.indices(TRAZAS.valores(r))), cs = [['eu', 'Eu/Eu*'], ['ce', 'Ce/Ce*'], ['laYb', '(La/Yb)N'], ['laSm', '(La/Sm)N'], ['gdYb', '(Gd/Yb)N'], ['suma', 'Suma de tierras raras (ppm)']].filter(([k]) => ix.some(q => q[k] != null));
    const celda = (r, k) => (r.metales[k] == null ? '' : r.ldT[k] != null ? (r.ldT[k] ? '<' + coma(+r.ldT[k].toPrecision(4)) : 'bajo el límite') : (r.masT || []).includes(k) ? '>' + coma(+r.metales[k].toPrecision(5)) : +r.metales[k].toPrecision(5));
    return { cab: ks.map(k => k + ' (ppm)').concat(cs.map(c => c[1])), fila: i => ks.map(k => celda(f[i], k)).concat(cs.map(([k]) => (ix[i][k] == null ? '' : +ix[i][k].toPrecision(4)))) };
  }
  return { pintar, nueva, columnas };
})();
