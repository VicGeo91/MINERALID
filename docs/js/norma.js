'use strict';
/* MineralID · norma CIPW: minerales teóricos de una roca ígnea a partir de sus óxidos. Solo cálculos.
   Reglas de la norma estándar anhidra (Verma y otros, 2003), seguidas en la versión de pyrolite (licencia MIT, ver LICENCIAS.md).
   No incluye calcita, cromita, circón, fluorita ni los demás minerales que piden CO2, azufre, flúor o trazas. */
const NORMA = (() => {
  const PM = { SiO2: 60.083, TiO2: 79.866, Al2O3: 101.961, Fe2O3: 159.687, FeO: 71.844, MnO: 70.937, MgO: 40.304, CaO: 56.077, Na2O: 61.979, K2O: 94.195, P2O5: 141.943 };
  const FE = 0.8998;                                 /* Fe2O3 → FeO */
  const MIN = { q: 'Cuarzo', c: 'Corindón', or: 'Ortosa', ab: 'Albita', an: 'Anortita', lc: 'Leucita', ne: 'Nefelina', kp: 'Kaliofilita', ac: 'Acmita', ns: 'Metasilicato de sodio', ks: 'Metasilicato de potasio', di: 'Diópsido', wo: 'Wollastonita', hy: 'Hiperstena', ol: 'Olivino', cs: 'Silicato dicálcico', mt: 'Magnetita', hm: 'Hematites', il: 'Ilmenita', tn: 'Titanita', pf: 'Perovskita', ru: 'Rutilo', ap: 'Apatito' };

  /* o: óxidos en % en peso, con FeO y Fe2O3 por separado. Devuelve % en peso que suman 100, o null si no hay sílice para formar los minerales. */
  function calcular(o) {
    const suma = Object.keys(PM).reduce((s, k) => s + (o[k] || 0), 0), n = k => (o[k] || 0) * 100 / suma / PM[k], m = {};
    let si = n('SiO2'), ti = n('TiO2'), al = n('Al2O3'), f3 = n('Fe2O3'), ca = n('CaO'), na = n('Na2O');
    let fe = n('FeO') + n('MnO');                    /* el manganeso va con el Fe2+ */
    const k = n('K2O'), mg = n('MgO'), p = n('P2O5'), pFe = fe ? (n('FeO') * PM.FeO + n('MnO') * PM.MnO) / fe : PM.FeO;
    if (!(suma > 0) || ca < p * 10 / 3) return null;
    ca -= p * 10 / 3;
    m.il = Math.min(ti, fe); ti -= m.il; fe -= m.il;
    m.or = Math.min(k, al); al -= m.or; m.ks = k - m.or;
    m.ab = Math.min(na, al); al -= m.ab; na -= m.ab;
    m.ac = Math.min(na, f3); f3 -= m.ac; m.ns = na - m.ac;
    m.an = Math.min(al, ca); m.c = al - m.an; ca -= m.an;
    m.tn = Math.min(ca, ti); ca -= m.tn; m.ru = ti - m.tn;
    m.mt = Math.min(f3, fe); m.hm = f3 - m.mt; fe -= m.mt;
    const fm = fe + mg, x = fm ? mg / fm : 0, pFM = x * PM.MgO + (1 - x) * pFe;
    m.di = Math.min(ca, fm); m.wo = ca - m.di; m.hy = fm - m.di;
    m.q = m.ol = m.pf = m.ne = m.lc = m.cs = m.kp = 0;
    si -= m.ks + 4 * m.ac + m.ns + 6 * (m.or + m.ab) + 2 * (m.an + m.di) + m.tn + m.wo + m.hy;
    /* Si falta sílice, los minerales se cambian, en este orden, por otros que llevan menos */
    let falta = Math.max(0, -si);
    const cambia = (de, ahorra, a) => { const t = Math.min(m[de], falta / ahorra); m[de] -= t; falta -= t * ahorra; for (const [b, c] of a) m[b] += t * c; };
    if (si > 0) m.q = si;
    cambia('hy', 0.5, [['ol', 0.5]]); cambia('tn', 1, [['pf', 1]]); cambia('ab', 4, [['ne', 1]]); cambia('or', 2, [['lc', 1]]);
    cambia('wo', 0.5, [['cs', 0.5]]); cambia('di', 1, [['cs', 0.5], ['ol', 0.5]]); cambia('lc', 2, [['kp', 1]]);
    if (falta > 1e-9) return null;
    const S = PM.SiO2, A = PM.Al2O3, C = PM.CaO, N = PM.Na2O, K = PM.K2O, T = PM.TiO2, F = PM.Fe2O3;
    const peso = { q: S, c: A, or: K + A + 6 * S, ab: N + A + 6 * S, an: C + A + 2 * S, lc: K + A + 4 * S, ne: N + A + 2 * S, kp: K + A + 2 * S, ac: N + F + 4 * S, ns: N + S, ks: K + S, di: C + pFM + 2 * S, wo: C + S, hy: pFM + S, ol: 2 * pFM + S, cs: 2 * C + S, mt: pFe + F, hm: F, il: pFe + T, tn: C + T + S, pf: C + T, ru: T, ap: PM.P2O5 + C * 10 / 3 };
    m.ap = p;
    return Object.fromEntries(Object.keys(MIN).map(q => [q, m[q] * peso[q]]));
  }

  /* Fe2O3/FeO en peso según el campo del TAS volcánico: Middlemost (1989), en la tabla que dan GCDkit y Verma y otros (2002) */
  const RATIO = { Pc: 0.15, B: 0.2, O1: 0.3, O2: 0.35, O3: 0.4, R: 0.5, S1: 0.3, S2: 0.35, S3: 0.4, T: 0.5, U2: 0.35, U3: 0.4, Ph: 0.5 };
  const middlemost = (cod, alc) => (cod === 'U1' ? (alc > 6 ? 0.3 : 0.2) : cod === 'F' ? (alc > 10 ? 0.4 : alc > 7 ? 0.3 : alc > 3 ? 0.2 : 0.15) : RATIO[cod]);
  /* Le Maitre (1976): FeO / (FeO + Fe2O3) en peso. Solo se usa para ver si el nombre cambia con otro reparto. */
  const leMaitre = (si, alc, plut) => { const f = Math.max(0.01, plut ? 0.88 - 0.0016 * si - 0.027 * alc : 0.93 - 0.0042 * si - 0.022 * alc); return (1 - f) / f; };
  /* Reparte el hierro total, en FeO, con una proporción Fe2O3/FeO */
  const reparte = (o, total, r) => { const FeO = total / (1 + FE * r); return Object.assign({}, o, { FeO, Fe2O3: FeO * r }); };

  return { MIN, calcular, middlemost, leMaitre, reparte };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = NORMA;
