'use strict';
/* MineralID · motor de clasificación química.
   Reglas en % en peso de óxidos mayores, verificadas con 34 composiciones teóricas
   y contrastadas con 329 análisis de microsonda del IGME (Béjar, Navaluenga y Sotillo). */

const MAIN = ['SiO2','TiO2','Al2O3','Cr2O3','Fe2O3','FeO','MnO','MgO','CaO','Na2O','K2O','P2O5','SO3','CO2','H2O','F','Cl','BaO'];
const MORE = ['Li2O','BeO','B2O3','V2O5','V2O3','MnO2','Mn2O3','CoO','NiO','CuO','Cu2O','ZnO','Ga2O3','GeO2','As2O5','As2O3','Rb2O','SrO','Y2O3','ZrO2','Nb2O5','MoO3','Ag2O','CdO','SnO2','Sb2O3','Cs2O','La2O3','Ce2O3','CeO2','Pr2O3','Nd2O3','Sm2O3','Gd2O3','Dy2O3','Er2O3','Yb2O3','HfO2','Ta2O5','WO3','HgO','PbO','Bi2O3','ThO2','UO2','UO3'];
const OXIDES = MAIN.concat(MORE);
/* Elementos en % en peso: sulfuros, sulfosales y metales nativos */
const ELEMS = ['S','Fe','Cu','Pb','Zn','As','Sb','Bi','Ag','Au','Ni','Co','Mo','Hg','Sn','Cd','Mn','Se','Te','Pt','Pd','Ru','Ge','Ga','W','Si','Al','Mg','Ca','Na','K','Ti','Cr','P','V','Sr','Ba','Zr','Nb','Ta','U','Th'];
const KEYS = OXIDES.concat(ELEMS);
const SUBS = '₀₁₂₃₄₅₆₇₈₉';
const lab = k => k.replace(/\d/g, d => SUBS[+d]);
const f1 = x => x.toFixed(1).replace('.', ',');

const OXMAP = (() => {
  const m = {};
  OXIDES.forEach(k => { m[k.toLowerCase()] = k; });
  m['h2o+'] = 'H2O';
  return m;
})();

const WORDS = { silice: 'SiO2', alumina: 'Al2O3', titania: 'TiO2', magnesia: 'MgO', cal: 'CaO', sosa: 'Na2O', potasa: 'K2O' };
const cleanHeader = h => String(h == null ? '' : h).replace(/[₀-₉]/g, c => String(c.charCodeAt(0) - 0x2080)).replace(/[\s\u00a0]+/g, ' ').trim();
function normHeader(h) {
  return cleanHeader(h).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\(.*?\)|\[.*?\]/g, '').replace(/wt|peso|en p\b/g, '').replace(/[%\s_.,:*\/-]/g, '');
}

/* Unidades de traza: no son % en peso y no se convierten */
const TRAZA = /(^|[^a-z])(ppmw?|ppb|ppt|mg\/kg|[µμu]g\/g|g\/t)(?![a-z])/i;
const isTrace = h => TRAZA.test(String(h == null ? '' : h)) && !!(headerToOxide(String(h).replace(TRAZA, '$1')) || headerToElement(String(h).replace(TRAZA, '$1')));
function headerToOxide(h) {
  const raw = cleanHeader(h).replace(/\s*[\(\[]?\s*(wt\.?\s*%|%\s*(en\s*)?(peso|wt)?|en peso)\s*[\)\]]?\s*$/i, '').replace(/^%\s*/, '');
  if (/^fe\s*(o|2o3)\s*(\*|[\(_ ]*\s*(t|tot|total)\s*\)?)$/i.test(raw)) return 'FeTotal';
  if (TRAZA.test(String(h))) return null;
  const n = normHeader(raw);
  return OXMAP[n] || WORDS[n] || null;
}

/* Trazas que usa la química de roca. Factor para pasar a ppm; null si la cabecera no dice la unidad */
const TRAZAS_ELEM = 'Li Be B Sc V Cr Co Ni Cu Zn Ga Ge As Se Rb Sr Y Zr Nb Mo Ag Cd In Sn Sb Te Cs Ba La Ce Pr Nd Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Pt Pd Au Hg Tl Pb Bi Th U K P Ti Al'.split(' ');
const METALES = { zinc: 'Zn', cinc: 'Zn', plomo: 'Pb', talio: 'Tl', oro: 'Au', plata: 'Ag', cobre: 'Cu' };
TRAZAS_ELEM.forEach(k => { METALES[k.toLowerCase()] = k; });
function factorPpm(u) {
  u = String(u).toLowerCase();
  return /ppt|oz/.test(u) ? null : /ppb|ng\/g|[µμu]g\/kg/.test(u) ? 1e-3 : TRAZA.test(u) ? 1 : /%|wt|pct/.test(u) ? 1e4 : null;
}
function headerToMetal(h, unidad) {
  const t = cleanHeader(h), m = t.match(/^([a-z]+)(?![a-z0-9])/i), k = m && METALES[m[1].toLowerCase()]; if (!k) return null;
  return { k, h: t, f: factorPpm(t.slice(m[0].length) + ' ' + cleanHeader(unidad)) };
}
/* «<5» y los negativos de algunos laboratorios son «bajo el límite»; un guion es «sin medir», no cero */
function leerTraza(c, f) {
  const s = String(c == null ? '' : c).trim(), q = s.match(/^(?:<|≤|<=|[-−])\s*(\d+(?:[.,]\d+)?)$/);
  if (q) return { ld: parseFloat(q[1].replace(',', '.')) * f };
  if (/^[-–—]*$/.test(s)) return null;
  const p = parseNumber(typeof c === 'string' ? s.replace(/^>\s*/, '') : c);
  return p.kind === 'num' ? { v: p.v * f, mas: /^>/.test(s) } : p.kind === 'ld' ? { ld: 0 } : null;
}
function ponTrazas(r, cols) {
  const metales = {}, ldT = {}, masT = [];
  cols.forEach((q, i) => { const p = q && q.f && leerTraza(r[i], q.f); if (!p) return; if (p.ld != null) { metales[q.k] = 0; ldT[q.k] = p.ld; } else { metales[q.k] = p.v; if (p.mas) masT.push(q.k); } });
  return { metales, ldT, masT };
}
function colTrazas(header, unidades) {
  const vistos = new Set();
  return header.map((h, i) => { const q = headerToMetal(h, unidades[i]); if (!q || (q.f && vistos.has(q.k))) return null; if (q.f) vistos.add(q.k); return q; });
}
/* Tabla solo de trazas: cabecera con los símbolos y la unidad en ella o en una fila de debajo, como en los informes de laboratorio */
function leerTrazas(matriz) {
  const lleno = c => String(c == null ? '' : c).trim() !== '', es = c => !!headerToMetal(c), nada = { rows: [], metales: [] };
  let m = matriz.map(r => Array.from(r)).filter(r => r.some(lleno)); if (m.length < 2) return nada;
  const enFila = Math.max(...m.slice(0, 25).map(r => r.filter(es).length)), enCol = m.filter(r => es(r[0])).length;
  let girada = false;
  if (enCol >= 3 && enCol > enFila) { const w = Math.max(...m.map(r => r.length)); m = Array.from({ length: w }, (_, i) => m.map(r => (r[i] == null ? '' : r[i]))); girada = true; }
  const hits = m.slice(0, 25).map(r => r.filter(es).length), h = hits.indexOf(Math.max(...hits)); if (!hits[h]) return nada;
  const header = m[h], TIT = /^(mdl|ldl|lld|lod|dl|units?|unidad(es)?|m[eé]todo|method|analyte|detection.*|l[ií]mite.*)$/i;
  let cuerpo = m.slice(h + 1);
  const esUnidad = r => { const c = r.filter((x, i) => es(header[i]) && lleno(x)); return c.length > 0 && c.every(x => !/^[<>-]?\s*\d/.test(String(x).trim()) && /ppm|ppb|%|pct|g\/t|[µμu]g\/|mg\/kg|ng\/g/i.test(String(x))); };
  const u = cuerpo.slice(0, 4).find(esUnidad) || [], cols = colTrazas(header, u);
  let nom = header.findIndex((x, i) => !cols[i] && /^(muestra|sample.*|id|nombre|name|c[oó]digo|ref|description|descripci[oó]n|n[ºo°]?)$/i.test(String(x == null ? '' : x).trim()));
  if (nom < 0) nom = header.findIndex((x, i) => !cols[i]);
  cuerpo = cuerpo.filter(r => !esUnidad(r) && !TIT.test(String(r[0] == null ? '' : r[0]).trim()) && header.some((x, i) => cols[i] && lleno(r[i])));
  const rows = cuerpo.map((r, i) => Object.assign({ name: nom >= 0 && lleno(r[nom]) ? String(r[nom]).trim() : `Muestra ${i + 1}`, src: {}, ox: {}, ld: [], bad: [], fallo: null, total: 0 }, ponTrazas(r, cols)));
  return { rows, metales: cols.filter(Boolean), girada };
}

const ELMAP = {}; ELEMS.concat(['F', 'Cl']).forEach(k => { ELMAP[k.toLowerCase()] = k; });
function headerToElement(h) {
  if (TRAZA.test(String(h)) || /at\.?\s*%|apfu/i.test(String(h))) return null;
  return ELMAP[cleanHeader(h).replace(/\(.*?\)|\[.*?\]/g, '').replace(/wt|peso|en p\b|[%\s.]/gi, '').toLowerCase()] || null;
}
/* Una tabla de elementos sin azufre ni arsénico y con total bajo es de un mineral con oxígeno: se pasa a óxidos */
const TOOX = { Si: ['SiO2', 2.1393], Ti: ['TiO2', 1.6685], Al: ['Al2O3', 1.8895], Cr: ['Cr2O3', 1.4616], Fe: ['FeO', 1.2865], Mn: ['MnO', 1.2912], Mg: ['MgO', 1.6583], Ca: ['CaO', 1.3992], Na: ['Na2O', 1.3480], K: ['K2O', 1.2046], P: ['P2O5', 2.2916], S: ['SO3', 2.4972], Ba: ['BaO', 1.1165], Sr: ['SrO', 1.1826], Zn: ['ZnO', 1.2447], Cu: ['CuO', 1.2518], Pb: ['PbO', 1.0772], Ni: ['NiO', 1.2726], Co: ['CoO', 1.2715], Sn: ['SnO2', 1.2696], W: ['WO3', 1.2611], Mo: ['MoO3', 1.5003], Zr: ['ZrO2', 1.3508], Nb: ['Nb2O5', 1.4305], Ta: ['Ta2O5', 1.2211], V: ['V2O5', 1.7852], U: ['UO2', 1.1344], Th: ['ThO2', 1.1379] };
function toOxides(o) {
  const v = k => o[k] || 0, t = Object.values(o).reduce((a, b) => a + b, 0);
  if (v('S') + v('As') + v('Sb') + v('Se') + v('Te') + v('Bi') >= 5 || t >= 85 || v('Cl') + v('F') >= 30) return o;
  const r = {}; Object.keys(o).forEach(k => { const c = TOOX[k]; if (c) r[c[0]] = Math.round(o[k] * c[1] * 1000) / 1000; else r[k] = o[k]; });
  return r;
}

/* ---------- Clasificación en dos pasos ----------
   Paso 1: classifyGroup(óxidos) → grupo. Paso 2: classifyMineral(grupo, óxidos) → mineral.
   ox: óxidos que muestra la tabla de cada grupo. */
