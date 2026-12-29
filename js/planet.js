// The world itself: 2,562 points on a ball. Each has a height and at most one
// thing on it. live() applies a few simple rules; everything else follows.

const N = 2562, UP = new THREE.Vector3(0, 1, 0);
const NAMES = ['Plonk', 'Bobbin', 'Little Wump', 'Noodle', 'Upper Plum', 'Tock', 'Wibble', 'Crumb', 'Pocketville', 'Oddly', 'Great Mumble', 'Fig', 'Dunkling', 'Sock Harbour', 'Nether Bun'];
const Pl = {
  towns: [], // {name, max, homes}
  p: [], near: [], face: null, h: new Float32Array(N), shown: new Float32Array(N), wet: new Uint8Array(N), lush: new Float32Array(N), obj: Array(N).fill(null), quat: [],
  walkers: [], year: 0, clock: 0, moved: true, diary: [], done: new Set(), pad: null, launch: null, moonBase: false, name: '', count: {}, lost: 0,
};

{ // build the ball and find each point's neighbours
  const g = new THREE.IcosahedronGeometry(1, 15), a = g.attributes.position.array, seen = new Map(), idx = [];
  for (let i = 0; i < a.length; i += 3) {
    const key = [a[i], a[i + 1], a[i + 2]].map(v => Math.round(v * 2000)).join();
    if (!seen.has(key)) { seen.set(key, Pl.p.length); Pl.p.push(new THREE.Vector3(a[i], a[i + 1], a[i + 2]).normalize()); Pl.near.push(new Set()); }
    idx.push(seen.get(key));
  }
  for (let i = 0; i < idx.length; i += 3) for (let j = 0; j < 3; j++) { Pl.near[idx[i + j]].add(idx[i + (j + 1) % 3]).add(idx[i + (j + 2) % 3]); }
  Pl.near = Pl.near.map(s => [...s]); Pl.face = Uint16Array.from(idx); Pl.quat = Pl.p.map(v => new THREE.Quaternion().setFromUnitVectors(UP, v));
}

const RISE = .13, radiusAt = h => 1 + h * RISE; // height 0 is sea level
const land = i => Pl.h[i] > .03;
const PEOPLE = ['fire', 'hut', 'house', 'house2', 'tower', 'mill', 'light', 'pad'], HOMES = ['hut', 'house', 'house2', 'tower'], GREEN = ['tree', 'pine', 'palm', 'cactus'];

function place(i, type, age = 0, town = Pl.obj[i]?.town ?? 0) {
  const o = Pl.obj[i]; if (o && o.type === type) return;
  Pl.obj[i] = { type, age, turn: rnd(TAU), size: rnd(1.2, .82), town };
  if (age < .5) self.onBirth?.(type, i);
}
const tally = () => { const c = {}; for (const t of Pl.towns) t.homes = 0; for (const o of Pl.obj) if (o) { c[o.type] = (c[o.type] || 0) + 1; if (HOMES.includes(o.type) && Pl.towns[o.town]) Pl.towns[o.town].homes++; } for (const w of Pl.walkers) c[w.type] = (c[w.type] || 0) + 1; c.green = GREEN.reduce((s, k) => s + (c[k] || 0), 0); c.homes = HOMES.reduce((s, k) => s + (c[k] || 0), 0); return Pl.count = c; };

function soak() { // how many steps is each point from the sea?
  Pl.wet.fill(99); let edge = []; for (let i = 0; i < N; i++) if (!land(i)) { Pl.wet[i] = 0; edge.push(i); }
  for (let d = 1; edge.length && d < 40; d++) { const next = []; for (const i of edge) for (const j of Pl.near[i]) if (Pl.wet[j] === 99) { Pl.wet[j] = d; next.push(j); } edge = next; }
}

