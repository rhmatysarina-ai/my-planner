// Deen: prayer checklist and times, qibla compass, the Quran and the words of the prayer.
// Prayer times and the qibla are worked out on this device (vendor/adhan.min.js). The location never leaves it.
const PR = [['f', 'Fajr', 2], ['d', 'Dhuhr', 4], ['a', 'Asr', 4], ['m', 'Maghrib', 3], ['i', 'Isha', 4]];
const METHODS = [['MuslimWorldLeague', 'Muslim World League'], ['MoonsightingCommittee', 'Moonsighting Committee'], ['Turkey', 'Diyanet (Turkey)'], ['Egyptian', 'Egypt'], ['UmmAlQura', 'Umm al-Qura (Makkah)'], ['Karachi', 'Karachi'], ['NorthAmerica', 'ISNA (North America)'], ['Dubai', 'Dubai'], ['Qatar', 'Qatar'], ['Kuwait', 'Kuwait'], ['Singapore', 'Singapore, Malaysia, Indonesia'], ['France', 'France (12°)'], ['F15', '15° for Fajr and Isha']];
const CITIES = [['Amsterdam', 52.37, 4.9], ['Antwerp', 51.22, 4.4], ['Barcelona', 41.39, 2.17], ['Belfast', 54.6, -5.93], ['Berlin', 52.52, 13.4], ['Birmingham', 52.48, -1.9], ['Brussels', 50.85, 4.35], ['Cairo', 30.04, 31.24], ['Cologne', 50.94, 6.96], ['Copenhagen', 55.68, 12.57], ['Cork', 51.9, -8.47], ['Dubai', 25.2, 55.27], ['Dublin', 53.35, -6.26], ['Eindhoven', 51.44, 5.48], ['Frankfurt', 50.11, 8.68], ['Glasgow', 55.86, -4.25], ['Groningen', 53.22, 6.57], ['Istanbul', 41.01, 28.98], ['Jakarta', -6.21, 106.85], ['Kuala Lumpur', 3.14, 101.69], ['Leeds', 53.8, -1.55], ['Lisbon', 38.72, -9.14], ['London', 51.51, -0.13], ['Madrid', 40.42, -3.7], ['Makkah', 21.42, 39.83], ['Manchester', 53.48, -2.24], ['Milan', 45.46, 9.19], ['Munich', 48.14, 11.58], ['New York', 40.71, -74.01], ['Oslo', 59.91, 10.75], ['Paris', 48.86, 2.35], ['Rabat', 34.02, -6.84], ['Rome', 41.9, 12.5], ['Rotterdam', 51.92, 4.48], ['Stockholm', 59.33, 18.07], ['The Hague', 52.08, 4.31], ['Toronto', 43.65, -79.38], ['Utrecht', 52.09, 5.12], ['Vienna', 48.21, 16.37], ['Warsaw', 52.23, 21.01], ['Zurich', 47.38, 8.54]];
const deen = () => get('deen') || {};
const extras = () => { const e = deen().ex; return e && e.join() !== 'Morning adhkar,Evening adhkar,Witr' ? e : ['Morning adhkar', 'Evening adhkar']; };       // the first version's list also had Witr
const adhkarOf = e => { const m = /(morning|evening)\s+a\w*k\w*r/i.exec(e); return m ? m[1][0].toLowerCase() : ''; };
const prayDoc = d => get('pray-' + d) || {};
const prayed = d => PR.filter(p => prayDoc(d).p?.[p[0]]).length;
const paused = d => !!prayDoc(d).off;
const setPray = (d, f) => up('pray-' + d, 'pray', { d, ...f });
const hasPlace = () => Number.isFinite(deen().lat) && Number.isFinite(deen().lon);
const clock = t => p2(t.getHours()) + ':' + p2(t.getMinutes());

// ---------- Ramadan dates ----------
// Your own dates come first (the training plan's Ramadan phase, or the ones typed here), then the Umm al-Qura calendar.
let hijriMonth; try { hijriMonth = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { month: 'numeric' }); } catch {}
const isRam = d => hijriMonth?.format(D(d)) === '9';
const ramKnown = [];
function ramCalc(d) {
  const hit = ramKnown.find(r => r.at <= d && d <= r.to); if (hit) return hit;
  let a = d, n = 0; if (isRam(a)) while (isRam(plus(a, -1))) a = plus(a, -1); else while (!isRam(a) && n++ < 400) a = plus(a, 1);
  let b = a; while (isRam(plus(b, 1))) b = plus(b, 1);
  const r = { at: d < a ? d : a, from: a, to: b }; if (n < 400) ramKnown.push(r); return r;
}
const ramOwn = () => { const l = phases(); return [...l.map((p, i) => p.fast && { from: p.from, to: p.to || (l[i + 1] ? plus(l[i + 1].from, -1) : plus(p.from, 29)), plan: true }), deen().ram].filter(Boolean); };
function ramFor(d) { const own = ramOwn(), now = own.find(r => r.from <= d && d <= r.to); if (now) return now; const c = ramCalc(d); return own.find(r => Math.abs(days(r.from, c.from)) < 45) || c; }
const inRam = d => { const r = ramFor(d); return r.from <= d && d <= r.to; };
const hijri = d => { try { return D(d).toLocaleDateString('en-GB-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' }); } catch { return ''; } };

