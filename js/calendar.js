// Apple Calendar. Out: a calendar file made here. In: text copied by an iPhone Shortcut, one "start | end | title" per line.
const nextDay = r => { let d = today(); if (r.s <= hm(new Date().getHours() * 60 + new Date().getMinutes())) d = plus(d, 1); while (r.days?.length ? !r.days.includes(wd(d)) : r.w === 'week' ? wd(d) !== +(r.wd ?? 6) : r.w === 'month' && !d.endsWith('-01')) d = plus(d, 1); return d; };
const RULES = { day: ['FREQ=DAILY', 'every day'], week: ['FREQ=WEEKLY', 'every week'], month: ['FREQ=MONTHLY', 'every month'] };
const waterTimes = (c = cfg()) => { const l = []; if (c.wa && c.wz && c.wh > 0) for (let m = mins(c.wa); m <= mins(c.wz); m += c.wh * 60) l.push(hm(m)); return l; };
const WATER = 'Drink a glass of water', BYDAY = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];
const waterEvents = () => waterTimes().map(s => ({ id: 'water-' + s.replace(':', ''), t: WATER, d: nextDay({ s }), s, e: hm((mins(s) + 5) % 1440), al: '0', rr: 'day' }));
const someDays = v => Array.isArray(v.days) && v.days.length > 0 && v.days.length < 7 && v.days.every(i => BYDAY[i]);
const rule = v => !Object.hasOwn(RULES, v.rr) ? null : someDays(v) ? ['FREQ=WEEKLY;BYDAY=' + v.days.map(i => BYDAY[i]).join(','), 'every ' + v.days.map(i => WD[i]).join(', ')] : RULES[v.rr];
// What an item becomes in the calendar, and whether it has the time or day it needs.
const eventsOf = id => id === 'settings' ? waterEvents() : [calEvent(get(id))];
const calReady = x => x.k === 'settings' ? waterTimes(x).length : ['routine', 'habit'].includes(x.k) ? x.s : x.d || x.from;
const calEvent = o => o.k === 'habit' ? { id: o.id, t: o.t, d: nextDay(o), s: o.s, e: hm((mins(o.s) + 15) % 1440), x: o.x || '', al: '0', rr: 'day', days: o.days } : o.k === 'routine' ? { id: o.id, t: o.t, d: nextDay(o), s: o.s, e: hm((mins(o.s) + 15) % 1440), x: (o.steps || []).join('\n'), al: o.al, rr: o.w === 'week' || o.w === 'month' ? o.w : 'day' } : o.k === 'trip' ? { id: o.id, t: o.t, al: o.al, d: o.from, to: o.to || o.from, l: o.x || '', x: [['Out', o.out], ['Home', o.home], ['Stay', o.stay]].filter(x => x[1]).map(x => x.join(': ')).join('\n') } : { id: o.id, t: o.t, al: o.al, d: o.d, s: o.s || '', e: o.e || '', x: o.x || '' };
const hasAlarm = v => /^\d{1,5}$/.test(v.al ?? '');
// Without a start time, reminders come at 09:00.
const alarmText = v => !hasAlarm(v) ? '' : v.s ? (+v.al ? `reminder ${+v.al >= 1440 ? 'the day' : +v.al >= 60 ? plural(v.al / 60, 'hour') : v.al + ' minutes'} before` : 'reminder when it starts') : `reminder at 09:00 ${+v.al >= 10080 ? 'a week before' : +v.al >= 1440 ? 'the day before' : 'that day'}`;
function icsText(list) {
  const q = s => String(s || '').replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1'), dt = (d, t) => d.replace(/-/g, '') + 'T' + t.replace(':', '') + '00', now = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  const enc = new TextEncoder(), fold = l => { let out = '', n = 0; for (const c of l) { const b = enc.encode(c).length; if (n + b > 73) { out += '\r\n '; n = 1; } out += c; n += b; } return out; };
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//My planner//EN', 'CALSCALE:GREGORIAN'];
  for (const v of list) {
    L.push('BEGIN:VEVENT', `UID:${String(v.id).replace(/[^\w-]/g, '')}@my-planner`, 'DTSTAMP:' + now);
    if (v.s) { let e = v.e, d = v.d; if (!e) { const m = mins(v.s) + 60; e = hm(m % 1440); if (m >= 1440) d = plus(d, 1); } else if (e <= v.s) d = plus(d, 1); L.push('DTSTART:' + dt(v.d, v.s), 'DTEND:' + dt(d, e)); }
    else L.push('DTSTART;VALUE=DATE:' + v.d.replace(/-/g, ''), 'DTEND;VALUE=DATE:' + plus(v.to || v.d, 1).replace(/-/g, ''));
    L.push('SUMMARY:' + q(v.t)); if (v.l) L.push('LOCATION:' + q(v.l)); if (v.x) L.push('DESCRIPTION:' + q(v.x));
    if (rule(v)) L.push('RRULE:' + rule(v)[0]);
    if (hasAlarm(v)) { const m = v.s ? -v.al : 540 - (v.al >= 1440 ? +v.al : 0); L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + q(v.t), `TRIGGER:${m < 0 ? '-' : ''}PT${Math.abs(m)}M`, 'END:VALARM'); }
    L.push('END:VEVENT');
  }
  return [...L, 'END:VCALENDAR', ''].map(fold).join('\r\n');
}
const dataLink = list => 'data:text/calendar;charset=utf-8,' + encodeURIComponent(icsText(list));
const pack = list => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(list)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unpack = s => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))).filter(v => v && typeof v.t === 'string' && [v.d, v.to || v.d].every(d => /^\d{4}-\d\d-\d\d$/.test(d)) && [v.s, v.e].every(t => !t || /^\d\d:\d\d$/.test(t)));
const whenText = v => fmt(v.d, { weekday: 'short', day: 'numeric', month: 'short' }) + (v.to && v.to !== v.d ? ' to ' + fmt(v.to) : '') + (v.s ? `, ${v.s}${v.e ? '–' + v.e : ''}` : '') + (rule(v) ? ', ' + rule(v)[1] : '') + (hasAlarm(v) ? ', ' + alarmText(v) : '');

