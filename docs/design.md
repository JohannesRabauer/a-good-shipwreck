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

## Adding another journey, such as nonviolent communication

`src/engine` knows nothing about Stoicism. A new journey needs its own folder in `src/journeys` with a route and sites (`TerrainSpec`), moods, looks, lessons, and one async function per scene. Scenes read like a script:

    await g.visit(teacher, 'Talk'); g.frame(teacher);
    const i = await g.ask(teacher, 'Was that a good shot?', ['No.', 'Yes.']);

`main.ts` picks the journey to start. A chooser is only needed once there are two.
