import * as THREE from 'three';
import { clamp, fbm, lerp, noise, smooth } from './math';

/** A point on the walking route. `need` is how many teachings must be complete to stand there. */
export interface RoutePoint { x: number; z: number; h: number; r: number; need: number }
export interface Site { x: number; z: number; h: number; r: number }
export interface TerrainSpec {
  route: RoutePoint[]; sites: Site[]; islandRadius: number;
  beach: { x: number; z: number; r: number; waterline: number };
  /** Last word on the ground height, for trenches and the like. */
  carve?: (x: number, z: number, h: number) => number;
  /** Colours of the ground, where they differ from the dry island. */
  ground?: Partial<Record<'sand' | 'wet' | 'grass' | 'dry' | 'rock' | 'rockDark' | 'dust', string>>;
  tint?: (x: number, z: number, c: THREE.Color) => void;
}

const SIZE = 260, N = 200, CELL = SIZE / N;

export class Terrain {
  samples: RoutePoint[] = [];
  mesh: THREE.Mesh;
  heightTexture: THREE.DataTexture;
  size = SIZE;
  unlocked = 0;
  private grid = new Float32Array((N + 1) * (N + 1));
  /** Extra blocks: a function that can veto or correct a position. */
  blockers: ((p: THREE.Vector3) => void)[] = [];

