import * as THREE from 'three';
import { Game, V } from '../../engine/game';
import { language, missing, put, register, setLanguage, tr, watch } from '../../engine/i18n';
import { Ctx, load } from './context';
import { epictetus } from './epictetus';
import { epilogue } from './epilogue';
import { hierocles } from './hierocles';
import { LESSONS } from './lessons';
import { goat, marcus } from './marcus';
import { seneca } from './seneca';
import { settle, storm } from './storm';
import { AT, LOOKS, MOODS, SPEC, buildWorld } from './world';
import { DE } from './text.de';
import { zeno } from './zeno';

register('de', DE);

const SCENES = [zeno, epictetus, seneca, marcus, hierocles, storm, epilogue];
/** Where a returning player picks the story up again. */
const RESUME = [[3.5, 74.5, 2.6], [-8, 61, -1], [AT.terrace.x - 3, AT.terrace.z - 7, Math.PI], [AT.garden.x + 9, AT.garden.z - 4, 1.8], [AT.hollow.x + 9, AT.hollow.z + 6, 1], [AT.theatre.x + 3, AT.theatre.z - 7, 2.8], [-6.6, 68.4, 2.2]];

export async function startStoicism(canvas: HTMLCanvasElement, progress: (t: number) => void) {
  watch(() => { document.documentElement.lang = language(); document.title = tr('A Good Shipwreck'); });
  const g = new Game(canvas, SPEC, new THREE.Vector2(3, 86));
  await Promise.all([g.models.load(progress), document.fonts.load('800 20px Alegreya'), document.fonts.load('500 20px "Alegreya Sans"')]);
  const w = buildWorld(g); g.player = g.actor(LOOKS.you, 0, 72);
  const old = load(), save = old ?? { stage: 0, notes: {}, helpedFirst: false, goat: false }, c = new Ctx(g, w, save);

  g.sky.set(MOODS.dawn, true); g.player.at(3.5, 74.5, 2.6).rest('Lie_Idle'); g.free = false; g.goal('');
  const wide = innerWidth > innerHeight; g.cut(wide ? V(-7.5, 3.4, 67) : V(-3, 4.6, 64), wide ? V(7, 2.4, 82) : V(5, 3.2, 80));
  g.ui.onSound = () => { g.sound.setMuted(!g.sound.muted); return g.sound.muted; }; if (g.sound.muted) put(document.getElementById('sound')!, 'Sound off');
  g.ui.onLanguage = () => setLanguage(language() === 'de' ? 'en' : 'de');
  g.ui.onLogbook = () => { if (!g.ui.overlay) g.ui.logbook(LESSONS.slice(0, save.stage), LESSONS.length, save.notes, (id, t) => { save.notes[id] = t; c.store(); }, [{ label: 'Start the story again', fn: () => void g.ui.confirm('Start again from the beach? This erases your progress and your notes.', 'Erase and start again', 'Keep playing').then((y) => { if (y) { c.wipe(); location.reload(); } }) }]); };
  g.run();

  const begin = async (stage: number) => {
    g.sound.start(); await g.ui.fade(true, 700); g.ui.hud.hidden = false;
    save.stage = stage; g.terrain.unlocked = stage; c.trimLamp(); w.gates.forEach((x, i) => { if (i < stage) x.open(true); });
    if (stage > 0) { const [x, z, t] = RESUME[stage]; g.player.rest('Idle'); g.place(x, z, t); Object.values(w.cargo).forEach((o) => { o.visible = false; }); if (stage === 6) settle(c); if (save.goat && stage < 6) goat(c, V(x - 2, 0, z - 1)); g.done(t); c.mood((['dawn', 'morning', 'feast', 'fog', 'night', 'storm', 'newday'] as const)[stage], true); void g.ui.fade(false, 900); }
    for (let i = stage; i < SCENES.length; i++) await SCENES[i](c);
  };
  const at = new URLSearchParams(location.search).get('scene'); // ?scene=3 jumps to a scene while developing
  const go = (s: number) => void begin(s).catch((e: unknown) => console.error(e));
  if (import.meta.env.DEV && at !== null) go(Number(at));
  else g.ui.title('A Good Shipwreck', 'You lost everything last night. Walk up the island, meet five Stoics, and find out what the sea could not take.',
    old && old.stage > 0 ? [{ label: 'Continue', fn: () => go(Math.min(old.stage, SCENES.length - 1)) }, { label: 'Start over', fn: () => { save.notes = {}; save.goat = false; c.wipe(); go(0); } }] : [{ label: 'Wake up', fn: () => go(0) }],
    'About half an hour. Best with sound. Your progress is saved in this browser.');
  if (import.meta.env.DEV) Object.assign(window, { g, w, c, MOODS, THREE, missing });
  Object.assign(window, { ready: true });
}
