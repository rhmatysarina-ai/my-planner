// Training: a plan in phases, what was done each day, and progress.
// The plan lives in one document ('training'). Each workout is its own document ('tlog-DATE') holding a copy of
// what was planned, so later changes to the plan never touch it.
const MUSCLES = ['Glutes', 'Hamstrings', 'Quads', 'Calves', 'Back', 'Chest', 'Shoulders', 'Biceps', 'Triceps', 'Core', 'Cardio'];
const TYPES = [['w', 'Weight and reps'], ['bw', 'Reps only'], ['time', 'Seconds'], ['cardio', 'Cardio, in minutes']];
FORMS.exer = ['exercise', [['t', 'Exercise', 'text', 1], ['m', 'Main muscle group', 'select', MUSCLES], ['ty', 'What you log', 'select', TYPES], ['side', 'Reps are per', 'select', [['', 'Set'], ['leg', 'Leg'], ['arm', 'Arm'], ['side', 'Side']]], ['inc', 'Smallest weight increase (kg)', 'number']]];

const T = () => get('training');
const copy = o => JSON.parse(JSON.stringify(o));
const REST = () => ({ t: 'Rest', rest: true, note: '', ex: [] });
const phases = () => T()?.phases || [];
// A phase runs until the next one starts. After the last one ends, the first phase's workouts carry on until the person decides.
function phaseOn(d) {
  const l = phases(), p = l.filter(x => x.from <= d).at(-1); if (!p) return null;
  return p === l.at(-1) && p.to && d > p.to ? { id: 'next', n: 'Phase ' + (l.length + 1), from: plus(p.to, 1), to: '', base: l[0].id, def: p.def, days: {}, auto: true } : p;
}
function dayIn(ph, w, d) {
  const v = (ph.days?.[w] || []).filter(x => x.from <= d).at(-1); if (v) return v.day;
  const b = ph.base && phases().find(x => x.id === ph.base); if (!b) return REST();
  const day = copy(dayIn(b, w, '9999')); if (day.rest) return day;
  if (ph.sets) day.ex.forEach(e => { if (exOf(e.x).ty !== 'cardio') e.s = ph.sets; });
  if (ph.walk) day.ex = [...day.ex.filter(e => exOf(e.x).ty !== 'cardio'), copy(ph.walk)];
  return day;
}
const planFor = d => { const ph = phaseOn(d); return !ph ? null : T().over?.[d] || dayIn(ph, wd(d), d); };
const exOf = id => get(id) || { t: 'Exercise', m: '', ty: 'w' };
const logOf = d => get('tlog-' + d);
const closed = l => !!l && (!!l.fin || l.d < today());
const doneSets = e => (e.sets || []).filter(Boolean);
const logs = () => all('tlog').sort(by(l => l.d));
const isCardio = e => e.ty === 'cardio';

// ---------- Changing the plan ----------
// change is a function that takes a day and returns the new one. scope: 'day' or 'on' (from now on).
function changeDay(d, change, scope) {
  const t = T(), ph = phaseOn(d), w = wd(d), f = {};
  if (scope === 'day') f.over = { [d]: change(copy(planFor(d))) };
  else {
    const from = closed(logOf(d)) ? plus(d, 1) : d, p = copy(ph), old = p.days?.[w] || [], base = copy(dayIn(ph, w, d));
    p.days = { ...p.days, [w]: [...old.filter(v => v.from < from), { from, day: change(base) }, ...old.filter(v => v.from > from).map(v => ({ from: v.from, day: change(copy(v.day)) }))] };
    f.phases = t.phases.some(x => x.id === p.id) ? t.phases.map(x => x.id === p.id ? p : x) : [...t.phases, p];
    if (t.over?.[d]) f.over = { [d]: closed(logOf(d)) ? t.over[d] : change(copy(t.over[d])) };
  }
  patch('training', f); syncLog(d);
}
// A workout in progress follows the plan, but sets already logged always stay.
function syncLog(d) {
  const l = logOf(d); if (!l || closed(l)) return;
  const day = planFor(d), ex = day.ex.map(p => { const o = l.ex.find(e => e.x === p.x); return o ? { ...o, plan: p } : logEx(p); });
  for (const o of l.ex) if (doneSets(o).length && !ex.some(e => e.x === o.x)) ex.push(o);
  patch(l.id, { t: day.t, plan: day, ex });
}
const logEx = p => { const x = exOf(p.x); return { x: p.x, t: x.t, m: x.m, ty: x.ty, side: x.side || '', met: x.met || null, plan: p, sets: [] }; };
function openLog(d) {
  const l = logOf(d); if (l) return l;
  const day = planFor(d);
  return put({ id: 'tlog-' + d, k: 'tlog', d, t: day.t, ph: phaseOn(d).n, plan: copy(day), ex: day.ex.map(logEx), note: '', pain: null, kg: bodyKg(d) });
}

// ---------- Results and suggestions ----------
const kgs = n => String(Math.round(num(n) * 100) / 100);
const resultText = e => {
  const s = doneSets(e); if (e.ty === 'cardio') return `${sum(s, x => x.r)} min`; if (e.ty === 'time') return s.map(x => x.r).join(', ') + ' sec'; if (e.ty === 'bw') return s.map(x => x.r).join(', ') + ' reps';
  return s.every(x => x.w === s[0].w) ? `${kgs(s[0].w)} kg × ${s.map(x => x.r).join(', ')}` : s.map(x => `${kgs(x.w)} kg × ${x.r}`).join(', ');
};
const past = (x, d) => logs().filter(l => l.d < d).reverse().map(l => ({ l, e: l.ex.find(e => e.x === x && doneSets(e).length) })).filter(r => r.e);
const lastPain = d => logs().filter(l => l.d <= d && l.pain != null).at(-1)?.pain ?? 0;
const minKg = e => Math.min(...doneSets(e).map(s => num(s.w)));
// Every planned set reached the top reps last time this rep range came up: offer the smallest step up. Never with pain of 4 or more.
function suggestion(p, d) {
  const x = exOf(p.x); if (x.ty !== 'w' || lastPain(d) >= 4) return null;
  const r = past(p.x, d), src = r.find(q => q.e.plan.b === p.b); if (!src || num(src.l.pain) >= 4) return null;
  const s = doneSets(src.e); if (s.length < src.e.plan.s || !s.every(q => q.r >= src.e.plan.b)) return null;
  const from = minKg(src.e), to = Math.round((from + (num(x.inc) || 2.5)) * 100) / 100;
  if ((p.w != null && p.w >= to) || minKg(r[0].e) >= to || T().no?.[p.x] === src.l.d) return null;
  return { from, to, d: src.l.d };
}
// Rough energy use from standard activity values (MET). Shown as information, never added to food targets.
const workKcal = l => l?.kg ? Math.round(sum(l.ex, e => { const s = doneSets(e), min = isCardio(e) ? sum(s, x => x.r) : s.length * (40 + (e.plan.r || 60)) / 60; return (e.met || (isCardio(e) ? 4 : 3.5)) * l.kg * min / 60; }) / 10) * 10 : 0;
function stats(d) {
  const l = logOf(d), day = l ? l.plan : planFor(d) || REST(), ty = p => l?.ex.find(e => e.x === p.x)?.ty || exOf(p.x).ty;
  const o = { l, day, rest: day.rest, sets: 0, min: 0, ds: l ? sum(l.ex.filter(e => !isCardio(e)), e => doneSets(e).length) : 0, dm: l ? sum(l.ex.filter(isCardio), e => sum(doneSets(e), s => s.r)) : 0 };
  if (!day.rest) for (const p of day.ex) ty(p) === 'cardio' ? o.min += num(p.a) : o.sets += num(p.s);
  o.any = o.ds + o.dm > 0; o.full = o.any && o.ds >= o.sets && o.dm >= o.min; return o;
}

