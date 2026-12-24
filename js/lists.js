// Lists the person makes their own: goal and project categories, and calendar colours. Both are kept in settings.
const areas = () => cfg().areas || AREAS;
const PALETTE = [{ id: 'blue', n: 'Blue' }, { id: 'rose', n: 'Rose' }, { id: 'sand', n: 'Sand' }, { id: 'lilac', n: 'Lilac' }];
const TINTS = { blue: '#d5e7f5', rose: '#f5d3d3', sand: '#f3e2c2', lilac: '#e5d9f0' };       // these four also have night versions in app.css
const palette = () => cfg().pal?.length ? cfg().pal : PALETTE;
const isHex = h => /^#[0-9a-f]{6}$/i.test(h || '');
const hexOf = c => isHex(c) ? c.toLowerCase() : (palette().find(p => p.id === c)?.h || '').toLowerCase();

// color(c) gives a class name. A chosen colour gets its own rule, with dark or white text, whichever reads better.
const made = new Set(), sheet = document.head.appendChild(document.createElement('style')).sheet;
const lum = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((t, v, i) => t + v * [.2126, .7152, .0722][i], 0);
function color(c) {
  const h = hexOf(c);
  if (!isHex(h)) return TINTS[c] ? c : palette()[0].id !== c && palette()[0].id ? color(palette()[0].id) : 'blue';
  if (!made.has(h)) {
    const L = lum(h), dark = (L + .05) / (lum('#2a1318') + .05) >= 1.05 / (L + .05), ink = dark ? '#2a1318' : '#ffffff';
    sheet.insertRule(`.x-${h.slice(1)}{background:${h};color:${ink};--ink:${ink};--soft:${ink};--btn:${ink};--btnink:${dark ? '#ffffff' : '#2a1318'}}`); made.add(h);
  }
  return 'x-' + h.slice(1);
}
const swatches = v => { const one = isHex(v); return `<div class="sws">${palette().map(p => `<button type="button" class="sw ${color(p.id)} ${v === p.id ? 'on' : ''}" data-a="swatch" data-v="${esc(p.id)}" aria-pressed="${v === p.id}">${esc(p.n)}</button>`).join('')}<label class="sw own ${one ? 'on ' + color(v) : ''}">${one ? 'My own' : ic('plus') + 'Any colour'}<input type="color" aria-label="Pick any colour" value="${one ? esc(v) : '#8fbfe0'}" data-c="pickhex"></label></div>`; };

// ---------- Category filter on Goals and Projects ----------
function areaBar(k, list) {
  const as = areas(), n = a => list.filter(x => a === '-' ? !as.includes(x.a) : x.a === a).length, cur = S.ui['f' + k] || '', ok = cur === '' || cur === '-' && n('-') || as.includes(cur) ? cur : '';
  const chip = (v, l, c) => `<button type="button" class="chip" aria-pressed="${v === ok}" data-a="filter"${data({ k, v })}>${esc(l)}${c ? ` <small>${c}</small>` : ''}</button>`;
  return [`<div class="chips wrap" role="group" aria-label="Categories">${chip('', 'All', list.length)}${as.map(a => chip(a, a, n(a))).join('')}${n('-') ? chip('-', 'No category', n('-')) : ''}<button type="button" class="chip edit" data-a="editareas">${ic('edit')}Edit categories</button></div>`,
    ok === '' ? list : list.filter(x => ok === '-' ? !as.includes(x.a) : x.a === ok), ok === '-' ? '' : ok];
}

