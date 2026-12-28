import * as THREE from 'three';
import { pulse } from '../../engine/effects';
import { V } from '../../engine/game';
import { put } from '../../engine/i18n';
import { clamp, smooth } from '../../engine/math';
import { h } from '../../engine/ui';
import type { Ctx } from './context';
import { Shade } from './shade';
import { AT, GAP, MOODS, alongGap } from './world';

const U = AT.summit;
const slot = (i: number) => (i - 1) * 2.25;
const near = (d: number, s: number) => ({ x: GAP.x + GAP.dx * d - GAP.dz * s, z: GAP.z + GAP.dz * d + GAP.dx * s });
/** The stones as they lie once the gap is filled; also used when the story is resumed after the storm. */
export function settle(c: Ctx) {
  const t = c.g.terrain, rim = t.height(near(-4, 0).x, near(-4, 0).z), far = t.height(near(4, 0).x, near(4, 0).z);
  c.w.boulders.forEach((b, i) => { const p = near(0, slot(i)); b.position.set(p.x, rim - b.scale.y * 0.62, p.z); b.scale.x = Math.max(b.scale.x, 2.1); b.scale.z = Math.max(b.scale.z, 2.6); });
  t.floors.push((x, z, ground) => { const a = alongGap(x, z); if (Math.abs(a) > GAP.half + 1.4 || Math.hypot(x - GAP.x, z - GAP.z) > 6) return ground; return Math.max(ground, rim + (far - rim) * smooth(-GAP.half - 1.4, GAP.half + 1.4, a) - 0.12); });
}

