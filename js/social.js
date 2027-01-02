// Social media: numbers read through the person's own connector (read only), ideas and planned posts.
const STAGE = { idea: 'Idea', film: 'To film', edit: 'To edit', ready: 'Ready', posted: 'Posted' }, FMTS = { video: 'Video', photo: 'Photo carousel' };
const WEEKMAX = 4, WEEKMIN = 3, CONN = 'Windsor.ai';
FORMS.post = ['post', [['t', 'Title', 'text', 1], ['d', 'Post on', 'date'], ['tm', 'Time', 'time'], ['fd', 'Film on', 'date'], ['stage', 'Stage', 'select', Object.entries(STAGE)], ['fmt', 'Kind', 'select', Object.entries(FMTS)], ['hook', 'First text on screen', 'area'], ['lines', 'Other text, one per line', 'lines'], ['shots', 'Shot list, one per line', 'lines'], ['sound', 'Sound', 'text'], ['cap', 'Caption', 'area'], ['tags', 'Hashtags', 'text'], ['x', 'Notes', 'area']]];
const posts = () => all('post'), plannedPosts = () => posts().filter(p => p.st === 'plan' && p.d), tk = () => get('tiktok') || {}, socset = () => get('socset') || {};
const vids = () => Object.entries(tk().v || {}).filter(([, v]) => v).map(([id, v]) => ({ id, ...v })).sort(by(v => v.d)).reverse();
const fols = () => Object.entries(tk().fol || {}).filter(([, n]) => n > 0).sort(by(x => x[0]));
const weekPosts = d => plannedPosts().filter(p => week(d).includes(p.d));
const weekDone = d => { const w = week(d); return Math.max(vids().filter(v => w.includes(v.d)).length, weekPosts(d).filter(p => p.stage === 'posted').length); };
const weekLoad = d => Math.max(weekPosts(d).length, weekDone(d) + weekPosts(d).filter(p => p.stage !== 'posted').length);

// ---------- A free day ----------
function freeDay() {
  const t = today(), ev = new Set(evs().filter(e => e.st === 'going').map(goDay)), ps = new Set(plannedPosts().map(p => p.d)), busy = d => all('task').filter(x => x.d === d && !x.done).length >= 5;
  for (const [max, gap] of [[WEEKMIN, 1], [WEEKMAX, 1], [WEEKMAX, 0]]) for (let i = 2; i < 70; i++) { const d = plus(t, i); if (ev.has(d) || ps.has(d) || busy(d) || weekLoad(d) >= max || gap && (ps.has(plus(d, -1)) || ps.has(plus(d, 1)))) continue; return d; }
  return plus(t, 2);
}
const filmDay = d => { const ev = new Set(evs().filter(e => e.st === 'going').map(goDay)), f = new Set(plannedPosts().map(p => p.fd)); let x = ''; for (let i = 1; i < 6; i++) { const y = plus(d, -i); if (y < today()) break; if (ev.has(y)) continue; x ||= y; if (!f.has(y)) return y; } return x || (d < today() ? '' : d); };
function planDlg(id) {
  const p = get(id), d = freeDay();
  openDlg(`<form class="sheet" data-f="postplan" data-id="${esc(id)}"><header><h2 id="dlgt">Plan it</h2>${icb('x', 'Close', 'close')}</header><p><b>${esc(p.t)}</b></p><p>${esc(long(d))} is free, and that week has ${plural(weekLoad(d), 'post')} so far.</p><div class="flds"><div class="fld"><label for="pp-f">Film on</label><input id="pp-f" type="date" name="fd" value="${esc(filmDay(d))}"></div><div class="fld"><label for="pp-d">Post on</label><input id="pp-d" type="date" name="d" value="${esc(d)}" required></div></div><footer><button class="b main">Put it in my calendar</button></footer></form>`);
}

