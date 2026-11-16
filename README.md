# fd12 · Duel

A bare-bones Yu-Gi-Oh style card game with Hearthstone combat. You play against a simple AI.

    node server.js      # then open http://localhost:8000/
    node sim.js 500     # AI vs AI smoke test

- `data.js`: cards and the 40-card deck list. **All names and numbers are placeholders.**
- `game.js`: the duel engine and AI (no DOM). Rules and tuning constants are at the top.
- `index.html`: the board.

## Rules

- 8000 LP, 5-card opening hand, draw 1 per turn (not on the first turn). Hand limit 6.
- Turn: Main 1 → Battle → Main 2 → End. No battle on the first turn of the duel.
- One normal summon per turn. Level 5-6 tributes 1 monster, level 7+ tributes 2. Five monster zones, five spell/trap zones.
- **Combat is Hearthstone-style, minus the hit back**: monsters have ATK and HP. When one attacks another, it deals its
  ATK to the target's HP and takes nothing in return; damage stays until healed and a monster at 0 HP is destroyed. Attacking the player takes the ATK off their LP.
  Each monster attacks once per turn and not on the turn it was summoned.
- **Taunt**: while you control a Taunt monster, the opponent must attack it. **Charge**: can attack the turn it's summoned.
- Spells are played from hand (or set and played later). Traps are set, and from the opponent's next turn on can be
  flipped when one of their monsters attacks.
- Lose at 0 LP, or when you must draw from an empty deck.
