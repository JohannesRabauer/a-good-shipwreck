import * as THREE from 'three';
import { V } from '../../engine/game';
import type { Save } from '../../engine/stage';
import { run } from '../run';
import { arch } from './arch';
import { bells } from './bells';
import { Ctx, KEY } from './context';
import { door } from './door';
import { evening } from './evening';
import { look } from './look';
import { mill } from './mill';
import { spring } from './spring';
import { DE } from './text.de';
import { LOOKS, MOODS, SPEC, buildWorld } from './world';

export const start = (canvas: HTMLCanvasElement, progress: (t: number) => void) => run<Ctx, Save>({
  key: KEY, german: DE, title: 'Half a Bridge', start: 'Go down to the river',
  sub: 'One village, two banks, and nobody talks any more. They only shout. Find out what really happened, and help them build the other half.',
  foot: 'About half an hour. Best with sound. Your progress is saved in this browser.',
  again: 'Start again at the river? This erases your progress and your notes.',
  spec: SPEC, dyeAt: new THREE.Vector2(0, 0), fresh: () => ({ stage: 0, notes: {} }),
  make: (g, save) => {
    const w = buildWorld(g); g.player = g.actor(LOOKS.you, 60, 30.4, -1.9); g.sky.set(MOODS.mist, true); g.free = false; g.goal('');
    const wide = innerWidth > innerHeight; g.cut(wide ? V(63, 7.5, 15) : V(76, 12, 12), wide ? V(40, 5.4, -3) : V(40, 5, 0)); return new Ctx(g, w, save);
  },
  scenes: [look, bells, spring, mill, door, arch, evening], moods: ['mist', 'clear', 'noon', 'gold', 'night', 'early', 'feast'],
  resume: [[60, 30.4, -1.9], [29, 24, -1.2], [-13, 42, -1.6], [-62, -13, 2.9], [-3, -33, 1.7], [23, -36, 1.4], [42, -20, 0]],
}, canvas, progress);
