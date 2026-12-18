# best-card-game-makefun

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/yutostore-ind/best-card-game-makefun/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/yutostore-ind/best-card-game-makefun/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Emberfall Duels** — an original card duel on the Seer's Table. Your rival's hand is
face-up and its plan is telegraphed every round, so every turn is a counter-pick:
guard the lane it wants, volley its board, heal through its burst, or race it.

- Two heroes at 20 life, three lanes, energy that grows each round.
- Four suits told apart by colour and shape: ▲ Ember attacks, ● Tide guards and
  draws, ◆ Grove heals and grows, ★ Storm surges.
- 16 original cards (creatures with Guard / Pierce / Spark / Bloom, plus spells),
  a legible AI rival that honours its telegraph, synthesized sound, keyboard + mouse.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no dependencies, no network requests: `game/index.html` plus its
ES modules and stylesheet are the whole game. Node 22.18+ runs the entrypoint:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # writes out/dossier.json
```

Controls: click a glowing card, then a lane (spells cast at once). Keys 1–7 select,
Q/W/E choose a lane, Enter ends the turn, M mutes.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
