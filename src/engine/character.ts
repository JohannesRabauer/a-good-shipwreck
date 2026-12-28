import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { rockGeometry } from './build';
import { clamp, damp, smooth } from './math';
import type { Terrain } from './terrain';

type HeadName = 'mage' | 'rogue' | 'barbarian' | 'knight';
export interface Look {
  head: HeadName; skin?: string; hair?: string; tunic: string; drape?: string; trim?: string;
  beard?: 'short' | 'long'; curls?: boolean; bun?: boolean; scale?: number; girth?: number; staff?: boolean;
}

export class Models {
  chars = {} as Record<HeadName, THREE.Group>;
  clips: Record<string, THREE.AnimationClip> = {};
  private props!: THREE.Group;
  async load(progress: (t: number) => void) {
    const L = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const names = ['mage', 'rogue', 'barbarian', 'knight', 'props'] as const;
    let done = 0;
    await Promise.all(names.map(async (n) => {
      const g = await L.loadAsync(`./models/${n}.glb`);
      if (n === 'props') { this.props = g.scene; g.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = o.receiveShadow = true; } }); }
      else { this.chars[n] = g.scene; if (n === 'mage') for (const c of g.animations) this.clips[c.name] = c; }
      progress(++done / names.length);
    }));
  }
  prop(name: string, x = 0, y = 0, z = 0, turn = 0, scale = 1) {
    const src = this.props.getObjectByName(name); if (!src) throw new Error(`No prop called ${name}`);
    const o = src.clone(); const g = new THREE.Group(); g.add(o);
    g.position.set(x, y, z); g.rotation.y = turn; g.scale.setScalar(scale);
    return g;
  }
}

const cache = new Map<string, { cell: Uint8Array; light: Float32Array }>();
/** The KayKit texture is an 8x8 grid of swatches. Read which swatch each vertex uses, and how light it is there. */
function swatches(mesh: THREE.SkinnedMesh) {
  const key = mesh.geometry.uuid; const hit = cache.get(key); if (hit) return hit;
  const map = (mesh.material as THREE.MeshStandardMaterial).map!, img = map.image as ImageBitmap;
  const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
  const cx = cv.getContext('2d', { willReadFrequently: true })!; cx.drawImage(img, 0, 0);
  const px = cx.getImageData(0, 0, img.width, img.height).data, uv = mesh.geometry.attributes.uv;
  const cell = new Uint8Array(uv.count), light = new Float32Array(uv.count), sum: Record<number, [number, number]> = {};
  for (let i = 0; i < uv.count; i++) {
    const u = clamp(uv.getX(i), 0, 0.9999), v = clamp(uv.getY(i), 0, 0.9999);
    const o = (Math.floor(v * img.height) * img.width + Math.floor(u * img.width)) * 4;
    cell[i] = Math.floor(u * 8); light[i] = (px[o] + px[o + 1] + px[o + 2]) / 765;
    const s = (sum[cell[i]] ??= [0, 0]); s[0] += light[i]; s[1]++;
  }
  for (let i = 0; i < uv.count; i++) light[i] /= sum[cell[i]][0] / sum[cell[i]][1] || 1;
  const out = { cell, light }; cache.set(key, out); return out;
}
const SKIN = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
const CLOTH = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide });

function recolour(mesh: THREE.SkinnedMesh, pick: (cell: number) => string) {
  const { cell, light } = swatches(mesh), n = cell.length, col = new Float32Array(n * 3), c = new THREE.Color();
  for (let i = 0; i < n; i++) { c.set(pick(cell[i])); const l = light[i] ** 1.5; col[i * 3] = c.r * l; col[i * 3 + 1] = c.g * l; col[i * 3 + 2] = c.b * l; }
  const g = new THREE.BufferGeometry();
  for (const k of ['position', 'normal', 'skinIndex', 'skinWeight']) g.setAttribute(k, mesh.geometry.attributes[k]);
  g.setIndex(mesh.geometry.index); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  mesh.geometry = g; mesh.material = SKIN;
}

