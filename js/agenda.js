// Calendar: events and content together, with the planner's own tasks in grey.
const KIND = { going: ['Going', 'ticket'], maybe: ['Maybe', 'star'], dl: ['Book by', 'hourglass'], film: ['Filming day', 'film'], post: ['Post', 'send'], task: ['My tasks', 'check'] };
function calItems(a, z, f = 'all') {
  const o = [], add = (ty, id, d, t, x = {}) => { if (d && d >= a && d <= z) o.push({ ty, id, d, t, s: '', ...x }); };
  if (f !== 'content') for (const e of evs()) {
    if (e.st === 'going') { add('going', e.id, goDay(e), e.t, { s: e.s || '', done: e.done, sub: e.city || '' }); }
    if (e.st === 'maybe' && e.d && !over(e)) add('maybe', e.id, e.d < today() && lastDay(e) >= today() ? today() : e.d, e.t, { sub: [e.e && e.e !== e.d ? 'until ' + fmt(e.e) : '', e.city].filter(Boolean).join(', ') });
    if (e.dl && e.dl >= today() && (e.st === 'maybe' || e.st === 'going' && !linked(e.id, 'ticket').some(t => t.done))) add('dl', e.id, e.dl, e.t);
  }
  if (f !== 'events') for (const p of plannedPosts()) { add('post', p.id, p.d, p.t, { s: p.tm || '', done: p.stage === 'posted', sub: STAGE[p.stage] || 'Idea', w: 'd' }); if (p.stage !== 'posted' && !['edit', 'ready'].includes(p.stage)) add('film', p.id, p.fd, p.t, { w: 'fd' }); }
  if (f === 'all') for (const t of all('task')) if (t.r !== 'visit') add('task', t.id, t.d, t.t, { s: t.s || '', done: t.done });
  const ord = Object.keys(KIND); return o.sort(by(x => x.d + (x.ty === 'task' ? '9' : '0') + (x.s || '~') + ord.indexOf(x.ty)));
}
// ---------- Warnings ----------
function calWarn(a, z) {
  const t = today(), out = [], from = a < t ? t : a, I = calItems(from, z), N = x => `“${x.t}”`, dd = d => fmt(d, { weekday: 'long', day: 'numeric', month: 'long' });
  for (const d of [...new Set(I.map(x => x.d))]) {
    const on = I.filter(x => x.d === d && !x.done), g = on.filter(x => x.ty === 'going'), fi = on.filter(x => x.ty === 'film'), po = on.filter(x => x.ty === 'post');
    if (g.length > 1) out.push(`${dd(d)}: you’re going to ${g.map(N).join(' and ')} on the same day.`);
    for (const e of g) { for (const p of fi) if (get(p.id).ev !== e.id) out.push(`${dd(d)}: you planned to film ${N(p)} on the day of ${N(e)}.`);
      if (e.s) for (const k of on.filter(x => x.ty === 'task' && x.s && get(x.id).ev !== e.id)) { const b = mins(k.s), c = get(k.id).e ? mins(get(k.id).e) : b + 60; if (b < mins(e.s) + 180 && c > mins(e.s)) out.push(`${dd(d)}: ${N(e)} overlaps with ${N(k)} at ${k.s}.`); } }
    if (po.length > 1) out.push(`${dd(d)}: two posts on the same day, ${po.map(N).join(' and ')}.`);
  }
  const none = []; for (let m = monday(from); m <= z; m = plus(m, 7)) { const n = weekLoad(m); if (n > WEEKMAX) out.push(`${range(m, plus(m, 6))}: ${n} posts planned, more than ${WEEKMAX}.`); if (!n && m <= plus(t, 28)) none.push(range(m, plus(m, 6))); }
  if (none.length) out.push(`No posts planned for ${none.join(', ')}.`);
  return out;
}
const calView = () => S.ui.calv || (S.ui.narrow ? 'list' : 'month');
function calRange() {
  const v = calView(), d = S.ui.cald || today(); if (v === 'week') return [monday(d), plus(monday(d), 6)];
  if (v === 'list') return [d, plus(d, 41)];
  const f = d.slice(0, 7) + '-01', e = plus(iso(new Date(D(f).getFullYear(), D(f).getMonth() + 1, 1)), -1); return [monday(f), plus(monday(e), 6)];
}
const tag = (x, big) => `<div class="ci ${x.ty} ${x.done ? 'done' : ''}" ${x.w && !S.ui.narrow ? `draggable="true" data-id="${x.w}|${esc(x.id)}"` : ''}><button type="button" class="t" data-a="calopen" data-id="${esc(x.id)}" data-ty="${x.ty}" aria-label="${esc([KIND[x.ty][0], x.t, x.s, x.sub].filter(Boolean).join(', '))}">${ic(KIND[x.ty][1])}<span>${x.s ? `<time>${esc(x.s)}</time> ` : ''}${x.ty === 'dl' ? 'Book by: ' : x.ty === 'film' ? 'Film: ' : ''}${esc(x.t)}${big && x.sub ? `<small>${esc(x.sub)}</small>` : x.ty === 'post' ? `<small>${esc(x.sub)}</small>` : ''}</span></button>${big && x.w && !x.done ? btn('Move', 'calmove', { id: x.id, w: x.w }, 'ghost') : ''}</div>`;
function calendarPage() {
  const v = calView(), [a, z] = calRange(), f = S.ui.calf || 'all', I = calItems(a, z, f), on = d => I.filter(x => x.d === d), t = today(), cur = S.ui.cald || t, W = calWarn(a, z);
  const label = v === 'month' ? fmt(cur.slice(0, 7) + '-01', { month: 'long', year: 'numeric' }) : range(a, z), isNow = v === 'month' ? cur.slice(0, 7) === t.slice(0, 7) : v === 'week' ? a === monday(t) : cur === t;
  let body;
  if (v === 'list') { const ds = [...new Set(I.map(x => x.d))]; body = ds.map(d => `<section class="ld ${d === t ? 'now' : ''}"><h3>${d === t ? 'Today, ' : d === plus(t, 1) ? 'Tomorrow, ' : ''}${esc(long(d))}</h3>${on(d).map(x => tag(x, 1)).join('')}</section>`).join('') || empty('Nothing in these weeks yet.'); body = `<div class="card cl">${body}</div>`; }
  else if (v === 'week') body = `<div class="week">${week(cur).map((d, i) => `<section class="day ${d === t ? 'now' : ''}" data-drop="${d}"><div class="dh"><b>${WD[i]}</b><span>${D(d).getDate()}</span></div>${on(d).map(x => tag(x, S.ui.narrow)).join('')}</section>`).join('')}</div>`;
  else { const ds = []; for (let d = a; d <= z; d = plus(d, 1)) ds.push(d); const sel = S.ui.calsel && S.ui.calsel >= a && S.ui.calsel <= z ? S.ui.calsel : cur.slice(0, 7) === t.slice(0, 7) ? t : cur.slice(0, 7) + '-01', m = cur.slice(0, 7);
    body = `<div class="mo" role="group" aria-label="${esc(label)}">${WD.map(x => `<b>${x}</b>`).join('')}${ds.map(d => { const l = on(d), n = S.ui.narrow ? 4 : 4; return `<div class="mc ${d.startsWith(m) ? '' : 'out'} ${d === t ? 'now' : ''} ${d === sel ? 'sel' : ''}" data-drop="${d}"><button type="button" class="mn" data-a="calsel" data-d="${d}" aria-label="${esc(long(d))}, ${plural(l.length, 'item')}">${D(d).getDate()}</button>${S.ui.narrow ? `<span class="mi">${l.slice(0, n).map(x => `<i class="${x.ty}">${ic(KIND[x.ty][1])}</i>`).join('')}</span>` : l.slice(0, n).map(x => tag(x)).join('') + (l.length > n ? btn(`${l.length - n} more`, 'calsel', { d }, 'ghost') : '')}</div>`; }).join('')}</div>${card(esc(long(sel)), on(sel).map(x => tag(x, 1)).join('') || '<p class="soft">Nothing on this day.</p>', '', 'gapt')}`; }
  return title('Calendar', 'Your events and content together.', `<div class="acts">${btn(ic('week') + 'Apple Calendar', 'calout')}${btn(ic('plus') + 'Post', 'new', { kind: 'post' })}${btn(ic('plus') + 'Event', 'new', { kind: 'ev' })}</div>`) + `<div class="bar2">${pager(label, 'calgo', isNow)}${chips([['month', 'Month'], ['week', 'Week'], ['list', 'List']], v, 'calv')}</div>${chips([['all', 'Everything'], ['events', 'Events'], ['content', 'Content']], f, 'calf')}
  ${W.length ? `<details class="warns" ${W.length < 4 ? 'open' : ''}><summary>${ic('hourglass')}${plural(W.length, 'thing')} to look at</summary><ul>${W.slice(0, 12).map(x => `<li>${esc(x)}</li>`).join('')}</ul></details>` : ''}<p class="leg">${Object.entries(KIND).filter(([k]) => f === 'all' || (f === 'events' ? ['going', 'maybe', 'dl'] : ['film', 'post']).includes(k)).map(([k, [l, i]]) => `<span><i class="${k}">${ic(i)}</i>${l}</span>`).join('')}</p>${body}`;
}
function movePost(id, w, d) {
  const p = get(id), old = { d: p.d, fd: p.fd || '' }, f = { [w]: d }; if (p.stage === 'posted') return toast('This one is already posted.');
  if (w === 'd' && p.fd && p.fd > d) f.fd = filmDay(d); if (w === 'fd' && d > p.d) return toast('Film before the day you post.'); if (old[w] === d) return;
  patch(id, f); toast(`${w === 'd' ? 'Post' : 'Filming day'} set for ${fmt(d, { weekday: 'long', day: 'numeric', month: 'long' })}.`, 'Undo', () => patch(id, old));
}
// Something was dropped on a day. Only posts and filming days can be moved this way.
function calDrop(key, d) { const [w, id] = key.split('|'); if (d && (w === 'd' || w === 'fd') && get(id)?.k === 'post') movePost(id, w, d); }
const AGENDAACTS = {
  calv: o => { S.ui.calv = o.v; render(); }, calf: o => { S.ui.calf = o.v; render(); }, calsel: o => { S.ui.calsel = o.d; render(); },
  calgo: o => { const v = calView(), d = S.ui.cald || today(); S.ui.calsel = null; S.ui.cald = !+o.v ? null : v === 'month' ? iso(new Date(D(d).getFullYear(), D(d).getMonth() + +o.v, 1)) : plus(d, (v === 'week' ? 7 : 42) * o.v); if (v === 'month' && S.ui.cald?.slice(0, 7) === today().slice(0, 7)) S.ui.cald = null; render(); },
  calopen: o => o.ty === 'task' ? ACTS.edit(o) : o.ty === 'post' || o.ty === 'film' ? openPost(o.id) : openEvent(o.id),
  calmove: o => { const p = get(o.id); openDlg(`<form class="sheet" data-f="calmove" data-id="${esc(o.id)}" data-w="${esc(o.w)}"><header><h2 id="dlgt">${o.w === 'd' ? 'Move this post' : p.fd ? 'Move the filming day' : 'Add a filming day'}</h2>${icb('x', 'Close', 'close')}</header><p>${esc(p.t)}</p><div class="fld"><label for="mvd">New day</label><input id="mvd" name="d" type="date" required value="${esc(p[o.w] || (o.w === 'fd' && p.d ? filmDay(p.d) : '') || today())}"></div><footer><button class="b main">Save</button></footer></form>`); },
  calout: () => { const [a, z] = calRange(), I = calItems(a < today() ? today() : a, z, S.ui.calf || 'all'), l = I.filter(x => x.ty !== 'task' && x.ty !== 'maybe').map(x => x.ty === 'going' ? evCal(get(x.id)) : x.ty === 'dl' ? { id: x.id + '-dl', t: 'Book by: ' + x.t, d: x.d, s: '', al: '1440' } : postCal(get(x.id)).find(c => c.d === x.d && (x.ty === 'film') === c.id.endsWith('-film'))).filter(Boolean); l.length ? sendCal(l) : toast('There are no events or posts to add in this period.'); },
};
const AGENDASUBMIT = { calmove: (o, t, el) => { const d = new FormData(el).get('d'); closeDlg(); movePost(o.id, o.w, d); } };
// ---------- Home ----------
function soonCard() {
  const t = today(), I = calItems(t, plus(t, 6)).filter(x => x.ty !== 'task' && !x.done), n = waiting().length, f = openFollow(); if (!I.length && !n && !f.length && !get('evset')) return '';
  return card('Next 7 days', `${I.slice(0, 6).map(x => `<div class="soon"><small>${x.d === t ? 'Today' : fmt(x.d, { weekday: 'short', day: 'numeric' })}</small>${tag(x)}</div>`).join('') || '<p class="soft">No events or posts.</p>'}${n ? `<a class="wait2" href="#events">${ic('events')}<span><b>${plural(n, 'event')}</b> waiting for your choice</span>${ic('right')}</a>` : ''}${f.length ? `<h3 class="fuh">Open follow-ups</h3>${f.slice(0, 4).map(followRow).join('')}` : ''}`, btn('Calendar', 'goto', { p: 'calendar' }, 'ghost'), 'soonc');
}
