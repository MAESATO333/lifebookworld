/* v178.282（MITSUさん 2026-12-16「8、10を進めて！」）＋v178.283 行きたい街の上空を飛ぶ・街を走る＋v178.284 色紙を花束に添えて贈る
   ・俳句の色紙カード：自分の俳句が、季節の絵つきの色紙になって、友だちにシェアできる
   ・旅の絵はがき：乗り物の写真が「〇〇より」の絵はがきになって、友だち（Higher Self）に送れる・シェアできる
   絵はすべてここで描く（画像ファイルなし）。押した時だけ読みこむ（share/lbshare.js の lbCardGo）。費用 0円。 */
(function(){ if(window.lbCard) return;
var SER='"Hiragino Mincho ProN","Yu Mincho","YuMincho","Noto Serif JP",serif', SAN='"Hiragino Sans","Noto Sans JP",sans-serif';
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){ return { '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]; }); }
function rnd(seed){ var a=seed>>>0||1; return function(){ a^=a<<13; a>>>=0; a^=a>>>17; a^=a<<5; a>>>=0; return (a%100000)/100000; }; }
function hash(t){ var h=2166136261; for(var i=0;i<t.length;i++){ h^=t.charCodeAt(i); h=Math.imul(h,16777619); } return h>>>0; }
function seasonNow(){ var m=new Date().getMonth()+1; return m>=3&&m<=5?'spring':m>=6&&m<=8?'summer':m>=9&&m<=11?'autumn':'winter'; }
var SS=[['spring','🌸 春'],['summer','🎐 夏'],['autumn','🍁 秋'],['winter','❄️ 冬']];
var PAPER={ spring:['#FFF7F9','#FDEBF0'], summer:['#F3F9FF','#E4F1FB'], autumn:['#FFF8EC','#FBEBD3'], winter:['#F7F9FC','#E9EFF6'] };

/* ---- 季節の絵（左がわ） ---- */
function sakura(x,y,s){ var p=''; for(var i=0;i<5;i++) p+='<ellipse cx="0" cy="-10" rx="8" ry="11" transform="rotate('+(i*72)+')" fill="#F9C5D5" stroke="#F19BB6" stroke-width="1"/>'; return '<g transform="translate('+x+' '+y+') scale('+s+')">'+p+'<circle r="4" fill="#E2557F"/><circle r="1.6" fill="#FFE082"/></g>'; }
function petal(x,y,r){ return '<ellipse cx="'+x+'" cy="'+y+'" rx="5" ry="8" transform="rotate('+r+' '+x+' '+y+')" fill="#F9C5D5" opacity=".9"/>'; }
function momiji(x,y,s,c,r){ var pts=[]; for(var i=0;i<14;i++){ var a=-Math.PI/2+i*Math.PI/7, d=i%2?7:(i===0?22:(i===2||i===12)?20:(i===4||i===10)?17:13); if(i===6||i===8) d=11; pts.push((Math.cos(a)*d).toFixed(1)+','+(Math.sin(a)*d).toFixed(1)); } return '<g transform="translate('+x+' '+y+') rotate('+r+') scale('+s+')"><polygon points="'+pts.join(' ')+'" fill="'+c+'"/><path d="M0 0 L0 16" stroke="'+c+'" stroke-width="2"/></g>'; }
function asagao(x,y,s,c){ var st=''; for(var i=0;i<5;i++) st+='<path d="M0 0 L0 -22" stroke="#fff" stroke-width="2" opacity=".75" transform="rotate('+(i*72)+')"/>'; return '<g transform="translate('+x+' '+y+') scale('+s+')"><circle r="26" fill="'+c+'"/><circle r="17" fill="#fff" opacity=".28"/>'+st+'<circle r="6" fill="#fff"/></g>'; }
function leafH(x,y,s,r){ return '<path transform="translate('+x+' '+y+') rotate('+r+') scale('+s+')" d="M0 14 C-22 0 -16 -20 0 -10 C16 -20 22 0 0 14Z" fill="#5FA463" stroke="#3E7F45" stroke-width="1"/>'; }
function tsubaki(x,y,s){ var p=''; for(var i=0;i<5;i++) p+='<circle cx="0" cy="-11" r="11" transform="rotate('+(i*72)+')" fill="#D0313D"/>'; return '<g transform="translate('+x+' '+y+') scale('+s+')">'+p+'<circle r="7" fill="#F4D03F"/><circle r="3" fill="#E9A800"/></g>'; }
function leafE(x,y,s,r){ return '<g transform="translate('+x+' '+y+') rotate('+r+') scale('+s+')"><ellipse rx="22" ry="10" fill="#2F6B43"/><path d="M-20 0 L20 0" stroke="#6FA37E" stroke-width="1.3"/><ellipse cx="-2" cy="-8" rx="15" ry="5" fill="#fff"/></g>'; }
function art(ss,H,R){ var g='';
  if(ss==='spring'){ g+='<path d="M-10 70 C60 90 120 120 250 150" fill="none" stroke="#7A5444" stroke-width="8" stroke-linecap="round"/><path d="M80 98 C100 140 120 170 150 200" fill="none" stroke="#7A5444" stroke-width="5" stroke-linecap="round"/><path d="M170 128 C190 100 215 90 240 80" fill="none" stroke="#7A5444" stroke-width="4" stroke-linecap="round"/>';
    [[30,72,1.1],[62,92,1],[104,104,1.2],[150,124,1],[196,136,1.1],[240,150,.9],[120,170,1],[150,200,1.1],[214,92,.9],[240,80,1]].forEach(function(f){ g+=sakura(f[0],f[1],f[2]); });
    for(var i=0;i<16;i++) g+=petal(20+R()*240,240+R()*(H-320),R()*180); }
  else if(ss==='summer'){ g+='<path d="M60 '+(H-30)+' C30 '+(H-160)+' 140 '+(H-220)+' 90 '+(H-330)+' S150 '+(H-470)+' 120 '+(H-560)+'" fill="none" stroke="#4E8B52" stroke-width="3"/>';
    [[95,H-100,1,-20],[70,H-250,1.1,30],[130,H-380,.9,-30],[100,H-500,.8,20]].forEach(function(l){ g+=leafH(l[0],l[1],l[2],l[3]); });
    g+=asagao(150,H-170,1.2,'#5B7FD6')+asagao(60,H-320,1,'#8E5BC7')+asagao(160,H-440,.95,'#D9649A')+asagao(110,H-560,.75,'#5B7FD6');
    g+='<g transform="translate(220 60)"><path d="M0 -60 L0 0" stroke="#999" stroke-width="1.5"/><path d="M-22 18 Q-22 -6 0 -6 Q22 -6 22 18Z" fill="#BFE3F5" stroke="#7FB8D8" stroke-width="1.5" opacity=".9"/><path d="M-10 8 q5 -6 10 0 t10 0" fill="none" stroke="#E2557F" stroke-width="2"/><path d="M0 18 L0 34" stroke="#999"/><rect x="-7" y="34" width="14" height="30" fill="#FFF3B0" stroke="#E0C870"/></g>'; }
  else if(ss==='autumn'){ g+='<circle cx="120" cy="130" r="78" fill="#FFF4C7" opacity=".6"/><circle cx="120" cy="130" r="58" fill="#FCE9A6"/>';
    for(var k=0;k<9;k++){ var bx=20+k*26, h=150+R()*160; g+='<path d="M'+bx+' '+(H-30)+' Q'+(bx+10)+' '+(H-30-h*.6)+' '+(bx+40)+' '+(H-30-h)+'" fill="none" stroke="#B8A26E" stroke-width="2"/><ellipse cx="'+(bx+40)+'" cy="'+(H-30-h)+'" rx="6" ry="18" transform="rotate(40 '+(bx+40)+' '+(H-30-h)+')" fill="#E7D9B3"/>'; }
    var C=['#D9412E','#E8762C','#F2B134','#C8362A']; for(var j=0;j<10;j++) g+=momiji(25+R()*230,250+R()*(H-330),.8+R()*.6,C[j%4],R()*360); }
  else { g+='<path d="M-10 '+(H-120)+' C70 '+(H-150)+' 140 '+(H-230)+' 240 '+(H-300)+'" fill="none" stroke="#5B4636" stroke-width="7" stroke-linecap="round"/>';
    [[40,H-150,1,-20],[110,H-190,.9,30],[170,H-240,1,-30],[80,H-120,.8,40],[210,H-290,.8,10]].forEach(function(l){ g+=leafE(l[0],l[1],l[2],l[3]); });
    g+=tsubaki(60,H-158,1.4)+tsubaki(140,H-205,1.2)+tsubaki(205,H-262,1.1)+tsubaki(252,H-305,.8);
    for(var q=0;q<40;q++) g+='<circle cx="'+(10+R()*560).toFixed(0)+'" cy="'+(30+R()*(H-60)).toFixed(0)+'" r="'+(2+R()*3.5).toFixed(1)+'" fill="#fff" stroke="#C9D6E4" stroke-width=".8"/>'; }
  return g; }

/* ---- 縦書き ---- */
var ROT=/[ー～〜…‥－—―\-（）()「」『』〔〕\[\]]/, SMALL=/[ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮ]/, PUNC=/[、。，．,.]/;
function col(t,x,y0,fs,color,weight){ var s='', y=y0; Array.from(t).forEach(function(ch){ var cy=y+fs*.5; if(ch===' '||ch==='　'){ y+=fs*.6; return; }
    if(ROT.test(ch)) s+='<text x="'+x+'" y="'+cy+'" font-size="'+fs+'" text-anchor="middle" transform="rotate(90 '+x+' '+cy+')" dy=".35em">'+esc(ch)+'</text>';
    else if(PUNC.test(ch)) s+='<text x="'+(x+fs*.55)+'" y="'+(cy-fs*.45)+'" font-size="'+fs+'" text-anchor="middle" dy=".35em">'+esc(ch)+'</text>';
    else if(SMALL.test(ch)) s+='<text x="'+(x+fs*.1)+'" y="'+(cy-fs*.1)+'" font-size="'+fs+'" text-anchor="middle" dy=".35em">'+esc(ch)+'</text>';
    else s+='<text x="'+x+'" y="'+cy+'" font-size="'+fs+'" text-anchor="middle" dy=".35em">'+esc(ch)+'</text>';
    y+=fs*1.06; });
  return '<g fill="'+color+'" font-family='+"'"+SER+"'"+(weight?' font-weight="'+weight+'"':'')+'>'+s+'</g>'; }
function shikishi(h,ss,by){ var W=600, H=680, R=rnd(hash(h.join('|')+ss)), P=PAPER[ss]||PAPER.spring;
  var g='<defs><linearGradient id="lbcP" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+P[0]+'"/><stop offset="1" stop-color="'+P[1]+'"/></linearGradient></defs>';
  g+='<rect width="'+W+'" height="'+H+'" rx="8" fill="#C9A24A"/><rect x="10" y="10" width="'+(W-20)+'" height="'+(H-20)+'" rx="4" fill="url(#lbcP)"/><rect x="18" y="18" width="'+(W-36)+'" height="'+(H-36)+'" fill="none" stroke="#E2C985" stroke-width="1.5"/>';
  for(var i=0;i<46;i++){ var x=20+R()*(W-40), y=20+R()*(H-40), z=2+R()*6; g+='<polygon points="'+x.toFixed(0)+','+y.toFixed(0)+' '+(x+z).toFixed(0)+','+(y+z*.3).toFixed(0)+' '+(x+z*.6).toFixed(0)+','+(y+z).toFixed(0)+'" fill="#D9B65A" opacity="'+(.35+R()*.4).toFixed(2)+'"/>'; }
  g+='<clipPath id="lbcC"><rect x="12" y="12" width="'+(W-24)+'" height="'+(H-24)+'"/></clipPath><g clip-path="url(#lbcC)">'+art(ss,H,R)+'</g>';
  var L=h.map(function(t){ return Array.from(String(t||'')).length; }), mx=Math.max.apply(null,L.concat([5]));
  var fs=Math.min(46,Math.floor((H-150)/(mx*1.06+1.6))), X=[510,440,370], top=70, step=fs*1.1;
  h.forEach(function(t,i){ var y0=top+i*step, need=L[i]*fs*1.06; if(y0+need>H-60) y0=Math.max(50,H-60-need); g+=col(t,X[i],y0,fs,'#2E2630'); });
  var sx=X[2]-72; if(by){ var bn=Array.from(by).slice(0,10).join(''), bfs=24, bl=Array.from(bn).length*bfs*1.06; g+=col(bn,sx,H-110-bl,bfs,'#4A3E48'); }
  g+='<g transform="translate('+(sx-17)+' '+(H-96)+')"><rect width="34" height="34" rx="4" fill="#C8342E"/><rect x="3" y="3" width="28" height="28" rx="3" fill="none" stroke="#F3C5BF" stroke-width="1"/><text x="17" y="17" dy=".36em" font-size="20" fill="#FFF3F0" text-anchor="middle" font-family='+"'"+SER+"'"+' font-weight="700">句</text></g>';
  return '<svg class="lbc-svg" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="俳句の色紙">'+g+'</svg>'; }

/* ---- 画面 ---- */
var css='.lbc{position:fixed;inset:0;z-index:9500;background:rgba(40,25,40,.6);display:flex;align-items:center;justify-content:center;padding:12px}.lbc-in{box-sizing:border-box;width:min(480px,100%);max-height:94vh;overflow:auto;background:#FFFDFE;color:#3A2E38;border-radius:22px;padding:14px 16px 16px;box-shadow:0 10px 30px rgba(0,0,0,.3);text-align:center;font-family:inherit}.lbc-h{margin:4px 0 10px;font-size:18px;color:#C2476B}.lbc-pv{margin:0 auto;max-width:min(360px,46vh)}.lbc-pv svg{display:block;width:100%;height:auto;border-radius:10px;box-shadow:0 4px 14px rgba(80,40,60,.18)}.lbc-pc .lbc-pv{max-width:none}.lbc-l{margin:12px 2px 6px;font-size:13px;font-weight:700;color:#C2476B;text-align:left}.lbc-g{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}.lbc-g2{grid-template-columns:repeat(2,minmax(0,1fr))}.lbc-c{box-sizing:border-box;min-height:44px;border-radius:999px;border:2px solid #F4C6D4;background:#fff;color:#7A3A55;font:inherit;font-size:14px;font-weight:700;cursor:pointer;padding:4px 6px;line-height:1.25}.lbc-g2 .lbc-c{font-size:13px;border-radius:14px}.lbc-g5{grid-template-columns:repeat(3,minmax(0,1fr));margin-bottom:10px}.lbc-g5 .lbc-c{font-size:13px;white-space:nowrap;padding:4px 2px}.lbc-cl{max-height:38vh;overflow:auto;padding:2px}.lbc-sc{max-width:none}.lbc-go.lbc-sub{background:#FFE3EC;color:#C2476B;border-color:#F4A6BC;box-shadow:0 3px 0 #F4C6D4}.lbc-b1{margin-top:10px}.lbc-b .lbc-go{font-size:14px;white-space:nowrap;padding:0 4px}.lbc-c.on{background:#FF8FAA;border-color:#E86A88;color:#fff}.lbc-ck{display:flex;gap:8px;align-items:center;justify-content:center;margin:12px 0 2px;font-size:14px}.lbc-ck input{width:20px;height:20px}.lbc-b{display:grid;grid-template-columns:repeat(auto-fit,minmax(0,1fr));gap:10px;margin-top:14px}.lbc-go,.lbc-x{box-sizing:border-box;display:flex;align-items:center;justify-content:center;width:100%;min-height:48px;padding:0 10px;border-radius:999px;font:inherit;font-size:15px;font-weight:700;cursor:pointer;border:2px solid #E86A88;background:#FF8FAA;color:#fff;box-shadow:0 3px 0 #D85878}.lbc-go.lbfs{background:#fff!important;border-color:#5EC4EC!important;color:#1F86B3!important;box-shadow:0 3px 0 #BDE9F8!important}.lbc-x{margin-top:12px}.lbc-n{margin:10px 4px 0;font-size:13px;line-height:1.6;color:#6F626B}.lbc-n:empty{display:none}.gsz.lbpc-top{z-index:9450!important}';
function sheet(){ if(document.getElementById('lbCardCss')) return; var st=document.createElement('style'); st.id='lbCardCss'; st.textContent=css; document.head.appendChild(st); }
function close(){ var d=document.getElementById('lbCard'); if(d) d.remove(); }
function shell(cls,title){ close(); sheet(); var d=document.createElement('div'); d.id='lbCard'; d.className='lbc '+cls; d.setAttribute('role','dialog'); d.setAttribute('aria-modal','true'); d.setAttribute('aria-label',title);
  d.addEventListener('click',function(e){ if(e.target===d||e.target.closest('.lbc-x')) close(); }); document.body.appendChild(d); return d; }
function shareSvg(d){ var sv=d.querySelector('.lbc-pv svg'); if(sv&&window.lbShare2) window.lbShare2.open(sv); }

var hkSS=null, hkBy=false;
function haiku(h,by,opt){ opt=opt||{}; h=Array.isArray(h)?h.map(function(t){ return String(t||'').trim().slice(0,16); }):[];
  var got=!!opt.got, T=got?'🖼 添えられた色紙':'🖼 俳句の色紙';
  var d=shell('lbc-hk',T);
  if(h.length<3||h.some(function(t){ return !t; })){ d.innerHTML='<div class="lbc-in"><h3 class="lbc-h">'+T+'</h3><p class="lbc-n">俳句を3行とも書いてから、「🖼 色紙にする」を押してね。</p><button type="button" class="lbc-x">← 戻る</button></div>'; return; }
  if(!hkSS) hkSS=seasonNow(); try{ hkBy=localStorage.getItem('lb.cardBy')==='1'; }catch(e){}
  var ss=got&&PAPER[opt.ss]?opt.ss:hkSS, note='';
  var draw=function(){ var useBy=got?by:(hkBy?by:''); d.innerHTML='<div class="lbc-in"><h3 class="lbc-h">'+T+'</h3>'+(got&&by?'<p class="lbc-n">'+esc(Array.from(by).slice(0,20).join(''))+'さんから、花束といっしょに届いた色紙です。</p>':'')+'<div class="lbc-pv">'+shikishi(h,ss,useBy)+'</div>'
    +'<p class="lbc-l">季節の絵</p><div class="lbc-g">'+SS.map(function(s){ return '<button type="button" class="lbc-c'+(s[0]===ss?' on':'')+'" data-ss="'+s[0]+'">'+s[1]+'</button>'; }).join('')+'</div>'
    +(!got&&by?'<label class="lbc-ck"><input type="checkbox" data-by="1"'+(hkBy?' checked':'')+'> 俳号（'+esc(Array.from(by).slice(0,10).join(''))+'）を入れる</label>':'')
    +(opt.add?'<div class="lbc-b"><button type="button" class="lbc-go" data-go="add">💐 この色紙を花束に添える</button></div>':'')+'<div class="lbc-b'+(opt.add?' lbc-b1':'')+'"><button type="button" class="lbc-go lbfs" data-go="share">🩵 友だちにシェア</button></div>'
    +(opt.add?'<p class="lbc-n">花束に添えると、贈った友だちに、この季節の絵の色紙が届きます（俳号はいつも入ります）。</p>':'')
    +'<p class="lbc-n">'+esc(note)+'</p><button type="button" class="lbc-x">← 戻る</button></div>'; };
  draw();
  d.addEventListener('click',function(e){ var s=e.target.closest('[data-ss]'); if(s){ ss=s.dataset.ss; if(!got) hkSS=ss; draw(); return; }
    if(e.target.closest('[data-go="share"]')){ shareSvg(d); return; }
    if(e.target.closest('[data-go="add"]')){ try{ localStorage.setItem('fl.sk',ss); }catch(_){} close(); try{ if(typeof flReadForm==='function') flReadForm(); if(typeof flOpen==='function') flOpen(); setTimeout(function(){ var n=document.querySelector('#flDlg .fl-skn'); if(n) n.scrollIntoView({ block:'center' }); },80); }catch(_){} } });
  d.addEventListener('change',function(e){ if(e.target.closest('[data-by]')){ hkBy=e.target.checked; try{ localStorage.setItem('lb.cardBy',hkBy?'1':'0'); }catch(_){} draw(); } }); }

var pcM=0;
function postcard(x,canSend){ if(!x||typeof window.lbRvPcSVG!=='function') return; var M=window.lbRvPcMsg||[];
  var d=shell('lbc-pc','📮 旅の絵はがき'), msg='';
  var draw=function(){ var y=Object.assign({},x,{ pc:pcM }); d.innerHTML='<div class="lbc-in"><h3 class="lbc-h">📮 旅の絵はがき</h3><div class="lbc-pv">'+window.lbRvPcSVG(y)+'</div>'
    +'<p class="lbc-l">ひとこと（えらんでね）</p><div class="lbc-g lbc-g2">'+M.map(function(t,i){ return '<button type="button" class="lbc-c'+(i===pcM?' on':'')+'" data-m="'+i+'">'+esc(t)+'</button>'; }).join('')+'</div>'
    +'<div class="lbc-b">'+(canSend&&typeof rvSendOpen==='function'?'<button type="button" class="lbc-go" data-go="send">💌 Higher Self に送る</button>':'')+'<button type="button" class="lbc-go lbfs" data-go="share">🩵 友だちにシェア</button></div>'
    +(canSend?'<div class="lbc-b lbc-b1"><button type="button" class="lbc-go lbc-sub" data-go="city">🗺️ 行きたい街へ（上空・街の中）</button></div>':'')
    +'<p class="lbc-n">'+esc(msg)+'</p><button type="button" class="lbc-x">← 戻る</button></div>'; };
  draw();
  d.addEventListener('click',function(e){ var m=e.target.closest('[data-m]'); if(m){ pcM=+m.dataset.m; draw(); return; }
    if(e.target.closest('[data-go="share"]')){ shareSvg(d); return; }
    if(e.target.closest('[data-go="city"]')){ close(); city(x); return; }
    if(e.target.closest('[data-go="send"]')){ var y=Object.assign({},x,{ pc:pcM }); close(); try{ rvSendOpen(y); var z=document.getElementById('gsZoom'); if(z){ z.classList.add('lbpc-top'); var ob=new MutationObserver(function(){ if(z.hidden){ z.classList.remove('lbpc-top'); ob.disconnect(); } }); ob.observe(z,{ attributes:true, attributeFilter:['hidden'] }); } }catch(err){} } }); }

/* ---- v178.283 行きたい街へ（上空を飛ぶ・街を走る・海から見る） ---- */
var CITY='hokkaido|北海道・富良野|jp;osaka|大阪|jp;aichi|愛知・名古屋|jp;fukuoka|福岡|jp;okinawa|沖縄・那覇|jp;shiga|滋賀|jp;wakayama|和歌山|jp;miyagi|宮城・仙台|jp;saitama|埼玉|jp;chiba|千葉|jp;kanagawa|神奈川・横浜|jp;hiroshima|広島|jp;oita|大分|jp;kyoto|京都|jp;beijing|北京|cn;shanghai|上海|cn;guilin|桂林|cn;hongkong|香港|hk;macau|マカオ|mo;taipei|台北|tw;seoul|ソウル|kr;busan|釜山|kr;ulaanbaatar|ウランバートル|mn;bangkok|バンコク|th;phuket|プーケット|th;hanoi|ハノイ|vn;hochiminh|ホーチミン|vn;danang|ダナン|vn;siemreap|シェムリアップ|kh;luangprabang|ルアンパバーン|la;yangon|ヤンゴン|mm;kualalumpur|クアラルンプール|my;jakarta|ジャカルタ|id;bali|バリ島|id;manila|マニラ|ph;cebu|セブ島|ph;delhi|デリー|in;mumbai|ムンバイ|in;agra|アグラ|in;kathmandu|カトマンズ|np;colombo|コロンボ|lk;male|モルディブ|mv;thimphu|ティンプー|bt;dubai|ドバイ|ae;abudhabi|アブダビ|ae;doha|ドーハ|qa;istanbul|イスタンブール|tr;cappadocia|カッパドキア|tr;petra|ペトラ|jo;paris|パリ|fr;nice|ニース|fr;montstmichel|モン・サン・ミシェル|fr;edinburgh|エディンバラ|gb;dublin|ダブリン|ie;rome|ローマ|it;venice|ベネチア|it;florence|フィレンツェ|it;milan|ミラノ|it;barcelona|バルセロナ|es;madrid|マドリード|es;lisbon|リスボン|pt;amsterdam|アムステルダム|nl;brussels|ブリュッセル|be;berlin|ベルリン|de;munich|ミュンヘン|de;vienna|ウィーン|at;zurich|チューリッヒ|ch;zermatt|ツェルマット|ch;prague|プラハ|cz;budapest|ブダペスト|hu;athens|アテネ|gr;santorini|サントリーニ|gr;dubrovnik|ドブロブニク|hr;moscow|モスクワ|ru;warsaw|ワルシャワ|pl;stockholm|ストックホルム|se;tromso|トロムソ|no;copenhagen|コペンハーゲン|dk;helsinki|ヘルシンキ|fi;reykjavik|レイキャビク|is;washington|ワシントンD.C.|us;sanfrancisco|サンフランシスコ|us;losangeles|ロサンゼルス|us;lasvegas|ラスベガス|us;chicago|シカゴ|us;seattle|シアトル|us;honolulu|ホノルル|us;miami|マイアミ|us;orlando|フロリダ・ケープカナベラル|us;boston|ボストン|us;neworleans|ニューオーリンズ|us;anchorage|アラスカ・アンカレッジ|us;toronto|トロント|ca;vancouver|バンクーバー|ca;montreal|モントリオール|ca;mexicocity|メキシコシティ|mx;cancun|カンクン|mx;havana|ハバナ|cu;rio|リオデジャネイロ|br;saopaulo|サンパウロ|br;buenosaires|ブエノスアイレス|ar;lima|リマ|pe;cusco|クスコ|pe;bogota|ボゴタ|co;santiago|サンティアゴ|cl;easterisland|イースター島|cl;uyuni|ウユニ|bo;galapagos|ガラパゴス|ec;cairo|カイロ|eg;marrakech|マラケシュ|ma;capetown|ケープタウン|za;nairobi|ナイロビ|ke;zanzibar|ザンジバル|tz;victoriafalls|ビクトリアの滝|zm;sydney|シドニー|au;melbourne|メルボルン|au;goldcoast|ゴールドコースト|au;uluru|ウルル|au;auckland|オークランド|nz;queenstown|クイーンズタウン|nz;fiji|フィジー|fj;tokyo|東京|jp;miyako|宮古島|jp;sapporo|札幌|jp;tanegashima|種子島|jp;ny|ニューヨーク|us;london|ロンドン|gb;singapore|シンガポール|sg'.split(';').map(function(r){ var a=r.split('|'); return { id:a[0], n:a[1], cc:a[2] }; });
var REG=[['jp','🇯🇵 日本'],['as','🌏 アジア'],['eu','🏰 ヨーロッパ'],['am','🗽 アメリカ'],['ot','🌍 そのほか']];
var AS='cn kr tw hk mo th vn ph my sg id in lk np bt mm kh la mn mv ae qa jo tr', EU='gb fr de it es pt nl be ch at cz pl hu hr gr se no dk fi is ie ru', AM='us ca mx cu br ar cl pe co ec bo';
function regOf(cc){ return cc==='jp'?'jp':AS.indexOf(cc)>=0?'as':EU.indexOf(cc)>=0?'eu':AM.indexOf(cc)>=0?'am':'ot'; }
var cReg='jp', cTo=null;
function verb(x){ var w='land'; try{ var L=window.lbVehicles.list(); for(var i=0;i<L.length;i++) if(L[i].cat===x.cat){ w=L[i].where; break; } }catch(e){} return w==='sky'?['✈️','上空を飛ぶ']:w==='water'?['⛵','海から見る']:['🚗','街を走る']; }
function city(x){ if(!x||typeof window.lbRvPhoto!=='function') return; var base={ cat:x.cat, type:x.type, col:x.col, look:x.look, age:x.age }, V=verb(base);
  var d=shell('lbc-pc','🗺️ 行きたい街へ'), cn=1, msg='';
  var pick=function(){ d.innerHTML='<div class="lbc-in"><h3 class="lbc-h">🗺️ 行きたい街へ</h3><p class="lbc-n">'+V[0]+' 行きたい街をえらぶと、その街の'+V[1]+'ことができます。</p><div class="lbc-g lbc-g5">'+REG.map(function(r){ return '<button type="button" class="lbc-c'+(r[0]===cReg?' on':'')+'" data-reg="'+r[0]+'">'+r[1]+'</button>'; }).join('')+'</div><div class="lbc-g lbc-g2 lbc-cl">'+CITY.filter(function(c){ return regOf(c.cc)===cReg; }).map(function(c){ return '<button type="button" class="lbc-c" data-city="'+c.id+'">'+esc(c.n)+'</button>'; }).join('')+'</div><button type="button" class="lbc-x">← 戻る</button></div>'; };
  var rec=function(){ var tod='day'; try{ tod=window.lbRvTod(null); }catch(e){} return Object.assign({},base,{ city:cTo.id, cn:cn, place:cTo.n, tod:tod, hs:0 }); };
  var scene=function(saved){ var y=saved||rec(); d.innerHTML='<div class="lbc-in"><h3 class="lbc-h">'+V[0]+' '+esc(cTo.n)+'の'+V[1]+'</h3><div class="lbc-pv lbc-sc">'+window.lbRvPhoto(Object.assign({},y,{ still:0 })).svg+'</div>'
    +(saved?'<div class="lbc-b"><button type="button" class="lbc-go" data-go="pc">📮 絵はがきにする</button><button type="button" class="lbc-go" data-go="more">🗺️ ほかの街へ</button></div>'
      :'<div class="lbc-b"><button type="button" class="lbc-go lbc-sub" data-go="next">🔄 場面をかえる</button><button type="button" class="lbc-go" data-go="snap">📸 写真をとる</button></div>')
    +'<p class="lbc-n">'+esc(msg)+'</p><button type="button" class="lbc-x">← 戻る</button></div>'; d._y=y; };
  pick();
  d.addEventListener('click',function(e){ var t=e.target;
    var r=t.closest('[data-reg]'); if(r){ cReg=r.dataset.reg; pick(); return; }
    var c=t.closest('[data-city]'); if(c){ cTo=CITY.filter(function(q){ return q.id===c.dataset.city; })[0]; cn=1; msg=''; scene(); return; }
    var g=t.closest('[data-go]'); if(!g) return; var k=g.dataset.go;
    if(k==='next'){ cn=cn%3+1; msg=''; scene(); }
    else if(k==='snap'){ var sv=null; try{ sv=window.lbRvSave(rec()); }catch(err){} msg=sv?'📒 アルバムに保存しました。「📮 絵はがきにする」で、絵はがきにできます。':'保存できませんでした。'; if(sv) scene(sv); else scene(); }
    else if(k==='pc'){ var y2=d._y; close(); postcard(y2,true); }
    else if(k==='more'){ msg=''; pick(); } }); }
document.addEventListener('keydown',function(e){ if(e.key==='Escape'&&document.getElementById('lbCard')&&!document.getElementById('lbShare')) close(); });
window.lbCard={ haiku:haiku, postcard:postcard, shikishi:shikishi, city:city };
})();