/** Height, radius pairs of the tunic from collar to hem, in the skeleton's rest pose. */
const PROFILE: [number, number][] = [[1.27, 0.15], [1.23, 0.27], [1.13, 0.37], [0.98, 0.41], [0.8, 0.41], [0.66, 0.405], [0.5, 0.45], [0.34, 0.5], [0.2, 0.545], [0.13, 0.555]];
const SEG = 28;
function robe(look: Look, bones: Map<string, number>, layer: 'tunic' | 'drape') {
  const pos: number[] = [], col: number[] = [], si: number[] = [], sw: number[] = [], idx: number[] = [];
  const main = new THREE.Color(layer === 'tunic' ? look.tunic : look.drape), trim = new THREE.Color(look.trim ?? look.drape ?? look.tunic), c = new THREE.Color();
  const girth = look.girth ?? 1, B = (n: string) => bones.get(n)!;
  const rows = PROFILE.length;
  // The drape hangs from the left shoulder and runs under the right arm, like a himation.
  const edge = (x: number, front: number) => 0.8 + x * 1.15 + front * 0.03;
  for (let r = 0; r < rows; r++) for (let s = 0; s <= SEG; s++) {
    const [y0, rad0] = PROFILE[r], a = (s / SEG) * Math.PI * 2, low = smooth(1.0, 0.15, y0);
    const fold = 1 + (0.012 + 0.075 * low) * Math.cos(a * 9 + (layer === 'drape' ? 1.4 : 0)) ;
    let rad = rad0 * fold * (y0 < 1.1 ? 1 + (girth - 1) * Math.sin(clamp((1.1 - y0) / 0.9) * Math.PI) : 1);
    if (layer === 'drape') rad = rad * 1.05 + 0.025;
    const x = Math.sin(a) * rad * 1.02, z = Math.cos(a) * rad * 0.9;
    let y = y0;
    if (layer === 'drape') { const e = edge(x, z); if (y > e) y = e; if (r === rows - 1) y += 0.13; }
    pos.push(x, y, z);
    c.copy(main);
    const hem = layer === 'tunic' ? r >= rows - 2 && !look.drape : r === rows - 1 || y0 > edge(x, z);
    if (hem) c.lerp(trim, 0.85);
    const shade = 0.86 + 0.14 * Math.cos(a * 9 + (layer === 'drape' ? 1.4 : 0)) * (0.4 + low);
    col.push(c.r * shade, c.g * shade, c.b * shade);
    const leg = smooth(0.62, 0.12, y) * 0.62, left = smooth(-0.22, 0.22, x), up = smooth(0.66, 0.95, y);
    if (up > 0) { si.push(B('chest'), B('spine'), B('hips'), 0); sw.push(up, (1 - up) * 0.6, (1 - up) * 0.4, 0); }
    else { si.push(B('hips'), B('upperleg.l'), B('upperleg.r'), 0); sw.push(1 - leg, leg * left, leg * (1 - left), 0); }
  }
  for (let r = 0; r < rows - 1; r++) for (let s = 0; s < SEG; s++) {
    const a = r * (SEG + 1) + s, b = a + SEG + 1;
    if (layer === 'drape' && Math.abs(pos[a * 3 + 1] - pos[b * 3 + 1]) + Math.abs(pos[(a + 1) * 3 + 1] - pos[(b + 1) * 3 + 1]) < 0.01) continue;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

function blobs(list: [number, number, number, number, number?][], color: string) {
  const g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 1 });
  list.forEach(([x, y, z, s, sy = 1], i) => { const m = new THREE.Mesh(rockGeometry(i + 1, 1), mat); m.position.set(x, y, z); m.scale.set(s, s * sy, s); m.castShadow = true; g.add(m); });
  return g;
}

const V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), E1 = new THREE.Euler();
let phase = 0;
export class Actor {
  root = new THREE.Group();
  body: THREE.Group;
  mixer: THREE.AnimationMixer;
  bones = new Map<string, THREE.Bone>();
  current = '';
  speaking = 0;
  name = '';
  private actions: Record<string, THREE.AnimationAction> = {};
  private faceAngle: number | null = null;
  private walk: { to: THREE.Vector3; speed: number; done: () => void; stop: number } | null = null;
  /** Follow this position at a small distance. */
  follow: { target: () => THREE.Vector3; gap: number } | null = null;
  lift = 0;
  idle = 'Idle';
  /** Whoever or whatever this person is paying attention to. */
  lookAt: Actor | THREE.Vector3 | null = null;
  private pose = new THREE.Quaternion(); private gaze = { yaw: 0, pitch: 0, on: 0 }; private staff?: THREE.Mesh;