function newPlanet(settled = true) {
  const s = Array.from({ length: 9 }, () => [rnd(2.6, 1.1), new THREE.Vector3().randomDirection(), rnd(TAU)]);
  Pl.obj.fill(null); Object.assign(Pl, { next: 0, walkers: [], year: 0, clock: 0, diary: [], done: new Set(), pad: null, launch: null, moonBase: false, lost: 0, moved: true, towns: [], name: pick(NAMES) });
  const raw = Pl.p.map(v => s.reduce((t, [f, d, o]) => t + Math.sin(v.dot(d) * f * 2.6 + o) / f, 0)), sorted = [...raw].sort((a, b) => a - b), sea = sorted[N * .6 | 0], top = sorted[N - 1];
  raw.forEach((r, i) => { const u = (r - sea) / (top - sea); Pl.h[i] = u > 0 ? .06 + u ** 1.5 * .95 + rnd(.05) : Math.max(-.6, u * .9); });
  soak(); for (let k = 0; k < 4; k++) { // a few mountain ranges
    const inland = Pl.p.map((_, i) => i).filter(i => Pl.wet[i] > 3 && Pl.wet[i] < 12); if (!inland.length) break; let at = Pl.p[pick(inland)].clone(); const way = new THREE.Vector3().randomDirection();
    for (let m = 0; m < 3 + rnd(3); m++) { const tall = rnd(1, .6), wide = rnd(.17, .11); Pl.p.forEach((v, i) => { const a = Math.acos(clamp(v.dot(at), -1, 1)) / wide; if (a < 1 && land(i) && Pl.wet[i] > 1) Pl.h[i] = Math.max(Pl.h[i], Math.min(1.05, tall * (1 - a) ** .9 + rnd(.09))); }); at.addScaledVector(way, .13).normalize(); }
  }
  Pl.shown.fill(-.5); Pl.lush.fill(.2); soak();
  if (settled) { for (let i = 0; i < N; i++) if (land(i) && Pl.wet[i] < 6) Pl.lush[i] = .8; const spots = Pl.p.map((_, i) => i).filter(i => land(i) && Pl.h[i] < .5 && Pl.wet[i] > 1 && Pl.wet[i] < 5); for (let k = 0; k < 17 && spots.length; k++) { const c = pick(spots); seed(c); Pl.near[c].forEach(j => { if (Math.random() < .7) seed(j); Pl.near[j].forEach(n => Math.random() < .16 && seed(n)); }); } for (let k = 0; k < 6 && spots.length; k++) walk('sheep', pick(spots)); }
  write('A small rock. It has potential.');
}

function seed(i) {
  const h = Pl.h[i]; if (!land(i) || h > .82) return false;
  if (Pl.obj[i] && Pl.obj[i].type !== 'flower') return false;
  place(i, Pl.wet[i] > 8 ? 'cactus' : h > .42 ? 'pine' : h < .12 ? 'palm' : Math.random() < .16 ? 'flower' : 'tree'); return true;
}
function walk(type, at) { Pl.walkers.push({ type, a: at, b: at, t: 1, wait: rnd(2), turn: 0, hop: rnd(9) }); }

const once = (key, text) => { if (Pl.done.has(key)) return; Pl.done.add(key); write(text); self.onFirst?.(key); };
function write(text) { Pl.diary.push({ year: Math.floor(Pl.year), text }); if (Pl.diary.length > 60) Pl.diary.splice(1, 1); self.onDiary?.(); }