// ---------- Reading what the Shortcut copied ----------
const MON = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
function calWhen(s) {
  s = s.replace(/[\u202f\u00a0]/g, ' ').trim(); let y, m, d, h = 0, n = 0, timed = true, r;
  const iso8 = s.match(/^(\d{4})-(\d\d)-(\d\d)(?:[T ](\d\d):(\d\d)(?::\d\d(?:\.\d+)?)?\s*(Z)?)?/);
  if (iso8) { [, y, m, d, h, n] = iso8.map(Number); if (iso8[6]) { const u = new Date(s); y = u.getFullYear(); m = u.getMonth() + 1; d = u.getDate(); h = u.getHours(); n = u.getMinutes(); } timed = !!iso8[4]; }
  else {
    if (r = s.match(/(\d{1,2})\.? ([a-z]{3})[a-z]*\.?,? (\d{4})/i)) [, d, m, y] = r; else if (r = s.match(/([a-z]{3})[a-z]*\.? (\d{1,2}),? (\d{4})/i)) [, m, d, y] = r; else return null;
    m = MON.indexOf(m.toLowerCase()) + 1; const t = s.match(/(\d{1,2})[:.](\d\d)(?::\d\d)?\s*([ap])?\.?m?/i); if (t) { h = +t[1]; n = +t[2]; if (t[3]) h = h % 12 + (/p/i.test(t[3]) ? 12 : 0); } else timed = false;
  }
  const o = new Date(+y, m - 1, +d); if (!m || o.getMonth() !== m - 1 || h > 23 || n > 59) return null;
  return { d: iso(o), t: timed ? hm((h || 0) * 60 + (n || 0)) : '' };
}
const calKey = v => [v.d, v.s || '', v.t.toLowerCase()].join('|');
function readCal(text) {
  const out = new Map(); let bad = 0;
  for (const l of text.split(/\r?\n/)) {
    if (!l.trim()) continue; const p = l.split('|'), a = p.length > 2 && calWhen(p[0]), b = a && calWhen(p[1]), t = p.slice(2).join('|').trim().slice(0, 200);
    if (!a || !b || !t) { bad++; continue; }
    const allDay = !a.t || (a.t === '00:00' && (b.t === '23:59' || b.t === '00:00')), last = b.t === '00:00' && b.d > a.d ? plus(b.d, -1) : b.d;
    const v = { t, d: a.d, s: allDay ? '' : a.t, e: allDay || b.d > plus(a.d, 1) ? '' : b.t, x: last > a.d ? 'Until ' + long(last) : '' }; out.set(calKey(v), v);
  }
  return { list: [...out.values()].sort(by(v => v.d + v.s)), bad };
}
function compareCal(text) {
  const own = new Set([...all('trip').filter(t => t.from).map(t => calKey({ t: t.t, d: t.from })), ...waterTimes().map(s => s + '|' + WATER.toLowerCase()), ...[...all('routine'), ...all('habit')].filter(r => r.s).map(r => r.s + '|' + r.t.toLowerCase())]);
  const { list, bad } = readCal(text), T = all('task'), have = new Set(T.flatMap(t => [t.d && calKey(t), t.cal]).filter(Boolean)), keys = new Set(list.map(calKey)), end = list.at(-1)?.d || '';
  return { list, bad, add: list.filter(v => !/^(Fajr|Dhuhr|Asr|Maghrib|Isha) prayer$/.test(v.t) && !have.has(calKey(v)) && !own.has(calKey(v)) && !own.has(v.s + '|' + v.t.toLowerCase())), gone: T.filter(t => t.cal && !keys.has(t.cal) && !t.done && t.cal.slice(0, 10) >= today() && t.cal.slice(0, 10) <= end) };
}

