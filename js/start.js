// Actions, forms, events and start-up.
const ACTS = {
  ...STEPACTS, ...FOODACTS, ...CALACTS, ...LISTACTS, ...TRAINACTS, ...CHALACTS, ...DEENACTS, ...NOTEACTS, ...BODYACTS,
  close: closeDlg,
  menu: () => document.body.classList.toggle('menu'),
  goto: o => { closeIf(); location.hash = HASH[o.p] || o.p; },
  quickadd: () => openDlg(`<div class="sheet"><header><h2 id="dlgt">Add something</h2>${icb('x', 'Close', 'close')}</header>${foodButtons(today())}<div class="ways">${[['task', 'plan', 'Task'], ['txn', 'money', 'Spending'], ['shop', 'cart', 'Groceries'], ['habit', 'habits', 'Habit']].map(([k, i, l]) => `<button type="button" data-a="new" data-kind="${k}" data-d="${today()}" data-dir="out" data-l="Groceries">${ic(i)}<b>${l}</b></button>`).join('')}<button type="button" data-a="goto" data-p="train">${ic('train')}<b>Workout</b></button><button type="button" data-a="cnew">${ic('checkin')}<b>Check-in</b></button><button type="button" data-a="goto" data-p="journal">${ic('journal')}<b>Journal</b></button><button type="button" data-a="newnote">${ic('notes')}<b>Note</b></button></div></div>`),
  new: ({ kind, a, area, ...o }) => form(kind, null, area ? { ...o, a: area } : o),
  edit: o => { const x = get(o.id); if (x) form(x.k, o.id); },
  prefs: () => form('settings', 'settings'),
  watering: () => form('watering', 'settings'),
  remove: o => { closeIf(); if (S.ui.note === o.id) S.ui.note = ''; del(o.id); },
  flip: o => { const [p, k] = o.p.split('.'), x = get(o.id); patch(o.id, k ? { [p]: { [k]: !x[p]?.[k] } } : { [p]: !x[p] }); },
  habit: o => { const h = get(o.id); if (h.au === 'steps' && !h.done?.[o.d]) return stepDlg(o.d); if (h.au === 'pray' && !h.done?.[o.d]) return toast('This ticks itself when all five prayers are done.', 'Prayers', () => ACTS.goto({ p: 'deen' })); patch(o.id, { done: { [o.d]: !h.done?.[o.d] } }); },
  step: o => { const x = get(o.id); patch(o.id, { [o.key]: x[o.key].map((s, i) => i === +o.i ? { ...s, done: !s.done } : s) }); },
  rstep: o => { const r = get(o.id), t = ticked(r), k = period(r); patch(o.id, { log: { [k]: t.includes(o.s) ? t.filter(s => s !== o.s) : [...t, o.s] } }); },
  move: o => patch(o.id, { d: o.d }),
  sort: o => { const x = get(o.id); del(o.id, 1); put(o.v === 'task' ? { k: 'task', t: x.t, d: '', done: false, c: 'blue' } : o.v === 'shop' ? { k: 'shop', t: x.t, l: 'Groceries', done: false } : { k: 'note', t: x.t, x: '', ed: Date.now() }); toast({ task: 'Now a task without a day.', shop: 'On the grocery list.', note: 'Now a note.' }[o.v]); },
  planv: o => { S.ui.planv = o.v; render(); },
  planmove: o => { const n = S.ui.planv === 'day' ? 1 : 7; S.ui.day = +o.v ? plus(S.ui.day || today(), n * o.v) : null; render(); },
  day: o => { S.ui.day = o.d; S.ui.planv = 'day'; render(); scrollTo(0, 0); },
  habmove: o => { S.ui.hab = +o.v ? Math.min(0, (S.ui.hab || 0) + +o.v) : 0; render(); },
  filter: o => { S.ui['f' + o.k] = o.v; render(); },
  open: o => { S.ui.open = S.ui.open === o.id ? '' : o.id; render(); },
  yearmove: o => { S.ui.year = +o.v; render(); },
  yh: o => { S.ui.yh = o.v; render(); },
  monthmove: o => { const k = S.ui.month || today().slice(0, 7), d = new Date(+k.slice(0, 4), +k.slice(5) - 1 + +o.v, 1); S.ui.month = +o.v ? iso(d).slice(0, 7) : null; render(); },
  monthgo: o => { S.ui.month = o.m; render(); },
  alltx: () => { S.ui.alltx = 1; render(); },
  shop: o => { S.ui.shop = o.v; render(); },
  clearshop: o => { const l = all('shop').filter(s => s.l === o.l && s.done); l.forEach(s => del(s.id, 1)); toast(`Cleared ${plural(l.length, 'item')}.`, 'Undo', () => l.forEach(put)); },
  cover: (o, el) => { $('#f-cv').value = $('#f-cv').value === o.v ? '' : o.v; $$('.cvb').forEach(b => b.classList.toggle('on', b === el && !!$('#f-cv').value)); },
  demo: () => { S.demo = true; S.docs = new Map(examples().map(x => [x.id, x])); S.ui = {}; render(); scrollTo(0, 0); },
  leavedemo: () => { S.demo = false; S.docs = new Map(); S.ui = {}; if (lastSnap) applySnap(lastSnap); location.hash = ''; render(); scrollTo(0, 0); },
  install: async () => { try { await S.desk.install.request(); S.deskState = await S.desk.install.state(); render(); } catch { toast('It was not installed.'); } },
  oldcopy: () => saveFile(`planner-copy-${iso(new Date(S.copy.at))}.json`, S.copy.docs),
  backup: () => saveFile(`planner-backup-${today()}.json`, [...S.docs.values()]),
};
async function saveFile(name, docs) {
  const data = new Blob([JSON.stringify({ planner: 1, docs }, null, 1)], { type: 'application/json' });
    if (S.dl) { try { await S.dl.save({ filename: name, data }); } catch { toast('The backup was not saved.'); } return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9e3);
}
const closeIf = () => { if ($('#dlg').open) closeDlg(); };
const SUBMIT = {
  ...STEPSUBMIT, ...TRAINSUBMIT, ...CHALSUBMIT, ...DEENSUBMIT,
  save: saveForm,
  pnote: (o, t) => put({ k: 'note', t: '', x: t, g: '', pj: o.id, ed: Date.now() }),
  thought: (o, t) => { put({ k: 'thought', t }); toast('Kept. Sort it from Home or Notes.'); },
  task: (o, t) => put({ k: 'task', t, d: o.d, done: false, c: 'blue' }),
  todo: (o, t) => put({ k: 'task', t, d: o.d, td: 1, done: false, c: 'blue' }),
  top: (o, t) => put({ k: 'task', t, d: '', top: true, done: false, c: 'blue' }),
  step: (o, t) => patch(o.id, { [o.key]: [...(get(o.id)[o.key] || []), { t, done: false }] }),
  rstep: (o, t) => { const r = get(o.id); if (!r.steps.includes(t)) patch(o.id, { steps: [...r.steps, t] }); },
  chore: (o, t) => put({ k: 'chore', t, w: +o.w, r: '' }),
  job: (o, t) => put({ k: 'job', t, done: false }),
  shop: (o, t) => put({ k: 'shop', t, l: o.l, done: false }),
  code: (o, t) => { const c = t.replace(/\D/g, ''); validCode(c) ? lookup(c) : toast('That number is not a complete barcode. Check the digits.'); },
  describe: (o, t) => mealFromText(t),
  setup: (o, t, el) => { if (!S.sure) return toast('Still connecting. Try again in a moment.'); const fd = new FormData(el); put({ id: 'settings', k: 'settings', ...DEFAULTS, name: String(fd.get('name')).trim(), cur: fd.get('cur') }); if (fd.get('starter')) STARTER().forEach((x, i) => put({ ...x, at: Date.now() + i })); scrollTo(0, 0); },
};
const CHANGE = {
  ...TRAINCHANGE,
  codeshot: el => codeFromPhoto(el.files[0]), foodshot: el => mealFromPhoto(el.files[0]), labelshot: el => productFromLabel(el.files[0]),
  pickhex: el => { $('#f-c').value = el.value; el.closest('.sws').outerHTML = swatches(el.value); },
  meal: el => N.m = el.value,
  life: el => up('wheel', 'wheel', { a: { [el.dataset.l]: +el.value } }),
  coverfile: async el => {
    const box = $('#cvup'), f = el.files[0]; box.classList.add('busy');
    try { const c = await savePhoto(f); if (!$('#f-cv')) return; $('#f-cv').value = c; $$('.cvb').forEach(b => b.classList.toggle('on', b === box)); $('img', box)?.remove(); const i = new Image(); i.src = photoSrc(c); i.alt = 'Your photo'; box.prepend(i); }
    catch (e) { toast(e?.code === 'unsupported_type' ? e.message : 'That photo could not be added. Try another one.'); } finally { box.classList.remove('busy'); }
  },
  restore: async el => {
    try { const j = JSON.parse(await el.files[0].text()); if (j.planner !== 1 || !Array.isArray(j.docs)) throw 0; const l = j.docs.filter(d => d && typeof d.k === 'string' && /^[\w-]{1,60}$/.test(d.id)); if (j.setup) { el.value = ''; return openSetup(l); } if (S.demo) return toast('Leave the examples first.'); l.forEach(put); toast(`Restored ${plural(l.length, 'item')}.`); } catch { toast('That is not a planner backup.'); }
    el.value = '';
  },
};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]'); if (el) { ACTS[el.dataset.a]?.({ ...el.dataset }, el); return; }
  if (e.target.closest('#nav a')) document.body.classList.remove('menu');
  if (e.target === $('#dlg') && !F && !E && !TD && !$('#co') && !$('[data-f=ram],[data-f=deenset]') && N?.step !== 'review') closeDlg();
});
document.addEventListener('submit', e => {
  const el = e.target.closest('[data-f]'); if (!el) return; e.preventDefault();
  const k = el.dataset.f, i = el.elements.t, t = (i?.value || '').trim();
  if (!['save', 'setup', 'list', 'phases', 'tnew', 'teach', 'chal', 'ram', 'deenset', 'stepset', 'stepday'].includes(k) && !t) return;
  if (el.classList.contains('quick') || el.id === 'catch') i.value = i._v0 = '';
  SUBMIT[k]({ ...el.dataset }, k === 'save' ? null : t, el);
});
SUBMIT.list = saveList;
SUBMIT.save = async (o, t, el) => {
  const kind = F.kind, id = await saveForm(el), x = id && get(id);
  if (x && !x.cal && calReady(x) && (kind === 'habit' || kind === 'watering' || (['task', 'trip', 'routine'].includes(kind) && hasAlarm(x)))) toast('Saved. Reminders ring once they are in Apple Calendar.', 'Add it', () => sendCal(eventsOf(id)));
};
document.addEventListener('change', e => { const k = e.target.dataset?.c; if (k && !(e.target.type === 'file' && !e.target.files.length)) CHANGE[k]?.(e.target); });
const timers = {};
const later = (k, fn) => { clearTimeout(timers[k]?.t); timers[k] = { fn, t: setTimeout(() => { delete timers[k]; fn(); }, 700) }; };
const flush = () => { for (const k in timers) { clearTimeout(timers[k].t); timers[k].fn(); delete timers[k]; } };
document.addEventListener('input', e => {
  const el = e.target, o = el.dataset;
  if (o.n && o.k && el.closest('#its')) itemInput(el);
  else if (o.e && E) E.rows[+o.i][o.e] = el.value;
  else if (o.tk && TD) dayInput(el);
  else if (el.id === 'tq' && TD) { TD.q = el.value; $('#tfound').innerHTML = exList(); if (!$('#tnewx').open) $('#f-t').value = el.value; }
  else if (el.id === 'ffind') { N.q = el.value; $('#found').innerHTML = foundList(); }
  else if (el.id === 'caltext') { C.text = el.value; showCal(); }
  else if (el.id === 'nq') { S.ui.nq = el.value; el._v0 = el.value; render(); }
  else if (o.note) { const v = el.value; later(o.note + o.k, () => get(o.note) && patch(o.note, { [o.k]: v, ed: Date.now() })); }
  else if (o.reset) { const v = el.value, w = monday(today()); later('r' + o.reset, () => up('reset-' + w, 'reset', { w, [o.reset]: v })); }
  else if (o.c === 'life') el.nextElementSibling.textContent = el.value;
});
addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden) { flush(); stopCam(); } });
$('#dlg').addEventListener('close', () => { stopCam(); N?.ctl?.abort(); N = null; F = null; E = null; TD = null; SF = null; $('#dlg').innerHTML = ''; });
document.addEventListener('dragstart', e => { const el = e.target.closest?.('[draggable][data-id]'); if (el) { e.dataTransfer.setData('text/plain', el.dataset.id); e.dataTransfer.effectAllowed = 'move'; } });
document.addEventListener('dragover', e => { const z = e.target.closest?.('[data-drop]'); $$('.over').forEach(x => x !== z && x.classList.remove('over')); if (z) { e.preventDefault(); z.classList.add('over'); } });
document.addEventListener('drop', e => { const z = e.target.closest?.('[data-drop]'); $$('.over').forEach(x => x.classList.remove('over')); if (z) { e.preventDefault(); const id = e.dataTransfer.getData('text/plain'); if (get(id)?.k === 'task') patch(id, { d: z.dataset.drop }); } });
const tip = $('#tip'), showTip = e => { const el = e.target.closest?.('[data-tip]'); tip.hidden = !el; if (!el) return; tip.textContent = el.dataset.tip; const r = el.getBoundingClientRect(), w = tip.offsetWidth; tip.style.left = clamp(r.left + r.width / 2 - w / 2, 8, innerWidth - w - 8) + 'px'; tip.style.top = Math.max(8, r.top - tip.offsetHeight - 8) + 'px'; };
document.addEventListener('pointerover', showTip); document.addEventListener('focusin', showTip); addEventListener('scroll', () => tip.hidden = true, true);
addEventListener('hashchange', () => { flush(); document.body.classList.remove('menu'); S.ui.open = S.ui.note = S.ui.pj = ''; S.ui.jd = null; render(); scrollTo(0, 0); });
const mq = matchMedia('(max-width:760px)'), fit = () => { S.ui.narrow = mq.matches; render(); }; mq.addEventListener('change', fit);
let shown = today(); setInterval(() => { if (today() !== shown) { shown = today(); render(); } }, 6e4);

