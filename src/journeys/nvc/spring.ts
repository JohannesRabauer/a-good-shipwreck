import * as THREE from 'three';
import { V } from '../../engine/game';
import { goat } from '../../engine/goat';
import type { Told } from '../../engine/stage';
import type { Actor } from '../../engine/character';
import type { Ctx } from './context';
import { AT } from './world';

const Q = AT.spring;
interface Pull { ask: string; options: string[]; right: number; wrong: (string | Told)[]; reply: string }
const MILA: Pull[] = [
  { ask: 'The goat sleeps at MY house tonight!', options: ['You had her yesterday!', 'What would you do with her?', 'Share her. Be nice.'], right: 1, wrong: ['Did not! Jon had her! He ALWAYS has her!', '', 'Then HE can be nice!'], reply: 'Milk her. Early, when it is still dark.' },
  { ask: 'Really, really early.', options: ['And why is the milk so important?', 'Then buy some milk.'], right: 0, wrong: ['', 'We don’t have any money. Did you not know that?'], reply: 'It is for Grandma. She is ill. She can only keep warm milk down.' },
];
const JON: Pull[] = [
  { ask: 'No! She sleeps at MINE! I said it first!', options: ['Mila’s grandma is ill. Give her the goat.', 'What is it like when the goat is with you?', 'Who said it first does not count.'], right: 1, wrong: ['So Mila always gets everything! And nobody asks me!', '', 'It does so count! Everybody knows that!'], reply: 'She snores. And she is warm.' },
  { ask: 'She lies in front of my bed.', options: ['And what is it like without her?', 'A goat belongs in the stable.'], right: 0, wrong: ['', 'YOU belong in the stable!'], reply: 'Dark. Papa works at the mill at night. The house makes noises. Then I am all alone.' },
];

/** Noon at the spring. Draw up what lies under a demand. (Needs) */
export async function spring(c: Ctx) {
  const { g, w } = c; c.mood('noon'); g.sound.setMode('morning'); g.sound.bed('sea', 0.35); g.sound.bed('wind', 0.1);
  const se = c.person('sefa', Q.x + 2.6, Q.z + 4.4, 0.4), mi = c.person('mila', Q.x + 7.2, Q.z - 1.6, 1.4), jo = c.person('jon', Q.x + 7.4, Q.z - 5.6, 1.4), home = V(Q.x + 8.7, 0, Q.z - 3.6); home.y = g.terrain.height(home.x, home.z);
  const away = goat(g, home, () => home), pose = () => { mi.lookAt = jo; jo.lookAt = mi; }; pose();
  const top = w.well.y + 1.7, low = w.well.y + 0.75, bucket = (to: number, sec = 0.9) => { const a = w.bucket.position.y; return g.tween(sec, (t) => { w.bucket.position.y = a + (to - a) * t; }); };
  g.goal('Follow the path to the spring'); await g.visit(se, 'Talk'); g.frame(se);
  await g.say(se, 'Do you hear those two? They have been fighting about the goat since breakfast.', 'I am Sefa. I look after the spring. Both banks drink from it. They just don’t like to think about that.');
  await c.pick(se, 'Who should get the goat?', ['The one who had her last should wait.', 'I don’t know. What do they need her for?', 'Nobody. Then it is fair.'], 1, ['And who had her last? Ask them. You will get two answers.', '', 'Fair, yes. Then two children cry instead of one.']);
  await g.say(se, 'Ah. A good question. You see, the goat is only the rope. What they need is in the bucket, far down.', 'Go to each of them. Don’t give advice. Ask, until the bucket is full.'); g.done(); pose();

  let n = 0; const goal = () => g.goal(['Children asked: {0} of 2', n]); goal();
  const draw = async (a: Actor, pulls: Pull[], found: string, where: THREE.Vector3) => {
    await g.visit(a, 'Talk'); g.frame(a, 0.9);
    for (let i = 0; i < pulls.length; i++) { const p = pulls[i]; await c.pick(a, p.ask, p.options, p.right, p.wrong, () => { g.sound.splash(); }); g.sound.soft(); await g.say(a, p.reply); }
    g.ui.hush(); g.player.lookAt = a.lookAt = null; g.shot(where, V(w.well.x, w.well.y + 1.2, w.well.z), 3); g.raise(0.1); await bucket(low); g.sound.splash(); await g.wait(0.4); await bucket(top, 1.3); g.sound.good(); await g.say(null, found); n++; g.done(); pose(); goal();
  };
  const view = V(w.well.x + 4.6, w.well.y + 3, w.well.z + 4.4);
  await Promise.all([draw(mi, MILA, 'Sefa pulls up the bucket. In it is: that Grandma gets well. Mila needs to help somebody she loves.', view), draw(jo, JON, 'Sefa pulls up the bucket. In it is: not being alone in the dark. Jon needs company, and to feel safe.', view)]);
  g.goal('Go back to Sefa'); await g.visit(se, 'Talk'); g.frame(se);
  await g.say(se, 'So. Up here there is one goat and two children. That does not work out. But down there?');
  await c.pick(se, 'Milk in the morning for Grandma. Somebody with him at night for Jon. What do you suggest?', ['They swap every day.', 'Jon and the goat sleep at Mila’s house.', 'Mila gets the goat. Grandma is more important.'], 1, ['Then every night one of them loses. Look into the bucket again. Do they need the goat, or something else?', '', 'And Jon? He will lie awake and hate Mila. And you too, a little.']);
  g.ui.hush(); mi.face(jo.pos); jo.face(mi.pos); g.shot(V(Q.x + 12.4, Q.h + 2.6, Q.z - 0.4), V(Q.x + 7.4, Q.h + 1, Q.z - 3.6)); mi.gesture('Cheer'); jo.gesture('Cheer'); g.sound.good(); await g.say(mi, 'Jon! You can sleep next to the stove!'); await g.say(jo, 'And the goat can snore for everybody!'); pose();
  g.frame(se); await g.say(se, 'You see? They never wanted the same thing. They only wanted the same goat.', 'Now a harder one. Ilka shouts: “Bero must go!” That is a rope.');
  await c.pick(se, 'What is in the bucket?', ['That Bero goes.', 'Enough water, so that everybody has food in winter.', 'That Bero says sorry.'], 1, ['That is still the rope. If he went tomorrow, would her beds be green?', '', 'Maybe. But a sorry does not fill a pot. Look deeper.']);
  await g.say(se, 'And how do I know that? I guess. And then I ask if I guessed right. People like that better than you would think.', 'Everybody has the same needs. That is the nice thing about it. You can always guess, even with a person you can’t stand.', 'Now go down to the mill. Bero does need something. But he would rather bite his tongue off than say it.');
  await c.learn(2); away(); mi.follow = null; g.done(2.9);
}
