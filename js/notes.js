// Projects & notes: one section with projects, notes (loose or belonging to a project) and a dated journal.
// A note belongs to a project through pj. A journal day is one document, 'jr-DATE'.
const MOODS = ['Great', 'Good', 'Okay', 'Low', 'Hard'];
const PROMPTS = ['What made you smile today?', 'What are you grateful for?', 'What was on your mind today?', 'What did you learn today?', 'What would you like to do differently tomorrow?', 'Who or what gave you energy?', 'What are you proud of today?'];
const NTABS = [['projects', 'Projects'], ['notes', 'Notes'], ['journal', 'Journal']];
const noteHead = (t, x = '') => `<div class="title cht0"><h1>${t}</h1>${x}</div><nav class="chips scroll dtabs" aria-label="Projects and notes">${NTABS.map(([k, l]) => `<a class="chip" href="#${k}" ${route() === k ? 'aria-current="page"' : ''}>${l}</a>`).join('')}</nav>`;
const projectOf = n => { const p = n.pj && get(n.pj); return p?.k === 'project' ? p : null; };
const notesOf = id => all('note').filter(n => n.pj === id).sort(by(n => -(n.ed || n.at)));
const lines = n => String(n.x || '').split('\n').map(s => s.trim()).filter(Boolean);
const noteName = n => n.t || lines(n)[0]?.slice(0, 70) || 'Untitled';
const stamp = t => new Date(t).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const noteRow = (n, on, inside) => { const l = lines(n), p = inside ? null : projectOf(n); return `<button type="button" class="ni" aria-pressed="${on}" data-a="note" data-id="${esc(n.id)}"><b>${esc(noteName(n))}</b><small>${esc((n.t ? l[0] : l[1])?.slice(0, 70) || stamp(n.ed || n.at))}</small>${p ? pill(p.t, 'blue') : ''} ${pill(n.g)}</button>`; };
const noteEditor = (o, back) => `<section class="card ne">${btn(ic('left') + back, 'note', { id: '' }, 'ghost back')}<input id="nt-${esc(o.id)}" class="nt" data-note="${esc(o.id)}" data-k="t" value="${esc(o.t)}" placeholder="Title" aria-label="Title">
  <div class="nm"><label for="np-${esc(o.id)}">Project</label><select id="np-${esc(o.id)}" data-note="${esc(o.id)}" data-k="pj">${opts([['', 'None'], ...all('project').sort(by(p => p.t.toLowerCase())).map(p => [p.id, p.t])], projectOf(o)?.id || '')}</select><input id="ng-${esc(o.id)}" class="ng" data-note="${esc(o.id)}" data-k="g" value="${esc(o.g)}" placeholder="Tag" aria-label="Tag"></div>
  <textarea id="nb-${esc(o.id)}" class="nb" data-note="${esc(o.id)}" data-k="x" placeholder="Start writing" aria-label="Note">\n${esc(o.x)}</textarea><footer><span class="soft">Edited ${stamp(o.ed || o.at)}. Saves as you type.</span>${icb('trash', 'Delete note', 'remove', { id: o.id })}</footer></section>`;