// ---------- Prayer times ----------
const place = () => new adhan.Coordinates(deen().lat, deen().lon);
function prayerTimes(d) {
  if (!hasPlace()) return null;
  const s = deen(), m = s.m || 'MuslimWorldLeague', c = place(), q = m === 'France' || m === 'F15' ? new adhan.CalculationParameters('Other', m === 'France' ? 12 : 15, m === 'France' ? 12 : 15) : adhan.CalculationMethod[m]();
  q.madhab = s.asr === 'h' ? adhan.Madhab.Hanafi : adhan.Madhab.Shafi; q.highLatitudeRule = adhan.HighLatitudeRule.recommended(c); q.polarCircleResolution = adhan.PolarCircleResolution.AqrabYaum;
  const j = s.adj || {}; q.adjustments = { fajr: num(j.f), sunrise: 0, dhuhr: num(j.d), asr: num(j.a), maghrib: num(j.m), isha: num(j.i) + (m === 'UmmAlQura' && inRam(d) ? 30 : 0) };
  const t = new adhan.PrayerTimes(c, D(d), q); return { f: t.fajr, s: t.sunrise, d: t.dhuhr, a: t.asr, m: t.maghrib, i: t.isha };
}
function nextPrayer(now = new Date()) {
  const d = today(), t = prayerTimes(d); if (!t) return null;
  const p = PR.find(x => t[x[0]] > now); return p ? { d, k: p[0], n: p[1], t: t[p[0]] } : { d: plus(d, 1), k: 'f', n: 'Fajr', t: prayerTimes(plus(d, 1)).f };
}
const until = t => { const m = Math.max(0, Math.ceil((t - Date.now()) / 6e4)); return m >= 60 ? `in ${Math.floor(m / 60)} h ${m % 60} min` : m ? `in ${m} min` : 'now'; };
const prayLine = () => { const n = nextPrayer(), d = today(), s = paused(d) ? 'Paused today' : `${prayed(d)} of 5 prayed`; return `<a class="npr" href="#deen">${ic('deen')}<span>${n ? `<b>${n.n} ${clock(n.t)}</b> <span class="npt">${until(n.t)}</span>` : '<b>Prayers</b>'}</span><small>${s}</small></a>`; };
let lastNext = '';
setInterval(() => {
  if (!['home', 'deen'].includes(route()) || !hasPlace()) return; const n = nextPrayer(), k = n.d + n.k;
  if (lastNext && lastNext !== k && !$('#dlg').open && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) render(); lastNext = k;
  $$('.npt').forEach(e => e.textContent = until(n.t));
}, 15e3);