// ---------- Editor for both lists ----------
let E = null; // {type, rows: [{o: original name or id, n: name, h: colour}]}
const usedBy = a => [...all('goal'), ...all('project')].filter(x => x.a === a);
function openList(type) { E = { type, rows: type === 'areas' ? areas().map(a => ({ o: a, n: a })) : palette().map(p => ({ o: p.id, n: p.n, h: p.h || '' })) }; drawList(); }
function drawList() {
  const col = E.type === 'pal';
  openDlg(`<form class="sheet" data-f="list"><header><h2 id="dlgt">${col ? 'My colours' : 'Categories'}</h2>${icb('x', 'Close', 'close')}</header>
    <p class="soft">${col ? 'Tap a colour to change it. Tasks and plans that use it change too.' : 'Goals and projects share these. Renaming one renames it everywhere.'}</p>
    <div class="stack">${E.rows.map((r, i) => `<div class="lr">${col ? `<input type="color" data-e="h" data-i="${i}" aria-label="Colour of ${esc(r.n || 'new colour')}" value="${esc(r.h || TINTS[r.o] || '#8fbfe0')}">` : ''}<input id="le-${i}" data-e="n" data-i="${i}" value="${esc(r.n)}" maxlength="30" placeholder="${col ? 'Name, such as Work' : 'New category'}" aria-label="Name" autocomplete="off">${!col && r.o && usedBy(r.o).length ? `<small>${usedBy(r.o).length} used</small>` : ''}${E.rows.length > 1 ? icb('trash', 'Delete ' + (r.n || 'row'), 'listdel', { i }) : ''}</div>`).join('')}</div>
    ${btn(ic('plus') + (col ? 'Add a colour' : 'Add a category'), 'listadd', {}, 'ghost')}
    <p class="hint">${col ? 'If you delete a colour, things that use it keep how they look.' : 'If you delete a category, its goals and projects stay, without a category.'}</p>
    <footer><button class="b main">Save</button></footer></form>`);
}
function saveList() {
  const col = E.type === 'pal', rows = E.rows.map(r => ({ ...r, n: r.n.trim() })).filter(r => r.n || r.o), low = rows.map(r => r.n.toLowerCase());
  if (rows.some(r => !r.n)) return toast('Give each one a name, or delete it.');
  if (new Set(low).size < low.length) return toast('Two of them have the same name.');
  if (!rows.length) return toast('Keep at least one.');
  if (!col && low.some(n => ['-', 'all', 'no category'].includes(n))) return toast('That name is already used by the list itself. Choose another.');
  if (!S.sure && !S.demo) return toast('Still connecting. Try again in a moment.');
  if (col) {
    const gone = palette().filter(p => !rows.some(r => r.o === p.id));
    for (const p of gone) if (p.h) for (const x of S.docs.values()) if (x.c === p.id && ['task', 'month', 'routine'].includes(x.k)) patch(x.id, { c: p.h });
    up('settings', 'settings', { pal: rows.map(r => ({ id: r.o || uid(), n: r.n, h: isHex(r.h) ? r.h : TINTS[r.o] ? '' : '#8fbfe0' })) });
  } else {
    const to = new Map(areas().map(a => [a, rows.find(r => r.o === a)?.n || '']));
    for (const x of [...all('goal'), ...all('project')]) if (to.has(x.a) && to.get(x.a) !== x.a) patch(x.id, { a: to.get(x.a) });
    for (const k of ['fgoal', 'fproject']) if (to.has(S.ui[k])) S.ui[k] = to.get(S.ui[k]);
    up('settings', 'settings', { areas: rows.map(r => r.n) });
  }
  closeDlg(); toast('Saved.');
}
const LISTACTS = {
  editareas: () => openList('areas'), editpal: () => openList('pal'),
  listadd: () => { E.rows.push({ o: '', n: '', h: E.type === 'pal' ? ['#f2a65a', '#7fb685', '#e58fb1', '#5b8def', '#c9a0dc', '#f4d35e'][E.rows.length % 6] : '' }); drawList(); $('#le-' + (E.rows.length - 1)).focus(); },
  listdel: o => { E.rows.splice(+o.i, 1); drawList(); },
  swatch: (o, el) => { const w = el.closest('.sws'); $('#f-c').value = o.v; w.outerHTML = swatches(o.v); },
};
