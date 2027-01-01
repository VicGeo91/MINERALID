'use strict';
/* MineralID · apartado «Temperatura del magma» de Química de roca. Usa temperatura.js (cálculos) e interfaz.js (utilidades). */
const PANTALLA_TEMPERATURA = (() => {
  const grados = t => String(Math.round(t)), celda = q => (q.por ? '—' : grados(q.t) + (q.fuera ? ' *' : ''));
  /* Las muestras sin cifra, juntas por motivo */
  function motivos(filas, res, k, nombre) {
    const g = new Map(); res.forEach((q, i) => { if (q[k].por) g.set(q[k].por, (g.get(q[k].por) || []).concat(filas[i].name)); });
    return [...g].map(([por, l]) => `<li><b>${nombre}, sin cifra:</b> ${esc(l.slice(0, 4).join(', '))}${l.length > 4 ? ` y ${l.length - 4} más` : ''}. ${esc(por)}</li>`).join('');
  }
  function pintar(filas, sel, ver, tipo) {
    $('rc-temp').hidden = !ver; if (!ver) return;
    const res = filas.map(TEMPERATURA.calcular), E = TEMPERATURA.ERROR, hay = res.some(q => !q.circon.por || !q.apatito.por), fuera = res.some(q => q.circon.fuera || q.apatito.fuera);
    const tabla = `<div class="rc-gr-tab"><table><thead><tr><th scope="col">Muestra</th><th scope="col">Circón (°C)<br><small>± ${E.boehnke}</small></th><th scope="col">Circón, 1983 (°C)<br><small>± ${E.watson}</small></th><th scope="col">Apatito (°C)<br><small>± ${E.apatito}</small></th></tr></thead><tbody>${res.map((q, i) =>
      `<tr${i === sel ? ' class="tp-sel"' : ''}><th scope="row">${esc(filas[i].name)}</th><td><b>${celda(q.circon)}</b></td><td>${q.circon.por ? '—' : grados(q.circon.tw)}</td><td>${celda(q.apatito)}</td></tr>`).join('')}</tbody></table></div>`;
    $('tp-res').innerHTML = `${hay ? tabla : '<p class="note">No puedo calcular la temperatura de ninguna muestra.</p>'}
      <ul class="tp-por">${motivos(filas, res, 'circon', 'Circón')}${motivos(filas, res, 'apatito', 'Apatito')}</ul>
      ${fuera ? '<p class="hint">* Fuera de las temperaturas de los experimentos (circón, de 750 a 1020 °C; apatito, de 680 a 1150 °C): tómala con más cuidado.</p>' : ''}
      ${hay ? `<div class="note"><ul><li>Las cifras suponen que el magma estaba saturado en circón o en apatito, y la app no puede comprobarlo. Si no lo estaba, la del circón es una temperatura mínima.</li><li>Si hay circones heredados de otra roca, la del circón es una temperatura máxima.</li>${tipo === 'plutonica' ? '<li>Una roca plutónica puede tener cristales acumulados. Entonces su química no es la del magma y la cifra es menos fiable.</li>' : ''}</ul></div>
      <p class="hint">Fuentes: circón, Boehnke y otros (2013), y al lado Watson y Harrison (1983); apatito, Klein y otros (2026).</p>` : ''}`;
  }
  /* Para Exportar a Excel */
  const CAB = ['T circón, Boehnke 2013 (°C)', 'T circón, Watson y Harrison 1983 (°C)', 'T apatito, Klein 2026 (°C)', 'Notas de temperatura'];
  function columnas(filas, ver) {
    const res = ver ? filas.map(TEMPERATURA.calcular) : [], hay = res.some(q => !q.circon.por || !q.apatito.por);
    return { cab: hay ? CAB : [], fila: i => { if (!hay) return []; const { circon: c, apatito: a } = res[i];
      return [c.por ? '' : Math.round(c.t), c.por ? '' : Math.round(c.tw), a.por ? '' : Math.round(a.t), [c.por && 'Circón: ' + c.por, a.por && 'Apatito: ' + a.por, c.fuera && 'Circón fuera de las temperaturas de los experimentos.', a.fuera && 'Apatito fuera de las temperaturas de los experimentos.'].filter(Boolean).join(' ')]; } };
  }
  return { pintar, columnas };
})();
