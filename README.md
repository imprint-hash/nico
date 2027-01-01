# Nico

You gave her a new phone. Then you went home. Nico stays.

Nico is an old teacher who lives on a [Sprite](https://sprites.dev). Mum sees her own house. She touches the thing that is giving her trouble and tells him about it. He builds it in front of her in 3D, shows her which button to press, and lets her try alone. When it matters, he writes to you.

**Try him:** https://nico-b64rt.sprites.app

![Mum's house](docs/home.webp)
![A lesson](docs/lesson.webp)

## Why

About 3 in 4 Americans over 65 need someone else to set up a new device or show them how to use it ([Pew Research, 2017](https://www.pewresearch.org/internet/2017/05/17/barriers-to-adoption-and-attitudes-towards-technology/)). That someone is usually their child, on the phone, saying "no, the other button".

"If she cannot use a phone, how will she use a website?" She does not have to. You set Nico up once and leave him open on her table. After that she only touches and talks.

## Proof

`node tools/live.mjs` asks the live Nico 32 things a mother might say and writes down exactly what came back. The latest run is in [docs/live.md](docs/live.md), unedited. Of the 32, he gave 25 lessons: 16 he knew and 9 he worked out himself. Four more were not jobs to teach, and he answered them as he should: metal in the microwave, a burning smell, a bank password, a poem. The last three (a darker TV picture, French, a child lock) he could not be sure of, so he said so instead of guessing.

Metal in the microwave, whole eggs, smoke and sparks are answered by plain code, before any model has a say.

## What he does on his own

- **Works out the job.** "Tell me how to call my son" is not on any list. He draws the pages, then presses through them himself on a working copy. If it does not work, he fixes it once, and if it still does not work he says so instead of guessing.
- **Remembers.** "I can't see the letters, they are tiny" is the same trouble as "the writing is too small" last week. He brings that one back, and knows which button was hard.
- **Decides what you hear.** The first time she does something alone, when she is stuck, or when she asks for a call, he emails you at once. The rest waits for one evening note. If nothing happened, he sends nothing.
- **Plans tomorrow.** Every morning he picks the one thing worth going over. Shaky things come back the next day, sure ones after 3, 7 and 21 days.

"Mum did it herself today" is only ever said when there were no hints and no wrong presses.

## How it is built

| Part | What it does |
|---|---|
| Fly Sprite | Nico's home: server, memory files and clock. It sleeps when nobody needs him |
| Sprites connectors | Every outside service below is reached through the gateway. There are no keys in this code or on the Sprite |
| Deepgram | Hears her and gives Nico his voice |
| OpenServ and Groq | His thinking |
| Pinecone | Knows the same trouble in different words |
| Box | Keeps the big-print cards and family notes |
| AgentMail | Nico's own address, hello-nico@agentmail.to |
| WorkOS AuthKit | The family signs in. He only writes to the address that signed in, and only that person can read the notes |
| Blender and three.js | The house, the rooms and every button |

`shared/sim.mjs` is the working copy of each machine. `lib/teacher.mjs` is how he thinks. `lib/news.mjs` decides what the family hears.

## Honest limits

- He knows four things so far: television, phone, microwave and washing machine.
- Hers may look a little different from the one he builds. She can say "mine looks different" and he changes it.
- He does not touch payments or passwords, and a burning smell gets "switch it off", not a lesson.

## Run it

Node 22 or newer. `npm test`, then `npm start`. On a laptop, set `LLM_BASE`, `LLM_KEY` and `LLM_MODEL` for any OpenAI-style service; the voice, memory and email need the Sprite's connectors. `build.sh` packs the pages with esbuild and three. `deploy.sh` puts him on a Sprite.