// A new version reloads the page: put unsaved typing back.
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ ui: S.ui, list: E, demo: S.demo, drafts: [...fields($('#view')), ...fields($('#catch'))].filter(e => e.value !== (e._v0 ?? '')).map(e => [e.id, e.value]), form: F && { ...F, v: fields($('#dlg')).map(e => [e.id, e.value]).concat([['f-cv', $('#f-cv')?.value || '']]) }, food: N && N.step === 'review' ? { m: N.m, d: N.d, step: 'review', items: N.items, note: N.note, src: N.src, edit: N.edit, at0: N.at0, ph0: N.ph0 } : null }));
function bringBack(h) {
  if (!h?.ui) return; S.ui = h.ui; if (h.demo) ACTS.demo(), S.ui = h.ui; render();
  const go = () => { if (!S.demo && !get('settings') && !S.sure) return setTimeout(go, 200); setTimeout(() => {
    if (h.form && FORMS[h.form.kind]) { form(h.form.kind, h.form.id); h.form.v.forEach(([i, v]) => { const e = document.getElementById(i); if (e) e.value = v; }); }
    else if (h.list?.rows) { E = h.list; drawList(); }
    else if (h.food?.items) { openFood('find', { m: h.food.m, d: h.food.d }); toReview(h.food.items, h.food); }
    h.drafts?.forEach(([i, v]) => { const e = document.getElementById(i); if (e) { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); } });
  }, 50); }; go();
}
fit();
setTimeout(() => { if (!S.sure && S.mode !== 'none' && S.mode !== 'local') { S.slow = true; render(); } }, 10000);
if (window.claude?.use) { openCloud(); hot?.ready ? hot.ready(bringBack) : bringBack(hot?.data); }
else {
  const l = document.createElement('link'); l.rel = 'manifest'; l.href = 'manifest.webmanifest'; document.head.append(l);
  const a = document.createElement('link'); a.rel = 'apple-touch-icon'; a.href = 'icons/icon-180.png'; document.head.append(a);
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
  openLocal().then(() => navigator.storage?.persist?.()).catch(() => { S.mode = 'memory'; S.sure = true; render(); });
}
