import { open } from '../../chapters';
import { V } from '../../engine/game';
import { put, tr } from '../../engine/i18n';
import { h } from '../../engine/ui';
import type { Ctx } from './context';
import { LESSONS } from './lessons';

/** Morning. Somebody else has lost everything, and this time you are the one by the fire. */
const TALK: { ask: string; options: string[]; right: number; wrong: string[]; reply: string }[] = [
  { ask: 'It is all gone. The oil. The ship. All of it. I have nothing left.', options: ['Do not be sad. It is only stuff.', 'You swam through that storm and pulled two people out. The sea did not take that from you.', 'You will soon be rich again.'], right: 1, wrong: ['It was eleven years of work. Do not say “only”.', '', 'You do not know that. Nobody knows that.'], reply: 'I did, yes. I did not even think. I just held on to them.' },
  { ask: 'I should have stopped somewhere safe. I should have known about the wind!', options: ['You steered as well as you could. The wind was never up to you.', 'Yes, you should have checked.', 'Everything happens for a reason.'], right: 0, wrong: ['', 'Do you think I have not told myself that all night?', 'What reason? Tell me one. No. Please do not.'], reply: 'Not up to me. No. I suppose it was not.' },
  { ask: 'My partners will call me a fool. They will never trust me again. My life is over.', options: ['Forget them, people are idiots.', 'Which of these three things has really happened?', 'You could change your name.'], right: 1, wrong: ['I have to work with those idiots.', '', 'She almost laughs. Almost.'], reply: 'None of them. The ship sank. That happened. The rest I made up.' },
  { ask: 'Why are you smiling? How can you sit there so calmly? Do you not feel anything?', options: ['A wise person feels nothing.', 'I felt all of it. Yesterday I was lying where you are now. It passes, if you do not keep feeding it.', 'It is easy once you know how.'], right: 1, wrong: ['Then I do not want to be wise.', '', 'Then you have forgotten how it feels.'], reply: 'Yesterday? You? So it can be done in a day.' },
  { ask: 'And the others from my ship? They are up at the theatre, with strangers.', options: ['I am sure someone is looking after them.', 'Come with me. There is bread. And I want you to meet some people.', 'You should worry about yourself first.'], right: 1, wrong: ['You are sure? Did you go and look?', '', 'They are my crew. They are part of me.'], reply: 'Yes. All right. Give me your hand.' },
];

export async function epilogue(c: Ctx) {
  const { g, w } = c; c.leave(...[...c.cast.keys()].filter((k) => k !== 'timon')); await g.ui.fade(true, 10); c.mood('newday', true); g.sound.setMode('dawn'); g.sound.bed('sea', 0.45); g.sound.bed('rain', 0); g.sound.bed('wind', 0.06); g.share.uniforms.wind.value = 1; w.setDye(0.12); w.beacon.power = 0.6; g.goal('');
  Object.values(w.cargo).forEach((o) => { o.visible = false; }); const k = c.person('kleio', 1.5, 76.6, 2.4).rest('Lie_Idle'), ti = c.person('timon', 5.8, 63.8, -2.2); g.place(-6.6, 68.4, 2.2); g.player.rest('Sit_Floor_Idle'); g.cut(V(-14, 6.4, 60), V(-2, 1.4, 72)); g.shot(V(-11.5, 5, 62.4), V(-1, 1.8, 73), 0.2); await g.ui.fade(false, 2200);
  await g.say(null, 'Morning. The second ship lost its cargo on the rocks, but not one person. You counted them twice.', 'You are sitting where Zeno sat. He is gone. He left you two dried figs.', 'Someone is lying at the edge of the water.'); g.player.rest('Idle'); g.done(2.2); g.goal('Go to her');
  await g.visit(k, 'Wake her'); k.rest('Idle'); k.gesture('Lie_StandUp'); g.free = false; await g.wait(1.7); g.frame(k); await g.say(k, 'Where am I? Who are you?', 'I am Kleio. I had a cargo of oil. I had a ship.');
  for (const q of TALK) { for (;;) { const i = await g.ask(k, q.ask, q.options); if (i === q.right) { g.sound.soft(); break; } g.sound.low(); await g.say(q.wrong[i].startsWith('She ') ? null : k, q.wrong[i]); } await g.say(k, q.reply); }
  await g.say(k, 'Who taught you all this?'); const last = await g.ask(k, 'It must have cost a fortune.', ['One cargo of purple dye.', 'I will show you. It is a long walk.']); await g.say(k, last === 0 ? 'Expensive.' : 'I have time, it seems.'); if (!last) await g.say(null, '“No,” you say. “It was a good price.”');
  g.ui.hush(); ti.gesture('Cheer'); k.follow = { target: () => g.player.pos, gap: 1.9 }; void g.player.walkTo(-10, 60, 2.4); g.shot(V(9, 11, 88), V(-6, 3.5, 60), 0.35); g.sound.good(); await g.wait(5); await finish(c);
}

