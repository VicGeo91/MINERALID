/* MineralID · instalación, uso sin conexión y aviso de versión nueva. */
const $ = id => document.getElementById(id);

/* Botón «Instalar»: Chrome avisa cuando la app se puede instalar */
let peticion = null;
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  peticion = e;
  $('aviso-instalar').hidden = false;
});
$('instalar-go').addEventListener('click', async () => {
  if (!peticion) return;
  const p = peticion;
  peticion = null;
  $('aviso-instalar').hidden = true;
  await p.prompt();
});
window.addEventListener('appinstalled', () => { $('aviso-instalar').hidden = true; });

/* Copia local de la app */
const estado = txt => { $('estado-red').textContent = txt; };

async function activarSinConexion() {
  if (!('serviceWorker' in navigator)) {
    estado('Este navegador no permite usar la app sin conexión.');
    return;
  }
  let actualizando = false;
  let enEspera = null;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (actualizando) location.reload();
  });
  $('version-go').addEventListener('click', () => {
    if (!enEspera) return;
    actualizando = true;
    enEspera.postMessage('activar');
  });
  const avisar = sw => { enEspera = sw; $('aviso-version').hidden = false; };

  try {
    const reg = await navigator.serviceWorker.register('sw.js');
    if (reg.waiting && navigator.serviceWorker.controller) avisar(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const nuevo = reg.installing;
      nuevo.addEventListener('statechange', () => {
        if (nuevo.state === 'installed' && navigator.serviceWorker.controller) avisar(nuevo);
        if (nuevo.state === 'redundant' && !reg.active) estado('No se pudo guardar la app para usarla sin conexión. Recarga la página con internet.');
      });
    });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && navigator.onLine) reg.update().catch(() => {});
    });
    await navigator.serviceWorker.ready;
    estado('Lista para usar sin conexión.');
  } catch (e) {
    estado('No se pudo guardar la app para usarla sin conexión. Recarga la página con internet.');
  }
}
activarSinConexion();