const GROUPS = {
  'Feldespatos': { cls: 'Silicatos', ox: ['SiO2', 'Al2O3', 'CaO', 'Na2O', 'K2O'], how: 'Se decide por la proporción molar de anortita (Ca), albita (Na) y ortoclasa (K).' },
  'Micas':       { cls: 'Silicatos', ox: ['SiO2', 'TiO2', 'Al2O3', 'FeO', 'MnO', 'MgO', 'Na2O', 'K2O'], how: 'FeO + MgO separa las micas oscuras de la moscovita; la relación Mg/(Mg+Fe) separa flogopita de biotita.' },
  'Granates':    { cls: 'Silicatos', ox: ['SiO2', 'Al2O3', 'FeO', 'MnO', 'MgO', 'CaO'], how: 'Da nombre el catión dominante: Fe, Mn, Mg o Ca (en moles).' },
  'Piroxenos':   { cls: 'Silicatos', ox: ['SiO2', 'TiO2', 'Al2O3', 'FeO', 'MnO', 'MgO', 'CaO', 'Na2O'], how: 'Se decide por wollastonita (Ca), enstatita (Mg) y ferrosilita (Fe), en % molar.' },
  'Anfíboles':   { cls: 'Silicatos', ox: ['SiO2', 'TiO2', 'Al2O3', 'FeO', 'MnO', 'MgO', 'CaO', 'Na2O', 'K2O'], how: 'Se calcula la fórmula sobre 23 oxígenos: deciden Ca, Si, Ti y Mg/(Mg+Fe).' },
  'Olivinos':    { cls: 'Silicatos', ox: ['SiO2', 'FeO', 'MnO', 'MgO', 'CaO'], how: 'Se decide por el catión: Mg (forsterita), Fe (fayalita), Mn (tefroíta) o Ca con Mg (monticellita).' },
  'Cordieritas': { cls: 'Silicatos', ox: ['SiO2', 'Al2O3', 'FeO', 'MgO'], how: 'Se decide por la proporción molar de Mg y Fe.' },
  'Turmalinas':  { cls: 'Silicatos', ox: ['SiO2', 'TiO2', 'Al2O3', 'FeO', 'MgO', 'CaO', 'Na2O'], how: 'Se decide por la proporción molar de Mg y Fe. El boro no se mide, por eso el total es bajo.' },
  'Sílice':      { cls: 'Silicatos', ox: ['SiO2'], how: 'SiO₂ casi puro.' },
  'Óxidos':      { cls: 'Óxidos', ox: ['TiO2', 'Cr2O3', 'Fe2O3', 'FeO', 'MnO'], how: 'Se decide por el óxido dominante. Magnetita y hematita necesitan FeO y Fe₂O₃ por separado.' },
  'Carbonatos':  { cls: 'Carbonatos', ox: ['CaO', 'MgO', 'FeO', 'CO2'], how: 'Se decide por CaO, MgO y FeO.' },
  'Sulfatos':    { cls: 'Sulfatos', ox: ['SO3', 'CaO', 'BaO', 'H2O'], how: 'BaO indica barita; H₂O indica yeso.' },
  'Fosfatos':    { cls: 'Fosfatos', ox: ['P2O5', 'CaO', 'F', 'Cl'], how: 'Se decide por F y Cl.' },
  'Haluros':     { cls: 'Haluros', ox: ['Cl', 'F', 'Na2O', 'K2O', 'CaO'], how: 'Se decide por el halógeno (Cl o F) y el catión que lo acompaña.' }
};
const NOGROUP = 'Sin clasificar';
const MW = { SiO2: 60.083, TiO2: 79.865, Al2O3: 101.961, Cr2O3: 151.989, Fe2O3: 159.687, FeO: 71.844, MnO: 70.937, MgO: 40.304, CaO: 56.077, Na2O: 61.979, K2O: 94.195 };
const val = (o, k) => (typeof o[k] === 'number' && isFinite(o[k])) ? o[k] : 0;
const mol = (o, k) => val(o, k) / MW[k];
const f0 = x => String(Math.round(x));

/* ---------- Catálogo de minerales ----------
   grupo: nombre=fórmula ideal. Con * delante, el mineral ya lo nombra una regla propia del grupo.
   El comparador busca la fórmula más parecida a los átomos medidos (sin contar O ni H). */