// ---------- Pages ----------
const DTABS = [['deen', 'Prayers'], ['qibla', 'Qibla'], ['quran', 'Quran'], ['salah', 'How to pray']];
const deenHead = (t, x = '') => `<div class="title cht0"><h1>${t}</h1>${x}</div><nav class="chips scroll dtabs" aria-label="Deen">${DTABS.map(([k, l]) => `<a class="chip" href="#${k}" ${route() === k ? 'aria-current="page"' : ''}>${l}</a>`).join('')}</nav>`;
const placeAsk = why => card(why, `<p>Your location is only used on this device and is saved rounded to about 1 km.</p><div class="acts">${btn(ic('pin') + 'Use my location', 'dloc', {}, 'main')}${btn('Choose a city', 'dset')}</div>`, '', 'ask');
function prayStreak() { let n = 0, d = today(); if (prayed(d) < 5 && !paused(d)) d = plus(d, -1); for (let i = 0; i < 4000 && (paused(d) || prayed(d) === 5); i++, d = plus(d, -1)) if (!paused(d)) n++; return n; }
const dayFast = d => phaseOn(d)?.fast ? fasting(d) : !prayDoc(d).nf;
function fastsOwed() {
  const r = ramFor(plus(today(), -330)); if (r.from > today()) return null;
  let n = 0; for (let d = r.from; d <= r.to && d <= today(); d = plus(d, 1)) if (!dayFast(d)) n++;
  return { from: r.from, n, made: Math.min(n, num(deen().mk?.[r.from])) };
}
function deenPage() {
  const now = today(), d = S.ui.pd && S.ui.pd < now ? S.ui.pd : now, t = prayerTimes(d), nx = nextPrayer(), x = prayDoc(d), off = paused(d), ram = inRam(d), wk = Array.from({ length: 7 }, (_, i) => plus(now, i - 6)), owed = fastsOwed(), soon = ramFor(now), left = days(now, soon.from);
  const hero = nx ? `<section class="hero dnh"><small>${esc(hijri(now))}</small><h2>${nx.n} <b>${clock(nx.t)}</b></h2><p class="npt">${until(nx.t)}</p>${soon.from <= now && now <= soon.to ? `<p>Day ${days(soon.from, now) + 1} of Ramadan</p>` : left > 0 && left <= 60 ? `<p>${plural(left, 'day')} until Ramadan</p>` : ''}</section>` : '';
  const list = PR.map(([k, n]) => `<div class="cht ${x.p?.[k] ? 'on' : ''}"><button type="button" class="chb" role="checkbox" aria-checked="${!!x.p?.[k]}" data-a="pray" data-d="${d}" data-k="${k}" ${off ? 'disabled' : ''}><span class="cb">${ic('check')}</span><span class="t">${n}${ram && dayFast(d) && k === 'f' ? '<small>Suhoor ends</small>' : ram && dayFast(d) && k === 'm' ? '<small>Iftar</small>' : k === 'd' && wd(d) === 4 ? '<small>Friday: Jumu‘ah at the mosque replaces it</small>' : ''}</span>${t ? `<time>${clock(t[k])}</time>` : ''}</button></div>`).join('');
  return deenHead('Prayers', btn(ic('prefs') + 'Settings', 'dset')) + (hasPlace() ? hero : placeAsk('See your prayer times')) + `<div class="grid two chg"><section class="card"><header><h2>${d === now ? 'Today' : long(d)}</h2>${icb('left', 'Earlier', 'pday', { v: -1 })}${d < now ? icb('right', 'Later', 'pday', { v: 1 }) : ''}</header>
    ${off ? '<p class="soft">Paused. This day doesn’t break your streak.</p>' : ''}<div class="chl">${list}</div>${t ? `<p class="soft">Sunrise ${clock(t.s)}. ${esc(deen().place || 'Your location')}, ${esc(METHODS.find(m => m[0] === (deen().m || 'MuslimWorldLeague'))[1])}.</p>` : ''}
    ${extras().length ? `<h3>Extra</h3>${extras().map(e => `<div class="row ${x.x?.[e] ? 'done2' : ''}">${ck(x.x?.[e], e, 'pextra', { d, e })}<span class="t">${esc(e)}</span>${adhkarOf(e) ? icb('info', 'What is ' + e + ' and how to do it', 'adhkar', { d, e }) : ''}</div>`).join('')}` : ''}
    <div class="acts">${btn(off ? 'Resume prayers' : 'Not praying today', 'ppause', { d }, 'ghost')}${t && d === now ? btn(ic('plan') + 'Remind me', 'prcal', {}, 'ghost') : ''}</div>${off ? '' : '<p class="hint">Use Not praying today for your period. It keeps your streak.</p>'}</section>
    <div class="stack">${card('Last 7 days', `<div class="pw">${wk.map(y => `<button type="button" data-a="pgo" data-d="${y}" aria-label="${long(y)}: ${paused(y) ? 'paused' : prayed(y) + ' of 5'}" ${y === d ? 'aria-current="date"' : ''}><span>${WD[wd(y)][0]}</span>${PR.map(p => `<i class="${paused(y) ? 'z' : prayDoc(y).p?.[p[0]] ? 'on' : ''}"></i>`).join('')}</button>`).join('')}</div><p class="soft">${plural(prayStreak(), 'day')} in a row with all five.</p>`)}
    ${ram ? fastBox(d) || card('Fasting', `<div class="chips">${[[1, 'Fasting'], [0, 'Not fasting']].map(([v, l]) => `<button type="button" class="chip" aria-pressed="${dayFast(d) === !!v}" data-a="pfast" data-d="${d}" data-v="${v}">${l}</button>`).join('')}</div>`) : ''}
    ${owed && owed.n ? card('Fasts to make up', `<p class="fig">${owed.n - owed.made}</p><p class="soft">${owed.n} not fasted, ${owed.made} made up.</p><div class="acts">${owed.made < owed.n ? btn('I made one up', 'pmade', { f: owed.from, v: owed.made + 1 }) : ''}${owed.made ? btn('Undo one', 'pmade', { f: owed.from, v: owed.made - 1 }, 'ghost') : ''}</div>`) : ''}</div></div>`;
}

