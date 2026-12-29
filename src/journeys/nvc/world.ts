import * as THREE from 'three';
import { Batch, MAT, rockGeometry } from '../../engine/build';
import type { Look } from '../../engine/character';
import { Flame, oilLamp } from '../../engine/effects';
import { bush, plant, poplar, tree } from '../../engine/flora';
import type { Game } from '../../engine/game';
import { clamp, fbm, lerp, noise, rng, smooth } from '../../engine/math';
import type { Mood } from '../../engine/sky';
import type { RoutePoint, Site, TerrainSpec } from '../../engine/terrain';
import { YOU } from '../you';

/** One village on two banks. The way leads up the sunny side, around the spring, and down the shady side. */
export const AT = {
  sun: { x: 38, z: 20, h: 4, r: 11.5 }, bells: { x: -4, z: 40, h: 7, r: 12 }, spring: { x: -66, z: 0, h: 9.6, r: 13 },
  mill: { x: -14, z: -29, h: 3.4, r: 13.5 }, house: { x: 16, z: -42, h: 7.4, r: 11 }, shade: { x: 40, z: -19, h: 4, r: 10.5 },
} satisfies Record<string, Site>;
const P = (x: number, z: number, h: number, need: number, r = 3.4): RoutePoint => ({ x, z, h, r, need });
const S = (s: Site, need: number): RoutePoint => ({ ...s, need });
/** Middle of the river. It leaves the spring at x = -44 as a waterfall and runs into the lake in the east. */
export const river = (x: number) => 5 * Math.sin((x - 40) * 0.045);
export const BRIDGE = 40, WHEEL = { x: -20, y: 2.3, z: -11.2 };
/** Height of the finished road over the bridge. */
export const deck = (z: number) => 4 + 1.75 * Math.cos((clamp(Math.abs(z) / 11) * Math.PI) / 2) ** 1.4;

const BARS: [number, number, number][] = [[22, 27, 1], [-22, 42, 2], [-60, -20, 3], [2, -34, 4], [28, -34, 5]];

export const SPEC: TerrainSpec = {
  route: [P(62, 31, 5, 0), S(AT.sun, 0), P(22, 27, 4.8, 1), P(9, 36, 6.2, 1), S(AT.bells, 1), P(-22, 42, 8, 2), P(-42, 34, 9.2, 2), P(-57, 20, 10, 2), S(AT.spring, 2),
    P(-60, -20, 9.2, 3), P(-45, -33, 7, 3), P(-31, -35, 4.8, 3), S(AT.mill, 3), P(2, -34, 5, 4), S(AT.house, 4), P(28, -34, 6.2, 5), S(AT.shade, 5), P(40, -9, 4.4, 6, 2.6), P(40, 0, 5.7, 6, 2.6), P(40, 9, 4.4, 6, 2.6), P(40, 14, 4, 6)],
  sites: Object.values(AT), islandRadius: 118, beach: { x: 0, z: 400, r: 5, waterline: 400 },
  ground: { grass: '#7d9a48', dry: '#b79a47', sand: '#a89a80', wet: '#6f6a58', dust: '#bfa57c', rock: '#a9aaa4', rockDark: '#74787a' },
  carve: (x, z, h) => {
    const d = Math.abs(z - river(x)), up = smooth(-60, -56, x) * (1 - smooth(-45, -42, x));
    h = lerp(h, 9.4 - 0.7 * (1 - smooth(0.8, 2.2, d)), up * (1 - smooth(4, 9, d)));
    const mill = z < 0 ? 4 * (1 - smooth(3.6, 6.5, Math.abs(x - WHEEL.x))) : 0;
    return lerp(h, -3.2, smooth(-46, -41.5, x) * (1 - smooth(5, 9.3, d - mill)));
  },
  tint: (x, z, c) => { c.lerp(new THREE.Color('#5f8148'), 0.55 * (1 - smooth(8, 26, Math.abs(z - river(x))))); if (z < 0) c.lerp(new THREE.Color('#5d7a5a'), 0.3); },
};