const CATALOG = {
  'Feldespatos': '*Feldespato potásico=KAlSi3O8;*Albita=NaAlSi3O8;*Anortita=CaAl2Si2O8;Celsiana=BaAl2Si2O8',
  'Micas': '*Moscovita=KAl3Si3O10(OH)2;*Flogopita=KMg3AlSi3O10(OH)2;*Annita=KFe3AlSi3O10(OH)2;Paragonita=NaAl3Si3O10(OH)2;Margarita=CaAl4Si2O10(OH)2;Lepidolita=KLi2AlSi4O10F2;Zinnwaldita=KLiFeAl2Si3O10F2;Celadonita=KMgFeSi4O10(OH)2',
  'Granates': '*Almandino=Fe3Al2Si3O12;*Piropo=Mg3Al2Si3O12;*Espesartina=Mn3Al2Si3O12;*Grosularia=Ca3Al2Si3O12;Andradita=Ca3Fe2Si3O12;Uvarovita=Ca3Cr2Si3O12',
  'Piroxenos': '*Enstatita=MgSiO3;*Ferrosilita=FeSiO3;*Diópsido=CaMgSi2O6;*Hedenbergita=CaFeSi2O6;*Augita=Ca0.7Mg0.9Fe0.3Al0.2Si1.9O6;Jadeíta=NaAlSi2O6;Egirina=NaFeSi2O6;Onfacita=Na0.5Ca0.5Mg0.5Al0.5Si2O6;Espodumena=LiAlSi2O6;Johannsenita=CaMnSi2O6',
  'Anfíboles': '*Tremolita=Ca2Mg5Si8O22(OH)2;*Ferroactinolita=Ca2Fe5Si8O22(OH)2;*Hornblenda=Ca2Mg4Al2Si7O22(OH)2;*Pargasita=NaCa2Mg4Al3Si6O22(OH)2;*Cummingtonita=Mg7Si8O22(OH)2;*Grunerita=Fe7Si8O22(OH)2;*Kaersutita=NaCa2Mg4TiAl2Si6O23(OH);Glaucofana=Na2Mg3Al2Si8O22(OH)2;Riebeckita=Na2Fe5Si8O22(OH)2;Arfvedsonita=Na3Fe5Si8O22(OH)2;Richterita=Na2CaMg5Si8O22(OH)2',
  'Olivinos': '*Forsterita=Mg2SiO4;*Fayalita=Fe2SiO4;*Tefroíta=Mn2SiO4;*Monticellita=CaMgSiO4',
  'Cordieritas': '*Cordierita=Mg2Al4Si5O18;*Sekaninaíta=Fe2Al4Si5O18',
  'Turmalinas': '*Chorlo=NaFe3Al6B3Si6O27(OH)4;*Dravita=NaMg3Al6B3Si6O27(OH)4;*Elbaíta=NaLi1.5Al7.5B3Si6O27(OH)4;Uvita=CaMg4Al5B3Si6O27(OH)4',
  'Sílice': '*Cuarzo=SiO2;Ópalo=SiO2·0.5H2O',
  'Epidotas': 'Epidota=Ca2Al2FeSi3O12(OH);Clinozoisita=Ca2Al3Si3O12(OH);Zoisita=Ca2Al3Si3O12(OH);Piemontita=Ca2Al2MnSi3O12(OH);Allanita=CeCaAl2FeSi3O12(OH)',
  'Cloritas': 'Clinocloro=Mg5Al2Si3O10(OH)8;Chamosita=Fe5Al2Si3O10(OH)8;Pennantita=Mn5Al2Si3O10(OH)8;Sudoíta=Mg2Al4Si3O10(OH)8;Cookeíta=LiAl5Si3O10(OH)8',
  'Serpentinas y talco': 'Crisotilo=Mg3Si2O5(OH)4;Lizardita=Mg3Si2O5(OH)4;Antigorita=Mg3Si2O5(OH)4;Talco=Mg3Si4O10(OH)2;Pirofilita=Al2Si4O10(OH)2;Greenalita=Fe3Si2O5(OH)4;Minnesotaíta=Fe3Si4O10(OH)2;Népouíta=Ni3Si2O5(OH)4;Sepiolita=Mg4Si6O15(OH)2·6H2O',
  'Arcillas': 'Caolinita=Al2Si2O5(OH)4;Dickita=Al2Si2O5(OH)4;Haloisita=Al2Si2O5(OH)4·2H2O;Montmorillonita=Na0.33Al1.67Mg0.33Si4O10(OH)2·4H2O;Beidellita=Na0.33Al2.33Si3.67O10(OH)2·4H2O;Nontronita=Na0.33Fe2Al0.33Si3.67O10(OH)2·4H2O;Saponita=Ca0.17Mg3Al0.33Si3.67O10(OH)2·4H2O;Illita=K0.65Al2.65Si3.35O10(OH)2;Glauconita=K0.8Fe1.4Mg0.4Al0.5Si3.7O10(OH)2;Paligorskita=MgAlSi4O10(OH)·4H2O',
  'Zeolitas': 'Analcima=NaAlSi2O6·H2O;Natrolita=Na2Al2Si3O10·2H2O;Mesolita=Na2Ca2Al6Si9O30·8H2O;Escolecita=CaAl2Si3O10·3H2O;Thomsonita=NaCa2Al5Si5O20·6H2O;Laumontita=CaAl2Si4O12·4H2O;Chabazita=CaAl2Si4O12·6H2O;Heulandita=CaAl2Si7O18·6H2O;Estilbita=NaCa4Al9Si27O72·28H2O;Clinoptilolita=NaKAl2Si10O24·8H2O;Mordenita=Na2Al2Si10O24·7H2O;Filipsita=KCaAl3Si5O16·6H2O',
  'Feldespatoides': 'Nefelina=Na3KAl4Si4O16;Leucita=KAlSi2O6;Kalsilita=KAlSiO4;Sodalita=Na8Al6Si6O24Cl2;Cancrinita=Na6Ca2Al6Si6O24(CO3)2;Haüyna=Na6Ca2Al6Si6O24(SO4)2;Noseana=Na8Al6Si6O24SO4;Marialita=Na4Al3Si9O24Cl;Meionita=Ca4Al6Si6O24CO3',
  'Aluminosilicatos': 'Andalucita=Al2SiO5;Cianita=Al2SiO5;Sillimanita=Al2SiO5;Mullita=Al6Si2O13;Topacio=Al2SiO4F2;Estaurolita=Fe2Al9Si4O23(OH);Cloritoide=FeAl2SiO5(OH)2;Dumortierita=Al7BSi3O18',
  'Otros silicatos': 'Circón=ZrSiO4;Torita=ThSiO4;Coffinita=USiO4;Titanita=CaTiSiO5;Berilo=Be3Al2Si6O18;Fenaquita=Be2SiO4;Wollastonita=CaSiO3;Rodonita=CaMn4Si5O15;Piroxmangita=MnSiO3;Pectolita=NaCa2Si3O8(OH);Vesubiana=Ca19Al10Mg3Si18O69(OH)9;Prehnita=Ca2Al2Si3O10(OH)2;Pumpellyita=Ca2MgAl2Si3O11(OH)2·H2O;Lawsonita=CaAl2Si2O7(OH)2·H2O;Åkermanita=Ca2MgSi2O7;Gehlenita=Ca2Al2SiO7;Axinita=Ca2FeAl2BSi4O15(OH);Datolita=CaBSiO4(OH);Danburita=CaB2Si2O8;Petalita=LiAlSi4O10;Eucriptita=LiAlSiO4;Willemita=Zn2SiO4;Hemimorfita=Zn4Si2O7(OH)2·H2O;Crisocola=CuSiO3·2H2O;Dioptasa=CuSiO3·H2O;Norbergita=Mg3SiO4F2;Condrodita=Mg5Si2O8F2;Ilvaíta=CaFe3Si2O8(OH);Benitoíta=BaTiSi3O9;Apofilita=KCa4Si8O20F·8H2O;Larnita=Ca2SiO4;Xonotlita=Ca6Si6O17(OH)2;Tobermorita=Ca5Si6O17·5H2O;Uranofana=CaU2Si2O10(OH)2·5H2O',
  'Óxidos': '*Cromita=FeCr2O4;*Rutilo=TiO2;*Ilmenita=FeTiO3;*Magnetita=Fe3O4;*Hematita=Fe2O3;Corindón=Al2O3;Espinela=MgAl2O4;Hercinita=FeAl2O4;Gahnita=ZnAl2O4;Magnesiocromita=MgCr2O4;Ulvöespinela=Fe2TiO4;Franklinita=ZnFe2O4;Jacobsita=MnFe2O4;Magnesioferrita=MgFe2O4;Pseudobrookita=Fe2TiO5;Geikielita=MgTiO3;Pirofanita=MnTiO3;Perovskita=CaTiO3;Casiterita=SnO2;Pirolusita=MnO2;Hausmannita=Mn3O4;Cuprita=Cu2O;Tenorita=CuO;Cincita=ZnO;Periclasa=MgO;Bunsenita=NiO;Uraninita=UO2;Torianita=ThO2;Baddeleyita=ZrO2;Crisoberilo=BeAl2O4;Columbita-(Fe)=FeNb2O6;Columbita-(Mn)=MnNb2O6;Tantalita-(Fe)=FeTa2O6;Tantalita-(Mn)=MnTa2O6;Pirocloro=NaCaNb2O6F;Microlita=NaCaTa2O6F;Arsenolita=As2O3;Senarmontita=Sb2O3',
  'Hidróxidos': 'Goethita=FeO(OH);Lepidocrocita=FeO(OH);Gibbsita=Al(OH)3;Diásporo=AlO(OH);Böhmita=AlO(OH);Brucita=Mg(OH)2;Manganita=MnO(OH);Portlandita=Ca(OH)2',
  'Carbonatos': '*Calcita=CaCO3;*Dolomita=CaMg(CO3)2;*Magnesita=MgCO3;*Siderita=FeCO3;Ankerita=CaFe(CO3)2;Kutnohorita=CaMn(CO3)2;Rodocrosita=MnCO3;Smithsonita=ZnCO3;Cerusita=PbCO3;Estroncianita=SrCO3;Witherita=BaCO3;Malaquita=Cu2CO3(OH)2;Azurita=Cu3(CO3)2(OH)2;Hidrocincita=Zn5(CO3)2(OH)6;Gaspeíta=NiCO3;Esferocobaltita=CoCO3;Bastnasita=CeCO3F;Natrón=Na2CO3·10H2O;Trona=Na3H(CO3)2·2H2O;Dawsonita=NaAlCO3(OH)2;Hidromagnesita=Mg5(CO3)4(OH)2·4H2O;Huntita=CaMg3(CO3)4',
  'Sulfatos': 'Yeso=CaSO4·2H2O;Anhidrita=CaSO4;Barita=BaSO4;Celestina=SrSO4;Anglesita=PbSO4;Epsomita=MgSO4·7H2O;Kieserita=MgSO4·H2O;Thenardita=Na2SO4;Mirabilita=Na2SO4·10H2O;Glauberita=Na2Ca(SO4)2;Polihalita=K2Ca2Mg(SO4)4·2H2O;Alunita=KAl3(SO4)2(OH)6;Natroalunita=NaAl3(SO4)2(OH)6;Jarosita=KFe3(SO4)2(OH)6;Natrojarosita=NaFe3(SO4)2(OH)6;Plumbojarosita=PbFe6(SO4)4(OH)12;Schwertmannita=Fe8O8(OH)6SO4;Melanterita=FeSO4·7H2O;Calcantita=CuSO4·5H2O;Brochantita=Cu4SO4(OH)6;Antlerita=Cu3SO4(OH)4;Goslarita=ZnSO4·7H2O;Alumbre potásico=KAl(SO4)2·12H2O;Halotriquita=FeAl2(SO4)4·22H2O',
  'Fosfatos': '*Fluorapatito=Ca5(PO4)3F;*Cloroapatito=Ca5(PO4)3Cl;*Hidroxiapatito=Ca5(PO4)3(OH);Monacita=CePO4;Xenotima=YPO4;Vivianita=Fe3(PO4)2·8H2O;Turquesa=CuAl6(PO4)4(OH)8·4H2O;Wavellita=Al3(PO4)2(OH)3·5H2O;Variscita=AlPO4·2H2O;Estrengita=FePO4·2H2O;Berlinita=AlPO4;Ambligonita=LiAlPO4F;Trifilita=LiFePO4;Litiofilita=LiMnPO4;Lazulita=MgAl2(PO4)2(OH)2;Brushita=CaHPO4·2H2O;Whitlockita=Ca9Mg(PO4)6(HPO4);Crandallita=CaAl3(PO4)(HPO4)(OH)6;Eosforita=MnAlPO4(OH)2·H2O;Piromorfita=Pb5(PO4)3Cl;Autunita=CaU2P2O12·11H2O;Torbernita=CuU2P2O12·12H2O',
  'Arseniatos y vanadatos': 'Mimetita=Pb5(AsO4)3Cl;Vanadinita=Pb5(VO4)3Cl;Descloizita=PbZnVO4(OH);Escorodita=FeAsO4·2H2O;Adamita=Zn2AsO4(OH);Olivenita=Cu2AsO4(OH);Eritrina=Co3(AsO4)2·8H2O;Annabergita=Ni3(AsO4)2·8H2O;Carnotita=K2U2V2O12·3H2O;Tyuyamunita=CaU2V2O12·6H2O',
  'Wolframatos y molibdatos': 'Scheelita=CaWO4;Ferberita=FeWO4;Hübnerita=MnWO4;Wolframita=Fe0.5Mn0.5WO4;Stolzita=PbWO4;Wulfenita=PbMoO4;Powellita=CaMoO4;Crocoíta=PbCrO4',
  'Boratos': 'Bórax=Na2B4O7·10H2O;Kernita=Na2B4O7·4H2O;Ulexita=NaCaB5O9·8H2O;Colemanita=Ca2B6O11·5H2O;Boracita=Mg3B7O13Cl;Ludwigita=Mg2FeBO5;Howlita=Ca2B5SiO9(OH)5',
  'Haluros': '*Halita=NaCl;*Silvina=KCl;*Fluorita=CaF2;Carnalita=KMgCl3·6H2O;Criolita=Na3AlF6;Clorargirita=AgCl;Atacamita=Cu2Cl(OH)3;Bischofita=MgCl2·6H2O;Sellaíta=MgF2;Calomelano=HgCl',
  'Sulfuros': 'Pirita=FeS2;Marcasita=FeS2;Pirrotina=Fe0.9S;Troilita=FeS;Calcopirita=CuFeS2;Bornita=Cu5FeS4;Calcosina=Cu2S;Digenita=Cu9S5;Covellina=CuS;Cubanita=CuFe2S3;Galena=PbS;Blenda (esfalerita)=ZnS;Cinabrio=HgS;Estibina=Sb2S3;Bismutina=Bi2S3;Molibdenita=MoS2;Arsenopirita=FeAsS;Rejalgar=AsS;Oropimente=As2S3;Acantita (argentita)=Ag2S;Pentlandita=Fe4.5Ni4.5S8;Millerita=NiS;Violarita=FeNi2S4;Linneíta=Co3S4;Carrollita=CuCo2S4;Cobaltita=CoAsS;Gersdorffita=NiAsS;Niquelina=NiAs;Löllingita=FeAs2;Safflorita=CoAs2;Rammelsbergita=NiAs2;Escuterudita=CoAs3;Estannita=Cu2FeSnS4;Greenockita=CdS;Alabandita=MnS;Clausthalita=PbSe;Altaíta=PbTe;Calaverita=AuTe2;Silvanita=AuAgTe4;Hessita=Ag2Te;Tetradimita=Bi2Te2S;Esperrilita=PtAs2;Cooperita=PtS;Laurita=RuS2',
  'Sulfosales': 'Tetraedrita=Cu10Fe2Sb4S13;Tennantita=Cu10Fe2As4S13;Freibergita=Ag6Cu4Fe2Sb4S13;Enargita=Cu3AsS4;Luzonita=Cu3AsS4;Famatinita=Cu3SbS4;Proustita=Ag3AsS3;Pirargirita=Ag3SbS3;Estefanita=Ag5SbS4;Polibasita=Ag16Sb2S11;Miargirita=AgSbS2;Boulangerita=Pb5Sb4S11;Bournonita=PbCuSbS3;Jamesonita=Pb4FeSb6S14;Zinkenita=Pb9Sb22S42;Berthierita=FeSb2S4;Cosalita=Pb2Bi2S5;Aikinita=PbCuBiS3;Germanita=Cu13Fe2Ge2S16',
  'Elementos nativos': 'Oro=Au;Electro=Au0.6Ag0.4;Plata=Ag;Cobre=Cu;Platino=Pt;Hierro=Fe;Mercurio=Hg;Bismuto=Bi;Arsénico=As;Antimonio=Sb;Telurio=Te;Azufre=S'
};
const NEWCLS = { 'Epidotas': 'Silicatos', 'Cloritas': 'Silicatos', 'Serpentinas y talco': 'Silicatos', 'Arcillas': 'Silicatos', 'Zeolitas': 'Silicatos', 'Feldespatoides': 'Silicatos', 'Aluminosilicatos': 'Silicatos', 'Otros silicatos': 'Silicatos',
  'Hidróxidos': 'Óxidos', 'Arseniatos y vanadatos': 'Fosfatos y afines', 'Wolframatos y molibdatos': 'Wolframatos y molibdatos', 'Boratos': 'Boratos', 'Sulfuros': 'Sulfuros y sulfosales', 'Sulfosales': 'Sulfuros y sulfosales', 'Elementos nativos': 'Elementos nativos' };
const NEWOX = { 'Hidróxidos': ['Al2O3', 'Fe2O3', 'MnO', 'MgO', 'CaO', 'H2O'], 'Arseniatos y vanadatos': ['As2O5', 'V2O5', 'PbO', 'ZnO', 'CuO', 'FeO'], 'Wolframatos y molibdatos': ['WO3', 'MoO3', 'CaO', 'FeO', 'MnO', 'PbO'], 'Boratos': ['B2O3', 'CaO', 'MgO', 'Na2O', 'H2O'],
  'Sulfuros': ['S', 'Fe', 'Cu', 'Pb', 'Zn', 'As', 'Ni', 'Co'], 'Sulfosales': ['S', 'Cu', 'Ag', 'Pb', 'Sb', 'As', 'Bi', 'Fe', 'Zn'], 'Elementos nativos': ['Au', 'Ag', 'Cu', 'S', 'Pt', 'Bi'] };
const RULED = Object.keys(GROUPS);                       /* grupos con regla propia */
GROUPS['Fosfatos'].cls = 'Fosfatos y afines';
Object.keys(NEWCLS).forEach(g => { GROUPS[g] = { cls: NEWCLS[g], ox: NEWOX[g] || ['SiO2', 'Al2O3', 'FeO', 'MgO', 'CaO', 'Na2O', 'K2O'], how: 'Se compara tu análisis con la fórmula ideal de cada mineral del grupo y se propone la más parecida.' }; });