const DAY: [string, string][] = [
  ['In the morning, two minutes', 'Ask what might go wrong today and who might be difficult. Decide what kind of person you want to be when it does.'],
  ['During the day, one breath', 'When something stings, stop. What happened? What did I add? Which part is mine? Then do the next small thing.'],
  ['In the evening, three questions', 'What did I do badly? What did I do well? What could I do differently? Answer like a friend, not like a judge.'],
];
/** The take-home page: a plan for one day, and every note the player wrote. */
export function finish(c: Ctx) {
  const { g } = c, text = () => [tr('A Good Shipwreck: my logbook'), '', ...DAY.flatMap(([a, b]) => [tr(a), tr(b), '']), ...LESSONS.flatMap((l) => [tr(l.title), tr(l.idea), `${tr('Try it today')}: ${tr(l.practice)}`, ...(c.save.notes[l.id] ? [`${tr('My note')}: ${c.save.notes[l.id]}`] : []), ''])].join('\n');
  return new Promise<void>(() => {
    let close = () => {}; const copy = g.ui.button('primary', 'Copy my logbook', () => { void navigator.clipboard.writeText(text()).then(() => { put(copy, 'Copied'); }, () => { put(copy, 'Copying is blocked here. Use Print instead'); }); });
    close = g.ui.show(h('div', 'sheet', h('div', 'inner', h('h1', '', 'You made a good voyage'), h('p', 'idea', 'Nobody becomes a Stoic in an afternoon. They called it training, and trained every day. Here is one day of it.'), ...DAY.flatMap(([a, b]) => [h('h3', '', a), h('p', '', b)]),
      ...LESSONS.filter((l) => c.save.notes[l.id]?.trim()).map((l) => h('div', '', h('h3', '', ['Your note on “{0}”', l.title]), h('p', '', document.createTextNode(c.save.notes[l.id])))),
      h('h3', '', 'If you want to read the originals'), h('p', '', 'Start with the Enchiridion of Epictetus. It is about twenty pages long. Then the Meditations of Marcus Aurelius, a few lines at a time, and Seneca’s Letters when you want company. All three are free online in older translations.'),
      h('h3', '', 'What is real here'), h('p', '', 'The teachers, their ideas and the quotations in your logbook are real. They speak here the way they did in the old texts, only in simpler words. Zeno’s shipwreck is an old story that ancient writers already argued about. The island, the conversations and the goat are invented.'),
      h('div', 'foot rest', g.ui.button('tool', 'Next chapter: Half a Bridge', () => open('nvc')), g.ui.button('tool', 'Print', () => print()), g.ui.button('tool', 'Walk the island freely', () => { close(); g.player.halt(); g.player.rest('Idle'); g.goal('The whole island is open. Your logbook is in the corner'); g.done(Math.PI); }), g.ui.button('tool', 'Start again', () => { c.wipe(); location.reload(); })), h('div', 'foot', copy)))); g.ui.pending = { kind: 'title', n: 1 };
  });
}
