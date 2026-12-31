// The page for the new year, words to live by, and water.
const r0 = n => Math.round(num(n)).toLocaleString('en-GB');

// ---------- Water ----------
const dayId = d => 'food-' + d;                                   // the name is from when these also held food; keeping it keeps the water
const waterOn = d => num(get(dayId(d))?.water);
function waterCard(d) {
  const w = waterOn(d), g = cfg().water;
  return card('Water', `<p class="fig">${r0(w)} <small>of ${r0(g)} ml</small></p>${bar(pct(w, g), '', `${r0(w)} of ${r0(g)} ml`)}<div class="acts">${btn('+ 250 ml', 'water', { d, v: 250 }, 'main')}${w ? btn('− 250 ml', 'water', { d, v: -250 }, 'ghost') : ''}${btn(ic('clock') + 'Remind me', 'watering', {}, 'ghost')}</div>`);
}

// ---------- The year ----------
const yDoc = y => get('yr-' + y) || {};
const BACK = [['proud', 'What made you proud?'], ['learn', 'What did it teach you?'], ['leave', 'What are you leaving behind?']];
const goalsIn = y => all('goal').filter(g => g.by ? g.by.startsWith(String(y)) : progress(g) < 100).sort(by(g => (progress(g) >= 100 ? '1' : '0') + (g.by || '9999')));
function yearPage() {
  const now = yearNow(), ys = [...new Set([now, ...all('yr').map(x => +x.y)])].sort(), y = ys.includes(+S.ui.ny) ? +S.ui.ny : now, o = yDoc(y), d = today(), start = y + '-01-01', left = days(d, start), len = days(start, (y + 1) + '-01-01'), n = 1 - left, gs = goalsIn(y);
  const area = (k, l, ph = '') => `<div class="fld"><label for="yr-${k}">${l}</label><textarea id="yr-${k}" data-yr="${k}" data-y="${y}" rows="2" placeholder="${ph}">\n${esc(o[k])}</textarea></div>`;
  const list = (k, l, ph) => card(l, (o[k] || []).map((t, i) => `<div class="row"><span class="t">${esc(t)}</span>${icb('x', 'Delete ' + t, 'yrdel', { y, l: k, i })}</div>`).join('') + quick('yrlist', ph, { y, l: k }));
  return `<section class="hero nyh"><small>${left > 0 ? 'New year, new chapter' : n > len ? 'Looking back' : 'Your year'}</small><h1>${y}</h1><p>${left > 0 ? `${plural(left, 'day')} until ${y}` : n > len ? 'This year is complete.' : `Day ${n} of ${len}`}</p>${left > 0 || n > len ? '' : bar(pct(n, len), 'thin', `Day ${n} of ${len}`)}
    <div class="nyw"><label for="yr-word">My word for ${y}</label><input id="yr-word" data-yr="word" data-y="${y}" value="${esc(o.word)}" maxlength="30" placeholder="Choose one word" autocomplete="off"><label for="yr-int">My intention</label><textarea id="yr-int" data-yr="int" data-y="${y}" rows="2" placeholder="This year I choose…">\n${esc(o.int)}</textarea></div></section>
  ${ys.length > 1 ? chips(ys.map(x => [x, String(x)]), y, 'nyear') : ''}
  <div class="stack">${card(`${y} goals`, gs.map(g => `<button type="button" class="nyg" data-a="edit" data-id="${esc(g.id)}"><span><b>${esc(g.t)}</b><em>${progress(g)}%</em></span>${bar(progress(g), 'thin')}<small>${esc([g.a, g.by ? 'by ' + fmt(g.by + '-01', { month: 'long' }) : 'no month yet', g.tgt > 0 ? `${r0(g.now)} of ${r0(g.tgt)}` : (g.steps || []).length ? `${g.steps.filter(s => s.done).length} of ${plural(g.steps.length, 'step')}` : ''].filter(Boolean).join(' · '))}</small></button>`).join('') || `<p class="soft">What do you want to have done by the end of ${y}?</p>`, btn(ic('plus') + 'New goal', 'new', { kind: 'goal', by: y + '-12' }, 'ghost'))}
  <div class="grid two chg">${card(`Looking back at ${y - 1}`, `<div class="stack">${BACK.map(([k, l]) => area(k, l)).join('')}</div>`)}${card('Looking ahead', `<div class="stack">${area('feel', `How do you want to feel in ${y}?`)}${area('more', 'What do you want more time for?')}</div>`)}${list('in', `In for ${y}`, 'Something to do more')}${list('out', `Out for ${y}`, 'Something to let go')}</div><p class="soft">Saves as you type. Only you can see this.</p></div>`;
}

