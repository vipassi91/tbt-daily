/* Tiles by Tiles scoreboard: the tile engine (Pick Tiles: from the tiles of a hand to its patterns and points) and the pattern windows of HK Classic, MCR and Poin 108. */
(function(){
var E=(function(){
// Tiles by Tiles: tile engine, phase 1 = is this a valid winning hand shape?
// Tile numbers (same as the scoreboard's tile pictures):
//   0-8 Dots 1-9 | 9-17 Bamboo 1-9 | 18-26 Characters 1-9 | 27-30 winds E S W N | 31-33 dragons Red Green White
// Flowers and seasons are bonuses, they are never part of the hand.
const isHonor = i => i >= 27;
const suitOf = i => (i < 27 ? Math.floor(i / 9) : 3);       // 0 dots, 1 bamboo, 2 characters, 3 honors
const rankOf = i => (i < 27 ? (i % 9) + 1 : 0);
const isTerminal = i => i < 27 && (i % 9 === 0 || i % 9 === 8);
const ORPHANS = [0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33];
const SUIT_NAME = ['dots', 'bamboo', 'characters'];
const HONOR_NAME = ['East', 'South', 'West', 'North', 'Red dragon', 'Green dragon', 'White dragon'];
const tileName = i => (i < 27 ? rankOf(i) + ' ' + SUIT_NAME[suitOf(i)] : HONOR_NAME[i - 27]);

// ---- notation for tests and typing: "123c 456d 789b EEE RR" -------------------------------------------------------
// digits then a suit letter: c characters, d dots, b bamboo. Honors are letters: E S W N winds, R G P dragons (P = white).
const SUIT_LETTER = { d: 0, b: 1, c: 2 }, HONOR_LETTER = { E: 27, S: 28, W: 29, N: 30, R: 31, G: 32, P: 33 };
function parse(str) {
  const out = []; let digits = '';
  for (const ch of String(str)) {
    if (/\s/.test(ch)) continue;
    const lo = ch.toLowerCase(), up = ch.toUpperCase();   // upper or lower case both work: b c d are suits, e s w n r g p are honors
    if (/[1-9]/.test(ch)) digits += ch;
    else if (lo in SUIT_LETTER) { if (!digits) throw new Error('no digits before ' + ch); for (const d of digits) out.push(SUIT_LETTER[lo] * 9 + (+d - 1)); digits = ''; }
    else if (up in HONOR_LETTER) { if (digits) throw new Error('digits without a suit before ' + ch); out.push(HONOR_LETTER[up]); }
    else throw new Error('unknown character ' + ch);
  }
  if (digits) throw new Error('digits without a suit at the end');
  return out;
}
function show(tiles) {   // compact notation, sorted
  const t = tiles.slice().sort((a, b) => a - b); let out = '';
  for (let s = 0; s < 3; s++) { const d = t.filter(i => i < 27 && suitOf(i) === s).map(i => rankOf(i)).join(''); if (d) out += d + 'dbc'[s]; }
  return out + t.filter(i => i >= 27).map(i => 'ESWNRGP'[i - 27]).join('');
}
const countsOf = tiles => { const c = new Array(34).fill(0); tiles.forEach(t => c[t]++); return c; };

// ---- the nine shapes ---------------------------------------------------------------------------------------------
const SHAPES = {
  standard:        { name: 'Four sets and a pair', note: '' },
  sevenPairs:      { name: 'Seven Pairs', note: 'Seven different pairs.' },
  sevenSteps:      { name: 'Seven Steps', note: 'Seven pairs in a row, in one suit.' },
  sevenWonders:    { name: 'Seven Wonders', note: 'A pair of each of the seven honors.' },
  thirteenOrphans: { name: 'Thirteen Orphans', note: 'Self drawn or won off a discard.' },
  nineGates:       { name: 'Nine Gates', note: 'Self drawn or won off a discard.' },
  splitStraight:   { name: 'Split Straight', note: 'A discard can only complete the grey set, not the split straight.' },
  scatteredStars:  { name: 'Scattered Stars', note: 'Six or five different honors with eight or nine split straight tiles.' },
  sevenStars:      { name: 'Seven Stars', note: 'Self drawn or won off a discard.' },
};
const PERMS = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];   // which suit takes which of 1-4-7, 2-5-8, 3-6-9
const knittedOf = perm => { const t = []; for (let s = 0; s < 3; s++) for (let k = 0; k < 3; k++) t.push(s * 9 + perm[s] + 3 * k); return t; };

// ---- four sets and a pair: every distinct way to split the tiles (lowest tile first, so no way is found twice) -----
function decompose(counts, setsNeeded) {
  const out = [], c = counts.slice();
  for (let p = 0; p < 34; p++) {
    if (c[p] < 2) continue;
    c[p] -= 2; walk(c, 0, setsNeeded, [], p, out, -1); c[p] += 2;
  }
  return out;
}
// the lowest tile is always in the next set. When it is used for both a pong and a chow (1112 3...), the pong is chosen first,
// so the same split is never found in two orders (chowAt = the tile where a chow was already taken)
function walk(c, from, left, groups, pair, out, chowAt) {
  let i = from; while (i < 34 && c[i] === 0) i++;
  if (i === 34) { if (left === 0) out.push({ groups: groups.slice(), pair }); return; }
  if (left === 0) return;
  if (c[i] >= 3 && chowAt !== i) { c[i] -= 3; groups.push({ kind: 'pong', tiles: [i, i, i], exposed: false }); walk(c, i, left - 1, groups, pair, out, chowAt); groups.pop(); c[i] += 3; }
  if (i < 27 && i % 9 <= 6 && c[i + 1] > 0 && c[i + 2] > 0) { c[i]--; c[i + 1]--; c[i + 2]--; groups.push({ kind: 'chow', tiles: [i, i + 1, i + 2], exposed: false }); walk(c, i, left - 1, groups, pair, out, i); groups.pop(); c[i]++; c[i + 1]++; c[i + 2]++; }
}
// when it does not fit: the split that leaves the fewest tiles over (a hint, not a verdict)
function closest(counts, setsNeeded) {
  let best = null; const c = counts.slice();
  (function go(from, left, pairDone, groups, pair, over) {
    if (best && over.length > best.over.length) return;
    let i = from; while (i < 34 && c[i] === 0) i++;
    if (i === 34) { if (!best || over.length < best.over.length || (over.length === best.over.length && groups.length > best.groups.length)) best = { groups: groups.slice(), pair, over: over.slice() }; return; }
    if (left > 0 && c[i] >= 3) { c[i] -= 3; groups.push({ kind: 'pong', tiles: [i, i, i] }); go(i, left - 1, pairDone, groups, pair, over); groups.pop(); c[i] += 3; }
    if (left > 0 && i < 27 && i % 9 <= 6 && c[i + 1] > 0 && c[i + 2] > 0) { c[i]--; c[i + 1]--; c[i + 2]--; groups.push({ kind: 'chow', tiles: [i, i + 1, i + 2] }); go(i, left - 1, pairDone, groups, pair, over); groups.pop(); c[i]++; c[i + 1]++; c[i + 2]++; }
    if (!pairDone && c[i] >= 2) { c[i] -= 2; go(i, left, true, groups, i, over); c[i] += 2; }
    c[i]--; over.push(i); go(i, left, pairDone, groups, pair, over); over.pop(); c[i]++;
  })(0, setsNeeded, false, [], null, []);
  return best;
}

// ---- melds the player has declared -------------------------------------------------------------------------------
// { type: 'chi' | 'pong' | 'kong', tile: n, concealed?: true }   chi: tile is the lowest of the three
function meldGroup(m) {
  if (!m || !(m.tile >= 0 && m.tile <= 33)) return { err: 'A meld needs a tile.' };
  if (m.type === 'pong') return { g: { kind: 'pong', tiles: [m.tile, m.tile, m.tile], exposed: !m.concealed } };
  if (m.type === 'kong') return { g: { kind: 'kong', tiles: [m.tile, m.tile, m.tile, m.tile], exposed: !m.concealed } };
  if (m.type === 'chi') { if (m.tile >= 27 || m.tile % 9 > 6) return { err: 'A chi starts at 1 to 7 of a suit.' }; return { g: { kind: 'chow', tiles: [m.tile, m.tile + 1, m.tile + 2], exposed: true } }; }
  return { err: 'Unknown meld.' };
}

// ---- analyze: the whole hand ------------------------------------------------------------------------------------
// input: { hand: [tile numbers, concealed, the winning tile included], melds: [...] }
// status: 'valid' | 'invalid' | 'short' | 'long' | 'error'
function analyze({ hand = [], melds = [] }) {
  const problems = [], mg = [];
  melds.forEach(m => { const r = meldGroup(m); if (r.err) problems.push({ code: 'meld', msg: r.err }); else mg.push(r.g); });
  if (melds.length > 4) problems.push({ code: 'meld', msg: 'A hand has at most 4 melds.' });
  hand.forEach(t => { if (!(t >= 0 && t <= 33)) problems.push({ code: 'tile', msg: 'Not a playing tile.' }); });
  const all = countsOf(hand.filter(t => t >= 0 && t <= 33)); mg.forEach(g => g.tiles.forEach(t => all[t]++));
  all.forEach((n, i) => { if (n > 4) problems.push({ code: 'tooMany', tile: i, msg: 'There are only 4 of each tile: ' + tileName(i) + '.' }); });
  const need = 14 - 3 * melds.length, have = hand.length;
  const base = { need, have, melds: mg, kongs: mg.filter(g => g.kind === 'kong').length };
  if (problems.length) return { ...base, status: 'error', problems, readings: [] };
  if (have < need) return { ...base, status: 'short', missing: need - have, problems, readings: [] };
  if (have > need) return { ...base, status: 'long', extra: have - need, problems, readings: [] };
  const c = countsOf(hand), readings = [], free = melds.length === 0;
  // 1 four sets and a pair (declared melds are fixed sets)
  decompose(c, 4 - melds.length).forEach(d => readings.push({ shape: 'standard', groups: [...mg, ...d.groups], pair: [d.pair, d.pair], kongs: base.kongs }));
  if (free) {
    const kinds = []; for (let i = 0; i < 34; i++) if (c[i]) kinds.push(i);
    // 2 seven pairs (and its two special cases)
    if (kinds.length === 7 && kinds.every(i => c[i] === 2)) {
      readings.push({ shape: 'sevenPairs', pairs: kinds.slice() });
      if (kinds.every(i => i < 27) && kinds.every(i => suitOf(i) === suitOf(kinds[0])) && kinds[6] - kinds[0] === 6) readings.push({ shape: 'sevenSteps', suit: suitOf(kinds[0]), from: rankOf(kinds[0]) });
      if (kinds.every(i => i >= 27)) readings.push({ shape: 'sevenWonders' });
    }
    // 3 thirteen orphans
    if (ORPHANS.every(i => c[i] >= 1) && kinds.every(i => ORPHANS.includes(i)) && ORPHANS.filter(i => c[i] === 2).length === 1) readings.push({ shape: 'thirteenOrphans', pair: ORPHANS.find(i => c[i] === 2) });
    // 4 nine gates
    if (kinds.every(i => i < 27 && suitOf(i) === suitOf(kinds[0]))) {
      const s = suitOf(kinds[0]), r = k => c[s * 9 + k - 1];
      if (r(1) >= 3 && r(9) >= 3 && [2, 3, 4, 5, 6, 7, 8].every(k => r(k) >= 1)) { const want = [3, 1, 1, 1, 1, 1, 1, 1, 3]; const extra = want.findIndex((w, k) => r(k + 1) === w + 1); if (extra >= 0) readings.push({ shape: 'nineGates', suit: s, extra: s * 9 + extra }); }
    }
    // 5 scattered stars / seven stars: different honors and tiles of one split straight, nothing twice
    if (kinds.every(i => c[i] === 1)) {
      const hon = kinds.filter(i => i >= 27), num = kinds.filter(i => i < 27);
      const fits = PERMS.filter(p => num.every(i => (rankOf(i) - 1) % 3 === p[suitOf(i)]));
      if (fits.length && ((hon.length === 6 && num.length === 8) || (hon.length === 5 && num.length === 9))) readings.push({ shape: 'scatteredStars', honors: hon, knitted: num });
      if (fits.length && hon.length === 7 && num.length === 7) readings.push({ shape: 'sevenStars', honors: hon, knitted: num });
    }
  }
  // 6 split straight: 1-4-7, 2-5-8, 3-6-9 in the three suits, one more set (may be the one declared meld) and a pair
  if (melds.length <= 1) {
    PERMS.forEach(p => {
      const k = knittedOf(p), cc = c.slice(); if (!k.every(i => cc[i] >= 1)) return; k.forEach(i => cc[i]--);
      decompose(cc, 1 - melds.length).forEach(d => readings.push({ shape: 'splitStraight', perm: p, knitted: k, groups: [...mg, ...d.groups], pair: [d.pair, d.pair] }));
    });
  }
  const out = { ...base, status: readings.length ? 'valid' : 'invalid', problems, readings };
  if (!readings.length) {
    out.hint = { closest: closest(c, 4 - melds.length) };
    if (free) out.hint.pairs = c.filter(n => n >= 2).length;
  }
  return out;
}
const shapesOf = res => [...new Set(res.readings.map(r => r.shape))];

// ---- the tiles that would finish a hand one tile short (tenpai) ------------------------------------------------
function waits({ hand = [], melds = [] }) {
  const out = [], total = countsOf(hand);
  melds.forEach(m => { const r = meldGroup(m); if (r.g) r.g.tiles.forEach(t => total[t]++); });
  for (let t = 0; t < 34; t++) {
    if (total[t] >= 4) continue;
    const res = analyze({ hand: [...hand, t], melds });
    if (res.status === 'valid') out.push({ tile: t, shapes: shapesOf(res) });
  }
  return out;
}

return {analyze, waits, parse, show, countsOf, tileName, SHAPES, ORPHANS, suitOf, rankOf, isTerminal, shapesOf};
})();
// GENERATED from scoreboard.html by build_rules.py. Do not edit by hand.
// The scoring rules of the pattern picker, word for word. Only the way in and out is added at the bottom.
var R = (function () {
var PATTERNS=[
    {t:'b',n:'Kong',p:1},{t:'b',n:'Pong Of Dragon',p:1},{t:'b',n:'Pong Of Seat Wind',p:1},{t:'b',n:'Pong Of Prevailing Wind',p:1},
    {t:'b',n:'All Simples',p:1},{t:'b',n:'All Sequences / Chi',p:1},{t:'b',n:'Concealed Hand',p:1},
    {t:'a',n:'Half Outside',p:2},{t:'a',n:'All Types',p:2},
    {t:'a',n:'Full Outside',p:3},{t:'a',n:'Mixed Straight',p:3},{t:'a',n:'Mixed Sequences / Chi',p:3},{t:'a',n:'All Triplets / Pong',p:3},
    {t:'a',n:'Pure Straight',p:4},{t:'a',n:'Mixed Triplets / Pong',p:4},{t:'a',n:'Three Concealed Triplets / Pong',p:4},{t:'a',n:'Half Flush',p:4},
    {t:'e',n:'Split Straight',p:4},
    {t:'e',n:'Pure Triple Sequences / Chi',p:5},{t:'e',n:'Pure Sequential Triplets / Pong',p:5},{t:'e',n:'Seven Pairs',p:5},
    {t:'e',n:'Full Flush',p:6},
    {t:'e',n:'Half Terminals',p:7},{t:'e',n:'Three Quadruplets / Kongs',p:7},
    {t:'e',n:'Scattered Stars',p:8},
    {t:'m',n:'All Terminals',p:10},{t:'m',n:'All Honors',p:10},
    {t:'m',n:'Four Concealed Pong',p:11},{t:'m',n:'Ruby Dragon',p:11},{t:'m',n:'Jade Dragon',p:11},{t:'m',n:'Pearl Dragon',p:11},{t:'m',n:'Seven Stars',p:11},
    {t:'m',n:'Little Three Dragons',p:12},{t:'m',n:'Little Four Winds',p:12},
    {t:'l',n:'Big Three Dragons',p:13},{t:'l',n:'Big Four Winds',p:13},{t:'l',n:'Thirteen Orphans',p:13},{t:'l',n:'Nine Gates',p:13},{t:'l',n:'Eighteen Arhats',p:13},
    {t:'l',n:'Seven Steps',p:13},{t:'l',n:'Seven Wonders',p:13}
  ];
  var TIER_LABEL={b:'Beginner',a:'Apprentice',e:'Expert',m:'Master',l:'Legendary (limit)'};
  var FLOWERS_B=[{n:'No Flower / Season',p:1},{n:'Flower In Season',p:1},{n:'Set Of Flowers / Seasons',p:2},{n:'Royal Garden',p:2},{n:'Imperial Garden',p:2},{n:'Win By Royal Garden',p:3},{n:'Win By Imperial Garden',p:4}];
  var WINB=[{n:'Last Tile',p:1},{n:'Replacement Tile',p:1},{n:'Double Replacement Tile',p:2},{n:'Robbing A Kong',p:1}];
  var WIN_REPL=1,WIN_DOUBLE=2;   // a double replacement is also a replacement: only one of the two can apply

  var pat={sel:{},flo:{},win:{}};
  // Ruleset (patterns): points, how often, switched off, and custom patterns of this sub-mode. Reset to the built-in list each time.
  var PAT_OFF={},FLO_OFF={},WIN_OFF={},PAT_BASE=null,STACK=10,LIMIT=13,ML_FREE={};   // STACK: patterns stop adding up at this running total (Infinity: no cutoff)
  function clearObj(o){Object.keys(o).forEach(function(k){delete o[k];});}
  function applyPatterns(P,stack,limit){
    STACK=stack===0?Infinity:(stack>0?stack:10);LIMIT=limit===0?Infinity:(limit>0?limit:13);
    if(!PAT_BASE)PAT_BASE={n:PATTERNS.length,p:PATTERNS.map(function(x){return x.p;}),fp:FLOWERS_B.map(function(x){return x.p;}),wp:WINB.map(function(x){return x.p;}),sm:JSON.stringify(SEL_MAX),im:JSON.stringify(IMPLIES_MAP),ex:JSON.stringify(EXCLUDE_MAP),wl:JSON.stringify(WHITELIST_LOCKS)};
    PATTERNS.length=PAT_BASE.n;PATTERNS.forEach(function(x,i){x.p=PAT_BASE.p[i];});FLOWERS_B.forEach(function(x,i){x.p=PAT_BASE.fp[i];});WINB.forEach(function(x,i){x.p=PAT_BASE.wp[i];});
    clearObj(SEL_MAX);Object.assign(SEL_MAX,JSON.parse(PAT_BASE.sm));clearObj(IMPLIES_MAP);Object.assign(IMPLIES_MAP,JSON.parse(PAT_BASE.im));clearObj(EXCLUDE_MAP);Object.assign(EXCLUDE_MAP,JSON.parse(PAT_BASE.ex));clearObj(WHITELIST_LOCKS);Object.assign(WHITELIST_LOCKS,JSON.parse(PAT_BASE.wl));
    clearObj(PAT_OFF);clearObj(FLO_OFF);clearObj(WIN_OFF);clearObj(ML_FREE);
    if(!P)return;
    var set=P.set||{};
    Object.keys(set).forEach(function(id){
      var o=set[id],k=id.slice(0,2),n=id.slice(2),i;
      if(k==='p:'){i=patIdxByName(n);if(i<0)return;if(o.pts!=null)PATTERNS[i].p=+o.pts;if(o.max!=null)SEL_MAX[i]=+o.max;if(o.off)PAT_OFF[i]=1;if(o.alone===false)ML_FREE[i]=1;}
      else if(k==='f:'){i=floIdxByName(n);if(i<0)return;if(o.pts!=null)FLOWERS_B[i].p=+o.pts;if(o.off)FLO_OFF[i]=1;}
      else if(k==='w:'){for(i=0;i<WINB.length;i++)if(WINB[i].n===n)break;if(i>=WINB.length)return;if(o.pts!=null)WINB[i].p=+o.pts;if(o.off)WIN_OFF[i]=1;}
    });
    (P.custom||[]).forEach(function(c){var i=PATTERNS.length;PATTERNS.push({t:c.grp||'b',n:c.name,p:+c.pts||0,custom:1});if(+c.max>1)SEL_MAX[i]=+c.max;if(c.alone===false)ML_FREE[i]=1;});
    function idx(x){x=String(x);if(/^c:/.test(x)){var cc=(P.custom||[]).filter(function(c){return c.id===x;})[0];return cc?patIdxByName(cc.name):-1;}return patIdxByName(x.replace(/^p:/,''));}
    (P.custom||[]).forEach(function(c){
      var i=patIdxByName(c.name);if(i<0)return;
      (c.repl||[]).forEach(function(r){var j=idx(r);if(j>=0&&j!==i)(IMPLIES_MAP[i]=IMPLIES_MAP[i]||[]).push(j);});
      (c.excl||[]).forEach(function(r){var j=idx(r);if(j<0||j===i)return;(EXCLUDE_MAP[i]=EXCLUDE_MAP[i]||[]).push(j);(EXCLUDE_MAP[j]=EXCLUDE_MAP[j]||[]).push(i);});
    });
    // the rules between patterns as the Ruleset page changed them: what a pattern replaces, the pairs that do not go together, and the short lists some patterns only go with
    var REL=P.rel||{};
    Object.keys(REL.repl||{}).forEach(function(id){var i=idx(id);if(i<0)return;var l=(REL.repl[id]||[]).map(idx).filter(function(j){return j>=0&&j!==i;});if(l.length)IMPLIES_MAP[i]=l;else delete IMPLIES_MAP[i];});
    Object.keys(REL.only||{}).forEach(function(id){var i=idx(id),l=REL.only[id];if(i<0)return;if(!l)delete WHITELIST_LOCKS[i];else WHITELIST_LOCKS[i]=l.map(idx).filter(function(j){return j>=0&&j!==i;});});
    function unex(a,b){if(EXCLUDE_MAP[a]){EXCLUDE_MAP[a]=EXCLUDE_MAP[a].filter(function(x){return x!==b;});if(!EXCLUDE_MAP[a].length)delete EXCLUDE_MAP[a];}}
    (REL.exDel||[]).forEach(function(pr){var a=idx(pr[0]),b=idx(pr[1]);if(a<0||b<0)return;unex(a,b);unex(b,a);});
    (REL.exAdd||[]).forEach(function(pr){var a=idx(pr[0]),b=idx(pr[1]);if(a<0||b<0||a===b)return;[[a,b],[b,a]].forEach(function(q){var l=EXCLUDE_MAP[q[0]]=EXCLUDE_MAP[q[0]]||[];if(l.indexOf(q[1])<0)l.push(q[1]);});});
  }

  function isML(i){return (PATTERNS[i].t==='m'||PATTERNS[i].t==='l')&&!ML_FREE[i];}   // a Master or Legendary hand stands alone, unless the ruleset lets it stack
  function countSel(map,n){var c=0;for(var i=0;i<n;i++)if(map[i])c++;return c;}
  function patIdxByName(name){for(var i=0;i<PATTERNS.length;i++)if(PATTERNS[i].n===name)return i;return -1;}
  function floIdxByName(name){for(var i=0;i<FLOWERS_B.length;i++)if(FLOWERS_B[i].n===name)return i;return -1;}
  var FLOWER_IN_SEASON_IDX=floIdxByName('Flower In Season');
  // Winning by a garden stands alone: no other pattern, flower or win-condition pick can go with it.
  var GARDEN_WIN_IDX=[floIdxByName('Win By Royal Garden'),floIdxByName('Win By Imperial Garden')];
  var IDX={
    KONG:patIdxByName('Kong'),
    KONG3:patIdxByName('Three Quadruplets / Kongs'),
    TCP:patIdxByName('Three Concealed Triplets / Pong'),
    HALFTERM:patIdxByName('Half Terminals'),
    MIXEDPONG:patIdxByName('Mixed Triplets / Pong'),
    PURESEQPONG:patIdxByName('Pure Sequential Triplets / Pong'),
    ALLPONG:patIdxByName('All Triplets / Pong'),
    ALLSEQ:patIdxByName('All Sequences / Chi'),
    MIXEDSTRAIGHT:patIdxByName('Mixed Straight'),
    MIXEDSEQ:patIdxByName('Mixed Sequences / Chi'),
    PURETRIPLESEQ:patIdxByName('Pure Triple Sequences / Chi'),
    PURESTRAIGHT:patIdxByName('Pure Straight'),
    HALFOUTSIDE:patIdxByName('Half Outside'),
    FULLOUTSIDE:patIdxByName('Full Outside'),
    ALLTERM:patIdxByName('All Terminals'),
    SEVENPAIRS:patIdxByName('Seven Pairs'),
    ALLSIMPLES:patIdxByName('All Simples'),
    HALFFLUSH:patIdxByName('Half Flush'),
    FULLFLUSH:patIdxByName('Full Flush'),
    ALLTYPES:patIdxByName('All Types'),
    CONCEALEDHAND:patIdxByName('Concealed Hand'),
    SPLITSTRAIGHT:patIdxByName('Split Straight'),
    SCATTEREDSTARS:patIdxByName('Scattered Stars'),
    PONGDRAGON:patIdxByName('Pong Of Dragon'),
    PONGSEATWIND:patIdxByName('Pong Of Seat Wind'),
    PONGPREVAILWIND:patIdxByName('Pong Of Prevailing Wind')
  };

  // One-directional implications: selecting the more specific pattern automatically subsumes the
  // general one, so the general one locks (but not the reverse -- picking the general one first
  // doesn't block the specific one, it only becomes locked once the specific one is also ticked).
  var IMPLIES_MAP={};
  IMPLIES_MAP[IDX.HALFTERM]=[IDX.ALLPONG,IDX.HALFOUTSIDE,IDX.FULLOUTSIDE];
  IMPLIES_MAP[IDX.ALLTERM]=[IDX.ALLPONG,IDX.FULLOUTSIDE]; // already covered by the Master/Legendary lock below, kept for clarity
  IMPLIES_MAP[IDX.KONG3]=[IDX.KONG]; // already claiming all three melds as kongs, so the basic Kong bonus is redundant

  // Seven Pairs has its own closed whitelist of patterns it can stack with; everything else locks
  // once it's selected.
  // Closed whitelists: some patterns can only stack with a short, named list of others (or, for
  // Scattered Stars, nothing at all besides the flower/win bonuses) -- everything not on the list
  // locks once the anchor pattern is selected.
  var WHITELIST_LOCKS={};
  WHITELIST_LOCKS[IDX.SEVENPAIRS]=[IDX.ALLSIMPLES,IDX.HALFFLUSH,IDX.FULLFLUSH,IDX.HALFTERM];
  WHITELIST_LOCKS[IDX.SPLITSTRAIGHT]=[IDX.ALLTYPES,IDX.CONCEALEDHAND,IDX.ALLSEQ,IDX.KONG,IDX.PONGDRAGON,IDX.PONGSEATWIND,IDX.PONGPREVAILWIND];
  WHITELIST_LOCKS[IDX.SCATTEREDSTARS]=[];

  // True mutual exclusions: different hand structure entirely, so picking one disables the other
  // outright rather than just reducing a value.
  var EXCLUDE_PAIRS=[
    [IDX.ALLPONG,IDX.MIXEDSTRAIGHT],[IDX.ALLPONG,IDX.MIXEDSEQ],[IDX.ALLPONG,IDX.PURETRIPLESEQ],[IDX.ALLPONG,IDX.PURESTRAIGHT],
    [IDX.ALLSEQ,IDX.MIXEDPONG],[IDX.ALLSEQ,IDX.TCP],[IDX.ALLSEQ,IDX.PURESEQPONG],
    [IDX.PURESTRAIGHT,IDX.HALFOUTSIDE],[IDX.PURESTRAIGHT,IDX.ALLTYPES],[IDX.PURESTRAIGHT,IDX.FULLOUTSIDE],
    [IDX.PURESTRAIGHT,IDX.MIXEDSTRAIGHT],[IDX.PURESTRAIGHT,IDX.MIXEDSEQ],[IDX.PURESTRAIGHT,IDX.MIXEDPONG],[IDX.PURESTRAIGHT,IDX.TCP],
    [IDX.MIXEDSTRAIGHT,IDX.HALFOUTSIDE],[IDX.MIXEDSTRAIGHT,IDX.FULLOUTSIDE],[IDX.MIXEDSTRAIGHT,IDX.MIXEDSEQ],
    [IDX.MIXEDSTRAIGHT,IDX.MIXEDPONG],[IDX.MIXEDSTRAIGHT,IDX.TCP],[IDX.MIXEDSTRAIGHT,IDX.HALFFLUSH],
    [IDX.HALFOUTSIDE,IDX.FULLOUTSIDE],[IDX.HALFOUTSIDE,IDX.ALLPONG],[IDX.HALFOUTSIDE,IDX.MIXEDPONG],[IDX.HALFOUTSIDE,IDX.TCP],
    [IDX.FULLOUTSIDE,IDX.ALLPONG],[IDX.FULLOUTSIDE,IDX.MIXEDPONG],[IDX.FULLOUTSIDE,IDX.TCP],[IDX.FULLOUTSIDE,IDX.HALFFLUSH],
    [IDX.MIXEDPONG,IDX.MIXEDSEQ],[IDX.MIXEDSEQ,IDX.TCP],[IDX.HALFFLUSH,IDX.MIXEDSEQ],[IDX.HALFFLUSH,IDX.MIXEDPONG],
    [IDX.HALFFLUSH,IDX.ALLTYPES],
    [IDX.FULLFLUSH,IDX.ALLTYPES],[IDX.FULLFLUSH,IDX.HALFFLUSH],[IDX.FULLFLUSH,IDX.HALFOUTSIDE],
    [IDX.FULLFLUSH,IDX.MIXEDSEQ],[IDX.FULLFLUSH,IDX.MIXEDPONG],[IDX.FULLFLUSH,IDX.MIXEDSTRAIGHT],
    [IDX.FULLFLUSH,IDX.HALFTERM],[IDX.FULLFLUSH,IDX.SPLITSTRAIGHT],[IDX.FULLFLUSH,IDX.PONGDRAGON],
    [IDX.FULLFLUSH,IDX.PONGSEATWIND],[IDX.FULLFLUSH,IDX.PONGPREVAILWIND],[IDX.FULLFLUSH,IDX.SCATTEREDSTARS],
    [IDX.ALLSIMPLES,IDX.PONGDRAGON],[IDX.ALLSIMPLES,IDX.PONGSEATWIND],[IDX.ALLSIMPLES,IDX.PONGPREVAILWIND],
    [IDX.ALLSIMPLES,IDX.HALFOUTSIDE],[IDX.ALLSIMPLES,IDX.FULLOUTSIDE],[IDX.ALLSIMPLES,IDX.ALLTYPES],
    [IDX.ALLSIMPLES,IDX.PURESTRAIGHT],[IDX.ALLSIMPLES,IDX.MIXEDSTRAIGHT],[IDX.ALLSIMPLES,IDX.HALFFLUSH],
    [IDX.ALLSIMPLES,IDX.SPLITSTRAIGHT],[IDX.ALLSIMPLES,IDX.HALFTERM],[IDX.ALLSIMPLES,IDX.SCATTEREDSTARS],
    [IDX.ALLSEQ,IDX.KONG],[IDX.ALLSEQ,IDX.PONGDRAGON],[IDX.ALLSEQ,IDX.PONGSEATWIND],[IDX.ALLSEQ,IDX.PONGPREVAILWIND],
    [IDX.ALLSEQ,IDX.HALFOUTSIDE],[IDX.ALLSEQ,IDX.ALLTYPES],[IDX.ALLSEQ,IDX.ALLPONG],[IDX.ALLSEQ,IDX.HALFFLUSH],
    [IDX.ALLSEQ,IDX.SEVENPAIRS],[IDX.ALLSEQ,IDX.KONG3],[IDX.ALLSEQ,IDX.HALFTERM],[IDX.ALLSEQ,IDX.SCATTEREDSTARS],
    [IDX.PONGDRAGON,IDX.FULLOUTSIDE],[IDX.PONGDRAGON,IDX.SCATTEREDSTARS],[IDX.PONGDRAGON,IDX.SEVENPAIRS],
    [IDX.PONGSEATWIND,IDX.FULLOUTSIDE],[IDX.PONGSEATWIND,IDX.SCATTEREDSTARS],[IDX.PONGSEATWIND,IDX.SEVENPAIRS],
    [IDX.PONGPREVAILWIND,IDX.FULLOUTSIDE],[IDX.PONGPREVAILWIND,IDX.SCATTEREDSTARS],[IDX.PONGPREVAILWIND,IDX.SEVENPAIRS],
    [IDX.KONG,IDX.SEVENPAIRS],[IDX.KONG,IDX.SCATTEREDSTARS],
    [IDX.CONCEALEDHAND,IDX.SEVENPAIRS],[IDX.CONCEALEDHAND,IDX.SCATTEREDSTARS],
    [IDX.PURETRIPLESEQ,IDX.ALLTYPES],[IDX.PURESEQPONG,IDX.ALLTYPES],
    [IDX.PURETRIPLESEQ,IDX.PURESTRAIGHT],[IDX.PURETRIPLESEQ,IDX.MIXEDSTRAIGHT],[IDX.PURETRIPLESEQ,IDX.MIXEDSEQ],
    [IDX.PURETRIPLESEQ,IDX.MIXEDPONG],[IDX.PURETRIPLESEQ,IDX.TCP],[IDX.PURETRIPLESEQ,IDX.SPLITSTRAIGHT],
    [IDX.PURETRIPLESEQ,IDX.PURESEQPONG],[IDX.PURETRIPLESEQ,IDX.SEVENPAIRS],[IDX.PURETRIPLESEQ,IDX.HALFTERM],
    [IDX.PURETRIPLESEQ,IDX.SCATTEREDSTARS],
    [IDX.PURESEQPONG,IDX.HALFOUTSIDE],[IDX.PURESEQPONG,IDX.FULLOUTSIDE],[IDX.PURESEQPONG,IDX.MIXEDSTRAIGHT],
    [IDX.PURESEQPONG,IDX.MIXEDSEQ],[IDX.PURESEQPONG,IDX.PURESTRAIGHT],[IDX.PURESEQPONG,IDX.MIXEDPONG],
    [IDX.PURESEQPONG,IDX.SEVENPAIRS],[IDX.PURESEQPONG,IDX.SPLITSTRAIGHT],[IDX.PURESEQPONG,IDX.HALFTERM],
    [IDX.PURESEQPONG,IDX.SCATTEREDSTARS],
    [IDX.HALFOUTSIDE,IDX.SPLITSTRAIGHT],[IDX.HALFOUTSIDE,IDX.SEVENPAIRS],[IDX.HALFOUTSIDE,IDX.SCATTEREDSTARS],[IDX.HALFOUTSIDE,IDX.HALFTERM],
    [IDX.ALLTYPES,IDX.FULLOUTSIDE],[IDX.ALLTYPES,IDX.SCATTEREDSTARS],[IDX.ALLTYPES,IDX.SEVENPAIRS],
    [IDX.FULLOUTSIDE,IDX.SPLITSTRAIGHT],[IDX.FULLOUTSIDE,IDX.SEVENPAIRS],[IDX.FULLOUTSIDE,IDX.HALFTERM],[IDX.FULLOUTSIDE,IDX.SCATTEREDSTARS],
    [IDX.MIXEDSTRAIGHT,IDX.SPLITSTRAIGHT],[IDX.MIXEDSTRAIGHT,IDX.SEVENPAIRS],[IDX.MIXEDSTRAIGHT,IDX.HALFTERM],
    [IDX.MIXEDSTRAIGHT,IDX.KONG3],[IDX.MIXEDSTRAIGHT,IDX.SCATTEREDSTARS],
    [IDX.MIXEDSEQ,IDX.SPLITSTRAIGHT],[IDX.MIXEDSEQ,IDX.SEVENPAIRS],[IDX.MIXEDSEQ,IDX.HALFTERM],
    [IDX.MIXEDSEQ,IDX.KONG3],[IDX.MIXEDSEQ,IDX.SCATTEREDSTARS],
    [IDX.ALLPONG,IDX.SPLITSTRAIGHT],[IDX.ALLPONG,IDX.SEVENPAIRS],[IDX.ALLPONG,IDX.HALFTERM],[IDX.ALLPONG,IDX.SCATTEREDSTARS],
    [IDX.PURESTRAIGHT,IDX.SPLITSTRAIGHT],[IDX.PURESTRAIGHT,IDX.SEVENPAIRS],[IDX.PURESTRAIGHT,IDX.HALFTERM],
    [IDX.PURESTRAIGHT,IDX.KONG3],[IDX.PURESTRAIGHT,IDX.SCATTEREDSTARS],
    [IDX.MIXEDPONG,IDX.SPLITSTRAIGHT],[IDX.MIXEDPONG,IDX.SEVENPAIRS],[IDX.MIXEDPONG,IDX.SCATTEREDSTARS],
    [IDX.TCP,IDX.SPLITSTRAIGHT],[IDX.TCP,IDX.SEVENPAIRS],[IDX.TCP,IDX.SCATTEREDSTARS],
    [IDX.HALFFLUSH,IDX.SPLITSTRAIGHT],[IDX.HALFFLUSH,IDX.HALFTERM],[IDX.HALFFLUSH,IDX.SCATTEREDSTARS],
    [IDX.HALFTERM,IDX.SPLITSTRAIGHT],[IDX.HALFTERM,IDX.SCATTEREDSTARS],
    [IDX.KONG3,IDX.SPLITSTRAIGHT],[IDX.KONG3,IDX.SCATTEREDSTARS],[IDX.KONG3,IDX.PURETRIPLESEQ],[IDX.KONG3,IDX.SEVENPAIRS],
    [IDX.KONG3,IDX.KONG]
  ];
  var EXCLUDE_MAP={};
  EXCLUDE_PAIRS.forEach(function(pr){
    (EXCLUDE_MAP[pr[0]]=EXCLUDE_MAP[pr[0]]||[]).push(pr[1]);
    (EXCLUDE_MAP[pr[1]]=EXCLUDE_MAP[pr[1]]||[]).push(pr[0]);
  });
  function excludedBySelection(i,selSet){
    var ex=EXCLUDE_MAP[i];if(!ex)return false;
    return ex.some(function(j){return selSet[j];});
  }
  function lockedOutBySelection(i,selSet){
    if(PAT_OFF[i])return true;
    if(excludedBySelection(i,selSet))return true;
    for(var k in IMPLIES_MAP){if(selSet[k]&&IMPLIES_MAP[k].indexOf(i)>=0)return true;}
    for(var w in WHITELIST_LOCKS){
      var wi=+w;
      if(selSet[wi]&&i!==wi&&WHITELIST_LOCKS[w].indexOf(i)<0)return true;
    }
    return false;
  }

  // Three Quadruplets/Kongs and Three Concealed Triplets/Pong describe overlapping structure (the
  // same three melds, differing only on whether the fourth tile was ever drawn), so claiming either
  // one alongside Half Terminals / Mixed Pong / Pure Sequential Pong over-counts that structure and
  // caps its value. Three Kong outranks Three Concealed Pong, so pairing the two alone never caps
  // Three Kong; only Three Concealed Pong gives way there.
  function effectivePoints(selIdx){
    var selSet={};selIdx.forEach(function(i){selSet[i]=true;});
    var hasKong3=!!selSet[IDX.KONG3],hasTCP=!!selSet[IDX.TCP];
    var hasHT=!!selSet[IDX.HALFTERM],hasMP=!!selSet[IDX.MIXEDPONG],hasPSP=!!selSet[IDX.PURESEQPONG];
    // Kong3 is only capped by Half Terminals/Mixed Pong/Pure Sequential Pong; pairing with Three
    // Concealed Pong alone never caps it, since Three Kong outranks Three Concealed Pong.
    var kongCapped=hasKong3&&(hasHT||hasMP||hasPSP);
    // Three Concealed Pong is never fully accurate when the melds are actually kongs, so pairing it
    // with Three Kong always caps it.
    var tcpCapped=hasTCP&&(hasHT||hasMP||hasPSP||hasKong3);
    return selIdx.map(function(i){
      var p=PATTERNS[i].p,capped=false;
      if(i===IDX.KONG3&&kongCapped){p=3;capped=true;}
      if(i===IDX.TCP&&tcpCapped){p=2;capped=true;}
      var count=pat.sel[i]||1;
      if(i===IDX.PONGDRAGON&&selSet[IDX.ALLTYPES])count=Math.min(count,1);   // see selMaxFor
      return {i:i,label:PATTERNS[i].n,p:p*count,capped:capped,count:count};
    });
  }

  // Mirrors the scoring form's exact exclusion rules, so this tab is a faithful place to poke at them:
  // (1) any Master/Legendary pick makes the hand ONLY those picks, summed and capped at 13; nothing
  //     else contributes, not even another M/L pick beyond their own sum.
  // (2) otherwise, non-M/L patterns are sorted highest-first and added until the running total
  //     reaches 10; whichever pattern crosses that line still counts in full, anything after it doesn't.
  // (3) flower and win-condition bonuses stack on top the same way patterns do: highest first, added
  //     while the running total is still below 10. The bonus that crosses 10 still counts in full and
  //     nothing after it does. Each Flower In Season is its own +1. They stay selectable; the surplus
  //     just isn't counted. If the pattern points alone are already above 10, no bonus is added at
  //     all. The grand total is capped at 13.
  // Pattern-only stacking: sort selected non-M/L patterns highest-first and add until the running
  // total reaches 10 (whichever pattern crosses that line still counts in full, anything after it
  // doesn't). Returns this before any flower/win bonus is considered, since whether those bonuses
  // are even allowed depends on where this number lands.
  function patternOnlyTotal(selIdx){
    var pts=effectivePoints(selIdx).sort(function(a,b){return b.p-a.p;});
    var total=0,counted=[],excluded=[],stopped=false;
    pts.forEach(function(it){
      if(stopped){excluded.push(it);return;}
      total+=it.p;counted.push(it);
      if(total>=STACK)stopped=true;
    });
    var capNotes=pts.filter(function(it){return it.capped;}).map(function(it){return it.i;});
    return {total:total,counted:counted,excluded:excluded,stackCutoff:excluded.length>0,capNotes:capNotes};
  }
  // Once the pattern-only total above is already above 10, flower and win-condition bonuses can no
  // longer be added on top of it.
  function bonusLocked(selIdx){return patternOnlyTotal(selIdx).total>STACK;}

  function computeTotal(){
    var selIdx=[];Object.keys(pat.sel).forEach(function(k){if(pat.sel[k])selIdx.push(+k);});
    var gardenIdx=GARDEN_WIN_IDX.filter(function(i){return pat.flo[i];})[0];
    if(gardenIdx!==undefined){
      var gp=FLOWERS_B[gardenIdx].p;
      var others=selIdx.map(function(i){return PATTERNS[i].n;});
      Object.keys(pat.flo).forEach(function(k){if(pat.flo[k]&&+k!==gardenIdx)others.push(FLOWERS_B[k].n);});
      Object.keys(pat.win).forEach(function(k){if(pat.win[k])others.push(WINB[k].n);});
      return {mode:'garden',total:Math.min(LIMIT,gp),counted:[{label:FLOWERS_B[gardenIdx].n,p:gp}],excluded:[],lockedOut:others,bonusLockedOut:[],capNotes:[],capped:false};
    }
    var mlIdx=selIdx.filter(isML);
    if(mlIdx.length){
      var sum=mlIdx.reduce(function(a,i){return a+PATTERNS[i].p;},0);
      return {
        mode:'ml',
        total:Math.min(LIMIT,sum),
        counted:mlIdx.map(function(i){return {label:PATTERNS[i].n,p:PATTERNS[i].p};}),
        excluded:[],
        lockedOut:selIdx.filter(function(i){return !isML(i);}).map(function(i){return PATTERNS[i].n;}),
        bonusLockedOut:[],
        capNotes:[],
        capped:sum>LIMIT
      };
    }
    var pres=patternOnlyTotal(selIdx);
    var floItems=[];Object.keys(pat.flo).forEach(function(k){if(pat.flo[k]){var c=pat.flo[k];floItems.push({label:FLOWERS_B[k].n,p:FLOWERS_B[k].p*c,count:c});}});
    var winItems=[];Object.keys(pat.win).forEach(function(k){if(pat.win[k])winItems.push({label:WINB[k].n,p:WINB[k].p});});
    var locked=pres.total>STACK;
    // Bonuses stack the way patterns do: highest first (flowers before wins on a tie), added while the
    // running total is still below 10. The bonus that crosses 10 still counts in full; anything after
    // it does not. Each Flower In Season is its own +1, so two of them can end up half counted.
    var bonusItems=[],bonusTrimmed=[];
    if(!locked){
      var allBonus=floItems.concat(winItems);
      var units=[];
      allBonus.forEach(function(it,k){
        var n=it.count>1?it.count:1;
        for(var u=0;u<n;u++)units.push({p:it.p/n,k:k});
      });
      units.sort(function(a,b){return b.p-a.p||a.k-b.k;});
      var running=pres.total,got={};
      units.forEach(function(u){
        if(running>=STACK)return;
        running+=u.p;got[u.k]=(got[u.k]||0)+1;
      });
      allBonus.forEach(function(it,k){
        var n=it.count>1?it.count:1,g=got[k]||0,unit=it.p/n;
        if(g>0){
          var c={label:it.label,p:unit*g};
          if(g>1)c.count=g;
          bonusItems.push(c);
        }
        if(g<n)bonusTrimmed.push({label:it.label,counted:unit*g,of:it.p});
      });
    }
    var bonusSum=bonusItems.reduce(function(a,it){return a+it.p;},0);
    var grand=pres.total+bonusSum;
    return {
      mode:'normal',
      total:Math.min(LIMIT,grand),
      counted:pres.counted.concat(bonusItems),
      excluded:pres.excluded,
      lockedOut:[],
      bonusLockedOut:locked?floItems.concat(winItems):[],
      capNotes:pres.capNotes,
      capped:grand>LIMIT,
      stackCutoff:pres.stackCutoff,
      bonusLocked:locked,
      bonusTrimmed:bonusTrimmed
    };
  }

  
var SEL_MAX={};
  SEL_MAX[IDX.KONG]=2;
  SEL_MAX[IDX.PONGDRAGON]=2;
function selMaxFor(i){
    if(i===IDX.PONGDRAGON&&pat.sel[IDX.ALLTYPES])return 1;
    return SEL_MAX[i]||1;
  }
function normalizeSel(){
    Object.keys(pat.sel).forEach(function(k){if(PAT_OFF[k])delete pat.sel[k];});Object.keys(pat.flo).forEach(function(k){if(FLO_OFF[k])delete pat.flo[k];});Object.keys(pat.win).forEach(function(k){if(WIN_OFF[k])delete pat.win[k];});
    Object.keys(pat.sel).forEach(function(k){
      var m=selMaxFor(+k);
      if(pat.sel[k]>m)pat.sel[k]=m;
    });
    if(pat.win[WIN_REPL]&&pat.win[WIN_DOUBLE])delete pat.win[WIN_REPL];   // the two do not add up: the double replacement stays
  }

function setState(s){pat={sel:Object.assign({},s.sel||{}),flo:Object.assign({},s.flo||{}),win:Object.assign({},s.win||{})};normalizeSel();}
function selIdxOf(s){setState(s);var out=[];Object.keys(pat.sel).forEach(function(k){if(pat.sel[k])out.push(+k);});return out;}
function total(s){setState(s);return computeTotal();}
function lockedOut(i,s){var set={};Object.keys(s.sel||{}).forEach(function(k){if(s.sel[k])set[k]=true;});return lockedOutBySelection(i,set);}
return {applyPatterns:applyPatterns,IMPLIES_MAP:IMPLIES_MAP,EXCLUDE_MAP:EXCLUDE_MAP,WHITELIST_LOCKS:WHITELIST_LOCKS,PATTERNS:PATTERNS,FLOWERS_B:FLOWERS_B,WINB:WINB,IDX:IDX,TIER_LABEL:TIER_LABEL,SEL_MAX:SEL_MAX,selMaxFor:selMaxFor,setState:setState,total:total,lockedOut:lockedOut,isML:isML,patIdxByName:patIdxByName,floIdxByName:floIdxByName,selIdxOf:selIdxOf,getPat:function(){return pat;}};
})();

var DET=(function(analyze,suitOf,rankOf,isTerminal,ORPHANS,R){
// Tiles by Tiles: tile engine, phase 2 = which patterns does this hand score, and how many points?
// The hand is read (phase 1), every pattern it qualifies for is detected, and the best combination is picked with the
// pattern picker's own rules (rules.mjs is taken word for word from the scoreboard). The output is a picker state, so the
// host can open the normal picker with it filled in and confirm or change it.

const P = {}; R.PATTERNS.forEach((p, i) => { P[p.n] = i; });
const PI = n => { if (!(n in P)) throw new Error('unknown pattern ' + n); return P[n]; };
const FI = n => { const i = R.floIdxByName(n); if (i < 0) throw new Error('unknown flower bonus ' + n); return i; };
const WI = n => { const i = R.WINB.findIndex(w => w.n === n); if (i < 0) throw new Error('unknown win bonus ' + n); return i; };
const N = {
  kong: PI('Kong'), dragon: PI('Pong Of Dragon'), seat: PI('Pong Of Seat Wind'), prev: PI('Pong Of Prevailing Wind'), simples: PI('All Simples'), allSeq: PI('All Sequences / Chi'), concealed: PI('Concealed Hand'),
  halfOutside: PI('Half Outside'), allTypes: PI('All Types'), fullOutside: PI('Full Outside'), mixedStraight: PI('Mixed Straight'), mixedSeq: PI('Mixed Sequences / Chi'), allPong: PI('All Triplets / Pong'),
  pureStraight: PI('Pure Straight'), mixedPong: PI('Mixed Triplets / Pong'), tcp: PI('Three Concealed Triplets / Pong'), halfFlush: PI('Half Flush'), split: PI('Split Straight'),
  pureTriple: PI('Pure Triple Sequences / Chi'), pureSeqPong: PI('Pure Sequential Triplets / Pong'), sevenPairs: PI('Seven Pairs'), fullFlush: PI('Full Flush'), halfTerm: PI('Half Terminals'), kong3: PI('Three Quadruplets / Kongs'),
  scattered: PI('Scattered Stars'), allTerm: PI('All Terminals'), allHonors: PI('All Honors'), fourConcealed: PI('Four Concealed Pong'), ruby: PI('Ruby Dragon'), jade: PI('Jade Dragon'), pearl: PI('Pearl Dragon'),
  sevenStars: PI('Seven Stars'), little3: PI('Little Three Dragons'), little4: PI('Little Four Winds'), big3: PI('Big Three Dragons'), big4: PI('Big Four Winds'), orphans: PI('Thirteen Orphans'),
  nineGates: PI('Nine Gates'), arhats: PI('Eighteen Arhats'), sevenSteps: PI('Seven Steps'), sevenWonders: PI('Seven Wonders'),
};
const NAMED = N;
const FL = { none: FI('No Flower / Season'), inSeason: FI('Flower In Season'), set: FI('Set Of Flowers / Seasons'), royal: FI('Royal Garden'), imperial: FI('Imperial Garden'), winRoyal: FI('Win By Royal Garden'), winImperial: FI('Win By Imperial Garden') };
const WB = { last: WI('Last Tile'), replacement: WI('Replacement Tile'), double: WI('Double Replacement Tile'), robbing: WI('Robbing A Kong') };

// ---- groups ------------------------------------------------------------------------------------------------------
const isTrip = g => g.kind === 'pong' || g.kind === 'kong';
const honorG = g => g.tiles[0] >= 27;
const termOnly = g => g.tiles[0] < 27 && g.kind !== 'chow' && isTerminal(g.tiles[0]);
const termContain = g => g.tiles[0] < 27 && (g.kind === 'chow' ? (rankOf(g.tiles[0]) === 1 || rankOf(g.tiles[2]) === 9) : isTerminal(g.tiles[0]));
const gSuit = g => suitOf(g.tiles[0]);
const dragonG = g => g.tiles[0] >= 31, windG = g => g.tiles[0] >= 27 && g.tiles[0] <= 30;
const has = (groups, fn) => groups.some(fn);

// ---- patterns that follow from the tiles alone (not from how the hand was won) ----------------------------------------
// groups: the sets (chow/pong/kong) and the pair, as one list. sets: only the sets. For seven pairs every pair is a group.
function structure(sets, pair, ctx, conc) {
  const all = pair ? sets.concat([pair]) : sets, sel = {}; const trips = sets.filter(isTrip);
  const sel1 = i => { sel[i] = 1; };
  const kongs = sets.filter(g => g.kind === 'kong').length; if (kongs >= 1) sel[N.kong] = Math.min(kongs, 2); if (kongs >= 3) sel1(N.kong3);
  const dr = trips.filter(dragonG).length; if (dr >= 1) sel[N.dragon] = Math.min(dr, 2);
  if (trips.some(g => g.tiles[0] === 27 + ctx.seat)) sel1(N.seat); if (trips.some(g => g.tiles[0] === 27 + ctx.prevailing)) sel1(N.prev);
  if (all.every(g => g.tiles.every(t => t < 27 && rankOf(t) >= 2 && rankOf(t) <= 8))) sel1(N.simples);
  if (sets.length === 4 && sets.every(g => g.kind === 'chow') && pair && !honorG(pair)) sel1(N.allSeq);
  if (conc.noExposed) sel1(N.concealed);
  const tc = all.filter(termContain).length, hon = all.filter(honorG).length, to = all.filter(termOnly).length;
  if (all.every(g => termContain(g) || honorG(g)) && tc >= 3 && hon >= 1) sel1(N.halfOutside);   // at least 3 of the 5 groups hold terminals (2 sets and the pair, or 3 sets), the rest honors
  if (all.every(termContain)) sel1(N.fullOutside);
  const types = new Set(); all.forEach(g => g.tiles.forEach(t => types.add(t < 27 ? suitOf(t) : (t <= 30 ? 3 : 4)))); if (types.size === 5) sel1(N.allTypes);
  const chows = sets.filter(g => g.kind === 'chow'), chowAt = (s, r) => chows.filter(g => gSuit(g) === s && rankOf(g.tiles[0]) === r).length, tripAt = (s, r) => trips.filter(g => g.tiles[0] < 27 && gSuit(g) === s && rankOf(g.tiles[0]) === r).length;
  for (const [a, b, c] of [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]) if (chowAt(a, 1) && chowAt(b, 4) && chowAt(c, 7)) sel1(N.mixedStraight);
  for (let r = 1; r <= 7; r++) if (chowAt(0, r) && chowAt(1, r) && chowAt(2, r)) sel1(N.mixedSeq);
  if (sets.length === 4 && trips.length === 4) sel1(N.allPong);
  for (let s = 0; s < 3; s++) if (chowAt(s, 1) && chowAt(s, 4) && chowAt(s, 7)) sel1(N.pureStraight);
  for (let r = 1; r <= 9; r++) if (tripAt(0, r) && tripAt(1, r) && tripAt(2, r)) sel1(N.mixedPong);
  if (conc.trips >= 3) sel1(N.tcp);
  for (let s = 0; s < 3; s++) { const inS = all.filter(g => !honorG(g) && gSuit(g) === s); if (inS.length >= 3 && hon >= 1 && inS.length + hon === all.length) sel1(N.halfFlush); if (inS.length === all.length) sel1(N.fullFlush); }
  for (let s = 0; s < 3; s++) for (let r = 1; r <= 7; r++) if (chowAt(s, r) >= 3) sel1(N.pureTriple);
  for (let s = 0; s < 3; s++) for (let r = 1; r <= 7; r++) if (tripAt(s, r) && tripAt(s, r + 1) && tripAt(s, r + 2)) sel1(N.pureSeqPong);
  if (all.every(g => termOnly(g) || honorG(g)) && to >= 3 && hon >= 1) sel1(N.halfTerm);
  if (all.every(termOnly)) sel1(N.allTerm);
  if (all.every(honorG)) sel1(N.allHonors);
  if (pair && dr === 2 && honorG(pair) && pair.tiles[0] >= 31) sel1(N.little3);
  if (pair && trips.filter(windG).length === 3 && pair.tiles[0] >= 27 && pair.tiles[0] <= 30) sel1(N.little4);
  if (dr === 3) sel1(N.big3); if (trips.filter(windG).length === 4) sel1(N.big4);
  if (sets.length === 4 && conc.trips === 4) sel1(N.fourConcealed);
  if (kongs === 4) sel1(N.arhats);
  // the three dragon-and-suit hands: the dragon pong, a pure straight or all pongs, and a pair of the matching suit
  const dragonHand = (dragonTile, suit) => {
    if (!pair || pair.tiles[0] >= 27 || gSuit(pair) !== suit) return false;
    const d = sets.findIndex(g => isTrip(g) && g.tiles[0] === dragonTile); if (d < 0) return false;
    const rest = sets.filter((_, i) => i !== d);
    if (rest.length !== 3) return false;
    if (rest.every(g => isTrip(g) && g.tiles[0] < 27 && gSuit(g) === suit)) return true;   // three pongs (or kongs), all in the suit
    if (rest.every(g => g.kind === 'chow')) { const st = rest.map(g => (gSuit(g) === suit ? rankOf(g.tiles[0]) : -1)).sort((a, b) => a - b); if (st[0] === 1 && st[1] === 4 && st[2] === 7) return true; }   // or the pure straight 1-9, in the suit
    return false;
  };
  if (dragonHand(31, 2)) sel1(N.ruby); if (dragonHand(32, 1)) sel1(N.jade); if (dragonHand(33, 0)) sel1(N.pearl);
  return sel;
}
const pairG = t => ({ kind: 'pair', tiles: [t, t], exposed: false });

// ---- flowers, seasons and the win conditions --------------------------------------------------------------------
// flower / season tiles: 0-3 flowers 1-4, 4-7 seasons 1-4. Seat 0-3 = East South West North, matching number 1-4.
function bonuses(ctx) {
  const fl = [...new Set((ctx.flowers || []).filter(t => t >= 0 && t <= 7))], n = fl.length, flo = {}, win = {};
  const own = (fl.includes(ctx.seat) ? 1 : 0) + (fl.includes(4 + ctx.seat) ? 1 : 0);
  if (n === 0) flo[FL.none] = 1;
  else if (n === 8) flo[FL.imperial] = 1;
  else if (n === 7) flo[FL.royal] = 1;
  else { const set = [0, 1, 2, 3].every(t => fl.includes(t)) || [4, 5, 6, 7].every(t => fl.includes(t)); if (set) flo[FL.set] = 1; else if (own) flo[FL.inSeason] = own; }
  const c = ctx.cond || {};
  if (c.last) win[WB.last] = true; if (c.replacement) win[WB.replacement] = true; if (c.double) win[WB.double] = true; if (c.robbing) win[WB.robbing] = true;
  return { flo, win, count: n };
}

// ---- reading + where the winning tile sits -> every pattern that holds ------------------------------------------------
function candidates(reading, slot, ctx, meldCount) {
  const sh = reading.shape;
  if (sh === 'standard') {
    const groups = reading.groups.map((g, i) => ({ ...g, meld: i < meldCount })), pair = pairG(reading.pair[0]);
    return structure(groups, pair, ctx, concealInfo(groups, slot, ctx));
  }
  if (sh === 'splitStraight') {
    const groups = reading.groups.map((g, i) => ({ ...g, meld: i < meldCount })), pair = pairG(reading.pair[0]), all = groups.concat([pair]);
    const sel = {}; sel[N.split] = 1;
    if (!has(groups, g => g.exposed)) sel[N.concealed] = 1;
    const types = new Set([0, 1, 2]); all.forEach(g => g.tiles.forEach(t => { if (t >= 27) types.add(t <= 30 ? 3 : 4); })); if (types.size === 5) sel[N.allTypes] = 1;
    if (groups.every(g => g.kind === 'chow') && !honorG(pair)) sel[N.allSeq] = 1;
    const kongs = groups.filter(g => g.kind === 'kong').length; if (kongs) sel[N.kong] = Math.min(kongs, 2);
    const trips = groups.filter(isTrip); const dr = trips.filter(dragonG).length; if (dr) sel[N.dragon] = Math.min(dr, 2);
    if (trips.some(g => g.tiles[0] === 27 + ctx.seat)) sel[N.seat] = 1; if (trips.some(g => g.tiles[0] === 27 + ctx.prevailing)) sel[N.prev] = 1;
    return sel;
  }
  return {};
}
function concealInfo(groups, slot, ctx) {
  let trips = 0; groups.forEach((g, i) => { if (!isTrip(g)) return; if (g.meld) { if (!g.exposed) trips++; return; } if (ctx.winBy === 'hu' && slot.kind === 'group' && slot.g === i) return; trips++; });
  return { trips, noExposed: !groups.some(g => g.exposed) };
}

const PAIR_EXTRAS = [N.simples, N.halfFlush, N.fullFlush, N.halfTerm];   // what seven pairs may be combined with
function pairShapeCandidates(pairTiles, shape) {
  const sel = {}; sel[N.sevenPairs] = 1; if (shape === 'sevenSteps') sel[N.sevenSteps] = 1; if (shape === 'sevenWonders') sel[N.sevenWonders] = 1;
  const all = pairTiles.map(pairG), hon = all.filter(honorG).length, to = all.filter(termOnly).length;
  if (all.every(g => g.tiles.every(t => t < 27 && rankOf(t) >= 2 && rankOf(t) <= 8))) sel[N.simples] = 1;
  for (let s = 0; s < 3; s++) { const inS = all.filter(g => !honorG(g) && gSuit(g) === s); if (inS.length >= 3 && hon >= 1 && inS.length + hon === all.length) sel[N.halfFlush] = 1; if (inS.length === all.length) sel[N.fullFlush] = 1; }
  if (all.every(g => termOnly(g) || honorG(g)) && to >= 3 && hon >= 1) sel[N.halfTerm] = 1;
  return sel;
}

// ---- choose the best combination -------------------------------------------------------------------------------
const subsetsOf = arr => { const out = []; for (let m = 0; m < (1 << arr.length); m++) out.push(arr.filter((_, i) => m & (1 << i))); return out; };
function validSubset(ids, sel) { const s = {}; ids.forEach(i => { s[i] = 1; }); return ids.every(i => !R.lockedOut(i, { sel: s })); }
// the best pile of ordinary patterns and the Master / Legendary hand (when there is one): the higher total wins, a tie goes to the named hand
function bestFor(cand, bon) {
  const ids = Object.keys(cand).map(Number); let best = null;
  const make = (subIds) => { const sel = {}; subIds.forEach(i => { sel[i] = cand[i]; }); const state = { sel, flo: bon.flo, win: bon.win }, r = R.total(state); return { state, result: r, patternPoints: R.total({ sel, flo: {}, win: {} }).total, ids: subIds }; };
  const ml = ids.filter(i => R.isML(i)), non = ids.filter(i => !R.isML(i));
  if (non.length > 14) throw new Error('too many candidates');
  subsetsOf(non).forEach(sub => { if (!validSubset(sub)) return; const c = make(sub); if (!best || c.result.total > best.result.total || (c.result.total === best.result.total && sub.length > best.ids.length)) best = c; });
  const ordinary = best, master = ml.length ? make(ml) : null;
  const pick = master && (!ordinary || master.result.total >= ordinary.result.total) ? master : ordinary, other = pick === master ? ordinary : master;
  if (!pick) return null;
  const sum = c => c && { total: c.result.total, counted: c.result.counted, ml: c === master, patternPoints: c.patternPoints };
  return { ...pick, ml: pick === master, score: [pick.result.total, pick.ids.length], alternative: sum(other), masterOption: sum(master) };
}

// ---- the whole thing ---------------------------------------------------------------------------------------------
// input: { hand, melds }   ctx: { winTile, winBy: 'zimo' | 'hu', seat, prevailing, flowers: [0-7], minPoints (of the game, default 1), cond: { last, replacement, double, robbing, gardenWin } }
const GARDEN_NAME = { 7: 'Royal Garden', 8: 'Imperial Garden' };
function gardenOption(bon) {
  if (bon.count !== 7 && bon.count !== 8) return null;
  const gi = bon.count === 8 ? FL.winImperial : FL.winRoyal, state = { sel: {}, flo: { [gi]: 1 }, win: {} }, r = R.total(state);
  return { total: r.total, counted: r.counted, state, name: 'Win by ' + GARDEN_NAME[bon.count], flowers: bon.count };
}
function score(input, ctx0) {
  const ctx = { seat: 0, prevailing: 0, winBy: 'zimo', flowers: [], cond: {}, minPoints: 1, ...ctx0 };
  if (ctx.cond && ctx.cond.double && ctx.cond.replacement) ctx.cond = { ...ctx.cond, replacement: false };   // a double replacement is also a replacement: only one of the two applies
  const minPoints = Math.max(1, ctx.minPoints | 0), notes = [], c0 = ctx.cond || {};
  // rule 14: a win on a replacement tile counts as a self draw. Robbing a kong is a win off someone else's tile.
  if ((c0.replacement || c0.double) && ctx.winBy === 'hu') { ctx.winBy = 'zimo'; notes.push('replacementIsZimo'); }
  else if (c0.robbing && ctx.winBy === 'zimo') { ctx.winBy = 'hu'; notes.push('robbingIsHu'); }
  const bon = bonuses(ctx), garden = gardenOption(bon);
  const gardenResult = normal => ({ status: 'garden', total: garden.total, patternPoints: 0, counted: garden.counted, state: garden.state, gardenName: garden.name, notes: notes.concat(['gardenStandsAlone']), validWin: true, normal: normal || null, minPoints });
  if (garden && c0.gardenWin) return gardenResult(null);                               // asked for explicitly
  const res = analyze(input);
  // seven or eight flowers: winning by drawing the last one needs no complete hand, so it is suggested even when the hand is not a winning one
  if (res.status !== 'valid') return garden ? gardenResult({ status: 'notWinning' }) : { status: 'notWinning', analysis: res, notes, minPoints };
  if (!(input.hand || []).includes(ctx.winTile)) return garden ? gardenResult({ status: 'needWinTile' }) : { status: 'needWinTile', analysis: res, notes, minPoints };
  const meldCount = (input.melds || []).length, options = [], rejected = [];
  for (const reading of res.readings) {
    let slots = [{ kind: 'self' }];
    if ((reading.shape === 'standard' || reading.shape === 'splitStraight') && ctx.winBy === 'hu') {
      slots = [];
      reading.groups.forEach((g, i) => { if (i >= meldCount && g.tiles.includes(ctx.winTile)) slots.push({ kind: 'group', g: i }); });
      if (reading.pair[0] === ctx.winTile) slots.push({ kind: 'pair' });
      if (!slots.length) { rejected.push({ shape: reading.shape, why: 'a discard cannot complete this part of the hand' }); continue; }
    }
    for (const slot of slots) {
      let cand;
      if (reading.shape === 'standard' || reading.shape === 'splitStraight') cand = candidates(reading, slot, ctx, meldCount);
      else if (reading.shape === 'sevenPairs' || reading.shape === 'sevenSteps' || reading.shape === 'sevenWonders') {
        const pairs = input.hand.slice().sort((a, b) => a - b).filter((t, i, a) => a.indexOf(t) === i); cand = pairShapeCandidates(pairs, reading.shape);
      } else if (reading.shape === 'thirteenOrphans') cand = { [N.orphans]: 1 };
      else if (reading.shape === 'nineGates') cand = { [N.nineGates]: 1 };
      else if (reading.shape === 'scatteredStars') cand = { [N.scattered]: 1 };
      else if (reading.shape === 'sevenStars') cand = { [N.sevenStars]: 1 };
      else cand = {};
      options.push({ reading, slot, cand, best: bestFor(cand, bon) });
    }
  }
  if (!options.length) {
    const reason = rejected.length ? 'A discard cannot complete the split straight part of this hand. It can only complete the set or the pair.' : '';
    return garden ? gardenResult({ status: 'notWinning', reason }) : { status: 'notWinning', analysis: res, rejected, reason, notes, minPoints };
  }
  // the highest total comes first; at the same total the Master or Legendary hand, then the one with more patterns
  options.sort((a, b) => (b.best ? b.best.score[0] : -1) - (a.best ? a.best.score[0] : -1) || (b.best && b.best.ml ? 1 : 0) - (a.best && a.best.ml ? 1 : 0) || (b.best ? b.best.score[1] : 0) - (a.best ? a.best.score[1] : 0));
  const top = options[0], b = top.best;
  const detected = Object.keys(top.cand).map(Number).map(i => ({ idx: i, name: R.PATTERNS[i].n, count: top.cand[i], points: R.PATTERNS[i].p }));
  const anyNames = [...new Set(options.flatMap(o => Object.keys(o.cand).map(Number)))].sort((x, y) => x - y).map(i => R.PATTERNS[i].n);
  // a Master hand that is not the suggestion because ordinary patterns add up to more: say so
  const masters = options.map(o => o.best && o.best.masterOption).filter(Boolean).sort((x, y) => y.total - x.total), masterAlt = b && !b.ml && masters.length ? masters[0] : null;
  const patternPoints = b ? b.patternPoints : 0, valid = patternPoints >= minPoints;
  const normal = { anyDetected: anyNames, status: valid ? 'scored' : 'invalidWin', total: b ? b.result.total : 0, patternPoints, minPoints, counted: b ? b.result.counted : [], state: b ? b.state : { sel: {}, flo: bon.flo, win: bon.win }, detected, reading: top.reading, slot: top.slot, mode: b ? b.result.mode : 'normal', excluded: b ? b.result.excluded : [], bonusTrimmed: b ? (b.result.bonusTrimmed || []) : [], capped: b ? b.result.capped : false, rejected, readingsTried: options.length, analysis: res, notes, alternative: masterAlt };
  if (garden && (!valid || garden.total >= normal.total)) return { ...gardenResult({ status: normal.status, total: normal.total }), anyDetected: anyNames };
  return garden ? { ...normal, garden } : normal;
}

return {score:score,bonuses:bonuses};
})(E.analyze,E.suitOf,E.rankOf,E.isTerminal,E.ORPHANS,R);
var MR=(function(){
// MCR rules for the pattern picker. Authority: the WMO "Green Book" (Mahjong Competition Rules 2006, edition of August 2014, file MCR201408e).
// 82 entries = the 81 fans of the book + "One Melded Kong and One Concealed Kong" (6 points, written inside the Two Melded Kongs entry).
// shape: p = needs pungs or kongs, c = needs chows, w = a chow wait, o = needs a standard hand in some other way
const FANS = [
  // id, English name (WMO 2014), points, hand shape needed ('sets' = a standard hand of four sets and a pair), max times it can count
  ['BigFourWinds', 'Big Four Winds', 88, 'p'], ['BigThreeDragons', 'Big Three Dragons', 88, 'p'], ['AllGreen', 'All Green', 88], ['NineGates', 'Nine Gates', 88], ['FourKongs', 'Four Kongs', 88, 'p'], ['SevenShiftedPairs', 'Seven Shifted Pairs', 88], ['ThirteenOrphans', 'Thirteen Orphans', 88],
  ['AllTerminals', 'All Terminals', 64], ['LittleFourWinds', 'Little Four Winds', 64, 'p'], ['LittleThreeDragons', 'Little Three Dragons', 64, 'p'], ['AllHonors', 'All Honors', 64], ['FourConcealedPungs', 'Four Concealed Pungs', 64, 'p'], ['PureTerminalChows', 'Pure Terminal Chows', 64, 'c'],
  ['QuadrupleChow', 'Quadruple Chow', 48, 'c'], ['FourPureShiftedPungs', 'Four Pure Shifted Pungs', 48, 'p'],
  ['FourShiftedChows', 'Four Shifted Chows', 32, 'c'], ['ThreeKongs', 'Three Kongs', 32, 'p'], ['AllTerminalsAndHonors', 'All Terminals and Honors', 32],
  ['SevenPairs', 'Seven Pairs', 24], ['GreaterHonorsKnitted', 'Greater Honors and Knitted Tiles', 24], ['AllEvenPungs', 'All Even Pungs', 24, 'p'], ['FullFlush', 'Full Flush', 24], ['PureTripleChow', 'Pure Triple Chow', 24, 'c'], ['PureShiftedPungs', 'Pure Shifted Pungs', 24, 'p'], ['UpperTiles', 'Upper Tiles', 24], ['MiddleTiles', 'Middle Tiles', 24], ['LowerTiles', 'Lower Tiles', 24],
  ['PureStraight', 'Pure Straight', 16, 'c'], ['ThreeSuitedTerminalChows', 'Three-Suited Terminal Chows', 16, 'c'], ['PureShiftedChows', 'Pure Shifted Chows', 16, 'c'], ['AllFives', 'All Fives', 16, 'o'], ['TriplePung', 'Triple Pung', 16, 'p'], ['ThreeConcealedPungs', 'Three Concealed Pungs', 16, 'p'],
  ['LesserHonorsKnitted', 'Lesser Honors and Knitted Tiles', 12], ['KnittedStraight', 'Knitted Straight', 12, 'c'], ['UpperFour', 'Upper Four', 12], ['LowerFour', 'Lower Four', 12], ['BigThreeWinds', 'Big Three Winds', 12, 'p'],
  ['MixedStraight', 'Mixed Straight', 8, 'c'], ['ReversibleTiles', 'Reversible Tiles', 8], ['MixedTripleChow', 'Mixed Triple Chow', 8, 'c'], ['MixedShiftedPungs', 'Mixed Shifted Pungs', 8, 'p'], ['ChickenHand', 'Chicken Hand', 8], ['LastTileDraw', 'Last Tile Draw', 8], ['LastTileClaim', 'Last Tile Claim', 8], ['OutWithReplacementTile', 'Out with Replacement Tile', 8], ['RobbingTheKong', 'Robbing a Kong', 8],
  ['AllPungs', 'All Pungs', 6, 'p'], ['HalfFlush', 'Half Flush', 6], ['MixedShiftedChows', 'Mixed Shifted Chows', 6, 'c'], ['AllTypes', 'All Types', 6], ['MeldedHand', 'Melded Hand', 6, 'o'], ['TwoConcealedKongs', 'Two Concealed Kongs', 8, 'p'], ['TwoDragonPungs', 'Two Dragon Pungs', 6, 'p'],
  ['MeldedAndConcealedKong', 'One Melded Kong and One Concealed Kong', 6, 'p'],
  ['OutsideHand', 'Outside Hand', 4, 'o'], ['FullyConcealedHand', 'Fully Concealed Hand', 4], ['TwoMeldedKongs', 'Two Melded Kongs', 4, 'p'], ['LastTile', 'Last Tile', 4],
  ['DragonPung', 'Dragon Pung', 2, 'p'], ['PrevalentWind', 'Prevalent Wind', 2, 'p'], ['SeatWind', 'Seat Wind', 2, 'p'], ['ConcealedHand', 'Concealed Hand', 2], ['AllChows', 'All Chows', 2, 'c'], ['TileHog', 'Tile Hog', 2], ['DoublePung', 'Double Pung', 2, 'p'], ['TwoConcealedPungs', 'Two Concealed Pungs', 2, 'p'], ['ConcealedKong', 'Concealed Kong', 2, 'p'], ['AllSimples', 'All Simples', 2],
  ['PureDoubleChow', 'Pure Double Chow', 1, 'c'], ['MixedDoubleChow', 'Mixed Double Chow', 1, 'c'], ['ShortStraight', 'Short Straight', 1, 'c'], ['TwoTerminalChows', 'Two Terminal Chows', 1, 'c'], ['PungOfTerminalsOrHonors', 'Pung of Terminals or Honors', 1, 'p'], ['MeldedKong', 'Melded Kong', 1, 'p'], ['OneVoidedSuit', 'One Voided Suit', 1], ['NoHonors', 'No Honors', 1], ['EdgeWait', 'Edge Wait', 1, 'w'], ['ClosedWait', 'Closed Wait', 1, 'w'], ['SingleWait', 'Single Wait', 1], ['SelfDrawn', 'Self-Drawn', 1], ['FlowerTiles', 'Flower Tiles', 1],
].map(([id, name, pts, shape]) => ({ id, name, pts, shape: shape || '', sets: !!shape }));
const BY = Object.fromEntries(FANS.map(f => [f.id, f])), NAME = id => BY[id].name;
const MAXCOUNT = { PureDoubleChow: 2, MixedDoubleChow: 2, ShortStraight: 2, TwoTerminalChows: 2, DoublePung: 2, PungOfTerminalsOrHonors: 4, TileHog: 3, FlowerTiles: 8 };
// Fans that cannot count together (symmetric): the "Does not combine with" lines of the green book, plus what its Non-Repeat principle implies (a fan that is inevitably part of another).
const NOHON = ['AllSimples', 'AllChows', 'FullFlush', 'AllTerminals', 'AllEvenPungs', 'AllFives', 'UpperTiles', 'MiddleTiles', 'LowerTiles', 'UpperFour', 'LowerFour', 'PureTerminalChows', 'ThreeSuitedTerminalChows', 'NineGates', 'SevenShiftedPairs'];
const PAIRS = {
  NoHonors: NOHON,
  AllSimples: ['AllEvenPungs', 'AllFives', 'MiddleTiles'],
  AllPungs: ['AllTerminals', 'AllHonors', 'AllTerminalsAndHonors', 'BigFourWinds', 'FourPureShiftedPungs', 'AllEvenPungs', 'FourConcealedPungs', 'FourKongs', 'AllChows'],
  OutsideHand: ['AllTerminals', 'AllHonors', 'AllTerminalsAndHonors', 'SevenPairs', 'ThirteenOrphans'],
  AllTerminalsAndHonors: ['AllTerminals', 'AllHonors'],
  DragonPung: ['TwoDragonPungs', 'BigThreeDragons', 'LittleThreeDragons'], TwoDragonPungs: ['BigThreeDragons', 'LittleThreeDragons'], BigThreeDragons: ['LittleThreeDragons'],
  BigFourWinds: ['LittleFourWinds', 'BigThreeWinds', 'PrevalentWind', 'SeatWind'], LittleFourWinds: ['BigThreeWinds'],
  PungOfTerminalsOrHonors: ['AllTerminals', 'AllHonors', 'AllTerminalsAndHonors', 'BigFourWinds', 'LittleFourWinds', 'NineGates'],   // the pungs that form these fans are not counted again (for the other fans the rest is capped below)
  TriplePung: ['DoublePung'],                         // Non-Repeat: a Double Pung is part of a Triple Pung (the book's Triple Pung examples never add one)
  PureTripleChow: ['PureDoubleChow', 'QuadrupleChow', 'PureShiftedPungs'], QuadrupleChow: ['PureDoubleChow', 'TileHog', 'PureShiftedPungs'],
  FourShiftedChows: ['PureShiftedChows'], FourPureShiftedPungs: ['PureShiftedPungs', 'PureTripleChow'],
  PureTerminalChows: ['FullFlush', 'NoHonors', 'AllChows', 'SevenPairs', 'PureDoubleChow', 'TwoTerminalChows', 'HalfFlush', 'OneVoidedSuit'],   // the book lists Full Flush; No Honors follows from Non-Repeat (decided: 64)
  ThreeSuitedTerminalChows: ['AllChows', 'NoHonors', 'MixedDoubleChow', 'TwoTerminalChows'],
  FullFlush: ['HalfFlush', 'OneVoidedSuit', 'NoHonors'], HalfFlush: ['OneVoidedSuit', 'AllHonors'],   // All Green may add Full Flush or Half Flush (its first example)
  AllGreen: ['OneVoidedSuit'], ReversibleTiles: ['OneVoidedSuit'],
  UpperTiles: ['UpperFour', 'NoHonors'], LowerTiles: ['LowerFour', 'NoHonors'], MiddleTiles: ['NoHonors'], UpperFour: ['NoHonors'], LowerFour: ['NoHonors'], AllFives: ['NoHonors'], AllEvenPungs: ['NoHonors'],
  NineGates: ['FullFlush', 'HalfFlush', 'OneVoidedSuit', 'NoHonors', 'ConcealedHand', 'EdgeWait', 'ClosedWait', 'SingleWait', 'TwoConcealedPungs'],   // combines with Fully Concealed Hand if self-drawn; its 111 and 999 pungs are part of the fan, so they are not counted again (the book says so for Pung of Terminals; Two Concealed Pungs follows the same reasoning)
  SevenShiftedPairs: ['SevenPairs', 'AllTypes', 'FullFlush', 'HalfFlush', 'OneVoidedSuit', 'NoHonors', 'ConcealedHand', 'SingleWait'],
  ThirteenOrphans: ['AllTypes', 'ConcealedHand', 'SingleWait'],
  SevenPairs: ['ConcealedHand', 'SingleWait', 'AllEvenPungs', 'AllTypes'],   // TBT rule: All Types needs four sets and a pair, so it never counts with Seven Pairs. May combine with Fully Concealed Hand if self-drawn; the book also adds All Terminals, All Honors, flushes, ranges, Tile Hog ...
  GreaterHonorsKnitted: ['LesserHonorsKnitted', 'AllTypes', 'ConcealedHand', 'SingleWait'], LesserHonorsKnitted: ['AllTypes', 'ConcealedHand', 'SingleWait'],
  FourConcealedPungs: ['ConcealedHand'],   // does combine with Fully Concealed Hand if self-drawn
  FourKongs: ['SingleWait'], TwoConcealedKongs: ['TwoConcealedPungs'],   // Non-Repeat: the two kongs already are two concealed pungs
  ConcealedHand: ['FullyConcealedHand', 'MeldedHand'], FullyConcealedHand: ['SelfDrawn', 'MeldedHand', 'LastTileClaim', 'RobbingTheKong'],
  MeldedHand: ['SingleWait', 'SelfDrawn', 'LastTileDraw', 'OutWithReplacementTile'],
  SelfDrawn: ['LastTileDraw', 'OutWithReplacementTile', 'LastTileClaim', 'RobbingTheKong'],
  LastTileDraw: ['LastTileClaim', 'RobbingTheKong'], OutWithReplacementTile: ['LastTileClaim', 'RobbingTheKong'],   // Out with Replacement Tile combines with Melded Kong or Concealed Kong
  LastTileClaim: ['RobbingTheKong'], RobbingTheKong: ['LastTile'],
};
const EX = {}; for (const a of Object.keys(PAIRS)) for (const b of PAIRS[a]) { (EX[a] = EX[a] || new Set()).add(b); (EX[b] = EX[b] || new Set()).add(a); }
// groups of which only some may count together (Non-Repeat and Count-Once principles)
const KONGS = ['FourKongs', 'ThreeKongs', 'TwoConcealedKongs', 'MeldedAndConcealedKong', 'TwoMeldedKongs', 'ConcealedKong', 'MeldedKong'];       // at most one of these counts
const CPUNGS = ['FourConcealedPungs', 'ThreeConcealedPungs', 'TwoConcealedPungs'];                                                                // at most one; one kong fan and one of these may stand together
const WAITS = ['EdgeWait', 'ClosedWait', 'SingleWait'];                                                                                         // "not valid if combined with other waits": at most one
const CHOWSMALL = ['PureDoubleChow', 'MixedDoubleChow', 'ShortStraight', 'TwoTerminalChows'];                                                  // capped as a group by the Count-Once principle
const FOUR_CHOWS = ['PureTerminalChows', 'QuadrupleChow', 'FourShiftedChows', 'ThreeSuitedTerminalChows'], THREE_CHOWS = ['PureTripleChow', 'PureStraight', 'PureShiftedChows', 'MixedStraight', 'MixedTripleChow', 'MixedShiftedChows'];
const IRREGULAR = ['SevenPairs', 'SevenShiftedPairs', 'ThirteenOrphans', 'GreaterHonorsKnitted', 'LesserHonorsKnitted'];
const ALLOWED_SETS = { LesserHonorsKnitted: ['KnittedStraight'] };   // TBT: Seven Pairs takes no chow fans; a hand that reads both ways scores its highest reading (freedom to choose the highest)   // fans of a standard hand that an irregular hand may still show
// how many Pungs of Terminals or Honors can still count: the pungs that form a fan are not counted again, nor the Dragon, Seat and Prevalent Wind pungs
function terminalPungCap(sel) {
  const has = id => (sel[id] || 0) > 0;
  if (['BigFourWinds', 'AllHonors', 'AllTerminals', 'AllTerminalsAndHonors'].some(has)) return 0;
  const wind = has('BigThreeWinds') || has('LittleFourWinds') ? 3 : (has('SeatWind') ? 1 : 0) + (has('PrevalentWind') ? 1 : 0);
  const dragon = has('BigThreeDragons') ? 3 : has('LittleThreeDragons') || has('TwoDragonPungs') ? 2 : has('DragonPung') ? 1 : 0;
  return Math.max(0, 4 - wind - dragon);
}
// sets each fan needs at least: p = pungs or kongs, c = chows (Knitted Straight counts as three chow-like sets)
const NEED = { BigFourWinds: [4, 0], BigThreeDragons: [3, 0], FourKongs: [4, 0], LittleFourWinds: [3, 0], LittleThreeDragons: [2, 0], FourConcealedPungs: [4, 0], FourPureShiftedPungs: [4, 0],
  ThreeKongs: [3, 0], AllEvenPungs: [4, 0], PureShiftedPungs: [3, 0], TriplePung: [3, 0], ThreeConcealedPungs: [3, 0], BigThreeWinds: [3, 0], MixedShiftedPungs: [3, 0], AllPungs: [4, 0],
  TwoConcealedKongs: [2, 0], TwoDragonPungs: [2, 0], MeldedAndConcealedKong: [2, 0], TwoMeldedKongs: [2, 0], DragonPung: [1, 0], PrevalentWind: [1, 0], SeatWind: [1, 0], DoublePung: [2, 0],
  TwoConcealedPungs: [2, 0], ConcealedKong: [1, 0], MeldedKong: [1, 0], PungOfTerminalsOrHonors: [1, 0],
  PureTerminalChows: [0, 4], QuadrupleChow: [0, 4], FourShiftedChows: [0, 4], ThreeSuitedTerminalChows: [0, 4], AllChows: [0, 4], PureTripleChow: [0, 3], PureStraight: [0, 3], PureShiftedChows: [0, 3],
  KnittedStraight: [0, 3], MixedStraight: [0, 3], MixedTripleChow: [0, 3], MixedShiftedChows: [0, 3], PureDoubleChow: [0, 2], MixedDoubleChow: [0, 2], ShortStraight: [0, 2], TwoTerminalChows: [0, 2] };
function needOf(id, n) { const x = NEED[id]; if (!x) return [0, 0]; return id === 'PungOfTerminalsOrHonors' ? [Math.max(1, n || 1), 0] : x; }
function chowSmallCap(sel) { const has = id => (sel[id] || 0) > 0; return FOUR_CHOWS.some(has) ? 0 : THREE_CHOWS.some(has) ? 1 : 3; }
// what stops each fan right now, and how many times it may count
function analyze(sel) {
  const count = id => sel[id] || 0, picked = FANS.filter(f => count(f.id) > 0 && f.id !== 'FlowerTiles').map(f => f.id), locked = {};
  const lock = (id, why) => { if (!locked[id] && count(id) === 0) locked[id] = why; };
  for (const id of Object.keys(OFF)) lock(id, 'Not used in this mode');
  for (const g of picked) for (const f of EX[g] || []) lock(f, 'Not combined with ' + NAME(g));
  const groupCap = (members, cap, why) => { const n = members.reduce((a, id) => a + count(id), 0); if (n >= cap) members.forEach(m => lock(m, why)); };
  // kong fans: one counts, except that Three Kongs may add Concealed Kong and Two Concealed Kongs (decided, from the book's Three Kongs line)
  const kongSet = KONGS.filter(k => count(k) > 0), WITH_THREE = ['ConcealedKong', 'TwoConcealedKongs'];
  const kongOk = (a, b, all) => (a === 'ThreeKongs' && WITH_THREE.includes(b)) || (b === 'ThreeKongs' && WITH_THREE.includes(a)) || (WITH_THREE.includes(a) && WITH_THREE.includes(b) && all.includes('ThreeKongs'));
  if (kongSet.length) for (const k of KONGS) if (!kongSet.includes(k) && !kongSet.every(p => kongOk(p, k, [...kongSet, k]))) lock(k, kongSet.includes('ThreeKongs') ? 'With Three Kongs only Concealed Kong and Two Concealed Kongs may be added' : 'Only one kong fan counts (' + NAME(kongSet[0]) + ')');
  const cpPicked = CPUNGS.find(k => count(k) > 0); if (cpPicked) CPUNGS.forEach(k => lock(k, 'Only one concealed pung fan counts (' + NAME(cpPicked) + ')'));
  const waitPicked = WAITS.find(k => count(k) > 0); if (waitPicked) WAITS.forEach(k => lock(k, 'Only one wait counts (' + NAME(waitPicked) + ')'));
  const ccap = chowSmallCap(sel); groupCap(CHOWSMALL, ccap, ccap === 0 ? 'Every chow is already used by the four-chow fan' : ccap === 1 ? 'With a three-chow fan only one more of these counts' : 'At most three of these count');
  const picks = picked.length; if (count('ChickenHand') > 0) FANS.forEach(f => { if (f.id !== 'FlowerTiles' && f.id !== 'ChickenHand') lock(f.id, 'Chicken Hand scores no other fan'); }); else if (picks > 0) lock('ChickenHand', 'Chicken Hand scores no other fan');
  // irregular hands have no sets, so no fan that needs a chow, pung or kong (Lesser Honors may still add Knitted Straight)
  for (const i of IRREGULAR) if (count(i) > 0) FANS.forEach(f => { if (f.sets && !(ALLOWED_SETS[i] || []).includes(f.id)) lock(f.id, 'This hand has no four sets and a pair (' + NAME(i) + ')'); });
  for (const i of IRREGULAR) { const blocker = picked.find(id => BY[id].sets && !(ALLOWED_SETS[i] || []).includes(id)); if (blocker) lock(i, 'Not with a hand of four sets and a pair (' + NAME(blocker) + ')'); }
  // four sets and a pair: the pungs one fan needs and the chows another needs must fit in four sets (shared sets are allowed, so the larger need counts)
  { let P = 0, C = 0, pBy = null, cBy = null; for (const id of picked) { const n = needOf(id, count(id)); if (n[0] > P) { P = n[0]; pBy = id; } if (n[1] > C) { C = n[1]; cBy = id; } }
    if (P || C) for (const f of FANS) { const n = needOf(f.id, 1); if (!n[0] && !n[1]) continue; if (Math.max(P, n[0]) + Math.max(C, n[1]) > 4) lock(f.id, 'Needs more than four sets with ' + NAME(n[0] > n[1] ? (cBy || pBy) : (pBy || cBy))); } }
  const max = {}; for (const f of FANS) max[f.id] = MAXCOUNT[f.id] || 1;
  max.PungOfTerminalsOrHonors = terminalPungCap(sel);
  { let C = 0; for (const id of picked) C = Math.max(C, needOf(id, 1)[1]); if (C) max.PungOfTerminalsOrHonors = Math.min(max.PungOfTerminalsOrHonors, 4 - C); }
  for (const id of CHOWSMALL) max[id] = Math.min(max[id], Math.max(count(id), ccap - CHOWSMALL.reduce((a, o) => a + (o === id ? 0 : count(o)), 0)));
  // All Green as Seven Pairs: only six green tiles exist, so one of them is always held four times; Tile Hog is part of the hand and is not added (MCR 2021, All Green example 3)
  if (count('AllHonors') > 0) { lock('TileHog', 'Tile Hog is only for suit tiles'); max.TileHog = 0; }
  if (count('SevenPairs') > 0 && count('AllGreen') > 0) { lock('TileHog', 'All Green as Seven Pairs always holds four of one tile'); max.TileHog = 0; }
  for (const id of Object.keys(locked)) if (count(id) === 0) max[id] = 0;
  if (count('PungOfTerminalsOrHonors') === 0 && max.PungOfTerminalsOrHonors === 0 && !locked.PungOfTerminalsOrHonors) locked.PungOfTerminalsOrHonors = 'Every pung here is already part of a fan';
  return { locked, max };
}
function nextCount(sel, id) { const { locked, max } = analyze(sel), n = sel[id] || 0; if (n === 0 && locked[id]) return { count: 0, why: locked[id] }; const m = Math.max(n, max[id]); return { count: n >= m ? 0 : n + 1 }; }
function toggle(sel, id) { const r = nextCount(sel, id), out = { ...sel }; if (r.why) return { sel, why: r.why }; if (r.count) out[id] = r.count; else delete out[id]; return { sel: out }; }
// a restored selection that breaks a rule loses the lower-scoring fans that clash (the table runs from 88 down to 1)
function sanitize(sel) { const out = {}; for (const f of FANS) { const n = sel[f.id] | 0; if (n <= 0) continue; const a = analyze(out); if (a.locked[f.id] && f.id !== 'FlowerTiles') continue; const cap = f.id === 'FlowerTiles' ? 8 : Math.max(1, a.max[f.id]); out[f.id] = Math.min(n, cap); } return out; }
function total(sel, minPoint) {
  const counted = FANS.filter(f => (sel[f.id] || 0) > 0 && f.id !== 'FlowerTiles').map(f => ({ id: f.id, label: f.name, count: sel[f.id], p: f.pts * sel[f.id] }));
  const pattern = counted.reduce((a, c) => a + c.p, 0), flowers = Math.min(8, sel.FlowerTiles || 0), valid = pattern >= minPoint;
  return { counted, patternPoints: pattern, flowers, total: valid ? pattern + flowers : 0, valid, minPoint };
}

// Ruleset (patterns): points, how often, switched off, and custom fans of this sub-mode
const BASE_PTS = {}; FANS.forEach(f => { BASE_PTS[f.id] = f.pts; }); const BASE_N = FANS.length, BASE_MAX = Object.assign({}, MAXCOUNT);
let OFF = {}, CEX = [];
function apply(P) {
  FANS.length = BASE_N; Object.keys(BY).forEach(k => { if (!(k in BASE_PTS)) delete BY[k]; }); FANS.forEach(f => { f.pts = BASE_PTS[f.id]; });
  Object.keys(MAXCOUNT).forEach(k => delete MAXCOUNT[k]); Object.assign(MAXCOUNT, BASE_MAX);
  CEX.forEach(([a, b]) => { if (EX[a]) EX[a].delete(b); if (EX[b]) EX[b].delete(a); }); CEX = []; OFF = {};
  if (!P) return;
  const set = P.set || {};
  Object.keys(set).forEach(id => { const f = BY[id], o = set[id]; if (!f) return; if (o.pts != null) f.pts = +o.pts; if (o.max != null) MAXCOUNT[id] = +o.max; if (o.off) OFF[id] = 1; });
  (P.custom || []).forEach(c => {
    const f = { id: c.id, name: c.name, pts: +c.pts || 0, shape: '', sets: false, custom: true };
    FANS.push(f); BY[f.id] = f; if (+c.max > 1) MAXCOUNT[f.id] = +c.max;
    (c.repl || []).concat(c.excl || []).forEach(x => { if (!BY[x] || x === f.id) return; (EX[f.id] = EX[f.id] || new Set()).add(x); (EX[x] = EX[x] || new Set()).add(f.id); CEX.push([f.id, x]); });
  });
}
function isOff(id) { return !!OFF[id]; }

return {FANS:FANS,BY:BY,EX:EX,NAME:NAME,analyze:analyze,toggle:toggle,sanitize:sanitize,total:total,terminalPungCap:terminalPungCap,chowSmallCap:chowSmallCap,apply:apply,isOff:isOff};
})();

var HKT=(function(){
// Tiles: 0-8 dots, 9-17 bamboo, 18-26 characters, 27-30 East South West North, 31-33 red, green, white dragons; flowers 0-7 (Plum 1 .. Bamboo 4, Spring 1 .. Winter 4).
// Melds: {type:'chi'|'pong'|'kong', tile, concealed}. A kong counts as a triplet ("triplets and quadruplets are interchangeable").
function isHonor(t){return t>=27;}
function isTerm(t){return t<27&&(t%9===0||t%9===8);}
function suit(t){return t<27?Math.floor(t/9):-1;}
function counts(tiles){var c=new Array(34).fill(0);tiles.forEach(function(t){c[t]++;});return c;}
// every way to split the concealed tiles into sets and one pair
function splits(c,need){
  var out=[];
  function rec(c,sets,pair){
    var i=0;while(i<34&&!c[i])i++;
    if(i===34){if(pair!==null&&sets.length===need)out.push({sets:sets.slice(),pair:pair});return;}
    if(pair===null&&c[i]>=2){c[i]-=2;rec(c,sets,i);c[i]+=2;}
    if(c[i]>=3){c[i]-=3;sets.push({t:'p',tile:i});rec(c,sets,pair);sets.pop();c[i]+=3;}
    if(i<27&&i%9<=6&&c[i+1]&&c[i+2]){c[i]--;c[i+1]--;c[i+2]--;sets.push({t:'c',tile:i});rec(c,sets,pair);sets.pop();c[i]++;c[i+1]++;c[i+2]++;}
  }
  rec(c.slice(),[],null);return out;
}
function shape(hand,melds){
  var need=14-3*melds.length;
  if(hand.length<need)return {status:'short',missing:need-hand.length};
  if(hand.length>need)return {status:'long',extra:hand.length-need};
  var c=counts(hand),r=[];
  splits(c,4-melds.length).forEach(function(x){r.push({kind:'std',sets:x.sets,pair:x.pair});});
  if(!melds.length){
    if(c.every(function(n){return n%2===0;}))r.push({kind:'pairs'});   // HK: the pairs need not be different, four of a tile are two pairs
    var OR=[0,8,9,17,18,26,27,28,29,30,31,32,33];if(OR.every(function(t){return c[t]>=1;})&&OR.reduce(function(a,t){return a+c[t];},0)===14)r.push({kind:'orphans'});
    var s0=suit(hand[0]);if(s0>=0&&hand.every(function(t){return suit(t)===s0;})){var b=s0*9,base=[3,1,1,1,1,1,1,1,3],ok=true;for(var k=0;k<9;k++)if(c[b+k]<base[k])ok=false;if(ok)r.push({kind:'gates'});}
  }
  return r.length?{status:'valid',readings:r}:{status:'invalid'};
}
// ctx: {win, by 'hu'|'zimo', seat 0-3, prev 0-3, flowers [ids], cond {last, replacement, double, robbing, heaven, earth, man}}
function fanOf(rd,hand,melds,ctx,winInPair){
  var sel={},add=function(id,n){sel[id]=(sel[id]||0)+(n||1);},all=hand.slice(),exposed=melds.some(function(m){return !m.concealed;});
  melds.forEach(function(m){var t=m.tile;if(m.type==='chi')all.push(t,t+1,t+2);else all.push(t,t,t);});
  var zimo=ctx.by==='zimo',cd=ctx.cond||{};
  // win actions
  if(zimo){if(cd.double)add('DoubleKongReplacement');else if(cd.replacement)add('KongReplacement');else add('SelfPick');}
  else if(cd.robbing)add('RobbingTheKong');
  if(!exposed)add('ConcealedHand');
  if(cd.last)add('LastTile');
  // special hands that stand at the limit
  if(zimo&&cd.heaven)add('BlessingOfHeaven');if(!zimo&&cd.earth)add('BlessingOfEarth');if(zimo&&cd.man)add('BlessingOfMan');
  if(rd.kind==='orphans')add('ThirteenOrphans');
  if(rd.kind==='gates')add('NineGates');
  // the sets
  if(rd.kind==='std'||rd.kind==='gates'){
    var sets=rd.kind==='std'?rd.sets.map(function(x){return {t:x.t,tile:x.tile};}).concat(melds.map(function(m){return {t:m.type==='chi'?'c':'p',tile:m.tile,kong:m.type==='kong'};})):[];
    if(rd.kind==='std'){
      var trip=sets.filter(function(x){return x.t==='p';}),pair=rd.pair;
      if(trip.length===0)add('AllSequences');
      if(trip.length===4){
        if(sets.filter(function(x){return x.kong;}).length===4)add('AllQuadruplets');
        else if(!exposed&&winInPair)add('AllConcealedTriplets');
        else add('AllTriplets');
      }
      var dr=trip.filter(function(x){return x.tile>=31;}).length,wd=trip.filter(function(x){return x.tile>=27&&x.tile<=30;}).length;
      if(dr===3)add('BigThreeDragons');else if(dr===2&&pair>=31)add('SmallThreeDragons');else if(dr)add('Dragon',dr);
      if(wd===4)add('BigFourWinds');else if(wd===3&&pair>=27&&pair<=30)add('SmallFourWinds');
      else{if(trip.some(function(x){return x.tile===27+ctx.prev;}))add('RoundWind');if(trip.some(function(x){return x.tile===27+ctx.seat;}))add('SeatWind');}
    }
  }
  if(rd.kind==='pairs')add('SevenPairs');
  // the tiles of the whole hand
  if(rd.kind!=='orphans'&&rd.kind!=='gates'){
    var honors=all.some(isHonor),suits={};all.forEach(function(t){if(!isHonor(t))suits[suit(t)]=1;});var ns=Object.keys(suits).length;
    var termsOnly=all.every(function(t){return isHonor(t)||isTerm(t);});
    if(!ns)add('AllHonours');
    else if(termsOnly&&!honors)add('AllTerminals');
    else if(termsOnly)add('MixedTerminals');
    if(ns===1)add(honors?'MixedFlush':'FullFlush');
    if(sel.AllHonours||sel.AllTerminals||sel.MixedTerminals){delete sel.AllTriplets;}
    if(sel.AllHonours&&sel.MixedFlush)delete sel.MixedFlush;
  }
  if(sel.BigFourWinds||sel.SmallFourWinds){delete sel.RoundWind;delete sel.SeatWind;}
  flowerFan(sel,ctx);
  return HR.sanitize(sel,ctx.by);   // the sheet's own rule: an indented fan replaces its parent (All Concealed Triplets replaces Concealed Hand, ...)
}
function flowerFan(sel,ctx){
  var fl=ctx.flowers||[];
  if(!fl.length){sel.NoFlowers=1;return;}
  var full=[0,4].filter(function(b){return [0,1,2,3].every(function(k){return fl.indexOf(b+k)>=0;});});
  if(full.length)sel.AllFlowers=1;   // one set counts (two sets are eight flowers); the set takes the place of its own seat flower
  var seat=fl.filter(function(id){return id%4===ctx.seat&&full.indexOf(id-id%4)<0;}).length;if(seat)sel.SeatFlower=Math.min(seat,full.length?1:2);
}
function fanTotal(sel){return HR.total(sel,0).fan;}
// the best reading: the highest fan (a hand that could be read two ways counts the way that is worth more)
function score(hand,melds,ctx){
  var res={fl:null,hand:null};
  var nf=(ctx.flowers||[]).length;
  if(nf>=7)res.fl={sel:nf===8?{EightFlowers:1}:{SevenFlowers:1}};
  var sh=shape(hand,melds);res.shape=sh;
  if(sh.status==='valid'&&ctx.win!=null&&hand.indexOf(ctx.win)>=0){
    var best=null;
    sh.readings.forEach(function(rd){
      var inPair=[false];if(rd.kind==='std'&&rd.pair===ctx.win)inPair.push(true);
      inPair.forEach(function(ip){
        // the winning tile has to sit where this reading puts it: in the pair, or in a concealed set that holds it
        if(rd.kind==='std'&&!ip&&!rd.sets.some(function(x){return x.t==='p'?x.tile===ctx.win:(ctx.win>=x.tile&&ctx.win<=x.tile+2);}))return;
        var sel=fanOf(rd,hand,melds,ctx,ip),t=fanTotal(sel);
        if(!best||t>best.fan)best={sel:sel,fan:t,kind:rd.kind};
      });
    });
    res.hand=best;
  }
  if(res.fl)res.fl.fan=fanTotal(res.fl.sel);
  return res;
}
return {shape:shape,score:score,flowerFan:flowerFan};
})();
window.HKT=HKT;
var ME=(function(R){
// MCR tile engine (green book). Given the tiles of a winning hand it finds every way to read the hand, lists the fans each reading
// can claim, and picks the combination that scores most under the green book's principles:
//   Non-Repeat and the exclusions: the rules module (mcr_rules.mjs) decides what may stand together.
//   Non-Separation, Non-Identical and Account-Once: legalCombos() below, for fans made by comparing sets (double chows, straights, ...).
//   Freedom to choose the highest: every reading is tried, the best one wins.
// Tiles: 0-8 dots 1-9, 9-17 bamboo 1-9, 18-26 characters 1-9, 27-30 winds E S W N, 31 red, 32 green, 33 white.

const isH = t => t >= 27, suitOf = t => (t < 27 ? Math.floor(t / 9) : 3), rankOf = t => (t < 27 ? (t % 9) + 1 : 0), isTerm = t => t < 27 && (t % 9 === 0 || t % 9 === 8);
const REV = new Set([0, 1, 2, 3, 4, 7, 8, 10, 12, 13, 14, 16, 17, 33]), GREEN = new Set([10, 11, 12, 14, 16, 32]);
const PERMS = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];                        // which suit takes 1-4-7, 2-5-8, 3-6-9
const knittedOf = perm => { const t = []; for (let s = 0; s < 3; s++) for (let k = 0; k < 3; k++) t.push(s * 9 + perm[s] + 3 * k); return t; };
const ORPHANS = [0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33];
const countsOf = tiles => { const c = new Array(34).fill(0); tiles.forEach(t => c[t]++); return c; };

// ---- every way to cut tiles into sets -------------------------------------------------------------------------------
function setsOf(counts, need) {
  const out = [], cur = [];
  (function rec() {
    let i = 0; while (i < 34 && counts[i] === 0) i++;
    if (i === 34) { if (cur.length === need) out.push(cur.slice()); return; }
    if (cur.length >= need) return;
    if (counts[i] >= 3) { counts[i] -= 3; cur.push({ k: 'p', t: i }); rec(); cur.pop(); counts[i] += 3; }
    if (i < 27 && i % 9 <= 6 && counts[i + 1] > 0 && counts[i + 2] > 0) { counts[i]--; counts[i + 1]--; counts[i + 2]--; cur.push({ k: 'c', t: i }); rec(); cur.pop(); counts[i]++; counts[i + 1]++; counts[i + 2]++; }
  })();
  return out;
}
const meldSet = m => ({ k: m.type === 'chow' ? 'c' : m.type === 'kong' ? 'k' : 'p', t: m.tile, meld: true, conc: m.type === 'kong' && !!m.concealed });

// the readings of a hand, before the winning tile is placed: { kind, sets, pair, ... }
function readings(melds, counts) {
  const out = [], need = 4 - melds.length, ms = melds.map(meldSet), total = counts.reduce((a, b) => a + b, 0);
  if (total !== 14 - 3 * melds.length) return out;
  for (let p = 0; p < 34; p++) if (counts[p] >= 2) { counts[p] -= 2; for (const hs of setsOf(counts, need)) out.push({ kind: 'regular', sets: ms.concat(hs.map(s => ({ ...s, conc: true }))), pair: p }); counts[p] += 2; }
  // Knitted Straight: nine knitted tiles, then one set and a pair (or just the pair when a set is melded)
  if (melds.length <= 1) for (const perm of PERMS) {
    const kt = knittedOf(perm); if (!kt.every(t => counts[t] > 0)) continue; kt.forEach(t => counts[t]--);
    if (melds.length === 0) { for (let p = 0; p < 34; p++) if (counts[p] >= 2) { counts[p] -= 2; for (const hs of setsOf(counts, 1)) out.push({ kind: 'knitted', perm, sets: hs.map(s => ({ ...s, conc: true })), pair: p }); counts[p] += 2; } }
    else if (counts.reduce((a, b) => a + b, 0) === 2) { const p = counts.findIndex(c => c === 2); if (p >= 0) out.push({ kind: 'knitted', perm, sets: ms.slice(), pair: p }); }
    kt.forEach(t => counts[t]++);
  }
  if (melds.length === 0) {
    const all = counts.every(c => c % 2 === 0) && counts.reduce((a, b) => a + b, 0) === 14;
    if (all) { out.push({ kind: 'sevenPairs' }); const ts = counts.map((c, t) => (c ? t : -1)).filter(t => t >= 0); if (ts.length === 7 && counts.every(c => c === 0 || c === 2) && ts.every(t => t < 27 && suitOf(t) === suitOf(ts[0])) && ts[6] - ts[0] === 6) out.push({ kind: 'sevenShifted' }); }
    if (ORPHANS.every(t => counts[t] >= 1) && ORPHANS.some(t => counts[t] === 2) && counts.reduce((a, b) => a + b, 0) === 14) out.push({ kind: 'thirteenOrphans' });
    if (counts.every(c => c <= 1)) {
      const hon = counts.slice(27).filter(c => c).length, suitTiles = []; for (let t = 0; t < 27; t++) if (counts[t]) suitTiles.push(t);
      for (const perm of PERMS) { const kt = new Set(knittedOf(perm)); if (!suitTiles.every(t => kt.has(t))) continue; if (hon === 7 && suitTiles.length === 7) out.push({ kind: 'greater', perm }); else if (hon <= 6) out.push({ kind: 'lesser', perm }); break; }
    }
  }
  return out;
}
const isNineGates = (melds, counts, win) => { if (melds.length) return false; const c = counts.slice(); c[win]--; const s = Math.floor(win / 9); if (win >= 27) return false; const want = [3, 1, 1, 1, 1, 1, 1, 1, 3]; return want.every((n, i) => c[s * 9 + i] === n) && c.reduce((a, b) => a + b, 0) === 13; };

// ---- waits ----------------------------------------------------------------------------------------------------------
// the tiles that would complete the hand formally (a wait fan is only valid when the hand waits for one tile)
function formalWaits(melds, counts, win) {
  const c = counts.slice(); c[win]--; const held = c.slice(); melds.forEach(m => { if (m.type === 'kong') held[m.tile] += 4; else if (m.type === 'pung') held[m.tile] += 3; else for (let i = 0; i < 3; i++) held[m.tile + i]++; });
  const w = [];
  for (let t = 0; t < 34; t++) { if (held[t] >= 4) continue; c[t]++; if (readings(melds, c).length) w.push(t); c[t]--; }
  return w;
}
function placements(rd, win) {   // where the winning tile may sit in a reading: the pair, a hand set, or the knitted straight
  if (rd.kind === 'regular' || rd.kind === 'knitted') {
    const out = [], seen = new Set();
    if (rd.pair === win) out.push({ where: 'pair' });
    rd.sets.forEach((s, i) => { if (s.meld) return; const has = s.k === 'p' ? s.t === win : (win >= s.t && win <= s.t + 2); const key = s.k + s.t; if (has && !seen.has(key)) { seen.add(key); out.push({ where: 'set', i }); } });
    if (rd.kind === 'knitted' && knittedOf(rd.perm).includes(win)) out.push({ where: 'knitted' });
    return out;
  }
  return [{ where: 'whole' }];
}
const roleOf = (rd, pl, win) => { if (pl.where === 'pair') return 'single'; if (pl.where !== 'set') return 'none'; const s = rd.sets[pl.i]; if (s.k !== 'c') return 'none'; const pos = win - s.t; if (pos === 1) return 'closed'; if ((rankOf(s.t) === 1 && pos === 2) || (rankOf(s.t) === 7 && pos === 0)) return 'edge'; return 'none'; };

// ---- Account-Once: can these set-comparing fans all stand? ----------------------------------------------------------
// The green book: find the primary fan (the highest), then add lesser fans. So the fans are taken from the highest points down; every fan after
// the first must bring at least one new set (Non-Separation: the same sets cannot be regrouped), and one kind of fan may not use the same set
// twice (Non-Identical). Fans of equal points may come in any order.
function legalCombos(list) {
  const n = list.length; if (n <= 1) return true; const used = new Set(), perFan = {}, placed = new Array(n).fill(false);
  const go = k => {
    if (k === n) return true;
    let top = -1; for (let i = 0; i < n; i++) if (!placed[i] && list[i].pts > top) top = list[i].pts;
    for (let i = 0; i < n; i++) {
      if (placed[i] || list[i].pts !== top) continue; const it = list[i], fresh = it.uses.filter(s => !used.has(s)), fs = perFan[it.id] || new Set();
      if (used.size > 0 && fresh.length === 0) continue;
      if (it.uses.some(s => fs.has(s))) continue;
      placed[i] = true; fresh.forEach(s => used.add(s)); const had = perFan[it.id]; perFan[it.id] = new Set([...fs, ...it.uses]);
      if (go(k + 1)) return true;
      placed[i] = false; fresh.forEach(s => used.delete(s)); perFan[it.id] = had;
    }
    return false;
  };
  return go(0);
}

// ---- the fans one reading can claim ------------------------------------------------------------------------------
function tileFans(T, add) {
  const nums = T.filter(t => t < 27), hon = T.some(isH), suits = new Set(nums.map(suitOf));
  if (!hon) add('NoHonors'); if (T.every(t => t < 27 && rankOf(t) >= 2 && rankOf(t) <= 8)) add('AllSimples');
  if (!hon && suits.size === 1) add('FullFlush'); if (hon && suits.size === 1) add('HalfFlush'); if (suits.size === 2) add('OneVoidedSuit');
  if (T.every(isTerm)) add('AllTerminals'); if (T.every(isH)) add('AllHonors'); if (T.every(t => isTerm(t) || isH(t))) add('AllTerminalsAndHonors');
  if (T.every(t => t < 27 && rankOf(t) >= 7)) add('UpperTiles'); if (T.every(t => t < 27 && rankOf(t) >= 4 && rankOf(t) <= 6)) add('MiddleTiles'); if (T.every(t => t < 27 && rankOf(t) <= 3)) add('LowerTiles');
  if (T.every(t => t < 27 && rankOf(t) >= 6)) add('UpperFour'); if (T.every(t => t < 27 && rankOf(t) <= 4)) add('LowerFour');
  if (T.every(t => REV.has(t))) add('ReversibleTiles'); if (T.every(t => GREEN.has(t))) add('AllGreen');
}
function candidates(rd, ctx) {
  const items = [], add = (id, uses) => { if (R.isOff && R.isOff(id)) return; items.push({ id, pts: R.BY[id].pts, uses: uses || null }); };
  const { melds, win, selfDrawn, flags, roundWind, seatWind } = ctx, noMelded = melds.every(m => m.type === 'kong' && m.concealed);
  // the flags the host gives
  if (selfDrawn) add('SelfDrawn'); if (flags.lastTile) add('LastTile'); if (flags.lastTileDraw) add('LastTileDraw'); if (flags.lastTileClaim) add('LastTileClaim'); if (flags.outWithReplacement) add('OutWithReplacementTile'); if (flags.robbingKong) add('RobbingTheKong');
  if (noMelded) add(selfDrawn ? 'FullyConcealedHand' : 'ConcealedHand');
  const hog = counts => { for (let t = 0; t < 27; t++) if (counts[t] === 4) add('TileHog'); };   // Tile Hog: "all four of a single suit tile" (MCR 2021, fan 64), so honors never count
  if (rd.kind === 'thirteenOrphans') { add('ThirteenOrphans'); return items; }
  if (rd.kind === 'greater' || rd.kind === 'lesser') { add(rd.kind === 'greater' ? 'GreaterHonorsKnitted' : 'LesserHonorsKnitted'); if (rd.kind === 'lesser' && knittedOf(rd.perm).every(t => ctx.counts[t] > 0)) add('KnittedStraight'); return items; }
  if (rd.kind === 'sevenPairs' || rd.kind === 'sevenShifted') {
    const T = []; ctx.counts.forEach((c, t) => { for (let i = 0; i < c; i++) T.push(t); });
    add(rd.kind === 'sevenPairs' ? 'SevenPairs' : 'SevenShiftedPairs'); tileFans(T, add); if (!T.every(t => GREEN.has(t))) hog(ctx.counts);   // All Green as Seven Pairs always holds four of one tile: no Tile Hog
    return items;   // no All Types: it needs four sets and a pair
  }
  // a standard hand (or one with a knitted straight)
  const sets = rd.sets, T = [], rawCounts = new Array(34).fill(0);
  sets.forEach(s => { const tl = s.k === 'c' ? [s.t, s.t + 1, s.t + 2] : [s.t, s.t, s.t]; tl.forEach(t => T.push(t)); if (s.k !== 'k') tl.forEach(t => rawCounts[t]++); });
  T.push(rd.pair, rd.pair); rawCounts[rd.pair] += 2; if (rd.kind === 'knitted') knittedOf(rd.perm).forEach(t => { T.push(t); rawCounts[t]++; });
  tileFans(T, add); hog(rawCounts);
  const ch = sets.map((s, i) => ({ i, s })).filter(x => x.s.k === 'c').map(x => ({ i: x.i, su: suitOf(x.s.t), r: rankOf(x.s.t) }));
  const pu = sets.map((s, i) => ({ i, s })).filter(x => x.s.k !== 'c').map(x => ({ i: x.i, t: x.s.t, s: x.s }));
  const numP = pu.filter(p => p.t < 27).map(p => ({ i: p.i, su: suitOf(p.t), r: rankOf(p.t) })), allKnit = rd.kind === 'knitted';
  if (rd.kind === 'knitted') { add('KnittedStraight'); }
  if (isNineGates(melds, ctx.counts, win)) add('NineGates');
  // sets of one kind
  if (sets.length === 4 && ch.length === 4 && rd.pair < 27) add('AllChows'); if (allKnit && ch.length === 1 && T.every(t => t < 27)) add('AllChows');
  if (sets.length === 4 && pu.length === 4) { add('AllPungs'); if (T.every(t => t < 27 && rankOf(t) % 2 === 0)) add('AllEvenPungs'); }
  if (sets.length === 4 && sets.every(s => s.k === 'c' ? (rankOf(s.t) === 1 || rankOf(s.t) === 7) : (isTerm(s.t) || isH(s.t))) && (isTerm(rd.pair) || isH(rd.pair))) add('OutsideHand');
  if (sets.length === 4 && sets.every(s => s.k === 'c' ? (rankOf(s.t) >= 3 && rankOf(s.t) <= 5) : (s.t < 27 && rankOf(s.t) === 5)) && rd.pair < 27 && rankOf(rd.pair) === 5) add('AllFives');
  if (sets.length === 4) { const ty = s => (s.k === 'c' ? suitOf(s.t) : s.t >= 31 ? 4 : s.t >= 27 ? 3 : suitOf(s.t)), parts = sets.map(ty); parts.push(rd.pair >= 31 ? 4 : rd.pair >= 27 ? 3 : suitOf(rd.pair)); if (new Set(parts).size === 5) add('AllTypes'); }
  // Knitted Straight stands for the three suits, so All Types needs the one remaining set and the pair to be a wind and a dragon
  if (allKnit && sets.length === 1 && sets[0].k !== 'c' && sets[0].t >= 27 && rd.pair >= 27 && (sets[0].t >= 31) !== (rd.pair >= 31)) add('AllTypes');
  // honour sets
  const dragons = pu.filter(p => p.t >= 31), winds = pu.filter(p => p.t >= 27 && p.t <= 30);
  if (dragons.length === 3) add('BigThreeDragons'); if (dragons.length === 2) { if (rd.pair >= 31) add('LittleThreeDragons'); add('TwoDragonPungs'); } dragons.forEach(() => add('DragonPung'));
  if (winds.length === 4) add('BigFourWinds'); if (winds.length === 3 && rd.pair >= 27 && rd.pair <= 30) add('LittleFourWinds'); if (winds.length >= 3) add('BigThreeWinds');
  if (pu.some(p => p.t === 27 + seatWind)) add('SeatWind'); if (pu.some(p => p.t === 27 + roundWind)) add('PrevalentWind');
  // concealment and kongs
  const conc = sets.filter(s => s.k !== 'c' && s.conc), ncp = conc.length - (!selfDrawn && ctx.placed && sets[ctx.placed.i] && sets[ctx.placed.i].k === 'p' && sets[ctx.placed.i].conc ? 1 : 0);
  const nConc = Math.max(0, ncp); if (nConc >= 2) add('TwoConcealedPungs'); if (nConc >= 3) add('ThreeConcealedPungs'); if (nConc >= 4) add('FourConcealedPungs');
  const kc = sets.filter(s => s.k === 'k' && s.conc).length, km = sets.filter(s => s.k === 'k' && !s.conc).length;
  for (let i = 0; i < kc; i++) add('ConcealedKong'); for (let i = 0; i < km; i++) add('MeldedKong'); if (kc >= 2) add('TwoConcealedKongs'); if (km >= 2) add('TwoMeldedKongs'); if (kc >= 1 && km >= 1) add('MeldedAndConcealedKong'); if (kc + km >= 3) add('ThreeKongs'); if (kc + km === 4) add('FourKongs');
  if (melds.length === 4 && melds.every(m => !(m.type === 'kong' && m.concealed)) && !selfDrawn) add('MeldedHand');
  // fans made by comparing chows
  const same = (a, b) => a.su === b.su && a.r === b.r;
  for (let a = 0; a < ch.length; a++) for (let b = a + 1; b < ch.length; b++) { const x = ch[a], y = ch[b], u = [x.i, y.i];
    if (same(x, y)) add('PureDoubleChow', u); else if (x.r === y.r) add('MixedDoubleChow', u); else if (x.su === y.su && Math.abs(x.r - y.r) === 3) add('ShortStraight', u); else if (x.su === y.su && Math.min(x.r, y.r) === 1 && Math.max(x.r, y.r) === 7) add('TwoTerminalChows', u); }
  for (let a = 0; a < ch.length; a++) for (let b = a + 1; b < ch.length; b++) for (let c = b + 1; c < ch.length; c++) { const g = [ch[a], ch[b], ch[c]], u = g.map(x => x.i), rs = g.map(x => x.r).sort((p, q) => p - q), sus = new Set(g.map(x => x.su)).size;
    if (sus === 1 && rs[0] === 1 && rs[1] === 4 && rs[2] === 7) add('PureStraight', u); if (sus === 3 && rs[0] === 1 && rs[1] === 4 && rs[2] === 7) add('MixedStraight', u);
    if (sus === 1 && ((rs[1] - rs[0] === 1 && rs[2] - rs[1] === 1) || (rs[1] - rs[0] === 2 && rs[2] - rs[1] === 2))) add('PureShiftedChows', u);
    if (sus === 3 && rs[1] - rs[0] === 1 && rs[2] - rs[1] === 1) add('MixedShiftedChows', u); if (sus === 1 && rs[0] === rs[1] && rs[1] === rs[2]) add('PureTripleChow', u); if (sus === 3 && rs[0] === rs[1] && rs[1] === rs[2]) add('MixedTripleChow', u); }
  if (ch.length === 4) { const u = ch.map(x => x.i), rs = ch.map(x => x.r).sort((p, q) => p - q), sus = new Set(ch.map(x => x.su)).size;
    if (sus === 1 && rs.every(r => r === rs[0])) add('QuadrupleChow', u);
    if (sus === 1 && ((rs[1] - rs[0] === 1 && rs[2] - rs[1] === 1 && rs[3] - rs[2] === 1) || (rs[1] - rs[0] === 2 && rs[2] - rs[1] === 2 && rs[3] - rs[2] === 2))) add('FourShiftedChows', u);
    if (rd.pair < 27 && rankOf(rd.pair) === 5) { const ps = suitOf(rd.pair);
      if (ch.every(x => x.su === ps) && rs[0] === 1 && rs[1] === 1 && rs[2] === 7 && rs[3] === 7) add('PureTerminalChows', u);
      const others = [0, 1, 2].filter(s => s !== ps); if (others.every(s => ch.some(x => x.su === s && x.r === 1) && ch.some(x => x.su === s && x.r === 7)) && ch.filter(x => x.su !== ps).length === 4) add('ThreeSuitedTerminalChows', u); } }
  // fans made by comparing pungs
  for (let a = 0; a < numP.length; a++) for (let b = a + 1; b < numP.length; b++) if (numP[a].r === numP[b].r && numP[a].su !== numP[b].su) add('DoublePung', [numP[a].i, numP[b].i]);
  for (let a = 0; a < numP.length; a++) for (let b = a + 1; b < numP.length; b++) for (let c = b + 1; c < numP.length; c++) { const g = [numP[a], numP[b], numP[c]], u = g.map(x => x.i), rs = g.map(x => x.r).sort((p, q) => p - q), sus = new Set(g.map(x => x.su)).size;
    if (sus === 3 && rs[0] === rs[1] && rs[1] === rs[2]) add('TriplePung', u); if (sus === 1 && rs[1] - rs[0] === 1 && rs[2] - rs[1] === 1) add('PureShiftedPungs', u); if (sus === 3 && rs[1] - rs[0] === 1 && rs[2] - rs[1] === 1) add('MixedShiftedPungs', u); }
  if (numP.length === 4 && new Set(numP.map(x => x.su)).size === 1) { const rs = numP.map(x => x.r).sort((p, q) => p - q); if (rs[1] - rs[0] === 1 && rs[2] - rs[1] === 1 && rs[3] - rs[2] === 1) add('FourPureShiftedPungs', numP.map(x => x.i)); }
  // wait fans (decided by the caller, which knows the whole hand)
  if (ctx.role) add(ctx.role === 'single' ? 'SingleWait' : ctx.role === 'edge' ? 'EdgeWait' : 'ClosedWait');
  ctx._pungs = pu; return items;
}

// ---- the best combination in one reading ---------------------------------------------------------------------------
function thCount(rd, sel, ctx) {   // Pung of Terminals or Honors: each pung or kong of ones, nines or winds that no chosen fan already counts
  if (!ctx._pungs) return 0; const a = R.analyze(sel); if (a.locked.PungOfTerminalsOrHonors) return 0;
  const has = id => (sel[id] || 0) > 0; let n = 0;
  for (const p of ctx._pungs) { const t = p.t; if (!(isTerm(t) || (t >= 27 && t <= 30))) continue;
    if (has('SeatWind') && t === 27 + ctx.seatWind) continue; if (has('PrevalentWind') && t === 27 + ctx.roundWind) continue; if (has('BigThreeWinds') && t >= 27 && t <= 30) continue; n++; }
  return Math.min(n, a.max.PungOfTerminalsOrHonors);
}
function bestOf(rd, items, ctx) {
  items.sort((a, b) => b.pts - a.pts || (a.id < b.id ? -1 : 1));
  // identical units of one fan are taken in order, so the search does not try the same choice twice
  const prevSame = items.map((it, i) => { for (let j = i - 1; j >= 0; j--) if (items[j].id === it.id && !it.uses && !items[j].uses) return j; return -1; });
  const suffix = new Array(items.length + 1).fill(0); for (let i = items.length - 1; i >= 0; i--) suffix[i] = suffix[i + 1] + items[i].pts;
  const sel = {}, chosen = new Array(items.length).fill(false); let best = { val: -1, picks: [], th: 0 }; const combos = [];
  const thAvail = (ctx._pungs || []).filter(p => isTerm(p.t) || (p.t >= 27 && p.t <= 30)).length;
  (function rec(k, cur) {
    if (cur + suffix[k] + thAvail <= best.val) return;
    if (k === items.length) { const th = thCount(rd, sel, ctx), v = cur + th; if (v > best.val) best = { val: v, picks: items.filter((_, i) => chosen[i]), th }; return; }
    const it = items[k];
    if (prevSame[k] < 0 || chosen[prevSame[k]]) {
      const n = sel[it.id] || 0, a = R.analyze(sel);
      if (!(n === 0 && a.locked[it.id]) && n + 1 <= a.max[it.id] && (!it.uses || legalCombos(combos.concat([it])))) {
        sel[it.id] = n + 1; chosen[k] = true; if (it.uses) combos.push(it);
        rec(k + 1, cur + it.pts);
        if (it.uses) combos.pop(); chosen[k] = false; if (n) sel[it.id] = n; else delete sel[it.id];
      }
    }
    rec(k + 1, cur);
  })(0, 0);
  return best;
}

// ---- the whole hand -------------------------------------------------------------------------------------------------
// input: { melds: [{type:'chow'|'pung'|'kong', tile (a chow's lowest tile), concealed (kongs)}], hand: [tiles, winning tile included], win,
//          selfDrawn, flowers, roundWind (0 E..3 N), seatWind, flags: {lastTile, lastTileDraw, lastTileClaim, outWithReplacement, robbingKong}, minPoint }
function score(inp, all) {
  const melds = inp.melds || [], hand = inp.hand, win = inp.win, selfDrawn = !!inp.selfDrawn, flags = inp.flags || {}, roundWind = inp.roundWind | 0, seatWind = inp.seatWind | 0;
  const counts = countsOf(hand); if (!hand.includes(win)) return { valid: false, reason: 'The winning tile is not among the tiles' };
  const held = counts.slice(); melds.forEach(m => { if (m.type === 'kong') held[m.tile] += 4; else if (m.type === 'pung') held[m.tile] += 3; else for (let i = 0; i < 3; i++) held[m.tile + i]++; });
  if (held.some(c => c > 4)) return { valid: false, reason: 'More than four of one tile' };
  const rds = readings(melds, counts.slice()); if (!rds.length) return { valid: false, reason: 'These tiles do not make a winning hand' };
  const W = formalWaits(melds, counts, win), roleSet = new Set();
  for (const rd of rds) for (const pl of placements(rd, win)) { const r = roleOf(rd, pl, win); if (r === 'single' || r === 'edge' || r === 'closed') roleSet.add(r); }
  const waitOk = W.length === 1 && roleSet.size <= 1; let best = null, tried = 0; const each = [];
  for (const rd of rds) for (const pl of placements(rd, win)) {
    const role = waitOk && (rd.kind === 'regular' || rd.kind === 'knitted') ? roleOf(rd, pl, win) : 'none';
    const ctx = { melds, win, selfDrawn, flags, roundWind, seatWind, counts, placed: pl.where === 'set' ? pl : null, role: role === 'none' ? null : role };
    const items = candidates(rd, ctx), b = bestOf(rd, items, ctx); tried++;
    let picks = b.picks.map(p => p.id), th = b.th;
    if (!picks.length && !th) picks = ['ChickenHand'];
    const pattern = picks.length === 1 && picks[0] === 'ChickenHand' ? 8 : b.val;
    each.push({ pattern, picks, th, rd, pl }); if (!best || pattern > best.pattern) best = { pattern, picks, th, rd, pl };
  }
  if (all) return each.map(b => { const tally = {}; b.picks.forEach(id => { tally[id] = (tally[id] || 0) + 1; }); if (b.th) tally.PungOfTerminalsOrHonors = b.th; return { reading: b.rd.kind, pattern: b.pattern, fans: tally, sets: b.rd.sets ? b.rd.sets.map(s => (s.k === 'c' ? 'chow ' : s.k === 'k' ? 'kong ' : 'pung ') + s.t).join(', ') + ', pair ' + b.rd.pair : b.rd.kind }; });
  const tally = {}; best.picks.forEach(id => { tally[id] = (tally[id] || 0) + 1; }); if (best.th) tally.PungOfTerminalsOrHonors = best.th;
  const fans = Object.keys(tally).map(id => ({ id, name: R.BY[id].name, count: tally[id], pts: R.BY[id].pts * tally[id] })).sort((a, b) => b.pts - a.pts);
  const flowers = Math.max(0, Math.min(8, inp.flowers | 0)), minPoint = inp.minPoint | 0, meets = best.pattern >= minPoint;
  const showSet = s => (s.k === 'c' ? 'chow' : s.k === 'k' ? 'kong' : 'pung') + ' ' + s.t;
  return { valid: true, fans, pattern: best.pattern, flowers, total: meets ? best.pattern + flowers : 0, meetsMinimum: meets, minPoint, reading: best.rd.kind, tried, waits: W,
           detail: best.rd.sets ? { sets: best.rd.sets.map(showSet), pair: best.rd.pair, win: best.pl.where } : { win: best.pl.where } };
}
const selection = res => Object.fromEntries(res.fans.map(f => [f.id, f.count]));

return {score:score,selection:selection,readings:readings};
})(MR);
/* ---------- Pick Tiles: the window ---------- */
// Riichi (WRC 2025): what the tiles say. Tiles 0-8 dots, 9-17 bamboo, 18-26 characters, 27-30 E S W N, 31 red, 32 green, 33 white dragon.
// inp: { hand: concealed tiles (winning tile included), melds: [{type:'chi'|'pong'|'kong', tile, concealed}], win, by:'tsumo'|'ron', seat 0-3, round 0-3,
//        dora: [indicators], ura: [indicators], aka: red fives held }
// out: the best reading { yaku: [ids], yk, han, fu, open, dora, ura, aka, points (basic) } or null when the tiles are not a winning hand
var RIIT = (function () {
  function num(t) { return t < 27 ? t % 9 : -1; }
  function suit(t) { return t < 27 ? Math.floor(t / 9) : 3; }
  function term(t) { return t < 27 && (t % 9 === 0 || t % 9 === 8); }
  function honor(t) { return t >= 27; }
  function yao(t) { return term(t) || honor(t); }
  var GREEN = [10, 11, 12, 14, 16, 32];
  function doraOf(ind) { if (ind < 27) return ind - ind % 9 + (ind % 9 + 1) % 9; if (ind <= 30) return 27 + (ind - 27 + 1) % 4; return ind === 33 ? 32 : ind === 32 ? 31 : 33; }
  function counts(a) { var c = new Array(34).fill(0); a.forEach(function (t) { c[t]++; }); return c; }
  // all ways to split counts into sets (each: {t:'s'|'p', tile})
  function splits(c, i, acc, out) {
    while (i < 34 && !c[i]) i++;
    if (i >= 34) { out.push(acc.slice()); return; }
    if (c[i] >= 3) { c[i] -= 3; acc.push({ t: 'p', tile: i }); splits(c, i, acc, out); acc.pop(); c[i] += 3; }
    if (i < 27 && i % 9 <= 6 && c[i + 1] && c[i + 2]) { c[i]--; c[i + 1]--; c[i + 2]--; acc.push({ t: 's', tile: i }); splits(c, i, acc, out); acc.pop(); c[i]++; c[i + 1]++; c[i + 2]++; }
  }
  function readings(hand) {
    var c = counts(hand), out = [];
    for (var p = 0; p < 34; p++) if (c[p] >= 2) { c[p] -= 2; var o = []; splits(c, 0, [], o); o.forEach(function (sets) { out.push({ pair: p, sets: sets }); }); c[p] += 2; }
    return out;
  }
  function basic(han, fu, yk) { if (yk) return 8000 * yk; if (han >= 13) return 8000; if (han >= 11) return 6000; if (han >= 8) return 4000; if (han >= 6) return 3000; if (han >= 5) return 2000; var b = fu * Math.pow(2, han + 2); return b >= 1920 ? 2000 : b; }
  var HAN = { tsumo: [1, 0], pinfu: [1, 0], iipeikou: [1, 0], tanyao: [1, 1], haku: [1, 1], hatsu: [1, 1], chun: [1, 1], seat: [1, 1], round: [1, 1], chiitoi: [2, 0], sanshoku: [2, 1], ittsu: [2, 1], chanta: [2, 1], toitoi: [2, 2], sanankou: [2, 2], doukou: [2, 2], sankantsu: [2, 2], shousangen: [2, 2], honroutou: [2, 2], ryanpeikou: [3, 0], junchan: [3, 2], honitsu: [3, 2], chinitsu: [6, 5] };
  function analyze(inp) {
    var melds = inp.melds || [], hand = inp.hand || [], need = 14 - 3 * melds.length;
    if (hand.length !== need || inp.win == null || hand.indexOf(inp.win) < 0) return null;
    var open = melds.some(function (m) { return !(m.type === 'kong' && m.concealed); }), tsumo = inp.by === 'tsumo', seatW = 27 + inp.seat, roundW = 27 + inp.round;
    var all = hand.slice(); melds.forEach(function (m) { if (m.type === 'chi') all.push(m.tile, m.tile + 1, m.tile + 2); else for (var k = 0; k < (m.type === 'kong' ? 4 : 3); k++) all.push(m.tile); });
    var cAll = counts(all), shape14 = hand.slice(); melds.forEach(function (m) { if (m.type === 'chi') shape14.push(m.tile, m.tile + 1, m.tile + 2); else shape14.push(m.tile, m.tile, m.tile); });
    var cand = [];
    // whole-hand yaku that do not depend on the reading
    function common(yk, ya) {
      var suits = {}, hon = false; all.forEach(function (t) { if (honor(t)) hon = true; else suits[suit(t)] = 1; });
      var ns = Object.keys(suits).length;
      if (all.every(honor)) yk.push('tsuuiisou');
      else if (all.every(term)) yk.push('chinroutou');
      if (all.every(function (t) { return GREEN.indexOf(t) >= 0; })) yk.push('ryuuiisou');
      if (all.every(function (t) { return !yao(t); })) ya.push('tanyao');
      if (ns === 1 && !hon) ya.push('chinitsu'); else if (ns === 1 && hon) ya.push('honitsu');
      if (all.every(yao) && !all.every(honor) && !all.every(term)) ya.push('honroutou');
      if (tsumo && !open) ya.push('tsumo');
    }
    // seven pairs and thirteen orphans (closed hands only)
    if (!melds.length) {
      var c = counts(hand), pairs = c.filter(function (x) { return x === 2; }).length;
      if (pairs === 7) { var yk = [], ya = ['chiitoi']; common(yk, ya); if (yk.indexOf('ryuuiisou') >= 0) yk.splice(yk.indexOf('ryuuiisou'), 1); cand.push({ yk: yk.filter(function (x) { return x === 'tsuuiisou'; }), ya: ya, fu: 25, open: false }); }
      var OR = [0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33];
      if (OR.every(function (t) { return c[t] >= 1; }) && OR.reduce(function (s, t) { return s + c[t]; }, 0) === 14) cand.push({ yk: ['kokushi'], ya: [], fu: 30, open: false });
    }
    // four sets and a pair: every reading, and every place the winning tile can sit in it
    readings(hand).forEach(function (rd) {
      var groups = rd.sets.map(function (s) { return { t: s.t, tile: s.tile, closed: true, kan: false }; });
      melds.forEach(function (m) { groups.push({ t: m.type === 'chi' ? 's' : 'p', tile: m.tile, closed: m.type === 'kong' && !!m.concealed, kan: m.type === 'kong', meld: true }); });
      var places = [];
      if (rd.pair === inp.win) places.push({ g: -1, wait: 'tanki' });
      groups.forEach(function (g, gi) {
        if (g.meld) return;
        if (g.t === 'p' && g.tile === inp.win) places.push({ g: gi, wait: 'shanpon' });
        if (g.t === 's' && inp.win >= g.tile && inp.win <= g.tile + 2) {
          var pos = inp.win - g.tile, n = num(g.tile), w = pos === 1 ? 'kanchan' : (pos === 2 && n === 0) || (pos === 0 && n === 6) ? 'penchan' : 'ryanmen';
          places.push({ g: gi, wait: w });
        }
      });
      places.forEach(function (pl) {
        var G = groups.map(function (g, gi) { return { t: g.t, tile: g.tile, kan: g.kan, closed: g.closed && !(gi === pl.g && g.t === 'p' && !tsumo) }; });
        var yk = [], ya = [];
        common(yk, ya);
        var seqs = G.filter(function (g) { return g.t === 's'; }), trips = G.filter(function (g) { return g.t === 'p'; });
        var ank = trips.filter(function (g) { return g.closed; }).length, kans = G.filter(function (g) { return g.kan; }).length;
        var dragT = trips.filter(function (g) { return g.tile >= 31; }).length, windT = trips.filter(function (g) { return g.tile >= 27 && g.tile <= 30; }).length;
        if (ank === 4) yk.push('suuankou');
        if (dragT === 3) yk.push('daisangen');
        if (windT === 4) yk.push('daisuushii'); else if (windT === 3 && rd.pair >= 27 && rd.pair <= 30) yk.push('shousuushii');
        if (kans === 4) yk.push('suukantsu');
        if (!open && !melds.length) {
          var cc = counts(hand), s0 = suit(hand[0]), one = hand.every(function (t) { return t < 27 && suit(t) === s0; });
          if (one) { var b = s0 * 9, base = [3, 1, 1, 1, 1, 1, 1, 1, 3], ok = true, extra = 0; for (var k = 0; k < 9; k++) { var d = cc[b + k] - base[k]; if (d < 0) ok = false; extra += d; } if (ok && extra === 1) yk.push('chuuren'); }
        }
        // the yaku of this reading
        var pairYak = rd.pair >= 31 || rd.pair === seatW || rd.pair === roundW;
        if (!open && seqs.length === 4 && !pairYak && pl.wait === 'ryanmen') ya.push('pinfu');
        if (!open) { var key = {}, dup = 0; seqs.forEach(function (g) { key[g.tile] = (key[g.tile] || 0) + 1; }); Object.keys(key).forEach(function (k) { if (key[k] >= 2) dup += key[k] >= 4 ? 2 : 1; }); if (dup >= 2) ya.push('ryanpeikou'); else if (dup === 1) ya.push('iipeikou'); }
        trips.forEach(function (g) { if (g.tile === 33) ya.push('haku'); if (g.tile === 32) ya.push('hatsu'); if (g.tile === 31) ya.push('chun'); if (g.tile === seatW) ya.push('seat'); if (g.tile === roundW) ya.push('round'); });
        for (var n = 0; n < 7; n++) if ([0, 1, 2].every(function (s) { return seqs.some(function (g) { return g.tile === s * 9 + n; }); })) { ya.push('sanshoku'); break; }
        for (var s = 0; s < 3; s++) if ([0, 3, 6].every(function (k) { return seqs.some(function (g) { return g.tile === s * 9 + k; }); })) { ya.push('ittsu'); break; }
        for (var n2 = 0; n2 < 9; n2++) if ([0, 1, 2].every(function (s) { return trips.some(function (g) { return g.tile === s * 9 + n2; }); })) { ya.push('doukou'); break; }
        if (trips.length === 4) ya.push('toitoi');
        if (ank === 3) ya.push('sanankou');
        if (kans === 3) ya.push('sankantsu');
        if (dragT === 2 && rd.pair >= 31) ya.push('shousangen');
        var grpYao = G.every(function (g) { return g.t === 's' ? (num(g.tile) === 0 || num(g.tile) === 6) : yao(g.tile); }) && yao(rd.pair);
        if (grpYao && seqs.length) { if (all.some(honor)) ya.push('chanta'); else ya.push('junchan'); }
        // fu
        var fu = 20;
        if (ya.indexOf('pinfu') >= 0) fu = tsumo ? 20 : 30;
        else {
          if (!open && !tsumo) fu += 10;
          if (tsumo) fu += 2;
          trips.forEach(function (g) { var v = 2 * (yao(g.tile) ? 2 : 1) * (g.closed ? 2 : 1) * (g.kan ? 4 : 1); fu += v; });
          if (pairYak) fu += 2;   // a double wind pair is 2 fu too (WRC)
          if (pl.wait === 'kanchan' || pl.wait === 'penchan' || pl.wait === 'tanki') fu += 2;
          fu = Math.ceil(fu / 10) * 10;
          if (open && fu < 30) fu = 30;
        }
        cand.push({ yk: yk, ya: ya, fu: fu, open: open, wait: pl.wait });
      });
    });
    if (!cand.length) return null;
    // dora: the same for every reading
    var dora = 0, ura = 0;
    (inp.dora || []).forEach(function (i) { dora += cAll[doraOf(i)]; });
    (inp.ura || []).forEach(function (i) { ura += cAll[doraOf(i)]; });
    var aka = Math.max(0, +inp.aka || 0), extra = dora + ura + aka, best = null;
    cand.forEach(function (c) {
      var ya = c.ya.filter(function (x, i, a) { return a.indexOf(x) === i; });
      if (ya.indexOf('chinitsu') >= 0 || ya.indexOf('honitsu') >= 0) { /* fine */ }
      if (ya.indexOf('honroutou') >= 0) { ya = ya.filter(function (x) { return x !== 'chanta' && x !== 'junchan'; }); }
      var han = 0; ya.forEach(function (x) { han += HAN[x][c.open ? 1 : 0]; });
      var yk = c.yk.length, pts = basic(yk ? 0 : han + (han ? extra : 0) + (inp.riichi ? 1 : 0), c.fu, yk);
      var r = { yaku: yk ? c.yk.slice() : ya, yk: yk, han: han, fu: c.fu, open: c.open, wait: c.wait, points: pts };
      if (!best || pts > best.points || (pts === best.points && han > best.han)) best = r;
    });
    best.dora = dora; best.ura = ura; best.aka = aka;
    return best;
  }
  return { analyze: analyze, doraOf: doraOf };
})();
var MODES = [['hand', 'Hand tile'], ['chi', 'Chi'], ['pong', 'Pong'], ['kong', 'Kong'], ['concealed', 'Concealed Kong']];
// Riichi says pon and kan
var MODES_RII = [['hand', 'Hand tile'], ['chi', 'Chi'], ['pong', 'Pon'], ['kong', 'Kan'], ['concealed', 'Concealed Kan']];
var HINT_RII = { hand: 'Tap a tile to add it to the hand. A concealed set is just tiles in the hand: the tool finds the sets itself.', chi: 'A chi claimed from a discard. Tap the first tile of the chi: 1 to 7 of a suit.', pong: 'A pon claimed from a discard. Tap the tile.',
  kong: 'A kan: claimed from a discard, or a pon the fourth tile was added to. Tap the tile.', concealed: 'A concealed kan: all four tiles drawn by the player. It is declared, but stays concealed.' };
