'use strict';
/* Revisa cada 20 s si la actualización terminó y vuelve sola a la aplicación. */
(() => {
  const estado = document.getElementById('estado');
  let intentos = 0;
  async function revisar() {
    intentos++;
    try {
      const r = await fetch('./?revisar=' + Date.now(), { cache: 'no-store', credentials: 'omit' });
      const t = await r.text();
      if (r.ok && !t.includes('data-mantenimiento')) { estado.textContent = '¡Listo! Volviendo al simulador…'; location.replace('./'); return; }
    } catch {}
    estado.textContent = `Seguimos trabajando… revisamos de nuevo en 20 segundos (${intentos}).`;
    setTimeout(revisar, 20000);
  }
  setTimeout(revisar, 20000);
})();
