/* Modo «Roca» de la pestaña Foto. Usa la misma red que los minerales y le añade una capa propia: foto/rocas.json */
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
  let capa = null;
  async function carga() {
    if (capa) return capa;
    const r = await fetch('foto/rocas.json'); if (!r.ok) throw new Error('rocas ' + r.status);
    return (capa = await r.json());
  }
  /* Reparto entre las rocas a partir de los 768 números de la red (media de las fotos, sus espejos y un recorte cerrado de cada una) */
  function reparto(c, x) {
    const l = c.W.map((w, i) => w.reduce((s, v, j) => s + v * x[j], c.b[i])), m = Math.max(...l), e = l.map(v => Math.exp(v - m)), s = e.reduce((a, b) => a + b, 0);
    return c.rocas.map((roca, i) => ({ roca, p: e[i] / s })).sort((a, b) => b.p - a.p);
  }
  const veredicto = l => l[0].p >= 0.7 ? `Lo más probable es ${l[0].roca.toLowerCase()}.` : l[0].p >= 0.4 ? `Se parece sobre todo a ${l[0].roca.toLowerCase()}, pero no es seguro.` : 'La foto no basta: ninguna roca destaca con claridad.';
  async function mostrar() {
    let c; const n = ph.run;
    try { c = await carga(); } catch (e) { phMsg('No se pudieron cargar los datos de las rocas. Prueba otra vez con internet.', 'bad'); return; }
    if (n !== ph.run || !ph.ras || ph.modo !== 'roca') return;
    const l = reparto(c, ph.ras), top = l.slice(0, 5).filter((x, i) => i < 3 || x.p >= 0.05);
    $('ph-res').hidden = false; $('ph-verd').textContent = veredicto(l);
    $('ph-sub').textContent = `Solo con la foto. El porcentaje es el reparto entre las ${l.length} rocas que conoce, no una garantía: si la tuya no está en la lista, elegirá la más parecida.`;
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
    phShow();                                        /* la misma foto vale para los dos modos: no se vuelve a analizar */
  }
  document.querySelectorAll('[name=ph-modo]').forEach(r => r.addEventListener('change', () => modo(r.value)));
  modo('roca');
  return { mostrar, modo, reparto, veredicto, VISU };
})();