function modesNow() { return M && M.ctx.rii ? MODES_RII : MODES; }
// Riichi: which indicators the small palette under the hand fills now (the first group not complete, unless a slot was tapped)
function indTarget() { var mx = mIndMax(); if (M.ind === 'dora' && M.dora.length < mx) return 'dora'; if (M.ind === 'ura' && M.ctx.riichi && M.ura.length < mx) return 'ura'; return M.dora.length < mx ? 'dora' : (M.ctx.riichi && M.ura.length < mx ? 'ura' : null); }
var HINT = {
  hand: 'Tap a tile to add it to the hand. A concealed pong or chow is just tiles in the hand: the tool finds the sets itself.',
  chi: 'A chi claimed from a discard. Tap the first tile of the chi: 1 to 7 of a suit.',
  pong: 'A pong claimed from a discard. Tap the tile.',
  kong: 'A kong: claimed from a discard, or a pong the fourth tile was added to. Tap the tile.',
  concealed: 'A concealed kong: all four tiles drawn by the player. It is declared, but stays concealed.',
  dora: 'A dora indicator: the tile turned over on the dead wall (one, plus one for every kan). The dora is the next tile.',
  ura: 'An ura dora indicator: the tile under a dora indicator, turned over because the winner is in riichi.'
};
var SEATN = ['East', 'South', 'West', 'North'];
var FLN = ['Plum 1', 'Orchid 2', 'Chrysanthemum 3', 'Bamboo 4', 'Spring 1', 'Summer 2', 'Autumn 3', 'Winter 4'];
var COND = [['last', 'Last tile'], ['replacement', 'Replacement tile'], ['double', 'Double replacement'], ['robbing', 'Robbing a kong']];
var COND_HK = [['last', 'Last tile'], ['replacement', 'Kong replacement'], ['double', 'Double kong replacement'], ['robbing', 'Robbing the kong'], ['heaven', 'Blessing of Heaven'], ['earth', 'Blessing of Earth'], ['man', 'Blessing of Man']];
var COND_MCR = [['lastTile', 'Last of its kind'], ['lastTileDraw', 'Last tile of the wall'], ['lastTileClaim', 'Last discard of the game'], ['outWithReplacement', 'Replacement tile after a kong'], ['robbingKong', 'Robbing a Kong']];
function condList() {
  if (M && M.ctx && M.ctx.hk) { var z = M.ctx.by === 'zimo', dealer = M.ctx.seat === 0; return COND_HK.filter(function (c) { var k = c[0]; return k === 'last' || (z ? (k === 'replacement' || k === 'double' || (k === 'heaven' && dealer) || (k === 'man' && !dealer)) : (k === 'robbing' || (k === 'earth' && !dealer))); }); }
  if (!M || !M.ctx || !M.ctx.mcr) return COND; var zimo = M.ctx.by === 'zimo'; return COND_MCR.filter(function (c) { return zimo ? c[0] === 'lastTile' || c[0] === 'lastTileDraw' || c[0] === 'outWithReplacement' : c[0] === 'lastTile' || c[0] === 'lastTileClaim' || c[0] === 'robbingKong'; }); }
