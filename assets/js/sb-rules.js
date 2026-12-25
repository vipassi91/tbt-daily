/* Tiles by Tiles scoreboard: the HK Classic rules and Poin 108 (points and Pick Tiles), loaded before the scoreboard. */
// HK Classic rules, loaded before the scoreboard so a saved HK game can be shown as soon as the page opens
var HR=(function(){
// Hong Kong Classic: the fan of the Hong Kong scoring sheet (Version 1.3), picked by hand. A fan that sits under another replaces it
// (Full Flush replaces Mixed Flush), some can count more than once (Dragon, wind, seat flower, a full set of flowers), and a few depend on
// how the hand was won (Self-Pick only with Zi Mo, Robbing the Kong only with Hu). Flowers are fan like any other and count toward the minimum.
const GROUPS = ['Win actions', 'Single set type hands', 'Special tile hands', 'Flowers and seasons', 'Special hands'];
const FANS = [
  ['SelfPick', 'Self-Pick', 1, 0, [], 1], ['KongReplacement', 'Win by Kong Replacement', 2, 0, ['SelfPick'], 1], ['DoubleKongReplacement', 'Double Kong Replacement', 9, 0, ['KongReplacement', 'SelfPick'], 1],
  ['ConcealedHand', 'Concealed Hand', 1, 0, [], 1], ['RobbingTheKong', 'Robbing the Kong', 1, 0, [], 1], ['LastTile', 'Last Tile', 1, 0, [], 1],
  ['AllSequences', 'All Sequences', 1, 1, [], 1], ['AllTriplets', 'All Triplets', 3, 1, [], 1], ['AllConcealedTriplets', 'All Concealed Triplets', 8, 1, ['AllTriplets', 'ConcealedHand'], 1], ['AllQuadruplets', 'All Quadruplets', 13, 1, ['AllTriplets'], 1], ['SevenPairs', 'Seven Pairs', 4, 1, ['ConcealedHand'], 1],
  ['Dragon', 'Dragon', 1, 2, [], 2], ['SmallThreeDragons', 'Small Three Dragons', 5, 2, ['Dragon'], 1], ['BigThreeDragons', 'Big Three Dragons', 8, 2, ['Dragon', 'SmallThreeDragons'], 1],
  ['RoundWind', 'Round Wind', 1, 2, [], 1], ['SeatWind', 'Seat Wind', 1, 2, [], 1], ['SmallFourWinds', 'Small Four Winds', 6, 2, ['RoundWind', 'SeatWind'], 1], ['BigFourWinds', 'Big Four Winds', 13, 2, ['RoundWind', 'SeatWind', 'SmallFourWinds'], 1],
  ['MixedFlush', 'Mixed Flush', 3, 2, [], 1], ['FullFlush', 'Full Flush', 7, 2, ['MixedFlush'], 1],
  ['MixedTerminals', 'Mixed Terminals', 4, 2, ['AllTriplets'], 1], ['AllTerminals', 'All Terminals', 13, 2, ['MixedTerminals', 'AllTriplets'], 1], ['AllHonours', 'All Honours', 10, 2, ['MixedTerminals', 'AllTriplets'], 1],
  ['NoFlowers', 'No Flowers or Seasons', 1, 3, [], 1], ['SeatFlower', 'Seat Flower or Season', 1, 3, [], 2], ['AllFlowers', 'All Flowers or All Seasons', 2, 3, [], 1],
  ['SevenFlowers', 'Seven Flowers', 3, 3, [], 1], ['EightFlowers', 'Eight Flowers', 8, 3, ['SevenFlowers'], 1],
  ['BlessingOfHeaven', 'Blessing of Heaven', 13, 4, [], 1], ['BlessingOfEarth', 'Blessing of Earth', 13, 4, [], 1], ['BlessingOfMan', 'Blessing of Man', 13, 4, [], 1], ['NineGates', 'Nine Gates', 13, 4, [], 1], ['ThirteenOrphans', 'Thirteen Orphans', 13, 4, [], 1]
].map(a => ({ id: a[0], name: a[1], pts: a[2], grp: a[3], repl: a[4], max: a[5] }));
const BY = Object.fromEntries(FANS.map(f => [f.id, f]));
const ZIMO_ONLY = ['SelfPick', 'KongReplacement', 'DoubleKongReplacement', 'BlessingOfHeaven', 'BlessingOfMan', 'SevenFlowers', 'EightFlowers'], HU_ONLY = ['RobbingTheKong', 'BlessingOfEarth'];
const NOFL = ['SeatFlower', 'AllFlowers', 'SevenFlowers', 'EightFlowers'];
const TABLE = [1, 2, 4, 8, 16, 24, 32, 48, 64, 96, 128, 192, 256, 384], LIMIT = 13;
// Half Spicy (HK Classic) follows the table; Full Spicy doubles with every fan: 2 to the power of the fan, 8192 at the limit
function points(fan, full) { var f = Math.max(0, Math.min(LIMIT, Math.round(fan) || 0)); return full ? Math.pow(2, f) : TABLE[f]; }
// Ruleset (patterns): fan, how often, Hu or Zi Mo only, switched off, and custom fan of this sub-mode
const BASE_FANS = FANS.map(f => Object.assign({}, f, { repl: f.repl.slice() })), BASE_Z = ZIMO_ONLY.slice(), BASE_H = HU_ONLY.slice();
let OFF = {}, CEXCL = {};
function setWin(id, w) { [ZIMO_ONLY, HU_ONLY].forEach(a => { const k = a.indexOf(id); if (k >= 0) a.splice(k, 1); }); if (w === 'zimo') ZIMO_ONLY.push(id); else if (w === 'hu') HU_ONLY.push(id); }
function apply(P) {
  FANS.length = 0; BASE_FANS.forEach(f => FANS.push(Object.assign({}, f, { repl: f.repl.slice() })));
  Object.keys(BY).forEach(k => delete BY[k]); FANS.forEach(f => { BY[f.id] = f; });
  ZIMO_ONLY.length = 0; BASE_Z.forEach(x => ZIMO_ONLY.push(x)); HU_ONLY.length = 0; BASE_H.forEach(x => HU_ONLY.push(x));
  OFF = {}; CEXCL = {};
  if (!P) return;
  const set = P.set || {};
  Object.keys(set).forEach(id => { const f = BY[id], o = set[id]; if (!f) return; if (o.pts != null) f.pts = +o.pts; if (o.max != null) f.max = +o.max; if (o.off) OFF[id] = 1; if (o.win) setWin(id, o.win === 'both' ? '' : o.win); });
  (P.custom || []).forEach(c => {
    const f = { id: c.id, name: c.name, pts: +c.pts || 0, grp: +c.grp || 0, repl: (c.repl || []).slice(), max: +c.max || 1, custom: true };
    FANS.push(f); BY[f.id] = f; if (c.win && c.win !== 'both') setWin(c.id, c.win);
    (c.excl || []).forEach(x => { (CEXCL[c.id] = CEXCL[c.id] || []).push(x); (CEXCL[x] = CEXCL[x] || []).push(c.id); });
  });
}
function isOff(id) { return !!OFF[id]; }
function analyze(sel, by) {
  const count = id => sel[id] || 0, locked = {}, max = {};
  const lock = (id, why) => { if (!locked[id] && count(id) === 0) locked[id] = why; };
  Object.keys(OFF).forEach(id => lock(id, 'Not used in this mode'));
  Object.keys(CEXCL).forEach(a => { if (count(a)) CEXCL[a].forEach(b => lock(b, 'Does not go with ' + (BY[a] ? BY[a].name : a))); });
  FANS.forEach(f => { if (count(f.id)) f.repl.forEach(r => lock(r, 'Included in ' + f.name)); });
  if (by === 'hu') ZIMO_ONLY.forEach(id => lock(id, 'Only with Zi Mo (self-pick)'));
  if (by === 'zimo') HU_ONLY.forEach(id => lock(id, 'Only when winning from a discard (Hu)'));
  // four sets and a pair: what the picked fan need in pungs and in sequences must fit in four sets
  { const NEED = { AllTriplets: [4, 0], AllConcealedTriplets: [4, 0], AllQuadruplets: [4, 0], Dragon: [1, 0], SmallThreeDragons: [2, 0], BigThreeDragons: [3, 0], RoundWind: [1, 0], SeatWind: [1, 0],
      SmallFourWinds: [3, 0], BigFourWinds: [4, 0], KongReplacement: [1, 0], DoubleKongReplacement: [2, 0], AllSequences: [0, 4] };
    const nd = (id, n) => { const x = NEED[id]; return !x ? [0, 0] : id === 'Dragon' ? [Math.max(1, n || 1), 0] : x; };
    let P = 0, C = 0, pBy = null, cBy = null; FANS.forEach(f => { if (!count(f.id)) return; const n = nd(f.id, count(f.id)); if (n[0] > P) { P = n[0]; pBy = f.id; } if (n[1] > C) { C = n[1]; cBy = f.id; } });
    if (P || C) FANS.forEach(f => { const n = nd(f.id, 1); if (!n[0] && !n[1]) return; if (Math.max(P, n[0]) + Math.max(C, n[1]) > 4) { const by = n[0] > n[1] ? (cBy || pBy) : (pBy || cBy); lock(f.id, 'Needs more than four sets with ' + (BY[by] ? BY[by].name : by)); } }); }
  const SETS = ['AllSequences', 'AllTriplets', 'AllConcealedTriplets', 'AllQuadruplets', 'Dragon', 'SmallThreeDragons', 'BigThreeDragons', 'RoundWind', 'SeatWind', 'SmallFourWinds', 'BigFourWinds', 'KongReplacement', 'DoubleKongReplacement', 'NineGates', 'ThirteenOrphans'];
  if (count('SevenPairs')) SETS.forEach(id => lock(id, 'Seven Pairs has no sets'));
  if (SETS.some(id => count(id))) lock('SevenPairs', 'Seven Pairs has no sets');
  if (count('SevenFlowers') || count('EightFlowers')) FANS.forEach(f => { if (f.id !== 'SevenFlowers' && f.id !== 'EightFlowers') lock(f.id, 'A win on seven or eight flowers counts only the flowers'); });
  else if (FANS.some(f => f.id !== 'SevenFlowers' && f.id !== 'EightFlowers' && count(f.id))) { lock('SevenFlowers', 'Counts on its own: clear the other fan first'); lock('EightFlowers', 'Counts on its own: clear the other fan first'); }
  if (count('NoFlowers')) NOFL.forEach(id => lock(id, 'Not with No Flowers or Seasons'));
  if (NOFL.some(id => count(id))) lock('NoFlowers', 'Flowers or seasons are picked');
  if (count('SevenPairs')) ['AllSequences'].forEach(id => lock(id, 'Seven Pairs has no sets'));
  FANS.forEach(f => { max[f.id] = locked[f.id] ? 0 : f.max; });
  return { locked, max };
}
function toggle(sel, id, by) {
  const f = BY[id]; if (!f) return { sel };
  const an = analyze(sel, by), n = sel[id] || 0;
  if (n === 0 && an.locked[id]) return { sel, why: an.locked[id] };
  const out = Object.assign({}, sel);
  const mx = id === 'SeatFlower' && sel.AllFlowers ? 1 : f.max;   // a full set takes the place of that set's seat flower: one seat flower at most beside it
  if (n >= mx) delete out[id]; else out[id] = n + 1;
  if (id === 'AllFlowers' && out.AllFlowers && out.SeatFlower > 1) out.SeatFlower = 1;
  if (out[id]) { f.repl.forEach(r => delete out[r]); if (id === 'NoFlowers') NOFL.forEach(r => delete out[r]); if (NOFL.indexOf(id) >= 0) delete out.NoFlowers; }
  return { sel: out };
}
function sanitize(sel, by) { let out = {}; Object.keys(sel || {}).forEach(id => { if (BY[id]) { const r = toggle(out, id, by); if (!r.why) { out = r.sel; const n = Math.min(id === 'SeatFlower' && out.AllFlowers ? 1 : BY[id].max, sel[id] || 0); if (out[id]) out[id] = n; } } }); return out; }
function total(sel, min, full) {
  const counted = []; let fan = 0;
  FANS.forEach(f => { const n = sel[f.id] || 0; if (!n) return; const p = f.pts * n; fan += p; counted.push({ id: f.id, label: f.name, count: n, p: p }); });
  return { counted, fan, patternPoints: fan, flowers: 0, valid: fan >= (min || 0), pays: points(fan, full), limit: fan >= LIMIT };
}
return { FANS, BY, GROUPS, TABLE, LIMIT, points, analyze, toggle, sanitize, total, apply, isOff };
})();
window.HR=HR;   // the scoreboard's own script uses it to turn fan into points
// Poin 108 (PB ORAMA, Panduan Lengkap Nov 2026): the points of a winning hand, picked by hand. Where the full and the short guide differ, the full guide is followed.
// A big hand is worth more without a joker (with / without), and then it does not also get No Joker (+2). Jokers: +1 each, except the ones in a joker pair or trio.
// Flowers: +1 each red flower, +1 a flower of your seat (red or black); all four red +7 and all four black +3 (they take the place of the single ones), all eight +10 alone.
// State: sel = {<pattern id>: count, _J: jokers in the hand, _RF: red flowers, _BF: black flowers, _SR: a red flower of your seat, _SB: a black flower of your seat}
var P8R=(function(){
var GROUPS=['Hand patterns','Big hands (with a joker / without)','How you won','Sets and pairs','Jokers','Hand without honors'];
var FANS=[
 {id:'AllSeq',name:'All Sequences',grp:0,pts:2,note:'No dragon, no wind of the round or your seat'},
 {id:'AllTrip',name:'All Triplets',grp:0,pts:3},
 {id:'MixFlush',name:'Mixed Flush',grp:0,pts:3},
 {id:'PureSeq',name:'Pure Sequence (1 to 9)',grp:0,pts:3},
 {id:'MixTerm',name:'Mixed Terminals',grp:0,pts:3},
 {id:'Small3D',name:'Small Three Dragons',grp:0,pts:3},
 {id:'SevenPairs',name:'Seven Pairs',grp:1,pts:10,pn:20},
 {id:'AllFlush',name:'All Flush',grp:1,pts:15,pn:25},
 {id:'Big3D',name:'Big Three Dragons',grp:1,pts:20,pn:30},
 {id:'AllHonors',name:'All Honors',grp:1,pts:20,pn:30},
 {id:'AllTerm',name:'All Terminals',grp:1,pts:20,pn:30},
 {id:'Small4W',name:'Small Four Winds',grp:1,pts:25,pn:35},
 {id:'Big4W',name:'Big Four Winds',grp:1,pts:30,pn:40},
 {id:'Orphans',name:'Thirteen Orphans',grp:1,pts:30,pn:40},
 {id:'NineGates',name:'Nine Gates',grp:1,pts:30,pn:40},
 {id:'AllQuads',name:'All Quads',grp:1,pts:40,pn:50},
 {id:'SelfDrawn',name:'Self-Drawn',grp:2,pts:1,win:'zimo'},
 {id:'Closed',name:'Closed Hand',grp:2,pts:1},
 {id:'PureWall',name:'Pure Win from Wall',grp:2,pts:3,win:'zimo'},
 {id:'RedD',name:'Red Dragon set',grp:3,pts:2,max:2},
 {id:'OtherD',name:'White or Green Dragon set',grp:3,pts:1,max:4},
 {id:'RoundW',name:'Round Wind set',grp:3,pts:1,max:2},
 {id:'SeatW',name:'Seat Wind set',grp:3,pts:1,max:2},
 {id:'Pair28',name:'Pair of 2s or 8s',grp:3,pts:1},
 {id:'JokerPair',name:'Joker Pair',grp:4,pts:10,need:2},
 {id:'JokerTrio',name:'Joker Trio',grp:4,pts:20,need:3},
 {id:'FourJokers',name:'Four Jokers',grp:4,pts:10,need:4},
 {id:'NoFlHon',name:'No Flowers, No Honors',grp:5,pts:2}
];
var BY={};FANS.forEach(function(f){BY[f.id]=f;});
var STRUCT=['AllSeq','AllTrip','PureSeq','Small3D','SevenPairs','Big3D','Small4W','Big4W','Orphans','NineGates','AllQuads','RedD','OtherD','RoundW','SeatW'];
// pairs that do not go together: the rules of the guide, and hands that cannot be both
var EX=[['SevenPairs','Pair28'],['Big3D','RedD'],['Big3D','OtherD'],['AllHonors','AllTrip'],['AllHonors','RedD'],['AllHonors','OtherD'],['AllHonors','RoundW'],['AllHonors','SeatW'],
 ['Small4W','RoundW'],['Small4W','SeatW'],['Big4W','AllTrip'],['Big4W','RoundW'],['Big4W','SeatW'],['NineGates','AllFlush'],['AllQuads','AllTrip'],['PureWall','SelfDrawn'],['PureWall','Closed'],['JokerPair','Pair28'],
 ['JokerPair','JokerTrio'],['FourJokers','JokerPair'],['FourJokers','JokerTrio'],['AllSeq','AllTrip'],['AllSeq','AllQuads'],['AllSeq','Small3D'],['AllSeq','Big3D'],['AllSeq','Small4W'],['AllSeq','Big4W'],['AllSeq','AllHonors'],
 ['AllSeq','RedD'],['AllSeq','OtherD'],['AllSeq','RoundW'],['AllSeq','SeatW'],['AllSeq','MixTerm'],['AllSeq','AllTerm'],['MixFlush','AllFlush'],['MixFlush','NineGates'],['MixTerm','AllTerm'],['Small3D','Big3D'],['Small4W','Big4W'],
 ['NoFlHon','AllHonors'],['NoFlHon','MixFlush'],['NoFlHon','MixTerm'],['NoFlHon','Small3D'],['NoFlHon','Big3D'],['NoFlHon','Small4W'],['NoFlHon','Big4W'],['NoFlHon','Orphans'],['NoFlHon','RedD'],['NoFlHon','OtherD'],['NoFlHon','RoundW'],['NoFlHon','SeatW']];
STRUCT.forEach(function(a){if(a!=='SevenPairs')EX.push(['SevenPairs',a]);if(a!=='Orphans')EX.push(['Orphans',a]);});
['MixFlush','AllFlush','AllHonors','AllTerm','MixTerm','Pair28'].forEach(function(a){EX.push(['Orphans',a]);});
function clash(a,b){for(var i=0;i<EX.length;i++)if((EX[i][0]===a&&EX[i][1]===b)||(EX[i][0]===b&&EX[i][1]===a))return true;return false;}
function J(sel){return Math.max(0,Math.min(4,+sel._J||0));}
// A tile has 4 copies, but a joker can stand for any tile, so with jokers one tile can be there up to 8 times:
// two Red Dragon sets (6 red: at least 2 jokers), three or four White/Green sets, two sets of one wind.
// SAME: the seat wind is the round wind (then a set of it is both Round Wind and Seat Wind), set by the window that opens.
var SAME=false;
function setSame(v){SAME=!!v;}
function cost(n){return Math.max(0,3*n-4);}   // jokers needed for n sets of one tile
function jokersNeeded(sel){
  var r=sel.RedD||0,o=sel.OtherD||0,rw=sel.RoundW||0,sw=sel.SeatW||0,need=cost(r);
  if(sel.Small3D&&r)need+=o>2?99:cost(o);   // Small Three Dragons with red sets: the other sets are all of one colour (the pair is the third dragon)
  else need+=o<=2?0:o===3?2:o===4?4:99;     // white and green: two sets of each colour at most
  need+=SAME?cost(Math.max(rw,sw)):cost(rw)+cost(sw);
  if(r+o+(SAME?Math.max(rw,sw):rw+sw)>4)need=99;   // a hand has 4 sets
  return need;
}
function freeJokers(sel){if(sel.FourJokers)return 0;return J(sel)-(sel.JokerPair?2:0)-(sel.JokerTrio?3:0);}   // jokers that can stand for another tile
var MULTI=['RedD','OtherD','RoundW','SeatW'];
// the most sets of this pattern the jokers allow, with the rest as picked
function maxOf(sel,id){var f=BY[id],m=f.max||1;if(MULTI.indexOf(id)<0)return m;var free=freeJokers(sel);
  for(;m>1;m--){var t=Object.assign({},sel);t[id]=m;if(jokersNeeded(t)<=free)break;}return m;}
// fewer jokers (or a joker pair or trio picked) can leave too many sets: take sets away until it fits
function trim(sel){var out=Object.assign({},sel),order=['OtherD','SeatW','RoundW','RedD'],k=0;
  while(jokersNeeded(out)>freeJokers(out)&&k<20){for(var i=0;i<order.length;i++){var id=order[i];if((out[id]||0)>1){out[id]--;break;}}k++;}return out;}
function analyze(sel,by){
  var locked={},max={};
  FANS.forEach(function(f){
    max[f.id]=maxOf(sel,f.id);
    if(f.win==='zimo'&&by!=='zimo'){locked[f.id]='Only with Zi Mo';return;}
    if(f.need&&J(sel)<f.need){locked[f.id]='Needs '+f.need+' jokers in the hand';return;}
    if(f.id==='NoFlHon'&&((+sel._RF||0)+(+sel._BF||0))>0){locked[f.id]='Not with flowers';return;}
    Object.keys(sel).forEach(function(k){if(k.charAt(0)!=='_'&&sel[k]>0&&k!==f.id&&clash(k,f.id))locked[f.id]='Does not go with '+BY[k].name;});
    // a joker pair or trio takes jokers that a second set of one tile needs
    if(!locked[f.id]&&f.grp===4&&!sel[f.id]){var t=Object.assign({},sel);t[f.id]=1;if(jokersNeeded(t)>freeJokers(t))locked[f.id]='The jokers already make a second set of one tile';}
  });
  return {locked:locked,max:max};
}
function toggle(sel,id,by){
  var f=BY[id];if(!f)return {sel:sel};var out=Object.assign({},sel),n=out[id]||0;
  var an=analyze(sel,by);
  if(n>=an.max[id]){delete out[id];return {sel:out};}
  if(an.locked[id])return {why:an.locked[id]};
  out[id]=n+1;return {sel:trim(out)};
}
// steppers and switches: jokers, flowers
function setv(sel,k,v,by){
  var out=Object.assign({},sel),lim={_J:4,_RF:4,_BF:4,_SR:1,_SB:1}[k];if(lim==null)return out;
  v=Math.max(0,Math.min(lim,v));if(v)out[k]=v;else delete out[k];
  if(!out._RF)delete out._SR;if(!out._BF)delete out._SB;
  if((out._RF||0)+(out._BF||0))delete out.NoFlHon;
  FANS.forEach(function(f){if(f.need&&J(out)<f.need)delete out[f.id];});
  return trim(out);
}
function sanitize(sel,by){var out={};['_J','_RF','_BF','_SR','_SB'].forEach(function(k){if(sel&&sel[k])out=setv(out,k,+sel[k]);});Object.keys(sel||{}).forEach(function(id){if(BY[id]){var r=toggle(out,id,by);if(!r.why){out=r.sel;if(sel[id]>1&&BY[id].max>1)out[id]=Math.min(maxOf(out,id),sel[id]);}}});return out;}
function total(sel,min){
  var counted=[],t=0,j=J(sel),big=false;
  function add(id,label,count,p){if(!p)return;t+=p;counted.push({id:id,label:label,count:count,p:p});}
  FANS.forEach(function(f){var n=sel[f.id]||0;if(!n||f.grp===4)return;if(f.grp===1)big=true;add(f.id,f.name,n,(f.pn&&!j?f.pn:f.pts)*n);});
  if(sel.FourJokers)add('FourJokers','Four Jokers',1,10);
  else{var used=(sel.JokerPair?2:0)+(sel.JokerTrio?3:0),one=Math.max(0,j-used);
    if(sel.JokerPair)add('JokerPair','Joker Pair',1,10);if(sel.JokerTrio)add('JokerTrio','Joker Trio',1,20);if(one)add(null,'Joker',one,one);}
  if(!j&&!big)add(null,'No Joker',1,2);
  var rf=+sel._RF||0,bf=+sel._BF||0,seat=0;
  if(rf===4&&bf===4)add(null,'Eight Flowers',1,10);
  else{
    if(rf===4)add(null,'Four Red Flowers',1,7);else{if(rf)add(null,'Red Flower',rf,rf);if(sel._SR)seat++;}
    if(bf===4)add(null,'Four Black Flowers',1,3);else if(sel._SB)seat++;
    if(seat)add(null,'Flower of Your Seat',seat,seat);
  }
  return {counted:counted,total:t,valid:t>=(min||0)};
}
return {FANS:FANS,BY:BY,GROUPS:GROUPS,analyze:analyze,toggle:toggle,setv:setv,sanitize:sanitize,total:total,setSame:setSame,jokersNeeded:jokersNeeded};
})();
window.P8R=P8R;
// Poin 108, Pick Tiles: from the tiles of a winning hand to the patterns of P8R. Jokers are wild: every copy of the joker tile in the hand
// (the tile after the indicator) and the flower jokers. The hand is read every way it can be split, and the way worth most is suggested.
// Tiles 0-26 suited (9 each), 27-30 East South West North, 31 Red dragon, 32 Green dragon, 33 White dragon.
var P8T=(function(){
function jokerOf(ind){if(ind==null||ind<0)return null;if(ind<27)return ind-ind%9+(ind%9+1)%9;if(ind<31)return 27+(ind-27+1)%4;return 31+(ind-31+1)%3;}
function suit(t){return t<27?Math.floor(t/9):-1;}
function rank(t){return t<27?t%9+1:0;}
function term(t){return t<27&&(t%9===0||t%9===8);}
function rpt(t,n){var a=[];for(var k=0;k<n;k++)a.push(t);return a;}
// all ways to split the concealed tiles (counts c, j jokers) into `need` sets and one pair
function splits(c,j,need,pair,acc,out){
  if(out.length>400)return;
  var i=0;while(i<34&&!c[i])i++;
  if(i===34){
    var left=j-(pair?0:2);if(left<0||left!==need*3)return;
    var g=acc.slice();for(var k=0;k<need;k++)g.push({t:'trip',tile:null,wild:true});if(!pair)g.push({t:'pair',tile:null,wild:true});out.push(g);return;
  }
  // a set of three alike
  if(need>0){var n=Math.min(c[i],3),jk=3-n;if(jk<=j){c[i]-=n;acc.push({t:'trip',tile:i,jk:jk,js:rpt(i,jk)});splits(c,j-jk,need-1,pair,acc,out);acc.pop();c[i]+=n;}}
  // the pair
  if(!pair){var n2=Math.min(c[i],2),jk2=2-n2;if(jk2<=j){c[i]-=n2;acc.push({t:'pair',tile:i,jk:jk2,js:rpt(i,jk2)});splits(c,j-jk2,need,true,acc,out);acc.pop();c[i]+=n2;}}
  // a run: tile i is its lowest natural tile, the places below it are jokers
  if(need>0&&i<27)for(var s=i-2;s<=i;s++){
    if(s<0||suit(s)!==suit(i)||s%9>6)continue;
    var use=[],jk3=0,ok=true,js3=[];
    for(var p=s;p<s+3;p++){if(p<i){jk3++;js3.push(p);}else if(c[p]>0)use.push(p);else{jk3++;js3.push(p);}}
    if(use.indexOf(i)<0||jk3>j||!ok)continue;
    use.forEach(function(p){c[p]--;});acc.push({t:'seq',tile:s,jk:jk3,js:js3});splits(c,j-jk3,need-1,pair,acc,out);acc.pop();use.forEach(function(p){c[p]++;});
  }
}
// the patterns of one reading of the hand
function readHand(groups,info){
  var sel={},sets=groups.filter(function(g){return g.t!=='pair';}),pair=groups.filter(function(g){return g.t==='pair';})[0];
  var tiles=[];groups.forEach(function(g){if(g.wild)return;if(g.t==='seq')tiles.push(g.tile,g.tile+1,g.tile+2);else tiles.push(g.tile);});
  var hon=tiles.some(function(t){return t>=27;}),suits={};tiles.forEach(function(t){if(t<27)suits[suit(t)]=1;});var ns=Object.keys(suits).length;
  var trips=sets.filter(function(g){return g.t==='trip'||g.t==='quad';});
  var setOf=function(t){return trips.filter(function(g){return g.tile===t;}).length;};
  // with jokers one tile can make two sets (up to 8 copies): each set counts, but Three Dragons and Four Winds need different tiles
  var kinds=function(a,b){var k={};trips.forEach(function(g){if(g.tile>=a&&g.tile<b)k[g.tile]=1;});return Object.keys(k).length;};
  var dragonSets=kinds(31,34),windSets=kinds(27,31);
  if(sets.every(function(g){return g.t==='seq';})&&!tiles.some(function(t){return t>=31||t===27+info.seat||t===27+info.round;}))sel.AllSeq=1;
  if(trips.length===4)sel.AllTrip=1;
  if(ns===1&&hon)sel.MixFlush=1;
  if(ns===1&&!hon&&tiles.length)sel.AllFlush=1;
  [0,9,18].forEach(function(b){if([0,3,6].every(function(o){return sets.some(function(g){return g.t==='seq'&&g.tile===b+o;});}))sel.PureSeq=1;});
  if(tiles.length&&tiles.every(function(t){return t>=27||term(t);})&&!sets.some(function(g){return g.t==='seq';})){if(hon&&tiles.some(term))sel.MixTerm=1;if(!hon)sel.AllTerm=1;}
  if(tiles.length&&tiles.every(function(t){return t>=27;}))sel.AllHonors=1;
  if(dragonSets===2&&pair&&pair.tile>=31&&!setOf(pair.tile))sel.Small3D=1;if(dragonSets===3)sel.Big3D=1;
  if(windSets===3&&pair&&pair.tile>=27&&pair.tile<31&&!setOf(pair.tile))sel.Small4W=1;if(windSets===4)sel.Big4W=1;
  if(sets.filter(function(g){return g.t==='quad';}).length===4)sel.AllQuads=1;
  if(setOf(31))sel.RedD=setOf(31);var od=setOf(32)+setOf(33);if(od)sel.OtherD=od;
  if(setOf(27+info.round))sel.RoundW=setOf(27+info.round);if(setOf(27+info.seat))sel.SeatW=setOf(27+info.seat);
  if(pair&&!pair.wild&&pair.tile<27&&(rank(pair.tile)===2||rank(pair.tile)===8))sel.Pair28=1;
  if(info.dc){if(pair&&info.dc[pair.tile]>=2)sel.JokerPair=1;if(sets.some(function(g){return g.t==='trip'&&info.dc[g.tile]>=3;}))sel.JokerTrio=1;}
  if(pair&&pair.wild)sel.JokerPair=1;if(sets.some(function(g){return g.wild;}))sel.JokerTrio=1;
  if(!hon&&!info.fl)sel.NoFlHon=1;
  var jkl=[];groups.forEach(function(g){if(g.wild)jkl.push(g.t);else if(g.js)jkl=jkl.concat(g.js);});sel.__jk=jkl;
  return sel;
}
function special(c,j,info){
  var out=[],n=0,i;for(i=0;i<34;i++)n+=c[i];
  // seven pairs: pairs of the tiles held, the odd ones matched with a joker, the jokers left in pairs
  var singles=0;for(i=0;i<34;i++)singles+=c[i]%2;
  if(singles<=j&&(j-singles)%2===0){var s={SevenPairs:1},hon=false,suits={};for(i=0;i<34;i++)if(c[i]){if(i>=27)hon=true;else suits[suit(i)]=1;}
    var ns=Object.keys(suits).length;if(ns===1&&!hon)s.AllFlush=1;if(ns===1&&hon)s.MixFlush=1;if(j-singles>=2||(info.dc&&info.dc.some(function(d,q){return d>=2&&c[q]>=2;})))s.JokerPair=1;var sj=[];for(i=0;i<34;i++)if(c[i]%2)sj.push(i);for(i=0;i<(j-singles)/2;i++)sj.push('pair');s.__jk=sj;if(!hon&&!info.fl)s.NoFlHon=1;
    var all=[];for(i=0;i<34;i++)if(c[i])all.push(i);if(all.length&&all.every(function(t){return t>=27||term(t);})){if(hon&&all.some(term))s.MixTerm=1;if(!hon)s.AllTerm=1;}if(all.length&&all.every(function(t){return t>=27;}))s.AllHonors=1;
    out.push(s);}
  // thirteen orphans: one of each terminal and honor, one of them twice
  var OR=[0,8,9,17,18,26,27,28,29,30,31,32,33],miss=0,extra=0,other=0;for(i=0;i<34;i++){if(OR.indexOf(i)>=0){if(!c[i])miss++;else extra+=c[i]-1;}else other+=c[i];}
  if(!other&&extra<=1&&miss+(1-extra)===j){var oj=OR.filter(function(t){return !c[t];});if(!extra)oj.push('orph');out.push({Orphans:1,__jk:oj});}
  // nine gates: one suit, 1112345678999 and one more of the suit
  [0,9,18].forEach(function(b){var o=0,need=0,k;for(k=0;k<34;k++)if(c[k]&&(k<b||k>=b+9))o++;if(o)return;var want=[3,1,1,1,1,1,1,1,3];for(k=0;k<9;k++)need+=Math.max(0,want[k]-c[b+k]);if(need<=j&&n+j===14){var gj=[];for(k=0;k<9;k++)gj=gj.concat(rpt(b+k,Math.max(0,want[k]-c[b+k])));if(j>need)gj.push('suit'+b);out.push({NineGates:1,__jk:gj});}});
  return out;
}
var ORDER=null;
// the sel worth most among all the readings, kept clear of patterns that do not go together (the bigger one stays)
function bestOf(cands,base,min){
  if(!ORDER)ORDER=P8R.FANS.slice().sort(function(a,b){return (b.pn||b.pts)-(a.pn||a.pts);});
  var best=null;
  cands.forEach(function(s){
    var sel=Object.assign({},base);
    ORDER.forEach(function(f){if(!s[f.id])return;for(var k=0;k<s[f.id];k++){var r=P8R.toggle(sel,f.id,base._by);if(r.why)break;sel=r.sel;}});
    var t=P8R.total(sel,min);if(!best||t.total>best.total)best={sel:sel,total:t.total,counted:t.counted,valid:t.valid,jk:s.__jk||[]};
  });
  return best;
}
// inp: {hand:[tiles], melds:[{type,tile,concealed}], joker: tile or null, fj: flower jokers, by, seat, round, rf, bf, sr, sb, min}
function analyze(inp){
  P8R.setSame(inp.seat!=null&&inp.seat===inp.round);   // a set of the wind that is both seat and round counts as both
  var jt=inp.joker,c=new Array(34).fill(0),j=+inp.fj||0;
  inp.hand.forEach(function(t){if(t===jt)j++;else c[t]++;});
  var info={seat:inp.seat,round:inp.round,fl:(inp.rf||0)+(inp.bf||0)},js=j,decl=inp.decl;
  // the jokers declared: each one is the tile the player named, and is read as that tile; the jokers still score as jokers
  if(decl){if(decl.length!==j||decl.some(function(t){return t==null;}))return null;var dc=new Array(34).fill(0);decl.forEach(function(t){c[t]++;dc[t]++;});info.dc=dc;js=0;}
  var base={_by:inp.by};if(j)base._J=Math.min(4,j);if(inp.rf)base._RF=inp.rf;if(inp.bf)base._BF=inp.bf;if(inp.sr)base._SR=1;if(inp.sb)base._SB=1;
  var closed=inp.melds.every(function(m){return m.concealed;});
  var common={};if(inp.by==='zimo')common.SelfDrawn=1;if(closed)common.Closed=1;if(closed&&inp.by==='zimo')common.PureWall=1;
  var melds=inp.melds.map(function(m){return {t:m.type==='chi'?'seq':m.type==='pong'?'trip':'quad',tile:m.tile};});
  var cands=[],sp=[];splits(c.slice(),js,4-melds.length,false,[],sp);
  sp.forEach(function(g){cands.push(Object.assign({},common,readHand(melds.concat(g),info)));});
  if(!melds.length)special(c,js,info).forEach(function(s){cands.push(Object.assign({},common,s));});
  if(j>=4)cands.push(Object.assign({FourJokers:1,__jk:['four']},inp.by==='zimo'?{SelfDrawn:1}:{}));
  delete base._by;var b2=Object.assign({},base);b2._by=inp.by;
  if(!cands.length)return null;
  var r=bestOf(cands,b2,inp.min);if(r){delete r.sel._by;if(decl&&!r.sel.FourJokers)r.jk=decl.slice();}
  return r;
}
// what the jokers stand for, in words: "4 bamboo, 7 characters", "3 jokers as a set"
function jokerText(l,name){
  var n={},order=[],w={trip:0,pair:0};
  (l||[]).forEach(function(x){if(x==='trip'||x==='pair'){w[x]++;return;}var k=String(x);if(!n[k]){n[k]=0;order.push(k);}n[k]++;});
  var out=order.map(function(k){var lab=k==='four'?'four jokers, a win on their own':k==='orph'?'any of the thirteen (the pair)':/^suit/.test(k)?'any '+['dots','bamboo','characters'][+k.slice(4)/9]+' tile':/^pair$/.test(k)?'':name(+k);return lab+(n[k]>1&&k!=='four'?' \u00d7'+n[k]:'');}).filter(Boolean);
  for(var a=0;a<w.trip;a++)out.push('3 jokers as a set');for(var b=0;b<w.pair;b++)out.push('2 jokers as a pair');
  return out.join(', ');
}
return {analyze:analyze,jokerOf:jokerOf,jokerText:jokerText};
})();
window.P8T=P8T;
