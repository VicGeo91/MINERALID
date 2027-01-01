/* MineralID · minerales esperables según la roca. Tabla revisada por el autor (diciembre de 2026): solo minerales con fuente.
   Fuentes: A. García-Casco (Universidad de Granada), Rocas y minerales; Open Geology, Mineralogy y Petrology (D. Perkins y otros). */
'use strict';
const MINERALES = (() => {
  /* [roca, patrón, habituales, posibles] */
  const ROCAS = [
    ['Granito, granodiorita o tonalita', /\bgranitos?\b|granitoides?\b|leucogranit|granod|tonalit|adamellit|monzogranit/, 'Cuarzo, Feldespato potásico, Plagioclasa, Biotita', 'Moscovita, Hornblenda, Magnetita, Ilmenita, Apatito, Circón, Titanita, Allanita, Epidota, Fluorita, Turmalina, Granate'],
    ['Granito de dos micas', /granito2micas/, 'Cuarzo, Feldespato potásico, Plagioclasa, Biotita, Moscovita', 'Turmalina, Granate, Apatito, Circón'],
    ['Granito alcalino', /granitoalcalino/, 'Cuarzo, Feldespato potásico, Albita', 'Biotita, Circón, Fluorita'],
    ['Pegmatita o aplita', /pegmatit|\baplitas?\b/, 'Cuarzo, Feldespato potásico', 'Moscovita, Turmalina, Berilo, Apatito, Espodumena, Lepidolita, Topacio'],
    ['Sienita', /sienit/, 'Feldespato potásico', 'Plagioclasa, Hornblenda, Biotita, Piroxeno, Nefelina, Apatito, Circón'],
    ['Diorita', /diorit/, 'Plagioclasa, Hornblenda', 'Biotita, Piroxeno, Magnetita, Ilmenita, Titanita, Apatito'],
    ['Gabro, dolerita u otra roca básica', /\bgabro|dolerit|diabas|\bofitas?\b|rocas( intermedias y)? basicas/, 'Plagioclasa, Piroxeno', 'Olivino, Hornblenda, Biotita, Magnetita, Ilmenita'],
    ['Rocas ultrabásicas (peridotita, piroxenita)', /peridotit|piroxenit|wehrlit|\bdunit|ultrab|ultramaf/, 'Olivino, Piroxeno', 'Serpentina, Cromita, Espinela, Magnetita, Plagioclasa'],
    ['Riolita o dacita', /riolit|dacit/, 'Cuarzo, Feldespato potásico, Plagioclasa', ''],
    ['Andesita', /andesit/, 'Plagioclasa', 'Hornblenda, Piroxeno, Biotita, Magnetita'],
    ['Basalto, volcánicas básicas', /basalt/, 'Plagioclasa, Piroxeno', 'Olivino, Magnetita, Ilmenita, Hornblenda, Biotita, Zeolitas'],
    ['Traquita', /traquit|traquifon/, 'Feldespato potásico', 'Hornblenda'],
    ['Fonolita', /fonolit/, 'Feldespato potásico, Nefelina', 'Egirina'],
    ['Basanita, tefrita o nefelinita', /basanit|tefrit|nefelinit/, 'Piroxeno, Nefelina', ''],
    ['Pizarra, filita o ampelita', /\bpizarras?\b|\bfilitas?\b|ampelit/, 'Cuarzo, Moscovita, Clorita', 'Albita, Feldespato potásico, Cloritoide'],
    ['Esquisto', /esquistos?\b(?! (verde|azul))|micacit/, 'Cuarzo, Moscovita, Biotita, Plagioclasa, Clorita', 'Granate, Andalucita, Cianita, Sillimanita, Estaurolita, Cloritoide, Cordierita'],
    ['Gneis', /g?neis|metagr\b/, 'Cuarzo, Feldespato potásico, Plagioclasa, Biotita, Moscovita', 'Granate, Hornblenda'],
    ['Migmatita', /migmatit|anatectic/, 'Cuarzo, Feldespato potásico, Plagioclasa, Biotita', 'Granate, Sillimanita, Cordierita'],
    ['Corneana', /cornean|cornubianit/, 'Cuarzo, Moscovita, Biotita', 'Andalucita, Cordierita, Plagioclasa'],
    ['Anfibolita', /\banfibolitas?\b/, 'Hornblenda, Plagioclasa', 'Granate, Biotita, Epidota, Cuarzo'],
    ['Metabasita o esquisto verde', /metabas|esquistos? verde/, 'Clorita, Albita, Epidota, Actinolita', 'Calcita, Cuarzo, Prehnita, Pumpellyita, Zeolitas'],
    ['Eclogita', /eclogit/, 'Granate, Onfacita', 'Cianita'],
    ['Mármol', /\bmarmol/, 'Calcita, Dolomita', 'Tremolita, Diópsido, Forsterita, Flogopita, Talco, Wollastonita, Grosularia'],
    ['Skarn o roca calcosilicatada', /skarn|calcosilicat/, 'Granate, Diópsido', 'Wollastonita, Vesubiana, Calcita, Tremolita'],
    ['Cuarcita', /cuarcitas?\b/, 'Cuarzo', 'Moscovita, Feldespato potásico, Circón, Rutilo, Titanita, Magnetita'],
    ['Serpentinita', /serpentinit/, 'Serpentina', 'Clorita, Talco, Calcita, Magnesita, Cromita, Magnetita, Brucita'],
    ['Arenisca, conglomerado, grava, arena o limo', /areniscas?\b|\barenas?\b|conglomerad|\bgravas?\b|\blimos?\b|limolit|puding|detritic|aluvial|coluvi|terraza|glacis|\branas?\b|\bcantos\b|canchal/, 'Cuarzo', 'Feldespato potásico, Plagioclasa, Moscovita, Calcita, Hematita, Goethita, Arcillas, Glauconita, Circón, Turmalina, Granate'],
    ['Arcosa o grauvaca', /\barcosas?\b|arcosic|grauvac/, 'Cuarzo, Feldespato potásico, Plagioclasa', 'Arcillas, Moscovita'],
    ['Arcilla o lutita', /\barcillas?\b|\blutitas?\b|\bpelitas?\b/, 'Arcillas, Cuarzo', 'Feldespato potásico, Calcita, Hematita, Goethita, Pirita'],
    ['Caliza', /calizas?\b|calcarenit|turbiditas calcareas|arrecif/, 'Calcita', 'Dolomita'],
    ['Dolomía', /\bdolomias?\b/, 'Dolomita', 'Calcita'],
    ['Marga', /\bmargas?\b|margocaliz/, 'Calcita, Arcillas', 'Cuarzo, Dolomita'],
    ['Yeso y sales', /\byesos?\b|\bsales\b|evaporit|keuper/, 'Yeso', 'Anhidrita, Halita, Silvina, Carnalita, Celestina'],
    ['Sílex, chert o radiolarita', /\bsilex\b|\bchert\b|radiolarit|\blidit/, 'Cuarzo', 'Ópalo'],
    ['Esquisto azul', /esquistos? azul/, 'Glaucofana', 'Lawsonita, Epidota, Granate, Titanita, Cuarzo']
  ].map(([roca, re, h, p]) => ({ roca, re, habituales: h.split(', '), posibles: p ? p.split(', ') : [] }));

  function normal(t) {
    return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      /* Los cantos de un conglomerado no son la roca del sitio */
      .replace(/\b(cantos|clastos|bolos|bloques) (de|con)\b[^.;:]*/g, 'gravas')
      .replace(/esquisto[- ]grauvaquico/g, 'pizarras y grauvacas')
      .replace(/calcoalcalin/g, 'calcoalc').replace(/ultrabasic/g, 'ultrab').replace(/granodiorit/g, 'granod').replace(/metagranit\w*/g, 'metagr')
      .replace(/metavolcanic[ao]s? basic/g, 'metabas').replace(/metavolcanic/g, 'metavolc')
      .replace(/(volcanic[ao]s?|vulcanitas?) basic/g, 'basalt').replace(/(volcanic[ao]s?|vulcanitas?) acid/g, 'riolit')
      .replace(/(granit\w*|facies) (\w+ )?(de )?dos micas|granit\w* peralumin/g, 'granito2micas').replace(/granit\w* alcalin/g, 'granitoalcalino');
  }
  /* Rocas nombradas en el texto, en el orden en que aparecen */
  const buscar = t => { const s = normal(t); return ROCAS.map(r => ({ r, i: s.search(r.re) })).filter(x => x.i >= 0).sort((a, b) => a.i - b.i).map(x => x.r); };
  /* El mapa más detallado que nombre alguna roca conocida */
  function esperables(p) {
    const textos = [['GEODE', p.geode && p.geode.unidades], ['MAGNA 50', p.magna && p.magna.rocas], ['el mapa 1:1.000.000', !p.geode && p.respaldo && p.respaldo.unidades]];
    for (const [mapa, l] of textos) {
      const rocas = [...new Set((l || []).flatMap(u => buscar(u.nombre)))];
      if (rocas.length) return { mapa, rocas, sueltos: (l || []).some(u => /aluvial|coluvi|terraza|glacis|\bgravas?\b|conglomerad|\branas?\b|cantos|canchal/.test(normal(u.nombre))) };
    }
    return null;
  }

  /* ---------- Ayuda a la foto ---------- */
  /* Nombres de la tabla que en la foto se llaman de otro modo o reúnen varios. Los que la foto no conoce (biotita, clorita, talco…) no cuentan */
  const EN_FOTO = { 'Cuarzo': ['Cuarzo', 'Amatista'], 'Feldespato potásico': ['Ortosa', 'Microclina', 'Amazonita'], 'Plagioclasa': ['Albita', 'Oligoclasa', 'Labradorita'], 'Piroxeno': ['Augita', 'Diópsido'], 'Granate': ['Almandino', 'Espesartina', 'Grosularia', 'Andradita'], 'Forsterita': ['Olivino'], 'Zeolitas': ['Natrolita', 'Estilbita'], 'Hematita': ['Hematites'], 'Goethita': ['Goethita', 'Limonita'] };
  const SILICE = ['Sílex', 'Jaspe', 'Calcedonia'];
  /* Menas de cada sustancia. Fuente: Open Geology, Mineralogy, capítulos 1 y 9. [nombre, símbolo, minerales] */
  const MENAS = [
    ['cobre', 'Cu', 'Cobre, Calcopirita, Calcosina, Covellina, Tetraedrita, Malaquita, Azurita, Crisocola'], ['plomo', 'Pb', 'Galena, Cerusita'], ['zinc|cinc', 'Zn', 'Blenda'],
    ['hierro', 'Fe', 'Magnetita, Hematites, Goethita, Limonita, Siderita, Pirita'], ['mercurio', 'Hg', 'Cinabrio'], ['estano', 'Sn', 'Casiterita'], ['wolframio|tungsteno', 'W', 'Wolframita, Scheelita'],
    ['antimonio', 'Sb', 'Estibina'], ['manganeso', 'Mn', 'Manganita'], ['cromo', 'Cr', 'Cromita'], ['molibdeno', 'Mo', 'Molibdenita'], ['titanio', 'Ti', 'Rutilo, Ilmenita'], ['oro', 'Au', 'Oro'], ['plata', 'Ag', 'Plata, Acantita, Pirargirita'],
    ['arsenico', 'As', 'Arsénico, Arsenopirita, Oropimente'], ['bismuto', 'Bi', 'Bismuto'], ['niquel', 'Ni', 'Millerita'], ['cobalto', 'Co', 'Cobaltita'], ['fosfatos?|fosforita', 'P', 'Apatito'], ['barita', 'Ba', 'Baritina'], ['espato fluor|fluor', 'F', 'Fluorita'], ['estroncio', 'Sr', 'Celestina']
  ].map(([n, s, m]) => ({ n: new RegExp(`\\b(${n})\\b`), s: new RegExp(`(^|[^A-Za-z])${s}(?![A-Za-z])`), minerales: m.split(', ') }));
  const llano = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const corto = n => n.replace(/\s*\(.*/, '');
  const FACTOR = { habitual: 1, posible: 0.6, indicio: 0.6, fuera: 0.3 };

  /* Qué relación tiene cada mineral de la foto con el sitio. Si el sitio no dice nada útil, devuelve el motivo y no se cambia nada */
  function ajuste(p, nombres) {
    const e = esperables(p);
    if (!e) return { motivo: 'El mapa no concreta la roca de este punto' };
    const suelta = /^(Arenisca, conglomerado|Arcilla o lutita)/;
    if (e.sueltos && e.rocas.every(r => suelta.test(r.roca))) return { motivo: 'En gravas, conglomerados y aluviales los minerales vienen de otras rocas', e };
    const foto = l => new Set(l.flatMap(m => EN_FOTO[m] || [m]));
    const h = foto(e.rocas.flatMap(r => r.habituales)), q = foto(e.rocas.flatMap(r => r.posibles));
    if (e.rocas.some(r => /^Sílex/.test(r.roca))) SILICE.forEach(m => h.add(m));
    const cerca = {};                                /* mineral → indicio más próximo; ya vienen ordenados por distancia */
    for (const i of p.indicios || []) {
      const t = `${i.sustancia || ''} , ${i.asociacion || ''}`, s = llano(t), l = MENAS.filter(x => x.n.test(s) || x.s.test(t)).flatMap(x => x.minerales);
      for (const n of nombres.map(corto)) if (!cerca[n] && (l.includes(n) || new RegExp(`\\b${llano(n)}\\b`).test(s))) cerca[n] = i;
    }
    const nivel = nombres.map(corto).map(n => (h.has(n) ? 'habitual' : q.has(n) ? 'posible' : cerca[n] ? 'indicio' : 'fuera'));
    return { e, nivel, factor: nivel.map(x => FACTOR[x]), indicio: nombres.map(n => cerca[corto(n)] || null) };
  }
  return { ROCAS, MENAS, EN_FOTO, buscar, esperables, ajuste };
})();
if (typeof module !== 'undefined') module.exports = MINERALES;