// ---------- Qibla ----------
let Q = null; // {h: heading, turn: drawn angle, msg}
const COMPASS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
function qiblaPage() {
  if (!hasPlace()) return deenHead('Qibla') + placeAsk('Find the qibla');
  const b = adhan.Qibla(place()), tick = Array.from({ length: 72 }, (_, i) => `<path d="M150 ${i % 18 ? 26 : 22}V${i % 6 ? 32 : 38}" transform="rotate(${i * 5} 150 150)" class="${i % 6 ? '' : 'big'}"/>`).join('');
  return deenHead('Qibla', btn(ic('pin') + 'Update location', 'dloc')) + `<section class="hero qb" id="qb"><p id="qmsg" aria-live="polite">${Q?.on ? 'Hold your phone flat.' : 'Start the compass, then turn until the Kaaba is at the top.'}</p>
    <svg viewBox="0 0 300 300" role="img" aria-label="Qibla is ${Math.round(b)} degrees from north"><path d="M150 0l11 17h-22z" class="ptr"/><g id="qdial" style="transform:rotate(${Q?.turn || 0}deg)"><circle cx="150" cy="150" r="126" class="rim"/>${tick}${['N', 'E', 'S', 'W'].map((l, i) => `<text x="150" y="60" transform="rotate(${i * 90} 150 150)" class="${i ? '' : 'n'}">${l}</text>`).join('')}<g transform="rotate(${b} 150 150)"><path d="M150 150V78" class="way"/><g transform="translate(150 60)"><rect x="-17" y="-17" width="34" height="34" rx="3" class="ka"/><path d="M-17 -7h34" class="kb"/></g></g></g><circle cx="150" cy="150" r="5" class="ptr"/></svg>
    ${Q?.on ? '' : btn('Start compass', 'qstart', {}, 'main')}<small>${Math.round(b)}° from north, to the ${COMPASS[Math.round(b / 45) % 8]}. ${esc(deen().place || '')}</small></section>
    <p class="hint">Keep away from metal, magnets and magnetic phone cases. If it jumps around, move your phone in a figure of eight. A phone compass can be several degrees off, so compare it with a mosque or a street map when you can.</p>`;
}
function onTurn(e) {
  if (!Q?.on) return; if (route() !== 'qibla') return stopTurn();
  let h = typeof e.webkitCompassHeading === 'number' && e.webkitCompassHeading >= 0 ? e.webkitCompassHeading : e.absolute && e.alpha != null ? 360 - e.alpha : null; if (h == null) return;
  h = (h + (screen.orientation?.angle || 0)) % 360; Q.h = h; Q.seen = true;
  const goal = -h, dif = ((goal - Q.turn) % 360 + 540) % 360 - 180; Q.turn += dif * .35;
  const dial = $('#qdial'); if (!dial) return; dial.style.transform = `rotate(${Q.turn}deg)`;
  const off = ((adhan.Qibla(place()) - h) % 360 + 540) % 360 - 180, ok = Math.abs(off) <= 4, msg = ok ? 'You are facing the qibla.' : Math.abs(off) > 170 ? 'Turn around.' : `Turn ${off > 0 ? 'right' : 'left'}, about ${Math.ceil(Math.abs(off) / 5) * 5}°.`;
  $('#qb').classList.toggle('ok', ok); const m = $('#qmsg'); if (m.textContent !== msg && !(Q.at > e.timeStamp - 250)) { m.textContent = msg; Q.at = e.timeStamp; }
}
function stopTurn() { removeEventListener('deviceorientation', onTurn); removeEventListener('deviceorientationabsolute', onTurn); Q = null; }

