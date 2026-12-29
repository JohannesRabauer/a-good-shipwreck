import * as THREE from 'three';
import type { Actor } from '../../engine/character';
import { pulse } from '../../engine/effects';
import { V } from '../../engine/game';
import { h } from '../../engine/ui';
import { put } from '../../engine/i18n';
import { tell, type Told } from '../../engine/stage';
import { ALONG, ripple, type Ctx, type Who } from './context';

interface Turn { who: Who; shout: string; options: string[]; right: number; wrong: ('' | [Who, string] | Told)[]; reply: [Who, string][] }
const TALK: Turn[] = [
  { who: 'ilka', shout: 'You let our gardens dry out! You don’t care about us!', options: ['She says you are heartless.', 'Three of her five beds are dry. She is worried that there won’t be enough food in winter.', 'She does not mean it like that.'], right: 1, wrong: [['bero', 'Heartless? ME?'], '', ['ilka', 'I do mean it like that! Exactly like that!']], reply: [['bero', 'Three beds? … I did not know that.'], ['ilka', 'Yes. Worried. That is what I am.']] },
  { who: 'bero', shout: 'And who asked about my wheel? Nobody! You only ever want something!', options: ['His wheel was broken for nine days. He was at the end of his strength and needed help.', 'He says you are greedy.', 'He should have said so earlier.'], right: 0, wrong: ['', ['ilka', 'Greedy? We were THIRSTY!'], ['bero', 'There you go! Now it is my fault again!']], reply: [['ilka', 'Broken? For nine days? Why didn’t he say anything?'], ['bero', '… Because I did not want to beg.']] },
  { who: 'ilka', shout: 'He could have just opened his mouth!', options: ['She thinks you are stubborn.', 'Both of you should try harder.', 'She wants to be able to plan. Would you ring her a sign when the gate has to stay shut?'], right: 2, wrong: [['bero', 'Stubborn! She is one to talk!'], tell('“Try harder.” Both of them nod. Neither of them knows what to do now.'), ''], reply: [['bero', 'A sign. Three knocks on the big barrel? You can hear that over there.'], ['ilka', 'Three knocks. Yes. That would really help.']] },
  { who: 'bero', shout: 'All very nice! But I won’t forget the party! You rang bells while we were drowning!', options: ['He heard a bell on the night of the flood. What was that bell?', 'It was not a party, Bero. You are wrong.', 'Let us forget that night.'], right: 0, wrong: ['', ['bero', 'Wrong? I know what I heard!'], ['bero', 'Forget it? I dream about it!']], reply: [['tamo', 'A party? … That was me. I was calling for help. Until the rope broke.'], ['bero', 'For… help?']] },
  { who: 'ilka', shout: 'But you had lanterns! You danced! … I mean, I saw lanterns. They went back and forth.', options: ['Say sorry, Ilka!', 'You see, you were wrong about everything.', 'She saw lanterns. Who was that?'], right: 2, wrong: [['ilka', 'Sorry for what? I only said what I saw!'], tell('She goes red and looks away. You were right. It helps nobody.'), ''], reply: [['edda', 'That was me. I had children on the roof. I was calling you.'], ['ilka', 'You were calling us. … And I stood there and was angry about the light.']] },
];

