
/* v178.251（MITSUさん 2026-12-02「この中でも、着替えたり、プレゼントされたおもちゃは、出すように連結して！」）
   Channel の部屋の絵（横から見た部屋・ななめ上から見た部屋）の うちのペット に、
   いま着ている服・おしゃれ（帽子など）・靴・くつ下 を着せる。もらったおもちゃを、ペットのそばの床に置く。
   顔はかくさない（帽子は頭の上、服はからだだけ）。データは今までのまま（端末の中だけ・通信なし）。 */
(function(){
let _rm=null;   // { breed, kind, cl, wear, sh, toys }
const rmEsc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function rmToys(p){ try{ if(p.kind==='fish'||p.kind==='whale'||p.kind==='goldfish') return []; const L=(pgHouseItems(p).toy||[]); return L.slice(-3).reverse(); }catch(e){ return []; } }
function rmMine(o,x){ try{ const p=typeof mpGet==='function'&&mpGet(); if(!p||!o||!o.petB||o.petB!==p.breed) return null; if(typeof mpGone==='function'&&mpGone(p)) return null;
    let cl=p.cl||null, sh=typeof window.pgShPair==='function'?window.pgShPair(p.sh,p.sk):null, wear='';
    if(x){ cl=x.cl&&typeof pgClParse==='function'?pgClParse(x.cl):null; sh=typeof window.pgShPair==='function'?window.pgShPair(x.sh,x.sk):null; }   // 写真：とった時の服
    else { try{ wear=((pgFxMine(p).wear||{}).e)||(typeof lbSeaHat==='function'?lbSeaHat():''); }catch(e){} }
    if(cl&&typeof pgClOk==='function'&&!pgClOk(p.kind)) cl=null; if(sh&&typeof window.pgShOk==='function'&&!window.pgShOk(p.kind)) sh=null;
    return { breed:p.breed, kind:p.kind, cl, wear, sh, toys:x?[]:rmToys(p) }; }catch(e){ return null; } }
let _rmPh=null;
if(typeof mpChArt==='function'){ const MC=mpChArt; mpChArt=function(p,x){ const o=_rmPh; _rmPh=x||null; try{ return MC.apply(this,arguments); } finally{ _rmPh=o; } }; }
if(typeof blockSceneSVG==='function'){ const BS=blockSceneSVG; blockSceneSVG=function(P,o,label){ const pv=_rm; try{ _rm=rmMine(o,_rmPh); return BS.apply(this,arguments); } finally{ _rm=pv; } }; }

// --- ななめ上から見た部屋（pbDraw）：前からある 服・おしゃれ・靴の しくみに、うちのペットの時だけ わたす ---
if(typeof pbDraw==='function'){ const PD=pbDraw; pbDraw=function(S,x,y,b,pose){ const m=_rm; if(!m||!b||b.id!==m.breed) return PD.apply(this,arguments); const self=this, args=arguments;
  let f=()=>PD.apply(self,args);
  if(m.sh&&typeof window.pgWithSh==='function'){ const f0=f; f=()=>window.pgWithSh(m.sh,f0); }
  if(m.cl&&typeof pgWithCl==='function'){ const f1=f; f=()=>pgWithCl(m.cl,f1); }
  if(m.wear&&typeof pgWithWear==='function'){ const f2=f; f=()=>pgWithWear(m.wear,f2); }
  return f(); }; }
// ななめ上の部屋：おもちゃは、ペットのそばの床に
if(typeof scInterior==='function'){ const SC=scInterior; scInterior=function(S,ctx,kind){ const out=SC.apply(this,arguments); try{ const m=_rm; if(m&&m.toys&&m.toys.length&&typeof _flPet!=='undefined'&&_flPet){ const sp=_flPet, cl=v=>Math.max(-3.6,Math.min(3.8,v));
      const at=[[.3,1.5],[1.7,.9],[-1.1,-.9]]; m.toys.forEach((t,i)=>{ const X=cl(sp[0]+at[i][0]), Y=cl(sp[1]+at[i][1]); const q=S.p(X,Y,0); S.deco(X+Y+.3,`<text class="rm-toy" x="${q[0].toFixed(1)}" y="${(q[1]+2).toFixed(1)}" font-size="${i?9:11}" text-anchor="middle"><title>${rmEsc(t.n)}（${rmEsc(t.by||'友だち')}さんから）</title>${rmEsc(t.e)}</text>`); }); } }catch(e){} return out; }; }

// --- 横から見た部屋（ssPet）：箱を先に数えて、からだ（いちばん大きい箱）・頭（2番目）・足（床の細い箱）を知る ---
if(typeof ssPet==='function'){ const SP=ssPet; ssPet=function(S,x,z,id,pose){ const m=_rm; if(!m||id!==m.breed) return SP.apply(this,arguments);
  const rec=[]; try{ const F=Object.create(S); F.box=function(...a){ rec.push(a); }; F.raw=function(){}; SP.call(this,F,x,z,id,pose); }catch(e){ return SP.apply(this,arguments); }
  let out; const doDress=rec.length>=3&&(m.cl||m.wear||m.sh);
  if(!doDress){ out=SP.apply(this,arguments); }
  else { const v=rec.map(a=>a[3]*a[4]*Math.max(a[5],.01)); const bi=v.indexOf(Math.max(...v)); let hi=-1, hv=-1; v.forEach((q,i)=>{ if(i!==bi&&q>hv){ hv=q; hi=i; } });
    const Bd=rec[bi], Hd=hi>=0?rec[hi]:null; const [bx,by,bz,bw,bh,bd]=Bd; const legOf=a=>a[1]<=.02&&a[3]<=.6&&a[5]<=.6&&a[4]>=.4&&a[3]*a[4]*a[5]<v[bi]*.25&&a[0]<bx+bw+.4&&a[0]+a[3]>bx-.4;
    const extra=[];   // [indexの後ろ, 箱]
    // 服：からだを少し大きくつつむ（頭の箱には かからない＝顔が見える）
    if(m.cl&&typeof PG_CLC!=='undefined'){ try{ const col=(PG_CLC[m.cl.c]||PG_CLC[0])[1], dk=bkShade(col,.8), key=(PG_CLS[m.cl.s]||[])[0]||'';
        const fwd=Hd?(Hd[0]+Hd[3]/2>=bx+bw/2):true; let lo=bx-.05, hiX=bx+bw+.05; if(Hd){ if(fwd) hiX=Math.min(hiX,Hd[0]-.02); else lo=Math.max(lo,Hd[0]+Hd[3]+.02); }
        const R={ tank:[.35,.96,.45,1], sweater:[.08,1,.1,1], hoodie:[.12,1,.15,1], onepiece:[0,1,.0,1], rain:[0,1,.05,1], vest:[.4,.9,.3,1], cape:[0,.95,.7,1], haramaki:[.32,.72,0,1], happi:[.18,1,.15,1] }[key]||[.25,1,.2,1];
        const len=hiX-lo, a0=fwd?lo+R[0]*len:hiX-R[1]*len, a1=fwd?lo+R[1]*len:hiX-R[0]*len, pad=.06; const y0=by+R[2]*bh-(R[2]?0:pad), y1=by+bh+pad;
        const pm=m.cl.m, PM=typeof PG_CLM!=='undefined'&&PG_CLM[pm]; const light=/^#(FFF|FFD|E8D|9BD|7FD)/i.test(col), pc=light?'#E8507A':'#FFFFFF';
        const ex=pm&&PM?pp=>{ let s=''; const P=(u,w)=>pp(a0+u*(a1-a0),y0+w*(y1-y0),bz-pad-.02); const L=(u0,w0,u1,w1,sw)=>{ const A=P(u0,w0), B=P(u1,w1); return `<line x1="${A[0].toFixed(1)}" y1="${A[1].toFixed(1)}" x2="${B[0].toFixed(1)}" y2="${B[1].toFixed(1)}" stroke="${pc}" stroke-width="${sw||1}" opacity=".85"/>`; };
            if(pm===1) [.35,.68].forEach(w=>{ s+=L(0,w,1,w,1.4); }); else if(pm===2) [.2,.4,.6,.8].forEach(u=>{ s+=L(u,0,u,1); }); else if(pm===4){ [.33,.66].forEach(w=>{ s+=L(0,w,1,w,.7); }); [.25,.5,.75].forEach(u=>{ s+=L(u,0,u,1,.7); }); }
            else { [[.22,.35],[.62,.3],[.42,.72],[.85,.7]].forEach(([u,w])=>{ const q=P(u,w); s+=pm===3?`<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="1.2" fill="${pc}"/>`:`<text x="${q[0].toFixed(1)}" y="${(q[1]+1.5).toFixed(1)}" font-size="4" text-anchor="middle" fill="${pc}">${rmEsc(String(PM[1]||'').slice(0,2))}</text>`; }); } return s; }:null;
        if(a1-a0>.2) extra.push([bi,[a0,y0,bz-pad-.02,a1-a0,y1-y0,bd+2*pad,col,ex?{ ex }:undefined]]);
        if(key==='sweater'||key==='cape'){ const cx=fwd?a1-.25:a0; extra.push([bi,[cx,by+bh*.55,bz-pad-.04,.25,bh*.5+pad*2,bd+2*pad+.04,dk]]); }
        if(key==='onepiece'){ extra.push([bi,[a0-.05,by-.25,bz-pad-.03,(a1-a0)*.8+.1,.4,bd+2*pad+.02,col]]); }
      }catch(e){} }
    // くつ下・靴：足の下の方を ぬる
    if(m.sh&&window.PG_SHC){ const C=window.PG_SHC; const kc=m.sh.k?(C[m.sh.k.c]||C[0])[1]:'', sc=m.sh.s?(C[m.sh.s.c]||C[0])[1]:'';
      rec.forEach((a,i)=>{ if(!legOf(a)) return; const [lx,ly,lz,lw,lh,ld]=a; const VH=Math.max(.2,Math.min(lh,by-ly>0?by-ly:lh));
        if(sc) extra.push([i,[lx-.03,0,lz-.03,lw+.06,VH*.4,ld+.06,sc]]);
        if(kc) extra.push([i,[lx-.06,0,lz-.05,lw+.14,VH*(sc?.22:.3),ld+.1,kc]]); }); }
    // おしゃれ（帽子・リボン）：頭の上
    const wear=m.wear&&Hd?m.wear:'';
    const B=S.box; let n=0; S.box=function(...a){ const i=n++; if(i===hi&&wear){ const [hx,hy,hz,hw,hh,hd]=a, ex=a[7]&&a[7].ex, sz=Math.max(7,Math.min(14,hw*S.U*.75)); const o2=Object.assign({},a[7]||{}); o2.ex=pp=>{ const q=pp(hx+hw/2,hy+hh,hz+hd/2); return (ex?ex(pp):'')+(wear.charAt(0)==='§'&&window.lbSeason&&lbSeason.hatSVG?lbSeason.hatSVG(q[0],q[1]-sz*.1,sz):`<text x="${q[0].toFixed(1)}" y="${(q[1]-sz*.1).toFixed(1)}" font-size="${sz.toFixed(1)}" text-anchor="middle">${rmEsc(wear)}</text>`); }; a=a.slice(0,7).concat([o2]); }
      const r=B.apply(S,a); extra.filter(e=>e[0]===i).forEach(e=>{ const bb=e[1].slice(); const cls=a[7]&&a[7].cls; if(cls){ const o3=Object.assign({},bb[7]||{},{ cls }); bb[7]=o3; } B.apply(S,bb); }); return r; };
    try{ out=SP.apply(this,arguments); } finally{ S.box=B; } }
  // おもちゃ：部屋の中だけ、ペットのそばの床に
  try{ if(m.toys&&m.toys.length&&!(typeof _ssOut!=='undefined'&&_ssOut)){ const at=[[-3.4,-.6],[3.6,-.9],[-5.6,.3]]; m.toys.forEach((t,i)=>{ const X=Math.max(-26,Math.min(26,x+at[i][0])), Z=z+at[i][1]; const q=S.p(X,0,Z), fs=Math.max(8,S.U*(i?1:1.15)); S.raw(-(Z)*100+.5,`<text class="rm-toy" x="${q[0].toFixed(1)}" y="${q[1].toFixed(1)}" font-size="${fs.toFixed(1)}" text-anchor="middle"><title>${rmEsc(t.n)}（${rmEsc(t.by||'友だち')}さんから）</title>${rmEsc(t.e)}</text>`); }); } }catch(e){}
  return out; }; }
})();
/* v178.251（MITSUさん 2026-12-02「花束をたくさんもらったら、ペットの家の周りに花束が広がったり、浮いていたり、わかりやすく」）
   ペットがこの1週間にもらったお花の数（p.flD）を数えて、家のまわりに 💐 を広げる・空に浮かべる。数が多いほど ふえる（最大60こ＝軽く）。1週間たつと消える（MITSUさん「花束は1週間したら無くなる。小さく表記して」）。 */
