import * as THREE from 'three';
import { Flame, pulse } from '../../engine/effects';
import type { Ctx, Who } from './context';
import { AT } from './world';

const C = AT.theatre, RADII = [1.5, 3.7, 6, 8.4, 11];
const spot = (ring: number, a: number) => ({ x: C.x + Math.cos(a) * RADII[ring], z: C.z + Math.sin(a) * RADII[ring] });
interface Step { open: string[]; ask: string; options: string[]; right: number; wrong: string[]; reply: string }
interface Soul { who: Who; ring: number; a: number; steps: Step[]; end: string }

const SOULS: Soul[] = [
  { who: 'timon', ring: 1, a: 2.5, steps: [{ open: ['I will look for work on the ships again. I keep seeing their faces when they hear my name.'], ask: 'They all know about the wreck.', options: ['Then do not talk about it.', 'I will write you a letter. I was there. I know what you did.', 'You will be fine.'], right: 1, wrong: ['That was my plan. It feels like a stone in my mouth.', '', 'People say that. They say it when they want to go.'], reply: 'You would put your name next to mine? Now?' }], end: 'He holds out his lamp. You tip yours to it, and there are two flames.' },
  { who: 'gallus', ring: 2, a: 0.5, steps: [{ open: ['Oh! It is you! No games tonight.', 'It is so quiet! You can hear yourself think. Horrible!'], ask: 'Nobody talks to me when there are no games, you know.', options: ['You should find something better to do.', 'Come up to the beacon with us. We need strong arms.', 'What was that? I was not listening.'], right: 1, wrong: ['Yes. Well. Advice. Everybody has advice.', '', 'No. People never listen.'], reply: 'Me? Strong arms? I have strong arms! All right! I am coming!' }], end: 'You did not want him at your table. You can still wish him well.' },
  { who: 'nikias', ring: 3, a: 3.6, steps: [
    { open: ['You. The purple trader. Six years we fought over every price, and I never asked your name.', 'Did you come to laugh? Then be quick. I lost a ship too. Same storm.'], ask: 'Well?', options: ['Serves you right.', 'Then you had a terrible night too. Is your crew alive?', 'At least prices will go up.'], right: 1, wrong: ['Fair enough. I would have said the same.', '', 'Ha. That is what I would say. It sounds worse when I hear it.'], reply: 'All of them. All alive, thank the gods. The others only asked about the cargo. Nobody asked that.' },
    { open: ['Listen. A little business. You still have your seal. We write that my cargo was yours. Then we both get money for it.'], ask: 'Nobody will check. By winter we are both rich again.', options: ['All right. We have suffered enough.', 'No. But let us go to the lenders together and ask for more time.', 'You disgust me.'], right: 1, wrong: ['Your lamp almost goes out. You take the words back before he can write anything down.', '', 'He nods slowly and turns to go. You were right, and you lost him. You call him back.'], reply: 'No? But you would come with me? Hm. That may be worth more than the ship.' }], end: 'A no can be warm. He holds his lamp still while you light it.' },
  { who: 'tanit', ring: 4, a: 5.2, steps: [{ open: ['…'], ask: 'She says something, but you do not know her language. Her clothes are wet. She points at the sea, then at herself, and holds up two fingers.', options: ['Speak louder and more slowly.', 'Give her your cloak, and point to the fire.', 'Somebody who knows her language should help her.'], right: 1, wrong: ['She waits politely until you stop shouting.', '', 'You look around for that somebody. There is only you.'], reply: '…!' }], end: 'You still do not know her name. She pulls the cloak tight and holds out her lamp with both hands.' },
];

