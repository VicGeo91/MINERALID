'use strict';
/* MineralID · libreta de campo: datos, medidas y archivos. Todo se queda en el dispositivo (IndexedDB).
   La pantalla está en pantalla_libreta.js. */
const LIBRETA = (() => {
  const TIPOS = { afloramiento: ['Afloramiento', 'A'], muestra: ['Muestra', 'M'], contacto: ['Contacto', 'C'], falla: ['Falla', 'F'], nota: ['Nota', 'N'] };
  const CLASES = { estratificacion: 'Estratificación', foliacion: 'Foliación', diaclasa: 'Diaclasa', falla: 'Plano de falla', contacto: 'Contacto', dique: 'Dique o filón', lineacion: 'Lineación' };

  /* Indicios de minerales: qué se ve, cómo aparece y si hay dudas */
  const FORMAS = { '': 'Sin indicar', diseminado: 'Diseminado', filon: 'Filón o veta', vetillas: 'Vetillas', masivo: 'Masivo', drusa: 'Cristales en huecos', brecha: 'En brecha', patina: 'Pátina o costra', aluvion: 'En arenas o aluvión', rodado: 'Roca suelta', escombrera: 'En escombrera' };
  const indicios = p => p.indicios || [];                                   /* los puntos anteriores no lo llevan */
  const textoIndicio = q => `${q.mineral}${q.dudoso ? ' (dudoso)' : ''}${q.forma ? ', ' + FORMAS[q.forma].toLowerCase() : ''}`;

  /* ---------- Medidas ----------
     Se guarda siempre hacia dónde buza (0-359, norte geográfico) y cuánto (0-90). */
  const RUMBOS = { N: 0, NNE: 22.5, NE: 45, ENE: 67.5, E: 90, ESE: 112.5, SE: 135, SSE: 157.5, S: 180, SSO: 202.5, SO: 225, OSO: 247.5, O: 270, ONO: 292.5, NO: 315, NNO: 337.5 };
  const OCHO = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
  const gira = a => ((a % 360) + 360) % 360, rumbo = a => OCHO[Math.round(gira(a) / 45) % 8];
  const separa = (a, b) => { const d = Math.abs(gira(a) - gira(b)); return Math.min(d, 360 - d); };
  /* Admite «135/30» (hacia dónde buza / buzamiento) y «N45E 30SE» (dirección, buzamiento y sentido). Devuelve { hacia, buz } o { error } */
  function leerMedida(texto, clase) {
    const t = String(texto || '').toUpperCase().replace(/[°º]/g, ' ').replace(/W/g, 'O').replace(/\s+/g, ' ').trim();
    let m = t.match(/^(\d{1,3}) ?[/,;\- ] ?(\d{1,2})$/);
    if (m) {
      const hacia = +m[1], buz = +m[2];
      if (hacia > 360 || buz > 90) return { error: 'El primer número va de 0 a 360 y el segundo de 0 a 90.' };
      return { hacia: gira(hacia), buz };
    }
    if (clase === 'lineacion') return { error: 'Escribe hacia dónde se hunde y cuánto, por ejemplo 210/15.' };
    m = t.match(/^N ?(\d{1,3}) ?([EO]) ?[/,;\- ]? ?(\d{1,2}) ?([NSEO]{0,3})$/);
    if (!m) return { error: 'No lo entiendo. Prueba con 135/30 o con N45E 30SE.' };
    const dir = m[2] === 'E' ? +m[1] : -m[1], buz = +m[3], s = RUMBOS[m[4]];
    if (+m[1] > 180 || buz > 90) return { error: 'La dirección va de 0 a 180 y el buzamiento de 0 a 90.' };
    if (buz === 0 || (buz === 90 && !m[4])) return { hacia: gira(dir + 90), buz };
    if (s === undefined) return { error: 'Falta hacia dónde buza, por ejemplo N45E 30SE.' };
    const a = gira(dir + 90), b = gira(dir - 90), da = separa(a, s), db = separa(b, s);
    if (Math.min(da, db) > 67.5) return { error: `Con esa dirección no puede buzar al ${m[4]}: sería al ${rumbo(a)} o al ${rumbo(b)}.` };
    return { hacia: da < db ? a : b, buz };
  }
  /* Dirección de la capa como se escribe en España: N45°E, N30°O */
  function direccion(hacia) { const d = Math.round(gira(hacia - 90)) % 180; return d === 0 ? 'N-S' : d === 90 ? 'E-O' : d < 90 ? `N${d}°E` : `N${180 - d}°O`; }
  const tres = n => String(Math.round(n) % 360).padStart(3, '0');
  function textoMedida(q) {
    if (q.clase === 'lineacion') return `Se hunde ${q.buz}° hacia el ${rumbo(q.hacia)} (${tres(q.hacia)}/${q.buz})`;
    if (q.buz === 0) return 'Horizontal';
    if (q.buz === 90) return `Vertical, dirección ${direccion(q.hacia)}`;
    return `Dirección ${direccion(q.hacia)}, buza ${q.buz}° al ${rumbo(q.hacia)} (${tres(q.hacia)}/${q.buz})`;
  }

  /* ---------- Código siguiente: A-001, M-001… ---------- */
  function codigo(tipo, puntos) {
    const l = TIPOS[tipo][1], n = puntos.map(p => new RegExp(`^${l}-(\\d+)$`).exec(p.codigo || '')).filter(Boolean).map(m => +m[1]);
    return `${l}-${String(Math.max(0, ...n) + 1).padStart(3, '0')}`;
  }

  /* ---------- Shapefile de puntos, en WGS84 ---------- */
  const utf = new TextEncoder();
  /* El formato corta en 254 bytes: se corta sin partir una tilde */
  function corta(t, max) { let s = String(t == null ? '' : t).replace(/\s+/g, ' ').trim(); while (utf.encode(s).length > max) s = s.slice(0, -1); return utf.encode(s); }
  const PRJ = 'GEOGCS["GCS_WGS_1984",DATUM["D_WGS_1984",SPHEROID["WGS_1984",6378137.0,298.257223563]],PRIMEM["Greenwich",0.0],UNIT["Degree",0.0174532925199433]]';
  /* campos = [[nombre, 'C', largo] o [nombre, 'N', largo, decimales]]; filas = [{ lon, lat, d: [valores] }] */
  function shapefile(nombre, campos, filas, fecha) {
    const n = filas.length, shp = new DataView(new ArrayBuffer(100 + 28 * n)), shx = new DataView(new ArrayBuffer(100 + 8 * n));
    const lon = filas.map(f => f.lon), lat = filas.map(f => f.lat), caja = n ? [Math.min(...lon), Math.min(...lat), Math.max(...lon), Math.max(...lat)] : [0, 0, 0, 0];
    for (const d of [shp, shx]) { d.setInt32(0, 9994); d.setInt32(24, d.byteLength / 2); d.setInt32(28, 1000, true); d.setInt32(32, 1, true); caja.forEach((v, i) => d.setFloat64(36 + 8 * i, v, true)); }
    filas.forEach((f, i) => {
      const o = 100 + 28 * i; shp.setInt32(o, i + 1); shp.setInt32(o + 4, 10); shp.setInt32(o + 8, 1, true); shp.setFloat64(o + 12, f.lon, true); shp.setFloat64(o + 20, f.lat, true);
      shx.setInt32(100 + 8 * i, o / 2); shx.setInt32(104 + 8 * i, 10);
    });
    const cab = 33 + 32 * campos.length, largo = 1 + campos.reduce((s, c) => s + c[2], 0), dbf = new Uint8Array(cab + largo * n + 1).fill(32), v = new DataView(dbf.buffer);
    dbf.fill(0, 0, cab); dbf[0] = 3; dbf[1] = fecha.getFullYear() - 1900; dbf[2] = fecha.getMonth() + 1; dbf[3] = fecha.getDate();
    v.setUint32(4, n, true); v.setUint16(8, cab, true); v.setUint16(10, largo, true);
    campos.forEach(([nom, tipo, l, dec], i) => { const o = 32 + 32 * i; dbf.set(utf.encode(nom), o); dbf[o + 11] = tipo.charCodeAt(0); dbf[o + 16] = l; dbf[o + 17] = dec || 0; });
    dbf[cab - 1] = 13; dbf[dbf.length - 1] = 26;
    filas.forEach((f, i) => {
      let o = cab + largo * i + 1;
      campos.forEach(([, tipo, l, dec], j) => {
        const x = f.d[j], b = tipo === 'C' ? corta(x, l) : utf.encode(x == null || !isFinite(x) ? '' : (+x).toFixed(dec || 0).slice(0, l).padStart(l));
        dbf.set(b, o); o += l;
      });
    });
    const B = d => new Uint8Array(d.buffer);
    return [[`${nombre}.shp`, B(shp)], [`${nombre}.shx`, B(shx)], [`${nombre}.dbf`, dbf], [`${nombre}.prj`, utf.encode(PRJ)], [`${nombre}.cpg`, utf.encode('UTF-8')]].map(([a, b]) => ({ n: a, b }));
  }

  /* ---------- ZIP con todo: ArcGIS, Excel y copia de seguridad ---------- */
  const dos = n => String(n).padStart(2, '0');
  const fechaTxt = f => { const d = new Date(f); return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())} ${dos(d.getHours())}:${dos(d.getMinutes())}`; };
  const limpia = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9-]+/g, '_').slice(0, 40) || 'punto';
  const nombreFoto = (p, i) => `fotos/${limpia(p.codigo)}_${p.id}_${i + 1}.jpg`;
  function ficheros(puntos, fotos, fecha) {
    const nf = p => p.fotos.map((id, i) => (fotos.has(id) ? nombreFoto(p, i) : '')).filter(Boolean);
    const P = puntos.map(p => ({ lon: p.lon, lat: p.lat, d: [p.codigo, TIPOS[p.tipo][0], fechaTxt(p.fecha), p.error, p.litologia, p.unidad, p.hoja, p.notas, nf(p).join(' '), p.lon, p.lat, indicios(p).map(textoIndicio).join('; ')] }));
    const M = puntos.flatMap(p => p.medidas.map(q => ({ lon: p.lon, lat: p.lat, d: [p.codigo, CLASES[q.clase], Math.round(q.hacia), q.buz, q.clase === 'lineacion' ? null : gira(Math.round(q.hacia) - 90), textoMedida(q)] })));
    const I = puntos.flatMap(p => indicios(p).map(q => ({ lon: p.lon, lat: p.lat, d: [p.codigo, q.mineral, q.forma ? FORMAS[q.forma] : '', q.dudoso ? 'Sí' : 'No', p.litologia] })));
    const c = v => { let s = typeof v === 'number' ? String(v).replace('.', ',') : String(v == null ? '' : v); if (/^[=+@\t\r]|^-(?!\d)/.test(s)) s = "'" + s; return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    const csv = [['Código', 'Tipo', 'Fecha', 'Latitud', 'Longitud', 'Precisión (m)', 'Litología', 'Unidad del IGME', 'Hoja MAGNA', 'Indicios de minerales', 'Medidas', 'Notas', 'Fotos']]
      .concat(puntos.map(p => [p.codigo, TIPOS[p.tipo][0], fechaTxt(p.fecha), p.lat, p.lon, p.error == null ? '' : Math.round(p.error), p.litologia, p.unidad, p.hoja, indicios(p).map(textoIndicio).join(' | '), p.medidas.map(q => `${CLASES[q.clase]}: ${textoMedida(q)}`).join(' | '), p.notas, nf(p).join(' ')]))
      .map(f => f.map(c).join(';')).join('\r\n');
    return [{ n: 'libreta.json', b: utf.encode(JSON.stringify({ app: 'MineralID', libreta: 1, puntos })) }, { n: 'puntos.csv', b: utf.encode('\ufeff' + csv) }]
      .concat(shapefile('puntos', [['CODIGO', 'C', 40], ['TIPO', 'C', 20], ['FECHA', 'C', 16], ['PRECIS_M', 'N', 8, 0], ['LITOLOGIA', 'C', 254], ['UNIDAD_IGM', 'C', 254], ['HOJA', 'C', 80], ['NOTAS', 'C', 254], ['FOTOS', 'C', 254], ['LONGITUD', 'N', 12, 6], ['LATITUD', 'N', 11, 6], ['INDICIOS', 'C', 254]], P, fecha))
      .concat(M.length ? shapefile('medidas', [['CODIGO', 'C', 40], ['CLASE', 'C', 30], ['DIR_BUZ', 'N', 3, 0], ['BUZAM', 'N', 2, 0], ['DIRECCION', 'N', 3, 0], ['TEXTO', 'C', 80]], M, fecha) : [])
      .concat(I.length ? shapefile('indicios', [['CODIGO', 'C', 40], ['MINERAL', 'C', 80], ['FORMA', 'C', 30], ['DUDOSO', 'C', 3], ['LITOLOGIA', 'C', 254]], I, fecha) : [])
      .concat(puntos.flatMap(p => p.fotos.map((id, i) => (fotos.has(id) ? { n: nombreFoto(p, i), b: fotos.get(id) } : null)).filter(Boolean)));
  }
  /* Lee un ZIP, también si Windows lo ha vuelto a comprimir. Devuelve Map(nombre, bytes) */
  async function abrirZip(b) {
    const d = new DataView(b.buffer, b.byteOffset, b.byteLength); let f = b.length - 22;
    while (f >= 0 && d.getUint32(f, true) !== 0x06054B50) f--;
    if (f < 0) throw new Error('no es un ZIP');
    const r = new Map(), txt = new TextDecoder(); let o = d.getUint32(f + 16, true);
    for (let i = d.getUint16(f + 10, true); i > 0; i--) {
      if (d.getUint32(o, true) !== 0x02014B50) throw new Error('ZIP dañado');
      const met = d.getUint16(o + 10, true), largo = d.getUint32(o + 20, true), ln = d.getUint16(o + 28, true), n = txt.decode(b.subarray(o + 46, o + 46 + ln)).replace(/\\/g, '/'), l = d.getUint32(o + 42, true);
      const ini = l + 30 + d.getUint16(l + 26, true) + d.getUint16(l + 28, true), q = b.subarray(ini, ini + largo);
      if (met === 8) r.set(n, new Uint8Array(await new Response(new Blob([q]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())); else if (met === 0) r.set(n, q); else throw new Error('ZIP no admitido');
      o += 46 + ln + d.getUint16(o + 30, true) + d.getUint16(o + 32, true);
    }
    return r;
  }
  /* Solo pasa lo que tiene la forma esperada: el archivo puede venir de cualquier sitio */
  const texto = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');
  function valido(p) {
    if (!p || !TIPOS[p.tipo] || !/^[a-z0-9]{6,20}$/.test(p.id) || typeof p.lat !== 'number' || typeof p.lon !== 'number' || !(Math.abs(p.lat) <= 90) || !(Math.abs(p.lon) <= 180)) return null;
    return { id: p.id, tipo: p.tipo, codigo: texto(p.codigo, 40), lat: p.lat, lon: p.lon, error: typeof p.error === 'number' && p.error >= 0 ? p.error : null, fecha: +p.fecha || 0, cambio: +p.cambio || +p.fecha || 0, litologia: texto(p.litologia, 300), unidad: texto(p.unidad, 500), hoja: texto(p.hoja, 120), notas: texto(p.notas, 5000),
      indicios: (Array.isArray(p.indicios) ? p.indicios : []).filter(q => q && texto(q.mineral, 60).trim()).map(q => ({ mineral: texto(q.mineral, 60).trim(), forma: Object.hasOwn(FORMAS, q.forma) ? q.forma : '', dudoso: q.dudoso === true })),
      medidas: (Array.isArray(p.medidas) ? p.medidas : []).filter(q => q && CLASES[q.clase] && q.hacia >= 0 && q.hacia < 360 && q.buz >= 0 && q.buz <= 90).map(q => ({ clase: q.clase, hacia: +q.hacia, buz: +q.buz })), fotos: (Array.isArray(p.fotos) ? p.fotos : []).filter(f => /^[a-z0-9]{6,24}$/.test(f)) };
  }
  async function leerCopia(b) {
    const z = await abrirZip(b), n = [...z.keys()].find(k => /(^|\/)libreta\.json$/.test(k)); if (!n) throw new Error('sin libreta');
    const raiz = n.slice(0, -'libreta.json'.length), j = JSON.parse(new TextDecoder().decode(z.get(n))), fotos = new Map();
    if (j.app !== 'MineralID' || !Array.isArray(j.puntos)) throw new Error('sin libreta');
    const puntos = j.puntos.map(valido).filter(Boolean);
    for (const p of puntos) { p.fotos.forEach((id, i) => { const f = z.get(raiz + nombreFoto(p, i)); if (f) fotos.set(id, f); }); p.fotos = p.fotos.filter(id => fotos.has(id)); }
    return { puntos, fotos };
  }

  const puro = { TIPOS, CLASES, FORMAS, indicios, textoIndicio, leerMedida, textoMedida, direccion, rumbo, codigo, shapefile, ficheros, abrirZip, leerCopia, valido, fechaTxt };
  if (typeof indexedDB === 'undefined') return puro;

  /* ---------- Guardado en el dispositivo ---------- */
  let base = null;
  const abrir = () => base || (base = new Promise((ok, mal) => {
    const r = indexedDB.open('mineralid-campo', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('puntos', { keyPath: 'id' }); r.result.createObjectStore('fotos', { keyPath: 'id' }); };
    r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); base = null; }; ok(r.result); };
    r.onerror = () => { base = null; mal(r.error); };
  }));
  /* Todo lo de una operación se guarda junto o no se guarda nada */
  async function operar(modo, f) {
    const db = await abrir();
    return new Promise((ok, mal) => { const t = db.transaction(['puntos', 'fotos'], modo), r = f(t.objectStore('puntos'), t.objectStore('fotos')); t.oncomplete = () => ok(r && 'result' in r ? r.result : undefined); t.onerror = t.onabort = () => mal(t.error); });
  }
  const id = () => Date.now().toString(36) + [...crypto.getRandomValues(new Uint8Array(5))].map(b => (b % 36).toString(36)).join('');
  const lista = async () => (await operar('readonly', p => p.getAll())).sort((a, b) => b.fecha - a.fecha);
  const foto = f => operar('readonly', (p, q) => q.get(f));
  /* nuevas = [{ id, blob }]; quitar = ids de fotos */
  const guardar = (punto, nuevas, quitar) => operar('readwrite', (p, f) => { p.put(punto); (nuevas || []).forEach(x => f.put(x)); (quitar || []).forEach(x => f.delete(x)); });
  const borrar = punto => operar('readwrite', (p, f) => { p.delete(punto.id); punto.fotos.forEach(x => f.delete(x)); });
  async function exportar(zip) {
    const puntos = await lista(), fotos = new Map();
    for (const x of puntos.flatMap(p => p.fotos)) { const r = await foto(x); if (r) fotos.set(x, new Uint8Array(await r.blob.arrayBuffer())); }
    const hoy = new Date(); return new Blob([zip(ficheros(puntos, fotos, hoy), hoy)], { type: 'application/zip' });
  }
  /* Añade lo que falta. Si un punto ya está, se queda el cambiado más tarde */
  async function recuperar(bytes) {
    const c = await leerCopia(bytes), ya = new Map((await lista()).map(p => [p.id, p])), q = c.puntos.filter(p => !ya.has(p.id) || (ya.get(p.id).cambio || 0) < p.cambio);
    await operar('readwrite', (p, f) => q.forEach(x => { const a = ya.get(x.id); if (a) a.fotos.filter(i => !x.fotos.includes(i)).forEach(i => f.delete(i)); p.put(x); x.fotos.forEach(i => f.put({ id: i, blob: new Blob([c.fotos.get(i)], { type: 'image/jpeg' }) })); }));
    return { leidos: c.puntos.length, nuevos: q.length };
  }
  return Object.assign({ id, lista, foto, guardar, borrar, exportar, recuperar }, puro);
})();
if (typeof module !== 'undefined' && module.exports) module.exports = LIBRETA;
