'use strict';
/* Panel de visitas de Simuladores TI: lee los contadores anónimos (Abacus) sin modificarlos. */
(() => {
  const NS = 'simuladores-ti-unemi';
  const API = 'https://abacus.jasoncameron.dev/get/' + NS + '/';
  const PAUSA = 380;                 // el servicio permite 30 consultas cada 10 s: vamos con calma
  const CACHE = 'pr-sim-panel-v1', VIGENCIA = 5 * 60 * 1000;
  const $ = s => document.querySelector(s);
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const fmt = n => n == null ? '—' : Number(n).toLocaleString('es-EC');
  const dormir = ms => new Promise(r => setTimeout(r, ms));
  const clave = d => `d-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  let memo = {};
  try { const c = JSON.parse(sessionStorage.getItem(CACHE) || 'null'); if (c && Date.now() - c.t < VIGENCIA) memo = c.v; } catch {}

  /* valor de un contador; si no existe todavía, es 0. Nunca lanza error. */
  async function leer(k, intento = 0) {
    if (k in memo) return memo[k];
    try {
      const c = new AbortController(); const t = setTimeout(() => c.abort(), 8000);
      const r = await fetch(API + k, { cache: 'no-store', credentials: 'omit', signal: c.signal }); clearTimeout(t);
      if (r.status === 404) { memo[k] = 0; return 0; }
      if (r.status === 429 && intento < 3) { await dormir(4000 * (intento + 1)); return leer(k, intento + 1); }
      if (!r.ok) return null;
      const j = await r.json(); const v = Number.isFinite(j.value) ? j.value : 0; memo[k] = v; return v;
    } catch { return null; }
  }
  let hechos = 0, total = 1, fallos = 0;
  const avance = () => { $('#progreso').style.width = `${Math.round(hechos / total * 100)}%`; };
  async function lote(claves, alTerminar) {
    const out = {};
    for (const k of claves) {
      const ya = k in memo; out[k] = await leer(k); if (out[k] == null) fallos++;
      hechos++; avance(); alTerminar && alTerminar(out);
      if (!ya) await dormir(PAUSA);
    }
    return out;
  }

  function barras(caja, filas, color) {
    const max = Math.max(1, ...filas.map(f => f.v || 0));
    caja.replaceChildren(...filas.map(f => {
      const fila = el('div', 'fila');
      const nom = el('span', 'nom', f.n); nom.title = f.n;
      const pista = el('div', 'pista'); const b = el('i', 'b'); b.style.width = `${Math.max(2, (f.v || 0) / max * 100)}%`; b.style.background = f.c || color; pista.append(b);
      fila.append(nom, pista, el('span', 'val', fmt(f.v))); return fila;
    }));
  }

  async function cargar(forzar) {
    if (forzar) { memo = {}; try { sessionStorage.removeItem(CACHE); } catch {} }
    fallos = 0; hechos = 0;
    $('#estado').textContent = 'Cargando…'; $('#recargar').disabled = true; document.body.classList.add('cargando');
    const hoy = new Date(); const dias = [];
    for (let i = 29; i >= 0; i--) { const d = new Date(hoy); d.setDate(hoy.getDate() - i); dias.push(d); }
    const resumen = ['visitas', 'p-web-pc', 'p-web-movil', 'p-escritorio', 'p-android', 'ex-ini-practica', 'ex-ini-simulacro', 'ex-ini-nuevas', 'ex-fin'];
    let materias = [];
    try { materias = await fetch('data/index.json', { cache: 'no-store' }).then(r => r.json()); } catch {}
    total = resumen.length + dias.length + materias.length; avance();

    const r = await lote(resumen);
    $('#kTotal').textContent = fmt(r.visitas);
    barras($('#plataformas'), [
      { n: 'Web en computadora', v: r['p-web-pc'], c: '#2453F0' }, { n: 'Web en celular', v: r['p-web-movil'], c: '#8b5cf6' },
      { n: 'App de escritorio', v: r['p-escritorio'], c: '#0ea5e9' }, { n: 'App Android', v: r['p-android'], c: '#16a34a' }]);
    barras($('#examenes'), [
      { n: 'Práctica iniciada', v: r['ex-ini-practica'], c: '#2453F0' }, { n: 'Simulacro iniciado', v: r['ex-ini-simulacro'], c: '#8b5cf6' },
      { n: 'Preguntas nuevas', v: r['ex-ini-nuevas'], c: '#ec4899' }, { n: 'Exámenes terminados', v: r['ex-fin'], c: '#16a34a' }]);

    const dv = await lote(dias.map(clave), parcial => pintarDias(dias, parcial));
    pintarDias(dias, dv);

    const mv = await lote(materias.map(m => ('m-' + m.id).slice(0, 64)));
    const filas = materias.map(m => ({ n: m.nombre, v: mv[('m-' + m.id).slice(0, 64)] || 0 })).sort((a, b) => b.v - a.v);
    const usadas = filas.filter(f => f.v > 0);
    barras($('#materias'), (usadas.length ? usadas : filas).slice(0, 15), '#2453F0');
    $('#notaMat').textContent = usadas.length ? `${usadas.length} de ${materias.length} materias con visitas` : 'aún no hay materias abiertas';

    try { sessionStorage.setItem(CACHE, JSON.stringify({ t: Date.now(), v: memo })); } catch {}
    const hora = new Date().toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit' });
    $('#estado').textContent = fallos ? `Actualizado ${hora} · ${fallos} dato(s) no respondieron, pulsa Actualizar` : `Actualizado ${hora}`;
    $('#recargar').disabled = false; document.body.classList.remove('cargando');
  }

  function pintarDias(dias, v) {
    const vals = dias.map(d => v[clave(d)] ?? null);
    const n = vals.map(x => x || 0);
    const max = Math.max(1, ...n);
    const g = $('#grafico'); const ejes = $('#ejes');
    g.replaceChildren(...dias.map((d, i) => {
      const col = el('div', 'col'); const b = el('i', 'barra' + (i === dias.length - 1 ? ' hoy' : ''));
      b.style.height = `${vals[i] == null ? 0 : Math.max(2, n[i] / max * 100)}%`;
      col.title = `${d.toLocaleDateString('es-EC', { weekday: 'short', day: 'numeric', month: 'short' })}: ${vals[i] == null ? '…' : fmt(n[i])} visitas`;
      if (n[i] > 0) col.append(el('span', 'num', fmt(n[i])));
      col.append(b); return col;
    }));
    ejes.replaceChildren(...dias.map((d, i) => el('span', '', i % 5 === 4 || i === dias.length - 1 ? d.toLocaleDateString('es-EC', { day: 'numeric', month: 'short' }) : '')));
    const s7 = n.slice(-7).reduce((a, b) => a + b, 0), s30 = n.reduce((a, b) => a + b, 0);
    $('#kHoy').textContent = fmt(n[n.length - 1]);
    $('#kHoyVs').textContent = `ayer: ${fmt(n[n.length - 2])}`;
    $('#k7').textContent = fmt(s7); $('#k7prom').textContent = `promedio ${fmt(Math.round(s7 / 7 * 10) / 10)} por día`;
    $('#k30').textContent = fmt(s30); $('#k30prom').textContent = `promedio ${fmt(Math.round(s30 / 30 * 10) / 10)} por día`;
  }

  $('#recargar').addEventListener('click', () => cargar(true));
  cargar(false);
})();
