
// ===== 街ブラ（🟡街ブラ）：世界の街の島・Life Home の街の帯・観光アルバム。ぜんぶこのファイルの中で完結します（ほかのファイルの名前とぶつからないよう、外には machiBuraOpen だけ出します） =====
(function(){
// ===== 街ブラ：大きな島の街（ブロック画）。乗り物は x 方向の道・水路・空を動く =====
const MB_A=15, MB_W=1000, MB_H=760;
// 現地の時刻：MB_TOD をセットして描くと、朝・昼・夕方・夜が変わる
var MB_TOD=null;
function mbLocal(tz){ let h=12,m=0; try{ const f=new Intl.DateTimeFormat('en-GB',{ timeZone:tz, hour:'2-digit', minute:'2-digit', hour12:false }).formatToParts(new Date()); h=+f.find(x=>x.type==='hour').value%24; m=+f.find(x=>x.type==='minute').value; }catch(e){}
  const tod=h>=5&&h<8?'morning':h>=8&&h<16?'day':h>=16&&h<19?'evening':'night'; return { h, m, tod, hm:String(h).padStart(2,'0')+':'+String(m).padStart(2,'0') }; }
function mbShade(hex,f){ const n=parseInt(hex.slice(1),16); let r=n>>16,g=(n>>8)&255,b=n&255; r=Math.round(Math.min(255,r*f)); g=Math.round(Math.min(255,g*f)); b=Math.round(Math.min(255,b*f)); return '#'+((1<<24)+(r<<16)+(g<<8)+b).toString(16).slice(1); }
function mbRng(seed){ let s=(seed>>>0)||1; return ()=>{ s^=s<<13; s>>>=0; s^=s>>17; s^=s<<5; s>>>=0; return (s%100000)/100000; }; }
const F1=v=>(+v).toFixed(1);
function mbScene(opt){ opt=opt||{}; const A=MB_A, CX=opt.cx||MB_W/2, CY=opt.cy||440; const items=[]; const lanes=[]; let night=MB_TOD?MB_TOD==='night':!!opt.night, grp=null;
  const p=(x,y,z)=>[CX+(x-y)*A, CY+(x+y)*A/2-z*A];
  const poly=pts=>pts.map(q=>F1(q[0])+','+F1(q[1])).join(' ');
  const bandOf=yc=>{ let n=0; for(const l of lanes) if(yc>l.y) n++; return n; };
  const laneBand=y=>{ const i=lanes.filter(l=>l.y<y).length; return i-.5; };
  const S={ p, poly, A, rng:mbRng(opt.seed||7), night,
    lane(y,w){ lanes.push({ y, w }); lanes.sort((a,b)=>a.y-b.y); },
    box(x,y,z,w,d,h,col,extra,o){ o=o||{}; const it={ x,y,z,w,d,h,col,extra, top:o.top, k:(o.k??(x+w/2+y+d/2+z*.08)), band:o.band??(o.ground?-1e6:bandOf(y+d/2)), lit:o.lit };
      if(grp){ grp.kids.push(it); return it; } items.push(it); return it; },
    ground(x,y,z,w,d,h,col,extra){ return S.box(x,y,z,w,d,h,col,extra,{ ground:1, k:x+y+w+d }); },
    // 動くもの（または飾り）のまとまり。band を指定、anim は <animateTransform ...> などの文字列
    group(band,k,fn,o){ o=o||{}; const g={ kids:[], band, k, anim:o.anim||'', cls:o.cls||'', pre:o.pre||'', post:o.post||'' }; const prev=grp; grp=g; fn(); grp=prev; items.push(g); return g; },
    deco(band,k,svg){ items.push({ band, k, svg }); },
    laneBand, bandOf,
    shade(c,f){ return mbShade(c,f*(night?.62:1)); },
    render(){ items.sort((a,b)=>a.band-b.band||a.k-b.k);
      const one=it=>{ if(it.kids){ it.kids.sort((a,b)=>a.k-b.k); const h=it.pre+it.kids.map(one).join('')+it.post; return `<g${it.cls?` class="${it.cls}"`:''}>${it.anim}${h}</g>`; } if(it.svg!=null) return it.svg;
        const {x,y,z,w,d,h,col}=it; const nf=night&&!it.lit?.62:1;
        const top=[p(x,y,z+h),p(x+w,y,z+h),p(x+w,y+d,z+h),p(x,y+d,z+h)], rt=[p(x+w,y,z),p(x+w,y+d,z),p(x+w,y+d,z+h),p(x+w,y,z+h)], lf=[p(x,y+d,z),p(x+w,y+d,z),p(x+w,y+d,z+h),p(x,y+d,z+h)];
        return `<g><polygon points="${poly(top)}" fill="${mbShade(it.top||col,1.12*nf)}"/>${h>0.001?`<polygon points="${poly(lf)}" fill="${mbShade(col,nf)}"/><polygon points="${poly(rt)}" fill="${mbShade(col,.8*nf)}"/>`:''}${it.extra?it.extra(p,night):''}</g>`; };
      return items.map(one).join(''); } };
  return S; }

// ---- 窓 ----
// 左の面（y+d）と右の面（x+w）に窓。style: grid / band / vert / none
function mbWin(x,y,z,w,d,h,o){ o=o||{}; const st=o.style||'grid', fz=o.fz||.55, gap=o.gap||.5; const wc=o.wc||'#CFE8F7';
  return (p,night)=>{ const lit=night?(o.nlit||'#FFE08A'):wc; let s=''; const q=pts=>`<polygon points="${pts.map(v=>F1(v[0])+','+F1(v[1])).join(' ')}" fill="${lit}"${o.op?` opacity="${o.op}"`:''}/>`;
    const face=(L,f)=>{ // f(u,v) → 3d point; L = 面の幅
      if(st==='band'){ for(let zz=z+.35; zz<z+h-.3; zz+=fz) s+=q([f(.12,zz-z),f(L-.12,zz-z),f(L-.12,zz-z+fz*.45),f(.12,zz-z+fz*.45)]); return; }
      if(st==='vert'){ const n=Math.max(1,Math.floor(L/.42)); for(let i=0;i<n;i++){ const u=.14+i*(L-.28)/n; s+=q([f(u,.4),f(u+(L-.28)/n*.55,.4),f(u+(L-.28)/n*.55,h-.35),f(u,h-.35)]); } return; }
      const n=Math.max(1,Math.floor((L-.2)/gap)); const sw=(L-.2)/n;
      for(let zz=z+.3; zz<z+h-.35; zz+=fz){ if(o.skipNight&&night&&((zz*7+L)|0)%3===0) continue; for(let i=0;i<n;i++){ const u=.1+i*sw+sw*.2; if(night&&o.rnd&&((i*13+zz*31)|0)%4===0) continue; s+=q([f(u,zz-z),f(u+sw*.6,zz-z),f(u+sw*.6,zz-z+fz*.5),f(u,zz-z+fz*.5)]); } } };
    face(w,(u,v)=>p(x+u,y+d,z+v)); face(d,(u,v)=>p(x+w,y+d-u,z+v)); return s; }; }

// ---- 島 ----
function mbIsland(S,X0,Y0,NX,NY,o){ o=o||{}; const top=o.top||'#A6DC8E';
  const G=(x,y,z,w,d,h,c,k)=>S.box(x,y,z,w,d,h,c,null,{ band:-2e6, k });
  G(X0+7,Y0+6,-4.7,NX-14,NY-12,.8,'#6A4934',1); G(X0+3,Y0+3,-3.9,NX-6,NY-6,1.1,'#7A553C',2); G(X0+.8,Y0+.8,-2.8,NX-1.6,NY-1.6,1.2,o.soil2||'#94694B',3); G(X0,Y0,-1.6,NX,NY,1.0,o.soil||'#B08463',4);
  const map={}; return { X0,Y0,NX,NY, map,
    set(x,y,w,d,t){ for(let i=x;i<x+w;i++) for(let j=y;j<y+d;j++) map[i+','+j]=t; },
    paint(colorOf){ for(let i=X0;i<X0+NX;i++) for(let j=Y0;j<Y0+NY;j++){ const t=map[i+','+j]||'g'; const c=colorOf(t,i,j); if(c===null) continue; const hz=t==='w'?.42:t==='W'?.3:.6; S.ground(i,j,-.6,1,1,hz,c); } } }; }
// 標準の地面の色
function mbColors(o){ o=o||{}; const g=o.grass||'#A6DC8E';
  return (t,i,j)=>{ const ch=(i+j)%2; switch(t){
    case 'g': return ch?g:mbShade(g,.96);
    case 'r': return '#8A8F99';            // 車道
    case 'R': return '#7F848D';
    case 's': return ch?'#D9D4CB':'#CFCAC1'; // 歩道・広場
    case 'p': return ch?'#E8D9B5':'#E1D0A8'; // 砂利・公園の道
    case 'w': return ch?'#6EC3E6':'#68BCE0'; // 水
    case 'W': return ch?'#3FA9D6':'#3AA2CF'; // 深い水
    case 'e': return ch?'#45D1C6':'#3FC9BE'; // エメラルドの海
    case 'b': return ch?'#F7E7B4':'#F2E0A8'; // 砂浜
    case 'n': return ch?'#F7FAFC':'#ECF1F5'; // 雪
    case 'f': return ch?'#C9E07A':'#BCD86E'; // 畑
    case 'c': return ch?'#8CCB6A':'#7EC35E'; // さとうきび
    case 't': return '#9A7E62';            // 線路
    case 'a': return ch?'#6B6F78':'#666A73'; // 滑走路
    case 'x': return ch?'#C7C2B8':'#BEB8AD'; // 舗装（発射場など）
    default: return ch?g:mbShade(g,.96); } }; }
// 道の白線（x方向）
function mbRoadLines(S,y,x0,x1,col){ let s=''; for(let x=x0+.3;x<x1-.6;x+=1.2){ const a=S.p(x,y,0),b=S.p(x+.6,y,0); s+=`<line x1="${F1(a[0])}" y1="${F1(a[1])}" x2="${F1(b[0])}" y2="${F1(b[1])}" stroke="${col||'#F4F4F4'}" stroke-width="1.6" opacity=".85"/>`; } S.deco(-5e5,0,s); }
function mbRoadLinesY(S,x,y0,y1,col){ let s=''; for(let y=y0+.3;y<y1-.6;y+=1.2){ const a=S.p(x,y,0),b=S.p(x,y+.6,0); s+=`<line x1="${F1(a[0])}" y1="${F1(a[1])}" x2="${F1(b[0])}" y2="${F1(b[1])}" stroke="${col||'#F4F4F4'}" stroke-width="1.6" opacity=".85"/>`; } S.deco(-5e5,0,s); }
// 横断歩道
function mbZebra(S,x,y,w){ let s=''; for(let j=0;j<w*3;j++){ const yy=y+j/3; const pts=[S.p(x,yy+.05,0),S.p(x+.9,yy+.05,0),S.p(x+.9,yy+.2,0),S.p(x,yy+.2,0)]; s+=`<polygon points="${S.poly(pts)}" fill="#F4F4F4" opacity=".9"/>`; } S.deco(-4e5,0,s); }

// ---- 建物 ----
function mbTower(S,x,y,w,d,h,col,o){ o=o||{}; S.box(x,y,0,w,d,h,col,mbWin(x,y,0,w,d,h,o),{ top:o.topc });
  const r=o.roof||'flat';
  if(r==='antenna'){ S.box(x+w/2-.2,y+d/2-.2,h,.4,.4,.5,'#9AA3AD'); S.box(x+w/2-.06,y+d/2-.06,h+.5,.12,.12,2.2,'#C9CED4',p=>{ const t=p(x+w/2,y+d/2,h+2.7); return `<circle class="mb-blink" cx="${F1(t[0])}" cy="${F1(t[1])}" r="2.4" fill="#FF4D4D"/>`; }); }
  if(r==='spire'){ S.box(x+w*.2,y+d*.2,h,w*.6,d*.6,1,col,mbWin(x+w*.2,y+d*.2,h,w*.6,d*.6,1,o)); S.box(x+w*.35,y+d*.35,h+1,w*.3,d*.3,.8,col); S.box(x+w/2-.08,y+d/2-.08,h+1.8,.16,.16,2.4,'#D7DCE2'); }
  if(r==='step'){ S.box(x+.25,y+.25,h,w-.5,d-.5,h*.12,col,mbWin(x+.25,y+.25,h,w-.5,d-.5,h*.12,o)); S.box(x+.55,y+.55,h*1.12,w-1.1,d-1.1,h*.08,col); }
  if(r==='heli'){ S.box(x+.15,y+.15,h,w-.3,d-.3,.12,'#5E6670',p=>{ const c=p(x+w/2,y+d/2,h+.13); return `<g transform="translate(${F1(c[0])} ${F1(c[1])}) scale(1 .5)"><circle r="${F1(Math.min(w,d)*5)}" fill="none" stroke="#F2C94C" stroke-width="2"/><text y="4" text-anchor="middle" font-size="11" font-weight="800" fill="#F4F4F4" font-family="sans-serif">H</text></g>`; }); }
  if(r==='crown'){ S.box(x-.1,y-.1,h,w+.2,d+.2,.25,mbShade(col,.85)); S.box(x+.3,y+.3,h+.25,w-.6,d-.6,.6,o.crownc||'#E9D9A8'); }
  if(r==='slope'){ for(let i=0;i<4;i++) S.box(x+i*w/8,y,h+i*.45,w-i*w/8,d,.45,col,mbWin(x+i*w/8,y,h+i*.45,w-i*w/8,d,.45,o)); }
  if(r==='garden'){ S.box(x+.1,y+.1,h,w-.2,d-.2,.15,'#7CC67B'); }
  if(r==='tank'){ S.box(x+w*.3,y+d*.3,h,w*.4,d*.4,.7,'#B49A7A'); }
}
function mbHouse(S,x,y,w,d,h,col,roof,o){ o=o||{}; S.box(x,y,0,w,d,h,col,mbWin(x,y,0,w,d,h,{ style:'grid', gap:o.gap||.7, fz:o.fz||.8, wc:o.wc||'#BFE4F7' }));
  if(o.flat){ S.box(x-.05,y-.05,h,w+.1,d+.1,.15,roof); return; }
  const n=3; for(let i=0;i<n;i++){ const ins=i*Math.min(w,d)/(2*n+1); S.box(x-.1+ins,y-.1+ins,h+i*.28,w+.2-ins*2,d+.2-ins*2,.28,roof); } }
// 瓦屋根（沖縄）：低い平屋＋赤瓦＋シーサー
function mbOkiHouse(S,x,y,w,d){ S.box(x,y,0,w,d,1.1,'#F2EEE6',mbWin(x,y,0,w,d,1.1,{ gap:.8, fz:.9 })); S.box(x-.15,y-.15,1.1,w+.3,d+.3,.25,'#D9644A'); S.box(x+.25,y+.25,1.35,w-.5,d-.5,.25,'#E07A5F'); S.box(x+w/2-.15,y+d/2-.15,1.6,.3,.3,.3,'#C9A15A'); }
// 木
function mbTree(S,x,y,kind,o){ o=o||{}; const s=o.s||1;
  if(kind==='palm'){ S.box(x,y,0,.35*s,.35*s,2.8*s,'#B48A5E'); S.box(x+.1*s,y+.1*s,1.3*s,.3*s,.3*s,1.6*s,'#A07A50'); [[-1,0],[1,0],[0,-1],[0,1],[0,0]].forEach(([a,b])=>S.box(x-.3*s+a*.75*s,y-.3*s+b*.75*s,2.8*s,.95*s,.95*s,.25*s,'#4FAE6A')); return; }
  if(kind==='pine'){ S.box(x,y,0,.4*s,.4*s,.8*s,'#8A6A4E'); S.box(x-.6*s,y-.6*s,.8*s,1.6*s,1.6*s,.7*s,o.snow?'#EAF1F5':'#3F8A63'); S.box(x-.35*s,y-.35*s,1.5*s,1.1*s,1.1*s,.7*s,o.snow?'#F7FAFC':'#3F8A63'); S.box(x-.1*s,y-.1*s,2.2*s,.6*s,.6*s,.6*s,o.snow?'#FFFFFF':'#45956B'); return; }
  if(kind==='sakura'){ S.box(x,y,0,.4*s,.4*s,1.4*s,'#9B7553'); S.box(x-.65*s,y-.65*s,1.3*s,1.7*s,1.7*s,1*s,'#F7B8CB'); S.box(x-.35*s,y-.35*s,2.3*s,1.1*s,1.1*s,.6*s,'#FBCCDA'); return; }
  if(kind==='bare'){ S.box(x,y,0,.35*s,.35*s,1.8*s,'#8A6A4E'); S.box(x-.4*s,y+.05,1.3*s,.45*s,.25*s,.25*s,'#8A6A4E'); S.box(x+.3*s,y+.05,1.6*s,.45*s,.25*s,.25*s,'#8A6A4E'); S.box(x-.15*s,y-.15*s,1.8*s,.65*s,.65*s,.18*s,'#FFFFFF'); return; }
  if(kind==='round'){ S.box(x,y,0,.4*s,.4*s,1*s,'#9B7553'); S.box(x-.5*s,y-.5*s,.9*s,1.4*s,1.4*s,1.2*s,o.c||'#5DB46A'); return; }
  const leaf=o.c||'#6FBF73'; S.box(x,y,0,.45*s,.45*s,1.5*s,'#9B7553'); S.box(x-.7*s,y-.7*s,1.4*s,1.85*s,1.85*s,1.1*s,leaf); S.box(x-.4*s,y-.4*s,2.5*s,1.25*s,1.25*s,.6*s,mbShade(leaf,1.08)); }
function mbLamp(S,x,y){ S.box(x,y,0,.12,.12,1.6,'#5B616B'); S.box(x-.05,y-.05,1.6,.22,.22,.15,'#FFE9A8',null,{ }); }
function mbFlowers(S,x,y,w,d,n,r){ const fl=['#FF9FB2','#FFE27A','#FFFFFF','#C9B6F2','#FF8A5B']; for(let i=0;i<n;i++) S.box(x+r()*w,y+r()*d,0,.18,.18,.18,fl[(r()*fl.length)|0]); }

// ---- 乗り物（x 方向に動く） ----
// mover: 道の行 y（車線の中心）に置き、x0→x1 を往復せずに流れる
function mbAnim(dx,dy,dur,delay){ return `<animateTransform attributeName="transform" type="translate" values="0 0;${F1(dx)} ${F1(dy)}" dur="${dur}s" begin="-${F1(delay)}s" repeatCount="indefinite"/>`; }
function mbMove(S,laneY,x0,x1,dir,speed,delay,draw,o){ o=o||{}; const A=MB_A, L=x1-x0; const dur=L/speed; const sx=dir>0?x0:x1;
  const dx=dir*L*A, dy=dir*L*A/2;
  const fade=o.fade===false?'':`<animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.05;.95;1" dur="${dur}s" begin="-${F1(delay*dur)}s" repeatCount="indefinite"/>`;
  S.group(o.band??S.laneBand(laneY),o.k||0,()=>draw(sx,laneY),{ anim:mbAnim(dx,dy,dur,delay*dur)+fade, cls:o.cls }); }
// 車（x 方向向き）。type: car taxi bus dbus truck cab van police
function mbCarDraw(S,type,col,dir,zb){ zb=zb||0; return (x,y)=>{
  const W=type==='bus'||type==='dbus'?2.6:type==='truck'?2.2:1.15, D=.55, z0=.12+zb;
  const bx=dir>0?x-W:x; // 先頭が x にくる
  S.box(bx+.12,y-D/2+.04,zb,.24,.1,.24,'#2B2B2B'); S.box(bx+W-.36,y-D/2+.04,zb,.24,.1,.24,'#2B2B2B'); S.box(bx+.12,y+D/2-.14,zb,.24,.1,.24,'#2B2B2B'); S.box(bx+W-.36,y+D/2-.14,zb,.24,.1,.24,'#2B2B2B');
  if(type==='bus'){ S.box(bx,y-D/2,z0,W,D+.05,.75,col,mbWin(bx,y-D/2,z0,W,D+.05,.75,{ style:'band', fz:.6 })); return; }
  if(type==='dbus'){ S.box(bx,y-D/2,z0,W,D+.05,1.25,col,mbWin(bx,y-D/2,z0,W,D+.05,1.25,{ style:'band', fz:.5 })); return; }
  if(type==='truck'){ const cx=dir>0?bx+W-.6:bx; S.box(dir>0?bx:bx+.62,y-D/2,z0,W-.62,D,.85,'#EDEDED'); S.box(cx,y-D/2,z0,.6,D,.6,col,mbWin(cx,y-D/2,z0,.6,D,.6,{ style:'band', fz:.6 })); return; }
  S.box(bx,y-D/2,z0,W,D,.3,col); const cx=bx+W*.22; S.box(cx,y-D/2+.05,z0+.3,W*.55,D-.1,.26,type==='cab'?col:'#BFE4F7',null,{ top:col });
  if(type==='taxi') S.box(cx+W*.2,y-.1,z0+.56,.22,.2,.1,'#FFF3B0');
  if(type==='police') S.box(cx+W*.2,y-.12,z0+.56,.25,.24,.1,'#E8504A',null,{ lit:1 });
  }; }
const MB_CARC=['#E85D75','#4E8FD9','#F2F2F2','#2B2B2B','#F2C94C','#6FBF73','#C9CED4','#F28A2E','#9B7ED9'];
function mbTraffic(S,laneY,x0,x1,dir,n,types,r,o){ o=o||{}; for(let i=0;i<n;i++){ const t=types[(r()*types.length)|0]; const c=t==='taxi'?(o.taxi||'#F2C94C'):t==='cab'?'#2B2B2B':t==='dbus'?'#D8343A':t==='bus'?(o.bus||'#4E8FD9'):(o.cols?o.cols[(r()*o.cols.length)|0]:MB_CARC[(r()*MB_CARC.length)|0]);
  mbMove(S,laneY,x0,x1,dir,o.speed||(1.3+r()*.5),(i+r()*.4)/n,mbCarDraw(S,t,c,dir)); } }
// 電車（高架） z の高さに走る
function mbTrain(S,laneY,x0,x1,dir,z,col,band,n,o){ o=o||{}; const L=x1-x0; n=n||4; const car=2.4;
  const TL=n*(car+.08); mbMove(S,laneY,dir>0?x0+TL:x0,dir>0?x1:x1-TL,dir,o.speed||3.2,o.delay||0,(x,y)=>{ for(let k=0;k<n;k++){ const bx=dir>0?x-(k+1)*(car+.08):x+k*(car+.08); S.box(bx,y-.35,z,car,.7,.75,col,mbWin(bx,y-.35,z,car,.7,.75,{ style:'band', fz:.6, wc:'#E3F4FF' }),{ top:o.top||'#D9DEE4' }); S.box(bx,y-.35,z+.12,car,.71,.1,o.band||'#E85D9A'); } },{ cls:'mb-train' }); }
// 船（水路の行）
function mbBoat(S,laneY,x0,x1,dir,kind,col,r,o){ o=o||{};
  mbMove(S,laneY,x0,x1,dir,o.speed||.6,o.delay??r(),(x,y)=>{ const L=kind==='ferry'?3:kind==='cargo'?5:kind==='yakata'?2.6:1.8; const bx=dir>0?x-L:x;
    S.box(bx,y-.45,-.35,L,.9,.45,col);
    if(kind==='ferry'){ S.box(bx+.4,y-.35,.1,L-.8,.7,.5,'#FFFFFF',mbWin(bx+.4,y-.35,.1,L-.8,.7,.5,{ style:'band', fz:.5 })); S.box(bx+.9,y-.25,.6,L-1.8,.5,.4,'#FFFFFF'); }
    if(kind==='cargo'){ const cc=['#E05A4E','#3D7CC9','#F2C94C','#6FBF73','#F28A2E']; for(let i=0;i<5;i++) S.box(bx+.3+i*.75,y-.38,.1,.7,.76,.45+(i%2)*.4,cc[i%5]); S.box(dir>0?bx+L-.9:bx+.1,y-.35,.1,.8,.7,1,'#FFFFFF'); }
    if(kind==='yakata'){ S.box(bx+.2,y-.35,.1,L-.4,.7,.45,'#F4EEDC',mbWin(bx+.2,y-.35,.1,L-.4,.7,.45,{ style:'band', wc:'#FFB347', fz:.5 })); S.box(bx+.1,y-.42,.55,L-.2,.84,.12,'#3A3A3A'); }
    if(kind==='yacht'){ S.box(bx+.8,y-.05,.1,.08,.08,2.2,'#BBB'); S.deco(9e5,0,''); S.box(bx+.88,y-.04,.6,.06,.06,1.5,'#FFFFFF'); }
    if(kind==='small') S.box(bx+.5,y-.3,.1,.7,.6,.4,'#FFFFFF');
    if(kind==='tour'){ S.box(bx+.25,y-.35,.1,L-.5,.7,.4,'#FFFFFF',mbWin(bx+.25,y-.35,.1,L-.5,.7,.4,{ style:'band', fz:.4 })); S.box(bx+.2,y-.4,.5,L-.4,.8,.08,o.roof||'#3D7CC9'); }
  },{ cls:'mb-bob' }); }

// ---- 空の乗り物（いちばん手前に描く） ----
function mbPlane(S,y,z,x0,x1,dir,col,o){ o=o||{}; mbMove(S,y,x0,x1,dir,o.speed||3.5,o.delay||0,(x,yy)=>{ const L=o.small?2:3.2; const bx=dir>0?x-L:x;
  S.box(bx,yy-.3,z,L,.6,.55,col,mbWin(bx,yy-.3,z,L,.6,.55,{ style:'band', fz:.6, wc:'#2B3A55' }));
  S.box(bx+L*.38,yy-1.7,z+.15,.7,3.4,.1,mbShade(col,.92)); S.box(dir>0?bx:bx+L-.35,yy-.05,z+.55,.35,.1,.7,o.tail||'#E85D75'); S.box(dir>0?bx:bx+L-.35,yy-.7,z+.45,.35,1.4,.08,mbShade(col,.92)); },{ band:9e6, cls:'mb-sky' }); }
function mbHeli(S,y,z,x0,x1,dir,col,o){ o=o||{}; mbMove(S,y,x0,x1,dir,o.speed||1.2,o.delay||0,(x,yy)=>{ const bx=dir>0?x-1.2:x;
  S.box(bx,yy-.3,z,1.1,.6,.6,col,mbWin(bx,yy-.3,z,1.1,.6,.6,{ style:'band', fz:.7, wc:'#BFE4F7' })); S.box(dir>0?bx-1.1:bx+1.1,yy-.08,z+.32,1.1,.16,.16,col); S.box(dir>0?bx-1.15:bx+2.05,yy-.08,z+.32,.15,.16,.45,col);
  S.box(bx+.15,yy-.4,z-.25,.9,.08,.06,'#555'); S.box(bx+.15,yy+.32,z-.25,.9,.08,.06,'#555'); S.box(bx+.5,yy-.05,z+.6,.1,.1,.15,'#555');
  const c=S.p(bx+.55,yy,z+.78); grpPost(S,`<g transform="translate(${F1(c[0])} ${F1(c[1])})"><g class="mb-rotor"><rect x="-26" y="-1" width="52" height="2" fill="#3A3A3A"/></g></g>`); },{ band:9e6, cls:'mb-sky' }); }
// グループの中の最後に svg を足す（回る羽など）
let MB_CUR=null; function grpPost(S,svg){ S.box(0,0,0,0,0,0,'#000',()=>svg,{ k:999 }); }
function mbBalloon(S,x,y,z,cols,o){ o=o||{}; const dur=o.dur||7; S.group(9e6,x+y,()=>{ const c1=cols[0],c2=cols[1]||'#FFFFFF';
  const L=[[.6,0],[1.2,.5],[1.5,1.1],[1.5,1.7],[1.2,2.3],[.6,2.8]]; L.forEach(([r,zz],i)=>S.box(x-r/2*1.4,y-r/2*1.4,z+zz*.55+.6,r*1.4,r*1.4,.6,i%2?c1:c2));
  S.box(x-.25,y-.25,z,.5,.5,.35,'#9C7A55'); S.box(x-.03,y-.25,z+.35,.05,.05,.35,'#7A5A3E'); S.box(x+.22,y+.2,z+.35,.05,.05,.35,'#7A5A3E'); },
  { anim:`<animateTransform attributeName="transform" type="translate" values="0 0;${o.dx||14} -10;0 0" dur="${dur}s" begin="-${F1(o.delay||0)}s" repeatCount="indefinite"/>`, cls:'mb-sky' }); }
function mbRocketBody(S,x,y,z,s,col){ s=s||1; col=col||'#F4F6F8';
  S.box(x-.4*s,y-.4*s,z,.8*s,.8*s,3.4*s,col,null,{ lit:1 }); S.box(x-.41*s,y-.41*s,z+2.6*s,.82*s,.82*s,.12*s,'#2B3A55',null,{ lit:1 });
  S.box(x-.28*s,y-.28*s,z+3.4*s,.56*s,.56*s,.5*s,'#E8504A',null,{ lit:1 }); S.box(x-.14*s,y-.14*s,z+3.9*s,.28*s,.28*s,.4*s,'#E8504A',null,{ lit:1 });
  S.box(x-.75*s,y-.12*s,z,.35*s,.24*s,.9*s,'#E8504A'); S.box(x+.4*s,y-.12*s,z,.35*s,.24*s,.9*s,'#E8504A'); S.box(x-.12*s,y+.4*s,z,.24*s,.35*s,.9*s,'#E8504A');
  S.box(x-.3*s,y-.3*s,z+1.6*s,.6*s,.62*s,.25*s,'#3D7CC9'); }
function mbRocketFly(S,x,y,o){ o=o||{}; const H=o.h||26, dur=o.dur||9; S.group(9e6,0,()=>{ mbRocketBody(S,x,y,o.z0||2,o.s||1); const f=S.p(x,y,o.z0||2);
  grpPost(S,`<g transform="translate(${F1(f[0])} ${F1(f[1])})"><g class="mb-flame"><path d="M-6 0 Q0 30 6 0Z" fill="#FFB347"/><path d="M-3 0 Q0 16 3 0Z" fill="#FFF3B0"/></g></g><g fill="#F1F1F1" opacity=".85"><circle cx="${F1(f[0])}" cy="${F1(f[1]+36)}" r="9"/><circle cx="${F1(f[0]-6)}" cy="${F1(f[1]+50)}" r="12"/><circle cx="${F1(f[0]+5)}" cy="${F1(f[1]+66)}" r="14"/></g>`); },
  { anim:`<animateTransform attributeName="transform" type="translate" values="0 ${MB_A*4};0 ${-MB_A*H}" dur="${dur}s" begin="-${F1(o.delay||0)}s" repeatCount="indefinite"/>`, cls:'mb-sky' }); }

// ---- 人（小さく歩く） ----
function mbWalker(S,laneY,x0,x1,dir,r,o){ o=o||{}; const sh=['#E85D75','#4E8FD9','#F2C94C','#6FBF73','#9B7ED9','#F28A2E','#FFFFFF'][(r()*7)|0]; const sk=['#F1CDA8','#E2B48F','#B9825B','#8B5A3C'][(r()*4)|0];
  mbMove(S,laneY,x0,x1,dir,o.speed||.35,r(),(x,y)=>{ S.box(x,y-.12,0,.24,.24,.35,'#4F5D8C'); S.box(x-.02,y-.14,.35,.28,.28,.35,sh); S.box(x-.04,y-.16,.7,.32,.32,.3,sk); S.box(x-.05,y-.17,.95,.34,.34,.1,o.hair||'#2B2320'); },{ cls:'mb-walk' }); }

// ---- 空の背景 ----
function mbSky(tod,o){ o=o||{}; if(MB_TOD) tod=(MB_TOD==='day'&&(tod==='snow'||tod==='tropic'))?tod:MB_TOD; const g={ day:['#8FD0F5','#E6F6FF'], evening:['#F28B6B','#F9D2A0'], night:['#1F2B55','#46507E'], morning:['#F7C6A3','#FDEBD8'], snow:['#C9D8E8','#F2F6FA'], tropic:['#5EC8F2','#D9F6FF'] }[tod]||['#8FD0F5','#E6F6FF'];
  const id='mbsky'+(o.id||'');
  let s=`<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${g[0]}"/><stop offset="1" stop-color="${g[1]}"/></linearGradient></defs><rect width="${MB_W}" height="${MB_H}" fill="url(#${id})"/>`;
  const r=mbRng(o.seed||3);
  if(tod==='night'){ s+=`<circle cx="852" cy="80" r="26" fill="#FFF3C4" opacity=".25"/><path d="M852 58 A22 22 0 1 0 872 92 A18 18 0 1 1 852 58Z" fill="#FFF3C4"/>`; for(let i=0;i<40;i++) s+=`<rect class="mb-star" style="animation-delay:-${F1(r()*3)}s" x="${(r()*MB_W)|0}" y="${(r()*260)|0}" width="3" height="3" fill="#FFF6C8"/>`; }
  else if(tod!=='snow'){ const sy=tod==='evening'?150:tod==='morning'?130:60; s+=`<rect class="mb-glow" x="826" y="${sy-10}" width="70" height="70" rx="8" fill="#FFE27A" opacity=".25"/><rect x="838" y="${sy}" width="46" height="46" rx="4" fill="${tod==='evening'?'#FF9F6B':'#FFE27A'}"/>`; }
  const cc=tod==='night'?'#56608C':tod==='snow'?'#FFFFFF':'#FFFFFF'; [[70,80,1.3],[360,50,1],[600,110,.9],[200,170,.7],[720,30,.8]].forEach(([x,y,k])=>{ s+=`<g class="mb-cl" fill="${cc}" opacity="${tod==='night'?.5:.95}"><rect x="${x}" y="${y}" width="${70*k}" height="${18*k}" rx="3"/><rect x="${x+12*k}" y="${y-12*k}" width="${34*k}" height="${15*k}" rx="3"/></g>`; });
  return s; }
function mbFx(kind,seed){ const r=mbRng(seed||5); let s='';
  if(kind==='snow'){ s='<g fill="#FFFFFF">'; for(let i=0;i<70;i++) s+=`<rect class="mb-snow" style="animation-delay:-${F1(r()*8)}s;animation-duration:${F1(6+r()*5)}s" x="${(r()*MB_W)|0}" y="${(r()*MB_H)|0}" width="4" height="4"/>`; s+='</g>'; }
  if(kind==='sparkle'){ s='<g fill="#FFFFFF">'; for(let i=0;i<30;i++) s+=`<rect class="mb-star" style="animation-delay:-${F1(r()*3)}s" x="${(r()*MB_W)|0}" y="${(380+r()*300)|0}" width="3" height="3"/>`; s+='</g>'; }
  if(kind==='petal'){ s='<g fill="#F7B8CB">'; for(let i=0;i<30;i++) s+=`<rect class="mb-snow" style="animation-delay:-${F1(r()*8)}s;animation-duration:${F1(8+r()*5)}s" x="${(r()*MB_W)|0}" y="${(r()*MB_H)|0}" width="4" height="3" rx="1"/>`; s+='</g>'; }
  return s; }
function mbEnd(S,I,cols,sky,fx,label){ I.paint(cols||mbColors()); return mbSVG(S,sky,fx,label); }
function mbSVG(S,sky,fx,label){ return `<svg class="mb-scene" viewBox="0 0 ${MB_W} ${MB_H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${label}"><g class="mb-skyg">${sky}</g><g class="mb-isl">${S.render()}</g><g class="mb-fx">${fx||''}</g></svg>`; }
// ===== 街ブラ：道の網・ブロックの埋め方・名所 =====
const MB_X0=-13, MB_Y0=-11, MB_NX=26, MB_NY=22;
// 新しい島。o.lanes で先に車線・水路の行を登録（帯の順番に使う）
function mbStart(o){ o=o||{}; const S=mbScene({ seed:o.seed, night:o.night, cy:o.cy }); (o.lanes||[]).forEach(([y,w])=>S.lane(y,w));
  const I=mbIsland(S,MB_X0,MB_Y0,MB_NX,MB_NY,{ top:o.grass, soil:o.soil, soil2:o.soil2 }); return { S, I, r:S.rng }; }
// x 方向の道（2マス）: 行 y。車線は y+.55（右へ）と y+1.45（左へ）
function mbXRoad(S,I,y,x0,x1,o){ o=o||{}; x0=x0??MB_X0; x1=x1??MB_X0+MB_NX; I.set(x0,y,x1-x0,2,'r'); mbRoadLines(S,y+1,x0,x1,o.line); }
function mbYRoad(S,I,x,y0,y1,o){ o=o||{}; y0=y0??MB_Y0; y1=y1??MB_Y0+MB_NY; I.set(x,y0,2,y1-y0,'R'); mbRoadLinesY(S,x+1,y0,y1,o.line); }
// ブロックを敷地に分けて、gen(x,y,w,d) を呼ぶ
function mbFill(r,x0,y0,x1,y1,lot,gen){ for(let x=x0;x<x1-0.01;){ const w=Math.min(lot[0]+((r()*(lot[1]-lot[0]+1))|0),x1-x); for(let y=y0;y<y1-0.01;){ const d=Math.min(lot[0]+((r()*(lot[1]-lot[0]+1))|0),y1-y); if(w>=1&&d>=1) gen(x,y,w,d); y+=d; } x+=w; } }

// 鉄塔（東京タワー・テレビ塔など）：区切りごとに細くなる。cols を交互に
function mbLattice(S,cx,cy,o){ const n=o.n||8, base=o.base||3, top=o.top||.5, hs=o.hs||1.4, cols=o.cols||['#E8504A','#FFFFFF']; const band=S.bandOf(cy);
  S.group(band,cx+cy+.5,()=>{ let z=0; for(let i=0;i<n;i++){ const t=i/(n-1), s=base+(top-base)*Math.pow(t,o.pow||.75), s2=base+(top-base)*Math.pow(Math.min(1,(i+1)/(n-1)),o.pow||.75); const c=cols[i%cols.length]; const pw=Math.max(.14,s*.1);
      if(s>1){ [[0,0],[1,0],[0,1],[1,1]].forEach(([a,b])=>S.box(cx-s/2+a*(s-pw),cy-s/2+b*(s-pw),z,pw,pw,hs,c));
        S.box(cx-s2/2,cy-s2/2,z+hs-.12,s2,pw*.8,.12,c); S.box(cx-s2/2,cy+s2/2-pw*.8,z+hs-.12,s2,pw*.8,.12,c); S.box(cx-s2/2,cy-s2/2,z+hs-.12,pw*.8,s2,.12,c); S.box(cx+s2/2-pw*.8,cy-s2/2,z+hs-.12,pw*.8,s2,.12,c);
        S.box(cx-s/2+s*.15,cy+s/2-pw,z+hs*.35,s*.7,pw*.6,.1,c); S.box(cx+s/2-pw,cy-s/2+s*.15,z+hs*.55,pw*.6,s*.7,.1,c); }
      else S.box(cx-s/2,cy-s/2,z,s,s,hs,c);
      if(o.decks&&o.decks.includes(i)) S.box(cx-s2/2-.25,cy-s2/2-.25,z+hs-.1,s2+.5,s2+.5,.55,o.deckc||'#F4F6F8',mbWin(cx-s2/2-.25,cy-s2/2-.25,z+hs-.1,s2+.5,s2+.5,.55,{ style:'band', fz:.6, wc:'#BFE4F7' }));
      if(o.clock===i) S.box(cx-s2/2-.1,cy-s2/2-.1,z+hs-.6,s2+.2,s2+.2,.6,'#FFFFFF',(p)=>{ const c1=p(cx,cy+s2/2+.1,z+hs-.3), c2=p(cx+s2/2+.1,cy,z+hs-.3); return `<text x="${F1(c1[0])}" y="${F1(c1[1]+3)}" font-size="8" text-anchor="middle" font-family="sans-serif" font-weight="700" fill="#2B2B2B">12:00</text>`; });
      z+=hs; }
    S.box(cx-.06,cy-.06,z,.12,.12,o.ant||2,'#DADDE2'); },{ cls:'mb-lm' }); }
// 円の飾り（建物の面に貼る）。face 'l'（y 一定）/'r'（x 一定）
function mbFaceSVG(S,face,x,y,z,inner){ const A=MB_A, c=S.p(x,y,z); const m=face==='l'?`matrix(${A},${A/2},0,${-A},${F1(c[0])},${F1(c[1])})`:`matrix(${A},${-A/2},0,${-A},${F1(c[0])},${F1(c[1])})`; return `<g transform="${m}">${inner}</g>`; }
function mbClockFace(r){ return `<circle r="${r}" fill="#FFF8E1" stroke="#C9A15A" stroke-width=".08"/><line x1="0" y1="0" x2="0" y2="${r*.7}" stroke="#2B2B2B" stroke-width=".08"/><line x1="0" y1="0" x2="${r*.5}" y2="0" stroke="#2B2B2B" stroke-width=".08"/>`; }
// 観覧車（y 一定の面）
function mbWheel(S,cx,cy,cz,R,o){ o=o||{}; const n=o.n||16; const band=S.bandOf(cy);
  S.group(band,cx+cy+.3,()=>{ S.box(cx-R*.55,cy-.15,0,.3,.3,cz,'#C9CED4'); S.box(cx+R*.55-.3,cy-.15,0,.3,.3,cz,'#C9CED4'); S.box(cx-R*.25,cy-.15,cz*.5,.25,.3,cz*.5,'#C9CED4');
    let sp='', gd=''; for(let i=0;i<n;i++){ const a=i/n*Math.PI*2, gx=Math.cos(a)*R, gy=Math.sin(a)*R; sp+=`<line x1="0" y1="0" x2="${F1(gx)}" y2="${F1(gy)}" stroke="#E6EAF0" stroke-width=".06"/>`;
      gd+=`<g transform="translate(${gx.toFixed(2)} ${gy.toFixed(2)})"><g><animateTransform attributeName="transform" type="rotate" from="0" to="-360" dur="${o.dur||40}s" repeatCount="indefinite"/><rect x="-.28" y="-.5" width=".56" height=".5" rx=".1" fill="${(o.gc||['#E85D9A','#4E8FD9','#F2C94C','#6FBF73'])[i%4]}"/></g></g>`; }
    const inner=`<g><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="${o.dur||40}s" repeatCount="indefinite"/><circle r="${R}" fill="none" stroke="${o.rim||'#F4F6F8'}" stroke-width=".22"/><circle r="${R*.92}" fill="none" stroke="${o.rim||'#F4F6F8'}" stroke-width=".08"/>${sp}${gd}</g><circle r=".4" fill="#9AA3AD"/>`;
    grpPost(S,mbFaceSVG(S,'l',cx,cy+.15,cz,inner)); },{ cls:'mb-lm' }); }
// 時計塔（ビッグ・ベン風）
function mbClockTower(S,x,y,w,h,col,o){ o=o||{}; S.group(S.bandOf(y+w/2),x+y+w,()=>{ S.box(x,y,0,w,w,h,col,mbWin(x,y,0,w,w,h,{ style:'vert', wc:mbShade(col,.82) }));
  S.box(x-.15,y-.15,h,w+.3,w+.3,1.6,o.cc||'#E9D9A8'); S.box(x-.05,y-.05,h+1.6,w+.1,w+.1,.6,col);
  for(let i=0;i<4;i++){ const s=w*(1-i*.22); S.box(x+(w-s)/2,y+(w-s)/2,h+2.2+i*.55,s,s,.55,o.roof||'#3E4A5C'); }
  S.box(x+w/2-.07,y+w/2-.07,h+4.4,.14,.14,1,'#C9A15A');
  grpPost(S,mbFaceSVG(S,'l',x+w/2,y+w+.16,h+.8,mbClockFace(w*.32))+mbFaceSVG(S,'r',x+w+.16,y+w/2,h+.8,mbClockFace(w*.32))); },{ cls:'mb-lm' }); }
// 五重塔
function mbPagoda(S,x,y,n,o){ o=o||{}; S.group(S.bandOf(y),x+y,()=>{ for(let i=0;i<n;i++){ const s=2.2-i*.25, z=i*1.05; S.box(x-s/2+.35,y-s/2+.35,z,s-.7,s-.7,.75,o.wall||'#C8483C'); S.box(x-s/2-.15,y-s/2-.15,z+.75,s+.3,s+.3,.25,o.roof||'#4A5560'); }
  S.box(x-.06,y-.06,n*1.05,.12,.12,1.8,'#C9A15A'); },{ cls:'mb-lm' }); }
// 赤い門
function mbGate(S,x,y,w,o){ o=o||{}; S.group(S.bandOf(y+.5),x+y+1,()=>{ S.box(x,y,0,.35,1,2.2,'#D8343A'); S.box(x+w-.35,y,0,.35,1,2.2,'#D8343A'); S.box(x-.3,y-.2,2.2,w+.6,1.4,.35,'#3E4650'); S.box(x+.1,y+.05,2.55,w-.2,.9,.3,'#3E4650');
  if(o.lantern) S.box(x+w/2-.4,y+.2,1,.8,.6,1,'#E8504A',null,{ lit:1 }); },{ cls:'mb-lm' }); }
// 自由の女神風
function mbStatue(S,x,y,o){ o=o||{}; const g='#7FC3A6'; S.group(S.bandOf(y),x+y+1,()=>{ S.box(x-1.4,y-1.4,0,2.8,2.8,.8,'#C7B79A'); S.box(x-1,y-1,.8,2,2,2.2,'#D6C7A8',mbWin(x-1,y-1,.8,2,2,2.2,{ style:'vert', wc:'#B9A985' })); S.box(x-.7,y-.7,3,1.4,1.4,.4,'#C7B79A');
  S.box(x-.45,y-.45,3.4,.9,.9,2.2,g); S.box(x-.35,y-.35,5.6,.7,.7,.8,g); S.box(x-.28,y-.28,6.4,.56,.56,.6,mbShade(g,1.05));
  [[-.42,0],[.42,0],[0,-.42],[0,.42]].forEach(([a,b])=>S.box(x+a-.06,y+b-.06,6.8,.12,.12,.35,g));
  S.box(x+.3,y-.1,5.6,.22,.22,1.8,g); S.box(x+.25,y-.15,7.4,.32,.32,.25,g); S.box(x+.28,y-.12,7.65,.26,.26,.35,'#FFC845',null,{ lit:1 }); S.box(x-.55,y+.25,4.6,.25,.4,.6,mbShade(g,.9)); },{ cls:'mb-lm' }); }
// 3本のタワーと屋上の船
function mbTripleTower(S,x,y,o){ S.group(S.bandOf(y+1),x+y+4,()=>{ for(let i=0;i<3;i++){ const tx=x+i*2.2; S.box(tx,y,0,1.5,2.4,11,'#E6E9EE',mbWin(tx,y,0,1.5,2.4,11,{ style:'band', fz:.45, wc:'#9FC3DA', nlit:'#FFE9A8' })); }
  S.box(x-.8,y+.2,11,7.8,2,.45,'#C9D2DC',mbWin(x-.8,y+.2,11,7.8,2,.45,{ style:'band', fz:.4, wc:'#2B3A55', nlit:'#9DE3FF' }),{ top:'#8FD18A' }); S.box(x+5.8,y+.6,11.2,1.4,1.2,.25,'#8FD18A'); },{ cls:'mb-lm' }); }
// スーパーツリー
function mbSuperTree(S,x,y,h,o){ o=o||{}; const c=o.c||'#8E5BB5'; S.group(S.bandOf(y),x+y,()=>{ S.box(x-.3,y-.3,0,.6,.6,h*.5,'#6E5A86'); S.box(x-.4,y-.4,h*.5,.8,.8,h*.3,'#7A6292'); S.box(x-.6,y-.6,h*.8,1.2,1.2,h*.12,'#7A6292');
  S.box(x-1.6,y-1.6,h*.92,3.2,3.2,.35,c,null,{ lit:o.lit }); S.box(x-1.1,y-1.1,h*.92+.35,2.2,2.2,.2,mbShade(c,1.15),null,{ lit:o.lit }); },{ cls:'mb-lm' }); }
// 山（段々）
function mbMountain(S,x,y,w,d,n,o){ o=o||{}; const cols=o.cols||['#7DB86B','#6DAA5C','#8C9A7A','#F7FAFC']; for(let i=0;i<n;i++){ const ins=i*o.step||i*.9; S.box(x+ins,y+ins,i*.9,w-ins*2,d-ins*2,.9,cols[Math.min(cols.length-1,Math.floor(i/n*cols.length))],null,{ k:x+y+(w+d)/2+i*.08 }); } }
// 上がる乗り物（ゴンドラ・ロープウェイ）: x 方向に進みながら z が上がる
function mbLift(S,laneY,x0,x1,z0,z1,speed,n,col,o){ o=o||{}; const A=MB_A, L=x1-x0, dz=z1-z0; const dur=L/speed;
  // ロープ
  const a=S.p(x0,laneY,z0+1.1), b=S.p(x1,laneY,z1+1.1); S.deco(9e6-1,0,`<line x1="${F1(a[0])}" y1="${F1(a[1])}" x2="${F1(b[0])}" y2="${F1(b[1])}" stroke="#555" stroke-width="1.4"/>`);
  for(let i=0;i<n;i++) S.group(9e6,0,()=>{ S.box(x0-.3,laneY-.3,z0,.6,.6,.6,col,mbWin(x0-.3,laneY-.3,z0,.6,.6,.6,{ style:'band', fz:.5 })); S.box(x0-.04,laneY-.04,z0+.6,.08,.08,.5,'#555'); },
    { anim:`<animateTransform attributeName="transform" type="translate" values="0 0;${F1(L*A)} ${F1(L*A/2-dz*A)}" dur="${dur}s" begin="-${F1(i/n*dur)}s" repeatCount="indefinite"/>` }); }
// 看板（夜に光る）
function mbBoard(S,x,y,z,w,h,col,face){ return S.box(x,y,z,face==='r'?.1:w,face==='r'?w:.1,h,col,null,{ lit:1 }); }
// ===== 街ブラ v2：細かい作り込みと、本物らしい動き（前の関数を上書き） =====
const mbHash=(a,b)=>{ let h=Math.imul((a*73856093)^(b*19349663),2654435761)>>>0; h=(h^(h>>>13))>>>0; return (h%10007)/10007; };
const MB_SHOP=['#F28A9B','#7EC4E0','#F5C55B','#8FD08A','#C9A7E8','#F59E6B','#6FA8DC','#E8504A'];

// ---- 動き：キー（時間の割合・進んだ割合・高さ）とイージング ----
// keys: [[t, dist, lift], ...]  splines: 区間ごとの cubic-bezier
function mbMove(S,laneY,x0,x1,dir,speed,delay,draw,o){ o=o||{}; const A=MB_A, L=x1-x0; let dur=L/speed*(o.durK||1); const sx=dir>0?x0:x1;
  const dx=dir*L*A, dy=dir*L*A/2; const keys=o.keys||[[0,0,0],[1,1,0]]; const spl=o.spl;
  const vals=keys.map(k=>`${F1(dx*k[1])} ${F1(dy*k[1]-(k[2]||0)*A)}`).join(';'), kt=keys.map(k=>+k[0].toFixed(4)).join(';');
  const anim=`<animateTransform attributeName="transform" type="translate" values="${vals}" keyTimes="${kt}"${spl?` calcMode="spline" keySplines="${spl.join(';')}"`:''} dur="${F1(dur)}s" begin="-${F1(delay*dur)}s" repeatCount="indefinite"/>`;
  const fade=o.fade===false?'':`<animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.04;.96;1" dur="${F1(dur)}s" begin="-${F1(delay*dur)}s" repeatCount="indefinite"/>`;
  S.group(o.band??S.laneBand(laneY),o.k||0,()=>draw(sx,laneY),{ anim:anim+fade, cls:o.cls, pre:o.inner?`<g class="${o.inner}" style="animation-delay:-${F1(delay*3)}s">`:'', post:o.inner?'</g>':'' }); }
// 車の動き：交差点の手前でゆっくり止まり、少し待って、また加速する
function mbCarKeys(S,x0,x1,dir,r){ const L=x1-x0; const cross=(S.yr||[]).map(xr=>dir>0?xr-.5:xr+2.5).filter(x=>x>x0+2&&x<x1-2);
  if(!cross.length||r()<.3){ const v=.9+r()*.2; return { keys:[[0,0],[1,1]], durK:v }; }
  const xs=cross[(r()*cross.length)|0]; const s=dir>0?(xs-x0)/L:(x1-xs)/L; const w=.12+r()*.1; const ta=(1-w)*s*1.1; const tb=Math.min(.97,ta+w);
  return { keys:[[0,0],[ta,s-.012],[tb,s],[1,1]], spl:['0 0 .45 1','.4 0 .6 1','.55 0 .9 .8'], durK:1.25 }; }

// ---- 道：歩道のふち・街灯・人・横断歩道・信号 ----
function mbCurbX(S,y,x0,x1){ const c='#E4DFD6', q=(a,b,yy,w)=>`<polygon points="${S.poly([S.p(a,yy,0),S.p(b,yy,0),S.p(b,yy+w,0),S.p(a,yy+w,0)])}" fill="${c}"/>`;
  S.deco(-5e5,1,q(x0,x1,y,.26)+q(x0,x1,y+1.74,.26)); }
function mbCurbY(S,x,y0,y1){ const c='#E4DFD6', q=(xx,w)=>`<polygon points="${S.poly([S.p(xx,y0,0),S.p(xx+w,y0,0),S.p(xx+w,y1,0),S.p(xx,y1,0)])}" fill="${c}"/>`; S.deco(-5e5,1,q(x,.26)+q(x+1.74,.26)); }
function mbXRoad(S,I,y,x0,x1,o){ o=o||{}; x0=x0??MB_X0; x1=x1??MB_X0+MB_NX; I.set(x0,y,x1-x0,2,'r'); mbRoadLines(S,y+1,x0,x1,o.line); mbCurbX(S,y,x0,x1);
  (I.xr=I.xr||[]).push({ y, x0, x1 }); if(o.plain) return;
  const r=S.rng, b=S.laneBand(y+1);
  for(let x=x0+1.2;x<x1-.5;x+=3.4){ const lamp=(yy,bb)=>{ S.box(x,yy,0,.1,.1,1.7,'#5B616B',null,{ band:bb }); S.box(x-.05,yy-.25,1.65,.2,.4,.1,'#5B616B',null,{ band:bb }); S.box(x-.04,yy-.24,1.58,.18,.16,.08,'#FFE9A8',null,{ band:bb, lit:1 }); };
    if(o.lamps!==false){ lamp(y+.08,b-.2); lamp(y+1.82,b+.2); } }
  const nw=o.walkers??4; for(let i=0;i<nw;i++){ const yy=r()<.5?y+.13:y+1.87; mbWalker(S,yy,x0+.5,x1-.5,r()<.5?1:-1,r,{ band:yy<y+1?b-.15:b+.15 }); } }
function mbYRoad(S,I,x,y0,y1,o){ o=o||{}; y0=y0??MB_Y0; y1=y1??MB_Y0+MB_NY; I.set(x,y0,2,y1-y0,'R'); mbRoadLinesY(S,x+1,y0,y1,o.line); mbCurbY(S,x,y0,y1); (S.yr=S.yr||[]).push(x);
  (I.xr||[]).forEach(R=>{ if(x+2<=R.x0||x>=R.x1) return; if(y1<R.y||y0>R.y+2) return; // 交差点：横断歩道と信号
    let s=''; [x-1,x+2.1].forEach(cx=>{ for(let k=0;k<4;k++){ const a=cx+k*.24; s+=`<polygon points="${S.poly([S.p(a,R.y+.3,0),S.p(a+.13,R.y+.3,0),S.p(a+.13,R.y+1.7,0),S.p(a,R.y+1.7,0)])}" fill="#F4F4F4" opacity=".92"/>`; } }); S.deco(-4e5,2,s);
    const b=S.laneBand(R.y+1); const sig=(sx,sy,bb,ph)=>{ S.box(sx,sy,0,.1,.1,1.5,'#5B616B',null,{ band:bb }); S.box(sx-.08,sy-.08,1.5,.26,.26,.5,'#3A3F47',p=>{ const c=p(sx+.05,sy+.18,1.82); return `<circle cx="${F1(c[0])}" cy="${F1(c[1])}" r="2.6" fill="#55E07A"><animate attributeName="fill" values="#55E07A;#55E07A;#FFD25A;#FF5A5A;#FF5A5A" keyTimes="0;.45;.55;.62;1" dur="12s" begin="-${ph}s" repeatCount="indefinite"/></circle>`; },{ band:bb }); };
    sig(x-.35,R.y+.05,b-.2,0); sig(x+2.25,R.y+1.85,b+.2,6); }); }

// ---- 建物：1階のお店・ひさし・ふち・屋上の機械 ----
function mbTower(S,x,y,w,d,h,col,o){ o=o||{}; const hs=mbHash(Math.round(x*10),Math.round(y*10)); const shop=!o.noShop&&h>=2.2&&w>=.9;
  if(shop){ const sc=MB_SHOP[(hs*MB_SHOP.length)|0];
    S.box(x+.04,y+.04,0,w-.08,d-.08,.85,mbShade(col,.78),mbWin(x+.04,y+.04,0,w-.08,d-.08,.85,{ style:'band', fz:2, wc:'#DDF1FB', nlit:'#FFE9B0' }));
    S.box(x+.1,y+d-.02,.68,w-.2,.26,.08,sc); S.box(x+w-.02,y+.1,.68,.26,d-.2,.08,sc); // ひさし
    S.box(x+w*.4,y+d-.03,0,.3,.04,.55,'#5A4A42'); // 入口
    S.box(x,y,.85,w,d,h-.85,col,mbWin(x,y,.85,w,d,h-.85,o),{ top:o.topc });
    S.box(x-.05,y-.05,.85,w+.1,d+.1,.1,mbShade(col,.86));
    if(o.vsign&&hs>.45){ S.box(x+w+.02,y+d*.3,1.1,.1,.32,Math.min(2.4,h-1.4),MB_SHOP[((hs*97)|0)%MB_SHOP.length],null,{ lit:1 }); }
  } else S.box(x,y,0,w,d,h,col,mbWin(x,y,0,w,d,h,o),{ top:o.topc });
  const r=o.roof||'flat';
  if(r==='flat'||r==='tank'||r==='heli'||r==='garden') S.box(x-.03,y-.03,h,w+.06,d+.06,.14,mbShade(col,.88),null,{ top:mbShade(col,.95) });
  if(r==='flat'||r==='tank'){ const n=1+((hs*3)|0); for(let i=0;i<n;i++){ const ax=x+.15+((hs*7+i*.37)%1)*(w-.6), ay=y+.15+((hs*13+i*.53)%1)*(d-.6); S.box(ax,ay,h+.14,.35,.3,.22,'#C9CED4'); } if(hs>.6&&w>1.2) S.box(x+w-.55,y+.12,h+.14,.08,.08,.5,'#9AA3AD'); }
  if(r==='antenna'){ S.box(x+w/2-.2,y+d/2-.2,h,.4,.4,.5,'#9AA3AD'); S.box(x+w/2-.06,y+d/2-.06,h+.5,.12,.12,2.2,'#C9CED4',p=>{ const t=p(x+w/2,y+d/2,h+2.7); return `<circle class="mb-blink" cx="${F1(t[0])}" cy="${F1(t[1])}" r="2.4" fill="#FF4D4D"/>`; }); }
  if(r==='spire'){ S.box(x+w*.2,y+d*.2,h,w*.6,d*.6,1,col,mbWin(x+w*.2,y+d*.2,h,w*.6,d*.6,1,o)); S.box(x+w*.35,y+d*.35,h+1,w*.3,d*.3,.8,col); S.box(x+w/2-.08,y+d/2-.08,h+1.8,.16,.16,2.4,'#D7DCE2'); }
  if(r==='step'){ S.box(x+.25,y+.25,h,w-.5,d-.5,h*.12,col,mbWin(x+.25,y+.25,h,w-.5,d-.5,h*.12,o)); S.box(x+.55,y+.55,h*1.12,w-1.1,d-1.1,h*.08,col); }
  if(r==='heli'){ S.box(x+.15,y+.15,h+.14,w-.3,d-.3,.06,'#5E6670',p=>{ const c=p(x+w/2,y+d/2,h+.21); return `<g transform="translate(${F1(c[0])} ${F1(c[1])}) scale(1 .5)"><circle r="${F1(Math.min(w,d)*5)}" fill="none" stroke="#F2C94C" stroke-width="2"/><text y="4" text-anchor="middle" font-size="11" font-weight="800" fill="#F4F4F4" font-family="sans-serif">H</text></g>`; }); }
  if(r==='crown'){ S.box(x-.1,y-.1,h,w+.2,d+.2,.25,mbShade(col,.85)); S.box(x+.3,y+.3,h+.25,w-.6,d-.6,.6,o.crownc||'#E9D9A8'); S.box(x+w/2-.15,y+d/2-.15,h+.85,.3,.3,.5,o.crownc||'#E9D9A8'); }
  if(r==='slope'){ for(let i=0;i<4;i++) S.box(x+i*w/8,y,h+i*.45,w-i*w/8,d,.45,col,mbWin(x+i*w/8,y,h+i*.45,w-i*w/8,d,.45,o)); }
  if(r==='garden'){ S.box(x+.12,y+.12,h+.14,w-.24,d-.24,.12,'#7CC67B'); if(w>1.2) S.box(x+w/2-.3,y+d/2-.3,h+.26,.6,.6,.45,'#4FAE6A'); }
  if(r==='tank'){ S.box(x+w*.3,y+d*.3,h+.14,w*.4,d*.4,.7,'#B49A7A'); S.box(x+w*.3-.04,y+d*.3-.04,h+.84,w*.4+.08,d*.4+.08,.1,'#8C7258'); for(const [a,b] of [[.32,.32],[.66,.32],[.32,.66],[.66,.66]]) S.box(x+w*a,y+d*b,h+.14,.06,.06,.0001,'#555'); }
}
function mbHouse(S,x,y,w,d,h,col,roof,o){ o=o||{}; const hs=mbHash(Math.round(x*10),Math.round(y*10));
  S.box(x,y,0,w,d,h,col,mbWin(x,y,0,w,d,h,{ style:'grid', gap:o.gap||.7, fz:o.fz||.8, wc:o.wc||'#BFE4F7' }));
  S.box(x+w*.62,y+d-.02,0,.28,.04,.6,'#8C5A3C'); S.box(x+w*.58,y+d,0,.36,.22,.05,'#C9C2B8');
  if(o.flat){ S.box(x-.05,y-.05,h,w+.1,d+.1,.15,roof); if(hs>.5) S.box(x+.2,y+.2,h+.15,.4,.3,.25,'#C9CED4'); return; }
  const n=3; for(let i=0;i<n;i++){ const ins=i*Math.min(w,d)/(2*n+1); S.box(x-.1+ins,y-.1+ins,h+i*.28,w+.2-ins*2,d+.2-ins*2,.28,roof); }
  if(hs>.55) S.box(x+w*.2,y+d*.25,h+.3,.22,.22,.75,'#9C6B4A');
  if(hs<.35&&!o.nofence){ for(let k=0;k<w;k+=.35) S.box(x-.2+k,y+d+.25,0,.1,.06,.3,'#F4F4F4'); } }

// ---- 地面：草の芽・水のきらめき ----
function mbIslandPaintDetail(S,I){ let s='', wv='';
  for(const key in I.map){ }
  for(let i=I.X0;i<I.X0+I.NX;i++) for(let j=I.Y0;j<I.Y0+I.NY;j++){ const t=I.map[i+','+j]||'g'; const h=mbHash(i+50,j+50);
    if((t==='g'||t==='c')&&h<.45){ const a=S.p(i+.2+h,j+.3+h*.6,0); s+=`<path d="M${F1(a[0])} ${F1(a[1])}l-1.5 -3M${F1(a[0])} ${F1(a[1])}l0 -3.6M${F1(a[0])} ${F1(a[1])}l1.5 -3" stroke="${t==='c'?'#4F9A44':'#6DAF5E'}" stroke-width="1" fill="none"/>`; }
    if((t==='w'||t==='W'||t==='e')&&h<.3){ const a=S.p(i+.2,j+.5,t==='W'?-.3:t==='w'?-.18:-.18), b=S.p(i+.7,j+.5,t==='W'?-.3:-.18); wv+=`<line class="mb-ripple" style="animation-delay:-${F1(h*9)}s" x1="${F1(a[0])}" y1="${F1(a[1])}" x2="${F1(b[0])}" y2="${F1(b[1])}" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>`; }
    if(t==='b'&&h<.25){ const a=S.p(i+.5,j+.5,0); s+=`<circle cx="${F1(a[0])}" cy="${F1(a[1])}" r="1.3" fill="${h<.1?'#F7B8CB':'#FFFFFF'}"/>`; } }
  S.deco(-4.5e5,0,s+wv); }
function mbEnd(S,I,cols,sky,fx,label){ I.paint(cols||mbColors()); mbIslandPaintDetail(S,I); return mbSVG(S,sky,fx,label); }

// ---- 人：歩くときに少しゆれる ----
function mbWalker(S,laneY,x0,x1,dir,r,o){ o=o||{}; const sh=['#E85D75','#4E8FD9','#F2C94C','#6FBF73','#9B7ED9','#F28A2E','#FFFFFF'][(r()*7)|0]; const sk=['#F1CDA8','#E2B48F','#B9825B','#8B5A3C'][(r()*4)|0]; const hair=o.hair||['#2B2320','#5A3B2A','#C9A15A','#2B2320'][(r()*4)|0]; const bag=r()<.3;
  mbMove(S,laneY,x0,x1,dir,o.speed||(.28+r()*.14),r(),(x,y)=>{ S.box(x+.02,y-.1,0,.09,.2,.35,'#4F5D8C'); S.box(x+.13,y-.1,0,.09,.2,.35,'#4F5D8C'); S.box(x-.02,y-.14,.35,.28,.28,.35,sh); S.box(x-.04,y-.16,.7,.32,.32,.3,sk); S.box(x-.05,y-.17,.95,.34,.34,.1,hair); if(bag) S.box(x+.24,y-.05,.3,.12,.18,.22,'#8C5A3C'); },{ cls:'mb-walk', inner:'mb-step', band:o.band }); }

// ---- 車：交差点で止まって、また走る ----
function mbTraffic(S,laneY,x0,x1,dir,n,types,r,o){ o=o||{}; for(let i=0;i<n;i++){ const t=types[(r()*types.length)|0]; const c=t==='taxi'?(o.taxi||'#F2C94C'):t==='cab'?'#2B2B2B':t==='dbus'?'#D8343A':t==='bus'?(o.bus||'#4E8FD9'):(o.cols?o.cols[(r()*o.cols.length)|0]:MB_CARC[(r()*MB_CARC.length)|0]);
  const K=o.noStop?{ keys:[[0,0],[1,1]] }:mbCarKeys(S,x0,x1,dir,r); mbMove(S,laneY,x0,x1,dir,o.speed||(1.3+r()*.5),(i+r()*.4)/n,mbCarDrawX(S,t,c,dir,o.z),{ keys:K.keys, spl:K.spl, durK:K.durK }); } }
// 車に、ライトを足す
function mbCarDrawX(S,type,col,dir,zb){ const base=mbCarDraw(S,type,col,dir,zb); zb=zb||0; return (x,y)=>{ base(x,y);
  const W=type==='bus'||type==='dbus'?2.6:type==='truck'?2.2:1.15, D=.55; const fx=dir>0?x-.02:x-.02; const hz=.22+zb;
  S.box(dir>0?x-.03:x-.03,y-D/2+.06,hz,.06,.12,.1,'#FFF3B0',null,{ lit:1 }); S.box(dir>0?x-.03:x-.03,y+D/2-.18,hz,.06,.12,.1,'#FFF3B0',null,{ lit:1 });
  const bx=dir>0?x-W:x+W; S.box(bx-.03,y+D/2-.18,hz,.06,.12,.1,'#E8504A',null,{ lit:1 }); }; }
// 電車：駅でとまって、また動く
function mbTrain(S,laneY,x0,x1,dir,z,col,band,n,o){ o=o||{}; n=n||4; const car=2.4; const TL=n*(car+.08);
  mbMove(S,laneY,dir>0?x0+TL:x0,dir>0?x1:x1-TL,dir,o.speed||3.2,o.delay||0,(x,y)=>{ for(let k=0;k<n;k++){ const bx=dir>0?x-(k+1)*(car+.08):x+k*(car+.08); S.box(bx,y-.35,z,car,.7,.75,col,mbWin(bx,y-.35,z,car,.7,.75,{ style:'band', fz:.6, wc:'#E3F4FF' }),{ top:o.top||'#D9DEE4' }); S.box(bx,y-.35,z+.12,car,.71,.1,o.band||'#E85D9A'); if(k===0||k===n-1) S.box(bx+car*.45,y-.05,z+.75,.1,.1,.35,'#555'); } },
  { cls:'mb-train', keys:[[0,0],[.42,.5],[.6,.5],[1,1]], spl:['0 0 .4 1','0 0 1 1','.6 0 1 1'], durK:1.6 }); }
// 船：ゆれながら進み、うしろに白い波
function mbBoat(S,laneY,x0,x1,dir,kind,col,r,o){ o=o||{};
  mbMove(S,laneY,x0,x1,dir,o.speed||.6,o.delay??r(),(x,y)=>{ const L=kind==='ferry'?3:kind==='cargo'?5:kind==='yakata'?2.6:1.8; const bx=dir>0?x-L:x;
    S.box(bx,y-.45,-.35,L,.9,.45,col); S.box(bx,y-.46,-.05,L,.92,.06,mbShade(col,1.25));
    if(kind==='ferry'){ S.box(bx+.4,y-.35,.1,L-.8,.7,.5,'#FFFFFF',mbWin(bx+.4,y-.35,.1,L-.8,.7,.5,{ style:'band', fz:.5 })); S.box(bx+.9,y-.25,.6,L-1.8,.5,.4,'#FFFFFF',mbWin(bx+.9,y-.25,.6,L-1.8,.5,.4,{ style:'band', fz:.5, wc:'#2B3A55' })); S.box(bx+L/2-.15,y-.12,1,.3,.24,.45,o.funnel||'#E8504A'); }
    if(kind==='cargo'){ const cc=['#E05A4E','#3D7CC9','#F2C94C','#6FBF73','#F28A2E']; for(let i=0;i<5;i++) S.box(bx+.3+i*.75,y-.38,.1,.7,.76,.45+(i%2)*.4,cc[i%5]); const hx=dir>0?bx+.1:bx+L-.9; S.box(hx,y-.35,.1,.8,.7,1.1,'#FFFFFF',mbWin(hx,y-.35,.1,.8,.7,1.1,{ style:'band', fz:.4, wc:'#2B3A55' })); S.box(hx+.3,y-.1,1.2,.2,.2,.4,'#2B2B2B'); }
    if(kind==='yakata'){ S.box(bx+.2,y-.35,.1,L-.4,.7,.45,'#F4EEDC',mbWin(bx+.2,y-.35,.1,L-.4,.7,.45,{ style:'band', wc:'#FFB347', fz:.5 })); S.box(bx+.1,y-.42,.55,L-.2,.84,.12,'#3A3A3A'); for(let i=0;i<4;i++) S.box(bx+.3+i*(L-.6)/3,y+.42,.42,.1,.1,.12,'#E8504A',null,{ lit:1 }); }
    if(kind==='yacht'){ S.box(bx+.8,y-.05,.1,.08,.08,2.2,'#BBB'); S.box(bx+.88,y-.04,.6,.04,.06,1.5,'#FFFFFF'); S.box(bx+.86,y-.03,.3,.02,.6,1.6,'#FFFFFF'); }
    if(kind==='small'){ S.box(bx+.5,y-.3,.1,.7,.6,.4,'#FFFFFF',mbWin(bx+.5,y-.3,.1,.7,.6,.4,{ style:'band', fz:.4, wc:'#2B3A55' })); }
    if(kind==='tour'){ S.box(bx+.25,y-.35,.1,L-.5,.7,.4,'#FFFFFF',mbWin(bx+.25,y-.35,.1,L-.5,.7,.4,{ style:'band', fz:.4 })); S.box(bx+.2,y-.4,.5,L-.4,.8,.08,o.roof||'#3D7CC9'); }
    // 引き波
    const tail=dir>0?bx:bx+L; const a=S.p(tail,y-.45,-.3), m=S.p(tail-dir*2.4,y,-.3), b=S.p(tail,y+.45,-.3), m1=S.p(tail-dir*1.4,y-.55,-.3), m2=S.p(tail-dir*1.4,y+.55,-.3);
    grpPost(S,`<g class="mb-wake" fill="none" stroke="#FFFFFF" stroke-linecap="round" opacity=".8"><path d="M${F1(a[0])} ${F1(a[1])} Q${F1(m1[0])} ${F1(m1[1])} ${F1(m[0])} ${F1(m[1]-3)}" stroke-width="2"/><path d="M${F1(b[0])} ${F1(b[1])} Q${F1(m2[0])} ${F1(m2[1])} ${F1(m[0])} ${F1(m[1]+3)}" stroke-width="2"/></g>`);
  },{ cls:'mb-boat', inner:'mb-bobi', keys:[[0,0],[.5,.47],[1,1]], spl:['.2 0 .8 1','.2 0 .8 1'] }); }

// ---- 空 ----
// 飛行機：少しずつ高度を上げながら、うしろに飛行機雲
function mbPlane(S,y,z,x0,x1,dir,col,o){ o=o||{}; mbMove(S,y,x0,x1,dir,o.speed||3.5,o.delay||0,(x,yy)=>{ const L=o.small?2:3.2; const bx=dir>0?x-L:x;
  S.box(bx,yy-.3,z,L,.6,.55,col,mbWin(bx,yy-.3,z,L,.6,.55,{ style:'band', fz:.6, wc:'#2B3A55' }));
  S.box(bx+L*.38,yy-1.7,z+.15,.7,3.4,.1,mbShade(col,.92)); S.box(bx+L*.4,yy-1.1,z,.4,.22,.18,'#C9CED4'); S.box(bx+L*.4,yy+.88,z,.4,.22,.18,'#C9CED4');
  S.box(dir>0?bx:bx+L-.35,yy-.05,z+.55,.35,.1,.7,o.tail||'#E85D75'); S.box(dir>0?bx:bx+L-.35,yy-.7,z+.45,.35,1.4,.08,mbShade(col,.92));
  const t=S.p(dir>0?bx:bx+L,yy,z+.4), e=S.p(dir>0?bx-9:bx+L+9,yy,z+.4-(o.climb||2)*.9);
  grpPost(S,`<line x1="${F1(t[0])}" y1="${F1(t[1])}" x2="${F1(e[0])}" y2="${F1(e[1])}" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" opacity=".55"/><circle class="mb-blink" cx="${F1(t[0])}" cy="${F1(t[1]-6)}" r="2" fill="#FF4D4D"/>`); },
  { band:9e6, cls:'mb-sky', keys:[[0,0,0],[1,1,o.climb??2]] }); }
// 滑走路から離陸：だんだん速くなって、ふわっと上がる
function mbTakeoff(S,laneY,x0,x1,dir,col,o){ o=o||{}; mbMove(S,laneY,x0,x1,dir,o.speed||2.6,o.delay||0,(x,y)=>{ const L=3.2, bx=dir>0?x-L:x; const nose=dir>0?bx+L:bx;
  S.box(bx,y-.3,.3,L,.6,.55,col,mbWin(bx,y-.3,.3,L,.6,.55,{ style:'band', fz:.6, wc:'#2B3A55' })); S.box(bx+1.2,y-1.7,.45,.7,3.4,.1,'#E6E9EE');
  S.box(dir>0?bx:bx+L-.35,y-.05,.85,.35,.1,.7,o.tail||'#3D9BD6'); S.box(dir>0?bx:bx+L-.35,y-.6,.75,.35,1.2,.08,'#E6E9EE'); S.box(bx+1.25,y-1.1,.3,.4,.22,.18,'#C9CED4'); S.box(bx+1.25,y+.88,.3,.4,.22,.18,'#C9CED4');
  S.box(bx+.4,y-.08,0,.1,.1,.3,'#555'); S.box(bx+2.6,y-.08,0,.1,.1,.3,'#555'); S.box(dir>0?nose-.03:nose-.03,y-.05,.45,.06,.1,.1,'#FFF3B0',null,{ lit:1 }); },
  o.land?{ band:9e6, keys:[[0,0,10],[.55,.55,0],[.85,.82,0],[1,.82,0]], spl:['.3 .2 .7 1','.1 .5 .4 1','0 0 1 1'], durK:1.6 }:{ band:9e6, keys:[[0,0,0],[.12,0,0],[.62,.55,0],[1,1,9]], spl:['0 0 1 1','.55 0 1 1','.1 .2 .5 1'], durK:1.4 }); }
// ヘリ：とんで来て、空中でしばらく止まり、また進む
function mbHeli(S,y,z,x0,x1,dir,col,o){ o=o||{}; mbMove(S,y,x0,x1,dir,o.speed||1.2,o.delay||0,(x,yy)=>{ const bx=dir>0?x-1.2:x;
  S.box(bx,yy-.3,z,1.1,.6,.6,col,mbWin(bx,yy-.3,z,1.1,.6,.6,{ style:'band', fz:.7, wc:'#BFE4F7' })); S.box(dir>0?bx-1.1:bx+1.1,yy-.08,z+.32,1.1,.16,.16,col); S.box(dir>0?bx-1.15:bx+2.05,yy-.08,z+.32,.15,.16,.45,col);
  S.box(bx+.15,yy-.4,z-.25,.9,.08,.06,'#555'); S.box(bx+.15,yy+.32,z-.25,.9,.08,.06,'#555'); S.box(bx+.3,yy-.38,z-.2,.06,.06,.22,'#555'); S.box(bx+.8,yy+.3,z-.2,.06,.06,.22,'#555'); S.box(bx+.5,yy-.05,z+.6,.1,.1,.15,'#555');
  const c=S.p(bx+.55,yy,z+.78), tr=S.p(dir>0?bx-1.1:bx+2.15,yy,z+.55); grpPost(S,`<g transform="translate(${F1(c[0])} ${F1(c[1])})"><g class="mb-rotor"><rect x="-26" y="-1" width="52" height="2" fill="#3A3A3A"/></g></g><g transform="translate(${F1(tr[0])} ${F1(tr[1])})"><g class="mb-rotor2"><rect x="-1" y="-6" width="2" height="12" fill="#3A3A3A"/></g></g>`); },
  { band:9e6, cls:'mb-sky', inner:'mb-hover', keys:[[0,0,0],[.35,.45,.6],[.62,.47,.6],[1,1,1.4]], spl:['.2 0 .5 1','.4 0 .6 1','.5 0 .8 1'], durK:1.5 }); }
// 気球：バーナーの火がときどき光る
function mbBalloon(S,x,y,z,cols,o){ o=o||{}; const dur=o.dur||7; S.group(9e6,x+y,()=>{ const c1=cols[0],c2=cols[1]||'#FFFFFF';
  const L=[[.6,0],[1.2,.5],[1.5,1.1],[1.5,1.7],[1.2,2.3],[.6,2.8]]; L.forEach(([r,zz],i)=>S.box(x-r/2*1.4,y-r/2*1.4,z+zz*.55+.6,r*1.4,r*1.4,.6,i%2?c1:c2));
  S.box(x-.25,y-.25,z,.5,.5,.35,'#9C7A55'); S.box(x-.03,y-.25,z+.35,.05,.05,.35,'#7A5A3E'); S.box(x+.22,y+.2,z+.35,.05,.05,.35,'#7A5A3E'); S.box(x-.12,y-.12,z+.35,.24,.24,.2,'#2B2B2B');
  const f=S.p(x,y,z+.62); grpPost(S,`<path class="mb-burner" d="M${F1(f[0]-3)} ${F1(f[1])} Q${F1(f[0])} ${F1(f[1]-14)} ${F1(f[0]+3)} ${F1(f[1])}Z" fill="#FFB347"/>`); },
  { anim:`<animateTransform attributeName="transform" type="translate" values="0 0;${o.dx||22} -14;${(o.dx||22)*1.6} -6;0 0" keyTimes="0;.4;.75;1" calcMode="spline" keySplines=".4 0 .6 1;.4 0 .6 1;.4 0 .6 1" dur="${dur*2}s" begin="-${F1(o.delay||0)}s" repeatCount="indefinite"/>`, cls:'mb-sky' }); }
// ロケット打ち上げ：点火 → 煙がひろがる → ゆっくり持ち上がり、どんどん速くなる。のぼったあとに煙の柱
function mbRocketLaunch(S,x,y,o){ o=o||{}; const s=o.s||1.4, z0=o.z0||.3, dur=Math.max(26,(o.dur||14)*1.7), wait=.12, up=.55, ph=o.delay||0;
  // 流れ：ロケットが台に出る → 点火 → 空へ（画面の外まで）→ 煙がゆっくり消える → 次のロケット
  const base=S.p(x,y,z0); const big=o.big?1.6:1; const T=base[1]+260; const K=v=>v.toFixed(3); const A=`dur="${dur}s" begin="-${ph}s" repeatCount="indefinite"`;
  let sm=''; const n=22; for(let k=0;k<n;k++){ const f=(k+.5)/n; const tk=wait+(up-wait)*Math.pow(f,1/2.6); const cy=base[1]-f*T, cx=base[0]+Math.sin(k*1.7)*4*(1+f*2); const r0=7+k*.8;
    sm+=`<circle cx="${F1(cx)}" cy="${F1(cy)}" r="${F1(r0)}" fill="#F1EEE8" opacity="0"><animate attributeName="opacity" values="0;0;.85;.6;0;0" keyTimes="0;${K(tk)};${K(tk+.02)};.66;.9;1" ${A}/><animate attributeName="r" values="${F1(r0*.4)};${F1(r0*.4)};${F1(r0)};${F1(r0*2.2)};${F1(r0*2.6)};${F1(r0*.4)}" keyTimes="0;${K(tk)};${K(tk+.02)};.66;.9;1" ${A}/><animateTransform attributeName="transform" type="translate" values="0 0;0 0;0 0;${F1(12+f*20)} -6;${F1(22+f*30)} -10;0 0" keyTimes="0;${K(tk)};${K(tk+.02)};.66;.9;1" ${A}/></circle>`; }
  let pad=''; for(let k=0;k<7;k++){ const cx=base[0]+(k-3)*13, cy=base[1]+6+Math.abs(k-3)*2; pad+=`<circle cx="${cx}" cy="${cy}" r="10" fill="#EDEAE4" opacity="0"><animate attributeName="opacity" values="0;0;.3;.9;.8;0;0" keyTimes="0;.06;.09;${K(wait+.04)};.5;.82;1" ${A}/><animate attributeName="r" values="4;4;8;16;24;30;4" keyTimes="0;.06;.09;${K(wait+.04)};.5;.82;1" ${A}/></circle>`; }
  S.deco(9e6-2,0,`<g class="mb-smoke">${sm}${pad}</g>`);
  S.group(9e6,0,()=>{ mbRocketBody(S,x,y,z0,s); const f=S.p(x,y,z0);
    grpPost(S,`<g transform="translate(${F1(f[0])} ${F1(f[1])})"><g><animateTransform attributeName="transform" type="scale" values="0;0;0.3;1;1" keyTimes="0;.07;.09;${K(wait)};1" ${A}/><g class="mb-flame"><path d="M${-8*big} 0 Q0 ${55*big} ${8*big} 0Z" fill="#FF8A3D"/><path d="M${-5*big} 0 Q0 ${34*big} ${5*big} 0Z" fill="#FFE27A"/><path d="M${-2.5*big} 0 Q0 ${16*big} ${2.5*big} 0Z" fill="#FFFFFF"/></g></g></g>`); },
    { anim:`<animateTransform attributeName="transform" type="translate" values="0 0;0 0;0 ${-T};0 ${-T}" keyTimes="0;${K(wait)};${K(up)};1" calcMode="spline" keySplines="0 0 1 1;.8 0 .95 .7;0 0 1 1" ${A}/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;.03;${K(up)};${K(up+.001)};1" ${A}/>`, cls:'mb-sky', pre:'<g class="mb-shake">', post:'</g>' }); }
function mbRocketFly(S,x,y,o){ o=o||{}; mbRocketLaunch(S,x,y,{ s:o.s||1.2, z0:o.z0||.3, h:o.h||30, dur:(o.dur||10)*1.3, delay:o.delay||4 }); }

// ---- 下の名札：街の名前と住所 ----
function mbPlate(name,addr){ const w=Math.max(name.length*34,addr.length*19)+70; const x=(MB_W-w)/2, y=MB_H-96;
  return `<g class="mb-plate"><rect x="${F1(x)}" y="${y+5}" width="${F1(w)}" height="80" rx="22" fill="#F06D90" opacity=".35"/><rect x="${F1(x)}" y="${y}" width="${F1(w)}" height="80" rx="22" fill="#FFFFFF" stroke="#FF8FAB" stroke-width="4"/>`+
    `<text x="${MB_W/2}" y="${y+38}" text-anchor="middle" font-size="31" font-weight="700" fill="#3B3240" font-family="'Zen Maru Gothic','Hiragino Maru Gothic ProN',sans-serif">📍 ${name}</text><text x="${MB_W/2}" y="${y+66}" text-anchor="middle" font-size="19" fill="#857A8A" font-family="'Zen Maru Gothic','Hiragino Maru Gothic ProN',sans-serif">${addr}</text></g>`; }
// ===== 街ブラ：空の乗り物（画面の外から来て、旋回して、画面の外へ飛び去る） =====
// 画面の座標で道すじを作り、animateMotion で動かす。左右の向きは進む向きで入れかえる。
function mbAirPts(kind,r){ const P=[]; const add=(x,y)=>P.push([x,y]);
  // 空港の画面の空の飛行機：島より上の高い空だけを飛ぶ（滑走路の飛行機とすれちがわない）
  if(kind==='planeHi'){ const yA=50+r()*40, yB=40+r()*50, xc=420+r()*200, R=50+r()*20; const loop=r()<.6;
    for(let x=-260;x<=xc;x+=12) add(x,yA);
    if(loop){ const cy=yA+R*.6; for(let a=-Math.PI/2;a<=Math.PI*1.5;a+=.08) add(xc+Math.cos(a)*R*1.4,cy+Math.sin(a)*R*.6); }
    for(let x=xc;x<=1260;x+=12){ const t=(x-xc)/(1260-xc); add(x,yA+(yB-yA)*t-Math.sin(t*Math.PI)*20); }
    return { P, face:1 }; }
  if(kind==='plane'){ const yA=90+r()*170, yB=60+r()*150; const loop=r()<.6; const xc=380+r()*260, R=80+r()*60;
    if(loop){ for(let x=-260;x<=xc;x+=12) add(x,yA+(x-xc)*.05*(r()<.5?1:1));
      const cy=yA+R; for(let a=-Math.PI/2;a<=Math.PI*1.5;a+=.08) add(xc+Math.cos(a)*R*1.2,cy+Math.sin(a)*R);
      const y0=P[P.length-1][1]; for(let x=xc;x<=1260;x+=12){ const t=(x-xc)/(1260-xc); add(x,y0+(yB-y0)*t-Math.sin(t*Math.PI)*40); } }
    else { for(let x=-260;x<=1260;x+=12){ const t=(x+260)/1520; add(x,yA+(yB-yA)*t+Math.sin(t*Math.PI*2)*70); } }
    return { P, face:1 }; }
  // ヘリ：右から来て、ぐるっと回って、少しホバリングして、左へ
  // ヘリは飛行機より低い「ヘリの空」（画面の y 230〜390）だけを飛ぶ。飛行機（y 180 より上）とは、ぜったいに重ならない
  const yA=270+r()*50, xc=420+r()*200, R=70+r()*40;
  for(let x=1180;x>=xc+R;x-=10) add(x,yA+Math.sin((1180-x)/120)*10);
  const cy=yA; for(let a=0;a<=Math.PI*2+.01;a+=.07) add(xc+Math.cos(a)*R,cy-Math.sin(a)*R*.35);
  const yB=260+r()*80; for(let x=xc+R;x>=-220;x-=10){ const t=(xc+R-x)/(xc+R+220); add(x,cy+(yB-cy)*t); }
  return { P, face:-1 }; }
// 道すじ → animateMotion と向きの入れかえ
function mbAirAnim(P,face,dur,delay,travel,hold){ const L=[0]; for(let i=1;i<P.length;i++) L.push(L[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1])); const tot=L[L.length-1];
  const p0=P[0]; const d='M'+P.map(q=>F1(q[0]-p0[0])+' '+F1(q[1]-p0[1])).join(' L');
  // 時間 → 道のり（hold は [位置0〜1, 長さ0〜1] でその場にとどまる）
  let kp=[0], kt=[0]; if(hold){ const [hp,hl]=hold; kp.push(hp,hp); kt.push(travel*(hp)*(1-hl)/1, travel*((hp)*(1-hl)+hl)); } kp.push(1,1); kt.push(travel,1);
  const tOf=frac=>{ for(let i=1;i<kp.length;i++){ if(frac<=kp[i]+1e-9&&kp[i]>kp[i-1]) return kt[i-1]+(kt[i]-kt[i-1])*(frac-kp[i-1])/(kp[i]-kp[i-1]); } return travel; };
  const motion=`<animateMotion path="${d}" keyPoints="${kp.map(v=>v.toFixed(4)).join(';')}" keyTimes="${kt.map(v=>v.toFixed(4)).join(';')}" calcMode="linear" dur="${F1(dur)}s" begin="-${F1(delay)}s" repeatCount="indefinite"/>`;
  // 向き：x の進む向きが変わるところで反転
  const sv=[], st=[]; let cur=0; for(let i=1;i<P.length;i++){ const dx=P[i][0]-P[i-1][0]; if(Math.abs(dx)<.5) continue; const s=Math.sign(dx)*face; if(s!==cur){ cur=s; sv.push(s>0?'1 1':'-1 1'); st.push(i===1?0:tOf(L[i-1]/tot)); } }
  st[0]=0; return { motion, flipV:sv.join(';'), flipT:st.map(v=>v.toFixed(4)).join(';'), p0 }; }
function mbAirGroup(S,ax,ay,az,kind,dur,delay,draw,o){ const r=mbRng(((ax*7+ay*13+az*31+dur*17)*1000|0)+((delay*1000)|0)); const { P, face }=mbAirPts(kind,r);
  const a=S.p(ax,ay,az); const m=mbAirAnim(P,face,dur,delay,o.travel||.8,o.hold);
  // 絵を道すじの最初の点に置きなおす
  const pre=`<g transform="translate(${F1(m.p0[0]-a[0])} ${F1(m.p0[1]-a[1])})"><g transform="translate(${F1(a[0])} ${F1(a[1])})"><g><animateTransform attributeName="transform" type="scale" calcMode="discrete" values="${m.flipV}" keyTimes="${m.flipT}" dur="${F1(dur)}s" begin="-${F1(delay)}s" repeatCount="indefinite"/><g transform="translate(${F1(-a[0])} ${F1(-a[1])})">${o.inner?`<g class="${o.inner}">`:''}`;
  const post=`${o.inner?'</g>':''}</g></g></g></g>`;
  S.group(9e6,0,draw,{ anim:m.motion, cls:'mb-sky', pre, post }); }
function mbPlane(S,y,z,x0,x1,dir,col,o){ o=o||{}; const L=o.small?2:3.2; const dur=(o.speed?24/o.speed*4:24)+(o.small?-4:0); const delay=(o.delay||0)*dur;
  mbAirGroup(S,0,0,0,'plane',dur,delay,()=>{ const bx=-L, yy=0, zz=0;
    S.box(bx,yy-.3,zz,L,.6,.55,col,mbWin(bx,yy-.3,zz,L,.6,.55,{ style:'band', fz:.6, wc:'#2B3A55' }));
    S.box(bx+L*.38,yy-1.7,zz+.15,.7,3.4,.1,mbShade(col,.92)); S.box(bx+L*.4,yy-1.1,zz,.4,.22,.18,'#C9CED4'); S.box(bx+L*.4,yy+.88,zz,.4,.22,.18,'#C9CED4');
    S.box(bx,yy-.05,zz+.55,.35,.1,.7,o.tail||'#E85D75'); S.box(bx,yy-.7,zz+.45,.35,1.4,.08,mbShade(col,.92));
    const t=S.p(bx,yy,zz+.4), e=S.p(bx-7,yy,zz+.4); grpPost(S,`<line x1="${F1(t[0])}" y1="${F1(t[1])}" x2="${F1(e[0])}" y2="${F1(e[1])}" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" opacity=".5"/><circle class="mb-blink" cx="${F1(t[0])}" cy="${F1(t[1]-6)}" r="2" fill="#FF4D4D"/>`); },
    { travel:.72 }); }
function mbHeli(S,y,z,x0,x1,dir,col,o){ o=o||{}; const dur=34/(o.speed||1.2)*1.2; const delay=(o.delay||0)*dur;
  mbAirGroup(S,0,0,0,'heli',dur,delay,()=>{ const bx=0, yy=0, zz=0;
    S.box(bx,yy-.3,zz,1.1,.6,.6,col,mbWin(bx,yy-.3,zz,1.1,.6,.6,{ style:'band', fz:.7, wc:'#BFE4F7' })); S.box(bx+1.1,yy-.08,zz+.32,1.1,.16,.16,col); S.box(bx+2.05,yy-.08,zz+.32,.15,.16,.45,col);
    S.box(bx+.15,yy-.4,zz-.25,.9,.08,.06,'#555'); S.box(bx+.15,yy+.32,zz-.25,.9,.08,.06,'#555'); S.box(bx+.3,yy-.38,zz-.2,.06,.06,.22,'#555'); S.box(bx+.8,yy+.3,zz-.2,.06,.06,.22,'#555'); S.box(bx+.5,yy-.05,zz+.6,.1,.1,.15,'#555');
    const c=S.p(bx+.55,yy,zz+.78), tr=S.p(bx+2.15,yy,zz+.55); grpPost(S,`<g transform="translate(${F1(c[0])} ${F1(c[1])})"><g class="mb-rotor"><rect x="-26" y="-1" width="52" height="2" fill="#3A3A3A"/></g></g><g transform="translate(${F1(tr[0])} ${F1(tr[1])})"><g class="mb-rotor2"><rect x="-1" y="-6" width="2" height="12" fill="#3A3A3A"/></g></g>`); },
    { travel:.85, hold:[.55,.12], inner:'mb-hover' }); }
// 離陸：滑走路を走って、上がって、画面の外まで。着陸：画面の外から下りてくる
function mbTakeoff(S,laneY,x0,x1,dir,col,o){ o=o||{}; mbMove(S,laneY,x0,x1,dir,o.speed||2.6,o.delay||0,(x,y)=>{ const L=3.2, bx=dir>0?x-L:x; const nose=dir>0?bx+L:bx;
  S.box(bx,y-.3,.3,L,.6,.55,col,mbWin(bx,y-.3,.3,L,.6,.55,{ style:'band', fz:.6, wc:'#2B3A55' })); S.box(bx+1.2,y-1.7,.45,.7,3.4,.1,'#E6E9EE');
  S.box(dir>0?bx:bx+L-.35,y-.05,.85,.35,.1,.7,o.tail||'#3D9BD6'); S.box(dir>0?bx:bx+L-.35,y-.6,.75,.35,1.2,.08,'#E6E9EE'); S.box(bx+1.25,y-1.1,.3,.4,.22,.18,'#C9CED4'); S.box(bx+1.25,y+.88,.3,.4,.22,.18,'#C9CED4');
  S.box(bx+.4,y-.08,0,.1,.1,.3,'#555'); S.box(bx+2.6,y-.08,0,.1,.1,.3,'#555'); S.box(nose-.03,y-.05,.45,.06,.1,.1,'#FFF3B0',null,{ lit:1 }); },
  o.land?{ band:9e6, keys:[[0,-1.6,30],[.5,.55,0],[.8,.82,0],[1,.82,0]], spl:['.3 .2 .7 1','.1 .5 .4 1','0 0 1 1'], durK:2.4 }
       :{ band:9e6, keys:[[0,0,0],[.1,0,0],[.45,.55,0],[1,2.6,30]], spl:['0 0 1 1','.55 0 1 1','.2 .1 .6 1'], durK:2.4 }); }
// ===== 飛行機は1つの画面に2機まで。ぶつからないように、時間をずらして飛ぶ（MITSUさん 11-16） =====
// 空港の画面：滑走路の飛行機は1機だけ（着陸→止まる→ターミナルへ→出てきて→離陸）。空の飛行機は、滑走路の飛行機が地上にいる間だけ飛ぶ。
// 空港のない画面：空の飛行機は2機まで。1機目と2機目は半分ずつ時間をずらして、同時には空にいない。
const MB_AIR_D=44, MB_RW_D=48, MB_RW_WIN=[.24,.76];
function mbAirSlot(S){ const A=S._air||(S._air={ rw:false, n:0 }); if(A.rw){ if(A.n>=1) return null; A.n++; return { dur:MB_RW_D, w0:MB_RW_WIN[0], w1:MB_RW_WIN[1] }; }
  if(A.n>=2) return null; const i=A.n++; return { dur:MB_AIR_D, w0:i?.5:0, w1:i?.96:.46 }; }
mbPlane=function(S,y,z,x0,x1,dir,col,o){ o=o||{}; const sl=mbAirSlot(S); if(!sl) return; const dur=sl.dur, delay=((-sl.w0)%1+1)%1*dur;
  mbAirGroup(S,0,0,0,'planeHi',dur,delay,()=>{ const L=o.small?2:3.2, bx=-L, yy=0, zz=0;
    S.box(bx,yy-.3,zz,L,.6,.55,col,mbWin(bx,yy-.3,zz,L,.6,.55,{ style:'band', fz:.6, wc:'#2B3A55' }));
    S.box(bx+L*.38,yy-1.7,zz+.15,.7,3.4,.1,mbShade(col,.92)); S.box(bx+L*.4,yy-1.1,zz,.4,.22,.18,'#C9CED4'); S.box(bx+L*.4,yy+.88,zz,.4,.22,.18,'#C9CED4');
    S.box(bx,yy-.05,zz+.55,.35,.1,.7,o.tail||'#E85D75'); S.box(bx,yy-.7,zz+.45,.35,1.4,.08,mbShade(col,.92));
    const t=S.p(bx,yy,zz+.4), e=S.p(bx-7,yy,zz+.4); grpPost(S,`<line x1="${F1(t[0])}" y1="${F1(t[1])}" x2="${F1(e[0])}" y2="${F1(e[1])}" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" opacity=".5"/><circle class="mb-blink" cx="${F1(t[0])}" cy="${F1(t[1]-6)}" r="2" fill="#FF4D4D"/>`); },
    { travel:sl.w1-sl.w0 }); };
// 滑走路の飛行機（1機）：左上から下りてきて着陸→滑走路の先で止まる→ターミナルへ（見えなくなる）→滑走路のはじめに出てくる→待つ→離陸→右上へ飛び去る
function mbRunway(S,laneY,x0,x1,col,o){ o=o||{}; const A=MB_A, L=x1-x0, dur=MB_RW_D; (S._air||(S._air={ rw:false, n:0 })).rw=true;
  const K=[[0,-1.6,30],[.18,.42,0],[.27,.85,0],[.40,.85,0],[.41,.85,0],[.42,0,0],[.62,0,0],[.80,.55,0],[1,2.6,30]];
  const spl=['.3 .2 .7 1','.1 .5 .4 1','0 0 1 1','0 0 1 1','0 0 1 1','0 0 1 1','.55 0 1 1','.2 .1 .6 1'];
  const vals=K.map(k=>`${F1(L*A*k[1])} ${F1(L*A/2*k[1]-k[2]*A)}`).join(';'), kt=K.map(k=>k[0]).join(';');
  const anim=`<animateTransform attributeName="transform" type="translate" values="${vals}" keyTimes="${kt}" calcMode="spline" keySplines="${spl.join(';')}" dur="${dur}s" repeatCount="indefinite"/>`
    +`<animate attributeName="opacity" values="1;1;0;0;1;1" keyTimes="0;.395;.405;.425;.435;1" dur="${dur}s" repeatCount="indefinite"/>`;
  S.group(9e6,0,()=>{ const y=laneY, Lp=3.2, bx=x0-Lp, nose=bx+Lp;
    S.box(bx,y-.3,.3,Lp,.6,.55,col,mbWin(bx,y-.3,.3,Lp,.6,.55,{ style:'band', fz:.6, wc:'#2B3A55' })); S.box(bx+1.2,y-1.7,.45,.7,3.4,.1,'#E6E9EE');
    S.box(bx,y-.05,.85,.35,.1,.7,o.tail||'#3D9BD6'); S.box(bx,y-.6,.75,.35,1.2,.08,'#E6E9EE'); S.box(bx+1.25,y-1.1,.3,.4,.22,.18,'#C9CED4'); S.box(bx+1.25,y+.88,.3,.4,.22,.18,'#C9CED4');
    S.box(bx+.4,y-.08,0,.1,.1,.3,'#555'); S.box(bx+2.6,y-.08,0,.1,.1,.3,'#555'); S.box(nose-.03,y-.05,.45,.06,.1,.1,'#FFF3B0',null,{ lit:1 }); },{ anim }); }

// ヘリ：飛行機とは別に、低い「ヘリの空」を飛ぶ。1つの画面に2機まで、時間を半分ずらして、ヘリどうしもぶつからない
const MB_HELI_D=40;
const _mbHeliDraw=(S,col)=>()=>{ const bx=0, yy=0, zz=0;
    S.box(bx,yy-.3,zz,1.1,.6,.6,col,mbWin(bx,yy-.3,zz,1.1,.6,.6,{ style:'band', fz:.7, wc:'#BFE4F7' })); S.box(bx+1.1,yy-.08,zz+.32,1.1,.16,.16,col); S.box(bx+2.05,yy-.08,zz+.32,.15,.16,.45,col);
    S.box(bx+.15,yy-.4,zz-.25,.9,.08,.06,'#555'); S.box(bx+.15,yy+.32,zz-.25,.9,.08,.06,'#555'); S.box(bx+.3,yy-.38,zz-.2,.06,.06,.22,'#555'); S.box(bx+.8,yy+.3,zz-.2,.06,.06,.22,'#555'); S.box(bx+.5,yy-.05,zz+.6,.1,.1,.15,'#555');
    const c=S.p(bx+.55,yy,zz+.78), tr=S.p(bx+2.15,yy,zz+.55); grpPost(S,`<g transform="translate(${F1(c[0])} ${F1(c[1])})"><g class="mb-rotor"><rect x="-26" y="-1" width="52" height="2" fill="#3A3A3A"/></g></g><g transform="translate(${F1(tr[0])} ${F1(tr[1])})"><g class="mb-rotor2"><rect x="-1" y="-6" width="2" height="12" fill="#3A3A3A"/></g></g>`); };
mbHeli=function(S,y,z,x0,x1,dir,col,o){ o=o||{}; const A=S._air||(S._air={ rw:false, n:0 }); A.h=A.h||0; if(A.h>=2) return; const i=A.h++;
  const w0=i?.5:0, w1=i?.96:.46, dur=MB_HELI_D, delay=((-w0)%1+1)%1*dur;
  mbAirGroup(S,i*3+1,0,0,'heli',dur,delay,_mbHeliDraw(S,col),{ travel:w1-w0, hold:[.55,.14], inner:'mb-hover' }); };
// ===== 街ブラ：街を行き交う乗り物は「乗り物レンタル」の絵（lbVehicles）。毎回ちがう乗り物が行き交う（MITSUさん 11-16） =====
// lbVehicles が無いとき（ゲーム以外）は、今までのブロックの乗り物のまま。
// 絵は横から見た絵なので、島の道の向きに合わせて斜めにして（skew）道・水・空にのせる。
// 1台ごとに3種類の絵を用意して、1周ごとに入れかえる（同じ乗り物ばかりにならない）。写真は seed で同じ絵を再現する。
const MB_RVBB={"car:kei":[62,48,178,125],"car:keitruck":[59,56,181,125],"car:compact":[48,60,192,125],"car:sedan":[30,53,211,125],"car:jtaxi":[29,50,212,125],"car:wagon":[27,60,213,125],"car:minivan":[30,46,211,125],"car:suv":[35,47,205,125],"car:sports":[27,73,213,125],"car:open":[35,68,205,125],"car:ev":[31,63,209,125],"car:robo":[42,44,198,125],"car:city":[70,58,170,125],"car:classic":[38,62,202,125],"car:fullpick":[17,46,223,125],"car:crewpick":[13,48,227,125],"car:fullsuv":[17,41,223,125],"car:muscle":[24,69,216,125],"car:fifties":[17,67,223,125],"car:woodie":[25,57,215,125],"car:limo":[-1,64,241,125],"car:rv":[8,28,232,125],"car:jeep":[34,46,194,125],"car:taxi":[29,53,212,125],"car:hotrod":[41,64,199,125],"plane:cessna":[56,25,187,92],"plane:bi":[61,22,182,90],"plane:sea":[57,26,186,94],"plane:boat":[13,19,223,111],"plane:turbo":[18,23,216,95],"plane:biz":[34,28,201,100],"plane:rj":[23,26,216,103],"plane:narrow":[13,17,226,109],"plane:wide":[5,7,234,119],"plane:jumbo":[4,7,235,119],"plane:a380":[3,-7,236,131],"plane:stealth":[9,32,218,98],"plane:twinf":[9,33,218,97],"plane:singlef":[9,29,226,97],"plane:acro":[-72,29,205,94],"plane:cargo":[16,14,223,99],"plane:tilt":[16,24,220,106],"heli:r2":[42,42,204,90],"heli:single":[35,41,211,91],"heli:twin":[28,39,219,97],"heli:tandem":[-11,28,259,96],"heli:drone":[34,38,206,108],"moto:scooter":[75,43,165,124],"moto:cub":[73,39,168,124],"moto:naked":[67,37,173,124],"moto:ss":[67,40,173,124],"moto:cruiser":[62,47,178,124],"moto:off":[66,31,174,124],"moto:adv":[62,33,174,124],"moto:tour":[60,37,175,124],"moto:sidecar":[67,37,173,124],"moto:classic":[67,37,173,124],"bike:city":[72,37,168,119],"bike:road":[73,35,167,119],"bike:mtb":[73,35,167,119],"bike:cross":[73,35,167,119],"bike:fold":[84,35,156,120],"bike:bmx":[83,41,157,119],"bike:ebike":[72,37,168,119],"bike:kids":[82,45,154,120],"bike:tandem":[55,37,185,119],"bike:fat":[74,37,166,118],"tri:kid":[83,50,164,119],"tri:adult":[59,37,168,119],"tri:scoot3":[75,43,169,124],"tri:trikeM":[56,36,179,120],"tri:auto":[58,54,182,120],"tri:tuk":[58,39,173,120],"tri:rick":[60,25,182,119],"boat:row":[64,53,174,123],"boat:canoe":[60,57,180,110],"boat:kayak":[58,55,186,110],"boat:swan":[70,28,200,110],"boat:motor":[56,47,188,125],"boat:jet":[78,42,173,106],"boat:rubber":[54,49,174,104],"boat:bass":[52,48,190,119],"boat:pontoon":[46,38,186,104],"ship:ferry":[12,0,222,130],"ship:sight":[26,50,206,125],"ship:yakata":[26,52,212,121],"ship:fish":[36,14,198,127],"ship:paddle":[10,6,208,123],"ship:cruise":[0,-28,228,130],"ship:tall":[22,-20,226,127],"ship:foil":[44,39,204,111],"ship:tug":[42,36,196,129],"ship:subtour":[42,68,204,117],"ship:dd":[8,0,226,127],"ship:cv":[4,13,228,131],"ship:sub":[14,43,226,119],"yacht:dinghy":[66,4,172,119],"yacht:cruiser":[42,-22,200,125],"yacht:cat":[42,-22,198,123],"yacht:ketch":[30,-18,216,127],"yacht:motor":[16,16,220,125]};
const MB_RVP={
  car:['kei','compact','sedan','wagon','minivan','suv','sports','open','ev','robo','city','classic','jeep','muscle','fifties','woodie','hotrod','fullsuv','crewpick','keitruck'],
  two:['moto:scooter','moto:cub','moto:naked','moto:ss','moto:cruiser','moto:off','moto:adv','moto:tour','moto:sidecar','moto:classic','bike:city','bike:road','bike:mtb','bike:cross','bike:ebike','bike:tandem','bike:fat','tri:tuk','tri:auto','tri:trikeM','tri:rick','tri:scoot3'],
  sky:['cessna','bi','sea','boat','turbo','biz','rj','narrow','wide','jumbo','a380','cargo','tilt'],
  rw:['turbo','rj','narrow','wide','jumbo','a380','biz','cargo'],
  heli:['r2','single','twin','tandem','drone'],
  small:['boat:motor','boat:jet','boat:bass','boat:pontoon','boat:rubber','boat:swan','yacht:motor','yacht:dinghy','boat:canoe'],
  big:['ship:ferry','ship:sight','ship:fish','ship:paddle','ship:cruise','ship:tall','ship:foil','ship:tug','yacht:motor'],
  tour:['ship:sight','ship:paddle','ship:foil','ship:subtour','ship:ferry'],
  yacht:['yacht:cruiser','yacht:cat','yacht:ketch','yacht:dinghy','yacht:motor'],
  yakata:['ship:yakata'] };
let MB_RVR=Math.random;
function mbRVSeed(n){ if(n==null||!isFinite(n)){ MB_RVR=Math.random; return; } let a=(n|0)||1; MB_RVR=()=>{ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
function mbRVOk(){ try{ return typeof window!=='undefined'&&!!window.lbVehicles&&typeof window.lbVehicles.g==='function'; }catch(e){ return false; } }
function mbRVPick(a){ return a[(MB_RVR()*a.length)|0]; }
// 種類の名前 'cat:type' または type だけ（cat を足す）→ 絵
let MB_RVN=0;
function mbRVG(S,ct,cat0,col,o){ const k=ct.includes(':')?ct:cat0+':'+ct, [cat,type]=k.split(':'); let g=''; try{ g=window.lbVehicles.g(cat,type,col??((MB_RVR()*10)|0),Object.assign({ people:1, seed:(MB_RVR()*1e9)|0 },o||{}))||''; }catch(e){} const b=MB_RVBB[k]||[20,20,220,120];
  if(!g) return { g:'', b, cat }; const id='mbrv'+(++MB_RVN).toString(36); (S._rvd||(S._rvd=[])).push(`<g id="${id}"${S.night?' style="filter:brightness(.6) saturate(.85)"':''}>${g}</g>`); return { g:`<use href="#${id}"/>`, b, cat, type }; }
// 同じ画面の中では、何種類かの絵を作っておいて使いまわす（ファイルを軽くする）
function mbRVPool(S,key,n,mk){ const P=S._rvp||(S._rvp={}); const a=P[key]||(P[key]=[]); if(a.length<n){ const v=mk(); a.push(v); return v; } return a[(MB_RVR()*a.length)|0]; }
// ---- 夜のあかり（MITSUさん 11-16）：夜はライト・窓の明かり・点滅灯。夕方はライトだけ。絵の座標（右向き・横240×縦140）で描く ----
function mbRVLit(S,v){ const ev=MB_TOD==='evening', nt=!!S.night; if(!nt&&!ev) return ''; const [x0,y0,x1,y1]=v.b, w=x1-x0, F=n=>n.toFixed(1); let s='';
  // 光のふち（ぼんやり光る）
  const glow=(x,y,r,c,op)=>`<circle cx="${F(x)}" cy="${F(y)}" r="${F(r*2.2)}" fill="${c}" opacity="${(op*.35).toFixed(2)}"/><circle cx="${F(x)}" cy="${F(y)}" r="${F(r)}" fill="${c}"/>`;
  const blink=(x,y,r,c)=>`<g class="mb-blink">${glow(x,y,r,c,1)}</g>`;
  const cone=(x,y,len,sp,op)=>`<path d="M${F(x)} ${F(y-sp*.25)} L${F(x+len)} ${F(y-sp)} L${F(x+len)} ${F(y+sp*1.2)} L${F(x)} ${F(y+sp*.25)} Z" fill="#FFF3B0" opacity="${op}"/>`;
  const row=(xa,xb,y,st,sz,op)=>{ let t=''; for(let x=xa;x<=xb;x+=st) t+=`<rect x="${F(x)}" y="${F(y-sz/2)}" width="${F(sz*.8)}" height="${F(sz)}" rx="2" fill="#FFE08A" opacity="${op}"/>`; return t; };
  if(v.cat==='car'||v.cat==='moto'||v.cat==='bike'||v.cat==='tri'){ const h=120-y0, hy=120-h*(v.cat==='car'?.38:.55);
    if(nt&&(v.cat==='car'||v.type==='auto'||v.type==='tuk')) s+=`<rect x="${F(x0+w*.24)}" y="${F(y0+h*.08)}" width="${F(w*.52)}" height="${F(h*.34)}" rx="8" fill="#FFE08A" opacity=".55"/>`;
    s+=cone(x1-6,hy,150,26,nt?.42:.25)+glow(x1-6,hy,v.cat==='bike'?7:10,'#FFF8D0',1);
    if(v.cat!=='bike') s+=glow(x0+5,hy,8,'#FF3B3B',1); return s; }
  if(v.cat==='plane'){ const cy=66; if(nt) s+=w>120?row(x0+w*.22,x0+w*.8,cy-2,13,8,.95):`<rect x="${F(x1-w*.45)}" y="${F(cy-12)}" width="${F(w*.22)}" height="12" rx="4" fill="#FFE08A" opacity=".8"/>`;
    s+=cone(x1-4,cy+4,110,16,nt?.35:.2)+blink(x0+8,y0+8,6,'#FF3B3B')+glow(x0+w*.45,cy+6,5,'#7CFF8A',1)+blink(x1-6,cy,5,'#FFFFFF'); return s; }
  if(v.cat==='heli'){ const cy=(y0+y1)/2; s+=`<path d="M${F(x1-18)} ${F(cy+10)} L${F(x1+70)} ${F(y1+120)} L${F(x1-80)} ${F(y1+120)} Z" fill="#FFF3B0" opacity="${nt?.3:.15}"/>`;
    if(nt) s+=`<circle cx="${F(x1-26)}" cy="${F(cy-2)}" r="13" fill="#FFE08A" opacity=".6"/>`; s+=blink((x0+x1)/2,y0+4,7,'#FF3B3B')+blink(x0+6,cy,5,'#FFFFFF'); return s; }
  // 船・ボート・ヨット：窓の明かり・マストの灯・左右の灯
  const big=w>130; if(nt&&big) s+=row(x0+w*.16,x0+w*.84,100-(100-y0)*.28,15,9,.95)+row(x0+w*.3,x0+w*.7,100-(100-y0)*.52,15,9,.8);
  else if(nt&&(v.cat!=='boat'||v.type==='motor'||v.type==='pontoon')) s+=`<rect x="${F(x0+w*.32)}" y="${F(100-(100-y0)*.45)}" width="${F(w*.36)}" height="12" rx="4" fill="#FFE08A" opacity=".8"/>`;
  s+=glow((x0+x1)/2,y0+6,6,'#FFFFFF',1)+glow(x1-8,94,6,'#7CFF8A',1)+glow(x0+8,94,6,'#FF3B3B',1); return s; }
// 絵を島の上に置く：(ax,ay,az) に絵の (sx,sy) を合わせる。f=1 で +x（右下）向き、-1 で -x（左上）向き。q は横の長さ（旋回中は細く）
function mbRVPut(S,v,ax,ay,az,k,f,sy,q){ if(!v.g) return ''; const p=S.p(ax,ay,az), s=k*MB_A, h=q??1, sx=(v.b[0]+v.b[2])/2;
  return `<g transform="translate(${F1(p[0])} ${F1(p[1])}) matrix(${(f*s*h).toFixed(4)} ${(f*s*h/2).toFixed(4)} 0 ${s.toFixed(4)} 0 0) translate(${F1(-sx)} ${F1(-(sy??v.b[3]))})">${v.g}${mbRVLit(S,v)}</g>`; }
// いくつかの絵を、1周（dur）ごとに順番に見せる
function mbRVCycle(list,dur,delay){ list=list.filter(Boolean); const n=list.length; if(n<2) return list[0]||''; const T=dur*n, kt=list.map((_,j)=>(j/n).toFixed(4)).join(';');
  return list.map((s,i)=>`<g opacity="${i?0:1}"><animate attributeName="opacity" calcMode="discrete" values="${list.map((_,j)=>j===i?1:0).join(';')}" keyTimes="${kt}" dur="${F1(T)}s" begin="-${F1(delay)}s" repeatCount="indefinite"/>${s}</g>`).join(''); }

// ---- 道：車（タクシーはその街の色のまま）。バス・トラックは今までのブロック ----
const MB_RV_K=.0095;
function mbRVRoad(S,t,c,dir,zb,dur,delay){ if(!['car','taxi','cab','police'].includes(t)) return mbCarDrawX(S,t,c,dir,zb);
  const vs=[0,1,2].map(()=>t==='taxi'?mbRVPool(S,'taxi'+c,2,()=>mbRVG(S,c==='#F2C94C'?'taxi':'jtaxi','car',c)):t==='cab'?mbRVPool(S,'cab',1,()=>mbRVG(S,'classic','car','#2B2B2B')):t==='police'?mbRVPool(S,'pol',1,()=>mbRVG(S,'sedan','car','#FFFFFF')):mbRVPool(S,'car',10,()=>mbRVG(S,mbRVPick(MB_RVP.car),'car')));
  return (x,y)=>{ const ax=x-dir*.75; grpPost(S,mbRVCycle((dur?vs:vs.slice(0,1)).map(v=>mbRVPut(S,v,ax,y,zb||0,MB_RV_K,dir,120)),dur,delay)); }; }
function mbRVTwo(S,dir,zb,dur,delay){ const vs=[0,1,2].map(()=>mbRVPool(S,'two',6,()=>mbRVG(S,mbRVPick(MB_RVP.two))));
  return (x,y)=>{ grpPost(S,mbRVCycle(vs.map(v=>mbRVPut(S,v,x-dir*.4,y,zb||0,MB_RV_K,dir,120)),dur,delay)); }; }
// 橋の上など、mbCarDraw を直接使う車も新しい絵に
const _mbCarDraw0=mbCarDraw; mbCarDraw=function(S,type,col,dir,zb){ if(!mbRVOk()||!['car','taxi','cab','police'].includes(type)) return _mbCarDraw0.apply(this,arguments); return mbRVRoad(S,type,col,dir,zb,0,0); };
const _mbTr0=mbTraffic;
mbTraffic=function(S,laneY,x0,x1,dir,n,types,r,o){ if(!mbRVOk()) return _mbTr0.apply(this,arguments); o=o||{}; const L=x1-x0;
  for(let i=0;i<n;i++){ const t=types[(r()*types.length)|0]; const c=t==='taxi'?(o.taxi||'#F2C94C'):t==='cab'?'#2B2B2B':t==='dbus'?'#D8343A':t==='bus'?(o.bus||'#4E8FD9'):(o.cols?o.cols[(r()*o.cols.length)|0]:MB_CARC[(r()*MB_CARC.length)|0]);
    const K=o.noStop?{ keys:[[0,0],[1,1]] }:mbCarKeys(S,x0,x1,dir,r); const sp=o.speed||(1.3+r()*.5), dl=(i+r()*.4)/n, dur=L/sp*(K.durK||1);
    mbMove(S,laneY,x0,x1,dir,sp,dl,mbRVRoad(S,t,c,dir,o.z,dur,dl*dur),{ keys:K.keys, spl:K.spl, durK:K.durK }); }
  // バイク・自転車・三輪車も1台、いっしょに走る
  if(L>8){ const sp=.9+MB_RVR()*.4, dl=MB_RVR(), dur=L/sp; mbMove(S,laneY+dir*.12,x0,x1,dir,sp,dl,mbRVTwo(S,dir,o.z,dur,dl*dur)); } };

// ---- 水：船・ボート・ヨット（コンテナ船は今までのブロック） ----
const _mbBoat0=mbBoat;
mbBoat=function(S,laneY,x0,x1,dir,kind,col,r,o){ if(!mbRVOk()||!MB_RVP[kind==='ferry'?'big':kind]) return _mbBoat0.apply(this,arguments); o=o||{};
  const pool=MB_RVP[kind==='ferry'?'big':kind], sp=o.speed||.6, dl=o.delay??r(), dur=(x1-x0)/sp, k=kind==='small'?.015:kind==='yacht'?.015:.016;
  const vs=[0,1,2].map(()=>mbRVPool(S,'w'+kind,5,()=>mbRVG(S,mbRVPick(pool),'ship')));
  mbMove(S,laneY,x0,x1,dir,sp,dl,(x,y)=>{ const ax=x-dir*1.1;
    grpPost(S,mbRVCycle(vs.map(v=>mbRVPut(S,v,ax,y,-.28,k,dir,100)),dur,dl*dur));
    const tail=ax-dir*1.3; const a=S.p(tail,y-.45,-.3), m=S.p(tail-dir*2.4,y,-.3), b=S.p(tail,y+.45,-.3), m1=S.p(tail-dir*1.4,y-.55,-.3), m2=S.p(tail-dir*1.4,y+.55,-.3);
    grpPost(S,`<g class="mb-wake" fill="none" stroke="#FFFFFF" stroke-linecap="round" opacity=".8"><path d="M${F1(a[0])} ${F1(a[1])} Q${F1(m1[0])} ${F1(m1[1])} ${F1(m[0])} ${F1(m[1]-3)}" stroke-width="2"/><path d="M${F1(b[0])} ${F1(b[1])} Q${F1(m2[0])} ${F1(m2[1])} ${F1(m[0])} ${F1(m[1]+3)}" stroke-width="2"/></g>`);
  },{ cls:'mb-boat', inner:'mb-bobi', keys:[[0,0],[.5,.47],[1,1]], spl:['.2 0 .8 1','.2 0 .8 1'] }); };

// ---- 空：飛行機・ヘリ（MITSUさん 11-16「旋回がおかしい」→ Uターンをやめる） ----
// 機体はいつも進む向きを向いたまま、島の斜めの向き（道と同じ向き）に空をまっすぐ横切る。ゆっくり上昇・下降するだけ。
// ヘリは「来る → ゆっくり止まる → ホバリング → 同じ向きへ去る」。1画面に飛行機2機・ヘリ2機まで、時間をずらすのは今までどおり。
// MITSUさん 11-16 夜「飛行機もヘリも元に戻して」→ 空の乗り物は公開中のブロックの飛行機・ヘリ（動きも公開中のまま）にもどす
const MB_RV_AIR=false;
const MB_RV_KP=.02, MB_RV_KH=.018;
// 道すじ：4つの向き（右下・左上・左下・右上）。fx,fy は絵の向き（右=1/左=-1、下り=1/上り=-1）
function mbRVRoute(heli){ const r=MB_RVR, side=r()<.5, back=r()<.5, off=(r()-.5)*120, lo=heli?150+r()*60:0;
  // side=true：左の空を「右上 ↔ 左下」、false：右の空を「右下 ↔ 左上」
  let a,b,fx,fy; if(side){ a=[-90,300+off+lo]; b=[a[0]+720,a[1]-360]; fx=1; fy=-1; } else { a=[400+off,-60+lo]; b=[a[0]+720,a[1]+360]; fx=1; fy=1; }
  if(back){ const t=a; a=b; b=t; fx=-fx; fy=-fy; } return { a, b, fx, fy }; }
function mbRVPx(S,v,k,fx,fy,sy){ if(!v.g) return ''; const s=k*MB_A, sx=(v.b[0]+v.b[2])/2; return `<g transform="matrix(${(fx*s).toFixed(4)} ${(fy*s/2).toFixed(4)} 0 ${s.toFixed(4)} 0 0) translate(${F1(-sx)} ${F1(-sy)})">${v.g}${mbRVLit(S,v)}</g>`; }
function mbRVFly(S,vs,k,dur,w0,w1,heli){ const R=mbRVRoute(heli), [a,b]=[R.a,R.b], L=(x,y)=>`${F1(x)} ${F1(y)}`, lerp=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  const climb=heli?0:(MB_RVR()-.5)*50; const P=t=>{ const q=lerp(t); return [q[0],q[1]-climb*Math.sin(Math.PI*t)]; };
  let kt=[], vals=[], spl=[]; const add=(t,p,sp)=>{ if(kt.length&&t<=kt[kt.length-1]+1e-4) return; if(kt.length) spl.push(sp||'0 0 1 1'); kt.push(t); vals.push(L(p[0],p[1])); };
  add(0,P(0)); add(w0,P(0));
  if(heli){ const d=w1-w0, m=.42+MB_RVR()*.16; add(w0+d*.38,P(m),'.2 .6 .4 1'); add(w0+d*.66,[P(m)[0]+R.fx*6,P(m)[1]+R.fy*3],'.4 0 .6 1'); add(w1,P(1),'.6 0 .9 .5'); }
  else { for(const t of [.25,.5,.75]) add(w0+(w1-w0)*t,P(t)); add(w1,P(1)); }
  add(1,P(1));
  const vis=w0>0?{ v:'0;1;0', t:`0;${w0.toFixed(4)};${w1.toFixed(4)}` }:{ v:'1;0', t:`0;${w1.toFixed(4)}` };
  const anim=`<animateTransform attributeName="transform" type="translate" values="${vals.join(';')}" keyTimes="${kt.map(t=>t.toFixed(4)).join(';')}" calcMode="spline" keySplines="${spl.join(';')}" dur="${F1(dur)}s" repeatCount="indefinite"/><animate attributeName="opacity" calcMode="discrete" values="${vis.v}" keyTimes="${vis.t}" dur="${F1(dur)}s" repeatCount="indefinite"/>`;
  const sy=v=>(v.b[1]+v.b[3])/2;
  S.group(9e6,0,()=>grpPost(S,mbRVCycle(vs.map(v=>mbRVPx(S,v,k,R.fx,R.fy,sy(v))),dur,0)),{ anim, cls:'mb-sky', pre:heli?'<g class="mb-hover">':'', post:heli?'</g>':'' }); }
const _mbPlane0=mbPlane;
mbPlane=function(S,y,z,x0,x1,dir,col,o){ if(!MB_RV_AIR||!mbRVOk()) return _mbPlane0.apply(this,arguments); o=o||{}; const sl=mbAirSlot(S); if(!sl) return;
  const vs=o.rv?[mbRVG(S,o.rv,'plane',o.rvc)]:[0,1,2,3].map(()=>mbRVG(S,mbRVPick(MB_RVP.sky),'plane'));
  mbRVFly(S,vs,MB_RV_KP,sl.dur,sl.w0,sl.w1,false); };
const _mbRunway0=mbRunway;
mbRunway=function(S,laneY,x0,x1,col,o){ if(!MB_RV_AIR||!mbRVOk()) return _mbRunway0.apply(this,arguments); o=o||{}; const A=MB_A, L=x1-x0, dur=MB_RW_D; (S._air||(S._air={ rw:false, n:0 })).rw=true;
  const K=[[0,-1.6,30],[.18,.42,0],[.27,.85,0],[.40,.85,0],[.41,.85,0],[.42,0,0],[.62,0,0],[.80,.55,0],[1,2.6,30]];
  const spl=['.3 .2 .7 1','.1 .5 .4 1','0 0 1 1','0 0 1 1','0 0 1 1','0 0 1 1','.55 0 1 1','.2 .1 .6 1'];
  const vals=K.map(k=>`${F1(L*A*k[1])} ${F1(L*A/2*k[1]-k[2]*A)}`).join(';'), kt=K.map(k=>k[0]).join(';');
  const anim=`<animateTransform attributeName="transform" type="translate" values="${vals}" keyTimes="${kt}" calcMode="spline" keySplines="${spl.join(';')}" dur="${dur}s" repeatCount="indefinite"/>`
    +`<animate attributeName="opacity" values="1;1;0;0;1;1" keyTimes="0;.395;.405;.425;.435;1" dur="${dur}s" repeatCount="indefinite"/>`;
  const vs=[0,1,2].map(()=>mbRVG(S,mbRVPick(MB_RVP.rw),'plane',null,{ gear:true }));
  S.group(9e6,0,()=>grpPost(S,mbRVCycle(vs.map(v=>mbRVPut(S,v,x0-1.6,laneY,0,MB_RV_KP,1,v.b[3])),dur,0)),{ anim }); };
const _mbHeli0=mbHeli;
mbHeli=function(S,y,z,x0,x1,dir,col,o){ if(!MB_RV_AIR||!mbRVOk()) return _mbHeli0.apply(this,arguments); o=o||{}; const A=S._air||(S._air={ rw:false, n:0 }); A.h=A.h||0; if(A.h>=2) return; const i=A.h++;
  const vs=o.rv?[mbRVG(S,o.rv,'heli',o.rvc)]:[0,1,2].map(()=>mbRVG(S,mbRVPick(MB_RVP.heli),'heli'));
  mbRVFly(S,vs,MB_RV_KH,MB_HELI_D,i?.5:.02,i?.96:.46,true); };
// 作った絵は、その画面の <defs> にまとめて入れる
const _mbEndRV=mbEnd; mbEnd=function(S){ const out=_mbEndRV.apply(this,arguments); if(!S._rvd||!S._rvd.length||typeof out!=='string') return out; const d=`<defs>${S._rvd.join('')}</defs>`; S._rvd=[]; return out.replace(/<svg\b[^>]*>/,m=>m+d); };
// ===== 街ブラ：Higher Self がレンタル中の乗り物を、街の中でも走らせる（MITSUさん 11-16） =====
// rental.js の lbVehicles.rented() があるときだけ。同じ種類・同じ色の、ブロックの乗り物で走る。目印に🔑。
// 道・水路は、その街の車や船が走っている車線をおぼえておいて使う。空は「飛行機は2機まで」「ヘリは2機まで」の決まりの中で飛ぶ。
(function(){
  const _tr=mbTraffic; mbTraffic=function(S,laneY,x0,x1,dir){ (S._roads||(S._roads=[])).push({ y:laneY, x0, x1, dir }); return _tr.apply(this,arguments); };
  const _bt=mbBoat; mbBoat=function(S,laneY,x0,x1,dir){ (S._waters||(S._waters=[])).push({ y:laneY, x0, x1, dir }); return _bt.apply(this,arguments); };
  const _end=mbEnd; mbEnd=function(S){ try{ mbRentAdd(S); }catch(e){ try{ console.warn('[街ブラ] レンタル',e); }catch(_){} } return _end.apply(this,arguments); };
})();
function mbRented(){ try{ const V=typeof window!=='undefined'&&window.lbVehicles; if(!V||typeof V.rented!=='function') return []; const a=V.rented(); return Array.isArray(a)?a.slice(0,2):[]; }catch(e){ return []; } }
function mbKeyMark(S,x,y,z){ const p=S.p(x,y,z); grpPost(S,`<g transform="translate(${F1(p[0])} ${F1(p[1])})"><circle r="9" fill="#FFFFFF" stroke="#F2C94C" stroke-width="2"/><text y="4" text-anchor="middle" font-size="11">🔑</text></g>`); }
function mbKeyMove(S,y,x0,x1,dir,sp,dl,fx,z,o){ mbMove(S,y,x0,x1,dir,sp,dl,(x,yy)=>mbKeyMark(S,fx(x),yy,z),Object.assign({ band:9e6 },o||{})); }
function mbRentAdd(S){ const list=mbRented(); if(!list.length) return; const front=a=>(a||[]).slice().sort((p,q)=>q.y-p.y); const roads=front(S._roads), waters=front(S._waters);
  list.forEach((v,i)=>{ const col=v.hex||'#E8504A';
    if(typeof mbRVOk==='function'&&mbRVOk()&&v.type){ const rv=v.cat+':'+v.type;
      if(v.cat==='plane'){ mbPlane(S,0,0,0,0,1,col,{ rv, rvc:v.col }); return; } if(v.cat==='heli'){ mbHeli(S,0,0,0,0,1,col,{ rv, rvc:v.col }); return; }
      const wat=v.cat==='boat'||v.cat==='ship'||v.cat==='yacht', ln=wat?waters[0]:roads[Math.min(i,roads.length-1)]; if(!ln) return; const dir=wat?-ln.dir:ln.dir, sp=wat?.7:(v.cat==='car'||v.cat==='moto'?1.4:.8), dl=.15+i*.45;
      const g=mbRVG(S,rv,v.cat,v.col), k=wat?.015:MB_RV_K; mbMove(S,ln.y,ln.x0,ln.x1,dir,sp,dl,(x,y)=>grpPost(S,mbRVPut(S,g,x-dir*.8,y,wat?-.28:0,k,dir,wat?100:120)),wat?{ cls:'mb-boat', inner:'mb-bobi' }:{});
      mbKeyMove(S,ln.y,ln.x0,ln.x1,dir,sp,dl,x=>x-dir*.8,wat?2:1.6); return; }
    if(v.cat==='plane'){ mbPlane(S,0,0,0,0,1,col,{ tail:col }); return; }
    if(v.cat==='heli'){ mbHeli(S,0,0,0,0,1,col); return; }
    if(v.cat==='boat'||v.cat==='ship'||v.cat==='yacht'){ const w=waters[0]; if(!w) return; const kind=v.cat==='ship'?'ferry':v.cat==='yacht'?'yacht':'small';
      mbMove(S,w.y,w.x0,w.x1,-w.dir,.7,.3+i*.4,(x,y)=>{ const L=kind==='ferry'?3:1.8, bx=-w.dir>0?x-L:x; S.box(bx,y-.45,-.35,L,.9,.45,col); S.box(bx,y-.46,-.05,L,.92,.06,mbShade(col,1.25));
        if(kind==='ferry'){ S.box(bx+.4,y-.35,.1,L-.8,.7,.5,'#FFFFFF'); } else if(kind==='yacht'){ S.box(bx+L/2-.04,y-.04,.05,.08,.08,1.6,'#EDEDED'); S.box(bx+L/2+.06,y-.03,.3,.7,.04,1.2,'#FFFFFF'); } else { S.box(bx+.4,y-.3,.05,.8,.6,.35,'#FFFFFF'); }
        }); mbKeyMove(S,w.y,w.x0,w.x1,-w.dir,.7,.3+i*.4,x=>{ const L=kind==='ferry'?3:1.8; return (-w.dir>0?x-L:x)+L/2; },kind==='yacht'?2.2:1.4); return; }
    // 道を走る：車・バイク・自転車・三輪車
    const rd=roads[Math.min(i,roads.length-1)]; if(!rd) return; const dir=rd.dir;
    if(v.cat==='car'){ const d=mbCarDrawX(S,'car',col,dir); mbMove(S,rd.y,rd.x0,rd.x1,dir,1.4,.15+i*.45,d); mbKeyMove(S,rd.y,rd.x0,rd.x1,dir,1.4,.15+i*.45,x=>dir>0?x-.6:x+.6,1.2); return; }
    mbMove(S,rd.y,rd.x0,rd.x1,dir,v.cat==='moto'?1.6:.7,.15+i*.45,(x,y)=>{ const L=v.cat==='tri'?.7:.9, bx=dir>0?x-L:x;
      S.box(bx,y-.05,0,.22,.1,.22,'#2B2B2B'); S.box(bx+L-.22,y-.05,0,.22,.1,.22,'#2B2B2B'); if(v.cat==='tri') S.box(bx,y+.15,0,.2,.1,.2,'#2B2B2B');
      S.box(bx+.1,y-.06,.18,L-.2,.12,v.cat==='moto'?.22:.08,col); S.box(bx+L/2-.12,y-.1,.3,.24,.2,.45,'#4E8FD9'); S.box(bx+L/2-.1,y-.08,.75,.2,.16,.2,'#F2C9A0');
      },{ cls:'mb-walk', inner:'mb-step' }); mbKeyMove(S,rd.y,rd.x0,rd.x1,dir,v.cat==='moto'?1.6:.7,.15+i*.45,x=>{ const L=v.cat==='tri'?.7:.9; return (dir>0?x-L:x)+L/2; },1.5); }); }
// ===== 街ブラ：街ごとの3枚 =====
const XA=MB_X0, XB=MB_X0+MB_NX, YA=MB_Y0, YB=MB_Y0+MB_NY;
// 共通：ビル街ブロック
function mbDowntown(S,r,x0,y0,x1,y1,o){ const cols=o.cols, hmin=o.h[0], hmax=o.h[1];
  mbFill(r,x0,y0,x1,y1,o.lot||[2,3],(x,y,w,d)=>{ if(o.skip&&o.skip(x,y,w,d)) return; if(r()<(o.tree||0)){ mbTree(S,x+w/2-.2,y+d/2-.2,o.treeKind||'round',{ s:.8 }); return; }
    const h=hmin+r()*(hmax-hmin)*(o.bias?o.bias(x,y):1); const c=cols[(r()*cols.length)|0]; const st=o.style||['grid','band','vert'][(r()*3)|0];
    const roofs=o.roofs||['flat','antenna','heli','step','flat']; mbTower(S,x+.2,y+.2,w-.4,d-.4,Math.max(1.2,h),c,{ style:st, roof:roofs[(r()*roofs.length)|0], wc:o.wc, rnd:1, gap:o.gap, fz:o.fz, vsign:o.vsign }); }); }
// 低い家並み
function mbHouses(S,r,x0,y0,x1,y1,o){ o=o||{}; mbFill(r,x0,y0,x1,y1,o.lot||[2,2],(x,y,w,d)=>{ if(r()<(o.tree||.15)){ mbTree(S,x+w/2-.2,y+d/2-.2,o.treeKind||'round',{ s:.7, snow:o.snow }); return; }
  const c=(o.cols||['#F4E3C3','#F7F1E8','#E9D6C0','#DCE6EE'])[(r()*(o.cols||[1,2,3,4]).length)|0], rf=(o.roofs||['#E07A6B','#5B6E9E','#7A8A6E','#8C5A44'])[(r()*(o.roofs||[1,2,3,4]).length)|0];
  if(o.oki) mbOkiHouse(S,x+.25,y+.25,w-.5,d-.5); else mbHouse(S,x+.3,y+.3,w-.6,d-.6,1+r()*(o.hmax||1.2),c,o.snow?'#F7FAFC':rf,{ flat:o.flat&&r()<.6 }); }); }
// 風車（x 一定の面で羽が回る）
function mbTurbine(S,x,y,h){ S.group(S.bandOf(y),x+y,()=>{ S.box(x-.15,y-.15,0,.3,.3,h,'#F4F6F8'); S.box(x-.3,y-.25,h,.7,.5,.4,'#F4F6F8');
  let bl=''; for(let i=0;i<3;i++) bl+=`<rect x="-.12" y="0" width=".24" height="3.6" rx=".1" fill="#FFFFFF" stroke="#C9CED4" stroke-width=".04" transform="rotate(${i*120})"/>`;
  grpPost(S,mbFaceSVG(S,'r',x+.42,y,h+.2,`<g><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="5s" repeatCount="indefinite"/>${bl}</g><circle r=".22" fill="#C9CED4"/>`)); },{ cls:'mb-lm' }); }
// 馬車
function mbCarriage(S,laneY,x0,x1,dir,r){ mbMove(S,laneY,x0,x1,dir,.6,r(),(x,y)=>{ const hx=dir>0?x-.8:x; S.box(hx,y-.15,.3,.8,.3,.4,'#8C5A3C'); S.box(dir>0?hx+.6:hx,y-.12,.55,.25,.24,.4,'#8C5A3C'); S.box(hx+.05,y-.1,0,.12,.1,.3,'#6B4A2E'); S.box(hx+.6,y-.1,0,.12,.1,.3,'#6B4A2E');
  const cx=dir>0?x-2:x+.8; S.box(cx,y-.35,.2,1.2,.7,.7,'#2B2B2B'); S.box(cx+.1,y-.3,.9,1,.6,.12,'#8E1F2B'); S.box(cx+.1,y-.4,0,.2,.08,.3,'#C9A15A'); S.box(cx+.9,y-.4,0,.2,.08,.3,'#C9A15A'); }); }
// サーファー
function mbSurfer(S,laneY,x0,x1,dir,r){ mbMove(S,laneY,x0,x1,dir,.9+r()*.4,r(),(x,y)=>{ S.box(x-.6,y-.15,-.32,1.1,.3,.08,['#F2C94C','#E85D9A','#4E8FD9','#FFFFFF'][(r()*4)|0]); S.box(x-.2,y-.1,-.24,.2,.2,.35,'#2B2B2B'); S.box(x-.22,y-.12,.1,.24,.24,.3,'#3D7CC9'); S.box(x-.23,y-.13,.4,.26,.26,.24,'#B9825B'); },{ cls:'mb-bob' }); }
// 発射台
function mbLaunchPad(S,x,y,o){ o=o||{}; S.box(x-2,y-2,0,4,4,.3,'#B9B4AA'); mbLattice(S,x+1.6,y,{ n:8, base:1.1, top:.9, hs:1.1, cols:['#8C949E','#E8504A'], ant:1, pow:1 }); S.box(x+.6,y-.15,4,1,.3,.2,'#8C949E'); S.box(x+.6,y-.15,6.5,1,.3,.2,'#8C949E');
  if(!o.empty) S.group(S.bandOf(y),x+y,()=>mbRocketBody(S,x,y,.3,2.2)); }

const MB_CITIES=[
// ------------------------------------------------ 東京
{ id:'tokyo', name:'東京', area:'日本', views:[
 { t:'新宿の高層ビル街', d:'空にとどくビルの間を、電車と車が走ります。', f:()=>{ const L=[[-7,2],[-4,1],[4,2]]; const { S,I,r }=mbStart({ seed:11, lanes:L });
   mbXRoad(S,I,-7); I.set(XA,-4,MB_NX,1,'t'); mbXRoad(S,I,4); mbYRoad(S,I,-3,-11,-7); mbYRoad(S,I,-3,-3,4); mbYRoad(S,I,6,-11,-7); mbYRoad(S,I,6,-3,4); mbYRoad(S,I,-3,6,11); mbYRoad(S,I,6,6,11);
   I.set(XA,-5,MB_NX,1,'s'); I.set(XA,-3,MB_NX,1,'s'); I.set(XA,6,MB_NX,5,'s');
   for(let x=XA+1;x<XB;x+=3) S.box(x,-3.75,0,.4,.5,1.1,'#B9BEC6'); S.box(XA,-4,MB_NX,1,1.1,.18,'#9AA0A8',null,{ band:S.laneBand(-3.5)-.1 });
   const cols=['#9FB8D6','#B9C6D6','#7F98B8','#C9D3DF','#A7B5C4','#D7DDE6','#8DA6C6'];
   [[XA,YA,-3,-7],[-1,YA,6,-7],[8,YA,13,-7]].forEach(([a,b,c,d])=>mbDowntown(S,r,a,b,c,d,{ cols, h:[7,15], roofs:['antenna','heli','step','flat','spire'], vsign:1 }));
   [[XA,-2,-3,4],[-1,-2,6,4],[8,-2,13,4]].forEach(([a,b,c,d])=>mbDowntown(S,r,a,b,c,d,{ cols, h:[4,10], roofs:['heli','flat','antenna','step'], vsign:1 }));
   for(let x=XA+1;x<XB-1;x+=2.6) mbTree(S,x,8.2,'round',{ s:.8 }); mbFlowers(S,XA+1,9.5,MB_NX-2,1,20,r);
   mbTraffic(S,-6.45,XA,XB,1,4,['car','taxi','bus','car'],r); mbTraffic(S,-5.55,XA,XB,-1,4,['car','taxi','truck'],r);
   mbTraffic(S,4.55,XA,XB,1,4,['car','taxi','bus'],r); mbTraffic(S,5.45,XA,XB,-1,4,['car','truck','taxi'],r);
   mbTrain(S,-3.5,XA,XB,1,1.3,'#F4F6F8',0,4,{ band:'#6FBF73' }); mbTrain(S,-3.5,XA,XB,-1,1.3,'#F4F6F8',0,4,{ band:'#F28A2E', delay:.5 });
   for(let i=0;i<8;i++) mbWalker(S,6.5+r()*3.5,XA+1,XB-1,r()<.5?1:-1,r);
   mbHeli(S,-2,17,-30,30,1,'#E8504A',{ delay:.3 });
   return mbEnd(S,I,null,mbSky('day',{ id:'tk1', seed:2 }),'','東京・新宿の高層ビル街'); } },
 { t:'東京タワーの見える街', d:'夕やけの中に、赤と白のタワーが立っています。', f:()=>{ const { S,I,r }=mbStart({ seed:21, lanes:[[-7,2],[5,2]] });
   mbXRoad(S,I,-7); mbXRoad(S,I,5); mbYRoad(S,I,-7,-5,5); mbYRoad(S,I,6,-5,5); mbYRoad(S,I,-7,7,11); mbYRoad(S,I,6,7,11);
   I.set(-5,-5,11,10,'g'); I.set(-5,-5,11,1,'p'); I.set(-5,4,11,1,'p');
   mbLattice(S,.5,-.5,{ n:11, base:4.2, top:.5, hs:1.45, cols:['#F05A3C','#F05A3C','#FFFFFF'], decks:[4,7], deckc:'#F4F6F8', ant:3, pow:.6 });
   for(let i=0;i<10;i++){ const a=i/10*Math.PI*2; mbTree(S,.3+Math.cos(a)*4.2,-.6+Math.sin(a)*3.6,i%3?'round':'sakura',{ s:.75 }); }
   const cols=['#E9DCC8','#D7C2A8','#C9D3DF','#F2E6D6','#B8C4CF','#E6CFC0','#A9B8C9'];
   mbDowntown(S,r,XA,YA,-7,-7,{ cols, h:[3,8], vsign:1 }); mbDowntown(S,r,-5,YA,6,-7,{ cols, h:[4,9] }); mbDowntown(S,r,8,YA,XB,-7,{ cols, h:[3,8], vsign:1 });
   mbDowntown(S,r,XA,-5,-7,5,{ cols, h:[3,7], vsign:1 }); mbDowntown(S,r,8,-5,XB,5,{ cols, h:[3,7], vsign:1 });
   mbHouses(S,r,XA,7,-7,YB,{ cols:['#F4E3C3','#F7F1E8','#DCE6EE'], roofs:['#5B6E9E','#7A8A6E','#8C5A44'], flat:1, hmax:2 }); mbHouses(S,r,-5,7,6,YB,{ flat:1, hmax:2 }); mbHouses(S,r,8,7,XB,YB,{ flat:1, hmax:2 });
   mbTraffic(S,-6.45,XA,XB,1,4,['car','taxi','car','bus'],r,{ taxi:'#2B2B2B' }); mbTraffic(S,-5.55,XA,XB,-1,3,['car','truck'],r);
   mbTraffic(S,5.55,XA,XB,1,4,['car','taxi','bus'],r,{ taxi:'#4E8FD9' }); mbTraffic(S,6.45,XA,XB,-1,4,['car','car','truck'],r);
   for(let i=0;i<6;i++) mbWalker(S,-4.5+r()*.1+(i%2)*8.9,-4,5,r()<.5?1:-1,r);
   mbPlane(S,-8,20,-34,34,1,'#F4F6F8',{ tail:'#E85D75', delay:.2, speed:4 });
   return mbEnd(S,I,null,mbSky('evening',{ id:'tk2', seed:5 }),'','東京タワーと夕方の街'); } },
 { t:'浅草と川', d:'五重塔とお寺、川には屋形船。むこうに高い電波塔。', f:()=>{ const { S,I,r }=mbStart({ seed:31, lanes:[[-2.8,1],[-1.2,1],[2,2]] });
   I.set(XA,-3,MB_NX,4,'w'); mbXRoad(S,I,2); I.set(XA,4,MB_NX,7,'p'); I.set(XA,-4,MB_NX,1,'p');
   mbLattice(S,5,-8,{ n:14, base:2.6, top:.45, hs:1.5, cols:['#E9EEF4','#DDE5EE'], decks:[7,10], deckc:'#C9D3DF', ant:3, pow:.5 });
   mbHouses(S,r,XA,YA,3,-5,{ cols:['#F4E3C3','#F7F1E8','#E9D6C0'], roofs:['#5B6570','#4A5560'], hmax:1.6 }); mbHouses(S,r,7,YA,XB,-5,{ roofs:['#5B6570','#4A5560'], hmax:1.6 });
   for(let x=XA+.6;x<XB-1;x+=2.2){ mbTree(S,x,-4.6,'sakura',{ s:.7 }); mbTree(S,x+.8,1.2,'sakura',{ s:.7 }); }
   mbPagoda(S,-7,7.5,5); mbGate(S,1,4.3,3.2,{ lantern:1 });
   S.box(3,7,0,6,3.4,1.6,'#C8483C',mbWin(3,7,0,6,3.4,1.6,{ style:'vert', wc:'#F2D7A0' })); S.box(2.5,6.5,1.6,7,4.4,.5,'#4A5560'); S.box(3.2,7.2,2.1,5.6,3,.4,'#4A5560'); S.box(4,7.8,2.5,4,1.8,.3,'#4A5560');
   for(let y=5;y<10;y+=1.3){ S.box(-.6,y,0,1.2,1.1,1,'#F4EEDC',mbWin(-.6,y,0,1.2,1.1,1,{ gap:.5, wc:'#E8504A' })); S.box(-.7,y-.1,1,1.4,1.3,.25,'#C8483C'); }
   mbHouses(S,r,10,4,XB,YB,{ roofs:['#5B6570','#4A5560'] }); mbTree(S,-11,5,'round'); mbTree(S,-10,9.5,'round'); mbTree(S,-3.5,9.6,'sakura');
   mbBoat(S,-2.3,XA,XB,1,'yakata','#8C5A3C',r,{ speed:.5 }); mbBoat(S,-.7,XA,XB,-1,'tour','#F4F6F8',r,{ speed:.7, roof:'#4E8FD9' });
   mbTraffic(S,2.55,XA,XB,1,3,['car','taxi'],r); mbTraffic(S,3.45,XA,XB,-1,3,['car','bus'],r);
   for(let i=0;i<10;i++) mbWalker(S,4.6+r()*5.5,-12,-8,1,r,{ speed:.25 }); for(let i=0;i<6;i++) mbWalker(S,4.8+r()*.5,-12,12,r()<.5?1:-1,r);
   return mbEnd(S,I,null,mbSky('day',{ id:'tk3', seed:8 }),mbFx('petal',3),'浅草のお寺と川'); } },
]},
// ------------------------------------------------ 宮古島
{ id:'miyako', name:'宮古島', area:'日本・沖縄', views:[
 { t:'エメラルドの海と長い橋', d:'青い海の上を、どこまでも橋がつづきます。', f:()=>{ const { S,I,r }=mbStart({ seed:41, lanes:[[-6.5,1],[-1,2],[5.5,1]], grass:'#7CC67B' });
   I.set(XA,YA,MB_NX,MB_NY,'e'); I.set(-4,-9,5,3,'W'); I.set(2,4,4,4,'W'); I.set(-12,2,6,3,'W'); I.set(4,-8,6,4,'W'); I.set(XA,YA,8,7,'b'); I.set(XA,YA,6,5,'g'); I.set(6,4,7,7,'b'); I.set(8,6,5,5,'g');
   for(let x=XA;x<XB;x+=2.5) S.box(x+.6,-.35,-.6,.7,.7,1.5,'#E6E9EE',null,{ band:S.laneBand(0)-.2 });
   S.box(XA,-1,.9,MB_NX,2,.25,'#C9CED4',null,{ band:S.laneBand(0)-.1, k:-99 }); S.box(XA,-1.05,1.15,MB_NX,.14,.3,'#F4F6F8',null,{ band:S.laneBand(-.5)-.05, k:-98 }); S.box(XA,.92,1.15,MB_NX,.14,.3,'#F4F6F8',null,{ band:S.laneBand(.5)+.1 }); mbRoadLines(S,0,XA,XB); 
   [[-12,-10],[-10,-8.5],[-8.5,-10.4],[-12.4,-7.6],[10.5,7],[9,9.5],[12,8.5]].forEach(([x,y])=>mbTree(S,x,y,'palm'));
   mbOkiHouse(S,-11,-9.5,2,1.6); mbOkiHouse(S,10.6,9,1.8,1.4);
   const lane=(y)=>{ return y; }; mbMove(S,-.45,XA,XB,1,1.4,.1,mbCarDraw(S,'car','#F2F2F2',1,1.15)); mbMove(S,-.45,XA,XB,1,1.4,.6,mbCarDraw(S,'car','#E85D75',1,1.15)); mbMove(S,.45,XA,XB,-1,1.2,.3,mbCarDraw(S,'bus','#4E8FD9',-1,1.15)); mbMove(S,.45,XA,XB,-1,1.4,.8,mbCarDraw(S,'car','#F2C94C',-1,1.15));
   mbBoat(S,-6,-6,12,1,'yacht','#FFFFFF',r,{ speed:.4 }); mbBoat(S,6,XA,5,-1,'small','#F28A2E',r,{ speed:.5 });
   mbBalloon(S,-4,6,12,['#FF8FAB','#FFE27A'],{ dur:9 });
   return mbEnd(S,I,mbColors({ grass:'#7CC67B' }),mbSky('tropic',{ id:'my1', seed:4 }),mbFx('sparkle',7),'宮古島のエメラルドの海と長い橋'); } },
 { t:'さとうきび畑と赤い屋根', d:'風車がまわる、のんびりした島の村です。', f:()=>{ const { S,I,r }=mbStart({ seed:42, lanes:[[-1,2],[8.5,1]], grass:'#86C878' });
   mbXRoad(S,I,-1); I.set(XA,6,MB_NX,2,'b'); I.set(XA,8,MB_NX,3,'e');
   I.set(XA,YA,9,8,'c'); I.set(1,YA,6,5,'c'); I.set(XA+1,2,8,3,'c'); I.set(8,2,5,4,'c');
   for(let i=0;i<60;i++){ const x=XA+r()*MB_NX, y=YA+r()*MB_NY; const t=I.map[(Math.floor(x))+','+(Math.floor(y))]; if(t==='c') S.box(x,y,0,.16,.16,.6+r()*.5,'#5FA84E'); }
   mbHouses(S,r,-4,YA+.5,1,-3,{ oki:1, lot:[2,3] }); mbHouses(S,r,7,YA,XB,-3,{ oki:1, lot:[2,3], tree:.25, treeKind:'palm' }); mbHouses(S,r,-4,2,8,5,{ oki:1, lot:[2,3], tree:.3, treeKind:'palm' });
   mbTurbine(S,-9,-8,7); mbTurbine(S,-5,-10,7); mbTurbine(S,4,-9,7);
   for(let x=XA+.5;x<XB;x+=3) mbTree(S,x,6.3,'palm',{ s:.9 });
   mbTraffic(S,-.45,XA,XB,1,3,['car','truck','car'],r,{ cols:['#F2F2F2','#F2C94C','#6FBF73'] }); mbTraffic(S,.45,XA,XB,-1,2,['car','bus'],r,{ cols:['#E85D75','#4E8FD9'] });
   mbBoat(S,9,XA,XB,1,'small','#F2F2F2',r,{ speed:.5 });
   return mbEnd(S,I,mbColors({ grass:'#86C878' }),mbSky('tropic',{ id:'my2', seed:6 }),'','宮古島のさとうきび畑と赤い屋根の家'); } },
 { t:'島の空港と白い砂浜', d:'飛行機が着いて、海で遊ぶ人たち。', f:()=>{ const { S,I,r }=mbStart({ seed:43, lanes:[[-7,3],[5.5,1],[8.5,1]], grass:'#86C878' });
   I.set(XA,-7,MB_NX,3,'a'); I.set(XA,-10,MB_NX,3,'g'); I.set(XA,2,MB_NX,3,'b'); I.set(XA,5,MB_NX,6,'e'); I.set(XA,8,MB_NX,3,'W');
   mbRoadLines(S,-5.5,XA,XB,'#FFFFFF');
   S.box(-6,-10.6,0,8,2.6,1.8,'#F2EEE6',mbWin(-6,-10.6,0,8,2.6,1.8,{ style:'band', fz:.8 })); S.box(-6.2,-10.8,1.8,8.4,3,.3,'#D9644A');
   S.box(4,-10.5,0,1.2,1.2,4.5,'#F2EEE6'); S.box(3.6,-10.9,4.5,2,2,1,'#9FD3E8'); S.box(3.5,-11,5.5,2.2,2.2,.25,'#D9644A');
   for(let x=XA+.5;x<XB;x+=2.4){ mbTree(S,x,-3.5,'palm',{ s:.8 }); }
   mbHouses(S,r,XA,-3,XB,2,{ oki:1, lot:[2,3], tree:.35, treeKind:'palm' });
   [[-9,3.3,'#FF8FAB'],[-4,3.6,'#4E8FD9'],[2,3.2,'#F2C94C'],[8,3.5,'#6FBF73']].forEach(([x,y,c])=>{ S.box(x,y,0,.08,.08,1.2,'#FFFFFF'); S.box(x-.6,y-.6,1.2,1.2,1.2,.15,c); });
   mbRunway(S,-5,XA,XB,'#F4F6F8',{ tail:'#F28A2E' }); mbHeli(S,0,0,0,0,1,'#E8504A');
   mbPlane(S,-9,16,-30,30,-1,'#F4F6F8',{ tail:'#F28A2E', delay:.5, speed:4 });
   for(let i=0;i<4;i++) mbSurfer(S,6+(i%2)*.1,XA,XB,i%2?1:-1,r); mbBoat(S,9,XA,XB,-1,'tour','#FFFFFF',r,{ speed:.6, roof:'#45D1C6' });
   for(let i=0;i<6;i++) mbWalker(S,3+r()*1.5,XA+1,XB-1,r()<.5?1:-1,r,{ speed:.2 });
   return mbEnd(S,I,mbColors({ grass:'#86C878' }),mbSky('tropic',{ id:'my3', seed:9 }),mbFx('sparkle',9),'宮古島の空港と砂浜'); } },
]},
// ------------------------------------------------ ニューヨーク
{ id:'ny', name:'ニューヨーク', area:'アメリカ', views:[
 { t:'マンハッタンの摩天楼', d:'とても高いビルがぎっしり。黄色いタクシーがいっぱい。', f:()=>{ const { S,I,r }=mbStart({ seed:51, lanes:[[-6,2],[3,2]] });
   mbXRoad(S,I,-6); mbXRoad(S,I,3); [-7,0,7].forEach(x=>mbYRoad(S,I,x)); I.set(XA,9,MB_NX,2,'s');
   const cols=['#C9B08F','#B98B6E','#D8CBB6','#9AA8B8','#B6C2CE','#A07560','#E4DCCF','#7E8FA3'];
   const bias=(x,y)=>1.15-Math.abs(x)/22-Math.max(0,y)/30;
   [[XA,-7],[-5,0],[2,7],[9,XB]].forEach(([a,b])=>{ mbDowntown(S,r,a,YA,b,-6,{ cols, h:[9,19], bias, roofs:['crown','spire','step','antenna','flat'], style:'grid', gap:.38, fz:.5 }); mbDowntown(S,r,a,-4,b,3,{ cols, h:[7,15], bias, roofs:['crown','step','flat','tank'], gap:.38, fz:.5 }); mbDowntown(S,r,a,5,b,9,{ cols, h:[3,7], roofs:['tank','flat'], gap:.45, fz:.55 }); });
   mbTower(S,-3.6,-10.6,2.2,2.2,13,'#D8CBB6',{ style:'vert', roof:'spire', wc:'#9AA8B8' });
   mbTraffic(S,-5.45,XA,XB,1,6,['taxi','taxi','car','taxi','bus'],r,{ bus:'#3D7CC9' }); mbTraffic(S,-4.55,XA,XB,-1,5,['taxi','car','taxi','truck'],r);
   mbTraffic(S,3.55,XA,XB,1,6,['taxi','taxi','car','police'],r); mbTraffic(S,4.45,XA,XB,-1,5,['taxi','bus','taxi'],r,{ bus:'#3D7CC9' });
   for(let i=0;i<10;i++) mbWalker(S,9.3+r()*1.4,XA+1,XB-1,r()<.5?1:-1,r);
   mbHeli(S,-1,22,-32,32,-1,'#2B3A55',{ delay:.6 }); mbPlane(S,-12,26,-36,36,1,'#F4F6F8',{ tail:'#3D7CC9', speed:4.5 });
   return mbEnd(S,I,null,mbSky('day',{ id:'ny1', seed:3 }),'','ニューヨーク・マンハッタンの摩天楼'); } },
 { t:'自由の女神と港', d:'海に立つ女神さま。フェリーとヘリコプターが行き来します。', f:()=>{ const { S,I,r }=mbStart({ seed:52, lanes:[[-5,1],[3,1],[7,1]] });
   I.set(XA,-8,MB_NX,19,'W'); I.set(XA,YA,MB_NX,3,'s'); I.set(-7,-3,6,5,'g'); I.set(-6,-2,4,3,'p');
   const cols=['#9AA8B8','#B6C2CE','#7E8FA3','#C9D3DF','#D8CBB6'];
   mbDowntown(S,r,XA,YA,XB,-8.5,{ cols, h:[5,13], lot:[2,2], roofs:['spire','antenna','flat','step'], style:'band', fz:.45 });
   mbStatue(S,-4,-.5); mbTree(S,-6.4,1.2,'round',{ s:.6 }); mbTree(S,-1.7,-2.6,'round',{ s:.6 });
   mbBoat(S,-4.5,XA,XB,1,'ferry','#F28A2E',r,{ speed:.7, delay:.2 }); mbBoat(S,3.5,XA,XB,-1,'ferry','#F4F6F8',r,{ speed:.6, delay:.5 }); mbBoat(S,7.5,XA,XB,1,'cargo','#3D4A5C',r,{ speed:.35 }); mbBoat(S,7.5,XA,XB,1,'yacht','#FFFFFF',r,{ speed:.5, delay:.1 });
   mbHeli(S,2,12,-30,30,1,'#E8504A',{ delay:.2 }); mbHeli(S,-3,16,-30,30,-1,'#F4F6F8',{ delay:.7, speed:1.4 });
   return mbEnd(S,I,null,mbSky('morning',{ id:'ny2', seed:6 }),mbFx('sparkle',4),'ニューヨークの自由の女神と港'); } },
 { t:'セントラルパーク', d:'ビルにかこまれた、大きな公園。馬車も走ります。', f:()=>{ const { S,I,r }=mbStart({ seed:53, lanes:[[-9,2],[-.5,1],[7,2]] });
   mbXRoad(S,I,-9); mbXRoad(S,I,7); I.set(-9,-7,18,14,'g'); I.set(-9,-.5,18,1,'p'); I.set(2,-6,5,4,'w'); I.set(-7,2,5,3,'w'); I.set(-9,-7,18,.5,'g');
   const cols=['#C9B08F','#B98B6E','#D8CBB6','#9AA8B8','#B6C2CE','#E4DCCF'];
   mbDowntown(S,r,XA,YA,XB,-9,{ cols, h:[10,18], lot:[2,2], roofs:['crown','step','flat','spire'], gap:.4 });
   mbDowntown(S,r,XA,-7,-9,7,{ cols, h:[7,13], lot:[2,2], roofs:['crown','tank','flat'], gap:.4 }); mbDowntown(S,r,9,-7,XB,7,{ cols, h:[7,13], lot:[2,2], roofs:['crown','tank','flat'], gap:.4 });
   mbDowntown(S,r,XA,9,XB,YB,{ cols, h:[3,6], lot:[2,2], roofs:['tank','flat'], gap:.45 });
   for(let i=0;i<34;i++){ const x=-8.6+r()*17, y=-6.6+r()*13; const t=I.map[Math.floor(x)+','+Math.floor(y)]; if(t!=='g'&&t!==undefined) continue; if(Math.abs(y+0)<1) continue; mbTree(S,x,y,['round','tree','round'][(r()*3)|0],{ s:.75, c:['#5DB46A','#F4A35A','#E8763A','#6FBF73'][(r()*4)|0] }); }
   mbCarriage(S,0,-9,9,1,r); mbCarriage(S,0,-9,9,-1,r); for(let i=0;i<6;i++) mbWalker(S,-.2+r()*.4,-9,9,r()<.5?1:-1,r,{ speed:.25 });
   mbBoat(S,-4,2,7,1,'small','#FFFFFF',r,{ speed:.2 });
   mbTraffic(S,-8.45,XA,XB,1,5,['taxi','car','taxi'],r); mbTraffic(S,-7.55,XA,XB,-1,4,['taxi','bus'],r,{ bus:'#3D7CC9' }); mbTraffic(S,7.55,XA,XB,1,5,['taxi','car'],r); mbTraffic(S,8.45,XA,XB,-1,4,['taxi','truck'],r);
   mbBalloon(S,-2,-2,15,['#E85D75','#FFE27A'],{ dur:10 });
   return mbEnd(S,I,null,mbSky('evening',{ id:'ny3', seed:2 }),'','ニューヨークのセントラルパーク'); } },
]},
// ------------------------------------------------ ロンドン
{ id:'london', name:'ロンドン', area:'イギリス', views:[
 { t:'ビッグ・ベンとテムズ川', d:'大きな時計塔と議事堂。赤い2階建てバスが走ります。', f:()=>{ const { S,I,r }=mbStart({ seed:61, lanes:[[-2,1],[0,1],[3,2]] });
   I.set(XA,-2,MB_NX,5,'w'); mbXRoad(S,I,3); I.set(XA,-3,MB_NX,1,'s'); I.set(XA,5,MB_NX,1,'s');
   const gc='#D9C79A';
   S.box(-11,-7,0,14,3,3.2,gc,mbWin(-11,-7,0,14,3,3.2,{ style:'vert', wc:'#B9A675' })); for(let x=-10.5;x<3;x+=1.6) S.box(x,-4.3,3.2,.3,.3,1,'#C9B68A');
   S.box(-12.2,-10,0,2.6,2.6,8,gc,mbWin(-12.2,-10,0,2.6,2.6,8,{ style:'vert', wc:'#B9A675' })); S.box(-12.4,-10.2,8,3,3,.5,'#C9B68A');
   mbClockTower(S,4.6,-6.6,1.7,8,gc);
   for(let y=-2;y<3;y++) S.box(7,y,.6,2.4,1,.35,'#4E9A6E'); for(let y=-2;y<3;y+=2) S.box(7.6,y+.3,-.6,1.2,.6,1.2,'#B9A675');
   mbHouses(S,r,XA,-11,-10,-7,{ cols:['#E9DCC8'], roofs:['#5B6570'] }); mbDowntown(S,r,7,YA,XB,-3,{ cols:['#E9DCC8','#D7C2A8','#B98B6E','#C9D3DF'], h:[2,5], roofs:['flat','crown'] });
   mbDowntown(S,r,XA,6,XB,YB,{ cols:['#B98B6E','#E9DCC8','#D7C2A8','#C9D3DF','#A07560'], h:[2,5], roofs:['flat','crown','slope'] });
   for(let x=XA+.5;x<XB;x+=2.4) mbTree(S,x,5.2,'round',{ s:.65 });
   mbBoat(S,-1.5,XA,XB,1,'tour','#F4F6F8',r,{ speed:.6, roof:'#D8343A' }); mbBoat(S,.5,XA,XB,-1,'small','#3D4A5C',r,{ speed:.7 });
   mbTraffic(S,3.55,XA,XB,1,4,['dbus','cab','cab','car'],r); mbTraffic(S,4.45,XA,XB,-1,4,['dbus','cab','dbus'],r);
   return mbEnd(S,I,null,mbSky('evening',{ id:'ld1', seed:7 }),'','ロンドンのビッグ・ベンとテムズ川'); } },
 { t:'川ぞいの大きな観覧車', d:'ゆっくりまわる観覧車から、街がよく見えます。', f:()=>{ const { S,I,r }=mbStart({ seed:62, lanes:[[-5,1],[-3,1],[7,2]] });
   I.set(XA,-5,MB_NX,4,'w'); I.set(XA,-1,MB_NX,8,'s'); mbXRoad(S,I,7); I.set(XA,9,MB_NX,2,'g');
   mbWheel(S,-3,1.5,6.4,5.8,{ n:20, dur:50, rim:'#DDE6F0' });
   S.group(S.bandOf(-8),0,()=>{ for(let i=0;i<9;i++){ const s=3.2-i*.33; S.box(4-s/2,-8-s/2,i*1.6,s,s,1.6,'#A9C6DE',mbWin(4-s/2,-8-s/2,i*1.6,s,s,1.6,{ style:'band', fz:.4, wc:'#DCEFFC' })); } S.box(3.9,-8.1,14.4,.2,.2,1.5,'#A9C6DE'); });
   mbDowntown(S,r,XA,YA,1,-5,{ cols:['#E9DCC8','#D7C2A8','#B98B6E','#9AA8B8'], h:[2,6], roofs:['flat','crown','spire'] }); mbDowntown(S,r,7,YA,XB,-5,{ cols:['#C9D3DF','#9AA8B8','#E9DCC8'], h:[4,9], roofs:['flat','slope','antenna'] });
   for(let x=XA+.5;x<XB;x+=2) mbTree(S,x,-.6,'round',{ s:.6 }); S.box(5,1,0,4,3,1.2,'#E9DCC8',mbWin(5,1,0,4,3,1.2,{ style:'band', fz:.6 })); S.box(10,1,0,2.5,4,1.6,'#D7C2A8',mbWin(10,1,0,2.5,4,1.6,{}));
   mbHouses(S,r,XA,9,XB,YB,{ cols:['#B98B6E','#E9DCC8','#A07560'], roofs:['#5B6570','#3E4A5C'], lot:[2,2] });
   for(let i=0;i<10;i++) mbWalker(S,3+r()*3.5,XA+1,XB-1,r()<.5?1:-1,r,{ speed:.25 });
   mbBoat(S,-4.5,XA,XB,1,'tour','#F4F6F8',r,{ speed:.6, roof:'#3D7CC9' }); mbBoat(S,-2.5,XA,XB,-1,'tour','#F4F6F8',r,{ speed:.5, roof:'#6FBF73' });
   mbTraffic(S,7.55,XA,XB,1,4,['dbus','cab','car'],r); mbTraffic(S,8.45,XA,XB,-1,4,['cab','dbus'],r);
   mbPlane(S,-6,22,-34,34,-1,'#F4F6F8',{ tail:'#2B3A55', speed:4 });
   return mbEnd(S,I,null,mbSky('day',{ id:'ld2', seed:1 }),'','ロンドンの川ぞいの観覧車'); } },
 { t:'夜のタワーブリッジ', d:'ふたつの塔をつなぐ橋に、あかりがともります。', f:()=>{ const { S,I,r }=mbStart({ seed:63, night:1, lanes:[[-3,1],[-.5,1],[5,2]] });
   I.set(XA,-3,MB_NX,7,'w'); I.set(XA,-4,MB_NX,1,'s'); mbXRoad(S,I,5);
   const st='#B9A68A'; const tw=(y)=>{ S.box(-1.2,y,-.6,2.8,2,9.1,st,mbWin(-1.2,y,0,2.8,2,8.5,{ style:'vert', wc:'#8C7B66', nlit:'#FFD27A' })); S.box(-1.4,y-.2,8.5,3.2,2.4,.4,'#8C7B66',null,{ lit:1 }); S.box(-.8,y+.2,8.9,2,1.6,1,'#5A6A80'); S.box(-.4,y+.5,9.9,1.2,1,.9,'#5A6A80'); S.box(.15,y+.95,10.8,.1,.1,.8,'#C9A15A');
     [[-1.2,y],[1.4,y],[-1.2,y+1.8],[1.4,y+1.8]].forEach(([a,b])=>S.box(a,b,8.9,.25,.25,1.6,'#5A6A80')); };
   tw(-3.2); tw(1.6);
   for(let y=-1.2;y<1.6;y+=.7) { S.box(-.8,y,1.4,2,.7,.3,'#7FA9D6',null,{ lit:1 }); S.box(-.6,y,7.2,1.6,.7,.7,'#5E8FCB',mbWin(-.6,y,7.2,1.6,.7,.7,{ style:'band', fz:.6, nlit:'#FFE08A' }),{ lit:1 }); }
   for(let y=-4;y<-3.2;y+=.8) S.box(-.8,y,1.4,2,.8,.3,'#7FA9D6',null,{ lit:1 }); for(let y=3.6;y<5;y+=.7) S.box(-.8,y,1.4,2,.7,.3,'#7FA9D6',null,{ lit:1 });
   mbDowntown(S,r,XA,YA,-2,-4,{ cols:['#C9B08F','#9AA8B8','#E9DCC8'], h:[2,6], roofs:['flat','crown'] }); mbDowntown(S,r,3,YA,XB,-4,{ cols:['#9AA8B8','#B6C2CE','#7E8FA3'], h:[5,12], roofs:['slope','spire','antenna','flat'], style:'band' });
   mbDowntown(S,r,XA,7,XB,YB,{ cols:['#B98B6E','#E9DCC8','#A07560','#D7C2A8'], h:[2,5], roofs:['flat','crown'] });
   mbBoat(S,0,XA,XB,1,'tour','#F4F6F8',r,{ speed:.5, roof:'#D8343A' }); mbBoat(S,0,XA,XB,-1,'yacht','#FFFFFF',r,{ speed:.6, delay:.5 });
   mbTraffic(S,5.55,XA,XB,1,4,['dbus','cab','cab'],r); mbTraffic(S,6.45,XA,XB,-1,4,['cab','dbus','car'],r);
   return mbEnd(S,I,null,mbSky('night',{ id:'ld3', seed:4 }),mbFx('sparkle',2),'夜のロンドンのタワーブリッジ'); } },
]},
// ------------------------------------------------ シンガポール
{ id:'singapore', name:'シンガポール', area:'シンガポール', views:[
 { t:'夜の湾と屋上の船', d:'3本のタワーの上に、船のような屋上。夜景がきらきら。', f:()=>{ const { S,I,r }=mbStart({ seed:71, night:1, lanes:[[-2,2],[2.5,1],[5.5,1]] });
   mbXRoad(S,I,-2); I.set(XA,1,MB_NX,8,'W'); I.set(XA,9,MB_NX,2,'s'); I.set(XA,0,MB_NX,1,'s');
   mbTripleTower(S,-4,-6.5); S.box(-9,-5,0,3,3,1.2,'#F4F6F8',null,{ lit:1 }); for(let i=0;i<5;i++) S.box(-8.9+i*.55,-4.6,1.2,.4,2.2,.6+((i%3)*.3),'#FFFFFF',null,{ lit:1 });
   mbDowntown(S,r,XA,YA,XB,-7,{ cols:['#9AA8B8','#B6C2CE','#7E8FA3','#C9D3DF','#5E7E9E'], h:[8,18], lot:[2,2], roofs:['spire','slope','antenna','flat','garden'], style:'band', fz:.45, skip:(x,y)=>x>-6&&x<4&&y>-9 });
   for(let x=XA+.5;x<XB;x+=2.6) mbTree(S,x,9.4,'palm',{ s:.7 }); for(let x=XA+.5;x<XB;x+=1.6) mbLamp(S,x,10.4);
   mbBoat(S,3,XA,XB,1,'tour','#E8504A',r,{ speed:.5, roof:'#F2C94C' }); mbBoat(S,6,XA,XB,-1,'tour','#3D7CC9',r,{ speed:.45, roof:'#FFFFFF' });
   mbTraffic(S,-1.45,XA,XB,1,5,['car','taxi','bus'],r,{ taxi:'#3D7CC9' }); mbTraffic(S,-.55,XA,XB,-1,4,['car','taxi'],r,{ taxi:'#3D7CC9' });
   for(let i=0;i<8;i++) mbWalker(S,9.2+r()*1.4,XA+1,XB-1,r()<.5?1:-1,r);
   return mbEnd(S,I,null,mbSky('night',{ id:'sg1', seed:3 }),mbFx('sparkle',5),'シンガポールの夜の湾'); } },
 { t:'巨大な木の庭', d:'空にひろがる大きな木の形の塔と、ガラスの温室。', f:()=>{ const { S,I,r }=mbStart({ seed:72, lanes:[[7,2]], grass:'#7CC67B' });
   mbXRoad(S,I,7); I.set(XA,9,MB_NX,2,'s'); I.set(-3,-10,9,4,'w'); I.set(XA,-1,MB_NX,1,'p'); I.set(-1,-6,1,13,'p');
   [[-6,-4,9],[-3,-1.5,11],[1,-3,8],[4,0,10],[-8,2,7],[7,4,9],[2,3.5,12]].forEach(([x,y,h],i)=>mbSuperTree(S,x,y,h,{ c:['#B565C9','#E85D9A','#8E5BB5','#F28A2E'][i%4], lit:1 }));
   const dome=(x,y,w,d)=>{ for(let i=0;i<4;i++) S.box(x+i*.5,y+i*.4,i*.9,w-i,d-i*.8,.9,'#BFE4F7',mbWin(x+i*.5,y+i*.4,i*.9,w-i,d-i*.8,.9,{ style:'vert', wc:'#E3F4FF' })); };
   dome(-12,-9,6,4); dome(7,-10,5,4.5);
   mbTripleTower(S,-12.5,-.5);
   for(let i=0;i<40;i++){ const x=XA+r()*MB_NX, y=YA+r()*16; if(I.map[Math.floor(x)+','+Math.floor(y)]) continue; if(Math.hypot(x+10,y+2)<3) continue; mbTree(S,x,y,r()<.5?'palm':'round',{ s:.6, c:'#4FAE6A' }); }
   mbFlowers(S,XA,5,MB_NX,1.5,40,r);
   mbTraffic(S,7.55,XA,XB,1,4,['car','taxi','bus'],r,{ taxi:'#3D7CC9' }); mbTraffic(S,8.45,XA,XB,-1,4,['car','taxi'],r,{ taxi:'#3D7CC9' });
   for(let i=0;i<8;i++) mbWalker(S,-.8+r()*.6,XA+1,XB-1,r()<.5?1:-1,r,{ speed:.25 });
   return mbEnd(S,I,mbColors({ grass:'#7CC67B' }),mbSky('evening',{ id:'sg2', seed:8 }),'','シンガポールの巨大な木の庭'); } },
 { t:'船がいっぱいの港', d:'大きな貨物船とクレーン。むこうに高いビル。', f:()=>{ const { S,I,r }=mbStart({ seed:73, lanes:[[-4.5,1],[-1,1],[2.5,1]] });
   I.set(XA,-3,MB_NX,8,'W'); I.set(XA,5,MB_NX,6,'x'); I.set(XA,-4,MB_NX,1,'t'); I.set(XA,-5,MB_NX,1,'s');
   for(let x=XA+1;x<XB;x+=3) S.box(x,-3.75,0,.4,.5,1.1,'#B9BEC6'); S.box(XA,-4,MB_NX,1,1.1,.18,'#9AA0A8',null,{ band:S.laneBand(-3.5)-.1 });
   mbDowntown(S,r,XA,YA,XB,-5,{ cols:['#9AA8B8','#B6C2CE','#7E8FA3','#C9D3DF','#E6E9EE'], h:[8,17], lot:[2,2], roofs:['spire','slope','antenna','flat','garden'], style:'band', fz:.45 });
   const cc=['#E05A4E','#3D7CC9','#F2C94C','#6FBF73','#F28A2E','#9B7ED9'];
   for(let x=XA+1;x<XB-1;x+=1.3) for(let y=7.5;y<10.5;y+=.9){ const n=1+((r()*3)|0); for(let k=0;k<n;k++) S.box(x,y,k*.5,1.2,.8,.5,cc[(r()*6)|0]); }
   [-9,-3,3,9].forEach(x=>{ S.group(S.bandOf(5.5),x+5,()=>{ S.box(x,5.2,0,.3,.3,5,'#E8504A'); S.box(x+1.4,5.2,0,.3,.3,5,'#E8504A'); S.box(x,5.2,5,1.7,.3,.4,'#E8504A'); S.box(x+.4,1,5.4,.8,6.5,.35,'#F2C94C'); S.box(x+.5,4.8,5.75,.6,.8,.6,'#F2C94C'); }); });
   mbBoat(S,-.5,XA,XB,1,'cargo','#2B3A55',r,{ speed:.3 }); mbBoat(S,3,XA,XB,-1,'cargo','#8E1F2B',r,{ speed:.25, delay:.4 }); mbBoat(S,-.5,XA,XB,1,'small','#F4F6F8',r,{ speed:.6, delay:.6 });
   mbTrain(S,-3.5,XA,XB,1,1.3,'#F4F6F8',0,3,{ band:'#E8504A' }); mbTrain(S,-3.5,XA,XB,-1,1.3,'#F4F6F8',0,3,{ band:'#6FBF73', delay:.5 });
   mbPlane(S,-6,22,-34,34,1,'#F4F6F8',{ tail:'#F2C94C', speed:4 });
   return mbEnd(S,I,null,mbSky('day',{ id:'sg3', seed:5 }),'','シンガポールの港'); } },
]},
// ------------------------------------------------ 札幌
{ id:'sapporo', name:'札幌', area:'日本・北海道', views:[
 { t:'雪の大通公園とテレビ塔', d:'雪でできた大きなお城。オレンジ色のテレビ塔。', f:()=>{ const { S,I,r }=mbStart({ seed:81, lanes:[[-7,2],[4,2]], grass:'#F2F6FA' });
   mbXRoad(S,I,-7); mbXRoad(S,I,4); I.set(XA,-5,MB_NX,9,'n'); I.set(XA,-.5,MB_NX,1,'p');
   mbLattice(S,-10,-.5,{ n:9, base:3, top:.6, hs:1.25, cols:['#E8763A','#E8763A'], decks:[5], deckc:'#F4F6F8', clock:4, ant:2.2 });
   const castle=(x,y)=>{ const c1='#DDE8F2', c2='#CFDDEB'; S.box(x,y,0,4,3,1.6,c1,mbWin(x,y,0,4,3,1.6,{ style:'grid', gap:1, fz:1, wc:'#B8CCE0' })); S.box(x+.5,y+.5,1.6,3,2,1.6,c2); S.box(x+1.1,y+.9,3.2,1.8,1.2,1.4,c1); S.box(x+1.5,y+1.15,4.6,1,.7,.7,'#9DC3E6'); S.box(x-.5,y-.4,0,1,1,3,c2); S.box(x+3.5,y-.4,0,1,1,3,c2); S.box(x-.6,y-.5,3,1.2,1.2,.4,'#9DC3E6'); S.box(x+3.4,y-.5,3,1.2,1.2,.4,'#9DC3E6'); };
   castle(-4,-4.6); castle(5,.6); S.box(1,-4,0,2,1.6,1.8,'#FFFFFF'); S.box(1.4,-3.6,1.8,1.2,.8,.8,'#FFFFFF');
   for(let x=XA+.5;x<XB;x+=2.3){ mbTree(S,x,-4.8,'bare',{ s:.7 }); mbTree(S,x+1,3.2,'bare',{ s:.7 }); }
   const cols=['#D8D2C6','#C9D3DF','#E9DCC8','#B6C2CE','#A9B8C9','#F2E6D6'];
   mbDowntown(S,r,XA,YA,XB,-7,{ cols, h:[3,9], roofs:['flat','antenna','tank'] }); mbDowntown(S,r,XA,6,XB,YB,{ cols, h:[2,6], roofs:['flat','tank'] });
   for(let i=0;i<10;i++) mbWalker(S,-.2+r()*.4,XA+1,XB-1,r()<.5?1:-1,r,{ speed:.2, hair:'#E8504A' });
   mbTraffic(S,-6.45,XA,XB,1,3,['car','bus','taxi'],r,{ speed:.9, bus:'#6FBF73' }); mbTraffic(S,-5.55,XA,XB,-1,3,['car','truck'],r,{ speed:.9 }); mbTraffic(S,4.55,XA,XB,1,3,['car','taxi'],r,{ speed:.9 }); mbTraffic(S,5.45,XA,XB,-1,3,['car','bus'],r,{ speed:.9, bus:'#6FBF73' });
   return mbEnd(S,I,mbColors({ grass:'#F2F6FA' }),mbSky('snow',{ id:'sp1', seed:2 }),mbFx('snow',4),'札幌の雪の大通公園とテレビ塔'); } },
 { t:'時計台と路面電車', d:'白い木の時計台。路面電車がことことと走ります。', f:()=>{ const { S,I,r }=mbStart({ seed:82, lanes:[[2,2],[-7,2]], grass:'#F2F6FA' });
   mbXRoad(S,I,2); mbXRoad(S,I,-7); I.set(-4,-4,7,5,'n'); mbYRoad(S,I,-7,-5,2); mbYRoad(S,I,5,-5,2); mbYRoad(S,I,-7,4,11); mbYRoad(S,I,5,4,11);
   S.box(-3,-3,0,5,3,2.4,'#F7F4EE',mbWin(-3,-3,0,5,3,2.4,{ gap:.7, fz:1, wc:'#9FB8D6' })); S.box(-3.3,-3.3,2.4,5.6,3.6,.3,'#C8483C'); S.box(-3,-3,2.7,5,3,.3,'#C8483C'); S.box(-2.6,-2.6,3,4.2,2.2,.3,'#C8483C');
   S.group(S.bandOf(-1.5),2,()=>{ S.box(-1.4,-2.4,2.4,1.6,1.6,2.6,'#F7F4EE'); S.box(-1.6,-2.6,5,2,2,.3,'#C8483C'); S.box(-1.2,-2.2,5.3,1.2,1.2,.6,'#C8483C'); S.box(-.7,-1.7,5.9,.2,.2,.8,'#C9A15A'); grpPost(S,mbFaceSVG(S,'l',-.6,-.78,3.9,mbClockFace(.6))+mbFaceSVG(S,'r',.22,-1.6,3.9,mbClockFace(.6))); });
   for(let i=0;i<5;i++) mbTree(S,-3.6+i*1.6,.2,'pine',{ s:.6, snow:1 });
   const cols=['#D8D2C6','#C9D3DF','#E9DCC8','#B6C2CE','#F2E6D6','#C9B08F'];
   mbDowntown(S,r,XA,YA,XB,-7,{ cols, h:[3,8], roofs:['flat','antenna'] }); mbDowntown(S,r,XA,-5,-7,2,{ cols, h:[3,7], vsign:1 }); mbDowntown(S,r,7,-5,XB,2,{ cols, h:[3,7], vsign:1 }); mbDowntown(S,r,-5,-5,-4,2,{ cols, h:[2,3] });
   mbDowntown(S,r,XA,4,-7,YB,{ cols, h:[2,5] }); mbDowntown(S,r,-5,4,5,YB,{ cols, h:[2,5] }); mbDowntown(S,r,7,4,XB,YB,{ cols, h:[2,5] });
   mbMove(S,2.55,XA+3,XB,1,.9,.3,(x,y)=>{ S.box(x-3,y-.35,0,3,.7,1,'#6FBF73',mbWin(x-3,y-.35,0,3,.7,1,{ style:'band', fz:.6 }),{ top:'#F4F6F8' }); S.box(x-3,y-.36,.12,3,.72,.25,'#F4F6F8'); S.box(x-1.6,y-.05,1,.1,.1,.6,'#555'); });
   mbTraffic(S,3.45,XA,XB,-1,3,['car','bus','taxi'],r,{ speed:.9 }); mbTraffic(S,-6.45,XA,XB,1,3,['car','taxi'],r,{ speed:.9 }); mbTraffic(S,-5.55,XA,XB,-1,3,['car','truck'],r,{ speed:.9 });
   return mbEnd(S,I,mbColors({ grass:'#F2F6FA' }),mbSky('snow',{ id:'sp2', seed:6 }),mbFx('snow',8),'札幌の時計台と路面電車'); } },
 { t:'雪山とスキー場', d:'ゴンドラで山の上へ。真っ白なゲレンデ。', f:()=>{ const { S,I,r }=mbStart({ seed:83, lanes:[[6,2]], grass:'#F2F6FA' });
   mbXRoad(S,I,6); I.set(XA,8,MB_NX,3,'n');
   mbMountain(S,-3,-11,16,16,9,{ cols:['#DCE6EE','#E8EEF4','#F4F8FB','#FFFFFF'], step:.85 }); for(let i=0;i<5;i++){ const z=i*.9+.9, ins=(i+1)*.85; for(let t=0;t<4;t++){ const xx=-3+ins+.3+r()*(16-ins*2-.6); S.box(xx,-11+16-ins-.5,z,.12,.12,.4,'#8A6A4E'); S.box(xx-.25,-11+16-ins-.75,z+.3,.6,.6,.5,'#3F8A63'); S.box(xx-.12,-11+16-ins-.62,z+.8,.35,.35,.4,'#F7FAFC'); } }
   mbMountain(S,-13,-11,10,10,5,{ cols:['#E9EFF3','#F7FAFC'], step:.9 });
   mbLift(S,-1,-11,2,0,7.2,.8,6,'#E8504A');
   for(let i=0;i<40;i++){ const x=XA+r()*MB_NX, y=YA+r()*16; const inM=(x>-3&&x<13&&y>-11&&y<5); if(inM&&r()<.6) continue; mbTree(S,x,y,'pine',{ s:.55+r()*.3, snow:1 }); }
   S.box(-11,2,0,4,3,1.6,'#9C6B4A',mbWin(-11,2,0,4,3,1.6,{ gap:.7, fz:.8, wc:'#FFE08A' })); S.box(-11.3,1.7,1.6,4.6,3.6,.4,'#C8483C'); S.box(-10.8,2.2,2,3.6,2.6,.4,'#F7FAFC');
   for(let i=0;i<8;i++) mbMove(S,-6+i*1.4+r(),XA,XB,-1,.8+r()*.6,r(),(x,y)=>{ S.box(x,y-.1,0,.6,.08,.04,'#2B2B2B'); S.box(x+.15,y-.1,0,.22,.2,.45,['#E85D75','#4E8FD9','#F2C94C','#6FBF73'][i%4]); S.box(x+.13,y-.12,.45,.26,.24,.26,'#F1CDA8'); S.box(x+.12,y-.13,.68,.28,.26,.1,'#3D4A5C'); });
   mbTraffic(S,6.55,XA,XB,1,3,['bus','car'],r,{ speed:.8, bus:'#F28A2E' }); mbTraffic(S,7.45,XA,XB,-1,3,['car','truck'],r,{ speed:.8 });
   mbHeli(S,-4,18,-30,30,1,'#F2C94C',{ speed:1 });
   return mbEnd(S,I,mbColors({ grass:'#F2F6FA' }),mbSky('day',{ id:'sp3', seed:9 }),mbFx('snow',2),'札幌の雪山とスキー場'); } },
]},
// ------------------------------------------------ 種子島
{ id:'tanegashima', name:'種子島', area:'日本・鹿児島', views:[
 { t:'ロケットの発射場', d:'海の近くの発射場。ロケットが空へ飛んでいきます。', f:()=>{ const { S,I,r }=mbStart({ seed:91, lanes:[[1,2],[6.5,1]], grass:'#86C878' });
   mbXRoad(S,I,1); I.set(-2,-10,12,9,'x'); I.set(XA,4,MB_NX,2,'b'); I.set(XA,6,MB_NX,5,'W');
   mbLaunchPad(S,4,-6);
   S.box(-1,-9.6,0,3,2.4,2.6,'#F4F6F8',mbWin(-1,-9.6,0,3,2.4,2.6,{ style:'band', fz:.9 })); S.box(-.6,-9.2,2.6,2.2,1.6,.4,'#3D7CC9');
   S.box(-1.5,-5,0,2.2,2.2,1.4,'#E6E9EE'); S.box(-1.3,-4.8,1.4,1.8,1.8,.3,'#C9CED4');
   for(let i=0;i<50;i++){ const x=XA+r()*MB_NX, y=YA+r()*14; if(I.map[Math.floor(x)+','+Math.floor(y)]) continue; mbTree(S,x,y,r()<.35?'palm':'round',{ s:.6+r()*.3, c:['#4FAE6A','#5DB46A','#3F8A63'][(r()*3)|0] }); }
   mbRocketFly(S,-7,-7,{ h:30, dur:10, z0:2, s:1.2 });
   mbTraffic(S,1.55,XA,XB,1,3,['bus','car'],r,{ bus:'#F2C94C' }); mbTraffic(S,2.45,XA,XB,-1,3,['car','truck'],r);
   for(let i=0;i<6;i++) mbWalker(S,4.5+r()*1.2,XA+1,XB-1,r()<.5?1:-1,r,{ speed:.15 });
   mbBoat(S,7,XA,XB,1,'small','#F4F6F8',r,{ speed:.5 });
   return mbEnd(S,I,mbColors({ grass:'#86C878' }),mbSky('day',{ id:'tg1', seed:4 }),'','種子島のロケット発射場'); } },
 { t:'夜のうちあげ', d:'夜空にのぼるロケット。浜からみんなで見ています。', f:()=>{ const { S,I,r }=mbStart({ seed:92, night:1, lanes:[[3,1],[6.5,1]], grass:'#6FAF63' });
   I.set(-4,-10,12,7,'x'); I.set(XA,2,MB_NX,3,'b'); I.set(XA,5,MB_NX,6,'W');
   mbLaunchPad(S,2,-7,{ empty:1 }); mbLaunchPad(S,7,-8);
   for(let i=0;i<40;i++){ const x=XA+r()*MB_NX, y=YA+r()*12; if(I.map[Math.floor(x)+','+Math.floor(y)]) continue; mbTree(S,x,y,'round',{ s:.6+r()*.3, c:'#3F8A63' }); }
   mbRocketLaunch(S,2,-7,{ s:2, big:1, h:26, dur:16, delay:7, z0:.3 });
   [-10,-6,-2,2,6,10].forEach((x,i)=>{ const sk=['#F1CDA8','#E2B48F','#B9825B'][i%3]; S.box(x,3.2,0,.26,.26,.4,'#4F5D8C'); S.box(x-.02,3.18,.4,.3,.3,.4,['#E85D75','#4E8FD9','#F2C94C'][i%3]); S.box(x-.04,3.16,.8,.34,.34,.34,sk); });
   mbBoat(S,7,XA,XB,-1,'small','#F4F6F8',r,{ speed:.4 });
   return mbEnd(S,I,mbColors({ grass:'#6FAF63' }),mbSky('night',{ id:'tg2', seed:7 }),'','種子島の夜のロケット打ち上げ'); } },
 { t:'サーフィンの浜', d:'大きな波にのるサーファーと、森の中の小さな家。', f:()=>{ const { S,I,r }=mbStart({ seed:93, lanes:[[-6,2],[3,1],[5,1],[7.5,1]], grass:'#86C878' });
   mbXRoad(S,I,-6); I.set(XA,0,MB_NX,3,'b'); I.set(XA,3,MB_NX,3,'w'); I.set(XA,6,MB_NX,5,'W');
   const wave=(y)=>{ let s=''; for(let x=XA;x<XB;x+=1.7){ const a=S.p(x,y,0),b=S.p(x+1,y,0); s+=`<line class="mb-wave" x1="${F1(a[0])}" y1="${F1(a[1])}" x2="${F1(b[0])}" y2="${F1(b[1])}" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" opacity=".85"/>`; } S.deco(-4e5,0,s); }; wave(3.2); wave(5.4); wave(8);
   mbHouses(S,r,XA,YA,XB,-6,{ cols:['#F2EEE6','#F4E3C3','#DCE6EE'], roofs:['#3D7CC9','#E07A6B','#6FBF73'], tree:.45, treeKind:'round' });
   mbHouses(S,r,XA,-4,XB,0,{ cols:['#F2EEE6','#F4E3C3'], roofs:['#E07A6B','#3D7CC9'], tree:.6, treeKind:'palm' });
   [[-9,1,'#FF8FAB'],[-3,1.4,'#4E8FD9'],[4,.9,'#F2C94C'],[9,1.3,'#6FBF73']].forEach(([x,y,c])=>{ S.box(x,y,0,.08,.08,1.2,'#FFFFFF'); S.box(x-.6,y-.6,1.2,1.2,1.2,.15,c); S.box(x+.4,y+.2,0,1,.5,.1,'#FFFFFF'); });
   for(let i=0;i<6;i++) mbSurfer(S,[3.6,5.6,8][i%3],XA,XB,i%2?1:-1,r);
   mbTraffic(S,-5.45,XA,XB,1,3,['car','bus'],r,{ bus:'#6FBF73' }); mbTraffic(S,-4.55,XA,XB,-1,2,['car','truck'],r);
   mbBalloon(S,4,-4,12,['#6FBF73','#FFE27A'],{ dur:11, delay:3 });
   return mbEnd(S,I,mbColors({ grass:'#86C878' }),mbSky('tropic',{ id:'tg3', seed:1 }),mbFx('sparkle',3),'種子島のサーフィンの浜'); } },
]},
];

// 下の名札（街の名前と住所）
const MB_PLACE={
 'tokyo-0':['東京・西新宿','東京都新宿区西新宿2丁目付近'], 'tokyo-1':['東京・芝公園','東京都港区芝公園4丁目付近'], 'tokyo-2':['東京・浅草','東京都台東区浅草2丁目付近'],
 'miyako-0':['宮古島・久貝','沖縄県宮古島市平良久貝付近'], 'miyako-1':['宮古島・狩俣','沖縄県宮古島市平良狩俣付近'], 'miyako-2':['宮古島・下里','沖縄県宮古島市平良下里付近'],
 'ny-0':['ニューヨーク・5番街','アメリカ ニューヨーク州 マンハッタン 5番街付近'], 'ny-1':['ニューヨーク・リバティ島','アメリカ ニューヨーク州 リバティ島付近'], 'ny-2':['ニューヨーク・セントラルパーク','アメリカ ニューヨーク州 マンハッタン 59丁目付近'],
 'london-0':['ロンドン・ウェストミンスター','イギリス ロンドン ウェストミンスター付近'], 'london-1':['ロンドン・サウスバンク','イギリス ロンドン ランベス区 サウスバンク付近'], 'london-2':['ロンドン・タワーヒル','イギリス ロンドン タワーヒル付近'],
 'singapore-0':['シンガポール・マリーナベイ','シンガポール ベイフロント・アベニュー付近'], 'singapore-1':['シンガポール・マリーナガーデン','シンガポール マリーナ・ガーデンズ・ドライブ付近'], 'singapore-2':['シンガポール・タンジョンパガー','シンガポール タンジョン・パガー付近'],
 'sapporo-0':['札幌・大通公園','北海道札幌市中央区大通西1丁目付近'], 'sapporo-1':['札幌・時計台','北海道札幌市中央区北1条西2丁目付近'], 'sapporo-2':['札幌・手稲','北海道札幌市手稲区手稲本町付近'],
 'tanegashima-0':['種子島・茎永','鹿児島県熊毛郡南種子町茎永付近'], 'tanegashima-1':['種子島・長谷','鹿児島県熊毛郡南種子町長谷付近'], 'tanegashima-2':['種子島・熊野','鹿児島県熊毛郡中種子町熊野付近'] };
MB_CITIES.forEach(C=>C.views.forEach((v,i)=>{ const P=MB_PLACE[C.id+'-'+i]; if(!P) return; v.pl=P[0]; v.addr=P[1]; const f0=v.f; v.f=()=>f0().replace(/<\/svg>$/,mbPlate(P[0],P[1])+'</svg>'); }));
// ===== 街ブラ：世界の名所（ブロックでかんたんに） =====
// どれも (S,x,y,o) で、だいたい (x,y) を中心に 6×6 マスくらいにおさまる
function lmG(S,x,y,fn,fy){ S.group(S.bandOf(fy??y),x+y+1,fn,{ cls:'mb-lm' }); }
// 丸屋根（だんだん小さく積む）
function lmDome(S,cx,cy,z,R,col,o){ o=o||{}; const n=o.n||6; for(let i=0;i<n;i++){ const t=i/n, s=2*R*Math.sqrt(1-t*t)*(o.onion?(1+.25*Math.sin(t*Math.PI*1.2)):1); S.box(cx-s/2,cy-s/2,z+t*R*(o.tall||1),s,s,R*(o.tall||1)/n+.02,col); }
  const zt=z+R*(o.tall||1); if(o.tip!==false){ S.box(cx-.1,cy-.1,zt,.2,.2,o.tipH||.7,o.tipC||'#E8C25A'); } }
// 細いとがった塔（ミナレット・尖塔）
function lmSpire(S,x,y,w,h,col,o){ o=o||{}; S.box(x-w/2,y-w/2,o.z||0,w,w,h,col,o.win?mbWin(x-w/2,y-w/2,o.z||0,w,w,h,{ style:'vert', wc:mbShade(col,.85) }):null); const z=(o.z||0)+h;
  if(o.cap==='dome') lmDome(S,x,y,z,w*.7,o.capC||col,{ n:4, tipH:.5 });
  else for(let i=0;i<4;i++){ const s=w*(1-i*.24); S.box(x-s/2,y-s/2,z+i*w*.5,s,s,w*.5,o.capC||mbShade(col,.85)); } }
const LM={
 eiffel(S,x,y,o){ mbLattice(S,x,y,{ n:12, base:5.2, top:.35, hs:1.45, cols:['#8C6A4E','#7E5E44'], decks:[2,6], deckc:'#9C7A5C', ant:2, pow:.5 }); },
 tvtower(S,x,y,o){ o=o||{}; mbLattice(S,x,y,{ n:o.n||10, base:o.base||3.6, top:.5, hs:1.4, cols:o.cols||['#F05A3C','#FFFFFF'], decks:[o.deck||5], deckc:'#F4F6F8', ant:2.5, pow:.65 }); },
 needle(S,x,y,o){ o=o||{}; const H=o.h||17, c=o.c||'#E9EEF4'; lmG(S,x,y,()=>{ S.box(x-1.4,y-1.4,0,2.8,2.8,.6,'#C9CED4'); S.box(x-.45,y-.45,.6,.9,.9,H,c);
   if(o.balls){ lmDome(S,x,y,H*.3,1.6,o.bc||'#E86FA5',{ tip:false, n:4 }); lmDome(S,x,y,H*.3-1.3,1.6,o.bc||'#E86FA5',{ tip:false, n:4 }); }
   S.box(x-1.5,y-1.5,H*.78,3,3,.5,mbShade(c,.85)); S.box(x-1.8,y-1.8,H*.78+.5,3.6,3.6,.9,c,mbWin(x-1.8,y-1.8,H*.78+.5,3.6,3.6,.9,{ style:'band', fz:.5, wc:'#9FD3E8', nlit:'#FFE08A' })); S.box(x-1.3,y-1.3,H*.78+1.4,2.6,2.6,.4,mbShade(c,.9));
   if(o.balls) lmDome(S,x,y,H*.78+1.8,1,o.bc||'#E86FA5',{ tip:false, n:4 });
   S.box(x-.12,y-.12,H*.78+1.8,.24,.24,o.ant||4,'#D7DCE2'); }); },
 obelisk(S,x,y,o){ lmG(S,x,y,()=>{ S.box(x-1.6,y-1.6,0,3.2,3.2,.4,'#D9D2C3'); S.box(x-1.2,y-1.2,.4,2.4,2.4,.3,'#E6E0D3'); S.box(x-.55,y-.55,.7,1.1,1.1,12,'#F2EEE6'); S.box(x-.4,y-.4,12.7,.8,.8,.5,'#E6E0D3'); S.box(x-.2,y-.2,13.2,.4,.4,.5,'#E6E0D3'); }); },
 capitol(S,x,y,o){ o=o||{}; const c=o.c||'#F7F4EE'; lmG(S,x,y,()=>{ S.box(x-5,y-1.6,0,10,3.2,2.6,c,mbWin(x-5,y-1.6,0,10,3.2,2.6,{ style:'vert', wc:mbShade(c,.86) })); S.box(x-5.1,y-1.7,2.6,10.2,3.4,.3,mbShade(c,.95));
   S.box(x-1.8,y-1.8,2.9,3.6,3.6,1.6,c,mbWin(x-1.8,y-1.8,2.9,3.6,3.6,1.6,{ style:'vert', wc:mbShade(c,.85) })); lmDome(S,x,y,4.5,1.9,o.dc||c,{ n:7, tipH:1, tipC:o.dc?'#E8C25A':c }); S.box(x-1.2,y+1.6,0,2.4,1,1.8,c); }); },
 mosque(S,x,y,o){ o=o||{}; const c=o.c||'#F2EEE6', d=o.dc||c; lmG(S,x,y,()=>{ S.box(x-3,y-3,0,6,6,2.4,c,mbWin(x-3,y-3,0,6,6,2.4,{ style:'vert', wc:mbShade(c,.85) })); [[-2,-2],[2,-2],[-2,2],[2,2]].forEach(([a,b])=>lmDome(S,x+a*.9,y+b*.9,2.4,.9,d,{ n:4, tipH:.4 }));
   S.box(x-1.8,y-1.8,2.4,3.6,3.6,.8,c); lmDome(S,x,y,3.2,2.2,d,{ n:7, tipH:.9 }); [[-3.6,-3.6],[3.6,-3.6],[-3.6,3.6],[3.6,3.6]].slice(0,o.m||4).forEach(([a,b])=>lmSpire(S,x+a,y+b,.6,o.mh||8,c,{ capC:mbShade(d,.9) })); }); },
 taj(S,x,y,o){ const c='#FBF8F2'; lmG(S,x,y,()=>{ S.box(x-4.5,y-4.5,0,9,9,.7,'#EFE7DA'); S.box(x-2.6,y-2.6,.7,5.2,5.2,3,c,mbWin(x-2.6,y-2.6,.7,5.2,5.2,3,{ style:'vert', wc:'#D9D0C2' })); S.box(x-1.5,y-1.5,3.7,3,3,.8,c);
   lmDome(S,x,y,4.5,1.9,c,{ n:8, onion:1, tall:1.4, tipH:1.1 }); [[-1.9,-1.9],[1.9,-1.9],[-1.9,1.9],[1.9,1.9]].forEach(([a,b])=>lmDome(S,x+a,y+b,3.7,.6,c,{ n:3, tipH:.4 }));
   [[-4,-4],[4,-4],[-4,4],[4,4]].forEach(([a,b])=>lmSpire(S,x+a,y+b,.55,6.5,c,{ z:.7, cap:'dome' })); }); },
 pyramid(S,x,y,o){ o=o||{}; const n=o.n||11, sz=o.s||9, c=o.c||'#E3C48E'; lmG(S,x,y,()=>{ for(let i=0;i<n;i++){ const s=sz*(1-i/n); S.box(x-s/2,y-s/2,i*sz*.065,s,s,sz*.065,i%2?c:mbShade(c,.96)); } }); },
 pyramids(S,x,y,o){ LM.pyramid(S,x-3.5,y-2.5,{ s:8, n:11 }); LM.pyramid(S,x+3,y+.5,{ s:6, n:9 }); LM.pyramid(S,x-.5,y+4,{ s:3.5, n:6 }); },
 mayan(S,x,y,o){ const c='#CFC2A0'; lmG(S,x,y,()=>{ for(let i=0;i<6;i++){ const s=8-i*1.1; S.box(x-s/2,y-s/2,i*.9,s,s,.9,i%2?c:mbShade(c,.93)); } S.box(x-.6,y,0,1.2,4,5.4,mbShade(c,.85)); S.box(x-1.2,y-1.2,5.4,2.4,2.4,1.3,c,mbWin(x-1.2,y-1.2,5.4,2.4,2.4,1.3,{ style:'vert', wc:'#8C7B5A' })); S.box(x-1.4,y-1.4,6.7,2.8,2.8,.3,mbShade(c,.9)); }); },
 castleJP(S,x,y,o){ o=o||{}; const w=o.black?'#3B3B3E':'#F7F5F0', rf=o.roof||'#5B6E7A', gold=o.gold; lmG(S,x,y,()=>{ for(let i=0;i<3;i++){ const s=7-i*.5; S.box(x-s/2,y-s/2,i*.8,s,s,.8,i%2?'#A9A49A':'#B8B3A8'); }
   let z=2.4; for(let i=0;i<4;i++){ const s=5-i*1.05; S.box(x-s/2,y-s/2,z,s,s,1.15,w,mbWin(x-s/2,y-s/2,z,s,s,1.15,{ gap:.9, fz:2, wc:'#3E4650' })); z+=1.15; S.box(x-s/2-.35,y-s/2-.35,z,s+.7,s+.7,.3,rf); z+=.3; }
   S.box(x-.8,y-.8,z,1.6,1.6,.45,rf); if(gold){ S.box(x-.75,y-.15,z+.45,.25,.3,.5,'#E8C25A'); S.box(x+.5,y-.15,z+.45,.25,.3,.5,'#E8C25A'); } }); },
 castleEU(S,x,y,o){ o=o||{}; const c=o.c||'#D9D2C3', rf=o.roof||'#5B7FA6'; lmG(S,x,y,()=>{ S.box(x-3.5,y-3.5,0,7,7,1.8,c,mbWin(x-3.5,y-3.5,0,7,7,1.8,{ gap:1, fz:3 })); for(let i=0;i<7;i+=1) { S.box(x-3.5+i,y+3.3,1.8,.5,.2,.35,c); S.box(x+3.3,y-3.5+i,1.8,.2,.5,.35,c); }
   S.box(x-2,y-2,1.8,3.4,3.4,4.5,c,mbWin(x-2,y-2,1.8,3.4,3.4,4.5,{ gap:.8, fz:1.3 })); lmSpire(S,x-.3,y-.3,1.6,0,c,{ z:6.3, capC:rf });
   [[-3.4,-3.4],[3.4,-3.4],[-3.4,3.4],[3.4,3.4]].forEach(([a,b],i)=>lmSpire(S,x+a,y+b,1.2,3.4+(i%2)*1.2,c,{ capC:rf, win:1 })); }); },
 cathedral(S,x,y,o){ o=o||{}; const c=o.c||'#CFC6B5', rf=o.roof||'#6B7280'; lmG(S,x,y,()=>{ S.box(x-1.8,y-4,0,3.6,7,4,c,mbWin(x-1.8,y-4,0,3.6,7,4,{ style:'vert', wc:'#7FA6C9' })); for(let i=0;i<3;i++) S.box(x-1.8+i*.6,y-4,4+i*.6,3.6-i*1.2,7,.6,rf);
   S.box(x-2.2,y-.8,0,4.4,1.6,4.6,c); lmSpire(S,x-1.3,y+3.6,1.6,o.h||8,c,{ win:1, capC:mbShade(c,.85) }); lmSpire(S,x+1.3,y+3.6,1.6,o.h||8,c,{ win:1, capC:mbShade(c,.85) }); if(o.mid) lmSpire(S,x,y-.2,.9,7,c,{ capC:rf }); }); },
 onion(S,x,y,o){ const cs=['#E8504A','#3D9A5E','#F2C94C','#4E8FD9','#E86FA5']; lmG(S,x,y,()=>{ S.box(x-3,y-3,0,6,6,1.2,'#C8483C',mbWin(x-3,y-3,0,6,6,1.2,{ gap:.8, fz:2, wc:'#F2E6D6' }));
   [[0,0,7.5],[-2,-2,4.5],[2,-2,5],[-2,2,5.2],[2,2,4.6]].forEach(([a,b,h],i)=>{ S.box(x+a-.7,y+b-.7,1.2,1.4,1.4,h,i?'#E9DCC8':'#C8483C',mbWin(x+a-.7,y+b-.7,1.2,1.4,1.4,h,{ style:'vert', wc:'#B98B6E' })); lmDome(S,x+a,y+b,1.2+h,i?1:1.2,cs[i],{ n:5, onion:1, tall:1.5, tipH:.6 }); }); }); },
 opera(S,x,y,o){ lmG(S,x,y,()=>{ S.box(x-4.5,y-2.5,0,9,5,1,'#D9B48F'); [[-3,3.6,2.4],[-1.2,4.4,3],[.8,3.8,2.6],[2.6,3,2]].forEach(([dx,h,L])=>{ for(let i=0;i<6;i++){ const t=i/6; S.box(x+dx-L*(1-t)*.5,y-1.6+.2,1+t*h,L*(1-t)+.25,3.2-t*1.2,h/6+.02,i%2?'#FFFFFF':'#F1F3F5'); } }); }); },
 arch(S,x,y,o){ const c='#E6DDC8'; lmG(S,x,y,()=>{ S.box(x-2.6,y-1,0,1.6,2,5,c,mbWin(x-2.6,y-1,0,1.6,2,5,{ style:'vert', wc:mbShade(c,.85) })); S.box(x+1,y-1,0,1.6,2,5,c,mbWin(x+1,y-1,0,1.6,2,5,{ style:'vert', wc:mbShade(c,.85) })); S.box(x-2.8,y-1.2,5,5.6,2.4,2.4,c,mbWin(x-2.8,y-1.2,5,5.6,2.4,2.4,{ style:'band', fz:.9, wc:mbShade(c,.85) })); S.box(x-2.9,y-1.3,7.4,5.8,2.6,.3,mbShade(c,.92)); }); },
 gateway(S,x,y,o){ lmG(S,x,y,()=>{ const H=16, R=4.5; for(let i=0;i<=36;i++){ const t=i/36, a=Math.PI*t; const xx=x-Math.cos(a)*R, z=Math.sin(a)*H; const s=.9-.5*Math.sin(a); S.box(xx-s/2,y-s/2,z-.25,s,s,.6,'#D7DCE2'); } }); },
 colosseum(S,x,y,o){ const c='#D9BF95'; lmG(S,x,y,()=>{ const n=22; for(let i=0;i<n;i++){ const a=i/n*Math.PI*2, xx=x+Math.cos(a)*4.2, yy=y+Math.sin(a)*3.2; const h=(i>13&&i<19)?2.2:4.6; S.box(xx-.6,yy-.6,0,1.2,1.2,h,i%2?c:mbShade(c,.95),mbWin(xx-.6,yy-.6,0,1.2,1.2,h,{ gap:.6, fz:1.1, wc:'#8C6E4E' })); } }); },
 parthenon(S,x,y,o){ const c='#EDE6D6'; lmG(S,x,y,()=>{ S.box(x-5,y-3,0,10,6,.5,'#D9D0BC'); S.box(x-4.6,y-2.6,.5,9.2,5.2,.3,c); for(let i=0;i<8;i++){ S.box(x-4.3+i*1.17,y+2,.8,.45,.45,3,c); S.box(x-4.3+i*1.17,y-2.4,.8,.45,.45,3,c); } for(let j=0;j<3;j++){ S.box(x+3.9,y-1.2+j*1.15,.8,.45,.45,3,c); S.box(x-4.3,y-1.2+j*1.15,.8,.45,.45,3,c); }
   S.box(x-4.6,y-2.6,3.8,9.2,5.2,.6,c); S.box(x-4.6,y-1.6,4.4,9.2,3.2,.4,mbShade(c,.95)); S.box(x-4.6,y-.6,4.8,9.2,1.2,.3,mbShade(c,.92)); }); },
 torii(S,x,y,o){ o=o||{}; const s=o.s||1, c='#E8503A'; lmG(S,x,y,()=>{ S.box(x-2.4*s,y-.25,o.z||0,.5*s,.5*s,4.6*s,c); S.box(x+1.9*s,y-.25,o.z||0,.5*s,.5*s,4.6*s,c); const z=(o.z||0)+3.6*s; S.box(x-2.8*s,y-.2,z,5.6*s,.4,.4*s,c); S.box(x-3.4*s,y-.35,z+1*s,6.8*s,.7,.35*s,'#2B2B2E'); S.box(x-3.3*s,y-.3,z+.7*s,6.6*s,.6,.3*s,c); }); },
 christ(S,x,y,o){ mbMountain(S,x-5,y-5,10,10,8,{ cols:['#5FA35A','#4E9550','#6F9A5A','#8A9A7A'], step:.6 }); lmG(S,x,y,()=>{ const z=7.2, c='#F2EEE6'; S.box(x-.6,y-.6,z,1.2,1.2,.6,'#D9D2C3'); S.box(x-.4,y-.35,z+.6,.8,.7,3,c); S.box(x-2.2,y-.2,z+3,4.4,.4,.45,c); S.box(x-.28,y-.25,z+3.6,.56,.5,.6,c); },y+3); },
 buddha(S,x,y,o){ o=o||{}; const c=o.c||'#7C8C78'; lmG(S,x,y,()=>{ S.box(x-3,y-3,0,6,6,.8,'#B8B3A8'); S.box(x-2.6,y-2.2,.8,5.2,4.4,1.2,c); S.box(x-1.6,y-1.4,2,3.2,2.6,3,c); S.box(x-2.1,y-.6,2.4,.6,1.4,1.8,mbShade(c,.95)); S.box(x+1.5,y-.6,2.4,.6,1.4,1.8,mbShade(c,.95)); S.box(x-1.1,y-1,5,2.2,2,2,c); S.box(x-1.25,y-.4,5.4,.25,.6,1.2,c); S.box(x+1,y-.4,5.4,.25,.6,1.2,c); S.box(x-.8,y-.8,7,1.6,1.6,.5,mbShade(c,.9)); }); },
 wat(S,x,y,o){ o=o||{}; const c=o.c||'#F2E3C4', g='#E8B84A'; lmG(S,x,y,()=>{ S.box(x-4,y-4,0,8,8,.6,'#E6DDC8'); const tw=(a,b,h,s)=>{ for(let i=0;i<7;i++){ const k=s*(1-i/7.5); S.box(a-k/2,b-k/2,.6+i*h/7,k,k,h/7+.02,i%2?g:c); } S.box(a-.08,b-.08,.6+h,.16,.16,1.4,g); };
   tw(x,y,9,3.2); tw(x-3,y-3,4.5,1.6); tw(x+3,y-3,4.5,1.6); tw(x-3,y+3,4.5,1.6); tw(x+3,y+3,4.5,1.6); }); },
 stupa(S,x,y,o){ o=o||{}; const c=o.c||'#E8B84A'; lmG(S,x,y,()=>{ for(let i=0;i<3;i++){ const s=8-i*1.4; S.box(x-s/2,y-s/2,i*.5,s,s,.5,i%2?'#F2EEE6':'#E6DDC8'); } lmDome(S,x,y,1.5,2.8,c,{ n:7, tip:false }); for(let i=0;i<8;i++){ const s=1.8*(1-i/9); S.box(x-s/2,y-s/2,4.3+i*.7,s,s,.72,i%3?c:mbShade(c,1.08)); } S.box(x-.08,y-.08,9.9,.16,.16,1.2,'#FFF3C4'); }); },
 angkor(S,x,y,o){ const c='#A9A08A'; lmG(S,x,y,()=>{ for(let i=0;i<3;i++){ const s=9-i*1.6; S.box(x-s/2,y-s/2,i*.8,s,s,.8,mbShade(c,1-i*.03),mbWin(x-s/2,y-s/2,i*.8,s,s,.8,{ gap:.8, fz:2, wc:'#7E7663' })); }
   const tw=(a,b,h,s)=>{ for(let i=0;i<8;i++){ const k=s*(1-Math.pow(i/8,1.4)); S.box(a-k/2,b-k/2,2.4+i*h/8,k,k,h/8+.02,i%2?c:mbShade(c,.92)); } }; tw(x,y,7,2.4); tw(x-2.6,y-2.6,4.5,1.6); tw(x+2.6,y-2.6,4.5,1.6); tw(x-2.6,y+2.6,4.5,1.6); tw(x+2.6,y+2.6,4.5,1.6); }); },
 templeJP(S,x,y,o){ o=o||{}; const w=o.w||'#C8483C', rf=o.roof||'#4A5560'; lmG(S,x,y,()=>{ S.box(x-3.5,y-2.5,0,7,5,.5,'#C9C2B8'); S.box(x-2.8,y-1.8,.5,5.6,3.6,2,w,mbWin(x-2.8,y-1.8,.5,5.6,3.6,2,{ style:'vert', wc:'#F2D7A0' }));
   S.box(x-3.6,y-2.6,2.5,7.2,5.2,.4,rf); S.box(x-3,y-2,2.9,6,4,.5,rf); S.box(x-2.2,y-1.2,3.4,4.4,2.4,.5,rf); S.box(x-1.2,y-.4,3.9,2.4,.8,.3,o.ridge||rf); }); },
 hall(S,x,y,o){ o=o||{}; const w=o.w||'#C8302C', rf=o.roof||'#E8B84A', base=o.base; lmG(S,x,y,()=>{ let z=0; if(base){ S.box(x-5,y-2.5,0,10,5,2.4,base,mbWin(x-5,y-2.5,0,10,5,2.4,{ gap:3, fz:4, wc:'#7A2A26' })); z=2.4; }
   S.box(x-3.8,y-1.6,z,7.6,3.2,1.8,w,mbWin(x-3.8,y-1.6,z,7.6,3.2,1.8,{ style:'vert', wc:'#F2C94C' })); S.box(x-4.6,y-2.3,z+1.8,9.2,4.6,.35,rf); S.box(x-3.9,y-1.7,z+2.15,7.8,3.4,.6,rf); S.box(x-3.2,y-1.1,z+2.75,6.4,2.2,.6,o.two?w:rf); if(o.two){ S.box(x-3.6,y-1.5,z+3.35,7.2,3,.35,rf); S.box(x-2.8,y-.9,z+3.7,5.6,1.8,.5,rf); } }); },
 kinkaku(S,x,y,o){ const g='#E8C25A'; lmG(S,x,y,()=>{ S.box(x-2.4,y-2,0,4.8,4,1.4,g,mbWin(x-2.4,y-2,0,4.8,4,1.4,{ style:'vert', wc:'#C99A2E' })); S.box(x-2.8,y-2.4,1.4,5.6,4.8,.3,'#5A4A42'); S.box(x-2,y-1.6,1.7,4,3.2,1.2,g); S.box(x-2.4,y-2,2.9,4.8,4,.3,'#5A4A42'); S.box(x-1.4,y-1.1,3.2,2.8,2.2,1,g); S.box(x-1.8,y-1.5,4.2,3.6,3,.3,'#5A4A42'); S.box(x-1,y-.8,4.5,2,1.6,.3,'#5A4A42'); S.box(x-.15,y-.15,4.8,.3,.3,.5,g); }); },
 twin(S,x,y,o){ const c='#C9D1DA'; lmG(S,x,y,()=>{ [[-2.2,0],[2.2,0]].forEach(([a])=>{ let z=0; for(let i=0;i<6;i++){ const s=3-i*.38, h=i<3?5:2.2; S.box(x+a-s/2,y-s/2,z,s,s,h,c,mbWin(x+a-s/2,y-s/2,z,s,s,h,{ style:'band', fz:.42, wc:'#8FA8C2', nlit:'#FFE9A8' })); z+=h; } S.box(x+a-.1,y-.1,z,.2,.2,3,'#E6EAF0'); });
   S.box(x-.8,y-.4,10,1.6,.8,.6,'#9AA8B8'); }); },
 burj(S,x,y,o){ const c='#D7DEE6'; lmG(S,x,y,()=>{ let z=0; for(let i=0;i<9;i++){ const s=3.6-i*.36, h=3.1-i*.12; S.box(x-s/2,y-s/2,z,s,s,h,c,mbWin(x-s/2,y-s/2,z,s,s,h,{ style:'band', fz:.4, wc:'#9FB8D6', nlit:'#FFE9A8' })); z+=h; } S.box(x-.15,y-.15,z,.3,.3,4,'#E6EAF0'); }); },
 stack(S,x,y,o){ const c='#7FB7A4'; lmG(S,x,y,()=>{ S.box(x-2,y-2,0,4,4,3,c,mbWin(x-2,y-2,0,4,4,3,{ style:'band', fz:.45 })); let z=3; for(let i=0;i<8;i++){ S.box(x-1.4,y-1.4,z,2.8,2.8,1,c,mbWin(x-1.4,y-1.4,z,2.8,2.8,1,{ style:'band', fz:.4 })); S.box(x-1.7,y-1.7,z+1,3.4,3.4,1,mbShade(c,1.05),mbWin(x-1.7,y-1.7,z+1,3.4,3.4,1,{ style:'band', fz:.4 })); z+=2; } S.box(x-1,y-1,z,2,2,1.2,c); S.box(x-.12,y-.12,z+1.2,.24,.24,3,'#E6EAF0'); }); },
 sail(S,x,y,o){ lmG(S,x,y,()=>{ S.box(x-2.4,y-2.4,0,4.8,4.8,.6,'#E6E1D6'); let z=.6; for(let i=0;i<18;i++){ const L=2.4+Math.sin(i/17*Math.PI)*1.8; S.box(x-1.6,y-L/2,z,1.8+(i<14?1.2:0),L,.85,i%2?'#FFFFFF':'#EEF2F6'); z+=.85; } S.box(x+1.1,y-1.6,z-4,1.6,1.6,.25,'#E8504A'); S.box(x-1.5,y-.1,z,.2,.2,2,'#D7DCE2'); }); },
 windmill(S,x,y,o){ o=o||{}; const c=o.c||'#8C5A3C'; lmG(S,x,y,()=>{ for(let i=0;i<4;i++){ const s=2.4-i*.35; S.box(x-s/2,y-s/2,i*1.3,s,s,1.3,i?c:'#B98B6E',i?null:mbWin(x-s/2,y-s/2,0,s,s,1.3,{ gap:.8, fz:2 })); } S.box(x-.8,y-.8,5.2,1.6,1.6,.7,'#5A4A42');
   let bl=''; for(let i=0;i<4;i++) bl+=`<rect x="-.18" y=".3" width=".36" height="3.4" fill="#F4EEDC" stroke="#8C6A4E" stroke-width=".05" transform="rotate(${i*90})"/>`; grpPost(S,mbFaceSVG(S,'l',x,y+.95,5.5,`<g><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="${o.dur||9}s" repeatCount="indefinite"/>${bl}</g><circle r=".25" fill="#5A4A42"/>`)); }); },
 lighthouse(S,x,y,o){ lmG(S,x,y,()=>{ S.box(x-1.2,y-1.2,0,2.4,2.4,.6,'#B8B3A8'); for(let i=0;i<6;i++){ const s=1.5-i*.08; S.box(x-s/2,y-s/2,.6+i*1.1,s,s,1.1,i%2?'#E8504A':'#FFFFFF'); } S.box(x-.6,y-.6,7.2,1.2,1.2,.9,'#FFF3B0',null,{ lit:1 }); S.box(x-.75,y-.75,8.1,1.5,1.5,.3,'#3E4650'); S.box(x-.4,y-.4,8.4,.8,.8,.4,'#3E4650'); }); },
 moai(S,x,y,o){ const c='#8C857A'; lmG(S,x,y,()=>{ S.box(x-5,y-1.2,0,10,2.4,.6,'#A9A49A'); for(let i=0;i<5;i++){ const xx=x-4+i*2; S.box(xx-.6,y-.5,.6,1.2,1,2.2,c); S.box(xx-.5,y-.45,2.8,1,.9,1.6,c); S.box(xx-.15,y+.45,3,.3,.25,.9,mbShade(c,.9)); S.box(xx-.5,y-.45,4.4,1,.9,.4,'#B5654A'); } }); },
 volcano(S,x,y,o){ mbMountain(S,x-6,y-6,12,12,9,{ cols:['#6F8A5A','#7A7A6A','#8A7A6A','#6A5A50'], step:.6 }); lmG(S,x,y,()=>{ S.box(x-.6,y-.6,8.1,1.2,1.2,.1,'#E8604C',null,{ lit:1 }); const t=S.p(x,y,8.6); grpPost(S,[0,1,2].map(i=>`<circle class="mb-puff" style="animation-delay:-${i*1.3}s" cx="${F1(t[0])}" cy="${F1(t[1])}" r="12" fill="#E6E6E6"/>`).join('')); },y+6); },
 fuji(S,x,y,o){ mbMountain(S,x-7,y-7,14,14,11,{ cols:['#5E7FA6','#6A8AB0','#7A97BB','#FFFFFF'], step:.62 }); },
 tablemtn(S,x,y,o){ mbMountain(S,x-8,y-5,16,8,6,{ cols:['#7A8F6A','#8A9A7A','#9AA48A'], step:.3 }); },
 peaks(S,x,y,o){ o=o||{}; const sn=o.snow!==false; mbMountain(S,x-7,y-6,10,10,10,{ cols:sn?['#7A8F6A','#8C9A8A','#B8C2CC','#FFFFFF']:['#5FA35A','#4E9550','#6F9A5A','#8A9A7A'], step:.5 }); mbMountain(S,x,y-4,8,8,7,{ cols:sn?['#7A8F6A','#9AA4AE','#FFFFFF']:['#5FA35A','#6F9A5A','#8A9A7A'], step:.55 }); },
 matterhorn(S,x,y,o){ mbMountain(S,x-6,y-6,12,12,14,{ cols:['#6F8A5A','#8C8A80','#A9A49A','#FFFFFF'], step:.42 }); },
 sugarloaf(S,x,y,o){ mbMountain(S,x-3,y-3,6,6,9,{ cols:['#4E9550','#5FA35A','#8A8A7A'], step:.3 }); },
 pisa(S,x,y,o){ const c='#F4EFE4'; lmG(S,x,y,()=>{ for(let i=0;i<8;i++) S.box(x-1+i*.14,y-1,i*1.05,2,2,1.05,i%2?c:mbShade(c,.96),mbWin(x-1+i*.14,y-1,i*1.05,2,2,1.05,{ style:'vert', wc:'#D9D0BC' })); S.box(x-.2,y-.6,8.4,1.2,1.2,.8,c); });
   lmG(S,x-6,y+1,()=>{ S.box(x-7.5,y-1,0,3,6,2.6,c,mbWin(x-7.5,y-1,0,3,6,2.6,{ style:'vert', wc:'#D9D0BC' })); S.box(x-7.6,y-1.1,2.6,3.2,6.2,.4,'#C8483C'); lmDome(S,x-6,y+2,3,1.2,'#C9CED4',{ n:4 }); }); },
 sagrada(S,x,y,o){ const c='#C9B08F'; lmG(S,x,y,()=>{ S.box(x-3.5,y-2,0,7,4,4,c,mbWin(x-3.5,y-2,0,7,4,4,{ style:'vert', wc:'#8C7258' })); [[-2.8,2.4,9],[-1,2.4,11],[1,2.4,11],[2.8,2.4,9],[-2.8,-2.4,8],[2.8,-2.4,8]].forEach(([a,b,h])=>{ for(let i=0;i<6;i++){ const s=1.2*(1-i/7); S.box(x+a-s/2,y+b-s/2,i*h/6,s,s,h/6+.02,i%2?c:mbShade(c,.93)); } S.box(x+a-.2,y+b-.2,h,.4,.4,.5,['#E8504A','#F2C94C','#4E8FD9'][(a+b+h)%3|0]); }); lmSpire(S,x,y,1.6,10,c,{ z:4, capC:'#E6E0D3' }); }); },
 brandenburg(S,x,y,o){ const c='#E6DDC8'; lmG(S,x,y,()=>{ S.box(x-4.5,y-1,0,9,2,.4,mbShade(c,.9)); for(let i=0;i<6;i++) S.box(x-4.2+i*1.6,y-.5,.4,.6,1,3.6,c); S.box(x-4.6,y-1.1,4,9.2,2.2,1,c); S.box(x-1.6,y-.6,5,3.2,1.2,.6,c); S.box(x-.8,y-.3,5.6,1.6,.6,.8,'#5E8F7A'); }); },
 kremlin(S,x,y,o){ lmG(S,x,y,()=>{ S.box(x-5,y+2.6,0,10,.8,1.6,'#B8443C'); for(let i=0;i<10;i++) S.box(x-5+i,y+2.6,1.6,.5,.8,.35,'#B8443C'); [[-5,2.6,4],[0,2.6,6],[5,2.6,4]].forEach(([a,b,h])=>{ S.box(x+a-.8,y+b-.8,0,1.6,1.6,h,'#B8443C',mbWin(x+a-.8,y+b-.8,0,1.6,1.6,h,{ gap:.8, fz:1.2, wc:'#7A2A26' })); lmSpire(S,x+a,y+b,1.2,0,'#B8443C',{ z:h, capC:'#3D7A5A' }); });
   S.box(x-2,y-3,0,4,3,2,'#F2EEE6'); lmDome(S,x,y-1.5,2,1.1,'#E8C25A',{ n:5, onion:1, tall:1.4 }); }); },
 louvre(S,x,y,o){ const c='#E6DDC8'; lmG(S,x,y,()=>{ S.box(x-5,y-4,0,10,1.6,2.6,c,mbWin(x-5,y-4,0,10,1.6,2.6,{ gap:.7, fz:1 })); S.box(x-5,y-2.4,0,1.6,5,2.6,c,mbWin(x-5,y-2.4,0,1.6,5,2.6,{ gap:.7, fz:1 })); S.box(x-5.1,y-4.1,2.6,10.2,1.8,.4,'#6B7280');
   for(let i=0;i<5;i++){ const s=4-i*.8; S.box(x+1-s/2,y+1.2-s/2,i*.7,s,s,.7,'#BFE4F7',mbWin(x+1-s/2,y+1.2-s/2,i*.7,s,s,.7,{ style:'vert', wc:'#E3F4FF' })); } }); },
 greatwall(S,x,y,o){ mbMountain(S,x-9,y-5,18,7,4,{ cols:['#6F9A5A','#5FA35A','#7A8F6A'], step:.7 }); lmG(S,x,y,()=>{ for(let i=0;i<18;i++){ const xx=x-9+i, z=Math.min(3.6,Math.max(0,3.6-Math.abs(xx-x)*.0))*(1-Math.abs(i-9)/12)+.2; S.box(xx,y-2.2,z,1.05,.9,.9,'#B8A88A'); S.box(xx,y-2.2,z+.9,.4,.9,.3,'#A99878'); if(i%5===2){ S.box(xx-.2,y-2.5,z,1.4,1.5,2.2,'#B8A88A',mbWin(xx-.2,y-2.5,z,1.4,1.5,2.2,{ gap:.7, fz:1 })); } } },y); },
 forbidden(S,x,y,o){ LM.hall(S,x,y-1,{ w:'#C8302C', roof:'#E8B84A', base:'#B8302C', two:1 }); },
 shuri(S,x,y,o){ LM.hall(S,x,y,{ w:'#D0342C', roof:'#C8483C', two:0, base:'#C9C2B8' }); },
 casino(S,x,y,o){ const cs=['#E86FA5','#9B7ED9','#4EC3E0','#F2C94C','#E8504A']; lmG(S,x,y,()=>{ S.box(x-4,y-3,0,8,6,2,'#3E3A5C',mbWin(x-4,y-3,0,8,6,2,{ style:'band', fz:.5, wc:'#F2C94C', nlit:'#FFE08A' })); for(let i=0;i<5;i++) S.box(x-4+i*1.6,y+3,.4,1.4,.1,1.2,cs[i],null,{ lit:1 });
   S.box(x-2.5,y-2,2,2.4,3,9,'#D7DCE2',mbWin(x-2.5,y-2,2,2.4,3,9,{ style:'band', fz:.4, wc:'#F2C94C', nlit:'#FFE9A8' })); S.box(x+.5,y-2.5,2,3,2,6,'#E6C27A',mbWin(x+.5,y-2.5,2,3,2,6,{ style:'band', fz:.4, nlit:'#FFE9A8' })); LM.pyramid(S,x+5,y+4,{ s:3.6, n:6, c:'#3E3A5C' }); }); },
 harbourbridge(S,x,y,o){ /* bridge 型で使う */ },
 merlionfountain(S,x,y,o){ lmG(S,x,y,()=>{ S.box(x-2,y-2,0,4,4,.5,'#C9C2B8'); S.box(x-1.6,y-1.6,.5,3.2,3.2,.3,'#6EC3E6'); S.box(x-.35,y-.35,.8,.7,.7,1.8,'#E6E1D6'); const t=S.p(x,y,2.6); grpPost(S,`<path class="mb-fount" d="M${F1(t[0])} ${F1(t[1])} q-10 -16 -22 6 M${F1(t[0])} ${F1(t[1])} q10 -16 22 6 M${F1(t[0])} ${F1(t[1])} l0 -14" stroke="#BFE4F7" stroke-width="3" fill="none" stroke-linecap="round"/>`); }); },
 bigwheel(S,x,y,o){ mbWheel(S,x,y,6.4,5.8,{ n:18, dur:48, rim:'#DDE6F0' }); },
 clock(S,x,y,o){ o=o||{}; mbClockTower(S,x,y,1.8,o.h||8,o.c||'#D9C79A',{ roof:o.roof }); },
 pagoda(S,x,y,o){ o=o||{}; mbPagoda(S,x,y,o.n||5,o); },
 gate(S,x,y,o){ mbGate(S,x-1.6,y,3.2,{ lantern:1 }); },
 statue(S,x,y,o){ mbStatue(S,x,y); },
 superTree(S,x,y,o){ [[-2,-1,9],[1,0,11],[3,-2,8]].forEach(([a,b,h],i)=>mbSuperTree(S,x+a,y+b,h,{ c:['#B565C9','#E85D9A','#8E5BB5'][i] })); },
 dutch(S,x,y,o){ LM.windmill(S,x-2.5,y,o); LM.windmill(S,x+2.5,y+1,{ dur:11 }); },
 stadium(S,x,y,o){ lmG(S,x,y,()=>{ for(let i=0;i<20;i++){ const a=i/20*Math.PI*2, xx=x+Math.cos(a)*4.4, yy=y+Math.sin(a)*3.4; S.box(xx-.6,yy-.6,0,1.2,1.2,2.4,'#E6EAF0',mbWin(xx-.6,yy-.6,0,1.2,1.2,2.4,{ style:'band', fz:.6, wc:'#4E8FD9' })); } S.box(x-3,y-2.2,0,6,4.4,.05,'#5DB46A'); }); },
 igloo(S,x,y,o){ lmG(S,x,y,()=>{ lmDome(S,x,y,0,1.6,'#F7FAFC',{ n:5, tip:false }); S.box(x-.5,y+1.2,0,1,1,.9,'#EAF1F5'); }); },
 aurora(){ },
};
// 名所の呼び出し（名前 or [名前, opts]）
function lmPut(S,spec,x,y){ if(!spec) return; const [nm,o]=Array.isArray(spec)?spec:[spec,{}]; const f=LM[nm]; if(f) f(S,x,y,o||{}); }
// 山：段ごとに左右前後のへこみ方を変えて、自然な形に（ピラミッドに見えないように）
function mbMountain(S,x,y,w,d,n,o){ o=o||{}; const cols=o.cols||['#7DB86B','#6DAA5C','#8C9A7A','#F7FAFC']; const st=o.step||.9; const h=(a,b)=>mbHash(Math.round(x*7+a*13),Math.round(y*11+b*17));
  let l=0,rr=0,f=0,b=0; for(let i=0;i<n;i++){ if(i>0){ l+=st*(.35+1.3*h(i,1)); rr+=st*(.35+1.3*h(i,2)); f+=st*(.35+1.3*h(i,3)); b+=st*(.35+1.3*h(i,4)); }
    const W=w-l-rr, D=d-f-b; if(W<.6||D<.6) break; const c=cols[Math.min(cols.length-1,Math.floor(i/n*cols.length))];
    S.box(x+l,y+b,i*.9,W,D,.9,c,null,{ k:x+y+(w+d)/2+i*.08 });
    if(i>0&&i<n-2&&h(i,5)>.55) S.box(x+l+W*h(i,6)*.6,y+b+D*h(i,7)*.6,i*.9+.9,Math.min(1.4,W*.3),Math.min(1.4,D*.3),.5,mbShade(c,.94),null,{ k:x+y+(w+d)/2+i*.08+.04 }); } }
LM.tablemtn=(S,x,y,o)=>{ o=o||{}; mbMountain(S,x-8,y-5,16,8,6,{ cols:o.red?['#C8643C','#B85A36','#D07048']:['#7A8F6A','#8A9A7A','#9AA48A'], step:.3 }); };
LM.sugarloaf=(S,x,y,o)=>{ o=o||{}; mbMountain(S,x-3,y-3,6,6,9,{ cols:o.red?['#C8643C','#B85A36','#D07048']:o.sand?['#E3C29A','#D9A877','#EBD3B0']:['#4E9550','#5FA35A','#8A8A7A'], step:.32 }); };
// ===== 街ブラ：街の「型」から島をつくる =====
const MBG_GR={ green:'#A6DC8E', snow:'#F2F6FA', tropic:'#7CC67B', desert:'#E9D3A0', dry:'#C9CF8A', autumn:'#D4C97A', lush:'#86C878' };
const MBG_PAL={
 glass:['#9FB8D6','#B9C6D6','#7F98B8','#C9D3DF','#A7B5C4','#D7DDE6','#8DA6C6'],
 stone:['#E9DCC8','#D7C2A8','#C9B08F','#E4DCCF','#B6A68E','#F2E6D6'],
 brick:['#B98B6E','#A07560','#C9876A','#D7C2A8','#8C5A44','#E9DCC8'],
 white:['#F7F4EE','#F2EEE6','#E9EEF2','#FFFFFF','#E6E1D6'],
 pastel:['#F7C6C7','#F9E0A8','#BFE0D0','#C9D8F2','#F4D3E6','#FFE6C7'],
 color:['#E8604C','#F2B33D','#4FA3D9','#6FBF73','#E86FA5','#F28A2E','#9B7ED9'],
 adobe:['#E3C29A','#D9A877','#EBD3B0','#C98F5F','#F0DFC4'],
 wood:['#9C6B4A','#B98B6E','#C9A27A','#8A5A3C','#E9D6C0'],
 asia:['#E9DCC8','#C9D3DF','#F2E6D6','#B6C2CE','#E6CFC0','#D8D2C6','#A9B8C9'],
 nordic:['#C8483C','#F2C94C','#F7F4EE','#4E8FD9','#6FBF73','#E9DCC8'],
 blue:['#FFFFFF','#E9F3FA','#BFD8EE','#8FB8E0','#F7F4EE'],
 jp:['#F4E3C3','#F7F1E8','#E9D6C0','#DCE6EE','#E6E1D6'] };
const MBG_ROOF={ red:['#E07A6B','#C8483C','#D9644A'], blue:['#5B6E9E','#3D7CC9','#4E8FD9'], dark:['#5B6570','#4A5560','#3E4A5C'], mix:['#E07A6B','#5B6E9E','#7A8A6E','#8C5A44'], green:['#5E8F7A','#6FBF73','#3F8A63'], tile:['#C9764A','#B5653E','#D98A5A'] };
const MBG_V={ plane:1, plane2:1, heli:1, balloon:1, rocket:1, tram:1, train:1, carriage:1, camel:1, ferry:1, yacht:1, tour:1, cargo:1, small:1, gondola:1, yakata:1, surf:1, lift:1, kite:1 };
function mbgHas(P,t){ return (P.v||[]).includes(t); }
function mbgBlk(S,r,P,x0,y0,x1,y1,lvl,o){ o=o||{}; if(x1-x0<1||y1-y0<1) return; const cols=MBG_PAL[P.pal]||MBG_PAL.stone; const h=P.h||[4,12];
  if(P.house||o.house) return mbHouses(S,r,x0,y0,x1,y1,{ cols, roofs:MBG_ROOF[P.roof]||MBG_ROOF.mix, tree:o.tree??.2, treeKind:P.tree||'round', snow:P.gr==='snow', flat:P.flat, hmax:P.hmax||1.4, oki:P.oki, lot:o.lot });
  mbDowntown(S,r,x0,y0,x1,y1,{ cols, h:[Math.max(1.6,h[0]*lvl),Math.max(2.4,h[1]*lvl)], roofs:P.roofs||['flat','antenna','step','flat','heli'], vsign:P.sign, tree:o.tree||0, treeKind:P.tree, style:P.wst, gap:P.gap, fz:P.fz, lot:o.lot }); }
function mbgCars(S,r,P,y,n){ const ty=P.cars||['car','taxi','bus','car','truck'], o={ taxi:P.taxi, bus:P.bus, speed:P.slow?.9:undefined };
  mbTraffic(S,y+.55,XA,XB,1,n||4,ty,r,o); mbTraffic(S,y+1.45,XA,XB,-1,n||4,ty,r,o); }
function mbgTram(S,y,col){ mbMove(S,y,XA+3,XB,1,.9,.3,(x,yy)=>{ S.box(x-3,yy-.35,0,3,.7,1,col,mbWin(x-3,yy-.35,0,3,.7,1,{ style:'band', fz:.6 }),{ top:'#F4F6F8' }); S.box(x-3,yy-.36,.12,3,.72,.25,'#F4F6F8'); S.box(x-1.6,yy-.05,1,.1,.1,.6,'#555'); }); }
function mbgCamel(S,y,r,dir){ mbMove(S,y,XA,XB,dir,.35,r(),(x,yy)=>{ const c='#C99A5E'; const b=dir>0?x-1.4:x; S.box(b+.1,yy-.12,0,.14,.14,.7,c); S.box(b+.9,yy-.12,0,.14,.14,.7,c); S.box(b,yy-.25,.7,1.2,.5,.45,c); S.box(b+.35,yy-.2,1.15,.45,.4,.35,mbShade(c,.95)); const hx=dir>0?b+1.15:b-.3; S.box(hx,yy-.12,.9,.3,.24,.75,c); S.box(dir>0?hx+.1:hx-.15,yy-.14,1.6,.4,.28,.25,c); S.box(b+.3,yy-.28,1.15,.6,.56,.12,'#E85D75'); },{ cls:'mb-walk', inner:'mb-step' }); }
function mbgAir(S,r,P){ const v=P.v||[];
  if(v.includes('plane')) mbPlane(S,-9,21,-34,34,1,'#F4F6F8',{ tail:P.tail||'#E85D75', speed:4, delay:r() });
  if(v.includes('plane2')) mbPlane(S,-4,25,-34,34,-1,'#F4F6F8',{ tail:P.tail2||'#3D7CC9', speed:4.5, delay:r() });
  if(v.includes('heli')) mbHeli(S,-1,16,-30,30,r()<.5?1:-1,P.heliC||'#E8504A',{ delay:r() });
  if(v.includes('balloon')){ const bc=[['#FF8FAB','#FFE27A'],['#6FBF73','#FFFFFF'],['#4E8FD9','#F2C94C'],['#E8604C','#FFFFFF']]; for(let i=0;i<(P.nb||3);i++) mbBalloon(S,-9+i*7+r()*2,-8+r()*6,10+r()*6,bc[(i+P.seed)%4],{ dur:8+r()*4, delay:r()*4 }); }
  if(v.includes('kite')) mbHeli(S,2,13,-30,30,-1,'#F2C94C',{ delay:.4, speed:1.4 }); }
function mbgSky(P){ let s=mbSky(P.tod||'day',{ id:P.id, seed:P.seed });
  if(P.aur&&(MB_TOD||P.tod)==='night'){ s+=`<g class="mb-aur" opacity=".7"><path d="M0 120 Q250 40 500 110 T1000 90 L1000 150 Q750 170 500 160 T0 180Z" fill="#6FF2B8" opacity=".45"/><path d="M0 170 Q300 90 600 150 T1000 130 L1000 175 Q700 200 400 190 T0 215Z" fill="#9B7ED9" opacity=".3"/></g>`; } return s; }
function mbgEnd(S,I,P){ mbgAir(S,S.rng,P); const g=MBG_GR[P.gr]||P.gr||MBG_GR.green; return mbEnd(S,I,mbColors({ grass:g }),mbgSky(P),P.fx?mbFx(P.fx,P.seed%9+1):'',P.pl||P.t); }
function mbgStart(P,lanes){ return mbStart({ seed:P.seed, night:P.tod==='night', lanes, grass:MBG_GR[P.gr]||P.gr }); }
function mbgTrees(S,r,I,n,x0,y0,x1,y1,kind,s){ for(let i=0;i<n;i++){ const x=x0+r()*(x1-x0), y=y0+r()*(y1-y0); if(I.map[Math.floor(x)+','+Math.floor(y)]&&I.map[Math.floor(x)+','+Math.floor(y)]!=='g') continue; mbTree(S,x,y,kind,{ s:s||.7, snow:kind==='pine'&&S._snow }); } }
function mbgPlaza(S,I,x,y,w,d,t){ I.set(x,y,w,d,t||'p'); }

const MBG={
// 1) 高いビルの街（真ん中の広場に名所）
sky(P){ const { S,I,r }=mbgStart(P,[[-7,2],[4,2]]); mbXRoad(S,I,-7); mbXRoad(S,I,4);
  [[-3,-11,-7],[6,-11,-7],[-3,-5,4],[6,-5,4],[-3,6,11],[6,6,11]].forEach(([x,a,b])=>mbYRoad(S,I,x,a,b));
  I.set(XA,6,MB_NX,1,'s'); I.set(XA,-5,MB_NX,1,'s');
  [[XA,YA,-3,-7],[-1,YA,6,-7],[8,YA,XB,-7]].forEach(([a,b,c,d])=>mbgBlk(S,r,P,a,b,c,d,1));
  if(P.lm){ mbgPlaza(S,I,-1,-4,7,8,P.plaza||'p'); lmPut(S,P.lm,2.5,-.2); } else mbgBlk(S,r,P,-1,-4,6,4,.85);
  mbgBlk(S,r,P,XA,-4,-3,4,.8); mbgBlk(S,r,P,8,-4,XB,4,.8);
  [[XA,7,-3,YB],[-1,7,6,YB],[8,7,XB,YB]].forEach(([a,b,c,d])=>mbgBlk(S,r,P,a,b,c,d,.45,{ tree:.15 }));
  mbgCars(S,r,P,-7,5); mbgCars(S,r,P,4,5); if(mbgHas(P,'tram')) mbgTram(S,4.55,P.tramC||'#6FBF73');
  for(let i=0;i<8;i++) mbWalker(S,6.3+r()*.5,XA+1,XB-1,r()<.5?1:-1,r);
  return mbgEnd(S,I,P); },
// 2) 川の街（下の岸に名所）
river(P){ const { S,I,r }=mbgStart(P,[[-9,2],[-3.5,1],[-1,1],[6,2]]); mbXRoad(S,I,-9); mbXRoad(S,I,6); I.set(XA,-5,MB_NX,5,'w'); I.set(XA,-6,MB_NX,1,'s'); I.set(XA,0,MB_NX,1,'s');
  mbgBlk(S,r,P,XA,YA,XB,-9,.8); for(let x=XA+.5;x<XB;x+=2.2) mbTree(S,x,-6.8,P.tree||'round',{ s:.6 });
  if(P.lm){ mbgPlaza(S,I,XA,1,10,5,'p'); lmPut(S,P.lm,-8,3.4); mbgBlk(S,r,P,-2,1,XB,6,.75); } else mbgBlk(S,r,P,XA,1,XB,6,.75);
  if(P.lm2) lmPut(S,P.lm2,7,-1.5);
  mbgBlk(S,r,P,XA,8,XB,YB,.45,{ tree:.15 });
  mbBoat(S,-3.5,XA,XB,1,P.boat||'tour','#F4F6F8',r,{ speed:.55, roof:P.boatRoof||'#3D7CC9' }); mbBoat(S,-1,XA,XB,-1,P.boat2||'small','#F28A2E',r,{ speed:.7 });
  mbgCars(S,r,P,-9,4); mbgCars(S,r,P,6,4); if(mbgHas(P,'tram')) mbgTram(S,6.55,P.tramC||'#E8504A');
  for(let i=0;i<6;i++) mbWalker(S,.4,XA+1,XB-1,r()<.5?1:-1,r,{ speed:.25 });
  return mbgEnd(S,I,P); },
// 3) 港の街（海に船、手前に名所の岬）
harbor(P){ const pen=P.pen; const { S,I,r }=mbgStart(P,[[-4,2],[1.5,1],[5,1],[8.5,1]]); mbXRoad(S,I,-4); I.set(XA,-2,MB_NX,1,'s'); I.set(XA,-1,MB_NX,12,P.sea||'W');
  if(pen){ I.set(XA,-1,9,5,'s'); I.set(XA,3,8,1,'s'); }
  if(P.lm&&!pen){ mbgPlaza(S,I,-3,YA+2,8,5,'p'); lmPut(S,P.lm,1,-7.5); mbgBlk(S,r,P,XA,YA,-3,-4,1); mbgBlk(S,r,P,5,YA,XB,-4,1); mbgBlk(S,r,P,-3,YA,5,YA+2,.6); }
  else mbgBlk(S,r,P,XA,YA,XB,-4,1);
  if(pen) lmPut(S,P.lm,-8.5,1.5);
  if(P.lm2) lmPut(S,P.lm2,10.5,8.5);
  const bx0=pen?-3:XA; mbBoat(S,1.5,bx0,XB,1,P.b1||'ferry',P.b1c||'#F28A2E',r,{ speed:.6 }); mbBoat(S,5,pen?-4:XA,XB,-1,P.b2||'cargo','#2B3A55',r,{ speed:.3 }); mbBoat(S,8.5,XA,P.lm2?7:XB,1,P.b3||'yacht','#FFFFFF',r,{ speed:.5 }); mbBoat(S,5,pen?-4:XA,XB,1,'small','#F4F6F8',r,{ speed:.7, delay:.5 });
  mbgCars(S,r,P,-4,4); for(let i=0;i<6;i++) mbWalker(S,-1.5,XA+1,XB-1,r()<.5?1:-1,r,{ speed:.25 });
  return mbgEnd(S,I,P); },
// 4) 海辺（ホテル・ヤシ・砂浜）
beach(P){ const { S,I,r }=mbgStart(P,[[-6,2],[3.2,1],[5.4,1],[8.5,1]]); mbXRoad(S,I,-6); I.set(XA,-4,MB_NX,1,'s'); I.set(XA,0,MB_NX,3,'b'); I.set(XA,3,MB_NX,3,P.sea||'e'); I.set(XA,6,MB_NX,5,'W');
  if(P.lm){ lmPut(S,P.lm,P.lmx??-7,-8.5); mbgBlk(S,r,P,-2,YA,XB,-6,1); mbgBlk(S,r,P,XA,YA,-12,-6,1); } else mbgBlk(S,r,P,XA,YA,XB,-6,1);
  for(let x=XA+.4;x<XB;x+=1.9) mbTree(S,x,-3.4+(r()-.5)*.6,P.tree||'palm',{ s:.85 }); mbgBlk(S,r,P,XA,-2.6,XB,-.2,.25,{ house:1, tree:.35 });
  [[-9,.8,'#FF8FAB'],[-4,1.2,'#4E8FD9'],[2,.9,'#F2C94C'],[8,1.2,'#6FBF73']].forEach(([x,y,c])=>{ S.box(x,y,0,.08,.08,1.2,'#FFFFFF'); S.box(x-.6,y-.6,1.2,1.2,1.2,.15,c); S.box(x+.4,y+.3,0,1,.5,.1,'#FFFFFF'); });
  if(mbgHas(P,'surf')) for(let i=0;i<4;i++) mbSurfer(S,i%2?3.4:5.6,XA,XB,i%2?1:-1,r);
  mbBoat(S,8.5,XA,XB,1,P.b1||'yacht','#FFFFFF',r,{ speed:.5 }); mbBoat(S,5.4,XA,XB,-1,P.b2||'small','#F28A2E',r,{ speed:.6 });
  mbgCars(S,r,P,-6,3); for(let i=0;i<6;i++) mbWalker(S,1.6+r()*1.2,XA+1,XB-1,r()<.5?1:-1,r,{ speed:.2 });
  return mbgEnd(S,I,P); },
// 5) 古い街の広場
old(P){ const { S,I,r }=mbgStart(P,[[-9,2],[7,2]]); mbXRoad(S,I,-9); mbXRoad(S,I,7); mbgPlaza(S,I,-7,-7,15,13,P.plaza||'s');
  lmPut(S,P.lm,.5,-2); if(P.lm2) lmPut(S,P.lm2,-4.5,2.5);
  const P2=Object.assign({},P,{ house:P.house??0, h:P.h||[2.4,5] });
  mbgBlk(S,r,P2,XA,YA,XB,-9,1); mbgBlk(S,r,P2,XA,-7,-7,7,1,{ lot:[1,2] }); mbgBlk(S,r,P2,8,-7,XB,7,1,{ lot:[1,2] }); mbgBlk(S,r,P2,XA,9,XB,YB,.8);
  if(!P.lm2) [[-5,4],[5,4],[-5,-6],[5,-6]].forEach(([x,y])=>mbTree(S,x,y,P.tree||'round',{ s:.7 }));
  for(let i=0;i<12;i++) mbWalker(S,-6+r()*12,-7,8,r()<.5?1:-1,r,{ speed:.2 });
  mbgCars(S,r,P,-9,3); mbgCars(S,r,P,7,3); if(mbgHas(P,'tram')) mbgTram(S,-8.45,P.tramC||'#F2C94C'); if(mbgHas(P,'carriage')) mbCarriage(S,8.45,XA,XB,-1,r);
  return mbgEnd(S,I,P); },
// 6) 大きな公園（まわりにビル）
park(P){ const { S,I,r }=mbgStart(P,[[-9,2],[-.5,1],[7,2]]); mbXRoad(S,I,-9); mbXRoad(S,I,7); I.set(-9,-7,18,14,'g'); I.set(-9,-.5,18,1,'p'); I.set(2,3,5,3,'w');
  mbgBlk(S,r,P,XA,YA,XB,-9,1); mbgBlk(S,r,P,XA,-7,-9,7,.8,{ lot:[2,2] }); mbgBlk(S,r,P,9,-7,XB,7,.8,{ lot:[2,2] }); mbgBlk(S,r,P,XA,9,XB,YB,.45);
  lmPut(S,P.lm,-1,-4.2);
  for(let i=0;i<28;i++){ const x=-8.6+r()*17, y=-6.6+r()*13; const t=I.map[Math.floor(x)+','+Math.floor(y)]; if(t!=='g'&&t!==undefined) continue; if(Math.abs(y)<1.2) continue; if(x>-6&&x<4&&y<-1.3) continue; mbTree(S,x,y,P.tree||'round',{ s:.75, c:P.leaf?P.leaf[(r()*P.leaf.length)|0]:undefined }); }
  if(mbgHas(P,'carriage')){ mbCarriage(S,0,-9,9,1,r); } for(let i=0;i<6;i++) mbWalker(S,-.2+r()*.4,-9,9,r()<.5?1:-1,r,{ speed:.25 });
  mbgCars(S,r,P,-9,4); mbgCars(S,r,P,7,4);
  return mbgEnd(S,I,P); },
// 7) 自然（山・湖・森・村）
nature(P){ const { S,I,r }=mbgStart(P,[[-1,1],[2,1],[7,2]]); S._snow=P.gr==='snow'; mbXRoad(S,I,7); I.set(XA,0,13,5,P.lake||'w');
  lmPut(S,P.lm||'peaks',4,-5.5);
  const tk=P.tree||(P.gr==='snow'?'pine':'round');
  mbgTrees(S,r,I,34,XA,YA,XB,0,tk,.65+r()*.2); mbgTrees(S,r,I,14,0,0,XB,6,tk,.7);
  mbgBlk(S,r,P,1,1,XB,6,.3,{ house:1, tree:.4 }); mbgBlk(S,r,P,XA,9,XB,YB,.3,{ house:1, tree:.3 });
  if(mbgHas(P,'lift')) mbLift(S,-1,-12,-1,0,6,.8,5,'#E8504A');
  if(P.lake!=='g') mbBoat(S,2,XA,0,1,P.b1||'small','#FFFFFF',r,{ speed:.3 });
  mbgCars(S,r,P,7,3); if(mbgHas(P,'train')) mbTrain(S,7.55,XA,XB,1,0,P.trainC||'#E8504A',0,3,{ band:'#F4F6F8', speed:2 });
  return mbgEnd(S,I,P); },
// 8) 砂の街（名所・オアシス・らくだ）
desert(P){ const { S,I,r }=mbgStart(P,[[1.5,1],[5,2]]); mbXRoad(S,I,5,XA,XB,{ line:'#F4E9C8' });
  lmPut(S,P.lm,-1,-6); if(P.lm2) lmPut(S,P.lm2,9,-7);
  I.set(-12,-1,6,3,'w'); [[-12.4,-1.5],[-6.4,-1.2],[-12,2.4],[-7,2.5],[-9.5,-1.7]].forEach(([x,y])=>mbTree(S,x,y,'palm',{ s:.85 }));
  mbgCamel(S,1.5,r,1); mbgCamel(S,1.5,r,1); mbgCamel(S,1.5,r,-1);
  const P2=Object.assign({},P,{ pal:P.pal||'adobe', house:P.house??1, flat:1, roof:'tile' }); mbgBlk(S,r,P2,XA,7,XB,YB,1,{ tree:.12 }); mbgBlk(S,r,P2,0,2.6,XB,5,1,{ tree:.1 });
  mbgCars(S,r,P,5,3); return mbgEnd(S,I,P); },
// 9) 空港
airport(P){ const { S,I,r }=mbgStart(P,[[-7,3],[1,2]]); I.set(XA,-7,MB_NX,3,'a'); mbRoadLines(S,-5.5,XA,XB,'#FFFFFF'); mbXRoad(S,I,1);
  S.box(-6,-10.6,0,9,2.6,1.8,'#F2EEE6',mbWin(-6,-10.6,0,9,2.6,1.8,{ style:'band', fz:.8 })); S.box(-6.2,-10.8,1.8,9.4,3,.3,P.termC||'#4E8FD9');
  S.box(5,-10.5,0,1.2,1.2,4.5,'#F2EEE6'); S.box(4.6,-10.9,4.5,2,2,1,'#9FD3E8'); S.box(4.5,-11,5.5,2.2,2.2,.25,'#3E4650');
  S.box(-12,-3.5,0,5,3,2,'#D7DCE2'); S.box(-12.2,-3.7,2,5.4,3.4,.3,'#B8BEC6');
  if(P.lm) lmPut(S,P.lm,5,-2); else mbgTrees(S,r,I,10,-6,-3.5,12,0,P.tree||'round',.7);
  mbgBlk(S,r,P,XA,3,XB,YB,.7);
  mbRunway(S,-5.5,XA,XB,'#F4F6F8',{ tail:P.tail||'#E85D75' }); if(!(P.v||[]).includes('heli')) mbHeli(S,0,0,0,0,1,P.heliC||'#E8504A');
  mbgCars(S,r,P,1,4); return mbgEnd(S,I,P); },
// 10) お寺・神社・宮殿の街
temple(P){ const { S,I,r }=mbgStart(P,[[6,2]]); mbXRoad(S,I,6); I.set(-1,-3,3,9,'p'); I.set(-6,-10,13,7,P.court||'p');
  lmPut(S,P.lm,.5,-6.5); if(P.gate!==false) lmPut(S,P.gate||'gate',.5,3.2);
  const tk=P.tree||'sakura'; for(let y=-2;y<5;y+=1.6){ mbTree(S,-2.6,y,tk,{ s:.65 }); mbTree(S,3.2,y,tk,{ s:.65 }); }
  mbgBlk(S,r,P,XA,YA,-6,6,.5,{ house:P.house??1, tree:.3 }); mbgBlk(S,r,P,7,YA,XB,6,.5,{ house:P.house??1, tree:.3 }); mbgBlk(S,r,P,-6,-2,-3,6,.4,{ house:1, tree:.3 }); mbgBlk(S,r,P,4,-2,7,6,.4,{ house:1, tree:.3 });
  mbgBlk(S,r,P,XA,8,XB,YB,.5,{ house:P.house??1, tree:.2 });
  for(let i=0;i<8;i++) mbWalker(S,-3+r()*8,-1,2,i%2?1:-1,r,{ speed:.15 });
  mbgCars(S,r,P,6,3); return mbgEnd(S,I,P); },
// 11) 運河の街
canal(P){ const { S,I,r }=mbgStart(P,[[-8,1],[-1,1],[5,1]]); [[-9],[-2],[4]].forEach(([y])=>{ I.set(XA,y,MB_NX,2,'w'); I.set(XA,y-1,MB_NX,1,'s'); I.set(XA,y+2,MB_NX,1,'s'); });
  const P2=Object.assign({},P,{ h:[2.2,3.6], roofs:['slope','flat','crown','slope'] });
  const row=(y0,y1)=>{ for(let x=XA;x<XB-.5;){ const w=1+((r()*2)|0)*.5; const c=(MBG_PAL[P.pal]||MBG_PAL.brick)[(r()*6)|0]||'#B98B6E'; const h=P2.h[0]+r()*(P2.h[1]-P2.h[0]);
    mbTower(S,x+.05,y0+.1,w-.1,y1-y0-.2,h,c,{ style:'grid', gap:.45, fz:.8, roof:'flat', noShop:1 }); S.box(x+.1,y0+.3,h+.14,w-.2,y1-y0-.6,.6,mbShade(c,.8)); x+=w; } };
  row(YA,-10); if(P.lm) { lmPut(S,P.lm,-8,-5); row2(); } else row(-6,-3); row(1,3); row(7,YB);
  function row2(){ for(let x=-3;x<XB-.5;){ const w=1.5; const c=(MBG_PAL[P.pal]||MBG_PAL.brick)[(r()*6)|0]; mbTower(S,x+.05,-5.9,w-.1,2.8,2.2+r()*1.4,c,{ style:'grid', gap:.45, fz:.8, roof:'flat', noShop:1 }); x+=w; } }
  for(let x=XA+.5;x<XB;x+=2.8){ mbTree(S,x,3.3,'round',{ s:.5 }); }
  const bk=P.boat||'small'; mbBoat(S,-8,XA,XB,1,bk,P.bc||'#2B2B2B',r,{ speed:.4 }); mbBoat(S,-1,XA,XB,-1,bk==='small'?'tour':bk,'#F4F6F8',r,{ speed:.45, roof:'#3D7CC9' }); mbBoat(S,5,XA,XB,1,bk,P.bc||'#2B2B2B',r,{ speed:.35 }); mbBoat(S,5,XA,XB,-1,'small','#8C5A3C',r,{ speed:.4, delay:.5 });
  for(let i=0;i<5;i++) mbWalker(S,-2.6,XA+1,XB-1,r()<.5?1:-1,r,{ speed:.25 }); for(let i=0;i<5;i++) mbWalker(S,3.4,XA+1,XB-1,r()<.5?1:-1,r,{ speed:.25 });
  return mbgEnd(S,I,P); },
// 12) 畑と風車の村
farm(P){ const { S,I,r }=mbgStart(P,[[6,2]]); mbXRoad(S,I,6); I.set(XA,YA,9,8,'f'); I.set(-3,YA,7,5,P.crop||'c'); I.set(XA,0,8,5,P.crop||'c'); I.set(6,-3,7,7,'f');
  if(P.lm) lmPut(S,P.lm,8,-8); else [[6,-9],[10,-7]].forEach(([x,y])=>mbTurbine(S,x,y,7));
  for(let i=0;i<70;i++){ const x=XA+r()*MB_NX, y=YA+r()*16; const t=I.map[Math.floor(x)+','+Math.floor(y)]; if(t==='c') S.box(x,y,0,.16,.16,.5+r()*.4,P.cropC||'#5FA84E'); if(t==='f'&&r()<.5) S.box(x,y,0,.25,.25,.2,P.flower||'#F2C94C'); }
  mbgBlk(S,r,P,-3,-5,6,0,.3,{ house:1, tree:.3 }); mbgBlk(S,r,P,-4,0,6,6,.3,{ house:1, tree:.3 }); mbgBlk(S,r,P,XA,8,XB,YB,.3,{ house:1, tree:.3 });
  mbMove(S,6.55,XA,XB,1,.5,.2,(x,y)=>{ S.box(x-1.2,y-.3,.2,1.2,.6,.5,'#E8504A'); S.box(x-.9,y-.25,.7,.6,.5,.5,'#BFE4F7'); S.box(x-1.3,y-.35,0,.5,.1,.5,'#2B2B2B'); S.box(x-.4,y-.32,0,.3,.1,.3,'#2B2B2B'); });
  mbgCars(S,r,P,6,2); return mbgEnd(S,I,P); },
// 13) ロケットの発射場
rocket(P){ const { S,I,r }=mbgStart(P,[[1,2],[6.5,1]]); mbXRoad(S,I,1); I.set(-2,-10,12,9,'x'); I.set(XA,4,MB_NX,2,'b'); I.set(XA,6,MB_NX,5,'W');
  mbLaunchPad(S,4,-6,{ empty:1 }); S.box(-1,-9.6,0,3,2.4,4.6,'#F4F6F8',mbWin(-1,-9.6,0,3,2.4,4.6,{ style:'band', fz:.9 })); S.box(-.6,-9.2,4.6,2.2,1.6,.4,P.termC||'#3D7CC9');
  mbgTrees(S,r,I,36,XA,YA,XB,0,P.tree||'round',.7); mbgBlk(S,r,P,XA,-1,-3,1,.3,{ house:1 });
  mbRocketLaunch(S,4,-6,{ s:2, big:1, h:26, dur:16, delay:7, z0:.3 });
  mbgCars(S,r,P,1,3); for(let i=0;i<6;i++) mbWalker(S,4.5+r()*1.2,XA+1,XB-1,r()<.5?1:-1,r,{ speed:.15 }); mbBoat(S,7,XA,XB,1,'small','#F4F6F8',r,{ speed:.5 });
  return mbgEnd(S,I,P); },
// 14) 海をわたる大きな橋
bridge(P){ const { S,I,r }=mbgStart(P,[[-6.5,1],[-1,2],[5,1]]); I.set(XA,-6,MB_NX,11,P.sea||'W'); I.set(XA,-8,MB_NX,2,'s'); I.set(XA,5,MB_NX,1,'s');
  const bc=P.bridgeC||'#D9533F', zb=1.4;
  for(let x=XA;x<XB;x+=2.5) S.box(x+.6,-.35,-.6,.7,.7,2,'#C9CED4',null,{ band:S.laneBand(0)-.2 });
  S.box(XA,-1,zb-.25,MB_NX,2,.25,'#9AA0A8',null,{ band:S.laneBand(0)-.1, k:-99 }); mbRoadLines(S,0,XA,XB);
  const tw=[-6,5]; tw.forEach(tx=>{ S.box(tx-.4,-1.6,-.6,.8,.6,13,bc,null,{ band:S.laneBand(-1)-.05 }); S.box(tx-.4,1,-.6,.8,.6,13,bc,null,{ band:S.laneBand(1.5)+.1 }); S.box(tx-.4,-1.6,10,.8,3.2,.6,bc,null,{ band:S.laneBand(1.5)+.11 }); S.box(tx-.4,-1.6,6,.8,3.2,.5,bc,null,{ band:S.laneBand(1.5)+.11 }); });
  const cab=(yy,band)=>{ let s=''; const pts=[]; for(let x=XA;x<=XB;x+=.5){ const z=(x<tw[0])?zb+(12-zb)*Math.pow((x-XA)/(tw[0]-XA),2):(x>tw[1])?zb+(12-zb)*Math.pow((XB-x)/(XB-tw[1]),2):zb+.6+(12-zb-.6)*Math.pow((x-(tw[0]+tw[1])/2)/((tw[1]-tw[0])/2),2); const q=S.p(x,yy,z); pts.push(F1(q[0])+','+F1(q[1])); }
    s+=`<polyline points="${pts.join(' ')}" fill="none" stroke="${bc}" stroke-width="2.4"/>`; S.deco(band,0,s); };
  cab(-1.3,S.laneBand(-1)-.04); cab(1.3,S.laneBand(1.5)+.12);
  mbMove(S,-.45,XA,XB,1,1.4,.1,mbCarDraw(S,'car','#F2F2F2',1,zb)); mbMove(S,-.45,XA,XB,1,1.4,.6,mbCarDraw(S,'bus',P.bus||'#4E8FD9',1,zb)); mbMove(S,.45,XA,XB,-1,1.2,.3,mbCarDraw(S,'car','#E85D75',-1,zb)); mbMove(S,.45,XA,XB,-1,1.4,.8,mbCarDraw(S,'truck','#F2C94C',-1,zb));
  mbgBlk(S,r,P,XA,YA,XB,-8,1); mbgBlk(S,r,P,XA,6,XB,YB,.5,{ tree:.2 });
  mbBoat(S,-6.5,XA,XB,1,P.b1||'yacht','#FFFFFF',r,{ speed:.45 }); mbBoat(S,5,XA,XB,-1,P.b2||'ferry','#F28A2E',r,{ speed:.5 });
  return mbgEnd(S,I,P); },
// 15) 雪と氷の街（オーロラ）
ice(P){ P.gr=P.gr||'snow'; const { S,I,r }=mbgStart(P,[[2,1],[6,2]]); S._snow=1; mbXRoad(S,I,6); I.set(XA,0,MB_NX,4,'W');
  lmPut(S,P.lm||'peaks',-2,-6); mbgTrees(S,r,I,24,XA,YA,XB,-1,'pine',.6);
  const P2=Object.assign({},P,{ pal:P.pal||'nordic', house:1, roof:'dark', gr:'snow' }); mbgBlk(S,r,P2,XA,8,XB,YB,1,{ tree:.15 }); mbgBlk(S,r,P2,6,-2,XB,0,1,{ tree:0 });
  for(let x=-10;x<10;x+=5) S.box(x,1+r()*1.5,-.4,1.6+r(),1.2,.5+r()*.4,'#E8F4FA');
  mbBoat(S,2,XA,XB,1,'small','#E8504A',r,{ speed:.35 }); mbgCars(S,r,P,6,2);
  return mbgEnd(S,I,P); },
};
// 型から絵をつくる
function mbGenView(C,v,i){ const P=Object.assign({},C.d||{},v); P.seed=P.seed||(mbHash(C.id.length*31+i*7,C.id.charCodeAt(0)*13+C.id.charCodeAt(C.id.length-1))*1e6|0)+i*101+1; P.id=C.id+i; return (MBG[P.k]||MBG.sky)(P); }
// ===== 街ブラ：街のデータ（日本） =====
// W(id, 名前, 国・地方, 国コード, 緯度, 経度, タイムゾーン, 街の基本, [[型, 設定, 題, ひとこと, 名札, 住所], ×3])
const MB_WL=[];
function W(id,name,area,cc,la,lo,tz,d,vs){ MB_WL.push({ id, name, area, cc, la, lo, tz, d, vs }); }
const TJ='Asia/Tokyo';
W('hokkaido','北海道・富良野','日本・北海道','jp',43.34,142.38,TJ,{ pal:'jp', roof:'mix' },[
 ['farm',{ crop:'f', flower:'#B07AD9', cropC:'#9B7ED9', v:['balloon'] },'ラベンダー畑','むらさき色のお花畑が、どこまでも広がります。','富良野・中富良野','北海道空知郡中富良野町付近'],
 ['nature',{ lm:'peaks', lake:'e', v:['train'], trainC:'#6FBF73' },'青い池と十勝岳','山のふもとに青い池。のんびり列車が走ります。','美瑛・白金','北海道上川郡美瑛町白金付近'],
 ['ice',{ lm:'peaks', pal:'wood', fx:'snow' },'雪の丘と小さな家','真っ白な雪の中に、あかりのともる家。','美瑛・美馬牛','北海道上川郡美瑛町美馬牛付近']]);
W('osaka','大阪','日本・大阪','jp',34.69,135.5,TJ,{ pal:'asia' },[
 ['temple',{ lm:['castleJP',{ gold:1 }], gate:false, house:0, pal:'glass', h:[4,9], fx:'petal' },'大阪城と桜','金のかざりが光るお城。まわりは桜でいっぱい。','大阪城公園','大阪府大阪市中央区大阪城付近'],
 ['river',{ pal:'color', sign:1, h:[3,7], boat:'tour', boatRoof:'#E8504A' },'道頓堀の川','光る看板がいっぱい。川を遊覧船が進みます。','大阪・道頓堀','大阪府大阪市中央区道頓堀1丁目付近'],
 ['harbor',{ lm:'bigwheel', pal:'glass', b1:'ferry', v:['heli'] },'港の大観覧車','海の近くの大きな観覧車。船がゆっくり進みます。','大阪・天保山','大阪府大阪市港区海岸通1丁目付近']]);
W('aichi','愛知・名古屋','日本・愛知','jp',35.18,136.9,TJ,{ pal:'glass' },[
 ['sky',{ lm:['castleJP',{ gold:1 }], h:[5,14], v:['plane'] },'名古屋城と金のしゃちほこ','屋根の上で、金のしゃちほこが光ります。','名古屋城','愛知県名古屋市中区本丸付近'],
 ['park',{ lm:['tvtower',{ cols:['#C9CED4','#E8504A'] }], h:[4,10] },'テレビ塔と久屋大通','公園のまんなかに、古いテレビ塔。','名古屋・栄','愛知県名古屋市中区錦3丁目付近'],
 ['airport',{ pal:'white', tail:'#3D7CC9' },'海の上の空港','飛行機が次々に飛びたっていきます。','中部国際空港','愛知県常滑市セントレア付近']]);
W('fukuoka','福岡','日本・福岡','jp',33.59,130.4,TJ,{ pal:'glass' },[
 ['beach',{ lm:['needle',{ h:16, c:'#BFD8EE' }], v:['plane'] },'海辺のタワー','ガラスの高いタワーと、白い砂浜。','福岡・百道浜','福岡県福岡市早良区百道浜2丁目付近'],
 ['river',{ pal:'color', sign:1, h:[3,8] },'中洲の川','夜になると、川ぞいに屋台がならびます。','福岡・中洲','福岡県福岡市博多区中洲1丁目付近'],
 ['temple',{ lm:'templeJP', gate:['torii',{ s:.8 }], tree:'round', pal:'jp', roof:'dark' },'太宰府の天満宮','梅の木と赤い鳥居。学問の神さまのお宮です。','太宰府天満宮','福岡県太宰府市宰府4丁目付近']]);
W('okinawa','沖縄・那覇','日本・沖縄','jp',26.21,127.68,TJ,{ gr:'tropic', pal:'white', tree:'palm', roof:'red' },[
 ['temple',{ lm:'shuri', gate:'gate', oki:1 },'首里城','赤いお城と、ヤシの木の町。','那覇・首里','沖縄県那覇市首里金城町付近'],
 ['old',{ lm:'merlionfountain', pal:'pastel', h:[2,4], sign:1 },'国際通りのにぎわい','カラフルなお店がならぶ、にぎやかな通り。','那覇・国際通り','沖縄県那覇市牧志付近'],
 ['beach',{ v:['surf'], h:[3,7] },'美ら海の浜','すきとおる青い海。水族館もすぐ近く。','本部・美ら海','沖縄県国頭郡本部町石川付近']]);
W('shiga','滋賀','日本・滋賀','jp',35.0,135.87,TJ,{ pal:'jp' },[
 ['nature',{ lm:['peaks',{ snow:false }], b1:'yacht' },'琵琶湖とヨット','日本でいちばん大きな湖。ヨットがすいすい。','琵琶湖・大津','滋賀県大津市浜大津付近'],
 ['temple',{ lm:'castleJP', gate:false, fx:'petal' },'彦根城と桜','白いお城と、ピンクの桜。','彦根城','滋賀県彦根市金亀町付近'],
 ['bridge',{ house:1, bridgeC:'#E8E4DA', sea:'w' },'湖をわたる大きな橋','琵琶湖の上を、車がわたっていきます。','琵琶湖大橋','滋賀県守山市今浜町付近']]);
W('wakayama','和歌山','日本・和歌山','jp',34.23,135.17,TJ,{ pal:'jp' },[
 ['temple',{ lm:['pagoda',{ n:3, wall:'#E8503A' }], gate:['torii'], tree:'round', court:'g' },'那智の三重塔','深い森の中に、赤い三重塔がたっています。','那智山','和歌山県東牟婁郡那智勝浦町那智山付近'],
 ['beach',{ pal:'white', h:[3,8] },'白良浜','まっ白な砂浜と、青い海。','白浜・白良浜','和歌山県西牟婁郡白浜町付近'],
 ['temple',{ lm:'castleJP', gate:false, tree:'round' },'和歌山城','街のまんなかの、白いお城。','和歌山城','和歌山県和歌山市一番丁付近']]);
W('miyagi','宮城・仙台','日本・宮城','jp',38.27,140.87,TJ,{ pal:'asia' },[
 ['park',{ lm:['clock',{ c:'#E9DCC8', h:6 }], h:[3,9] },'杜の都のけやき並木','緑の木がいっぱいの、やさしい街。','仙台・定禅寺通','宮城県仙台市青葉区国分町付近'],
 ['harbor',{ house:1, pal:'jp', b1:'tour', lm2:['pagoda',{ n:2 }] },'松島の島めぐり','小さな島がたくさん。遊覧船でめぐります。','松島','宮城県宮城郡松島町松島付近'],
 ['temple',{ lm:['templeJP',{ w:'#2B2B2E', roof:'#3B3B3E' }], gate:['torii'], tree:'pine' },'大崎八幡宮','黒と金の、りっぱなお宮。','大崎八幡宮','宮城県仙台市青葉区八幡4丁目付近']]);
W('saitama','埼玉','日本・埼玉','jp',35.86,139.65,TJ,{ pal:'glass' },[
 ['old',{ lm:['clock',{ c:'#5A4A42', h:6, roof:'#2B2B2E' }], pal:'wood', house:1, roof:'dark', plaza:'p' },'小江戸・川越の時の鐘','黒い蔵の町に、木の鐘つき堂。','川越・幸町','埼玉県川越市幸町付近'],
 ['sky',{ lm:'stadium', h:[4,10] },'さいたま新都心','大きなアリーナと、ガラスのビル。','さいたま新都心','埼玉県さいたま市中央区新都心付近'],
 ['nature',{ lm:['peaks',{ snow:false }], v:['train'], trainC:'#3D7CC9', pal:'jp' },'長瀞の川くだり','岩の間を、舟がくだっていきます。','長瀞','埼玉県秩父郡長瀞町長瀞付近']]);
W('chiba','千葉','日本・千葉','jp',35.6,140.12,TJ,{ pal:'glass' },[
 ['airport',{ tail:'#E85D75' },'成田の空港','世界中へ、飛行機が飛びたちます。','成田空港','千葉県成田市古込付近'],
 ['beach',{ v:['surf'], pal:'white', house:1, tree:'pine' },'九十九里浜','長い長い砂浜で、サーフィン。','九十九里浜','千葉県山武郡九十九里町付近'],
 ['harbor',{ lm:'stadium', h:[5,12] },'幕張の海とビル','海の前の、大きなホールとビル。','幕張新都心','千葉県千葉市美浜区中瀬付近']]);
W('kanagawa','神奈川・横浜','日本・神奈川','jp',35.44,139.64,TJ,{ pal:'glass' },[
 ['harbor',{ lm:'bigwheel', h:[6,14], b1:'tour' },'みなとみらいの観覧車','海の前の大観覧車と、高いビル。','横浜・みなとみらい','神奈川県横浜市西区みなとみらい2丁目付近'],
 ['old',{ lm:['hall',{ w:'#D0342C', roof:'#3D9A5E' }], pal:'color', sign:1, h:[2.5,5] },'中華街の門','赤と緑の門。おいしいにおいがします。','横浜中華街','神奈川県横浜市中区山下町付近'],
 ['temple',{ lm:'buddha', gate:false, tree:'round', pal:'jp' },'鎌倉の大仏','大きな大仏さまが、しずかにすわっています。','鎌倉・長谷','神奈川県鎌倉市長谷4丁目付近']]);
W('hiroshima','広島','日本・広島','jp',34.39,132.46,TJ,{ pal:'jp' },[
 ['harbor',{ lm:['pagoda',{ n:5 }], lm2:['torii',{ s:1.2 }], house:1, roof:'dark', b1:'ferry' },'宮島の海の鳥居','海にうかぶ、大きな赤い鳥居。','宮島・厳島神社','広島県廿日市市宮島町付近'],
 ['temple',{ lm:['castleJP',{ black:1 }], gate:false, tree:'round' },'広島城','黒い板のお城。鯉城ともよばれます。','広島城','広島県広島市中区基町付近'],
 ['bridge',{ house:1, bridgeC:'#F2F2F2' },'しまなみ海道','島と島をつなぐ、白い大きな橋。','しまなみ海道・尾道','広島県尾道市向島町付近']]);
W('oita','大分','日本・大分','jp',33.24,131.61,TJ,{ pal:'jp' },[
 ['nature',{ lm:'volcano', house:1 },'別府の湯けむり','山から湯けむりがもくもく。温泉の町です。','別府・鉄輪','大分県別府市鉄輪付近'],
 ['nature',{ lm:['peaks',{ snow:false }], pal:'wood', v:['balloon'] },'由布岳と金鱗湖','山のふもとの、しずかな湖。','湯布院','大分県由布市湯布院町川上付近'],
 ['harbor',{ pal:'asia', b1:'ferry' },'別府湾の港','大きなフェリーが、港に入ってきます。','別府港','大分県別府市汐見町付近']]);
W('kyoto','京都','日本・京都','jp',35.01,135.77,TJ,{ pal:'jp', roof:'dark', house:1 },[
 ['temple',{ lm:'kinkaku', court:'w', gate:false, tree:'round' },'金閣寺','池にうつる、金色のお寺。','京都・金閣寺','京都府京都市北区金閣寺町付近'],
 ['temple',{ lm:['pagoda',{ n:5 }], gate:['torii'], fx:'petal' },'八坂の塔と桜','石だたみの坂の上に、五重塔。','京都・東山','京都府京都市東山区八坂上町付近'],
 ['temple',{ lm:'templeJP', gate:['torii',{ s:.9 }], tree:'round' },'伏見稲荷の鳥居','赤い鳥居が、山へとつづきます。','伏見稲荷大社','京都府京都市伏見区深草藪之内町付近']]);
// ===== 街ブラ：街のデータ（アジア・中東） =====
W('beijing','北京','中国','cn',39.9,116.4,'Asia/Shanghai',{ pal:'asia' },[
 ['temple',{ lm:'forbidden', gate:false, house:1, roof:'tile', tree:'round', court:'s' },'天安門と古い宮殿','赤いかべと、黄色い屋根の大きな宮殿。','北京・天安門','中国 北京市 東城区 天安門付近'],
 ['nature',{ lm:'greatwall', pal:'stone', house:1, tree:'round' },'山をこえる長い城壁','山の上を、どこまでも城壁がつづきます。','万里の長城・八達嶺','中国 北京市 延慶区 八達嶺付近'],
 ['sky',{ pal:'glass', h:[6,15], lm:['hall',{ w:'#C8302C', roof:'#3D9A5E' }], v:['plane'] },'高いビルと赤い門','新しいビルの間に、むかしの門。','北京・国貿','中国 北京市 朝陽区 建国門外付近']]);
W('shanghai','上海','中国','cn',31.23,121.47,'Asia/Shanghai',{ pal:'glass' },[
 ['river',{ lm:['needle',{ h:16, balls:1, bc:'#E86FA5', c:'#E9EEF4' }], lm2:'stack', h:[6,15], boat:'tour', boatRoof:'#E8504A' },'川の向こうの未来の街','ピンクの玉のタワーと、高いビル。','上海・外灘','中国 上海市 黄浦区 中山東一路付近'],
 ['old',{ lm:['hall',{ w:'#C8302C', roof:'#3B3B3E' }], pal:'stone', house:1, roof:'dark', h:[2,4] },'古い庭園の町','池と石の橋。むかしの家がならびます。','上海・豫園','中国 上海市 黄浦区 安仁街付近'],
 ['harbor',{ pal:'glass', h:[6,14], b2:'cargo' },'大きな港','大きな貨物船が、たくさん行き来します。','上海・浦東','中国 上海市 浦東新区 陸家嘴付近']]);
W('guilin','桂林','中国','cn',25.27,110.29,'Asia/Shanghai',{ pal:'asia', house:1, roof:'dark' },[
 ['nature',{ lm:'sugarloaf', b1:'small' },'とんがり山と川くだり','ふしぎな形の山の間を、舟が進みます。','桂林・漓江','中国 広西チワン族自治区 桂林市 陽朔付近'],
 ['farm',{ lm:'sugarloaf', crop:'c', v:['balloon'] },'山と田んぼ','とんがり山のふもとに、緑の田んぼ。','陽朔・十里画廊','中国 広西チワン族自治区 桂林市 陽朔県付近'],
 ['river',{ lm:['pagoda',{ n:7, wall:'#E8C25A', roof:'#8C5A3C' }], house:1 },'川ぞいの塔','池にうつる、金色の塔。','桂林・日月双塔','中国 広西チワン族自治区 桂林市 杉湖付近']]);
W('hongkong','香港','香港','hk',22.3,114.17,'Asia/Hong_Kong',{ pal:'glass' },[
 ['harbor',{ h:[8,18], b1:'ferry', b1c:'#3D9A5E', b3:'yakata', v:['heli'] },'ビクトリア・ハーバー','海のむこうに、ぎっしりの高いビル。','香港・尖沙咀','香港 九龍 尖沙咀付近'],
 ['sky',{ pal:'color', sign:1, h:[5,12], v:['tram'], tramC:'#3D9A5E', cars:['taxi','bus','taxi'], taxi:'#E8504A' },'看板の街と2階建て電車','カラフルな看板の下を、緑の電車が走ります。','香港・旺角','香港 九龍 旺角付近'],
 ['nature',{ lm:'buddha', pal:'asia', house:1, v:['lift'] },'山の上の大仏','ロープウェイで、大きな大仏さまに会いに行きます。','香港・ランタオ島','香港 新界 ランタオ島 昂坪付近']]);
W('macau','マカオ','マカオ','mo',22.2,113.55,'Asia/Macau',{ pal:'pastel' },[
 ['old',{ lm:['cathedral',{ c:'#E6DDC8' }], plaza:'s', h:[2,4] },'石だたみの広場','波もようの石だたみと、パステル色の建物。','マカオ・セナド広場','マカオ 大堂區 セナド広場付近'],
 ['sky',{ lm:['needle',{ h:17 }], pal:'glass', h:[5,11], plaza:'s' },'マカオタワー','空にのびる白いタワー。','マカオタワー','マカオ 南灣 マカオタワー付近'],
 ['bridge',{ pal:'pastel', bridgeC:'#E8E4DA' },'海の上の長い橋','海をわたる、長い長い橋。','マカオ・タイパ大橋','マカオ タイパ大橋付近']]);
W('taipei','台北','台湾','tw',25.03,121.56,'Asia/Taipei',{ pal:'asia' },[
 ['sky',{ lm:'stack', h:[4,10], v:['plane'] },'竹のような高いタワー','竹の節のような形の、とても高いビル。','台北・信義','台湾 台北市 信義区 信義路5段付近'],
 ['temple',{ lm:['hall',{ w:'#F2EEE6', roof:'#3D7CC9', base:'#E6E1D6' }], gate:false, court:'s', tree:'round' },'青い屋根の記念堂','白いかべに、青い屋根。広い広場。','台北・中正紀念堂','台湾 台北市 中正区 中山南路付近'],
 ['old',{ lm:['hall',{ w:'#C8302C', roof:'#3B3B3E' }], pal:'brick', sign:1, h:[2,4] },'山の町のちょうちん','坂道に、赤いちょうちんがゆれます。','九份','台湾 新北市 瑞芳区 九份付近']]);
W('seoul','ソウル','韓国','kr',37.57,126.98,'Asia/Seoul',{ pal:'asia' },[
 ['temple',{ lm:['hall',{ w:'#C8302C', roof:'#3B3B3E', two:1 }], gate:false, court:'s', tree:'round', house:0, h:[4,10] },'古い宮殿とビル','むかしの宮殿のうしろに、山とビル。','ソウル・景福宮','韓国 ソウル特別市 鍾路区 世宗路付近'],
 ['nature',{ lm:['needle',{ h:10, c:'#F2EEE6' }], pal:'glass', tree:'round', house:0, h:[3,8] },'山の上のタワー','緑の山の上に、白いタワー。','ソウル・南山','韓国 ソウル特別市 龍山区 南山付近'],
 ['river',{ pal:'glass', h:[5,13], boat:'tour' },'大きな川と橋','広い川ぞいに、マンションがならびます。','ソウル・汝矣島','韓国 ソウル特別市 永登浦区 汝矣島付近']]);
W('busan','釜山','韓国','kr',35.18,129.08,'Asia/Seoul',{ pal:'glass' },[
 ['beach',{ h:[6,14], v:['surf'] },'海雲台ビーチ','高いマンションと、広い砂浜。','釜山・海雲台','韓国 釜山広域市 海雲台区 中洞付近'],
 ['old',{ pal:'pastel', house:1, roof:'blue', lm:'merlionfountain' },'カラフルな坂の村','山の斜面に、カラフルな小さな家。','釜山・甘川文化村','韓国 釜山広域市 沙下区 甘川洞付近'],
 ['bridge',{ h:[5,12], bridgeC:'#E8E4DA' },'光る大きな橋','海の上の大きな橋。夜は光ります。','釜山・広安大橋','韓国 釜山広域市 水営区 広安洞付近']]);
W('ulaanbaatar','ウランバートル','モンゴル','mn',47.92,106.92,'Asia/Ulaanbaatar',{ pal:'asia', gr:'dry' },[
 ['farm',{ lm:'igloo', crop:'f', flower:'#F2F2F2', cropC:'#A9C46A', house:1 },'草原の白いテント','大草原に、白いまるいテントが点々と。','テレルジ国立公園','モンゴル トゥブ県 テレルジ付近'],
 ['sky',{ pal:'asia', h:[3,9], lm:['hall',{ w:'#F2EEE6', roof:'#3D7CC9' }] },'大きな広場の街','広場のまわりに、新しいビル。','ウランバートル・スフバートル広場','モンゴル ウランバートル市 スフバートル区付近'],
 ['nature',{ lm:['peaks',{ snow:false }], gr:'dry', house:1 },'山と草原','どこまでも広い空と草原。','ウランバートル郊外','モンゴル ウランバートル市 郊外付近']]);
W('bangkok','バンコク','タイ','th',13.75,100.5,'Asia/Bangkok',{ pal:'asia', gr:'tropic', tree:'palm' },[
 ['river',{ lm:'wat', boat:'tour', boatRoof:'#F28A2E', h:[5,12] },'川ぞいの暁の寺','白くかがやく塔の寺と、行き交う船。','バンコク・ワットアルン','タイ バンコク都 バンコクヤイ区付近'],
 ['temple',{ lm:['wat',{ c:'#F2C94C' }], gate:false, court:'s', tree:'palm', house:0, h:[2,4] },'金色の王宮','金色の塔と、カラフルな屋根。','バンコク・王宮','タイ バンコク都 プラナコーン区付近'],
 ['sky',{ pal:'glass', sign:1, h:[6,15], cars:['car','taxi','bus'], taxi:'#E86FA5' },'にぎやかなビル街','ピンクのタクシーが、たくさん走ります。','バンコク・サイアム','タイ バンコク都 パトゥムワン区付近']]);
W('phuket','プーケット','タイ','th',7.88,98.39,'Asia/Bangkok',{ gr:'tropic', pal:'white', tree:'palm' },[
 ['beach',{ v:['surf'], h:[3,8] },'パトンビーチ','ヤシの木と、青い海。','プーケット・パトン','タイ プーケット県 カトゥー郡 パトン付近'],
 ['temple',{ lm:'buddha', gate:false, court:'g', house:1, roof:'red' },'丘の上の白い大仏','丘の上から、海を見守る大仏さま。','プーケット・ビッグブッダ','タイ プーケット県 カロン付近'],
 ['harbor',{ pal:'pastel', house:1, roof:'red', b1:'small', b2:'yacht' },'島めぐりの港','小さな船で、まわりの島へ。','プーケット・チャロン湾','タイ プーケット県 チャロン付近']]);
W('hanoi','ハノイ','ベトナム','vn',21.03,105.85,'Asia/Ho_Chi_Minh',{ pal:'pastel', gr:'tropic' },[
 ['park',{ lm:['pagoda',{ n:3, wall:'#E8B84A', roof:'#8C5A3C' }], h:[3,6] },'湖のまんなかの塔','湖にうかぶ小さな塔と、まわりの並木。','ハノイ・ホアンキエム湖','ベトナム ハノイ市 ホアンキエム区付近'],
 ['old',{ lm:'merlionfountain', h:[2.5,5], sign:1, cars:['car','car','bus'] },'旧市街のバイク','せまい通りを、バイクがいっぱい走ります。','ハノイ・旧市街','ベトナム ハノイ市 ハンガイ通り付近'],
 ['nature',{ lm:'sugarloaf', lake:'e', house:1, b1:'yakata' },'海のとんがり岩','エメラルドの海に、たくさんの岩の島。','ハロン湾','ベトナム クアンニン省 ハロン市付近']]);
W('hochiminh','ホーチミン','ベトナム','vn',10.82,106.63,'Asia/Ho_Chi_Minh',{ pal:'pastel', gr:'tropic' },[
 ['old',{ lm:['cathedral',{ c:'#C9876A' }], h:[3,6] },'赤レンガの教会','赤いレンガの大きな教会と、緑の公園。','ホーチミン・聖母教会','ベトナム ホーチミン市 1区 コンサー通り付近'],
 ['sky',{ lm:['needle',{ h:14, c:'#9FB8D6' }], pal:'glass', h:[5,12] },'川ぞいの高いビル','ハスの花のような形の、高いビル。','ホーチミン・1区','ベトナム ホーチミン市 1区 ハイバーチュン通り付近'],
 ['river',{ house:1, roof:'red', boat:'small', boat2:'small', tree:'palm' },'メコン川の村','ヤシの木と、小さな舟の村。','メコンデルタ','ベトナム ティエンザン省 ミトー付近']]);
W('danang','ダナン','ベトナム','vn',16.05,108.2,'Asia/Ho_Chi_Minh',{ pal:'white', gr:'tropic', tree:'palm' },[
 ['beach',{ h:[5,12], v:['surf'] },'長いビーチ','白い砂浜が、ずっとつづきます。','ダナン・ミーケビーチ','ベトナム ダナン市 ソンチャー区付近'],
 ['bridge',{ bridgeC:'#E8C25A', pal:'glass', h:[5,12] },'金色の橋','川をわたる、金色の竜の橋。','ダナン・ロン橋','ベトナム ダナン市 ハイチャウ区付近'],
 ['canal',{ pal:'color', boat:'small', bc:'#E8B84A' },'ちょうちんの古い町','川にうつる、色とりどりのちょうちん。','ホイアン旧市街','ベトナム クアンナム省 ホイアン市付近']]);
W('siemreap','シェムリアップ','カンボジア','kh',13.36,103.86,'Asia/Phnom_Penh',{ pal:'adobe', gr:'tropic', tree:'palm' },[
 ['temple',{ lm:'angkor', gate:false, court:'w', house:1, roof:'red' },'池にうつる遺跡','5本の塔が、池にさかさにうつります。','アンコール・ワット','カンボジア シェムリアップ州 アンコール遺跡付近'],
 ['nature',{ lm:'angkor', lake:'w', house:1, v:['balloon'] },'森の中の遺跡','気球から、森の中の遺跡をながめます。','アンコール・トム','カンボジア シェムリアップ州 アンコール・トム付近'],
 ['river',{ house:1, roof:'red', boat:'small' },'水の上の村','高い柱の上に、家がならびます。','トンレサップ湖','カンボジア シェムリアップ州 チョンクニア付近']]);
W('luangprabang','ルアンパバーン','ラオス','la',19.89,102.13,'Asia/Vientiane',{ pal:'white', house:1, roof:'red', gr:'tropic' },[
 ['temple',{ lm:['wat',{ c:'#F2E3C4' }], gate:false, tree:'palm' },'お坊さんの町','オレンジの衣のお坊さんが歩きます。','ルアンパバーン・ワットシェントーン','ラオス ルアンパバーン県 ルアンパバーン付近'],
 ['river',{ boat:'yakata', boat2:'small' },'メコン川の船','ゆったり流れる川を、長い船が進みます。','ルアンパバーン・メコン川','ラオス ルアンパバーン県 メコン川付近'],
 ['nature',{ lm:['peaks',{ snow:false }], lake:'e' },'エメラルドの滝つぼ','森の中の、青緑の水たまり。','クアンシーの滝','ラオス ルアンパバーン県 クアンシー付近']]);
W('yangon','ヤンゴン','ミャンマー','mm',16.8,96.16,'Asia/Yangon',{ pal:'stone', gr:'tropic' },[
 ['temple',{ lm:'stupa', gate:false, court:'s', tree:'palm' },'金色の大きな塔','空にかがやく、金色の大きな塔。','ヤンゴン・シュエダゴン','ミャンマー ヤンゴン市 シングッタヤ付近'],
 ['park',{ lm:['stupa',{ c:'#E8B84A' }], h:[3,6] },'湖のほとりの公園','湖のむこうに、金色の塔が見えます。','ヤンゴン・カンドージー湖','ミャンマー ヤンゴン市 カンドージー湖付近'],
 ['farm',{ lm:'stupa', crop:'f', flower:'#E8B84A', v:['balloon'], gr:'dry' },'たくさんの塔の平原','平原に、塔がたくさん。気球がうかびます。','バガン','ミャンマー マンダレー地方 バガン付近']]);
W('kualalumpur','クアラルンプール','マレーシア','my',3.15,101.71,'Asia/Kuala_Lumpur',{ pal:'glass', gr:'tropic', tree:'palm' },[
 ['sky',{ lm:'twin', h:[6,14], v:['plane'] },'ふたごの高いタワー','2本のタワーが、橋でつながっています。','クアラルンプール・KLCC','マレーシア クアラルンプール ジャラン・アンパン付近'],
 ['old',{ lm:['mosque',{ c:'#F2EEE6', dc:'#C99A5E' }], pal:'adobe', h:[2.5,5] },'時計塔とモスク','むかしの建物と、まるい屋根。','クアラルンプール・ムルデカ広場','マレーシア クアラルンプール ムルデカ広場付近'],
 ['nature',{ lm:['peaks',{ snow:false }], pal:'color', house:1 },'カラフルな洞くつの階段','山の洞くつへ、虹色の階段がつづきます。','バトゥ洞窟','マレーシア セランゴール州 バトゥ付近']]);
W('jakarta','ジャカルタ','インドネシア','id',-6.2,106.85,'Asia/Jakarta',{ pal:'glass', gr:'tropic', tree:'palm' },[
 ['park',{ lm:['obelisk'], h:[6,13] },'広場の記念塔','広い公園のまんなかに、高い塔。','ジャカルタ・独立記念塔','インドネシア ジャカルタ 中央ジャカルタ付近'],
 ['old',{ lm:['clock',{ c:'#F2EEE6', h:5, roof:'#C8483C' }], pal:'white', h:[2,4], roof:'red' },'古い港町の広場','白いむかしの建物がならぶ広場。','ジャカルタ・コタ','インドネシア ジャカルタ 西ジャカルタ コタ付近'],
 ['harbor',{ pal:'color', house:1, b2:'cargo', b1:'small' },'木の船の港','色とりどりの木の船が、港にならびます。','ジャカルタ・スンダクラパ港','インドネシア ジャカルタ 北ジャカルタ付近']]);
W('bali','バリ島','インドネシア','id',-8.65,115.22,'Asia/Makassar',{ gr:'tropic', pal:'adobe', tree:'palm', house:1, roof:'dark' },[
 ['farm',{ crop:'c', lm:['pagoda',{ n:5, wall:'#8C5A3C', roof:'#3B3B3E' }] },'だんだん畑','山の斜面に、緑の田んぼが段々に。','バリ島・テガラランの棚田','インドネシア バリ州 ギャニャール県 テガララン付近'],
 ['harbor',{ lm2:['pagoda',{ n:7, wall:'#8C5A3C', roof:'#3B3B3E' }], b1:'small', b2:'yacht' },'海の上のお寺','海の岩の上に、お寺がたっています。','バリ島・タナロット寺院','インドネシア バリ州 タバナン県 タナロット付近'],
 ['beach',{ v:['surf'], h:[2,5] },'夕日のビーチ','サーフィンをする人たちと、白い砂浜。','バリ島・クタビーチ','インドネシア バリ州 バドゥン県 クタ付近']]);
W('manila','マニラ','フィリピン','ph',14.6,120.98,'Asia/Manila',{ pal:'glass', gr:'tropic', tree:'palm' },[
 ['sky',{ h:[6,14], cars:['car','bus','taxi'], bus:'#E8B84A', v:['plane'] },'高いビルの街','高いビルの間を、カラフルなバスが走ります。','マニラ・マカティ','フィリピン マニラ首都圏 マカティ市付近'],
 ['old',{ lm:['cathedral',{ c:'#D9C79A' }], pal:'stone', h:[2,4], v:['carriage'] },'城壁の中の古い町','石の教会と、馬車がゆく町。','マニラ・イントラムロス','フィリピン マニラ首都圏 マニラ市 イントラムロス付近'],
 ['harbor',{ pal:'glass', h:[5,11], b1:'yacht' },'夕日の湾','海に夕日がしずむ、きれいな湾。','マニラ湾','フィリピン マニラ首都圏 ロハス通り付近']]);
W('cebu','セブ島','フィリピン','ph',10.31,123.89,'Asia/Manila',{ gr:'tropic', pal:'white', tree:'palm' },[
 ['beach',{ h:[4,9], v:['surf'] },'リゾートのビーチ','青い海と、白いホテル。','セブ島・マクタン','フィリピン セブ州 ラプラプ市 マクタン島付近'],
 ['harbor',{ pal:'pastel', house:1, b1:'small', b2:'small', b3:'yacht', sea:'e' },'エメラルドの海の船','海の色がとてもきれい。小さな船で島めぐり。','セブ島・オランゴ島','フィリピン セブ州 オランゴ島付近'],
 ['farm',{ lm:'sugarloaf', crop:'f', cropC:'#9C7A55', flower:'#8C6A4E' },'チョコレートの丘','まるい丘がたくさん。チョコレートみたい。','ボホール島・チョコレートヒルズ','フィリピン ボホール州 カルメン付近']]);
W('delhi','デリー','インド','in',28.61,77.21,'Asia/Kolkata',{ pal:'adobe', gr:'dry' },[
 ['park',{ lm:'arch', h:[3,7] },'大きな門と並木道','大きな門のまわりに、広い公園。','デリー・インド門','インド デリー ラージパト付近'],
 ['temple',{ lm:['mosque',{ c:'#C8483C', dc:'#F2EEE6' }], gate:false, court:'s', tree:'round', house:0, h:[2,4] },'赤い大きなモスク','赤い石と、白いまるい屋根。','デリー・ジャマー・マスジッド','インド デリー オールドデリー付近'],
 ['old',{ lm:'merlionfountain', pal:'color', h:[2.5,5], sign:1 },'にぎやかな市場','布やスパイスのお店が、ぎっしり。','デリー・チャンドニーチョーク','インド デリー チャンドニーチョーク付近']]);
W('mumbai','ムンバイ','インド','in',19.08,72.88,'Asia/Kolkata',{ pal:'stone', gr:'tropic', tree:'palm' },[
 ['harbor',{ lm:'arch', b1:'small', b2:'ferry' },'海の前の大きな門','海に向かって立つ、大きな門。','ムンバイ・インド門','インド マハーラーシュトラ州 ムンバイ コラバ付近'],
 ['old',{ lm:['clock',{ c:'#C9B08F', h:8 }], h:[3,6], v:['carriage'] },'時計塔と古い駅','とんがり屋根のりっぱな建物。','ムンバイ・フォート地区','インド マハーラーシュトラ州 ムンバイ フォート付近'],
 ['beach',{ pal:'glass', h:[6,14] },'夕方の海岸通り','海ぞいの長い道に、明かりがならびます。','ムンバイ・マリンドライブ','インド マハーラーシュトラ州 ムンバイ マリンドライブ付近']]);
W('agra','アグラ','インド','in',27.18,78.04,'Asia/Kolkata',{ pal:'adobe', gr:'dry' },[
 ['temple',{ lm:'taj', gate:false, court:'s', tree:'round' },'白い大理石の宮殿','まっ白にかがやく、とても美しい建物。','アグラ・タージマハル','インド ウッタル・プラデーシュ州 アグラ付近'],
 ['river',{ lm:'taj', boat:'small', house:1, roof:'tile' },'川のむこうのタージマハル','川のむこうに、白い宮殿が見えます。','アグラ・ヤムナー川','インド ウッタル・プラデーシュ州 アグラ ヤムナー川付近'],
 ['old',{ lm:['castleEU',{ c:'#C8483C', roof:'#F2EEE6' }], h:[2,4], v:['camel'] },'赤いお城','赤い石でできた、大きなお城。','アグラ城','インド ウッタル・プラデーシュ州 アグラ城付近']]);
W('kathmandu','カトマンズ','ネパール','np',27.71,85.32,'Asia/Kathmandu',{ pal:'brick', house:1, roof:'dark' },[
 ['temple',{ lm:['stupa',{ c:'#F2EEE6' }], gate:false, court:'s', tree:'round' },'目のある白い塔','大きな白い塔に、やさしい目がかいてあります。','カトマンズ・ボダナート','ネパール バグマティ州 カトマンズ ボダ付近'],
 ['old',{ lm:['pagoda',{ n:3, wall:'#8C5A3C', roof:'#5A4A42' }], h:[2,4] },'木の塔の広場','木でできた、いくつもの塔の広場。','カトマンズ・ダルバール広場','ネパール バグマティ州 カトマンズ旧王宮付近'],
 ['nature',{ lm:'matterhorn', v:['heli'] },'ヒマラヤの山','空にとどく、白いヒマラヤの山。','ナガルコット','ネパール バグマティ州 ナガルコット付近']]);
W('colombo','コロンボ','スリランカ','lk',6.93,79.86,'Asia/Colombo',{ pal:'white', gr:'tropic', tree:'palm' },[
 ['harbor',{ lm:['needle',{ h:15, c:'#9B7ED9' }], h:[5,11] },'港とむらさきのタワー','ハスのつぼみの形のタワー。','コロンボ・ロータスタワー','スリランカ 西部州 コロンボ付近'],
 ['nature',{ lm:'tablemtn', house:1, roof:'red' },'岩の上の宮殿','大きな岩の上に、むかしの宮殿のあと。','シーギリヤ・ロック','スリランカ 中部州 シーギリヤ付近'],
 ['farm',{ crop:'c', cropC:'#3F8A63', house:1, roof:'red', v:['train'] },'お茶畑と列車','緑のお茶畑の間を、青い列車が走ります。','ヌワラエリヤ','スリランカ 中部州 ヌワラエリヤ付近']]);
W('male','モルディブ','モルディブ','mv',4.18,73.51,'Indian/Maldives',{ gr:'tropic', pal:'white', tree:'palm' },[
 ['beach',{ sea:'e', h:[2,5], house:1, b1:'yacht' },'エメラルドの海','とてもすきとおった、エメラルドの海。','モルディブ・マーレ環礁','モルディブ 北マーレ環礁付近'],
 ['harbor',{ sea:'e', house:1, pal:'pastel', b1:'small', b2:'yacht', v:['heli'] },'水上のコテージ','海の上に、小さな家がならびます。','モルディブ・リゾート島','モルディブ 南マーレ環礁付近'],
 ['airport',{ pal:'white', tree:'palm', tail:'#45D1C6' },'海の上の空港','海の上に、空港の島があります。','マーレ国際空港','モルディブ フルレ島付近']]);
W('thimphu','ティンプー','ブータン','bt',27.47,89.64,'Asia/Thimphu',{ pal:'white', house:1, roof:'red' },[
 ['temple',{ lm:['castleEU',{ c:'#F2EEE6', roof:'#C8483C' }], gate:false, court:'s', tree:'pine' },'山のお城の寺','白いかべに赤い屋根の、大きな建物。','ティンプー・タシチョ・ゾン','ブータン ティンプー県 ティンプー付近'],
 ['nature',{ lm:'peaks', tree:'pine' },'がけの上のお寺','高いがけの上に、小さなお寺。','パロ・タクツァン僧院','ブータン パロ県 タクツァン付近'],
 ['nature',{ lm:'buddha', tree:'pine', lm2:null },'山の上の金の大仏','山の上から、金色の大仏さまが見守ります。','ティンプー・ブッダドルデンマ','ブータン ティンプー県 クエンセルポダン付近']]);
// ---- 中東 ----
W('dubai','ドバイ','アラブ首長国連邦','ae',25.2,55.27,'Asia/Dubai',{ pal:'glass', gr:'desert', tree:'palm' },[
 ['sky',{ lm:'burj', h:[6,15], plaza:'s', v:['plane'] },'世界一高いビル','空にとどく、とても高いビル。','ドバイ・ダウンタウン','アラブ首長国連邦 ドバイ ダウンタウン付近'],
 ['beach',{ lm:'sail', lmx:-7, h:[5,12] },'帆の形のホテル','海の上に、ヨットの帆の形のホテル。','ドバイ・ジュメイラ','アラブ首長国連邦 ドバイ ジュメイラ付近'],
 ['desert',{ lm:['pyramid',{ s:3, n:2, c:'#E9D3A0' }], pal:'adobe', v:['balloon'] },'砂漠とらくだ','広い砂漠を、らくだが歩きます。','ドバイの砂漠','アラブ首長国連邦 ドバイ アル・マルムーム付近']]);
W('abudhabi','アブダビ','アラブ首長国連邦','ae',24.45,54.38,'Asia/Dubai',{ pal:'white', gr:'desert', tree:'palm' },[
 ['temple',{ lm:['mosque',{ c:'#FFFFFF', dc:'#FFFFFF' }], gate:false, court:'w', tree:'palm', house:0, h:[3,6] },'まっ白なモスク','白い屋根がいくつもならぶ、大きなモスク。','アブダビ・グランドモスク','アラブ首長国連邦 アブダビ シェイク・ザイード付近'],
 ['harbor',{ pal:'glass', h:[6,14], b1:'yacht' },'海ぞいの高いビル','青い海の前に、ガラスのビル。','アブダビ・コーニッシュ','アラブ首長国連邦 アブダビ コーニッシュ付近'],
 ['desert',{ lm:['capitol',{ c:'#E6E1D6', dc:'#BFD8EE' }] },'砂漠の美術館','砂の上の、ふしぎな丸屋根の建物。','アブダビ・サディヤット島','アラブ首長国連邦 アブダビ サディヤット島付近']]);
W('doha','ドーハ','カタール','qa',25.29,51.53,'Asia/Qatar',{ pal:'adobe', gr:'desert', tree:'palm' },[
 ['harbor',{ pal:'glass', h:[6,14], b1:'yacht', b3:'small' },'湾のむこうのビル','三日月の湾のむこうに、高いビル。','ドーハ・コーニッシュ','カタール ドーハ コーニッシュ付近'],
 ['old',{ lm:['mosque',{ c:'#D9A877', dc:'#D9A877', m:1 }], h:[2,4], v:['camel'] },'古い市場','土の色の建物と、にぎやかな市場。','ドーハ・スーク・ワキーフ','カタール ドーハ スーク・ワキーフ付近'],
 ['sky',{ lm:'stadium', h:[5,12], plaza:'s' },'サッカーの大きなスタジアム','大きなまるいスタジアム。','ドーハ・ルサイル','カタール ルサイル付近']]);
W('istanbul','イスタンブール','トルコ','tr',41.01,28.98,'Europe/Istanbul',{ pal:'stone', roof:'tile' },[
 ['temple',{ lm:['mosque',{ c:'#D9D2C3', dc:'#8FA8C2', mh:9 }], gate:false, court:'s', tree:'round', house:0, h:[2,4] },'青いモスク','6本の細い塔と、青い丸屋根。','イスタンブール・スルタンアフメト','トルコ イスタンブール県 ファーティフ区付近'],
 ['bridge',{ bridgeC:'#C9CED4', pal:'stone', h:[2,5], b2:'ferry' },'アジアとヨーロッパの橋','海をわたる大きな橋。こっちがヨーロッパ、むこうがアジア。','ボスポラス海峡','トルコ イスタンブール県 ベシクタシュ区付近'],
 ['old',{ lm:['mosque',{ c:'#E6C9A8', dc:'#8C9AA8', m:2 }], pal:'color', h:[2,4], sign:1 },'大きな市場','ランプやじゅうたんのお店が、ずらり。','イスタンブール・グランドバザール','トルコ イスタンブール県 ベヤズット付近']]);
W('cappadocia','カッパドキア','トルコ','tr',38.64,34.83,'Europe/Istanbul',{ pal:'adobe', gr:'dry' },[
 ['desert',{ lm:['sugarloaf',{ sand:1 }], lm2:['sugarloaf',{ sand:1 }], v:['balloon'], nb:5, gr:'dry' },'気球がいっぱいの空','朝の空に、たくさんの気球がうかびます。','カッパドキア・ギョレメ','トルコ ネヴシェヒル県 ギョレメ付近'],
 ['nature',{ lm:'tablemtn', gr:'dry', house:1, flat:1, v:['balloon'] },'岩の村','とんがった岩の中に、家があります。','カッパドキア・ウチヒサール','トルコ ネヴシェヒル県 ウチヒサール付近'],
 ['farm',{ crop:'f', cropC:'#C9A27A', flower:'#E9D3A0', v:['balloon'], gr:'dry' },'気球からの景色','気球から見下ろす、ふしぎな大地。','カッパドキア・ラブバレー','トルコ ネヴシェヒル県 ラブバレー付近']]);
W('petra','ペトラ','ヨルダン','jo',30.33,35.44,'Asia/Amman',{ pal:'adobe', gr:'desert' },[
 ['desert',{ lm:['parthenon'], lm2:['tablemtn',{ red:1 }], v:['camel'] },'岩をほった神殿','ピンク色の岩に、神殿がほられています。','ペトラ・エル・ハズネ','ヨルダン マアーン県 ワディ・ムーサ付近'],
 ['desert',{ lm:['tablemtn',{ red:1 }], v:['balloon'] },'赤い砂の谷','赤い砂と岩の、火星のような谷。','ワディ・ラム','ヨルダン アカバ県 ワディ・ラム付近'],
 ['beach',{ pal:'adobe', h:[2,5], b1:'small' },'死海に浮かぶ','しょっぱい海で、ぷかぷか浮かびます。','死海','ヨルダン バルカ県 死海付近']]);
// ===== 街ブラ：街のデータ（ヨーロッパ） =====
W('paris','パリ','フランス','fr',48.86,2.35,'Europe/Paris',{ pal:'stone', roofs:['flat','crown','slope'], roof:'blue' },[
 ['park',{ lm:'eiffel', h:[3,6], v:['balloon'] },'エッフェル塔と芝生の公園','芝生の公園の先に、鉄の塔がそびえます。','パリ・シャン・ド・マルス','フランス パリ 7区 シャン・ド・マルス付近'],
 ['river',{ lm:['cathedral',{ c:'#D9CDB5' }], h:[3,6], boat:'tour', boatRoof:'#F2F6FA' },'セーヌ川と大聖堂','川ぞいの古い大聖堂と、遊覧船。','パリ・シテ島','フランス パリ 4区 シテ島付近'],
 ['old',{ lm:'arch', h:[3,6], plaza:'r' },'大きな凱旋門','まるい広場のまんなかに、大きな門。','パリ・エトワール','フランス パリ 8区 シャルル・ド・ゴール広場付近']]);
W('nice','ニース','フランス','fr',43.7,7.27,'Europe/Paris',{ pal:'pastel', roof:'tile' },[
 ['beach',{ h:[3,7], tree:'palm', b1:'yacht' },'紺碧の海岸','青い海と、パステル色のホテル。','ニース・プロムナード・デザングレ','フランス ニース プロムナード・デザングレ付近'],
 ['old',{ lm:'merlionfountain', h:[2.5,5] },'花市場の広場','カラフルな建物と、お花の市場。','ニース旧市街','フランス ニース サレヤ広場付近'],
 ['harbor',{ pal:'pastel', h:[3,6], b1:'yacht', b2:'yacht', b3:'small', v:['heli'] },'ヨットの港','白いヨットがたくさん。','ニース港','フランス ニース リュンピア港付近']]);
W('montstmichel','モン・サン・ミシェル','フランス','fr',48.64,-1.51,'Europe/Paris',{ pal:'stone', house:1, roof:'dark' },[
 ['harbor',{ pen:1, lm:['cathedral',{ c:'#B8B0A0', h:9 }], sea:'w' },'海にうかぶ修道院','海の上の小さな島に、とがった修道院。','モン・サン・ミシェル','フランス マンシュ県 モン・サン・ミシェル付近'],
 ['farm',{ crop:'f', cropC:'#9AC46A', lm:['cathedral',{ c:'#B8B0A0' }], v:['balloon'] },'ひつじのいる野原','野原のむこうに、修道院が見えます。','モン・サン・ミシェルの野原','フランス マンシュ県 ボーヴォワール付近'],
 ['old',{ lm:['clock',{ c:'#B8B0A0', h:6, roof:'#5B6570' }], h:[2,4] },'坂道の古い村','石の家がならぶ、細い坂道。','グランド・リュ','フランス マンシュ県 グランド・リュ付近']]);
W('edinburgh','エディンバラ','イギリス','gb',55.95,-3.19,'Europe/London',{ pal:'stone', roof:'dark', tree:'pine' },[
 ['nature',{ lm:['castleEU',{ c:'#8C857A', roof:'#5B6570' }], house:1, v:['train'] },'丘の上のお城','岩の丘の上に、古いお城。','エディンバラ城','イギリス スコットランド エディンバラ キャッスルヒル付近'],
 ['old',{ lm:['cathedral',{ c:'#8C857A' }], h:[3,6], v:['tram'] },'石の古い町','黒っぽい石の建物が、ずらり。','エディンバラ・ロイヤルマイル','イギリス スコットランド エディンバラ ハイストリート付近'],
 ['nature',{ lm:['peaks',{ snow:false }], lake:'W', house:1 },'ハイランドの湖','山の間の、細長い湖。','ネス湖','イギリス スコットランド ハイランド ネス湖付近']]);
W('dublin','ダブリン','アイルランド','ie',53.35,-6.26,'Europe/Dublin',{ pal:'color', roof:'dark' },[
 ['river',{ h:[3,6], boat:'small', lm2:null },'カラフルなとびらの町','川ぞいに、色とりどりのドアの家。','ダブリン・リフィー川','アイルランド ダブリン オコンネル橋付近'],
 ['old',{ lm:['cathedral',{ c:'#B8B0A0' }], pal:'brick', h:[2.5,5] },'石の大聖堂','緑の芝生と、古い大聖堂。','ダブリン・聖パトリック大聖堂','アイルランド ダブリン パトリック通り付近'],
 ['farm',{ crop:'f', cropC:'#5FA84E', flower:'#FFFFFF', house:1 },'緑の丘とひつじ','どこまでも緑の丘と、ひつじたち。','アイルランドの田舎','アイルランド ウィックロー県付近']]);
W('rome','ローマ','イタリア','it',41.9,12.5,'Europe/Rome',{ pal:'adobe', roof:'tile', tree:'pine' },[
 ['old',{ lm:'colosseum', h:[2.5,5], plaza:'p' },'コロッセオ','むかしの大きな円形のとう技場。','ローマ・コロッセオ','イタリア ローマ コロッセオ広場付近'],
 ['temple',{ lm:['capitol',{ c:'#E6DDC8' }], gate:false, court:'s', house:0, h:[2.5,5] },'大きな丸屋根の教会','広場の先に、大きな丸屋根。','バチカン・サン・ピエトロ広場','バチカン市国 サン・ピエトロ広場付近'],
 ['old',{ lm:'merlionfountain', h:[3,5], pal:'pastel', v:['carriage'] },'願いの泉','コインを投げると、またローマに来られるそう。','ローマ・トレビの泉','イタリア ローマ トレビ広場付近']]);
W('venice','ベネチア','イタリア','it',45.44,12.33,'Europe/Rome',{ pal:'pastel', roof:'tile' },[
 ['canal',{ boat:'small', bc:'#2B2B2B' },'運河とゴンドラ','水の上の町。ゴンドラがゆっくり進みます。','ベネチア・大運河','イタリア ベネチア カナル・グランデ付近'],
 ['canal',{ lm:['clock',{ c:'#C9876A', h:9, roof:'#5E8F7A' }], boat:'tour' },'鐘楼の広場','高い鐘の塔と、広い広場。','ベネチア・サン・マルコ広場','イタリア ベネチア サン・マルコ広場付近'],
 ['harbor',{ pal:'color', house:1, b1:'small', b2:'small', b3:'small' },'カラフルな島','とってもカラフルな家がならぶ島。','ブラーノ島','イタリア ベネチア ブラーノ島付近']]);
W('florence','フィレンツェ','イタリア','it',43.77,11.25,'Europe/Rome',{ pal:'adobe', roof:'tile', tree:'pine' },[
 ['old',{ lm:['capitol',{ c:'#E9DCC8', dc:'#C9764A' }], h:[2.5,5] },'赤い丸屋根の大聖堂','赤い大きな丸屋根が、町の目じるし。','フィレンツェ・ドゥオーモ','イタリア フィレンツェ ドゥオーモ広場付近'],
 ['river',{ h:[2.5,5], boat:'small' },'橋の上のお店','古い橋の上に、小さなお店がならびます。','フィレンツェ・ヴェッキオ橋','イタリア フィレンツェ ヴェッキオ橋付近'],
 ['old',{ lm:'pisa', h:[2,4], plaza:'g' },'ななめの塔','ちょっとかたむいた、白い塔。','ピサの斜塔','イタリア ピサ ドゥオーモ広場付近']]);
W('milan','ミラノ','イタリア','it',45.46,9.19,'Europe/Rome',{ pal:'stone', roof:'tile' },[
 ['old',{ lm:['cathedral',{ c:'#F2EEE6', mid:1 }], h:[3,6], v:['tram'], tramC:'#F2C94C' },'白い大聖堂','たくさんの小さな塔がある、白い大聖堂。','ミラノ・ドゥオーモ','イタリア ミラノ ドゥオーモ広場付近'],
 ['sky',{ pal:'glass', h:[6,14], plaza:'g', lm:'superTree' },'森のようなビル','ベランダに木がいっぱいの、緑のビル。','ミラノ・ポルタ・ヌオーヴァ','イタリア ミラノ ポルタ・ヌオーヴァ付近'],
 ['nature',{ lm:['peaks'], lake:'W', house:1, pal:'pastel', b1:'ferry' },'山の湖','山にかこまれた、きれいな湖。','コモ湖','イタリア コモ県 コモ湖付近']]);
W('barcelona','バルセロナ','スペイン','es',41.39,2.17,'Europe/Madrid',{ pal:'stone', roof:'tile', tree:'palm' },[
 ['sky',{ lm:'sagrada', h:[3,7], plaza:'s' },'まだ工事中の教会','とがった塔がたくさんの、ふしぎな教会。','バルセロナ・サグラダ・ファミリア','スペイン バルセロナ サグラダ・ファミリア付近'],
 ['beach',{ h:[4,9], v:['surf'] },'町のビーチ','町のすぐそばに、砂浜があります。','バルセロネータ','スペイン バルセロナ バルセロネータ付近'],
 ['old',{ lm:'merlionfountain', pal:'color', h:[2,4] },'モザイクの公園','カラフルなタイルの、ふしぎな公園。','バルセロナ・グエル公園','スペイン バルセロナ グラシア地区付近']]);
W('madrid','マドリード','スペイン','es',40.42,-3.7,'Europe/Madrid',{ pal:'stone', roof:'tile', gr:'dry' },[
 ['old',{ lm:['capitol',{ c:'#F2EEE6', dc:'#5B6570' }], h:[3,6] },'王宮','白い大きな王さまの宮殿。','マドリード・王宮','スペイン マドリード バイレン通り付近'],
 ['old',{ lm:['clock',{ c:'#C9876A', h:5, roof:'#5B6570' }], pal:'brick', h:[3,5], plaza:'s' },'四角い大きな広場','赤い建物にかこまれた、四角い広場。','マドリード・マヨール広場','スペイン マドリード マヨール広場付近'],
 ['farm',{ lm:'dutch', crop:'f', flower:'#E9D3A0', cropC:'#C9A27A', gr:'dry' },'丘の上の白い風車','白い風車がならぶ、ラ・マンチャの丘。','カンポ・デ・クリプターナ','スペイン カスティーリャ＝ラ・マンチャ州付近']]);
W('lisbon','リスボン','ポルトガル','pt',38.72,-9.14,'Europe/Lisbon',{ pal:'pastel', roof:'tile' },[
 ['old',{ lm:['castleEU',{ c:'#D9CDB5', roof:'#C9764A' }], h:[2.5,5], v:['tram'], tramC:'#F2C94C' },'黄色い路面電車','坂道を、黄色い路面電車がのぼります。','リスボン・アルファマ','ポルトガル リスボン アルファマ付近'],
 ['harbor',{ lm2:['lighthouse'], h:[3,6], b1:'ferry' },'川べりの塔','海のような川と、白い塔。','リスボン・ベレン','ポルトガル リスボン ベレン付近'],
 ['bridge',{ bridgeC:'#D9533F', h:[3,7] },'赤い大きなつり橋','川をわたる、赤いつり橋。','リスボン・4月25日橋','ポルトガル リスボン アルカンタラ付近']]);
W('amsterdam','アムステルダム','オランダ','nl',52.37,4.9,'Europe/Amsterdam',{ pal:'brick' },[
 ['canal',{ boat:'tour' },'運河と細い家','運河ぞいに、細長い家がならびます。','アムステルダム・運河地区','オランダ アムステルダム プリンセン運河付近'],
 ['farm',{ lm:'dutch', crop:'f', flower:'#E85D75' },'チューリップと風車','色とりどりのチューリップ畑と、風車。','キンデルダイク','オランダ 南ホラント州 キンデルダイク付近'],
 ['old',{ lm:['clock',{ c:'#B98B6E', h:7 }], h:[3,5], v:['tram'], tramC:'#F2F6FA' },'駅と自転車','大きな駅の前を、自転車がたくさん。','アムステルダム中央駅','オランダ アムステルダム ステーションスプレイン付近']]);
W('brussels','ブリュッセル','ベルギー','be',50.85,4.35,'Europe/Brussels',{ pal:'stone' },[
 ['old',{ lm:['cathedral',{ c:'#E9DCC8', h:9 }], h:[3,6] },'金色の広場','金のかざりがかがやく、美しい広場。','ブリュッセル・グラン・プラス','ベルギー ブリュッセル グラン・プラス付近'],
 ['park',{ lm:['needle',{ h:10, balls:1, bc:'#D7DCE2', c:'#D7DCE2' }], h:[3,8] },'銀の玉の塔','銀色の玉がつながった、ふしぎな塔。','ブリュッセル・ヘイゼル','ベルギー ブリュッセル ヘイゼル公園付近'],
 ['canal',{ pal:'brick', boat:'tour' },'運河の町','運河と、とんがり屋根の家。','ブルージュ','ベルギー ブルージュ ローゼンフート河岸付近']]);
W('berlin','ベルリン','ドイツ','de',52.52,13.4,'Europe/Berlin',{ pal:'stone' },[
 ['old',{ lm:'brandenburg', h:[4,8], plaza:'s' },'大きな門','6本の柱の、りっぱな門。','ベルリン・ブランデンブルク門','ドイツ ベルリン パリ広場付近'],
 ['river',{ lm:['needle',{ h:16, c:'#D7DCE2', balls:0 }], h:[4,9], boat:'tour' },'テレビ塔と川','空にのびるテレビ塔と、川の島の博物館。','ベルリン・博物館島','ドイツ ベルリン ミッテ区付近'],
 ['sky',{ pal:'glass', h:[6,14], v:['tram'], tramC:'#F2C94C' },'新しいビルの広場','ガラスのビルにかこまれた広場。','ベルリン・ポツダム広場','ドイツ ベルリン ポツダム広場付近']]);
W('munich','ミュンヘン','ドイツ','de',48.14,11.58,'Europe/Berlin',{ pal:'stone', roof:'tile' },[
 ['old',{ lm:['cathedral',{ c:'#C9876A' }], h:[3,6] },'からくり時計の広場','からくり時計が動く、市庁舎の広場。','ミュンヘン・マリエン広場','ドイツ ミュンヘン マリエン広場付近'],
 ['nature',{ lm:['castleEU',{ c:'#F2EEE6', roof:'#5B7FA6' }], tree:'pine', house:1, v:['balloon'] },'森の白いお城','森と山の中の、おとぎ話のようなお城。','ノイシュヴァンシュタイン城','ドイツ バイエルン州 シュヴァンガウ付近'],
 ['farm',{ crop:'f', flower:'#F2C94C', lm:'bigwheel', house:1 },'お祭りの観覧車','ビールのお祭りの、大きな観覧車。','ミュンヘン・テレージエンヴィーゼ','ドイツ ミュンヘン テレージエンヴィーゼ付近']]);
W('vienna','ウィーン','オーストリア','at',48.21,16.37,'Europe/Vienna',{ pal:'stone', roof:'green' },[
 ['old',{ lm:['cathedral',{ c:'#D9CDB5', roof:'#C9764A' }], h:[3,6], v:['carriage'] },'大聖堂と馬車','もようの屋根の大聖堂の前を、馬車が走ります。','ウィーン・シュテファン広場','オーストリア ウィーン シュテファン広場付近'],
 ['park',{ lm:['capitol',{ c:'#F2E3A0', dc:'#5E8F7A' }], h:[3,6] },'黄色い宮殿','黄色の大きな宮殿と、広い庭。','ウィーン・シェーンブルン宮殿','オーストリア ウィーン ヒーツィング区付近'],
 ['farm',{ lm:'bigwheel', crop:'f', house:1 },'古い観覧車の遊園地','むかしからある、赤い観覧車。','ウィーン・プラーター','オーストリア ウィーン プラーター公園付近']]);
W('zurich','チューリッヒ','スイス','ch',47.38,8.54,'Europe/Zurich',{ pal:'stone', roof:'tile' },[
 ['river',{ lm:['cathedral',{ c:'#E9DCC8', h:7 }], h:[3,6], boat:'small', v:['tram'], tramC:'#4E8FD9' },'湖へ流れる川','ふたつの塔の教会と、青い路面電車。','チューリッヒ旧市街','スイス チューリッヒ リマト川付近'],
 ['nature',{ lm:'peaks', pal:'wood', house:1, b1:'ferry' },'アルプスの見える湖','湖のむこうに、雪のアルプス。','チューリッヒ湖','スイス チューリッヒ湖付近'],
 ['farm',{ crop:'f', flower:'#FFFFFF', house:1, pal:'wood', v:['train'] },'牛のいる牧場','緑の牧場に、カウベルの音。','スイスの牧場','スイス アッペンツェル付近']]);
W('zermatt','ツェルマット','スイス','ch',46.02,7.75,'Europe/Zurich',{ pal:'wood', house:1, roof:'dark', gr:'snow', tree:'pine' },[
 ['nature',{ lm:'matterhorn', v:['lift','heli'], fx:'snow' },'三角の山','三角のとがった山と、ゴンドラ。','マッターホルン','スイス ヴァレー州 ツェルマット付近'],
 ['ice',{ lm:'matterhorn' },'雪の山小屋','雪の中の、木の山小屋の村。','ツェルマットの村','スイス ヴァレー州 ツェルマット付近'],
 ['nature',{ lm:'peaks', gr:'green', v:['train'], trainC:'#E8504A' },'山をのぼる赤い列車','山の上まで、赤い登山列車がのぼります。','ゴルナーグラート','スイス ヴァレー州 ゴルナーグラート付近']]);
W('prague','プラハ','チェコ','cz',50.08,14.42,'Europe/Prague',{ pal:'pastel', roof:'tile' },[
 ['river',{ lm:['castleEU',{ c:'#E9DCC8', roof:'#5E8F7A' }], h:[3,5], boat:'tour' },'川と丘の上のお城','オレンジの屋根の町と、丘の上のお城。','プラハ・カレル橋','チェコ プラハ カレル橋付近'],
 ['old',{ lm:['clock',{ c:'#B8B0A0', h:8, roof:'#5B6570' }], h:[3,5], v:['tram'], tramC:'#E8504A' },'からくりの天文時計','古い時計塔の広場。','プラハ旧市街広場','チェコ プラハ 旧市街広場付近'],
 ['old',{ lm:['cathedral',{ c:'#8C857A' }], pal:'pastel', h:[2.5,5] },'とんがり屋根の教会','黒いとんがり屋根が、空にそびえます。','プラハ・ティーン教会','チェコ プラハ 旧市街付近']]);
W('budapest','ブダペスト','ハンガリー','hu',47.5,19.04,'Europe/Budapest',{ pal:'stone', roof:'tile' },[
 ['river',{ lm:['capitol',{ c:'#F2EEE6', dc:'#C8483C' }], h:[3,6], boat:'tour' },'川ぞいの国会議事堂','ドナウ川にうつる、白い議事堂。','ブダペスト・国会議事堂','ハンガリー ブダペスト コシュート広場付近'],
 ['bridge',{ bridgeC:'#8C9AA8', h:[3,6] },'くさり橋','ライオンが守る、古いつり橋。','ブダペスト・セーチェーニ鎖橋','ハンガリー ブダペスト ドナウ川付近'],
 ['park',{ lm:['castleEU',{ c:'#F2EEE6', roof:'#5B6570' }], h:[3,6] },'丘の上のとりで','白いとんがり屋根の、見晴らし台。','ブダペスト・漁夫の砦','ハンガリー ブダペスト ブダ城地区付近']]);
W('athens','アテネ','ギリシャ','gr',37.98,23.73,'Europe/Athens',{ pal:'white', gr:'dry', roof:'tile' },[
 ['nature',{ lm:'parthenon', gr:'dry', house:1, flat:1, lake:'g' },'丘の上の神殿','白い柱がならぶ、むかしの神殿。','アテネ・アクロポリス','ギリシャ アテネ アクロポリス付近'],
 ['old',{ lm:'merlionfountain', pal:'pastel', h:[2,4] },'坂道の古い町','白いかべと、ブーゲンビリアの花。','アテネ・プラカ','ギリシャ アテネ プラカ付近'],
 ['harbor',{ pal:'white', house:1, b1:'ferry', b2:'yacht' },'島へ行く港','島へむかう、大きなフェリー。','ピレウス港','ギリシャ ピレウス港付近']]);
W('santorini','サントリーニ','ギリシャ','gr',36.39,25.46,'Europe/Athens',{ pal:'white', house:1, roof:'blue', flat:1, gr:'dry' },[
 ['harbor',{ lm:['capitol',{ c:'#FFFFFF', dc:'#3D7CC9' }], b1:'yacht', b2:'ferry', sea:'W' },'青い屋根の白い村','まっ白な家と、青いまるい屋根。','サントリーニ・イア','ギリシャ サントリーニ島 イア付近'],
 ['farm',{ lm:'dutch', crop:'f', cropC:'#C9A27A', flower:'#FFFFFF', gr:'dry' },'丘の上の風車','白い風車が、海を見下ろします。','サントリーニの風車','ギリシャ サントリーニ島 イア付近'],
 ['beach',{ pal:'white', h:[2,4], sea:'W' },'黒い砂のビーチ','火山の島の、黒い砂浜。','カマリビーチ','ギリシャ サントリーニ島 カマリ付近']]);
W('dubrovnik','ドブロブニク','クロアチア','hr',42.65,18.09,'Europe/Zagreb',{ pal:'stone', roof:'tile' },[
 ['harbor',{ pen:0, lm:['castleEU',{ c:'#E6DDC8', roof:'#C9764A' }], h:[2.5,5], b1:'yacht' },'海にうかぶ城壁の町','オレンジの屋根と、海にかこまれた城壁。','ドブロブニク旧市街','クロアチア ドブロブニク 旧市街付近'],
 ['old',{ lm:['clock',{ c:'#E6DDC8', h:7 }], h:[2.5,5] },'石だたみの大通り','つるつるの石だたみの大通り。','ドブロブニク・プラツァ通り','クロアチア ドブロブニク プラツァ通り付近'],
 ['nature',{ lm:['peaks',{ snow:false }], lake:'e', house:1, v:['lift'] },'ロープウェイからの海','ロープウェイで、山の上へ。','スルジ山','クロアチア ドブロブニク スルジ山付近']]);
W('moscow','モスクワ','ロシア','ru',55.75,37.62,'Europe/Moscow',{ pal:'stone', roof:'green' },[
 ['old',{ lm:'onion', plaza:'s', h:[3,6] },'カラフルな玉ねぎ屋根','玉ねぎのような屋根が、カラフル。','モスクワ・赤の広場','ロシア モスクワ 赤の広場付近'],
 ['river',{ lm:'kremlin', h:[3,6], boat:'tour' },'赤いかべのお城','川ぞいの、赤いかべのお城。','モスクワ・クレムリン','ロシア モスクワ クレムリン付近'],
 ['ice',{ lm:'onion', gr:'snow', fx:'snow', pal:'stone' },'雪の公園','雪の公園で、スケートをします。','モスクワ・ゴーリキー公園','ロシア モスクワ ゴーリキー公園付近']]);
W('warsaw','ワルシャワ','ポーランド','pl',52.23,21.01,'Europe/Warsaw',{ pal:'pastel', roof:'tile' },[
 ['old',{ lm:['clock',{ c:'#C8483C', h:6 }], h:[3,5] },'カラフルな旧市街','パステル色の家にかこまれた広場。','ワルシャワ旧市街広場','ポーランド ワルシャワ 旧市街付近'],
 ['sky',{ lm:['needle',{ h:14, c:'#E6DDC8' }], pal:'glass', h:[5,12] },'大きな文化宮殿','とがった塔の、大きな建物。','ワルシャワ・文化科学宮殿','ポーランド ワルシャワ 中央区付近'],
 ['river',{ h:[3,6], boat:'small' },'ヴィスワ川','町の中を流れる、大きな川。','ワルシャワ・ヴィスワ川','ポーランド ワルシャワ ヴィスワ川付近']]);
W('stockholm','ストックホルム','スウェーデン','se',59.33,18.07,'Europe/Stockholm',{ pal:'nordic', roof:'dark' },[
 ['harbor',{ pal:'nordic', h:[3,6], b1:'ferry', b3:'yacht' },'水の上の都','14の島でできた、水の都。','ストックホルム・ガムラスタン','スウェーデン ストックホルム ガムラスタン付近'],
 ['river',{ lm:['clock',{ c:'#B98B6E', h:9, roof:'#E8C25A' }], h:[3,6], boat:'tour' },'市庁舎の塔','金色の王冠がのった、レンガの塔。','ストックホルム市庁舎','スウェーデン ストックホルム クングスホルメン付近'],
 ['ice',{ pal:'nordic', tod:'night' },'雪の森の家','雪の森の中の、赤い木の家。','スウェーデンの森','スウェーデン ストックホルム郊外付近']]);
W('tromso','トロムソ','ノルウェー','no',69.65,18.96,'Europe/Oslo',{ pal:'nordic', gr:'snow', aur:1 },[
 ['ice',{ lm:'peaks', fx:'snow' },'オーロラの空','夜空に、緑のオーロラがゆれます。','トロムソ','ノルウェー トロムス県 トロムソ付近'],
 ['bridge',{ bridgeC:'#F2F6FA', pal:'nordic', house:1, gr:'snow' },'雪の町の橋','フィヨルドをわたる橋と、三角の教会。','トロムソ橋','ノルウェー トロムソ トロムソ橋付近'],
 ['nature',{ lm:'peaks', gr:'snow', lake:'W', house:1, b1:'ferry' },'フィヨルド','深い入り江と、雪の山。','リンゲン・フィヨルド','ノルウェー トロムス県 リンゲン付近']]);
W('copenhagen','コペンハーゲン','デンマーク','dk',55.68,12.57,'Europe/Copenhagen',{ pal:'nordic', roof:'dark' },[
 ['canal',{ pal:'color', boat:'tour' },'カラフルな港町','運河ぞいに、カラフルな家がならびます。','コペンハーゲン・ニューハウン','デンマーク コペンハーゲン ニューハウン付近'],
 ['farm',{ lm:'bigwheel', crop:'f', flower:'#E85D75', house:1, v:['balloon'] },'古い遊園地','むかしからある、かわいい遊園地。','コペンハーゲン・チボリ公園','デンマーク コペンハーゲン チボリ公園付近'],
 ['harbor',{ lm:['castleEU',{ c:'#B98B6E', roof:'#5E8F7A' }], h:[3,6], b1:'ferry' },'海辺のお城','海の前の、緑の屋根のお城。','クロンボー城','デンマーク ヘルシンゲル付近']]);
W('helsinki','ヘルシンキ','フィンランド','fi',60.17,24.94,'Europe/Helsinki',{ pal:'nordic', roof:'green' },[
 ['harbor',{ lm:['capitol',{ c:'#F2EEE6', dc:'#5E8F7A' }], h:[3,6], b1:'ferry' },'白い大聖堂と港','階段の上の、白い大聖堂。','ヘルシンキ・元老院広場','フィンランド ヘルシンキ 元老院広場付近'],
 ['old',{ lm:'merlionfountain', h:[3,5], v:['tram'], tramC:'#6FBF73' },'市場と路面電車','港の市場と、緑の路面電車。','ヘルシンキ・マーケット広場','フィンランド ヘルシンキ マーケット広場付近'],
 ['ice',{ pal:'wood', aur:1 },'森とオーロラ','雪の森の上に、オーロラ。','ロヴァニエミ','フィンランド ラップランド ロヴァニエミ付近']]);
W('reykjavik','レイキャビク','アイスランド','is',64.15,-21.94,'Atlantic/Reykjavik',{ pal:'nordic', roof:'red', aur:1 },[
 ['old',{ lm:['cathedral',{ c:'#E6E1D6', h:11 }], h:[2,4], pal:'nordic' },'空にのびる教会','パイプオルガンのような、白い教会。','レイキャビク・ハットルグリムス教会','アイスランド レイキャビク付近'],
 ['nature',{ lm:'volcano', gr:'dry', house:1, lake:'e' },'青い温泉','火山の島の、ミルク色の青い温泉。','ブルーラグーン','アイスランド グリンダヴィーク付近'],
 ['ice',{ lm:'peaks' },'オーロラと氷','夜空にオーロラ。浜に氷がころがります。','ヨークルスアゥルロゥン','アイスランド ヴァトナヨークトル付近']]);
// ===== 街ブラ：街のデータ（アメリカ大陸・アフリカ・オセアニア） =====
W('washington','ワシントンD.C.','アメリカ','us',38.9,-77.04,'America/New_York',{ pal:'stone' },[
 ['park',{ lm:'capitol', h:[3,6], v:['heli'] },'白い議事堂','白い丸屋根の、大きな議事堂。','ワシントン・キャピトル','アメリカ ワシントンD.C. キャピトルヒル付近'],
 ['park',{ lm:'obelisk', h:[2,5], leaf:['#F7B8CB','#FBCCDA','#5DB46A'], fx:'petal' },'記念塔と桜','池のまわりに桜。まっすぐな白い塔。','ワシントン・ナショナルモール','アメリカ ワシントンD.C. ナショナルモール付近'],
 ['river',{ lm:['capitol',{ c:'#F7F4EE' }], h:[3,6], boat:'small', v:['plane'] },'川ぞいの記念館','ポトマック川にうつる、白い記念館。','ワシントン・ポトマック川','アメリカ ワシントンD.C. ウエストポトマック公園付近']]);
W('sanfrancisco','サンフランシスコ','アメリカ','us',37.77,-122.42,'America/Los_Angeles',{ pal:'pastel', roof:'mix' },[
 ['bridge',{ bridgeC:'#D9533F', h:[2,5], house:1 },'赤い大きなつり橋','霧の海をわたる、赤いつり橋。','サンフランシスコ・ゴールデンゲート','アメリカ カリフォルニア州 サンフランシスコ プレシディオ付近'],
 ['old',{ lm:'merlionfountain', h:[2.5,4.5], v:['tram'], tramC:'#C8483C' },'坂道のケーブルカー','急な坂道を、ケーブルカーがのぼります。','サンフランシスコ・ロンバード通り','アメリカ カリフォルニア州 サンフランシスコ ロシアンヒル付近'],
 ['harbor',{ lm2:['lighthouse'], pal:'glass', h:[5,12], b1:'ferry', b2:'yacht' },'港とアシカの島','港のむこうに、むかしの監獄の島。','サンフランシスコ・フィッシャーマンズワーフ','アメリカ カリフォルニア州 サンフランシスコ ピア39付近']]);
W('losangeles','ロサンゼルス','アメリカ','us',34.05,-118.24,'America/Los_Angeles',{ pal:'pastel', tree:'palm', gr:'dry' },[
 ['beach',{ lm:'bigwheel', lmx:-7, h:[2,5], v:['surf'] },'桟橋の観覧車','海の上の桟橋に、観覧車と遊園地。','サンタモニカ','アメリカ カリフォルニア州 サンタモニカ桟橋付近'],
 ['sky',{ pal:'glass', h:[5,13], v:['heli'], cars:['car','car','taxi','bus'] },'ヤシの木のビル街','ヤシの並木と、高いビル。','ロサンゼルス・ダウンタウン','アメリカ カリフォルニア州 ロサンゼルス ダウンタウン付近'],
 ['nature',{ lm:['peaks',{ snow:false }], gr:'dry', house:1, lake:'g' },'丘の上の天文台','丘の上の白い天文台から、町が見えます。','ロサンゼルス・グリフィス天文台','アメリカ カリフォルニア州 ロサンゼルス グリフィス公園付近']]);
W('lasvegas','ラスベガス','アメリカ','us',36.17,-115.14,'America/Los_Angeles',{ pal:'color', gr:'desert', tree:'palm' },[
 ['sky',{ lm:'casino', sign:1, h:[5,12], plaza:'s' },'光る大通り','キラキラ光るホテルが、ずらり。','ラスベガス・ストリップ','アメリカ ネバダ州 ラスベガス・ブルバード付近'],
 ['old',{ lm:'eiffel', pal:'stone', h:[3,7], plaza:'w' },'噴水のショー','音楽に合わせて、噴水がおどります。','ラスベガス・ベラージオ','アメリカ ネバダ州 ラスベガス ストリップ中央付近'],
 ['desert',{ lm:['tablemtn',{ red:1 }], v:['heli'], pal:'adobe' },'大きな谷','とても深い、赤い岩の谷。ヘリで空から見ます。','グランドキャニオン','アメリカ アリゾナ州 グランドキャニオン付近']]);
W('chicago','シカゴ','アメリカ','us',41.88,-87.63,'America/Chicago',{ pal:'glass' },[
 ['river',{ h:[8,17], boat:'tour', v:['heli'] },'川ぞいの高いビル','川の両側に、高いビルがぎっしり。','シカゴ・リバーウォーク','アメリカ イリノイ州 シカゴ ループ付近'],
 ['park',{ lm:['needle',{ h:6, c:'#D7DCE2', balls:0 }], h:[8,16] },'銀の豆の公園','銀色のまるいオブジェに、空がうつります。','シカゴ・ミレニアムパーク','アメリカ イリノイ州 シカゴ ミレニアムパーク付近'],
 ['beach',{ lm:'bigwheel', lmx:-7, pal:'glass', h:[8,16], sea:'w' },'湖の観覧車','海のように大きな湖と、観覧車。','シカゴ・ネイビーピア','アメリカ イリノイ州 シカゴ ネイビーピア付近']]);
W('seattle','シアトル','アメリカ','us',47.61,-122.33,'America/Los_Angeles',{ pal:'glass', tree:'pine' },[
 ['sky',{ lm:'needle', h:[5,12], v:['plane'] },'空飛ぶ円盤のタワー','円盤がのったような、ふしぎなタワー。','シアトル・スペースニードル','アメリカ ワシントン州 シアトル シアトルセンター付近'],
 ['harbor',{ h:[5,12], b1:'ferry', b1c:'#3D9A5E', v:['plane2'] },'フェリーの港','緑と白のフェリーが、島へ向かいます。','シアトル・ウォーターフロント','アメリカ ワシントン州 シアトル エリオット湾付近'],
 ['nature',{ lm:'fuji', house:1, tree:'pine' },'雪の大きな山','町から見える、雪の大きな山。','レーニア山','アメリカ ワシントン州 レーニア山付近']]);
W('honolulu','ホノルル','アメリカ','us',21.31,-157.86,'Pacific/Honolulu',{ pal:'white', gr:'tropic', tree:'palm' },[
 ['beach',{ lm:'tablemtn', lmx:-6, h:[5,12], v:['surf'] },'ワイキキビーチ','ヤシの木と、サーフィンの海。むこうに山。','ホノルル・ワイキキ','アメリカ ハワイ州 ホノルル ワイキキ付近'],
 ['farm',{ crop:'c', cropC:'#3F8A63', lm:'tablemtn', house:1, v:['heli'] },'パイナップル畑','広いパイナップル畑と、緑の山。','オアフ島・ワヒアワ','アメリカ ハワイ州 オアフ島 ワヒアワ付近'],
 ['harbor',{ pal:'pastel', house:1, b1:'tour', b2:'yacht', sea:'e', v:['plane'] },'虹の海','海の上に虹がかかります。','ホノルル・アラモアナ','アメリカ ハワイ州 ホノルル アラモアナ付近']]);
W('miami','マイアミ','アメリカ','us',25.76,-80.19,'America/New_York',{ pal:'pastel', tree:'palm', gr:'tropic' },[
 ['beach',{ h:[3,7], v:['surf'] },'パステルカラーのビーチ','パステル色のホテルと、白い砂浜。','マイアミビーチ','アメリカ フロリダ州 マイアミビーチ オーシャンドライブ付近'],
 ['harbor',{ pal:'glass', h:[6,14], b2:'ferry', b1:'yacht' },'大きな客船の港','とても大きな客船が、港に入ってきます。','マイアミ港','アメリカ フロリダ州 マイアミ ダウンタウン付近'],
 ['nature',{ lm:['peaks',{ snow:false }], lake:'w', tree:'palm', b1:'small', gr:'tropic' },'ワニのいる湿地','草の湿地を、エアボートが走ります。','エバーグレーズ','アメリカ フロリダ州 エバーグレーズ付近']]);
W('orlando','フロリダ・ケープカナベラル','アメリカ','us',28.57,-80.65,'America/New_York',{ pal:'white', gr:'tropic', tree:'palm' },[
 ['rocket',{ termC:'#3D7CC9' },'ロケットの発射台','海の近くの発射台から、ロケットが宇宙へ。','ケネディ宇宙センター','アメリカ フロリダ州 メリット島付近'],
 ['beach',{ h:[3,7], v:['surf'] },'ロケットが見える浜','浜から、ロケットの打ち上げを見ます。','ココアビーチ','アメリカ フロリダ州 ココアビーチ付近'],
 ['airport',{ pal:'glass', tree:'palm' },'大きな空港','世界中から飛行機が来る空港。','オーランド国際空港','アメリカ フロリダ州 オーランド付近']]);
W('boston','ボストン','アメリカ','us',42.36,-71.06,'America/New_York',{ pal:'brick', tree:'round' },[
 ['old',{ lm:['clock',{ c:'#B98B6E', h:6, roof:'#F2EEE6' }], h:[3,6], v:['tram'], tramC:'#6FBF73' },'レンガの古い町','赤レンガの建物と、白い塔。','ボストン・ビーコンヒル','アメリカ マサチューセッツ州 ボストン ビーコンヒル付近'],
 ['river',{ pal:'glass', h:[5,12], boat:'small', boat2:'yacht' },'川とボート','川でボートの練習をする学生たち。','ボストン・チャールズ川','アメリカ マサチューセッツ州 ボストン チャールズ川付近'],
 ['harbor',{ pal:'glass', h:[5,13], b1:'ferry', b2:'cargo' },'港の町','古い港と、新しいビル。','ボストン・ハーバー','アメリカ マサチューセッツ州 ボストン港付近']]);
W('neworleans','ニューオーリンズ','アメリカ','us',29.95,-90.07,'America/Chicago',{ pal:'pastel', tree:'round' },[
 ['old',{ lm:['cathedral',{ c:'#F2EEE6' }], h:[2.5,4.5], v:['tram','carriage'], tramC:'#C8483C' },'ジャズの町の教会','白い大聖堂と、ジャズの音楽。','ニューオーリンズ・ジャクソン広場','アメリカ ルイジアナ州 ニューオーリンズ フレンチクォーター付近'],
 ['river',{ boat:'yakata', boat2:'cargo', h:[3,7] },'大きな川の蒸気船','ミシシッピ川を、蒸気船が進みます。','ミシシッピ川','アメリカ ルイジアナ州 ニューオーリンズ付近'],
 ['old',{ lm:'merlionfountain', pal:'color', h:[2.5,4] },'カラフルなバルコニー','かざりのついたバルコニーの家。','バーボン通り','アメリカ ルイジアナ州 ニューオーリンズ バーボン通り付近']]);
W('anchorage','アラスカ・アンカレッジ','アメリカ','us',61.22,-149.9,'America/Anchorage',{ pal:'wood', gr:'snow', tree:'pine', aur:1 },[
 ['ice',{ lm:'peaks', fx:'snow' },'オーロラの町','夜空に、オーロラがひろがります。','アンカレッジ','アメリカ アラスカ州 アンカレッジ付近'],
 ['nature',{ lm:'matterhorn', gr:'snow', v:['heli'], house:1 },'北米でいちばん高い山','雪の大きな山を、ヘリで見に行きます。','デナリ','アメリカ アラスカ州 デナリ国立公園付近'],
 ['harbor',{ house:1, pal:'nordic', b1:'ferry', b2:'small', gr:'snow', v:['plane'] },'氷河の海','青い氷河が、海に流れこみます。','スワード','アメリカ アラスカ州 スワード付近']]);
W('toronto','トロント','カナダ','ca',43.65,-79.38,'America/Toronto',{ pal:'glass', tree:'round' },[
 ['harbor',{ lm:['needle',{ h:19, c:'#D7DCE2' }], h:[6,14], b1:'ferry', v:['plane'] },'湖のタワー','湖のそばに、とても高いタワー。','トロント・CNタワー','カナダ オンタリオ州 トロント フロントストリート付近'],
 ['old',{ lm:['castleEU',{ c:'#B8B0A0', roof:'#5E8F7A' }], h:[3,7], v:['tram'], tramC:'#E8504A' },'赤い路面電車','赤い路面電車と、古い建物。','トロント・クイーンストリート','カナダ オンタリオ州 トロント クイーンストリート付近'],
 ['nature',{ lm:['peaks',{ snow:false }], lake:'W', house:1, b1:'tour', v:['heli'] },'大きな滝','ごうごう流れる、とても大きな滝。','ナイアガラの滝','カナダ オンタリオ州 ナイアガラフォールズ付近']]);
W('vancouver','バンクーバー','カナダ','ca',49.28,-123.12,'America/Vancouver',{ pal:'glass', tree:'pine' },[
 ['harbor',{ h:[5,12], b1:'ferry', b3:'yacht', v:['plane'] },'山と海の町','ガラスのビルのうしろに、雪の山。','バンクーバー・コールハーバー','カナダ ブリティッシュコロンビア州 バンクーバー付近'],
 ['park',{ lm:'tvtower', h:[3,7], leaf:['#3F8A63','#45956B'] },'森の公園','大きな木がいっぱいの公園。','スタンレーパーク','カナダ ブリティッシュコロンビア州 バンクーバー付近'],
 ['nature',{ lm:'peaks', gr:'snow', v:['lift'], pal:'wood' },'雪山のスキー場','ゴンドラで、雪の山の上へ。','ウィスラー','カナダ ブリティッシュコロンビア州 ウィスラー付近']]);
W('montreal','モントリオール','カナダ','ca',45.5,-73.57,'America/Toronto',{ pal:'stone', roof:'green' },[
 ['old',{ lm:['cathedral',{ c:'#B8B0A0' }], h:[3,6], v:['carriage'] },'古い教会と馬車','フランスのような、石の町並み。','モントリオール旧市街','カナダ ケベック州 モントリオール旧市街付近'],
 ['river',{ lm:['castleEU',{ c:'#C9876A', roof:'#5E8F7A' }], h:[3,6], boat:'ferry' },'川の上のお城ホテル','川を見下ろす、お城のようなホテル。','ケベック・シティー','カナダ ケベック州 ケベック・シティー付近'],
 ['farm',{ crop:'f', cropC:'#E8763A', flower:'#E8504A', house:1, tree:'round', v:['balloon'] },'紅葉の森','赤や黄色に色づく、カエデの森。','ローレンシャン高原','カナダ ケベック州 ローレンシャン付近']]);
W('mexicocity','メキシコシティ','メキシコ','mx',19.43,-99.13,'America/Mexico_City',{ pal:'color', gr:'dry' },[
 ['old',{ lm:['cathedral',{ c:'#C9B08F' }], h:[3,6], plaza:'s' },'大きな広場と大聖堂','とても広い広場と、大きな大聖堂。','メキシコシティ・ソカロ','メキシコ メキシコシティ ソカロ付近'],
 ['desert',{ lm:'mayan', gr:'dry', v:['balloon'] },'太陽のピラミッド','階段のついた、大きなピラミッド。','テオティワカン','メキシコ メキシコ州 テオティワカン付近'],
 ['canal',{ pal:'color', boat:'tour' },'カラフルな舟の運河','花でかざった、カラフルな舟。','ソチミルコ','メキシコ メキシコシティ ソチミルコ付近']]);
W('cancun','カンクン','メキシコ','mx',21.16,-86.85,'America/Cancun',{ pal:'white', gr:'tropic', tree:'palm' },[
 ['beach',{ h:[4,9], sea:'e', v:['surf'] },'カリブの青い海','すきとおった、カリブの海。','カンクン・ホテルゾーン','メキシコ キンタナ・ロー州 カンクン付近'],
 ['temple',{ lm:'mayan', gate:false, court:'g', house:1, tree:'palm' },'ジャングルのピラミッド','森の中の、むかしのピラミッド。','チチェン・イッツァ','メキシコ ユカタン州 チチェン・イッツァ付近'],
 ['harbor',{ lm2:['mayan'], house:1, sea:'e', b1:'yacht' },'海辺の遺跡','海を見下ろす、むかしの神殿。','トゥルム','メキシコ キンタナ・ロー州 トゥルム付近']]);
W('havana','ハバナ','キューバ','cu',23.11,-82.37,'America/Havana',{ pal:'pastel', tree:'palm', gr:'tropic' },[
 ['old',{ lm:['capitol',{ c:'#E6DDC8' }], h:[2.5,5], cars:['car','car','taxi'], taxi:'#E86FA5' },'クラシックカーの町','カラフルな古い車が、たくさん走ります。','ハバナ旧市街','キューバ ハバナ 旧市街付近'],
 ['beach',{ pal:'pastel', h:[3,6], sea:'W', lm:['lighthouse'], lmx:-9 },'海ぞいの長い道','波がうちよせる、長い海ぞいの道。','ハバナ・マレコン','キューバ ハバナ マレコン通り付近'],
 ['farm',{ crop:'c', cropC:'#3F8A63', lm:'sugarloaf', house:1 },'たばこ畑と岩山','緑の畑に、まるい岩山。','ビニャーレス','キューバ ピナール・デル・リオ州 ビニャーレス付近']]);
W('rio','リオデジャネイロ','ブラジル','br',-22.91,-43.17,'America/Sao_Paulo',{ pal:'white', gr:'tropic', tree:'palm' },[
 ['nature',{ lm:'christ', house:1, pal:'pastel', v:['heli'] },'山の上の大きな像','山の上で、両手を広げる大きな像。','リオ・コルコバードの丘','ブラジル リオデジャネイロ コルコバード付近'],
 ['beach',{ lm:'sugarloaf', lmx:-7, h:[4,9], v:['surf'] },'コパカバーナの浜','白い砂浜と、まるい岩山。','リオ・コパカバーナ','ブラジル リオデジャネイロ コパカバーナ付近'],
 ['sky',{ lm:'stadium', pal:'color', h:[3,7] },'大きなサッカー場','世界でいちばん有名なサッカー場のひとつ。','リオ・マラカナン','ブラジル リオデジャネイロ マラカナン付近']]);
W('saopaulo','サンパウロ','ブラジル','br',-23.55,-46.63,'America/Sao_Paulo',{ pal:'glass', gr:'tropic' },[
 ['sky',{ h:[7,16], v:['heli','plane'] },'ヘリがいっぱいの街','ビルの屋上から、ヘリが飛びたちます。','サンパウロ・パウリスタ通り','ブラジル サンパウロ パウリスタ通り付近'],
 ['park',{ lm:['capitol',{ c:'#F2EEE6' }], h:[6,14] },'大きな公園','ビルの中の、広い緑の公園。','サンパウロ・イビラプエラ公園','ブラジル サンパウロ イビラプエラ付近'],
 ['old',{ lm:['cathedral',{ c:'#B8B0A0' }], pal:'color', h:[3,7], sign:1 },'日本人街','赤い鳥居と、日本のお店。','サンパウロ・リベルダーデ','ブラジル サンパウロ リベルダーデ付近']]);
W('buenosaires','ブエノスアイレス','アルゼンチン','ar',-34.6,-58.38,'America/Argentina/Buenos_Aires',{ pal:'stone' },[
 ['park',{ lm:'obelisk', h:[5,11] },'大通りのオベリスク','とても広い大通りの、白い塔。','ブエノスアイレス・7月9日大通り','アルゼンチン ブエノスアイレス 共和国広場付近'],
 ['old',{ lm:'merlionfountain', pal:'color', h:[2,4], house:1 },'カラフルな港町','カラフルなトタンの家と、タンゴ。','ブエノスアイレス・カミニート','アルゼンチン ブエノスアイレス ボカ地区付近'],
 ['nature',{ lm:'peaks', gr:'snow', lake:'e', house:1 },'青い氷河','青白い氷河が、湖に流れこみます。','ペリト・モレノ氷河','アルゼンチン サンタクルス州 ロス・グラシアレス付近']]);
W('lima','リマ','ペルー','pe',-12.05,-77.04,'America/Lima',{ pal:'adobe', gr:'dry' },[
 ['old',{ lm:['cathedral',{ c:'#E9D3A0' }], h:[2.5,5] },'黄色い広場','黄色い建物と、木のバルコニー。','リマ・アルマス広場','ペルー リマ アルマス広場付近'],
 ['beach',{ pal:'glass', h:[5,11], v:['surf'] },'がけの上の町','海を見下ろすがけの上に、町があります。','リマ・ミラフローレス','ペルー リマ ミラフローレス付近'],
 ['desert',{ lm:['pyramid',{ s:5, n:4, c:'#C9A27A' }], v:['balloon'] },'砂漠の地上絵','空から見ると、大きな絵が見えます。','ナスカ','ペルー イカ県 ナスカ付近']]);
W('cusco','クスコ','ペルー','pe',-13.53,-71.97,'America/Lima',{ pal:'adobe', roof:'tile', house:1 },[
 ['nature',{ lm:'sugarloaf', house:1, flat:1, pal:'stone', lake:'g' },'空中都市','高い山の上の、石の町のあと。','マチュピチュ','ペルー クスコ県 マチュピチュ付近'],
 ['old',{ lm:['cathedral',{ c:'#C9A27A' }], h:[2,4] },'石の町の広場','インカの石がきの上に、建物がならびます。','クスコ・アルマス広場','ペルー クスコ アルマス広場付近'],
 ['farm',{ crop:'f', cropC:'#C9A27A', flower:'#E85D75', v:['train'] },'山の虹色','しまもようの、虹色の山。','ビニクンカ（虹の山）','ペルー クスコ県 ビニクンカ付近']]);
W('bogota','ボゴタ','コロンビア','co',4.71,-74.07,'America/Bogota',{ pal:'brick', roof:'tile' },[
 ['old',{ lm:['cathedral',{ c:'#E6DDC8' }], h:[3,6] },'ボリバル広場','大聖堂と、ハトがいっぱいの広場。','ボゴタ・ボリバル広場','コロンビア ボゴタ ボリバル広場付近'],
 ['nature',{ lm:['peaks',{ snow:false }], v:['lift'], house:1, pal:'brick' },'山の上の教会','ロープウェイで、山の上の白い教会へ。','モンセラーテの丘','コロンビア ボゴタ モンセラーテ付近'],
 ['farm',{ crop:'c', cropC:'#3F8A63', house:1, pal:'color' },'コーヒー畑','山の斜面に、コーヒーの木。','コーヒー生産地帯','コロンビア キンディオ県付近']]);
W('santiago','サンティアゴ','チリ','cl',-33.45,-70.67,'America/Santiago',{ pal:'glass', gr:'dry' },[
 ['sky',{ lm:'peaks', h:[6,15] },'アンデスの見える街','高いビルのうしろに、雪のアンデス山脈。','サンティアゴ・プロビデンシア','チリ サンティアゴ プロビデンシア付近'],
 ['old',{ lm:['cathedral',{ c:'#E6DDC8' }], pal:'stone', h:[3,6] },'アルマス広場','ヤシの木と、古い大聖堂。','サンティアゴ・アルマス広場','チリ サンティアゴ アルマス広場付近'],
 ['farm',{ crop:'c', cropC:'#6F4A8C', house:1, pal:'adobe', v:['balloon'] },'ぶどう畑','山のふもとに、ぶどう畑が広がります。','マイポ・ヴァレー','チリ サンティアゴ首都州 マイポ付近']]);
W('easterisland','イースター島','チリ','cl',-27.11,-109.35,'Pacific/Easter',{ pal:'stone', gr:'green', house:1 },[
 ['nature',{ lm:'moai', lake:'W' },'ならぶ石の顔','海を背中に、大きな石の顔がならびます。','イースター島・アフ・トンガリキ','チリ バルパライソ州 イースター島付近'],
 ['beach',{ lm:'moai', lmx:-8, h:[2,4] },'ヤシの浜とモアイ','白い砂浜と、ヤシの木とモアイ。','アナケナビーチ','チリ イースター島 アナケナ付近'],
 ['nature',{ lm:'volcano', lake:'w', house:1 },'火山の湖','火山の中に、まるい湖。','ラノ・カウ','チリ イースター島 ラノ・カウ付近']]);
W('uyuni','ウユニ','ボリビア','bo',-20.13,-67.49,'America/La_Paz',{ pal:'adobe', gr:'#F2F6FA', house:1, flat:1 },[
 ['nature',{ lm:['peaks',{ snow:false }], lake:'w', gr:'#F2F6FA' },'空をうつす塩の湖','地面がかがみのように、空をうつします。','ウユニ塩湖','ボリビア ポトシ県 ウユニ付近'],
 ['desert',{ lm:'tablemtn', gr:'#F7F4EE', v:['balloon'] },'まっ白な大地','どこまでも白い、塩の大地。','ウユニ・インカワシ島','ボリビア ポトシ県 インカワシ島付近'],
 ['farm',{ crop:'f', cropC:'#E85D75', flower:'#E86FA5', gr:'dry', lm:'volcano' },'ピンクのフラミンゴの湖','赤い湖に、フラミンゴがいっぱい。','ラグーナ・コロラダ','ボリビア ポトシ県 ラグーナ・コロラダ付近']]);
W('galapagos','ガラパゴス','エクアドル','ec',-0.74,-90.31,'Pacific/Galapagos',{ pal:'white', gr:'dry', house:1 },[
 ['beach',{ lm:'volcano', lmx:-6, sea:'e', h:[2,4] },'ゾウガメの島','のんびり歩く、大きなゾウガメ。','サンタクルス島','エクアドル ガラパゴス諸島 サンタクルス島付近'],
 ['harbor',{ house:1, b1:'yacht', b2:'small', sea:'e' },'アシカの港','港のベンチで、アシカがお昼寝。','プエルト・アヨラ','エクアドル ガラパゴス諸島 プエルト・アヨラ付近'],
 ['nature',{ lm:'volcano', lake:'e', gr:'dry' },'火山の島','黒い溶岩の、ふしぎな島。','バルトロメ島','エクアドル ガラパゴス諸島 バルトロメ島付近']]);
// ---- アフリカ ----
W('cairo','カイロ','エジプト','eg',30.04,31.24,'Africa/Cairo',{ pal:'adobe', gr:'desert', tree:'palm' },[
 ['desert',{ lm:'pyramids', v:['camel'] },'三つのピラミッド','砂漠にならぶ、大きなピラミッド。','ギザのピラミッド','エジプト ギザ県 ギザ付近'],
 ['river',{ lm:['mosque',{ c:'#E6DDC8', dc:'#C9B08F' }], boat:'yacht', boat2:'tour', h:[4,10] },'ナイル川の帆かけ船','ナイル川を、白い帆の船が進みます。','カイロ・ナイル川','エジプト カイロ ザマレク付近'],
 ['old',{ lm:['mosque',{ c:'#D9A877', dc:'#C9B08F', m:2 }], h:[2.5,5], sign:1 },'ランプの市場','光るランプのお店が、ずらり。','カイロ・ハン・ハリーリ','エジプト カイロ ハン・ハリーリ付近']]);
W('marrakech','マラケシュ','モロッコ','ma',31.63,-8.0,'Africa/Casablanca',{ pal:'adobe', gr:'desert', tree:'palm', roof:'tile' },[
 ['old',{ lm:['clock',{ c:'#C98F5F', h:9, roof:'#3D9A5E' }], h:[2,4], house:1, flat:1, v:['carriage'] },'赤い町の広場','赤い土の町と、にぎやかな広場。','マラケシュ・フナ広場','モロッコ マラケシュ ジャマ・エル・フナ広場付近'],
 ['desert',{ lm:['pyramid',{ s:4, n:3, c:'#E8B07A' }], v:['camel','balloon'] },'サハラ砂漠','オレンジ色の砂の山と、らくだ。','メルズーガ','モロッコ エルラシディア州 メルズーガ付近'],
 ['old',{ lm:'merlionfountain', pal:'blue', house:1, roof:'blue', h:[2,4] },'青い町','かべも階段も、ぜんぶ青い町。','シャウエン','モロッコ シャウエン付近']]);
W('capetown','ケープタウン','南アフリカ','za',-33.92,18.42,'Africa/Johannesburg',{ pal:'pastel', tree:'round' },[
 ['harbor',{ lm:'tablemtn', h:[4,9], b1:'tour', b3:'yacht' },'テーブルの山','てっぺんが平らな山と、港。','ケープタウン・ウォーターフロント','南アフリカ 西ケープ州 ケープタウン付近'],
 ['old',{ lm:'merlionfountain', pal:'color', house:1, flat:1 },'カラフルな家の町','虹色の家が、坂にならびます。','ボ・カープ','南アフリカ 西ケープ州 ケープタウン ボ・カープ付近'],
 ['beach',{ lm:['lighthouse'], lmx:-9, pal:'white', house:1, sea:'W' },'ペンギンのいる浜','岩の浜で、ペンギンが歩きます。','ボルダーズビーチ','南アフリカ 西ケープ州 サイモンズタウン付近']]);
W('nairobi','ナイロビ','ケニア','ke',-1.29,36.82,'Africa/Nairobi',{ pal:'glass', gr:'dry', tree:'round' },[
 ['farm',{ crop:'f', cropC:'#C9C98A', flower:'#C9A27A', v:['balloon'], house:1 },'サバンナの気球','サバンナの空を、気球でお散歩。','マサイマラ','ケニア ナロク郡 マサイマラ付近'],
 ['sky',{ h:[5,12], tree:'round' },'緑の都会','緑の木が多い、アフリカの都会。','ナイロビ中心部','ケニア ナイロビ 中心部付近'],
 ['nature',{ lm:'fuji', gr:'dry', lake:'w', house:1 },'雪の山とサバンナ','アフリカでいちばん高い、雪の山。','アンボセリ','ケニア カジアド郡 アンボセリ付近']]);
W('zanzibar','ザンジバル','タンザニア','tz',-6.16,39.19,'Africa/Dar_es_Salaam',{ pal:'white', gr:'tropic', tree:'palm' },[
 ['beach',{ sea:'e', h:[2,4], house:1, b1:'yacht' },'白い砂浜と帆の舟','白い帆の舟と、青い海。','ザンジバル・ヌングイ','タンザニア ザンジバル島 ヌングイ付近'],
 ['old',{ lm:['castleEU',{ c:'#E6DDC8', roof:'#C9876A' }], h:[2.5,5] },'石の町','木のとびらの、古い石の町。','ストーンタウン','タンザニア ザンジバル島 ストーンタウン付近'],
 ['nature',{ lm:'fuji', gr:'dry', house:1 },'アフリカの屋根','雪をかぶった、大きな山。','キリマンジャロ','タンザニア キリマンジャロ州付近']]);
W('victoriafalls','ビクトリアの滝','ザンビア','zm',-17.92,25.86,'Africa/Lusaka',{ pal:'adobe', gr:'tropic', tree:'round' },[
 ['nature',{ lm:['peaks',{ snow:false }], lake:'W', v:['heli'], house:1 },'雷の音の滝','ごうごうとけむる、大きな滝。','ビクトリアの滝','ザンビア リビングストン付近'],
 ['bridge',{ bridgeC:'#8C9AA8', house:1, sea:'w' },'滝の前の橋','滝のすぐそばの、鉄の橋。','ビクトリアフォールズ橋','ザンビア ジンバブエ国境付近'],
 ['farm',{ crop:'f', cropC:'#C9C98A', flower:'#C9A27A', house:1, v:['balloon'] },'ゾウのいる川','川辺で水をのむ、ゾウの群れ。','チョベ川','ボツワナ チョベ国立公園付近']]);
// ---- オセアニア ----
W('sydney','シドニー','オーストラリア','au',-33.87,151.21,'Australia/Sydney',{ pal:'glass', tree:'round' },[
 ['harbor',{ pen:1, lm:'opera', h:[6,13], b1:'ferry', b1c:'#3D9A5E' },'貝がらの劇場','白い貝がらのような屋根の劇場。','シドニー・オペラハウス','オーストラリア ニューサウスウェールズ州 シドニー ベネロングポイント付近'],
 ['bridge',{ bridgeC:'#8C9AA8', h:[5,11] },'大きな鉄の橋','港をまたぐ、大きな鉄の橋。','シドニー・ハーバーブリッジ','オーストラリア ニューサウスウェールズ州 シドニー付近'],
 ['beach',{ h:[3,6], v:['surf'] },'サーフィンのビーチ','いつもサーファーがいる、有名な浜。','ボンダイビーチ','オーストラリア ニューサウスウェールズ州 ボンダイ付近']]);
W('melbourne','メルボルン','オーストラリア','au',-37.81,144.96,'Australia/Melbourne',{ pal:'stone', tree:'round' },[
 ['river',{ pal:'glass', h:[6,14], boat:'tour', v:['tram'], tramC:'#6FBF73' },'川と路面電車','緑の路面電車が、町じゅうを走ります。','メルボルン・フリンダース通り','オーストラリア ビクトリア州 メルボルン付近'],
 ['beach',{ pal:'color', house:1, h:[2,3] },'カラフルな小屋の浜','砂浜に、カラフルな小屋がならびます。','ブライトンビーチ','オーストラリア ビクトリア州 ブライトン付近'],
 ['nature',{ lm:'tablemtn', lake:'W', gr:'dry' },'海の岩の柱','海に立つ、大きな岩の柱。','グレートオーシャンロード','オーストラリア ビクトリア州 ポートキャンベル付近']]);
W('goldcoast','ゴールドコースト','オーストラリア','au',-28.0,153.43,'Australia/Brisbane',{ pal:'glass', tree:'palm' },[
 ['beach',{ h:[7,16], v:['surf','heli'] },'ビルとサーフィン','高いビルのすぐ前が、サーフィンの海。','サーファーズパラダイス','オーストラリア クイーンズランド州 ゴールドコースト付近'],
 ['nature',{ lm:['peaks',{ snow:false }], lake:'w', tree:'palm', house:1 },'森の国立公園','コアラがいる、緑の森。','スプリングブルック','オーストラリア クイーンズランド州付近'],
 ['harbor',{ pal:'white', house:1, sea:'e', b1:'yacht', v:['plane'] },'サンゴの海','すきとおった、サンゴの海。','グレートバリアリーフ','オーストラリア クイーンズランド州 ケアンズ沖付近']]);
W('uluru','ウルル','オーストラリア','au',-25.34,131.04,'Australia/Darwin',{ pal:'adobe', gr:'desert' },[
 ['desert',{ lm:['tablemtn',{ red:1 }], v:['camel'] },'赤い大きな岩','砂漠のまんなかの、とても大きな赤い岩。','ウルル','オーストラリア 北部準州 ウルル付近'],
 ['desert',{ lm:['sugarloaf',{ red:1 }], lm2:['sugarloaf',{ red:1 }], v:['balloon'] },'まるい岩の山','まるい岩が、いくつもならびます。','カタ・ジュタ','オーストラリア 北部準州 カタ・ジュタ付近'],
 ['farm',{ crop:'f', cropC:'#C98F5F', flower:'#E8604C', house:1, gr:'desert' },'赤い大地','赤い土が、どこまでも。','アリススプリングス','オーストラリア 北部準州 アリススプリングス付近']]);
W('auckland','オークランド','ニュージーランド','nz',-36.85,174.76,'Pacific/Auckland',{ pal:'pastel', tree:'round' },[
 ['harbor',{ lm:['needle',{ h:17 }], h:[5,11], b1:'yacht', b3:'yacht' },'ヨットの町のタワー','ヨットがいっぱいの港と、高いタワー。','オークランド・スカイタワー','ニュージーランド オークランド ヴィクトリア通り付近'],
 ['farm',{ crop:'f', cropC:'#5FA84E', flower:'#FFFFFF', house:1 },'ひつじの丘','緑の丘に、ひつじがいっぱい。','ワイカト','ニュージーランド ワイカト付近'],
 ['nature',{ lm:'volcano', lake:'w', house:1 },'湯けむりの町','地面から、湯けむりがもくもく。','ロトルア','ニュージーランド ロトルア付近']]);
W('queenstown','クイーンズタウン','ニュージーランド','nz',-45.03,168.66,'Pacific/Auckland',{ pal:'wood', tree:'pine', house:1 },[
 ['nature',{ lm:'peaks', b1:'ferry', v:['lift','heli'] },'湖と雪の山','青い湖と、ギザギザの雪の山。','クイーンズタウン・ワカティプ湖','ニュージーランド オタゴ地方 クイーンズタウン付近'],
 ['nature',{ lm:'matterhorn', lake:'W', v:['plane'] },'フィヨルドの滝','がけから、たくさんの滝が落ちます。','ミルフォード・サウンド','ニュージーランド サウスランド地方付近'],
 ['farm',{ crop:'f', cropC:'#B07AD9', flower:'#E86FA5', lm:'peaks' },'ルピナスの花畑','湖のほとりに、色とりどりのルピナス。','テカポ湖','ニュージーランド カンタベリー地方 テカポ付近']]);
W('fiji','フィジー','フィジー','fj',-17.71,178.07,'Pacific/Fiji',{ pal:'white', gr:'tropic', tree:'palm', house:1 },[
 ['beach',{ sea:'e', b1:'yacht' },'南の島の楽園','ヤシの木と、エメラルドの海。','ママヌザ諸島','フィジー ママヌザ諸島付近'],
 ['harbor',{ sea:'e', b1:'small', b2:'yacht', lm2:['lighthouse'] },'小さな島めぐり','小さな船で、まわりの島へ。','デナラウ港','フィジー ビチレブ島 デナラウ付近'],
 ['farm',{ crop:'c', cropC:'#5FA84E', lm:'sugarloaf', v:['train'] },'さとうきび畑の列車','さとうきびを運ぶ、小さな列車。','ナンディ','フィジー ビチレブ島 ナンディ付近']]);
// 地図のもと：Natural Earth（world-atlas 50m, パブリックドメイン）から作った、3度ごとの陸地のブロックと、国ごとの拡大図
const GEO={W:120,H:50,LAT0:84,S:3,mask:"0a1F0E1I0}0b1H0B1P0K101B0V1B0r101B01B01C0C1P0]10K1D0i1C0B10101B0B1B0G1L0Y10F101I01C01B0D10S1B0N1C0B101G0E1H0S10L1B01\\0G1B0C1\\0101C0C1G0P1I0B1H01c0B10C1[0101B0E1D0F1B0I1C01s0F1X0E1B0H1B0P1D01m0101C0J10E1O0E1C010S10C101B01h0F10U1P0C1F0R10D1B0B1f0G1B0W1P01G0P101B01n0D10Z1S0U1q0_1S0U1K0101C0B1\\0a1R0T101C01B01D0C1C01\\0B10_1P0V1C0E1C0B1G01V01B0d1P0V1C0D10B101G0B1W010C10a1N0X1E0I1\\0D1B0c1L0X1H0B1B0B1]0C10g1E0D10W1T01X0k1D0[1V0C1T0m1B0F10U1Q01G0C1O0o1C0B10E10R1Q0B1E0E1D0C1D010r1D0X1R01D0F1C0D101C0D10q1B0V1V0I1B0G1B0w10C1C0Q1V0H1B0H10z1F0P1U0X10t1I0N10E1M0P10E1B0v1I0T1L0R1B01C0v1I01B0R1K0T10B1B0101010p1N0Q1I0U10J1C0m1O0P1I0W1B0H1C0m1N0Q1H0q10`1L0Q1J0B10Z1B0B10p1K0Q1I0B1B0X1G0q1J0Q1H0C10X1I0p1I0S1G0B1B0V1L0n1H0U1F0[1M0m1H0U1F0[1M0m1G0W1D0]1L0m1F0X10`10F1D0m1F0}0E1C0H10d1D0}0R10e1B0}0R10e1C0}0Q10f1B0}0y1B0}0}0}0}0}0}0}0}0}0N",cs:{"in":[79.5,22.8,[2005,2125,2244,2245,2246,2251,2364,2365,2366,2367,2368,2369,2370,2371,2483,2484,2485,2486,2487,2488,2489,2604,2605,2606,2607,2724,2725,2726,2845,2846,2965,2966],36,34,65.83,37.83,0.9402,0.9437,"1}1x212C1_2E1_2E1_2E1_2F1]2H1[2H1O2C1I2K1K2E1G2P1H2D1I2S12F1E01D2S1D2C1E0B12U1C2C1F0C2V1B2B1G0C2V1B021G0D2R0F1H0G2O0G1G0G2N0I1F0H2L0J1F0H2J0M1E0H2I0M1C01B0I2F0S1B0I2F0S1B0I2F0S1B0J2E0T10J2E0M20F10K2D0T10K2C0T10L2B0B10R1B0O1B0R10O1B0b10T"],"cn":[103.3,36.8,[1300,1301,1419,1420,1421,1422,1528,1529,1539,1540,1541,1542,1543,1544,1647,1648,1649,1650,1651,1657,1658,1659,1660,1661,1662,1663,1766,1767,1768,1769,1770,1771,1772,1773,1774,1775,1776,1777,1778,1779,1781,1885,1886,1887,1888,1889,1890,1891,1892,1893,1894,1895,1896,1897,1898,1899,1900,2006,2007,2008,2009,2010,2011,2012,2013,2014,2015,2016,2017,2018,2019,2126,2127,2128,2129,2130,2131,2132,2133,2134,2135,2136,2137,2138,2139,2248,2249,2250,2252,2253,2254,2255,2256,2257,2258,2259,2260,2373,2374,2375,2376,2377,2378,2379,2493,2496,2497,2616],36,22,68.72,58.45,1.9702,1.958,"1}1I0B1}12C1_2F1O2B1O2H1I2D1M2I1B01F2H1H2J1B0B1E2M12K10E1C2W021B0F1C2W0C1B0E1D2V0C1B0C1G2U0J1E2V0D10D1G2T0I1I2C1C2L0I1O2K0J1O2J010I1K01C2B1B2D0O1G0C1G0S1F0E1F0G10K1D0G101E0F10I"],"id":[114,-0.2,[3212,3333,3336,3337,3338,3454,3457,3458,3460,3462,3464,3574,3585,3586,3696,3697,3706],36,31,107.91,5.37,0.3356,0.34,"0W1K0V1K0W1N0V1E2F10W1F2F0W1G2E0W1H2E0S1J2H0R1K2H0P1J2J0J210D1J2J0I2C1C01C2B1D2L0H2D1E2U0F2[0I2Z0K2Y0K2X0G20D2Y0F20E2W0G20F2T0H2B0F2T0H2B0F2S0I2B0G2S0G2D0F2R0H2D0G2B0B2M0H2C0L2C0B202E0I2C0T2E0J20T20C20J20c20c20b2B"],"us":[-98.8,39.9,[487,488,605,606,607,608,609,610,611,612,726,727,728,729,730,731,732,845,846,847,848,849,850,851,852,968,974,1095,1096,1459,1460,1461,1462,1463,1464,1465,1466,1467,1468,1469,1470,1471,1579,1580,1581,1582,1583,1584,1585,1586,1587,1588,1589,1590,1591,1592,1594,1595,1596,1699,1700,1701,1702,1703,1704,1705,1706,1707,1708,1709,1710,1711,1712,1713,1714,1819,1820,1821,1822,1823,1824,1825,1826,1827,1828,1829,1830,1831,1832,1833,1834,1940,1941,1942,1943,1944,1945,1946,1947,1948,1949,1950,1951,1952,1953,2063,2065,2066,2067,2068,2069,2070,2071,2072,2187,2192],36,18,-129.33,53.99,1.86,1.8596,"1Z01I01c0B1P21N0B10C2T1L0D2V1G21C0C2V1C2D0B10D2]0G2[0I2Y0L2Y0L2W0O12R0Q101D2M0R1G2C0G20R101F20H20S101F0J10R101E0`1D0E10D10H"],"pk":[69.2,29.9,[2004,2123,2124,2241,2242,2243,2361,2362,2363],36,30,59.55,38.33,0.5222,0.5292,"1}1}1I2H1\\2I1[2J1Z2J1Y2E1]2H1]2G1[2I1[2K1V2M1U2O1T2O1U2N1L21G2O1N2V1O2S1R2R1R2N1W2L1V2O1T2P1P01C2H02H1O0N2H1N0O2E121N0Q1S0Q1S0U1O"],"br":[-53.2,-10.7,[3277,3279,3281,3282,3397,3398,3399,3400,3401,3403,3404,3516,3517,3518,3519,3520,3521,3522,3523,3524,3525,3526,3635,3636,3637,3638,3639,3640,3641,3642,3643,3644,3645,3646,3647,3756,3758,3759,3760,3761,3762,3763,3764,3765,3766,3767,3879,3880,3881,3882,3883,3884,3885,3886,4001,4002,4003,4004,4005,4006,4121,4122,4123,4124,4125,4126,4241,4242,4243,4244,4245,4362,4363,4481,4482,4483,4602],36,36,-77.14,8.39,1.2629,1.2575,"1N0V1O0U1S0Q1K2C1F20O1J2D1E2B0O1F2B1B2D12G0N1F2P0N1F2N02C0L1F2T0J1F2X0F1D2\\0D1C2^0C1C2_0B1C2^0C1D2]0C1I2W0D1J2U0F1L2Q0G1L2Q0I1J2Q0K1J2O0K1J2O0L1I2N0M1I2N0L1L2K0M1L2H0P1M2E0R1N2D0R1M2E0R1L2E0S1K2E0S1M2C0U1N20T1O0U1K0X1M0T"],"ng":[8.1,9.6,[2821,2824,2941,2942,2943,2944,3061,3062,3063],36,30,1.69,14.87,0.3873,0.3865,"1}1v2E1Q2B1K2G1B2B1D2F12D1J2Z1I2[1I2\\1H2\\1H2[1I2Z1J2Y1K2Y1J2Z1J2Y1J2Z1J2Y1K2X1L2X1L2W1M2W1M2R1C21K0H2K1Q0I2J1Q0J2H1R0J2H1R0J2G01R0S1Q0T1P0U1O"],"bd":[90.2,23.9,[2490],36,40,87.02,27.57,0.1836,0.1945,"1}1}1}1D21c2B1a2F1B21[2I1\\2H1]2G1_2E1]2T1O2W1L2V1N2V1P2S1R2P1T2N1V2N1V2J02C1D2B1P2I0B2C1C2C1Q2I02C1C2C1Q2S1Q2S1Q2J020C2E1Q2H020C202D1K01E2D02C02020C2D1Q2D0B20H2D1K01B01B2B0N2C1I0C10B10P2D1F0[2C1F0[21H0\\21G0]1G0]1G0^1F0a1C0a1C0`1B0B"],"mx":[-102.2,23.9,[2061,2062,2064,2183,2184,2185,2186,2304,2305,2306,2307,2425,2426,2545,2546,2547,2550,2667,2668,2669],36,24,-119.56,35.14,0.9781,0.9595,"1d0B1b0B1b0C2D1]0D20B2H1U0D20B2H1P0D10E20B2K1F0P2B0B2K1C0S2B0B2K1B0T20B2L10U20C2K0V20C2I0\\2H0\\2H0]2H0G2C0Q2I0G2C0R2I0E2D0S2I02F0W2J1C0Y2I1B0_21H0\\1H0^1F0a1C"],"ru":[95.5,65.9,[211,212,322,334,335,336,337,438,445,447,448,449,450,451,452,453,454,455,457,458,459,461,462,467,562,563,565,566,567,568,569,570,571,572,573,574,575,576,577,578,579,580,581,582,583,584,585,586,587,588,589,590,591,592,600,601,670,671,672,673,676,677,678,679,680,681,682,683,685,686,687,688,689,690,691,692,693,694,695,696,697,698,699,700,701,702,703,704,705,706,707,708,709,710,711,712,713,714,715,716,717,718,719,722,790,791,792,793,794,795,796,797,798,799,800,801,802,803,804,805,806,807,808,809,810,811,812,813,814,815,816,817,818,819,820,821,822,823,824,825,826,827,828,829,830,831,832,833,834,835,836,837,838,910,911,912,913,914,915,916,917,918,919,920,921,922,923,924,925,926,927,928,929,930,931,932,933,934,935,936,937,938,939,940,941,942,943,944,945,946,947,948,949,950,951,953,955,956,957,1029,1030,1031,1032,1033,1034,1035,1036,1037,1038,1039,1040,1041,1042,1043,1044,1045,1046,1047,1048,1049,1050,1051,1052,1053,1054,1055,1056,1057,1058,1059,1060,1061,1062,1063,1064,1065,1066,1073,1150,1151,1152,1153,1154,1155,1156,1157,1158,1159,1160,1161,1162,1163,1164,1165,1166,1167,1168,1169,1170,1171,1172,1173,1174,1175,1176,1177,1178,1179,1180,1181,1182,1183,1184,1192,1193,1271,1272,1273,1274,1275,1276,1277,1278,1279,1286,1287,1288,1289,1290,1291,1292,1293,1294,1295,1296,1297,1298,1299,1302,1303,1304,1305,1306,1307,1312,1393,1394,1395,1409,1416,1423,1424,1425,1426,1427,1513,1514,1515,1545,1634,1635,1664],36,12,14.32,90.76,5.2496,5.2165,"0}0K1B0i20B20B2I0B20K1C2B02[0B1D2Y02B0C1B01B2U0C20H1D2E1C2H12D0K1D2C1P20M1C01B01N0R1P01010L1T0P"],"et":[39.6,8.6,[2832,2833,2951,2952,2953,3071,3072,3073,3074,3075,3192,3193],36,29,31.8,16.05,0.4827,0.4756,"1P0G1]0G1_0E1Y2F1B0C1W2I1B0C1I0C1I2K1B0B1G0E1I2L1B01D0H1H2N1B0L1G2N1C0L1G2N1010L1G2N1210H1I2R1C0B1M2R1R2S1Q2T1P2V1L2[1I2^1H2[1J2Y1K2X1M2V1F01H2T1G01H2Q1I0B1K2L1J0C1L2E1O0D1`0D1_0E1^0F"],"ph":[121.4,15.9,[2740,3101],36,40,118.76,19.62,0.1773,0.2012,"0s20}0L20}0C2E0_2G02B0Z2I0Z2J0Z2J0Z2J0Z2K0Y2L0X2L0X2K0Y2K0Y2J0W2B02H0Y2J0Z2J0[2H0\\2H0\\2H0\\2I0]20B2D0]20B2D0_2F0D2B0W2G0C2D0X2D0B2C02B0B2B0B2B0Q2B0D2B0B2D0C2B0M2B020D2B0B20B2D0R2E0C20B20C2C0S2E0J2D0Q2D0N20R2D0M20R2C0C20B20C2B0D2E0F20F20D20F2C0D2D0G2B0P20B20D2C0F20K20J20D2B0S2B0K20B2"],"eg":[29.9,26.5,[2108,2228,2229,2230,2231,2348,2349,2350,2351,2468,2469,2470,2471],36,30,23.7,32.66,0.3936,0.3887,"0\\1I0[1L0X1K2F0H2D0F1L2J02M1L2X1L2Y1K2S02E1K2Y01J2T02D1K2T02D1K2U02B01K2V0E1I2V0E1I2W0E1H2W0F1G2X0E1G2X0F1F2Y0F1E2Y0F1E2Z0F1D2[0E1D2[0F1C2[0F1C2[0F1C2\\0E1C2]0D1a0C1b0B1b0B"],"vn":[106.3,16.6,[2494,2495,2975],36,40,101.13,24.34,0.2589,0.419,"1}1}2G1S2Q1T2P1V2Q121B0C101J2R0H1L21C2I0K1Q2G0M1P2E0N1N2G0L1R2F0K1V2C0K1W2C0M10C1Q2D0O1S2B0O1T2C0M1U2D0K1W2D0I1W2E0H1Y2E0F1Y2E0F1X2G0E1X2G0E1Y2F0E1Y2G0D1Y2G0H1U2G0J1P2I0L1K2M0M1K2J0Q1E2L0V2I0]2F0]2F0^2C0a20}0`"],"jp":[137.9,36.6,[1667,1906,2024,2025,2143],36,31,128.6,45.8,0.4889,0.4903,"1R0R1Q0J20H1P0K2B0G1N0M2E0D1M0M2H0B1F0B1D0L2J0B1D0S2H0E1C0T20E20F1B0U20L1B0V20K10V2C0a2D0`2D0`2D0`2C0`2C0K10T2D0K1B0R2E0K1B0O2H0K1B0G20F2H0L1B0M2J0K10G2P0S2I02C0Q20C2D0B2E0X20C2D0B20W2D0B2B0\\2E020_2B0a2C0a2B0}0F"],"ir":[54.4,32.5,[1875,1878,1879,1995,1996,1997,1998,1999,2116,2117,2118,2119,2237,2238,2239,2240,2360],36,29,42.48,41.31,0.6213,0.6122,"1K0I1]0D1^0G1U2B1B2B1B0G1U2G0H1U2G0H1B2D1P2H0F2I1M2J0B2M1L2Y1L2X1K2Y1K2X1L2X1M2W1O2U1P2T1O2W1N2V1O0B2R1O0D2Q1O0E2Q1O0D2S1N0E2Q1O0F2D02J1O0L2H1P0B10F10C2F1T0E1B0N1N0E1D0M1X0L"],"tr":[35.4,39.1,[1750,1751,1752,1753,1754,1869,1870,1871,1872,1873,1874],36,15,24.6,43.56,0.6033,0.6152,"1F0T1O0W1L210V1K2C0F2G0I2B1F0B12B0C2X1D0C2]1D0B2_1C0D2\\1D0B12^1C0C12]1C010B2X1D21C0H2B0B2D0C21P0S1S0L10D1Q0S1Q"],"cd":[23.6,-2.9,[3186,3188,3306,3307,3308,3309,3426,3427,3428,3429,3545,3546,3547,3548,3549,3667,3668,3669,3787,3788,3789],36,36,10.69,6.84,0.6142,0.606,"1}1|2C1E2G1U2S1Q2T1P2T1O2U1O2U1O2T1P2S1Q2S1P2T1O2U1N2U1O2U1O2U1F01H2U1F01F2W1F0B12[1F0B12\\1E0C1G2U1E0C1G2U1E0D1F2D1D2N1D0D1G21F2O1C0D1N2L1F0D1N2K1G0D1N2K1G0E1N2J1G0E1N21B2G1G0E1S2E1G0E1W2B1F0D1Y2B1E0C1a0C1a0C1a"],"th":[101,15.1,[2613,2733,2734],36,40,96.38,21.43,0.2852,0.4197,"1}1W21`2E1T0B1E2L1P0C1E2L1P0C1E2L1P0C1D2M1G2C1G0B1E2K1B2J1G01F2W1I01D2V1H0B1E2U1G0D1E2U1F0E1C2X1D0E1B2Y1D0E12Z1D0F12Y1D0F1C2N1M0G1C2L1N0H1B2C0C2E1O0H1B2C0C2E1O0H1C2B0G2B1N0G1D20J21M0F1E20K1M0H1B20M1L0G1B2B0N1K0H2B0P10B1G0H2B0T1E0H2C0B20Q1D0I2E0R1B0K2F0Q10M2F0_2E0a2C0b2D0_2012E0_1C2C10]1B21E0\\1J0L1E0J1J0K"],"mm":[96.5,21.1,[2372,2491,2492,2611,2612,2731],36,40,91.18,29.52,0.3047,0.512,"1}1_2B1a2D1]2I1Y2K1X2L1W2L1W2K1Y2J1Y2K1V2R1R2S1J01E2U1I0B1D2V1H0B1C2X1B2B1C0C12[1E0D2Z1F0F2T1J0I2M1N0H2M1O0J2J1P0K2J1O0K2K1N0K2H02D1L0J2G0D2C1L0K2B020F2C1L0V2B1L0V21M0V2B1L0W2C1J0X2B1C0C1D0E10R2B1C0C1D0E10P2B02B1B0K10S2D0a2B10`21B0a210b1B0b1C0I"],"za":[25.2,-29,[4389,4390,4507,4508,4509,4510,4626,4627,4628,4629,4746],36,29,15.13,-20.83,0.5297,0.5265,"1}1}1K2F1]2G1[2I1[2J1X2L1M21E21D2L1B0B1I2B1C2P1210C1I21C2Q1D0B1I2U1B2B0B1I2X0D1H2X0E121E2X0F2U1B2E0I2S1D2C0J2S1C2D0J2Y0L2W0N2U0O2T0P2S0Q2R0R2N020U2F0}0}0I"],"de":[10.3,51,[1262,1263,1264,1382,1383],36,31,4.86,55.9,0.31,0.3105,"0K1F0D101B01D0R1C01C01D0B1D0R1C0B1B0C10I10O2B120D1C0Z2C0K20U2G0C2D0H10N2P1F0G2D02C02N1F0B1F2W1E01F2W1M2X1L2X1K2Z1H2\\1H2]1G2]1G2Y1L2U1N2T1Q2T1P2T1Q2T1U2Q1R2S1P2R1R2Q1S2B1B2M1[21}1}1D"],"tz":[34.8,-6.3,[3430,3431,3550,3551,3552,3670,3671,3672,3792],36,35,28.32,0.01,0.365,0.3635,"1}1u2K1Z2L1X2M1O01G2O1L0B1F2R1I0C1G2S1F0D1F2S1G0D1E2U1E0E1E2W1C0E1C2Z10F1C2[0F1C2Z0B20D1C2Z0G1C2Z0G1C2Z020E1D2Z0F1E2Z0E1F2X0F1F2X020D1G2W0F1G2W0F1I2V0E1L2S0E1P2O0E1Q2N0E1Q2P0C1Q2O1B0B1Q2M1C0C1R2H1G0C1a0C1a0C1b0B"],"kr":[127.9,36.5,[1902],36,40,125.16,39.62,0.1504,0.1577,"01O0V1M0V1N0V1Q0R1S0R1S0P1U0O1T2B0N1M2J0M1L2K0M1J2N0M1B0C10B12O0S2R0T2Q0T2P0T2Q0S2Q0O2U0O2V0P2S0Q2S0Q2S0R2R0R2S0Q2S0P2T0P2S0P2S0Q2R0R2J02C020R20B2F02020C2B0S2F020B20J10N202020B20^2B0t10}0v10J20V1C0G2E0S1E"],"co":[-73.1,3.9,[2915,3034,3035,3154,3155,3156,3274,3275,3276,3395,3396],36,40,-80.03,13.43,0.3931,0.4667,"0}0`20a2C0C10[2C10D1D0S2G1B01H0Q2G1C01N0K2G1B0C1M01B0H2F1D0B1N01D0D2H1R0D1C02K1Q0D1C2L1Q0E12M1Q0F2N1P0G2S1J0F2U1C2B1D0G2Y1D0G2X1E0G2X1E0G2X1E0G2X1E0G2Y1D0F2Y1E0D2\\1D0D2]1C0C2W1J0B1B2W1P2S1U2N1Y2L1X2M1Y2K1Z2J1Z2J1I01X21c21b2B1c21}1U"],"gb":[-2.4,53.8,[1018,1138,1259,1260],36,39,-7.13,59.65,0.2745,0.2725,"0t20a2B0z20D2H0U2C0C2G0^2D0^2F02G0S2B02N0V2M0W2L0V2B02J0Z2J0X20D2E02B0V2020B2K0V20C2K0Q2C0D2M0O2E0B2E0B2G0O2F0G2I0N12E0C10C2K0L1B20M2I0K1C0L2K0J1D0K2K0J1D0E2R0I1D0F2P0B20G1C0H2U0D1C0H2U0M2W0K2X0P2E02L0V2P0O2T0E10I2L0B20B20E1D0H2E0S1D0G20D20S1D0^1F0[1I0T1B0E1I0T1P"],"fr":[2.5,46.6,[1379,1380,1381,1499,1500,1501,1619,1620,1621,3162],36,26,-5.79,52.13,0.4157,0.4162,"01P0G1L0E1J0G1N0D1M0C1P0C1C0B1010G2D1N010P2F1L0O2K1J0J20D2O1F0J2W1C0C2D02Y1C0C2]1D0E2[1D0H2W1E0I2T1G0J2S1G0K2S1F0K2S1F0K2T1E0K2T1E0K2T1E0K2U1B0L2U0E1K2K0F2B0F1N212E0O1V0M21V0M21T0O2"],"ke":[37.8,0.6,[3191,3312,3313,3432,3433],36,40,32.9,6.49,0.2774,0.3046,"1}1w21b2C1`2D1_2F1]2L1L21K2M1H2G1J2O1C2G1J2Z1K2X1M2V1N2V1N2V1N2V1N2V1M2W1L2X1K2Y1K2Y1K2Y1K2Y1F01D2Y1E0B1D2Y1D0C1F2X1B0D1H2W0E1J2U0E1L2Q0G1N2N0H1P2J0J1Q2I0J1Q2H0K1R2G0K1S2F0K1U2C0L1V20M1W0M1V0B10K1V0N"],"sd":[29.9,16,[2588,2589,2590,2591,2708,2709,2710,2711,2827,2828,2829,2830,2831,2948,2949,2950],36,30,20.48,23.55,0.5408,0.5408,"1\\0F1_0E1`0D1J2V0D1J2W0D1I2W0D1I2W0E1F2Y0E1F2Y0E1F2[0C1F2[10B1F2Z1B0B1F2X1D0B1F2X1E01E2Y1E01E2Y1J2Z1J2Z1I2Z1J2Z1K2X1L2R12D1M2R12D1M2R12D1N2C1B2K1D21P2B1C2F1Y2B1}1}1N"],"tw":[121,23.8,[],36,40,119.07,26.28,0.1071,0.1338,"1E0_101B0`1E0_1E0_1D0`1E010]10C10_1B0U20a2D0]2I0Z2I0[2I0Y2K0X2L0X2K0X2K0X2L0W2M0W2L0W2M0W2M0W2L0X2L0W2M0X2K0Y2J0[2H0\\2G0_2D0a2C0b2B0b2B0c20}0}0}0}0["],"it":[12.3,43.5,[1503,1504,1623,1624,1745,1864],36,29,5.63,48.08,0.3849,0.3843,"1}1{2E1\\21B2H1V2B12L1R2P0B1R2N0D101Q2N0E1P2N0G1Q2B0D2G0G1O0H2H0G1L0J2H0G101F0M2I0I1E0H1B0D2H0K1C0H1B0F2H0K10H1B0G2J0\\2I0P2B0L2H0M2D0M2H0K2C0N2E0C20K2C0O2B0O2C0Q2C0N20R2C0a20b2B0Z2G0^2F0T1C0I2D0K"],"ug":[32.4,1.3,[3310,3311],36,37,28.56,5.22,0.2061,0.2079,"1}1}1}1W21^21C2B1U2D1B2J1S2Q1S2Q1S2R1R2S1Q2S1Q2T1R2R1R2R1Q2S1P2T1O2T1N2U1O2U1N2U1O2T1O2U1O2T1O2U1O2U1O2U1O2U1O2U1O2D1`2C1}1}1}1Y"],"dz":[2.6,28.1,[1979,1980,1981,1982,2099,2100,2101,2102,2217,2218,2219,2220,2221,2222,2338,2339,2340,2341,2342,2460,2461,2462,2581],36,32,-10.34,38.74,0.6655,0.669,"0B1M0W1L0T1B0C101H0M20B1B0K1B0I2K1C0L10F2N1D0J1F2P1D0J1G2N1D0I1I2N1D0G1K2O1E0E1L2N1H01I2S1G01I2T1F01G2V1F01E2X1I2[1H2\\1H2\\1I2[1K2Y1M2W1N2W1O2W1N2V1P2S1R2Q1U2M1X2J1[2H1^2E1_21}1Z"],"ua":[31.3,49.2,[1388,1389,1390,1391,1392,1511],36,17,20.69,53.79,0.5799,0.5882,"1}1`2B1S2E1F2G1Q2T1Q2S1O2[1H2^1F2^1F2G1C2T1R2P1T2N0C1R2120B2G0D1T2B0F1B20E1V0E1F01V0H1B0F1T0R1D"],"ma":[-8.7,29.8,[1978,2097,2098,2216,2335],36,33,-18.28,37.21,0.5137,0.517,"0W1I0[1C0}0I2B0G1C0W2I1D0W2I1D0V2J1D0S2M1D0B10O2O1C0R2O1C0Q2L1G0P2L1H0P2K1I0Q2I1J0P2G1M0O2E1P0H10E2E1Q0C10H2G1Q0J2H1R0I2I1R0I2D1W0G2F1W0G2E1X0G2E1X0F2E1Y0E2E1Z0E2C1\\0D2D1\\0D2D1\\0C2D1]0B21a0C1a0D1`"],"af":[65.9,33.8,[1883,2000,2001,2002,2003,2120,2121,2122],36,24,59.33,39.61,0.4641,0.4738,"1}1}1J2B1`2D1V2F12G1B2E1N2P1S2P1R2R1N2V1M2V1N2V1N2T1P2T1P2S1Q2R1R2R1T2M1W2J1Y2K1X2L1}1}1G"],"np":[84,28.3,[2247],36,21,79.05,31.39,0.2809,0.287,"1}1}1\\212C1^2H1[2K1Y2L121V2N1W2O1W2N1X2O1W2U1Q2S1X2L1Y2K1\\2H1}1}1Z"],"ar":[-64.8,-34.5,[4238,4357,4358,4359,4360,4477,4478,4479,4480,4596,4597,4598,4599,4600,4717,4718,4719,4720,4836,4837,4838,4839,4840,4956,4957,4958,5076,5077,5196,5197,5315,5316],36,40,-75.17,-20.21,0.6415,0.8435,"0H1\\0H1\\0H1E2G1P0G1F2H1O0G1E2K1M0G1C2P1J0G1C2Q1E21C0G1C2P1F21C0G1C2Q1B2D1C0F1C2U1F0F1B2U1G0F1B2T1H0E1C2S1I0F12T1I0F1B2R1J0E1C2R1I0F1C2R1H0G1C2S0M1C2U0K1C2W0I1D2V0K1D2T0L1C2N0R1C2O0R1C2K02C0R1012K0X12K020U1B2K0W1B2J0V101C2H0V1E2G0X1E2H0Y1B2K0U101B2I0W1C2I0Y1B2H0Y1D2E0[101C2E0M1010M101B0B10\\1E0B120Y"],"pe":[-74.4,-9.1,[3514,3515,3633,3634,3754,3755,3875,3876,3996],36,40,-82.35,0.97,0.4076,0.5082,"0F1^0F1^0E1L2B1Q0D1M2C1P0D1M2D1O0D1L2F1N0D1K2H1B2D1G0E1G2R1F0E1E2S1G0D21E2T1F0C2C1C2S1H0C2D12P1L0C2T1M0C2T1M0D2S1M0F2O1O0G2N1O0G2N1O0H2N1N0I2N1M0J2N1L0J2O1B2B1G0K2R1G0K2R121E0L2T1D0M2T1C0N2T1B0N2S1C0O2R1C0O2R1C0P2P1D0Q2O1D0R2N1D0U2K1D0W2J1C0Y2G1D0[2D1E0\\2C1E0]1G0^1F"],"pl":[19.4,52.1,[1265,1266,1267,1387],36,23,13.13,55.84,0.3327,0.3399,"1C0U1L0W1M0X1M0K2D0D1Q0H2U1I02[1H2\\1I2\\1G2]1H2\\1I2Y1K2[1I2Z1K2Z1I2\\1M2W1M2B1B2Q1U2N1W2L1b2B1}1v"],"iq":[43.8,33,[1994,2114,2115],36,32,37.77,38.37,0.327,0.3221,"1b0B1b0B1c01O2C121^2H1Z2J1Y2L1X2M1W2N1V2O1T2O1U2N1U2O1S2P1R2S1O2V1N2V1O2W1M2Y1L2Y1O2V1P2S1S2Q1T2Q1U2O1C01R2O1B01S2J1C0E1T2H1C0E1U2F1E0D1`0D1a0C1a0C"],"es":[-3.6,40.4,[1617,1738,1739,1858,1859],36,24,-10.24,44.77,0.4041,0.4061,"0V1N0V1N0V1N0D2O021M0E2T1J0G2Y1D0F2^0F1F2X0G1E2V0I1D2S0M1D2S0L1E2R0M1E2Q0G2B0D1E2R0M1F2Q0C20K1C2R0N1E2P0P1C2P0P1D2N0X2K0N1B0J2C0O1H0K20N1J0K10K1M0J1D01C0C1O"],"ye":[47.5,15.9,[2714,2715,2716,2717,2834,2835],36,24,41.66,20,0.3452,0.3495,"1}1}1K2E1Z2K1X2L1E01Q2N1D0B1B2B12D1F2O1D0B1B2K12Q1C0C12]0F2\\0H2[0I2[0I2Y0L2U0O2R0R2Q0T2L0S1B0C2J0U1C0B2F0Y1D02E0Z1E0]2B1E0_1D0V1B0H"],"mz":[35.6,-17.2,[3912,3913,4031,4032,4151,4270,4271],36,40,29.22,-9.46,0.3507,0.46,"1^0F1_0E1_20D1]2C0D1R2B1D2H0D1O2Q0D1O2Q0D1O2Q0D1O2Q0D1Q2O0D1I2C1F2O0C1E2J1D2N0C1C2L1D2N0C1C2L1D2M0D1F2I1C2M0E1J2F12M0F1J2Q0I1K2M0L1K2K0N1K2J0O1J2I0Q1J2H0R1K2E0T1J2F0T1I2G0T1I2H0S1H2I0S1G2J0S1F2L0R1F2L0R1G2K0R1G2K0R1H2I0S1H2G0U1H2C0Y1H2B0Z1H2C0Y1H2B0Z1J0Z1J0Z"],"uz":[63.3,41.8,[1639,1640,1641,1761,1762,1763,1882],36,20,54.6,46.93,0.553,0.5564,"1}1q2G1]2I1[2K1Y2R1R2S1Q2D1D2K1H21H2B1F2L1E21U2K1B2F1R2L1C2D1Q2L1Z2G1_2F1`2E1a2B1}1{"],"gh":[-1.2,8,[2939,3059],36,40,-4.25,12.17,0.1787,0.2101,"1}1}1}1L21E2C1T2O1T2Q1T2Q1S2R1R2R1R2R1S2P1T2R1Q2R1S2Q1S2Q1S2R1S2R1Q2R1Q2S1P2T1P2T1P2T1O2U1O2U1O2V1N2V1N2X1B0D1G2W0F1G2T0I1H2O0M1H2L0V2K0]2D0}0}0}0S"],"ve":[-66.2,7.1,[2916,2917,3036,3037,3038,3039,3157,3158,3159,3278],36,31,-74.45,13.26,0.4363,0.4405,"0}0P1C0D10[1B20C20[1C20C2D0W1D2B02G0V1D2B02L0D2D0C10E1C2C0B2T0H1C2C0B2W0E1D2B02X0E1D2Z0F1E2\\1B01E2[1I2[1N2V1O2S1V2N1V2O1T2Q1S2P1T2N1W2G1C21Y2G1\\2I1\\2H1]2H1\\2G1^2D1b21}1Z"],"ao":[17.6,-12.3,[3664,3665,3666,3785,3786,3904,3905,3906,4024,4025,4026],36,36,10.74,-4.86,0.3974,0.3934,"0C21`0D1`0D1`0D2K1U0E2J1U0E2K1G2B1K0F2J1F2F1H0F2K1E2F1H0F2V1H0G2U1H0F2V1H0F2V1H0F2V1H0G2V1G0G2V1G0H2U1G0H2Y1C0H2Y1C0G2Z1C0G2Z1C0F2[1C0E2W1H0D2X1H0D2X1H0D2X1H0D2X1H0C2Y1H0C2Y1H0C2Y1H0C2Z1G0C2[1F0C1D2X1E0B1R2L1D0C1a0C1a0D1`"],"kp":[127.2,40.1,[1782],36,31,123.35,44,0.2317,0.2348,"1}1}1r21F01\\2B1D0B1[2D10D1Y2E0F1U2H0G1O21E2G0H1N2C1D2F0I1M2O0H1L2P0H1J2Q0I1H2Q0K1F2R0L1E2Q0N1D2O0X2K0[2I0[2I0Z2L0Y2L0V2N10U2I1G0U2G1H0Z1K0Z1K0G10R1K0Y1K0V1N0J"],"mg":[46.7,-19.3,[3916,4035,4036,4155,4274,4275],36,40,42.26,-11.08,0.2563,0.3873,"0}0}0L2B0S10N2C0^20B2D0^2G0[2I0[2I0Z2J0X2M0T2M02B0Q2P0O2V0N2U0O2T0O2U0O2U0O2U0P2S0Q2S0R2Q0R2R0R2Q0R2R0Q2R0Q2S0P2S0Q2S0Q2R0R2R0S2P0T2P0T2O0V2N0W2L0Y2G0}0}0G"],"ci":[-5.6,7.6,[3057,3058,3177],36,37,-9.6,11.72,0.2249,0.2263,"1}1}1}1J2B1]2B1B2C12D1W2N1U2O1C2E1M2X1N2W1M2W1L2X1M2W1K2B12V1K2Z1K2X1L2W1K2Y1K2X1M2W1M2V1M2W1M2W1P2U1O2U1Q2S1Q2T1F01I2L0C2C021F0B1G2H0L1G0D1E2E0S10H1C2C0a20}0}0p"],"my":[114.7,3.6,[3218,3219,3334],36,25,108.54,7.99,0.3258,0.3251,"0}0e20c20a2D0`2D0_2F0\\2J0Z2L0B10S12J0W1B212I0W212C1E20X2F1F0W2G1D0X2G1F0T2I1H0P2L1I0O2K1J0O2K1J0I12C0B2K1J0I1B2G1D21O0F1D2B1Y0E1[0G101[0G10B1Y0I"],"cm":[12.7,5.7,[3064,3183,3184],36,40,7.53,14.08,0.2681,0.3351,"1}1}1J2B1c2B1c21c2B1b2B1`2D1_2E1^2F1^2G1\\2D1`2C1`2E1_2G1[2J1Z2K1X2L1X2M1V2M1P2C1C2M1P2E12M1O2T1O2U1O2U1O2U1N2W1J0D2V1I0E2W1H0H2T1H0D10C2U1G0I2V1E0I2W1D0I2W1D0H12E1G2K1D0H1W21D0H1\\0G1]0H1\\"],"ml":[-3.6,17.3,[2458,2459,2578,2579,2580,2698,2699,2700,2816,2817,2818,2937],36,33,-13.6,26.32,0.5322,0.5301,"1}1X2D1`2E1_2G1^2G1]2I1[2J1Z2L1X2M1W2N1V2P1T2R1R2Q1T2S1Q2S1Q2S1Q2S1Q2R1R2R1K2X1G2U1O2S1Q2Q1T2O1U2N1V2D12H1\\2G1^2F1^2E1}1`01c"],"ca":[-99,58.6,[33,34,35,36,37,38,148,149,150,151,152,153,154,155,263,265,266,268,269,271,272,273,379,380,381,384,386,388,389,392,393,503,504,505,508,510,511,512,513,514,515,516,613,614,615,616,617,618,619,620,621,622,623,624,625,626,627,628,629,630,631,632,634,636,637,638,733,734,735,736,737,738,739,740,741,742,743,744,745,746,747,748,749,750,751,752,754,756,757,853,854,855,856,857,858,859,860,861,862,863,864,865,866,867,868,874,875,975,976,977,978,979,980,981,982,983,984,985,986,987,988,994,995,996,998,1097,1098,1099,1100,1101,1102,1103,1104,1105,1106,1107,1108,1109,1110,1114,1115,1116,1117,1118,1119,1217,1218,1219,1220,1221,1222,1223,1224,1225,1226,1227,1228,1229,1230,1231,1232,1234,1235,1236,1237,1238,1239,1240,1339,1340,1341,1342,1343,1344,1345,1346,1347,1348,1349,1350,1351,1352,1353,1354,1355,1356,1357,1472,1473,1474,1475,1476,1477,1593],36,16,-147.83,78.81,2.7495,2.7478,"0K20C20F2C0B10B1F0L20F2B02020H1C0H2F0202B0B202D0G1D20202E02E02C0B20B2D0E1C2T020C2B020C1D2R0B2020C2B0E1C2Q0F2D0L2O0F2E0J12Q0C2F0K2Q02H0K2U0D20K1N2E120D20J1O2B1C0P1S0Q1Q0S1Q0J"],"sy":[38.5,35,[1992,1993],36,29,34.77,38.3,0.2388,0.2407,"1}1}1u21[2H1E01C0B1B21C2D1D2J1F0E1B2U1H0E1C2S1I0E1B2T1I0D2X1H0D2W1I0E2V1I0E2V1I0E2V1I0E1B2S1J0D1C2R1K0D1C2P1M0C1D2N1O0C1B2N1Q0B1C2L1S0B1C2J1U01D2H1W01D2F1`2B1}1}1q"],"ne":[9.3,17.4,[2463,2464,2582,2583,2584,2701,2702,2703,2704,2820,2822,2823],36,28,-1.1,24.78,0.5091,0.5125,"1}1}1J2E1]2J1X2L1W2M1U2P1S2Q1R2R1P2T1M2W1M2W1M2W1M2W1M2V1N2U1O2U1K2X1I2Z1J2Z1J2I1B2O1K2F1E2B12D1C2B1N2E1`2121}1}1M"],"lk":[80.7,7.6,[],36,40,78.71,10.81,0.1159,0.1466,"1J0Z1J0Z1J0Z1F0^1E0_1E0_1D0`1C0H2C0V1B0L20U1B0J2E0S1E0G2F0^2G0\\2H0\\2J0Z2J0Y2L0X2M0W2M0W2N0U2P0T2P0T2Q0S2Q0T2Q0S2Q0S2Q0S2Q0S2Q0T2P0T2O0U2M0X2J0[2F0}0}0}0}0Y"],"bf":[-1.8,12.3,[2819,2938],36,28,-6.52,16.08,0.2754,0.2733,"1}1}1j2D1^2F1\\2I1X2L1X2M1V2O1Q2S1Q2T1O2V1O2W1L2Y1I2[1I2[1I2W1L2R1C2B1M2I1[2I1\\2I1\\2H1c21}1}1l"],"mw":[34.3,-13.2,[3791,3911],36,40,31.67,-8.39,0.1451,0.2434,"1}1}1_21e2G1]2H1^2G1]2G1]2H1Z2I1\\2I1Z2K1Y2I1[2I1[2H1]2G1Z2J1Z2K1Y2K1X2L1W2P1V2O1W2O1V2O1]2H1\\2I1[2I1[2I1Z2J1Y2J1[2I1[2F1`2C1c2B1b2B1}1}1a"],"ro":[25,45.9,[1507,1508],36,21,19.24,49.26,0.3185,0.3139,"1}1}1H2B1W2F1B2F1T2Q1R2S1P2U1O2U1N2V1L2X1G01E2W1E0C1E2X1B2B0C1G2Z0C1H2V0F1J2T0F1L2K1B2E0F1O212D1G20G1]0G1[0I1[0I"],"kz":[67.3,48.4,[1280,1281,1282,1283,1284,1285,1396,1397,1398,1399,1400,1401,1402,1403,1404,1405,1406,1407,1408,1518,1519,1520,1521,1522,1523,1524,1525,1526,1527,1637,1638,1642,1643,1644,1645,1646],36,16,43.35,58.65,1.312,1.3309,"1}1^21^2I121X2N1N2C1F2N1K2]1G2^1G2\\1H0C2W1I0C2D1C2O1K0C2D1G2K1L0D121G2D1T0B1b0B1a0D1\\"],"zw":[29.9,-19,[4030,4149,4150],36,32,24.22,-14.64,0.2718,0.2737,"1}1}1h2E1^2I1[2K1W2Q1Q2S1Q2S1P2T1O2U1H2\\1I2[1J2Z1J2Y1K2Z1K2Y1L2X1N2V1O2U1Q2R1R2Q1S2Q1T2P1U2N1Y2J1]2F1}1}1_"],"gt":[-90.4,15.7,[],36,36,-93.23,18.82,0.1669,0.1689,"0I10B1R01B0F1E0C1S01B0C1]0C10C1_0E1_0E1^0F1M2K1F0F1M2K1F0F1M2K1F0F1K2M1F0F1L2L1F0F1M2K1F0F1O2I1F0F1P2H1E0G1Q2G1D0H1Q2G1C0I1I2O1B0J1H2S020C1B0B1H2V1M2U1H01E2U1I0B1D2T1J0C1D2Q1L0D1B2R1L0E12R1L0F2R1L0H2N1N0I2L1O0K2I1P0Q2B1Q0T1P0W1M0Z1F0B1B0c10c10b1B"],"kh":[104.9,12.7,[2854,2855],36,31,101.32,15.71,0.2025,0.203,"1}1}1}1Z2B1P21B212B1F2C12B1N2K1D2G1M2O1B2F1M2W1L2Y1J2Z1J2Z1K2X1L2Y1E0C1D2X1E0D1C2X1E0G2U1H0G2R1K0H2O121K0I2M1N0H2N1N0I2N1M0I20B2H1B2B1J0M2G1O0N20C2B1N0R10B1K0[1I0\\1G0\\1H0[1G0L"],"zm":[27.8,-13.5,[3790,3907,3908,3909,3910,4027,4028,4029],36,31,20.98,-7.19,0.3801,0.3822,"1}1}1G2E1_2H1[2K1Y2L1X2M1W2M1W2L1L21K2M1K2C1I2L1L2I1C2L1L2K1B212J1K2L1C2I1G2R1B2I1G2\\1H2\\1H2[1I2X1L2U1O2V1N2S1Q2R1R2Q1T2N1W2L1^2F1}1}1E"],"cl":[-71,-34.4,[4356,4476,4716,4835,4955,5195,5435,5436],36,40,-76.71,-16.5,0.2972,0.9594,"0O1U0S1D2B1K0U2E1J0V2E1I0V2E1I0V2G1G0V2H1F0U2K1D0U2G1H0T2G1I0T2G1I0S2G1J0R2F1L0R2E1M0Q2E1N0Q2D1O0R2D1N0Q2F1M0P2G1M0O2F1O0M2H1O0L2G1Q0K2H1Q0K2G1R0J2G1S0I2G1T0I2B0B2D1S0H2C0B2B1U0I20B2E1S0E20B2B0202C1T0J2G1N0H20B2K1O0K2G1V0D20C2F1R0I2B02021S0J20B2E1N0S2C021L0S2O0V2020B202B0F2B1B0Z202C0B21G0B"],"sn":[-14.5,14.4,[2815],36,28,-18.53,17.68,0.2265,0.2268,"0K1Y0K1Y0J1Z0J1Z0I1[0I12J1P0I2K1P0I2N1M0I2N1M0H2P1L0G2R1K0G2S1J0E2V1I0F2V1H0G2U1H0G2V1G0H2U1G0I2E1B2M1G0I1D0121E2H1G0H1D2F12L1E0H2W1E0H2W1E0H2F1J2G1E0H1S21H0J1Z0L10B1U0O1U0N1V"],"ec":[-78.4,-1.4,[3393,3394,3513],36,39,-81.96,2.46,0.2143,0.2166,"0P1T0P1T0P1T0N1V0N1V0O1U0L2E1S0I2J1Q0I2L1O0I2L1E21I0I2S1H0H2V1F0G2W1F0G2X1E0G2X1E0F2Y1E0E2Y1F0E2Y1F0E2Y1F0F2W1G0F2V1H0E2V1I0F2T1J0G20B2N1L0H202K1O0J2I1Q0I2I1R0G12I1S0F1B2I1S0E1C2H1T0D1C2I1T0C1D212F1U0C1H2D1U0C1I2B1V0D1`0D1`0E1_0E1_0D1`"],"sa":[44.7,24.1,[2112,2113,2232,2233,2234,2235,2352,2353,2354,2355,2356,2473,2474,2475,2476,2477,2594,2595,2596,2597],36,28,32.93,33.81,0.6774,0.6828,"0D1`0C1a0C1a0B1D2G1^2G1]2I1Y2L1E0D1L02S10D1K02T0D1J0C2T0E1I0C2T0G10C1B0D2S0I101C0C2T1B0E1B01C0D2T0E1C01D0D2T1L0E2T1L0D2X1I0C2X1I0C2X1I0D2W1I0E2U1K0E2Q1O0E2J1L01I0D2I1K0C1I0E21R0C1I0F1N0G1K0C1N0H1K0D1K0J"],"so":[45.7,4.7,[2956,3076,3194,3195,3314],36,40,39.96,12.98,0.3452,0.392,"1I01C0W1J0Z1J0Z1H0V2C0C1J0N1B2F0D1K0I1F2F0D1M01L2G0C1Z2F0D1Z2E0E1Z2E0E1Y2E0F1X2F0F1W2F0G1V2F0H1U2G0H1T2G0I1S2H0I1R2H0J1Q2I0J1P2I0K1O2I0L1I2N0M1F2P0N1E2P0O1D2P0P1C2P0Q1C2O0R1C2M0T1C2K0V1C2J0W1C2I0X1C2G0Z1C2F0[1C2E0\\1C2D0]1C2C0^1D20_1D0`1C0a1B0b"],"rw":[29.9,-2,[],36,34,27.86,-0.06,0.1117,0.1101,"1}1}1}1}1}1i21b2C1`2E1Z2C12G1W2M1V2O1U2O1T2O1V2O1U2O1T2P1S2Q1R2I1[2I1[2B1B2E1_2D1}1}1}1}1}1f"],"gn":[-10.9,10.4,[2935,2936],36,29,-16.05,13.67,0.2603,0.2572,"1}1}1_2B1a2J1H21R2K12G1H0B1G2S1I01C2X1G0C1B2X1G0D2Z1F0F2X1F0F2X1F0G2X1E0H2H1C2K1F0I2D1F2K1F0J2C1G2K1E0K21H2K1E0K1J2J1E0K1J2K1D0K1N2E1F0L1M2F1E0L1M2E1F0N1L2B121F0N1L2B1H0P1T0R1R0S1Q0T1P"],"td":[18.6,15.3,[2465,2585,2586,2587,2705,2706,2707,2825,2826,2945,2946],36,40,12.45,24.45,0.3482,0.4492,"1}1T2B1`2F1_2H1\\2K1Y2M1X2O1U2R1S2S1P2W1M2X1L2X1L2X1L2X1L2X1L2X1K2Y1J2Z1H2Z1I2Z1J2Y1J2Z1J2Y1L2X1N2U1P2V1N2V1O2U1N2W1N2S1Q2S1N2T1P2S1R2M1Y2K1Y2J1[2B121}1b"],"au":[134.2,-25.6,[3943,3944,3947,4061,4062,4063,4064,4065,4066,4067,4180,4181,4182,4183,4184,4185,4186,4187,4188,4298,4299,4300,4301,4302,4303,4304,4305,4306,4307,4308,4309,4418,4419,4420,4421,4422,4423,4424,4425,4426,4427,4428,4429,4430,4538,4539,4540,4541,4542,4543,4544,4545,4546,4547,4548,4549,4550,4659,4660,4661,4662,4663,4664,4665,4666,4667,4668,4669,4670,4779,4786,4787,4788,4789,4907,4908,4909],36,27,109.95,-7.47,1.3028,1.2929,"1D0Q101C0B10N10C10P1B0{2B0E20[2D0D2B0V2B02E0D2C0T2J0C2C0R2M0B2D0Q2S0P2U0L2Y0I2[0I2]0G2^0F2^0F2^0G2^0F2]0G2]0G2H0G2M0H2D0K202K0Z2I0\\2H0\\2F0}0K20a2B0G"],"bo":[-64.7,-16.7,[3757,3877,3878,3997,3998,3999,4000,4117,4118,4119,4120,4237],36,39,-70.64,-8.71,0.3931,0.3893,"1}1y2D1^2E1]2G1Z2J1[2J1Z2K1Z2K1X2O1U2R1R2U1O2V1N2V1M2W1N2V1M2W1M2X1N2X1K2[1H2\\1H2]1G2^1G2]1C01C2]1C01C2]1C01E2T1D2B1D01D2Q1N01D2Q1N01D2P1O01E2O1O01E2O1O01E2O1O01F2D1D2B1S01F2B1[01}1J01c"],"ht":[-72.7,18.9,[],36,29,-75.48,20.93,0.1343,0.1341,"0}0K1E0_1G0]1I0[1J0Z1F0M2B0O1B0Q20_2H0E1H0P2L1H0T2H1H0U2G1H0T2H1H0T2H1H0T2G1I0Q2B0B2G1H0W2E1H0H2D0K2C1J0G2L02G1I0I2S1F0M2B0E2C0E2B1E0_1D0`1D0a1B0}0}0}0B"],"bi":[29.9,-3.4,[],36,39,28.01,-1.31,0.1055,0.1062,"1}1}1}1}1}1i21_2F1^2E1W2B1F2E1V2C1E2F1W2M1X2N1V2O1U2P1T2O1U2N1V2M1W2L1X2K1Y2K1Y2J1[2H1]2G1]2F1^2E1_2C1}1}1}1}1}1g"],"tn":[9.6,34.1,[],36,40,6.5,38.34,0.1678,0.2278,"0}0}0h2B0_2G0N1H01D2J02C0I1K2O0J1K2N0K1K2M0L1K2M0L1K2O0J1K2P0I1K2P0I1K2P0I1J2P0J1J2N0L1H2N0N1F2O0O1F2P0N1F2Q020K1G2U0H1H2U0G1J2T1C0C1K2S1Q2S1S2O1W2K1Z2H1\\2F1^2F1_2E1_2E1_2E1`2C1}1}1}1L"],"nl":[5.6,52.3,[],36,29,2.45,54.44,0.1597,0.1618,"0}0}0}0Z1G0Q20D2F01G0S2K1F0N20C2L1F0N2O1G0N2O1G0N2M1I0M2O1H0L2Q1G0K2P1I0J2Q1I0J2L1N0K2L1M0H2D1212H1M0D1B2E1F2F1M01T2B1b21b2B1}1}1}1o"],"ss":[30.3,7.3,[3068,3069,3070,3189,3190],36,29,23.15,13.22,0.3645,0.3701,"1}1}1K2B1b2B1b2B1b2B1a2E1L2C1J2B1C2G1K2D1H2L1K2I1C2N1J2Z1I2[1J2W1N2V1O2X1M2W1N2W1N2W1N2V1O2V1N2V1O2T1Q2D12M1X2K1Z2F12B1}1v"],"cu":[-78.9,21.6,[2433],36,15,-85.89,24.19,0.3542,0.3557,"0W10}0^2I0Y2D0C2F0V2C0D2J0S20C20G2H0T20K2D0a2G0^2G0`2G0\\2I0f10}0K"],"bj":[2.3,9.6,[2940],36,40,-0.23,13.38,0.1409,0.2042,"1}1}1}1P2D1`2E1^2H1\\2I1U21C2J1T2Q1R2S1P2T1O2V1N2U1Q2R1T2P1T2N1V2N1V2M1X2L1Y2H1\\2H1\\2H1\\2H1\\2H1\\2H1\\2H1\\2H1\\2H1\\2H1\\2H1\\2H1\\2H1F01V2E0N1N0X1J0[1C0}0l"],"do":[-70.5,18.9,[2556],36,27,-73,20.91,0.1573,0.1585,"0}0}0z1B0b1C0F20B2B0V1F0B2I0S1H2L0R1F2L0Q1G2P0M1G2O0O1F2S0I10B1E2T0L1C2W0H1E2V0G1H2E0B2C0I20O12D0`2D0a2B0}0}0}0}0a"],"az":[47.7,40.3,[1755,1756],36,27,44,42.89,0.2046,0.2034,"1R0R1S0Q1T0P1U0O1U0O1K2C1H20M1K2D1F2C0L1E2C1E2C1C2F0K1F2E1B2L0K1G2S0J1G2T0I1G2W0F1H2W0E1J2Q0I1H2S0I1J2P0J1D2C121C2E1C2F0J1E2D1C2D1D2F0J1G2C1B2B1G2C0L1I21B21G2D0L1U2C0L1V2B0L1X0L1X0L1X0L1Y0K1[0I"],"hn":[-86.6,14.8,[],36,22,-90.36,17.02,0.2279,0.2293,"1I0[1I0[1H0K20P1G0]1F0M20P1I02Q0I1H2T0H1G2V0G1E2Z0E1E2X1B0E1E2R1H0E1E2R1H0E1G2O1I0E1H212H121J0H1I2E1N0K1G2D1N0M1D0B2B1O0S2B1O0S1Q0T1O0V1N0W1M0G"],"tj":[71,38.5,[1884],36,23,66.35,42.03,0.2714,0.2761,"1}1}1d2B1_2D1`2E1]2C1C21\\2C1]2L12C1F21N2V1P2T1O2X1M2I1B2M1L2H1C2M1K2H1E2M1I2F1H2M1I2C1B21H2E1_2C1}1}1d"],"pt":[-8,39.6,[1737,1857],36,40,-10.48,43.14,0.1464,0.1783,"0I1[0I1[0J1Z0K1Y0K1Y0K1Y0K12D1T0K2P1I0K2R1G0L2Q1G0L2N1J0L2M1K0L2M1K0L2M1K0L2M1K0K2N1K0K2M1L0K2M1L0J2N1L0J2J1P0I2L1O0H2N1N0G2P1M0G2Q1L0G2B02L1N0I2M1N0K2K1N0K2L1M0K2M1L0K2K1N0K2J1O0K2I1P0K2J1O0K2I0E1K0[1I0\\1H0\\1H0]1G0^1E0a1B0B"],"sv":[-88.9,13.7,[2790],36,27,-91.11,15.43,0.122,0.1209,"1}1}1}1}1y2B1b2D1_2F1\\2J1P0D1E2L1B2B1K0G12T1H0I2S1H0K2P1I0P2K1I0R2I0C1F0W2C0D1F0_1E0\\1B01E0]1G0^1F0_1E0`1D0b1B0c1"],"sl":[-11.8,8.6,[],36,37,-14.29,11,0.1392,0.1376,"1}1}1}1a0B1b0B1O2E1N0D1I2J1M0E1G2L1L0D1H2L1L0F1E2N1K0G1C2P1J0G1B2Q1J0G2S1J0I2R1I0H2S1I0J2Q1I0G202Q1B21G0H2U1G0I2S1H0J2Q1I0J2P1J0K2O1J0K202L1K0L2L1L0N2I1M0P2F1N0S2B1O0T1P0U1O0V1N0X1L0Y1K0Z1J0\\1H0^1F"],"by":[28,53.5,[1149,1268,1269,1270],36,21,22.18,57.15,0.3205,0.3277,"1D01}1{2C121\\2L1W2N1V2N1T2Q1S2Q1P2V1J2\\1I2\\1H2W1M2X1J2Z1L2W1L2B1J2J1`21B21}1y"],"la":[103.8,18.5,[2614,2735],36,40,99.11,23.5,0.265,0.2644,"1}1}1_2C1a2D1a2C1V01J2D1T0B1F2B1B2D1Q0E1E2J1P0E1D2P1I0G1D2P1H0H1E2Q1E0I1E2Q1D0J1E2N121D0K1H2J1G0K1H2K1F0K1H2M1D0K1H2O1B0K1H2H12F1C0J1H2C12C1D2E1C0I1G2B1K2E1C0H1G21M2E1B0H1V2E1B0G1U2G1B0F1U2G1C0E1U2G1D0D1V2H1D0B1X2G1D01Y2F1D01X2H1\\2H1\\2H1\\2G1\\2D1B21_21}1X0D1a0C1]"],"tg":[1,8.5,[3060],36,40,-1.09,12.12,0.1075,0.1757,"1}1}1}1k2E12C1[2H1\\2G1_2E1a2E1^2H1\\2J1Z2J1Z2J1\\2H1\\2I1Z2K1Z2J1Y2K1Z2J1\\2H1[2I1[2I1[2I1Z2J1Z2J1[2I1[2I1Z2J1[2I1\\2H1]2H1^2E10J1U0O1S0Q1L0X1H0\\1E0}0F"],"cz":[15.3,49.7,[1384,1385],36,18,11.09,52.04,0.2429,0.2479,"1}1}1c21B21]2J1X2M1S2R1B2C1O2X1L2Y1K2X1N2U1Q2F1B2J1T2C1}1}1k"],"hu":[19.4,47.2,[1506],36,20,15.09,49.55,0.244,0.24,"1}1}1l2E1^2I1N21F2Q1L2V1L2V1N2V1N2U1N2U1P2S1R2R1T2I1]2C1}1}1l"],"be":[4.7,50.6,[],36,25,1.52,52.49,0.1622,0.1592,"10R1R0Q1R0Q1S0O1U0O1U0P1T0M1H21N0I2B1E2G1M0G2S1J0B1E2S1J01F2R1V2Q1T2Q1T2Q1V2M1W2C12G1]2F1`2E1a2B1}1}1}1k"],"gr":[22.6,39.5,[1747,1867],36,30,19,42.74,0.2396,0.2433,"1}1o01c0B1\\21E0B1R2D1F2B1D0B1M2P1E0B1I2N0B2C1E0B1G2L0C20F1D0D1F2G02D0G20C10B10C1E2H0M101F0D12J0J2B0C1F0C212K0N1F0E2L0P1C0F2J020B20H2B01D0I2I0O1C0H2I02B0L1D0I2M0G20101C0F20D2B0C2F0G201E0I2L0M1B0G20B2G0C20K2B1B0K2H0O1B0K2E0S10K2F0Q1B0N2020P20P20O20U20}0s20N"],"ni":[-85,12.8,[2791],36,35,-88.67,16.01,0.1809,0.1792,"10N1B0B1C0N1B01V0K1Z0J1Z0J1]0G1^0F1[2B0G1T2B12G0F1S2K0F1S2K0F1R2L0F1N212M0G1K212P0G1K2Q0H1K2Q0H1D0C1C2R0O1B2S0N2V0O2U0P2S0R2S0S2Q0S2P0U2P0U2O0V2M0X2L0Y1C2H0X1I2D0Y1K0X1M0W1M0W1N0V1D01J0W1C01J0D"],"pg":[144.2,-6.6,[3587,3707,3708],36,30,139.86,-1.61,0.333,0.3348,"0x2B0N1B0\\2B0D1C2B0\\20B1C2D0\\21C2H0Y1C2I0X1C2L0U1C2N0R21C2O0Q21C2O0L20C2B1C2O0L20B2C1C2R0C202I01C2T0F2D0C1C2U0L1C2R0O1C2S0N1C2S0N1C2I0C2H0M1C2H0H2F0L1B2G0I2F0M12H0I2F0M2F0L2G0^2F0D20Z2G0_2F0c2B0o1B0b1B0["],"rs":[20.8,44.2,[1626,1627],36,35,17.84,47.17,0.1705,0.1693,"1}1}1}1j2E1\\2J1Z2K1Z2J1Z2K1[2K1W2N1X2M1W2M1V2T1P2T1Q2S1R2Q1R2R1S2Q1Q2S1R2T1Q2F1B2L1S2C1C2J1\\2F1I01U2E1I0C1T2D1I0E1Q2E1I0G1]0H1\\0J1Z0J1Z0J1Z0I1["],"bg":[25.2,42.8,[1628,1629],36,22,21.34,45.24,0.229,0.227,"1}1H01c0C1`0D1`0D1E2B1N2G1D0D1E2I1E2K1B0D1E2[0D1F2W0G1G2V0G1E2X0G1E2W0H1E2W0H1E2W0H1G2P1F0G1G2N1H0G1G2E1B2G1I0F1Q21O0C1]0B1B01O0G1F0I1L0M10H1I01E0J1D0B1H"],"ly":[18.1,27,[2103,2104,2107,2223,2224,2225,2226,2227,2343,2344,2345,2346,2347,2466,2467],36,32,8.04,34.45,0.5104,0.5069,"1D0`1E0_1G0]1G2E0M2D0G1F2H0J2G0E1D2K0H2K0B1D2N0F2I1G2P0C2J1F2^1F2^1F2^1F2^1G2]1G2]1F2^1G2]1F2^1F2^1G2]1G2]1J2Z1K2Y1N2C1C2P1V2N1X2L1Z2J1\\2H1^2F1`2D1}1r"],"py":[-58.4,-23.2,[4239,4240,4361],36,36,-63.65,-18.29,0.2891,0.2852,"1}1}1^2I1Y2M1W2M1V2N1V2O1U2O1U2O1T2P1T2P1T2Q1S2W1N2W1N2V1O2U1P2T1R2R1C21Q2S1S2Q1T2P1W2M1Y2K1Y2J1Y2K1X2L1X2L1X2K1X2K1X2K1}1}1^"],"kg":[74.5,41.5,[1764,1765],36,17,68.23,44.24,0.3616,0.3549,"1}1}12C1Z2D1B2P1M2Z1J2Y1I2X1N2B12R1T2L1W2L1Q21B2J1V2C12I1[212E1}1}1H"],"cf":[20.5,6.6,[2947,3065,3066,3067,3185,3187],36,26,13.39,12.03,0.418,0.4155,"1}1}1F2C1`2E1^2G1\\2G1Y2K1Y2M1V2P1O212S1L2Y1K2Z1I2\\1H2]1G2^1F2Z12C1F2J1D2H1O2H1F2D1R2I1\\2C1C21^21c21}1}1O"],"se":[16.3,62.4,[665,666,667,785,786,904,905,1024,1025,1144],36,38,10.11,70.08,0.4191,0.415,"0T1B0B1L0Q1S0M10D1R0K101B01H2D1H0H1010D1D2L1E0K1E2P1D0K1D2R1C0I1F2R1C0G1F2T1C0G1D2V1C0F1E2R0F10E101C2Q0K1G2R0K1G2R0G1I212Q0F1E01C2S0F1K2P0E101M2N0H1N2L0I1O2L0J1O2K0J1O2K0J1O2K0J1O2N0C10F1K2P0O1D2P0O10C12O0M1D0C2M0P1D0C2M0L1B0D1B0D2K0E20M1C0D2K0C2B0F1D0C1B0E2J0D20G1E01D0F2I0J1J0F2H0L1J0C1C02C0P1L01B0U1J01B010S1L0B10D10G1E0C1M"],"jo":[36.8,31.2,[],36,35,33.95,34.37,0.1762,0.1766,"0J1Z0J1Z0I1[0I1[0H1\\0G1]0G1S2B1H0G1Q2D1H0F1P2F1H0F1D21I2I1G0E1D2C1F2K1G0E1D2F1B2L1G0E1D2U1F0D1E2S1H0D1E2O1L0C1F2K1P0B1F2I1S01G2J1Z2K1Y2L1W2N1V2O1U2O1U2N1V2M1V2J1Z2I1[2H1[02G1[01c01c01b0B1b0B1b01`"],"at":[14.1,47.6,[],36,17,8.52,50,0.2674,0.2706,"1}1}1n2D1Z2M1V2O1T2P1U2M121H2B12B12T1J2Z1K212C1D2N1X2H1}1}1N0C1Q"],"tm":[59.5,39.1,[1758,1759,1760,1880,1881],36,22,51.36,43.91,0.4554,0.4487,"1}1K0C1a0C1K2121S0B10C2B1D2G1Q0F2C1C2G1Q0C20C2P1M0C2U1L0C2U1L0E2U1J0E2V1I0F2W1G0E2Z1E0E2C1F2S1C0F21K2M121C0F1M2J1]2G1]2F1^2D1}1y"],"il":[35,31.4,[2111],36,40,33.24,34.43,0.1019,0.1489,"0X1L0X1L0W1M0V1N0V1N0U1O0T1P0S1E21K0S1C2D1J0R2H1J0Q2I1J0Q2G1L0P2G1M0P2B1D21M0P21S0O2B1S0N2C1S0N2D1R0M2E1R0L12D1S0J12E1C2B1O0H1B2K1Y2K1Z2J1[2H1\\2G1^2F1^2F1_2E1_2D1a2C1a2B1c21c01b0B1a0B1b0B1b0B1a0B1b0B1U"],"ge":[43.5,42.2,[1633],36,19,38.98,44.57,0.2416,0.2367,"1`0D1b0C1b0C1b0D2C1\\0F2E1Y0I2I1R0J2J1Q0K2O1J0K2Q1H0K2R1G0L2S1E0K2S1F0J1G2H1B2D1E0G1K2B1J2B1}1}1Z"],"lr":[-9.3,6.5,[3056],36,36,-12.51,9.54,0.1697,0.1719,"1}1}1}1n2D1`2E1]2G1]2G1]2G1\\2H1D2B1T2K1C2B1L0C1D2R1K0E1B2R1K0F2S1K0G2Q1L0I2N1M0J2O1K0L2O1I0N2N1H0O2O1F0P2N1F0Q2M1F0R2L1F0S2K1F0U2H1G0W2F1G0X2E1D0^2B1B0}0}0}0f"],"ch":[8.2,46.8,[1502],36,22,4.97,48.77,0.1802,0.1794,"1}1}1}1t2E1W2O1U2N1U2O1S2T121N2V1L2V1N21C2H12E12B121M21C2H1B2C1X2F1D21}1}1}1o"],"lb":[35.9,33.9,[],36,37,34.11,35.68,0.0966,0.0974,"0C10M1S01B0O1S0Q1R0S1Q0S1Q0S1Q0R1R0R1R0S1Q0S1Q0S1C2B1L0S2E1L0R2F1L0Q2H1K0P2I1K0P2I1K0P2H1L0O2H1M0O2H1M0N2F1P0N2E1Q0M2G1P0M2F1Q0L2F1R0K2E1T0K2D1U0J2D1V0J1Z0J1Z0I1[0I1[0H1\\0H1\\0H1\\0H1\\0G1]0G1]"],"sk":[19.5,48.7,[1386],36,18,15.86,50.6,0.2132,0.2131,"1}1}1}1I2C12B1G21U2G1B2I1Q2U1K2X1K2X1L2P1F21M2L1Z2G1}1}1}1S"],"hk":[114.1,22.4,[],36,33,112.9,23.57,0.0678,0.0688,"1}1}1}1k01a0B1b0B1`0E1`010B1a0D1T0C1I0E1L0B1D0E1I0D1L0B1B0G1J0E1F0B10L1J0F2E0O1J0E2F0O1J0H2C0O1J0E2B020Q1J0D2B0C20P1B01D0]1B0B10_10c10}0}0}0}0}0v"],"ps":[35.3,31.9,[],36,40,33.87,33.53,0.0751,0.0796,"0S1Q0S1Q0R1R0R1R0Q1S0Q1S0P1T0P1T0O1U0O1U0N1V0N1V0N1V0M1C2D1P0M1B2G1N0M1B2H1M0M1B2H1M0L1B2H1N0L1C2G1N0K1D2G1N0K1D2G1N0J1F2F1N0I1H2E1N0I1F2G1N0H1F2G1O0G21F2G1O0F21F2F1Q0E21^0C1B21^01}1}1}1}1}1}1]"],"cg":[15.2,-0.8,[3304,3305,3425,3544],36,40,10.13,4.69,0.2637,0.2673,"1}1}1o2G1\\2H1\\2H1\\2G1\\2H1Q2E1F2G1R2I1B2G1R2R1R21B2O1V2M1W2M1V2O1T2O1U2O1V2N1W2M1W2L1X2K1Y2I1[2I1T21F2H1U21F2G1R2B12D1212H1S2Q1S2Q1M01E2Q1M0B1E2P1M0C12R1N0D2Q1O0E2O1P0F2C1B2C1B2C1Q0G21D21C2B1R0G1]0H1\\0H1\\0H1B01Y"],"ba":[17.8,44.2,[],36,29,14.74,46.28,0.1624,0.1626,"1}1}1}1n21V01E2C12N1L01E2S1B21O2U1H0B1F2S1I0B1G2R1I0B1G2S1H0101G2T1F0B10B1F2Q1H0F1F2Q1G0G1G2O1G0L1D2J1J0N1B2I1K0P12G1L0L1C01B2E1M0P10B12C1M0U121M0W1M0Y1K0Z1L0Y1R0U1M0W1F"],"md":[28.5,47.2,[1509],36,33,25.62,49.48,0.1531,0.1524,"1}1}1}1}1O2H1^2I1\\2K1Y2M1X2L1Y2K1Z2K1Z2L1Y2J1[2J1Z2L1Y2K1Y2K1F0B1Q2E1K0C1P2F1K0C1P2F1J0D1P2D1J0F1Q2B1G010H1P2C1G0J1[0I1[0I1Z0J1Z0J1V01B0K1U0O1U0O"],"al":[20.1,41.1,[1746],36,40,18.28,43.65,0.1042,0.1249,"1}1}1}1}1y21V0B1J2F1R0D1G2H1Q0F1D2K1O0H1B2L1N0I12L1N0L2J1N0L2I1O0L2I1O0K2J1O0K2J1O0K2K1N0K2K1N0K2L1M0K2O1J0J2P1J0J2P1J0K2N1L0I2N1N0J2K1O0L2H1O0O2C1R0O2D1P0M1B0B2B1Q0O10B1R0O10C1Q0S1Q0U1O0W1M0\\1H0X1L0V10B1K"],"cr":[-84.2,10,[2911],36,34,-86.91,12.19,0.1485,0.1505,"01U0P1S0R1S0R1R0S1P0U1O0V1N0W2C1J0V2K1D0V2K1B20V2O0U2O0T2Q0S2D02M0S2D0B2L0T2D02L0T2B0B2M0X2K120Z2H1D0Y2G1D0[2E1D0[2F1D0B10W2E1I0V20B2B1I0V2B02B1I0Z1J0a1C0c10}0m10c10}0L"],"er":[38.9,15.4,[2712],36,32,35.43,19,0.2414,0.2384,"1H0P1V0N1W0N1W0M1X0M1V2B0M1S2D0N1Q2F0N1M2I0N1M2I0L10B1L2J0N1L2J0O1K2J0O1J2L0M1K2L0M1K2N0L1I2P0K1I2R0I1I2F1B2L0G1I2C121K2E0G1Z2C0G1[2C0F1\\2D0E1\\2D0C1^2D0C1^2C0C1_2D0C1b0C1a0C1a0C1_0E1`0D"],"dk":[9.3,56.2,[1143],36,37,7.12,58.74,0.1336,0.1333,"1O0P1R0R1Q0S1O0V1K0Y1D0a1C0b1B0c10W2B0_2E0^2F0]2G0V2M0U2D0C2H0U2D0C2H0Y2K0T2C02M0S2T0P2T0O2Q0T2O0U2O0I2B0J2N0G202C020H2L0J2F0J2I0B2F0C2F0K2H0B2G0B2F0L2G0B2G0C202C0K2G0F2C0G2B0L2G02B020C202B0D20L1H0F20B2G0M1I0J2C0O1G0[1M0X1Q0S1P0F10M1O010C1C0P1T"],"fi":[26.2,64.3,[668,669,788,789,907,908,909],36,34,19.62,71.06,0.3588,0.3602,"0M1B010B10B1B0V101D01B0B1C01F0E1010B1D01E01N0G101P2F1E0D1C01O2J1M2B1K2I1O2C1C2B1B2J1T2P1V2P1T2R1R2Q1T2N1V2O1T2Q1U2P1M0J2L1M0K2L1L0J2O1L0G2Q1K0G2S1H0G2T1G0H2X1D0E2\\1C0D2]1C0E2Z1E0E2X1G0E2W1H0E2U1J0E2S1L0G2L0F1K0H202D0O1G0W1M0L1X0H10B1Y"],"mr":[-10.4,20.2,[2336,2337,2456,2457,2575,2576,2577,2695,2696,2697],36,37,-18.06,28.29,0.3956,0.393,"0C10B10B10E1U0L1X0L1X0L1L21K0K1M2C1I0I1O2E1G0I1F2O1F0H1G2Q1D0H1G2N1G0H1G2N1G0F1I2N1G0E1J2N1G0E1J2N1G0E1H2Q1F0D1I2Q1F0C1J2Q1F0C1J2Q1F0C1J2Q1F0C2[1F0D2Z1F0E2Y1F0E2Y1F0D2[1E0E2Z1E0E2Z1E0E2Z1E0E2Z1E0E2Z1E0E2Z1E0D2[1E0D1F2V1D0D1H2T1D0C1J2C12O1D0C1K2B1T01c0C1a0C1a"],"am":[44.9,40.3,[],36,31,42.44,42.29,0.143,0.1426,"1}1}1}1}1Y21Y2K1Z2M1X2M1W2M1V2M1W2O1V2P1T2O1Z2I1]2H1_2G1a2E1_2E1a2D1`2C1b2B1}1}1}1}1P"],"jm":[-77.3,18.2,[],36,24,-79.34,19.52,0.1147,0.117,"0}0}0}0}0}0\\2K0Y2M0Y2N0W2O0V2N0Z2B0}0}0}0}0}0d"],"hr":[16.4,45.2,[1505],36,26,12.52,47.53,0.2191,0.2152,"1}1}1}1M2D1^2G1]2I1P0B1H2P1G0E1D21C2Q1F0E2C02V1E0E2B02B02D1B21J2B1F0F2020B2D1U0J2F1T0K2F1S0L2E1T0L2E1U0L2D1V0K2E1T0M2D1T0M2B021S0M20B21T0R21R0S1R0T1R0S1F"],"ie":[-8.1,53.2,[1257],36,33,-11.39,56.37,0.1768,0.1785,"0a1C0a1C0^10B10_10C10b101B0`10Y2C0B1C0W2D021H0V2E1J0C10O2E1K0W21M0T2C1E2B1G0K2S1D0N2T0P2T0P2U0M2W0Q202Q0R2R0Q2S0P2C02O0Q2S0P2S0N2T0Q2N0U2B02H0R10G20B2E0}0}0}0v"],"pa":[-80.1,8.5,[],36,20,-84.03,10.6,0.2175,0.2188,"1C0a1C0a1D0`1E0_1G0]1E2C0K2G0K1D2C0I2K0J1D2C020D2F0B2F0F10B1C2O0E2E0D1B0B1012N0F2E10B1C0D1202J0F20D2C101C0K2E0J2E1E0K2B02C0I2E1E0N2D0I2C1F0J20C2C0J21H0\\1H0]1G0^1F0_1E0_1E"],"mn":[103.1,47,[1410,1411,1412,1413,1414,1415,1417,1418,1530,1531,1532,1533,1534,1535,1536,1537,1538,1652,1653,1654,1655,1656],36,15,85.17,54.69,1.0361,1.0445,"1}1{2D1Y2F12I1F2B1J2[1J2Y1B21J2\\1G2Y1N2R1T2P1W2K1}1U0B1a0B1"],"no":[12.2,63.8,[185,187,188,549,784,902,903,1022],36,21,2.82,73.18,0.8395,0.8209,"0}0}0I202I0S202H1E21C0N2B02D1E21I0N2C1S0M2C1S0N2B1U0K2C1H0E1I0J2C1I0D1J0H2C1J0C1L0E2F1H0C1N0C2H1F0E1N0C202G1E0E1N0C202G1F0E1E0C1E0C2H1H0K1F0C2E0B1G0F101K0J1G0I1J0H10B1E0B10C1B0B1J0F1D0B1D0F1N"],"nz":[170.6,-44,[4918,5038,5157,5276],36,30,165.48,-39.49,0.2748,0.2713,"0`2D0b2B0c20c20Y20I20X2D0B20C2B0X2H02C0X2G0D20V2J0Y2J0Z2I0Z2I0Z2I0Y2J0Y2J0X2N0T2L0V2K0X2L0V2N0U2N0V2N0U2N0U2O0U2M0]2F0}0C2B0a20}0C"],"uy":[-56,-32.8,[4601,4721],36,34,-59.44,-29.1,0.2032,0.2009,"1}1}1}1H2B1_2G1]2H1\\2I1[2I12B1X2M1V2P1T2Q1S2R1Q2V1N2V1N2W1F01F2X1E01F02X1C0B1F2X1D0B1E2X1D0C1E2X1C0D1D02X1B0E1E2X0G1E02W0G1E0B2U0H1E0C2S0I1E0G2N0J1G0H2B0C2D0L1I0[1K0Y1K0Y1K0Y1J0Z"],"ls":[28.2,-29.6,[],36,34,26.05,-27.58,0.1206,0.1194,"1}1}1}1}1}1D21`2D1^2H1Z2K1X2N1U2O1U2P1S2P1S2Q1Q2R1S2P1T2P1U2N1W2H1\\2G1^2F1_2D1b2B1}1}1D01b0B1a0C1`0D1_0E1]0G"],"lt":[23.9,55.3,[1147,1148],36,21,20.05,57.41,0.2147,0.2151,"0G1G0F1P0F1I0D1Q0E1_0E1_0E1_0E12Q1M0E2V1I0E2X1G0E2Y1F0D2Z1F0C101C2W1I01G2O1V2M1V2N1X2L1Z2F1}1}1}1K"],"sg":[103.8,1.4,[],36,33,102.65,2.45,0.0652,0.0661,"1S0Q1S0Q1T0P1U0O1U0O1U0O1V0N1V0O1V0P1T0R1S0S1Q0U1P0V1N0W1I01C0W1C02C0C1C0X10B2E0`2B0v10S10D1D0G1D0E10I1C0B1F0G1D0E10H1B0C10B1C0E1B0B1C0T1D0E1D0B1B0N10E1B0F1F0E10E10E10O1C0E1B0W1D0D10C10W1E0C1B0Z1F0B1B0Z1F0D1B0X1F0B1F0V1D0B1I0U1B0B1L0T"],"om":[56.1,20.6,[2478,2479,2598],36,38,50.98,25.98,0.2739,0.2719,"1B0P120C1O0O1C0H1J0N1D0O1C0M1E0P1B0L1D2B0P10K1E2D0O1C0G101F2C0O1P2G0M1P2J0J1P2M0G1P2M0G1O2O0F1P2O0E1P2P0D1Q2O0D1Q2N0E1P2O0E1P2M0G1P2M0G1O2M0H1O2K0B20G1O2J0K1M2L0K1J2O0K1G2R0K1D2U0K1D2Q0O1D2Q0O1E2O0P1E2N0Q1F2J0T1F2J0T1G2H0U1G2C0Z1G0]1E0_1D0`1E0_"],"na":[17.2,-22.1,[4144,4145,4146,4265,4266,4385,4386,4505,4506],36,32,10.64,-15.88,0.4363,0.4418,"0C1a0C1a0C1a0B2P1R0C2R1E2F1D0C2U1L0D2T1L0E2S1L0E2S1L0F2R1L0F2R1L0G2Q1L0G2Q1L0H2P1L0I2L1O0I2L1O0I2L1O0I2L1O0I2L1O0I2L1O0J2K1O0J2K1O0J2K1O0J2K1O0J2K1O0K2J1O0K2J1O0L2I1O0M212F1O0N1E21P0N1V0O1U"],"kw":[47.6,29.3,[],36,33,45.53,31.1,0.1087,0.108,"1}1}1}1]01b0101a0B1b0D1Q2E1J0E1O2G0B201B0H1N2I020K1N2I02B0J1M2L0K1M2I0N1L2H0P1K2L0M1J2N0L1I2O0L1Q2G0L1R2G0K1R2H0J1S2G0J1S2H0I1[0I1\\0H1\\0H1]0G1]0G1^0F1^0F1^0F1`0D"],"gm":[-15.4,13.4,[2814],36,20,-17.82,14.81,0.1389,0.1374,"0B1b0E1_0E1_0F1^0G1]0G1]0H1\\0H1J2C1O0I1H2F1M0I2J12E12B1H0G2B0202D1F2G1G0G2G1V0H1\\0H1\\0H1\\0H1\\0H1\\0H1\\0I1[0K1Y"],"mk":[21.7,41.6,[],36,28,19.45,43.36,0.1266,0.1252,"1}1}1}1}1}1B2D1\\2I1V2P1T2Q1I01H2S1H01G2T1P2T1P2T1P2R1S2Q1T2I1[2H1}1[0B1Z01H01Y0B1H01Y0D1E0C1X0I10D1V0F10C10D1V0J"],"bw":[23.8,-22.2,[4147,4148,4267,4268,4269,4387,4388],36,35,18.98,-16.79,0.3163,0.3162,"1}1}1D2B1Y2E1B2D1V2O1U2P1T2P1T2Q1S2R1R2T1P2T1P2V1N2U1O2V1N2Y1H2]1G2]1G2Z1J2Y1K2X1L2W1M2V1N2V1N2U1P2R1S2P1T2G1C2F1U2F1F21W2E1^2E1_2D1}1}1M"],"gw":[-14.9,12.1,[],36,27,-17.71,13.68,0.14,0.1385,"0H1\\0H1F0B1T0F1B0C1Y0G1]0G1]0G1]0G1]0G101H2K1H0G1H2N1G0G1B2T1G0I2R1I0J2R1H0K202E02I1H0K202B02L1H0P202I1I0L20D2F1M0Q2D1O0N20B2C1P0K20F2B1P0S1Q0S101O0V1N0V1N0W1M0W1M0Y1K0[1I"],"lv":[24.9,56.9,[],36,17,20.02,59.06,0.2552,0.2586,"0H1D01W0N1V0H1D0C1U0H10H1S0Q2E1N0H2B0G2G1L0F2F0E2M1F0E2H0C2N1F0D2[1E0D2[1E0D2C1F2E12M1D0D1R2I1E0D1T2F1F0E1_0E1_0B10B1}1F"],"ae":[54.3,23.9,[],36,29,50.57,27.07,0.1895,0.1879,"0O1L0B10D1B0P1J01B0E1B0U1B0B10H1B0b1B0^10D10C10Y210D10B1C0X1B0G1C0V2C0G1D0U2E0F1D0T2F0F1D0S2G0E1E0R2E1210E1E0Q2F1C0E1D0Q2F1E0D1D0P2H1E0C1E20J2B02I1E0C1F2T1I01G2S1R2R1R2Q1T2P1U2N1Z2J1c21}1}1}1I"],"ga":[11.8,-0.6,[3423,3424],36,38,7.7,3.3,0.2161,0.2163,"0J1Z0J1Z0J1Z0J1Z0J1Z0J1G2I1J0J1G2H1K0I1H2H1K0H1I2I1J0H1I2M1F0I21G2N1E0I2V1E0H2W1E0H2U1G0G20B2S1G0H2U1G0G2V1G0G2X1E0E2Z1E0E2Z1E0F2Y1E0H2W1E0H2W1E0G2X1E0H2N1B2F1F0I2M1B2F1F0J2H1K21F0J2H1R0K2G1R0M2F1Q0M2F1Q0N2E1Q0O21T0P1T0Q1S0R1R0S1Q0S1Q"],"sz":[31.5,-26.6,[],36,39,29.79,-24.74,0.0925,0.0915,"1}1}1}1}1k01b0B1a0C1`0D1P2C1M0D1O2E1K0E1N2H121G0E1N2K1F0E1M2L1G0D1L2L1J0B1L2L1J0B1K2N1I0B1K2N1I0B1K2N1I0B1K2N1I0B1L2M1I0B1L2L1I0C1M2K1I0C1N2I1J0C1O2H1J0C1Q2F1I0D1`0D1`0D1_0E1_0E1_0E1_0E1^0F1^0F1^0F1^0F1]0G"],"tl":[125.9,-8.8,[],36,26,123.92,-7.32,0.1217,0.1229,"0}0`1B0E10W1G0]1E0}0V10E101F0C20S10B1C01E0O2C0J10Q2H0T2O0T2N0U2M0V2K0W1D2G0V21E2E0W2C1E2B0Y1I20Z1I0[1H0\\1G0]1F0^1E0_1B0}0m"],"tt":[-61.3,10.4,[],36,33,-62.9,11.84,0.083,0.0841,"0}0}0}0|2B0`2B0}0}0q2F0L1G01D0C2H0M1H0I2F0^2F0M10P2F0M1B0O2F0M1C0N2F0M1C0L2H0M1C010H2I0N1E0_1F0C1B0Y1F0C1C0X1M01D0R1M01E0Q1T0P1W0M1Y0K1Y0K1Y0K1W0B10J1V0N"],"si":[14.8,46.1,[],36,24,12.38,47.86,0.1427,0.1432,"1}1}1}1}1a2C1^2F1Q2B1F2J1Q2R1R2O1U2O1V2N1V2L1T0E2E12E1O010F2F1C2D1O0H1\\0I1D0C1T0I1C0C101T0I1B01B0C1R0N10101R0R1R0R1R"],"gy":[-59,4.8,[3160,3280],36,40,-62.39,9.55,0.1919,0.2337,"1H0\\1G010[1H0\\1F0^1E0B1F0W1M2B0U1L2E0S1J2H0R1I2J0Q1I2K0P1K2I0P1I2K020N1F2R0L1F2S0K1F2U0I1E2V01C0C1H2U1P2T1Q2C12O1U2L1X2K1Y2K1[2I1[2I1\\2H1Z2K1Y2L121V2N1V2N1V2O1U2O1V2O1U2L1B2C1T2J1[2E1a21}1}1g"],"mu":[57.6,-20.3,[],36,37,56.32,-18.99,0.0688,0.0682,"0}0}0}0}0}0}0}0}0}0I2B0a2D0_2E0^2F0^2F0^2E0_2E0}0}0}0}0}0}0}0}0}0G"],"ee":[25.8,58.7,[1027,1028],36,22,22.43,60.64,0.1867,0.187,"1]0D1C01R0O1D01K0Z1D0|1D0P2C0K1F0J2R021F0F2W1G0F2W1G2C0C2U1I0F2U1I2E0B2T1I2B0G202P1I0K2Q1H0J21F2K1H0J1J2G1K0H1K2B1B21M0H1]0F1`01}1h"],"fj":[178,-17.8,[],36,31,176.25,-16.31,0.0949,0.0952,"0a2C0]2G0[2H0Y202I0Y2G02D0Y2D0a20w20}0a20R2E0]2I0Z2K0X2M020U2M0V2N0V2N0V2N0G20Q2G0}0}0}0}0}0R2020_2B0t"],"bt":[90.4,27.4,[],36,24,87.74,29.31,0.1485,0.1504,"1}1}1}1}1U2E1^2I1B21W2O1T2P1S2Q1R2U1O2U1N2V1O2U1P212E1C2E12B1}1}1}1}1Q"],"gq":[10.5,1.6,[3303],36,30,8.39,3.3,0.1097,0.1115,"02B0K1V0N1V0N1V0N1V0N1V0M1W0M1W0M1W0M1W0M1W0M2N1I0M2N1I0M2N1I0L2O1I0L2O1I0K2P1I0J2Q1I0J2Q1I0I2R1I0I2R1I0K1B2N1I0K1Y0K1Y0K1Y0I1[0I1[0J1Z0H10C1X0I1B0B1W0I1["],"km":[43.3,-11.7,[],36,40,42.23,-10.37,0.0629,0.0637,"0}0}0}0}0}0}0}0}0}0k2C0a2B0b2B0b2B0b2C0a2C0b2C0b2B0}0}0e20`2D0b2B0W2B0J20}0}0}0}0}0S"],"cy":[33,34.9,[],36,25,31.3,36.18,0.1042,0.1045,"0K1H0}0}0}0G1B0`1B0_1C0Y1I0Z1J0V2J1E0T2P0T2L0Y2J0\\2D0}0}0}0}0}0}0M"],"dj":[42.6,11.8,[],36,37,40.77,13.71,0.1013,0.1018,"1N0K1Z0J1Z0J1[0H1\\0H1^0G1^0G1^0F1_010D1`0D1^2C0G1B0C1T2D0L1P2B1B2E0K1O2K0J1N2L0J1N2L0J1M2L0K1L2L0L1K2K0N1J2J0P1J2I0Q1J2G0B2E0L1J2N1B0J1J2M1D0I1J2M1D0I1J2L1F0H1J2E1E21H0G1]0G1^0F1`0D1a0C1b0B1}1}1z"],"cv":[-23.6,15.1,[],36,37,-24.78,16.33,0.065,0.0652,"0}0h2C0`2D0`2D0}0}0}0}0}0}0N20G20[20G2B0Z2B0F2B0Y2D0a2D0U2B0I2D0T2D0J2B0U2B0}0}0}0}0}0}0}0}0m"],"bh":[50.5,26,[],36,40,49.45,27.25,0.0602,0.061,"0d10c1B0b1C0a1D0`1F0^1H0\\1I0[1K0Y1I0B10X1I0[1I0[1J0Z1L0X1L0X1M0W1L0F20Q1L0E2B0Q1J010E2B0J1B0E1J0G2B0H1E0D1J0G2B0G1G0C1K0F2B0F1I0B1K0G20F1J01L0M1J01L0L1K01M0K1K01M0K1J0B1N0I1K0B1O0H1K0B1P0F1L0B1Q0E1L0B1Q0E1M01R0D1M01R0D1M01R0D1`0D1a0D1a0C1L01U0B1L01V01K0B"],"me":[19.2,42.8,[],36,34,17.44,44.54,0.1087,0.108,"1}1}1}1}1}1a2B1b2C1_2B12D1\\2I1[2L1M01H2P1K01H2R1K0B1F2O1K0F1D2N1L0H12K12C1L0K2H1Q0L2F1R0N2C1S0O2C1R0P2B1R0Q21R0T1P0T1P0S1Q0S1Q0S1Q0S1Q0S1Q0S1Q0S1Q"],"sr":[-55.9,4.1,[3161],36,37,-59.06,6.99,0.1685,0.1662,"1C0a1G0]1H0\\1I0[1J0Z1K0Y1K02D0C2I0H1K2S10E1K2S1C0C1K2R01Q2Q1R2R1O2T1P2T1P2T1P2T1O2V1N2V1O2U1O2V1O2V1N2V1Q2R1R2R1R2R1S2Q1S2P1U2E1H21V2D1a2D1b2C1}1}1}1r"],"sb":[160.2,-9.6,[],36,30,158.61,-8.27,0.0893,0.0887,"0J2D0b20I2C0V2020I2C0a2D0`2D0a2B0b2C0a2D0M20K2B0F2D0L2B0K2B0E2D0a2D0R20N2C0Q2C0O20Q2I0J2B0P2J0H2C0O2K0H2B0P2K0_2F0a2B0}0}0\\2C0c2B0b2D0a2C0b2B0c20}0K"],"mv":[73.5,4.2,[],36,37,72.47,5.25,0.0572,0.0565,"0}0}0}0}0}0}0}0}0}0}0}0}0}0}0}0}0}0}0}0}0x20w"],"qa":[51.2,25.3,[],36,40,49.76,27.15,0.0793,0.0897,"0}0o1C0a1D0`1C0a1C0a1D0`1E0_1F0^1E0D10Z1E0D1B0G20Q1D0E1B0E2D0P1D0E1B0E2F0N1E0E10D2H0M1E0J2H0M1F0H2H0N1F0H2H0N1H0E2I0N1I0D2I0N1I0D2J0M1J0C2J0M1J0C2J0M1K0B2J0M1L0B2I0M1L0B2H0N1M2I0N1N2G0O1O2D0Q1U0O1T0P1T0P1Y0K1Z0J1Z0G1}1}1}"],"bz":[-88.7,17.2,[2670],36,40,-90.24,19.48,0.0876,0.1148,"1_0E1]0G1_0E1^0F1^0F1^0F1X01D0G1W0B1D0G1V0C1C0H1S2C0D1B0H1S2E0L1R2F0L1Q2G0B20I1L2C12H0L1L2K0M1L2K0M1L2K0M1L2K0D20H1L2J0D20I1L2J0N1L2J0N1L2J0N1L2J0N1L2J0N1L2J0N1L2I0O1L2H0P1L2G0Q1L2E0S1K2E0T1K2D0U1P0C10G1C0F1W0B1}1}1}1}1S"],"bn":[114.6,4.5,[],36,36,113.06,6.02,0.0829,0.0833,"0}0n10c10b1B0^10B1C0]1G0\\1H0]1G0]1G0^1F0^1F0V2B0E1G0U2D1K0S2C1B2B1J0R2B1D2B1J0P2D1D2C1I0K12I1C2C1I0K1C2G1C2C1I0K1D2F1D2B1I0K1D2F1O0J1F2E1O0I1H2C1P0H1J2B1P0H1\\0G1]0F1^0E1_0D1`0C1a0B1b01c01}1}1U"],"mt":[14.4,35.9,[],36,35,13.35,36.98,0.0616,0.0617,"0Q1M0X1K0Y1K0\\1H0a1C0}0}0}0}0}0}0O20e2B0b2C0b2B0}0}0}0}0}0}0}0}0}0l"],"ws":[-172.4,-13.6,[3842],36,32,-173.78,-12.47,0.0723,0.0731,"0}0}0}0}0}0}0}0}0^2G0^2G0^2F0_2E0h20a2F0_2G0`2D0}0}0}0}0}0{"],"bs":[-78,24.7,[],36,39,-79.44,26.2,0.0751,0.0747,"0]20b2B0a2C0c20}0}0}0}0}0i20d2B0b2B0F2D0X2C0`2E0_2E0^2G0^2G0[2I0\\2H0^2E0`2C0}0I2E0`2C020`2D0`2D0a2C0a2C0a2C0}0}0}0l"],"bb":[-59.6,13.2,[],36,37,-60.65,14.32,0.0617,0.061,"0}0}0}0}0}0}0}0}0}0}0R2B0b2C0b2B0}0}0}0}0}0}0}0}0}0}0S"],"lu":[6.1,49.8,[],36,35,4.73,51.17,0.0769,0.0778,"1}1}1}1}1}1}1}1x2C1`2D1`2E1^2G1]2I1\\2I1\\2G1\\2G1^2D121}1}1}1}1}1}1}1x"],"vu":[166.8,-15.2,[],36,40,165.53,-13.64,0.0744,0.075,"0}2B0b2B0}0}0x2C0a2C0}0}0l20c20b2C0b2C0a2C0C20]2C0B2B0^2B0B2B0N20O2G0M20O2G0M20O2G0I2B0B20O2G0H2B0S2H0F2B0D20P2F0M20Q20Q20U2B0L20c20c20V2B0b2C0a2C0c2B0I20Y2C0D2D0Y2D0D2C0Y2E0`2E0_2B0l"],"is":[-18.6,65,[773,774],36,14,-25.48,67.53,0.3589,0.3657,"0}0v2C0O2D0L2G0B2B02M0I2C0C2B0B2T0L2X0G20C2X0N2T0O2Q0X2G0}0}0"],"lc":[-61,13.9,[],36,39,-62.07,15.09,0.0608,0.0609,"0}0}0d1C0a1D0a1D0a1D0a1C0`1D0}0}0}0}0j20b2B0b2B0b2B0b2B0c20}0}0}0}0B1C0a1C0b10}0m10}0}0l"],"st":[6.6,0.2,[],36,37,5.47,1.41,0.0634,0.0637,"0}0}0}0}0}0}0}0}0}0l2C0`2D0`2D0`2C0a2B0}0}0}0}0}0}0}0}0}0m"],"vc":[-61.2,13.3,[],36,37,-62.28,14.36,0.0599,0.0599,"0}0}0}0S10b1B0a1C0a1C0a1C0}0}0}0}0f2B0b2B0b2B0}0m20}0}0}0}0}0}0}0a10b1B0Y"],"dm":[-61.4,15.4,[],36,39,-62.48,16.63,0.0619,0.0617,"0}0[10b1B0c1B0]1C01E0[1H0\\1D0a1C0a1C0a1B0E10c1B0}0}0u20c2C0a2D0a2C0a2C0b2B0b20}0}0}0}0I1D0a1D0`1D0a1D0a1C0a1D0c10}0x"],"fm":[158.2,6.9,[],36,36,157.13,7.98,0.0614,0.0607,"0}0}0}0}0}0}0}0}0}0}0R2C0b2B0}0}0}0}0}0}0}0}0}0}0S"],"gd":[-61.7,12.1,[],36,37,-62.78,13.24,0.0605,0.0602,"0Y1B0}0}0}0}0}0}0}0}0}0v20b2B0b2B0}0}0}0}0}0}0}0x1B0a1B0}0p"],"ki":[-157.4,1.9,[],36,34,-158.58,3.03,0.0668,0.0676,"0}0}0}0}0}0}0}0}0}0H20a20B20a2C0c2B0}0}0}0}0}0}0}0}0}0G"],"to":[-175.2,-21.2,[],36,35,-176.36,-20.07,0.0635,0.0627,"0}0}0}0}0}0}0}0}0}0}0R2D0b20}0N20c20}0}0}0}0}0}0}0v"],"ag":[-61.8,17.1,[],36,36,-62.89,18.17,0.0612,0.0603,"0}0}0V10}0}0f2B0b2B0}0}0D1B0c10}0L1B0c10K2B0a2D0}0}0q10c10}0}0`1B0b1C0]1B0B1D0\\1J0Z1C0a1D0`1D0a1B0O"],"kn":[-62.8,17.3,[],36,35,-63.84,18.4,0.0614,0.0622,"0}0X10a10}0K1B0}0}0}0s1B0b1B0c10P10}0L2B0c2B0d20d20c20K1B0b1C0}0}0q10d10}0}0}0g1B0a1C"],"mh":[171.2,7.1,[],36,32,170.04,8.17,0.0655,0.0658,"0}0}0}0}0}0}0}0}0}0F20e2C0h20}0}0}0}0}0}0}0}0["],"sc":[55.5,-4.7,[],36,37,54.38,-3.56,0.06,0.0602,"0}0}0}0}0}0}0}0}0}0}0S20d20c20}0}0}0}0}0}0}0}0}0}0S"],"mo":[113.5,22.2,[],36,36,112.48,23.25,0.0575,0.057,"1}1]0B1a0B1b0B1a0D1_01B0B1`0B101a0E1_0F1_0E1`0E1H01V0F1F0D1T0G1E0E1S0F1G0D1S0I1D0D1S0G10I1S0E1B0C1B0E1J01F0S1I0B1D0U1I0[1I0[1I0[1D0C10\\1C0b10g10`101B0}0}0}0}0}0M"]}};
const geoUnRLE=s=>{ let o=''; for(let i=0;i<s.length;i++){ const ch=s[i], nx=s[i+1]; if(nx&&nx>='A'&&nx<='}'){ o+=ch.repeat(nx.charCodeAt(0)-64); i++; } else o+=ch; } return o; };
let GEO_MASK=null; const GEO_Z={};
function geoMask(){ if(!GEO_MASK) GEO_MASK=geoUnRLE(GEO.mask); return GEO_MASK; }
function geoZoom(id){ const c=GEO.cs[id]; if(!c) return null; if(!GEO_Z[id]) GEO_Z[id]={ w:c[3], h:c[4], x0:c[5], y1:c[6], sx:c[7], sy:c[8], d:geoUnRLE(c[9]) }; return GEO_Z[id]; }
// 日本の地図（都道府県）：dataofjapan/land（国土数値情報もと）を 0.2度ごとのブロックにしたもの
const MB_JP={ W:118, H:109, L0:122.6, A1:45.8, S:0.2, d:"099099016101099017103099014101001105099014105099015106099013107014101095110008101002102095113004102002101096118001102096119099119094102003121092124094118002101094120098103002103003108099103010105098101002104010103099002106099013103001101099014102002202099017203099013203002201099013206099011208099011210099010505201303099009505306099007506306099009504306099009504307099007505306099008505306099008604402302401201099008605405099008f01605405099003f01004f02604403001301099002f02003f02604403099005f02001f04603702402099008f04707098h02006f04709095h04004f05709096h03003f07703902704096h02g01001g01f04k01f02a02904704096h01g05k04a04904803096h02g04k04a05904803080w01014h03l04k05a04902804080v01014i03h01l04k05a02b04804095i04l03k04j03b05c01802c01801086s02q03002i02l06k04j04d04c05077w03v06s03q03i02p02l06k03j04e04001c03077w04v02x01v03s03q04p03l02n02l02k02m02j01m02e04c03077w05v01x05s05q02p03o01n06m07003c03076w03y04x04s06r01q01p03o02n04m04001m03003c01065G01010w03y06x04w01s05r02t01o03001m01n02m05001m02069G02008s01z02w01y07x03A02002s01001r02t03o04079G01007z07y05w01r01B04001s02u03t03o03n01079G01007z08x01w01C02002B01A04002u03t02o02015d01068G01003E03z02002z03y01C05A06001u03t01o02085G01002E05001I02004C03D04A03003u04085D02F01E05I04002C04D07005u03083F01001G02F03E02I05003C02D03003D01092F01002G01F02E02H01I01H01I04002C01D03096F01G01002G04H04I04002C01D02096G02004G03H04J03I01004D01099004H05J04099010H01G01H03J03099011J01K03J04099010K01001K03J04099009K01002K04J03099012K05J01099013K05099016K02099099037K02099015K01001K01099016K02J01099099032K01099099099099099099099099031J01K01099016K02099017K01099016K01099018K01099099099099099089L03099016L02099011L01004L02099017L01099036L01099099099099099064K01099018L01099012L02099015L03099099030" };
function mbJpGrid(){ if(MB_JP.g) return MB_JP.g; const ch='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMN', s=MB_JP.d, g=[]; for(let i=0;i<s.length;){ const v=ch.indexOf(s[i]); const n=+s.substr(i+1,2); for(let k=0;k<n;k++) g.push(v); i+=3; } return MB_JP.g=g; }
// ===== 街ブラの地図：世界 → エリア → 国 → 街 =====
// 陸のブロックは GEO（Natural Earth 由来、ゲームの geodata.js と同じ）を使う
const MBM_REG=[
 { id:'asia', name:'アジア', box:[60,152,-12,56], cs:['jp','cn','vn','sg'] },
 { id:'eu', name:'ヨーロッパ', box:[-25,45,34,72], cs:['gb'] },
 { id:'na', name:'北アメリカ', box:[-170,-50,8,75], cs:['us'] },
 { id:'sa', name:'南アメリカ', box:[-92,-30,-56,14], cs:[] },
 { id:'af', name:'アフリカ', box:[-20,55,-36,37], cs:[] },
 { id:'oc', name:'オセアニア', box:[110,180,-50,0], cs:[] } ];
const MBM_C={
 jp:{ name:'日本', cities:[
   { n:'札幌', la:43.06, lo:141.35, c:'sapporo' }, { n:'東京', la:35.69, lo:139.69, c:'tokyo' }, { n:'種子島', la:30.6, lo:130.98, c:'tanegashima' }, { n:'宮古島', la:24.8, lo:125.28, c:'miyako' },
   { n:'富良野', la:43.34, lo:142.38 }, { n:'宮城', la:38.27, lo:140.87, dx:12, dy:6 }, { n:'埼玉', la:35.86, lo:139.65, dx:-10, dy:-6 }, { n:'千葉', la:35.6, lo:140.12, dx:12, dy:14 }, { n:'神奈川', la:35.44, lo:139.64, dx:-10, dy:16 },
   { n:'愛知', la:35.18, lo:136.9, dx:4, dy:20 }, { n:'滋賀', la:35.0, lo:135.87, dx:10, dy:-6 }, { n:'大阪', la:34.69, lo:135.5, dx:-10, dy:2 }, { n:'和歌山', la:34.23, lo:135.17, dx:-10, dy:16 }, { n:'広島', la:34.39, lo:132.46 },
   { n:'福岡', la:33.59, lo:130.4, dx:-10, dy:-4 }, { n:'大分', la:33.24, lo:131.61, dx:10, dy:10 }, { n:'沖縄（那覇）', la:26.21, lo:127.68 } ] },
 us:{ name:'アメリカ', cities:[ { n:'ニューヨーク', la:40.71, lo:-74.0, c:'ny' }, { n:'ワシントンD.C.', la:38.9, lo:-77.04 }, { n:'サンフランシスコ', la:37.77, lo:-122.42 } ] },
 gb:{ name:'イギリス', cities:[ { n:'ロンドン', la:51.5, lo:-.12, c:'london' } ] },
 sg:{ name:'シンガポール', cities:[ { n:'シンガポール', la:1.29, lo:103.85, c:'singapore' } ] },
 cn:{ name:'中国', cities:[ { n:'北京', la:39.9, lo:116.4 } ] },
 vn:{ name:'ベトナム', cities:[ { n:'ハノイ', la:21.03, lo:105.85 }, { n:'ホーチミン', la:10.82, lo:106.63 } ] } };
const MBM_FONT=`font-family="'Zen Maru Gothic','Hiragino Maru Gothic ProN',sans-serif"`;
const mbmHasCity=id=>(MBM_C[id]?.cities||[]).some(c=>c.c);
// ブロックを並べた地図（north up）。cells: [{x,y,land,me}]
function mbmBlocks(cells,a,b,o){ o=o||{}; let s=''; for(const q of cells){ const col=q.me?'#FFB45C':'#BFE3A0'; const hh=q.me?4:2;
  s+=`<rect x="${F1(q.x)}" y="${F1(q.y-hh+b)}" width="${F1(a+.4)}" height="${hh}" fill="${mbShade(col,.72)}"/><rect x="${F1(q.x)}" y="${F1(q.y-hh)}" width="${F1(a+.4)}" height="${F1(b+.4)}" fill="${mbShade(col,(q.i+q.j)%2?1:1.05)}"/>`; } return s; }
function mbmPin(x,y,label,ready,data,big,o){ o=o||{};
  if(!ready){ const dx=o.dx??10, dy=o.dy??5; const anc=dx<0?'end':'start'; return `<g class="mbm-soon" aria-label="${label}（じゅんび中）"><circle cx="${F1(x)}" cy="${F1(y)}" r="5" fill="#B9B2BC" stroke="#fff" stroke-width="2"/><text x="${F1(x+dx)}" y="${F1(y+dy)}" text-anchor="${anc}" font-size="15" font-weight="700" fill="#6E6472" stroke="#fff" stroke-width="3" paint-order="stroke" ${MBM_FONT}>${label}</text></g>`; }
  const fs=big?18:15, h=big?32:28, w=label.length*fs+30;
  return `<g class="mbm-pin ok" ${data} tabindex="0" role="button" aria-label="${label}"><g class="mbm-bob"><path d="M${F1(x)} ${F1(y)} l-8 -13 a10 10 0 1 1 16 0 z" fill="#FF8FAB" stroke="#fff" stroke-width="2"/><circle cx="${F1(x)}" cy="${F1(y-19)}" r="4" fill="#fff"/>`+
    `<rect x="${F1(x-w/2)}" y="${F1(y-34-h)}" width="${F1(w)}" height="${h}" rx="${h/2}" fill="#FF8FAB" stroke="#fff" stroke-width="2.5"/><text x="${F1(x)}" y="${F1(y-34-h/2+fs*.36)}" text-anchor="middle" font-size="${fs}" font-weight="700" fill="#fff" ${MBM_FONT}>${label}</text></g></g>`; }
function mbmWrap(W,H,inner,label){ return `<svg class="mbm" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}"><rect width="${W}" height="${H}" rx="18" fill="#7EC8E8"/>${Array.from({ length:Math.ceil(H/24) },(_,i)=>`<rect y="${i*24}" width="${W}" height="12" fill="#6BB8DC" opacity=".25"/>`).join('')}${inner}</svg>`; }
// 世界
function mbmWorld(){ const m=geoMask(), a=4.8, b=4.8, W=GEO.W*a, H=GEO.H*b+10; const cells=[];
  for(let r=0;r<GEO.H;r++) for(let k=0;k<GEO.W;k++) if(m[r*GEO.W+k]==='1') cells.push({ x:k*a, y:r*b+6, i:r, j:k });
  let s=mbmBlocks(cells,a,b); const X=lo=>(lo+180)/3*a, Y=la=>(GEO.LAT0-la)/3*b+6;
  MBM_REG.forEach(R=>{ const [l0,l1,a0,a1]=R.box; const ok=R.cs.some(mbmHasCity); s+=`<g class="mbm-reg${ok?' ok':''}" data-reg="${R.id}" tabindex="0" role="button" aria-label="${R.name}"><rect x="${F1(X(l0))}" y="${F1(Y(a1))}" width="${F1(X(l1)-X(l0))}" height="${F1(Y(a0)-Y(a1))}" rx="14" fill="${ok?'#FF8FAB':'#FFFFFF'}" opacity=".0"/>`;
    const cx=(X(l0)+X(l1))/2, cy=(Y(a0)+Y(a1))/2; const w=R.name.length*18+26; s+=`<rect class="mbm-chip" x="${F1(cx-w/2)}" y="${F1(cy-16)}" width="${w}" height="32" rx="16" fill="${ok?'#FF8FAB':'#FFFFFF'}" stroke="${ok?'#fff':'#D9D2DB'}" stroke-width="2"/><text x="${F1(cx)}" y="${F1(cy+7)}" text-anchor="middle" font-size="17" font-weight="700" fill="${ok?'#fff':'#9A8F9E'}" ${MBM_FONT}>${R.name}</text></g>`; });
  return mbmWrap(W,H,s,'世界地図'); }
// エリア：世界のブロックを切り出して拡大、国のピン
function mbmRegion(id){ const R=MBM_REG.find(r=>r.id===id); const m=geoMask(); const [l0,l1,a0,a1]=R.box; const k0=Math.floor((l0+180)/3), k1=Math.ceil((l1+180)/3), r0=Math.floor((GEO.LAT0-a1)/3), r1=Math.ceil((GEO.LAT0-a0)/3);
  const W=560, a=W/(k1-k0), b=a*.85, H=(r1-r0)*b+70; const mine=new Set(R.cs.flatMap(c=>GEO.cs[c]?GEO.cs[c][2]:[])); const cells=[];
  for(let r=r0;r<r1;r++) for(let k=k0;k<k1;k++){ const i=r*GEO.W+k; if(m[i]==='1'||mine.has(i)) cells.push({ x:(k-k0)*a, y:(r-r0)*b+50, i:r, j:k, me:mine.has(i) }); }
  let s=mbmBlocks(cells,a,b); const X=lo=>((lo+180)/3-k0)*a, Y=la=>((GEO.LAT0-la)/3-r0)*b+50;
  R.cs.forEach(c=>{ const g=GEO.cs[c]; const C=MBM_C[c]; const ok=mbmHasCity(c); if(!C) return; const x=X(g[0]), y=Y(g[1]); if(R.cs.length>8) s+=`<g class="mbm-pin ok" data-cty="${c}" tabindex="0" role="button" aria-label="${C.name}"><circle cx="${F1(x)}" cy="${F1(y)}" r="9" fill="#FF8FAB" stroke="#fff" stroke-width="3"/></g>`; else s+=mbmPin(x,y,C.name,ok,`data-cty="${c}"`,1); });
  if(!R.cs.length) s+=`<text x="${W/2}" y="${H/2}" text-anchor="middle" font-size="20" font-weight="700" fill="#fff" ${MBM_FONT}>このエリアの街は、じゅんび中です</text>`;
  return mbmWrap(W,H,s,R.name+'の地図'); }
// 国：国の拡大図＋街のピン（日本は沖縄・先島を左下の小さな枠に）
function mbmJapan(){ const g=mbJpGrid(), J=MB_JP, W=560, a=W/J.W, b=a*.86, H=J.H*b+60; const hot=typeof MBM_JPHOT!=='undefined'?MBM_JPHOT:new Set([1,13,46,47]); const cells=[];
  for(let r=0;r<J.H;r++) for(let k=0;k<J.W;k++){ const v=g[r*J.W+k]; if(v) cells.push({ x:k*a, y:r*b+50, i:r, j:k, me:hot.has(v) }); }
  let s=mbmBlocks(cells,a,b); const X=lo=>(lo-J.L0)/J.S*a, Y=la=>(J.A1-la)/J.S*b+50;
  const pins=MBM_C.jp.cities.map(ct=>({ x:X(ct.lo), y:Y(ct.la), ct })); pins.sort((p,q)=>(!!p.ct.c)-(!!q.ct.c)||p.y-q.y);
  s+=pins.map(p=>mbmPin(p.x,p.y,p.ct.n,!!p.ct.c,p.ct.c?`data-city="${p.ct.c}"`:'',0,p.ct)).join('');
  return mbmWrap(W,H,s,'日本の地図'); }
function mbmCountry(id){ if(id==='jp') return mbmJapan(); const z=geoZoom(id); const C=MBM_C[id]; const extra=0; const W=560, a=W/z.w, b=a*.82, H=(z.h+extra)*b+90; const cells=[];
  for(let r=0;r<z.h;r++) for(let k=0;k<z.w;k++){ const v=z.d[r*z.w+k]; if(v!=='0') cells.push({ x:k*a, y:r*b+70, i:r, j:k, me:v==='2' }); }
  let s=mbmBlocks(cells,a,b); const X=lo=>(lo-z.x0)/z.sx*a, Y=la=>(z.y1-la)/z.sy*b+70; let inset='';
  const pins=[]; C.cities.forEach(ct=>{ let x=X(ct.lo), y=Y(ct.la);
    if(id==='jp'&&ct.lo<129){ // 沖縄・先島の枠（左下）
      const bx=24, by=H-250, bw=300, bh=220; if(!inset){ inset=`<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="14" fill="#7EC8E8" stroke="#fff" stroke-width="3" stroke-dasharray="8 6"/><text x="${bx+14}" y="${by+28}" font-size="16" fill="#fff" font-weight="700" ${MBM_FONT}>沖縄・先島</text>`;
        const isl=(lx,ly,w,h)=>{ const qx=bx+(lx-123)/6*bw, qy=by+(28-ly)/5*bh; return `<rect x="${F1(qx)}" y="${F1(qy)}" width="${w}" height="${h}" fill="#FFB45C"/><rect x="${F1(qx)}" y="${F1(qy+h)}" width="${w}" height="3" fill="${mbShade('#FFB45C',.72)}"/>`; };
        inset+=isl(127.7,26.9,14,10)+isl(127.9,26.5,14,14)+isl(127.7,26.25,12,10)+isl(125.25,24.85,18,14)+isl(124.15,24.45,18,14); }
      x=bx+(ct.lo-123)/6*bw+8; y=by+(28-ct.la)/5*bh+6; }
    pins.push({ x, y, ct }); });
  pins.sort((p,q)=>(!!p.ct.c)-(!!q.ct.c)||p.y-q.y); // 準備中を先に（下に）描く
  s+=inset+pins.map(p=>mbmPin(p.x,p.y,p.ct.n,!!p.ct.c,p.ct.c?`data-city="${p.ct.c}"`:'',C.cities.length<5,p.ct)).join('');
  return mbmWrap(W,H,s,C.name+'の地図'); }

// 地図の下のボタン（小さなピンが押しにくいとき用）
function mbmChips(reg,cty){ let it=[];
  if(cty) it=MBM_C[cty].cities.map(c=>`<button type="button" class="chip" data-city="${c.c}">${c.n}</button>`);
  else if(reg) it=MBM_REG.find(r=>r.id===reg).cs.filter(c=>MBM_C[c]).map(c=>`<button type="button" class="chip" data-cty="${c}">${MBM_C[c].name}<small>${MBM_C[c].cities.length}</small></button>`);
  else it=MBM_REG.map(r=>`<button type="button" class="chip" data-reg="${r.id}">${r.name}</button>`);
  return `<div class="chips">${it.join('')}</div>`; }
// ===== 街ブラ：世界の街を MB_CITIES に入れて、地図をつくりなおす =====
const MB_META={ tokyo:['jp',35.69,139.69,'Asia/Tokyo'], miyako:['jp',24.8,125.28,'Asia/Tokyo'], ny:['us',40.71,-74.0,'America/New_York'], london:['gb',51.5,-.12,'Europe/London'],
  singapore:['sg',1.29,103.85,'Asia/Singapore'], sapporo:['jp',43.06,141.35,'Asia/Tokyo'], tanegashima:['jp',30.6,130.98,'Asia/Tokyo'] };
MB_CITIES.forEach(C=>{ const m=MB_META[C.id]; if(m){ C.cc=m[0]; C.la=m[1]; C.lo=m[2]; C.tz=m[3]; } });
MB_WL.forEach(w=>{ const C={ id:w.id, name:w.name, area:w.area, cc:w.cc, la:w.la, lo:w.lo, tz:w.tz, d:w.d, views:[] };
  w.vs.forEach(([k,o,t,ds,pl,ad],i)=>{ const v=Object.assign({ k },o); C.views.push({ t, d:ds, pl, addr:ad, f:()=>mbGenView(C,v,i).replace(/<\/svg>$/,mbPlate(pl,ad)+'</svg>') }); });
  MB_CITIES.push(C); });
// 地図
const MBM_CN={ jp:'日本', cn:'中国', hk:'香港', mo:'マカオ', tw:'台湾', kr:'韓国', mn:'モンゴル', th:'タイ', vn:'ベトナム', kh:'カンボジア', la:'ラオス', mm:'ミャンマー', my:'マレーシア', sg:'シンガポール', id:'インドネシア', ph:'フィリピン', in:'インド', np:'ネパール', lk:'スリランカ', mv:'モルディブ', bt:'ブータン',
  ae:'アラブ首長国連邦', qa:'カタール', tr:'トルコ', jo:'ヨルダン', fr:'フランス', gb:'イギリス', ie:'アイルランド', it:'イタリア', es:'スペイン', pt:'ポルトガル', nl:'オランダ', be:'ベルギー', de:'ドイツ', at:'オーストリア', ch:'スイス', cz:'チェコ', hu:'ハンガリー', gr:'ギリシャ', hr:'クロアチア', ru:'ロシア', pl:'ポーランド', se:'スウェーデン', no:'ノルウェー', dk:'デンマーク', fi:'フィンランド', is:'アイスランド',
  us:'アメリカ', ca:'カナダ', mx:'メキシコ', cu:'キューバ', br:'ブラジル', ar:'アルゼンチン', pe:'ペルー', co:'コロンビア', cl:'チリ', bo:'ボリビア', ec:'エクアドル', eg:'エジプト', ma:'モロッコ', za:'南アフリカ', ke:'ケニア', tz:'タンザニア', zm:'ザンビア', au:'オーストラリア', nz:'ニュージーランド', fj:'フィジー' };
const MBM_RG={ asia:'jp cn hk mo tw kr mn th vn kh la mm my sg id ph in np lk mv bt', me:'ae qa tr jo', eu:'fr gb ie it es pt nl be de at ch cz hu gr hr ru pl se no dk fi is', na:'us ca mx cu', sa:'br ar pe co cl bo ec', af:'eg ma za ke tz zm', oc:'au nz fj' };
MBM_REG.length=0; [['asia','アジア',[60,152,-12,56]],['me','中東',[24,62,12,44]],['eu','ヨーロッパ',[-25,45,34,72]],['na','北アメリカ',[-170,-50,8,75]],['sa','南アメリカ',[-92,-30,-56,14]],['af','アフリカ',[-20,55,-36,37]],['oc','オセアニア',[110,180,-50,0]]]
  .forEach(([id,name,box])=>MBM_REG.push({ id, name, box, cs:MBM_RG[id].split(' ') }));
Object.keys(MBM_C).forEach(k=>delete MBM_C[k]);
const MBM_JPOFF={ '宮城・仙台':[12,6], '埼玉':[-10,-6], '千葉':[12,14], '神奈川・横浜':[-10,16], '愛知・名古屋':[4,20], '滋賀':[10,-6], '大阪':[-10,2], '和歌山':[-10,16], '福岡':[-10,-4], '大分':[10,10], '京都':[-4,-12], '東京':[12,2] };
MB_CITIES.forEach(C=>{ const cc=C.cc; if(!MBM_C[cc]) MBM_C[cc]={ name:MBM_CN[cc]||cc, cities:[] }; const o=MBM_JPOFF[C.name]||[]; MBM_C[cc].cities.push({ n:C.name.replace(/^北海道・/,'').replace(/^沖縄・/,'').replace(/・.*$/,'')||C.name, la:C.la, lo:C.lo, c:C.id, dx:o[0], dy:o[1] }); });
// 日本の地図：街のある都道府県を明るく
const MBM_JPHOT=new Set([1,4,11,12,13,14,23,25,26,27,30,34,40,44,46,47]);
const MB_STRIP=["tokyo-1", "miyako-1", "ny-1", "london-1", "singapore-1", "sapporo-1", "tanegashima-1", "hokkaido-1", "osaka-1", "aichi-1", "fukuoka-1", "okinawa-1", "shiga-1", "wakayama-1", "miyagi-1", "saitama-1", "chiba-1", "kanagawa-1", "hiroshima-1", "oita-1", "kyoto-1", "beijing-1", "shanghai-1", "guilin-1", "hongkong-1", "macau-1", "taipei-1", "seoul-1", "busan-1", "ulaanbaatar-1", "bangkok-1", "phuket-1", "hanoi-1", "hochiminh-1", "danang-1", "siemreap-1", "luangprabang-1", "yangon-1", "kualalumpur-1", "jakarta-1", "bali-2", "manila-1", "cebu-1", "delhi-1", "mumbai-1", "agra-1", "kathmandu-1", "colombo-1", "male-1", "thimphu-1", "dubai-1", "abudhabi-1", "doha-1", "istanbul-1", "cappadocia-1", "petra-1", "paris-1", "nice-1", "montstmichel-1", "edinburgh-1", "dublin-1", "rome-1", "venice-1", "florence-1", "milan-1", "barcelona-1", "madrid-1", "lisbon-1", "amsterdam-2", "brussels-1", "berlin-1", "munich-1", "vienna-1", "zurich-1", "zermatt-1", "prague-1", "budapest-1", "athens-1", "santorini-1", "dubrovnik-1", "moscow-1", "warsaw-1", "stockholm-1", "tromso-1", "copenhagen-1", "helsinki-1", "reykjavik-1", "washington-1", "sanfrancisco-1", "losangeles-1", "lasvegas-1", "chicago-1", "seattle-1", "honolulu-1", "miami-1", "orlando-1", "boston-1", "neworleans-1", "anchorage-1", "toronto-1", "vancouver-1", "montreal-1", "mexicocity-2", "cancun-1", "havana-1", "rio-1", "saopaulo-1", "buenosaires-1", "lima-1", "cusco-1", "bogota-1", "santiago-1", "easterisland-1", "uyuni-1", "galapagos-1", "cairo-1", "marrakech-2", "capetown-1", "nairobi-1", "zanzibar-1", "victoriafalls-1", "sydney-1", "melbourne-1", "goldcoast-1", "uluru-1", "auckland-1", "queenstown-1", "fiji-1"];
const MB_THUMB2={"tokyo-1":"mb-strip/tokyo-1.webp","miyako-1":"mb-strip/miyako-1.webp","ny-1":"mb-strip/ny-1.webp","london-1":"mb-strip/london-1.webp","singapore-1":"mb-strip/singapore-1.webp","sapporo-1":"mb-strip/sapporo-1.webp","tanegashima-1":"mb-strip/tanegashima-1.webp","hokkaido-1":"mb-strip/hokkaido-1.webp","osaka-1":"mb-strip/osaka-1.webp","aichi-1":"mb-strip/aichi-1.webp","fukuoka-1":"mb-strip/fukuoka-1.webp","okinawa-1":"mb-strip/okinawa-1.webp","shiga-1":"mb-strip/shiga-1.webp","wakayama-1":"mb-strip/wakayama-1.webp","miyagi-1":"mb-strip/miyagi-1.webp","saitama-1":"mb-strip/saitama-1.webp","chiba-1":"mb-strip/chiba-1.webp","kanagawa-1":"mb-strip/kanagawa-1.webp","hiroshima-1":"mb-strip/hiroshima-1.webp","oita-1":"mb-strip/oita-1.webp","kyoto-1":"mb-strip/kyoto-1.webp","beijing-1":"mb-strip/beijing-1.webp","shanghai-1":"mb-strip/shanghai-1.webp","guilin-1":"mb-strip/guilin-1.webp","hongkong-1":"mb-strip/hongkong-1.webp","macau-1":"mb-strip/macau-1.webp","taipei-1":"mb-strip/taipei-1.webp","seoul-1":"mb-strip/seoul-1.webp","busan-1":"mb-strip/busan-1.webp","ulaanbaatar-1":"mb-strip/ulaanbaatar-1.webp","bangkok-1":"mb-strip/bangkok-1.webp","phuket-1":"mb-strip/phuket-1.webp","hanoi-1":"mb-strip/hanoi-1.webp","hochiminh-1":"mb-strip/hochiminh-1.webp","danang-1":"mb-strip/danang-1.webp","siemreap-1":"mb-strip/siemreap-1.webp","luangprabang-1":"mb-strip/luangprabang-1.webp","yangon-1":"mb-strip/yangon-1.webp","kualalumpur-1":"mb-strip/kualalumpur-1.webp","jakarta-1":"mb-strip/jakarta-1.webp","bali-2":"mb-strip/bali-2.webp","manila-1":"mb-strip/manila-1.webp","cebu-1":"mb-strip/cebu-1.webp","delhi-1":"mb-strip/delhi-1.webp","mumbai-1":"mb-strip/mumbai-1.webp","agra-1":"mb-strip/agra-1.webp","kathmandu-1":"mb-strip/kathmandu-1.webp","colombo-1":"mb-strip/colombo-1.webp","male-1":"mb-strip/male-1.webp","thimphu-1":"mb-strip/thimphu-1.webp","dubai-1":"mb-strip/dubai-1.webp","abudhabi-1":"mb-strip/abudhabi-1.webp","doha-1":"mb-strip/doha-1.webp","istanbul-1":"mb-strip/istanbul-1.webp","cappadocia-1":"mb-strip/cappadocia-1.webp","petra-1":"mb-strip/petra-1.webp","paris-1":"mb-strip/paris-1.webp","nice-1":"mb-strip/nice-1.webp","montstmichel-1":"mb-strip/montstmichel-1.webp","edinburgh-1":"mb-strip/edinburgh-1.webp","dublin-1":"mb-strip/dublin-1.webp","rome-1":"mb-strip/rome-1.webp","venice-1":"mb-strip/venice-1.webp","florence-1":"mb-strip/florence-1.webp","milan-1":"mb-strip/milan-1.webp","barcelona-1":"mb-strip/barcelona-1.webp","madrid-1":"mb-strip/madrid-1.webp","lisbon-1":"mb-strip/lisbon-1.webp","amsterdam-2":"mb-strip/amsterdam-2.webp","brussels-1":"mb-strip/brussels-1.webp","berlin-1":"mb-strip/berlin-1.webp","munich-1":"mb-strip/munich-1.webp","vienna-1":"mb-strip/vienna-1.webp","zurich-1":"mb-strip/zurich-1.webp","zermatt-1":"mb-strip/zermatt-1.webp","prague-1":"mb-strip/prague-1.webp","budapest-1":"mb-strip/budapest-1.webp","athens-1":"mb-strip/athens-1.webp","santorini-1":"mb-strip/santorini-1.webp","dubrovnik-1":"mb-strip/dubrovnik-1.webp","moscow-1":"mb-strip/moscow-1.webp","warsaw-1":"mb-strip/warsaw-1.webp","stockholm-1":"mb-strip/stockholm-1.webp","tromso-1":"mb-strip/tromso-1.webp","copenhagen-1":"mb-strip/copenhagen-1.webp","helsinki-1":"mb-strip/helsinki-1.webp","reykjavik-1":"mb-strip/reykjavik-1.webp","washington-1":"mb-strip/washington-1.webp","sanfrancisco-1":"mb-strip/sanfrancisco-1.webp","losangeles-1":"mb-strip/losangeles-1.webp","lasvegas-1":"mb-strip/lasvegas-1.webp","chicago-1":"mb-strip/chicago-1.webp","seattle-1":"mb-strip/seattle-1.webp","honolulu-1":"mb-strip/honolulu-1.webp","miami-1":"mb-strip/miami-1.webp","orlando-1":"mb-strip/orlando-1.webp","boston-1":"mb-strip/boston-1.webp","neworleans-1":"mb-strip/neworleans-1.webp","anchorage-1":"mb-strip/anchorage-1.webp","toronto-1":"mb-strip/toronto-1.webp","vancouver-1":"mb-strip/vancouver-1.webp","montreal-1":"mb-strip/montreal-1.webp","mexicocity-2":"mb-strip/mexicocity-2.webp","cancun-1":"mb-strip/cancun-1.webp","havana-1":"mb-strip/havana-1.webp","rio-1":"mb-strip/rio-1.webp","saopaulo-1":"mb-strip/saopaulo-1.webp","buenosaires-1":"mb-strip/buenosaires-1.webp","lima-1":"mb-strip/lima-1.webp","cusco-1":"mb-strip/cusco-1.webp","bogota-1":"mb-strip/bogota-1.webp","santiago-1":"mb-strip/santiago-1.webp","easterisland-1":"mb-strip/easterisland-1.webp","uyuni-1":"mb-strip/uyuni-1.webp","galapagos-1":"mb-strip/galapagos-1.webp","cairo-1":"mb-strip/cairo-1.webp","marrakech-2":"mb-strip/marrakech-2.webp","capetown-1":"mb-strip/capetown-1.webp","nairobi-1":"mb-strip/nairobi-1.webp","zanzibar-1":"mb-strip/zanzibar-1.webp","victoriafalls-1":"mb-strip/victoriafalls-1.webp","sydney-1":"mb-strip/sydney-1.webp","melbourne-1":"mb-strip/melbourne-1.webp","goldcoast-1":"mb-strip/goldcoast-1.webp","uluru-1":"mb-strip/uluru-1.webp","auckland-1":"mb-strip/auckland-1.webp","queenstown-1":"mb-strip/queenstown-1.webp","fiji-1":"mb-strip/fiji-1.webp"};
// LIFE BOOK大学（月の裏側）の絵：Life Home の街の帯にいつも1つ流す（MITSUさん 11-17）
const MB_UNIV={ thumb:"mb-univ/thumb.webp", full:"mb-univ/full.webp" };
// ===== 街ブラ：ゲームの画面（Life Home の街の帯 ＋ 🟡街ブラの画面 ＋ 観光アルバム） =====
const MBX_KEY='hitotsu.machiAlbum';
const MBX_CSS=`
.mbx-strip{ margin:12px -6px 2px; padding:12px 0 8px; border-radius:22px; background:linear-gradient(180deg,#FFE9A8,#FFF6DA); overflow:hidden; text-align:center; }
.mbx-strip .mbx-st{ margin:0 0 4px; padding-inline:14px; font-weight:700; font-size:clamp(13px,3.6vw,16px); letter-spacing:.08em; color:#22304D; font-family:inherit; }
.mbx-tile{ margin:0 0 14px; --tc:#F2C94C; }
.mbx-tg{ display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1.3fr); gap:14px; align-items:start; }
@media (max-width:640px){ .mbx-tg{ grid-template-columns:1fr; } }
.mbx-tg small{ display:block; font-size:12px; color:var(--muted,#857A8A); font-weight:700; margin-bottom:4px; }
.mbx-today{ border:0; border-radius:16px; background:linear-gradient(180deg,#FFE9A8,#FFF6DA); padding:10px 10px 12px; text-align:center; font:inherit; color:#22304D; cursor:pointer; display:flex; flex-direction:column; align-items:center; gap:2px; min-width:0; }
.mbx-today small{ color:#B07A1E; }
.mbx-today img{ width:100%; max-width:260px; height:auto; aspect-ratio:320/220; animation:mbxFloat 5s ease-in-out infinite; }
.mbx-today b{ font-size:16px; } .mbx-today span{ font-size:12px; color:#5D6B85; }
.mbx-today .mbx-ltime{ margin:4px 0 0; color:#fff; font-size:12px; }
.mbx-recent{ min-width:0; }
.mbx-rg{ display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px; }
.mbx-ra{ background:#fff; border-radius:8px; padding:5px; box-shadow:0 2px 8px rgba(0,0,0,.12); border:0; font:inherit; color:#3B3240; font-size:11px; line-height:1.4; cursor:pointer; text-align:left; min-width:0; }
.mbx-ra .mb-scene{ display:block; width:100%; height:auto; border-radius:4px; } .mbx-ra b{ display:block; margin-top:3px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.mbx-recent .mbx-empty{ font-size:13px; background:var(--bg,#FFF7F9); border:1px dashed var(--line,#F3DCE3); border-radius:12px; padding:14px; }
.mbx-tf{ display:flex; flex-wrap:wrap; gap:8px; margin-top:12px; }
.mbx-today:focus-visible,.mbx-ra:focus-visible{ outline:3px solid #3B3240; outline-offset:2px; }
.mbx-strip .mbx-sn{ margin:-2px 0 6px; padding-inline:14px; font-size:12px; color:#B07A1E; font-weight:500; }
.mbx-view{ overflow:hidden; }
.mbx-track{ display:flex; width:max-content; animation:mbxRun 300s linear infinite; }
.mbx-track:hover{ animation-play-state:paused; }
@keyframes mbxRun{ from{ transform:translateX(0) } to{ transform:translateX(-50%) } }
.mbx-isle{ margin:0; flex:none; width:clamp(130px,30vw,190px); text-align:center; position:relative; border:0; background:none; padding:0; font:inherit; color:inherit; cursor:pointer; }
.mbx-isle img{ display:block; width:100%; height:auto; aspect-ratio:320/220; animation:mbxFloat 5s ease-in-out infinite; }
.mbx-isle:nth-child(3n+1) img{ animation-delay:-1.6s; } .mbx-isle:nth-child(3n+2) img{ animation-delay:-3.1s; }
@keyframes mbxFloat{ 0%,100%{ transform:translateY(0); } 50%{ transform:translateY(-7px); } }
.mbx-isle .mbx-fc{ display:inline-grid; justify-items:center; max-width:94%; margin-top:-14px; position:relative; padding:3px 10px 2px; border-radius:12px; background:#fff; box-shadow:0 3px 0 #F2DDA0; font-size:10.5px; line-height:1.45; color:#22304D; }
.mbx-isle .mbx-fc b,.mbx-isle .mbx-fc span{ display:block; max-width:100%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.mbx-isle .mbx-fc b{ font-size:12px; } .mbx-isle .mbx-fc span{ color:#5D6B85; }
.mbx-go{ margin-top:6px; }
.mbx-pbtn{ border:0; background:#FF8FAB; color:#fff; font:700 15px/1.4 inherit; font-family:inherit; padding:9px 18px; border-radius:999px; cursor:pointer; box-shadow:0 3px 0 #F06D90; }
.mbx-pbtn.mbx-sub2{ background:#FFE6EE; color:#E0557C; box-shadow:none; border:1px solid #FF8FAB; }
.mbx-pbtn:focus-visible,.mbx-isle:focus-visible{ outline:3px solid #3B3240; outline-offset:2px; }
.mbx{ position:fixed; inset:0; z-index:9000; background:#FFF7F9; color:#3B3240; overflow:auto; -webkit-overflow-scrolling:touch; font-size:15px; line-height:1.8;
  padding:max(12px,env(safe-area-inset-top,0px)) max(16px,env(safe-area-inset-right,0px)) max(40px,env(safe-area-inset-bottom,0px)) max(16px,env(safe-area-inset-left,0px)); }
.mbx-wrap{ max-width:880px; margin:0 auto; display:flex; flex-direction:column; gap:14px; }
.mbx-top{ display:flex; align-items:center; justify-content:space-between; gap:8px; position:sticky; top:-12px; z-index:3; background:#FFF7F9; padding:6px 0; }
.mbx-top b{ font-size:20px; }
.mbx h1,.mbx h2{ font-family:inherit; font-weight:700; margin:0; line-height:1.4; } .mbx h1{ font-size:21px; } .mbx h2{ font-size:18px; }
.mbx-sub{ color:#857A8A; font-size:13px; margin:0; }
.mbx-credit{ margin:4px 0 0; font-size:10px; line-height:1.4; color:#A99CAB; }
.mbx-panel{ scroll-margin-top:64px; background:#fff; border:1px solid #F3DCE3; border-radius:18px; padding:14px; display:flex; flex-direction:column; gap:12px; }
.mbx-row{ display:flex; align-items:flex-start; justify-content:space-between; gap:8px; flex-wrap:wrap; }
.mbx-crumbs{ display:flex; flex-wrap:wrap; gap:6px; align-items:center; font-size:14px; }
.mbx-crumbs button{ border:0; background:#FFE6EE; color:#E0557C; font:700 14px inherit; font-family:inherit; padding:4px 12px; border-radius:999px; cursor:pointer; }
.mbx-crumbs span{ color:#857A8A; }
.mbx-map{ border-radius:18px; overflow:hidden; }
.mbx .mbm{ display:block; width:100%; height:auto; }
.mbx .mbm .mbm-reg, .mbx .mbm .mbm-pin{ cursor:pointer; }
.mbx .mbm .mbm-reg.ok .mbm-chip, .mbx .mbm .mbm-pin .mbm-bob{ animation:mbxPin 1.8s ease-in-out infinite; transform-box:fill-box; }
.mbx .mbm .mbm-reg:hover rect:first-child, .mbx .mbm .mbm-reg:focus rect:first-child{ opacity:.18; }
.mbx .mbm .mbm-reg:focus, .mbx .mbm .mbm-pin:focus{ outline:none; } .mbx .mbm .mbm-pin:focus-visible rect, .mbx .mbm .mbm-reg:focus-visible .mbm-chip{ stroke:#3B3240; stroke-width:3; }
@keyframes mbxPin{ 0%,100%{ transform:translateY(0) } 50%{ transform:translateY(-4px) } }
.mbx .chips{ display:flex; flex-wrap:wrap; gap:8px; padding:12px 4px 2px; }
.mbx .chips .chip{ font:inherit; font-size:14px; font-weight:700; border:2px solid #FFC2D1; background:#FFF5F8; color:#D9467A; border-radius:999px; padding:6px 12px; cursor:pointer; line-height:1.5; }
.mbx .chips .chip small{ margin-left:6px; background:#FF8FAB; color:#fff; border-radius:999px; padding:0 7px; font-size:11px; }
.mbx .chips .chip:hover,.mbx .chips .chip:focus-visible{ background:#FF8FAB; color:#fff; }
.mbx-legend{ font-size:12px; color:#857A8A; margin:0; }
.mbx-ltime{ display:inline-block; margin-left:8px; font-size:13px; font-weight:700; color:#fff; background:#FF8FAB; border-radius:999px; padding:2px 10px; vertical-align:middle; white-space:nowrap; }
.mbx-photos{ display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:12px; }
@media (max-width:640px){ .mbx-photos{ grid-template-columns:1fr; } }
.mbx-pc{ position:relative; background:#fff; border-radius:10px; padding:8px 8px 6px; box-shadow:0 4px 14px rgba(240,109,144,.25); cursor:pointer; border:0; text-align:left; font:inherit; color:#3B3240; transform:rotate(var(--rot,0deg)); transition:transform .25s; animation:mbxIn .6s cubic-bezier(.2,1.4,.4,1) both; animation-delay:var(--dl,0s); }
.mbx-pc:hover{ transform:rotate(0) scale(1.03); }
.mbx-pc .mb-scene{ display:block; width:100%; height:auto; border-radius:6px; background:#DFF1FB; }
.mbx-pc .mbx-cap{ display:block; font-weight:700; font-size:14px; margin-top:4px; } .mbx-pc .mbx-ad{ display:block; font-size:11px; color:#857A8A; line-height:1.4; }
.mbx-new{ position:absolute; top:-8px; right:-6px; background:#FF8FAB; color:#fff; font-size:11px; font-weight:700; padding:2px 8px; border-radius:999px; animation:mbxPop 1.4s ease-in-out infinite; }
@keyframes mbxIn{ from{ opacity:0; transform:translateY(16px) scale(.9) rotate(0); } }
@keyframes mbxPop{ 0%,100%{ transform:scale(1) } 50%{ transform:scale(1.12) } }
.mbx-btns{ display:flex; gap:8px; flex-wrap:wrap; }
.mbx-modal{ position:fixed; inset:0; background:rgba(40,25,40,.6); display:flex; align-items:center; justify-content:center; z-index:9100; color:#3B3240; font-size:15px; line-height:1.8;
  padding:max(12px,env(safe-area-inset-top,0px)) max(12px,env(safe-area-inset-right,0px)) max(12px,env(safe-area-inset-bottom,0px)) max(12px,env(safe-area-inset-left,0px)); }
.mbx-mbox{ background:#fff; border-radius:18px; width:min(960px,100%); max-height:100%; overflow:auto; padding:12px; display:flex; flex-direction:column; gap:10px; animation:mbxM .35s cubic-bezier(.2,1.3,.4,1); position:relative; }
.mbx-mbox h2{ font-family:inherit; font-weight:700; font-size:18px; margin:0; line-height:1.4; }
.mbx-desc{ margin:0; }
@keyframes mbxM{ from{ transform:scale(.6); opacity:0 } }
.mbx-stage{ border-radius:14px; overflow:auto; background:#DFF1FB; -webkit-overflow-scrolling:touch; }
.mbx-stage .mb-scene{ display:block; width:100%; height:auto; }
.mbx-stage.big .mb-scene{ width:200%; max-width:none; }
.mbx-x{ position:absolute; top:8px; right:8px; border:0; background:#FFE6EE; color:#3B3240; width:36px; height:36px; border-radius:50%; font-size:18px; cursor:pointer; z-index:2; }
.mbx-flash{ position:fixed; inset:0; background:#fff; pointer-events:none; opacity:0; z-index:9200; }
.mbx-flash.on{ animation:mbxFl .5s ease-out; } @keyframes mbxFl{ 0%{ opacity:.95 } 100%{ opacity:0 } }
.mbx-toast{ white-space:nowrap; position:fixed; left:50%; bottom:calc(24px + env(safe-area-inset-bottom,0px)); transform:translateX(-50%); background:#3B3240; color:#fff; padding:10px 18px; border-radius:999px; font-weight:700; z-index:9300; animation:mbxT .3s ease-out; }
@keyframes mbxT{ from{ transform:translate(-50%,20px); opacity:0 } }
.mbx-album{ display:grid; grid-template-columns:repeat(auto-fill,minmax(150px,1fr)); gap:10px; }
.mbx-ap{ background:#fff; border-radius:8px; padding:6px; box-shadow:0 2px 8px rgba(0,0,0,.12); color:#3B3240; font-size:12px; line-height:1.4; border:0; text-align:left; font-family:inherit; cursor:pointer; }
.mbx-ap .mb-scene{ display:block; width:100%; height:auto; border-radius:4px; } .mbx-ap b{ display:block; font-size:12px; margin-top:4px; }
.mbx-frozen *{ animation-play-state:paused!important; }
.mbx-empty{ grid-column:1/-1; color:#857A8A; font-size:14px; margin:0; }
.mbx-flip .mb-isl{ transform:scaleX(-1); transform-origin:500px 0; }
.mbx [hidden]{ display:none!important; }
.mb-scene .mb-rotor{ transform-box:fill-box; transform-origin:center; animation:mbRotor .25s linear infinite; }
.mb-scene .mb-blink{ animation:mbBlink 1.4s steps(2) infinite; }
.mb-scene .mb-star{ animation:mbTw 3s ease-in-out infinite; }
.mb-scene .mb-snow{ animation:mbSnow 8s linear infinite; }
.mb-scene .mb-cl{ animation:mbCloud 30s ease-in-out infinite alternate; }
.mb-scene .mb-cl:nth-of-type(2n){ animation-duration:38s; animation-delay:-11s; }
.mb-scene .mb-glow{ transform-box:fill-box; transform-origin:center; animation:mbGlow 4.5s ease-in-out infinite; }
.mb-scene .mb-flame{ animation:mbFlame .18s ease-in-out infinite alternate; transform-box:fill-box; transform-origin:top center; }
.mb-scene .mb-wave{ animation:mbWave 2.6s ease-in-out infinite; }
.mb-scene .mb-step{ animation:mbStep .5s ease-in-out infinite; }
.mb-scene .mb-bobi{ animation:mbBobi 2.4s ease-in-out infinite; }
.mb-scene .mb-hover{ animation:mbHover 1.6s ease-in-out infinite; }
.mb-scene .mb-rotor2{ transform-box:fill-box; transform-origin:center; animation:mbRotor2 .2s linear infinite; }
.mb-scene .mb-ripple{ animation:mbRipple 3.2s ease-in-out infinite; }
.mb-scene .mb-burner{ transform-box:fill-box; transform-origin:bottom center; animation:mbBurner 3s ease-in-out infinite; }
.mb-scene .mb-shake{ animation:mbShake .12s linear infinite; }
.mb-scene .mb-wake{ animation:mbWake 1.2s ease-in-out infinite; }
.mb-scene .mb-puff{ transform-box:fill-box; transform-origin:center; animation:mbPuff 4s ease-out infinite; }
.mb-scene .mb-fount{ animation:mbWake 1s ease-in-out infinite; }
.mb-scene .mb-aur{ animation:mbAur 6s ease-in-out infinite alternate; }
@keyframes mbRotor{ 0%{ transform:scaleX(1) } 50%{ transform:scaleX(.15) } 100%{ transform:scaleX(1) } }
@keyframes mbBlink{ 0%{ opacity:1 } 100%{ opacity:.15 } }
@keyframes mbTw{ 0%,100%{ opacity:1 } 50%{ opacity:.2 } }
@keyframes mbSnow{ from{ transform:translate(0,-60px) } to{ transform:translate(-30px,140px) } }
@keyframes mbCloud{ from{ transform:translateX(-24px) } to{ transform:translateX(30px) } }
@keyframes mbGlow{ 0%,100%{ opacity:.18; transform:scale(1) } 50%{ opacity:.42; transform:scale(1.12) } }
@keyframes mbFlame{ from{ transform:scaleY(.85) } to{ transform:scaleY(1.15) } }
@keyframes mbWave{ 0%,100%{ transform:translate(0,0); opacity:.85 } 50%{ transform:translate(6px,3px); opacity:.4 } }
@keyframes mbStep{ 0%,100%{ transform:translateY(0) } 50%{ transform:translateY(-1.4px) } }
@keyframes mbBobi{ 0%,100%{ transform:translateY(0) rotate(0) } 30%{ transform:translateY(-1.6px) rotate(-.6deg) } 70%{ transform:translateY(.8px) rotate(.5deg) } }
@keyframes mbHover{ 0%,100%{ transform:translateY(0) } 50%{ transform:translateY(-4px) } }
@keyframes mbRotor2{ from{ transform:rotate(0) } to{ transform:rotate(360deg) } }
@keyframes mbRipple{ 0%,100%{ opacity:.15; transform:translateX(0) } 50%{ opacity:.8; transform:translateX(4px) } }
@keyframes mbBurner{ 0%,70%,100%{ opacity:0; transform:scaleY(.3) } 78%,92%{ opacity:1; transform:scaleY(1) } }
@keyframes mbShake{ 0%{ transform:translate(0,0) } 25%{ transform:translate(.6px,-.3px) } 50%{ transform:translate(-.5px,.4px) } 75%{ transform:translate(.4px,.3px) } }
@keyframes mbWake{ 0%,100%{ opacity:.85 } 50%{ opacity:.4 } }
@keyframes mbPuff{ 0%{ transform:translate(0,0) scale(.4); opacity:.9 } 100%{ transform:translate(30px,-90px) scale(2.2); opacity:0 } }
@keyframes mbAur{ 0%{ opacity:.35; transform:translateX(-20px) } 100%{ opacity:.8; transform:translateX(20px) } }
@media (prefers-reduced-motion:reduce){ .mb-scene *, .mbx-track, .mbx-isle img{ animation:none!important; } }
`;
function mbxCss(){ if(document.getElementById('mbxCss')) return; const s=document.createElement('style'); s.id='mbxCss'; s.textContent=MBX_CSS; document.head.appendChild(s); }
const mbxCI=id=>MB_CITIES.findIndex(c=>c.id===id);
const mbxV=(ci,vi)=>MB_CITIES[ci]&&MB_CITIES[ci].views[vi];
const MBX_TODJ={ morning:'朝', day:'昼', evening:'夕方', night:'夜' };
const mbxLt=ci=>mbLocal(MB_CITIES[ci].tz||'Asia/Tokyo');
const mbxLtxt=ci=>{ const L=mbxLt(ci); return `🕐 現地 ${L.hm}（${MBX_TODJ[L.tod]}）`; };
// 本物の地図から描いた街の写真（日本 v178.16）。mb-photo/{id}-{番号}.webp を、見る時だけ読む
const MB_PHOTO=new Set(["aichi-1", "aichi-2", "aichi-3", "chiba-1", "chiba-2", "chiba-3", "fukuoka-1", "fukuoka-2", "fukuoka-3", "hiroshima-1", "hiroshima-2", "hiroshima-3", "hokkaido-1", "hokkaido-2", "hokkaido-3", "kanagawa-1", "kanagawa-2", "kanagawa-3", "kyoto-1", "kyoto-2", "kyoto-3", "miyagi-1", "miyagi-2", "miyagi-3", "miyako-1", "miyako-2", "miyako-3", "oita-1", "oita-2", "oita-3", "okinawa-1", "okinawa-2", "okinawa-3", "osaka-1", "osaka-2", "osaka-3", "saitama-1", "saitama-2", "saitama-3", "sapporo-1", "sapporo-2", "sapporo-3", "shiga-1", "shiga-2", "shiga-3", "tanegashima-1", "tanegashima-2", "tanegashima-3", "tokyo-1", "tokyo-2", "tokyo-3", "wakayama-1", "wakayama-2", "wakayama-3", "abudhabi-1", "abudhabi-2", "abudhabi-3", "agra-1", "agra-2", "agra-3", "amsterdam-1", "amsterdam-2", "amsterdam-3", "anchorage-1", "anchorage-2", "anchorage-3", "athens-1", "athens-2", "athens-3", "auckland-1", "auckland-2", "auckland-3", "bali-1", "bali-2", "bali-3", "bangkok-1", "bangkok-2", "bangkok-3", "barcelona-1", "barcelona-2", "barcelona-3", "beijing-1", "beijing-2", "beijing-3", "berlin-1", "berlin-2", "berlin-3", "bogota-1", "bogota-2", "bogota-3", "boston-1", "boston-2", "boston-3", "brussels-1", "brussels-2", "brussels-3", "budapest-1", "budapest-2", "budapest-3", "buenosaires-1", "buenosaires-2", "buenosaires-3", "busan-1", "busan-2", "busan-3", "cairo-1", "cairo-2", "cairo-3", "cancun-1", "cancun-2", "cancun-3", "capetown-1", "capetown-2", "capetown-3", "cappadocia-1", "cappadocia-2", "cappadocia-3", "cebu-1", "cebu-2", "cebu-3", "chicago-1", "chicago-2", "chicago-3", "colombo-1", "colombo-2", "colombo-3", "copenhagen-1", "copenhagen-2", "copenhagen-3", "cusco-1", "cusco-2", "cusco-3", "danang-1", "danang-2", "danang-3", "delhi-1", "delhi-2", "delhi-3", "doha-1", "doha-2", "doha-3", "dubai-1", "dubai-2", "dubai-3", "dublin-1", "dublin-2", "dublin-3", "dubrovnik-1", "dubrovnik-2", "dubrovnik-3", "easterisland-1", "easterisland-2", "easterisland-3", "edinburgh-1", "edinburgh-2", "edinburgh-3", "fiji-1", "fiji-2", "fiji-3", "florence-1", "florence-2", "florence-3", "galapagos-1", "galapagos-2", "galapagos-3", "goldcoast-1", "goldcoast-2", "goldcoast-3", "guilin-1", "guilin-2", "guilin-3", "hanoi-1", "hanoi-2", "hanoi-3", "havana-1", "havana-2", "havana-3", "helsinki-1", "helsinki-2", "helsinki-3", "hochiminh-1", "hochiminh-2", "hochiminh-3", "hongkong-1", "hongkong-2", "hongkong-3", "honolulu-1", "honolulu-2", "honolulu-3", "istanbul-1", "istanbul-2", "istanbul-3", "jakarta-1", "jakarta-2", "jakarta-3", "kathmandu-1", "kathmandu-2", "kathmandu-3", "kualalumpur-1", "kualalumpur-2", "kualalumpur-3", "lasvegas-1", "lasvegas-2", "lasvegas-3", "lima-1", "lima-2", "lima-3", "lisbon-1", "lisbon-2", "lisbon-3", "london-1", "london-2", "london-3", "losangeles-1", "losangeles-2", "losangeles-3", "luangprabang-1", "luangprabang-2", "luangprabang-3", "macau-1", "macau-2", "macau-3", "madrid-1", "madrid-2", "madrid-3", "male-1", "male-2", "male-3", "manila-1", "manila-2", "manila-3", "marrakech-1", "marrakech-2", "marrakech-3", "melbourne-1", "melbourne-2", "melbourne-3", "mexicocity-1", "mexicocity-2", "mexicocity-3", "miami-1", "miami-2", "miami-3", "milan-1", "milan-2", "milan-3", "montreal-1", "montreal-2", "montreal-3", "montstmichel-1", "montstmichel-2", "montstmichel-3", "moscow-1", "moscow-2", "moscow-3", "mumbai-1", "mumbai-2", "mumbai-3", "munich-1", "munich-2", "munich-3", "nairobi-1", "nairobi-2", "nairobi-3", "neworleans-1", "neworleans-2", "neworleans-3", "nice-1", "nice-2", "nice-3", "ny-1", "ny-2", "ny-3", "orlando-1", "orlando-2", "orlando-3", "paris-1", "paris-2", "paris-3", "petra-1", "petra-2", "petra-3", "phuket-1", "phuket-2", "phuket-3", "prague-1", "prague-2", "prague-3", "queenstown-1", "queenstown-2", "queenstown-3", "reykjavik-1", "reykjavik-2", "reykjavik-3", "rio-1", "rio-2", "rio-3", "rome-1", "rome-2", "rome-3", "sanfrancisco-1", "sanfrancisco-2", "sanfrancisco-3", "santiago-1", "santiago-2", "santiago-3", "santorini-1", "santorini-2", "santorini-3", "saopaulo-1", "saopaulo-2", "saopaulo-3", "seattle-1", "seattle-2", "seattle-3", "seoul-1", "seoul-2", "seoul-3", "shanghai-1", "shanghai-2", "shanghai-3", "siemreap-1", "siemreap-2", "siemreap-3", "singapore-1", "singapore-2", "singapore-3", "stockholm-1", "stockholm-2", "stockholm-3", "sydney-1", "sydney-2", "sydney-3", "taipei-1", "taipei-2", "taipei-3", "thimphu-1", "thimphu-2", "thimphu-3", "toronto-1", "toronto-2", "toronto-3", "tromso-1", "tromso-2", "tromso-3", "ulaanbaatar-1", "ulaanbaatar-2", "ulaanbaatar-3", "uluru-1", "uluru-2", "uluru-3", "uyuni-1", "uyuni-2", "uyuni-3", "vancouver-1", "vancouver-2", "vancouver-3", "venice-1", "venice-2", "venice-3", "victoriafalls-1", "victoriafalls-2", "victoriafalls-3", "vienna-1", "vienna-2", "vienna-3", "warsaw-1", "warsaw-2", "warsaw-3", "washington-1", "washington-2", "washington-3", "yangon-1", "yangon-2", "yangon-3", "zanzibar-1", "zanzibar-2", "zanzibar-3", "zermatt-1", "zermatt-2", "zermatt-3", "zurich-1", "zurich-2", "zurich-3"]);
function mbxCred(ci){ const C=MB_CITIES[ci]; return C&&C.cc==='jp'?'地図データ：国土地理院・© OpenStreetMap contributors':'地図データ：© OpenStreetMap contributors・© OpenMapTiles'; }
function mbxPhoto(ci,vi){ const C=MB_CITIES[ci]; const k=C&&(C.id+'-'+(vi+1)); return k&&MB_PHOTO.has(k)?k:''; }
function mbxDraw(ci,vi,tod,seed){ const pk=mbxPhoto(ci,vi); if(pk) return `<img class="mb-scene mb-photo" src="mb-photo/${pk}.webp" alt="" loading="lazy" decoding="async" width="900" style="background:#CFEAF8">`; MB_TOD=tod||mbxLt(ci).tod; mbRVSeed(seed); try{ return mbxV(ci,vi).f(); }catch(e){ try{ console.warn('[街ブラ]',e); }catch(_){} return ''; } finally{ MB_TOD=null; mbRVSeed(); } }
function mbxGet(){ try{ if(typeof store!=='undefined'&&store.get){ const a=store.get(MBX_KEY,[]); return Array.isArray(a)?a:[]; } const a=JSON.parse(localStorage.getItem(MBX_KEY)||'[]'); return Array.isArray(a)?a:[]; }catch(e){ return []; } }
function mbxSet(a){ try{ if(typeof store!=='undefined'&&store.set) store.set(MBX_KEY,a); else localStorage.setItem(MBX_KEY,JSON.stringify(a)); }catch(e){} }
function mbxToast(t){ const d=document.createElement('div'); d.className='mbx-toast'; d.textContent=t; document.body.appendChild(d); setTimeout(()=>d.remove(),2200); }
function mbxFreeze(el,t){ const s=el.querySelector('svg'); if(!s) return; el.classList.add('mbx-frozen'); try{ s.pauseAnimations(); s.setCurrentTime(t); }catch(e){} }
const mbxToday=()=>{ const d=new Date(); return `${d.getFullYear()}.${d.getMonth()+1}.${d.getDate()}`; };
let mbxEl=null, mbxLv={ reg:null, cty:null }, mbxCur=-1, mbxTimer=0;
// 大きな写真（街の写真・Life Home の帯・アルバムから開く）
function mbxModal(c,v,saved){ const vv=mbxV(c,v); if(!vv) return; mbxCss(); const tod=saved?(saved.tod||'day'):mbxLt(c).tod; let flip=saved?!!saved.f:false, big=false, rs=0;
  const m=document.createElement('div'); m.className='mbx-modal';
  m.innerHTML=`<div class="mbx-mbox" role="dialog" aria-modal="true" aria-label="${vv.pl}"><button class="mbx-x" type="button" aria-label="戻る">← 戻る</button><div class="mbx-stage${flip?' mbx-flip':''}">${mbxDraw(c,v,tod,saved?saved.s:(rs=(Math.random()*1e9)|0))}</div><div class="mbx-row"><div><h2>${vv.t}${saved||mbxPhoto(c,v)?'':`<span class="mbx-ltime" data-mbxlt="${c}">${mbxLtxt(c)}</span>`}</h2><p class="mbx-sub">📍 ${vv.addr}</p>${mbxPhoto(c,v)?`<p class="mbx-credit">${mbxCred(c)}</p>`:''}</div><div class="mbx-btns">${saved?'<button class="mbx-pbtn" type="button" data-lbshare=".mbx-mbox">📤 SNS にシェア</button>':(mbxPhoto(c,v)?'':'<button class="mbx-pbtn mbx-sub2" type="button" data-a="flip">🔄 角度をかえる</button>')+'<button class="mbx-pbtn mbx-sub2" type="button" data-a="zoom">🔍 大きく</button><button class="mbx-pbtn" type="button" data-a="shot">📸 写真をとる</button>'}</div></div><p class="mbx-desc">${saved?`${saved.d} にとった写真`:vv.d}</p></div>`;
  document.body.appendChild(m); const st=m.querySelector('.mbx-stage'); if(saved) mbxFreeze(st,saved.t);
  m.querySelector('.mbx-x').focus();
  m.addEventListener('click',e=>{ if(e.target===m||e.target.closest('.mbx-x')){ m.remove(); return; } const b=e.target.closest('[data-a]'); if(!b) return; const a=b.dataset.a;
    if(a==='flip'){ flip=!flip; st.classList.toggle('mbx-flip',flip); }
    if(a==='zoom'){ big=!big; st.classList.toggle('big',big); b.textContent=big?'🔍 もどす':'🔍 大きく'; if(big) st.scrollLeft=(st.scrollWidth-st.clientWidth)/2; }
    if(a==='shot'){ const s=st.querySelector('svg'); const t=s&&s.getCurrentTime?s.getCurrentTime():0; let f=document.querySelector('.mbx-flash'); if(!f){ f=document.createElement('div'); f.className='mbx-flash'; document.body.appendChild(f); } f.classList.remove('on'); void f.offsetWidth; f.classList.add('on');
      const al=mbxGet(); al.unshift({ c:MB_CITIES[c].id, v, t:+t.toFixed(2), f:flip?1:0, d:mbxToday(), tod, s:rs }); mbxSet(al.slice(0,30)); mbxAlbum(); mbxTileRefresh();mbxToast('📒 アルバムに保存しました'); } }); }
// 🟡街ブラの画面
function mbxQ(s){ return mbxEl&&mbxEl.querySelector(s); }
function mbxMap(){ const R=mbxLv.reg&&MBM_REG.find(r=>r.id===mbxLv.reg), C=mbxLv.cty&&MBM_C[mbxLv.cty];
  let cr=`<button type="button" data-go="w">🌏 世界</button>`; if(R) cr+=`<span>›</span><button type="button" data-go="r">${R.name}</button>`; if(C) cr+=`<span>›</span><button type="button" data-go="c">${C.name}</button>`;
  mbxQ('.mbx-crumbs').innerHTML=cr; mbxQ('.mbx-map').innerHTML=(C?mbmCountry(mbxLv.cty):R?mbmRegion(mbxLv.reg):mbmWorld())+mbmChips(mbxLv.reg,mbxLv.cty); }
function mbxMapAct(t){ const g=t.closest('[data-reg],[data-cty],[data-city]'); if(!g) return; if(g.dataset.city){ mbxCity(mbxCI(g.dataset.city)); return; }
  if(g.dataset.reg){ mbxLv.reg=g.dataset.reg; mbxLv.cty=null; mbxMap(); } else if(g.dataset.cty){ if(!mbmHasCity(g.dataset.cty)) return; mbxLv.cty=g.dataset.cty; mbxMap(); } }
function mbxCity(ci){ if(ci<0) return; mbxCur=ci; const C=MB_CITIES[ci]; mbxQ('.mbx-cname').textContent=C.name; mbxQ('.mbx-carea').textContent=C.area; mbxQ('.mbx-ctime').textContent=mbxLtxt(ci); mbxQ('.mbx-city').hidden=false;
  mbxQ('.mbx-photos').innerHTML=C.views.map((v,i)=>`<button class="mbx-pc" type="button" data-v="${i}" style="--rot:${[-2,1.5,-1][i]}deg;--dl:${i*.12}s"><span class="mbx-new">NEW</span>${mbxDraw(ci,i)}<span class="mbx-cap">${v.t}</span><span class="mbx-ad">${v.addr}</span></button>`).join('');
  { const cr=mbxQ('.mbx-ccred'); if(cr) cr.textContent=C.views.some((v,i)=>mbxPhoto(ci,i))?mbxCred(ci):''; }
  mbxQ('.mbx-city').scrollIntoView({ behavior:'smooth' }); }
function mbxAlbum(){ if(!mbxEl) return; const al=mbxGet(); const list=al.map((a,i)=>({ a, i, ci:mbxCI(a.c) })).filter(x=>x.ci>=0&&mbxV(x.ci,x.a.v)).slice(0,12); const box=mbxQ('.mbx-album');
  if(!list.length){ box.innerHTML='<p class="mbx-empty">まだ写真がありません。街の写真を開いて「📸 写真をとる」を押してみてね。</p>'; return; }
  box.innerHTML=list.map(x=>{ const v=mbxV(x.ci,x.a.v); return `<button class="mbx-ap" type="button" data-i="${x.i}"><span class="${x.a.f?'mbx-flip':''}" style="display:block">${mbxDraw(x.ci,x.a.v,x.a.tod||'day',x.a.s)}</span><b>${v.pl}</b>${x.a.d}</button>`; }).join('');
  box.querySelectorAll('.mbx-ap').forEach(el=>mbxFreeze(el,al[+el.dataset.i].t)); }
function mbxGo(id){ const ci=mbxCI(id); if(ci<0) return; const C=MB_CITIES[ci]; const cc=C.cc; if(cc&&MBM_C[cc]){ mbxLv={ reg:(MBM_REG.find(r=>r.cs.includes(cc))||{}).id||null, cty:cc }; mbxMap(); } mbxCity(ci); }
function mbxClose(){ if(!mbxEl) return; mbxEl.remove(); mbxEl=null; document.documentElement.style.overflow=''; clearInterval(mbxTimer); document.querySelectorAll('.mbx-modal').forEach(m=>m.remove()); }
// machiBuraOpen() で世界地図から。machiBuraOpen('venice') のように街の id を渡すと、その街の写真の画面で開く（乗り物レンタルの到着から使う）
function machiBuraOpen(cityId){ try{ mbxCss(); const goId=typeof cityId==='string'?cityId:null; if(mbxEl){ if(goId) mbxGo(goId); return; } mbxLv={ reg:null, cty:null }; mbxCur=-1;
  const el=document.createElement('div'); el.className='mbx'; el.setAttribute('role','dialog'); el.setAttribute('aria-label','街ブラ');
  el.innerHTML=`<div class="mbx-wrap">
  <div class="mbx-top"><b>🏙️ 街ブラ</b><button class="mbx-pbtn mbx-sub2 mbx-close" type="button">← 戻る</button></div>
  <section class="mbx-panel"><div><h1>どこへ行く？</h1><p class="mbx-sub">地図をタップして、行きたい街をえらんでね</p></div><nav class="mbx-crumbs" aria-label="いまの場所"></nav><div class="mbx-map"></div><p class="mbx-legend">ピンのほかに、下のボタンからもえらべます</p></section>
  <section class="mbx-panel mbx-city" hidden><div class="mbx-row"><div><h1 class="mbx-cname"></h1><p class="mbx-sub"><span class="mbx-carea"></span><span class="mbx-ltime mbx-ctime"></span></p></div><button class="mbx-pbtn mbx-sub2 mbx-back" type="button">◀ 地図にもどる</button></div><p class="mbx-sub">この街の写真は3枚。押すと大きくなります。</p><div class="mbx-photos"></div><p class="mbx-credit mbx-ccred"></p></section>
  <section class="mbx-panel"><div><h1>📒 アルバム</h1><p class="mbx-sub">📸でとった写真は、ぜんぶ 📒 アルバム に入ります。</p><button type="button" class="mbx-btn hsa-go" data-hsago="machi">📒 アルバムを開く</button></div><div class="mbx-album" hidden></div></section>
  <button class="mbx-pbtn mbx-sub2 mbx-close" type="button" style="align-self:center">← Life Home にもどる</button></div>`;
  document.body.appendChild(el); mbxEl=el; document.documentElement.style.overflow='hidden';
  el.querySelectorAll('.mbx-close').forEach(b=>b.addEventListener('click',mbxClose));
  mbxQ('.mbx-crumbs').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; if(b.dataset.go==='w') mbxLv={ reg:null, cty:null }; if(b.dataset.go==='r') mbxLv.cty=null; mbxMap(); });
  const mp=mbxQ('.mbx-map'); mp.addEventListener('click',e=>mbxMapAct(e.target)); mp.addEventListener('keydown',e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); mbxMapAct(e.target); } });
  mbxQ('.mbx-back').addEventListener('click',()=>{ mbxQ('.mbx-city').hidden=true; el.scrollTo({ top:0, behavior:'smooth' }); });
  mbxQ('.mbx-photos').addEventListener('click',e=>{ const b=e.target.closest('.mbx-pc'); if(!b) return; const n=b.querySelector('.mbx-new'); if(n) n.remove(); mbxModal(mbxCur,+b.dataset.v); });
  mbxQ('.mbx-album').addEventListener('click',e=>{ const b=e.target.closest('.mbx-ap'); if(!b) return; const a=mbxGet()[+b.dataset.i]; if(a) mbxModal(mbxCI(a.c),a.v,a); });
  mbxMap(); mbxAlbum(); if(goId) mbxGo(goId);
  mbxTimer=setInterval(()=>{ if(mbxEl&&mbxCur>=0) mbxQ('.mbx-ctime').textContent=mbxLtxt(mbxCur); document.querySelectorAll('[data-mbxlt]').forEach(x=>x.textContent=mbxLtxt(+x.dataset.mbxlt)); },20000);
}catch(e){ try{ console.warn('[街ブラ]',e); }catch(_){} } }
document.addEventListener('keydown',e=>{ if(e.key!=='Escape') return; const m=document.querySelectorAll('.mbx-modal'); if(m.length){ m[m.length-1].remove(); return; } if(mbxEl) mbxClose(); });
// Life Home の「🟡いろんな街が、空に浮かんでいます」の帯（いろんな国の人生の帯の下、ニュースの上）
let mbxStripEl=null;
// 帯に流す街：毎回ちがう街を選ぶ。日本の街は海外の街より出やすく、前回出た街は出にくく（MITSUさん 11-16）
const MBX_STRIP_N=24;
function mbxStripKeys(){ const keys=MB_STRIP.filter(k=>MB_THUMB2[k]); let last=[]; try{ last=JSON.parse(localStorage.getItem('mbx.lastStrip')||'[]'); }catch(e){}
  const pool=keys.map(k=>{ const ci=mbxCI(k.slice(0,k.lastIndexOf('-'))); const jp=ci>=0&&/^日本/.test(MB_CITIES[ci].area||''); return { k, w:(jp?4:1)*(last.includes(k)?.15:1) }; });
  const out=[]; while(out.length<Math.min(MBX_STRIP_N,keys.length)&&pool.length){ let t=Math.random()*pool.reduce((a,x)=>a+x.w,0), i=0; for(;i<pool.length-1;i++){ t-=pool[i].w; if(t<=0) break; } out.push(pool.splice(i,1)[0].k); }
  try{ localStorage.setItem('mbx.lastStrip',JSON.stringify(out)); }catch(e){}
  // LIFE BOOK大学の島を、毎回かならず1つ（場所はランダム）
  if(typeof MB_UNIV!=='undefined') out.splice(1+((Math.random()*Math.max(1,out.length-1))|0),0,'univ'); return out; }
// LIFE BOOK大学の大きい絵（見るだけ。朝昼夕夜の切りかえ・📸アルバムは無し）
// 流れている街を押した時：帯と同じ「本物の地図から描いた絵」を大きく見せる（MITSUさん 11-17）。大きい絵は mb-big/〇〇.webp（押した時だけ読む）、無い時は帯の絵
function mbxStripModal(c,v){ const C=MB_CITIES[c], vv=mbxV(c,v); if(!C||!vv) return; mbxCss(); const key=C.id+'-'+(v+1), th=MB_THUMB2[key]||'';
  const m=document.createElement('div'); m.className='mbx-modal';
  m.innerHTML=`<div class="mbx-mbox" role="dialog" aria-modal="true" aria-label="${C.name}"><button class="mbx-x" type="button" aria-label="戻る">← 戻る</button><div class="mbx-stage" style="background:#BFE6F7"><img src="mb-big/${C.id}.webp" alt="${C.name}の街の絵" style="display:block;width:100%;height:auto;aspect-ratio:900/630;object-fit:contain"></div><div class="mbx-row"><div><h2>${C.name}</h2><p class="mbx-sub">📍 ${vv.addr}</p><p class="mbx-credit">${mbxCred(c)}</p></div><div class="mbx-btns"><button class="mbx-pbtn" type="button" data-a="go">🏙️ 街ブラへ行く</button></div></div></div>`;
  const im=m.querySelector('.mbx-stage img'); im.addEventListener('error',()=>{ if(th&&im.src!==th) im.src=th; },{ once:true });
  document.body.appendChild(m); m.querySelector('.mbx-x').focus();
  m.addEventListener('click',e=>{ if(e.target===m||e.target.closest('.mbx-x')){ m.remove(); return; } const b=e.target.closest('[data-a="go"]'); if(b){ m.remove(); machiBuraOpen(C.id); } }); }
function mbxUnivModal(){ if(typeof MB_UNIV==='undefined') return; mbxCss(); const m=document.createElement('div'); m.className='mbx-modal';
  m.innerHTML=`<div class="mbx-mbox" role="dialog" aria-modal="true" aria-label="LIFE BOOK大学"><button class="mbx-x" type="button" aria-label="戻る">← 戻る</button><style>.mbx-univ{position:relative;container-type:inline-size}.mbx-univ img{display:block;width:100%;height:auto}.mbx-unote{position:absolute;right:15.5%;top:11.8%;text-align:center;padding:.4em .9em .45em;border-radius:.8em;background:rgba(31,46,92,.62);border:1.5px solid #E9C46A;color:#fff;font-family:'Hiragino Maru Gothic ProN','M PLUS Rounded 1c','Noto Sans JP',sans-serif;font-size:max(8.5px,.6cqw);line-height:1.55;font-weight:700;white-space:nowrap;pointer-events:none}.mbx-unote b{display:block;color:#F7E3A3;font-weight:900;letter-spacing:.06em}.mbx-unote span{display:block}.mbx-unote .s{color:#E6E9F5;font-size:.95em}@container (max-width:700px){.mbx-unote{position:static;margin:.6em auto;width:fit-content;white-space:normal;font-size:10.5px}}</style><div class="mbx-stage mbx-univ" style="background:#1B2140"><img src="${MB_UNIV.full}" alt="月の裏側にあるLIFE BOOK大学の絵"><div class="mbx-unote"><b>開学しました！</b><span>教授は、Over Soulたち</span><span class="s">非常勤講師に前里光秀の名簿もありました。</span></div></div><div class="mbx-row"><div><h2>LIFE BOOK大学</h2><p class="mbx-sub">🌙 月の裏側</p></div><div class="mbx-btns"><button class="mbx-pbtn" type="button" data-a="uv">${typeof uvIn==='function'&&uvIn()?'🎓 大学へ行く':'🎓 入学案内を見る'}</button></div></div></div>`;
  document.body.appendChild(m); m.querySelector('.mbx-x').focus(); m.addEventListener('click',e=>{ if(e.target===m||e.target.closest('.mbx-x')){ m.remove(); return; } if(e.target.closest('[data-a="uv"]')&&typeof uvOpen==='function'){ m.remove(); uvOpen(); } }); }
function mbxStripBuild(){ const isl=mbxStripKeys().map(key=>{ if(key==='univ') return `<button type="button" class="mbx-isle" data-u="1" aria-label="LIFE BOOK大学の絵をひらく"><img src="${MB_UNIV.thumb}" alt="" width="320" height="220" loading="lazy" decoding="async"><span class="mbx-fc"><b>LIFE BOOK大学</b><span>月の裏側</span></span></button>`; const k=key.lastIndexOf('-'), id=key.slice(0,k), vi=+key.slice(k+1)-1, ci=mbxCI(id); if(ci<0||!MB_THUMB2[key]) return ''; const C=MB_CITIES[ci], v=mbxV(ci,vi);
    return `<button type="button" class="mbx-isle" data-c="${ci}" data-v="${vi}" aria-label="${v.pl}の写真をひらく"><img src="${MB_THUMB2[key]}" alt="" width="320" height="220" loading="lazy" decoding="async"><span class="mbx-fc"><b>${C.name.replace(/^.*・/,'')}</b><span>${C.area.split('・')[0]}</span></span></button>`; }).join('');
  const s=document.createElement('section'); s.className='mbx-strip'; s.setAttribute('aria-label','いろんな街');
  s.innerHTML=`<p class="mbx-st">いろんな街が、空に浮かんでいます</p><p class="mbx-sn">街は、その街の住所の地理情報をもとに、正確に作られています。</p><div class="mbx-view"><div class="mbx-track">${isl}${isl.replace(/<button /g,'<button tabindex="-1" aria-hidden="true" ')}</div></div><p class="mbx-credit">地図データ：国土地理院・© OpenStreetMap contributors・© OpenMapTiles</p>`;
  s.querySelector('.mbx-track').addEventListener('click',e=>{ const b=e.target.closest('.mbx-isle'); if(!b) return; if(b.dataset.u) mbxUnivModal(); else mbxStripModal(+b.dataset.c,+b.dataset.v); });
  return s; }
let mbxAway=false;
function mbxPlace(){ try{ const app=document.getElementById('app'); if(!app||typeof page==='undefined'||page!=='home'||(typeof viewing!=='undefined'&&viewing)){ mbxAway=true; return; } const home=app.querySelector('.home'); if(!home) return;
  mbxCss(); if(mbxStripEl&&mbxAway){ mbxStripEl.remove(); mbxStripEl=null; } mbxAway=false; if(!mbxStripEl) mbxStripEl=mbxStripBuild();
  const lives=app.querySelector('.hmi'), slot=app.querySelector('.hmi-slot'), news=app.querySelector('.lbn');
  if(lives) lives.after(mbxStripEl); else if(slot) slot.after(mbxStripEl); else if(news) news.before(mbxStripEl); else home.prepend(mbxStripEl);
  mbxTilePlace(app); /* v178.177 速さ：高さそろえは、画面を描いたすぐあとに（描く前に全部を測り直さない） */ requestAnimationFrame(()=>setTimeout(mbxEven,0)); setTimeout(mbxEven,900);
}catch(e){ try{ console.warn('[街ブラ]',e); }catch(_){} } }
// 「いろんな国の人生」と「いろんな街」の枠の高さをそろえる（2026-11-18 MITSUさん）
function mbxEven(){ try{ const a=document.querySelector('#app .hmi'), b=mbxStripEl; if(!a||!b||!document.body.contains(b)) return; a.style.minHeight=b.style.minHeight=''; const h=Math.max(a.offsetHeight,b.offsetHeight); a.style.minHeight=b.style.minHeight=h+'px'; }catch(_){} }
window.addEventListener('resize',()=>{ clearTimeout(mbxEven._t); mbxEven._t=setTimeout(mbxEven,200); });
document.addEventListener('click',e=>{ const t=e.target.closest&&e.target.closest('[data-machitop]'); if(t){ e.preventDefault(); machiBuraOpen(); } });
// Life Home の「友だちの木・うちのペット」の下に、街ブラのカード（きょうのおすすめの街 ＋ 観光アルバムの最近の写真 ＋ 街ブラへ行く）
let mbxTileEl=null, mbxTileKey='';
function mbxPick(){ const d=new Date(); const n=d.getFullYear()*400+d.getMonth()*32+d.getDate(); const keys=MB_STRIP.filter(k=>MB_THUMB2[k]); const key=keys[(n*7919)%keys.length]; const k=key.lastIndexOf('-'); return { key, ci:mbxCI(key.slice(0,k)), vi:+key.slice(k+1)-1 }; }
function mbxTileBuild(){ const P=mbxPick(), al=mbxGet(); const C=MB_CITIES[P.ci], v=mbxV(P.ci,P.vi);
  const list=al.map((a,i)=>({ a, i, ci:mbxCI(a.c) })).filter(x=>x.ci>=0&&mbxV(x.ci,x.a.v)).slice(0,3);
  const s=document.createElement('section'); s.className='hm-tile mbx-tile';
  s.innerHTML=`<h3>🏙️ 街ブラ<span class="hm-n">📒 街ブラの写真 ${al.length}枚</span></h3>
  <div class="mbx-tg"><button type="button" class="mbx-today" data-c="${P.ci}" data-v="${P.vi}" aria-label="${C.name}の写真をひらく"><small>きょうのおすすめの街</small><img src="${MB_THUMB2[P.key]}" alt="" width="320" height="220" decoding="async"><b>${C.name}</b><span>${C.area}・${v.t}</span><span class="mbx-ltime" data-mbxlt="${P.ci}">${mbxLtxt(P.ci)}</span></button>
  <div class="mbx-recent"><small>最近の写真（📒 アルバム）</small>${list.length?`<div class="mbx-rg">${list.map(x=>`<button type="button" class="mbx-ra" data-i="${x.i}" aria-label="${mbxV(x.ci,x.a.v).pl}の写真"><span class="${x.a.f?'mbx-flip':''}" style="display:block">${mbxDraw(x.ci,x.a.v,x.a.tod||'day',x.a.s)}</span><b>${MB_CITIES[x.ci].name.replace(/^.*・/,'')}</b></button>`).join('')}</div>`:'<p class="mbx-empty">まだ写真がありません。街の写真を開いて「📸 写真をとる」を押すと、ここにたまります。</p>'}</div></div>
  <div class="hm-foot mbx-tf"><button type="button" class="mbx-pbtn mbx-goc" data-id="${C.id}">${C.name.replace(/^.*・/,'')}へ行く</button><button type="button" class="mbx-pbtn mbx-sub2 mbx-gow">🌏 地図から街をえらぶ</button></div>`;
  s.querySelectorAll('.mbx-ra').forEach(el=>mbxFreeze(el,al[+el.dataset.i].t));
  s.addEventListener('click',e=>{ const t=e.target.closest('.mbx-today'); if(t){ mbxStripModal(+t.dataset.c,+t.dataset.v); return; }
    const a=e.target.closest('.mbx-ra'); if(a){ const x=mbxGet()[+a.dataset.i]; if(x) mbxModal(mbxCI(x.c),x.v,x); return; }
    const g=e.target.closest('.mbx-goc'); if(g){ machiBuraOpen(g.dataset.id); return; } if(e.target.closest('.mbx-gow')) machiBuraOpen(); });
  return s; }
function mbxTilePlace(app){ const pair=app.querySelector('.hm-pair'); if(!pair) return; const al=mbxGet(); const key=mbxPick().key+'|'+al.length+'|'+(al[0]?al[0].t:'');
  if(!mbxTileEl||key!==mbxTileKey){ mbxTileEl=mbxTileBuild(); mbxTileKey=key; } if(pair.nextElementSibling!==mbxTileEl) pair.after(mbxTileEl); }
function mbxTileRefresh(){ try{ const app=document.getElementById('app'); if(app&&mbxTileEl&&mbxTileEl.isConnected){ mbxTileKey=''; const old=mbxTileEl; mbxTilePlace(app); if(old!==mbxTileEl) old.remove(); } }catch(e){} }
(function(){ if(typeof render1!=='function') return; const _r=render1; render1=function(){ const r=_r.apply(this,arguments); mbxPlace(); return r; }; })();
setTimeout(mbxPlace,0);
window.machiBuraOpen=machiBuraOpen;
window.lbMb={ del:a=>{ const J=JSON.stringify(a); mbxSet(mbxGet().filter(y=>JSON.stringify(y)!==J)); try{ mbxTileRefresh(); }catch(_){} }, list:()=>mbxGet().map(a=>({ a, ci:mbxCI(a.c) })).filter(x=>x.ci>=0&&mbxV(x.ci,x.a.v)), art:x=>{ mbxCss(); return `<span class="${x.a.f?'mbx-flip':''}" style="display:block">${mbxDraw(x.ci,x.a.v,x.a.tod||'day',x.a.s)}</span>`; }, pl:x=>(mbxV(x.ci,x.a.v)||{}).pl||'', freeze:(el,t)=>mbxFreeze(el,t) };
})();
