// Plays every scene with a bot, in parallel, and fails if one gets stuck or throws.
//   npm run dev -- --port 5317     (in another terminal)
//   npm test                       (or: node tools/playtest.mjs 2 4   for single scenes)
// Options via environment: URL, SPEED (simulation speed-up), SIZE (e.g. 390x844), SHOTS=1, LIMIT (seconds), LANG_ (en or de), CHAPTER (stoicism or nvc), REAL=1 (shelter the flame with real mouse presses)
import { chromium } from 'playwright';
import fs from 'node:fs';

const { URL: base = 'http://localhost:5317/', SPEED = '5', SIZE = '640x400', SHOTS, REAL, LANG_ = 'en', CHAPTER = 'stoicism', LIMIT = '55' } = process.env;
const [width, height] = SIZE.split('x').map(Number), scenes = process.argv.slice(2).map(Number), list = scenes.length ? scenes : [0, 1, 2, 3, 4, 5, 6];
const ws = fs.existsSync('.playtest/ws.txt') ? fs.readFileSync('.playtest/ws.txt', 'utf8') : null;
const browser = ws ? await chromium.connect(ws) : await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist'] });
fs.mkdirSync('.playtest', { recursive: true });

function bot([speed, real]) {
  const g = window.g, ui = g.ui, T = g.terrain, log = (window.botLog = { said: 0, words: 0, chosen: 0, seen: [], stuck: 0, gaze: [], tried: {} });
  const hands = () => real && !!document.querySelector('.bar') && !ui.goal.textContent; // the flame is left to the real mouse
  let last = { x: 0, z: 0, t: 0 };
  const nearest = (p) => { let b = 0, d = 1e9; T.samples.forEach((s, i) => { const k = Math.hypot(s.x - p.x, s.z - p.z); if (k < d) { d = k; b = i; } }); return b; };
  g.tick(() => {
    g.keys.clear(); if (!g.free || ui.busy) return;
    let goal = null, gd = 1e9; const p = g.player.pos;
    for (const s of g.spots) { if (!s.mark) continue; const q = s.pos(), d = Math.hypot(q.x - p.x, q.z - p.z); if (d < gd) { gd = d; goal = s; } }
    let to = goal ? goal.pos() : T.samples[Math.min(T.samples.length - 1, nearest(p) + 3)];
    if (goal && gd < goal.radius * 0.8 && g.near === goal) { g.use(); return; }
    const a = nearest(p), b = nearest(to); if (goal && Math.abs(a - b) > 6 && gd > 9) to = T.samples[a + Math.sign(b - a) * 2];
    g.yaw = Math.atan2(to.x - p.x, to.z - p.z) + (log.stuck % 3 === 2 ? 1.2 : 0); g.keys.add('w');
    if (g.time - last.t > 2) { if (Math.hypot(p.x - last.x, p.z - last.z) < 0.6) log.stuck++; last = { x: p.x, z: p.z, t: g.time }; }
  });
  // Let every line stand for a moment, then measure how far each face is turned away from the person it should look at.
  let line = '', since = 0; const v = g.player.pos.constructor;
  const settled = () => {
    const t = ui.words.textContent, k = ui.pending?.kind; if (!k || k === 'lesson' || k === 'title' || ui.talk.hidden) return true;
    if (t !== line) { line = t; since = g.time; } if (g.time - since < 1.4) return false;
    if (since > 0) { since = -1e9; for (const a of g.actors) { const to = a.lookAt; if (!to) continue; const h = a.bones.get('head'), f = new v(0, 0, 1).applyQuaternion(h.getWorldQuaternion(a.root.quaternion.clone())), d = (to.pos ?? to).clone().sub(a.pos);
      const off = Math.round(Math.abs(Math.atan2(Math.sin(Math.atan2(f.x, f.z) - Math.atan2(d.x, d.z)), Math.cos(Math.atan2(f.x, f.z) - Math.atan2(d.x, d.z)))) * 57.3); log.gaze.push([a === g.player ? 'you' : a.name, off, t.slice(0, 40)]); } }
    return true;
  };
  setInterval(() => {
    if (!settled()) return;
    if (ui.pending?.kind === 'say') { const t = ui.words.textContent; if (!log.seen.includes(t)) { log.seen.push(t); log.said++; log.words += t.split(' ').length; } ui.talk.click(); ui.talk.click(); }
    else if (ui.pending?.kind === 'choose') {
      const b = [...ui.opts.querySelectorAll('button')], t = ui.words.textContent; log.chosen++;
      const tried = (log.tried[t] ??= []); // every answer once, in random order, so all wrong turns get walked too
      const left = b.map((_, k) => k).filter((k) => !tried.includes(k)), from = left.length ? left : b.map((_, k) => k); let i = from[Math.floor(Math.random() * from.length)]; if (/^Ask |Tisch bitten/.test(t)) i = /Attia|Demetrius|Timon/.test(t) ? 0 : 1; tried.push(i); b[i]?.click();
    } else if (ui.pending?.kind === 'lesson') { const ta = ui.overlay.querySelector('textarea'); ta.value = 'A note from the bot'; ta.oninput(); ui.overlay.querySelector('.primary').click(); }
    else if (!ui.talk.hidden) ui.talk.click();
    if (!hands()) g.bot?.();
  }, 40);
  setInterval(() => { if (!hands()) for (let i = 0; i < speed; i++) g.step(1 / 60); }, 16);
}

