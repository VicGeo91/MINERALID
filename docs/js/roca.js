'use strict';
/* MineralID · clasificación química de rocas sanas. Solo cálculos: la pantalla está en pantalla_roca.js. La norma CIPW está en norma.js.
   No cambia los datos del usuario. AFM, Frost y Herron usan todo el hierro como FeO o Fe2O3: se convierte solo para situar el punto.
   Coordenadas de TAS, Herron y Pettijohn: pyrolite (licencia MIT, ver LICENCIAS.md). AFM y K2O-SiO2: Rickwood (1989). */
const ROCA = (() => {
  const MOL = { SiO2: 60.083, TiO2: 79.866, Al2O3: 101.961, Fe2O3: 159.687, FeO: 71.844, MnO: 70.937, MgO: 40.304, CaO: 56.077, Na2O: 61.979, K2O: 94.195, P2O5: 141.943, SO3: 80.057, CO2: 44.009 };
  const FE = 0.8998;                                 /* Fe2O3 → FeO */
  const VOLATILES = ['H2O', 'CO2'];
  const num = (x, d = 1) => x.toFixed(d).replace('.', ',');
  const sub = k => k.replace(/\d/g, d => '₀₁₂₃₄₅₆₇₈₉'[+d]);

  /* ---------- Geometría ---------- */
  function dentro(p, x, y) {
    let d = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const [xi, yi] = p[i], [xj, yj] = p[j];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) d = !d;
    }
    return d;
  }
  const campoEn = (campos, x, y) => campos.find(c => dentro(c.poly, x, y)) || null;
  /* Campos que tocan un margen alrededor del punto: solo sirve para avisar de que está cerca de un límite */
  function vecinos(campos, x, y, dx, dy) {
    const c = campoEn(campos, x, y), v = new Set();
    for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) { const o = campoEn(campos, x + i * dx, y + j * dy); if (o && o !== c) v.add(o); }
    return [...v];
  }
  function interp(l, x) {
    for (let i = 1; i < l.length; i++) if (x >= l[i - 1][0] && x <= l[i][0]) return l[i - 1][1] + (l[i][1] - l[i - 1][1]) * (x - l[i - 1][0]) / (l[i][0] - l[i - 1][0]);
    return null;
  }

  /* ---------- Diagramas ---------- */
  const TAS_POLY = {
    F: [[35, 9], [37, 14], [52.5, 18], [52.5, 14], [48.4, 11.5], [45, 9.4], [41, 7], [41, 3], [37, 3]],
    Pc: [[41, 0], [41, 3], [45, 3], [45, 0]], B: [[45, 0], [45, 5], [52, 5], [52, 0]],
    O1: [[52, 0], [52, 5], [57, 5.9], [57, 0]], O2: [[57, 0], [57, 5.9], [63, 7], [63, 0]], O3: [[63, 0], [63, 7], [69, 8], [77.3, 0]],
    S1: [[45, 5], [49.4, 7.3], [52, 5]], S2: [[49.4, 7.3], [53, 9.3], [57, 5.9], [52, 5]], S3: [[53, 9.3], [57.6, 11.7], [61, 8.6], [63, 7], [57, 5.9]],
    U1: [[41, 3], [41, 7], [45, 9.4], [49.4, 7.3], [45, 5], [45, 3]], U2: [[45, 9.4], [48.4, 11.5], [53, 9.3], [49.4, 7.3]], U3: [[48.4, 11.5], [52.5, 14], [57.6, 11.7], [53, 9.3]],
    Ph: [[52.5, 14], [52.5, 18], [57, 18], [63, 16.2], [61, 13.5], [57.6, 11.7]]
  };
  const campos = (nombres, extra) => Object.entries(nombres).map(([cod, nombre]) => ({ cod, nombre, poly: (extra && extra[cod]) || TAS_POLY[cod] }));
  const TAS_V = campos({ F: 'Foidita', Pc: 'Picrobasalto', B: 'Basalto', O1: 'Andesita basáltica', O2: 'Andesita', O3: 'Dacita', R: 'Riolita', S1: 'Traquibasalto', S2: 'Traquiandesita basáltica', S3: 'Traquiandesita', T: 'Traquita o traquidacita', U1: 'Tefrita o basanita', U2: 'Fonotefrita', U3: 'Tefrifonolita', Ph: 'Fonolita' },
    { R: [[69, 8], [69, 13], [85.9, 6.8], [87.5, 4.7], [77.3, 0]], T: [[57.6, 11.7], [61, 13.5], [63, 16.2], [69, 13], [69, 8], [63, 7], [61, 8.6]] });
  const TAS_P = campos({ F: 'Foidolita', Pc: 'Gabro peridotítico', B: 'Gabro', O1: 'Diorita gabroica', O2: 'Diorita', O3: 'Granodiorita', R: 'Granito', S1: 'Monzogabro', S2: 'Monzodiorita', S3: 'Monzonita', T1: 'Sienita', T2: 'Cuarzomonzonita', U1: 'Gabro con foides', U2: 'Monzodiorita con foides', U3: 'Monzosienita con foides', Ph: 'Sienita con foides' },
    { R: [[69, 8], [71.8, 13.5], [85.9, 6.8], [87.5, 4.7], [77.3, 0]], T1: [[57.6, 11.7], [61, 13.5], [63, 16.2], [71.8, 13.5], [61, 8.6]], T2: [[61, 8.6], [71.8, 13.5], [69, 8], [63, 7]] });

  /* Peccerillo y Taylor (1976) según Rickwood (1989), tabla 2. Por encima del 70 %, la línea alta en K sigue la prolongación de Ewart (1982) */
  const K_SH = [[48, 1.6], [52, 2.4], [56, 3.2], [63, 4]], K_HK = [[48, 1.2], [52, 1.5], [56, 1.8], [63, 2.4], [70, 3], [75, 3.43]], K_CA = [[48, 0.3], [52, 0.5], [56, 0.7], [63, 1], [70, 1.3], [75, 1.4875]];
  const rev = l => l.slice().reverse();
  const SERIES = [
    { cod: 'SH', nombre: 'Shoshonítica', poly: K_SH.concat([[63, 7], [48, 7]]) },
    { cod: 'AK', nombre: 'Calcoalcalina alta en K', poly: K_HK.concat([[75, 7], [63, 7]], rev(K_SH)) },
    { cod: 'CA', nombre: 'Calcoalcalina', poly: K_CA.concat(rev(K_HK)) },
    { cod: 'TO', nombre: 'Toleítica (baja en K)', poly: [[48, 0], [75, 0]].concat(rev(K_CA)).map(([x, y]) => [x, y === 0 ? -0.01 : y]) }];

  /* Irvine y Baragar (1971) según Rickwood (1989), tablas 1 y 3. [M, F] de la figura y de la ecuación */
  const AFM_FIG = [[5, 36.2], [10, 42.4], [17.8, 52.6], [20, 54.6], [24, 54.6], [27.8, 52.8], [30, 51.1], [40, 43.4], [50, 35]];
  const AFM_EC = [[0, 30], [5, 32.9], [10, 42.6], [15, 50.7], [20, 54.3], [25, 53.9], [30, 50.8], [35, 46.7], [40, 42.5], [45, 38.9], [50, 35.6], [55, 32.4], [60, 28.8], [65, 24.6], [70, 19.9], [75, 14.7], [80, 9.7], [85, 5], [90, 0.8]];
  const ALCALINA = [[39, 0], [41.56, 1], [43.28, 2], [45.47, 3], [48.18, 4], [51.02, 5], [53.72, 6], [56.58, 7], [60.47, 8], [66.82, 9], [77.15, 10]];
  const tern = (f, m) => [m + f / 2, f * 0.866];     /* A abajo a la izquierda, M abajo a la derecha, F arriba */
  const enTern = (arriba, dcha, t) => { const [x, y] = tern(arriba, dcha); return { x, y, t }; };
  const AFM_LINEA = AFM_EC.map(([m, f]) => tern(f, m));
  const AFM_CAMPOS = [{ cod: 'TO', nombre: 'Toleítica', poly: AFM_LINEA.concat([[100, 0], [50, 86.6]]) }, { cod: 'CA', nombre: 'Calcoalcalina', poly: AFM_LINEA.concat([[90, 0], [0, 0]]) }];

  /* Frost y otros (2001) */
  const feLim = s => 0.486 + 0.0046 * s;
  const MALI = [s => -41.86 + 1.112 * s - 0.00572 * s * s, s => -44.72 + 1.094 * s - 0.00527 * s * s, s => -45.36 + 1.0043 * s - 0.00427 * s * s];
  const curva = f => Array.from({ length: 13 }, (_, i) => [50 + i * 2.5, f(50 + i * 2.5)]);
  const FROST_FE = [{ cod: 'Fe', nombre: 'Ferroana', poly: curva(feLim).concat([[80, 1.001], [50, 1.001]]) }, { cod: 'Mg', nombre: 'Magnesiana', poly: curva(feLim).concat([[80, -0.01], [50, -0.01]]) }];
  const MC = MALI.map(curva);
  const FROST_MALI = [
    { cod: 'a', nombre: 'Alcalina', poly: MC[0].concat([[80, 30], [50, 30]]) }, { cod: 'a-c', nombre: 'Alcalino-cálcica', poly: MC[1].concat(rev(MC[0])) },
    { cod: 'c-a', nombre: 'Calco-alcalina', poly: MC[2].concat(rev(MC[1])) }, { cod: 'c', nombre: 'Cálcica', poly: MC[2].concat([[80, -30], [50, -30]]) }];
  const SHAND = [
    { cod: 'PA', nombre: 'Peraluminosa', poly: [[1, 1], [1, 4], [2, 4], [2, 2]] }, { cod: 'MA', nombre: 'Metaluminosa', poly: [[0.4, 1], [1, 1], [1, 4], [0.4, 4]] },
    { cod: 'PL', nombre: 'Peralcalina', poly: [[0.4, 0.4], [1, 1], [0.4, 1]] }];

  const HERRON = [
    { cod: 'QA', nombre: 'Cuarzoarenita', poly: [[1.59, -1], [1.81, 1.5], [2.5, 1.5], [2.5, -1]] }, { cod: 'LF', nombre: 'Lutita ferruginosa', poly: [[0.71, 1.5], [0.71, 0.6], [0, 0.6], [0, 1.5]] },
    { cod: 'AF', nombre: 'Arenisca ferruginosa', poly: [[0.71, 0.6], [0.71, 1.5], [1.81, 1.5], [1.73, 0.6]] }, { cod: 'L', nombre: 'Lutita', poly: [[0.51, -0.3], [0, -0.3], [0, 0.6], [0.71, 0.6]] },
    { cod: 'G', nombre: 'Grauvaca', poly: [[0.89, 0.6], [0.64, -0.49], [0.51, -0.3], [0.71, 0.6]] }, { cod: 'A', nombre: 'Arcosa', poly: [[1.09, 0.05], [0.99, -1], [0.64, -0.49], [0.77, 0.05]] },
    { cod: 'SA', nombre: 'Subarcosa', poly: [[0.99, -1], [1.09, 0.05], [1.68, 0.05], [1.59, -1]] }, { cod: 'SL', nombre: 'Sublitarenita', poly: [[1.09, 0.05], [1.14, 0.6], [1.73, 0.6], [1.68, 0.05]] },
    { cod: 'LA', nombre: 'Litarenita', poly: [[1.14, 0.6], [1.09, 0.05], [0.77, 0.05], [0.89, 0.6]] }];
  const PETTIJOHN = [
    { cod: 'QA', nombre: 'Cuarzoarenita', poly: [[1.77, -1.09], [1.75, -0.99], [1.71, -0.84], [1.69, -0.7], [1.69, -0.58], [1.7, -0.44], [1.72, -0.31], [1.76, -0.19], [1.8, -0.1], [1.87, 0], [1.93, 0.07], [2, 0.03], [2.3, -0.18], [2.52, -0.37], [2.55, -0.42], [2.56, -0.49], [2.58, -0.67], [2.57, -0.83], [2.56, -0.97], [2.54, -1.04], [2.5, -1.07], [2.44, -1.09]] },
    { cod: 'G', nombre: 'Grauvaca', poly: [[1.09, 0.56], [1.05, 0.53], [0.99, 0.49], [0.91, 0.4], [0.87, 0.32], [0.83, 0.21], [0.81, 0.1], [0.81, -0.01], [0.77, -0.12], [0.7, -0.21], [0.61, -0.29], [0.53, -0.35], [0.48, -0.38], [0.45, -0.3], [0.39, -0.09], [0.37, 0.07], [0.39, 0.23], [0.44, 0.41], [0.51, 0.5], [0.6, 0.6], [0.65, 0.64], [0.74, 0.67], [0.82, 0.69], [0.87, 0.68], [1, 0.61]] },
    { cod: 'A', nombre: 'Arcosa', poly: [[0.51, -0.47], [0.57, -0.44], [0.65, -0.4], [0.73, -0.34], [0.78, -0.28], [0.83, -0.23], [0.9, -0.18], [0.98, -0.16], [1.03, -0.15], [1.02, -0.18], [1.02, -0.34], [1.03, -0.48], [1.05, -0.62], [1.1, -0.77], [1.17, -0.98], [1.21, -1.07], [1.07, -1.05], [0.91, -0.99], [0.83, -0.92], [0.69, -0.81], [0.6, -0.68]] },
    { cod: 'SA', nombre: 'Subarcosa', poly: [[1.56, 0.31], [1.52, 0.27], [1.45, 0.17], [1.38, 0.06], [1.31, -0.13], [1.27, -0.24], [1.25, -0.39], [1.25, -0.56], [1.27, -0.68], [1.3, -0.84], [1.35, -1], [1.38, -1.09], [1.27, -1.08], [1.21, -1.07], [1.17, -0.98], [1.1, -0.77], [1.05, -0.62], [1.03, -0.48], [1.02, -0.34], [1.02, -0.18], [1.04, -0.05], [1.09, 0.08], [1.15, 0.21], [1.22, 0.32], [1.33, 0.44], [1.47, 0.37]] },
    { cod: 'SL', nombre: 'Sublitarenita', poly: [[1.93, 0.07], [1.87, 0], [1.8, -0.1], [1.76, -0.19], [1.72, -0.31], [1.7, -0.44], [1.69, -0.58], [1.69, -0.7], [1.71, -0.84], [1.75, -0.99], [1.77, -1.09], [1.52, -1.1], [1.38, -1.09], [1.35, -1], [1.3, -0.84], [1.27, -0.68], [1.25, -0.56], [1.25, -0.39], [1.27, -0.24], [1.31, -0.13], [1.38, 0.06], [1.45, 0.17], [1.52, 0.27], [1.56, 0.31], [1.74, 0.2]] },
    { cod: 'LA', nombre: 'Litarenita', poly: [[1.03, -0.15], [0.98, -0.16], [0.9, -0.18], [0.83, -0.23], [0.78, -0.28], [0.73, -0.34], [0.65, -0.4], [0.57, -0.44], [0.51, -0.47], [0.51, -0.46], [0.48, -0.38], [0.53, -0.35], [0.61, -0.29], [0.7, -0.21], [0.77, -0.12], [0.81, -0.01], [0.81, 0.1], [0.83, 0.21], [0.87, 0.32], [0.91, 0.4], [0.99, 0.49], [1.05, 0.53], [1.09, 0.56], [1.21, 0.5], [1.33, 0.44], [1.22, 0.32], [1.15, 0.21], [1.09, 0.08], [1.04, -0.05]] }];

  /* Calizas y dolomías. Cada clase es una cuña desde el vértice «resto», cortada en el 50 % de carbonatos */
  const CARB = [['Caliza', 0, 5], ['Caliza magnesiana', 5, 10], ['Caliza dolomítica', 10, 50], ['Dolomía calcítica', 50, 90], ['Dolomía', 90, 100]].map(([nombre, a, b], i) => {
    const p = (resto, s) => tern(resto, (100 - resto) * s / 100);
    return { cod: String(i + 1), nombre, a, b, poly: [p(0, a), p(0, b), p(50, b), p(50, a)], et: p(14, (a + b) / 2) };
  });

  /* x, y: [mínimo, máximo, paso, título] */
  const DIAG = {
    tasv: { titulo: 'TAS, rocas volcánicas', campos: TAS_V, x: [35, 90, 5, 'SiO₂ (%)'], y: [0, 18, 3, 'Na₂O + K₂O (%)'], pide: ['SiO2', 'Na2O', 'K2O'], fuente: 'Le Bas y otros (1986), Le Maitre (2002)' },
    k2o: { titulo: 'K₂O – SiO₂', campos: SERIES, x: [48, 75, 5, 'SiO₂ (%)'], y: [0, 7, 1, 'K₂O (%)'], pide: ['SiO2', 'K2O'], fuente: 'Peccerillo y Taylor (1976), coordenadas de Rickwood (1989)' },
    afm: { titulo: 'AFM', campos: AFM_CAMPOS, ternario: ['Na₂O + K₂O', 'FeO total', 'MgO'], pide: ['Na2O', 'K2O', 'Fe', 'MgO'], hierro: 'FeO', fuente: 'Irvine y Baragar (1971), coordenadas de Rickwood (1989)' },
    tasp: { titulo: 'TAS, rocas plutónicas', campos: TAS_P, x: [35, 90, 5, 'SiO₂ (%)'], y: [0, 18, 3, 'Na₂O + K₂O (%)'], pide: ['SiO2', 'Na2O', 'K2O'], fuente: 'Middlemost (1994)' },
    shand: { titulo: 'A/CNK – A/NK', campos: SHAND, x: [0.4, 2, 0.4, 'A/CNK (molar)'], y: [0.4, 4, 0.6, 'A/NK (molar)'], pide: ['Al2O3', 'CaO', 'Na2O', 'K2O'], fuente: 'Índices de Shand (1943)' },
    frostfe: { titulo: 'Índice de hierro', campos: FROST_FE, x: [50, 80, 5, 'SiO₂ (%)'], y: [0.4, 1, 0.1, 'FeO total / (FeO total + MgO)'], pide: ['SiO2', 'Fe', 'MgO'], hierro: 'FeO', fuente: 'Frost y otros (2001)' },
    mali: { titulo: 'Índice álcali-cálcico (MALI)', campos: FROST_MALI, x: [50, 80, 5, 'SiO₂ (%)'], y: [-8, 12, 4, 'Na₂O + K₂O − CaO (%)'], pide: ['SiO2', 'Na2O', 'K2O', 'CaO'], fuente: 'Frost y otros (2001)' },
    herron: { titulo: 'Herron, areniscas y lutitas', campos: HERRON, x: [0, 2.5, 0.5, 'log (SiO₂ / Al₂O₃)'], y: [-1, 1.5, 0.5, 'log (Fe₂O₃ total / K₂O)'], pide: ['SiO2', 'Al2O3', 'Fe', 'K2O'], hierro: 'Fe₂O₃', log: true, fuente: 'Herron (1988)' },
    pettijohn: { titulo: 'Pettijohn, areniscas', campos: PETTIJOHN, x: [0, 3, 0.5, 'log (SiO₂ / Al₂O₃)'], y: [-1.5, 1, 0.5, 'log (Na₂O / K₂O)'], pide: ['SiO2', 'Al2O3', 'Na2O', 'K2O'], log: true, fuente: 'Pettijohn y otros (1972)' },
    cia: {
      titulo: 'A – CN – K, con el índice CIA', campos: [], ternario: ['CaO* + Na₂O', 'Al₂O₃', 'K₂O'], unidad: 'En moles. La altura del punto es el CIA.', pide: ['Al2O3', 'CaO', 'Na2O', 'K2O'],
      lineas: [{ de: tern(50, 0), a: tern(50, 50) }], nodos: [enTern(50, 0, 'Plagioclasa'), enTern(50, 50, 'Feld. K'), enTern(75, 25, 'Moscovita, illita'), enTern(100, 0, 'Caolinita, clorita')],
      fuente: 'Nesbitt y Young (1982, 1984), con el calcio corregido según McLennan (1993)'
    },
    norma: {
      titulo: 'Norma CIPW', pide: ['SiO2', 'Al2O3', 'Fe', 'MgO', 'CaO', 'Na2O', 'K2O'],
      limites: 'Minerales teóricos, calculados con la química: no son los que se ven en la lámina',
      fuente: 'norma estándar anhidra de Verma y otros (2003); reparto del hierro total, Middlemost (1989)'
    },
    carbonatos: {
      titulo: 'Calcita – dolomita – resto', campos: CARB, ternario: ['Calcita', 'Resto de la roca', 'Dolomita'], pide: ['CaO', 'MgO'],
      unidad: 'En % en peso, calculado con el CaO y el MgO. «Resto» es todo lo que no es calcita ni dolomita.',
      limites: 'Clases según la dolomita que hay en los carbonatos: 5, 10, 50 y 90 %. Con menos del 50 % de carbonatos no hay nombre',
      fuente: 'Hewitt y Vos (1972) para las clases; cálculo y triángulo, Miche y otros (2013); mínimo de carbonatos, Hallsworth y Knox (1999), que lo dan en volumen'
    }
  };
  const TIPOS = {
    volcanica: { nombre: 'Volcánica', diagramas: ['tasv', 'k2o', 'afm', 'norma'] },
    plutonica: { nombre: 'Plutónica', diagramas: ['tasp', 'shand', 'frostfe', 'mali', 'norma'] },
    detritica: { nombre: 'Arenisca o lutita', diagramas: ['herron', 'pettijohn', 'cia'] },
    carbonatada: { nombre: 'Caliza o dolomía', diagramas: ['carbonatos'] }
  };
  const TEXTURAS = { pizarra: 'Pizarra', esquisto: 'Esquisto', gneis: 'Gneis', masiva: 'Roca metamórfica sin foliación', '': 'Roca metamórfica' };

  /* ---------- Cálculo ---------- */
  /* r es una fila de parseTable: { name, ox, ld, bad, feT, ppc } */
  function preparar(r) {
    const o = r.ox, tiene = k => o[k] != null, ld = r.ld || [];
    const seco = OXIDES.reduce((s, k) => s + (VOLATILES.includes(k) ? 0 : o[k] || 0), 0);
    const agua = (o.H2O || 0) + (o.CO2 || 0), vol = Math.max(agua, r.ppc || 0);
    const hayFe = tiene('FeO') || tiene('Fe2O3');
    return {
      o, ld, seco, total: seco + vol, ppc: r.ppc, v: k => (o[k] || 0) * 100 / seco,                     /* base anhidra */
      feo: (o.FeO || 0) + FE * (o.Fe2O3 || 0), hayFe,
      falta: (l, log) => l.filter(k => (k === 'Fe' ? !hayFe || (log && !(o.FeO > 0 || o.Fe2O3 > 0)) : !tiene(k) || (log && (ld.includes(k) || !(o[k] > 0))))),
      mol: k => (o[k] || 0) / MOL[k]
    };
  }
  const faltan = l => 'Falta ' + l.map(k => (k === 'Fe' ? 'el hierro (FeO, Fe₂O₃ o total)' : sub(k))).join(', ') + '.';

  function subdivide(cod, na, k) {
    const sodica = na - 2 >= k;
    return { S1: sodica ? 'Hawaiita (traquibasalto)' : 'Traquibasalto potásico', S2: sodica ? 'Mugearita (traquiandesita basáltica)' : 'Shoshonita (traquiandesita basáltica)', S3: sodica ? 'Benmoreíta (traquiandesita)' : 'Latita (traquiandesita)' }[cod];
  }
  const SIN = 'Indeterminado';
  /* Un punto por diagrama: { id, x, y, campo, texto, cerca, falta } */
  const CALC = {
    tas(d, p) {
      if (p.seco < 90) return { texto: `Sin nombre: los óxidos, sin agua ni CO₂, suman ${num(p.seco)} %. Faltan óxidos por medir o la roca no está sana.` };
      const x = p.v('SiO2'), y = p.v('Na2O') + p.v('K2O'), c = campoEn(d.campos, x, y);
      return { x, y, campo: c, cerca: vecinos(d.campos, x, y, 0.5, 0.25), texto: c ? '' : 'El punto cae fuera de los campos del diagrama.' };
    },
    k2o(d, p) {
      if (p.seco < 90) return { texto: 'Hace falta el análisis completo para pasarlo a base anhidra.' };
      const x = p.v('SiO2'), y = p.v('K2O'), c = campoEn(d.campos, x, y);
      if (!c) return { x, y, texto: 'Fuera del intervalo con límites publicados (48 a 75 % de SiO₂).' };
      return { x, y, campo: c, cerca: vecinos(d.campos, x, y, 0.5, 0.1), texto: c.cod === 'AK' && x > 63 && y > 4 ? 'El límite con la serie shoshonítica solo está publicado hasta el 63 % de SiO₂.' : '' };
    },
    afm(d, p) {
      const a = (p.o.Na2O || 0) + (p.o.K2O || 0), s = a + p.feo + (p.o.MgO || 0);
      if (!s) return { texto: 'Sin datos para situar el punto.' };
      const f = p.feo * 100 / s, m = (p.o.MgO || 0) * 100 / s, [x, y] = tern(f, m);
      if (p.seco >= 90 && p.falta(['SiO2']).length === 0) {
        const si = p.v('SiO2'), lim = si < 39 ? 0 : interp(ALCALINA, si);
        if (lim != null && p.v('Na2O') + p.v('K2O') > lim) return { x, y, texto: 'La roca es alcalina, y este diagrama solo separa rocas subalcalinas: no doy serie.' };
      }
      const e = interp(AFM_EC, m), g = interp(AFM_FIG, m);
      if (e == null) return { x, y, texto: 'Fuera del intervalo de la línea publicada.' };
      if (g != null && (f > e) !== (f > g)) return { x, y, texto: 'Justo en el límite: las dos versiones publicadas de la línea dan series distintas.' };
      return { x, y, campo: d.campos[f > e ? 0 : 1], cerca: Math.abs(f - e) < 2 ? [d.campos[f > e ? 1 : 0]] : [] };
    },
    shand(d, p) {
      const nk = p.mol('Na2O') + p.mol('K2O'), al = p.mol('Al2O3'), cnk = nk + p.mol('CaO');
      if (!nk || !al) return { texto: 'Sin álcalis o sin aluminio no se puede calcular.' };
      const x = al / cnk, y = al / nk, c = d.campos[x > 1 ? 0 : y > 1 ? 1 : 2];
      return { x, y, campo: c, cerca: vecinos(d.campos, x, y, 0.02, 0.02), valor: `A/CNK ${num(x, 2)} · A/NK ${num(y, 2)}` };
    },
    frost(d, p, y, dy, valor) {
      if (p.seco < 90) return { texto: 'Hace falta el análisis completo para pasarlo a base anhidra.' };
      const x = p.v('SiO2');
      if (x < 50 || x > 80) return { x, y, valor, texto: 'Fuera del intervalo del diagrama (50 a 80 % de SiO₂).' };
      return { x, y, campo: campoEn(d.campos, x, y), cerca: vecinos(d.campos, x, y, 0.5, dy), valor };
    },
    frostfe(d, p) { const s = p.feo + (p.o.MgO || 0); if (!s) return { texto: 'Sin hierro ni magnesio no se puede calcular.' }; return CALC.frost(d, p, p.feo / s, 0.01, `Índice ${num(p.feo / s, 2)}`); },
    mali(d, p) { const y = p.v('Na2O') + p.v('K2O') - p.v('CaO'); return CALC.frost(d, p, y, 0.25, `MALI ${num(y)}`); },
    herron(d, p) {
      const ca = (p.o.CaO || 0) * 0.7147;                                                            /* Ca del CaO: tercer eje de Herron */
      const x = Math.log10(p.o.SiO2 / p.o.Al2O3), y = Math.log10(p.feo / FE / p.o.K2O);
      if (ca > 15) return { x, y, texto: 'Más de 15 % de calcio: Herron la considera carbonatada y no le da nombre.' };
      const c = campoEn(d.campos, x, y);
      return { x, y, campo: c, calcarea: ca >= 4, cerca: vecinos(d.campos, x, y, 0.05, 0.05), texto: c ? (ca >= 4 ? 'Calcárea: tiene entre 4 y 15 % de calcio.' : '') : 'El punto cae fuera de los campos del diagrama.' };
    },
    pettijohn(d, p) {
      const x = Math.log10(p.o.SiO2 / p.o.Al2O3), y = Math.log10(p.o.Na2O / p.o.K2O), c = campoEn(d.campos, x, y);
      return { x, y, campo: c, cerca: vecinos(d.campos, x, y, 0.05, 0.05), texto: c ? '' : 'El punto cae fuera de los campos del diagrama.' };
    },
    cia(d, p) {
      const na = p.mol('Na2O'), ca0 = Math.max(0, p.mol('CaO') - p.mol('P2O5') * 10 / 3), ca = Math.min(ca0, na), al = p.mol('Al2O3'), s = al + ca + na + p.mol('K2O');
      if (!al) return { texto: 'Sin aluminio no se puede calcular.' };
      const v = 100 * al / s;
      const [x, y] = tern(v, 100 * p.mol('K2O') / s);
      return { x, y, valor: `CIA ${num(v, 0)}`, cia: v, texto: (v < 50 ? 'Sin meteorización química apreciable en el área fuente.' : v < 60 ? 'Meteorización química baja en el área fuente.' : v <= 80 ? 'Meteorización química media en el área fuente.' : 'Meteorización química intensa en el área fuente.') + (ca0 > na ? ' Hay más calcio que sodio: el sobrante se ha descontado como carbonato.' : '') };
    }
  };
  /* Todo el MgO a dolomita, CaMg(CO3)2; el CaO que queda, a calcita. Si falta CaO para tanto MgO, manda el CaO. */
  CALC.carbonatos = (d, p) => {
    const mg = p.mol('MgO'), ca = p.mol('CaO'), co2 = MOL.CO2, mDol = MOL.CaO + MOL.MgO + 2 * co2, dol = Math.min(mg, ca) * mDol, cal = Math.max(0, ca - mg) * (MOL.CaO + co2), suma = dol + cal;
    if (!suma) return { texto: 'Sin calcio no hay calcita ni dolomita que calcular.' };
    if (suma > 102) return { texto: `La calcita y la dolomita suman ${num(suma)} %: revisa el CaO y el MgO.` };
    const esc = Math.max(1, suma / 100), D = dol / esc, C = cal / esc, resto = Math.max(0, 100 - C - D), s = 100 * D / (C + D), [x, y] = tern(resto, D);
    const q = { x, y, dolomita: D, calcita: C, parte: s, sobraMg: Math.max(0, mg - ca) * MOL.MgO, valor: `Calcita ${num(C)} % · Dolomita ${num(D)} % · Resto ${num(resto)} %` };
    /* Dos comprobaciones de que el Ca y el Mg están de verdad en carbonatos. El margen de 3 puntos es un criterio de la app. */
    const otros = ['SiO2', 'TiO2', 'Al2O3', 'Fe2O3', 'FeO', 'MnO', 'Na2O', 'K2O', 'P2O5', 'SO3'].reduce((t, k) => t + (p.o[k] || 0), 0);
    const pide = dol * 2 * co2 / mDol + cal * co2 / (MOL.CaO + co2), hay = p.o.CO2 != null ? p.o.CO2 : p.ppc;
    if (C + D < 50) return Object.assign(q, { texto: `Como mucho hay ${num(C + D, 0)} % de carbonatos. Por debajo del 50 % no es una caliza ni una dolomía.` });
    if (otros > resto + 3) return Object.assign(q, { texto: 'Los demás óxidos no caben en el resto: parte del calcio o del magnesio está en otros minerales (silicatos, yeso…).' });
    if (hay != null && hay < pide - 3) return Object.assign(q, { texto: `Para tanta calcita y dolomita harían falta ${num(pide)} % de CO₂, y el análisis da ${num(hay)} %: parte del calcio o del magnesio está en otros minerales.` });
    const i = CARB.findIndex(c => s <= c.b), lim = CARB.findIndex(c => c.b < 100 && Math.abs(s - c.b) <= 1);
    return Object.assign(q, { campo: d.campos[i], cerca: lim < 0 ? [] : [d.campos[lim === i ? i + 1 : lim]], valor: `${q.valor}. Dolomita en los carbonatos: ${num(s)} %` });
  };
  CALC.tasv = CALC.tasp = CALC.tas;

  /* Norma CIPW. Con FeO y Fe2O3 medidos usa los del análisis; si no, reparte el hierro total solo para este cálculo. */
  const NORMATIVOS = ['SiO2', 'TiO2', 'Al2O3', 'Fe2O3', 'FeO', 'MnO', 'MgO', 'CaO', 'Na2O', 'K2O', 'P2O5'];
  CALC.norma = (d, p) => {
    if (p.seco < 90) return { texto: 'Hace falta el análisis completo para pasarlo a base anhidra.' };
    const o = Object.fromEntries(NORMATIVOS.map(k => [k, p.o[k] || 0])), si = p.v('SiO2'), alc = p.v('Na2O') + p.v('K2O');
    const hay = k => p.o[k] > 0 || (p.o[k] != null && p.ld.includes(k)), medido = hay('FeO') && hay('Fe2O3');
    let min, otra = null, hierro = 'Usa el FeO y el Fe₂O₃ de tu análisis.';
    if (medido) min = NORMA.calcular(o);
    else {
      const c = campoEn(TAS_V, si, alc), r = c && NORMA.middlemost(c.cod, alc);
      if (!r) return { texto: 'Con hierro total no puedo repartirlo: la roca cae fuera de los campos del TAS.' };
      min = NORMA.calcular(NORMA.reparte(o, p.feo, r));
      otra = NORMA.calcular(NORMA.reparte(o, p.feo, NORMA.leMaitre(si, alc, p.tipo === 'plutonica')));
      hierro = `No hay FeO y Fe₂O₃ medidos por separado: reparto el hierro total con Fe₂O₃/FeO = ${num(r, 2)} (Middlemost, 1989), solo para este cálculo. Tus datos no cambian.${p.tipo === 'plutonica' ? ' Esa proporción se propuso para rocas volcánicas.' : ''}`;
    }
    if (!min) return { texto: 'No se puede calcular: falta sílice, o hay más fósforo que calcio para el apatito.' };
    const sin = ['TiO2', 'P2O5'].filter(k => p.o[k] == null);
    return { min, otra, valor: min.q > 0 ? 'Sobra sílice: sale cuarzo' : 'No sobra sílice: no sale cuarzo', texto: hierro + (sin.length ? ` Sin ${sin.map(sub).join(' ni ')}: cuenta${sin.length > 1 ? 'n' : ''} como 0.` : ''),
      tabla: Object.keys(NORMA.MIN).filter(k => min[k] >= 0.05).map(k => [NORMA.MIN[k], k, min[k]]) };
  };
  /* Criterios de la IUGS (Le Maitre, 2002) para los dos campos del TAS con dos nombres. El margen de 1 punto es un criterio de la app. */
  function desempata(cod, m) {
    const t = cod === 'T', v = t ? 100 * m.q / ((m.q + m.an + m.ab + m.or) || 1) : m.ol, lim = t ? 20 : 10;
    return { v, nombre: t ? (v > lim ? 'Traquidacita' : 'Traquita') : v > lim ? 'Basanita' : 'Tefrita', justo: Math.abs(v - lim) < 1, que: t ? `el cuarzo normativo es el ${num(v)} % del cuarzo y los feldespatos (límite, 20 %)` : `tiene ${num(v)} % de olivino normativo (límite, 10 %)` };
  }
  function nombreNorma(cod, q, avisos) {
    const par = cod === 'T' ? 'Traquita y traquidacita' : 'Tefrita y basanita';
    if (!q || !q.min) { avisos.push(`${par} se separan con la norma CIPW, que no he podido calcular: ${q ? q.texto[0].toLowerCase() + q.texto.slice(1) : 'faltan datos.'}`); return null; }
    const a = desempata(cod, q.min), b = q.otra && desempata(cod, q.otra);
    if (cod === 'U1' && (q.min.ne > 20 || q.min.ab < 5)) { avisos.push(`Por su norma (nefelina ${num(q.min.ne)} %, albita ${num(q.min.ab)} %), ${q.min.ne > 20 ? 'la IUGS la llamaría nefelinita' : q.min.ab > 0 ? 'la IUGS la llamaría melanefelinita' : 'puede ser una melanefelinita o una leucitita'}: no decido entre tefrita y basanita. Confírmalo en lámina delgada.`); return null; }
    if (b && b.nombre !== a.nombre) { avisos.push(`No decido entre ${par.toLowerCase()}: depende de cómo se reparta el hierro total. Con Middlemost (1989) sale ${a.nombre.toLowerCase()} y con Le Maitre (1976), ${b.nombre.toLowerCase()}. Se resuelve midiendo el FeO.`); return null; }
    avisos.push(`${a.nombre}, porque ${a.que}.${a.justo ? ' Está a menos de 1 punto del límite: tómalo con cuidado.' : ''}`);
    return a.nombre;
  }

  function calcular(r, tipo) {
    const T = TIPOS[tipo], p = Object.assign(preparar(r), { tipo }), avisos = [];
    const puntos = T.diagramas.map(id => {
      const d = DIAG[id], f = p.falta(d.pide, d.log);
      return Object.assign({ id, cerca: [] }, f.length ? { falta: f, texto: faltan(f) } : CALC[id](d, p));
    });
    const de = id => puntos.find(q => q.id === id), principal = puntos[0];
    let nombre = principal.campo ? principal.campo.nombre : SIN, razon = principal.campo ? '' : principal.texto;
    const cerca = principal.campo ? principal.cerca.map(c => c.nombre) : [];
    if (tipo === 'volcanica' && principal.campo) {
      const s = subdivide(principal.campo.cod, p.v('Na2O'), p.v('K2O'));
      if (s) nombre = s;
      if (['T', 'U1'].includes(principal.campo.cod)) nombre = nombreNorma(principal.campo.cod, de('norma'), avisos) || nombre;
    }
    if (tipo === 'volcanica' && de('k2o').campo && de('afm').campo && (de('k2o').campo.cod === 'TO') !== (de('afm').campo.cod === 'TO')) avisos.push('K₂O – SiO₂ y AFM no coinciden en la serie. El primero se hizo para rocas de arco volcánico.');
    if (tipo === 'plutonica' && ['O1', 'O2', 'O3'].includes((principal.campo || {}).cod)) avisos.push('En esta parte del diagrama también caen tonalitas y cuarzodioritas: para el nombre definitivo hace falta contar cuarzo y feldespatos.');
    if (tipo === 'carbonatada') {
      if (principal.campo) {
        if (p.o.CO2 == null && p.ppc == null) avisos.push('Sin CO₂ ni pérdida por calcinación no puedo comprobar que todo el calcio y el magnesio estén en carbonatos.');
        if (principal.sobraMg > 0.5) avisos.push(`Sobra ${num(principal.sobraMg)} % de MgO después de formar la dolomita: puede haber magnesita o silicatos de magnesio.`);
        if (p.o.Al2O3 > 1 || p.o.SiO2 > 5) avisos.push('Tiene arcillas u otros silicatos: si llevan magnesio o calcio, el cálculo da algo más de dolomita o de calcita de la que hay.');
        if (p.o.SO3 > 1) avisos.push('Tiene azufre: si es yeso o anhidrita, parte del calcio no está en la calcita.');
        avisos.push('Es una calcita y una dolomita calculadas, no medidas: se confirman con difracción de rayos X o con lámina delgada.');
      }
    } else if (tipo !== 'detritica') {
      const o = r.ox;
      if (o.H2O > 2 || o.CO2 > 0.5) avisos.push('Tiene más de 2 % de agua o de 0,5 % de CO₂: para la IUGS no es una roca sana y el nombre puede no valer.');
      else if (o.H2O == null && o.CO2 == null && r.ppc > 2.5) avisos.push(`La pérdida por calcinación es alta (${num(r.ppc)} %): la roca puede estar alterada y el nombre puede no valer.`);
      else if (o.H2O == null && o.CO2 == null && r.ppc == null) avisos.push('Sin agua, CO₂ ni pérdida por calcinación no puedo comprobar que esté sana.');
      if (principal.campo && p.v('MgO') > 12) avisos.push('Muy rica en magnesio: puede ser una roca ultramáfica o picrítica, que este diagrama no nombra bien.');
    } else if (principal.campo) {
      const q = de('pettijohn');
      if (/^Lutita/.test(nombre)) { if (!q.falta) { q.campo = null; q.cerca = []; q.texto = 'No se usa: Herron la sitúa entre las lutitas y este diagrama es solo para areniscas.'; } }
      else if (q.campo && q.campo.nombre !== nombre) { avisos.push(`Los dos diagramas no coinciden: ${nombre.toLowerCase()} según Herron y ${q.campo.nombre.toLowerCase()} según Pettijohn.`); nombre = `${nombre} o ${q.campo.nombre.toLowerCase()}`; }
      if (principal.calcarea) nombre += ' (calcárea)';
      avisos.push('La química no ve el tamaño de grano: confírmalo en la muestra.');
    }
    if (p.total > 102 || (p.total < 95 && !(tipo === 'carbonatada' && p.ppc == null && p.o.CO2 == null))) avisos.push(`El análisis suma ${num(p.total)} %: revisa que no falte ni sobre nada.`);
    return { nombre, razon, cerca, avisos, puntos, total: p.total, seco: p.seco };
  }
  /* Metamórfica: los diagramas de la roca de origen; la textura la pone quien ve la muestra */
  function clasificar(r, e) {
    if (r.bad && r.bad.length || r.fallo) return { nombre: SIN, razon: r.reason || 'Hay valores que no se pueden leer.', cerca: [], avisos: [], puntos: [], total: null };
    if (e.tipo !== 'metamorfica') return calcular(r, e.tipo);
    const c = calcular(r, e.origen);
    const marmol = e.origen === 'carbonatada' && (!e.textura || e.textura === 'masiva');
    if (c.nombre !== SIN) c.nombre = `${marmol ? 'Mármol' : TEXTURAS[e.textura || '']} con química de ${c.nombre[0].toLowerCase() + c.nombre.slice(1)}`;
    if (e.origen === 'carbonatada') c.avisos.unshift('La química no distingue un mármol de una caliza o una dolomía sin metamorfismo. En un mármol impuro, parte del calcio y del magnesio puede estar en silicatos.');
    else c.avisos.unshift((e.textura ? '' : 'Indica la textura: ') + (e.textura ? 'La' : 'la') + ' química no distingue, por ejemplo, un gneis de un granito. El nombre depende de que la roca de origen elegida sea correcta.');
    return c;
  }

  /* ---------- Ejemplos de control: análisis publicados ---------- */
  const EJEMPLOS = {
    volcanica: { fuente: 'Basalto BHVO-2 y andesita AGV-2: USGS (2022). Riolita RGM-1: Kon y otros (2015); su magnesio quedó sin medir. Basanita GA 48L: Massaferro y otros (2006). Tefrita EMH-34: Bergmanis y otros (2000). Traquita E12: Aydin y otros (2008). Traquidacita 83: Bachmann y otros (2002). Las cuatro últimas, tomadas del archivo de prueba de pyrolite.', filas: [
      ['Basalto BHVO-2', { SiO2: 49.6, TiO2: 2.731, Al2O3: 13.44, Fe2O3T: 12.39, MnO: 0.169, MgO: 7.257, CaO: 11.4, Na2O: 2.219, K2O: 0.513, P2O5: 0.2685 }],
      ['Andesita AGV-2', { SiO2: 59.14, TiO2: 1.051, Al2O3: 17.03, Fe2O3T: 6.78, MnO: 0.1004, MgO: 1.8, CaO: 5.15, Na2O: 4.204, K2O: 2.898, P2O5: 0.483 }],
      ['Riolita RGM-1', { SiO2: 73.7, TiO2: 0.278, Al2O3: 13.7, Fe2O3T: 1.84, MnO: 0.036, CaO: 1.13, Na2O: 4.11, K2O: 4.33, P2O5: 0.041 }],
      ['Basanita GA 48L', { SiO2: 45.34, TiO2: 2.17, Al2O3: 15.46, Fe2O3T: 12.01, MnO: 0.16, MgO: 8.04, CaO: 7.93, Na2O: 4.35, K2O: 2.31, P2O5: 0.64, LOI: 0.73 }],
      ['Tefrita EMH-34', { SiO2: 46.19, TiO2: 3.05, Al2O3: 17.83, Fe2O3T: 12.49, MnO: 0.19, MgO: 4, CaO: 8.33, Na2O: 5.19, K2O: 1.89, P2O5: 0.83, LOI: 0.61 }],
      ['Traquita E12', { SiO2: 58.92, TiO2: 0.47, Al2O3: 17.63, Fe2O3T: 4.11, MnO: 0.08, MgO: 1.36, CaO: 4.01, Na2O: 5.46, K2O: 5.32, P2O5: 0.22, LOI: 1.82 }],
      ['Traquidacita 83', { SiO2: 68.26, TiO2: 0.44, Al2O3: 15.38, Fe2O3T: 3.55, MnO: 0.09, MgO: 0.92, CaO: 2.91, Na2O: 3.92, K2O: 4.35, P2O5: 0.18, LOI: 1.72 }]] },
    plutonica: { fuente: 'Granito G-2: Abbey, en USGS Bulletin 1770. GSP-2: Kon y otros (2015); por su química cae en otro campo, y sirve para ver el límite del método.', filas: [
      ['Granito G-2', { SiO2: 69.19, TiO2: 0.5, Al2O3: 15.35, Fe2O3T: 2.67, MnO: 0.04, MgO: 0.77, CaO: 1.98, Na2O: 4.06, K2O: 4.52, P2O5: 0.14 }],
      ['GSP-2 (descrita como granodiorita)', { SiO2: 67, TiO2: 0.671, Al2O3: 14.9, Fe2O3T: 4.85, MnO: 0.042, MgO: 0.916, CaO: 1.99, Na2O: 2.78, K2O: 5.37, P2O5: 0.286 }]] },
    detritica: { fuente: 'Medias de Pettijohn (1963), USGS PP 440-S, con su hierro sumado como total. Fango marino MAG-1: Kon y otros (2015).', filas: [
      ['Arcosa media', { SiO2: 77.1, Al2O3: 8.7, Fe2O3T: 2.28, MgO: 0.5, CaO: 2.7, Na2O: 1.5, K2O: 2.8 }],
      ['Grauvaca media', { SiO2: 66.7, TiO2: 0.6, Al2O3: 13.5, Fe2O3T: 5.49, MnO: 0.1, MgO: 2.1, CaO: 2.5, Na2O: 2.9, K2O: 2, P2O5: 0.2, H2O: 3, CO2: 1.2 }],
      ['Fango marino MAG-1', { SiO2: 49.9, TiO2: 0.7, Al2O3: 16, Fe2O3T: 6.71, MnO: 0.096, MgO: 2.95, CaO: 1.27, Na2O: 3.84, K2O: 3.51, P2O5: 0.157 }]] },
    carbonatada: { fuente: 'Caliza JLs-1 y dolomía JDo-1: Imai y otros (1996), Servicio Geológico de Japón. Caliza NIST 1d y dolomía NIST 88b: tabla 111.5 del NIST.', filas: [
      ['Caliza JLs-1', { SiO2: 0.12, Al2O3: 0.0207, Fe2O3T: 0.0168, MnO: 0.00209, MgO: 0.606, CaO: 55.09, K2O: 0.00297, P2O5: 0.0295, CO2: 43.58 }],
      ['Caliza arcillosa NIST 1d', { SiO2: 4.08, Al2O3: 0.526, Fe2O3T: 0.3191, MgO: 0.301, CaO: 52.85, K2O: 0.1358, LOI: 41.57 }],
      ['Dolomía JDo-1', { SiO2: 0.216, Al2O3: 0.0174, Fe2O3T: 0.0208, MnO: 0.00657, MgO: 18.47, CaO: 33.96, K2O: 0.00232, P2O5: 0.0343, CO2: 46.5 }],
      ['Dolomía NIST 88b', { SiO2: 1.13, Al2O3: 0.336, Fe2O3T: 0.277, MnO: 0.016, MgO: 21.03, CaO: 29.95, K2O: 0.103, P2O5: 0.0044, LOI: 46.98 }]] }
  };
  function tablaEjemplo(tipo) {
    const f = EJEMPLOS[tipo].filas, k = [...new Set(f.flatMap(x => Object.keys(x[1])))];
    return [['Muestra'].concat(k)].concat(f.map(([n, o]) => [n].concat(k.map(q => (o[q] == null ? '' : o[q])))));
  }
  return { DIAG, TIPOS, TEXTURAS, EJEMPLOS, clasificar, tablaEjemplo, SIN, tern, util: { enTern, preparar, faltan, campoEn, vecinos, num, MOL, SIN } };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = ROCA;
