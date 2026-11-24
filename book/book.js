// LIFE BOOK：本になる LIFE BOOK（本を作るときだけ読みこむ）
// ===== 思い出の LIFE BOOK：文章に合わせた場面の絵（見本 v0）=====
// 場面＝「場所」×「していること」×「だれと」。人の顔・髪・肌・服・年齢は、その人生の家族に入れかわる。
// 本を作るときだけ読みこむ（ゲームを重くしない）。
(function(){
const SKIN_ALT=['#F1CDA8','#E2B48F','#C99572','#8B5A3C'];
function famLook(P){ const w=ilWorld(P); const r=ilRng(P.seed*101+7);
  const hairs=['#2B2320','#3A2A20','#4A3326','#1E1A18'];
  return { w, me:{ skin:w.skin, hair:w.hair, shirt:w.shirt },
    father:{ skin:w.skin, hair:ilPick(r,hairs), shirt:'#6E8FB8' }, mother:{ skin:w.skin, hair:ilPick(r,hairs), shirt:'#E7A6B8' },
    partner:{ skin:w.partnerSkin||w.skin, hair:ilPick(r,hairs), shirt:'#7FB7A4' },
    kid:i=>({ skin:w.skin, hair:w.hair, shirt:['#FFD36E','#8EC3E6','#F49AC1','#9BD08A','#C7B8EA'][i%5] }) }; }
function maskOn(S,x,y,age){ const st=ilStage(age); const k=1.3*({toddler:.6,child:.75,teen:.9,adult:1,elder:.95}[st]||1); const head=1.5*(st==='toddler'?.85:st==='child'?.9:1); const bw=.9*k; const hx=x+bw/2-head/2, hy=y+.25*k-head/2, hz=.9*k*2; S.begin(x+y+1.5); B(S,hx+head*.12,hy+head,hz+head*.08,head*.76,.06,head*.32,'#FFFFFF'); S.end(); }
const stageOf=a=>ilStage(Math.max(0,a));
function person(S,x,y,look,age,gender,mood,over){ const o=Object.assign({ stage:stageOf(age), skin:look.skin, hair:look.hair, shirt:look.shirt, gender, mood:mood??65 },over||{}); bkPerson(S,x,y,o); return o; }
function bundle(S,x,y,z){ S.begin(x+y+1.6); B(S,x,y,z,.7,.5,.45,'#FFFFFF'); B(S,x+.45,y+.05,z+.2,.35,.35,.35,'#F6D2B8',p=>bkFace(x+.45,y+.05,z+.2,.35,75)(p)); S.end(); }
function table(S,x,y,w,d,c){ S.begin(x+y); B(S,x,y,.75,w,d,.12,c||'#B98C5E'); B(S,x+.1,y+.1,0,.12,.12,.75,'#7A5A3E'); B(S,x+w-.22,y+d-.22,0,.12,.12,.75,'#7A5A3E'); S.end(); }
function frame(P,o,draw){ const S=bkScene(); const id='bs'+P.seed+'_'+o.key; const tod=o.tod||'day';
  let sky=tod==='evening'?['#F28B6B','#F9D2A0']:tod==='night'?['#1F2B55','#46507E']:tod==='morning'?['#BFE3F6','#FFF6DC']:o.grey?['#9AA8BA','#D6DEE8']:['#8FD0F5','#DFF4FF'];
  let bg=`<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient></defs><rect width="360" height="220" fill="url(#${id})"/>`;
  if(tod==='night'){ const r=ilRng(P.seed+o.age); for(let i=0;i<14;i++) bg+=`<rect x="${(r()*360).toFixed(0)}" y="${(r()*80).toFixed(0)}" width="2.5" height="2.5" fill="#FFF6C8"/>`; bg+=`<rect x="290" y="20" width="22" height="22" rx="3" fill="#FFF3C4"/>`; }
  else if(!o.grey) bg+=`<rect x="292" y="${tod==='evening'?60:22}" width="30" height="30" rx="3" fill="${tod==='evening'?'#FF9F6B':'#FFE27A'}"/>`;
  const X0=-5,Y0=-5,NX=10,NY=8;
  S.box(X0,Y0,-1.6,NX,NY,1.0,'#B08463'); S.box(X0+.6,Y0+.6,-2.6,NX-1.2,NY-1.2,1,'#94694B'); S.box(X0+2,Y0+2,-3.4,NX-4,NY-4,.8,'#7A553C');
  const ground=(c1,c2)=>{ for(let i=0;i<NX;i++) for(let j=0;j<NY;j++) S.box(X0+i,Y0+j,-.6,1,1,.6,((i+j)%2)?c1:c2); };
  const season=o.season!=null?o.season:ilSeason(P,o.age);
  const grass=['#A6DC8E','#86C878','#D8BE74','#E9EFF3'][season];
  draw(S,{ ground, grass, season, ctx:{ r:ilRng(P.seed*13+o.age), style:archStyle(P), biome:'temp', season, year:P.year+o.age, city:true, rural:false, tod, rel:P.religion||'' } });
  let fx=''; if(o.rain){ const r=ilRng(P.seed*3+o.age); fx='<g fill="#7F93AD" opacity=".7">'; for(let i=0;i<22;i++) fx+=`<rect x="${(r()*360).toFixed(0)}" y="${(r()*150).toFixed(0)}" width="2.2" height="7"/>`; fx+='</g>'; }
  if(o.petals){ const r=ilRng(P.seed*5+o.age); fx+='<g fill="#FFC1D3">'; for(let i=0;i<22;i++) fx+=`<rect x="${(r()*360).toFixed(0)}" y="${(r()*190).toFixed(0)}" width="3.2" height="2.4" rx="1"/>`; fx+='</g>'; }
  return `<svg class="scene st-block bk-book" viewBox="0 0 360 220" role="img" aria-label="${esc(o.label||'')}">${bg}<g transform="translate(40 50) scale(.78)">${S.render()}</g>${fx}</svg>`; }
// 人を横一列に
function row(S,fns,dx,dy){ const n=fns.length, stp=1.65; fns.forEach((f,i)=>{ const t=(i-(n-1)/2)*stp; f(.1+t+(dx||0),.7-t+(dy||0)); }); }
function sakura(S,x,y){ S.begin(x+y+.5); B(S,x,y,0,.45,.45,2.2,'#8A6A4E'); [[-1,0],[1,0],[0,-1],[0,1],[0,0]].forEach(([a,b])=>B(S,x-.6+a*.8,y-.6+b*.8,2.2,1.6,1.6,.9,'#FFC8D8')); S.end(); }
function wedgeBanner(S,x,y,w,c){ B(S,x,y,2.2,w,.06,.8,c||'#FFFFFF'); }

// ---- 場面（場所＋していること）----
const SC={
 birth(S,E,a){ scFloor(S,'#E6EEF0','#DCE6E9'); scWalls(S,'#F7F2F4',3.2); scWin(S,1.4,-4.7,1.2,1.6,1.2,'y');
   S.begin(-3); B(S,-4.6,-3.4,0,3,1.6,.7,'#C9D2D6'); B(S,-4.6,-3.4,.7,3,1.6,.25,'#FFFFFF'); B(S,-4.6,-3.4,.95,.8,1.6,.25,'#DCE9F7'); S.end();
   // ベッドの上の母（上半身）と赤ちゃん
   S.begin(-2.5); B(S,-4.2,-3,.95,.9,.9,1,a.L.mother.shirt); B(S,-4.15,-2.95,1.95,.8,.8,.8,a.L.mother.skin,p=>bkFace(-4.15,-2.95,1.95,.8,80)(p)); B(S,-4.2,-3,2.6,.9,.9,.25,a.L.mother.hair); S.end(); bundle(S,-3.3,-2.6,1.3);
   person(S,1.4,-2.6,a.L.father,a.fa,'男性',85); },
 shrineKid(S,E,a){ E.ground(E.grass,bkShade(E.grass,.96)); scWorship(S,Object.assign({},E.ctx,{ r:()=>.1, rel:'shinto' }),false);
   row(S,[(x,y)=>person(S,x,y,a.L.mother,a.mo,'女性',80),(x,y)=>{ person(S,x,y,a.L.me,a.age,a.g,85,{ shirt:'#D9415A' }); B(S,x+1.05,y+.1,.1,.12,.12,1.1,'#F2F2F2'); },(x,y)=>person(S,x,y,a.L.father,a.fa,'男性',75)]); },
 omiya(S,E,a){ E.ground(E.grass,bkShade(E.grass,.96)); scWorship(S,Object.assign({},E.ctx,{ r:()=>.1, rel:'shinto' }),false);
   row(S,[(x,y)=>{ person(S,x,y,a.L.mother,a.mo,'女性',85); bundle(S,x+.1,y+.5,1.6); },(x,y)=>person(S,x,y,a.L.father,a.fa,'男性',80)]); },
 okuizome(S,E,a){ scFloor(S,'#D9CF9A','#CFC48C'); scWalls(S,'#F3EDE2',3.2); scWin(S,-2.5,-4.7,1.2,1.8,1.2,'y');
   S.begin(-1); B(S,-1.2,-1.6,0,2.4,1.4,.45,'#B5382F'); B(S,-1,-1.4,.45,.5,.5,.2,'#FFFFFF'); B(S,-.3,-1.4,.45,.5,.5,.2,'#E8A25A'); B(S,.4,-1.4,.45,.5,.5,.25,'#F2F2F2'); S.end();
   bundle(S,-2.6,.4,.9); person(S,-2.8,1.2,a.L.mother,a.mo,'女性',85); person(S,1.6,.6,a.L.father,a.fa,'男性',80); },
 nyugaku(S,E,a){ E.ground('#D8C9A6','#CDBE9B'); S.begin(-8); B(S,-4.5,-5,0,6,2,3.4,'#EDE6D8'); for(let i=0;i<4;i++) scWin(S,-4.2+i*1.4,-3,1.6,.9,.8,'y'); B(S,-4.6,-5.1,3.4,6.2,2.2,.2,'#B9B2A4'); S.end();
   S.begin(-1); B(S,2.4,-2.2,0,.3,.3,1.8,'#9A9A9A'); B(S,2.2,-2.1,1.8,.06,1,.9,'#FFFFFF'); S.end(); sakura(S,-3.8,1.2); sakura(S,3.4,1.6);
   row(S,[(x,y)=>person(S,x,y,a.L.mother,a.mo,'女性',80,{ shirt:'#3E4A6B' }),(x,y)=>{ person(S,x,y,a.L.me,a.age,a.g,85); S.begin(x+y+.4); B(S,x+.05,y-.45,.95,.85,.35,.75,'#C8333B'); S.end(); }]); },
 sotsugyo(S,E,a){ scFloor(S,'#C9A57A','#BF9C70'); scWalls(S,'#EFE8DA',3.6); B(S,-4,-4.7,2.4,6,.05,.9,'#FFFFFF'); B(S,-4,-4.68,2.3,6,.06,.1,'#D9415A');
   S.begin(-4); B(S,-1,-4.2,0,2,1,1,'#9C7A55'); B(S,-.6,-3.9,1,.8,.3,.6,'#E8A25A'); S.end();
   for(let i=0;i<4;i++) person(S,-3.6+i*1.5,-.6,a.L.kid(i+1),a.age,i%2?'女性':'男性',70,{ shirt:'#2F3A5C' });
   person(S,1.2,1.6,a.L.me,a.age,a.g,72,{ shirt:'#2F3A5C' }); B(S,2.35,1.7,1.1,.15,.15,.9,'#B5382F'); },
 kumitaiso(S,E,a){ E.ground('#D8C9A6','#CDBE9B'); for(let i=0;i<4;i++) S.box(-5+i*2.5,-5,0,.06,.06,1.6,'#9A9A9A'); B(S,-5,-5,1.6,10,.06,.06,'#FFFFFF');
   const ks=[0,1,2]; ks.forEach(i=>person(S,-2.4+i*1.6,-1.6,a.L.kid(i),a.age,i%2?'女性':'男性',60,{ shirt:'#FFFFFF' })); [0,1].forEach(i=>{ S.begin(10); const x=-1.6+i*1.6,y=-1.6; B(S,x,y,2.7,.9,.6,.9,'#FFFFFF'); B(S,x+.1,y-.2,3.6,.8,.8,.8,a.L.me.skin,p=>bkFace(x+.1,y-.2,3.6,.8,70)(p)); B(S,x+.05,y-.25,4.3,.9,.9,.2,a.L.me.hair); S.end(); });
   person(S,1.6,1.6,a.L.me,a.age,a.g,70,{ shirt:'#FFFFFF' }); },
 jishin(S,E,a){ E.ground('#7E8C80','#76847A'); scHouse(S,E.ctx,-4.3,-4.8); for(let i=0;i<5;i++) B(S,-3+i*1.2,-.3+i*.3,0,.6,.08,.02,'#3A3A3A');
   S.begin(1); B(S,-.6,.2,0,3.2,1.6,.9,'#E8E8E8'); B(S,-.3,.3,.9,2.4,1.4,.7,'#C9D9E6'); B(S,-.2,.6,.9,.3,.3,.2,'#333'); S.end();
   S.begin(2.2); B(S,.2,1.15,1.05,.55,.55,.55,a.L.me.skin,p=>bkFace(.2,1.15,1.05,.55,30)(p)); B(S,1.1,1.15,1.05,.6,.6,.6,a.L.mother.skin,p=>bkFace(1.1,1.15,1.05,.6,40)(p)); S.end(); },
 seijin(S,E,a){ scFloor(S,'#B9A37E','#AF9A76'); scWalls(S,'#EDE3D2',3.6); B(S,-3.2,-4.7,2.2,4.4,.05,.9,'#FFFFFF');
   row(S,[(x,y)=>person(S,x,y,a.L.kid(1),a.age,'女性',90,{ shirt:'#4E7FC6' }),(x,y)=>person(S,x,y,a.L.me,a.age,a.g,90,{ shirt:a.g==='女性'?'#D9415A':'#2B2B33' }),(x,y)=>person(S,x,y,a.L.kid(2),a.age,'女性',90,{ shirt:'#7A4A8E' }),(x,y)=>person(S,x,y,a.L.kid(3),a.age,'男性',88,{ shirt:'#2B2B33' })]); },
 kokuhaku(S,E,a){ E.ground(E.grass,bkShade(E.grass,.96)); bkTree(S,-3.6,-3.4,'temp',E.season); bkTree(S,3,-3.8,'temp',E.season); scRoad(S,-5,1.6,10,1);
   row(S,[(x,y)=>person(S,x,y,a.L.me,a.age,a.g,40),(x,y)=>person(S,x,y,a.L.kid(4),a.age,'男性',45)]); },
 shigoto(S,E,a){ scInterior(S,E.ctx,'office'); person(S,-1.2,.2,a.L.me,a.age,a.g,72,{ shirt:'#8EC3E6' }); },
 deai(S,E,a){ scFloor(S,'#C79A6A','#BE9062'); scWalls(S,'#F4E6E1',3.2); for(let k=0;k<2;k++) scWin(S,-3.4+k*3,-4.7,1,2,1.6,'y');
   table(S,-.6,-.9,1.4,1); S.begin(.3); B(S,-.3,-.7,.87,.25,.25,.3,'#FFFFFF'); B(S,.5,-.6,.87,.25,.25,.3,'#FFFFFF'); S.end();
   person(S,-2.1,-.6,a.L.me,a.age,a.g,85); person(S,1.3,-.9,a.L.partner,a.age+1,'男性',85); },
 kekkon(S,E,a){ scFloor(S,'#F1EAF0','#E8E0E8'); scWalls(S,'#FFF8F2',3.8); B(S,-1.4,-4.7,1.2,2.6,.05,2.4,'#CFE8F7'); B(S,-.2,-4.68,1.2,.2,.05,2.4,'#E9D6A8');
   S.begin(-3); for(let i=0;i<5;i++) B(S,-4.4+i*.4,-3.8,0,.3,.3,.9+i%2*.3,'#FFC8D8'); for(let i=0;i<5;i++) B(S,2.6+i*.4,-3.8,0,.3,.3,.9+i%2*.3,'#FFC8D8'); S.end();
   row(S,[(x,y)=>{ person(S,x,y,a.L.me,a.age,a.g,95,{ shirt:'#FFFFFF' }); S.begin(x+y+1.4); B(S,x+.2,y+.45,1.1,.5,.3,.4,'#FF9FB2'); S.end(); },(x,y)=>person(S,x,y,a.L.partner,a.age+1,'男性',92,{ shirt:'#2B2B33' })]); },
 akachan(S,E,a){ scFloor(S,'#E6EEF0','#DCE6E9'); scWalls(S,'#F7F2F4',3.2); scWin(S,1.4,-4.7,1.2,1.6,1.2,'y');
   S.begin(-3); B(S,-4.6,-3.4,0,3,1.6,.7,'#C9D2D6'); B(S,-4.6,-3.4,.7,3,1.6,.25,'#FFFFFF'); S.end(); S.begin(-1.5); B(S,1.6,-3.2,0,1.2,.8,.8,'#E9D6A8'); B(S,1.7,-3.1,.8,1,.6,.15,'#FFFFFF'); S.end();
   const sib=(a.older||[]).slice(-3).map((ka,i)=>(x,y)=>person(S,x,y,a.L.kid(i),ka,i%2?'女性':'男性',85));
   row(S,[(x,y)=>{ person(S,x,y,a.L.me,a.age,a.g,92); bundle(S,x+.1,y+.5,1.6); },(x,y)=>person(S,x,y,a.L.partner,a.age+1,'男性',90),...sib]); },
 mask(S,E,a){ scInterior(S,E.ctx,'room'); table(S,-.8,-1.2,1.8,1.1,'#C9A57A'); S.begin(.5); B(S,-.5,-1,.87,.5,.3,.05,'#FFFFFF'); B(S,.2,-.9,.87,.5,.3,.05,'#BFD9F2'); B(S,.4,-.4,.87,.3,.3,.1,'#E05A4E'); S.end();
   row(S,[(x,y)=>{ person(S,x,y,a.L.me,a.age,a.g,45); maskOn(S,x,y,a.age); },(x,y)=>{ person(S,x,y,a.L.kid(0),a.age-23,'男性',50); maskOn(S,x,y,a.age-23); }],0,.6); },
 rikon(S,E,a){ scInterior(S,E.ctx,'room'); table(S,-.8,-1.4,1.8,1.1,'#B98C5E'); S.begin(.6); B(S,0,-1,.87,.18,.18,.08,'#E9C849'); S.end(); person(S,-2.4,-.6,a.L.me,a.age,a.g,25); },
 sudachi(S,E,a){ scFloor(S,'#C79A6A','#BE9062'); scWalls(S,'#F3EDE2',3.2); scWin(S,-2.5,-4.7,1.2,1.8,1.2,'y'); S.begin(-2); B(S,1.6,-4.4,0,1,.8,.7,'#D6B98C'); B(S,2.7,-4.2,0,.9,.9,.6,'#D6B98C'); B(S,1.9,-4.3,.7,.8,.7,.5,'#C9AC7E'); S.end();
   person(S,-1.2,.4,a.L.me,a.age,a.g,38); },
 mimai(S,E,a){ scInterior(S,E.ctx,'hospital'); S.begin(-2.4); B(S,-4.1,-3.4,1,.6,.6,.6,'#F1CDA8',p=>bkFace(-4.1,-3.4,1,.6,40)(p)); B(S,-4.12,-3.42,1.55,.64,.64,.12,'#E4E1DC'); S.end(); person(S,-.6,-.6,a.L.me,a.age,a.g,40); },
 osoushiki(S,E,a){ scFloor(S,'#D9CF9A','#CFC48C'); scWalls(S,'#EDE8E0',3.4); S.begin(-6); B(S,-3.2,-4.7,0,5,1.2,1.4,'#FFFFFF'); B(S,-1.3,-4.6,1.4,1.2,.1,1.4,'#2B2B2B'); B(S,-1.2,-4.5,1.5,1,.1,1.2,'#D8D2C8');
   for(let i=0;i<10;i++) B(S,-3.1+i*.5,-3.6,1.4,.4,.3,.35+((i*7)%3)*.12,['#FFFFFF','#F3F3F3','#FFF6C8'][i%3]); S.end();
   row(S,[(x,y)=>person(S,x,y,a.L.me,a.age,a.g,22,{ shirt:'#2B2B33' }),(x,y)=>person(S,x,y,a.L.kid(0),Math.max(8,a.age-24),'男性',30,{ shirt:'#2B2B33' })],0,.6); },
 mago(S,E,a){ scInterior(S,E.ctx,'room'); row(S,[(x,y)=>{ person(S,x,y,a.L.me,a.age,a.g,95); bundle(S,x+.1,y+.5,1.5); },(x,y)=>person(S,x,y,a.L.kid(0),a.age-23,'男性',88)]); },
 kanreki(S,E,a){ scInterior(S,E.ctx,'room'); table(S,-.6,-1.6,1.6,1,'#B98C5E'); S.begin(.3); B(S,-.2,-1.3,.87,.6,.6,.3,'#FFFFFF'); B(S,-.1,-1.2,1.17,.4,.4,.15,'#FF9FB2'); S.end();
   row(S,[(x,y)=>person(S,x,y,a.L.kid(1),a.age-27,'女性',85),(x,y)=>person(S,x,y,a.L.me,a.age,a.g,90,{ shirt:'#D9333B' }),(x,y)=>person(S,x,y,a.L.kid(0),a.age-23,'男性',85)],0,.8); },
 kyukyusha(S,E,a){ E.ground('#9AA3AD','#929BA5'); scHouse(S,E.ctx,-4.3,-4.8); S.begin(1); B(S,-.4,-.2,.2,3.4,1.5,1.4,'#FFFFFF'); B(S,-.4,-.2,1.6,1.1,1.5,.5,'#FFFFFF'); B(S,1.2,1.31,.6,.8,.02,.2,'#E05A4E'); B(S,1.5,1.31,.4,.2,.02,.6,'#E05A4E'); B(S,0,-.2,2.1,.5,.4,.2,'#E05A4E');
   [[-.1,-.1],[2.5,-.1],[-.1,1.3],[2.5,1.3]].forEach(([x,y])=>B(S,x,y,0,.5,.1,.45,'#333')); S.end(); },
 keki(S,E,a){ scInterior(S,E.ctx,'room'); table(S,-.6,-1.4,1.4,1,'#B98C5E'); S.begin(.4); B(S,-.2,-1.1,.87,.5,.5,.35,'#FFF6E8'); B(S,-.2,-1.1,1.22,.5,.5,.08,'#FF9FB2'); B(S,0,-.9,1.3,.06,.06,.25,'#F2C94C'); S.end(); person(S,-2.2,-.4,a.L.me,a.age,a.g,80); },
 nakama(S,E,a){ scFloor(S,'#C9A57A','#BF9C70'); scWalls(S,'#F1EDE3',3.2); scWin(S,-3,-4.7,1.2,1.6,1.2,'y'); table(S,-1.2,-1.6,2.4,1.2,'#B98C5E');
   row(S,[(x,y)=>person(S,x,y,{ skin:SKIN_ALT[1], hair:'#ddd', shirt:'#9BC7A0' },a.age,'女性',85),(x,y)=>person(S,x,y,a.L.me,a.age,a.g,88),(x,y)=>person(S,x,y,{ skin:SKIN_ALT[0], hair:'#ccc', shirt:'#C7B8EA' },a.age+2,'女性',85)],0,.6); },
 shokuba_kaigo(S,E,a){ scInterior(S,E.ctx,'room'); person(S,-1.6,-.4,a.L.mother,a.mo,'女性',45); person(S,.6,.2,a.L.me,a.age,a.g,40); },
};
// ---- 文章 → 場面（見本のための印。本番は文のひな形ごとに印をつける）----
const RULES=[
 [/生まれた。$|は生まれた。/,'birth',{ kinds:['birth'] }],
 [/お宮参り/,'omiya'],
 [/七五三/,'shrineKid'],
 [/お食い初め/,'okuizome'],
 [/小学校に入学/,'nyugaku',{ petals:1 }],
 [/卒業式/,'sotsugyo'],
 [/地震/,'jishin',{ tod:'night' }],
 [/^成人式/,'seijin'],
 [/「好きです」/,'kokuhaku',{ tod:'evening' }],
 [/働き始めた|として、働き/,'shigoto'],
 [/と出会った/,'deai'],
 [/と結婚した/,'kekkon'],
 [/最初の子.*生まれた|人目の子.*生まれた/,'akachan'],
 [/布マスク|緊急事態宣言/,'mask'],
 [/指輪が置かれ/,'rikon',{ tod:'night' }],
 [/家を出ていった。がらんとした/,'sudachi',{ tod:'evening' }],
 [/が入院した。見舞い/,'mimai'],
 [/が亡くなった。$/,'osoushiki',{ grey:1 }],
 [/孫が生まれた/,'mago'],
 [/還暦/,'kanreki'],
 [/救急車/,'kyukyusha',{ tod:'night' }],
 [/ケーキを買って/,'keki',{ tod:'evening' }],
 [/話の合う友だちができた/,'nakama'],
];
window.bookSceneArt=function(P,L){ const LK=famLook(P); const used=new Set(); const out=[]; const nms=(L.persons||[]).map(q=>q.name).filter(n=>n&&n.length>=1).map(n=>n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')); const WHO=new RegExp('('+nms.concat(['父','母']).join('|')+')');
  L.years.forEach(y=>{ y.events.forEach((e,idx)=>{ if(!e.text||e.kind==='moment') return;
    for(const [re,key,opt] of RULES){ if(!re.test(e.text)) continue; if(opt&&opt.kinds&&!opt.kinds.includes(e.kind)) continue;
      // 同じ場面・同じ人の組み合わせは1冊に1回
      const who=(WHO&&e.text.match(WHO)||[''])[0]; const sig=key+'|'+who; if(used.has(key)&&key!=='akachan') break; if(used.has(sig)) break;
      // 同じ型の2回目は、時間・季節を変えて別の絵にする
      const n=[...used].filter(s=>s.startsWith(key+'|')).length; used.add(key); used.add(sig);
      const fa=(P.father.age||30)+y.age, mo=(P.mother.age||28)+y.age;
      const o=Object.assign({ key:key+'_'+y.age+'_'+idx, age:y.age, label:e.text.slice(0,40) }, opt||{}); const older=L.persons.filter(q=>q.role==='child'&&q.metAge<y.age).map(q=>y.age-q.metAge);
      try{ out.push({ age:y.age, idx, key, svg:frame(P,o,(S,E)=>SC[key](S,E,{ L:LK, age:y.age, g:P.gender, fa, mo, older })) }); }catch(err){ out.push({ age:y.age, idx, key, err:String(err) }); }
      break; } }); });
  return out; };
})();

// ===== 思い出の LIFE BOOK：人の姿（部品の組み合わせ）=====
// 肌・髪型・髪の色・体つき・服・小物を組み合わせる。決まり：長い髪は女性、女性にひげは描かない。
(function(){
const SKINS={ jp:['#F6D7BC','#F1CDA8','#EBC29C'], ea:['#F6D7BC','#F1CDA8','#E8BE96'], sea:['#E2B48F','#D3A07A','#C38E68'], sa:['#C99572','#B07A55','#9C6846'],
  mena:['#E2B48F','#D3A07A','#C99572'], af:['#8B5A3C','#6E4630','#5A3826','#A06A48'], eu:['#F8DCC6','#F1CDA8','#E8C0A0','#D9AE8A'], nord:['#FBE3D2','#F8DCC6','#F1CDA8'],
  ru:['#F8DCC6','#F1CDA8','#E8C0A0'], la:['#E2B48F','#D3A07A','#C38E68','#F1CDA8','#8B5A3C'], na:['#F8DCC6','#E2B48F','#8B5A3C','#C38E68','#F1CDA8'], oc:['#F1CDA8','#C38E68','#8B5A3C'] };
const HAIRC={ dark:['#1E1A18','#2B2320','#3A2A20'], brown:['#4A3326','#6B4A32','#8A6142'], light:['#C9A15E','#E2C27A','#B5793F','#A0522D'] };
const HAIR_BY={ jp:['dark'], ea:['dark'], sea:['dark'], sa:['dark'], mena:['dark','brown'], af:['dark'], eu:['brown','light','dark'], nord:['light','brown'], ru:['brown','light'], la:['dark','brown'], na:['brown','light','dark'], oc:['brown','light','dark'] };
const STY_F=['bob','long','pony','bun','curly','braid','short_f','long_wave'], STY_M=['short','side','buzz','curly_m','spiky','long_m_tied'];
const CLOTH=['#F4A9A0','#8EC3E6','#FFD36E','#9BD08A','#C7B8EA','#F49AC1','#7FB7A4','#E8A25A','#6E8FB8','#D9415A','#FFFFFF','#B9A37E','#5B6E9E','#E7A6B8','#3E7F6A'];
// 見た目の設計図（人ごとに決まる）
window.bpLook=function(seed,region,gender,opt){ opt=opt||{}; const r=ilRng(seed*977+13); const pk=a=>a[Math.floor(r()*a.length)];
  const reg=SKINS[region]?region:'eu';
  const look={ gender, skin:opt.skin||pk(SKINS[reg]), hairC:opt.hairC||pk(HAIRC[pk(HAIR_BY[reg])]), style:gender==='女性'?pk(STY_F):pk(STY_M),
    shirt:pk(CLOTH), pants:pk(['#4F5D8C','#3A3A44','#6B5A4A','#8C7B6B','#2F3A5C']), wide:.9+r()*.25, tall:.94+r()*.12,
    glasses:r()<.18, beard:gender!=='女性'&&r()<(['mena','sa','af'].includes(reg)?.35:.15),
    hijab:gender==='女性'&&(opt.rel==='muslim')&&r()<.7, turban:gender!=='女性'&&reg==='sa'&&opt.rel==='sikh', dress:gender==='女性'&&r()<.45 };
  if(look.hijab) look.hijabC=pk(['#5B6E9E','#D9415A','#3E7F6A','#E8A25A','#2B2B33','#C7B8EA']);
  return look; };
// 年齢 → 体の段階（親の10段階もここで）
function ageBody(age){ const st=ilStage(Math.max(0,age)); const k=1.3*({toddler:.6,child:.75,teen:.9,adult:1,elder:.93}[st]||1);
  const grey=age<40?0:age<50?.15:age<58?.35:age<66?.6:age<74?.85:1; return { st, k, grey, cane:age>=74, bent:age>=80?.12:0, glasses:age>=55 }; }
function mix(a,b,t){ const pa=parseInt(a.slice(1),16), pb=parseInt(b.slice(1),16); const ch=(s)=>Math.round(((pa>>s)&255)*(1-t)+((pb>>s)&255)*t); return '#'+((1<<24)+(ch(16)<<16)+(ch(8)<<8)+ch(0)).toString(16).slice(1); }
// 描く：o = { look, age, mood, outfit:{shirt,pants,black,white,red}, prop }
window.bpDraw=function(S,x,y,o){ const L=o.look, A=ageBody(o.age), k=A.k*(L.tall||1), w=(L.wide||1);
  const legH=.9*k, bodyH=.9*k, head=1.5*(A.st==='toddler'?.85:A.st==='child'?.9:1), bw=.9*k*w;
  const shirt=(o.outfit&&o.outfit.shirt)||L.shirt; const pants=(o.outfit&&o.outfit.pants)||L.pants;
  const hair=mix(L.hairC,'#E8E6E2',A.grey); const fem=L.gender==='女性';
  S.begin(x+y+.9);
  const dress=fem&&L.dress&&A.st!=='toddler';
  if(dress){ S.box(x-.05,y-.05,legH*.35,bw+.1,.5*k+.1,legH*.65,bkShade(shirt,.9)); S.box(x+.05,y,0,.35*k,.38*k,legH*.35,L.skin); S.box(x+bw-.4*k,y,0,.35*k,.38*k,legH*.35,L.skin); }
  else { S.box(x,y,0,.4*k,.4*k,legH,pants); S.box(x+bw-.4*k,y,0,.4*k,.4*k,legH,pants); }
  // 腕
  S.box(x-.35*k,y,legH+.2*k,.3*k,.4*k,bodyH*.25,L.skin); S.box(x-.35*k,y,legH+.45*k,.3*k,.4*k,bodyH*.55,bkShade(shirt,.92));
  S.box(x+bw+.05,y,legH+.2*k,.3*k,.4*k,bodyH*.25,L.skin); S.box(x+bw+.05,y,legH+.45*k,.3*k,.4*k,bodyH*.55,bkShade(shirt,.92));
  S.box(x-.05,y-.05,legH,bw+.1,.5*k+.1,bodyH,shirt);
  if(o.outfit&&o.outfit.tie) S.box(x+bw/2-.08,y+.5*k+.06,legH+bodyH*.35,.16,.02,bodyH*.6,o.outfit.tie);
  if(A.cane) S.box(x+bw+.45,y+.2,0,.12,.12,legH+bodyH*.7,'#9C7A55');
  const hx=x+bw/2-head/2, hy=y+.25*k-head/2, hz=legH+bodyH-A.bent; const front=hy+head;
  const pre=[], post=[]; const bx=(arr)=>(...v)=>arr.push(v);
  const P0=bx(pre), P1=bx(post);
  const top=(h)=>P1(hx-.05,hy-.05,hz+head*(1-h),head+.1,head+.1,head*h+.05,hair);
  const back=(len)=>P0(hx-.08,hy-.08,hz+head*(1-len),head+.16,.3,head*len,hair);
  const side=(len)=>{ P0(hx-.05,hy-.05,hz+head*(1-len),.25,head*.85,head*len,hair); P0(hx+head-.2,hy-.05,hz+head*(1-len),.25,head*.85,head*len,hair); };
  const bald=!fem&&A.st==='elder'&&A.grey>.8&&(L.style==='buzz'||L.style==='side');
  const covered=(L.hijab&&!['toddler','child'].includes(A.st))||(L.turban&&['adult','elder','teen'].includes(A.st));
  if(!covered) switch(bald?'bald':L.style){
    case 'bald': P0(hx-.05,hy-.05,hz+head*.45,.22,head*.85,head*.3,hair); P0(hx+head-.17,hy-.05,hz+head*.45,.22,head*.85,head*.3,hair); break;
    case 'buzz': top(.15); break;
    case 'short': top(.3); side(.5); break;
    case 'side': top(.3); side(.55); P1(hx+head*.5,hy+head-.02,hz+head*.78,head*.5,.08,head*.18,hair); break;
    case 'spiky': top(.3); for(let i=0;i<3;i++) P1(hx+.15+i*.42,hy+.3,hz+head*1.02,.28,.6,.25,hair); side(.4); break;
    case 'curly_m': P1(hx-.12,hy-.12,hz+head*.72,head+.24,head+.17,head*.45,hair); side(.5); break;
    case 'long_m_tied': top(.3); side(.5); P0(hx+head*.35,hy-.35,hz+head*.6,.35,.3,.35,hair); break;
    case 'bob': top(.3); back(.75); side(.8); break;
    case 'long': top(.3); back(1.4); side(1.25); break;
    case 'long_wave': top(.32); back(1.5); side(1.35); break;
    case 'pony': top(.3); side(.5); P0(hx+head*.35,hy-.4,hz+head*.2,.35,.35,head*.7,hair); break;
    case 'bun': top(.3); side(.5); P1(hx+head*.3,hy+head*.3,hz+head*1.05,.5,.5,.4,hair); break;
    case 'curly': P1(hx-.2,hy-.2,hz+head*.72,head+.4,head+.28,head*.5,hair); P0(hx-.25,hy-.2,hz-head*.15,.3,head*.9,head*.95,hair); P0(hx+head-.05,hy-.2,hz-head*.15,.3,head*.9,head*.95,hair); break;
    case 'braid': top(.3); side(.6); P1(hx-.12,hy+head*.55,hz-head*.5,.18,.25,head*1.1,hair); P1(hx+head-.06,hy+head*.55,hz-head*.5,.18,.25,head*1.1,hair); break;
    case 'short_f': top(.32); side(.65); back(.6); break; }
  if(L.hijab&&!['toddler','child'].includes(A.st)){ const c=L.hijabC; P0(hx-.12,hy-.12,hz-.12,.24,head+.1,head*1.1,c); P0(hx+head-.12,hy-.12,hz-.12,.24,head+.1,head*1.1,c); P0(hx-.12,hy-.15,hz-.2,head+.24,.4,head*1.2,c); P1(hx-.12,hy-.12,hz+head*.78,head+.24,head+.2,head*.34,c); }
  if(L.turban&&['adult','elder','teen'].includes(A.st)) P1(hx-.08,hy-.08,hz+head*.7,head+.16,head+.16,head*.55,'#E8A25A');
  pre.forEach(v=>S.box(...v));
  // 顔
  S.box(hx,hy,hz,head,head,head,L.skin,bkFace(hx,hy,hz,head,o.mood??65));
  if(L.beard&&!fem&&['adult','elder'].includes(A.st)) S.box(hx+head*.1,front-.02,hz,head*.8,.06,head*.3,hair);
  if(L.glasses||(A.glasses&&A.st==='elder')) S.box(hx+head*.12,front-.01,hz+head*.55,head*.76,.04,head*.08,'#333');
  post.forEach(v=>S.box(...v));
  S.end(); };
})();

// ===== 思い出の LIFE BOOK：場所（部品の組み合わせ）=====
// ctx = { style:'jp'|'ea'|..., lvl:0〜29（暮らしの豊かさ30段階：0〜2 外のかまど … 25〜27 豪邸 … 28〜29 宮殿・王族）, year, r }
(function(){
const pk=(r,a)=>a[Math.floor(r()*a.length)];
const FLOOR={ jp:[['#C79A6A','#BE9062'],['#E7E1D6','#DDD6CA'],['#D8C3A0','#CEB996']], ea:[['#C79A6A','#BE9062'],['#D6D2C8','#CCC8BE']], sea:[['#C9A57A','#BF9C70'],['#E0D6C4','#D6CCBA']],
  sa:[['#C9A27A','#BF9870'],['#E2D2B8','#D8C8AE']], mena:[['#E8D6B8','#DECCAE'],['#D9C2A0','#CFB896']], af:[['#B98A5C','#AF8052'],['#C9A57A','#BF9C70']], eu:[['#C79A6A','#BE9062'],['#E6E6E6','#D2D2D2']],
  nord:[['#E3D3B8','#D9C9AE'],['#F0F0F0','#E2E2E2']], ru:[['#B98C5E','#AF8254'],['#D9CFC0','#CFC5B6']], la:[['#D98C6A','#CF8260'],['#E6E0D6','#DCD6CC']], na:[['#C79A6A','#BE9062'],['#EDEDED','#DADADA']], oc:[['#D2B48C','#C8AA82'],['#ECECEC','#DCDCDC']] };
const WALL={ jp:['#F3EDE2','#EFE6D2','#E8EEF3'], ea:['#F1EDE3','#EAF0E4'], sea:['#F2E6CC','#DDEBD7','#F6DCC6'], sa:['#F2D9A8','#CFE3E8','#F0C9B8'], mena:['#EFE3C9','#E8D7B5','#DCE7EC'],
  af:['#D9A877','#E8C9A0','#C98E5E'], eu:['#F4E6E1','#EEF1F3','#F3EDE2'], nord:['#FFFFFF','#EEF3F6','#F5EFE6'], ru:['#E6EEDC','#F0E2CC','#DCE6F0'], la:['#F6C6A8','#CFE3F1','#F7E3A1'], na:['#F4EFE6','#E8EEF3','#F1EDE3'], oc:['#F4EFE6','#E6F0EC'] };

// ---- 床：材料 × 色 × 貼り方（300種類以上）----
const MAT={ dirt:{h:[[176,138,92],[160,120,80],[190,150,105]],lv:[0,4]}, concrete:{h:[[170,170,165],[150,150,148],[185,180,170]],lv:[2,9]}, vinyl:{h:[[220,210,190],[200,215,205],[230,220,200],[205,200,215]],lv:[5,15]},
  tatami:{h:[[217,207,154],[205,196,140],[225,214,170]],lv:[4,22],only:['jp']}, wood:{h:[[199,154,106],[176,128,86],[150,104,66],[214,180,140],[120,84,56],[228,200,160],[170,120,90]],lv:[7,30]},
  tile:{h:[[230,224,214],[214,140,106],[200,220,230],[236,226,190],[190,214,200],[240,240,240]],lv:[6,26]}, terracotta:{h:[[214,140,106],[200,120,90],[222,160,120]],lv:[3,20],only:['la','mena','eu','sa']},
  stone:{h:[[200,196,186],[180,176,168],[214,206,190]],lv:[10,30]}, carpet:{h:[[180,70,70],[90,110,150],[200,190,170],[110,140,100],[150,120,170],[230,220,205]],lv:[10,28],only:['eu','na','ru','nord','oc','mena']},
  marble:{h:[[244,242,236],[236,232,224],[250,248,244],[225,220,215]],lv:[22,30]}, parquet:{h:[[170,120,80],[190,140,96],[150,100,64]],lv:[18,30]}, goldmarble:{h:[[246,238,220],[240,228,200]],lv:[28,30]} };
const hex=(c)=>'#'+c.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('');
function floorPick(c){ const r=c.r, lv=c.lvl??12, st=c.style; const ok=Object.entries(MAT).filter(([k,m])=>lv>=m.lv[0]&&lv<=m.lv[1]&&(!m.only||m.only.includes(st)));
  const [mk,m]=ok.length?ok[Math.floor(r()*ok.length)]:['wood',MAT.wood]; const base=m.h[Math.floor(r()*m.h.length)]; const tone=(Math.floor(r()*10)-5)*4;
  const pat=mk==='carpet'?'plain':mk==='parquet'?'herring':mk==='wood'?'plank':mk==='tatami'?'tatami':['check','check','plain'][Math.floor(r()*3)];
  const c1=hex(base.map(v=>v+tone)), c2=hex(base.map(v=>v+tone-10)); return { mk, pat, c1, c2 }; }
function floorDraw(S,F,RW,RD){ for(let i=0;i<RW;i++) for(let j=0;j<RD;j++){ let col=F.c1;
    if(F.pat==='check') col=((i+j)%2)?F.c1:F.c2; else if(F.pat==='plank') col=(j%2)?F.c1:F.c2; else if(F.pat==='herring') col=((i+(j>>1))%2)?F.c1:F.c2; else if(F.pat==='tatami') col=((i>>1)+j)%2?F.c1:F.c2;
    S.box(-5+i,-5+j,-.6,1,1,.6,col); if(F.mk==='goldmarble'&&(i+j)%3===0) S.box(-5+i+.45,-5+j+.45,0,.1,.1,.01,'#D4AF37'); } }
// ---- 家具：テーブルの10段階 ----
const TABLE_T=['木箱','ござと低い台','折りたたみ','ふつうの木','合板の食卓','しっかりした木','ガラス','デザイナー家具','大理石','宮殿の金の家具'];
function tableTier(lv){ return Math.max(0,Math.min(9,Math.floor(lv/3))); }
function tableDraw(S,x,y,lv,st,r){ const t=tableTier(lv); S.begin(x+y);
  const legs=(h,c,w,d)=>{ B(S,x+.05,y+.05,0,.12,.12,h,c); B(S,x+w-.17,y+.05,0,.12,.12,h,c); B(S,x+.05,y+d-.17,0,.12,.12,h,c); B(S,x+w-.17,y+d-.17,0,.12,.12,h,c); };
  if(t===0){ B(S,x,y,0,1.1,.8,.6,'#B89466'); B(S,x,y+.38,0,1.1,.04,.6,'#9C7A55'); }
  else if(t===1){ B(S,x-.4,y-.3,0,2,1.6,.03,'#D8C27A'); B(S,x,y,0,1.4,.9,.35,'#8A6142'); }
  else if(t===2){ legs(.75,'#9AA3A8',1.4,.9); B(S,x,y,.75,1.4,.9,.06,'#E8E4DA'); }
  else if(t===3){ legs(.75,'#8A6142',1.6,1); B(S,x,y,.75,1.6,1,.1,'#B98C5E'); }
  else if(t===4){ legs(.75,'#6E6E6E',1.8,1.1); B(S,x,y,.75,1.8,1.1,.08,'#E8D9C2'); }
  else if(t===5){ legs(.75,'#5A3A26',2,1.2); B(S,x-.05,y-.05,.75,2.1,1.3,.16,'#7A4E30'); }
  else if(t===6){ legs(.75,'#C9CDD2',2.2,1.2); B(S,x,y,.75,2.2,1.2,.05,'#BFE3F0'); }
  else if(t===7){ B(S,x+.8,y+.4,0,.6,.4,.75,'#2B2B2B'); B(S,x-.1,y-.1,.75,2.6,1.4,.08,'#F2EEE6'); }
  else if(t===8){ B(S,x+.7,y+.3,0,1,.7,.75,'#E6E2DA'); B(S,x-.2,y-.1,.75,3,1.5,.14,'#F4F2EC'); }
  else { legs(.8,'#C9A227',3.4,1.6); B(S,x-.1,y-.1,.8,3.6,1.8,.14,'#7A1F2B'); B(S,x-.12,y-.12,.94,3.64,1.84,.03,'#D4AF37'); B(S,x+1.5,y+.7,.97,.3,.3,.5,'#D4AF37'); }
  S.end(); return TABLE_T[t]; }
// 台所
function kitchen(S,c){ const r=c.r, st=c.style, lv=c.lvl??12, e=lv<6?0:lv<20?1:2, y=c.year; const old=y<1965, mid=y<1995;
  const outdoor=['af','sa','sea','la'].includes(st)&&(lv<=2||(lv<=4&&['af','sa'].includes(st)));
  if(outdoor){ for(let i=0;i<10;i++) for(let j=0;j<8;j++) S.box(-5+i,-5+j,-.6,1,1,.6,((i+j)%2)?'#C9A27A':'#BF9870');
    // 土壁の小屋とひさし、三つ石のかまど、水がめ
    S.begin(-8); B(S,-4.8,-5,0,5,2,2.2,pk(r,['#B98A5C','#C9A27A'])); for(let i=0;i<4;i++) B(S,-5,-5.3+i*.2,2.2+i*.25,5.4,2.6-i*.4,.25,'#C8B46A'); S.end();
    S.begin(-1); [[0,0],[.5,.3],[-.1,.5]].forEach(([a,b])=>B(S,-.6+a,-1.6+b,0,.35,.35,.35,'#8A8A8A')); B(S,-.55,-1.45,.35,.9,.9,.6,'#3A3A3A'); B(S,-.45,-1.35,.95,.7,.7,.1,'#5A5A5A'); S.end();
    S.begin(-.5); B(S,-.35,-1.25,.08,.3,.3,.25,'#FF8A3D'); S.end();
    S.begin(0); B(S,2.4,-2.4,0,.9,.9,1.1,'#B5653A'); B(S,2.55,-2.25,1.1,.6,.6,.15,'#9C5530'); S.end();
    S.begin(1); B(S,3.2,-.6,0,.7,.7,.5,pk(r,['#3D7CC9','#E2B23A','#58A86B'])); S.end(); return 'outdoor'; }
  c.out=c.out||{}; const RW=10+Math.min(4,Math.floor(lv/6)), RD=8+Math.min(3,Math.floor(lv/9)); c.out.scale=.78*Math.min(10/RW,8/RD*1.05); const plain=lv>=18&&lv<28&&(c.plainU!=null?c.plainU:r())<.22; c.out.plain=plain;
  const f=lv>=25&&!plain?(lv>=28?['#F3EEE4','#E4DCCB']:['#EFEFEF','#DCDCDC']):pk(r,FLOOR[st]||FLOOR.eu); const F=floorPick(c); c.out.floor=F.mk; floorDraw(S,F,RW,RD); S.box(-5,-5,-1.6,RW,RD,1,'#B08463'); if(lv<=5){ B(S,1,-5,0,.3,8,3.2,'#E2DCD0'); }
  const wall=lv>=28&&!plain?'#F6EEDC':pk(r,WALL[st]||WALL.eu); const WH=lv>=25?3.8:3.2; S.begin(-60); B(S,-5,-5,0,RW,.3,WH,wall); B(S,-5,-5,0,.3,RD,WH,bkShade(wall,.94)); S.end(); if(lv>=26&&!plain){ B(S,-5,-4.72,WH-.2,RW,.04,.12,'#D4AF37'); B(S,-4.72,-5,WH-.2,.04,RD,.12,'#D4AF37'); }
  const tile=e>=1&&!old&&r()<.7; if(tile) for(let i=0;i<7;i++) B(S,-4.6+i*.85,-4.69,1.0,.8,.02,.8,i%2?bkShade(wall,.95):'#FFFFFF');
  scWin(S,-1.6,-4.7,1.4,1.4,1.1,'y');
  // 調理台（長さは豊かさで）
  const L=Math.min(9,2.4+lv*.22); const top=e===2?'#E8E4DA':e===1?'#C9B48E':'#A88A62';
  S.begin(-4); B(S,-4.6,-4.6,0,L,1,1,e===0?'#9C7A55':pk(r,['#FFFFFF','#E7D9C2','#9FC3D8','#C9DCC0','#F3D7B8'])); B(S,-4.65,-4.65,1,L+.1,1.1,.12,top); S.end();
  // かまど／コンロ
  S.begin(-3);
  if(old||e===0){ if(st==='jp'||st==='ea'){ B(S,-4.4,-4.5,1.12,1.2,.9,.5,'#CFC6B8'); B(S,-4.2,-4.3,1.62,.7,.6,.3,'#3A3A3A'); } else if(st==='sa'){ B(S,-4.4,-4.5,1.12,1.1,.9,.35,'#C98E5E'); B(S,-4.2,-4.3,1.47,.7,.6,.35,'#7A7A7A'); }
    else { B(S,-4.4,-4.5,1.12,1,.8,.12,'#3A3A3A'); B(S,-4.2,-4.3,1.24,.6,.5,.35,'#5A5A5A'); } }
  else { const ind=y>=2010&&e===2; B(S,-4.4,-4.5,1.12,1.2,.9,.06,ind?'#1E1E1E':'#4A4A4A'); if(!ind){ B(S,-4.2,-4.3,1.18,.35,.35,.04,'#2A2A2A'); B(S,-3.7,-4.3,1.18,.35,.35,.04,'#2A2A2A'); } B(S,-4.15,-4.2,1.22,.55,.55,.3,pk(r,['#C0392B','#7A7A7A','#E2B23A','#2F6FA8'])); }
  S.end();
  // 流し
  S.begin(-2.5); if(e===0&&!mid){ B(S,-2.6,-4.5,1.12,.9,.8,.2,'#9AA3A8'); } else if(e===0){ B(S,-2.6,-4.4,1.12,.8,.7,.35,pk(r,['#3D7CC9','#B5653A'])); } else { B(S,-2.8,-4.55,1.08,1.2,.9,.06,'#C9D2D6'); B(S,-2.3,-4.6,1.14,.12,.12,.5,'#AEB7BB'); } S.end();
  // 地域の道具
  S.begin(-2);
  if(st==='jp'||st==='ea'){ if(y>=1960&&e>=1){ B(S,-1.1,-4.5,1.12,.6,.6,.55,'#FFFFFF'); B(S,-1.05,-4.45,1.67,.5,.5,.08,'#E05A4E'); } }
  if(st==='mena'){ B(S,-1.1,-4.5,1.12,.7,.7,.2,'#C0563A'); B(S,-.95,-4.35,1.32,.4,.4,.45,'#C0563A'); }
  if(st==='ru'){ B(S,-1.1,-4.5,1.12,.5,.5,.7,'#D9B23A'); B(S,-1,-4.4,1.82,.3,.3,.2,'#D9B23A'); }
  if(st==='sa'){ for(let i=0;i<3;i++) B(S,-1.3+i*.45,-4.45,1.12,.35,.35,.25+i*.08,'#B8B8B8'); }
  if(st==='la'){ B(S,-1.1,-4.5,1.12,.7,.7,.45,'#B5653A'); }
  if(['eu','na','nord','oc'].includes(st)&&e>=1){ B(S,-1.1,-4.5,1.12,.4,.4,.5,'#E9E2D2'); B(S,-.6,-4.5,1.12,.4,.4,.35,'#5A7FA8'); }
  S.end();
  // 冷蔵庫・電子レンジ
  if(y>=1960&&e>=1||y>=1990&&e===0&&r()<.4){ S.begin(-1.5); const big=e===2; B(S,-4.6,-2.9,0,1,1,big?2.6:1.6,pk(r,['#F4F4F4','#E8E2D6','#BFC8CC','#D7E6EE'])); B(S,-3.62,-2.75,big?1.2:.8,.04,.12,.5,'#888'); S.end(); }
  if(y>=1985&&e===2){ S.begin(-3.5); B(S,-.2,-4.55,1.12,.9,.7,.55,'#2A2A2A'); B(S,-.15,-3.86,1.2,.6,.02,.4,'#4A5A66'); S.end(); }
  // 棚と食器
  S.begin(-4.5); B(S,1.4,-4.75,1.9,e===0?1.6:2.6,.4,.12,'#9C7A55'); for(let i=0;i<(e===0?3:6);i++) B(S,1.5+i*.4,-4.7,2.02,.3,.3,.3,pk(r,['#FFFFFF','#E05A4E','#3D7CC9','#F2C94C','#58A86B','#C7B8EA']));
  if(e===2){ B(S,1.4,-4.75,2.8,2.6,.4,.12,'#9C7A55'); for(let i=0;i<5;i++) B(S,1.5+i*.5,-4.7,2.92,.35,.3,.35,pk(r,['#FFFFFF','#B5653A','#3D7CC9'])); } S.end();
  // 食卓（10段階）
  if(lv<28) c.out.table=tableDraw(S,-.6,-1.4,lv,st,r);
  // 段階ごとに増えるもの
  if(lv>=10&&y>=1970){ S.begin(-4.8); for(let i=0;i<Math.min(6,Math.floor(L/1.1));i++) B(S,-4.6+i*1.05,-4.75,2.3,1,.6,.8,lv>=20?'#FFFFFF':pk(r,['#E7D9C2','#C9DCC0','#F3D7B8'])); S.end(); }
  if(lv>=18&&y>=1985){ S.begin(-3.9); B(S,-1.4,-4.08,.15,.9,.04,.8,'#BFC8CC'); S.end(); }
  if(lv>=20){ S.begin(-1); for(let i=0;i<3;i++){ B(S,-.6+i*1,-1,2.9,.04,.04,.6,'#555'); B(S,-.75+i*1,-1.15,2.6,.35,.35,.3,'#F2C94C'); } S.end(); }
  if(lv>=22){ S.begin(-2); B(S,4,-4.6,0,.9,.6,2.2,'#6E4B3A'); for(let i=0;i<4;i++) for(let j=0;j<2;j++) B(S,4.1+j*.4,-4.05,.3+i*.5,.25,.05,.25,'#7A1F2B'); S.end(); }
  // 豪邸：アイランドキッチン・大きな冷蔵庫・シャンデリア ／ 宮殿：長い食卓・銀の器・料理人
  if(lv>=25){ if(!plain){ S.begin(-6); B(S,0,-5.05,3.3,.12,.12,.4,'#D4AF37'); B(S,-.4,-5.2,3,.9,.4,.3,'#F7E7A8'); S.end(); } S.begin(.5); B(S,-1.4,-2.6,0,3,1.2,1,'#EDEDED'); B(S,-1.45,-2.65,1,3.1,1.3,.12,'#FFFFFF'); for(let i=0;i<3;i++) B(S,-1.2+i*1,-2.4,1.12,.35,.35,.3,pk(r,['#E05A4E','#F2C94C','#58A86B'])); S.end();
  }
  if(lv>=28){ S.begin(1); B(S,-3.6,.4,.85,7,1.4,.12,'#8A2B2B'); B(S,-3.6,.35,.97,7,1.5,.03,'#FFFFFF'); for(let i=0;i<8;i++) B(S,-3.3+i*.85,.7,1,.35,.35,.08,'#D9D9D9'); B(S,-.3,.7,1.05,.3,.3,.6,'#D4AF37'); B(S,-3.5,.45,0,.15,.15,.85,'#5A2E1E'); B(S,3.2,1.6,0,.15,.15,.85,'#5A2E1E'); S.end();
    bkPerson(S,2.6,-2.2,{ stage:'adult', skin:'#E2B48F', hair:'#2B2320', shirt:'#FFFFFF', gender:'男性', mood:70 }); S.begin(10); B(S,2.75,-2.05,3.3,.9,.9,.6,'#FFFFFF'); S.end(); }
  // お手伝いさん（国・地域で、いる家の段階がちがう）
  const HELP={ sea:14, sa:13, mena:15, la:14, af:16, ea:19, ru:23, eu:24, nord:26, na:24, oc:25, jp:25 }[st]||24;
  if(lv>=HELP&&lv<28){ const hs=pk(r,['#C99572','#8B5A3C','#E2B48F','#D3A07A']); bkPerson(S,1.2,-2.4,{ stage:'adult', skin:hs, hair:'#2B2320', shirt:'#5B6E9E', gender:r()<.85?'女性':'男性', mood:65 }); S.begin(9); B(S,1.25,-1.92,.95,.8,.05,1.1,'#FFFFFF'); S.end(); c.out.helper=1; }
  // 植物・カレンダー
  if(r()<.6){ S.begin(-1); B(S,3.6,-3.2,0,.6,.6,.5,'#B48A5E'); B(S,3.5,-3.3,.5,.8,.8,.7,'#5FAE52'); S.end(); }
  if(r()<.6) B(S,-4.69,-1.6,1.6,.02,.8,1,'#FFFFFF');
  return 'in'; }
window.BP_PLACES={ kitchen }; window.tableDraw=tableDraw; window.floorPick=floorPick; window.floorDraw=floorDraw;
})();

// ===== 思い出の LIFE BOOK：家電・家具の段階（暮らしの段階 lv 0〜29、時代 year）=====
(function(){
const T=(lv,n)=>Math.max(0,Math.min(n-1,Math.floor(lv*n/30)));
const IT={};
// 冷蔵庫：なし → 1ドア → 2ドア → 3ドア → 大きな観音開き → 2台並びの作り付け
IT.fridge=(S,x,y,lv,yr)=>{ if(yr<1955) return 'なし'; const t=T(lv,6); if(t===0&&yr<1990) return 'なし';
  const c=['#E8E2D6','#F4F4F4','#DDE4E8','#C9CED3','#B8BEC4','#9AA3AA'][t]; const h=[0,1.4,1.9,2.2,2.5,2.6][t]||1.4, w=t>=4?1.6:1;
  S.begin(x+y); B(S,x,y,0,w,1,h,c); if(t>=2) B(S,x+w+.01,y+.15,h*.6,.04,.1,.4,'#888'); if(t>=4) B(S,x+w/2-.02,y+1,0,.04,.02,h,'#888'); if(t>=5){ B(S,x+w+.05,y,0,w,1,h,c); }
  S.end(); return ['なし','1ドア','2ドア','3ドア','観音開きの大きな冷蔵庫','作り付けの冷蔵庫2台'][t]; };
// カーペット：なし → ござ → 小さなラグ → 部屋いっぱいの敷きこみ → ペルシャじゅうたん → 金の縁のじゅうたん
IT.carpet=(S,x,y,lv,yr,st)=>{ const t=T(lv,6); if(t===0) return 'なし'; S.begin(-500); const c=[null,'#D8C27A','#C98E8E','#9AB0C8','#8A2B2B','#6E1F2E'][t]; const w=[0,2.4,2.4,5,4,5][t], d=[0,1.6,1.6,4,3,3.6][t];
  B(S,x,y,0,w,d,.03,c); if(t===4){ B(S,x+.3,y+.3,.031,w-.6,d-.6,.01,'#C9A15E'); B(S,x+.7,y+.7,.032,w-1.4,d-1.4,.01,'#2F4F7A'); } if(t===5){ B(S,x+.15,y+.15,.031,w-.3,d-.3,.01,'#D4AF37'); B(S,x+.3,y+.3,.032,w-.6,d-.6,.01,c); } S.end();
  return ['なし','ござ','小さなラグ','部屋いっぱいのカーペット','ペルシャじゅうたん','金の縁のじゅうたん'][t]; };
// 本棚：なし → 木箱の棚 → 小さな棚 → 背の高い本棚 → 壁いっぱいの本棚 → はしご付きの書庫
IT.shelf=(S,x,y,lv)=>{ const t=T(lv,6); if(t===0) return 'なし'; const w=[0,1,1.2,1.4,3.4,4.6][t], h=[0,.8,1.2,2.2,2.6,3][t]; const rows=Math.round(h/.7);
  S.begin(x+y-3); B(S,x,y,0,w,.5,h,t===1?'#B89466':t>=5?'#5A3A26':'#8A6142');
  for(let r=0;r<rows;r++) for(let m=0;m<Math.floor(w/.3);m++) B(S,x+.05+m*.3,y+.5,.1+r*.7,.22,.02,.5,['#B5382F','#3D6FB0','#58A86B','#E2B23A','#7A4A8E','#D9D2C2'][(m*7+r*3)%6]);
  if(t===5){ B(S,x+w-1,y+.6,0,.06,.06,3,'#C9A15E'); B(S,x+w-.6,y+.6,0,.06,.06,3,'#C9A15E'); }
  S.end(); return ['なし','木箱の棚','小さな棚','背の高い本棚','壁いっぱいの本棚','はしご付きの書庫'][t]; };
// 壁の絵：なし → カレンダー → ポスター → 額入りの写真 → 油絵 → 金の額の大きな絵
IT.art=(S,x,y,lv)=>{ const t=T(lv,6); if(t===0) return 'なし'; S.begin(-55); const w=[0,.6,.9,1,1.4,2.2][t], h=[0,.8,1.2,.8,1,1.6][t];
  const fr=[null,'#FFFFFF','#FFFFFF','#6E4B3A','#8A6142','#D4AF37'][t]; B(S,x,y,1.4,w,.04,h,fr); const pic=[null,'#F2F2F2','#8EC3E6','#DCC7A8','#5F8FB0','#4E7A5A'][t]; B(S,x+.08,y+.02,1.48,w-.16,.04,h-.16,pic);
  if(t>=4){ B(S,x+.2,y+.05,1.6,w*.4,.02,h*.3,'#E8C46A'); B(S,x+w*.5,y+.05,1.55,w*.3,.02,h*.4,'#3E6A4E'); } if(t===1) for(let i=0;i<4;i++) B(S,x+.1+i*.12,y+.05,1.55,.08,.02,.08,'#E05A4E'); S.end();
  return ['なし','カレンダー','ポスター','額入りの写真','油絵','金の額の大きな絵'][t]; };
// 掃除：ほうき → 古い掃除機 → スティック掃除機 → ロボット掃除機 → お手伝いさんが掃除
IT.clean=(S,x,y,lv,yr)=>{ let t=T(lv,5); if(yr<1960&&t>0) t=0; if(yr<2002&&t===3) t=2; if(yr<1995&&t===2) t=1;
  S.begin(x+y+1); if(t===0){ B(S,x,y,0,.08,.08,1.4,'#B89466'); B(S,x-.2,y-.1,0,.5,.3,.3,'#D8C27A'); }
  else if(t===1){ B(S,x,y,0,.8,.5,.5,'#5A7FA8'); B(S,x+.7,y+.2,.3,.06,.06,1,'#555'); }
  else if(t===2){ B(S,x,y,0,.08,.08,1.4,'#888'); B(S,x-.2,y-.1,0,.5,.3,.1,'#E05A4E'); }
  else if(t===3){ B(S,x,y,0,.7,.7,.15,'#2A2A2A'); B(S,x+.25,y+.25,.15,.2,.2,.02,'#7FD3B0'); }
  else { B(S,x,y,0,.08,.08,1.4,'#888'); } S.end(); return ['ほうき','古い掃除機','スティック掃除機','ロボット掃除機','お手伝いさんが掃除'][t]; };
// 畳の質（日本）：日に焼けた古い畳 → ふつうの畳 → 新しい青い畳 → 縁つきの上等な畳 → 本間の最上級の畳
IT.tatami=(lv)=>{ const t=T(lv,5); return { name:['日に焼けた古い畳','ふつうの畳','新しい青い畳','縁つきの上等な畳','最上級の本間の畳'][t], c1:['#D2BE84','#D9CF9A','#C9D69A','#C3D394','#BFD18C'][t], c2:['#C8B47A','#CFC48C','#BFCC8E','#B8C988','#B3C680'][t], edge:t>=3?(t===4?'#2B3A6B':'#3A4A3A'):null }; };
// ソファ：ざぶとん → 古いソファ → 2人がけ → 3人がけ → 革のL字 → 金の縁の長いソファ
IT.sofa=(S,x,y,lv,st)=>{ const t=T(lv,6); S.begin(x+y+2);
  if(t===0){ for(let i=0;i<3;i++) B(S,x+i*1,y,0,.8,.8,.12,'#C9584E'); S.end(); return 'ざぶとん'; }
  const c=['','#8C7B6B','#7FA7C9','#9BB08A','#5A3A26','#8A1F2E'][t], L=[0,1.6,2,2.8,3.2,3.8][t];
  B(S,x,y,0,L,1,.5,c); B(S,x,y-.05,.5,L,.35,.6,bkShade(c,.9)); B(S,x-.25,y,0,.25,1,.75,bkShade(c,.85)); B(S,x+L,y,0,.25,1,.75,bkShade(c,.85));
  if(t===4) { B(S,x+L,y,0,1,2.2,.5,c); } if(t===5){ B(S,x-.3,y-.1,1.05,L+.6,.12,.08,'#D4AF37'); for(let i=0;i<3;i++) B(S,x+.4+i*1.1,y+.4,.5,.5,.3,.4,'#D4AF37'); }
  S.end(); return ['ざぶとん','古いソファ','2人がけのソファ','3人がけのソファ','革のL字ソファ','金の縁の長いソファ'][t]; };
// テレビ：なし → 小さなブラウン管 → 大きなブラウン管 → うすいテレビ → 大きな壁かけ → 映画館のようなスクリーン
IT.tv=(S,x,y,lv,yr)=>{ let t=T(lv,6); if(yr<1955) t=0; if(yr<2005&&t>=3) t=2; if(t===0) return 'なし'; S.begin(x+y-1);
  if(t<=2){ const k=t===1?.8:1.1; B(S,x,y,0,1.2,.8,.6,'#8A6142'); B(S,x+.1,y+.05,.6,k,k*.8,k*.75,'#555'); B(S,x+.2,y+.05+k*.8,.7,k*.75,.02,k*.5,'#7FA0B8'); }
  else { const w=[0,0,0,1.6,2.6,4][t]; B(S,x,y,0,w*.8,.6,.45,'#3A3A44'); B(S,x+.05,y+.1,.6+(t>=4?.4:0),w,.08,w*.56,'#1E1E22'); B(S,x+.12,y+.19,.66+(t>=4?.4:0),w-.14,.01,w*.56-.12,'#4F7FB0'); }
  S.end(); return ['なし','小さなブラウン管テレビ','大きなブラウン管テレビ','うすいテレビ','大きな壁かけテレビ','映画館のようなスクリーン'][t]; };
// 天井の明かり：裸電球 → 蛍光灯 → 丸い照明 → ペンダント → シャンデリア → 大きな金のシャンデリア
IT.light=(S,x,y,lv,yr,H)=>{ const t=T(lv,6); S.begin(60); const z=H-.2;
  if(t===0) { B(S,x,y,z-.6,.04,.04,.6,'#555'); B(S,x-.1,y-.1,z-.8,.24,.24,.22,'#FFF3B0'); }
  else if(t===1) B(S,x-.6,y-.1,z-.1,1.2,.2,.1,'#F7F7F7'); else if(t===2) B(S,x-.4,y-.4,z-.15,.8,.8,.15,'#FFFDF0');
  else if(t===3){ B(S,x,y,z-.8,.03,.03,.8,'#555'); B(S,x-.3,y-.3,z-1.1,.6,.6,.3,'#E8A25A'); }
  else { const g=t===5?1.6:1; B(S,x,y,z-.5,.05,.05,.5,'#D4AF37'); B(S,x-.5*g,y-.5*g,z-.9,g,g,.12,'#D4AF37'); for(let i=0;i<4+t;i++){ const a=i/(4+t)*6.283; B(S,x+Math.cos(a)*.45*g,y+Math.sin(a)*.45*g,z-.78,.1,.1,.22,'#FFF3B0'); } B(S,x-.15,y-.15,z-1.3,.3,.3,.4,'#E8F4FF'); }
  S.end(); return ['はだか電球','蛍光灯','丸い照明','ペンダントライト','シャンデリア','大きな金のシャンデリア'][t]; };
window.BP_ITEMS=IT;
// 居間の見本（家具の段階が見える）
window.livingDraw=function(S,c){ const lv=c.lvl, yr=c.year, st=c.style; const out={};
  const RW=10+Math.min(4,Math.floor(lv/6)), RD=8+Math.min(3,Math.floor(lv/9));
  if(st==='jp'){ const tt=IT.tatami(lv); out.tatami=tt.name; for(let i=0;i<RW;i++) for(let j=0;j<RD;j++){ S.box(-5+i,-5+j,-.6,1,1,.6,((i>>1)+j)%2?tt.c1:tt.c2); if(tt.edge&&i%2===0) S.box(-5+i,-5+j+.08,0,.05,.84,.005,tt.edge); } }
  else { for(let i=0;i<RW;i++) for(let j=0;j<RD;j++) S.box(-5+i,-5+j,-.6,1,1,.6,((i+j)%2)?'#C79A6A':'#BE9062'); }
  S.box(-5,-5,-1.6,RW,RD,1,'#B08463'); S.begin(-60); B(S,-5,-5,0,RW,.3,3.4,'#F3EDE2'); B(S,-5,-5,0,.3,RD,3.4,'#E8E0D2'); scWin(S,-.4,-4.7,1.3,1.4,1.2,'y'); S.end();
  out.carpet=IT.carpet(S,-2,-2,lv,yr,st); out.shelf=IT.shelf(S,-4.6,-4.6,lv); out.art=IT.art(S,1.6,-4.68,lv); out.fridge=IT.fridge(S,-4.6,-1.6,lv,yr); out.clean=IT.clean(S,3.4,-.6,lv,yr);
  if(typeof tableDraw==='function') out.table=tableDraw(S,-1.2,-1.2,lv,st,c.r); out.sofa=IT.sofa(S,-1.8,1.2,lv,st); out.tv=IT.tv(S,-1.2,-4.6,lv,yr); out.light=IT.light(S,-.4,-.6,lv,yr,3.4);
  return { out, scale:.78*Math.min(10/RW,8/RD*1.05) }; };
})();

// ===== 思い出の LIFE BOOK：住まいの形（家の外の絵＋間取り）=====
// h = housePick({style,lvl,year,city,age,kids,partner,r})
(function(){
const pk=(r,a)=>a[Math.floor(r()*a.length)];
const TYPE_NAME={ hut:'土と草の家', shack:'小さな平屋', apt:'賃貸アパート', mansion:'マンション', tower:'タワーマンション', house:'一戸建て', villa:'プール付きの豪邸', palace:'宮殿' };
window.housePick=function(c){ const r=c.r, lv=c.lvl, st=c.style, city=c.city, fam=1+(c.partner?1:0)+(c.kids||0);
  const poorReg=['af','sa','sea','la'].includes(st); let t, floors=1, ldk=1, garden=false, pool=false, unitFloor=1;
  if(lv>=29) { t='palace'; floors=3; ldk=20; garden=true; pool=true; }
  else if(lv>=25&&(!city||r()<.5)) { t='villa'; floors=pk(r,[2,3]); ldk=Math.min(8,5+Math.floor((lv-25))); garden=true; pool=true; }
  else if(lv<=3&&poorReg) { t='hut'; ldk=0; }
  else if(lv<=6&&!city) { t='shack'; ldk=1; garden=r()<.6; }
  else if(city&&lv>=20&&c.year>=1990&&r()<.6) { t='tower'; floors=lv>=24?60:30; unitFloor=Math.max(3,Math.round(floors*(.3+(lv-20)*.1))); ldk=Math.min(4,Math.max(2,fam)); }
  else if(city&&(lv<=14||c.age<30&&fam<=2)) { t=lv<=10?'apt':(r()<.5?'apt':'mansion'); floors=t==='apt'?pk(r,[2,3,4]):pk(r,[5,8,10,14]); unitFloor=1+Math.floor(r()*floors); ldk=Math.max(1,Math.min(lv<=8?2:3,fam)); }
  else { t='house'; floors=lv>=22?pk(r,[3,4,5]):lv>=12?2:pk(r,[1,2]); if(['ea','sea','sa'].includes(st)&&city&&lv>=14) floors=Math.max(floors,pk(r,[3,4])); ldk=Math.max(2,Math.min(5,fam+(lv>=18?1:0))); garden=!city||lv>=16; }
  return { t, name:TYPE_NAME[t], floors, ldk, garden, pool, unitFloor, label:(t==='hut'?TYPE_NAME[t]:(ldk&&t!=='palace'?ldk+'LDK・':'')+(t==='tower'||t==='mansion'||t==='apt'?floors+'階建ての'+TYPE_NAME[t]+'（'+unitFloor+'階）':(t==='house'?(garden?'庭付きの':'')+floors+'階建ての'+TYPE_NAME[t]:TYPE_NAME[t]))) }; };
// 家の外の絵（島の上）
window.houseDraw=function(S,h,c){ const r=c.r, st=c.style; const wall=pk(r,['#F3E6D0','#E8EEF3','#F6D9C8','#E6F0E0','#FFFFFF','#EFE3C9']), roof=pk(r,['#B5382F','#4E5A52','#3D5A80','#7A4A2E','#5A5A5A']);
  const grass=c.grass||'#A6DC8E'; for(let i=0;i<10;i++) for(let j=0;j<8;j++) S.box(-5+i,-5+j,-.6,1,1,.6,((i+j)%2)?grass:bkShade(grass,.96)); S.box(-5,-5,-1.6,10,8,1,'#B08463');
  const win=(x,y,z,w,hh,col)=>B(S,x,y,z,w,.05,hh,col||'#CFE8F7');
  if(h.t==='hut'){ S.begin(-3); B(S,-2,-3,0,3,2.4,1.6,'#B98A5C'); for(let i=0;i<4;i++) B(S,-2.2,-3.2+i*.3,1.6+i*.3,3.4,2.8-i*.6,.3,'#C8B46A'); B(S,-1,-.62,0,.8,.04,1.2,'#5A3A26'); S.end(); return; }
  if(h.t==='shack'){ S.begin(-3); B(S,-2.4,-3,0,3.6,2.4,1.6,wall); B(S,-2.6,-3.2,1.6,4,2.8,.25,'#8A8A8A'); win(-1.8,-.62,.6,.8,.6); B(S,-.4,-.62,0,.7,.04,1.2,'#7A5A3E'); S.end(); }
  if(h.t==='apt'||h.t==='mansion'){ const fl=h.floors, fh=h.t==='apt'?1.1:.75; const W=h.t==='apt'?5:4.4; S.begin(-4); B(S,-3,-4,0,W,3,fl*fh,wall);
    for(let f=0;f<fl;f++) for(let k=0;k<(h.t==='apt'?4:5);k++){ const mine=f+1===h.unitFloor&&k===1; win(-2.8+k*(W/(h.t==='apt'?4:5)),-1.02,f*fh+fh*.3,.6,fh*.45,mine?'#FF9FB2':'#CFE8F7'); B(S,-3,-1,f*fh+fh*.05,W,.3,.06,'#B9B2A4'); }
    B(S,-3.1,-4.1,fl*fh,W+.2,3.2,.2,roof); S.end(); }
  if(h.t==='tower'){ const fl=h.floors, fh=fl>40?.2:.28; S.begin(-4); B(S,-2,-3.4,0,2.6,2.6,fl*fh,'#C9D6E2'); for(let f=0;f<fl;f+=1) B(S,-2,-.82,f*fh+.05,2.6,.04,fh*.35,'#8FB3D1');
    B(S,-1.3,-.84,(h.unitFloor-1)*fh,.5,.04,fh*1.6,'#FF9FB2'); B(S,-2.1,-3.5,fl*fh,2.8,2.8,.2,'#9AA3AD'); S.end(); }
  if(h.t==='house'||h.t==='villa'||h.t==='palace'){ const fl=h.floors, W=h.t==='palace'?8:h.t==='villa'?5.5:Math.min(5,2.6+h.ldk*.5), D=h.t==='palace'?3.6:3; const x0=h.t==='palace'?-4.6:-3.4;
    if(h.garden){ for(let i=0;i<10;i++) B(S,-5+i,2.6,0,.9,.25,.5,'#5FAE52'); bkTree(S,3.6,-3.6,'temp',1); if(h.t!=='palace') bkTree(S,-4.4,1.4,'temp',1); }
    if(h.pool){ B(S,1.4,-.4,-.5,3.2,2,.52,'#7EC8E8'); B(S,1.3,-.5,0,3.4,.1,.05,'#FFFFFF'); }
    S.begin(-4); B(S,x0,-4.4,0,W,D,fl*1.2,h.t==='palace'?'#F6EEDC':wall);
    for(let f=0;f<fl;f++) for(let k=0;k<Math.floor(W/1.1);k++) win(x0+.3+k*1.1,-4.4+D-.02,f*1.2+.35,.6,.6,h.t==='palace'?'#BFE0F2':'#CFE8F7');
    if(h.t==='palace'){ for(let k=0;k<6;k++) B(S,x0+.4+k*1.3,-4.4+D,0,.25,.25,fl*1.2,'#FFFFFF'); B(S,x0-.1,-4.5,fl*1.2,W+.2,D+.2,.25,'#D4AF37'); B(S,x0+W/2-.8,-3.6,fl*1.2+.25,1.6,1.6,1.2,'#7FB7A4'); }
    else scRoofGable(S,x0-.1,-4.5,fl*1.2,W+.2,D+.2,roof,3);
    B(S,x0+W/2-.4,-4.4+D-.01,0,.8,.05,1,'#7A5A3E'); S.end(); }
};
// 間取り（上から見た図）
window.planSVG=function(h){ if(!h.ldk||h.t==='hut') return ''; const n=Math.min(h.ldk,8); const W=180,Hh=70; let s=`<svg viewBox="0 0 ${W} ${Hh}" width="180"><rect x="1" y="1" width="${W-2}" height="${Hh-2}" fill="#FFF" stroke="#555" stroke-width="2"/>`;
  s+=`<rect x="2" y="2" width="${W*.45}" height="${Hh-4}" fill="#FCE8EE"/><text x="${W*.22}" y="${Hh/2+4}" font-size="11" text-anchor="middle" fill="#8A4A5A">LDK</text>`;
  const cols=Math.ceil(n/2), cw=(W*.55-4)/cols; for(let i=0;i<n;i++){ const cx=W*.45+2+Math.floor(i/2)*cw, cy=2+(i%2)*(Hh-4)/2; s+=`<rect x="${cx}" y="${cy}" width="${cw}" height="${(Hh-4)/(n===1?1:2)}" fill="#EEF4FA" stroke="#888"/><text x="${cx+cw/2}" y="${cy+(Hh-4)/(n===1?2:4)+4}" font-size="9" text-anchor="middle" fill="#456">部屋${i+1}</text>`; }
  return s+'</svg>'; };
})();

// 住まいの統計（housing-stats から作成。e=1 は推計）
window.HS_DATA={"C":{"ad":{"dw":105.8,"pp":44.1,"hh":2.4,"house":55.5,"own":70,"urb":88.9,"slum":0,"e":1},"ae":{"dw":105.6,"pp":44.0,"hh":2.4,"house":57.0,"own":28.0,"urb":86.0,"slum":0.1,"e":1},"af":{"dw":null,"pp":null,"hh":4.0,"house":87.0,"own":70,"urb":25.9,"slum":71.6,"e":1},"ag":{"dw":76.0,"pp":26.2,"hh":2.9,"house":87.8,"own":70,"urb":24.3,"slum":2.6,"e":1},"al":{"dw":64.7,"pp":22.3,"hh":2.9,"house":70.5,"own":94.6,"urb":58.9,"slum":2.7,"e":1},"am":{"dw":58.3,"pp":20.1,"hh":2.9,"house":67.0,"own":70,"urb":65.9,"slum":8.4,"e":1},"ao":{"dw":33.7,"pp":9.1,"hh":3.7,"house":64.2,"own":70,"urb":71.5,"slum":62.7,"e":1},"ar":{"dw":67.0,"pp":23.1,"hh":2.9,"house":53.8,"own":68.9,"urb":92.4,"slum":14.5,"e":1},"at":{"dw":99.7,"pp":43.3,"hh":2.3,"house":50.8,"own":54.2,"urb":69.7,"slum":0,"e":0},"au":{"dw":99.1,"pp":41.3,"hh":2.4,"house":56.1,"own":66.3,"urb":87.7,"slum":0,"e":1},"az":{"dw":57.1,"pp":19.7,"hh":2.9,"house":70.7,"own":70,"urb":58.6,"slum":26.9,"e":1},"ba":{"dw":61.5,"pp":21.2,"hh":2.9,"house":73.7,"own":91.2,"urb":52.7,"slum":0.3,"e":1},"bb":{"dw":61.8,"pp":21.3,"hh":2.9,"house":70.2,"own":70,"urb":59.7,"slum":0,"e":1},"bd":{"dw":39.2,"pp":10.6,"hh":3.7,"house":83.4,"own":70,"urb":33.2,"slum":51.5,"e":1},"be":{"dw":124.3,"pp":54.0,"hh":2.3,"house":76.3,"own":70.9,"urb":87.7,"slum":0,"e":0},"bf":{"dw":28.8,"pp":6.0,"hh":4.8,"house":85.5,"own":70,"urb":28.9,"slum":87.9,"e":1},"bg":{"dw":73.0,"pp":26.1,"hh":2.8,"house":53.8,"own":86.1,"urb":74.2,"slum":0.2,"e":0},"bh":{"dw":98.4,"pp":41.0,"hh":2.4,"house":50.0,"own":70,"urb":100.0,"slum":0,"e":1},"bi":{"dw":28.8,"pp":6.0,"hh":4.8,"house":87.2,"own":70,"urb":25.7,"slum":36.8,"e":1},"bj":{"dw":28.8,"pp":6.0,"hh":4.8,"house":73.3,"own":70,"urb":53.4,"slum":64.0,"e":1},"bn":{"dw":107.3,"pp":44.7,"hh":2.4,"house":62.5,"own":65.0,"urb":75.0,"slum":21.6,"e":1},"bo":{"dw":41.8,"pp":11.3,"hh":3.7,"house":64.2,"own":70,"urb":71.6,"slum":46.6,"e":1},"br":{"dw":53.9,"pp":18.6,"hh":2.9,"house":87.2,"own":70.8,"urb":88.2,"slum":14.9,"e":1},"bs":{"dw":69.1,"pp":28.8,"hh":2.4,"house":59.4,"own":70,"urb":81.3,"slum":0,"e":1},"bt":{"dw":59.2,"pp":16.0,"hh":3.7,"house":78.3,"own":70,"urb":43.4,"slum":44.7,"e":1},"bw":{"dw":46.1,"pp":15.9,"hh":2.9,"house":66.0,"own":70,"urb":68.0,"slum":39.6,"e":1},"by":{"dw":74.8,"pp":25.8,"hh":2.9,"house":60.2,"own":70,"urb":79.5,"slum":0,"e":1},"bz":{"dw":53.3,"pp":14.4,"hh":3.7,"house":79.2,"own":70,"urb":41.6,"slum":15.7,"e":1},"ca":{"dw":94.1,"pp":39.2,"hh":2.4,"house":58.5,"own":66.5,"urb":82.9,"slum":1.1,"e":1},"cd":{"dw":28.8,"pp":6.0,"hh":4.8,"house":77.5,"own":70,"urb":45.1,"slum":78.4,"e":1},"cf":{"dw":28.8,"pp":6.0,"hh":4.8,"house":77.7,"own":70,"urb":44.6,"slum":68.9,"e":1},"cg":{"dw":34.1,"pp":7.1,"hh":4.8,"house":68.0,"own":70,"urb":64.1,"slum":75.3,"e":1},"ch":{"dw":117.1,"pp":50.9,"hh":2.3,"house":35.6,"own":42.0,"urb":85.7,"slum":0,"e":0},"ci":{"dw":32.6,"pp":8.8,"hh":3.7,"house":72.8,"own":70,"urb":54.5,"slum":48.3,"e":1},"cl":{"dw":76.3,"pp":26.3,"hh":2.9,"house":55.4,"own":70,"urb":89.2,"slum":7.3,"e":1},"cm":{"dw":35.0,"pp":7.3,"hh":4.8,"house":72.2,"own":70,"urb":55.7,"slum":32.7,"e":1},"cn":{"dw":120.9,"pp":41.7,"hh":2.9,"house":66.8,"own":96.0,"urb":66.3,"slum":26.3,"e":0},"co":{"dw":54.5,"pp":18.8,"hh":2.9,"house":60.6,"own":70,"urb":78.8,"slum":9.7,"e":1},"cr":{"dw":72.5,"pp":25.0,"hh":2.9,"house":60.1,"own":70,"urb":79.7,"slum":3.5,"e":1},"cu":{"dw":null,"pp":null,"hh":4.0,"house":61.4,"own":90.0,"urb":77.2,"slum":11.0,"e":1},"cv":{"dw":39.6,"pp":10.7,"hh":3.7,"house":61.2,"own":70,"urb":77.6,"slum":46.4,"e":1},"cy":{"dw":141.4,"pp":50.5,"hh":2.8,"house":76.1,"own":69.2,"urb":66.7,"slum":0.3,"e":0},"cz":{"dw":78.0,"pp":32.5,"hh":2.4,"house":49.0,"own":75.1,"urb":72.9,"slum":0,"e":0},"de":{"dw":94.0,"pp":49.2,"hh":2.0,"house":41.4,"own":47.2,"urb":82.1,"slum":0,"e":0},"dj":{"dw":31.5,"pp":8.5,"hh":3.7,"house":63.5,"own":70,"urb":73.0,"slum":48.7,"e":1},"dk":{"dw":118.1,"pp":59.0,"hh":2.0,"house":66.6,"own":58.4,"urb":88.8,"slum":0,"e":0},"dm":{"dw":56.8,"pp":19.6,"hh":2.9,"house":63.0,"own":70,"urb":74.0,"slum":0,"e":1},"do":{"dw":63.2,"pp":21.8,"hh":2.9,"house":63.8,"own":70,"urb":72.5,"slum":11.2,"e":1},"dz":{"dw":60.3,"pp":16.3,"hh":3.7,"house":62.1,"own":70,"urb":75.8,"slum":13.2,"e":1},"ec":{"dw":48.5,"pp":13.1,"hh":3.7,"house":68.3,"own":70,"urb":63.4,"slum":57.8,"e":1},"ee":{"dw":66.7,"pp":30.3,"hh":2.2,"house":38.7,"own":79.7,"urb":70.7,"slum":0.3,"e":0},"eg":{"dw":52.2,"pp":18.0,"hh":2.9,"house":78.5,"own":76.0,"urb":42.9,"slum":3.8,"e":1},"er":{"dw":28.8,"pp":6.0,"hh":4.8,"house":82.8,"own":70,"urb":34.5,"slum":48.7,"e":1},"es":{"dw":99.1,"pp":38.1,"hh":2.6,"house":35.3,"own":73.6,"urb":80.5,"slum":0,"e":0},"et":{"dw":28.8,"pp":6.0,"hh":4.8,"house":88.0,"own":70,"urb":24.1,"slum":64.3,"e":1},"fi":{"dw":88.6,"pp":42.2,"hh":2.1,"house":61.0,"own":66.9,"urb":74.5,"slum":0,"e":0},"fj":{"dw":56.6,"pp":15.3,"hh":3.7,"house":70.2,"own":70,"urb":59.5,"slum":9.4,"e":1},"fm":{"dw":33.1,"pp":6.9,"hh":4.8,"house":88.8,"own":70,"urb":22.5,"slum":0,"e":1},"fr":{"dw":93.7,"pp":42.6,"hh":2.2,"house":63.3,"own":61.4,"urb":78.8,"slum":0,"e":0},"ga":{"dw":45.8,"pp":15.8,"hh":2.9,"house":54.0,"own":70,"urb":92.1,"slum":38.8,"e":1},"gb":{"dw":88.5,"pp":38.5,"hh":2.3,"house":58.4,"own":65.2,"urb":83.3,"slum":0.2,"e":1},"gd":{"dw":54.5,"pp":18.8,"hh":2.9,"house":81.7,"own":70,"urb":36.7,"slum":0,"e":1},"ge":{"dw":65.5,"pp":22.6,"hh":2.9,"house":69.4,"own":70,"urb":61.2,"slum":7.1,"e":1},"gh":{"dw":34.8,"pp":9.4,"hh":3.7,"house":70.5,"own":70,"urb":58.9,"slum":33.5,"e":1},"gm":{"dw":28.8,"pp":6.0,"hh":4.8,"house":67.5,"own":70,"urb":65.0,"slum":37.1,"e":1},"gn":{"dw":31.7,"pp":6.6,"hh":4.8,"house":80.8,"own":70,"urb":38.5,"slum":44.0,"e":1},"gq":{"dw":44.4,"pp":12.0,"hh":3.7,"house":64.2,"own":70,"urb":71.6,"slum":64.7,"e":1},"gr":{"dw":88.6,"pp":34.1,"hh":2.6,"house":40.2,"own":69.4,"urb":79.2,"slum":0.1,"e":0},"gt":{"dw":50.0,"pp":13.5,"hh":3.7,"house":71.8,"own":70,"urb":56.3,"slum":37.6,"e":1},"gw":{"dw":28.8,"pp":6.0,"hh":4.8,"house":76.7,"own":70,"urb":46.7,"slum":59.0,"e":1},"gy":{"dw":119.3,"pp":49.7,"hh":2.4,"house":86.8,"own":70,"urb":26.5,"slum":11.3,"e":1},"hk":{"dw":106.6,"pp":44.4,"hh":2.4,"house":50.0,"own":50.4,"urb":100.0,"slum":0,"e":1},"hn":{"dw":42.7,"pp":8.9,"hh":4.8,"house":70.3,"own":70,"urb":59.3,"slum":31.5,"e":1},"hr":{"dw":81.6,"pp":29.1,"hh":2.8,"house":75.2,"own":91.4,"urb":57.8,"slum":0.5,"e":0},"ht":{"dw":28.8,"pp":6.0,"hh":4.8,"house":72.2,"own":70,"urb":55.6,"slum":51.1,"e":1},"hu":{"dw":75.6,"pp":31.5,"hh":2.4,"house":73.5,"own":89.8,"urb":70.7,"slum":7.2,"e":0},"id":{"dw":58.1,"pp":15.7,"hh":3.7,"house":70.3,"own":84.0,"urb":59.4,"slum":19.4,"e":1},"ie":{"dw":178.7,"pp":66.2,"hh":2.7,"house":90.0,"own":70.9,"urb":64.6,"slum":8.5,"e":1},"il":{"dw":87.8,"pp":36.6,"hh":2.4,"house":54.2,"own":64.6,"urb":91.6,"slum":0,"e":1},"in":{"dw":46.4,"pp":12.6,"hh":3.7,"house":77.8,"own":85.0,"urb":35.7,"slum":5.4,"e":1},"iq":{"dw":44.4,"pp":12.0,"hh":3.7,"house":65.0,"own":70,"urb":69.9,"slum":49.3,"e":1},"ir":{"dw":54.4,"pp":14.7,"hh":3.7,"house":61.3,"own":60.5,"urb":77.4,"slum":44.7,"e":1},"is":{"dw":130.4,"pp":54.3,"hh":2.4,"house":52.9,"own":75.0,"urb":94.2,"slum":0,"e":0},"it":{"dw":93.6,"pp":39.0,"hh":2.4,"house":42.2,"own":77.1,"urb":69.7,"slum":0,"e":0},"jm":{"dw":51.1,"pp":13.8,"hh":3.7,"house":70.3,"own":70,"urb":59.4,"slum":0.9,"e":1},"jo":{"dw":44.0,"pp":11.9,"hh":3.7,"house":53.4,"own":70,"urb":93.2,"slum":23.4,"e":1},"jp":{"dw":91.66,"pp":34.6,"hh":2.4,"house":55.0,"own":60.9,"urb":92.3,"slum":2.0,"e":1},"ke":{"dw":40.8,"pp":8.5,"hh":4.8,"house":83.9,"own":75.0,"urb":32.2,"slum":40.5,"e":1},"kg":{"dw":40.0,"pp":10.8,"hh":3.7,"house":82.7,"own":70,"urb":34.7,"slum":2.4,"e":1},"kh":{"dw":35.1,"pp":9.5,"hh":3.7,"house":79.5,"own":70,"urb":41.1,"slum":42.3,"e":1},"ki":{"dw":29.8,"pp":6.2,"hh":4.8,"house":68.3,"own":70,"urb":63.4,"slum":5.9,"e":1},"km":{"dw":28.8,"pp":6.0,"hh":4.8,"house":83.0,"own":70,"urb":33.9,"slum":48.5,"e":1},"kn":{"dw":77.4,"pp":26.7,"hh":2.9,"house":84.0,"own":70,"urb":31.9,"slum":0,"e":1},"kp":{"dw":null,"pp":null,"hh":4.0,"house":67.9,"own":70,"urb":64.2,"slum":23.0,"e":1},"kr":{"dw":91.7,"pp":38.2,"hh":2.4,"house":23,"own":59.1,"urb":81.2,"slum":4.5,"e":0},"kw":{"dw":84.7,"pp":35.3,"hh":2.4,"house":50.0,"own":70,"urb":100.0,"slum":0,"e":1},"kz":{"dw":72.2,"pp":30.1,"hh":2.4,"house":68.8,"own":98.0,"urb":62.4,"slum":0.8,"e":1},"la":{"dw":38.9,"pp":10.5,"hh":3.7,"house":79.8,"own":95.9,"urb":40.3,"slum":54.8,"e":1},"lb":{"dw":46.6,"pp":12.6,"hh":3.7,"house":54.5,"own":70,"urb":91.0,"slum":4.5,"e":1},"lc":{"dw":65.8,"pp":22.7,"hh":2.9,"house":85.5,"own":70,"urb":29.1,"slum":0.4,"e":1},"li":{"dw":null,"pp":null,"hh":4.0,"house":92.7,"own":70,"urb":14.6,"slum":0,"e":1},"lk":{"dw":57.4,"pp":15.5,"hh":3.7,"house":89.8,"own":70,"urb":20.5,"slum":44.7,"e":1},"lr":{"dw":28.8,"pp":6.0,"hh":4.8,"house":72.0,"own":70,"urb":56.1,"slum":60.5,"e":1},"ls":{"dw":28.8,"pp":6.0,"hh":4.8,"house":77.7,"own":70,"urb":44.7,"slum":25.6,"e":1},"lt":{"dw":63.2,"pp":27.5,"hh":2.3,"house":41.1,"own":86.5,"urb":69.1,"slum":0.5,"e":0},"lu":{"dw":131.1,"pp":54.6,"hh":2.4,"house":57.6,"own":64.1,"urb":94.9,"slum":0,"e":0},"lv":{"dw":62.5,"pp":26.0,"hh":2.4,"house":34.9,"own":82.2,"urb":68.6,"slum":0.6,"e":0},"ly":{"dw":54.4,"pp":14.7,"hh":3.7,"house":56.0,"own":70,"urb":87.9,"slum":16.6,"e":1},"ma":{"dw":44.0,"pp":11.9,"hh":3.7,"house":68.5,"own":70,"urb":63.1,"slum":10.9,"e":1},"mc":{"dw":null,"pp":null,"hh":4.0,"house":50.0,"own":70,"urb":100.0,"slum":0,"e":1},"md":{"dw":65.5,"pp":17.7,"hh":3.7,"house":78.2,"own":70,"urb":43.7,"slum":6.5,"e":1},"me":{"dw":73.4,"pp":25.3,"hh":2.9,"house":67.2,"own":87.3,"urb":65.6,"slum":8.8,"e":1},"mg":{"dw":28.8,"pp":6.0,"hh":4.8,"house":83.5,"own":70,"urb":32.9,"slum":65.7,"e":1},"mh":{"dw":39.2,"pp":10.6,"hh":3.7,"house":60.5,"own":70,"urb":79.1,"slum":2.4,"e":1},"mk":{"dw":82.9,"pp":22.4,"hh":3.7,"house":82.1,"own":87.0,"urb":62.9,"slum":0.3,"e":1},"ml":{"dw":28.8,"pp":6.0,"hh":4.8,"house":83.9,"own":70,"urb":32.2,"slum":92.5,"e":1},"mm":{"dw":36.0,"pp":7.5,"hh":4.8,"house":84.7,"own":85.5,"urb":30.6,"slum":58.3,"e":1},"mn":{"dw":50.2,"pp":17.3,"hh":2.9,"house":64.5,"own":70,"urb":71.1,"slum":17.9,"e":1},"mr":{"dw":37.9,"pp":7.9,"hh":4.8,"house":69.2,"own":70,"urb":61.5,"slum":58.6,"e":1},"mt":{"dw":111.8,"pp":41.4,"hh":2.7,"house":34.8,"own":70.9,"urb":95.7,"slum":0,"e":1},"mu":{"dw":66.1,"pp":22.8,"hh":2.9,"house":80.5,"own":70,"urb":39.0,"slum":48.7,"e":1},"mv":{"dw":60.9,"pp":21.0,"hh":2.9,"house":78.8,"own":70,"urb":42.5,"slum":34.8,"e":1},"mw":{"dw":28.8,"pp":6.0,"hh":4.8,"house":91.2,"own":70,"urb":17.6,"slum":38.0,"e":1},"mx":{"dw":71.3,"pp":19.8,"hh":3.6,"house":60.0,"own":80.0,"urb":80.0,"slum":17.6,"e":1},"my":{"dw":69.4,"pp":28.9,"hh":2.4,"house":61.3,"own":76.9,"urb":77.4,"slum":0.2,"e":1},"mz":{"dw":28.8,"pp":6.0,"hh":4.8,"house":81.4,"own":70,"urb":37.2,"slum":55.0,"e":1},"na":{"dw":42.9,"pp":11.6,"hh":3.7,"house":74.5,"own":70,"urb":50.9,"slum":41.4,"e":1},"ne":{"dw":28.8,"pp":6.0,"hh":4.8,"house":90.8,"own":70,"urb":18.4,"slum":70.4,"e":1},"ng":{"dw":34.8,"pp":9.4,"hh":3.7,"house":68.1,"own":25.0,"urb":63.8,"slum":48.5,"e":1},"ni":{"dw":40.0,"pp":10.8,"hh":3.7,"house":70.3,"own":70,"urb":59.4,"slum":5.5,"e":1},"nl":{"dw":106.7,"pp":48.5,"hh":2.2,"house":78.2,"own":68.8,"urb":95.9,"slum":0,"e":0},"no":{"dw":123.2,"pp":58.7,"hh":2.1,"house":72.6,"own":80.0,"urb":83.6,"slum":0,"e":0},"np":{"dw":35.0,"pp":7.3,"hh":4.8,"house":66.5,"own":86.0,"urb":67.0,"slum":40.1,"e":1},"nr":{"dw":null,"pp":null,"hh":4.0,"house":50.0,"own":70,"urb":100.0,"slum":0.6,"e":1},"nz":{"dw":85.7,"pp":35.7,"hh":2.4,"house":58.0,"own":64.5,"urb":84.0,"slum":0,"e":1},"om":{"dw":70.3,"pp":29.3,"hh":2.4,"house":60.2,"own":83.0,"urb":79.5,"slum":0,"e":1},"pa":{"dw":68.2,"pp":28.4,"hh":2.4,"house":66.9,"own":70,"urb":66.2,"slum":16.3,"e":1},"pe":{"dw":51.8,"pp":14.0,"hh":3.7,"house":57.2,"own":70,"urb":85.6,"slum":45.1,"e":1},"pg":{"dw":35.5,"pp":7.4,"hh":4.8,"house":92.1,"own":70,"urb":15.8,"slum":22.3,"e":1},"ph":{"dw":44.4,"pp":12.0,"hh":3.7,"house":72.1,"own":70,"urb":55.8,"slum":35.9,"e":1},"pk":{"dw":37.4,"pp":7.8,"hh":4.8,"house":80.2,"own":82.0,"urb":39.5,"slum":56.0,"e":1},"pl":{"dw":75.2,"pp":26.9,"hh":2.8,"house":57.3,"own":87.2,"urb":60.1,"slum":4.2,"e":0},"ps":{"dw":32.2,"pp":6.7,"hh":4.8,"house":56.3,"own":70,"urb":87.4,"slum":19.5,"e":1},"pt":{"dw":106.4,"pp":40.9,"hh":2.6,"house":50.4,"own":71.2,"urb":61.5,"slum":0.1,"e":0},"pw":{"dw":57.1,"pp":19.7,"hh":2.9,"house":60.4,"own":70,"urb":79.3,"slum":0.6,"e":1},"py":{"dw":49.6,"pp":17.1,"hh":2.9,"house":64.8,"own":70,"urb":70.4,"slum":15.1,"e":1},"qa":{"dw":144.7,"pp":60.3,"hh":2.4,"house":50.3,"own":70,"urb":99.4,"slum":0,"e":1},"ro":{"dw":43.9,"pp":16.3,"hh":2.7,"house":64.0,"own":93.2,"urb":52.2,"slum":2.5,"e":0},"rs":{"dw":73.4,"pp":25.3,"hh":2.9,"house":68.7,"own":88.9,"urb":62.6,"slum":1.4,"e":1},"ru":{"dw":69.1,"pp":28.8,"hh":2.4,"house":62.4,"own":94.5,"urb":75.3,"slum":2.6,"e":0},"rw":{"dw":29.3,"pp":6.1,"hh":4.8,"house":84.5,"own":70,"urb":30.9,"slum":38.3,"e":1},"sa":{"dw":100.6,"pp":41.9,"hh":2.4,"house":57.7,"own":62.1,"urb":84.6,"slum":0.6,"e":1},"sb":{"dw":28.8,"pp":6.0,"hh":4.8,"house":84.3,"own":70,"urb":31.3,"slum":1.9,"e":1},"sc":{"dw":67.9,"pp":23.4,"hh":2.9,"house":77.2,"own":70,"urb":45.5,"slum":48.7,"e":1},"sd":{"dw":28.8,"pp":6.0,"hh":4.8,"house":82.5,"own":70,"urb":34.9,"slum":73.7,"e":1},"se":{"dw":99.8,"pp":47.5,"hh":2.1,"house":51.6,"own":64.6,"urb":89.1,"slum":0.3,"e":0},"sg":{"dw":169.0,"pp":70.4,"hh":2.4,"house":50.0,"own":87.9,"urb":100.0,"slum":0,"e":1},"si":{"dw":80.3,"pp":32.1,"hh":2.5,"house":72.9,"own":74.2,"urb":56.0,"slum":0.5,"e":0},"sk":{"dw":87.4,"pp":31.2,"hh":2.8,"house":53.7,"own":93.8,"urb":53.2,"slum":0.1,"e":0},"sl":{"dw":28.8,"pp":6.0,"hh":4.8,"house":77.0,"own":70,"urb":45.9,"slum":49.3,"e":1},"sm":{"dw":105.1,"pp":43.8,"hh":2.4,"house":51.4,"own":70,"urb":97.2,"slum":0,"e":1},"sn":{"dw":32.6,"pp":6.8,"hh":4.8,"house":72.1,"own":70,"urb":55.8,"slum":46.4,"e":1},"so":{"dw":28.8,"pp":6.0,"hh":4.8,"house":72.5,"own":70,"urb":55.1,"slum":48.7,"e":1},"sr":{"dw":53.6,"pp":18.5,"hh":2.9,"house":67.1,"own":70,"urb":65.8,"slum":15.8,"e":1},"ss":{"dw":28.8,"pp":6.0,"hh":4.8,"house":89.2,"own":70,"urb":21.7,"slum":94.2,"e":1},"st":{"dw":29.3,"pp":6.1,"hh":4.8,"house":65.4,"own":70,"urb":69.2,"slum":82.4,"e":1},"sv":{"dw":50.0,"pp":13.5,"hh":3.7,"house":62.2,"own":70,"urb":75.5,"slum":16.5,"e":1},"sy":{"dw":29.8,"pp":6.2,"hh":4.8,"house":64.0,"own":70,"urb":72.1,"slum":41.1,"e":1},"sz":{"dw":48.1,"pp":13.0,"hh":3.7,"house":86.7,"own":70,"urb":26.7,"slum":17.0,"e":1},"td":{"dw":28.8,"pp":6.0,"hh":4.8,"house":86.2,"own":70,"urb":27.6,"slum":82.0,"e":1},"tg":{"dw":28.8,"pp":6.0,"hh":4.8,"house":77.8,"own":70,"urb":44.4,"slum":38.5,"e":1},"th":{"dw":61.8,"pp":21.3,"hh":2.9,"house":68.6,"own":74.0,"urb":62.8,"slum":2.0,"e":1},"tj":{"dw":39.4,"pp":8.2,"hh":4.8,"house":86.9,"own":70,"urb":26.2,"slum":0.1,"e":1},"tl":{"dw":32.6,"pp":6.8,"hh":4.8,"house":85.6,"own":49.9,"urb":28.8,"slum":33.9,"e":1},"tm":{"dw":55.4,"pp":19.1,"hh":2.9,"house":76.5,"own":70,"urb":47.1,"slum":8.4,"e":1},"tn":{"dw":54.4,"pp":14.7,"hh":3.7,"house":64.7,"own":70,"urb":70.7,"slum":7.6,"e":1},"to":{"dw":38.9,"pp":10.5,"hh":3.7,"house":89.4,"own":70,"urb":21.2,"slum":0.3,"e":1},"tr":{"dw":101.9,"pp":28.3,"hh":3.6,"house":55.2,"own":56.9,"urb":89.5,"slum":14.1,"e":0},"tt":{"dw":76.3,"pp":26.3,"hh":2.9,"house":73.0,"own":76.0,"urb":54.0,"slum":8.6,"e":1},"tv":{"dw":35.5,"pp":7.4,"hh":4.8,"house":67.3,"own":70,"urb":65.4,"slum":50.9,"e":1},"tw":{"dw":null,"pp":null,"hh":4.0,"house":75.0,"own":83.9,"urb":null,"slum":0,"e":1},"tz":{"dw":28.8,"pp":6.0,"hh":4.8,"house":81.5,"own":70,"urb":36.9,"slum":70.1,"e":1},"ua":{"dw":64.0,"pp":17.3,"hh":3.7,"house":65.2,"own":70,"urb":69.6,"slum":1.1,"e":1},"ug":{"dw":28.8,"pp":6.0,"hh":4.8,"house":84.0,"own":70,"urb":31.9,"slum":52.7,"e":1},"us":{"dw":180.7,"pp":71.7,"hh":2.4,"house":59.9,"own":65.7,"urb":80.2,"slum":0.1,"e":0},"uy":{"dw":79.2,"pp":27.3,"hh":2.9,"house":52.1,"own":70,"urb":95.7,"slum":1.3,"e":1},"uz":{"dw":51.1,"pp":13.8,"hh":3.7,"house":74.5,"own":70,"urb":51.0,"slum":7.1,"e":1},"va":{"dw":null,"pp":null,"hh":4.0,"house":75.0,"own":70,"urb":null,"slum":0,"e":1},"vc":{"dw":56.5,"pp":19.5,"hh":2.9,"house":76.0,"own":70,"urb":48.0,"slum":2.8,"e":1},"ve":{"dw":48.1,"pp":16.6,"hh":2.9,"house":55.4,"own":70,"urb":89.3,"slum":25.7,"e":1},"vn":{"dw":58.5,"pp":15.8,"hh":3.7,"house":80.6,"own":89.7,"urb":38.8,"slum":32.5,"e":1},"vu":{"dw":32.6,"pp":6.8,"hh":4.8,"house":88.8,"own":70,"urb":22.3,"slum":3.1,"e":1},"ws":{"dw":39.2,"pp":10.6,"hh":3.7,"house":91.2,"own":70,"urb":17.5,"slum":34.6,"e":1},"xk":{"dw":65.1,"pp":17.6,"hh":3.7,"house":74.5,"own":70,"urb":50.9,"slum":0,"e":1},"ye":{"dw":28.8,"pp":6.0,"hh":4.8,"house":81.5,"own":70,"urb":37.0,"slum":44.2,"e":1},"za":{"dw":52.9,"pp":14.3,"hh":3.7,"house":68.1,"own":69.7,"urb":63.8,"slum":24.2,"e":1},"zm":{"dw":28.8,"pp":6.0,"hh":4.8,"house":77.0,"own":70,"urb":45.9,"slum":48.3,"e":1},"zw":{"dw":37.0,"pp":7.7,"hh":4.8,"house":79.8,"own":70,"urb":40.5,"slum":54.9,"e":1}},"JP":{"全国":[91.66,118.25,45.39,60.9,52.7,2.3,44.9,262.66,3403,null],"大阪府堺市":[82.91,103.55,47.37,60.1,47.3,2.3,50.3,140.72,2914,171650],"愛知県豊橋市":[101.85,129.48,48.41,63.0,61.6,4.4,33.5,243.61,2587,100572],"北海道旭川市":[99.04,127.6,54.28,59.3,56.9,3.1,39.6,293.22,1948,28317],"福岡県久留米市":[94.52,127.76,48.44,56.7,50.3,2.4,47.3,278.94,2471,86496],"神奈川県相模原市":[77.38,97.22,41.8,60.3,46.6,1.8,51.5,173.33,3764,226807],"宮城県石巻市":[110.22,136.4,50.95,67.4,71.3,2.0,26.6,346.3,1978,33265],"広島県福山市":[106.33,133.5,47.98,66.3,65.9,2.4,31.4,227.73,2730,70847],"新潟県長岡市":[126.39,153.07,47.22,72.9,71.6,1.6,26.6,320.71,2751,46033],"静岡県浜松市":[100.78,127.14,47.72,64.9,61.6,3.2,34.9,268.18,2778,90618],"熊本県熊本市":[84.71,116.97,47.13,51.9,45.9,2.5,51.3,343.39,2633,165392],"東京都区部":[60.04,86.6,39.09,41.0,20.8,1.6,77.2,142.55,6266,null]},"JP_HIST":{"1978":80.28,"1983":85.92,"1988":89.29,"1993":91.92,"1998":92.43,"2003":94.85,"2008":94.13,"2013":94.42,"2018":93.04,"2023":91.66},"JP_LOT_HIST":{"2003":296,"2008":285.27,"2013":280.7,"2018":266.84,"2023":262.66},"JP_APT_FLOORS":[[2,25.1],[5,37.4],[10,21.3],[14,11.6],[30,4.6]],"CN":{"四川省成都":[43.6,37.0],"河南省鄭州":[46.5,41.81],"湖南省長沙":[47.52,41.77],"広東省東莞":[33.84,29.59],"山東省青島":[39.1,37.7],"安徽省合肥":[46.1,37.7]},"CN_HIST":{"1978":[6.7,8.1],"1990":[13.7,17.8],"2000":[20.3,24.8],"2010":[31.6,34.1],"2018":[39.0,47.3],"2020":[36.52,46.8]},"IN":{"ウッタル・プラデーシュ州ラクナウ":[45.9,72.0,13.9],"マハーラーシュトラ州プネー":[41.9,66.9,23.2],"ビハール州パトナ":[49.9,72.6,10.6],"タミル・ナードゥ州マドゥライ":[42.1,53.3,16.5],"西ベンガル州コルカタ":[36.7,74.2,22.0],"ラージャスターン州ジャイプル":[50.7,69.8,12.1]},"DE":{"ノルトライン＝ヴェストファーレン州ドルトムント":54.8,"バイエルン州ニュルンベルク":57.4,"ザクセン州ライプツィヒ":48.6,"ニーダーザクセン州ハノーファー":60.6,"ヘッセン州カッセル":58.0},"US":{"オハイオ州デイトン":[2175,794],"テキサス州エルパソ":[1808,794],"ジョージア州メイコン":[1874,794],"ミシガン州グランドラピッズ":[2175,794],"オレゴン州セーラム":[1653,526],"ペンシルベニア州アレンタウン":[2019,794]}};

// ===== 住まいを統計に合わせる（国・地域・年代・暮らしの段階）=====
// homeStat({cc, city, lvl(1-30), year, age, fam, r}) → { type:'house'|'row'|'flat'|'hut', floor, lot, own, bldgFloors, ldk, landTier, src:'統計'|'推計' }
(function(){
const D=window.HS_DATA;
// 標準正規分布の逆関数（近似）
function zOf(p){ p=Math.min(.995,Math.max(.005,p)); const a=[-39.69683028665376,220.9460984245205,-275.9285104469687,138.357751867269,-30.66479806614716,2.506628277459239], b=[-54.47609879822406,161.5858368580409,-155.6989798598866,66.80131188771972,-13.28068155288572], c=[-.007784894002430293,-.3223964580411365,-2.400758277161838,-2.549732539343734,4.374664141464968,2.938163982698783], d=[.007784695709041462,.3224671290700398,2.445134137142996,3.754408661907416];
  const q=Math.min(p,1-p); let x; if(q<.02425){ const t=Math.sqrt(-2*Math.log(q)); x=(((((c[0]*t+c[1])*t+c[2])*t+c[3])*t+c[4])*t+c[5])/((((d[0]*t+d[1])*t+d[2])*t+d[3])*t+1); return p<.5?x:-x; }
  const t=p-.5, s=t*t; return (((((a[0]*s+a[1])*s+a[2])*s+a[3])*s+a[4])*s+a[5])*t/(((((b[0]*s+b[1])*s+b[2])*s+b[3])*s+b[4])*s+1); }
function interp(tab,y){ const ks=Object.keys(tab).map(Number).sort((a,b)=>a-b); if(y<=ks[0]) return {v:tab[ks[0]],lo:true}; if(y>=ks[ks.length-1]) return {v:tab[ks[ks.length-1]]};
  for(let i=1;i<ks.length;i++) if(y<=ks[i]){ const t=(y-ks[i-1])/(ks[i]-ks[i-1]), A=tab[ks[i-1]], B=tab[ks[i]]; return {v:Array.isArray(A)?A.map((x,k)=>x+(B[k]-x)*t):A+(B-A)*t}; } }
// 年代の伸び：日本・中国は統計の表、それ以外は 1年1.2%（推計）
function yearFactor(cc,year,urban){ if(cc==='jp'){ const h=interp(D.JP_HIST,year); let v=h.v/91.66; if(year<1978) v=Math.max(.5,(80.28-.9*(1978-year))/91.66); return v; }
  if(cc==='cn'){ const h=interp(D.CN_HIST,Math.max(1978,year)); const now=D.CN_HIST[2020]; let v=urban?h.v[0]/now[0]:h.v[1]/now[1]; if(year<1978) v*=.95; return v; }
  return Math.max(.4,Math.exp(-.012*Math.max(0,2020-year))); }
const LDK_M2=[[0,28],[1,40],[2,55],[3,72],[4,95],[5,125],[6,160],[7,200],[8,260]];
function ldkOf(m2){ let n=0; for(const [k,v] of LDK_M2) if(m2>=v) n=k; return n; }
const LAND_M2=[20,26,34,45,59,77,100,131,171,224,293,383,500,654,855,1117,1460,1909,2495,3261,4262,5571,7282,9518,12441,16261,21254,27781,36312,46755];
function landTier(m2){ let best=0; for(let i=0;i<30;i++) if(Math.abs(Math.log(m2/LAND_M2[i]))<Math.abs(Math.log(m2/LAND_M2[best]))) best=i; return best+1; }

window.homeStat=function(o){ const cc=o.cc, city=o.city||'', r=o.r, year=o.year||2020, age=o.age||40, fam=o.fam||3;
  const p=(Math.max(1,Math.min(30,o.lvl))-.5)/30, z=zOf(p);
  const C=D.C[cc]||D.C.jp; let est=!!C.e; let urban=true;
  // 地域ごとの基準：住まいの平均の広さ（持ち家・借家）、一戸建ての割合、持ち家率、土地
  let mOwn, mRent, houseShare, own, lotMean, slum=0, aptFloors=D.JP_APT_FLOORS, note='';
  if(cc==='jp'){ const J=D.JP[city]||D.JP['全国']; mOwn=J[1]; mRent=J[2]; own=J[3]; houseShare=(J[4]+J[5])/100; lotMean=J[7]*(year<2003?interp(D.JP_LOT_HIST,2003).v/262.66*1.0:interp(D.JP_LOT_HIST,year).v/262.66); est=false; }
  else if(cc==='cn'){ const pr=D.CN[city]; const pp=pr?pr[1]:36.52; const hh=2.49; mOwn=pp*hh*1.08; mRent=pp*hh*.7; own=68.4; houseShare=.25; lotMean=180; est=!pr; note='lot推計'; }
  else if(cc==='in'){ const s=D.IN[city]; const dw=s?s[0]:46.1; mOwn=dw*1.1; mRent=dw*.75; own=s?s[1]:69; slum=s?s[2]/100:.17; houseShare=.6; lotMean=dw*1.6; est=false; }
  else if(cc==='de'){ const s=D.DE[city]; const dw=94*(s?s/55.4:1); mOwn=dw*1.35; mRent=dw*.75; own=47.2; houseShare=.414; lotMean=600; est=false; note='lot推計'; }
  else if(cc==='us'){ const s=D.US[city]; const sf=(s?s[0]:1900)*.0929; mOwn=sf; mRent=90; own=65.7; houseShare=.67; lotMean=s?s[1]:794; est=false; note='apt・一戸建割合 推計'; }
  else { const dw=C.dw||C.pp*C.hh; mOwn=dw*1.2; mRent=dw*.7; own=C.own; houseShare=C.house/100; slum=(C.slum||0)/100*((C.urb||50)/100); lotMean=dw*(C.urb>70?1.8:3.5); }
  const yf=yearFactor(cc,year,urban); mOwn*=yf; mRent*=yf;
  // 持ち家か借家か（豊かさが上ほど持ち家。若いうちは借家が多い）
  const youth=age<25?-.35:age<30?-.2:age<35?-.08:0; const pOwn=Math.min(.97,Math.max(.03,own/100+.05+(p-.5)*.7+youth));
  const isOwn=r()<pOwn;
  // 一戸建てか集合住宅か
  const o1=own/100; const pHouse=Math.min(.98,Math.max(.02,houseShare+(isOwn?.5*(1-o1):-.5*o1)+(cc==='jp'||cc==='cn'||cc==='kr'?(p-.5)*.2:(p-.5)*.4)));
  let type=r()<pHouse?'house':'flat';
  // とても貧しい暮らし（スラム・土の家）
  if(slum>0&&p<slum*1.1) type='hut';
  // 広さ：平均を中心に、豊かさの順位で広くなる（ばらつき σ=0.45）
  const sig=.45, base=(isOwn?mOwn*.92:mRent*1.22)*Math.exp(-sig*sig/2); let floor=base*Math.exp(sig*z)*(type==='flat'&&isOwn?.75:1)*(type==='hut'?.45:1);
  floor=Math.max(9,Math.round(floor));
  let lot=null, bldgFloors=type==='house'?(floor>140?2:floor>70&&r()<.6?2:1):null;
  if(type==='house'){ const sl=.5; lot=Math.round(lotMean*.92*Math.exp(-sl*sl/2)*Math.exp(sl*(z*.8+(r()-.5)*.6))); lot=Math.max(Math.round(floor/(bldgFloors||1)*1.25),lot); }
  if(type==='flat'){ let u=r()*100, acc=0; for(const [f,w] of aptFloors){ acc+=w; if(u<=acc){ bldgFloors=f; break; } } if(p>.85&&r()<.5) bldgFloors=Math.max(bldgFloors,20+Math.floor(r()*40)); }
  const ldk=ldkOf(floor);
  return { type, own:isOwn, floor, lot, bldgFloors, ldk, landTier:lot?landTier(lot):null, est, note }; };
window.HS_LAND_M2=LAND_M2;
})();

// ===== 思い出の LIFE BOOK：家の見た目（部品の組み合わせ）＋ 広い敷地の豪邸・宮殿 =====
// bkhouse.js のあとに読む。houseDraw を置きかえる。
(function(){
const pk=(r,a)=>a[Math.floor(r()*a.length)];
const wpk=(r,o)=>{ let s=0; for(const k in o) s+=o[k]; let u=r()*s; for(const k in o){ u-=o[k]; if(u<=0) return k; } return Object.keys(o)[0]; };
// ---- 部品の表 ----
const WALLS=['#F3E6D0','#E8EEF3','#F6D9C8','#E6F0E0','#FFFFFF','#EFE3C9','#F7F1E6','#DCD3C4','#C9CED3','#F4C7B8','#F9E79F','#BFD8E8','#CFE3C6','#E8C9D8','#D8B48A','#B5654A','#8E3B32','#F2B279','#7FA7C9','#3E6A8A','#2F4F4F','#E0A3A3','#A7C4A0','#FFE5B4','#E9D8FD','#C2B280','#9C8468','#FAD7A0','#D6EAF8','#5D6D7E'];
const ROOFC=['#B5382F','#4E5A52','#3D5A80','#7A4A2E','#5A5A5A','#2B2B33','#8E4A3A','#C46A3A','#3E6A4E','#6B7F99','#A0522D','#1F3A5F','#7D8C88','#D4A24C'];
const DOORC=['#7A5A3E','#5A3A26','#B5382F','#2F4F7A','#3E6A4E','#FFFFFF','#2B2B33','#E2B23A','#8E6CB0','#C98E5E'];
const MAT=['plain','brick','siding','stone','timber','stucco'];
const ROOF=['gable','hip','flat','mansard','curved','dome','shed'];
const WIN=['square','tall','arch','shutter','bay','round','french'];
const DOOR=['plain','double','arch','canopy'];
const FENCE=['none','picket','hedge','stone','iron'];
const REG={
  jp:{mat:{plain:3,siding:3,timber:2},roof:{gable:4,hip:4,flat:1},roofC:[1,3,4,5,9,12],win:{square:4,tall:2,shutter:1,bay:1},fence:{hedge:3,stone:2,none:2,iron:1},walls:[0,1,4,6,7,8,26,28]},
  ea:{mat:{plain:3,brick:2,stucco:1},roof:{curved:3,hip:3,flat:2},roofC:[0,1,4,5,8,6],win:{square:4,tall:2},fence:{stone:2,iron:2,none:1},walls:[0,1,4,7,8,15,26]},
  sea:{mat:{plain:3,siding:2,stucco:2},roof:{hip:4,gable:2,curved:2},roofC:[0,7,10,4,8],win:{square:3,shutter:3,tall:1},fence:{none:3,hedge:2,iron:1},walls:[0,3,4,10,11,12,23,27]},
  sa:{mat:{plain:3,stucco:3},roof:{flat:5,dome:1,hip:1},roofC:[0,7,10,4],win:{square:3,arch:2,shutter:2},fence:{none:2,stone:2,iron:2},walls:[9,10,11,12,13,17,18,23,24]},
  mena:{mat:{stucco:4,stone:3},roof:{flat:5,dome:3},roofC:[13,4,7,11],win:{arch:5,square:2,tall:1},fence:{stone:4,iron:1},walls:[0,4,5,6,25,27,14]},
  af:{mat:{plain:3,stucco:3,brick:1},roof:{flat:3,shed:3,hip:2},roofC:[4,7,10,5,0],win:{square:4,shutter:2},fence:{none:3,stone:1,hedge:1},walls:[5,9,10,12,14,17,23,25,27]},
  eu:{mat:{brick:4,stone:3,stucco:3,timber:2,plain:1},roof:{gable:4,hip:3,mansard:2},roofC:[0,1,3,4,6,7,9,10],win:{tall:3,shutter:3,square:2,french:2,bay:1,arch:1},fence:{hedge:3,iron:2,stone:2,picket:1},walls:[0,4,5,6,7,15,16,17,20,23,27]},
  nord:{mat:{siding:6,plain:1},roof:{gable:6,shed:1},roofC:[5,1,0,4,6],win:{square:4,tall:2,shutter:1},fence:{picket:3,none:2},walls:[16,15,10,4,19,18,22,29]},
  ru:{mat:{siding:3,brick:3,plain:2},roof:{gable:4,hip:2},roofC:[8,2,4,0,9],win:{shutter:3,square:3,tall:1},fence:{picket:3,iron:1,none:1},walls:[0,1,10,11,12,18,22]},
  la:{mat:{stucco:5,plain:2},roof:{flat:3,gable:2,hip:2},roofC:[7,10,0,4],win:{square:3,arch:2,shutter:2,french:1},fence:{iron:3,stone:2,none:1},walls:[9,10,11,12,13,17,18,23,24,21,27]},
  na:{mat:{siding:5,brick:3,stone:1,plain:1},roof:{gable:4,hip:4,mansard:1},roofC:[1,3,4,5,9,11],win:{shutter:4,square:3,bay:2,tall:1},fence:{picket:3,none:3,hedge:1},walls:[0,1,4,6,7,8,18,22,28,29]},
  oc:{mat:{siding:3,plain:3,brick:2},roof:{hip:5,gable:2,flat:1},roofC:[4,5,1,8,9],win:{square:4,bay:2,french:1},fence:{none:3,picket:2,hedge:2},walls:[0,1,4,6,7,11,12,28]} };
// ---- 土地の大きさ 30種（暮らしの段階に合わせる。30番目は東京ドームくらい）----
const LAND_M2=[20,26,34,45,59,77,100,131,171,224,293,383,500,654,855,1117,1460,1909,2495,3261,4262,5571,7282,9518,12441,16261,21254,27781,36312,46755];
window.landPick=function(h,lvl,r,city){ if(h.lotM2&&h.t!=='palace'&&h.t!=='villa'){ const m2=h.lotM2; let i=0; for(let k=0;k<30;k++) if(Math.abs(Math.log(m2/LAND_M2[k]))<Math.abs(Math.log(m2/LAND_M2[i]))) i=k; const tsubo=Math.round(m2/3.3058); const W=Math.round(9+23*Math.pow(i/29,1.4)); return { i:i+1, m2, tsubo, W:Math.max(10,W), D:Math.max(8,Math.round(W*.8)), label:'土地 約'+m2.toLocaleString()+'㎡（'+tsubo.toLocaleString()+'坪）' }; }
  let i=Math.max(0,Math.min(29,lvl+Math.floor(r()*3)-1)); if(city) i=Math.max(0,i-3); if(h.t==='house'||h.t==='shack'){ if(['jp','ea','eu','sea','sa'].includes(h.st)) i-=4; i=Math.max(0,i-2); }
  if(h.t==='palace') i=29; else if(h.t==='villa') i=Math.max(22,Math.min(28,i)); else i=Math.min(i,h.t==='house'?22:12);
  const m2=LAND_M2[i]; const tsubo=Math.round(m2/3.3058); const W=Math.round(9+23*Math.pow(i/29,1.4)), D=Math.round(W*.8);
  return { i:i+1, m2, tsubo, W:Math.max(10,W), D:Math.max(8,D), label:(i===29?'東京ドームくらいの敷地（約4万7千㎡）':'土地 約'+m2.toLocaleString()+'㎡（'+tsubo.toLocaleString()+'坪）') }; };
// 家ごとの見た目（seed で決まる）
window.houseLook=function(r,st,lvl){ const R=REG[st]||REG.eu; const lk={
    wall:r()<.75?WALLS[pk(r,R.walls)]:pk(r,WALLS), mat:wpk(r,R.mat), roof:wpk(r,R.roof), roofC:r()<.8?ROOFC[pk(r,R.roofC)]:pk(r,ROOFC),
    win:wpk(r,R.win), door:pk(r,DOOR), doorC:pk(r,DOORC), fence:wpk(r,R.fence), shutC:pk(r,['#3E6A4E','#2F4F7A','#B5382F','#FFFFFF','#2B2B33','#8A6142']),
    chimney:['eu','nord','na','ru','oc'].includes(st)&&r()<.6, balcony:r()<.45, porch:['na','oc','la','sea'].includes(st)?r()<.6:r()<.2, garage:lvl>=10&&r()<.5,
    solar:lvl>=12&&r()<.25, flower:r()<.4, awning:r()<.15, engawa:st==='jp'&&r()<.5, stilts:st==='sea'&&lvl<=8&&r()<.5, trees:Math.floor(r()*4), trimC:pk(r,['#FFFFFF','#F3EDE2','#5A3A26','#2B2B33','#D4AF37','#8A8A8A']) };
  if(lk.roof==='dome'&&!['mena','sa'].includes(st)) lk.roof='flat';
  return lk; };
// 何通りあるか（見本用）
window.houseLookCount=function(st){ const R=REG[st]||REG.eu; const n=o=>Object.keys(o).length;
  return (R.walls.length+WALLS.length)*n(R.mat)*n(R.roof)*(R.roofC.length+ROOFC.length)*n(R.win)*DOOR.length*DOORC.length*n(R.fence)*6*6*Math.pow(2,8)*4; };
const biomeOf=st=>({sea:'trop',la:'trop',af:'trop',sa:'trop',mena:'arid',nord:'cold',ru:'cold'}[st]||'temp');

// 壁の模様
function texture(S,x,y,z,W,D,H,lk){ const dk=bkShade(lk.wall,.86);
  if(lk.mat==='siding'||lk.mat==='brick'){ const gap=lk.mat==='siding'?.3:.22; for(let h=gap;h<H-.05;h+=gap){ B(S,x,y+D-.005,z+h,W,.02,.03,dk); B(S,x+W-.005,y,z+h,.02,D,.03,dk); } }
  if(lk.mat==='stone'){ for(let i=0;i<Math.floor(W*H/1.2);i++){ const a=(i*.37)%1, b=(i*.61)%1; B(S,x+a*(W-.5),y+D-.005,z+b*(H-.3),.45,.02,.25,dk); } }
  if(lk.mat==='timber'){ const beam='#4A3326'; for(let k=0;k<=Math.floor(W/1.2);k++) B(S,x+k*1.2,y+D-.005,z,.12,.03,H,beam); B(S,x,y+D-.005,z+H/2,W,.03,.12,beam); for(let k=0;k<=Math.floor(D/1.2);k++) B(S,x+W-.005,y+k*1.2,z,.03,.12,H,beam); }
}
// 窓 1つ（正面 y+D の面）
function winF(S,x,y,z,lk,col){ col=col||'#CFE8F7'; const t=lk.trimC;
  if(lk.win==='square'){ B(S,x-.06,y,z-.06,.72,.05,.72,t); B(S,x,y+.01,z,.6,.05,.6,col); }
  if(lk.win==='tall'){ B(S,x-.05,y,z-.15,.6,.05,1.05,t); B(S,x,y+.01,z-.1,.5,.05,.95,col); }
  if(lk.win==='arch'){ B(S,x,y+.01,z-.1,.55,.05,.8,col); B(S,x+.1,y+.01,z+.7,.35,.05,.15,col); B(S,x-.06,y,z+.85,.67,.05,.1,t); }
  if(lk.win==='shutter'){ B(S,x,y+.01,z,.55,.05,.7,col); B(S,x-.28,y+.02,z,.24,.05,.7,lk.shutC); B(S,x+.59,y+.02,z,.24,.05,.7,lk.shutC); }
  if(lk.win==='bay'){ B(S,x-.1,y,z-.1,.8,.35,.85,lk.wall); B(S,x,y+.35,z,.6,.03,.65,col); B(S,x-.15,y-.05,z+.75,.9,.45,.1,lk.roofC); }
  if(lk.win==='round'){ B(S,x+.08,y,z+.08,.5,.05,.5,t); B(S,x+.15,y+.01,z+.15,.36,.05,.36,col); }
  if(lk.win==='french'){ B(S,x,y+.01,z-.3,.6,.05,1.15,col); B(S,x-.1,y+.05,z-.3,.8,.25,.06,'#555'); B(S,x-.1,y+.28,z-.3,.8,.03,.4,'#555'); }
  if(lk.flower&&lk.win!=='french'&&lk.win!=='bay'){ B(S,x,y+.05,z-.15,.6,.18,.12,'#8A6142'); B(S,x+.05,y+.08,z-.03,.5,.12,.1,pk(()=>((x*7+z)%1+1)%1,['#E05A4E','#F49AC1','#FFD36E'])); }
}
// 窓（右の面 x+W）
function winR(S,x,y,z,lk,col){ B(S,x,y-.06,z-.06,.05,.72,.72,lk.trimC); B(S,x+.01,y,z,.05,.6,.6,col||'#CFE8F7'); }
// 屋根
function roofDraw(S,x,y,z,W,D,lk){ const c=lk.roofC;
  if(lk.roof==='gable') scRoofGable(S,x-.1,y-.1,z,W+.2,D+.2,c,3);
  else if(lk.roof==='hip'){ for(let i=0;i<4;i++){ const k=i*.4; if(W-2*k<.4||D-2*k<.4) break; B(S,x-.25+k,y-.25+k,z+i*.32,W+.5-2*k,D+.5-2*k,.33,i?bkShade(c,1+i*.04):c); } }
  else if(lk.roof==='flat'){ B(S,x-.05,y-.05,z,W+.1,D+.1,.15,bkShade(lk.wall,.9)); B(S,x-.05,y+D-.1,z+.15,W+.1,.15,.35,lk.wall); B(S,x+W-.1,y-.05,z+.15,.15,D+.1,.35,lk.wall); if(lk.solar) B(S,x+.5,y+.5,z+.2,W*.4,D*.4,.1,'#2F4F7A'); }
  else if(lk.roof==='mansard'){ B(S,x-.2,y-.2,z,W+.4,D+.4,.9,c); B(S,x+.2,y+.2,z+.9,W-.4,D-.4,.25,bkShade(c,1.1)); for(let k=0;k<Math.floor(W/1.3);k++){ B(S,x+.4+k*1.3,y+D+.1,z+.25,.45,.15,.5,lk.wall); B(S,x+.5+k*1.3,y+D+.26,z+.35,.25,.02,.3,'#CFE8F7'); } }
  else if(lk.roof==='curved'){ for(let i=0;i<3;i++){ const k=i*.45; B(S,x-.4+k,y-.4+k,z+i*.35,W+.8-2*k,D+.8-2*k,.3,i?bkShade(c,1+i*.04):c); } B(S,x-.5,y-.5,z+.1,.3,.3,.4,c); B(S,x+W+.2,y-.5,z+.1,.3,.3,.4,c); B(S,x-.5,y+D+.2,z+.1,.3,.3,.4,c); B(S,x+W+.2,y+D+.2,z+.1,.3,.3,.4,c); B(S,x+W/2-.4,y+D/2-.2,z+1.05,.8,.4,.2,'#D4AF37'); }
  else if(lk.roof==='dome'){ B(S,x-.05,y-.05,z,W+.1,D+.1,.15,bkShade(lk.wall,.9)); const m=Math.min(W,D)*.55, cx=x+W/2, cy=y+D/2; [1,.85,.62,.35].forEach((f,i)=>B(S,cx-m*f/2,cy-m*f/2,z+.15+i*.3,m*f,m*f,.3,i===3?'#D4AF37':c)); }
  else if(lk.roof==='shed'){ for(let i=0;i<4;i++) B(S,x-.15,y-.15+i*(D+.3)/4,z+(3-i)*.18,W+.3,(D+.3)/4+.01,.2,c); }
  if(lk.chimney&&lk.roof!=='flat'&&lk.roof!=='dome') B(S,x+W*.72,y+D*.3,z,.45,.45,1.4,lk.mat==='brick'?'#8E3B32':'#8A8A8A');
}
function fenceDraw(S,lk,x0,y0,W,D){ const f=lk.fence; if(f==='none') return; const c={picket:'#FFFFFF',hedge:'#4E9A4A',stone:'#B8AFA0',iron:'#2B2B33'}[f], h={picket:.6,hedge:.8,stone:.7,iron:.9}[f];
  S.begin(y0+D+x0+W); for(let x=x0;x<x0+W;x+=1){ if(Math.abs(x+.5-(x0+W/2))<1) continue; B(S,x,y0+D,0,f==='iron'||f==='picket'?.12:1,.15,h,c); if(f==='iron'||f==='picket') B(S,x,y0+D,h*.6,1,.1,.08,c); } S.end();
  S.begin(x0+W+y0); for(let y=y0;y<y0+D;y+=1){ B(S,x0+W,y,0,.15,f==='iron'||f==='picket'?.12:1,h,c); if(f==='iron'||f==='picket') B(S,x0+W,y,h*.6,.1,1,.08,c); } S.end(); }

// ---- ふつうの家（一戸建て・平屋）----
function houseBody(S,h,lk,st){ const fl=h.t==='shack'?1:h.floors, W=h.t==='shack'?3.6:Math.min(5.6,2.8+h.ldk*.55), D=h.t==='shack'?2.4:3, x0=-3.2, y0=-4.4, FH=1.2, z0=lk.stilts?.9:0;
  if(lk.stilts){ S.begin(-8); for(const [a,b] of [[0,0],[W-.2,0],[0,D-.2],[W-.2,D-.2]]) B(S,x0+a,y0+b,0,.2,.2,.9,'#8A6142'); S.end(); }
  if(lk.garage){ S.begin(x0+W+y0+1); B(S,x0+W+.05,y0+.6,0,2.2,2.4,1.1,lk.wall); B(S,x0+W+.25,y0+3.01,0,1.8,.04,.9,'#D8D8D8'); for(let k=1;k<5;k++) B(S,x0+W+.25,y0+3.03,k*.18,1.8,.02,.02,'#AAA'); B(S,x0+W-.05,y0+.5,1.1,2.4,2.6,.15,lk.roofC); S.end(); }
  S.begin(-4); B(S,x0,y0,z0,W,D,fl*FH,lk.wall); texture(S,x0,y0,z0,W,D,fl*FH,lk);
  for(let f=0;f<fl;f++){ for(let k=0;k<Math.floor((W-.4)/1.25);k++){ if(f===0&&Math.abs(x0+.5+k*1.25+.3-(x0+W/2))<.7) continue; winF(S,x0+.45+k*1.25,y0+D,z0+f*FH+.35,lk); } winR(S,x0+W,y0+.7,z0+f*FH+.35,lk); if(D>2.6) winR(S,x0+W,y0+1.9,z0+f*FH+.35,lk); }
  if(lk.balcony&&fl>=2){ B(S,x0+W*.2,y0+D,FH*1+z0,W*.6,.6,.1,lk.trimC); B(S,x0+W*.2,y0+D+.55,FH+z0+.1,W*.6,.05,.45,lk.trimC); }
  if(lk.awning) B(S,x0+.2,y0+D,z0+1.05,W-.4,.5,.08,pk(()=>.3,['#E05A4E','#3D6FB0','#3E7F6A']));
  roofDraw(S,x0,y0,z0+fl*FH,W,D,lk);
  // 玄関
  const dx=x0+W/2-.4, dy=y0+D; const dw=lk.door==='double'?1.1:.8; B(S,dx,dy,z0,dw,.05,1,lk.doorC); if(lk.door==='arch') B(S,dx+.15,dy,z0+1,dw-.3,.05,.15,lk.doorC);
  if(lk.door==='canopy'||lk.porch){ B(S,dx-.4,dy,z0+1.25,dw+.8,.8,.1,lk.roofC); if(lk.porch){ B(S,dx-.35,dy+.65,0,.12,.12,1.25+z0,lk.trimC); B(S,dx+dw+.25,dy+.65,0,.12,.12,1.25+z0,lk.trimC); B(S,dx-.45,dy,0,dw+.9,.85,.12,'#C8BEB0'); } }
  if(lk.engawa){ B(S,x0,y0+D,.3,W,.6,.1,'#B08463'); }
  B(S,dx,dy+.05,0,dw,.4,.1+z0*0,'#BDB5A8'); if(z0) for(let i=0;i<3;i++) B(S,dx,dy+.1+i*.25,0,dw,.25,z0*(1-i/3),'#8A6142');
  S.end(); return {x0,y0,W,D}; }

// ---- 豪邸（プール付き）広い敷地 ----
function villaDraw(S,h,lk0,st,r){ const lk=Object.assign({},lk0,{ wall:pk(r,['#FFFFFF','#F7F1E6','#F3E6D0','#EFE3C9','#FAD7A0','#E8EEF3']), mat:pk(r,['stucco','stone','plain']), win:pk(r,['tall','french','arch']), trimC:pk(r,['#FFFFFF','#D4AF37','#F3EDE2']), roof:['mena','sa'].includes(st)?pk(r,['flat','dome']):pk(r,['hip','flat','mansard','gable']) }); const LD=h.land; const L={x0:-Math.max(10,LD.W/2),y0:-12-Math.max(0,(LD.D-16)*.3),W:Math.max(20,LD.W),D:Math.max(16,LD.D)}; lotDraw(S,null,L,st,r,'#9FD884',[[-10,-12,10,4]]);
  const bi=biomeOf(st)==='cold'?'temp':biomeOf(st);
  // 生け垣と門
  S.begin(10); for(let x=L.x0;x<L.x0+L.W;x+=1){ if(x>=-2&&x<1) continue; B(S,x,L.y0+L.D-.8,0,1,.8,1,'#3F8A4A'); } B(S,-2.3,L.y0+L.D-.9,0,.5,.9,1.6,lk.trimC); B(S,1,L.y0+L.D-.9,0,.5,.9,1.6,lk.trimC); B(S,-1.8,L.y0+L.D-.5,1.2,2.8,.1,.12,'#2B2B33'); S.end();
  S.begin(L.x0+L.W+L.y0); for(let y=L.y0;y<L.y0+L.D-1;y+=1) B(S,L.x0+L.W-.8,y,0,.8,1,1,'#3F8A4A'); S.end();
  // 車寄せの道
  B(S,-1.6,-3,0,2.4,L.y0+L.D-.8+3,.04,'#E2DCCD'); B(S,-4,-5,0,7.2,2,.04,'#E2DCCD');
  // 家（大きい）
  const W=8.5, D=4, x0=-6, y0=-10, fl=h.floors, FH=1.3; S.begin(-14); B(S,x0,y0,0,W,D,fl*FH,lk.wall); texture(S,x0,y0,0,W,D,fl*FH,lk);
  for(let f=0;f<fl;f++){ for(let k=0;k<7;k++){ if(f===0&&k===3) continue; winF(S,x0+.4+k*1.18,y0+D,f*FH+.35,lk); } for(let k=0;k<3;k++) winR(S,x0+W,y0+.5+k*1.2,f*FH+.35,lk); }
  B(S,x0+1,y0+D,FH,W-2,.8,.12,lk.trimC); B(S,x0+1,y0+D+.75,FH+.12,W-2,.05,.45,lk.trimC);
  for(let k=0;k<4;k++) B(S,x0+W/2-1.5+k*.95,y0+D+.7,0,.18,.18,FH,lk.trimC);
  roofDraw(S,x0,y0,fl*FH,W,D,lk); B(S,x0+W/2-.6,y0+D,0,1.2,.05,1.1,lk.doorC); S.end();
  // 別棟（ゲストハウス）
  S.begin(-6); B(S,4,-11,0,4,3,1.3,lk.wall); for(let k=0;k<3;k++) winF(S,4.3+k*1.2,-8,.35,lk); roofDraw(S,4,-11,1.3,4,3,lk); S.end();
  // 大きなプールと小さなジャグジー
  const px=2, py=-4.6; B(S,px,py,-.5,6.4,3.6,.52,'#6EC3E8'); B(S,px+.6,py+.6,.02,5.2,.06,.01,'#A8E1F5'); B(S,px+1,py+2,.02,4,.06,.01,'#A8E1F5');
  B(S,px-.2,py-.2,0,6.8,.2,.08,'#FFFFFF'); B(S,px-.2,py+3.6,0,6.8,.2,.08,'#FFFFFF'); B(S,px-.2,py,0,.2,3.6,.08,'#FFFFFF'); B(S,px+6.4,py,0,.2,3.6,.08,'#FFFFFF');
  B(S,px+5,py+4.2,-.3,1.4,1.4,.32,'#9ADCF0'); B(S,px+4.9,py+4.1,0,1.6,1.6,.05,'#FFFFFF');
  for(let i=0;i<4;i++){ S.begin(px+.3+i*1.5+py-1.4); B(S,px+.3+i*1.5,py-1.5,0,.6,1.2,.25,'#FFFFFF'); B(S,px+.3+i*1.5,py-1.5,.25,.6,.3,.4,'#FFFFFF'); S.end(); }
  S.begin(px+7+py); B(S,px+6.9,py-1,0,.1,.1,1.8,'#888'); B(S,px+6,py-1.9,1.8,1.9,1.9,.15,'#E05A4E'); S.end();
  // テニスコート
  B(S,-9.4,-3.6,0,6,4,.04,'#3E8A5A'); B(S,-9,-3.2,.045,5.2,3.2,.01,'#4FA06A'); B(S,-6.45,-3.6,.04,.08,4,.3,'#FFFFFF'); B(S,-9,-1.65,.05,5.2,.05,.01,'#FFFFFF');
  // ガレージと車
  S.begin(-12); B(S,L.x0+.3,-11.6,0,3.4,3,1.4,lk.wall); for(let k=0;k<2;k++) B(S,L.x0+.5+k*1.6,-8.59,0,1.4,.04,1.1,'#D8D8D8'); B(S,L.x0+.2,-11.7,1.4,3.6,3.2,.15,lk.roofC); S.end();
  car(S,-3.5,-4.4,'#1F1F24'); car(S,-.2,1,pk(r,['#B5382F','#FFFFFF','#2F4F7A','#C9CED3']));
  // 木
  const T=bi==='arid'?'trop':bi; [[-9,4],[-6,4],[4,2],[7,2],[8.5,-1],[-9.2,-7],[8.6,-6.5]].forEach(([x,y])=>bkTree(S,x,y,T,1));
  for(let i=0;i<5;i++) B(S,-8.6+i*1.2,1,0,.9,.9,.3,pk(()=>((i*.37)%1),['#E05A4E','#F49AC1','#FFD36E','#C7B8EA']));
  return L; }

// ---- 宮殿：東京ドームくらいの敷地 ----
function palaceDraw(S,h,lk,st,r){ const L={x0:-16,y0:-20,W:32,D:28}; ground(S,L,'#8FD07A');
  const gold='#D4AF37', ivory='#F7F0DE', cream='#EFE4C8', stone='#E6DCC6', red='#B5262E';
  const roofCol=['mena','sa'].includes(st)?'#2F6E8F':['ea','sea'].includes(st)?'#C8A03A':st==='ru'?'#3E7F6A':'#5C6E86';
  // 外の塀（金の飾り）と大きな門
  const wall=(x,y,w,d)=>{ B(S,x,y,0,w,d,1.1,cream); B(S,x-.05,y-.05,1.1,w+.1,d+.1,.12,gold); };
  S.begin(-40); wall(L.x0,L.y0,L.W,.4); wall(L.x0,L.y0,.4,L.D); S.end();
  S.begin(L.x0+L.W+L.y0); wall(L.x0+L.W-.4,L.y0,.4,L.D); S.end();
  S.begin(L.y0+L.D+10); wall(L.x0,L.y0+L.D-.4,L.W/2-2.2,.4); wall(2.2,L.y0+L.D-.4,L.W/2-2.2,.4);
  for(const gx of [-2.6,1.8]){ B(S,gx,L.y0+L.D-.7,0,.8,.8,2.6,ivory); B(S,gx-.1,L.y0+L.D-.8,2.6,1,1,.2,gold); B(S,gx+.25,L.y0+L.D-.45,2.8,.3,.3,.4,gold); }
  for(let k=0;k<9;k++) B(S,-1.8+k*.43,L.y0+L.D-.35,0,.06,.06,2,gold); B(S,-1.8,L.y0+L.D-.35,1.9,3.6,.06,.12,gold);
  S.end();
  // 長い道と赤いじゅうたん
  B(S,-2,-6,0,4,L.y0+L.D+6,.05,stone); B(S,-.6,-8.5,.06,1.2,6.5,.02,red);
  // 並木
  for(let y=-4;y<L.y0+L.D-2;y+=2.6){ bkTree(S,-3.6,y,'cold',1); bkTree(S,3,y,'cold',1); }
  // 金の像を道ぞいに
  for(let y=-3;y<5;y+=4){ for(const sx of [-2.6,2.2]){ S.begin(sx+y+.3); B(S,sx,y,0,.5,.5,.6,ivory); B(S,sx+.1,y+.1,.6,.3,.3,.8,gold); B(S,sx+.05,y+.05,1.4,.4,.4,.3,gold); S.end(); } }
  // 大きな噴水
  const fx=-2.5, fy=-1.2; S.begin(fx+fy+3); B(S,fx-1.5,fy-1.5,0,8,8,.5,ivory); B(S,fx-1.2,fy-1.2,.5,7.4,7.4,.02,'#79CBEA');
  B(S,fx+1.5,fy+1.5,.5,2,2,1.2,ivory); B(S,fx+.9,fy+.9,1.7,3.2,3.2,.25,ivory); B(S,fx+1,fy+1,1.95,3,3,.02,'#79CBEA'); B(S,fx+2,fy+2,1.95,1,1,1,ivory); B(S,fx+2.1,fy+2.1,2.95,.8,.8,.5,gold);
  for(let i=0;i<5;i++) B(S,fx+2.35+((i%2)-.5)*.4,fy+2.35+(i>2?.3:-.3),3.45+i*.15,.25,.25,.3,'#BFE8F7'); S.end();
  // 左右の花の庭（生け垣の模様）
  for(const ox of [-13.5,5]){ for(let j=0;j<2;j++){ const bx=ox, by=-4.5+j*6.2; B(S,bx,by,0,8.5,5.6,.3,'#3F8A4A'); B(S,bx+.4,by+.4,.3,7.7,4.8,.02,'#9FD884');
      B(S,bx+.4,by+2.55,0,7.7,.5,.32,'#3F8A4A'); B(S,bx+4,by+.4,0,.5,4.8,.32,'#3F8A4A');
      [[.8,.7],[4.8,.7],[.8,3.3],[4.8,3.3]].forEach(([a,b],q)=>B(S,bx+a,by+b,.3,2.8,1.6,.15,['#E05A4E','#F49AC1','#FFD36E','#C7B8EA'][(q+j)%4])); } }
  // 湖のような池と白鳥（右奥）
  B(S,7,-11,-.3,8,4,.32,'#6EB7DE'); B(S,9,-10,.02,.4,.3,.3,'#FFFFFF'); B(S,11.5,-9,.02,.4,.3,.3,'#FFFFFF');
  // ヘリポート（左奥）
  B(S,-14.5,-11,0,5,4,.08,'#9AA3AD'); B(S,-12.6,-10,.08,.3,2,.01,'#FFFFFF'); B(S,-11.4,-10,.08,.3,2,.01,'#FFFFFF'); B(S,-12.3,-9.15,.08,1,.3,.01,'#FFFFFF');
  // ===== 宮殿の本体 =====
  const FH=1.7, cols=(x,y,n,step,hh)=>{ for(let k=0;k<n;k++){ B(S,x+k*step,y,0,.32,.32,hh,ivory); B(S,x+k*step-.06,y-.06,hh-.12,.44,.44,.14,gold); } };
  const facade=(x,y,W,D,fl)=>{ B(S,x,y,0,W,D,fl*FH,ivory); B(S,x,y+D-.02,0,W,.06,.5,cream);
    for(let f=0;f<fl;f++){ B(S,x,y+D,f*FH+FH-.12,W,.08,.12,gold); for(let k=0;k<Math.floor((W-.5)/1.05);k++){ B(S,x+.45+k*1.05,y+D,f*FH+.35,.55,.05,1,'#9FD0EC'); B(S,x+.38+k*1.05,y+D-.01,f*FH+1.32,.69,.06,.16,gold); B(S,x+.38+k*1.05,y+D-.01,f*FH+.25,.69,.06,.1,ivory); } }
    for(let f=0;f<fl;f++) for(let k=0;k<Math.floor((D-.5)/1.05);k++) B(S,x+W,y+.45+k*1.05,f*FH+.35,.05,.55,1,'#9FD0EC');
    B(S,x-.15,y-.15,fl*FH,W+.3,D+.3,.25,gold); for(let k=0;k<W;k+=.45) B(S,x+k,y+D+.05,fl*FH+.25,.12,.12,.4,ivory); B(S,x-.15,y+D,fl*FH+.65,W+.3,.15,.1,gold);
    B(S,x+.3,y+.3,fl*FH+.25,W-.6,D-.6,.8,roofCol); };
  const minidome=(x,y)=>{ [1.6,1.2,.8,.4].forEach((m,i)=>B(S,x-m/2,y-m/2,2*FH+1.05+i*.35,m,m,.35,gold)); };
  // 奥の両翼
  S.begin(-36); facade(-15,-19,9,4.5,2); minidome(-10.5,-16.75); S.end(); S.begin(-25); facade(6,-19,9,4.5,2); minidome(10.5,-16.75); S.end();
  // 前に出る両翼
  S.begin(-30); facade(-15,-14.5,4,6.5,2); S.end(); S.begin(-18); facade(11,-14.5,4,6.5,2); S.end();
  // 中央（3階）＋ 大きな柱の玄関
  S.begin(-27); facade(-6,-19.5,12,6,3);
  cols(-4.2,-13.1,8,1.15,FH*2); B(S,-4.5,-13.4,FH*2,8.6,1,.3,gold); for(let i=0;i<4;i++) B(S,-4.2+i*.9,-13.2,FH*2+.3+i*.3,8-i*1.8,.6,.3,i===3?gold:ivory);
  B(S,-.9,-13.5,0,1.8,.06,2.4,'#7A4A2E'); B(S,-.95,-13.55,2.4,1.9,.08,.25,gold);
  for(let i=0;i<4;i++) B(S,-2.5,-13+i*.4,0,5,.4,.4-i*.1,ivory);
  // 中央の大きな金のドーム
  const cx=0, cy=-16.5, dz=3*FH+.25; B(S,cx-2.4,cy-2.4,dz,4.8,4.8,1.3,ivory); for(let k=0;k<8;k++) B(S,cx-2.2+k*.6,cy+2.4,dz+.25,.3,.05,.8,'#9FD0EC');
  [4.8,4.4,3.8,3,2,1].forEach((m,i)=>B(S,cx-m/2,cy-m/2,dz+1.3+i*.45,m,m,.45,gold));
  B(S,cx-.2,cy-.2,dz+4,.4,.4,1,gold); B(S,cx-.05,cy-.05,dz+5,.1,.1,1.4,'#555'); B(S,cx+.05,cy-.05,dz+5.9,1,.04,.6,red); S.end();
  // 四すみの塔（小さな金のドーム）
  for(const [tx,ty] of [[-15.6,-19.6],[13.8,-19.6],[-15.6,-9],[13.8,-9]]){ S.begin(tx+ty+3); B(S,tx,ty,0,1.8,1.8,2*FH+1.2,ivory); for(let f=0;f<3;f++) B(S,tx+.6,ty+1.8,.6+f*1.3,.5,.05,.8,'#9FD0EC'); [1.8,1.4,.9,.4].forEach((m,i)=>B(S,tx+.9-m/2,ty+.9-m/2,2*FH+1.2+i*.4,m,m,.4,gold)); B(S,tx+.85,ty+.85,2*FH+2.8,.1,.1,.9,'#555'); B(S,tx+.95,ty+.85,2*FH+3.3,.7,.04,.4,red); S.end(); }
  // 玄関前の黒い長い車と人
  car(S,1.2,-10.8,'#151518',true); // 金の街灯を道ぞいに
  for(let y=-6;y<L.y0+L.D-1;y+=2){ for(const lx of [-2.3,2.05]){ S.begin(lx+y+.2); B(S,lx,y,0,.14,.14,2.2,gold); B(S,lx-.12,y-.12,2.2,.38,.38,.3,'#FFF3B0'); B(S,lx-.05,y-.05,2.5,.24,.24,.1,gold); S.end(); } }
  // 赤い服の衛兵が、じゅうたんの両側に
  for(let k=0;k<3;k++){ }
  // 花のアーチ
  for(const ay of [-5,1]){ S.begin(ay+2); B(S,-2.2,ay,0,.25,.25,2.6,'#3F8A4A'); B(S,1.95,ay,0,.25,.25,2.6,'#3F8A4A'); B(S,-2.2,ay,2.6,4.4,.25,.35,'#3F8A4A'); for(let k=0;k<6;k++) B(S,-2.1+k*.75,ay+.05,2.75,.3,.3,.25,['#F49AC1','#E05A4E','#FFFFFF'][k%3]); S.end(); }
  return L; }

function lotDraw(S,c,box,st,r,g,keep){ const L=box; ground(S,L,g); const bi=biomeOf(st)==='arid'?'trop':biomeOf(st); const n=Math.floor(L.W*L.D/40);
  for(let k=0;k<n;k++){ const x=L.x0+.8+r()*(L.W-2.4), y=L.y0+.8+r()*(L.D-2.4); if(keep.some(q=>x>q[0]-1.5&&x<q[2]+.5&&y>q[1]-1.5&&y<q[3]+.5)) continue; bkTree(S,x,y,bi,1); } }
function ground(S,L,g){ S.begin(-5000); S.box(L.x0,L.y0,-1.6,L.W,L.D,1,'#B08463'); S.end(); for(let i=L.x0;i<L.x0+L.W;i+=2) for(let j=L.y0;j<L.y0+L.D;j+=2) S.box(i,j,-.6,2,2,.6,((i+j)/2)%2?g:bkShade(g,.96)); }
function car(S,x,y,c,limo){ const Ln=limo?4.2:2.4; S.begin(x+y+.6); B(S,x,y,.25,Ln,1.2,.55,c); B(S,x+.5,y+.1,.8,Ln-1.2,1,.45,c); B(S,x+.55,y+1.1,.85,Ln-1.3,.02,.35,'#9FC3DA'); B(S,x+.3,y+1.1,0,.5,.12,.5,'#222'); B(S,x+Ln-.8,y+1.1,0,.5,.12,.5,'#222'); S.end(); }

const oldPick=window.housePick;
window.housePick=function(c){ const h0=oldPick(c); if(!c.cc||typeof homeStat!=='function'||h0.t==='villa'||h0.t==='palace') return h0;
  const s=homeStat({cc:c.cc,city:c.cityName,lvl:c.lvl+1,year:c.year,age:c.age,fam:1+(c.partner?1:0)+(c.kids||0),r:c.r});
  const h={ t:'house', floors:1, ldk:s.ldk, garden:false, pool:false, unitFloor:1, floorM2:s.floor, own:s.own, lotM2:s.lot, est:s.est };
  if(s.type==='hut'){ h.t='hut'; h.ldk=0; }
  else if(s.type==='house'){ h.t=s.floor<45&&!s.own?'shack':'house'; h.floors=s.bldgFloors||1; h.garden=s.lot>s.floor/(h.floors)*1.6; }
  else { const f=s.bldgFloors||3; h.t=f>=20?'tower':f<=3?'apt':'mansion'; h.floors=f<=3?f:f>=20?f:Math.max(4,Math.min(14,f)); h.unitFloor=1+Math.floor(c.r()*h.floors); }
  const tn={ hut:'粗末な家', shack:'小さな平屋', apt:'アパート', mansion:'マンション', tower:'タワーマンション', house:'一戸建て' }[h.t]; h.name=tn;
  const ld=h.ldk?h.ldk+(h.ldk===0?'':'LDK')+'・':'ワンルーム・';
  h.label=(h.t==='hut'?'':ld)+'約'+s.floor+'㎡・'+(s.own?'持ち家':'借家')+'の'+(h.t==='house'?(h.garden?'庭付きの':'')+h.floors+'階建ての':h.t==='apt'||h.t==='mansion'||h.t==='tower'?h.floors+'階建ての':'')+tn+(h.t==='apt'||h.t==='mansion'||h.t==='tower'?'（'+h.unitFloor+'階）':'');
  return h; };
const old=window.houseDraw;
window.houseDraw=function(S,h,c){ const r=c.r, st=c.style; const lk=h.look||(h.look=houseLook(r,st,c.lvl||15)); if(!h.land){ h.st=st; h.land=landPick(h,c.lvl||15,r,c.city); }
  if(h.t==='palace') return palaceDraw(S,h,lk,st,r);
  if(h.t==='villa') return villaDraw(S,h,lk,st,r);
  if(h.t==='house'||h.t==='shack'){ const LD=h.land; const dw=Math.min(16,LD.W), dd=Math.min(13,LD.D); const L={x0:-dw/2,y0:-5-(dd-8)*.25,W:dw,D:dd}; const g=c.grass||'#A6DC8E';
    const keep=[[-3.4,-4.6,lk.garage?5.4:2.8,1.2]]; ground(S,L,g);
    const bi=biomeOf(st); const b=houseBody(S,h,lk,st); B(S,b.x0+b.W/2-.4,b.y0+b.D+.4,0,.8,L.y0+L.D-.2-(b.y0+b.D+.4),.04,'#D8D0C0');
    fenceDraw(S,lk,L.x0,L.y0,L.W,L.D-.2); const nt=lk.trees+Math.floor(L.W*L.D/45);
    for(let i=0;i<nt;i++){ const x=L.x0+.6+r()*(L.W-2), y=L.y0+.6+r()*(L.D-2.2); if(x>keep[0][0]-1.6&&x<keep[0][2]+.4&&y>keep[0][1]-1.6&&y<keep[0][3]+.6) continue; if(Math.abs(x-(b.x0+b.W/2))<1.2&&y>b.y0) continue; bkTree(S,x,y,bi,1); } return L; }
  return old(S,h,c); };
})();

// ===== 思い出の LIFE BOOK：一冊の本（A5）を作る =====
// 本を作るときだけ読みこむ。人生のデータから本の HTML を作り、新しい画面に出す（印刷→PDFに保存）。
(function(){
const E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const KN=['〇','一','二','三','四','五','六','七','八','九','十','十一','十二','十三','十四','十五'];
const IMPORTANT=new Set(['birth','rite','school','love','family','loss','health','work','money','death','dream','choice','consequence','history','origin','heart','pattern','faith','hobby','life','body']);
function pick(y,SCN){ const n=y.age<=2?6:9; const seen=new Set(); const sc=[];
  y.events.forEach((e,i)=>{ if(!e.text||e.kind==='moment') return; const key=e.text.replace(/[、。「」\s]/g,'').slice(0,14); if(seen.has(key)) return; seen.add(key);
    let s=Math.abs(e.d||0)+(e.big?12:0)+(IMPORTANT.has(e.kind)?4:0)-(e.kind==='scene'?1.5:0)+(e.inner?1:0); if(e.kind==='birth'||e.kind==='death') s+=50; if(SCN[y.age+'_'+i]) s+=100; sc.push([s,i,e]); });
  return sc.sort((a,b)=>b[0]-a[0]).slice(0,n).sort((a,b)=>a[1]-b[1]).map(x=>[x[1],x[2]]); }
function para(e){ const inner=e.inner?String(e.inner).replace(/^「|」$/g,''):''; return `<p${e.big?' class="big"':''}>${E(e.text)}${e.feel?E(e.feel):''}${inner?`<span class="in">「${E(inner)}」</span>`:''}</p>`; }
// 住まいの絵（家を買った・建てた・引っ越した とき）
const HOME_RE=/家を買った|家を建てた|自分の手で家を建て|引っ越しをした|新しい家に引っ越/;
function fitSVG(inner,w,h){ const box=document.createElement('div'); box.style.cssText='position:absolute;left:-9999px;top:0;width:10px;height:10px;overflow:hidden';
  box.innerHTML=`<svg xmlns="http://www.w3.org/2000/svg"><g>${inner}</g></svg>`; document.body.appendChild(box); let b={x:0,y:0,width:360,height:220}; try{ b=box.querySelector('g').getBBox(); }catch(e){} box.remove();
  const m=6; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${(b.x-m).toFixed(0)} ${(b.y-m).toFixed(0)} ${(b.width+2*m).toFixed(0)} ${(b.height+2*m).toFixed(0)}" width="${w}"><rect x="-9999" y="-9999" width="20000" height="20000" fill="#DFF4FF"/>${inner}</svg>`; }
function homeArt(P,L,y,e){ if(typeof housePick!=='function') return null;
  const age=y.age, r=ilRng(P.seed*31+age*7+3), st=typeof archStyle==='function'?archStyle(P):'jp';
  const lv=(typeof lifeLevelAt==='function'?lifeLevelAt(P,L,age):15)||15;
  const kids=(L.persons||[]).filter(q=>q.role==='child'&&q.metAge<=age).length, partner=(L.persons||[]).some(q=>q.role==='partner'&&q.metAge<=age);
  const city=typeof CITIES!=='undefined'&&!!CITIES[P.countryId];
  const h=housePick({style:st,lvl:Math.max(0,lv-1),year:P.year+age,city,age,kids,partner,r,cc:P.countryId,cityName:P.city});
  if(/家を建て/.test(e.text)&&['apt','mansion','tower'].includes(h.t)){ h.t='house'; h.floors=h.floorM2>140?2:1; h.garden=true; h.own=true; h.label=h.label.replace(/(借家|持ち家)の.*$/,'持ち家の'+(h.floors)+'階建ての一戸建て'); }
  const S=bkScene(); houseDraw(S,h,{r,style:st,lvl:Math.max(0,lv-1),city});
  const land=h.land&&['house','shack','hut','villa','palace'].includes(h.t)?'　'+h.land.label:'';
  return `<div class="yart">${fitSVG(S.render(),'100%')}<div class="cap">${E(h.label||h.name||'')}${E(land)}</div></div>`; }

window.bookMake=function(P,L,o){ o=o||{}; const HS=o.hs||'Higher Self';
  // 場面の絵（文章に合う絵だけ・同じ絵は使わない）
  const SCN={}; try{ (window.bookSceneArt?bookSceneArt(P,L):[]).forEach(x=>{ if(x.svg) SCN[x.age+'_'+x.idx]=x.svg; }); }catch(e){ console.warn(e); }
  let homes=0; const HOMES={}; L.years.forEach(y=>y.events.forEach((e,i)=>{ if(homes>=3||!e.text||!HOME_RE.test(e.text)||SCN[y.age+'_'+i]) return; try{ const a=homeArt(P,L,y,e); if(a){ HOMES[y.age+'_'+i]=a; homes++; } }catch(err){ console.warn(err); } }));
  Object.keys(HOMES).forEach(k=>SCN[k]=SCN[k]||'__home');
  const chs=lifeChapters(L.years); const yrs={}; L.years.forEach(y=>yrs[y.age]=y);
  let obi=''; try{ const c=obiCands(L)||[]; obi=(c[2]||c[0]||{}).t||''; }catch(e){}
  const death=deathYearOf(P,L), nation=P.country&&P.country.name||'', city=P.city||'';
  const odds=(o.odds||'');
  const t=new Date();
  const body=[];
  body.push(`<section class="bkcover bkpg"><img src="${E(o.logo||'lifebook-logo.png')}" alt="LIFE BOOK"><div class="nm">${E(P.full)}</div><div class="no">の 一 生</div><div class="bkyr0">${P.year} – ${death}　${E(nation)}${city?'・'+E(city):''}　${L.deathAge}年</div>${obi?`<div class="obi"><b>「${E(obi)}」</b><small>${E(P.given)}の心の声より</small></div>`:''}<div class="ft">LIFE BOOK ・ lifebookworld.com</div></section>`);
  body.push(`<section class="bktobira bkpg"><h1>${E(P.full)}</h1><div class="s">の 一 生</div><div class="m">${P.year}年${P.month}月${P.day}日　${E(nation)}${city?'・'+E(city):''}に生まれ<br>${death}年、${L.deathAge}歳で、その一生を終えた。${odds?`<br>この人生が生まれる確率は、${E(odds)}。`:''}</div><div class="hs">見守った Higher Self　${E(HS)}</div></section>`);
  const rng=c=>c.from===c.to?c.from+'歳':c.from+'〜'+c.to+'歳';
  body.push(`<section class="bktoc bkpg"><h2>目　次</h2>${chs.map(c=>`<div class="r"><span>第${KN[c.no]||c.no}章　${E(c.name)}</span><span>${rng(c)}</span></div>`).join('')}<div class="r ato-toc"><span>あとがき</span><span></span></div></section>`);
  chs.forEach(c=>{ let h=''; for(let a=c.from;a<=c.to;a++){ const y=yrs[a]; if(!y) continue; const ps=pick(y,SCN); if(!ps.length) continue;
      h+=`<div class="bkyr"><div class="a">${a}歳（${E(ageSpanLong(P,a))}）</div>${ps.map(([i,e])=>{ const k=a+'_'+i; const art=HOMES[k]||(SCN[k]&&SCN[k]!=='__home'?`<div class="yart">${SCN[k]}</div>`:''); return art+para(e); }).join('')}</div>`; }
    body.push(`<section class="bkch bkpg"><div class="cn">第${KN[c.no]||c.no}章　${E(c.name)}</div><h3>${E(c.title)}</h3>${h}</section>`); });
  body.push(`<section class="bkato bkpg" id="bkAto"><h2 class="pt">あとがき</h2><div id="bkAtoBody"></div><p style="text-align:right">Higher Self　${E(HS)}</p></section>`);
  body.push(`<section class="bkoku"><div class="ttl">${E(P.full)}の一生</div><table><tr><td>見守った人</td><td>Higher Self　${E(HS)}</td></tr><tr><td>つくった日</td><td>${t.getFullYear()}年${t.getMonth()+1}月${t.getDate()}日</td></tr><tr><td>発行</td><td>LIFE BOOK（lifebookworld.com）</td></tr></table><p style="margin-top:6mm;font-size:7pt;color:#888">この本の人物・学校・出来事は、すべて LIFE BOOK の中で生まれた架空のものです。</p></section>`);
  const atoKey='lb.bookAto.'+P.seed;
  return `<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${E(P.full)}の一生 — LIFE BOOK</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Shippori+Mincho:wght@400;600;700&family=Zen+Maru+Gothic:wght@500;700&display=swap" rel="stylesheet">
<style>${BOOK_CSS}</style></head><body class="bk">
<div class="bar"><button type="button" class="pill" id="bkBack">← 戻る</button><button type="button" class="pill main" id="bkPrint">📕 PDFに保存する</button>
<p>印刷の画面で、プリンターを「PDFに保存」にしてください。iPhone・iPad は、印刷の画面で用紙を2本の指で広げると PDF になり、共有から保存できます。</p>
<label>あとがき（書かなくても大丈夫です。この端末の中にだけ保存されます）<textarea id="bkAtoIn" rows="4" placeholder="${E(P.given)}の一生を見守って、思ったことを書いてみてください。"></textarea></label></div>
<div class="pages">${body.join('')}</div>
<script>(function(){ var K=${JSON.stringify(atoKey)}; var ta=document.getElementById('bkAtoIn'), ab=document.getElementById('bkAtoBody'), sec=document.getElementById('bkAto'), toc=document.querySelector('.ato-toc');
 function esc(s){ return s.replace(/[&<>]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;'}[c]; }); }
 function show(){ var v=(ta.value||'').trim(); ab.innerHTML=v?v.split(/\\n+/).map(function(x){ return '<p>'+esc(x)+'</p>'; }).join(''):''; sec.style.display=v?'':'none'; if(toc) toc.style.display=v?'':'none'; }
 try{ ta.value=localStorage.getItem(K)||''; }catch(e){} show(); ta.oninput=function(){ try{ localStorage.setItem(K,ta.value); }catch(e){} show(); };
 document.getElementById('bkPrint').onclick=function(){ window.print(); };
 document.getElementById('bkBack').onclick=function(){ window.close(); setTimeout(function(){ history.back(); },200); };
})();<\/script></body></html>`; };

const BOOK_CSS=`
@page { size: 148mm 210mm; margin: 16mm 14mm 17mm 16mm; }
@page cover { margin:0; }
html,body{ background:#fff; color:#2a2622; }
body.bk{ font-family:'Shippori Mincho',serif; font-size:9.6pt; line-height:1.85; margin:0; padding:0; }
.bar{ position:sticky; top:0; z-index:5; background:#fff6f8; border-bottom:2px solid #ffc2d1; padding:10px 14px; font-family:'Zen Maru Gothic',sans-serif; font-size:14px; line-height:1.6; }
.bar p{ margin:8px 0; color:#6a5860; font-size:13px; }
.bar label{ display:block; font-size:13px; color:#5a4850; }
.bar textarea{ width:100%; box-sizing:border-box; font:inherit; font-size:15px; margin-top:4px; border:1px solid #f0b8c8; border-radius:10px; padding:8px; }
.pill{ border:0; border-radius:999px; background:#ffe3ea; color:#b03a62; font:700 15px 'Zen Maru Gothic',sans-serif; padding:10px 16px; margin-right:6px; min-height:44px; cursor:pointer; }
.pill.main{ background:#ff6f9a; color:#fff; }
@media screen{ .pages{ max-width:148mm; margin:12px auto; padding:0 12px; } .pages section{ border-bottom:1px dashed #eee; padding:16px 0; } }
@media print{ .bar{ display:none !important; } }
.bkpg{ break-after:page; }
.bkcover{ page:cover; width:148mm; max-width:100%; height:209mm; position:relative; overflow:hidden; background:linear-gradient(180deg,#fff6f8 0%,#ffe3ea 62%,#ffd2de 100%); text-align:center; font-family:'Zen Maru Gothic',sans-serif; }
@media screen{ .bkcover{ height:auto; min-height:180mm; border-radius:8px; padding-bottom:40mm !important; } }
.bkcover img{ width:92mm; max-width:70%; margin-top:18mm; border-radius:6mm; }
.bkcover .nm{ font-family:'Shippori Mincho',serif; font-size:27pt; font-weight:700; margin-top:6mm; letter-spacing:.06em; color:#3b2b30; }
.bkcover .no{ font-family:'Shippori Mincho',serif; font-size:13pt; letter-spacing:.4em; color:#5a4850; }
.bkcover .bkyr0{ font-size:10pt; color:#6a5860; margin-top:4mm; }
.bkcover .obi{ position:absolute; left:0; right:0; bottom:16mm; background:#fff; padding:6mm 10mm; border-top:2px solid #ff8fab; border-bottom:2px solid #ff8fab; }
.bkcover .obi b{ font-family:'Shippori Mincho',serif; font-size:13pt; display:block; color:#3b2b30; }
.bkcover .obi small{ font-size:7.5pt; color:#8a7880; }
.bkcover .ft{ position:absolute; bottom:5mm; left:0; right:0; font-size:7pt; color:#a07888; letter-spacing:.2em; }
.bktobira{ text-align:center; padding-top:52mm; }
.bktobira h1{ font-size:20pt; letter-spacing:.08em; margin:0; }
.bktobira .s{ font-size:11pt; letter-spacing:.4em; margin-top:2mm; }
.bktobira .m{ font-size:8.5pt; color:#6a625a; margin-top:10mm; line-height:2.1; }
.bktobira .hs{ margin-top:26mm; font-size:8.5pt; color:#6a625a; }
.bktoc h2,h2.pt{ font-size:13pt; text-align:center; letter-spacing:.3em; margin:6mm 0 8mm; }
.bktoc .r{ display:flex; justify-content:space-between; gap:4mm; border-bottom:1px dotted #cfc6bc; padding:.45mm 0; font-size:8pt; line-height:1.6; }
.bktoc .r span:last-child{ white-space:nowrap; color:#7a7068; }
.bkch .cn{ font-size:8pt; letter-spacing:.3em; color:#c25a7a; text-align:center; }
.bkch h3{ font-size:13pt; text-align:center; margin:1mm 0 6mm; line-height:1.5; }
.bkyr{ margin-bottom:4mm; }
.bkyr .a{ font-family:'Zen Maru Gothic',sans-serif; font-size:7.8pt; color:#c25a7a; border-bottom:1px solid #f1d6df; margin:3mm 0 1.5mm; padding-bottom:.5mm; break-after:avoid; }
.yart{ width:80%; margin:1mm auto 2.5mm; break-inside:avoid; } .yart svg{ width:100%; height:auto; display:block; border-radius:2.5mm; }
.yart .cap{ font-family:'Zen Maru Gothic',sans-serif; font-size:6.8pt; color:#8a7880; text-align:center; margin-top:1mm; }
.bkyr p{ margin:0 0 1.4mm; text-indent:1em; text-align:justify; orphans:2; widows:2; }
.bkyr p.big{ font-weight:600; }
.bkyr .in{ display:block; text-indent:0; padding-left:2em; color:#7a5a68; font-size:9pt; }
.bkato p{ text-indent:1em; margin:0 0 2mm; }
.bkoku{ padding-top:110mm; font-size:8pt; line-height:2; }
@media screen{ .bkoku{ padding-top:10mm; } .bktobira{ padding-top:20mm; } }
.bkoku table td{ padding:0 4mm 0 0; vertical-align:top; }
.bkoku .ttl{ font-size:11pt; font-weight:700; border-bottom:1px solid #333; padding-bottom:1mm; margin-bottom:3mm; }
`;
})();
