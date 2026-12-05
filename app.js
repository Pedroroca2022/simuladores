'use strict';
{
const GRUPOS = {0:'Propedéutico',2:'2.º semestre',3:'3.º semestre',4:'4.º semestre',5:'5.º semestre',6:'6.º semestre',7:'7.º semestre',8:'8.º semestre',9:'Módulos'};
const NUM = {0:'P',9:'M'};
const ID_RE = /^[a-z0-9-]{1,80}$/;
const IMG_RE = /^data:image\/webp;base64,[A-Za-z0-9+/]+={0,2}$/;
const SVGNS = 'http://www.w3.org/2000/svg';
const $ = s => document.querySelector(s);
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
const WEB_VERSION = '1.6.0';            // súbela junto con version.json en cada publicación
const APP_CODE = (() => { const m = navigator.userAgent.match(/SimuladoresTIApp\/[\d.]+(?:\s*\((\d+)\))?/); return m && m[1] ? Number(m[1]) : 0; })();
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
function cargarFuentes(si) {
  const id = 'gfonts';
  const ya = document.getElementById(id);
  if (si && !ya) {
    document.head.append(el('link', { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' }),
      el('link', { id, rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Atkinson+Hyperlegible:wght@400;700&display=swap' }));
  } else if (!si && ya) ya.remove();
}
function guardarConsent(funcional, terceros) {
  const antes = permiteFun();
  CONSENT = { v: C_VER, funcional: !!funcional, terceros: !!terceros, fecha: new Date().toISOString() };
  writeJ(localStorage, C_KEY, CONSENT);
  if (CONSENT.funcional && !antes) moverDatos(true);
  if (!CONSENT.funcional) moverDatos(false);
  cargarFuentes(CONSENT.terceros);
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
  if (h === 'progreso') { show('progress'); renderProgress(); window.scrollTo(0, 0); return; }
  if (LEGAL.includes(h)) {
    show('legal');
    for (const a of document.querySelectorAll('.legal')) a.hidden = a.dataset.doc !== h;
    for (const a of document.querySelectorAll('.legal-tabs a')) a.toggleAttribute('aria-current', a.dataset.doc === h);
    document.title = `${document.querySelector(`.legal[data-doc="${h}"] h1`).textContent} · Simuladores TI`;
    window.scrollTo(0, 0); return;
  }
  document.title = 'Pedro Roca · Simuladores';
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
      const card = el('a', { class: 'card' + (ok ? '' : ' off'), href: `#m-${s.id}`, 'aria-label': `${s.nombre}, ${s.n} preguntas` + (r ? `, mejor nota ${nota(r.best)}` : '') }, [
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
    el('span', {}, [q.nueva ? el('span', { class: 'tag-new', text: 'Nueva' }) : null, ' ', el('span', { class: 'q-type', text: TIPO[q.t] })])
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
  box.append(el('span', { class: 'n' + (ok == null ? '' : ok ? ' ok' : ' bad'), text: `#${n}` + (ok == null ? '' : ok ? ' · correcta' : ' · incorrecta') + (q.nueva ? ' · nueva' : '') }), el('p', { text: q.p }));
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
function imprimir(lista, filtrado) {
  const m = CUR.meta, hoy = new Date().toLocaleDateString('es-EC', { day: 'numeric', month: 'long', year: 'numeric' });
  const doc = $('#printDoc');
  const head = el('header', { class: 'pd-head' }, [
    el('div', { class: 'pd-brand' }, [el('img', { class: 'pd-logo', src: 'icons/icon-192.png', alt: '', width: '34', height: '34' }), el('div', {}, [el('b', { text: 'Simuladores TI' }), el('small', { text: 'Banco de preguntas con respuestas' })])]),
    el('div', { class: 'pd-meta' }, [el('span', { text: GRUPOS[m.grupo] || '' }), el('span', { text: hoy })])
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
  try {
    if (window.AndroidPrint && typeof window.AndroidPrint.imprimir === 'function') { window.AndroidPrint.imprimir(document.title); setTimeout(fin, 1500); }
    else { window.addEventListener('afterprint', fin, { once: true }); window.print(); }
  } catch { fin(); }
}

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
let resetArm = false;
$('#resetProg').addEventListener('click', () => {
  if (!resetArm) { resetArm = true; $('#resetNote').hidden = false; return; }
  store.set({}); resetArm = false; $('#resetNote').hidden = true; renderProgress(); renderGrid();
});

/* ---------- aviso y panel de cookies ---------- */
const ckDlg = $('#ckDlg');
function abrirCookies() {
  $('#ckFun').checked = CONSENT ? CONSENT.funcional : true;
  $('#ckTer').checked = CONSENT ? CONSENT.terceros : true;
  if ($('#a11y').open) $('#a11y').close();
  if (!ckDlg.open) ckDlg.showModal();
}
document.addEventListener('click', e => { if (e.target.closest('[data-ck-open]')) { e.preventDefault(); abrirCookies(); } });
$('#ckYes').addEventListener('click', () => { guardarConsent(true, true); refrescarTodo(); });
$('#ckNo').addEventListener('click', () => { guardarConsent(false, false); refrescarTodo(); });
$('#ckDlgNo').addEventListener('click', () => { guardarConsent(false, false); ckDlg.close(); refrescarTodo(); });
$('#ckSave').addEventListener('click', () => { guardarConsent($('#ckFun').checked, $('#ckTer').checked); ckDlg.close(); refrescarTodo(); });
$('#ckClose').addEventListener('click', () => ckDlg.close());
function refrescarTodo() { if (INDEX.length) { renderGrid(); if (!views.progress.hidden) renderProgress(); } }
cargarFuentes(!!CONSENT?.terceros);
$('#ckBar').hidden = !!CONSENT;

/* ---------- aviso de actualización ---------- */
const cmpVer = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; } return 0; };
let avisoMostrado = '';
function mostrarAviso(clave, titulo, texto, boton, accion) {
  try { if (sessionStorage.getItem('pr-sim-aviso-' + clave)) return; } catch {}
  if (avisoMostrado === clave) return; avisoMostrado = clave;
  const t = $('#upd');
  $('#updT').textContent = titulo; $('#updM').textContent = texto; $('#updGo').textContent = boton;
  $('#updGo').onclick = accion;
  $('#updX').onclick = () => { t.hidden = true; try { sessionStorage.setItem('pr-sim-aviso-' + clave, '1'); } catch {} };
  t.hidden = false;
}
async function actualizarAhora() {
  $('#updGo').disabled = true; $('#updGo').textContent = 'Actualizando…';
  try { if (window.caches) for (const k of await caches.keys()) await caches.delete(k); } catch {}
  try { const r = await navigator.serviceWorker?.getRegistration(); await r?.update(); } catch {}
  location.reload();
}
async function buscarActualizacion() {
  let v;
  try { const r = await fetch(`version.json?t=${Date.now()}`, { cache: 'no-store' }); if (!r.ok) return; v = await r.json(); } catch { return; }
  if (!v || typeof v !== 'object') return;
  if (APP && v.apk && Number(v.apk.code) > APP_CODE && APP_CODE > 0 && typeof v.apk.url === 'string' && /^[\w./-]+\.apk$/.test(v.apk.url)) {
    const url = new URL(v.apk.url, 'https://pedroroca2022.github.io/simuladores/').href;
    mostrarAviso('apk' + v.apk.code, `Nueva versión de la app (${str(v.apk.version, 12)})`, 'Descárgala e instálala encima: conservas tu progreso.', 'Descargar', () => { location.href = url; });
    return;
  }
  if (typeof v.web === 'string' && cmpVer(v.web, WEB_VERSION) > 0) {
    mostrarAviso('web' + v.web, 'Nueva versión disponible', str(v.notas, 140) || 'Mejoras y preguntas nuevas.', 'Actualizar', actualizarAhora);
  }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) buscarActualizacion(); });
setInterval(buscarActualizacion, 30 * 60 * 1000);

/* ---------- app de escritorio / celular (PWA) ---------- */
let instalar = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); instalar = e; if (!APP) $('#installBtn').hidden = false; });
window.addEventListener('appinstalled', () => { instalar = null; $('#installBtn').hidden = true; });
$('#installBtn').addEventListener('click', async () => { if (!instalar) return; instalar.prompt(); try { await instalar.userChoice; } catch {} instalar = null; $('#installBtn').hidden = true; });
if (!APP && 'serviceWorker' in navigator && location.protocol === 'https:') { try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch {} }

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
}
init();
}
