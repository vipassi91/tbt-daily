/* TBT recap cards (shared): the card set of the tournament recap (cover, numbers, podium, standings, one card per award),
   for any recap: TBTYR.mount(element, deck) shows the row of cards; a tap opens one to share as Post 4:5 or Story 9:16.
   deck = { title, date, place, coverTitle, coverNick, coverStats:[[n,label]], stats:{title,nick,cells:[[n,label]],fav,rare},
            top:[{place,name,value,meta}], unit, podTitle, podNick, topTitle, cards:[{k,title,nick,name,big|value,unit,line,detail,sub,tiles,rows,more,fun,many}],
            file:'tbt-2026-recap', heading:'2026 recap', note:'...' }
   The drawing is the one of events.html (the tournament recap), so the cards look the same. */
(function () {
if (window.TBTYR) return;
var CUR = null, ST = { fmt: 'post', key: null, theme: {}, th: {} };
var TBTGEM = (function () {
  var NAME = { 1: 'Diamond', 2: 'Ruby', 3: 'Jade', 4: 'Pearl' }, KEY = { 1: 'diamond', 2: 'ruby', 3: 'jade', 4: 'pearl' };
  // shapes on a 24 by 24 grid: ['p', path, class] or ['e', cx, cy, rx, ry, rotation, class]
  var SHAPES = {
    diamond: [['p', 'M6.5 4h11L22 9.5 12 20.5 2 9.5z', 'a'], ['p', 'M6.5 4h11l-2.6 5.5H9.1z', 'b']],
    ruby: [['p', 'M20.8 15.6L15.6 20.8H8.4L3.2 15.6V8.4L8.4 3.2h7.2l5.2 5.2z', 'a'], ['p', 'M16.6 13.9L13.9 16.6h-3.8l-2.7-2.7v-3.8l2.7-2.7h3.8l2.7 2.7z', 'b']],
    jade: [['p', 'M10 3.5h4A4 4 0 0 1 18 7.5v9a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4v-9A4 4 0 0 1 10 3.5z', 'a'], ['p', 'M11.2 7.5h1.6A2 2 0 0 1 14.8 9.5v5a2 2 0 0 1-2 2h-1.6A2 2 0 0 1 9.2 14.5v-5A2 2 0 0 1 11.2 7.5z', 'b'], ['p', 'M7.3 5.3L9.4 7.7M16.7 5.3L14.6 7.7M7.3 18.7L9.4 16.3M16.7 18.7L14.6 16.3', 'c']],
    pearl: [['p', 'M12 3.4a8.6 8.6 0 1 0 0 17.2 8.6 8.6 0 1 0 0-17.2z', 'a'], ['e', 9, 8.8, 3, 2, -30, 'b']]
  };
  // colours for a drawn card: [on a light card, on a dark card]
  var COL = {
    diamond: { a: ['#6F90DB', '#9FB8E8'], b: ['#CFDEF9', '#E8F1FF'], bo: 1 },
    ruby: { a: ['#D62828', '#E04646'], b: ['#FDE8E8', '#FDE8E8'], bo: .5 },
    jade: { a: ['#2D6A4F', '#6FAE8E'], b: ['#B7D4C0', '#E6F1E8'], bo: .6, c: ['#B7D4C0', '#E6F1E8'], co: .7 },
    pearl: { a: ['#EDE7DB', '#E8E1D8'], b: ['#FFFFFF', '#FFFFFF'], bo: .9, s: ['#B5A68B', '#C9BCA7'] }
  };
  var RING = { light: ['#9FB8E8', '#D62828', '#2D6A4F', '#C9BCA7'], dark: ['#9FB8E8', '#E04646', '#6FAE8E', '#E8E1D8'] };
  function esc(s) { return String(s).replace(/"/g, '&quot;'); }
  function svgShapes(key) { return SHAPES[key].map(function (s) { return s[0] === 'p' ? '<path class="' + s[2] + '" d="' + s[1] + '"/>' : '<ellipse class="' + s[6] + '" cx="' + s[1] + '" cy="' + s[2] + '" rx="' + s[3] + '" ry="' + s[4] + '" transform="rotate(' + s[5] + ' ' + s[1] + ' ' + s[2] + ')"/>'; }).join(''); }
  // the small icon after a name (nothing for ranks below 4)
  function icon(rank) { var k = KEY[rank]; if (!k) return ''; return '<span class="gn" role="img" aria-label="' + esc(NAME[rank]) + '"><svg class="gi gi-' + k + '" viewBox="0 0 24 24" aria-hidden="true">' + svgShapes(k) + '</svg></span>'; }
  // the same gem on a canvas, centred on cx, cy and size px wide
  function draw(ctx, cx, cy, size, rank, light) {
    var k = KEY[rank]; if (!k) return; var i = light ? 0 : 1, c = COL[k];
    ctx.save(); ctx.translate(cx - size / 2, cy - size / 2); ctx.scale(size / 24, size / 24); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    SHAPES[k].forEach(function (s) {
      var cl = s[0] === 'p' ? s[2] : s[6]; ctx.save();
      if (cl === 'c') { ctx.globalAlpha = c.co; ctx.strokeStyle = c.c[i]; ctx.lineWidth = .9; ctx.stroke(new Path2D(s[1])); ctx.restore(); return; }
      ctx.globalAlpha = cl === 'b' ? c.bo : 1; ctx.fillStyle = c[cl][i];
      if (s[0] === 'p') { var p = new Path2D(s[1]); ctx.fill(p); if (cl === 'a' && c.s) { ctx.strokeStyle = c.s[i]; ctx.lineWidth = 1.2; ctx.stroke(p); } }
      else { ctx.beginPath(); ctx.ellipse(s[1], s[2], s[3], s[4], s[5] * Math.PI / 180, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    });
    ctx.restore();
  }
  return { icon: icon, draw: draw, name: function (r) { return NAME[r] || ''; }, ring: function (rank, light) { return RING[light ? 'light' : 'dark'][rank - 1] || null; } };
})();
var RC_TILE={0:'/assets/i/d5ff4c2ae4.png',1:'/assets/i/c5c451c5e6.png',2:'/assets/i/b6925115c2.png',3:'/assets/i/f4a31adfcc.png',4:'/assets/i/e741b05bc4.png',5:'/assets/i/da8966bdbc.png',6:'/assets/i/146a1c4697.png',7:'/assets/i/7d164f4ffe.png',8:'/assets/i/826c8659c5.png',9:'/assets/i/339108bfa7.png',10:'/assets/i/3e751031aa.png',11:'/assets/i/cd869cdf07.png',12:'/assets/i/c0c974e457.png',13:'/assets/i/4c00c50924.png',14:'/assets/i/6a8a2ad8de.png',15:'/assets/i/2986734118.png',16:'/assets/i/711f7cc98c.png',17:'/assets/i/827c40841c.png',18:'/assets/i/1919dd2bc6.png',19:'/assets/i/f428b7ccb2.png',20:'/assets/i/ac48bf596b.png',21:'/assets/i/1005240f12.png',22:'/assets/i/7eceb03e69.png',23:'/assets/i/3592a37d6e.png',24:'/assets/i/09a8086fff.png',25:'/assets/i/d626cd9407.png',26:'/assets/i/78cefdd76b.png',27:'/assets/i/dc49a937ef.png',28:'/assets/i/80702ff9df.png',29:'/assets/i/ffdc5d928f.png',30:'/assets/i/c873f47570.png',31:'/assets/i/90689ac1d3.png',32:'/assets/i/8a55ed28c4.png',33:'/assets/i/13c698e532.png',34:'/assets/i/eaed1421c7.png',35:'/assets/i/e5adcad0fc.png',36:'/assets/i/d865851a25.png',37:'/assets/i/aeab9d374e.png',38:'/assets/i/4dbaaf11c1.png',39:'/assets/i/034428eee4.png',40:'/assets/i/0f89bc99fb.png',41:'/assets/i/010b4a32c3.png'};
var RC_ICON={cover:'牌',stats:'數',podium:'冠',top:'榜',big:'大',pts:'番',ouch:'痛',rate:'率',wall:'牆',gen:'炮',hu:'胡',zimo:'自',best:'高',hard:'低',comeback:'升',fall:'降',ping:'乒',streak:'連',dstreak:'放',dry:'等',plus:'正',hot:'火',bottom:'尾',top2:'前',uma:'馬',flower:'花',cactus:'荒',near:'差',bigpat:'滿',bigclub:'會',biglist:'譜'};
var RC_THEMES={
  forest:{bg1:'#1F4B39',bg2:'#0D231A',text:'#FAF7F2',muted:'rgba(250,247,242,.72)',accent:'#F0CD84',bloom:'rgba(255,255,235,.11)',vig:'rgba(0,0,0,.32)',wm:.07,grain:.12,sw:'linear-gradient(160deg,#1F4B39,#0D231A)'},
  midnight:{bg1:'#1C2C4E',bg2:'#0A1226',text:'#FAF7F2',muted:'rgba(250,247,242,.72)',accent:'#F0CD84',bloom:'rgba(170,190,255,.12)',vig:'rgba(0,0,12,.36)',wm:.07,grain:.12,sw:'linear-gradient(160deg,#1C2C4E,#0A1226)'},
  red:{bg1:'#8B1A1A',bg2:'#3A0A0A',text:'#FAF7F2',muted:'rgba(250,247,242,.74)',accent:'#F0CD84',bloom:'rgba(255,190,150,.14)',vig:'rgba(20,0,0,.42)',wm:.07,grain:.12,sw:'linear-gradient(160deg,#8B1A1A,#3A0A0A)'},
  black:{bg1:'#2A2A2A',bg2:'#080808',text:'#FAF7F2',muted:'rgba(250,247,242,.72)',accent:'#F0CD84',bloom:'rgba(255,255,255,.09)',vig:'rgba(0,0,0,.5)',wm:.07,grain:.13,sw:'linear-gradient(160deg,#2A2A2A,#080808)'},
  cream:{bg1:'#FAF7F2',bg2:'#EBE1CE',text:'#1B4332',muted:'rgba(27,67,50,.7)',accent:'#B72323',bloom:'rgba(255,255,255,.6)',vig:'rgba(110,80,30,.16)',wm:.08,grain:.09,sw:'linear-gradient(160deg,#FAF7F2,#EBE1CE)'}
};
var RC_DEF={cover:'forest',stats:'red',podium:'black',top:'midnight',big:'red',pts:'midnight',ouch:'cream',rate:'forest',wall:'black',gen:'cream',hu:'red',zimo:'forest',best:'red',hard:'cream',comeback:'midnight',fall:'cream',ping:'cream',streak:'red',dstreak:'cream',dry:'cream',plus:'forest',hot:'red',bottom:'cream',top2:'midnight',uma:'black',flower:'forest',cactus:'cream',near:'midnight',bigpat:'red',bigclub:'black',biglist:'midnight'};
var RC_TROPHY='data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 130"><defs><linearGradient id="tg" x1="0" x2="1"><stop offset="0" stop-color="#B8862F"/><stop offset=".45" stop-color="#F6DA8E"/><stop offset=".6" stop-color="#F0CD84"/><stop offset="1" stop-color="#A8771F"/></linearGradient></defs><path d="M30 14h60v30c0 20-13 34-30 34S30 64 30 44z" fill="url(#tg)"/><path d="M30 22H14c0 18 8 28 20 30l2-8c-7-2-12-8-12-14h6zM90 22h16c0 18-8 28-20 30l-2-8c7-2 12-8 12-14h-6z" fill="url(#tg)"/><path d="M54 78h12v16H54z" fill="url(#tg)"/><path d="M40 94h40l4 12H36z" fill="url(#tg)"/><rect x="30" y="106" width="60" height="12" rx="3" fill="url(#tg)"/><path d="M44 22c0 14 4 24 12 30" stroke="rgba(255,255,255,.55)" stroke-width="4" fill="none" stroke-linecap="round"/></svg>');
// a laurel branch in gold (as on the Winners screen), l or r
function rcLaurel(side){var h='';for(var k=0;k<7;k++){var t=k/6,y=86-t*72,x=26-Math.sin(t*Math.PI)*12+t*8,a=-60+t*40;h+='<ellipse cx="'+(x+7).toFixed(1)+'" cy="'+y.toFixed(1)+'" rx="9" ry="4" transform="rotate('+(a+25).toFixed(0)+' '+(x+7).toFixed(1)+' '+y.toFixed(1)+')"/><ellipse cx="'+(x-6).toFixed(1)+'" cy="'+(y+3).toFixed(1)+'" rx="9" ry="4" transform="rotate('+(-a-155).toFixed(0)+' '+(x-6).toFixed(1)+' '+(y+3).toFixed(1)+')"/>';}
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 50 100"><g'+(side==='r'?' transform="translate(50,0) scale(-1,1)"':'')+'><path d="M34 96C18 80 14 50 30 10" stroke="#D9B36A" stroke-width="2.5" fill="none"/><g fill="#E7C47A">'+h+'</g></g></svg>');}
function rcRgba(hex,a){var n=parseInt(hex.slice(1),16);return 'rgba('+(n>>16)+','+(n>>8&255)+','+(n&255)+','+a+')';}
// ---- download all the cards at once: one ZIP of PNGs (stored, not compressed: PNGs are compressed already) ----
var RC_CRC=null;
function rcCrc(b){if(!RC_CRC){RC_CRC=new Uint32Array(256);for(var n=0;n<256;n++){var c=n;for(var k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;RC_CRC[n]=c>>>0;}}var x=0xFFFFFFFF;for(var i=0;i<b.length;i++)x=RC_CRC[(x^b[i])&255]^(x>>>8);return (x^0xFFFFFFFF)>>>0;}
function rcZip(files){
  var parts=[],cen=[],off=0,enc=new TextEncoder();
  var u16=function(v){return [v&255,(v>>8)&255];},u32=function(v){return [v&255,(v>>8)&255,(v>>16)&255,(v>>>24)&255];};
  files.forEach(function(f){var nm=enc.encode(f.name),crc=rcCrc(f.data),sz=f.data.length;
    var lh=new Uint8Array([].concat(u32(0x04034b50),u16(20),u16(0),u16(0),u16(0),u16(0),u32(crc),u32(sz),u32(sz),u16(nm.length),u16(0)));
    parts.push(lh,nm,f.data);
    cen.push(new Uint8Array([].concat(u32(0x02014b50),u16(20),u16(20),u16(0),u16(0),u16(0),u16(0),u32(crc),u32(sz),u32(sz),u16(nm.length),u16(0),u16(0),u16(0),u16(0),u32(0),u32(off))),nm);
    off+=lh.length+nm.length+sz;});
  var cs=cen.reduce(function(a,b){return a+b.length;},0);
  var end=new Uint8Array([].concat(u32(0x06054b50),u16(0),u16(0),u16(files.length),u16(files.length),u32(cs),u32(off),u16(0)));
  return new Blob(parts.concat(cen,[end]),{type:'application/zip'});
}
var RC_IMG={};
function rcImg(u){return RC_IMG[u]=RC_IMG[u]||new Promise(function(ok){var i=new Image();i.onload=function(){ok(i);};i.onerror=function(){ok(null);};i.src=u;});}
var rcNoiseC=null;
function rcNoise(x){if(!rcNoiseC){rcNoiseC=document.createElement('canvas');rcNoiseC.width=rcNoiseC.height=160;var n=rcNoiseC.getContext('2d'),d=n.createImageData(160,160);for(var i=0;i<d.data.length;i+=4){var v=Math.random()*255|0;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255;}n.putImageData(d,0,0);}return x.createPattern(rcNoiseC,'repeat');}
function rcWrap(x,t,w){var ws=String(t).split(' '),ls=[],l='';ws.forEach(function(s){var n=l?l+' '+s:s;if(x.measureText(n).width>w&&l){ls.push(l);l=s;}else l=n;});if(l)ls.push(l);return ls;}
function rcFit(x,t,w,size,weight,fam,min){var s=size;for(;;){x.font=weight+' '+s+'px '+fam;if(x.measureText(t).width<=w||s<=(min||24))break;s-=4;}return s;}function rcDraw(cv,key,fmt){
  var D=CUR;
  var r=D,W=1080,H=fmt==='story'?1920:1350,x=cv.getContext('2d');cv.width=W;cv.height=H;
  var T=function(v){return window.TBTI18N?TBTI18N.t(String(v)):String(v);};
  var PF='"Playfair Display", Georgia, serif',IT='"Inter Tight", "Helvetica Neue", Arial, sans-serif',KAI='"TBT Hanzi", "Kaiti SC", serif';
  var t=RC_THEMES[themeOf(key)],ink=t.text,muted=t.muted,acc=t.accent;
  var kind=kindOf(key),c=isNaN(+key)?null:r.cards[+key],tiles=c&&c.tiles?rcTiles(c.tiles):[];
  var story=fmt==='story',K=story?1:.9,pad=84,TOP=story?150:72,BOT=H-(story?150:72);
  var fonts=document.fonts?Promise.all(['900 60px "Playfair Display"','700 36px "Playfair Display"','400 28px "Inter Tight"','700 28px "Inter Tight"'].map(function(f){return document.fonts.load(f);}).concat([document.fonts.load('400 40px "TBT Hanzi"',RC_ICON[kind]||'牌')])).catch(function(){}):null;
  return Promise.all([fonts,rcImg('/assets/i/cfad30e8e7.png'),rcImg(RC_TROPHY),rcImg(rcLaurel('l')),rcImg(rcLaurel('r'))].concat(tiles.map(rcImg))).then(function(im){
    var logo=im[1],trophy=im[2],laurL=im[3],laurR=im[4],timg=im.slice(5),light=themeOf(key)==='cream';
    // ---- background: gradient, bloom, vignette, the big hanzi of the award, grain (as on the hand share card) ----
    var g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,t.bg1);g.addColorStop(1,t.bg2);x.fillStyle=g;x.fillRect(0,0,W,H);
    var b=x.createRadialGradient(W/2,120,0,W/2,120,Math.max(W,H)*.9);b.addColorStop(0,t.bloom);b.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=b;x.fillRect(0,0,W,H);
    var v=x.createRadialGradient(W/2,H*.46,H*.28,W/2,H*.46,H*.82);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,t.vig);x.fillStyle=v;x.fillRect(0,0,W,H);
    /* the hanzi is drawn on its own canvas at full strength, then laid on faintly (as on the hand share card), so its outline does not show */
    var wc=document.createElement('canvas');wc.width=W;wc.height=H;var wx=wc.getContext('2d'),hs=Math.round(H*.6);wx.font='400 '+hs+'px '+KAI;wx.fillStyle=ink;wx.strokeStyle=ink;wx.lineWidth=hs*.03;wx.lineJoin='round';wx.textAlign='center';wx.textBaseline='middle';
    wx.strokeText(RC_ICON[kind]||'牌',W*.72,H*.64);wx.fillText(RC_ICON[kind]||'牌',W*.72,H*.64);x.save();x.globalAlpha=t.wm;x.drawImage(wc,0,0);x.restore();
    x.save();x.globalCompositeOperation='overlay';x.globalAlpha=t.grain;x.fillStyle=rcNoise(x);x.fillRect(0,0,W,H);x.restore();
    x.textBaseline='alphabetic';x.textAlign='left';
    // ---- header: the event title and date on the left, the card number on the right ----
    var keys=keysOf(),no=(keys.indexOf(String(key))+1)+' / '+keys.length,hy=TOP+22;
    x.font='700 '+Math.round(28*K)+'px '+IT;x.fillStyle=muted;x.textAlign='right';x.fillText(no,W-pad,hy);var nw=x.measureText(no).width;x.textAlign='left';
    var d0=D.date||'';
    var ttl=String(D.title||''),mw=W-pad*2-nw-40;
    rcFit(x,ttl,mw-(d0?x.measureText('  ·  '+d0).width:0),Math.round(30*K),'800',IT,18);x.fillStyle=ink;x.fillText(ttl,pad,hy);var tx=pad+x.measureText(ttl).width;
    if(d0){x.font='500 '+Math.round(28*K)+'px '+IT;x.fillStyle=muted;var dd='  ·  '+T(d0);if(tx+x.measureText(dd).width<=pad+mw)x.fillText(dd,tx,hy);}
    // the label chip: filled with the accent, the hanzi and the title in the background colour (as the Hu / Zi Mo chip)
    function chip(hz,label,y){
      x.font='400 '+Math.round(36*K)+'px '+KAI;var hw=x.measureText(hz).width;x.font='800 '+Math.round(28*K)+'px '+IT;var lw=x.measureText(label).width;
      var bh=56*K,bw=26*K+hw+12*K+lw+28*K;x.fillStyle=acc;x.beginPath();x.roundRect(pad,y,bw,bh,bh/2);x.fill();
      x.fillStyle=t.bg2;x.font='400 '+Math.round(36*K)+'px '+KAI;x.fillText(hz,pad+26*K,y+40*K);x.font='800 '+Math.round(28*K)+'px '+IT;x.fillText(label,pad+26*K+hw+12*K,y+38*K);
      return pad+bw;
    }
    // the heading of a card: the hanzi of the award in a seal of the accent colour, the title big beside it, the nickname under it
    function head(hz,title,nick,fun,y,tie){
      var sz=(story?128:112)*K,tx2=pad+sz+28*K,tw2=W-pad-tx2;
      x.fillStyle=acc;x.beginPath();x.roundRect(pad,y,sz,sz,16*K);x.fill();
      x.fillStyle=t.bg2;x.textAlign='center';x.font='400 '+Math.round(sz*.7)+'px '+KAI;x.fillText(hz,pad+sz/2,y+sz*.76);x.textAlign='left';
      var tl=T(title).toUpperCase();if('letterSpacing' in x)x.letterSpacing='1px';
      var ts=rcFit(x,tl,tw2,Math.round(44*K),'800',IT,24);x.fillStyle=acc;x.fillText(tl,tx2,nick?y+sz*.42:y+sz*.5+ts*.35);if('letterSpacing' in x)x.letterSpacing='0px';
      if(nick){rcFit(x,T(nick),tw2,Math.round(42*K),'italic 700',PF,22);x.fillStyle=ink;x.fillText(T(nick),tx2,y+sz*.86);}
      if(fun){x.font='700 '+Math.round(20*K)+'px '+IT;var fl=T('Just for fun'),fw=x.measureText(fl).width+28*K;x.strokeStyle=acc;x.lineWidth=2;x.beginPath();x.roundRect(W-pad-fw,y-58*K,fw,36*K,18*K);x.stroke();x.fillStyle=acc;x.fillText(fl,W-pad-fw+14*K,y-33*K);}
      if(tie){x.font='700 '+Math.round(20*K)+'px '+IT;var tl2=T('Tied')+' '+tie[0]+'/'+tie[1],tw3=x.measureText(tl2).width+28*K,tx3=W-pad-tw3-(fun?x.measureText(T('Just for fun')).width+44*K:0);x.fillStyle=acc;x.beginPath();x.roundRect(tx3,y-58*K,tw3,36*K,18*K);x.fill();x.fillStyle=t.bg2;x.fillText(tl2,tx3+14*K,y-33*K);}
      return y+sz;
    }
    var y=TOP+(story?150:110)*K;
    if(kind==='cover'){
      y=head('牌',D.coverTitle||'Tournament recap',D.coverNick||'',false,y)+(story?170:130)*K;
      x.fillStyle=ink;x.font='900 '+Math.round(112*K)+'px '+PF;var tl=rcWrap(x,ttl,W-pad*2);if(tl.length>3){rcFit(x,ttl,W*3,Math.round(84*K),'900',PF,40);tl=rcWrap(x,ttl,W-pad*2);}
      var tls=parseFloat(x.font.split(' ')[1]);tl.slice(0,4).forEach(function(l){x.fillText(l,pad,y);y+=tls*1.08;});
      if(D.place){y+=10;x.font='500 '+Math.round(32*K)+'px '+IT;x.fillStyle=muted;x.fillText(D.place,pad,y,W-pad*2);}
      var st=D.coverStats||[[r.players,'players'],[r.rounds,'rounds']].concat(r.hands?[[r.hands,'hands']]:[]),cw=(W-pad*2)/st.length,sy=BOT-(story?330:250)*K;
      x.strokeStyle=muted;x.globalAlpha=.5;x.lineWidth=2;x.beginPath();x.moveTo(pad,sy-110*K);x.lineTo(W-pad,sy-110*K);x.stroke();x.globalAlpha=1;
      st.forEach(function(s,i){var sx=pad+cw*i;x.fillStyle=acc;x.font='900 '+Math.round(120*K)+'px '+PF;x.fillText(String(s[0]),sx,sy+30*K);x.fillStyle=ink;x.font='700 '+Math.round(30*K)+'px '+IT;x.fillText(T(s[1]),sx,sy+84*K);});
    } else if(kind==='podium'){
      // the podium of the Winners screen: 4 · 2 · 1 · 3, a block in the colour of each gem, the cup over the champion
      head('冠',D.podTitle||'Winners',D.podNick||'The best of the day',false,y);
      var floor=BOT-80*K,CW={1:.31,2:.23,3:.23,4:.23},HT={1:story?740:420,2:story?560:310,3:story?450:240,4:story?360:180},PLC={1:'Champion',2:'2nd',3:'3rd',4:'4th'};
      x.save();x.globalAlpha=light?.05:.05;x.fillStyle=light?'#B8912E':'#FFFFFF';[[.14,.26],[.36,.48],[.52,.64],[.74,.86]].forEach(function(q,i){var sh=i<2?.1:-.1;x.beginPath();x.moveTo(W*q[0],0);x.lineTo(W*q[1],0);x.lineTo(W*(q[1]+sh),floor);x.lineTo(W*(q[0]+sh),floor);x.closePath();x.fill();});x.restore();
      var px=pad;[4,2,1,3].forEach(function(k,i){
        var p=r.top.filter(function(z){return z.place===k;})[0]||r.top[k-1];if(!p)return;
        var col=TBTGEM.ring(k,light),colW=(W-pad*2-36)*CW[k],x0=px,cxm=x0+colW/2,top=floor-HT[k]*K;px+=colW+12;
        var gg=x.createLinearGradient(0,top,0,floor);gg.addColorStop(0,rcRgba(col,.30));gg.addColorStop(1,rcRgba(col,.06));
        x.fillStyle=gg;x.beginPath();x.roundRect(x0,top,colW,floor-top,[18,18,0,0]);x.fill();
        x.fillStyle=col;x.beginPath();x.roundRect(x0,top,colW,7,[18,18,0,0]);x.fill();
        x.textAlign='center';x.fillStyle=k===1?acc:col;x.font='900 '+Math.round((k===1?150:110)*K)+'px '+PF;x.fillText(String(k),cxm,top+(k===1?170:130)*K);
        x.fillStyle=muted;x.font='800 '+Math.round(22*K)+'px '+IT;x.fillText(T(PLC[k]).toUpperCase(),cxm,top+(k===1?214:170)*K);
        // over the block: the gem, the name and the score; the champion bigger, between the laurels, under the cup
        var ny=top-(k===1?70:56)*K;
        rcFit(x,p.name,colW-8,Math.round((k===1?60:44)*K),'900',PF,22);x.fillStyle=ink;x.fillText(p.name,cxm,ny);
        x.fillStyle=muted;x.font='700 '+Math.round(24*K)+'px '+IT;x.fillText(p.value+' '+r.unit,cxm,ny+40*K);
        var gy=ny-(k===1?100:76)*K;TBTGEM.draw(x,cxm,gy,(k===1?58:44)*K,k,light);
        if(k===1&&trophy){var th=(story?230:160)*K,tw=th*120/130,ty=gy-46*K-th;x.drawImage(trophy,cxm-tw/2,ty,tw,th);
          /* the laurels hold the cup */ if(laurL){var lh=th*1.05,lw=lh/2;x.drawImage(laurL,cxm-tw/2-lw*.95,ty+th*.02,lw,lh);x.drawImage(laurR,cxm+tw/2-lw*.05,ty+th*.02,lw,lh);}}
        x.textAlign='left';
      });
    } else if(kind==='top'){
      // the final standings, 8 players a card, as the Top 10 card of the leaderboard: a ring with the place, the gem of places 1 to 4, a hairline between rows
      var pgi=+String(key).slice(3),rows=r.top.slice(pgi*8,pgi*8+8),rng='No. '+rows[0].place+' – '+rows[rows.length-1].place;
      y=head('榜',D.topTitle||'Final standings',rng,false,y)+(story?70:50)*K;
      var x1=W-pad,zb=BOT-70*K,rowH=Math.min(story?150:118,Math.floor((zb-y)/8));
      x.globalAlpha=.95;x.fillStyle=ink;x.fillRect(pad,y-14,x1-pad,2.5);x.globalAlpha=1;
      rows.forEach(function(p,i){
        var ry=y+i*rowH,cy=ry+rowH/2,top4=p.place<=4,col=top4?TBTGEM.ring(p.place,light):null,bx=pad+34,br=25;
        if(i>0){x.globalAlpha=.14;x.fillStyle=ink;x.fillRect(pad,ry,x1-pad,2);x.globalAlpha=1;}
        if(top4){var gt=x.createLinearGradient(pad-16,0,x1+16,0);gt.addColorStop(0,rcRgba(col,light?.17:.14));gt.addColorStop(.75,rcRgba(col,0));x.fillStyle=gt;x.fillRect(pad-16,ry+2,(x1-pad)+32,rowH-4);x.fillStyle=col;x.beginPath();x.roundRect(pad-16,ry+13,5,rowH-26,2.5);x.fill();}
        x.beginPath();x.arc(bx,cy,br,0,Math.PI*2);x.lineWidth=top4?3:2.5;x.strokeStyle=top4?col:rcRgba(light?'#1B4332':'#FAF7F2',.25);x.stroke();
        x.textAlign='center';x.textBaseline='middle';x.font='700 '+(p.place>=100?20:p.place>=10?24:28)+'px '+IT;x.fillStyle=top4?ink:muted;x.fillText(String(p.place),bx,cy+1);
        var nx=bx+br+32,vt=p.value+' '+r.unit;x.textAlign='right';x.font='700 '+Math.round(38*K)+'px '+IT;var sw=x.measureText(vt).width;x.fillStyle=ink;x.fillText(vt,x1-8,cy);
        var maxW=(x1-8-sw)-nx-36-(top4?50:0),meta=p.meta!=null?[T(p.meta)]:[T(p.played+' rounds')].concat(p.firsts?[T(p.firsts+(p.firsts===1?' first place':' first places'))]:[]).concat(p.wr!=null?[T('win rate')+' '+p.wr+'%']:[]).join(' · ');
        x.textAlign='left';rcFit(x,p.name,maxW,Math.round(38*K),'700',IT,20);var nw=x.measureText(p.name).width;x.fillStyle=ink;x.fillText(p.name,nx,cy-rowH*.155);
        if(top4)TBTGEM.draw(x,nx+nw+26,cy-rowH*.155,32,p.place,light);
        rcFit(x,meta,maxW+(top4?50:0),Math.round(24*K),'400',IT,15);x.fillStyle=muted;x.fillText(meta,nx,cy+rowH*.225);
        x.textBaseline='alphabetic';
      });
    } else if(kind==='stats'){
      // the tournament in numbers: six big numbers, then the pattern made most often
      var S2=r.stats;y=head('數',S2.title||'Tournament in numbers',S2.nick||'The day in numbers',false,y)+(story?150:110)*K;
      var cells=S2.cells||[[S2.hands,'hands played'],[S2.tables,'tables'],[S2.hu,'Hu from a discard'],[S2.zimo,'Zi Mo'+(S2.hands?' ('+Math.round(S2.zimo/S2.hands*100)+'%)':'')],[S2.moved,'points changed hands']].concat(S2.avg!=null?[[S2.avg,'points per winning hand']]:[[S2.draws,'draws']]);
      var cw2=(W-pad*2)/2,chh=(story?250:196)*K;
      cells.forEach(function(c2,i){var cx2=pad+(i%2)*cw2,cy2=y+Math.floor(i/2)*chh;x.fillStyle=acc;rcFit(x,String(c2[0]),cw2-30,Math.round((story?132:112)*K),'900',PF,50);x.fillText(String(c2[0]),cx2,cy2);x.fillStyle=ink;rcFit(x,T(c2[1]),cw2-30,Math.round(30*K),'700',IT,18);x.fillText(T(c2[1]),cx2,cy2+48*K);});
      y+=Math.ceil(cells.length/2)*chh+(story?20:0);
      if(S2.fav){x.globalAlpha=.4;x.fillStyle=ink;x.fillRect(pad,y-40*K,W-pad*2,2);x.globalAlpha=1;x.fillStyle=muted;x.font='700 '+Math.round(24*K)+'px '+IT;x.fillText(T('Pattern made most often').toUpperCase(),pad,y+10*K);x.fillStyle=ink;rcFit(x,S2.fav+'  ·  '+S2.favN+'×',W-pad*2,Math.round(50*K),'900',PF,26);x.fillText(S2.fav+'  ·  '+S2.favN+'×',pad,y+70*K);
        if(S2.rare){x.fillStyle=muted;x.font='700 '+Math.round(24*K)+'px '+IT;x.fillText(T('Rarest pattern').toUpperCase(),pad,y+130*K);x.fillStyle=ink;rcFit(x,S2.rare,W-pad*2,Math.round(40*K),'700',PF,24);x.fillText(S2.rare,pad,y+180*K);}}
    } else if(kind==='bottom'){
      // the podium the wrong way up: last place on the top step, the cup upside down
      head('尾','Podium from the bottom','The Other Podium',true,y);
      var bt=r.bottom,floor2=BOT-150*K,CW2=[.3,.36,.3],HT2=[story?420:300,story?600:430,story?300:210],ORD=[1,0,2],LB=['Last place','2nd from last','3rd from last'],px2=pad;
      ORD.forEach(function(j,i){var p=bt[j];if(!p){px2+=(W-pad*2-24)*CW2[i]+12;return;}var colW2=(W-pad*2-24)*CW2[i],x0=px2,cxm=x0+colW2/2,top=floor2-HT2[i]*K;px2+=colW2+12;
        var gg=x.createLinearGradient(0,top,0,floor2);gg.addColorStop(0,rcRgba(light?'#1B4332':'#FAF7F2',.16));gg.addColorStop(1,rcRgba(light?'#1B4332':'#FAF7F2',.04));x.fillStyle=gg;x.beginPath();x.roundRect(x0,top,colW2,floor2-top,[18,18,0,0]);x.fill();
        x.fillStyle=muted;x.fillRect(x0,top,colW2,5);x.textAlign='center';x.fillStyle=j===0?acc:ink;x.font='900 '+Math.round((j===0?140:100)*K)+'px '+PF;x.fillText(String(p.place),cxm,top+(j===0?160:120)*K);
        x.fillStyle=muted;rcFit(x,T(LB[j]).toUpperCase(),colW2-16,Math.round(22*K),'800',IT,14);x.fillText(T(LB[j]).toUpperCase(),cxm,top+(j===0?204:160)*K);
        var ny=top-(j===0?60:48)*K;rcFit(x,p.name,colW2-10,Math.round((j===0?56:42)*K),'900',PF,22);x.fillStyle=ink;x.fillText(p.name,cxm,ny);x.fillStyle=muted;x.font='700 '+Math.round(24*K)+'px '+IT;x.fillText(p.value+' '+r.unit,cxm,ny+38*K);
        if(j===0&&trophy){var th=(story?200:140)*K,tw=th*120/130;x.save();x.translate(cxm,ny-80*K-th/2);x.rotate(Math.PI);x.drawImage(trophy,-tw/2,-th/2,tw,th);x.restore();}
        x.textAlign='left';});
      x.fillStyle=ink;x.font='italic 400 '+Math.round(34*K)+'px '+PF;x.textAlign='center';x.fillText(T('Next time, the trophy goes the right way up.'),W/2,BOT-80*K,W-pad*2);x.textAlign='left';
    } else if(c&&c.rows){
      // a list card (the big hand club, the big hands of the day): 8 rows a card
      y=head(RC_ICON[c.k]||'牌',c.title,T(c.nick)+(c.page?'  ·  '+c.page[0]+'/'+c.page[1]:''),false,y)+(story?90:64)*K;
      var x1=W-pad,rh=Math.min(story?150:118,Math.floor((BOT-70*K-y)/8));
      x.globalAlpha=.95;x.fillStyle=ink;x.fillRect(pad,y-14,x1-pad,2.5);x.globalAlpha=1;
      c.rows.forEach(function(rw,i){var ry=y+i*rh,cy=ry+rh/2;if(i>0){x.globalAlpha=.14;x.fillStyle=ink;x.fillRect(pad,ry,x1-pad,2);x.globalAlpha=1;}
        x.textBaseline='middle';
        if(c.k==='biglist'||c.k==='bigclub'){x.textAlign='right';x.fillStyle=acc;x.font='900 '+Math.round(60*K)+'px '+PF;x.fillText(rw[1],x1-8,cy);var cw3=x.measureText(rw[1]).width;
          x.textAlign='left';rcFit(x,rw[0],x1-pad-cw3-40,Math.round(40*K),'900',PF,22);x.fillStyle=ink;x.fillText(rw[0],pad,cy-rh*.13);x.fillStyle=muted;rcFit(x,String(rw[2]).split(' · ').map(T).join(' · '),x1-pad-cw3-40,Math.round(24*K),'600',IT,14);x.fillText(String(rw[2]).split(' · ').map(T).join(' · '),pad,cy+rh*.24);}
        else{x.textAlign='left';rcFit(x,rw[0],x1-pad,Math.round(38*K),'700',IT,20);x.fillStyle=ink;x.fillText(rw[0],pad,cy-rh*.15);rcFit(x,rw[1],x1-pad,Math.round(26*K),'400',IT,15);x.fillStyle=muted;x.fillText(rw[1],pad,cy+rh*.22);}
        x.textBaseline='alphabetic';x.textAlign='left';});
      if(c.more){x.fillStyle=muted;x.font='600 '+Math.round(26*K)+'px '+IT;x.fillText(T('and '+c.more+' more'),pad,y+c.rows.length*rh+46*K);}
    } else {
      y=head(RC_ICON[c.k]||'牌',c.title,c.nick,c.fun,y,c.tie)+(story?150:118)*K;
      // the name (a pair or a table of four, smaller)
      x.fillStyle=ink;var nsz=c.many?52:c.k==='hot'?56:c.k==='ping'?70:c.k==='bigpat'?84:92;x.font='900 '+Math.round(nsz*K)+'px '+PF;var nl=rcWrap(x,c.name,W-pad*2);if(nl.length>2){x.font='900 '+Math.round(nsz*.75*K)+'px '+PF;nl=rcWrap(x,c.name,W-pad*2);}
      var nls=parseFloat(x.font.split(' ')[1]);nl.slice(0,3).forEach(function(l){x.fillText(l,pad,y);y+=nls*1.1;});
      // the number, huge
      var hy2=Math.max(y+(story?290:220)*K,H*(story?.54:.56)),heroS;
      var hero=T(c.big!=null?c.big:c.value),text=!/^[+\-−]?[\d.,]+%?$|^\d+\/\d+$/.test(hero);
      if(text){heroS=rcFit(x,hero,W-pad*2,Math.round(120*K),'900',PF,56);x.fillStyle=acc;x.fillText(hero,pad,hy2);}
      else{heroS=rcFit(x,hero,W-pad*2,Math.round((story?320:270)*K),'900',PF,90);x.fillStyle=acc;x.fillText(hero,pad-6,hy2);}
      var yy=hy2+(text?70:92)*K;
      if(c.unit){x.fillStyle=ink;x.font='700 '+Math.round(44*K)+'px '+IT;x.fillText(T(c.unit),pad,yy);yy+=62*K;}
      if(c.line){x.fillStyle=ink;x.font='italic 400 '+Math.round(36*K)+'px '+PF;rcWrap(x,'“'+T(c.line)+'”',W-pad*2).slice(0,2).forEach(function(l){x.fillText(l,pad,yy);yy+=46*K;});yy+=8*K;}
      x.fillStyle=muted;x.font='400 '+Math.round(29*K)+'px '+IT;
      if(c.detail)rcWrap(x,String(c.detail).split(' · ').map(T).join(' · '),W-pad*2).slice(0,c.k==='bigpat'?3:2).forEach(function(l){x.fillText(l,pad,yy);yy+=40*K;});
      if(c.sub){x.font='600 '+Math.round(25*K)+'px '+IT;x.fillText(String(c.sub).split(' · ').map(T).join('  ·  '),pad,yy+4*K);}
      if(tiles.length){var tw=Math.min(66,(W-pad*2)/tiles.length),th=tw*220/174,ty=BOT-74*K-th;timg.forEach(function(m,i){if(m)x.drawImage(m,pad+i*tw,ty,tw-3,th);});}
    }
    // ---- footer: logo and handle on the left, the tagline on the right ----
    var fy=BOT-18;x.textBaseline='middle';x.font='600 '+Math.round(24*K)+'px '+IT;x.fillStyle=muted;var hx=pad;
    if(logo){var lh=34*K,lw=lh*(logo.naturalWidth/logo.naturalHeight||1);x.drawImage(logo,pad,fy-lh/2,lw,lh);hx=pad+lw+12;}
    x.fillText('@tiles.by.tiles',hx,fy);x.textAlign='right';x.fillText('Play. Learn. Connect.',W-pad,fy);x.textAlign='left';x.textBaseline='alphabetic';
  });
}RC_ICON.month = '月'; RC_ICON.partner = '友'; RC_ICON.collect = '集'; RC_ICON.session = '場'; RC_ICON.busy = '忙'; RC_ICON.rajin = '勤'; RC_ICON.champ = '冠'; RC_ICON.year = '年'; RC_ICON.venue = '館'; RC_ICON.newbie = '新';
Object.assign(RC_DEF, { month: 'forest', partner: 'cream', collect: 'midnight', session: 'red', busy: 'red', rajin: 'forest', champ: 'black', venue: 'midnight', newbie: 'cream' });
function keysOf() { var r = CUR, n = r.top ? r.top.length : 0, pg = []; if (n > 4) for (var q = 0; q * 8 < n; q++) pg.push('top' + q);
  return ['cover'].concat(r.stats ? ['stats'] : []).concat(n >= 3 && r.podium !== false ? ['podium'] : []).concat(pg).concat((r.cards || []).map(function (c, i) { return String(i); })); }
function kindOf(key) { if (/^top\d+$/.test(key)) return 'top'; if (isNaN(+key)) return key; var c = CUR.cards[+key]; return c ? c.k : ''; }
function themeOf(key) { return ST.theme[key] || RC_DEF[kindOf(key)] || 'forest'; }
function rcTiles(t) {
  var out = []; (t.m || []).forEach(function (m) { var n = m[0] === 'k' ? 4 : 3, id = m[1]; if (m[0] === 'c') { for (var k = 0; k < 3; k++) out.push(RC_TILE[id + k]); } else for (var k = 0; k < n; k++) out.push(RC_TILE[id]); });
  var h = (t.h || []).slice(), wi = h.indexOf(t.w); if (wi >= 0) h.splice(wi, 1); h.sort(function (a, b) { return a - b; }); if (wi >= 0) h.push(t.w);
  h.forEach(function (id) { out.push(RC_TILE[id]); }); (t.f || []).forEach(function (q) { out.push(RC_TILE[q < 34 ? 34 + q : q]); });
  return out.filter(Boolean);
}
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
var CSS = '.yr{margin-top:16px}.card>.yr,#yrP>.yr{margin-top:0}.yr-h{display:flex;justify-content:space-between;align-items:center;gap:12px}.yr-h h3{margin:0}'
  + '.yr-note{font-size:13px;color:var(--muted);margin:4px 0 12px}'
  + '.yr-row{display:flex;gap:10px;overflow-x:auto;padding:2px 2px 8px;scroll-snap-type:x mandatory;scrollbar-width:thin}'
  + '.yr-th{flex:none;width:128px;aspect-ratio:4/5;border:0;padding:0;border-radius:12px;overflow:hidden;background:var(--line,#e6ddcb);cursor:pointer;scroll-snap-align:start;box-shadow:0 1px 3px rgba(0,0,0,.12)}'
  + '.yr-th img{width:100%;height:100%;object-fit:cover;display:block}'
  + '.yr-b{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:36px;padding:0 14px;border-radius:16px;border:1px solid var(--line,#cfc5b2);background:var(--surface,#fff);color:var(--text,#1B4332);font:500 13px/1 inherit;cursor:pointer}'
  + '.yr-b.p{background:var(--accent,#2D6A4F);border-color:var(--accent,#2D6A4F);color:var(--onaccent,#FAF7F2)}.yr-b[disabled]{opacity:.5}'
  + '.yr-ov{position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:90;display:flex;align-items:flex-end;justify-content:center}'
  + '.yr-sh{background:var(--surface,#fff);color:var(--text,#1B4332);width:100%;max-width:520px;max-height:92vh;overflow:auto;border-radius:20px 20px 0 0;padding:18px 18px calc(18px + env(safe-area-inset-bottom))}'
  + '@media(min-width:700px){.yr-ov{align-items:center}.yr-sh{border-radius:20px}}'
  + '.yr-sh h3{margin:0 0 10px}.yr-chips{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 10px}.yr-chip{min-height:34px;padding:0 14px;border-radius:999px;border:1px solid var(--line,#cfc5b2);background:transparent;color:inherit;font:500 13px inherit;cursor:pointer}'
  + '.yr-chip[aria-pressed=true]{background:var(--accent,#2D6A4F);border-color:var(--accent,#2D6A4F);color:var(--onaccent,#FAF7F2)}'
  + '.yr-sw{display:flex;gap:10px;margin:0 0 12px}.yr-sw button{width:34px;height:34px;border-radius:50%;border:2px solid var(--line,#cfc5b2);cursor:pointer;padding:0}.yr-sw button[aria-pressed=true]{outline:3px solid var(--accent,#2D6A4F);outline-offset:2px}'
  + '.yr-prev{display:flex;justify-content:center}.yr-prev canvas{width:100%;max-width:340px;height:auto;border-radius:12px;box-shadow:0 2px 10px rgba(0,0,0,.18)}'
  + '.yr-acts{display:flex;gap:8px;margin-top:12px}.yr-acts .yr-b{flex:1}';
function css() { if (document.getElementById('yr-css')) return; var s = document.createElement('style'); s.id = 'yr-css'; s.textContent = CSS; document.head.appendChild(s); }
var HOST = null, BUSY = false;
function thumbs() {
  if (BUSY || !CUR || !HOST) return; BUSY = true;
  var keys = keysOf(), cv = document.createElement('canvas');
  (function next(i) {
    if (i >= keys.length) { BUSY = false; return; }
    var k = keys[i], id = k + themeOf(k), put = function () { HOST.querySelectorAll('img[data-yr="' + k + '"]').forEach(function (im) { if (im.getAttribute('src') !== ST.th[id]) im.src = ST.th[id]; }); };
    if (ST.th[id]) { put(); next(i + 1); return; }
    rcDraw(cv, k, 'post').then(function () { ST.th[id] = cv.toDataURL('image/jpeg', .86); put(); next(i + 1); });
  })(0);
}
function close() { var o = document.getElementById('yrOv'); if (o) o.remove(); }
function sheetHtml(inner) { close(); var o = document.createElement('div'); o.id = 'yrOv'; o.className = 'yr-ov'; o.innerHTML = '<div class="yr-sh" role="dialog" aria-modal="true">' + inner + '</div>'; document.body.appendChild(o);
  o.addEventListener('click', function (e) { if (e.target === o) close(); var b = e.target.closest('[data-yr-a]'); if (b) act(b.getAttribute('data-yr-a'), b.getAttribute('data-v')); }); return o; }
function shareSheet() {
  var k = ST.key, th = themeOf(k);
  sheetHtml('<h3>Share</h3><div class="yr-chips">' + [['post', 'Post 4:5'], ['story', 'Story 9:16']].map(function (f) { return '<button type="button" class="yr-chip" data-yr-a="fmt" data-v="' + f[0] + '" aria-pressed="' + (ST.fmt === f[0]) + '">' + f[1] + '</button>'; }).join('') + '</div>'
    + '<div class="yr-sw">' + Object.keys(RC_THEMES).map(function (n) { return '<button type="button" data-yr-a="th" data-v="' + n + '" aria-pressed="' + (th === n) + '" aria-label="' + n + '" style="background:' + RC_THEMES[n].sw + '"></button>'; }).join('') + '</div>'
    + '<div class="yr-prev"><canvas id="yrCv"></canvas></div>'
    + '<div class="yr-acts"><button type="button" class="yr-b p" data-ic="export" data-yr-a="send">Share</button><button type="button" class="yr-b" data-ic="download-simple" data-yr-a="save">Save image</button><button type="button" class="yr-b" data-yr-a="close">Close</button></div>');
  rcDraw(document.getElementById('yrCv'), k, ST.fmt);
}
function fname(k) { return (CUR.file || 'tbt-recap') + '-' + (keysOf().indexOf(k) + 1) + '-' + kindOf(k) + '-' + ST.fmt + '.png'; }
function blob() { var cv = document.getElementById('yrCv'); return new Promise(function (ok) { cv.toBlob(ok, 'image/png'); }); }
function download(b, name) { var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }
var ALL = { fmt: 'post', busy: false, done: 0, n: 0 };
function allSheet() {
  sheetHtml('<h3>Download all</h3><p class="yr-note" style="margin-top:0">Every recap card as a picture, in one ZIP.</p><div class="yr-chips">' + [['post', 'Post 4:5'], ['story', 'Story 9:16']].map(function (f) { return '<button type="button" class="yr-chip" data-yr-a="allfmt" data-v="' + f[0] + '" aria-pressed="' + (ALL.fmt === f[0]) + '">' + f[1] + '</button>'; }).join('') + '</div>'
    + (ALL.busy ? '<p class="yr-note" role="status">Making card ' + ALL.done + ' of ' + ALL.n + '…</p>' : '')
    + '<div class="yr-acts"><button type="button" class="yr-b p" data-ic="file-zip" data-yr-a="allgo"' + (ALL.busy ? ' disabled' : '') + '>Download ZIP</button><button type="button" class="yr-b" data-yr-a="close">Close</button></div>');
}
function allGo() {
  if (ALL.busy) return; var keys = keysOf(), cv = document.createElement('canvas'), files = [];
  ALL.busy = true; ALL.done = 0; ALL.n = keys.length; allSheet();
  (function next(i) {
    if (i >= keys.length) { download(rcZip(files), (CUR.file || 'tbt-recap') + '-' + ALL.fmt + '.zip'); ALL.busy = false; allSheet(); return; }
    rcDraw(cv, keys[i], ALL.fmt).then(function () { return new Promise(function (ok) { cv.toBlob(ok, 'image/png'); }); }).then(function (b) { return b.arrayBuffer(); }).then(function (buf) {
      files.push({ name: (i + 1 < 10 ? '0' : '') + (i + 1) + '-' + kindOf(keys[i]) + '.png', data: new Uint8Array(buf) }); ALL.done = i + 1; var st = document.querySelector('#yrOv [role=status]'); if (st) st.textContent = 'Making card ' + ALL.done + ' of ' + ALL.n + '…'; next(i + 1);
    }).catch(function () { ALL.busy = false; allSheet(); });
  })(0);
}
function act(a, v) {
  if (a === 'close') { close(); return; }
  if (a === 'open') { ST.key = v; shareSheet(); return; }
  if (a === 'fmt') { ST.fmt = v; shareSheet(); return; }
  if (a === 'th') { ST.theme[ST.key] = v; shareSheet(); thumbs(); return; }
  if (a === 'save') { blob().then(function (b) { download(b, fname(ST.key)); }); return; }
  if (a === 'send') { blob().then(function (b) { var f = new File([b], fname(ST.key), { type: 'image/png' }); if (navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f], title: CUR.heading || 'Recap' }).catch(function () { }); else download(b, fname(ST.key)); }); return; }
  if (a === 'all') { allSheet(); return; }
  if (a === 'allfmt') { ALL.fmt = v; allSheet(); return; }
  if (a === 'allgo') { allGo(); return; }
}
var LABEL = { cover: 'Cover', stats: 'In numbers', podium: 'Podium', top: 'Standings' };
function mount(el, deck) {
  css(); if (CUR !== deck) ST.th = {}; CUR = deck; HOST = el;
  var keys = keysOf();
  el.innerHTML = '<section class="yr">' + (deck.noHead ? '' : '<div class="yr-h"><h3>' + esc(deck.heading || 'Recap') + '</h3><button type="button" class="yr-b" data-ic="file-zip" data-yr-a="all">Download all</button></div>'
    + '<p class="yr-note">' + esc(deck.note || 'Tap a card to share it') + '</p>')
    + '<div class="yr-row">' + keys.map(function (k) { var c = isNaN(+k) ? null : deck.cards[+k];
      return '<button type="button" class="yr-th" data-yr-a="open" data-v="' + k + '" aria-label="' + esc(c ? c.title : LABEL[kindOf(k)] || k) + '"><img data-yr="' + k + '" alt=""></button>'; }).join('') + '</div></section>';
  if (!el.__yr) { el.__yr = 1; el.addEventListener('click', function (e) { var b = e.target.closest('[data-yr-a]'); if (b) act(b.getAttribute('data-yr-a'), b.getAttribute('data-v')); }); }
  thumbs();
}
// the words of the cards in Indonesian, for the public pages (the admin page stays English)
if (window.TBTI18N) TBTI18N.add({ exact: { 'Download all': 'Unduh semua', 'Tap a card to share it': 'Ketuk kartu untuk membagikan', 'Share': 'Bagikan', 'Save image': 'Simpan gambar', 'Close': 'Tutup', 'Download ZIP': 'Unduh ZIP',
  'Every recap card as a picture, in one ZIP.': 'Semua kartu recap sebagai gambar, dalam satu ZIP.', 'Pattern made most often': 'Pola paling sering', 'Rarest pattern': 'Pola paling langka', 'Just for fun': 'Seru-seruan', 'Tied': 'Seri',
  'hands played': 'hand dimainkan', 'tables': 'meja', 'hands': 'hand', 'points': 'poin', 'wind rounds': 'wind round', 'sessions': 'sesi', 'players': 'pemain',
  'My year in numbers': 'Tahunku dalam angka', 'At the table': 'Di meja', 'hands won': 'hand menang', 'win rate': 'win rate', 'deal-ins': 'deal-in', 'net score, TBT modes': 'net score, mode TBT', 'first places at a table': 'juara 1 di meja',
  'Biggest hand of my year': 'Hand terbesarku tahun ini', 'My best session': 'Sesi terbaikku', 'My month': 'Bulan terbaikku', 'The best month of the year': 'Bulan terbaik tahun ini', 'net score': 'net score',
  'Hot streak': 'Lagi panas', 'Most hands won in a row': 'Menang beruntun terbanyak', 'hands in a row': 'hand beruntun', 'My pattern collection': 'Koleksi polaku', 'Different patterns this year': 'Pola berbeda tahun ini', 'patterns': 'pola', 'pattern': 'pola',
  'My table mate': 'Teman semejaku', 'Shared the most tables with me': 'Paling sering semeja denganku', 'tables together': 'meja bersama', 'My hardest session': 'Sesi terberatku', 'Every session teaches something': 'Setiap sesi ada pelajarannya', 'Year recap': 'Recap tahunan', 'Count': 'Hitung', 'net score': 'net score', 'Your year at the table as share cards. Pick a year.': 'Tahunmu di meja sebagai kartu siap dibagikan. Pilih tahunnya.' } });
window.TBTYR = { mount: mount, draw: function (cv, deck, key, fmt) { CUR = deck; return rcDraw(cv, key, fmt || 'post'); }, keys: function (deck) { CUR = deck; return keysOf(); } };
})();
