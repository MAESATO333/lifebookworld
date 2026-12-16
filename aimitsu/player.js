/* v178.288 LIFE BOOK ニュースの「🎧 AIミツさんの声」（2026-12-16 MITSUさん「LIFE BOOK新聞で出します」）
   前里光秀本人がOKを出した声5本（12/6ミニワークの復習）。音声は ▶ を押した時だけ読みこむ。
   画面に「AI出演（本人同意の合成音声）」、3本目のそばに医療機関の案内を出す。字幕は data.js（文と時刻）。 */
(function(){
  var V=(typeof LB_VER!=='undefined'?LB_VER:'1'), BASE='aimitsu/';
  function css(){ if(document.getElementById('lbAmCss')) return; var st=document.createElement('style'); st.id='lbAmCss';
    st.textContent='.am-wrap{margin:8px 0 4px}.am-ai{display:inline-block;background:#FFF0F5;border:2px solid #FFB3C8;color:#D9467A;border-radius:999px;padding:2px 10px;font-size:13px;font-weight:700;margin:0 0 8px}'
    +'.am-c{background:#fff;border:1px solid #DCE8F3;border-radius:14px;padding:10px 12px;margin:0 0 10px;color:#22304D}.am-c.on{border-color:#FFB3C8}'
    +'.am-tt{display:flex;align-items:center;font-weight:700;font-size:16px;line-height:1.5;margin:0 0 8px}.am-no{flex:0 0 auto;width:26px;height:26px;line-height:26px;text-align:center;border-radius:50%;background:#6FB7E8;color:#fff;font-size:14px;margin-right:8px}'
    +'.am-row{display:flex;align-items:center;gap:10px}.am-play{flex:0 0 auto;width:48px;height:48px;border-radius:50%;border:0;background:linear-gradient(#FF9EBB,#FF7AA2);color:#fff;font-size:19px;box-shadow:0 3px 0 #E0577F;cursor:pointer;touch-action:manipulation}'
    +'.am-bar{flex:1 1 auto}.am-tr{height:10px;background:#EAF2FA;border-radius:6px;overflow:hidden;cursor:pointer}.am-f{height:100%;width:0;background:#6FB7E8}.am-tm{font-size:13px;color:#5D6B85;margin-top:3px;font-variant-numeric:tabular-nums}'
    +'.am-sub{min-height:3.2em;margin-top:8px;padding:8px 10px;background:#F7FBFE;border-radius:10px;font-size:15px;line-height:1.7}.am-sub:empty::before{content:"▶ を押すと、字幕が出ます";color:#5D6B85;font-size:14px}'
    +'.am-care{margin-top:8px;background:#FFF8E6;border:1px solid #F5DFA6;border-radius:10px;padding:6px 10px;font-size:14px}.am-all summary{color:#D9467A;font-weight:700;font-size:14px;cursor:pointer;margin-top:6px}.am-all div{white-space:pre-wrap;font-size:14px;line-height:1.8;margin-top:4px}';
    document.head.appendChild(st); }
  function mmss(s){ s=Math.max(0,Math.floor(s||0)); return Math.floor(s/60)+':'+String(s%60).padStart(2,'0'); }
  function esc(t){ return String(t).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  var cur=null;
  function draw(box){ var D=window.AIMITSU||[]; css();
    var w=document.createElement('div'); w.className='am-wrap'; w.innerHTML='<span class="am-ai">AI出演（本人同意の合成音声）</span>'; box.appendChild(w);
    D.forEach(function(it){
      var c=document.createElement('div'); c.className='am-c';
      c.innerHTML='<div class="am-tt"><span class="am-no">'+it.no+'</span>'+esc(it.title)+'</div>'
        +'<div class="am-row"><button type="button" class="am-play" aria-label="'+it.no+'本目を再生">▶</button><div class="am-bar"><div class="am-tr"><div class="am-f"></div></div><div class="am-tm">0:00 / '+mmss(it.sec)+'</div></div></div>'
        +'<div class="am-sub" aria-live="polite"></div>'
        +(it.no===3?'<div class="am-care">体調が悪い時は無理をせず、医療機関にご相談ください。</div>':'')
        +'<details class="am-all"><summary>話している文を全部読む</summary><div>'+esc(it.lines.map(function(l){ return l[1]; }).join('\n'))+'</div></details>';
      w.appendChild(c);
      var a=new Audio(); a.preload='none'; var src=BASE+'aimitsu_0'+it.no+'.mp3?v='+V;
      var btn=c.querySelector('.am-play'), f=c.querySelector('.am-f'), tm=c.querySelector('.am-tm'), sub=c.querySelector('.am-sub'), tr=c.querySelector('.am-tr');
      function line(t){ var s=''; for(var k=0;k<it.lines.length;k++){ if(it.lines[k][0]<=t+0.15) s=it.lines[k][1]; else break; } return s; }
      btn.addEventListener('click',function(e){ e.preventDefault(); e.stopPropagation(); if(!a.src) a.src=src; if(a.paused){ if(cur&&cur!==a) cur.pause(); cur=a; a.play().catch(function(){}); } else a.pause(); });
      a.addEventListener('play',function(){ btn.textContent='❚❚'; btn.setAttribute('aria-label',it.no+'本目を一時停止'); c.classList.add('on'); });
      a.addEventListener('pause',function(){ btn.textContent='▶'; btn.setAttribute('aria-label',it.no+'本目を再生'); c.classList.remove('on'); });
      a.addEventListener('timeupdate',function(){ var d=a.duration||it.sec; f.style.width=(a.currentTime/d*100)+'%'; tm.textContent=mmss(a.currentTime)+' / '+mmss(d); var s=line(a.currentTime); if(sub.textContent!==s) sub.textContent=s; });
      a.addEventListener('ended',function(){ f.style.width='100%'; });
      tr.addEventListener('click',function(e){ if(!a.src) a.src=src; var r=tr.getBoundingClientRect(), d=a.duration||it.sec; try{ a.currentTime=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))*d; }catch(x){} });
    });
  }
  window.lbAimitsu=function(box){ if(window.AIMITSU) return draw(box); var sc=document.createElement('script'); sc.src=BASE+'data.js?v='+V; sc.onload=function(){ draw(box); }; document.head.appendChild(sc); };
})();
