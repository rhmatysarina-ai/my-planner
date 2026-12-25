// Nutrition: barcode, meal photo, label photo, typed description and saved foods all end in one review list.
const MEALS = [['b', 'Breakfast'], ['l', 'Lunch'], ['d', 'Dinner'], ['s', 'Snacks']];
const MAC = [['p', 'Protein'], ['c', 'Carbs'], ['f', 'Fat']];
const NUT = ['kcal', 'p', 'c', 'f', 'fb'];      // fb is fibre; it can be unknown (null)
// Everyday foods per 100 g: name|kcal|protein|carbs|fat|usual portion in g|fibre. Rounded averages.
const BASICS = `Apple|52|0.3|14|0.2|150|2.4
Avocado|160|2|9|15|80|6.7
Banana|89|1.1|23|0.3|120|2.6
Blueberries|57|0.7|14|0.3|80|2.4
Orange|47|0.9|12|0.1|140|2.4
Strawberries|32|0.7|7.7|0.3|100|2
Bread, white|265|9|49|3.2|35|2.7
Bread, wholemeal|247|13|41|3.4|40|6
Oats, dry|389|17|66|7|50|10.6
Rice, white, cooked|130|2.7|28|0.3|180|0.4
Pasta, cooked|158|5.8|31|0.9|200|1.8
Potatoes, boiled|87|1.9|20|0.1|200|1.8
Couscous, cooked|112|3.8|23|0.2|150|1.4
Lentils, cooked|116|9|20|0.4|150|7.9
Chickpeas, cooked|164|8.9|27|2.6|120|7.6
Egg, boiled|155|13|1.1|11|55|0
Chicken breast, cooked|165|31|0|3.6|130|0
Beef mince, cooked|250|26|0|15|120|0
Salmon, cooked|206|22|0|12|130|0
Tuna, canned in water|116|26|0|0.8|100|0
Tofu|76|8|1.9|4.8|120|1
Milk, semi-skimmed|47|3.4|4.8|1.7|200|0
Oat drink|46|1|6.7|1.5|200|0.8
Yoghurt, plain|61|3.5|4.7|3.3|150|0
Greek yoghurt|97|9|3.9|5|150|0
Cheddar|403|25|1.3|33|30|0
Mozzarella|280|22|2.2|22|60|0
Butter|717|0.9|0.1|81|10|0
Olive oil|884|0|0|100|10|0
Peanut butter|588|25|20|50|20|5
Almonds|579|21|22|50|30|12.5
Hummus|166|7.9|14|9.6|50|6
Broccoli, cooked|35|2.4|7.2|0.4|100|3.3
Carrots|41|0.9|10|0.2|80|2.8
Cucumber|15|0.7|3.6|0.1|80|0.5
Spinach|23|2.9|3.6|0.4|50|2.2
Tomatoes|18|0.9|3.9|0.2|100|1.2
Honey|304|0.3|82|0|15|0.2
Dark chocolate, 70%|598|7.8|46|43|25|10.9
Coffee, black|2|0.3|0|0|200|0
Cappuccino|40|2.5|3.8|1.6|180|0`.split('\n').map(l => { const [t, kcal, p, c, f, g, fb] = l.split('|'); return { t, per: { kcal: +kcal, p: +p, c: +c, f: +f, fb: +fb }, g: +g, basic: 1 }; });

const dayId = d => 'food-' + d;
const eaten = d => Object.entries(get(dayId(d))?.items || {}).filter(([, v]) => v).map(([id, v]) => ({ ...v, id })).sort(by(x => x.at));
const totals = d => { const e = eaten(d); return Object.fromEntries(NUT.map(n => [n, sum(e, x => x[n])])); };
const r0 = n => Math.round(num(n)).toLocaleString('en-GB'), r1 = n => String(Math.round(num(n) * 10) / 10);
const per100 = x => { const o = {}; for (const n of NUT) o[n] = n === 'fb' && (x?.fb == null || x.fb === '') ? null : clamp(num(x?.[n]), 0, n === 'kcal' ? 950 : 100); return o; };
const at = (i, n) => num(i.per[n]) * i.g / 100;

