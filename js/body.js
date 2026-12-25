// Food targets, energy estimates and check-ins. Every burn figure here is an estimate and is labelled as one.
FORMS.profile = ['profile', [['sex', 'Formula', 'select', [['f', 'Female'], ['m', 'Male']]], ['born', 'Date of birth', 'date', 1], ['cm', 'Height (cm)', 'number', 1], ['kg', 'Weight used for the target (kg)', 'number', 1], ['af', 'Activity factor', 'number'], ['prot', 'Protein (g)', 'number'], ['fat', 'Fat (g)', 'number'], ['fmin', 'Fibre from (g)', 'number'], ['fmax', 'Fibre to (g)', 'number'], ['lp', 'Last period before you used this app', 'date']]];
FORMS.checkin = ['check-in', [['kg', 'Weight (kg)', 'number'], ['waist', 'Waist (cm)', 'number'], ['hips', 'Hips (cm)', 'number'], ['steps', 'Steps', 'number'], ['sleep', 'Sleep (hours)', 'number'],
  ['energy', 'Energy', 'select', [['', 'Skip'], [1, '1, very low'], [2, '2, low'], [3, '3, okay'], [4, '4, good'], [5, '5, great']]], ['skin', 'Skin', 'select', [['', 'Skip'], [1, '1, bad'], [2, '2, poor'], [3, '3, okay'], [4, '4, good'], [5, '5, clear']]],
  ['period', 'Period today', 'select', [['', 'Skip'], ['no', 'No'], ['yes', 'Yes']]], ['bleed', 'Bleeding', 'select', [['', 'Skip'], ['none', 'None'], ['spotting', 'Spotting'], ['light', 'Light'], ['medium', 'Medium'], ['heavy', 'Heavy']]], ['x', 'Notes', 'area']]];
const FIXED = { profile: () => ({}), checkin: id => ({ d: id.slice(3) }) };          // kinds with one document per fixed id
const FLOOR = 1800;                                                                   // never suggest eating less than this
const BASE = { sex: 'f', af: 1.6, prot: 100, fat: 65, fmin: 25, fmax: 30, bump: 0 };
const profile = () => { const p = get('profile'); return p?.born && num(p.cm) && num(p.kg) && { ...BASE, ...Object.fromEntries(Object.entries(p).filter(([, v]) => v != null && v !== '')) }; };
const ageOn = (born, d) => +d.slice(0, 4) - +born.slice(0, 4) - (d.slice(5) < born.slice(5) ? 1 : 0);
const checkins = () => all('checkin').sort(by(c => c.d));
const weighed = (a, b) => checkins().filter(c => c.d >= a && c.d <= b && num(c.kg) > 0);
const mean = l => sum(l) / l.length;
const avg7 = (d, least = 3) => { const w = weighed(plus(d, -6), d); return w.length >= least ? mean(w.map(c => c.kg)) : null; };
const bodyKg = d => avg7(d, 1) || num(profile()?.kg) || null;

// ---------- Target ----------
const bmr = (p, kg, d) => 10 * kg + 6.25 * num(p.cm) - 5 * ageOn(p.born, d) + (p.sex === 'm' ? 5 : -161);
function foodTarget(d = today(), p = profile(), ph = null, kg = null) {
  p = { ...BASE, ...p }; kg ||= avg7(d) ?? num(p.kg);
  const l = ph || phases(), at = (ph ? l.filter(x => x.from <= d).at(-1) : phaseOn(d)) || l[0], b = bmr(p, kg, d), burn = num(p.real) || b * num(p.af), def = num(at?.def);
  const raw = Math.round((burn - def + num(p.bump)) / 50) * 50, kcal = Math.max(FLOOR, raw);
  return { kcal, raw, p: num(p.prot), f: num(p.fat), c: Math.max(0, Math.round((kcal - 4 * num(p.prot) - 9 * num(p.fat)) / 4)), bmr: Math.round(b), burn: Math.round(burn), def, kg, floor: raw < FLOOR, ph: at?.id || '', phn: at?.n || '' };
}
// Targets are kept with the day they started, so earlier days keep the target they had.
function noteGoal(before) {
  const p = get('profile'); if (!p) return; const c = cfg(), g = { d: today(), kcal: c.kcal, p: c.p, c: c.c, f: c.f }, h = p.hist?.length ? p.hist : [{ ...before, d: '' }];
  patch('profile', { hist: [...h.filter(x => x.d !== today()), g] });
}
function setGoal(t) { const { kcal, p, c, f } = cfg(); up('settings', 'settings', { kcal: t.kcal, p: t.p, c: t.c, f: t.f }); noteGoal({ kcal, p, c, f }); patch('profile', { kg: Math.round(t.kg * 10) / 10, tph: t.ph, no: '' }); }
const goalOn = d => ({ ...cfg(), ...(get('profile')?.hist || []).filter(x => x.d <= d).at(-1) });
const goalKey = t => [t.ph, t.kcal, t.p, t.f].join(':');