// ---------- Quran ----------
const forPrayer = [1, 112, 113, 114, 108, 103, 110, 109, 111, 106, 105, 107, 97, 95, 94, 93, 99, 102];
const BASMALA = ['بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ', 'Bismillaahir-raḥmaanir-raḥeem', 'In the name of Allah, the Entirely Merciful, the Especially Merciful'];
const heavy = s => esc(s).replace(/[ḥṣḍṭẓḤṢḌṬẒ]/g, c => `<u>${c.normalize('NFD')[0]}</u>`);
const quran = {};
async function loadSurah(n) {
  if (quran[n]?.v || quran[n]?.wait) return; quran[n] = { wait: true };
  try { const r = await fetch(`quran/${n}.json`); if (!r.ok) throw 0; quran[n] = { v: await r.json() }; } catch { quran[n] = { bad: true }; }
  render(); const l = S.ui.goto; if (l?.s === n) { S.ui.goto = null; setTimeout(() => $('#ay-' + l.v)?.scrollIntoView({ block: 'start' }), 60); }
}
// Fills the offline copy once, a few surahs at a time.
let filling = false;
async function keepQuran() {
  if (filling || window.claude || !('caches' in window) || !navigator.onLine || !navigator.serviceWorker?.controller) return; filling = true;
  try { const c = await caches.open('quran-1'), have = new Set((await c.keys()).map(r => r.url)), need = SURAHS.map((_, i) => new URL(`quran/${i + 1}.json`, location.href).href).filter(u => !have.has(u)); for (let i = 0; i < need.length; i += 6) await c.addAll(need.slice(i, i + 6)); } catch { filling = false; }
}
const ayah = (v, i, sh, mark) => `<article class="ay ${mark ? 'mark' : ''}" id="ay-${i}"><button type="button" class="an" data-a="qmark" data-v="${i}" aria-label="Keep my place at verse ${i}" aria-pressed="${mark}">${i}</button><div>${sh.tr !== false ? `<p class="tr">${heavy(v[1])}</p>` : ''}${sh.ar !== false ? `<p class="ar" lang="ar" dir="rtl">${esc(v[0])}</p>` : ''}${sh.en !== false ? `<p class="en">${esc(v[2])}</p>` : ''}</div></article>`;
const KEY = `<details class="card"><summary>How to read the pronunciation</summary><div class="stack"><p><b>aa, ee, oo</b> are long: hold them about twice as long as a, i, u.</p><p><b>Underlined letters</b> (<u>s</u>, <u>d</u>, <u>t</u>, <u>z</u>) are the deep, heavy ones. Underlined <u>h</u> is a strong, breathy h from the throat.</p><p><b>‘</b> is the letter ‘ayn, squeezed from the throat. <b>’</b> is a short stop, as in uh-oh.</p><p><b>kh</b> is like ch in loch, <b>gh</b> like a soft French r, <b>q</b> a deep k, <b>dh</b> like th in this, <b>th</b> like th in think.</p><p>It shows how words join when you recite, with a comma where you can pause. Letters can’t show every sound, so listen to a reciter too, or ask someone to check you.</p></div></details>`;
function quranPage() {
  const s = deen(), sh = s.show || {}, n = S.ui.su, mem = s.mem || {};
  if (n) {
    const q = quran[n], [nm, en, c] = SURAHS[n - 1]; if (!q) loadSurah(n);
    const chip = (k, l) => `<button type="button" class="chip" aria-pressed="${sh[k] !== false}" data-a="qshow" data-k="${k}">${l}</button>`;
    return `<div class="title cht0"><div><h1>${esc(nm)}</h1><p>${esc(en)}, ${plural(c, 'verse')}</p></div>${btn(ic('left') + 'All surahs', 'qopen', { n: 0 })}</div><div class="qbar"><div class="chips scroll">${chip('tr', 'Phonetic')}${chip('ar', 'Arabic')}${chip('en', 'English')}</div>${btn('A−', 'qsize', { v: -1 })}${btn('A+', 'qsize', { v: 1 })}</div>
      ${q?.v ? `<section class="card qr" style="--q:${1 + .12 * num(s.sz)}">${n !== 1 && n !== 9 ? `<div class="bas">${sh.tr !== false ? `<p class="tr">${heavy(BASMALA[1])}</p>` : ''}${sh.ar !== false ? `<p class="ar" lang="ar" dir="rtl">${BASMALA[0]}</p>` : ''}${sh.en !== false ? `<p class="en">${BASMALA[2]}</p>` : ''}</div>` : ''}${q.v.map((v, i) => ayah(v, i + 1, sh, s.last?.s === n && s.last.v === i + 1)).join('')}</section>` : q?.bad ? empty('This surah could not be loaded. Check your connection.', btn('Try again', 'qretry', { n })) : '<p class="loading">Opening…</p>'}
      <div class="acts qn">${n > 1 ? btn(ic('left') + esc(SURAHS[n - 2][0]), 'qopen', { n: n - 1 }) : ''}${btn(ic('check') + (mem[n] ? 'I know this by heart' : 'Mark as learned'), 'qmem', { n }, mem[n] ? 'main' : '')}${n < 114 ? btn(esc(SURAHS[n][0]) + ic('right'), 'qopen', { n: n + 1 }) : ''}</div><p class="hint">Tap a verse number to keep your place. To test yourself, hide the phonetic text or the English.</p>${KEY}`;
  }
  const rowOf = i => { const [nm, en, c] = SURAHS[i - 1]; return `<button type="button" class="su" data-a="qopen" data-n="${i}"><b>${i}</b><span class="t">${esc(nm)}<small>${esc(en)}</small></span>${mem[i] ? ic('check') : ''}<small>${plural(c, 'verse')}</small></button>`; };
  const known = forPrayer.filter(i => mem[i]).length;
  return deenHead('Quran') + (s.last ? `<button type="button" class="card cont" data-a="qopen" data-n="${s.last.s}" data-v="${s.last.v}"><span class="t"><b>Continue reading</b><small>${esc(SURAHS[s.last.s - 1][0])}, verse ${s.last.v}</small></span>${ic('right')}</button>` : '') + `<div class="grid two chg">${card('Learn for your prayers', `<p class="soft">Start with Al-Fatihah, said in every rak‘ah. Then add short surahs. ${known} of ${forPrayer.length} learned.</p>${forPrayer.map(rowOf).join('')}<button type="button" class="su" data-a="qopen" data-n="2" data-v="255"><b>2</b><span class="t">Ayat al-Kursi<small>Al-Baqarah, verse 255</small></span></button>`)}
    <section class="card"><header><h2>All surahs</h2></header><input id="qf" type="search" placeholder="Search by name or number" aria-label="Search surahs" autocomplete="off"><div id="qlist">${SURAHS.map((_, i) => rowOf(i + 1)).join('')}</div></section></div><p class="hint">Arabic: Uthmani text (Hafs). English: Saheeh International. The pronunciation is made from the Arabic by the reading rules and was compared with the Tanzil transliteration.</p>`;
}