// ---------- Nutrition page ----------
function plate(t, goal) {
  const r = 92, len = 2 * Math.PI * r, k = clamp(t / goal, 0, 1);
  return `<svg class="plate" viewBox="0 0 260 260" role="img" aria-label="${r0(t)} of ${r0(goal)} kcal eaten"><circle cx="130" cy="136" r="118" fill="#000" opacity=".14"/><circle cx="130" cy="130" r="118" fill="#fffaf6"/><circle cx="130" cy="130" r="${r}" fill="none" stroke="#eadfd7" stroke-width="15"/>
  <circle cx="130" cy="130" r="${r}" fill="none" stroke="#6ba3cf" stroke-width="15" stroke-linecap="round" stroke-dasharray="${k * len} ${len}" transform="rotate(-90 130 130)" ${k ? '' : 'opacity="0"'}/>
  <circle cx="130" cy="130" r="74" fill="#fff" stroke="#efe5de"/><text x="130" y="134" class="pn">${r0(t)}</text><text x="130" y="158" class="ps">of ${r0(goal)} kcal</text></svg>`;
}
const macros = (t, c) => MAC.map(([n, l]) => `<div class="mac ${n}"><span><i></i>${l}</span><b>${r0(t[n])}<small> / ${r0(c[n])} g</small></b>${bar(pct(t[n], c[n]), '', `${l} ${r0(t[n])} of ${r0(c[n])} grams`)}</div>`).join('');
const foodButtons = d => `<div class="ways"><button type="button" data-a="food" data-s="scan" data-d="${d}">${ic('scan')}<b>Scan barcode</b></button><button type="button" data-a="food" data-s="snap" data-d="${d}">${ic('camera')}<b>Snap my food</b></button><button type="button" data-a="food" data-s="say" data-d="${d}">${ic('say')}<b>Describe it</b></button><button type="button" data-a="food" data-s="find" data-d="${d}">${ic('search')}<b>Find a food</b></button></div>`;
function foodPage() {
  const d = S.ui.food || today(), c = goalOn(d), t = totals(d), w = num(get(dayId(d))?.water), left = c.kcal - t.kcal, wk = week(d), wt = wk.map(x => totals(x));
  const max = Math.max(c.kcal, ...wt.map(x => x.kcal)) * 1.12, logged = wt.filter(x => x.kcal > 0);
  const glasses = Math.max(8, Math.ceil(c.water / 250)), full = Math.round(w / 250);
  return title('Nutrition', 'Scan it, snap it or just say what you ate.') + pager(d === today() ? 'Today' : long(d), 'foodday', d === today()) + `<div class="tmsg">${periodFlag()}${goalCard()}${fastBox(d)}</div>
  <section class="hero food"><div class="pl">${plate(t.kcal, c.kcal)}</div><div class="hx"><p class="big">${left >= 0 ? `${r0(left)} kcal left` : `${r0(-left)} kcal over your number`}</p><div class="macs">${macros(t, c)}</div>${fibreLine(d, t)}${foodButtons(d)}</div></section>
  <div class="grid two"><div class="stack">${mealsOn(d).map(([m, l]) => {
    const e = eaten(d).filter(x => x.m === m);
    return card(l, (e.length ? e.map(x => `<div class="eat">${photoSrc(x.ph || '') ? `<img src="${esc(photoSrc(x.ph))}" alt="">` : ''}<button type="button" class="t" data-a="eatedit" data-id="${esc(x.id)}" data-d="${d}">${esc(x.t)}<small>${r0(x.g)} g · P ${r1(x.p)} · C ${r1(x.c)} · F ${r1(x.f)}${x.fb == null ? '' : ` · Fibre ${r1(x.fb)}`}</small></button><b>${r0(x.kcal)}</b>${icb('x', 'Remove ' + x.t, 'eatdel', { id: x.id, d })}</div>`).join('') : '<p class="soft">Nothing logged.</p>'), `<span class="soft">${e.length ? r0(sum(e, x => x.kcal)) + ' kcal' : ''}</span>${icb('plus', 'Add to ' + l, 'food', { s: 'find', m, d })}`);
  }).join('')}${btn(ic('copy') + 'Copy yesterday’s food', 'copyday', { d }, 'ghost')}</div>
  <div class="stack">${burnCard(d)}${card('Water', `<div class="glasses">${Array.from({ length: glasses }, (_, i) => `<button type="button" class="${i < full ? 'on' : ''}" data-a="water" data-n="${i + 1}" data-d="${d}" aria-label="${(i + 1) * 250} ml">${ic('drop')}</button>`).join('')}</div><p class="soft">${(w / 1000).toFixed(2).replace(/0$/, '')} of ${(c.water / 1000).toFixed(1)} litres. Each glass is 250 ml.</p>${btn(ic('clock') + 'Remind me to drink', 'watering')}`)}
  ${card('This week', `<div class="cols kc" style="--goalk:${c.kcal / max}"><span class="gl">${r0(c.kcal)}</span>${wk.map((x, i) => `<button type="button" data-a="foodgo" data-d="${x}" class="${x === d ? 'now' : ''}" data-tip="${esc(`${long(x)}: ${wt[i].kcal ? `${r0(wt[i].kcal)} kcal, protein ${r0(wt[i].p)} g, carbs ${r0(wt[i].c)} g, fat ${r0(wt[i].f)} g` : 'nothing logged'}`)}"><i style="height:${wt[i].kcal / max * 100}%"></i><span>${WD[i]}</span></button>`).join('')}</div><p class="soft">${logged.length ? `Average ${r0(sum(logged, x => x.kcal) / logged.length)} kcal and ${r0(sum(logged, x => x.p) / logged.length)} g protein over ${plural(logged.length, 'logged day')}.` : 'Log a meal and your week fills in here.'}</p>`)}
  ${card('My foods', all('food').length ? all('food').sort(by(x => -(x.used || 0))).slice(0, 6).map(x => `<div class="row"><button type="button" class="t" data-a="pick" data-id="${esc(x.id)}" data-d="${d}">${esc(x.t)}<small>${esc(x.brand || '')} ${r0(x.per.kcal)} kcal per 100 g</small></button>${icb('cart', 'Add to groceries', 'toshop', { id: x.id })}${icb('trash', 'Forget ' + x.t, 'remove', { id: x.id })}</div>`).join('') : '<p class="soft">Products you scan are kept here, so the next scan is instant.</p>')}
  ${btn(ic('prefs') + 'Change my daily numbers', 'prefs', {}, 'ghost')}</div></div>`;
}

