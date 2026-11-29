
/* v178.144（MITSUさん 2026-11-23「季節の服を持たせたい！ ハイヤーセルフが選んで、ペットに10着は着せられるように。柄・色・デザインを増やして。写真を撮りたくなるように。着ない選択も可」）
   形 +10（ゆかた・はれ着・サンタ服 など）、色 +12、模様 +12。クローゼットに10着まで。季節のおすすめ。
   ※ 番号は友だちへ「形.色.模様」で送るので、ふやす時はいつも後ろに足す（キラキラ色 HK_CC の後ろ＝色29〜、模様11〜、形10〜）。 */
(function(){ try{ if(typeof PG_CLS==='undefined'||typeof PG_CLC==='undefined') return;
const SC_S=[['yukata','ゆかた'],['kimono','はれ着'],['santa','サンタ服'],['pumpkin','かぼちゃ服'],['muffler','マフラー'],['down','ダウンコート'],['jinbei','じんべい'],['tux','タキシード'],['dress','ドレス'],['swim','水着']];
const SC_C=[['桜色','#FFC4D6'],['紺','#2B3A67'],['ワインレッド','#8E2846'],['山吹色','#F4B400'],['ミント','#A8E6CF'],['藤色','#B9A3D9'],['こげ茶','#6B4A35'],['グレー','#A7A9AC'],['クリーム','#FFF3C4'],['若草色','#C3D825'],['朱色','#EB6238'],['空色','#A0D8EF']];
const SC_M=[['雪','❄'],['さくら','🌸'],['もみじ','🍁'],['かぼちゃ','🎃'],['ツリー','🎄'],['金魚','🐠'],['音符','♪'],['お月さま','☾'],['クローバー','🍀'],['リボン','🎀'],['ひまわり','🌻'],['いちご','🍓']];
const S0=10, C0=29, M0=11;
if(PG_CLS.length!==S0||PG_CLC.length!==C0||PG_CLM.length!==M0) return; // 前提がちがう時は何もしない（番号がずれないように）
SC_S.forEach(x=>PG_CLS.push(x)); SC_C.forEach(x=>PG_CLC.push(x)); SC_M.forEach(x=>PG_CLM.push(x));
window.SC_IDX={ S0, C0, M0 };
// 新しい形の絵（もとの pgClBoxes と同じつつみ方）
const PB=pgClBoxes; pgClBoxes=function(T,H,cl){ const key=PG_CLS[cl.s]&&PG_CLS[cl.s][0]; if(cl.s<S0||!key) return PB.apply(this,arguments);
  const [x,y,z,w,d,h]=T, LX=w>=d, tc=LX?x+w/2:y+d/2, hc=H?(LX?H[0]+H[3]/2:H[1]+H[4]/2):tc-1, f=hc>=tc?1:-1; const col=(PG_CLC[cl.c]||PG_CLC[0])[1], dk=bkShade(col,.8);
  const mk=(a,b,z0,z1,pad,c,pat)=>{ const s0=f>0?a:1-b, s1=f>0?b:1-a; let bx,by,bw,bd; if(LX){ bx=x+s0*w-pad*.3; bw=(s1-s0)*w+pad*.6; by=y-pad; bd=d+2*pad; } else { by=y+s0*d-pad*.3; bd=(s1-s0)*d+pad*.6; bx=x-pad; bw=w+2*pad; } const B=[bx,by,z+z0*h,bw,bd,(z1-z0)*h]; return B.concat([c||col, pat===false?null:pgClPat(B,cl.m,c||col)]); };
  const light=/^#(F|E|D|C|A[0-9A-F]E)/i.test(col), obi=light?'#E8505B':'#FFD93D', W='#FFFFFF', e=.035;
  /* v178.197（MITSUさん 2026-11-28「サンタ服に見えない」）：サンタ服は 1つの上着の箱に、白いふわふわ（えり・すそ・おしり）と黒いベルト＋金のバックルを面にかく。
     上着の色はいつもサンタの赤（選んだ色が赤のなかまなら、その赤）。選んだ色はバックルに、模様・キラキラは赤の上にのせる。箱を分けないので、重なってくずれない */
  /* v178.197→v178.202（MITSUさん「体のサイズに合わせた服に」）：サンタ服は、からだの箱そのものの面に かく（大きな箱をかぶせない）。
     からだと同じ大きさ・同じ形で、おしりの はしと おなかの下は からだの色のまま見える。赤い服＋白いふわふわ＋黒いベルト＋バックル。
     上着の色はいつもサンタの赤（選んだ色が赤のなかまなら その赤）。選んだ色はバックルに、模様・キラキラは赤の上だけに */
  const santa=()=>{ const RED=['#E8505B','#8E2846','#EB6238','#C4204A','#FF7A6B'], cc=RED.includes(col)?col:'#D8283A';
    const tcol=T[6]||'#C98A4B', tex=typeof T[7]==='function'?T[7]:null, UP=h>1.25*Math.max(w,d);
    // 服のある所（からだの中の小さな箱）：頭がわ〜おしりの少し手前、おなかの下は少しあける
    const s0=UP?0:.1, z0=UP?.06:.16; let bx=x,by=y,bw=w,bd=d; if(!UP){ if(LX){ bx=x+(f>0?s0:0)*w; bw=(1-s0)*w; } else { by=y+(f>0?s0:0)*d; bd=(1-s0)*d; } }
    const bz=z+z0*h, bh=(1-z0)*h, C=[bx,by,bz,bw,bd,bh], pat=pgClPat(C,cl.m,cc), gold=(/^#(3A|2B|23|6B)/i.test(col)||RED.includes(col))?'#F2C94C':col;
    const at=s=>f>0?s:1-s; // 服の中の向き 0=おしりがわ 1=頭がわ
    return [[x,y,z,w,d,h,tcol,P=>{ const q=(X,Y,Z)=>{ const r=P(X,Y,Z); return r[0].toFixed(1)+','+r[1].toFixed(1); };
      const F={ top:(u,v)=>q(bx+u*bw,by+v*bd,bz+bh), front:(u,v)=>q(bx+u*bw,by+bd,bz+v*bh), right:(u,v)=>q(bx+bw,by+u*bd,bz+v*bh) }, SH={ top:1.12, front:1, right:.8 };
      const rect=(fc,u0,u1,v0,v1,c)=>{ const g=F[fc]; return `<polygon points="${g(u0,v0)} ${g(u1,v0)} ${g(u1,v1)} ${g(u0,v1)}" fill="${bkShade(c,c===W?Math.max(.9,SH[fc]>1?1:SH[fc]):SH[fc])}"/>`; };
      const side=LX?'front':'right', end=LX?'right':'front', endS=f>0?1:0, endOk=UP||endS===1; // 服の はしの面は、からだの はしと同じ所（頭がわ）だけ かく
      const band=(a0,a1,v0,v1,c,noEnd)=>{ const u0=Math.min(at(a0),at(a1)), u1=Math.max(at(a0),at(a1)); let o='';
        if(v1>=1) o+=LX?rect('top',u0,u1,0,1,c):rect('top',0,1,u0,u1,c);
        o+=rect(side,u0,u1,v0,v1,c); if(endOk&&!noEnd&&a0<=endS&&endS<=a1) o+=rect(end,0,1,v0,v1,c); return o; };
      const ring=(v0,v1,c)=>rect('front',0,1,v0,v1,c)+rect('right',0,1,v0,v1,c);
      const dot=r=>`<circle cx="${r[0].toFixed(1)}" cy="${r[1].toFixed(1)}" r="${(BK_A*.035).toFixed(2)}" fill="${W}"/>`;
      const fl2=vv=>{ let o=''; const n=6; for(let i=0;i<=n;i++){ o+=dot(P(bx+bw*i/n,by+bd,bz+vv*bh))+dot(P(bx+bw,by+bd*i/n,bz+vv*bh)); } return o; };
      const fluff=(a0,a1,vv)=>{ let o=''; const n=7; for(let i=0;i<=n;i++){ const u=at(a0+(a1-a0)*i/n); o+=dot(P(LX?bx+u*bw:bx+bw,LX?by+bd:by+u*bd,bz+vv*bh)); } return o; };
      let o=tex?tex(P):'';
      o+=band(0,1,0,1,cc)+(pat?pat(P):'');                // 赤い服（からだの面の上）
      if(UP){ // たてに長いからだ（カンガルーなど）：すそ・ベルト・えりを、横にぐるりと
        o+=ring(0,.16,W)+fl2(.16)+ring(.44,.54,'#2B2230')+ring(.86,1,W)+rect('top',0,1,0,1,W)+fl2(.86);
        const fc=LX?'right':'front'; o+=rect(fc,.4,.6,.42,.56,gold)+rect(fc,.45,.55,.45,.53,'#2B2230'); return o; }
      o+=band(0,1,0,.2,W)+fluff(0,1,.2);                  // すその白いふわふわ
      o+=band(0,.08,0,1,W,true);                          // せなかの はしの白いふち
      o+=band(.86,1,0,1,W,true)+(endOk&&endS===1?rect(end,0,1,.76,1,W):'')+fluff(.86,1,1); // えりの白いふわふわ
      o+=band(.46,.58,.2,1,'#2B2230');                    // 黒いベルト
      const m=.52; o+=rect(side,at(m)-.045,at(m)+.045,.38,.82,gold)+rect(side,at(m)-.022,at(m)+.022,.5,.7,'#2B2230'); // バックル
      return o; }]]; };
  switch(key){
    case 'yukata': return [mk(0,1.02,-.02,1.0,e+.01),mk(.42,.6,-.03,1.01,e+.03,obi,false)];
    case 'kimono': return [mk(0,1.02,-.06,1.02,e+.015),mk(.4,.62,-.07,1.03,e+.035,'#E8C25A',false),mk(.9,1.04,.55,1.05,e+.03,W,false)];
    case 'santa': return santa();
    case 'pumpkin': return [mk(.08,.96,-.06,1.08,e+.09),mk(.2,.24,-.07,1.09,e+.095,dk,false),mk(.5,.54,-.07,1.09,e+.095,dk,false),mk(.78,.82,-.07,1.09,e+.095,dk,false),mk(.92,1.02,.85,1.12,e+.1,'#3FA36B',false)];
    case 'muffler': return [mk(.86,1.05,.5,1.1,e+.05),mk(.8,.9,-.05,.6,e+.065)];
    case 'down': return [mk(.04,1.02,.04,1.02,e+.06),mk(.36,.39,.03,1.03,e+.065,dk,false),mk(.66,.69,.03,1.03,e+.065,dk,false)];
    case 'jinbei': return [mk(.3,1.0,.25,1.0,e),mk(0,.34,0,.7,e+.02,dk)];
    case 'tux': return [mk(.1,1.0,.12,1.0,e),mk(.88,1.02,.25,1.0,e+.02,W,false),mk(.97,1.05,.72,.9,e+.05,'#E8505B',false)];
    case 'dress': return [mk(.4,1.0,.35,1.0,e),mk(0,.62,-.16,.62,e+.1)];
    case 'swim': return [mk(.28,.62,-.02,.72,e)];
  } return PB.apply(this,arguments); };
// クローゼット（10着まで）p.wd = ['形.色.模様', …]
const WD_MAX=10; let selW=-1;
const wdOf=p=>Array.isArray(p&&p.wd)?p.wd.filter(v=>pgClParse(v)).slice(0,WD_MAX):[];
const PRE=[['shogatsu','🎍 お正月',[S0+1,C0+10,M0+1]],['setsubun','👹 節分',[9,1,3]],['hina','🎎 ひな祭り',[S0+1,C0+0,M0+1]],['kodomo','🎏 こどもの日',[9,7,1]],['tanabata','🎋 七夕',[S0+0,C0+5,6]],['summer','🍉 夏祭り',[S0+0,C0+1,M0+5]],['halloween','🎃 ハロウィン',[S0+3,2,M0+3]],['xmas','🎄 クリスマス',[S0+2,1,M0+0]],['winter','⛄ 冬のおでかけ',[S0+5,9,M0+0]],['muffler','🧣 マフラー',[S0+4,1,4]],['party','🎉 パーティー',[S0+7,10,0]],['spring','🌷 春のおさんぽ',[S0+8,C0+0,7]]];
const chip=(v,i)=>{ const c=pgClParse(v); if(!c) return ''; const m=PG_CLM[c.m]; return `<button type="button" class="pc-w${i===selW?' on':''}" data-pcw="pick|${i}"><span class="pc-dot" style="background:${PG_CLC[c.c][1]}"></span>${m&&m[1]&&c.m?esc(m[1])+' ':''}${esc(PG_CLS[c.s][1])}</button>`; };
function pcBox(p){ const L=wdOf(p), ev=window.lbSeason&&lbSeason.ev&&lbSeason.ev.k; const P=PRE.slice().sort((a,b)=>(b[0]===ev)-(a[0]===ev));
  return `<div class="pc-box"><p class="pg-cll">👗 クローゼット（${L.length}/${WD_MAX}着）</p>${L.length?`<div class="pc-row">${L.map(chip).join('')}</div>`:'<p class="pc-none">まだ服がありません。下で作って「しまう」を押すと、10着まで入れておけます。</p>'}
  <div class="pc-ops"><button type="button" class="pc-b" data-pcw="add">＋ この服をしまう</button>${selW>=0&&selW<L.length?'<button type="button" class="pc-b pc-del" data-pcw="del">🗑 クローゼットから出す</button>':''}</div>
  <p class="pg-cll">🍡 季節のおすすめ</p><div class="pc-row">${P.map(x=>`<button type="button" class="pc-w${x[0]===ev?' pc-now':''}" data-pcw="pre|${x[2].join('.')}">${x[1]}${x[0]===ev?' <small>いま</small>':''}</button>`).join('')}</div></div>`; }
const row=(k,ids,L)=>`<div class="pg-clr" role="group">${ids.map(i=>{ const x=L[i]; return k==='c'?`<button type="button" class="pg-clc" data-pgcl="c|${i}" style="background:${x[1]}" aria-label="${x[0]}" title="${x[0]}"></button>`:`<button type="button" class="pg-clk" data-pgcl="${k}|${i}">${k==='m'&&x[1]?x[1]+' ':''}${x[k==='s'?1:0]}</button>`; }).join('')}</div>`;
const rng=(a,b)=>{ const r=[]; for(let i=a;i<b;i++) r.push(i); return r; };
const CH=pgClHTML; pgClHTML=function(){ let h=CH.apply(this,arguments); try{ const p=mpGet(); let n=0;
    const sIds=rng(0,PG_CLS.length), cIds=rng(0,12).concat(rng(C0,PG_CLC.length)), mIds=rng(0,8).concat(rng(M0,PG_CLM.length));
    h=h.replace(/<div class="pg-clr" role="group">[\s\S]*?<\/div>/g,m=>{ n++; return n===1?row('s',sIds,PG_CLS):n===2?row('c',cIds,PG_CLC):n===3?row('m',mIds,PG_CLM):m; });
    h=h.replace(/形・色・模様を組み合わせて、960通り。/,`形・色・模様を組み合わせて、${(sIds.length*cIds.length*mIds.length).toLocaleString()}通り。クローゼットに10着まで しまえます。`);
    h=h.replace('<div class="pg-clpv"',pcBox(p)+'<div class="pg-clpv"');
    h=h.replace('data-pgcla="off">ぬがせる','data-pgcla="off">着ない（ぬぐ）');
  }catch(e){} return h; };
const RF=pgClRef; pgClRef=function(){ const r=RF.apply(this,arguments); try{ document.querySelectorAll('[data-pgcl]').forEach(b=>{ const [k,i]=b.dataset.pgcl.split('|'); b.classList.toggle('on',!!_pgClD&&_pgClD[k]===+i); }); }catch(e){} return r; };
function pcRedraw(){ try{ const b=document.querySelector('.pc-box'); const p=mpGet(); if(b&&p){ const t=document.createElement('div'); t.innerHTML=pcBox(p); b.replaceWith(t.firstElementChild); } }catch(e){} }
function pcAdd(p,cl,quiet){ const v=pgClStr(cl); if(!v) return false; const L=wdOf(p); if(L.includes(v)){ selW=L.indexOf(v); if(!quiet) pgToast('もうクローゼットに入っています'); return true; } if(L.length>=WD_MAX){ if(!quiet) pgToast('クローゼットがいっぱいです（10着）。どれかを出してから、しまってください'); return false; } L.push(v); p.wd=L; selW=L.length-1; return true; }
// 着せた服は、あいていればクローゼットにも入れる
const SV=pgClSave; pgClSave=function(cl){ const r=SV.apply(this,arguments); try{ if(cl){ const p=mpGet(); if(p&&pcAdd(p,cl,true)){ mpSet(p); } } }catch(e){} return r; };
document.addEventListener('click',e=>{ const t=e.target.closest&&e.target.closest('[data-pcw]'); if(!t) return; e.preventDefault(); e.stopPropagation();
  const [a,v]=t.dataset.pcw.split('|'); const p=mpGet(); if(!p) return; const L=wdOf(p);
  if(a==='pick'){ const c=pgClParse(L[+v]); if(c){ selW=+v; _pgClD=c; pgClRef(); pcRedraw(); } }
  else if(a==='pre'){ const c=pgClParse(v); if(c){ selW=-1; _pgClD=c; pgClRef(); pcRedraw(); } }
  else if(a==='add'){ if(!_pgClD){ pgToast('先に、下で服をえらんでください'); return; } if(pcAdd(p,_pgClD)){ mpSet(p); try{ if(typeof fbPush==='function') setTimeout(()=>fbPush(),300); }catch(_){} pgToast(`${pgClName(_pgClD)}を、クローゼットにしまいました👗`); } pcRedraw(); }
  else if(a==='del'){ if(selW>=0&&selW<L.length){ const nm=pgClName(pgClParse(L[selW])); L.splice(selW,1); p.wd=L; selW=-1; mpSet(p); pgToast(`${nm}を、クローゼットから出しました`); pcRedraw(); } } },true);
const OP=pgClOpen; pgClOpen=function(){ selW=-1; try{ const p=mpGet(); if(p&&p.cl){ selW=wdOf(p).indexOf(pgClStr(p.cl)); } }catch(e){} return OP.apply(this,arguments); };
document.head.insertAdjacentHTML('beforeend',`<style>
.pc-box{ background:#FFF7FA; border:1.5px solid #FFD3E0; border-radius:16px; padding:8px 10px 10px; margin:6px 0 10px; }
.pc-row{ display:flex; gap:6px; overflow-x:auto; -webkit-overflow-scrolling:touch; padding:2px 0 6px; scrollbar-width:thin; }
.pc-w{ flex:none; display:inline-flex; align-items:center; gap:5px; min-height:36px; padding:4px 12px; border-radius:999px; border:1.5px solid #F2B8CB; background:#fff; color:#6A4A58; font:inherit; font-size:13px; font-weight:700; cursor:pointer; white-space:nowrap; }
.pc-w.on{ background:#FF8FAB; border-color:#FF8FAB; color:#fff; } .pc-w small{ font-size:10px; background:#FF6F9F; color:#fff; border-radius:999px; padding:1px 6px; } .pc-w.pc-now{ border-color:#FF6F9F; }
.pc-dot{ width:14px; height:14px; border-radius:50%; border:1px solid rgba(0,0,0,.15); flex:none; }
.pc-none{ font-size:12px; color:#8A7A84; margin:2px 0 6px; line-height:1.6; }
.pc-ops{ display:flex; gap:6px; flex-wrap:wrap; margin:0 0 4px; } .pc-b{ min-height:36px; padding:4px 14px; border-radius:999px; border:0; background:#FF8FAB; color:#fff; font:inherit; font-size:13px; font-weight:700; cursor:pointer; } .pc-del{ background:#fff; color:#C2476B; border:1.5px solid #F2B8CB; }
</style>`);
}catch(e){} })();
/* v178.214〜215（MITSUさん 2026-11-28「靴１２、靴下８、はOK!　色は、５０色、模様は、１５０種類にして」）：ペットの 靴・くつ下。
   服とは べつに はける（p.sh={s,c,m}、友だちへは ~pet 行の sh='形.色.模様'）。足（地面についた細い箱）の面に ぬる＝くつ下、足より少しだけ大きな箱で つつむ＝靴。
   前足が2本に見えるよう すき間を残す。靴の高さは 靴.13・長ぐつ.28 まで。帽子・服と同じく 顔はかくさない（足だけ）。
   番号は うしろに足すだけ（並びを変えると、はいている物が変わってしまう） */
(function(){ try{ if(typeof pbDraw!=='function'||typeof mpArt!=='function'||typeof pgClOk!=='function') return;
const SHS=[['sneaker','スニーカー','k'],['leather','革ぐつ','k'],['rain','長ぐつ','k'],['sandal','サンダル','k'],['boots','ブーツ','k'],['ballet','バレエシューズ','k'],['uwabaki','うわばき','k'],['geta','げた','k'],['zori','ぞうり','k'],['slipper','スリッパ','k'],['loafer','ローファー','k'],['skate','スケート靴','k'],
 ['short','短いくつ下','s'],['high','ハイソックス','s'],['loose','ルーズソックス','s'],['cover','足カバー','s'],['tabi','たび','s'],['warmer','レッグウォーマー','s'],['moko','もこもこくつ下','s'],['toe','五本指くつ下','s']];
const SHC=[['ピンク','#FF8FAB'],['赤','#E8505B'],['オレンジ','#FF9F43'],['黄色','#FFD93D'],['黄緑','#9BDE7E'],['緑','#3FA36B'],['水色','#7FD3F7'],['青','#3E7BD6'],['むらさき','#A67CE0'],['白','#FFFFFF'],['黒','#3A3540'],['茶色','#A0703F'],
 ['桜色','#FFC4D6'],['紺','#2B3A67'],['ワインレッド','#8E2846'],['山吹色','#F4B400'],['ミント','#A8E6CF'],['藤色','#B9A3D9'],['こげ茶','#6B4A35'],['グレー','#A7A9AC'],['クリーム','#FFF3C4'],['若草色','#C3D825'],['朱色','#EB6238'],['空色','#A0D8EF'],
 ['ベージュ','#E8D2B0'],['キャメル','#C98A4B'],['カーキ','#8A8A4A'],['オリーブ','#6B7A2E'],['ターコイズ','#30C5C0'],['エメラルド','#2EA67A'],['ネイビー','#1F2A4F'],['ロイヤルブルー','#2F55C8'],['ラベンダー','#C9B8F0'],['ライラック','#D7A9E3'],['ローズ','#E0567E'],['サーモン','#FF9E8A'],
 ['コーラル','#FF7F6B'],['レモン','#FFF07A'],['マスタード','#D8A82B'],['ボルドー','#6E1F33'],['チャコール','#4A4A50'],['シルバー','#C9CED6'],['ゴールド','#E2B93B'],['ミルクティー','#D9BFA0'],['ピーチ','#FFC9A8'],['ペールブルー','#CFE6FA'],['ペールピンク','#FFE3EC'],['ペールイエロー','#FFF8D6'],['モスグリーン','#5E7A3A'],['あずき色','#96514D']];
const SHM=[['無地','',''],['ボーダー','≡','b'],['細ボーダー','☰','bf'],['太ボーダー','▤','bt'],['たてじま','║','v'],['ななめじま','／','d'],['チェック','＃','ck'],['ギンガム','▦','gi'],['アーガイル','◇','ar'],['水玉','●','dot'],
 ['大きな水玉','◉','bdot'],['小さな水玉','∴','sdot'],['ジグザグ','∧','zz'],['なみなみ','〜','wv'],['ツートン','◐','two'],['つま先カラー','▁','toe'],['口ゴムカラー','▔','cuf'],['3本ライン','≣','l3'],['にじ色しま','≋','rb'],['グラデーション','▒','gr'],
 ['ハート','♥'],['星','★'],['お花','✿'],['雪','❄'],['音符','♪'],['クローバー','♣'],['スペード','♠'],['ダイヤ','◆'],['さんかく','▲'],['キラキラ','✦'],
 ['十字','✚'],['お月さま','☾'],['お日さま','☀'],['くも','☁'],['かさ','☂'],['いかり','⚓'],['ちょうちょ結び','🎀'],['さくら','🌸'],['チューリップ','🌷'],['バラ','🌹'],
 ['ひまわり','🌻'],['ハイビスカス','🌺'],['もみじ','🍁'],['おちば','🍂'],['葉っぱ','🍃'],['よつ葉','🍀'],['ふたば','🌱'],['きのこ','🍄'],['サボテン','🌵'],['もみの木','🌲'],
 ['ヤシの木','🌴'],['ツリー','🎄'],['かぼちゃ','🎃'],['いちご','🍓'],['りんご','🍎'],['みかん','🍊'],['レモン','🍋'],['さくらんぼ','🍒'],['ぶどう','🍇'],['すいか','🍉'],
 ['もも','🍑'],['バナナ','🍌'],['パイナップル','🍍'],['メロン','🍈'],['キウイ','🥝'],['にんじん','🥕'],['くり','🌰'],['ドーナツ','🍩'],['ケーキ','🍰'],['カップケーキ','🧁'],
 ['クッキー','🍪'],['あめ','🍬'],['ぺろぺろキャンディ','🍭'],['ソフトクリーム','🍦'],['かき氷','🍧'],['プリン','🍮'],['チョコ','🍫'],['おにぎり','🍙'],['だんご','🍡'],['おすし','🍣'],
 ['お茶','🍵'],['足あと','🐾'],['ほね','🦴'],['いぬ','🐶'],['ねこ','🐱'],['うさぎ','🐰'],['くま','🐻'],['パンダ','🐼'],['ひよこ','🐥'],['ペンギン','🐧'],
 ['かえる','🐸'],['かめ','🐢'],['ちょう','🦋'],['はち','🐝'],['てんとう虫','🐞'],['くじら','🐳'],['いるか','🐬'],['熱帯魚','🐠'],['たこ','🐙'],['かに','🦀'],
 ['かたつむり','🐌'],['ハリネズミ','🦔'],['りす','🐿'],['きつね','🦊'],['ハムスター','🐹'],['コアラ','🐨'],['ふくろう','🦉'],['インコ','🦜'],['フラミンゴ','🦩'],['ユニコーン','🦄'],
 ['きょうりゅう','🦖'],['ぞう','🐘'],['キリン','🦒'],['ライオン','🦁'],['とら','🐯'],['さる','🐵'],['うし','🐮'],['うま','🐴'],['にわとり','🐔'],['かい','🐚'],
 ['サッカー','⚽'],['野球','⚾'],['バスケ','🏀'],['テニス','🎾'],['車','🚗'],['ロケット','🚀'],['ひこうき','✈'],['汽車','🚂'],['ヨット','⛵'],['自転車','🚲'],
 ['ふうせん','🎈'],['プレゼント','🎁'],['すず','🔔'],['王冠','👑'],['宝石','💎'],['かぎ','🔑'],['ぬいぐるみ','🧸'],['たくさんの音符','🎶'],['ギター','🎸'],['ピアノ','🎹'],
 ['えんぴつ','✏'],['本','📚'],['おうち','🏠'],['富士山','🗻'],['なみ','🌊'],['にじ','🌈'],
 ['三日月','🌙'],['地球','🌍'],['宇宙人','👽'],['にこにこ','😊']];
window.PG_SHS=SHS; window.PG_SHC=SHC; window.PG_SHM=SHM;
let _sh=null;
// 足が見える動物だけ（小さな動物・鳥・魚などは、足が見えないので はけない）
const SH_K=['dog','cat','panda','polarbear','goat','sheep','lion','cheetah','giraffe','alpaca','redpanda','koala','otter']; const shOk=k=>SH_K.includes(k);
const sStr=s=>s?`${s.s}.${s.c}.${s.m}`:'';
const sParse=v=>{ if(v&&typeof v==='object') v=sStr(v); const m=/^(\d+)\.(\d+)\.(\d+)$/.exec(String(v||'')); if(!m) return null; const o={ s:+m[1], c:+m[2], m:+m[3] }; return SHS[o.s]&&SHC[o.c]&&SHM[o.m]?o:null; };
const sName=s=>{ if(!s) return ''; const m=SHM[s.m]||SHM[0]; return `${(SHC[s.c]||SHC[0])[0]}${s.m?'の'+m[0]:''}の${(SHS[s.s]||SHS[0])[1]}`; };
// v178.215：靴（k）と くつ下（s）は べつべつ。p.sh＝靴、p.sk＝くつ下（v178.214 で p.sh に くつ下を入れた人も、そのまま読める）
const isK=o=>!!o&&SHS[o.s]&&SHS[o.s][2]==='k';
const pairOf=(a,b)=>{ const L=[sParse(a),sParse(b)].filter(Boolean); const k=L.find(isK)||null, so=L.find(o=>!isK(o))||null; return (k||so)?{ k, s:so }:null; };
const pName=P=>P?[P.s&&sName(P.s),P.k&&sName(P.k)].filter(Boolean).join('＋'):'';
const sOf=pp=>{ try{ if(pp.mine){ const me=mpGet(); return me&&pairOf(me.sh,me.sk); } if(pp.oid){ const e=typeof pgPetOf==='function'&&pgPetOf(pp.oid); return e?pairOf(e.sh,e.sk):null; } }catch(e){} return null; };
const withSh=(s,fn)=>{ const o=_sh; _sh=s||null; try{ return fn(); }finally{ _sh=o; } };
window.pgShOk=shOk; window.pgShStr=v=>sStr(sParse(v)); window.pgShParse=sParse; window.pgShName=sName; window.pgShOf=sOf; window.pgWithSh=withSh; window.pgShPair=pairOf;
window.pgShSlots=p=>{ const P=p&&pairOf(p.sh,p.sk); return { sh:P&&P.k?sStr(P.k):'', sk:P&&P.s?sStr(P.s):'' }; };

// ===== 絵 =====
const lum=c=>{ const h=String(c).replace('#',''); if(h.length<6) return 1; const r=parseInt(h.slice(0,2),16), g=parseInt(h.slice(2,4),16), b=parseInt(h.slice(4,6),16); return (r*.3+g*.59+b*.11)/255; };
const poly=(P,pts,c,op)=>`<polygon points="${pts.map(a=>{ const r=P(...a); return r[0].toFixed(1)+','+r[1].toFixed(1); }).join(' ')}" fill="${c}"${op?` fill-opacity="${op}"`:''}/>`;
// 足の箱の面（前・右）に、高さ v0〜v1（0=地面 1=箱の上）、よこ u0〜u1 で ぬる
const face=(P,L,v0,v1,c,u0=0,u1=1,op)=>{ const [X,Y,Z,W,D,H]=L, z0=Z+v0*H, z1=Z+v1*H;
  return poly(P,[[X+u0*W,Y+D,z0],[X+u1*W,Y+D,z0],[X+u1*W,Y+D,z1],[X+u0*W,Y+D,z1]],c,op)+poly(P,[[X+W,Y+u0*D,z0],[X+W,Y+u1*D,z0],[X+W,Y+u1*D,z1],[X+W,Y+u0*D,z1]],bkShade(c,.82),op); };
const FP=(L,f,u,v)=>{ const [X,Y,Z,W,D,H]=L; return f?[X+W,Y+u*D,Z+v*H]:[X+u*W,Y+D,Z+v*H]; };
// 線（u,v の点を むすぶ）を 前・右の面に
const line=(P,L,pts,c,sw)=>[0,1].map(f=>`<polyline points="${pts.map(([u,v])=>{ const r=P(...FP(L,f,u,v)); return r[0].toFixed(1)+','+r[1].toFixed(1); }).join(' ')}" stroke="${c}" stroke-width="${sw||.45}" fill="none" stroke-linejoin="round"/>`).join('');
const dotAt=(P,L,u,v,r,c)=>[0,1].map(f=>{ const q=P(...FP(L,f,u,v)); return `<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="${r}" fill="${c}"/>`; }).join('');
// ななめの線を 面の中だけに（はみ出さない）
const diag=(a,s)=>{ let u0=a, v0=0, u1=a+s, v1=1; if(u0<0){ v0=-u0/s; u0=0; } if(u1>1){ v1=(1-a)/s; u1=1; } if(u0>1||u1<0||v0>=v1) return null; return [[u0,v0],[u1,v1]]; };
const RB=['#E8505B','#FF9F43','#FFD93D','#3FA36B','#3E7BD6','#A67CE0'];
function pat(P,L,v0,v1,m,c){ const M=SHM[m]; if(!M||!m) return ''; const pc=lum(c)>.62?'#E8507A':'#FFFFFF', dv=v1-v0, V=t=>v0+dv*t, g=M[2]; let o='';
  const L2=[L[0],L[1],L[2]+v0*L[5],L[3],L[4],dv*L[5]]; // 模様をかく範囲だけの箱（v=0〜1）
  switch(g){
    case 'b': [.2,.5,.8].forEach(t=>{ o+=face(P,L,V(t-.07),V(t+.07),pc); }); return o;
    case 'bf': [.12,.32,.52,.72,.92].forEach(t=>{ o+=face(P,L,V(t-.035),V(t+.035),pc); }); return o;
    case 'bt': [.28,.74].forEach(t=>{ o+=face(P,L,V(t-.14),V(t+.14),pc); }); return o;
    case 'v': [.2,.5,.8].forEach(u=>{ o+=face(P,L,v0,v1,pc,u-.07,u+.07); }); return o;
    case 'd': [-.9,-.5,-.1,.3,.7].forEach(a=>{ const s=diag(a,.8); if(s) o+=line(P,L2,s,pc,.5); }); return o;
    case 'ck': [.25,.75].forEach(t=>{ o+=face(P,L,V(t-.05),V(t+.05),pc); }); [.33,.66].forEach(u=>{ o+=face(P,L,v0,v1,pc,u-.05,u+.05); }); return o;
    case 'gi': [.25,.75].forEach(t=>{ o+=face(P,L,V(t-.13),V(t+.13),pc,0,1,.45); }); [.25,.75].forEach(u=>{ o+=face(P,L,v0,v1,pc,u-.13,u+.13,.45); }); return o;
    case 'ar': [-.5,0,.5].forEach(a=>{ const s=diag(a,1); if(s) o+=line(P,L2,s,pc,.4); const t=diag(a,1); if(t) o+=line(P,L2,t.map(([u,v])=>[u,1-v]),pc,.4); }); [[.5,.5],[0,.5],[1,.5]].forEach(([u,v])=>{ o+=dotAt(P,L2,u,v,.35,pc); }); return o;
    case 'dot': [[.25,.25],[.72,.4],[.38,.75],[.85,.85]].forEach(([u,v])=>{ o+=dotAt(P,L2,u,v,.42,pc); }); return o;
    case 'bdot': o+=dotAt(P,L2,.5,.5,.85,pc); return o;
    case 'sdot': [[.2,.2],[.6,.15],[.4,.45],[.85,.5],[.2,.75],[.65,.85]].forEach(([u,v])=>{ o+=dotAt(P,L2,u,v,.25,pc); }); return o;
    case 'zz': o+=line(P,L2,[[0,.4],[.25,.6],[.5,.4],[.75,.6],[1,.4]],pc,.55); return o;
    case 'wv': o+=line(P,L2,[0,1,2,3,4,5,6,7,8].map(i=>[i/8,.5+.12*Math.sin(i/8*Math.PI*2)]),pc,.55); return o;
    case 'two': o+=face(P,L,v0,V(.5),pc); return o;
    case 'toe': o+=face(P,L,v0,V(.28),pc); return o;
    case 'cuf': o+=face(P,L,V(.8),v1,pc); return o;
    case 'l3': [.6,.73,.86].forEach(t=>{ o+=face(P,L,V(t-.03),V(t+.03),pc); }); return o;
    case 'rb': RB.forEach((k,i)=>{ o+=face(P,L,V(i/6),V((i+1)/6),k); }); return o;
    case 'gr': [.9,.8,.7,.6].forEach((k,i)=>{ o+=face(P,L,V(i/4),V((i+1)/4),bkShade(c,k)); }); return o; }
  // 印（記号・絵）：前と右の面のまん中に。長いくつ下は2つ
  const rows=dv*L[5]>.16?[.3,.75]:[.5], tx=M[1].length>2?M[1].slice(0,2):M[1];
  rows.forEach(t=>{ [0,1].forEach(f=>{ const q=P(...FP(L,f,.5,V(t))); o+=`<text x="${q[0].toFixed(1)}" y="${(q[1]+.8).toFixed(1)}" font-size="2.3" text-anchor="middle" fill="${pc}">${tx}</text>`; }); }); return o; }

/* v178.215（MITSUさん「靴と靴下は、別々で履かせられるように」）：_sh={ k:靴, s:くつ下 }。くつ下を足にぬってから、その上に靴 */
const PD=pbDraw; pbDraw=function(S,x,y,b,pose){ const f=_sh; if(!f||!(f.k||f.s)||!b||!shOk(b.kind)) return PD.apply(this,arguments); const B=S.box;
  const KK=f.k&&SHS[f.k.s]?SHS[f.k.s][0]:null, c=f.k?(SHC[f.k.c]||SHC[0])[1]:'', m=f.k?f.k.m:0;
  const KS=f.s&&SHS[f.s.s]?SHS[f.s.s][0]:null, c2=f.s?(SHC[f.s.c]||SHC[0])[1]:'', m2=f.s?f.s.m:0;
  // 先に 箱だけ数えて、いちばん大きい箱（からだ）を知る。足＝地面についた、たての細い箱で、からだの 1/4 より小さい物だけ
  let big=0, T=null; try{ const F={ p:S.p, begin(){}, end(){}, deco(){}, box(X,Y,Z,W,D,H){ if(W*D*H>big){ big=W*D*H; T=[X,Y,W,D,Z]; } } }; PD.call(this,F,x,y,b,pose); }catch(e){ big=0; }
  /* v178.215：おもちゃ（床の小さな箱）に はかせない＝からだの真下・すぐ横の箱だけ。ねそべりの時の 横にのびた足（低くて細い箱）も足にする */
  const near=(X,Y,W,D)=>!!T&&X<T[0]+T[2]+.35&&X+W>T[0]-.35&&Y<T[1]+T[3]+.35&&Y+D>T[1]-.35;
  S.box=function(X,Y,Z,W,D,H,col,ex){ const leg=big>0&&Z<=0.05&&H>0&&W<=1.2&&D<=1.2&&W*D*H<big*.25&&near(X,Y,W,D)&&((H>=Math.min(W,D)*.6&&H>=Math.max(W,D)*.5)||(H<=.35&&Math.min(W,D)<=.4)); if(!leg||!(KK||KS)) return B.apply(S,arguments);
    const L=[X,Y,Z,W,D,H], lv=v=>Math.min(1,v/H), p=Math.min(W,D)*.07;
    /* v178.217：足の箱は からだの中まで のびている。見えている高さ VH（からだの下まで）で くつ下・靴の高さを決める＝毛の足が かならず見える */
    const VH=Math.max(.04,Math.min(H,T&&T[4]>Z?T[4]-Z:H));
    // くつ下：足の箱 L1 に ぬる（もこもこは 少し大きな箱）
    const sockP=L1=>{ if(!KS) return null; const h1=L1[5], q=v=>Math.min(VH*.4/h1,v/h1), C=c2, M=m2; /* v178.217（MITSUさん「脚が消えてる」）：くつ下は 見えている足の下 4割まで、靴は 2.2割（くつ下なしは 3割）まで（からだの前の面が 足の上を かくすので）。上は毛のまま見える */
      switch(KS){
        case 'short': return P=>face(P,L1,0,q(.12),C)+pat(P,L1,0,q(.1),M,C)+face(P,L1,q(.1),q(.12),'#FFFFFF');
        case 'high': { const t=q(.3); return P=>face(P,L1,0,t,C)+pat(P,L1,0,t-q(.025),M,C)+face(P,L1,t-q(.025),t,'#FFFFFF'); }
        case 'loose': return P=>face(P,L1,0,q(.2),C)+pat(P,L1,0,q(.2),M,C)+[.04,.08,.12,.16].map(v=>face(P,L1,q(v),q(v+.012),bkShade(C,.85))).join('');
        case 'cover': return P=>face(P,L1,0,q(.035),C)+pat(P,L1,0,q(.035),M,C);
        case 'tabi': return P=>face(P,L1,0,q(.12),C)+pat(P,L1,0,q(.1),M,C)+face(P,L1,0,q(.05),'#2B2230',.38,.44)+face(P,L1,q(.1),q(.12),bkShade(C,.85));
        case 'warmer': return P=>face(P,L1,q(.06),q(.2),C)+pat(P,L1,q(.06),q(.2),M,C)+[.08,.12,.16].map(v=>face(P,L1,q(v),q(v+.01),bkShade(C,.85))).join('');
        case 'toe': return P=>face(P,L1,0,q(.12),C)+pat(P,L1,0,q(.12),M,C)+[.25,.4,.55,.7].map(u=>face(P,L1,0,q(.035),bkShade(C,.7),u-.015,u+.015)).join('');
      } return null; };
    const drawLeg=(L1,extra)=>{ const sp=sockP(L1); B.call(S,...L1,col,P=>(ex?ex(P):'')+(sp?sp(P):'')+(extra?extra(P):''));
      if(KS==='moko'){ const LM=[L1[0]-p,L1[1]-p,L1[2],L1[3]+2*p,L1[4]+2*p,Math.min(L1[5]*.45,.14)]; B.call(S,...LM,c2,P=>pat(P,LM,0,1,m2,c2)+face(P,LM,.8,1,bkShade(c2,1.15))); } };
    const shell=(h,cc,sole,soleC,extra)=>{ h=Math.min(h,VH*(KS?.22:.3)); drawLeg(L); if(sole) B.call(S,X-p*1.2,Y-p,0,W+p*2.2,D+p*2,sole,soleC||'#FFFFFF');
      const LL=[X-p,Y-p*.8,sole||0,W+p*2,D+p*1.6,Math.max(.01,h-(sole||0))]; B.call(S,...LL,cc,P=>pat(P,LL,0,1,m,cc)+(extra?extra(P,LL):'')); };
    switch(KK){
      // ===== 靴 =====
      case 'sneaker': return shell(.13,c,.045,'#FFFFFF',(P,LL)=>face(P,LL,.45,.6,'#FFFFFF'));
      case 'leather': return shell(.11,c,.03,'#4A3020',(P,LL)=>face(P,LL,.55,.75,bkShade(c,1.3),.15,.35));
      case 'rain': return shell(.28,c,.035,bkShade(c,.6),(P,LL)=>face(P,LL,.85,1,bkShade(c,.75)));
      case 'sandal': return drawLeg(L,P=>face(P,L,0,lv(.03),bkShade(c,.7))+face(P,L,lv(.04),lv(.065),c)+face(P,L,lv(.09),lv(.115),c));
      case 'boots': return shell(.2,c,.04,'#4A3020',(P,LL)=>face(P,LL,.8,1,'#FFF3E0')+face(P,LL,.2,.75,'#4A3020',.45,.55));
      case 'ballet': return shell(.06,c,0,null,(P,LL)=>face(P,LL,.7,1,bkShade(c,.75)));
      case 'uwabaki': return shell(.11,'#FFFFFF',.03,c,(P,LL)=>face(P,LL,0,.35,c,0,.45));
      case 'geta': { const L1=[X,Y,.06,W,D,H-.06]; drawLeg(L1,P=>face(P,L1,0,Math.min(1,.06/L1[5]),c,.35,.65)); B.call(S,X-p,Y-p,.035,W+2*p,D+2*p,.025,'#C9A06A'); B.call(S,X-p,Y+D*.1,0,W+2*p,D*.18,.035,'#8A6A44'); B.call(S,X-p,Y+D*.72,0,W+2*p,D*.18,.035,'#8A6A44'); return; }
      case 'zori': { const L1=[X,Y,.03,W,D,H-.03]; drawLeg(L1,P=>face(P,L1,0,Math.min(1,.05/L1[5]),c,.35,.65)); B.call(S,X-p,Y-p,0,W+2*p,D+2*p,.03,'#F2E2C0'); return; }
      case 'slipper': return shell(.08,c,.03,'#F2E2C0',(P,LL)=>face(P,LL,.6,1,'#FFFFFF'));
      case 'loafer': return shell(.11,c,.03,'#2B2020',(P,LL)=>face(P,LL,.6,.75,'#2B2020',.25,.75));
      case 'skate': { const L1=[X,Y,.06,W,D,H-.06], LS=[X-p,Y-p,.06,W+2*p,D+2*p,Math.min(.18,H*.7)]; drawLeg(L1); B.call(S,X+W*.4,Y-p,0,W*.2,D+2*p,.06,'#C9CED6'); B.call(S,...LS,c,P=>pat(P,LS,0,1,m,c)+face(P,LS,.2,.9,lum(c)>.62?'#E8507A':'#FFFFFF',.45,.55)); return; }
    } return drawLeg(L); };
  try{ return PD.apply(this,arguments); } finally{ S.box=B; } };

// ===== どこで描いても はいている（うちのペット・写真・家・公園・友だちのペット） =====
const MA=mpArt; mpArt=function(pp,k,pose,t){ let s=pp&&pairOf(pp.sh,pp.sk); if(t){ const x=(pp.photos||[]).find(y=>y.t===t); s=x?pairOf(x.sh,x.sk):null; } return withSh(s,()=>MA.apply(this,arguments)); };
if(typeof prOne==='function'){ const P1=prOne; prOne=function(pp){ return withSh(sOf(pp||{}),()=>P1.apply(this,arguments)); }; }
if(typeof prOpen==='function'){ const P2=prOpen; prOpen=function(pp){ return withSh(sOf(pp||{}),()=>P2.apply(this,arguments)); }; }
/* v178.215（MITSUさん「履かせても反映しない」）：ペットの家の絵は mpArt を通らずに描くので、家の絵ぜんたいを包む */
if(typeof pgHouseSVG==='function'){ const HS2=pgHouseSVG; pgHouseSVG=function(p){ return withSh(p&&pairOf(p.sh,p.sk),()=>HS2.apply(this,arguments)); }; }
if(typeof pgHousePhoto==='function'){ const HP=pgHousePhoto; pgHousePhoto=function(p,x){ return HP.call(this,Object.assign({},p,{ sh:x&&x.sh||null, sk:x&&x.sk||null }),x); }; }
// 写真をとった時に はいていた物を、写真に おぼえる（前の写真は、はいていない）
if(typeof mpSet==='function'){ const MS=mpSet; mpSet=function(p){ try{ const x=p&&p.photos&&p.photos[p.photos.length-1]; if(x&&!('sh' in x)&&Date.now()-x.t<5000){ const q=pgShSlots(p); x.sh=q.sh; x.sk=q.sk; } }catch(e){} return MS.apply(this,arguments); }; }

// ===== えらぶ画面（靴とくつ下を べつべつに えらんで、いっしょに はける） =====
let _D=null, _slot='s';
const pv=()=>{ const p=mpGet(); if(!p) return ''; let a=null; try{ a=(PP_ACTS[p.kind]||[]).find(x=>(x.b==='stand'||x.b==='perch')&&!x.pr&&!x.mk); }catch(e){}
  try{ return mpArt(Object.assign({},p,{ sh:_D&&_D.k?sStr(_D.k):null, sk:_D&&_D.s?sStr(_D.s):null }),(typeof mpStage==='function'?mpStage(p)[1]:1),a?a.id:undefined).replace('viewBox="0 0 200 150"','viewBox="38 38 124 93"'); }catch(e){ return ''; } };
const btn=(k,i,on,label)=>`<button type="button" class="pg-clk${on?' on':''}" data-pgsh="${k}|${i}">${label}</button>`;
const body=()=>{ const D=_D||{}, cur=D[_slot]||null, T=_slot;
  return `<div class="pg-shtab"><button type="button" class="pg-shtb${T==='s'?' on':''}" data-pgshslot="s">🧦 くつ下<small>${D.s?esc(sName(D.s)):'なし'}</small></button><button type="button" class="pg-shtb${T==='k'?' on':''}" data-pgshslot="k">👞 靴<small>${D.k?esc(sName(D.k)):'なし'}</small></button></div>
  <p class="pg-cll">${T==='k'?'👞 靴の形（12）':'🧦 くつ下の形（8）'}</p><div class="pg-clr"><button type="button" class="pg-clk${cur?'':' on'}" data-pgshnone="1">なし</button>${SHS.map((x,i)=>x[2]===T?btn('s',i,cur&&cur.s===i,x[1]):'').join('')}</div>
  <p class="pg-cll">${T==='k'?'靴':'くつ下'}の色（50）</p><div class="pg-shg">${SHC.map((x,i)=>`<button type="button" class="pg-clc${cur&&cur.c===i?' on':''}" data-pgsh="c|${i}" style="background:${x[1]}" aria-label="${x[0]}" title="${x[0]}"></button>`).join('')}</div>
  <p class="pg-cll">${T==='k'?'靴':'くつ下'}の模様（150）</p><div class="pg-shm">${SHM.map((x,i)=>btn('m',i,cur&&cur.m===i,(x[1]?x[1]+' ':'')+x[0])).join('')}</div>`; };
const html=()=>{ const p=mpGet();
  return `<h3 class="gsz-h">👟 ${esc(p.name)}の靴・くつ下</h3><p class="pg-clh">飼い主だけが はかせられます。くつ下と靴は べつべつに えらんで、いっしょに はけます（どちらか1つでもOK）。形20・色50・模様150。服とも いっしょに はけます。</p>
  <div class="pg-clpv" id="pgShPv">${pv()}</div><p class="pg-cln" id="pgShN">${_D&&(_D.k||_D.s)?esc(pName(_D)):'何も はいていません'}</p>
  <div id="pgShB">${body()}</div>
  <div class="pg-clbt"><button type="button" class="pg-clx" data-pgsha="rand">🎲 おまかせ</button><button type="button" class="pg-clx" data-pgsha="off">ぜんぶ ぬがせる</button><button type="button" class="pg-clx pg-clgo" data-pgsha="wear">👟 はかせる</button><button type="button" class="pg-clx" data-pgsha="photo">📷 はかせて写真をとる</button></div>`; };
const ref=()=>{ const v=document.getElementById('pgShPv'); if(v) v.innerHTML=pv(); const n=document.getElementById('pgShN'); if(n) n.textContent=_D&&(_D.k||_D.s)?pName(_D):'何も はいていません';
  const bd=document.getElementById('pgShB'); if(bd){ const m=bd.querySelector('.pg-shm'), st=m?m.scrollTop:0, rs=[...bd.querySelectorAll('.pg-clr')].map(r=>r.scrollLeft); bd.innerHTML=body(); const m2=bd.querySelector('.pg-shm'); if(m2) m2.scrollTop=st; bd.querySelectorAll('.pg-clr').forEach((r,i)=>{ r.scrollLeft=rs[i]||0; }); } };
const save=P=>{ const p=mpGet(); if(!p) return; const was=pName(pairOf(p.sh,p.sk)); delete p.sh; delete p.sk; if(P&&P.k) p.sh=sStr(P.k); if(P&&P.s) p.sk=sStr(P.s);
  const now=pName(pairOf(p.sh,p.sk)); if(now&&typeof mpLog==='function'&&was!==now) mpLog(p,`${now}を はいた。`,'cl'); mpSet(p); try{ if(typeof fbPush==='function') setTimeout(()=>fbPush(),300); }catch(e){} };
window.pgShOpen=function(){ const p=mpGet(); if(!p) return; if(!shOk(p.kind)){ gsZoomOpen(`<h3 class="gsz-h">👟 靴・くつ下</h3><p>${esc(p.name)}は 足が小さくて見えないので、靴やくつ下は はけません。</p>`); return; }
  const P=pairOf(p.sh,p.sk); _D={ k:P&&P.k?Object.assign({},P.k):null, s:P&&P.s?Object.assign({},P.s):null }; _slot=_D.s||!_D.k?'s':'k'; if(!_D.k&&!_D.s) _D.s={ s:13, c:0, m:0 }; gsZoomOpen(html()); };
const first=T=>SHS.findIndex(x=>x[2]===T);
const rnd=T=>{ const L=SHS.map((x,i)=>x[2]===T?i:-1).filter(i=>i>=0); return { s:L[Math.floor(Math.random()*L.length)], c:Math.floor(Math.random()*SHC.length), m:Math.floor(Math.random()*SHM.length) }; };
document.addEventListener('click',e=>{ const t=e.target.closest&&e.target.closest('[data-pgsh],[data-pgsha],[data-pgsho],[data-pgshslot],[data-pgshnone]'); if(!t) return; e.preventDefault(); e.stopPropagation();
  if(t.dataset.pgsho){ pgShOpen(); return; }
  _D=_D||{ k:null, s:null };
  if(t.dataset.pgshslot){ _slot=t.dataset.pgshslot==='k'?'k':'s'; ref(); return; }
  if(t.dataset.pgshnone){ _D[_slot]=null; ref(); return; }
  if(t.dataset.pgsh){ const [k,i]=t.dataset.pgsh.split('|'); const cur=_D[_slot]||{ s:first(_slot), c:0, m:0 }; cur[k]=+i; _D[_slot]=cur; ref(); return; }
  const a=t.dataset.pgsha;
  if(a==='rand'){ _D={ k:rnd('k'), s:rnd('s') }; ref(); }
  else if(a==='off'){ _D={ k:null, s:null }; save(null); ref(); pgToast('靴・くつ下を ぬがせました'); }
  else if(a==='wear'){ save(_D); pgToast(_D.k||_D.s?`${pName(_D)}を はかせました👟`:'靴・くつ下を ぬがせました'); gsZoomClose(); try{ mpOpen(); }catch(_){} }
  else if(a==='photo'){ save(_D); gsZoomClose(); try{ mpPhoto(); }catch(_){} } },true);
document.head.insertAdjacentHTML('beforeend',`<style>
.pg-shg{ display:grid; grid-template-columns:repeat(10,1fr); gap:5px; padding:2px; } .pg-shg .pg-clc{ width:100%; height:auto; aspect-ratio:1; min-width:0; }
.pg-shm{ display:flex; flex-wrap:wrap; gap:5px; max-height:150px; overflow-y:auto; -webkit-overflow-scrolling:touch; padding:2px; border:1px solid #F7DCE5; border-radius:12px; }
.pg-shm .pg-clk{ min-height:32px; padding:4px 9px; font-size:12px; }
.pg-shtab{ display:grid; grid-template-columns:1fr 1fr; gap:6px; margin:8px 0 2px; } .pg-shtb{ border:2px solid #F4B6C8; background:#fff; color:#6A4A58; border-radius:14px; padding:6px 6px; font:inherit; font-size:14px; font-weight:700; min-height:48px; cursor:pointer; display:flex; flex-direction:column; align-items:center; gap:1px; } .pg-shtb small{ font-size:10.5px; font-weight:400; color:#8A7A84; line-height:1.3; } .pg-shtb.on{ background:#FF8FAB; border-color:#FF8FAB; color:#fff; } .pg-shtb.on small{ color:#fff; }
</style>`);
}catch(e){} })();