/** Everything at once, and nobody says which lesson it is. */
export async function storm(c: Ctx) {
  const { g, w } = c, t = g.terrain;
  c.mood('storm'); g.sound.setMode('storm'); g.sound.bed('rain', 0.32); g.sound.bed('wind', 0.6); g.sound.bed('sea', 0.35); g.share.uniforms.wind.value = 2.6; void g.tween(4, (k) => { w.setStorm(k); });
  c.leave('hierocles', 'marcus'); const crew = [c.person('timon', 57, 1), c.person('gallus', 53, 7), c.person('nikias', 51, 1)], tanit = c.person('tanit', 55, 9);
  crew.forEach((a, i) => { a.follow = { target: () => g.player.pos, gap: 3 + i * 1.3 }; }); tanit.follow = { target: () => crew[2].pos, gap: 1.8 };
  let bolt = 4; const weather = g.tick((dt) => { bolt -= dt; if (bolt < 0) { bolt = 5 + Math.random() * 8; g.sky.flash = 1; window.setTimeout(() => g.sound.thunder(), 500); } });
  // The ship, tossing off the north cape, below the ruined porch.
  const ship = w.ship; ship.visible = true; const course = { x: 50, z: -138, turn: 0.5, calm: 0 }; const sail = g.tick(() => { ship.position.set(course.x, 0.4 + Math.sin(g.time * 1.4) * 0.7 * (1 - course.calm), course.z); ship.rotation.set(Math.sin(g.time * 1.1) * 0.22 * (1 - course.calm), course.turn, Math.sin(g.time * 0.9 + 1) * 0.14 * (1 - course.calm)); });

  // --- The broken path ----------------------------------------------------------------------
  w.boulders.forEach((b, i) => { const p = near(-6.4 + (i === 1 ? -0.8 : 0), slot(i) * 1.05); b.position.set(p.x, t.height(p.x, p.z) + b.scale.y * 0.45, p.z); });
  let filled = 0; const rim = t.height(near(-4, 0).x, near(-4, 0).z);
  const wall = (p: THREE.Vector3) => { if (filled >= 3) return; const a = alongGap(p.x, p.z), lim = -GAP.half - 1.3; if (a > lim && a < 5 && Math.hypot(p.x - GAP.x, p.z - GAP.z) < 9) { p.x -= GAP.dx * (a - lim); p.z -= GAP.dz * (a - lim); } }; t.blockers.push(wall);
  g.goal('There is a light out at sea. Get to the beacon'); await g.until(() => g.free && alongGap(g.player.pos.x, g.player.pos.z) > -10.5 && Math.hypot(g.player.pos.x - GAP.x, g.player.pos.z - GAP.z) < 12);
  g.free = false; g.goal(''); g.player.play('Idle'); const a0 = near(-9, 2.6), a1 = near(3, 0); g.shot(V(a0.x, rim + 5, a0.z), V(a1.x, rim - 1, a1.z)); await g.wait(1);
  const why = await g.ask(null, 'The path is gone. Rocks fell from above and broke it.', ['Somebody should have fixed this years ago!', 'What is here that I can use?']);
  await g.say(null, why === 0 ? 'Yes, somebody should have. The gap is still just as wide. And three big stones are lying in your way.' : 'Three big stones are lying in your way. And the gap is about three stones wide.'); g.done(); g.goal('Push the stones into the gap');
  const solo = async (i: number) => {
    const b = w.boulders[i], from = b.position.clone(), to = near(0, slot(i)); await g.visit(from, 'Push the stone', { radius: 3.1, lift: 2.6 }); g.free = false; const st = near(-6.4 - b.scale.x - 0.9 + (i === 1 ? -0.8 : 0), slot(i));
    g.player.at(st.x, st.z); g.player.face(from); const s = near(-12, slot(i) + 4.5); g.shot(V(s.x, rim + 4.6, s.z), V(GAP.x, rim, GAP.z));
    if (i === 1) { g.player.play('Use_Item'); await g.wait(1.3); g.player.play('Idle'); await g.say(null, 'This one does not move. You push until your feet slide.'); await g.say(crew[1], 'Strong arms! That is me! Move over!'); g.ui.hush(); crew.slice(0, 2).forEach((a, k) => { a.follow = null; const q = near(-10.6, slot(1) + (k ? 1.5 : -1.5)); a.at(q.x, q.z); a.face(from); a.play('Use_Item'); }); }
    g.player.play('Walking_A'); const back = near(-3.6 - b.scale.x, slot(i)); void g.tween(1.5, (k) => { g.player.at(st.x + (back.x - st.x) * k, st.z + (back.z - st.z) * k, g.player.root.rotation.y); });
    await g.tween(1.6, (k) => { const e = near(-1.4, slot(i)); b.position.set(from.x + (e.x - from.x) * k, from.y, from.z + (e.z - from.z) * k); b.rotation.x = k * 1.6; b.rotation.z = k; }); const y0 = b.position.y, p0 = b.position.clone();
    await g.tween(0.45, (k) => { b.position.set(p0.x + (to.x - p0.x) * k, y0 + (rim - b.scale.y * 0.62 - y0) * k * k, p0.z + (to.z - p0.z) * k); }); g.sound.thud(); b.scale.x = Math.max(b.scale.x, 2.1); b.scale.z = Math.max(b.scale.z, 2.6); filled++; pulse(g, V(to.x, rim, to.z), '#c9d6f0', 4, 0.8); g.player.play('Idle');
    if (i === 1) crew.forEach((a, k) => { a.play('Idle'); a.follow = { target: () => g.player.pos, gap: 3 + k * 1.3 }; }); await g.wait(0.4); g.done(); g.goal(['Stones in the gap: {0} of 3', filled]);
  };
  await Promise.all([solo(0), solo(2)]); await solo(1); settle(c);
  await g.say(null, 'The stones blocked your way. Now they are your way.'); g.done(); g.goal('Cross, and climb to the beacon');

  // --- The beacon ------------------------------------------------------------------------------
  const top = w.plinth; await g.visit(top, 'Light the beacon', { radius: 4.6, lift: 4.4 }); g.free = false; g.goal('');
  const st = V(top.x + 1.65, 0, top.z + 1.2); g.player.at(st.x, st.z); g.player.face(top); crew.forEach((a, i) => { a.follow = null; void a.walkTo(U.x + 4.5 + i * 0.6, U.z + 2.5 + i * 1.3, 4.5); }); tanit.follow = null; void tanit.walkTo(U.x + 2.5, U.z + 5, 4.5);
  g.shot(V(top.x + 7, U.h + 5.6, top.z + 7.6), V(top.x, U.h + 2.4, top.z), 1.4); await g.say(null, 'The wood is wet, but it is dry inside. You hold your lamp to it with both hands. A spark. Then a small flame.'); g.ui.hush();
  await g.tween(1.6, (k) => { w.beacon.power = k * 0.35; }); await g.say(null, 'You did everything right.'); g.ui.hush(); g.sky.flash = 1; g.sound.whoosh(); await g.tween(0.5, (k) => { w.beacon.power = 0.35 * (1 - k); w.lamp.power = 0.95 * (1 - k * 0.75); }); g.sound.thunder(); await g.wait(1);
  const s = new Shade(g, top.x - 4.6, top.z + 3.4, 1.5, false); s.root.scale.setScalar(0); g.shot(V(top.x + 6, U.h + 4, top.z + 1), V(top.x - 3.4, U.h + 3.2, top.z + 2.8)); await g.wait(0.9);
  await s.question('It followed you here. It says: they will drown, and it is your fault.', [{ text: 'The wind blew the fire out.', added: false }, { text: 'You will fail again.', added: true }, { text: 'If they drown, you killed them.', added: true }, { text: 'The ship is still afloat.', added: false }]); await s.vanish();
  g.shot(V(top.x + 7, U.h + 5.6, top.z + 7.6), V(top.x, U.h + 2.4, top.z), 1.8);
  const next = await g.ask(null, 'The wind blew the fire out. The ship is still afloat. Your lamp is still burning, just.', ['Again. And this time I will ask for help.', 'Shout at the wind.']); if (next) await g.say(null, 'You shout at the wind. It is a good shout. The wind does not care. You feel silly, and then a little better. So: again.');
  await g.say(crew[0], 'Come close, all of you! Shoulder to shoulder! Keep the wind out!'); g.ui.hush(); g.watch(null);
  const ringed = [...crew, tanit]; await Promise.race([Promise.all(ringed.map(async (a, i) => { const an = 2.2 + i * 0.62; await a.walkTo(top.x + Math.cos(an) * 2.15, top.z + Math.sin(an) * 2.15, 5); a.face(top); })), g.wait(4)]);
  await kindle(c);
  g.bot = null; g.sound.whoosh(); g.sound.good(); pulse(g, top, '#ffb347', 26, 2.6); g.shot(V(top.x + 11, U.h + 6, top.z + 13), V(top.x, U.h + 4.4, top.z), 1.2); await g.tween(1.6, (k) => { w.beacon.power = 0.5 + 0.7 * k; w.beacon.scale.setScalar(1 + 0.5 * k); }); ringed.forEach((a) => { void a.walkTo(a.pos.x + (a.pos.x - top.x) * 1.2, a.pos.z + (a.pos.z - top.z) * 1.2, 2.4).then(() => a.face({ x: course.x, z: course.z })); }); await g.wait(1.4);

  // --- The part that is not up to you ---------------------------------------------------------------
  g.watch(ship.position, [g.player, ...ringed]); g.raise(0.06); g.sky.set({ ...MOODS.storm, fog: 0.005 }); g.shot(V(top.x - 9, U.h + 21, top.z + 15), V(course.x - 10, 9, course.z), 1.1);
  await g.say(null, 'The beacon burns. Far out, the little light goes up and down. It does not turn.', 'You have done your part. The rest is up to somebody at the helm, far away.'); const worth = await g.ask(null, 'If they never see it, was it still right to light it?', ['Yes.', 'Only if it works.']);
  await g.say(null, worth === 0 ? 'You said that quickly. It surprises you.' : 'You think of an arrow, a gold ring and an old man with a bad leg. You look at the fire. Would you light it again? You would. So: yes.'); g.ui.hush(); await g.wait(1.6);
  g.sound.setMode('dawn'); g.cut(V(78, 7, -172), V(38, 14, -110)); g.raise(0.05); void g.tween(10, (k) => { course.x = 50 - 12 * k; course.z = -138 + 14 * k; course.turn = 0.5 + 2.1 * Math.min(1, k * 1.6); course.calm = k * 0.8; }); await g.wait(2.6); await g.say(null, 'The light turns.'); g.ui.hush(); ringed.forEach((a) => a.gesture('Cheer')); g.sound.good(); await g.wait(4.2);
  await g.ui.fade(true, 1600); weather(); sail(); ship.visible = false; g.share.uniforms.wind.value = 1; g.sound.bed('rain', 0); g.sound.bed('wind', 0.1); w.setStorm(0); await c.learn(5);
}