// ---------- Add-food dialog ----------
let N = null, cam = null;
function openFood(step, o = {}) { stopCam(); const d = o.d || S.ui.food || today(); N = { items: [], ...o, step, m: o.m || mealGuess(d), d, q: o.q || '' }; drawFood(); if (step === 'scan') startCam(); }
function stopCam() { cam?.getTracks().forEach(t => t.stop()); cam = null; }
const TITLES = { scan: 'Scan a barcode', snap: 'Snap your food', say: 'What did you eat?', find: 'Find a food', label: 'New product', wait: 'One moment', review: 'Check and add' };
const shot = (label, act, cls = 'main') => `<label class="b file ${cls}">${ic('camera')}${label}<input type="file" accept="image/*" capture="environment" data-c="${act}"></label><label class="b file ghost">${ic('image')}From my photos<input type="file" accept="image/*" data-c="${act}"></label>`;
function drawFood() {
  const x = N, body = {
    scan: () => `<div id="camera" hidden><video id="vid" playsinline muted></video><span></span></div><p id="camsay" class="soft">Hold the barcode flat and fill most of the picture with it.</p><div class="acts">${shot('Photograph the barcode', 'codeshot')}</div>
      <form class="quick" data-f="code"><input id="fcode" name="t" inputmode="numeric" placeholder="Or type the number under it" aria-label="Barcode number"><button class="b">Look up</button></form>`,
    snap: () => S.vision ? `<div class="art">${scene('table')}</div><p>Take it from above with the whole plate in view. You get each food with an estimated portion, and you can correct it before it counts.</p><div class="acts">${shot('Take a photo', 'foodshot')}</div><p class="hint">Photo estimates are rough. Oil, butter and sauces are easy to miss.</p>`
      : `<div class="art">${scene('table')}</div><p>Reading a photo needs Claude, which is not available in this view. Open your planner in Claude and allow it when asked, or pick the foods yourself.</p>${btn('Find a food', 'foodstep', { s: 'find' }, 'main')}`,
    say: () => S.ai ? `<form data-f="describe" class="stack"><label for="fsay" class="soft">Amounts help, but a guess is fine.</label><textarea id="fsay" name="t" rows="3" placeholder="Two scrambled eggs on toast with butter, and a flat white" required>${esc(x.q)}</textarea><button class="b main">Work it out</button></form>` : `<p>This needs Claude, which is not available in this view. You can still pick foods from the list.</p>${btn('Find a food', 'foodstep', { s: 'find' }, 'main')}`,
    find: () => `<input id="ffind" type="search" placeholder="Search my foods and basics" aria-label="Search foods" value="${esc(x.q)}" autocomplete="off"><div id="found">${foundList()}</div>${btn(ic('plus') + 'Enter one by hand', 'byhand')}`,
    label: () => `<p>${x.code ? `No nutrition facts found for <b>${esc(x.code)}</b>.` : ''} Add it once and every later scan is instant.</p><div class="acts">${S.vision ? shot('Photograph the nutrition table', 'labelshot') : ''}${btn('Type it in', 'byhand', {}, S.vision ? '' : 'main')}</div>`,
    wait: () => `<div class="wait"><i></i><p id="waitsay">${esc(x.msg)}</p></div>${btn('Stop', 'foodstop', {}, 'ghost')}`,
    review: review,
  }[x.step]();
  openDlg(`<div class="sheet foodsheet"><header>${x.step !== 'wait' && x.step !== 'review' ? '' : icb('left', 'Back', 'foodback')}<h2 id="dlgt">${TITLES[x.step]}</h2>${icb('x', 'Close', 'close')}</header>${x.err ? `<p class="err" role="alert">${esc(x.err)}</p>` : ''}
    ${['scan', 'snap', 'say', 'find'].includes(x.step) ? chips([['scan', 'Barcode'], ['snap', 'Photo'], ['say', 'Describe'], ['find', 'Find']], x.step, 'foodstep') : ''}<div class="fbody">${body}</div></div>`);
  x.err = '';
}
function foundList() {
  const q = N.q.toLowerCase(), mine = all('food').sort(by(f => -(f.used || 0))), list = [...mine, ...BASICS].filter(f => (f.t + ' ' + (f.brand || '')).toLowerCase().includes(q)).slice(0, 40);
  return list.map(f => `<button type="button" class="hit" data-a="${f.basic ? 'pickbasic' : 'pickin'}" data-id="${esc(f.id || f.t)}"><span>${esc(f.t)}<small>${esc(f.brand || (f.basic ? 'Average value' : 'My food'))}</small></span><b>${r0(f.per.kcal)}<small> kcal / 100 g</small></b></button>`).join('') || '<p class="soft">No match. Enter it by hand, or describe it.</p>';
}
function review() {
  const x = N;
  return `${x.img ? `<img class="shot" src="${esc(x.img)}" alt="Your photo">` : ''}${x.note ? `<p class="hint">${esc(x.note)}</p>` : ''}${(x.src || []).map(s => `<a class="src" href="${esc(s)}" target="_blank" rel="noopener">${esc(new URL(s).hostname)}</a>`).join(' ')}
    <div id="its">${x.items.map((i, n) => `<div class="it"><div class="ih"><input id="in-${n}" data-n="${n}" data-k="t" value="${esc(i.t)}" placeholder="Name" aria-label="Food name">${x.edit ? '' : icb('trash', 'Remove', 'itdel', { n })}</div>
      <div class="ig"><label for="ig-${n}">Amount</label><input id="ig-${n}" data-n="${n}" data-k="g" inputmode="decimal" value="${esc(r1(i.g))}"><span>g</span>${[.5, 1.5, 2].map(k => `<button type="button" class="chip" data-a="portion" data-n="${n}" data-v="${k}">×${k === .5 ? '½' : k === 1.5 ? '1½' : 2}</button>`).join('')}</div>
      <p class="iv" id="iv-${n}">${itemLine(i)}</p><details ${i.open ? 'open' : ''}><summary>Values per 100 g</summary><div class="i4">${[['kcal', 'kcal'], ...MAC, ['fb', 'Fibre']].map(([k, l]) => `<label>${l}<input id="i${k}-${n}" data-n="${n}" data-k="${k}" inputmode="decimal" value="${(i.blank && !i.per[k]) || i.per[k] == null ? '' : esc(r1(i.per[k]))}"></label>`).join('')}</div></details></div>`).join('')}</div>
    ${x.edit ? '' : btn(ic('plus') + 'Another food', 'itadd', {}, 'ghost')}
    <div class="fld"><label for="fmeal">Meal</label><select id="fmeal" data-c="meal">${opts(mealsOn(x.d), x.m)}</select></div>
    <footer><b id="ftot">${r0(sum(x.items, i => at(i, 'kcal')))} kcal</b><button type="button" class="b main" data-a="foodsave">${x.edit ? 'Save' : 'Add to my day'}</button></footer>`;
}
const itemLine = i => `<b>${r0(at(i, 'kcal'))} kcal</b> · protein ${r1(at(i, 'p'))} g · carbs ${r1(at(i, 'c'))} g · fat ${r1(at(i, 'f'))} g`;
function itemInput(el) {
  const i = N.items[+el.dataset.n], k = el.dataset.k; if (!i) return;
  if (k === 't') i.t = el.value; else if (k === 'g') i.g = clamp(num(el.value), 0, 5000); else { i.per[k] = k === 'fb' && !el.value.trim() ? null : clamp(num(el.value), 0, k === 'kcal' ? 950 : 100); if (k !== 'fb') i.touched = 1; }
  $('#iv-' + el.dataset.n).innerHTML = itemLine(i); $('#ftot').textContent = r0(sum(N.items, i => at(i, 'kcal'))) + ' kcal';
}
function toReview(items, o = {}) { stopCam(); Object.assign(N, { step: 'review', items, note: '', src: [], ...o }); drawFood(); }
const fromFood = f => ({ t: f.t, brand: f.brand, code: f.code, fid: f.id, per: { ...f.per }, g: f.g || 100 });