  constructor(public spec: TerrainSpec) {
    this.sampleRoute();
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++)
      this.grid[j * (N + 1) + i] = this.compute(i * CELL - SIZE / 2, j * CELL - SIZE / 2);
    this.mesh = this.buildMesh();
    this.heightTexture = new THREE.DataTexture(this.grid, N + 1, N + 1, THREE.RedFormat, THREE.FloatType);
    this.heightTexture.needsUpdate = true;
  }

  private sampleRoute() {
    const r = this.spec.route;
    const curve = new THREE.CatmullRomCurve3(r.map((p) => new THREE.Vector3(p.x, p.h, p.z)), false, 'centripetal');
    for (let i = 0; i < r.length - 1; i++) {
      const a = r[i], b = r[i + 1];
      const steps = Math.max(2, Math.round(Math.hypot(a.x - b.x, a.z - b.z) / 1.8));
      for (let k = 0; k < steps; k++) {
        const p = curve.getPoint((i + k / steps) / (r.length - 1));
        this.samples.push({ x: p.x, z: p.z, h: p.y, r: k === 0 ? a.r : 3.4, need: k === 0 ? a.need : Math.max(a.need, b.need) });
      }
    }
    this.samples.push({ ...r[r.length - 1] });
  }

  /** Distance beyond the edge of the route (negative when on it). */
  offRoute(x: number, z: number) {
    let d = 1e9;
    for (const s of this.samples) d = Math.min(d, Math.hypot(x - s.x, z - s.z) - s.r);
    return d;
  }

  private compute(x: number, z: number) {
    const { sites, islandRadius, beach } = this.spec;
    let w = 0, h = 0;
    for (const s of this.samples) {
      const d2 = (x - s.x) ** 2 + (z - s.z) ** 2 + 0.6;
      const k = 1 / (d2 * d2); w += k; h += k * s.h;
    }
    h /= w;
    const off = this.offRoute(x, z);
    h += smooth(1, 14, off) * (fbm(x * 0.045 + 9, z * 0.045 + 4) * 11 - 2.5) + smooth(0.5, 4, off) * noise(x * 0.3, z * 0.3) * 0.9;
    for (const s of sites) h = lerp(s.h, h, smooth(s.r, s.r + 7, Math.hypot(x - s.x, z - s.z)));
    // Coast: everything slides into the sea past a wobbly radius.
    const ang = Math.atan2(z, x), R = islandRadius + 9 * (fbm(Math.cos(ang) * 2.2 + 5, Math.sin(ang) * 2.2 + 5) - 0.5) * 2;
    h = lerp(-7, h, 1 - smooth(R - 13, R + 5, Math.hypot(x, z)));
    // Beach: a smooth slope that crosses sea level at the waterline.
    const bd = Math.hypot((x - beach.x) * 0.72, z - beach.z);
    const slope = clamp((beach.waterline - z) * 0.17, -5, 2.9) + noise(x * 0.25, z * 0.25) * 0.15;
    h = lerp(slope, h, smooth(beach.r, beach.r + 12, bd));
    return this.spec.carve ? this.spec.carve(x, z, h) : h;
  }

  /** Things built on top of the ground that can be stood on. */
  floors: ((x: number, z: number, ground: number) => number)[] = [];
  height(x: number, z: number) { let h = this.ground(x, z); for (const f of this.floors) h = f(x, z, h); return h; }
  private ground(x: number, z: number) {
    const fx = clamp((x + SIZE / 2) / CELL, 0, N - 0.001), fz = clamp((z + SIZE / 2) / CELL, 0, N - 0.001);
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, g = this.grid, W = N + 1;
    const a = g[j * W + i], b = g[j * W + i + 1], c = g[(j + 1) * W + i], d = g[(j + 1) * W + i + 1];
    // Same triangle split as PlaneGeometry, so feet touch the drawn surface.
    return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
  }

  slope(x: number, z: number) {
    const e = 1.2;
    return Math.hypot(this.height(x + e, z) - this.height(x - e, z), this.height(x, z + e) - this.height(x, z - e)) / (2 * e);
  }

  /** Keep a walker on the open part of the route; sliding along the edge instead of stopping dead. */
  constrain(p: THREE.Vector3) {
    for (let pass = 0; pass < 2; pass++) {
      for (const b of this.blockers) b(p);
      let best = 1e9, bs: RoutePoint | null = null;
      for (const s of this.samples) {
        if (s.need > this.unlocked) continue;
        const d = Math.hypot(p.x - s.x, p.z - s.z) - s.r;
        if (d <= 0) { best = 0; break; }
        if (d < best) { best = d; bs = s; }
      }
      if (best > 0 && bs) {
        const dx = p.x - bs.x, dz = p.z - bs.z, l = Math.hypot(dx, dz) || 1;
        p.x = bs.x + (dx / l) * bs.r * 0.999; p.z = bs.z + (dz / l) * bs.r * 0.999;
      }
    }
  }

  private buildMesh() {
    const geo = new THREE.PlaneGeometry(SIZE, SIZE, N, N);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) pos.setY(i, this.grid[i]);
    const c = new THREE.Color(), t = new THREE.Color(), G = this.spec.ground ?? {};
    const sand = new THREE.Color(G.sand ?? '#d9c49a'), wet = new THREE.Color(G.wet ?? '#9b8566'), grass = new THREE.Color(G.grass ?? '#7f8a45'),
      dry = new THREE.Color(G.dry ?? '#b3a35c'), rock = new THREE.Color(G.rock ?? '#b9ae9c'), rockDark = new THREE.Color(G.rockDark ?? '#857a70'), dust = new THREE.Color(G.dust ?? '#cdb58a');
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const off = this.offRoute(x, z), n = fbm(x * 0.12, z * 0.12, 3);
      c.copy(grass).lerp(dry, smooth(0.35, 0.65, n));
      this.spec.tint?.(x, z, c);
      const onPath = 1 - smooth(-1.4, 0.8, off + (noise(x * 0.8, z * 0.8) - 0.5) * 1.6);
      let nearSite = 0;
      for (const s of this.spec.sites) nearSite = Math.max(nearSite, 1 - smooth(s.r * 0.5, s.r * 0.95, Math.hypot(x - s.x, z - s.z) + (n - 0.5) * 8));
      const isSite = this.spec.sites.some((s) => Math.hypot(x - s.x, z - s.z) < s.r);
      c.lerp(dust, isSite ? nearSite * 0.55 : onPath * 0.9);
      t.copy(rock).lerp(rockDark, noise(x * 0.4, y * 0.5));
      c.lerp(t, smooth(0.75, 1.25, this.slope(x, z)));
      c.lerp(sand, 1 - smooth(1.6, 3.2, y + n));
      c.lerp(wet, 1 - smooth(-0.2, 0.5, y));
      const v = 0.94 + noise(x * 2.1, z * 2.1) * 0.12;
      col[i * 3] = c.r * v; col[i * 3 + 1] = c.g * v; col[i * 3 + 2] = c.b * v;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 }));
    m.receiveShadow = true; m.castShadow = true;
    return m;
  }
}