// Losing more than 0.7 kg a week, two weeks in a row, on 7-day averages.
function fastLoss(d = today()) {
  const [a, b, c] = [0, 7, 14].map(n => avg7(plus(d, -n), 2)); if (a == null || b == null || c == null) return null;
  return b - a > .7 && c - b > .7 ? { w1: c - b, w2: b - a } : null;
}
// Real burn from three weeks or more of food and weight: average intake minus the energy in the weight trend (about 7,700 kcal per kg).
function realBurn(d = today()) {
  const end = plus(d, -1), w = weighed(plus(end, -27), end), span = w.length ? days(w[0].d, w.at(-1).d) + 1 : 0;
  const from = w[0]?.d || end, eat = []; for (let x = from; x <= end; x = plus(x, 1)) { const k = totals(x).kcal; if (k >= 800) eat.push(k); }
  const o = { span, weighs: w.length, eat: eat.length, ok: span >= 21 && w.length >= 8 && eat.length >= Math.max(17, Math.ceil(span * .8)) }; if (!o.ok) return o;
  const xs = w.map(c => days(from, c.d)), ys = w.map(c => num(c.kg)), mx = mean(xs), my = mean(ys), slope = sum(xs.map((x, i) => (x - mx) * (ys[i] - my))) / sum(xs.map(x => (x - mx) ** 2));
  o.week = slope * 7; o.intake = mean(eat); o.kcal = Math.round((o.intake - slope * 7700) / 10) * 10;
  const p = profile(), b = p && bmr(p, my, end); o.odd = !!b && (o.kcal < b * 1.15 || o.kcal > b * 2.4); return o;
}
function goalCard() {
  const p = profile(); if (!p) return ''; const t = foodTarget(), c = cfg(), l = fastLoss();
  if (l && !(p.lossAsk && days(p.lossAsk, today()) < 7)) return card('You’re losing weight quickly', `<p>Your 7-day average fell by ${l.w1.toFixed(1)} kg and then ${l.w2.toFixed(1)} kg in the last two weeks. That’s more than 0.7 kg a week, so eating more is a good idea.</p><div class="acts">${btn(`Eat ${r0(Math.max(FLOOR, c.kcal + 200))} kcal a day`, 'gmore', {}, 'main')}${btn(`Keep ${r0(c.kcal)}`, 'gloss')}</div>`, '', 'ask');
  if (t.kcal === c.kcal && t.p === c.p && t.f === c.f || p.no === goalKey(t) || (l && t.kcal < c.kcal)) return '';
  const why = p.tph && p.tph !== t.ph ? `${esc(t.phn)} uses a deficit of ${r0(t.def)} kcal.` : Math.abs(t.kg - num(p.kg)) >= .05 ? `Your 7-day average weight is now ${t.kg.toFixed(1)} kg.` : 'Your profile or plan gives a different target.';
  return card('New food target?', `<p>${why} That makes your target <b>${r0(t.kcal)} kcal</b> instead of ${r0(c.kcal)}, with ${r0(t.p)} g protein, ${r0(t.c)} g carbs and ${r0(t.f)} g fat.${t.floor ? ` The sum came out lower, and ${r0(FLOOR)} is the lowest this app suggests.` : ''}</p><div class="acts">${btn(`Use ${r0(t.kcal)}`, 'guse', {}, 'main')}${btn(`Keep ${r0(c.kcal)}`, 'gkeep')}</div>`, '', 'ask');
}
function burnCard(d) {
  const p = profile(); if (!p) return card('Your calorie target', `<p class="soft">Fill in your height, weight and age to work out a target, or load your setup file.</p><div class="acts">${btn('Fill in my profile', 'gprofile')}${setupFile()}</div>`);
  const t = foodTarget(), g = goalOn(d), k = workKcal(logOf(d)), r = realBurn(), li = (a, b, s = '') => `<div class="ln1"><span>${a}${s ? `<small>${s}</small>` : ''}</span><b>${b}</b></div>`;
  return card('How your target works', li('Energy at rest (estimate)', r0(t.bmr) + ' kcal', `${kgs(t.kg.toFixed(1))} kg, ${num(p.cm)} cm, age ${ageOn(p.born, today())}`) + li('Daily burn (estimate)', r0(t.burn) + ' kcal', num(p.real) ? 'From your own food and weight' : `× activity factor ${p.af}, exercise included`) + li('Deficit', '−' + r0(t.def) + ' kcal', esc(t.phn)) + (num(p.bump) ? li('Extra after fast weight loss', '+' + r0(p.bump) + ' kcal') : '') + li('Target', r0(g.kcal) + ' kcal', d === today() ? '' : 'for ' + fmt(d)) + (k ? li('Workout (estimate)', r0(k) + ' kcal', 'For information. It’s already in your daily burn.') : '')
    + `<h3 class="ch">Your real daily burn</h3>${r.ok ? `<p>About <b>${r0(r.kcal)} kcal</b> (estimate), from ${plural(r.eat, 'day')} of food averaging ${r0(r.intake)} kcal and a weight trend of ${r.week > 0 ? '+' : r.week < 0 ? '−' : ''}${Math.abs(r.week).toFixed(1)} kg a week.</p>${r.odd ? '<p class="hint">That’s unusual for your size, so some food or weigh-ins may be missing. It can’t be used for your target.</p>' : num(p.real) ? '' : btn('Base my target on this', 'greal', { v: r.kcal })}` : `<p class="soft">Shows after 3 weeks. So far: ${r.span} of 21 days between weigh-ins, ${r.weighs} of 8 weigh-ins and ${plural(r.eat, 'day')} of food. Days under 800 kcal are left out as incomplete.</p>`}${num(p.real) ? btn('Go back to the formula', 'greal', { v: 0 }) : ''}
    <div class="acts">${btn(ic('edit') + 'Edit my profile', 'gprofile', {}, 'ghost')}</div>`);
}

