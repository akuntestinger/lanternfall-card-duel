# Lanternfall — Duel of Three Currents

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/akuntestinger/lanternfall-card-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/akuntestinger/lanternfall-card-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

An original card duel on a lantern-lit river. You and the masked Keeper each
guard a Gate. Every round you spend mana to play river spirits into three
currents — Ember, Tide and Verdant — the Keeper answers with an AI that weighs
lane flips, lethal blocks, Lantern Pairs, keyword value and its own Kindle,
and then each current crashes: the losing Gate takes the power margin, at
most 3. First Gate to fall loses.

## Rules in one breath

- **Hand and mana:** 5 cards, mana grows 3 → 6 across rounds, costs 1–4.
  Round 1 offers a free mulligan.
- **Strong current:** rotates Ember → Tide → Verdant each round, with the next
  element forecast on the table; matching spirits get +1 power.
- **Shield** blocks 2 Gate damage from its current. **Surge** gains +2 power
  when played into a current the foe already leads. **Anchor** gives +1 power
  to each lane-mate.
- **Lantern Pair:** two spirits of one element in a current light +2 for that
  side — build pairs, or break the Keeper's.
- **Kindle:** burn a hand card for +1 mana, once per round — the tempo play
  that turns a dead draw into a winning current. The Keeper kindles too.
- **Gate Power:** Lantern Nova (+2 to every current you hold) once per duel;
  the Keeper's Mask of the Deep answers in kind.
- **Keeper ladder:** Apprentice Wren (12 life), The Keeper (14) and the Grand
  Keeper (16, counts lethal). The lead alternates each round. 18 original spirits with rarities, two copies
  each per 36-card deck, discard shuffles back in.

## Play it

Static files, no network, no build step, all art and sound drawn and
synthesised in code (inline SVG + WebAudio):

```sh
node serve.ts        # then open http://localhost:8080
```

Mouse: click a card, then a current. Keyboard: `1`–`5` select, `Q`/`W`/`E`
play into a current, `K` kindle, `G` Gate Power, `Enter` end turn, `H` help,
`M` sound.

## Layout

- `game/` — the playable game (`index.html`, `style.css`, ES modules in
  `game/src/`: card pool, rules engine, Keeper AI, procedural art, renderer,
  audio, input and turn flow)
- `main.ts` — hands `game/` and `screenshots/` to `/output` with a dossier
- `screenshots/` — the duel table (cover), title, victory and defeat, real
  renders of the game (`?shot=duel|title|win|loss&seed=7`)

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
