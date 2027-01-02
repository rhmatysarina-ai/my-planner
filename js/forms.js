// One dialog edits every kind of item, described by a list of fields: [name, label, type, options].
const AREAS = ['Personal', 'Work', 'Home', 'Health', 'Money', 'Travel', 'Learning'];
const REMIND = [['', 'No reminder'], ['0', 'When it starts'], ['5', '5 minutes before'], ['10', '10 minutes before'], ['30', '30 minutes before'], ['60', '1 hour before'], ['120', '2 hours before'], ['1440', 'The day before']];
const FORMS = {
  task: ['task', [['t', 'What needs doing', 'text', 1], ['d', 'Day', 'date'], ['s', 'Starts', 'time'], ['e', 'Ends', 'time'], ['al', 'Remind me', 'select', REMIND], ['c', 'Colour', 'colour'], ['top', 'Top priority this week', 'check'], ['x', 'Notes', 'area']]],
  habit: ['habit', [['t', 'Habit', 'text', 1], ['n', 'Days a week', 'select', [[7, 'Every day'], [6, '6 days'], [5, '5 days'], [4, '4 days'], [3, '3 days'], [2, '2 days'], [1, 'Once']]], ['ch', 'Part of my challenge (counts every day)', 'check'], ['x', 'Why it matters', 'text'], ['au', 'Ticks itself', 'select', [['', 'No, I tick it'], ['steps', 'When I reach my step goal'], ['pray', 'When all five prayers are done'], ['excuse', 'Worship: skipped on days I’m not praying']]], ['s', 'Remind me at', 'time'], ['days', 'Remind me on', 'days'], ['cv', 'Picture', 'cover']]],
  routine: ['routine', [['t', 'Name', 'text', 1], ['w', 'Clears itself', 'select', [['morning', 'Every morning'], ['evening', 'Every evening'], ['week', 'Every week'], ['month', 'Every month']]], ['c', 'Colour', 'colour'], ['s', 'Time', 'time'], ['wd', 'Day, if weekly', 'select', [6, 0, 1, 2, 3, 4, 5].map(i => [i, WD[i]])], ['al', 'Remind me', 'select', REMIND.slice(0, -1)], ['steps', 'Steps, one per line', 'lines']]],
  project: ['project', [['t', 'Project', 'text', 1], ['a', 'Category', 'area1'], ['x', 'What it is', 'area'], ['by', 'Finish by', 'date'], ['steps', 'Steps, one per line', 'steps'], ['cv', 'Picture', 'cover']]],
  goal: ['goal', [['t', 'Goal', 'text', 1], ['a', 'Category', 'area1'], ['by', 'By month', 'month'], ['x', 'Why you want it', 'area'], ['tgt', 'Number to reach, if it has one', 'number'], ['now', 'Where you are now', 'number'], ['steps', 'Steps, one per line', 'steps'], ['cv', 'Picture', 'cover']]],
  bucket: ['dream', [['t', 'Dream', 'text', 1], ['a', 'Kind', 'select', ['Travel', 'Adventure', 'Learn', 'Experience']], ['x', 'Notes', 'area'], ['cv', 'Picture', 'cover']]],
  month: ['plan for the month', [['t', 'What', 'text', 1], ['m', 'Month', 'month', 1], ['c', 'Colour', 'colour']]],
  board: ['vision board card', [['cv', 'Picture', 'cover'], ['t', 'Or words', 'text']]],
  txn: ['entry', [['t', 'What for', 'text', 1], ['amt', 'Amount', 'number', 1], ['dir', 'Type', 'select', [['out', 'Money out'], ['in', 'Money in']]], ['cat', 'Budget', 'cat'], ['trip', 'Trip', 'trip'], ['d', 'Date', 'date', 1]]],
  budget: ['budget', [['t', 'Category', 'text', 1], ['lim', 'Monthly limit', 'number', 1]]],
  bill: ['bill', [['t', 'Bill', 'text', 1], ['amt', 'Amount', 'number', 1], ['day', 'Day of the month', 'number']]],
  pot: ['saving goal', [['t', 'Saving for', 'text', 1], ['now', 'Saved so far', 'number'], ['tgt', 'Target', 'number', 1]]],
  trip: ['trip', [['t', 'Place', 'text', 1], ['x', 'Country', 'text'], ['from', 'Leave', 'date'], ['to', 'Return', 'date'], ['out', 'Outbound, time and number', 'text'], ['home', 'Way home, time and number', 'text'], ['stay', 'Where you stay', 'text'], ['bud', 'Budget', 'number'], ['al', 'Remind me', 'select', [['', 'No reminder'], ['1440', 'The day before'], ['10080', 'A week before']]], ['steps', 'To do, one per line', 'steps'], ['pack', 'Packing, one per line', 'steps'], ['cv', 'Picture', 'cover']]],
  chore: ['chore', [['t', 'Chore', 'text', 1], ['r', 'Room', 'text'], ['w', 'Day', 'select', WD.map((x, i) => [i, x])]]],
  job: ['job', [['t', 'Job', 'text', 1], ['x', 'Notes', 'area']]],
  shop: ['shopping item', [['t', 'Item', 'text', 1], ['l', 'List', 'select', ['Groceries', 'Home', 'Wishes']]]],
  contact: ['contact', [['t', 'Name', 'text', 1], ['r', 'Who they are', 'text'], ['ph', 'Phone', 'text']]],
  watering: ['water reminders', [['wa', 'First reminder', 'time', 1], ['wz', 'Last reminder', 'time', 1], ['wh', 'How often', 'select', [[1, 'Every hour'], [2, 'Every 2 hours'], [3, 'Every 3 hours'], [4, 'Every 4 hours']]]]],
  settings: ['preferences', [['name', 'Your name', 'text'], ['cur', 'Currency sign', 'text'], ['water', 'Water a day (ml)', 'number']]],
};
const NEWF = { ev: o => ({ st: o.d ? 'going' : 'maybe', own: true, day: o.d, cc: '', how: 'ticket' }), post: o => ({ st: o.d ? 'plan' : 'saved' }) }; // what a new item of these kinds starts with
let F = null; // open form {kind, id, vals}
const opts = (list, v) => list.map(o => { const [a, b] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(a)}" ${String(a) === String(v ?? '') ? 'selected' : ''}>${esc(b)}</option>`; }).join('');
function field([n, label, type, o], v) {
  const id = 'f-' + n, req = o === 1 ? 'required' : '';
  const wrap = h => `<div class="fld ${/^area$|lines|steps|cover|check/.test(type) || n === 't' ? 'wide' : ''}"><label for="${id}">${esc(label)}</label>${h}</div>`;
  const inp = (t, x = '') => wrap(`<input id="${id}" name="${n}" type="${t}" value="${esc(v)}" ${req} ${x} autocomplete="off">`);
  switch (type) {
    case 'number': return inp('text', 'inputmode="decimal"');
    case 'area': return wrap(`<textarea id="${id}" name="${n}" rows="2">${esc(v)}</textarea>`);
    case 'lines': return wrap(`<textarea id="${id}" name="${n}" rows="6">${esc((v || []).join('\n'))}</textarea>`);
    case 'steps': return wrap(`<textarea id="${id}" name="${n}" rows="4">${esc((v || []).map(s => s.t).join('\n'))}</textarea>`);
    case 'select': return wrap(`<select id="${id}" name="${n}">${opts(o, v)}</select>`);
    case 'area1': return wrap(`<select id="${id}" name="${n}">${opts([['', 'No category'], ...new Set([...areas(), v].filter(Boolean))], v)}</select>`);
    case 'colour': return `<fieldset class="fld wide"><legend>${esc(label)}</legend><input type="hidden" id="${id}" name="${n}" value="${esc(v || palette()[0].id)}">${swatches(v || palette()[0].id)}</fieldset>`;
    case 'cat': return wrap(`<select id="${id}" name="${n}">${opts([['', 'None'], ...all('budget').map(b => [b.id, b.t])], v)}</select>`);
    case 'trip': return wrap(`<select id="${id}" name="${n}">${opts([['', 'None'], ...all('trip').map(b => [b.id, b.t])], v)}</select>`);
    case 'check': return `<label class="fld wide tick"><input type="checkbox" id="${id}" name="${n}" ${v ? 'checked' : ''}> ${esc(label)}</label>`;
    case 'days': return `<fieldset class="fld wide"><legend>${esc(label)}</legend><div class="dys">${WD.map((w, i) => `<label><input type="checkbox" name="${n}" value="${i}" ${(v?.length ? v : [0, 1, 2, 3, 4, 5, 6]).includes(i) ? 'checked' : ''}><span>${w}</span></label>`).join('')}</div></fieldset>`;
    case 'cover': return `<fieldset class="fld wide"><legend>${esc(label)}</legend><input type="hidden" id="${id}" name="${n}" value="${esc(v)}"><div class="covers">
      ${canPhoto() ? `<label class="cvb up ${photoSrc(v || '') ? 'on' : ''}" id="cvup">${photoSrc(v || '') ? `<img src="${esc(photoSrc(v))}" alt="Your photo">` : ic('image') + 'Your photo'}<input type="file" accept="image/*" data-c="coverfile"></label>` : ''}
      ${Object.keys(SCENES).map(k => `<button type="button" class="cvb ${v === k ? 'on' : ''}" data-a="cover" data-v="${k}" aria-label="${SCENES[k][0]}">${scene(k)}</button>`).join('')}</div></fieldset>`;
    default: return inp(type);
  }
}
function openDlg(html) { const d = $('#dlg'); d.innerHTML = html; if (!d.open) d.showModal(); }
function closeDlg() { $('#dlg').close(); }
function form(kind, id, preset = {}) {
  const [name, fs] = FORMS[kind], o = { ...(kind === 'settings' ? cfg() : kind === 'watering' ? { wa: '10:00', wz: '19:00', wh: 3, ...cfg() } : get(id)), ...preset };
  F = { kind, id };
  openDlg(`<form data-f="save" class="sheet"><header><h2 id="dlgt">${kind === 'settings' ? 'Preferences' : kind === 'checkin' ? 'Check-in, ' + fmt(id.slice(3)) : kind === 'watering' ? 'Water reminders' : kind === 'profile' ? 'Last period' : (id ? 'Edit ' : 'New ') + name}</h2>${icb('x', 'Close', 'close')}</header>
    <div class="flds">${kind === 'profile' ? '<p class="hint wide">The 90-day reminder counts from here until you log a period in a check-in. It stays on this device.</p>' : kind === 'checkin' ? '<p class="hint wide">Everything is optional.</p>' : ''}${fs.filter(f => !(f[0] === 'al' && o.cal) && !(f[0] === 'ch' && !chal())).map(f => field(f, o[f[0]])).join('')}</div>
    ${['task', 'trip', 'routine', 'habit', 'watering'].includes(kind) && !o.cal ? `<p class="hint">Reminders ring through Apple Calendar, so add ${kind === 'watering' ? 'them there. Each time becomes a short event that repeats every day' : 'it there after choosing one'}.</p>` + btn(ic('plan') + 'Save and add to Apple Calendar', 'calform', {}, 'ghost') : ''}
    <footer>${id && get(id) && !['settings', 'watering', 'profile', 'exer'].includes(kind) ? btn('Delete', 'remove', { id }, 'ghost') : ''}<button class="b main">Save</button></footer></form>`);
}
async function saveForm(el) {
  const { kind, id } = F, old = get(id) || {}, o = {}, fd = new FormData(el);
  for (const [n, , type] of FORMS[kind][1]) {
    const v = String(fd.get(n) ?? '').trim();
    if (type === 'number') o[n] = v === '' ? null : num(v);
    else if (type === 'days') o[n] = fd.getAll(n).map(Number);
    else if (type === 'check') o[n] = !!fd.get(n);
    else if (type === 'lines') o[n] = v.split('\n').map(s => s.trim()).filter(Boolean);
    else if (type === 'steps') o[n] = v.split('\n').map(s => s.trim()).filter(Boolean).map(t => (old[n] || []).find(s => s.t === t) || { t, done: false });
    else o[n] = v;
  }
  if (kind === 'habit' || kind === 'chore') { if ('n' in o) o.n = +o.n; if ('w' in o) o.w = +o.w; }
  if (kind === 'habit') { const on = o.ch; delete o.ch; if (chal()) { Object.assign(o, chSet(old, on)); if (on) o.n = 7; } }
  if (FIXED[kind]) { const bad = badRange(o); if (bad) return toast(bad); }
  if (kind === 'exer') o.inc = o.inc > 0 ? o.inc : 2.5;
  if (kind === 'board' && !o.t && !photoSrc(o.cv) && !o.cv) return toast('Pick a picture or write a few words.');
  if (kind === 'settings') { o.water = o.water > 0 ? o.water : DEFAULTS.water; o.cur = o.cur || '€'; up('settings', 'settings', o); }
  if (kind === 'ev') { if (o.e && o.d && o.e < o.d) return toast('The last day should be after the first.'); if (o.url && !/^https?:/.test(o.url)) o.url = 'https://' + o.url; o.pmin = parseFloat(o.price.replace(/[^\d.,]/g, '').replace(/[.,](?=\d{3}\b)/g, '').replace(',', '.')); if (!(o.pmin >= 0)) o.pmin = null; if (id && old.d !== o.d) { o.own = true; o.day = o.d; } }
  if (kind === 'post' && o.fd && o.d && o.fd > o.d) return toast('Film before the day you post.');
  if (kind === 'post' && id) o.st = o.d ? 'plan' : old.st === 'plan' ? 'saved' : old.st;
  let sid = id;
  if (kind === 'watering') { if (o.wz < o.wa) return toast('The last reminder should be later than the first.'); o.wh = +o.wh; up('settings', 'settings', o); }
  else if (FIXED[kind]) up(id, kind, { ...FIXED[kind](id), ...o });
  else if (kind !== 'settings') { if (id) patch(id, o); else sid = put({ k: kind, ...o, ...NEWF[kind]?.(o), ...F.extra }).id; }
  if (kind === 'ev' && get(sid).st === 'going' && get(sid).d) visit(get(sid), goDay(get(sid)), get(sid).s);
  F = null; closeDlg(); return sid;
}
