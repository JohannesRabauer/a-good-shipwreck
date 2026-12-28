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
    open: ['The survivor! They told me you were tall, but I had no idea. The gods must have plans for you.'], ask: 'And what will you do next? Whatever it is, I already admire it.',
    options: ['Borrow money and buy purple again.', 'Never set foot on a ship again.'], reply: ['Brilliant! Bold! Nobody else would dare.', 'Brilliant! So wise! Nobody else would see it.'],
    after: 'You walk away feeling taller. The flame in your lamp is taller too, and smoking.', supper: 'Crispus agreed with everything you said. Then you contradicted yourself, and he agreed with that.' },
  { who: 'drusa', x: G.x + 6.4, z: G.z + 8.6, good: false, leaves: 'mock',
    open: ['Come here, stand by me. You get the best view of everyone from here.', 'See the one in the patched tunic? Owns a single cup. I am told he talks to it.'], ask: 'Go on, that is funny.',
    options: ['Laugh.', 'What has he done to you?'], reply: ['There! I knew you were one of us. Now, look at that girl’s hair.', 'Done? Nothing at all. That is what makes it such good sport.'],
    after: 'You catch yourself looking for what is wrong with the next person.', supper: 'Drusa was very funny about everyone. When you went to fetch bread, you heard laughter, and your own name.' },
  { who: 'gallus', x: G.x - 2.4, z: G.z + 10.6, good: false, leaves: 'rush',
    open: ['You missed the games! Forty pairs, and the noise! I do not remember who won. I do not remember going home, either.'], ask: 'Same again tomorrow. Everybody goes. You are coming, yes?',
    options: ['Did you enjoy it?', 'If everybody goes, I suppose so.'], reply: ['Enjoy it? I was there. Everyone was there. What sort of question is that?', 'That is the spirit! Do not think about it, just come.'],
    after: 'Your heart is beating faster than it was. You could not say why.', supper: 'Gallus shouted through supper about tomorrow. You left the table louder than you came, and remember none of it.' },
  { who: 'attia', x: G.x - 9, z: G.z + 4.4, good: true, leaves: null,
    open: ['You have seaweed in your hair. And I have now heard you tell the story of the wreck twice. The wave was bigger the second time.'], ask: 'I am only saying it because nobody else here will.',
    options: ['Thank you. I had not noticed.', 'That is a bit rude.'], reply: ['Good. Most people sulk. The true version is better, by the way. Tell that one.', 'It is. It is also seaweed. Hold still.'],
    spoil: { vain: { index: 0, instead: 'People love my stories, actually.', reply: 'You have been talking to Crispus. It wears off. The true version of your story is better, by the way.' }, mock: { index: 0, instead: 'And who did your hair, a goat?', reply: 'You have been standing next to Drusa. That was her voice, not yours. Try again tomorrow.' }, rush: { index: 0, instead: 'What? Sorry. Never mind. What?', reply: 'You did not hear a word. Breathe. I said there is seaweed in your hair.' } },
    after: 'You feel slightly smaller, and a good deal steadier.', supper: 'Attia told you that you interrupt people. She was right. By the end of supper you had stopped.' },
  { who: 'demetrius', x: G.x - 8.6, z: G.z - 5.6, good: true, leaves: null,
    open: ['Sit, there is bread. I would offer you a chair, but I gave it away.'], ask: 'You look like someone who has just lost a great deal.',
    options: ['You own almost nothing. Does it not frighten you?', 'How do you manage?'], reply: ['Owning things frightened me. I lay awake at night counting them. Now I sleep.', 'I ask what I need today. It is always a shorter list than I expected. Bread. Some water. You, to talk to.'],
    spoil: { vain: { index: 1, instead: 'I am rather more used to finer company.', reply: 'Then you must be hungry. Finer company never offers bread.' }, mock: { index: 1, instead: 'Is it true you talk to your cup?', reply: 'It is an excellent listener. And it has never once repeated what I said. Bread?' }, rush: { index: 1, instead: 'I cannot stay, everyone is going somewhere.', reply: 'Where?' } },
    after: 'You notice that you are not hungry, and that you were not cold after all.', supper: 'Demetrius ate little and laughed often. For an hour you forgot to miss your cargo.' },
  { who: 'timon', x: G.x + 9.6, z: G.z - 4.6, good: true, leaves: null,
    open: ['Oh. You. I was at the helm, you know. When it happened.', 'If you came to shout at me, go ahead. This is my third cup.'], ask: 'I keep going over it. If I had turned a moment sooner.',
    options: ['Nobody could have held her in that sea. Come and eat something.', 'Well, somebody was steering.'], reply: ['You are the first person to ask me to sit down. All right. Yes. Thank you.', 'He puts the cup down. “Yes,” he says. “Somebody was.”'],
    spoil: { vain: { index: 0, instead: 'It was my cargo. Think how I feel.', reply: 'Yes. Of course. Sorry.' }, mock: { index: 0, instead: 'Lovely steering, by the way.', reply: 'He laughs along with you. It is not a good laugh.' }, rush: { index: 0, instead: 'Cheer up! Have another!', reply: 'He has another.' } },
    after: 'He sits up a little straighter when you leave than when you came.', supper: 'Timon hardly spoke at first. Then you asked him to explain the stars to you, and he did, for an hour, with both hands.' },
];

