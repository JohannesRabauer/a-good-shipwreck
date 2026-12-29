import * as THREE from 'three';
import { V } from '../../engine/game';
import { goat } from '../../engine/goat';
import { run } from '../run';
import { Ctx, KEY, type Save } from './context';
import { epictetus } from './epictetus';
import { epilogue } from './epilogue';
import { hierocles } from './hierocles';
import { marcus } from './marcus';
import { seneca } from './seneca';
import { settle, storm } from './storm';
import { AT, LOOKS, MOODS, SPEC, buildWorld } from './world';
import { DE } from './text.de';
import { zeno } from './zeno';

export const start = (canvas: HTMLCanvasElement, progress: (t: number) => void) => run<Ctx, Save>({
  key: KEY, german: DE, title: 'A Good Shipwreck', start: 'Wake up',
  sub: 'You lost everything last night. Walk up the island, meet five Stoics, and find out what the sea could not take.',
  foot: 'About half an hour. Best with sound. Your progress is saved in this browser.',
  again: 'Start again from the beach? This erases your progress and your notes.',
  spec: SPEC, dyeAt: new THREE.Vector2(3, 86), fresh: () => ({ stage: 0, notes: {}, helpedFirst: false, goat: false }),
  make: (g, save) => {
    const w = buildWorld(g); g.player = g.actor(LOOKS.you, 0, 72);
    g.sky.set(MOODS.dawn, true); g.player.at(3.5, 74.5, 2.6).rest('Lie_Idle'); g.free = false; g.goal('');
    const wide = innerWidth > innerHeight; g.cut(wide ? V(-7.5, 3.4, 67) : V(-3, 4.6, 64), wide ? V(7, 2.4, 82) : V(5, 3.2, 80));
    return new Ctx(g, w, save);
  },
  scenes: [zeno, epictetus, seneca, marcus, hierocles, storm, epilogue], moods: ['dawn', 'morning', 'feast', 'fog', 'night', 'storm', 'newday'],
  resume: [[3.5, 74.5, 2.6], [-8, 61, -1], [AT.terrace.x - 3, AT.terrace.z - 7, Math.PI], [AT.garden.x + 9, AT.garden.z - 4, 1.8], [AT.hollow.x + 9, AT.hollow.z + 6, 1], [AT.theatre.x + 3, AT.theatre.z - 7, 2.8], [-6.6, 68.4, 2.2]],
  enter: (c, stage, x, z) => { Object.values(c.w.cargo).forEach((o) => { o.visible = false; }); if (stage === 6) settle(c); if (c.save.goat && stage < 6) goat(c.g, V(x - 2, 0, z - 1)); },
}, canvas, progress);