const AW = { H: 1.008, Li: 6.94, Be: 9.012, B: 10.81, C: 12.011, O: 15.999, F: 18.998, Na: 22.990, Mg: 24.305, Al: 26.982, Si: 28.085, P: 30.974, S: 32.06, Cl: 35.45, K: 39.098, Ca: 40.078, Ti: 47.867, V: 50.942, Cr: 51.996, Mn: 54.938, Fe: 55.845, Co: 58.933, Ni: 58.693, Cu: 63.546, Zn: 65.38, Ga: 69.723, Ge: 72.63, As: 74.922, Se: 78.971, Rb: 85.468, Sr: 87.62, Y: 88.906, Zr: 91.224, Nb: 92.906, Mo: 95.95, Ru: 101.07, Pd: 106.42, Ag: 107.868, Cd: 112.414, Sn: 118.71, Sb: 121.76, Te: 127.6, Cs: 132.905, Ba: 137.327, La: 138.905, Ce: 140.116, Pr: 140.908, Nd: 144.242, Sm: 150.36, Gd: 157.25, Dy: 162.5, Er: 167.259, Yb: 173.045, Hf: 178.49, Ta: 180.948, W: 183.84, Pt: 195.084, Au: 196.967, Hg: 200.592, Pb: 207.2, Bi: 208.98, Th: 232.038, U: 238.029 };
function parseFormula(f) {
  const out = {};
  f.split('·').forEach((seg, i) => {
    let k = 1; if (i) { const q = seg.match(/^[\d.]+/); if (q) { k = +q[0]; seg = seg.slice(q[0].length); } }
    const st = [{}];
    const re = /([A-Z][a-z]?)([\d.]*)|(\()|\)([\d.]*)/g; let x;
    while ((x = re.exec(seg))) {
      if (x[1]) st[st.length - 1][x[1]] = (st[st.length - 1][x[1]] || 0) + (x[2] ? +x[2] : 1);
      else if (x[3]) st.push({});
      else { const t = st.pop(), n = x[4] ? +x[4] : 1; Object.keys(t).forEach(e => { st[st.length - 1][e] = (st[st.length - 1][e] || 0) + t[e] * n; }); }
    }
    Object.keys(st[0]).forEach(e => { out[e] = (out[e] || 0) + st[0][e] * k; });
  });
  return out;
}
const massOf = p => Object.keys(p).reduce((s, e) => s + AW[e] * p[e], 0);
/* Cada columna posible → su elemento, cuántos átomos lleva y su masa */
const KEYINFO = {};
KEYS.forEach(k => {
  if (k === 'H2O') { KEYINFO[k] = { e: 'H', n: 2, m: massOf(parseFormula(k)) }; return; }
  const p = parseFormula(k), e = Object.keys(p).find(x => x !== 'O'); KEYINFO[k] = { e, n: p[e], m: massOf(p) };
});
const DEFKEY = {}; KEYS.forEach(k => { const e = KEYINFO[k].e; if (!DEFKEY[e] && !ELEMS.includes(k)) DEFKEY[e] = k; });
const LIGHT = new Set(['C', 'B', 'Li', 'Be', 'F', 'Cl']);        /* a menudo no se miden */
const PART = {}; [['Mg', 'Fe', 'Mn', 'Ni', 'Co', 'Zn', 'Cd'], ['Nb', 'Ta'], ['As', 'Sb'], ['La', 'Ce', 'Pr', 'Nd', 'Sm', 'Gd', 'Dy', 'Er', 'Yb', 'Y'], ['Zr', 'Hf'], ['Au', 'Ag', 'Hg']].forEach((g, i) => g.forEach(e => { PART[e] = i + 1; }));
const ARSEN = new Set(['FeAsS', 'CoAsS', 'NiAsS', 'FeAs2', 'CoAs2', 'NiAs2', 'NiAs', 'CoAs3']);
const CAT = [];
Object.keys(CATALOG).forEach(g => CATALOG[g].split(';').forEach(t => {
  const i = t.lastIndexOf('='), r = t[0] === '*', name = t.slice(r ? 1 : 0, i), f = t.slice(i + 1), p = parseFormula(f);
  CAT.push({ g, name, f, r, p, mass: massOf(p), els: Object.keys(p).filter(e => e !== 'O' && e !== 'H') });
}));
const isElemental = o => ELEMS.some(k => k !== 'F' && k !== 'Cl' && val(o, k) > 0);

/* Compara un análisis con una entrada: 1 = idéntico */
function scoreEntry(a, c) {
  const els = c.els.filter(e => !(LIGHT.has(e) && !(e in a.at)));
  if (!els.length) return 0;
  const sm = els.reduce((s, e) => s + c.p[e], 0), dif = {}, gs = {};
  let d = 0;
  const ars = ARSEN.has(c.f);                                    /* S y As se sustituyen en estos */
  const add = (e, x) => { dif[e] = (dif[e] || 0) + x; };
  Object.keys(a.at).forEach(e => add(e, a.at[e] / a.sum)); els.forEach(e => add(e, -c.p[e] / sm));
  Object.keys(dif).forEach(e => { const g = ars && (e === 'S' || e === 'As') ? 'SA' : PART[e]; if (!g) d += Math.abs(dif[e]); else { gs[g] = gs[g] || [0, 0]; gs[g][0] += dif[e]; gs[g][1] += Math.abs(dif[e]); } });
  Object.values(gs).forEach(([n, t]) => { d += Math.abs(n) + 0.3 * (t - Math.abs(n)); });
  let tot = els.reduce((s, e) => { const k = a.key[e] || (a.elem ? e : DEFKEY[e]) || e, q = KEYINFO[k] || { n: 1, m: AW[e] }; return s + c.p[e] / q.n * q.m; }, 0) / c.mass * 100;
  const w = (c.p.H || 0) / 2 * 18.015 / c.mass * 100;
  if (a.h2o != null) tot += w;
  const over = Math.max(0, Math.abs(tot - a.total) - 3) * 0.012 + (a.h2o != null ? Math.max(0, Math.abs(w - a.h2o) - 1.5) * 0.01 : 0);
  return Math.max(0, 1 - d / 2 - over);
}
function atoms(o) {
  const a = { at: {}, key: {}, sum: 0, total: 0, h2o: o.H2O == null ? null : val(o, 'H2O'), elem: isElemental(o) };
  KEYS.forEach(k => {
    if (o[k] == null) return; const x = val(o, k), q = KEYINFO[k]; a.total += x;
    if (q.e === 'H') return;
    if (x > 0 || LIGHT.has(q.e)) { a.at[q.e] = (a.at[q.e] || 0) + x / q.m * q.n; a.sum += x / q.m * q.n; if (x > 0 || !a.key[q.e]) a.key[q.e] = k; }
  });
  return a;
}
function matches(o, group) {
  const a = atoms(o); if (!(a.sum > 0)) return [];
  return CAT.filter(c => !group || c.g === group).map(c => ({ c, s: scoreEntry(a, c), a })).sort((x, y) => y.s - x.s);
}
const pc = s => f0(Math.min(1, s) * 100) + ' %';
const subF = f => f.replace(/\d+(\.\d+)?/g, (x, _d, i, all) => all[i - 1] === '·' ? x.replace('.', ',') : x.replace('.', ',').replace(/\d/g, d => SUBS[+d]));
/* Mejor mineral del catálogo dentro de un grupo; junta los que tienen la misma química */
function catHit(group, o) {
  const l = matches(o, group); if (!l.length) return null;
  const b = l[0], same = l.filter(x => x.s >= b.s - 0.02 && x.c.els.filter(e => !LIGHT.has(e)).join() === b.c.els.filter(e => !LIGHT.has(e)).join() && ratio(x.c) === ratio(b.c));
  const miss = b.c.els.filter(e => LIGHT.has(e) && !(e in b.a.at));
  return { c: b.c, s: b.s, a: b.a, names: same.map(x => x.c.name), ruled: b.c.r, miss };
}
const ratio = c => { const e = c.els.filter(x => !LIGHT.has(x)), t = e.reduce((s, x) => s + c.p[x], 0) || 1; return e.map(x => Math.round(c.p[x] / t * 50)).join(); };
const joinNames = n => n.length < 2 ? n[0] : n.slice(0, -1).join(', ') + ' o ' + n[n.length - 1];
const SILRULE = new Set(['Feldespatos', 'Micas', 'Granates', 'Piroxenos', 'Anfíboles', 'Olivinos', 'Cordieritas', 'Turmalinas']);
/* Donde ya hay regla, el catálogo exige más parecido; y más aún si depende de litio sin medir */
const usesCat = (group, h) => h && !h.ruled && h.s >= (SILRULE.has(group) ? (h.miss.includes('Li') ? 0.97 : 0.92) : RULED.includes(group) ? 0.88 : 0.8);
function catStructural(h) {
  const els = h.c.els.filter(e => h.a.at[e] > 0), ideal = h.c.els.filter(e => e in h.a.at).reduce((s, e) => s + h.c.p[e], 0);
  const k = ideal / h.a.sum, list = Object.keys(h.a.at).filter(e => h.a.at[e] * k >= 0.005).sort((x, y) => (els.indexOf(x) + 1 || 99) - (els.indexOf(y) + 1 || 99));
  const s = Math.min(1, h.s) * 100, two = x => x.toFixed(0);
  return { parts: list.map(e => [[e, h.a.at[e] * k]]), tail: '', sites: [], ok: h.s >= 0.93, bad: `Coincide un ${two(s)} % con ${subF(h.c.f)}`, note: `Fórmula ideal: ${subF(h.c.f)}. Coincidencia: ${two(s)} %` };
}


function classifyGroup(o) {
  const v = k => val(o, k);
  const total = KEYS.reduce((s, k) => s + v(k), 0);
  if (total <= 0) return { total, check: '', group: 'Sin datos', reason: 'Todos los valores son 0 o están vacíos.' };
  const [S, T, A, F3, F, Mn, Mg, Ca, Na, K, H] = ['SiO2', 'TiO2', 'Al2O3', 'Fe2O3', 'FeO', 'MnO', 'MgO', 'CaO', 'Na2O', 'K2O', 'H2O'].map(v);
  const dry = total - H, fm = F + 0.9 * F3 + Mg, bas = F + Mn + Mg + Ca;
  const t = k => `${lab(k)} ${f1(v(k))} %`;
  let group = NOGROUP, why = 'La química no encaja en ningún grupo del catálogo. Puede ser otro mineral, una mezcla o una roca. Si sabes el grupo, elígelo en la lista.';
  const set = (g, w) => { group = g; why = w; };
  /* Catálogo: manda si la coincidencia es casi exacta, en los minerales de elementos y fuera de los silicatos con regla */
  const all = matches(o), best = all[0], bestR = all.find(x => x.c.r), B = best && !best.c.r ? best : null;
  const cat = x => set(x.c.g, `lo más parecido es ${x.c.name}, ${subF(x.c.f)}, con una coincidencia del ${pc(x.s)}`);
  const open = v('SO3') >= 15 || v('P2O5') >= 20 || v('CO2') >= 20 || S < 10 || v('Cl') + v('F') >= 30;
  if (isElemental(o)) { if (best && best.s >= 0.85) cat(best); }
  else if (B && B.s >= 0.97 && B.s > (bestR ? bestR.s : 0) + 0.01) cat(B);
  else if (B && B.s >= 0.9 && open) cat(B);
  else if (v('Cl') + v('F') >= 30) set('Haluros', `Cl + F = ${f1(v('Cl') + v('F'))} % (≥ 30)`);
  else if (v('SO3') >= 15) set('Sulfatos', `${t('SO3')} (≥ 15)`);
  else if (v('P2O5') >= 20) set('Fosfatos', `${t('P2O5')} (≥ 20)`);
  else if (v('CO2') >= 20) set('Carbonatos', `${t('CO2')} (≥ 20)`);
  else if (S >= 95) set('Sílice', `${t('SiO2')} (≥ 95)`);
  else if (S < 10) set('Óxidos', `${t('SiO2')} (< 10) y sin sulfato, fosfato ni carbonato`);
  else if (K >= 5 && K <= 13 && S >= 30 && S <= 54 && A >= 9)
    set('Micas', `${t('K2O')} (5–13), ${t('SiO2')} (30–54) y ${t('Al2O3')} (≥ 9)`);
  else if (S >= 32 && S <= 40 && A >= 24 && Na >= 1 && Na <= 3.5 && K < 0.5 && dry >= 78 && dry <= 92)
    set('Turmalinas', `${t('SiO2')} (32–40), ${t('Al2O3')} (≥ 24), ${t('Na2O')} (1–3,5) y total bajo, ${f1(dry)} %, por el boro no medido`);
  else if (S >= 20 && S <= 34 && A >= 12 && A <= 30 && fm >= 22 && Ca < 1.5 && Na < 1 && K < 1 && dry >= 80 && dry <= 93)
    set('Cloritas', `${t('SiO2')} (20–34), ${t('Al2O3')} (12–30), FeO + MgO = ${f1(fm)} % (≥ 22), casi sin CaO, Na₂O ni K₂O, y total sin agua de ${f1(dry)} %`);
  else if (S >= 33 && S <= 46 && A >= 15 && bas >= 25 && Na + K < 1.5)
    set('Granates', `${t('SiO2')} (33–46), ${t('Al2O3')} (≥ 15) y FeO + MnO + MgO + CaO = ${f1(bas)} % (≥ 25)`);
  else if (S >= 45 && S <= 52 && A >= 28 && fm >= 10 && Ca < 1.5 && Na + K < 1.5)
    set('Cordieritas', `${t('SiO2')} (45–52), ${t('Al2O3')} (≥ 28), FeO + MgO = ${f1(fm)} % (≥ 10) y casi sin CaO, Na₂O ni K₂O`);
  else if (S >= 42 && S <= 70 && A >= 17.5 && fm < 2 && Ca + Na + K >= 8)
    set('Feldespatos', `${t('SiO2')} (42–70), ${t('Al2O3')} (≥ 17,5), CaO + Na₂O + K₂O = ${f1(Ca + Na + K)} % (≥ 8) y casi sin Fe ni Mg`);
  else if (S < 44 && A < 2 && bas >= 50) set('Olivinos', `${t('SiO2')} (< 44), ${t('Al2O3')} (< 2) y FeO + MnO + MgO + CaO = ${f1(bas)} % (≥ 50)`);
  else if (S >= 38 && S <= 60 && A < 16 && bas >= 25 && K < 3 && (H >= 1 ? H <= 4 : dry >= 92 && dry < 98.3))
    set('Anfíboles', `FeO + MnO + MgO + CaO = ${f1(bas)} % (≥ 25) y total sin agua de ${f1(dry)} % (92–98,3), propio de un mineral con OH`);
  else if (S >= 44 && S <= 60 && A < 10 && bas >= 30 && H < 1 && dry >= 98.3)
    set('Piroxenos', `${t('SiO2')} (44–60), ${t('Al2O3')} (< 10), FeO + MnO + MgO + CaO = ${f1(bas)} % (≥ 30) y total sin agua de ${f1(dry)} % (≥ 98,3)`);
  if (group === NOGROUP && B && B.s >= 0.9) cat(B);
  if (group === NOGROUP && best) why = `${why.replace(/\.$/, '')}. Lo más parecido del catálogo es ${best.c.name} (${pc(best.s)}), y no llega al mínimo`;
  /* Sin H2O medida, los minerales con agua o boro suman menos de 100 */
  const range = H > 0 && group !== 'Haluros' ? [95, 102] : ({ Micas: [91, 98], 'Anfíboles': [92, 99], Turmalinas: [80, 92], Cloritas: [80, 93], Haluros: [95, 125] }[group] || [95, 102]);
  if (B && B.c.g === group && B.s >= 0.9) { range[0] = 0; range[1] = 130; }   /* el total ya entra en la coincidencia */
  return { total, check: total >= range[0] && total <= range[1] ? 'OK' : 'Revisar total', group, reason: why.replace(/\.?$/, '.') };
}

