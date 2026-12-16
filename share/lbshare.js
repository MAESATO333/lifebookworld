/* v178.271（MITSUさん 2026-12-16「撮影したら、すぐに SNS にアップ出来るように」「ペットの公園・みんなの街の撮影・アルバムの近くにも SNS ボタン」）
   撮った写真を、すぐ SNS に出す。play.html（Life Home）と index.html（Gateway）の両方で使う。費用 0円（外のサービスに送らない・Firebase も使わない）。
   - lbShotBar(getEl)：写真を撮った直後に、画面の下に「📤 いま撮った写真を SNS に出す」＋⭐いつもの SNS を 20秒だけ出す
   - lbShare2.open(el)：写真の SNS 画面（svg・canvas・img、またはペットの公園のような HTML の写真）
   - ⚙️ いつもの SNS（LINE・X・Instagram・Facebook・Threads・TikTok…）を先に選んでおける。保存は この端末の localStorage lb.sns（前からの「いつもの SNS」と同じ）、lb.snsBar='0' で直後のボタンを出さない
   SNS の決まり（2026-12 時点）：Web のページから、写真つきで SNS に直接投稿する方法はない（各社の決まり）。
     スマホ → 携帯の「共有」の画面に写真をわたす（ここに LINE・Instagram・X・Facebook・Threads・TikTok など入っているアプリが並ぶ）＝いちばん早い
     パソコン → 写真を保存して、その SNS の投稿ページを開く（X・Facebook・Threads・LINE はリンクと文章を入れた投稿ページ、Instagram・TikTok はトップ／アップロードのページ） */
