import { V } from '../../engine/game';
import type { Ctx } from './context';

interface Word { text: string; real: boolean; told: string[]; ask?: string; options?: string[]; right?: number; wrong?: string[]; then?: string }
const WORDS: Word[] = [
  { text: '“I am scared.”', real: true, told: ['Hear that? It goes on and on. It comes from inside.'] },
  { text: '“I feel ignored.”', real: false, told: ['Clonk. “Ignored” says: they ignore me. That is about them. So what is inside you?'], ask: 'Somebody walks past you and does not say hello. How is that, inside?', options: ['I feel badly treated.', 'I am lonely.', 'I feel unimportant to them.'], right: 1, wrong: ['Clonk. Who is treating you? There is somebody else in there again.', '', 'Clonk. That is what you think they think. Go one step deeper.'], then: 'Lonely. Oh, that one rings. And nobody can say: no, you are not.' },
  { text: '“I feel that he is selfish.”', real: false, told: ['Clonk. You can say “I feel” first, and it is still only an opinion about him.'], ask: 'He took the last bread. What is going on inside you?', options: ['I am angry. And hungry.', 'I feel that it was unfair.', 'I feel like he is a pig.'], right: 0, wrong: ['', 'Clonk. “I feel that…” A thought always comes after that. Try it without “that”.', 'Clonk. Poor pig. And what about you?'], then: 'Angry! Good and loud. Anger is a real feeling. You are allowed to have it.' },
  { text: '“I am so relieved.”', real: true, told: ['Lovely. The good ones ring too. People forget to say them.'] },
  { text: '“I feel cheated.”', real: false, told: ['Clonk. “Cheated” needs a cheat. You are pointing at somebody.'], ask: 'A friend does not keep a promise. What is under “cheated”?', options: ['I feel used.', 'I am hurt and disappointed.', 'I feel betrayed.'], right: 1, wrong: ['Clonk. And who used you? You are pointing again.', '', 'Clonk. That is just “cheated” in a nicer coat.'], then: 'Hurt and disappointed. Two at once! You often find a second one if you wait a little.' },
];

/** Bright day. Feelings ring, hidden judgements only go clonk. (Feelings) */
export async function bells(c: Ctx) {
  const { g, w } = c; c.mood('clear'); g.sound.setMode('morning'); g.sound.bed('sea', 0.08); g.sound.bed('wind', 0.12);
  const ta = c.person('tamo', -2.4, 38.4, 1.2); g.goal('Follow the path to the bells'); await g.visit(ta, 'Talk'); g.frame(ta);
  await g.say(ta, 'Louder, please! Forty years of bells! My ears are… what? Oh. You have not said anything yet.', 'I am Tamo. I make bells. Do you want to hear something funny? You can say words into them.', 'If you say a real feeling, the bell rings. If you only say a thought about somebody else, it goes clonk.', 'Most people don’t know the difference. Try it! I have put a sentence on each of the five small ones.'); g.done();
  let n = 0; const goal = () => g.goal(['Bells tried: {0} of 5', n]); goal();
  await Promise.all(WORDS.map(async (x, i) => {
    const b = w.bells[i], p = b.root.position, dx = ta.pos.x - p.x, dz = ta.pos.z - p.z, l = Math.hypot(dx, dz), at = V(p.x + (dx / l) * 1.9, 0, p.z + (dz / l) * 1.9);
    await g.visit(at, 'Read the sentence', { radius: 2.2, lift: 3.6 }); g.player.at(at.x, at.z); c.regard(V(p.x, p.y - 0.7, p.z), 4.8, 0.9);
    const guess = await g.ask(null, x.text, ['This will ring.', 'This will go clonk.']); g.ui.hush(); g.player.gesture('Interact'); await g.wait(0.35); b.ring(x.real); await g.wait(x.real ? 1.5 : 0.9);
    await g.say(null, (guess === 0) === x.real ? 'Just as you thought.' : 'You did not expect that.'); g.ui.hush();
    ta.at(at.x - (dz / l) * 1.5 + (dx / l) * 1.3, at.z + (dx / l) * 1.5 + (dz / l) * 1.3); g.frame(ta); await g.say(ta, ...x.told);
    if (x.ask) { await c.pick(ta, x.ask, x.options!, x.right!, x.wrong!, () => b.ring(false)); b.ring(true); await g.say(ta, x.then!); }
    n++; g.done(); goal();
  }));
  g.goal('Talk to Tamo'); await g.visit(ta, 'Talk'); ta.at(-3.2, 35.2); g.player.at(-1, 34.6); g.frame(ta);
  await g.say(ta, 'And the big one up there? I don’t touch it any more. Not since the flood.', 'The water came at night. I ran up here and rang for help. I pulled until the rope broke. And from over there: nobody. Nobody came.', 'I feel let down by those people! There!'); w.bells[5].ring(false); await g.wait(0.7);
  await g.say(ta, '… It went clonk. In front of a visitor. How embarrassing.');
  await c.pick(ta, 'Forty years of bells, and I do that.', ['Were you scared that night?', 'Never mind. They will have had a reason.', 'You should talk to them.'], 0, ['', 'A reason. Yes, yes. Everybody has a reason. That does not help me now.', 'I should. I should also eat less cake.']);
  await g.say(ta, 'Scared? I… yes. I was so scared. The water was up to my knees. I thought: if nobody hears me, we will all drown.');
  await c.pick(ta, 'And when it got light…', ['And now you are angry at them.', 'And then you were sad?', 'But you all survived!'], 1, ['Angry. Yes. But that is only the lid. Look under it.', '', 'Yes, we did. Everybody says that. And then the talk is over.']);
  await g.say(ta, 'Sad. Yes. I had rung for everybody all my life. And that one time, I was alone.'); g.ui.hush(); c.regard(V(w.bells[5].root.position.x, w.bells[5].root.position.y - 1, w.bells[5].root.position.z), 9, 1.5); await g.wait(0.6); w.bells[5].ring(true); await g.wait(2.4);
  g.frame(ta); await g.say(ta, 'Did you hear that? The whole valley can hear that.', 'Follow the path up to the spring. Sefa is there. She will ask you what is under your feelings. She always does that. It is terrible. Go!');
  await c.learn(1); g.done(-1.6);
}
