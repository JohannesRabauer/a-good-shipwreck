import * as THREE from 'three';
import { clamp, damp } from '../../engine/math';
import { V } from '../../engine/game';
import { put } from '../../engine/i18n';
import { h } from '../../engine/ui';
import type { Ctx } from './context';
import { AT } from './world';

const T = AT.terrace, STAND = { x: T.x - 6, z: T.z + 1 };

/** Terrace. You control the aim, not the wind. */
export async function epictetus(c: Ctx) {
  const { g } = c;
  c.mood('morning'); g.sound.setMode('morning'); g.sound.bed('sea', 0.22); g.sound.bed('wind', 0.25);
  const ep = c.person('epictetus', T.x + 1.2, T.z - 0.5, 1.2);
  const two = [c.person('drusa', T.x + 0.4, T.z + 6.1, -2), c.person('gallus', T.x + 1.9, T.z + 6.3, -2.1)];
  g.goal('Follow the path to the terrace'); await g.visit(ep, 'Talk'); g.frame(ep);
  await g.say(ep, 'Mind the loose stone. I never do, and look at my leg.', 'I am Epictetus. I was a slave in Rome. People expect me to be sad about it, and I keep disappointing them.', 'Zeno sent you to learn something. Fine. I teach it with a bow.');
  await g.say(ep, 'Three good shots and I open the gate. Those two on the bench will tell you what they think of each one. They always do.');
  g.ui.hush(); await g.ui.fade(true, 400);
  g.player.at(STAND.x, STAND.z, -Math.PI / 2); ep.at(STAND.x + 1.3, STAND.z - 2.6, -1.2); two.forEach((a) => a.face(c.w.target.position)); const bow = makeBow(); g.player.bones.get('handslot.l')!.add(bow); c.w.lamp.parent!.visible = false;
  await g.ui.fade(false, 400);

  let good = 0, shots = 0, asked = false, blamed = false; const winds = [2.7, -0.5, -2.4, 2.2, 0.4, -2.8];
  while (good < 3) {
    const r = await shoot(c, winds[shots % winds.length], shots, good); shots++;
    const hit = Math.hypot(r.land.x, r.land.y) < 2.3, bull = Math.hypot(r.land.x, r.land.y) < 0.85, fine = r.err < 0.75;
    if (hit) { two[0].gesture('Cheer'); if (bull) two[1].gesture('Cheer'); } else two[1].gesture('Hit_A');
    g.goal(hit ? '“Ha! In the target!”' : '“Missed! Did you see that?”'); await g.wait(1.5); g.goal('');
    if (fine) { good++; g.sound.good(); }
    g.frame(ep); await g.wait(0.5);
    if (fine && !hit && !asked) {
      asked = true;
      const i = await g.ask(ep, 'The bench is laughing. Was that a good shot?', ['No. It missed.', 'Yes. I aimed well, and then the wind came.']);
      await g.say(ep, i === 1 ? 'Exactly. The gold ring shows where you aimed. The arrow shows what the world did with it. Only one of those two is you.' : 'Look at the gold ring. That is where you aimed: dead centre. Everything after your fingers opened belonged to the wind.', ['I count that as a good shot. That makes {0}.', good]);
    } else if (fine) await g.say(ep, hit ? ['A good shot. It also hit, which is pleasant, but I would have counted it anyway.', 'Steady hand, clear eye. That is all I am counting.', 'And that is three.'][good - 1] : ['A good shot. Let the bench laugh.', 'They saw a miss. I saw you do your part.', 'And that is three. The wind took it, and you did not even swear.'][good - 1]);
    else if (hit) await g.say(ep, 'It hit, and they are cheering. But look at the ring: you let go while your arm was still swinging. The wind did your work for you.', 'I cannot count luck. Neither should you.');
    else { await g.say(ep, blamed ? 'Off centre when you let go. That part is yours. Again.' : 'That one was not the wind. You let go while your arm was still moving. Good news: that is the part you can fix.'); blamed = true; }
    g.ui.hush();
  }
  bow.removeFromParent(); c.trimLamp(); g.player.rest('Idle');
  g.frame(ep); await g.say(ep, 'Now without the bow. I name something, you tell me: is it up to you, or not?');
  g.ui.hush(); await sort(c);
  g.frame(ep);
  const q = await g.ask(ep, 'You are quick. One more thing before you go. If the result is not yours, why aim at all?', ['Because aiming well is worth doing in itself.', 'Then perhaps I should not bother.']);
  await g.say(ep, q === 0 ? 'Yes. And it hits more often, too. That is a bonus.' : 'And let the wind do everything? No. You have less in your hands than you thought. Hold that part with both of them.', 'When the storm comes tonight, somebody will ask you to control it. Do not try. Ask what is yours to do, and do that.');
  await c.learn(1); g.done(Math.PI - 0.3);
}

