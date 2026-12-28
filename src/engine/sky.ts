import * as THREE from 'three';
import { damp } from './math';

/** Everything that sets the time of day. Colours are CSS hex. */
export interface Mood {
  top: string; horizon: string; sun: string; sunDir: [number, number, number]; sunPower: number;
  ambientSky: string; ambientGround: string; ambient: number;
  fog: number; stars: number; clouds: number; sea: string; seaDeep: string; rain: number;
}
const COLOR_KEYS = ['top', 'horizon', 'sun', 'ambientSky', 'ambientGround', 'sea', 'seaDeep'] as const;
const NUM_KEYS = ['sunPower', 'ambient', 'fog', 'stars', 'clouds', 'rain'] as const;

export class Sky {
  dome: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
  sun = new THREE.DirectionalLight('#fff', 1);
  hemi = new THREE.HemisphereLight('#fff', '#888', 1);
  fog = new THREE.FogExp2('#fff', 0.005);
  sunDir = new THREE.Vector3(0, 1, 0);
  c = Object.fromEntries(COLOR_KEYS.map((k) => [k, new THREE.Color()])) as Record<(typeof COLOR_KEYS)[number], THREE.Color>;
  n = Object.fromEntries(NUM_KEYS.map((k) => [k, 0])) as Record<(typeof NUM_KEYS)[number], number>;
  flash = 0;
  private target!: Mood;
  private tDir = new THREE.Vector3();
  private tmp = new THREE.Color();
  rate = 0.8;

  constructor(scene: THREE.Scene, shadowSize: number) {
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(700, 32, 20), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: {
        top: { value: this.c.top }, horizon: { value: this.c.horizon }, sunCol: { value: this.c.sun }, sunDir: { value: this.sunDir },
        stars: { value: 0 }, clouds: { value: 0 }, time: { value: 0 }, flash: { value: 0 }, sunPower: { value: 1 },
      },
      vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
      fragmentShader: `
        varying vec3 vDir; uniform vec3 top, horizon, sunCol, sunDir; uniform float stars, clouds, time, flash, sunPower;
        float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
        float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); }
        float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
          return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }
        float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<4;i++){ s+=a*n2(p); p=p*2.03+7.; a*=.5; } return s; }
        void main(){
          vec3 d = normalize(vDir); float e = max(d.y, 0.);
          vec3 col = mix(horizon, top, 1. - pow(1. - min(e*1.35,1.), 2.6));
          float s = max(dot(d, normalize(sunDir)), 0.);
          col += sunCol * (pow(s, 6.)*.16 + pow(s, 60.)*.35) * min(sunPower, 1.6) * .6;
          col = mix(col, sunCol*1.6 + .25, smoothstep(.9989, .9993, s));
          vec3 g = d*190.; vec3 id = floor(g); float r = h3(id);
          float star = step(.9972, r) * smoothstep(.55, .1, length(fract(g)-.5)) * (.6+.4*sin(time*2.+r*900.));
          col += star * stars * smoothstep(.02,.3,e) * 1.4;
          vec2 cp = d.xz / (e + .16) * 1.1 + time*.006;
          float c = smoothstep(.62 - clouds*.34, .95 - clouds*.25, fbm(cp*1.5));
          vec3 cc = mix(horizon*1.06, sunCol*.55 + horizon*.6, pow(s,3.)*.7);
          if (clouds > 1.) cc = mix(top, horizon, fbm(cp*3.));
          col = mix(col, cc, c * smoothstep(.0,.22,e) * .75);
          col += flash * vec3(.5,.55,.7) * (.35 + c*.6);
          gl_FragColor = vec4(col, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    this.dome.renderOrder = -10; this.dome.frustumCulled = false;
    scene.add(this.dome, this.sun, this.sun.target, this.hemi);
    scene.fog = this.fog;
    const sh = this.sun.shadow;
    this.sun.castShadow = true; sh.mapSize.set(shadowSize, shadowSize);
    Object.assign(sh.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 190 });
    sh.bias = -0.0006; sh.normalBias = 0.05;
  }

  set(m: Mood, instant = false) {
    this.target = m; this.tDir.set(...m.sunDir).normalize();
    if (instant) this.step(1);
  }

  private step(k: number) {
    for (const key of COLOR_KEYS) this.c[key].lerp(this.tmp.set(this.target[key]), k);
    for (const key of NUM_KEYS) this.n[key] += (this.target[key] - this.n[key]) * k;
    this.sunDir.lerp(this.tDir, k).normalize();
  }

  update(dt: number, time: number, focus: THREE.Vector3, eye: THREE.Vector3) {
    this.step(damp(this.rate, dt));
    this.flash *= Math.exp(-dt * 5);
    this.dome.position.set(eye.x, 0, eye.z);
    const u = this.dome.material.uniforms;
    u.stars.value = this.n.stars; u.clouds.value = this.n.clouds; u.time.value = time; u.flash.value = this.flash; u.sunPower.value = this.n.sunPower;
    this.sun.color.copy(this.c.sun); this.sun.intensity = this.n.sunPower + this.flash * 2;
    this.hemi.color.copy(this.c.ambientSky); this.hemi.groundColor.copy(this.c.ambientGround); this.hemi.intensity = this.n.ambient + this.flash * 2;
    this.fog.color.copy(this.c.horizon); this.fog.density = this.n.fog;
    // Snap the shadow frustum so shadows don't crawl while walking.
    const f = 2, tx = Math.round(focus.x / f) * f, ty = Math.round(focus.y / f) * f, tz = Math.round(focus.z / f) * f;
    this.sun.target.position.set(tx, ty, tz);
    this.sun.position.set(tx, ty, tz).addScaledVector(this.sunDir, 90);
  }
}