var M = null, tmUse = null, tmCancel = null, tmButtons = [];
function $t(id) { return document.getElementById(id); }
function tesc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function tUrl(i) { var m = window.TBT_TILE_IMG || {}; return m[i] || ''; }
function T(i, cls) { return '<i class="tm-t' + (cls ? ' ' + cls : '') + '" style="background-image:url(\'' + tUrl(i) + '\')" role="img" aria-label="' + (i < 34 ? E.tileName(i) : FLN[i - 34]) + '"></i>'; }
function mTiles(m) { return m.type === 'chi' ? [m.tile, m.tile + 1, m.tile + 2] : m.type === 'pong' ? [m.tile, m.tile, m.tile] : [m.tile, m.tile, m.tile, m.tile]; }
function mUsed() { var c = E.countsOf(M.hand); M.melds.forEach(function (m) { mTiles(m).forEach(function (t) { c[t]++; }); }); if (M.ctx.rii) M.dora.concat(M.ura).forEach(function (t) { c[t]++; }); if (M.ctx.p8 && M.jind != null && M.jind >= 0 && M.jind < 34) c[M.jind]++; return c; }
// Poin 108: the joker tile (the one after the indicator), or null while no tile indicator is picked
function p8J() { return M && M.ctx.p8 && M.jind != null && M.jind >= 0 && M.jind < 34 ? P8T.jokerOf(M.jind) : null; }
// the indicator is a flower: 34 + its flower id (-1 / -2 a red / black one kept by an earlier version). A red one makes the black flowers jokers, a black one the red.
function p8IndR() { return M.jind === -1 || (M.jind >= 38 && M.jind <= 41); }
function p8IndB() { return M.jind === -2 || (M.jind >= 34 && M.jind <= 37); }
// a flower of the joker colour held in the hand is a joker: it stands in for a hand tile
function p8FlJ(id) { return (p8IndR() && !p8Red(id)) || (p8IndB() && p8Red(id)); }
function p8FJ() { return M && M.ctx.p8 ? M.flowers.filter(p8FlJ).length : 0; }
// Riichi: one dora indicator, plus one for every kan at the table: the winner's own kans and the kans the other players made (okan)
function mOwnKans() { return M.melds.filter(function (m) { return m.type === 'kong'; }).length; }
function mIndMax() { return Math.min(5, 1 + mOwnKans() + (M.ctx && M.ctx.rii ? +M.okan || 0 : 0)); }
function mNeed() { return 14 - 3 * M.melds.length - p8FJ(); }
function mCan(t) {
  var u = mUsed(), tk = M.taken;   // tk: the copies the other winners of this hand already hold (the shared winning tile counts once)
  if (M.mode === 'hand') return M.hand.length < mNeed() && u[t] + tk[t] < 4;
  if (M.mode === 'dora') return M.dora.length < mIndMax() && u[t] < 4;
  if (M.mode === 'ura') return M.ura.length < mIndMax() && u[t] < 4;
  if (M.melds.length >= 4) return false;
  if (M.ctx.p8 && t === p8J()) return false;   // a joker never goes into a set claimed from a discard
  if (M.mode === 'chi') return t < 27 && t % 9 <= 6 && u[t] + tk[t] < 4 && u[t + 1] + tk[t + 1] < 4 && u[t + 2] + tk[t + 2] < 4;
  if (M.mode === 'pong') return u[t] + tk[t] <= 1;
  return u[t] + tk[t] === 0;
}
function takenText() {
  var parts = [], tk = M.taken, t; for (t = 0; t < 34; t++) if (tk[t] > 0) parts.push(E.tileName(t) + ' \u00d7' + tk[t]);
  if (!parts.length && M.shared === null && !M.takenF.length) return '';
  return (parts.length ? ' Already in the other winner\u2019s hand: ' + parts.join(', ') + '.' : '') + (M.shared !== null ? ' The winning tile is shared and counts once.' : '');
}
function mLabel(m) { if (M && M.ctx.rii) return m.type === 'chi' ? 'Chi' : m.type === 'pong' ? 'Pon' : m.concealed ? 'Concealed Kan' : 'Kan'; return m.type === 'chi' ? 'Chi' : m.type === 'pong' ? 'Pong' : m.concealed ? 'Concealed Kong' : 'Kong'; }
// what is kept on the hand: only numbers. h concealed tiles, m melds [c|p|k, tile, 1 if concealed], w winning tile, f flowers and seasons 0-7, c win conditions
function toData() {
  if (M.ctx.p8) return { h: M.hand.slice().sort(function (a, b) { return a - b; }), m: M.melds.map(function (m) { return [m.type === 'chi' ? 'c' : m.type === 'pong' ? 'p' : 'k', m.tile, m.concealed ? 1 : 0]; }), w: M.winF != null ? null : M.win, wf: M.winF != null ? M.winF : undefined, f: M.flowers.slice().sort(function (a, b) { return a - b; }), j: M.jind == null ? null : M.jind, fj: p8FJ() };
  if (M.ctx.rii) return { h: M.hand.slice().sort(function (a, b) { return a - b; }), m: M.melds.map(function (m) { return [m.type === 'chi' ? 'c' : m.type === 'pong' ? 'p' : 'k', m.tile, m.concealed ? 1 : 0]; }), w: M.win, d: M.dora.slice(), u: M.ura.slice(), a: M.aka, k: M.okan || undefined };
  return { h: M.hand.slice().sort(function (a, b) { return a - b; }), m: M.melds.map(function (m) { return [m.type === 'chi' ? 'c' : m.type === 'pong' ? 'p' : 'k', m.tile, m.concealed ? 1 : 0]; }), w: M.win, f: M.flowers.slice().sort(function (a, b) { return a - b; }), c: condList().filter(function (c) { return M.cond[c[0]]; }).map(function (c) { return c[0]; }) };
}
function fromData(d) {
  var cond = {}; (d.c || []).forEach(function (k) { cond[k] = true; });
  return { jind: d.j != null ? d.j : null, fj: +d.fj || 0, winF: d.wf != null ? d.wf : null, dora: (d.d || []).slice(), ura: (d.u || []).slice(), aka: +d.a || 0, okan: Math.max(0, Math.min(4, +d.k || 0)), hand: (d.h || []).slice(), melds: (d.m || []).map(function (a) { return { type: a[0] === 'c' ? 'chi' : a[0] === 'p' ? 'pong' : 'kong', tile: a[1], concealed: a[2] ? true : undefined }; }), win: d.w != null ? d.w : null, flowers: (d.f || []).slice(), cond: cond };
}
function scoreCtx() { return { winTile: M.win, winBy: M.ctx.by, seat: M.ctx.seat, prevailing: M.ctx.prev, flowers: M.flowers.slice(), minPoints: M.ctx.min || 1, cond: { last: !!M.cond.last, replacement: !!M.cond.replacement, double: !!M.cond.double, robbing: !!M.cond.robbing, gardenWin: false } }; }
function pill(cls, txt) { return '<span class="tm-pill ' + cls + '">' + txt + '</span>'; }
function noteHtml(r) {
  var h = '';
  if (r.notes && r.notes.indexOf('replacementIsZimo') >= 0 && M.ctx.by === 'hu') h += '<p class="tm-sub"><b>Note:</b> a win on a replacement tile counts as a self draw (Zi Mo), so the hand is read that way. Record it as Zi Mo.</p>';
  if (r.notes && r.notes.indexOf('robbingIsHu') >= 0 && M.ctx.by === 'zimo') h += '<p class="tm-sub"><b>Note:</b> robbing a kong is a win off someone else\u2019s tile (Hu), so the hand is read that way. Record it as Hu.</p>';
  return h;
}
function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
// what the tiles say: the pill, the reason, and whether the pattern picker can be opened ("Check patterns")
function mcrInput(win) {
  return { melds: M.melds.map(function (m) { return { type: m.type === 'chi' ? 'chow' : m.type === 'pong' ? 'pung' : 'kong', tile: m.tile, concealed: !!m.concealed }; }), hand: M.hand.slice(), win: win, selfDrawn: M.ctx.by === 'zimo', flowers: M.flowers.length, roundWind: M.ctx.prev, seatWind: M.ctx.seat,
    flags: { lastTile: !!M.cond.lastTile, lastTileDraw: !!M.cond.lastTileDraw, lastTileClaim: !!M.cond.lastTileClaim, outWithReplacement: !!M.cond.outWithReplacement, robbingKong: !!M.cond.robbingKong }, minPoint: M.ctx.min || 0 };
}
function mcrAnal() {
  var n = mNeed(); if (M.hand.length < n) return { status: 'short', missing: n - M.hand.length }; if (M.hand.length > n) return { status: 'long', extra: M.hand.length - n };
  var r = meScore(mcrInput(M.hand[0])); return { status: r.valid ? 'valid' : 'invalid', reason: r.reason };
}
// one tap draws the hand, the winning tile and the result, and each asks for the same score: keep the last results (slow phones felt every repeat)
var meMemo = {};
function meScore(inp) { var k = JSON.stringify(inp); if (meMemo.hasOwnProperty(k)) return meMemo[k]; if (Object.keys(meMemo).length > 60) meMemo = {}; return (meMemo[k] = ME.score(inp)); }
function fanN(n) { return n + ' fan'; }   // fan has no plural
function hkCtx() { var cd = {}; condList().forEach(function (c) { if (M.cond[c[0]]) cd[c[0]] = true; }); return { win: M.win, by: M.ctx.by, seat: M.ctx.seat, prev: M.ctx.prev, flowers: M.flowers.slice(), cond: cd }; }
function hkList(sel) { return HR.total(sel, 0).counted.map(function (c) { return tesc(c.label) + (c.count > 1 ? ' \u00d7' + c.count : '') + ' +' + c.p; }).join(', '); }
function hkPays(fan) { var v = window.sbValue(fan), L = window.sbLimit(); return (fan >= L ? 'Limit hand: ' : '') + fanN(Math.min(fan, L)) + ' = ' + v + ' points' + (M.ctx.by === 'zimo' ? ' from each of the other three.' : ', the discarder pays ' + window.sbHu(fan) + '.'); }
// HK Classic: what the tiles say. Seven or eight flowers win on their own (a self-pick), even when the hand is not complete.
function hkVerdict() {
  var r = HKT.score(M.hand, M.melds, hkCtx()), sh = r.shape, min = M.ctx.min || 3, h = '', ok = false, invalid = false;
  var over = []; (function () { var u = mUsed(); for (var q = 0; q < 34; q++) if (u[q] > 4) over.push(E.tileName(q)); })();
  if (over.length) return { html: pill('bad', 'More than four of a tile') + '<p class="tm-sub warn">Only four of each tile exist: ' + over.join(', ') + '.</p>', ok: false };
  var flWin = r.fl, handBest = r.hand;
  if (flWin && (!handBest || flWin.fan >= handBest.fan)) {
    ok = true; M.hkPick = flWin;
    h = pill('ok', 'Suggested: ' + (flWin.sel.EightFlowers ? 'Eight Flowers' : 'Seven Flowers') + ', ' + fanN(flWin.fan)) + '<p class="tm-sub">You hold ' + M.flowers.length + ' flowers and seasons. Winning on the ' + (M.flowers.length === 8 ? 'eighth' : 'seventh') + ' one counts on its own: only these ' + fanN(flWin.fan) + ', even when the hand is not complete. ' + hkPays(flWin.fan) + '</p>'
      + (handBest ? '<p class="tm-sub">The hand itself would count ' + fanN(handBest.fan) + '.</p>' : '')
      + (M.ctx.by === 'hu' ? '<p class="tm-sub"><b>Note:</b> the last flower is drawn from the wall, so this is a self-pick. Record it as Zi Mo.</p>' : '') + '<p class="tm-sub">Next you check this in Pick Patterns.</p>';
    return { html: h, ok: ok };
  }
  if (sh.status === 'long') h = pill('info', 'Remove ' + sh.extra + ' tile' + (sh.extra > 1 ? 's' : '')) + '<p class="tm-sub">With ' + plural(M.melds.length, 'meld') + ' the hand holds ' + mNeed() + ' tiles.</p>';
  else if (sh.status === 'short') h = M.hand.length === 0 && M.melds.length === 0 ? pill('info', 'Pick the winning hand') + '<p class="tm-sub">Tap the tiles of the hand that won, melds included. Seven or eight flowers and seasons also win: pick them below.</p>' : pill('info', 'Add ' + sh.missing + ' more tile' + (sh.missing > 1 ? 's' : '')) + '<p class="tm-sub">A winning hand has ' + mNeed() + ' tiles with ' + plural(M.melds.length, 'meld') + '.</p>';
  else if (sh.status === 'invalid') h = pill('bad', 'Not a winning hand') + '<p class="tm-sub">These tiles do not make four sets and a pair, Seven Pairs, Thirteen Orphans or Nine Gates. Check them against the real tiles.</p>';
  else if (M.win === null) h = pill('info', 'Tap the tile that won') + '<p class="tm-sub">The tool needs it to tell which set the winning tile completed.</p>';
  else if (handBest && handBest.fan >= min) {
    ok = true; M.hkPick = handBest;
    h = pill('ok', 'Suggested: ' + fanN(handBest.fan)) + '<p class="tm-sub">' + hkList(handBest.sel) + '</p><p class="tm-sub">' + hkPays(handBest.fan) + '</p>'
      + ((M.cond.replacement || M.cond.double) && M.ctx.by === 'hu' ? '' : '') + '<p class="tm-sub">Next you check this in Pick Patterns, and change anything that is wrong.</p>';
  } else if (handBest) {
    invalid = true;
    h = pill('bad', 'Invalid win') + '<p class="tm-sub">' + hkList(handBest.sel) + '</p><p class="tm-sub warn">' + fanN(handBest.fan) + ', below the minimum of ' + min + ' fan to win. Flowers count toward the minimum in HK Classic.</p>'
      + (M.onInvalid ? '<p class="tm-sub"><button type="button" class="btn" id="tmInvalid">Record as Invalid win</button></p>' : '');
  }
  return { html: h, ok: ok, invalid: invalid };
}
// ---- Poin 108 ----
// flower ids as in the other modes: 0-3 the flowers (black: Plum, Orchid, Chrysanthemum, Bamboo), 4-7 the seasons (red: Spring, Summer, Autumn, Winter)
function p8Red(id) { return id >= 4; }
function p8Inp() {
  var fl = M.flowers, seat = M.ctx.seat, redJ = p8IndB(), blackJ = p8IndR();   // indicator a black flower: the red ones are jokers, and the other way round
  var rf = redJ ? 0 : fl.filter(p8Red).length, bf = blackJ ? 0 : fl.filter(function (x) { return !p8Red(x); }).length;   // the flowers of the joker colour are jokers, not flowers
  return { hand: M.hand.slice(), melds: M.melds.map(function (m) { return { type: m.type, tile: m.tile, concealed: !!m.concealed }; }), joker: p8J(), fj: p8FJ(), by: M.ctx.by, seat: seat, round: M.ctx.prev, rf: rf, bf: bf, sr: rf && fl.indexOf(4 + seat) >= 0 ? 1 : 0, sb: bf && fl.indexOf(seat) >= 0 ? 1 : 0, min: M.ctx.min || 0 };
}
function p8Anal() { var n = mNeed(); if (M.hand.length < n) return { status: 'short', missing: n - M.hand.length }; if (M.hand.length > n) return { status: 'long', extra: M.hand.length - n }; if (M.jind == null) return { status: 'valid' }; return { status: P8T.analyze(p8Inp()) ? 'valid' : 'invalid' }; }
function p8Verdict() {
  var an = p8Anal(), h = '', ok = false, over = [];
  (function () { var u = mUsed(); for (var q = 0; q < 34; q++) if (u[q] > 4) over.push(E.tileName(q)); })();
  if (over.length) return { html: pill('bad', 'More than four of a tile') + '<p class="tm-sub warn">Only four of each tile exist (the joker indicator included): ' + over.join(', ') + '.</p>', ok: false };
  if (an.status === 'long') h = pill('info', 'Remove ' + an.extra + ' tile' + (an.extra > 1 ? 's' : '')) + '<p class="tm-sub">With ' + M.melds.length + ' meld' + (M.melds.length === 1 ? '' : 's') + (p8FJ() ? ' and ' + p8FJ() + ' flower joker' + (p8FJ() > 1 ? 's' : '') : '') + ' the hand holds ' + mNeed() + ' tiles.</p>';
  else if (an.status === 'short') h = M.hand.length === 0 && M.melds.length === 0 ? pill('info', 'Pick the winning hand') + '<p class="tm-sub">Tap the tiles of the hand that won, melds included. Then the joker indicator and the flowers.</p>' : pill('info', 'Add ' + an.missing + ' more tile' + (an.missing > 1 ? 's' : '')) + '<p class="tm-sub">A winning hand has ' + mNeed() + ' tiles' + (M.melds.length ? ' besides its melds' : '') + '. Jokers are tiles of the hand too.</p>';
  else if (M.jind == null) h = pill('info', 'Pick the joker indicator') + '<p class="tm-sub">The tile turned over in the wall. The joker is the next tile. Pick it under Joker indicator below.</p>';
  else if (an.status === 'invalid') h = pill('bad', 'Not a winning hand') + '<p class="tm-sub">These tiles do not make a winning hand, even with the jokers. Check them against the real tiles.</p>';
  else if (M.win === null && M.winF == null) h = pill('info', 'Tap the tile that won') + '<p class="tm-sub">It is kept with the hand.' + (M.ctx.by !== 'zimo' && p8J() !== null ? ' A joker cannot win a Hu: nobody may discard one.' : '') + '</p>';
  else {
    var nj = p8JokerList().length, auto = P8T.analyze(p8Inp()), r = auto, dec = !!(M.jset && nj);
    var setBtn = nj ? '<p class="tm-sub"><button type="button" class="chip" data-tm="jset">' + (dec ? 'Back to automatic' : 'Set jokers') + '</button>' + (dec ? '' : ' Name what each joker stands for, as the player declared it.') + '</p>' : '';
    if (dec) {
      var inp = p8Inp(); inp.decl = M.jset.slice(); var done = M.jset.filter(function (t) { return t != null; }).length;
      h = p8JokerRows();
      if (done < nj) { h = pill('info', 'Set the jokers: ' + done + ' of ' + nj) + '<p class="tm-sub">Tap a joker, then the tile it stands for.</p>' + h + setBtn; return { html: h, ok: false, invalid: false }; }
      r = P8T.analyze(inp);
      if (!r) { h = pill('bad', 'Not a winning hand with these jokers') + '<p class="tm-sub">Read as ' + P8T.jokerText(M.jset, E.tileName) + ', the tiles do not make a winning hand. Check what the player declared.</p>' + h + setBtn; return { html: h, ok: false, invalid: true }; }
    }
    M.p8Pick = r; ok = true;
    h = pill(r.valid ? 'ok' : 'bad', (dec ? 'Declared: ' : 'Suggested: ') + plural(r.total, 'point')) + '<p class="tm-sub">' + r.counted.map(function (c) { return tesc(c.label) + (c.count > 1 ? ' ×' + c.count : '') + ' +' + c.p; }).join(', ') + '</p>'
      + (dec ? p8JokerRows() : (r.jk && r.jk.length ? '<p class="tm-sub"><b>Jokers as:</b> ' + P8T.jokerText(r.jk, E.tileName) + '</p>' : ''))
      + (dec && auto && auto.total > r.total ? '<p class="tm-sub tm-better">Could be higher: <b>' + plural(auto.total, 'point') + '</b> with J = ' + P8T.jokerText(auto.jk, E.tileName) + (function () { var have = r.counted.map(function (c) { return c.label + c.p; }), more = auto.counted.filter(function (c) { return have.indexOf(c.label + c.p) < 0; }); return more.length ? ': ' + more.map(function (c) { return tesc(c.label) + ' +' + c.p; }).join(', ') : ''; })() + '.</p>' : '')
      + (dec && auto && auto.total <= r.total ? '<p class="tm-sub">This is the most this hand can score.</p>' : '')
      + (r.valid ? '' : '<p class="tm-sub warn">Below the minimum of ' + plural(M.ctx.min, 'point') + ' to win. Declaring this win is a false win: give a penalty in the form instead.</p>')
      + setBtn
      + '<p class="tm-sub">Next you check this in the pattern picker, and change anything that is wrong.</p>' + p8Waits();
  }
  return { html: h, ok: ok, invalid: false };
}
// the jokers of the hand, in order: the joker tiles, then the flower jokers held
function p8JokerList() { var jt = p8J(), l = []; if (jt !== null) M.hand.forEach(function (t) { if (t === jt) l.push(jt); }); M.flowers.filter(p8FlJ).sort(function (a, b) { return a - b; }).forEach(function (id) { l.push(34 + id); }); return l; }
// the jokers set by hand: one row each (the joker, then the tile it stands for), and the tiles to choose from under the one being set
function p8JokerRows() {
  var l = p8JokerList(); if (!M.jset) return '';
  while (M.jset.length < l.length) M.jset.push(null); M.jset.length = l.length;
  var h = '<div class="tm-jrows">' + l.map(function (jt, i) { var v = M.jset[i];
    return '<button type="button" class="tm-jrow" data-tm="jpick" data-v="' + i + '" aria-pressed="' + (M.jpick === i) + '"><span class="tm-wb">' + T(jt, 'jk') + '</span><span class="tm-jarrow">as</span>' + (v != null ? '<span class="tm-wb">' + T(v) + '</span><span class="tm-jname">' + E.tileName(v) + '</span>' : '<span class="tm-jq">?</span><span class="tm-jname">Tap to set</span>') + '</button>'; }).join('') + '</div>';
  if (M.jpick != null && M.jpick < l.length) {
    h += '<div class="tm-jpal">' + [['Dots', 0, 9], ['Bamboo', 9, 9], ['Characters', 18, 9], ['Winds and dragons', 27, 7]].map(function (g) { var r = '<div class="tm-pr" style="margin-bottom:6px">'; for (var q = 0; q < g[2]; q++) { var tt = g[1] + q; r += '<button type="button" class="tm-pt" data-tm="jsetv" data-v="' + tt + '" aria-label="' + E.tileName(tt) + '">' + T(tt) + '</button>'; } return r + '</div>'; }).join('') + '</div>';
  }
  return h;
}
// the waits of the hand without its winning tile: every tile that would have completed it, with its points with Hu and with Zi Mo,
// grouped by what the jokers stand for. The referee sees them before the jokers are declared (once declared, a joker is not moved again).
function p8Waits() {
  var base = p8Inp(), u = mUsed(), jt = p8J(), min = M.ctx.min || 0;
  if (M.winF != null) base.fj = Math.max(0, base.fj - 1);
  else { var k = base.hand.indexOf(M.win); if (k < 0) return ''; base.hand.splice(k, 1); u[M.win]--; }
  function test(extra, fj, by) { return P8T.analyze(Object.assign({}, base, { by: by, hand: extra == null ? base.hand.slice() : base.hand.concat([extra]), fj: base.fj + (fj || 0) })); }
  var free = [0, 1, 2, 3, 4, 5, 6, 7].filter(function (id) { return p8FlJ(id) && (M.flowers.indexOf(id) < 0 || id === M.winF) && M.jind !== 34 + id; })[0];
  var waits = [];
  function add(t, hu, zi, jk) { if (!hu && !zi) return; var r = hu || zi; waits.push({ t: t, hu: hu, zi: zi, jk: jk, jx: P8T.jokerText(r.jk, E.tileName) }); }
  for (var t = 0; t < 34; t++) { if (t === jt || u[t] >= 4) continue; add(t, test(t, 0, 'hu'), test(t, 0, 'zimo')); }
  // a joker drawn from the wall: Zi Mo only, as a joker is never discarded
  if (jt !== null && u[jt] < 4) add(jt, null, test(jt, 0, 'zimo'), 1);
  else if (free != null) add(34 + free, null, test(null, 1, 'zimo'), 1);
  if (!waits.length) return '';
  var anyJ = waits.some(function (w) { return w.jx; }), groups = [], by = {};
  waits.forEach(function (w) { var g = w.jx || ''; if (!by.hasOwnProperty(g)) { by[g] = []; groups.push(g); } by[g].push(w); });
  var num = function (r) { return r ? '<span' + (r.valid ? '' : ' class="lo"') + '>' + r.total + '</span>' : '<span class="lo">–</span>'; };
  var gh = waits.filter(function (w) { return w.hu && w.hu.valid; }).length, gz = waits.filter(function (w) { return w.zi && w.zi.valid; }).length;
  var h = '<details class="tm-wd"' + (M.waitsOpen ? ' open' : '') + '><summary data-tm="waits"><span class="tm-pl" style="margin:0;font-weight:700;color:var(--text)">Waits without the winning tile</span><span class="tm-sub" style="margin:0">' + plural(waits.length, 'tile') + (min ? ', ' + min + '+ points: Hu ' + gh + ', Zi Mo ' + gz : '') + '</span></summary><p class="tm-sub" style="margin:0 0 8px">Points with <b>Hu · Zi Mo</b>' + (min ? ', grey under ' + min : '') + '.</p>';
  groups.forEach(function (g) {
    h += '<div class="tm-wgr"><div class="tm-waits">' + by[g].map(function (w) { return '<span class="tm-wb" role="img" aria-label="' + (w.t >= 34 ? 'a flower joker' : E.tileName(w.t) + (w.jk ? ' (joker)' : '')) + ': Hu ' + (w.hu ? w.hu.total : 'not possible') + ', Zi Mo ' + (w.zi ? w.zi.total : 'not possible') + '">' + T(w.t, w.jk ? 'jk' : '') + '<span class="tm-wp">' + num(w.hu) + '·' + num(w.zi) + '</span></span>'; }).join('') + '</div>' + (anyJ ? '<span class="tm-sub">' + (g ? 'J = <b>' + g + '</b>' : 'No joker needed') + '</span>' : '') + '</div>';
  });
  return h + '</details>';
}
function p8WinHtml(tiles) {
  var ji = M.jind, jt = p8J(), fjs = M.flowers.filter(p8FlJ).sort(function (a, b) { return a - b; });
  if (fjs.length && /tm-wt/.test(tiles)) tiles = tiles.replace(/<\/div>$/, fjs.map(function (id) { var no = M.ctx.by !== 'zimo';
    return '<button type="button" class="tm-wb" data-tm="winf" data-v="' + id + '" aria-pressed="' + (M.winF === id) + '"' + (no ? ' disabled style="opacity:.35;cursor:default" title="A joker is never discarded, so it cannot win a Hu"' : '') + ' aria-label="' + FLN[id] + ' (joker)">' + T(34 + id, 'jk') + '</button>'; }).join('') + '</div>');
  var h = '<div class="tm-pl">Winning tile</div>' + tiles;
  h += '<div class="tm-pl">Joker indicator</div>';
  if (ji == null) {
    var u2 = mUsed(); h += '<p class="tm-sub" style="margin:0 0 6px">The tile turned over in the wall. The joker is the next tile (9 goes to 1, North to East, Red to Green to White).</p>';
    [['Dots', 0, 9], ['Bamboo', 9, 9], ['Characters', 18, 9], ['Winds and dragons', 27, 7]].forEach(function (g) { h += '<div class="tm-pr" style="margin-bottom:6px">'; for (var q = 0; q < g[2]; q++) { var tt = g[1] + q; h += '<button type="button" class="tm-pt" data-tm="jind" data-v="' + tt + '" aria-label="' + E.tileName(tt) + '"' + (u2[tt] >= 4 ? ' disabled' : '') + '>' + T(tt) + '</button>'; } h += '</div>'; });
    h += '<div class="tm-pr" style="margin-bottom:6px">' + [4, 5, 6, 7, 0, 1, 2, 3].map(function (id) { return '<button type="button" class="tm-pt" data-tm="jind" data-v="' + (34 + id) + '" aria-label="' + FLN[id] + '">' + T(34 + id) + '</button>'; }).join('') + '</div>';
  } else {
    h += '<div class="tm-wt" role="group" style="align-items:center">' + (ji >= 0 && ji < 34 ? '<button type="button" class="tm-wb" data-tm="jind" data-v="x" aria-label="Remove the indicator ' + E.tileName(ji) + '">' + T(ji) + '</button><span class="tm-wb" aria-hidden="true">' + T(jt, 'jk') + '</span><span class="tm-sub" style="grid-column:3 / -1;align-self:center;margin:0 0 0 6px">Indicator, then the joker: <b>' + E.tileName(jt) + '</b>. Tap the indicator to change it.</span>'
      : (ji >= 34 ? '<button type="button" class="tm-wb" data-tm="jind" data-v="x" aria-label="Remove the indicator ' + FLN[ji - 34] + '">' + T(ji) + '</button>' : '<button type="button" class="chip" data-tm="jind" data-v="x">' + (ji === -1 ? 'A red flower (season)' : 'A black flower') + ' \u00d7</button>')
        + '<span class="tm-sub" style="grid-column:' + (ji >= 34 ? 2 : 3) + ' / -1;align-self:center;margin:0 0 0 6px">' + (p8IndR() ? 'A red flower: every black flower is a joker. Pick the ones held below.' : 'A black flower: every red flower (season) is a joker. Pick the ones held below.') + ' Tap the indicator to change it.</span>') + '</div>';
  }
  var seat = M.ctx.seat;
  var fb = function (id) { var jk = p8FlJ(id); return '<button type="button" class="tm-fb" data-tm="flower" data-v="' + id + '" aria-pressed="' + (M.flowers.indexOf(id) >= 0) + '"' + (ji === 34 + id ? ' disabled' : '') + ' aria-label="' + FLN[id] + (jk ? ' (a joker)' : id % 4 === seat ? ' (your seat number)' : '') + '">' + T(34 + id, jk ? 'jk' : '') + '</button>'; };
  h += '<div class="tm-pl">Flowers and seasons held</div><div class="tm-fls" role="group" aria-label="Flowers and seasons held">' + [0, 1, 2, 3, 4, 5, 6, 7].map(fb).join('') + '</div>'
    + '<p class="tm-sub" style="margin-top:6px">Your seat number is ' + (seat + 1) + ' (' + SEATN[seat] + '). Seasons (red) +1 each, a flower or season of your seat number +1, all four seasons +7, all four black flowers +3, all eight +10.' + (p8IndR() || p8IndB() ? ' The ' + (p8IndR() ? 'black flowers' : 'seasons') + ' (marked J) are jokers: they count as tiles of the hand.' : '') + '</p>';
  return h;
}
function riiInp(win) { return { hand: M.hand.slice(), melds: M.melds.map(function (m) { return { type: m.type, tile: m.tile, concealed: !!m.concealed }; }), win: win, by: M.ctx.by === 'zimo' ? 'tsumo' : 'ron', seat: M.ctx.seat, round: M.ctx.prev, dora: M.dora.slice(), ura: M.ctx.riichi ? M.ura.slice() : [], aka: M.ctx.akaOn ? M.aka : 0, riichi: !!M.ctx.riichi }; }
function riiAnal() {
  var n = mNeed(); if (M.hand.length < n) return { status: 'short', missing: n - M.hand.length }; if (M.hand.length > n) return { status: 'long', extra: M.hand.length - n };
  var ok = false, seen = {}; M.hand.forEach(function (t) { if (!ok && !seen[t]) { seen[t] = 1; if (RIIT.analyze(riiInp(t))) ok = true; } }); return { status: ok ? 'valid' : 'invalid' };
}
var RII_YNAME = { tsumo: 'Menzen Tsumo', pinfu: 'Pinfu', iipeikou: 'Iipeikou', tanyao: 'Tanyao', haku: 'Haku', hatsu: 'Hatsu', chun: 'Chun', seat: 'Jikaze', round: 'Bakaze', chiitoi: 'Chiitoitsu', sanshoku: 'Sanshoku Doujun', ittsu: 'Ikkitsuukan', chanta: 'Chanta', toitoi: 'Toitoi', sanankou: 'Sanankou', doukou: 'Sanshoku Doukou', sankantsu: 'Sankantsu', shousangen: 'Shousangen', honroutou: 'Honroutou', ryanpeikou: 'Ryanpeikou', junchan: 'Junchan', honitsu: 'Honitsu', chinitsu: 'Chinitsu',
  kokushi: 'Kokushi Musou', suuankou: 'Suuankou', daisangen: 'Daisangen', shousuushii: 'Shousuushii', daisuushii: 'Daisuushii', tsuuiisou: 'Tsuuiisou', chinroutou: 'Chinroutou', ryuuiisou: 'Ryuuiisou', chuuren: 'Chuuren Poutou', suukantsu: 'Suukantsu' };
