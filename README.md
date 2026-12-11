# TIDEBOUND — the deck is the tide

A complete roguelike deckbuilder for desktop Chrome. Climb three flooded acts of a drowned city and sink **THE DROWNED GOD**.

## The one governing rule

**Every card you play raises the Flood by 1.** The Flood never falls on its own — only drain cards lower it. Four Flood zones rewrite every fight:

| Zone | Flood | Rule |
|---|---|---|
| Dry | 0–2 | Normal rules |
| Rising | 3–5 | Tide cards cost 1 less |
| Flooded | 6–8 | Enemies gain no Block; drowning creatures take 3 damage per turn |
| Drowned | 9+ | ALL enemies drown for 3 per turn — but your own Block is halved |

And the tide follows you: **half of the Flood you end a fight with is already standing in the next room.** Play fast and you flood your own future; drain too much and your Tide cards lose their power. Every card is a decision about the water.

## Content inventory

- **48 cards** (starter, common, uncommon, rare, powers, and 2 curses) — every card has an upgraded form
- **15 creatures** with distinct intent cycles, including 3 elites and the boss, THE DROWNED GOD; creatures are tagged *drowns* or *flood-born* (the latter feed on your Flood)
- **3 acts** (The Shallows, The Sunken City, The Abyss), each a branching map of 7 rows: fights, elites, rest sites, shops, events, boss — 50+ rooms per run
- **8 relics** (elite and shop rewards)
- Full combat system: Energy, 5-card hands, draw/discard/exhaust piles, Block, Strength, Weak, Vulnerable, Poison, enemy intents, Flood-zone effects
- Card rewards (choose 1 of 3), rest sites (heal or upgrade), a floating shop (buy cards/relics, remove cards, heal), shrine events, win/lose screens with run summary
- Keyboard + mouse (1–9 play cards, E end turn, D view deck), WebAudio bleeps, original code-drawn SVG art, no network requests, no assets

## How to play

Open `game/index.html` in desktop Chrome (or run `node serve.ts` and visit http://localhost:8080). Click a card, then click a target. Watch the Flood gauge: it is your weapon, your clock, and your threat.

## Build / hand-in

- `main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored `vendor/makefun-game.ts`.
- Local check: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`
- Screenshots in `screenshots/` are real renders of the game staged through its own rules (`?shot=combat|map|reward|boss&seed=N`).

MIT licensed. All names, text and art are original.
