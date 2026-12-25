// A daily challenge of a set number of days, built on ordinary habits. A habit in it has ch: true.
// cs is the day it joined ('' = from the start) and ce the day it left, so adding or removing a task never changes earlier days.
const SUGGEST = [['Workout, 45 minutes', 'move'], ['Second workout, 45 minutes, outdoors', 'mountain'], ['Stick to my food plan', 'table'], ['No cheat meals or alcohol', 'plant'], ['Drink 3.8 litres of water', 'glass'], ['Read 10 pages', 'books'], ['Take a progress photo', 'desk']];
const chal = () => get('chal');
const chEnd = c => plus(c.from, c.n - 1);
const chIn = (h, d) => h.cs != null && h.cs <= d && (h.ch || d < h.ce);
const chTasks = d => all('habit').filter(h => chIn(h, d)).sort(by(h => h.at));
const chNow = () => all('habit').filter(h => h.ch).sort(by(h => h.at));
const chDay = d => { const t = chTasks(d), n = t.filter(h => habitOn(h, d)).length; return { t: t.length, n, full: t.length > 0 && n === t.length }; };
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
  if (!c) return title('Habits', 'Tap a day when you did it.', newBtn('habit', 'New habit')) + `<section class="hero chs"><h2>75 day challenge</h2><p>Pick your daily tasks from the habits you have, add new ones and tick them off for 75 days. Starts ${long(nextMonday())}.</p>${btn('Set it up', 'chset', {}, 'main')}</section>` + habitTable(others);
  const now = today(), end = chEnd(c), pre = now < c.from, over = now > end, s = chStats(c), top = over ? end : now, d = pre ? now : S.ui.cd && S.ui.cd >= c.from && S.ui.cd <= top ? S.ui.cd : top, list = pre ? chNow() : chTasks(d), n = list.filter(h => habitOn(h, d)).length, no = days(c.from, d) + 1, full = list.length && n === list.length;
  const r = 52, len = 2 * Math.PI * r, k = list.length ? n / list.length : 0;
  const hero = `<section class="hero chh"><svg viewBox="0 0 130 130" role="img" aria-label="${n} of ${list.length} tasks done"><circle cx="65" cy="65" r="${r}" class="c0"/>${k ? `<circle cx="65" cy="65" r="${r}" class="c1" stroke-dasharray="${k * len} ${len}" transform="rotate(-90 65 65)"/>` : ''}<text x="65" y="${pre ? 72 : 74}" class="cn">${pre ? days(now, c.from) : no}</text><text x="65" y="${pre ? 91 : 93}" class="cs">${pre ? (days(now, c.from) === 1 ? 'day to go' : 'days to go') : `of ${c.n}`}</text></svg>
    <div><h2>${esc(c.t)}</h2><p>${pre ? chLabel(c) : over ? `${s.full} of ${c.n} days complete` : full ? `Day ${no} complete` : `${n} of ${list.length} done ${d === now ? 'today' : 'on ' + fmt(d)}`}</p><small>${pre ? 'Last day: ' + fmt(end, { day: 'numeric', month: 'long' }) : over ? 'Finished on ' + fmt(end, { day: 'numeric', month: 'long' }) : 'Last day: ' + fmt(end, { day: 'numeric', month: 'long' })}</small></div></section>`;
  const miss = !pre && s.open.length ? card(s.open.length === 1 ? `${s.open[0].d === plus(now, -1) ? 'Yesterday' : fmt(s.open[0].d, { weekday: 'long' })} isn’t complete` : `${s.open.length} days aren’t complete`, `<p>If you did it, tick it off. If not, you choose: the original rules start again at day 1, but you can also carry on.</p><div class="acts">${btn('Fill it in', 'chgo', { d: s.open.at(-1).d }, 'main')}${btn('Carry on', 'chok')}${btn('Start again', 'chagain', {}, 'ghost')}</div>`, '', 'ask') : '';
  const rows = list.map(h => { const g = s.l.filter(x => chIn(h, x.d)); return `<div class="cht ${habitOn(h, d) ? 'on' : ''}"><button type="button" class="chb" role="checkbox" aria-checked="${habitOn(h, d)}" data-a="habit" data-id="${esc(h.id)}" data-d="${d}"><span class="cb">${ic('check')}</span><span class="t">${esc(h.t)}<small>${pre ? esc(h.x || 'Every day') : `${g.filter(x => habitOn(h, x.d)).length} of ${plural(g.length, 'day')}`}</small></span></button>${icb('edit', 'Edit ' + h.t, 'edit', { id: h.id })}</div>`; }).join('');
  const sq = Array.from({ length: c.n }, (_, i) => { const x = plus(c.from, i), y = x <= now && !pre ? chDay(x) : null, st = !y ? '' : y.full ? 'f' : y.n ? 'p' : x < now ? 'm' : ''; return `<button type="button" class="${st} ${x === now ? 'now' : ''} ${!pre && x === d ? 'sel' : ''}" ${y ? `data-a="chgo" data-d="${x}"` : 'disabled'} aria-label="${esc(`Day ${i + 1}, ${fmt(x)}${y ? `: ${y.n} of ${y.t} done` : ''}`)}">${st === 'f' ? ic('check') : i + 1}</button>`; }).join('');
  return `<div class="title cht0"><h1>Habits</h1>${btn(ic('edit') + 'Edit challenge', 'chset')}</div>` + hero + `<div class="tmsg">${miss}</div>
    <div class="grid two chg"><section class="card"><header><h2>${pre ? 'Your tasks' : d === now ? 'Today' : long(d)}</h2>${pre || (d === now && now === c.from) ? '' : icb('left', 'Earlier', 'chgo', { d: d > c.from ? plus(d, -1) : d }) + (d < top ? icb('right', 'Later', 'chgo', { d: plus(d, 1) }) : '')}</header>${pre ? '<p class="soft">You can already tick them off today. The count starts on day 1.</p>' : ''}<div class="chl">${rows || '<p class="soft">No tasks yet.</p>'}</div>${btn(ic('plus') + 'Add a task', 'new', { kind: 'habit', ch: 1 }, 'ghost')}</section>
    <div class="stack">${card(`Your ${c.n} days`, `<div class="map">${sq}</div><p class="soft key"><i class="kf"></i>Complete <i class="kp"></i>Partly <i class="km"></i>Missed</p>`)}
    ${pre ? '' : `<dl class="stats card ch3"><div><dt>Complete</dt><dd>${s.full}</dd></div><div><dt>In a row</dt><dd>${s.run}</dd></div><div><dt>Days left</dt><dd>${over ? 0 : days(now, end) + (chDay(now).full ? 0 : 1)}</dd></div></dl>`}${over ? btn('Start a new challenge', 'chagain', {}, 'main') : ''}</div></div>
    <div class="sech"><h2 class="sec">Other habits</h2>${newBtn('habit', 'New habit').replace(' main', '')}</div>${others.length ? habitTable(others) : '<p class="soft">Habits outside the challenge show here.</p>'}`;
}
function chalDlg(again) {
  const c = chal(), hb = all('habit').sort(by(h => h.at)), has = new Set(hb.map(h => h.t.toLowerCase())), from = c && !again ? c.from : nextMonday();
  const tick = (name, v, on, t, s = '') => `<label class="tick"><input type="checkbox" name="${name}" value="${esc(v)}" ${on ? 'checked' : ''}><span>${esc(t)}${s ? `<small>${s}</small>` : ''}</span></label>`;
  openDlg(`<form class="sheet" data-f="chal"><header><h2 id="dlgt">${again ? 'Start again' : c ? 'Edit challenge' : 'Set up your challenge'}</h2>${icb('x', 'Close', 'close')}</header><div class="flds"><div class="fld wide"><label for="cn">Name</label><input id="cn" name="name" value="${esc(c?.t || '75 Hard')}" maxlength="40" required autocomplete="off"></div><div class="fld"><label for="cf">First day</label><input type="date" id="cf" name="from" value="${from}" required></div><div class="fld"><label for="cl">Number of days</label><input id="cl" name="len" inputmode="numeric" value="${c?.n || 75}" required></div></div>
    ${hb.length ? `<h3>Your habits</h3><div class="ticks">${hb.map(h => tick('h', h.id, c ? h.ch : num(h.n) >= 7 || !h.n, h.t, !h.ch && h.n < 7 ? `Now ${h.n === 1 ? 'once' : h.n + ' days'} a week. In the challenge it counts every day.` : '')).join('')}</div>` : ''}
    <h3>Add from the original 75 Hard</h3><div class="ticks">${SUGGEST.map((x, i) => has.has(x[0].toLowerCase()) ? '' : tick('s', i, false, x[0])).join('')}</div>
    <div class="fld"><label for="co">Add your own, one per line</label><textarea id="co" name="own" rows="2"></textarea></div>
    <p class="hint">Make it fit you. A walk or stretching can be your workout, and lighter versions are fine on rest days, while fasting or when something hurts.</p>${c && !again ? '<p class="hint">Changes to tasks count from today. Changing the first day starts the count again from that day.</p>' : ''}
    <footer>${c && !again ? btn('Stop challenge', 'chstop', {}, 'ghost') : ''}<button class="b main">${c && !again ? 'Save' : 'Start'}</button></footer></form>`);
}
const CHALACTS = {
  chset: () => chalDlg(), chagain: () => chalDlg(true),
  chgo: o => { S.ui.cd = o.d === today() ? null : o.d; render(); },
  chok: () => { patch('chal', { ok: plus(today(), -1) }); toast('Good. On to the next one.'); },
  chstop: () => { const keep = copy([chal(), ...all('habit')]); closeDlg(); for (const h of all('habit')) if (h.cs != null) patch(h.id, { ch: false, cs: null, ce: '' }); del('chal', 1); toast('Challenge stopped. Your habits are still here.', 'Undo', () => keep.forEach(put)); },
};
const CHALSUBMIT = {
  chal: (o, t, el) => {
    const fd = new FormData(el), c = chal(), from = fd.get('from'), n = Math.round(num(fd.get('len'))), pick = fd.getAll('h'), own = String(fd.get('own')).split('\n').map(s => s.trim()).filter(Boolean), add = [...fd.getAll('s').map(i => SUGGEST[i]), ...own.map(s => [s, ''])];
    if (n < 1 || n > 365) return toast('Choose between 1 and 365 days.'); if (!pick.length && !add.length) return toast('Pick at least one task.'); if (from > plus(today(), 365)) return toast('Choose a first day within a year.');
    if (!S.sure && !S.demo) return toast('Still connecting. Try again in a moment.');
    const fresh = !c || c.from !== from || !!$('#dlgt').textContent.match(/^Start again/);
    if (fresh) { put({ id: 'chal', k: 'chal', t: String(fd.get('name')).trim() || '75 Hard', from, n, ok: from < today() ? plus(today(), -1) : '' }); for (const h of all('habit')) { const on = pick.includes(h.id); if (on || h.cs != null) patch(h.id, on ? { ch: true, n: 7, cs: '', ce: '' } : { ch: false, cs: null, ce: '' }); } }
    else { patch('chal', { t: String(fd.get('name')).trim() || c.t, n }); for (const h of all('habit')) { const f = chSet(h, pick.includes(h.id)); if (Object.keys(f).length) patch(h.id, f); } }
    const cs = !fresh && today() > from ? today() : ''; add.forEach(([t, cv], i) => put({ k: 'habit', t, n: 7, cv, ch: true, cs, ce: '', at: Date.now() + i }));
    S.ui.cd = null; closeDlg(); if (route() !== 'habits') location.hash = 'habits'; scrollTo(0, 0); toast(fresh ? `Set. Day 1 is ${long(from)}.` : 'Saved.');
  },
};
PAGES.habits = chalPage;
