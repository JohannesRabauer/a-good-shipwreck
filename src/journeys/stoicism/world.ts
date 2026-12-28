import * as THREE from 'three';
import { Batch, MAT, rockGeometry } from '../../engine/build';
import type { Look } from '../../engine/character';
import { Flame, rain } from '../../engine/effects';
import { plant } from '../../engine/flora';
import type { Game } from '../../engine/game';
import { noise, rng, smooth } from '../../engine/math';
import type { Mood } from '../../engine/sky';
import type { RoutePoint, Site, TerrainSpec } from '../../engine/terrain';

/** Where each scene takes place. */
export const AT = {
  beach: { x: 0, z: 71, h: 2.4, r: 14 }, terrace: { x: -54, z: 32, h: 9.5, r: 12 }, garden: { x: -40, z: -22, h: 13.5, r: 14 },
  hollow: { x: 4, z: 2, h: 10.5, r: 14 }, theatre: { x: 55, z: 4, h: 16.5, r: 13 }, summit: { x: 20, z: -56, h: 25, r: 12 },
} satisfies Record<string, Site>;
const P = (x: number, z: number, h: number, need: number, r = 3.4): RoutePoint => ({ x, z, h, r, need });
const S = (s: Site, need: number): RoutePoint => ({ ...s, need });

/** The path broke here. The trench runs across the route between two points. */
export const GAP = { x: 44.5, z: -38, dx: -0.81, dz: -0.585, half: 2.3 };
export const alongGap = (x: number, z: number) => (x - GAP.x) * GAP.dx + (z - GAP.z) * GAP.dz;

export const SPEC: TerrainSpec = {
  route: [S(AT.beach, 0), P(-14, 57, 3.8, 1), P(-28, 55, 5.6, 1), P(-41, 46, 8, 1), S(AT.terrace, 1), P(-61, 14, 11, 2), P(-55, -4, 12.6, 2), S(AT.garden, 2),
    P(-22, -29, 13, 3), P(-8, -16, 11.6, 3), S(AT.hollow, 3), P(22, 12, 12, 4), P(38, 16, 14.6, 4), S(AT.theatre, 4), P(62, -14, 18.6, 5), P(53, -32, 21, 5), P(36, -44, 22.6, 5), S(AT.summit, 5)],
  sites: [AT.terrace, AT.garden, AT.hollow, AT.theatre, AT.summit], islandRadius: 91, beach: { x: 0, z: 74, r: 15, waterline: 82 },
  carve: (x, z, h) => {
    const a = Math.abs(alongGap(x, z)), across = Math.abs((x - GAP.x) * -GAP.dz + (z - GAP.z) * GAP.dx);
    return h - 6.5 * smooth(GAP.half + 0.9, GAP.half - 0.5, a) * smooth(16, 9, across);
  },
  tint: (x, z, c) => {
    const near = (s: Site, col: string, k: number, reach: number) => c.lerp(new THREE.Color(col), k * (1 - smooth(s.r, s.r + reach, Math.hypot(x - s.x, z - s.z))));
    near(AT.garden, '#6f9a4a', 0.7, 14); near(AT.hollow, '#55694a', 0.75, 14); near(AT.summit, '#8c8f72', 0.5, 12);
  },
};