export const MOODS = {
  mist: { top: '#6f93b5', horizon: '#dfd8cc', sun: '#ffe0b0', sunDir: [0.8, 0.35, 0.45], sunPower: 2.3, ambientSky: '#cfd9e6', ambientGround: '#8f8a70', ambient: 1.6, fog: 0.0085, stars: 0, clouds: 0.7, sea: '#6b9aa0', seaDeep: '#2c5a68', rain: 0 },
  clear: { top: '#3f86bd', horizon: '#d5e4e2', sun: '#fff0d0', sunDir: [0.5, 0.75, 0.45], sunPower: 3.3, ambientSky: '#cfe2f0', ambientGround: '#98905f', ambient: 1.4, fog: 0.0042, stars: 0, clouds: 0.5, sea: '#4b9aa2', seaDeep: '#1c5668', rain: 0 },
  noon: { top: '#3a7db8', horizon: '#dbe6dc', sun: '#fff4dc', sunDir: [0.2, 0.9, 0.35], sunPower: 3.3, ambientSky: '#d5e6f0', ambientGround: '#939263', ambient: 1.45, fog: 0.0042, stars: 0, clouds: 0.6, sea: '#4fa3a8', seaDeep: '#1c5668', rain: 0 },
  gold: { top: '#5f8db6', horizon: '#f3cf92', sun: '#ffc46e', sunDir: [-0.7, 0.42, 0.4], sunPower: 3.3, ambientSky: '#d5d0d8', ambientGround: '#9f8050', ambient: 1.35, fog: 0.0055, stars: 0, clouds: 0.5, sea: '#5b9797', seaDeep: '#244f5e', rain: 0 },
  night: { top: '#0b1a36', horizon: '#3c5468', sun: '#b7cdee', sunDir: [0.4, 0.6, 0.5], sunPower: 1.2, ambientSky: '#7389a8', ambientGround: '#34403f', ambient: 1.35, fog: 0.0065, stars: 1, clouds: 0.3, sea: '#21485a', seaDeep: '#0c2231', rain: 0 },
  early: { top: '#5a7fae', horizon: '#f0c5a4', sun: '#ffcb94', sunDir: [0.75, 0.33, -0.35], sunPower: 2.7, ambientSky: '#c9cfe6', ambientGround: '#8d8070', ambient: 1.55, fog: 0.006, stars: 0.1, clouds: 0.7, sea: '#5f93a0', seaDeep: '#25506a', rain: 0 },
  feast: { top: '#33507f', horizon: '#eda873', sun: '#ffab66', sunDir: [-0.8, 0.22, 0.2], sunPower: 2.4, ambientSky: '#a9b0cf', ambientGround: '#7d6350', ambient: 1.4, fog: 0.0055, stars: 0.35, clouds: 0.6, sea: '#4e7c8c', seaDeep: '#1f4256', rain: 0 },
} satisfies Record<string, Mood>;

export const LOOKS = {
  you: YOU,
  oda: { head: 'rogue', skin: '#c98d63', hair: '#8d8a86', tunic: '#7d6248', drape: '#b9b1a0', trim: '#5b4634', bun: true },
  ilka: { head: 'rogue', skin: '#efbf9c', hair: '#b4532a', tunic: '#d9803a', drape: '#f0e3c4', trim: '#9c4a24', bun: true, girth: 1.12 },
  tamo: { head: 'mage', skin: '#e2ae88', hair: '#e6e2da', tunic: '#a89a55', drape: '#6b5a3a', trim: '#e0b450', beard: 'long' },
  sefa: { head: 'rogue', skin: '#8f5b3b', hair: '#ddd6cc', tunic: '#5f8f95', drape: '#dfe6df', trim: '#2f6670', bun: true, scale: 0.94 },
  mila: { head: 'rogue', skin: '#eebb98', hair: '#d9a441', tunic: '#c4566a', trim: '#f0e3c4', scale: 0.7, bun: true },
  jon: { head: 'knight', skin: '#c98d63', hair: '#3a2a22', tunic: '#5a8a5a', trim: '#e6dcc0', scale: 0.72 },
  bero: { head: 'knight', skin: '#e6b08c', hair: '#54443a', tunic: '#6c7f94', drape: '#e4e0d6', trim: '#3b4c60', beard: 'short', girth: 1.24, scale: 1.05 },
  rik: { head: 'knight', skin: '#eebf9c', hair: '#c98a3c', tunic: '#8b9a4c', trim: '#e6dcc0' },
  hanne: { head: 'rogue', skin: '#b97f58', hair: '#2c1f1c', tunic: '#8a6a94', drape: '#d9cfe0', trim: '#5b4266', scale: 0.96 },
  edda: { head: 'mage', skin: '#e3b592', hair: '#c9c5bd', tunic: '#3f5468', drape: '#7b2f3c', trim: '#c9b48c', scale: 0.95, bun: true },
} satisfies Record<string, Look>;

const STONES = 17, KEY = 8, RISE = 4.3, HALF = 7.9, RAD = (HALF ** 2 + RISE ** 2) / (2 * RISE), CY = 0.05 + RISE - RAD, STEP = (2 * Math.asin(HALF / RAD)) / STONES, THICK = 0.95, WIDE = 6;

export interface Bridge {
  /** Lay this many stones on each bank. */
  set: (n: number) => void; stone: (side: 1 | -1, n: number) => THREE.Mesh; key: THREE.Mesh; frame: THREE.Group; finish: () => void; done: boolean; lanterns: Flame[];
  slot: (side: 1 | -1, n: number) => THREE.Vector3;
}
export interface World {
  bridge: Bridge; bars: { open: (instant?: boolean) => void }[]; lamp: Flame; bells: { root: THREE.Group; ring: (real: boolean) => void }[];
  bucket: THREE.Group; wheel: THREE.Group & { spin: number }; door: THREE.Group; glow: THREE.Mesh; props: Record<'beam' | 'barrel' | 'rope', THREE.Object3D>; table: THREE.Group; well: THREE.Vector3;
}