// ---------- Words to live by ----------
// Verses are quoted from the Saheeh International translation in quran/, by surah and verse.
const KINDS = ['Verses', 'Self-love', 'Confidence', 'Calm', 'Strength', 'Discipline', 'Gratitude'];
const LINES = [
  ['Verses', 'Indeed, with hardship [will be] ease.', 94, 6], ['Verses', 'By the remembrance of Allah hearts are assured.', 13, 28], ['Verses', 'Whoever relies upon Allah - then He is sufficient for him.', 65, 3], ['Verses', 'If you are grateful, I will surely increase you [in favor].', 14, 7],
  ['Verses', 'Your Lord has not taken leave of you.', 93, 3], ['Verses', 'Your Lord is going to give you, and you will be satisfied.', 93, 5], ['Verses', 'So remember Me; I will remember you.', 2, 152], ['Verses', 'Do not despair of the mercy of Allah.', 39, 53],
  ['Verses', 'Call upon Me; I will respond to you.', 40, 60], ['Verses', 'Seek help through patience and prayer.', 2, 153], ['Verses', 'My Lord, increase me in knowledge.', 20, 114], ['Verses', 'Fear not. Indeed, I am with you both; I hear and I see.', 20, 46], ['Verses', 'Sufficient for us is Allah, and [He is] the best Disposer of affairs.', 3, 173],
  ...Object.entries({
    'Self-love': ['I speak to myself the way I speak to someone I love.', 'I am allowed to take up space.', 'I am enough today, not only when I’m finished.', 'My body carries me, and I treat it with kindness.', 'I can be soft and still be taken seriously.', 'Rest is part of my life, not a reward for it.', 'I don’t have to earn being cared for.'],
    Confidence: ['I trust myself to work it out.', 'I can be new at something and still belong there.', 'I say what I mean, kindly and clearly.', 'I don’t need everyone to agree with my choices.', 'I have done hard things before.', 'My pace is still progress.', 'I walk in like I was invited.'],
    Calm: ['One thing at a time is enough.', 'I can pause before I answer.', 'Not everything needs my energy.', 'I let go of what I can’t control.', 'This feeling will pass, and I will still be here.', 'A slow morning is not a lost morning.', 'I breathe out first, then I decide.'],
    Strength: ['I get stronger by showing up, not by being perfect.', 'I can start again at any moment.', 'Asking for help is a strong thing to do.', 'I listen to my body, and that keeps me going.', 'Hard days count too.', 'I grow at the edge of what I can do.', 'I bend, and I come back.'],
    Discipline: ['Small steps, every day.', 'I keep the promises I make to myself.', 'I do it for the person I’m becoming.', 'Done is better than perfect.', 'I don’t wait for motivation; I begin.', 'Five minutes is a real start.', 'Every effort I make is an investment in me.'],
    Gratitude: ['There is something good in today, and I will notice it.', 'I have things now that I once hoped for.', 'I thank the people who make my life lighter.', 'Enough is a beautiful amount.', 'I celebrate small wins.', 'Little moments are the big ones.', 'I am grateful for how far I’ve come.'],
  }).flatMap(([k, l]) => l.map(t => [k, t]))].map(([k, t, s, v]) => ({ id: 'w' + hash(t), k, t, s, v }));