export const MOODS: Record<string, Mood> = {
  dawn: { top: '#3d5f95', horizon: '#f2b99a', sun: '#ffc08a', sunDir: [0.75, 0.3, 0.55], sunPower: 2.6, ambientSky: '#b9c4e6', ambientGround: '#9a7a68', ambient: 1.5, fog: 0.0055, stars: 0.15, clouds: 0.7, sea: '#4f8f9c', seaDeep: '#1d4a66', rain: 0 },
  morning: { top: '#2b77b8', horizon: '#cfe4ea', sun: '#fff0d2', sunDir: [0.65, 0.75, 0.3], sunPower: 3.3, ambientSky: '#cfe2f5', ambientGround: '#a8946a', ambient: 1.4, fog: 0.004, stars: 0, clouds: 0.45, sea: '#3aa3ab', seaDeep: '#155478', rain: 0 },
  feast: { top: '#4d79b0', horizon: '#f6cf8e', sun: '#ffc871', sunDir: [-0.72, 0.4, 0.35], sunPower: 3.3, ambientSky: '#d6cfe0', ambientGround: '#a57f52', ambient: 1.35, fog: 0.0055, stars: 0, clouds: 0.55, sea: '#4a94a0', seaDeep: '#1f4a6c', rain: 0 },
  fog: { top: '#4a4a68', horizon: '#83809a', sun: '#c9b3c9', sunDir: [-0.6, 0.35, -0.3], sunPower: 0.7, ambientSky: '#8f8eb0', ambientGround: '#4c4a58', ambient: 1.35, fog: 0.05, stars: 0, clouds: 0.9, sea: '#4b5f74', seaDeep: '#2a3650', rain: 0 },
  night: { top: '#0a1338', horizon: '#39476b', sun: '#b9c8f2', sunDir: [0.35, 0.6, -0.55], sunPower: 1.15, ambientSky: '#7480a8', ambientGround: '#3a3648', ambient: 1.35, fog: 0.006, stars: 1, clouds: 0.25, sea: '#1f3c66', seaDeep: '#0b1838', rain: 0 },
  storm: { top: '#10141f', horizon: '#38445a', sun: '#8fa4c8', sunDir: [0.4, 0.7, -0.2], sunPower: 0.7, ambientSky: '#62708f', ambientGround: '#2d3040', ambient: 1.35, fog: 0.0095, stars: 0, clouds: 1.4, sea: '#263c50', seaDeep: '#0d1a2a', rain: 1 },
  newday: { top: '#4a86c4', horizon: '#ffd9b0', sun: '#ffd9a0', sunDir: [0.75, 0.38, 0.5], sunPower: 3.1, ambientSky: '#cfd8f2', ambientGround: '#a88a70', ambient: 1.5, fog: 0.004, stars: 0, clouds: 0.5, sea: '#56a6ae', seaDeep: '#1c5276', rain: 0 },
};

export const LOOKS = {
  you: { head: 'rogue', skin: '#dfa277', hair: '#3f2a20', tunic: '#e2d8c3', drape: '#6d1f55', trim: '#d9a441', scale: 0.98 },
  zeno: { head: 'barbarian', skin: '#c98d63', hair: '#e8e3da', tunic: '#cfc5b2', drape: '#5d6a74', trim: '#8f9aa0' },
  timon: { head: 'knight', skin: '#d99b70', hair: '#7a4b2a', tunic: '#4d7f8c', trim: '#dfe5e0' },
  epictetus: { head: 'barbarian', skin: '#d8a27a', hair: '#6a5442', tunic: '#a8744a', drape: '#c9b48c', trim: '#7d5434', scale: 0.96, staff: true },
  seneca: { head: 'knight', skin: '#e9b792', hair: '#c9c5bd', tunic: '#f0eadc', drape: '#8c2f3f', trim: '#e0b450', girth: 1.22 },
  marcus: { head: 'mage', skin: '#e3ab83', hair: '#6b4a32', tunic: '#e9e2d2', drape: '#4b2a5e', trim: '#d8ab4a', beard: 'long', curls: true, scale: 1.03 },
  hierocles: { head: 'mage', skin: '#b87a52', hair: '#5a5652', tunic: '#dcd3bf', drape: '#2f5a78', trim: '#e6c26a', beard: 'short' },
  crispus: { head: 'knight', skin: '#f0c09c', hair: '#c98a3c', tunic: '#e7b94f', drape: '#d2688a', trim: '#fff0c8', girth: 1.1 },
  drusa: { head: 'rogue', skin: '#eebb98', hair: '#1f1a20', tunic: '#a8385c', drape: '#33222f', trim: '#e6c26a', bun: true, scale: 0.94 },
  gallus: { head: 'mage', skin: '#d99a6e', hair: '#8a3b22', tunic: '#c65a32', trim: '#f0d9a0', girth: 1.08 },
  attia: { head: 'rogue', skin: '#a86c48', hair: '#2c1f1c', tunic: '#5f8f6a', drape: '#e8dcc0', trim: '#3d6b50', bun: true, scale: 0.95 },
  demetrius: { head: 'barbarian', skin: '#b97f58', hair: '#8f8578', tunic: '#8a7a64', scale: 0.97, girth: 0.9 },
  nikias: { head: 'mage', skin: '#c78a62', hair: '#241c1a', tunic: '#3d5a94', drape: '#c9c2d6', trim: '#d8ab4a', beard: 'short' },
  tanit: { head: 'rogue', skin: '#8a5636', hair: '#17120f', tunic: '#d98f3c', trim: '#6b2f1c', scale: 0.93 },
  kleio: { head: 'rogue', skin: '#edbd9b', hair: '#b5793a', tunic: '#7fa3ad', drape: '#e8e0cc', trim: '#3f6a78', scale: 0.95 },
} satisfies Record<string, Look>;

