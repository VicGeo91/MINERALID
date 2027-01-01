'use strict';
/* MineralID · guarda los análisis en este dispositivo (localStorage). No envía nada.
   «actual.roca» y «actual.mineral»: lo que hay en pantalla. «g.<id>»: cada análisis guardado con nombre. */
const ALMACEN = (() => {
  const P = 'mineralid.', VERSION = 1;
  const caja = () => { try { return localStorage; } catch (e) { return null; } };
  function leer(k) { try { const q = JSON.parse(caja().getItem(P + k)); return q && q.v === VERSION ? q.d : null; } catch (e) { return null; } }
  function escribir(k, d) { try { caja().setItem(P + k, JSON.stringify({ v: VERSION, d })); return true; } catch (e) { return false; } }
  function quitar(k) { try { caja().removeItem(P + k); } catch (e) { /* sin almacén no hay nada que quitar */ } }

  /* Filas nuevas que no estén ya: volver a cargar la misma tabla no repite muestras */
  const firma = r => JSON.stringify([r.name, r.src, r.ppc, r.metales, r.ldT, r.ld]);
  function nuevas(filas, tengo) { const ya = new Set(tengo.map(firma)); return filas.filter(f => !ya.has(firma(f))); }

  /* ---------- Con nombre ---------- */
  const limpio = n => String(n || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  function lista(tipo) {
    const c = caja(), l = []; if (!c) return l;
    for (let i = 0; i < c.length; i++) {
      const k = c.key(i); if (!k.startsWith(P + 'g.')) continue;
      const d = leer(k.slice(P.length)); if (d && d.tipo === tipo && d.datos) l.push(Object.assign({ id: k.slice(P.length + 2) }, d));
    }
    return l.sort((a, b) => b.fecha - a.fecha);
  }
  const conNombre = (tipo, n) => lista(tipo).find(g => g.nombre.toLocaleLowerCase('es') === limpio(n).toLocaleLowerCase('es'));
  /* Con el nombre de uno que ya existe, lo sustituye: quien llama pregunta antes */
  function guardar(tipo, n, datos, cuantas, fecha) {
    const nombre = limpio(n), ya = conNombre(tipo, nombre); if (!nombre) return false;
    let id = ya && ya.id; if (!id) { id = fecha.toString(36); while (leer('g.' + id)) id += 'x'; }
    return escribir('g.' + id, { tipo, nombre, fecha, n: cuantas, datos });
  }
  function renombrar(id, n) { const d = leer('g.' + id), nombre = limpio(n); return !!d && !!nombre && escribir('g.' + id, Object.assign(d, { nombre })); }
  const borrar = id => quitar('g.' + id);

  /* ---------- Lo que hay en pantalla: se guarda solo ---------- */
  function seguir(tipo, panel, datos, alFallar) {
    let antes = JSON.stringify(leer('actual.' + tipo)), reloj = 0;
    const ya = () => {
      clearTimeout(reloj); reloj = 0;
      const d = datos(), s = JSON.stringify(d); if (s === antes) return;
      const bien = escribir('actual.' + tipo, d); if (bien) antes = s;
      alFallar(tipo, !bien);
    };
    const luego = () => { clearTimeout(reloj); reloj = setTimeout(ya, 200); };
    ['input', 'change', 'click'].forEach(e => panel.addEventListener(e, luego));
    document.addEventListener('visibilitychange', () => { if (document.hidden) ya(); });
    window.addEventListener('pagehide', ya);
    return luego;
  }
  return { leer, escribir, quitar, nuevas, lista, conNombre, guardar, renombrar, borrar, seguir };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = ALMACEN;