// ---------- Page ----------
const ol = a => (a || []).length ? `<ol>${a.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : '';
const postBody = p => `${p.hook || p.lines?.length ? `<h4>On-screen text</h4>${ol([p.hook, ...(p.lines || [])].filter(Boolean))}` : ''}${p.shots?.length ? `<h4>Shot list</h4>${ol(p.shots)}` : ''}${p.sound ? `<h4>Sound</h4><p>${esc(p.sound)}</p>` : ''}${p.cap ? `<h4>Caption</h4><p>${esc(p.cap)} ${esc(p.tags || '')}</p>` : ''}${p.why ? `<h4>Why it could work</h4><p>${esc(p.why)}</p>` : ''}${p.x ? `<h4>Notes</h4><p>${esc(p.x)}</p>` : ''}`;
function socialPage() {
  const f = fols(), now = f.at(-1), was = f.filter(x => x[0] <= plus(now?.[0] || today(), -7)).at(-1), v = vids(), ads = tk().ads || {}, kn = v.filter(x => ads[x.id] != null), un = v.filter(x => ads[x.id] == null && x.d >= plus(today(), -60)), paid = sum(kn, x => Math.min(ads[x.id], x.views)), free = sum(kn, x => x.views) - paid;
  const nx = plannedPosts().filter(p => p.stage !== 'posted' && p.d >= today()).sort(by(p => p.d + (p.tm || '')))[0], late = plannedPosts().filter(p => p.stage !== 'posted' && p.d < today()), dn = weekDone(today()), left = weekPosts(today()).filter(p => p.stage !== 'posted' && p.d >= today()).length, tab = S.ui.sot || 'new', list = { new: posts().filter(p => p.st === 'new').sort(by(p => -p.at)), saved: posts().filter(p => p.st === 'saved').sort(by(p => p.at)), plan: plannedPosts().filter(p => p.stage !== 'posted').sort(by(p => p.d)) }, L = list[tab] || [], st = safeUrl(socset().studio);
  return title('Social media', tk().synced ? `Numbers read from TikTok ${tk().synced === today() ? 'today' : 'on ' + fmt(tk().synced, { day: 'numeric', month: 'long' })}. This page never posts or replies for you.` : 'Your numbers, ideas and next posts. This page never posts or replies for you.', `<div class="acts">${S.mcp ? btn(S.ui.sync ? 'Reading TikTok…' : 'Refresh numbers', 'sosync') : ''}${inClaude ? sendBtn() : getBtn()}${st ? `<a class="b" href="${esc(st)}" target="_blank" rel="noopener">${ic('link')}Deeper analysis in my studio</a>` : ''}</div>`) + `
  <div class="grid socs"><section class="card"><h2>Followers</h2><p class="fig">${now ? r0(now[1]) : '–'}</p><p class="soft">${now && was ? `${now[1] - was[1] >= 0 ? '+' : '−'}${Math.abs(now[1] - was[1])} in the last week` : now ? 'Counted ' + fmt(now[0]) : inClaude ? 'Refresh to read them.' : 'Bring them in from Claude.'}</p></section>
  <section class="card"><h2>Free views</h2><p class="fig">${kn.length ? r0(free) : '–'}</p><p class="soft">${kn.length ? `From ${plural(kn.length, 'post')}, without ads` : 'Say which posts had ads to see this.'}</p></section>
  <section class="card"><h2>Views from ads</h2><p class="fig">${kn.length ? r0(paid) : '–'}</p><p class="soft">${kn.length ? `${pct(paid, paid + free)}% of those views` : 'TikTok does not share this by itself.'}</p></section>
  <section class="card"><h2>This week</h2><p class="fig">${dn} <small>of ${WEEKMIN}–${WEEKMAX} posts</small></p><div class="dots" role="img" aria-label="${dn} posted, ${left} planned">${[0, 1, 2, 3].map(i => `<i class="${i < dn ? 'on' : i < dn + left ? 'half' : ''}"></i>`).join('')}</div><p class="soft">${left ? `${plural(left, 'more post')} planned this week` : dn >= WEEKMIN ? 'You reached your week.' : 'No more posts planned this week'}</p></section></div>
  ${nx ? `<section class="hero nextp"><small>Next post, ${esc(long(nx.d))}${nx.tm ? ' at ' + esc(nx.tm) : ''}</small><h2>${esc(nx.t)}</h2><p>${esc(nx.hook || '')}</p><div class="acts">${btn('Open', 'postopen', { id: nx.id })}<span class="pill">${STAGE[nx.stage] || 'Idea'}</span></div></section>` : ''}
  ${late.length ? card('Past their day', late.map(p => `<div class="row"><button type="button" class="t" data-a="postopen" data-id="${esc(p.id)}">${esc(p.t)}<small>${esc(fmt(p.d, { weekday: 'long', day: 'numeric', month: 'long' }))}</small></button>${btn('Posted', 'poststage', { id: p.id, v: 'posted' })}${btn('Move', 'calmove', { id: p.id, w: 'd' })}</div>`).join(''), '', 'gapt') : ''}
  ${un.length && v.length ? card('Did you use ads on these?', `<p class="soft">TikTok doesn’t share this, so your answer separates free views from paid ones.</p>${un.slice(0, 5).map(x => `<div class="row wrapr"><span class="t">${esc(x.t)}<small>${esc(fmt(x.d))}, ${r0(x.views)} views</small></span>${btn('No ads', 'adno', { id: x.id })}${btn('Yes, ads', 'adyes', { id: x.id })}</div>`).join('')}`, '', 'gapt') : ''}
  <h2 class="sec">Ideas</h2>${!inClaude ? '' : `<form class="card budq" data-f="ideas"><label for="idq"><b>Get new ideas</b><small>Faceless, without voice-over. Say what’s coming up, or leave it empty.</small></label><div><input id="idq" name="q" placeholder="Exam week, a gala, a quiet Sunday" autocomplete="off"><button class="b main" ${S.ai && !S.ui.gen ? '' : 'disabled'}>${S.ui.gen ? 'Writing…' : 'Give me 5 ideas'}</button></div></form>`}
  ${chips([['new', `New (${list.new.length})`], ['saved', `Saved (${list.saved.length})`], ['plan', `Planned (${list.plan.length})`]], tab, 'sotab')}
  <div class="cards">${L.map(p => `<article class="card idc"><p class="soft">${FMTS[p.fmt] || 'Video'}${p.len ? ', ' + esc(p.len) : ''}${p.d && p.st === 'plan' ? '. ' + esc(fmt(p.d, { weekday: 'long', day: 'numeric', month: 'long' })) : ''}</p><h3>${esc(p.t)}</h3>${p.hook ? `<p class="hk">“${esc(p.hook)}”</p>` : ''}<details><summary>Text, shots, sound and caption</summary>${postBody(p)}</details><div class="acts">${p.st === 'plan' ? btn('Open', 'postopen', { id: p.id }) : btn('Plan it', 'postplan', { id: p.id }, 'main') + (p.st === 'new' ? btn('Save for later', 'postsave', { id: p.id }) : '') + btn('Not for me', 'postno', { id: p.id }, 'ghost')}</div></article>`).join('')}</div>${L.length ? '' : empty({ new: inClaude ? 'No new ideas. Ask for five above.' : 'No new ideas. Your Claude planner writes them, and you bring them in here.', saved: 'Ideas you save for later wait here.', plan: 'Nothing planned yet. Choose Plan it on an idea.' }[tab], btn(ic('plus') + 'Write my own', 'new', { kind: 'post' }))}`;
}
function openPost(id) {
  const p = get(id); if (!p) return; const ks = Object.keys(STAGE), i = Math.max(0, ks.indexOf(p.stage));
  openDlg(`<div class="sheet"><header><h2 id="dlgt">${esc(p.t)}</h2>${icb('x', 'Close', 'close')}</header>${p.st === 'plan' ? `<p>${[p.fd && p.stage !== 'posted' ? 'Film on ' + long(p.fd) : '', p.d ? (p.stage === 'posted' ? 'Posted on ' : 'Post on ') + long(p.d) + (p.tm ? ' at ' + p.tm : '') : ''].filter(Boolean).map(esc).join('<br>')}</p>` : ''}
    <div class="stg" role="group" aria-label="Stage">${ks.map((k, j) => `<button type="button" class="${j === i ? 'on' : j < i ? 'past' : ''}" aria-pressed="${j === i}" data-a="poststage" data-id="${esc(id)}" data-v="${k}">${STAGE[k]}</button>`).join('')}</div>${get(p.ev) ? `<p class="soft">For ${esc(get(p.ev).t)}</p>` : ''}<div class="idb">${postBody(p)}</div>
    <div class="acts">${p.st === 'plan' ? btn('Move post', 'calmove', { id, w: 'd' }) + (p.stage !== 'posted' ? btn(p.fd ? 'Move filming day' : 'Add a filming day', 'calmove', { id, w: 'fd' }) : '') : btn('Plan it', 'postplan', { id }, 'main')}${p.cap ? btn(ic('copy') + 'Copy caption', 'postcopy', { id }) : ''}${p.d && p.st === 'plan' ? btn(ic('week') + 'Apple Calendar', 'postcal', { id }) : ''}</div>
    <footer>${btn('Delete', 'remove', { id }, 'ghost')}${btn('Edit', 'postedit', { id })}</footer></div>`);
}

// ---------- Ideas from Claude ----------
const IDEA_RULES = 'Hard rules: never show a face and never use a voice-over. Tell it with on-screen text, hands, objects, shots from behind and real sounds. No other people recognisable, no names of people, no home address clues, no confidential papers. Never invent facts about the person. No alcohol. Show taste through detail, never by bragging or pretending to own things. Every shot must be possible alone with a phone. Hooks under 12 words, concrete and clear without sound. Natural English, specific, a little dry, no cliches, no promises of going viral.';
async function ideas(q) {
  if (S.ui.gen || !S.ai) return; S.ui.gen = 1; render();
  const ps = posts(), best = vids().filter(x => x.views > 200).sort(by(x => -(x.likes + x.saves * 2) / x.views)).slice(0, 5).map(x => x.t).join('; '), soon = evs().filter(e => e.st === 'going' && !over(e)).slice(0, 4).map(e => `${EVT[e.type]} on ${goDay(e)}`).join('; ');
  try {
    const r = await S.ai.json(`You give content ideas to one person for TikTok. About the account: ${socset().about || 'a faceless, aesthetic account'}.\nToday is ${today()}. Posts people liked most: ${best || 'not known yet'}. Coming up: ${soon || 'nothing special'}.\nDo not repeat: ${ps.filter(p => p.st !== 'no').map(p => p.t).slice(-60).join('; ') || 'none'}. They turned these down, so avoid anything similar: ${ps.filter(p => p.st === 'no').map(p => p.t).slice(-25).join('; ') || 'none'}.\nRequest: ${q || 'a balanced mix'}\n${IDEA_RULES}\nAnswer with only a JSON array of 5 clearly different objects: {"t":"short working title","fmt":"video|photo","hook":"first on-screen text","lines":["other on-screen text, in order"],"shots":["4 to 7 shots"],"sound":"what kind of sound","cap":"caption with words people search for","tags":"3 to 5 hashtags separated by spaces","len":"target length","why":"one honest sentence on why it could work"}`);
    const l = (Array.isArray(r) ? r : r?.ideas || []).filter(o => o && txt(o.t) && txt(o.hook)).slice(0, 6), arr = (a, n) => (Array.isArray(a) ? a : []).map(x => txt(x, 200)).filter(Boolean).slice(0, n);
    l.forEach((o, i) => put({ k: 'post', st: 'new', stage: 'idea', d: '', fd: '', tm: '', t: txt(o.t, 120), fmt: o.fmt === 'photo' ? 'photo' : 'video', hook: txt(o.hook, 160), lines: arr(o.lines, 12), shots: arr(o.shots, 10), sound: txt(o.sound, 200), cap: txt(o.cap, 900), tags: txt(o.tags, 200), len: txt(o.len, 60), why: txt(o.why, 300), at: Date.now() - i })); S.ui.sot = 'new'; toast(l.length ? `${plural(l.length, 'new idea')}.` : 'No usable ideas came back. Try again.');
  } catch (e) { toast(aiError(e).replace('The search', 'That').replace('to search for you', 'to write ideas')); }
  S.ui.gen = 0; render();
}

// ---------- TikTok numbers, read only ----------
async function pullTk(fields, n = 0) {
  let r = await S.mcp.callTool(CONN, 'get_data', { connector: 'tiktok_organic', fields, date_preset: 'last_29dT' }), p = r?.payload ?? r; if (typeof p === 'string') p = JSON.parse(p); if (p?.result && !p.data) p = typeof p.result === 'string' ? JSON.parse(p.result) : p.result;
  if (p?.error) throw new Error(String(p.error)); if (Array.isArray(p?.data)) return p.data; if (n > 14) throw new Error('pending'); await new Promise(ok => setTimeout(ok, 4000)); return pullTk(fields, n + 1);
}
async function syncTk(loud) {
  if (S.ui.sync || !S.mcp || !S.sure || S.demo) return; S.ui.sync = 1; render();
  try {
    const rows = await pullTk(['video_id', 'video_create_datetime', 'video_caption', 'video_views_count', 'video_likes', 'video_comments', 'video_shares', 'video_favorites', 'video_new_followers']), dd = await pullTk(['date', 'daily_total_followers_count']), v = {}, fol = {};
    for (const x of rows) { const d = String(x.video_create_datetime || '').slice(0, 10); if (/^\d{5,25}$/.test(x.video_id || '') && isDay(d)) v[x.video_id] = { d, t: tk().v?.[x.video_id]?.t || txt(String(x.video_caption || '').replace(/#[\p{L}\p{N}_]+/gu, ''), 90) || 'Post without a caption', views: num(x.video_views_count), likes: num(x.video_likes), com: num(x.video_comments), sh: num(x.video_shares), saves: num(x.video_favorites), nf: num(x.video_new_followers) }; }
    for (const x of dd) if (isDay(x.date) && num(x.daily_total_followers_count) > 0) fol[x.date] = num(x.daily_total_followers_count);
    up('tiktok', 'tiktok', { v, fol, synced: today() }); if (loud) toast('Your numbers are up to date.');
  } catch (e) { if (loud) toast(e?.code === 'server_not_connected' ? 'Windsor.ai is not connected. Connect it in your Claude settings.' : e?.message === 'pending' ? 'TikTok is still preparing the numbers. Try again in a few minutes.' : e?.code === 'not_granted' || /denied|consent/i.test(e?.code || '') ? 'Allow this page to use Windsor.ai to read your numbers.' : 'The numbers could not be read. Try again later.'); }
  S.ui.sync = 0; render();
}
let daily = false;
function autoTk() { if (daily || !S.mcp || !S.sure || S.demo || !tk().synced || tk().synced >= today()) return; daily = true; syncTk(false); }

const SOCIALACTS = {
  sotab: o => { S.ui.sot = o.v; render(); }, sosync: () => syncTk(true), postopen: o => openPost(o.id), postplan: o => planDlg(o.id), postedit: o => form('post', o.id),
  postsave: o => { patch(o.id, { st: 'saved' }); toast('Saved for later.'); },
  postno: o => { const p = { ...get(o.id) }; patch(o.id, { st: 'no' }); toast('You won’t get ideas like this again.', 'Undo', () => put(p)); },
  poststage: o => { const p = get(o.id), f = { stage: o.v }; if (o.v === 'posted') { f.st = 'plan'; if (!p.d || p.d > today()) f.d = today(); } patch(o.id, f); if ($('#dlg').open) openPost(o.id); toast(o.v === 'posted' ? 'Posted. Well done.' : `Stage: ${STAGE[o.v]}.`); },
  postcopy: async o => { const p = get(o.id); try { await navigator.clipboard.writeText([p.cap, p.tags].filter(Boolean).join('\n\n')); toast('Copied.'); } catch { toast('Copying is blocked here. Press and hold the caption instead.'); } },
  postcal: o => sendCal(postCal(get(o.id))),
  adno: o => patch('tiktok', { ads: { [o.id]: 0 } }),
  adyes: o => { const v = tk().v[o.id]; openDlg(`<form class="sheet" data-f="adviews" data-id="${esc(o.id)}"><header><h2 id="dlgt">Views from ads</h2>${icb('x', 'Close', 'close')}</header><p>${esc(v.t)}<br><small>${r0(v.views)} views in total</small></p><div class="fld"><label for="adv">How many came from ads?</label><input id="adv" name="t" inputmode="numeric" autocomplete="off"></div><p class="hint">In TikTok, open the post, then Promote, then your past promotions.</p><footer><button class="b main">Save</button></footer></form>`); },
};
const postCal = p => [...(p.d ? [{ id: p.id, t: 'Post: ' + p.t, d: p.d, s: p.tm || '', e: p.tm ? hm((mins(p.tm) + 15) % 1440) : '', x: [p.cap, p.tags].filter(Boolean).join('\n') }] : []), ...(p.fd && p.stage !== 'posted' ? [{ id: p.id + '-film', t: 'Film: ' + p.t, d: p.fd, s: '', x: (p.shots || []).join('\n') }] : [])];
const SOCIALSUBMIT = {
  ideas: (o, t, el) => ideas(txt(new FormData(el).get('q'), 300)),
  postplan: (o, t, el) => { const f = new FormData(el), d = f.get('d'), fd = f.get('fd') || ''; if (fd && fd > d) return toast('Film before the day you post.'); patch(o.id, { st: 'plan', d, fd, stage: get(o.id).stage || 'idea' }); closeDlg(); toast(`Planned for ${long(d)}.`, 'Open calendar', () => { location.hash = 'calendar'; }); },
  adviews: (o, t) => { const n = Math.round(num(t.replace(/[.,\s](?=\d{3}\b)/g, ''))), v = tk().v[o.id]; if (n < 0 || n > v.views) return toast('That is more than all the views together.'); patch('tiktok', { ads: { [o.id]: n } }); closeDlg(); },
};