// ---------- Meals and fibre ----------
const FASTMEALS = [['i', 'Iftar'], ['m', 'Main meal'], ['e', 'Evening snack'], ['h', 'Suhoor']], ALLMEALS = () => [...MEALS, ...FASTMEALS];
const mealsOn = d => { const l = fasting(d) ? FASTMEALS : MEALS, extra = ALLMEALS().filter(m => !l.includes(m) && eaten(d).some(x => x.m === m[0])); return [...l, ...extra]; };
const PAIR = { b: 'h', h: 'b', l: 'm', m: 'l', d: 'i', i: 'd', s: 'e', e: 's' };
const mealFor = (m, d) => mealsOn(d).some(x => x[0] === m) ? m : PAIR[m] || m;
function mealGuess(d) { const n = new Date(), h = n.getHours(), m = h * 60 + n.getMinutes(); if (!fasting(d)) return h < 11 ? 'b' : h < 16 ? 'l' : h < 22 ? 'd' : 's'; const f = mins(fastTimes(d).i || '18:00'); return m < 720 ? 'h' : m < f + 45 ? 'i' : m < f + 120 ? 'm' : 'e'; }
function fibreLine(d, t) {
  const p = profile() || BASE, no = eaten(d).filter(x => x.fb == null).length;
  return `<div class="mac fb"><span><i></i>Fibre</span><b>${r0(t.fb)}<small> / ${r0(p.fmin)}–${r0(p.fmax)} g</small></b>${bar(pct(t.fb, p.fmin), '', `Fibre ${r0(t.fb)} of ${r0(p.fmin)} grams`)}${no ? `<small>${plural(no, 'food')} without a fibre value</small>` : ''}</div>`;
}

