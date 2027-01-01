'use strict';
/* MineralID · oro, tierras raras y trazas. Usa los valores en ppm que deja motor.js en cada fila (r.metales, r.ldT).
   No propone rocas, ambientes ni yacimientos: solo normaliza, calcula cocientes y compara.
   Referencias: Sun y McDonough (1989), tabla 1, comprobada en el artículo; Rudnick y Gao (2003), con los valores de pyrolite. */
const TRAZAS = (() => {
  const REE = ['La', 'Ce', 'Pr', 'Nd', 'Sm', 'Eu', 'Gd', 'Tb', 'Dy', 'Ho', 'Er', 'Tm', 'Yb', 'Lu'];
  /* Orden de la tabla 1 de Sun y McDonough (1989): de más a menos incompatible */
  const ARANA = ['Cs', 'Rb', 'Ba', 'Th', 'U', 'Nb', 'Ta', 'K', 'La', 'Ce', 'Pb', 'Pr', 'Sr', 'P', 'Nd', 'Sm', 'Zr', 'Hf', 'Eu', 'Ti', 'Gd', 'Tb', 'Dy', 'Y', 'Ho', 'Er', 'Tm', 'Yb', 'Lu'];
  const MOVILES = ['Cs', 'Rb', 'Ba', 'K', 'Sr', 'Pb', 'U'];
  const ORO = ['Au', 'Ag', 'As', 'Sb', 'Bi', 'Te', 'Hg', 'Tl', 'Se', 'Cu', 'Pb', 'Zn', 'Cd', 'In', 'Mo', 'W', 'Sn', 'Li', 'Be', 'B', 'Co', 'Ni', 'Cr', 'V', 'Sc', 'Ga', 'Ge', 'Pt', 'Pd'];
  const tabla = (ks, vs) => Object.fromEntries(ks.map((k, i) => [k, vs[i]]));
  const SM = 'Cs Rb Ba Th U Nb Ta K La Ce Pb Pr Sr P Nd Zr Hf Sm Eu Ti Gd Tb Dy Y Ho Er Tm Yb Lu'.split(' ');
  const REF = {
    PM: { nombre: 'Manto primitivo', corto: 'manto primitivo', fuente: 'Sun y McDonough (1989), con el Cs y el Pb que recomiendan para normalizar', v: tabla(SM, [0.0079, 0.635, 6.989, 0.085, 0.021, 0.713, 0.041, 250, 0.687, 1.775, 0.071, 0.276, 21.1, 95, 1.354, 11.2, 0.309, 0.444, 0.168, 1300, 0.596, 0.108, 0.737, 4.55, 0.164, 0.48, 0.074, 0.493, 0.074]) },
    NMORB: { nombre: 'Basalto de dorsal (N-MORB)', corto: 'N-MORB', fuente: 'Sun y McDonough (1989)', v: tabla(SM, [0.007, 0.56, 6.3, 0.12, 0.047, 2.33, 0.132, 600, 2.5, 7.5, 0.3, 1.32, 90, 510, 7.3, 74, 2.05, 2.63, 1.02, 7600, 3.68, 0.67, 4.55, 28, 1.01, 2.97, 0.456, 3.05, 0.455]) },
    CH: { nombre: 'Condrita C1', corto: 'condrita', fuente: 'Sun y McDonough (1989)', v: tabla(SM, [0.188, 2.32, 2.41, 0.029, 0.008, 0.246, 0.014, 545, 0.237, 0.612, 2.47, 0.095, 7.26, 1220, 0.467, 3.87, 0.1066, 0.153, 0.058, 445, 0.2055, 0.0374, 0.254, 1.57, 0.0566, 0.1655, 0.0255, 0.17, 0.0254]) },
    UCC: { nombre: 'Corteza continental superior', corto: 'corteza superior', fuente: 'Rudnick y Gao (2003)', v: Object.assign(
      tabla(SM, [4.9, 84, 628, 10.5, 2.7, 12, 0.9, 2.8 * 8301.5, 31, 63, 17, 7.1, 320, 0.15 * 4364.2, 27, 193, 5.3, 4.7, 1, 0.64 * 5993.4, 4, 0.7, 3.9, 21, 0.83, 2.3, 0.3, 1.96, 0.31]),
      { Al: 15.4 * 5292.5, Li: 24, Be: 2.1, B: 17, Sc: 14, V: 97, Cr: 92, Co: 17.3, Ni: 47, Cu: 28, Zn: 67, Ga: 17.5, Ge: 1.4, As: 4.8, Se: 0.09, Mo: 1.1, Pd: 0.00052, Ag: 0.053, Cd: 0.09, In: 0.056, Sn: 2.1, Sb: 0.4, W: 1.9, Pt: 0.0005, Au: 0.0015, Hg: 0.05, Tl: 0.9, Bi: 0.16 }) }
  };

  /* Valores en ppm de una muestra. K, P, Ti y Al salen de los óxidos si no vienen en ppm. Lo que está bajo el límite no entra. */
  const DE = { K: ['K2O', 8301.5], P: ['P2O5', 4364.2], Ti: ['TiO2', 5993.4], Al: ['Al2O3', 5292.5] };
  function valores(r) {
    const v = {}, m = r.metales || {}, ld = r.ldT || {};
    Object.keys(m).forEach(k => { if (ld[k] == null && m[k] > 0) v[k] = m[k]; });
    Object.entries(DE).forEach(([k, [ox, f]]) => { if (v[k] == null && ld[k] == null && r.ox && r.ox[ox] > 0 && !(r.ld || []).includes(ox)) v[k] = r.ox[ox] * f; });
    return v;
  }
  const normalizar = (v, ref, orden) => orden.map(k => ({ k, y: v[k] > 0 && REF[ref].v[k] ? v[k] / REF[ref].v[k] : null }));
  const hay = r => Object.keys(r.metales || {}).length > 0;

  /* Cocientes de tierras raras, con condrita. Las anomalías usan la media geométrica de los dos vecinos (McLennan, 1989). */
  function indices(v) {
    const n = k => (v[k] > 0 ? v[k] / REF.CH.v[k] : NaN), ok = x => (isFinite(x) ? x : null), con = REE.filter(k => v[k] > 0);
    return { eu: ok(n('Eu') / Math.sqrt(n('Sm') * n('Gd'))), ce: ok(n('Ce') / Math.sqrt(n('La') * n('Pr'))), laYb: ok(n('La') / n('Yb')), laSm: ok(n('La') / n('Sm')), gdYb: ok(n('Gd') / n('Yb')), suma: con.length ? con.reduce((s, k) => s + v[k], 0) : null, n: con.length };
  }
  /* Picos y caídas del diagrama spider, siempre con el manto primitivo: elemento entre la media geométrica de dos vecinos */
  const VECINOS = { Nb: ['Th', 'La'], Pb: ['Ce', 'Pr'], Sr: ['Pr', 'Nd'], Eu: ['Sm', 'Gd'], Ti: ['Sm', 'Gd'] };
  function picos(v) {
    const n = k => (v[k] > 0 ? v[k] / REF.PM.v[k] : NaN);
    return Object.entries(VECINOS).map(([k, [a, b]]) => ({ k, a, b, v: n(k) / Math.sqrt(n(a) * n(b)) })).filter(q => isFinite(q.v));
  }

  /* Cuántas veces hay más o menos que en la referencia. Con un elemento inmóvil se corrige el cambio de masa, como en la isocona de Grant. */
  const INMOVILES = ['Al', 'Ti', 'Zr', 'Nb', 'Th'];
  function comparar(v, base, inmovil) {
    const posibles = INMOVILES.filter(k => v[k] > 0 && base[k] > 0), f = posibles.includes(inmovil) ? v[inmovil] / base[inmovil] : 1;
    const ks = [...new Set(ORO.concat(ARANA))].filter(k => v[k] > 0 && base[k] > 0);
    return { posibles, filas: ks.map(k => ({ k, v: v[k], b: base[k], veces: v[k] / base[k] / f })).sort((a, b) => b.veces - a.veces) };
  }

  /* Ejemplos publicados */
  const E = (ox, tr) => Object.assign({}, ox, Object.fromEntries(Object.entries(tr).map(([k, x]) => [k === 'Au' ? 'Au ppb' : k + ' ppm', x])));
  const ox = (SiO2, TiO2, Al2O3, fe, MnO, MgO, CaO, Na2O, K2O, P2O5, LOI) => Object.assign({ SiO2, TiO2, Al2O3 }, fe, { MnO, MgO, CaO, Na2O, K2O, P2O5 }, LOI == null ? {} : { LOI });
  const cote = (...x) => tabla('Au Ag As Sb Bi Te Cu Pb Zn Mo W Rb Cs Sr Ba V Y Zr La Ce Dy Yb Lu'.split(' '), x);
  const EJEMPLOS = {
    sana: {
      fuente: 'Patrones del Servicio Geológico de Estados Unidos (USGS): BHVO-2, basalto de Hawái, y AGV-2, andesita de Oregón.',
      filas: [
        ['BHVO-2, basalto de Hawái', E(ox(49.6, 2.731, 13.44, { Fe2O3T: 12.39 }, 0.169, 7.257, 11.4, 2.219, 0.513, 0.2685), { Cs: 0.0996, Rb: 9.261, Ba: 130.9, Th: 1.224, U: 0.412, Nb: 18.1, Ta: 1.154, La: 15.2, Ce: 37.53, Pb: 1.653, Pr: 5.339, Sr: 394.1, Nd: 24.27, Sm: 6.023, Zr: 171.2, Hf: 4.47, Eu: 2.043, Gd: 6.207, Tb: 0.9392, Dy: 5.28, Y: 25.91, Ho: 0.9887, Er: 2.511, Tm: 0.3349, Yb: 1.994, Lu: 0.2754, Cu: 129.3, Zn: 103.9, Ni: 119.8, Cr: 287.2 })],
        ['AGV-2, andesita de Oregón', E(ox(59.14, 1.051, 17.03, { Fe2O3T: 6.78 }, 0.1004, 1.8, 5.15, 4.204, 2.898, 0.483), { Cs: 1.173, Rb: 67.79, Ba: 1134, Th: 6.174, U: 1.885, Nb: 14.12, Ta: 0.865, La: 38.21, Ce: 69.43, Pb: 13.14, Pr: 8.165, Sr: 659.5, Nd: 30.49, Sm: 5.509, Zr: 232, Hf: 5.137, Eu: 1.553, Gd: 4.678, Tb: 0.651, Dy: 3.549, Y: 19.14, Ho: 0.6818, Er: 1.825, Tm: 0.2623, Yb: 1.653, Lu: 0.2507, Cu: 51.51, Zn: 86.7, Ni: 18.87, Cr: 16.22 })]]
    },
    alterada: {
      fuente: 'Medias de la tonalita del yacimiento de oro Côté (Canadá): Minerals 15, 256 (2025), tabla 3, CC BY 4.0. Solo publica cinco tierras raras, por eso la curva tiene huecos.',
      filas: [
        ['Tonalita poco alterada', E(ox(77.052, 0.317, 12.206, { Fe2O3: 1.32, FeO: 0.91 }, 0.0138, 0.33, 1.48, 5.44, 0.53, 0.04, 0.99), cote(98, 1.2, 2.4, 0.4, 0.17, 0.059, 109, 2, 12, 0.8, 0.86, 14, 0.1, 121, 139, 14, 27.2, 284, 5.8, 15.3, 4.78, 3.16, 0.4434))],
        ['Tonalita con biotita', E(ox(72.58, 0.339, 13.38, { Fe2O3: 1.89, FeO: 1.9 }, 0.029, 0.79, 2.7, 4.57, 1.12, 0.06, 1.16), cote(48, 1, 3.4, 0.4, 0.09, 0.059, 64, 6, 34.7, 0.7, 0.77, 37, 0.6, 176, 260, 32, 25.4, 210, 25.1, 49.1, 4.42, 2.56, 0.368))],
        ['Tonalita con sericita', E(ox(72.77, 0.363, 12.68, { Fe2O3: 1.31, FeO: 1.69 }, 0.021, 0.7, 1.9, 2.44, 2.5, 0.03, 3.32), cote(304, 1.2, 16.9, 0.3, 0.3, 0.073, 215.6, 7, 24.5, 1.5, 7.26, 85, 0.8, 73, 405, 22, 34.6, 222, 11.3, 26.4, 5.94, 3.75, 0.51))]]
    }
  };
  function tablaEjemplo(e) {
    const f = EJEMPLOS[e].filas, ks = [...new Set(f.flatMap(([, o]) => Object.keys(o)))];
    return [['Muestra'].concat(ks)].concat(f.map(([n, o]) => [n].concat(ks.map(k => (o[k] == null ? '' : o[k])))));
  }
  return { REE, ARANA, MOVILES, ORO, REF, EJEMPLOS, tablaEjemplo, valores, normalizar, hay, indices, picos, comparar };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = TRAZAS;