  constructor(private models: Models, public look: Look, private terrain: Terrain) {
    this.body = clone(models.chars.mage) as THREE.Group;
    this.body.updateMatrixWorld(true);
    const skin = look.skin ?? '#e8b08a', hair = look.hair ?? '#4a3426';
    const list: THREE.Bone[] = [], index = new Map<string, number>(), drop: THREE.Object3D[] = [];
    // GLTFLoader strips dots from node names; store them under their original names.
    const real = (n: string) => n.replace(/^(upperarm|lowerarm|wrist|hand|handslot|upperleg|lowerleg|foot|toes)([lr])$/, '$1.$2');
    this.body.traverse((o) => {
      if ((o as THREE.Bone).isBone) { const n = real(o.name); this.bones.set(n, o as THREE.Bone); index.set(n, list.length); list.push(o as THREE.Bone); }
      const m = o as THREE.SkinnedMesh;
      if (!m.isSkinnedMesh) return;
      m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
      if (/Body|Head/.test(m.name)) drop.push(m);
      else if (/Leg/.test(m.name)) recolour(m, (k) => (k === 6 || k === 7 ? '#7a5237' : skin));
      else recolour(m, () => skin);
    });
    const src = models.chars[look.head].getObjectByProperty('isSkinnedMesh', true)?.parent?.children.find((o) => /Head/.test(o.name)) as THREE.SkinnedMesh;
    const head = new THREE.SkinnedMesh(src.geometry, src.material);
    recolour(head, (k) => (k === 0 ? skin : k === 2 ? '#1d1a1c' : hair));
    head.bind(new THREE.Skeleton(src.skeleton.bones.map((b) => this.bones.get(real(b.name))!), src.skeleton.boneInverses), new THREE.Matrix4());
    drop[0].parent!.add(head); drop.forEach((o) => o.removeFromParent());
    const sk = new THREE.Skeleton(list);
    const wear = (layer: 'tunic' | 'drape') => {
      const m = new THREE.SkinnedMesh(robe(look, index, layer), CLOTH);
      this.body.add(m); m.bind(sk, new THREE.Matrix4()); m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
    };
    head.castShadow = true; head.receiveShadow = true; head.frustumCulled = false;
    wear('tunic'); if (look.drape) wear('drape');
    const hb = this.bones.get('head')!;
    if (look.beard) {
      const long = look.beard === 'long', l: [number, number, number, number, number?][] = [];
      for (let i = -3; i <= 3; i++) { const a = i * 0.36; l.push([Math.sin(a) * 0.45, 0.14 + Math.abs(i) * 0.055, Math.cos(a) * 0.4, 0.15 - Math.abs(i) * 0.008, 1.15]); }
      l.push([0, 0.02, 0.38, 0.17, 1.1], [0.13, 0.06, 0.38, 0.13], [-0.13, 0.06, 0.38, 0.13]);
      if (long) l.push([0, -0.13, 0.38, 0.14, 1.5], [0.08, -0.05, 0.37, 0.12, 1.3], [-0.08, -0.05, 0.37, 0.12, 1.3]);
      hb.add(blobs(l, hair));
    }
    if (look.curls) {
      const l: [number, number, number, number][] = [];
      for (let i = 0; i < 26; i++) {
        const a = i * 2.399, e = 1.45 - (i / 26) * 1.35, back = Math.cos(a) < 0.35;
        if (!back && e < 0.85) continue;
        l.push([Math.sin(a) * Math.cos(e) * 0.53, 0.5 + Math.sin(e) * 0.47, Math.cos(a) * Math.cos(e) * 0.46 - 0.02, 0.17]);
      }
      hb.add(blobs(l, hair));
    }
    if (look.bun) hb.add(blobs([[0, 0.72, -0.5, 0.21], [0, 0.55, -0.45, 0.17]], hair));
    if (look.staff) {
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 2.1, 6), new THREE.MeshStandardMaterial({ color: '#6b4a30', roughness: 1 }));
      s.castShadow = true; this.root.add(s); this.staff = s;
    }
    this.body.scale.setScalar((look.scale ?? 1) * 1.0);
    this.root.add(this.body);
    this.mixer = new THREE.AnimationMixer(this.body);
    this.pose.copy(hb.quaternion);
    this.play('Idle', 0); this.mixer.setTime((phase += 0.77));
  }

  play(name: string, fade = 0.25, once = false) {
    if (this.current === name && !once) return;
    const clip = this.models.clips[name]; if (!clip) throw new Error(`No animation called ${name}`);
    const next = (this.actions[name] ??= this.mixer.clipAction(clip)), prev = this.actions[this.current];
    next.reset(); next.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity); next.clampWhenFinished = once;
    next.play(); if (prev && prev !== next) next.crossFadeFrom(prev, fade, false);
    this.current = name;
    return clip.duration;
  }
  /** Play a gesture once, then return to the resting pose. */
  gesture(name: string) {
    const d = this.play(name, 0.25, true) ?? 1;
    window.setTimeout(() => { if (this.current === name) this.play(this.idle, 0.35); }, Math.max(0.3, d - 0.3) * 1000);
  }
  rest(name: string) { this.idle = name; this.play(name); return this; }
  at(x: number, z: number, turn = this.root.rotation.y) {
    this.root.position.set(x, this.terrain.height(x, z) + this.lift, z); this.root.rotation.y = turn; this.faceAngle = null; return this;
  }
  get pos() { return this.root.position; }
  headPos(v = new THREE.Vector3()) { return this.bones.get('head')!.getWorldPosition(v).add(new THREE.Vector3(0, 0.4, 0)); }
  face(p: { x: number; z: number }) { this.faceAngle = Math.atan2(p.x - this.pos.x, p.z - this.pos.z); }
  walkTo(x: number, z: number, speed = 3.2, stop = 0.15) {
    this.walk?.done();
    return new Promise<void>((done) => { this.walk = { to: new THREE.Vector3(x, 0, z), speed, done, stop }; });
  }
  halt() { this.walk?.done(); this.walk = null; }

  update(dt: number) {
    let to: THREE.Vector3 | null = null, speed = 0, stop = 0.15;
    if (this.walk) { to = this.walk.to; speed = this.walk.speed; stop = this.walk.stop; }
    else if (this.follow) { to = this.follow.target(); stop = this.follow.gap; speed = clamp((Math.hypot(to.x - this.pos.x, to.z - this.pos.z) - stop) * 2.5, 0, 6.5); }
    if (to) {
      const dx = to.x - this.pos.x, dz = to.z - this.pos.z, d = Math.hypot(dx, dz);
      if (d > stop && speed > 0.05) {
        const s = Math.min(speed * dt, d);
        this.pos.x += (dx / d) * s; this.pos.z += (dz / d) * s;
        this.faceAngle = Math.atan2(dx, dz);
        this.play(speed > 4.4 ? 'Running_A' : 'Walking_A');
      } else { this.play(this.idle); if (this.walk) { const w = this.walk; this.walk = null; w.done(); } }
      this.pos.y = this.terrain.height(this.pos.x, this.pos.z) + this.lift;
    }
    if (this.faceAngle !== null) {
      let d = this.faceAngle - this.root.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d));
      this.root.rotation.y += d * damp(9, dt);
    }
    // The mixer only writes bones whose animated value changed, so last frame's head turn has to be taken back
    // first. Otherwise it adds up in every calm pose and the head wanders off.
    const hb = this.bones.get('head')!; hb.quaternion.copy(this.pose); this.mixer.update(dt); this.pose.copy(hb.quaternion);
    if (this.staff) { const v = this.root.worldToLocal(this.bones.get('handslot.r')!.getWorldPosition(new THREE.Vector3())); this.staff.position.set(v.x, 1.05, v.z + 0.06); }
    this.attend(dt, hb);
    if (this.speaking > 0) { this.speaking -= dt; hb.rotateX(Math.sin(performance.now() * 0.009) * 0.045); }
  }
  /** Aim the face at whoever we are listening to, whatever the body is doing, within what a neck allows. */
  private attend(dt: number, hb: THREE.Bone) {
    const l = this.lookAt, k = this.gaze, turn = this.root.rotation.y; hb.getWorldQuaternion(Q1);
    const lying = V1.set(0, 1, 0).applyQuaternion(Q1).y < 0.5;
    k.on += ((l && !lying ? 1 : 0) - k.on) * damp(6, dt); if (k.on < 0.01) { k.yaw = k.pitch = 0; return; }
    if (l && !lying) {
      const eye = this.headPos(V1), to = l instanceof Actor ? l.headPos(V2) : V2.copy(l), dx = to.x - eye.x, dz = to.z - eye.z;
      const at = Math.atan2(dx, dz), d = Math.atan2(Math.sin(at - turn), Math.cos(at - turn));
      if (Math.abs(d) > 0.5 && this.idle === 'Idle' && !this.walk && !this.follow) this.faceAngle = at;
      k.yaw += (clamp(d, -1.3, 1.3) - k.yaw) * damp(8, dt); k.pitch += (clamp(Math.atan2(to.y - eye.y, Math.hypot(dx, dz)), -0.45, 0.4) - k.pitch) * damp(8, dt);
    }
    Q1.slerp(Q2.setFromEuler(E1.set(-k.pitch, turn + k.yaw, 0, 'YXZ')), k.on * 0.94);
    hb.quaternion.copy(hb.parent!.getWorldQuaternion(Q2).invert().multiply(Q1));
  }
}