function projectsPage() {
  const o = S.ui.pj && get(S.ui.pj); if (o?.k === 'project') return projectPage(o);
  const [f, l, a] = areaBar('project', all('project').sort(by(x => (progress(x) >= 100 ? 1 : 0) + (x.by || '9'))));
  return noteHead('Projects', newBtn('project', 'New project', { area: a })) + f + (l.length ? `<div class="cards">${l.map(stepCard).join('')}</div>` : empty(a ? `No projects in ${esc(a)} yet.` : 'No projects yet. What has been sitting in your head?', newBtn('project', 'New project', { area: a })));
}
function projectPage(o) {
  const l = notesOf(o.id), n = l.find(x => x.id === S.ui.note); if (n) return noteEditor(n, 'Back to ' + esc(o.t.length > 24 ? o.t.slice(0, 23) + '…' : o.t)).replace('ghost back"', 'ghost pjb"');
  const t = (o.steps || []).length, d = (o.steps || []).filter(s => s.done).length;
  return `${btn(ic('left') + 'All projects', 'pjopen', { id: '' }, 'ghost pjb')}<div class="title cht0"><h1>${esc(o.t)}</h1>${btn(ic('edit') + 'Edit', 'edit', { id: o.id })}</div><p class="pjp">${pill(o.a)} ${pill(o.by ? 'By ' + fmt(o.by) : '')}</p>${o.x ? `<p class="pjx">${esc(o.x)}</p>` : ''}<div class="grid two chg">
    ${card('Notes', quick('pnote', 'Write a quick note', { id: o.id }) + (l.map(x => noteRow(x, false, true)).join('') || '<p class="soft nn">Ideas, links, measurements: anything for this project.</p>'), btn(ic('plus') + 'Longer note', 'newnote', { pj: o.id }, 'ghost'))}
    ${card('Steps', (t ? bar(progress(o)) + `<p class="soft">${d} of ${t} done</p>` : '') + stepList(o))}</div>`;
}
function notesPage() {
  const list = all('note').sort(by(x => -(x.ed || x.at))), ps = all('project').filter(p => list.some(n => n.pj === p.id)).sort(by(p => p.t.toLowerCase())), cur = S.ui.np === '-' || ps.some(p => p.id === S.ui.np) ? S.ui.np : '';
  const q = (S.ui.nq || '').toLowerCase(), f = list.filter(n => (!cur || (cur === '-' ? !projectOf(n) : n.pj === cur)) && [n.t, n.x, n.g, projectOf(n)?.t].join(' ').toLowerCase().includes(q)), o = list.find(n => n.id === S.ui.note) || (S.ui.narrow ? null : f[0]), th = all('thought');
  return noteHead('Notes', btn(ic('plus') + 'New note', 'newnote', {}, 'main')) + (th.length ? card('Thoughts to sort', th.map(thought).join('')) : '') + (list.length ? `<div class="notes ${S.ui.note && o ? 'open' : ''}"><section class="card nl">${ps.length ? chips([['', 'All'], ...ps.map(p => [p.id, p.t]), ['-', 'No project']], cur, 'npick') : ''}<input id="nq" type="search" placeholder="Search notes" aria-label="Search notes" value="${esc(S.ui.nq || '')}">${f.map(n => noteRow(n, n.id === o?.id)).join('') || '<p class="soft">No note matches.</p>'}</section>
  ${o ? noteEditor(o, 'All notes') : ''}</div>` : empty('No notes yet.', btn(ic('plus') + 'New note', 'newnote', {}, 'main')));
}