/** Garden party. Company rubs off: what the last person was like changes what you can say to the next one. */
export async function seneca(c: Ctx) {
  const { g, w } = c, light = w.lamp;
  c.mood('feast'); g.sound.setMode('feast'); g.sound.bed('sea', 0.1); g.sound.bed('wind', 0.1);
  const sen = c.person('seneca', G.x - 1.5, G.z + 8.4, 0.2), people = new Map<Who, Actor>();
  for (const q of GUESTS) { const a = c.person(q.who, q.x, q.z); a.face(q.who === 'drusa' ? { x: G.x, z: G.z } : { x: G.x + (q.x - G.x) * 1.4, z: G.z + (q.z - G.z) * 0.3 }); people.set(q.who, a); }
  people.get('timon')!.rest('Sit_Floor_Idle'); people.get('demetrius')!.rest('Sit_Floor_Idle');
  g.goal('Follow the music to the garden'); await g.visit(sen, 'Talk'); g.frame(sen);
  await g.say(sen, 'Welcome, welcome. Seneca. I write plays, I advise emperors, and I eat too well. I know exactly how far I am from wise.', 'So I will only tell you what I learned the hard way. I never come home from a crowd with the character I took out.',
    'Greedier. Crueller, some days. Not because anyone argued me into it. I simply stood next to it for an afternoon.', 'There are six guests in my garden and three places at your table. Talk to them. Watch your lamp while you do. Then choose who sits with you tonight.');
  g.done();

  let taint: Taint = null; const met = new Set<Who>(), seated = new Set<Who>(), offs: (() => void)[] = [];
  const label = () => { g.goal(met.size < 6 ? ['Guests met: {0} of 6. Seats filled: {1} of 3', met.size, seated.size] : ['Seats filled: {0} of 3', seated.size]); };
  const smoke = () => { if (taint) { light.tint('#ffd9c0', '#b8405a'); light.power = 1.25; } else { light.tint('#fff0b8', '#ff7a1c'); c.trimLamp(); } };
  const invite = async (q: Guest, a: Actor) => {
    if (seated.has(q.who)) { if (await g.ask(null, ['{0} has a place at your table.', a.name], ['Leave it that way.', 'Give the place to someone else.'])) seated.delete(q.who); return; }
    if (seated.size >= 3) { await g.say(null, 'Your table is full. Free a place first if you want this one.'); return; }
    if ((await g.ask(null, ['Ask {0} to sit at your table tonight?', a.name], ['Yes, offer a place.', 'Not now.'])) === 0) { seated.add(q.who); g.sound.good(); a.gesture('Cheer'); }
  };
  label();
  for (const q of GUESTS) {
    const a = people.get(q.who)!; let mark = true; let off = () => {};
    const run = async () => {
      g.frame(a);
      if (!met.has(q.who)) {
        await g.say(a, ...q.open); const sp = taint ? q.spoil?.[taint] : undefined;
        if (sp) await g.say(null, 'You know what you want to say. Something else gets there first.');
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
    for (const who of seated) await g.say(null, GUESTS.find((q) => q.who === who)!.supper);
    taint = good === 3 ? null : 'vain'; smoke(); g.ui.hush(); await g.wait(0.8); await g.ui.fade(true, 500); homes.forEach((f) => f()); sen.at(G.x - 1.5, G.z + 8.4, 0.2); g.place(G.x - 1, G.z + 11.2, Math.PI); g.frame(sen); await g.ui.fade(false, 500);
    if (good === 3) break;
    await g.say(sen, good === 2 ? 'Nearly. How does your lamp look?' : 'And how does your lamp look now?', 'You chose somebody who made you feel good. That is not the same as somebody who makes you good.', 'Think it over. Who told you something true? Who showed you how to need less? And who was better off because you were there?'); taint = null; smoke(); g.done(); label();
  }
  offs.forEach((f) => f());
  await g.say(sen, 'Look at that flame. Clear as glass.', 'A friend who tells you the truth. A friend who shows you how little you need.');
  const t = await g.ask(sen, 'But why Timon? He had nothing to teach you.', ['He needed company more than I needed a teacher.', 'Explaining it to him made it clearer to me.']);
  await g.say(sen, t === 0 ? 'Yes. Welcome the people you can help. And you will find it goes both ways: we learn while we teach.' : 'Ha! You have found my favourite part. We learn while we teach.', 'As for the others: be polite, wish them well, help them if they ask. You need not hate them for being many, nor copy them for it.');
  await c.learn(2); g.done(0.9);
}
