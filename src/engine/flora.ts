import * as THREE from 'three';
import { Batch, MAT, rockGeometry, swayMaterial, type Swayable } from './build';
import { fbm, noise, rng } from './math';
import type { Terrain } from './terrain';

type Spot = { x: number; z: number; s: number; turn: number; tint?: THREE.Color };
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _y = new THREE.Vector3(0, 1, 0), WHITE = new THREE.Color(1, 1, 1);

const CHUNK = 45;
/** Instances are grouped into square chunks, so everything off screen is skipped. */
function scatter(geo: THREE.BufferGeometry, mat: THREE.Material, spots: Spot[], t: Terrain, sink = 0, shadow = true) {
  const chunks = new Map<string, Spot[]>(), group = new THREE.Group();
  for (const s of spots) { const k = `${Math.floor(s.x / CHUNK)},${Math.floor(s.z / CHUNK)}`; const c = chunks.get(k); if (c) c.push(s); else chunks.set(k, [s]); }
  for (const list of chunks.values()) {
    const m = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((s, i) => {
      _q.setFromAxisAngle(_y, s.turn);
      _m.compose(new THREE.Vector3(s.x, t.height(s.x, s.z) - sink * s.s, s.z), _q, new THREE.Vector3(s.s, s.s, s.s));
      m.setMatrixAt(i, _m); m.setColorAt(i, s.tint ?? WHITE);
    });
    m.castShadow = shadow; m.receiveShadow = true; m.computeBoundingSphere(); group.add(m);
  }
  return group;
}

