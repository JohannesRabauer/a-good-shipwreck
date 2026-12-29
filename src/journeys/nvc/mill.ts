import * as THREE from 'three';
import { V } from '../../engine/game';
import type { Ctx } from './context';
import { ripple } from './context';
import { AT, WHEEL } from './world';

const M = AT.mill;
/** Golden afternoon. People do exactly what you say, so say what you mean. (Requests) */
export async function mill(c: Ctx) {
  const { g, w } = c, { beam, barrel, rope } = w.props; c.mood('gold'); g.sound.setMode('feast'); g.sound.bed('sea', 0.3); g.sound.bed('wind', 0.08);
  c.leave('sefa', 'mila', 'jon'); const be = c.person('bero', M.x + 0.6, M.z + 4.4, -2.4), ri = c.person('rik', -8.6, -30.6, -1.2), ha = c.person('hanne', -20, -32.4, 1.4); ha.rest('Sit_Floor_Idle');
  const work = V(-13, 0, -15.6), lie = (o: THREE.Object3D, x: number, z: number) => o.position.set(x, g.terrain.height(x, z), z);
  g.goal('Follow the path down to the mill'); await g.visit(be, 'Talk'); g.frame(be);
  await g.say(be, 'We are closed. The wheel is stuck. Has been for nine days. No wheel, no flour. No flour, no bread. Great, isn’t it?', 'And over there they shout for water. If I open the gate now, the water rips my wheel apart. But does anybody ask? No.');
  await c.pick(be, 'And my helpers are no use at all.', ['Do you need help, so that the mill can run again?', 'You could just be friendlier.', 'Why did you never tell Ilka?'], 0, ['', 'Friendlier. I am friendly. This IS my friendly face.', 'She never asked! And I… well. I did not say anything either. So what.']);
  await g.say(be, 'Help? Hm. Yes. I do.', 'We need the beam at the wheel. We need the rope. And somebody has to bring the barrel. Tell them, if you can! They never do what I want!'); g.done();

  let n = 0; const goal = () => g.goal(['Jobs done: {0} of 3', n]); goal();
  await g.visit(ri, 'Talk to Rik'); g.frame(ri); await g.say(ri, 'Hello! I am Rik! I do everything people tell me!');
  for (;;) {
    const i = await g.ask(ri, 'The beam is lying next to him.', ['“Somebody should help here!”', '“Don’t just stand there!”', '“Rik, would you carry this beam to the wheel?”']); g.ui.hush(); g.player.lookAt = ri; ri.lookAt = null;
    if (i === 0) { g.sound.low(); await ri.walkTo(-10.4, -28, 2.6); ri.gesture('Interact'); await g.say(null, 'Rik looks around for this Somebody. He looks behind a tree, too.'); g.frame(ri); await g.say(ri, 'Nobody called Somebody here!'); }
    else if (i === 1) { g.sound.low(); ri.rest('Sit_Floor_Idle'); await g.wait(0.6); await g.say(ri, 'All right!'); await g.say(null, 'Rik sits down. He is not standing there any more.'); ri.rest('Idle'); g.frame(ri); }
    else { await g.say(ri, 'Sure! Why didn’t you say so?'); g.ui.hush(); break; }
  }
  const off = g.tick(() => { beam.position.set(ri.pos.x, ri.pos.y + 1.15, ri.pos.z); beam.rotation.y = ri.root.rotation.y; }); g.shot(V(-7, 8, -20), V(-12, 4, -26), 1.8); await ri.walkTo(work.x + 1.6, work.z - 0.6, 3.4); off(); lie(beam, work.x + 0.4, work.z + 0.9); beam.rotation.y = 0.2; g.sound.thud(); n++; goal();
  ri.at(-12.4, -22.9, -2.4); await g.wait(0.3); g.done(); goal();

  await g.visit(ri, 'Talk to Rik'); g.frame(ri); await g.say(null, 'Now you need the rope. Rik is standing on it.');
  for (;;) {
    const i = await g.ask(ri, 'He is smiling at you.', ['“Be a bit more careful!”', '“Would you take one big step to the left?”', '“Think, Rik!”']); g.ui.hush();
    if (i === 0) { g.sound.low(); ri.gesture('Interact'); await g.say(null, 'Rik now stands on the rope very carefully. On the tips of his toes.'); await g.say(ri, 'Like this?'); }
    else if (i === 2) { g.sound.low(); await g.say(ri, 'I am thinking! … … About soup!'); }
    else break;
  }
  await ri.walkTo(-9.9, -23.4, 2.6, 0.1); g.sound.soft(); await g.say(ri, 'Oh! There was a rope under me!'); lie(rope, work.x - 0.8, work.z + 0.7); n++; g.done(); goal();

  await g.visit(ha, 'Talk to Hanne'); g.frame(ha); await g.say(ha, 'Hanne. Hello.'); let forced = false;
  await g.ask(ha, 'The barrel is standing next to her.', ['“Hanne, would you roll the barrel to the wheel?”']); await g.say(ha, 'No.');
  await g.say(null, 'No. Just no. You notice that your neck is getting warm.');
  for (;;) {
    const i = await g.ask(ha, 'She looks at the ground.', ['“Everybody is working here, only you are not!”', '“Then you won’t get any bread later.”', '“All right. What is in the way?”']);
    if (i === 2) break; g.sound.low();
    if (i === 0) await g.say(ha, 'Then I am lazy. Fine. Write that down.');
    else if (forced) await g.say(ha, 'You said that already. The other barrel is still in the river.');
    else {
      forced = true; await g.say(ha, 'I see. So it was an order.'); g.ui.hush(); ha.rest('Idle'); g.sound.thud(); g.shot(V(-27, 9, -43), V(-25, 2, -18), 3); const a = barrel.position.clone(), e = V(-29, 0.2, -5); g.player.lookAt = barrel.position;
      await g.tween(2, (t) => { barrel.position.lerpVectors(a, e, t); barrel.position.y = Math.max(0.3, g.terrain.height(barrel.position.x, barrel.position.z) + 0.4); barrel.rotation.z = t * 14; }); g.sound.splash(); ripple(g, e); barrel.visible = false;
      await g.say(null, 'She did it. With one kick. The barrel is now on its way to the lake.', 'There is another barrel. There is still the same Hanne.'); barrel.position.copy(a); barrel.rotation.z = 0; barrel.visible = true; ha.rest('Sit_Floor_Idle'); g.frame(ha);
    }
  }
  await g.say(ha, 'My back. Since the flood. I carried sandbags. I can’t lift anything any more.', 'I did not want to say it. They all think I am lazy anyway.');
  await c.pick(ha, 'I would like to help. But not with that.', ['“Then please just try.”', '“Would you hold the rope? You can sit down for that.”', '“Then just rest.”'], 1, ['I have tried. Three weeks in bed. No.', '', 'I have rested all summer. I would like to be part of it.']);
  await g.say(ha, 'Sitting down? Yes. I can do that. Yes!'); g.ui.hush(); await g.ui.fade(true, 500);

  ha.at(work.x - 1.6, work.z - 0.4); ha.rest('Sit_Floor_Idle'); ha.face(w.wheel.position); ri.at(work.x + 2, work.z - 0.2); lie(barrel, work.x + 3.2, work.z + 0.8); be.at(work.x + 0.4, work.z - 1.2); [be, ri].forEach((a) => a.face(w.wheel.position)); g.player.at(work.x - 0.8, work.z - 2.8, 0); g.watch(w.wheel.position); g.cut(innerHeight > innerWidth ? V(-2, 13.5, 7) : V(-9, 8, -3.4), V(WHEEL.x + 4, 3, WHEEL.z - 2.4)); const line = cord(V(work.x - 1.2, g.terrain.height(work.x, work.z) + 0.9, work.z - 0.2), V(WHEEL.x + 2, WHEEL.y + 1.8, WHEEL.z)); g.scene.add(line); n++; g.goal(''); await g.ui.fade(false, 500);
  await g.say(be, 'Everybody ready? On your word! And say it clearly!'); g.ui.hush();
  for (let i = 0; i < 3; i++) {
    await new Promise<void>((res) => { const go = () => { g.bot = null; g.ui.tray.replaceChildren(); res(); }; g.bot = go; g.ui.tray.replaceChildren(g.ui.button('call', ['“Pull now, please!”', '“And again, now!”', '“One last time, now!”'][i], go)); });
    for (const a of [be, ri]) a.gesture('Interact'); g.sound.thud(); const a = w.wheel.rotation.z; await g.tween(0.9, (t) => { w.wheel.rotation.z = a - t * 0.5; }); if (i < 2) await g.wait(0.2);
  }
  g.scene.remove(line); g.sound.good(); void g.tween(2.5, (t) => { w.wheel.spin = -0.7 * t; }); be.gesture('Cheer'); ri.gesture('Cheer'); await g.wait(2.2); be.at(M.x + 0.6, M.z + 2.4); g.player.at(M.x + 2.6, M.z + 1.4); g.frame(be);
  await g.say(be, 'It is turning. It is really turning.', 'Thank you. There. I said it. Don’t get used to it.');
  await c.pick(be, 'Well? What else?', ['“Be nicer to Ilka.”', '“Would you open the water gate every Monday and Thursday?”', '“You must give them water now!”'], 1, ['Nicer. What does that mean? Should I send her flowers? Be clear!', '', 'I must? I must do nothing at all!']);
  await g.say(be, 'Monday and Thursday. Hm. That, I can do. Yes.', 'But one thing I will never forgive them. On the night of the flood we stood in the water up to our chests. And over there they rang the bell. For a party!');
  const q = await g.ask(be, 'They were celebrating while we were drowning!', ['What exactly did you hear?', 'I know who rang that bell.']);
  await g.say(be, q === 0 ? 'A bell. All night. Then it suddenly stopped. … Well, that is what I heard.' : 'So you do. Then tell him he should be ashamed! … What? Why do you look at me like that?', 'Up there in the last house lives Edda. She knows more about that night. But she does not let anybody in. Good luck.');
  await c.learn(3); ha.rest('Sit_Floor_Idle'); g.done(1.6);
}

/** A rope pulled tight between two points. */
function cord(a: THREE.Vector3, b: THREE.Vector3) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, a.distanceTo(b), 6), new THREE.MeshStandardMaterial({ color: '#d9c9a0', roughness: 1 })); m.position.copy(a).lerp(b, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); return m;
}
