/* MineralID · consulta de un punto en los mapas del IGME (GEODE, MAGNA 50 y BDMIN).
   Solo pregunta por el punto pedido: no descarga zonas del mapa. */
'use strict';
const IGME = (() => {
  const RAIZ = 'https://mapas.igme.es/gis/rest/services/';
  const GEODE = 'Cartografia_Geologica/IGME_Geode_50/MapServer', MAGNA = 'Cartografia_Geologica/IGME_MAGNA_50/MapServer', INDICIOS = 'BasesDatos/IGME_BDMIN_Indicios/MapServer/0';
  const RADIO_KM = 10, CERCA_M = 100;

  /* ---------- Textos ---------- */
  /* El servicio de MAGNA entrega algunas tildes estropeadas («biot¡ticos»): se corrigen solo dentro de palabra */
  const TILDES = { '\u00a1': 'í', '\u00ad': 'í', '\u00a2': 'ó', '\u00a3': 'ú', '\u00a4': 'ñ' };
  const limpio = t => {
    const s = String(t == null ? '' : t).replace(/([a-zñáéíóú])([\u00a1\u00ad\u00a2\u00a3\u00a4])(?=[a-zñáéíóú])/gi, (x, a, b) => a + TILDES[b]).replace(/\s+/g, ' ').trim();
    return /^(nulo|null)$/i.test(s) ? '' : s;
  };
  const EDAD = { carbonifero: 'carbonífero', ordovicico: 'ordovícico', cambrico: 'cámbrico', precambrico: 'precámbrico', devonico: 'devónico', silurico: 'silúrico', permico: 'pérmico', triasico: 'triásico', jurasico: 'jurásico', cretacico: 'cretácico', paleogeno: 'paleógeno', neogeno: 'neógeno' };
  const edadTxt = t => { const s = limpio(t).toLowerCase().split(' ').map(p => EDAD[p] || p).join(' '); return s && s[0].toUpperCase() + s.slice(1); };
  const edades = (inf, sup) => { const a = edadTxt(inf), b = edadTxt(sup); return a && b && a !== b ? `${a} a ${b.toLowerCase()}` : a || b; };

  /* ---------- Coordenadas ---------- */
  const numero = t => { const m = String(t).trim().replace(/[−–]/g, '-').match(/^([NSEWO])?\s*([+-]?\d+(?:[.,]\d+)?)\s*°?\s*([NSEWO])?$/i); if (!m) return NaN; const l = (m[1] || m[3] || '').toUpperCase(), n = parseFloat(m[2].replace(',', '.')); return /[SWO]/.test(l) && l ? -Math.abs(n) : n; };
  /* Admite «40.21, -5.09», «40,21; -5,09» y «40,21 -5,09» en la misma casilla */
  function leerCoordenadas(a, b) {
    if (!String(b || '').trim()) {
      const p = String(a).trim(), t = [/\s*;\s*/, /,\s+/, /\s+/].concat(p.includes('.') ? [/,/] : []).map(s => p.split(s)).find(x => x.length === 2 && x.every(y => !isNaN(numero(y))));
      if (!t) return null; [a, b] = t;
    }
    const lat = numero(a), lon = numero(b);
    return Math.abs(lat) <= 85 && Math.abs(lon) <= 180 ? { lat, lon } : null;
  }
  const rad = g => g * Math.PI / 180;
  const distancia = (a, b) => { const s = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2; return 12742000 * Math.asin(Math.sqrt(s)); };
  const RUMBOS = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
  const rumbo = (a, b) => { const y = Math.sin(rad(b.lon - a.lon)) * Math.cos(rad(b.lat)), x = Math.cos(rad(a.lat)) * Math.sin(rad(b.lat)) - Math.sin(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.cos(rad(b.lon - a.lon)); return RUMBOS[Math.round((Math.atan2(y, x) * 180 / Math.PI + 360) / 45) % 8]; };

  /* ---------- Peticiones ---------- */
  async function pedir(ruta, datos, espera) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), espera || 20000);
    try {
      const r = await fetch(RAIZ + ruta + '?' + new URLSearchParams(Object.assign({ f: 'json' }, datos)), { signal: c.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
      if (!r.ok) throw new Error('respuesta ' + r.status);
      const j = await r.json();
      if (j.error) throw new Error(j.error.message || 'el servicio devolvió un error');
      return j;
    } finally { clearTimeout(t); }
  }
  /* Radio en metros sobre el terreno: la proyección web estira las distancias 1/cos(latitud). 2 m por píxel */
  function identificar(p, capas, radio) {
    const x = p.lon * 111319.49079, y = Math.log(Math.tan(Math.PI / 4 + rad(p.lat) / 2)) * 6378137, d = 400 / Math.cos(rad(p.lat));
    return { geometry: `${x.toFixed(1)},${y.toFixed(1)}`, geometryType: 'esriGeometryPoint', sr: 3857, tolerance: Math.round(radio / 2), mapExtent: [x - d, y - d, x + d, y + d].map(v => v.toFixed(1)).join(','), imageDisplay: '400,400,96', layers: 'all:' + capas, returnGeometry: false };
  }

  /* ---------- Lectura de las respuestas ---------- */
  const unidad = a => ({ nombre: limpio(a['Descripción Unidad Geológica'] || a.DESC_UNIT), edad: edades(a['Edad Inferior'] || a.NAME_EDA1, a['Edad Superior'] || a.NAME_EDA2), clave: limpio(a['Código zona GEODE'] || a.ZONA) + '-' + limpio(a['Código de Unidad Geológica'] || a.CODE_UNIO) });
  function leerGeode(punto, cerca) {
    const de = (j, id) => (j.results || []).filter(r => id.includes(r.layerId)).map(r => r.attributes);
    const unicas = l => l.filter((u, i) => u.nombre && l.findIndex(v => v.nombre === u.nombre) === i);
    const unidades = unicas(de(punto, [8]).map(unidad)), z = de(punto, [9])[0];
    return { unidades, zona: z ? limpio(z['Nombre de la zona GEODE']) : '', vecinas: unicas(de(cerca, [8]).map(unidad)).filter(v => !unidades.some(u => u.nombre === v.nombre)) };
  }
  function leerMagna(j) {
    const h = (j.results || []).find(r => r.layerId === 0), l = (j.results || []).filter(r => r.layerId === 11).map(r => r.attributes);
    const rocas = l.map(a => ({ n: limpio(a['unidad cartográfica']), nombre: limpio(a['descripción litológica']) })).filter((a, i, t) => a.nombre && t.findIndex(b => b.nombre === a.nombre) === i);
    return { hoja: h ? { n: limpio(h.attributes['nº de hoja']) + limpio(h.attributes.Bis), nombre: limpio(h.attributes.Nombre) } : null, rocas };
  }
  function leerIndicios(j, p) {
    /* Los campos X e Y del IGME mezclan grados y metros: la posición buena es la geometría */
    return (j.features || []).filter(f => f.geometry && isFinite(f.geometry.x) && isFinite(f.geometry.y) && f.geometry.x != null).map(f => {
      const a = f.attributes, q = { lat: f.geometry.y, lon: f.geometry.x };
      return { nombre: limpio(a.Nombre_mina), sustancia: limpio(a.Sustancia), asociacion: limpio(a.Asociacion_mineral), forma: limpio(a.Morfologia), municipio: limpio(a.Municipio), m: Math.round(distancia(p, q)), rumbo: rumbo(p, q) };
    }).sort((a, b) => a.m - b.m);
  }

  const consultas = {
    geode: async p => leerGeode(...await Promise.all([pedir(GEODE + '/identify', identificar(p, '8,9', 0), 10000), pedir(GEODE + '/identify', identificar(p, '8', Math.min(300, Math.max(CERCA_M, p.error || 0))), 10000)])),
    magna: async p => leerMagna(await pedir(MAGNA + '/identify', identificar(p, '0,11', 0), 30000)),
    indicios: async p => leerIndicios(await pedir(INDICIOS + '/query', { geometry: `${p.lon},${p.lat}`, geometryType: 'esriGeometryPoint', inSR: 4326, distance: RADIO_KM * 1000, units: 'esriSRUnit_Meter', spatialRel: 'esriSpatialRelIntersects', outFields: 'Nombre_mina,Asociacion_mineral,Morfologia,Sustancia,Municipio', returnGeometry: true, outSR: 4326 }), p)
  };
  return { RADIO_KM, CERCA_M, limpio, edades, leerCoordenadas, distancia, rumbo, leerGeode, leerMagna, leerIndicios, consultas };
})();
if (typeof module !== 'undefined') module.exports = IGME;