/* Paso 2: el nombre del mineral dentro del grupo elegido */
function classifyMineral(group, o, feT, obs) {
  const v = k => val(o, k), m = k => mol(o, k);
  const pct = (...p) => { const s = p.reduce((a, b) => a + b, 0) || 1; return p.map(x => x / s * 100); };
  const R = (mineral, detail) => ({ mineral, detail: detail || '' });
  const need = (GROUPS[group] || { ox: [] }).ox;
  if (!GROUPS[group]) return R('—', 'Elige un grupo.');
  if (!KEYS.some(k => v(k) > 0)) return R('—', 'Escribe los datos de la muestra.');
  const hit = catHit(group, o);
  if (usesCat(group, hit)) return R(joinNames(hit.names), `Coincide un ${pc(hit.s)} con ${subF(hit.c.f)}` + (hit.names.length > 1 ? '. Misma química: hay que separarlos por su estructura o su aspecto' : '') + (hit.miss.length ? `. ${hit.miss.join(' y ')} no medido` : ''));
  if (!RULED.includes(group) || isElemental(o)) return R('Mineral indeterminado', hit ? `Lo más parecido del grupo: ${hit.names[0]} (${pc(hit.s)})` : '');
  const S = v('SiO2'), A = v('Al2O3'), F = v('FeO'), Mg = v('MgO'), Ca = v('CaO');
  const fe = m('FeO') + 2 * m('Fe2O3');
  const mgn = (m('MgO') + fe) > 0 ? m('MgO') / (m('MgO') + fe) : 0;
  const mgTxt = `Mg/(Mg+Fe) = ${mgn.toFixed(2).replace('.', ',')}`;
  switch (group) {
    case 'Feldespatos': {
      if (Ca + v('Na2O') + v('K2O') <= 0) return R('—', 'Faltan CaO, Na₂O y K₂O.');
      const [an, ab, or] = pct(m('CaO'), 2 * m('Na2O'), 2 * m('K2O'));
      const d = `An ${f0(an)} · Ab ${f0(ab)} · Or ${f0(or)}`;
      if (or >= 37 && an < 10) return R(KFS[obs] ? KFS[obs][1] : 'Feldespato potásico', d + (KFS[obs] ? '. Según la observación, no la química' : '. Ortoclasa, microclina o sanidina: misma química'));
      if (or >= 10 && an < 25 && or < 37) return R('Anortoclasa', d + '. También puede ser una mezcla de albita y feldespato potásico');
      if (or >= 10) return R('Feldespato indeterminado', d + '. Ca y K altos a la vez: probable mezcla');
      return R(an < 10 ? 'Albita' : an < 30 ? 'Oligoclasa' : an < 50 ? 'Andesina' : an < 70 ? 'Labradorita' : an < 90 ? 'Bytownita' : 'Anortita', d);
    }
    case 'Micas':
      if (F + 0.9 * v('Fe2O3') + Mg >= 15) return mgn > 0.67 ? R('Flogopita', mgTxt + ' (> 0,67)') : R('Biotita', mgTxt + ' (≤ 0,67)');
      if (A >= 25) return R('Moscovita', `${lab('Al2O3')} ${f1(A)} % y FeO + MgO = ${f1(F + 0.9 * v('Fe2O3') + Mg)} % (< 15)`);
      return R('Mica indeterminada', 'Ni FeO + MgO ≥ 15 ni Al₂O₃ ≥ 25');
    case 'Granates': {
      const p = pct(m('MgO'), m('FeO'), m('MnO'), m('CaO'));
      if (!(m('MgO') + m('FeO') + m('MnO') + m('CaO'))) return R('—', 'Faltan FeO, MnO, MgO y CaO.');
      const i = p.indexOf(Math.max(...p));
      return R(['Piropo', 'Almandino', 'Espesartina', 'Grosularia'][i], `Prp ${f0(p[0])} · Alm ${f0(p[1])} · Sps ${f0(p[2])} · Grs ${f0(p[3])}`);
    }
    case 'Piroxenos': {
      if (!(m('CaO') + m('MgO') + fe)) return R('—', 'Faltan FeO, MgO y CaO.');
      const [wo, en, fs] = pct(m('CaO'), m('MgO'), fe + m('MnO'));
      const d = `Wo ${f0(wo)} · En ${f0(en)} · Fs ${f0(fs)}`;
      if (wo < 5) return R(en >= fs ? 'Enstatita' : 'Ferrosilita', d);
      if (wo < 20) return R('Pigeonita', d);
      if (wo < 45) return R('Augita', d);
      if (wo <= 55) return R(en >= fs ? 'Diópsido' : 'Hedenbergita', d);
      return R('Piroxeno indeterminado', d + '. Demasiado Ca para un piroxeno');
    }
    case 'Anfíboles': {
      const O = 2 * m('SiO2') + 2 * m('TiO2') + 3 * m('Al2O3') + 3 * m('Cr2O3') + 3 * m('Fe2O3') + m('FeO') + m('MnO') + m('MgO') + m('CaO') + m('Na2O') + m('K2O');
      if (S <= 0) return R('—', 'Falta SiO₂.');
      const f = 23 / O, si = m('SiO2') * f, ca = m('CaO') * f, ti = m('TiO2') * f, na = 2 * m('Na2O') * f;
      const n = x => x.toFixed(2).replace('.', ',');
      const d = `Si ${n(si)} · Ca ${n(ca)} · Ti ${n(ti)} · ${mgTxt}`;
      if (ca < 1 && na >= 1.3) return R(A >= 6 ? 'Glaucofana' : 'Riebeckita', d);
      if (ca < 1) return R(mgn >= 0.5 ? 'Cummingtonita' : 'Grunerita', d + '. Con la misma química puede ser antofilita');
      if (ca < 1.5) return R('Anfíbol indeterminado', d + '. Ca intermedio: posible mezcla de dos anfíboles');
      if (ti >= 0.5) return R('Kaersutita', d);
      if (si >= 7.5) return R(mgn >= 0.9 ? 'Tremolita' : mgn >= 0.5 ? 'Actinolita' : 'Ferroactinolita', d);
      if (si >= 6.5) return R('Hornblenda', d);
      return R('Pargasita', d + '. Con poco Na y K sería tschermakita');
    }
    case 'Olivinos':
    {
      if (F + Mg + Ca + v('MnO') <= 0) return R('—', 'Faltan FeO, MnO, MgO y CaO.');
      const [fo, fa, te, la] = pct(m('MgO'), fe, m('MnO'), m('CaO'));
      const d = `Fo ${f0(fo)} · Fa ${f0(fa)} · Te ${f0(te)} · Ca ${f0(la)}`;
      if (la >= 35 && la <= 60) return fo >= fa ? R('Monticellita', d) : R('Kirschsteinita', d);
      if (la > 15) return R('Olivino indeterminado', d + '. Ca intermedio o excesivo para un olivino');
      if (te >= 50) return R('Tefroíta', d);
      const x = mgn * 100;
      const old = x >= 90 || x < 10 ? '' : x >= 70 ? 'crisolita' : x >= 50 ? 'hialosiderita' : x >= 30 ? 'hortonolita' : 'ferrohortonolita';
      return R(x >= 50 ? 'Forsterita' : 'Fayalita', d + (old ? `. Nombre antiguo: ${old}` : ''));
    }
    case 'Cordieritas':
      if (F + Mg <= 0) return R('—', 'Faltan FeO y MgO.');
      return R(mgn >= 0.5 ? 'Cordierita' : 'Sekaninaíta', mgTxt);
    case 'Turmalinas':
      if (F + 0.9 * v('Fe2O3') + Mg < 3) return R('Elbaíta', `FeO + MgO = ${f1(F + 0.9 * v('Fe2O3') + Mg)} % (< 3)`);
      return R(mgn >= 0.5 ? 'Dravita' : 'Chorlo', mgTxt);
    case 'Óxidos': {
      const T = v('TiO2'), C = v('Cr2O3'), F3 = v('Fe2O3');
      if (C >= 40) return R('Cromita', `${lab('Cr2O3')} ${f1(C)} % (≥ 40)`);
      if (T >= 95) return R('Rutilo', `${lab('TiO2')} ${f1(T)} % (≥ 95)`);
      if (T >= 40 && F + v('MnO') >= 30) return R('Ilmenita', `${lab('TiO2')} ${f1(T)} % (≥ 40) y FeO + MnO = ${f1(F + v('MnO'))} % (≥ 30)`);
      if (feT && F >= 80) return R('Magnetita o hematita', 'Solo hay hierro total: hacen falta FeO y Fe₂O₃ por separado');
      if (F >= 15 && F3 >= 50) return R('Magnetita', `FeO ${f1(F)} % (≥ 15) y ${lab('Fe2O3')} ${f1(F3)} % (≥ 50)`);
      if (F3 >= 90) return R('Hematita', `${lab('Fe2O3')} ${f1(F3)} % (≥ 90)`);
      return R('Óxido indeterminado', 'Ninguna regla de óxidos se cumple');
    }
    case 'Carbonatos':
      if (Ca >= 20 && Mg >= 10) return R('Dolomita', `CaO ${f1(Ca)} % (≥ 20) y MgO ${f1(Mg)} % (≥ 10)`);
      if (Ca >= 45) return R('Calcita', `CaO ${f1(Ca)} % (≥ 45)`);
      if (Mg >= 35) return R('Magnesita', `MgO ${f1(Mg)} % (≥ 35)`);
      if (F >= 40) return R('Siderita', `FeO ${f1(F)} % (≥ 40)`);
      return R('Carbonato indeterminado', 'Ni CaO, MgO ni FeO alcanzan sus umbrales');
    case 'Sulfatos':
      if (v('BaO') >= 30) return R('Barita', `BaO ${f1(v('BaO'))} % (≥ 30)`);
      if (v('H2O') >= 10) return R('Yeso', `${lab('H2O')} ${f1(v('H2O'))} % (≥ 10)`);
      return R('Sulfato indeterminado', 'Ni BaO ≥ 30 ni H₂O ≥ 10');
    case 'Fosfatos': {
      const Q = v('F'), L = v('Cl');
      if (Q >= 2 && Q >= L) return R('Fluorapatito', `F ${f1(Q)} % (≥ 2 y ≥ Cl)`);
      if (L >= 3.4 && L > Q) return R('Cloroapatito', `Cl ${f1(L)} % (≥ 3,4 y > F)`);
      return R('Hidroxiapatito', 'F y Cl bajos: se asume el término con OH');
    }
    case 'Haluros': {
      const Q = v('F'), L = v('Cl');
      if (Q >= 30 && Ca >= 40) return R('Fluorita', `F ${f1(Q)} % (≥ 30) y CaO ${f1(Ca)} % (≥ 40)`);
      if (L >= 40 && m('Na2O') + m('K2O') > 0) return m('Na2O') >= m('K2O') ? R('Halita', `Cl ${f1(L)} % (≥ 40) y Na domina sobre K`) : R('Silvina', `Cl ${f1(L)} % (≥ 40) y K domina sobre Na`);
      return R('Haluro indeterminado', 'Ninguna regla de haluros se cumple');
    }
    case 'Sílice': return S >= 95 ? R('Cuarzo', `${lab('SiO2')} ${f1(S)} % (≥ 95)`) : R('Sílice indeterminada', `${lab('SiO2')} ${f1(S)} % (< 95)`);
  }
  return R('—');
}
/* ---------- Fórmula estructural ----------
   Átomos por fórmula a partir de % en peso, normalizados al número de oxígenos de cada grupo.
   Fe3+: Droop (1987), F = 2X(1 − T/S). Solo en granates, piroxenos, ilmenita y magnetita. */
