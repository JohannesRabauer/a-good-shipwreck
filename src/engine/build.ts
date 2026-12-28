import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { noise, rng } from './math';

type V3 = [number, number, number];
export interface Place { p?: V3; r?: V3; s?: V3 | number; jitter?: number }

/** Collects many small coloured shapes and turns them into one mesh, to keep draw calls low. */
export class Batch {
  private parts: THREE.BufferGeometry[] = [];
  private rand = rng(7);
  private origin = new THREE.Matrix4();

  /** Subsequent shapes are placed relative to this point and turn. */
  at(x: number, y: number, z: number, turn = 0) {
    this.origin.makeRotationY(turn).setPosition(x, y, z); return this;
  }
  add(geo: THREE.BufferGeometry, color: string, { p = [0, 0, 0], r = [0, 0, 0], s = 1, jitter = 0.06 }: Place = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k);
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)),
      typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s));
    g.applyMatrix4(m.premultiply(this.origin));
    const n = g.attributes.position.count, col = new Float32Array(n * 3), c = new THREE.Color(color);
    const base = 1 - jitter / 2 + this.rand() * jitter;
    for (let i = 0; i < n; i += 3) {
      const v = base * (1 - jitter / 2 + this.rand() * jitter);
      for (let k = 0; k < 3; k++) { col[(i + k) * 3] = c.r * v; col[(i + k) * 3 + 1] = c.g * v; col[(i + k) * 3 + 2] = c.b * v; }
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.parts.push(g);
    return this;
  }
  box(w: number, h: number, d: number, color: string, pl: Place = {}) { return this.add(new THREE.BoxGeometry(w, h, d), color, pl); }
  cyl(rt: number, rb: number, h: number, color: string, pl: Place = {}, seg = 10) { return this.add(new THREE.CylinderGeometry(rt, rb, h, seg), color, pl); }
  ball(r: number, color: string, pl: Place = {}, detail = 1) { return this.add(new THREE.IcosahedronGeometry(r, detail), color, pl); }

  column(x: number, z: number, h: number, color = '#e4ddcf', y = 0, broken = false) {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 5; i++) { const t = i / 5; pts.push(new THREE.Vector2(0.42 - 0.09 * t + 0.02 * Math.sin(t * Math.PI), t * h)); }
    const g = new THREE.LatheGeometry(pts, 14);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const k = Math.floor(i / pts.length) % 2 ? 0.9 : 1.02;
      pos.setX(i, pos.getX(i) * k); pos.setZ(i, pos.getZ(i) * k);
      if (broken && pos.getY(i) > h * 0.9) pos.setY(i, h * (0.78 + 0.22 * noise(pos.getX(i) * 4 + x, pos.getZ(i) * 4)));
    }
    this.add(g, color, { p: [x, y + 0.3, z] });
    this.box(1.15, 0.3, 1.15, color, { p: [x, y + 0.15, z] });
    if (!broken) { this.cyl(0.55, 0.36, 0.22, color, { p: [x, y + h + 0.4, z] }, 14); this.box(1.15, 0.2, 1.15, color, { p: [x, y + h + 0.6, z] }); }
    else this.cyl(0.4, 0.4, 0.05, color, { p: [x, y + h * 0.8, z] });
    return this;
  }

  mesh() {
    const g = mergeGeometries(this.parts); this.parts.forEach((p) => p.dispose()); this.parts = [];
    const m = new THREE.Mesh(g, MAT); m.castShadow = m.receiveShadow = true;
    return m;
  }
  geometry() { const g = mergeGeometries(this.parts); this.parts = []; return g; }
}
export const MAT = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.92 });
export const GLOW = (color: string, power = 2.2) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), fog: true });

/** Lumpy stone: an icosahedron pushed around by noise. */
export function rockGeometry(seed: number, detail = 1) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 0.72 + 0.5 * noise(x * 1.6 + seed * 9, z * 1.6 + y * 1.3 + seed);
    p.setXYZ(i, x * k, y * k * 0.8, z * k);
  }
  return g;
}

export interface Swayable { uniforms: { time: { value: number }; wind: { value: number } } }
/** Vertex-coloured material that sways in the wind, more towards the top. */
export function swayMaterial(share: Swayable, amount: number, height: number) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = share.uniforms.time; s.uniforms.uWind = share.uniforms.wind;
    s.vertexShader = 'uniform float uTime, uWind;\n' + s.vertexShader.replace('#include <begin_vertex>', `
      vec3 transformed = position;
      #ifdef USE_INSTANCING
        vec3 org = instanceMatrix[3].xyz;
      #else
        vec3 org = vec3(0.);
      #endif
      float k = clamp(position.y / ${height.toFixed(2)}, 0., 1.); k *= k;
      float ph = org.x*.35 + org.z*.28;
      transformed.x += k * ${amount.toFixed(3)} * uWind * (sin(uTime*1.7+ph) + .5*sin(uTime*3.9+ph*2.3) + .5*uWind);
      transformed.z += k * ${amount.toFixed(3)} * uWind * .6 * cos(uTime*1.3+ph*1.4);`);
  };
  m.customProgramCacheKey = () => `sway${amount}_${height}`;
  return m;
}
