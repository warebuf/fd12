# fd12 · Duel

A bare-bones Yu-Gi-Oh style card game with three combat modes. You play against a simple AI.

    node server.js              # then open http://localhost:8000/
    node sim.js 500 [mode]      # AI vs AI smoke test (all modes if none given)

- `data.js`: cards and the 40-card deck list. **All names and numbers are placeholders.**
- `game.js`: the duel engine and AI (no DOM). Rules and tuning constants are at the top.
- `index.html`: the board. Pick the combat mode next to **New duel**.

## Rules (all modes)

- 8000 LP, 5-card opening hand, draw 1 per turn (not on the first turn). Hand limit 6.
- Turn: Main 1 → Battle → Main 2 → End. No battle on the first turn of the duel.
- One normal summon per turn. Level 5-6 tributes 1 monster, level 7+ tributes 2. Five monster zones, five spell/trap zones.
- Each monster attacks once per turn.
- Spells are played from hand (or set and played later). Traps are set, and from the opponent's next turn on can be
  flipped when one of their monsters attacks.
- Lose at 0 LP, or when you must draw from an empty deck.

## Combat modes

**ATK/DEF (`ygo`)** — classic Yu-Gi-Oh.
- Summon in Attack Position, or Set face-down in Defense Position. Change position (or flip summon) once per turn,
  not on the turn the monster was placed.
- Attack vs Attack: the lower ATK is destroyed and its controller takes the difference (tie: both destroyed).
- Attack vs Defense: ATK > DEF destroys it with no damage; ATK < DEF, the attacker's controller takes the difference.
- Direct attacks only when the opponent has no monsters. Monsters can attack the turn they're summoned.
- Taunt and Charge don't exist. Fireball only hits the opponent, Mirror Ward destroys all their Attack Position monsters.

**ATK/HP (`hearthstone`)** — Hearthstone combat.
- Monsters have ATK and HP. When one attacks another, both deal their ATK to each other; damage stays until healed
  and a monster at 0 HP is destroyed. Attacking the player takes the ATK off their LP.
- A monster can't attack the turn it's summoned, unless it has **Charge**.
- While you control a **Taunt** monster, the opponent must attack it.

**ATK/HP, no hit back (`oneway`)** — like `hearthstone`, but the attacked monster doesn't deal damage back.