const OXC = { SiO2: [60.083, 1, 2, 'Si'], TiO2: [79.865, 1, 2, 'Ti'], Al2O3: [101.961, 2, 3, 'Al'], Cr2O3: [151.989, 2, 3, 'Cr'], Fe2O3: [159.687, 2, 3, 'Fe3'], FeO: [71.844, 1, 1, 'Fe2'],
  MnO: [70.937, 1, 1, 'Mn'], MgO: [40.304, 1, 1, 'Mg'], CaO: [56.077, 1, 1, 'Ca'], Na2O: [61.979, 2, 1, 'Na'], K2O: [94.195, 2, 1, 'K'], P2O5: [141.943, 2, 5, 'P'], SO3: [80.057, 1, 3, 'S'], CO2: [44.009, 1, 2, 'C'], BaO: [153.326, 1, 1, 'Ba'] };
const ELS = ['Si', 'Ti', 'Al', 'Cr', 'Fe3', 'Fe2', 'Mn', 'Mg', 'Ca', 'Na', 'K', 'P', 'S', 'C', 'Ba'];
function apfu(o, X) {
  let ox = 0; const c = {}; ELS.forEach(e => { c[e] = 0; });
  Object.keys(OXC).forEach(k => { const [mw, nc, no, e] = OXC[k], n = val(o, k) / mw; ox += n * no; c[e] += n * nc; });
  if (!ox) return null;
  ELS.forEach(e => { c[e] *= X / ox; });
  return c;
}
const sumOf = (c, els) => els.reduce((s, e) => s + (c[e] || 0), 0);
/* Fe3+ por estequiometría: X oxígenos, T cationes ideales */
function droop(o, X, T) {
  const c = apfu(o, X); if (!c) return null;
  const S = sumOf(c, ELS);
  if (val(o, 'Fe2O3') > 0 || S <= T || c.Fe2 <= 0) return { c, S, fe3: 0 };
  const F = Math.min(2 * X * (1 - T / S), c.Fe2 * T / S);
  ELS.forEach(e => { c[e] *= T / S; });
  c.Fe3 = F; c.Fe2 -= F;
  return { c, S, fe3: F };
}
/* parts: grupos de elementos de la fórmula; sites: [nombre, valor, mínimo, máximo, ideal] */
function structural(group, o, feT, feFijo) {
  const conHierro = (x, X, T) => { if (!feFijo) return droop(x, X, T); const c = apfu(x, X); return c && { c, S: sumOf(c, ELS), fe3: 0 }; };
  const G = GROUPS[group]; if (!G) return null;
  const hit = catHit(group, o);
  if (!hit) return null;
  if (usesCat(group, hit) || !RULED.includes(group) || isElemental(o)) return catStructural(hit);
  const two = x => x.toFixed(2).replace('.', ',');
  const list = (c, els) => els.map(e => [e, c[e] || 0]).filter(p => p[1] >= 0.005);
  const done = (X, parts, sites, tail, note) => {
    const bad = sites.filter(s => s[1] < s[2] || s[1] > s[3]);
    return { X, parts: parts.filter(p => p.length), tail, note: note || '', sites, ok: !bad.length,
      bad: bad.map(s => `${s[0]} = ${two(s[1])} (ideal ${s[4]})`).join('; ') };
  };
  const extra = (c, okEls) => sumOf(c, ELS.filter(e => !okEls.includes(e)));
  const fe3Note = d => d.fe3 >= 0.005 ? `Fe³⁺ estimado: ${two(d.fe3)}` : '';
  switch (group) {
    case 'Feldespatos': {
      const c = apfu(o, 8); if (!c || !c.Si) return null;
      return done(8, [list(c, ['K', 'Na', 'Ca', 'Ba']), list(c, ['Al']), list(c, ['Si'])],
        [['Si + Al', c.Si + c.Al, 3.95, 4.05, 4], ['K + Na + Ca', sumOf(c, ['K', 'Na', 'Ca', 'Ba']), 0.93, 1.06, 1]], 'O8');
    }
    case 'Micas': {
      const c = apfu(o, 11); if (!c || !c.Si) return null;
      const al4 = Math.max(0, Math.min(c.Al, 4 - c.Si)), d = Object.assign({}, c, { Al: c.Al - al4 });
      const oct = sumOf(d, ['Al', 'Ti', 'Cr', 'Fe3', 'Fe2', 'Mn', 'Mg']), tri = c.Fe2 + c.Fe3 + c.Mg > 1.2;
      return done(11, [list(c, ['K', 'Na', 'Ca']), list(d, ['Mg', 'Fe2', 'Fe3', 'Mn', 'Ti', 'Cr', 'Al']), [['Si', c.Si]].concat(al4 >= 0.005 ? [['Al', al4]] : [])],
        [['Si + Al tetraédrico', c.Si + al4, 3.95, 4.05, 4], ['Octaedros', oct, tri ? 2.55 : 1.93, tri ? 3.08 : 2.18, tri ? '2,6–3' : 2], ['K + Na + Ca', sumOf(c, ['K', 'Na', 'Ca']), 0.8, 1.05, 1]], 'O10(OH)2');
    }
    case 'Olivinos': {
      const c = apfu(o, 4); if (!c || !c.Si) return null;
      const M = ['Mg', 'Fe2', 'Fe3', 'Mn', 'Ca'];
      return done(4, [list(c, M), list(c, ['Si'])], [['Si', c.Si, 0.97, 1.03, 1], ['Mg + Fe + Mn + Ca', sumOf(c, M), 1.94, 2.06, 2]], 'O4');
    }
    case 'Piroxenos': {
      const d = conHierro(o, 6, 4); if (!d || !d.c.Si) return null;
      const c = d.c, al4 = Math.max(0, Math.min(c.Al, 2 - c.Si)), r = Object.assign({}, c, { Al: c.Al - al4 });
      return done(6, [list(r, ['Ca', 'Na', 'K', 'Mg', 'Fe2', 'Mn', 'Fe3', 'Al', 'Ti', 'Cr']), [['Si', c.Si]].concat(al4 >= 0.005 ? [['Al', al4]] : [])],
        [['Si + Al tetraédrico', c.Si + al4, 1.95, 2.03, 2], ['Cationes totales', d.S, 3.95, 4.07, 4]], 'O6', fe3Note(d));
    }
    case 'Granates': {
      const d = conHierro(o, 12, 8); if (!d || !d.c.Si) return null;
      const c = d.c;
      return done(12, [list(c, ['Fe2', 'Mn', 'Mg', 'Ca']), list(c, ['Al', 'Fe3', 'Cr', 'Ti']), list(c, ['Si'])],
        [['Si', c.Si, 2.9, 3.08, 3], ['Al + Fe³⁺ + Cr + Ti', sumOf(c, ['Al', 'Fe3', 'Cr', 'Ti']), 1.9, 2.12, 2], ['Fe²⁺ + Mn + Mg + Ca', sumOf(c, ['Fe2', 'Mn', 'Mg', 'Ca']), 2.88, 3.12, 3]], 'O12', fe3Note(d));
    }
    case 'Anfíboles': {
      const c = apfu(o, 23); if (!c || !c.Si) return null;
      const al4 = Math.max(0, Math.min(c.Al, 8 - c.Si)), r = Object.assign({}, c, { Al: c.Al - al4 });
      const Cs = ['Al', 'Ti', 'Cr', 'Fe3', 'Mg', 'Fe2', 'Mn'], C = {}, B = {}; let left = 5;
      Cs.forEach(e => { const x = Math.min(r[e], left); C[e] = x; left -= x; if (r[e] - x > 0.005) B[e] = r[e] - x; });
      B.Ca = c.Ca; const naB = Math.max(0, Math.min(c.Na, 2 - sumOf(B, ELS))); B.Na = naB;
      const A = { Na: c.Na - naB, K: c.K };
      return done(23, [list(A, ['Na', 'K']), list(B, ['Ca', 'Na', 'Mg', 'Fe2', 'Mn']), list(C, ['Mg', 'Fe2', 'Fe3', 'Mn', 'Al', 'Ti', 'Cr']), [['Si', c.Si]].concat(al4 >= 0.005 ? [['Al', al4]] : [])],
        [['Si + Al tetraédrico', c.Si + al4, 7.9, 8.06, 8], ['Posición B', sumOf(B, ELS), 1.8, 2.25, 2], ['Posición A', A.Na + A.K, -0.01, 1.05, '0–1']], 'O22(OH)2', feT ? 'Hierro total, calculado como Fe²⁺' : c.Fe3 > 0 ? '' : 'Todo el hierro como Fe²⁺');
    }
    case 'Cordieritas': {
      const c = apfu(o, 18); if (!c || !c.Si) return null;
      const M = ['Mg', 'Fe2', 'Fe3', 'Mn'];
      return done(18, [list(c, ['Na', 'K', 'Ca']), list(c, M), list(c, ['Al']), list(c, ['Si'])],
        [['Si + Al', c.Si + c.Al, 8.85, 9.12, 9], ['Mg + Fe + Mn', sumOf(c, M), 1.85, 2.15, 2]], 'O18');
    }
    case 'Turmalinas': {
      const c = apfu(o, 24.5); if (!c || !c.Si) return null;
      const al4 = Math.max(0, Math.min(c.Al, 6 - c.Si)), yz = ['Al', 'Mg', 'Fe2', 'Fe3', 'Mn', 'Ti', 'Cr'], li = c.Mg + c.Fe2 + c.Fe3 < 0.6;
      return done(24.5, [list(c, ['Na', 'Ca', 'K']), list(Object.assign({}, c, { Al: c.Al - al4 }), yz), [['Si', c.Si]].concat(al4 >= 0.005 ? [['Al', al4]] : [])],
        [['Si + Al tetraédrico', c.Si + al4, 5.9, 6.12, 6], ['Al + Mg + Fe + Mn + Ti', sumOf(c, yz) - al4, li ? 7 : 8.6, 9.25, 9], ['Na + Ca + K', sumOf(c, ['Na', 'Ca', 'K']), 0.35, 1.05, '0,4–1']], '(BO3)3O18(OH)4', 'Se suponen 3 B y 4 OH, que no se han medido');
    }
    case 'Óxidos': {
      const T = val(o, 'TiO2'), Cr = val(o, 'Cr2O3'), F3 = val(o, 'Fe2O3'), F = val(o, 'FeO');
      const all = ['Fe2', 'Mn', 'Mg', 'Fe3', 'Cr', 'Al', 'Ti'];
      if (T >= 95) { const c = apfu(o, 2); return done(2, [list(c, ['Ti', 'Fe3', 'Fe2', 'Cr', 'Al'])], [['Ti', c.Ti, 0.96, 1.03, 1]], 'O2'); }
      if (feT && F >= 80 && T < 40) return null;
      const spin = Cr >= 40 || (F >= 15 && F3 >= 50 && T < 40);
      if (!spin && T < 40 && F3 < 90) return null;
      const d = conHierro(o, spin ? 4 : 3, spin ? 3 : 2), k = spin ? 3 : 2;
      return done(spin ? 4 : 3, [list(d.c, all)], [['Cationes totales', d.S, k - 0.05, k + 0.12, k], ['Si y otros ajenos', extra(d.c, all), -1, 0.03, 0]], spin ? 'O4' : 'O3', fe3Note(d));
    }
    case 'Carbonatos': {
      const c = apfu(o, 3); if (!c || !c.C) return null;
      const M = ['Ca', 'Mg', 'Fe2', 'Mn'];
      return done(3, [list(c, M), list(c, ['C'])], [['C', c.C, 0.96, 1.04, 1], ['Ca + Mg + Fe + Mn', sumOf(c, M), 0.92, 1.08, 1]], 'O3');
    }
    case 'Sulfatos': {
      const c = apfu(o, 4); if (!c || !c.S) return null;
      const w = val(o, 'H2O') / 18.015 / (val(o, 'SO3') / 80.057) * c.S;
      return done(4, [list(c, ['Ca', 'Ba']), list(c, ['S'])], [['S', c.S, 0.96, 1.04, 1], ['Ca + Ba', c.Ca + c.Ba, 0.92, 1.08, 1]], 'O4', w >= 0.05 ? `H₂O por fórmula: ${two(w)}` : '');
    }
    case 'Fosfatos': {
      const c = apfu(o, 12.5); if (!c || !c.P) return null;
      const M = ['Ca', 'Mn', 'Fe2', 'Mg', 'Na'];
      return done(12.5, [list(c, M), list(c, ['P'])], [['P', c.P, 2.9, 3.1, 3], ['Ca + Mn + Fe + Mg + Na', sumOf(c, M), 4.8, 5.2, 5]], 'O12(F,Cl,OH)');
    }
    case 'Haluros': {
      const f = val(o, 'F') / 18.998, l = val(o, 'Cl') / 35.45, flu = f > l, k = (flu ? 2 : 1) / (f + l);
      if (!(f + l)) return null;
      const c = { Na: 2 * mol(o, 'Na2O') * k, K: 2 * mol(o, 'K2O') * k, Ca: mol(o, 'CaO') * k };
      return done(flu ? 2 : 1, [list(c, ['Na', 'K', 'Ca'])], [['Na + K + Ca', c.Na + c.K + c.Ca, 0.93, 1.07, 1]], flu ? 'F2' : 'Cl');
    }
    case 'Sílice': { const c = apfu(o, 2); return c && done(2, [list(c, ['Si', 'Al'])], [['Si', c.Si, 0.97, 1.01, 1]], 'O2'); }
  }
  return null;
}
const EL_TXT = { Fe3: 'Fe³⁺', Fe2: 'Fe²⁺' };
function formulaText(s, html) {
  if (!s) return '';
  const n = x => { const t = x.toFixed(2).replace('.', ','); return html ? `<sub>${t}</sub>` : t; };
  const tail = html ? s.tail.replace(/(\d+)/g, '<sub>$1</sub>') : s.tail;
  return s.parts.map(p => { const t = p.map(([e, x]) => (EL_TXT[e] || e) + n(x)).join(html ? '' : ' '); return p.length > 1 ? `(${t})` : t; }).join(html ? '<wbr>' : ' ') + (html ? '<wbr>' : ' ') + tail;
}

