import type { Game } from '../../engine/game';
import { Stage, type Save as Base } from '../../engine/stage';
import { LESSONS } from './lessons';
import { LOOKS, MOODS, type World } from './world';

export type Who = Exclude<keyof typeof LOOKS, 'you'>;
export const NAMES: Record<Who, string> = {
  zeno: 'Zeno', timon: 'Timon', epictetus: 'Epictetus', seneca: 'Seneca', marcus: 'Marcus Aurelius', hierocles: 'Hierocles', crispus: 'Crispus', drusa: 'Drusa',
  gallus: 'Gallus', attia: 'Attia', demetrius: 'Demetrius', nikias: 'Nikias', tanit: 'A stranger', kleio: 'Kleio',
};
export interface Save extends Base { helpedFirst: boolean; goat: boolean }
export const KEY = 'shipwreck.stoicism';

export class Ctx extends Stage<Who, keyof typeof MOODS, Save> {
  constructor(g: Game, public w: World, save: Save) { super(g, save, { key: KEY, looks: LOOKS, names: NAMES, moods: MOODS, lessons: LESSONS }); }
  /** The lamp grows a little with every lesson. */
  trimLamp() { const n = this.save.stage; this.w.lamp.parent!.visible = n > 0; this.w.lamp.power = n > 0 ? 0.55 + n * 0.09 : 0; this.g.ui.setLamps(Math.min(n, LESSONS.length), LESSONS.length); }
  progress(stage: number, instant = false) { this.trimLamp(); if (instant) this.w.gates.forEach((x, i) => { if (i < stage) x.open(true); }); else this.w.gates[stage - 1]?.open(); }
}