// ---------- Check-in ----------
const lastPeriod = () => [...checkins().filter(c => c.period === 'yes').map(c => c.d), get('profile')?.lp || ''].sort().at(-1);
function periodFlag(d = today()) {
  const gp = get('profile')?.gp, last = lastPeriod(), from = last || checkins().find(c => c.period)?.d; if (!from || days(from, d) < 90 || (gp && days(gp, d) < 90)) return '';
  return card('Contact your GP', `<p>${last ? `Your last logged period was ${days(from, d)} days ago` : `You haven’t logged a period in the ${days(from, d)} days since you started tracking it`}. After 90 days without one, contact your GP, also if you feel fine.</p><div class="acts">${btn('I’ve contacted my GP', 'cgp')}${btn('I had a period, add it', 'cnew', { d }, 'ghost')}</div>`, '', 'ask');
}
function checkinPage() {
  const d = S.ui.ci || today(), c = get('ci-' + d), l = checkins(), a = avg7(d, 1), b = avg7(plus(d, -7), 1), w = l.filter(x => num(x.kg) > 0).slice(-60), five = v => v ? v + ' of 5' : '', rows = [['Weight', c?.kg, 'kg'], ['Waist', c?.waist, 'cm'], ['Hips', c?.hips, 'cm'], ['Steps', c?.steps && r0(c.steps), ''], ['Sleep', c?.sleep, 'hours'], ['Energy', five(c?.energy), ''], ['Skin', five(c?.skin), ''], ['Period', { yes: 'Yes', no: 'No' }[c?.period], ''], ['Bleeding', c?.bleed && c.bleed[0].toUpperCase() + c.bleed.slice(1), '']].filter(r => r[1]);
  return title('Check-in', 'Fill in what you like and skip the rest.', btn(ic(c ? 'edit' : 'plus') + (c ? 'Edit this check-in' : 'Check in'), 'cnew', { d }, 'main')) + `<div class="tmsg">${periodFlag()}${goalCard()}</div>` + pager(d === today() ? 'Today' : long(d), 'cmove', d === today()) + `<div class="grid two"><div class="stack">
    ${card(d === today() ? 'Today' : fmt(d), rows.length || c?.x ? `<dl class="stats">${rows.map(([n, v, u]) => `<div><dt>${n}</dt><dd>${esc(v)}<small> ${u}</small></dd></div>`).join('')}</dl>${c.x ? `<p>${esc(c.x)}</p>` : ''}` : '<p class="soft">Nothing filled in.</p>')}
    ${card('Earlier', l.length ? l.slice(-14).reverse().map(x => `<button type="button" class="tx" data-a="cgo" data-d="${esc(x.d)}"><span>${fmt(x.d, { weekday: 'short', day: 'numeric', month: 'short' })}<small>${esc([x.steps ? r0(x.steps) + ' steps' : '', x.sleep ? x.sleep + ' h sleep' : '', x.period === 'yes' ? 'period' : ''].filter(Boolean).join(' · '))}</small></span><b>${x.kg ? kgs(x.kg) + ' kg' : ''}</b></button>`).join('') : '<p class="soft">Your check-ins show here.</p>')}</div>
    <div class="stack">${card('Weight, 7-day average', `<dl class="stats"><div><dt>Average</dt><dd>${a ? a.toFixed(1) + '<small> kg</small>' : '–'}</dd></div><div><dt>Against a week before</dt><dd>${a && b ? (a - b > 0 ? '+' : a - b < 0 ? '−' : '') + Math.abs(a - b).toFixed(1) + '<small> kg</small>' : '–'}</dd></div></dl>${lineChart(w.map(x => { const v = Math.round(avg7(x.d, 1) * 10) / 10; return { d: x.d, v, tip: `${fmt(x.d)}: average ${v} kg, weighed ${kgs(x.kg)} kg` }; }), 'kg', 'Seven-day average weight')}${table(['Date', 'Weighed', '7-day average'], w.slice().reverse().map(x => [fmt(x.d), kgs(x.kg) + ' kg', avg7(x.d, 1).toFixed(1) + ' kg']))}<p class="hint">Weight moves from day to day, so the average says more. Three weigh-ins in a week are enough.</p>`)}</div></div>`;
}
const BODYACTS = {
  guse: () => { const t = foodTarget(); setGoal(t); toast(`Your target is now ${r0(t.kcal)} kcal.`); },
  gkeep: () => { const t = foodTarget(); patch('profile', { no: goalKey(t), tph: t.ph }); toast('Kept as it is.'); },
  gmore: () => { const c = cfg(), kcal = Math.max(FLOOR, c.kcal + 200), t = foodTarget(); patch('profile', { bump: num(profile().bump) + kcal - t.raw, lossAsk: today() }); setGoal(foodTarget()); toast(`Your target is now ${r0(cfg().kcal)} kcal.`); },
  gloss: () => patch('profile', { lossAsk: today() }),
  greal: o => { patch('profile', { real: +o.v || null, bump: 0, no: '' }); scrollTo(0, 0); },
  gprofile: () => form('profile', 'profile'),
  cgp: () => { up('profile', 'profile', { gp: today() }); toast('Good. This stays away for 90 days.'); },
  cnew: o => form('checkin', 'ci-' + (o.d || today())),
  cgo: o => { S.ui.ci = o.d; render(); scrollTo(0, 0); },
  cmove: o => { const n = plus(S.ui.ci || today(), +o.v); S.ui.ci = +o.v && n < today() ? n : null; render(); },
};
const RANGES = { kg: [30, 250], waist: [40, 200], hips: [50, 220], steps: [0, 120000], sleep: [0, 24], cm: [120, 220], af: [1.2, 2.4], prot: [30, 300], fat: [30, 200], fmin: [5, 80], fmax: [5, 80] };
const badRange = o => { for (const k in RANGES) if (o[k] != null && o[k] !== '' && (o[k] < RANGES[k][0] || o[k] > RANGES[k][1])) return [...FORMS.checkin[1], ...FORMS.profile[1]].find(f => f[0] === k)[1] + ` should be between ${RANGES[k][0]} and ${RANGES[k][1]}.`; return ''; };
PAGES.train = trainPage; PAGES.checkin = checkinPage;