/* Observaciones que separan los polimorfos de KAlSi3O8, que la química no distingue */
const KFS = {
  xt: ['Rayos X: triclínico', 'Microclina'], xo: ['Rayos X: monoclínico, orden parcial', 'Ortoclasa'], xd: ['Rayos X: monoclínico, desordenado', 'Sanidina'],
  ta: ['Macla en enrejado (tartán)', 'Microclina probable'], vo: ['Roca volcánica', 'Sanidina probable'], pe: ['Pegmatita', 'Microclina probable'],
  gr: ['Granito u otra intrusiva', 'Ortoclasa o microclina'], ca: ['Solo macla de Carlsbad', 'Ortoclasa o sanidina']
};

/* Los dos pasos seguidos: solo para la autoverificación */
function classifyOxides(o) {
  const g = classifyGroup(o);
  return Object.assign(g, { mineral: GROUPS[g.group] ? classifyMineral(g.group, o).mineral : '—' });
}

/* ---------- Hierro ----------
   Lo indica el usuario: '' = como viene en la tabla, 'fe2', 'fe3' o 'total'.
   total: el hierro no se reparte; se anota como FeO equivalente solo para poder calcular.
   feT: hierro total. feFijo: el usuario ha dicho cuál es, así que no se estima Fe³⁺. */
const FE3A2 = 2 * MW.FeO / MW.Fe2O3;
function aplicarHierro(src, modo, esTotal) {
  const a = val(src, 'FeO'), b = val(src, 'Fe2O3');
  if (!modo) return { ox: src, feT: !!esTotal, feFijo: !!esTotal };
  if ((a > 0 && b > 0) || (src.FeO == null && src.Fe2O3 == null)) return { ox: src, feT: false, feFijo: true };   /* medidos por separado, o sin hierro */
  const ox = Object.assign({}, src), t = a + b * FE3A2;
  delete ox.FeO; delete ox.Fe2O3;
  if (modo === 'fe3') ox.Fe2O3 = b > 0 ? b : a / FE3A2; else ox.FeO = t;
  return { ox, feT: modo === 'total', feFijo: true };
}
/* Aplica el hierro elegido a una fila ya leída y busca su grupo */
function clasificarFila(r, modo) {
  if (r.fallo) return Object.assign(r, { ox: r.src, feT: false, feFijo: false }, r.fallo);
  Object.assign(r, aplicarHierro(r.src, modo, r.feTot));
  return Object.assign(r, classifyGroup(r.ox));
}

