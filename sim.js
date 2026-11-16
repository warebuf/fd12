// AI vs AI smoke test.  node sim.js [games] [mode]   (mode: ygo | hearthstone | oneway; default all three)
var d = require('./data.js'); global.CARDS = d.CARDS; global.DECK_LIST = d.DECK_LIST;
var G = require('./game.js');
var n = +process.argv[2] || 200, modes = process.argv[3] ? [process.argv[3]] : Object.keys(G.MODES);
modes.forEach(function(mode){
  var wins = [0, 0], turns = 0;
  for (var i = 0; i < n; i++){
    var g = G.createGame(['A', 'B'], [true, true], mode), steps = 0;
    while (!g.winner && steps++ < 20000) G.aiStep(g);
    if (!g.winner){ console.log(mode, 'stalled', g.log.slice(-10)); process.exit(1); }
    wins[g.winner.idx]++; turns += g.turn;
  }
  console.log(mode + ': ' + n + ' games, wins', wins, 'avg turns', (turns / n).toFixed(1));
});
