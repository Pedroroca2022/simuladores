'use strict';
/* Aplica el tema y el color guardados antes de pintar (evita parpadeo). */
try {
  const p = JSON.parse(localStorage.getItem('pr-sim-panel-pref') || '{}');
  if (p.tema) document.documentElement.dataset.tema = p.tema;
  if (p.acento) document.documentElement.dataset.acento = p.acento;
} catch {}
/* No permitir que el panel se cargue dentro de otra página (clickjacking). */
if (window.top !== window.self) { document.documentElement.hidden = true; document.documentElement.inert = true; try { window.top.location.replace(location.href); } catch {} }