/** Shelter the flame when the gust comes, open your hands when it passes. */
async function kindle(c: Ctx) {
  const { g, w } = c, bar = h('i'), note = h('p'); g.ui.tray.replaceChildren(note, h('div', 'bar', bar)); put(note, g.touch ? 'Hold anywhere to shelter the flame from a gust. Let go to give it air.' : 'Hold the mouse or Space to shelter the flame from a gust. Let go to give it air.'); let told = '';
  const tell = (s: string) => { if (s !== told) { told = s; put(note, s); } };
  let fire = 0.3, clock = 0, tries = 0; await g.wait(0.6); g.pointer.down = false; let robot = false; g.bot = () => { robot = true; }; const wind = g.share.uniforms.wind; let gusting = false;
  await new Promise<void>((res) => { const off = g.tick((dt) => {
    clock += dt; const cyc = clock % 5.2, warn = cyc > 2.6 && cyc < 3.3, gust = cyc >= 3.3 && cyc < 4.9; const hold = robot ? warn || gust : g.pointer.down || g.key(' ');
    if (gust && !gusting) g.sound.whoosh(); gusting = gust; wind.value = gust ? 5 : 2.2; fire += dt * (gust ? (hold ? -0.012 : -0.42) : hold ? -0.035 : 0.088); fire = clamp(fire); bar.style.width = `${fire * 100}%`; w.beacon.power = 0.12 + fire * 0.55; w.lamp.power = 0.6;
    if (clock > 2) tell(gust ? (hold ? 'Hold on.' : 'Shelter it!') : warn ? 'A gust is coming.' : hold ? 'It needs air. Open your hands.' : 'It is taking.'); if (fire <= 0.02) { fire = 0.3; clock = 0; tries++; g.sound.low(); tell(['Out. Light it again.', 'Out. Again.', 'Again. Nobody is counting but you.'][Math.min(tries - 1, 2)]); }
    if (fire >= 0.995) { off(); res(); }
  }); });
  g.ui.tray.replaceChildren(); wind.value = 2.6; c.trimLamp();
}
