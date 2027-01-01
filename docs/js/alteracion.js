'use strict';
/* MineralID · alteración hidrotermal a partir de la química de la roca. Solo cálculos: la pantalla está en pantalla_roca.js.
   Posición de los minerales: calculada de su fórmula. Límites de K/Al: propuesta de MineralID a partir de varias fuentes, con zonas de duda (ver cada diagrama),
   salvo la caja AI-CCPI (Large y otros, 2001), el diagrama de andesitas (Barker y otros, 2019), el límite de la albita (Na/Al 0,75; Ouedraogo y otros, 2026)
   y los campos del AIOCG (Montreuil y otros, 2013, con las coordenadas de pyrolite).
   El hierro se usa todo como FeO solo para calcular los índices: los datos del usuario no cambian. */
const ALTERACION = (() => {
  const { preparar, faltan, campoEn, vecinos, num, MOL, SIN, enTern } = ROCA.util, { tern } = ROCA;

  /* ---------- Posición de los minerales ---------- */
  const FORMULAS = {                                                 /* moles de óxido por fórmula */
    'Feldespato K': { K2O: 0.5, Al2O3: 0.5 }, Albita: { Na2O: 0.5, Al2O3: 0.5 }, Anortita: { CaO: 1, Al2O3: 1 },
    Moscovita: { K2O: 0.5, Al2O3: 1.5 }, Alunita: { K2O: 0.5, Al2O3: 1.5, SO3: 2 }, Flogopita: { K2O: 0.5, MgO: 3, Al2O3: 0.5 },
    Caolinita: { Al2O3: 1 }, Pirofilita: { Al2O3: 1 }, Clinocloro: { MgO: 5, Al2O3: 1 }
  };
  /* dx: aparta el nombre hacia la derecha si tapa el código de un campo */
  const nodo = (m, t, f) => { const o = FORMULAS[m], g = k => o[k] || 0, al = 2 * g('Al2O3'), k = 2 * g('K2O') / al, na = 2 * g('Na2O') / al; return Object.assign({ t }, f(k, na, g('CaO') / al)); };
  const mol3 = (m, f) => { const o = FORMULAS[m], g = k => o[k] || 0, [a, izq, dcha] = f(g), s = a + izq + dcha; return [100 * a / s, 100 * dcha / s]; };   /* mineral en un triángulo: arriba y derecha */
  const enNak = (k, na) => ({ x: na, y: k }), enCanak = (k, na, ca) => ({ x: 2 * ca + na + k, y: k });

  /* ---------- Diagramas ---------- */
  const MOSC = 1 / 3 + 0.002;                                         /* K/Al de la moscovita pura (0,33), con un pelo de margen para que caiga dentro */
  const DUDA = ['KS', 'SA', 'P'];                                     /* zonas donde la app no elige */
  const N = { KS: 'Duda: sericítica o potásica', SA: 'Duda: argílica o sericítica', Kp: 'Potásica parcial', P: 'Duda: alteración parcial o roca fresca', K: 'Potásica', S: 'Sericítica', A: 'Argílica o clorítica', Ab: 'Albítica', F: 'Roca fresca, propilítica o poco alterada' };
  const c = (cod, nombre, poly, et) => ({ cod, nombre, poly, et });   /* et: dónde escribir el código, si el centro queda mal */
  const KAL = 'MineralID propone estos límites a partir de varias fuentes: no están publicados como conjunto. K/Al: 0,20, Kiray y Cengiz (2024); 0,25, Large (2025); 0,33, la moscovita pura; 0,40, criterio de la app, apoyado en el máximo de la monzonita poco alterada de Large (2025)';
  const LARGE = 'Según Large (2025), en los pórfidos de cobre no hay unos límites que valgan para todos los yacimientos: cambian con la roca original, los fluidos y la composición de las micas';
  const l10 = Math.log10, cl = (cod, nombre, poly) => c(cod, nombre, poly.map(p => p.map(l10)));
  const DIAG = {
    nak: {
      titulo: 'K/Al – Na/Al', x: [0, 1.4, 0.2, 'Na/Al (molar)'], y: [0, 1.2, 0.2, 'K/Al (molar)'], pide: ['Al2O3', 'K2O', 'Na2O'],
      campos: [
        c('K', N.K, [[-0.01, 0.4], [-0.01, 1.2], [0.1, 1.2], [0.1, 0.4]]), c('KS', N.KS, [[-0.01, MOSC], [-0.01, 0.4], [0.1, 0.4], [0.1, MOSC]]),
        c('S', N.S, [[-0.01, 0.25], [-0.01, MOSC], [0.1, MOSC], [0.1, 0.25]]), c('SA', N.SA, [[-0.01, 0.2], [-0.01, 0.25], [0.1, 0.25], [0.1, 0.2]]),
        c('A', N.A, [[-0.01, -0.01], [-0.01, 0.2], [0.1, 0.2], [0.1, -0.01]]), c('Kp', N.Kp, [[0.1, 0.4], [0.1, 1.2], [0.25, 1.2], [0.25, 0.4]]),
        c('P', N.P, [[0.1, -0.01], [0.1, 0.4], [0.25, 0.4], [0.25, -0.01]]), c('F', N.F, [[0.25, -0.01], [0.25, 1.2], [0.75, 1.2], [0.75, -0.01]]),
        c('Ab', N.Ab, [[0.75, -0.01], [0.75, 1.2], [1.4, 1.2], [1.4, -0.01]])],
      nodos: [nodo('Feldespato K', 'Feld. K, biotita', enNak), Object.assign(nodo('Moscovita', 'Moscovita', enNak), { dx: 18 }), nodo('Caolinita', 'Arcillas, clorita', enNak), nodo('Albita', 'Albita', enNak)], nota: `${LARGE}.`,
      limites: `${KAL}. Na/Al: 0,10 y 0,25, Barker y otros (2019), en andesitas; 0,75, Ouedraogo y otros (2026)`,
      fuente: 'Davies y Whitehead (2006); usado en pórfidos por Halley y otros (2015)'
    },
    /* Único juego de límites de K/Al y Na/Al publicado con números. En el artículo «0.0.025» es una errata: el intervalo vecino empieza en 0,025 */
    waihi: {
      titulo: 'K/Al – Na/Al en andesitas', x: [0, 0.6, 0.1, 'Na/Al (molar)'], y: [0, 1.2, 0.2, 'K/Al (molar)'], pide: ['Al2O3', 'K2O', 'Na2O'],
      campos: [
        c('Ad', 'Domina la adularia', [[-0.01, 0.275], [-0.01, 99], [0.1, 99], [0.1, 0.275]], [0.05, 0.62]), c('Ap', 'Con adularia', [[0.1, 0.275], [0.1, 99], [99, 99], [99, 0.275]], [0.35, 0.6]),
        c('I', 'Domina la illita', [[-0.01, 0.225], [-0.01, 0.275], [0.1, 0.275], [0.1, 0.225]], [0.075, 0.236]), c('IE', 'Illita-esmectita', [[-0.01, 0.1], [-0.01, 0.225], [0.025, 0.225], [0.025, 0.1]], [0.013, 0.15]),
        c('E', 'Domina la esmectita', [[-0.01, -0.01], [-0.01, 0.1], [0.025, 0.1], [0.025, -0.01]], [0.013, 0.05]), c('M', 'Arcillas, alteración moderada', [[0.025, -0.01], [0.025, 0.225], [0.1, 0.225], [0.1, 0.275], [0.25, 0.275], [0.25, -0.01]], [0.15, 0.13]),
        c('P', 'Poco alterada', [[0.25, -0.01], [0.25, 0.275], [99, 0.275], [99, -0.01]], [0.42, 0.13])],
      nota: 'Solo para andesitas y otras rocas que no tenían feldespato potásico antes de alterarse. En granitos y riolitas no vale.',
      limites: 'Límites publicados, medidos en las andesitas de Waihi (Nueva Zelanda)', fuente: 'Barker y otros (2019)'
    },
    canak: {
      titulo: 'K/Al – (2Ca + Na + K)/Al', x: [0, 2, 0.4, '(2Ca + Na + K)/Al (molar)'], y: [0, 1.2, 0.2, 'K/Al (molar)'], pide: ['Al2O3', 'K2O', 'Na2O', 'CaO'],
      campos: [
        c('K', N.K, [[0.38, 0.4], [1.18, 1.2], [1.2 / 0.7, 1.2], [0.4 / 0.7, 0.4]]), c('KS', N.KS, [[MOSC - 0.02, MOSC], [0.38, 0.4], [0.6, 0.4], [0.6, MOSC]]),
        c('S', N.S, [[0.23, 0.25], [MOSC - 0.02, MOSC], [0.6, MOSC], [0.6, 0.25]]), c('SA', N.SA, [[0.18, 0.2], [0.23, 0.25], [0.6, 0.25], [0.6, 0.2]]),
        c('A', N.A, [[-0.02, -0.01], [-0.02, 0], [0.18, 0.2], [0.6, 0.2], [0.6, -0.01]]),
        c('P', N.P, [[0.6, -0.01], [0.6, 0.4], [0.4 / 0.7, 0.4], [0.95, 0.665], [0.95, -0.01]]), c('F', N.F, [[0.95, -0.01], [0.95, 0.665], [1.2 / 0.7, 1.2], [99, 1.2], [99, -0.01]])],
      nodos: [nodo('Feldespato K', 'Feld. K, biotita', enCanak), Object.assign(nodo('Moscovita', 'Moscovita', enCanak), { dx: 38 }), nodo('Caolinita', 'Arcillas, clorita', enCanak), nodo('Anortita', 'Plagioclasa', enCanak)], nota: `${LARGE}.`,
      limites: `${KAL}. (2Ca + Na + K)/Al: 0,60 y el borde inclinado de la potásica, criterio de la app; 0,95, Booden y otros (2011), citado por du Bray (2017)`, fuente: 'Warren y otros (2007)'
    },
    caja: {
      titulo: 'Caja de alteración AI – CCPI', x: [0, 100, 20, 'AI: índice de alteración'], y: [0, 100, 20, 'CCPI: índice clorita-carbonato-pirita'], pide: ['MgO', 'CaO', 'Na2O', 'K2O', 'Fe'], hierro: 'FeO',
      campos: [
        c('F', 'Volcánica poco alterada', [[20, 15], [20, 85], [65, 85], [65, 15]]), c('Sd', 'Sericítica débil', [[65, 25], [65, 50], [85, 50], [85, 25]]),
        c('SC', 'Sericítica y clorítica intensa', [[85, 25], [85, 85], [101, 85], [101, 25]], [90, 60]), c('Cl', 'Clorítica', [[85, 85], [85, 101], [101, 101], [101, 85]], [96, 87]),
        c('CS', 'Con carbonato, sericita o clorita', [[65, 50], [65, 85], [30, 85], [30, 90], [85, 90], [85, 50]], [75, 68]), c('CD', 'Clorita y dolomita', [[30, 95], [30, 101], [80, 101], [80, 95]], [67, 96.5]),
        /* Dos zonas con el mismo nombre, unidas por una línea sin anchura sobre AI = 85 */
        c('H', 'Hidrotermal, sin más detalle', [[-1, 101], [20, 80], [20, 85], [30, 85], [30, 90], [85, 90], [85, 25], [75, 25], [101, -1], [101, 25], [85, 25], [85, 90], [85, 101], [80, 101], [80, 95], [30, 95], [30, 101]], [20, 90]),
        c('D', 'Diagenética (albita, feldespato K, calcita o epidota)', [[-1, -1], [-1, 101], [20, 80], [20, 15], [65, 15], [65, 25], [75, 25], [101, -1]], [10, 45])],
      lineas: [{ de: [0, 100], a: [100, 0] }],
      nodos: [{ x: 0, y: 0, t: 'Albita' }, { x: 100, y: 0, t: 'Feld. K' }, { x: 100, y: 25, t: 'Sericita' }, { x: 100, y: 100, t: 'Clorita, pirita' }, { x: 41.9, y: 100, t: 'Dolomita' }, { x: 0, y: 100, t: 'Calcita, epidota' }],
      limites: 'Todos los límites son de Large y otros (2001), sobre todo de Rosebery (Tasmania), en riolitas. La diagonal separa lo hidrotermal (arriba) de lo diagenético (abajo). Las rocas frescas ocupan solo una parte de la caja: CCPI de 15 a 45 en riolitas y de 40 a 85 en andesitas', fuente: 'Large y otros (2001)'
    },
    carb: { titulo: 'Índice de carbonatación', pide: ['CO2', 'CaO', 'MgO', 'Fe'], hierro: 'FeO', limites: 'Cortes publicados: 0,15 y 0,5, medidos en areniscas y lutitas con oro de Victoria (Australia). En otras rocas son solo una guía', fuente: 'Kishida y Kerrich (1987); cortes de Arne y otros (2008)' },
    /* Sin campos: no hay límites publicados con coordenadas. Solo se marcan los minerales, calculados de su fórmula */
    mgk: {
      titulo: 'Mg/Al – K/Al', x: [0, 1.2, 0.2, 'K/Al (molar)'], y: [0, 3, 0.5, 'Mg/Al (molar)'], pide: ['Al2O3', 'K2O', 'MgO'], campos: [],
      nodos: [['Caolinita', 'Arcillas'], ['Moscovita', 'Moscovita'], ['Feldespato K', 'Feld. K'], ['Clinocloro', 'Clorita magnésica'], ['Flogopita', 'Biotita magnésica']].map(([m, t]) => ({ t, x: (FORMULAS[m].K2O || 0) / FORMULAS[m].Al2O3, y: (FORMULAS[m].MgO || 0) / (2 * FORMULAS[m].Al2O3) })),
      nota: 'Separa la clorita (arriba) de la moscovita y las arcillas (abajo). La plagioclasa cae con las arcillas. La clorita y la biotita con hierro caen más abajo que las magnésicas.', fuente: 'Davies y Whitehead (2006)'
    },
    spitz: { titulo: 'Índice de Spitz-Darling', pide: ['Al2O3', 'Na2O'], fuente: 'Spitz y Darling (1978); umbral de Piercey y otros (2014) para riolitas' },
    acnk: Object.assign({}, ROCA.DIAG.cia, { nota: 'La roca fresca queda cerca de la línea de los feldespatos y sube al meteorizarse.', fuente: 'Nesbitt y Young (1982, 1984), con el calcio corregido por el apatito y los carbonatos' }),
    acnkfm: {
      titulo: 'A – CNK – FM', campos: [], ternario: ['CaO* + Na₂O + K₂O', 'Al₂O₃', 'FeO total + MgO'], unidad: 'En moles.', pide: ['Al2O3', 'CaO', 'Na2O', 'K2O', 'Fe', 'MgO'], hierro: 'FeO',
      nodos: [['Albita', 'Feldespatos'], ['Moscovita', 'Moscovita, illita'], ['Caolinita', 'Caolinita'], ['Clinocloro', 'Clorita magnésica'], ['Flogopita', 'Biotita magnésica']].map(([m, t]) => enTern(...mol3(m, g => [g('Al2O3'), g('CaO') + g('Na2O') + g('K2O'), g('MgO')]), t)),
      fuente: 'Nesbitt y Young (1989)'
    },
    saf: {
      titulo: 'SAF, con el índice de laterización', campos: [], ternario: ['Al₂O₃', 'SiO₂', 'Fe₂O₃ total'], unidad: 'En % en peso.', pide: ['SiO2', 'Al2O3', 'Fe'], hierro: 'Fe₂O₃',
      nodos: [enTern(100 * 2 * MOL.SiO2 / (2 * MOL.SiO2 + MOL.Al2O3), 0, 'Caolinita'), enTern(100, 0, 'Cuarzo'), enTern(0, 0, 'Gibbsita'), enTern(0, 100, 'Hematites, goethita')],
      nota: 'Al laterizarse, la roca pierde sílice y el punto baja. No dibujo límites: dependen de la roca madre.', fuente: 'Babechuk y otros (2014)'
    },
    mfw: {
      titulo: 'MFW', campos: [], ternario: ['M', 'W', 'F'], unidad: 'M: roca madre básica. F: roca madre ácida. W: meteorizada.', pide: ['SiO2', 'TiO2', 'Al2O3', 'Fe', 'MgO', 'CaO', 'Na2O', 'K2O'], hierro: 'Fe₂O₃', log: true,
      nota: 'Cuanto más arriba, más meteorizada, sea cual sea la roca madre. No tiene límites publicados.', fuente: 'Ohta y Arai (2007)'
    },
    aaai: { titulo: 'Índice de argílica avanzada (AAAI)', pide: ['SiO2', 'MgO', 'CaO', 'Na2O'], fuente: 'Williams y Davidson (2004)' },
    aiocg: {
      titulo: 'AIOCG', x: [0, 1, 0.2, '(2Ca + 5Fe + 2Mn)/(2Ca + 5Fe + 2Mn + Mg + Si) (molar)'], y: [0, 1, 0.2, 'K/(K + Na + 0,5Ca) (molar)'], pide: ['SiO2', 'Fe', 'MnO', 'MgO', 'CaO', 'Na2O', 'K2O'], hierro: 'FeO',
      campos: [
        c('K', 'Potásica', [[-0.01, 1.01], [0.1699, 1.01], [0.1801, 0.6024], [0.085, 0.58], [0.0652, 0.5499], [0.0751, 0.4798], [-0.01, 0.4798]]),
        c('K-Na', 'Entre potásica y sódica', [[-0.01, 0.4798], [-0.01, 0.2999], [0.2399, 0.2999], [0.0901, 0.4348], [0.0751, 0.4798]]),
        c('Na', 'Sódica', [[-0.01, 0.2999], [0.2399, 0.2999], [0.2399, 0.08], [0.26, -0.01], [-0.01, -0.01]]),
        c('D', 'Poco alterada o con alteración calcio-férrica débil', [[0.0901, 0.4348], [0.2399, 0.2999], [0.3401, 0.2001], [0.365, 0.1789], [0.4801, 0.3601], [0.3299, 0.5499], [0.3252, 0.5516], [0.19, 0.6049], [0.1801, 0.6024], [0.085, 0.58], [0.0652, 0.5499], [0.0751, 0.4798]]),
        c('P', 'Poco alterada', [[0.4801, 0.3601], [0.365, 0.1789], [0.4852, 0.0753], [0.5701, 0.1101], [0.58, 0.135], [0.5701, 0.1802], [0.55, 0.25], [0.5199, 0.2902]]),
        c('NCF', 'Sódico-calcio-férrica', [[0.2399, 0.2999], [0.2399, 0.08], [0.26, -0.01], [0.6799, -0.01], [0.6599, 0.1202], [0.6049, 0.1903], [0.58, 0.2902], [0.5199, 0.2902], [0.55, 0.25], [0.5701, 0.1802], [0.58, 0.135], [0.5701, 0.1101], [0.4852, 0.0753], [0.3401, 0.2001]], [0.37, 0.08]),
        c('K-KF', 'Entre potásica y potásico-férrica', [[0.1699, 1.01], [0.1801, 0.6024], [0.19, 0.6049], [0.3252, 0.5516], [0.3299, 0.6802], [0.3201, 1.01]]),
        c('KF', 'Potásico-férrica', [[0.3201, 1.01], [0.3299, 0.6802], [0.3252, 0.5516], [0.3299, 0.5499], [0.7198, 0.5499], [0.7099, 0.8097], [0.6799, 0.8998], [0.6799, 1.01]]),
        c('CKF', 'Calco-potásico-férrica', [[0.3299, 0.5499], [0.4801, 0.3601], [0.5199, 0.2902], [0.58, 0.2902], [0.7302, 0.2902], [0.7198, 0.5499]]),
        c('CF', 'Calcio-férrica', [[0.58, 0.2902], [0.6049, 0.1903], [0.6599, 0.1202], [0.6799, -0.01], [0.7601, -0.01], [0.7333, 0.1747], [0.7302, 0.2902]]),
        c('CF+', 'Calcio-férrica rica en hierro', [[0.7302, 0.2902], [0.7333, 0.1747], [0.7601, -0.01], [1.01, -0.01], [1.01, 0.2902]]),
        c('CKF+', 'Calco-potásico-férrica rica en hierro', [[0.7198, 0.5499], [0.7302, 0.2902], [1.01, 0.2902], [1.01, 0.5499]]),
        c('KF+', 'Potásico-férrica rica en hierro', [[0.6799, 1.01], [0.6799, 0.8998], [0.7099, 0.8097], [0.7198, 0.5499], [1.01, 0.5499], [1.01, 1.01]])],
      nodos: [{ x: 0, y: 0, t: 'Albita' }, { x: 0, y: 1, t: 'Feld. K' }, { x: 0.64, y: 0, t: 'Actinolita' }, { x: 0.83, y: 1, t: 'Biotita con hierro' }, { x: 1, y: 0, t: 'Magnetita' }],
      fuente: 'Montreuil y otros (2013); coordenadas de pyrolite'
    },
    qf: {
      titulo: 'Q′ – F′', campos: [], x: [-400, 400, 200, 'F′ = K − Na'], y: [-100, 600, 100, 'Q′ = Si/3 − (K + Na)'], unidad: 'En milimoles por cada 100 g de roca.', pide: ['SiO2', 'Na2O', 'K2O'],
      nodos: [{ x: 0, y: 1e5 / 60.084 / 3, t: 'Cuarzo' }, { x: 0, y: 2e5 / 258.16 / 3, t: 'Caolinita', abajo: true }, { x: -1e5 / 262.22, y: 0, t: 'Albita' }, { x: 1e5 / 278.33, y: 0, t: 'Feld. K' }, { x: 1e5 / 398.3, y: 0, t: 'Moscovita', abajo: true }],
      nota: 'Al convertirse en greisen, el granito pierde albita: el punto va de la izquierda a la derecha y hacia arriba. No tiene límites publicados.', fuente: 'Cathelineau y Kahou (2024), modificado de Debon y Le Fort'
    },
    manto: {
      titulo: 'MgO/SiO₂ – Al₂O₃/SiO₂', campos: [], x: [0, 0.1, 0.02, 'Al₂O₃/SiO₂ (en peso)'], y: [0.4, 1.4, 0.2, 'MgO/SiO₂ (en peso)'], pide: ['SiO2', 'Al2O3', 'MgO'],
      lineas: [{ de: [0, 1.166], a: [0.1, 0.8131] }], limites: 'Margen publicado: 0,05 alrededor de la línea; hasta 0,11, alteración débil',
      nodos: [{ x: 0, y: 2 * 40.304 / 60.084, t: 'Olivino magnésico' }, { x: 0, y: 1.5 * 40.304 / 60.084, t: 'Serpentina' }, { x: 0, y: 40.304 / 60.084, t: 'Enstatita' }, { x: 0, y: 0.75 * 40.304 / 60.084, t: 'Talco' }],
      nota: 'La línea es la de las rocas del manto sin alterar. Otros autores la sitúan algo más arriba o más abajo. Solo vale para peridotitas y serpentinitas.', fuente: 'Paulick y otros (2006); línea y margen de Liu y otros (2024)'
    },
    metales: { titulo: 'Índice de metales SEDEX', pide: [], metales: ['Zn', 'Pb'], limites: 'Umbral publicado: 10 000 ppm', fuente: 'Large y McGoldrick (1998)' },
    ai3: { titulo: 'Índice de alteración SEDEX (AI Mark 3)', pide: ['Fe', 'MnO', 'MgO', 'Al2O3'], limites: 'Umbral publicado: 30. Todo el hierro cuenta como FeO', fuente: 'Large y otros (2000)' },
    mnod: { titulo: 'Manganeso en la dolomita (MnOd)', pide: ['MnO', 'CaO'], limites: 'Umbral publicado: 1. Supone que todo el calcio y el manganeso están en dolomita', fuente: 'Large y McGoldrick (1998)' },
    /* Qué roca volcánica era. Ejes logarítmicos: las coordenadas van en log10. Límites de Pearce (1996) según GCDkit 5.0; el original no se ha podido consultar */
    nby: {
      titulo: 'Zr/Ti – Nb/Y', log10: 'xy', x: [-2, l10(50), 1, 'Nb/Y (en ppm)'], y: [-3, l10(2), 1, 'Zr/Ti (en ppm)'], pide: [], trazas: ['Nb', 'Y', 'Zr', 'Ti'],
      campos: [
        cl('B', 'Basalto', [[0.01, 0.001], [0.67, 0.001], [0.67, 0.024], [0.01, 0.0076]]), cl('BA', 'Basalto alcalino', [[0.67, 0.001], [2.81, 0.001], [2.81, 0.0355], [0.67, 0.024]]),
        cl('Fo', 'Foidita', [[2.81, 0.001], [50, 0.001], [50, 0.0781], [2.81, 0.0355]]), cl('A', 'Andesita o andesita basáltica', [[0.01, 0.0076], [0.67, 0.024], [0.67, 0.082], [0.01, 0.026]]),
        cl('TA', 'Traquiandesita', [[0.67, 0.024], [2.81, 0.0355], [2.81, 0.12], [0.67, 0.082]]), cl('TF', 'Tefrifonolita', [[2.81, 0.0355], [50, 0.0781], [50, 0.2663], [2.81, 0.12]]),
        cl('R', 'Riolita o dacita', [[0.01, 0.026], [0.67, 0.082], [0.67, 0.2], [0.065, 2], [0.01, 2]]), cl('T', 'Traquita', [[0.67, 0.082], [2.81, 0.12], [2.81, 0.99], [0.67, 0.2]]),
        cl('F', 'Fonolita', [[2.81, 0.12], [50, 0.2663], [50, 2], [5.52, 2], [2.81, 0.99]]), cl('RA', 'Riolita alcalina', [[0.065, 2], [0.67, 0.2], [2.81, 0.99], [5.52, 2]])],
      nota: 'Ejes logarítmicos. Solo para rocas volcánicas. Algunos artículos rotulan el eje vertical como Zr/TiO₂: aquí es Zr/Ti, que es como encajan los límites.',
      limites: 'Límites de Pearce (1996) tal como los trae el programa GCDkit: no he podido consultar el artículo original. Otra versión publicada (Németh y otros, 2022) pone los dos límites verticales algo más a la derecha; entre una y otra, la app avisa de la duda',
      fuente: 'Winchester y Floyd (1977), modificado por Pearce (1996)'
    },
    coth: {
      titulo: 'Co – Th', log10: 'y', inverso: true, x: [0, 70, 10, 'Co (ppm)'], y: [-2, 2, 1, 'Th (ppm)'], pide: [], trazas: ['Co', 'Th'],
      campos: [
        c('TH', 'Serie toleítica', [[70, -2], [0, -2], [0, l10(1.35)], [70, l10(0.245)]], [55, -1.35]), c('CA', 'Serie calcoalcalina', [[70, l10(0.245)], [0, l10(1.35)], [0, l10(9)], [70, l10(2.2)]], [55, -0.05]),
        c('HK', 'Serie calcoalcalina alta en K o shoshonítica', [[70, l10(2.2)], [0, l10(9)], [0, 2], [70, 2]], [55, 1.3])],
      lineas: [{ de: [38.4, -2], a: [24, 2] }, { de: [23, -2], a: [7, 2] }], rotulos: [{ x: 50, y: -1.85, t: 'Basalto' }, { x: 29, y: -1.85, t: 'Andesita' }, { x: 9, y: -1.85, t: 'Dacita o riolita' }],
      nota: 'El cobalto va al revés: de más, a la izquierda, a menos, a la derecha. Solo para lavas de arcos volcánicos. En la zona de la dacita y la riolita también caen latitas y traquitas.',
      limites: 'Límites publicados, comprobados en el artículo', fuente: 'Hastie y otros (2007)'
    }
  };

  /* min: qué minerales puede haber detrás de cada campo en ese ambiente */
  const MIN = { K: 'feldespato potásico o biotita', S: 'moscovita o illita', A: 'caolinita, pirofilita, esmectita o clorita', Ab: 'albita' };
  const TIPOS = {
    porfido: { nombre: 'Pórfido', diagramas: ['nak', 'mgk'], min: MIN },
    baja: { nombre: 'Epitermal de baja sulfuración', diagramas: ['canak', 'nak', 'waihi'], min: Object.assign({}, MIN, { K: 'adularia' }) },
    alta: { nombre: 'Epitermal de alta sulfuración', diagramas: ['canak', 'nak', 'aaai'], min: Object.assign({}, MIN, { S: 'moscovita, illita o alunita', A: 'caolinita, dickita, pirofilita, esmectita o clorita' }) },
    mesotermal: { nombre: 'Mesotermal (oro orogénico)', diagramas: ['nak', 'carb'], min: MIN },
    sulfuros: { nombre: 'Sulfuros masivos volcanogénicos', diagramas: ['caja', 'mgk', 'spitz'], min: {} },
    iocg: { nombre: 'IOCG', diagramas: ['aiocg'], min: {} },
    greisen: { nombre: 'Greisen', diagramas: ['qf'], min: {} },
    sedex: { nombre: 'SEDEX', diagramas: ['metales', 'ai3', 'mnod'], min: {} },
    peridotita: { nombre: 'Peridotita o serpentinita', diagramas: ['manto'], min: {} },
    protolito: { nombre: 'Volcánica: saber qué roca era', diagramas: ['nby', 'coth'], min: {} },
    nose: { nombre: 'No lo sé', diagramas: ['nak', 'canak', 'caja', 'carb', 'mgk'], min: Object.assign({}, MIN, { K: 'feldespato potásico, adularia o biotita', S: 'moscovita, illita o alunita' }) },
    meteorizacion: { nombre: 'Meteorización', diagramas: ['acnk', 'acnkfm', 'saf', 'mfw'], min: {} }
  };

  /* ---------- Cálculo ---------- */
  const indices = p => { const al = 2 * p.mol('Al2O3'), k = 2 * p.mol('K2O') / al, na = 2 * p.mol('Na2O') / al; return { k, na, t: 2 * p.mol('CaO') / al + na + k }; };
  const FUERA = 'El punto cae fuera de los campos del diagrama.';
  const CALC = {
    nak(d, p, amb) {
      if (!p.o.Al2O3) return { texto: 'Sin aluminio no se puede calcular.' };
      const { k, na } = indices(p), q = campoEn(d.campos, na, k);
      return { x: na, y: k, campo: q, cerca: vecinos(d.campos, na, k, 0.02, 0.02).filter(z => q && ![q, z].some(w => DUDA.includes(w.cod))), valor: `${amb === 'mesotermal' ? `3K/Al ${num(3 * k, 2)} · (3K + Na)/Al ${num(3 * k + na, 2)}` : `K/Al ${num(k, 2)}`} · Na/Al ${num(na, 2)}`, texto: q ? '' : FUERA };
    },
    waihi(d, p) {
      if (!p.o.Al2O3) return { texto: 'Sin aluminio no se puede calcular.' };
      const { k, na } = indices(p);
      return { x: na, y: k, campo: campoEn(d.campos, na, k), cerca: [], valor: `K/Al ${num(k, 2)} · Na/Al ${num(na, 2)}`, texto: `Solo vale si la roca original era una andesita u otra sin feldespato potásico.${k > 0.275 && k <= 0.33 ? ' Hasta 0,33 en K/Al también puede ser solo illita o moscovita.' : ''}` };
    },
    canak(d, p) {
      if (!p.o.Al2O3) return { texto: 'Sin aluminio no se puede calcular.' };
      const { k, t } = indices(p), q = campoEn(d.campos, t, k);
      return { x: t, y: k, campo: q, cerca: vecinos(d.campos, t, k, 0.02, 0.02).filter(z => q && ![q, z].some(w => DUDA.includes(w.cod))), valor: `K/Al ${num(k, 2)} · (2Ca + Na + K)/Al ${num(t, 2)}`, texto: q ? '' : FUERA };
    },
    caja(d, p) {
      const o = p.o, a = o.MgO + o.K2O + o.Na2O + o.CaO, b = p.feo + o.MgO + o.Na2O + o.K2O;
      if (!a || !b) return { texto: 'Sin datos para situar el punto.' };
      const x = 100 * (o.MgO + o.K2O) / a, y = 100 * (p.feo + o.MgO) / b;
      return { x, y, campo: campoEn(d.campos, x, y), cerca: vecinos(d.campos, x, y, 2, 2), valor: `AI ${num(x, 0)} · CCPI ${num(y, 0)}` };
    },
    carb(d, p) {
      const s = p.mol('CaO') + p.mol('MgO') + p.feo / MOL.FeO;
      if (!s) return { texto: 'Sin calcio, magnesio ni hierro no se puede calcular.' };
      const v = p.mol('CO2') / s;
      return { carb: v, valor: `CO₂/(Ca + Mg + Fe) ${num(v, 2)}`, texto: v > 0.5 ? 'Carbonatación intensa: supera 0,5, como la roca a menos de 35 m de las estructuras con oro en Ballarat East.' : v > 0.15 ? 'Con carbonatación: supera 0,15, como el halo de carbonatos alrededor del oro en Victoria.' : 'Poca carbonatación: no supera 0,15.' };
    },
    mgk(d, p) {
      if (!p.o.Al2O3) return { texto: 'Sin aluminio no se puede calcular.' };
      const al = 2 * p.mol('Al2O3'), x = 2 * p.mol('K2O') / al, y = p.mol('MgO') / al;
      return { x, y, valor: `Mg/Al ${num(y, 2)} · K/Al ${num(x, 2)}` };
    },
    spitz(d, p) {
      const { Al2O3: al, Na2O: na } = p.o;
      if (!al) return { texto: 'Sin aluminio no se puede calcular.' };
      const fuerte = na < 0.5 && al > 30 * na;
      return { fuerte, valor: `Al₂O₃/Na₂O ${na ? num(al / na, na && al / na < 10 ? 1 : 0) : '> 30 (sin sodio medible)'}`, texto: fuerte ? 'Pérdida fuerte de sodio: el índice pasa de 30 y hay menos de 0,5 % de Na₂O.' : 'No llega al umbral publicado de pérdida fuerte de sodio (índice mayor de 30 y Na₂O menor de 0,5 %).' };
    },
    /* Aquí el calcio no se limita al sodio: al meteorizarse el sodio se va antes, y el límite falsearía el índice */
    acnk(d, p) {
      const { al, ca, na, k } = met(p), s = al + ca + na + k;
      if (!al) return { texto: 'Sin aluminio no se puede calcular.' };
      const v = 100 * al / s, [x, y] = tern(v, 100 * k / s);
      return { x, y, cia: v, valor: `CIA ${num(v, 0)}` };
    },
    acnkfm(d, p) {
      const { al, ca, na, k } = met(p), fm = p.feo / MOL.FeO + p.mol('MgO'), s = al + ca + na + k + fm;
      if (!s) return { texto: 'Sin datos para situar el punto.' };
      const [x, y] = tern(100 * al / s, 100 * fm / s);
      return { x, y, valor: `A ${num(100 * al / s, 0)} · CNK ${num(100 * (ca + na + k) / s, 0)} · FM ${num(100 * fm / s, 0)}` };
    },
    saf(d, p) {
      const f = p.feo / 0.8998, s = p.o.SiO2 + p.o.Al2O3 + f;
      if (!s) return { texto: 'Sin datos para situar el punto.' };
      const v = 100 * (p.o.Al2O3 + f) / s, [x, y] = tern(100 - v, 100 * f / s);
      return { x, y, iol: v, valor: `IOL ${num(v, 0)}` };
    },
    mfw(d, p) {
      const ca = met(p).ca * MOL.CaO, o = p.o;
      if (!(ca > 0)) return { texto: 'Todo el calcio está en apatito o carbonatos: sin calcio en silicatos no se puede calcular.' };
      const l = [o.SiO2, o.TiO2, o.Al2O3, p.feo / 0.8998, o.MgO, ca, o.Na2O, o.K2O].map(Math.log);
      const [m, f, w] = MFW.map(c => Math.exp(l.reduce((t, v, i) => t + v * c[i], c[8]))), s = m + f + w, [x, y] = tern(100 * w / s, 100 * f / s);
      return { x, y, w: 100 * w / s, valor: `M ${num(100 * m / s, 0)} · F ${num(100 * f / s, 0)} · W ${num(100 * w / s, 0)}` };
    },
    aaai(d, p) {
      const { SiO2: s, MgO, CaO, Na2O } = p.o;
      if (!s) return { texto: 'Sin sílice no se puede calcular.' };
      const v = 100 * s / (s + 10 * (MgO + CaO + Na2O));
      return { v, valor: `AAAI ${num(v, 0)}`, texto: 'Va de 0 a 100 y sube cuando la roca pierde magnesio, calcio y sodio. Una riolita fresca ya parte de un valor alto: compárala con una muestra sana.' };
    },
    aiocg(d, p) {
      const a = 2 * p.mol('CaO') + 5 * p.feo / MOL.FeO + 2 * p.mol('MnO'), b = a + p.mol('MgO') + p.mol('SiO2'), k = 2 * p.mol('K2O'), t = k + 2 * p.mol('Na2O') + 0.5 * p.mol('CaO');
      if (!b || !t) return { texto: 'Sin calcio, sodio ni potasio no se puede situar el punto.' };
      const x = a / b, y = k / t, q = campoEn(d.campos, x, y);
      return { x, y, campo: q, cerca: vecinos(d.campos, x, y, 0.02, 0.02), valor: `X ${num(x, 2)} · Y ${num(y, 2)}`, texto: q ? '' : FUERA };
    },
    qf(d, p) {
      const k = 2000 * p.mol('K2O'), na = 2000 * p.mol('Na2O'), x = k - na, y = 1000 * p.mol('SiO2') / 3 - k - na;
      return { x, y, valor: `F′ ${num(x, 0)} · Q′ ${num(y, 0)}`.replace(/-/g, '−') };
    },
    manto(d, p) {
      const s = p.o.SiO2; if (!s) return { texto: 'Sin sílice no se puede calcular.' };
      const x = p.o.Al2O3 / s, y = p.o.MgO / s;
      return { x, y, dif: y - (1.166 - 3.529 * x), valor: `MgO/SiO₂ ${num(y, 2)} · Al₂O₃/SiO₂ ${num(x, 3)}` };
    },
    metales(d, p) {
      const m = p.metales, v = m.Zn + 100 * m.Pb + 100 * (m.Tl || 0), pasa = v > 10000;
      if (m.Tl == null) return { pasa: pasa || null, valor: `Al menos ${num(v, 0)}`, texto: pasa ? 'Falta el talio, pero ya supera el umbral sin él.' : 'Falta el talio: el valor real es mayor y no puedo decir si llega al umbral.' };
      return { pasa, valor: num(v, 0), texto: pasa ? 'Supera el umbral.' : 'No llega al umbral.' };
    },
    ai3(d, p) {
      const a = p.feo + 10 * p.o.MnO, b = a + p.o.MgO + p.o.Al2O3; if (!b) return { texto: 'Sin datos para calcularlo.' };
      const v = 100 * a / b, pasa = v > 30;
      return { v, pasa, valor: num(v, 0), texto: pasa ? 'Supera el umbral.' : 'No llega al umbral.' };
    },
    mnod(d, p) {
      if (!p.o.CaO) return { texto: 'Sin calcio no se puede calcular.' };
      const v = 30.41 * p.o.MnO / p.o.CaO, pasa = v > 1;
      return { v, pasa, valor: num(v, 2), texto: pasa ? 'Supera el umbral.' : 'No llega al umbral.' };
    },
    nby(d, p) {
      const t = p.trazas, a = t.Nb / t.Y, b = t.Zr / t.Ti, x = l10(a), y = l10(b), q = campoEn(d.campos, x, y), v = new Set(vecinos(d.campos, x, y, 0.04, 0.04));
      /* Los dos límites de Nb/Y cambian según la versión publicada: entre ellas valen los dos campos */
      const z = [[0.67, 0.81], [2.81, 3.34]].find(([m, n]) => a >= m && a <= n), o = z && campoEn(d.campos, l10(z[0] - 0.01), y); if (o && o !== q) v.add(o);
      return { x, y, campo: q, cerca: q ? [...v] : [], valor: `Nb/Y ${num(a, 2)} · Zr/Ti ${num(b, 3)}`, texto: q ? (z ? `Nb/Y está entre ${num(z[0], 2)} y ${num(z[1], 2)}, donde las versiones publicadas del límite no coinciden.` : '') : FUERA };
    },
    coth(d, p) {
      const { Co, Th } = p.trazas, y = l10(Th), q = campoEn(d.campos, Co, y), g = (y + 2) / 4, a = 38.4 - 14.4 * g, b = 23 - 16 * g, tipo = Co > a ? 'basalto' : Co > b ? 'andesita o andesita basáltica' : 'dacita o riolita';
      const cerca = Math.abs(Co - a) < 2 ? 'basalto y andesita' : Math.abs(Co - b) < 2 ? 'andesita y dacita' : '';
      return { x: Co, y, campo: q, cerca: q ? vecinos(d.campos, Co, y, 1, 0.04) : [], tipo: q ? 'BAR'[Co > a ? 0 : Co > b ? 1 : 2] : '', valor: `Co ${num(Co, 1)} · Th ${num(Th, 2)}`, texto: q ? `Por el cobalto sería ${tipo}${cerca ? `, aunque está cerca del límite entre ${cerca}` : ''}. Solo vale si la lava es de un arco volcánico.` : FUERA };
    }
  };
  /* Moles para los triángulos de meteorización: calcio sin el del apatito ni el de la calcita */
  const met = p => ({ al: p.mol('Al2O3'), ca: Math.max(0, p.mol('CaO') - p.mol('P2O5') * 10 / 3 - p.mol('CO2')), na: p.mol('Na2O'), k: p.mol('K2O') });
  /* Ohta y Arai (2007). Orden: SiO2, TiO2, Al2O3, Fe2O3, MgO, CaO*, Na2O, K2O y término independiente */
  const MFW = [
    [-0.395, 0.206, -0.316, 0.160, 0.246, 0.368, 0.073, -0.342, 2.266],
    [0.191, -0.397, 0.020, -0.375, -0.243, 0.079, 0.392, 0.333, -0.892],
    [0.203, 0.191, 0.296, 0.215, -0.002, -0.448, -0.464, 0.008, -1.374]];
  const NOMBRE = { KS: 'sericítica o potásica', SA: 'argílica o sericítica', Kp: 'potásica parcial', K: 'potásica', S: 'sericítica', A: 'argílica o clorítica', Ab: 'albítica', Sd: 'sericítica débil', SC: 'sericítica y clorítica intensa', Cl: 'clorítica', CS: 'con carbonato, sericita o clorita', CD: 'con clorita y dolomita', H: 'hidrotermal, sin más detalle', D: 'diagenética (albita, feldespato K, calcita o epidota)' };

  /* Mismos cortes del CIA que en areniscas y lutitas (roca.js) */
  function meteorizacion(p, de, avisos, fin) {
    const q = de('acnk'), v = q.cia, saf = de('saf');
    if (v == null) return fin(SIN, q.texto, []);
    const n = v < 50 ? 'Sin meteorización clara' : `Meteorización química ${v < 60 ? 'baja' : v <= 80 ? 'media' : 'intensa'}`;
    if (v < 60) avisos.push('Una roca básica fresca parte de un CIA de 35 a 45, y un granito, de cerca de 50: compárala con una muestra sana de la misma roca.');
    if (v > 80 && saf.iol != null) avisos.push(`Por encima de 80 el CIA casi no cambia. Mira el índice de laterización (IOL ${num(saf.iol, 0)}): sube cuando la roca pierde sílice.`);
    if (p.o.CO2 == null && p.mol('CaO') > p.mol('Na2O') && v < 80) avisos.push('No hay CO₂ medido. Si la muestra tiene calcita, su calcio baja el CIA y parece menos meteorizada.');
    if (p.o.P2O5 == null) avisos.push('Falta P₂O₅: no he podido descontar el calcio del apatito.');
    avisos.push('La alteración hidrotermal también puede subir el CIA: la química sola no dice cuál de las dos fue.');
    return fin(n, `Según el índice CIA (${num(v, 0)}). ${v < 50 ? 'Conserva los feldespatos y el calcio como una roca fresca.' : 'Ha perdido parte del calcio, el sodio o el potasio.'}`, []);
  }

  function iocg(p, de, avisos, fin) {
    const q = de('aiocg'), c = q.campo;
    if (!c) return fin(SIN, q.texto, []);
    const cerca = q.cerca.map(z => z.nombre);
    avisos.push('Algunas rocas frescas también caen en campos de alteración: un granito rico en potasio cae en el potásico. Compárala con una muestra sana de la misma roca: carga las dos y usa la isocona de Grant. Confírmalo en lámina delgada.');
    if (c.cod === 'P' || c.cod === 'D') return fin('Sin alteración clara', 'El punto cae donde también caen las rocas frescas.', cerca);
    return fin(`Compatible con alteración ${c.nombre[0].toLowerCase() + c.nombre.slice(1)}`, 'Según el diagrama AIOCG, hecho para sistemas de óxidos de hierro con cobre y oro. La química no ve los minerales: confírmalo en la muestra.', cerca);
  }
  function greisen(p, de, avisos, fin) {
    const q = de('qf');
    if (!isFinite(q.x)) return fin(SIN, q.texto, []);
    avisos.push('Pensado para granitos ricos en aluminio y pobres en calcio. El feldespato potásico añadido también mueve el punto a la derecha, pero sin subirlo.');
    return fin('Sin límites publicados', `${q.x > 0 ? 'Hay más potasio que sodio: es lo que pasa cuando la mica sustituye a la albita, pero también en granitos potásicos frescos.' : 'Hay más sodio que potasio: conserva albita.'} Este diagrama no separa campos: compara tus muestras entre sí y con el granito sano.`, []);
  }
  function peridotita(p, de, avisos, fin) {
    const q = de('manto');
    if (!isFinite(q.x)) return fin(SIN, q.texto, []);
    if (q.x > 0.1 || q.y < 0.75 * 40.304 / 60.084) return fin(SIN, `${q.x > 0.1 ? 'Tiene demasiado aluminio' : 'Tiene menos magnesio que el talco puro'} para ser una peridotita o una serpentinita. Este diagrama no vale para otras rocas.`, []);
    avisos.push('Estar cerca de la línea no basta para decir que está fresca: Liu y otros (2024) piden además una pérdida por calcinación menor de 3,5 %.');
    const d = num(Math.abs(q.dif), 2);
    if (Math.abs(q.dif) < 0.05) return fin('Sin cambio claro de magnesio o sílice', 'El punto cae a menos de 0,05 de la línea de las rocas del manto. La serpentinización puede añadir agua sin moverlo.', []);
    if (q.dif > 0) return fin('Por encima de la línea del manto', `Está ${d} por encima. Suele pasar en dunitas, con mucho olivino.`, []);
    avisos.push('Mira si hay talco: indicaría sílice añadida. Si no lo hay, es más probable la pérdida de magnesio por meteorización en el fondo marino.');
    return fin('Ha perdido magnesio o ganado sílice', `Está ${d} por debajo de la línea de las rocas del manto${q.dif > -0.11 ? ', un cambio débil' : ''}. La química sola no separa las dos causas.`, []);
  }
  function sedex(p, de, avisos, fin) {
    const m = de('metales'), a = de('ai3'), d = de('mnod');
    avisos.push('Estos índices solo valen en secuencias con dolomita, no en rocas detríticas sin carbonato. Pueden dar falsos positivos en lutitas con mucha pirita.');
    if (a.pasa && d.pasa === false) avisos.push('El manganeso en la dolomita no llega a su umbral. Pasa también cuando la mena ha sustituido a la dolomita.');
    if (m.pasa == null || a.pasa == null) return fin(SIN, `Para proponer algo necesito el índice de metales y el de alteración. ${[m, a].filter(q => q.pasa == null).map(q => q.texto).join(' ')}`, []);
    if (m.pasa && a.pasa) return fin('Compatible con halo SEDEX', 'El índice de metales y el de alteración superan sus umbrales. No dice si hay un yacimiento.', []);
    if (!m.pasa && !a.pasa) return fin('Sin señal de halo SEDEX', 'Ni el índice de metales ni el de alteración llegan a su umbral.', []);
    return fin(SIN, m.pasa ? 'Hay metales, pero el índice de alteración no llega a su umbral.' : 'El índice de alteración supera su umbral, pero faltan metales.', []);
  }
  function protolito(p, de, avisos, fin) {
    const q = de('nby'), h = de('coth'), c = q.campo;
    if (!c) return fin(SIN, `Para proponer la roca original necesito el diagrama Zr/Ti – Nb/Y. ${q.texto}${h.campo ? ' Abajo tienes lo que dice el Co – Th, que solo vale para arcos volcánicos.' : ''}`, []);
    if (h.tipo && 'BAR'.includes(c.cod) && h.tipo !== c.cod) avisos.push('Los dos diagramas no dan la misma roca. Si la lava es de un arco volcánico, basaltos, andesitas y dacitas se solapan en el Zr/Ti – Nb/Y (Hastie y otros, 2007): mira los dos.');
    avisos.push('Solo vale si la roca era volcánica: la app no puede comprobarlo.');
    avisos.push('Supone que el circonio, el titanio, el niobio y el itrio no se han movido. Un fluido rico en CO₂ o una alteración extrema puede moverlos (Hastie y otros, 2007).');
    avisos.push('La versión de 1977 de este diagrama, probada con rocas frescas, acertó entre el 17 y el 76 % de las veces según la roca (Verma y otros, 2010). Tómalo como una orientación.');
    return fin(`Roca original: ${c.nombre[0].toLowerCase() + c.nombre.slice(1)}`, 'Es lo más probable según el Zr/Ti – Nb/Y, que usa elementos que casi no se mueven al alterarse la roca. No dice qué alteración tiene.', q.cerca.map(z => z.nombre));
  }
  const DIRECTOS = { meteorizacion, iocg, greisen, peridotita, sedex, protolito };      /* ambientes con su propia propuesta */

  /* ---------- Isocona de Grant (1986, 2005) ----------
     Pendiente = alterada/fresca del óxido inmóvil. Ganancia = alterada/pendiente − fresca, en gramos por cada 100 g de roca fresca. */
  const GRANT = ['SiO2', 'TiO2', 'Al2O3', 'Fe2O3', 'FeO', 'FeOT', 'MnO', 'MgO', 'CaO', 'Na2O', 'K2O', 'P2O5', 'CO2', 'SO3', 'LOI'];
  function composicion(r) {
    const o = r.ox, c = {};
    GRANT.forEach(k => { if (o[k] != null) c[k] = o[k]; });
    if (o.FeO != null || o.Fe2O3 != null) c.FeOT = preparar(r).feo;
    if (r.ppc != null) c.LOI = r.ppc;
    return c;
  }
  function grant(fresca, alterada, inmovil) {
    const a = composicion(fresca), b = composicion(alterada), dos = k => a[k] != null && b[k] != null;
    const ld = k => (fresca.ld || []).includes(k) || (alterada.ld || []).includes(k);
    const separado = dos('FeO') && dos('Fe2O3');                         /* hierro por separado solo si las dos muestras lo traen así */
    const ks = GRANT.filter(k => dos(k) && (k === 'FeOT' ? !separado : k === 'FeO' || k === 'Fe2O3' ? separado : true));
    const posibles = ks.filter(k => a[k] > 0 && b[k] > 0 && !ld(k) && k !== 'LOI');
    if (!posibles.includes(inmovil)) return { posibles };
    const pend = b[inmovil] / a[inmovil];
    return { posibles, pend, masa: 100 * (1 / pend - 1), filas: ks.map(k => ({ k, co: a[k], ca: b[k], d: b[k] / pend - a[k], rel: a[k] > 0 ? 100 * (b[k] / a[k] / pend - 1) : null })) };
  }

  /* Falsas alteraciones: cuántas de 181 rocas volcánicas publicadas, con menos de 2 % de pérdida por calcinación, salen alteradas en cada ambiente.
     Lo repite una prueba con pruebas/frescas_volcanicas.json: si cambia un límite, hay que actualizar estos números. */
  const FRESCAS = { n: 181, porfido: 50, mesotermal: 50, baja: 25, alta: 25, nose: 25, sulfuros: 33, iocg: 89 };
  const pctFrescas = a => num(100 * FRESCAS[a] / FRESCAS.n, 0);
  const saleAlterada = c => /^(Compatible con|Posible) /.test(c.nombre);
  function clasificar(r, e) {
    const c = interpretar(r, e), o = r.ox || {}, a = e.ambiente;
    if (!FRESCAS[a] || !saleAlterada(c)) return c;
    const poco = (o.H2O || 0) < 2 && (o.CO2 || 0) <= 0.5, av = [];
    if (r.ppc != null && r.ppc < 2 && poco) av.push(`La pérdida por calcinación es baja (${num(r.ppc)} %): la roca puede estar fresca. Ese 2 % es un criterio de la app; la IUGS lo da para el agua. No descarta la alteración: la potásica y la albítica también pueden tener pocos volátiles.`);
    else if (r.ppc == null && o.H2O != null && poco) av.push(`Tiene poca agua (${num(o.H2O)} %): para la IUGS puede ser una roca fresca. No descarta la alteración: la potásica y la albítica también pueden tener pocos volátiles.`);
    av.push(`En este ambiente, el ${pctFrescas(a)} % de ${FRESCAS.n} rocas volcánicas publicadas con pocos volátiles (menos de 2 %), en principio frescas, también sale con alteración. No hay una medida igual para rocas plutónicas.`);
    c.avisos = av.concat(c.avisos);
    return c;
  }
  function interpretar(r, e) {
    if (r.bad && r.bad.length || r.fallo) return { nombre: SIN, razon: r.reason || 'Hay valores que no se pueden leer.', cerca: [], avisos: [], puntos: [], total: null };
    const T = TIPOS[e.ambiente], p = preparar(r), o = r.ox, avisos = [];
    p.metales = r.metales || {}; p.trazas = TRAZAS.valores(r);           /* trazas.js ya está cargado cuando se clasifica */
    const calc = id => {
      const tr = (DIAG[id].trazas || []).filter(k => !(p.trazas[k] > 0)), ld = tr.filter(k => (r.ldT || {})[k] != null);
      if (tr.length) return { id, cerca: [], falta: tr, texto: `${faltan(tr)}${ld.length ? ` ${ld.join(', ')}: bajo el límite de detección, no se puede usar.` : ''}${ld.length < tr.length ? ` Escribe la unidad en la cabecera: «${tr.find(k => !ld.includes(k))} ppm».${tr.includes('Ti') ? ' El titanio también sirve como TiO₂.' : ''}` : ''}` };
      const m = (DIAG[id].metales || []).filter(k => p.metales[k] == null), f = p.falta(DIAG[id].pide, DIAG[id].log).concat(m);
      return Object.assign({ id, cerca: [] }, f.length ? { falta: f, texto: faltan(f) + (DIAG[id].log ? ' Usa logaritmos: no admite ceros.' : '') + (m.length ? ' Escribe la unidad en la cabecera: «Zn ppm» o «Zn %».' : '') } : CALC[id](DIAG[id], p, e.ambiente));
    };
    const puntos = T.diagramas.map(calc);
    const extra = (e.extra || []).filter(id => !T.diagramas.includes(id)).map(calc);      /* los elige quien usa la app: no cambian la propuesta */
    const de = id => puntos.find(q => q.id === id), fin = (nombre, razon, cerca) => {
      if (o.SiO2 != null && (p.total < 95 || p.total > 102)) avisos.push(`El análisis suma ${num(p.total)} %. ${e.ambiente === 'greisen' ? 'Este diagrama usa cantidades, no cocientes: si falta algo por medir, el punto se mueve. El flúor y el litio también cuentan.' : 'Los cocientes no dependen de la suma, pero revisa que no falte ni sobre nada.'}`);
      return { nombre, razon, cerca, avisos, puntos: puntos.concat(extra), total: p.total, seco: p.seco };
    };
    if (DIRECTOS[e.ambiente]) return DIRECTOS[e.ambiente](p, de, avisos, fin);
    const molar = ['nak', 'canak'].map(de).filter(q => q && q.campo), caja = de('caja'), carb = de('carb');

    /* Casi todo sílice: con tan poco aluminio los cocientes no son fiables */
    if (o.SiO2 >= 90 && o.Al2O3 < 3) return fin('Compatible con silicificación', 'Casi todo es sílice. Con menos de 3 % de Al₂O₃ los cocientes de los diagramas no son fiables, así que no doy otra alteración. Una cuarzoarenita o una veta de cuarzo dan lo mismo.', []);

    /* La albita no tiene campo en el diagrama con calcio: ahí «F» no contradice a la albítica */
    const dist = [...new Set(molar.map(q => q.campo.cod))];
    let utiles = dist.filter(k => k !== 'F' && k !== 'P');
    if (utiles.includes('Kp')) utiles = utiles.filter(k => k !== 'K');         /* las dos son potásica: vale la más prudente */
    let cod = null, q = null;
    if (molar.length) {
      if (utiles.length > 1) { cod = null; } else { cod = utiles[0] || (dist.includes('F') ? 'F' : 'P'); q = molar.find(m => m.campo.cod === cod); }
      if (cod === 'F' && dist.includes('P')) avisos.push(`${DIAG[molar.find(m => m.campo.cod === 'P').id].titulo} cae en zona de duda: puede haber alteración parcial.`);
      else if (utiles.length && cod !== 'Ab' && dist.includes('P')) avisos.push('Uno de los diagramas cae en zona de duda: la alteración puede ser parcial.');
      else if (cod && cod !== 'Ab' && dist.includes('F') && dist.length > 1) avisos.push(`Los dos diagramas no coinciden: solo ${DIAG[q.id].titulo} la separa de una roca fresca. ${q.id === 'nak' ? 'El otro cuenta el calcio, y ahí los carbonatos, la epidota o la plagioclasa mueven el punto.' : 'Queda sodio, así que puede ser parcial.'}`);
    } else if (caja && caja.campo) { q = caja; cod = caja.campo.cod; }
    if (!cod) {
      const m = puntos.find(z => z.texto && ['nak', 'canak', 'caja'].includes(z.id));
      return fin(SIN, molar.length ? 'Los dos diagramas dan alteraciones distintas.' : m ? m.texto : 'No hay datos suficientes.', []);
    }
    if (molar.length) avisos.push(`${LARGE}. Los límites que usa aquí la app son una propuesta orientativa.`);
    const nombres = l => l.map(z => z.nombre);
    const fuerte = carb && carb.carb > 0.5, vecino = nombres(q.cerca);
    if (o.CO2 > 0.5 && de('canak') && de('canak').campo) avisos.push('Tiene CO₂: parte del calcio está en carbonatos y desplaza a la derecha el punto del diagrama con calcio.');
    if (cod === 'F' && de('canak') && de('canak').campo && indices(p).t < 0.95) avisos.push(`(2Ca + Na + K)/Al es ${num(indices(p).t, 2)}. En las rocas ígneas de zonas epitermales, menos de 0,95 indica alteración (Booden y otros, 2011): puede estar algo alterada.`);
    if (cod === 'F' && q.id === 'caja' && q.y > 45) avisos.push('Si es una riolita, el CCPI de la roca fresca solo llega a 45: entonces puede tener carbonato, sericita o clorita.');
    if (cod === 'F') return fin(fuerte ? 'Compatible con carbonatación' : 'Sin alteración clara', `El punto cae donde también caen las rocas frescas${q.id === 'caja' ? ' de su tipo' : ' y las propilíticas'}. ${fuerte ? 'La señal clara es la de los carbonatos.' : 'La química sola no permite decir más.'}`, vecino);

    if (cod === 'P') return fin(fuerte ? 'Compatible con carbonatación' : 'Posible alteración parcial', `El punto cae en una zona de duda, entre las rocas frescas y las alteradas. ${fuerte ? 'La señal clara es la de los carbonatos.' : 'También caen aquí rocas propilíticas y algunas frescas, como dioritas. Compárala con una muestra sana de la misma roca.'}`, vecino);

    const M = T.min, min0 = { KS: `${M.S}, o con ${M.K}`, SA: `${M.S}, o con ${M.A}`, Kp: M.K };
    let tipo = NOMBRE[cod], min = q.id === 'caja' ? '' : min0[cod] || M[cod];
    if (cod === 'KS' || cod === 'SA') avisos.push(`K/Al es ${num(indices(p).k, 2)}: está en la zona de duda entre las dos alteraciones, así que no elijo.`);
    const i = p.o.Al2O3 ? indices(p) : null;
    if (e.ambiente === 'alta' && cod === 'A' && de('canak').campo && i.k < 0.05 && i.t < 0.1) { tipo = 'argílica avanzada'; min = 'caolinita, dickita o pirofilita'; avisos.push('Una roca muy clorítica cae en el mismo punto: descártalo si es verde o muy rica en magnesio.'); }
    else if (cod === 'A' || cod === 'SA') avisos.push((o.MgO == null ? '' : `Por el magnesio medido, como mucho el ${num(Math.min(100, 100 * p.mol('MgO') / (5 * p.mol('Al2O3'))), 0)} % del aluminio puede estar en clorita magnésica; la clorita con hierro no cuenta aquí. `) + 'La caolinita, la pirofilita y la clorita caen en el mismo punto: este diagrama no las separa. ' + (caja && caja.campo && caja.campo.cod === 'Cl' ? 'La caja AI – CCPI apunta a clorita, aunque la pirita da lo mismo. ' : '') + 'Hace falta difracción de rayos X, espectroscopía o lámina delgada.');
    if (['S', 'KS', 'SA'].includes(cod) && /alunita/.test(min)) {
      const s = o.SO3 == null || !o.K2O ? null : Math.min(1, p.mol('SO3') / (4 * p.mol('K2O')));                  /* alunita: 2 S por cada K */
      avisos.push(s == null ? 'La alunita cae en el mismo punto que la moscovita. Con el azufre (SO₃) puedo decir cuánta cabe.' : `La alunita cae en el mismo punto que la moscovita. Por el azufre medido, como mucho el ${num(100 * s, 0)} % del potasio puede estar en alunita.`);
    }
    if (['Cl', 'SC', 'CS', 'CD'].includes(cod)) avisos.push('El CCPI también sube con la pirita y los carbonatos: comprueba que haya clorita.');
    if (['CS', 'H', 'Cl', 'CD'].includes(cod) && q.y <= 90 && q.y > 85) avisos.push('Un basalto fresco puede llegar a un CCPI de 90.');
    if (cod === 'D' && q.x > 65) avisos.push('Cerca del feldespato K también hay alteración hidrotermal, como en Thalanga (Australia).');
    if (q.id === 'caja') avisos.push('La caja es solo para rocas volcánicas: los sedimentos y la alteración argílica avanzada caen en campos que no les corresponden.');
    avisos.push('Una roca fresca puede caer aquí por su composición (una lutita, por ejemplo). Compárala con una muestra sana de la misma roca: carga las dos y usa la isocona de Grant. Confírmalo en lámina delgada.');
    if (fuerte) tipo += ' y carbonatos';
    return fin(`Compatible con alteración ${tipo}`, min ? `Encaja con ${min}. La química no ve los minerales: confírmalo en la muestra.` : 'La química no ve los minerales: confírmalo en la muestra.', vecino);
  }

  /* ---------- Ejemplos de control: análisis publicados ---------- */
  const o = (SiO2, Al2O3, Fe2O3T, MgO, CaO, Na2O, K2O, x) => Object.assign({ SiO2, Al2O3, Fe2O3T, MgO, CaO, Na2O, K2O }, x);
  const f = feo => Math.round(feo / 0.8998 * 100) / 100;
  const PORFIDO = [
    ['Menos alterada', o(68.72, 13.95, f(3.94), 2.4, 3.37, 3.67, 3.95)], ['Potásica con feldespato K', o(84.37, 8.17, f(0.45), 0.23, 0.34, 0.66, 5.78)],
    ['Potásica con biotita', o(74.77, 14.8, f(2.21), 1.59, 0.52, 0.46, 5.65)], ['Sericítica', o(87.25, 7.52, f(2.16), 0.88, 0.15, 0.08, 1.96)],
    ['Propilítica', o(62.87, 15.77, f(6.8), 2.87, 7.9, 2.01, 1.78)], ['Sódica', o(65.92, 13.03, f(4.3), 1.48, 3.6, 9.32, 2.35)]];
  const BAJA = [
    ['KED2-6', o(84.32, 6.67, 3.18, 0.76, 0.06, 0.07, 1.84, { CO2: 0.15, LOI: 2.6 })], ['KED2-13', o(98.02, 0.55, 0.61, 0.04, 0.1, 0, 0.03, { CO2: 0.11, LOI: 0.6 })],
    ['KED63-3', o(57.74, 10.85, 8.03, 4.13, 4.75, 0.16, 2.54, { CO2: 9.31, LOI: 10.3 })], ['KED63-11', o(69.14, 14.33, 6.09, 1.79, 0.12, 0.24, 3.59, { CO2: 0.37, LOI: 3.6 })]];
  const ALTA = [
    ['CUA-2, sin alterar', o(59.7, 16.19, 7.96, 2.65, 6.57, 3.3, 1.3, { SO3: 0.06, LOI: 1.4 })], ['CA-4, argílica', o(72.3, 17.69, 0.52, 0.11, 0.12, 0.08, 1.23, { SO3: 0.03, LOI: 6.13 })],
    ['CAD-2, argílica avanzada', o(77.94, 13.56, 0.96, 0.01, 0.09, 0.02, 0.04, { SO3: 0.17, LOI: 5.5 })], ['CSI-1, silícica', o(94.55, 0.67, 2.25, 0.02, 0.12, 0.03, 0.03, { SO3: 2.75, LOI: 1.59 })]];
  const MESO = [
    ['GR5, poco alterada', o(65, 13.88, 5.9, 0.94, 4.02, 4.53, 1.3, { CO2: 0.81, LOI: 1.19 })], ['GR1, muy alterada', o(72.79, 8.8, 5.91, 0.2, 3.03, 4.78, 0.15, { CO2: 1.94, LOI: 2.21 })],
    ['GR8, muy alterada', o(64.77, 11, 7.91, 0.21, 3.61, 6.08, 0.08, { CO2: 2.42, LOI: 3.1 })], ['GR7, carbonatada', o(68.49, 10.83, 5.77, 0.32, 3.91, 4.5, 0.54, { CO2: 3.37, LOI: 4.09 })]];
  const VMS = [
    ['MU-5/875.25, la menos alterada', o(66.6, 18.8, 2.53, 0.96, 0.31, 2.17, 5.43, { LOI: 3 })], ['AE-68/367.60, zona de sericita', o(75, 12.7, 2.31, 3.31, 0.67, 1.52, 1.05, { LOI: 3.44 })],
    ['AGI-888/162.5, clorítica', o(43.55, 20.07, 21.66, 5.08, 0.47, 0.4, 1.34, { LOI: 5.56 })], ['DST-332/251.5, clorítica', o(77.39, 6.2, 9.63, 3.8, 0, 0, 0.06, { LOI: 2.64 })]];
  const DECAN = [
    ['BB1, basalto fresco', o(48.9, 13.72, 13.4, 6.93, 10.99, 2.46, 0.16, { TiO2: 2.16, MnO: 0.19, P2O5: 0.16, LOI: 0.6 })], ['ChQB5, algo meteorizada', o(43.69, 14.48, 16.82, 2.97, 5.39, 1.59, 0.26, { TiO2: 2.55, MnO: 0.26, P2O5: 0.21, LOI: 10.86 })],
    ['ChQB1, meteorizada', o(41.76, 15.16, 16.4, 2.61, 1.97, 0.3, 0.64, { TiO2: 2.58, MnO: 0.39, P2O5: 0.17, LOI: 17.42 })], ['BB3, laterita', o(38.59, 31.54, 24.1, 0.4, 0.19, 0, 0.02, { TiO2: 5.11, MnO: 0.11, P2O5: 0.18, LOI: 11.7 })]];
  const IOCG = [
    ['Andesita de Mazenod, poco alterada', o(61.67, 15.93, 5.85, 2.13, 3.74, 3.13, 4.21, { TiO2: 0.61, MnO: 0.14, P2O5: 0.11, LOI: 2.67 })], ['CVE-2, con albita', o(80.28, 10.35, f(1.41), 0.11, 0.57, 4.8, 1.4, { TiO2: 0.33, MnO: 0.01, P2O5: 0.01, LOI: 0.23 })],
    ['CVE-3, con albita y magnetita', o(67.94, 11.2, f(12.21), 0.24, 0.76, 6.38, 0.07, { TiO2: 0.26, MnO: 0.02, P2O5: 0.09 })], ['CVE-4, mena de magnetita', o(4.95, 0.49, f(86.97), 0.23, 2.65, 0.29, 0.07, { TiO2: 0.7, MnO: 0.07, P2O5: 2.9 })]];
  const gr = (SiO2, Al2O3, Fe2O3, FeO, MnO, MgO, CaO, Na2O, K2O, P2O5, LOI) => ({ SiO2, Al2O3, Fe2O3, FeO, MnO, MgO, CaO, Na2O, K2O, P2O5, LOI });
  const GREISEN = [
    ['C52, granito fresco', gr(68.24, 17.28, 0.13, 0.8, 0.09, '', 0.75, 5.95, 1.95, 2.45, 2.85)], ['C112, granito alterado', gr(69.5, 17.69, 0.1, 0.14, 0.07, '', 0.68, 4.7, 3.33, 1.26, 2.5)],
    ['S73, greisen', gr(71.38, 18.22, 0.1, 0.1, 0.05, 0.03, 0.62, 0.09, 5.4, 0.51, 3.27)], ['C117, greisen', gr(72.28, 17.88, 0.07, 0.12, 0.06, 0.04, 0.1, 0.11, 5.89, 0.1, 2.97)]];
  const PERIDOTITA = [
    ['Manto primitivo', { SiO2: 45, TiO2: 0.201, Al2O3: 4.45, FeOT: 8.05, MnO: 0.135, MgO: 37.8, CaO: 3.55 }],
    ['WO-95S, serpentinita', { SiO2: 39.21, Al2O3: 0.34, FeOT: 6.96, MnO: 0.108, MgO: 37.6, CaO: 0.48, Na2O: 0.214, K2O: 0.009, LOI: 13.7 }],
    ['WO-149D, dunita serpentinizada', { SiO2: 37.85, Al2O3: 0.19, FeOT: 9.73, MnO: 0.102, MgO: 36.42, CaO: 0.09, LOI: 13.3 }],
    ['WO-B14S, serpentinita', { SiO2: 39.9, TiO2: 0.017, Al2O3: 0.96, FeOT: 7.03, MnO: 0.086, MgO: 36.78, CaO: 0.28, LOI: 13.3 }]];
  const sx = (SiO2, TiO2, Al2O3, FeOT, MnO, MgO, CaO, K2O, zn, pb, tl) => ({ SiO2, TiO2, Al2O3, FeOT, MnO, MgO, CaO, K2O, 'Zn ppm': zn, 'Pb ppm': pb, 'Tl ppm': tl });
  const SEDEX = [
    ['SGR-1, lutita sin mineralizar', sx(28.24, 0.264, 6.52, 2.73, 0.034, 4.44, 8.38, 1.66, 74, 38, '')], ['Teena, poco mineralizada', sx(43.8, 0.27, 8.3, 5.79, 0.44, 7.6, 10, 3, 4000, 250, 13.6)],
    ['Teena, lente principal', sx(33.9, 0.34, 8.2, 9.65, 0.06, 1.8, 1.9, 4.4, 167000, 26050, 211)], ['Teena, techo', sx(42.6, 0.34, 9.6, 13.12, 0.2, 3.9, 4.6, 4.2, 16000, 2420, 126)]];
  const vo = (ox, tr) => Object.assign(ox, Object.fromEntries(Object.entries(tr).map(([k, v]) => [k + ' ppm', v])));
  const VOLC = [
    ['CM-2-3, basalto alterado', vo(o(54.72, 16.62, 10.11, 7.13, 1.31, 5.05, 0.05, { TiO2: 0.61, MnO: 0.21, P2O5: 0.05, LOI: 3.77 }), { Nb: 0.36, Y: 13.85, Zr: 27.3, Co: 37.87, Th: 0.08 })],
    ['CM-16, andesita alterada', vo(o(61.48, 16.25, 6.72, 4.03, 4.03, 0.63, 2.2, { TiO2: 0.56, MnO: 0.06, P2O5: 0.09, LOI: 3.3 }), { Nb: 0.85, Y: 35.91, Zr: 74.4, Co: 4.38, Th: 0.44 })],
    ['LM-01-2, riodacita', vo(o(75.37, 13.22, 2.52, 0.85, 0.55, 4.67, 1.32, { TiO2: 0.31, MnO: 0.04, P2O5: 0.07, LOI: 0.65 }), { Nb: 0.8, Y: 18.72, Zr: 78.6, Co: 2.17, Th: 0.28 })],
    ['JB-1a, basalto alcalino fresco', vo(o(52.16, 14.51, 9.1, 7.75, 9.23, 2.74, 1.42, { TiO2: 1.3, MnO: 0.15, P2O5: 0.26 }), { Nb: 27, Y: 24, Zr: 146, Co: 39.5, Th: 8.8 })]];
  const EJEMPLOS = {
    protolito: { fuente: 'CM y LM: rocas de la Formación Maimón (República Dominicana), Torró y otros (2017), Lithos, tabla 1. JB-1a: patrón del Servicio Geológico de Japón, con los valores de Govindaraju (1994) que recogen Hastie y otros (2007); no es de un arco típico, así que su resultado en Co – Th no sirve.', filas: VOLC },
    iocg: { fuente: 'Andesita del distrito de Mazenod (Canadá): Minerals 15, 726 (2025), una de sus rocas menos alteradas. CVE: mina Cheever (Nueva York), Geosciences 8, 345 (2018). Los dos, CC BY 4.0.', filas: IOCG },
    greisen: { fuente: 'Granito de Beauvoir (Francia): Cathelineau y Kahou (2024), Minerals 14, 746, CC BY 4.0. No se incluye el flúor.', filas: GREISEN },
    peridotita: { fuente: 'Manto primitivo: McDonough y Sun (1995). Rocas WO: ofiolita de Waziristán (Pakistán), Minerals 13, 311 (2023), CC BY 4.0, con el hierro pasado a FeO.', filas: PERIDOTITA },
    sedex: { fuente: 'Medianas del yacimiento de Teena (Australia): Magnall y otros (2021), Economic Geology 116, 1769-1801, tabla 3. SGR-1: patrón del USGS, sin valor de talio. El hierro se ha pasado a FeO, y el cinc y el plomo, a ppm.', filas: SEDEX },
    porfido: { fuente: 'Medias de cada alteración en pórfidos de cobre: Large y otros (2025), Ore Geology Reviews, tabla 2.', filas: PORFIDO },
    baja: { fuente: 'Kestanelik (Turquía): Kiray y Cengiz (2024), Minerals 14, 379, CC BY 4.0. CO₂ calculado del carbono total. Su difracción de rayos X encuentra illita o moscovita en KED2-6, 63-3 y 63-11, y solo cuarzo y calcita en KED2-13.', filas: BAJA },
    alta: { fuente: 'Cijulang (Indonesia): Tun y otros (2019), Open Journal of Geology 9, CC BY 4.0. SO₃ calculado del azufre total.', filas: ALTA },
    mesotermal: { fuente: 'Oro orogénico de Burkina Faso: Ouedraogo y otros (2026), Int. J. Geosciences 17, 951-975, CC BY 4.0. CO₂ calculado del carbono total.', filas: MESO },
    sulfuros: { fuente: 'Aguas Teñidas, Faja Pirítica (Huelva): Gisbert y otros (2021), Solid Earth 12, 1931-1966, CC BY 4.0. Los autores toman MU-5/875.25 como la menos alterada, pero ya estaba afectada por la alteración del fondo marino.', filas: VMS },
    meteorizacion: { fuente: 'Basaltos del Decán (India) y sus suelos: Babechuk y otros (2014), Chemical Geology, tablas 1 y 2. En BB3 el sodio está bajo el límite de detección y cuenta como 0.', filas: DECAN },
    nose: { fuente: 'Un análisis de cada ambiente: Large y otros (2025), Kiray y Cengiz (2024), Tun y otros (2019), Ouedraogo y otros (2026) y Gisbert y otros (2021).', filas: [PORFIDO[1], BAJA[0], ALTA[2], MESO[1], VMS[3]] }
  };
  function tablaEjemplo(t) {
    const l = EJEMPLOS[t].filas, k = [...new Set(l.flatMap(x => Object.keys(x[1])))];
    return [['Muestra'].concat(k)].concat(l.map(([n, v]) => [n].concat(k.map(q => (v[q] == null ? '' : v[q])))));
  }
  return { DIAG, TIPOS, EJEMPLOS, FORMULAS, clasificar, FRESCAS, pctFrescas, saleAlterada, tablaEjemplo, grant, SIN };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = ALTERACION;
