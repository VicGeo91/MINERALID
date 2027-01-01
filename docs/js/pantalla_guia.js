'use strict';
/* MineralID · botón flotante «?» con la guía de los diagramas. Textos en guia.js. */
(() => {
  const dlg = $('rc-guia');
  const may = t => t[0].toUpperCase() + t.slice(1);
  const ficha = (id, abierta) => {
    const f = GUIA.ficha(id), fila = (t, v) => (v ? `<dt>${t}</dt><dd>${esc(v)}</dd>` : '');
    return `<details data-g="${id}"${abierta ? ' open' : ''}><summary>${esc(f.titulo)}</summary><dl>${fila('Para qué sirve', f.para)}${fila('Qué datos necesita', may(f.datos))}${fila('Qué calcula', f.calcula)}${fila('Cómo se lee', f.lee)}
      <dt>Cuándo no fiarse</dt><dd><ul>${f.ojo.map(([t, o]) => `<li>${esc(t)} <small>(${esc(o)})</small></li>`).join('')}</ul></dd>${fila('De dónde sale', may(f.fuente) + '.' + (f.limites ? ` ${f.limites}.` : ''))}</dl></details>`;
  };
  function abrir(id) {
    const suyos = PANTALLA_ROCA.enUso();
    const grupos = (suyos.length ? [['Los de tu elección', suyos]] : []).concat(GUIA.GRUPOS.map(([t, l]) => [t, l.filter(i => !suyos.includes(i))])).filter(([, l]) => l.length);
    $('rc-guia-lista').innerHTML = grupos.map(([t, l]) => `<section><h3>${esc(t)}</h3>${l.map(i => ficha(i, i === id)).join('')}</section>`).join('');
    if (!dlg.open) dlg.showModal();
    const d = id && dlg.querySelector(`[data-g="${id}"]`);
    if (d) { d.scrollIntoView({ block: 'start' }); d.querySelector('summary').focus({ preventScroll: true }); } else $('rc-guia-lista').scrollTop = 0;
  }
  $('rc-ayuda').addEventListener('click', () => abrir());
  $('panel-roca').addEventListener('click', e => { const b = e.target.closest('[data-guia]'); if (b) abrir(b.dataset.guia); });
  $('rc-guia-x').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });      /* tocar fuera cierra */
})();
