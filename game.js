// fd12 duel engine (no DOM). Yu-Gi-Oh structure with three combat modes (g.mode):
//
//   'ygo'          classic ATK/DEF. Monsters are in Attack or Defense Position, and can be set face-down.
//                  Attack vs Attack: the lower ATK is destroyed and its controller takes the difference (tie: both die).
//                  Attack vs Defense: ATK > DEF destroys it, no damage; ATK < DEF, the attacker's controller takes the
//                  difference. Direct attacks only when the opponent has no monsters. Taunt/Charge don't exist.
//   'hearthstone'  monsters have ATK and HP. Attacking a monster: both deal their ATK to each other's HP.
//                  Damage stays until healed; 0 HP = destroyed. A monster can't attack the turn it's summoned (unless
//                  it has Charge). You can attack the player directly unless they have a Taunt monster.
//   'oneway'       like 'hearthstone', but the attacked monster doesn't hit back.
//
// Turn: draw (the very first turn skips it) → Main 1 → Battle → Main 2 → End. No battle on turn 1.
// Main phase: one normal summon per turn (level 5-6 tributes 1 monster, 7+ tributes 2), play spells, set spells/traps.
// Each monster attacks once per turn.
// Traps: set face-down; from the opponent's next turn on, one can be flipped when an opponent's monster attacks.
// You lose at 0 LP or when you need to draw from an empty deck.

var START_LP = 8000, START_HAND = 5, HAND_LIMIT = 6, ZONES = 5;
var FIREBALL_DMG = 800, MENDING_LP = 1000, BATTLE_CRY_ATK = 500;
var MODES = { ygo: 'ATK/DEF (Yu-Gi-Oh)', hearthstone: 'ATK/HP (Hearthstone)', oneway: 'ATK/HP, no hit back' };

