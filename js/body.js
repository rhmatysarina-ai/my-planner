// Check-ins, weight averages and the period reminder.
FORMS.profile = ['last period', [['lp', 'Last period before you used this app', 'date']]];
FORMS.checkin = ['check-in', [['kg', 'Weight (kg)', 'number'], ['waist', 'Waist (cm)', 'number'], ['hips', 'Hips (cm)', 'number'], ['steps', 'Steps', 'number'], ['sleep', 'Sleep (hours)', 'number'],
  ['energy', 'Energy', 'select', [['', 'Skip'], [1, '1, very low'], [2, '2, low'], [3, '3, okay'], [4, '4, good'], [5, '5, great']]], ['skin', 'Skin', 'select', [['', 'Skip'], [1, '1, bad'], [2, '2, poor'], [3, '3, okay'], [4, '4, good'], [5, '5, clear']]],
  ['period', 'Period today', 'select', [['', 'Skip'], ['no', 'No'], ['yes', 'Yes']]], ['bleed', 'Bleeding', 'select', [['', 'Skip'], ['none', 'None'], ['spotting', 'Spotting'], ['light', 'Light'], ['medium', 'Medium'], ['heavy', 'Heavy']]], ['x', 'Notes', 'area']]];
const FIXED = { profile: () => ({}), checkin: id => ({ d: id.slice(3) }) };          // kinds with one document per fixed id
const checkins = () => all('checkin').sort(by(c => c.d));
const weighed = (a, b) => checkins().filter(c => c.d >= a && c.d <= b && num(c.kg) > 0);
const mean = l => sum(l) / l.length;
const avg7 = (d, least = 3) => { const w = weighed(plus(d, -6), d); return w.length >= least ? mean(w.map(c => c.kg)) : null; };
const bodyKg = d => avg7(d, 1) || num(get('profile')?.kg) || null;

// Losing more than 0.7 kg a week, two weeks in a row, on 7-day averages.
function fastLoss(d = today()) {
  const [a, b, c] = [0, 7, 14].map(n => avg7(plus(d, -n), 2)); if (a == null || b == null || c == null) return null;
  return b - a > .7 && c - b > .7 ? { w1: c - b, w2: b - a } : null;
}
function lossCard() {
  const l = fastLoss(), a = get('profile')?.lossAsk; if (!l || a && days(a, today()) < 7) return '';
  return card('You’re losing weight quickly', `<p>Your 7-day average fell by ${l.w1.toFixed(1)} kg and then ${l.w2.toFixed(1)} kg in the last two weeks. That’s more than 0.7 kg a week, so eating more is a good idea. If you’re not trying to lose weight, contact your GP.</p><div class="acts">${btn('Okay', 'gloss')}</div>`, '', 'ask');
}