/** Early morning. Everything at once: be the bridge until there is one. */
export async function arch(c: Ctx) {
  const { g, w } = c, B = w.bridge; c.mood('early'); g.sound.setMode('dawn'); g.sound.bed('sea', 0.28); g.sound.bed('wind', 0.1); B.set(5);
  const be = c.person('bero', 37.6, -13.2, 0), ed = c.person('edda', 44.6, -13.4, 0), oda = c.person('oda', 42.4, -19.6, -2.4), il = c.person('ilka', 38.2, 13.4, Math.PI), ta = c.person('tamo', 42.4, 13.6, Math.PI), all: Partial<Record<Who, Actor>> = { bero: be, edda: ed, ilka: il, tamo: ta };
  c.person('rik', 47.4, -15.6, 0); c.person('hanne', 35, -15.2, 0.3); c.person('mila', 35.4, 14.2, Math.PI); c.person('jon', 45, 14.6, Math.PI);
  g.goal('Go down to the bridge'); await g.visit(oda, 'Talk'); g.frame(oda);
  await g.say(oda, 'They are all here. I don’t know how you did that.', 'Five stones on each side. It takes eight, and then the last one in the middle. If they talk to each other today, I will build. If they shout, I will go home.'); g.done();
  g.goal('Talk to Bero'); await g.visit(be, 'Talk'); g.frame(be);
  await g.say(be, 'YOU! You are not even from here! You go around asking questions, and you make everything worse!', 'Nobody needs you here!'); g.ui.hush(); g.sound.thud(); await g.wait(0.6);
  g.player.lookAt = null; await g.say(null, 'That hurt. An answer is already on your tongue. A sharp one. Wait. First, look at yourself.');
  await c.pick(null, 'What happened?', ['He attacked me.', 'He said: “Nobody needs you here.”', 'He is ungrateful.'], 1, [tell('That is what it feels like. But what would a camera have filmed?'), '', tell('That is what you think of him. What did he say?')]);
  await c.pick(null, 'What do you feel?', ['Hurt. And quite tired.', 'Treated unfairly.', 'That he is an idiot.'], 0, ['', tell('Clonk. Somewhere far away, a bell shakes its head.'), tell('Clonk. That was a very clear clonk.')]);
  await c.pick(null, 'What do you need?', ['That he says sorry.', 'That somebody sees that I am trying.', 'To win.'], 1, [tell('That is the rope. What is in the bucket?'), '', tell('Honest. And if you won, what would you have then?')]);
  await g.say(null, 'There it is. It still hurts a little. But now you are holding it, and not the other way round.'); g.frame(be);
  await c.pick(be, 'Well? Cat got your tongue?', ['Then do your own stuff!', 'That hurt, Bero. I would like to be of use here. Are you scared that it will go wrong today?', 'You are right. I will go.'], 1, ['With pleasure! … Wait. Where are you going? … That came out wrong. Again.', '', 'What? No! Stay here! … I did not say that.']);
  await g.say(be, '… Yes. If it goes wrong today, it will stay like this forever.', 'Stay. Please.'); g.ui.hush();

  // --- One stone for every sentence that gets across.
  const tall = innerHeight > innerWidth, wide = () => { g.shot(tall ? ALONG.from : V(64, 10.5, -9), tall ? ALONG.to : V(39.5, 3.4, -0.6), 2); g.raise(tall ? 0.17 : 0.12); }, close = (a: Actor) => { const s = Math.sign(a.pos.z), k = tall ? 1.35 : 1; g.shot(V(a.pos.x + 3 * k, a.pos.y + 2.2, a.pos.z - s * 4.4 * k), V(a.pos.x - 0.1, a.pos.y + 1.4, a.pos.z), 3.4); g.raise(tall ? 0.18 : 0.12); };
  g.player.at(42.2, -12.2, 0); g.player.rest('Idle'); g.free = false; for (const a of g.actors) { a.follow = null; } const face = () => { for (const [k, a] of c.cast) if (k !== 'oda') a.lookAt = a.pos.z > 0 ? be : il; g.player.lookAt = il; oda.lookAt = il; }; face(); wide(); g.goal(''); const count: Record<string, number> = { '1': 5, '-1': 5 };
  await g.say(null, 'You stand where the bridge ends. You carry sentences across. Only the ones that hold.');
  const lay = async (side: 1 | -1) => {
    const n = count[String(side)]++, m = B.stone(side, n), to = B.slot(side, n), rot = m.rotation.x, from = V(to.x, 7, side * 15); m.visible = true; g.sound.whoosh();
    await g.tween(1.2, (t) => { m.position.lerpVectors(from, to, t); m.position.y += Math.sin(t * Math.PI) * 3; m.rotation.x = rot + (1 - t) * 1.6 * side; }); m.position.copy(to); m.rotation.x = rot; g.sound.thud(); pulse(g, to, '#ffc46b', 4, 1);
  };
  const speak = async (who: Who, t: string) => { const a = all[who]!; close(a); a.speaking = 2; if (a.idle === 'Idle') a.gesture('Interact'); face(); a.lookAt = a.pos.z > 0 ? be : il; await g.ui.say(a.name, t); };
  let turn = 0;
  for (const t of TALK) {
    const from = all[t.who]!, side = Math.sign(from.pos.z) as 1 | -1; await speak(t.who, t.shout);
    for (;;) {
      g.player.lookAt = side > 0 ? be : il; const i = await g.ui.choose('', 'How do you say it to the other bank?', t.options); if (i === t.right) break;
      wide(); g.sound.low(); g.ui.hush(); void c.hurl(g.player, V(40, 0, 0), false); await g.wait(1.2); const r = t.wrong[i]; if (Array.isArray(r)) await speak(r[0], r[1]); else if (r) await g.say(null, r.tell); close(from);
    }
    g.ui.hush(); wide(); await g.wait(0.7); await lay((turn++ % 2 ? -1 : 1)); for (const [who, line] of t.reply) await speak(who, line);
  }
  g.ui.hush(); wide(); g.sound.bell(196, 0.1); await g.say(null, 'Nobody says anything. Both banks look down into the water.'); await c.quiet(5, async () => { await g.say(null, 'They need this moment. Leave it to them.'); });
  await speak('edda', 'We called you.'); await speak('tamo', 'We called you.'); await speak('bero', 'And the bridge was already gone. Nobody COULD come.');
  await g.ui.say('', 'All summer long they were angry about the same night. And both of them had only half of it.'); close(il);
  for (;;) {
    const i = await g.ui.choose('', 'There is one stone missing. What do you ask of them?', ['Everybody should be nice to each other now.', 'Admit it: you were all wrong.', 'Would one from each side take a rope, and we lift the last stone together?']); if (i === 2) break;
    g.sound.low(); await g.ui.say('', i === 0 ? 'They nod. They smile. Nobody moves. Nice is not something you can lift.' : 'It gets quiet, but not in the good way. A stone begins to slip.');
  }
  await speak('ilka', 'I will take one.'); await speak('bero', 'Then I will take the other one. … Careful, it is heavy.'); g.ui.hush(); wide(); await g.wait(0.4); await lay(-1); await key(c);

  // --- The frame goes. Does it hold?
  oda.at(41, -14.4); g.frame(oda); await g.say(oda, 'Now comes the part I like best. I knock the frame away.', 'If they are only pretending to lean on each other, it all comes down now.'); g.ui.hush(); for (const a of g.actors) a.lookAt = B.key.position; if (tall) g.shot(V(64, 10, -4), V(40, 5, 0), 2); else wide(); await g.wait(1);
  g.sound.thud(); void g.tween(1.7, (t) => { B.frame.position.y = -9 * t * t; B.frame.rotation.z = t * 0.05; }).then(() => { B.frame.visible = false; }); await g.wait(0.9); for (const z of [-4, 0, 4]) ripple(g, V(40, 0, z)); g.sound.splash(); await g.wait(1.5);
  await g.say(null, 'Dust. Splinters. A long creak.', 'It holds.'); g.ui.hush(); g.sound.good(); for (const [k, a] of c.cast) if (k !== 'edda') a.gesture('Cheer'); pulse(g, B.key.position, '#ffc46b', 14, 2.2); await g.wait(2);
  await c.learn(5);
}

