// Helpers, dates, storage and rendering. Every saved thing is one document {id, k: kind, ...}.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : 0; };
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const sum = (a, f = x => x) => a.reduce((t, x) => t + (num(f(x)) || 0), 0);
const by = f => (a, b) => (f(a) > f(b)) - (f(a) < f(b));
const pct = (a, b) => b > 0 ? clamp(Math.round(a / b * 100), 0, 100) : 0;
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

// Dates are local 'YYYY-MM-DD' strings.
const p2 = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const D = s => { const [y, m, d] = String(s).split('-'); return new Date(+y, m - 1, +(d || 1)); };
const today = () => iso(new Date());
const plus = (s, n) => { const d = D(s); d.setDate(d.getDate() + n); return iso(d); };
const wd = s => (D(s).getDay() + 6) % 7;                       // Monday = 0
const monday = s => plus(s, -wd(s));
const week = s => { const m = monday(s); return [0, 1, 2, 3, 4, 5, 6].map(i => plus(m, i)); };
const days = (from, to) => Math.round((D(to) - D(from)) / 864e5);
const fmt = (s, o = { day: 'numeric', month: 'short' }) => s ? D(s).toLocaleDateString('en-GB', o) : '';
const long = s => fmt(s, { weekday: 'long', day: 'numeric', month: 'long' });
const range = (a, b) => `${a.slice(0, 7) === b.slice(0, 7) ? D(a).getDate() : fmt(a, { day: 'numeric', month: 'long' })} – ${fmt(b, { day: 'numeric', month: 'long' })}`;
const WD = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const mins = t => { const [h, m] = String(t || '0:0').split(':'); return h * 60 + +m; };
const hm = m => p2(Math.floor(m / 60)) + ':' + p2(m % 60);