// ---------- How to pray ----------
const TASBIH = [['Subḥaanallaah', 'Glory be to Allah', 33], ['Al-ḥamdu lillaah', 'All praise is for Allah', 33], ['Allaahu akbar', 'Allah is the greatest', 34]];
function salahPage() {
  const tb = S.ui.tb || { i: 0, n: 0 }, T3 = TASBIH[tb.i], say = ([t, w, l, f], i) => `<article class="wd"><h3>${i ? i + '. ' : ''}${esc(t)}</h3>${w ? `<p class="soft">${esc(w)}</p>` : ''}${l.map(p => `<div class="qr"><p class="tr">${heavy(p[1])}</p><p class="ar" lang="ar" dir="rtl">${esc(p[0])}</p><p class="en">${esc(p[2])}</p></div>`).join('')}${f ? btn('Open Al-Fatihah', 'goq', { n: 1 }) : ''}</article>`;
  return deenHead('How to pray') + card('How many rak‘ahs', `<div class="rk">${PR.map(p => `<div><b>${p[2]}</b><span>${p[1]}</span></div>`).join('')}</div><p class="soft">These are the required ones. A rak‘ah is one round of standing, bowing and two prostrations.</p>`) + `<div class="grid two">${card('What to say, in order', WORDS.steps.map((s, i) => say(s, i + 1)).join('') + '<p class="hint">Schools differ a little in wording and movements. Follow what you were taught, or ask at your mosque.</p>')}<div class="stack">
    ${card('Dhikr counter', `<button type="button" class="tas" data-a="tasbih"><span class="tr">${T3 ? heavy(T3[0]) : 'Done'}</span><b>${T3 ? tb.n : 100}</b><small>${T3 ? `of ${T3[2]}. ${T3[1]}` : 'Tap to start again'}</small></button>${btn('Start again', 'tasreset', {}, 'ghost')}`)}${card('Other words', WORDS.after.map(s => say(s)).join(''))}${KEY}</div></div>`;
}

// ---------- Adhkar guide ----------
let AD = null; // {w: 'm' or 'e', d, e, n: counts}
const adList = w => WORDS.adhkar.filter(a => !a.only || a.only === w);
const adBtn = (a, i) => { const n = AD.n[i] || 0, ok = n >= a.n; return `<button type="button" class="adc ${ok ? 'on' : ''}" data-a="adtap" data-i="${i}" aria-label="${esc(a.t)}: ${n} of ${a.n}">${ok ? ic('check') + 'Done' : a.n === 1 ? 'Tap when said' : `Tap each time <b>${n} of ${a.n}</b>`}</button>`; };
async function adhkarDlg(o) {
  const w = adhkarOf(o.e), m = w === 'm'; await Promise.all([2, 112, 113, 114].map(loadSurah)); AD = { w, d: o.d, e: o.e, n: S.ui['ad' + w + o.d] || (S.ui['ad' + w + o.d] = []) };
  const words = p => `<div class="qr"><p class="tr">${heavy(p[1])}</p><p class="ar" lang="ar" dir="rtl">${esc(p[0])}</p><p class="en">${esc(p[2])}</p></div>`;
  const surah = ([s, v]) => { const q = quran[s]?.v; return !q ? `<p class="soft">Open ${esc(SURAHS[s - 1][0])} under Quran when you are online.</p>` : `${v ? '' : `<h4>${esc(SURAHS[s - 1][0])}</h4>` + words(BASMALA)}${(v ? [q[v - 1]] : q).map(words).join('')}`; };
  openDlg(`<div class="sheet"><header><h2 id="dlgt">${m ? 'Morning' : 'Evening'} adhkar</h2>${icb('x', 'Close', 'close')}</header>
    <p>Adhkar means remembrance: short words and verses you say to remember Allah, thank Him and ask for His protection. They are recommended, not required.</p>
    <dl class="adk"><dt>When</dt><dd>${m ? 'After Fajr, best before sunrise. Later in the morning is fine if you missed it.' : 'After Asr, best before sunset. Later in the evening is fine if you missed it.'}</dd><dt>How</dt><dd>Sit anywhere, or say them on the way somewhere. You don’t need wudu. Read each one softly from the screen and tap to count.</dd><dt>How long</dt><dd>About 10 minutes. To start small, do only the first two.</dd></dl>
    ${adList(w).map((a, i) => `<article class="wd"><h3>${i + 1}. ${esc(!m && a.te || a.t)}</h3><p class="soft">${a.n === 1 ? 'Once' : a.n + ' times'}. ${esc(a.w || '')}</p>${a.q ? a.q.map(surah).join('') : words(!m && a.e || a.m)}${adBtn(a, i)}</article>`).join('')}
    <p class="hint">This is a short set for beginners. The words are from Hisn al-Muslim (Fortress of the Muslim), which has more. On your period you can still say the remembrances. Schools differ on reciting Quran verses then, so follow what you were taught.</p>
    <footer>${btn('Mark as done', 'addone', {}, 'main')}</footer></div>`);
}

