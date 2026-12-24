// THE ROOMS as plans, one letter for each tile.
// W wall, . floor, = counter, S shelf, M maps, Q practice, K your skills,
// Y the tree of life, D sequencer, H hearth, C armchair, B bed, N basket,
// O workshop, E an exhibit, P plant, T table, G goods, L bench, @ staff, r a visitor, ^ the way out
export const PLANS = {
  station: ['WWWWWWWWWWWWWW', 'DDLL.YY..OO.SS', '......@.......', '====.====.====', '..............', '.TT..r...TT...', '..............', 'P............P', '......^.......'],
  library: ['WWWWWWWWWWWWWWWWWW', 'SSSSSP.HH.P.MMQKYY', '..................', 'SSSSS..C.C...TT.TT', '.......TT.........', 'SSSSS......r.SSSSS', '........@.........', 'SSSSS..====..SSSSS', '..................', 'SSSSS........SSSSS', '..................', 'P.......^........P'],
  market: ['WWWWWWWWWWW', 'GGGG.@.GGGG', '===.===.===', '...........', 'GG..GGG..GG', '...........', 'P....^....P'],
  hotel: ['WWWWWWWWWWW', 'B.B..@..B.B', '....===....', 'P.........P', '...TT......', '.....^.....'],
  clinic: ['WWWWWWWWWWWWWW', 'GGSS.......LLL', '.......@......', 'N.N..====..N.N', '..............', 'N.N.....r..N.N', '..............', 'P..TT.....LL.P', '..............', 'P......^.....P'],
  guild: ['WWWWWWWWWWWWWW', 'SSS.LL..LL.SSS', '......@.......', '....TTTTT.....', '..............', 'GG..........GG', 'P....r.......P', '......^.......'],
  museum: ['WWWWWWWWWWW', 'E.E.E.E.E.E', '...........', 'P..E.@.E..P', '...........', 'E..E.r.E..E', '...........', 'P....^....P'],
  house: ['WWWWWWWWW', 'B..TT...S', '.....@...', 'P.......P', '.........', '....^....'],
};
export const KIND = { W: 'wall', '=': 'counter', S: 'shelf', M: 'mapComputer', Q: 'testComputer', K: 'skillComputer', Y: 'treeWall', D: 'sequencer', H: 'hearth', C: 'chair', B: 'bed', N: 'basket', P: 'plant', T: 'table', G: 'goods', L: 'bench', O: 'workshop', E: 'exhibit', '^': 'mat' };
