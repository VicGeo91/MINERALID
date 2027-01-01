'use strict';
/* MineralID · gráficos libres: el usuario elige qué va en cada eje. Solo cálculos; la pantalla está en pantalla_libre.js.
   No da nombres ni dibuja campos. Claves: «o:MgO» es un óxido en % en peso y «t:Zr», una traza en ppm. */
const LIBRE = (() => {
  const FE = 0.8998;                                 /* Fe2O3 → FeO */
  const ORDEN = ['SiO2', 'TiO2', 'Al2O3', 'Fe2O3', 'FeO', 'FeOT', 'MnO', 'MgO', 'CaO', 'Na2O', 'K2O', 'P2O5'];
  const HARKER = ['TiO2', 'Al2O3', 'FeOT', 'MnO', 'MgO', 'CaO', 'Na2O', 'K2O', 'P2O5'];
  const VOL = ['H2O', 'CO2', 'LOI'];
  const nada = por => ({ v: null, por });

  /* Un dato de una muestra: { v } o { v: null, por }. por: sin (no está), ld (bajo el límite), mas (por encima del máximo), total (solo hierro total), seco (no se puede recalcular) */
  function dato(r, k, anhidra) {
    if (r.fallo || (r.bad || []).length) return nada('sin');
    const q = k.slice(2), o = r.ox || {}, ld = r.ld || [];
    if (k[0] === 't') {
      if ((r.ldT || {})[q] != null) return nada('ld');
      if ((r.masT || []).includes(q)) return nada('mas');
      const v = TRAZAS.valores(r)[q]; if (v != null) return { v };
      return (r.metales || {})[q] === 0 ? { v: 0 } : nada('sin');
    }
    let v;
    if (q === 'LOI') v = r.ppc;
    else if (q === 'FeOT') { if (ld.includes('FeO') || ld.includes('Fe2O3')) return nada('ld'); v = o.FeO == null && o.Fe2O3 == null ? null : (o.FeO || 0) + FE * (o.Fe2O3 || 0); }
    else { if (ld.includes(q)) return nada('ld'); if (q === 'FeO' && r.feT) return nada('total'); v = o[q]; }
    if (v == null) return nada('sin');
    if (!anhidra) return { v };
    const seco = OXIDES.reduce((s, x) => s + (x === 'H2O' || x === 'CO2' ? 0 : o[x] || 0), 0);
    return VOL.includes(q) || seco < 90 ? nada('seco') : { v: v * 100 / seco };
  }
  /* Un eje: un dato, o el cociente de dos */
  function eje(r, e, anhidra, log) {
    const a = dato(r, e.a, anhidra); if (a.v == null) return a;
    let v = a.v;
    if (e.b) { const b = dato(r, e.b, anhidra); if (b.v == null) return b; if (!b.v) return nada('cero'); v /= b.v; }
    return log && !(v > 0) ? nada('log') : { v };
  }
  const xy = (r, x, y, anhidra) => { const a = eje(r, x, anhidra, x.log), b = eje(r, y, anhidra, y.log); return a.v == null ? a : b.v == null ? b : { x: a.v, y: b.v }; };
  /* Triángulo: los tres datos llevados a que sumen 100. [arriba, izquierda, derecha] */
  function tri(r, ks, anhidra) {
    const d = ks.map(k => dato(r, k, anhidra)), mal = d.find(q => q.v == null); if (mal) return mal;
    const s = d.reduce((t, q) => t + q.v, 0); if (!s) return nada('cero');
    const p = d.map(q => q.v * 100 / s); return { p, x: p[2] + p[0] / 2, y: p[0] * 0.866 };
  }
  /* Lo que se puede elegir: solo datos con valor en alguna muestra */
  function opciones(filas) {
    const con = k => filas.some(r => dato(r, k, false).v != null);
    const ox = ORDEN.concat(OXIDES.filter(k => !ORDEN.includes(k)), 'LOI').map(k => 'o:' + k).filter(con);
    const tr = [...new Set(filas.flatMap(r => Object.keys(r.metales || {}).concat(Object.keys(TRAZAS.valores(r)))))].sort().map(k => 't:' + k).filter(con);
    return { ox, tr };
  }
  /* Marcas redondas que abarcan los datos. Si un dato cae justo en el borde se añade una más, salvo en el cero */
  function marcas(vs, log) {
    const a = Math.min(...vs), z = Math.max(...vs), limpia = v => +v.toPrecision(10);
    if (log) {
      const m = []; for (let d = Math.floor(Math.log10(a)) - 1; d <= Math.ceil(Math.log10(z)) + 1; d++) for (const q of [1, 2, 5]) m.push(limpia(q * 10 ** d));
      const corta = l => { let i = l.findLastIndex(v => v <= a), j = l.findIndex(v => v >= z); if (l[i] === a) i--; if (l[j] === z) j++; return l.slice(i, j + 1); };
      const fina = corta(m); return fina.length <= 7 ? fina : corta(m.filter((_, i) => i % 3 === 0));
    }
    const d = z - a || Math.abs(a) || 1, b = 10 ** Math.floor(Math.log10(d / 4)), paso = [1, 2, 2.5, 5, 10].map(q => q * b).find(p => d / p <= 5);
    let i = Math.floor(a / paso + 1e-9), j = Math.ceil(z / paso - 1e-9); if (i && Math.abs(a / paso - i) < 1e-6) i--; if (Math.abs(z / paso - j) < 1e-6) j++; if (a >= 0 && i < 0) i = 0;
    return Array.from({ length: j - i + 1 }, (_, n) => limpia((i + n) * paso));
  }
  return { HARKER, dato, eje, xy, tri, opciones, marcas };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = LIBRE;
