import * as THREE from 'three';
import { Batch } from '../../engine/build';
import { goat } from '../../engine/goat';
import { V } from '../../engine/game';
import type { Ctx } from './context';
import { Shade, type Claim } from './shade';
import { AT } from './world';

const M = AT.hollow, yes = (text: string): Claim => ({ text, added: true }), fact = (text: string): Claim => ({ text, added: false });

/** Fog. Fears take shape; strip away what you added yourself and see what was there. */
export async function marcus(c: Ctx) {
  const { g } = c;
  c.mood('fog'); g.sound.setMode('fog'); g.sound.bed('sea', 0.05); g.sound.bed('wind', 0.2);
  c.leave('crispus', 'drusa', 'zeno'); const em = c.person('marcus', M.x - 2, M.z - 4.6, 0.9); g.goal('Walk into the fog. There is a light ahead'); await g.visit(em, 'Talk'); g.frame(em);
  await g.say(em, 'Stay by the lamp for a moment. The evening fog does strange things here.', 'I am Marcus. I rule an empire. That sounds big. Mostly I read letters about things that went wrong.', 'This fog gives your thoughts a body. I see four of them out there. I think they are yours.');
  await g.say(em, 'Look at my purple cloak. People bow to it. But what is it? Sheep’s wool, dipped in the juice of a shellfish. You sold that juice.', 'They grow when you run away. So I tell myself: stop, Marcus. Walk up to it. Say what is there, and nothing more.', 'Two questions are enough. What happened? And what did I add?'); g.done();

  let done = 0; const goal = () => g.goal(['Shadows looked at: {0} of 4', done]); goal();
  const face = async (x: number, z: number, head: string, claims: Claim[], reveal: (at: THREE.Vector3) => Promise<void> | void) => {
    const s = new Shade(g, x, z, 1.25); await g.visit(s.root.position, 'Stand and look', { radius: 4, lift: 4.6 });
    g.free = false; g.player.play('Idle'); const p = g.player.pos, q = s.root.position, dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz) || 1; g.player.face(q); g.goal('');
    g.shot(V(p.x - (dx / l) * 3 - (dz / l) * 3, p.y + 2.6, p.z - (dz / l) * 3 + (dx / l) * 3), V(q.x, q.y + 1.5, q.z)); await s.question(head, claims); const at = q.clone(); await s.vanish(); await reveal(at); done++; g.done(); goal();
  };
  const things: THREE.Object3D[] = [], show = (o: THREE.Object3D, at: THREE.Vector3) => { o.position.copy(at); g.scene.add(o); things.push(o); };
  await Promise.all([
    face(M.x + 7, M.z - 6, 'This one whispers: she hates you. Which of these did you add?', [fact('Attia walked past you without a word.'), yes('She is angry with you.'), yes('You did something terrible.'), fact('She was carrying a heavy tray.')],
      async (at) => { const b = new Batch(); b.cyl(0.08, 0.12, 2.1, '#6b5440', { p: [0, 1, 0] }, 6).cyl(0.04, 0.06, 1, '#6b5440', { p: [0.35, 1.7, 0], r: [0, 0, -1] }, 5).box(0.75, 1.1, 0.12, '#5f8f6a', { p: [0.3, 1.25, 0.06], r: [0.1, 0, 0.12] }); const o = new THREE.Group(); o.add(b.mesh()); show(o, at); await g.say(null, 'A dead branch. Attia’s shawl is hanging on it to dry.', 'A woman had her hands full. The rest was your own story.'); }),
    face(M.x + 8, M.z + 5, 'This one is heavy. It says: your life is over. Which of these did you add?', [fact('The cargo is gone.'), yes('It will never get better.'), fact('You owe money in two cities.'), yes('You did everything wrong in your life.')],
      async (at) => { const o = g.models.prop('box_large'); o.scale.setScalar(0.75); show(o, at); await g.say(null, 'An empty crate from your own ship. It is still empty. This fear does not just go away.', 'But now it has a size. You can walk around it. You can pick it up.');
        const i = await g.ask(null, 'The cargo is gone. You owe money. What can you do now?', ['Write to the people I owe, and tell them the truth.', 'Hide until they forget me.']); await g.say(null, i === 0 ? 'It is not a nice letter to write. But you already know the first line.' : 'You try to think of a place. But wherever you hide, you have to take yourself along. Better to write that letter.'); }),
    face(M.x - 5, M.z + 8, 'This one is laughing. Which of these did you add?', [yes('They think you are a fool.'), fact('Two people laughed when your arrow missed.'), yes('The whole island is talking about it.'), fact('It was windy.')],
      async (at) => { const o = g.models.prop('barrel_small'); show(o, at); await g.say(null, 'A loose barrel, banging in the wind.', 'Two people laughed for three seconds. You have carried it around all day.'); }),
    face(M.x - 9.5, M.z + 1, 'This one growls. Which of these did you add?', [fact('Something is moving in the dark.'), yes('It is a wolf.'), yes('It has seen you, and it is hungry.'), fact('You cannot see it clearly.')],
      async (at) => { c.save.goat = true; goat(g, at); g.sound.soft(); await g.say(null, 'It is a goat.', 'The goat looks at you as if you had jumped out of the fog. Then it decides to come with you.'); }),
  ]);
  g.goal('Go back to Marcus'); await g.visit(em, 'Talk'); g.frame(em);
  const q = await g.ask(em, 'Four shadows. What was in them?', ['Mostly things I made up.', 'One of them was real.']);
  await g.say(em, q === 0 ? 'Mostly, yes. But one was real.' : 'Yes. One usually is.', 'I will not lie to you. Some things are just hard. I have buried children.');
  const f = await g.ask(em, 'People think I am made of stone.', ['So should I feel nothing?', 'How do you bear it?']);
  await g.say(em, f === 0 ? 'No, no. The first pain comes to everyone. The heart beats fast. The tears come. That is only the body doing its work.' : 'I let the first pain come. The heart beats fast. The tears come. That is only the body doing its work. I do not fight it.', 'Then a voice says: this is the end of everything! That is the second pain. That one I make myself. So I tell myself: add nothing, Marcus.',
    'And I keep things small. The cucumber is bitter? Put it down. There are thorns on the path? Walk around them. That is enough.', 'Every morning I tell myself: today you will meet rude people. They cannot make you rude. Only you can do that.', 'Go on up. Above the fog the night is clear.');
  await c.learn(3); g.done(0.9);
}