var rng = Math.random;
function shuffle(a){ for (var i = a.length - 1; i > 0; i--){ var j = Math.floor(rng() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

var nextId = 1;
function buildDeck(){
  var deck = [];
  Object.keys(DECK_LIST).forEach(function(key){ for (var i = 0; i < DECK_LIST[key]; i++) deck.push({ id: nextId++, key: key, card: CARDS[key] }); });
  return shuffle(deck);
}

function createGame(names, aiFlags, mode){
  var g = { mode: MODES[mode] ? mode : 'hearthstone', turn: 0, current: rng() < 0.5 ? 0 : 1, phase: 'main1',
            summoned: false, pending: null, winner: null, log: [] };
  g.players = [0, 1].map(function(i){
    return { idx: i, name: names[i], ai: !!aiFlags[i], lp: START_LP, deck: buildDeck(), hand: [], gy: [],
             monsters: new Array(ZONES).fill(null), backrow: new Array(ZONES).fill(null) };
  });
  g.players.forEach(function(p){ for (var i = 0; i < START_HAND; i++) p.hand.push(p.deck.pop()); });
  log(g, 'Combat: ' + MODES[g.mode] + '. ' + g.players[g.current].name + ' goes first.', 'meta');
  startTurn(g);
  return g;
}

function log(g, text, cls){ g.log.push({ text: text, cls: cls || '' }); }
function me(g){ return g.players[g.current]; }
function foe(g){ return g.players[1 - g.current]; }
function ygo(g){ return g.mode === 'ygo'; }
function atkOf(m){ return Math.max(0, m.card.atk + m.boost); }
function freeZone(arr){ return arr.indexOf(null); }

// a card's field for this mode: ATK/DEF mode applies the card's `ygo` overrides and drops the Hearthstone keywords
function rule(g, card, field){
  if (!ygo(g)) return card[field];
  if (card.kind === 'monster' && (field === 'text' || field === 'taunt' || field === 'charge')) return undefined;
  return card.ygo && field in card.ygo ? card.ygo[field] : card[field];
}

function startTurn(g){
  g.turn++;
  g.phase = 'main1'; g.summoned = false; g.aiHeld = {};
  var p = me(g);
  log(g, '— Turn ' + g.turn + ': ' + p.name + ' —', 'turn');
  p.monsters.forEach(function(m){ if (m){ m.attacked = false; m.changed = false; } });
  if (g.turn > 1) draw(g, p, 1);
}

function draw(g, p, n){
  for (var i = 0; i < n && !g.winner; i++){
    if (!p.deck.length){ log(g, p.name + ' cannot draw — deck out!', 'bad'); return win(g, 1 - p.idx); }
    p.hand.push(p.deck.pop());
  }
}

function win(g, idx){ if (!g.winner){ g.winner = g.players[idx]; log(g, g.winner.name + ' wins the duel!', 'meta'); } }

function damagePlayer(g, p, n){
  if (n <= 0) return;
  p.lp = Math.max(0, p.lp - n);
  log(g, p.name + ' takes ' + n + ' damage (' + p.lp + ' LP).', 'bad');
  if (p.lp === 0) win(g, 1 - p.idx);
}

function damageMonster(g, p, slot, n){
  var m = p.monsters[slot];
  if (!m || n <= 0) return;
  m.hp -= n;
  if (m.hp <= 0) destroy(g, p, slot);
}

function destroy(g, p, slot){
  var m = p.monsters[slot];
  if (!m) return;
  p.monsters[slot] = null;
  p.gy.push({ id: m.id, key: m.key, card: m.card });
  log(g, p.name + '\'s ' + (m.faceUp ? m.card.name : 'face-down monster') + ' is destroyed.', 'bad');
}

// pos: 'atk' or 'def'; a face-down monster is always 'def'
function place(g, p, card, verb, faceDown){
  var slot = freeZone(p.monsters), c = card.card;
  p.monsters[slot] = { id: card.id, key: card.key, card: c, hp: c.hp, boost: 0, pos: faceDown ? 'def' : 'atk', faceUp: !faceDown,
                       attacked: false, changed: false, placedTurn: g.turn, sick: !ygo(g) && !c.charge };
  if (faceDown) log(g, p.name + ' sets a monster.', 'act');
  else log(g, p.name + ' ' + verb + ' ' + c.name + ' (' + c.atk + '/' + (ygo(g) ? c.def : c.hp) + ').', 'act');
}

// ---------------------------------------------------------------- main phase

function isMain(g){ return g.phase === 'main1' || g.phase === 'main2'; }
function tributesFor(card){ return card.lv >= 7 ? 2 : card.lv >= 5 ? 1 : 0; }

// null if the card in hand can be normal summoned right now, otherwise the reason it can't
function summonBlock(g, handIdx){
  var p = me(g), c = p.hand[handIdx];
  if (!c || c.card.kind !== 'monster') return 'not a monster';
  if (!isMain(g)) return 'only in a main phase';
  if (g.summoned) return 'already normal summoned this turn';
  var need = tributesFor(c.card), have = p.monsters.filter(Boolean).length;
  if (have < need) return 'needs ' + need + ' tribute' + (need > 1 ? 's' : '');
  if (need === 0 && have >= ZONES) return 'monster zones full';
  return null;
}

// set: summon face-down in Defense Position (ATK/DEF mode only)
function summon(g, handIdx, tributeSlots, set){
  var p = me(g), c = p.hand[handIdx], err = summonBlock(g, handIdx);
  if (err) return err;
  if (set && !ygo(g)) return 'monsters can\'t be set in this mode';
  tributeSlots = tributeSlots || [];
  if (tributeSlots.length !== tributesFor(c.card) || tributeSlots.some(function(s){ return !p.monsters[s]; })) return 'bad tributes';
  tributeSlots.forEach(function(s){ log(g, p.name + ' tributes ' + p.monsters[s].card.name + '.'); destroyQuiet(p, s); });
  p.hand.splice(handIdx, 1);
  place(g, p, c, 'summons', set);
  g.summoned = true;
  return null;
}
function destroyQuiet(p, slot){ var m = p.monsters[slot]; p.monsters[slot] = null; p.gy.push({ id: m.id, key: m.key, card: m.card }); }

// ATK/DEF mode: switch Attack ↔ Defense, or flip summon a face-down monster. Once per turn, not the turn it was placed.
function positionBlock(g, slot){
  var m = me(g).monsters[slot];
  if (!ygo(g)) return 'no positions in this mode';
  if (!m) return 'no monster';
  if (!isMain(g)) return 'only in a main phase';
  if (m.placedTurn === g.turn) return 'it was placed this turn';
  if (m.changed) return 'already changed position this turn';
  if (m.attacked) return 'it attacked this turn';
  return null;
}

function changePosition(g, slot){
  var err = positionBlock(g, slot);
  if (err) return err;
  var p = me(g), m = p.monsters[slot];
  m.changed = true;
  if (!m.faceUp){ m.faceUp = true; m.pos = 'atk'; log(g, p.name + ' flip summons ' + m.card.name + '.', 'act'); }
  else { m.pos = m.pos === 'atk' ? 'def' : 'atk'; log(g, p.name + ' switches ' + m.card.name + ' to ' + (m.pos === 'atk' ? 'Attack' : 'Defense') + ' Position.', 'act'); }
  return null;
}

function setBlock(g, handIdx){
  var p = me(g), c = p.hand[handIdx];
  if (!c || c.card.kind === 'monster') return 'only spells and traps can be set';
  if (!isMain(g)) return 'only in a main phase';
  if (freeZone(p.backrow) < 0) return 'spell & trap zones full';
  return null;
}

function setCard(g, handIdx){
  var p = me(g), err = setBlock(g, handIdx);
  if (err) return err;
  var c = p.hand.splice(handIdx, 1)[0];
  p.backrow[freeZone(p.backrow)] = { id: c.id, key: c.key, card: c.card, setTurn: g.turn };
  log(g, p.name + ' sets a card.', 'act');
  return null;
}

// target: { player: idx, slot: n } — slot -1 means the player themself
function spellBlock(g, card, target){
  var p = me(g), o = foe(g), tg = rule(g, card, 'target');
  if (card.kind !== 'spell') return 'not a spell';
  if (!isMain(g)) return 'only in a main phase';
  if (tg === 'enemyMonster' && !o.monsters.some(Boolean)) return 'no target';
  if (card === CARDS.rebirth){
    if (!p.gy.some(function(c){ return c.card.kind === 'monster'; })) return 'no monster in your graveyard';
    if (freeZone(p.monsters) < 0) return 'monster zones full';
  }
  if (target){
    if (tg === 'enemyMonster' && (target.player !== o.idx || !o.monsters[target.slot])) return 'bad target';
    if (tg === 'any' && target.slot >= 0 && !g.players[target.player].monsters[target.slot]) return 'bad target';
  } else if (tg) return 'needs a target';
  return null;
}

// from: 'hand' or 'backrow'
function activateSpell(g, from, idx, target){
  var p = me(g), list = from === 'hand' ? p.hand : p.backrow, c = list[idx];
  if (!c) return 'no card';
  var err = spellBlock(g, c.card, target);
  if (err) return err;
  if (from === 'hand') p.hand.splice(idx, 1); else p.backrow[idx] = null;
  log(g, p.name + ' activates ' + c.card.name + '.', 'act');
  resolveSpell(g, c.key, target);
  p.gy.push({ id: c.id, key: c.key, card: c.card });
  return null;
}

function resolveSpell(g, key, target){
  var p = me(g), o = foe(g);
  if (key === 'freshInsight') draw(g, p, 2);
  else if (key === 'fireball'){
    var tp = target ? g.players[target.player] : o;
    if (!target || target.slot < 0) damagePlayer(g, tp, FIREBALL_DMG);
    else { log(g, tp.monsters[target.slot].card.name + ' takes ' + FIREBALL_DMG + ' damage.'); damageMonster(g, tp, target.slot, FIREBALL_DMG); }
  }
  else if (key === 'mendingLight'){
    p.lp += MENDING_LP;
    p.monsters.forEach(function(m){ if (m) m.hp = m.card.hp; });
    log(g, p.name + ' gains ' + MENDING_LP + ' LP (' + p.lp + ' LP).', 'good');
  }
  else if (key === 'shatter') destroy(g, o, target.slot);
  else if (key === 'cataclysm') g.players.forEach(function(pl){ pl.monsters.forEach(function(m, s){ if (m) destroy(g, pl, s); }); });
  else if (key === 'battleCry') p.monsters.forEach(function(m){ if (m) m.boost += BATTLE_CRY_ATK; });
  else if (key === 'rebirth'){
    var best = -1;
    p.gy.forEach(function(c, i){ if (c.card.kind === 'monster' && (best < 0 || c.card.atk > p.gy[best].card.atk)) best = i; });
    place(g, p, p.gy.splice(best, 1)[0], 'revives');
  }
}

// ---------------------------------------------------------------- battle phase

function toBattle(g){
  if (g.phase !== 'main1') return 'not in main phase 1';
  if (g.turn === 1) return 'no battle on the first turn';
  g.phase = 'battle'; log(g, me(g).name + ' enters the battle phase.', 'meta');
  return null;
}
function toMain2(g){
  if (g.phase !== 'battle' || g.pending) return 'not now';
  g.phase = 'main2';
  return null;
}

function canAttack(g, slot){
  var m = me(g).monsters[slot];
  if (g.phase !== 'battle' || g.pending || g.winner || !m || m.attacked) return false;
  if (ygo(g)) return m.pos === 'atk';
  return !m.sick && atkOf(m) > 0;
}

// legal targets for an attack: monster slots of the opponent, and -1 for their LP
function attackTargets(g){
  var o = foe(g), taunts = [], all = [];
  o.monsters.forEach(function(m, s){ if (m){ all.push(s); if (rule(g, m.card, 'taunt')) taunts.push(s); } });
  if (ygo(g)) return all.length ? all : [-1];
  return taunts.length ? taunts : all.concat([-1]);
}

function attack(g, slot, target){
  if (!canAttack(g, slot)) return 'that monster can\'t attack';
  if (attackTargets(g).indexOf(target) < 0) return 'illegal target';
  var p = me(g), o = foe(g), m = p.monsters[slot], d = o.monsters[target];
  m.attacked = true;
  log(g, m.card.name + ' attacks ' + (target < 0 ? o.name : d.faceUp ? d.card.name : 'a face-down monster') + '.', 'act');
  var traps = readyTraps(g, o);
  if (!traps.length) return resolveAttack(g, slot, target);
  g.pending = { slot: slot, target: target, traps: traps };
  if (o.ai) respondTrap(g, aiPickTrap(g));
  return null;
}

function readyTraps(g, p){
  var out = [];
  p.backrow.forEach(function(c, s){ if (c && c.card.kind === 'trap' && c.setTurn < g.turn) out.push(s); });
  return out;
}

// the defender answers a pending attack with a trap slot, or -1 to let it through
function respondTrap(g, trapSlot){
  var pa = g.pending;
  if (!pa) return 'nothing pending';
  if (trapSlot >= 0 && pa.traps.indexOf(trapSlot) < 0) return 'that trap can\'t be activated';
  g.pending = null;
  if (trapSlot < 0) return resolveAttack(g, pa.slot, pa.target);
  var p = me(g), o = foe(g), t = o.backrow[trapSlot], m = p.monsters[pa.slot];
  o.backrow[trapSlot] = null;
  o.gy.push({ id: t.id, key: t.key, card: t.card });
  log(g, o.name + ' activates ' + t.card.name + '!', 'act');
  if (t.key === 'wardBarrier') log(g, 'The attack is negated.');
  else if (t.key === 'counterSpike') destroy(g, p, pa.slot);
  else if (t.key === 'mirrorWard'){
    if (ygo(g)) p.monsters.forEach(function(x, s){ if (x && x.pos === 'atk') destroy(g, p, s); });
    else { var n = atkOf(m); p.monsters.forEach(function(x, s){ if (x) damageMonster(g, p, s, n); }); }
  }
  return null;
}

function resolveAttack(g, slot, target){
  var p = me(g), o = foe(g), m = p.monsters[slot];
  if (!m) return null;
  if (target < 0){ damagePlayer(g, o, atkOf(m)); return null; }
  var d = o.monsters[target];
  if (!d) return null;
  if (ygo(g)) return resolveYgo(g, slot, target);
  var toD = atkOf(m), toM = g.mode === 'oneway' ? 0 : atkOf(d);
  log(g, m.card.name + ' deals ' + toD + (toM ? ', takes ' + toM : '') + '.');
  damageMonster(g, o, target, toD);
  damageMonster(g, p, slot, toM);
  return null;
}

function resolveYgo(g, slot, target){
  var p = me(g), o = foe(g), m = p.monsters[slot], d = o.monsters[target], a = atkOf(m);
  if (!d.faceUp){ d.faceUp = true; log(g, 'It\'s ' + d.card.name + ' (' + d.card.atk + '/' + d.card.def + ').'); }
  if (d.pos === 'atk'){
    var b = atkOf(d);
    if (a > b){ destroy(g, o, target); damagePlayer(g, o, a - b); }
    else if (a < b){ destroy(g, p, slot); damagePlayer(g, p, b - a); }
    else { log(g, 'Equal ATK.'); destroy(g, o, target); destroy(g, p, slot); }
  } else {
    var def = d.card.def;
    if (a > def) destroy(g, o, target);
    else if (a < def) damagePlayer(g, p, def - a);
    else log(g, 'Equal to its DEF: nothing happens.');
  }
  return null;
}

// ---------------------------------------------------------------- end of turn

function endTurn(g){
  if (g.pending || g.winner) return 'not now';
  var p = me(g);
  p.monsters.forEach(function(m){ if (m){ m.boost = 0; m.sick = false; } });
  while (p.hand.length > HAND_LIMIT){ var c = p.hand.shift(); p.gy.push(c); log(g, p.name + ' discards ' + c.card.name + ' (hand limit).'); }
  g.current = 1 - g.current;
  startTurn(g);
  return null;
}

// ---------------------------------------------------------------- AI

function aiPickTrap(g){
  var o = foe(g), pa = g.pending, m = me(g).monsters[pa.slot];
  if (atkOf(m) < 1000) return -1;
  var pref = ['counterSpike', 'mirrorWard', 'wardBarrier'];
  for (var i = 0; i < pref.length; i++)
    for (var j = 0; j < pa.traps.length; j++) if (o.backrow[pa.traps[j]].key === pref[i]) return pa.traps[j];
  return -1;
}

function sumAtk(p){ return p.monsters.reduce(function(s, m){ return s + (m ? atkOf(m) : 0); }, 0); }
// the strongest face-up Attack Position ATK a player has (ATK/DEF mode threat check)
function maxAtk(p){ return p.monsters.reduce(function(s, m){ return m && m.faceUp && m.pos === 'atk' ? Math.max(s, atkOf(m)) : s; }, 0); }

// performs one AI action for the current player; returns false when the turn is over (or it's waiting on the human)
function aiStep(g){
  var p = me(g), o = foe(g);
  if (g.winner || g.pending) return false;
  if (isMain(g)){
    // spells worth playing right now
    for (var i = 0; i < p.hand.length; i++){
      var c = p.hand[i], k = c.key, target = null;
      if (c.card.kind !== 'spell') continue;
      if (k === 'fireball' && rule(g, c.card, 'target')){
        var kill = -1;
        o.monsters.forEach(function(m, s){ if (m && m.hp <= FIREBALL_DMG && (kill < 0 || atkOf(m) > atkOf(o.monsters[kill]))) kill = s; });
        target = { player: o.idx, slot: kill };
      } else if (k === 'shatter'){
        var best = -1;
        o.monsters.forEach(function(m, s){ if (m && (best < 0 || atkOf(m) > atkOf(o.monsters[best]))) best = s; });
        if (best < 0 || atkOf(o.monsters[best]) < 1500) continue;
        target = { player: o.idx, slot: best };
      } else if (k === 'cataclysm'){ if (sumAtk(o) < sumAtk(p) + 2000) continue; }
      else if (k === 'battleCry'){ if (g.phase !== 'main1' || g.turn === 1 || p.monsters.filter(function(m){ return m && !m.sick && m.pos === 'atk'; }).length < 2) continue; }
      else if (k === 'mendingLight'){ if (p.lp > 5000) continue; }
      if (!spellBlock(g, c.card, target)){ activateSpell(g, 'hand', i, target); return true; }
    }
    // summon the strongest monster it can
    if (!g.summoned){
      var pick = -1;
      p.hand.forEach(function(c, i){ if (!summonBlock(g, i) && (pick < 0 || c.card.atk > p.hand[pick].card.atk)) pick = i; });
      if (pick >= 0){
        var need = tributesFor(p.hand[pick].card);
        var weakest = p.monsters.map(function(m, s){ return m ? s : -1; }).filter(function(s){ return s >= 0; })
                       .sort(function(a, b){ return atkOf(p.monsters[a]) - atkOf(p.monsters[b]); }).slice(0, need);
        var lost = weakest.reduce(function(s, x){ return s + atkOf(p.monsters[x]); }, 0);
        // ATK/DEF mode: set it face-down if it would lose to what the opponent has out
        var set = ygo(g) && p.hand[pick].card.atk < maxAtk(o);
        if (need === 0 || lost < p.hand[pick].card.atk){ summon(g, pick, weakest, set); return true; }
      }
    }
    // ATK/DEF mode: go to Attack Position when nothing out-guns it, Defense when something does
    if (ygo(g)){
      var threat = maxAtk(o);
      for (var s = 0; s < ZONES; s++){
        var m = p.monsters[s];
        if (!m || positionBlock(g, s)) continue;
        var wantAtk = m.card.atk > threat;
        if ((m.pos === 'atk') !== wantAtk && (wantAtk ? g.phase === 'main1' : g.phase === 'main2')){ changePosition(g, s); return true; }
      }
    }
    // set traps
    for (var t = 0; t < p.hand.length; t++) if (p.hand[t].card.kind === 'trap' && !setBlock(g, t)){ setCard(g, t); return true; }
    if (g.phase === 'main1' && g.turn > 1){ toBattle(g); return true; }
    endTurn(g); return false;
  }
  if (g.phase === 'battle'){
    for (var a = 0; a < ZONES; a++){
      if (!canAttack(g, a) || g.aiHeld[p.monsters[a].id]) continue;
      var tgt = ygo(g) ? aiYgoTarget(g, a) : aiTarget(g, a);
      if (tgt === null){ g.aiHeld[p.monsters[a].id] = true; continue; }  // holds back
      attack(g, a, tgt);
      return true;
    }
    toMain2(g); return true;
  }
  return false;
}

function aiTarget(g, slot){
  var a = me(g).monsters[slot], o = foe(g), targets = attackTargets(g), choice = null;
  // a trade where we kill and survive, then a trade where we kill something bigger, else face
  targets.forEach(function(tg){
    if (tg < 0) return;
    var d = o.monsters[tg], kills = atkOf(a) >= d.hp, lives = g.mode === 'oneway' || atkOf(d) < a.hp;
    var score = kills && lives ? 2 + atkOf(d) / 10000 : kills && atkOf(d) > atkOf(a) ? 1 : 0;
    if (score && (!choice || score > choice.score)) choice = { tg: tg, score: score };
  });
  return choice ? choice.tg : targets.indexOf(-1) >= 0 ? -1 : targets[0];
}

// ATK/DEF mode: go direct if possible, else the best monster it can destroy without losing anything; else hold back
function aiYgoTarget(g, slot){
  var a = atkOf(me(g).monsters[slot]), o = foe(g), targets = attackTargets(g), choice = null;
  if (targets[0] === -1) return -1;
  targets.forEach(function(tg){
    var d = o.monsters[tg], score;
    if (!d.faceUp) score = a >= 1500 ? 1 : 0;   // a guess
    else if (d.pos === 'atk') score = a > atkOf(d) ? 2 + atkOf(d) / 10000 : 0;
    else score = a > d.card.def ? 1.5 : 0;
    if (score && (!choice || score > choice.score)) choice = { tg: tg, score: score };
  });
  return choice ? choice.tg : null;
}

if (typeof module !== 'undefined') module.exports = { MODES: MODES, createGame: createGame, summon: summon, setCard: setCard,
  changePosition: changePosition, activateSpell: activateSpell, toBattle: toBattle, toMain2: toMain2, attack: attack,
  respondTrap: respondTrap, endTurn: endTurn, aiStep: aiStep };
