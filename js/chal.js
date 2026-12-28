// A daily challenge of a set number of days, built on ordinary habits. A habit in it has ch: true.
// cs is the day it joined ('' = from the start) and ce the day it left, so adding or removing a task never changes earlier days.
const SUGGEST = [['Workout, 45 minutes', 'move'], ['Second workout, 45 minutes, outdoors', 'mountain'], ['Stick to my food plan', 'table'], ['No cheat meals or alcohol', 'plant'], ['Drink 3.8 litres of water', 'glass'], ['Read 10 pages', 'books'], ['Take a progress photo', 'desk'], ['Pray all five prayers', 'lights', 'pray']];
const RAMSUGGEST = [['Keep my fast', '', 'excuse'], ['Pray taraweeh', '', 'excuse'], ['Read one juz of the Quran', 'books', ''], ['Give a little charity', '', ''], ['Make dua before iftar', '', '']];
const chal = () => get('chal');
const chEnd = c => plus(c.from, c.n - 1);
// Ramadan edition: rh lists how a task changes in Ramadan and from which day that choice counts, so earlier days keep theirs.
// m: 'same', 'other' (own wording t), 'off' (paused) or 'only' (a task just for Ramadan). It stays the same habit, so ticks and streaks carry on.
const rOf = (h, d) => (h.rh || []).filter(x => x.from <= d).at(-1) || { m: 'same', t: '' };
const hName = (h, d) => { const r = inRam(d) && h.ch ? rOf(h, d) : null; return r?.m === 'other' && r.t || h.t; };
const chIn = (h, d) => h.cs != null && h.cs <= d && (h.ch || d < h.ce) && !(h.au && h.au !== 'steps' && paused(d)) && (rOf(h, d).m === 'same' || rOf(h, d).m !== (inRam(d) ? 'off' : 'only'));
const dayHabits = d => { const c = chal(), x = c && d < c.from ? c.from : d; return [...(c ? all('habit').filter(h => h.ch && chIn(h, x)) : []), ...all('habit').filter(h => !c || !h.ch)].sort(by(h => (h.ch ? 0 : 1e15) + h.at)); };
function setRam(h, m, t) {
  const r = ramFor(today()), c = chal(), run = today() > r.from && today() > c.from, cur = rOf(h, today()); if (cur.m === m && (cur.t || '') === t) return;
  patch(h.id, { rh: run ? [...(h.rh?.length ? h.rh : [{ from: '', m: 'same', t: '' }]).filter(x => x.from < today()), { from: today(), m, t }] : [{ from: '', m, t }] });
}
const ramHits = c => { const r = ramFor(today() < c.from ? c.from : today()); return r.from <= chEnd(c) && r.to >= c.from ? r : null; };
const chTasks = d => all('habit').filter(h => chIn(h, d)).sort(by(h => h.at));
const chNow = () => all('habit').filter(h => h.ch).sort(by(h => h.at));
const chDay = d => { const t = chTasks(d), n = t.filter(h => habitOn(h, d)).length; return { t: t.length, n, full: n === t.length && (t.length > 0 || paused(d)) }; };
const nextMonday = () => wd(today()) ? plus(monday(today()), 7) : today();
function chSet(h, on) {
  const c = chal(), run = c && today() > c.from; if (!!h.ch === !!on) return {};
  return on ? { ch: true, n: 7, cs: h.ce && h.ce === today() ? h.cs : run ? today() : '', ce: '' } : run ? { ch: false, ce: today() } : { ch: false, cs: null, ce: '' };
}
function chStats(c) {
  const last = today() < chEnd(c) ? today() : chEnd(c), l = []; for (let d = c.from; d <= last; d = plus(d, 1)) l.push({ d, ...chDay(d) });
  let run = 0; for (const x of [...l].reverse()) { if (x.full) run++; else if (x.d !== today()) break; }
  return { l, run, full: l.filter(x => x.full).length, open: l.filter(x => !x.full && x.d < today() && x.d > (c.ok || '')) };
}
const chLabel = c => { const d = today(); return d < c.from ? `Starts ${fmt(c.from, { weekday: 'long', day: 'numeric', month: 'long' })}` : d > chEnd(c) ? 'Finished' : `Day ${days(c.from, d) + 1} of ${c.n}`; };