// ---------- Settings ----------
function deenDlg() {
  const s = deen(), r = ramFor(today()), j = s.adj || {};
  openDlg(`<form class="sheet" data-f="deenset"><header><h2 id="dlgt">Prayer settings</h2>${icb('x', 'Close', 'close')}</header>${btn(ic('pin') + 'Use my location', 'dloc')}
    <div class="flds"><div class="fld wide"><label for="dc">City</label><select id="dc" name="city">${opts([['', hasPlace() ? `Keep ${s.place || 'my location'}` : 'Choose a city'], ...CITIES.map(c => c[0])], '')}</select></div>
    <div class="fld wide"><label for="dm">Calculation method</label><select id="dm" name="m">${opts(METHODS, s.m || 'MuslimWorldLeague')}</select></div><div class="fld wide"><label for="da">Asr</label><select id="da" name="asr">${opts([['s', 'Standard (Shafi‘i, Maliki, Hanbali)'], ['h', 'Later (Hanafi)']], s.asr || 's')}</select></div></div>
    <p class="hint">Mosques use different methods. Pick the one closest to your mosque’s timetable, then correct any minutes that differ.</p>
    <details ${Object.values(j).some(Boolean) ? 'open' : ''}><summary>Correct by minutes</summary><div class="flds five">${PR.map(([k, n]) => `<div class="fld"><label for="dj${k}">${n}</label><input id="dj${k}" name="j${k}" type="number" min="-60" max="60" value="${num(j[k]) || ''}" placeholder="0"></div>`).join('')}</div></details>
    <details><summary>Type a place yourself</summary><div class="flds"><div class="fld"><label for="dla">Latitude</label><input id="dla" name="lat" placeholder="52.37" autocomplete="off"></div><div class="fld"><label for="dlo">Longitude</label><input id="dlo" name="lon" placeholder="4.90" autocomplete="off"></div></div></details>
    <div class="fld"><label for="dx">Extra things to tick, one per line</label><textarea id="dx" name="ex" rows="3">${esc(extras().join('\n'))}</textarea></div>
    ${r.plan ? `<p class="hint">Ramadan: ${range(r.from, r.to)}. These dates come from your training plan (Training, Phases and dates).</p>` : ramDates(r)}<footer><button class="b main">Save</button></footer></form>`);
}
const ramDates = r => `<div class="flds"><div class="fld"><label for="rf">Ramadan starts</label><input type="date" id="rf" name="rfrom" value="${r.from}" required></div><div class="fld"><label for="rt">Last day</label><input type="date" id="rt" name="rto" value="${r.to}" required></div></div>`;
function saveRam(fd) { const from = fd.get('rfrom'), to = fd.get('rto'); if (!from) return true; const n = days(from, to); if (n < 27 || n > 30) { toast('Ramadan is 29 or 30 days. Check the dates.'); return false; } const r = ramFor(today()); if (r.from !== from || r.to !== to) up('deen', 'deen', { ram: { from, to } }); return true; }
function near(lat, lon) { const c = CITIES.map(c => [c[0], Math.hypot(c[1] - lat, (c[2] - lon) * Math.cos(lat * Math.PI / 180)) * 111]).sort((a, b) => a[1] - b[1])[0]; return c[1] < 30 ? c[0] : 'My location'; }

