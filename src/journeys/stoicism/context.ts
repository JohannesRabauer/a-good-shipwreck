import type { Actor } from '../../engine/character';
import { pulse } from '../../engine/effects';
import type { Game } from '../../engine/game';
import { LESSONS } from './lessons';
import { LOOKS, MOODS, type World } from './world';

export type Who = Exclude<keyof typeof LOOKS, 'you'>;
export const NAMES: Record<Who, string> = {
  zeno: 'Zeno', timon: 'Timon', epictetus: 'Epictetus', seneca: 'Seneca', marcus: 'Marcus Aurelius', hierocles: 'Hierocles', crispus: 'Crispus', drusa: 'Drusa',
  gallus: 'Gallus', attia: 'Attia', demetrius: 'Demetrius', nikias: 'Nikias', tanit: 'A stranger', kleio: 'Kleio',
};
export interface Save { stage: number; notes: Record<string, string>; helpedFirst: boolean; goat: boolean }
const KEY = 'shipwreck.stoicism';
export const load = (): Save | null => { try { const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Save | null; return s && typeof s.stage === 'number' ? s : null; } catch { return null; } };

export class Ctx {
  cast = new Map<Who, Actor>();
  goat: { follow: () => void } | null = null;
  constructor(public g: Game, public w: World, public save: Save) {}
  store() { try { localStorage.setItem(KEY, JSON.stringify(this.save)); } catch { /* private mode: play on without saving */ } }
  wipe() { try { localStorage.removeItem(KEY); } catch { /* nothing to remove */ } }

  /** Bring a character on stage, or move them if they are already here. */
  person(who: Who, x: number, z: number, turn = 0) {
    let a = this.cast.get(who);
    if (!a) { a = this.g.actor(LOOKS[who], x, z, turn); a.name = NAMES[who]; this.cast.set(who, a); } else { a.halt(); a.follow = null; a.at(x, z, turn); }
    return a.rest('Idle');
  }
  leave(...who: Who[]) { for (const n of who) { const a = this.cast.get(n); if (a) { this.g.remove(a); this.cast.delete(n); } } }
  mood(name: keyof typeof MOODS, instant = false) { this.g.sky.set(MOODS[name], instant); }
  /** The lamp grows a little with every lesson. */
  trimLamp() { const n = this.save.stage; this.w.lamp.parent!.visible = n > 0; this.w.lamp.power = n > 0 ? 0.55 + n * 0.09 : 0; this.g.ui.setLamps(Math.min(n, LESSONS.length), LESSONS.length); }

  /** End of a scene: show the page, let the player write, save. */
  async learn(index: number) {
    const l = LESSONS[index], { g } = this;
    g.sound.good(); await g.ui.lesson(l, this.save.notes[l.id] ?? '', (t) => { this.save.notes[l.id] = t; this.store(); });
    this.save.stage = index + 1; this.store(); g.terrain.unlocked = index + 1; this.trimLamp(); pulse(g, g.player.pos);
    this.w.gates[index]?.open();
  }
}