const run = async (n) => {
  const page = await browser.newPage({ viewport: { width, height }, ...(width < 600 || height < 420 ? { hasTouch: true, isMobile: true } : {}) }), errors = []; const t0 = Date.now();
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${base}?chapter=${CHAPTER}&scene=${n}&lang=${LANG_}`); await page.waitForFunction('window.ready', null, { timeout: 25000 });
  await page.evaluate(bot, [Number(SPEED), !!REAL]);
  const done = n < 6 ? `window.c.save.stage > ${n}` : 'window.g.ui.overlay?.textContent.match(/good voyage|gute Fahrt|bridge holds|Brücke hält/)'; let ok = false, k = 0;
  while (!ok && !errors.length && Date.now() - t0 < Number(LIMIT) * 1000) { ok = !!(await page.evaluate(done)); if (SHOTS) await page.screenshot({ path: `.playtest/scene${n}-${String(k++).padStart(2, '0')}.jpg`, quality: 70 }); else await page.waitForTimeout(REAL ? 60 : 200);
    if (REAL) { const t = await page.evaluate(() => document.querySelector('.bar') ? document.querySelector('.tray p').textContent : ''); if (/gust is coming|Shelter it|Hold on|kommt eine Böe|Schütze sie|Festhalten/.test(t)) await page.mouse.down(); else await page.mouse.up(); } }
  const s = await page.evaluate(() => ({ goal: window.g.ui.goal.textContent, p: window.g.player.pos.toArray().map(Math.round), free: window.g.free, words: window.botLog.words, said: window.botLog.said, chosen: window.botLog.chosen, stuck: window.botLog.stuck, time: Math.round(window.g.time), talk: window.g.ui.talk.hidden ? '' : window.g.ui.words.textContent }));
  const gaze = await page.evaluate(() => window.botLog.gaze), away = gaze.filter((x) => x[1] > 25); s.faces = `${gaze.length - away.length}/${gaze.length} at the other person`;
  if (process.env.GAZE) for (const x of away) console.log(`  scene ${n}: ${x[0]} is ${x[1]} degrees off at "${x[2]}"`); if (away.length) errors.push(`${away.length} faces look away, worst ${Math.max(...away.map((x) => x[1]))} degrees (GAZE=1 lists them)`);
  if (!ok) await page.screenshot({ path: `.playtest/fail-${CHAPTER}-${LANG_}-${n}.jpg`, quality: 80 }).catch(() => {});
  const gaps = await page.evaluate(() => [...window.missing]); if (gaps.length) errors.push(`no translation: ${gaps.join(' / ')}`);
  await page.close(); console.log(`${CHAPTER} ${LANG_} scene ${n} ${ok && !errors.length ? 'ok  ' : 'FAIL'} ${((Date.now() - t0) / 1000).toFixed(0)}s`, JSON.stringify(s), errors.slice(0, 3).join(' | ')); return ok && !errors.length;
};
const results = await Promise.all(list.map((n) => run(n).catch((e) => { console.log(`scene ${n} FAIL`, e.message.split('\n')[0]); return false; })));
process.exit(results.every(Boolean) ? 0 : 1);