// ---------- Page ----------
const target = p => { const x = exOf(p.x), r = p.b && p.b !== p.a ? `${p.a}–${p.b}` : p.a; return x.ty === 'cardio' ? (p.a ? r + ' min' : 'As long as you like') : `${p.s} × ${r}${x.ty === 'time' ? ' sec' : ''}${x.side ? ' per ' + x.side : ''}${p.w != null ? ` · ${kgs(p.w)} kg` : ''}${p.r ? ` · rest ${p.r} sec` : ''}`; };
const painName = () => T()?.pain || 'Pain';
const setupFile = (cls = '') => `<label class="b file ${cls}">${ic('down')}Load my setup file<input type="file" accept=".json,application/json" data-c="restore"></label>`;
function trainPage() {
  const v = S.ui.tv || 'day', d = S.ui.tday || today();
  if (!T()) return title('Training', 'Your plan, what you did, and how it adds up.') + empty('Load your private setup file, or build a plan from scratch.', `<div class="acts">${setupFile('main')}${btn('Start with an empty plan', 'tblank')}</div>`);
  const ph = phaseOn(d), now = phaseOn(today()), wk = week(d);
  const ended = now?.auto ? card('Your plan has ended', `<p>What would you like next? Until you choose, you see the workouts from ${esc(phases()[0].n)} and your food target stays as it is.</p><div class="acts">${btn('Choose what’s next', 'tnext', {}, 'main')}</div>`) : '';
  const head = title('Training', ph ? esc(ph.n) + (ph.to ? `, until ${fmt(ph.to, { day: 'numeric', month: 'long' })}` : '') : `Your plan starts on ${long(phases()[0].from)}.`, `<div class="acts">${btn(ic('swap') + 'Swap everywhere', 'teach')}${btn(ic('prefs') + 'Phases and dates', 'tphases')}</div>`) + `<div class="tmsg">${ended}</div>` + `<div class="bar2">${v === 'prog' ? '<span></span>' : pager(v === 'day' ? (d === today() ? 'Today' : fmt(d, { weekday: 'long', day: 'numeric', month: 'short' })) : range(wk[0], wk[6]), 'tmove', v === 'day' ? d === today() : wk.includes(today()))}${chips([['day', 'Day'], ['week', 'Week'], ['prog', 'Progress']], v, 'tview')}</div>`;
  return head + (v === 'day' ? trainDay(d, ph) : v === 'week' ? trainWeek(wk) : trainProgress());
}
const fasting = d => { const p = phaseOn(d); return !!p?.fast && T().fast?.[d] !== false; };
// With a location, iftar and suhoor follow the prayer times; a time typed for a day wins on that day only.
const fastTimes = d => { const l = T()?.times || [], t = prayerTimes(d); return t ? l.find(x => x.d === d) || { i: clock(t.m), s: clock(t.f) } : l.filter(x => x.d <= d).at(-1) || { i: '', s: '' }; };
const fastBox = d => { if (!phaseOn(d)?.fast) return ''; const f = fasting(d), t = fastTimes(d); return card('', `<div class="fast"><div class="chips">${[[1, 'Fasting'], [0, 'Not fasting']].map(([v, l]) => `<button type="button" class="chip" aria-pressed="${f === !!v}" data-a="tfast" data-d="${d}" data-v="${v}">${l}</button>`).join('')}</div>
  <div class="fld"><label for="ft-s-${d}">Suhoor ends</label><input type="time" id="ft-s-${d}" value="${esc(t.s)}" data-c="ttime" data-d="${d}" data-k="s"></div><div class="fld"><label for="ft-i-${d}">Iftar</label><input type="time" id="ft-i-${d}" value="${esc(t.i)}" data-c="ttime" data-d="${d}" data-k="i"></div></div><p class="hint">${hasPlace() ? 'From your prayer times. Changing one here counts for this day only.' : 'Times carry on to the next days until you change them.'}</p>`); };

