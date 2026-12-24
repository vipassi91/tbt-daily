/* Tiles by Tiles scoreboard: the Pick Patterns window (TBT patterns). */
(function(){
  function $(id){return document.getElementById(id);}
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}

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

  // Once a tier/bonus section has been open for any reason (a pick inside it, or the user opening
  // it by hand), it stays open on re-render even if the picks inside it later drop to zero -- only
  // the user collapsing it by hand should close it.
  var openSections={};
  function sectionOpen(key,hasSelection){
    if(window.PP2&&openSections[key]===undefined)return true;   // few patterns: every group open, no extra tap
    if(openSections[key]===undefined){
      if(hasSelection)openSections[key]=true;
      return hasSelection;
    }
    return openSections[key];
  }

  function tierSection(tier,hasML,hasNonML,selSet,effMap,gardenSel){
    var idxs=[];PATTERNS.forEach(function(p,i){if(p.t===tier)idxs.push(i);});
    var n=idxs.filter(function(i){return pat.sel[i];}).length;
    var isOpen=sectionOpen(tier,n>0);
    var h='<details class="pattier" data-tier="'+tier+'"'+(isOpen?' open':'')+'><summary>'+TIER_LABEL[tier]+(n?' <span class="pn">'+n+' picked</span>':'')+'</summary><div class="chips">';
    var isMLTier=(tier==='m'||tier==='l');
    idxs=idxs.filter(function(i){return !PAT_OFF[i];});
    idxs.forEach(function(i){
      var p=PATTERNS[i];
      var count=pat.sel[i]||0;
      var dis=(hasML&&!count)||(isML(i)&&hasNonML&&!count)||(gardenSel&&!count)||(!count&&lockedOutBySelection(i,selSet));
      var disp=(effMap[i]!=null)?effMap[i]:p.p;
      h+='<button type="button" class="chip" data-a="sel" data-v="'+i+'" aria-pressed="'+(count>0)+'"'+(dis?' disabled':'')+'><span>'+esc(p.n)+(count>1?' (\u00d7'+count+')':'')+'</span><span class="ptv">'+disp+'</span></button>';
    });
    return h+'</div></details>';
  }

  function renderBox(){
    var selIdx=[];Object.keys(pat.sel).forEach(function(k){if(pat.sel[k])selIdx.push(+k);});
    var selSet={};selIdx.forEach(function(i){selSet[i]=true;});
    var hasML=selIdx.some(isML);
    var hasNonML=selIdx.some(function(i){return !isML(i);});
    var bonusDis=hasML||(!hasML&&bonusLocked(selIdx));
    var gardenSel=GARDEN_WIN_IDX.some(function(i){return pat.flo[i];});
    var otherPicks=selIdx.length>0||countSel(pat.win,WINB.length)>0;
    var effMap={};effectivePoints(selIdx).forEach(function(it){effMap[it.i]=it.p;});
    var h='';
    ['b','a','e','m','l'].forEach(function(tier){h+=tierSection(tier,hasML,hasNonML,selSet,effMap,gardenSel);});
    var nFlo=countSel(pat.flo,FLOWERS_B.length);
    var floOpen=sectionOpen('flo',nFlo>0);
    h+='<details class="pattier" data-tier="flo"'+(floOpen?' open':'')+'><summary>Flower / season bonus'+(nFlo?' <span class="pn">'+nFlo+' picked</span>':'')+'</summary><div class="chips">';
    var floSelIdx=-1;Object.keys(pat.flo).forEach(function(k){if(pat.flo[k])floSelIdx=+k;});
    FLOWERS_B.forEach(function(fl,i){
      if(FLO_OFF[i])return;
      var c=pat.flo[i]||0;
      var dis=(bonusDis&&!c)||(floSelIdx>=0&&floSelIdx!==i)||(GARDEN_WIN_IDX.indexOf(i)>=0&&!c&&otherPicks);
      h+='<button type="button" class="chip" data-a="flo" data-v="'+i+'" aria-pressed="'+(c>0)+'"'+(dis?' disabled':'')+'><span>'+esc(fl.n)+(c>1?' (\u00d7'+c+')':'')+'</span><span class="ptv">'+fl.p*(c||1)+'</span></button>';
    });
    h+='</div></details>';
    var nWin=countSel(pat.win,WINB.length);
    var winOpen=sectionOpen('win',nWin>0);
    h+='<details class="pattier" data-tier="win"'+(winOpen?' open':'')+'><summary>Win condition bonus'+(nWin?' <span class="pn">'+nWin+' picked</span>':'')+'</summary><div class="chips">';
    WINB.forEach(function(w,i){if(WIN_OFF[i])return;var twin=(i===WIN_REPL&&!!pat.win[WIN_DOUBLE])||(i===WIN_DOUBLE&&!!pat.win[WIN_REPL]);var dis=((bonusDis||gardenSel)&&!pat.win[i])||twin;h+='<button type="button" class="chip" data-a="win" data-v="'+i+'" aria-pressed="'+(!!pat.win[i])+'"'+(dis?' disabled':'')+(twin?' title="Replacement Tile and Double Replacement Tile cannot be combined"':'')+'><span>'+esc(w.n)+'</span><span class="ptv">'+w.p+'</span></button>';});
    h+='</div></details>';
    if(floSelIdx>=0)h+='<p class="hint">Only one flower/season bonus applies at a time, so picking one locks the others.</p>';
    if(gardenSel)h+='<p class="hint">Win By Royal Garden and Win By Imperial Garden count on their own, so every other pattern and bonus is locked while one of them is picked.</p>';
    else if(otherPicks)h+='<p class="hint">Win By Royal Garden and Win By Imperial Garden can only be picked on their own, so they are locked while anything else is picked.</p>';
    if(hasML)h+='<p class="hint">'+PATTERNS[selIdx.filter(isML)[0]].n+' stands alone: it doesn\u2019t stack with anything else, including the flower and win-condition bonuses below; those are locked.</p>';
    else if(hasNonML)h+='<p class="hint">Master and Legendary patterns that stand alone are locked while another pattern is picked.</p>';
    if(!hasML){
      if(bonusDis)h+='<p class="hint">Pattern points alone are already above '+STACK+', so flower and win-condition bonuses below are locked and can\u2019t be added.</p>';
      if(selSet[IDX.HALFTERM])h+='<p class="hint">Half Terminals already guarantees All Pong and Half Outside, so those are locked.</p>';
      if(selSet[IDX.SEVENPAIRS])h+='<p class="hint">Seven Pairs only stacks with All Simples, Half Flush, Full Flush and Half Terminals; everything else is locked.</p>';
      if(selSet[IDX.ALLTYPES])h+='<p class="hint">With All Types, Pong Of Dragon can only be picked once.</p>';
      if(selSet[IDX.SPLITSTRAIGHT])h+='<p class="hint">Split Straight only stacks with All Types, Concealed Hand and All Sequences / Chi; everything else is locked.</p>';
      if(selSet[IDX.SCATTEREDSTARS])h+='<p class="hint">Scattered Stars doesn\u2019t stack with any other pattern; only the flower and win-condition bonuses below still apply.</p>';
    }
    $('pkBox').innerHTML=h;
    $('pkBox').querySelectorAll('details[data-tier]').forEach(function(d){
      d.addEventListener('toggle',function(){openSections[d.dataset.tier]=d.open;});
    });
  }

  function fmtItems(items){return items.map(function(it){return it.label+' +'+it.p+((it.count&&it.count>1)?' (\u00d7'+it.count+')':'');}).join(', ');}

  var PP_MIN=0;
  function ppItemKey(label){var i=patIdxByName(label);if(i>=0)return 's'+i;i=floIdxByName(label);if(i>=0)return 'f'+i;for(var k=0;k<WINB.length;k++)if(WINB[k].n===label)return 'w'+k;return null;}
  function renderTotal(){
    if(window.PP2)return renderTotalPP();
    var r=computeTotal();
    var h='Faan total <b>'+r.total+'</b> '+(r.total===1?'faan':'faan');
    h+='<div class="pkrow"><b class="cnt">Counted:</b> '+(r.counted.length?fmtItems(r.counted):'nothing picked yet')+'</div>';
    if(r.excluded.length)h+='<div class="pkrow excl"><b class="cnt">Excluded by the '+STACK+'-point stacking cutoff:</b> '+fmtItems(r.excluded)+'</div>';
    if(r.bonusTrimmed&&r.bonusTrimmed.length)h+='<div class="pkrow excl"><b class="cnt">Not counted, the total already reached 10:</b> '+r.bonusTrimmed.map(function(t){return esc(t.label)+(t.counted?' (+'+t.counted+' of +'+t.of+' counted)':' +'+t.of);}).join(', ')+'</div>';
    if(r.lockedOut.length)h+='<div class="pkrow excl"><b class="cnt">'+(r.mode==='garden'?'Locked out by the garden win:':'Locked out by the Master/Legendary pick:')+'</b> '+r.lockedOut.join(', ')+'</div>';
    if(r.bonusLockedOut.length)h+='<div class="pkrow excl"><b class="cnt">Locked out, pattern points already above '+STACK+':</b> '+fmtItems(r.bonusLockedOut)+'</div>';
    var notes=[];
    if(r.mode==='garden')notes.push('Winning by Royal Garden or Imperial Garden counts on its own, so no other pattern, flower or win-condition bonus is added.');
    else if(r.mode==='ml')notes.push('A Master or Legendary pattern is selected, so only Master/Legendary picks count toward the total; everything else is ignored.');
    else{
      if(r.stackCutoff)notes.push('Once the running total of pattern points (sorted highest first) reaches '+STACK+', no further pattern points are added. The pattern that crosses '+STACK+' still counts in full.');
      if(r.bonusTrimmed&&r.bonusTrimmed.length)notes.push('Flower and win-condition bonuses are added highest first until the running total reaches 10. The one that crosses 10 still counts in full; the rest are not counted, even though they can still be selected.');
      if(r.bonusLocked)notes.push('Pattern points alone are already above '+STACK+', so flower and win-condition bonuses don\u2019t add on top.');
      if(r.capNotes&&r.capNotes.indexOf(IDX.KONG3)>=0)notes.push('Three Quadruplets / Kongs is counted at a reduced +3 (normally +7) because it overlaps in structure with the other triplet-family pattern(s) picked.');
      if(r.capNotes&&r.capNotes.indexOf(IDX.TCP)>=0)notes.push('Three Concealed Triplets / Pong is counted at a reduced +2 (normally +4) because it overlaps in structure with the other triplet-family pattern(s) picked.');
    }
    if(r.capped)notes.push('The grand total is capped at 13 faan.');
    if(notes.length)h+='<div class="note">'+notes.join(' ')+'</div>';
    $('pkTotal').innerHTML=h;
  }

  // How many times a pattern can be claimed. With All Types, Pong Of Dragon drops from twice to once.
  function selMaxFor(i){
    if(i===IDX.PONGDRAGON&&pat.sel[IDX.ALLTYPES])return 1;
    return SEL_MAX[i]||1;
  }
  // Keeps the picks inside those limits, e.g. a Pong Of Dragon already at x2 when All Types is added.
  function normalizeSel(){
    Object.keys(pat.sel).forEach(function(k){if(PAT_OFF[k])delete pat.sel[k];});Object.keys(pat.flo).forEach(function(k){if(FLO_OFF[k])delete pat.flo[k];});Object.keys(pat.win).forEach(function(k){if(WIN_OFF[k])delete pat.win[k];});
    Object.keys(pat.sel).forEach(function(k){
      var m=selMaxFor(+k);
      if(pat.sel[k]>m)pat.sel[k]=m;
    });
    if(pat.win[WIN_REPL]&&pat.win[WIN_DOUBLE])delete pat.win[WIN_REPL];   // the two do not add up: the double replacement stays
  }

  function renderTotalPP(){
    var r=computeTotal(),pts=r.counted.filter(function(c){return patIdxByName(c.label)>=0;}).reduce(function(a,c){return a+c.p;},0),any=r.counted.length>0;
    var notes=[];
    if(r.mode==='garden')notes.push('A garden win counts on its own.');
    else if(r.mode==='ml')notes.push('Master and Legendary hands count on their own.');
    else{
      if(r.excluded.length)notes.push('Not counted, the '+STACK+'-point cutoff: '+r.excluded.map(function(x){return esc(x.label);}).join(', ')+'.');
      if(r.bonusTrimmed&&r.bonusTrimmed.length)notes.push('Bonus not counted, the total already reached 10: '+r.bonusTrimmed.map(function(t){return esc(t.label);}).join(', ')+'.');
      if(r.bonusLocked)notes.push('Pattern points are above '+STACK+', so no bonus is added.');
      if(r.capNotes&&r.capNotes.length)notes.push('A triplet pattern is counted at a reduced value because it overlaps with another.');
    }
    if(r.capped)notes.push('Capped at '+LIMIT+'.');
    // like MCR: the minimum is met by pattern points only; flower and win-condition bonuses come on top once the hand is valid (a garden win has no minimum)
    var garden=r.mode==='garden',low=!garden&&PP_MIN>0&&pts<PP_MIN,bonus=garden?0:r.total-Math.min(LIMIT,pts),isPat=function(c){return patIdxByName(c.label)>=0;};
    var pill=!any?null:low?{cls:'bad',text:PP_MIN+' needed'}:{cls:'ok',text:'Valid win'};
    var pay=!any||garden?'':pts+' from patterns'+(PP_MIN?' (at least '+PP_MIN+')':'')+(bonus>0?' + '+bonus+' bonus'+(low?', not counted until the hand is valid':''):'');
    $('pkTotal').innerHTML='<div class="pps">'+window.ppSumHtml({n:low?pts:r.total,unit:(low?pts:r.total)===1?'point':'points',pill:pill,pay:pay,clear:any?'data-pp="clear"':'',
      tags:r.counted.map(function(c){return {label:c.label,count:c.count,p:(low&&!isPat(c))?'('+c.p+')':c.p,rm:ppItemKey(c.label)};}),rmAttr:'data-pp-rm',note:notes.join(' ')})+'</div><div class="pps-toast" id="ppToast" hidden></div>';
  }
  // why a greyed-out pattern cannot be picked: the first pick that locks it
  function ppWhy(a,v){
    var selIdx=[];Object.keys(pat.sel).forEach(function(k){if(pat.sel[k])selIdx.push(+k);});
    var selSet={};selIdx.forEach(function(i){selSet[i]=true;});
    var gard=GARDEN_WIN_IDX.filter(function(i){return pat.flo[i];})[0];
    if(gard!==undefined)return FLOWERS_B[gard].n+' counts on its own.';
    var ml=selIdx.filter(isML)[0];
    if(a!=='sel'){
      if(a==='flo'&&GARDEN_WIN_IDX.indexOf(v)>=0)return FLOWERS_B[v].n+' can only be picked on its own.';
      if(ml!==undefined)return PATTERNS[ml].n+' stands alone: no bonus is added.';
      if(bonusLocked(selIdx))return 'Pattern points are already above '+STACK+', so no bonus is added.';
      if(a==='flo')return 'Only one flower or season bonus applies.';
      return 'Replacement Tile and Double Replacement Tile do not go together.';
    }
    if(ml!==undefined&&v!==ml)return PATTERNS[ml].n+' stands alone.';
    if(isML(v)&&selIdx.length)return PATTERNS[v].n+' stands alone: clear the other patterns first.';
    for(var k in IMPLIES_MAP)if(selSet[k]&&IMPLIES_MAP[k].indexOf(v)>=0)return 'Included in '+PATTERNS[k].n+'.';
    var ex=(EXCLUDE_MAP[v]||[]).filter(function(j){return selSet[j];})[0];if(ex!==undefined)return 'Does not go with '+PATTERNS[ex].n+'.';
    for(var w in WHITELIST_LOCKS)if(selSet[w]&&+w!==v&&WHITELIST_LOCKS[w].indexOf(v)<0)return PATTERNS[w].n+' only goes with a few patterns.';
    return 'Locked by the patterns picked.';
  }
  var ppT=0;
  function ppToast(msg){var t=$('ppToast');if(!t)return;t.textContent=msg;t.hidden=false;clearTimeout(ppT);ppT=setTimeout(function(){t.hidden=true;},3200);}
  function sync(){normalizeSel();renderBox();renderTotal();}

  // Patterns that can be claimed more than once in a hand: tapping cycles off, once, twice, off.
  var SEL_MAX={};
  SEL_MAX[IDX.KONG]=2;
  SEL_MAX[IDX.PONGDRAGON]=2;

  window.TBT_PICK_APPLY=function(P,stack,limit){applyPatterns(P,stack,limit);};
  $('pkBox').addEventListener('pointerup',function(e){
    if(!window.PP2)return;
    var hit=document.elementsFromPoint(e.clientX,e.clientY).filter(function(x){return x.matches&&x.matches('button[data-a][disabled]');})[0];
    if(hit)ppToast(ppWhy(hit.dataset.a,+hit.dataset.v));
  });
  $('pkBox').addEventListener('click',function(e){
    var b=e.target.closest('button[data-a]');if(!b)return;
    var a=b.dataset.a,v=+b.dataset.v;
    if(a==='sel'){
      var selMax=selMaxFor(v);
      pat.sel[v]=((pat.sel[v]||0)+1)%(selMax+1);
    }else if(a==='flo'){
      var floMax=(v===FLOWER_IN_SEASON_IDX)?2:1;
      pat.flo[v]=((pat.flo[v]||0)+1)%(floMax+1);
    }else if(a==='win')pat.win[v]=!pat.win[v];
    sync();
  });
  $('pkClear').addEventListener('click',function(){pat={sel:{},flo:{},win:{}};sync();});
  $('pkTotal').addEventListener('click',function(e){
    var b=e.target.closest?e.target.closest('[data-pp],[data-pp-rm]'):null;if(!b)return;
    if(b.dataset.pp==='clear'){pat={sel:{},flo:{},win:{}};sync();return;}
    var k=b.dataset.ppRm,i=+k.slice(1);if(k[0]==='s')delete pat.sel[i];else if(k[0]==='f')delete pat.flo[i];else delete pat.win[i];sync();
  });

  // Lets other parts of the app (the Play tab's points entry) pop this same picker up as a
  // modal instead of navigating to the Patterns tab. Moves the picker's own cards into the
  // modal rather than duplicating any state or rendering logic, then moves them back on close.
  var patModalOnUse=null,patModalOnCancel=null;
  function patCards(){return [$('pkCard1'),$('pkCard2')];}
  function movePatCardsToModal(){
    var cards=patCards(),slot=$('patModalSlot');
    if(window.PP2)cards=[cards[1],cards[0]];   // the summary first, so it can stay at the top
    cards.forEach(function(c){slot.appendChild(c);});
    document.body.classList.toggle('pp2',!!window.PP2);
  }
  function movePatCardsBack(){
    var cards=patCards(),tab=document.getElementById('tab-patterns');
    cards.forEach(function(c){tab.appendChild(c);});
  }
  function closePatternPickerModal(used){
    $('patModal').hidden=true;
    movePatCardsBack();
    patModalOnUse=null;
    var cb=patModalOnCancel;patModalOnCancel=null;
    if(used!==true&&cb)cb();
  }
  window.openPatternPickerModal=function(onUse,restoreState,opts){
    patModalOnUse=onUse;patModalOnCancel=(opts&&opts.onCancel)||null;PP_MIN=(opts&&opts.min)||0;
    var nt=$('patModalNote');if(nt){nt.textContent=(opts&&opts.note)||'';nt.hidden=!(opts&&opts.note);}
    pat=restoreState?{sel:Object.assign({},restoreState.sel),flo:Object.assign({},restoreState.flo),win:Object.assign({},restoreState.win)}:{sel:{},flo:{},win:{}};
    movePatCardsToModal();
    $('patModal').hidden=false;
    sync();
  };
  $('patModalClose').addEventListener('click',closePatternPickerModal);
  $('patModal').addEventListener('click',function(e){if(e.target===$('patModal'))closePatternPickerModal();});
  $('patModalUse').addEventListener('click',function(){
    var r=computeTotal();
    if(patModalOnUse)patModalOnUse({
      total:r.total,
      counted:r.counted,
      state:{sel:Object.assign({},pat.sel),flo:Object.assign({},pat.flo),win:Object.assign({},pat.win)}
    });
    closePatternPickerModal(true);
  });

  sync();
  if(window.syncPatterns)window.syncPatterns(true);
})();
