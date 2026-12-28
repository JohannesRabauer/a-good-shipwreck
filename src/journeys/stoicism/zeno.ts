import { V } from '../../engine/game';
import type { Ctx } from './context';

/** Beach. The tide takes the cargo while a sailor is trapped: what do you reach for first? */
export async function zeno(c: Ctx) {
  const { g, w } = c, H = g.terrain.height.bind(g.terrain);
  c.mood('dawn', true); g.sound.setMode('dawn'); g.sound.bed('sea', 0.5); g.sound.bed('wind', 0.08);
  const old = c.person('zeno', -7.4, 65, 1.2).rest('Sit_Floor_Idle'), timon = c.person('timon', -5.8, 78.3, 2.7).rest('Lie_Idle');
  g.place(3.5, 74.5, 2.6); g.player.rest('Lie_Idle');
  g.cut(V(8, 6.4, 67.5), V(3, 1.6, 77)); await g.ui.fade(false, 1600);
  await g.say(null, 'You bought purple dye in Phoenicia. You wanted to get rich with it in Athens.', 'Last night the sea took the ship, the dye and the plan.');
  g.shot(V(-1.5, 4.2, 69), V(3.5, 2.6, 74.5), 1); g.ui.hush();
  g.player.rest('Idle'); g.player.gesture('Lie_StandUp'); await g.wait(2.1);
  g.done(Math.PI + 0.9); g.goal('Talk to the old man by the fire'); hint(c);
  await g.visit(old, 'Talk');
  g.frame(old);
  await g.say(old, 'Awake. Good. I pulled you out last night.', 'Purple dye? I thought so. The sea is purple.', 'I had a ship too. Full of purple. It sank.');
  const lost = await g.ask(old, 'What did you lose?', ['Everything.', 'A fortune in dye.', 'I am not sure yet.']);
  await g.say(old, ['Everything? Your lungs work. I can hear them.', 'Luck gave it. Luck took it back.', 'Honest. Good. That is rare.'][lost]);
  await g.say(old, 'The water is rising. Soon it will take the rest.', 'Go. Get what matters.');

  // --- The tide ----------------------------------------------------------------------
  timon.rest('Lie_Idle'); g.done();
  g.goal('Save what matters before the tide takes it');
  const { cargo } = w, saved: string[] = [], offs: (() => void)[] = []; let first = '', freed = false, helped = false;
  const things = [['jar', cargo.jar, 'Save the last jar of dye', 15], ['chest', cargo.chest, 'Save the gold', 23], ['letters', cargo.letters, 'Save your letters of credit', 31]] as const;
  let clock = 0, left = things.length as number, busy = false;
  for (const [id, obj, label, at] of things) {
    const p0 = obj.position.clone(); let state = 0;
    const off = g.spot(p0, label, async () => {
      if (state) return; state = 2; left--; off(); first ||= id; busy = true; g.free = false; g.player.gesture('PickUp'); await g.wait(1); obj.visible = false; saved.push(id); g.sound.soft(); busy = false; g.free = true; g.goal(['Saved: {0} of 3 things. The water is rising', saved.length]);
    }, { lift: 1.6, radius: 2.2 }); offs.push(off);
    offs.push(g.tick((dt) => {
      if (state === 2) return;
      const f = Math.max(0, clock - at); if (!f) return;
      if (!state) { state = 1; left--; off(); g.sound.low(); }
      obj.position.set(p0.x + f * 0.5, Math.max(-0.1, H(p0.x, p0.z) - f * 0.3) + Math.sin(g.time * 2 + p0.x) * 0.1, p0.z + f * 1.25); obj.rotation.z += dt * 0.12; if (f > 25) obj.visible = false;
    }));
  }
  const mastHome = w.mast.rotation.clone();
  const offT = g.spot(timon.pos, 'Lift the mast', async () => {
    offT(); first ||= 'timon'; helped = true; busy = true; g.free = false; g.player.face(timon.pos);
    g.shot(V(-10.4, 4.2, 73.4), V(-5.6, 1.1, 78.4)); g.goal('Lift!');
    g.player.play('Use_Item'); await g.tween(3.4, (t) => { w.mast.rotation.z = mastHome.z + t * 0.34; w.mast.position.y = H(-6.4, 79.2) + 0.62 + t * 0.7; });
    timon.rest('Idle'); timon.gesture('Lie_StandUp'); await g.wait(1.7); timon.at(-5, 76.4, 2.6); void g.tween(0.5, (t) => { w.mast.rotation.z = mastHome.z + 0.34 * (1 - t); w.mast.position.y = H(-6.4, 79.2) + 0.62 + 0.7 * (1 - t); }); g.sound.thud();
    g.frame(timon); await g.say(timon, 'I could not feel my foot. I thought … I thought nobody was coming.', 'I am Timon. I was at the helm. Your ship … I am sorry.'); freed = true; busy = false; g.done(); g.goal('Save what is left, or go back to the fire');
  }, { lift: 1.6, radius: 2.8 }); offs.push(offT);
  let shout = 0;
  offs.push(g.tick((dt) => { if (g.free && !g.ui.busy) clock += dt; if (!freed && !helped && clock > shout + 5 && clock > 1) { shout = clock; g.goal('“Here! Under the mast! My leg!”'); } }));
  g.bot = () => { if (!helped) { g.player.at(timon.pos.x + 0.5, timon.pos.z - 1.6); } else clock += 5; };
  let back = false; const offZ = g.spot(old.pos, 'I am done here', () => { back = true; }, { mark: false });
  await g.until(() => !busy && (back || (left <= 0 && (freed || clock > 46)) || (helped && freed && left <= 0)));
  g.bot = null; offZ(); offs.forEach((f) => f()); for (const [, o] of things) o.visible = false;

  // --- What it meant -------------------------------------------------------------------
  c.save.helpedFirst = first === 'timon'; g.free = false; await g.ui.fade(true, 700);
  timon.at(-3, 63.4, -0.9).rest('Sit_Floor_Idle'); w.mast.rotation.copy(mastHome); g.place(-7.7, 67.5, 3.1); old.rest('Sit_Floor_Idle'); g.frame(old); await g.wait(0.7); await g.ui.fade(false, 700);
  const haul = saved.length === 0 ? 'nothing you could sell' : saved.length === 1 ? 'one thing you could sell' : saved.length === 2 ? 'two things you could sell' : 'three things you could sell';
  if (first === 'timon') await g.say(old, ['So. One sailor with a sore foot. And {0}.', haul], 'You ran past gold to help him. I saw it. You did not stop to count.');
  else if (freed) await g.say(old, ['So. One sailor with a sore foot. And {0}.', haul], 'First the cargo. Then the man. I am not angry. Just notice it.', 'People get good slowly, step by step. But it is no small thing.');
  else await g.say(old, ['So. You have {0}. I lifted the mast myself. He will limp for a week.', haul], 'He called for help. We have two ears and only one mouth. So listen more. People get good slowly.');
  const wrong = ['One knock on the head. Gone.', '', 'One bad rumour. Gone.'];
  for (let ok = false, again = false; !ok; again = true) {
    const i = await g.ask(old, again ? 'Try again. What did you still have last night, in the water?' : 'The sea took jars and gold. One day you lose your health. Or your good name. What can nobody take?', ['That I am good at trading.', 'How I choose to act.', 'My good reputation.']);
    ok = i === 1; if (!ok) await g.say(old, wrong[i]);
  }
  await g.say(old, 'Yes. What you do next. That is always yours.', 'There is an old word for it: virtue. See clearly. Be fair. Be brave. Know when it is enough. That is all.');
  const money = await g.ask(old, 'You frown. Ask.', ['So money does not matter at all?', 'That sounds too simple.']);
  await g.say(old, money === 0 ? 'It matters. Go and earn it back. Money is good. Health is better. But never pay with yourself.' : 'Simple, yes. Short words are good. You can remember them in a storm.');
  await g.say(old, 'I am Zeno. After my wreck I sat down in a bookshop. I read. I asked questions. I never went back to trading.', 'More teachers live up the hill. They were born hundreds of years apart. Do not ask me how. I stay here. I do not like crowds.',
    'At the top there is a beacon. Nobody has lit it for years. Tonight a ship is coming. So is the storm.', 'Take my lamp. Learn on the way. You will need all of it.');
  await c.learn(0); g.done(-0.9 - 0.5);
}

function hint(c: Ctx) {
  const { g } = c, start = g.player.pos.clone();
  g.goal(g.touch ? 'Slide your left thumb to walk, your right to look around' : 'Walk with WASD or the arrow keys. Drag to look around');
  const off = g.tick(() => { if (g.player.pos.distanceTo(start) > 3) { off(); g.goal('Talk to the old man by the fire'); } });
}
