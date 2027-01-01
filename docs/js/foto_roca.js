/* Modo «Roca» de la pestaña Foto. Suma dos redes: la de los minerales, con una capa propia (foto/rocas.json), y DINOv2 (foto/rocas-2.json) */
const FOTO_ROCA = (() => {
  /* roca: [en qué fijarse, con qué comprobarla, nombre en inglés] */
  const VISU = {
    'Arenisca': ['Granos de arena que se ven o se notan al tacto, como una lija.', 'Con la lupa se distinguen granos redondeados pegados por un cemento.', 'sandstone'],
    'Basalto': ['Oscura, pesada y de grano muy fino; a veces con burbujas o columnas.', 'Suele atraer algo el imán y puede llevar cristales verdes de olivino.', 'basalt'],
    'Caliza': ['Gris o crema, de grano fino, a menudo en capas y con restos de conchas.', 'Burbujea con fuerza con ácido clorhídrico diluido y se raya con la navaja.', 'limestone'],
    'Conglomerado': ['Cantos de más de 2 mm unidos por una matriz más fina.', 'Si los cantos son redondeados es conglomerado; si son angulosos, brecha.', 'conglomerate'],
    'Cuarcita': ['Muy dura, compacta y de brillo algo graso; rompe a través de los granos.', 'Raya el vidrio y no burbujea con ácido.', 'quartzite'],
    'Dolomía': ['Parecida a la caliza, a menudo más parda y con tacto arenoso.', 'Con ácido clorhídrico frío solo burbujea si se raspa a polvo.', 'dolostone'],
    'Esquisto': ['Láminas gruesas y brillantes, con micas que se ven a simple vista.', 'Se abre en lajas irregulares; puede llevar granates.', 'schist'],
    'Filita': ['Láminas finas con brillo sedoso; las micas no se distinguen a simple vista.', 'Está entre la pizarra, mate, y el esquisto, con micas visibles.', 'phyllite'],
    'Gabro': ['Oscura y pesada, con cristales visibles de plagioclasa gris y piroxeno negro.', 'Tiene la composición del basalto, pero con cristales que se ven a simple vista.', 'gabbro'],
    'Gneis': ['Bandas claras y oscuras alternas, o cristales en forma de ojo.', 'Tiene los minerales del granito, pero orientados.', 'gneiss'],
    'Granito': ['Cristales visibles y sin orientar: cuarzo gris, feldespato claro y mica negra.', 'Si los cristales forman bandas, piensa en un gneis.', 'granite'],
    'Lutita': ['Grano finísimo que no se ve; blanda y a menudo en láminas que se desmenuzan.', 'Se raya con facilidad y huele a tierra al mojarla.', 'shale'],
    'Mármol': ['Cristales que brillan al girarla, blanca o con vetas.', 'Burbujea con ácido clorhídrico y no raya el vidrio, a diferencia de la cuarcita.', 'marble'],
    'Pizarra': ['Oscura, mate y muy fina; se abre en placas planas y lisas.', 'Suena a teja al golpearla. La lutita es más blanda y suena sorda.', 'slate'],
    'Riolita': ['Clara o rojiza, de grano muy fino, con cristales sueltos de cuarzo o feldespato.', 'Puede mostrar bandas de flujo. Tiene la composición del granito, pero volcánica.', 'rhyolite'],
    'Serpentinita': ['Verde, a veces casi negra, con brillo de cera y superficies pulidas o con vetas.', 'Se nota suave o jabonosa y se raya con la navaja. Suele atraer el imán. No la cortes ni la muelas: puede llevar amianto.', 'serpentinite'],
    'Sílex': ['De grano invisible y aspecto de cera o porcelana; rompe en conchas con bordes cortantes.', 'Raya el vidrio y no burbujea con ácido, a diferencia de la caliza que suele rodearlo.', 'chert'],
    'Travertino': ['Crema o parda, con huecos y bandas; a veces con moldes de tallos y hojas.', 'Burbujea con fuerza con ácido clorhídrico diluido. Se forma en manantiales y cascadas.', 'travertine'],
    'Yeso': ['Blanca, gris o rojiza; masiva, en capas o con vetas de fibras brillantes.', 'Se raya con la uña y no burbujea con ácido.', 'gypsum']
  };
  let capa = null, capa2 = null;
  async function carga() {
    if (capa2) return;
    const [a, b] = await Promise.all(['rocas', 'rocas-2'].map(async f => { const r = await fetch(`foto/${f}.json`); if (!r.ok) throw new Error(f + ' ' + r.status); return r.json(); }));
    capa = a; capa2 = b;
  }
  /* Reparto entre las rocas a partir de los 768 números de la red (media de las fotos, sus espejos y un recorte cerrado de cada una).
     Con la segunda red se suman los dos resultados; sin ella, «solo» ajusta la confianza de la primera */
  const capaLineal = (c, x) => c.W.map((w, i) => w.reduce((s, v, j) => s + v * x[j], c.b[i]));
  function reparto(c, x, c2, x2) {
    const l1 = capaLineal(c, x), l2 = x2 && capaLineal(c2, x2), l = l1.map((v, i) => l2 ? v + l2[i] : v * c.solo), m = Math.max(...l), e = l.map(v => Math.exp(v - m)), s = e.reduce((a, b) => a + b, 0);
    return c.rocas.map((roca, i) => ({ roca, p: e[i] / s })).sort((a, b) => b.p - a.p);
  }
  const veredicto = l => l[0].p >= 0.7 ? `Lo más probable es ${l[0].roca.toLowerCase()}.` : l[0].p >= 0.4 ? `Se parece sobre todo a ${l[0].roca.toLowerCase()}, pero no es seguro.` : 'La foto no basta: ninguna roca destaca con claridad.';
  async function mostrar() {
    const n = ph.run;
    try { await carga(); } catch (e) { phMsg('No se pudieron cargar los datos de las rocas. Prueba otra vez con internet.', 'bad'); return; }
    if (n !== ph.run || !ph.ras || ph.modo !== 'roca') return;
    const l = reparto(capa, ph.ras, capa2, ph.ras2), top = l.slice(0, 5).filter((x, i) => i < 3 || x.p >= 0.05);
    $('ph-res').hidden = false; $('ph-verd').textContent = veredicto(l);
    $('ph-sub').textContent = `Solo con la foto. El porcentaje es el reparto entre las ${l.length} rocas que conoce, no una garantía: si la tuya no está en la lista, elegirá la más parecida.${ph.ras2 ? '' : ' Esta vez no se pudo usar la segunda red, y el acierto es algo menor.'}`;
    $('ph-cand').innerHTML = top.map((x, i) => {
      const v = VISU[x.roca], plega = i > 0 && enMovil();
      return `<li>${plega ? '<details><summary>' : ''}<div class="ph-h"><b>${esc(x.roca)}</b><span class="ph-p">${pct(x.p)}</span></div>
      <div class="ph-bar"><i style="width:${Math.max(1, x.p * 100).toFixed(1)}%"></i></div>${plega ? '</summary>' : ''}
      <p>${esc(v[0])}</p><p class="sum"><b>Compruébalo:</b> ${esc(v[1])}</p>
      <p class="sum"><a href="https://commons.wikimedia.org/w/index.php?search=${v[2]}+rock&amp;ns6=1" target="_blank" rel="noopener">Comparar con otras fotos</a></p>${plega ? '</details>' : ''}</li>`; }).join('');
  }
  function modo(m) {
    ph.modo = m; const roca = m === 'roca';
    document.querySelectorAll('[name=ph-modo]').forEach(r => { r.checked = r.value === m; });
    document.querySelector('#ph-res .ph-pruebas').hidden = roca; $('ph-sitio').hidden = roca;
    $('ph-sobre-roca').hidden = !roca; $('ph-sobre-mineral').hidden = roca;
    /* la misma foto vale para los dos modos; para rocas solo se repite si falta la segunda red */
    if (roca && ph.last && !ph.ras2 && !ph.busy) { $('ph-res').hidden = true; phSend(); } else phShow();
  }
  document.querySelectorAll('[name=ph-modo]').forEach(r => r.addEventListener('change', () => modo(r.value)));
  modo('roca');
  return { mostrar, modo, reparto, veredicto, VISU };
})();
