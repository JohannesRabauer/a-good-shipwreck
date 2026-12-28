import * as THREE from 'three';
import type { Game } from '../../engine/game';
import { clamp, damp } from '../../engine/math';
import { put } from '../../engine/i18n';
import { h } from '../../engine/ui';

export interface Claim { text: string; added: boolean }
/** A fear with a body. It grows when you back away and shrinks when you look at it properly. */
export class Shade {
  root = new THREE.Group(); size = 1; want = 1; alive = true; private mat: THREE.ShaderMaterial; private off: () => void; home: THREE.Vector3;
  constructor(private g: Game, x: number, z: number, public scale = 1, chase = true) {
    this.home = new THREE.Vector3(x, g.terrain.height(x, z), z);
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { time: g.share.uniforms.time, a: { value: 1 } },
      vertexShader: `uniform float time; varying float vY; varying vec3 vN, vV; void main(){ vec3 p = position; vY = p.y; float k = .1 + .16*(1.-p.y/3.6); p.x += sin(time*1.9+p.y*2.6)*k; p.z += cos(time*1.5+p.y*3.1)*k; vec4 m = modelViewMatrix*vec4(p,1.); vN = normalMatrix*normal; vV = -m.xyz; gl_Position = projectionMatrix*m; }`,
      fragmentShader: `uniform float a, time; varying float vY; varying vec3 vN, vV; void main(){ float f = abs(dot(normalize(vN), normalize(vV))); float al = smoothstep(.02,.65,f)*smoothstep(0.,1.1,vY)*.93; gl_FragColor = vec4(mix(vec3(.10,.03,.12), vec3(.03,.01,.05), f), al*a); }` });
    const prof = [[1.25, 0], [1.05, 0.7], [0.85, 1.5], [0.95, 2.1], [0.75, 2.5], [0.62, 2.9], [0.55, 3.3], [0.28, 3.62], [0, 3.7]].map(([r, y]) => new THREE.Vector2(r, y));
    const body = new THREE.Mesh(new THREE.LatheGeometry(prof, 18), this.mat); body.renderOrder = 6; this.root.add(body);
    const eye = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd9a0').multiplyScalar(2.2), fog: false, transparent: true });
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), eye); e.scale.y = 1.6; e.position.set(s * 0.2, 3.02, 0.6); e.renderOrder = 7; this.root.add(e); }
    this.root.position.copy(this.home); g.scene.add(this.root); let near = 99;
    this.off = g.tick((dt) => {
      const p = g.player.pos, dx = p.x - this.root.position.x, dz = p.z - this.root.position.z, d = Math.hypot(dx, dz);
      if (chase && this.alive && g.free) { // turn your back and it follows
        if (d < 11 && d > near + 0.02) { this.want = clamp(this.want + dt * 0.35, 1, 1.9); if (d > 2.6) { this.root.position.x += (dx / d) * dt * 3; this.root.position.z += (dz / d) * dt * 3; } } else if (d < near - 0.02) this.want = Math.max(0.9, this.want - dt * 0.5);
        near = d; const hx = this.home.x - this.root.position.x, hz = this.home.z - this.root.position.z, hd = Math.hypot(hx, hz); if (d > 12 && hd > 0.1) { this.root.position.x += (hx / hd) * dt * 2; this.root.position.z += (hz / hd) * dt * 2; }
      }
      this.root.position.y = g.terrain.height(this.root.position.x, this.root.position.z); this.size += (this.want - this.size) * damp(3, dt); this.root.scale.setScalar(this.size * this.scale); this.root.rotation.y = Math.atan2(dx, dz);
    });
  }
  /** Ask the player to strike out what they added themselves. */
  async question(head: string, claims: Claim[]) {
    const { g } = this; let left = claims.filter((x) => x.added).length; const full = left; this.want = Math.max(this.size, 1.25); this.alive = false; g.raise(innerHeight > innerWidth ? 0.24 : 0.2);
    const note = h('p', '', head); const list: HTMLButtonElement[] = [];
    await new Promise<void>((res) => {
      claims.forEach((x) => { const b = g.ui.button('', x.text, () => {
        if (x.added) { if (b.classList.contains('gone')) return; b.classList.add('gone'); g.sound.soft(); left--; this.want = 0.3 + 0.9 * (left / full); put(note, left ? 'It got smaller. There is more.' : 'Only what happened is left.'); if (!left) { list.forEach((y, i) => { if (!claims[i].added) y.classList.add('kept'); }); res(); } }
        else { put(note, 'That really happened. Leave it. Which ones did you add?'); g.sound.low(); this.want = Math.min(1.7, this.want + 0.15); b.classList.add('kept'); window.setTimeout(() => left && b.classList.remove('kept'), 900); }
      }); list.push(b); });
      g.ui.tray.replaceChildren(note, ...list); g.bot = () => list.find((b, i) => claims[i].added && !b.classList.contains('gone'))?.click();
    });
    g.bot = null; await g.wait(1.5); g.ui.tray.replaceChildren();
  }
  async vanish() { await this.g.tween(1, (t) => { this.mat.uniforms.a.value = 1 - t; this.want = 0.3 * (1 - t) + 0.02; }); this.off(); this.g.scene.remove(this.root); }
}
