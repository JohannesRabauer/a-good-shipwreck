import type { Actor } from '../../engine/character';
import { V } from '../../engine/game';
import type { Ctx, Who } from './context';
import { AT } from './world';

const G = AT.garden;
type Taint = 'vain' | 'mock' | 'rush' | null;
interface Guest {
  who: Who; x: number; z: number; good: boolean; leaves: Taint; open: string[]; ask: string; options: string[]; reply: string[]; after: string;
  /** What comes out of your mouth instead, if the last person you spoke to rubbed off on you. */
  spoil?: Partial<Record<'vain' | 'mock' | 'rush', { index: number; instead: string; reply: string }>>; supper: string;
}
const GUESTS: Guest[] = [
  { who: 'crispus', x: G.x + 9.2, z: G.z + 4, good: false, leaves: 'vain',
    open: ['The survivor! In person! They said you were tall, but this tall? Wonderful! The gods must love you!'], ask: 'And what will you do now? I am sure it is brilliant!',
    options: ['Borrow money and buy purple again.', 'Never set foot on a ship again.'], reply: ['Brilliant! So brave! Nobody else would dare!', 'Brilliant! So wise! Nobody else would think of that!'],
    after: 'You feel taller as you walk away. The flame in your lamp is taller too. It smokes.', supper: 'Crispus agreed with everything you said. Then you said the opposite. He agreed with that too.' },
  { who: 'drusa', x: G.x + 6.4, z: G.z + 8.6, good: false, leaves: 'mock',
    open: ['Psst! Come here, next to me. From here you can see everybody.', 'Look at that one, with the patches. He owns one cup. One! They say he talks to it.'], ask: 'Come on, that is funny.',
    options: ['Laugh.', 'What has he done to you?'], reply: ['There! I knew you were one of us. Now look at that girl’s hair!', 'To me? Nothing. That is why it is so much fun.'],
    after: 'You look at the next person, and you are already searching for something to laugh at.', supper: 'Drusa made jokes about everyone. When you went to get bread, you heard her laugh. Then you heard your own name.' },
  { who: 'gallus', x: G.x - 5.6, z: G.z + 9.4, good: false, leaves: 'rush',
    open: ['You missed the games! Forty fights! And the noise! Who won? No idea! How did I get home? No idea!'], ask: 'Tomorrow again! Everybody is going! You are coming too, yes?',
    options: ['Did you enjoy it?', 'If everybody goes, I will go too.'], reply: ['Did I enjoy it? I was there! Everybody was there! What kind of question is that?', 'That is the spirit! Do not think! Just come!'],
    after: 'Your heart is beating faster. You do not know why.', supper: 'Gallus shouted about tomorrow all evening. In the end you were shouting too. You remember nothing.' },
  { who: 'attia', x: G.x - 9, z: G.z + 4.4, good: true, leaves: null,
    open: ['There is seaweed in your hair. And you have told the story of the wreck twice now. The second time, the wave was bigger.'], ask: 'I say it because nobody else here will.',
    options: ['Thank you. I did not notice.', 'That is a bit rude.'], reply: ['Good. Most people get angry. By the way, the true story is better. Tell that one.', 'Maybe. It is still seaweed. Hold still.'],
    spoil: { vain: { index: 0, instead: 'Actually, people love my stories.', reply: 'You talked to Crispus before. I can hear it. The true story is still better.' }, mock: { index: 0, instead: 'And who did your hair? A goat?', reply: 'You stood next to Drusa before. That was her voice, not yours. Try again tomorrow.' }, rush: { index: 0, instead: 'What? Sorry. Never mind. What?', reply: 'You did not listen. Breathe. Seaweed. In your hair.' } },
    after: 'You feel a little smaller, and much calmer.', supper: 'Attia told you that you interrupt people. She was right. By the end of the evening you had stopped.' },
  { who: 'demetrius', x: G.x - 8.6, z: G.z - 5.6, good: true, leaves: null,
    open: ['Sit down. The ground costs nothing. Here, bread.'], ask: 'So you lost everything? Good! Now you will find out how strong you are. Lucky people never find out.',
    options: ['You own almost nothing. Are you not afraid?', 'How do you live like this?'], reply: ['I was afraid when I owned things. Every night I counted them. Now I own nothing, and I sleep well.', 'I ask: what do I need today? Bread. Water. Somebody to talk to. Look, I have all three.'],
    spoil: { vain: { index: 1, instead: 'I am used to better company.', reply: 'Good. And does better company give you bread? No? Then take some of mine.' }, mock: { index: 1, instead: 'Is it true you talk to your cup?', reply: 'Who says so? People talk. My belly makes noises too, and I do not listen to it. Bread?' }, rush: { index: 1, instead: 'I have to go. Everybody is going somewhere!', reply: 'Where?' } },
    after: 'You notice that you are not hungry any more. You do not feel poor, either.', supper: 'Demetrius ate little and laughed a lot. For one hour you forgot your cargo.' },
  { who: 'timon', x: G.x + 9.6, z: G.z - 4.6, good: true, leaves: null,
    open: ['Oh. It is you. I was at the helm, you know. When it happened.', 'Do you want to shout at me? Go on. This is my third cup.'], ask: 'I think about it all the time. If I had turned a little sooner …',
    options: ['Nobody could save a ship in that storm. Come and eat something.', 'Well, somebody was steering.'], reply: ['Nobody else asked me to sit with them. Yes. All right. Thank you.', 'He puts the cup down. “Yes,” he says. “Somebody was.”'],
    spoil: { vain: { index: 0, instead: 'It was my cargo. Think about how I feel!', reply: 'Yes. Of course. Sorry.' }, mock: { index: 0, instead: 'Lovely steering, by the way.', reply: 'He laughs with you. It is not a happy laugh.' }, rush: { index: 0, instead: 'Cheer up! Have another drink!', reply: 'He has another.' } },
    after: 'When you leave, he sits up a little straighter.', supper: 'At first Timon hardly spoke. Then you asked him about the stars. He explained them for an hour, with both hands.' },
];

