/* Red de reconocimiento por foto. Corre en un hilo aparte; si el visor no lo permite, en la propia página. */
(() => {
const HILO = typeof importScripts === 'function';
if (HILO) importScripts('ort.wasm.min.js');
const post = m => HILO ? self.postMessage(m) : self.motorFoto.onmessage({ data: m });
ort.env.wasm.wasmPaths = new URL(HILO ? './' : 'foto/', HILO ? self.location.href : document.baseURI).href;
ort.env.wasm.numThreads = 1;
let ses = null, ses2 = null;
/* La red de minerales también sirve para rocas: se le pide además su salida interna de 768 números.
   Basta con añadir al final del modelo (formato protobuf) una segunda salida; los archivos red-*.bin no cambian. */
const RASGOS = '/Div_output_0';
const EXTRA = (() => {
  const n = Array.from(RASGOS, c => c.charCodeAt(0)), v = [0x0A, n.length, ...n, 0x12, 4, 0x0A, 2, 8, 1], g = [0x62, v.length, ...v];
  return [0x3A, g.length, ...g];
})();
const P = p => HILO ? p : 'foto/' + p;
async function load(parts, total, extra, suma, antes) {
  let got = 0; const all = new Uint8Array(total + extra.length); all.set(extra, total);
  for (const p of parts) {
    const r = await fetch(P(p)); if (!r.ok) throw new Error('descarga ' + r.status);
    const rd = r.body.getReader();
    for (;;) { const { done, value } = await rd.read(); if (done) break; all.set(value, got); got += value.length; post({ t: 'pct', v: (antes + got) / suma, total: suma }); }
  }
  if (got !== total) throw new Error('descarga incompleta');
  post({ t: 'ini' });
  return ort.InferenceSession.create(all, { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
}
/* Segunda red, solo para rocas: DINOv2. De su salida se usan la ficha de clase y la media de las demás, cada una con longitud 1 */
const MED = [0.485, 0.456, 0.406], DES = [0.229, 0.224, 0.225], N2 = 768;
async function rasgos2(x) {
  const q = x.length / 3, e = x.map((v, i) => { const c = Math.floor(i / q); return ((v + 1) / 2 - MED[c]) / DES[c]; });
  const h = (await ses2.run({ pixel_values: new ort.Tensor('float32', e, [1, 3, 224, 224]) })).last_hidden_state.data, n = h.length / N2;
  const a = Array.from(h.subarray(0, N2)), b = new Array(N2).fill(0);
  for (let t = 1; t < n; t++) for (let j = 0; j < N2; j++) b[j] += h[t * N2 + j];
  const uno = v => { const l = Math.sqrt(v.reduce((s, y) => s + y * y, 0)); return v.map(y => y / l); };
  return [...uno(a), ...uno(b)];
}
const run = async e => {
  const m = e.data;
  try {
    const s = m.segunda, suma = (ses ? 0 : m.total) + (s && !ses2 ? s.total : 0), antes = ses ? 0 : m.total;
    if (!ses) ses = await load(m.parts, m.total, EXTRA, suma, 0);
    const out = [], ras = [];
    for (const x of m.fotos) { const r = await ses.run({ x: new ort.Tensor('float32', x, [1, 3, 224, 224]) }); out.push(Array.from(r.y.data)); ras.push(Array.from(r[RASGOS].data)); }
    /* Si la segunda red no se puede usar (sin internet o sin memoria), queda el resultado de la primera */
    let ras2 = null, falta = '';
    if (s) try {
      if (!ses2) ses2 = await load(s.parts, s.total, [], suma, antes);
      post({ t: 'dos' }); ras2 = []; for (const x of s.fotos) ras2.push(await rasgos2(x));
    } catch (err) { ras2 = null; falta = String(err && err.message || err); }
    post({ t: 'ok', id: m.id, out, ras, ras2, falta });
  } catch (err) { post({ t: 'err', id: m.id, msg: String(err && err.message || err) }); }
};
if (HILO) self.onmessage = run; else self.motorFoto = { postMessage: d => run({ data: d }), onmessage: null };
})();