const cypress = () => {
  const b = new Batch();
  b.cyl(0.12, 0.17, 0.9, '#6b5440', { p: [0, 0.45, 0] }, 6);
  b.add(new THREE.CylinderGeometry(0.04, 0.75, 6.4, 8, 5), '#3f5a3a', { p: [0, 3.9, 0], jitter: 0.25 });
  b.add(new THREE.CylinderGeometry(0.72, 0.3, 0.7, 8, 1), '#38523a', { p: [0, 0.5, 0], jitter: 0.2 });
  const g = b.geometry(), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i); if (y < 0.3) continue;
    const bulge = 1 + 0.35 * Math.sin(Math.min(1, y / 4) * Math.PI) + (noise(p.getX(i) * 4 + y * 1.5, p.getZ(i) * 4 + 3) - 0.5) * 0.5;
    p.setX(i, p.getX(i) * bulge); p.setZ(i, p.getZ(i) * bulge);
  }
  return g;
};
export const tree = (seed: number, leaves = ['#8b9a6b', '#7c8d5e', '#9aa67a'], wood = '#7d6a55') => {
  const b = new Batch(), r = rng(seed);
  b.cyl(0.2, 0.38, 1.3, wood, { p: [0, 0.6, 0], r: [0.1, 0, 0.16] }, 7);
  b.cyl(0.12, 0.22, 1.3, wood, { p: [-0.4, 1.65, 0], r: [0, 0, 0.6] }, 6);
  b.cyl(0.11, 0.2, 1.4, wood, { p: [0.35, 1.7, 0.15], r: [0.25, 0, -0.65] }, 6);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2, d = i < 6 ? 1.05 : 0.3;
    b.add(rockGeometry(seed + i, 1), leaves[i % 3],
      { p: [Math.cos(a) * d, 2.5 + r() * 0.8 + (i >= 6 ? 0.5 : 0), Math.sin(a) * d], s: 0.85 + r() * 0.35, jitter: 0.16 });
  }
  return b.geometry();
};
export const poplar = (leaf: string) => {
  const b = new Batch(); b.cyl(0.1, 0.18, 2.2, '#cfc6b4', { p: [0, 1.1, 0], jitter: 0.2 }, 6);
  for (let i = 0; i < 7; i++) b.add(rockGeometry(i + 40, 1), leaf, { p: [Math.sin(i * 2.4) * 0.22, 2 + i * 0.78, Math.cos(i * 2.4) * 0.22], s: [1.05 - Math.abs(i - 2) * 0.14, 0.85, 1.05 - Math.abs(i - 2) * 0.14], jitter: 0.22 });
  return b.geometry();
};
export const bush = (leaf: string, flower: string) => {
  const b = new Batch(), r = rng(leaf.length + flower.charCodeAt(2));
  for (let i = 0; i < 4; i++) b.add(rockGeometry(i + 3, 1), leaf, { p: [r() * 0.9 - 0.45, 0.35 + r() * 0.25, r() * 0.9 - 0.45], s: 0.5 + r() * 0.2, jitter: 0.2 });
  for (let i = 0; i < 16; i++) {
    const a = r() * 6.28, e = r() * 1.2 + 0.2;
    b.add(new THREE.OctahedronGeometry(0.075), flower, { p: [Math.cos(a) * Math.cos(e) * 0.85, 0.4 + Math.sin(e) * 0.62, Math.sin(a) * Math.cos(e) * 0.85] });
  }
  return b.geometry();
};
const tuft = (dark: string, light: string) => {
  const pos: number[] = [], col: number[] = [], r = rng(5), lo = new THREE.Color(dark), hi = new THREE.Color(light);
  for (let i = 0; i < 9; i++) {
    const a = r() * 6.28, d = r() * 0.22, x = Math.cos(a) * d, z = Math.sin(a) * d, h = 0.35 + r() * 0.4, w = 0.035, t = r() * 6.28, l = 0.16;
    pos.push(x - Math.cos(t) * w, 0, z - Math.sin(t) * w, x + Math.cos(t) * w, 0, z + Math.sin(t) * w, x + Math.cos(a) * l, h, z + Math.sin(a) * l);
    col.push(lo.r, lo.g, lo.b, lo.r, lo.g, lo.b, hi.r, hi.g, hi.b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals(); return g;
};

export interface Flora { tall: THREE.BufferGeometry; round: THREE.BufferGeometry[]; bushes: THREE.BufferGeometry[]; blade: [string, string] }
const dryIsland = (): Flora => ({ tall: cypress(), round: [tree(3), tree(11)], bushes: [bush('#5f7a44', '#e58fb0'), bush('#7f8f68', '#8d74c4')], blade: ['#6f7a3c', '#c9b768'] });

/** Plants the island: trees, bushes, rocks, grass and the dry-stone walls along the paths. */
export function plant(scene: THREE.Scene, t: Terrain, share: Swayable, detail: number, avoid: (x: number, z: number) => boolean, bare: (x: number, z: number) => boolean, kinds = dryIsland()) {
  const fine = detail < 1 ? 0 : 1; // phones get simpler stones without shadows
  const r = rng(42), put = (n: number, ok: (x: number, z: number, y: number, off: number) => boolean, s0: number, s1: number, gap = 0) => {
    const out: Spot[] = [];
    for (let i = 0; i < n * 14 && out.length < n; i++) {
      const x = (r() - 0.5) * 200, z = (r() - 0.5) * 200, y = t.height(x, z);
      if (y < 1.6 || avoid(x, z)) continue;
      if (gap && out.some((o) => Math.hypot(o.x - x, o.z - z) < gap)) continue;
      if (ok(x, z, y, t.offRoute(x, z))) out.push({ x, z, s: s0 + r() * (s1 - s0), turn: r() * 6.28 });
    }
    return out;
  };
  const flat = (x: number, z: number, m = 0.8) => t.slope(x, z) < m;
  const trees = swayMaterial(share, 0.12, 6);
  scene.add(
    scatter(kinds.tall, trees, put(75, (x, z, _y2, o) => o > 1.6 && o < 26 && flat(x, z) && fbm(x * 0.05, z * 0.05) > 0.46, 0.8, 1.35, 2.2), t, 0.45),
    scatter(kinds.round[0], trees, put(48, (x, z, _y2, o) => o > 2.4 && flat(x, z, 0.6), 0.85, 1.3, 4), t, 0.15),
    scatter(kinds.round[1], trees, put(48, (x, z, _y2, o) => o > 2.4 && flat(x, z, 0.6), 0.8, 1.25, 4), t, 0.15),
    scatter(kinds.bushes[0], swayMaterial(share, 0.06, 1.2), put(70, (x, z, _y2, o) => o > 0.7 && o < 14 && flat(x, z), 0.8, 1.6, 1.6), t, 0.1),
    scatter(kinds.bushes[1], swayMaterial(share, 0.06, 1.2), put(80, (x, z, _y2, o) => o > 0.5 && o < 12 && flat(x, z), 0.6, 1.1, 1.2), t, 0.1),
  );
  for (let k = 0; k < 2; k++) {
    const g = rockGeometry(k + 20, 1), n = g.attributes.position.count, c = new Float32Array(n * 3), rr = rng(k);
    for (let i = 0; i < n; i += 3) { const v = 0.55 + rr() * 0.12; for (let j = 0; j < 9; j++) c[i * 3 + j] = v * [1, 0.93, 0.84][j % 3]; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    scene.add(scatter(g, MAT, put(110, (_x, _z, _y2, o) => o > 0.6, 0.3, 1.7), t, 0.25));
  }
  // Grass grows next to the route only, where it is actually seen.
  const blades: Spot[] = [];
  for (let i = 0; i < 60000 && blades.length < 9000 * detail; i++) {
    const site = r() < 0.3 ? t.spec.sites[Math.floor(r() * t.spec.sites.length)] : null, s = site ?? t.samples[Math.floor(r() * t.samples.length)], a = r() * 6.28, d = s.r * (0.55 + r() * 0.5) + (site ? 0 : r() * 7);
    const x = s.x + Math.cos(a) * d, z = s.z + Math.sin(a) * d, off = t.offRoute(x, z);
    if (t.height(x, z) < 2.4 || !flat(x, z)) continue;
    if (site) { if (bare(x, z) || noise(x * 0.35 + 5, z * 0.35) < 0.5) continue; blades.push({ x, z, s: 0.4 + r() * 0.6, turn: r() * 6.28 }); continue; }
    if (off < -4 * noise(x * 0.3, z * 0.3) + 0.2 - (r() < 0.12 ? 1.2 : 0) || avoid(x, z)) continue;
    blades.push({ x, z, s: 0.6 + r() * 0.9, turn: r() * 6.28 });
  }
  scene.add(scatter(tuft(...kinds.blade), swayMaterial(share, 0.22, 0.75), blades, t, 0, false));
  // Dry-stone walls: loose rows of stones along the edge of the narrow stretches.
  const stones: Spot[] = [];
  for (let i = 1; i < t.samples.length; i++) {
    const a = t.samples[i - 1], b = t.samples[i];
    if (b.r > 5 || a.r > 5) continue;
    const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz), nx = -dz / l, nz = dx / l;
    for (const side of [-1, 1]) for (let k = 0; k < 4; k++) {
      const u = (k + r() * 0.5) / 4, x = a.x + dx * u + nx * side * (b.r + 0.55 + r() * 0.2), z = a.z + dz * u + nz * side * (b.r + 0.55 + r() * 0.2);
      if (t.offRoute(x, z) < 0.35 || avoid(x, z) || noise(x * 0.18, z * 0.18) < 0.3) continue;
      stones.push({ x, z, s: 0.3 + r() * 0.16, turn: r() * 6.28 });
      if (r() < 0.75) stones.push({ x: x + r() * 0.1, z: z + r() * 0.1, s: 0.24 + r() * 0.1, turn: r() * 6.28, tint: new THREE.Color(1.04, 1.02, 1) });
    }
  }
  const stone = new Batch(); stone.add(rockGeometry(2, fine), '#bfb5a4', { s: [1.15, 0.95, 0.85], p: [0, 0.4, 0] });
  scene.add(scatter(stone.geometry(), MAT, stones, t, 0, fine > 0));
  const top = stones.filter((_, i) => i % 2 === 0).map((s) => ({ ...s, s: s.s * 0.85, turn: s.turn + 1 }));
  const cap = new Batch(); cap.add(rockGeometry(4, fine), '#cbc1b0', { s: [1.1, 0.8, 0.9], p: [0, 1.5, 0] });
  scene.add(scatter(cap.geometry(), MAT, top, t, 0, fine > 0));
}
