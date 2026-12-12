'use strict';
{
const GRUPOS = {0:'Propedéutico',2:'2.º semestre',3:'3.º semestre',4:'4.º semestre',5:'5.º semestre',6:'6.º semestre',7:'7.º semestre',8:'8.º semestre',9:'Módulos'};
const NUM = {0:'P',9:'M'};
const ID_RE = /^[a-z0-9-]{1,80}$/;
const IMG_RE = /^data:image\/webp;base64,[A-Za-z0-9+/]+={0,2}$/;
const SVGNS = 'http://www.w3.org/2000/svg';
const $ = s => document.querySelector(s);
/* ---------- seguridad: no permitir que el sitio oficial se cargue dentro de otra página (clickjacking) ---------- */
if (window.top !== window.self && location.hostname !== 'appassets.androidplatform.net' && !location.hostname.endsWith('claudeusercontent.com')) {
  // primero se oculta (Chrome bloquea la redirección sin avisar), luego se intenta abrir el sitio fuera del marco
  document.documentElement.hidden = true; document.documentElement.inert = true;
  try { window.top.location.replace(location.href); } catch {}
}
/* ---------- Trusted Types: bloquea la inyección de código en el DOM (defensa contra XSS) ---------- */
const TT = (() => {
  try {
    return window.trustedTypes?.createPolicy('simuladores', {
      createScriptURL: u => {
        const url = new URL(u, location.href);
        if (url.origin === location.origin && /\/sw\.js$/.test(url.pathname)) return url.href;
        if (url.origin === 'https://www.googletagmanager.com' && url.pathname === '/gtag/js') return url.href;
        throw new TypeError('URL de script no permitida');
      },
    }) || null;
  } catch { return null; }
})();
const urlScript = u => (TT ? TT.createScriptURL(u) : u);
const el = (tag, props = {}, kids = []) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null) continue;
    if (k === 'text') n.textContent = v;
    else if (k === 'class') n.className = v;
    else if (k === 'style') n.style.cssText = v; // CSSOM: compatible con la CSP
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v);
  }
  for (const c of [].concat(kids)) if (c != null) n.append(c);
  return n;
};
const icon = (id, cls = 'ic') => { const s = document.createElementNS(SVGNS, 'svg'); s.setAttribute('class', cls); s.setAttribute('aria-hidden', 'true'); const u = document.createElementNS(SVGNS, 'use'); u.setAttribute('href', '#' + id); s.append(u); return s; };
const fmt = n => n.toLocaleString('es-EC');
const nota = n => n.toLocaleString('es-EC', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const shuffle = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const str = (v, max = 4000) => typeof v === 'string' ? v.slice(0, max) : '';
const nrm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const DIAS_NUEVO = 21;
const APP = /SimuladoresTIApp/.test(navigator.userAgent); // dentro del APK de Android
const WEB_VERSION = '1.9.7';            // súbela junto con version.json en cada publicación
const APP_CODE = (() => { const m = navigator.userAgent.match(/SimuladoresTIApp\/[0-9.]{1,20} \(([0-9]{1,9})\)/); return m && m[1] ? Number(m[1]) : 0; })();
if (APP) document.documentElement.classList.add('app');
const reciente = s => s.x > 0 && s.act && (Date.now() - Date.parse(s.act + 'T12:00:00')) / 864e5 <= DIAS_NUEVO;
const clock = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

/* ---------- ícono por materia ---------- */
const MAPA = [
  [/redes|conmutacion|comunicacion|escalabilidad/, 's-network'], [/bases-de-datos/, 's-db'], [/mineria|inteligencia-de-negocios|estadistica/, 's-chart'],
  [/inteligencia-artificial/, 's-brain'], [/seguridad|auditoria/, 's-shield'], [/forense/, 's-forensic'], [/sistemas-operativos/, 's-server'],
  [/arquitectura|digitales/, 's-cpu'], [/programacion|estructura|web|aplicaciones/, 's-code'], [/ingenieria-de-software|proyectos/, 's-layers'],
  [/interfaces|interaccion/, 's-screen'], [/matematicas|ecuaciones|numericos/, 's-math'], [/electricidad/, 's-bolt'], [/realidad-nacional/, 's-globe'],
  [/administracion-y|practicas-laborales/, 's-brief'], [/liderazgo|servicio-comunitario/, 's-users'], [/arte/, 's-palette'], [/emprendimiento/, 's-bulb'],
  [/deontologia|epistemologia/, 's-scale'], [/ofimatica/, 's-file'], [/investigacion/, 's-flask'], [/propedeutico/, 's-compass']
];
const iconoDe = id => (MAPA.find(([re]) => re.test(id)) || [0, 's-book'])[1];
const sIcon = (id, big) => el('span', { class: 's-ic' + (big ? ' big' : ''), 'aria-hidden': 'true' }, icon(iconoDe(id), ''));

/* ---------- progreso: se guarda solo en este navegador (sin cuentas) ---------- */
const S_KEY = 'pr-sim-v1';
const readJ = (st, k, d) => { try { const v = JSON.parse(st.getItem(k) || 'null'); return v && typeof v === 'object' ? v : d; } catch { return d; } };
const writeJ = (st, k, v) => { try { st.setItem(k, JSON.stringify(v)); } catch {} };
/* ---------- consentimiento de cookies (decide de verdad dónde se guarda todo) ---------- */
const TITULO = 'Simuladores TI · Banco de preguntas gratis · TI UNEMI';
const C_KEY = 'pr-sim-consent', C_VER = 1;
const FUNC_KEYS = ['pr-sim-v1', 'pr-sim-a11y', 'pr-sim-plegados'];
let CONSENT = (() => { const c = readJ(localStorage, C_KEY, null); return c && c.v === C_VER ? c : null; })();
const permiteFun = () => !!CONSENT?.funcional;
const area = () => permiteFun() ? localStorage : sessionStorage;
// Mientras no decida, el progreso que ya existía se muestra (copia a la sesión) sin escribir en el dispositivo.
if (!CONSENT) for (const k of FUNC_KEYS) { try { const v = localStorage.getItem(k); if (v != null && sessionStorage.getItem(k) == null) sessionStorage.setItem(k, v); } catch {} }
function moverDatos(aLocal) {
  for (const k of FUNC_KEYS) {
    try {
      if (aLocal) { const v = sessionStorage.getItem(k); if (v != null) localStorage.setItem(k, v); }
      else { const v = localStorage.getItem(k); if (v != null && sessionStorage.getItem(k) == null) sessionStorage.setItem(k, v); localStorage.removeItem(k); }
    } catch {}
  }
}
/* ---------- estadísticas (Google Analytics 4): solo con consentimiento explícito ---------- */
const GA_ID = '';   // ← ID de GA4 (G-XXXXXXXXXX). Vacío = sin analítica. Al activarlo, añade en la CSP de index.html:
                    //   script-src https://www.googletagmanager.com · connect-src/img-src https://*.google-analytics.com https://*.analytics.google.com
let GA_ON = false;
function cargarAnalitica(si) {
  if (!GA_ID || !/^G-[A-Z0-9]{4,12}$/.test(GA_ID)) return;
  window['ga-disable-' + GA_ID] = !si;
  if (!si) {   // al retirar el permiso se borran sus cookies
    document.cookie.split(';').map(c => c.split('=')[0].trim()).filter(n => /^_ga/.test(n))
      .forEach(n => { document.cookie = `${n}=; Max-Age=0; path=/`; document.cookie = `${n}=; Max-Age=0; path=/; domain=.${location.hostname}`; });
    GA_ON = false; return;
  }
  if (GA_ON) return; GA_ON = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', GA_ID, { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false });
  if (!document.getElementById('gtagjs')) { const sc = document.createElement('script'); sc.id = 'gtagjs'; sc.async = true; sc.src = urlScript(`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`); document.head.append(sc); }
  medir('page_view');
}
function medir(evento, datos = {}) {
  if (!GA_ON || !window.gtag) return;
  const ruta = location.hash.replace(/[^#\w-]/g, '').slice(0, 60) || '#inicio';
  window.gtag('event', evento, { page_title: document.title, page_location: location.origin + location.pathname + ruta, ...datos });
}
window.addEventListener('hashchange', () => medir('page_view'));
function cargarFuentes(si) {
  const id = 'gfonts';
  const ya = document.getElementById(id);
  if (si && !ya) {
    document.head.append(el('link', { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' }),
      el('link', { id, rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Atkinson+Hyperlegible:wght@400;700&display=swap' }));
  } else if (!si && ya) ya.remove();
}
function guardarConsent(funcional, terceros, analitica = false) {
  const antes = permiteFun();
  CONSENT = { v: C_VER, funcional: !!funcional, terceros: !!terceros, analitica: !!(analitica && GA_ID), fecha: new Date().toISOString() };
  writeJ(localStorage, C_KEY, CONSENT);
  if (CONSENT.funcional && !antes) moverDatos(true);
  if (!CONSENT.funcional) moverDatos(false);
  cargarFuentes(CONSENT.terceros);
  cargarAnalitica(CONSENT.analitica);
  $('#ckBar').hidden = true;
}
const store = { get() { return readJ(area(), S_KEY, {}); }, set(v) { writeJ(area(), S_KEY, v); } };
function mezclar(a, b) {
  const out = { res: { ...(a.res || {}) }, hechos: (a.hechos || 0) + (b.hechos || 0) };
  for (const [id, r] of Object.entries(b.res || {})) {
    const x = out.res[id];
    out.res[id] = !x ? r : { best: Math.max(x.best || 0, r.best || 0), last: r.last, intentos: (x.intentos || 0) + (r.intentos || 0), fecha: r.fecha };
  }
  return out;
}

(function unirVersionesAnteriores() { // versiones anteriores tenían cuentas locales: se unen en un solo progreso
  const P = readJ(localStorage, 'pr-sim-perfiles', null);
  if (!P) return;
  let data = store.get();
  for (const x of Array.isArray(P.lista) ? P.lista : []) {
    const k = `pr-sim-v1:${x && x.id}`; const d = readJ(localStorage, k, null);
    if (d) { data = mezclar(data, d); try { localStorage.removeItem(k); } catch {} }
  }
  store.set(data); try { localStorage.removeItem('pr-sim-perfiles'); } catch {}
})();

/* ---------- apariencia y accesibilidad ---------- */
const A_KEY = 'pr-sim-a11y';
const A_DEF = { tema: 'light', brillo: 100, calido: 0, letra: 100, contraste: false, legible: false, quieto: false };
let A = { ...A_DEF, ...readJ(area(), A_KEY, {}) };
function aplicarA11y() {
  const r = document.documentElement;
  r.dataset.tema = ['light', 'dark', 'auto'].includes(A.tema) ? A.tema : 'light';
  r.style.setProperty('--fs', `${Math.min(140, Math.max(90, +A.letra || 100))}%`);
  r.toggleAttribute('data-contrast', !!A.contraste);
  r.toggleAttribute('data-legible', !!A.legible);
  r.toggleAttribute('data-quieto', !!A.quieto);
  const b = Math.min(100, Math.max(55, +A.brillo || 100));
  $('#dim').style.opacity = String((100 - b) / 100);
  $('#warm').style.opacity = String(Math.min(60, Math.max(0, +A.calido || 0)) / 100 * 0.55);
  const dark = r.dataset.tema === 'dark' || (r.dataset.tema === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#171b25' : '#ffffff');
}
function pintarA11y() {
  for (const i of document.querySelectorAll('input[name=tema]')) i.checked = i.value === A.tema;
  $('#brillo').value = A.brillo; $('#brilloV').textContent = `${A.brillo} %`;
  $('#calido').value = A.calido; $('#calidoV').textContent = `${A.calido} %`;
  $('#letra').value = A.letra; $('#letraV').textContent = `${A.letra} %`;
  $('#contraste').checked = !!A.contraste; $('#legible').checked = !!A.legible; $('#quieto').checked = !!A.quieto;
}
function guardarA11y() { writeJ(area(), A_KEY, A); aplicarA11y(); pintarA11y(); }
document.querySelectorAll('input[name=tema]').forEach(i => i.addEventListener('change', () => { A.tema = i.value; guardarA11y(); }));
for (const k of ['brillo', 'calido', 'letra']) $('#' + k).addEventListener('input', e => { A[k] = Number(e.target.value); guardarA11y(); });
for (const k of ['contraste', 'legible', 'quieto']) $('#' + k).addEventListener('change', e => { A[k] = e.target.checked; guardarA11y(); });
$('#a11yReset').addEventListener('click', () => { A = { ...A_DEF }; guardarA11y(); });
const abrirA11y = () => { pintarA11y(); $('#a11y').showModal(); };
$('#a11yBtn').addEventListener('click', abrirA11y);
$('#a11yBtn2').addEventListener('click', abrirA11y);
$('#a11yClose').addEventListener('click', () => $('#a11y').close());
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', aplicarA11y);
aplicarA11y();

/* ---------- pantalla completa (modo concentración) ---------- */
const fsOk = !!(document.fullscreenEnabled && document.documentElement.requestFullscreen);
function pintarFs() {
  const on = !!document.fullscreenElement;
  for (const b of document.querySelectorAll('.fs-btn')) {
    b.hidden = !fsOk; b.classList.toggle('on', on);
    b.setAttribute('aria-label', on ? 'Salir de pantalla completa' : 'Pantalla completa'); b.title = on ? 'Salir de pantalla completa' : 'Pantalla completa (modo concentración)';
    b.replaceChildren(icon(on ? 'i-min' : 'i-max'));
  }
}
document.querySelectorAll('.fs-btn').forEach(b => b.addEventListener('click', async () => {
  try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); } catch {}
  pintarFs();
}));
document.addEventListener('fullscreenchange', pintarFs);
pintarFs();

/* ---------- confirmación (sin alert/confirm del navegador) ---------- */
function preguntar(titulo, mensaje, si = 'Confirmar') {
  const d = $('#confirm');
  $('#cfT').textContent = titulo; $('#cfMsg').textContent = mensaje; $('#cfYes').textContent = si;
  $('#cfYes').classList.toggle('peligro', /borrar|eliminar/i.test(si));
  return new Promise(res => {
    const fin = v => { $('#cfYes').onclick = $('#cfNo').onclick = null; d.onclose = null; if (d.open) d.close(); res(v); };
    $('#cfYes').onclick = () => fin(true); $('#cfNo').onclick = () => fin(false); d.onclose = () => fin(false);
    d.showModal(); $('#cfNo').focus();
  });
}

/* ---------- datos ---------- */
let INDEX = [];
const cache = new Map();
function validQ(q) {
  if (!q || typeof q !== 'object' || !str(q.p)) return null;
  const out = { t: q.t, p: str(q.p) };
  if (q.img && IMG_RE.test(q.img)) out.img = q.img;
  if (str(q.e)) out.e = str(q.e, 1500);
  if (q.ia === 1) out.ia = 1;
  if (q.t === 'r') {
    if (!Array.isArray(q.izq) || !Array.isArray(q.der) || !q.par || typeof q.par !== 'object') return null;
    out.izq = q.izq.map(x => str(x, 600)); out.der = q.der.map(x => str(x, 600)); out.par = {};
    for (let i = 0; i < out.izq.length; i++) { const j = q.par[i]; if (!Number.isInteger(j) || j < 0 || j >= out.der.length) return null; out.par[i] = j; }
    return out;
  }
  if (!Array.isArray(q.o) || !Array.isArray(q.c) || !q.o.length || !q.c.length) return null;
  out.o = q.o.map(x => str(x, 1200));
  if (q.c.some(i => !Number.isInteger(i) || i < 0 || i >= out.o.length)) return null;
  out.c = q.c.slice(); out.t = out.c.length > 1 ? 'm' : 'u';
  return out;
}
async function loadSubject(id) {
  if (!ID_RE.test(id) || !INDEX.some(s => s.id === id)) throw new Error('Materia no encontrada');
  if (cache.has(id)) return cache.get(id);
  const meta = INDEX.find(s => s.id === id);
  const r = await fetch(`data/${id}.json`, { credentials: 'same-origin' });
  if (!r.ok) throw new Error('No se pudo cargar el banco de preguntas');
  const raw = await r.json();
  const qs = (Array.isArray(raw) ? raw : []).map(validQ).filter(Boolean);
  if (meta.x > 0) {
    try {
      const rx = await fetch(`data/extra/${id}.json`, { credentials: 'same-origin' });
      const ex = rx.ok ? await rx.json() : [];
      for (const q of (Array.isArray(ex) ? ex : []).map(validQ).filter(Boolean)) { q.nueva = 1; qs.push(q); }
    } catch {}
  }
  cache.set(id, qs);
  return qs;
}

/* ---------- vistas y rutas ---------- */
const LEGAL = ['privacidad', 'terminos', 'cookies', 'seguridad'];
const views = { home: $('#v-home'), subject: $('#v-subject'), progress: $('#v-progress'), exam: $('#v-exam'), legal: $('#v-legal') };
function show(v) {
  for (const [k, n] of Object.entries(views)) n.hidden = k !== v;
  document.body.classList.toggle('focus', v === 'exam');
  for (const a of document.querySelectorAll('.nav a')) a.removeAttribute('aria-current');
  const cur = v === 'progress' ? '#progreso' : v === 'home' ? '#inicio' : null;
  if (cur) document.querySelector(`.nav a[href="${cur}"]`)?.setAttribute('aria-current', 'page');
}
let timerId = null;
function stopTimer() { if (timerId) { clearInterval(timerId); timerId = null; } }
let EX = null; // examen en curso
function route() {
  stopTimer(); EX = null;
  const h = location.hash.slice(1);
  if (h.startsWith('m-')) { openSubject(h.slice(2)); return; }
  if (h === 'progreso') { document.title = 'Mi progreso · Simuladores TI'; show('progress'); renderProgress(); window.scrollTo(0, 0); return; }
  if (LEGAL.includes(h)) {
    show('legal');
    for (const a of document.querySelectorAll('.legal')) a.hidden = a.dataset.doc !== h;
    for (const a of document.querySelectorAll('.legal-tabs a')) a.toggleAttribute('aria-current', a.dataset.doc === h);
    document.title = `${document.querySelector(`.legal[data-doc="${h}"] h1`).textContent} · Simuladores TI`;
    window.scrollTo(0, 0); return;
  }
  document.title = TITULO;
  show('home'); window.scrollTo(0, 0);
}

/* ---------- malla curricular ---------- */
let filtro = 'todas';
const plegados = new Set((() => { const v = readJ(area(), 'pr-sim-plegados', []); return Array.isArray(v) ? v.filter(Number.isInteger) : []; })());
function renderChips() {
  const opts = [['todas', 'Todas']];
  if (INDEX.some(reciente)) opts.push(['nuevas', 'Con preguntas nuevas']);
  opts.push(['avance', 'Con intentos'], ['pendientes', 'Sin empezar']);
  $('#chips').replaceChildren(...opts.map(([k, t]) => el('button', { class: 'chip', type: 'button', role: 'tab', 'aria-selected': String(filtro === k), text: t, onclick: () => { filtro = k; renderChips(); renderGrid(); } })));
}
function renderGrid() {
  const q = nrm($('#q').value.trim());
  const prog = store.get().res || {};
  const pasa = s => (filtro === 'todas' || (filtro === 'nuevas' && reciente(s)) || (filtro === 'avance' && prog[s.id]) || (filtro === 'pendientes' && !prog[s.id])) && (!q || nrm(s.nombre).includes(q));
  const grid = $('#grid'); grid.replaceChildren();
  const grupos = [...new Set(INDEX.map(s => s.grupo))].sort((a, b) => a - b);
  let primero = null;
  for (const g of grupos) {
    const mats = INDEX.filter(s => s.grupo === g);
    const cerrado = APP && plegados.has(g) && !q;
    const body = el('div', { class: 'sem-body', id: `semb-${g}` });
    const head = [el('span', { class: 'sem-n', text: NUM[g] ?? String(g) }), el('div', {}, [el('b', { text: GRUPOS[g] || 'Otros' }), el('small', { text: `${mats.length} materia${mats.length === 1 ? '' : 's'}` })])];
    const col = el('section', { class: `sem g-${g}` + (cerrado ? ' closed' : ''), 'aria-label': GRUPOS[g] || 'Otros' }, [
      APP ? el('button', { class: 'sem-h', type: 'button', 'aria-expanded': String(!cerrado), 'aria-controls': `semb-${g}`, onclick: e => {
        const sec = e.currentTarget.parentElement; const c = sec.classList.toggle('closed');
        e.currentTarget.setAttribute('aria-expanded', String(!c));
        c ? plegados.add(g) : plegados.delete(g); writeJ(area(), 'pr-sim-plegados', [...plegados]);
      } }, [...head, icon('i-down', 'ic chev')]) : el('div', { class: 'sem-h' }, head),
      body
    ]);
    for (const s of mats) {
      const r = prog[s.id]; const ok = pasa(s);
      const card = el('a', { class: 'card' + (ok ? '' : ' off'), href: `#m-${s.id}`, title: `${s.nombre}: ${s.n} preguntas` + (r ? `, mejor nota ${nota(r.best)}` : '') }, [
        sIcon(s.id), el('b', { text: s.nombre }),
        el('span', { class: 'n' }, [el('span', { text: `${fmt(s.n)} preg.` }), r ? el('span', { class: 'ring', style: `--p:${Math.min(100, r.best * 10)}`, title: `Mejor nota ${nota(r.best)}/10` }) : null]),
        reciente(s) ? el('span', { class: 'dot-new', title: `+${s.nv || s.x} preguntas nuevas` }) : null
      ]);
      if (ok && !primero) primero = card;
      body.append(card);
    }
    grid.append(col);
  }
  if (q && primero) primero.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

/* ---------- materia ---------- */
let CUR = null;
async function openSubject(id) {
  const meta = INDEX.find(s => s.id === id);
  if (!meta || !ID_RE.test(id)) { location.hash = 'inicio'; return; }
  document.title = `${meta.nombre} · Simuladores TI`;
  contarUnaVez(('m-' + id).slice(0, 64));
  show('subject'); window.scrollTo(0, 0);
  $('#subIc').replaceChildren(icon(iconoDe(id), ''));
  $('#subId').className = `subj-id g-${meta.grupo}`;
  $('#subSem').textContent = GRUPOS[meta.grupo] || '';
  $('#subName').textContent = meta.nombre;
  $('#subMeta').textContent = 'Cargando banco de preguntas…';
  $('#cfg').hidden = true; $('#modeNuevas').hidden = true;
  for (const b of document.querySelectorAll('.mode')) b.setAttribute('aria-pressed', 'false');
  $('#stage').replaceChildren(el('p', { class: 'note', text: 'Elige un modo para empezar.' }));
  try {
    const qs = await loadSubject(id);
    CUR = { meta, qs };
    const r = store.get().res?.[id];
    const nuevas = qs.filter(q => q.nueva).length;
    $('#subMeta').textContent = `${fmt(qs.length)} preguntas` + (nuevas ? ` · ${fmt(nuevas)} nuevas` : '') + (r ? ` · Mejor nota ${nota(r.best)} · ${r.intentos} intento${r.intentos === 1 ? '' : 's'}` : '');
    $('#modeNuevas').hidden = !nuevas;
    $('#modeNuevasN').textContent = `${fmt(nuevas)} agregadas recientemente`;
    const sel = $('#cfgN'); sel.replaceChildren();
    for (const n of [10, 20, 30, 50, 100].filter(n => n < qs.length).concat(qs.length)) sel.append(el('option', { value: n, text: n === qs.length ? `Todas (${n})` : n }));
    sel.value = String(Math.min(20, qs.length));
  } catch (e) { $('#subMeta').textContent = e.message; }
}
document.querySelectorAll('.mode').forEach(b => b.addEventListener('click', () => {
  if (!CUR) return;
  for (const x of document.querySelectorAll('.mode')) x.setAttribute('aria-pressed', String(x === b));
  const m = b.dataset.mode;
  $('#cfg').hidden = m !== 'simulacro';
  if (m === 'practica') startExam('practica', shuffle(CUR.qs));
  else if (m === 'nuevas') startExam('nuevas', shuffle(CUR.qs.filter(q => q.nueva)));
  else if (m === 'repaso') renderRepaso();
  else $('#stage').replaceChildren(el('p', { class: 'note', text: 'Elige cuántas preguntas y el tiempo, luego inicia.' }));
}));
$('#cfg').addEventListener('submit', e => {
  e.preventDefault();
  if (!CUR) return;
  const n = Math.max(1, Math.min(CUR.qs.length, parseInt($('#cfgN').value, 10) || 20));
  const t = Math.max(1, Math.min(180, parseInt($('#cfgT').value, 10) || 20));
  startExam('simulacro', shuffle(CUR.qs).slice(0, n), t * 60);
});

/* ---------- motor del simulador ---------- */
const TIPO = { u: 'Opción única', m: 'Opción múltiple', r: 'Relacionar' };
function isCorrect(q, st) {
  if (q.t === 'r') return q.izq.every((_, i) => st.sel?.[i] === q.par[i]);
  const s = [...(st.sel || [])].sort(), c = [...q.c].sort();
  return s.length === c.length && s.every((v, i) => v === c[i]);
}
function answered(q, st) { return q.t === 'r' ? q.izq.some((_, i) => st.sel?.[i] != null) : (st.sel || []).length > 0; }

function startExam(mode, qs, secs) {
  if (!qs.length) return;
  stopTimer();
  contar('ex-ini-' + mode.slice(0, 20));
  medir('iniciar_examen', { materia: CUR?.meta?.id || '', modo: mode, preguntas: qs.length });
  EX = { mode, qs, i: 0, st: qs.map(() => ({})), checked: qs.map(() => false), flag: qs.map(() => false), ok: 0, t0: Date.now(), end: secs ? Date.now() + secs * 1000 : 0 };
  const sim = mode === 'simulacro';
  $('#exName').textContent = CUR.meta.nombre;
  $('#exMode').textContent = sim ? `Simulacro · ${qs.length} preguntas` : mode === 'nuevas' ? 'Práctica · preguntas nuevas' : 'Práctica';
  $('#timer').hidden = !sim;
  if (sim) {
    const tick = () => {
      if (!EX) return;
      const left = Math.max(0, Math.round((EX.end - Date.now()) / 1000));
      $('#timerT').textContent = clock(left); $('#timer').classList.toggle('low', left <= 60);
      if (!left) { stopTimer(); terminar(true); }
    };
    tick(); timerId = setInterval(tick, 1000);
  }
  show('exam'); window.scrollTo(0, 0);
  pintarPregunta();
}
function renderQuestion(q, st, locked) {
  const box = el('div');
  box.append(el('div', { class: 'q-head' }, [
    el('span', { class: 'q-num', text: `Pregunta ${EX.i + 1} de ${EX.qs.length}` }),
    el('span', { class: 'q-tags' }, [q.nueva ? el('span', { class: 'tag-new', text: 'Nueva' }) : null, el('span', { class: 'q-type', text: TIPO[q.t] }), botonReportar(q)])
  ]));
  box.append(el('p', { class: 'qtxt', id: 'qtxt', text: q.p }));
  if (q.t === 'm') box.append(el('p', { class: 'qhint', text: 'Selecciona todas las correctas.' }));
  if (q.img) box.append(el('img', { class: 'qimg', src: q.img, alt: 'Figura de la pregunta', decoding: 'async' }));
  if (q.t === 'r') {
    st.perm ||= shuffle(q.der.map((_, i) => i)); st.sel ||= {};
    const wrap = el('div', { class: 'rel' });
    q.izq.forEach((txt, i) => {
      const s = el('select', { 'aria-label': `Opción para: ${txt.slice(0, 60)}` });
      s.append(el('option', { value: '', text: 'Elegir…' }));
      for (const j of st.perm) s.append(el('option', { value: j, text: q.der[j] }));
      if (st.sel[i] != null) s.value = String(st.sel[i]);
      s.disabled = locked;
      s.addEventListener('change', () => { st.sel[i] = s.value === '' ? null : Number(s.value); pintarNav(); });
      const row = el('div', { class: 'rel-row' }, [el('span', { text: txt }), s]);
      if (locked) row.classList.add(st.sel[i] === q.par[i] ? 'ok' : 'bad');
      wrap.append(row);
    });
    box.append(wrap);
    return box;
  }
  st.perm ||= shuffle(q.o.map((_, i) => i)); st.sel ||= [];
  const fs = el('fieldset', { class: 'opts', 'aria-labelledby': 'qtxt' });
  const name = 'q' + Math.random().toString(36).slice(2);
  for (const j of st.perm) {
    const inp = el('input', { type: q.t === 'm' ? 'checkbox' : 'radio', name, value: j });
    inp.checked = st.sel.includes(j); inp.disabled = locked;
    inp.addEventListener('change', () => {
      if (q.t === 'm') st.sel = inp.checked ? [...new Set([...st.sel, j])] : st.sel.filter(x => x !== j);
      else st.sel = [j];
      pintarNav();
    });
    const lab = el('label', { class: 'opt' }, [inp, el('span', { text: q.o[j] })]);
    if (locked) { if (q.c.includes(j)) lab.classList.add('ok'); else if (st.sel.includes(j)) lab.classList.add('bad'); }
    fs.append(lab);
  }
  box.append(fs);
  return box;
}
function pintarPregunta(focus) {
  const S = EX; if (!S) return;
  const q = S.qs[S.i], st = S.st[S.i];
  const sim = S.mode === 'simulacro';
  const locked = !sim && S.checked[S.i];
  const card = $('#exCard');
  const body = renderQuestion(q, st, locked);
  const fb = el('p', { class: 'fb', id: 'fb', role: 'status' });
  let expl = null;
  if (locked) {
    const ok = isCorrect(q, st);
    fb.className = 'fb ' + (ok ? 'ok' : 'bad');
    fb.replaceChildren(icon(ok ? 'i-check' : 'i-x'), ok ? 'Correcto' : 'Incorrecto — la respuesta correcta está en verde');
    if (q.e) expl = el('p', { class: 'expl' }, [el('b', { text: 'Explicación: ' }), q.e]);
  }
  card.replaceChildren(body, fb, expl || '');
  const last = S.i === S.qs.length - 1;
  $('#exPrev').disabled = S.i === 0;
  $('#exFlag').setAttribute('aria-pressed', String(S.flag[S.i]));
  $('#exFlag').querySelector('span').textContent = S.flag[S.i] ? 'Marcada' : 'Marcar';
  $('#exCheck').hidden = sim;
  $('#exCheck').disabled = locked;
  $('#exMain').querySelector('span').textContent = last ? (sim ? 'Finalizar' : 'Ver resultado') : 'Siguiente';
  $('#exMain').classList.toggle('primary', sim || locked || last);
  $('#exMain').classList.toggle('ghost', !(sim || locked || last));
  $('#exCheck').classList.toggle('primary', !sim && !locked);
  $('#exCheck').classList.toggle('check', sim || locked);
  $('#exCount').textContent = `${S.i + 1} / ${S.qs.length}`;
  const hechas = sim ? S.qs.filter((qq, k) => answered(qq, S.st[k])).length : S.checked.filter(Boolean).length;
  $('#exProg').style.width = `${(hechas / S.qs.length * 100).toFixed(1)}%`;
  pintarNav();
  if (focus) card.querySelector('input:not(:disabled),select:not(:disabled)')?.focus({ preventScroll: true });
}
function pintarNav() {
  const S = EX; if (!S) return;
  const sim = S.mode === 'simulacro';
  const grid = $('#navGrid'); grid.replaceChildren();
  S.qs.forEach((q, k) => {
    let c = 'nq';
    if (!sim && S.checked[k]) c += isCorrect(q, S.st[k]) ? ' ok' : ' bad';
    else if (answered(q, S.st[k])) c += ' ans';
    if (S.flag[k]) c += ' flg';
    if (k === S.i) c += ' cur';
    grid.append(el('button', { class: c, type: 'button', text: String(k + 1), 'aria-label': `Pregunta ${k + 1}` + (S.flag[k] ? ', marcada' : ''), 'aria-current': k === S.i ? 'step' : null, onclick: () => ir(k) }));
  });
  const cur = grid.querySelector('.cur');
  if (cur) { const top = cur.offsetTop - grid.offsetTop, bot = top + cur.offsetHeight; if (top < grid.scrollTop) grid.scrollTop = top - 4; else if (bot > grid.scrollTop + grid.clientHeight) grid.scrollTop = bot - grid.clientHeight + 4; }
}
function ir(k) { if (!EX) return; const n = Math.max(0, Math.min(EX.qs.length - 1, k)); if (n === EX.i) return; EX.i = n; $('#exNav').classList.remove('open'); $('.ex-body').scrollTop = 0; pintarPregunta(true); }
function comprobar() {
  const S = EX; if (!S || S.mode === 'simulacro' || S.checked[S.i]) return false;
  const q = S.qs[S.i];
  if (!answered(q, S.st[S.i])) { const fb = $('#fb'); fb.className = 'fb bad'; fb.textContent = 'Elige una respuesta primero.'; return true; }
  S.checked[S.i] = true; if (isCorrect(q, S.st[S.i])) S.ok++;
  pintarPregunta(); $('#exMain').focus({ preventScroll: true }); return true;
}
function siguiente() {
  const S = EX; if (!S) return;
  if (S.i === S.qs.length - 1) { if (S.mode === 'simulacro') finalizarSim(); else terminar(false); }
  else ir(S.i + 1);
}
function accionPrincipal() { if (!comprobar()) siguiente(); }
async function finalizarSim() {
  const S = EX; if (!S) return;
  const faltan = S.qs.filter((q, k) => !answered(q, S.st[k])).length, marc = S.flag.filter(Boolean).length;
  const msg = (faltan ? `Tienes ${faltan} sin responder. ` : 'Respondiste todas. ') + (marc ? `${marc} marcada(s) para revisar. ` : '') + 'Al finalizar se calificará el simulacro.';
  if (await preguntar('¿Finalizar el simulacro?', msg, 'Finalizar y calificar')) terminar(false);
}
$('#exMain').addEventListener('click', siguiente);
$('#exCheck').addEventListener('click', comprobar);
$('#exPrev').addEventListener('click', () => EX && ir(EX.i - 1));
$('#exFlag').addEventListener('click', () => { if (!EX) return; EX.flag[EX.i] = !EX.flag[EX.i]; pintarPregunta(); });
$('#exFinish').addEventListener('click', () => { if (!EX) return; if (EX.mode === 'simulacro') finalizarSim(); else terminar(false); });
$('#exNavBtn').addEventListener('click', () => $('#exNav').classList.add('open'));
$('#exNavClose').addEventListener('click', () => $('#exNav').classList.remove('open'));
$('#exClose').addEventListener('click', async () => {
  if (!EX) return;
  if (await preguntar('¿Salir del simulador?', 'Perderás este intento y no se guardará la nota.', 'Salir')) { stopTimer(); EX = null; show('subject'); }
});
document.addEventListener('keydown', e => {
  if (!EX || views.exam.hidden || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
  const tag = e.target.tagName;
  if (tag === 'SELECT' || (tag === 'INPUT' && !['radio', 'checkbox'].includes(e.target.type)) || tag === 'TEXTAREA') return;
  const k = e.key;
  if (k === 'Enter' && tag === 'BUTTON') return;
  if (k === 'ArrowRight') { e.preventDefault(); ir(EX.i + 1); }
  else if (k === 'ArrowLeft') { e.preventDefault(); ir(EX.i - 1); }
  else if (k === 'Enter') { e.preventDefault(); accionPrincipal(); }
  else if (k.toLowerCase() === 'm' && k.length === 1) { e.preventDefault(); $('#exFlag').click(); }
  else if (/^[a-h1-8]$/i.test(k)) {
    const idx = /\d/.test(k) ? Number(k) - 1 : k.toLowerCase().charCodeAt(0) - 97;
    const inp = document.querySelectorAll('#exCard .opt input')[idx];
    if (inp && !inp.disabled) { e.preventDefault(); inp.click(); inp.focus({ preventScroll: true }); }
  }
});

function terminar(porTiempo) {
  const S = EX; if (!S) return;
  stopTimer();
  const sim = S.mode === 'simulacro';
  const evaluadas = sim ? S.qs.map((_, k) => k) : S.qs.map((_, k) => k).filter(k => S.checked[k]);
  const total = sim ? S.qs.length : Math.max(1, evaluadas.length);
  const ok = evaluadas.filter(k => isCorrect(S.qs[k], S.st[k])).length;
  const sinResp = sim ? S.qs.filter((q, k) => !answered(q, S.st[k])).length : 0;
  const n10 = Math.round(ok / total * 100) / 10;
  const id = CUR.meta.id;
  contar('ex-fin');
  medir('terminar_examen', { materia: id, modo: S.mode, nota: n10 });
  const data = store.get(); data.res ||= {};
  const prev = data.res[id] || { best: 0, intentos: 0 };
  data.res[id] = { best: Math.max(prev.best, n10), last: n10, intentos: prev.intentos + 1, fecha: new Date().toLocaleDateString('es-EC') };
  if (sim) data.hechos = (data.hechos || 0) + 1;
  store.set(data);
  const seg = Math.round((Date.now() - S.t0) / 1000);
  EX = null;
  show('subject');
  const pct = n10 * 10;
  const res = el('div', { class: 'result' }, [
    el('div', { class: 'score-ring', style: `--p:${pct};--c:${pct >= 70 ? 'var(--ok)' : pct >= 50 ? 'var(--warn)' : 'var(--bad)'}` }, el('div', {}, [el('span', {}, [el('b', { text: nota(n10) }), el('small', { text: 'sobre 10' })])])),
    el('div', {}, [
      el('p', { class: 'kicker', text: porTiempo ? 'Se acabó el tiempo' : sim ? 'Simulacro calificado' : 'Práctica terminada' }),
      el('h2', { text: pct >= 70 ? 'Buen resultado' : pct >= 50 ? 'Vas bien, sigue practicando' : 'Repasa y vuelve a intentarlo' }),
      el('div', { class: 'r-stats' }, [
        el('div', { class: 'ok' }, [el('b', { text: String(ok) }), el('span', { text: 'correctas' })]),
        el('div', { class: 'bad' }, [el('b', { text: String(total - ok - sinResp) }), el('span', { text: 'incorrectas' })]),
        sim ? el('div', {}, [el('b', { text: String(sinResp) }), el('span', { text: 'sin responder' })]) : null,
        el('div', {}, [el('b', { text: clock(seg) }), el('span', { text: 'tiempo' })])
      ]),
      el('div', { class: 'actions' }, [
        el('button', { class: 'btn primary', type: 'button', onclick: () => document.querySelector(`.mode[data-mode="${S.mode}"]`).click() }, [icon('i-refresh'), 'Intentar de nuevo']),
        el('a', { class: 'btn ghost', href: '#inicio' }, [icon('i-grid'), 'Malla'])
      ])
    ])
  ]);
  const items = evaluadas.map(k => ({ q: S.qs[k], st: S.st[k], n: k + 1, flag: S.flag[k], ok: isCorrect(S.qs[k], S.st[k]) }));
  const list = el('div', { class: 'review' });
  let f = 'todas';
  const tabs = el('div', { class: 'tabs', role: 'tablist', 'aria-label': 'Filtrar revisión' });
  const pintar = () => {
    tabs.replaceChildren(...[['todas', `Todas (${items.length})`], ['mal', `Incorrectas (${items.filter(x => !x.ok).length})`], ['marcadas', `Marcadas (${items.filter(x => x.flag).length})`]]
      .map(([k, t]) => el('button', { class: 'chip', type: 'button', role: 'tab', 'aria-selected': String(f === k), text: t, onclick: () => { f = k; pintar(); } })));
    const sel = items.filter(x => f === 'todas' || (f === 'mal' && !x.ok) || (f === 'marcadas' && x.flag));
    list.replaceChildren(...(sel.length ? sel.map(x => reviewItem(x.q, x.n, x.st)) : [el('p', { class: 'empty', text: 'Nada en este filtro.' })]));
  };
  pintar();
  $('#cfg').hidden = true;
  $('#stage').replaceChildren(res, items.length ? tabs : '', items.length ? list : '');
  window.scrollTo(0, Math.max(0, $('#stage').getBoundingClientRect().top + window.scrollY - 80));
}
function reviewItem(q, n, st) {
  const box = el('div', { class: 'rv' });
  const ok = st ? isCorrect(q, st) : null;
  box.append(el('div', { class: 'rv-h' }, [el('span', { class: 'n' + (ok == null ? '' : ok ? ' ok' : ' bad'), text: `#${n}` + (ok == null ? '' : ok ? ' · correcta' : ' · incorrecta') + (q.nueva ? ' · nueva' : '') }), botonReportar(q)]), el('p', { text: q.p }));
  if (q.img) box.append(el('img', { class: 'qimg', src: q.img, alt: 'Figura de la pregunta', loading: 'lazy' }));
  const ul = el('ul');
  if (q.t === 'r') q.izq.forEach((t, i) => ul.append(el('li', { class: 'c' }, [icon('i-check'), el('span', { text: `${t} → ${q.der[q.par[i]]}` })])));
  else q.o.forEach((t, j) => { const c = q.c.includes(j); if (c || st?.sel?.includes(j)) ul.append(el('li', { class: c ? 'c' : 'x' }, [icon(c ? 'i-check' : 'i-x'), el('span', { text: t })])); });
  box.append(ul);
  if (q.e) box.append(el('p', { class: 'expl' }, [el('b', { text: 'Explicación: ' }), q.e]));
  return box;
}
function renderRepaso() {
  const qs = CUR.qs; let shown = 30; let list = qs;
  const inp = el('input', { class: 'filter', type: 'search', placeholder: 'Buscar en las preguntas', maxlength: '80', 'aria-label': 'Buscar en las preguntas' });
  const out = el('div', { class: 'review' });
  const more = el('button', { class: 'btn ghost', type: 'button', text: 'Mostrar más' });
  const paint = () => {
    out.replaceChildren(...list.slice(0, shown).map(q => reviewItem(q, qs.indexOf(q) + 1)));
    if (!list.length) out.append(el('p', { class: 'empty', text: 'Sin coincidencias.' }));
    more.hidden = shown >= list.length;
  };
  inp.addEventListener('input', () => { const k = nrm(inp.value.trim()); list = k ? qs.filter(q => nrm(q.p + ' ' + (q.o || q.izq || []).join(' ')).includes(k)) : qs; shown = 30; paint(); });
  more.addEventListener('click', () => { shown += 30; paint(); });
  const btnPrint = el('button', { class: 'print-btn', type: 'button', title: 'Imprimir preguntas y respuestas (o guardar PDF)', 'aria-label': 'Imprimir preguntas y respuestas', onclick: () => imprimir(list, !!inp.value.trim()) }, icon('i-print'));
  const bar = el('div', { class: 'rep-bar' }, [inp, btnPrint]);
  $('#stage').replaceChildren(bar, el('p', { class: 'note', text: `${fmt(qs.length)} preguntas con su respuesta correcta.` }), out, el('div', { class: 'actions' }, more));
  paint();
}

/* ---------- impresión del repaso (formato profesional) ---------- */
const LET = i => String.fromCharCode(65 + i);
const LOGO_PRINT = 'data:image/png;base64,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'; // logo incrustado: siempre el actual, también sin conexión
function imprimir(lista, filtrado) {
  const m = CUR.meta, hoy = new Date().toLocaleDateString('es-EC', { day: 'numeric', month: 'long', year: 'numeric' });
  const doc = $('#printDoc');
  const head = el('header', { class: 'pd-head' }, [
    el('img', { class: 'pd-logo', src: LOGO_PRINT, alt: 'Simuladores TI', width: '72', height: '72' }),
    el('b', { class: 'pd-name', text: 'Simuladores TI' }),
    el('small', { class: 'pd-sub', text: `Banco de preguntas con respuestas · ${GRUPOS[m.grupo] || ''} · ${hoy}` })
  ]);
  const titulo = el('div', { class: 'pd-title' }, [
    el('h1', { text: m.nombre }),
    el('p', { text: `${fmt(lista.length)} preguntas${filtrado ? ' (resultado de búsqueda)' : ''} · Las respuestas correctas van marcadas con ✓` })
  ]);
  const ol = el('ol', { class: 'pd-list' });
  lista.forEach((q, k) => {
    const li = el('li', { class: 'pd-q' });
    li.append(el('div', { class: 'pd-qh' }, [el('span', { class: 'pd-n', text: String(k + 1) }), el('p', { class: 'pd-qt', text: q.p })]));
    if (q.img) li.append(el('img', { class: 'pd-img', src: q.img, alt: '' }));
    if (q.t === 'r') {
      const t = el('table', { class: 'pd-rel' }, el('tbody', {}, q.izq.map((x, i) => el('tr', {}, [el('td', { text: x }), el('td', { class: 'pd-arrow', text: '→' }), el('td', { class: 'pd-ok', text: q.der[q.par[i]] })]))));
      li.append(t);
      li.append(el('p', { class: 'pd-ans' }, [el('b', { text: 'Respuesta: ' }), 'relación indicada en la tabla.']));
    } else {
      const ul = el('ul', { class: 'pd-opts' }, q.o.map((o, j) => el('li', { class: q.c.includes(j) ? 'pd-ok' : '' }, [el('span', { class: 'pd-l', text: q.c.includes(j) ? '✓' : LET(j) }), el('span', { text: o })])));
      li.append(ul);
      li.append(el('p', { class: 'pd-ans' }, [el('b', { text: q.c.length > 1 ? 'Respuestas: ' : 'Respuesta: ' }), q.c.map(LET).join(', ')]));
    }
    if (q.e) li.append(el('p', { class: 'pd-exp' }, [el('b', { text: 'Explicación: ' }), q.e]));
    ol.append(li);
  });
  const pie = el('footer', { class: 'pd-foot', text: 'Simuladores TI · Software libre y gratuito (CC BY-NC-SA 4.0) · Prohibida su comercialización, venta, suscripción o uso por academias · Uso gratuito para la comunidad estudiantil, accesible para todos · No es material oficial de la UNEMI' });
  const wm = el('div', { class: 'pd-wm', 'aria-hidden': 'true' }, [
    el('div', { class: 'pd-wm-main' }, [el('b', { text: 'SIMULADORES TI' }), el('span', { text: 'Uso gratuito para la comunidad estudiantil · Accesible para todos' })]),
    ...Array.from({ length: 6 }, () => el('p', { class: 'pd-wm-line', text: 'Simuladores TI · Prohibida su comercialización: no se permite su venta, licencias pagadas, suscripciones ni uso por academias · Uso gratuito para la comunidad estudiantil' }))
  ]);
  doc.replaceChildren(wm, head, titulo, ol, pie);
  const prev = document.title;
  document.title = `Banco de preguntas - ${m.nombre}`;
  const fin = () => { document.title = prev; };
  const logo = doc.querySelector('.pd-logo');
  const lanzar = () => {
    try {
      if (window.AndroidPrint && typeof window.AndroidPrint.imprimir === 'function') { window.AndroidPrint.imprimir(document.title); setTimeout(fin, 1500); }
      else { window.addEventListener('afterprint', fin, { once: true }); window.print(); }
    } catch { fin(); }
  };
  (logo && logo.decode ? logo.decode().catch(() => {}) : Promise.resolve()).then(() => setTimeout(lanzar, 60));
}

/* ---------- reportar preguntas y sugerencias (se guardan en el formulario Jotform del autor) ---------- */
const JF = { url: 'https://submit.jotform.com/submit/263381317158055', id: '263381317158055',
  campos: { tipo: 'q2_q2_textbox0', motivo: 'q3_q3_textbox1', materia: 'q4_q4_textbox2', qid: 'q5_q5_textbox3', pregunta: 'q6_q6_textarea4', opciones: 'q7_q7_textarea5', comentario: 'q8_q8_textarea6', contacto: 'q9_q9_textbox7', version: 'q10_q10_textbox8', plataforma: 'q11_q11_textbox9' } };
const MOT_REP = ['La respuesta marcada es incorrecta', 'Tiene más de una respuesta correcta', 'Error de redacción u ortografía', 'Opciones incompletas o repetidas', 'La imagen no se ve o no corresponde', 'Otro'];
const MOT_SUG = ['Agregar preguntas o una materia', 'Idea o nueva función', 'Diseño o facilidad de uso', 'Algo no funciona', 'Otro'];
const plataforma = () => APP ? `App Android (${APP_CODE || 'sin versión'})` : matchMedia('(display-mode: standalone)').matches ? 'App de escritorio' : 'Web';
function toast(txt) { const t = $('#toast'); t.textContent = txt; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, 3200); }
// quita caracteres de control y neutraliza fórmulas (=, +, -, @) para que nada se ejecute al exportar a Excel
function limpioJF(v) {
  let t = String(v ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g, '').slice(0, 3000);
  if (/^[=+\-@\t\r]/.test(t)) t = "'" + t;
  return t;
}
async function enviarJF(datos) {
  const fd = new FormData();
  fd.append('formID', JF.id); fd.append('simple_spc', `${JF.id}-${JF.id}`);
  for (const [k, v] of Object.entries(datos)) if (JF.campos[k]) fd.append(JF.campos[k], limpioJF(v));
  await fetch(JF.url, { method: 'POST', mode: 'no-cors', body: fd });   // respuesta opaca: si no hay error de red, se envió
}
/* ---------- monitoreo de errores (sin datos personales; máx. 1 por sesión y 3 por día) ---------- */
function registrarError(msg, origen) {
  try {
    if (sessionStorage.getItem('pr-sim-err')) return; sessionStorage.setItem('pr-sim-err', '1');
    const hoy = new Date().toDateString(); const c = readJ(localStorage, 'pr-sim-errd', {});
    if (c.d !== hoy) { c.d = hoy; c.n = 0; } if (c.n >= 3) return; c.n++; writeJ(localStorage, 'pr-sim-errd', c);
    const ruta = location.hash.replace(/[^#\w-]/g, '').slice(0, 60);
    enviarJF({ tipo: 'Error técnico', motivo: str(String(msg || 'desconocido'), 300), opciones: str(String(origen || ''), 300),
      qid: ruta, version: WEB_VERSION, plataforma: plataforma() }).catch(() => {});
  } catch {}
}
window.addEventListener('error', e => { if (e && e.message) registrarError(e.message, `${(e.filename || '').split('/').pop()}:${e.lineno || 0}`); });
window.addEventListener('unhandledrejection', e => registrarError(e && e.reason && (e.reason.message || e.reason), 'promesa'));
const COLA = 'pr-sim-cola';
async function vaciarCola() {
  let cola = readJ(localStorage, COLA, []); if (!Array.isArray(cola) || !cola.length || !navigator.onLine) return;
  const quedan = [];
  for (const d of cola) { try { await enviarJF(d); } catch { quedan.push(d); } }
  writeJ(localStorage, COLA, quedan.slice(-30));
}
window.addEventListener('online', vaciarCola);
let REP = null;
function abrirReporte(q, ctx) {
  const sug = !q;
  REP = { q, ctx, sug };
  $('#repT').textContent = sug ? 'Enviar sugerencia' : 'Reportar pregunta';
  $('#repQ').textContent = sug ? 'Cuéntanos qué mejorarías o qué te gustaría tener en los simuladores.' : `${ctx.materia} · Pregunta ${ctx.n}: ${q.p.slice(0, 220)}${q.p.length > 220 ? '…' : ''}`;
  $('#repMotL').textContent = sug ? 'Tipo de sugerencia' : '¿Qué está mal?';
  $('#repComL').textContent = sug ? 'Tu sugerencia' : 'Detalle (opcional): ¿cuál debería ser la respuesta correcta?';
  $('#repConW').hidden = false;
  const box = $('#repMot'); box.querySelectorAll('label').forEach(l => l.remove());
  (sug ? MOT_SUG : MOT_REP).forEach((m, k) => box.append(el('label', { class: 'rep-op' }, [el('input', { type: 'radio', name: 'repMot', value: m, ...(k === 0 ? { checked: '' } : {}) }), el('span', { text: m })])));
  $('#repCom').value = ''; $('#repCon').value = ''; $('#repMsg').textContent = ''; $('#repSend').disabled = false;
  if (!$('#repDlg').open) $('#repDlg').showModal();
}
function opcionesTexto(q) {
  if (q.t === 'r') return q.izq.map((x, i) => `${x} → ${q.der[q.par[i]]}`).join('\n');
  return q.o.map((o, j) => `${q.c.includes(j) ? '✓' : ' '} ${String.fromCharCode(65 + j)}) ${o}`).join('\n');
}
$('#repForm').addEventListener('submit', async e => {
  e.preventDefault();
  if (!REP) return;
  if ($('#repWeb') && $('#repWeb').value) return;   // campo trampa: solo lo llenan los bots
  const mot = (document.querySelector('input[name=repMot]:checked') || {}).value || '';
  const com = $('#repCom').value.trim();
  if (REP.sug && com.length < 5) { $('#repMsg').textContent = 'Escribe tu sugerencia (al menos 5 caracteres).'; return; }
  // límites anti-abuso: 1 reporte por pregunta en la sesión y 25 envíos por día en el dispositivo
  const hoyK = new Date().toDateString(); const cnt = readJ(localStorage, 'pr-sim-envios', {});
  if (cnt.d !== hoyK) { cnt.d = hoyK; cnt.n = 0; }
  if (cnt.n >= 25) { $('#repMsg').textContent = 'Llegaste al límite de envíos de hoy. ¡Gracias por ayudar!'; return; }
  const ult = Number(cnt.u) || 0, faltan = Math.ceil((ult + 20000 - Date.now()) / 1000);
  if (faltan > 0 && faltan <= 20) { $('#repMsg').textContent = `Espera ${faltan} s antes de enviar otro mensaje.`; return; }
  const clave = REP.sug ? '' : `pr-sim-rep-${REP.ctx.qid}`;
  try { if (clave && sessionStorage.getItem(clave)) { $('#repMsg').textContent = 'Ya reportaste esta pregunta. ¡Gracias!'; return; } } catch {}
  const datos = REP.sug
    ? { tipo: 'Sugerencia', motivo: mot, comentario: com, contacto: $('#repCon').value.trim(), version: WEB_VERSION, plataforma: plataforma(), materia: CUR?.meta?.nombre || '' }
    : { tipo: 'Reporte de pregunta', motivo: mot, materia: REP.ctx.materia, qid: REP.ctx.qid, pregunta: REP.q.p, opciones: opcionesTexto(REP.q), comentario: com, contacto: $('#repCon').value.trim(), version: WEB_VERSION, plataforma: plataforma() };
  $('#repSend').disabled = true; $('#repSend').textContent = 'Enviando…';
  try { await enviarJF(datos); toast(REP.sug ? '¡Gracias! Recibimos tu sugerencia.' : '¡Gracias! Revisaremos esta pregunta.'); }
  catch { const c = readJ(localStorage, COLA, []); (Array.isArray(c) ? c : []).push(datos); writeJ(localStorage, COLA, (Array.isArray(c) ? c : [datos]).slice(-30)); toast('Sin conexión: se enviará automáticamente cuando vuelva el internet.'); }
  cnt.n++; cnt.u = Date.now(); writeJ(localStorage, 'pr-sim-envios', cnt);
  try { if (clave) sessionStorage.setItem(clave, '1'); } catch {}
  $('#repSend').textContent = 'Enviar'; $('#repDlg').close();
});
for (const id of ['#repClose', '#repCancel']) $(id).addEventListener('click', () => $('#repDlg').close());
document.addEventListener('click', e => { if (e.target.closest('[data-sug-open]')) { e.preventDefault(); abrirReporte(null, null); } });
const ctxPregunta = q => { const k = CUR.qs.indexOf(q); return { materia: CUR.meta.nombre, n: k + 1, qid: `${CUR.meta.id}#${k + 1}${q.nueva ? '-nueva' : ''}` }; };
const botonReportar = q => el('button', { class: 'rep-btn', type: 'button', title: 'Reportar esta pregunta', 'aria-label': 'Reportar esta pregunta', onclick: ev => { ev.stopPropagation(); abrirReporte(q, ctxPregunta(q)); } }, icon('i-report'));

/* ---------- progreso ---------- */
function renderProgress() {
  const res = store.get().res || {};
  const box = $('#progList'); box.replaceChildren();
  const ids = Object.keys(res).filter(id => INDEX.some(s => s.id === id));
  if (!ids.length) { box.append(el('p', { class: 'empty', text: 'Aún no tienes resultados.' })); return; }
  const wrap = el('div', { class: 'prog' });
  for (const id of ids.sort((a, b) => res[b].best - res[a].best)) {
    const s = INDEX.find(x => x.id === id); const r = res[id]; const best = Number(r.best) || 0;
    wrap.append(el('a', { class: 'prow', href: `#m-${id}` }, [
      sIcon(id),
      el('span', {}, [el('b', { text: s.nombre }), el('br'), el('small', { text: `${r.intentos} intento(s) · última ${nota(Number(r.last || 0))} · ${str(r.fecha, 20)}` })]),
      el('span', { class: 'bar' }, el('i', { style: `width:${Math.min(100, best * 10)}%` })),
      el('span', { text: nota(best) })
    ]));
  }
  box.append(wrap);
}
$('#resetProg').addEventListener('click', async () => {
  const n = Object.keys(store.get() || {}).length;
  if (!n) { toast('No hay progreso guardado para borrar.'); return; }
  if (!await preguntar('¿Borrar todo tu progreso?', `Se eliminarán tus notas, intentos y preguntas falladas de ${n} materia${n === 1 ? '' : 's'}. Esta acción no se puede deshacer.`, 'Sí, borrar todo')) return;
  store.set({}); renderProgress(); renderGrid();
  toast('Tu progreso se borró correctamente.');
});

/* ---------- aviso y panel de cookies ---------- */
const ckDlg = $('#ckDlg');
function abrirCookies() {
  $('#ckFun').checked = CONSENT ? CONSENT.funcional : true;
  $('#ckTer').checked = CONSENT ? CONSENT.terceros : true;
  $('#ckAna').checked = CONSENT ? !!CONSENT.analitica : false;
  $('#ckAnaRow').hidden = !GA_ID; $('#ckAnaNo').hidden = !!GA_ID;
  if ($('#a11y').open) $('#a11y').close();
  if (!ckDlg.open) ckDlg.showModal();
}
document.addEventListener('click', e => { if (e.target.closest('[data-ck-open]')) { e.preventDefault(); abrirCookies(); } });
$('#ckYes').addEventListener('click', () => { guardarConsent(true, true, true); refrescarTodo(); });
/* si rechazar las cookies funcionales borrará el progreso guardado, se confirma antes */
async function confirmarSinGuardar() {
  const habia = CONSENT?.funcional && Object.keys(store.get() || {}).length;
  if (!habia) return true;
  return preguntar('¿Dejar de guardar tu progreso?', 'Sin las cookies funcionales tu progreso guardado se borrará de este dispositivo al cerrar el navegador.', 'Sí, continuar');
}
$('#ckNo').addEventListener('click', async () => { if (!await confirmarSinGuardar()) return; guardarConsent(false, false); refrescarTodo(); toast('Preferencias guardadas.'); });
$('#ckDlgNo').addEventListener('click', async () => { if (!await confirmarSinGuardar()) return; guardarConsent(false, false); ckDlg.close(); refrescarTodo(); toast('Preferencias guardadas.'); });
$('#ckSave').addEventListener('click', async () => { if (!$('#ckFun').checked && !await confirmarSinGuardar()) return; guardarConsent($('#ckFun').checked, $('#ckTer').checked, $('#ckAna').checked); ckDlg.close(); refrescarTodo(); toast('Preferencias guardadas.'); });
$('#ckClose').addEventListener('click', () => ckDlg.close());
function refrescarTodo() { if (INDEX.length) { renderGrid(); if (!views.progress.hidden) renderProgress(); } }
cargarFuentes(!!CONSENT?.terceros);
cargarAnalitica(!!CONSENT?.analitica);
$('#ckBar').hidden = !!CONSENT;
(() => {   /* el aviso de cookies no debe tapar el pie (contador y autor) */
  const bar = $('#ckBar'), foot = $('#foot'); if (!bar || !foot || !('ResizeObserver' in window)) return;
  const ajustar = () => { foot.style.paddingBottom = bar.hidden ? '' : `calc(${Math.ceil(bar.getBoundingClientRect().height) + 24}px + env(safe-area-inset-bottom))`; };
  new ResizeObserver(ajustar).observe(bar); new MutationObserver(ajustar).observe(bar, { attributes: true, attributeFilter: ['hidden'] }); ajustar();
})();

/* ---------- aviso de actualización ---------- */
const cmpVer = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; } return 0; };
function avisoApk(clave, titulo, texto, url) {
  try { if (sessionStorage.getItem('pr-sim-aviso-' + clave)) return; } catch {}
  const t = $('#upd');
  $('#updT').textContent = titulo; $('#updM').textContent = texto;
  $('#updBar').parentElement.hidden = true;
  $('#updGo').hidden = false; $('#updX').hidden = false;
  $('#updGo').onclick = () => { location.href = url; };
  $('#updX').onclick = () => { t.hidden = true; try { sessionStorage.setItem('pr-sim-aviso-' + clave, '1'); } catch {} };
  t.hidden = false;
}
async function autoActualizar(version, notas) {
  try { if (sessionStorage.getItem('pr-sim-upd-' + version)) return; sessionStorage.setItem('pr-sim-upd-' + version, '1'); } catch {}
  const t = $('#upd');
  $('#updT').textContent = 'Descargando nueva actualización';
  $('#updM').textContent = notas || `Versión ${version}`;
  $('#updGo').hidden = true; $('#updX').hidden = true; $('#updBar').parentElement.hidden = false;
  $('#updBar').style.width = '0%';
  t.hidden = false;
  requestAnimationFrame(() => { $('#updBar').style.transition = 'width 2s linear'; $('#updBar').style.width = '100%'; });
  const limpiar = (async () => {
    try { if (window.caches) for (const k of await caches.keys()) await caches.delete(k); } catch {}
    try { const r = await navigator.serviceWorker?.getRegistration(); await r?.update(); } catch {}
  })();
  await Promise.all([limpiar, new Promise(r => setTimeout(r, 2100))]);
  $('#updT').textContent = 'Actualización lista';
  setTimeout(() => location.reload(), 250);
}
/* ---------- encuesta de experiencia: aparece una sola vez tras 10 min de estudio ---------- */
const ENC_K = 'pr-sim-encuesta', ENC_MIN = 10;
const CARA_TXT = { 1: 'Muy mala', 2: 'Mala', 3: 'Regular', 4: 'Buena', 5: 'Excelente' };
let ENC_SEL = 0;
function encEstado() { return readJ(localStorage, ENC_K, null) || readJ(sessionStorage, ENC_K, { seg: 0 }); }
function encGuardar(v) { writeJ(area(), ENC_K, v); }
function estudiando() { return !document.hidden && (EX || location.hash.startsWith('#m-')); }
setInterval(() => {
  if (!estudiando()) return;
  const st = encEstado(); if (st.hecho) return;
  st.seg = (st.seg || 0) + 15; encGuardar(st);
  if (st.seg >= ENC_MIN * 60 && $('#enc').hidden && !document.querySelector('dialog[open]')) mostrarEncuesta();
}, 15000);
function mostrarEncuesta() {
  ENC_SEL = 0; $('#encMas').hidden = true; $('#encCom').value = '';
  document.querySelectorAll('.enc-cara').forEach(b => b.classList.remove('on'));
  $('#encT').textContent = '¿Cómo va tu experiencia con el simulador?';
  $('#enc').hidden = false;
}
function cerrarEncuesta(enviada) {
  const st = encEstado(); st.hecho = enviada ? 'calificó' : 'omitió'; encGuardar(st);
  $('#enc').hidden = true;
}
async function enviarEncuesta() {
  if (!ENC_SEL) return;
  const st = encEstado();
  const datos = { tipo: 'Calificación del simulador', motivo: `${ENC_SEL}/5 · ${CARA_TXT[ENC_SEL]}`, materia: CUR?.meta?.nombre || '',
    opciones: `Tiempo de estudio: ${Math.round((st.seg || 0) / 60)} min`, comentario: $('#encCom').value.trim(), version: WEB_VERSION, plataforma: plataforma() };
  cerrarEncuesta(true);
  try { await enviarJF(datos); } catch { const c = readJ(localStorage, COLA, []); c.push(datos); writeJ(localStorage, COLA, c.slice(-30)); }
  toast('¡Gracias por calificar el simulador!');
}
document.querySelectorAll('.enc-cara').forEach(b => b.addEventListener('click', () => {
  ENC_SEL = +b.dataset.v;
  document.querySelectorAll('.enc-cara').forEach(x => x.classList.toggle('on', x === b));
  $('#encMas').hidden = false; $('#encCom').focus({ preventScroll: true });
}));
$('#encEnviar').addEventListener('click', enviarEncuesta);
$('#encX').addEventListener('click', () => { if (ENC_SEL) enviarEncuesta(); else cerrarEncuesta(false); });

async function buscarActualizacion() {
  let v;
  try { const r = await fetch(`version.json?t=${Date.now()}`, { cache: 'no-store' }); if (!r.ok) return; v = await r.json(); } catch { return; }
  if (!v || typeof v !== 'object') return;
  if (APP && v.apk && Number(v.apk.code) > APP_CODE && APP_CODE > 0 && typeof v.apk.url === 'string' && /^[A-Za-z0-9_-]+(\/[A-Za-z0-9_.-]+)*\.apk$/.test(v.apk.url) && !v.apk.url.includes('..')) {
    const BASE_APK = 'https://pedroroca2022.github.io/simuladores/';
    const url = new URL(v.apk.url, BASE_APK).href;
    if (!url.startsWith(BASE_APK)) return;   // la descarga solo puede venir del propio sitio
    avisoApk('apk' + v.apk.code, `Nueva versión de la app (${str(v.apk.version, 12)})`, 'Descárgala e instálala encima: conservas tu progreso.', url);
    return;
  }
  if (typeof v.web === 'string' && cmpVer(v.web, WEB_VERSION) > 0 && !EX) autoActualizar(str(v.web, 20), str(v.notas, 140));
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) buscarActualizacion(); });
setInterval(buscarActualizacion, 30 * 60 * 1000);

/* ---------- app de escritorio / celular (PWA) ---------- */
let instalar = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); instalar = e; if (!APP) $('#installBtn').hidden = false; });
window.addEventListener('appinstalled', () => { instalar = null; $('#installBtn').hidden = true; });
$('#installBtn').addEventListener('click', async () => { if (!instalar) return; instalar.prompt(); try { await instalar.userChoice; } catch {} instalar = null; $('#installBtn').hidden = true; });
if (!APP && 'serviceWorker' in navigator && location.protocol === 'https:') { try { navigator.serviceWorker.register(urlScript('sw.js')).catch(() => {}); } catch {} }

/* ---------- arranque ---------- */
async function init() {
  try {
    const r = await fetch('data/index.json', { credentials: 'same-origin' });
    const raw = await r.json();
    INDEX = (Array.isArray(raw) ? raw : []).filter(s => s && ID_RE.test(s.id) && typeof s.nombre === 'string' && Number.isInteger(s.n))
      .map(s => ({ id: s.id, nombre: str(s.nombre, 120), grupo: Number.isInteger(s.grupo) ? s.grupo : -1, n: s.n,
        x: Number.isInteger(s.x) && s.x > 0 ? s.x : 0, nv: Number.isInteger(s.nv) ? s.nv : 0,
        act: typeof s.act === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s.act) ? s.act : '' }));
  } catch { $('#grid').replaceChildren(el('p', { class: 'empty', text: 'No se pudo cargar la malla. Recarga la página.' })); return; }
  $('#sMat').textContent = `${INDEX.length} materias`;
  $('#sPreg').textContent = `${INDEX.reduce((a, s) => a + s.n, 0)} preguntas`;
  renderChips(); renderGrid();
  $('#q').addEventListener('input', renderGrid);
  window.addEventListener('hashchange', route);
  route();
  setTimeout(buscarActualizacion, 1500);
  setTimeout(vaciarCola, 4000);
  setTimeout(contarVisita, 600);
}
/* ---------- contador anónimo de visitas (sin cookies ni datos personales) ----------
   Usa Abacus (abacus.jasoncameron.dev): solo suma +1 a contadores con nombre fijo.
   Nunca bloquea la app: si el servicio falla, se ignora en silencio. */
const CT_NS = 'simuladores-ti-unemi';
const CT_URL = 'https://abacus.jasoncameron.dev/hit/';
const CT_OK = () => !(navigator.globalPrivacyControl || navigator.doNotTrack === '1') && !/^(localhost|127\.)/.test(location.hostname) && !location.hostname.endsWith('claudeusercontent.com');
/* suma +1 (hit) o solo lee (get); devuelve el valor o null, nunca lanza error */
async function contar(clave, soloLeer = false, intentos = 3) {
  if (!/^[A-Za-z0-9_.-]{3,64}$/.test(clave) || /^(localhost|127\.)/.test(location.hostname) || location.hostname.endsWith('claudeusercontent.com')) return null;
  if (!CT_OK()) soloLeer = true;   // con "No rastrear" no se suma, solo se lee el total
  for (let i = 0; i < intentos; i++) {
    try {
      const c = new AbortController(); const t = setTimeout(() => c.abort(), 7000);
      const r = await fetch((soloLeer ? CT_URL.replace('/hit/', '/get/') : CT_URL) + CT_NS + '/' + clave, { mode: 'cors', credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer', signal: c.signal });
      clearTimeout(t);
      if (r.ok) {
        const v = Number((await r.json()).value);
        return Number.isFinite(v) && v >= 0 ? Math.min(Math.floor(v), 1e9) : null;
      }
      if (r.status === 404) return 0;
      let espera = 1200 * (i + 1);
      if (r.status === 429) { const m = /(\d+)\s*ms/.exec(await r.text().catch(() => '')); if (m) espera = Math.min(8000, Number(m[1]) + 250); }
      await new Promise(ok => setTimeout(ok, espera));
    } catch { await new Promise(ok => setTimeout(ok, 1500 * (i + 1))); }
  }
  return null;
}
function contarUnaVez(clave) {   // una vez por sesión (no por recarga); si ya contó, solo lee
  let ya = false;
  try { ya = !!sessionStorage.getItem('pr-sim-ct-' + clave); } catch {}
  return contar(clave, ya).then(v => { if (v != null && !ya) { try { sessionStorage.setItem('pr-sim-ct-' + clave, '1'); } catch {} } return v; });
}
const VIS_CACHE = 'pr-sim-vis';
function visitasGuardadas() {
  const ent = x => Number.isSafeInteger(x) && x >= 0 && x <= 1e9;
  try {
    const o = JSON.parse(sessionStorage.getItem(VIS_CACHE) || localStorage.getItem(VIS_CACHE) || 'null');
    if (!o || typeof o !== 'object' || !ent(o.t)) return null;
    return { t: o.t, h: ent(o.h) ? o.h : null, d: typeof o.d === 'string' && /^d-\d{4}-\d{2}-\d{2}$/.test(o.d) ? o.d : '' };
  } catch { return null; }
}
async function contarVisita() {
  const d = new Date(), dia = `d-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const g = visitasGuardadas();
  mostrarVisitas(g ? g.t : null, g && g.d === dia ? g.h : null, true);    // se ve de inmediato con el último dato conocido
  const total = await contarUnaVez('visitas');
  const hoy = await contarUnaVez(dia);
  setTimeout(() => contarUnaVez(APP ? 'p-android' : matchMedia('(display-mode: standalone)').matches ? 'p-escritorio' : (matchMedia('(pointer:coarse)').matches ? 'p-web-movil' : 'p-web-pc')), 700);
  if (total != null) {
    const o = JSON.stringify({ t: total, h: hoy, d: dia });
    try { sessionStorage.setItem(VIS_CACHE, o); } catch {}
    try { localStorage.setItem(VIS_CACHE, o); } catch {}
  }
  mostrarVisitas(total ?? (g ? g.t : null), hoy ?? (g && g.d === dia ? g.h : null));
  if (total == null && !contarVisita.reintento) { contarVisita.reintento = true; setTimeout(contarVisita, 30000); }   // reintenta una vez más tarde
}
/* contador de visitas visible en el pie de página, con animación; nunca se oculta */
const visActual = { t: 0, h: 0 };
function mostrarVisitas(total, hoy, previo = false) {
  const caja = $('#visitas'); if (!caja) return;
  caja.hidden = false; caja.classList.add('in');
  const n = $('#visitasN');
  const animar = (nodo, desde, fin) => {
    const ini = performance.now(), dur = matchMedia('(prefers-reduced-motion: reduce)').matches || desde === fin ? 0 : 1200;
    const paso = t => { const p = dur ? Math.min(1, (t - ini) / dur) : 1; nodo.textContent = Math.round(desde + (fin - desde) * (1 - Math.pow(1 - p, 3))).toLocaleString('es-EC'); if (p < 1) requestAnimationFrame(paso); };
    requestAnimationFrame(paso);
  };
  if (total == null) { if (!previo && n.textContent === '…') n.textContent = '—'; return; }
  animar(n, visActual.t, total); visActual.t = total;
  if (hoy != null) { $('#visitasHoyW').hidden = false; animar($('#visitasHoy'), visActual.h, hoy); visActual.h = hoy; }
}

/* ---------- aviso de exámenes (se oculta solo después del 12 de diciembre) ---------- */
(() => {
  const box = document.getElementById('avisoExamen'); if (!box) return;
  const FIN = new Date('2026-12-13T00:00:00-05:00');
  let cerrado = false; try { cerrado = sessionStorage.getItem('pr-sim-aviso-ex') === '1'; } catch {}
  box.hidden = cerrado || Date.now() >= FIN.getTime();
  document.getElementById('avisoExamenX').addEventListener('click', () => { box.hidden = true; try { sessionStorage.setItem('pr-sim-aviso-ex', '1'); } catch {} });
})();

init();
}

/* ---------- Calculadora de recuperación ---------- */
(() => {
  const $ = s => document.querySelector(s);
  const dlg = $('#calcDlg'); if (!dlg) return;
  const inp = $('#calcIn'), sl = $('#calcSl'), err = $('#calcErr'), arc = $('#calcArc'), num = $('#calcNum'),
    tag = $('#calcTag'), msg = $('#calcMsg'), op = $('#calcOp'), C = 314.16;
  const fmt = v => (Number.isInteger(v) ? String(v) : v.toFixed(2).replace(/\.?0+$/, '')).replace('.', ',');
  const pintar = (nivel, txt, lleno) => {
    dlg.dataset.nivel = nivel; tag.textContent = txt;
    arc.setAttribute('stroke-dashoffset', String(C * (1 - Math.min(1, Math.max(0, lleno)))));
  };
  function calcular(v) {
    const r = Math.round((140 - v) * 100) / 100;
    if (v >= 70) {
      num.textContent = '✓'; pintar('ok', 'Aprobado', 1);
      msg.textContent = 'Ya aprobaste: no necesitas ir a recuperación.'; op.textContent = `${fmt(v)} ≥ 70`; return;
    }
    if (r > 100) {
      num.textContent = fmt(r); pintar('no', 'No alcanza', 1);
      msg.textContent = `Necesitarías ${fmt(r)}, más de 100. Con esta nota la recuperación no alcanza.`;
      op.textContent = `(${fmt(v)} + 100) ÷ 2 = ${fmt(Math.round((v + 100) / 2 * 100) / 100)}`; return;
    }
    num.textContent = fmt(r);
    if (r >= 90) pintar('alto', 'Exigente', r / 100);
    else if (r >= 80) pintar('medio', 'Medio', r / 100);
    else pintar('bajo', 'Alcanzable', r / 100);
    msg.textContent = `Necesitas sacar ${fmt(r)} en la recuperación.`;
    op.textContent = `(${fmt(v)} + ${fmt(r)}) ÷ 2 = 70`;
  }
  function desdeCampo() {
    const raw = inp.value.trim().replace(',', '.'), v = Number(raw);
    if (raw === '') { err.textContent = 'Escribe tu nota actual.'; return; }
    if (Number.isNaN(v) || v < 0 || v > 100) { err.textContent = 'La nota debe estar entre 0 y 100.'; return; }
    err.textContent = ''; sl.value = String(Math.round(v)); calcular(v);
  }
  inp.addEventListener('input', desdeCampo);
  sl.addEventListener('input', () => { inp.value = sl.value; err.textContent = ''; calcular(Number(sl.value)); });
  const keys = $('#calcKeys');
  [40, 45, 50, 55, 60, 65].forEach(n => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'calc-k'; b.textContent = String(n);
    b.setAttribute('aria-label', `Nota actual ${n}`);
    b.addEventListener('click', () => { inp.value = String(n); desdeCampo(); });
    keys.appendChild(b);
  });
  document.querySelectorAll('[data-calc-open]').forEach(b => b.addEventListener('click', () => {
    desdeCampo(); dlg.showModal(); setTimeout(() => inp.focus(), 50);
  }));
  $('#calcClose').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  calcular(60);
})();

/* ---------- Navidad: gorrito, luces, nieve y trineo (1 dic – 6 ene) ---------- */
(() => {
  const d = new Date(), m = d.getMonth(), dia = d.getDate();
  if (!((m === 11) || (m === 0 && dia <= 6))) return;
  const raiz = document.documentElement; raiz.classList.add('navidad');
  const gorro = document.querySelector('.gorro'); if (gorro) gorro.removeAttribute('hidden');   // en SVG .hidden no existe
  if (raiz.hasAttribute('data-quieto')) return;   // la opción "Reducir animaciones" de la app lo apaga todo
  const sistemaQuieto = matchMedia('(prefers-reduced-motion: reduce)').matches;   // con animaciones del sistema apagadas: solo el trineo, sin nieve
  if (sistemaQuieto) raiz.classList.add('nav-suave');
  // nieve suave (pocos copos para no distraer ni gastar batería)
  const nieve = document.getElementById('navNieve');
  if (nieve && !sistemaQuieto) {
    const n = matchMedia('(max-width: 600px)').matches ? 14 : 26;
    for (let i = 0; i < n; i++) {
      const c = document.createElement('span'); c.className = 'copo'; c.textContent = '❄';
      c.style.left = `${Math.random() * 100}%`;
      c.style.setProperty('--t', `${8 + Math.random() * 12}px`);
      c.style.setProperty('--d', `${10 + Math.random() * 12}s`);
      c.style.setProperty('--r', `${-Math.random() * 20}s`);
      c.style.setProperty('--x', `${-40 + Math.random() * 80}px`);
      nieve.appendChild(c);
    }
    nieve.hidden = false;
  }
  // trineo: una vez por sesión, al entrar
  let visto = false; try { visto = sessionStorage.getItem('pr-sim-trineo') === '1'; sessionStorage.setItem('pr-sim-trineo', '1'); } catch {}
  const cielo = document.getElementById('navCielo');
  if (cielo && !visto) {
    cielo.hidden = false;
    cielo.querySelector('.trineo').addEventListener('animationend', e => { if (e.animationName === 'vuelo') cielo.remove(); });
  } else if (cielo) cielo.remove();
})();
