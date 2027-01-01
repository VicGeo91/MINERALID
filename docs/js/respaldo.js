/* MineralID · mapa de respaldo, solo para cuando GEODE no responde.
   Mapa Geológico de la Península Ibérica, Baleares y Canarias 1:1.000.000 (IGME, 1995), servido por Macrostrat (CC BY 4.0).
   Macrostrat lo da en inglés: aquí está traducida su leyenda completa. */
'use strict';
const RESPALDO = (() => {
  const URL_MAPA = 'https://macrostrat.org/api/v2/geologic_units/map', FUENTE = 77;
  const LEYENDA = {
    'Acid volcanics and volcaniclastic rocks': 'Rocas volcánicas ácidas y volcanoclásticas',
    'Alkaline acid-base complexes': 'Complejos alcalinos ácidos y básicos',
    'Alkaline basalt': 'Basaltos alcalinos',
    'Alkaline granitoids (extensional setting)': 'Granitoides alcalinos (contexto extensional)',
    'Ampelite, quartzite, chert, and volcaniclastic rocks': 'Ampelitas, cuarcitas, chert y rocas volcanoclásticas',
    'Amphibolite, serpentinite, mica schist and marble (M. Mulhacén)': 'Anfibolitas, serpentinitas, micaesquistos y mármoles (Manto del Mulhacén)',
    'Basaltic lavas and pyroclasts, part submarine': 'Lavas y piroclastos basálticos, en parte submarinos',
    'Basic and ultrabasic rocks': 'Rocas básicas y ultrabásicas',
    'Basic metavolcanics': 'Rocas metavolcánicas básicas',
    'Basic volcanics': 'Rocas volcánicas básicas',
    'Biotitic granitoids': 'Granitoides biotíticos',
    'Calc-alkaline granitoids': 'Granitoides calcoalcalinos',
    'Calc-alkaline volcanic rocks (andesite, dacite, rhyolite, shoshonite, lamproite)': 'Rocas volcánicas calcoalcalinas (andesitas, dacitas, riolitas, shoshonitas, lamproítas)',
    'Calcarenite, sand and yellow silt': 'Calcarenitas, arenas y limos amarillos',
    'Calcareous turbidites, limestone and marl. Puddingstone, sandstone and sandy marl. Lacustrine sandstone and limestone': 'Turbiditas calcáreas, calizas y margas. Pudingas, areniscas y margas arenosas. Areniscas y calizas lacustres',
    'Calcareous turbidites, limestone, marl, conglomerate, sandstone and clay. Lacustrine limestone': 'Turbiditas calcáreas, calizas, margas, conglomerados, areniscas y arcillas. Calizas lacustres',
    'Calcareous turbidites. Limestone, sandy limestone, sandstone and sandy marl': 'Turbiditas calcáreas. Calizas, calizas arenosas, areniscas y margas arenosas',
    'Ciclo Roque Nublo. Lavas and basanite-rich, nepheline-rich, basaltic, nephritic and phonolytic pyroclasts': 'Ciclo Roque Nublo. Lavas y piroclastos basaníticos, nefeliníticos, basálticos y fonolíticos',
    'Conglomerate, calcarenite, reef limestone, sandstone and marl with turbidity layers': 'Conglomerados, calcarenitas, calizas arrecifales, areniscas y margas con capas turbidíticas',
    'Conglomerate, gravel, sand, sandstone, silt and clay. Fluvial and marine terraces': 'Conglomerados, gravas, arenas, areniscas, limos y arcillas. Terrazas fluviales y marinas',
    'Conglomerate, limestone and marl. Marl with olistostromes from a different origin': 'Conglomerados, calizas y margas. Margas con olistostromas de distinta procedencia',
    'Conglomerate, sand, reefs, yellow silt, gypsum and haloids. Conglomerate, sand and limestone': 'Conglomerados, arenas, arrecifes, limos amarillos, yesos y sales haloideas. Conglomerados, arenas y calizas',
    'Conglomerate, sandstone and clay': 'Conglomerados, areniscas y arcillas',
    'Conglomerate, sandstone and clay. Limestone and/or gypsum': 'Conglomerados, areniscas y arcillas. Calizas y/o yesos',
    'Conglomerate, sandstone, arkosic sand, clay, limestone and gypsum': 'Conglomerados, areniscas, arenas arcósicas, arcillas, calizas y yesos',
    'Conglomerate, sandstone, clay, dolomite, limestone and marl': 'Conglomerados, areniscas, arcillas, dolomías, calizas y margas',
    'Conglomerate, sandstone, clay, limestone and gypsum': 'Conglomerados, areniscas, arcillas, calizas y yesos',
    'Conglomerate, sandstone, clay, limestone and/or gypsum': 'Conglomerados, areniscas, arcillas, calizas y/o yesos',
    'Conglomerate, sandstone, clay, limestone, dolomite and gypsum': 'Conglomerados, areniscas, arcillas, calizas, dolomías y yesos',
    'Conglomerate, sandstone, limestone, marl clay, gypsum and/or sodium-potassium salts': 'Conglomerados, areniscas, calizas, arcillas margosas, yesos y/o sales sódico-potásicas',
    'Conglomerate, sandstone, lutite and coal': 'Conglomerados, areniscas, lutitas y carbón',
    'Conglomerate, sandstone, quartzite and slate': 'Conglomerados, areniscas, cuarcitas y pizarras',
    'Conglomerate, sandstone, sand and marl': 'Conglomerados, areniscas, arenas y margas',
    'Conglomerate, sandstone, sand, clay, marl and gypsum': 'Conglomerados, areniscas, arenas, arcillas, margas y yesos',
    'Doleritic dikes': 'Diques doleríticos',
    'Dolomite, limestone and marl. Marlstone, sandy limestone, sandstone and clay': 'Dolomías, calizas y margas. Margocalizas, calizas arenosas, areniscas y arcillas',
    'Dolomite, limestone and nodular limestone': 'Dolomías, calizas y calizas nodulosas',
    'Dolomite, limestone, marl, sandstone, and clay (M. Dorsal)': 'Dolomías, calizas, margas, areniscas y arcillas (M. Dorsal)',
    'Dolomite, limestone, marlstone and sandy marl': 'Dolomías, calizas, margocalizas y margas arenosas',
    'Dolomite, limestone, oolitic and nodular limestone': 'Dolomías, calizas, calizas oolíticas y nodulosas',
    'Dolomite, marl, and nodular limestone': 'Dolomías, margas y calizas nodulosas',
    'Dolomite, sandstone, conglomerate, clay, and marl': 'Dolomías, areniscas, conglomerados, arcillas y margas',
    'Edificio Cañadas. Lavas and phonolytic, basaltic, and trachy-basaltic pyroclasts': 'Edificio Cañadas. Lavas y piroclastos fonolíticos, basálticos y traquibasálticos',
    'Edificio Teide Pico Viejo. Lavas and basaltic pyroclasts, trachytic and phonolytic': 'Edificio Teide-Pico Viejo. Lavas y piroclastos basálticos, traquíticos y fonolíticos',
    'Gneiss and amphibolite': 'Gneises y anfibolitas',
    'Gneiss, migmatite, mica schist, schist, phyllite, marble, limestone, and dolomite (M. Alpujárride)': 'Gneises, migmatitas, micaesquistos, esquistos, filitas, mármoles, calizas y dolomías (Manto Alpujárride)',
    'Gneiss, migmatite, quartzite and marble': 'Gneises, migmatitas, cuarcitas y mármoles',
    'Graphitic mica schist with garnets (M. del Veleta)': 'Micaesquistos grafitosos con granates (Manto del Veleta)',
    'Gravel, sand, clay, and silt. Alluvial, playas, coastal spits': 'Gravas, arenas, arcillas y limos. Aluviales, playas y flechas litorales',
    'Gravel, sand, sandstone, and clays. Coal': 'Gravas, arenas, areniscas y arcillas. Carbón',
    'Initial or shield stage': 'Etapa inicial o en escudo',
    'Initial or shield stage. Ajaches': 'Etapa inicial o en escudo. Ajaches',
    'Initial or shield stage. Anaga': 'Etapa inicial o en escudo. Anaga',
    'Initial or shield stage. Famara': 'Etapa inicial o en escudo. Famara',
    'Initial or shield stage. Teno': 'Etapa inicial o en escudo. Teno',
    'Intermediate and basic rocks': 'Rocas intermedias y básicas',
    'Lavas and basaltic pyroclasts': 'Lavas y piroclastos basálticos',
    'Lavas and rhyolitic-trachytic pyroclasts': 'Lavas y piroclastos riolítico-traquíticos',
    'Lavas and trachytic-phonolytic pyroclasts and syenite': 'Lavas y piroclastos traquítico-fonolíticos y sienitas',
    'Limestone and dolomite': 'Calizas y dolomías',
    'Limestone, biocalcarenite, and marl. Marl and white marlstone with radiolarians (moronitas or albarizas)': 'Calizas, biocalcarenitas y margas. Margas y margocalizas blancas con radiolarios (moronitas o albarizas)',
    'Limestone, marl, nodular limestone, and radiolarites. Volcanic rocks': 'Calizas, margas, calizas nodulosas y radiolaritas. Rocas volcánicas',
    'Lutite, sandstone, conglomerate, and volcanics or limestone': 'Lutitas, areniscas, conglomerados y rocas volcánicas o calizas',
    'Marl and clay with turbidite layers. Marlstone and marly limestone (red beds)': 'Margas y arcillas con capas turbidíticas. Margocalizas y calizas margosas (capas rojas)',
    'Marl and marlstone. Clayey marl turbidites. Sandy limestone, sandstone, sand and marl': 'Margas y margocalizas. Turbiditas margoarcillosas. Calizas arenosas, areniscas, arenas y margas',
    'Metagranite': 'Metagranitos',
    'Metavolcanics': 'Rocas metavolcánicas',
    'Migmatitic-anatetic complexes': 'Complejos migmatítico-anatécticos',
    'Orthoquartzite, sandstone and slate': 'Ortocuarcitas, areniscas y pizarras',
    'Peraluminous granitoids (collisional setting)': 'Granitoides peralumínicos (contexto colisional)',
    'Phyllite, pelite, sandstone, greywacke, limestone and conglomerate': 'Filitas, pelitas, areniscas, grauvacas, calizas y conglomerados',
    'Phyllite, sandstone, limestone, dolomite, marl': 'Filitas, areniscas, calizas, dolomías y margas',
    'Post-kinematic alkaline granitoids': 'Granitoides alcalinos poscinemáticos',
    'Quartzite, gneiss, schist, slate and greywacke': 'Cuarcitas, gneises, esquistos, pizarras y grauvacas',
    'Reef limestone, calcarenite and conglomerate. Clay with olistolites': 'Calizas arrecifales, calcarenitas y conglomerados. Arcillas con olistolitos',
    'Rift. Lavas and basaltic pyroclasts': 'Rift. Lavas y piroclastos basálticos',
    'Sandstone, conglomerate, dolomite, limestone, clay and gypsum': 'Areniscas, conglomerados, dolomías, calizas, arcillas y yesos',
    'Sandstone, slate and limestone': 'Areniscas, pizarras y calizas',
    'Sandstone, slate, limestone, quartzite and volcaniclastic rocks': 'Areniscas, pizarras, calizas, cuarcitas y rocas volcanoclásticas',
    'Sandstone, slate, quartzite or limestone and conglomerate': 'Areniscas, pizarras, cuarcitas o calizas y conglomerados',
    'Schist and paragneiss': 'Esquistos y paragneises',
    'Schist and quartzite (southern metasediments)': 'Esquistos y cuarcitas (metasedimentos meridionales)',
    'Schist or slate, greywacke, and chert': 'Esquistos o pizarras, grauvacas y chert',
    'Schist, felsic gneiss, and metabasite': 'Esquistos, gneises félsicos y metabasitas',
    'Serpentinite, metabasite and acid metavolcanics (northern metasediments)': 'Serpentinitas, metabasitas y rocas metavolcánicas ácidas (metasedimentos septentrionales)',
    'Siliceous sandstone and clay': 'Areniscas silíceas y arcillas',
    'Siliceous sandstone turbidites. Limestone and sandy marl': 'Turbiditas de areniscas silíceas. Calizas y margas arenosas',
    'Siliceous turbidites. Marl with turbidites and marlstone. Bioclastic limestone, calcarenite, sand, marl, dolomite and limestone': 'Turbiditas silíceas. Margas con turbiditas y margocalizas. Calizas bioclásticas, calcarenitas, arenas, margas, dolomías y calizas',
    'Slate and greywacke; conglomerate and limestone': 'Pizarras y grauvacas; conglomerados y calizas',
    'Slate and sandstone': 'Pizarras y areniscas',
    'Slate and/or sandy schist': 'Pizarras y/o esquistos arenosos',
    'Slate and/or schist and quartzite': 'Pizarras y/o esquistos y cuarcitas',
    'Slate and/or schist; metavolcanics': 'Pizarras y/o esquistos; rocas metavolcánicas',
    'Slate, greywacke or arkose, clonglomerate and limestone': 'Pizarras, grauvacas o arcosas, conglomerados y calizas',
    'Slate, sandstone, conglomerate and limestone': 'Pizarras, areniscas, conglomerados y calizas',
    'Slate, sandstone, conglomerate, coal and limestone': 'Pizarras, areniscas, conglomerados, carbón y calizas',
    'Slate, sandstone, quartzite and limestone or volcaniclastic rocks': 'Pizarras, areniscas, cuarcitas y calizas o rocas volcanoclásticas',
    'Slate, shale, sandstone, limestone, ampelite and chert': 'Pizarras, lutitas, areniscas, calizas, ampelitas y chert',
    'Slates, greywackes, conglomerates or porphyroids': 'Pizarras, grauvacas, conglomerados o porfiroides',
    'Strombolian basaltic eruptions': 'Erupciones basálticas estrombolianas',
    'The detrital Formation of Las Palmas': 'Formación Detrítica de Las Palmas',
    'Trachytic-phonolytic lavas and pyroclastics': 'Lavas y piroclastos traquítico-fonolíticos',
    'Two-mica granitoids': 'Granitoides de dos micas',
    'Ultrabasic rocks (serpentinites). Active margin': 'Rocas ultrabásicas (serpentinitas). Margen activo',
    'Undifferentiated acidic and basic complexes': 'Complejos ácidos y básicos indiferenciados',
    'Undifferentiated detrital sediments': 'Sedimentos detríticos indiferenciados',
    'Undifferentiated granitoids': 'Granitoides indiferenciados',
    'Variegated clay and gypsum': 'Arcillas abigarradas y yesos',
    'Volcaniclastic rocks': 'Rocas volcanoclásticas',
    'Volcanics and volcaniclastic rocks': 'Rocas volcánicas y volcanoclásticas',
    'Volcanics and/or volcaniclastics and metasediments': 'Rocas volcánicas y/o volcanoclásticas y metasedimentos',
    'Wehrlite, pyroxenite, gabbro and syenite': 'Wehrlitas, piroxenitas, gabros y sienitas'
  };
  const EDADES = { Holocene: 'Holoceno', Pleistocene: 'Pleistoceno', Pliocene: 'Plioceno', Miocene: 'Mioceno', Oligocene: 'Oligoceno', Eocene: 'Eoceno', Paleocene: 'Paleoceno', Messinian: 'Messiniense', Tortonian: 'Tortoniense', Serravallian: 'Serravalliense', Langhian: 'Langhiense', Burdigalian: 'Burdigaliense', Aquitanian: 'Aquitaniense', Cretaceous: 'Cretácico', Jurassic: 'Jurásico', Triassic: 'Triásico', Permian: 'Pérmico', Carboniferous: 'Carbonífero', Devonian: 'Devónico', Silurian: 'Silúrico', Ordovician: 'Ordovícico', Cambrian: 'Cámbrico', Vendian: 'Vendiense', Neoproterozoic: 'Neoproterozoico', Mesoproterozoic: 'Mesoproterozoico' };
  const PARTE = { Early: 'inferior', Middle: 'medio', Late: 'superior' };
  /* «Late Triassic» → «Triásico superior»; si algo no está en la tabla, no se da edad */
  const edad1 = t => { const m = String(t || '').match(/^(?:(Early|Middle|Late) )?(\w+)$/); return m && EDADES[m[2]] ? EDADES[m[2]] + (m[1] ? ' ' + PARTE[m[1]] : '') : ''; };
  function edad(inf, sup) {
    const l = [inf, sup].flatMap(t => String(t || '').split('-')).map(edad1);
    if (l.some(x => !x)) return '';
    const a = l[0], b = l[l.length - 1];
    return a === b ? a : `${a} a ${b[0].toLowerCase()}${b.slice(1)}`;
  }

  function leer(j, p) {
    const canarias = p.lat < 30;
    return { canarias, unidades: ((j.success && j.success.data) || []).filter(u => u.source_id === FUENTE && (u.descrip || u.lith)).map(u => {
      const t = String(u.descrip || u.lith).replace(/\s+/g, ' ').trim();
      /* En Canarias las edades de este mapa no son fiables (p. ej., etapas en escudo en el Holoceno) */
      return { nombre: LEYENDA[t] || t, original: !LEYENDA[t], edad: canarias ? '' : edad(u.b_int_name, u.t_int_name) };
    }).filter((u, i, l) => l.findIndex(v => v.nombre === u.nombre) === i) };
  }
  async function consultar(p) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 15000);
    try {
      /* Tres decimales (unos 100 m) bastan de sobra a esta escala: no hace falta mandar la posición exacta */
      const r = await fetch(`${URL_MAPA}?lat=${p.lat.toFixed(3)}&lng=${p.lon.toFixed(3)}&response=long`, { signal: c.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
      if (!r.ok) throw new Error('respuesta ' + r.status);
      const j = await r.json();
      if (!j.success) throw new Error('el servicio devolvió un error');
      return leer(j, p);
    } finally { clearTimeout(t); }
  }
  return { LEYENDA, edad, leer, consultar };
})();
if (typeof module !== 'undefined') module.exports = RESPALDO;