function hash(t) { let h = 5381; for (const c of t) h = (h * 33 ^ c.codePointAt(0)) >>> 0; return h.toString(36); }
const wDoc = () => get('words') || {};
const ownWords = () => all('word').sort(by(w => -w.at)).map(w => ({ id: w.id, k: 'My own', t: w.t, own: 1 }));
const lineOf = id => LINES.find(l => l.id === id) || ownWords().find(l => l.id === id);
const favs = () => [...ownWords(), ...LINES].filter(l => wDoc().fav?.[l.id]);
const poolOf = src => { const l = src === 'fav' ? favs() : src === 'own' ? ownWords() : src === 'verses' ? LINES.filter(x => x.s) : []; return l.length ? l : [...LINES, ...ownWords()]; };
// Goes round the whole list before a line comes back. A line that was picked by hand stays for that day.
function wordToday(d = today()) {
  const o = wDoc(), kept = o.day?.d === d && lineOf(o.day.id); if (kept) return kept;
  const l = poolOf(o.src).sort(by(x => hash(x.id + 'x'))); return l[days('2026-01-01', d) % l.length];
}
const keepLine = (f = {}) => up('words', 'words', { day: { d: today(), id: wordToday().id }, ...f });
const heart = l => { const on = !!wDoc().fav?.[l.id]; return `<button type="button" class="ib wh ${on ? 'on' : ''}" aria-pressed="${on}" aria-label="Favourite: ${esc(l.t)}" data-a="wfav" data-id="${esc(l.id)}">${ic('heart')}</button>`; };
const refOf = l => l.s ? `${esc(SURAHS[l.s - 1][0])} ${l.s}:${l.v}` : esc(l.k);
const wordHome = () => { const l = wordToday(); return `<section class="card wline">${`<a href="#words"><q>${esc(l.t)}</q><small>${refOf(l)}</small></a>`}${heart(l)}</section>`; };
function wordsPage() {
  const l = wordToday(), o = wDoc(), own = ownWords(), f = S.ui.wk || 'Verses', shown = f === 'fav' ? favs() : LINES.filter(x => x.k === f), src = o.src || '';
  return title('Words to live by', 'A line for every day, on your home screen too.') + `<section class="hero wday"><small>${long(today())}</small><q>${esc(l.t)}</q><p>${refOf(l)}</p><div class="acts">${heart(l)}${l.s ? btn(ic('quran') + 'Read in the Quran', 'wread', { s: l.s, v: l.v }, 'ghost') : ''}${btn('Another one', 'wnext', {}, 'ghost')}</div></section>
  <div class="stack">${card('My own words', quick('word', 'Write a line, a dua or a reminder') + own.map(w => `<div class="row"><button type="button" class="t" data-a="edit" data-id="${esc(w.id)}">${esc(w.t)}</button>${heart(w)}${icb('x', 'Delete ' + w.t, 'remove', { id: w.id })}</div>`).join(''))}
  ${card('Show me each day', chips([['', 'Everything'], ['verses', 'Verses'], ['fav', 'Favourites'], ['own', 'My own']], src, 'wsrc') + `<p class="hint">${src === 'fav' && !favs().length ? 'You have no favourites yet, so you see everything until you tap a heart.' : src === 'own' && !own.length ? 'You haven’t written any yet, so you see everything until you add one.' : 'This starts tomorrow. Tap Another one to change today’s line.'}</p>`)}
  ${card('Library', chips([['fav', 'Favourites'], ...KINDS], f, 'wkind') + (shown.map(x => `<div class="row"><span class="t">${esc(x.t)}${x.s || x.own ? `<small>${refOf(x)}</small>` : ''}</span>${heart(x)}</div>`).join('') || '<p class="soft">Tap a heart to keep a line here.</p>') + (f === 'Verses' ? '<p class="hint">Parts of verses, in the Saheeh International translation. Open the surah to read the whole verse.</p>' : ''))}</div>`;
}
FORMS.word = ['line', [['t', 'My words', 'text', 1]]];
const YEARACTS = {
  water: o => up(dayId(o.d), 'day', { d: o.d, water: Math.max(0, waterOn(o.d) + +o.v) }),
  nyear: o => { flush(); S.ui.ny = o.v; render(); },
  yrdel: o => { const l = yDoc(o.y)[o.l] || [], t = l[+o.i]; patch('yr-' + o.y, { [o.l]: l.filter((_, i) => i !== +o.i) }); toast('Deleted ' + t, 'Undo', () => patch('yr-' + o.y, { [o.l]: l })); },
  wfav: o => keepLine({ fav: { [o.id]: !wDoc().fav?.[o.id] } }),
  wsrc: o => keepLine({ src: o.v }), wkind: o => { S.ui.wk = o.v; render(); },
  wnext: () => { const cur = wordToday().id, l = poolOf(wDoc().src).filter(x => x.id !== cur); if (!l.length) return toast('This is your only line. Add another one first.'); up('words', 'words', { day: { d: today(), id: l[Math.floor(Math.random() * l.length)].id } }); },
  wread: o => { location.hash = 'quran'; setTimeout(() => ACTS.qopen({ n: o.s, v: o.v }), 60); },
  fooddel: () => openDlg(`<div class="sheet"><header><h2 id="dlgt">Delete your old food log?</h2>${icb('x', 'Close', 'close')}</header><p>This removes everything you logged under Nutrition, including your own foods and calorie targets. It can’t be undone. Your water, weight and training stay.</p><footer>${btn('Keep it', 'close', {}, 'ghost')}${btn('Delete it', 'foodgone', {}, 'main')}</footer></div>`),
  foodgone: () => { foodDays().forEach(x => patch(x.id, { items: Object.fromEntries(Object.keys(x.items).map(k => [k, null])) })); all('food').forEach(x => del(x.id, 1)); if (get('profile')?.hist) patch('profile', { hist: null }); closeDlg(); toast('Your old food log is deleted.'); },
};
const foodDays = () => all('day').filter(x => Object.values(x.items || {}).some(Boolean));
const oldFood = () => { const n = foodDays().length, m = all('food').length; return n || m ? card('Old food log', `<p class="soft">Nutrition is gone from the planner. ${n ? `Your ${plural(n, 'logged day')} of food ${n === 1 ? 'is' : 'are'}` : 'Your saved foods are'} still stored on this device and in your backups.</p><div class="acts">${btn('Delete it for good', 'fooddel')}</div>`) : ''; };
const YEARSUBMIT = {
  yrlist: (o, t) => up('yr-' + o.y, 'yr', { y: +o.y, [o.l]: [...(yDoc(o.y)[o.l] || []), t] }),
  word: (o, t) => { keepLine(); put({ k: 'word', t }); },
};
document.addEventListener('input', e => { const { yr, y } = e.target.dataset; if (yr) { const v = e.target.value; later('yr' + y + yr, () => up('yr-' + y, 'yr', { y: +y, [yr]: v })); } });
Object.assign(PAGES, { newyear: yearPage, words: wordsPage });