function chalPage() {
  const c = chal(), others = all('habit').filter(h => !c || !h.ch).sort(by(x => x.at));
  if (!c) return title('Habits', 'Tap a day when you did it.', newBtn('habit', 'New habit')) + `<section class="hero chs"><h2>75 day challenge</h2><p>Pick your daily tasks from the habits you have, add new ones and tick them off for 75 days. Starts ${long(nextMonday())}.</p>${btn('Set it up', 'chset', {}, 'main')}</section>` + stepsCard(today()) + habitTable(others);
  const now = today(), end = chEnd(c), pre = now < c.from, over = now > end, s = chStats(c), top = over ? end : now, d = pre ? now : S.ui.cd && S.ui.cd >= c.from && S.ui.cd <= top ? S.ui.cd : top, rm = ramHits(c), ram = !pre && inRam(d), list = pre ? chNow().filter(h => chIn(h, c.from)) : chTasks(d), n = list.filter(h => habitOn(h, d)).length, no = days(c.from, d) + 1, full = list.length && n === list.length;
  const r = 52, len = 2 * Math.PI * r, k = list.length ? n / list.length : 0;
  const hero = `<section class="hero chh"><svg viewBox="0 0 130 130" role="img" aria-label="${n} of ${list.length} tasks done"><circle cx="65" cy="65" r="${r}" class="c0"/>${k ? `<circle cx="65" cy="65" r="${r}" class="c1" stroke-dasharray="${k * len} ${len}" transform="rotate(-90 65 65)"/>` : ''}<text x="65" y="${pre ? 72 : 74}" class="cn">${pre ? days(now, c.from) : no}</text><text x="65" y="${pre ? 91 : 93}" class="cs">${pre ? (days(now, c.from) === 1 ? 'day to go' : 'days to go') : `of ${c.n}`}</text></svg>
    <div><h2>${esc(c.t)}</h2>${ram ? '<span class="pill blue">Ramadan edition</span>' : ''}<p>${pre ? chLabel(c) : over ? `${s.full} of ${c.n} days complete` : full ? `Day ${no} complete` : `${n} of ${list.length} done ${d === now ? 'today' : 'on ' + fmt(d)}`}</p><small>${pre ? 'Last day: ' + fmt(end, { day: 'numeric', month: 'long' }) : over ? 'Finished on ' + fmt(end, { day: 'numeric', month: 'long' }) : 'Last day: ' + fmt(end, { day: 'numeric', month: 'long' })}</small></div></section>`;
  const miss = !pre && s.open.length ? card(s.open.length === 1 ? `${s.open[0].d === plus(now, -1) ? 'Yesterday' : fmt(s.open[0].d, { weekday: 'long' })} isn’t complete` : `${s.open.length} days aren’t complete`, `<p>If you did it, tick it off. If not, you choose: the original rules start again at day 1, but you can also carry on.</p><div class="acts">${btn('Fill it in', 'chgo', { d: s.open.at(-1).d }, 'main')}${btn('Carry on', 'chok')}${btn('Start again', 'chagain', {}, 'ghost')}</div>`, '', 'ask') : '';
  const rows = list.map(h => { const g = s.l.filter(x => chIn(h, x.d)); return `<div class="cht ${habitOn(h, d) ? 'on' : ''}"><button type="button" class="chb" role="checkbox" aria-checked="${habitOn(h, d)}" data-a="habit" data-id="${esc(h.id)}" data-d="${d}"><span class="cb">${ic('check')}</span><span class="t">${esc(hName(h, pre ? c.from : d))}<small>${h.au === 'steps' ? stepText(d) : pre ? esc(h.x || 'Every day') : `${g.filter(x => habitOn(h, x.d)).length} of ${plural(g.length, 'day')}`}</small></span></button>${ram && rOf(h, d).m !== 'same' ? icb('edit', 'Edit ' + hName(h, d), 'ramset') : icb('edit', 'Edit ' + h.t, 'edit', { id: h.id })}</div>`; }).join('');
  const sq = Array.from({ length: c.n }, (_, i) => { const x = plus(c.from, i), y = x <= now && !pre ? chDay(x) : null, st = !y ? '' : y.full ? 'f' : y.n ? 'p' : x < now ? 'm' : ''; return `<button type="button" class="${st} ${x === now ? 'now' : ''} ${!pre && x === d ? 'sel' : ''} ${rm && x >= rm.from && x <= rm.to ? 'r' : ''}" ${y ? `data-a="chgo" data-d="${x}"` : 'disabled'} aria-label="${esc(`Day ${i + 1}, ${fmt(x)}${y ? `: ${y.n} of ${y.t} done` : ''}`)}">${st === 'f' ? ic('check') : i + 1}</button>`; }).join('');
  return `<div class="title cht0"><h1>Habits</h1>${btn(ic('edit') + 'Edit challenge', 'chset')}</div>` + hero + `<div class="tmsg">${miss}</div>
    <div class="grid two chg"><section class="card"><header><h2>${pre ? 'Your tasks' : d === now ? 'Today' : long(d)}</h2>${pre || (d === now && now === c.from) ? '' : icb('left', 'Earlier', 'chgo', { d: d > c.from ? plus(d, -1) : d }) + (d < top ? icb('right', 'Later', 'chgo', { d: plus(d, 1) }) : '')}</header>${pre ? '<p class="soft">You can already tick them off today. The count starts on day 1.</p>' : ''}<div class="chl">${rows || '<p class="soft">No tasks yet.</p>'}</div>${btn(ic('plus') + 'Add a task', 'new', { kind: 'habit', ch: 1 }, 'ghost')}</section>
    <div class="stack">${stepsCard(d)}${rm && now <= rm.to ? ramCard(c, rm) : ''}${card(`Your ${c.n} days`, `<div class="map">${sq}</div><p class="soft key"><i class="kf"></i>Complete <i class="kp"></i>Partly <i class="km"></i>Missed${rm ? ' <i class="kr"></i>Ramadan' : ''}</p>`)}
    ${pre ? '' : `<dl class="stats card ch3"><div><dt>Complete</dt><dd>${s.full}</dd></div><div><dt>In a row</dt><dd>${s.run}</dd></div><div><dt>Days left</dt><dd>${over ? 0 : days(now, end) + (chDay(now).full ? 0 : 1)}</dd></div></dl>`}${over ? btn('Start a new challenge', 'chagain', {}, 'main') : ''}</div></div>
    <div class="sech"><h2 class="sec">Other habits</h2>${newBtn('habit', 'New habit').replace(' main', '')}</div>${others.length ? habitTable(others) : '<p class="soft">Habits outside the challenge show here.</p>'}`;
}
function chalDlg(again) {
  const c = chal(), hb = all('habit').sort(by(h => h.at)), has = new Set(hb.map(h => h.t.toLowerCase())), from = c && !again ? c.from : nextMonday();
  const tick = (name, v, on, t, s = '') => `<label class="tick"><input type="checkbox" name="${name}" value="${esc(v)}" ${on ? 'checked' : ''}><span>${esc(t)}${s ? `<small>${s}</small>` : ''}</span></label>`;
  openDlg(`<form class="sheet" data-f="chal"><header><h2 id="dlgt">${again ? 'Start again' : c ? 'Edit challenge' : 'Set up your challenge'}</h2>${icb('x', 'Close', 'close')}</header><div class="flds"><div class="fld wide"><label for="cn">Name</label><input id="cn" name="name" value="${esc(c?.t || '75 Hard')}" maxlength="40" required autocomplete="off"></div><div class="fld"><label for="cf">First day</label><input type="date" id="cf" name="from" value="${from}" required></div><div class="fld"><label for="cl">Number of days</label><input id="cl" name="len" inputmode="numeric" value="${c?.n || 75}" required></div></div>
    ${hb.length ? `<h3>Your habits</h3><div class="ticks">${hb.map(h => tick('h', h.id, c ? h.ch : num(h.n) >= 7 || !h.n, h.t, rOf(h, today()).m === 'only' ? 'Only in Ramadan.' : !h.ch && h.n < 7 ? `Now ${h.n === 1 ? 'once' : h.n + ' days'} a week. In the challenge it counts every day.` : '')).join('')}</div>` : ''}
    <h3>Ideas, mostly from the original 75 Hard</h3><div class="ticks">${SUGGEST.map((x, i) => has.has(x[0].toLowerCase()) ? '' : tick('s', i, false, x[0])).join('')}</div>
    <div class="fld"><label for="co">Add your own, one per line</label><textarea id="co" name="own" rows="2"></textarea></div>
    <p class="hint">Make it fit you. A walk or stretching can be your workout, and lighter versions are fine on rest days, while fasting or when something hurts.</p>${c && !again ? '<p class="hint">Changes to tasks count from today. Changing the first day starts the count again from that day.</p>' : ''}
    <footer>${c && !again ? btn('Stop challenge', 'chstop', {}, 'ghost') : ''}<button class="b main">${c && !again ? 'Save' : 'Start'}</button></footer></form>`);
}
// ---------- Ramadan edition ----------
const ramCard = (c, r) => {
  const now = today(), on = r.from <= now, l = chNow(), ch = l.filter(h => rOf(h, on ? now : r.from).m !== 'same').length, no = days(c.from, r.from) + 1;
  return card('Ramadan edition', `<p>${on ? `Day ${days(r.from, now) + 1} of Ramadan. Your usual tasks come back after ${fmt(r.to, { day: 'numeric', month: 'long' })}.` : `Switches on by itself on ${long(r.from)}${no > 0 ? `, day ${no}` : ''}. Your day count and streak carry on.`}</p><p class="soft">${ch ? plural(ch, 'task') + (on ? ' changed.' : ' ready to change.') : 'Nothing changes yet. Choose what is different in Ramadan.'}</p><div class="acts">${btn(ic('edit') + (ch ? 'Edit Ramadan tasks' : 'Set up Ramadan tasks'), 'ramset', {}, ch ? '' : 'main')}</div>`, '', 'ramc');
};
function ramDlg() {
  const c = chal(), r = ramHits(c) || ramFor(today()), at = today() > r.from ? today() : r.from, l = chNow(), has = new Set(l.map(h => h.t.toLowerCase())), only = l.filter(h => rOf(h, at).m === 'only');
  openDlg(`<form class="sheet" data-f="ram"><header><h2 id="dlgt">Ramadan edition</h2>${icb('x', 'Close', 'close')}</header><p class="soft">These changes count from ${today() > r.from ? 'today' : fmt(r.from, { day: 'numeric', month: 'long' })} to ${fmt(r.to, { day: 'numeric', month: 'long' })}. After that your usual tasks return.</p>${r.plan ? btn('Change the dates', 'tphases', {}, 'ghost') : ramDates(r)}
    <h3>Your tasks in Ramadan</h3>${l.filter(h => !only.includes(h)).map(h => { const x = rOf(h, at); return `<div class="rmt"><label for="rm-${esc(h.id)}">${esc(h.t)}</label><select id="rm-${esc(h.id)}" name="m-${esc(h.id)}" data-c="rammode">${opts([['same', 'Keep the same'], ['other', 'Change it'], ['off', 'Pause it']], x.m)}</select><input name="t-${esc(h.id)}" value="${esc(x.t || h.t)}" maxlength="120" aria-label="${esc(h.t)} in Ramadan" autocomplete="off" ${x.m === 'other' ? '' : 'hidden'}></div>`; }).join('')}
    <h3>Only in Ramadan</h3><div class="ticks">${only.map(h => `<label class="tick"><input type="checkbox" name="only" value="${esc(h.id)}" checked><span>${esc(h.t)}</span></label>`).join('')}${RAMSUGGEST.map((x, i) => has.has(x[0].toLowerCase()) ? '' : `<label class="tick"><input type="checkbox" name="s" value="${i}"><span>${esc(x[0])}</span></label>`).join('')}</div>
    <div class="fld"><label for="ro">Add your own, one per line</label><textarea id="ro" name="own" rows="2"></textarea></div><p class="hint">For example, change 3.8 litres of water to an amount you can drink between iftar and suhoor, or a workout to an easy walk. Keep my fast and taraweeh are skipped on days you mark as Not praying today, so your period doesn’t break the streak.</p><footer><button class="b main">Save</button></footer></form>`);
}
const CHALACTS = {
  ramset: ramDlg,
  chset: () => chalDlg(), chagain: () => chalDlg(true),
  chgo: o => { S.ui.cd = o.d === today() ? null : o.d; render(); },
  chok: () => { patch('chal', { ok: plus(today(), -1) }); toast('Good. On to the next one.'); },
  chstop: () => { const keep = copy([chal(), ...all('habit')]); closeDlg(); for (const h of all('habit')) if (h.cs != null) patch(h.id, { ch: false, cs: null, ce: '' }); del('chal', 1); toast('Challenge stopped. Your habits are still here.', 'Undo', () => keep.forEach(put)); },
};
const CHALSUBMIT = {
  ram: (o, t, el) => {
    const fd = new FormData(el), r = ramHits(chal()) || ramFor(today()), at = today() > r.from ? today() : r.from, l = chNow(), run = today() > r.from && today() > chal().from, keep = fd.getAll('only');
    if (!saveRam(fd)) return;
    for (const h of l) {
      const x = rOf(h, at); if (x.m === 'only') { if (keep.includes(h.id)) continue; Object.values(h.done || {}).some(Boolean) ? patch(h.id, chSet(h, false)) : del(h.id, 1); continue; }
      let m = fd.get('m-' + h.id), w = String(fd.get('t-' + h.id) || '').trim(); if (!m) continue; if (m === 'other' && (!w || w === h.t)) m = 'same'; setRam(h, m, m === 'other' ? w : '');
    }
    const own = String(fd.get('own')).split('\n').map(s => s.trim()).filter(Boolean).map(s => [s, '', '']);
    [...fd.getAll('s').map(i => RAMSUGGEST[i]), ...own].forEach(([t, cv, au], i) => put({ k: 'habit', t, n: 7, cv, au, ch: true, cs: today() > chal().from ? today() : '', ce: '', rh: [{ from: '', m: 'only', t: '' }], at: Date.now() + i }));
    closeDlg(); toast(run ? 'Saved. It counts from today.' : 'Saved. It switches on by itself in Ramadan.');
  },
  chal: (o, t, el) => {
    const fd = new FormData(el), c = chal(), from = fd.get('from'), n = Math.round(num(fd.get('len'))), pick = fd.getAll('h'), own = String(fd.get('own')).split('\n').map(s => s.trim()).filter(Boolean), add = [...fd.getAll('s').map(i => SUGGEST[i]), ...own.map(s => [s, ''])];
    if (n < 1 || n > 365) return toast('Choose between 1 and 365 days.'); if (!pick.length && !add.length) return toast('Pick at least one task.'); if (from > plus(today(), 365)) return toast('Choose a first day within a year.');
    if (!S.sure && !S.demo) return toast('Still connecting. Try again in a moment.');
    const fresh = !c || c.from !== from || !!$('#dlgt').textContent.match(/^Start again/);
    if (fresh) { put({ id: 'chal', k: 'chal', t: String(fd.get('name')).trim() || '75 Hard', from, n, ok: from < today() ? plus(today(), -1) : '' }); for (const h of all('habit')) { const on = pick.includes(h.id); if (on || h.cs != null) patch(h.id, on ? { ch: true, n: 7, cs: '', ce: '' } : { ch: false, cs: null, ce: '' }); } }
    else { patch('chal', { t: String(fd.get('name')).trim() || c.t, n }); for (const h of all('habit')) { const f = chSet(h, pick.includes(h.id)); if (Object.keys(f).length) patch(h.id, f); } }
    const cs = !fresh && today() > from ? today() : ''; add.forEach(([t, cv, au], i) => put({ k: 'habit', t, n: 7, cv, au: au || '', ch: true, cs, ce: '', at: Date.now() + i }));
    S.ui.cd = null; closeDlg(); if (route() !== 'habits') location.hash = 'habits'; scrollTo(0, 0); toast(fresh ? `Set. Day 1 is ${long(from)}.` : 'Saved.');
  },
};
PAGES.habits = chalPage;
