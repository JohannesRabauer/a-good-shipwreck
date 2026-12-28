import * as THREE from 'three';
import { Flame, pulse } from '../../engine/effects';
import type { Ctx, Who } from './context';
import { AT } from './world';

const C = AT.theatre, RADII = [1.5, 3.7, 6, 8.4, 11];
const spot = (ring: number, a: number) => ({ x: C.x + Math.cos(a) * RADII[ring], z: C.z + Math.sin(a) * RADII[ring] });
interface Step { open: string[]; ask: string; options: string[]; right: number; wrong: string[]; reply: string }
interface Soul { who: Who; ring: number; a: number; steps: Step[]; end: string }

const SOULS: Soul[] = [
  { who: 'timon', ring: 1, a: 2.5, steps: [{ open: ['I will go looking for work on the ships again, I think. I keep imagining their faces when they hear my name.'], ask: 'They will all have heard about the wreck.', options: ['Best not to mention it, then.', 'I will write you a letter. I was there. I know what you did.', 'You will be fine.'], right: 1, wrong: ['That is what I had been planning. It feels like carrying a stone in my mouth.', '', 'People say that. It is what you say on the way to the door.'], reply: 'You would put your name next to mine? Now?' }], end: 'He holds out his lamp. You tip yours to it, and there are two flames.' },
  { who: 'gallus', ring: 2, a: 0.5, steps: [{ open: ['Oh, it is you. No games tonight.', 'It is very quiet without the games, is it not? You can hear yourself.'], ask: 'Nobody ever talks to me in between, you know.', options: ['Perhaps you should find something better to do.', 'Come up to the beacon with us. We could use strong arms.', 'What was that? I was not listening.'], right: 1, wrong: ['Yes. Well. Everybody has advice.', '', 'No. People generally are not.'], reply: 'Me? Strong arms? I do have those. All right. All right!' }], end: 'You did not want him at your table. You can still want him to be well.' },
  { who: 'nikias', ring: 3, a: 3.6, steps: [
    { open: ['You. The purple trader. We have undercut each other for six years, and I never asked your name.', 'If you have come to gloat, do it quickly. I lost a ship too. Same storm.'], ask: 'Well?', options: ['Serves you right.', 'Then you know what last night was like. Is your crew alive?', 'At least prices will go up.'], right: 1, wrong: ['Yes, I expected that. I would have said it too.', '', 'Ha. That is what I would have said. It sounds worse from outside.'], reply: 'All of them. All of them, thank the gods. Nobody else has asked me that. They asked about the cargo.' },
    { open: ['Listen. You still have your seal. We could write that my cargo was yours, and claim it twice.'], ask: 'Nobody would check. We would both be whole again by winter.', options: ['All right. We have suffered enough.', 'No. But I will go with you to the lenders, and we will ask for time together.', 'You disgust me.'], right: 1, wrong: ['Your lamp gutters and nearly dies. You take the words back before he can reach for his pen.', '', 'He nods, slowly, and turns to go. You were right, and you have lost him. You call him back.'], reply: 'No? Together, though. You would do that. Hm. That may be worth more than the ship.' }], end: 'A no can be warm. He holds his lamp steady while you light it.' },
  { who: 'tanit', ring: 4, a: 5.2, steps: [{ open: ['…'], ask: 'She says something in a language you do not know. She is soaked to the skin. She points at the sea, then at her own chest, and holds up two fingers.', options: ['Speak louder and more slowly.', 'Give her your cloak, and point to the fire.', 'Someone who speaks her language ought to deal with this.'], right: 1, wrong: ['She waits politely until you have finished shouting.', '', 'You look around for that someone. The seats are empty.'], reply: '…!' }], end: 'You still do not know her name. She pulls the cloak tight and holds out her lamp with both hands.' },
];

/** Theatre at night. Rings of people; bring each of them one ring closer. */
export async function hierocles(c: Ctx) {
  const { g, w } = c; c.mood('night'); g.sound.setMode('night'); g.sound.bed('sea', 0.18); g.sound.bed('wind', 0.1);
  c.leave('seneca', 'attia', 'demetrius'); const hi = c.person('hierocles', C.x - 1, C.z + 0.6, -1.6), lamps = new Map<Who, Flame>(); w.rings.forEach((r) => { r.material.color.set('#8d86a0'); });
  for (const s of SOULS) { const p = spot(s.ring, s.a), a = c.person(s.who, p.x, p.z); a.face(C); const f = new Flame(g, 0.5, 7, 7); f.power = 0; a.bones.get('handslot.r')!.add(f); lamps.set(s.who, f); }
  g.goal('Climb to the theatre'); await g.visit(hi, 'Talk'); g.frame(hi);
  await g.say(hi, 'Careful, you are standing on your cousins. Look down. Five rings, cut into the floor.', 'I am Hierocles. Not as famous as the emperor, I know. But I draw well.', 'The smallest ring is you: your body, your mind. Then those closest to you. Then neighbours. Then your whole city, rivals included. And the last ring is everyone. Everyone at all.');
  const eat = await g.ask(hi, 'So let us begin in the middle. When did you last eat?', ['Before the wreck, I think.', 'There are more important things.']); await g.say(hi, eat === 0 ? 'Here. Bread, and olives. No arguing.' : 'You are inside the rings too, you know. Here. Bread, and olives.', 'Now look outward. There are four people out there with dark lamps. Go to them. Hear what they need. And draw each of them one ring closer.'); g.done(); ring(0);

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
  const q = await g.ask(hi, 'Four times you gave your flame away. Look at yours. Is it any smaller?', ['No. It is the same.', 'It looks brighter, if anything.']); await g.say(hi, q === 0 ? 'The same. And yet the whole theatre is lighter.' : 'Yes. I have wondered about that for years.');
  const r = await g.ask(hi, 'You have a question. I can tell.', ['Am I supposed to love everybody equally?', 'Do I have to say yes to everyone?']);
  await g.say(hi, r === 0 ? 'No. Your sister is your sister. But you can treat a cousin as a brother, and a neighbour as a cousin. One ring. That is all I ask of anybody.' : 'You just said no to Nikias, and he has never liked you better. Fairness is a kind of closeness too.', 'Zeno and the others will have taught you to be calm. Good. But calm for what? This is for what.');
  g.ui.hush(); g.free = false; g.sky.flash = 1; await g.wait(0.35); g.sound.thunder(); await g.say(hi, 'Ah. There it is. The storm is early.', 'Go. We are right behind you.');
  await c.learn(4); lamps.forEach((f) => f.removeFromParent()); w.rings.forEach((m) => { m.material.color.set('#8d86a0'); m.material.opacity = 0.55; }); g.done(Math.PI - 0.6);
}
