import { open } from '../../chapters';
import { V } from '../../engine/game';
import { put, tr } from '../../engine/i18n';
import { h } from '../../engine/ui';
import { ALONG, type Ctx } from './context';
import { LESSONS } from './lessons';
import { deck } from './world';

/** Harvest supper on the finished bridge. Then it is about the player's own river. */
export async function evening(c: Ctx) {
  const { g, w } = c; await g.ui.fade(true, 600); g.ui.hush(); c.mood('feast', true); g.sound.setMode('feast'); g.sound.bed('sea', 0.22); g.sound.bed('fire', 0.05); g.sound.bed('wind', 0.04); w.wheel.spin = -0.7; w.bridge.finish(); w.table.visible = true; g.goal(''); g.terrain.unlocked = 6;
  const seat = (who: Parameters<Ctx['person']>[0], s: number, z: number) => { const a = c.person(who, 40 + s * 1.35, z, s > 0 ? -Math.PI / 2 : Math.PI / 2); return a; };
  const ed = seat('edda', 1, -3.4), ta = seat('tamo', -1, -3.4), be = seat('bero', 1, 0.2), il = seat('ilka', -1, 0.2), pairs = [[ed, ta], [be, il], [seat('hanne', 1, 2), seat('rik', -1, 2)], [seat('sefa', 1, 3.7), c.person('jon', 38.65, 3.7, Math.PI / 2)], [seat('mila', 1, -1.6), seat('oda', -1, -1.6)]] as const;
  const oda = c.person('oda', 40.2, -6.6, Math.PI), chat = () => { for (const [a, b] of pairs) { if (a !== oda && b !== oda) { a.lookAt = b; b.lookAt = a; } } }; chat();
  g.place(42, -20, 0); const tall = innerHeight > innerWidth; if (tall) g.cut(V(47, 14, 30), V(40, 4, 0)); else g.cut(V(58, 11, -13), V(40, 5, 0)); g.shot(tall ? ALONG.from : V(52, 9, -12), tall ? V(40, 4, 0) : V(40, 5.4, 0), 0.3); await g.ui.fade(false, 1600);
  await g.say(null, 'Three weeks later. It is the evening of the harvest feast. The bridge has railings now, and a table.', 'Nobody could agree which bank it should stand on. So it stands in the middle.'); g.done(0);
  g.goal('Go to the table on the bridge'); await g.visit(oda, 'Talk'); g.frame(oda); chat();
  await g.say(oda, 'There you are. We have kept bread for you. Flour from over there, butter from over here.', 'They still quarrel, by the way. Yesterday about the salt. For an hour. Then Ilka asked him what he needed.', 'It was salt.');
  g.ui.hush(); oda.root.visible = g.player.root.visible = false; await listen(il, be, [[il, 'Five green beds, Bero. FIVE. I counted.'], [be, 'I heard you. The whole valley heard you. … I am glad.']]); await listen(ta, ed, [[ed, 'He is teaching me to ring the bell.'], [ta, 'What?'], [ed, 'I SAID, YOU ARE TEACHING ME THE BELL!']]);
  oda.root.visible = g.player.root.visible = true; g.frame(oda); chat(); await g.say(oda, 'I must go on soon. There are rivers everywhere.');
  const i = await g.ask(oda, 'And you? Is there somebody on the other bank for you, too?', ['Yes. I can think of somebody.', 'I would rather keep that to myself.']); await g.say(oda, i === 0 ? 'I thought so. Most people can.' : 'Of course. You don’t have to tell me. Just tell yourself.', 'Then lay the first stone. Only one sentence. You don’t have to send it. But write it down.');
  await letter(c); await finish(c);
  async function listen(a: typeof il, b: typeof il, lines: [typeof il, string][]) { const m = (a.pos.z + b.pos.z) / 2; a.lookAt = b; b.lookAt = a; const k = tall ? 1.5 : 1; g.shot(V(40.4, deck(m) + 3.1, m - 4.6 * k), V(40, deck(m) + 1.3, m), 3); g.raise(0.12); for (const [who, t] of lines) { who.speaking = 2; await g.ui.say(who.name, t); } }
}