var RII_WAIT = { ryanmen: 'two-sided wait', kanchan: 'closed wait', penchan: 'edge wait', tanki: 'pair wait', shanpon: 'dual pon wait' };
function riiVerdict() {
  var an = riiAnal(), over = [], h = '', ok = false; (function () { var u = mUsed(); for (var q = 0; q < 34; q++) if (u[q] > 4) over.push(E.tileName(q)); })();
  if (over.length) return { html: pill('bad', 'More than four of a tile') + '<p class="tm-sub warn">Only four of each tile exist (dora indicators included): ' + over.join(', ') + '.</p>', ok: false };
  if (an.status === 'long') h = pill('info', 'Remove ' + an.extra + ' tile' + (an.extra > 1 ? 's' : '')) + '<p class="tm-sub">With ' + M.melds.length + ' meld' + (M.melds.length === 1 ? '' : 's') + ' the hand holds ' + mNeed() + ' tiles.</p>';
  else if (an.status === 'short') h = M.hand.length === 0 && M.melds.length === 0 ? pill('info', 'Pick the winning hand') + '<p class="tm-sub">Tap the tiles of the hand that won, melds included. Then the dora indicators.</p>' : pill('info', 'Add ' + an.missing + ' more tile' + (an.missing > 1 ? 's' : '')) + '<p class="tm-sub">A winning hand has ' + mNeed() + ' tiles' + (M.melds.length ? ' besides its melds' : '') + '.</p>';
  else if (an.status === 'invalid') h = pill('bad', 'Not a winning hand') + '<p class="tm-sub">These tiles do not make a winning hand. Check them against the real tiles.</p>';
  else if (M.win === null) h = pill('info', 'Tap the tile that won') + '<p class="tm-sub">The wait and the fu depend on it.</p>';
  else if (M.dora.length < mIndMax()) { var nd = mIndMax(); h = pill('info', 'Pick the dora indicator' + (nd > 1 ? 's: ' + M.dora.length + ' of ' + nd : '')) + '<p class="tm-sub">' + (nd > 1 ? 'One indicator, plus one for each of the ' + (nd - 1) + ' kan' + (nd > 2 ? 's' : '') + '.' : 'The tile turned over on the dead wall.') + ' Pick ' + (nd > 1 ? 'them' : 'it') + ' under Dora indicators below.</p>'; }
  else if (M.ctx.riichi && M.ura.length < mIndMax()) { var nu = mIndMax(); h = pill('info', 'Pick the ura dora indicator' + (nu > 1 ? 's: ' + M.ura.length + ' of ' + nu : '')) + '<p class="tm-sub">The winner is in riichi, so the tile' + (nu > 1 ? 's' : '') + ' under the dora indicator' + (nu > 1 ? 's are' : ' is') + ' turned over. Pick ' + (nu > 1 ? 'them' : 'it') + ' under Ura dora indicators below.</p>'; }
  else {
    var r = RIIT.analyze(riiInp(M.win));
    if (!r) h = pill('bad', 'Not a winning hand') + '<p class="tm-sub">The winning tile does not complete this hand.</p>';
    else {
      ok = true; M.riiPick = r;
      var list = r.yaku.map(function (y) { return RII_YNAME[y] || y; }), d = r.dora + r.ura + r.aka;
      h = pill('ok', r.yk ? 'Suggested: ' + (r.yk > 1 ? r.yk + '\u00d7 yakuman' : 'yakuman') : 'Suggested: ' + (r.han + (r.han ? d : 0) + (M.ctx.riichi ? 1 : 0)) + ' han, ' + r.fu + ' fu')
        + '<p class="tm-sub">' + (M.ctx.riichi && !r.yk ? 'Riichi, ' : '') + (list.length ? tesc(list.join(', ')) : (M.ctx.riichi ? '' : 'No yaku from the tiles')) + (d && !r.yk ? (list.length || M.ctx.riichi ? ' \u00b7 ' : ' \u00b7 ') + 'Dora ' + d : '') + (r.wait ? ' \u00b7 ' + RII_WAIT[r.wait] : '') + (r.open ? ' \u00b7 open hand' : '') + '</p>'
        + (!list.length && !M.ctx.riichi ? '<p class="tm-sub warn">Without a yaku the hand can only win with one that tiles don\u2019t show (Haitei, Houtei, Rinshan, Chankan). Add it in the next step.</p>' : '')
        + '<p class="tm-sub">Next you check the yaku, and add what the tiles can\u2019t show (Ippatsu, Haitei, Rinshan and the like).</p>';
    }
  }
  return { html: h, ok: ok, invalid: false };
}
function anal() { return M.ctx.p8 ? p8Anal() : M.ctx.rii ? riiAnal() : M.ctx.hk ? HKT.shape(M.hand, M.melds) : M.ctx.mcr ? mcrAnal() : E.analyze({ hand: M.hand, melds: M.melds }); }
function mcrVerdict() {
  var h = '', ok = false, invalid = false, an = mcrAnal(), min = M.ctx.min || 0, over = [];
  (function () { var u = mUsed(); for (var q = 0; q < 34; q++) if (u[q] + M.taken[q] > 4) over.push(E.tileName(q)); })();
  if (over.length) return { html: pill('bad', 'More than four of a tile') + '<p class="tm-sub warn">Only four of each tile exist: ' + over.join(', ') + '.</p>', ok: false, invalid: false };
  if (an.status === 'long') h = pill('info', 'Remove ' + an.extra + ' tile' + (an.extra > 1 ? 's' : '')) + '<p class="tm-sub">With ' + M.melds.length + ' meld' + (M.melds.length === 1 ? '' : 's') + ' the hand holds ' + mNeed() + ' tiles.</p>';
  else if (an.status === 'short') h = M.hand.length === 0 && M.melds.length === 0 ? pill('info', 'Pick the winning hand') + '<p class="tm-sub">Tap the tiles of the hand that won, melds included.</p>' : pill('info', 'Add ' + an.missing + ' more tile' + (an.missing > 1 ? 's' : '')) + '<p class="tm-sub">A winning hand has ' + mNeed() + ' tiles with ' + M.melds.length + ' meld' + (M.melds.length === 1 ? '' : 's') + '.</p>';
  else if (an.status === 'invalid') h = pill('bad', 'Not a winning hand') + '<p class="tm-sub">These tiles do not make a winning hand. Check them against the real tiles.</p>';
  else if (M.win === null) h = pill('info', 'Tap the tile that won') + '<p class="tm-sub">The tool needs it to tell the wait and which set the winning tile completed.</p>';
  else {
    var r = meScore(mcrInput(M.win)), list = r.fans.map(function (f) { return tesc(f.name) + (f.count > 1 ? ' \u00d7' + f.count : '') + ' +' + f.pts; }).join(', ');
    if (r.meetsMinimum) { ok = true; h = pill('ok', 'Suggested: ' + plural(r.pattern + r.flowers, 'point')) + '<p class="tm-sub">' + list + (r.flowers ? ', ' + plural(r.flowers, 'flower') + ' +' + r.flowers : '') + '</p><p class="tm-sub">Next you check this in the pattern picker, and change anything that is wrong.</p>'; }
    else { invalid = true; h = pill('bad', 'Invalid win') + '<p class="tm-sub warn">The patterns add up to ' + plural(r.pattern, 'point') + ', below the minimum of ' + plural(min, 'point') + ' to win in this game. Flowers do not count toward the minimum, so this would be an invalid win.</p>' + (M.onInvalid ? '<p class="tm-sub"><button type="button" class="btn" id="tmInvalid">Record as Invalid win</button></p>' : ''); }
  }
  return { html: h, ok: ok, invalid: invalid };
}
function verdict() {
  if (M.ctx.p8) return p8Verdict();
  if (M.ctx.rii) return riiVerdict();
  if (M.ctx.hk) return hkVerdict();
  if (M.ctx.mcr) return mcrVerdict();
  var an = E.analyze({ hand: M.hand, melds: M.melds }), h = '', ok = false, invalid = false, r = DET.score({ hand: M.hand, melds: M.melds }, scoreCtx()), min = M.ctx.min || 1;
  var over = []; (function () { var u = mUsed(); for (var q = 0; q < 34; q++) if (u[q] + M.taken[q] > 4) over.push(E.tileName(q) + ' (' + (4 - M.taken[q]) + ' left for this hand, ' + u[q] + ' picked)'); })();
  if (over.length) return { html: pill('bad', 'More tiles than exist') + '<p class="tm-sub warn">The other winner already holds some of these: ' + over.join(', ') + '. Remove the extra tiles from this hand.</p>', ok: false, invalid: false };
  if (r.status === 'garden') {                                   // seven or eight flowers: winning by drawing the last one needs no complete hand
    ok = true;
    h = pill('ok', 'Suggested: ' + r.gardenName + ', ' + plural(r.total, 'point')) + '<p class="tm-sub">You hold ' + M.flowers.length + ' flowers and seasons. Winning by drawing the last one is worth ' + plural(r.total, 'point') + ' on its own, even when the hand is not a winning one.</p>'
      + (r.normal && r.normal.total ? '<p class="tm-sub">The hand itself would count ' + plural(r.normal.total, 'point') + '.</p>' : '') + '<p class="tm-sub">Next you check this in the pattern picker.</p>' + noteHtml(r);
  } else if (an.status === 'error') h = pill('bad', 'Check the hand') + '<p class="tm-sub">' + an.problems.map(function (p) { return tesc(p.msg); }).join(' ') + '</p>';
  else if (an.status === 'long') h = pill('info', 'Remove ' + an.extra + ' tile' + (an.extra > 1 ? 's' : '')) + '<p class="tm-sub">With ' + M.melds.length + ' meld' + (M.melds.length === 1 ? '' : 's') + ' the hand holds ' + mNeed() + ' tiles.</p>';
  else if (an.status === 'short') h = M.hand.length === 0 && M.melds.length === 0 ? pill('info', 'Pick the winning hand') + '<p class="tm-sub">Tap the tiles of the hand that won, melds included. Holding seven or eight flowers and seasons also counts: pick them below.</p>' : pill('info', 'Add ' + an.missing + ' more tile' + (an.missing > 1 ? 's' : '')) + '<p class="tm-sub">A winning hand has ' + mNeed() + ' tiles' + (M.melds.length ? ' besides its melds' : '') + '.</p>';
  else if (an.status === 'invalid') h = pill('bad', 'Not a winning hand') + '<p class="tm-sub">These tiles do not make a winning hand yet. Check them against the real tiles.</p>';
  else if (M.win === null && M.shared !== null) h = pill('info', 'Add the shared winning tile') + '<p class="tm-sub">One discard won every hand here, so <b>' + E.tileName(M.shared) + '</b> has to be in this hand too.</p>';
  else if (M.win === null) h = pill('info', 'Tap the tile that won') + '<p class="tm-sub">The tool needs it to tell which set the winning tile completed.</p>';
  else if (r.status === 'scored') {
    ok = true;
    h = pill('ok', 'Suggested: ' + plural(r.total, 'point')) + '<p class="tm-sub">' + r.counted.map(function (c) { return tesc(c.label) + (c.count > 1 ? ' \u00d7' + c.count : '') + ' +' + c.p; }).join(', ') + '</p>'
      + (r.alternative ? '<p class="tm-sub"><b>Also qualifies:</b> ' + r.alternative.counted.map(function (c) { return tesc(c.label); }).join(', ') + ' (' + plural(r.alternative.total, 'point') + '), a Master or Legendary hand that stands alone. The ordinary patterns add up to more, so they are suggested.</p>' : '')
      + (r.garden ? '<p class="tm-sub"><b>Also possible:</b> ' + tesc(r.garden.name) + ' (' + plural(r.garden.total, 'point') + '), winning by the last flower. The hand is worth more.</p>' : '')
      + '<p class="tm-sub">Next you check this in the pattern picker, and change anything that is wrong.</p>' + noteHtml(r);
  } else if (r.status === 'invalidWin') {
    invalid = true;
    h = pill('bad', 'Invalid win') + '<p class="tm-sub warn">The patterns add up to ' + plural(r.patternPoints, 'point') + ', below the minimum of ' + plural(min, 'point') + ' to win in this game. Flowers and win conditions do not count toward the minimum, so this would be an invalid win.</p>' + noteHtml(r)
      + (M.onInvalid ? '<p class="tm-sub"><button type="button" class="btn" id="tmInvalid">Record as Invalid win</button></p>' : '');
  } else h = pill('bad', 'Cannot win this way') + '<p class="tm-sub">' + tesc(r.reason || 'This hand cannot win this way.') + '</p>' + noteHtml(r);
  return { html: h, ok: ok, invalid: invalid };
}
function seg(act, items, cur) { return '<div class="tm-seg" role="group">' + items.map(function (it) { return '<button type="button" class="chip" data-tm="' + act + '" data-v="' + it[0] + '" aria-pressed="' + (String(cur) === String(it[0])) + '">' + it[1] + '</button>'; }).join('') + '</div>'; }
function drawHand() {
  var n = mNeed(), slots = '';
  for (var i = 0; i < n; i++) slots += i < M.hand.length ? '<button type="button" class="tm-tb" data-tm="rm" data-i="' + i + '" aria-label="Remove ' + E.tileName(M.hand[i]) + (M.hand[i] === p8J() ? ' (joker)' : '') + '">' + T(M.hand[i], M.hand[i] === p8J() ? 'jk' : '') + '</button>' : '<span class="tm-slot" aria-hidden="true"></span>';
  var melds = M.melds.map(function (m, i) { return '<button type="button" class="tm-meld" data-tm="rmMeld" data-i="' + i + '" aria-label="Remove ' + mLabel(m) + ' of ' + E.tileName(m.tile) + '"><span class="mt">' + mLabel(m) + '</span><span class="tl">' + mTiles(m).map(function (t) { return T(t); }).join('') + '</span><span class="x" aria-hidden="true">\u00d7</span></button>'; }).join('');
  $t('tmHand').innerHTML = '<div class="tm-cap"><h3>Hand</h3><span class="tm-count"><b>' + M.hand.length + '</b> of ' + n + ' tiles' + (M.melds.length ? ' + ' + M.melds.length + ' meld' + (M.melds.length > 1 ? 's' : '') : '') + '</span></div>' + (melds ? '<div class="tm-melds">' + melds + '</div>' : '') + '<div class="tm-tray">' + slots + '</div>';
}
// MCR has no bonus for holding no flowers, so then nothing is said; the other modes give a point for No Flower / Season
function flowerNote(nfl) {
  var mcr = !!(M && M.ctx && M.ctx.mcr), txt = nfl ? nfl + ' flower or season tile' + (nfl > 1 ? 's' : '') + ' held' : (mcr ? '' : 'None held: that is a bonus point (No Flower / Season)');
  if (M.takenF.length) txt += (txt ? '. ' : '') + 'Greyed out: held by the other winner, each exists once';
  return txt ? '<div class="tm-sub" style="margin-top:6px">' + txt + '</div>' : '';
}
function drawWin() {
  var an = anal(), valid = an.status === 'valid', distinct = [];
  M.hand.forEach(function (t) { if (distinct.indexOf(t) < 0) distinct.push(t); });
  if (M.win !== null && distinct.indexOf(M.win) < 0) M.win = null;
  if (M.ctx.p8 && M.winF != null && (M.ctx.by !== 'zimo' || M.flowers.indexOf(M.winF) < 0 || !p8FlJ(M.winF))) M.winF = null;   // Poin 108: a flower joker won the hand (Zi Mo only)
  if (M.ctx.p8 && M.winF != null) M.win = null;
  if (M.ctx.p8 && M.ctx.by !== 'zimo' && M.win !== null && M.win === p8J()) M.win = null;   // Poin 108: a joker is never discarded, so it cannot be the tile of a Hu
  if (M.shared !== null) M.win = M.hand.indexOf(M.shared) >= 0 ? M.shared : null;   // Double and Triple Hu: one discard won every hand, so the winning tile is the same
  var tiles = valid ? (M.shared !== null
      ? (M.win !== null ? '<div class="tm-wt" role="group" aria-label="Winning tile"><button type="button" class="tm-wb" aria-pressed="true" disabled aria-label="' + E.tileName(M.shared) + '">' + T(M.shared) + '</button></div><p class="tm-sub" style="margin:6px 0 0">The same tile won every hand of this Double or Triple Hu, so it is fixed. It counts once.</p>' : '<p class="tm-sub" style="margin:0">The winning tile of this hand is shared with the other winner: <b>' + E.tileName(M.shared) + '</b>. It has to be in this hand too.</p>')
      : '<div class="tm-wt" role="group" aria-label="Winning tile">' + distinct.map(function (t) { return '<button type="button" class="tm-wb" data-tm="win" data-v="' + t + '" aria-pressed="' + (M.win === t) + '"' + (t === p8J() && M.ctx.by !== 'zimo' ? ' disabled style="opacity:.35;cursor:default" title="A joker is never discarded, so it cannot win a Hu"' : '') + ' aria-label="' + E.tileName(t) + (t === p8J() ? ' (joker)' : '') + '">' + T(t, t === p8J() ? 'jk' : '') + '</button>'; }).join('') + '</div>')
    : '<p class="tm-sub" style="margin:0">Complete a winning hand first, then tap the tile that won.' + (M.shared !== null ? ' It is the one shared with the other winner: <b>' + E.tileName(M.shared) + '</b>.' : '') + '</p>';
  var nfl = M.flowers.length;
  var flowers = '<div class="tm-fls" role="group" aria-label="Flowers and seasons held">' + [0, 1, 2, 3, 4, 5, 6, 7].map(function (id) { return '<button type="button" class="tm-fb" data-tm="flower" data-v="' + id + '" aria-pressed="' + (M.flowers.indexOf(id) >= 0) + '"' + (M.takenF.indexOf(id) >= 0 ? ' disabled' : '') + ' aria-label="' + FLN[id] + (M.takenF.indexOf(id) >= 0 ? ' (held by the other winner)' : '') + '">' + T(34 + id) + '</button>'; }).join('') + '</div>' + flowerNote(nfl);
  var conds = '<div class="tm-seg" role="group" aria-label="Win conditions">' + condList().map(function (c) { return '<button type="button" class="chip" data-tm="cond" data-v="' + c[0] + '" aria-pressed="' + !!M.cond[c[0]] + '">' + c[1] + '</button>'; }).join('') + '</div>';
  if (M.ctx.p8) { M.flowers = M.flowers.filter(function (id) { return M.jind !== 34 + id; }); $t('tmWin').innerHTML = p8WinHtml(tiles); }
  else if (M.ctx.rii) {
    var room = Math.max(0, 4 - mOwnKans()); if (M.okan > room) M.okan = room;   // four kans at the table at most
    var mx = mIndMax(); if (M.dora.length > mx) M.dora.length = mx; if (M.ura.length > mx) M.ura.length = mx;
    var okan = '<div class="tm-pl">Kans by the other players</div><div class="tm-seg" role="group" aria-label="Kans the other players made">' + [0, 1, 2, 3, 4].filter(function (n) { return n <= room; }).map(function (n) { return '<button type="button" class="chip" data-tm="okan" data-v="' + n + '" aria-pressed="' + ((+M.okan || 0) === n) + '">' + n + '</button>'; }).join('') + '</div>';
    var tg = indTarget();
    var slots = function (arr, act, key) { var h2 = '<div class="tm-wt" role="group">'; for (var i = 0; i < mx; i++) h2 += i < arr.length ? '<button type="button" class="tm-wb" data-tm="' + act + '" data-v="' + i + '" aria-label="Remove ' + E.tileName(arr[i]) + '">' + T(arr[i]) + '</button>' : '<button type="button" class="tm-slot" data-tm="indTo" data-v="' + key + '" aria-label="Pick ' + (key === 'ura' ? 'an ura dora' : 'a dora') + ' indicator" style="cursor:pointer;background:none' + (tg === key && i === arr.length ? ';border-color:var(--accent);border-style:solid;border-width:2px' : '') + '"></button>'; return h2 + '</div>'; };
    var fives = M.hand.concat([].concat.apply([], M.melds.map(mTiles))).filter(function (t) { return t < 27 && t % 9 === 4; }).length;
    if (M.aka > Math.min(3, fives)) M.aka = Math.min(3, fives);
    var pal = '';
    if (tg) {
      var u2 = mUsed();
      pal = '<p class="tm-sub" style="margin:10px 0 6px">Tap the ' + (tg === 'ura' ? 'ura dora' : 'dora') + ' indicator: the tile turned over' + (tg === 'ura' ? ' under the dora indicator' : ' on the dead wall') + '. The dora is the next tile.</p>';
      [['Dots', 0, 9], ['Bamboo', 9, 9], ['Characters', 18, 9], ['Winds and dragons', 27, 7]].forEach(function (g) { pal += '<div class="tm-pr" style="margin-bottom:6px">'; for (var q = 0; q < g[2]; q++) { var tt = g[1] + q; pal += '<button type="button" class="tm-pt" data-tm="indAdd" data-t="' + tt + '" aria-label="' + E.tileName(tt) + '"' + (u2[tt] >= 4 ? ' disabled' : '') + '>' + T(tt) + '</button>'; } pal += '</div>'; });
    }
    $t('tmWin').innerHTML = '<div class="tm-pl">Winning tile</div>' + tiles + okan
      + '<div class="tm-pl">Dora indicators <span style="font-weight:500;color:var(--muted)">(' + M.dora.length + ' of ' + mx + ')</span></div>' + slots(M.dora, 'rmDora', 'dora')
      + (M.ctx.riichi ? '<div class="tm-pl">Ura dora indicators <span style="font-weight:500;color:var(--muted)">(' + M.ura.length + ' of ' + mx + ')</span></div>' + slots(M.ura, 'rmUra', 'ura') : '')
      + pal
      + (M.ctx.akaOn ? '<div class="tm-pl">Red fives in the hand</div><div class="tm-seg" role="group">' + [0, 1, 2, 3].filter(function (n) { return n <= fives; }).map(function (n) { return '<button type="button" class="chip" data-tm="aka" data-v="' + n + '" aria-pressed="' + (M.aka === n) + '">' + n + '</button>'; }).join('') + '</div>' : '')
      + '<p class="tm-sub" style="margin-top:8px">One indicator, plus one for each kan at the table: the winner\u2019s own kans and the kans the other players made' + (M.ctx.riichi ? '. As many ura dora indicators' : '') + '. Tap a picked indicator to remove it.</p>';
  } else $t('tmWin').innerHTML = '<div class="tm-pl">Winning tile</div>' + tiles + '<div class="tm-pl">Flowers and seasons held</div>' + flowers + '<div class="tm-pl">Win conditions</div>' + conds;
  if (M.focus) { var f = $t('tmWin').querySelector('[data-tm="' + M.focus[0] + '"][data-v="' + M.focus[1] + '"]'); if (f) f.focus(); M.focus = null; }
}
function drawRes() { var v = verdict(); $t('tmRes').innerHTML = v.html; $t('tmRes').classList.toggle('bad', !!v.invalid); $t('tmUseBtn').disabled = !v.ok; }
function buildPalette() {
  var groups = [['Dots', 0, 9], ['Bamboo', 9, 9], ['Characters', 18, 9], ['Winds and dragons', 27, 7]];
  var h = '<div class="tm-modes" role="group" aria-label="What to add">' + modesNow().map(function (m) { return '<button type="button" class="chip" data-tm="mode" data-m="' + m[0] + '" aria-pressed="' + (M.mode === m[0]) + '">' + m[1] + '</button>'; }).join('') + '</div><p class="tm-hint" id="tmHint"></p>';
  groups.forEach(function (g) { h += '<div class="tm-pg"><div class="tm-pl" style="margin-top:0">' + g[0] + '</div><div class="tm-pr">'; for (var i = 0; i < g[2]; i++) { var t = g[1] + i; h += '<button type="button" class="tm-pt" data-tm="add" data-t="' + t + '" aria-label="' + E.tileName(t) + '">' + T(t) + '<span class="bd"></span></button>'; } h += '</div></div>'; });
  $t('tmPal').innerHTML = h; tmButtons = [].slice.call($t('tmPal').querySelectorAll('.tm-pt'));
}
function updPalette() {
  var c = mUsed();
  tmButtons.forEach(function (b) { var t = +b.dataset.t; b.disabled = !mCan(t); b.classList.toggle('has', c[t] > 0); b.querySelector('.bd').textContent = c[t] || ''; });
  [].slice.call($t('tmPal').querySelectorAll('.chip')).forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.m === M.mode)); });
  var hint = (M.ctx.rii ? HINT_RII : HINT)[M.mode]; if (M.mode === 'hand' && M.hand.length >= mNeed()) hint = 'The hand is full (' + mNeed() + ' tiles). Tap a tile in the hand to remove it, or add a meld.'; $t('tmHint').textContent = hint + takenText();
}
function tmUpdate() { drawHand(); drawWin(); drawRes(); updPalette(); }
// Report a problem: what Pick Tiles shows right now (tiles, melds, winning tile, joker indicator, flowers, the result), with a note,
// as a short text to send on WhatsApp or copy. The last five are also kept on this phone (tbt-tile-reports), so nothing is lost
// when the scorer goes on and types the points by hand.
function tmReportText(note) {
  var c = M.ctx, nm = function (t) { return t >= 34 ? FLN[t - 34] : E.tileName(t); }, L = [];
  L.push('TBT Pick Tiles report, ' + new Date().toLocaleString('id-ID'));
  L.push('Mode: ' + (c.modeName || (c.p8 ? 'Poin 108' : c.rii ? 'Riichi' : '?')) + ' · ' + (c.by === 'zimo' ? 'Zi Mo' : 'Hu') + ' · ' + (c.name || '') + ', seat ' + (SEATN[c.seat] || '?') + ' · round ' + (SEATN[c.prev] || '?') + (c.min ? ' · minimum ' + c.min : ''));
  L.push('Hand: ' + (M.hand.length ? M.hand.map(nm).join(', ') : '(empty)'));
  if (M.melds.length) L.push('Melds: ' + M.melds.map(function (m) { return (m.concealed ? 'Concealed kong' : m.type === 'chi' ? 'Chi' : m.type === 'pong' ? 'Pong' : 'Kong') + ' ' + nm(m.tile); }).join(', '));
  L.push('Winning tile: ' + (M.winF != null ? FLN[M.winF] + ' (flower joker)' : M.win != null ? nm(M.win) : '(not picked)'));
  if (c.p8) {
    L.push('Joker indicator: ' + (M.jind == null ? '(not picked)' : M.jind >= 34 ? FLN[M.jind - 34] : M.jind >= 0 ? nm(M.jind) + ', joker ' + nm(p8J()) : M.jind === -1 ? 'a red flower' : 'a black flower'));
    L.push('Flowers held: ' + (M.flowers.length ? M.flowers.slice().sort(function (a, b) { return a - b; }).map(function (id) { return FLN[id]; }).join(', ') : 'none'));
    if (M.jset) L.push('Jokers set: ' + M.jset.map(function (t) { return t == null ? '?' : nm(t); }).join(', '));
  }
  if (c.rii) { L.push('Dora: ' + (M.dora.map(nm).join(', ') || 'none') + (M.ura.length ? ' · Ura: ' + M.ura.map(nm).join(', ') : '') + (M.okan ? ' · Kans by the other players: ' + M.okan : '')); }
  L.push('Result: ' + ($t('tmRes').innerText || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 3).join(' · '));
  if (note) L.push('Note: ' + note);
  L.push('Data: ' + JSON.stringify({ v: 1, mode: c.modeName || '', by: c.by, seat: c.seat, round: c.prev, min: c.min || 0, h: M.hand, m: M.melds.map(function (m) { return [m.type, m.tile, m.concealed ? 1 : 0]; }), w: M.win, wf: M.winF != null ? M.winF : undefined, j: M.jind, f: M.flowers, js: M.jset || undefined, dora: c.rii ? M.dora : undefined, ura: c.rii ? M.ura : undefined, okan: c.rii && M.okan ? M.okan : undefined }));
  return L.join('\n');
}
function tmReportDraw(open) {
  var box = $t('tmRep'), bt = $t('tmRepBtn'); box.hidden = !open; bt.setAttribute('aria-expanded', String(!!open)); if (!open) return;
  box.innerHTML = '<div class="tm-pl" style="margin-top:0">Report a problem</div><p class="tm-sub" style="margin-top:0">The tiles, the joker indicator, the flowers and the result shown now go with it, so the problem can be checked later. You can still close this and type the points by hand.</p>'
    + '<textarea id="tmRepNote" rows="2" maxlength="300" placeholder="What looks wrong? For example: Mixed Flush is missing."></textarea>'
    + '<div class="tm-repacts"><button type="button" class="btn primary" id="tmRepWa">Send on WhatsApp</button><button type="button" class="btn" id="tmRepCopy">Copy</button></div><p class="tm-sub" id="tmRepMsg" aria-live="polite" style="margin-top:6px"></p>';
}
function tmReportSave(txt) { try { var k = 'tbt-tile-reports', a = JSON.parse(localStorage.getItem(k) || '[]'); a.unshift({ at: Date.now(), text: txt }); localStorage.setItem(k, JSON.stringify(a.slice(0, 5))); } catch (e) { } }
function tmClose() { $t('tileModal').hidden = true; document.removeEventListener('keydown', tmKey); }
function tmKey(e) { if (e.key === 'Escape') { var cb = tmCancel; tmClose(); if (cb) cb(); } }
function tmShow() { $t('tileModal').hidden = false; document.addEventListener('keydown', tmKey); }
// opts: { name, seat 0-3 (from the game), prev 0-3 (from the game), by 'zimo' | 'hu' (from the kind of hand), saved: data kept earlier or null }
window.openTilePickerModal = function (opts, onUse, onCancel) {
  var st = opts.saved ? fromData(opts.saved) : { hand: [], melds: [], win: null, flowers: [], cond: {} };
  M = { dora: st.dora || [], ura: st.ura || [], aka: st.aka || 0, okan: st.okan || 0, hand: st.hand, melds: st.melds, win: st.win, flowers: st.flowers, cond: st.cond, mode: 'hand', ctx: opts, focus: null, onInvalid: opts.onInvalid || null, taken: opts.taken || new Array(34).fill(0), takenF: opts.takenFlowers || [], shared: opts.sharedWin != null ? opts.sharedWin : null };
  M.flowers = M.flowers.filter(function (id) { return M.takenF.indexOf(id) < 0; });
  tmUse = onUse; tmCancel = onCancel || null; tmReportDraw(false);
  $t('tmUseBtn').textContent = opts.rii ? 'Check yaku' : 'Check patterns';
  M.jind = st.jind != null ? st.jind : null; M.fj = st.fj || 0; M.winF = st.winF != null ? st.winF : null;
  if (opts.p8) { $t('tmInfo').innerHTML = '<b>' + tesc(opts.name) + '</b> wins by <b>' + (opts.by === 'zimo' ? 'Zi Mo (self draw)' : 'Hu (discard)') + '</b>. Seat wind <b>' + SEATN[opts.seat] + '</b>, round wind <b>' + SEATN[opts.prev] + '</b>. Minimum to win: <b>' + (opts.min ? plural(opts.min, 'point') : 'none') + '</b>. All of this comes from the game.'; buildPalette(); tmUpdate(); tmShow(); $t('tmBody').scrollTop = 0; return; }
  if (opts.rii) { $t('tmInfo').innerHTML = '<b>' + tesc(opts.name) + '</b> wins by <b>' + (opts.by === 'zimo' ? 'Tsumo' : 'Ron') + '</b>' + (opts.riichi ? ' in riichi' : '') + '. Seat wind <b>' + SEATN[opts.seat] + '</b>, round wind <b>' + SEATN[opts.prev] + '</b>. All of this comes from the game.'; buildPalette(); tmUpdate(); tmShow(); $t('tmBody').scrollTop = 0; return; }
  $t('tmInfo').innerHTML = '<b>' + tesc(opts.name) + '</b> wins by <b>' + (opts.by === 'zimo' ? 'Zi Mo (self draw)' : 'Hu (discard)') + '</b>. Seat wind <b>' + SEATN[opts.seat] + '</b>, prevailing wind <b>' + SEATN[opts.prev] + '</b>. Minimum to win: <b>' + (opts.hk ? (opts.min || 3) + ' fan' : (opts.min || 1) + ' point' + ((opts.min || 1) === 1 ? '' : 's')) + '</b>. All of this comes from the game.' + (M.shared !== null || M.takenF.length || M.taken.some(function (x) { return x > 0; }) ? ' Several players won this hand, so the tiles are shared out: what another winner holds is not available here.' : '');
  buildPalette(); tmUpdate(); tmShow(); $t('tmBody').scrollTop = 0;
};
$t('tmBody').addEventListener('click', function (e) {
  var b = e.target.closest ? e.target.closest('[data-tm]') : null; if (!b || !M) return; var a = b.dataset.tm;
  if (a === 'jind') { var jv = b.dataset.v; M.jind = jv === 'x' ? null : +jv; if (M.jind == null || (M.jind >= 0 && M.jind < 34)) M.fj = 0; var jt2 = p8J(); if (jt2 != null) M.melds = M.melds.filter(function (m) { return mTiles(m).indexOf(jt2) < 0; }); tmUpdate(); return; }
  if (a === 'fj') { M.fj = +b.dataset.v; tmUpdate(); return; }
  if (a === 'indAdd') { var ti = +b.dataset.t, tg = indTarget(); if (!tg || mUsed()[ti] >= 4) return; M[tg].push(ti); M.ind = null; tmUpdate(); return; }
  if (a === 'indTo') { M.ind = b.dataset.v; tmUpdate(); return; }
  if (a === 'rmDora') { M.dora.splice(+b.dataset.v, 1); if (M.ura.length > M.dora.length) M.ura.length = M.dora.length; tmUpdate(); return; }
  if (a === 'rmUra') { M.ura.splice(+b.dataset.v, 1); tmUpdate(); return; }
  if (a === 'aka') { M.aka = +b.dataset.v; tmUpdate(); return; }
  if (a === 'okan') { M.okan = +b.dataset.v; tmUpdate(); return; }
  if (a === 'add') { var t = +b.dataset.t; if (!mCan(t)) return; if (M.mode === 'hand') { M.hand.push(t); M.hand.sort(function (x, y) { return x - y; }); } else M.melds.push({ type: M.mode === 'chi' ? 'chi' : M.mode === 'pong' ? 'pong' : 'kong', tile: t, concealed: M.mode === 'concealed' || undefined }); tmUpdate(); }
  else if (a === 'rm') { M.hand.splice(+b.dataset.i, 1); tmUpdate(); }
  else if (a === 'rmMeld') { M.melds.splice(+b.dataset.i, 1); tmUpdate(); }
  else if (a === 'mode') { M.mode = b.dataset.m; updPalette(); }
  else if (a === 'waits') { M.waitsOpen = !b.parentNode.open; }
  else if (a === 'jset') { M.jset = M.jset ? null : []; M.jpick = M.jset ? 0 : null; tmUpdate(); }
  else if (a === 'jpick') { var ji2 = +b.dataset.v; M.jpick = M.jpick === ji2 ? null : ji2; tmUpdate(); }
  else if (a === 'jsetv') { if (M.jset && M.jpick != null) { M.jset[M.jpick] = +b.dataset.v; var nx = M.jset.indexOf(null); M.jpick = nx >= 0 ? nx : null; } tmUpdate(); }
  else if (a === 'winf') { var wf = +b.dataset.v; M.winF = M.winF === wf ? null : wf; if (M.winF != null) M.win = null; M.focus = [a, b.dataset.v]; tmUpdate(); }
  else if (a === 'win') { var w = +b.dataset.v; M.win = M.win === w ? null : w; if (M.win !== null) M.winF = null; M.focus = [a, b.dataset.v]; tmUpdate(); }
  else if (a === 'flower') { var id = +b.dataset.v, k = M.flowers.indexOf(id); if (k >= 0) M.flowers.splice(k, 1); else M.flowers.push(id); M.focus = [a, b.dataset.v]; tmUpdate(); }
  else if (a === 'cond') { var ck = b.dataset.v; M.cond[ck] = !M.cond[ck]; if (M.cond[ck] && ck === 'replacement') M.cond.double = false; if (M.cond[ck] && ck === 'double') M.cond.replacement = false; M.focus = [a, b.dataset.v]; tmUpdate(); }   // a double replacement is also a replacement: only one of the two
});
$t('tmRepBtn').addEventListener('click', function () { if (M) tmReportDraw($t('tmRep').hidden); });
$t('tmRep').addEventListener('click', function (e) {
  var id = e.target && e.target.id; if (!M || (id !== 'tmRepWa' && id !== 'tmRepCopy')) return;
  var txt = tmReportText(($t('tmRepNote').value || '').trim()); tmReportSave(txt);
  if (id === 'tmRepWa') { window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank'); $t('tmRepMsg').textContent = 'Saved on this phone too. Pick the chat to send it to.'; return; }
  var done = function () { $t('tmRepMsg').textContent = 'Copied. Paste it in a chat to the admin. It is saved on this phone too.'; };
  try { navigator.clipboard.writeText(txt).then(done, function () { $t('tmRepNote').value = txt; $t('tmRepNote').select(); $t('tmRepMsg').textContent = 'Select the text above and copy it.'; }); } catch (err) { $t('tmRepNote').value = txt; }
});
$t('tmClear').addEventListener('click', function () { if (!M) return; M.hand = []; M.melds = []; M.win = null; if (M.ctx.p8) { M.jind = null; M.fj = 0; M.flowers = []; } if (M.ctx.rii) { M.okan = 0; M.dora = []; M.ura = []; M.aka = 0; } tmUpdate(); });
$t('tmClose').addEventListener('click', function () { var cb = tmCancel; tmClose(); if (cb) cb(); });
$t('tmCancelBtn').addEventListener('click', function () { var cb = tmCancel; tmClose(); if (cb) cb(); });
$t('tileModal').addEventListener('click', function (e) { if (e.target === $t('tileModal')) { var cb = tmCancel; tmClose(); if (cb) cb(); } });
// "Check patterns": the tiles (or the flowers) become a suggestion in the normal pattern picker; the host confirms or changes it there
$t('tmUseBtn').addEventListener('click', function () {
  if (!M) return;
  if (M.ctx.rii) { var vr = riiVerdict(); if (!vr.ok || !M.riiPick) return; var pk = M.riiPick, dr = toData(), keepR = M, useR = tmUse, cancelR = tmCancel; tmClose();
    if (useR) useR({ rii: pk, tiles: dr, back: function () { M = keepR; tmUse = useR; tmCancel = cancelR; tmUpdate(); tmShow(); } }); return; }
  if (M.ctx.p8) {
    var v8 = p8Verdict(); if (!v8.ok || !M.p8Pick) return; var pk8 = M.p8Pick, d8 = toData(), keep8 = M, use8 = tmUse, cancel8 = tmCancel; tmClose();
    window.openP108PatternModal(function (picked) { if (use8) use8({ patterns: picked, tiles: d8 }); }, { p108: 1, sel: pk8.sel },
      { min: keep8.ctx.min || 0, by: keep8.ctx.by, same: keep8.ctx.seat != null && keep8.ctx.seat === keep8.ctx.prev, note: 'Suggested from the tiles: ' + plural(pk8.total, 'point') + '. Check it, change anything that is wrong, then tap Use total.', onCancel: function () { M = keep8; tmUse = use8; tmCancel = cancel8; tmUpdate(); tmShow(); } });
    return;
  }
  if (M.ctx.hk) {
    var vh = hkVerdict(); if (!vh.ok || !M.hkPick) return;
    var pick = M.hkPick, flOnly = !!(pick.sel.SevenFlowers || pick.sel.EightFlowers), dataH = flOnly ? null : toData(), keepH = M, useH = tmUse, cancelH = tmCancel;
    tmClose();
    window.openHkPatternModal(function (picked) { if (useH) useH({ patterns: picked, tiles: dataH }); }, { hk: 1, sel: pick.sel },
      { min: keepH.ctx.min || 3, full: !!keepH.ctx.full, by: flOnly ? 'zimo' : keepH.ctx.by, note: 'Suggested from the ' + (flOnly ? 'flowers' : 'tiles') + ': ' + pick.fan + ' fan' + '. Check it, change anything that is wrong, then tap Use total.',
        onCancel: function () { M = keepH; tmUse = useH; tmCancel = cancelH; tmUpdate(); tmShow(); } });
    return;
  }
  if (M.ctx.mcr) {
    var an = mcrAnal(); if (an.status !== 'valid' || M.win === null) return; var rm = meScore(mcrInput(M.win)); if (!rm.valid || !rm.meetsMinimum) return;
    var sel = ME.selection(rm); if (M.flowers.length) sel.FlowerTiles = Math.min(8, M.flowers.length);
    var dataM = toData(), keepM = M, useM = tmUse, cancelM = tmCancel, minM = M.ctx.min || 0; tmClose();
    window.openMcrPatternModal(function (picked) { if (useM) useM({ patterns: picked, tiles: dataM }); }, { mcr: 1, sel: sel },
      { min: minM, note: 'Suggested from the tiles: ' + plural(rm.pattern + rm.flowers, 'point') + '. Check it, change anything that is wrong, then tap Use total.', onCancel: function () { M = keepM; tmUse = useM; tmCancel = cancelM; tmUpdate(); tmShow(); } });
    return;
  }
  var r = DET.score({ hand: M.hand, melds: M.melds }, scoreCtx()); if (r.status !== 'scored' && r.status !== 'garden') return;
  var complete = E.analyze({ hand: M.hand, melds: M.melds }).status === 'valid' && M.win !== null, data = complete ? toData() : null;   // a garden win may come without a complete hand: then no tiles are kept
  var keep = M, use = tmUse, cancel = tmCancel; tmClose();
  var note = r.status === 'garden' ? 'Suggested from the flowers: ' + r.gardenName + ', ' + plural(r.total, 'point') + '. Check it, then tap Use total.' : 'Suggested from the tiles: ' + plural(r.total, 'point') + '. Check it, change anything that is wrong, then tap Use total.';
  window.openPatternPickerModal(function (picked) { if (use) use({ patterns: picked, tiles: data }); },
    r.state, { note: note, onCancel: function () { M = keep; tmUse = use; tmCancel = cancel; tmUpdate(); tmShow(); } });
});
// an invalid win: the form is switched to "Invalid win" for this player
$t('tmRes').addEventListener('click', function (e) { var b = e.target.closest ? e.target.closest('#tmInvalid') : null; if (!b || !M || !M.onInvalid) return; var f = M.onInvalid; tmClose(); f(); });

/* ---------- MCR: the pattern picker window ---------- */
// Fans of the green book, picked by hand. What cannot count together is greyed out, and a tap says why. Uses the rules module (MR).
var MP = null, MP_TIERS = [88, 64, 48, 32, 24, 16, 12, 8, 6, 4, 2, 1];
(function () {
  var s = document.createElement('style');
  s.textContent = '#mcrPatModal .mp-sum{position:sticky;top:0;z-index:2;background:var(--surface);border-bottom:1px solid var(--line);padding:10px 4px 12px;margin:0 -4px 10px}'
    + '#mcrPatModal .mp-nums{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;text-align:center}#mcrPatModal .mp-nums b{display:block;font-family:var(--display);font-size:28px;line-height:1.1;font-variant-numeric:lining-nums}#mcrPatModal .mp-nums span{font-size:12px;color:var(--muted)}'
    + '#mcrPatModal .mp-pill{display:inline-block;margin-top:8px;padding:6px 12px;border-radius:999px;font-size:13px;font-weight:700}#mcrPatModal .mp-pill.ok{background:rgba(45,106,79,.16);color:var(--accent)}#mcrPatModal .mp-pill.bad{background:rgba(183,35,35,.14);color:var(--red)}'
    + '#mcrPatModal .mp-picks{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}#mcrPatModal .mp-tag{display:inline-flex;align-items:center;gap:6px;min-height:34px;padding:0 4px 0 12px;border-radius:999px;background:var(--field);border:1px solid var(--line);font-size:13px}'
    + '#mcrPatModal .mp-tag button{width:30px;height:30px;border-radius:50%;border:0;background:transparent;color:var(--muted);font-size:18px;line-height:1;cursor:pointer}'
    + '#mcrPatModal .mp-search{width:100%;min-height:46px;border-radius:16px;border:1px solid var(--line);background:var(--field);color:var(--text);font:inherit;font-size:16px;padding:0 16px;margin:0 0 12px}'
    + '#mcrPatModal details.mp-tier{border:1px solid var(--line);border-radius:14px;margin-bottom:10px;overflow:hidden}#mcrPatModal details.mp-tier summary{list-style:none;display:flex;align-items:center;justify-content:space-between;min-height:50px;padding:0 14px;cursor:pointer;font-weight:700}'
    + '#mcrPatModal details.mp-tier summary::-webkit-details-marker{display:none}#mcrPatModal details.mp-tier summary .n{font-weight:500;font-size:13px;color:var(--muted)}#mcrPatModal .mp-chips{display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:2px 8px 8px}'
    + '#mcrPatModal .mp-chip{display:flex;align-items:center;justify-content:space-between;gap:6px;min-height:36px;padding:8px;border-radius:12px;font-size:12px;line-height:18px;text-align:left}#mcrPatModal .mp-chip .pv{font-weight:700;opacity:.75}'
    + '#mcrPatModal .mp-chip[aria-disabled="true"]{opacity:.38;text-decoration:line-through;text-decoration-thickness:1px}'
    + '#mcrPatModal .mp-fl{display:flex;align-items:center;justify-content:space-between;gap:12px;border:1px solid var(--line);border-radius:14px;padding:10px 14px;margin-bottom:10px}#mcrPatModal .mp-fl .st{display:flex;align-items:center;gap:6px}'
    + '#mcrPatModal .mp-fl .st button{width:44px;height:44px;border-radius:50%;border:1px solid var(--line);background:transparent;font-size:22px;cursor:pointer;color:var(--text)}#mcrPatModal .mp-fl output{min-width:30px;text-align:center;font-family:var(--display);font-size:24px}'
    + '#mcrPatModal .mp-toast{position:sticky;bottom:6px;margin:8px auto 0;max-width:420px;background:var(--text);color:var(--bg);padding:11px 16px;border-radius:12px;font-size:14px;text-align:center}#mcrPatModal .mp-toast[hidden]{display:none}';
  document.head.appendChild(s);
})();
function mpEnsure() {
  if ($t('mcrPatModal')) return;
  var el = document.createElement('div'); el.className = 'patmodal-overlay'; el.id = 'mcrPatModal'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'mpTitle');
  el.innerHTML = '<div class="patmodal-sheet"><div class="patmodal-header"><h2 id="mpTitle">Pick patterns</h2><button type="button" class="patmodal-x" id="mpClose" aria-label="Close">&times;</button></div>'
    + '<div class="patmodal-note" id="mpNote" hidden></div><div class="patmodal-body" id="mpBody"><div class="mp-sum" id="mpSum"></div><input class="mp-search" id="mpSearch" type="search" placeholder="Search fans" aria-label="Search fans" autocomplete="off"><div id="mpTiers"></div><div id="mpFl"></div><div class="mp-toast" id="mpToast" role="status" hidden></div></div>'
    + '<div class="patmodal-footer"><button type="button" class="btn primary" id="mpUse" style="width:100%;min-height:44px">Use total</button></div></div>';
  document.body.appendChild(el);
  el.addEventListener('click', function (e) { if (e.target === el) mpCancel(); });
  $t('mpClose').addEventListener('click', mpCancel);
  $t('mpSearch').addEventListener('input', function () { MP.q = this.value; mpDrawTiers(); });
  $t('mpBody').addEventListener('toggle', function (e) { var d = e.target; if (MP && d && d.dataset && d.dataset.tier) MP.open[d.dataset.tier] = d.open; }, true);
  $t('mpBody').addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-mp]') : null; if (!b || !MP) return; var a = b.dataset.mp;
    if (a === 'fan') { var r = MP.R.toggle(MP.sel, b.dataset.id, MP.by); if (r.why) { mpToast(r.why); return; } MP.sel = r.sel; mpDraw(); }
    else if (a === 'rm') { var c = Object.assign({}, MP.sel); delete c[b.dataset.id]; MP.sel = c; mpDraw(); }
    else if (a === 'fl') { var n = Math.max(0, Math.min(8, (MP.sel.FlowerTiles || 0) + (+b.dataset.d))), c2 = Object.assign({}, MP.sel); if (n) c2.FlowerTiles = n; else delete c2.FlowerTiles; MP.sel = c2; mpDraw(); }
    else if (a === 'reset') { MP.sel = MP.p8 && MP.by === 'zimo' ? { SelfDrawn: 1 } : {}; mpDraw(); }
    else if (a === 'p8n') { MP.sel = P8R.setv(MP.sel, b.dataset.k, (+MP.sel[b.dataset.k] || 0) + (+b.dataset.d), MP.by); mpDraw(); }
    else if (a === 'p8b') { MP.sel = P8R.setv(MP.sel, b.dataset.k, MP.sel[b.dataset.k] ? 0 : 1, MP.by); mpDraw(); }
  });
  $t('mpUse').addEventListener('click', function () {
    if (!MP) return; var t = MP.R.total(MP.sel, MP.min), counted = t.counted.map(function (c) { return { label: c.label, count: c.count, p: c.p }; });
    if (MP.p8) { var t8 = P8R.total(MP.sel, MP.min), use8 = MP.onUse, out8 = { total: t8.total, counted: t8.counted.map(function (c) { return { label: c.label, count: c.count, p: c.p }; }), state: { p108: 1, sel: Object.assign({}, MP.sel) }, valid: t8.valid }; mpHide(); MP = null; if (use8) use8(out8); return; }
    if (MP.hk) { var useH = MP.onUse, outH = { total: t.fan, counted: counted, state: { hk: 1, sel: Object.assign({}, MP.sel) }, patternPoints: t.fan, flowers: 0, valid: t.valid }; mpHide(); MP = null; if (useH) useH(outH); return; }
    if (t.valid && t.flowers) counted.push({ label: 'Flower Tiles', count: t.flowers, p: t.flowers });   // one label, so the pattern statistics do not split into "1 flower", "2 flowers" ...
    var use = MP.onUse, out = { total: t.valid ? t.patternPoints + t.flowers : t.patternPoints, counted: counted, state: { mcr: 1, sel: Object.assign({}, MP.sel) }, patternPoints: t.patternPoints, flowers: t.flowers, valid: t.valid };
    mpHide(); MP = null; if (use) use(out);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && MP && !$t('mcrPatModal').hidden) mpCancel(); });
}
function mpHide() { $t('mcrPatModal').hidden = true; }
function mpCancel() { var cb = MP && MP.onCancel; mpHide(); MP = null; if (cb) cb(); }
function mpToast(msg) { var t = $t('mpToast'); t.textContent = msg; t.hidden = false; clearTimeout(MP.tt); MP.tt = setTimeout(function () { t.hidden = true; }, 3200); }
function mpChip(f, an) {
  var n = MP.sel[f.id] || 0, off = n === 0 && (an.locked[f.id] || an.max[f.id] === 0), why = an.locked[f.id] || '';
  return '<button type="button" class="chip mp-chip" data-mp="fan" data-id="' + f.id + '" aria-pressed="' + (n > 0) + '" aria-disabled="' + (off ? 'true' : 'false') + '"' + (off && why ? ' title="' + tesc(why) + '"' : '') + '><span>' + tesc(f.name) + (n > 1 ? ' (\u00d7' + n + ')' : '') + '</span><span class="pv">' + f.pts + '</span></button>';
}
function mpDrawSum() {
  if (MP.p8) return p8DrawSum();
  if (MP.hk) return hkDrawSum();
  if (window.PP2) {
    var u = MR.total(MP.sel, MP.min), none = !u.patternPoints && !u.flowers, tot = u.valid ? u.patternPoints + u.flowers : u.patternPoints;
    $t('mpSum').className = 'pps';
    $t('mpSum').innerHTML = window.ppSumHtml({ n: tot, unit: tot === 1 ? 'point' : 'points',
      pill: none ? null : u.valid ? { cls: 'ok', text: 'Valid win' } : { cls: 'bad', text: MP.min + ' needed' },
      pay: none ? '' : u.patternPoints + ' from patterns (at least ' + MP.min + ')' + (u.flowers ? ' + ' + u.flowers + ' flower' + (u.flowers > 1 ? 's' : '') + (u.valid ? '' : ', not counted until the hand is valid') : ''),
      clear: none ? '' : 'data-mp="reset"', tags: u.counted.map(function (c) { return { label: c.label, count: c.count, p: c.p, rm: c.id }; }).concat(u.flowers ? [{ label: 'Flower tiles', count: 0, p: u.valid ? u.flowers : '(' + u.flowers + ')', rm: 'FlowerTiles' }] : []), rmAttr: 'data-mp="rm" data-id' });
    $t('mpUse').disabled = none; return;
  }
  var t = MR.total(MP.sel, MP.min), nothing = !t.patternPoints && !t.flowers;
  var verdict = nothing ? '<span class="mp-pill" style="background:var(--field);color:var(--muted)">Pick the fans of the winning hand. The minimum is ' + MP.min + ' points of patterns.</span>'
    : t.valid ? '<span class="mp-pill ok">Valid win: ' + t.patternPoints + ' of ' + MP.min + ' needed' + (t.flowers ? ', +' + t.flowers + ' flower' + (t.flowers > 1 ? 's' : '') : '') + '</span>'
    : '<span class="mp-pill bad">Invalid win: ' + t.patternPoints + ' point' + (t.patternPoints === 1 ? '' : 's') + ' of patterns, ' + MP.min + ' needed (flowers do not count)</span>';
  var picks = t.counted.map(function (c) { return '<span class="mp-tag">' + tesc(c.label) + (c.count > 1 ? ' \u00d7' + c.count : '') + ' <b>' + c.p + '</b><button type="button" data-mp="rm" data-id="' + c.id + '" aria-label="Remove ' + tesc(c.label) + '">\u00d7</button></span>'; }).join('');
  $t('mpSum').innerHTML = '<div class="mp-nums"><div><b>' + t.patternPoints + '</b><span>Hand points</span></div><div><b>' + t.flowers + '</b><span>Flowers</span></div><div><b>' + (t.valid ? t.patternPoints + t.flowers : '\u2013') + '</b><span>Total</span></div></div><div style="text-align:center">' + verdict + '</div>' + (picks ? '<div class="mp-picks">' + picks + '</div>' : '') + (nothing ? '' : '<div style="text-align:center;margin-top:8px"><button type="button" class="btn" data-mp="reset" style="min-height:44px">Clear selection</button></div>');
  $t('mpUse').disabled = nothing;
}
function mpDrawTiers() {
  if (MP.p8) return p8DrawTiers();
  if (MP.hk) return hkDrawTiers();
  var an = MR.analyze(MP.sel), q = MP.q.trim().toLowerCase(), fans = MR.FANS.filter(function (f) { return f.id !== 'FlowerTiles' && !MR.isOff(f.id) && (!q || f.name.toLowerCase().indexOf(q) >= 0); });
  var tiers = []; MR.FANS.forEach(function (f) { if (f.id !== 'FlowerTiles' && !MR.isOff(f.id) && tiers.indexOf(f.pts) < 0) tiers.push(f.pts); }); tiers.sort(function (a, b) { return b - a; });
  var h = tiers.map(function (p) {
    var list = fans.filter(function (f) { return f.pts === p; }); if (!list.length) return '';
    var picked = list.filter(function (f) { return MP.sel[f.id] > 0; }).length, open = q ? true : (MP.open[p] !== undefined ? MP.open[p] : picked > 0);
    return '<details class="mp-tier" data-tier="' + p + '"' + (open ? ' open' : '') + '><summary><span>' + p + ' point' + (p === 1 ? '' : 's') + '</span><span class="n">' + (picked ? picked + ' picked \u00b7 ' : '') + list.length + ' fans</span></summary><div class="mp-chips">' + list.map(function (f) { return mpChip(f, an); }).join('') + '</div></details>';
  }).join('') || '<p class="tm-sub" style="text-align:center">No fan matches \u201c' + tesc(MP.q) + '\u201d.</p>';
  $t('mpTiers').innerHTML = h;
}
function mpDrawFl() { if (MP.p8) return p8DrawExtra(); if (MP.hk) return hkDrawTotal(); var n = MP.sel.FlowerTiles || 0; $t('mpFl').innerHTML = '<div class="mp-fl"><div><b>Flower tiles</b><div class="tm-sub" style="margin:2px 0 0">1 point each, up to 8. They do not count toward the minimum.</div></div><div class="st"><button type="button" data-mp="fl" data-d="-1" aria-label="One flower less">\u2212</button><output>' + n + '</output><button type="button" data-mp="fl" data-d="1" aria-label="One flower more">+</button></div></div>'; }
function mpDraw() { var sc = $t('mpBody').scrollTop; mpDrawSum(); mpDrawTiers(); mpDrawFl(); $t('mpBody').scrollTop = sc; }
// onUse(result) gets { total, counted, state, patternPoints, flowers, valid }; restoreState is { mcr: 1, sel }; opts: { min, note, onCancel }
window.openMcrPatternModal = function (onUse, restoreState, opts) {
  mpEnsure(); opts = opts || {};
  MP = { R: MR, sel: MR.sanitize(restoreState && restoreState.sel ? restoreState.sel : {}), q: '', open: {}, min: opts.min || 0, onUse: onUse, onCancel: opts.onCancel || null, tt: 0 };
  $t('mpTitle').textContent = 'Pick patterns'; $t('mpSearch').placeholder = 'Search fans'; $t('mpSum').hidden = false; $t('mpSearch').hidden = false; $t('mpSum').className = window.PP2 ? 'pps' : 'mp-sum';
  var nt = $t('mpNote'); nt.textContent = opts.note || ''; nt.hidden = !opts.note; $t('mpSearch').value = '';
  mpDraw(); $t('mcrPatModal').hidden = false; $t('mpBody').scrollTop = 0;
};

