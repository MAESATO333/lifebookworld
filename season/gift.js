/* LIFE BOOK：季節のプレゼント（MITSUさん 2026-11-28「季節のプレゼントを用意したい！ クリスマスツリーや、他に何でも」→「①＋②＋③ぜんぶ」）
   ① みんなで飾るツリー（12/18〜25）：友だちが「かざり」を1つずつ贈ると、Life Home のツリーがにぎやかになる。
      クリスマスを祝う家は「クリスマスツリー」、祝わない家（イスラム・ユダヤ・ヒンドゥーなど）は「冬のひかりの木」（星ではなく雪の結晶）。
   ② ペットの季節のプレゼント：行事の間は、おもちゃ・おしゃれ・ベッドが その行事の品になる（食べ物は安全のため変えない）。
   ③ 季節のお花：お花をえらぶ画面に「いまの季節のお花」の列。行事の間は、その行事のお花。行事の「どんな日？」と俳句の例も。
   絵は全部この中の小さな SVG。見えていない時は、ツリーの光を止める（固まらないように）。 */
(function(){
  if(window.lbSeaGift) return;
  var D=document;
  function S(){ return window.lbSeason||null; }
  function EV(){ var s=S(); return s&&s.ev||null; }
  function E(s){ try{ return typeof esc==='function'?esc(s):String(s); }catch(e){ return String(s); } }
  function jst(){ var d=new Date(Date.now()+9*3600e3); return { y:d.getUTCFullYear(), m:d.getUTCMonth()+1, d:d.getUTCDate() }; }
  function test(){ try{ var q=(location.search.match(/[?&]season=([a-z_]+)/)||[])[1]||sessionStorage.getItem('lb.seaTest')||''; return q; }catch(e){ return ''; } }
  function day(){ var t=jst(); return t.y+String(t.m).padStart(2,'0')+String(t.d).padStart(2,'0'); }

  /* ===== ① みんなで飾るツリー ===== */
  // 飾れる期間（日本時間 12/18〜12/25）。届くのは 12/31 まで受けとる
  // MITSUさん 2026-11-28「今日から、クリスマスの雰囲気にして！」→ 11/28〜12/25
  function inWin(){ var t=jst(); return (t.m===11&&t.d>=28)||(t.m===12&&t.d<=25); }
  function treeOn(){ var q=test(); if(q==='off') return false; if(q==='xmas'||q==='xmas_o') return true; return inWin(); }
  function treeGet(){ var t=jst(); return (t.m===11&&t.d>=28)||t.m===12 || test()==='xmas' || test()==='xmas_o'; }
  // この人生でクリスマスを祝うか（国と宗教。season.js と同じ決め方）
  function xHome(){ try{ var s=S(), c=JSON.parse(localStorage.getItem('lb.seaCtx')||'null'); return !!(s&&c&&s.keysFor(c).indexOf('xmas')>=0); }catch(e){ return false; } }
  function isX(){ var e=EV(); if(e) return /^xmas/.test(e.k); if(test()==='xmas'||test()==='xmas_o') return true; return inWin()&&xHome(); }
  // かざり12種（番号は友だちに送るので、ふやす時は後ろに足す）
  var ORN=[['赤い玉','🔴'],['金の玉','🟡'],['青い玉','🔵'],['ベル','🔔'],['リボン','🎀'],['くつした','🧦'],['キャンディ','🍬'],['ジンジャークッキー','🍪'],['雪の結晶','❄️'],['松ぼっくり','🌰'],['小さなプレゼント','🎁'],['ハート','💗']];
  function oSVG(o,x,y,r){ var F=function(v){ return (+v).toFixed(1); }; x=F(x); y=F(y); var k=r/6, g='<g transform="translate('+x+','+y+') scale('+k.toFixed(3)+')">';
    switch(o){
      case 0: case 1: case 2: { var c=['#E8505B','#F2C94C','#5B8DEF'][o], c2=['#B83240','#C99A1A','#3560B8'][o]; g+='<rect x="-1.4" y="-7.6" width="2.8" height="2" fill="#C9B26A"/><circle r="6" fill="'+c+'" stroke="'+c2+'" stroke-width=".7"/><circle cx="-2" cy="-2.2" r="1.8" fill="#fff" opacity=".55"/>'; break; }
      case 3: g+='<path d="M-5 3 Q-5 -6 0 -6 Q5 -6 5 3 L6 4 L-6 4 Z" fill="#F2C94C" stroke="#C99A1A" stroke-width=".7"/><circle cy="5" r="1.6" fill="#C99A1A"/><path d="M-2 -7 Q0 -9 2 -7" stroke="#E8505B" stroke-width="1.2" fill="none"/>'; break;
      case 4: g+='<path d="M0 0 L-6 -4 L-6 4 Z M0 0 L6 -4 L6 4 Z" fill="#E8505B" stroke="#B83240" stroke-width=".6"/><path d="M0 0 L-3 7 M0 0 L3 7" stroke="#E8505B" stroke-width="1.6"/><circle r="1.8" fill="#B83240"/>'; break;
      case 5: g+='<path d="M-3 -6 L3 -6 L3 2 Q3 6 -1 6 L-5 6 Q-7 6 -7 4 Q-7 2 -5 2 L-3 2 Z" fill="#E8505B" stroke="#B83240" stroke-width=".6"/><rect x="-3.6" y="-7.4" width="7.2" height="3" rx="1.2" fill="#fff" stroke="#E6DDE2" stroke-width=".4"/>'; break;
      case 6: g+='<path d="M2 7 L2 -3 Q2 -7 -1.5 -7 Q-5 -7 -5 -3.5" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M2 7 L2 -3 Q2 -7 -1.5 -7 Q-5 -7 -5 -3.5" stroke="#E8505B" stroke-width="3" fill="none" stroke-linecap="round" stroke-dasharray="2 2"/>'; break;
      case 7: g+='<circle cy="-4" r="3" fill="#C98A4E"/><path d="M-2.4 -1.6 L-6 1 L-5 2.6 L-2.6 1.4 L-3.6 6.6 L-1.6 7 L0 3.4 L1.6 7 L3.6 6.6 L2.6 1.4 L5 2.6 L6 1 L2.4 -1.6 Z" fill="#C98A4E"/><circle cx="-1" cy="-4.4" r=".6" fill="#3A2A20"/><circle cx="1" cy="-4.4" r=".6" fill="#3A2A20"/><circle cy="1" r=".7" fill="#fff"/><circle cy="3.2" r=".7" fill="#fff"/>'; break;
      case 8: g+='<g stroke="#fff" stroke-width="1.3" stroke-linecap="round"><path d="M0 -6.5 L0 6.5 M-5.6 -3.2 L5.6 3.2 M-5.6 3.2 L5.6 -3.2"/></g><g stroke="#9CC7F0" stroke-width=".6"><path d="M0 -6.5 L0 6.5 M-5.6 -3.2 L5.6 3.2 M-5.6 3.2 L5.6 -3.2"/></g><circle r="1.4" fill="#fff"/>'; break;
      case 9: g+='<ellipse rx="4" ry="6" fill="#8A5A32"/><path d="M-3.6 -2 L3.6 -2 M-4 1 L4 1 M-3.4 4 L3.4 4 M-2 -4.6 L2 -4.6" stroke="#5A3A1E" stroke-width=".8"/><path d="M0 -6 L0 -8" stroke="#5A3A1E" stroke-width="1"/>'; break;
      case 10: g+='<rect x="-5" y="-4" width="10" height="9" rx="1" fill="#3FA36B" stroke="#2A7A4E" stroke-width=".6"/><rect x="-1" y="-4" width="2" height="9" fill="#F2C94C"/><path d="M0 -4 Q-4 -8 -3 -4 M0 -4 Q4 -8 3 -4" stroke="#F2C94C" stroke-width="1.2" fill="none"/>'; break;
      case 11: g+='<path d="M0 6 Q-7 0 -6 -3 Q-5 -7 0 -3.5 Q5 -7 6 -3 Q7 0 0 6 Z" fill="#FF8FAB" stroke="#E0457A" stroke-width=".7"/><circle cx="-2.6" cy="-3" r="1.2" fill="#fff" opacity=".6"/>'; break;
    } return g+'</g>'; }
  // ツリーの上の かざる場所（30か所）
  var SL=[[120,62],[108,78],[132,80],[96,96],[120,98],[144,94],[86,116],[108,114],[132,118],[154,112],[100,134],[124,138],[146,132],[76,146],[94,154],[118,158],[140,154],[162,150],[82,174],[104,178],[128,180],[150,176],[172,170],[70,196],[92,200],[116,204],[140,202],[164,198],[110,124],[136,166]];
  function treeSVG(L,x,big){ L=L||[]; var w=240, h=270, s='<svg viewBox="0 0 '+w+' '+h+'" class="sgt-svg" role="img" aria-label="'+(x?'クリスマスツリー':'冬のひかりの木')+'"><defs><linearGradient id="sgtBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+(x?'#2E3E6E':'#3A4C7A')+'"/><stop offset="1" stop-color="#8FA6D8"/></linearGradient></defs>';
    s+='<rect width="'+w+'" height="'+h+'" rx="18" fill="url(#sgtBg)"/>';
    for(var i=0;i<18;i++){ var sx=(Math.sin(i*12.9898)*43758.5453)%1; sx=Math.abs(sx); var sy=Math.abs((Math.sin(i*78.233)*43758.5453)%1); s+='<circle cx="'+(sx*w).toFixed(0)+'" cy="'+(sy*170).toFixed(0)+'" r="'+(i%3?1:1.6)+'" fill="#fff" opacity="'+(i%2?.5:.8)+'"/>'; }
    s+='<ellipse cx="120" cy="252" rx="118" ry="22" fill="#F4F8FF"/><ellipse cx="120" cy="246" rx="70" ry="8" fill="#E2EBF8"/>';
    s+='<rect x="111" y="214" width="18" height="22" fill="#8A5A32"/><path d="M98 232 L142 232 L138 252 L102 252 Z" fill="'+(x?'#E8505B':'#5B8DEF')+'" stroke="rgba(0,0,0,.15)"/><rect x="96" y="229" width="48" height="6" rx="2" fill="#F2C94C"/>';
    s+='<path d="M120 40 L62 214 L178 214 Z" fill="#2F8A4E"/><path d="M120 40 L80 130 L160 130 Z" fill="#3AA05C"/><path d="M120 40 L96 96 L144 96 Z" fill="#46B26A"/>';
    s+='<path d="M76 178 Q120 196 168 172" stroke="#3AA05C" stroke-width="10" fill="none" opacity=".5"/>';
    s+='<path d="M96 100 Q120 112 146 98 M84 140 Q122 156 158 136 M72 188 Q120 206 170 182" stroke="#F2C94C" stroke-width="2" fill="none" stroke-dasharray="1 4" stroke-linecap="round"/>';
    var LC=['#FFE27A','#FF8FAB','#7FD3F7','#B6F09C','#FFB86B'], lp=[[104,104],[134,106],[92,146],[116,150],[148,144],[80,192],[106,198],[132,198],[158,188],[120,74]];
    lp.forEach(function(p,j){ s+='<circle class="sgt-lt" style="animation-delay:'+(-j*.37).toFixed(2)+'s" cx="'+p[0]+'" cy="'+p[1]+'" r="2.4" fill="'+LC[j%LC.length]+'"/>'; });
    L.slice(0,SL.length).forEach(function(it,j){ var p=SL[j]; s+=oSVG(+it.o||0,p[0],p[1],big?7.4:7); });
    if(x) s+='<path d="M120 22 L125 35 L139 35 L128 43 L132 57 L120 49 L108 57 L112 43 L101 35 L115 35 Z" fill="#FFD93D" stroke="#E0A800" stroke-width="1.2"/>';
    else s+='<g transform="translate(120,40)" stroke-linecap="round"><path d="M0 -16 L0 16 M-14 -8 L14 8 M-14 8 L14 -8" stroke="#fff" stroke-width="3.4"/><path d="M0 -16 L0 16 M-14 -8 L14 8 M-14 8 L14 -8" stroke="#9CC7F0" stroke-width="1.2"/><circle r="3.4" fill="#fff"/></g>';
    var nb=Math.min(5,Math.floor(L.length/3)), bx=[[78,238,'#E8505B'],[150,240,'#3FA36B'],[62,246,'#5B8DEF'],[168,248,'#F2C94C'],[88,250,'#A67CE0']];
    for(var b=0;b<nb;b++){ var q=bx[b]; s+='<rect x="'+(q[0]-9)+'" y="'+(q[1]-8)+'" width="18" height="14" rx="2" fill="'+q[2]+'"/><rect x="'+(q[0]-1.5)+'" y="'+(q[1]-8)+'" width="3" height="14" fill="#fff" opacity=".8"/>'; }
    return s+'</svg>'; }
  var KEY='sg.orn';
  function tData(){ var y=jst().y, d=null; try{ d=store.get(KEY,null); }catch(e){} if(!d||d.y!==y) d={ y:y, L:[], ids:[] }; d.L=Array.isArray(d.L)?d.L:[]; d.ids=Array.isArray(d.ids)?d.ids:[]; return d; }
  function tSave(d){ try{ store.set(KEY,d); }catch(e){} }
  function mineN(d){ return d.L.filter(function(x){ return x.me; }).length; }
  var css='\
.sgt{margin:12px 0;padding:12px 14px 14px;border-radius:18px;background:linear-gradient(135deg,#fff,#F1FBF4);border:2px solid #BFE6CB;box-shadow:0 3px 0 #DDF2E3;color:#4A3D55}\
.sgt h3{margin:0 0 6px;font-size:17px;color:#2F7A4A}\
.sgt .sgt-w{display:flex;gap:12px;align-items:flex-start}\
.sgt .sgt-art{flex:0 0 46%;max-width:240px}\
.sgt-svg{display:block;width:100%;height:auto}\
.sgt .sgt-r{flex:1;min-width:0;font-size:14px;line-height:1.6}\
.sgt .sgt-by{display:flex;flex-wrap:wrap;gap:4px;margin:6px 0}\
.sgt .sgt-by span{background:#fff;border:1px solid #DCEFE2;border-radius:999px;padding:1px 8px;font-size:12.5px}\
.sgt .sgt-b,.sgd .sgt-b{display:block;width:100%;min-height:44px;margin:6px 0 0;border:0;border-radius:999px;background:#FF8FAB;color:#fff;font:inherit;font-size:15px;font-weight:700;cursor:pointer}\
.sgt .sgt-b.s2,.sgd .sgt-b.s2{background:#fff;color:#D0457A;border:2px solid #FFC9D9}\
.sgt small,.sgd small{display:block;color:#7A6E86;font-size:12.5px}\
.sgt-lt{animation:sgtTw 1.8s ease-in-out infinite}\
@keyframes sgtTw{0%,100%{opacity:.35}50%{opacity:1}}\
.sgt-paused .sgt-lt{animation-play-state:paused}\
@media (max-width:420px){.sgt .sgt-w{flex-direction:column;align-items:stretch}.sgt .sgt-art{flex:none;max-width:260px;margin:0 auto;width:78%}}\
@media (prefers-reduced-motion:reduce){.sgt-lt{animation:none}}\
.sgd h3{margin:0 96px 8px 0;font-size:18px;color:#2F7A4A}\
.sgd .sgd-st{margin:10px 0;padding:10px 12px;border-radius:14px;background:#F7FBF8;border:1px solid #DCEFE2}\
.sgd .sgd-st h4{margin:0 0 6px;font-size:15px}\
.sgd select{width:100%;min-height:44px;font:inherit;font-size:16px;border-radius:12px;border:2px solid #DCEFE2;padding:0 10px;background:#fff}\
.sgd .sgd-g{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}\
.sgd .sgd-o{display:flex;flex-direction:column;align-items:center;gap:2px;min-height:64px;padding:4px 2px;border:2px solid #E6EEF0;border-radius:12px;background:#fff;font:inherit;font-size:11.5px;line-height:1.25;color:#4A3D55;cursor:pointer}\
.sgd .sgd-o.on{border-color:#FF8FAB;background:#FFF0F5}\
.sgd .sgd-o svg{width:34px;height:34px}\
.sgd .sgd-msg{margin:8px 0;padding:8px 10px;border-radius:12px;background:#FFF5E0;font-size:14px}\
.sgd .sgd-art{max-width:300px;margin:0 auto}\
.fl-sea{background:linear-gradient(135deg,#fff,#FFF3F6);border-radius:14px;padding:6px 8px;margin:8px 0}\
.fl-sea .fl-gr-h b{color:#D0457A}\
.pg-sea{display:block;margin:4px 0 0;color:#2F7A4A;font-size:12.5px}';
  function addCss(){ if(D.getElementById('sg-css')) return; var s=D.createElement('style'); s.id='sg-css'; s.textContent=css; (D.head||D.documentElement).appendChild(s); }
  var io=null; try{ io=new IntersectionObserver(function(es){ es.forEach(function(e){ e.target.classList.toggle('sgt-paused',!e.isIntersecting); }); }); }catch(e){}
  function tName(){ return isX()?'みんなで飾るクリスマスツリー':'みんなで飾る 冬のひかりの木'; }
  function cardHTML(){ var d=tData(), x=isX(), fr=d.L.filter(function(i){ return !i.me; }), mn=3-mineN(d);
    var by=fr.slice(-12).map(function(i){ return '<span>'+ORN[+i.o||0][1]+' '+E(i.by||'友だち')+'さん</span>'; }).join('');
    return '<section class="sgt" data-sgt="1"><h3>'+(x?'🎄 ':'❄️ ')+tName()+'</h3><div class="sgt-w"><div class="sgt-art">'+treeSVG(d.L,x)+'</div><div class="sgt-r">'
      +(fr.length?'<b>'+fr.length+'こ</b>のかざりが、友だちから届きました！<div class="sgt-by">'+by+'</div>':'友だちが「かざり」を贈ってくれると、木がどんどん にぎやかになります。')
      +'<small>12月25日まで。友だちの木にも、1人に1日1つ かざりを贈れます。</small>'
      +'<button type="button" class="sgt-b" data-sgt-give="1">🎁 友だちの木に かざりを贈る</button>'
      +(mn>0?'<button type="button" class="sgt-b s2" data-sgt-self="1">'+(x?'⭐':'❄️')+' じぶんでも飾る（あと'+mn+'つ）</button>':'')
      +'<button type="button" class="sgt-b s2" data-sgt-alb="1">📒 アルバムに保存</button></div></div></section>'; }
  function place(){ try{ if(!treeOn()) return; var app=D.getElementById('app'); if(!app) return; var lb=app.querySelector('section.lbn'); if(!lb) return; var old=app.querySelector('[data-sgt]');
      if(old&&old._v===tVer) return; addCss(); var w=D.createElement('div'); w.innerHTML=cardHTML(); var n=w.firstChild; n._v=tVer; if(old) old.replaceWith(n); else { var sc=app.querySelector('[data-sea]'); if(sc&&sc.nextElementSibling===lb) sc.insertAdjacentElement('afterend',n); else lb.insertAdjacentElement('beforebegin',n); } if(io) io.observe(n); }catch(e){} }
  var tVer=1; function bump(){ tVer++; place(); }
  // 贈る画面
  var G={ to:'', o:-1, msg:'' };
  function friends(){ try{ return (typeof flFriends==='function'?flFriends():store.get(KEY_FRIEND,[])).filter(function(f){ return f&&f.id; }); }catch(e){ return []; } }
  function sentK(id){ return id+'|'+day(); }
  function isSent(id){ try{ return !!(store.get('sg.sent',{})[sentK(id)]); }catch(e){ return false; } }
  function grid(sel,attr){ return '<div class="sgd-g">'+ORN.map(function(o,i){ return '<button type="button" class="sgd-o'+(sel===i?' on':'')+'" data-'+attr+'="'+i+'"><svg viewBox="-9 -9 18 18">'+oSVG(i,0,0,6.6)+'</svg>'+o[0]+'</button>'; }).join('')+'</div>'; }
  function giveHTML(){ var fr=friends();
    var opts=fr.length?'<option value="">Higher Self名を選ぶ</option>'+fr.map(function(f){ var s=isSent(f.id); return '<option value="'+E(f.id)+'"'+(G.to===f.id?' selected':'')+(s?' disabled':'')+'>'+E(f.by||'友だち')+'さん'+(s?'（きょうは贈りました）':'')+'</option>'; }).join(''):'<option value="">（友だちがまだいません）</option>';
    return '<div class="sgd"><h3>🎁 友だちの木に かざりを贈る</h3>'+(G.msg?'<p class="sgd-msg" role="status">'+E(G.msg)+'</p>':'')
      +'<section class="sgd-st"><h4>1. 贈る人をえらんでね</h4><select id="sgdTo">'+opts+'</select><small>1人に1日1つまで贈れます。</small></section>'
      +'<section class="sgd-st"><h4>2. かざりをえらんでね</h4>'+grid(G.o,'sgd-o')+'</section>'
      +'<button type="button" class="sgt-b" data-sgd-send="1">'+(G.o>=0?ORN[G.o][1]+' '+ORN[G.o][0]+'を贈る':'🎁 贈る')+'</button></div>'; }
  function selfHTML(){ var d=tData(), x=isX(), mn=3-mineN(d);
    return '<div class="sgd"><h3>'+(x?'⭐':'❄️')+' じぶんでも飾る</h3><div class="sgd-art">'+treeSVG(d.L,x,1)+'</div>'+(G.msg?'<p class="sgd-msg" role="status">'+E(G.msg)+'</p>':'')
      +(mn>0?'<p>あと<b>'+mn+'つ</b> 飾れます。押すと、すぐ木に飾ります。</p>'+grid(-1,'sgd-me'):'<p>じぶんで飾れるのは3つまでです。あとは、友だちから届くのを楽しみにしてね。</p>')+'</div>'; }
  function open(h){ if(typeof gsZoomOpen==='function') gsZoomOpen(h); }
  function on(){ try{ return typeof fbOnline==='function'&&fbOnline()&&typeof FB!=='undefined'&&FB&&FB.D; }catch(e){ return false; } }
  async function send(){ var sel=D.getElementById('sgdTo'); if(sel) G.to=sel.value;
    if(!G.to){ G.msg='まず、贈る人をえらんでね。'; open(giveHTML()); return; } if(G.o<0){ G.msg='かざりを えらんでね。'; open(giveHTML()); return; }
    if(isSent(G.to)){ G.msg='この人には、きょうはもう贈りました。また明日ね。'; open(giveHTML()); return; }
    if(!on()){ G.msg='いまサーバーに つながっていません。少しまってから、もう一度押してね。'; try{ if(typeof fbStart==='function') fbStart(); }catch(e){} open(giveHTML()); return; }
    var b=D.querySelector('[data-sgd-send]'); if(b){ b.disabled=true; b.textContent='おくっています…'; }
    var f=friends().find(function(x){ return x.id===G.to; })||{}, me=myId(), by=String(store.get(KEY_ME,'')||'').slice(0,20);
    try{ await Promise.race([FB.D.setDoc(FB.D.doc(FB.db,'ids',String(G.to),'orn',me+'_'+day()),{ from:me, by:by, o:G.o, t:Date.now() }), new Promise(function(_,rj){ setTimeout(function(){ rj({ code:'timeout' }); },15000); })]);
      var s=store.get('sg.sent',{}), keep={}; Object.keys(s).forEach(function(k){ if(k.slice(-8)===day()) keep[k]=1; }); keep[sentK(G.to)]=1; store.set('sg.sent',keep);
      G.msg=(f.by||'友だち')+'さんの木に、'+ORN[G.o][1]+' '+ORN[G.o][0]+'を贈りました！'; G.to=''; G.o=-1; open(giveHTML());
    }catch(e){ var c=String(e&&(e.code||e.message)||e); G.msg=c.indexOf('permission')>=0?'まだ贈れません（サーバーの準備中です）。':'うまく届きませんでした。少しまってから、もう一度押してね。'; open(giveHTML()); } }
  D.addEventListener('click',function(e){ var t=e.target; if(!t||!t.closest) return; var b;
    if((b=t.closest('[data-sgt-give]'))){ e.preventDefault(); G.msg=''; G.o=-1; open(giveHTML()); return; }
    if((b=t.closest('[data-sgt-self]'))){ e.preventDefault(); G.msg=''; open(selfHTML()); return; }
    if((b=t.closest('[data-sgt-alb]'))){ e.preventDefault(); albSave(); return; }
    if((b=t.closest('[data-sgd-o]'))){ e.preventDefault(); var sel=D.getElementById('sgdTo'); if(sel) G.to=sel.value; G.o=+b.dataset.sgdO; G.msg=''; open(giveHTML()); return; }
    if((b=t.closest('[data-sgd-send]'))){ e.preventDefault(); send(); return; }
    if((b=t.closest('[data-sgd-me]'))){ e.preventDefault(); var d=tData(); if(mineN(d)>=3) return; var o=+b.dataset.sgdMe; d.L.push({ o:o, by:String(store.get(KEY_ME,'')||'じぶん').slice(0,20), t:Date.now(), me:1 }); tSave(d); G.msg=ORN[o][1]+' '+ORN[o][0]+'を飾りました！'; open(selfHTML()); bump(); return; }
  },true);
  // アルバム（📒 アルバム に「🎄 ツリー」として入る）
  function albSave(){ var d=tData(), A=[]; try{ A=store.get('sg.alb',[]); }catch(e){} if(!Array.isArray(A)) A=[]; var t=new Date();
    A.push({ t:Date.now(), x:isX()?1:0, L:d.L.slice(0,SL.length).map(function(i){ return { o:+i.o||0, by:String(i.by||'').slice(0,20) }; }), c:t.getFullYear()+'年'+(t.getMonth()+1)+'月'+t.getDate()+'日・'+tName()+'（かざり'+d.L.length+'こ）' });
    if(A.length>20) A=A.slice(-20); try{ store.set('sg.alb',A); }catch(e){} try{ pgToast('📒 アルバムに保存しました'); }catch(e){} }
  function hookAlb(){ try{ if(typeof HSA_TY==='undefined'||typeof hsAlbItems!=='function'||hsAlbItems._sg) return false;
      HSA_TY.xtree='🎄 ツリー'; if(typeof HSA_F!=='undefined'&&!HSA_F.some(function(f){ return f[0]==='xtree'; })) HSA_F.push(['xtree','🎄 ツリー']);
      var oI=hsAlbItems; window.hsAlbItems=hsAlbItems=function(){ var L=oI.apply(this,arguments); try{ (store.get('sg.alb',[])||[]).forEach(function(a){ L.push({ ty:'xtree', t:+a.t||0, x:a }); }); L.sort(function(a,b){ return b.t-a.t; }); }catch(e){} return L; }; hsAlbItems._sg=1;
      var oA=hsAlbArt; window.hsAlbArt=hsAlbArt=function(it){ if(it&&it.ty==='xtree') return treeSVG(it.x.L,!!it.x.x,1); return oA.apply(this,arguments); };
      var oC=hsAlbCap; window.hsAlbCap=hsAlbCap=function(it){ var r=oC.apply(this,arguments); if(it&&it.ty==='xtree'&&it.x.c) r+='<br>'+E(String(it.x.c).replace(/^\d+年\d+月\d+日・?/,'').slice(0,60)); return r; };
      return true; }catch(e){ return false; } }
  // 届いたかざりを受けとる（12/18〜12/31 の間だけ見張る＝読む回数を少なく）
  var lis=false, lisT=0;
  function listen(){ if(lis||!treeGet()||!on()) return; if(Date.now()<lisT) return; var me=myId(); lis=true;
    try{ FB.D.onSnapshot(FB.D.collection(FB.db,'ids',me,'orn'),function(snap){ var d=tData(), nu=[];
        snap.forEach(function(x){ var v=x.data()||{}; if(d.ids.indexOf(x.id)>=0) return; var o=+v.o; if(!(o>=0&&o<ORN.length)) return; nu.push({ id:x.id, o:o, by:String(v.by||'友だち').slice(0,20), t:+v.t||Date.now() }); });
        if(nu.length){ nu.forEach(function(g){ d.L.push({ o:g.o, by:g.by, t:g.t }); d.ids.push(g.id); }); d.ids=d.ids.slice(-200); tSave(d); var g=nu[nu.length-1];
          try{ pgToast(nu.length>1?(isX()?'🎄 ':'❄️ ')+'木に、'+nu.length+'つのかざりが届きました！':(isX()?'🎄 ':'❄️ ')+g.by+'さんから、木に「'+ORN[g.o][1]+' '+ORN[g.o][0]+'」が届きました！'); }catch(e){} bump(); }
        snap.forEach(function(x){ try{ FB.D.deleteDoc(FB.D.doc(FB.db,'ids',me,'orn',x.id)); }catch(e){} });
      },function(err){ lis=false; lisT=Date.now()+5*60e3; try{ console.warn('[sea-gift] かざりを読めませんでした',err&&err.code||err); }catch(e){} }); }catch(e){ lis=false; lisT=Date.now()+5*60e3; } }

  /* ===== ② ペットの季節のプレゼント ===== */
  // 行事（帽子の種類 hk と行事 k）ごとの品。食べ物は安全のため入れない。fish＝水の生き物（金魚・クジラなど）
  var PET={
    xmas:{ n:'クリスマス', toy:{ all:['🧦 くつしたのおもちゃ','🔔 ベルのおもちゃ','🎁 プレゼント箱のおもちゃ'], fish:['🎄 水そうのミニツリー'] }, wear:{ all:['🧣 赤と緑のマフラー','🎀 クリスマスのリボン'], fish:['⭐ 水そうの星かざり'] }, bed:{ all:['🎄 ツリー柄のベッド','🧺 赤いクッションのかご'], fish:['❄️ 雪いろのかくれ家'] } },
    shogatsu:{ n:'お正月', toy:{ all:['🔴 てまりのおもちゃ','🪁 小さなたこ'], fish:['🎍 水そうの門松かざり'] }, wear:{ all:['🎀 紅白のリボン','🧣 和柄のバンダナ'], fish:['🎀 水そうの紅白かざり'] }, bed:{ all:['🟥 和柄のざぶとん'] } },
    setsubun:{ n:'節分', toy:{ all:['👹 鬼のぬいぐるみ'] }, wear:{ all:['🎀 福のリボン'] } },
    hina:{ n:'ひな祭り', toy:{ all:['🌸 桃の花のボール'] }, wear:{ all:['🌸 桃の花のかざり'] }, bed:{ all:['🌸 桃色のクッション'] } },
    kodomo:{ n:'こどもの日', toy:{ all:['🎏 こいのぼりのおもちゃ'], fish:['🎏 水そうのこいのぼり'] }, wear:{ all:['🎏 こいのぼり柄のバンダナ'] }, bed:{ all:['🍃 かしわの葉のマット'] } },
    tanabata:{ n:'七夕', toy:{ all:['🎋 ささかざりのおもちゃ'], fish:['🎋 水そうのささかざり'] }, wear:{ all:['⭐ 星のリボン'] }, bed:{ all:['🌌 天の川のブランケット'] } },
    halloween:{ n:'ハロウィン', toy:{ all:['🎃 かぼちゃのおもちゃ','👻 おばけのぬいぐるみ'], fish:['🎃 水そうのかぼちゃ'] }, wear:{ all:['🦇 コウモリのリボン','🧡 オレンジのバンダナ'] }, bed:{ all:['🎃 かぼちゃのベッド'] } },
    newyear:{ n:'新年', toy:{ all:['🎉 パーティーボール'] }, wear:{ all:['✨ キラキラのリボン'] } },
    lunar:{ n:'旧正月', toy:{ all:['🏮 ちょうちんのおもちゃ'] }, wear:{ all:['🧧 赤いリボン'] }, bed:{ all:['🏮 赤いクッション'] } },
    calm:{ n:'お祝い', toy:{ all:['✨ キラキラボール'] }, wear:{ all:['🌼 花のかざり'] }, bed:{ all:['🌙 星もようのクッション'] } }
  };
  function petSet(){ var e=EV(); if(!e&&isX()) e={ k:'xmas', ic:'🎄' }; if(!e) return null; var k=e.k==='xmas_o'?'xmas':e.k; return PET[k]||PET.calm; }
  var WATER={ fish:1, whale:1 };
  function seaItems(k,pet){ var P=petSet(); if(!P||!P[k]) return null; var sk=''; try{ sk=pgKindOf(pet); }catch(e){} var T=P[k]; if(WATER[sk]) return T.fish||null; if(sk==='eagle'||sk==='hawk'){ if(k==='bed') return null; } return T.all||null; }
  function hookPet(){ try{ if(typeof pgItem!=='function'||pgItem._sg) return false;
      var oI=pgItem; window.pgItem=pgItem=function(k,pet){ var L=seaItems(k,pet); if(L&&L.length) return L[Math.floor(Math.random()*L.length)]; return oI.apply(this,arguments); }; pgItem._sg=1;
      var oB=pgBtns; window.pgBtns=pgBtns=function(p){ var h=oB.apply(this,arguments); try{ var P=petSet(), e=EV()||(isX()?{ ic:'🎄' }:null); if(h&&P&&e) h+='<small class="pg-sea">'+e.ic+' '+P.n+'の間は、🧸おもちゃ・🎀おしゃれ・🛏️ベッドが 季節のプレゼントになります</small>'; }catch(_){} return h; };
      return true; }catch(e){ return false; } }

  /* ===== ③ 季節のお花 ===== */
  // 行事ごと（なければ月ごと）のお花。[名前, 色]。名前は FL の名前と同じ
  var FLS={
    xmas:['クリスマス',[['ポインセチア','r'],['クリスマスローズ','w'],['シクラメン','r'],['バラ','r'],['もみの枝','G'],['ヒイラギ','G'],['南天','G']]],
    shogatsu:['お正月',[['梅','r'],['椿（ツバキ）','r'],['水仙（スイセン）','w'],['キク','y'],['松の枝','G'],['南天','G']]],
    newyear:['新年',[['バラ','w'],['ラナンキュラス','y'],['水仙（スイセン）','w'],['ユーカリ','e']]],
    lunar:['旧正月',[['梅','r'],['水仙（スイセン）','w'],['桃の花','p'],['南天','G']]],
    setsubun:['節分',[['梅','w'],['椿（ツバキ）','r'],['水仙（スイセン）','y']]],
    hina:['ひな祭り',[['桃の花','p'],['菜の花','y'],['桜','p']]],
    kodomo:['こどもの日',[['菖蒲（ショウブ）','v'],['花菖蒲（ハナショウブ）','v'],['カーネーション','r']]],
    tanabata:['七夕',[['朝顔（アサガオ）','b'],['アジサイ','a'],['ヒマワリ','y'],['笹','G']]],
    halloween:['ハロウィン',[['マリーゴールド','o'],['チョコレートコスモス','k'],['コスモス','p'],['キク','o']]],
    muertos:['死者の日',[['マリーゴールド','o'],['キク','o']]],
    diwali:['ディワリ',[['マリーゴールド','o'],['蓮（ハス）','p']]],
    holi:['ホーリー',[['マリーゴールド','y'],['バラ','P'],['ヒマワリ','y']]],
    songkran:['ソンクラーン',[['蓮（ハス）','p'],['睡蓮（スイレン）','w']]]
  };
  var FLM={ 1:['冬',[['梅','r'],['椿（ツバキ）','r'],['水仙（スイセン）','w'],['シクラメン','p']]], 2:['冬',[['梅','p'],['椿（ツバキ）','p'],['菜の花','y'],['クリスマスローズ','p']]], 3:['春',[['桜','p'],['桃の花','p'],['菜の花','y'],['チューリップ','r']]], 4:['春',[['桜','p'],['チューリップ','y'],['ラナンキュラス','p']]], 5:['初夏',[['カーネーション','r'],['バラ','p'],['花菖蒲（ハナショウブ）','v']]], 6:['梅雨',[['アジサイ','a'],['ガクアジサイ','b'],['花菖蒲（ハナショウブ）','v']]], 7:['夏',[['ヒマワリ','y'],['朝顔（アサガオ）','b'],['蓮（ハス）','p']]], 8:['夏',[['ヒマワリ','y'],['ハイビスカス','r'],['睡蓮（スイレン）','w']]], 9:['秋',[['コスモス','p'],['キバナコスモス','o'],['キク','y']]], 10:['秋',[['コスモス','p'],['マリーゴールド','o'],['チョコレートコスモス','k']]], 11:['秋',[['キク','y'],['コスモス','w'],['バラ','r']]], 12:['冬',[['ポインセチア','r'],['シクラメン','r'],['椿（ツバキ）','r'],['クリスマスローズ','w']]] };
  function flSet(){ var e=EV()||(isX()?{ k:'xmas', ic:'🎄' }:null), k=e?(e.k==='xmas_o'?'xmas':e.k):''; if(k&&FLS[k]) return { t:(e.ic||'')+' '+FLS[k][0]+'のお花', L:FLS[k][1] }; var m=FLM[jst().m]; return { t:'🌸 いまの季節（'+m[0]+'）のお花', L:m[1] }; }
  function flSeaHTML(pk){ try{ var s=flSet(), h=''; s.L.forEach(function(x){ var i=-1; for(var j=0;j<FL.length;j++) if(FL[j].n===x[0]){ i=j; break; } if(i<0) return; var f=FL[i], c=f.c.indexOf(x[1])>=0?x[1]:f.c[0], on=pk.items.some(function(y){ return y.f===i&&y.c===c; });
        h+='<button type="button" class="fl-gc'+(on?' on':'')+'" data-fl-add="'+i+'.'+c+'" aria-label="'+E(f.n)+'・'+E(FL_PAL[c][1])+'"><svg viewBox="0 0 40 40" width="44" height="44">'+flHead(f.s,flC(c),20,19,13)+'</svg><span>'+E(f.n.replace(/（.*）/,''))+'</span></button>'; });
      return h?'<div class="fl-gr fl-sea"><p class="fl-gr-h"><b>'+s.t+'</b><span class="fl-gr-s">押すと花束に入ります →</span></p><div class="fl-gr-l">'+h+'</div></div>':''; }catch(e){ return ''; } }
  // 行事の「どんな日？」と俳句の例（5・7・5）
  var OCC={ xmas:['メリークリスマス',['ゆきのよる','ひかりのなかで','くりすます']], shogatsu:['あけましておめでとう',['はるがきた','ことしもいっしょ','わらおうね']], newyear:['あけましておめでとう',['はるがきた','ことしもいっしょ','わらおうね']], lunar:['あけましておめでとう',['はるがきた','ことしもいっしょ','わらおうね']], halloween:['ハッピーハロウィン',['おばけたち','かぼちゃのよるに','あつまろう']], tanabata:['七夕の夜に',['ほしのかわ','ねがいをこめて','ささにゆれ']], hina:['ひな祭り',['もものはな','ひなのまつりに','ほほえんで']], kodomo:['こどもの日',['こいのぼり','そらをおよいで','げんきよく']] };
  function hookFl(){ try{ if(typeof flPickHTML!=='function'||flPickHTML._sg) return false;
      var oP=flPickHTML; window.flPickHTML=flPickHTML=function(){ var h=oP.apply(this,arguments); try{ var pk=flPick(), r=flSeaHTML(pk); if(r){ var i=h.indexOf('<div class="fl-gr">'); h=i>=0?h.slice(0,i)+r+h.slice(i):h+r; } }catch(e){} return h; }; flPickHTML._sg=1;
      var e=EV()||(isX()?{ k:'xmas' }:null), k=e?(e.k==='xmas_o'?'xmas':e.k):''; if(k&&OCC[k]&&typeof FL_OCC!=='undefined'){ var o=OCC[k]; if(FL_OCC.indexOf(o[0])<0) FL_OCC.splice(1,0,o[0]); if(typeof FL_OCC_H!=='undefined'&&!FL_OCC_H[o[0]]) FL_OCC_H[o[0]]=[o[1]]; }
      return true; }catch(err){ return false; } }

  var hooked={ a:0, p:0, f:0 };
  function tick(){ if(D.hidden) return; if(!hooked.a) hooked.a=hookAlb(); if(!hooked.p) hooked.p=hookPet(); if(!hooked.f) hooked.f=hookFl(); if(EV()||treeOn()) addCss(); place(); listen(); }
  setInterval(tick,1500); setTimeout(tick,400);
  window.lbSeaGift={ treeSVG:treeSVG, ORN:ORN, place:place };
})();