interface Part { id: string; label: string; help: string; hold: string; bad: [RegExp, string][] }
/** Hints look for the most common slips in both languages. They only suggest; nothing is blocked. */
const PARTS: Part[] = [
  { id: 'l1', label: 'When I saw or heard that …', help: 'Only what a camera would have filmed.', hold: '… you came at nine on Friday, and not at seven',
    bad: [[/\b(always|never|every time|constantly|immer|nie|niemals|ständig|dauernd|jedes mal)\b/i, 'There is an “always” or a “never” in there. When was the last time?'], [/\b(selfish|lazy|mean|rude|stupid|egoistisch|faul|gemein|unverschämt|dumm|rücksichtslos)\b/i, 'That is a judgement. What would a camera have filmed?']] },
  { id: 'l2', label: '… I felt …', help: 'One word is enough. Would it ring?', hold: '… worried, and then sad',
    bad: [[/\b(ignored|betrayed|cheated|used|attacked|abandoned|unimportant|ignoriert|verraten|betrogen|ausgenutzt|angegriffen|unwichtig|im stich gelassen|hintergangen|respektlos behandelt|ungerecht behandelt)\b/i, 'Clonk. That word points at somebody else. What is inside you?'], [/\b(that you|like you|as if|dass du|als ob|als wärst|wie ein)\b/i, 'Clonk. That is a thought. Which feeling is under it?']] },
  { id: 'l3', label: '… because I need …', help: 'Something everybody needs. Without a name in it.', hold: '… to be able to rely on somebody',
    bad: [[/\b(you|your|du|dich|dir|dein\w*|er|sie|ihn|ihm)\b/i, 'There is a person in your need. That is the rope. What is in the bucket?']] },
  { id: 'l4', label: 'Would you …', help: 'Small, clear and doable this week. And a no is allowed.', hold: '… send me a message next time you are running late?',
    bad: [[/\b(stop|don’t|don't|not|never|no longer|nicht|kein\w*|nie|aufhören|hör auf)\b/i, 'That says what you don’t want. What would you like instead?'], [/\b(nicer|more respect|more careful|better|netter|mehr respekt|besser|aufmerksamer|freundlicher)\b/i, 'Rik would not know what to do now. What exactly would you see the person do?']] },
];

/** The player's own sentence, in four parts. */
function letter(c: Ctx) {
  const { g } = c; g.ui.hush();
  return new Promise<void>((res) => {
    const fields = PARTS.map((p) => {
      const ta = h('textarea'); ta.rows = 2; ta.maxLength = 400; ta.value = c.save.notes[p.id] ?? ''; ta.placeholder = tr(p.hold); const hint = h('p', 'hint'); hint.setAttribute('aria-live', 'polite');
      const check = () => { const bad = p.bad.find(([re]) => re.test(ta.value)); if (bad) put(hint, bad[1]); else hint.replaceChildren(); }; ta.oninput = () => { c.save.notes[p.id] = ta.value; c.store(); check(); }; check(); return h('label', 'field', h('span', '', p.label), h('small', '', p.help), ta, hint);
    });
    const go = g.ui.button('primary', 'Lay the stone', () => { g.sound.thud(); g.sound.good(); close(); g.ui.pending = null; res(); }); go.dataset.close = '';
    const close = g.ui.show(h('div', 'sheet', h('div', 'inner', h('h1', '', 'The first stone'), h('p', 'idea', 'Think of somebody you would like to talk to. Not the hardest case of your life. A small one.'), ...fields, h('p', 'empty', 'You can leave parts empty. Only you see this. It stays in this browser.'), h('div', 'foot', go)))); g.ui.pending = { kind: 'lesson' };
  });
}

/** After the feast: the bridge is free again and people stand about on both banks, some on the other one. */
function clear(c: Ctx) {
  c.w.table.visible = false; const who = [...c.cast.values()];
  who.forEach((a, i) => { const s = i % 4 < 2 ? 1 : -1, x = 33 + Math.floor(i / 4) * 5 + (i % 2) * 1.6, z = s * (15 + Math.floor(i / 4)); a.follow = null; a.at(x, z, i % 2 ? -Math.PI / 2 : Math.PI / 2); });
  for (let i = 0; i + 1 < who.length; i += 2) { who[i].lookAt = who[i + 1]; who[i + 1].lookAt = who[i]; }
}

const STEPS: [string, string][] = [
  ['What did I see?', 'Only what a camera would have filmed. Numbers and days instead of “always” and “never”.'],
  ['What do I feel?', 'A word that rings: sad, scared, angry, tired, glad. Not what the other person did.'],
  ['What do I need?', 'Something everybody needs. Look under the rope, into the bucket.'],
  ['What do I ask for?', 'Who, what, when? As a question that can take a no.'],
];
export function finish(c: Ctx) {
  const { g } = c, n = c.save.notes, mine = () => PARTS.filter((p) => n[p.id]?.trim()).map((p) => `${tr(p.label)} ${n[p.id].trim()}`), text = () => [tr('Half a Bridge: my logbook'), '', ...STEPS.flatMap(([a, b]) => [tr(a), tr(b), '']), ...(mine().length ? [tr('My first stone'), ...mine(), ''] : []), ...LESSONS.flatMap((l) => [tr(l.title), tr(l.idea), `${tr('Try it today')}: ${tr(l.practice)}`, ...(n[l.id] ? [`${tr('My note')}: ${n[l.id]}`] : []), ''])].join('\n');
  return new Promise<void>(() => {
    let close = () => {}; const copy = g.ui.button('primary', 'Copy my logbook', () => { void navigator.clipboard.writeText(text()).then(() => { put(copy, 'Copied'); }, () => { put(copy, 'Copying is blocked here. Use Print instead'); }); });
    close = g.ui.show(h('div', 'sheet', h('div', 'inner', h('h1', '', 'The bridge holds'), h('p', 'idea', 'Four questions. First for yourself, then for the other side.'), ...STEPS.flatMap(([a, b]) => [h('h3', '', a), h('p', '', b)]),
      ...(mine().length ? [h('h3', '', 'My first stone'), h('blockquote', '', ...mine().map((t) => h('p', '', document.createTextNode(t))))] : []),
      ...LESSONS.filter((l) => n[l.id]?.trim()).map((l) => h('div', '', h('h3', '', ['Your note on “{0}”', l.title]), h('p', '', document.createTextNode(n[l.id])))),
      h('h3', '', 'When it does not work'), h('p', '', 'Sometimes the other side does not want to talk. Then you still know what you feel and need, and can look for another way. And if somebody hurts or threatens you, you don’t have to understand them first. Get safe, and get help from people you trust.'),
      h('h3', '', 'Where this comes from'), h('p', '', 'The four steps come from Nonviolent Communication, which the psychologist Marshall B. Rosenberg developed from the 1960s on. This game explains them in its own words. It is not from the Center for Nonviolent Communication and was not checked by it. To go deeper, read Rosenberg’s book “Nonviolent Communication: A Language of Life” or visit cnvc.org. The first studies are encouraging, but still small. The village and its people are invented.'),
      h('div', 'foot rest', g.ui.button('tool', 'Print', () => print()), g.ui.button('tool', 'To the first chapter: A Good Shipwreck', () => open('stoicism')), g.ui.button('tool', 'Walk through the valley', () => { close(); clear(c); g.player.halt(); g.player.rest('Idle'); g.goal('The whole valley is open. Your logbook is in the corner'); g.done(Math.PI); }), g.ui.button('tool', 'Start again', () => { c.wipe(); location.reload(); })), h('div', 'foot', copy)))); g.ui.pending = { kind: 'title', n: 1 };
  });
}