/** Two ropes, one stone. Let go when it hangs in the middle. */
async function key(c: Ctx) {
  const { g, w } = c, m = w.bridge.key, home = m.position.clone(), tall = innerHeight > innerWidth, rm = new THREE.LineBasicMaterial({ color: '#d9c9a0' }), rg = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(12), 3)), ropes = new THREE.LineSegments(rg, rm); ropes.frustumCulled = false; g.scene.add(ropes); m.visible = true;
  g.shot(tall ? V(66, 11, -4) : V(55, 8.6, -3.4), V(40, 6.6, 0), 2); let up = 4.2, sway = 0, amp = 2.4, press = false, robot = false; const note = h('p', '', 'Both sides are pulling. Say “Now” when the stone hangs in the middle.'), draw = () => { m.position.set(home.x, home.y + up, home.z + sway); const p = rg.attributes.position; [[40, 6.2, 12.6], [40, 6.2, -12.6]].forEach(([x, y, z], i) => { p.setXYZ(i * 2, home.x, home.y + up + 0.4, home.z + sway); p.setXYZ(i * 2 + 1, x, y, z); }); p.needsUpdate = true; };
  const t0 = g.time, off = g.tick(() => { sway = Math.sin((g.time - t0) * 1.5) * amp; draw(); }); g.bot = () => { robot = true; }; g.ui.tray.replaceChildren(note, g.ui.button('call', 'Now!', () => { press = true; }));
  for (let n = 0; n < 3;) {
    await g.until(() => press || (robot && Math.abs(sway) < 0.15)); press = false;
    if (Math.abs(sway) < 0.55) { n++; g.sound.thud(); const a = up, b = [2.6, 1.2, 0.35][n - 1], s = amp; await g.tween(0.5, (t) => { up = a + (b - a) * t; amp = s + ([1.9, 1.3, 0.1][n - 1] - s) * t; }); put(note, ['', 'Lower. And again.', 'Nearly there. One more.', ''][n]); }
    else { g.sound.low(); put(note, 'Not yet. Wait until it is in the middle.'); await g.wait(0.25); press = false; }
  }
  g.bot = null; off(); g.ui.tray.replaceChildren(); const a = up, s = sway; await g.tween(0.6, (t) => { up = a * (1 - t); sway = s * (1 - t); draw(); }); g.scene.remove(ropes); g.sound.thud(); g.sound.bell(330, 0.2); pulse(g, home, '#ffc46b', 8); await g.wait(1);
}