function live(dt) { // one breath of life
  Pl.clock += dt; Pl.year += dt * .8;
  if (Pl.clock > .4) { Pl.clock = 0; soak(); tally(); firsts(); }
  const c = Pl.count, tries = Math.round(560 * dt / .1);
  for (let k = 0; k < tries; k++) {
    const i = Math.random() * N | 0, h = Pl.h[i], o = Pl.obj[i], wet = Pl.wet[i];
    if (!land(i)) { if (o) { if (PEOPLE.includes(o.type)) Pl.lost++; Pl.obj[i] = null; if (o.type === 'pad') Pl.pad = null; } continue; }
    const good = h > .05 && h < .62 && wet < 8; Pl.lush[i] = clamp(Pl.lush[i] + (good ? .06 : -.05));
    const next = pick(Pl.near[i]), no = Pl.obj[next];
    if (o && GREEN.includes(o.type)) {
      if (o.type === 'cactus' ? wet < 6 : wet > 11) { if (Math.random() < .1) Pl.obj[i] = null; continue; }
      const crowd = Pl.near[i].filter(j => Pl.obj[j]).length; if (crowd < 5 && !no && land(next) && Math.random() < .022 && c.green < 780) seed(next);
      if (Math.random() < .0016) Pl.obj[i] = null; // old trees fall
    } else if (!o && good && Pl.lush[i] > .7 && Math.random() < .0006 && (c.green || 0) < 780) seed(i);
    if (o && HOMES.includes(o.type) && o.age > 2) {
      const mates = Pl.near[i].filter(j => HOMES.includes(Pl.obj[j]?.type)).length, town = Pl.towns[o.town] || (Pl.towns[o.town] = { name: Pl.name, max: 34, homes: 1 });
      if (town.homes < town.max && mates < 4 && land(next) && Pl.h[next] < .6 && Pl.wet[next] < 11 && (!no || GREEN.includes(no.type) || no.type === 'flower') && Math.random() < .1) { place(next, 'hut', 0, o.town); c.homes++; town.homes++; }
      if (town.homes > (town.best || 0)) { town.best = town.homes; town.since = Pl.year; }
      if (Pl.towns.length < 5 && c.homes < 130) { if (town.homes >= town.max * .8) { if (Math.random() < .0035) settle(town); } else if (Pl.year - town.since > 26) { town.since = Pl.year; settle(town, true); } }
      if (o.type === 'hut' && o.age > 5 && mates > 0 && Math.random() < .12) place(i, pick(['house', 'house', 'house2']), .55);
      else if (/house/.test(o.type) && mates > 3 && town.homes > 20 && (c.tower || 0) < 16 && Math.random() < .035) place(i, 'tower', .3);
      if (town.homes > 9 && !town.light && wet < 3 && Math.random() < .08) { place(i, 'light'); town.light = true; }
      if (c.homes > 13 && (c.mill || 0) < 1 + c.homes / 50 && !no && land(next) && Math.random() < .06) { place(next, 'mill'); c.mill = (c.mill || 0) + 1; }
      if (c.homes > 32 && Pl.pad === null && !Pl.launch && !Pl.moonBase && !no && land(next) && Math.random() < .06) { place(next, 'pad'); Pl.pad = { i: next, built: 0 }; }
    }
    if (o?.type === 'fire' && o.age > 3 && Math.random() < .2) { const spot = Pl.near[i].find(j => land(j) && !HOMES.includes(Pl.obj[j]?.type)); if (spot !== undefined) { place(spot, 'hut', 0, o.town); c.homes = (c.homes || 0) + 1; o.kids = (o.kids || 0) + 1; } if (o.kids > 4 || o.age > 60) Pl.obj[i] = null; }
  }
  for (const o of Pl.obj) if (o) o.age += dt;
  // creatures arrive when there is room for them
  const spot = f => { for (let k = 0; k < 24; k++) { const i = Math.random() * N | 0; if (f(i)) return i; } }, arrive = (type, max, per, f) => { if ((c[type] || 0) < max && Math.random() < per * dt) { const i = spot(f); if (i !== undefined) { walk(type, i); c[type] = (c[type] || 0) + 1; } } };
  arrive('sheep', Math.min(26, c.green / 14), .35, i => land(i) && Pl.lush[i] > .7 && !Pl.obj[i]); arrive('whale', 3, .12, i => Pl.h[i] < -.3);
  arrive('person', Math.min(46, c.homes * .7), 1.4, i => HOMES.includes(Pl.obj[i]?.type)); if (c.homes > 6) arrive('boat', Math.min(12, c.homes / 6), .4, i => !land(i) && Pl.near[i].some(j => HOMES.includes(Pl.obj[j]?.type)));
  for (const w of Pl.walkers) {
    const sea = w.type === 'boat' || w.type === 'whale', ok = j => sea ? Pl.h[j] < (w.type === 'whale' ? -.12 : .0) : land(j) && Pl.h[j] < .75;
    if (!ok(w.b) && w.t >= 1) { w.gone = !Pl.near[w.b].some(ok); }
    if (w.t < 1) w.t = Math.min(1, w.t + dt * { sheep: .7, person: 1.1, boat: .55, whale: .5 }[w.type]);
    else if ((w.wait -= dt) < 0) { const from = w.a, ways = Pl.near[w.b].filter(j => ok(j) && (sea || !Pl.obj[j] || w.type === 'person')); if (ways.length) { const fwd = Pl.p[w.b].clone().sub(Pl.p[from]); ways.sort((x, y) => Pl.p[y].clone().sub(Pl.p[w.b]).dot(fwd) - Pl.p[x].clone().sub(Pl.p[w.b]).dot(fwd)); const go = sea || Math.random() < .5 ? ways[Math.random() * Math.min(2, ways.length) | 0] : pick(ways); w.a = w.b; w.b = go; w.t = 0; } w.wait = sea ? 0 : rnd(w.type === 'sheep' ? 3 : .6); }
  }
  Pl.walkers = Pl.walkers.filter(w => !w.gone && !((w.type === 'person') && Pl.count.homes === 0));
  if (Pl.pad) { if (!Pl.obj[Pl.pad.i]) Pl.pad = null; else if ((Pl.pad.built += dt * .09) >= 1.25) { Pl.launch = { i: Pl.pad.i, t: 0 }; Pl.pad = null; once('launch', 'Up it goes. Everyone is waving. The sheep are unmoved.'); self.onLaunch?.(); } }
  if (Pl.launch && (Pl.launch.t += dt * .13) >= 1) { Pl.launch = null; Pl.moonBase = true; once('moon', `There are people on the moon. They can see ${Pl.name} from there.`); }
}

