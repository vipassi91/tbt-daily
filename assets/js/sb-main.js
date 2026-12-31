/* Tiles by Tiles scoreboard: the scoreboard itself (tables, hands, rounds, scores, story cards, saving). */
// Hands saved earlier carry the old pattern name "Robbing the Kong": it is shown with the new name, Robbing a Kong.
var PAT_ALIAS = { 'Robbing the Kong': 'Robbing a Kong' };
function patName(l) { return PAT_ALIAS[l] || l; }
(function(){
  var FORMATS={
    story:{W:1080,H:1920,ratio:'9/16',label:'Story 9:16'},
    portrait:{W:1080,H:1350,ratio:'4/5',label:'Post 4:5'}
  };
  window.FORMATS=FORMATS;
  var W=1080,H=1920;
  function applyFormat(){
    var fm=FORMATS[state.format]||FORMATS.story;
    W=fm.W;H=fm.H;
    if(canvas.width!==W)canvas.width=W;
    if(canvas.height!==H)canvas.height=H;
    document.querySelector('.frame').style.aspectRatio=fm.ratio;
  }
  var PLAY='"Playfair Display",Georgia,"Times New Roman",serif';
  var INTER='"Inter Tight","Helvetica Neue",Arial,sans-serif';
  var KAI='"TBT Hanzi",KaiTi,"Kaiti SC",STKaiti,BiauKai,"KaiTi_GB2312",serif';
  function urlCode(k){try{var v=new URLSearchParams(location.search).get(k);return v?String(v).trim().toUpperCase():null;}catch(e){return null;}}
  var TABLE_CODE=urlCode('code');
  var VIEW_CODE=urlCode('view');
  var VIEW_ONLY=!TABLE_CODE&&!!VIEW_CODE;
  var CONNECTED=!!TABLE_CODE||VIEW_ONLY;
  var SUFFIX=TABLE_CODE?('-'+TABLE_CODE):(VIEW_ONLY?('-v'+VIEW_CODE):'');
  var KEY='mj-scoreboard-tbt-v3'+SUFFIX;

  var S=34;          // the one body size: names, labels, scores, totals, date, footer
  var TITLE=76;      // the only larger text

  var CREAM='#FAF7F2',PINE='#2D6A4F',RED='#B72323';
  // wind round tiles follow the four reference logograms: navy, red, green, black
  var ROUNDS=[
    {h:'\u6771',en:'East',img:'east',ink:'#FAF7F2',bg:'#1B2A4A'},
    {h:'\u5357',en:'South',img:'south',ink:'#FAF7F2',bg:'#8B1A1A'},
    {h:'\u897F',en:'West',img:'west',ink:'#FAF7F2',bg:'#2D6A4F'},
    {h:'\u5317',en:'North',img:'north',ink:'#FFFFFF',bg:'#1A1A1A'}
  ];
  window.ROUNDS=ROUNDS;

  var FAVICON_SQUARE='/assets/i/0ba6198a03.png';
  var SRC={
    east:'/assets/i/09f531df71.png',
    south:'/assets/i/f10bd4487d.png',
    west:'/assets/i/e700aca289.png',
    north:'/assets/i/95ee13c993.png',
    logo:'/assets/i/cfad30e8e7.png'
  };
  window.SRC=SRC;
  var ASPECT={east:348/420,south:350/420,west:350/420,north:350/420,logo:217/260};
  var IMG={};

  var THEMES={
    midnight:{label:'Midnight',bg1:'#1C2C4E',bg2:'#0A1226',text:CREAM,muted:'rgba(250,247,242,.72)',line:'rgba(250,247,242,.2)',
      accent:'#F0CD84',hanzi:'#E8D9B5',rule:'250,247,242',glow:'rgba(240,205,132,.13)',wm:.06,bloom:'rgba(170,190,255,.12)',vig:'rgba(0,0,12,.36)',grain:.12,sw:'linear-gradient(160deg,#1C2C4E,#0A1226)'},
    red:{label:'Red',bg1:'#8B1A1A',bg2:'#3A0A0A',text:CREAM,muted:'rgba(250,247,242,.74)',line:'rgba(250,247,242,.24)',
      accent:'#F0CD84',hanzi:'#E8D9B5',rule:'250,247,242',glow:'rgba(240,205,132,.14)',wm:.06,bloom:'rgba(255,190,150,.14)',vig:'rgba(20,0,0,.42)',grain:.12,sw:'linear-gradient(160deg,#8B1A1A,#3A0A0A)'},
    forest:{label:'Forest',bg1:'#1F4B39',bg2:'#0D231A',text:CREAM,muted:'rgba(250,247,242,.72)',line:'rgba(250,247,242,.22)',
      accent:'#F0CD84',hanzi:'#E8D9B5',rule:'250,247,242',glow:'rgba(240,205,132,.15)',wm:.06,bloom:'rgba(255,255,235,.11)',vig:'rgba(0,0,0,.32)',grain:.12,sw:'linear-gradient(160deg,#1F4B39,#0D231A)'},
    black:{label:'Black',bg1:'#2A2A2A',bg2:'#080808',text:CREAM,muted:'rgba(250,247,242,.72)',line:'rgba(250,247,242,.22)',
      accent:'#F0CD84',hanzi:'#E8D9B5',rule:'250,247,242',glow:'rgba(240,205,132,.12)',wm:.06,bloom:'rgba(255,255,255,.09)',vig:'rgba(0,0,0,.5)',grain:.13,sw:'linear-gradient(160deg,#2A2A2A,#080808)'},
    cream:{label:'Cream',bg1:'#FAF7F2',bg2:'#EBE1CE',text:'#1B4332',muted:'rgba(27,67,50,.7)',line:'rgba(45,106,79,.3)',
      accent:RED,loss:RED,hanzi:RED,rule:'27,67,50',glow:'rgba(183,35,35,.07)',wm:.075,bloom:'rgba(255,255,255,.6)',vig:'rgba(110,80,30,.16)',grain:.09,sw:'linear-gradient(160deg,#FAF7F2,#EBE1CE)'}
  };
  // the colour each wind round defaults the Style swatch to when it's picked: East navy, South red, West green, North black
  var THEME_BY_ROUND=['midnight','red','forest','black'];
  window.THEMES=THEMES;

  function today(){
    try{return new Date().toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'});}catch(e){return '';}
  }
  var DEFAULT={
    title:'Mahjong night',
    sub:today(),
    round:0,
    names:['Anna','Budi','Citra','Dewi'],
    roundHands:{0:[['24','-8','-8','-8'],['-6','-6','18','-6'],['-12','30','-9','-9'],['8','-4','-12','8']],1:[],2:[],3:[]},
    theme:'forest',
    seat:'above',
    bg:'wind',
    useStart:false,
    starts:['200','200','200','200'],
    overall:null,
    showOverall:true,
    format:'story',
    ov:null,
    footer:'@tiles.by.tiles',
    tagline:'Play. Learn. Connect.'
  };

  function clone(o){return JSON.parse(JSON.stringify(o));}
  function load(){
    try{
      var s=JSON.parse(localStorage.getItem(KEY));
      if(s&&(Array.isArray(s.hands)||s.roundHands)&&Array.isArray(s.names)){
        var m=Object.assign(clone(DEFAULT),s);
        m.names=[0,1,2,3].map(function(i){return String(m.names[i]||'');});
        function cleanHands(arr){return (arr||[]).map(function(r){var o=[0,1,2,3].map(function(i){return r&&r[i]!=null?String(r[i]):'';});if(r&&r[4])o.push(String(r[4]));return o;});}
        var rh=(s.roundHands&&typeof s.roundHands==='object')?s.roundHands:null;
        m.roundHands={0:cleanHands(rh?rh[0]:(s.round===0?s.hands:null)),1:cleanHands(rh?rh[1]:(s.round===1?s.hands:null)),2:cleanHands(rh?rh[2]:(s.round===2?s.hands:null)),3:cleanHands(rh?rh[3]:(s.round===3?s.hands:null))};
        delete m.hands;delete m.ov;
        if(!THEMES[m.theme])m.theme='forest';
        if(!(m.round>=0&&m.round<5))m.round=0;
        if(m.seat!=='left')m.seat='above';
        if(['plain','soft','lattice','wind','winds'].indexOf(m.bg)<0)m.bg='wind';
        m.useStart=!!m.useStart;
        var st0=(s.starts&&s.starts.length===4)?s.starts:[0,1,2,3].map(function(){return s.startScore==null?'200':s.startScore;});
        m.starts=st0.map(String);delete m.startScore;
        if(!Array.isArray(m.overall)||m.overall.length!==4)m.overall=null;
        m.showOverall=m.showOverall!==false;
        if(!FORMATS[m.format])m.format='story';
        // an empty saved handle/tagline (e.g. from testing before these had real defaults) should
        // fall back to the brand default, not stay blank forever
        if(!m.footer)m.footer=DEFAULT.footer;
        if(!m.tagline)m.tagline=DEFAULT.tagline;
        return m;
      }
    }catch(e){}
    return clone(DEFAULT);
  }
  function curHands(){return state.roundHands[state.round]||(state.roundHands[state.round]=[]);}
  function sumRound(w){
    var hs=(state.roundHands[w]||[]).filter(hasVal),s=[0,0,0,0];
    hs.forEach(function(r){for(var i=0;i<4;i++)s[i]+=num(r[i]);});
    return s;
  }
  function netUpTo(w){
    var s=[0,0,0,0];
    for(var k=0;k<=w;k++){var rs=sumRound(k);for(var i=0;i<4;i++)s[i]+=rs[i];}
    return s;
  }
  function persist(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch(e){}}

  var state=load();
  var canvas=document.getElementById('c');
  var ctx=canvas.getContext('2d');

  function $(id){return document.getElementById(id);}
  function num(v){var n=parseFloat(v);return isFinite(n)?n:0;}
  function hasVal(r){return r.slice(0,4).some(function(v){return String(v).trim()!=='';});}
  function trimNum(n){var t=(Math.round(n*100)/100).toString();return isRii()?t.replace(/\B(?=(\d{3})+(?!\d))/g,'.'):t;}   // Riichi points are written with dots for thousands
  function fmt(n){if(n>0)return '+'+trimNum(n);if(n<0)return '\u2212'+trimNum(Math.abs(n));return '0';}
  function plain(n){return n<0?'\u2212'+trimNum(Math.abs(n)):trimNum(n);}
  function fmtTotal(n){return state.useStart?plain(n):fmt(n);}
  function joinNames(a){return a.length<=1?a.join(''):a.slice(0,-1).join(', ')+' & '+a[a.length-1];}
  function clean(v){return String(v||'').trim();}

  // who took each hand: the top score in the row, unless every entered score is equal
  function rowWinners(row){
    var vals=row.slice(0,4).map(function(v){var s=String(v).trim();return s===''?null:num(s);});
    var ent=vals.filter(function(v){return v!==null;});
    var res=[false,false,false,false];
    if(row[4]==='draw'||row[4]==='invalid'||row[4]==='false')return res;
    if(row[4]==='double'||row[4]==='triple'){vals.forEach(function(v,i){res[i]=v!==null&&v>0;});return res;}
    if(ent.length<2)return res;
    var mx=Math.max.apply(null,ent),mn=Math.min.apply(null,ent);
    if(mx===mn)return res;
    vals.forEach(function(v,i){res[i]=v!==null&&v===mx;});
    return res;
  }

  function stats(){
    var names=state.names.map(function(v,i){return clean(v)||('Player '+(i+1));});
    if(state.round===4){
      // whole game: one row per wind round (from that round's own hands, wherever they came from),
      // then the overall result, starting score plus the net of every hand across all four rounds
      var bases4=[0,1,2,3].map(function(i){return state.useStart?num(state.starts[i]):0;});
      var any4=[0,1,2,3].some(function(w){return (state.roundHands[w]||[]).filter(hasVal).length>0;});
      var orows=[],ot=bases4.slice(),ow=[],olevel=false;
      if(any4){
        orows=[0,1,2,3].map(function(w){
          var hs=(state.roundHands[w]||[]).filter(hasVal);
          if(!hs.length)return null;
          var tt=bases4.slice();
          hs.forEach(function(r){for(var i=0;i<4;i++)tt[i]+=num(r[i]);});
          return tt.map(function(v){return String(Math.round(v*100)/100);});
        });
        var netAll=[0,0,0,0];
        [0,1,2,3].forEach(function(w){sumRound(w).forEach(function(v,i){netAll[i]+=v;});});
        ot=bases4.map(function(b,i){return Math.round((b+netAll[i])*100)/100;});
        var omx=Math.max.apply(null,ot);
        ow=ot.map(function(v,i){return v===omx?i:-1;}).filter(function(i){return i>=0;});
        if(ow.length===4){ow=[];olevel=true;}
      }
      return {names:names,rows:orows,totals:ot,winners:ow,level:olevel,bases:[0,0,0,0]};
    }
    var rows=curHands().filter(hasVal);
    var bases=[0,1,2,3].map(function(i){return state.useStart?num(state.starts[i]):0;});
    var totals=[0,1,2,3].map(function(i){
      return Math.round((bases[i]+rows.reduce(function(a,r){return a+num(r[i]);},0))*100)/100;
    });
    var winners=[],level=false;
    if(rows.length){
      var mx=Math.max.apply(null,totals);
      winners=totals.map(function(v,i){return v===mx?i:-1;}).filter(function(i){return i>=0;});
      if(winners.length===4){winners=[];level=true;}
    }
    return {names:names,rows:rows,totals:totals,winners:winners,level:level,bases:bases};
  }

  /* ---------- canvas drawing ---------- */
  function spacing(px){if('letterSpacing' in ctx)ctx.letterSpacing=px+'px';}
  function sans(w){return w+' '+S+'px '+INTER;}
  function fit(text,maxW,weight,fam,start,min){
    var s=start;
    while(s>min){
      ctx.font=weight+' '+s+'px '+fam;
      if(ctx.measureText(text).width<=maxW)break;
      s-=2;
    }
    ctx.font=weight+' '+s+'px '+fam;
    return s;
  }
  function rr(x,y,w,h,r){
    ctx.beginPath();
    ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);
    ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
    ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);
    ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath();
  }
  function crown(cx,top,w,color){
    var s=w/100;
    ctx.save();
    ctx.translate(cx-w/2,top);ctx.scale(s,s);
    ctx.fillStyle=color;ctx.strokeStyle=color;ctx.lineJoin='round';ctx.lineWidth=6;
    ctx.beginPath();
    ctx.moveTo(8,48);ctx.lineTo(4,20);ctx.lineTo(28,38);ctx.lineTo(50,8);
    ctx.lineTo(72,38);ctx.lineTo(96,20);ctx.lineTo(92,48);ctx.closePath();
    ctx.fill();ctx.stroke();
    [[4,18],[50,5],[96,18]].forEach(function(p){ctx.beginPath();ctx.arc(p[0],p[1],6,0,Math.PI*2);ctx.fill();});
    rr(8,55,84,11,4);ctx.fill();
    ctx.restore();
  }
  // KaiTi, semibold: regular weight plus a fine same-colour stroke, so the look holds on every device
  function kai(glyph,x,y,size,color,align,base){
    ctx.save();
    ctx.font='400 '+size+'px '+KAI;
    ctx.textAlign=align||'left';ctx.textBaseline=base||'alphabetic';
    ctx.fillStyle=color;ctx.strokeStyle=color;ctx.lineWidth=size*0.03;ctx.lineJoin='round';
    spacing(0);
    ctx.strokeText(glyph,x,y);ctx.fillText(glyph,x,y);
    ctx.restore();
  }
  function img(key,cx,top,h){
    var im=IMG[key];if(!im)return;
    var w=h*ASPECT[key];
    ctx.save();
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    ctx.drawImage(im,cx-w/2,top,w,h);
    ctx.restore();
  }
  // wind tile: your own artwork for each round wind
  function windTile(cx,cy,h,rd){
    img(rd.img,cx,cy-h/2,h);
  }
  function hline(x1,x2,y,color,w,alpha){
    ctx.save();ctx.globalAlpha=alpha==null?1:alpha;ctx.strokeStyle=color;ctx.lineWidth=w;
    ctx.beginPath();ctx.moveTo(x1,y);ctx.lineTo(x2,y);ctx.stroke();ctx.restore();
  }

  /* ---------- background layers ---------- */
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
  // faint field of logo-shaped octagons, cleared toward the middle so the scores stay calm
  function lattice(t){
    var c=document.createElement('canvas');c.width=W;c.height=H;
    var x=c.getContext('2d');
    var w=150,h=180*(H/1920),gx=16,gy=16,cx_=w*0.27,cy_=h*0.2;
    x.strokeStyle='rgba('+t.rule+',.085)';x.lineWidth=2.5;x.lineJoin='round';
    for(var r=-1;r*(h+gy)<H+h;r++){
      for(var k=-1;k*(w+gx)<W+w;k++){
        var ox=k*(w+gx)+(r%2!==0?(w+gx)/2:0),oy=r*(h+gy);
        x.beginPath();
        x.moveTo(ox+cx_,oy);x.lineTo(ox+w-cx_,oy);x.lineTo(ox+w,oy+cy_);x.lineTo(ox+w,oy+h-cy_);
        x.lineTo(ox+w-cx_,oy+h);x.lineTo(ox+cx_,oy+h);x.lineTo(ox,oy+h-cy_);x.lineTo(ox,oy+cy_);
        x.closePath();x.stroke();
      }
    }
    x.globalCompositeOperation='destination-out';
    var m=x.createRadialGradient(W/2,H*0.5,180,W/2,H*0.5,760);
    m.addColorStop(0,'rgba(0,0,0,.92)');m.addColorStop(1,'rgba(0,0,0,0)');
    x.fillStyle=m;x.fillRect(0,0,W,H);
    ctx.drawImage(c,0,0);
  }
  function background(t,rd,isOv){
    var mode=state.bg;
    if(isOv&&mode==='wind')mode='winds';
    var g=ctx.createLinearGradient(0,0,0,H);
    g.addColorStop(0,t.bg1);g.addColorStop(1,t.bg2);
    ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
    if(mode==='plain')return;
    // light from above and darker corners go underneath, so they never wash out the hanzi
    var b=ctx.createRadialGradient(W/2,120,0,W/2,120,1000);
    b.addColorStop(0,t.bloom);b.addColorStop(1,'rgba(255,255,255,0)');
    ctx.fillStyle=b;ctx.fillRect(0,0,W,H);
    var v=ctx.createRadialGradient(W/2,H*0.46,H*0.28,W/2,H*0.46,H*0.82);
    v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,t.vig);
    ctx.fillStyle=v;ctx.fillRect(0,0,W,H);
    if(mode==='lattice')lattice(t);
    if(mode==='wind'){
      // the round wind, enormous and barely there, bleeding off the lower right
      var wc=document.createElement('canvas');wc.width=W;wc.height=H;
      var sv=ctx;ctx=wc.getContext('2d');
      kai(rd.h,W*0.72,H*0.70,1100*(H/1920),t.text,'center','middle');
      ctx=sv;
      ctx.save();ctx.globalAlpha=t.wm;ctx.drawImage(wc,0,0);ctx.restore();
    }
    if(mode==='winds'){
      // all four winds, large and bleeding off the edges like the single one,
      // counter-clockwise: East bottom right, South upper right, West upper left, North bottom left
      var wc2=document.createElement('canvas');wc2.width=W;wc2.height=H;
      var sv2=ctx;ctx=wc2.getContext('2d');
      var px=[.84,.84,.16,.16],py=[.78,.22,.22,.78];
      ROUNDS.forEach(function(r,ki){kai(r.h,W*px[ki],H*py[ki],860*(H/1920),t.text,'center','middle');});
      ctx=sv2;
      ctx.save();ctx.globalAlpha=t.wm;ctx.drawImage(wc2,0,0);ctx.restore();
    }
    ctx.save();
    ctx.globalCompositeOperation='overlay';ctx.globalAlpha=t.grain;
    ctx.fillStyle=noisePattern();ctx.fillRect(0,0,W,H);
    ctx.restore();
  }

  /* ---------- Riichi: the story is the hanchan result (place, points, uma, oka, chombo and the hanchan score) ---------- */
  function riiResult(){
    var cfg=modeConfig(),rp=replay(game.events,cfg),tot=gTotals(rp),RO=cfg.riichi,fin=TBTRules.riichiFinal(tot,rp.chombo,RO.start);
    var live=rp.hands.filter(function(h){return !h.late;}),last=live[live.length-1];
    var rows=fin.map(function(r){return {i:r.i,name:clean(viewNames()[r.i])||('Player '+(r.i+1)),place:r.place,pts:tot[r.i],uma:r.uma,oka:r.oka,ch:r.chombo,total:r.total};})
      .sort(function(a,b){return a.place-b.place||b.total-a.total||a.i-b.i;});
    return {rows:rows,start:RO.start,len:RO.len,done:rp.done,hands:live.length,wind:last?last.wind:0,
      label:rp.done?'Final result':live.length?'After '+ROUNDS[last.wind].en+' '+(last.round%4+1):'Not started',deposits:rp.deposits};
  }
  // Poin 108: the round result for the story card, in place order (tie-break of the rules), with what made each score
  function p8Result(){
    var cfg=modeConfig(),rp=replay(game.events,cfg),o=TBTRules.p108Order(rp.hands),live=rp.hands.filter(function(h){return !h.late;});
    var games=live.filter(function(h){return h.kind!=='false'&&h.kind!=='invalid';}).length,last=live[live.length-1];
    var rows=[0,1,2,3].map(function(i){
      var zm=0,hu=0,q=0,pen=0;live.forEach(function(h){var ev=game.events[h.i];if(h.winners.indexOf(i)>=0){if(h.kind==='zimo')zm++;else hu++;}var a=ev.quads&&ev.quads[i];if(a)q+=(a[0]||0)+(a[1]||0);if(h.kind==='false'&&ev.who===i)pen++;if(ev.pen&&ev.pen[i])pen+=ev.pen[i];});
      return {i:i,name:clean(viewNames()[i])||('Player '+(i+1)),place:o.place[i]-1,total:o.totals[i],zm:zm,hu:hu,q:q,pen:pen};
    }).sort(function(a,b){return a.place-b.place||a.i-b.i;});
    return {rows:rows,p8:true,done:rp.done,hands:live.length,wind:last?last.wind:0,label:rp.done?'Final result':games?'After game '+games+' of 8':'Not started',min:cfg.minPoint};
  }
  function genResult(){
    var cfg=modeConfig(),rp=replay(game.events,cfg),live=rp.hands.filter(function(h){return !h.late;}),last=live[live.length-1],tot=[0,0,0,0];
    live.forEach(function(h){h.deltas.forEach(function(v,i){tot[i]+=v;});});
    var rows=[0,1,2,3].map(function(i){
      var zm=0,hu=0,pen=0;live.forEach(function(h){var ev=game.events[h.i];if(h.winners.indexOf(i)>=0){if(h.kind==='zimo')zm++;else hu++;}if((h.kind==='invalid'||h.kind==='false')&&ev.who===i)pen++;});
      return {i:i,name:clean(viewNames()[i])||('Player '+(i+1)),total:Math.round(tot[i]*100)/100,zm:zm,hu:hu,q:0,pen:pen};
    }).sort(function(a,b){return b.total-a.total||a.i-b.i;});
    rows.forEach(function(r,k){r.place=k&&rows[k-1].total===r.total?rows[k-1].place:k;});
    return {rows:rows,gen:true,mode:cfg.rs.short||cfg.rs.name,done:rp.done,hands:live.length,wind:last?last.wind:0,label:rp.done?'Final result':live.length?'After '+ROUNDS[last.wind].en+' round':'Not started'};
  }
  function riiPts(n){return (n<0?'−':'')+String(Math.abs(Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g,'.');}
  function riiSc(v){v=Math.round(v*10)/10;return (v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(1);}
  function drawRiichi(t){
    var R=isP8()?p8Result():isRii()?riiResult():genResult(),isStory=state.format==='story',cx=W/2,mx=90,gridW=W-mx*2,rd=ROUNDS[R.wind]||ROUNDS[0];
    var sc=R.p8?function(v){return String(Math.round(v));}:R.gen?fmt:riiSc;
    background(t,rd,false);
    ctx.textBaseline='alphabetic';ctx.textAlign='left';spacing(0);
    var TOP=isStory?256:64,tH=isStory?204:132,footLh=56,FOOT_TOP=isStory?1468:H-(footLh+58+56);
    // header: logo, title, date / time, and what the card shows
    var tW=tH*ASPECT.logo;img('logo',mx+tW/2,TOP,tH);
    var tx=mx+tW+(isStory?44:34),tmax=W-mx-tx,title=clean(state.title)||'Mahjong night',sub=clean(state.sub);
    var what=R.gen?R.mode+'   \u00b7   '+R.label:R.p8?'Poin 108   \u00b7   '+R.label:(R.len==='east'?'East only':'East-South')+'   \u00b7   '+R.label;
    if(isStory){
      fit(title,tmax,900,PLAY,TITLE,38);ctx.fillStyle=t.text;ctx.fillText(title,tx,TOP+69);
      var ry=TOP+134;
      if(sub){fit(sub,tmax,400,PLAY,S,22);ctx.fillStyle=t.muted;ctx.fillText(sub,tx,ry);ry=TOP+189;}
      fit(what,tmax,400,PLAY,S,20);ctx.fillStyle=t.text;ctx.fillText(what,tx,ry);
    }else{
      var ts=fit(title,tmax,900,PLAY,60,26),lh2=ts+30,by2=TOP+tH/2-lh2/2+ts*0.78;
      ctx.fillStyle=t.text;ctx.fillText(title,tx,by2);
      var l2=sub?sub+'   ·   '+what:what;fit(l2,tmax,400,PLAY,S,18);ctx.fillStyle=t.muted;ctx.fillText(l2,tx,by2+lh2*0.62);
    }
    // the table: one row per player in place order, the hanchan score on the right; points and the parts of the score underneath the name
    var headH=isStory?70:56,rowH=isStory?136:104,spotH=isStory?200:140,noteH=0,gapS=isStory?50:34;
    var top1=TOP+tH+(isStory?46:30),blockH=headH+rowH*4+gapS+spotH+noteH,y=top1+Math.max(0,(FOOT_TOP-top1-blockH)/2);
    ctx.font=sans(400);ctx.fillStyle=t.muted;ctx.textAlign='left';ctx.fillText('Player',mx,y+headH-24);
    ctx.textAlign='right';ctx.fillText('Score',W-mx,y+headH-24);
    hline(mx,W-mx,y+headH,t.text,2.5,.95);
    var top=R.rows.filter(function(r){return r.place===0;}),bw=isStory?96:80,bh=isStory?52:44,nx=mx+bw+28,scoreW=isStory?230:190;
    R.rows.forEach(function(r,k){
      var ry0=y+headH+k*rowH,mid=ry0+rowH/2,first=r.place===0&&R.hands>0;
      if(k)hline(mx,W-mx,ry0,t.text,1.5,.18);
      // place
      ctx.save();rr(mx,mid-bh/2,bw,bh,bh/2);
      if(first){ctx.fillStyle=t.accent;ctx.fill();}else{ctx.strokeStyle=t.text;ctx.globalAlpha=.35;ctx.lineWidth=2;ctx.stroke();}
      ctx.restore();
      ctx.font='700 '+(isStory?28:24)+'px '+INTER;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=first?t.bg2:t.text;
      ctx.fillText(['1st','2nd','3rd','4th'][r.place],mx+bw/2,mid+1);
      // name and the parts of the score
      ctx.textBaseline='alphabetic';ctx.textAlign='left';
      fit(r.name,W-mx-scoreW-nx,700,PLAY,isStory?46:38,24);ctx.fillStyle=t.text;ctx.fillText(r.name,nx,mid-(isStory?6:4));
      var parts;
      if(R.p8||R.gen){parts=[];if(r.zm)parts.push(r.zm+' Zi Mo');if(r.hu)parts.push(r.hu+' Hu');if(r.q)parts.push(r.q+' kong'+(r.q>1?'s':''));if(r.pen)parts.push(r.pen+(R.gen?' invalid or false win'+(r.pen>1?'s':''):' penalt'+(r.pen>1?'ies':'y')));if(!parts.length)parts.push('No win');}
      else{parts=[riiPts(r.pts),'uma '+riiSc(r.uma)];if(r.oka)parts.push('oka '+riiSc(r.oka));if(r.ch)parts.push('chombo '+riiSc(r.ch));}
      fit(parts.join('  ·  '),W-mx-scoreW-nx,400,INTER,isStory?28:24,18);ctx.fillStyle=t.muted;ctx.fillText(parts.join('  ·  '),nx,mid+(isStory?40:32));
      // hanchan score
      ctx.textAlign='right';ctx.textBaseline='middle';ctx.font='900 '+(isStory?62:50)+'px '+PLAY;
      ctx.fillStyle=first?t.accent:t.text;ctx.fillText(sc(r.total),W-mx,mid+2);
    });
    var yb=y+headH+rowH*4;hline(mx,W-mx,yb,t.text,2.5,.95);
    // the winner
    var yS=yb+gapS;
    if(R.hands&&top.length){
      var gl=ctx.createRadialGradient(cx,yS+spotH*0.45,0,cx,yS+spotH*0.45,460);gl.addColorStop(0,t.glow);gl.addColorStop(1,'rgba(0,0,0,0)');
      ctx.fillStyle=gl;ctx.fillRect(0,yS-200,W,spotH+400);
      var cw=isStory?96:60,no=isStory?63:42,lo=isStory?36:30,lo2=isStory?46:38;
      crown(cx,yS,cw,t.accent);
      var wn=joinNames(top.map(function(r){return r.name;}));
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=t.text;fit(wn,gridW,700,PLAY,S,20);ctx.fillText(wn,cx,yS+no+lo);
      ctx.font=sans(400);ctx.fillStyle=t.muted;ctx.fillText((top.length>1?'Tied on ':(R.done?'Wins with ':'Leads with '))+sc(top[0].total),cx,yS+no+lo+lo2);
    }
    // footer, as on the other cards
    var ft=clean(state.footer),tg=clean(state.tagline);
    if(isStory){
      img('logo',cx,FOOT_TOP,92);ctx.textAlign='center';ctx.textBaseline='middle';
      if(ft){ctx.font=sans(400);spacing(2);ctx.fillStyle=t.text;ctx.fillText(ft,cx,FOOT_TOP+92+42);spacing(0);}
      if(tg){fit(tg,gridW,400,INTER,S,20);ctx.fillStyle=t.muted;ctx.fillText(tg,cx,FOOT_TOP+92+88);}
    }else{
      ctx.font=sans(400);spacing(2);
      var fw=ft?ctx.measureText(ft).width:0,gapL=ft?16:0,x0=cx-(footLh+gapL+fw)/2;
      img('logo',x0+footLh/2,FOOT_TOP,footLh);
      if(ft){ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillStyle=t.text;ctx.fillText(ft,x0+footLh+gapL,FOOT_TOP+footLh/2);}
      spacing(0);
      if(tg){ctx.textAlign='center';ctx.textBaseline='middle';fit(tg,gridW,400,INTER,S-6,18);ctx.fillStyle=t.muted;ctx.fillText(tg,cx,FOOT_TOP+footLh+30);}
    }
  }
  // the Story panel for a Riichi game: the hanchan card instead of the wind round editor
  function cardFam(){return modeConfig().rs.fam;}
  function useResult(){var v=(state.cardFor||{})[cardFam()];return v?v==='result':(isRii()||isP8());}
  function setCard(k){state.cardFor=state.cardFor||{};state.cardFor[cardFam()]=k;syncCardButtons();if(k==='result')riiStoryEnter();else{var rp=replay(game.events,modeConfig());if(rp.hands.length)loadRound(rp.hands[rp.hands.length-1].wind);else refresh();}}
  function syncCardButtons(){var box=$('cardfmt');if(!box)return;var r=useResult();box.querySelectorAll('.btn').forEach(function(b){b.setAttribute('aria-pressed',String((b.dataset.k==='result')===r));});}
  function riiStoryUi(on){
    var hide=[$('rchips').closest('.card'),$('rounds').closest('.card'),$('names').closest('.card'),$('handsEditor').closest('.card'),$('seat').closest('.field')];
    hide.forEach(function(el){if(el)el.hidden=on;});
    $('riiStoryCard').hidden=!on;
    var ld=document.querySelector('#tab-story .lede');if(ld){if(!ld.dataset.tbt)ld.dataset.tbt=ld.textContent;ld.textContent=on?(isP8()?'The result of your Poin 108 round, ready to share. Pick a style and a format, then save the image.':isRii()?'The hanchan result of your Riichi game, ready to share. Pick a style and a format, then save the image.':'The result of your game, ready to share. Pick a style and a format, then save the image.'):ld.dataset.tbt;}
    var rc=$('riiStoryCard');if(rc&&on){rc.querySelector('h2').textContent=isP8()?'Round result':isRii()?'Hanchan result':'Game result';rc.querySelector('p').textContent=!isP8()&&!isRii()?'The four players in place order with their net score over the whole game, and what made it. Before the last hand it shows the scores as they stand.':isP8()?'The four players in place order with their score over the 8 games. A level score goes to the most games won, then to the fewest winning tiles given. Before the last game it shows the scores as they stand.':'The final table of your Riichi game: place, points, uma, oka and chombo, and the hanchan score. Before the last hand it shows the scores as they stand.';}
  }
  function riiStoryEnter(){state.title=game.title;state.sub=game.date;$('title').value=state.title;$('sub').value=state.sub;refresh();}

  function draw(){
    applyFormat();
    var t=THEMES[state.theme]||THEMES.forest;
    if(useResult()){drawRiichi(t);return;}
    var st=stats(),names=st.names,rows=st.rows,totals=st.totals,winners=st.winners;
    var rd=ROUNDS[state.round]||ROUNDS[0];
    var isOv=state.round===4;
    state.overall=(!isOv&&state.round>=1)?netUpTo(state.round):null;   // net across rounds 0..current, live
    var cf=isOv?fmtTotal:fmt;
    var n=rows.length;
    var mode=state.seat==='left'?'left':'above';
    var hasOvEarly=!isOv&&state.round>=1&&state.showOverall;
    var cx=W/2,mx=90,gridW=W-mx*2,labelW=116,colW=(gridW-labelW)/4;   // fixed regardless of round, so every wind lines up in exactly the same place
    function colX(i){return mx+labelW+colW*i+colW/2;}
    function cl(i){return mx+labelW+colW*i;}

    // background and frame
    background(t,rd,isOv);

    ctx.textBaseline='alphabetic';ctx.textAlign='left';spacing(0);

    // layout: title block pinned to the top of the story safe zone, footer pinned to the bottom,
    // the scoreboard sits in the space between with equal breathing room above and below
    // the title block and footer sit a fixed distance from the top/bottom in the tall Story format
    // (that's Instagram's safe zone, clear of the profile ring and reply bar); a feed post has no such
    // bars, so Post formats only shrink that outer margin, never the header/footer content itself,
    // which stays a fixed height since its text doesn't shrink
    var isStory=state.format==='story',k=isStory?1:H/1920;
    var hasStart=!isOv&&state.useStart&&n>0,rowCount=n+(hasStart?1:0),r0=hasStart?1:0;
    // as a round runs longer, a feed post (no Instagram safe zone to respect) shrinks its header
    // and footer further, on top of the format's own scale; Story never shrinks them, it moves them
    // instead (below), so the row spacing you see with 4 hands stays the row spacing at 16
    var handK=isStory?1:Math.max(0.6,1-Math.max(0,rowCount-4)*0.035);
    var footerOneLine=!isStory&&rowCount>8; // the tagline is the first thing to go once hands pile up
    var TOP=isStory?256:Math.max(40,Math.round(64*handK));
    var tH=isStory?204:Math.max(80,Math.round(132*handK));
    // the footer's own margin is sized to what the footer actually draws (its logo row, plus a
    // tagline line when one is shown), never independently of it, that's what let the crown and
    // the footer logo clash before: the margin could shrink past the footer's real height
    var footLh=Math.max(34,Math.round(56*handK));
    var footH=footerOneLine?footLh:footLh+58;
    var FOOT_MARGIN=isStory?452:footH+56;
    var FOOT_TOP=isStory?1468:H-FOOT_MARGIN;
    var ks=isStory?1:k*handK;
    var headH=mode==='above'?Math.max(118,Math.round(124*ks)):Math.max(66,Math.round(84*ks));
    var padRows=isStory?12:10,totalH=Math.max(64,Math.round(96*ks)),gap2=Math.round(64*ks),MIN_M=Math.round(56*ks);
    var hasWinner=winners.length>0;
    var spotH=hasWinner?(isStory?Math.max(230,160):Math.max(150,Math.round(160*ks))):Math.max(86,Math.round(100*ks));
    var emptyH=90;
    var hasOv=hasOvEarly,ovH=hasOv?64:0;
    var fixedM=headH+padRows+totalH+ovH+gap2+spotH;
    var rowH=0,rowsBlock=emptyH;
    if(isStory){
      // Story: row spacing stays fixed as long as possible, the header and footer move first to
      // make room. Only once a round is long enough that moving them as far as they reasonably can
      // still isn't enough (well past the 12-16 hand range) does row spacing give a little, and even
      // then only by as much as still needed, never enough to actually collide with the footer
      var ROWH=58,zoneH_base=1468-(256+204+46); // FOOT_TOP - (TOP+tH+headerGap), the room a 4-hand round has always had
      rowsBlock=n?ROWH*rowCount:emptyH;
      var need=Math.max(0,fixedM+rowsBlock-zoneH_base);
      var topRoom=256-70,botRoom=452-180,maxBorrow=topRoom+botRoom,half=need/2;
      var dTop=Math.min(half,topRoom),dBot=Math.min(need-dTop,botRoom);
      dTop=Math.min(need-dBot,topRoom);
      TOP=256-dTop;FOOT_TOP=1468+dBot;
      rowH=ROWH;
      var leftover=need-(dTop+dBot);
      if(n&&leftover>0)rowH=Math.max(34,ROWH-leftover/rowCount);
      rowsBlock=n?rowH*rowCount:emptyH;
    }
    var headerGap=isStory?46:30;
    var zoneTop=TOP+tH+headerGap,zoneH=FOOT_TOP-zoneTop;
    if(!isStory&&n){
      rowH=Math.max(26,Math.min(72,(zoneH-2*MIN_M-fixedM)/rowCount));
      rowsBlock=rowH*rowCount;
    }
    var yH=zoneTop;
    var yR=yH+headH+padRows;
    var yT=yR+rowsBlock;

    // top block: wind tile at left; title, date / time, wind round stacked beside it
    var tW=tH*(isOv?ASPECT.logo:ASPECT[rd.img]),y0=TOP;
    if(isOv)img('logo',mx+tW/2,y0,tH);else windTile(mx+tW/2,y0+tH/2,tH,rd);
    var tx=mx+tW+(isStory?44:34),tmax=W-mx-tx;
    ctx.textAlign='left';ctx.textBaseline='alphabetic';
    var title=clean(state.title)||'Mahjong night';
    if(isStory){
      // title, date / time and wind round: three lines, equal clear gap between them
      var b1=y0+69,b2=y0+134,b3=y0+189;
      fit(title,tmax,900,PLAY,TITLE,38);
      ctx.fillStyle=t.text;ctx.fillText(title,tx,b1);
      var sub=clean(state.sub),ry=b2;
      if(sub){
        fit(sub,tmax,400,PLAY,S,22);
        ctx.fillStyle=t.muted;ctx.fillText(sub,tx,b2);
        ry=b3;
      }
      ctx.font='400 '+S+'px '+PLAY;ctx.fillStyle=t.text;
      ctx.fillText(isOv?'Whole game':rd.en+' round',tx,ry);
    }else{
      // a feed post has no safe zone to clear, so the header is just a title line over one
      // combined date/round line, centred beside the tile rather than stacked to its height
      var ts=fit(title,tmax,900,PLAY,Math.max(34,Math.round(60*handK)),26);
      var lh2=ts+30,by2=y0+tH/2-lh2/2+ts*0.78;
      ctx.fillStyle=t.text;ctx.fillText(title,tx,by2);
      var sub2=clean(state.sub),rd2=isOv?'Whole game':rd.en+' round',line2=sub2?sub2+'   \u00b7   '+rd2:rd2;
      fit(line2,tmax,400,PLAY,S,18);
      ctx.fillStyle=t.muted;ctx.fillText(line2,tx,by2+lh2*0.62);
    }

    // subtle vertical rules between players, fading out at both ends
    var v1=yH,v2=yT+totalH+ovH-6;   // full height, starting at the top of the header row
    for(var vi=0;vi<4;vi++){
      var vg=ctx.createLinearGradient(0,v1,0,v2);
      vg.addColorStop(0,'rgba('+t.rule+',0)');
      vg.addColorStop(.06,'rgba('+t.rule+',.7)');
      vg.addColorStop(.94,'rgba('+t.rule+',.7)');
      vg.addColorStop(1,'rgba('+t.rule+',0)');
      ctx.save();ctx.strokeStyle=vg;ctx.lineWidth=2;
      ctx.beginPath();ctx.moveTo(cl(vi),v1);ctx.lineTo(cl(vi),v2);ctx.stroke();ctx.restore();
    }

    // column edges for scores: fixed right edge inside each cell, or a centred block when hanzi sit above
    var pad=16,xr=[];
    for(var c=0;c<4;c++){
      if(mode==='left'){xr[c]=cl(c)+colW-pad;continue;}
      var wr=0;
      ctx.font=sans(700);
      rows.forEach(function(row){
        if(!row)return;
        var raw=String(row[c]).trim();
        if(raw!=='')wr=Math.max(wr,ctx.measureText(cf(num(raw))).width);
      });
      ctx.font=sans(winners.indexOf(c)>=0?700:400);
      var wt=ctx.measureText(fmtTotal(totals[c])).width;
      if(hasStart){ctx.font=sans(400);wt=Math.max(wt,ctx.measureText(plain(st.bases[c])).width);}
      if(hasOv){ctx.font=sans(400);wt=Math.max(wt,ctx.measureText(fmt(state.overall[c])).width);}
      xr[c]=colX(c)+Math.max(wr,wt)/2;
    }

    // header
    var hs=S,gp=10,ns=S;
    var room=mode==='left'?colW-2*pad-hs-gp:colW-28;
    for(var q=0;q<4;q++){
      ns=Math.min(ns,fit(names[q],Math.max(40,room),700,PLAY,S,18));
    }
    var nameFont='700 '+ns+'px '+PLAY;
    var yB=mode==='left'?yH+50:yH+98;
    ctx.textAlign='left';ctx.textBaseline='alphabetic';
    ctx.font=sans(400);ctx.fillStyle=t.muted;
    ctx.fillText(isOv?'Round':'Hand',mx,yB);
    for(var i=0;i<4;i++){
      if(mode==='left'){
        // hanzi pinned to the cell's left edge, name shares the right edge with the scores
        kai(ROUNDS[i].h,cl(i)+pad,yB+2,hs,t.hanzi,'left','alphabetic');
        ctx.font=nameFont;ctx.textAlign='right';ctx.textBaseline='alphabetic';
        ctx.fillStyle=t.text;ctx.fillText(names[i],xr[i],yB);
      }else{
        // hanzi above, both centred on the column axis
        kai(ROUNDS[i].h,colX(i),yH+46,hs,t.hanzi,'center','alphabetic');
        ctx.font=nameFont;ctx.textAlign='center';ctx.textBaseline='alphabetic';
        ctx.fillStyle=t.text;ctx.fillText(names[i],colX(i),yB);
      }
    }
    hline(mx,W-mx,yH+headH,t.text,2.5,.95);

    // hands: same size throughout, the top score in each hand is bold
    if(!n){
      ctx.textAlign='center';ctx.textBaseline='alphabetic';
      ctx.font=sans(400);ctx.fillStyle=t.muted;
      ctx.fillText('Add a hand to begin',cx,yR+emptyH/2+10);
    }else{
      if(hasStart){
        var ys=yR+rowH/2+S*0.36;
        ctx.textBaseline='alphabetic';
        ctx.textAlign='left';ctx.font=sans(400);ctx.fillStyle=t.muted;
        ctx.fillText('Start',mx,ys);
        ctx.textAlign='right';
        for(var sc=0;sc<4;sc++)ctx.fillText(plain(st.bases[sc]),xr[sc],ys);
      }
      rows.forEach(function(row,r){
        var yb=yR+(r+r0)*rowH+rowH/2+S*0.36;
        row=row||['','','',''];
        var win=rowWinners(row);
        ctx.textBaseline='alphabetic';
        ctx.textAlign='left';ctx.font=sans(400);ctx.fillStyle=t.muted;
        ctx.fillText(isOv?ROUNDS[r].en:String(r+1),mx,yb);
        ctx.textAlign='right';
        for(var c=0;c<4;c++){
          var raw=String(row[c]).trim();
          if(raw==='')continue;
          ctx.font=sans(win[c]?700:400);
          ctx.fillStyle=(isOv&&win[c])?t.accent:t.text;
          ctx.fillText(cf(num(raw)),xr[c],yb);
        }
      });
    }

    // totals: same size, highest total in the accent colour
    hline(mx,W-mx,yT+6,t.text,2.5,.95);
    var tb=yT+6+(totalH-6)/2+S*0.36;
    ctx.textBaseline='alphabetic';
    ctx.textAlign='left';ctx.font=sans(400);ctx.fillStyle=t.muted;
    ctx.fillText(isOv?'Overall':'Total',mx,tb);
    for(var k=0;k<4;k++){
      var isWin=winners.indexOf(k)>=0;
      ctx.font=sans(isWin?700:400);
      ctx.fillStyle=isWin?t.accent:t.text;
      if(n){ctx.textAlign='right';ctx.fillText(fmtTotal(totals[k]),xr[k],tb);}
      else{ctx.textAlign='center';ctx.fillText(fmtTotal(totals[k]),colX(k),tb);}
    }

    // running overall total across the whole game, on its own line under the round total
    if(hasOv){
      var ob=tb+62;
      ctx.textBaseline='alphabetic';ctx.textAlign='left';ctx.font=sans(400);ctx.fillStyle=t.muted;
      ctx.fillText('Overall',mx,ob);
      ctx.textAlign='right';
      for(var oc=0;oc<4;oc++)ctx.fillText(fmt(state.overall[oc]),xr[oc],ob);
    }

    // winner: crown, name, result
    var yS=yT+totalH+ovH+gap2;
    if(hasWinner){
      var gl=ctx.createRadialGradient(cx,yS+spotH*0.45,0,cx,yS+spotH*0.45,460);
      gl.addColorStop(0,t.glow);gl.addColorStop(1,'rgba(0,0,0,0)');
      ctx.fillStyle=gl;ctx.fillRect(0,yS-300,W,spotH+600);

      var cw=isStory?96:60,no=isStory?63:42,lo=isStory?36:30,lo2=isStory?46:38;
      crown(cx,yS,cw,t.accent);
      var wn=joinNames(winners.map(function(i){return names[i];}));
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=t.text;
      fit(wn,gridW,700,PLAY,S,20);
      ctx.fillText(wn,cx,yS+no+lo);
      var line=winners.length>1?('Tied on '+fmtTotal(totals[winners[0]])):('Wins with '+fmtTotal(totals[winners[0]]));
      ctx.font=sans(400);ctx.fillStyle=t.muted;
      ctx.fillText(line,cx,yS+no+lo+lo2);
    }else if(st.level){
      ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.font=sans(400);ctx.fillStyle=t.muted;
      ctx.fillText('All level',cx,yS+spotH/2);
    }

    // footer: pinned to the bottom of the safe zone
    var ft=clean(state.footer),tg=clean(state.tagline);
    if(isStory){
      img('logo',cx,FOOT_TOP,92);
      ctx.textAlign='center';ctx.textBaseline='middle';
      if(ft){
        ctx.font=sans(400);spacing(2);ctx.fillStyle=t.text;
        ctx.fillText(ft,cx,FOOT_TOP+92+42);spacing(0);
      }
      if(tg){
        fit(tg,gridW,400,INTER,S,20);
        ctx.fillStyle=t.muted;ctx.fillText(tg,cx,FOOT_TOP+92+88);
      }
    }else{
      // one compact row: small logo beside the handle. A long round drops the tagline entirely,
      // so the footer never grows past this single line
      var lh3=footLh;
      ctx.font=sans(400);spacing(2);
      var fw=ft?ctx.measureText(ft).width:0,gapL=ft?16:0,rowW=lh3+gapL+fw,x0=cx-rowW/2;
      img('logo',x0+lh3/2,FOOT_TOP,lh3);
      if(ft){
        ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillStyle=t.text;
        ctx.fillText(ft,x0+lh3+gapL,FOOT_TOP+lh3/2);
      }
      spacing(0);
      if(tg&&!footerOneLine){
        ctx.textAlign='center';ctx.textBaseline='middle';
        fit(tg,gridW,400,INTER,S-6,18);
        ctx.fillStyle=t.muted;ctx.fillText(tg,cx,FOOT_TOP+lh3+30);
      }
    }
  }

  /* ---------- controls ---------- */
  var CROWN_SVG='<svg viewBox="0 0 100 70" width="16" height="11" aria-hidden="true"><path fill="currentColor" stroke="currentColor" stroke-width="6" stroke-linejoin="round" d="M8 48L4 20L28 38L50 8L72 38L96 20L92 48Z"/><circle cx="4" cy="18" r="6" fill="currentColor"/><circle cx="50" cy="5" r="6" fill="currentColor"/><circle cx="96" cy="18" r="6" fill="currentColor"/><rect x="8" y="55" width="84" height="11" rx="4" fill="currentColor"/></svg>';

  function buildRounds(){
    var box=$('rounds');box.textContent='';
    function pressAll(i){box.querySelectorAll('.rbtn').forEach(function(x,j){x.setAttribute('aria-pressed',j===i?'true':'false');});}
    ROUNDS.forEach(function(r,i){
      var b=document.createElement('button');
      b.type='button';b.className='rbtn';
      b.setAttribute('aria-pressed',state.round===i?'true':'false');
      b.setAttribute('aria-label',r.en+' round');
      var tile=document.createElement('span');tile.className='tile';
      var im=document.createElement('img');im.alt='';im.src=SRC[r.img];
      tile.appendChild(im);
      var tx=document.createElement('span');tx.textContent=r.en;
      b.appendChild(tile);b.appendChild(tx);
      b.addEventListener('click',function(){
        state.round=i;
        state.theme=THEME_BY_ROUND[i];
        pressAll(i);
        syncThemeButtons();
        buildRows();refresh();
      });
      box.appendChild(b);
    });
    // whole game: your logo (cream, green outline, red hanzi)
    var ob=document.createElement('button');
    ob.type='button';ob.className='rbtn';
    ob.setAttribute('aria-pressed',state.round===4?'true':'false');
    ob.setAttribute('aria-label','Overall, whole game');
    var ot=document.createElement('span');ot.className='tile';
    var oi=document.createElement('img');oi.alt='';oi.src=SRC.logo;
    ot.appendChild(oi);
    var otx=document.createElement('span');otx.textContent='Overall';
    ob.appendChild(ot);ob.appendChild(otx);
    ob.addEventListener('click',function(){pressAll(4);state.round=4;state.theme='cream';syncThemeButtons();refresh();});
    box.appendChild(ob);
  }
  function buildNames(){
    var box=$('names');box.textContent='';
    for(var i=0;i<4;i++){
      (function(i){
        var f=document.createElement('div');f.className='field';
        var l=document.createElement('label');l.htmlFor='name'+i;
        var h=document.createElement('span');h.className='han';h.textContent=ROUNDS[i].h;
        l.appendChild(h);l.appendChild(document.createTextNode(ROUNDS[i].en+' seat'));
        var inp=document.createElement('input');inp.id='name'+i;inp.maxLength=16;inp.autocomplete='off';
        inp.value=state.names[i];
        inp.addEventListener('input',function(){state.names[i]=inp.value;refresh();});
        f.appendChild(l);f.appendChild(inp);box.appendChild(f);
      })(i);
    }
  }
  function buildRows(){
    var box=$('rows');box.textContent='';
    curHands().forEach(function(row,r){
      var el=document.createElement('div');el.className='hrow';
      var idx=document.createElement('span');idx.className='idx';idx.textContent=r+1;
      el.appendChild(idx);
      for(var c=0;c<4;c++){
        var inp=document.createElement('input');
        inp.type='number';inp.step='any';inp.enterKeyHint='next';
        inp.dataset.r=r;inp.dataset.c=c;inp.value=row[c];
        inp.placeholder='0';
        el.appendChild(inp);
      }
      var del=document.createElement('button');
      del.type='button';del.className='del';del.dataset.r=r;del.textContent='\u00d7';
      del.setAttribute('aria-label','Remove hand '+(r+1));
      el.appendChild(del);
      box.appendChild(el);
    });
    labelInputs();
  }
  function labelInputs(){
    var st=stats();
    $('rows').querySelectorAll('input').forEach(function(inp){
      inp.setAttribute('aria-label','Hand '+(+inp.dataset.r+1)+', '+st.names[+inp.dataset.c]);
    });
  }
  function markWinners(){
    $('rows').querySelectorAll('.hrow').forEach(function(el,r){
      var win=rowWinners(curHands()[r]||['','','','']);
      el.querySelectorAll('input').forEach(function(inp,c){inp.classList.toggle('w',!!win[c]);});
    });
  }
  // each hand is zero-sum: what one player wins, the others lose. Flag any complete row that doesn't
  function markZeroSum(){
    $('rows').querySelectorAll('.hrow').forEach(function(el,r){
      var row=curHands()[r]||['','','',''];
      var vals=row.slice(0,4).map(function(v){var s=String(v).trim();return s===''?null:num(s);});
      var complete=vals.every(function(v){return v!==null;});
      var sum=complete?Math.round(vals.reduce(function(a,v){return a+v;},0)*100)/100:0;
      var bad=complete&&sum!==0;
      el.classList.toggle('bad',bad);
      var idx=el.querySelector('.idx');
      if(idx)idx.title=bad?('Doesn\'t sum to zero (total '+fmt(sum)+')'):'';
    });
  }
  function buildHead(){
    var h=$('hhead');h.textContent='';
    var hl=document.createElement('span');hl.textContent='Hand';hl.style.textAlign='left';h.appendChild(hl);
    for(var i=0;i<4;i++){h.appendChild(document.createElement('span'));}
    h.appendChild(document.createElement('span'));
    var t=$('totals');t.textContent='';
    var tl=document.createElement('span');tl.className='tl';tl.textContent='Total';t.appendChild(tl);
    for(var j=0;j<4;j++){var s=document.createElement('span');s.className='tv';t.appendChild(s);}
    t.appendChild(document.createElement('span'));
  }
  function syncThemeButtons(){
    $('themes').querySelectorAll('.theme').forEach(function(x){x.setAttribute('aria-pressed',x.dataset.k===state.theme?'true':'false');});
  }
  function buildThemes(){
    var box=$('themes');box.textContent='';
    Object.keys(THEMES).forEach(function(k){
      var b=document.createElement('button');
      b.type='button';b.className='theme';b.dataset.k=k;
      b.setAttribute('aria-pressed',state.theme===k?'true':'false');
      var sw=document.createElement('span');sw.className='sw';sw.style.background=THEMES[k].sw;
      var tx=document.createElement('span');tx.textContent=THEMES[k].label;
      b.appendChild(sw);b.appendChild(tx);
      b.addEventListener('click',function(){
        state.theme=k;
        syncThemeButtons();
        refresh();
      });
      box.appendChild(b);
    });
  }

  $('cardfmt').addEventListener('click',function(e){var b=e.target.closest?e.target.closest('[data-k]'):null;if(b)setCard(b.dataset.k);});
  function buildFormat(){
    var box=$('format');box.textContent='';
    Object.keys(FORMATS).forEach(function(k){
      var b=document.createElement('button');
      b.type='button';b.className='btn';b.textContent=FORMATS[k].label;
      b.setAttribute('aria-pressed',state.format===k?'true':'false');
      b.addEventListener('click',function(){
        state.format=k;
        box.querySelectorAll('.btn').forEach(function(x){x.setAttribute('aria-pressed','false');});
        b.setAttribute('aria-pressed','true');
        refresh();
      });
      box.appendChild(b);
    });
  }
  function buildBg(){
    var box=$('bg');box.textContent='';
    [['wind','Wind hanzi'],['winds','Four winds'],['lattice','Lattice'],['soft','Soft'],['plain','Plain']].forEach(function(o){
      var b=document.createElement('button');
      b.type='button';b.className='btn';b.textContent=o[1];
      b.setAttribute('aria-pressed',state.bg===o[0]?'true':'false');
      b.addEventListener('click',function(){
        state.bg=o[0];
        box.querySelectorAll('.btn').forEach(function(x){x.setAttribute('aria-pressed','false');});
        b.setAttribute('aria-pressed','true');
        refresh();
      });
      box.appendChild(b);
    });
  }
  function buildSeat(){
    var box=$('seat');box.textContent='';
    [['above','Above the name'],['left','Pinned at left']].forEach(function(o){
      var b=document.createElement('button');
      b.type='button';b.className='btn';b.textContent=o[1];
      b.setAttribute('aria-pressed',state.seat===o[0]?'true':'false');
      b.addEventListener('click',function(){
        state.seat=o[0];
        box.querySelectorAll('.btn').forEach(function(x){x.setAttribute('aria-pressed','false');});
        b.setAttribute('aria-pressed','true');
        refresh();
      });
      box.appendChild(b);
    });
  }

  function refresh(){
    var st=stats();
    var hs=$('hhead').children;
    for(var i=0;i<4;i++){
      hs[i+1].textContent='';
      var h=document.createElement('span');h.className='han';h.textContent=ROUNDS[i].h;
      hs[i+1].appendChild(h);
      hs[i+1].appendChild(document.createTextNode(st.names[i]));
    }
    var tv=$('totals').querySelectorAll('.tv');
    for(var j=0;j<4;j++){
      var win=st.winners.indexOf(j)>=0;
      tv[j].className='tv'+(win?' win':'');
      tv[j].innerHTML=(win?CROWN_SVG:'')+'<span></span>';
      tv[j].lastChild.textContent=fmtTotal(st.totals[j]);
    }
    $('hint').hidden=st.rows.length<=(state.format==='story'?12:8);
    var isOverall=state.round===4;
    $('handsEditor').hidden=isOverall;
    riiStoryUi(useResult());syncCardButtons();
    $('overallNote').hidden=!isOverall;
    labelInputs();
    markWinners();
    if(!isOverall&&!isRii()&&!isP8())markZeroSum();
    draw();
    persist();
  }

  function focusCell(r,c){
    var el=$('rows').querySelector('input[data-r="'+r+'"][data-c="'+c+'"]');
    if(el){el.focus();if(el.select)el.select();}
  }
  function addHand(){
    curHands().push(['','','','']);
    buildRows();refresh();
    focusCell(curHands().length-1,0);
  }

  $('rows').addEventListener('input',function(e){
    var t=e.target;
    if(t.dataset&&t.dataset.c!=null&&t.tagName==='INPUT'){
      curHands()[+t.dataset.r][+t.dataset.c]=t.value;
      refresh();
    }
  });
  $('rows').addEventListener('keydown',function(e){
    var t=e.target;
    if(e.key!=='Enter'||!t.dataset||t.dataset.c==null)return;
    e.preventDefault();
    var r=+t.dataset.r,c=+t.dataset.c;
    if(c<3)focusCell(r,c+1);
    else if(r<curHands().length-1)focusCell(r+1,0);
    else addHand();
  });
  $('rows').addEventListener('click',function(e){
    var b=e.target.closest?e.target.closest('.del'):null;
    if(!b)return;
    curHands().splice(+b.dataset.r,1);
    buildRows();refresh();
  });
  $('add').addEventListener('click',addHand);

  var resetTimer=null;
  $('reset').addEventListener('click',function(){
    var b=$('reset');
    if(!resetTimer){
      b.textContent='Tap again to clear';
      resetTimer=setTimeout(function(){b.textContent='Clear scores';resetTimer=null;},3000);
      return;
    }
    clearTimeout(resetTimer);resetTimer=null;b.textContent='Clear scores';
    state.roundHands[state.round]=[['','','','']];
    buildRows();refresh();
    focusCell(0,0);
  });

  function syncOverall(){
    $('showOv').checked=state.showOverall;
    $('showOv').disabled=!(state.round>=1&&state.round<=3);
  }
  $('showOv').addEventListener('change',function(){state.showOverall=this.checked;refresh();});
  function syncStart(){
    $('useStart').checked=state.useStart;
    var eq=state.starts.every(function(v){return v===state.starts[0];});
    $('startScore').value=eq?state.starts[0]:'';
    $('startScore').placeholder=eq?'':'Carried over';
    $('startScore').disabled=!state.useStart;
    $('startHint').hidden=!state.useStart;
  }
  $('useStart').addEventListener('change',function(){state.useStart=this.checked;syncStart();refresh();});
  $('startScore').addEventListener('input',function(){var v=this.value;state.starts=[v,v,v,v];refresh();});
  syncStart();
  syncOverall();
  $('title').value=state.title;
  $('sub').value=state.sub;
  $('footer').value=state.footer;
  $('tagline').value=state.tagline;
  $('title').addEventListener('input',function(){state.title=this.value;refresh();});
  $('sub').addEventListener('input',function(){state.sub=this.value;refresh();});
  $('footer').addEventListener('input',function(){state.footer=this.value;refresh();});
  $('tagline').addEventListener('input',function(){state.tagline=this.value;refresh();});

  /* ---------- save / share ----------
     Save goes straight to the phone, in one tap:
     - Android and desktop: a normal download. On Android it lands in the Download album of the gallery.
     - iPhone and iPad: a download goes to the Files app, not Photos, so Save opens the share sheet, where
       "Save Image" puts the picture straight into Photos.
     - A new tab (press and hold) is only the last resort when the browser blocks the download.
     Share opens the phone's own share sheet (Instagram, WhatsApp and so on). A web page cannot post to an
     Instagram story by itself; the share sheet is the only route. Neither uses the window.claude artifact
     API: it does not exist on the deployed site. Used by this page and by the share-hand card. */
  function isIOS(){return /iP(hone|ad|od)/.test(navigator.userAgent||'')||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);}
  window.saveImageToPhone=async function(blob,filename,say){
    var file=null;
    try{file=new File([blob],filename,{type:'image/png'});}catch(e){file=null;}
    if(isIOS()&&file&&navigator.canShare&&navigator.canShare({files:[file]})){
      try{await navigator.share({files:[file]});say('');return;}
      catch(err){if(err&&err.name==='AbortError'){say('');return;}}   // closed the sheet: nothing to report
    }
    var url=URL.createObjectURL(blob);
    try{
      var a=document.createElement('a');
      a.href=url;a.download=filename;
      document.body.appendChild(a);a.click();document.body.removeChild(a);
      setTimeout(function(){URL.revokeObjectURL(url);},4000);
      say('Saved. Check your gallery or Downloads.');
    }catch(err){
      var opened=null;
      try{opened=window.open(url,'_blank');}catch(e){opened=null;}
      if(opened){
        say('Opened the image in a new tab. Press and hold it, then choose Save or Download image.');
        setTimeout(function(){URL.revokeObjectURL(url);},60000);
      }else{
        say('Could not save the image here. Try the Share button instead.');
        URL.revokeObjectURL(url);
      }
    }
  };
  function say(msg){$('status').textContent=msg||'';}
  function toBlob(){
    return new Promise(function(res){canvas.toBlob(function(b){res(b);},'image/png');});
  }

  $('save').addEventListener('click',async function(){
    say('');
    var blob=await toBlob();
    if(!blob){say('Could not create the image. Try again.');return;}
    window.saveImageToPhone(blob,'tbt-scoreboard.png',say);
  });

  try{
    var probe=new File([new Blob(['x'],{type:'image/png'})],'p.png',{type:'image/png'});
    if(navigator.canShare&&navigator.canShare({files:[probe]}))$('share').hidden=false;
  }catch(e){}
  $('share').addEventListener('click',async function(){
    say('');
    try{
      var blob=await toBlob();
      var file=new File([blob],'tbt-scoreboard.png',{type:'image/png'});
      await navigator.share({files:[file]});
    }catch(err){
      if(!err||err.name!=='AbortError')say('Sharing is not available here. Use Save image instead.');
    }
  });

  /* ---------- Casual mode: scoring ---------- */
  var GKEY='mj-casual-v1'+SUFFIX;
  var KINDS=[['hu','Hu'],['zimo','Zi Mo'],['double','Double Hu'],['triple','Triple Hu'],['invalid','Invalid win'],['false','False win'],['draw','Draw'],['chombo','Chombo']];
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
  function defaultGame(){return {names:['','','',''],title:'Mahjong night',date:today(),useStart:false,start:'200',mode:'casual',seatRotation:true,bankrupt:false,custom:{minPoint:2,maxStreak:4,deadwall:false},mcrBase:3,riichi:{start:30000,len:'south',aka:false},riichiNow:[],events:[]};}
  function loadGame(){
    try{
      var s=JSON.parse(localStorage.getItem(GKEY));
      if(s&&Array.isArray(s.events)){
        var g=Object.assign(defaultGame(),s);
        g.names=[0,1,2,3].map(function(i){return String(g.names[i]||'');});
        g.useStart=!!g.useStart;g.start=String(g.start==null?'200':g.start);
        if(!TBTRules.exists(g.mode))g.mode='casual';
        g.seatRotation=g.seatRotation!==false;
        g.bankrupt=!!g.bankrupt&&g.useStart;
        var ro=(g.riichi&&typeof g.riichi==='object')?g.riichi:{};g.riichi={start:+ro.start===25000?25000:30000,len:ro.len==='east'?'east':'south',aka:!!ro.aka};
        g.riichiNow=(Array.isArray(g.riichiNow)?g.riichiNow:[]).map(Number).filter(function(x,k,a){return x>=0&&x<4&&a.indexOf(x)===k;});
        var mb=parseFloat(g.mcrBase);g.mcrBase=isNaN(mb)?3:Math.min(99,Math.max(0,Math.round(mb)));
        var gc=(g.custom&&typeof g.custom==='object')?g.custom:{};
        g.custom={
          minPoint:Math.min(13,Math.max(1,Math.round(num(gc.minPoint))||2)),
          maxStreak:Math.max(1,Math.round(num(gc.maxStreak))||4),
          deadwall:!!gc.deadwall
        };
        return g;
      }
    }catch(e){}
    return defaultGame();
  }
  function saveGame(){if(VIEW_ONLY||(game&&game.lockedAt))return;if(game){if(game.events&&game.events.length){if(!game.rv)game.rv=TBTRules.pinVersion(game);}else delete game.rv;}try{localStorage.setItem(GKEY,JSON.stringify(game));}catch(e){}if(TABLE_CODE)scheduleServerSave();}
  var game=loadGame();
  Object.defineProperty(window,'game',{get:function(){return game;},configurable:true});

  /* ---------- multi-table sync ---------- */
  var syncTimer=null,retryTimer=null,pollTimer=null,syncStatus='',serverReady=false,tableLabel='';
  var baseVersion='';           // the server version (updatedAt) this phone's copy is based on
  var inFlight=false,again=false,rejectedAlerted=false;
  function tableName(){return VIEW_ONLY?(tableLabel||'Table'):(tableLabel?tableLabel+' ('+TABLE_CODE+')':'Table '+TABLE_CODE);}
  function setBase(v){baseVersion=v||'';if(!VIEW_ONLY){try{localStorage.setItem(GKEY+'-base',baseVersion);}catch(e){}}}
  function clearDirty(){try{localStorage.removeItem(GKEY+'-dirty');}catch(e){}}
  function updateSyncBadge(){
    var el=$('syncBadge');if(!el)return;
    if(!CONNECTED){el.style.display='none';return;}
    el.style.display='inline-block';
    var map=VIEW_ONLY
      ?{loading:'Connecting\u2026',saved:tableName()+' \u00b7 View only',error:tableName()+' \u00b7 Offline, retrying',notfound:'Link not found'}
      :{loading:'Connecting\u2026',saving:'Saving\u2026',saved:tableName()+' \u00b7 Saved \u2713',error:tableName()+' \u00b7 Save failed, retrying',rejected:tableName()+' \u00b7 NOT saved, last change refused',notfound:'Table code not found'};
    var text=map[syncStatus]||tableName();
    if(game&&game.lockedAt&&(syncStatus==='saved'||syncStatus==='saving'))text=tableName()+' \u00b7 Final \u2713';
    el.textContent=text;
  }
  function showGate(msg,retry){
    var g=$('syncGate');if(!g)return;
    g.style.display='flex';
    $('syncGateMsg').textContent=msg;
    $('syncGateBtn').style.display=retry?'inline-block':'none';
  }
  function hideGate(){var g=$('syncGate');if(g)g.style.display='none';}
  function scheduleServerSave(){
    if(!TABLE_CODE||!serverReady||game.lockedAt)return;
    clearTimeout(syncTimer);clearTimeout(retryTimer);
    try{localStorage.setItem(GKEY+'-dirty','1');}catch(e){}
    syncStatus='saving';updateSyncBadge();
    syncTimer=setTimeout(function(){pushToServer();},700);
  }
  // One save at a time, each one built on the version the previous one returned.
  function pushToServer(){
    if(inFlight){again=true;return Promise.resolve(false);}
    inFlight=true;again=false;
    var headers={'Content-Type':'application/json'};
    if(baseVersion)headers['X-Base-Version']=baseVersion;
    return fetch('/api/tables/'+encodeURIComponent(TABLE_CODE),{method:'PATCH',headers:headers,body:JSON.stringify(game)})
      .then(function(r){
        return r.json().catch(function(){return {};}).then(function(data){
          inFlight=false;
          if(r.ok){
            setBase(data.updatedAt||baseVersion);
          if(data.display!==undefined&&setDisplay(data.display))renderGame();
            if(again){again=false;return pushToServer();}
            clearDirty();rejectedAlerted=false;syncStatus='saved';updateSyncBadge();return true;
          }
          again=false;
          if(r.status===423){onLockedByServer(data);return false;}
          if(r.status===409){onConflict(data,pushToServer);return false;}
          if(r.status===400){onRejected();return false;}
          if(r.status===422){onSetupRefused(data);return false;}
          throw new Error('save failed');
        });
      })
      .catch(function(){
        inFlight=false;syncStatus='error';updateSyncBadge();
        clearTimeout(retryTimer);retryTimer=setTimeout(pushToServer,5000);return false;
      });
  }
  function onConflict(data,retry){
    var load=confirm('This table was changed from another device.\n\nOK = load the latest version (your last change on this phone is dropped).\nCancel = keep this phone\u2019s version and overwrite the other one.');
    if(load){
      applyServerGame(data);clearDirty();
      syncStatus='saved';updateSyncBadge();afterLoad();
    }else{
      setBase(data.updatedAt);
      if(retry)retry();
    }
  }
  // The server understood the request but refused the data. Retrying the same data would loop forever,
  // so say so clearly; the next edit tries again.
  function onRejected(){
    syncStatus='rejected';updateSyncBadge();
    if(!rejectedAlerted){
      rejectedAlerted=true;
      alert('The server could not accept the last change, so it was NOT saved. Your hands are still on this phone. Undo the last change, or tell the admin.');
    }
  }
  function onLockedByServer(data){
    clearDirty();
    if(data&&data.game)applyServerGame(data);
    syncStatus='saved';updateSyncBadge();afterLoad();
    alert('This game was already saved as final, so your last change was not applied.');
  }
  function fetchTable(){
    var url=VIEW_ONLY?('/api/view/'+encodeURIComponent(VIEW_CODE)):('/api/tables/'+encodeURIComponent(TABLE_CODE));
    return fetch(url).then(function(r){
      if(r.status===404){var e=new Error('notfound');e.notfound=true;throw e;}
      if(!r.ok)throw new Error('server');
      return r.json();
    });
  }
  // Names as the leaderboard knows them (registered nicknames), sent by the server. They are only for SHOWING:
    // the game keeps the names typed at the table, and that is what gets saved. A seat whose typed name was
    // changed since the server worked this out shows what is typed.
    var DISPLAY=null;
    function setDisplay(list){
      var next=(Array.isArray(list)&&list.some(function(x){return x;}))?{typed:game.names.slice(),shown:list.map(String)}:null;
      var was=JSON.stringify(DISPLAY?DISPLAY.shown:null),now=JSON.stringify(next?next.shown:null);
      DISPLAY=next;return was!==now;
    }
    function applyServerGame(data){
    game=Object.assign(defaultGame(),data.game);
    game.names=[0,1,2,3].map(function(i){return String(game.names[i]||'');});
    if(!Array.isArray(game.events))game.events=[];
    if(data.display!==undefined)setDisplay(data.display);
    else if(DISPLAY&&DISPLAY.typed.join('\u0001')!==game.names.join('\u0001'))DISPLAY=null;
    if(data.label)tableLabel=data.label;
    setBase(data.updatedAt);
    try{if(!VIEW_ONLY)localStorage.setItem(GKEY,JSON.stringify(game));}catch(e){}
  }
  function afterLoad(){
    buildRounds();buildNames();buildHead();buildRows();buildThemes();buildFormat();buildBg();buildSeat();buildGameSetup();buildGameMode();renderGame();
  }
  function loadFromServer(){
    if(!CONNECTED)return;
    syncStatus='loading';updateSyncBadge();
    showGate(VIEW_ONLY?'Connecting\u2026':'Connecting to table '+TABLE_CODE+'\u2026',false);
    fetchTable().then(function(data){
      var keepLocal=false;
      if(!VIEW_ONLY&&!serverReady){
        try{
          var raw=localStorage.getItem(GKEY);
          var dirty=!!localStorage.getItem(GKEY+'-dirty')&&!!raw&&Array.isArray(JSON.parse(raw).events);
          if(dirty){
            var lockedNow=!!(data.game&&data.game.lockedAt);
            var savedBase=localStorage.getItem(GKEY+'-base')||'';
            var changedElsewhere=!!savedBase&&savedBase!==data.updatedAt;
            if(lockedNow)keepLocal=false;
            else if(changedElsewhere)keepLocal=!confirm('This phone has changes that were never sent, but the table was changed from another device since.\n\nOK = load the latest version (the unsent changes here are dropped).\nCancel = keep this phone\u2019s version and overwrite.');
            else keepLocal=true;
          }
        }catch(e){}
      }
      if(keepLocal){if(data.label)tableLabel=data.label;setBase(data.updatedAt);}
      else{applyServerGame(data);clearDirty();}
      serverReady=true;syncStatus=keepLocal?'saving':'saved';updateSyncBadge();hideGate();
      afterLoad();
      if(keepLocal)pushToServer();
      if(VIEW_ONLY)startPolling();
    }).catch(function(e){
      if(e&&e.notfound){syncStatus='notfound';updateSyncBadge();showGate(VIEW_ONLY?'This link is not valid. Ask the host for the table link.':'Table code not found. Check the code with the admin.',false);return;}
      syncStatus='error';updateSyncBadge();
      showGate('Can\u2019t connect yet. Retrying automatically\u2026',true);
      clearTimeout(retryTimer);retryTimer=setTimeout(loadFromServer,4000);
    });
  }
  function startPolling(){
    clearInterval(pollTimer);
    pollTimer=setInterval(function(){
      fetchTable().then(function(data){
        var same=JSON.stringify(data.game)===JSON.stringify(game);
        if(same){var moved=setDisplay(data.display);if(moved)afterLoad();if(syncStatus!=='saved'){syncStatus='saved';updateSyncBadge();}return;}
        applyServerGame(data);syncStatus='saved';updateSyncBadge();afterLoad();
      }).catch(function(){syncStatus='error';updateSyncBadge();});
    },window.TBT_POLL_MS||12000);
  }

  /* ---------- rules of this game, always readable (host, player, saved or not) ---------- */
  function unitWord(cfg,n){return cfg.unit==='fan'?n+' fan':n+(n===1?' point':' points');}
  function penWord(cfg,k){var p=cfg.rs.pen[k],each=p.kind==='limit'?cfg.value(cfg.limit):p.kind==='each'?p.amount:p.amount/3;
    return p.kind==='split'?'−'+p.amount+', others +'+(Math.round(each*100)/100)+' each':'pays '+each+' to each player';}
  function streakWord(cfg){var r=cfg.rs;return cfg.maxStreak===Infinity?'stays on'+(r.stayDraw||r.stayPen?' after a dealer win'+(r.stayDraw?', a draw':'')+(r.stayPen?' or a penalty':''):'')+', no limit':cfg.maxStreak===1?'never repeats':'up to '+cfg.maxStreak;}
  function renderRules(){
    var cfg=modeConfig(),rs=cfg.rs;
    var label=rs.short||rs.name;
    var onoff=function(b){return b?'On':'Off';};
    var rows=[rs.picker==='none'?['To win','Any complete hand']:['Minimum to win',unitWord(cfg,cfg.minPoint)]];
    if(rs.pay==='riichi'){var RO=cfg.riichi;rows=[['Rules','WRC 2025'],['Starting score',RO.start===25000?'25.000 (return 30.000, oka +20)':'30.000 (no oka)'],['Length',RO.len==='east'?'East only':'East-South'],['Red fives',RO.aka?'On':'Off'],
      ['Uma','+15 / +5 / \u22125 / \u221215'],['Honba','300 (100 each on tsumo)'],['Draw','3.000 noten payment'],['Chombo','Hand re-dealt, \u221230']];}
    if(rs.pay==='p108')rows=[['Rules','PB ORAMA, Poin 108'],['Minimum to win',cfg.minPoint?cfg.minPoint+' points':'None'],['Length','8 games, East then South'],['Dealer','Moves on every game'],
      ['Zi Mo','points \u00d7 8 for the winner'],['Hu','points \u00d7 6 for the winner, \u00d7 1 each for the two who did not discard'],['Kongs','+6 concealed, +3 open, won or not'],['Penalty','+5 to each other player'],['Level score','most games won, then the fewest winning tiles given']];
    if(rs.pay==='flat')rows.push(['Every win','pays '+cfg.value(0)]);
    if(cfg.basePoint)rows.push(['Base point',String(cfg.basePoint)]);
    if(cfg.limit&&rs.pay!=='same'&&rs.pay!=='flat')rows.push(['Limit',unitWord(cfg,cfg.limit)+', pays '+cfg.value(cfg.limit)]);
    if(rs.pay==='double')rows.push(['Payout','doubles every '+(cfg.unit==='fan'?'fan':'point')]);
    if(rs.pay!=='riichi'&&rs.pay!=='p108'){rows.push(['Dealer',streakWord(cfg)]);}
    if(rs.seat==='host')rows.push(['Seat rotation',onoff(cfg.seatRotation)]);
    if(rs.hostSets||rs.deadwall)rows.push(['Non-replenishing deadwall',onoff(cfg.deadwall)]);
    if(rs.start){rows.push(['Starting score',game.useStart?String(game.start):'Not used']);rows.push(['Bankrupt',onoff(cfg.bankrupt)]);}
    if(rs.pay!=='riichi'&&rs.pay!=='p108'){rows.push(['Invalid win',penWord(cfg,'invalid')]);rows.push(['False win',penWord(cfg,'false')]);}
    var h='<div class="rhead"><b>Game rules</b><span class="pill">'+esc(label)+'</span></div><div class="rules">';
    rows.forEach(function(x){h+='<div><div class="k">'+x[0]+'</div><div class="v">'+esc(x[1])+'</div></div>';});
    h+='</div>';
    ['rulesCard','rankRules'].forEach(function(id){var el=$(id);if(el)el.innerHTML=h;});
    var fam=modeFamily(game.mode||'casual');document.querySelectorAll('.rhead .pill').forEach(function(p){p.dataset.fam=fam;});var gst=$('gstatus');if(gst)gst.dataset.fam=fam;
    var gsTag=$('gsTag'),gsSub=$('gsSub');
    if(gsTag&&gsSub){
      var SGW=['East','South','West','North'],segF=cfg.seg?[SGW.slice(cfg.seg.from,cfg.seg.from+cfg.seg.n).join(' + ')+' only']:[];var facts=segF.concat(rs.pay==='p108'?[cfg.seg?'':'8 games',cfg.minPoint?'Min '+cfg.minPoint:'No minimum']:rs.pay==='riichi'?[(cfg.riichi.len==='east'?'East only':'East-South'),'Start '+(cfg.riichi.start===25000?'25.000':'30.000')]:rs.pay==='flat'?['Win '+cfg.value(0),'Streak '+(cfg.maxStreak===Infinity?'no limit':cfg.maxStreak)]:cfg.basePoint?['Base '+cfg.basePoint,'Min '+cfg.minPoint]:(cfg.limit&&cfg.unit==='fan')?['Min '+cfg.minPoint+' fan','Limit '+cfg.value(cfg.limit)]:['Min '+cfg.minPoint,'Streak '+(cfg.maxStreak===Infinity?'no limit':cfg.maxStreak)]).filter(Boolean),flags=[];
      if(cfg.seatRotation)flags.push('Rotation');
      if(cfg.deadwall)flags.push('Deadwall');
      if(rs.start&&game.useStart)flags.push('Start '+game.start);
      if(cfg.bankrupt)flags.push('Bankrupt');
      gsTag.textContent=label;gsTag.dataset.fam=fam;
      gsSub.innerHTML='<span>'+esc(facts.join(' · '))+'</span>'+flags.map(function(x){return '<span class="gf">'+esc(x)+'</span>';}).join('');
    }
  }

  /* ---------- players and rules are fixed once the first hand is recorded ---------- */
  // (deleting every hand reopens them, because the game is then back to nothing recorded)
  var setupWasFrozen=null;
  function setupFrozen(){return (game.events||[]).length>0;}
  function applySetupLock(){
    var frozen=setupFrozen();
    ['gseat','gcMin','gcStreak','gcWall','guse','gbk','gmcrBase'].forEach(function(id){var el=$(id);if(el)el.disabled=frozen;});
    var gs=$('gstart');if(gs)gs.disabled=frozen||!game.useStart;
    document.querySelectorAll('#gnames input').forEach(function(el){el.disabled=frozen;});
    document.querySelectorAll('#gmode .btn:not(.soon)').forEach(function(el){el.disabled=frozen;});
    document.querySelectorAll('#griichi .chip').forEach(function(el){el.disabled=frozen;});
    var note=$('setupNote');
    if(note)note.textContent=frozen
      ?'Players and rules are fixed because the first hand has been recorded. Title and date can still be edited.'
      :'Set the players and rules before recording the first hand. They can\u2019t be changed afterwards.';
    var box=$('gsetup');
    if(box&&setupWasFrozen!==frozen){box.open=!frozen;setupWasFrozen=frozen;}
  }
  function onSetupRefused(data){
    clearDirty();
    if(data&&data.game)applyServerGame(data);
    syncStatus='saved';updateSyncBadge();afterLoad();
    alert('Players and rules can\u2019t be changed after the first hand is recorded, so that change was not applied.');
  }

  /* ---------- Save game: final, locked ---------- */
  function applyLockState(){
    var locked=!!game.lockedAt;
    document.body.classList.toggle('locked',locked);
    var bn=$('lockBanner');if(bn)bn.hidden=!locked;
    var bar=$('lockBar');if(bar)bar.hidden=!(TABLE_CODE&&serverReady&&!locked&&(game.events||[]).length>0);
    updateSyncBadge();
  }
  function lockNow(){
    var btn=$('lockBtn'),note=$('lockMsg');
    btn.disabled=true;note.textContent='Saving\u2026';
    clearTimeout(syncTimer);clearTimeout(retryTimer);
    (function go(tries){
      if(inFlight&&tries<40){setTimeout(function(){go(tries+1);},150);return;}
      var headers={'Content-Type':'application/json'};
      if(baseVersion)headers['X-Base-Version']=baseVersion;
      fetch('/api/lock/'+encodeURIComponent(TABLE_CODE),{method:'POST',headers:headers,body:JSON.stringify(game)})
        .then(function(r){return r.json().catch(function(){return {};}).then(function(data){
          btn.disabled=false;note.textContent='';
          if(r.ok){
            game.lockedAt=data.lockedAt;setBase(data.updatedAt);clearDirty();
            try{localStorage.setItem(GKEY,JSON.stringify(game));}catch(e){}
            syncStatus='saved';afterLoad();return;
          }
          if(r.status===409){onConflict(data,lockNow);return;}
          if(r.status===423){onLockedByServer(data);return;}
          if(r.status===422){onSetupRefused(data);return;}
          alert((data&&data.error)||'Could not save. Try again.');
        });})
        .catch(function(){
          btn.disabled=false;note.textContent='';
          alert('No connection right now. Your hands are kept on this phone. Try Save game again when you are back online.');
        });
    })(0);
  }
  $('lockBtn').addEventListener('click',function(){
    if(!TABLE_CODE||game.lockedAt||!serverReady)return;
    var rp=replay(game.events||[],modeConfig());
    var msg='Save this game as final?\n\nOnce it is saved it can\u2019t be edited anymore.';
    if(!rp.done)msg='This game isn\u2019t finished yet (it is still in the '+ROUNDS[rp.wind].en+' wind round).\n\n'+msg;
    if(!confirm(msg))return;
    lockNow();
  });

  /* ---------- name suggestions for the host ----------
     The browser's own suggestion list (datalist) does not show on every phone (some iPhones, Samsung Internet, the browsers inside
     WhatsApp and Instagram), so a mistyped name was saved and the games did not reach the player's page. The suggestions are drawn here instead.
     With the table's edit code the page gets every registered player (/api/names/<code>): the nickname, the real name when it differs, and the
     other names that already lead to them, so typing "Yuli" offers "Mymories". A seat whose name leads to a player shows a small tick;
     a name close to a player's (or a player's real name) gets one small suggestion under the seat. */
  var NAMES=[],NAMEKEYS={};
  function nkey(n){return String(n||'').trim().toLowerCase().replace(/\s+/g,' ');}
  function loadNameSuggestions(){
    if(!TABLE_CODE)return;
    Promise.all([
      fetch('/api/names/'+encodeURIComponent(TABLE_CODE)).then(function(r){return r.ok?r.json():null;}).catch(function(){return null;}),
      fetch('/api/overview').then(function(r){return r.ok?r.json():null;}).catch(function(){return null;})
    ]).then(function(x){
      var reg=x[0],ov=x[1],games={};
      if(ov&&ov.tables)ov.tables.forEach(function(t){t.players.forEach(function(p){if(!p.placeholder&&!p.guest){var k=nkey(p.name);games[k]=(games[k]||0)+1;}});});
      NAMES=[];NAMEKEYS={};
      if(reg&&reg.players)reg.players.forEach(function(p){
        var keys=[nkey(p.n)].concat(p.a||[]),w=0;keys.forEach(function(k){w+=games[k]||0;NAMEKEYS[k]=p.n;});
        NAMES.push({name:p.n,real:p.f||'',keys:keys,n:w});
      });
      NAMES.sort(function(a,b){return b.n-a.n||a.name.localeCompare(b.name);});
      for(var i=0;i<4;i++)nameStatus(i);
    });
  }
  // the players whose nickname, real name or other name starts with (or contains) what was typed
  function nameMatches(v){
    var k=nkey(v);if(!k)return [];
    var pre=[],mid=[];
    NAMES.forEach(function(m){
      if(nkey(m.name)===k)return;
      var cand=[[nkey(m.name),''],[nkey(m.real),m.real]].concat(m.keys.slice(1).map(function(a){return [a,a];})),hit=null,at=99;
      cand.forEach(function(c){if(!c[0])return;var i=c[0].indexOf(k);if(i>=0&&(i===0?0:1)<at){at=i===0?0:1;hit=c[1];}});
      if(at===0)pre.push({m:m,via:hit});else if(at===1)mid.push({m:m,via:hit});
    });
    return pre.concat(mid).slice(0,6);
  }
  function editDist(a,b){if(Math.abs(a.length-b.length)>2)return 9;var d=[],i,j;for(i=0;i<=a.length;i++){d[i]=[i];}for(j=1;j<=b.length;j++)d[0][j]=j;
    for(i=1;i<=a.length;i++)for(j=1;j<=b.length;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));return d[a.length][b.length];}
  // a player for a name that does not lead to anyone: their real name typed in full, or a name one or two letters off
  function closeName(v){
    var k=nkey(v),kk=k.replace(/[^a-z0-9]/g,''),best=null,bd=9;if(kk.length<2)return null;
    NAMES.forEach(function(m){if(nkey(m.real)===k&&bd>0){best=m;bd=0;}});
    if(best)return best;
    NAMES.forEach(function(m){[m.name,m.real].forEach(function(nm){var mk=nkey(nm).replace(/[^a-z0-9]/g,'');if(!mk)return;var d=editDist(kk,mk),lim=kk.length<=4?1:2;if(d<=lim&&d<bd){bd=d;best=m;}});});
    return best;
  }
  // the seat: a small tick when the name leads to a player; otherwise, at most one small suggestion
  function nameStatus(i){
    var box=$('gnst'+i),inp=$('gname'+i);if(!box||!inp)return;
    var v=inp.value.trim(),wrap=inp.parentNode,linked=!!(v&&NAMES.length&&NAMEKEYS[nkey(v)]);
    if(wrap&&wrap.classList)wrap.classList.toggle('lk',linked);
    var c=(!v||linked||!NAMES.length||inp.disabled)?null:closeName(v);
    box.innerHTML=c?'<button type="button" class="ns-fix" data-i="'+i+'" data-v="'+esc(c.name)+'">→ '+esc(c.name)+'?</button>':'';
  }
  function nameDrop(i){
    var dd=$('gndd'+i),inp=$('gname'+i);if(!dd||!inp)return;
    var list=document.activeElement===inp?nameMatches(inp.value):[];
    if(!list.length){dd.hidden=true;dd.innerHTML='';return;}
    dd.innerHTML=list.map(function(x){return '<button type="button" class="nd-o" data-i="'+i+'" data-v="'+esc(x.m.name)+'">'+esc(x.m.name)+(x.via?'<span class="nd-r">'+esc(x.via)+'</span>':'')+'</button>';}).join('');
    dd.hidden=false;
  }
  function pickName(i,v){var inp=$('gname'+i);if(!inp)return;inp.value=v;game.names[i]=v;saveGame();renderGame();var dd=$('gndd'+i);if(dd){dd.hidden=true;dd.innerHTML='';}nameStatus(i);}
  // pointerdown (not click): picking happens before the field loses focus and the list closes
  document.addEventListener('pointerdown',function(e){var b=e.target.closest&&e.target.closest('.nd-o');if(!b)return;e.preventDefault();pickName(+b.dataset.i,b.dataset.v);});
  document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('.ns-fix');if(!b)return;pickName(+b.dataset.i,b.dataset.v);});

  /* ---------- Standings tab: this table, per wind round and overall ---------- */
  var rkView=4,rkOpen=-1;   // rkOpen: the seat whose statistics are open (-1 none), kept while the list is redrawn
  function renderRank(){
    var chips=$('rkChips'),box=$('rkBody');
    if(!chips||!box)return;
    var rp=replay(game.events||[],modeConfig());
    var ns=[0,1,2,3].map(gname);
    var w,ch='';
    ch+='<button type="button" class="chip" data-rk="4" aria-pressed="'+(rkView===4)+'"><span class="han">\u724C</span> Overall</button>';
    var p8=isP8();if(p8&&rkView>1&&rkView<4)rkView=4;
    for(w=0;w<(p8?2:4);w++)ch+='<button type="button" class="chip" data-rk="'+w+'" aria-pressed="'+(rkView===w)+'"><span class="han">'+ROUNDS[w].h+'</span> '+ROUNDS[w].en+'</button>';
    chips.innerHTML=ch;
    // Only a hu, a zimo or a double/triple hu is a win. Draws, invalid and false wins are not.
    function winnersOf(h){
      var ev=(game.events||[])[h.i];if(!ev)return [];
      if(ev.kind==='hu'||ev.kind==='zimo')return [ev.winner];
      if(ev.kind==='double'||ev.kind==='triple')return (ev.winners||[]).slice();
      return [];
    }
    var views=rkView===4?[0,1,2,3]:[rkView];
    var hs=[];
    views.forEach(function(wd){rp.hands.filter(function(h){return h.wind===wd&&!h.late;}).forEach(function(h){hs.push(h);});});
    // A hand is any recorded hand (hu, zimo, double/triple hu, draw, invalid or false win). Statistics follow the tab:
    // the whole game on Overall, only that wind round's hands on East, South, West and North.
    if(p8)hs=hs.filter(function(h){return h.kind!=='false'&&h.kind!=='invalid';}).concat(p8?rp.hands.filter(function(h){return (h.kind==='false'||h.kind==='invalid')&&!h.late&&views.indexOf(h.wind)>=0;}):[]);
    var played=p8?hs.filter(function(h){return h.kind!=='false'&&h.kind!=='invalid';}).length:hs.length,net=[0,0,0,0],won=[0,0,0,0],ptsSum=[0,0,0,0],best=[null,null,null,null],zimo=[0,0,0,0],deal=[0,0,0,0];
    hs.forEach(function(h){
      var ev=(game.events||[])[h.i]||{};
      h.deltas.forEach(function(v,i){net[i]+=v;});
      winnersOf(h).forEach(function(i){
        won[i]++;
        var p=ev.pts?Number(ev.pts[i]):0;if(isFinite(p))ptsSum[i]+=p;   // the points of the hand, not the score it became
        var d=h.deltas[i];if(best[i]===null||d>best[i])best[i]=d;       // the biggest score gained from one hand
        if(ev.kind==='zimo')zimo[i]++;
      });
      if((ev.kind==='hu'||ev.kind==='double'||ev.kind==='triple')&&typeof ev.disc==='number')deal[ev.disc]++;   // discarded into a hu
    });
    function stat(k,v){return '<div><div class="k">'+k+'</div><div class="v">'+v+'</div></div>';}
    var rows=ns.map(function(name,i){return {i:i,n:name,val:Math.round(net[i]*100)/100,won:won[i],rate:played?Math.round(won[i]/played*100):0,avg:won[i]?Math.round(ptsSum[i]/won[i]*10)/10:null,best:best[i],zimo:zimo[i],deal:deal[i]};});
    rows.sort(function(a,b){return b.val-a.val||(p8?b.won-a.won||a.deal-b.deal:0);});   // Poin 108: a level score goes to the most games won, then the fewest winning tiles given
    var html='';
    rows.forEach(function(x,k){
      var pr=rows[k-1];x.rank=(k>0&&pr.val===x.val&&(!p8||(pr.won===x.won&&pr.deal===x.deal)))?pr.rank:k+1;
      var open=rkOpen===x.i;
      html+='<div class="rk'+(x.rank===1?' first':'')+(open?' open':'')+'" data-seat="'+x.i+'" role="button" tabindex="0" aria-expanded="'+open+'"><div class="rn">'+x.rank+'</div><div class="rm"><div class="rname">'+esc(x.n)+'</div><div class="rsub">'+x.won+' of '+played+(p8?(played===1?' game':' games'):(played===1?' hand':' hands'))+' won<span class="cv" aria-hidden="true">'+(open?'\u25B4':'\u25BE')+'</span></div></div><div class="rv'+(x.val<0?' neg':'')+'">'+sgn(x.val)+'</div>'
        +(open?'<div class="rkmore"><div class="rkgrid">'+stat('Win rate',x.rate+'%')+stat('Avg points / win',x.avg===null?'-':x.avg+'<span class="u"> pts</span>')+stat(p8?'Best game':'Best hand',x.best===null?'-':sgn(x.best))+stat('Self-draws',x.zimo)+stat('Deal-ins',x.deal)+'</div></div>':'')
        +'</div>';
    });
    box.innerHTML=played?html:'<p class="hint">'+(rkView===4?'No hands recorded yet.':'No hands in this wind round yet.')+'</p>';
    var st=$('rkStory');if(st)st.disabled=!played;
  }
  $('rkChips').addEventListener('click',function(e){var b=e.target.closest?e.target.closest('[data-rk]'):null;if(!b)return;rkView=+b.dataset.rk;renderRank();});
  function rkToggle(seat){rkOpen=(rkOpen===seat)?-1:seat;renderRank();}
  $('rkBody').addEventListener('click',function(e){
    if(e.target.closest&&e.target.closest('.rkmore'))return;
    var r=e.target.closest?e.target.closest('.rk'):null;if(r)rkToggle(+r.dataset.seat);
  });
  $('rkBody').addEventListener('keydown',function(e){
    if(e.key!=='Enter'&&e.key!==' ')return;
    var r=e.target.closest?e.target.closest('.rk'):null;if(!r||e.target!==r)return;
    e.preventDefault();var seat=+r.dataset.seat;rkToggle(seat);
    var again=$('rkBody').querySelector('.rk[data-seat="'+seat+'"]');if(again)again.focus();
  });
  $('rkStory').addEventListener('click',function(){
    showTab('story');
    if(useResult())return;
    var rp=replay(game.events,modeConfig());
    if(rp.hands.length){loadRound(rkView<4&&rp.hands.some(function(h){return h.wind===rkView;})?rkView:rp.hands[rp.hands.length-1].wind);}
  });

  function displayFor(i){return DISPLAY&&DISPLAY.typed[i]===game.names[i]&&DISPLAY.shown[i]?DISPLAY.shown[i]:'';}
  function gname(i){return displayFor(i)||clean(game.names[i])||('Player '+(i+1));}
  function viewNames(){return [0,1,2,3].map(function(i){return displayFor(i)||game.names[i];});}
  window.gname=gname;
  function sgn(n){return n>0?'+'+n:n<0?'\u2212'+Math.abs(n):'0';}
  function ptsWord(p){return p+' pt'+(p===1?'':'s');}

  // The rules of the game come from its ruleset (assets/js/rules.js, plus what the admin saved on the Ruleset page): one engine
  // for this page and the server, so a table means the same everywhere.
  function rsOf(m){return TBTRules.current(m)||TBTRules.current('casual');}
  function isMcr(m){return TBTRules.exists(m)&&rsOf(m).picker==='mcr';}
  function isHkMode(m){return TBTRules.exists(m)&&rsOf(m).picker==='hk';}
  function modeConfig(){return TBTRules.config(game);}
  // the pattern settings of this game's ruleset go into the pickers (built-in lists for the other families)
  var patKey='';
  function syncPatterns(force){
    var rs=modeConfig().rs,key=rs.id+':'+rs.v+':'+rs.stack+':'+rs.limit+':'+JSON.stringify(rs.patterns||null);if(key===patKey&&!force)return;patKey=key;
    var R=window.TBT_R,MR=window.TBT_MR;
    var P=rs.patterns||null;
    var st=rs.picker==='tbt'?rs.stack:10,lm=rs.picker==='tbt'?rs.limit:13;
    try{if(window.TBT_PICK_APPLY)window.TBT_PICK_APPLY(rs.picker==='tbt'?P:null,st,lm);if(R&&R.applyPatterns)R.applyPatterns(rs.picker==='tbt'?P:null,st,lm);}catch(e){}
    try{if(window.HR&&HR.apply)HR.apply(rs.picker==='hk'?P:null);}catch(e){}
    try{if(MR&&MR.apply)MR.apply(rs.picker==='mcr'?P:null);}catch(e){}
  }
  window.syncPatterns=syncPatterns;
  window.sbValue=function(n){return modeConfig().value(n);};          // what n points or fan pay in this game (the HK pickers use it)
  window.sbLimit=function(){return modeConfig().limit||99;};
  window.sbHu=function(n){var c=modeConfig(),m=c.rs.hu.disc,v=c.value(n);return (m===2?'double':'\u00d7'+m)+' ('+(m*v)+')';};
  function isRii(){return modeConfig().rs.pay==='riichi';}
  function isP8(){return modeConfig().rs.pay==='p108';}
  function kindsFor(){var ok=TBTRules.kinds(modeConfig().rs),rii=isRii(),p8=isP8();return KINDS.filter(function(k){return ok.indexOf(k[0])>=0;}).map(function(k){return rii&&k[0]==='hu'?['hu','Ron']:rii&&k[0]==='zimo'?['zimo','Tsumo']:p8&&k[0]==='false'?['false','Penalty']:k;});}
  // Poin 108: what a game was, in words (the kongs that scored at once, and the penalty)
  function p8Quads(q){var t=[];Object.keys(q||{}).forEach(function(k){var a=q[k]||[];if(a[0])t.push(gname(+k)+' '+a[0]+' concealed kong'+(a[0]>1?'s':''));if(a[1])t.push(gname(+k)+' '+a[1]+' open kong'+(a[1]>1?'s':''));});return t.length?' \u00b7 Kongs: '+t.join(', '):'';}
  function p8Desc(ev){
    var t='',p=ev.pts&&ev.winner!=null?num(ev.pts[ev.winner]):0;
    if(ev.kind==='hu')t=gname(ev.winner)+' Hu off '+gname(ev.disc)+', '+ptsWord(p)+' \u00d7 6';
    else if(ev.kind==='zimo')t=gname(ev.winner)+' Zi Mo, '+ptsWord(p)+' \u00d7 8';
    else if(ev.kind==='draw')t='Draw, the wall ran out';
    else if(ev.kind==='false'||ev.kind==='invalid')return 'Penalty on '+gname(ev.who)+': +5 to each other player, the game goes on';
    var pn=[];Object.keys(ev.pen||{}).forEach(function(k){pn.push(gname(+k)+(ev.pen[k]>1?' \u00d7'+ev.pen[k]:''));});
    return t+p8Quads(ev.quads)+(pn.length?' \u00b7 Penalty: '+pn.join(', ')+' (+5 to each other player)':'');
  }
  function scoreEvent(ev,dealer,cfg){
    var r=TBTRules.scoreEvent(ev,dealer,cfg),desc='',fan=cfg.unit==='fan';
    function amt(w){var n=num(ev.pts&&ev.pts[w]);return fan?n+' fan':cfg.basePoint?String(r.d[w]):ptsWord(ev.pts[w]);}
    if(ev.kind==='hu')desc=gname(ev.winner)+' wins '+amt(ev.winner)+' off '+gname(ev.disc);
    else if(ev.kind==='zimo')desc=gname(ev.winner)+' Zi Mo, '+amt(ev.winner);
    else if(ev.kind==='double'||ev.kind==='triple')desc='Off '+gname(ev.disc)+': '+(ev.winners||[]).map(function(w2){return gname(w2)+' '+(fan?num(ev.pts[w2])+' fan':ptsWord(ev.pts[w2]));}).join(', ');
    else if(ev.kind==='invalid'||ev.kind==='false')desc=gname(ev.who)+' '+(ev.kind==='invalid'?'invalid win':'false win');
    else if(ev.kind==='draw'){var k=(ev.tenpai||[]).length;desc=cfg.rs.draw.kind==='tenpai'?'Draw'+(k?', tenpai: '+ev.tenpai.map(gname).join(', '):', nobody in tenpai'):'Draw, no score';}
    return {d:r.d,dealerWon:r.dealerWon,desc:desc};
  }

  // replay every hand in order: works out dealer, streak, wind round and each hand's score changes.
  // A wind round ends once 4 different seats have each had a dealer turn, counted directly, rather
  // than by watching for the dealer index to land back on 0, because with seat rotation on, a wind
  // round doesn't necessarily start at seat 0, so it wouldn't reliably wrap back to it either.
  // MCR seat rotation: which seat deals each of the 4 hands in a wind round. Row 0 is East
  // (seat 0 deals first, then 1, 2, 3 in order); rows 1-3 are the fixed MCR permutations for
  // South, West and North. With seat rotation off, every round just reuses row 0.
  var SEAT_ORDER=[[0,1,2,3],[1,0,3,2],[2,3,1,0],[3,2,0,1]];
  function seatAt(wind,turn,seatRotation){return seatRotation?SEAT_ORDER[wind][turn]:turn;}
  function replay(events,cfg){var rp=TBTRules.replay(events,cfg),rii=cfg.rs.pay==='riichi',p8=cfg.rs.pay==='p108';rp.hands.forEach(function(h){var ev=events[h.i];h.desc=rii?riiDesc(ev,h):p8?p8Desc(ev):scoreEvent(ev,h.dealer,cfg).desc;});return rp;}
  // Riichi: what a hand was worth in words (han and fu, or the limit name)
  function riiValue(hf){hf=hf||{};var yk=+hf.yk||0,han=+hf.han||0,fu=+hf.fu||0,lim=TBTRules.riichiLimit(han,fu,yk);if(yk)return lim;return han+' han'+(han<5?' '+fu+' fu':'')+(lim?', '+lim:'');}
  // a hand's score changes as players see them: counted from the board after the riichi sticks of the hand went down
  function riiShown(h){return h.deltas.map(function(v,i){return v+((h.riichi||[]).indexOf(i)>=0?1000:0);});}
  function riiStickLine(h,kind){
    var rr=h.riichi||[],t=[];
    if(rr.length)t.push('Riichi: '+rr.map(gname).join(', ')+' (1.000 '+(rr.length>1?'each, ':'')+'paid when declared)');
    if(h.sticks)t.push((kind==='hu'||kind==='zimo'?'Winner takes ':'')+h.sticks+' riichi stick'+(h.sticks>1?'s':'')+' from the table (+'+riiFmt(h.sticks*1000)+')');
    else if(kind==='draw'&&h.deposits+rr.length)t.push((h.deposits+rr.length)+' riichi stick'+(h.deposits+rr.length>1?'s stay':' stays')+' on the table');
    if(h.honba&&(kind==='hu'||kind==='zimo'))t.push(h.honba+' honba (+'+riiFmt(h.honba*300)+')');
    return t.length?'<p class="hint" style="margin-top:6px">'+esc(t.join(' \u00b7 '))+'</p>':'';
  }
  function riiDesc(ev,h){
    var t='',hf=ev.hf||{};
    if(ev.kind==='hu')t='Ron '+gname(ev.winner)+' off '+gname(ev.disc)+', '+riiValue(hf);
    else if(ev.kind==='zimo')t='Tsumo '+gname(ev.winner)+', '+riiValue(hf);
    else if(ev.kind==='draw'){var tp=ev.tenpai||[];t='Draw, '+(tp.length?'tenpai: '+tp.map(gname).join(', '):'all noten');}
    else if(ev.kind==='chombo')t='Chombo by '+gname(ev.who)+': hand re-dealt, \u221230 on the hanchan score';
    if((ev.kind==='hu'||ev.kind==='zimo')&&hf.yk&&hf.pao>=0)t+=', pao '+gname(hf.pao);
    if(ev.kind==='hu'&&ev.called&&ev.called.length>1)t+=' (head bump over '+ev.called.filter(function(x){return x!==ev.winner;}).map(gname).join(', ')+')';
    return t;
  }
  // exposed for the share-hand feature: the exact same computed row (deltas, desc, patterns)
  // already shown in the hand history, so the share card always matches what's on screen.
  window.isRiiMode=function(){return isRii();};
  window.riiValue=riiValue;window.riiShown=riiShown;
  window.getHandRow=function(idx){
    var rp=replay(game.events,modeConfig());
    return rp.hands[idx];
  };
  // a player's seat wind (0 East .. 3 North) in a hand row. It is counted from that hand's dealer along the seats of the wind
  // round, which with seat rotation on is the MCR seating order (SEAT_ORDER), not the player numbers: the same rule as the table view.
  window.seatWindIdx=function(player,row){
    var order=modeConfig().seatRotation?SEAT_ORDER[row.wind]:[0,1,2,3];
    return (order.indexOf(player)-order.indexOf(row.dealer)+4)%4;
  };
  function gOverall(rp,w){
    if(rp.chombo||isP8())return gTotals(rp);
    var o=[0,0,0,0];
    rp.hands.forEach(function(h){if(h.wind>w)return;h.deltas.forEach(function(v,i){o[i]+=v;});});
    return o;
  }
  function gTotals(rp){
    if(rp.chombo){var s0=modeConfig().riichi.start,t0=[s0,s0,s0,s0];rp.hands.forEach(function(h){if(!h.late)h.deltas.forEach(function(v,i){t0[i]+=v;});});return t0;}   // riichi: one score for the whole game
    if(isP8()){var t8=[0,0,0,0];rp.hands.forEach(function(h){if(!h.late)h.deltas.forEach(function(v,i){t8[i]+=v;});});return t8;}   // Poin 108: one score for the whole round of 8 games
    // scores reset to the starting score at the beginning of every wind round
    var b=game.useStart?num(game.start):0,t=[b,b,b,b];
    rp.hands.forEach(function(h){if(h.wind!==rp.wind)return;h.deltas.forEach(function(v,i){t[i]+=v;});});
    return t;
  }

  /* entry form state */
  var f,editIdx=-1,insIdx=-1;   // insIdx: a new hand is being put in front of the hand with this number (index), instead of at the end
  function resetForm(){f={kind:'',winner:-1,disc:-1,winners:[],pts:{},patterns:{},tiles:{},who:-1,tenpai:[],carry:null,hf:{han:0,fu:30,yk:0,pao:-1},riichi:((game&&game.riichiNow)||[]).slice(),quads:{},pen:{}};editIdx=-1;insIdx=-1;}
  // Riichi ron: with several callers the one nearest after the discarder in turn order wins (head bump)
  function riiRonWinner(){if(f.disc<0||!f.winners.length)return -1;for(var k=1;k<=3;k++){var i=(f.disc+k)%4;if(f.winners.indexOf(i)>=0)return i;}return -1;}
  function riiLive(){return editIdx<0&&insIdx<0;}   // the form is about the hand being played now (not an edit or an insert)
  resetForm();
  function othersOf(x){return [0,1,2,3].filter(function(i){return i!==x;});}
  // Picks (tiles, patterns or points) made for the wrong winner move to the winner chosen instead, so nothing is entered twice.
  // Picked tiles move as they are; the patterns and points counted from them depend on the winner's seat wind, so those are recounted when Pick Tiles is opened again.
  // Patterns picked by hand and typed points are the person's own choice and move unchanged. A winner that already has picks of their own is left alone.
  function picksOf(p){return p>=0&&(f.tiles[p]||f.patterns[p]||f.pts[p]!==undefined)?{tiles:f.tiles[p],patterns:f.patterns[p],pts:f.pts[p],from:p}:null;}
  function clearPicks(p){delete f.tiles[p];delete f.patterns[p];delete f.pts[p];}
  function carryPicks(from,to){
    if(to<0||to===from)return;
    var src=picksOf(from);if(!src||picksOf(to))return;
    clearPicks(from);
    if(src.tiles){f.tiles[to]=src.tiles;f.carry={to:to,from:src.from};}
    else{if(src.patterns)f.patterns[to]=src.patterns;if(src.pts!==undefined)f.pts[to]=src.pts;}
  }
  function carryNote(p){return (f.carry&&f.carry.to===p&&f.tiles[p])?'<p class="hint" style="margin:0 0 10px">Tiles kept'+(f.carry.from>=0&&f.carry.from!==p?' from '+esc(gname(f.carry.from))+'. Open Pick Tiles to check the patterns for this winner.':'. Open Pick Tiles and tap Check patterns: the patterns are counted again for this kind of win.')+'</p>':'';}
  // what is kept with a winner's points: the patterns counted, and the tiles they came from (numbers only)
  // Double and Triple Hu: the winners hold tiles from the same set. What the other winners already hold is not available to this one,
  // flowers and seasons exist once, and the winning tile is one shared tile that counts once.
  function sharedTiles(tp){
    var ws=f.kind==='triple'?othersOf(f.disc):(f.kind==='double'?(f.winners||[]):[f.winner]),taken=[],fl=[],win=null,i;
    for(i=0;i<34;i++)taken.push(0);
    ws.forEach(function(k){
      var d=k!==tp&&f.tiles&&f.tiles[k];if(!d)return;
      (d.h||[]).forEach(function(t){taken[t]++;});
      (d.m||[]).forEach(function(m){var c=m[0]==='c'?[m[1],m[1]+1,m[1]+2]:(m[0]==='p'?[m[1],m[1],m[1]]:[m[1],m[1],m[1],m[1]]);c.forEach(function(t){taken[t]++;});});
      if(d.w!=null){taken[d.w]--;win=d.w;}
      (d.f||[]).forEach(function(id){fl.push(id);});
    });
    return {taken:taken,flowers:fl,win:win};
  }
  function attachMeta(ev,w){if(f.patterns[w]){if(!ev.patterns)ev.patterns={};ev.patterns[w]=f.patterns[w];}if(f.tiles&&f.tiles[w]){if(!ev.tiles)ev.tiles={};ev.tiles[w]=f.tiles[w];}}
  function eventFromForm(){
    var k=f.kind,ev,ws;
    if(isRii()){
      var H=f.hf,hf={han:H.yk?0:H.han,fu:H.fu,yk:H.yk},okv=H.yk>0||H.han>0,rv=f.riichi.slice().sort();
      if(H.yk&&H.pao>=0)hf.pao=H.pao;
      if(k==='hu'){var rw=riiRonWinner();if(rw<0||!okv)return null;ev={kind:'hu',winner:rw,disc:f.disc,hf:hf,pts:{}};ev.pts[rw]=H.yk?13*H.yk:H.han;if(f.winners.length>1)ev.called=f.winners.slice().sort();}
      else if(k==='zimo'){if(f.winner<0||!okv)return null;ev={kind:'zimo',winner:f.winner,hf:hf,pts:{}};ev.pts[f.winner]=H.yk?13*H.yk:H.han;}
      else if(k==='draw')ev={kind:'draw',tenpai:f.tenpai.slice().sort()};
      else if(k==='chombo')return f.who<0?null:{kind:'chombo',who:f.who};
      else return null;
      if(rv.length)ev.riichi=rv;
      var yw=ev.winner;if(f.patterns[yw]&&f.patterns[yw].yaku){var Y=f.patterns[yw];ev.patterns={};ev.patterns[yw]={yaku:Y.yaku,counted:Y.counted,dora:Y.dora||'',total:Y.total};if(Y.tiles)ev.patterns[yw].tiles=Y.tiles;}
      return ev;
    }
    if(modeConfig().picker==='none')[0,1,2,3].forEach(function(p){f.pts[p]=1;});   // no patterns: every win counts the same
    if(isP8()){   // Poin 108: typed or picked points (0 is allowed under Beginner), the kongs of the game, a penalty that does not end it
      if(k==='false')return f.who<0?null:{kind:'false',who:f.who};
      if(k==='hu'){if(f.winner<0||f.disc<0||f.pts[f.winner]==null)return null;ev={kind:'hu',winner:f.winner,disc:f.disc,pts:{}};ev.pts[f.winner]=f.pts[f.winner];attachMeta(ev,f.winner);}
      else if(k==='zimo'){if(f.winner<0||f.pts[f.winner]==null)return null;ev={kind:'zimo',winner:f.winner,pts:{}};ev.pts[f.winner]=f.pts[f.winner];attachMeta(ev,f.winner);}
      else if(k==='draw')ev={kind:'draw'};
      else return null;
      var q8={};Object.keys(f.quads||{}).forEach(function(s8){var a8=f.quads[s8];if(a8&&(a8[0]||a8[1]))q8[s8]=[a8[0]||0,a8[1]||0];});
      if(Object.keys(q8).length)ev.quads=q8;
      var p8n={};Object.keys(f.pen||{}).forEach(function(s8){if(f.pen[s8]>0)p8n[s8]=f.pen[s8];});
      if(Object.keys(p8n).length)ev.pen=p8n;
      return ev;
    }
    if(modeConfig().mcr){   // typed points (0 is allowed: it is flagged below the minimum, not refused); a draw carries no tenpai
      if(k==='hu'){
        if(f.winner<0||f.disc<0||f.pts[f.winner]==null)return null;
        ev={kind:k,winner:f.winner,disc:f.disc,pts:{}};ev.pts[f.winner]=f.pts[f.winner];attachMeta(ev,f.winner);return ev;
      }
      if(k==='zimo'){
        if(f.winner<0||f.pts[f.winner]==null)return null;
        ev={kind:k,winner:f.winner,pts:{}};ev.pts[f.winner]=f.pts[f.winner];attachMeta(ev,f.winner);return ev;
      }
      if(k==='invalid'||k==='false')return f.who<0?null:{kind:k,who:f.who};
      if(k==='draw')return {kind:'draw',tenpai:modeConfig().rs.draw.kind==='tenpai'?f.tenpai.slice().sort():[]};
      return null;
    }
    if(k==='hu'){
      if(f.winner<0||f.disc<0||!f.pts[f.winner])return null;
      ev={kind:k,winner:f.winner,disc:f.disc,pts:{}};ev.pts[f.winner]=f.pts[f.winner];
      attachMeta(ev,f.winner);
      return ev;
    }
    if(k==='zimo'){
      if(f.winner<0||!f.pts[f.winner])return null;
      ev={kind:k,winner:f.winner,pts:{}};ev.pts[f.winner]=f.pts[f.winner];
      attachMeta(ev,f.winner);
      return ev;
    }
    if(k==='double'||k==='triple'){
      if(f.disc<0)return null;
      ws=k==='triple'?othersOf(f.disc):f.winners.slice().sort();
      if(ws.length!==(k==='triple'?3:2))return null;
      ev={kind:k,disc:f.disc,winners:ws,pts:{}};
      for(var j=0;j<ws.length;j++){
        if(!f.pts[ws[j]])return null;
        ev.pts[ws[j]]=f.pts[ws[j]];
        attachMeta(ev,ws[j]);
      }
      return ev;
    }
    if(k==='invalid'||k==='false'){return f.who<0?null:{kind:k,who:f.who};}
    if(k==='draw')return {kind:'draw',tenpai:f.tenpai.slice().sort()};
    return null;
  }
  function formFromEvent(ev){
    resetForm();
    f.kind=ev.kind;
    if(ev.winner!=null)f.winner=ev.winner;
    if(ev.disc!=null)f.disc=ev.disc;
    if(ev.winners)f.winners=ev.winners.slice();
    if(ev.who!=null)f.who=ev.who;
    if(ev.tenpai)f.tenpai=ev.tenpai.slice();
    if(ev.hf)f.hf={han:+ev.hf.han||0,fu:+ev.hf.fu||30,yk:+ev.hf.yk||0,pao:ev.hf.pao>=0?+ev.hf.pao:-1};
    f.riichi=(ev.riichi||[]).slice();
    f.quads=JSON.parse(JSON.stringify(ev.quads||{}));f.pen=JSON.parse(JSON.stringify(ev.pen||{}));
    if(ev.kind==='hu'&&isRii())f.winners=(ev.called&&ev.called.length?ev.called:[ev.winner]).slice();
    f.pts=Object.assign({},ev.pts||{});
    f.patterns=Object.assign({},ev.patterns||{});
    f.tiles=Object.assign({},ev.tiles||{});
  }

  // Seating. curOrder lists the players box by box; curWind[i] is the wind player i holds now.
    // With seat rotation on, a wind round is played in the MCR seating order (SEAT_ORDER): the players change seats when a new
    // wind round starts, and the dealer moves along the seats. Without it the players keep their places and the dealer moves.
    // Either way the seat wind is counted from the dealer: the dealer is East, the next seat South, and so on.
    var curOrder=[0,1,2,3],curWind=[0,1,2,3],curRoundWind=0;
    function setSeatView(wind,dealer,cfg){
      curRoundWind=wind;
      var order=cfg.seatRotation?SEAT_ORDER[wind]:[0,1,2,3],kd=order.indexOf(dealer);
      curOrder=order;curWind=[0,0,0,0];
      order.forEach(function(p,k){curWind[p]=(k-kd+4)%4;});
    }
    function seatNote(rp,cfg){
      if(!cfg.seatRotation||rp.done)return '';
      var inRound=rp.hands.filter(function(x){return x.wind===rp.wind&&!x.late;}).length;
      var start=game.events.length===0,roundStart=rp.wind>0&&inRound===0;
      if(!start&&!roundStart)return '';
      var items=SEAT_ORDER[rp.wind].map(function(p,k){return '<span><span class="han">'+ROUNDS[k].h+'</span> '+esc(gname(p))+'</span>';}).join('');
      return '<div class="seatnote"><b>'+(start?'Seating':ROUNDS[rp.wind].en+' round: change seats')+'</b>Sit in this order, counter-clockwise from East:<div class="so">'+items+'</div></div>';
    }
    function playerChips(action,selected,allowed,multi){
      var h='<div class="chips">';
      for(var k=0;k<4;k++){
        var i=curOrder[k];
        if(allowed&&allowed.indexOf(i)<0)continue;
        var on=multi?selected.indexOf(i)>=0:selected===i;
        h+='<button type="button" class="chip" data-a="'+action+'" data-v="'+i+'" aria-pressed="'+on+'"><span class="han">'+ROUNDS[curWind[i]].h+'</span> '+esc(gname(i))+'</button>';
      }
    return h+'</div>';
  }
  var typedDealer=0;
  function ptsWarnHtml(base){
    if(isP8())return 'Hand points are below the minimum of '+base+'. Declaring a win without enough points is a false win. <button type="button" class="lnk" data-a="suggestinvalid">Give this player a penalty instead</button>';
    if(modeConfig().unit==='fan')return 'This hand has fewer than '+base+' fan, so it can’t count as a win. <button type="button" class="lnk" data-a="suggestinvalid">Record it as an Invalid win instead</button>';
    return 'Hand points are below the minimum of '+base+', so this hand can\u2019t count as a win. <button type="button" class="lnk" data-a="suggestinvalid">Record it as an Invalid win instead</button>';
  }
  function ptsTypedField(p,selected){
    var c0=modeConfig(),base=c0.minPoint,low=(selected!=null&&selected<base);
    if(c0.unit==='fan')return '<input type="number" inputmode="numeric" min="0" max="99" step="1" aria-label="Fan" placeholder="Fan (at least '+base+(c0.limit?', '+c0.limit+' or more is the limit':'')+')" data-a="ptsinput" data-p="'+p+'" value="'+(selected!=null?selected:'')+'">'
      +'<div id="hkPays">'+hkPaysHint(selected)+'</div><div class="warn" id="ptsWarn" role="alert"'+(low?'':' hidden')+'>'+ptsWarnHtml(base)+'</div>';
    return '<input type=\"number\" inputmode=\"numeric\" min=\"0\" max=\"999\" step=\"1\" aria-label=\"Hand points\" placeholder=\"Hand points (at least '+base+(c0.basePoint?', on top of the base '+c0.basePoint:'')+')\" data-a=\"ptsinput\" data-p=\"'+p+'\" value=\"'+(selected!=null?selected:'')+'\">'
      +'<div class=\"warn\" id=\"ptsWarn\" role=\"alert\"'+(low?'':' hidden')+'>'+ptsWarnHtml(base)+'</div>';
  }
  function hkPaysHint(fan){var c1=modeConfig();if(fan==null||fan<c1.minPoint)return '';var v=c1.value(fan),hm=c1.rs.hu.disc;return '<p class="hint" style="margin-top:6px">'+(c1.limit&&fan>=c1.limit?'Limit hand: ':'')+fan+' fan = <b>'+v+'</b> points'+(f.kind==='hu'?', the discarder pays '+(hm===2?'double':'\u00d7'+hm)+' ('+(hm*v)+')':', from each of the other three')+'</p>';}
  function ptsTyped(p,selected,label){return '<div class=\"lbl\">'+esc(label||'Hand points')+'</div>'+ptsTypedField(p,selected);}
  // MCR: type the hand's points, or pick the fans, or pick the tiles and let the tool find the fans
  function ptsGridMcr(p,selected,label){
    if(isP8()){
      var pk8=f.patterns&&f.patterns[p],m8=(f.tiles&&f.tiles[p])?'tiles':pk8?'pattern':'points',c8=modeConfig(),low8=(selected!=null&&selected<c8.minPoint);
      var h8='<div class="lbl">'+esc(label||'Hand points')+'</div><div class="chips" style="margin-bottom:10px">'
        +'<button type="button" class="chip" aria-pressed="'+(m8==='points')+'" data-a="ptsmode" data-p="'+p+'">Points</button>'
        +'<button type="button" class="chip" aria-pressed="'+(m8==='pattern')+'" data-a="patpick" data-p="'+p+'">Pick Patterns</button>'
        +'<button type="button" class="chip" aria-pressed="'+(m8==='tiles')+'" data-a="tilepick" data-p="'+p+'">Pick Tiles</button></div>';
      if(m8==='points')return h8+ptsTypedField(p,selected);
      if(pk8.counted&&pk8.counted.length)h8+='<p class="hint" style="margin-top:6px">Patterns: '+pk8.counted.map(function(it){return esc(it.label)+(it.count>1?' \u00d7'+it.count:'')+' +'+it.p;}).join(', ')+'</p>';
      h8+='<p class="hint" style="margin-top:6px"><b>'+(selected!=null?selected:0)+'</b> point'+(selected===1?'':'s')+'</p>';
      return h8+'<div class="warn" id="ptsWarn" role="alert"'+(low8?'':' hidden')+'>'+ptsWarnHtml(c8.minPoint)+'</div>';
    }
    if(modeConfig().picker==='hk'){
      var hpk=f.patterns&&f.patterns[p],hm=(f.tiles&&f.tiles[p])?'tiles':hpk?'pattern':'points',hlow=(selected!=null&&selected<modeConfig().minPoint);
      var hh='<div class="lbl">'+esc(String(label||'Fan').replace('Hand points','Fan').replace('Points for','Fan for'))+'</div><div class="chips" style="margin-bottom:10px">'
        +'<button type="button" class="chip" aria-pressed="'+(hm==='points')+'" data-a="ptsmode" data-p="'+p+'">Fan</button>'
        +'<button type="button" class="chip" aria-pressed="'+(hm==='pattern')+'" data-a="patpick" data-p="'+p+'">Pick Patterns</button>'
        +'<button type="button" class="chip" aria-pressed="'+(hm==='tiles')+'" data-a="tilepick" data-p="'+p+'">Pick Tiles</button></div>';
      hh+=carryNote(p);
      if(hm==='points')return hh+ptsTypedField(p,selected);
      if(!hpk)return hh;
      if(hpk&&hpk.counted&&hpk.counted.length)hh+='<p class="hint" style="margin-top:6px">Fan: '+hpk.counted.map(function(it){return esc(it.label)+(it.count>1?' ×'+it.count:'')+' +'+it.p;}).join(', ')+'</p>';
      hh+='<p class="hint" style="margin-top:6px"><b>'+(selected!=null?selected:0)+'</b> fan</p>'+hkPaysHint(selected);
      return hh+'<div class="warn" id="ptsWarn" role="alert"'+(hlow?'':' hidden')+'>'+ptsWarnHtml(modeConfig().minPoint)+'</div>';
    }
    var base=modeConfig().minPoint,pk=f.patterns&&f.patterns[p],pkMode=(f.tiles&&f.tiles[p])?'tiles':pk?'pattern':'points';
    var h='<div class=\"lbl\">'+esc(label||'Hand points')+'</div>'
      +'<div class=\"chips\" style=\"margin-bottom:10px\">'
      +'<button type=\"button\" class=\"chip\" aria-pressed=\"'+(pkMode==='points')+'\" data-a=\"ptsmode\" data-p=\"'+p+'\">Points</button>'
      +'<button type=\"button\" class=\"chip\" aria-pressed=\"'+(pkMode==='pattern')+'\" data-a=\"patpick\" data-p=\"'+p+'\">Pick Patterns</button>'
      +'<button type=\"button\" class=\"chip\" aria-pressed=\"'+(pkMode==='tiles')+'\" data-a=\"tilepick\" data-p=\"'+p+'\">Pick Tiles</button>'
      +'</div>';
    h+=carryNote(p);
    if(pkMode==='points')return h+ptsTypedField(p,selected);
    var low=(selected!=null&&selected<base);
    if(pk&&pk.counted&&pk.counted.length)h+='<p class=\"hint\" style=\"margin-top:6px\">Patterns: '+pk.counted.map(function(it){return esc(patName(it.label))+' +'+it.p;}).join(', ')+'</p>';
    h+='<p class=\"hint\" style=\"margin-top:6px\"><b>'+(selected!=null?selected:0)+'</b> hand point'+(selected===1?'':'s')+(pk&&pk.flowers&&pk.valid!==false?' (flowers included)':'')+'</p>';
    return h+'<div class=\"warn\" id=\"ptsWarn\" role=\"alert\"'+(low?'':' hidden')+'>'+ptsWarnHtml(base)+'</div>';
  }
  function scorePrevHtml(ev,dealer){
    if(!ev)return '';
    if(isRii()){
      var at=editIdx>=0?editIdx:insIdx,evs=game.events.slice(0,at>=0?at:game.events.length).concat([ev]),rq=TBTRules.replay(evs,modeConfig()),hd=rq.hands[rq.hands.length-1],info=[];
      if(hd.late)return '<p class="hint">The game is already over at this point.</p>';
      if(ev.kind==='hu'||ev.kind==='zimo'){if(ev.winner===hd.dealer)info.push('Dealer win');info.push(riiValue(ev.hf));}
      if(ev.kind==='chombo'&&riiLive()&&f.riichi.length)info.push('Riichi sticks of this hand go back');
      return '<div class="lbl">Score changes</div><div class="dls">'+deltaChips(riiShown(hd))+'</div>'+(info.length?'<p class="hint" style="margin-top:8px">'+esc(info.join(' \u00b7 '))+'</p>':'')+riiStickLine(hd,ev.kind);
    }
    if(isP8()){
      var at8=editIdx>=0?editIdx:insIdx,rq8=TBTRules.replay(game.events.slice(0,at8>=0?at8:game.events.length).concat([ev]),modeConfig()),hd8=rq8.hands[rq8.hands.length-1];
      if(hd8.late)return '<p class="hint">All 8 games are already played at this point.</p>';
      return '<div class="lbl">Score changes</div><div class="dls">'+deltaChips(hd8.deltas)+'</div>'+(ev.kind==='hu'?'<p class="hint" style="margin-top:8px">'+esc(gname(ev.disc))+' discarded the winning tile, so gets nothing. The other two get the hand points once each.</p>':'');
    }
    var pv=scoreEvent(ev,dealer,modeConfig());
    return '<div class="lbl">Score changes</div><div class="dls">'+deltaChips(pv.d)+'</div>';
  }
  function ptsGrid(p,selected,label){
    var c9=modeConfig();
    if(c9.picker==='none')return '<p class="hint" style="margin-top:6px">'+(label&&label!=='Points'?esc(String(label).replace('Points for ',''))+': ':'')+'Any complete hand wins'+(c9.rs.pay==='flat'?', worth <b>'+c9.value(0)+'</b>.':'.')+'</p>';
    if(c9.mcr)return ptsGridMcr(p,selected,label);
    var min=modeConfig().minPoint;
    var pkMode=(f.tiles&&f.tiles[p])?'tiles':(f.patterns&&f.patterns[p])?'pattern':'points';
    var h='<div class="lbl">'+esc(label||'Points')+'</div>'
      +'<div class="chips" style="margin-bottom:10px">'
      +'<button type="button" class="chip" aria-pressed="'+(pkMode==='points')+'" data-a="ptsmode" data-p="'+p+'">Points</button>'
      +'<button type="button" class="chip" aria-pressed="'+(pkMode==='pattern')+'" data-a="patpick" data-p="'+p+'">Pick Patterns</button>'
      +'<button type="button" class="chip" aria-pressed="'+(pkMode==='tiles')+'" data-a="tilepick" data-p="'+p+'">Pick Tiles</button>'
      +'</div>';
    h+=carryNote(p);
    h+='<div class="pts">';
    for(var n=min;n<=(modeConfig().limit||13);n++)h+='<button type="button" class="chip pt" data-a="pts" data-p="'+p+'" data-v="'+n+'" aria-pressed="'+(selected===n)+'">'+n+'</button>';
    h+='</div>';
    var pk=f.patterns&&f.patterns[p];
    if(pk&&pk.counted&&pk.counted.length)h+='<p class="hint" style="margin-top:6px">Patterns: '+pk.counted.map(function(it){return esc(patName(it.label))+' +'+it.p;}).join(', ')+'</p>';
    return h;
  }
  // Poin 108: the kongs each player declared in this game (they score at once, won or not)
  function p8QuadsHtml(){
    var h='<div class="lbl">Kongs this game</div><p class="hint" style="margin:0 0 8px">They score right away for whoever made them, won or not.</p><div class="p8q"><span></span><small>Concealed +6</small><small>Open +3</small>';
    for(var k=0;k<4;k++){var i=curOrder[k],a=f.quads[i]||[0,0];
      h+='<span class="p8qn"><span class="han">'+ROUNDS[curWind[i]].h+'</span> '+esc(gname(i))+'</span>'
        +[0,1].map(function(t){var nm=t?'open':'concealed';return '<span class="p8qs"><button type="button" data-a="q" data-p="'+i+'" data-t="'+t+'" data-v="-1" aria-label="One fewer '+nm+' kong for '+esc(gname(i))+'"'+(a[t]?'':' disabled')+'>−</button><output>'+a[t]+'</output><button type="button" data-a="q" data-p="'+i+'" data-t="'+t+'" data-v="1" aria-label="One more '+nm+' kong for '+esc(gname(i))+'"'+(a[0]+a[1]>=4?' disabled':'')+'>+</button></span>';}).join('');}
    return h+'</div>';
  }
  // Poin 108: the penalties of this game (the game went on after them): +5 to each other player for every one
  function p8PenHtml(){
    var h='<div class="lbl">Penalties this game</div><p class="hint" style="margin:0 0 8px">A false win, a wrong call, an opened wall or a repeated time-out. The game goes on: each other player gets +5 for every penalty.</p><div class="p8q p8p"><span></span><small>Penalties</small>';
    for(var k=0;k<4;k++){var i=curOrder[k],n=f.pen[i]||0;
      h+='<span class="p8qn"><span class="han">'+ROUNDS[curWind[i]].h+'</span> '+esc(gname(i))+'</span><span class="p8qs"><button type="button" data-a="pn" data-p="'+i+'" data-v="-1" aria-label="One fewer penalty for '+esc(gname(i))+'"'+(n?'':' disabled')+'>\u2212</button><output>'+n+'</output><button type="button" data-a="pn" data-p="'+i+'" data-v="1" aria-label="One more penalty for '+esc(gname(i))+'"'+(n>=9?' disabled':'')+'>+</button></span>';}
    return h+'</div>';
  }
  function deltaChips(d){
    return d.map(function(v,i){return '<span class="dl '+(v>0?'pos':v<0?'neg':'')+'">'+esc(gname(i))+' '+(isRii()?riiSgn(v):sgn(v))+'</span>';}).join('');
  }

  function renderGame(){
    syncPatterns();
    var cfg=modeConfig();var rp=replay(game.events,cfg),tot=gTotals(rp);
    setSeatView(rp.wind,rp.dealer,cfg);
    // status
    var w=ROUNDS[rp.wind];
    var top=rp.done
      ?'<div class="stop"><span class="wtile han">\u7D42</span><div><b>Game finished</b><div class="sub">All four wind rounds are done. Undo or edit a hand if something is off.</div></div></div>'
      :'<div class="stop"><span class="wtile han" data-w="'+rp.wind+'">'+w.h+'</span><div><b>'+w.en+' round</b><div class="sub">Dealer: '+esc(gname(rp.dealer))+', '+(cfg.maxStreak===Infinity?'hand '+rp.streak+' as dealer (no limit)':'streak '+rp.streak+' of '+cfg.maxStreak)+'. Scores reset each wind round.</div></div></div>';
    if(isP8())top=rp.done
      ?'<div class="stop"><span class="wtile han">\u7D42</span><div><b>Round finished</b><div class="sub">All 8 games are played. Undo or edit a game if something is off.</div></div></div>'
      :'<div class="stop"><span class="wtile han" data-w="'+rp.wind+'">'+w.h+'</span><div><b>Game '+(rp.game-(rp.first||0)+1)+' of '+((rp.total||8)-(rp.first||0))+', '+w.en+'</b><div class="sub">Dealer: '+esc(gname(rp.dealer))+'. The dealer moves on every game. Scores add up over all '+((rp.total||8)-(rp.first||0))+' games and never go down.</div></div></div>';
    var mx=Math.max.apply(null,tot),ov=gOverall(rp,rp.wind);
    var g='<div class="tots">';
    for(var kk=0;kk<4;kk++){
      var i=curOrder[kk];
      g+='<div class="tcell'+(game.events.length&&tot[i]===mx?' lead':'')+'"><div class="tn"><span class="han">'+ROUNDS[curWind[i]].h+'</span> '+esc(gname(i))+'</div><div class="tv2">'+plainNum(tot[i])+'</div>'+(isP8()?'':'<div class="ov">Overall '+sgn(Math.round(ov[i]*100)/100)+'</div>')+(!rp.done&&i===rp.dealer?'<div class="bdg">Dealer</div>':'')+'</div>';
    }
    // a tournament table: it starts at its own wind round and stops after its part; then everyone moves to the next table
    if(cfg.seg){
      var SEGW=['East','South','West','North'],segTxt=SEGW.slice(cfg.seg.from,cfg.seg.from+cfg.seg.n).join(' + ')+' round'+(cfg.seg.n>1?'s':'');
      if(rp.done)top='<div class="stop segdone"><span class="wtile han">\u79FB</span><div><b>This part is finished. Please move tables</b><div class="sub">'+esc(game.tour||'Tournament')+' ('+segTxt+') is done. Check your next table on the seating chart. Undo or edit a hand if something is off.</div></div></div>';
      else top+='<div class="segnote">'+esc(game.tour||'Tournament')+' \u00b7 plays the '+segTxt+', then the players move tables</div>';
    }
    if(isRii())riiStatus(rp,tot);
    else $('gstatus').innerHTML=top+seatNote(rp,cfg)+g+'</div>';

    // entry form
    var box=$('gentry');
    if(rp.done&&editIdx<0&&insIdx<0){
      box.innerHTML='<h2>Record hand</h2><p class="hint">The game is finished. Open the Story tab to make the scoreboards.</p>';
    }else{
      var at=editIdx>=0?editIdx:insIdx;   // the hand this form is about: the one being edited, or the one a new hand goes in front of
      var dealer=at>=0?rp.hands[at].dealer:rp.dealer;
      if(at>=0)setSeatView(rp.hands[at].wind,rp.hands[at].dealer,cfg);
      typedDealer=dealer;
      var h='<h2>'+(editIdx>=0?'Edit hand '+(editIdx+1):insIdx>=0?'Insert before hand '+(insIdx+1):isP8()?'Record game':'Record hand')+'</h2>'+(insIdx>=0?'<p class="hint">The new hand goes in front of hand '+(insIdx+1)+'. The hands after it move down by one and every dealer is worked out again.</p>':'')+'<div class="lbl">What happened?</div><div class="chips kinds">';
      kindsFor().forEach(function(k){h+='<button type="button" class="chip" data-a="kind" data-v="'+k[0]+'" aria-pressed="'+(f.kind===k[0])+'">'+k[1]+'</button>';});
      h+='</div>';
      var k=f.kind;
      if(isRii())h+=riiFormHtml();
      else if(k==='hu'){
        h+='<div class="lbl">Winner</div>'+playerChips('win',f.winner);
        if(f.winner>=0){
          h+='<div class="lbl">Discarded by</div>'+playerChips('disc',f.disc,othersOf(f.winner));
          h+=ptsGrid(f.winner,f.pts[f.winner]);
        }
      }else if(k==='zimo'){
        h+='<div class="lbl">Winner</div>'+playerChips('win',f.winner);
        if(f.winner>=0)h+=ptsGrid(f.winner,f.pts[f.winner]);
      }else if(k==='double'||k==='triple'){
        h+='<div class="lbl">Discarded by</div>'+playerChips('disc',f.disc);
        if(f.disc>=0){
          var ws;
          if(k==='double'){
            h+='<div class="lbl">Winners (pick two)</div>'+playerChips('winm',f.winners,othersOf(f.disc),true);
            ws=f.winners.slice().sort();
          }else ws=othersOf(f.disc);
          ws.forEach(function(p){h+=ptsGrid(p,f.pts[p],'Points for '+gname(p));});
        }
      }else if(isP8()&&k==='false'){
        h+='<div class="lbl">Who broke a rule?</div>'+playerChips('who',f.who)+'<p class="hint">A false win, a wrong call, an opened wall or a repeated time-out: each other player gets +5. The game goes on, and this player can no longer win it or make a set.</p>';
      }else if(k==='invalid'||k==='false'){
        h+='<div class="lbl">'+(k==='invalid'?'Who declared an invalid win?':'Who declared a false win?')+'</div>'+playerChips('who',f.who);
      }else if(k==='draw'){
        if(cfg.rs.draw.kind!=='tenpai')h+='<p class="hint">A draw scores nothing'+(cfg.rs.stayDraw?' and the dealer stays on.':' in this mode. Save it to move the dealer on.')+'</p>';
        if(cfg.rs.draw.kind==='tenpai')h+='<div class="lbl">Players in tenpai (none, or tap each one)</div>'+playerChips('tp',f.tenpai,null,true);
      }
      if(isP8())h+=p8QuadsHtml()+p8PenHtml();
      var ev=eventFromForm();
      typedDealer=dealer;
      h+='<div id="scorePrev">'+scorePrevHtml(ev,dealer)+'</div>';
      h+='<div class="row-actions"><button type="button" class="btn primary" data-ic="floppy-disk" data-a="save"'+(ev?'':' disabled')+'>'+(editIdx>=0?'Save changes':insIdx>=0?'Insert hand':'Save hand')+'</button>';
      if(editIdx>=0||insIdx>=0)h+='<button type="button" class="btn" data-a="cancel">Cancel</button>';
      h+='</div>';
      box.innerHTML=h;
    }

    // history, newest first
    var hh='<h2>'+(isP8()?'Games':'Hands')+'</h2>';
    if(!rp.hands.length)hh+='<p class="hint">No hands yet.</p>';
    var canEditHands=!(VIEW_ONLY||game.lockedAt);
    // Edit and Delete only for an open game; Share only reads the hand, so players and saved games get it too
    function handButtons(x){
      var b='';
      if(canEditHands)b+='<button type="button" class="lnk" data-ic="pencil-simple" data-a="edit" data-v="'+x.i+'">Edit</button><button type="button" class="lnk" data-ic="arrow-line-up" data-a="ins" data-v="'+x.i+'">Insert before</button><button type="button" class="lnk lnk-del" data-ic="trash" data-a="del" data-v="'+x.i+'">Delete</button>';
      if(['hu','zimo','double','triple'].indexOf(x.kind)>=0)b+='<button type="button" class="lnk" data-ic="export" data-a="shareHand" data-v="'+x.i+'">Share</button>';
      return b?'<div class="hb">'+b+'</div>':'';
    }
    rp.hands.slice().reverse().forEach(function(x){
      hh+='<div class="hitem'+(x.i===editIdx?' editing':'')+(x.i===insIdx?' inserting':'')+'"><div class="hm"><b>'+(x.i+1)+'</b> <span class="han">'+ROUNDS[x.wind].h+'</span> '+(x.game!=null?'Game '+(Math.min(x.game,7)+1)+(x.kind==='false'||x.kind==='invalid'?', penalty':', dealer '+esc(gname(x.dealer))):ROUNDS[x.wind].en+(x.round!=null?' '+(x.round%4+1)+', dealer '+esc(gname(x.dealer))+(x.honba?', '+x.honba+' honba':''):', dealer '+esc(gname(x.dealer))+' x'+x.streak))+'</div>'
        +'<div class="hd">'+esc(x.desc)+(x.late?' (after the game ended)':'')+'</div><div class="dls">'+deltaChips(x.round!=null?riiShown(x):x.deltas)+'</div>'+(x.round!=null&&!x.late?riiStickLine(x,x.kind):'')
        +patternsReadout(x.patterns)
        +handButtons(x)+'</div>';
    });
    $('ghist').innerHTML=hh;
    renderRoundChips(rp);
    renderRank();
    renderRules();
    applySetupLock();
    applyLockState();
  }

  /* ---------- Riichi: the board, the status card, the hand form and the table options ---------- */
  var RB=null,RII_FU=[20,25,30,40,50,60,70,80,90,100,110],RII_RANK=['1ST','2ND','3RD','4TH'],RII_LET=['E','S','W','N'];
  function riiFmt(n){return (n<0?'\u2212':'')+String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g,'.');}
  function riiSgn(n){return n===0?'0':(n>0?'+':'\u2212')+String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g,'.');}
  function riiHsc(v){return (v>0?'+':v<0?'\u2212':'')+Math.abs(Math.round(v*10)/10).toFixed(1);}
  function riiBoard(){
    if(RB)return RB;
    var NS='http://www.w3.org/2000/svg',wrap=document.createElement('div');wrap.className='rbwrap';
    wrap.innerHTML='<div class="rbbar"><span class="rbinfo"></span><button type="button" class="chip" data-rb="rot"><svg viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'currentColor\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\' aria-hidden=\'true\'><path d=\'M20 11a8 8 0 1 0-2.3 5.7\'/><path d=\'M20 4v7h-7\'/></svg> Rotate 90\u00b0</button><button type="button" class="chip" data-rb="full" aria-pressed="false"><svg viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'currentColor\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\' aria-hidden=\'true\'><path d=\'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5\'/></svg> <span>Full screen</span></button></div><div class="rbbox"></div>';
    wrap.querySelector('.rbbox').appendChild($('rbTpl').content.cloneNode(true));
    wrap.querySelector('.rbbar').addEventListener('click',function(e){var bt=e.target.closest('[data-rb]');if(!bt)return;if(bt.dataset.rb==='rot')riiRotate();else riiFull(!wrap.classList.contains('full'));});
    document.addEventListener('fullscreenchange',function(){if(!document.fullscreenElement&&RB&&RB.native)riiFull(false);});
    document.addEventListener('keydown',function(e){if(e.key==='Escape'&&RB&&RB.el.classList.contains('full')&&!RB.native)riiFull(false);});
    var root=wrap.querySelector('.rbbox>svg'),host=root.querySelector('#players');
    function el(tag,a,parent,text){var e=document.createElementNS(NS,tag);for(var k in a)e.setAttribute(k,a[k]);if(text!=null)e.textContent=text;if(parent)parent.appendChild(e);return e;}
    var BAR={x:235,y:792,w:530},PAD=20,CY=BAR.y+35.5,XR=BAR.x+BAR.w-PAD,HC=688,P=[];
    [0,-90,180,90].forEach(function(rot,i){
      var g=el('g',{transform:'rotate('+rot+' 500 500)'},host);
      var r=el('g',{'class':'sb-riichi',role:'button',tabindex:'0','aria-pressed':'false'},g);
      el('rect',{'class':'rb-off off-only',x:BAR.x,y:BAR.y,width:BAR.w,height:70,rx:18},r);
      el('rect',{'class':'rb-on on-only',x:BAR.x,y:BAR.y,width:BAR.w,height:70,rx:18},r);
      var stick=el('rect',{'class':'on-only',fill:'#ffffff',width:52,height:12,rx:6,y:CY-6.5},r);
      var dot=el('circle',{'class':'on-only',fill:'#e32d4a',r:4,cy:CY-0.5},r);
      el('text',{'class':'sb-riichi-text off-only',x:XR,y:CY,'text-anchor':'end'},r,'RIICHI');
      el('text',{'class':'sb-riichi-text on-only',x:XR,y:CY,'text-anchor':'end'},r,'RIICHI');
      var name=el('text',{'class':'sb-name-bar',x:BAR.x+PAD,y:CY,'text-anchor':'start',style:'font-size:22px'},r);
      var rg=el('g',{'class':'gem-g'},g);
      el('rect',{'class':'gem-bg',x:220,y:883,width:66,height:32,rx:9},rg);
      var rank=el('text',{'class':'sb-rank-t gem-fg',x:253,y:899.5,'text-anchor':'middle'},rg);
      var opp=el('text',{'class':'sb-gap sb-muted',x:500,y:899.5,'text-anchor':'middle'},g);
      var left=el('text',{'class':'sb-gap sb-muted',x:220,y:955.5,'text-anchor':'start'},g);
      var pts=el('text',{'class':'sb-score sb-ink',x:500,y:955,'text-anchor':'middle'},g);
      var right=el('text',{'class':'sb-gap sb-muted',x:780,y:955.5,'text-anchor':'end'},g);
      var hb=el('g',{'class':'hb-g'},g),st=el('g',{transform:'rotate(-45 '+HC+' '+HC+') translate('+(HC-708)+' '+(HC-708)+')'},hb);
      el('rect',{'class':'hb-stick',x:662,y:695,width:92,height:26,rx:13},st);
      [694,703.3,712.7,722].forEach(function(cx){el('circle',{'class':'hb-dot',cx:cx,cy:703.6,r:3.4},st);el('circle',{'class':'hb-dot',cx:cx,cy:712.4,r:3.4},st);});
      var hbn=el('text',{'class':'hb-num sb-ink',x:HC+25,y:HC+34,'text-anchor':'middle'},hb);
      var LC=1000-HC,rsg=el('g',{'class':'hb-g'},g),rst=el('g',{transform:'rotate(45 '+LC+' '+HC+') translate('+(LC-708)+' '+(HC-708)+')'},rsg);
      el('rect',{'class':'hb-stick',x:662,y:695,width:92,height:26,rx:13},rst);
      el('circle',{fill:'#e32d4a',cx:708,cy:708,r:5.5},rst);
      var rsn=el('text',{'class':'hb-num sb-ink',x:LC-25,y:HC+34,'text-anchor':'middle'},rsg);
      var rnd=el('text',{'class':'rb-round sb-ink',x:LC-24,y:LC-24,'text-anchor':'middle'},g);
      r.addEventListener('click',function(){riiTapBoard(i);});
      r.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();riiTapBoard(i);}});
      P.push({r:r,name:name,rg:rg,rank:rank,opp:opp,left:left,pts:pts,right:right,hb:hb,hbn:hbn,rs:rsg,rsn:rsn,rnd:rnd,stick:stick,dot:dot});
    });
    RB={el:wrap,root:root,P:P,RW:0,XR:XR,LX:BAR.x+PAD,el2:el,native:false};
    riiRotApply();
    if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){if(RB){RB.RW=0;if(isRii())renderGame();}});
    return RB;
  }
  // the RIICHI text is measured once it is on the page (the stick sits just in front of it, the name gets the rest of the bar)
  function riiMeasure(){
    if(RB.RW)return;
    var t=RB.el2('text',{'class':'sb-riichi-text',x:-999,y:-999},RB.root,'RIICHI'),w=0;
    try{w=t.getComputedTextLength();}catch(e){}t.parentNode.removeChild(t);
    if(!w)return;RB.RW=w;
    RB.P.forEach(function(p){p.stick.setAttribute('x',RB.XR-w-12-52);p.dot.setAttribute('cx',RB.XR-w-12-26);});
  }
  function riiName(t,txt){
    var room=RB.XR-(RB.RW||92)-12-52-8-RB.LX;
    t.removeAttribute('textLength');t.removeAttribute('lengthAdjust');t.textContent=txt;
    var w=0;try{w=t.getComputedTextLength();}catch(e){}
    if(w>room){t.setAttribute('textLength',room);t.setAttribute('lengthAdjust','spacingAndGlyphs');}
  }
  // st: {pts, dealer, wind (0 East, 1 South), honba, decl, tap}
  function riiBoardRender(st){
    riiMeasure();
    var root=RB.root,KJ=['\u6771','\u5357','\u897F','\u5317'];
    root.querySelector('#prevailing-kanji').textContent=KJ[st.wind];
    var allEven=st.pts.every(function(p){return p===st.pts[0];}),pl=st.pts.map(function(p){return st.pts.filter(function(q){return q>p;}).length;});
    RB.el.classList.toggle('notap',!st.tap);
    for(var i=0;i<4;i++){
      var w=(i-st.dealer+4)%4,d=w===0,p=RB.P[i],side=root.querySelector('#wi-'+i).children;
      side[0].textContent=RII_LET[w];side[1].textContent=KJ[w];side[2].textContent=i+1;
      for(var c=0;c<side.length;c++)side[c].classList.toggle('dealer',d);
      riiName(p.name,gname(i).toUpperCase());
      var on=st.decl.indexOf(i)>=0;
      p.r.classList.toggle('on',on);p.r.setAttribute('aria-pressed',String(on));p.r.setAttribute('aria-label','Riichi '+gname(i));
      p.r.setAttribute('tabindex',st.tap?'0':'-1');
      p.rg.setAttribute('class','gem-g gem-'+(allEven?0:pl[i]+1));p.rank.textContent=allEven?'=':RII_RANK[pl[i]];
      p.pts.textContent=riiFmt(st.pts[i]);
      p.opp.textContent=riiSgn(st.pts[i]-st.pts[(i+2)%4]);
      p.left.textContent=riiSgn(st.pts[i]-st.pts[(i+3)%4]);
      p.right.textContent=riiSgn(st.pts[i]-st.pts[(i+1)%4]);
      p.hb.style.display=d?'':'none';p.hbn.textContent='\u00d7'+st.honba;
      p.rs.style.display=d?'':'none';p.rsn.textContent='\u00d7'+st.sticks;
      p.rnd.style.display=d?'':'none';p.rnd.textContent=st.done?'':'ESWN'.charAt(st.wind)+(st.round%4+1);
    }
  }
  // the turn of the board is kept on this phone (not with the game): each phone lies on the table its own way
  function riiRotGet(){try{return (+localStorage.getItem('tbt-rb-rot')||0)%360;}catch(e){return RB?RB.rot||0:0;}}
  function riiRotApply(){var r=riiRotGet();RB.rot=r;RB.root.style.transform=r?'rotate('+r+'deg)':'';}
  function riiRotate(){var r=(riiRotGet()+90)%360;try{localStorage.setItem('tbt-rb-rot',String(r));}catch(e){}RB.rot=r;RB.root.style.transform=r?'rotate('+r+'deg)':'';}
  // full screen: the browser's own when it allows it, otherwise the board covers the page
  function riiFull(on){
    var w=RB.el,bt=w.querySelector('[data-rb="full"]');
    w.classList.toggle('full',on);document.documentElement.classList.toggle('rbfull-on',on);
    bt.setAttribute('aria-pressed',String(on));bt.querySelector('span').textContent=on?'Exit':'Full screen';
    if(on){RB.native=false;try{if(w.requestFullscreen)w.requestFullscreen().then(function(){RB.native=true;},function(){});}catch(e){}}
    else{var nat=RB.native;RB.native=false;try{if(nat&&document.fullscreenElement&&document.exitFullscreen)document.exitFullscreen();}catch(e){}}
  }
  function riiCanTap(){return !(VIEW_ONLY||game.lockedAt);}
  // a tap on a RIICHI bar: the call goes on the hand being played now (it shows in the Record hand form too)
  function riiTapBoard(i){
    if(!riiCanTap())return;
    var rp=replay(game.events,modeConfig());if(rp.done)return;
    if(!riiLive()){resetForm();}
    riiToggleForm(i);renderGame();
  }
  function riiToggleForm(i){
    var x=f.riichi.indexOf(i);
    if(x>=0)f.riichi.splice(x,1);else f.riichi.push(i);
    if(f.kind==='draw'&&x<0&&f.tenpai.indexOf(i)<0)f.tenpai.push(i);   // a player in riichi is in tenpai
    if(riiLive()){game.riichiNow=f.riichi.slice().sort();saveGame();}
  }
  function riiStatus(rp,tot){
    var b=riiBoard(),live=riiLive(),now=live&&!rp.done?f.riichi:[];
    var pts=tot.map(function(v,i){return v-(now.indexOf(i)>=0?1000:0);}),sticks=rp.deposits+now.length;
    var top=rp.done
      ?'<div class="stop"><span class="wtile han">\u7D42</span><div><b>Game finished</b><div class="sub">The last hand is done. Undo or edit a hand if something is off.'+(rp.deposits?' '+rp.deposits+' riichi stick'+(rp.deposits>1?'s stay':' stays')+' on the table.':'')+'</div></div></div>'
      :'<div class="stop"><span class="wtile han" data-w="'+rp.wind+'">'+ROUNDS[rp.wind].h+'</span><div><b>'+ROUNDS[rp.wind].en+' '+(rp.round%4+1)+'</b><div class="sub">Dealer: '+esc(gname(rp.dealer))+' \u00b7 '+rp.honba+' honba \u00b7 '+sticks+' riichi stick'+(sticks===1?'':'s')+' on the table</div></div></div>';
    var fin='';
    if(rp.done){
      var RO=modeConfig().riichi,rows=TBTRules.riichiFinal(tot,rp.chombo,RO.start).slice().sort(function(a,c){return a.place-c.place||c.total-a.total;}),oka=RO.start===25000;
      fin='<div class="rfin"><table><tr><th>#</th><th>Player</th><th>Points</th><th>Uma</th>'+(oka?'<th>Oka</th>':'')+'<th>Chombo</th><th>Score</th></tr>'
        +rows.map(function(r){return '<tr><td>'+RII_RANK[r.place]+'</td><td>'+esc(gname(r.i))+'</td><td>'+riiFmt(tot[r.i])+'</td><td>'+riiHsc(r.uma)+'</td>'+(oka?'<td>'+(r.oka?riiHsc(r.oka):'')+'</td>':'')+'<td>'+(r.chombo?riiHsc(r.chombo):'')+'</td><td><b class="'+(r.total>0?'pos':r.total<0?'neg':'')+'">'+riiHsc(r.total)+'</b></td></tr>';}).join('')
        +'</table><p class="hint" style="margin-top:8px">Score = (points \u2212 30.000) / 1.000 + uma'+(oka?' + oka':'')+' \u2212 30 per chombo. Players level share their uma.</p></div>';
    }
    var gs=$('gstatus');
    if(b.el.parentNode!==gs||!$('rbTop')){gs.innerHTML='<div id="rbTop"></div><div id="rbFin"></div>';gs.insertBefore(b.el,$('rbFin'));}
    $('rbTop').innerHTML=top;$('rbFin').innerHTML=fin;
    b.el.querySelector('.rbinfo').innerHTML=rp.done?'<b>Game finished</b>':'<b>'+ROUNDS[rp.wind].en+' '+(rp.round%4+1)+'</b><span>'+rp.honba+' honba \u00b7 '+sticks+' riichi stick'+(sticks===1?'':'s')+'</span>';
    riiBoardRender({pts:pts,dealer:rp.dealer,wind:rp.wind,round:rp.round||0,done:rp.done,honba:rp.honba,sticks:sticks,decl:now,tap:riiCanTap()&&!rp.done});
  }
  function riiChips(a,items,cur){return '<div class="chips">'+items.map(function(x){return '<button type="button" class="chip" data-a="'+a+'" data-v="'+x[0]+'" aria-pressed="'+(cur(x[0])?'true':'false')+'"'+(x[2]?' disabled':'')+'>'+x[1]+'</button>';}).join('')+'</div>';}

  /* ---------- Riichi: Pick Yaku (WRC 2025) ----------
     h: han closed, o: han open (0 = closed hand only), y: yakuman, by: 'tsumo' | 'ron' only, d: 'dealer' | 'other' only.
     Not counted together (EX): pairs that cannot both be in one hand. A yakuman stands alone: the other yaku and dora don't count. */
  var YAKU=[
    {id:'riichi',r:'Riichi',e:'Ready hand',h:1,o:0,g:1},{id:'dbl',r:'Double Riichi',e:'Riichi on the first turn',h:2,o:0,g:1},
    {id:'ippatsu',r:'Ippatsu',e:'Win within one turn of riichi',h:1,o:0,g:1},{id:'tsumo',r:'Menzen Tsumo',e:'Self-draw, closed hand',h:1,o:0,by:'tsumo',g:1},
    {id:'pinfu',r:'Pinfu',e:'All sequences, no fu',h:1,o:0,g:1},{id:'iipeikou',r:'Iipeikou',e:'Pure double sequence',h:1,o:0,g:1},
    {id:'tanyao',r:'Tanyao',e:'All simples',h:1,o:1,g:1},
    {id:'haku',r:'Haku',e:'White dragon set',h:1,o:1,g:1},{id:'hatsu',r:'Hatsu',e:'Green dragon set',h:1,o:1,g:1},{id:'chun',r:'Chun',e:'Red dragon set',h:1,o:1,g:1},
    {id:'seat',r:'Jikaze',e:'Seat wind set',h:1,o:1,g:1},{id:'round',r:'Bakaze',e:'Round wind set',h:1,o:1,g:1},
    {id:'haitei',r:'Haitei',e:'Win on the last draw',h:1,o:1,by:'tsumo',g:1},{id:'houtei',r:'Houtei',e:'Win on the last discard',h:1,o:1,by:'ron',g:1},
    {id:'rinshan',r:'Rinshan Kaihou',e:'Win on a kan replacement',h:1,o:1,by:'tsumo',g:1},{id:'chankan',r:'Chankan',e:'Robbing a kan',h:1,o:1,by:'ron',g:1},
    {id:'chiitoi',r:'Chiitoitsu',e:'Seven pairs',h:2,o:0,g:2},{id:'sanshoku',r:'Sanshoku Doujun',e:'Mixed triple sequence',h:2,o:1,g:2},
    {id:'ittsu',r:'Ikkitsuukan',e:'Pure straight',h:2,o:1,g:2},{id:'chanta',r:'Chanta',e:'Terminal or honour in every set',h:2,o:1,g:2},
    {id:'toitoi',r:'Toitoi',e:'All triplets',h:2,o:2,g:2},{id:'sanankou',r:'Sanankou',e:'Three concealed triplets',h:2,o:2,g:2},
    {id:'doukou',r:'Sanshoku Doukou',e:'Triple triplets',h:2,o:2,g:2},{id:'sankantsu',r:'Sankantsu',e:'Three kans',h:2,o:2,g:2},
    {id:'shousangen',r:'Shousangen',e:'Little three dragons',h:2,o:2,g:2},{id:'honroutou',r:'Honroutou',e:'All terminals and honours',h:2,o:2,g:2},
    {id:'ryanpeikou',r:'Ryanpeikou',e:'Twice pure double sequence',h:3,o:0,g:3},{id:'junchan',r:'Junchan',e:'Terminal in every set',h:3,o:2,g:3},
    {id:'honitsu',r:'Honitsu',e:'Half flush',h:3,o:2,g:3},{id:'chinitsu',r:'Chinitsu',e:'Full flush',h:6,o:5,g:6},
    {id:'renhou',r:'Renhou',e:'Win on a discard before your first draw',h:5,o:0,by:'ron',d:'other',g:5},
    {id:'kokushi',r:'Kokushi Musou',e:'Thirteen orphans',y:1,o:0,g:13},{id:'suuankou',r:'Suuankou',e:'Four concealed triplets',y:1,o:0,g:13},
    {id:'daisangen',r:'Daisangen',e:'Big three dragons',y:1,o:1,g:13},{id:'shousuushii',r:'Shousuushii',e:'Little four winds',y:1,o:1,g:13},
    {id:'daisuushii',r:'Daisuushii',e:'Big four winds',y:1,o:1,g:13},{id:'tsuuiisou',r:'Tsuuiisou',e:'All honours',y:1,o:1,g:13},
    {id:'chinroutou',r:'Chinroutou',e:'All terminals',y:1,o:1,g:13},{id:'ryuuiisou',r:'Ryuuiisou',e:'All green',y:1,o:1,g:13},
    {id:'chuuren',r:'Chuuren Poutou',e:'Nine gates',y:1,o:0,g:13},{id:'suukantsu',r:'Suukantsu',e:'Four kans',y:1,o:1,g:13},
    {id:'tenhou',r:'Tenhou',e:'Dealer wins on the first draw',y:1,o:0,by:'tsumo',d:'dealer',g:13},{id:'chiihou',r:'Chiihou',e:'Win on your first draw',y:1,o:0,by:'tsumo',d:'other',g:13}
  ];
  var YK={};YAKU.forEach(function(y){YK[y.id]=y;});
  var YK_EX=(function(){
    var L=[['riichi','dbl'],['iipeikou','ryanpeikou'],['chanta','junchan'],['chanta','honroutou'],['junchan','honroutou'],['honitsu','chinitsu'],['rinshan','haitei'],['chankan','houtei'],
      ['sanshoku','ittsu'],['sanshoku','doukou'],['sanshoku','toitoi'],['sanshoku','ryanpeikou'],['sanshoku','sanankou'],['ittsu','toitoi'],['ittsu','chanta'],['ittsu','junchan'],['ittsu','tanyao'],['ittsu','honroutou'],['ittsu','ryanpeikou'],['ittsu','doukou'],['ittsu','sanankou'],
      ['tanyao','chanta'],['tanyao','junchan'],['tanyao','honroutou'],['tanyao','honitsu'],['tanyao','shousangen'],['toitoi','iipeikou'],['toitoi','ryanpeikou'],['toitoi','pinfu'],
      ['doukou','iipeikou'],['doukou','ryanpeikou'],['doukou','pinfu'],['sanankou','pinfu'],['sanankou','ryanpeikou'],['sanankou','iipeikou'],['sankantsu','pinfu'],['sankantsu','iipeikou'],['sankantsu','ryanpeikou'],['sankantsu','sanshoku'],['sankantsu','ittsu'],
      ['pinfu','shousangen'],['pinfu','honroutou'],['pinfu','rinshan'],['honroutou','iipeikou'],['honroutou','ryanpeikou'],['honroutou','chinitsu'],['chinitsu','shousangen'],['chinitsu','chanta'],['junchan','shousangen'],
      ['renhou','riichi'],['renhou','dbl'],['renhou','ippatsu'],['renhou','houtei'],['renhou','chankan'],['daisuushii','shousuushii'],['tsuuiisou','chinroutou']];
    var honor=['haku','hatsu','chun','seat','round'];
    honor.forEach(function(h){['pinfu','tanyao','junchan','chinitsu','chiitoi'].forEach(function(x){L.push([h,x]);});});
    ['pinfu','iipeikou','ryanpeikou','sanshoku','ittsu','chanta','junchan','toitoi','sanankou','doukou','sankantsu','shousangen','rinshan','chankan'].forEach(function(x){L.push(['chiitoi',x]);});
    YAKU.forEach(function(a){if(a.id!=='kokushi'&&a.y&&a.id!=='tenhou'&&a.id!=='chiihou')L.push(['kokushi',a.id]);});
    var m={};L.forEach(function(x){(m[x[0]]=m[x[0]]||{})[x[1]]=1;(m[x[1]]=m[x[1]]||{})[x[0]]=1;});return m;
  })();
  var RII_WINDS=['East','South','West','North'];
  // c: {by, open, dealer (the winner deals), seat, round, riichi (the winner declared it), akaOn}
  function ykWhyOff(id,sel,c){
    var y=YK[id];
    if(c.open&&!y.o&&!y.y)return 'closed hand only';
    if(c.open&&y.y&&!y.o)return 'closed hand only';
    if(y.by&&y.by!==c.by)return y.by==='tsumo'?'tsumo only':'ron only';
    if(y.d==='dealer'&&!c.dealer)return 'dealer only';
    if(y.d==='other'&&c.dealer)return 'not for the dealer';
    if((id==='riichi'||id==='dbl')&&!c.riichi)return 'the winner did not declare riichi';
    if(id==='ippatsu'&&!(sel.riichi||sel.dbl))return 'needs riichi';
    for(var k in sel)if(sel[k]&&YK_EX[id]&&YK_EX[id][k])return 'not with '+YK[k].r;
    return '';
  }
  function ykLabel(id,c){var y=YK[id];return id==='seat'?y.r+' ('+RII_WINDS[c.seat]+')':id==='round'?y.r+' ('+RII_WINDS[c.round]+')':y.r;}
  // the hand's value from the picks: han (or yakuman), the yaku counted, and the fu fixed by the shape (pinfu, seven pairs)
  function ykEval(P,c){
    var sel={},list=[],yk=0,han=0,dora=(+P.dora||0)+(c.riichi?(+P.ura||0):0)+(c.akaOn?(+P.aka||0):0);
    Object.keys(P.sel||{}).forEach(function(id){if(P.sel[id]&&YK[id])sel[id]=1;});
    // drop what this hand no longer allows (a pick made before Ron became Tsumo, for example), in a fixed order
    YAKU.forEach(function(y){if(sel[y.id]){delete sel[y.id];if(!ykWhyOff(y.id,sel,c))sel[y.id]=1;}});
    YAKU.forEach(function(y){if(sel[y.id]&&y.y)yk++;});
    if(yk){YAKU.forEach(function(y){if(sel[y.id]&&y.y)list.push({label:y.r,p:'yakuman',id:y.id});});}
    else{
      var ren=!!sel.renhou,other=0;
      YAKU.forEach(function(y){if(sel[y.id]&&!y.y&&y.id!=='renhou'){var v=c.open?y.o:y.h;other+=v;list.push({label:y.r,p:v,id:y.id});}});
      han=other+(other?dora:0);
      if(ren&&5>han){list=[{label:'Renhou',p:'mangan',id:'renhou'}];han=5;}   // renhou is a mangan; it does not add to the other yaku (WRC 2025)
    }
    var fu=null;
    if(!yk&&han<5){if(sel.chiitoi)fu=25;else if(sel.pinfu)fu=c.by==='tsumo'?20:30;else if(P.tfu)fu=P.tfu;}
    var n=list.length;
    return {sel:sel,list:list,yk:yk,han:Math.min(13,han),rawHan:han,dora:yk?0:dora,fu:fu,ok:n>0,doraParts:{dora:+P.dora||0,ura:c.riichi?(+P.ura||0):0,aka:c.akaOn?(+P.aka||0):0}};
  }
  function ykDoraText(R){var d=R.doraParts,t=[];if(d.dora)t.push('Dora '+d.dora);if(d.ura)t.push('Ura '+d.ura);if(d.aka)t.push('Aka '+d.aka);return t.join(', ');}
  // the context of the winner in the hand the form is about
  function ykCtx(w){
    return {by:f.kind==='zimo'?'tsumo':'ron',open:false,dealer:w===typedDealer,seat:curWind[w],round:curRoundWind,riichi:f.riichi.indexOf(w)>=0,akaOn:!!modeConfig().riichi.aka};
  }
  // keeps f.hf in step with the picked yaku (called on every render of the form)
  function ykSync(w){
    var P=f.patterns[w];if(!P||!P.yaku)return null;
    var c=ykCtx(w);c.open=!!P.yaku.open&&!c.riichi;P.yaku.open=c.open;
    var R=ykEval(P.yaku,c);P.yaku.sel=R.sel;
    P.counted=R.list.map(function(x){return {label:x.label,p:x.p};});P.dora=ykDoraText(R);P.total=R.yk?13*R.yk:R.han;
    f.hf.yk=R.yk;f.hf.han=R.yk?0:R.han;if(R.fu)f.hf.fu=R.fu;if(!R.yk)f.hf.pao=-1;
    return R;
  }
  var YKM=null;   // the open Pick Yaku: {w, P (a working copy), c}
  function ykOpen(w,fromTiles){
    var c=ykCtx(w),old=f.patterns[w]&&f.patterns[w].yaku;
    var P=old&&!fromTiles?JSON.parse(JSON.stringify(old)):{sel:{},open:false,dora:0,ura:0,aka:0};
    if(!fromTiles&&old&&f.patterns[w].tiles){delete P.tfu;}
    if(fromTiles){var rk=fromTiles.rii;rk.yaku.forEach(function(id){P.sel[id]=1;});P.open=rk.open;P.dora=rk.dora;P.ura=rk.ura;P.aka=rk.aka;P.tfu=rk.fu;P.wait=rk.wait;
      if(old)['ippatsu','dbl','haitei','houtei','rinshan','chankan','tenhou','chiihou','renhou'].forEach(function(id){if(old.sel&&old.sel[id])P.sel[id]=1;});}
    if(c.riichi&&!P.sel.riichi&&!P.sel.dbl)P.sel.riichi=1;
    YKM={w:w,P:P,tiles:fromTiles?fromTiles.tiles:(f.patterns[w]&&f.patterns[w].tiles&&old&&old.tfu?f.patterns[w].tiles:null),back:fromTiles&&fromTiles.back};ykRender();$('riiYkModal').hidden=false;document.documentElement.classList.add('rbfull-on');
  }
  function ykClose(){$('riiYkModal').hidden=true;YKM=null;document.documentElement.classList.remove('rbfull-on');}
  function ykRender(){
    var w=YKM.w,P=YKM.P,c=ykCtx(w);c.open=!!P.open&&!c.riichi;P.open=c.open;
    var R=ykEval(P,c),sel=R.sel,h='';
    $('ykTitle').textContent='Pick yaku: '+gname(w);
    h+='<div class="seg" style="margin-top:4px">'+[[0,'Closed hand'],[1,'Open hand (called)']].map(function(x){return '<button type="button" class="btn" data-yk="open" data-v="'+x[0]+'" aria-pressed="'+((+c.open)===x[0])+'"'+(x[0]&&c.riichi?' disabled':'')+'>'+x[1]+'</button>';}).join('')+'</div>';
    h+='<p class="hint" style="margin-top:6px">'+(c.by==='tsumo'?'Tsumo':'Ron')+' · seat wind '+RII_WINDS[c.seat]+' · round wind '+RII_WINDS[c.round]+(c.dealer?' · dealer':'')+(c.riichi?' · in riichi':'')+'</p>';
    [[1,'1 han'],[2,'2 han'],[3,'3 han'],[6,'6 han'],[5,'Mangan'],[13,'Yakuman']].forEach(function(G){
      var ys=YAKU.filter(function(y){return y.g===G[0];});
      h+='<div class="yk-g">'+G[1]+'</div><div class="yk-grid">';
      ys.forEach(function(y){
        var on=!!sel[y.id],rest={};for(var k in sel)if(k!==y.id)rest[k]=1;
        var why=on?'':ykWhyOff(y.id,rest,c),val=y.y?'':(y.id==='renhou'?'':(c.open&&y.o!==y.h&&y.o?y.o+' open':String(c.open?y.o:y.h)));
        h+='<button type="button" class="yk" data-yk="t" data-v="'+y.id+'" aria-pressed="'+on+'"'+(why?' disabled title="'+esc(why)+'"':'')+'><b>'+esc(ykLabel(y.id,c))+'</b><small>'+esc(y.e)+'</small><span class="h">'+val+'</span></button>';
      });
      h+='</div>';
    });
    h+='<div class="yk-g">Dora</div><div class="yk-cnt">'+[['dora','Dora',true],['ura','Ura dora',c.riichi],['aka','Aka dora',c.akaOn]].filter(function(x){return x[2];}).map(function(x){
      return '<div class="yk-c"><span>'+x[1]+'</span><button type="button" data-yk="dn" data-v="'+x[0]+'" aria-label="One less '+x[1]+'">−</button><b>'+(+P[x[0]]||0)+'</b><button type="button" data-yk="up" data-v="'+x[0]+'" aria-label="One more '+x[1]+'">+</button></div>';}).join('')+'</div>';
    h+='<p class="hint" style="margin-top:8px">Dora count only with at least one yaku. A yakuman stands alone: other yaku and dora don’t add to it.</p>';
    $('ykBody').innerHTML=h;
    var lim=R.yk?TBTRules.riichiLimit(0,0,R.yk):TBTRules.riichiLimit(R.han,R.fu||30,0);
    var sum=!R.ok?'Pick at least one yaku. Dora alone don’t make a winning hand.':R.yk?'<b>'+esc(lim)+'</b>':'<b>'+R.han+' han</b>'+(R.dora?' (with '+R.dora+' dora)':'')+(lim?' · '+esc(lim):'')+(R.fu?' · '+R.fu+' fu':R.han<5?' · fu picked after':'');
    $('ykFoot').innerHTML='<div class="yk-sum"><div class="t">'+sum+'</div>'+(YKM.back?'<button type="button" class="btn" data-yk="close" data-v="back">Back to tiles</button>':'<button type="button" class="btn" data-yk="close">Cancel</button>')+'<button type="button" class="btn primary" data-yk="use"'+(R.ok?'':' disabled')+'>Use</button></div>';
  }
  $('riiYkModal').addEventListener('click',function(e){
    if(!YKM)return;
    if(e.target===$('riiYkModal')){ykClose();return;}
    var b=e.target.closest?e.target.closest('[data-yk]'):null;if(!b)return;
    var a=b.dataset.yk,v=b.dataset.v,P=YKM.P;
    if(a==='close'){var bk=YKM.back;ykClose();if(bk&&b.dataset.v==='back')bk();return;}
    if(a==='use'){
      var w=YKM.w,tl=YKM.tiles;if(!tl)delete P.tfu;f.patterns[w]={yaku:P};if(tl)f.patterns[w].tiles=tl;delete f.tiles[w];ykSync(w);ykClose();renderGame();return;
    }
    if(a==='open')P.open=v==='1';
    else if(a==='t'){if(P.sel[v])delete P.sel[v];else P.sel[v]=1;}
    else if(a==='up')P[v]=Math.min(v==='aka'?3:20,(+P[v]||0)+1);
    else if(a==='dn')P[v]=Math.max(0,(+P[v]||0)-1);
    ykRender();
  });
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&YKM)ykClose();});
  function riiHanFu(w){
    var R=ykSync(w),H=f.hf,mode=R?'yaku':'hf';
    if(mode==='yaku'&&f.patterns[w].tiles)mode='yaku';
    var h='<div class="lbl">Hand value</div><div class="chips" style="margin-bottom:10px"><button type="button" class="chip" data-a="rmode" data-p="'+w+'" aria-pressed="'+(mode==='hf')+'">Han &amp; Fu</button><button type="button" class="chip" data-a="rpick" data-p="'+w+'" aria-pressed="'+(mode==='yaku'&&!f.patterns[w].tiles)+'">Pick Yaku</button><button type="button" class="chip" data-a="tilepick" data-p="'+w+'" aria-pressed="'+(mode==='yaku'&&!!f.patterns[w].tiles)+'">Pick Tiles</button></div>';
    if(R){
      h+='<p class="hint" style="margin-top:0">Yaku: '+R.list.map(function(x){return esc(x.label)+' '+(typeof x.p==='number'?'+'+x.p:x.p);}).join(', ')+(R.dora?' \u00b7 '+esc(ykDoraText(R)):'')+'</p>';
      h+='<p class="hint" style="margin-top:4px"><b>'+(R.yk?esc(TBTRules.riichiLimit(0,0,R.yk)):R.han+' han')+'</b>'+(R.fu?' \u00b7 '+R.fu+' fu ('+(R.sel.chiitoi?'Chiitoitsu':R.sel.pinfu?'Pinfu':'from the tiles')+')':'')+'</p>';
      if(!R.yk&&R.han<5&&!R.fu)h+='<div class="lbl">Fu</div>'+riiChips('rfu',RII_FU.map(function(v){return [v,String(v)];}),function(v){return H.fu===v;});
      if(R.yk)h+=riiPao(w);
      return h;
    }
    var fuOn=!H.yk&&H.han>0&&H.han<5;h+='<div class="lbl">Han</div><div class="pts">';
    for(var n=1;n<=13;n++)h+='<button type="button" class="chip pt" data-a="rhan" data-v="'+n+'" aria-pressed="'+(!H.yk&&H.han===n)+'">'+(n===13?'13+':n)+'</button>';
    h+='</div><div class="lbl">Fu</div>'+riiChips('rfu',RII_FU.map(function(v){return [v,String(v),!fuOn];}),function(v){return fuOn&&H.fu===v;});
    if(!H.yk&&H.han>=5)h+='<p class="hint" style="margin-top:6px">5 han and up: the fu don\u2019t matter.</p>';
    h+='<div class="lbl">Yakuman</div>'+riiChips('ryk',[[0,'None'],[1,'Yakuman'],[2,'2\u00d7'],[3,'3\u00d7']],function(v){return H.yk===v;});
    if(H.yk)h+=riiPao(w);
    if(!H.yk&&H.han===1&&H.fu===20&&f.kind==='hu')h+='<div class="rnote">1 han 20 fu can\u2019t be won by ron. Check the fu.</div>';
    if(!H.yk&&H.fu===25&&H.han===1)h+='<div class="rnote">Seven Pairs (25 fu) has at least 2 han.</div>';
    return h;
  }
  function riiPao(w){var H=f.hf;return '<div class="lbl">Liability (pao)</div>'+riiChips('rpao',[[-1,'None']].concat(othersOf(w).map(function(i){return [i,esc(gname(i))];})),function(v){return H.pao===v;})
    +'<p class="hint" style="margin-top:6px">Only for Big Dragons, Big Winds or Four Quads: the player who fed the last set. It covers one yakuman of the hand.</p>';}
  function riiFormHtml(){
    var k=f.kind,h='';
    if(!k)return h;
    if(k!=='chombo')h+='<div class="lbl">Riichi declared in this hand</div>'+playerChips('rii',f.riichi,null,true)+(riiLive()?'<p class="hint" style="margin-top:6px">The RIICHI bars on the board do the same.</p>':'');
    if(k==='hu'){
      h+='<div class="lbl">Winner (if more than one called ron, tap each)</div>'+playerChips('ronc',f.winners,null,true);
      if(f.winners.length){
        h+='<div class="lbl">Discarded by</div>'+playerChips('disc',f.disc,[0,1,2,3].filter(function(i){return f.winners.indexOf(i)<0;}));
        var rw=riiRonWinner();
        if(rw>=0){
          if(f.winners.length>1)h+='<div class="rnote">'+esc(gname(rw))+' wins: nearest after '+esc(gname(f.disc))+' in turn order (head bump). The other call doesn\u2019t count.</div>';
          h+=riiHanFu(rw);
        }
      }
    }else if(k==='zimo'){
      h+='<div class="lbl">Winner</div>'+playerChips('win',f.winner);
      if(f.winner>=0)h+=riiHanFu(f.winner);
    }else if(k==='draw'){
      h+='<div class="lbl">Players in tenpai (none, or tap each one)</div>'+playerChips('tp',f.tenpai,null,true);
      h+='<p class="hint" style="margin-top:6px">Noten players pay 3.000 between them to the tenpai players. The dealer stays when in tenpai. Honba +1, riichi sticks stay on the table.</p>';
      if(f.riichi.some(function(i){return f.tenpai.indexOf(i)<0;}))h+='<div class="rnote">A player in riichi is marked noten: that is a chombo. Record it with Chombo instead.</div>';
    }else if(k==='chombo'){
      h+='<div class="lbl">Who made the chombo?</div>'+playerChips('who',f.who);
      h+='<p class="hint" style="margin-top:6px">The hand is re-dealt: riichi sticks of this hand go back, the dealer and honba stay. The points don\u2019t change; the player gets \u221230 on the hanchan score at the end.</p>';
    }
    return h;
  }
  function riiSetup(){
    var R=game.riichi,fz=setupFrozen();
    function ch(id,key,items){$(id).innerHTML=items.map(function(x){return '<button type="button" class="chip" data-ro="'+key+'" data-v="'+x[0]+'" aria-pressed="'+(String(R[key])===String(x[0]))+'"'+(fz?' disabled':'')+'>'+x[1]+'</button>';}).join('');}
    ch('grStart','start',[[30000,'30.000 (WRC, no oka)'],[25000,'25.000 (return 30.000, oka +20)']]);
    ch('grLen','len',[['south','East-South'],['east','East only']]);
    ch('grAka','aka',[[false,'Off (WRC)'],[true,'On']]);
  }
  $('griichi').addEventListener('click',function(e){
    var b=e.target.closest?e.target.closest('[data-ro]'):null;if(!b||setupFrozen()||VIEW_ONLY||game.lockedAt)return;
    var k=b.dataset.ro,v=b.dataset.v;
    game.riichi[k]=k==='start'?+v:k==='aka'?v==='true':v;
    saveGame();syncGameMode();renderGame();
  });
  function plainNum(n){return trimNum(n).replace('-','\u2212');}
  function patternsReadout(patterns){
    if(!patterns)return '';
    var keys=Object.keys(patterns),multi=keys.length>1,lines=[];
    keys.forEach(function(k){
      var pk=patterns[k];
      if(!pk||!pk.counted||!pk.counted.length)return;
      var list=pk.counted.map(function(it){return esc(patName(it.label))+' +'+it.p;}).join(', ');
      if(pk.yaku){lines.push('Yaku: '+pk.counted.map(function(it){return esc(it.label)+(typeof it.p==='number'?' +'+it.p:' ('+it.p+')');}).join(', ')+(pk.dora?' \u00b7 '+esc(pk.dora):''));return;}
      lines.push(multi?('Patterns, '+esc(gname(+k))+': '+list):('Patterns: '+list));
    });
    return lines.map(function(l){return '<p class="hint" style="margin-top:6px">'+l+'</p>';}).join('');
  }

  var delArm=-1,delTimer=null;
  $('gentry').addEventListener('click',function(e){
    if(VIEW_ONLY||game.lockedAt)return;
    var b=e.target.closest?e.target.closest('[data-a]'):null;if(!b)return;
    var a=b.dataset.a,v=b.dataset.v;
    if(a==='ptsinput')return;   // a typed field, not a button: clicking it just focuses it
    if(a==='kind'){
      // changing what happened keeps who and what was already picked: the winner (or the one declaring a penalty), the discarder,
      // and the picks. Picked tiles stay as they are and are recounted when Pick Tiles is opened (Hu or Zi Mo changes some patterns).
      var ei=editIdx,ii=insIdx,old=f,ws=old.kind==='double'||old.kind==='triple'?old.winners.slice():(old.winner>=0?[old.winner]:old.who>=0?[old.who]:[]);
      resetForm();editIdx=ei;insIdx=ii;f.kind=v;f.quads=old.quads||{};f.pen=old.pen||{};
      if(old.kind&&old.kind!==v){
        if(v==='hu'||v==='zimo'){if(ws.length===1)f.winner=ws[0];if(v==='hu'&&old.disc>=0&&old.disc!==f.winner)f.disc=old.disc;}
        else if(v==='double'||v==='triple'){if(old.disc>=0)f.disc=old.disc;else if(old.kind==='hu')f.disc=-1;if(v==='double')f.winners=ws.filter(function(w){return w!==f.disc;}).slice(0,2);}
        else if(v==='invalid'||v==='false'){if(ws.length===1)f.who=ws[0];}
        var keep=v==='hu'||v==='zimo'?(f.winner>=0?[f.winner]:[]):v==='double'?f.winners:v==='triple'&&f.disc>=0?othersOf(f.disc):[];
        keep.forEach(function(w){
          if(old.tiles[w]){f.tiles[w]=old.tiles[w];f.carry={to:w,from:w};}
          else{if(old.patterns[w])f.patterns[w]=old.patterns[w];if(old.pts[w]!==undefined)f.pts[w]=old.pts[w];}
        });
      }
      if(isRii()){   // riichi keeps the riichi calls, the han and fu, and who won when switching between Ron and Tsumo
        f.riichi=old.riichi.slice();f.hf=old.hf;f.patterns=old.patterns;
        if(v==='hu'){f.winners=old.kind==='zimo'&&old.winner>=0?[old.winner]:old.kind==='hu'?old.winners.slice():[];f.disc=old.kind==='hu'?old.disc:-1;}
        if(v==='zimo'&&old.kind==='hu'){f.winner=old.winners.length===1?old.winners[0]:-1;}
        if(v==='draw')f.tenpai=f.riichi.slice();
        if(v==='chombo'&&old.who>=0)f.who=old.who;
      }
    }
    else if(a==='win'){var ow=f.winner;f.winner=+v;if(f.disc===f.winner)f.disc=-1;carryPicks(ow,f.winner);}
    else if(a==='disc'){f.disc=+v;if(f.winner===f.disc)f.winner=-1;f.winners=f.winners.filter(function(x){return x!==f.disc;});}
    else if(a==='winm'){
      var pv=+v,ix=f.winners.indexOf(pv);
      if(ix>=0)f.winners.splice(ix,1);else if(f.winners.length<2)f.winners.push(pv);
    }
    else if(a==='pts'){f.pts[+b.dataset.p]=+v;}
    else if(a==='rii'){riiToggleForm(+v);}
    else if(a==='ronc'){var rc=+v,ri=f.winners.indexOf(rc);if(ri>=0)f.winners.splice(ri,1);else f.winners.push(rc);if(f.winners.indexOf(f.disc)>=0)f.disc=-1;f.hf.pao=-1;}
    else if(a==='rhan'){f.hf.han=+v;f.hf.yk=0;f.hf.pao=-1;}
    else if(a==='rmode'){var rp0=+b.dataset.p;if(f.patterns[rp0]){delete f.patterns[rp0];f.hf.han=0;f.hf.yk=0;f.hf.pao=-1;}}
    else if(a==='rpick'){ykOpen(+b.dataset.p);return;}
    else if(a==='rfu'){f.hf.fu=+v;}
    else if(a==='ryk'){f.hf.yk=+v;if(!f.hf.yk)f.hf.pao=-1;}
    else if(a==='rpao'){f.hf.pao=+v;}
    else if(a==='ptsmode'){
      var ppm=+b.dataset.p;
      if(f.patterns[ppm]||f.tiles[ppm]){delete f.patterns[ppm];delete f.tiles[ppm];delete f.pts[ppm];renderGame();}
      return;
    }
    else if(a==='patpick'){
      var pp=+b.dataset.p;
      var prev=f.patterns[pp]?f.patterns[pp].state:null;
      delete f.pts[pp];
      renderGame();
      if(modeConfig().picker==='hk'){
        sbTiles(function(){window.openHkPatternModal(function(r){f.pts[pp]=r.total;f.patterns[pp]=r;renderGame();},prev,{min:modeConfig().minPoint,full:!!modeConfig().hkFull,by:(f.kind==='zimo'?'zimo':'hu')});});
        return;
      }
      if(modeConfig().picker==='p108'){
        sbTiles(function(){window.openP108PatternModal(function(r){f.pts[pp]=r.total;f.patterns[pp]=r;renderGame();},prev,{min:modeConfig().minPoint,by:(f.kind==='zimo'?'zimo':'hu'),same:curWind[pp]===curRoundWind});});
        return;
      }
      if(modeConfig().picker==='mcr'){
        sbTiles(function(){window.openMcrPatternModal(function(r){f.pts[pp]=r.total;f.patterns[pp]=r;renderGame();},prev,{min:modeConfig().minPoint});});
        return;
      }
      if(window.openPatternPickerModal)window.openPatternPickerModal(function(r){
        f.pts[pp]=r.total;
        f.patterns[pp]=r;
        renderGame();
      },prev,{min:modeConfig().minPoint});
      return;
    }
    else if(a==='tilepick'&&isRii()){
      var rtp=+b.dataset.p,rsv=f.patterns[rtp]&&f.patterns[rtp].tiles||null;
      sbTiles(function(){window.openTilePickerModal({rii:true,modeName:(modeConfig().rs&&(modeConfig().rs.short||modeConfig().rs.name))||'',name:gname(rtp),seat:curWind[rtp],prev:curRoundWind,by:(f.kind==='zimo'?'zimo':'hu'),riichi:f.riichi.indexOf(rtp)>=0,akaOn:!!modeConfig().riichi.aka,saved:rsv,taken:new Array(34).fill(0),takenFlowers:[],sharedWin:null},
        function(r){ykOpen(rtp,r);});});
      return;
    }
    else if(a==='tilepick'){
      // the winner's seat wind, the prevailing wind and how the hand was won all come from the game: nothing is asked twice
      var tp=+b.dataset.p;
      if(f.carry&&f.carry.to===tp)f.carry=null;
      var saved=f.tiles[tp]||null,sh=sharedTiles(tp);
      delete f.pts[tp];
      renderGame();
      sbTiles(function(){window.openTilePickerModal({modeName:(modeConfig().rs&&(modeConfig().rs.short||modeConfig().rs.name))||'',name:gname(tp),seat:curWind[tp],prev:curRoundWind,by:(f.kind==='zimo'?'zimo':'hu'),min:modeConfig().minPoint,p8:modeConfig().picker==='p108',mcr:modeConfig().picker==='mcr',hk:modeConfig().picker==='hk',full:!!modeConfig().hkFull,saved:saved,taken:sh.taken,takenFlowers:sh.flowers,sharedWin:sh.win,
        onInvalid:function(){var ei3=editIdx,ii3=insIdx;resetForm();editIdx=ei3;insIdx=ii3;f.kind='invalid';f.who=tp;renderGame();}},function(r){
        f.pts[tp]=r.patterns.total;
        f.patterns[tp]=r.patterns;
        if(r.tiles)f.tiles[tp]=r.tiles;else delete f.tiles[tp];
        if(isP8()&&r.tiles){var kq=[0,0];(r.tiles.m||[]).forEach(function(m){if(m[0]==='k')kq[m[2]?0:1]++;});if(kq[0]||kq[1])f.quads[tp]=kq;}   // Poin 108: the winner's kongs from the tiles go straight into the kong counter
        renderGame();
      });});
      return;
    }
    else if(a==='suggestinvalid'&&isP8()){var w8=f.winner;f.kind='';f.winner=-1;f.disc=-1;f.pts={};f.patterns={};f.tiles={};if(w8>=0)f.pen[w8]=(f.pen[w8]||0)+1;}   // Poin 108: a false win is a penalty, and the game goes on
    else if(a==='suggestinvalid'){var who0=f.winner,ei3=editIdx,ii3=insIdx;resetForm();editIdx=ei3;insIdx=ii3;f.kind='invalid';f.who=who0;}
    else if(a==='pn'){var ps=+b.dataset.p,pv=Math.max(0,Math.min(9,(f.pen[ps]||0)+(+v)));if(pv)f.pen[ps]=pv;else delete f.pen[ps];}
    else if(a==='q'){var qs=+b.dataset.p,qt=+b.dataset.t,qa=(f.quads[qs]||[0,0]).slice();qa[qt]=Math.max(0,Math.min(4-qa[1-qt],qa[qt]+(+v)));if(qa[0]||qa[1])f.quads[qs]=qa;else delete f.quads[qs];}
    else if(a==='who'){f.who=+v;}
    else if(a==='tp'){var tv=+v,tx=f.tenpai.indexOf(tv);if(tx>=0)f.tenpai.splice(tx,1);else f.tenpai.push(tv);}
    else if(a==='cancel'){resetForm();}
    else if(a==='save'){
      var ev=eventFromForm();if(!ev)return;
      if(editIdx>=0)game.events[editIdx]=ev;else if(insIdx>=0)game.events.splice(insIdx,0,ev);else{game.events.push(ev);game.riichiNow=[];}
      resetForm();saveGame();
    }
    renderGame();
  });
  // typed hand points (MCR modes): update the hand on every keystroke without re-drawing the form, so the cursor stays put
  $('gentry').addEventListener('input',function(e){
    if(VIEW_ONLY||game.lockedAt)return;
    var el=e.target;if(!el.matches||!el.matches('[data-a="ptsinput"]'))return;
    var p=+el.dataset.p,v=el.value;
    if(v==='')delete f.pts[p];else f.pts[p]=Math.min(999,Math.max(0,Math.round(num(v))));
    var base=modeConfig().minPoint,low=(v!==''&&f.pts[p]<base),wr=$('ptsWarn');
    if(wr){wr.hidden=!low;if(low)wr.innerHTML=ptsWarnHtml(base);}
    var hkp=$('hkPays');if(hkp)hkp.innerHTML=hkPaysHint(f.pts[p]);
    var ev=eventFromForm(),sp=$('scorePrev');if(sp)sp.innerHTML=scorePrevHtml(ev,typedDealer);
    var sv=$('gentry').querySelector('[data-a="save"]');if(sv)sv.disabled=!ev;
  });
  $('ghist').addEventListener('click',function(e){
    var b=e.target.closest?e.target.closest('[data-a]'):null;if(!b)return;
    var i=+b.dataset.v;
    if(b.dataset.a==='shareHand'){if(window.openShareModal)window.openShareModal(i);return;}
    if(VIEW_ONLY||game.lockedAt)return;
    if(b.dataset.a==='edit'){insIdx=-1;formFromEvent(game.events[i]);editIdx=i;renderGame();$('gentry').scrollIntoView({behavior:'smooth',block:'start'});}
    else if(b.dataset.a==='ins'){resetForm();insIdx=i;f.riichi=[];renderGame();$('gentry').scrollIntoView({behavior:'smooth',block:'start'});}
    else if(b.dataset.a==='del'){
      if(delArm!==i){
        delArm=i;b.textContent='Tap again';
        clearTimeout(delTimer);delTimer=setTimeout(function(){delArm=-1;renderGame();},3000);
        return;
      }
      clearTimeout(delTimer);delArm=-1;
      game.events.splice(i,1);
      if(editIdx>=0||insIdx>=0)resetForm();
      saveGame();renderGame();
    }
  });

  /* setup card */
  // A tournament table that starts later in the game (game.seg, e.g. the West round) with seat rotation on: the players sit by the
  // winds of THAT round, so the fields are shown in its order and named by its winds (East first). Each field still fills its own seat.
  function segFrom(){var rs0=modeConfig().rs||{};return game.seg&&rs0.seat==='host'&&game.seatRotation&&game.seg.from>0&&game.seg.from<4?game.seg.from:0;}
  function buildGameSetup(){
    var box=$('gnames');box.textContent='';var sf=segFrom();
    for(var w=0;w<4;w++){
      (function(w){
        var i=sf?SEAT_ORDER[sf][w]:w;   // the seat that has wind w when the table starts
        var fld=document.createElement('div');fld.className='field';
        var l=document.createElement('label');l.htmlFor='gname'+i;
        var h=document.createElement('span');h.className='han';h.textContent=ROUNDS[w].h;
        l.appendChild(h);l.appendChild(document.createTextNode(ROUNDS[w].en+' seat'));
        var inp=document.createElement('input');inp.id='gname'+i;inp.maxLength=30;inp.autocomplete='off';inp.setAttribute('autocorrect','off');inp.setAttribute('autocapitalize','off');inp.spellcheck=false;inp.placeholder='Player '+(i+1);
        inp.value=game.names[i];
        inp.addEventListener('input',function(){game.names[i]=inp.value;saveGame();renderGame();nameDrop(i);nameStatus(i);});
        inp.addEventListener('focus',function(){nameDrop(i);});
        inp.addEventListener('blur',function(){setTimeout(function(){var dd=$('gndd'+i);if(dd){dd.hidden=true;}nameStatus(i);},150);});
        var wrap=document.createElement('div');wrap.className='nwrap';wrap.appendChild(inp);
        var dd=document.createElement('div');dd.className='ndd';dd.id='gndd'+i;dd.hidden=true;dd.setAttribute('role','listbox');wrap.appendChild(dd);
        var st=document.createElement('div');st.className='nst';st.id='gnst'+i;st.setAttribute('aria-live','polite');
        fld.appendChild(l);fld.appendChild(wrap);fld.appendChild(st);box.appendChild(fld);
        setTimeout(function(){nameStatus(i);},0);
      })(w);
    }
    $('gtitle').value=game.title;$('gdate').value=game.date;
    $('guse').checked=game.useStart;$('gstart').value=game.start;$('gstart').disabled=!game.useStart;
    $('gbkWrap').hidden=!game.useStart;
    $('gbk').checked=!!game.bankrupt;
    $('gbkHint').hidden=!(game.useStart&&game.bankrupt);
    syncGameMode();
  }
  // the base tenpai draw payout, before any multiplier: +3/+2/+1 for one/two/three players in
  // tenpai (the others pay it out between them, -1/-2/-3 the same way)
  function drawWord(cfg){
    var tt=cfg.rs.draw.t,mult=(cfg.rs.draw.byMin?cfg.minPoint:1)*(cfg.deadwall?2:1),g=[0,1,2].map(function(k){return tt[k]*mult;});
    return '+'+g[0]+'/+'+g[1]+'/+'+g[2]+' (others -'+(g[0]/3)+'/-'+g[1]+'/-'+(g[2]*3)+')';
  }
  function modeHint(){
    var cfg=modeConfig(),rs=cfg.rs,u=cfg.unit==='fan'?'fan':'points',t=[];
    if(rs.help)return rs.help;
    if(rs.pay==='riichi')return (rs.short||rs.name)+': record each hand with Ron, Tsumo, Draw or Chombo and its han and fu. Riichi calls are tapped on the board. Kiriage mangan, counted yakuman at 13 han, honba 300, noten payment 3.000, one winner per discard (head bump). The dealer stays after a win or when in tenpai at a draw. No bust and no agari-yame. The game ends after the last hand; the final score is (points \u2212 30.000) / 1.000 plus uma, plus oka with a 25.000 start, \u221230 per chombo.';
    if(rs.picker==='none')t.push((rs.short||rs.name)+': any complete hand wins'+(rs.pay==='flat'?', and every win is worth '+cfg.value(0)+'.':'.'));
    else t.push((rs.short||rs.name)+': '+(rs.entry==='typed'?'type the hand’s '+u+', or use Pick Patterns or Pick Tiles to work them out.':'pick the hand’s points, or use Pick Patterns or Pick Tiles to work them out.'));
    if(rs.picker!=='none')t.push('A hand needs at least '+unitWord(cfg,cfg.minPoint)+' to win'+(rs.flowersMin?' (flower fan count toward it).':rs.picker==='tbt'?'.':' (flowers come on top and do not count toward it).'));
    if(cfg.limit&&rs.pay!=='same'&&rs.pay!=='flat'){var from=Math.max(cfg.minPoint,rs.pay==='table'&&rs.picker==='tbt'?1:cfg.minPoint),pairs=[];for(var n=from;n<=cfg.limit;n++)pairs.push(n+' = '+cfg.value(n));t.push(cap(u)+' pay'+(rs.pay==='double'?', doubling every '+(u==='fan'?'fan':'point'):'')+': '+pairs.join(', ')+(cfg.limit?' ('+cfg.limit+' or more is the limit)':'')+'.');}
    if(cfg.basePoint)t.push('Every hand pays a base of '+cfg.basePoint+' on top of the hand’s points.');
    var hd=rs.hu.disc,ho=rs.hu.others;
    t.push(ho||cfg.basePoint?'On a Hu the discarder pays '+(cfg.basePoint?'the base plus ':'')+(hd===1?'the hand’s value':'×'+hd)+(ho?' and the other two pay ×'+ho:cfg.basePoint?', the other two pay the base':'')+'.':'On a Hu only the discarder pays'+(hd===1?'.':', ×'+hd+'.'));
    t.push('On a Zi Mo each of the other three pays'+(cfg.basePoint?' the base plus the hand’s value':rs.zimo!==1?' ×'+rs.zimo:'')+'.');
    if(rs.dealerMult!==1)t.push('The dealer pays and receives ×'+rs.dealerMult+'.');
    t.push('An invalid win: '+penWord(cfg,'invalid')+'. A false win: '+penWord(cfg,'false')+'.');
    t.push(rs.draw.kind==='tenpai'?'A draw pays tenpai '+drawWord(cfg)+'.':'A draw scores nothing.');
    t.push(cfg.maxStreak===Infinity?'The dealer '+streakWord(cfg)+'.':cfg.maxStreak===1?'The dealer never repeats.':'Dealer streak up to '+cfg.maxStreak+'.');
    if(!rs.multi)t.push('Only the player nearest after the discarder can win off one discard.');
    if(cfg.deadwall)t.push('Non-replenishing deadwall is on, doubling the draw payout again.');
    if(rs.seat==='host')t.push(cfg.seatRotation?'Seat rotation is on: each wind round starts with a different dealer, MCR-style.':'Seat rotation is off: every wind round starts with the East seat.');
    return t.join(' ');
  }
  function cap(x){return x.charAt(0).toUpperCase()+x.slice(1);}
  function syncGameMode(){
    $('gmode').querySelectorAll('.btn[data-k]').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.k===game.mode?'true':'false');});
    $('gmodeHint').textContent=modeHint();
    var rs=rsOf(game.mode),isCustom=!!rs.hostSets,mcr=!rs.start;
    var seatable=rs.seat==='host';
    var fam=modeFamily(game.mode);$('gmode').querySelectorAll('.fam').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.f===fam?'true':'false');});
    $('gmode').querySelectorAll('.sub').forEach(function(g){g.hidden=g.dataset.f!==fam;});
    // MCR modes have no starting score: the controls go away and the options are cleared
    if(mcr&&(game.useStart||game.bankrupt)){game.useStart=false;game.bankrupt=false;$('guse').checked=false;$('gstart').disabled=true;}
    var st=$('guse').closest('.start');if(st)st.style.display=mcr?'none':'';
    $('gmcr').hidden=!rs.baseHost;
    if(rs.baseHost&&document.activeElement!==$('gmcrBase'))$('gmcrBase').value=game.mcrBase;
    if(mcr){$('gbkWrap').hidden=true;$('gbkHint').hidden=true;}
    $('gseatWrap').hidden=!seatable;
    var rii=rs.pay==='riichi';$('griichi').hidden=!rii;if(rii)riiSetup();
    $('seatHint').hidden=!(seatable&&game.seatRotation);
    if(seatable&&game.seatRotation){var sf0=segFrom();$('seatHint').textContent=sf0?'This table starts at the '+ROUNDS[sf0].en+' round: the seats below are named by the winds of the '+ROUNDS[sf0].en+' round. Enter each player where they sit now, East first, then counter-clockwise (South, West, North).':'Seat rotation is on: enter the players in seating order, East first, then counter-clockwise (South, West, North).';}
    if(seatable)$('gseat').checked=!!game.seatRotation;
    $('gcustom').hidden=!isCustom;
    if(isCustom){
      $('gcMin').value=game.custom.minPoint;
      $('gcStreak').value=game.custom.maxStreak;
      $('gcWall').checked=!!game.custom.deadwall;
    }
  }
  // families and their modes, in the order set on the Ruleset page (hidden modes are left out, except the one this game uses)
  function modeFams(){
    famCss();
    var fams=TBTRules.FAMILIES.map(function(F){return {f:F.id,name:F.name,modes:TBTRules.list(true).filter(function(r){return r.fam===F.id&&(!r.hidden||r.id===game.mode);}).map(function(r){return [r.id,r.name];})};}).filter(function(F){return F.modes.length;});
    var have=TBTRules.FAMILIES.map(function(F){return F.name.toLowerCase();});
    return fams.concat([{f:'riichi',name:'Riichi',soon:1},{f:'chicken',name:'Chicken Hand',soon:1}].filter(function(F){return have.indexOf(F.name.toLowerCase())<0;}));
  }
  function modeFamily(m){return rsOf(m).fam;}
  // a family made on the Ruleset page brings its own colour (lighter in dark mode, like the built-in ones)
  function famCss(){
    var css='';TBTRules.FAMILIES.forEach(function(F){if(['tbt','hk','mcr'].indexOf(F.id)>=0||!/^#[0-9A-Fa-f]{6}$/.test(F.col))return;
      var a='[data-fam="'+F.id+'"]',b='#gmode [data-f="'+F.id+'"]',lt='color-mix(in srgb,'+F.col+' 50%,#fff)';
      css+=a+','+b+'{--fc:'+F.col+'}'
        +'@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) '+a+',:root:not([data-theme="light"]) '+b+'{--fc:'+lt+'}}'
        +':root[data-theme="dark"] '+a+',:root[data-theme="dark"] '+b+'{--fc:'+lt+'}';});
    var el=document.getElementById('famCss');if(!el){el=document.createElement('style');el.id='famCss';document.head.appendChild(el);}el.textContent=css;
  }
  function buildGameMode(){
    var q=$('gmodeQ'),tip=$('gmodeHint'),pinned=false;
    function showTip(on){tip.hidden=!on;q.setAttribute('aria-expanded',on?'true':'false');}
    q.addEventListener('click',function(e){e.preventDefault();pinned=!pinned;showTip(pinned);});
    q.addEventListener('mouseenter',function(){if(window.matchMedia('(hover:hover)').matches)showTip(true);});
    q.addEventListener('mouseleave',function(){if(!pinned)showTip(false);});
    var box=$('gmode');box.textContent='';
    // first the family (TBT, Hong Kong, MCR, more later), then the mode inside it
    var famRow=document.createElement('div');famRow.className='famrow';box.appendChild(famRow);
    var MODE_FAMS=modeFams();
    MODE_FAMS.forEach(function(F){
      var fb=document.createElement('button');fb.type='button';fb.className='btn fam';fb.dataset.f=F.f;
      if(F.soon){fb.disabled=true;fb.classList.add('soon');fb.innerHTML=esc(F.name)+' <small>later</small>';}
      else{fb.textContent=F.name;fb.addEventListener('click',function(){if(modeFamily(game.mode)===F.f)return;pickMode(F.modes[0][0]);});}
      famRow.appendChild(fb);
    });
    MODE_FAMS.forEach(function(F){
      if(F.soon)return;
      var g=document.createElement('div');g.className='seg sub';g.dataset.f=F.f;box.appendChild(g);
      F.modes.forEach(function(o){
        var b=document.createElement('button');b.type='button';b.className='btn';
        if(o[2]){b.disabled=true;b.classList.add('soon');b.innerHTML=esc(o[1])+' <small>later</small>';g.appendChild(b);return;}
        b.dataset.k=o[0];b.textContent=o[1];b.addEventListener('click',function(){pickMode(o[0]);});g.appendChild(b);
      });
    });
    function pickMode(k){
      (function(){
        var o=[k];
        var r=rsOf(o[0]);
        game.mode=o[0];
        // each mode brings its own defaults: seat rotation, and no starting score where it has none; the host can change what the mode offers
        game.seatRotation=r.seat==='host'?!!r.seatDefault:false;
        if(!r.start){game.useStart=false;game.bankrupt=false;}
        if(r.baseHost&&isNaN(parseFloat(game.mcrBase)))game.mcrBase=r.base;
        // each preset brings its own starting score (still editable); a mode whose rules the host sets leaves yours alone
        if(r.start&&!r.hostSets){game.start=r.startDefault||'200';$('gstart').value=game.start;}
        syncGameMode();
        saveGame();renderGame();
      })();
    }
    syncGameMode();
    $('gcMin').addEventListener('input',function(){game.custom.minPoint=this.value;syncGameMode();saveGame();renderGame();});
    $('gcStreak').addEventListener('input',function(){game.custom.maxStreak=this.value;syncGameMode();saveGame();renderGame();});
    $('gcWall').addEventListener('change',function(){game.custom.deadwall=this.checked;syncGameMode();saveGame();renderGame();});
    $('gseat').addEventListener('change',function(){game.seatRotation=this.checked;syncGameMode();saveGame();buildGameSetup();renderGame();});
    // MCR-Custom's base point: follows every keystroke; when the box is left it shows the value that is really used (0 to 99)
    $('gmcrBase').addEventListener('input',function(){game.mcrBase=this.value;syncGameMode();saveGame();renderGame();});
    $('gmcrBase').addEventListener('change',function(){game.mcrBase=this.value;game.mcrBase=modeConfig().basePoint;this.value=game.mcrBase;syncGameMode();saveGame();renderGame();});
  }
  $('gtitle').addEventListener('input',function(){game.title=this.value;saveGame();});
  $('gdate').addEventListener('input',function(){game.date=this.value;saveGame();});
  $('guse').addEventListener('change',function(){
    game.useStart=this.checked;
    $('gstart').disabled=!this.checked;
    $('gbkWrap').hidden=!this.checked;
    $('gbkHint').hidden=!this.checked||!game.bankrupt;
    if(!this.checked){game.bankrupt=false;$('gbk').checked=false;}
    saveGame();renderGame();
  });
  $('gbk').addEventListener('change',function(){
    game.bankrupt=this.checked;
    $('gbkHint').hidden=!this.checked;
    saveGame();renderGame();
  });
  $('gstart').addEventListener('input',function(){game.start=this.value;saveGame();renderGame();});

  var newTimer=null;
  $('gnew').addEventListener('click',function(){
    if(VIEW_ONLY||game.lockedAt)return;
    var b=$('gnew');
    if(!newTimer){b.textContent='Tap again to clear all hands';newTimer=setTimeout(function(){b.textContent='New game';newTimer=null;},3000);return;}
    clearTimeout(newTimer);newTimer=null;b.textContent='New game';
    game.events=[];resetForm();saveGame();renderGame();
  });

  /* tabs and hand-off to the story designer */
  var storyRound=-1;
  // Wide screens: the scoring and the standings sit side by side, so "Standings" is not a tab of its own there,
    // and the hands move under the standings. A phone keeps exactly the tabs it has always had.
    function isDuo(){try{if(window.matchMedia)return window.matchMedia('(min-width:1100px)').matches;}catch(e){}return window.innerWidth>=1100;}
    function placeHistory(){
      var g=$('ghist'),rk=$('tab-rank');if(!g||!rk)return;
      if(isDuo()){if(g.parentNode!==rk)rk.insertBefore(g,rk.querySelector('.row-actions'));}
      else if(g.parentNode!==$('tab-play'))$('tab-play').insertBefore(g,$('lockBanner'));
    }
    var curTab='play';
    function applyTabs(name){
      var duo=isDuo();if(duo&&name==='rank')name='play';
      $('tab-play').hidden=name!=='play';
      $('tab-rank').hidden=duo?name!=='play':name!=='rank';
      $('tab-story').hidden=name!=='story';
      document.querySelectorAll('.tab').forEach(function(t){t.setAttribute('aria-pressed',t.dataset.tab===name?'true':'false');});
      return name;
    }
    function showTab(name){
      placeHistory();curTab=applyTabs(name);
      if(curTab==='story'){if(useResult())riiStoryEnter();else if((isRii()||isP8())&&state.round>1&&state.round<4){var rp9=replay(game.events,modeConfig());if(rp9.hands.length)loadRound(rp9.hands[rp9.hands.length-1].wind);}else if(state.round===4)loadOverall();else refresh();}
      window.scrollTo(0,0);
    }
    function onLayout(){placeHistory();curTab=applyTabs(curTab);}
    window.addEventListener('resize',onLayout);
    try{var mq=window.matchMedia&&window.matchMedia('(min-width:1100px)');if(mq&&mq.addEventListener)mq.addEventListener('change',onLayout);}catch(e){}
    onLayout();
  document.querySelectorAll('.tab').forEach(function(t){t.addEventListener('click',function(){showTab(t.dataset.tab);});});

  function renderRoundChips(rp){
    var box=$('rchips');if(!box)return;
    var has=[0,1,2,3].map(function(w){return rp.hands.some(function(h){return h.wind===w;});});
    box.textContent='';
    ROUNDS.forEach(function(r,w){
      var b=document.createElement('button');b.type='button';b.className='chip';b.disabled=!has[w];
      b.setAttribute('aria-pressed',storyRound===w?'true':'false');
      b.innerHTML='<span class="han">'+r.h+'</span> '+r.en;
      b.addEventListener('click',function(){loadRound(w);});
      box.appendChild(b);
    });
    var oc=document.createElement('button');oc.type='button';oc.className='chip';oc.disabled=!has.some(Boolean);
    oc.setAttribute('aria-pressed',storyRound===4?'true':'false');
    oc.innerHTML='<span class="han">\u724C</span> Overall';
    oc.addEventListener('click',function(){loadOverall();});
    box.appendChild(oc);
    $('rhint').textContent=has.some(Boolean)?'Loads the names, hands, wind round and starting scores of that wind round from your Casual game. You can still adjust anything below.':'Record some hands in the Play tab first, then pick a wind round here.';
  }
  // hand off every wind round's hands from the Casual game into the Story tab's own per-round
  // storage, so Overall (and any round you switch to afterwards) is built from the same data
  function syncRoundHandsFromGame(rp){
    var rh={};
    for(var w=0;w<4;w++){
      var hs=rp.hands.filter(function(h){return h.wind===w;});
      rh[w]=hs.map(function(h){return h.deltas.map(function(v){return String(Math.round(v*100)/100);}).concat([h.kind]);});
    }
    state.roundHands=rh;
  }
  function loadOverall(){
    var rp=replay(game.events,modeConfig());
    var base=game.useStart?num(game.start):0;
    storyRound=4;
    state.names=viewNames();
    state.title=game.title;state.sub=game.date;
    state.useStart=game.useStart;
    state.starts=[base,base,base,base].map(String);
    syncRoundHandsFromGame(rp);
    state.round=4;
    state.theme='cream';
    $('title').value=state.title;$('sub').value=state.sub;
    buildNames();buildRounds();syncStart();syncOverall();
    syncThemeButtons();
    refresh();
    renderRoundChips(rp);
  }
  function loadRound(w){
    var rp=replay(game.events,modeConfig());
    var hs=rp.hands.filter(function(h){return h.wind===w;});
    if(!hs.length)return;
    var base=game.useStart?num(game.start):0;
    var starts=[base,base,base,base];   // every wind round begins again from the starting score
    storyRound=w;
    state.names=viewNames();
    state.title=game.title;state.sub=game.date;
    state.useStart=game.useStart;
    state.starts=starts.map(function(v){return String(Math.round(v*100)/100);});
    syncRoundHandsFromGame(rp);
    state.round=w;
    state.theme=THEME_BY_ROUND[w];
    $('title').value=state.title;$('sub').value=state.sub;
    buildNames();buildRounds();buildRows();syncStart();syncOverall();
    syncThemeButtons();
    refresh();
    renderRoundChips(rp);
  }
  $('gstory').addEventListener('click',function(){
    var rp=replay(game.events,modeConfig());
    showTab('story');
    if(useResult())return;   // the result card: one card for the game, filled in by showTab
    if(rp.hands.length){loadRound(storyRound>=0&&rp.hands.some(function(h){return h.wind===storyRound;})?storyRound:rp.hands[rp.hands.length-1].wind);}
  });

  /* ---------- init ---------- */
  $('brandLogo').src=SRC.logo;
  $('favicon').href=FAVICON_SQUARE;   // padded to a square so the browser tab icon isn't squashed
  Object.keys(SRC).forEach(function(k){
    var im=new Image();
    im.onload=function(){IMG[k]=im;draw();};
    im.src=SRC[k];
  });
  buildRounds();buildNames();buildHead();buildRows();buildThemes();buildFormat();buildBg();buildSeat();buildGameSetup();buildGameMode();
  refresh();
  renderGame();
  updateSyncBadge();
  if($('syncGateBtn'))$('syncGateBtn').addEventListener('click',loadFromServer);
  if(VIEW_ONLY)document.body.classList.add('viewmode');
  if(CONNECTED)document.body.classList.add('connected');
  if(TABLE_CODE)loadNameSuggestions();
  if(CONNECTED)loadFromServer();
  try{
    var han='\u6771\u5357\u897F\u5317';
    var loads=[
      document.fonts.load('900 48px "Playfair Display"'),
      document.fonts.load('400 30px "Playfair Display"'),
      document.fonts.load('700 48px "Playfair Display"'),
      document.fonts.load('400 30px "Inter Tight"'),
      document.fonts.load('700 30px "Inter Tight"'),
      document.fonts.load('400 48px "TBT Hanzi"',han)
    ];
    Promise.all(loads).then(function(){draw();}).catch(function(){});
    if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){draw();});
  }catch(e){}
})();
