import { V } from '../../engine/game';
import type { Ctx } from './context';
import { AT } from './world';

const E = AT.house;
/** Night. A closed door that opens only to somebody who listens. (Empathy) */
export async function door(c: Ctx) {
  const { g, w } = c; c.mood('night'); g.sound.setMode('night'); g.sound.bed('sea', 0.12); g.sound.bed('wind', 0.12); w.wheel.spin = -0.7;
  c.leave('ilka', 'tamo', 'rik', 'hanne'); const ez = w.door.position.z, ed = c.person('edda', E.x + 0.1, ez - 0.35, 0); ed.root.visible = false; w.door.rotation.y = 0; let open = 0;
  const swing = async (to: number) => { open = Math.max(0, Math.min(5, to)); const a = w.door.rotation.y, b = -[0, 0.14, 0.34, 0.6, 0.95, 1.75][open]; g.sound.soft(); await g.tween(0.7, (t) => { w.door.rotation.y = a + (b - a) * t; }); };
  const shut = () => { void swing(open - 1); g.sound.thud(); };
  g.goal('Go up to the last house'); await g.visit(V(E.x, 0, ez + 2.4), 'Knock', { radius: 2.4, lift: 4 });
  g.free = false; g.player.at(E.x, ez + 2.3, Math.PI); g.player.gesture('Interact'); g.sound.thud(); const tall = innerHeight > innerWidth; g.shot(tall ? V(E.x + 3.4, E.h + 3, ez + 7.4) : V(E.x + 2.8, E.h + 2.7, ez + 5.6), V(E.x + 0.2, E.h + 1.7, ez)); g.raise(tall ? 0.17 : 0.12); await g.wait(1.1);
  await g.say(ed, 'Go away.'); await g.say(null, 'The voice comes from behind the door. The door stays shut.');
  await c.pick(ed, 'You people only come when you want something.', ['I am not like that at all!', 'Are you tired of people who only want something from you?', 'You should get out more.'], 1, ['No. Of course not. Good night.', '', 'And you should go home more.'], shut);
  await swing(1); await g.say(ed, '… Yes. I am. Very tired.', 'I was the ferrywoman. For forty years I took everybody across the river. Then they built a bridge. Then came the flood, and took my boat.');
  await c.pick(ed, 'It was only a boat. That is what they say.', ['You can buy a new one.', 'That is nothing. I once lost a whole ship.', 'Do you miss it, being needed by everybody?'], 2, ['With what? And what for?', 'I see. Then we are talking about you now.', ''], shut);
  await swing(2); await g.say(ed, 'Needed. Yes. That is the word. I had not found it.', 'And then that night…');
  await g.say(null, 'She stops talking. Everything in you wants to say something. Anything.');
  await c.quiet(6, async () => { shut(); await g.say(ed, 'What? … Oh, nothing. Never mind.', 'I only wanted to say: and then that night…'); });
  await swing(3); await g.say(ed, 'That night I stood on the bank, with my lantern. The water was already in the houses. The children were sitting on the roof.', 'I swung the light. Back and forth. All night. So that somebody over there would see that we needed help. Until I could not feel my arm any more.', 'They saw it. I know they saw it. And nobody came.');
  await c.pick(ed, 'Not one of them.', ['But they rang the bell for help themselves!', 'Were you scared for the children? And did you need somebody to come?', 'That was the storm. Nobody could help it.'], 1, ['Don’t explain it to me! I was there! You were not!', '', 'I know that. I know that myself! That was not what I was talking about.'], shut);
  await swing(4); await g.say(ed, 'Yes. … Yes. Scared to death.'); await g.say(null, 'You hear that she is crying. You stay where you are.');
  await c.quiet(5, async () => { await g.say(ed, 'Let me. Just for a moment.'); });
  ed.root.visible = true; await swing(5); g.ui.hush(); await ed.walkTo(E.x + 0.1, ez + 0.75, 1.4); g.frame(ed, 0.95); await g.say(ed, 'You are still here.', 'I have not told that to anybody. They all wanted to cheer me up straight away.');
  await c.pick(ed, 'You know something. I can see it on you.', ['I do. May I tell you what I heard on the other bank?', 'You are all completely wrong about each other!'], 0, ['', 'Slowly. I have only just opened the door. Ask me first if I want to hear it.']);
  await g.say(ed, 'Now, yes. Now I can hear it.'); await g.ask(ed, 'So?', ['A man rang a bell that night. He was calling for help. Until the rope broke.']);
  g.sound.bell(196, 0.12); await g.say(null, 'She looks down at the river for a long time.'); await g.say(ed, 'The bell. That was a call for help?', 'They were calling us. And we were calling them.', 'Take me to the bridge. Now. No. I will get my lantern first.');
  await c.learn(4); g.done(1.4);
}