(function(){
const FLK='rm.flseen';
const WK=7*864e5;
// もらったお花の数を、日ごとに p.flD={ 日:本数 } に残す（7日より前は消す。小さいデータ＝同期も軽い）。p.gifts は60こまでなので、別に数える
const dk=t=>{ const d=new Date(t); return d.getFullYear()*1e4+(d.getMonth()+1)*100+d.getDate(); };
const dOld=()=>dk(Date.now()-6*864e5);
function rmFlCount(p){ try{ if(!p||!Array.isArray(p.gifts)) return; const seen=new Set(store.get(FLK,[])); const now=Date.now(); const nu=p.gifts.filter(g=>g&&g.k==='flower'&&g.id&&!seen.has(g.id));
    const D={}, o=dOld(); Object.entries(p.flD&&typeof p.flD==='object'?p.flD:{}).forEach(([k,v])=>{ if(+k>=o) D[k]=v|0; }); nu.forEach(g=>{ const t=+(g.rt||g.t)||now; if(now-t<WK){ const k=dk(t); if(k>=o) D[k]=(D[k]||0)+1; } });
    p.flD=D; if(nu.length) store.set(FLK,[...seen].concat(nu.map(g=>g.id)).slice(-800)); }catch(e){} }
if(typeof mpSet==='function'){ const MS=mpSet; mpSet=function(p){ rmFlCount(p); return MS.apply(this,arguments); }; }
// この1週間にもらったお花の数（まだ数えていない時は、届いた記録から）
function rmFlN(p){ if(!p) return 0; const o=dOld(); if(p.flD&&typeof p.flD==='object') return Object.entries(p.flD).reduce((a,[k,v])=>a+(+k>=o?(v|0):0),0); try{ const now=Date.now(); return (p.gifts||[]).filter(g=>g&&g.k==='flower'&&now-(+(g.rt||g.t)||0)<WK).length; }catch(e){ return 0; } }
const FE=['💐','💐','🌷','💐','🌹','💐','🌸','🌻','💐','🌺','💐','🌼'];
const PE=['🌸','💮','✨','🌸','💗','✨'];
/* v178.251（MITSUさん「家よりも外側を広くして、そこに花束が舞っているように。綺麗に、可愛く、ワクワクするように」）
   お花がある時だけ、絵のまわりを広げて（左右70・上64・下40）、パステルの花畑の空に 花束が舞う。
   花束は4つのまとまりで、ゆっくり ふわふわ（CSS の transform だけ＝軽い）。最大48こ＋花びら20こ。 */
const MX=70, MT=64, MB=40;
function rmFlRing(p,H){ const n=rmFlN(p); let hn=0; try{ if(Array.isArray(p.hkf)&&p.hkf.length&&typeof hkFlNow==='function') hn=p._hkfn!=null?p._hkfn:hkFlNow(p); }catch(e){} if(!n&&!hn) return null; const show=!n?0:Math.min(48,n<=4?n*3:8+Math.round(Math.sqrt(n)*4)), pet=!n?0:Math.min(20,Math.ceil(show/2));
  let r=(String(p.breed||'')+n).split('').reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7); const R=()=>{ r=(Math.imul(r^(r>>>15),2246822507)+0x9E3779B9)>>>0; return (r>>>8)/16777216; };
  const W=360+MX*2, X0=-MX, Y0=-MT, HH=H+MT+MB; const G=['','','',''];
  // 花束の置き場所：左右・上の広いところが中心。家の上の空にも少し
  const spot=i=>{ const z=i%10; if(z<3) return [X0+17+R()*(MX-36), Y0+34+R()*(HH-74)];           // 左
    if(z<6) return [360+19+R()*(MX-36), Y0+34+R()*(HH-74)];                                          // 右
    if(z<9){ let x=X0+17+R()*(W-34), y=Y0+30+R()*(MT-40); if(x>232&&x<366&&y>-14) y=Y0+30+R()*(MT-46); return [x,y]; }   // 上（「戻る」の下はあける）
    return [X0+17+R()*(W-34), Y0+30+R()*(MT-46)]; };                                              // 上（左の数字・右の「戻る」にかからない高さ）
  for(let i=0;i<show;i++){ const [x,y]=spot(i), sz=16+R()*14, rot=Math.round((R()-.5)*50); G[i%4]+=`<text x="${x.toFixed(0)}" y="${y.toFixed(0)}" font-size="${sz.toFixed(0)}" text-anchor="middle" transform="rotate(${rot} ${x.toFixed(0)} ${y.toFixed(0)})">${FE[i%FE.length]}</text>`; }
  for(let i=0;i<pet;i++){ const z=i%3, x=z===0?X0+6+R()*(MX-16):z===1?370+R()*(MX-12):X0+R()*W, y=z===2?Y0+6+R()*(MT-16):Y0+R()*HH; G[(i+2)%4]+=`<text x="${x.toFixed(0)}" y="${y.toFixed(0)}" font-size="${(8+R()*6).toFixed(0)}" text-anchor="middle" opacity=".85">${PE[i%PE.length]}</text>`; }
  // 下の花だん（家の下の広いところ）
  let bed=''; const nb=!n?0:Math.min(22,6+Math.round(Math.sqrt(n)*2)); for(let i=0;i<nb;i++){ const x=X0+10+(i+.5)/nb*(W-20)+(R()-.5)*8, y=H+MB-8-R()*10; if(x>96&&x<264) continue; bed+=`<text x="${x.toFixed(0)}" y="${y.toFixed(0)}" font-size="${(13+R()*6).toFixed(0)}" text-anchor="middle">${FE[(i+4)%FE.length]}</text>`; }
  const bg=`<defs><linearGradient id="rmflBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE3EF"/><stop offset=".55" stop-color="#F3E6FF"/><stop offset="1" stop-color="#E2F7EC"/></linearGradient><radialGradient id="rmflGl" cx=".5" cy=".45" r=".6"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".9"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></radialGradient></defs>`
    +`<rect x="${X0}" y="${Y0}" width="${W}" height="${HH}" rx="22" fill="url(#rmflBg)"/><ellipse cx="180" cy="${(H/2).toFixed(0)}" rx="${(W*.56).toFixed(0)}" ry="${(HH*.56).toFixed(0)}" fill="url(#rmflGl)"/>`
    +`<path d="M${X0} ${H+MB-24} Q180 ${H+6} ${360+MX} ${H+MB-24} V${H+MB} H${X0} Z" fill="#CDEFC0"/>`;
  const lab=!n?'':`<g class="rmfl-lab"><rect x="96" y="${H+6}" width="168" height="30" rx="12" fill="#fff" opacity=".95" stroke="#FFC2D6" stroke-width="1.5"/><text x="180" y="${H+20}" font-size="11.5" font-weight="700" text-anchor="middle" fill="#C2476B">💐 この1週間のお花 ${n}本</text><text x="180" y="${H+32}" font-size="8.5" text-anchor="middle" fill="#8A6A78">花束は、1週間で消えます</text></g>`;
  const fly=`<g class="rmfl" aria-label="もらったお花 ${n}本">${G.map((g,i)=>`<g class="rmfg rmfg${i+1}">${g}</g>`).join('')}</g>`;
  return { bg, front:bed+fly+lab, vb:`${X0} ${Y0} ${W} ${HH}` }; }
if(typeof pgHouseSVG==='function'){ const HS=pgHouseSVG; pgHouseSVG=function(p,O){ let h=HS.apply(this,arguments); try{ if(!p||p._rt!=null) return h; const m=/viewBox="0 0 360 (\d+)"/.exec(h); if(!m) return h; const H=+m[1]; const A=rmFlRing(p,H); if(!A) return h;
    h=h.replace(m[0],`viewBox="${A.vb}"`); const s0=h.indexOf('>')+1; h=h.slice(0,s0)+A.bg+h.slice(s0); const j=h.lastIndexOf('</svg>'); h=h.slice(0,j)+A.front+h.slice(j); h=h.replace('<svg class="pg-hs','<svg class="pg-hs pg-hs-fl'); }catch(e){} return h; }; }
try{ document.head.insertAdjacentHTML('beforeend',`<style>.rmfg{ transform-box:view-box; animation:rmfa1 6s ease-in-out infinite alternate; will-change:transform; } .rmfg2{ animation-name:rmfa2; animation-duration:8s; animation-delay:-2s; } .rmfg3{ animation-name:rmfa3; animation-duration:7s; animation-delay:-4s; } .rmfg4{ animation-name:rmfa4; animation-duration:9s; animation-delay:-1s; }
@keyframes rmfa1{ from{ transform:translate(0,0); } to{ transform:translate(4px,-9px); } } @keyframes rmfa2{ from{ transform:translate(0,0); } to{ transform:translate(-5px,-7px); } } @keyframes rmfa3{ from{ transform:translate(0,-3px); } to{ transform:translate(3px,6px); } } @keyframes rmfa4{ from{ transform:translate(-2px,0); } to{ transform:translate(5px,-10px); } }
.lb-off .rmfg{ animation-play-state:paused; } @media (prefers-reduced-motion:reduce){ .rmfg{ animation:none; } }</style>`); }catch(e){}
window.lbRmFlN=rmFlN;
})();