// ---- Hong Kong Classic in the same window: the fan of the Hong Kong sheet, in its five groups ----
function hkDrawSum() {
  // the HK picker keeps the TBT layout: no number header and no search, the total sits under the sections
  $t('mpSearch').hidden = true;
  if (window.PP2) {
    var t = HR.total(MP.sel, MP.min, MP.full), any = t.fan > 0;
    var pay = any && t.valid ? (t.fan >= window.sbLimit() ? 'Limit, ' : '') + Math.min(t.fan, window.sbLimit()) + ' fan = ' + window.sbValue(t.fan) + ' points' + (MP.by === 'zimo' ? ' from each of the other three' : ', the discarder pays ' + window.sbHu(t.fan)) : '';
    $t('mpSum').className = 'pps'; $t('mpSum').hidden = false;
    $t('mpSum').innerHTML = window.ppSumHtml({ n: t.fan, unit: 'fan', pill: !any ? null : t.valid ? { cls: 'ok', text: 'Valid win' } : { cls: 'bad', text: MP.min + ' fan needed' }, pay: pay, clear: any ? 'data-mp="reset"' : '',
      tags: t.counted.map(function (c) { return { label: c.label, count: c.count, p: c.p, rm: c.id }; }), rmAttr: 'data-mp="rm" data-id' });
    $t('mpUse').disabled = !any; return;
  }
  $t('mpSum').innerHTML = ''; $t('mpSum').hidden = true;
  $t('mpUse').disabled = !HR.total(MP.sel, MP.min).fan;
}
function hkDrawTiers() {
  var an = HR.analyze(MP.sel, MP.by);
  var h = HR.GROUPS.map(function (g, gi) {
    var list = HR.FANS.filter(function (f) { return f.grp === gi && !HR.isOff(f.id); });
    var picked = list.filter(function (f) { return MP.sel[f.id] > 0; }).length, open = MP.open['g' + gi] !== undefined ? MP.open['g' + gi] : (window.PP2 || picked > 0);
    return '<details class="pattier" data-tier="g' + gi + '"' + (open ? ' open' : '') + '><summary><span>' + g + '</span>' + (picked ? '<span class="pn">' + picked + ' picked</span>' : '') + '</summary><div class="chips">'
      + list.map(function (f) {
        var n = MP.sel[f.id] || 0, off = n === 0 && (an.locked[f.id] || an.max[f.id] === 0), why = an.locked[f.id] || '';
        return '<button type="button" class="chip" data-mp="fan" data-id="' + f.id + '" aria-pressed="' + (n > 0) + '"' + (off ? ' aria-disabled="true"' : '') + (off && why ? ' title="' + tesc(why) + '"' : '') + '><span>' + tesc(f.name) + (n > 1 ? ' (\u00d7' + n + ')' : '') + '</span><span class="ptv">' + f.pts + '</span></button>';
      }).join('') + '</div></details>';
  }).join('');
  $t('mpTiers').innerHTML = '<div class="patbox hkbox">' + h + '</div>';
}
function hkDrawTotal() {
  if (window.PP2) { $t('mpFl').innerHTML = ''; return; }
  var t = HR.total(MP.sel, MP.min, MP.full), h = 'Faan total <b>' + t.fan + '</b> faan';
  h += '<div class="pkrow"><b class="cnt">Counted:</b> ' + (t.counted.length ? t.counted.map(function (c) { return tesc(c.label) + ' +' + c.p + (c.count > 1 ? ' (\u00d7' + c.count + ')' : ''); }).join(', ') : 'nothing picked yet') + '</div>';
  if (t.fan) h += t.valid
    ? '<div class="pkrow"><b class="cnt">Pays:</b> ' + (t.fan >= window.sbLimit() ? 'limit, ' : '') + Math.min(t.fan, window.sbLimit()) + ' faan = ' + window.sbValue(t.fan) + ' points' + (MP.by === 'zimo' ? ' from each of the other three' : ', the discarder pays ' + window.sbHu(t.fan)) + '</div>'
    : '<div class="pkrow excl"><b class="cnt">Not a win yet:</b> ' + MP.min + ' faan needed.</div>';
  $t('mpFl').innerHTML = '<div class="patTotal" style="margin-top:14px">' + h + '</div><button type="button" class="btn" data-mp="reset" style="margin-top:10px">Clear selection</button>';
}
// onUse(result) gets { total (the fan), counted, state }; restoreState is { hk: 1, sel }; opts: { min, by: 'hu' | 'zimo', onCancel }
window.openHkPatternModal = function (onUse, restoreState, opts) {
  mpEnsure(); opts = opts || {};
  var by = opts.by === 'zimo' ? 'zimo' : 'hu', start = restoreState && restoreState.hk && restoreState.sel ? restoreState.sel : (by === 'zimo' ? { SelfPick: 1 } : {});
  MP = { R: HR, hk: true, full: !!opts.full, by: by, sel: HR.sanitize(start, by), q: '', open: {}, min: opts.min || 0, onUse: onUse, onCancel: opts.onCancel || null, tt: 0 };
  $t('mpTitle').textContent = 'Pick patterns';
  var nt = $t('mpNote'); nt.textContent = opts.note || (by === 'zimo' && !(restoreState && restoreState.sel) ? 'Zi Mo: Self-Pick is already in.' : ''); nt.hidden = !nt.textContent; $t('mpSearch').value = '';
  mpDraw(); $t('mcrPatModal').hidden = false; $t('mpBody').scrollTop = 0;
};

