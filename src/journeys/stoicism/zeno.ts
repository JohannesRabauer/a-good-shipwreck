import { V } from '../../engine/game';
import type { Ctx } from './context';

/** Beach. The tide takes the cargo while a sailor is trapped: what do you reach for first? */
export async function zeno(c: Ctx) {
  const { g, w } = c, H = g.terrain.height.bind(g.terrain);
  c.mood('dawn', true); g.sound.setMode('dawn'); g.sound.bed('sea', 0.5); g.sound.bed('wind', 0.08);
  const old = c.person('zeno', -7.4, 65, 1.2).rest('Sit_Floor_Idle'), timon = c.person('timon', -5.8, 78.3, 2.7).rest('Lie_Idle');
  g.place(3.5, 74.5, 2.6); g.player.rest('Lie_Idle');
  g.cut(V(8, 6.4, 67.5), V(3, 1.6, 77)); await g.ui.fade(false, 1600);
  await g.say(null, 'You bought purple dye in Phoenicia, enough of it to make you rich in Athens.', 'Last night the sea took the ship, the dye and the plan.');
  g.shot(V(-1.5, 4.2, 69), V(3.5, 2.6, 74.5), 1); g.ui.hush();
  g.player.rest('Idle'); g.player.gesture('Lie_StandUp'); await g.wait(2.1);
  g.done(Math.PI + 0.9); g.goal('Talk to the old man by the fire'); hint(c);
  await g.visit(old, 'Talk');
  g.frame(old);
  await g.say(old, 'You are awake. Good. I dragged you out around midnight.', 'Purple dye, was it? I ask because the whole bay is purple.', 'I carried purple once. Phoenicia to Athens. It went down almost within sight of the harbour.');
  const lost = await g.ask(old, 'What did you lose?', ['Everything.', 'A fortune in dye.', 'I am not sure yet.']);
  await g.say(old, ['Everything? You are using a good pair of lungs to tell me so.', 'A fortune, yes. Fortune gave it and fortune wanted it back.', 'That is the best answer I have heard on this beach.'][lost]);
  await g.say(old, 'The tide has turned. What is still lying at the water will be gone in a minute.', 'Go and fetch what matters to you.');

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
    g.frame(timon); await g.say(timon, 'I could not feel my foot. I thought the water would get here before anyone did.', 'I am Timon. I was at the helm. I am sorry about your ship.'); freed = true; busy = false; g.done(); g.goal('Save what is left, or go back to the fire');
  }, { lift: 1.6, radius: 2.8 }); offs.push(offT);
  let shout = 0;
  offs.push(g.tick((dt) => { if (g.free && !g.ui.busy) clock += dt; if (!freed && !helped && clock > shout + 5 && clock > 1) { shout = clock; g.goal('“Here! Under the mast! My leg!”'); } }));
  g.bot = () => { if (!helped) { g.player.at(timon.pos.x + 0.5, timon.pos.z - 1.6); } else clock += 5; };
  let back = false; const offZ = g.spot(old.pos, 'I am done here', () => { back = true; }, { mark: false });
  await g.until(() => !busy && (back || (left <= 0 && (freed || clock > 46)) || (helped && freed && left <= 0)));
  g.bot = null; offZ(); offs.forEach((f) => f()); for (const [, o] of things) o.visible = false;

  // --- What it meant -------------------------------------------------------------------
  c.save.helpedFirst = first === 'timon'; g.free = false; await g.ui.fade(true, 700);
  timon.at(-3, 63.4, -0.9).rest('Sit_Floor_Idle'); w.mast.rotation.copy(mastHome); g.place(-7.9, 68.6, 3.1); old.rest('Sit_Floor_Idle'); g.frame(old); await g.wait(0.7); await g.ui.fade(false, 700);
  const haul = saved.length === 0 ? 'nothing you could sell' : saved.length === 1 ? 'one thing you could sell' : saved.length === 2 ? 'two things you could sell' : 'three things you could sell';
  if (first === 'timon') await g.say(old, ['So. A sailor with a sore foot, and {0}.', haul], 'You went past gold to reach him. I watched you. You did not stop to work it out.');
  else if (freed) await g.say(old, ['So. A sailor with a sore foot, and {0}.', haul], 'You got to your cargo before you got to the man. Do not flinch, I am not scolding you. Just notice it.', 'Next time you will be a little quicker to hear him. That is how it works. Nobody starts out finished.');
  else await g.say(old, ['So: {0}. I lifted the mast off the boy myself. He will limp for a week.', haul], 'You heard him, I think. Do not flinch, I am not scolding you. Notice it, and be quicker next time. Nobody starts out finished.');
  const wrong = ['A blow to the head could take that tonight.', '', 'One rumour in Athens would take that by noon.'];
  for (let ok = false, again = false; !ok; again = true) {
    const i = await g.ask(old, again ? 'Try again. What was out there with you, in the worst of it, that no wave could reach?' : 'The sea took jars and gold. One day it will be your health, or your name. What can it never take?', ['My skill as a trader.', 'How I choose to act.', 'My good reputation.']);
    ok = i === 1; if (!ok) await g.say(old, wrong[i]);
  }
  await g.say(old, 'Yes. What you do with whatever happens. That stays yours until your last breath.', 'We have an old word for being good at that: virtue. See clearly. Be fair. Be brave. Know when enough is enough. Four words, one skill.');
  const money = await g.ask(old, 'You are frowning.', ['So I should not care about money at all?', 'It sounds too simple.']);
  await g.say(old, money === 0 ? 'Care about it! Earn it back, if you can. Health, money, friends who think well of you: all worth choosing. Just never pay for them with yourself.' : 'It is simple. So is a rope, and you can still spend years learning to climb one.');
  await g.say(old, 'My name is Zeno. After my wreck I walked into a bookshop, started asking questions, and never went back to trading.', 'Others live further up this island. They were born centuries apart. Do not ask me how that works.',
    'At the very top there is a beacon. Nobody has lit it in years. A second ship is due along this coast tonight, and that storm is coming back.', 'Take my lamp. Learn what you can on the way up. I think you will need all of it.');
  await c.learn(0); g.done(-0.9 - 0.5);
}

function hint(c: Ctx) {
  const { g } = c, start = g.player.pos.clone();
  g.goal(g.touch ? 'Slide your left thumb to walk, your right to look around' : 'Walk with WASD or the arrow keys. Drag to look around');
  const off = g.tick(() => { if (g.player.pos.distanceTo(start) > 3) { off(); g.goal('Talk to the old man by the fire'); } });
}