function makeBow() {
  const m = new THREE.MeshStandardMaterial({ color: '#6b4226', roughness: 0.8 }), b = new THREE.Group();
  const arc = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.035, 6, 20, 2.3), m); arc.rotation.z = -1.15; arc.position.x = -0.55; b.add(arc);
  const y = Math.sin(1.15) * 0.85, x = Math.cos(1.15) * 0.85 - 0.55, s = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, y * 2), new THREE.MeshBasicMaterial({ color: '#efe6d0' })); s.position.x = x; b.add(s); arc.castShadow = true; b.rotation.y = Math.PI / 2; return b;
}

/** One arrow. Drag to aim, hold to draw, release to loose. Returns how far off the aim was and where it landed. */
async function shoot(c: Ctx, gust: number, n: number, good: number) {
  const { g, w } = c, C = w.target.position, eye = V(STAND.x + 0.2, T.h + 2.6, STAND.z + 1.4);
  g.free = false; g.player.face(C); g.player.play('2H_Ranged_Aiming'); g.shot(eye, V(C.x, C.y - 0.7, C.z), 4); g.bot = null;
  const portrait = innerHeight > innerWidth, fov = portrait ? 34 : 24; void g.tween(0.7, (t) => { g.camera.fov += (fov - g.camera.fov) * t; g.camera.updateProjectionMatrix(); });
  const ringMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc24a').multiplyScalar(1.6), side: THREE.DoubleSide, transparent: true, depthTest: false });
  const sway = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 40), ringMat), dot = new THREE.Mesh(new THREE.CircleGeometry(0.1, 16), ringMat.clone()); for (const m of [sway, dot]) { m.rotation.y = Math.PI / 2; m.renderOrder = 9; g.scene.add(m); }
  const bar = h('i'), note = h('p'); g.ui.tray.replaceChildren(note, h('div', 'bar', bar)); g.goal(['Good shots: {0} of 3', good]);
  put(note, n === 0 ? (g.touch ? 'Drag to aim. Keep your finger down until the ring is small, then let go.' : 'Drag to aim, or use the arrow keys and hold Space. Wait until the ring is small, then let go.') : 'Hold, steady, release.');
  let ax = (n % 2 ? 1 : -1) * 2.6, ay = 1.5 - (n % 3) * 0.9, held = 0, was = false, size = 1.3, px = 0, py = 0, robot = false; const wind = g.share.uniforms.wind;
  await g.wait(0.4); g.pointer.down = false; g.bot = () => { robot = true; };
  await new Promise<void>((res) => { const off = g.tick((dt) => {
    const k = 0.012 * (portrait ? 1.3 : 1), sp = 2.4 * dt; ax -= -g.pointer.dx * k; ay -= g.pointer.dy * k;
    ax += (Number(g.key('d', 'arrowright')) - Number(g.key('a', 'arrowleft'))) * sp; ay += (Number(g.key('w', 'arrowup')) - Number(g.key('s', 'arrowdown'))) * sp; if (robot) { ax += -ax * damp(4, dt); ay += -ay * damp(4, dt); }
    ax = clamp(ax, -4, 4); ay = clamp(ay, -3, 3);
    const down = g.pointer.down || g.key(' ') || robot; if (down) held += dt;
    // Steadies over a second and a half, then the arm tires.
    size = !down && !was ? 1.3 : held < 1.5 ? 1.3 - 1.08 * (held / 1.5) : held < 3 ? 0.22 : Math.min(1.3, 0.22 + (held - 3) * 0.45); bar.style.width = `${clamp(1 - (size - 0.22) / 1.08) * 100}%`;
    px = ax + Math.sin(g.time * 2.1) * size * 0.75; py = ay + Math.cos(g.time * 2.9 + 1) * size * 0.75; sway.scale.setScalar(size + 0.12); sway.position.set(C.x + 0.4, C.y + ay, C.z - ax); dot.position.set(C.x + 0.4, C.y + py, C.z - px);
    if ((was && !down && held > 0.25) || (robot && held > 2.2)) { off(); res(); } else if (was && !down) held = 0; was = down;
  }); });
  g.bot = null; g.ui.tray.replaceChildren(); g.sound.twang(); g.player.gesture('Interact'); dot.visible = false; sway.scale.setScalar(0.3); sway.position.set(C.x + 0.45, C.y + py, C.z - px); 
  const err = Math.hypot(px, py), drift = gust * 1.05, land = new THREE.Vector2(px + drift, py + (Math.abs(gust) > 1 ? 0.45 : 0)), hit = Math.hypot(land.x, land.y) < 2.3;
  const arrow = g.models.prop('arrow'); arrow.scale.setScalar(2.1); g.scene.add(arrow); const from = V(STAND.x - 0.6, T.h + 1.7, STAND.z), to = V(C.x + (hit ? 0.45 : -14), C.y + land.y - (hit ? 0 : 7), C.z - land.x - (hit ? 0 : drift * 0.8)), pos = new THREE.Vector3(), last = from.clone();
  if (Math.abs(gust) > 1) { g.sound.whoosh(); void g.tween(0.4, (t) => { wind.value = 1 + (Math.sign(gust) * 3 - 1) * t; }); }
  await new Promise<void>((res) => { let t = 0; const off = g.tick((dt) => { t = Math.min(1, t + dt / (hit ? 0.75 : 1.2)); pos.lerpVectors(from, to, t); pos.y += Math.sin(t * Math.PI) * 1.1; pos.z = from.z + (C.z - px - from.z) * t + (to.z - (C.z - px)) * t * t * t; arrow.position.copy(pos); if (t > 0) { arrow.lookAt(pos.clone().multiplyScalar(2).sub(last)); arrow.rotateX(-Math.PI / 2); } last.copy(pos); if (t >= 1) { off(); res(); } }); });
  if (hit) g.sound.thud(); await g.wait(1.1); void g.tween(1.2, (t) => { wind.value = wind.value + (1 - wind.value) * t; });
  window.setTimeout(() => { g.scene.remove(sway, dot, arrow); }, 3500); void g.tween(0.6, (t) => { const f = innerHeight > innerWidth ? 62 : 50; g.camera.fov += (f - g.camera.fov) * t; g.camera.updateProjectionMatrix(); });
  return { err, land };
}