// ---------- Journal ----------
const jr = d => get('jr-' + d) || {};
const written = () => all('jr').filter(j => (j.x || '').trim() || j.mo).sort(by(j => j.d)).reverse();
function journalPage() {
  const now = today(), d = S.ui.jd && S.ui.jd < now ? S.ui.jd : now, j = jr(d), l = written(), q = (S.ui.jq || '').toLowerCase(), f = l.filter(x => x.d !== d && (!q || ((x.x || '') + ' ' + (x.mo || '') + ' ' + fmt(x.d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })).toLowerCase().includes(q))), m = l.filter(x => x.d.slice(0, 7) === now.slice(0, 7)).length;
  let mon = ''; const more = S.ui.jall ? f : f.slice(0, 30);
  return noteHead('Journal') + `<div class="grid two chg jg"><section class="card je"><header><div><small>${fmt(d, { weekday: 'long' })}${d === now ? ', today' : ''}</small><h2>${fmt(d, { day: 'numeric', month: 'long', year: 'numeric' })}</h2></div>${icb('left', 'Day before', 'jmove', { v: -1 })}${d < now ? icb('right', 'Day after', 'jmove', { v: 1 }) + btn('Today', 'jmove', { v: 0 }, 'ghost') : ''}</header>
    <div class="chips moods" role="group" aria-label="How was your day?">${MOODS.map(x => `<button type="button" class="chip" aria-pressed="${j.mo === x}" data-a="jmood" data-d="${d}" data-v="${x}">${x}</button>`).join('')}</div>
    <textarea id="jt-${d}" class="nb" data-jr="${d}" placeholder="${PROMPTS[days('2024-01-01', d) % PROMPTS.length]}" aria-label="Journal for ${long(d)}">\n${esc(j.x)}</textarea><footer><span class="soft">${j.ed ? `Last written ${stamp(j.ed)}. ` : ''}Saves as you type.</span>${j.id ? icb('trash', 'Delete this entry', 'remove', { id: j.id }) : ''}</footer></section>
    <section class="card"><header><h2>Earlier days</h2><span class="soft">${m} this month</span></header>${l.length > 1 || q ? `<input id="jq" type="search" placeholder="Search your journal" aria-label="Search your journal" value="${esc(S.ui.jq || '')}">` : ''}${more.map(x => { const k = fmt(x.d, { month: 'long', year: 'numeric' }), h = k !== mon ? `<h3 class="jm">${k}</h3>` : ''; mon = k; return h + `<button type="button" class="ni jr" data-a="jgo" data-d="${x.d}"><span class="jd"><b>${D(x.d).getDate()}</b><small>${WD[wd(x.d)]}</small></span><span class="t">${esc(lines(x).join(' ').slice(0, 110) || 'No words, just a mood.')}</span>${pill(x.mo)}</button>`; }).join('') || `<p class="soft">${q ? 'Nothing found.' : 'Days you write show up here.'}</p>`}${f.length > more.length ? btn('Show all', 'jall', {}, 'ghost') : ''}</section></div>`;
}
const tdShift = (l, d) => {
  const old = l.map(t => [t.id, { d: t.d, o: t.o ?? null }]), last = Math.max(Date.now(), ...todoOn(d).map(t => t.o ?? t.at ?? 0));
  l.forEach((t, i) => patch(t.id, { d, o: last + 1 + i })); toast(`${l.length === 1 ? 'Moved' : `${l.length} moved`} to ${d === today() ? 'today' : 'tomorrow'}.`, 'Undo', () => old.forEach(([id, f]) => patch(id, f)));
};
const NOTEACTS = {
  tdday: o => { S.ui.tdd = o.v; render(); },
  tdgo: o => { const t = get(o.id); if (t) tdShift([t], t.d === today() ? plus(today(), 1) : today()); },
  tdall: () => tdShift(todoOn(today()).filter(t => !t.done), plus(today(), 1)),
  tdmove: () => { const l = leftOver(); l.forEach(t => patch(t.id, { d: today(), o: null })); toast('Moved to today.'); },
  tdleave: () => { leftOver().forEach(t => patch(t.id, { lo: 1 })); toast('Left on their own day. You can still find them in your Plan.'); },
  note: o => { S.ui.note = o.id; render(); scrollTo(0, 0); },
  newnote: o => {
    const go = () => { const n = put({ k: 'note', t: '', x: '', g: '', pj: o.pj || (['-', undefined].includes(S.ui.np) ? '' : S.ui.np), ed: Date.now() }); S.ui.note = n.id; queueMicrotask(() => { scrollTo(0, 0); $('#nt-' + n.id)?.focus(); }); };
    closeIf(); if (o.pj || route() === 'notes') return go(); location.hash = 'notes'; setTimeout(go, 60);
  },
  npick: o => { S.ui.np = o.v; S.ui.note = ''; render(); },
  pjopen: o => { S.ui.pj = o.id; S.ui.note = ''; if (route() !== 'projects') location.hash = 'projects'; render(); scrollTo(0, 0); },
  jmood: o => up('jr-' + o.d, 'jr', { d: o.d, mo: jr(o.d).mo === o.v ? '' : o.v }),
  jmove: o => { flush(); S.ui.jd = +o.v ? plus(S.ui.jd || today(), +o.v) : null; if (S.ui.jd >= today()) S.ui.jd = null; render(); },
  jgo: o => { flush(); S.ui.jd = o.d; render(); scrollTo(0, 0); },
  jall: () => { S.ui.jall = 1; render(); },
};
document.addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.jr) { const v = el.value, d = el.dataset.jr; later('jr' + d, () => up('jr-' + d, 'jr', { d, x: v, ed: Date.now() })); }
  else if (el.id === 'jq') { S.ui.jq = el.value; el._v0 = el.value; render(); }
});
Object.assign(PAGES, { projects: projectsPage, notes: notesPage, journal: journalPage });

