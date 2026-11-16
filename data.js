// fd12 card data. All names are originals and all numbers are placeholders.
//
// Monsters: lv (1-4 normal summon, 5-6 one tribute, 7+ two tributes), atk, hp, optional keywords:
//   taunt  — the opponent must attack this monster before anything else (including your LP)
//   charge — can attack the turn it's summoned
// Spells: played from hand in your main phase. target: 'any' | 'enemyMonster' | none.
// Traps: set face-down, then fire on the opponent's turn when one of their monsters attacks.

var CARDS = {
  // ---- monsters ----
  emberPup:       { name: 'Ember Pup',        kind: 'monster', lv: 2, atk: 1000, hp: 600,  text: 'Charge.', charge: true },
  stoneSentry:    { name: 'Stone Sentry',     kind: 'monster', lv: 3, atk: 400,  hp: 1800, text: 'Taunt.', taunt: true },
  tideLancer:     { name: 'Tide Lancer',      kind: 'monster', lv: 4, atk: 1600, hp: 1200 },
  ironWolf:       { name: 'Iron Wolf',        kind: 'monster', lv: 4, atk: 1800, hp: 1000 },
  galeDuelist:    { name: 'Gale Duelist',     kind: 'monster', lv: 4, atk: 1400, hp: 1000, text: 'Charge.', charge: true },
  thornKnight:    { name: 'Thorn Knight',     kind: 'monster', lv: 4, atk: 1200, hp: 1800, text: 'Taunt.', taunt: true },
  ashWyvern:      { name: 'Ash Wyvern',       kind: 'monster', lv: 5, atk: 2200, hp: 1600 },
  graniteColossus:{ name: 'Granite Colossus', kind: 'monster', lv: 6, atk: 1800, hp: 3200, text: 'Taunt.', taunt: true },
  stormDrake:     { name: 'Storm Drake',      kind: 'monster', lv: 6, atk: 2400, hp: 2000, text: 'Charge.', charge: true },
  voidSovereign:  { name: 'Void Sovereign',   kind: 'monster', lv: 7, atk: 2800, hp: 2800 },
  radiantDragon:  { name: 'Radiant Dragon',   kind: 'monster', lv: 8, atk: 3000, hp: 3500 },

  // ---- spells ----
  freshInsight:   { name: 'Fresh Insight',    kind: 'spell', text: 'Draw 2 cards.' },
  fireball:       { name: 'Fireball',         kind: 'spell', target: 'any', text: 'Deal 800 damage to any monster or player.' },
  mendingLight:   { name: 'Mending Light',    kind: 'spell', text: 'Gain 1000 LP and fully heal your monsters.' },
  shatter:        { name: 'Shatter',          kind: 'spell', target: 'enemyMonster', text: 'Destroy 1 monster your opponent controls.' },
  cataclysm:      { name: 'Cataclysm',        kind: 'spell', text: 'Destroy all monsters on the field.' },
  battleCry:      { name: 'Battle Cry',       kind: 'spell', text: 'Your monsters gain 500 ATK until end of turn.' },
  rebirth:        { name: 'Rebirth',          kind: 'spell', text: 'Special Summon the highest-ATK monster from your graveyard.' },

  // ---- traps ----
  wardBarrier:    { name: 'Ward Barrier',     kind: 'trap', text: 'When an opponent\'s monster attacks: negate the attack.' },
  counterSpike:   { name: 'Counter Spike',    kind: 'trap', text: 'When an opponent\'s monster attacks: destroy it.' },
  mirrorWard:     { name: 'Mirror Ward',      kind: 'trap', text: 'When an opponent\'s monster attacks: deal its ATK as damage to every monster your opponent controls.' }
};

// 40 cards
var DECK_LIST = {
  emberPup: 3, stoneSentry: 2, tideLancer: 3, ironWolf: 3, galeDuelist: 2, thornKnight: 3,
  ashWyvern: 2, graniteColossus: 1, stormDrake: 2, voidSovereign: 1, radiantDragon: 1,
  freshInsight: 2, fireball: 3, mendingLight: 1, shatter: 2, cataclysm: 1, battleCry: 2, rebirth: 1,
  wardBarrier: 2, counterSpike: 2, mirrorWard: 1
};

if (typeof module !== "undefined") module.exports = { CARDS: CARDS, DECK_LIST: DECK_LIST };