function found(i) { // a fire is where a town begins
  const used = Pl.towns.map(t => t.name), name = Pl.towns.length ? pick(NAMES.filter(n => !used.includes(n))) || 'Elsewhere' : Pl.name;
  Pl.towns.push({ name, max: Pl.towns.length ? 14 + rnd(16) | 0 : 34, homes: 0 }); place(i, 'fire', 0, Pl.towns.length - 1); return name;
}
function settle(from, raft) { // a full town sends someone off to start another
  const homes = Pl.p.filter((_, i) => PEOPLE.includes(Pl.obj[i]?.type)); let best, far = .5;
  for (let k = 0; k < 40; k++) { const i = Math.random() * N | 0; if (!land(i) || Pl.h[i] > .4 || Pl.wet[i] > 7 || PEOPLE.includes(Pl.obj[i]?.type)) continue; const d = Math.min(...homes.map(v => v.angleTo(Pl.p[i]))); if (d > far) far = d, best = i; }
  if (best === undefined) return; const name = found(best);
  write(raft ? `${from.name} has run out of room. Some of them built a raft and started ${name}.` : pick([`Some people have left ${from.name} to start ${name}. They say it is quieter.`, `A family from ${from.name} got lost and has decided to call it ${name}.`, `${name} has been founded, chiefly out of spite for ${from.name}.`]));
}

