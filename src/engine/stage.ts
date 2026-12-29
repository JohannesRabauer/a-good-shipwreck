import type { Actor, Look } from './character';
import { pulse } from './effects';
import type { Game } from './game';
import type { Line } from './i18n';
import type { Mood } from './sky';
import type { Lesson } from './ui';

export interface Save { stage: number; notes: Record<string, string> }
export interface Cast<W extends string, M extends string> { key: string; looks: Record<W, Look>; names: Record<W, string>; moods: Record<M, Mood>; lessons: Lesson[] }
/** A reply told by the narrator instead of spoken by the person. */
export interface Told { tell: string }
export const tell = (text: string): Told => ({ tell: text });

export const load = <S extends Save>(key: string): S | null => { try { const s = JSON.parse(localStorage.getItem(key) ?? 'null') as S | null; return s && typeof s.stage === 'number' ? s : null; } catch { return null; } };

/** What every chapter needs to tell its story: people, light, lessons and a saved game. */
export abstract class Stage<W extends string = string, M extends string = string, S extends Save = Save> {
  cast = new Map<W, Actor>();
  constructor(public g: Game, public save: S, public set: Cast<W, M>) {}
  store() { try { localStorage.setItem(this.set.key, JSON.stringify(this.save)); } catch { /* private mode: play on without saving */ } }
  wipe() { try { localStorage.removeItem(this.set.key); } catch { /* nothing to remove */ } }

  /** Bring a character on stage, or move them if they are already here. */
  person(who: W, x: number, z: number, turn = 0) {
    let a = this.cast.get(who);
    if (!a) { a = this.g.actor(this.set.looks[who], x, z, turn); a.name = this.set.names[who]; this.cast.set(who, a); } else { a.halt(); a.follow = null; a.at(x, z, turn); }
    return a.rest('Idle');
  }
  leave(...who: W[]) { for (const n of who) { const a = this.cast.get(n); if (a) { this.g.remove(a); this.cast.delete(n); } } }
  mood(name: M, instant = false) { this.g.sky.set(this.set.moods[name], instant); }

  /** Ask until the helpful answer is found. Every other answer shows what it leads to. */
  async pick(a: Actor | null, ask: Line, options: string[], right: number, wrong: (string | Told)[], slip?: () => void) {
    for (;;) {
      const i = await this.g.ask(a, ask, options); if (i === right) return;
      this.g.sound.low(); slip?.(); const t = wrong[i]; if (typeof t === 'string') await this.g.say(a, t); else await this.g.say(null, t.tell);
    }
  }

  /** Show how far the story is: lights, gates, whatever the chapter has. */
  abstract progress(stage: number, instant?: boolean): void;
  /** End of a scene: show the page, let the player write, save. */
  async learn(index: number) {
    const l = this.set.lessons[index], { g } = this;
    g.sound.good(); await g.ui.lesson(l, this.save.notes[l.id] ?? '', (t) => { this.save.notes[l.id] = t; this.store(); });
    this.save.stage = index + 1; this.store(); g.terrain.unlocked = index + 1; this.progress(index + 1); pulse(g, g.player.pos);
  }
}