/** Garden party. Company rubs off: what the last person was like changes what you can say to the next one. */
export async function seneca(c: Ctx) {
  const { g, w } = c, light = w.lamp;
  c.mood('feast'); g.sound.setMode('feast'); g.sound.bed('sea', 0.1); g.sound.bed('wind', 0.1);
  const sen = c.person('seneca', G.x - 1.5, G.z + 8.4, 0.2), people = new Map<Who, Actor>();
  for (const q of GUESTS) { const a = c.person(q.who, q.x, q.z); a.face(q.who === 'drusa' ? { x: G.x, z: G.z } : { x: G.x + (q.x - G.x) * 1.4, z: G.z + (q.z - G.z) * 0.3 }); people.set(q.who, a); }
  people.get('timon')!.rest('Sit_Floor_Idle'); people.get('demetrius')!.rest('Sit_Floor_Idle');
  g.goal('Follow the music to the garden'); await g.visit(sen, 'Talk'); g.frame(sen);
  await g.say(sen, 'Welcome, welcome! I am Seneca. I write about the simple life, and I am very rich. You may laugh. I do too.', 'I am not your doctor. I am sick too, and my bed is next to yours. But I can tell you what helps me.',
    'When I go into a crowd, I come home a worse man. More greedy, more proud, more cruel. Nobody told me to. I only stood next to it.', 'I have six guests here, and your table has three places. Talk to them, and watch your lamp. Then choose who sits with you tonight.');
  g.done();

  let taint: Taint = null; const met = new Set<Who>(), seated = new Set<Who>(), offs: (() => void)[] = [];
  const label = () => { g.goal(met.size < 6 ? ['Guests met: {0} of 6. Seats filled: {1} of 3', met.size, seated.size] : ['Seats filled: {0} of 3', seated.size]); };
  const smoke = () => { if (taint) { light.tint('#ffd9c0', '#b8405a'); light.power = 1.25; } else { light.tint('#fff0b8', '#ff7a1c'); c.trimLamp(); } };
  const invite = async (q: Guest, a: Actor) => {
    if (seated.has(q.who)) { if (await g.ask(null, ['{0} has a place at your table.', a.name], ['Leave it that way.', 'Give the place to someone else.'])) seated.delete(q.who); return; }
    if (seated.size >= 3) { await g.say(null, 'Your table is full. First free a place, then you can invite this guest.'); return; }
    if ((await g.ask(null, ['Ask {0} to sit at your table tonight?', a.name], ['Yes, offer a place.', 'Not now.'])) === 0) { seated.add(q.who); g.sound.good(); a.gesture('Cheer'); }
  };
  label();
  for (const q of GUESTS) {
    const a = people.get(q.who)!; let mark = true; let off = () => {};
    const run = async () => {
      g.frame(a);
      if (!met.has(q.who)) {
        await g.say(a, ...q.open); const sp = taint ? q.spoil?.[taint] : undefined;
        if (sp) await g.say(null, 'You know what you want to say. But something else comes out first.');
        const i = await g.ask(a, q.ask, q.options, sp); const spoken = sp && i === sp.index ? sp.reply : q.reply[i], told = spoken.startsWith('He ');
        await g.say(told ? null : a, spoken); taint = q.leaves; smoke(); await g.say(null, q.after); met.add(q.who); if (mark) { mark = false; off(); off = g.spot(() => a.pos, 'Talk', () => void run(), { mark: false }); }
      } 
      await invite(q, a); g.done(); label();
    };
    off = g.spot(() => a.pos, 'Talk', () => void run()); offs.push(() => off());
  }
  for (;;) {
    let ready = false; const watch = g.tick(() => { ready = seated.size === 3 && met.size >= 4 && !g.ui.busy && g.free; }); await g.until(() => ready); watch();
    g.goal('Go to Seneca when your table is ready');
    const keep = g.tick(() => { if (seated.size < 3 && g.free) label(); else if (g.free && !g.ui.busy) g.goal('Go to Seneca when your table is ready'); });
    await new Promise<void>((res) => { const off = g.spot(() => sen.pos, 'Sit down to supper', () => { if (seated.size < 3) return; off(); res(); }); }); keep();
    // --- Supper ---------------------------------------------------------------------------
    g.free = false; await g.ui.fade(true, 600); const seats: [number, number, number][] = [[-2.9, 0.1, Math.PI / 2], [2.9, 0.1, -Math.PI / 2], [0, -2.5, 0]];
    const homes = [...seated].map((who, i) => { const a = people.get(who)!, q = GUESTS.find((x) => x.who === who)!, [x, z, t] = seats[i]; a.lift = 0.62; a.at(G.x + x, G.z + z, t).rest('Sit_Chair_Idle'); return () => { a.lift = 0; a.at(q.x, q.z).rest(who === 'timon' || who === 'demetrius' ? 'Sit_Floor_Idle' : 'Idle'); }; });
    g.player.at(G.x, G.z + 3.1, Math.PI); sen.at(G.x - 9, G.z + 9); g.cut(V(G.x + 3, G.h + 3.5, G.z + 4.9), V(G.x, G.h + 1.2, G.z - 0.6)); g.shot(V(G.x + 1.6, G.h + 3.4, G.z + 5.3), V(G.x, G.h + 1.2, G.z - 0.6), 0.12); g.raise(0.08); await g.ui.fade(false, 600);
    const good = GUESTS.filter((q) => seated.has(q.who) && q.good).length;
    g.watch(g.player.headPos(), [...seated].map((who) => people.get(who)!));
    for (const who of seated) { g.player.lookAt = people.get(who)!; await g.say(null, GUESTS.find((q) => q.who === who)!.supper); }
    taint = good === 3 ? null : 'vain'; smoke(); g.ui.hush(); await g.wait(0.8); await g.ui.fade(true, 500); g.watch(null); homes.forEach((f) => f()); sen.at(G.x - 1.5, G.z + 8.4, 0.2); g.place(G.x - 1, G.z + 11.2, Math.PI); g.frame(sen); await g.ui.fade(false, 500);
    if (good === 3) break;
    await g.say(sen, good === 2 ? 'Almost! And how is your lamp?' : 'And how is your lamp now?', 'You chose somebody who made you feel good. I know that mistake. I made it with an emperor. To feel good is one thing. To become good is another.', 'Think again. Who told you the truth? Who needs very little? And who felt better because you were there?'); taint = null; smoke(); g.done(); label();
  }
  offs.forEach((f) => f());
  await g.say(sen, 'Look at that flame! Clear as glass.', 'One friend tells you the truth. One friend shows you how little you need. That is better medicine than anything I own.');
  const t = await g.ask(sen, 'But why Timon? What can he teach you?', ['He needed a friend more than I needed a teacher.', 'When I explained things to him, I understood them better myself.']);
  await g.say(sen, t === 0 ? 'Yes! Look for people who make you better. And welcome people you can help. It works both ways: we learn while we teach.' : 'Ha! That is my favourite part. We learn while we teach. Why do you think I talk so much?', 'And the others? Do not copy them because they are many. Do not hate them because they are different. Be kind, and go home early.');
  await c.learn(2); g.done(0.9);
}
