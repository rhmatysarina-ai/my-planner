// Starter lists (saved only when the person asks for them) and the look-around examples (never saved).
const steps = (l, n = 0) => l.map((t, i) => ({ t, done: i < n }));
const STARTER = () => [
  { k: 'habit', t: 'Drink 2 litres of water', n: 7, cv: 'glass' }, { k: 'habit', t: 'Move for 30 minutes', n: 4, cv: 'move' }, { k: 'habit', t: 'Read before bed', n: 5, cv: 'books' },
  { k: 'routine', t: 'Morning', w: 'morning', s: '07:00', steps: ['Make the bed', 'Big glass of water', 'Ten-minute stretch', 'Look at today’s plan'] },
  { k: 'routine', t: 'Evening', w: 'evening', s: '21:30', steps: ['Tidy for ten minutes', 'Plan tomorrow', 'Phone on the charger by ten'] },
  { k: 'routine', t: 'Sunday reset', w: 'week', s: '', steps: ['Change the bed sheets', 'Laundry', 'Clear out the fridge', 'Plan meals and groceries', 'Look at the week ahead'] },
  { k: 'chore', t: 'Vacuum', r: 'Living room', w: 0 }, { k: 'chore', t: 'Clean the bathroom', r: 'Bathroom', w: 2 }, { k: 'chore', t: 'Water the plants', r: 'Plants', w: 4 }, { k: 'chore', t: 'Take the bins out', r: 'Kitchen', w: 6 },
];
function examples() {
  const d = today(), m = monday(d), mk = d.slice(0, 7), L = [], a = o => { const x = { id: o.id || 'x' + L.length, at: 1000 + L.length, ...o }; L.push(x); return x; };
  const past = (n, f) => Object.fromEntries(Array.from({ length: n }, (_, i) => i).filter(f).map(i => [plus(d, -i), true]));
  a({ id: 'settings', k: 'settings', name: '', cur: '€' });
  for (const [t, dd, s, e, c, x] of [['Pilates', 1, '18:15', '19:15', 'rose'], ['Team meeting', 0, '10:00', '11:00', 'sand'], ['Lunch with a friend', 0, '12:30', '13:30', 'rose'], ['Wrap the presents', 0, '17:00', '18:00', 'lilac'], ['Dentist', 2, '09:00', '09:45', 'sand'], ['Deep work', 1, '09:30', '12:00', 'sand'], ['Farmers’ market', 3, '10:00', '11:30', 'blue'], ['Reply to messages', 0, '', '', 'blue'], ['Grocery shopping', 1, '', '', 'blue']]) a({ k: 'task', t, d: plus(d, dd), s, e, c, done: false });
  for (const [t, i] of [['Send the invoice', 1], ['Laundry', 2], ['Book the train', 3]]) a({ k: 'task', t, d: plus(d, -i), done: i !== 1, c: 'blue' });
  a({ k: 'task', t: 'Finish the photo album', top: true, done: false }); a({ k: 'task', t: 'Pick a gym for January', top: true, done: false }); a({ k: 'task', t: 'Renew passport', top: true, done: true }); a({ k: 'task', t: 'Call the bank', done: false });
  const H = [['Drink 2 litres of water', 7, 'glass', 'Clear skin and steady energy', i => i % 9 !== 4], ['10,000 steps', 7, 'mountain', 'Move every day, even on desk days', i => i % 3 !== 1], ['Pilates or gym', 3, 'move', 'Strong before summer', i => i % 7 < 5 && i % 2 === 1], ['Read before bed', 5, 'books', '', i => i % 5 !== 2], ['No-spend day', 3, 'table', '', i => i % 4 === 1]];
  H.forEach(([t, n, cv, x, f], j) => a({ id: 'h' + j, k: 'habit', t, n, cv, x, done: past(70, i => i > (j < 2 ? -1 : 0) && f(i)) }));
  STARTER().filter(x => x.k !== 'habit').forEach(x => { const r = a(x); if (r.k === 'routine') { r.log = { [period(r)]: r.w === 'evening' ? [] : r.steps.slice(0, 2) }; if (r.w !== 'week') for (let i = 1; i < 7; i++) r.log[plus(d, -i)] = r.steps.slice(0, 1 + (i * 3) % r.steps.length); } if (r.k === 'chore') r.done = { [m]: r.w < wd(d) }; });
  a({ k: 'project', t: 'Bathroom refresh', a: 'Home', x: 'Sage towels, a wooden stool, a plant by the bath. Nothing that needs a builder.', cv: 'plant', steps: steps(['Choose the paint', 'Order towels', 'Find a stool', 'Paint the wall', 'Hang the shelf'], 2) });
  a({ k: 'project', t: 'Online course', a: 'Learning', x: 'One lesson a week until spring.', cv: 'desk', steps: steps(['Pick the course', 'Block Tuesday evenings', 'Lesson one', 'Lesson two'], 1), by: plus(d, 90) });
  a({ k: 'project', t: 'Spring city weekend', a: 'Travel', x: 'Two days somewhere with good cafés and no laptop.', cv: 'city', steps: steps(['Choose the city', 'Compare trains', 'Book the room']) });
  const y = D(d).getMonth() === 11 ? D(d).getFullYear() + 1 : D(d).getFullYear();
  a({ k: 'goal', t: 'Run 10 kilometres', a: 'Health', by: `${y}-05`, cv: 'mountain', x: 'Slow is fine. Finishing is the point.', steps: steps(['Buy proper shoes', 'Run 3 km', 'Run 5 km', 'Run 8 km', 'Sign up for a race'], 2) });
  a({ k: 'goal', t: 'Emergency fund', a: 'Money', by: `${y}-09`, cv: 'tidy', now: 1450, tgt: 3000, x: 'Three quiet months in the bank.', steps: [] });
  a({ k: 'goal', t: 'Read 20 books', a: 'Learning', by: `${y}-12`, cv: 'books', now: 3, tgt: 20, steps: [] });
  a({ k: 'month', t: 'Declutter the wardrobe', m: `${y}-02`, c: 'sand' }); a({ k: 'month', t: 'Birthday dinner', m: `${y}-06`, c: 'rose' }); a({ k: 'month', t: 'Two weeks off', m: `${y}-08`, c: 'lilac' });
  a({ id: 'wheel', k: 'wheel', a: { Health: 7, Work: 6, Money: 5, Home: 8, Love: 7, Friends: 6, Learning: 4, Fun: 5 } });
  for (const [t, cv] of [['', 'sea'], ['A slow morning, every morning', ''], ['', 'plant'], ['', 'balloons'], ['Strong, rested, present', ''], ['', 'mountain']]) a({ k: 'board', t, cv });
  for (const [t, k, cv, x] of [['See the northern lights', 'Travel', 'lights'], ['Hot air balloon ride', 'Adventure', 'balloons'], ['Paris for my birthday', 'Travel', 'city'], ['Pottery class', 'Learn', 'plant'], ['Swim in the sea at sunrise', 'Experience', 'sea', 1]]) a({ k: 'bucket', t, a: k, cv, done: !!x });
  a({ k: 'note', ed: Date.now(), t: 'Gift ideas', x: 'Mum: a cosy blanket\nAna: ceramic mug\nDad: the good olive oil', g: 'personal' }); a({ k: 'note', ed: Date.now(), t: 'Films to watch', x: 'Past Lives\nPerfect Days\nThe Taste of Things', g: 'fun' });
  a({ k: 'thought', t: 'Fix the dripping tap' }); a({ k: 'thought', t: 'Try that lentil soup recipe' });
  const B = [['Groceries', 320], ['Eating out', 120], ['Shopping', 100], ['Self-care', 80]].map(([t, lim], i) => a({ id: 'b' + i, k: 'budget', t, lim }));
  const dom = D(d).getDate(), on = n => `${mk}-${p2(Math.min(dom, n))}`;
  a({ k: 'txn', t: 'Salary', amt: 2350, dir: 'in', d: on(1) });
  for (const [t, amt, c, n] of [['Weekly shop', 64.2, 0, 3], ['Weekly shop', 58.9, 0, 10], ['Weekly shop', 71.35, 0, 17], ['Pizza night', 34.5, 1, 12], ['Winter coat', 125.4, 2, 9], ['Haircut', 42, 3, 15]]) a({ k: 'txn', t, amt, dir: 'out', cat: 'b' + c, d: on(n) });
  for (let i = 1; i < 6; i++) { const x = new Date(D(d).getFullYear(), D(d).getMonth() - i, 5); a({ k: 'txn', t: 'All spending', amt: [0, 1120, 980, 1240, 1060, 890][i], dir: 'out', d: iso(x) }); }
  a({ k: 'bill', t: 'Rent', amt: 780, day: 1, paid: { [mk]: true } }); a({ k: 'bill', t: 'Internet', amt: 34.99, day: 28 }); a({ k: 'bill', t: 'Phone', amt: 18, day: 30 });
  a({ k: 'pot', t: 'New sofa', now: 420, tgt: 900 });
  a({ id: 'trip1', k: 'trip', t: 'Lisbon', x: 'Portugal', from: plus(d, 24), to: plus(d, 28), out: '10:20', home: '15:40', stay: 'Guesthouse in Alfama', bud: 900, cv: 'sea', steps: steps(['Book flights', 'Book the guesthouse', 'Download offline maps'], 2), pack: steps(['Passport', 'Walking shoes', 'Light jacket', 'Charger'], 1) });
  a({ k: 'txn', t: 'Flights', amt: 168, dir: 'out', trip: 'trip1', d: on(8) }); a({ k: 'trip', t: 'Iceland', x: 'Iceland', cv: 'lights' }); a({ k: 'trip', t: 'Dolomites', x: 'Italy', cv: 'mountain' });
  for (const [t, l, done] of [['Oat milk', 'Groceries'], ['Eggs', 'Groceries'], ['Spinach', 'Groceries'], ['Coffee beans', 'Groceries', 1], ['Light bulbs', 'Home']]) a({ k: 'shop', t, l, done: !!done });
  a({ k: 'job', t: 'Fix the wobbly shelf', done: false }); a({ k: 'job', t: 'Descale the kettle', done: false }); a({ k: 'job', t: 'Hang the mirror', done: true }); a({ k: 'contact', t: 'Plumber', r: 'Fixed the boiler last year', ph: '555 0142' });
  const e = (n, g, m2) => { const f = BASICS.find(b => b.t === n); return { m: m2, t: n, g, at: g, ...Object.fromEntries(NUT.map(k => [k, Math.round(f.per[k] * g) / 100])) }; };
  const menu = i => [e('Oats, dry', 60, 'b'), e('Milk, semi-skimmed', 200, 'b'), e('Blueberries', 80, 'b'), e('Chicken breast, cooked', 140, 'l'), e('Couscous, cooked', 180, 'l'), e('Avocado', 80, 'l'), ...(i ? [e('Salmon, cooked', 120 + i * 8, 'd'), e('Potatoes, boiled', 200 + i * 15, 'd'), e('Olive oil', 10, 'd'), e('Greek yoghurt', 150, 's'), e('Dark chocolate, 70%', 15 + i * 6, 's')] : [e('Cappuccino', 180, 's')])];
  for (let i = 0; i < 7; i++) a({ id: dayId(plus(d, -i)), k: 'day', d: plus(d, -i), water: i ? 1250 + i % 3 * 500 : 1000, items: Object.fromEntries(menu(i).map((x, j) => ['i' + j, x])) });
  return L;
}