const CARDS: [string, boolean, string][] = [
  ['Whether it rains on your wedding day', false, 'Take a cloak. The sky is not yours.'],
  ['How carefully you listen to a friend', true, 'All yours, every time.'],
  ['What people say after you leave the room', false, 'You can only give them something true to talk about.'],
  ['Starting again after a failure', true, 'Yours. Even on the tenth try.'],
  ['Getting ill', false, 'You can wash and rest and eat well, and that part is yours. The fever is not.'],
  ['What you do in the moment after anger rises', true, 'The flare comes by itself. The next step is yours.'],
  ['Whether they answer your letter', false, 'Writing a good one is yours. The answer is theirs.'],
];
async function sort(c: Ctx) {
  const { g } = c;
  for (const [text, mine, why] of CARDS) {
    const picked = await new Promise<boolean>((res) => {
      const pick = (v: boolean) => { g.bot = null; res(v); }; g.bot = () => pick(mine);
      g.ui.tray.replaceChildren(h('p', 'card', text), h('div', 'two', g.ui.button('', 'Up to me', () => pick(true)), g.ui.button('', 'Not up to me', () => pick(false))));
    });
    const ok = picked === mine; if (ok) g.sound.soft(); else g.sound.low();
    await new Promise<void>((res) => { g.bot = res; g.ui.tray.replaceChildren(h('p', 'card', ...(ok ? [] : [mine ? 'This one is up to you. ' : 'Not this one. ']), why), g.ui.button('', 'Next', res)); }); g.bot = null;
  }
  g.ui.tray.replaceChildren();
}
