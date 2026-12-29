import { V } from '../../engine/game';
import { tell } from '../../engine/stage';
import { ALONG, type Ctx } from './context';

/** Morning mist. Two banks shout; go and see what really happened. (Observation) */
export async function look(c: Ctx) {
  const { g } = c; c.mood('mist', true); g.sound.setMode('dawn'); g.sound.bed('sea', 0.3); g.sound.bed('wind', 0.06);
  const oda = c.person('oda', 41, 21.5, 2.2), il = c.person('ilka', 36.6, 13, 3.0), be = c.person('bero', 40.6, -12.8, 0);
  g.place(60, 30.4, -1.9); const tall = innerHeight > innerWidth; if (tall) g.cut(ALONG.from, ALONG.to); else g.cut(V(61, 9, 5), V(40, 3.6, 0)); await g.ui.fade(false, 1200);
  await g.say(null, 'You have been walking home for three days. The road ends at a river.', 'There was a bridge here. Now there is only a wooden frame. And two people who are shouting.');
  g.ui.hush(); il.face(be.pos); be.face(il.pos); il.lookAt = be; be.lookAt = il; across(1.6); await g.wait(0.8);
  await say(il, 'You stole our water!'); await c.hurl(il, be.pos, false); await say(be, 'You never help anybody!'); await c.hurl(be, il.pos, false); await say(il, 'Liar!'); await c.hurl(il, be.pos, false);
  await g.say(null, 'Every word falls into the river. Nothing gets across.'); g.done(-1.9);
  g.goal('Talk to the woman with the building plan'); await g.visit(oda, 'Talk'); g.frame(oda);
  await g.say(oda, 'Morning. That was the greeting. They do it every day, since the flood.', 'I am Oda. I build bridges. Do you know how an arch works? Two halves, and each would fall over alone. They lean on each other. That is all.', 'The stone is good. The river is fine. But here nobody leans.');
  await c.pick(oda, 'You want to get across, don’t you?', ['Yes. Can’t you build it without them?', 'Yes. What can I do?'], 1, ['Half a bridge, sure. Would you like to walk on it?', '']);
  await g.say(oda, 'Go and see Ilka, over there. She will tell you terrible things about the other bank.', 'Don’t believe her. But don’t call her a liar either. Just go and look.'); g.done();
  g.goal('Talk to Ilka'); await g.visit(il, 'Talk'); g.frame(il);
  await g.say(il, 'You are new here! Good! Then you should know what they are like, over there!', 'One: they let ALL our gardens dry out. Two: Bero NEVER opens the water gate. And three: on the night of the flood, when we were in trouble, they DANCED!');
  await c.pick(il, 'So? What do you say now?', ['How awful! What bad people!', 'I am sure it was not that bad.', 'May I go and look for myself?'], 2, ['See! Even strangers can tell! That makes… I am even angrier now.', 'Not that bad? Not THAT bad? Were you there?', '']);
  await g.say(il, 'Look? Fine! Look at the garden beds. Look at my marks on the water post. Go on!'); g.done();

  let seen = 0; const goal = () => g.goal(['Go and look: {0} of 2', seen]); goal();
  const beds = V(46, 4.2, 20.4), post = V(29.6, g.terrain.height(29.6, 11.6) + 1.5, 11.6);
  await Promise.all([
    (async () => {
      await g.visit(V(46, 4, 17), 'Look at the beds', { radius: 3 }); c.regard(beds); await g.say(null, 'Five garden beds. In three of them the plants are brown. In two, fat green cabbages are growing.');
      await c.pick(null, 'What do you write down?', ['All the gardens are dry.', 'Three of five beds are dry.', 'Bero ruined three beds.'], 1, [tell('A crow is sitting on a cabbage. The cabbage is green. Look again.'), '', tell('You look for Bero in the garden beds. He is not in there. You see plants. You don’t see who is to blame.')]);
      await g.say(null, 'You write it down. It is a short sentence. It looks smaller than all that shouting.'); seen++; g.done(); goal();
    })(),
    (async () => {
      await g.visit(V(30.4, 4, 13.6), 'Look at the marks', { radius: 2.8 }); g.player.at(30.2, 13.9); c.regard(post, 5.2, 0.7); await g.say(null, 'Ilka cuts a mark in this post every time water comes. You count eleven marks. The last one is nine days old.');
      await c.pick(null, 'What do you write down?', ['Bero never opens the gate.', 'Bero opens the gate too rarely.', 'The water came eleven times. The last time was nine days ago.'], 2, [tell('Never? You put your finger on the marks. One, two, three… eleven.'), tell('Too rarely for whom? That is an opinion. The post only knows numbers.'), '']);
      await g.say(null, 'Eleven is not a lot. But it is a long way from never.'); seen++; g.done(); goal();
    })(),
  ]);
  g.goal('Tell Ilka what you saw'); await g.visit(il, 'Talk'); g.frame(il);
  await g.say(il, 'Three of five. Eleven times. Hm. Well. Yes. I did cut those marks myself.', 'But they danced! On the night of the flood! I saw it!');
  await c.pick(il, 'I was standing right here!', ['What exactly did you see?', 'Nobody dances in a flood.', 'Why do you think they did that?'], 0, ['', 'Are you saying I am lying? I have eyes!', 'Because they are heartless! Because they laugh at us! Because… I don’t know. How should I know?']);
  await g.say(il, 'Lights! Lanterns. They went back and forth, back and forth. For hours.');
  await c.pick(il, 'That is dancing, isn’t it?', ['Did you hear music?', 'Yes, that sounds like dancing.'], 0, ['', 'There! You see! … Why do you look at me like that?']);
  await g.say(il, 'Music? No. Only the water.', 'So… lanterns went back and forth. That is what I saw. The dancing… I put that in myself.');
  const i = await g.ask(il, 'It sounds so small now.', ['But now it is true.', 'And now nobody can say it is a lie.']); await g.say(il, i === 0 ? 'True. Yes. I could say that to anybody’s face.' : 'Ha! That is right. Try and argue with eleven marks!');
  g.ui.hush(); il.face(be.pos); il.lookAt = be; be.lookAt = il; g.player.lookAt = be; across(1.8);
  await c.pick(null, 'Bero is still standing on the other bank. What should Ilka shout this time?', ['“You never give us water!”', '“The last water came nine days ago!”', '“Can’t you count, you old donkey?”'], 1, [tell('“And you never say thank you!” Splash. Two more stones in the river.'), '', tell('“Hee-haw!” shouts Bero. He is quite good at it. Splash.')]);
  await say(il, 'Bero! The last water came nine days ago!'); await c.hurl(il, be.pos, true); await g.wait(0.4); await say(be, 'Nine? … I thought it was five.');
  await g.say(null, 'It is quiet for a moment. For the first time, a sentence has landed on the other side.'); oda.at(g.player.pos.x + 1.5, g.player.pos.z + 1.4); g.frame(oda); await g.say(oda, 'Hm. He answered. I will lay a stone on each side for that.');
  await c.learn(0); c.leave('bero'); g.done(-1.3);
  function across(speed: number) { if (tall) g.shot(ALONG.from, ALONG.to, speed); else g.shot(V(60, 8.6, 1), V(39, 3.2, 0), speed); g.raise(tall ? 0.1 : 0); }
  async function say(a: typeof il, t: string) { a.speaking = 1.5; await g.ui.say(a.name, t); }
}
