# Unsaid

An emotional intelligence test where feelings are drawn as moving air.

**Take it: https://amogh-code.github.io/unsaid/**

Built by Amogh Sai Krishnan. More at [All my cool projects](https://amogh-code.github.io/).

![Unsaid](cover.jpg)

## The idea

IQ began as a division. EQ borrowed the letter and never divided anything. Here it does:

> EQ = what you come to know of someone ÷ what it cost them

You meet someone who has never existed. Everything about them is decided and sealed before you start, so there is a truth to compare you with, and no need for a table of other people's scores.

| Round | What you do | What is measured |
|---|---|---|
| Read | Read five real people from breath, heart, skin and face muscles | How much of the feeling circle you ruled out |
| Approach | Get close enough to touch | Whether you did, and how long they were afraid |
| Imagine | Draw how they feel after twelve strokes of luck | The equation in your head against the published one |
| Ask | Find the story behind "it's fine" | What each question could have taught you, and how it stung |
| Show | Move the way five feelings move | How many of them arrived |
| Calm | Breathe with someone in a panic | Time in step, and how fast you find them again |

The full explanation, sources and limits are on [How it works](https://amogh-code.github.io/unsaid/how.html).

The start page explains emotional intelligence, the idea and how to read the air. Every round opens with a moving demonstration, and "What do I do?" brings it back at any time. On a phone everything works by touch. On a laptop, arrow keys, Enter and Space work too.

## Run it

It's static. Serve the folder with anything, for example `python3 -m http.server`, and open it.

```
npm test                  # engine tests (Node 20 or newer, nothing to install)
node test/bots.js         # simulated visitors and what they score
```

`tools/play.mjs` plays the whole test in a real browser. It needs `playwright-core` and Chrome.

Handy addresses: `?example` shows a finished result made by a simulated visitor, `?seed=5` fixes who you meet, `?go` skips the start page, `?at=hold` starts at one round.

## Where things are

- `src/air.js` the fluid simulation and the schlieren drawing
- `src/someone.js` the person. Knows the truth, never sees a score
- `src/witness.js` watches you. Never knows the truth
- `src/judge.js` opens both at the end and does the arithmetic
- `src/start.js` the start page
- `src/rounds.js` the six rounds in plain words, and the moving demonstration of each
- `src/meet/` the six rounds themselves
- `src/results.js`, `src/share.js` the result page and the link that holds it

## Limits

It's an invention, not a validated or diagnostic test. The invented person's rules come from studies where there were some, and from judgement where there weren't.

## Licences

Code: MIT. `data/people.json` comes from the CASE dataset (Sharma et al. 2019, CC0). `data/brain.*` is derived from Neurosynth 0.7 (Yarkoni et al. 2011) and stays under the Open Database License 1.0. The Ysabeau typeface is under the SIL Open Font License 1.1.
