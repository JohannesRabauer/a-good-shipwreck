import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Sound } from './audio';
import { put, type Line } from './i18n';
import { Actor, Models, type Look } from './character';
import { clamp, damp, ease, lerp } from './math';
import { Sky } from './sky';
import { Terrain, type TerrainSpec } from './terrain';
import { UI, reduced } from './ui';
import { Water } from './water';

export interface Spot { pos: () => THREE.Vector3; label: string; radius: number; run: () => void; mark: boolean; lift: number }
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export class Game {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(50, 1, 0.1, 1500);
  renderer: THREE.WebGLRenderer;
  models = new Models(); ui = new UI(); sound = new Sound();
  sky: Sky; terrain: Terrain; water: Water;
  share = { uniforms: { time: { value: 0 }, wind: { value: 1 } } };
  player!: Actor; actors: Actor[] = [];
  time = 0; touch = matchMedia('(pointer: coarse)').matches; lite: boolean;
  /** When false the player cannot walk: dialogue, cutscenes, mini-games. */
  free = false;
  private spots = new Set<Spot>(); private ticks = new Set<(dt: number) => void>();
  private composer?: EffectComposer; private ratio = 1;
  yaw = Math.PI; pitch = 0.3; private dist = 8.5; private shotT: { pos: THREE.Vector3; look: THREE.Vector3; rate: number } | null = null;
  private look = new THREE.Vector3(); private lift = 0; private liftTo = 0; private speed = 0; private stepT = 0;
  private keys = new Set<string>(); private stick = { id: -1, x: 0, y: 0, dx: 0, dy: 0 }; private drag = { id: -1, x: 0, y: 0, moved: 0 };
  /** Mini-games read raw pointer state here while `free` is false. */
  pointer = { down: false, x: 0, y: 0, dx: 0, dy: 0 };
  near: Spot | null = null;
  /** The automated playtest calls this to make a sensible move in the current mini-game. */
  bot: (() => void) | null = null;
  lampLight = new THREE.PointLight('#ffb45a', 0, 14, 1.6);

  constructor(public canvas: HTMLCanvasElement, spec: TerrainSpec, dyeAt: THREE.Vector2) {
    this.lite = this.touch || (navigator.hardwareConcurrency ?? 8) <= 4;
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: this.lite, powerPreference: 'high-performance' }));
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    this.ratio = Math.min(devicePixelRatio, this.lite ? 1.5 : 2);
    this.sky = new Sky(this.scene, this.lite ? 1024 : 2048);
    this.terrain = new Terrain(spec); this.scene.add(this.terrain.mesh); if (this.lite) this.terrain.mesh.castShadow = false;
    this.water = new Water(this.scene, this.sky, this.terrain, dyeAt);
    if (!this.lite) {
      const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
      this.composer = new EffectComposer(r, rt);
      this.composer.addPass(new RenderPass(this.scene, this.camera)); this.composer.addPass(new UnrealBloomPass(new THREE.Vector2(4, 4), 0.34, 0.6, 0.92)); this.composer.addPass(new OutputPass());
    }
    this.scene.add(this.lampLight);
    addEventListener('resize', () => this.resize()); this.resize(); this.bindInput();
  }
  resize() {
    const w = innerWidth, h = innerHeight; this.camera.aspect = w / h; this.camera.fov = w < h ? 62 : 50; this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(this.ratio); this.renderer.setSize(w, h, false); this.composer?.setPixelRatio(this.ratio); this.composer?.setSize(w, h);
  }

  private bindInput() {
    const c = this.canvas, dead = () => { this.keys.clear(); this.stick.id = this.drag.id = -1; this.stick.dx = this.stick.dy = 0; this.pointer.down = false; this.ui.stick.hidden = true; };
    addEventListener('keydown', (e) => {
      if ((e.target as HTMLElement).tagName === 'TEXTAREA') return;
      const k = e.key.toLowerCase(); this.keys.add(k);
      if (k.startsWith('arrow') || (k === ' ' && this.free)) e.preventDefault();
      if ((k === 'e' || k === ' ' || k === 'enter') && !e.repeat && this.free && !this.ui.busy) this.use();
    });
    addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase())); addEventListener('blur', dead);
    c.addEventListener('pointerdown', (e) => {
      const p = this.pointer; Object.assign(p, { down: true, x: e.clientX, y: e.clientY, dx: 0, dy: 0 });
      if (e.pointerType !== 'mouse' && this.free && e.clientX < innerWidth * 0.5 && this.stick.id < 0) {
        Object.assign(this.stick, { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 });
        this.ui.stick.hidden = false; this.ui.stick.style.left = `${e.clientX}px`; this.ui.stick.style.top = `${e.clientY}px`;
      } else if (this.drag.id < 0) Object.assign(this.drag, { id: e.pointerId, x: e.clientX, y: e.clientY });
      try { c.setPointerCapture(e.pointerId); } catch { /* synthetic events have no capture */ }
    });
    c.addEventListener('pointermove', (e) => {
      if (e.pointerId === this.stick.id) {
        let dx = (e.clientX - this.stick.x) / 52, dy = (e.clientY - this.stick.y) / 52; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
        this.stick.dx = dx; this.stick.dy = dy; (this.ui.stick.firstElementChild as HTMLElement).style.transform = `translate(${dx * 34}px, ${dy * 34}px)`;
      } else if (e.pointerId === this.drag.id) {
        const dx = e.clientX - this.drag.x, dy = e.clientY - this.drag.y; this.drag.x = e.clientX; this.drag.y = e.clientY;
        this.pointer.dx += dx; this.pointer.dy += dy; this.pointer.x = e.clientX; this.pointer.y = e.clientY;
        if (this.free) { const k = this.touch ? 0.0062 : 0.0045; this.yaw -= dx * k; this.pitch = clamp(this.pitch + dy * k * 0.7, -0.05, 1.1); }
      }
    });
    const up = (e: PointerEvent) => {
      if (e.pointerId === this.stick.id) { this.stick.id = -1; this.stick.dx = this.stick.dy = 0; this.ui.stick.hidden = true; (this.ui.stick.firstElementChild as HTMLElement).style.transform = ''; }
      if (e.pointerId === this.drag.id) { this.drag.id = -1; this.pointer.down = false; }
      if (this.drag.id < 0 && this.stick.id < 0) this.pointer.down = false;
    };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    c.addEventListener('wheel', (e) => { e.preventDefault(); this.dist = clamp(this.dist * (1 + Math.sign(e.deltaY) * 0.1), 4.5, 13); }, { passive: false });
    c.addEventListener('contextmenu', (e) => e.preventDefault());
    this.ui.act.onclick = () => this.use();
  }
  key(...k: string[]) { return k.some((x) => this.keys.has(x)); }
  use() { const n = this.near; if (n && this.free) { this.ui.act.hidden = true; this.near = null; n.run(); } }

  // --- Building blocks for stories -------------------------------------------------
  actor(look: Look, x: number, z: number, turn = 0) { const a = new Actor(this.models, look, this.terrain); a.at(x, z, turn); this.scene.add(a.root); this.actors.push(a); return a; }
  remove(a: Actor) { this.scene.remove(a.root); this.actors = this.actors.filter((x) => x !== a); }
  tick(fn: (dt: number) => void) { this.ticks.add(fn); return () => { this.ticks.delete(fn); }; }
  wait(sec: number) { return new Promise<void>((res) => { let t = 0; const off = this.tick((dt) => { t += dt; if (t >= sec) { off(); res(); } }); }); }
  until(ok: () => boolean) { return new Promise<void>((res) => { const off = this.tick(() => { if (ok()) { off(); res(); } }); }); }
  tween(sec: number, fn: (t: number) => void) {
    return new Promise<void>((res) => { let t = 0; const off = this.tick((dt) => { t = Math.min(1, t + dt / sec); fn(ease(t)); if (t >= 1) { off(); res(); } }); });
  }
  spot(pos: THREE.Vector3 | (() => THREE.Vector3), label: string, run: () => void, { radius = 2.6, mark = true, lift = 2.9 } = {}) {
    const s: Spot = { pos: typeof pos === 'function' ? pos : () => pos, label, run, radius, mark, lift }; this.spots.add(s); return () => { this.spots.delete(s); if (this.near === s) this.near = null; };
  }
  /** Wait until the player walks up to something and uses it. */
  visit(target: Actor | THREE.Vector3, label: string, opt = {}) {
    return new Promise<void>((res) => {
      const off = this.spot(target instanceof Actor ? () => target.pos : target, label, () => { off(); res(); }, opt);
    });
  }
  goal(t: Line) { this.ui.setGoal(t); }

  /** Cinematic camera. Call `release` to hand it back to the player. */
  shot(pos: THREE.Vector3, look: THREE.Vector3, rate = 2.2) { this.shotT = { pos, look, rate: reduced ? 40 : rate }; }
  cut(pos: THREE.Vector3, look: THREE.Vector3) { this.shotT = { pos, look, rate: 2.2 }; this.camera.position.copy(pos); this.look.copy(look); }
  release(yaw?: number) { if (yaw !== undefined) this.yaw = yaw; this.shotT = null; this.liftTo = 0; this.free = true; }
  /** Things a camera should not look through. */
  private peek = 0; private room = 1; private roomTo = 1;
  private solids: THREE.Object3D[] = []; private ray = new THREE.Raycaster();
  private clear(from: THREE.Vector3, to: THREE.Vector3) {
    if (!this.solids.length) this.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !(m as THREE.SkinnedMesh).isSkinnedMesh && !(m as THREE.InstancedMesh).isInstancedMesh && m.castShadow && m.parent === this.scene && m !== this.terrain.mesh) this.solids.push(m); });
    const d = to.clone().sub(from), l = d.length(); this.ray.set(from, d.normalize()); this.ray.far = l;
    return Math.min(1, (this.ray.intersectObjects(this.solids, false)[0]?.distance ?? l) / l);
  }
  /** Two people talking, seen from the side so both faces show, from the spot with the clearest view of both. */
  frame(a: Actor, close = 1) {
    this.free = false; const p = this.player.pos, q = a.pos; let dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz);
    if (l < 0.05) { dx = 0; dz = 1; l = 1; } dx /= l; dz /= l;
    if (l < 2) { p.x = q.x - dx * 2; p.z = q.z - dz * 2; this.terrain.constrain(p); p.y = this.terrain.height(p.x, p.z) + this.player.lift; l = 2; } // room for two heads
    const upright = innerHeight > innerWidth, gap = Math.min(l, 4), look = V(q.x - dx * gap * 0.5, q.y + 1.35, q.z - dz * gap * 0.5);
    const heads = [V(p.x, p.y + 1.6, p.z), V(q.x, q.y + 1.5, q.z)], others = this.actors.filter((o) => o !== a && o !== this.player);
    let best: THREE.Vector3 | null = null, score = -1e9;
    for (const side of [-1, 1]) for (const along of [0, 0.35, -0.35]) for (const far of [1, 0.8]) {
      const r = 4.5 * close * far * (upright ? 1.45 : 1), sx = -dz * side, sz = dx * side, n = Math.hypot(1, along);
      const pos = V(look.x + ((sx + dx * along) / n) * r, 0, look.z + ((sz + dz * along) / n) * r); pos.y = Math.max(q.y + 2.3, this.terrain.height(pos.x, pos.z) + 1.2);
      let s = -Math.abs(along) * 0.6 - (1 - far) - pos.distanceTo(this.camera.position) * 0.01;
      for (const h of heads) {
        // A column just beside the line of sight still fills half the picture, so look past both sides of each head.
        for (const o of [-0.55, 0, 0.55]) if (this.clear(V(h.x + dx * o, h.y, h.z + dz * o), pos) < 0.98) s -= 1.5;
        for (const o of others) { const t = clamp(((o.pos.x - pos.x) * (h.x - pos.x) + (o.pos.z - pos.z) * (h.z - pos.z)) / ((h.x - pos.x) ** 2 + (h.z - pos.z) ** 2), 0, 0.92), d = Math.hypot(pos.x + (h.x - pos.x) * t - o.pos.x, pos.z + (h.z - pos.z) * t - o.pos.z); if (d < 0.9) s -= 1.2; }
      }
      if (s > score) { score = s; best = pos; }
    }
    this.shot(best!, look); this.raise(upright ? 0.16 : 0.1);
    this.player.face(q); a.face(p); this.meet(a);
  }
  /** The player and this person look at each other. Every spoken line does this, so whoever talks has the attention. */
  private meet(a: Actor) {
    if (a === this.player) return; this.player.lookAt = a; a.lookAt = this.player;
    if (/Walking|Running/.test(this.player.current)) this.player.play(this.player.idle);
  }
  /** Everyone stops looking at each other, or turns to one thing. */
  watch(at: THREE.Vector3 | null, who = this.actors) { for (const a of who) a.lookAt = at; }
  /** Shift the picture up by a share of the screen height, to leave room for text below. */
  raise(k: number) { this.liftTo = k; }
  async say(a: Actor | null, ...lines: Line[]) {
    this.free = false;
    if (a) this.meet(a);
    for (const t of lines) { if (a) { a.speaking = Math.min(4, t.length * 0.05); if (Math.random() < 0.4 && a.idle === 'Idle') a.gesture('Interact'); } await this.ui.say(a?.name ?? '', t); }
  }
  async ask(a: Actor | null, text: Line, options: string[], spoiled?: { index: number; instead: string }) {
    this.free = false; if (a) { this.meet(a); a.speaking = 2; } const i = await this.ui.choose(a?.name ?? '', text, options, spoiled); this.sound.soft(); return i;
  }
  done(yaw?: number) { this.ui.hush(); this.watch(null); this.release(yaw); }
  place(x: number, z: number, turn: number) { this.player.at(x, z, turn); this.yaw = turn; this.camera.position.set(x - Math.sin(turn) * 8, this.player.pos.y + 4, z - Math.cos(turn) * 8); this.look.copy(this.player.pos).y += 1.6; }

  // --- Loop ------------------------------------------------------------------------
  private move(dt: number) {
    let x = 0, z = 0;
    if (this.free && !this.ui.busy) {
      x = Number(this.key('d', 'arrowright')) - Number(this.key('a', 'arrowleft')) + this.stick.dx; z = Number(this.key('w', 'arrowup')) - Number(this.key('s', 'arrowdown')) - this.stick.dy;
    }
    const l = Math.hypot(x, z), want = l > 0.12 ? Math.min(1, l) * 6.6 : 0; this.speed += (want - this.speed) * damp(10, dt);
    const p = this.player;
    if (want > 0) {
      const a = this.yaw + Math.atan2(-x, z); p.face({ x: p.pos.x + Math.sin(a), z: p.pos.z + Math.cos(a) });
      p.pos.x += Math.sin(a) * this.speed * dt; p.pos.z += Math.cos(a) * this.speed * dt; this.terrain.constrain(p.pos);
      p.pos.y = this.terrain.height(p.pos.x, p.pos.z) + p.lift; p.play(this.speed > 3.6 ? 'Running_A' : 'Walking_A', 0.18);
      // Drift the camera round behind the player when they turn, so one thumb is enough.
      const off = Math.atan2(Math.sin(a - this.yaw), Math.cos(a - this.yaw)); if (this.drag.id < 0 && Math.abs(off) < 2.4) this.yaw += off * dt * (this.touch ? 1.1 : 0.7);
      this.stepT -= dt; if (this.stepT < 0) { this.stepT = 0.3; this.sound.step(); }
    } else if (this.free) p.play(p.idle, 0.2);
  }
  private aim(dt: number) {
    const p = this.player.pos, c = this.camera;
    if (this.shotT) { const k = damp(this.shotT.rate, dt); c.position.lerp(this.shotT.pos, k); this.look.lerp(this.shotT.look, k); }
    else {
      // Pull in when a tent or a column comes between the camera and the player.
      this.peek -= dt; if (this.peek < 0) { this.peek = this.lite ? 0.25 : 0.12; const c0 = Math.cos(this.pitch); this.roomTo = Math.max(0.35, this.clear(V(p.x, p.y + 1.7, p.z), V(p.x - Math.sin(this.yaw) * c0 * this.dist, p.y + 1.7 + Math.sin(this.pitch) * this.dist, p.z - Math.cos(this.yaw) * c0 * this.dist)) * 0.95); }
      this.room += (this.roomTo - this.room) * damp(5, dt); const dist = this.dist * this.room;
      const cp = Math.cos(this.pitch), k = damp(7, dt);
      const to = V(p.x - Math.sin(this.yaw) * cp * dist, p.y + 1.7 + Math.sin(this.pitch) * dist, p.z - Math.cos(this.yaw) * cp * dist);
      to.y = Math.max(to.y, this.terrain.height(to.x, to.z) + 1.1); c.position.lerp(to, k); this.look.lerp(V(p.x, p.y + 1.7, p.z), damp(10, dt));
    }
    c.lookAt(this.look);
    this.lift += (this.liftTo - this.lift) * damp(3, dt);
    if (this.lift > 0.002) c.setViewOffset(innerWidth, innerHeight, 0, innerHeight * this.lift, innerWidth, innerHeight); else if (c.view?.enabled) c.clearViewOffset();
  }
  private marks() {
    const ui = this.ui, p = this.player.pos; let near: Spot | null = null, nd = 1e9, goal: Spot | null = null, gd = 1e9;
    if (this.free && !ui.busy) for (const s of this.spots) {
      const q = s.pos(), d = Math.hypot(q.x - p.x, q.z - p.z); if (d < s.radius && d < nd) { near = s; nd = d; } if (s.mark && d < gd) { goal = s; gd = d; }
    }
    if (near !== this.near) { this.near = near; ui.act.hidden = !near; if (near) put(ui.act, near.label); }
    if (!near) ui.act.hidden = true; else ui.act.hidden = false;
    const show = goal && goal !== near; ui.marker.hidden = !show; if (!show) return;
    const v = goal!.pos().clone(); v.y += goal!.lift; v.project(this.camera);
    let x = v.x, y = v.y; const behind = v.z > 1; if (behind) { x = -x; y = -1; }
    const m = 0.86, off = behind || Math.abs(x) > m || Math.abs(y) > 0.8; x = clamp(x, -m, m); y = clamp(y, -0.7, 0.8);
    ui.marker.classList.toggle('off', off);
    ui.marker.style.transform = `translate(${((x + 1) / 2) * innerWidth}px, ${((1 - y) / 2) * innerHeight}px)`; ui.marker.style.setProperty('--turn', `${off ? Math.atan2(-y, x) + Math.PI / 2 : Math.PI}rad`);
    ui.marker.dataset.far = gd > 12 ? `${Math.round(gd)} m` : '';
  }
  step(dt: number) {
    this.time += dt; this.share.uniforms.time.value = this.time;
    for (const f of [...this.ticks]) f(dt);
    if (this.player) { this.move(dt); for (const a of this.actors) a.update(dt); this.aim(dt); this.marks();  }
    this.sky.update(dt, this.time, this.player?.pos ?? this.look, this.camera.position); this.water.update(this.time);
    this.pointer.dx = this.pointer.dy = 0;
  }
  private slow = 0;
  run() {
    let last = performance.now();
    this.renderer.setAnimationLoop(() => {
      const now = performance.now(), raw = (now - last) / 1000; last = now; const dt = Math.min(raw, 0.05); this.step(dt);
      if (this.composer) this.composer.render(dt); else this.renderer.render(this.scene, this.camera);
      // If the device keeps falling behind, trade sharpness for smoothness.
      this.slow = lerp(this.slow, raw > 0.03 && raw < 0.4 ? 1 : 0, 0.02); if (this.slow > 0.75 && this.ratio > 0.8) { this.ratio = Math.max(0.75, this.ratio * 0.82); this.slow = 0; this.resize(); }
    });
  }
}