// ---------- Screens ----------
const standalone = () => navigator.standalone === true || matchMedia('(display-mode:standalone)').matches;
let C = null;
const calHead = t => `<header><h2 id="dlgt">${t}</h2>${icb('x', 'Close', 'close')}</header>`;
function sendCal(list, name) {
  C = { list }; const n = list.length, file = () => new File([icsText(list)], 'planner.ics', { type: 'text/calendar' });
  let share = false; try { share = !!navigator.canShare?.({ files: [file()] }); } catch {}
  C.file = file;
  const page = new URL('add.html', location.href).href.split('#')[0] + '#' + pack(list), ios = /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const main = window.claude ? (S.dl ? btn('Save the calendar file', 'calsave', {}, 'main') : '<p class="soft">Calendar files are not available in this view. Use the home-screen app for this.</p>')
    : ios && standalone() ? `<a class="b main" href="${esc(page.replace(/^http/, 'x-safari-http'))}">Add to Apple Calendar</a>` : `<a class="b main" href="${esc(dataLink(list))}" ${ios ? '' : 'download="planner.ics"'}>Add to Apple Calendar</a>`;
  openDlg(`<div class="sheet">${calHead('Add to Calendar')}<div>${list.slice(0, 12).map(v => `<div class="tx"><span>${esc(v.t)}<small>${esc(whenText(v))}</small></span></div>`).join('')}${n > 12 ? `<p class="soft">and ${n - 12} more</p>` : ''}</div>
    ${ios && standalone() && !window.claude ? `<p class="hint">This opens Safari, where you tap Add once more.${share ? ' If nothing opens, use Share instead.' : ''}</p>` : ''}<div class="acts">${main}${share && !window.claude ? btn('Share instead', 'calshare') : ''}</div></div>`);
}
const SHORT = [['Open the <b>Shortcuts</b> app and tap <b>+</b>. Name it <b>Planner calendar</b>.'],
  ['Add the action <b>Find Calendar Events</b>. Tap <b>Add Filter</b> and set it to <b>Start Date</b>, <b>is in the next</b>, <b>14 days</b>. Leave Limit off.'],
  ['Add <b>Repeat with Each</b>. It should say <b>Calendar Events</b>.'],
  ['Inside the repeat, add <b>Text</b>. Fill it with <b>Repeat Item</b> three times, with a <b>|</b> between them, like this: Repeat Item | Repeat Item | Repeat Item. (The | is under 123, then #+=.)'],
  ['Tap the first Repeat Item and choose <b>Start Date</b>, then Date Format <b>ISO 8601</b> and turn on <b>Include ISO 8601 Time</b>. Do the same with the second, but choose <b>End Date</b>. For the third, choose <b>Title</b>.'],
  ['Below <b>End Repeat</b>, add <b>Combine Text</b>. It should combine <b>Repeat Results</b> with <b>New Lines</b>.'],
  ['Last, add <b>Copy to Clipboard</b>. Run it once and allow it to read your calendar.']];