export function amphora(b: Batch, x: number, y: number, z: number, s = 1, color = '#b5673f', tilt = 0) {
  const prof = [[0, 0], [0.09, 0.02], [0.24, 0.3], [0.31, 0.58], [0.27, 0.82], [0.12, 0.98], [0.1, 1.18], [0.16, 1.24], [0.1, 1.24]].map(([r, h]) => new THREE.Vector2(r, h));
  const place = { p: [x, y, z] as [number, number, number], r: [0, 0, tilt] as [number, number, number], s };
  b.add(new THREE.LatheGeometry(prof, 10), color, place);
  const lathe = new THREE.TorusGeometry(0.15, 0.028, 5, 8, Math.PI); lathe.rotateZ(-Math.PI / 2);
  const l = lathe.clone().translate(0.14, 0.98, 0), r = lathe.clone().rotateY(Math.PI).translate(-0.14, 0.98, 0);
  b.add(l, color, place); b.add(r, color, place);
}

export interface World {
  gates: { open: (instant?: boolean) => void }[]; ship: THREE.Group; boulders: THREE.Mesh[]; beacon: Flame;
  campfire: Flame; target: THREE.Group; rings: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>[]; mast: THREE.Group; cargo: Record<'chest' | 'jar' | 'letters', THREE.Object3D>; plinth: THREE.Vector3; lamp: Flame; ribbons: THREE.Mesh[];
  /** 0 is a calm sea, 1 a storm. */
  setStorm: (k: number) => void; setDye: (k: number) => void;
}

