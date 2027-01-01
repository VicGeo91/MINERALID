'use strict';
/* MineralID · temperatura del magma por saturación en circón y en apatito. Fuentes en LICENCIAS.md.
   Supone que la roca tiene la composición de un fundido saturado en esos minerales. */
const TEMPERATURA = (() => {
  const { preparar, faltan, MOL, num } = ROCA.util, CERO = 273.15;
  const CAT = { SiO2: 1, TiO2: 1, Al2O3: 2, FeO: 1, MgO: 1, CaO: 1, Na2O: 2, K2O: 2 };      /* cationes por óxido, los de Boehnke y otros (2013) */
  const ZR_CIRCON = 497644;                                                                 /* ppm de Zr en el circón */
  const LIM = { M: [0.88, 2.1], circon: [750, 1020], apatito: [680, 1150], caP: 10 / 3, silice: 52, alcalis: 10, p2o5: 3 };
  const ERROR = { boehnke: 34, watson: 40, apatito: 32 };                                   /* °C, error típico con los experimentos */

  /* M = (Na + K + 2Ca) / (Al · Si), en fracciones de cationes */
  function valorM(ox) {
    const c = {}; let s = 0; for (const k in CAT) s += c[k] = (ox[k] || 0) / MOL[k] * CAT[k];
    return (c.Na2O + c.K2O + 2 * c.CaO) / s / (c.Al2O3 / s * c.SiO2 / s);
  }
  const boehnke = (zr, M) => 10108 / (Math.log(ZR_CIRCON / zr) + 1.16 * (M - 1) + 1.48) - CERO;
  const watson = (zr, M) => 12900 / (Math.log(ZR_CIRCON / zr) + 0.85 * (M - 1) + 3.8) - CERO;
  /* Óxidos en % sin agua ni CO₂; asi = Al₂O₃ / (CaO + Na₂O + K₂O) en moles */
  const klein = (si, p, asi) => 1e4 * (6.71 - 7.15 * si / 100) / (-Math.log10(p) + 50.15 - 55.6 * si / 100 + 2.5 * asi) - CERO;

  /* Base anhidra con todo el hierro como FeO */
  function base(r) {
    const p = preparar(r), suma = p.seco - (p.o.Fe2O3 || 0) - (p.o.FeO || 0) + p.feo, n = {};
    for (const k of ['SiO2', 'TiO2', 'Al2O3', 'MgO', 'CaO', 'Na2O', 'K2O', 'P2O5']) n[k] = (p.o[k] || 0) * 100 / suma;
    n.FeO = p.feo * 100 / suma;
    const m = k => n[k] / MOL[k];
    return { p, n, M: valorM(n), asi: m('Al2O3') / (m('CaO') + m('Na2O') + m('K2O')), peralcalina: m('Na2O') + m('K2O') > m('Al2O3'), caP: m('CaO') / m('P2O5') };
  }
  const fuera = (t, [a, b]) => t < a || t > b;

  /* { circon: { t, tw, M, fuera } o { por }, apatito: { t, asi, fuera } o { por } } */
  function calcular(r) {
    const no = por => ({ circon: { por }, apatito: { por } });
    if (!r.ox || !Object.keys(r.ox).length) return no('Falta la tabla de óxidos.');
    const q = base(r), { p, n, M, asi } = q, clave = ['SiO2', 'Al2O3', 'CaO', 'Na2O', 'K2O'];
    const f = p.falta(clave, true); if (f.length) return no(faltan(f));
    if (p.seco < 90) return no('Los óxidos, sin agua ni CO₂, suman menos de un 90 %.');
    if (q.peralcalina) return no('Roca peralcalina: Na₂O + K₂O supera al Al₂O₃ en moles, y el método no está hecho para ella.');
    const zr = TRAZAS.valores(r).Zr, fz = p.falta(['TiO2', 'Fe', 'MgO']);
    const circon = !(zr > 0) ? { por: (r.ldT || {}).Zr != null ? 'El circonio está bajo el límite de detección o por encima del máximo medido.' : 'Falta el circonio (Zr).' } :
      fz.length ? { por: faltan(fz) } : fuera(M, LIM.M) ? { por: 'Composición fuera de los experimentos del circón (M entre 0,9 y 2,1). Suele pasar en basaltos.' } :
      (t => ({ t, tw: watson(zr, M), M, fuera: fuera(t, LIM.circon) }))(boehnke(zr, M));
    const fp = p.falta(['P2O5'], true);
    const apatito = fp.length ? { por: p.ld.includes('P2O5') ? 'El P₂O₅ está bajo el límite de detección.' : faltan(fp) } :
      n.SiO2 < LIM.silice ? { por: 'Menos de un 52 % de SiO₂: un magma básico no suele estar saturado en apatito.' } :
      n.Na2O > LIM.alcalis || n.K2O > LIM.alcalis || n.P2O5 > LIM.p2o5 ? { por: 'Composición fuera de los experimentos del apatito.' } :
      q.caP < LIM.caP ? { por: 'Demasiado fósforo para el calcio que hay: el método no vale.' } :
      (t => ({ t, asi, fuera: fuera(t, LIM.apatito) }))(klein(n.SiO2, n.P2O5, asi));
    return { circon, apatito };
  }
  return { LIM, ERROR, valorM, boehnke, watson, klein, base, calcular, num };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = TEMPERATURA;
