# Nico

Every office has one person stuck doing the Christmas gifts. This year, it's Nico.

**Try him: https://nico-b64rt.sprites.app** (press "Try him in a pretend office", no sign-in)

Nico is a personal agent for that one person. He gossips with the team in terrible disguises ("I am a filing cabinet"), works out what each colleague is really like, builds every person a silly 3D present from what their friends said, and asks for a yes before anything goes out. Partners get a golden hamper instead.

## What he does by himself

1. Each colleague gets a private door. Nico turns up in costume and asks about somebody else.
2. He keeps only clues the person really typed, and only the kind ones. The quote has to be in their message, word for word, or the code throws it away.
3. When enough people have talked, he makes the present: an idea, a fact check by a different model, then a 3D model of every piece.
4. He shows it to the person in charge with the reasons, and never with who said them. They say "Yes, deliver it" or "Try again".
5. The present arrives as a link, wrapped in newspaper and far too much tape.
6. Every morning he wakes up, sees who has gone quiet, makes what is ready, leaves a letter and goes back to sleep.

If somebody tries to bribe him, he says no and tells the boss. Not who. Just that he was very brave.

## How it uses Fly

- **One Sprite is the whole agent.** Web pages, memory, workshop and voice run on it. It sleeps when nobody is there and wakes on a knock.
- **No API keys in the code or on the Sprite.** Every outside service goes through the Sprites connector gateway.

| Connector | What Nico does with it |
| --- | --- |
| OpenServ | Thinks up the gossip and the gifts, and sculpts the 3D pieces |
| Groq | Checks the facts on every gift, and takes over if the first brain is down |
| Deepgram | His voice |
| Pinecone | Notices when two people said the same thing in different words |
| Box | Files a copy of every approved gift on "Nico's gift shelf" |

The Sprite is on the first version of Sprites, which has no built-in schedule, so a small GitHub Action rings his morning bell (`.github/workflows/morning.yml`).

## Rules the code keeps, whatever the model says

- A clue needs a real quote. A gift needs real clues, from at least two people.
- No gift link exists until the person in charge says yes.
- The person in charge never sees who said what.
- Every link is a long random key. There are limits per visitor and per day.

## Run it

Node 24, no packages to install.

```bash
LLM_BASE=https://your-provider/v1 LLM_KEY=... LLM_MODEL=... node server.mjs
```

```bash
node --test
```

Three.js is included in `web/vendor` under its MIT licence. Nico's picture and clips were made with OpenArt.
