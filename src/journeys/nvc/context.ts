import * as THREE from 'three';
import { rockGeometry, Batch } from '../../engine/build';
import type { Actor } from '../../engine/character';
import { V, type Game } from '../../engine/game';
import { h } from '../../engine/ui';
import { Stage, type Save } from '../../engine/stage';
import { LESSONS } from './lessons';
import { LOOKS, MOODS, type World } from './world';

export type Who = Exclude<keyof typeof LOOKS, 'you'>;
export const NAMES: Record<Who, string> = { oda: 'Oda', ilka: 'Ilka', tamo: 'Tamo', sefa: 'Sefa', mila: 'Mila', jon: 'Jon', bero: 'Bero', rik: 'Rik', hanne: 'Hanne', edda: 'Edda' };
export const KEY = 'shipwreck.nvc';

/** On a phone held upright the camera looks along the bridge, so both banks fit above each other. */
export const ALONG = { from: V(38, 10.5, 27), to: V(38.8, 2.6, -1) };

export class Ctx extends Stage<Who, keyof typeof MOODS> {
  constructor(g: Game, public w: World, save: Save) { super(g, save, { key: KEY, looks: LOOKS, names: NAMES, moods: MOODS, lessons: LESSONS }); }
  /** The player's lamp only comes out when it is dark. */
  mood(name: keyof typeof MOODS, instant = false) { super.mood(name, instant); const dark = name === 'night' || name === 'feast'; this.w.lamp.parent!.visible = dark; this.w.lamp.power = dark ? 0.8 : 0; }
  progress(stage: number, instant = false) {
    const { w, g } = this; g.ui.setLamps(Math.min(stage, LESSONS.length), LESSONS.length);
    if (stage < 6) w.bridge.set(stage); // every lesson lays one stone on each bank
    if (instant) w.bars.forEach((b, i) => { if (i < stage) b.open(true); }); else w.bars[stage - 1]?.open();
  }

  /** Words fly over the river as a stone. Some land on the other bank, most fall in. */
  async hurl(from: Actor, to: THREE.Vector3, lands: boolean) {
    const { g } = this, b = new Batch(), o = new THREE.Group(); b.add(rockGeometry(4), lands ? '#e0a94e' : '#8f8a80', { s: 0.34 }); o.add(b.mesh()); g.scene.add(o); from.gesture('Interact'); g.sound.whoosh();
    const a = V(from.pos.x, from.pos.y + 1.8, from.pos.z), e = lands ? to.clone().setY(g.terrain.height(to.x, to.z) + 0.3) : V((a.x + to.x) / 2, 0, 0);
    await g.tween(1.1, (t) => { o.position.lerpVectors(a, e, t); o.position.y += Math.sin(t * Math.PI) * 3.4; o.rotation.set(t * 7, t * 4, 0); });
    if (lands) g.sound.thud(); else { g.sound.splash(); ripple(g, e); } window.setTimeout(() => g.scene.remove(o), lands ? 2500 : 0);
  }

  /** Being quiet is something you do. Holds until `sec` seconds pass without the player filling the gap. */
  async quiet(sec: number, interrupted: () => Promise<void>) {
    const { g } = this; let tries = 0;
    for (;;) {
      g.ui.hush(); const bar = h('i'), note = h('p', '', tries ? 'Try again. Say nothing. Just stay.' : 'Say nothing. Just stay.'); let broke = false;
      g.ui.tray.replaceChildren(note, h('div', 'bar', bar), g.ui.button('', 'Say something, anything', () => { broke = true; })); if (!tries) g.bot = () => { broke = true; };
      const t0 = g.time; await g.until(() => { const k = (g.time - t0) / sec; bar.style.width = `${Math.min(1, k) * 100}%`; return broke || k >= 1; }); g.bot = null; g.ui.tray.replaceChildren();
      if (!broke) return; tries++; g.sound.low(); await interrupted();
    }
  }

  /** Look over someone's shoulder at a thing in the world. */
  regard(at: THREE.Vector3, dist = 5.5, up = 2.6) {
    const { g } = this, p = g.player.pos, dx = at.x - p.x, dz = at.z - p.z, l = Math.hypot(dx, dz) || 1; g.free = false; g.player.play(g.player.idle); g.player.face(at); g.player.lookAt = at;
    const tall = innerHeight > innerWidth ? 1.35 : 1; g.shot(V(at.x - (dx / l) * dist * 0.75 * tall - (dz / l) * dist * 0.65 * tall, Math.max(at.y, p.y) + up, at.z - (dz / l) * dist * 0.75 * tall + (dx / l) * dist * 0.65 * tall), at.clone()); g.raise(innerHeight > innerWidth ? 0.18 : 0.12);
  }
}

export function ripple(g: Game, at: THREE.Vector3) {
  for (const d of [0, 0.25]) { const m = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 32), new THREE.MeshBasicMaterial({ color: '#eaf4f2', transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(at.x, 0.12, at.z); m.visible = false; g.scene.add(m);
    void g.wait(d).then(() => { m.visible = true; return g.tween(1.3, (t) => { m.scale.setScalar(0.3 + t * 3); m.material.opacity = 0.8 * (1 - t); }); }).then(() => { g.scene.remove(m); m.geometry.dispose(); m.material.dispose(); }); }
}