export function buildWorld(g: Game): World {
  const t = g.terrain, sc = g.scene, H = (x: number, z: number) => t.height(x, z);
  g.water.dye.value = 0; g.water.storm.value = 0;
  const put = (name: string, x: number, z: number, turn = 0, s = 1, dy = 0) => { const o = g.models.prop(name, x, H(x, z) + dy, z, turn, s); sc.add(o); return o; };
  const solid: [number, number, number][] = [], keep: [number, number, number][] = [];

  // ---- Far mountains, so the lake lies in a valley ---------------------------------------
  const hills = new Batch(), r = rng(12);
  for (let i = 0; i < 30; i++) { const a = (i / 30) * Math.PI * 2 + r() * 0.15, d = 250 + r() * 150, s = 60 + r() * 55; hills.add(rockGeometry(i + 60, 2), ['#6d8a86', '#7c9488', '#62807f'][i % 3], { p: [Math.cos(a) * d, -14, Math.sin(a) * d], s: [s, s * (0.85 + r() * 0.8), s], jitter: 0.12 }); }
  const far = hills.mesh(); far.castShadow = far.receiveShadow = false; sc.add(far);

  // ---- Houses ----------------------------------------------------------------------------
  const house = (x: number, z: number, turn: number, w: number, d: number, roof: string, wall: string, tall = 2.7, door = true) => {
    const b = new Batch(), y = Math.min(H(x, z), H(x + 2, z + 2), H(x - 2, z - 2)); b.at(x, y, z, turn);
    b.box(w + 0.3, 1.6, d + 0.3, '#9a948a', { p: [0, 0, 0] }).box(w, tall, d, wall, { p: [0, 0.7 + tall / 2, 0], jitter: 0.03 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.22, tall, 0.22, '#5d4634', { p: [sx * w / 2, 0.7 + tall / 2, sz * d / 2] });
    for (const sz of [-1, 1]) { b.box(w, 0.2, 0.2, '#5d4634', { p: [0, 0.7 + tall, sz * d / 2] }).box(w, 0.16, 0.16, '#5d4634', { p: [0, 0.7 + tall * 0.52, sz * d / 2] }); b.box(0.16, tall * 0.56, 0.14, '#5d4634', { p: [w * 0.3, 0.7 + tall * 0.27, sz * d / 2], r: [0, 0, 0.5] }); }
    const rh = d * 0.52, len = Math.hypot(d / 2 + 0.5, rh), an = Math.atan2(rh, d / 2);
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const u = (k + 0.5) / 4; b.box(w + 0.9, 0.18, len / 4 + 0.12, roof, { p: [0, 0.7 + tall + rh * (1 - u) + 0.08 + (3 - k) * 0.02, s * (d / 2 + 0.5) * u], r: [s * an, 0, 0], jitter: 0.12 }); }
    const gable = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, rh)]);
    for (const s of [-1, 1]) b.add(new THREE.ExtrudeGeometry(gable, { depth: 0.12, bevelEnabled: false }), wall, { p: [s * (w / 2 - 0.06) - 0.06, 0.7 + tall, 0], r: [0, Math.PI / 2, 0], jitter: 0.03 });
    b.box(0.7, 1.8, 0.7, '#9a948a', { p: [w * 0.28, 0.7 + tall + rh, -d * 0.18] });
    if (door) b.box(1.15, 2.05, 0.14, '#4a3526', { p: [-w * 0.2, 1.75, d / 2 + 0.03] }).box(0.9, 0.8, 0.12, '#33484f', { p: [w * 0.22, 2.2, d / 2 + 0.03] }).box(1.1, 0.12, 0.24, '#7a5a3e', { p: [w * 0.22, 1.74, d / 2 + 0.08] }).box(0.95, 0.24, 0.22, '#c4566a', { p: [w * 0.22, 1.9, d / 2 + 0.14] });
    sc.add(b.mesh()); solid.push([x, z, Math.max(w, d) * 0.58]); keep.push([x, z, Math.max(w, d) * 0.75 + 1.2]); return y;
  };
  const warm = ['#b9613a', '#c4703f', '#ab5636'], cool = ['#56707e', '#4d6473', '#617a80'], W1 = '#ead9b8', W2 = '#d8dcd4';
  house(30, 36, 2.7, 6, 4.6, warm[0], W1); house(50, 38, -2.6, 6.4, 5, warm[1], '#e6cfa4'); house(8, 53, 3.6, 6, 4.8, warm[2], W1); house(-16, 54, 2.7, 5.6, 4.6, warm[1], '#e9d6b0'); house(10, 23, 0.5, 5, 4.2, warm[0], W1);
  house(-36, -48, 0.5, 6, 4.8, cool[0], W2); house(1, -50, 0.2, 5.6, 4.6, cool[1], '#cfd6d2'); house(35, -46, -0.5, 6.4, 5, cool[2], W2); house(54, -30, -0.9, 5.6, 4.8, cool[0], '#cdd4d0'); house(58, -15, -1.5, 5, 4.4, cool[1], W2);

  // ---- Sunside: garden beds, marker post, lookout bench ------------------------------------
  const sun = new Batch(), green = new Batch();
  for (let i = 0; i < 5; i++) { const x = 43.6 + (i % 3) * 2.5, z = 19 + Math.floor(i / 3) * 3.2, y = H(x, z), wet = i === 1 || i === 4; sun.box(2, 0.4, 2.5, wet ? '#5a4332' : '#a68a62', { p: [x, y + 0.1, z] }).box(2.2, 0.3, 0.14, '#7a5a3e', { p: [x, y + 0.2, z - 1.3] }).box(2.2, 0.3, 0.14, '#7a5a3e', { p: [x, y + 0.2, z + 1.3] });
    for (let k = 0; k < 6; k++) { const px = x - 0.5 + (k % 2), pz = z - 0.8 + Math.floor(k / 2) * 0.8; if (wet) green.add(rockGeometry(k + i), ['#6fa24a', '#86b557'][k % 2], { p: [px, y + 0.5, pz], s: [0.36, 0.3, 0.36] }).ball(0.15, '#a8cc74', { p: [px, y + 0.68, pz] }); else green.cyl(0.02, 0.05, 0.5, '#9a7b45', { p: [px, y + 0.45, pz], r: [0.5 * ((k % 3) - 1), 0, 0.7] }, 4); } solid.push([x, z, 1.25]); }
  const px = 29.6, pz = 11.6; sun.box(0.34, 2.6, 0.34, '#8a6847', { p: [px, H(px, pz) + 1.2, pz] }).box(0.7, 0.14, 0.7, '#5d4634', { p: [px, H(px, pz) + 2.55, pz] }); for (let i = 0; i < 11; i++) sun.box(0.2, 0.035, 0.03, '#f0e3c4', { p: [px, H(px, pz) + 0.6 + i * 0.15, pz + 0.18], jitter: 0 });
  sun.box(2.2, 0.14, 0.6, '#8a6847', { p: [35, H(35, 12) + 0.62, 12] }).box(0.2, 0.6, 0.5, '#6b4d36', { p: [34.2, H(34, 12) + 0.3, 12] }).box(0.2, 0.6, 0.5, '#6b4d36', { p: [35.8, H(36, 12) + 0.3, 12] });
  // Oda's workplace: blocks of cut stone and a plan.
  for (let i = 0; i < 7; i++) sun.box(1.1, 0.7, 0.8, ['#c9c2b2', '#bcb4a4'][i % 2], { p: [31 + (i % 4) * 1.25, H(32, 26) + 0.3 + Math.floor(i / 4) * 0.72, 28.6 + (i > 3 ? 0.1 : 0)], r: [0, i * 0.05, 0] });
  solid.push([33, 28.6, 2]); keep.push([33, 28.6, 3.5]); sc.add(sun.mesh(), green.mesh()); put('table_medium', 35.8, 27.4, 0.3, 0.7); solid.push([35.8, 27.4, 1.1]); put('barrel_small', 47.6, 14.2, 0, 0.8);

  // ---- Bell yard ----------------------------------------------------------------------------
  const B = AT.bells, yard = new Batch(), bells: World['bells'] = [], hz = [523, 440, 392, 587, 330, 196];
  const prof = [[0.02, 1], [0.2, 0.98], [0.34, 0.86], [0.38, 0.6], [0.42, 0.34], [0.52, 0.12], [0.6, 0], [0.55, 0], [0.4, 0.2], [0.34, 0.6], [0.1, 0.9]].map(([x, y]) => new THREE.Vector2(x, y - 1));
  for (let i = 0; i < 6; i++) {
    const big = i === 5, a = 0.55 + i * 0.62, x = big ? B.x + 1 : B.x - Math.cos(a) * 8.2, z = big ? B.z - 9.3 : B.z + Math.sin(a) * 7, y = H(x, z), s = big ? 1.9 : 1.15 - i * 0.05, top = big ? 4.3 : 2.75, turn = big ? 0 : Math.atan2(B.x - x, B.z - z);
    yard.at(x, y, z, turn); for (const k of [-1, 1]) yard.box(0.2, top + 0.3, 0.2, '#6b4d36', { p: [k * (s * 0.85), top / 2, 0] }).box(0.16, 0.9, 0.16, '#6b4d36', { p: [k * (s * 0.85), 0.35, 0.3], r: [-0.6, 0, 0] }); yard.box(s * 2.2, 0.24, 0.26, '#7a5a3e', { p: [0, top + 0.15, 0] }); yard.at(0, 0, 0);
    const root = new THREE.Group(), bb = new Batch(); bb.add(new THREE.LatheGeometry(prof, 18), big ? '#b98a3c' : ['#c9a04a', '#b9853a', '#d2ab58', '#a97a35', '#c4953f'][i], { s, jitter: 0.05 }).ball(0.12 * s, '#5d4634', { p: [0, -1.02 * s, 0] }); const bm = bb.mesh(); (bm.material as THREE.Material) = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.55 }); root.add(bm); root.position.set(x, y + top, z); root.rotation.y = turn; sc.add(root); solid.push([x, z, big ? 1.5 : 1]);
    let swing = 0, ph = 0; g.tick((dt) => { swing *= Math.exp(-dt * 0.9); ph += dt * 5; bm.rotation.x = Math.sin(ph) * swing; });
    bells.push({ root, ring: (real) => { swing = real ? 0.5 : 0.1; ph = 0; if (real) g.sound.bell(hz[i], big ? 0.34 : 0.22); else g.sound.clonk(); } });
  }
  sc.add(yard.mesh()); put('keg', B.x + 8.6, B.z + 2.4, 1, 0.8); put('box_small', B.x + 8.2, B.z + 4, 0.4, 0.8);

  // ---- The spring, its well and the waterfall -------------------------------------------------
  const Q = AT.spring, well = new THREE.Vector3(Q.x - 1, Q.h, Q.z - 0.5), sp = new Batch();
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; for (let k = 0; k < 2; k++) sp.box(0.86, 0.46, 0.5, ['#b9b5a8', '#a8a498'][(i + k) % 2], { p: [well.x + Math.cos(a + k * 0.22) * 1.75, well.y + 0.24 + k * 0.45, well.z + Math.sin(a + k * 0.22) * 1.75], r: [0, -a - k * 0.22 + Math.PI / 2, 0], jitter: 0.1 }); }
  sp.box(0.26, 3.6, 0.26, '#6b4d36', { p: [well.x - 1.9, well.y + 1.7, well.z] }).box(0.26, 3.6, 0.26, '#6b4d36', { p: [well.x + 1.9, well.y + 1.7, well.z] }).cyl(0.16, 0.16, 4, '#8a6847', { p: [well.x, well.y + 3, well.z], r: [0, 0, Math.PI / 2] }, 8);
  for (const s of [-1, 1]) sp.box(4.9, 0.14, 1.6, '#6d5a48', { p: [well.x, well.y + 3.9, well.z + s * 0.66], r: [s * 0.6, 0, 0], jitter: 0.12 });
  for (let i = 0; i < 9; i++) sp.add(rockGeometry(i + 5), '#9c9d95', { p: [-44.6 + (i % 3) * 0.8, 8 - (i % 3) * 2.6, river(-43) + (i < 5 ? -1 : 1) * (4 + (i % 2))], s: 1.3 + (i % 3) * 0.4 });
  sc.add(sp.mesh()); solid.push([well.x, well.z, 2.5]);
  const dark = new THREE.Mesh(new THREE.CircleGeometry(1.55, 24), new THREE.MeshBasicMaterial({ color: '#1b4d5a' })); dark.rotation.x = -Math.PI / 2; dark.position.set(well.x, well.y + 0.45, well.z); sc.add(dark);
  const bucket = new THREE.Group(), bk = new Batch(); bk.cyl(0.32, 0.25, 0.5, '#8a6847', { p: [0, 0, 0] }, 12).cyl(0.34, 0.34, 0.06, '#4a3526', { p: [0, 0.18, 0] }, 12).cyl(0.025, 0.025, 6, '#d9c9a0', { p: [0, 3.2, 0] }, 5); bucket.add(bk.mesh()); bucket.position.set(well.x, well.y + 1.7, well.z); sc.add(bucket);
  // Rope above the beam would stick out, so it is cut off there.
  bucket.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { const mat = MAT.clone(); mat.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, -1, 0), well.y + 3), new THREE.Plane(new THREE.Vector3(0, 1, 0), -(well.y + 0.46))]; m.material = mat; } }); g.renderer.localClippingEnabled = true;
  const flow = (w: number, l: number, speed: number, foam: number) => new THREE.Mesh(new THREE.PlaneGeometry(w, l, 1, 1), new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { time: g.share.uniforms.time, sky: { value: g.sky.c.horizon }, sea: { value: g.sky.c.sea }, sunP: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec2 vUv; uniform float time; uniform vec3 sky, sea; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); } float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      void main(){ float s = n(vec2(vUv.x*14., vUv.y*3. + time*${speed.toFixed(1)}))*.6 + n(vec2(vUv.x*34., vUv.y*7. + time*${(speed * 1.6).toFixed(1)}))*.4; float e = smoothstep(0.,.12,vUv.x)*smoothstep(1.,.88,vUv.x); vec3 c = mix(sea, sky*1.1, smoothstep(${(1 - foam).toFixed(2)}, 1., s + .25)); gl_FragColor = vec4(c, e*.92);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` }));
  const fall = flow(6, 10.4, 2.6, 0.75); fall.position.set(-42.7, 4.2, river(-43)); fall.rotation.set(0, Math.PI / 2, 0); fall.rotation.order = 'YXZ'; fall.rotation.x = -0.32; sc.add(fall);
  const brook = flow(3, 16, 0.8, 0.35); brook.rotation.order = 'YXZ'; brook.rotation.set(-Math.PI / 2, -Math.PI / 2, 0); brook.position.set(-52.2, 9.12, river(-50)); sc.add(brook);

  // ---- Mill -------------------------------------------------------------------------------------
  const mh = house(-20, -17.4, 0, 8, 5.4, cool[1], '#dcd9cc', 3.6, false), mb = new Batch(); mb.box(1.3, 2.2, 0.16, '#4a3526', { p: [-18.4, mh + 1.85, -20.15] }).box(0.9, 0.9, 0.14, '#33484f', { p: [-21.6, mh + 2.5, -20.15] }).cyl(0.22, 0.22, 4.4, '#5d4634', { p: [WHEEL.x, WHEEL.y, WHEEL.z - 1.2], r: [Math.PI / 2, 0, 0] }, 8);
  for (let i = 0; i < 6; i++) mb.add(rockGeometry(i + 3), '#e2d7bd', { p: [-24.6 + (i % 3) * 0.95, H(-24, -21) + 0.35 + Math.floor(i / 3) * 0.55, -21.4], s: [0.55, 0.42, 0.42], jitter: 0.05 }); sc.add(mb.mesh()); solid.push([-23.7, -21.4, 1.6]);
  const wheel = Object.assign(new THREE.Group(), { spin: 0 }), wb = new Batch(); for (const s of [-0.55, 0.55]) { const ring = new THREE.TorusGeometry(2.7, 0.12, 5, 26); wb.add(ring, '#6b4d36', { p: [0, 0, s] }); for (let k = 0; k < 4; k++) wb.box(5.3, 0.16, 0.12, '#7a5a3e', { p: [0, 0, s], r: [0, 0, (k * Math.PI) / 4] }); }
  for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2; wb.box(0.75, 0.08, 1.4, '#8a6847', { p: [Math.cos(a) * 2.7, Math.sin(a) * 2.7, 0], r: [0, 0, a], jitter: 0.12 }); } wheel.add(wb.mesh()); wheel.position.set(WHEEL.x, WHEEL.y, WHEEL.z); sc.add(wheel); g.tick((dt) => { wheel.rotation.z += wheel.spin * dt; });
  const thing = (x: number, z: number, make: (b: Batch) => void) => { const b = new Batch(), o = new THREE.Group(); make(b); o.add(b.mesh()); o.position.set(x, H(x, z), z); sc.add(o); return o; };
  const props = { beam: thing(-6.6, -33, (b) => b.box(3.4, 0.3, 0.36, '#a9835a', { p: [0, 0.2, 0], jitter: 0.1 })), rope: thing(-12.4, -22.6, (b) => { for (let i = 0; i < 4; i++) b.add(new THREE.TorusGeometry(0.42 - i * 0.03, 0.06, 5, 14), '#d9c9a0', { p: [0, 0.08 + i * 0.09, 0], r: [Math.PI / 2, 0, i] }); }), barrel: g.models.prop('barrel_large', -22.6, H(-22.6, -33.5), -33.5, 0.4, 0.7) };
  sc.add(props.barrel); put('crates_stacked', -4.4, -26, 0.7, 0.75); solid.push([-4.4, -26, 1.3]);

  // ---- The last house: a door that opens a little at a time ---------------------------------------
  const E = AT.house, ey = house(E.x, E.z - 8, 0, 7, 5.4, cool[2], '#cfd4d2', 3, false), ez = E.z - 8 + 2.78, eb = new Batch();
  eb.box(0.2, 2.4, 0.3, '#5d4634', { p: [E.x - 0.72, ey + 1.9, ez] }).box(0.2, 2.4, 0.3, '#5d4634', { p: [E.x + 0.72, ey + 1.9, ez] }).box(1.7, 0.22, 0.34, '#5d4634', { p: [E.x, ey + 3.1, ez] }).box(1.9, 0.34, 1.1, '#9a948a', { p: [E.x, ey + 0.55, ez + 0.4] }).box(1.9, 0.3, 0.8, '#8f897f', { p: [E.x, ey + 0.2, ez + 1.1] });
  eb.box(0.9, 0.85, 0.12, '#24343a', { p: [E.x + 2.3, ey + 2.3, ez] }).box(0.1, 1.1, 0.1, '#5d4634', { p: [E.x - 1.7, ey + 2.6, ez + 0.1] }).box(3.6, 0.5, 0.9, '#6b5a48', { p: [E.x - 5.6, H(E.x - 5.6, E.z - 5) + 0.3, E.z - 5], r: [0, 0.3, 0.1] }); sc.add(eb.mesh());
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 2.25), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb95c').multiplyScalar(1.5) })); glow.position.set(E.x, ey + 1.9, ez + 0.02); sc.add(glow);
  const door = new THREE.Group(), dbm = new Batch(); for (let k = 0; k < 4; k++) dbm.box(0.31, 2.24, 0.1, '#54707c', { p: [0.16 + k * 0.315, 0, 0], jitter: 0.12 }); dbm.box(1.2, 0.14, 0.14, '#2f3f46', { p: [0.63, 0.7, 0.03] }).box(1.2, 0.14, 0.14, '#2f3f46', { p: [0.63, -0.7, 0.03] }).ball(0.07, '#d8ab4a', { p: [1.1, -0.05, 0.12] }); door.add(dbm.mesh()); door.position.set(E.x - 0.63, ey + 1.9, ez + 0.1); sc.add(door);
  t.floors.push((x, z, h) => (Math.abs(x - E.x) < 1 && z < ez + 1.6 && z > ez - 1 ? Math.max(h, ey + (z < ez + 0.95 ? 0.72 : 0.35)) : h));

  // ---- The bridge ---------------------------------------------------------------------------------
  const stones: THREE.Mesh[] = [], wedge = (i: number) => {
    const inner = 2 * (RAD + 0.02) * Math.tan(STEP / 2) - 0.03, outer = 2 * (RAD + THICK) * Math.tan(STEP / 2) - 0.03, geo = new THREE.BoxGeometry(WIDE, THICK, 1, 3, 1, 1), p = geo.attributes.position;
    for (let k = 0; k < p.count; k++) p.setZ(k, Math.sign(p.getZ(k)) * (p.getY(k) > 0 ? outer : inner) / 2); const b = new Batch(); b.add(geo, i === KEY ? '#e0a94e' : ['#cbc4b4', '#bdb5a5', '#d2cbbc'][i % 3], { jitter: 0.1 }); return b.mesh();
  };
  const seat = (i: number) => { const a = (i - KEY) * STEP, R = RAD + THICK / 2; return { a, p: new THREE.Vector3(BRIDGE, CY + Math.cos(a) * R, Math.sin(a) * R) }; };
  for (let i = 0; i < STONES; i++) { const m = wedge(i), { a, p } = seat(i); m.position.copy(p); m.rotation.x = a; m.visible = false; sc.add(m); stones.push(m); }
  const at = (side: 1 | -1, n: number) => (side > 0 ? STONES - 1 - n : n);
  const ab = new Batch(); for (const s of [-1, 1]) for (let k = 0; k < 6; k++) ab.box(WIDE + 1 - k * 0.12, 0.92, 2.6 - k * 0.14, ['#b7b0a1', '#aaa394'][k % 2], { p: [BRIDGE, -1.9 + k * 0.92, s * (9.55 + k * 0.08)], jitter: 0.08 }); sc.add(ab.mesh());
  const frame = new THREE.Group(), fb = new Batch(); for (const x of [-2.2, 0, 2.2]) { for (let k = 0; k < 10; k++) { const a = ((k + 0.5) / 10 - 0.5) * STEP * STONES, R = RAD - 0.26; fb.box(0.3, 0.36, (STEP * STONES * R) / 10 + 0.1, '#a9835a', { p: [BRIDGE + x, CY + Math.cos(a) * R, Math.sin(a) * R], r: [a, 0, 0], jitter: 0.12 }); }
    for (const z of [-5, -1.7, 1.7, 5]) { const top = CY + Math.sqrt((RAD - 0.4) ** 2 - z * z); fb.box(0.24, top + 3.2, 0.24, '#8a6847', { p: [BRIDGE + x, (top - 3.2) / 2, z] }); } fb.box(0.18, 0.18, 6.4, '#8a6847', { p: [BRIDGE + x, 1.3, 0], r: [0.28, 0, 0] }); }
  for (let k = 0; k < 13; k++) { const a = ((k + 0.5) / 13 - 0.5) * STEP * STONES, R = RAD - 0.06; fb.box(5.4, 0.08, 0.34, '#c0a075', { p: [BRIDGE, CY + Math.cos(a) * R, Math.sin(a) * R], r: [a, 0, 0], jitter: 0.12 }); } frame.add(fb.mesh()); sc.add(frame);
  const done = new THREE.Group(), side = new THREE.Shape(); side.moveTo(-11, 3); for (let k = 0; k <= 22; k++) side.lineTo(-11 + k, deck(-11 + k) - 0.06); side.lineTo(11, 3); side.lineTo(HALF + 1.1, 0); for (let k = 0; k <= 20; k++) { const a = (0.5 - k / 20) * STEP * STONES, R = RAD + THICK - 0.05; side.lineTo(Math.sin(a) * R, CY + Math.cos(a) * R); } side.lineTo(-HALF - 1.1, 0);
  const db = new Batch(); db.add(new THREE.ExtrudeGeometry(side, { depth: WIDE - 0.2, bevelEnabled: false }), '#c2bbab', { p: [BRIDGE + WIDE / 2 - 0.1, 0, 0], r: [0, -Math.PI / 2, 0], jitter: 0.07 });
  for (let k = -10; k < 11; k++) { const y = (deck(k) + deck(k + 1)) / 2, sl = Math.atan2(deck(k) - deck(k + 1), 1); db.box(WIDE - 0.5, 0.12, 1, ['#b0a898', '#a59d8d', '#b9b1a1'][(k + 30) % 3], { p: [BRIDGE, y, k + 0.5], r: [sl, 0, 0], jitter: 0.12 }); for (const s of [-1, 1]) db.box(0.36, 0.8, 1.04, ['#cbc4b4', '#c0b8a8'][(k + 30) % 2], { p: [BRIDGE + s * (WIDE / 2 - 0.1), y + 0.36, k + 0.5], r: [sl, 0, 0], jitter: 0.08 }).box(0.5, 0.14, 1.04, '#d6cfc0', { p: [BRIDGE + s * (WIDE / 2 - 0.1), y + 0.82, k + 0.5], r: [sl, 0, 0] }); }
  const lanterns: Flame[] = []; for (const z of [-8, -3, 3, 8]) for (const s of [-1, 1]) { const x = BRIDGE + s * (WIDE / 2 - 0.1), y = deck(z) + 0.8; db.cyl(0.05, 0.07, 1.5, '#4a3526', { p: [x, y + 0.75, z] }, 6).box(0.36, 0.06, 0.36, '#4a3526', { p: [x, y + 1.95, z] }).box(0.3, 0.06, 0.3, '#4a3526', { p: [x, y + 1.5, z] }); const f = new Flame(g, 0.5, Math.abs(z) === 3 ? 9 : 0, 9); f.position.set(x, y + 1.52, z); f.power = 0; done.add(f); lanterns.push(f); }
  done.add(db.mesh()); done.visible = false; sc.add(done);
  const bridge: Bridge = {
    done: false, frame, key: stones[KEY], lanterns, stone: (s, n) => stones[at(s, n)], slot: (s, n) => seat(at(s, n)).p.clone(),
    set: (n) => stones.forEach((m, i) => { m.visible = i === KEY ? n > KEY : Math.min(i, STONES - 1 - i) < n; }),
    finish: () => { bridge.done = true; bridge.set(9); done.visible = true; frame.visible = false; lanterns.forEach((f) => { f.power = 1; }); },
  };
  t.floors.push((x, z, h) => (bridge.done && Math.abs(x - BRIDGE) < WIDE / 2 && Math.abs(z) < 11 ? Math.max(h, deck(z) + 0.05) : h));

  // ---- A long table for the last evening ------------------------------------------------------------
  const table = new THREE.Group(), tb = new Batch(); for (let k = 0; k < 6; k++) { const z = -3.75 + k * 1.5, y = deck(z); tb.box(1.15, 0.1, 1.54, k % 2 ? '#e4dccb' : '#ddd3bf', { p: [0, y + 0.98, z], jitter: 0.03 }).box(1.1, 0.5, 0.05, '#c9bfa9', { p: [0, y + 0.72, z - 0.7] }).box(0.12, 0.9, 0.12, '#6b4d36', { p: [0.4, y + 0.48, z] }).box(0.12, 0.9, 0.12, '#6b4d36', { p: [-0.4, y + 0.48, z] });
    tb.add(rockGeometry(k), '#c98a4a', { p: [k % 2 ? 0.2 : -0.22, y + 1.14, z + 0.2], s: [0.26, 0.16, 0.2] }).ball(0.1, '#b8402f', { p: [-0.1, y + 1.12, z - 0.4] }).ball(0.1, '#d9a441', { p: [0.12, y + 1.12, z - 0.45] }).cyl(0.09, 0.08, 0.2, '#7f97a0', { p: [0.38, y + 1.12, z - 0.1] }, 8); } table.add(tb.mesh()); table.position.x = BRIDGE; table.visible = false; sc.add(table);

  // ---- Poles across the way --------------------------------------------------------------------------
  const bars = BARS.map(([x, z]) => {
    const i = t.samples.findIndex((s) => Math.hypot(s.x - x, s.z - z) < 0.5), a = t.samples[i - 1], b = t.samples[i + 1], grp = new THREE.Group(), pb = new Batch(); for (const s of [-1, 1]) pb.cyl(0.16, 0.2, 1.7, '#6b4d36', { p: [s * 3, 0.7, 0] }, 7).ball(0.2, '#8a6847', { p: [s * 3, 1.6, 0] }); grp.add(pb.mesh());
    const arm = new THREE.Group(), lb = new Batch(); for (let k = 0; k < 6; k++) lb.cyl(0.09, 0.09, 1.05, k % 2 ? '#ece6da' : '#b9503a', { p: [0.55 + k * 1.02, 0, 0], r: [0, 0, Math.PI / 2] }, 7); arm.add(lb.mesh()); arm.position.set(-3, 1.2, 0.2); grp.add(arm); grp.position.set(x, H(x, z), z); grp.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); sc.add(grp); keep.push([x, z, 4]);
    return { open: (instant = false) => { const k = (v: number) => { arm.rotation.z = v * 1.35; }; if (instant) k(1); else { g.sound.whoosh(); void g.tween(1.6, k); } } };
  });

  t.blockers.push((p) => {
    for (const [x, z, R] of solid) { const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz); if (d < R && d > 0.001) { p.x = x + (dx / d) * R; p.z = z + (dz / d) * R; } }
    if (bridge.done && Math.abs(p.z) < 9.5 && Math.abs(p.x - BRIDGE) < 6) { p.x = clamp(p.x, BRIDGE - 2.3, BRIDGE + 2.3); if (table.visible && Math.abs(p.z) < 5.2 && Math.abs(p.x - BRIDGE) < 1) p.z = Math.sign(p.z) * 5.2; }
    else if (!bridge.done && Math.abs(p.x - BRIDGE) < 5 && Math.abs(p.z) < 11.4) p.z = Math.sign(p.z || 1) * 11.4;
  });
  const near = (x: number, z: number, k = 0) => keep.some(([a, b, R]) => Math.hypot(x - a, z - b) < R + k);
  const avoid = (x: number, z: number) => Object.values(AT).some((s) => Math.hypot(x - s.x, z - s.z) < s.r - 0.4) || near(x, z) || (x > 34 && x < 98 && Math.abs(z) < 16) || Math.abs(z - river(x)) < 8.5 && x > -62 || t.offRoute(x, z) < 1.4 && noise(x, z) > 2;
  plant(sc, t, g.share, g.lite ? 0.45 : 1, avoid, (x, z) => near(x, z, -0.6) || solid.some(([a, b, R]) => Math.hypot(x - a, z - b) < R + 0.2) || fbm(x * 0.2, z * 0.2) < 0.4,
    { tall: poplar('#e0b23f'), round: [tree(3, ['#cf7a34', '#d9963c', '#b95a2c'], '#6e5a48'), tree(11, ['#8fa24a', '#b3a648', '#a3a94e'], '#6e5a48')], bushes: [bush('#7c9148', '#c9402f'), bush('#8a8f4f', '#d9a441')], blade: ['#68803a', '#c2b45c'] });
  return { bridge, bars, lamp: oilLamp(g), bells, bucket, wheel, door, glow, props, table, well };
}
