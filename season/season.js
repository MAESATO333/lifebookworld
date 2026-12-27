/* LIFE BOOK：季節のイベント（MITSUさん 2026-11-23「すぐ実装してほしい」）
   お正月・節分・ひな祭り・こどもの日・七夕・ハロウィン・クリスマスの期間だけ、
   空と街に飾り（ガーランド・雪・花びら・星など）、ペットに季節の帽子、Life Home に小さなお知らせ。
   絵は全部この中の小さな SVG と CSS。画面に見えていない時は動きを止める（固まらないように）。
   試し見：URL に ?season=xmas などを付ける（そのタブの間だけ）。 */
(function(){
  if(window.lbSeason) return;
  // 見た目（key → かざり）。s/e = 毎年同じ日（日本時間）。dt = 年ごとに変わる日 [年,月,日,前の日数,後の日数]
  var EV=[
    { k:'shogatsu', n:'お正月', ic:'🎍', s:[12,31], e:[1,7],  msg:'あけまして おめでとうございます！', g:['#E8505B','#FFFFFF','#E8B83A'], p:'gold', side:['🎍','🎍'], hat:'鏡もち', hk:'shogatsu' },
    { k:'setsubun', n:'節分',   ic:'👹', s:[2,1],   e:[2,3],  msg:'鬼は外、福は内！', g:['#E8505B','#3E7BD6','#FFD93D'], p:'bean', side:['👹','🫘'], hat:'鬼のつの', hk:'setsubun' },
    { k:'hina',     n:'ひな祭り', ic:'🎎', s:[2,26], e:[3,3],  msg:'ひな祭りです。桃の花が咲きました', g:['#FF8FAB','#FFFFFF','#9BDE7E'], p:'petal', side:['🎎','🌸'], hat:'かんむり', hk:'hina' },
    { k:'kodomo',   n:'こどもの日', ic:'🎏', s:[5,1], e:[5,5],  msg:'こどもの日です。こいのぼりが泳いでいます', g:['#3E7BD6','#E8505B','#3FA36B'], p:'koi', side:['🎏','🍃'], hat:'かぶと', hk:'kodomo' },
    { k:'tanabata', n:'七夕',   ic:'🎋', s:[7,1],   e:[7,7],  msg:'七夕です。夜空に天の川', g:['#FFD93D','#7FD3F7','#A67CE0'], p:'star', side:['🎋','✨'], hat:'お星さま', hk:'tanabata' },
    { k:'halloween',n:'ハロウィン', ic:'🎃', s:[10,25], e:[10,31], msg:'ハッピー ハロウィン！', g:['#FF9F43','#6B4FA0','#3A3540'], p:'bat', side:['🎃','🍬'], hat:'まじょの帽子', hk:'halloween' },
    { k:'xmas',     n:'クリスマス', ic:'🎄', s:[11,28], e:[12,25], /* MITSUさん 2026-11-28「今日から、クリスマスの雰囲気にして！」（前は 12/18 から） */ msg:'メリー クリスマス！', g:['#E8505B','#3FA36B','#FFD93D'], p:'snow', side:['🎄','🎁'], hat:'サンタの帽子', hk:'xmas' },
    { k:'xmas_o',   n:'クリスマス', ic:'🎄', s:[1,5], e:[1,7], msg:'メリー クリスマス！（1月7日のクリスマス）', g:['#E8505B','#3FA36B','#FFD93D'], p:'snow', side:['🎄','🕯️'], hat:'サンタの帽子', hk:'xmas' },
    { k:'newyear',  n:'新年', ic:'🎉', s:[12,31], e:[1,3], msg:'ハッピー ニューイヤー！', g:['#FFD93D','#A67CE0','#7FD3F7'], p:'gold', side:['🎉','🎆'], hat:'パーティーの帽子', hk:'party' },
    { k:'lunar',    n:'旧正月', ic:'🧧', dt:[[2027,2,6],[2028,1,26],[2029,2,13]], b:1, a:6, msg:'旧正月です。新しい年、おめでとう！', g:['#E8505B','#F2C94C','#E8505B'], p:'gold', side:['🏮','🧧'], hat:'赤いぼうし', hk:'lunar' },
    { k:'ramadan',  n:'ラマダン', ic:'🌙', dt:[[2027,2,8],[2028,1,28],[2029,1,16]], b:0, a:29, msg:'ラマダンの月です。日が沈むと、家族で食事をします', g:['#F2C94C','#3FA36B','#F2C94C'], p:'star', side:['🏮','🌙'], hat:'', hk:'' },
    { k:'eidf',     n:'イード', ic:'🌙', dt:[[2027,3,10],[2028,2,26],[2029,2,14]], b:0, a:2, msg:'イード・ムバラク！ ラマダン明けのお祝いです', g:['#3FA36B','#F2C94C','#FFFFFF'], p:'star', side:['🏮','🍬'], hat:'お花のかんむり', hk:'flower' },
    { k:'eida',     n:'犠牲祭（イード）', ic:'🌙', dt:[[2027,5,17],[2028,5,5],[2029,4,24]], b:0, a:3, msg:'イード・ムバラク！ 家族や親戚が集まるお祝いです', g:['#3FA36B','#F2C94C','#FFFFFF'], p:'star', side:['🏮','🍬'], hat:'お花のかんむり', hk:'flower' },
    { k:'diwali',   n:'ディワリ', ic:'🪔', dt:[[2027,10,29],[2028,10,17],[2029,11,5]], b:2, a:2, msg:'ディワリ、光のお祭りです', g:['#FF9F43','#F2C94C','#E8505B'], p:'star', side:['🪔','🪔'], hat:'マリーゴールドのかんむり', hk:'marigold' },
    { k:'holi',     n:'ホーリー', ic:'🎨', dt:[[2027,3,22],[2028,3,11],[2029,3,1]], b:1, a:1, msg:'ホーリー、色のお祭りです', g:['#FF8FAB','#FFD93D','#7FD3F7','#9BDE7E'], p:'color', side:['🎨','🌸'], hat:'お花のかんむり', hk:'flower' },
    { k:'hanukkah', n:'ハヌカ', ic:'🕎', dt:[[2026,12,4],[2027,12,24],[2028,12,12],[2029,12,1]], b:0, a:8, msg:'ハヌカ、光のお祭りです', g:['#3E7BD6','#FFFFFF','#7FD3F7'], p:'star', side:['🕯️','✨'], hat:'お花のかんむり', hk:'flower' },
    { k:'muertos',  n:'死者の日', ic:'🌼', s:[10,31], e:[11,2], msg:'死者の日。マリーゴールドで、家族の祭壇を飾ります', g:['#FF9F43','#A67CE0','#E8505B'], p:'mari', side:['🌼','🕯️'], hat:'マリーゴールドのかんむり', hk:'marigold' },
    { k:'genna',    n:'ゲンナ（クリスマス）', ic:'✨', s:[1,6], e:[1,7], msg:'ゲンナ（エチオピアのクリスマス）です', g:['#3FA36B','#F2C94C','#E8505B'], p:'star', side:['🕯️','✨'], hat:'お花のかんむり', hk:'flower' },
    { k:'enku',     n:'エンクタタシュ（新年）', ic:'🌼', s:[9,10], e:[9,12], msg:'エチオピアの新年です。黄色い花がさきました', g:['#F2C94C','#3FA36B','#E8505B'], p:'mari', side:['🌼','🌼'], hat:'お花のかんむり', hk:'marigold' },
    { k:'songkran', n:'ソンクラーン', ic:'💦', s:[4,13], e:[4,15], msg:'ソンクラーン（水かけ祭り）。新しい年です', g:['#7FD3F7','#FFFFFF','#FF8FAB'], p:'drop', side:['💦','🌸'], hat:'お花のかんむり', hk:'flower' }
  ];
  // Channel の国（id）と宗教で、その人生で祝う行事を決める
  var EA=['cn','tw','hk','mo','kr','kp','vn','sg','mn','jp'], XNO=['muslim','jewish','hindu','buddhist','cn_folk'];
  function keysFor(c){ var z=(c&&c.z)||'', r=(c&&c.rel)||''; var K=[];
    var xmasOK = r==='catholic'||r==='christian_p'||r==='christian_ng'||(r==='orthodox'&&['ro','bg','gr','cy'].indexOf(z)>=0)||(r==='secular'&&EA.indexOf(z)<0);
    if(z==='jp'){ K.push('shogatsu','setsubun','hina','kodomo','tanabata'); if(['muslim','jewish','hindu'].indexOf(r)<0) K.push('halloween','xmas'); }
    else {
      if(['us','ca','ie','gb'].indexOf(z)>=0&&XNO.indexOf(r)<0) K.push('halloween');
      if(xmasOK) K.push('xmas');
      if(r==='orthodox'&&['ro','bg','gr','cy'].indexOf(z)<0) K.push('xmas_o');
      if(z==='et'&&r!=='muslim') K.push('genna','enku');
      if(EA.indexOf(z)>=0||r==='cn_folk') K.push('lunar');
      if(r==='muslim') K.push('ramadan','eidf','eida');
      if(r==='hindu') K.push('diwali','holi');
      if(r==='jewish') K.push('hanukkah');
      if(z==='mx'&&r!=='muslim') K.push('muertos');
      if(['th','la','mm','kh'].indexOf(z)>=0) K.push('songkran');
      K.push('newyear');
    }
    if(z==='jp'&&r&&r!=='jp_buddhist'){ if(r==='muslim') K.push('ramadan','eidf','eida'); if(r==='hindu') K.push('diwali','holi'); if(r==='jewish') K.push('hanukkah'); }
    return K; }
  function jst(){ var d=new Date(Date.now()+9*3600e3); return { y:d.getUTCFullYear(), m:d.getUTCMonth()+1, d:d.getUTCDate() }; }
  function inR(t,a,b){ var v=t.m*100+t.d, A=a[0]*100+a[1], B=b[0]*100+b[1]; return A<=B ? (v>=A&&v<=B) : (v>=A||v<=B); }
  function dayN(y,m,d){ return Math.floor(Date.UTC(y,m-1,d)/864e5); }
  function now(e){ var t=jst(); if(e.dt){ var n=dayN(t.y,t.m,t.d); for(var i=0;i<e.dt.length;i++){ var c=dayN(e.dt[i][0],e.dt[i][1],e.dt[i][2]); if(n>=c-(e.b||0)&&n<=c+(e.a||0)){ e._end=new Date((c+(e.a||0))*864e5); return true; } } return false; } return inR(t,e.s,e.e); }
  function byK(k){ for(var i=0;i<EV.length;i++) if(EV[i].k===k) return EV[i]; return null; }
  var CTX=null; try{ CTX=JSON.parse(localStorage.getItem('lb.seaCtx')||'null'); }catch(e){}
  function pick(){ var q=''; try{ q=(location.search.match(/[?&]season=([a-z_]+)/)||[])[1]||''; if(q) sessionStorage.setItem('lb.seaTest',q); else q=sessionStorage.getItem('lb.seaTest')||''; }catch(e){}
    if(q==='off') return null; if(q){ var f=byK(q); if(f) return f; }
    // みんなの街（Gateway）は、クリスマスの期間はだれが見てもクリスマス（MITSUさん 2026-11-28）。Channel の部屋・ペット・カードは国と宗教のまま
    // 2026-12-27 MITSUさん「みんなの街は、クリスマスバージョンは止めてね」「1日には、お正月バージョン開始してね」→ みんなの街は 1/1〜1/7 だれが見てもお正月。1月のクリスマス（正教）は、みんなの街には出さない
    if(window.LB_SEA_GW){ var gx=byK('xmas'), t0=jst(); if(t0.m===1&&t0.d<=7) return byK('shogatsu'); if(CTX){ var K0=keysFor(CTX); for(var j0=0;j0<K0.length;j0++){ if(K0[j0]==='xmas_o') continue; var e0=byK(K0[j0]); if(e0&&now(e0)) return e0; } } return gx&&now(gx)?gx:null; }
    if(!CTX) return null; var K=keysFor(CTX); for(var j=0;j<K.length;j++){ var e=byK(K[j]); if(e&&now(e)) return e; } return null; }
  var E=pick();
  function endTxt(e){ if(e.dt){ var x=e.dt[e.dt.length>1?1:0], d=e._end||new Date((dayN(x[0],x[1],x[2])+(e.a||0))*864e5); return (d.getUTCMonth()+1)+'月'+d.getUTCDate()+'日'; } return e.e[0]+'月'+e.e[1]+'日'; }
  // ---- ペットの帽子（頭のいちばん上にのせる。顔にはかからない） ----
  function hatSVG(x,y,sz){ if(!E) return ''; var k=sz/12, T='<g transform="translate('+x.toFixed(1)+','+y.toFixed(1)+') scale('+k.toFixed(3)+')" class="sea-hat">', g='';
    switch(E.hk){
      case 'xmas': g='<path d="M-6 0 L6 0 L3.2 -9.5 Q1 -13 -1 -9 Z" fill="#E8505B" stroke="#B83240" stroke-width=".6"/><rect x="-7" y="-2.4" width="14" height="3.2" rx="1.6" fill="#fff" stroke="#E6DDE2" stroke-width=".4"/><circle cx="-1.6" cy="-10.4" r="2" fill="#fff" stroke="#E6DDE2" stroke-width=".4"/>'; break;
      case 'halloween': g='<ellipse cx="0" cy="-.6" rx="7.6" ry="1.8" fill="#4A3270"/><path d="M-4.4 -1 L4.4 -1 L2.2 -9 Q1 -13.5 4.5 -13.5 Q.2 -12 -.6 -9 Z" fill="#6B4FA0" stroke="#4A3270" stroke-width=".5"/><rect x="-4.2" y="-3.6" width="8.2" height="2" fill="#FF9F43"/>'; break;
      case 'shogatsu': g='<ellipse cx="0" cy="-1.6" rx="6" ry="2.2" fill="#fff" stroke="#E2D8CC" stroke-width=".5"/><ellipse cx="0" cy="-4.6" rx="4.4" ry="1.9" fill="#fff" stroke="#E2D8CC" stroke-width=".5"/><circle cx="0" cy="-7.6" r="1.9" fill="#FF9F43"/><path d="M.6 -9.2 Q2.6 -10.6 3.4 -9 Q1.8 -8.6 .6 -9.2 Z" fill="#3FA36B"/>'; break;
      case 'setsubun': g='<path d="M-6.4 0 L-2.6 0 L-5 -10 Z" fill="#FFD93D" stroke="#C99A1A" stroke-width=".6"/><path d="M2.6 0 L6.4 0 L5 -10 Z" fill="#FFD93D" stroke="#C99A1A" stroke-width=".6"/><path d="M-6 -2.6 L-3 -2.6 M-5.6 -5.4 L-3.8 -5.4 M3 -2.6 L6 -2.6 M3.8 -5.4 L5.6 -5.4" stroke="#C99A1A" stroke-width=".9"/>'; break;
      case 'hina': g='<path d="M-5 0 L5 0 L5.4 -5 L2.7 -2.6 L0 -6.4 L-2.7 -2.6 L-5.4 -5 Z" fill="#F2C94C" stroke="#C99A1A" stroke-width=".5"/><circle cx="0" cy="-1.4" r="1" fill="#E8505B"/><circle cx="-5.4" cy="-5.4" r=".8" fill="#FF8FAB"/><circle cx="5.4" cy="-5.4" r=".8" fill="#FF8FAB"/><circle cx="0" cy="-6.9" r=".8" fill="#FF8FAB"/>'; break;
      case 'kodomo': g='<path d="M-7 0 L7 0 L0 -9 Z" fill="#7FD3F7" stroke="#3E7BD6" stroke-width=".6"/><path d="M-7 0 L-5 -5 L-3.2 -1.6 Z M7 0 L5 -5 L3.2 -1.6 Z" fill="#3E7BD6"/><rect x="-6.4" y="-1.6" width="12.8" height="1.8" fill="#fff" stroke="#3E7BD6" stroke-width=".4"/>'; break;
      case 'party': g='<path d="M-4.6 0 L4.6 0 L0 -12 Z" fill="#A67CE0" stroke="#6B4FA0" stroke-width=".5"/><path d="M-3 -4 L3 -4 M-1.6 -8 L1.6 -8" stroke="#FFD93D" stroke-width="1.4"/><circle cx="0" cy="-12.4" r="1.7" fill="#FF8FAB"/>'; break;
      case 'lunar': g='<path d="M-5.6 0 Q-5.6 -6.6 0 -6.6 Q5.6 -6.6 5.6 0 Z" fill="#E8505B" stroke="#B83240" stroke-width=".5"/><rect x="-6.2" y="-1.4" width="12.4" height="1.8" fill="#F2C94C"/><circle cx="0" cy="-7.4" r="1.3" fill="#F2C94C"/>'; break;
      case 'flower': g='<path d="M-6 -.6 Q0 -3 6 -.6" stroke="#3FA36B" stroke-width="1.1" fill="none"/><circle cx="-4.6" cy="-1.6" r="1.7" fill="#FF8FAB"/><circle cx="-1.6" cy="-2.6" r="1.7" fill="#FFD93D"/><circle cx="1.6" cy="-2.6" r="1.7" fill="#A67CE0"/><circle cx="4.6" cy="-1.6" r="1.7" fill="#FF8FAB"/>'; break;
      case 'marigold': g='<path d="M-6 -.6 Q0 -3 6 -.6" stroke="#3FA36B" stroke-width="1.1" fill="none"/><circle cx="-4.6" cy="-1.6" r="1.8" fill="#FF9F43"/><circle cx="-1.6" cy="-2.6" r="1.8" fill="#F2C94C"/><circle cx="1.6" cy="-2.6" r="1.8" fill="#FF9F43"/><circle cx="4.6" cy="-1.6" r="1.8" fill="#F2C94C"/>'; break;
      case 'tanabata': g='<path d="M0 -10.5 L1.4 -6.9 L5.2 -6.7 L2.2 -4.3 L3.3 -.6 L0 -2.7 L-3.3 -.6 L-2.2 -4.3 L-5.2 -6.7 L-1.4 -6.9 Z" fill="#FFD93D" stroke="#E0A800" stroke-width=".6"/>'; break;
    } return g?T+g+'</g>':''; }
  // ---- 空と街のかざり ----
  var RM=false; try{ RM=matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){}
  var css='\
.sea-layer{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:2}\
.sea-gar{position:absolute;left:0;right:0;top:0;width:100%;height:24px;display:block}\
.sea-side{position:absolute;bottom:4px;font-size:22px;line-height:1;filter:drop-shadow(0 1px 1px rgba(0,0,0,.15))}\
.sea-side.l{left:6px}.sea-side.r{right:6px}\
.sea-p{position:absolute;top:-16px;filter:drop-shadow(0 0 1px rgba(90,120,160,.45));left:var(--x);width:var(--s,8px);height:var(--s,8px);animation:seaFall var(--d,9s) linear infinite;animation-delay:var(--dl,0s);will-change:transform}\
@keyframes seaFall{0%{transform:translate(0,0) rotate(0)}50%{transform:translate(12px,var(--h1,120px)) rotate(160deg)}100%{transform:translate(-6px,var(--h2,260px)) rotate(320deg)}}\
.sea-tw{position:absolute;left:var(--x);top:var(--y);width:var(--s,8px);height:var(--s,8px);animation:seaTw var(--d,2.4s) ease-in-out infinite;animation-delay:var(--dl,0s)}\
@keyframes seaTw{0%,100%{opacity:.25;transform:scale(.7)}50%{opacity:1;transform:scale(1.1)}}\
.sea-fly{position:absolute;left:0;top:var(--y,12%);width:var(--w,46px);animation:seaFly var(--d,30s) linear infinite;animation-delay:var(--dl,0s);transform:translateX(-140%);will-change:transform}\
.sea-fly svg{display:block;width:100%;height:auto;animation:seaWave 1.6s ease-in-out infinite}\
.sea-sleigh svg{animation-duration:2.4s}\
@keyframes seaFly{0%{transform:translateX(-140%)}55%{transform:translateX(var(--to,110vw))}100%{transform:translateX(var(--to,110vw))}}\
@keyframes seaWave{0%,100%{transform:translateY(0) rotate(-3deg)}50%{transform:translateY(-4px) rotate(3deg)}}\
.sea-paused .sea-p,.sea-paused .sea-tw,.sea-paused .sea-fly,.sea-paused .sea-fly svg{animation-play-state:paused}\
.sea-card{display:flex;align-items:center;gap:10px;margin:12px 0;padding:12px 14px;border-radius:18px;background:linear-gradient(135deg,#fff,#fff5f8);border:2px solid #FFC9D9;box-shadow:0 3px 0 #FFE0EA;font-size:15px;line-height:1.6;color:#4A3D55}\
.sea-card .sea-ic{font-size:30px;line-height:1;flex:none}\
.sea-card b{color:#D0457A;font-size:16px}\
.sea-card small{display:block;color:#7A6E86;font-size:13px}\
@media (prefers-reduced-motion:reduce){.sea-p,.sea-tw,.sea-fly,.sea-fly svg{animation:none!important}.sea-fly,.sea-p{display:none}}';
  function addCss(){ if(document.getElementById('sea-css')) return; var s=document.createElement('style'); s.id='sea-css'; s.textContent=css; (document.head||document.documentElement).appendChild(s); }
  var io=null; try{ io=new IntersectionObserver(function(es){ es.forEach(function(e){ e.target.classList.toggle('sea-paused',!e.isIntersecting); }); }); }catch(e){}
  function rnd(i,n){ var x=Math.sin(i*12.9898+n*78.233)*43758.5453; return x-Math.floor(x); }
  function garland(w){ var c=E.g, n=Math.max(6,Math.round(w/34)), d='M0 2 '; var parts=''; var step=w/n;
    for(var i=0;i<n;i++){ var x0=i*step, x1=x0+step; d+='Q'+(x0+step/2).toFixed(1)+' 14 '+x1.toFixed(1)+' 2 '; }
    for(var j=0;j<n;j++){ var cx=j*step+step/2, cy=8.2, col=c[j%c.length];
      if(E.k==='xmas'||E.k==='tanabata') parts+='<circle cx="'+cx.toFixed(1)+'" cy="'+(cy+2).toFixed(1)+'" r="3.2" fill="'+col+'" stroke="rgba(0,0,0,.12)" stroke-width=".6"/>';
      else parts+='<path d="M'+(cx-5).toFixed(1)+' '+(cy-1)+' L'+(cx+5).toFixed(1)+' '+(cy-1)+' L'+cx.toFixed(1)+' '+(cy+10)+' Z" fill="'+col+'" stroke="rgba(0,0,0,.12)" stroke-width=".6"/>'; }
    return '<svg class="sea-gar" viewBox="0 0 '+w+' 24" preserveAspectRatio="none" aria-hidden="true"><path d="'+d+'" fill="none" stroke="#8A7A84" stroke-width="1"/>'+parts+'</svg>'; }
  function part(){ switch(E.p){
      case 'snow': return '<svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="4" fill="#fff" stroke="#DCE8F5" stroke-width=".8"/></svg>';
      case 'petal': return '<svg viewBox="0 0 10 10"><path d="M5 1 Q9 4 5 9 Q1 4 5 1 Z" fill="#FFB3C7"/></svg>';
      case 'bean': return '<svg viewBox="0 0 10 10"><ellipse cx="5" cy="5" rx="3.4" ry="2.8" fill="#D9A55B" stroke="#A87632" stroke-width=".6"/></svg>';
      case 'gold': return '<svg viewBox="0 0 10 10"><path d="M5 0 L6 4 L10 5 L6 6 L5 10 L4 6 L0 5 L4 4 Z" fill="#F2C94C"/></svg>';
      case 'mari': return '<svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="4" fill="#FF9F43" stroke="#E07A1F" stroke-width=".7"/><circle cx="5" cy="5" r="1.6" fill="#F2C94C"/></svg>';
      case 'drop': return '<svg viewBox="0 0 10 10"><path d="M5 0.5 Q8.5 5.5 5 9.5 Q1.5 5.5 5 0.5 Z" fill="#7FD3F7" stroke="#3E9BD6" stroke-width=".6"/></svg>';
      case 'color': return '<svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="4" fill="'+['#FF8FAB','#FFD93D','#7FD3F7','#9BDE7E','#A67CE0'][Math.floor(Math.random()*5)]+'"/></svg>';
      case 'star': return '<svg viewBox="0 0 10 10"><path d="M5 0 L6 4 L10 5 L6 6 L5 10 L4 6 L0 5 L4 4 Z" fill="#FFE27A"/></svg>';
    } return ''; }
  function flyer(){ if(E.p==='koi') return '<svg viewBox="0 0 60 24"><path d="M2 12 Q12 2 40 5 L58 2 L52 12 L58 22 L40 19 Q12 22 2 12 Z" fill="#E8505B" stroke="#B83240" stroke-width="1"/><circle cx="11" cy="11" r="3.2" fill="#fff"/><circle cx="11" cy="11" r="1.6" fill="#333"/><path d="M22 8 Q25 12 22 16 M30 7 Q33 12 30 17" stroke="#FFD93D" stroke-width="1.6" fill="none"/></svg>';
    if(E.p==='bat') return '<svg viewBox="0 0 40 20"><path d="M20 8 Q14 0 2 4 Q8 8 6 13 Q12 10 15 14 Q18 10 20 13 Q22 10 25 14 Q28 10 34 13 Q32 8 38 4 Q26 0 20 8 Z" fill="#4A3270"/><circle cx="18" cy="8" r=".9" fill="#FFD93D"/><circle cx="22" cy="8" r=".9" fill="#FFD93D"/></svg>'; return ''; }
  // クリスマス：サンタのソリとトナカイが空を横切る（画面の外から入って外へ出る）MITSUさん 2026-11-28「もっとクリスマスの雰囲気に」
  function sleigh(){ var deer=function(x,nose){ return '<g transform="translate('+x+' 0)"><path d="M0 22 Q2 16 9 16 L17 16 Q21 15 22 11 L24 8 Q27 7 28 10 L26 14 Q25 19 19 21 L18 27 M3 21 L1 28 M9 22 L8 28 M16 21 L17 28" fill="#A0673F" stroke="#7A4A2A" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M23 9 L21 3 M21 5 L18 4 M25 8 L27 2 M26.5 4.5 L29.5 3" stroke="#7A4A2A" stroke-width="1.2" fill="none" stroke-linecap="round"/><circle cx="28.6" cy="11" r="1.6" fill="'+(nose?'#E8303B':'#5A3A22')+'"/><circle cx="24.6" cy="10" r=".7" fill="#222"/></g>'; };
    return '<svg viewBox="0 0 130 34"><path d="M40 20 Q55 19 68 18 M40 23 Q58 22 98 19" stroke="#C9A23A" stroke-width=".9" fill="none"/>'+
      '<path d="M4 18 L36 18 Q40 18 39 23 L37 27 Q36 29 32 29 L8 29 Q4 29 4 25 Z" fill="#D63A45" stroke="#A92530" stroke-width="1"/><path d="M2 31 L36 31 Q41 31 42 27" stroke="#E0B33A" stroke-width="1.6" fill="none" stroke-linecap="round"/>'+
      '<path d="M5 18 Q4 9 12 9 Q17 9 16 18 Z" fill="#8A6A4E"/><circle cx="23" cy="12" r="4.2" fill="#F4CFAE"/><path d="M19 14 Q23 21 27 14 Z" fill="#FFFFFF"/><path d="M19 11 Q22 3 29 7 L26 10 Z" fill="#E8303B"/><circle cx="29" cy="7" r="1.5" fill="#fff"/><rect x="18.5" y="10" width="9" height="2" rx="1" fill="#fff"/><path d="M18 18 L28 18 L29 22 L17 22 Z" fill="#E8303B"/>'+
      deer(66,0)+deer(97,1)+'</svg>'; }
  function deco(host,o){ if(!E||!host) return; o=o||{}; if(host.querySelector(':scope > .sea-layer')) return;
    try{ if((o.pos!=null?o.pos:getComputedStyle(host).position)==='static') host.style.position='relative'; }catch(e){} /* v178.220：先にはかった大きさを使う */
    var W=(o.W!=null?o.W:host.clientWidth)||360, H=(o.H!=null?o.H:host.clientHeight)||200, L=document.createElement('div'); L.className='sea-layer'; L.setAttribute('aria-hidden','true'); var h='';
    if(o.gar!==false) h+=garland(Math.max(200,Math.round(W)));
    if(o.side) h+='<span class="sea-side l">'+E.side[0]+'</span><span class="sea-side r">'+E.side[1]+'</span>';
    var n=o.parts===false?0:(o.n||(W<480?7:10));
    if(!RM&&(E.p==='snow'||E.p==='petal'||E.p==='bean'||E.p==='gold'||E.p==='mari'||E.p==='drop'||E.p==='color')){ var P=part(); for(var i=0;i<n;i++){ var s=(E.p==='snow'?6+rnd(i,1)*6:7+rnd(i,1)*4);
        h+='<span class="sea-p" style="--x:'+(rnd(i,2)*96).toFixed(1)+'%;--s:'+s.toFixed(1)+'px;--d:'+(8+rnd(i,3)*7).toFixed(1)+'s;--dl:'+(-rnd(i,4)*14).toFixed(1)+'s;--h1:'+Math.round(H*.5)+'px;--h2:'+Math.round(H+20)+'px">'+P+'</span>'; } }
    if(E.p==='star'){ var S=part(); for(var j=0;j<n;j++) h+='<span class="sea-tw" style="--x:'+(rnd(j,5)*94).toFixed(1)+'%;--y:'+(14+rnd(j,6)*55).toFixed(1)+'%;--s:'+(6+rnd(j,7)*6).toFixed(1)+'px;--d:'+(1.8+rnd(j,8)*2).toFixed(1)+'s;--dl:'+(-rnd(j,9)*3).toFixed(1)+'s">'+S+'</span>'; }
    if(!RM&&(E.p==='koi'||E.p==='bat')){ var F=flyer(), m=E.p==='koi'?2:3; for(var k=0;k<m;k++){ var w=E.p==='koi'?56-k*10:30-k*4;
        h+='<div class="sea-fly" style="--y:'+(16+k*16)+'%;--w:'+w+'px;--d:'+(30+k*7)+'s;--dl:'+(-k*9-3)+'s;--to:'+(W+w+20)+'px">'+F+'</div>'; } }
    if(!RM&&/^xmas/.test(E.k)&&o.parts!==false){ var sw=W<480?120:160; h+='<div class="sea-fly sea-sleigh" style="--y:'+(o.side?6:10)+'%;--w:'+sw+'px;--d:'+(o.side?34:42)+'s;--dl:'+(o.side?-6:-24)+'s;--to:'+(W+sw+20)+'px">'+sleigh()+'</div>'; }
    L.innerHTML=h; host.appendChild(L); if(io) io.observe(L); }
  function card(){ return '<div class="sea-card" data-sea="1"><span class="sea-ic">'+E.ic+'</span><span><b>'+E.msg+'</b><small>'+endTxt(E)+'まで、空と街が'+E.n+'のかざりです'+(E.hat?'。ペットは「'+E.hat+'」をつけています':'')+'。</small></span></div>'; }
  // クリスマスの期間だけ、乗り物のかざりと街のツリー（season/xmas-v.js）を読む（MITSUさん 2026-11-28）
  var XB=''; try{ XB=(document.currentScript&&document.currentScript.src||'').replace(/season\.js.*$/,''); }catch(e){}
  function xv(){ try{ if(!E||!/^xmas/.test(E.k)||window.lbXmasV||document.getElementById('xv-js')) return; var sc=document.createElement('script'); sc.id='xv-js'; sc.src=(XB||'season/')+'xmas-v.js?v=4'; sc.async=true; document.head.appendChild(sc); }catch(e){} }
  if(E){ addCss(); xv(); }
  window.lbSeason={ ev:E, hat:function(){ return E&&E.hk?'§'+E.hk:''; }, setCtx:function(c){ try{ var o=JSON.stringify(CTX), n=JSON.stringify(c||null); if(o===n) return false; CTX=c; localStorage.setItem('lb.seaCtx',n); }catch(e){} var was=E; E=pick(); if(E){ addCss(); xv(); } window.lbSeason.ev=E; return was!==E; }, keysFor:keysFor, hatSVG:hatSVG, deco:deco, card:card, list:EV };
})();
