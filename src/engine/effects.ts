import * as THREE from 'three';
import { Batch } from './build';
import type { Game } from './game';

const FLAME_VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`;
const FLAME_FRAG = `
  varying vec2 vUv; uniform float time, seed, power; uniform vec3 inner, outer;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
  float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
  void main(){
    vec2 p = vUv; float t = time*2.2 + seed*10.;
    float w = (n(vec2(p.x*3.+seed, p.y*2.4 - t))-.5)*.55*p.y + (n(vec2(p.x*7., p.y*6. - t*1.9))-.5)*.2*p.y;
    float x = abs(p.x-.5+w)*2.; float shape = mix(.62, .0, pow(p.y, .8)) * smoothstep(0.,.14,p.y);
    float d = smoothstep(shape, shape*.35, x) * step(.001, shape);
    float core = smoothstep(shape*.62, 0., x) * (1.-p.y*.9);
    vec3 c = mix(outer, inner, core); float a = d*power; if (a < .02) discard;
    gl_FragColor = vec4(c*(1.+core*1.3), a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export class Flame extends THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> {
  light?: THREE.PointLight; private base = 0;
  constructor(game: Game, size: number, light = 0, range = 12) {
    super(new THREE.PlaneGeometry(size * 0.75, size), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: FLAME_VERT, fragmentShader: FLAME_FRAG,
      uniforms: { time: game.share.uniforms.time, seed: { value: Math.random() }, power: { value: 1 }, inner: { value: new THREE.Color('#fff0b8') }, outer: { value: new THREE.Color('#ff7a1c') } } }));
    this.geometry.translate(0, size * 0.42, 0); this.renderOrder = 5;
    if (light) { this.base = light; this.light = new THREE.PointLight('#ff9d4d', light, range, 1.7); this.light.position.y = size * 0.6; this.add(this.light); }
    const q = new THREE.Quaternion(), v = new THREE.Vector3();
    this.onBeforeRender = (_r, _s, cam) => {
      this.getWorldPosition(v); const a = Math.atan2(cam.position.x - v.x, cam.position.z - v.z);
      this.parent?.getWorldQuaternion(q).invert(); this.quaternion.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a)); this.updateMatrixWorld();
    };
    game.tick(() => { if (this.light) this.light.intensity = this.base * this.power * (0.9 + 0.1 * Math.sin(game.time * 11 + this.id) + 0.06 * Math.sin(game.time * 23)); this.visible = this.power > 0.02; });
  }
  get power() { return this.material.uniforms.power.value as number; }
  set power(v: number) { this.material.uniforms.power.value = v; }
  tint(inner: string, outer: string) { this.material.uniforms.inner.value.set(inner); this.material.uniforms.outer.value.set(outer); this.light?.color.set(outer); }
}

export function rain(game: Game) {
  const n = game.lite ? 700 : 1600, pos = new Float32Array(n * 6), seed = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const x = Math.random() * 40 - 20, y = Math.random() * 22, z = Math.random() * 40 - 20;
    pos.set([x, y, z, x + 0.12, y, z + 0.05], i * 6); const s = Math.random(); seed.set([s, 0, s, 0.55], i * 4); // both ends share a height, so a streak never tears when it wraps
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('seed', new THREE.BufferAttribute(seed, 2));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time: game.share.uniforms.time, a: { value: 0 } },
    vertexShader: `attribute vec2 seed; uniform float time; void main(){ vec3 p = position; p.y = mod(p.y - time*(22.+seed.x*8.), 22.) - 8. + seed.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.); }`,
    fragmentShader: `uniform float a; void main(){ gl_FragColor = vec4(.72,.8,.92,a*.17); }` });
  const l = new THREE.LineSegments(g, m); l.frustumCulled = false; game.scene.add(l);
  game.tick(() => { m.uniforms.a.value = game.sky.n.rain; l.visible = game.sky.n.rain > 0.02; l.position.copy(game.camera.position); });
}

/** A ring of light that opens on the ground, used when a lesson lands. */
export function pulse(game: Game, at: THREE.Vector3, color = '#ffc46b', size = 9, sec = 1.6) {
  const m = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 64), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(2), transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  m.rotation.x = -Math.PI / 2; m.position.copy(at).y += 0.15; game.scene.add(m);
  void game.tween(sec, (t) => { m.scale.setScalar(0.3 + t * size); m.material.opacity = 1 - t; }).then(() => { game.scene.remove(m); m.geometry.dispose(); m.material.dispose(); });
}

/** The oil lamp in the player's hand. Its group is hidden until a story turns it on. */
export function oilLamp(g: Game) {
  const lampB = new Batch(); lampB.cyl(0.16, 0.1, 0.12, '#b5673f', {}, 10).box(0.16, 0.08, 0.14, '#b5673f', { p: [0, 0, 0.18] }); const lampG = new THREE.Group(); lampG.add(lampB.mesh()); const lamp = new Flame(g, 0.45); lamp.position.set(0, 0.04, 0.2); lampG.add(lamp); lamp.power = 0; lampG.visible = false; lampG.name = 'lamp';
  lampG.userData.attach = true; g.scene.add(lampG); g.tick(() => { if (!g.player) return; const v = new THREE.Vector3(); g.player.bones.get('handslot.l')!.getWorldPosition(v); lampG.position.copy(v); lampG.rotation.y = g.player.root.rotation.y; const f = lampG.rotation.y; g.lampLight.position.set(v.x + Math.sin(f) * 0.9, v.y + 0.75, v.z + Math.cos(f) * 0.9); g.lampLight.intensity = lampG.visible ? lamp.power * 20 * Math.max(0.06, Math.min(1, 1.2 - g.sky.n.sunPower / 2.6)) * (0.94 + 0.06 * Math.sin(g.time * 13)) : 0; });
  return lamp;
}