// ---------- Check-in ----------
const lastPeriod = () => [...checkins().filter(c => c.period === 'yes').map(c => c.d), get('profile')?.lp || ''].sort().at(-1);
function periodFlag(d = today()) {
  const gp = get('profile')?.gp, last = lastPeriod(), from = last || checkins().find(c => c.period)?.d; if (!from || days(from, d) < 90 || (gp && days(gp, d) < 90)) return '';
  return card('Contact your GP', `<p>${last ? `Your last logged period was ${days(from, d)} days ago` : `You haven’t logged a period in the ${days(from, d)} days since you started tracking it`}. After 90 days without one, contact your GP, also if you feel fine.</p><div class="acts">${btn('I’ve contacted my GP', 'cgp')}${btn('I had a period, add it', 'cnew', { d }, 'ghost')}</div>`, '', 'ask');
}
function checkinPage() {
  const d = S.ui.ci || today(), c = get('ci-' + d), l = checkins(), a = avg7(d, 1), b = avg7(plus(d, -7), 1), w = l.filter(x => num(x.kg) > 0).slice(-60), five = v => v ? v + ' of 5' : '', rows = [['Weight', c?.kg, 'kg'], ['Waist', c?.waist, 'cm'], ['Hips', c?.hips, 'cm'], ['Steps', c?.steps && r0(c.steps), ''], ['Sleep', c?.sleep, 'hours'], ['Energy', five(c?.energy), ''], ['Skin', five(c?.skin), ''], ['Period', { yes: 'Yes', no: 'No' }[c?.period], ''], ['Bleeding', c?.bleed && c.bleed[0].toUpperCase() + c.bleed.slice(1), '']].filter(r => r[1]);
  return title('Check-in', 'Fill in what you like and skip the rest.', btn(ic(c ? 'edit' : 'plus') + (c ? 'Edit this check-in' : 'Check in'), 'cnew', { d }, 'main')) + `<div class="tmsg">${periodFlag()}${lossCard()}</div>` + pager(d === today() ? 'Today' : long(d), 'cmove', d === today()) + `<div class="grid two"><div class="stack">
    ${card(d === today() ? 'Today' : fmt(d), rows.length || c?.x ? `<dl class="stats">${rows.map(([n, v, u]) => `<div><dt>${n}</dt><dd>${esc(v)}<small> ${u}</small></dd></div>`).join('')}</dl>${c.x ? `<p>${esc(c.x)}</p>` : ''}` : '<p class="soft">Nothing filled in.</p>')}
    ${card('Earlier', l.length ? l.slice(-14).reverse().map(x => `<button type="button" class="tx" data-a="cgo" data-d="${esc(x.d)}"><span>${fmt(x.d, { weekday: 'short', day: 'numeric', month: 'short' })}<small>${esc([x.steps ? r0(x.steps) + ' steps' : '', x.sleep ? x.sleep + ' h sleep' : '', x.period === 'yes' ? 'period' : ''].filter(Boolean).join(' · '))}</small></span><b>${x.kg ? kgs(x.kg) + ' kg' : ''}</b></button>`).join('') : '<p class="soft">Your check-ins show here.</p>')}</div>
    <div class="stack">${card('Weight, 7-day average', `<dl class="stats"><div><dt>Average</dt><dd>${a ? a.toFixed(1) + '<small> kg</small>' : '–'}</dd></div><div><dt>Against a week before</dt><dd>${a && b ? (a - b > 0 ? '+' : a - b < 0 ? '−' : '') + Math.abs(a - b).toFixed(1) + '<small> kg</small>' : '–'}</dd></div></dl>${lineChart(w.map(x => { const v = Math.round(avg7(x.d, 1) * 10) / 10; return { d: x.d, v, tip: `${fmt(x.d)}: average ${v} kg, weighed ${kgs(x.kg)} kg` }; }), 'kg', 'Seven-day average weight')}${table(['Date', 'Weighed', '7-day average'], w.slice().reverse().map(x => [fmt(x.d), kgs(x.kg) + ' kg', avg7(x.d, 1).toFixed(1) + ' kg']))}<p class="hint">Weight moves from day to day, so the average says more. Three weigh-ins in a week are enough.</p>`)}</div></div>`;
}
const BODYACTS = {
  gloss: () => up('profile', 'profile', { lossAsk: today() }),
  gprofile: () => form('profile', 'profile'),
  cgp: () => { up('profile', 'profile', { gp: today() }); toast('Good. This stays away for 90 days.'); },
  cnew: o => form('checkin', 'ci-' + (o.d || today())),
  cgo: o => { S.ui.ci = o.d; render(); scrollTo(0, 0); },
  cmove: o => { const n = plus(S.ui.ci || today(), +o.v); S.ui.ci = +o.v && n < today() ? n : null; render(); },
};
const RANGES = { kg: [30, 250], waist: [40, 200], hips: [50, 220], steps: [0, 120000], sleep: [0, 24] };
const badRange = o => { for (const k in RANGES) if (o[k] != null && o[k] !== '' && (o[k] < RANGES[k][0] || o[k] > RANGES[k][1])) return FORMS.checkin[1].find(f => f[0] === k)[1] + ` should be between ${RANGES[k][0]} and ${RANGES[k][1]}.`; return ''; };
PAGES.train = trainPage; PAGES.checkin = checkinPage;