/* ---------- Lectura de tablas ---------- */
function parseNumber(raw) {
  if (typeof raw === 'number') return (isFinite(raw) && raw >= 0) ? { kind: 'num', v: raw } : { kind: 'bad' };
  if (raw == null) return { kind: 'empty' };
  let s = String(raw).replace(/[\u00a0\u2007\u202f]/g, ' ').trim().replace(/^'/, '').replace(/\s*±.*$/, '').replace(/\s*\*+$/, '');
  if (s === '') return { kind: 'empty' };
  if (/^(n\.?\s?a\.?|n\/a)$/i.test(s)) return { kind: 'na' };   /* no analizado: no es cero */
  if (/^(<|≤|<=)\s*\d+([.,]\d+)?$/.test(s) || /^<\s*ld$/i.test(s) ||
      /^(n\.?\s?d\.?|n\/d|bdl|b\.?d\.?l\.?|ld|tr|trazas|-|–|—)$/i.test(s)) return { kind: 'ld' };
  s = s.replace(/%$/, '').trim();
  if (/^(\d+([.,]\d*)?|[.,]\d+)(e[+-]?\d+)?$/i.test(s)) return { kind: 'num', v: parseFloat(s.replace(',', '.')) };
  return { kind: 'bad' };
}

function parseDelimited(text) {
  text = String(text).replace(/^﻿/, '');
  text = text.replace(/\s+$/, '');
  const lines = text.split(/\r?\n/).filter(l => l.trim());
  const first = text.includes('\t') ? '\t' : lines.slice().sort((a, b) => (b.match(/[;,]/g) || []).length - (a.match(/[;,]/g) || []).length)[0] || '';
  const head = lines.find(l => { const c = l.split(/[\s;,]+/); return c.filter(headerToOxide).length >= 2 || c.filter(headerToElement).length >= 2; }) || '';
  /* Sin tabuladores ni separadores en la cabecera: columnas separadas por espacios (copiado de un PDF) */
  if (!text.includes('\t') && head && !/[;,]/.test(head)) return lines.map(l => l.trim().split(/\s{2,}/).length > 2 ? l.trim().split(/\s{2,}/) : l.trim().split(/\s+/));
  const count = ch => (first.match(new RegExp(ch === '\t' ? '\\t' : '\\' + ch, 'g')) || []).length;
  const cand = [['\t', count('\t')], [';', count(';')], [',', count(',')]];
  let d = ',', best = -1;
  cand.forEach(([ch, n]) => { if (n > best) { best = n; d = ch; } });
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === d) { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += c;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

/* Más valores que columnas: típico de un CSV con coma como separador y como decimal */
const AVISO_COMAS = 'Tienen más valores que columnas, así que las cifras estarían cambiadas de sitio. Suele pasar en un CSV con coma como separador y como decimal: guárdalo separado por punto y coma, o usa el Excel original.';

function parseTable(matrix, hierro) {
  const notes = [];
  const full = c => String(c == null ? '' : c).trim() !== '';
  let m = matrix.map(r => Array.from(r)).filter(r => r.some(full));
  /* Quita columnas vacías, títulos por encima de la cabecera y filas de unidades */
  const width = Math.max(0, ...m.map(r => r.length));
  const keep = Array.from({ length: width }, (_, i) => i).filter(i => m.some(r => full(r[i])));
  const fin = new Map();                  /* columnas de la fila original y posición de su último valor */
  m = m.map(r => { const n = keep.map(i => r[i] == null ? '' : r[i]); fin.set(n, [r.length, r.reduce((u, c, i) => full(c) ? i + 1 : u, 0)]); return n; });
  const corrida = (r, cab) => fin.has(r) && fin.has(cab) && fin.get(r)[1] > fin.get(cab)[0];
  const cells = m.slice(0, 25), most = f => Math.max(0, ...cells.map(r => r.filter(f).length), ...Array.from({ length: keep.length }, (_, i) => m.filter(r => f(r[i])).length));
  const nOx = most(h => { const k = headerToOxide(h); return k && k !== 'F' && k !== 'Cl'; });
  const elem = nOx < 2 && most(headerToElement) >= Math.max(1, nOx);
  const H = elem ? headerToElement : headerToOxide;
  const hits = cells.map(r => r.filter(H).length);
  const best = hits.indexOf(Math.max(...hits));
  if (best > 0 && hits[best] >= 2) m = m.slice(best);
  else while (m.length > 2 && m[0].filter(full).length <= 1 && !H(m[0][0]) && m[1].filter(full).length > 1) m = m.slice(1);
  if (m.length < 2) return { rows: [], notes: ['La tabla necesita una cabecera y al menos una muestra.'] };

  const colHits = m.slice(1).filter(r => H(r[0])).length;
  const rowHits = m[0].filter(c => H(c)).length;
  if (colHits >= 3 && colHits > rowHits) {
    if (m.slice(1).some(r => corrida(r, m[0]))) return { rows: [], notes: ['Hay filas que no se pueden leer. ' + AVISO_COMAS] };
    const w = Math.max(...m.map(r => r.length));
    m = Array.from({ length: w }, (_, i) => m.map(r => r[i] == null ? '' : r[i]));
    notes.push('Los óxidos venían en filas: he girado la tabla para leer una muestra por fila.');
  }

  const header = m[0];
  const seen = {};
  const colOx = header.map(h => {
    const k = H(h);
    if (!k || k === 'FeTotal') return null;
    if (seen[k]) { notes.push(`La columna ${lab(k)} aparece repetida; uso la primera.`); return null; }
    seen[k] = true; return k;
  });
  if (!colOx.some(Boolean)) {
    return { rows: [], notes: [`No encuentro la fila de cabecera. Copia también la fila de los nombres (SiO2, Al2O3, CaO… o S, Fe, Cu…). La primera fila que he leído es: ${header.filter(full).slice(0, 6).join(' | ')}.`] };
  }
  const feCol = header.findIndex(h => H(h) === 'FeTotal');
  const useFeT = feCol >= 0 && !seen.FeO && !seen.Fe2O3;
  if (useFeT) notes.push('El hierro viene como total. Si sabes que es Fe²⁺ o Fe³⁺, indícalo en «Hierro del análisis». Con hierro total no se puede separar magnetita de hematita.');
  else if (feCol >= 0) notes.push('Ya hay FeO o Fe₂O₃ por separado: no uso la columna de hierro total.');
  const feK = useFeT && /2o3/i.test(normHeader(header[feCol])) ? FE3A2 : 1;
  const ignored = header.map((h, i) => ({ h: String(h == null ? '' : h).trim(), i }))
    .filter(x => x.h && !colOx[x.i] && H(x.h) !== 'FeTotal' && !isTrace(x.h));
  const trazas = header.filter(isTrace).map(h => String(h).trim());
  if (trazas.length) notes.push(`No uso estas columnas porque no están en % en peso: ${trazas.join(', ')}. Para incluirlas, pásalas antes a % (10 000 ppm = 1 %).`);

  let nameCol = header.findIndex((h, i) => !colOx[i] && /^(muestra|sample|id|nombre|name|codigo|código|ref|n[ºo°]?)$/i.test(String(h).trim()));
  if (nameCol < 0) nameCol = header.findIndex((h, i) => !colOx[i] && H(h) !== 'FeTotal' && !/total|suma|loi|ppc/i.test(h) && !isTrace(h) && !(headerToMetal(h) || {}).f && String(h).trim() !== '');
  const ignoredCols = ignored.filter(x => x.i !== nameCol).map(x => x.h);
  if (ignoredCols.length) notes.push(`Columnas ignoradas: ${ignoredCols.join(', ')}.`);

  /* Pérdida por calcinación: no clasifica minerales; la usa la química de roca */
  const ppcCol = header.findIndex((h, i) => !colOx[i] && /^(l\.?\s?o\.?\s?i\.?|p\.?\s?p\.?\s?c\.?|p[eé]rdida (por|al) .*)\s*(\(?%\)?)?$/i.test(String(h == null ? '' : h).trim()));
  let conv = 0, ppm = false;
  const unit = r => colOx.some((k, i) => k && full(r[i])) && colOx.every((k, i) => !k || !full(r[i]) || /^[\s(\[]*(wt\.?\s*)?%?[\s\w.]*%?[)\]\s]*$/.test(String(r[i])) && !/\d/.test(String(r[i])) && parseNumber(r[i]).kind === 'bad');
  const colMet = colTrazas(header, m.slice(1).find(unit) || []);
  const rows = m.slice(1).filter(r => !unit(r) && (header.some((h, i) => H(h) && full(r[i])))).map((r, idx) => {
    const ox0 = {}, ld = [], bad = [], malos = [], movida = corrida(r, header);
    colOx.forEach((k, i) => {
      if (!k || movida) return;
      const p = parseNumber(r[i]);
      if (p.kind === 'num') ox0[k] = p.v;
      else if (p.kind === 'ld') { ox0[k] = 0; ld.push(k); }
      else if (p.kind === 'bad') { bad.push(k); malos.push(`${lab(k)} («${String(r[i]).trim()}»)`); }
    });
    if (useFeT && !movida) {
      const p = parseNumber(r[feCol]);
      if (p.kind === 'num') ox0.FeO = p.v * feK; else if (p.kind === 'ld') { ox0.FeO = 0; ld.push('FeO'); } else if (p.kind === 'bad') { bad.push('FeO'); malos.push(`hierro total («${String(r[feCol]).trim()}»)`); }
    }
    const nm = nameCol >= 0 && r[nameCol] != null && String(r[nameCol]).trim() !== '' ? String(r[nameCol]).trim() : `Muestra ${idx + 1}`;
    let ox = ox0;
    if (elem && !bad.length) { ox = toOxides(ox0); if (ox !== ox0) conv++; if (Object.values(ox0).some(x => x > 100)) ppm = true; }
    const fallo = movida
      ? { total: null, check: '', group: 'Columnas desplazadas', reason: AVISO_COMAS }
      : bad.length
      ? { total: null, check: '', group: 'Datos no numéricos',
          reason: `No puedo leer como número: ${malos.join(', ')}. Deja solo la cifra, o deja la celda vacía si no se midió.` }
      : null;
    const ppc = ppcCol >= 0 && !movida ? parseNumber(r[ppcCol]) : null;
    return clasificarFila({ name: nm, src: ox, ppc: ppc && ppc.kind === 'num' ? ppc.v : undefined, ...(movida ? { metales: {}, ldT: {}, masT: [] } : ponTrazas(r, colMet)), fallo, ld, bad, feTot: useFeT || (elem && ox !== ox0) }, hierro);
  });
  if (elem) notes.push('La tabla trae elementos en % en peso.' + (conv ? ` En ${conv} muestra${conv === 1 ? '' : 's'} sin azufre los he pasado a óxidos, con el hierro como total.` : ''));
  if (ppm) notes.push('Hay valores mayores de 100: parecen ppm. La app necesita % en peso.');
  const movidas = rows.filter(r => r.group === 'Columnas desplazadas').length;
  if (movidas) notes.unshift(`${movidas} muestra${movidas === 1 ? '' : 's'} sin clasificar. ${AVISO_COMAS}`);
  return { rows, notes, metales: colMet.filter(Boolean) };
}

/* ---------- Referencias teóricas ---------- */
const AM = { H: 1.008, C: 12.011, O: 15.999, F: 18.998, Na: 22.990, Mg: 24.305, Al: 26.982, Si: 28.085, P: 30.974, S: 32.06, Cl: 35.45, K: 39.098, Ca: 40.078, Ti: 47.867, Cr: 51.996, Mn: 54.938, Fe: 55.845, Ba: 137.327 };
const OXM = {
  SiO2: AM.Si + 2 * AM.O, TiO2: AM.Ti + 2 * AM.O, Al2O3: 2 * AM.Al + 3 * AM.O, Cr2O3: 2 * AM.Cr + 3 * AM.O,
  Fe2O3: 2 * AM.Fe + 3 * AM.O, FeO: AM.Fe + AM.O, MnO: AM.Mn + AM.O, MgO: AM.Mg + AM.O, CaO: AM.Ca + AM.O,
  Na2O: 2 * AM.Na + AM.O, K2O: 2 * AM.K + AM.O, P2O5: 2 * AM.P + 5 * AM.O, SO3: AM.S + 3 * AM.O,
  CO2: AM.C + 2 * AM.O, H2O: 2 * AM.H + AM.O, BaO: AM.Ba + AM.O
};
const REF = [
  ['Cuarzo', 'SiO2', { SiO2: 1 }], ['Feldespato potásico', 'KAlSi3O8', { K2O: .5, Al2O3: .5, SiO2: 3 }],
  ['Albita', 'NaAlSi3O8', { Na2O: .5, Al2O3: .5, SiO2: 3 }], ['Anortita', 'CaAl2Si2O8', { CaO: 1, Al2O3: 1, SiO2: 2 }],
  ['Forsterita', 'Mg2SiO4', { MgO: 2, SiO2: 1 }], ['Fayalita', 'Fe2SiO4', { FeO: 2, SiO2: 1 }],
  ['Tefroíta', 'Mn2SiO4', { MnO: 2, SiO2: 1 }], ['Monticellita', 'CaMgSiO4', { CaO: 1, MgO: 1, SiO2: 1 }],
  ['Diópsido', 'CaMgSi2O6', { CaO: 1, MgO: 1, SiO2: 2 }], ['Enstatita', 'MgSiO3', { MgO: 1, SiO2: 1 }],
  ['Ferrosilita', 'FeSiO3', { FeO: 1, SiO2: 1 }],
  ['Moscovita', 'KAl3Si3O10(OH)2', { K2O: .5, Al2O3: 1.5, SiO2: 3, H2O: 1 }],
  ['Flogopita', 'KMg3AlSi3O10(OH)2', { K2O: .5, MgO: 3, Al2O3: .5, SiO2: 3, H2O: 1 }],
  ['Almandino', 'Fe3Al2Si3O12', { FeO: 3, Al2O3: 1, SiO2: 3 }], ['Piropo', 'Mg3Al2Si3O12', { MgO: 3, Al2O3: 1, SiO2: 3 }],
  ['Grosularia', 'Ca3Al2Si3O12', { CaO: 3, Al2O3: 1, SiO2: 3 }], ['Espesartina', 'Mn3Al2Si3O12', { MnO: 3, Al2O3: 1, SiO2: 3 }],
  ['Calcita', 'CaCO3', { CaO: 1, CO2: 1 }], ['Dolomita', 'CaMg(CO3)2', { CaO: 1, MgO: 1, CO2: 2 }],
  ['Magnesita', 'MgCO3', { MgO: 1, CO2: 1 }], ['Siderita', 'FeCO3', { FeO: 1, CO2: 1 }],
  ['Magnetita', 'Fe3O4', { FeO: 1, Fe2O3: 1 }], ['Hematita', 'Fe2O3', { Fe2O3: 1 }],
  ['Ilmenita', 'FeTiO3', { FeO: 1, TiO2: 1 }], ['Rutilo', 'TiO2', { TiO2: 1 }], ['Cromita', 'FeCr2O4', { FeO: 1, Cr2O3: 1 }],
  ['Yeso', 'CaSO4·2H2O', { CaO: 1, SO3: 1, H2O: 2 }], ['Barita', 'BaSO4', { BaO: 1, SO3: 1 }],
  ['Hidroxiapatito', 'Ca5(PO4)3OH', { CaO: 5, P2O5: 1.5, H2O: .5 }]
];
function apatite(x) {
  const m = 5 * AM.Ca + 3 * AM.P + 12 * AM.O + AM[x];
  return { CaO: 5 * OXM.CaO / m * 100, P2O5: 1.5 * OXM.P2O5 / m * 100, [x]: AM[x] / m * 100 };
}
function referenceSamples() {
  const r2 = x => Math.round(x * 100) / 100;
  const out = REF.map(([name, formula, d]) => {
    const mass = Object.entries(d).reduce((s, [k, n]) => s + OXM[k] * n, 0);
    const ox = {}; Object.entries(d).forEach(([k, n]) => { ox[k] = r2(OXM[k] * n / mass * 100); });
    return { name, formula, expected: name, ox };
  });
  [['Fluorapatito', 'Ca5(PO4)3F', 'F'], ['Cloroapatito', 'Ca5(PO4)3Cl', 'Cl']].forEach(([name, formula, x]) => {
    const a = apatite(x); const ox = {}; Object.keys(a).forEach(k => { ox[k] = r2(a[k]); });
    out.push({ name, formula, expected: name, ox });
  });
  [['Fluorita', 'CaF2', 'CaO', 1, 'F', 2, AM.Ca + 2 * AM.F], ['Halita', 'NaCl', 'Na2O', .5, 'Cl', 1, AM.Na + AM.Cl], ['Silvina', 'KCl', 'K2O', .5, 'Cl', 1, AM.K + AM.Cl]].forEach(([name, formula, k, n, x, nx, mass]) => {
    out.push({ name, formula, expected: name, ox: { [k]: r2(OXM[k] * n / mass * 100), [x]: r2(AM[x] * nx / mass * 100) } });
  });
  return out;
}
function classifyReferences() {
  return referenceSamples().map(s => Object.assign({ ld: [], bad: [], example: true }, s, classifyOxides(s.ox)));
}
function selfTest() {
  const rows = classifyReferences();
  const failures = rows.filter(r => r.mineral !== r.expected).map(r => `${r.expected} → ${r.mineral}`);
  return { passed: rows.length - failures.length, total: rows.length, failures };
}

/* Análisis ideal de cada mineral del catálogo, con y sin los elementos ligeros medidos */
function idealAnalysis(c, light) {
  const elem = ['Sulfuros', 'Sulfosales', 'Elementos nativos'].includes(c.g), o = {};
  c.els.forEach(e => {
    if (LIGHT.has(e) && !light) return;
    const k = elem || e === 'F' || e === 'Cl' ? e : DEFKEY[e], q = KEYINFO[k];
    o[k] = Math.round(c.p[e] / q.n * q.m / c.mass * 1e4) / 100;
  });
  if (light && c.p.H) o.H2O = Math.round(c.p.H / 2 * 18.015 / c.mass * 1e4) / 100;
  return o;
}
function catalogTest(light) {
  const bad = [], list = CAT.filter(c => !c.r);
  list.forEach(c => { const o = idealAnalysis(c, light), g = classifyGroup(o).group, n = GROUPS[g] ? classifyMineral(g, o).mineral : '—'; if (!n.includes(c.name)) bad.push(`${c.name} → ${g} / ${n}`); });
  return { total: list.length, passed: list.length - bad.length, failures: bad };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { leerTrazas, aplicarHierro, clasificarFila, idealAnalysis, CAT, KEYS, KEYINFO, DEFKEY, ELEMS, matches, catalogTest, structural, formulaText, OXIDES, GROUPS, classifyGroup, classifyMineral, classifyOxides, parseNumber, parseDelimited, parseTable, referenceSamples, classifyReferences, selfTest, headerToOxide };
}