function trainDay(d, ph) {
  if (!ph) return empty('Nothing is planned before your first phase.', btn('Go to the first day', 'tgo', { d: phases()[0].from }));
  const s = stats(d), l = s.l, shut = closed(l), fix = S.ui.tfix === d, day = s.day, future = d > today(), can = !future && (!shut || fix), list = l ? l.ex : day.ex.map(logEx), kcal = workKcal(l);
  const tools = `<div class="acts">${shut && !fix ? btn(ic('edit') + 'Correct this workout', 'tfix', { d }, 'ghost') : ''}${btn(ic('edit') + 'Change the plan', 'tedit', { d })}${!shut && d >= today() ? btn(ic('swap') + 'Move this day', 'tmoveday', { d }) : ''}</div>`;
  return fastBox(d) + `<section class="card tday"><header><h2>${esc(day.t)}</h2>${pill(day.rest && !s.any ? 'Rest' : s.full ? 'Done' : shut ? 'Finished' : s.any ? 'In progress' : future ? 'Planned' : d < today() ? 'Not logged' : 'To do', s.full ? 'green' : s.any ? 'blue' : '')}</header>
    ${day.note ? `<p class="soft">${esc(day.note)}</p>` : ''}${s.sets ? bar(pct(s.ds, s.sets), '', `${s.ds} of ${s.sets} sets done`) : ''}<p class="soft">${[s.sets || s.ds ? `${s.ds} of ${s.sets} sets` : '', s.min || s.dm ? `${s.dm} of ${s.min} min cardio` : ''].filter(Boolean).join(' · ')}${T().over?.[d] && !l ? ' · changed for this day only' : ''}</p>${tools}</section>
    ${future ? '<p class="hint">You can log this workout on the day itself.</p>' : ''}
    <div class="exs">${list.map(e => exCard(e, d, can, shut)).join('') || (day.rest ? '' : empty('No exercises yet.', btn('Add exercises', 'tedit', { d }, 'main')))}</div>
    ${can && (list.length || l) ? card('How it went', `<div class="flds"><div class="fld"><label for="tp-${d}">${esc(painName())} (0 to 10)</label><select id="tp-${d}" data-c="tpain" data-d="${d}">${opts([['', 'Not filled in'], ...Array.from({ length: 11 }, (_, i) => [i, i === 0 ? '0, none' : i === 10 ? '10, worst' : i])], l?.pain)}</select></div><div class="fld wide"><label for="tn-${d}">Notes</label><textarea id="tn-${d}" rows="2" data-c="tnote" data-d="${d}">${esc(l?.note)}</textarea></div></div>
      ${num(l?.pain) >= 4 ? `<p class="hint">No weight increases are suggested while ${esc(painName().toLowerCase())} is 4 or more. If it stays or gets worse, have it looked at.</p>` : ''}<div class="acts">${btn(shut ? 'Done correcting' : 'Finish workout', shut ? 'tfix' : 'tfin', { d: shut ? '' : d }, 'main')}</div>`, '', 'tend')
      : l ? card('How it went', `<p>${esc(painName())}: ${l.pain ?? 'not filled in'}</p>${l.note ? `<p>${esc(l.note)}</p>` : ''}`, '', 'tend') : ''}
    ${kcal ? `<p class="hint">Workout energy: about ${r0(kcal)} kcal (estimate). It’s already part of your activity factor, so it isn’t added to your food target.</p>` : ''}`;
}
function exCard(e, d, can, shut) {
  const p = e.plan, r = past(e.x, d)[0], sg = !shut && d >= today() ? suggestion(p, d) : null, n = Math.max(isCardio(e) ? 1 : num(p.s) + num(e.extra), (e.sets || []).length), w = e.ty === 'w', alt = !shut && d >= today() && !doneSets(e).length ? (exOf(e.x).alt || []).filter(a => get(a) && !planFor(d).ex.some(q => q.x === a)) : [];
  const last = r && doneSets(r.e), unit = isCardio(e) ? 'min' : e.ty === 'time' ? 'sec' : 'reps';
  const rowOf = j => {
    const s = e.sets?.[j], id = `ts-${d}-${e.x}-${j}-`, a = { d, x: e.x, j }, pw = p.w ?? last?.[Math.min(j, last.length - 1)]?.w, pr = last?.[Math.min(j, last.length - 1)]?.r ?? (isCardio(e) ? p.a : '');
    const inp = (k, name, v, ph) => `<input id="${id}${k}" data-c="tset"${data({ ...a, f: k })} inputmode="decimal" value="${esc(v ?? '')}" placeholder="${esc(ph ?? '')}" aria-label="${esc(`${e.t}, set ${j + 1}, ${name}`)}" autocomplete="off">`;
    return `<div class="set ${w ? '' : 'nw'} ${s ? 'on' : ''}"><b>${j + 1}</b>${w ? inp('w', 'kilos', s ? kgs(s.w) : '', pw == null ? '' : kgs(pw)) : ''}${inp('r', unit, s?.r, pr)}${inp('e', 'effort 1 to 10', s?.e, '')}${ck(!!s, `Set ${j + 1} done`, 'tset', a)}</div>`;
  };
  return `<section class="card ex"><header><h2>${esc(e.t)}</h2>${pill(e.m)}</header><p class="soft">${esc(target(p))}</p><p class="last">${r ? `Last time, ${fmt(r.l.d)}: <b>${esc(resultText(r.e))}</b>` : 'No earlier result yet.'}</p>
    ${sg ? `<div class="sug"><p>You reached ${p.b} reps on every set on ${fmt(sg.d)}. Try <b>${kgs(sg.to)} kg</b> instead of ${kgs(sg.from)} kg?</p><div class="acts">${btn('This day only', 'tsug', { d, x: e.x, w: sg.to, v: 'day' })}${btn('From now on', 'tsug', { d, x: e.x, w: sg.to, v: 'on' })}${btn(`Keep ${kgs(sg.from)} kg`, 'tkeep', { x: e.x, d: sg.d }, 'ghost')}</div></div>` : ''}
    ${can ? `<div class="set ${w ? '' : 'nw'} sh"><span>Set</span>${w ? '<span>kg</span>' : ''}<span>${unit}</span><span>Effort</span><span>Done</span></div>${Array.from({ length: n }, (_, j) => rowOf(j)).join('')}${isCardio(e) ? '' : btn(ic('plus') + 'Extra set', 'textra', { d, x: e.x }, 'ghost')}
      <input id="te-${d}-${e.x}" data-c="texnote" data-d="${d}" data-x="${esc(e.x)}" value="${esc(e.note || '')}" placeholder="Note for this exercise" aria-label="Note for ${esc(e.t)}" autocomplete="off">` : shut ? `<p>${doneSets(e).length ? `Done: <b>${esc(resultText(e))}</b>${doneSets(e).some(s => s.e) ? ` <small>effort ${doneSets(e).map(s => s.e || '–').join(', ')}</small>` : ''}` : 'Not done'}</p>${e.note ? `<p class="soft">${esc(e.note)}</p>` : ''}` : ''}
    ${alt.map(a => btn(ic('swap') + `Use ${esc(exOf(a).t)} instead`, 'talt', { d, x: e.x, to: a }, 'ghost')).join('')}</section>`;
}
function trainWeek(wk) {
  const l = wk.map(stats), on = l.filter(s => !s.rest), t = k => sum(l, s => s[k]);
  return `<dl class="stats card"><div><dt>Workouts</dt><dd>${on.filter(s => s.any).length}<small> of ${on.length} planned</small></dd></div><div><dt>Sets</dt><dd>${t('ds')}<small> of ${t('sets')} planned</small></dd></div><div><dt>Cardio</dt><dd>${t('dm')}<small> of ${t('min')} min planned</small></dd></div></dl>
  <div class="stack wkl">${wk.map((d, i) => { const s = l[i], plan = [s.sets ? s.sets + ' sets' : '', s.min ? s.min + ' min cardio' : ''].filter(Boolean).join(', '), did = [s.ds ? s.ds + ' sets' : '', s.dm ? s.dm + ' min cardio' : ''].filter(Boolean).join(', ');
    return `<button type="button" class="card twd ${d === today() ? 'now' : ''}" data-a="tgo" data-d="${d}"><span class="dd"><b>${WD[i]}</b><small>${fmt(d)}</small></span><span class="t"><b>${phaseOn(d) ? esc(s.day.t) : 'No plan yet'}</b><small>Planned: ${s.rest ? 'rest' + (s.day.note ? ', ' + esc(s.day.note.toLowerCase()) : '') : plan || 'nothing'}</small><small>Completed: ${did || (d > today() ? 'not yet' : 'nothing logged')}</small>${s.sets ? bar(pct(s.ds, s.sets), 'thin', `${s.ds} of ${s.sets} sets`) : ''}</span>${pill(s.full ? 'Done' : s.any ? 'Partly' : s.rest ? 'Rest' : '', s.full ? 'green' : s.any ? 'blue' : '')}</button>`; }).join('')}</div>`;
}