export function buildWorld(g: Game): World {
  const t = g.terrain, sc = g.scene, H = (x: number, z: number) => t.height(x, z), prop = g.models.prop.bind(g.models);
  const put = (name: string, x: number, z: number, turn = 0, s = 1, dy = 0) => { const o = prop(name, x, H(x, z) + dy, z, turn, s); sc.add(o); return o; };

  // ---- Beach: the wreck -------------------------------------------------------------
  const wreck = new Batch(), r = rng(3), wood = ['#7a5a3e', '#8a6847', '#6b4d36'];
  const L = 7.5, hull = (s: number, a: number) => { const w = 2.3 * Math.pow(Math.max(0, 1 - s * s), 0.55); return new THREE.Vector3(s * L, -Math.sin(a) * w * 0.95 + s * s * 1.1, Math.cos(a) * w); };
  const strut = (a: THREE.Vector3, b: THREE.Vector3, w: number, h: number, c: string) => {
    const d = b.clone().sub(a), g2 = new THREE.BoxGeometry(w, h, d.length() + 0.06);
    g2.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.normalize())); wreck.add(g2, c, { p: a.clone().add(b).multiplyScalar(0.5).toArray() as [number, number, number], jitter: 0.14 });
  };
  for (let i = -8; i <= 8; i++) for (let k = 0; k < 8; k++) if (i < 3 || r() < 0.75) strut(hull(i / 9, (k / 8) * Math.PI), hull(i / 9, ((k + 1) / 8) * Math.PI), 0.16, 0.16, '#54402f');
  for (let k = 0; k <= 11; k++) for (let i = -9; i < 9; i++) { if (r() < (i > 1 ? 0.62 : k < 3 ? 0.4 : 0.1)) continue; const a = (k / 11) * Math.PI; strut(hull(i / 9, a), hull((i + 1) / 9, a), 0.09, 0.42, wood[(k + i + 20) % 3]); }
  const w = wreck.mesh(); w.position.set(10.5, 0.7, 82.5); w.rotation.set(0.42, 0.55, 0.1); sc.add(w);
  const deck = new Batch(), sailG = new THREE.PlaneGeometry(4.6, 3.4, 12, 9), sp = sailG.attributes.position;
  for (let i = 0; i < sp.count; i++) sp.setXYZ(i, sp.getX(i), 0.12 + noise(sp.getX(i) * 1.1, sp.getY(i) * 1.1) * 0.5, sp.getY(i) + (Math.abs(sp.getY(i)) > 1.6 ? noise(sp.getX(i) * 3, 1) * 0.8 : 0));
  deck.add(sailG, '#7a2560', { p: [8.2, 1.15, 74.4], r: [0.13, 0.4, 0], jitter: 0.12 }); 
  const sail = deck.mesh(); (sail.material as THREE.Material) = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide, roughness: 1 }); sc.add(sail);
  put('barrel_large', -12.2, 74.5, 0.4, 0.75); put('crates_stacked', 11.5, 73.5, 0.8, 0.7); put('box_small', -11, 72.6, 1.1, 0.8);
  const jars = new Batch(); for (const [x, z, s, tilt] of [[4.5, 78.6, 1, 1.4], [-3.2, 79.2, 0.9, -1.5], [12.6, 71.2, 1, 0.1], [13.1, 71.9, 0.9, 0]]) amphora(jars, x, H(x, z) + (Math.abs(tilt) > 1 ? 0.25 : 0), z, s, '#b5673f', tilt); sc.add(jars.mesh());
  const mastB = new Batch(); mastB.cyl(0.15, 0.2, 6.2, '#7d5d40', { r: [0, 0, Math.PI / 2] }, 8).cyl(0.07, 0.07, 2.6, '#6b4d36', { r: [Math.PI / 2, 0, 0], p: [1.4, 0.15, 0] }, 6);
  const mast = new THREE.Group(); mast.add(mastB.mesh()); mast.position.set(-6.4, H(-6.4, 79.2) + 0.62, 79.2); mast.rotation.y = 0.35; sc.add(mast);
  const jar = new THREE.Group(); { const b = new Batch(); amphora(b, 0, 0, 0, 1.05, '#8d3b68'); jar.add(b.mesh()); } jar.position.set(1.8, H(1.8, 80), 80); jar.rotation.z = 0.35;
  const letters = new THREE.Group(); { const b = new Batch(); b.box(0.75, 0.5, 0.3, '#8a5a34', { p: [0, 0.28, 0] }).box(0.8, 0.12, 0.34, '#6b4226', { p: [0, 0.55, 0] }); for (let i = 0; i < 3; i++) b.cyl(0.06, 0.06, 0.6, '#efe4c4', { p: [-0.2 + i * 0.2, 0.68, 0], r: [0.4, 0, 0.3 * i] }, 7); letters.add(b.mesh()); } letters.position.set(-1.6, H(-1.6, 78.3), 78.3);
  sc.add(jar, letters); const chest = put('chest_gold', 5.6, 79, 2.6, 0.7);
  const camp = new Batch(), cx = -5, cz = 65.5, cy = H(cx, cz); for (let i = 0; i < 9; i++) camp.add(rockGeometry(i), '#8f8478', { p: [cx + Math.cos(i * 0.7) * 0.75, cy + 0.1, cz + Math.sin(i * 0.7) * 0.75], s: 0.24 });
  for (let i = 0; i < 4; i++) camp.cyl(0.07, 0.08, 1.1, '#5a4232', { p: [cx, cy + 0.18, cz], r: [Math.PI / 2 - 0.25, i * 0.8, 0] }, 6);
  camp.box(2.6, 0.12, 1.5, '#9a7a4e', { p: [cx - 2.2, cy + 0.08, cz - 1.2], r: [0, 0.4, 0] }); sc.add(camp.mesh());
  const campfire = new Flame(g, 1.5, 14, 11); campfire.position.set(cx, cy + 0.15, cz); sc.add(campfire);

  // ---- Terrace: hut, wall and a target out over the sea ------------------------------
  const T = AT.terrace, ty = T.h, ter = new Batch();
  ter.at(T.x + 3.5, ty, T.z - 9.6, 0.25).box(5, 2.6, 3.4, '#d5c9b2', { p: [0, 1.3, 0] }).box(1, 1.9, 0.1, '#4b3a2c', { p: [-0.6, 0.95, 1.72] }).box(0.7, 0.6, 0.1, '#4b3a2c', { p: [1.3, 1.6, 1.72] })
    .box(5.7, 0.16, 2.3, '#b5653f', { p: [0, 2.95, 1.02], r: [0.38, 0, 0] }).box(5.7, 0.16, 2.3, '#a85b39', { p: [0, 2.95, -1.02], r: [-0.38, 0, 0] });
  ter.at(0, 0, 0); for (let i = 0; i < 15; i++) { const a = Math.PI - 0.85 + i * 0.122, x = T.x + Math.cos(a) * 12.4, z = T.z + Math.sin(a) * 12.4; ter.box(1.5, 0.8, 0.55, '#cfc4b0', { p: [x, H(x, z) + 0.35, z], r: [0, -a + Math.PI / 2, 0], jitter: 0.12 }); }
  ter.box(2.6, 0.4, 0.7, '#c9bda8', { p: [T.x + 1, ty + 0.3, T.z + 6.8], r: [0, 0.2, 0] }); sc.add(ter.mesh());
  put('quiver', T.x - 3.6, T.z - 2.2, 0, 1.1, 0.2); put('stool', T.x + 1.4, T.z - 7.2, 0, 0.8); put('candle_lit', T.x + 1.4, T.z - 7.2, 0, 0.8, 0.62); put('keg', T.x + 7, T.z - 6, 1, 0.7);
  const target = new THREE.Group(); { const b = new Batch(); b.cyl(1.7, 3, 26, '#b3a896', { p: [0, -15.6, 0] }, 9); ['#e9dfc8', '#7a2560', '#e9dfc8', '#7a2560', '#e2a63a'].forEach((c, i) => b.cyl(2.3 - i * 0.48, 2.3 - i * 0.48, 0.34 + i * 0.04, c, { r: [Math.PI / 2, 0, 0], jitter: 0.03 }, 28)); b.cyl(0.1, 0.12, 3, '#6b4d36', { p: [1.2, -1.6, -0.5], r: [0.3, 0, 0] }).cyl(0.1, 0.12, 3, '#6b4d36', { p: [-1.2, -1.6, -0.5], r: [0.3, 0, 0] }); target.add(b.mesh()); }
  target.position.set(T.x - 22, ty + 2.3, T.z + 1); target.rotation.y = Math.PI / 2; sc.add(target);
  const ribbons: THREE.Mesh[] = []; for (const [x, z] of [[T.x - 10.5, T.z - 5], [T.x - 10.5, T.z + 7], [T.x - 19.4, T.z + 4.2]]) {
    const y = x < T.x - 15 ? ty : H(x, z), pole = new Batch(); pole.cyl(0.06, 0.08, 4, '#6b4d36', { p: [x, y + 2, z] }, 6); if (x < T.x - 15) pole.cyl(0.06, 0.08, 10, '#6b4d36', { p: [x, y - 4, z] }, 6); sc.add(pole.mesh());
    const f = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.35, 12, 1).translate(1.1, 0, 0), new THREE.MeshStandardMaterial({ color: '#8c2a6a', side: THREE.DoubleSide, roughness: 1 })); f.position.set(x, y + 3.8, z); f.castShadow = true; sc.add(f); ribbons.push(f);
  }

  // ---- Garden: pergola and supper table ------------------------------------------------
  const G = AT.garden, gy = G.h, gar = new Batch(); gar.cyl(6.6, 6.8, 0.24, '#d9cfbb', { p: [G.x, gy + 0.02, G.z] }, 40).cyl(5.7, 5.7, 0.05, '#c3a98a', { p: [G.x, gy + 0.15, G.z] }, 40);
  const vine = new Batch(), vr = rng(8);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.39, x = G.x + Math.cos(a) * 6.1, z = G.z + Math.sin(a) * 6.1; gar.column(x, z, 3.4, '#ece5d6', gy + 0.1);
    const a2 = a + Math.PI / 4, mx = G.x + (Math.cos(a) + Math.cos(a2)) * 3.05, mz = G.z + (Math.sin(a) + Math.sin(a2)) * 3.05; gar.box(4.9, 0.24, 0.34, '#7a5a3e', { p: [mx, gy + 4.35, mz], r: [0, -(a + a2) / 2 + Math.PI / 2, 0] });
    if (i < 4) gar.box(12.4, 0.14, 0.18, '#86654a', { p: [G.x, gy + 4.55 + i * 0.05, G.z], r: [0, a, 0] });
    for (let k = 0; k < 7; k++) { const u = vr(), x2 = G.x + (Math.cos(a) * (1 - u) + Math.cos(a2) * u) * 6.1, z2 = G.z + (Math.sin(a) * (1 - u) + Math.sin(a2) * u) * 6.1; vine.add(rockGeometry(k + i), ['#6d9148', '#5c7f3e', '#83a656'][k % 3], { p: [x2, gy + 4.45 + vr() * 0.3, z2], s: [0.6, 0.3 + vr() * 0.2, 0.55], jitter: 0.2 }); if (k % 3 === 0) vine.add(rockGeometry(k), '#6b2a5e', { p: [x2, gy + 3.85, z2], s: [0.14, 0.3, 0.14] }); } }
  for (const [dx, dz, turn] of [[-2.9, 0, Math.PI / 2], [2.9, 0, Math.PI / 2], [0, -2.5, 0]] as const) gar.box(2.7, 0.42, 1, '#8a6847', { p: [G.x + dx, gy + 0.4, G.z + dz], r: [0, turn, 0] }).box(2.6, 0.2, 0.95, '#a63d55', { p: [G.x + dx, gy + 0.7, G.z + dz], r: [0, turn, 0] });
  sc.add(gar.mesh(), vine.mesh()); put('table_long_tablecloth', G.x, G.z, 0, 0.72, 0.18); for (const [n, x, z] of [['plate_food_A', -0.7, 0.2], ['plate_food_B', 0.8, -0.2], ['candle_triple', 0, 0], ['bottle_A_brown', -1.2, -0.3], ['mug_full', 1.35, 0.35]] as const) put(n, G.x + x, G.z + z, x, 0.72, 0.9);

  // ---- Hollow: a general's tent ---------------------------------------------------------
  const M = AT.hollow, my = M.h, tx = M.x - 6, tz = M.z - 7.5, tent = new Batch(); tent.at(tx, my, tz, 0.5);
  const tri = new THREE.Shape([new THREE.Vector2(-2.6, 0), new THREE.Vector2(2.6, 0), new THREE.Vector2(2.3, 1.4), new THREE.Vector2(0, 3.3), new THREE.Vector2(-2.3, 1.4)]);
  tent.add(new THREE.ExtrudeGeometry(tri, { depth: 4.4, bevelEnabled: false }), '#93463a', { p: [0, 0, -4.4], jitter: 0.05 }).box(1.7, 2.3, 0.08, '#2c1c22', { p: [0, 1.15, 0.02] }).box(0.5, 2.4, 0.08, '#b98a5a', { p: [-1.05, 1.2, 0.08], r: [0, 0, 0.1] }).box(0.5, 2.4, 0.08, '#b98a5a', { p: [1.05, 1.2, 0.08], r: [0, 0, -0.1] });
  tent.cyl(0.06, 0.07, 4.6, '#6b4d36', { p: [3.6, 2.3, 0.6] }, 6).box(1, 1.3, 0.06, '#7a1f35', { p: [3.6, 3.6, 0.6] }).ball(0.2, '#d8ab4a', { p: [3.6, 4.7, 0.6] }); sc.add(tent.mesh());
  put('table_medium', M.x - 3.2, M.z - 6.6, 0.5, 0.7); put('spellbook_open', M.x - 3.2, M.z - 6.6, 2.6, 0.8, 0.8); const ml = new Flame(g, 0.5, 9, 13); ml.position.set(M.x - 2.6, my + 0.95, M.z - 6.3); sc.add(ml);

  // ---- Theatre: rings and stone seats -----------------------------------------------------
  const C = AT.theatre, cyy = C.h, th = new Batch(); th.cyl(12.6, 12.8, 0.2, '#b9b2a4', { p: [C.x, cyy, C.z], jitter: 0.1 }, 48);
  for (let row = 0; row < 5; row++) for (let i = 0; i < 17; i++) { const a = -1.0 + (i / 16) * 2.0, R = 13.7 + row * 1.15, x = C.x + Math.cos(a) * R, z = C.z + Math.sin(a) * R; th.box(1.3, 0.6 + row * 0.62 + 2, 1.92 + row * 0.15, ['#cfc6b5', '#c4baa8'][(i + row) % 2], { p: [x, cyy + (0.6 + row * 0.62) / 2 - 1, z], r: [0, -a, 0], jitter: 0.08 }); }
  for (const [a, broken] of [[-1.35, false], [-1.65, true], [1.35, false], [1.65, false], [2.0, true]] as const) { const x = C.x + Math.cos(a) * 13.9, z = C.z + Math.sin(a) * 13.9; th.column(x, z, 4.6, '#d8d0c0', H(x, z) - 0.1, broken); } sc.add(th.mesh());
  const rings = [1.5, 3.7, 6, 8.4, 11].map((R) => { const m = new THREE.Mesh(new THREE.RingGeometry(R - 0.1, R + 0.1, 72), new THREE.MeshBasicMaterial({ color: '#5a5560', transparent: true, opacity: 0.55, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(C.x, cyy + 0.13, C.z); sc.add(m); return m; });
  t.floors.push((x, z, h) => (Math.hypot(x - C.x, z - C.z) < 12.7 ? cyy + 0.1 : h), (x, z, h) => (Math.hypot(x - G.x, z - G.z) < 6.6 ? gy + 0.16 : h));

  // ---- Summit: beacon on a stepped base, ruins of a painted porch ---------------------------
  const U = AT.summit, plinth = new THREE.Vector3(U.x - 1, U.h, U.z - 1.5), su = new Batch(); [4.4, 3.5, 2.6].forEach((R, i) => su.cyl(R, R, 0.4, ['#cfc6b6', '#c7bdab', '#d6cdbd'][i], { p: [plinth.x, U.h + 0.2 + i * 0.4, plinth.z], jitter: 0.08 }, 28));
  su.cyl(0.45, 0.75, 1.0, '#8f8474', { p: [plinth.x, U.h + 1.7, plinth.z] }, 10).cyl(1.25, 0.5, 0.6, '#6a5a4a', { p: [plinth.x, U.h + 2.45, plinth.z] }, 14); for (let i = 0; i < 5; i++) su.cyl(0.09, 0.1, 1.7, '#5a4232', { p: [plinth.x, U.h + 2.85, plinth.z], r: [1.25, i * 1.26, 0] }, 6);
  for (let i = 0; i < 6; i++) { const x = U.x - 9 + i * 3.1, z = U.z - 11.6 + Math.abs(i - 2.5) * 0.5; su.column(x, z, 5, '#d8d0c0', H(x, z) - 0.15, i === 1 || i === 5); if (i >= 2 && i < 4) su.box(3.5, 0.5, 1, '#cfc5b3', { p: [x + 1.55, H(x, z) + 5.85, z] }).box(3.4, 0.5, 0.9, '#7a2b4e', { p: [x + 1.55, H(x, z) + 6.35, z] }); } sc.add(su.mesh());
  t.floors.push((x, z, h) => { const d = Math.hypot(x - plinth.x, z - plinth.z); return d < 2.6 ? U.h + 1.2 : d < 3.5 ? U.h + 0.8 : d < 4.4 ? U.h + 0.4 : h; });
  t.blockers.push((p) => { for (const [x, z, R] of [[plinth.x, plinth.z, 1.5], [G.x, G.z, 2.3], [cx, cz, 1.1], [tx, tz, 3], [T.x + 3.5, T.z - 9.6, 3.2]]) { const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz); if (d < R && d > 0.001) { p.x = x + (dx / d) * R; p.z = z + (dz / d) * R; } } });
  const beacon = new Flame(g, 5.5, 130, 60); beacon.position.set(plinth.x, U.h + 2.5, plinth.z); beacon.power = 0; sc.add(beacon);
  // A glow that carries over the sea, whatever the fog does.
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const cx2 = cv.getContext('2d')!, gr = cx2.createRadialGradient(64, 64, 0, 64, 64, 64); [[0, 0.9], [0.12, 0.5], [0.28, 0.22], [0.5, 0.08], [0.75, 0.02], [1, 0]].forEach(([at, a]) => gr.addColorStop(at, `rgba(255,165,80,${a})`)); cx2.fillStyle = gr; cx2.fillRect(0, 0, 128, 128);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); halo.position.set(plinth.x, U.h + 6, plinth.z); sc.add(halo);
  g.tick(() => { const far = g.camera.position.distanceTo(halo.position); halo.visible = beacon.power > 0.5 && far > 25; halo.scale.setScalar(Math.min(60, far * 0.4)); halo.material.opacity = Math.min(1, (far - 25) / 40) * (0.85 + 0.1 * Math.sin(g.time * 7)); });

  const boulders = [0, 1, 2].map((i) => { const m = new THREE.Mesh(rockGeometry(i + 31, 2), MAT), n = m.geometry.attributes.position.count, c = new Float32Array(n * 3).map((_, k) => [0.62, 0.57, 0.5][k % 3] * (0.9 + noise(Math.floor(k / 9), i) * 0.2)); m.geometry.setAttribute('color', new THREE.BufferAttribute(c, 3)); m.castShadow = m.receiveShadow = true; m.scale.setScalar(i === 2 ? 2.1 : 1.55); sc.add(m); return m; });

  // ---- The other ship ------------------------------------------------------------------------
  const ship = new THREE.Group(), sb = new Batch(), bow = new THREE.CylinderGeometry(1.7, 0.9, 1.8, 10, 1).scale(3.2, 1, 1); sb.add(bow, '#6b4d36').cyl(0.14, 0.18, 7, '#5a4232', { p: [0.4, 4, 0] }, 7).box(0.12, 3.2, 4.4, '#d9cfb8', { p: [0.5, 5, 0], r: [0, 0, 0.08] }); ship.add(sb.mesh()); const shipLight = new Flame(g, 1.8, 60, 24); shipLight.position.set(3.6, 1.4, 0); ship.add(shipLight); ship.visible = false; sc.add(ship);

  // ---- Gates between the areas ----------------------------------------------------------------
  const gates = [[-14, 57], [-61, 14], [-22, -29], [22, 12], [62, -14]].map(([x, z]) => {
    const i = t.samples.findIndex((s) => Math.hypot(s.x - x, s.z - z) < 0.5), a = t.samples[i - 1], b = t.samples[i + 1], turn = Math.atan2(b.x - a.x, b.z - a.z), y = H(x, z), grp = new THREE.Group(), pb = new Batch();
    for (const s of [-1, 1]) pb.box(0.75, 3, 0.75, '#ddd4c2', { p: [s * 3, 1.3, 0] }).box(1, 0.25, 1, '#cfc5b2', { p: [s * 3, 2.9, 0] }).cyl(0.42, 0.2, 0.35, '#7a5237', { p: [s * 3, 3.2, 0] }, 10); grp.add(pb.mesh());
    const leaf = (s: number) => { const lb = new Batch(); for (let k = 0; k < 5; k++) lb.box(0.44, 2 + (k % 2) * 0.12, 0.09, '#74553c', { p: [-s * (0.3 + k * 0.5), 1.1, 0], jitter: 0.12 }); lb.box(2.5, 0.16, 0.14, '#54402f', { p: [-s * 1.3, 0.6, 0] }).box(2.5, 0.16, 0.14, '#54402f', { p: [-s * 1.3, 1.6, 0] }); const l = new THREE.Group(); l.add(lb.mesh()); l.position.set(s * 2.62, 0, 0); grp.add(l); return l; };
    const la = leaf(-1), lb2 = leaf(1), fl = [-1, 1].map((s) => { const f = new Flame(g, 0.9, 0); f.position.set(s * 3, 3.3, 0); f.power = 0; grp.add(f); return f; });
    grp.position.set(x, y, z); grp.rotation.y = turn; sc.add(grp);
    return { open: (instant = false) => { const set = (k: number) => { la.rotation.y = -k * 1.75; lb2.rotation.y = k * 1.75; fl.forEach((f) => (f.power = k)); }; if (instant) set(1); else { g.sound.whoosh(); void g.tween(1.8, set); } } };
  });

  const avoid = (x: number, z: number) => {
    if (Object.values(AT).some((s) => Math.hypot(x - s.x, z - s.z) < s.r - 0.6)) return true;
    if (x < T.x && Math.abs(z - T.z) < 7) return true; // keep the shooting line clear
    if (Math.hypot(x - C.x, z - C.z) < 20 && x > C.x - 2) return true;
    return Math.hypot(x - U.x, z - U.z) < 15 || Math.abs(alongGap(x, z)) < 3.4 && Math.hypot(x - GAP.x, z - GAP.z) < 9 || Math.hypot(x - T.x - 3.5, z - T.z + 9.6) < 4.5 || Math.hypot(x - tx, z - tz) < 5 || [[-14, 57], [-61, 14], [-22, -29], [22, 12], [62, -14]].some(([a, b]) => Math.hypot(x - a, z - b) < 4.2);
  };
  plant(sc, t, g.share, g.lite ? 0.45 : 1, avoid, (x, z) => t.height(x, z) - AT.theatre.h > -1 && Math.hypot(x - C.x, z - C.z) < 13 || Math.hypot(x - G.x, z - G.z) < 7.2 || Math.hypot(x - plinth.x, z - plinth.z) < 5 || Math.hypot(x - tx, z - tz) < 4 || Math.hypot(x - T.x - 3.5, z - T.z + 9.6) < 3.6); rain(g);
  g.tick(() => ribbons.forEach((f, i) => { const wd = g.share.uniforms.wind.value; f.rotation.z = -1.2 * Math.max(0, 1 - Math.abs(wd) * 0.7) + Math.sin(g.time * 6 + i) * 0.08 * wd; }));

  // The player's oil lamp.
  const lampB = new Batch(); lampB.cyl(0.16, 0.1, 0.12, '#b5673f', {}, 10).box(0.16, 0.08, 0.14, '#b5673f', { p: [0, 0, 0.18] }); const lampG = new THREE.Group(); lampG.add(lampB.mesh()); const lamp = new Flame(g, 0.45); lamp.position.set(0, 0.04, 0.2); lampG.add(lamp); lamp.power = 0; lampG.visible = false; lampG.name = 'lamp';
  lampG.userData.attach = true; sc.add(lampG); g.tick(() => { if (!g.player) return; const v = new THREE.Vector3(); g.player.bones.get('handslot.l')!.getWorldPosition(v); lampG.position.copy(v); lampG.rotation.y = g.player.root.rotation.y; const f = lampG.rotation.y; g.lampLight.position.set(v.x + Math.sin(f) * 0.9, v.y + 0.75, v.z + Math.cos(f) * 0.9); g.lampLight.intensity = lampG.visible ? lamp.power * 20 * Math.max(0.06, Math.min(1, 1.2 - g.sky.n.sunPower / 2.6)) * (0.94 + 0.06 * Math.sin(g.time * 13)) : 0; });
  return { gates, ship, boulders, beacon, campfire, target, rings, mast, cargo: { chest, jar, letters }, plinth, lamp, ribbons, setStorm: (k) => { g.water.storm.value = k; }, setDye: (k) => { g.water.dye.value = k; } };
}
