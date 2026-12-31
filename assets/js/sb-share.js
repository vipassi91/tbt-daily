/* Tiles by Tiles scoreboard: the share card of a hand (story, post and square). */
(function(){
  function $(id){return document.getElementById(id);}
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
  var TILE_IMG={0:'/assets/i/d5ff4c2ae4.png',1:'/assets/i/c5c451c5e6.png',2:'/assets/i/b6925115c2.png',3:'/assets/i/f4a31adfcc.png',4:'/assets/i/e741b05bc4.png',5:'/assets/i/da8966bdbc.png',6:'/assets/i/146a1c4697.png',7:'/assets/i/7d164f4ffe.png',8:'/assets/i/826c8659c5.png',9:'/assets/i/339108bfa7.png',10:'/assets/i/3e751031aa.png',11:'/assets/i/cd869cdf07.png',12:'/assets/i/c0c974e457.png',13:'/assets/i/4c00c50924.png',14:'/assets/i/6a8a2ad8de.png',15:'/assets/i/2986734118.png',16:'/assets/i/711f7cc98c.png',17:'/assets/i/827c40841c.png',18:'/assets/i/1919dd2bc6.png',19:'/assets/i/f428b7ccb2.png',20:'/assets/i/ac48bf596b.png',21:'/assets/i/1005240f12.png',22:'/assets/i/7eceb03e69.png',23:'/assets/i/3592a37d6e.png',24:'/assets/i/09a8086fff.png',25:'/assets/i/d626cd9407.png',26:'/assets/i/78cefdd76b.png',27:'/assets/i/dc49a937ef.png',28:'/assets/i/80702ff9df.png',29:'/assets/i/ffdc5d928f.png',30:'/assets/i/c873f47570.png',31:'/assets/i/90689ac1d3.png',32:'/assets/i/8a55ed28c4.png',33:'/assets/i/13c698e532.png',34:'/assets/i/eaed1421c7.png',35:'/assets/i/e5adcad0fc.png',36:'/assets/i/d865851a25.png',37:'/assets/i/aeab9d374e.png',38:'/assets/i/4dbaaf11c1.png',39:'/assets/i/034428eee4.png',40:'/assets/i/0f89bc99fb.png',41:'/assets/i/010b4a32c3.png'};
  TILE_IMG.back='/assets/i/tile-back.png';   // the back of a tile, for the face-down tiles of a concealed kong
  window.TBT_TILE_IMG=TILE_IMG;   // the tile pictures, for the Pick Tiles window
  var PLAY='"Playfair Display",Georgia,"Times New Roman",serif';
  var INTER='"Inter Tight","Helvetica Neue",Arial,sans-serif';

  var FIELDS=[
    ['titledate','Title & date'],['handround','Hand / Round'],
    ['name','Name'],['patterns','Patterns'],['points','Points'],['score','Score'],
    ['tiles','Tile picker'],['conditions','Hu / Zi Mo (conditions)']
  ];
  var tog={titledate:true,handround:true,name:true,patterns:true,points:true,score:true,tiles:false,conditions:true};
  var S={idx:-1,winner:-1,winners:[],ev:null,tiles:[],tileRows:[],tileMark:[],tileGrp:[],row:2,tilePos:'bottom',format:'portrait',theme:'forest',shade:'dark',sets:'spaced'};
  var PHOTO=null;   // a photo as the card's background (kept while the page is open, never uploaded)
  var fontsReady=false;
  try{
    var han='\u6771\u5357\u897F\u5317\u767C\u4E2D\u767D\u80E1\u81EA\u6478';
    Promise.all([
      document.fonts.load('900 60px "Playfair Display"'),
      document.fonts.load('700 36px "Playfair Display"'),
      document.fonts.load('400 28px "Inter Tight"'),
      document.fonts.load('700 28px "Inter Tight"'),
      document.fonts.load('400 40px "TBT Hanzi"',han)
    ]).then(function(){fontsReady=true;if(!$('shareModal').hidden)drawCard();}).catch(function(){});
  }catch(e){}

  var logoImg=new Image();
  var logoReady=false;
  logoImg.onload=function(){logoReady=true;if(!$('shareModal').hidden)drawCard();};
  logoImg.src=(window.SRC&&window.SRC.logo)||'';

  function gname2(i){return window.gname?window.gname(i):('Player '+(i+1));}

  // A hand entered with Pick Tiles carries its tiles (numbers only): put them on the card, the winning tile last
  function prefillTiles(){
    var tl=S.ev&&S.ev.tiles&&S.ev.tiles[S.winner];
    if(!tl&&S.ev&&S.ev.patterns&&S.ev.patterns[S.winner]&&S.ev.patterns[S.winner].tiles)tl=S.ev.patterns[S.winner].tiles;   // Riichi: the tiles are kept with the yaku
    if(!tl)return;
    var main=[],grp=[],back=[];   // grp: the set each tile belongs to (0: a concealed tile of the hand); back: shown face down (the outer tiles of a concealed kong)
    (tl.m||[]).forEach(function(m,mi){var n=m[0]==='k'?4:3;for(var k=0;k<n;k++){main.push(m[0]==='c'?m[1]+k:m[1]);grp.push((m[2]?-1:1)*(mi+1));back.push(m[0]==='k'&&m[2]&&(k===0||k===3));}});
    var hand=(tl.h||[]).slice().sort(function(a,b){return a-b;}),wi=hand.indexOf(tl.w);
    if(wi>=0)hand.splice(wi,1);
    hand.forEach(function(t){main.push(t);grp.push(0);back.push(false);});if(wi>=0){main.push(tl.w);grp.push(0);back.push(false);}
    main=main.slice(0,18);
    var half=Math.ceil(main.length/2);
    // (Tight sets: arrangeSets() packs the rows again without splitting a set)
    var jt=tl.j!=null&&tl.j>=0&&tl.j<34&&window.P8T?P8T.jokerOf(tl.j):null;
    var redInd=tl.j===-1||(tl.j>=38&&tl.j<=41),blackInd=tl.j===-2||(tl.j>=34&&tl.j<=37);   // a flower indicator: the flowers of the other colour are jokers
    main.forEach(function(t,j){S.tiles.push(t);S.tileRows.push(j<half?2:3);S.tileMark.push((wi>=0&&j===main.length-1?'w':'')+(t===jt?'j':'')+(back[j]?'b':''));S.tileGrp.push(grp[j]);});
    (tl.f||[]).slice().sort(function(a,b){return a-b;}).forEach(function(id){if(id>=0&&id<8){S.tiles.push(34+id);S.tileRows.push(1);S.tileMark.push((tl.wf===id?'w':'')+((redInd&&id<4)||(blackInd&&id>=4)?'j':''));S.tileGrp.push(0);}});
    tog.tiles=true;
    if(S.sets==='tight')arrangeSets();
  }
  window.openShareModal=function(idx){
    var ev=window.game?window.game.events[idx]:null;
    if(!ev)return;
    var winners=ev.winner!=null?[ev.winner]:(ev.winners||[]);
    S={idx:idx,winner:winners[0],winners:winners,ev:ev,tiles:[],tileRows:[],tileMark:[],tileGrp:[],row:2,tilePos:S.tilePos||'bottom',format:S.format||'portrait',theme:S.theme||'forest',shade:S.shade||'dark',sets:S.sets||'spaced'};
    prefillTiles();
    var wrap=$('shareWinnerWrap');
    if(winners.length>1){
      wrap.hidden=false;
      var h='';
      winners.forEach(function(w){h+='<button type="button" class="chip" data-w="'+w+'" aria-pressed="'+(w===S.winner)+'">'+esc(gname2(w))+'</button>';});
      $('shareWinnerChips').innerHTML=h;
    }else wrap.hidden=true;
    renderFormat();
    renderThemes();
    renderToggles();
    renderPicker();
    $('shareModal').hidden=false;
    resizeCanvas();
    drawCard();
  };

  $('shareWinnerChips').addEventListener('click',function(e){
    var b=e.target.closest('[data-w]');if(!b)return;
    S.winner=+b.dataset.w;
    if(S.ev&&(S.ev.tiles||S.ev.patterns)){S.tiles=[];S.tileRows=[];S.tileMark=[];S.tileGrp=[];S.row=2;prefillTiles();renderToggles();renderPicker();}
    $('shareWinnerChips').querySelectorAll('.chip').forEach(function(c){c.setAttribute('aria-pressed',c===b?'true':'false');});
    drawCard();
  });

  /* ---------- format ---------- */
  // the background: the theme, or a photo under a dark or a light layer (50%); shown above the format chips
  function renderPhoto(){
    var fb=$('shareFormat');if(!fb)return;
    var wrap=$('sharePhotoWrap');
    if(!wrap){wrap=document.createElement('div');wrap.id='sharePhotoWrap';fb.previousElementSibling.parentNode.insertBefore(wrap,fb.previousElementSibling);}
    var h='<div class="lbl" style="margin-top:0">Background photo</div><div class="chips"><label class="chip" data-ic="image" style="cursor:pointer">'+(PHOTO?'Change photo':'Add a photo')+'<input type="file" id="sharePhoto" accept="image/*" hidden></label>'+(PHOTO?'<button type="button" class="chip" data-ic="trash" data-ph="none">Remove photo</button>':'')+'</div>';
    if(PHOTO)h+='<div class="chips" style="margin-top:8px">'+[['dark','Dark layer 60%'],['light','Light layer 60% (blurred)']].map(function(o){return '<button type="button" class="chip" data-ph="'+o[0]+'" aria-pressed="'+(S.shade===o[0])+'">'+o[1]+'</button>';}).join('')+'</div>';
    h+='<p class="hint" style="margin:6px 0 0;font-size:12px">'+(PHOTO?'The photo fills the card under the layer. A dark layer keeps the theme\u2019s light text; a light layer blurs the photo and uses dark text. The photo stays on this phone.':'Optional: a photo of the hand on the table, behind the card.')+'</p>';
    wrap.innerHTML=h;
  }
  document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-ph]');if(!b||$('shareModal').hidden)return;
    if(b.dataset.ph==='none')PHOTO=null;else S.shade=b.dataset.ph;renderPhoto();drawCard();});
  document.addEventListener('change',function(e){var el=e.target;if(!el||el.id!=='sharePhoto'||!el.files||!el.files[0])return;
    var rd=new FileReader();rd.onload=function(){var im=new Image();im.onload=function(){PHOTO=im;renderPhoto();drawCard();};im.src=rd.result;};rd.readAsDataURL(el.files[0]);el.value='';});
  function renderFormat(){
    renderPhoto();
    var box=$('shareFormat');box.innerHTML='';
    var FORMATS=window.FORMATS||{portrait:{label:'Post 4:5'},story:{label:'Story 9:16'}};
    Object.keys(FORMATS).forEach(function(k){
      var b=document.createElement('button');
      b.type='button';b.className='chip';b.textContent=FORMATS[k].label;
      b.setAttribute('aria-pressed',S.format===k?'true':'false');
      b.addEventListener('click',function(){
        S.format=k;
        box.querySelectorAll('.chip').forEach(function(x){x.setAttribute('aria-pressed','false');});
        b.setAttribute('aria-pressed','true');
        resizeCanvas();drawCard();
      });
      box.appendChild(b);
    });
  }
  function resizeCanvas(){
    var FORMATS=window.FORMATS||{};
    var f=FORMATS[S.format]||{W:1080,H:1350};
    canvas.width=f.W;canvas.height=f.H;
  }

  /* ---------- theme ---------- */
  function renderThemes(){
    var box=$('shareThemes');box.innerHTML='';
    var THEMES=window.THEMES||{};
    Object.keys(THEMES).forEach(function(k){
      var b=document.createElement('button');
      b.type='button';b.className='theme';b.setAttribute('aria-pressed',S.theme===k?'true':'false');
      var sw=document.createElement('span');sw.className='sw';sw.style.background=THEMES[k].sw;
      var tx=document.createElement('span');tx.textContent=THEMES[k].label;
      b.appendChild(sw);b.appendChild(tx);
      b.addEventListener('click',function(){
        S.theme=k;
        box.querySelectorAll('.theme').forEach(function(x){x.setAttribute('aria-pressed','false');});
        b.setAttribute('aria-pressed','true');
        drawCard();
      });
      box.appendChild(b);
    });
  }

  function renderToggles(){
    var h='';
    FIELDS.forEach(function(f){
      h+='<div class="sharetog"><span>'+esc(f[1])+'</span><label class="swtch"><input type="checkbox" data-tog="'+f[0]+'"'+(tog[f[0]]?' checked':'')+'><i></i></label></div>';
    });
    $('shareToggles').innerHTML=h;
  }
  $('shareToggles').addEventListener('change',function(e){
    var el=e.target;if(!el.matches('[data-tog]'))return;
    tog[el.dataset.tog]=el.checked;
    renderPicker();
    drawCard();
  });

  // same 34-tile order as the tile engine: Dots 0-8, Bamboo 9-17, Characters 18-26, Winds & Dragons 27-33.
  // plus Flowers 34-37 and Seasons 38-41.
  var TILE_GROUPS=[
    {label:'Dots',from:0,count:9},
    {label:'Bamboo',from:9,count:9},
    {label:'Characters',from:18,count:9},
    {label:'Winds & Dragons',from:27,count:7},
    {label:'Flowers',from:34,count:4},
    {label:'Seasons',from:38,count:4}
  ];
  function renderPicker(){
    var h='';
    if(tog.tiles){
      h+='<div class="shareSubpanel"><div class="lbl" style="margin:0 0 8px;text-align:center">Tap tiles to add (decorative only, not scored). Pick where the tiles sit on the card, then choose which row to add to. Up to 10 tiles per row, 4 of each tile and 18 in all. Flowers and seasons are extra, one of each, and get their own row (Row 1, or Row 3 when the position is Top).</div>';
      h+='<div class="rowsel" id="sharePosSel"></div>';
      h+='<div class="rowsel" id="shareRowSel"></div>';
      h+='<div class="sharetiles-selected" id="shareTilesSelected" style="margin-bottom:10px"></div>';
      h+='<div class="sharetiles-grid">';
      TILE_GROUPS.forEach(function(g){
        h+='<div class="sharetile-group">'+g.label+'</div><div class="sharetile-row">';
        for(var n=0;n<g.count;n++){
          var i=g.from+n;
          h+='<button type="button" class="sharetile-btn" data-pick="'+i+'" style="background-image:url(\''+TILE_IMG[i]+'\')"></button>';
        }
        h+='</div>';
      });
      h+='</div></div>';
    }
    $('sharePickerArea').innerHTML=h;
    if(tog.tiles)renderSelectedTiles();
  }
  // "Tight" sets: the tiles of each set (from Pick Tiles) are packed into two rows of at most 10, a set never split,
  // the rows as even as they can be (with three open sets, the third goes on the second row with the hand)
  function hasSets(){return S.tileGrp.some(function(g){return g;});}
  function arrangeSets(){
    var idx=[];S.tiles.forEach(function(t,j){if(S.tileRows[j]===2||S.tileRows[j]===3)idx.push(j);});
    idx.sort(function(a,b){return (S.tileRows[a]-S.tileRows[b])||(a-b);});
    var cuts=[0];idx.forEach(function(j,k){if(k&&!(S.tileGrp[j]&&S.tileGrp[j]===S.tileGrp[idx[k-1]]))cuts.push(k);});cuts.push(idx.length);
    var n=idx.length,best=null;
    cuts.forEach(function(c){if(c>ROW_MAX||n-c>ROW_MAX)return;var d=Math.abs(c-(n-c))+(c<n-c?0.5:0);if(!best||d<best.d)best={c:c,d:d};});
    if(!best)return;
    idx.forEach(function(j,k){S.tileRows[j]=k<best.c?2:3;});
    var order=[];[1,2,3].forEach(function(r){idx.concat(S.tiles.map(function(_,j){return j;}).filter(function(j){return S.tileRows[j]===1;})).forEach(function(j){if(S.tileRows[j]===r&&order.indexOf(j)<0)order.push(j);});});
    S.tiles.forEach(function(_,j){if(order.indexOf(j)<0)order.push(j);});
    ['tiles','tileRows','tileMark','tileGrp'].forEach(function(k){var a=S[k];S[k]=order.map(function(j){return a[j];});});
  }
  function tileCount(idx){return S.tiles.filter(function(t){return t===idx;}).length;}
  // Flowers and seasons (tile ids 34 and up) are counted apart from the other tiles: the 18-tile limit
  // applies to the regular tiles only, and one row of the card holds at most 18 of either kind.
  var MAX_MAIN=18,MAX_BONUS=8;   // 8 flowers and seasons, one of each, like a real set
  function isBonusTile(i){return i>=34;}
  function groupCount(bonus){return S.tiles.filter(function(t){return isBonusTile(t)===bonus;}).length;}
  var ROW_MAX=10;
  function rowCount(r){return S.tileRows.filter(function(x){return x===r;}).length;}
  function otherRow(r){return r===2?3:2;}
  function renderSelectedTiles(){
    var el=$('shareTilesSelected');if(!el)return;
    // Row 1 (flowers and seasons, automatic) then Row 2 and Row 3 (chosen by the user)
    var rows={1:[],2:[],3:[]};
    S.tiles.forEach(function(idx,j){rows[S.tileRows[j]].push({idx:idx,j:j});});
    var isTop=(S.tilePos==='top');
    // slot 1 = flowers & seasons (automatic), slots 2 and 3 = the two rows the user fills.
    // Top: the user's rows are Row 1 and Row 2, flowers & seasons close the block as Row 3.
    function rowName(slot){return isTop?(slot===1?'Row 3':slot===2?'Row 1':'Row 2'):('Row '+slot);}
    var h='';
    function block(r,sub,fixed){
      h+='<div class="rowblock'+(fixed?' fixed':'')+(!fixed&&S.row===r?' active':'')+'" '+(fixed?'':'data-row="'+r+'"')+'>';
      h+='<div class="rowlbl">'+rowName(r)+'<small>'+sub+'</small></div><div class="rowtiles">';
      if(!rows[r].length)h+='<span class="empty">'+(fixed?'':'Tap tiles to add here')+'</span>';
      var tight=S.sets==='tight';
      rows[r].forEach(function(o,k){var mk=S.tileMark[o.j]||'',g=S.tileGrp[o.j]||0,prev=k?S.tileGrp[rows[r][k-1].j]||0:0,next=k+1<rows[r].length?S.tileGrp[rows[r][k+1].j]||0:0;
        if(tight&&g&&g!==prev)h+='<span class="exset" title="'+(g>0?'Open set':'Concealed kong')+': tap to remove the whole set" style="display:inline-flex;gap:1px;padding:2px;border-radius:5px;background:'+(g>0?'rgba(45,106,79,.18)':'rgba(0,0,0,.08)')+';outline:1px dashed '+(g>0?'var(--accent)':'var(--muted)')+'">';
        h+='<div class="extile'+(mk.indexOf('w')>=0?' w':'')+(mk.indexOf('j')>=0?' j':'')+'" data-rm="'+o.j+'" style="background-image:url(\''+TILE_IMG[mk.indexOf('b')>=0&&tight?'back':o.idx]+'\')'+'" title="'+(tight&&g?'Tap to remove the whole set':'Tap to remove')+'"></div>';
        if(tight&&g&&g!==next)h+='</span>';});
      h+='</div></div>';
    }
    var order=isTop?[2,3,1]:[1,2,3];
    order.forEach(function(r){
      if(r===1){if(rows[1].length)block(1,'Flowers &amp; seasons',true);}
      else block(r,rows[r].length+' / '+ROW_MAX,false);
    });
    el.innerHTML=h;
    var ps=$('sharePosSel');
    var ss=$('shareSetsSel');
    if(!ss&&ps){ss=document.createElement('div');ss.className='rowsel';ss.id='shareSetsSel';ps.parentNode.insertBefore(ss,ps);}
    if(ss){ss.hidden=!hasSets();ss.innerHTML='<span class="lbl">Sets:</span>'+[['spaced','Spaced'],['tight','Tight']].map(function(o){return '<button type="button" class="chip" data-sets="'+o[0]+'" aria-pressed="'+(S.sets===o[0])+'">'+o[1]+'</button>';}).join('')+'<span class="lbl" style="flex-basis:100%;text-align:center;font-size:11px;margin-top:2px">'+(S.sets==='tight'?'Each open set\u2019s tiles stay together, a concealed kong shows its outer tiles face down. Tap a set to take it out.':'Every tile on its own, as before.')+'</span>';}
    if(ps){
      var ph='<span class="lbl">Position:</span>';
      [['bottom','Bottom'],['center','Center'],['top','Top']].forEach(function(p){ph+='<button type="button" class="chip" data-pos="'+p[0]+'" aria-pressed="'+(S.tilePos===p[0])+'">'+p[1]+'</button>';});
      ps.innerHTML=ph;
    }
    var sel=$('shareRowSel');
    if(sel){
      var sh='<span class="lbl">Add to:</span>';
      (isTop?[2,3]:[2,3]).forEach(function(r){sh+='<button type="button" class="chip" data-row="'+r+'" aria-pressed="'+(S.row===r)+'">'+rowName(r)+'<small>'+rowCount(r)+' / '+ROW_MAX+'</small></button>';});
      sel.innerHTML=sh;
    }
    // disable/mark tile buttons that have hit the 4-per-tile cap or the 18-tile cap (flowers and seasons: one each)
    var mainFull=groupCount(false)>=MAX_MAIN,bonusFull=groupCount(true)>=MAX_BONUS;
    document.querySelectorAll('.sharetile-btn[data-pick]').forEach(function(b){
      var i=+b.dataset.pick,c=tileCount(i);
      b.disabled=(isBonusTile(i)?bonusFull:mainFull)||c>=(isBonusTile(i)?1:4);
      var badge=b.querySelector('.cnt');
      if(c>0){
        if(!badge){badge=document.createElement('span');badge.className='cnt';b.appendChild(badge);}
        badge.textContent=c;
      }else if(badge)badge.remove();
    });
  }
  $('sharePickerArea').addEventListener('click',function(e){
    var setsBtn=e.target.closest('[data-sets]');
    if(setsBtn){S.sets=setsBtn.dataset.sets;if(S.sets==='tight')arrangeSets();renderSelectedTiles();drawCard();return;}
    var posBtn=e.target.closest('[data-pos]');
    if(posBtn){S.tilePos=posBtn.dataset.pos;renderSelectedTiles();drawCard();return;}
    var rowBtn=e.target.closest('[data-row]');
    var rm=e.target.closest('[data-rm]');
    var pick=e.target.closest('[data-pick]');
    if(pick){
      var i=+pick.dataset.pick;
      if(groupCount(isBonusTile(i))>=(isBonusTile(i)?MAX_BONUS:MAX_MAIN)||tileCount(i)>=(isBonusTile(i)?1:4))return;
      var r=1;
      if(!isBonusTile(i)){
        r=S.row;
        if(rowCount(r)>=ROW_MAX){r=otherRow(r);if(rowCount(r)>=ROW_MAX)return;S.row=r;}   // active row is full: carry on in the other one
      }
      S.tiles.push(i);S.tileRows.push(r);S.tileMark.push('');S.tileGrp.push(0);
      if(!isBonusTile(i)&&rowCount(S.row)>=ROW_MAX&&rowCount(otherRow(S.row))<ROW_MAX)S.row=otherRow(S.row);   // row just filled up: move on
      renderSelectedTiles();drawCard();
      return;
    }
    if(rm){
      var rj=+rm.dataset.rm,rg=S.tileGrp[rj]||0;
      if(rg&&S.sets==='tight'){   // a whole set goes
        for(var q=S.tiles.length-1;q>=0;q--)if(S.tileGrp[q]===rg){S.tiles.splice(q,1);S.tileRows.splice(q,1);S.tileMark.splice(q,1);S.tileGrp.splice(q,1);}
        renderSelectedTiles();drawCard();return;
      }
      if(rg)S.tileGrp=S.tileGrp.map(function(g){return g===rg?0:g;});   // one tile out of a set: the rest are loose tiles now
      S.tiles.splice(+rm.dataset.rm,1);S.tileRows.splice(+rm.dataset.rm,1);S.tileMark.splice(+rm.dataset.rm,1);S.tileGrp.splice(+rm.dataset.rm,1);   // other tiles stay where they are
      renderSelectedTiles();drawCard();
      return;
    }
    if(rowBtn){S.row=+rowBtn.dataset.row;renderSelectedTiles();}
  });

  $('shareModalClose').addEventListener('click',function(){$('shareModal').hidden=true;});
  $('shareModal').addEventListener('click',function(e){if(e.target===$('shareModal'))$('shareModal').hidden=true;});

  /* ---------- drawing ---------- */
  var canvas=$('shareCanvas'),ctx=canvas.getContext('2d');
  // a player's seat wind for a given hand is relative to that hand's dealer (the dealer is always
  // East for their own hand), not a fixed per-player assignment, so it is derived from the hand's row
  // every time, along the seats of that wind round (with seat rotation on the players change seats between rounds).
  function seatWindOf(player,row){
    var ROUNDS=window.ROUNDS;
    if(!ROUNDS||!row||row.dealer==null||!window.seatWindIdx)return null;
    return ROUNDS[window.seatWindIdx(player,row)];
  }
  function rr(x,y,w,h,r){
    ctx.beginPath();
    ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);
    ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
    ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);
    ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath();
  }

  var KAI='"TBT Hanzi",KaiTi,"Kaiti SC",STKaiti,BiauKai,"KaiTi_GB2312",serif';
  var NOISE=null;
  function noisePattern(){
    if(NOISE)return NOISE;
    var c=document.createElement('canvas');c.width=c.height=256;
    var x=c.getContext('2d'),d=x.createImageData(256,256),s=12345;
    for(var i=0;i<d.data.length;i+=4){
      s=(s*1664525+1013904223)>>>0;
      var v=s>>>24;
      d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255;
    }
    x.putImageData(d,0,0);
    NOISE=ctx.createPattern(c,'repeat');
    return NOISE;
  }
  // same background treatment as the Story card: gradient, soft bloom from above, vignette,
  // a giant low-opacity wind-round hanzi bleeding off the corner, and a grain overlay, 
  // this is what keeps the card from reading as empty once the content block is only half the canvas
  function background(W,H,t,rd){
    var g=ctx.createLinearGradient(0,0,0,H);
    g.addColorStop(0,t.bg1);g.addColorStop(1,t.bg2);
    ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
    var b=ctx.createRadialGradient(W/2,120,0,W/2,120,Math.max(W,H)*0.9);
    b.addColorStop(0,t.bloom);b.addColorStop(1,'rgba(255,255,255,0)');
    ctx.fillStyle=b;ctx.fillRect(0,0,W,H);
    var v=ctx.createRadialGradient(W/2,H*0.46,H*0.28,W/2,H*0.46,H*0.82);
    v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,t.vig);
    ctx.fillStyle=v;ctx.fillRect(0,0,W,H);
    if(rd){
      var wc=document.createElement('canvas');wc.width=W;wc.height=H;
      var wctx=wc.getContext('2d');
      wctx.save();
      wctx.font='400 '+Math.round(H*0.62)+'px '+KAI;
      wctx.textAlign='center';wctx.textBaseline='middle';
      wctx.fillStyle=t.text;wctx.strokeStyle=t.text;wctx.lineWidth=Math.round(H*0.62)*0.03;wctx.lineJoin='round';
      wctx.strokeText(rd.h,W*0.74,H*0.68);wctx.fillText(rd.h,W*0.74,H*0.68);
      wctx.restore();
      ctx.save();ctx.globalAlpha=t.wm;ctx.drawImage(wc,0,0);ctx.restore();
    }
    ctx.save();
    ctx.globalCompositeOperation='overlay';ctx.globalAlpha=t.grain;
    ctx.fillStyle=noisePattern();ctx.fillRect(0,0,W,H);
    ctx.restore();
  }

  function drawCard(){
    if(!S.ev)return;
    var W=canvas.width,H=canvas.height;
    var THEMES=window.THEMES||{};
    var t=THEMES[S.theme]||{bg1:'#1F4B39',bg2:'#0D231A',text:'#FAF7F2',muted:'rgba(250,247,242,.72)',accent:'#F0CD84',bloom:'rgba(255,255,235,.11)',vig:'rgba(0,0,0,.32)',wm:.06,grain:.12,rule:'250,247,242'};
    // a photo behind the card: a dark layer keeps light text (a cream theme takes the forest colours), a light layer takes the cream colours
    if(PHOTO){var cr=/^#F/i.test(t.bg1||'');t=S.shade==='light'?(cr?t:(THEMES.cream||t)):(cr?(THEMES.forest||t):t);}
    var ink=t.text,muted=t.muted,accent=t.accent;
    var lossColor=t.loss||'rgba(240,205,132,.6)';
    ctx.clearRect(0,0,W,H);

    var pad=72;
    // Story margins: the first and last visible element sit 150px from the top and bottom edges.
    // (the header text starts ~44px below the top of the layout and the footer ends ~41px above the bottom)
    var isStory=H>W*1.5;
    var TOPI=isStory?106:0,BOTI=isStory?109:0;   // story: 150px clear at the top and bottom (the header text starts ~44px and the footer ends ~41px inside the layout)
    var K=isStory?1:0.88;                         // post: text, chips, footer and spacing at 88%
    var KT=isStory?1:0.8;                         // post: tiles at 80%
    function fs(n){return Math.round(n*K);}
    function vy(n){return 44+TOPI+(n-44)*K;}
    var ev=S.ev,kind=ev.kind,w=S.winner;
    var hp=(ev.pts&&ev.pts[w]!=null)?ev.pts[w]:0;
    var row=null;
    try{row=window.getHandRow?window.getHandRow(S.idx):null;}catch(e){}
    var RII=!!(window.isRiiMode&&window.isRiiMode());
    var DL=row?(RII&&window.riiShown?window.riiShown(row):row.deltas):null;   // Riichi: the change as seen on the board (riichi sticks put down are counted back)
    var score=row?DL[w]:null;
    var ROUNDS=window.ROUNDS;
    var rd=(row&&ROUNDS&&ROUNDS[row.wind])?ROUNDS[row.wind]:null;

    if(PHOTO){
      var psc=Math.max(W/PHOTO.naturalWidth,H/PHOTO.naturalHeight),pw=PHOTO.naturalWidth*psc,ph=PHOTO.naturalHeight*psc;
      if(S.shade==='light'){ctx.save();ctx.filter='blur(14px)';ctx.drawImage(PHOTO,(W-pw)/2-20,(H-ph)/2-20,pw+40,ph+40);ctx.restore();}
      else ctx.drawImage(PHOTO,(W-pw)/2,(H-ph)/2,pw,ph);
      ctx.fillStyle=S.shade==='light'?'rgba(250,247,242,.6)':'rgba(0,0,0,.6)';ctx.fillRect(0,0,W,H);
    }else background(W,H,t,rd);
    ctx.textBaseline='alphabetic';ctx.textAlign='left';

    // shortens text with an ellipsis so it fits maxW at the given font (used by the title line and the pattern list)
    function clip(txt,font,maxW){
      ctx.font=font;
      if(ctx.measureText(txt).width<=maxW)return txt;
      while(txt.length>1&&ctx.measureText(txt+'\u2026').width>maxW)txt=txt.slice(0,-1);
      return txt+'\u2026';
    }
    // ---- header: title + date top-left, Hand #N . Round top-right (each can be switched off) ----
    var cornerBits=[];
    if(row!=null)cornerBits.push('Hand '+(row.i+1));
    if(rd)cornerBits.push(RII&&row?rd.en+' '+((row.round||0)%4+1)+(row.honba?'  \u00b7  '+row.honba+' honba':''):rd.en+' Round');
    var rightW=0;
    if(tog.handround&&cornerBits.length){
      var ctext=cornerBits.join('  \u00b7  ');
      ctx.font='700 '+fs(28)+'px '+INTER;ctx.fillStyle=muted;ctx.textAlign='right';
      ctx.fillText(ctext,W-pad,vy(66));
      rightW=ctx.measureText(ctext).width;
      ctx.textAlign='left';
    }
    if(tog.titledate){
      var g=window.game||{};
      var ttl=String(g.title||'').trim(),dte=String(g.date||'').trim();
      var maxLeft=W-pad*2-(rightW?rightW+32:0);
      if(ttl||dte){
        // one line: "Title  \u00b7  Date". Shrink a little if needed, then shorten the title as a last resort.
        var sep=(ttl&&dte)?'  \u00b7  ':'';
        var scales=[1,.92,.84,.76],k,tf,df,tW=0,sW=0,dW=0;
        for(k=0;k<scales.length;k++){
          tf='800 '+Math.round(fs(30)*scales[k])+'px '+INTER;df='500 '+Math.round(fs(28)*scales[k])+'px '+INTER;
          ctx.font=tf;tW=ttl?ctx.measureText(ttl).width:0;
          ctx.font=df;sW=sep?ctx.measureText(sep).width:0;dW=dte?ctx.measureText(dte).width:0;
          if(tW+sW+dW<=maxLeft)break;
        }
        if(tW+sW+dW>maxLeft){
          if(ttl){ttl=clip(ttl,tf,Math.max(maxLeft-sW-dW,80));ctx.font=tf;tW=ctx.measureText(ttl).width;}
          else{dte=clip(dte,df,maxLeft);}
        }
        ctx.textAlign='left';
        var x0=pad;
        if(ttl){ctx.font=tf;ctx.fillStyle=ink;ctx.fillText(ttl,x0,vy(66));x0+=tW;}
        if(sep){ctx.font=df;ctx.fillStyle=muted;ctx.fillText(sep,x0,vy(66));x0+=sW;}
        if(dte){ctx.font=df;ctx.fillStyle=muted;ctx.fillText(dte,x0,vy(66));}
      }
    }

    var contentTop=vy(128);
    var gap=Math.round(32*K);
    var leftColW=W-pad*2;
    var leftX=pad;

    // Fixed slots: each section has its own constant Y, so toggling a field on/off never shifts
    // the sections below it, only the patterns list (whose own length varies hand to hand) and
    // whatever sits after it move, which is content-driven rather than toggle-driven.
    var NAME_Y=contentTop,COND_Y=contentTop+106*K,SCORE_Y=contentTop+190*K;
    var SCORE_SIZE=Math.round(132*K);
    var BREAKDOWN_Y=SCORE_Y+SCORE_SIZE*0.85+54*K;
    var BD_ROW_H=Math.round(54*K),BD_MAX_ROWS=3;
    // tile rows: fixed tile size (a row of 18 fills the width); the block's bottom edge sits 2 tile-heights
    // above the bottom (of the safe area), which keeps it clear of the footer however long the content is.
    var tgap=8*KT,avail=W-pad*2,rgap=12*KT;
    var tw2=((avail-9*8)/10)*KT,th2=tw2*220/174;        // tile size: 10 tiles fill one row
    var trows=[];
    if(tog.tiles){
      (S.tilePos==='top'?[2,3,1]:[1,2,3]).forEach(function(r){   // top: the flowers & seasons row goes last (Row 3)                         // row 1: flowers & seasons; rows 2 and 3: as arranged by the user
        var rt=[];S.tiles.forEach(function(t,j){if(S.tileRows[j]===r)rt.push({idx:t,m:S.tileMark[j]||'',g:S.tileGrp[j]||0});});rt=rt.slice(0,10);
        if(rt.length)trows.push(rt);                       // an empty row is simply not drawn
      });
    }
    var blockH=trows.length?trows.reduce(function(a,r){return a+th2;},0)+(trows.length-1)*rgap:0;
    var lhF=34*K,footCYv=H-BOTI-41-lhF/2,footTop=footCYv-lhF/2;                       // top of the footer logo
    var pos=S.tilePos||'bottom';
    var tileTopBottom=trows.length?(H-BOTI-112-blockH):(footTop-24);   // bottom: edge stays 112px above the bottom
    // the list may not run below this line: bottom keeps clear of the anchored block, centre/top leave room for the block under it
    var contentLimit=(pos==='bottom')?Math.min(tileTopBottom,footTop)-24:(footTop-24-blockH-24-(pos==='top'?1.5*BD_ROW_H:0));
    var lineUsed=BD_ROW_H,listBottom=POINTS_Y,lastBase=POINTS_Y;
    var nBD=row?[0,1,2,3].filter(function(pi){return pi!==w&&DL[pi];}).length:0;
    var POINTS_Y=BREAKDOWN_Y+BD_ROW_H*BD_MAX_ROWS+24*K;   // fixed slot: always reserves 3 breakdown rows, so this block never moves between hu and zi mo

    // ---- seat-wind hanzi + name ----
    if(tog.name){
      var seatWind=row?seatWindOf(w,row):null;
      var seatH=seatWind?seatWind.h:'';
      var nameX=leftX;
      if(seatH){
        ctx.font='400 '+fs(58)+'px '+KAI;ctx.fillStyle=muted;
        ctx.fillText(seatH,leftX,NAME_Y+64*K);
        nameX=leftX+ctx.measureText(seatH).width+18*K;
      }
      ctx.fillStyle=ink;ctx.font='900 '+fs(74)+'px '+PLAY;
      ctx.fillText(gname2(w),nameX,NAME_Y+66*K);
    }

    // ---- Hu / Zi Mo + "from Player X" ----
    if(tog.conditions){
      var label=(kind==='zimo')?(RII?'TSUMO':'ZI MO'):(RII?'RON':'HU');
      var fromText='Self-drawn';
      var condH=(kind==='zimo')?'\u81EA\u6478':(RII?'\u548C':'\u80E1');   // 自摸 / 胡 (Riichi: 和 for ron)
      ctx.font='400 '+fs(34)+'px '+KAI;
      var hw=ctx.measureText(condH).width,hgap=12*K;
      ctx.font='800 '+fs(28)+'px '+INTER;
      var tw=ctx.measureText(label).width;
      var bx=leftX,by=COND_Y,bh=52*K,bw=24*K+hw+hgap+tw+24*K;
      ctx.fillStyle=accent;rr(bx,by,bw,bh,26*K);ctx.fill();
      ctx.fillStyle=t.bg2;ctx.textAlign='left';
      ctx.font='400 '+fs(34)+'px '+KAI;ctx.fillText(condH,bx+24*K,by+37*K);
      ctx.font='800 '+fs(28)+'px '+INTER;ctx.fillText(label,bx+24*K+hw+hgap,by+36*K);
      var fx=bx+bw+18*K;
      ctx.fillStyle=muted;
      if(kind==='zimo'){
        ctx.font='600 '+fs(28)+'px '+INTER;ctx.fillText(fromText,fx,by+36*K);
      }else{
        ctx.font='600 '+fs(28)+'px '+INTER;ctx.fillText('from ',fx,by+36*K);
        fx+=ctx.measureText('from ').width;
        var dSeat=row?seatWindOf(ev.disc,row):null;
        if(dSeat&&dSeat.h){
          ctx.font='400 '+fs(34)+'px '+KAI;ctx.fillText(dSeat.h,fx,by+37*K);
          fx+=ctx.measureText(dSeat.h).width+10;
        }
        ctx.font='600 '+fs(28)+'px '+INTER;ctx.fillText(gname2(ev.disc),fx,by+36*K);
      }
    }

    // ---- big score, with a soft colour glow behind it ----
    if(tog.score&&score!=null){
      var stxt=(score>0?'+':score<0?'\u2212':'')+(RII?Math.abs(score).toLocaleString('id-ID'):Math.abs(score));   // Riichi points with a thousands dot, as on the board
      ctx.font='900 '+SCORE_SIZE+'px '+PLAY;
      var stw=ctx.measureText(stxt).width;
      var gcx=leftX+stw/2,gcy=SCORE_Y+SCORE_SIZE*0.55;
      // radius is capped so the gradient has fully faded to nothing before it reaches any canvas edge
      var gR=Math.min(Math.max(stw,240)*0.85,gcx-12,W-gcx-12,gcy-12);
      var glow=ctx.createRadialGradient(gcx,gcy,10,gcx,gcy,gR);
      glow.addColorStop(0,t.glow||'rgba(240,205,132,.15)');glow.addColorStop(1,'rgba(240,205,132,0)');
      ctx.save();ctx.fillStyle=glow;ctx.fillRect(gcx-gR,gcy-gR,gR*2,gR*2);ctx.restore();
      ctx.fillStyle=accent;
      ctx.fillText(stxt,leftX,SCORE_Y+SCORE_SIZE*0.85);
    }

    // ---- score breakdown: only the OTHER players actually affected (non-zero), winner excluded,
    // each with their own seat-wind hanzi, smaller than the headline score ----
    if(tog.score&&row){
      var affected=[];
      for(var pi=0;pi<4;pi++){if(pi!==w&&DL[pi])affected.push(pi);}
      // order by seat wind: East, South, West, North (relative to this hand's dealer)
      if(row.dealer!=null&&window.seatWindIdx)affected.sort(function(a,b){return window.seatWindIdx(a,row)-window.seatWindIdx(b,row);});
      affected.forEach(function(pi,ri){
        var gy=BREAKDOWN_Y+ri*BD_ROW_H+24*K;
        var seatWind2=seatWindOf(pi,row);
        var seatH2=seatWind2?seatWind2.h:'';
        var bx2=leftX;
        if(seatH2){
          ctx.font='400 '+fs(30)+'px '+KAI;ctx.fillStyle=muted;
          ctx.fillText(seatH2,bx2,gy);
          bx2+=ctx.measureText(seatH2).width+12;
        }
        var nm=gname2(pi),v=DL[pi];
        var vtxt=(v>0?'+':v<0?'\u2212':'')+(RII?Math.abs(v).toLocaleString('id-ID'):Math.abs(v));
        ctx.font='600 '+fs(27)+'px '+INTER;ctx.fillStyle=muted;
        ctx.fillText(nm,bx2,gy);
        var nw=ctx.measureText(nm).width;
        ctx.font='800 '+fs(27)+'px '+INTER;ctx.fillStyle=(v>0?accent:(v<0?lossColor:muted));
        ctx.fillText('  '+vtxt,bx2+nw,gy);
      });
    }

    // ---- "N points" title (largest of the three label sizes) + pattern list, no box ----
    var pk=(ev.patterns&&ev.patterns[w])?ev.patterns[w]:null;
    // Riichi: the yaku with their han, then the dora as their own lines ("Dora 2, Ura 1, Aka 1" from the yaku picker)
    if(RII&&pk&&pk.counted){
      var dl2=[];String(pk.dora||'').split(', ').forEach(function(x){var m=/^(Dora|Ura|Aka) (\d+)$/.exec(x);if(m)dl2.push({label:m[1]==='Dora'?'Dora':m[1]+' dora',p:+m[2]});});
      pk={counted:pk.counted.concat(dl2),tiles:pk.tiles};
    }
    var pval=function(p){return RII?(typeof p==='number'?'+'+p+' han':String(p)):'+'+p;};
    var showTitle=!!tog.points;
    var showList=!!(tog.patterns&&pk&&pk.counted&&pk.counted.length);
    var cy=POINTS_Y;
    if(showTitle||showList){
      var lineH=BD_ROW_H,ty=cy;
      var nItems=showList?pk.counted.length:0;
      lineUsed=lineH;
      var twoCol=nItems>4,perCol=twoCol?Math.ceil(nItems/2):nItems;
      var colGap=48,colW=twoCol?(leftColW-colGap)/2:leftColW;
      if(perCol&&cy+(showTitle?66*K:0)+perCol*lineH>contentLimit){
        lineH=Math.max(34*K,(contentLimit-cy-(showTitle?66*K:0))/perCol);
      }
      lineUsed=lineH;
      if(showTitle){
        ctx.font='800 '+fs(40)+'px '+INTER;ctx.fillStyle=ink;
        ctx.fillText(RII&&window.riiValue?window.riiValue(ev.hf):hp+' point'+(hp===1?'':'s'),leftX,ty+32*K);
        lastBase=ty+32*K;listBottom=lastBase+8*K;
        ty+=(56+10)*K;
      }
      if(showList){
        var ty0=ty;
        // Guard for long names: if any label would crowd its points figure, shrink the whole list a little
        // (never below 22px at full size) so every row keeps the same look; shorten with an ellipsis only as a last resort.
        var listPx=fs(27),minPx=Math.max(14,Math.round(22*K));
        function listFits(px){
          return pk.counted.every(function(it){
            ctx.font='600 '+px+'px '+INTER;var lw=ctx.measureText(patName(it.label)).width;
            ctx.font='800 '+px+'px '+INTER;var pw=ctx.measureText(pval(it.p)).width;
            return lw+16+pw<=colW;
          });
        }
        while(listPx>minPx&&!listFits(listPx))listPx--;
        pk.counted.forEach(function(it,i){
          var col=twoCol?Math.floor(i/perCol):0,rw=twoCol?i%perCol:i;
          var x0=leftX+col*(colW+colGap),yy=ty0+rw*lineH;
          var ptxt=pval(it.p);
          ctx.font='800 '+listPx+'px '+INTER;
          var pwid=ctx.measureText(ptxt).width;
          var lbl=clip(patName(it.label),'600 '+listPx+'px '+INTER,colW-16-pwid);   // no-op unless even the smallest size does not fit
          ctx.font='600 '+listPx+'px '+INTER;ctx.fillStyle=muted;
          ctx.fillText(lbl,x0,yy+24*K);
          ctx.font='800 '+listPx+'px '+INTER;ctx.fillStyle=ink;
          ctx.fillText(ptxt,x0+colW-pwid,yy+24*K);
        });
        lastBase=ty0+(perCol-1)*lineH+24*K;listBottom=lastBase+8*K;   // baseline of the last list line
        ty=ty0+perCol*lineH;
      }
      cy=ty+gap;
    }

    var y=cy;

    // ---- tile rows: fixed tile size (a row of 18 fills the width exactly); flowers and seasons
    // on the first row when there are any, everything else on the next. Each row is centred. ----
    if(trows.length){
      if(pos==='top')y=lastBase+1.5*lineUsed;                                  // right under the list, 1.5 line spacings below its last line
      else if(pos==='center')y=listBottom+Math.max(0,(footTop-listBottom-blockH)/2);   // centred in the empty space between the list and the footer
      else y=tileTopBottom;                                                    // bottom
      if(pos!=='bottom')y=Math.min(y,footTop-24-blockH);                       // never run into the footer
      trows.forEach(function(r,ri){
        // the x of each tile: tiles of one set touch (S.sets === 'tight'), a little more room either side of a set
        var xs=[],cx2=0,tight=S.sets==='tight';
        r.forEach(function(o,i){if(i){var same=tight&&o.g&&o.g===r[i-1].g,edge=tight&&(o.g||r[i-1].g)&&!same;cx2+=tw2+(same?tw2*1.5/174:edge?tgap*2.2:tgap);}xs.push(cx2);});
        var rowW=(xs.length?xs[xs.length-1]:0)+tw2;
        var sx=pad+(avail-rowW)/2,ry=y+ri*(th2+rgap);
        if(tight){var gi=0;while(gi<r.length){var gj=gi;while(gj+1<r.length&&r[gi].g&&r[gj+1].g===r[gi].g)gj++;
          if(r[gi].g>0&&gj>gi){ctx.save();ctx.fillStyle=/^#F/i.test(t.bg1||'')?'rgba(0,0,0,.26)':'rgba(250,247,242,.22)';rr(sx+xs[gi]-4*KT,ry+th2-6*KT,xs[gj]-xs[gi]+tw2+8*KT,14*KT,6*KT);ctx.fill();ctx.restore();}   // an open set sits on a shadow
          gi=gj+1;}}
        r.forEach(function(o,i){
          var tx=sx+xs[i];
          if(o.m.indexOf('w')>=0){ctx.save();ctx.fillStyle=accent;rr(tx-5*KT,ry-5*KT,tw2+10*KT,th2+10*KT,10*KT);ctx.fill();ctx.restore();}   // the winning tile
          if(o.m.indexOf('b')>=0&&S.sets==='tight'){try{ctx.drawImage(tileImgEl('back'),tx,ry,tw2,th2);}catch(e){}}   // a concealed kong: its outer tiles face down
          else{try{ctx.drawImage(tileImgEl(o.idx),tx,ry,tw2,th2);}catch(e){}}
          if(o.m.indexOf('j')>=0){   // a joker (Poin 108)
            var br=17*KT,bx2=tx+tw2-br*0.5,by2=ry+br*0.5;
            ctx.save();ctx.beginPath();ctx.arc(bx2,by2,br,0,Math.PI*2);ctx.fillStyle='#C9A227';ctx.fill();ctx.lineWidth=2*KT;ctx.strokeStyle='#fff';ctx.stroke();
            ctx.fillStyle='#fff';ctx.font='800 '+Math.round(21*KT)+'px '+INTER;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('J',bx2,by2+1);ctx.restore();
          }
        });
      });
      y+=blockH+18;
    }

    // ---- footer: logo + @handle on the left, tagline on the right, all on one shared center line ----
    var footCY=footCYv;
    ctx.font='600 '+fs(24)+'px '+INTER;ctx.fillStyle=muted;
    ctx.textAlign='left';ctx.textBaseline='middle';
    var handleX=pad;
    if(logoReady){
      var lh=lhF,lw=lh*(logoImg.naturalWidth/logoImg.naturalHeight||1);
      try{ctx.drawImage(logoImg,pad,footCY-lh/2,lw,lh);}catch(e){}
      handleX=pad+lw+12;
    }
    ctx.fillText('@tiles.by.tiles',handleX,footCY);
    ctx.textAlign='right';
    ctx.fillText('Play. Learn. Connect.',W-pad,footCY);
    ctx.textAlign='left';ctx.textBaseline='alphabetic';
  }

  var TILE_IMAGE_CACHE={};
  function tileImgEl(idx){
    if(!TILE_IMAGE_CACHE[idx]){
      var im=new Image();im.src=TILE_IMG[idx];
      im.onload=function(){if(!$('shareModal').hidden)drawCard();};
      TILE_IMAGE_CACHE[idx]=im;
    }
    return TILE_IMAGE_CACHE[idx];
  }

  /* ---------- save / share ---------- */
  function toBlob(){return new Promise(function(res){canvas.toBlob(function(b){res(b);},'image/png');});}
  function say(msg){var el=$('shareStatus');if(el)el.textContent=msg||'';}
  // Save goes straight to the phone; see saveImageToPhone in the main script.
  $('shareSaveBtn').addEventListener('click',async function(){
    say('');
    var blob=await toBlob();
    if(!blob){say('Could not create the image. Try again.');return;}
    window.saveImageToPhone(blob,'tbt-hand.png',say);
  });
  try{
    var probe=new File([new Blob(['x'],{type:'image/png'})],'p.png',{type:'image/png'});
    if(navigator.canShare&&navigator.canShare({files:[probe]}))$('shareShareBtn').hidden=false;
  }catch(e){}
  $('shareShareBtn').addEventListener('click',async function(){
    say('');
    try{
      var blob=await toBlob();
      var file=new File([blob],'tbt-hand.png',{type:'image/png'});
      await navigator.share({files:[file]});
    }catch(e){
      if(!e||e.name!=='AbortError')say('Sharing is not available here. Use Save image instead.');
    }
  });
})();
