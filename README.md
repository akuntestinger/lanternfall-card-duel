# Lanternfall — Duel of Three Currents

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/akuntestinger/lanternfall-card-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/akuntestinger/lanternfall-card-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

An original card duel on a lantern-lit river. You and the masked Keeper each
guard a Gate with 12 life. Every round you spend mana to play river spirits
into three currents — Ember, Tide and Verdant — the Keeper answers with an
AI that weighs lane flips, lethal blocks, keyword value and its own Kindle,
and then each current crashes: the losing Gate takes the power difference,
at most 4. First Gate to fall loses.

## Rules in one breath

- **Hand and mana:** 5 cards, mana grows 3 → 6 across rounds, costs 1–4.
- **Strong current:** rotates Ember → Tide → Verdant each round; matching
  spirits get +1 power while their element runs strong.
- **Shield** blocks 2 Gate damage from its current. **Surge** gains +2 power
  when played into a current the foe already leads. **Anchor** gives +1 power
  to each lane-mate.
- **Kindle:** burn a hand card for +1 mana, once per round — the tempo play
  that turns a dead draw into a winning current. The Keeper kindles too.
- 18 original spirits, two copies each per deck, discard shuffles back in.

## Play it

Static files, no network, no build step, all art and sound drawn and
synthesised in code (Canvas 2D + WebAudio):

```sh
node serve.ts        # then open http://localhost:8080
```

Mouse: click a card, then a current. Keyboard: `1`–`5` select, `Q`/`W`/`E`
play into a current, `K` kindle, `Enter` end turn, `H` help, `M` sound.

## Layout

- `game/` — the playable game (`index.html` + ES modules in `game/src/`:
  card pool, rules engine and Keeper AI, procedural art, renderer, audio)
- `main.ts` — hands `game/` and `screenshots/` to `/output` with a dossier
- `screenshots/` — title, mid-duel table, victory and defeat, real renders
  of three different duel moments (`?shot=title|play|win|loss&seed=7`)

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