const DEENACTS = {
  pray: o => setPray(o.d, { p: { [o.k]: !prayDoc(o.d).p?.[o.k] } }),
  pextra: o => setPray(o.d, { x: { [o.e]: !prayDoc(o.d).x?.[o.e] } }),
  adhkar: adhkarDlg,
  adtap: (o, el) => { const i = +o.i, l = adList(AD.w), a = l[i], n = AD.n[i] || 0; if (n >= a.n) return; AD.n[i] = n + 1; el.outerHTML = adBtn(a, i); if (n + 1 >= a.n) $(`[data-a=adtap][data-i="${i}"]`).focus({ preventScroll: true }); if (l.every((a, j) => (AD.n[j] || 0) >= a.n) && !prayDoc(AD.d).x?.[AD.e]) { setPray(AD.d, { x: { [AD.e]: true } }); toast('All done. It is ticked off for you.'); } },
  addone: () => { setPray(AD.d, { x: { [AD.e]: true } }); closeDlg(); },
  ppause: o => { const off = !paused(o.d); setPray(o.d, { off }); if (inRam(o.d) && dayFast(o.d) === off) { setFast(o.d, !off); toast(off ? 'Paused, and marked as not fasting.' : 'Prayers resumed, and marked as fasting.'); } },
  pfast: o => setFast(o.d, o.v === '1'),
  pmade: o => up('deen', 'deen', { mk: { [o.f]: +o.v } }),
  pday: o => { S.ui.pd = plus(S.ui.pd || today(), +o.v); if (S.ui.pd >= today()) S.ui.pd = null; render(); },
  pgo: o => { S.ui.pd = o.d === today() ? null : o.d; render(); },
  prcal: () => { const now = new Date(), l = []; for (let i = 0; i < 7; i++) { const d = plus(today(), i), t = prayerTimes(d); for (const [k, n] of PR) if (t[k] > now) l.push({ id: `pr-${d}-${k}`, t: n + ' prayer', d: iso(t[k]), s: clock(t[k]), e: hm((mins(clock(t[k])) + 10) % 1440), al: '0' }); } sendCal(l); },
  dset: deenDlg,
  dloc: () => {
    if (!navigator.geolocation) return toast('This device gives no location. Choose a city instead.'); toast('Finding your location…');
    navigator.geolocation.getCurrentPosition(p => { const lat = Math.round(p.coords.latitude * 100) / 100, lon = Math.round(p.coords.longitude * 100) / 100; up('deen', 'deen', { lat, lon, place: near(lat, lon) }); closeIf(); toast('Location saved.'); }, e => toast(e.code === 1 ? 'Location is off for this app. Choose a city instead, or allow it in your phone’s settings.' : 'Your location could not be found. Choose a city instead.'), { timeout: 15000, maximumAge: 6e5 });
  },
  qstart: async () => {
    try { if (window.DeviceOrientationEvent?.requestPermission && await DeviceOrientationEvent.requestPermission() !== 'granted') throw 0; } catch { return toast('The compass needs motion access. Close the app fully, open it again and tap Allow.'); }
    Q = { on: true, turn: 0 }; addEventListener('ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation', onTurn); render();
    setTimeout(() => { if (Q?.on && !Q.seen) { stopTurn(); render(); toast('No compass found here. Use the degrees below with another compass.'); } }, 4000);
  },
  goq: o => { S.ui.su = +o.n; location.hash = 'quran'; },
  qopen: o => { const n = +o.n; S.ui.su = n || null; if (n && o.v) { S.ui.goto = { s: n, v: +o.v }; if (quran[n]?.v) setTimeout(() => { $('#ay-' + o.v)?.scrollIntoView({ block: 'start' }); S.ui.goto = null; }, 60); } render(); if (!o.v) scrollTo(0, 0); },
  qretry: o => { delete quran[+o.n]; render(); },
  qshow: o => { const sh = deen().show || {}, on = sh[o.k] === false; if (!on && ['tr', 'ar', 'en'].filter(k => sh[k] !== false).length === 1) return toast('Keep at least one showing.'); up('deen', 'deen', { show: { [o.k]: on } }); },
  qsize: o => up('deen', 'deen', { sz: clamp(num(deen().sz) + +o.v, -2, 6) }),
  qmark: o => { up('deen', 'deen', { last: { s: S.ui.su, v: +o.v } }); toast('Your place is kept.'); },
  qmem: o => up('deen', 'deen', { mem: { [o.n]: !deen().mem?.[o.n] } }),
  tasbih: () => { const t = S.ui.tb || { i: 0, n: 0 }; S.ui.tb = !TASBIH[t.i] ? { i: 0, n: 0 } : t.n + 1 >= TASBIH[t.i][2] ? { i: t.i + 1, n: 0 } : { i: t.i, n: t.n + 1 }; render(); },
  tasreset: () => { S.ui.tb = null; render(); },
};
const setFast = (d, on) => phaseOn(d)?.fast ? patch('training', { fast: { [d]: on } }) : setPray(d, { nf: !on });
const DEENSUBMIT = {
  deenset: (o, t, el) => {
    const fd = new FormData(el), f = { m: fd.get('m'), asr: fd.get('asr'), adj: Object.fromEntries(PR.map(([k]) => [k, clamp(Math.round(num(fd.get('j' + k))), -60, 60)])), ex: [...new Set(String(fd.get('ex')).split('\n').map(s => s.trim()).filter(Boolean))] }, c = CITIES.find(c => c[0] === fd.get('city')), la = String(fd.get('lat')).trim(), lo = String(fd.get('lon')).trim();
    if (la || lo) { const lat = num(la), lon = num(lo); if (!la || !lo || Math.abs(lat) > 90 || Math.abs(lon) > 180) return toast('Check the latitude and longitude.'); Object.assign(f, { lat, lon, place: near(lat, lon) }); } else if (c) Object.assign(f, { lat: c[1], lon: c[2], place: c[0] });
    if (!saveRam(fd)) return; up('deen', 'deen', f); closeDlg(); toast('Saved.');
  },
};
document.addEventListener('input', e => { if (e.target.id !== 'qf') return; const q = e.target.value.trim().toLowerCase().replace(/[^a-z0-9]/g, ''); $$('#qlist .su').forEach((b, i) => { const s = SURAHS[i]; b.hidden = !!q && !(String(i + 1) === q || (s[0] + s[1]).toLowerCase().replace(/[^a-z0-9]/g, '').includes(q)); }); });
addEventListener('hashchange', () => { if (route() !== 'qibla' && Q) stopTurn(); if (route() === 'quran') setTimeout(keepQuran, 1500); });
Object.assign(PAGES, { deen: deenPage, qibla: qiblaPage, quran: quranPage, salah: salahPage });