(function(){ if(window.lbShare2) return;
var SITE='https://lifebookworld.com/', TAG='#LIFEBOOK', TXT='LIFE BOOK で撮った写真です📷 '+TAG;
var E=encodeURIComponent;
// [名前, 色, パソコンで開くページ]
var SNS=[['LINE','#06C755','https://social-plugins.line.me/lineit/share?url='+E(SITE)+'&text='+E(TXT)],
  ['X','#111111','https://x.com/intent/post?text='+E(TXT)+'&url='+E(SITE)],
  ['Instagram','#D62976','https://www.instagram.com/'],
  ['Facebook','#1877F2','https://www.facebook.com/sharer/sharer.php?u='+E(SITE)],
  ['Threads','#111111','https://www.threads.net/intent/post?text='+E(TXT+' '+SITE)],
  ['TikTok','#111111','https://www.tiktok.com/upload'],
  ['YouTube','#FF0000','https://www.youtube.com/'],
  ['note','#41C9B4','https://note.com/']];
var ICO={ LINE:'L', X:'X', Instagram:'IG', Facebook:'f', Threads:'@', TikTok:'♪', YouTube:'▶', note:'n' }, BGC={ Instagram:'linear-gradient(45deg,#FEDA75,#FA7E1E,#D62976,#962FBF)', X:'#3A3A3A', Threads:'#5B4B8A', TikTok:'#25B5C8' };
function bgc(n){ return BGC[n]||snsOf(n)[1]; }
function snsOf(n){ for(var i=0;i<SNS.length;i++) if(SNS[i][0]===n) return SNS[i]; return null; }
function favs(){ var f=[]; try{ f=JSON.parse(localStorage.getItem('lb.sns')||'[]'); if(!Array.isArray(f)) f=[]; }catch(e){ f=[]; } return f.filter(snsOf).slice(0,8); }
function favSet(f){ try{ localStorage.setItem('lb.sns',JSON.stringify(f)); }catch(e){} }
function barOn(){ try{ return localStorage.getItem('lb.snsBar')!=='0'; }catch(e){ return true; } }
function isPhone(){ var u=navigator.userAgent||''; return /iPhone|iPad|iPod|Android/i.test(u)||(/Macintosh/.test(u)&&navigator.maxTouchPoints>1); }

/* ---- 写真を PNG にする ---- */
var PROPS=['fill','fill-opacity','fill-rule','stroke','stroke-width','stroke-opacity','stroke-linecap','stroke-linejoin','stroke-dasharray','stroke-dashoffset','opacity','display','visibility','font-family','font-size','font-weight','font-style','text-anchor','dominant-baseline','letter-spacing','transform','transform-origin','transform-box','mix-blend-mode','clip-path','mask','filter','stop-color','stop-opacity','paint-order'];
function loadImg(src){ return new Promise(function(ok,ng){ var im=new Image(); im.onload=function(){ ok(im); }; im.onerror=function(){ ng(new Error('img')); }; im.src=src; }); }
function blobURL(b){ return new Promise(function(ok,ng){ var r=new FileReader(); r.onload=function(){ ok(r.result); }; r.onerror=ng; r.readAsDataURL(b); }); }
async function svgImg(svg){ var vb=svg.viewBox&&svg.viewBox.baseVal, r=svg.getBoundingClientRect(); var w=(vb&&vb.width)||r.width||360, h=(vb&&vb.height)||r.height||220;
  var c=svg.cloneNode(true), A=svg.querySelectorAll('*'), B=c.querySelectorAll('*');
  var cp=function(a,b){ try{ var cs=getComputedStyle(a); for(var i=0;i<PROPS.length;i++){ var p=PROPS[i], v=cs.getPropertyValue(p); if(!v) continue; if((p==='transform'||p==='clip-path'||p==='mask'||p==='filter')&&v==='none') continue; b.style.setProperty(p,v); } b.style.setProperty('animation','none'); b.style.setProperty('transition','none'); }catch(e){} };
  if(A.length===B.length&&A.length<9000){ for(var i=0;i<A.length;i++){ if(/^(defs|style|script|title|desc|metadata|animate|animateTransform|animateMotion|set|linearGradient|radialGradient|clipPath|mask|pattern|filter|symbol)$/i.test(A[i].tagName)) continue; cp(A[i],B[i]); } }
  var ims=c.querySelectorAll('image'); for(var j=0;j<ims.length;j++){ var hr=ims[j].getAttribute('href')||ims[j].getAttributeNS('http://www.w3.org/1999/xlink','href'); if(!hr||/^data:/.test(hr)) continue; try{ var du=await blobURL(await (await fetch(hr)).blob()); ims[j].setAttribute('href',du); ims[j].removeAttribute('xlink:href'); }catch(e){} }
  c.setAttribute('xmlns','http://www.w3.org/2000/svg'); c.setAttribute('xmlns:xlink','http://www.w3.org/1999/xlink'); c.setAttribute('width',w); c.setAttribute('height',h); if(!c.getAttribute('viewBox')) c.setAttribute('viewBox','0 0 '+w+' '+h); c.removeAttribute('class'); c.style.cssText='';
  var im=await loadImg('data:image/svg+xml;charset=utf-8,'+E(new XMLSerializer().serializeToString(c))); return { im:im, w:w, h:h }; }
function bgOf(el){ var bg='#FFFFFF'; try{ for(var e=el;e&&e!==document.body;e=e.parentElement){ var b=getComputedStyle(e).backgroundColor; if(b&&b!=='transparent'&&!/rgba\([^)]*,\s*0\)$/.test(b)){ bg=b; break; } } }catch(_){} return bg; }
function mark(x,W,H){ var fs=Math.max(13,Math.round(W/46)); x.save(); x.font='700 '+fs+'px "Zen Maru Gothic","Hiragino Maru Gothic ProN","Hiragino Sans","Noto Sans JP",sans-serif'; x.textAlign='right'; x.globalAlpha=.6; x.shadowColor='rgba(30,20,40,.55)'; x.shadowBlur=Math.round(fs/3); x.fillStyle='#FFFFFF'; x.fillText('LIFE BOOK',W-Math.round(fs*.8),H-Math.round(fs*.7)); x.restore(); }
function toBlob(cv){ return new Promise(function(ok,ng){ cv.toBlob(function(b){ b?ok(b):ng(new Error('blob')); },'image/png'); }); }
// HTML の写真（ペットの公園など：背景の絵の上に、ペットの絵と名前がならぶ）は、見えている位置のまま 1枚にかさねる
async function composite(box){ var R=box.getBoundingClientRect(); if(!(R.width>0&&R.height>0)) throw new Error('size'); var k=1200/R.width, W=1200, H=Math.round(R.height*k);
  var cv=document.createElement('canvas'); cv.width=W; cv.height=H; var x=cv.getContext('2d'); x.fillStyle=bgOf(box); x.fillRect(0,0,W,H);
  var L=[].slice.call(box.querySelectorAll('svg')).filter(function(s){ return !(s.parentElement&&s.parentElement.closest('svg')); });
  for(var i=0;i<L.length;i++){ var r=L[i].getBoundingClientRect(); if(!(r.width>0&&r.height>0)) continue; try{ var o=await svgImg(L[i]); var ar=(L[i].getAttribute('preserveAspectRatio')||'')+''; var dx=(r.left-R.left)*k, dy=(r.top-R.top)*k, dw=r.width*k, dh=r.height*k;
      if(/slice/.test(ar)){ var s=Math.max(dw/o.w,dh/o.h), sw=dw/s, sh=dh/s; x.drawImage(o.im,(o.w-sw)/2,(o.h-sh)/2,sw,sh,dx,dy,dw,dh); } else { var s2=Math.min(dw/o.w,dh/o.h), ww=o.w*s2, hh=o.h*s2; x.drawImage(o.im,dx+(dw-ww)/2,dy+(dh-hh)/2,ww,hh); } }catch(e){} }
  box.querySelectorAll('.pk-n,.pr-n').forEach(function(n){ var r=n.getBoundingClientRect(); if(!(r.width>0)) return; var fs=Math.max(11,Math.round(r.height*k*.62)); x.save(); x.font='700 '+fs+'px "Hiragino Sans","Noto Sans JP",sans-serif'; var tw=x.measureText(n.textContent).width+fs*.9, cx=(r.left+r.width/2-R.left)*k, cy=(r.top+r.height/2-R.top)*k; x.fillStyle='rgba(255,255,255,.9)'; x.beginPath(); if(x.roundRect) x.roundRect(cx-tw/2,cy-fs*.75,tw,fs*1.5,fs*.75); else x.rect(cx-tw/2,cy-fs*.75,tw,fs*1.5); x.fill(); x.fillStyle='#7A3A55'; x.textAlign='center'; x.textBaseline='middle'; x.fillText(n.textContent,cx,cy); x.restore(); });
  mark(x,W,H); return toBlob(cv); }
async function make(el){ if(!el) throw new Error('none'); var t=el.tagName.toLowerCase(); var pk=el.closest&&el.closest('.pk-ph'); if(pk) return composite(pk);
  if(t!=='svg'&&t!=='canvas'&&t!=='img'){ if(el.querySelector('.pk-ph')) return composite(el.querySelector('.pk-ph')); var s=el.querySelector('svg,canvas,img'); if(!s) throw new Error('none'); el=s; t=el.tagName.toLowerCase(); }
  var src, w, h; if(t==='canvas'){ src=el; w=el.width; h=el.height; } else if(t==='img'){ if(!el.complete||!el.naturalWidth) await loadImg(el.src); src=el; w=el.naturalWidth; h=el.naturalHeight; } else { var o=await svgImg(el); src=o.im; w=o.w; h=o.h; }
  var W=1200, H=Math.max(1,Math.round(W*h/w)); if(H>2400){ H=2400; W=Math.round(H*w/h); }
  var cv=document.createElement('canvas'); cv.width=W; cv.height=H; var x=cv.getContext('2d'); x.fillStyle=bgOf(el.parentElement||el); x.fillRect(0,0,W,H); var flip=false; try{ flip=!!el.closest('.mbx-flip'); }catch(_){}
  x.save(); if(flip){ x.translate(W,0); x.scale(-1,1); } x.drawImage(src,0,0,W,H); x.restore(); mark(x,W,H); return toBlob(cv); }
function fileName(){ var d=new Date(), z=function(n){ return (n<10?'0':'')+n; }; return 'lifebook-'+d.getFullYear()+z(d.getMonth()+1)+z(d.getDate())+'-'+z(d.getHours())+z(d.getMinutes())+z(d.getSeconds())+'.png'; }
function packMany(blobs){ var P={ files:[], urls:[], names:[] }; var base=fileName().replace(/\.png$/,''); blobs.forEach(function(b,i){ var nm=base+'-'+(i+1)+'.png'; var f=null; try{ f=new File([b],nm,{ type:'image/png' }); }catch(e){} if(f) P.files.push(f); P.urls.push(URL.createObjectURL(b)); P.names.push(nm); });
  P.url=P.urls[0]; P.name=P.names[0]; P.file=P.files[0]; P.blob=blobs[0]; try{ P.can=!!(PHONE&&P.files.length===blobs.length&&navigator.share&&navigator.canShare&&navigator.canShare({ files:P.files })); }catch(e){ P.can=false; } return P; }
/* パソコン（Mac の Safari も）は共有メニューを使わず、写真を保存して その SNS のページへ飛ぶ。スマホ・タブレットだけ共有シート */
var PHONE=(function(){ try{ var u=navigator.userAgent||''; return /Android|iPhone|iPad|iPod|Mobile/i.test(u)||(/Macintosh/.test(u)&&navigator.maxTouchPoints>1); }catch(e){ return false; } })();
function pack(blob){ var name=fileName(), file=null; try{ file=new File([blob],name,{ type:'image/png' }); }catch(e){} var can=false; try{ can=!!(PHONE&&file&&navigator.share&&navigator.canShare&&navigator.canShare({ files:[file] })); }catch(e){} return { blob:blob, file:file, name:name, can:can, url:URL.createObjectURL(blob) }; }

/* ---- 送る（ボタンを押したその時に、すぐ呼ぶ。携帯の決まりで、押してからすぐでないと共有の画面が開かない） ---- */
function copyTxt(){ try{ if(navigator.clipboard&&navigator.clipboard.writeText) navigator.clipboard.writeText(TXT+' '+SITE).catch(function(){}); }catch(e){} }
function save(P){ if(P.urls&&P.urls.length>1){ P.urls.forEach(function(u,i){ setTimeout(function(){ var a=document.createElement('a'); a.href=u; a.download=P.names[i]; document.body.appendChild(a); a.click(); setTimeout(function(){ a.remove(); },500); },i*350); }); return; } var a=document.createElement('a'); a.href=P.url; a.download=P.name; document.body.appendChild(a); a.click(); setTimeout(function(){ a.remove(); },500); }
function keep(n){ if(!n) return; var f=favs(); if(f.indexOf(n)>=0) return; f.push(n); favSet(f.slice(0,8)); }
// 戻り値：画面に出すひとこと
/* スマホで SNS を押した時：その SNS のアプリ（ページ）へ、ちゃんと飛ぶ */
var MOB={ LINE:'https://line.me/R/share?text='+E(TXT+' '+SITE), Facebook:'https://www.facebook.com/', TikTok:'https://www.tiktok.com/', Instagram:'https://www.instagram.com/' };
function mobURL(n){ var q=snsOf(n); return MOB[n]||(q&&q[2])||''; }
var IOS=(function(){ try{ var u=navigator.userAgent||''; return /iPhone|iPad|iPod/.test(u)||(/Macintosh/.test(u)&&navigator.maxTouchPoints>1); }catch(e){ return false; } })();
function jump(n){ var u=mobURL(n); if(!u) return; var a=document.createElement('a'); a.href=u; a.target='_blank'; a.rel='noopener'; document.body.appendChild(a); a.click(); setTimeout(function(){ a.remove(); },500); }
function iosSteps(P,n){ var d=document.getElementById('lbShare'); if(!d){ var bb=document.getElementById('lbShotBar'); if(bb){ bb._P=null; barClose(); } var pr=open({ _lbP:P }); if(pr&&pr.then) pr.then(function(){ iosSteps(P,n); }); return; } var bx=d.querySelector('.lbs2-b'); if(!bx) return; var many=P.urls&&P.urls.length>1;
  bx.innerHTML='<div class="lbs2-st2"><p class="lbs2-sh"><span class="lbs2-o" style="background:'+bgc(n)+'">'+ICO[n]+'</span> '+n+' に出す（2つだけ）</p>'
   +'<p class="lbs2-sp"><b>①</b> 写真を iPhone に保存</p><button type="button" class="lbs2-sv2" data-lbs2save="1">📥 写真を保存する</button><p class="lbs2-sm">出てきた画面で「'+(many?P.urls.length+'枚の画像を保存':'画像を保存')+'」を押してね。（上の写真を長押しして「“写真”に保存」でもOK）</p>'
   +'<p class="lbs2-sp"><b>②</b> '+n+' をひらく</p><a class="lbs2-go2" href="'+mobURL(n)+'" target="_blank" rel="noopener" style="background:'+bgc(n)+'">'+n+' をひらく →</a><p class="lbs2-sm">'+n+' で、保存した写真をえらんで投稿してね。（文章 '+TAG+' はコピーしたので、貼りつけられます）</p>'
   +'<button type="button" class="lbs2-bk" data-lbs2back="1">← ほかの SNS をえらぶ</button></div>'; }
document.addEventListener('click',function(e){ var d=document.getElementById('lbShare'); if(!d||!d._P) return;
  if(e.target.closest('[data-lbs2save]')){ e.preventDefault(); var P=d._P; try{ if(P.can) navigator.share({ files:P.files&&P.files.length?P.files:[P.file] }).catch(function(){}); else save(P); }catch(_){ save(P); } return; }
  if(e.target.closest('[data-lbs2back]')){ e.preventDefault(); if(d._draw) d._draw(); return; } },true);
function send(P,n,say){ var q=n?snsOf(n):null; copyTxt(); if(n) keep(n);
  if(PHONE&&n&&q){ if(IOS){ iosSteps(P,n); return; } save(P); jump(n); say&&say('写真を保存しました。ひらいた「'+n+'」で、保存した写真をえらんで投稿してね。（文章 '+TAG+' はコピーしたので、貼りつけられます）'); return; }
  if(P.can){ try{ navigator.share({ files:P.files&&P.files.length?P.files:[P.file], title:'LIFE BOOK' }).then(function(){ say&&say('📤 出しました！ ありがとう 💗'); }).catch(function(err){ if(err&&err.name!=='AbortError') say&&say('うまく開けませんでした。もう一度押してみてね。'); }); }catch(err){ say&&say('うまく開けませんでした。もう一度押してみてね。'); return; }
    say&&say(n?'出てきた画面で「'+n+'」を押してね。（文章 '+TAG+' はコピーしたので、貼りつけられます）':'出てきた画面で、出したい SNS を押してね。（文章 '+TAG+' はコピーしたので、貼りつけられます）'); return; }
  // パソコン：写真を保存して、その SNS の投稿ページを開く
  save(P); if(q){ try{ window.open(q[2],'_blank','noopener'); }catch(e){} say&&say('写真を保存しました。開いた「'+n+'」の画面で、保存した写真（'+(P.urls&&P.urls.length>1?P.urls.length+'枚':P.name)+'）をえらんで投稿してね。'+(n==='X'&&P.urls&&P.urls.length>4?'（X は1回に4枚までです）':'')+(/LINE|X|Facebook|Threads/.test(n)?'':'（文章はコピーしたので、貼りつけられます）')); }
  else say&&say('写真を保存しました。SNS の画面で、保存した写真をえらんで投稿してね。'); }

/* ---- 写真の SNS 画面 ---- */
function close(){ var d=document.getElementById('lbShare'); if(d){ try{ if(d._P) (d._P.urls||[d._P.url]).forEach(function(u){ URL.revokeObjectURL(u); }); }catch(e){} d.remove(); } }
function chip(n,star){ return '<button type="button" class="lbs2-i" data-lbs2="'+n+'"><span class="lbs2-o" style="background:'+bgc(n)+'">'+ICO[n]+(star?'<i>⭐</i>':'')+'</span><span class="lbs2-nm">'+n+'</span></button>'; }
function setHTML(){ var f=favs(); return '<div class="lbs2-set"><p class="lbs2-st">押すと ⭐ がつき、いちばん前に出ます。</p><div class="lbs2-g">'+SNS.map(function(q){ return '<button type="button" class="lbs2-c lbs2-t'+(f.indexOf(q[0])>=0?' on':'')+'" data-lbs2t="'+q[0]+'" style="--c:'+q[1]+'">'+(f.indexOf(q[0])>=0?'⭐ ':'')+q[0]+'</button>'; }).join('')+'</div><label class="lbs2-ck"><input type="checkbox" data-lbs2bar="1"'+(barOn()?' checked':'')+'> 写真を撮ったら、すぐ「🩵 友だちにシェア」ボタンを出す</label></div>'; }
function bodyHTML(P){ var f=favs(), main=['LINE','X','Instagram','Facebook','Threads','TikTok'], L=f.concat(main.filter(function(n){ return f.indexOf(n)<0; })), X=['YouTube','note'].filter(function(n){ return f.indexOf(n)<0; });
  var h='<p class="lbs2-l">どこにシェアする？</p><div class="lbs2-gi">'+L.map(function(n){ return chip(n,f.indexOf(n)>=0); }).join('')+'</div>';
  h+='<p class="lbs2-n" role="status">'+(P.can?''+(IOS?'押すと、写真を保存して その SNS をひらく 2つの手順が出ます。':'押すと、写真を保存して、その SNS をひらきます。保存した写真をえらんで投稿してね。')+'':'押すと、写真を保存して、その SNS のページを開きます。保存した写真をえらんで投稿してね。')+'</p>';
  if(!P.can) h+='<a class="lbs2-sv" href="'+P.url+'" download="'+P.name+'">💾 写真だけ保存する</a>'; else h+='<button type="button" class="lbs2-ot" data-lbs2="">ほかのアプリ（メール・保存など）</button>';
  if(X.length) h+='<div class="lbs2-gx">'+X.map(function(n){ return '<button type="button" class="lbs2-xs" data-lbs2="'+n+'">'+n+'</button>'; }).join('')+'</div>';
  h+='<details class="lbs2-d"><summary>⚙️ いつもの SNS を えらぶ</summary>'+setHTML()+'</details>';
  h+='<p class="lbs2-p">🔒 写真に入るのは、絵と「LIFE BOOK」の小さな文字だけです。名前・住所などは入りません（絵の中の名前ふだは、そのまま写ります）。</p>'; return h; }
function open(el){ close(); var d=document.createElement('div'); d.id='lbShare'; d.className='lbs2'; d.setAttribute('role','dialog'); d.setAttribute('aria-modal','true'); d.setAttribute('aria-label','🩵 友だちにシェア');
  d.innerHTML='<div class="lbs2-in"><h3 class="lbs2-h">🩵 友だちにシェア</h3><div class="lbs2-pv"><p class="lbs2-w">写真を用意しています…</p></div><div class="lbs2-b"></div><button type="button" class="lbs2-x">← 戻る</button></div>'; document.body.appendChild(d);
  var pre=el&&el._lbP?Promise.resolve(el._lbP):(el&&el.then?el:make(el).then(pack));
  return pre.then(function(P){ if(!d.isConnected) return; d._P=P; d.querySelector('.lbs2-pv').innerHTML=P.urls&&P.urls.length>1?'<div class="lbs2-mg">'+P.urls.map(function(u){ return '<img alt="シェアする写真" src="'+u+'">'; }).join('')+'</div><p class="lbs2-mc">'+P.urls.length+'枚 まとめてシェア'+(P.urls.length>4?'（X は1回に4枚までです）':'')+'</p>':'<img alt="シェアする写真" src="'+P.url+'">'; var bx=d.querySelector('.lbs2-b'); var draw=function(){ bx.innerHTML=bodyHTML(P); }; draw(); d._draw=draw; })
    .catch(function(err){ try{ console.warn('[lbshare]',err); }catch(_){} var pv=d.querySelector('.lbs2-pv'); if(pv) pv.innerHTML='<p class="lbs2-w">この写真は、画像にできませんでした。画面の写真（スクリーンショット）で投稿してね。</p>'; }); }
document.addEventListener('click',function(e){ var d=document.getElementById('lbShare'); if(!d||!d.contains(e.target)&&e.target!==d) return;
  if(e.target===d||e.target.closest('.lbs2-x')){ close(); return; }
  var t=e.target.closest('[data-lbs2t]'); if(t){ var n=t.dataset.lbs2t, f=favs(), i=f.indexOf(n); if(i>=0) f.splice(i,1); else f.push(n); favSet(f); if(d._draw){ d._draw(); var dd=d.querySelector('.lbs2-d'); if(dd) dd.open=true; } return; }
  var b=e.target.closest('[data-lbs2]'); if(b&&d._P){ e.preventDefault(); var nt=d.querySelector('.lbs2-n'); send(d._P,b.dataset.lbs2,function(m){ if(nt) nt.textContent=m; }); } });
document.addEventListener('change',function(e){ var c=e.target.closest&&e.target.closest('[data-lbs2bar]'); if(c){ try{ localStorage.setItem('lb.snsBar',c.checked?'1':'0'); }catch(_){} } });
document.addEventListener('keydown',function(e){ if(e.key==='Escape'&&document.getElementById('lbShare')) close(); });

/* ---- 撮った直後のボタン（画面の下に 20秒） ---- */
var barT=0;
function barClose(){ var b=document.getElementById('lbShotBar'); if(b){ try{ if(b._P) URL.revokeObjectURL(b._P.url); }catch(e){} b.remove(); } clearTimeout(barT); }
function shotBar(getEl){ if(!barOn()) return; barClose(); var b=document.createElement('div'); b.id='lbShotBar'; b.className='lbsb'; b.setAttribute('role','region'); b.setAttribute('aria-label','いま撮った写真を 友だちにシェア');
  var f=favs().slice(0,3); b.innerHTML='<button type="button" class="lbsb-go" data-lbsb="">🩵 この写真を 友だちにシェア</button>'+(f.length?'<div class="lbsb-f">'+f.map(function(n){ return '<button type="button" class="lbsb-c" data-lbsb="'+n+'" aria-label="'+n+'"><span class="lbs2-o" style="background:'+bgc(n)+'">'+ICO[n]+'</span><span>'+n+'</span></button>'; }).join('')+'</div>':'')+'<p class="lbsb-n" role="status"></p><button type="button" class="lbsb-x">あとで</button>';
  document.body.appendChild(b); barT=setTimeout(barClose,20000);
  // 写真の画像は、撮った絵が出そろってから、ひまな時に用意する（押した時にすぐ共有の画面を開けるように）
  var go=function(){ if(!b.isConnected) return; var el=null; try{ el=getEl(); }catch(e){} if(!el){ return; } b._Q=make(el).then(pack).then(function(P){ if(b.isConnected) b._P=P; return P; }); b._Q.catch(function(){}); };
  if(window.requestIdleCallback) requestIdleCallback(go,{ timeout:1500 }); else setTimeout(go,700);
  b.addEventListener('click',function(e){ if(e.target.closest('.lbsb-x')){ barClose(); return; } var c=e.target.closest('[data-lbsb]'); if(!c) return; var n=c.dataset.lbsb, nt=b.querySelector('.lbsb-n');
    clearTimeout(barT); barT=setTimeout(barClose,30000);
    if(b._P&&n){ send(b._P,n,function(m){ if(nt) nt.textContent=m; }); return; }
    // まだ用意できていない時・「SNS に出す」：写真の SNS 画面を開く
    var P=b._P; if(P){ var holder={ _lbP:P }; b._P=null; barClose(); open(holder); return; }
    if(b._Q){ barClose(); open(b._Q); return; } var el=null; try{ el=getEl(); }catch(_){} barClose(); if(el) open(el); }); }

/* ---- 📒 アルバム：5枚まで選んで、まとめてシェア（MITSUさん 2026-12-16「まとめて5枚まで1回で」） ---- */
var MAX=5, selOn=false, sel=[];
function selBar(){ var d=document.getElementById('gsZoom'); if(!d) return; var h=d.querySelector('.hsa:not(.hsa-big)'); if(!h){ selOn=false; sel=[]; return; }
  var t=h.querySelector('.lbsel-t'); if(!t){ t=document.createElement('div'); t.className='lbsel-t'; var f=h.querySelector('.hsa-f'); if(f) f.parentNode.insertBefore(t,f.nextSibling); else h.insertBefore(t,h.firstChild); }
  var html=selOn?'<p class="lbsel-p">シェアしたい写真を押してね（'+MAX+'枚まで）　<b>'+sel.length+' / '+MAX+'</b></p><div class="lbsel-r"><button type="button" class="lbsel-go"'+(sel.length?'':' disabled')+'>🩵 選んだ '+sel.length+'枚を 友だちにシェア</button><button type="button" class="lbsel-x">やめる</button></div>'
    :'<button type="button" class="lbsel-on">🩵 まとめて友だちにシェア（'+MAX+'枚まで）</button>';
  if(t.innerHTML!==html) t.innerHTML=html;
  h.querySelectorAll('.hsa-c').forEach(function(c){ var k=sel.indexOf(c.dataset.hsai); if(c.classList.contains('lbsel-c')!==selOn) c.classList.toggle('lbsel-c',selOn); if(c.classList.contains('lbsel-y')!==(k>=0)) c.classList.toggle('lbsel-y',k>=0); var m=c.querySelector('.lbsel-n'); if(k>=0){ if(!m){ m=document.createElement('span'); m.className='lbsel-n'; c.appendChild(m); } if(m.textContent!==String(k+1)) m.textContent=k+1; } else if(m) m.remove(); }); }
window.addEventListener('click',function(e){ var d=document.getElementById('gsZoom'); if(!d||!d.contains(e.target)) return;
  if(e.target.closest('.lbsel-on')){ e.preventDefault(); e.stopPropagation(); selOn=true; sel=[]; selBar(); return; }
  if(e.target.closest('.lbsel-x')){ e.preventDefault(); e.stopPropagation(); selOn=false; sel=[]; selBar(); return; }
  if(e.target.closest('.lbsel-go')){ e.preventDefault(); e.stopPropagation(); var els=sel.map(function(i){ return d.querySelector('.hsa-c[data-hsai="'+i+'"] .hsa-a'); }).filter(Boolean); if(!els.length) return;
    var q=els.reduce(function(pr,el){ return pr.then(function(L){ return make(el).then(function(b){ L.push(b); return L; }).catch(function(){ return L; }); }); },Promise.resolve([])).then(function(L){ if(!L.length) throw new Error('none'); return packMany(L); });
    open(q); return; }
  if(selOn){ var c=e.target.closest('.hsa-c'); if(c){ e.preventDefault(); e.stopPropagation(); var i=c.dataset.hsai, k=sel.indexOf(i); if(k>=0) sel.splice(k,1); else if(sel.length<MAX) sel.push(i); else { var p=d.querySelector('.lbsel-p'); if(p) p.textContent='まとめてシェアできるのは '+MAX+'枚までです。'; return; } selBar(); } } },true);
// アルバムが描きなおされた時（タブ・もっと見る）も、ボタンと選んだ印をつけなおす
(function(){ var busy=false; function hook(){ var d=document.getElementById('gsZoom'); if(!d||d._lbsel) return; d._lbsel=1; new MutationObserver(function(){ if(busy) return; var h=d.querySelector('.hsa:not(.hsa-big)'); if(!h){ selOn=false; sel=[]; return; } if(!h.querySelector('.lbsel-t')||(selOn&&h.querySelector('.hsa-c:not(.lbsel-c)'))){ busy=true; selBar(); busy=false; } }).observe(d,{ childList:true, subtree:true }); var h0=d.querySelector('.hsa:not(.hsa-big)'); if(h0) selBar(); }
  new MutationObserver(function(){ if(document.getElementById('gsZoom')) hook(); }).observe(document.body,{ childList:true }); hook(); })();

/* ---- 前からの「📤 SNS にシェア」ボタン（アルバムなど）も、新しい画面で開く ---- */
window.lbShareOpen=function(el){ return open(el); }; window.lbShareClose=close;
// 📒 アルバムのいちばん新しい写真（ty＝pet など）を、画面の外に描いて返す
function albLatest(ty){ try{ if(typeof hsAlbItems!=='function'||typeof hsAlbArt!=='function') return null; var L=hsAlbItems(), it=null; for(var i=0;i<L.length;i++){ if(L[i].ty===ty){ if(!it||L[i].t>it.t) it=L[i]; } } if(!it) return null;
  var h=document.getElementById('lbShareHost'); if(!h){ h=document.createElement('div'); h.id='lbShareHost'; h.setAttribute('aria-hidden','true'); h.style.cssText='position:fixed;left:-10000px;top:0;width:480px;pointer-events:none'; document.body.appendChild(h); }
  h.innerHTML='<div class="hsa-ba">'+hsAlbArt(it)+'</div>'; return h.querySelector('svg,canvas,img'); }catch(e){ return null; } }
window.lbShare2={ open:open, make:make, bar:shotBar, favs:favs, SNS:SNS, albLatest:albLatest }; window.lbShotBar=shotBar;
/* v178.282 俳句の色紙・旅の絵はがき：押した時だけ share/lbcard.js を読む（ふだんは読まない＝重くならない） */
var cardP=null; function cardGo(fn){ if(window.lbCard){ fn(window.lbCard); return; } if(!cardP) cardP=new Promise(function(ok,ng){ var v=''; try{ v=(document.querySelector('meta[name="lifebook-version"]')||{}).content||''; }catch(e){} var sc=document.createElement('script'); sc.src='share/lbcard.js?v='+E(v); sc.onload=function(){ ok(); }; sc.onerror=function(){ cardP=null; ng(new Error('load')); }; document.head.appendChild(sc); }); cardP.then(function(){ if(window.lbCard) fn(window.lbCard); }).catch(function(){ try{ alert('読みこめませんでした。電波のよい所で、もう一度押してね。'); }catch(_){} }); }
window.lbCardGo=cardGo;
document.addEventListener('click',function(e){ var b=e.target.closest&&e.target.closest('[data-lbcard-got],[data-fl-skoff]'); if(!b) return; e.preventDefault(); e.stopPropagation();
  if(b.dataset.flSkoff){ try{ localStorage.setItem('fl.sk',''); if(typeof flReadForm==='function') flReadForm(); flOpen(); }catch(_){} return; }
  var g=null; try{ g=(store.get(KEY_FLGOT,[])||[])[+b.dataset.lbcardGot]; }catch(_){} if(g&&g.h) cardGo(function(c){ c.haiku(String(g.h).split('／'),String(g.by||''),{ ss:g.sk, got:1 }); }); },true);
document.addEventListener('click',function(e){ var b=e.target.closest&&e.target.closest('[data-lbcard-city]'); if(!b) return; e.preventDefault(); e.stopPropagation(); var x=null; try{ x=window.lbRvBase(b.dataset.lbcardCity); }catch(_){} if(x) cardGo(function(c){ c.city(x); }); },true);
document.addEventListener('click',function(e){ var b=e.target.closest&&e.target.closest('[data-lbcard-hk],[data-lbcard-pc]'); if(!b) return; e.preventDefault(); e.stopPropagation();
  if(b.dataset.lbcardHk!=null){ var k=b.dataset.lbcardHk, h=null; try{ if(k==='cur'){ if(typeof flReadForm==='function') flReadForm(); h=_flH; } else h=flHkList()[+k]; }catch(_){} var by=''; try{ by=String(store.get(KEY_ME,'')||''); }catch(_){} cardGo(function(c){ c.haiku(h,by,{ add:k==='cur'&&!!document.querySelector('[data-fl-send]') }); }); return; }
  var v=b.dataset.lbcardPc, x=null, send=false; try{ if(v==='rv') x=window._lbRvCur; else if(/^hsa:/.test(v)){ var it=_hsaL[+v.slice(4)]; if(it&&it.ty==='ride'){ x=it.x; send=true; } else if(it&&it.ty==='rvg') x=it.x.x; } if(v==='rv'&&x) send=true; }catch(_){} if(x) cardGo(function(c){ c.postcard(x,send); }); },true);


/* ---- いろいろな場所に「📤 SNS」ボタンを足す ---- */
// どこでも：data-lbshare-q="CSS セレクタ" のボタンを押すと、その写真を SNS 画面へ
document.addEventListener('click',function(e){ var b=e.target.closest&&e.target.closest('[data-lbshare-q]'); if(!b) return; e.preventDefault(); e.stopPropagation(); var el=null; try{ el=document.querySelector(b.dataset.lbshareQ); }catch(_){} if(el) open(el); },true);

// 届いたお花（花束＋俳句）：花束の絵と俳句を1枚のカードに。送ってくれた人の名前は入れない（友だちの名前を外に出さない）
async function gotCard(li){ var art=li.querySelector('.fl-got-art svg'), hk=li.querySelector('.fl-haiku'), nm=li.querySelector('.tiny'); if(!art) throw new Error('none');
  var o=await svgImg(art); var W=1200, H=900, cv=document.createElement('canvas'); cv.width=W; cv.height=H; var x=cv.getContext('2d');
  var g=x.createLinearGradient(0,0,0,H); g.addColorStop(0,'#FFF6F9'); g.addColorStop(1,'#FCE4EC'); x.fillStyle=g; x.fillRect(0,0,W,H);
  var bw=520, bh=Math.min(760,bw*o.h/o.w), s=Math.min(bw/o.w,bh/o.h), dw=o.w*s, dh=o.h*s; x.drawImage(o.im,60+(bw-dw)/2,(H-dh)/2,dw,dh);
  var lines=hk?hk.innerText.split(/\n+/).map(function(t){ return t.trim(); }).filter(Boolean):[]; var fs=58; x.fillStyle='#4A3642'; x.textBaseline='middle';
  x.font='500 '+fs+'px "Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif'; var y0=H/2-(lines.length-1)*fs*.85;
  lines.forEach(function(t,i){ x.fillText(t,640,y0+i*fs*1.7); });
  if(nm&&nm.textContent){ x.font='400 24px "Hiragino Sans","Noto Sans JP",sans-serif'; x.fillStyle='#8A6A78'; var t=nm.textContent; if(t.length>30) t=t.slice(0,29)+'…'; x.fillText('💐 '+t,640,H-90); }
  mark(x,W,H); return toBlob(cv); }
/* Channel の今のようす（Life Record：部屋の絵＋プロフィール）。Higher Self の名前・番号は入れない */
function txtOf(el){ if(!el) return ''; var c=el.cloneNode(true); c.querySelectorAll('rt,rp,.chn-tag,button,script,style').forEach(function(n){ n.remove(); }); return (c.innerText||c.textContent||'').replace(/[ \t]+/g,' ').trim(); }
function wrapL(x,t,mw){ var out=[], line=''; for(var i=0;i<t.length;i++){ var ch=t[i]; if(ch==='\n'){ out.push(line); line=''; continue; } if(x.measureText(line+ch).width>mw&&line){ out.push(line); line=ch; } else line+=ch; } if(line) out.push(line); return out; }
async function chCard(){ var art=document.querySelector('.life-art svg'), card=document.querySelector('.idcard'); if(!card) throw new Error('none');
  var W=1200, P=72, im=null, ih=0; if(art){ try{ im=await svgImg(art); ih=Math.round(W*im.h/im.w); }catch(e){ im=null; } }
  var who=txtOf(card.querySelector('.who')), kana=txtOf(card.querySelector('.kana')), age=txtOf(card.querySelector('.age'));
  var whoBox=card.querySelector('.who'), mean=''; try{ var mm=whoBox&&whoBox.parentElement; if(mm){ var c2=mm.cloneNode(true); c2.querySelectorAll('.who,.kana').forEach(function(n){ n.remove(); }); mean=txtOf(c2); } }catch(e){}
  var facts=[].slice.call(card.querySelectorAll('.facts span')).map(txtOf).filter(Boolean);
  var clk=txtOf(card.querySelector('.clockline')), gr=txtOf(card.querySelector('.gr-line'));
  var lt=''; try{ var lte=[].slice.call(card.children).filter(function(n){ return !/^(who|kana|age|facts|clockline|gr-line)$/.test(n.className)&&!n.querySelector('.who'); }); lt=lte.map(txtOf).filter(Boolean).join(' ').replace(/\s*\n\s*/g,' '); }catch(e){}
  var m=document.createElement('canvas').getContext('2d'), SANS='"Hiragino Sans","Noto Sans JP",sans-serif', SER='"Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif', mw=W-P*2;
  var rows=[]; var add=function(t,font,col,lh,gap,mx){ if(!t) return; m.font=font; wrapL(m,t,mx||mw).forEach(function(l){ rows.push({ t:l, font:font, col:col, lh:lh }); }); if(gap) rows.push({ gap:gap }); };
  add('Channel','italic 400 40px '+SER,'#B07A92',54,0);
  add(who,'700 52px '+SANS,'#FFFFFF',70,0,mw-240);
  if(kana&&kana!==who) add(kana,'400 30px '+SANS,'#A9A3B5',46,0,mw-240);
  rows.push({ gap:14 }); add(mean,'400 29px '+SANS,'#C9C3D3',46,18,mw-240);
  rows.push({ line:1 }); rows.push({ gap:22 });
  facts.forEach(function(f){ add(f,'400 31px '+SANS,'#D6D1DE',50,0); }); rows.push({ gap:10 });
  add(clk,'400 28px '+SANS,'#A9A3B5',44,10); add(lt,'400 28px '+SANS,'#D6D1DE',44,0); add(gr,'400 30px '+SANS,'#FFFFFF',48,0);
  var th=rows.reduce(function(a,r){ return a+(r.lh||r.gap||(r.line?2:0)); },0), CH=Math.round(th+P*2), H=ih+CH;
  var cv=document.createElement('canvas'); cv.width=W; cv.height=H; var x=cv.getContext('2d');
  x.fillStyle='#F3B48C'; x.fillRect(0,0,W,ih); if(im) x.drawImage(im.im,0,0,W,ih);
  x.fillStyle='#171B26'; x.fillRect(0,ih,W,CH); x.textBaseline='middle'; var y=ih+P;
  if(age){ x.font='300 150px '+SER; x.fillStyle='#FFFFFF'; x.textAlign='right'; var an=age.replace(/歳/,''); x.fillText(an,W-P-60,ih+P+230); x.font='400 40px '+SANS; x.fillText('歳',W-P,ih+P+250); x.textAlign='left'; }
  rows.forEach(function(r){ if(r.gap){ y+=r.gap; return; } if(r.line){ x.fillStyle='rgba(255,255,255,.18)'; x.fillRect(P,y,mw,2); y+=2; return; } x.font=r.font; x.fillStyle=r.col; x.fillText(r.t,P,y+r.lh/2); y+=r.lh; });
  mark(x,W,H); return toBlob(cv); }
document.addEventListener('click',function(e){ var b=e.target.closest&&e.target.closest('[data-lbshare-ch]'); if(!b) return; e.preventDefault(); e.stopPropagation(); open(chCard().then(pack)); },true);
document.addEventListener('click',function(e){ var b=e.target.closest&&e.target.closest('[data-lbshare-got]'); if(!b) return; e.preventDefault(); e.stopPropagation(); var li=b.closest('li'); if(li) open(gotCard(li).then(pack)); },true);

var css='.lbs2-st2{text-align:left}.lbs2-sh{display:flex;align-items:center;gap:8px;font-weight:800;font-size:16px;margin:4px 0 8px;color:#333}.lbs2-sh .lbs2-o{width:34px;height:34px;font-size:14px}.lbs2-sp{margin:10px 0 6px;font-weight:700;color:#1F86B3}.lbs2-sv2,.lbs2-go2,.lbs2-bk{box-sizing:border-box;display:flex;align-items:center;justify-content:center;width:100%;min-height:46px;border-radius:999px;font:inherit;font-weight:800;font-size:15px;text-decoration:none;cursor:pointer}.lbs2-sv2{background:#fff;color:#1F86B3;border:2px solid #5EC4EC;box-shadow:0 2px 0 #BDE9F8}.lbs2-go2{color:#fff!important;border:0}.lbs2-bk{margin-top:14px;background:#fff;color:#D9467A;border:2px solid #FFB3C8}.lbs2-sm{margin:6px 2px 0;font-size:12.5px;color:#6A5A64;line-height:1.6}.lbs2{position:fixed;inset:0;z-index:9600;background:rgba(40,25,40,.6);display:flex;align-items:center;justify-content:center;padding:12px}.lbs2-in{box-sizing:border-box;width:min(520px,100%);max-height:94vh;overflow:auto;background:#FFFDFE;color:#3A2E38;border-radius:22px;padding:14px 16px 16px;box-shadow:0 10px 30px rgba(0,0,0,.3);text-align:center;font-family:inherit}.lbs2-h{margin:4px 0 10px;font-size:18px;color:#2E9BC6}.lbs2-pv{border-radius:14px;overflow:hidden;background:#F6EEF2;min-height:80px;display:grid;place-items:center}.lbs2-pv img{display:block;width:100%;height:auto;max-height:42vh;object-fit:contain;-webkit-touch-callout:default}.lbs2-w{margin:0;padding:22px 12px;font-size:14px;color:#6F626B}.lbs2-b{margin:10px 0 4px}.lbs2-go,.lbs2-x{box-sizing:border-box;display:flex;align-items:center;justify-content:center;width:100%;min-height:48px;padding:0 14px;border-radius:999px;font:inherit;font-size:16px;font-weight:700;text-decoration:none;cursor:pointer;border:2px solid #E86A88;background:#FF8FAA;color:#fff;box-shadow:0 3px 0 #D85878}.lbs2-x{margin-top:10px;font-size:15px;min-height:44px}.lbs2-l{margin:12px 2px 6px;font-size:13px;font-weight:700;color:#C2476B;text-align:left}.lbs2-g{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.lbs2-c{box-sizing:border-box;min-height:44px;padding:0 4px;border-radius:999px;font:inherit;font-size:14px;font-weight:700;cursor:pointer;border:2px solid var(--c,#E86A88);background:#fff;color:var(--c,#C2476B);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.lbs2-c.on{background:var(--c,#E8508E);color:#fff}.lbs2-n{margin:10px 2px 4px;font-size:12.5px;line-height:1.6;color:#6F626B;min-height:1em;text-align:left}.lbs2-d{margin:8px 0 0;text-align:left;font-size:13px}.lbs2-d summary{cursor:pointer;color:#8A6A78;font-weight:700;padding:6px 2px}.lbs2-st{margin:4px 2px 8px;font-size:12.5px;color:#6F626B}.lbs2-t{font-size:13px}.lbs2-ck{display:flex;gap:8px;align-items:flex-start;margin:10px 2px 2px;font-size:12.5px;line-height:1.5;color:#5A4A55}.lbs2-ck input{width:20px;height:20px;flex:none;accent-color:#E8508E}.lbs2-p{margin:8px 2px 0;font-size:11.5px;line-height:1.5;color:#8A7A85;text-align:left}'
 +'.lbsb{border-color:#BDE9F8!important;position:fixed;left:50%;bottom:calc(12px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:9550;box-sizing:border-box;width:min(440px,calc(100% - 20px));background:#FFFDFE;border:2px solid #FFC2D1;border-radius:20px;padding:10px 10px 6px;box-shadow:0 8px 24px rgba(80,30,60,.28);text-align:center;animation:lbsbIn .25s ease-out 1}@keyframes lbsbIn{from{transform:translate(-50%,30px);opacity:0}to{transform:translate(-50%,0);opacity:1}}.lbsb-go{box-sizing:border-box;width:100%;min-height:48px;border-radius:999px;border:2px solid #E86A88;background:#FF8FAA;color:#fff;font:inherit;font-size:14.5px;font-weight:700;cursor:pointer;box-shadow:0 3px 0 #D85878;padding:0 8px}.lbsb-f{display:grid;grid-template-columns:repeat(auto-fit,minmax(0,1fr));gap:6px;margin-top:8px}.lbsb-c{min-height:42px;border-radius:999px;border:2px solid var(--c);background:var(--c);color:#fff;font:inherit;font-size:13.5px;font-weight:700;cursor:pointer;white-space:nowrap}.lbsb-n{margin:6px 4px 0;font-size:12px;line-height:1.5;color:#6F626B;text-align:left}.lbsb-n:empty{display:none}.lbsb-x{margin:2px 0 0;padding:6px 12px;border:0;background:none;font:inherit;font-size:12.5px;color:#8A6A78;text-decoration:underline;cursor:pointer}'
 +'.lbs2-gi{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px 6px;padding:4px 0 2px}.lbs2-i{border:0;background:none;padding:2px;cursor:pointer;font:inherit;display:flex;flex-direction:column;align-items:center;gap:4px}.lbs2-o{position:relative;width:56px;height:56px;border-radius:50%;display:grid;place-items:center;color:#fff;font-weight:900;font-size:20px;box-shadow:0 3px 8px rgba(0,0,0,.15)}.lbs2-o i{position:absolute;right:-4px;top:-4px;font-style:normal;font-size:16px}.lbs2-nm{font-size:12px;font-weight:700;color:#5A4A55}.lbs2-sv{box-sizing:border-box;display:flex;align-items:center;justify-content:center;width:100%;min-height:42px;margin:6px 0;border-radius:999px;border:2px solid #5EC4EC;background:#fff;color:#1F86B3;font-weight:700;font-size:14px;text-decoration:none;box-shadow:0 3px 0 #BDE9F8}.lbs2-ot{border:0;background:none;font:inherit;font-size:12.5px;color:#8A6A78;text-decoration:underline;cursor:pointer;padding:4px}.lbs2-gx{display:flex;gap:8px;justify-content:center;margin-top:4px}.lbs2-xs{border:1.5px solid #E5D3DB;background:#fff;color:#8A6A78;border-radius:999px;padding:5px 12px;font:inherit;font-size:12px;cursor:pointer}.lbsb-go{background:#fff!important;color:#1F86B3!important;border-color:#5EC4EC!important;box-shadow:0 3px 0 #BDE9F8!important}.lbsb-f{display:flex!important;justify-content:center;gap:14px!important}.lbsb-c{min-height:0!important;border:0!important;background:none!important;color:#5A4A55!important;display:flex;flex-direction:column;align-items:center;gap:2px;font-size:11px!important;padding:0}.lbsb-c .lbs2-o{width:44px;height:44px;font-size:16px}html body .ph-share.lbfs.lbfs.lbfs.lbfs{font-size:13px!important;min-height:36px!important;padding:6px 16px!important;line-height:1.3!important}html body .lbfs.lbfs.lbfs.lbfs,html body #gsZoom .lbfs.lbfs.lbfs.lbfs,html body #paZoom .lbfs.lbfs.lbfs.lbfs,html body #flDlg .lbfs.lbfs.lbfs.lbfs{background:#fff!important;color:#1F86B3!important;border:2px solid #5EC4EC!important;box-shadow:0 2px 0 #BDE9F8!important;text-shadow:none;border-radius:999px!important}.lbs2-mg{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;padding:4px;width:100%;box-sizing:border-box}.lbs2-mg img{width:100%;height:84px;object-fit:cover;border-radius:8px}.lbs2-mc{margin:2px 0 6px;font-size:12.5px;font-weight:700;color:#1F86B3}.lbsel-t{margin:8px 0 10px}.lbsel-on,.lbsel-go{box-sizing:border-box;min-height:36px;padding:4px 14px;border-radius:999px;border:2px solid #5EC4EC;background:#fff;color:#1F86B3;font:inherit;font-size:13px;font-weight:700;cursor:pointer;box-shadow:0 2px 0 #BDE9F8}.lbsel-go:disabled{opacity:.5}.lbsel-p{margin:0 0 6px;font-size:12.5px;color:#1F86B3}.lbsel-r{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.lbsel-x{border:0;background:none;font:inherit;font-size:12.5px;color:#8A6A78;text-decoration:underline;cursor:pointer}.hsa-c.lbsel-c{position:relative;outline:2px dashed #BDE9F8;outline-offset:-2px}.hsa-c.lbsel-y{outline:3px solid #5EC4EC}.lbsel-n{position:absolute;right:6px;top:6px;width:26px;height:26px;border-radius:50%;background:#5EC4EC;color:#fff;font-weight:800;font-size:14px;display:grid;place-items:center;box-shadow:0 1px 4px rgba(0,0,0,.2)}.pk-bar{display:flex;justify-content:flex-end;gap:8px;margin:8px 0 0}html body .pk-bar .pk-snapb,html body .pk-bar .pk-snsb.lbfs.lbfs{position:static!important;flex:0 1 160px;width:160px!important;min-width:0;height:38px!important;padding:0 6px!important;border-radius:999px!important;font-size:14px!important;text-align:center;justify-content:center;white-space:nowrap;overflow:hidden}.pk-snsb{position:absolute;right:90px;bottom:6px;z-index:6;height:30px;padding:0 12px;border-radius:15px;border:1.5px solid #E86A92;background:#FF8FAA;color:#fff;font:inherit;font-size:12.5px;font-weight:700;cursor:pointer;box-shadow:0 1px 4px rgba(0,0,0,.12)}';
css+='#flDlg .fl-skn{margin:8px 0 0;padding:8px 10px;border-radius:12px;background:#FFF6E0;border:1px solid #F1D08A;font-size:14px;line-height:1.6;color:#6A4A30}#flDlg .fl-skn .linkish{display:block;margin-top:2px;font-size:13px}#flDlg .fl-hkb{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}#flDlg .fl-hkb .linkish{grid-column:1/-1;justify-self:start}#flDlg .fl-hkb .fl-hksave{width:100%;margin:0;height:48px;min-height:48px;padding:0 6px;font-size:13px;line-height:1.2;white-space:nowrap;transform:none;box-sizing:border-box}'; /* v178.282 保管と色紙のボタンを同じ大きさに */
try{ var st=document.createElement('style'); st.id='lbShare2Css'; st.textContent=css; document.head.appendChild(st); }catch(e){}
})();