async function saveFood() {
  const x = N, items = x.items.filter(i => i.g > 0 && (i.t || '').trim());
  if (!items.length) { toast('Give the food a name and an amount first.'); return; }
  if (items.some(i => i.blank && !i.touched)) { toast('Fill in the values per 100 g first.'); return; }
  const add = {}; let ph = x.ph0 || '';
  if (x.blob && canPhoto()) { $('[data-a=foodsave]').disabled = true; try { ph = await savePhoto(x.blob, 420); } catch { toast('Added without the photo.'); } }
  if (N !== x) return;
  items.forEach((i, n) => add[x.edit || uid() + n] = { m: x.m, t: i.t.trim(), g: i.g, at: x.at0 || Date.now() + n, ph: n || x.edit ? (x.edit ? ph : '') : ph, ...Object.fromEntries(NUT.map(k => [k, i.per[k] == null ? null : Math.round(at(i, k) * 10) / 10])) });
  up(dayId(x.d), 'day', { d: x.d, items: add });
  if (!x.edit) for (const i of items) {
    if (i.fid && get(i.fid)) patch(i.fid, { used: num(get(i.fid).used) + 1, g: i.g, t: i.t.trim(), per: i.per });
    else if (i.code || i.keep) put({ id: i.code ? 'fd-' + i.code : uid(), k: 'food', t: i.t.trim(), brand: i.brand || '', code: i.code || '', per: i.per, g: i.g, used: 1 });
  }
  closeDlg(); toast(x.edit ? 'Updated.' : `Added ${r0(sum(items, i => at(i, 'kcal')))} kcal to ${ALLMEALS().find(m => m[0] === x.m)[1].toLowerCase()}.`);
}

