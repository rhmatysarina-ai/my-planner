// Steps. Apple Health is closed to web apps, so an iPhone Shortcut copies "date | steps" lines and the person pastes them here.
// The number itself lives in the day's check-in. 'stepset' keeps the goals with the day each one started, so a new goal never changes earlier days.
const STEPGOAL = 8000;
const stepsOn = d => num(get('ci-' + d)?.steps);
const stepAim = d => { const g = (get('stepset')?.h || []).filter(x => x.from <= d).at(-1); return !g ? STEPGOAL : g.r && inRam(d) ? g.r : g.g; };
const stepHit = d => stepsOn(d) >= stepAim(d);
const stepText = d => stepsOn(d) ? `${r0(stepsOn(d))} of ${r0(stepAim(d))} steps` : `${r0(stepAim(d))} steps to go`;
function stepNum(s) {                                                                       // 6240, 6,240, 6.240 and 6240.5 count
  const v = String(s).replace(/[\u202f\u00a0]/g, ' ').trim(), whole = Math.floor(+(v.match(/^\d+/)?.[0] ?? NaN)), m = v.match(/^\d{1,3}(?:([., '’])\d{3})(?:\1\d{3})*(?!\d)/), n = m ? +m[0].replace(/\D/g, '') : whole;
  return n > 120000 ? whole : n;
}
function readSteps(text) {
  const by = {}; let bad = 0;
  for (const l of text.split(/\r?\n/)) { if (!l.trim()) continue; const p = l.split('|'), w = p.length > 1 && calWhen(p[0]), n = p.length > 1 ? stepNum(p[1]) : NaN; if (!w || !(n >= 0 && n <= 120000)) { bad++; continue; } (by[w.d] ||= []).push(n); }
  const l = Object.entries(by);
  // Grouped by day there is one line a day, or one per device. The largest is used, because adding them counts the same steps twice.
  return { bad, loose: l.some(([, v]) => v.length > 4), days: l.filter(([d]) => d <= today() && d > plus(today(), -7)).map(([d, v]) => ({ d, n: Math.max(...v) })).filter(x => x.n > 0) };
}
function takeSteps(text) {
  if (!text.trim()) return 'Nothing was copied yet. Get your steps first.';
  const r = readSteps(text); if (r.loose) return 'These steps are not grouped. In the Shortcut, set Group By to Day.';
  if (!r.days.length) return 'No steps found in what you copied. Tap Get my steps, then paste again.';
  for (const { d, n } of r.days) if (n > stepsOn(d)) up('ci-' + d, 'checkin', { d, steps: n });
  closeIf(); render(); const t = r.days.find(x => x.d === today()); toast(t ? `Updated. ${r0(stepsOn(today()))} steps today.` : `Updated ${plural(r.days.length, 'day')}. Nothing for today yet.`); return '';
}
const RUNSTEPS = '<a class="b" href="shortcuts://run-shortcut?name=Planner%20steps">1. Get my steps</a>';
function stepsCard(d) {
  if (!get('stepset')) return card('Steps', `<p class="soft">See your daily steps from Apple Health and let your step task tick itself.</p><div class="acts">${btn('Set up steps', 'stepset', {}, 'main')}</div>`, '', 'stp');
  const n = stepsOn(d), g = stepAim(d), l = Array.from({ length: 7 }, (_, i) => plus(today(), i - 6)), mx = Math.max(...l.map(x => Math.max(stepsOn(x), stepAim(x)))), k = v => v >= 1000 ? (v / 1000).toFixed(1).replace('.0', '') + 'k' : v || '–';
  return card('Steps', `<p class="fig">${r0(n)} <small>of ${r0(g)}${d === today() ? ' today' : ', ' + fmt(d)}</small></p>${bar(pct(n, g))}<p class="soft">${n >= g ? 'Goal reached.' : `${r0(g - n)} to go.`}</p>
    <div class="acts">${RUNSTEPS}${btn('2. Paste', 'steppaste', {}, 'main')}${btn('Type', 'steps', { d }, 'ghost')}</div>
    <div class="sbars">${l.map(x => `<button type="button" data-a="steps" data-d="${x}" aria-label="${esc(`${fmt(x)}: ${r0(stepsOn(x))} of ${r0(stepAim(x))} steps`)}"><small>${k(stepsOn(x))}</small><span><i class="${stepHit(x) ? 'on' : ''}" style="height:${stepsOn(x) / mx * 100}%"></i></span><small>${WD[wd(x)]}</small></button>`).join('')}</div>`, icb('edit', 'Edit step goal', 'stepset'), 'stp');
}
const STEPSHORT = ['Open the <b>Shortcuts</b> app and tap <b>+</b>. Name it exactly <b>Planner steps</b>.',
  'Add the action <b>Find Health Samples</b>. Set the type to <b>Steps</b>.',
  'Set the filter to <b>Start Date</b>, <b>is in the last</b>, <b>7 days</b>.',
  'In the same action, set <b>Group By</b> to <b>Day</b>. You may need to tap the small arrow to see it. Leave Limit off.',
  'Add <b>Repeat with Each</b>. It should say <b>Health Samples</b>.',
  'Inside the repeat, add <b>Text</b> and fill it with: Repeat Item | Repeat Item. (The | is under 123, then #+=.)',
  'Tap the first Repeat Item and choose <b>Start Date</b>, with Date Format <b>ISO 8601</b>. Tap the second and choose <b>Value</b>.',
  'Below <b>End Repeat</b>, add <b>Combine Text</b>, with <b>Repeat Results</b> and <b>New Lines</b>.',
  'Last, add <b>Copy to Clipboard</b>. Run it once and allow it to read your steps.'];
const stepHow = open => `<details ${open ? 'open' : ''}><summary>Set up the Shortcut (once)</summary><ol class="how">${STEPSHORT.map(s => `<li>${s}</li>`).join('')}</ol><p class="hint">Compare the first result with the Health app. If you wear a watch and the numbers differ a little, that is because the largest single device is used.</p></details>`;
function stepDlg(d, how) {
  openDlg(`<div class="sheet"><header><h2 id="dlgt">Steps, ${fmt(d)}</h2>${icb('x', 'Close', 'close')}</header>
    <div class="acts">${RUNSTEPS}${btn('2. Paste', 'steppaste', {}, 'main')}</div>
    <div class="fld"><label for="steptext">Or press and hold here to paste</label><textarea id="steptext" rows="2"></textarea></div><p class="err" id="steperr" aria-live="polite"></p>
    <form class="stepf" data-f="stepday" data-d="${d}"><div class="fld"><label for="stepn">Or type the number for this day</label><input id="stepn" name="n" inputmode="numeric" autocomplete="off" value="${stepsOn(d) || ''}"></div><button class="b">Save</button></form>${stepHow(how)}</div>`);
}
function stepSetDlg() {
  const g = get('stepset')?.h?.at(-1), hb = all('habit').filter(h => !h.au || h.au === 'steps').sort(by(h => h.at)), cur = hb.find(h => h.au === 'steps') || hb.find(h => /\bstep|\bstap|walk/i.test(h.t));
  openDlg(`<form class="sheet" data-f="stepset"><header><h2 id="dlgt">Steps</h2>${icb('x', 'Close', 'close')}</header><div class="flds"><div class="fld"><label for="sg">Steps a day</label><input id="sg" name="g" inputmode="numeric" required autocomplete="off" value="${g?.g || STEPGOAL}"></div><div class="fld"><label for="sr">In Ramadan, if different</label><input id="sr" name="r" inputmode="numeric" autocomplete="off" value="${g?.r || ''}"></div>
    <div class="fld wide"><label for="sh">Task that ticks itself</label><select id="sh" name="h">${opts([['new', 'New task: Reach my step goal'], ...hb.map(h => [h.id, h.t]), ['', 'None']], cur ? cur.id : get('stepset') ? '' : 'new')}</select></div></div>
    <p class="hint">Pick a goal that suits you. ${g ? 'A new goal counts from today, so earlier days stay as they were.' : 'You can change it at any time.'}</p><footer><button class="b main">Save</button></footer></form>`);
}
const STEPACTS = {
  steps: o => stepDlg(o.d || today()), stepset: stepSetDlg,
  steppaste: async () => {
    let t = $('#steptext')?.value || ''; if (!t.trim()) try { t = await navigator.clipboard.readText(); } catch { if (!$('#steptext')) stepDlg(today()); $('#steptext').focus(); return toast('Press and hold in the box, then tap Paste.'); }
    const e = takeSteps(t); if (e) { if ($('#steperr')) $('#steperr').textContent = e; else toast(e); }
  },
};
const STEPSUBMIT = {
  stepday: (o, t, el) => { const v = new FormData(el).get('n').trim(), n = v ? stepNum(v) : null; if (v && !(n >= 0 && n <= 120000)) return toast('Type a number up to 120,000.'); up('ci-' + o.d, 'checkin', { d: o.d, steps: n }); closeDlg(); },
  stepset: (o, t, el) => {
    const fd = new FormData(el), g = stepNum(fd.get('g')), r = fd.get('r').trim() ? stepNum(fd.get('r')) : 0, ok = x => x >= 500 && x <= 60000; if (!ok(g) || r && !ok(r)) return toast('Choose between 500 and 60,000 steps.');
    const first = !get('stepset'), old = get('stepset')?.h || [], pick = fd.get('h'), was = all('habit').filter(h => h.au === 'steps' && h.id !== pick);
    up('stepset', 'stepset', { h: first ? [{ from: '', g, r }] : [...old.filter(x => x.from < today()), { from: today(), g, r }] });
    for (const h of was) patch(h.id, { au: '', done: Object.fromEntries(all('checkin').filter(c => c.d && stepHit(c.d)).map(c => [c.d, true])) });
    if (pick === 'new') { const c = chal(); put({ k: 'habit', t: 'Reach my step goal', n: 7, cv: 'move', au: 'steps', ...(c ? { ch: true, cs: today() > c.from ? today() : '', ce: '' } : {}) }); } else if (pick) patch(pick, { au: 'steps' });
    if (first) return stepDlg(today(), true); closeDlg(); toast('Saved.');
  },
};
document.addEventListener('input', e => { if (e.target.id === 'steptext' && e.target.value.includes('|')) { const m = takeSteps(e.target.value); if ($('#steperr')) $('#steperr').textContent = m; } });
