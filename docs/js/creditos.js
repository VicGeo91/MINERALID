/* Página de créditos. Lee licencias/creditos/indice.json y, al elegir una roca, solo su lista */
(() => {
  const $ = id => document.getElementById(id), PASO = 50, guardadas = {};
  let indice, lista = [], visibles = PASO, turno = 0;
  const plano = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const num = n => n.toLocaleString('es-ES', { useGrouping: 'always' });
  function enlace(texto, url) {
    const a = document.createElement('a'); a.textContent = texto;
    if (/^https:\/\//.test(url)) { a.href = url; a.target = '_blank'; a.rel = 'noopener'; }
    return a;
  }
  function pinta() {
    const q = plano($('cr-busca').value.trim()), uso = $('cr-uso').value;
    const l = lista.filter(f => (!uso || indice.licencias[f[2]].uso === uso) && (!q || plano(f[0] + ' ' + f[1]).includes(q)));
    $('cr-cuenta').textContent = l.length === 1 ? '1 foto' : `${num(l.length)} fotos`;
    $('cr-lista').replaceChildren(...l.slice(0, visibles).map(([titulo, autor, lic, url]) => {
      const li = document.createElement('li'), b = document.createElement('p'), d = document.createElement('p'), k = indice.licencias[lic];
      b.append(enlace(titulo, url)); d.append(autor + ' · ', k.url ? enlace(k.nombre, k.url) : k.nombre); d.className = 'cr-autor';
      li.append(b, d); return li;
    }));
    $('cr-mas').hidden = l.length <= visibles;
  }
  const json = async u => { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); };
  const falla = () => { $('cr-cuenta').textContent = 'No se pudo cargar la lista. Esta página necesita internet: prueba otra vez con conexión.'; $('cr-lista').replaceChildren(); $('cr-mas').hidden = true; };
  async function elige() {
    const n = ++turno, r = indice.rocas[$('cr-roca').value]; visibles = PASO; $('cr-cuenta').textContent = 'Cargando…';
    try { const l = guardadas[r.archivo] ||= await json('licencias/creditos/' + r.archivo); if (n === turno) { lista = l; pinta(); } }
    catch (e) { if (n === turno) falla(); }
  }
  $('cr-roca').addEventListener('change', elige);
  $('cr-uso').addEventListener('change', () => { visibles = PASO; pinta(); });
  $('cr-busca').addEventListener('input', () => { visibles = PASO; pinta(); });
  $('cr-mas').addEventListener('click', () => { visibles += PASO; pinta(); });
  (async () => {
    try { indice = await json('licencias/creditos/indice.json'); } catch (e) { falla(); return; }
    $('cr-roca').replaceChildren(...indice.rocas.map((r, i) => new Option(`${r.roca} (${num(r.fotos)})`, i)));
    $('cr-uso-caja').hidden = !indice.licencias.some(l => l.uso === 'no_comercial');
    elige();
  })();
})();
