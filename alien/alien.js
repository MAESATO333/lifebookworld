/* LIFE BOOK：Over Soul の宇宙人3人（ミント・青・白っぽいグレー）をあちこちに出す（MITSUさん 2026-11-22「可愛いから、もっと、あちこちに」）
   絵は同じフォルダの svg。動きは CSS だけ。画面に見えていない時は止める（固まらないように）。 */
(function(){
  if(window.lbAlien) return;
  var BASE=(function(){ try{ var s=document.currentScript&&document.currentScript.src; if(s) return s.replace(/[^\/]*$/,''); }catch(e){} return 'alien/'; })();
  var RM=false; try{ RM=matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){}
  var css='\
.al-layer{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:3}\
.al-ufo{position:absolute;left:0;width:var(--w,92px);height:auto;animation:alCross var(--d,38s) linear infinite;animation-delay:var(--dl,0s);will-change:transform;transform:translateX(-140%)}\
.al-ufo img{display:block;width:100%;height:auto;animation:alBob 2.6s ease-in-out infinite}\
@keyframes alCross{0%{transform:translateX(-140%)}38%{transform:translateX(var(--to,110vw))}100%{transform:translateX(var(--to,110vw))}}\
@keyframes alBob{0%,100%{transform:translateY(0) rotate(-2deg)}50%{transform:translateY(-6px) rotate(2deg)}}\
.al-hover{position:absolute;width:var(--w,24%);max-width:180px;animation:alBob 3.2s ease-in-out infinite}\
.al-hover img{display:block;width:100%;height:auto}\
.al-walk{position:absolute;left:0;bottom:var(--b,4%);width:var(--w,30px);animation:alWalk var(--d,46s) linear infinite;animation-delay:var(--dl,0s);transform:translateX(-120%)}\
.al-walk img{display:block;width:100%;height:auto;animation:alStep .5s ease-in-out infinite alternate}\
@keyframes alWalk{0%{transform:translateX(-120%)}60%{transform:translateX(var(--to,110vw))}100%{transform:translateX(var(--to,110vw))}}\
@keyframes alStep{from{transform:translateY(0)}to{transform:translateY(-3px)}}\
.al-mini{display:inline-block;vertical-align:middle;width:30px;height:35px;margin-left:2px;animation:alBob 3s ease-in-out infinite}\
.al-wave{display:inline-block;vertical-align:middle;width:16px;height:19px;margin-left:3px;transform-origin:50% 90%;animation:alWave 1.4s ease-in-out infinite}\
@keyframes alWave{0%,100%{transform:rotate(-12deg)}50%{transform:rotate(12deg)}}\
.al-trio{display:block;width:120px;height:auto;margin:6px auto 0;animation:alBob 3.4s ease-in-out infinite}\
.al-paused .al-ufo,.al-paused .al-ufo img,.al-paused .al-walk,.al-paused .al-walk img,.al-paused .al-hover{animation-play-state:paused}\
@media (prefers-reduced-motion:reduce){.al-ufo,.al-ufo img,.al-hover,.al-walk,.al-walk img,.al-mini,.al-wave,.al-trio{animation:none!important}.al-ufo{transform:translateX(30%)}.al-walk{display:none}}';
  function addCss(){ if(document.getElementById('al-css')) return; var s=document.createElement('style'); s.id='al-css'; s.textContent=css; (document.head||document.documentElement).appendChild(s); }
  function img(f,alt){ return '<img src="'+BASE+f+'" alt="'+(alt||'')+'" decoding="async" loading="lazy">'; }
  var io=null; try{ io=new IntersectionObserver(function(es){ es.forEach(function(e){ e.target.classList.toggle('al-paused',!e.isIntersecting); }); }); }catch(e){}
  function layer(host){ if(!host) return null; var L=host.querySelector(':scope > .al-layer'); if(L) return L; try{ if(getComputedStyle(host).position==='static') host.style.position='relative'; }catch(e){}
    L=document.createElement('div'); L.className='al-layer'; L.setAttribute('aria-hidden','true'); host.appendChild(L); if(io) io.observe(L); return L; }
  // UFO（3人が乗っている）が、ときどき横切る
  function ufo(host,o){ o=o||{}; var L=layer(host); if(!L||L.querySelector('.al-ufo')) return; var w=o.w||92, W=host.clientWidth||360;
    var d=document.createElement('div'); d.className='al-ufo'; d.style.cssText='top:'+(o.top||'8%')+';--w:'+w+'px;--d:'+(o.d||38)+'s;--dl:'+(o.dl||-4)+'s;--to:'+(W+w+20)+'px';
    d.innerHTML=img('ufo.svg','');
    L.appendChild(d); }
  // UFO がその場でふわふわ（街の大きい絵）
  function hover(host,o){ o=o||{}; var L=layer(host); if(!L||L.querySelector('.al-hover')) return; var d=document.createElement('div'); d.className='al-hover';
    d.style.cssText='top:'+(o.top||'5%')+';'+(o.left?'left:'+o.left:'right:'+(o.right||'6%'))+';--w:'+(o.w||'24%'); d.innerHTML=img('ufo.svg',''); L.appendChild(d); }
  // 3人が、道を歩いて横切る
  function walk(host,o){ o=o||{}; var L=layer(host); if(!L||L.querySelector('.al-walk')) return; var W=host.clientWidth||360, w=o.w||30;
    [['alien-b-ng.svg',0],['alien-ng.svg',1.1],['alien-g-ng.svg',2.2]].forEach(function(a){ var d=document.createElement('div'); d.className='al-walk';
      d.style.cssText='--b:'+(o.b||'4%')+';--w:'+w+'px;--d:'+(o.d||46)+'s;--dl:'+((o.dl||-10)+a[1])+'s;--to:'+(W+w+10)+'px'; d.innerHTML=img(a[0],''); L.appendChild(d); }); }
  function mini(f){ var s=document.createElement('span'); s.className='al-mini'; s.setAttribute('aria-hidden','true'); s.innerHTML=img(f||'alien-ng.svg',''); s.firstChild.style.cssText='width:100%;height:100%;display:block'; return s; }
  function wave(f){ var s=document.createElement('span'); s.className='al-wave'; s.setAttribute('aria-hidden','true'); s.innerHTML=img(f||'alien-ng.svg',''); s.firstChild.style.cssText='width:100%;height:100%;display:block'; return s; }
  function trioHTML(cls){ return '<img class="al-trio'+(cls?' '+cls:'')+'" src="'+BASE+'trio.svg" alt="" aria-hidden="true" decoding="async" loading="lazy">'; }
  addCss();
  window.lbAlien={ ufo:ufo, hover:hover, walk:walk, mini:mini, wave:wave, trioHTML:trioHTML, base:BASE, reduced:RM };
})();
(function(){ try{ var s=document.createElement('style'); s.textContent='.al-sign{margin:22px 0 4px}.al-sign p{margin:4px 0 0;text-align:right;font-weight:700;font-family:var(--serif,serif);font-size:15px;color:#5A4A6E}'; (document.head||document.documentElement).appendChild(s); }catch(e){} })();
