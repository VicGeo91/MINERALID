/* Red de reconocimiento por foto. Corre en un hilo aparte; si el visor no lo permite, en la propia página. */
(() => {
const HILO = typeof importScripts === 'function';
if (HILO) importScripts('ort.wasm.min.js');
const post = m => HILO ? self.postMessage(m) : self.motorFoto.onmessage({ data: m });
ort.env.wasm.wasmPaths = new URL(HILO ? './' : 'foto/', HILO ? self.location.href : document.baseURI).href;
ort.env.wasm.numThreads = 1;
let ses = null;
/* La red de minerales también sirve para rocas: se le pide además su salida interna de 768 números.
   Basta con añadir al final del modelo (formato protobuf) una segunda salida; los archivos red-*.bin no cambian. */
const RASGOS = '/Div_output_0';
const EXTRA = (() => {
  const n = Array.from(RASGOS, c => c.charCodeAt(0)), v = [0x0A, n.length, ...n, 0x12, 4, 0x0A, 2, 8, 1], g = [0x62, v.length, ...v];
  return [0x3A, g.length, ...g];
})();
const P = p => HILO ? p : 'foto/' + p;
async function load(parts, total) {
  let got = 0; const all = new Uint8Array(total + EXTRA.length); all.set(EXTRA, total);
  for (const p of parts) {
    const r = await fetch(P(p)); if (!r.ok) throw new Error('descarga ' + r.status);
    const rd = r.body.getReader();
    for (;;) { const { done, value } = await rd.read(); if (done) break; all.set(value, got); got += value.length; post({ t: 'pct', v: got / total }); }
  }
  if (got !== total) throw new Error('descarga incompleta');
  post({ t: 'ini' });
  ses = await ort.InferenceSession.create(all, { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
}
const run = async e => {
  const m = e.data;
  try {
    if (!ses) await load(m.parts, m.total);
    const out = [], ras = [];
    for (const x of m.fotos) { const r = await ses.run({ x: new ort.Tensor('float32', x, [1, 3, 224, 224]) }); out.push(Array.from(r.y.data)); ras.push(Array.from(r[RASGOS].data)); }
    post({ t: 'ok', id: m.id, out, ras });
  } catch (err) { post({ t: 'err', id: m.id, msg: String(err && err.message || err) }); }
};
if (HILO) self.onmessage = run; else self.motorFoto = { postMessage: d => run({ data: d }), onmessage: null };
})();
