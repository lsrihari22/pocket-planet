// Little low-poly models, glued together from cones, boxes and blobs.
// Each stands on 0,0,0 pointing up; 1 unit here is one step across the planet.

const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a = 1, b = 0) => b + Math.random() * (a - b);
const pick = l => l[Math.random() * l.length | 0];

function part(geo, colour, [x, y, z] = [0, 0, 0], [sx, sy, sz] = [1, 1, 1], [rx, ry, rz] = [0, 0, 0]) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone(), n = g.attributes.position.count, c = new THREE.Color(colour), a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)));
  return { p: g.attributes.position.array, c: a };
}
function glue(...parts) {
  const n = parts.reduce((s, q) => s + q.p.length, 0), p = new Float32Array(n), c = new Float32Array(n); let o = 0;
  for (const q of parts) { p.set(q.p, o); c.set(q.c, o); o += q.p.length; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals();
  return g;
}
const cone = (n = 6) => new THREE.ConeGeometry(.5, 1, n), tube = (a = .5, b = .5, n = 6) => new THREE.CylinderGeometry(a, b, 1, n), cube = () => new THREE.BoxGeometry(1, 1, 1), blob = (d = 0) => new THREE.IcosahedronGeometry(.5, d);

const MODELS = {
  tree: () => glue(part(tube(.5, .6, 5), '#8a5a35', [0, .25, 0], [.16, .5, .16]), part(blob(), '#3f9d47', [0, .85, 0], [.85, .95, .85]), part(blob(), '#62bb52', [.12, 1.12, .08], [.55, .55, .55])),
  pine: () => glue(part(tube(.5, .5, 5), '#6d4a33', [0, .15, 0], [.15, .3, .15]), part(cone(), '#23725a', [0, .6, 0], [.85, .8, .85]), part(cone(), '#2c8a69', [0, 1, 0], [.65, .7, .65]), part(cone(), '#3aa27a', [0, 1.35, 0], [.42, .55, .42])),
  palm: () => glue(part(tube(.4, .6, 5), '#a9733f', [.08, .5, 0], [.14, 1, .14], [0, 0, -.16]), ...[0, 1, 2, 3, 4].map(i => part(cone(3), i % 2 ? '#3aa65a' : '#56c06a', [.16 + Math.cos(i * 1.257) * .3, .98, Math.sin(i * 1.257) * .3], [.24, .75, .1], [Math.sin(i * 1.257) * 1.9, 0, -Math.cos(i * 1.257) * 1.9])), part(blob(), '#7d4d2c', [.16, .9, .05], [.18, .18, .18])),
  cactus: () => glue(part(tube(.5, .5, 6), '#3f9d63', [0, .45, 0], [.28, .9, .28]), part(tube(.5, .5, 5), '#3f9d63', [.25, .5, 0], [.32, .15, .15]), part(tube(.5, .5, 5), '#3f9d63', [.36, .66, 0], [.15, .4, .15]), part(blob(), '#ff6fae', [0, .95, 0], [.2, .14, .2])),
  flower: () => glue(...[[-.2, .1], [.22, .16], [.02, -.24]].flatMap(([x, z], i) => [part(cube(), '#3f9d47', [x, .12, z], [.05, .24, .05]), part(blob(), ['#ff5f7e', '#ffffff', '#ff9a3c'][i], [x, .28, z], [.2, .16, .2])])),
  fire: () => glue(part(cube(), '#7a4a2c', [0, .06, 0], [.6, .12, .14]), part(cube(), '#6a3f25', [0, .08, 0], [.14, .12, .6]), part(cone(5), '#ff7a2b', [0, .36, 0], [.36, .6, .36]), part(cone(5), '#ffe066', [0, .28, 0], [.2, .4, .2]), part(cone(4), '#f7ead2', [.55, .3, .2], [.6, .6, .6], [0, .5, 0])),
  hut: () => glue(part(tube(.5, .5, 7), '#e8c99a', [0, .22, 0], [.7, .44, .7]), part(cone(7), '#b9773a', [0, .65, 0], [1, .55, 1]), part(cube(), '#5e3a28', [0, .17, .34], [.18, .32, .08])),
  house: () => glue(part(cube(), '#fff4e2', [0, .28, 0], [.72, .56, .62]), part(cone(4), '#e4503f', [0, .78, 0], [1.2, .5, 1.1], [0, TAU / 8, 0]), part(cube(), '#5e3a28', [0, .18, .3], [.17, .34, .06]), part(cube(), '#b5654a', [.2, .85, .1], [.13, .4, .13])),
  house2: () => glue(part(cube(), '#ffe3b8', [0, .34, 0], [.66, .68, .62]), part(cone(4), '#3c77c9', [0, .9, 0], [1.1, .5, 1.05], [0, TAU / 8, 0]), part(cube(), '#5e3a28', [0, .18, .3], [.17, .34, .06])),
  tower: () => glue(part(cube(), '#f3efe9', [0, .75, 0], [.6, 1.5, .6]), part(cube(), '#c7cfdb', [.18, .75, 0], [.27, 1.52, .62]), part(cube(), '#ef6a4b', [0, 1.55, 0], [.68, .12, .68]), part(cube(), '#f3efe9', [0, 1.75, 0], [.3, .35, .3]), part(tube(.5, .5, 4), '#5a6172', [0, 2.1, 0], [.05, .5, .05])),
  mill: () => glue(part(tube(.36, .5, 7), '#fff4e2', [0, .6, 0], [.7, 1.2, .7]), part(cone(7), '#8a4b3a', [0, 1.38, 0], [.75, .42, .75]), ...[0, 1, 2, 3].map(i => part(cube(), '#ffffff', [Math.cos(i * TAU / 4 + .5) * .42, 1.15 + Math.sin(i * TAU / 4 + .5) * .42, .42], [.8, .17, .04], [0, 0, i * TAU / 4 + .5]))),
  light: () => glue(part(tube(.34, .5, 7), '#fff', [0, .3, 0], [.62, .6, .62]), part(tube(.38, .43, 7), '#e4503f', [0, .75, 0], [.52, .35, .52]), part(tube(.4, .44, 7), '#fff', [0, 1.08, 0], [.46, .32, .46]), part(tube(.5, .5, 6), '#ffe27a', [0, 1.34, 0], [.3, .24, .3]), part(cone(7), '#e4503f', [0, 1.57, 0], [.5, .26, .5])),
  pad: () => glue(part(tube(.5, .6, 8), '#8b93a5', [0, .08, 0], [1.5, .16, 1.5]), part(cube(), '#e4503f', [-.55, .9, 0], [.13, 1.8, .13]), part(cube(), '#e4503f', [-.38, 1.4, 0], [.4, .08, .08])),
  rocket: () => glue(part(tube(.42, .5, 8), '#ffffff', [0, .8, 0], [.52, 1.2, .52]), part(cone(8), '#ef5a48', [0, 1.68, 0], [.44, .6, .44]), part(blob(1), '#4fb7e6', [0, 1, .2], [.24, .24, .15]), ...[0, 1, 2].map(i => part(cube(), '#ef5a48', [Math.cos(i * 2.094 + .5) * .3, .32, Math.sin(i * 2.094 + .5) * .3], [.34, .46, .07], [0, -i * 2.094 - .5, 0]))),
  sheep: () => glue(part(blob(), '#ffffff', [0, .34, 0], [.5, .42, .66]), part(blob(), '#33303f', [0, .42, .36], [.24, .26, .28]), ...[[-.13, -.18], [.13, -.18], [-.13, .18], [.13, .18]].map(([x, z]) => part(cube(), '#33303f', [x, .1, z], [.08, .2, .08]))),
  person: () => glue(part(tube(.3, .5, 6), '#ffffff', [0, .24, 0], [.34, .48, .34]), part(blob(1), '#c98a62', [0, .6, 0], [.3, .3, .3])),
  boat: () => glue(part(tube(.5, .3, 4), '#8a4b2f', [0, .06, 0], [.62, .24, 1.15], [0, TAU / 8, 0]), part(cube(), '#5e3a28', [0, .55, 0], [.06, .9, .06]), part(cone(3), '#ffffff', [0, .62, -.2], [.06, .75, .7])),
  whale: () => glue(part(blob(1), '#2f6f9f', [0, 0, 0], [.95, .75, 1.7]), part(blob(1), '#d6ecf5', [0, -.13, .12], [.8, .6, 1.4]), part(cone(4), '#2f6f9f', [-.25, .22, -.98], [.45, .75, .16], [0, 0, 1]), part(cone(4), '#2f6f9f', [.25, .22, -.98], [.45, .75, .16], [0, 0, -1]), part(blob(), '#1b2436', [.38, .05, .5], [.12, .12, .12]), part(blob(), '#1b2436', [-.38, .05, .5], [.12, .12, .12])),
  cloud: () => glue(part(blob(1), '#ffffff', [0, 0, 0], [1.5, .8, 1.1]), part(blob(1), '#ffffff', [.85, -.06, .1], [1.1, .6, .9]), part(blob(1), '#ffffff', [-.8, -.08, -.1], [1, .55, .8]), part(blob(1), '#ffffff', [.2, .3, -.1], [.9, .7, .8])),
  glow: () => glue(part(cube(), '#ffffff', [0, .3, .32], [.4, .14, .05]), part(cube(), '#ffffff', [.33, .3, 0], [.05, .14, .34]), part(cube(), '#ffffff', [-.33, .3, 0], [.05, .14, .34]), part(cube(), '#ffffff', [0, .3, -.32], [.4, .14, .05])),
};
// type: how many at most, and how big one step of it is
const STOCK = { tree: [900, .062], pine: [600, .062], palm: [300, .066], cactus: [200, .062], flower: [400, .055], fire: [20, .075], hut: [80, .072], house: [90, .076], house2: [90, .074], tower: [50, .07], mill: [8, .085], light: [8, .08], pad: [2, .1], sheep: [50, .055], person: [60, .042], boat: [20, .075], whale: [5, .1], glow: [240, .076] };
