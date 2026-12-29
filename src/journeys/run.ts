import * as THREE from 'three';
import { chapterTabs } from '../chapters';
import { Game } from '../engine/game';
import { language, missing, put, register, setLanguage, tr, watch } from '../engine/i18n';
import { load, type Save, type Stage } from '../engine/stage';
import type { TerrainSpec } from '../engine/terrain';

export interface Journey<C extends Stage<any, any, S>, S extends Save> {
  key: string; title: string; sub: string; start: string; foot: string; again: string; german: Record<string, string>;
  spec: TerrainSpec; dyeAt: THREE.Vector2; fresh: () => S;
  /** Build the place, put the player in it and point the camera for the title. */
  make: (g: Game, save: S) => C;
  scenes: ((c: C) => Promise<void>)[];
  /** Where a returning player picks the story up again: x, z, direction. */
  resume: number[][]; moods: string[];
  enter?: (c: C, stage: number, x: number, z: number) => void;
}

/** Load one chapter, show its title and play its scenes in order. */
export async function run<C extends Stage<any, any, S>, S extends Save>(j: Journey<C, S>, canvas: HTMLCanvasElement, progress: (t: number) => void) {
  register('de', j.german);
  watch(() => { document.documentElement.lang = language(); document.title = tr(j.title); });
  const g = new Game(canvas, j.spec, j.dyeAt);
  await Promise.all([g.models.load(progress), document.fonts.load('800 20px Alegreya'), document.fonts.load('500 20px "Alegreya Sans"')]);
  const old = load<S>(j.key), save = old ?? j.fresh(), c = j.make(g, save), lessons = c.set.lessons;

  g.ui.onSound = () => { g.sound.setMuted(!g.sound.muted); return g.sound.muted; }; if (g.sound.muted) put(document.getElementById('sound')!, 'Sound off');
  g.ui.onLanguage = () => setLanguage(language() === 'de' ? 'en' : 'de');
  g.ui.onLogbook = () => { if (!g.ui.overlay) g.ui.logbook(lessons.slice(0, save.stage), lessons.length, save.notes, (id, t) => { save.notes[id] = t; c.store(); }, [
    { label: 'Choose a chapter', fn: () => { location.reload(); } },
    { label: 'Start the story again', fn: () => void g.ui.confirm(j.again, 'Erase and start again', 'Keep playing').then((y) => { if (y) { c.wipe(); location.reload(); } }) }]); };
  g.run();

  const begin = async (stage: number) => {
    g.sound.start(); await g.ui.fade(true, 700); g.ui.hud.hidden = false;
    save.stage = stage; g.terrain.unlocked = stage; c.progress(stage, true);
    if (stage > 0) { const [x, z, t] = j.resume[stage]; g.player.rest('Idle'); g.place(x, z, t); j.enter?.(c, stage, x, z); g.done(t); c.mood(j.moods[stage], true); void g.ui.fade(false, 900); }
    for (let i = stage; i < j.scenes.length; i++) await j.scenes[i](c);
  };
  const at = new URLSearchParams(location.search).get('scene'); // ?scene=3 jumps to a scene while developing
  const go = (s: number) => void begin(s).catch((e: unknown) => console.error(e));
  if (import.meta.env.DEV && at !== null) go(Number(at));
  else g.ui.title(j.title, j.sub, old && old.stage > 0 ? [{ label: 'Continue', fn: () => go(Math.min(old.stage, j.scenes.length - 1)) }, { label: 'Start over', fn: () => { Object.assign(save, j.fresh()); c.wipe(); go(0); } }] : [{ label: j.start, fn: () => go(0) }], j.foot, chapterTabs());
  if (import.meta.env.DEV) Object.assign(window, { g, c, THREE, missing });
  Object.assign(window, { ready: true });
}
