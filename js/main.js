{
  const $ = id => document.getElementById(id), KEY = 'pocket-planet', V = (x, y, z) => new THREE.Vector3(x, y, z), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cv = $('sky'), gl = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 40), ball = new THREE.Group();
  scene.add(ball);
  const SUN = V(-3, 2.4, 3.4), sun = new THREE.DirectionalLight('#fff4dc', 3.3); sun.position.copy(SUN); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); Object.assign(sun.shadow.camera, { left: -1.5, right: 1.5, top: 1.5, bottom: -1.5, near: 1, far: 9 }); sun.shadow.normalBias = .012; sun.shadow.bias = -.0006;
  scene.add(sun, new THREE.HemisphereLight('#dbe9ff', '#7a6ac0', 1.05)); SUN.normalize(); const noon = calm ? () => {} : t => { const a = -.72 + Math.sin(t * .045) * 1.05; SUN.set(Math.sin(a) * .87, .48, Math.cos(a) * .87).normalize(); sun.position.copy(SUN).multiplyScalar(5); };
  const paint = o => new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, ...o });

  // ---- Ground and sea ----
  const F = Pl.face.length, gp = new Float32Array(F * 3), gc = new Float32Array(F * 3), ground = new THREE.BufferGeometry();
  ground.setAttribute('position', new THREE.BufferAttribute(gp, 3)); ground.setAttribute('color', new THREE.BufferAttribute(gc, 3)); ground.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(F * 3), 3));
  const rock = new THREE.Mesh(ground, paint()); rock.receiveShadow = rock.castShadow = true; rock.frustumCulled = false; ball.add(rock);
  const sp = new Float32Array(N * 3), seaG = new THREE.BufferGeometry(); seaG.setAttribute('position', new THREE.BufferAttribute(sp, 3)); seaG.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(Pl.p.flatMap(v => [v.x, v.y, v.z])), 3)); seaG.setIndex(new THREE.BufferAttribute(Pl.face, 1));
  const sea = new THREE.Mesh(seaG, new THREE.MeshPhongMaterial({ color: '#1f9fe0', transparent: true, opacity: .84, flatShading: true, shininess: 70, specular: '#557799' })); sea.receiveShadow = true; sea.frustumCulled = false; ball.add(sea);
  const K = Object.fromEntries(Object.entries({ deep: '#1c5f96', shoal: '#e9d59a', sand: '#ffe3a1', dry: '#e9c468', grass: '#8fd154', lush: '#4fb04c', rock: '#a594a0', snow: '#ffffff', scorch: '#8f6f5a' }).map(([k, v]) => [k, new THREE.Color(v)])), tint = new THREE.Color();
  function reshape(all) {
    for (let i = 0; i < F; i += 3) {
      let h = 0, l = 0, s = 0; for (let j = 0; j < 3; j++) { const v = Pl.face[i + j], p = Pl.p[v], r = radiusAt(Pl.shown[v]), o = (i + j) * 3; gp[o] = p.x * r; gp[o + 1] = p.y * r; gp[o + 2] = p.z * r; h += Pl.shown[v] / 3; l += Pl.lush[v] / 3; s += Pl.h[v] / 3; }
      const g = ((i * 7919) % 97) / 97 * .05; // a little patchwork
      if (h < -.12) tint.copy(K.shoal).lerp(K.deep, clamp((-h - .12) * 2.6)); else if (h < .075 + g) tint.copy(K.sand); else if (h < .55 + g * 2) tint.copy(K.dry).lerp(l > .75 ? K.lush : K.grass, clamp(l * 1.5 - .1)).lerp(K.rock, clamp((h - .42) * 3)); else tint.copy(K.rock).lerp(K.snow, h > .74 + g * 2 ? 1 : 0);
      for (let j = 0; j < 3; j++) { const o = (i + j) * 3; gc[o] = tint.r * (1 - g); gc[o + 1] = tint.g * (1 - g); gc[o + 2] = tint.b * (1 - g); }
    }
    ground.attributes.position.needsUpdate = ground.attributes.color.needsUpdate = true;
  }

  // ---- Everything that stands on it ----
  const kinds = {}, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), spin = new THREE.Quaternion(), pos = V(), size = V(), up = V(), fwd = V(), side = V();
  for (const [k, [max]] of Object.entries(STOCK)) { const m = kinds[k] = new THREE.InstancedMesh(MODELS[k](), k === 'glow' ? new THREE.MeshBasicMaterial({ color: '#ffe07a' }) : paint(), max); m.castShadow = k !== 'glow'; m.receiveShadow = !['glow', 'person'].includes(k); m.frustumCulled = false; m.count = 0; ball.add(m); }
  ['#e4503f', '#3c77c9', '#ffcf3f', '#8a5cc7', '#2fa37a', '#ff8fb8'].forEach((c, i, a) => { for (let j = i; j < STOCK.person[0]; j += a.length) kinds.person.setColorAt(j, tint.set(c)); });
  const pop = a => a > 1.3 ? 1 : 1 - Math.exp(-a * 5) * Math.cos(a * 9);
  const put = (k, i) => { const m = kinds[k]; if (m.count < STOCK[k][0]) m.setMatrixAt(m.count++, m4); };
  const sunHere = V(), turned = new THREE.Quaternion();
  function stock(t) {
    for (const k in kinds) kinds[k].count = 0;
    sunHere.copy(SUN).applyQuaternion(turned.copy(ball.quaternion).invert());
    for (let i = 0; i < N; i++) {
      const o = Pl.obj[i]; if (!o) continue; const s = STOCK[o.type][1] * o.size * Math.max(.01, pop(o.age));
      pos.copy(Pl.p[i]).multiplyScalar(radiusAt(Math.max(Pl.shown[i], -.02)) - .004); q.copy(Pl.quat[i]).multiply(spin.setFromAxisAngle(UP, o.turn)); size.setScalar(s); if (o.type === 'fire') size.y *= 1 + .18 * Math.sin(t * 13 + i); m4.compose(pos, q, size); put(o.type);
      if ((HOMES.includes(o.type) || o.type === 'light' || o.type === 'fire') && Pl.p[i].dot(sunHere) < .06 && o.type !== 'hut') { if (o.type === 'tower') { pos.addScaledVector(Pl.p[i], s * .75); m4.compose(pos, q, size); } if (o.type === 'light') { pos.addScaledVector(Pl.p[i], s * 1.02); m4.compose(pos, q, size); } put('glow'); if (o.type === 'tower') { pos.addScaledVector(Pl.p[i], -s * .45); m4.compose(pos, q, size); put('glow'); } }
    }
    if (Pl.pad && Pl.obj[Pl.pad.i]) { const i = Pl.pad.i, s = STOCK.rocket ? 1 : .1; pos.copy(Pl.p[i]).multiplyScalar(radiusAt(Pl.shown[i]) + .012); rocket.visible = true; ball.add(rocket); rocket.position.copy(pos); rocket.quaternion.copy(Pl.quat[i]); rocket.scale.setScalar(.105 * clamp(Pl.pad.built, .05, 1)); flame.visible = false; } else if (!Pl.launch) rocket.visible = false;
    for (const w of Pl.walkers) {
      const u = w.t * w.t * (3 - 2 * w.t), wet = w.type === 'boat' || w.type === 'whale'; pos.copy(Pl.p[w.a]).lerp(Pl.p[w.b], wet ? w.t : u).normalize(); up.copy(pos); fwd.copy(Pl.p[w.b]).sub(Pl.p[w.a]); if (fwd.lengthSq() < 1e-6) fwd.set(up.y, up.z, up.x); fwd.addScaledVector(up, -fwd.dot(up)).normalize(); w.f = w.f ? w.f.lerp(fwd, .08).addScaledVector(up, -w.f.dot(up)).normalize() : fwd.clone();
      let r = wet ? 1.004 : radiusAt(lerp(Pl.shown[w.a], Pl.shown[w.b], u)), pitch = 0; const b = t * 1.1 + w.hop;
      if (w.type === 'whale') { r = .972 + .055 * Math.sin(b); pitch = Math.cos(b) * .7; } else if (w.type === 'boat') pitch = Math.sin(t * 2 + w.hop) * .1; else if (w.t < 1) r += Math.abs(Math.sin(w.t * Math.PI * (w.type === 'sheep' ? 2 : 3))) * .009;
      side.crossVectors(up, w.f); m4.makeBasis(side, up, w.f); q.setFromRotationMatrix(m4).multiply(spin.setFromAxisAngle(V(1, 0, 0), -pitch)); w.age = (w.age ?? 0) + .016; m4.compose(pos.multiplyScalar(r), q, size.setScalar(STOCK[w.type][1] * pop(w.age))); put(w.type);
    }
    for (const k in kinds) kinds[k].instanceMatrix.needsUpdate = true;
  }

  // ---- Clouds, moon, rocket, meteor, puffs ----
  const clouds = new THREE.InstancedMesh(MODELS.cloud(), paint({ emissive: '#8fa0c0', emissiveIntensity: .25 }), 8); clouds.castShadow = true; clouds.frustumCulled = false; ball.add(clouds);
  const drift = Array.from({ length: 8 }, (_, i) => ({ axis: V(rnd(.5, -.5), 1, rnd(.5, -.5)).normalize(), at: V(1, 0, 0).applyAxisAngle(V(0, 0, 1), rnd(1, -1)).applyAxisAngle(UP, i * .785 + rnd(.4)), s: rnd(.115, .07), v: rnd(.05, .025) }));
  const moon = new THREE.Group(), moonRock = new THREE.Mesh(new THREE.IcosahedronGeometry(.17, 2), new THREE.MeshLambertMaterial({ color: '#f1ead9', flatShading: true })); moon.add(moonRock); for (const [a, b, s] of [[.4, .5, .05], [-.6, .2, .07], [.1, -.7, .045], [2.6, .3, .06], [3.4, -.4, .05]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(s, s * .8, .012, 9), new THREE.MeshLambertMaterial({ color: '#d2c8b4' })), n = V(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)); c.position.copy(n).multiplyScalar(.164); c.quaternion.setFromUnitVectors(UP, n); moon.add(c); } scene.add(moon);
  const base = new THREE.Group(); base.visible = false; for (const [k, a, b] of [['house', .1, 1.2], ['tower', .5, 1.35], ['house2', -.4, 1.1], ['hut', .9, 1], ['person', -.1, .9]]) { const n = V(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)), m = new THREE.Mesh(MODELS[k](), paint()); m.position.copy(n).multiplyScalar(.166); m.quaternion.setFromUnitVectors(UP, n); m.scale.setScalar(.065); base.add(m); } moon.add(base);
  const rocket = new THREE.Group(), flame = new THREE.Mesh(new THREE.ConeGeometry(.22, 1, 7), new THREE.MeshBasicMaterial({ color: '#ff9a2b' })); flame.rotation.x = Math.PI; flame.position.y = -.3; rocket.add(new THREE.Mesh(MODELS.rocket(), paint()), flame); rocket.visible = false; ball.add(rocket);
  const meteor = new THREE.Mesh(new THREE.IcosahedronGeometry(.085, 1), new THREE.MeshLambertMaterial({ color: '#7a4a3a', emissive: '#ff5a1f', emissiveIntensity: .8, flatShading: true })); meteor.visible = false; ball.add(meteor); let strike = null, shake = 0;
  const puffs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.5, 0), new THREE.MeshLambertMaterial({ color: '#fff', flatShading: true }), 160); puffs.frustumCulled = false; scene.add(puffs); let smoke = [];
  const puff = (at, v, s, c, life = 1.2) => { if (smoke.length < 160) smoke.push({ at: at.clone(), v, s, c: new THREE.Color(c), age: 0, life }); };
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, .035, 5, 40), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .9 })); ring.visible = false; ball.add(ring);

  function sky(dt, t) {
    drift.forEach((c, i) => { c.at.applyAxisAngle(c.axis, c.v * dt); q.setFromUnitVectors(UP, c.at); m4.compose(pos.copy(c.at).multiplyScalar(1.27), q, size.setScalar(c.s)); clouds.setMatrixAt(i, m4); }); clouds.instanceMatrix.needsUpdate = true;
    const a = t * .11 + 5.4, wide = cam.aspect > 1 ? 1.9 : 1.42; moon.position.set(Math.cos(a) * wide, .55 + Math.sin(a * 1) * .22, Math.sin(a) * wide); moon.rotation.y = t * .1; base.visible = Pl.moonBase;
    if (Pl.launch) { const { i, t: u } = Pl.launch; scene.attach(rocket); rocket.visible = flame.visible = true; const from = pos.copy(Pl.p[i]).multiplyScalar(radiusAt(Pl.shown[i]) + .012).applyQuaternion(ball.quaternion).clone(), out = from.clone().normalize(), e = u * u * (3 - 2 * u), mid = from.clone().add(out.clone().multiplyScalar(1.1)), to = moon.position.clone(), p1 = from.lerp(mid, e), p2 = mid.lerp(to, e), at = p1.lerp(p2, e), way = at.clone().sub(rocket.position); if (way.lengthSq() > 1e-9 && u > .03) rocket.quaternion.slerp(q.setFromUnitVectors(UP, way.normalize()), .12); rocket.position.copy(at); rocket.scale.setScalar(.105 * (1 - .45 * e)); flame.scale.y = .8 + Math.random() * .7; if (Math.random() < dt * 40) puff(at, V(rnd(.05, -.05), rnd(.05, -.05), rnd(.05, -.05)), rnd(.05, .025), pick(['#fff', '#ffe3c0', '#ffd0a0'])); }
    if (strike) { strike.t += dt / .75; const w = strike.at.clone(); meteor.visible = true; meteor.position.copy(w).multiplyScalar(1.02 + (1 - strike.t) * 2.2).addScaledVector(strike.off, 1 - strike.t); meteor.rotation.x += dt * 9; puff(ball.localToWorld(meteor.position.clone()), V(rnd(.1, -.1), rnd(.1, -.1), rnd(.1, -.1)), rnd(.07, .03), pick(['#ff9a2b', '#ffd23f', '#fff']), .6); if (strike.t >= 1) { meteor.visible = false; crash(strike.at); Snd.boom(); shake = 1; const o = ball.localToWorld(strike.at.clone()), n = o.clone().normalize(); for (let k = 0; k < 60; k++) puff(o, n.clone().multiplyScalar(rnd(1.1, .2)).add(V(rnd(.7, -.7), rnd(.7, -.7), rnd(.7, -.7))), rnd(.1, .03), pick(['#ff9a2b', '#7a4a3a', '#e9c468', '#fff']), rnd(1.5, .7)); strike = null; } }
    puffs.count = 0; for (const s of smoke) { s.age += dt; s.v.multiplyScalar(1 - dt * 1.8); s.at.addScaledVector(s.v, dt); const u = s.age / s.life; if (u < 1) { m4.compose(s.at, q.identity(), size.setScalar(s.s * (1 - u * u))); puffs.setMatrixAt(puffs.count, m4); puffs.setColorAt(puffs.count++, s.c); } } smoke = smoke.filter(s => s.age < s.life); puffs.instanceMatrix.needsUpdate = true; if (puffs.instanceColor) puffs.instanceColor.needsUpdate = true;
  }

  // ---- Tools ----
  const TOOLS = [
    ['turn', 'Turn', 0, '<path d="M12 3a9 9 0 1 0 9 9" fill="none" stroke="#2f6fd0" stroke-width="3" stroke-linecap="round"/><path d="M12-1v8l5-4z" fill="#2f6fd0"/><circle cx="12" cy="12" r="4" fill="#4fb04c"/>'],
    ['raise', 'Raise land', .21, '<path d="M1 21 9 7l4 6 3-4 7 12z" fill="#4fb04c"/><path d="m9 7-3 5 3-1 2 1 1-1z" fill="#fff"/><path d="M19 7V0m-3 3 3-3 3 3" fill="none" stroke="#e4503f" stroke-width="2.5" stroke-linecap="round"/>'],
    ['sea', 'Pour sea', .21, '<path d="M12 0c5 7 6 9 6 12a6 6 0 0 1-12 0c0-3 1-5 6-12" fill="#1f9fe0"/><path d="M1 21q4-4 7 0t7 0 8 0" fill="none" stroke="#1c5f96" stroke-width="3" stroke-linecap="round"/>'],
    ['seeds', 'Sow seeds', .15, '<rect x="10.5" y="14" width="3" height="9" fill="#8a5a35"/><circle cx="12" cy="9" r="8" fill="#3f9d47"/><circle cx="9.5" cy="6.500" r="4" fill="#62bb52"/>'],
    ['fire', 'Light a fire', .06, '<path d="M12 1c1 5 7 7 6 13a6 6 0 0 1-12 0c0-4 4-5 6-13" fill="#ff7a2b"/><path d="M12 9c1 3 3 4 3 6a3 3 0 0 1-6 0c0-2 2-3 3-6" fill="#ffe066"/><path d="m3 23 18-4M3 19l18 4" stroke="#7a4a2c" stroke-width="3" stroke-linecap="round"/>'],
    ['meteor', 'Meteor', .24, '<path d="M23 0 11 9l5 5z" fill="#ff9a2b"/><path d="m18 0-9 8 3 3z" fill="#ffd23f"/><circle cx="8.500" cy="15.500" r="7" fill="#7a4a3a"/><circle cx="6" cy="14" r="2" fill="#5a3226"/><circle cx="10.500" cy="18" r="1.500" fill="#5a3226"/>'],
  ];
  let tool = 'turn', hold = null, turnBy = [0, 0], vel = [calm ? 0 : .0016, 0], idle = 9, fingers = new Map(), ground0 = null;
  $('tools').append(...TOOLS.map(([id, name, , svg], i) => { const b = document.createElement('button'); b.innerHTML = `<svg viewBox="-1 -1 26 26" aria-hidden="true">${svg}</svg>`; b.append(name); b.dataset.t = id; b.title = `Key ${i + 1}`; b.onclick = () => { Snd.start(); choose(id); }; return b; }));
  const TIPS = { turn: 'Drag to turn the planet.', raise: 'Hold on the planet to raise land.', sea: 'Hold on the planet to let the sea in.', seeds: 'Drag over land to sow. Trees like to be near water.', fire: 'Tap some land. People will find it.', meteor: 'Tap to drop one. No judgement.' };
  function choose(id) { tool = id; [...$('tools').children].forEach(b => b.setAttribute('aria-pressed', b.dataset.t === id)); $('tip').textContent = TIPS[id]; const r = TOOLS.find(t => t[0] === id)[2]; ring.scale.setScalar(Math.max(.01, Math.sin(r) || .01)); }
  const ray = new THREE.Raycaster(), globe = new THREE.Sphere(V(), 1.045), hit = V();
  function under(e) { const r = cv.getBoundingClientRect(); ray.setFromCamera({ x: (e.clientX - r.left) / r.width * 2 - 1, y: 1 - (e.clientY - r.top) / r.height * 2 }, cam); const p = ray.ray.intersectSphere(globe, hit); return p ? ball.worldToLocal(p.clone()).normalize() : null; }
  function tap(at) { if (tool === 'fire') { if (camp(at)) { const o = ball.localToWorld(at.clone().multiplyScalar(1.08)); for (let i = 0; i < 9; i++) puff(o, V(rnd(.2, -.2), rnd(.3), rnd(.2, -.2)), .035, '#ffd23f', .8); } else say('Fires need dry land.'); } if (tool === 'meteor' && !strike) { strike = { at: at.clone(), t: 0, off: V().randomDirection().multiplyScalar(.9) }; Snd.fall(); } }
  cv.addEventListener('pointerdown', e => { Snd.start(); fingers.set(e.pointerId, [e.clientX, e.clientY]); try { cv.setPointerCapture(e.pointerId); } catch {} idle = 0; vel = [0, 0]; const at = under(e); hold = fingers.size > 1 || tool === 'turn' || !at || e.button === 2 ? { spin: true } : { at }; if (hold.at) tap(at); });
  cv.addEventListener('pointermove', e => { const was = fingers.get(e.pointerId), at = under(e); if (at && tool !== 'turn') { ring.visible = e.pointerType !== 'touch' || !!hold?.at; ring.position.copy(at).multiplyScalar(1.05); ring.quaternion.setFromUnitVectors(V(0, 0, 1), at); } else ring.visible = false; cv.style.cursor = hold?.spin ? 'grabbing' : at && tool !== 'turn' ? 'crosshair' : 'grab'; if (!was) return; fingers.set(e.pointerId, [e.clientX, e.clientY]); if (hold?.spin) { const k = 1 / (cv.clientHeight * scaleNow * .5) / Math.max(1, fingers.size), dx = (e.clientX - was[0]) * k, dy = (e.clientY - was[1]) * k; turn(dx, dy); vel = [lerp(vel[0], dx, .5), lerp(vel[1], dy, .5)]; } else if (hold) hold.at = at; });
  const drop = e => { fingers.delete(e.pointerId); if (!fingers.size) { hold = null; Snd.brush(); ring.visible = ring.visible && e.pointerType !== 'touch'; save(); } };
  cv.addEventListener('pointerup', drop); cv.addEventListener('pointercancel', drop); cv.addEventListener('pointerleave', () => ring.visible = false); cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('wheel', e => { zoom = clamp(zoom * Math.exp(-e.deltaY * .0012), .8, 2.1); e.preventDefault(); }, { passive: false });
  const X = V(1, 0, 0); function turn(a, b) { ball.quaternion.premultiply(spin.setFromAxisAngle(UP, a)).premultiply(spin.setFromAxisAngle(X, b)); }
  const keys = {}; addEventListener('keydown', e => { if (e.target.closest?.('button') && (e.key === ' ' || e.key === 'Enter')) return; if (+e.key >= 1 && +e.key <= 6) choose(TOOLS[e.key - 1][0]); if (e.key.startsWith('Arrow')) { keys[e.key] = 1; e.preventDefault(); } if (e.key === ' ' && !e.repeat) { e.preventDefault(); Snd.start(); const at = ball.worldToLocal(V(0, 0, 1).applyQuaternion(cam.quaternion)).normalize(); hold = { at, key: true }; tap(at); } if (e.key === '+' || e.key === '=') zoom = Math.min(2.1, zoom * 1.1); if (e.key === '-') zoom = Math.max(.8, zoom / 1.1); });
  addEventListener('keyup', e => { delete keys[e.key]; if (e.key === ' ' && hold?.key) { hold = null; Snd.brush(); } });

  // ---- Words ----
  let quiet; const say = (text, s = 4) => { $('tip').textContent = text; clearTimeout(quiet); quiet = setTimeout(() => $('tip').textContent = TIPS[tool], s * 1000); };
  self.onDiary = () => { $('diary').replaceChildren(...Pl.diary.slice(-5).reverse().map(d => { const li = document.createElement('li'), b = document.createElement('b'); b.textContent = `Year ${d.year}`; li.append(b, ' ', d.text); return li; })); };
  self.onFirst = () => Snd.first(); self.onBirth = (type, i) => Snd.birth(type, Pl.p[i].y); self.onLaunch = () => Snd.roar();
  function census() { const c = Pl.count, bits = [[c.green, 'tree'], [c.sheep, 'sheep', 'sheep'], [(c.homes || 0) * 4 + (c.tower || 0) * 30 + (c.fire ? 2 : 0), 'person', 'people'], [c.boat, 'boat']].filter(b => b[0]); $('census').textContent = `Year ${Math.floor(Pl.year)}. ` + (bits.map(([n, a, b]) => `${n}\u00a0${n === 1 ? a : b || a + 's'}`).join(', ') || 'Nobody yet') + '.'; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify({ v: 1, h: [...Pl.h].map(x => Math.round(x * 100)), l: [...Pl.lush].map(x => Math.round(x * 9)).join(''), o: Pl.obj.flatMap((o, i) => o ? [[i, o.type, o.town]] : []), towns: Pl.towns, w: Pl.walkers.map(w => [w.type, w.b]), year: Pl.year, diary: Pl.diary, done: [...Pl.done], moon: Pl.moonBase, name: Pl.name })); } catch {} }
  function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s?.v !== 1 || s.h.length !== N) return false; newPlanet(false); s.h.forEach((x, i) => { Pl.h[i] = x / 100; Pl.lush[i] = +s.l[i] / 9; }); s.o.forEach(([i, type, town]) => { if (STOCK[type]) { Pl.obj[i] = { type, age: 9, turn: rnd(TAU), size: rnd(1.2, .82), town }; if (type === 'pad') Pl.pad = { i, built: 0 }; } }); s.w.forEach(([k, i]) => STOCK[k] && walk(k, i)); Object.assign(Pl, { year: s.year, diary: s.diary, done: new Set(s.done), moonBase: s.moon, name: s.name, towns: s.towns || [] }); self.onDiary(); return true; } catch { return false; } }
  let pace = 1; $('pace').onclick = () => { pace = pace === 1 ? 4 : 1; $('pace').textContent = pace === 1 ? 'Faster' : 'Slower'; $('pace').setAttribute('aria-pressed', pace > 1); };
  $('mute').onclick = () => { Snd.start(); Snd.mute(Snd.on); $('mute').textContent = Snd.on ? 'Mute' : 'Unmute'; };
  let sure = 0; $('fresh').onclick = () => { if (!sure) { $('fresh').textContent = 'Really?'; sure = setTimeout(() => { sure = 0; $('fresh').textContent = 'New planet'; }, 2600); return; } clearTimeout(sure); sure = 0; $('fresh').textContent = 'New planet'; rocket.visible = false; newPlanet(); tally(); save(); };

  // ---- Every frame ----
  let zoom = 1, scaleNow = .3, then = performance.now(), slow = 0, keep = 0;
  function fit() { const w = innerWidth, h = innerHeight; gl.setPixelRatio(Math.min(2, devicePixelRatio || 1)); gl.setSize(w, h, false); cam.aspect = w / h; }
  addEventListener('resize', fit); fit();
  function step(dt) {
    if (hold?.at && (tool === 'raise' || tool === 'sea')) { sculpt(hold.at, tool === 'raise' ? 1 : -1, .21, dt); Snd.brush(tool); } else if (hold?.at && tool === 'seeds') scatter(hold.at, .15);
    for (let k = 0; k < pace; k++) live(dt);
  }
  function view(dt, t) {
    const kx = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0), ky = (keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0); if (kx || ky) { turn(-kx * dt * 1.6, -ky * dt * 1.6); idle = 0; }
    if (!hold) { idle += dt; const f = Math.exp(-dt * 2.2), home = calm || tool !== 'turn' ? 0 : .0016; vel = [lerp(home, vel[0], f), vel[1] * f]; turn(vel[0] * dt * 60, vel[1] * dt * 60); }
    let far = 0; const k = 1 - Math.exp(-dt * 5); for (let i = 0; i < N; i++) { const d = Pl.h[i] - Pl.shown[i]; if (Math.abs(d) > far) far = Math.abs(d); Pl.shown[i] += d * k; } if (far > .002 || (slow -= dt) < 0) { slow = .5; reshape(); }
    for (let i = 0; i < N; i++) { const p = Pl.p[i], r = 1 + Math.sin(t * 1.4 + p.x * 9 + p.y * 7) * .0032 + Math.sin(t * .9 + p.z * 13) * .0025; sp[i * 3] = p.x * r; sp[i * 3 + 1] = p.y * r; sp[i * 3 + 2] = p.z * r; } seaG.attributes.position.needsUpdate = true;
    noon(t); stock(t); sky(dt, t);
    const a = cam.aspect, want = (a < .8 ? a * .8 : Math.min(.62, a * .62)) * zoom; scaleNow = want; const dist = 1 / (Math.tan(cam.fov * Math.PI / 360) * want) + .2; shake *= Math.exp(-dt * 5); cam.position.set(rnd(1, -1) * shake * .06, dist * .13 + rnd(1, -1) * shake * .06, dist); cam.lookAt(0, a < .8 ? .02 : -.03, 0); cam.setViewOffset(innerWidth, innerHeight, a > 1.25 ? -innerWidth * .07 : 0, a > 1.25 ? innerHeight * .015 : 0, innerWidth, innerHeight); cam.updateProjectionMatrix();
    gl.render(scene, cam);
  }
  function frame(ms) { const dt = Math.min(.05, (ms - then) / 1000); then = ms; step(dt); view(dt, ms / 1000); if ((keep += dt) > 1) { census(); if ((keep = 0, Math.floor(ms / 1000) % 9 === 0)) save(); } requestAnimationFrame(frame); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); Snd.ctx?.suspend(); } else Snd.ctx?.resume(); });
  if (!load()) newPlanet(); soak(); tally(); choose('turn'); if (!Pl.count.homes) say('Light a fire on some land and see who turns up.', 14); census(); ball.rotation.set(.35, .6, 0);
  { // open on the side with the most land
    let best = -1, at; for (let k = 0; k < 60; k++) { const v = V().randomDirection(); let n = 0; for (let i = 0; i < N; i += 4) if (Pl.p[i].dot(v) > .55 && land(i)) n += Pl.obj[i] ? 5 : Pl.h[i] > .6 ? 2.5 : 1; else if (Pl.p[i].dot(v) > .8) n += .8; if (n > best) best = n, at = v; } ball.quaternion.setFromUnitVectors(at, V(-.12, .12, 1).normalize()); }
  self.toy = { step, choose, ball, cam, gl, get smoke() { return smoke.length; } }; // for testing
  requestAnimationFrame(frame);
}