// ---------- Charts ----------
// One series over time. Points carry a tooltip; the same numbers are in a table below.
function lineChart(pts, unit, name) {
  if (!pts.length) return '<p class="soft">Nothing logged yet.</p>';
  const W = 340, H = 170, L = 34, R = 44, B = 24, vs = pts.map(p => p.v), lo0 = Math.min(...vs), hi0 = Math.max(...vs), span = Math.max(hi0 - lo0, 1), step = [.5, 1, 2, 2.5, 5, 10, 20, 25, 50, 100, 200, 500].find(s => span / s <= 3) || 1000;
  let lo = Math.max(0, Math.floor(lo0 / step) * step), hi = Math.ceil(hi0 / step) * step; if (hi === lo) { hi += step; lo = Math.max(0, lo - step); }
  const n = days(pts[0].d, pts.at(-1).d), x = p => n ? L + 8 + days(pts[0].d, p.d) / n * (W - L - R - 8) : (W - R + L) / 2, y = v => 10 + (hi - v) / (hi - lo) * (H - B - 10), ticks = []; for (let v = lo; v <= hi + 1e-9; v += step) ticks.push(v);
  const e = pts.at(-1), dense = pts.length > 24;
  return `<svg class="lc" viewBox="0 0 ${W} ${H}" role="group" aria-label="${esc(name)}">${ticks.map(v => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="gr"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${kgs(v)}</text>`).join('')}
    ${pts.length > 1 ? `<path d="M${pts.map(p => `${x(p).toFixed(1)} ${y(p.v).toFixed(1)}`).join('L')}" class="ln"/>` : ''}${pts.map(p => `<g tabindex="0" role="img" data-tip="${esc(p.tip)}" aria-label="${esc(p.tip)}"><circle cx="${x(p)}" cy="${y(p.v)}" r="12" fill="transparent"/><circle cx="${x(p)}" cy="${y(p.v)}" r="${dense && p !== e ? 2 : 4}" class="pt"/></g>`).join('')}
    <text x="${x(e) + 8}" y="${y(e.v) + 4}" class="end">${kgs(e.v)}</text><text x="${n ? L + 8 : x(e)}" y="${H - 5}" text-anchor="${n ? 'start' : 'middle'}">${fmt(pts[0].d)}</text>${n ? `<text x="${W - R}" y="${H - 5}" text-anchor="end">${fmt(e.d)}</text>` : ''}</svg>`;
}
const table = (head, rows) => rows.length ? `<details><summary>Show as a table</summary><div class="scroll"><table class="tb1"><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table></div></details>` : '';
function muscleSets(wk) {
  const o = {}, add = (m, k, n) => { (o[m || 'Other'] ||= { p: 0, d: 0 })[k] += n; };
  for (const d of wk) { const s = stats(d); if (!s.day.rest) for (const p of s.day.ex) { const e = s.l?.ex.find(q => q.x === p.x) || exOf(p.x); if (!isCardio(e)) add(e.m, 'p', num(p.s)); } for (const e of s.l?.ex || []) if (!isCardio(e) && doneSets(e).length) add(e.m, 'd', doneSets(e).length); }
  return Object.entries(o).filter(([, v]) => v.p + v.d).sort(by(([m]) => (MUSCLES.indexOf(m) + 100) % 100));
}
function trainProgress() {
  const L = logs(), xs = all('exer').sort(by(x => x.t.toLowerCase())), has = xs.filter(x => !isCardio(x) && L.some(l => l.ex.some(e => e.x === x.id && doneSets(e).length))), x = has.find(q => q.id === S.ui.tx) || has[0];
  const wk = week(S.ui.tday || today()), ms = muscleSets(wk), max = Math.max(1, ...ms.map(([, v]) => Math.max(v.p, v.d)));
  const H = x ? L.map(l => ({ d: l.d, e: l.ex.find(e => e.x === x.id && doneSets(e).length) })).filter(r => r.e) : [], avg = e => Math.round(sum(doneSets(e), s => s.r) / doneSets(e).length * 10) / 10, top = e => Math.max(...doneSets(e).map(s => num(s.w))), u = x?.ty === 'time' ? 'seconds' : 'reps';
  return `<div class="grid two"><div class="stack">${card('Per exercise', x ? `<select id="tx" data-c="tx" aria-label="Exercise">${opts(has.map(q => [q.id, q.t]), x.id)}</select>
      ${x.ty === 'w' ? `<h3 class="ch">Heaviest set, kg</h3>${lineChart(H.map(r => ({ d: r.d, v: top(r.e), tip: `${fmt(r.d)}: ${resultText(r.e)}` })), 'kg', `Heaviest set of ${x.t} over time`)}` : ''}
      <h3 class="ch">Average ${u} per set</h3>${lineChart(H.map(r => ({ d: r.d, v: avg(r.e), tip: `${fmt(r.d)}: ${resultText(r.e)}` })), u, `Average ${u} per set of ${x.t} over time`)}${table(['Date', 'Result', 'Heaviest', 'Average ' + u], H.slice().reverse().map(r => [fmt(r.d), resultText(r.e), x.ty === 'w' ? kgs(top(r.e)) + ' kg' : '–', avg(r.e)]))}` : '<p class="soft">Log a workout and your weights and reps show here.</p>')}</div>
  <div class="stack">${card('Weekly sets per muscle group', pager(range(wk[0], wk[6]), 'tmove', wk.includes(today())) + (ms.length ? `<div class="msr">${ms.map(([m, v]) => { const n = Math.max(v.p, v.d); return `<div data-tip="${esc(`${m}: ${v.d} done, ${v.p} planned`)}" tabindex="0" role="img" aria-label="${esc(`${m}: ${v.d} sets done, ${v.p} planned`)}"><span>${esc(m)}</span><span class="mt"><i style="width:${n / max * 100}%"><b style="width:${v.d / n * 100}%"></b></i></span><span>${v.d} of ${v.p}</span></div>`; }).join('')}</div><p class="soft key"><i></i>Done <i class="pl2"></i>Planned</p>` : '<p class="soft">No sets planned this week.</p>') + '<p class="hint">Each set counts once, for the exercise’s main muscle group.</p>')}
  ${card('My exercises', xs.map(q => `<div class="row"><button type="button" class="t" data-a="edit" data-id="${esc(q.id)}">${esc(q.t)}<small>${esc(q.m)}${q.ty === 'w' ? ` · goes up by ${kgs(q.inc || 2.5)} kg` : ''}</small></button></div>`).join('') || '<p class="soft">Exercises you add to a day show here.</p>')}</div></div>`;
}

// ---------- Day editor ----------
let TD = null; // draft {d, day, step, moves, swap, q}
const defaults = x => ({ x: x.id, ...(x.ty === 'cardio' ? { s: 1, a: 15, b: 15, w: null, r: 0 } : x.ty === 'time' ? { s: 3, a: 30, b: 45, w: null, r: 60 } : { s: 3, a: 8, b: 12, w: null, r: 90 }) });
function editDay(d) { TD = { d, day: copy(planFor(d)), step: 'edit', moves: [], q: '' }; drawDay(); }
const scopeBtns = () => { const { d } = TD, shut = closed(logOf(d)); return `<footer class="sc"><p class="hint">${shut ? 'This workout is finished and stays as it is. The change starts next time.' : d < today() ? 'This day has passed, so only this day changes.' : 'Where should this change apply?'}</p>${shut ? '' : btn('This day only', 'tsave', { v: 'day' }, d < today() ? 'main' : '')}${d < today() ? '' : btn('From now on', 'tsave', { v: 'on' }, 'main')}</footer>`; };
function targets(d, x) { // days in the same phase that can take a day or an exercise
  const l = [], ph = phaseOn(d)?.id; for (let t = monday(d) > today() ? monday(d) : today(); t <= plus(d, 6); t = plus(t, 1)) if (t !== d && wd(t) !== wd(d) && phaseOn(t)?.id === ph && !closed(logOf(t)) && !logOf(t) && !(x && planFor(t).ex.some(e => e.x === x))) l.push(t); return l;
}
function drawDay() {
  const dl = $('#dlg'), was = TD.shown; if (was === 'edit') TD.top = dl.scrollTop; drawStep(); if (was !== TD.step) dl.scrollTop = TD.step === 'edit' ? TD.top || 0 : 0; TD.shown = TD.step;
}
function drawStep() {
  const x = TD, D1 = x.day, head = (t, back) => `<header>${back ? icb('left', 'Back', 'tback') : ''}<h2 id="dlgt">${t}</h2>${icb('x', 'Close', 'close')}</header>`;
  const n = (i, k, l, v, w = '') => `<label>${l}<input data-tk="${k}" data-i="${i}" id="td-${i}-${k}" inputmode="decimal" value="${esc(v ?? '')}" placeholder="${w}"></label>`;
  if (x.step === 'edit') {
    const later = (phaseOn(x.d).days?.[wd(x.d)] || []).filter(v => v.from > x.d);
    return openDlg(`<div class="sheet">${head(long(x.d))}${T().over?.[x.d] ? '<p class="hint">This day already has its own changes. “From now on” uses everything you see here.</p>' : ''}${later.length ? `<p class="hint">You already planned a change from ${fmt(later[0].from)}. “From now on” replaces it.</p>` : ''}
      <div class="fld"><label for="tdn">Name of the day</label><input id="tdn" data-tk="t" value="${esc(D1.t)}" autocomplete="off"></div><label class="tick"><input type="checkbox" data-tk="rest" id="tdr" ${D1.rest ? 'checked' : ''}> Rest day</label>
      ${D1.ex.map((e, i) => { const q = exOf(e.x), c = q.ty === 'cardio', s = q.ty === 'time'; return `<div class="it"><div class="ih"><b>${esc(q.t)}</b></div><div class="i5 ${c ? 'two' : ''}">${c ? n(i, 'a', 'Minutes', e.a) + n(i, 'b', 'Up to', e.b) : n(i, 's', 'Sets', e.s) + n(i, 'a', s ? 'Seconds' : 'Reps', e.a) + n(i, 'b', 'Up to', e.b) + (q.ty === 'w' ? n(i, 'w', 'kg', e.w, 'last') : '') + n(i, 'r', 'Rest, s', e.r)}</div>
        <div class="io">${icb('up', 'Move up', 'tup', { i, v: -1 })}${icb('down1', 'Move down', 'tup', { i, v: 1 })}${btn('Swap', 'tswap', { i }, 'ghost')}${targets(x.d, e.x).length ? btn('Other day', 'tother', { i }, 'ghost') : ''}${icb('trash', 'Remove ' + q.t, 'tdel', { i })}</div></div>`; }).join('')}
      ${x.moves.map(m => `<p class="hint">${esc(exOf(m.e.x).t)} moves to ${fmt(m.to, { weekday: 'long' })}.</p>`).join('')}${btn(ic('plus') + 'Add an exercise', 'tpick', {}, 'ghost')}${scopeBtns()}</div>`);
  }
  if (x.step === 'scope') return openDlg(`<div class="sheet">${head(x.say)}${scopeBtns()}</div>`);
  if (x.step === 'moveday') return openDlg(`<div class="sheet">${head('Move this day')}<p>Pick the day to swap <b>${esc(D1.t)}</b> with.</p>${targets(x.d).map(t => `<button type="button" class="hit" data-a="tswapday" data-to="${t}"><span>${long(t)}<small>Now: ${esc(planFor(t).t)}</small></span></button>`).join('') || '<p class="soft">There is no open day left to swap with in this phase.</p>'}</div>`);
  if (x.step === 'other') return openDlg(`<div class="sheet">${head('Move to another day', 1)}${targets(x.d, D1.ex[x.i].x).map(t => `<button type="button" class="hit" data-a="tto" data-to="${t}"><span>${long(t)}<small>${esc(planFor(t).t)}</small></span></button>`).join('')}</div>`);
  openDlg(`<div class="sheet">${head(x.swap != null ? 'Swap ' + esc(exOf(D1.ex[x.swap].x).t) : 'Add an exercise', 1)}<input id="tq" type="search" placeholder="Search or type a new exercise" aria-label="Search exercises" value="${esc(x.q)}" autocomplete="off"><div id="tfound" class="found">${exList()}</div>
    <details id="tnewx"><summary>Make a new exercise</summary><form data-f="texer" class="stack"><div class="flds">${FORMS.exer[1].map(f => field(f, { t: x.q, ty: 'w', m: x.swap != null ? exOf(D1.ex[x.swap].x).m : 'Glutes', inc: 2.5 }[f[0]])).join('')}</div><button class="b main">Add it</button></form></details></div>`);
}
function exList() {
  const cur = TD.swap != null ? exOf(TD.day.ex[TD.swap].x) : null, inDay = TD.day.ex.map(e => e.x);
  return all('exer').filter(x => !inDay.includes(x.id) && x.t.toLowerCase().includes(TD.q.toLowerCase())).sort(by(x => (cur && (cur.alt || []).includes(x.id) ? '0' : cur && x.m === cur.m ? '1' : '2') + x.t.toLowerCase())).map(x => `<button type="button" class="hit" data-a="tuse" data-x="${esc(x.id)}"><span>${esc(x.t)}<small>${esc(x.m)}</small></span></button>`).join('') || '<p class="soft">No match. Make a new one below.</p>';
}
function useEx(id) {
  const x = exOf(id), l = TD.day.ex;
  if (TD.swap != null) { const o = l[TD.swap], same = (exOf(o.x).ty === 'cardio') === (x.ty === 'cardio') && (exOf(o.x).ty === 'time') === (x.ty === 'time'); l[TD.swap] = same ? { ...o, x: id, w: null } : defaults(x); } else { l.push(defaults(x)); TD.day.rest = false; }
  Object.assign(TD, { step: 'edit', swap: null, q: '' }); drawDay();
}
function checkedDay(day) {
  for (const e of day.ex) {
    const x = exOf(e.x), int = (v, a, b) => clamp(Math.round(num(v)), a, b); if (!num(e.a) && x.ty !== 'cardio') return null;
    e.s = x.ty === 'cardio' ? 1 : int(e.s, 1, 15); e.a = int(e.a, 0, 600); e.b = Math.max(e.a, int(e.b, 0, 600)); e.r = int(e.r, 0, 900); e.w = e.w == null || e.w === '' ? null : clamp(num(e.w), 0, 600);
  }
  day.t = String(day.t).trim() || (day.rest ? 'Rest' : 'Workout'); return day;
}
function saveDay(scope) {
  const { d, moves, swapTo, op } = TD, day = checkedDay(TD.day); if (!day) return toast('Fill in the reps for every exercise.');
  if (scope === 'on' && d < today()) return;
  if (swapTo) { const a = scope === 'on' ? dayIn(phaseOn(d), wd(d), d) : planFor(d), b = scope === 'on' ? dayIn(phaseOn(swapTo), wd(swapTo), swapTo) : planFor(swapTo), A = copy(a), B = copy(b); changeDay(d, () => copy(B), scope); changeDay(swapTo, () => copy(A), scope); }
  else {
    changeDay(d, op || (() => copy(day)), scope);
    for (const m of moves) changeDay(m.to, q => q.ex.some(e => e.x === m.e.x) ? q : { ...q, rest: false, t: q.rest ? exOf(m.e.x).t : q.t, ex: [...q.ex, copy(m.e)] }, scope);
  }
  closeDlg(); toast(scope === 'day' ? 'Changed for this day only.' : 'Changed from now on.');
}
const swapIn = (x, to) => q => ({ ...q, ex: q.ex.map(e => e.x === x ? { ...e, x: to, w: null } : e) });

// ---------- Swap an exercise in the whole plan ----------
const swapFrom = w => closed(logOf(today())) && wd(today()) === w ? plus(today(), 1) : today();
// One day with x replaced by to ('' takes it out). A new exercise starts without a weight; a day named after the old one is renamed.
function swapDay(q, x, to) {
  if (!q.ex.some(e => e.x === x)) return q;
  const a = exOf(x).t, b = to && exOf(to).t, i = q.t.toLowerCase().indexOf(a.toLowerCase()), ex = !to || q.ex.some(e => e.x === to) ? q.ex.filter(e => e.x !== x) : q.ex.map(e => e.x === x ? { ...e, x: to, w: null } : e);
  return { ...q, ex, t: b && i >= 0 ? (s => s[0].toUpperCase() + s.slice(1))(q.t.slice(0, i) + b + q.t.slice(i + a.length)) : q.t };
}
// Every weekday of every phase, from today on. Older versions of a day stay, so earlier weeks still show what was planned then.
function swapAll(x, to) {
  const t = T(), go = q => swapDay(copy(q), x, to), over = {};
  const list = phases().map(p => ({ ...copy(p), ...(p.walk?.x === x && to ? { walk: { ...p.walk, x: to } } : {}), days: Object.fromEntries(Object.entries(p.days || {}).map(([w, l]) => {
    const from = swapFrom(+w), old = l.filter(v => v.from < from), at = l.find(v => v.from === from), cur = at || old.at(-1), has = cur?.day.ex.some(e => e.x === x);
    return [w, [...old, ...(at || has ? [{ from, day: go(cur.day) }] : []), ...l.filter(v => v.from > from).map(v => ({ ...v, day: go(v.day) }))]];
  })) }));
  for (const [d, q] of Object.entries(t.over || {})) if (q && d >= today() && !closed(logOf(d)) && q.ex.some(e => e.x === x)) over[d] = go(q);
  return { phases: list, over };
}
const planned = () => { const s = new Set(); for (const p of phases()) { for (const [w, l] of Object.entries(p.days || {})) { const f = swapFrom(+w); for (const v of [l.filter(v => v.from <= f).at(-1), ...l.filter(v => v.from > f)]) v?.day.ex.forEach(e => s.add(e.x)); } } for (const [d, q] of Object.entries(T().over || {})) if (q && d >= today()) q.ex.forEach(e => s.add(e.x)); return [...s].map(id => ({ ...exOf(id), id })).filter(x => x.k).sort(by(x => x.t.toLowerCase())); };
const usedOn = x => WD.filter((_, w) => phases().some(p => { const l = p.days?.[w] || [], f = swapFrom(w); return [l.filter(v => v.from <= f).at(-1), ...l.filter(v => v.from > f)].some(v => v?.day.ex.some(e => e.x === x)); }));
function eachDlg(x = '', to = '') {
  const l = planned(), o = l.find(q => q.id === x), c = o?.ty === 'cardio', r = o ? all('exer').filter(q => q.id !== x && (q.ty === 'cardio') === c && (q.ty === 'time') === (o.ty === 'time')).sort(by(q => (q.m === o.m ? '0' : '1') + q.t.toLowerCase())) : [], days = o ? usedOn(x) : [];
  openDlg(`<form class="sheet" data-f="teach"><header><h2 id="dlgt">Swap everywhere</h2>${icb('x', 'Close', 'close')}</header><p class="soft">Changes your whole plan from today on. Finished workouts stay as they are.</p>
    <div class="fld"><label for="ea">Take out</label><select id="ea" name="x" data-c="teach">${opts([['', 'Choose an exercise'], ...l.map(q => [q.id, q.t])], x)}</select></div>
    ${o ? `<div class="fld"><label for="eb">Put in</label><select id="eb" name="to">${opts([...r.map(q => [q.id, `${q.t} (${q.m})`]), ['', 'Nothing, just take it out']], to || r[0]?.id || '')}</select></div><p class="hint">${days.length ? `Now on ${days.join(', ')}. ` : ''}${c ? 'The minutes stay the same.' : 'Sets, reps and rest stay the same. You choose the weight.'}</p>` : ''}<footer><button class="b main" ${o ? '' : 'disabled'}>Swap from today on</button></footer></form>`);
}

// ---------- Phases ----------
function phaseDlg() {
  const l = phases();
  openDlg(`<form class="sheet" data-f="phases"><header><h2 id="dlgt">Phases and dates</h2>${icb('x', 'Close', 'close')}</header><p class="soft">A phase runs until the next one starts. Workouts you logged never change.</p>
    ${l.map((p, i) => `<div class="it"><div class="fld"><label for="pn-${i}">Name</label><input id="pn-${i}" name="n${i}" value="${esc(p.n)}" required></div><div class="flds"><div class="fld"><label for="pf-${i}">Starts</label><input type="date" id="pf-${i}" name="f${i}" value="${esc(p.from)}" required></div>${i === l.length - 1 ? `<div class="fld"><label for="pt-${i}">Last day</label><input type="date" id="pt-${i}" name="to" value="${esc(p.to || '')}"></div>` : `<div class="fld"><label>Last day</label><p class="ro">${fmt(plus(l[i + 1].from, -1))}</p></div>`}<div class="fld"><label for="pd-${i}">Calorie deficit a day</label><input id="pd-${i}" name="d${i}" inputmode="numeric" value="${esc(p.def ?? 0)}"></div></div></div>`).join('')}
    ${btn(ic('plus') + 'Add a phase', 'tnext', {}, 'ghost')}<footer><button class="b main">Save</button></footer></form>`);
}
function nextDlg() {
  const l = phases(), p = l.at(-1), v = phaseOn(today())?.auto ? phaseOn(today()) : null, from = v?.from || (p.to ? plus(p.to, 1) : plus(p.from > today() ? p.from : today(), 7));
  openDlg(`<form class="sheet" data-f="tnew"><header><h2 id="dlgt">Next phase</h2>${icb('x', 'Close', 'close')}</header><div class="flds"><div class="fld wide"><label for="xn">Name</label><input id="xn" name="n" value="Phase ${v ? l.filter(q => !q.auto).length + 1 : l.length + 1}" required></div><div class="fld"><label for="xf">Starts</label><input type="date" id="xf" name="from" value="${from}" required></div><div class="fld"><label for="xt">Last day, if it has one</label><input type="date" id="xt" name="to"></div>
    <div class="fld"><label for="xb">Start with the workouts from</label><select id="xb" name="base">${opts([...l.filter(q => !q.auto).map(q => [q.id, q.n]), ['', 'Nothing, I’ll build it']], v?.base || l[0].id)}</select></div><div class="fld"><label for="xd">Calorie deficit a day</label><input id="xd" name="def" inputmode="numeric" value="${esc(p.def ?? 0)}"></div></div><p class="hint">A different deficit gives you a new food target to approve on the Nutrition page.</p><footer><button class="b main">Save this phase</button></footer></form>`);
}
const deficit = v => clamp(Math.round(num(v)), 0, 600);

// ---------- Setup file ----------
let SF = null;
function openSetup(docs) {
  const t = docs.find(d => d.k === 'training' && d.id === 'training'), p = docs.find(d => d.k === 'profile' && d.id === 'profile'), xs = docs.filter(d => d.k === 'exer');
  if (!t || !Array.isArray(t.phases) || !t.phases.length) return toast('That is not a setup file for this planner.');
  if (S.demo) return toast('Leave the examples first.'); if (!get('settings')) return toast('Set up your planner first, then load this file.');
  SF = { t, p, xs };
  openDlg(`<div class="sheet"><header><h2 id="dlgt">Load your setup?</h2>${icb('x', 'Close', 'close')}</header>${t.phases.map(q => `<p><b>${esc(q.n)}</b>, ${fmt(q.from)} to ${q.to ? fmt(q.to) : 'open'}</p>`).join('')}<p>${plural(xs.length, 'exercise')}${p ? `, and a food target of <b>${r0(foodTarget(today(), p, t.phases).kcal)} kcal</b> (now ${r0(cfg().kcal)})` : ''}.</p>
    ${T() ? '<p class="err">This replaces your current training plan, including your changes to it. Workouts, food and check-ins you logged stay.</p>' : '<p class="soft">Everything you already have in the planner stays.</p>'}<footer>${btn('Load it', 'tload', {}, 'main')}</footer></div>`);
}
const TRAINACTS = {
  tview: o => { S.ui.tv = o.v; render(); },
  tmove: o => { const n = S.ui.tv === 'week' || S.ui.tv === 'prog' ? 7 : 1; S.ui.tday = +o.v ? plus(S.ui.tday || today(), n * o.v) : null; S.ui.tfix = ''; render(); },
  tgo: o => { if (route() !== 'train') location.hash = 'training'; S.ui.tday = o.d; S.ui.tv = 'day'; S.ui.tfix = ''; render(); scrollTo(0, 0); },
  tblank: () => put({ id: 'training', k: 'training', phases: [{ id: 'p1', n: 'Phase 1', from: today(), to: '', def: 0, days: {} }], over: {} }),
  tload: () => {
    const { t, p, xs } = SF; closeDlg(); xs.forEach(x => get(x.id) || put(x)); put({ ...t, fast: { ...T()?.fast, ...t.fast }, times: T()?.times || t.times || [] });
    if (p) { const o = get('profile'); put({ ...p, hist: o?.hist, lp: o?.lp || p.lp, gp: o?.gp }); setGoal(foodTarget(today())); }
    S.ui.tv = 'day'; S.ui.tday = null; location.hash = 'training'; toast('Your plan is ready.');
  },
  tfast: o => patch('training', { fast: { [o.d]: o.v === '1' } }),
  tset: o => {
    const l = openLog(o.d), j = +o.j, ex = copy(l.ex), e = ex.find(q => q.x === o.x), box = k => $(`#${CSS.escape(`ts-${o.d}-${o.x}-${j}-${k}`)}`), read = k => { const b = box(k); return b ? b.value.trim() || (k === 'e' ? '' : b.placeholder) : ''; };
    while (e.sets.length <= j) e.sets.push(null);
    if (e.sets[j]) e.sets[j] = null;
    else {
      const w = read('w'), r = read('r');
      if (e.ty === 'w' && w === '') { box('w').focus(); return toast('Fill in the weight first. Use 0 for body weight.'); }
      if (num(r) <= 0) { box('r').focus(); return toast(isCardio(e) ? 'Fill in the minutes first.' : e.ty === 'time' ? 'Fill in the seconds first.' : 'Fill in the reps first.'); }
      e.sets[j] = setOf(e, w, r, read('e'));
    }
    patch(l.id, { ex });
  },
  textra: o => { const l = openLog(o.d); patch(l.id, { ex: l.ex.map(e => e.x === o.x ? { ...e, extra: num(e.extra) + 1 } : e) }); },
  tfin: o => { const l = openLog(o.d); if (!l.ex.some(e => doneSets(e).length)) { return toast('Tick at least one set first.'); } patch(l.id, { fin: Date.now() }); toast('Workout saved.', 'Undo', () => patch(l.id, { fin: null })); scrollTo(0, 0); },
  tfix: o => { S.ui.tfix = o.d; render(); },
  tsug: o => { changeDay(o.d, q => ({ ...q, ex: q.ex.map(e => e.x === o.x ? { ...e, w: num(o.w) } : e) }), o.v); toast(o.v === 'on' ? `${kgs(o.w)} kg from now on.` : `${kgs(o.w)} kg for this day.`); },
  tkeep: o => patch('training', { no: { [o.x]: o.d } }),
  talt: o => { TD = { d: o.d, day: copy(planFor(o.d)), step: 'scope', moves: [], op: swapIn(o.x, o.to), say: `Use ${esc(exOf(o.to).t)} instead of ${esc(exOf(o.x).t)}` }; drawDay(); },
  tedit: o => editDay(o.d),
  tmoveday: o => { TD = { d: o.d, day: copy(planFor(o.d)), step: 'moveday', moves: [] }; drawDay(); },
  tswapday: o => { Object.assign(TD, { swapTo: o.to, step: 'scope', say: `Swap ${fmt(TD.d, { weekday: 'long' })} and ${fmt(o.to, { weekday: 'long' })}` }); drawDay(); },
  tup: o => { const l = TD.day.ex, i = +o.i, j = i + +o.v; if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; drawDay(); },
  tdel: o => { TD.day.ex.splice(+o.i, 1); drawDay(); },
  tswap: o => { Object.assign(TD, { step: 'pick', swap: +o.i, q: '' }); drawDay(); }, tpick: () => { Object.assign(TD, { step: 'pick', swap: null, q: '' }); drawDay(); },
  tother: o => { Object.assign(TD, { step: 'other', i: +o.i }); drawDay(); },
  tto: o => { TD.moves.push({ e: TD.day.ex.splice(TD.i, 1)[0], to: o.to }); TD.step = 'edit'; drawDay(); },
  tuse: o => useEx(o.x), tback: () => { Object.assign(TD, { step: 'edit', swap: null, q: '' }); drawDay(); },
  tsave: o => saveDay(o.v), teach: () => eachDlg(), tphases: phaseDlg, tnext: nextDlg,
};
const setOf = (e, w, r, ef) => ({ ...(e.ty === 'w' ? { w: clamp(num(w), 0, 600) } : {}), r: clamp(Math.round(num(r) * 10) / 10, 0, 600), e: ef === '' ? null : clamp(Math.round(num(ef)), 1, 10) });
const TRAINSUBMIT = {
  teach: (o, t, el) => {
    const fd = new FormData(el), x = fd.get('x'), to = fd.get('to') || ''; if (!x) return; const was = { phases: copy(phases()), over: {} }, f = swapAll(x, to); for (const d of Object.keys(f.over)) was.over[d] = copy(T().over[d]);
    patch('training', f); syncLog(today()); closeDlg(); toast(to ? `${exOf(to).t} replaces ${exOf(x).t} from today on.` : `${exOf(x).t} is out of your plan.`, 'Undo', () => { patch('training', was); syncLog(today()); });
  },
  texer: (o, t, el) => { const fd = new FormData(el), x = put({ k: 'exer', t, m: fd.get('ty') === 'cardio' ? 'Cardio' : fd.get('m'), ty: fd.get('ty'), side: fd.get('side'), inc: num(fd.get('inc')) || 2.5 }); useEx(x.id); },
  phases: (o, t, el) => {
    const fd = new FormData(el), l = copy(phases()).map((p, i) => ({ ...p, n: String(fd.get('n' + i)).trim() || p.n, from: fd.get('f' + i), def: deficit(fd.get('d' + i)) }));
    if (l.some((p, i) => i && p.from <= l[i - 1].from)) return toast('Each phase has to start after the one before it.');
    l.forEach((p, i) => p.to = i < l.length - 1 ? plus(l[i + 1].from, -1) : fd.get('to') || ''); if (l.at(-1).to && l.at(-1).to < l.at(-1).from) return toast('The last day is before the start.');
    patch('training', { phases: l }); closeDlg(); toast('Saved.');
  },
  tnew: (o, t, el) => {
    const fd = new FormData(el), l = copy(phases()), old = l.at(-1)?.auto ? l.pop() : null, p = l.at(-1), from = fd.get('from'), to = fd.get('to');
    if (from <= p.from) return toast('It has to start after ' + p.n + ' starts.'); if (to && to < from) return toast('The last day is before the start.');
    const base = fd.get('base'); p.to = plus(from, -1); patch('training', { phases: [...l, { id: uid(), n: String(fd.get('n')).trim(), from, to, base, def: deficit(fd.get('def')), days: old && base === old.base ? old.days : {} }] }); closeDlg(); toast('Saved.');
  },
};
const TRAINCHANGE = {
  teach: el => eachDlg(el.value),
  rammode: el => { const i = el.nextElementSibling; i.hidden = el.value !== 'other'; if (!i.hidden) i.focus(); },
  tset: el => { const o = el.dataset, l = logOf(o.d), e = l?.ex.find(q => q.x === o.x), s = e?.sets?.[+o.j]; if (!s) return; const v = el.value.trim(); if (v === '' && o.f !== 'e') { el.value = s[o.f]; return; } const ex = copy(l.ex), q = ex.find(z => z.x === o.x), n = { ...s, [o.f]: v }; q.sets[+o.j] = setOf(q, n.w, n.r, n.e ?? ''); patch(l.id, { ex }); },
  tpain: el => patch(openLog(el.dataset.d).id, { pain: el.value === '' ? null : +el.value }),
  tnote: el => patch(openLog(el.dataset.d).id, { note: el.value }),
  texnote: el => { const l = openLog(el.dataset.d); patch(l.id, { ex: l.ex.map(e => e.x === el.dataset.x ? { ...e, note: el.value } : e) }); },
  ttime: el => { const { d, k } = el.dataset, cur = fastTimes(d); patch('training', { times: [...(T().times || []).filter(x => x.d !== d), { d, i: cur.i, s: cur.s, [k]: el.value }].sort(by(x => x.d)) }); },
  tx: el => { S.ui.tx = el.value; el._v0 = el.value; render(); },
};
function dayInput(el) { const k = el.dataset.tk; if (k === 't') TD.day.t = el.value; else if (k === 'rest') TD.day.rest = el.checked; else TD.day.ex[+el.dataset.i][k] = el.value === '' ? null : num(el.value); }
const trainHome = d => { if (!T() || !phaseOn(d)) return ''; const s = stats(d); return card('Training today', `<p class="fig">${esc(s.day.t)}</p>${s.day.rest && !s.any ? `<p class="soft">${esc(s.day.note || 'Nothing planned.')}</p>` : `${s.sets ? bar(pct(s.ds, s.sets), '', `${s.ds} of ${s.sets} sets`) : ''}<p class="soft">${[s.sets ? `${s.ds} of ${s.sets} sets` : '', s.min ? `${s.dm} of ${s.min} min cardio` : ''].filter(Boolean).join(' · ')}</p>`}`, btn('Open', 'tgo', { d }, 'ghost')); };