const MUSINGS = [ // things to report on a quiet year
  [c => c.sheep > 6, 'The sheep held a meeting. No minutes were kept.'], [c => c.sheep > 15, 'One sheep has walked the whole way round. It told nobody.'], [c => c.green > 250, 'A tree fell in the forest. Everybody heard it.'], [c => c.whale, 'The whale has a new song. It is mostly the old song.'],
  [c => c.homes > 12, 'Someone has invented cheese. Morale is high.'], [c => c.homes > 20, 'First traffic jam. It was two sheep and a man called Dennis.'], [c => c.homes > 20, 'They have started a newspaper. Today it says: sunny.'], [c => c.homes > 30, 'A vote was held on whether the planet is round. It passed by one.'], [c => c.homes > 30, 'They built a statue of you. It has your nose wrong.'],
  [c => c.boat > 1, 'A boat went all the way round and came home for dinner.'], [c => c.boat > 2, 'Two boats waved at each other. This took all day.'], [c => c.mill, 'The baker has retired. There was a cake, naturally.'], [c => c.light, 'The lighthouse keeper would like it known that they are fine.'],
  [() => Pl.moonBase, 'A postcard came from the moon. It says: grey.'], [() => Pl.moonBase, 'The moon has asked for its own flag. The flag is also grey.'], [() => Pl.towns.length > 2, 'The towns had a football match. Both sides say they won.'], [c => !c.homes, 'Quiet year. A cloud looked a bit like a horse.'], [c => !c.homes, 'Still no people. The sheep seem happy with that.'], [c => !c.homes && c.green > 80, 'Lovely blossom this year. Nobody here to say so.'],
];
function firsts() {
  const c = Pl.count;
  if (c.green > 230) once('forest', 'The trees have started without you.');
  if (c.sheep > 11) once('sheep', 'More sheep. They will not say where they come from.');
  if (c.whale) once('whale', 'Something large is humming in the sea.');
  if (c.fire) once('fire', 'Someone lit a fire and told a story about you.');
  if (c.homes > 5) once('village', `A village. They call it ${Pl.name} and are already arguing about parking.`);
  if (c.boat) once('boat', 'They have invented boats, mostly to get away from each other.');
  if (c.light) once('light', 'A lighthouse. The boats have been a bit of a problem.');
  if (c.mill) once('mill', 'A windmill. Bread is going very well.');
  if (c.tower > 2) once('city', `${Pl.name} is officially a city. It has a bypass.`);
  if (Pl.pad) once('pad', 'They are building something tall and pointy.');
  if (Pl.year > (Pl.next ||= Pl.year + 14 + rnd(10))) { Pl.next = Pl.year + 16 + rnd(16); const [, text] = pick(MUSINGS.filter(([ok, t]) => ok(c) && !Pl.diary.some(d => d.text === t))) || []; if (text) write(text); }
  if (Pl.lost > 3) { Pl.lost = 0; write(pick(['Some houses are now submarines.', 'The sea has moved in. It did not ask.', `${Pl.name} has flippers on back order.`])); }
}

function sculpt(at, dir, size, dt) { // dir +1 raises land, -1 lets the sea in
  for (let i = 0; i < N; i++) { const d = Pl.p[i].dot(at); if (d < Math.cos(size)) continue; const f = 1 - Math.acos(Math.min(1, d)) / size; Pl.h[i] = clamp(Pl.h[i] + dir * f * dt * 1.05, -.6, 1.05); }
  Pl.moved = true;
}
function scatter(at, size) { let n = 0; for (let i = 0; i < N; i++) if (Pl.p[i].dot(at) > Math.cos(size) && Math.random() < .2 && seed(i)) { Pl.lush[i] = 1; n++; } return n; }
function camp(at) { const i = nearest(at), j = [i, ...Pl.near[i]].find(j => land(j) && Pl.h[j] < .7 && !PEOPLE.includes(Pl.obj[j]?.type)); if (j === undefined) return false; found(j); tally(); return true; }
function crash(at) {
  let homes = 0, woods = 0;
  for (let i = 0; i < N; i++) { const a = Math.acos(clamp(Pl.p[i].dot(at), -1, 1)); if (a > .34) continue; const o = Pl.obj[i]; if (o && a < .29) { if (PEOPLE.includes(o.type)) homes++; else woods++; Pl.obj[i] = null; if (o.type === 'pad') Pl.pad = null; } Pl.h[i] = clamp(Pl.h[i] + (a < .2 ? -.62 * (1 - (a / .2) ** 2) : .15 * (1 - Math.abs(a - .25) / .09)), -.6, 1.05); if (a < .3) Pl.lush[i] = 0; }
  Pl.walkers = Pl.walkers.filter(w => Pl.p[w.b].dot(at) < Math.cos(.24)); Pl.moved = true;
  write(homes > 3 ? pick([`A meteor. ${Pl.name} would like a word with you.`, 'A meteor. Several people have written letters.']) : woods > 3 ? pick(['A meteor. The sheep took it personally.', 'A meteor. The trees will remember this.']) : pick(['A meteor. Very exciting. Nobody hurt.', 'A meteor. The fish are talking about it.']));
}
function nearest(v) { let b = 0, m = -2; for (let i = 0; i < N; i++) { const d = Pl.p[i].dot(v); if (d > m) m = d, b = i; } return b; }