/** Theatre at night. Rings of people; bring each of them one ring closer. */
export async function hierocles(c: Ctx) {
  const { g, w } = c; c.mood('night'); g.sound.setMode('night'); g.sound.bed('sea', 0.18); g.sound.bed('wind', 0.1);
  c.leave('seneca', 'attia', 'demetrius'); const hi = c.person('hierocles', C.x - 1, C.z + 0.6, -1.6), lamps = new Map<Who, Flame>(); w.rings.forEach((r) => { r.material.color.set('#8d86a0'); });
  for (const s of SOULS) { const p = spot(s.ring, s.a), a = c.person(s.who, p.x, p.z); a.face(C); const f = new Flame(g, 0.5, 7, 7); f.power = 0; a.bones.get('handslot.r')!.add(f); lamps.set(s.who, f); }
  g.goal('Climb to the theatre'); await g.visit(hi, 'Talk'); g.frame(hi);
  await g.say(hi, 'Careful! You are standing on your cousins. Look down. I drew five rings on the floor.', 'I am Hierocles. I like to do things in order. So let us go in order.', 'First ring: you, your body and your mind. Second ring: your family. Third: your neighbours. Fourth: your whole city. Fifth: every human being.');
  const eat = await g.ask(hi, 'We start in the middle, with you. When did you last eat?', ['Before the wreck, I think.', 'That is not important now.']); await g.say(hi, eat === 0 ? 'Then step one: eat. Here are bread and olives.' : 'It is. You are inside the rings too. So, step one: eat. Here are bread and olives.', 'Step two. Four people are standing out there with dark lamps. Go to each one. Listen to what they need. Then bring them one ring closer. Only one.'); g.done(); ring(0);

  function ring(i: number) { const m = w.rings[i].material; g.sound.chord([i, i + 2, i + 4]); void g.tween(1.2, (t) => { m.color.set('#8d86a0').lerp(new THREE.Color('#ffc05a').multiplyScalar(2), t); m.opacity = 0.55 + 0.45 * t; }); }
  let lit = 0; const goal = () => g.goal(['Lamps lit: {0} of 4', lit]); goal();
  await Promise.all(SOULS.map(async (s) => {
    const a = c.cast.get(s.who)!; await g.visit(a, s.who === 'tanit' ? 'Go to her' : 'Talk'); g.frame(a);
    for (const st of s.steps) {
      const mute = s.who === 'tanit'; await g.say(a, ...st.open);
      for (;;) { const i = await g.ask(mute ? null : a, st.ask, st.options); if (i === st.right) break; const t = st.wrong[i], told = /^(He|She|You|Your) /.test(t); g.sound.low(); if (told && !mute) { w.lamp.power *= 0.4; } await g.say(told ? null : a, t); c.trimLamp(); }
      if (mute) a.gesture('Cheer'); await g.say(a, st.reply);
    }
    const f = lamps.get(s.who)!; void g.tween(1, (t) => { f.power = t; }); pulse(g, a.pos, '#ffc46b', 5); await g.say(null, s.end); lit++; g.done(); goal(); ring(s.ring);
    const p = spot(s.ring - 1 || 1, s.a + (s.ring === 1 ? 0.5 : 0)); await a.walkTo(p.x, p.z, 2.2); a.face(C);
  }));
  g.goal('Go back to the middle'); await g.visit(hi, 'Talk'); g.frame(hi);
  const q = await g.ask(hi, 'Let us check. You gave your flame away four times. Is yours smaller now?', ['No. It is the same.', 'No. It looks brighter.']); await g.say(hi, q === 0 ? 'The same. And now there are five lights here, not one. I like that sum.' : 'Yes. I have checked it many times. It is always like that.');
  const r = await g.ask(hi, 'You have a question. Good. Questions come last. Ask.', ['Do I have to love everybody the same?', 'Do I have to say yes to everyone?']);
  await g.say(hi, r === 0 ? 'No. Nobody can do that. But here is my trick: use a closer name. Call a cousin “brother”. Call a neighbour “cousin”. The name pulls them one ring closer.' : 'No. You said no to Nikias, and now he likes you more than before. Ask yourself: what would I want, if I were him? Then do that.', 'Look at your hands. One hand helps the other. One eye helps the other. People are like that too. We are parts of one body.');
  g.ui.hush(); g.free = false; g.sky.flash = 1; await g.wait(0.35); g.sound.thunder(); await g.say(hi, 'Ah. Thunder. The storm is early. That was not the order I had in mind.', 'Go! We are right behind you. All of us.');
  await c.learn(4); lamps.forEach((f) => f.removeFromParent()); w.rings.forEach((m) => { m.material.color.set('#8d86a0'); m.material.opacity = 0.55; }); g.done(Math.PI - 0.6);
}