// ---------- Barcodes ----------
function validCode(c) { if (!/^(\d{8}|\d{12,14})$/.test(c)) return false; const d = [...c].map(Number), k = d.pop(); return (10 - d.reverse().reduce((s, n, i) => s + n * (i % 2 ? 1 : 3), 0) % 10) % 10 === k; }
const norm = c => c.length === 12 ? '0' + c : c;
let zx;
const zxing = () => zx ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vendor/zxing.min.js'; s.onload = () => ok(window.ZXing); s.onerror = () => { zx = null; no(new Error('reader')); }; document.head.append(s); });
async function readCode(canvas) {
  if (window.BarcodeDetector) try { for (const r of await new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a'] }).detect(canvas)) if (validCode(r.rawValue)) return r.rawValue; } catch {}
  const Z = await zxing(), h = new Map([[Z.DecodeHintType.POSSIBLE_FORMATS, [Z.BarcodeFormat.EAN_13, Z.BarcodeFormat.EAN_8, Z.BarcodeFormat.UPC_A]], [Z.DecodeHintType.TRY_HARDER, true]]);
  try { const v = new Z.MultiFormatReader().decode(new Z.BinaryBitmap(new Z.HybridBinarizer(new Z.HTMLCanvasElementLuminanceSource(canvas))), h).getText(); return validCode(v) ? v : ''; } catch { return ''; }
}
async function startCam() {
  const x = N; if (!navigator.mediaDevices?.getUserMedia) return;
  let s; try { s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } } }); } catch { return; } // the photo button below still works
  if (N !== x || x.step !== 'scan' || !$('#dlg').open) return s.getTracks().forEach(t => t.stop());
  cam = s; const v = $('#vid'); v.srcObject = s; $('#camera').hidden = false; $('#camsay').textContent = 'Camera is on. Hold the barcode inside the frame.';
  await v.play().catch(() => {});
  while (cam === s && N === x && x.step === 'scan') {
    if (v.videoWidth) { const c = await readCode(toCanvas(v, 900)).catch(() => ''); if (c && cam === s && N === x && x.step === 'scan') { navigator.vibrate?.(60); return lookup(c); } }
    await new Promise(r => setTimeout(r, 180));
  }
}
async function codeFromPhoto(file) {
  const x = wait('Reading the barcode…');
  try {
    const img = await loadImage(file);
    for (const [m, t] of [[1000, 0], [1600, 0], [600, 0], [1000, 1], [2400, 0]]) { const c = await readCode(toCanvas(img, m, t)); if (N !== x) return; if (c) return lookup(c); await new Promise(r => setTimeout(r)); }
    if (S.vision) {
      const r = await ask('Read the digits printed under the barcode in this photo. Reply with only JSON: {"code":"digits only, or empty if you cannot read every digit"}', { images: await jpeg(toCanvas(img, 1600)) });
      const c = String(r?.code || '').replace(/\D/g, ''); if (N === x && validCode(c)) return lookup(c);
    }
    if (N === x) fail('scan', 'No barcode found in that photo. Try closer and flatter, or type the number.');
  } catch (e) { if (N === x) fail('scan', why(e)); }
}
async function lookup(raw) {
  stopCam(); const code = norm(raw), mine = get('fd-' + code);
  if (mine) return toReview([fromFood(mine)], { note: 'From your own foods.' });
  const x = wait('Looking up ' + code + '…'); x.code = code;
  if (!window.claude) try {      // the installed app can reach Open Food Facts directly
    const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=product_name,brands,nutriments,serving_quantity`, { signal: x.ctl.signal }), j = await r.json(), n = j.product?.nutriments;
    if (N !== x || x.step !== 'wait') return;
    if (n && n['energy-kcal_100g'] != null) return toReview([{ t: j.product.product_name || 'Product ' + code, brand: j.product.brands || '', code, g: num(j.product.serving_quantity) || 100, per: per100({ kcal: n['energy-kcal_100g'], p: n.proteins_100g, c: n.carbohydrates_100g, f: n.fat_100g, fb: n.fiber_100g }) }], { note: 'From Open Food Facts, which is filled in by volunteers. Compare it with the pack.', src: ['https://world.openfoodfacts.org/product/' + code] });
  } catch { if (N !== x || x.step !== 'wait') return; }
  if (S.web) try {
    const r = await ask(`Find the packaged food with barcode (EAN/GTIN) ${code}. Search the web for that exact number, for example on Open Food Facts or a supermarket site. Only report a product if a source ties it to exactly this barcode and gives its nutrition values. Never guess. Reply with only JSON: {"found":true,"name":"","brand":"","per100":{"kcal":0,"p":0,"c":0,"f":0},"serving_g":0,"urls":["https://..."]} where p, c, f are grams of protein, carbohydrate and fat per 100 g or 100 ml. If you cannot confirm it, reply {"found":false}.`, { webSearch: true });
    if (N !== x || x.step !== 'wait') return;
    if (r?.found === true && r.name && num(r.per100?.kcal) >= 0 && r.per100) return toReview([{ t: String(r.name).slice(0, 90), brand: String(r.brand || '').slice(0, 60), code, g: clamp(num(r.serving_g), 0, 2000) || 100, per: per100(r.per100) }], { note: 'Found on the web. Compare it with the pack before you add it.', src: (Array.isArray(r.urls) ? r.urls : []).filter(okUrl).slice(0, 3) });
  } catch (e) { if (N !== x || x.step !== 'wait') return; x.err = why(e); }
  x.step = 'label'; drawFood();
}
const okUrl = u => { try { return new URL(u).protocol === 'https:'; } catch { return false; } };

// ---------- Asking Claude ----------
function wait(msg) { stopCam(); Object.assign(N, { step: 'wait', prev: N.step === 'wait' ? N.prev : N.step, msg, ctl: new AbortController() }); drawFood(); return N; }
function fail(step, err) { N.step = step; N.err = err; drawFood(); if (step === 'scan') startCam(); }
const ask = (q, o) => S.ai.json(q, { signal: N.ctl.signal, ...o });
const why = e => ({ cancelled: '', not_granted: 'You have not allowed this page to use Claude, so it cannot do this step. Reload the page to be asked again.', sampling_disabled: 'Claude is not available on this account.', rate_limited: 'Too many requests just now, or your Claude limit is reached. Try again later.', image_rejected: 'That picture could not be used. Try another one.', session_expired: 'Sign in to Claude again first.' })[e?.code] ?? (e?.message === 'image' ? 'That file could not be opened as a picture.' : 'That did not work. Try again.');
const SHAPE = 'Reply with only JSON: {"items":[{"name":"","grams":0,"kcal":0,"p":0,"c":0,"f":0}],"note":""}. kcal, p (protein), c (carbohydrate) and f (fat) are for the whole estimated portion of that item. List each food or drink separately, at most 12. Include cooking fat, dressing or sauce when likely. Use the note, one short sentence, for the biggest uncertainty. If there is no food or drink, return an empty items list.';
const estimate = r => (Array.isArray(r?.items) ? r.items : []).slice(0, 12).filter(i => num(i.grams) > 0 && i.name).map(i => { const g = clamp(num(i.grams), 1, 3000), k = 100 / g; return { t: String(i.name).slice(0, 80), g, per: per100({ kcal: num(i.kcal) * k, p: num(i.p) * k, c: num(i.c) * k, f: num(i.f) * k }) }; });
async function mealFromPhoto(file) {
  const x = wait('Looking at your plate…');
  try {
    const c = toCanvas(await loadImage(file), 1400), blob = await jpeg(c), items = estimate(await ask('This is a photo of what someone is eating or drinking. Identify each item and estimate its portion in grams, using the plate and cutlery for scale. ' + SHAPE, { images: blob }).then(r => (x.say = r?.note, r)));
    if (N !== x || x.step !== 'wait') return;
    if (!items.length) return fail('snap', 'No food found in that photo. Try again from above, in better light.');
    toReview(items, { blob, img: toCanvas(c, 700).toDataURL('image/jpeg', .75), note: 'Estimated from your photo. ' + String(x.say || '').slice(0, 200) });
  } catch (e) { if (N === x && x.step === 'wait') fail('snap', why(e)); }
}
async function mealFromText(t) {
  N.q = t; const x = wait('Working out the portions…');
  try {
    const r = await ask('Someone describes what they ate. Estimate each item, with usual portions where no amount is given. ' + SHAPE + '\n\nDescription:\n' + t.slice(0, 1500)), items = estimate(r);
    if (N !== x || x.step !== 'wait') return;
    items.length ? toReview(items, { note: 'Estimated from your description. ' + String(r.note || '').slice(0, 200) }) : fail('say', 'No food found in that. Name what you ate and roughly how much.');
  } catch (e) { if (N === x && x.step === 'wait') fail('say', why(e)); }
}
async function productFromLabel(file) {
  const x = wait('Reading the label…');
  try {
    const r = await ask('This photo shows food packaging with a nutrition table. Read the values per 100 g or 100 ml; convert from a serving if only that is given. Do not guess digits you cannot read. Reply with only JSON: {"readable":true,"name":"product name if visible","brand":"","per100":{"kcal":0,"p":0,"c":0,"f":0},"serving_g":0} where p, c, f are grams of protein, total carbohydrate and total fat.', { images: await jpeg(toCanvas(await loadImage(file), 1600), .9) });
    if (N !== x || x.step !== 'wait') return;
    if (!r?.readable || !r.per100) return fail('label', 'The table was not readable. Try closer, without glare.');
    toReview([{ t: String(r.name || '').slice(0, 90), brand: String(r.brand || '').slice(0, 60), code: x.code, keep: 1, open: 1, g: clamp(num(r.serving_g), 0, 2000) || 100, per: per100(r.per100) }], { note: 'Read from your photo. Check the numbers against the pack.' });
  } catch (e) { if (N === x && x.step === 'wait') fail('label', why(e)); }
}

const FOODACTS = {
  food: o => openFood(o.s, { m: o.m, d: o.d }),
  foodstep: o => openFood(o.v || o.s, { m: N.m, d: N.d, code: N.code }),
  foodback: () => { N.ctl?.abort(); N.edit ? closeDlg() : openFood(['label', 'wait', 'review'].includes(N.prev) || !N.prev ? 'find' : N.prev, { m: N.m, d: N.d, q: N.q }); },
  foodstop: () => { N.ctl?.abort(); const { prev, m, d, q, code } = N; openFood(prev === 'review' || !prev ? 'find' : prev, { m, d, q, code }); },
  byhand: () => { N.prev = N.step; toReview([{ t: N.q || '', g: 100, per: per100({}), blank: 1, open: 1, keep: 1, code: N.code }], { note: 'Copy the values per 100 g from the pack.' }); },
  pickbasic: o => { N.prev = 'find'; toReview([{ ...fromFood(BASICS.find(f => f.t === o.id)), fid: '' }]); },
  pickin: o => { N.prev = 'find'; toReview([fromFood(get(o.id))]); },
  pick: o => { openFood('find', { d: o.d }); FOODACTS.pickin(o); },
  portion: o => { const i = N.items[+o.n]; i.g = Math.round(i.g * +o.v * 10) / 10; const el = $('#ig-' + o.n); el.value = i.g; itemInput(el); },
  itdel: o => { N.items.splice(+o.n, 1); N.items.length ? drawFood() : FOODACTS.foodback(); },
  itadd: () => { N.items.push({ t: '', g: 100, per: per100({}), blank: 1, open: 1, keep: 1 }); drawFood(); $('#in-' + (N.items.length - 1)).focus(); },
  foodsave: saveFood,
  eatedit: o => { const e = get(dayId(o.d))?.items?.[o.id]; if (!e) return; openFood('find', { d: o.d, m: e.m }); Object.assign(N, { edit: o.id, at0: e.at, ph0: e.ph }); const k = e.g ? 100 / e.g : 1; toReview([{ t: e.t, g: e.g, per: { kcal: e.kcal * k, p: e.p * k, c: e.c * k, f: e.f * k, fb: e.fb == null ? null : e.fb * k } }]); },
  eatdel: o => { const e = get(dayId(o.d))?.items?.[o.id]; patch(dayId(o.d), { items: { [o.id]: null } }); toast('Removed ' + e.t, 'Undo', () => patch(dayId(o.d), { items: { [o.id]: e } })); },
  copyday: o => { const y = eaten(plus(o.d, -1)); if (!y.length) return toast('Nothing was logged the day before.'); const add = {}; y.forEach(({ id, ...e }, n) => add[uid() + n] = { ...e, m: mealFor(e.m, o.d), at: Date.now() + n }); up(dayId(o.d), 'day', { d: o.d, items: add }); toast(`Copied ${plural(y.length, 'food')}.`, 'Undo', () => patch(dayId(o.d), { items: Object.fromEntries(Object.keys(add).map(k => [k, null])) })); },
  water: o => { const cur = Math.round(num(get(dayId(o.d))?.water) / 250), n = +o.n; up(dayId(o.d), 'day', { d: o.d, water: (n === cur ? n - 1 : n) * 250 }); },
  foodgo: o => { S.ui.food = o.d; render(); },
  foodday: o => { S.ui.food = +o.v ? plus(S.ui.food || today(), +o.v) : null; render(); },
  toshop: o => { put({ k: 'shop', t: get(o.id).t, l: 'Groceries', done: false }); toast('Added to groceries.'); },
};