// ---------- Store ----------
const S = { docs: new Map(), mode: 'loading', sure: false, demo: false, ui: {} };
const all = k => [...S.docs.values()].filter(x => x.k === k);
const get = id => S.docs.get(id);
const DEFAULTS = { name: '', cur: '€', water: 2000 };
const yearNow = () => { const d = today(); return +d.slice(0, 4) + (d.slice(5, 7) === '12' ? 1 : 0); };       // from December it is about next year
const cfg = () => ({ ...DEFAULTS, ...get('settings') });
const cash = n => (n < 0 ? '−' : '') + cfg().cur + Math.abs(num(n)).toLocaleString('en-GB', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

const merge = (a, b) => {
  const o = { ...a };
  for (const k in b) o[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && o[k] && typeof o[k] === 'object' && !Array.isArray(o[k]) ? merge(o[k], b[k]) : b[k];
  return o;
};

let back = null;                 // {set(id,doc), update(id,fields), del(id)}
const queue = new Map();         // id -> promise; one write at a time per document
let lastSnap = null;
function write(id, op, data) {
  if (S.demo || !back) return;
  const p = (queue.get(id) || Promise.resolve()).then(() => back[op](id, data)).catch(e => {
    const full = e?.code === 'quota_exceeded';
    toast(full ? 'Your planner storage is full. Delete some photos or old items.' : 'That change did not save. Check your connection and try again.');
  }).then(() => { if (queue.get(id) === p) { queue.delete(id); if (lastSnap && !queue.size) applySnap(lastSnap); } });
  queue.set(id, p);
}
const clean = o => JSON.parse(JSON.stringify(o));
function put(doc) { doc = clean({ id: uid(), at: Date.now(), ...doc }); S.docs.set(doc.id, doc); write(doc.id, 'set', doc); render(); return doc; }
function patch(id, f) { const o = get(id); if (!o) return; f = clean(f); S.docs.set(id, merge(o, f)); write(id, 'update', f); render(); }
// For documents with a fixed id (a day of food, settings): create only once we know what is stored.
function up(id, k, f) {
  if (get(id)) return patch(id, f);
  if (!S.sure && !S.demo) return toast('Still connecting to your saved planner. Try again in a moment.');
  put({ id, k, ...f });
}
function del(id, quiet) {
  const o = get(id); if (!o) return;
  S.docs.delete(id); write(id, 'del'); render();
  if (!quiet) toast(`Deleted ${o.t || 'item'}`, 'Undo', () => put(o));
}
function applySnap(snap) {
  lastSnap = snap;
  if (S.demo) return;
  const next = new Map(snap.map(d => [d.id, d]));
  for (const id of queue.keys()) { if (S.docs.has(id)) next.set(id, S.docs.get(id)); else next.delete(id); }
  S.docs = next; render();
}

// In Claude: private cloud storage that follows the person to every device.
async function openCloud() {
  const [db, user, assets, sample, downloads, desktop] = ['db', 'user', 'assets', 'sample', 'downloads', 'desktop'].map(n => claude.use(n).catch(() => null));
  assets.then(a => { S.assets = a; render(); });
  sample.then(async s => { S.ai = s; const l = await s?.limits().catch(() => null); S.vision = !!l?.images; S.web = !!l?.webSearch; render(); });
  downloads.then(d => { S.dl = d; render(); });
  desktop.then(async d => { S.desk = d?.install ? d : null; S.deskState = await d?.install?.state().catch(() => null); render(); });
  const d = await db, me = await (await user)?.id();
  if (!d || !me) { S.mode = 'none'; return render(); }
  const col = d.collection('data/users/' + me);
  back = { set: (id, o) => col.doc(id).set(o), update: (id, f) => col.doc(id).update(f), del: id => col.doc(id).delete() };
  col.onSnapshot(s => {
    S.mode = 'cloud'; if (!s.metadata.fromCache) { S.sure = true; S.slow = false; }
    applySnap(s.docs.map(x => ({ ...x.data(), id: x.id })));
  }, () => { S.mode = 'none'; back = null; render(); });
}
// Before Training first ran, everything stored was copied once to a separate database on the same device.
function keepCopy(docs) {
  const r = indexedDB.open('my-planner-copies', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('copies', { keyPath: 'id' });
  r.onsuccess = () => {
    const st = r.result.transaction('copies', 'readwrite').objectStore('copies'), q = st.get('before-training');
    q.onsuccess = () => { if (q.result) S.copy = q.result; else { const c = { id: 'before-training', at: Date.now(), docs }; st.put(c); if (docs.length) S.copy = c; } if (S.copy?.docs.length === 0) S.copy = null; };
  };
}
// As its own installed app: storage on this device.
function openLocal() {
  return new Promise((ok, no) => {
    const r = indexedDB.open('my-planner', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('docs', { keyPath: 'id' });
    r.onerror = no;
    r.onsuccess = () => {
      const db = r.result, tx = f => new Promise((y, n) => { const t = db.transaction('docs', 'readwrite'); f(t.objectStore('docs')); t.oncomplete = y; t.onerror = t.onabort = n; });
      back = { set: (id, o) => tx(s => s.put(o)), update: id => tx(s => get(id) && s.put(get(id))), del: id => tx(s => s.delete(id)) };
      const q = db.transaction('docs').objectStore('docs').getAll();
      q.onsuccess = () => { keepCopy(q.result); S.docs = new Map(q.result.map(d => [d.id, d])); S.mode = 'local'; S.sure = true; render(); ok(); };
      q.onerror = no;
    };
  });
}

// ---------- Photos ----------
function loadImage(blob) {
  return new Promise((ok, no) => { const i = new Image(), u = URL.createObjectURL(blob); i.onload = () => { URL.revokeObjectURL(u); ok(i); }; i.onerror = () => { URL.revokeObjectURL(u); no(new Error('image')); }; i.src = u; });
}
function toCanvas(img, max, turn = 0) {
  const w0 = img.naturalWidth || img.videoWidth || img.width, h0 = img.naturalHeight || img.videoHeight || img.height, k = Math.min(1, max / Math.max(w0, h0));
  const w = Math.round(w0 * k), h = Math.round(h0 * k), c = document.createElement('canvas');
  c.width = turn ? h : w; c.height = turn ? w : h;
  const x = c.getContext('2d', { willReadFrequently: true });
  if (turn) { x.translate(h, 0); x.rotate(Math.PI / 2); }
  x.drawImage(img, 0, 0, w, h); return c;
}
const jpeg = (c, q = .82) => new Promise(r => c.toBlob(r, 'image/jpeg', q));
const canPhoto = () => S.demo || S.mode === 'local' || !!S.assets;
async function savePhoto(blob, max = 1200) {
  const c = toCanvas(await loadImage(blob), max);
  if (S.demo || S.mode === 'local') return 'd:' + c.toDataURL('image/jpeg', .78);
  return 'a:' + (await S.assets.upload(await jpeg(c))).id;
}
const photoSrc = c => /^a:[\w.-]+$/.test(c) ? '/_blob/' + c.slice(2) : /^d:data:image\/jpeg;base64,/.test(c) ? c.slice(2) : '';

// ---------- Rendering ----------
let due = false;
function render() { if (!due) { due = true; queueMicrotask(() => { due = false; draw(); }); } }
const fields = r => $$('input[id],textarea[id],select[id]', r).filter(e => !/checkbox|radio|file|range/.test(e.type));
function draw() {
  const v = $('#view'), a = document.activeElement, keep = {}, scr = {};
  if (S.drawn === route()) {
    for (const e of fields(v)) if (e.value !== e._v0) keep[e.id] = e.value;
    for (const e of $$('[data-sc]', v)) scr[e.dataset.sc] = e.scrollLeft;
  }
  const fid = v.contains(a) && a.id, at = fid && 'selectionStart' in a ? [a.selectionStart, a.selectionEnd] : null;
  drawShell(); v.innerHTML = page();
  for (const e of fields(v)) { e._v0 = e.value; if (e.id in keep) e.value = keep[e.id]; }
  for (const e of $$('[data-sc]', v)) e.scrollLeft = e.dataset.sc in scr ? scr[e.dataset.sc] : e.dataset.sc === 'hab' ? 1e5 : 0;
  if (fid && $('#' + CSS.escape(fid))) { const e = $('#' + CSS.escape(fid)); e.focus({ preventScroll: true }); try { at && e.setSelectionRange(...at); } catch {} }
  S.drawn = route();
}
let tt;
function toast(msg, label, fn) {
  const t = $('#toast'); t.textContent = msg; t.className = 'on';
  if (label) { const b = document.createElement('button'); b.textContent = label; b.onclick = () => { t.className = ''; fn(); }; t.append(b); }
  clearTimeout(tt); tt = setTimeout(() => t.className = '', label ? 7000 : 4000);
}

// ---------- Shared pieces ----------
const data = o => Object.entries(o || {}).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('');
const btn = (label, a, o, cls = '') => `<button type="button" class="b ${cls}" data-a="${a}"${data(o)}>${label}</button>`;
const icb = (icon, name, a, o, cls = '') => `<button type="button" class="ib ${cls}" aria-label="${esc(name)}" title="${esc(name)}" data-a="${a}"${data(o)}>${ic(icon)}</button>`;
const ck = (on, name, a, o) => `<button type="button" class="ck" role="checkbox" aria-checked="${!!on}" aria-label="${esc(name)}" data-a="${a}"${data(o)}>${ic('check')}</button>`;
const pill = (t, c = '') => t ? `<span class="pill ${c}">${esc(t)}</span>` : '';
const bar = (p, cls = '', label = '') => `<div class="bar ${cls}" role="img" aria-label="${esc(label || p + '%')}"><i style="width:${clamp(p, 0, 100)}%"></i></div>`;
const card = (title, body, right = '', cls = '') => `<section class="card ${cls}">${title ? `<header><h2>${title}</h2>${right}</header>` : ''}${body}</section>`;
const empty = (t, b = '') => `<div class="empty"><p>${t}</p>${b}</div>`;
const chips = (list, cur, a, o = {}) => `<div class="chips scroll">${list.map(x => { const [v, l] = Array.isArray(x) ? x : [x, x]; return `<button type="button" class="chip" aria-pressed="${v === cur}" data-a="${a}"${data({ ...o, v })}>${esc(l)}</button>`; }).join('')}</div>`;
const quick = (f, ph, o = {}, extra = '') => { const id = 'q-' + f + '-' + Object.values(o).join('-').replace(/[^\w-]/g, ''); return `<form class="quick" data-f="${f}"${data(o)}><input id="${esc(id)}" name="t" placeholder="${esc(ph)}" aria-label="${esc(ph)}" autocomplete="off" required>${extra}<button class="b">Add</button></form>`; };
const row = (o, kind, on, p, sub = '', right = '') => `<div class="row ${on ? 'done' : ''}">${ck(on, o.t, 'flip', { id: o.id, p })}<button type="button" class="t" data-a="edit" data-id="${esc(o.id)}">${esc(o.t)}${sub ? `<small>${sub}</small>` : ''}</button>${right}</div>`;
const pager = (label, a, isNow) => `<div class="pager">${icb('left', 'Earlier', a, { v: -1 })}<b>${label}</b>${icb('right', 'Later', a, { v: 1 })}${isNow ? '' : btn('Today', a, { v: 0 }, 'ghost')}</div>`;
