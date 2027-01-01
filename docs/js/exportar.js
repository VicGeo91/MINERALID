'use strict';
/* MineralID · exporta un diagrama a PNG, JPG o PDF. Todo se hace en el dispositivo: no se envía nada.
   Redibuja el SVG de la pantalla en un lienzo, con fondo blanco y los colores claros, y añade título, leyenda y notas. */
const EXPORTAR = (() => {
  const ANCHO = 17 / 2.54;                                                   /* pulgadas: el ancho útil de una hoja A4 */
  const CALIDAD = { normal: { ppp: 150, jpg: 0.85 }, alta: { ppp: 300, jpg: 0.92 }, maxima: { ppp: 600, jpg: 0.97 } };
  const MIME = { png: 'image/png', jpg: 'image/jpeg', pdf: 'application/pdf' };

  /* ---------- Archivos: solo bytes ---------- */
  const une = l => { const r = new Uint8Array(l.reduce((s, x) => s + x.length, 0)); let i = 0; for (const x of l) { r.set(x, i); i += x.length; } return r; };
  const ascii = s => Uint8Array.from(s, c => c.charCodeAt(0));
  const TCRC = Int32Array.from({ length: 256 }, (_, c) => { for (let k = 0; k < 8; k++) c = c & 1 ? c >>> 1 ^ 0xEDB88320 : c >>> 1; return c; });
  function crc(b) { let c = ~0; for (let i = 0; i < b.length; i++) c = TCRC[(c ^ b[i]) & 255] ^ c >>> 8; return ~c >>> 0; }
  /* ZIP sin comprimir: las imágenes ya lo están. ficheros = [{ n: nombre sin tildes, b: bytes }] */
  function zip(ficheros, fecha) {
    const f = fecha, hora = f.getHours() << 11 | f.getMinutes() << 5 | f.getSeconds() >> 1, dia = f.getFullYear() - 1980 << 9 | f.getMonth() + 1 << 5 | f.getDate();
    const cab = (firma, campos) => { const d = new DataView(new ArrayBuffer(4 + campos.reduce((s, c) => s + c[1], 0))); d.setUint32(0, firma, true); let i = 4; for (const [v, n] of campos) { if (n === 2) d.setUint16(i, v, true); else d.setUint32(i, v, true); i += n; } return new Uint8Array(d.buffer); };
    const partes = [], indice = []; let pos = 0;
    for (const { n, b } of ficheros) {
      const nom = ascii(n), com = [[20, 2], [0, 2], [0, 2], [hora, 2], [dia, 2], [crc(b), 4], [b.length, 4], [b.length, 4], [nom.length, 2], [0, 2]], l = cab(0x04034B50, com);
      partes.push(l, nom, b); indice.push(cab(0x02014B50, [[20, 2]].concat(com, [[0, 2], [0, 2], [0, 2], [0, 4], [pos, 4]])), nom); pos += l.length + nom.length + b.length;
    }
    const t = une(indice);
    return une(partes.concat([t, cab(0x06054B50, [[0, 2], [0, 2], [ficheros.length, 2], [ficheros.length, 2], [t.length, 4], [pos, 4], [0, 2]])]));
  }
  /* Resolución escrita en el archivo, para que un documento lo ponga a su tamaño real */
  function pngPpp(b, ppp) {
    const d = new DataView(new ArrayBuffer(21)), m = Math.round(ppp / 0.0254);
    d.setUint32(0, 9); d.setUint32(4, 0x70485973); d.setUint32(8, m); d.setUint32(12, m); d.setUint8(16, 1);      /* pHYs, detrás de IHDR */
    d.setUint32(17, crc(new Uint8Array(d.buffer, 4, 13)));
    return une([b.subarray(0, 33), new Uint8Array(d.buffer), b.subarray(33)]);
  }
  function jpgPpp(b, ppp) {
    const r = b.slice();
    if (r[2] === 0xFF && r[3] === 0xE0 && r[6] === 0x4A && r[7] === 0x46) { r[13] = 1; r[14] = r[16] = ppp >> 8; r[15] = r[17] = ppp & 255; }   /* cabecera JFIF */
    return r;
  }
  /* PDF con una página A4 por imagen JPG, sin volver a comprimirlas. hojas = [{ jpg, w, h }] */
  function pdf(hojas, titulo) {
    const hex = 'FEFF' + Array.from({ length: titulo.length }, (_, i) => titulo.charCodeAt(i).toString(16).padStart(4, '0')).join('').toUpperCase();
    const obj = [['<< /Type /Catalog /Pages 2 0 R >>'], [`<< /Type /Pages /Kids [${hojas.map((_, i) => `${3 + 3 * i} 0 R`).join(' ')}] /Count ${hojas.length} >>`]];
    hojas.forEach(({ jpg, w, h }, i) => {
      let an = ANCHO * 72, al = an * h / w; const max = 842 - 80, k = 3 + 3 * i;
      if (al > max) { an *= max / al; al = max; }
      const dibujo = `q ${an.toFixed(2)} 0 0 ${al.toFixed(2)} ${((595 - an) / 2).toFixed(2)} ${(842 - 40 - al).toFixed(2)} cm /I Do Q`;
      obj.push([`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /I ${k + 2} 0 R >> >> /Contents ${k + 1} 0 R >>`],
        [`<< /Length ${dibujo.length} >>\nstream\n${dibujo}\nendstream`],
        [`<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`, jpg, '\nendstream']);
    });
    obj.push([`<< /Title <${hex}> /Producer (MineralID) >>`]);
    const partes = [ascii('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n')], pos = []; let n = partes[0].length;
    const pon = x => { const b = typeof x === 'string' ? ascii(x) : x; partes.push(b); n += b.length; };
    obj.forEach((o, i) => { pos.push(n); pon(`${i + 1} 0 obj\n`); o.forEach(pon); pon('\nendobj\n'); });
    const xref = n;
    pon(`xref\n0 ${obj.length + 1}\n0000000000 65535 f \n` + pos.map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('') + `trailer\n<< /Size ${obj.length + 1} /Root 1 0 R /Info ${obj.length} 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
    return une(partes);
  }
  const SUBI = '₀₁₂₃₄₅₆₇₈₉';
  const nombre = (titulo, ext) => 'MineralID_' + titulo.replace(/[₀-₉]/g, c => SUBI.indexOf(c)).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.' + ext;
  const puro = { CALIDAD, ANCHO, pngPpp, jpgPpp, pdf, zip, nombre, crc };
  if (typeof document === 'undefined') return puro;

  /* ---------- Dibujo ---------- */
  const CLARO = { '--bg': '#F2F3F0', '--surface': '#FFFFFF', '--ink': '#1A1F24', '--muted': '#5B656E', '--line': '#D9DCD6', '--accent': '#234E9B', '--accent-soft': '#E4EBF7', '--ok': '#1E7A4C', '--warn': '#8F5400', '--warn-soft': '#FBEBCF', '--bad': '#B3261E' };
  const FUENTE = '"IBM Plex Sans", system-ui, sans-serif', MARGEN = 14;
  function pintaSvg(g, svg) {
    const n = (e, k) => +e.getAttribute(k) || 0;
    (function rama(nodo, op) {
      for (const e of nodo.children) {
        if (e.tagName === 'title') continue;
        const cs = getComputedStyle(e), o = op * +cs.opacity;
        if (e.tagName === 'g') { rama(e, o); continue; }
        g.save(); g.globalAlpha = o;
        const t = e.transform.baseVal.consolidate(); if (t) { const m = t.matrix; g.transform(m.a, m.b, m.c, m.d, m.e, m.f); }
        if (e.tagName === 'text') {
          g.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${FUENTE}`; g.fillStyle = cs.fill;
          g.textAlign = { middle: 'center', end: 'right' }[cs.textAnchor] || 'left'; g.fillText(e.textContent, n(e, 'x'), n(e, 'y'));
        } else {
          const p = new Path2D(e.tagName === 'path' ? e.getAttribute('d') : e.tagName === 'polygon' ? `M${e.getAttribute('points')}Z` : undefined);
          if (e.tagName === 'rect') p.rect(n(e, 'x'), n(e, 'y'), n(e, 'width'), n(e, 'height'));
          if (e.tagName === 'circle') p.arc(n(e, 'cx'), n(e, 'cy'), n(e, 'r'), 0, 7);
          if (cs.fill !== 'none') { g.fillStyle = cs.fill; g.fill(p); }
          if (cs.stroke !== 'none') { g.strokeStyle = cs.stroke; g.lineWidth = parseFloat(cs.strokeWidth); g.lineJoin = cs.strokeLinejoin; g.lineCap = cs.strokeLinecap; g.setLineDash(cs.strokeDasharray === 'none' ? [] : cs.strokeDasharray.split(/[ ,]+/).map(parseFloat)); g.stroke(p); }
        }
        g.restore();
      }
    })(svg, 1);
  }
  /* Texto en líneas. Cada trozo: { t, b: negrita, c: color, svg: marca, sep: espacio antes } */
  function parrafo(g, trozos, tam, x0, ancho, y) {
    const pal = trozos.flatMap(q => (q.svg ? [q] : q.t.split(/\s+/).filter(Boolean).map((t, i) => Object.assign({}, q, { t, sep: i ? 0 : q.sep }))));
    let x = x0; const op = []; y += tam;
    for (const [i, q] of pal.entries()) {
      g.font = `${q.b ? 600 : 400} ${tam}px ${FUENTE}`;
      const an = q.svg ? 12 : g.measureText(q.t).width, e = x === x0 ? 0 : (q.sep || tam * 0.27);
      const sig = pal[i + 1] && (q.svg || (q.b && !pal[i + 1].b)) ? g.measureText(pal[i + 1].t).width + tam : 0;      /* el código o la marca no se separan de su nombre */
      if (x + e + an + sig > x0 + ancho && x > x0) { x = x0; y += tam * 1.4; op.push([q, x, y]); x += an; } else { op.push([q, x + e, y]); x += e + an; }
    }
    return { fin: y + tam * 0.4, pinta: () => op.forEach(([q, a, b]) => {
      if (q.svg) { g.save(); g.translate(a, b - 9); pintaSvg(g, q.svg); g.restore(); return; }
      g.font = `${q.b ? 600 : 400} ${tam}px ${FUENTE}`; g.fillStyle = q.c; g.textAlign = 'left'; g.fillText(q.t, a, b);
    }) };
  }
  async function lienzo(fig, titulo, pie, ppp) {
    await Promise.all([400, 600].map(p => document.fonts.load(`${p} 10px "IBM Plex Sans"`)));
    /* Copia fuera de la vista, siempre en claro aunque el teléfono esté en oscuro */
    const caja = document.createElement('div'); caja.className = 'tr-res'; caja.setAttribute('aria-hidden', 'true');
    caja.style.cssText = 'position:fixed;left:-9999px;top:0;width:400px;'; Object.entries(CLARO).forEach(([k, v]) => caja.style.setProperty(k, v));
    caja.append(fig.cloneNode(true)); document.body.append(caja);
    try {
      const svg = caja.querySelector('svg'), vb = svg.viewBox.baseVal, total = vb.width + 2 * MARGEN, cv = document.createElement('canvas'), g = cv.getContext('2d', { alpha: false });
      const limpio = e => e.textContent.replace(/\s+/g, ' ').trim(), tinta = CLARO['--ink'], gris = CLARO['--muted'];
      const notas = [...caja.querySelectorAll('.hint')].map(limpio).concat(pie ? [pie] : []);
      const ley = [...caja.querySelectorAll('.rc-ley > span')].map(s => {
        const c = s.classList.contains('on') || s.querySelector('svg') ? tinta : gris, b = s.querySelector('b'), m = s.querySelector('svg'), t = limpio(s);
        return (m ? [{ svg: m, sep: 10 }] : []).concat(b ? [{ t: b.textContent, b: true, c, sep: 10 }, { t: t.slice(b.textContent.length), c }] : [{ t, c }]);
      });
      const hoja = () => {
        const op = [], pon = (tr, tam) => { const p = parrafo(g, tr, tam, MARGEN, vb.width, y); op.push(p.pinta); y = p.fin; };
        let y = MARGEN - 4;
        pon([{ t: titulo, b: true, c: tinta }], 13); y += 6;
        const ys = y; op.push(() => { g.save(); g.translate(MARGEN, ys); pintaSvg(g, svg); g.restore(); }); y += vb.height + 6;
        if (ley.length) { pon(ley.flat(), 8.5); y += 3; }
        notas.forEach(t => { pon([{ t, c: gris }], 7.5); y += 1; });
        pon([{ t: 'Hecho con MineralID', c: gris }], 6.5);
        return { alto: y + MARGEN - 6, op };
      };
      const k = ANCHO * ppp / total, alto = hoja().alto;
      cv.width = Math.round(total * k); cv.height = Math.round(alto * k);
      g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, cv.width, cv.height); g.setTransform(k, 0, 0, k, 0, 0);
      hoja().op.forEach(f => f());
      return cv;
    } finally { caja.remove(); }
  }
  async function imagen(fig, { titulo, pie, tipo, calidad }) {
    const q = CALIDAD[calidad], cv = await lienzo(fig, titulo, pie, q.ppp), w = cv.width, h = cv.height;
    const blob = await new Promise(ok => cv.toBlob(ok, tipo === 'png' ? MIME.png : MIME.jpg, tipo === 'pdf' ? Math.max(0.92, q.jpg) : q.jpg));
    cv.width = cv.height = 0;                                               /* libera la memoria en el teléfono */
    if (!blob) throw new Error('lienzo');
    const b = new Uint8Array(await blob.arrayBuffer());
    return { w, h, b: tipo === 'png' ? pngPpp(b, q.ppp) : tipo === 'jpg' ? jpgPpp(b, q.ppp) : b };
  }
  async function crear(fig, op) {
    const { w, h, b } = await imagen(fig, op);
    return { w, h, blob: new Blob([op.tipo === 'pdf' ? pdf([{ jpg: b, w, h }], op.titulo) : b], { type: MIME[op.tipo] }) };
  }
  /* Todos en un archivo: PDF con una página por gráfico, o ZIP con una imagen por gráfico */
  async function crearTodos(l, { tipo, calidad }, avisa) {
    const r = [];
    for (const [i, q] of l.entries()) { avisa(i + 1, l.length); await new Promise(ok => setTimeout(ok, 20)); r.push(Object.assign(await imagen(q.fig, Object.assign({ tipo, calidad }, q)), { titulo: q.titulo })); }
    return tipo === 'pdf' ? new Blob([pdf(r.map(q => ({ jpg: q.b, w: q.w, h: q.h })), 'Gráficos de MineralID')], { type: MIME.pdf })
      : new Blob([zip(r.map((q, i) => ({ n: String(i + 1).padStart(2, '0') + '_' + nombre(q.titulo, tipo).slice(10), b: q.b })), new Date())], { type: 'application/zip' });
  }

  /* ---------- Botón y cuadro ---------- */
  const boton = (titulo, pie) => `<button type="button" class="btn ex-abre" data-exportar="${esc(titulo)}" data-pie="${esc(pie || '')}" aria-label="Exportar ${esc(titulo)}">Exportar</button>`;
  const dlg = $('ex-dlg'); let actual = null;
  const ficha = b => ({ fig: b.closest('.rc-dia'), titulo: b.dataset.exportar, pie: b.dataset.pie });
  /* Los gráficos con datos, también los de los apartados plegados */
  const graficos = () => [...document.querySelectorAll('#rc-res [data-exportar]')].filter(b => !b.closest('#rc-res [hidden]')).map(ficha);
  function abrir(q) {
    const n = graficos().length; actual = q;
    $('ex-h').textContent = q.todos ? 'Exportar todos los gráficos' : 'Exportar diagrama';
    $('ex-que').textContent = q.todos ? `${n} gráfico${n === 1 ? '' : 's'}: ${graficos().map(g => g.titulo).join(', ')}.` : q.titulo;
    $('ex-como').hidden = !q.todos; $('ex-todos').hidden = !!q.todos || n < 2; $('ex-todos').textContent = `Todos los gráficos (${n})`;
    di(''); if (!dlg.open) dlg.showModal();
  }
  const pintarComo = () => { $('ex-como').textContent = dlg.querySelector('[name="ex-tipo"]:checked').value === 'pdf' ? 'Un solo PDF, con un gráfico por página.' : 'Un archivo ZIP, con una imagen por gráfico.'; };
  dlg.addEventListener('change', pintarComo); pintarComo();
  $('ex-todos').addEventListener('click', () => abrir({ todos: true }));
  $('rc-todos').addEventListener('click', () => abrir({ todos: true }));
  /* El número del botón sigue a lo que haya dibujado en cualquier apartado */
  const contar = () => {
    const n = graficos().length, t = n === 1 ? 'Exportar el gráfico' : `Exportar todos los gráficos (${n})`;
    if ($('rc-todos').hidden === !!n) $('rc-todos').hidden = !n;          /* solo si cambia: escribirlo igual volvería a avisar sin fin */
    if ($('rc-todos').textContent !== t) $('rc-todos').textContent = t;
  };
  new MutationObserver(contar).observe($('rc-res'), { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
  const di = (t, mal) => { $('ex-msg').textContent = t; $('ex-msg').className = mal ? 'note bad' : 'hint'; };
  $('panel-roca').addEventListener('click', e => {
    const b = e.target.closest('[data-exportar]'); if (!b) return;
    abrir(ficha(b));
  });
  $('ex-x').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  $('ex-go').addEventListener('click', async () => {
    const tipo = dlg.querySelector('[name="ex-tipo"]:checked').value, calidad = dlg.querySelector('[name="ex-cal"]:checked').value;
    $('ex-go').disabled = $('ex-todos').disabled = true; di('Preparando el archivo…');
    await new Promise(ok => setTimeout(ok, 30));                            /* deja que se vea el aviso */
    try {
      const q = actual, blob = q.todos ? await crearTodos(graficos(), { tipo, calidad }, (i, n) => di(`Preparando ${i} de ${n}…`)) : (await crear(q.fig, Object.assign({ tipo, calidad }, q))).blob, a = document.createElement('a'), u = URL.createObjectURL(blob);
      a.href = u; a.download = q.todos ? nombre('Gráficos', tipo === 'pdf' ? 'pdf' : tipo + '.zip') : nombre(q.titulo, tipo); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
      const kb = blob.size / 1024;
      di(`Listo: ${a.download} (${kb < 1000 ? Math.round(kb) + ' KB' : (kb / 1024).toFixed(1).replace('.', ',') + ' MB'}). Míralo en las descargas.`);
    } catch { di('No se pudo crear el archivo. Prueba con una calidad menor.', true); }
    $('ex-go').disabled = $('ex-todos').disabled = false;
  });
  return Object.assign({ boton, crear, crearTodos, graficos }, puro);
})();
if (typeof module !== 'undefined' && module.exports) module.exports = EXPORTAR;