// ---------- Hold a to-do and drag it to another place ----------
// A short hold starts the drag, so a normal swipe still scrolls the page and a tap still opens the to-do.
let G = null, gEnd = 0;
const gRow = el => el.closest?.('.tdl .row'), gId = r => r.querySelector('.t').dataset.id;
const gCancel = () => { if (!G) return; clearTimeout(G.w); cancelAnimationFrame(G.f); G.r.classList.remove('lift'); G.r.style.transform = ''; G = null; };
function gMove() {
  if (!G?.on) return; const { r } = G, sib = [...r.parentNode.children], half = r.offsetHeight / 2;
  r.style.transform = ''; let top = r.getBoundingClientRect().top; const want = G.y - G.dy;
  for (let i = sib.indexOf(r) - 1; i >= 0 && want < sib[i].getBoundingClientRect().top + sib[i].offsetHeight / 2; i--) r.parentNode.insertBefore(r, sib[i]);
  for (let i = sib.indexOf(r) + 1; i < sib.length && want + 2 * half > sib[i].getBoundingClientRect().top + sib[i].offsetHeight / 2; i++) r.parentNode.insertBefore(r, sib[i].nextSibling);
  top = r.getBoundingClientRect().top; r.style.transform = `translateY(${want - top}px) scale(1.02)`;
}
function gScroll() { if (!G?.on) return; const s = G.y < 90 ? -7 : G.y > innerHeight - 130 ? 7 : 0; if (s) { scrollBy(0, s); gMove(); } G.f = requestAnimationFrame(gScroll); }
document.addEventListener('pointerdown', e => {
  gCancel(); const r = gRow(e.target); if (!r || e.button || e.target.closest('.ck, [data-a=remove], [data-a=tdgo]') || r.parentNode.children.length < 2) return;
  G = { r, id: e.pointerId, x: e.clientX, y: e.clientY, dy: e.clientY - r.getBoundingClientRect().top };
  G.w = setTimeout(() => { if (!G) return; if (!r.isConnected) return gCancel(); G.on = 1; G.dy = G.y - r.getBoundingClientRect().top; r.classList.add('lift'); navigator.vibrate?.(12); gMove(); gScroll(); }, 380);
});
document.addEventListener('pointermove', e => { if (!G || e.pointerId !== G.id) return; if (!G.on && Math.hypot(e.clientX - G.x, e.clientY - G.y) > 9) return gCancel(); G.y = e.clientY; gMove(); });
document.addEventListener('touchmove', e => { if (G?.on) e.preventDefault(); }, { passive: false });
document.addEventListener('contextmenu', e => { if (gRow(e.target)) e.preventDefault(); });
document.addEventListener('pointercancel', () => { const on = G?.on; gCancel(); if (on) render(); });
document.addEventListener('pointerup', e => {
  if (!G || e.pointerId !== G.id) return; const { on, r } = G, ids = on && r.isConnected ? [...r.parentNode.children].map(gId) : []; gCancel(); if (!on) return;
  gEnd = e.timeStamp; ids.forEach((id, i) => get(id) && get(id).o !== i && patch(id, { o: i })); render();
});
document.addEventListener('click', e => { if (gEnd && e.timeStamp - gEnd < 350 && e.target.closest?.('.tdl')) { e.preventDefault(); e.stopImmediatePropagation(); } gEnd = 0; }, true);
