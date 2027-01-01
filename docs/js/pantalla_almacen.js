'use strict';
/* MineralID · guardar los análisis: el automático y el cuadro «Mis análisis». Usa almacen.js, interfaz.js, movil.js y pantalla_roca.js. */
const PANTALLA_ALMACEN = (() => {
  const dlg = $('al-dlg');
  const TIPOS = {
    roca: { panel: 'panel-roca', titulo: 'Química de roca', datos: PANTALLA_ROCA.datos, ejemplo: () => !!PANTALLA_ROCA.st.ejemplo, pon: PANTALLA_ROCA.pon, n: d => d.filas.length },
    mineral: { panel: 'panel-quimica', titulo: 'Química mineral', datos: datosMineral, ejemplo: () => !!state.example, pon: ponMineral, n: d => d.rows.length + d.min.filter(m => !d.rows.some(r => r.sent === m.id)).length }
  };
  let tipo = 'roca'; const nombre = {};
  const di = (t, mal) => { $('al-msg').textContent = t; $('al-msg').className = mal ? 'note bad' : 'hint'; };
  const SIN_SITIO = 'No se ha podido guardar en este dispositivo: falta espacio o el navegador no lo permite. Para no perder los datos, usa «Exportar a Excel».';
  const fallos = {};
  function alFallar(t, mal) { fallos[t] = mal; $('al-aviso').hidden = !Object.values(fallos).some(Boolean); $('al-aviso').textContent = SIN_SITIO; }

  function pintarBotones() {
    for (const t in TIPOS) { const n = ALMACEN.lista(t).length; document.querySelectorAll(`[data-mis="${t}"]`).forEach(b => { b.textContent = n ? `Mis análisis (${n})` : 'Mis análisis'; }); }
  }
  const dia = f => new Date(f).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
  function pintar() {
    const T = TIPOS[tipo], n = T.n(T.datos()), l = ALMACEN.lista(tipo);
    $('al-h').textContent = `Mis análisis · ${T.titulo}`;
    /* Los ejemplos no se guardan: se dice, en vez de ocultar el botón */
    const ej = T.ejemplo(), nada = [ej && 'Lo que ves ahora es un ejemplo, y los ejemplos no se guardan.', !n ? 'Para guardar un análisis, primero añade o carga tus datos.' : ej && 'Sí puedes guardar tus propios datos.'].filter(Boolean).join(' ');
    $('al-nada').hidden = !nada; $('al-nada').textContent = nada;
    $('al-guardar').hidden = !n; $('al-n').textContent = `Ahora tienes ${plural(n)}.`;
    $('al-lista').innerHTML = l.length ? l.map(g => `<li data-id="${esc(g.id)}"><div><b>${esc(g.nombre)}</b><small>${plural(g.n)} · ${dia(g.fecha)}</small></div><div class="actions"><button type="button" class="btn" data-al="abrir">Abrir</button><button type="button" class="btn" data-al="nombre">Cambiar nombre</button><button type="button" class="btn" data-al="borrar">Borrar</button></div></li>`).join('') : '<li class="hint">Aún no has guardado ninguno.</li>';
    pintarBotones();
  }
  function abrir(t, guardar) {
    tipo = t; di(''); pintar(); $('al-nombre').value = nombre[t] || ''; dlg.showModal();
    if (guardar && !$('al-guardar').hidden) $('al-nombre').focus();
  }
  document.addEventListener('click', e => {
    const m = e.target.closest('[data-mis]'), g = e.target.closest('[data-guardar]');
    if (m) abrir(m.dataset.mis); else if (g) abrir(g.dataset.guardar, true);
  });
  $('al-guardar').addEventListener('submit', e => {
    e.preventDefault();
    const n = $('al-nombre').value.trim(), T = TIPOS[tipo], d = T.datos(), ya = n && ALMACEN.conNombre(tipo, n);
    if (!n) { di('Escribe un nombre.', true); return; }
    if (ya && !window.confirm(`Ya tienes «${ya.nombre}». ¿Lo cambias por lo que tienes ahora?`)) return;
    if (!ALMACEN.guardar(tipo, n, d, T.n(d), Date.now())) { di(SIN_SITIO, true); return; }
    nombre[tipo] = n; pintar(); di(`Guardado: ${n}.`);
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});      /* que el navegador no lo borre para hacer sitio */
  });
  $('al-lista').addEventListener('click', e => {
    const b = e.target.closest('[data-al]'); if (!b) return;
    const g = ALMACEN.lista(tipo).find(q => q.id === b.closest('li').dataset.id), T = TIPOS[tipo]; if (!g) return;
    if (b.dataset.al === 'abrir') {
      const d = T.datos(), s = JSON.stringify(d), guardado = !T.n(d) || ALMACEN.lista(tipo).some(q => JSON.stringify(q.datos) === s);
      if (!guardado && !window.confirm(`Se abrirá «${g.nombre}» en lugar de lo que tienes ahora, que no está guardado con nombre. ¿Seguir?`)) return;
      T.pon(g.datos); nombre[tipo] = g.nombre; dlg.close(); window.scrollTo(0, 0); if (tipo === 'roca') $('rc-res').scrollIntoView({ block: 'start' });
    } else if (b.dataset.al === 'nombre') {
      const n = window.prompt('Nombre nuevo', g.nombre); if (n == null || !n.trim() || n.trim() === g.nombre) return;
      const otro = ALMACEN.conNombre(tipo, n); if (otro && otro.id !== g.id) { di(`Ya tienes otro que se llama «${otro.nombre}».`, true); return; }
      if (ALMACEN.renombrar(g.id, n)) { if (nombre[tipo] === g.nombre) nombre[tipo] = n.trim(); pintar(); di('Nombre cambiado.'); } else di(SIN_SITIO, true);
    } else {
      if (!window.confirm(`¿Borrar «${g.nombre}» de este dispositivo? No se puede deshacer.`)) return;
      ALMACEN.borrar(g.id); pintar(); di('Borrado.');
    }
  });
  $('al-x').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });

  /* Al arrancar se recupera lo último. Si algo falla se aparta, para que la app siempre abra */
  for (const t in TIPOS) {
    const d = ALMACEN.leer('actual.' + t);
    if (d && (t === 'roca' || TIPOS[t].n(d))) try { TIPOS[t].pon(d); } catch (e) { ALMACEN.escribir('apartado.' + t, d); ALMACEN.quitar('actual.' + t); }
    const luego = ALMACEN.seguir(t, $(TIPOS[t].panel), TIPOS[t].datos, alFallar);
    dlg.addEventListener('close', luego);
    /* Las tablas y los archivos se leen sin que haya un toque después */
    new MutationObserver(luego).observe($(TIPOS[t].panel), { childList: true, subtree: true });
  }
  pintarBotones();
})();
