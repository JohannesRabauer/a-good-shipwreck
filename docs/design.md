# Design

## The idea

Zeno of Citium founded Stoicism after losing a cargo of purple dye in a shipwreck. "I made a prosperous voyage when I was wrecked," he is reported to have said. The player gets the same wreck, and the title is what they should be able to say at the end.

The story is one day, from dawn to dawn. Each scene has its own hour and light, so the island is easy to remember, and the Stoic daily practice (prepare in the morning, check during the day, review at night) is built into its shape.

## Rules for a scene

1. **You do it before it is explained.** The mechanic is the lesson. The teacher only names what you just experienced.
2. **Wrong turns are allowed and cost nothing.** Nobody is scolded. A wrong answer shows what it leads to, and you try again.
3. **Say what it does not mean.** Stoicism is often misread as coldness or giving up. Every logbook page corrects one misreading.
4. **Bring it home.** Every page ends with something to try today and a private question about the player's own life.
5. **Use it again later without a label.** The storm needs every lesson and never says which. The epilogue makes the player the teacher.

| Scene | Hour | Teacher | What you do | What it shows |
| --- | --- | --- | --- | --- |
| Beach | Dawn | Zeno | The tide takes your cargo while a sailor is trapped | Only your character is fully yours |
| Terrace | Morning | Epictetus | Archery in gusts; only the aim is scored | Control: my part, not my part |
| Garden | Golden hour | Seneca | Fill three seats. After bad company, your kinder lines are struck out and something worse comes out | Character is catching |
| Hollow | Dusk, fog | Marcus Aurelius | Shadows grow when you back away; strike out what you added yourself | Event and judgement. One shadow stays real |
| Theatre | Night | Hierocles | Bring four people one ring closer, one of them with a kind no | Justice, the other half of calm |
| Summit | Storm | Nobody | Push the rockfall into the gap, relight a beacon that failed, then wait | Everything at once |
| Beach | Next dawn | You | Comfort the next castaway | Teaching as the test |

## The two chapters

| | A Good Shipwreck | Half a Bridge |
| --- | --- | --- |
| Teaches | Stoicism | Nonviolent communication |
| Place | An island you climb once, dawn to night | A valley with two banks you cross back and forth |
| Running image | Lamps being lit | Words as stones: harsh ones sink, honest ones hold |
| Mystery | What could the sea not take? | What really happened on the night of the flood? |
| Final exam | The storm: use all five lessons | The bridge: ten people, two half-truths, one last stone |
| At the end | Three questions for tonight | One sentence for somebody in your own life |

In Half a Bridge every lesson is a thing you do before it is named: look at the garden beds before you repeat "all", ring a bell with a word, draw up a bucket, give Rik an order he takes literally, say nothing at Edda's door. Wrong answers are not punished; they show what such a sentence does to people. The player's own hurt comes first in the finale, because the method starts with yourself. The four steps are never used as a formula people must recite.

## Adding another chapter

`src/engine` knows nothing about any chapter. A new one needs an entry in `src/chapters.ts` and its own folder in `src/journeys` with a place (`TerrainSpec` and what stands on it), moods, looks, lessons, a German table, one async function per scene, and an `index.ts` that hands all of it to `run()`. `Stage` in `src/engine/stage.ts` looks after the cast, saving, lessons and questions with wrong turns. Scenes read like a script:

    await g.visit(teacher, 'Talk'); g.frame(teacher);
    await c.pick(teacher, 'Was that a good shot?', ['No.', 'Yes.'], 1, ['Look at the archer, not at the target.', '']);