function openCal(text = '') {
  C = { text }; const wk = week(S.ui.day || today()), wkd = all('task').filter(t => wk.includes(t.d) && !t.cal && !t.done && (t.s || !t.td));
  openDlg(`<div class="sheet">${calHead('Apple Calendar')}
    <section class="stack"><h3>Bring events in</h3><p class="soft">Run your Shortcut, come back here and paste.</p><div class="acts">${window.claude ? '' : btn('Paste from calendar', 'calpaste', {}, 'main')}${window.claude ? '' : '<a class="b" href="shortcuts://run-shortcut?name=Planner%20calendar">Run the Shortcut</a>'}</div>
    <label for="caltext">${window.claude ? 'Paste here' : 'Or press and hold here to paste'}</label><textarea id="caltext" rows="3">${esc(text)}</textarea><div id="calres" aria-live="polite"></div>
    <details><summary>Set up the Shortcut (once)</summary><ol class="how">${SHORT.map(s => `<li>${s}</li>`).join('')}</ol></details></section>
    <section class="stack"><h3>Send events out</h3><p class="soft">${wkd.length ? `${plural(wkd.length, 'open item')} from ${range(wk[0], wk[6])}. For a single one, open the task and tap Add to Apple Calendar.` : `Nothing open is planned for ${range(wk[0], wk[6])}.`}</p>${wkd.length ? btn('Add this week to Calendar', 'calweek') : ''}</section></div>`);
  if (text) showCal();
}
function showCal() {
  const r = C.r = compareCal(C.text), el = $('#calres'); if (!C.text.trim()) return el.innerHTML = '';
  el.innerHTML = !r.list.length ? '<p class="err">No events found in that text. Run the Shortcut again, and check that each line looks like: date | date | title.</p>' : `${r.add.slice(0, 30).map(v => `<div class="tx"><span>${esc(v.t)}<small>${esc(whenText(v))}</small></span></div>`).join('')}
    <p class="soft">${r.list.length - r.add.length ? `${plural(r.list.length - r.add.length, 'event')} already in your planner. ` : ''}${r.bad ? `${plural(r.bad, 'line')} could not be read.` : ''}</p>${r.gone.length ? `<label class="tick"><input type="checkbox" id="calgone" checked> Remove ${plural(r.gone.length, 'earlier import')} no longer in your calendar: ${esc(r.gone.slice(0, 3).map(t => t.t).join(', '))}${r.gone.length > 3 ? '…' : ''}</label>` : ''}
    ${r.add.length || r.gone.length ? btn(r.add.length ? `Add ${plural(r.add.length, 'event')}` : 'Update my planner', 'caladd', {}, 'main') : '<p>Everything is up to date.</p>'}`;
}
const CALACTS = {
  cal: () => openCal(),
  calpaste: async () => { try { C.text = await navigator.clipboard.readText(); if (!$('#caltext')) return; $('#caltext').value = C.text; C.text.trim() ? showCal() : toast('Nothing was copied yet. Run the Shortcut first.'); } catch { $('#caltext')?.focus(); toast('Press and hold in the box, then tap Paste.'); } },
  caladd: () => {
    const { add, gone } = C.r, rm = $('#calgone')?.checked ? gone : [], made = add.map((v, i) => put({ k: 'task', ...v, c: palette().find(p => p.id === 'lilac')?.id || palette()[0].id, done: false, cal: calKey(v), at: Date.now() + i })); rm.forEach(t => del(t.id, 1)); closeDlg();
    toast([made.length && `Added ${plural(made.length, 'event')}`, rm.length && `removed ${rm.length}`].filter(Boolean).join(', ') + '.' || 'Nothing changed.', 'Undo', () => { made.forEach(t => del(t.id, 1)); rm.forEach(put); });
  },
  calweek: () => { const wk = week(S.ui.day || today()); sendCal(all('task').filter(t => wk.includes(t.d) && !t.cal && !t.done && (t.s || !t.td)).map(calEvent)); },
  calone: o => sendCal([calEvent(get(o.id))]),
  // From an open form: save it first, then offer the calendar file.
  calform: async (o, el) => { const f = el.form, r = F.kind === 'routine' || F.kind === 'habit', d = f.elements[F.kind === 'watering' ? 'wa' : r ? 's' : F.kind === 'trip' ? 'from' : 'd']; if (!f.reportValidity()) return; if (!d.value) { toast(r ? 'Pick a time first.' : 'Pick a day first.'); return d.focus(); } const id = await saveForm(f); if (id) setTimeout(() => sendCal(eventsOf(id)), 60); },
  calshare: () => navigator.share({ files: [C.file()] }).catch(e => { if (e?.name !== 'AbortError') toast('Sharing did not work here.'); }),
  calsave: async () => { try { await S.dl.save({ filename: 'planner.ics', data: new Blob([icsText(C.list)], { type: 'text/calendar' }) }); } catch { toast('The file was not saved.'); } },
};