// ---- Poin 108 in the same window: the patterns in their groups, then the jokers and the flowers of the hand ----
function p8DrawSum() {
  $t('mpSearch').hidden = true;
  var t = P8R.total(MP.sel, MP.min), any = t.counted.length > 0;
  var pay = !any ? '' : MP.by === 'zimo' ? t.total + ' \u00d7 8 = <b>' + (t.total * 8) + '</b> for you' : t.total + ' \u00d7 6 = <b>' + (t.total * 6) + '</b> for you, +' + t.total + ' each for the two who did not discard';
  $t('mpSum').className = 'pps'; $t('mpSum').hidden = false;
  $t('mpSum').innerHTML = window.ppSumHtml({ n: t.total, unit: t.total === 1 ? 'point' : 'points', pill: !any || !MP.min ? null : t.valid ? { cls: 'ok', text: 'Valid win' } : { cls: 'bad', text: MP.min + ' needed' }, pay: pay, clear: any ? 'data-mp="reset"' : '',
    tags: t.counted.map(function (c) { return { label: c.label, count: c.count, p: c.p, rm: c.id && P8R.BY[c.id] ? c.id : null }; }), rmAttr: 'data-mp="rm" data-id' });
  $t('mpUse').disabled = !any;
}
function p8DrawTiers() {
  var an = P8R.analyze(MP.sel, MP.by), j = +MP.sel._J || 0;
  var h = P8R.GROUPS.map(function (g, gi) {
    if (gi === 4) return '';   // the joker patterns sit with the joker count, below
    var list = P8R.FANS.filter(function (f) { return f.grp === gi; });
    var picked = list.filter(function (f) { return MP.sel[f.id] > 0; }).length, open = MP.open['g' + gi] !== undefined ? MP.open['g' + gi] : (gi !== 1 || picked > 0);
    return '<details class="pattier" data-tier="g' + gi + '"' + (open ? ' open' : '') + '><summary><span>' + g + '</span>' + (picked ? '<span class="pn">' + picked + ' picked</span>' : '') + '</summary><div class="chips">'
      + list.map(function (f) {
        var n = MP.sel[f.id] || 0, off = n === 0 && an.locked[f.id], why = an.locked[f.id] || '';
        var pv = f.pn ? (j ? '<b>' + f.pts + '</b>/' + f.pn : f.pts + '/<b>' + f.pn + '</b>') : f.pts;
        return '<button type="button" class="chip" data-mp="fan" data-id="' + f.id + '" aria-pressed="' + (n > 0) + '"' + (off ? ' aria-disabled="true"' : '') + (why && off ? ' title="' + tesc(why) + '"' : '') + '><span>' + tesc(f.name) + (n > 1 ? ' (\u00d7' + n + ')' : '') + '</span><span class="pt">+' + pv + '</span></button>';
      }).join('') + '</div></details>';
  }).join('');
  $t('mpTiers').innerHTML = '<div class="patbox hkbox">' + h + '</div>';
}
function p8Step(k, label, sub, max) {
  var n = +MP.sel[k] || 0;
  return '<div class="mp-fl"><div><b>' + label + '</b><div class="tm-sub" style="margin:2px 0 0">' + sub + '</div></div><div class="st"><button type="button" data-mp="p8n" data-k="' + k + '" data-d="-1" aria-label="One fewer"' + (n ? '' : ' disabled') + '>\u2212</button><output>' + n + '</output><button type="button" data-mp="p8n" data-k="' + k + '" data-d="1" aria-label="One more"' + (n >= max ? ' disabled' : '') + '>+</button></div></div>';
}
function p8Switch(k, label, on) { return '<button type="button" class="chip" data-mp="p8b" data-k="' + k + '" aria-pressed="' + !!on + '">' + label + '</button>'; }
function p8DrawExtra() {
  var an = P8R.analyze(MP.sel, MP.by), j = +MP.sel._J || 0;
  var h = p8Step('_J', 'Jokers in the hand', j ? '+1 each (not the ones in a joker pair or trio). Big hands count their lower value.' : 'None: +2 No Joker, and big hands count their higher value.', 4);
  if (j >= 2) h += '<div class="chips" style="margin:-4px 0 10px">' + P8R.FANS.filter(function (f) { return f.grp === 4; }).map(function (f) {
    var n = MP.sel[f.id] || 0, off = n === 0 && an.locked[f.id];
    return '<button type="button" class="chip" data-mp="fan" data-id="' + f.id + '" aria-pressed="' + (n > 0) + '"' + (off ? ' aria-disabled="true"' : '') + '><span>' + tesc(f.name) + '</span><span class="pt">+' + f.pts + '</span></button>';
  }).join('') + '</div>';
  var rf = +MP.sel._RF || 0, bf = +MP.sel._BF || 0;
 h += p8Step('_RF', 'Red flowers (seasons)', rf === 4 ? (bf === 4 ? 'All eight flowers: +10 on their own.' : 'All four: +7 (instead of +1 each).') : '+1 each.', 4);
  if (rf && rf < 4) h += '<div class="chips" style="margin:-4px 0 10px">' + p8Switch('_SR', 'One of them is my seat number (+1)', MP.sel._SR) + '</div>';
  h += p8Step('_BF', 'Black flowers (flowers)', bf === 4 ? (rf === 4 ? 'All eight flowers: +10 on their own.' : 'All four: +3.') : 'Only the one of your seat number counts.', 4);
  if (bf && bf < 4) h += '<div class="chips" style="margin:-4px 0 10px">' + p8Switch('_SB', 'One of them is my seat number (+1)', MP.sel._SB) + '</div>';
  $t('mpFl').innerHTML = h;
}
// onUse(result) gets { total, counted, state, valid }; restoreState is { p108: 1, sel }; opts: { min, by: 'hu' | 'zimo', onCancel }
window.openP108PatternModal = function (onUse, restoreState, opts) {
  mpEnsure(); opts = opts || {};
  var by = opts.by === 'zimo' ? 'zimo' : 'hu', start = restoreState && restoreState.p108 && restoreState.sel ? restoreState.sel : (by === 'zimo' ? { SelfDrawn: 1 } : {});
  P8R.setSame(opts.same);   // the seat wind is the round wind: one set of it counts as both
  MP = { R: P8R, p8: true, by: by, sel: P8R.sanitize(start, by), q: '', open: {}, min: opts.min || 0, onUse: onUse, onCancel: opts.onCancel || null, tt: 0 };
  $t('mpTitle').textContent = 'Pick patterns';
  var nt = $t('mpNote'); nt.textContent = opts.note || (by === 'zimo' && !(restoreState && restoreState.sel) ? 'Zi Mo: Self-Drawn is already in.' : ''); nt.hidden = !nt.textContent; $t('mpSearch').value = '';
  mpDraw(); $t('mcrPatModal').hidden = false; $t('mpBody').scrollTop = 0;
};

// the rules modules, for the ruleset pattern settings (syncPatterns in the main script)
window.TBT_R = R; window.TBT_MR = MR;
if (window.syncPatterns) window.syncPatterns(true);
})();
