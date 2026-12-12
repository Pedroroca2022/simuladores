'use strict';
/* Panel de visitas de Simuladores TI.
   Rápido: muestra al instante lo guardado, consulta en paralelo respetando el límite
   del servicio (30 consultas / 10 s) y guarda para siempre los días ya cerrados. */
(() => {
  const NS = 'simuladores-ti-unemi';
  const API = 'https://abacus.jasoncameron.dev/get/' + NS + '/';
  const GUARDA = 'pr-sim-panel-v2', PREF = 'pr-sim-panel-pref';
  const LIMITE = 3, VENTANA = 1100, PARALELO = 4;   // el servicio admite ~3 consultas por segundo
  const MATERIAS_CADA = 10 * 60 * 1000, AUTO = 60 * 1000;
  const $ = s => document.querySelector(s);
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const fmt = n => n == null ? '—' : Number(n).toLocaleString('es-EC');
  const dormir = ms => new Promise(r => setTimeout(r, ms));
  const reducir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clave = d => `d-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  /* ---------- preferencias: tema y color ---------- */
  const pref = (() => { try { return JSON.parse(localStorage.getItem(PREF) || '{}'); } catch { return {}; } })();
  const guardarPref = () => { try { localStorage.setItem(PREF, JSON.stringify(pref)); } catch {} };
  const raiz = document.documentElement;
  const temaActual = () => raiz.dataset.tema === 'auto' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'oscuro' : 'claro') : raiz.dataset.tema;
  $('#tema').addEventListener('click', () => { pref.tema = temaActual() === 'oscuro' ? 'claro' : 'oscuro'; raiz.dataset.tema = pref.tema; guardarPref(); });
  document.querySelectorAll('#acentos button').forEach(b => {
    b.setAttribute('aria-pressed', String(raiz.dataset.acento === b.dataset.acento));
    b.addEventListener('click', () => {
      pref.acento = b.dataset.acento; raiz.dataset.acento = pref.acento; guardarPref();
      document.querySelectorAll('#acentos button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    });
  });

  /* ---------- almacén: lo guardado se muestra al instante ---------- */
  let db = { v: Object.create(null), t: Object.create(null), matT: 0 };
  try { const g = JSON.parse(localStorage.getItem(GUARDA) || 'null'); if (g && g.v && typeof g.v === 'object') { for (const [k, v] of Object.entries(g.v)) if (/^[A-Za-z0-9_.-]{1,64}$/.test(k) && Number.isFinite(v) && v >= 0) db.v[k] = v; for (const [k, t] of Object.entries(g.t || {})) if (db.v[k] != null && Number.isFinite(t)) db.t[k] = t; db.matT = Number.isFinite(g.matT) ? g.matT : 0; } } catch {}
  const persistir = () => { try { localStorage.setItem(GUARDA, JSON.stringify(db)); } catch {} };
  const val = k => db.v[k];

  /* ---------- consultas: en paralelo pero dentro del límite ---------- */
  const marcas = [];
  async function turno() {
    for (;;) {
      const ahora = Date.now();
      while (marcas.length && ahora - marcas[0] > VENTANA) marcas.shift();
      if (marcas.length < LIMITE) { marcas.push(ahora); return; }
      await dormir(VENTANA - (ahora - marcas[0]) + 30);
    }
  }
  async function leer(k, intento = 0) {
    await turno();
    try {
      const c = new AbortController(); const t = setTimeout(() => c.abort(), 8000);
      const r = await fetch(API + k, { cache: 'no-store', credentials: 'omit', signal: c.signal }); clearTimeout(t);
      if (r.status === 404) return 0;
      if (r.status === 429 && intento < 6) {   // el servicio dice cuánto esperar
        let ms = 1100; try { const m = /([\d.]+)\s*ms/.exec((await r.json()).error || ''); if (m) ms = Math.ceil(+m[1]) + 150; } catch {}
        await dormir(ms); return leer(k, intento + 1);
      }
      if (!r.ok) return null;
      const j = await r.json(); const v = Number(j && j.value); return Number.isFinite(v) && v >= 0 ? Math.min(Math.floor(v), 1e9) : 0;   // solo enteros válidos
    } catch { return null; }
  }
  let fallos = 0;
  async function consultar(claves, alAvanzar) {
    let i = 0;
    const trabajador = async () => {
      while (i < claves.length) {
        const k = claves[i++]; const v = await leer(k);
        if (v == null) fallos++; else { db.v[k] = v; db.t[k] = Date.now(); }
        alAvanzar && alAvanzar();
      }
    };
    await Promise.all(Array.from({ length: Math.min(PARALELO, claves.length) }, trabajador));
  }

  /* ---------- animaciones ---------- */
  const actual = new WeakMap();
  function contar(nodo, destino) {
    if (destino == null) return;
    const desde = actual.get(nodo) ?? 0; actual.set(nodo, destino);
    if (reducir || desde === destino) { nodo.textContent = fmt(destino); return; }
    const ini = performance.now(), dur = 900;
    const paso = t => {
      const p = Math.min(1, (t - ini) / dur), e = 1 - Math.pow(1 - p, 3);
      nodo.textContent = fmt(Math.round(desde + (destino - desde) * e));
      if (p < 1) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
    nodo.closest('.kpi')?.classList.remove('late'); void nodo.offsetWidth; nodo.closest('.kpi')?.classList.add('late');
  }

  /* ---------- pintar ---------- */
  const hoy0 = new Date(); const dias = [];
  for (let i = 29; i >= 0; i--) { const d = new Date(hoy0); d.setDate(hoy0.getDate() - i); dias.push(d); }
  const kDias = dias.map(clave), kHoy = kDias[29], kAyer = kDias[28];
  const RESUMEN = ['visitas', 'p-web-pc', 'p-web-movil', 'p-escritorio', 'p-android', 'ex-ini-practica', 'ex-ini-simulacro', 'ex-ini-nuevas', 'ex-fin'];
  let materias = [];

  function barras(caja, filas) {
    const max = Math.max(1, ...filas.map(f => f.v || 0));
    if (caja.children.length !== filas.length) {
      caja.replaceChildren(...filas.map((f, i) => {
        const fila = el('div', 'fila'); fila.style.setProperty('--i', i);
        const nom = el('span', 'nom', f.n); nom.title = f.n;
        const pista = el('div', 'pista'); const b = el('i', 'b'); b.style.setProperty('--c', f.c || 'var(--acc)'); pista.append(b);
        fila.append(nom, pista, el('span', 'val', '0')); return fila;
      }));
    }
    filas.forEach((f, i) => {
      const fila = caja.children[i];
      fila.querySelector('.nom').textContent = f.n; fila.querySelector('.nom').title = f.n;
      fila.querySelector('.b').style.setProperty('--c', f.c || 'var(--acc)');
      requestAnimationFrame(() => { fila.querySelector('.b').style.width = `${Math.max(2, (f.v || 0) / max * 100)}%`; });
      contar(fila.querySelector('.val'), f.v || 0);
    });
  }

  function pintarDias() {
    const n = kDias.map(k => val(k) ?? 0); const max = Math.max(1, ...n);
    const g = $('#grafico');
    if (!g.children.length) {
      g.replaceChildren(...dias.map((d, i) => {
        const col = el('div', 'col'); col.style.setProperty('--i', i);
        col.dataset.fecha = d.toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'long' });
        col.append(el('i', 'barra' + (i === 29 ? ' hoy' : ''))); return col;
      }));
      $('#ejes').replaceChildren(...dias.map((d, i) => el('span', '', i % 5 === 4 || i === 29 ? (i === 29 ? 'Hoy' : d.toLocaleDateString('es-EC', { day: 'numeric', month: 'short' })) : '')));
    }
    [...g.children].forEach((col, i) => {
      col.dataset.v = n[i];
      requestAnimationFrame(() => { col.firstChild.style.height = `${val(kDias[i]) == null ? 0 : Math.max(3, n[i] / max * 100)}%`; });
    });
    const s7 = n.slice(-7).reduce((a, b) => a + b, 0), s30 = n.reduce((a, b) => a + b, 0);
    contar($('#kHoy'), n[29]); contar($('#k7'), s7); contar($('#k30'), s30);
    const dif = n[29] - n[28]; const chip = $('#kHoyVs .chip');
    chip.textContent = (dif > 0 ? '▲ ' : dif < 0 ? '▼ ' : '= ') + fmt(Math.abs(dif)); chip.className = 'chip ' + (dif > 0 ? 'sube' : dif < 0 ? 'baja' : '');
    $('#k30prom').textContent = `promedio ${fmt(Math.round(s30 / 30 * 10) / 10)} por día`;
    const sp = $('#spark'); const m7 = Math.max(1, ...n.slice(-7));
    if (!sp.children.length) sp.replaceChildren(...n.slice(-7).map(() => el('i')));
    [...sp.children].forEach((b, i) => { b.style.height = `${Math.max(8, n[23 + i] / m7 * 100)}%`; });
  }

  const PLAT = [['p-web-pc', 'Web en computadora', '#3b6cff'], ['p-web-movil', 'Web en celular', '#8b5cf6'], ['p-escritorio', 'App de escritorio', '#06b6d4'], ['p-android', 'App Android', '#22c55e']];
  function pintarResumen() {
    contar($('#kTotal'), val('visitas'));
    const vs = PLAT.map(p => val(p[0]) || 0); const tot = vs.reduce((a, b) => a + b, 0);
    let acc = 0; const partes = PLAT.map((p, i) => { const a = acc; acc += tot ? vs[i] / tot * 360 : 0; return `${p[2]} ${a}deg ${acc}deg`; });
    $('#dona').style.setProperty('--dona', tot ? `conic-gradient(${partes.join(',')})` : 'conic-gradient(var(--line) 0 360deg)');
    contar($('#donaTot'), tot);
    const ul = $('#leyenda');
    if (!ul.children.length) ul.replaceChildren(...PLAT.map(p => { const li = el('li'); const c = el('i'); c.style.background = p[2]; li.append(c, el('span', 'n', p[1]), el('b', '', '0'), el('small', '', '0%')); return li; }));
    PLAT.forEach((p, i) => { const li = ul.children[i]; contar(li.querySelector('b'), vs[i]); li.querySelector('small').textContent = tot ? `${Math.round(vs[i] / tot * 100)}%` : '0%'; });
    const ini = ['ex-ini-practica', 'ex-ini-simulacro', 'ex-ini-nuevas'].reduce((a, k) => a + (val(k) || 0), 0);
    barras($('#examenes'), [
      { n: 'Práctica', v: val('ex-ini-practica'), c: '#3b6cff' }, { n: 'Simulacro', v: val('ex-ini-simulacro'), c: '#8b5cf6' },
      { n: 'Preguntas nuevas', v: val('ex-ini-nuevas'), c: '#ec4899' }, { n: 'Terminados', v: val('ex-fin'), c: '#22c55e' }]);
    $('#tasa').textContent = ini ? `${Math.round((val('ex-fin') || 0) / ini * 100)}% de los exámenes se terminan` : ' ';
  }

  function pintarMaterias() {
    if (!materias.length) return;
    const filas = materias.map(m => ({ n: m.nombre, v: val(('m-' + m.id).slice(0, 64)) || 0 })).sort((a, b) => b.v - a.v);
    const usadas = filas.filter(f => f.v > 0);
    barras($('#materias'), (usadas.length ? usadas : filas).slice(0, 12).map((f, i) => ({ ...f, c: i === 0 ? 'var(--acc)' : 'var(--acc2)' })));
    $('#notaMat').textContent = usadas.length ? `${usadas.length} de ${materias.length} materias con visitas` : 'aún no hay materias abiertas';
  }

  /* tooltip del gráfico */
  const tip = $('#tip');
  $('#grafico').addEventListener('pointermove', e => {
    const col = e.target.closest('.col'); if (!col) { tip.hidden = true; return; }
    tip.textContent = `${col.dataset.fecha}: ${fmt(col.dataset.v)} visitas`; tip.hidden = false;
    const r = tip.parentElement.getBoundingClientRect(), c = col.getBoundingClientRect();
    const medio = tip.offsetWidth / 2 + 8, x = c.left - r.left + c.width / 2;
    tip.style.left = `${Math.min(Math.max(x, medio), r.width - medio)}px`; tip.style.top = `${Math.max(tip.offsetHeight + 4, c.top - r.top - 8)}px`;
  });
  $('#grafico').addEventListener('pointerleave', () => { tip.hidden = true; });

  /* ---------- ciclo de carga ---------- */
  let ocupado = false;
  function estado(txt, modo) { $('#estado').textContent = txt; $('#vivo').className = 'vivo ' + (modo || ''); }
  async function cargar(forzar) {
    if (ocupado) return; ocupado = true; fallos = 0;
    $('#recargar').classList.add('gira'); estado('Actualizando…', 'cargando');
    const ahora = Date.now();
    // 1) lo urgente: resumen + hoy + ayer (≈1 s)
    await consultar([...RESUMEN, kHoy, kAyer], () => {});
    pintarResumen(); pintarDias();
    // 2) días pasados: solo los que no están guardados (un día cerrado ya no cambia)
    const faltan = kDias.slice(0, 28).filter(k => forzar || val(k) == null || (db.t[k] && db.t[k] < new Date(k.slice(2) + 'T23:59:59').getTime()));
    if (faltan.length) await consultar(faltan, () => pintarDias());
    pintarDias();
    // 3) materias: cada 10 minutos (o al pulsar actualizar)
    if (!materias.length) { try { materias = await fetch('data/index.json', { cache: 'no-store' }).then(r => r.json()); } catch {} }
    const km = materias.map(m => ('m-' + m.id).slice(0, 64));
    if (forzar || !db.matT || ahora - db.matT > MATERIAS_CADA || km.some(k => val(k) == null)) {
      let n = 0; await consultar(km, () => { if (++n % 8 === 0) pintarMaterias(); });
      if (!fallos) db.matT = Date.now();
    }
    pintarMaterias(); persistir();
    const hora = new Date().toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    estado(fallos ? `Actualizado ${hora} · ${fallos} sin respuesta` : `En vivo · ${hora}`, fallos ? 'aviso' : 'ok');
    $('#recargar').classList.remove('gira'); ocupado = false;
  }

  // pinta al instante lo guardado y luego actualiza
  pintarResumen(); pintarDias();
  fetch('data/index.json', { cache: 'no-store' }).then(r => r.json()).then(m => { materias = m; pintarMaterias(); }).catch(() => {});
  $('#recargar').addEventListener('click', () => cargar(true));
  cargar(false);
  setInterval(() => { if (!document.hidden) cargar(false); }, AUTO);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) cargar(false); });
})();
