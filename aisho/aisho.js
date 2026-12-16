/* 💞 ふたりの人生の相性（試作 v178.285、MITSUさん 2026-12-16「友だちのChannelと自分のChannelを並べると、占いと人生の流れから『ふたりが出会ったら、こんな物語』が1枚の絵本ページになる」）
   - Life Home の入口カードを押した時だけ読みこむ（play.html を重くしない）。
   - 計算はすべてこの端末の中だけ（友だちの Channel は、紹介でもらった番号から makeBirth で同じ人生を作れる）。サーバー・AI は使わない＝費用 0円。
   - 占いの読みは、ゲームの中と同じ fortunePlan（西洋占星術・四柱推命）＋九星気学・数秘術（f3*）。研究で確かめられた関係ではない（ページにも書く）。
   - 友だちの人生の「これから」は見せない（年齢がわからないので、友だちの人生の出来事は使わず、生まれ・占い・運の波だけ）。病気・別れ・死は書かない。
   - 絵本ページは1枚の SVG。「🩵 友だちにシェア」で lbShare2.open(svg) にそのまま渡す（呼び名・Higher Self の名前は入れない）。 */
(function(){ if(window.LBAISHO) return;
var W=720;
function E(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function rng(a){ return function(){ a|=0; a=a+0x6D2B79F5|0; var t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
function hash(s){ var h=2166136261; s=String(s); for(var i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); } return h>>>0; }
function pick(r,a){ return a[Math.floor(r()*a.length)]; }
var GOL=['木','火','土','金','水'];
var EL_WORD={ 火:'情熱', 地:'まじめさ', 風:'自由な心', 水:'やさしさ' };
var EL_IMG={ 火:'太陽', 地:'森', 風:'風', 水:'海' };
var GO_WORD={ 木:'まっすぐ伸びる力', 火:'まわりを明るくする力', 土:'受けとめる力', 金:'決めぬく力', 水:'しなやかな心' };
var GO_COL={ 木:'#7CC98A', 火:'#FF8FA8', 土:'#E8B96A', 金:'#C9B8E8', 水:'#7EC8F0' };
var GO_COL2={ 木:'#4E9E5E', 火:'#E5607E', 土:'#B98A3E', 金:'#9682C4', 水:'#3E97C9' };
var REL={ tomo:['👫 友だち','友だち'], koi:['💕 恋人','恋人'], oya:['👪 親子','親子'] };

function info(P){ var F=fortunePlan(P), lp=null, hm=null; try{ lp=f3LP(P.year,P.month,P.day); hm=f3Honmei(P.year,P.month,P.day); }catch(e){}
  var city=P.city&&P.city.name?P.city.name:(typeof P.city==='string'?P.city:'');
  return { P:P, F:F, nm:jpName(P), full:P.full||P.given||'', cn:(P.country&&P.country.name)||'', city:city, same:false, lp:lp, hm:hm, hmName:(hm&&typeof F3_STAR!=='undefined')?F3_STAR[hm]:'', hmEl:(hm&&typeof F3_STAR_EL!=='undefined')?F3_STAR_EL[hm]:'', woman:P.gender!=='男性', E:(P.big5&&P.big5.E)||50, A:(P.big5&&P.big5.A)||50 }; }
// 名前：日本語・中国語・ローマ字はそのまま。ほかの文字（インド・タイ・アラビアなど）はカタカナで（占い大辞典と同じ）
function jpName(P){ var g=String(P.given||''); if(/^[\u3040-\u30ff\u3400-\u9fffA-Za-z\u00c0-\u024f\s・ー'\-\.]+$/.test(g)) return g; return (P.oto&&P.oto.kana)||P.givenKana||g; }
// 五行の関係：a から見た b
function goRel(a,b){ var i=GOL.indexOf(a), j=GOL.indexOf(b); if(i<0||j<0) return 'none'; var d=((j-i)%5+5)%5; return d===0?'same':d===1?'give':d===4?'get':d===2?'ctl':'ctld'; }
function westKind(a,b){ if(a===b) return 'same'; var p=a+b; return /火風|風火|地水|水地/.test(p)?'help':'spark'; }
var KANGOU=[[0,5],[1,6],[2,7],[3,8],[4,9]];
function isKangou(a,b){ var S=typeof STEMS!=='undefined'?STEMS:['甲','乙','丙','丁','戊','己','庚','辛','壬','癸']; var i=S.indexOf(a), j=S.indexOf(b); for(var k=0;k<KANGOU.length;k++){ var g=KANGOU[k]; if((g[0]===i&&g[1]===j)||(g[0]===j&&g[1]===i)) return true; } return false; }
// 運の波が、ふたり同時に上がる年（暦の年）。生きている間だけ（その年齢は書かない＝先の出来事は見せない）
function overlap(A,B){ var out=[]; var dA=A.F.dayun||[], dB=B.F.dayun||[]; var endA=A.P.year+Math.min(A.P.deathAge||80,80), endB=B.P.year+Math.min(B.P.deathAge||80,80);
  for(var i=0;i<dA.length;i++){ if(!(dA[i].q>0)) continue; for(var j=0;j<dB.length;j++){ if(!(dB[j].q>0)) continue;
    var s=Math.max(A.P.year+dA[i].from,B.P.year+dB[j].from), e=Math.min(A.P.year+dA[i].to,B.P.year+dB[j].to,endA,endB); if(e-s>=1) out.push({ s:s, e:e, q:dA[i].q+dB[j].q }); } }
  out.sort(function(x,y){ return y.q-x.q||x.s-y.s; }); return out[0]||null; }
function analyze(A,B){ var w=westKind(A.F.sunEl,B.F.sunEl), g=goRel(A.F.me,B.F.me), k=isKangou(A.F.dayMaster,B.F.dayMaster), q=(A.hmEl&&B.hmEl)?goRel(A.hmEl,B.hmEl):'none';
  var eraA=[A.P.year,A.P.year+Math.min(A.P.deathAge||80,80)], eraB=[B.P.year,B.P.year+Math.min(B.P.deathAge||80,80)];
  return { w:w, g:g, k:k, q:q, lp:(A.lp&&A.lp===B.lp), ov:overlap(A,B), era:(eraA[1]>=eraB[0]&&eraB[1]>=eraA[0]), gap:Math.abs(A.P.year-B.P.year) }; }

// ---- 物語（同じふたり・同じ関係なら、いつ開いても同じ文） ----
function place(r,A,B,rel){ var sameC=A.cn&&A.cn===B.cn;
  var P1=[ (A.city||A.cn)+'の古い駅のホーム', (B.city||B.cn)+'の朝市', (A.city||A.cn)+'の図書館の窓ぎわ', (B.city||B.cn)+'の港の見える坂道', '雨やどりをした小さな本屋', '星のよく見える丘' ];
  if(!sameC) P1.push(B.cn+'へ向かう飛行機のとなりの席', A.cn+'と'+B.cn+'をつなぐ、長い橋の上');
  if(rel==='oya') return pick(r,[ (A.city||A.cn)+'の日あたりのいい家', (B.city||B.cn)+'の小さな家', '庭に花の咲く家' ]);
  return pick(r,P1); }
function season(r,X){ var m=X.P.month; return m>=3&&m<=5?'春の風がやわらかい日':m>=6&&m<=8?'夏の光がまぶしい日':m>=9&&m<=11?'葉っぱが色づくころ':'吐く息が白い朝'; }
function story(A,B,rel,an){ var r=rng(hash([Math.min(A.P.seed,B.P.seed),Math.max(A.P.seed,B.P.seed),rel].join('|'))); var L=[];
  var a=A.nm, b=B.nm, pl=place(r,A,B,rel), se=season(r,r()<.5?A:B);
  var par=null, chi=null; if(rel==='oya'){ if(A.P.year<B.P.year||(A.P.year===B.P.year&&A.P.seed<B.P.seed)){ par=A; chi=B; } else { par=B; chi=A; } }
  var title=EL_IMG[A.F.sunEl]+'と'+EL_IMG[B.F.sunEl]+'の物語'; if(A.F.sunEl===B.F.sunEl) title='ふたつの'+EL_IMG[A.F.sunEl]+'の物語';
  // 1 出会い
  if(rel==='oya') L.push('もしも、'+par.nm+'が'+chi.nm+'の親だったら。'+se+'、'+pl+'で、'+chi.nm+'は生まれます。');
  else if(!an.era) L.push('ふたりが生きた時代は、少しずれています。それでも、もしも出会えたなら――'+se+'、'+pl+'で。');
  else if(rel==='koi') L.push(se+'、'+pl+'で、大人になった'+a+'と'+b+'は出会います。');
  else L.push(se+'、'+pl+'で、'+a+'と'+b+'は出会います。');
  // 2 星座（西洋）
  var ea=EL_WORD[A.F.sunEl], eb=EL_WORD[B.F.sunEl];
  if(an.w==='same') L.push(rel==='oya'?'ふたりとも「'+A.F.sunEl+'」の星座。教えなくても、同じところで笑う親子です。':pick(r,['はじめて話したのに、ずっと前から知っていたような気がします。ふたりとも「'+A.F.sunEl+'」の星座。同じ温度で笑う、ふたりです。','ふたりとも「'+A.F.sunEl+'」の星座。言葉が少なくても、気持ちが通じます。']));
  else if(an.w==='help') L.push(a+'の'+ea+'と、'+b+'の'+eb+'。ちがうのに、なぜか心地いい。足りないところを、そっと埋め合う'+(rel==='oya'?'親子':'ふたり')+'です。');
  else L.push('最初は、少しとまどいます。'+a+'は'+ea+'、'+b+'は'+eb+'の人。でも、そのちがいが、おたがいの世界を広げていきます。');
  // 3 五行（四柱推命）
  var ga=GO_WORD[A.F.me], gb=GO_WORD[B.F.me];
  if(an.g==='same') L.push('四柱推命では、ふたりとも「'+A.F.me+'」の人。肩を並べて歩く、似た者どうしです。');
  else if(an.g==='give') L.push(a+'の'+ga+'が、'+b+'の'+gb+'を育てます。'+(rel==='oya'?'':b+'は、'+a+'といると、自分らしくいられます。'));
  else if(an.g==='get') L.push(b+'の'+gb+'が、'+a+'の'+ga+'を育てます。'+(rel==='oya'?'':a+'は、'+b+'といると、自分らしくいられます。'));
  else { var x=an.g==='ctl'?A:B, y=an.g==='ctl'?B:A; L.push('ときどき、ぶつかります。'+x.nm+'の'+GO_WORD[x.F.me]+'が、'+y.nm+'をきびしく整えるから。けれど、そのぶつかり合いが、ふたりを強くします。'); }
  if(an.k) L.push('ふたりの日主（'+A.F.dayMaster+'と'+B.F.dayMaster+'）は「干合（かんごう）」。引き寄せ合う、めずらしい組み合わせです。');
  // 4 人がら（話す人・聞く人）
  if(rel!=='oya'&&Math.abs(A.E-B.E)>=8){ var t=A.E>B.E?A:B, l=A.E>B.E?B:A; L.push('話しはじめるのは、たいてい'+t.nm+'。'+l.nm+'は、うなずきながら、最後まで聞いてくれます。'); }
  else if(rel==='oya'){ L.push(par.A>=55?par.nm+'は、'+chi.nm+'の話を、手を止めて聞く親になるでしょう。':par.nm+'は、口数は少なくても、'+chi.nm+'の背中を、いつも見守る親になるでしょう。'); }
  // 5 運の重なり
  if(an.ov&&rel!=='oya') L.push(an.ov.s+'年から'+an.ov.e+'年ごろ、ふたりの運の波が、同時に高まります。この時期に出会えたなら、一生の思い出が生まれそうです。');
  else if(an.ov&&rel==='oya') L.push(an.ov.s+'年から'+an.ov.e+'年ごろは、親子そろって運の波が高まる時期。家族の写真が、いちばん増えるころです。');
  // 6 しめくくり
  var end={ tomo:['会えない日がつづいても、季節がかわるたびに、ふと相手を思い出す。そんな友だちになるでしょう。','いつか、ふたりで遠くの国を旅する約束をします。'],
    koi:['ふたりで歩く帰り道は、いつもより少しだけ、長くなります。','けんかをした夜も、朝には、どちらからともなく「おはよう」と言える。そんなふたりです。'],
    oya:['大きくなった'+(chi?chi.nm:'')+'は、いつか言うでしょう。「あなたの子で、よかった」と。','親子の写真のアルバムは、きっと、笑った顔でいっぱいになります。'] };
  L.push(pick(r,end[rel]));
  var keys=[ ['星座',{same:'共鳴',help:'補い合う',spark:'刺激し合う'}[an.w]], ['五行',{same:'似た者どうし',give:a+'が育てる',get:b+'が育てる',ctl:'鍛え合う',ctld:'鍛え合う',none:'―'}[an.g]], an.k?['四柱推命','干合'] : ['九星',{same:'同じ気',give:'助け合う',get:'助け合う',ctl:'学び合う',ctld:'学び合う',none:'―'}[an.q]] ];
  return { title:title, lines:L, keys:keys, par:par, chi:chi }; }

// ---- 文字をページの幅で折り返す（。、」で行を始めない） ----
function wrap(s,n){ var out=[], cur='', NG='、。」』）！？ー…'; for(var i=0;i<s.length;i++){ var ch=s[i]; if(cur.length>=n&&NG.indexOf(ch)<0){ out.push(cur); cur=''; } cur+=ch; } if(cur) out.push(cur); return out; }

// ---- 人の絵（長い髪＝女性、男性は短い髪。ひげは描かない） ----
function person(x,y,s,X,flip,col){ var skin=['#F6D5B8','#E9BE98','#C98E62'][X.P.seed%3], hair=['#3B2A20','#5A3A22','#1E1A18','#8A5A2B'][Math.floor(X.P.seed/3)%4];
  var g='<g transform="translate('+x+' '+y+') scale('+(flip?-s:s)+' '+s+')">';
  if(X.woman) g+='<path d="M-19 -62 Q-24 -30 -16 -16 L16 -16 Q24 -30 19 -62 Z" fill="'+hair+'"/>';
  g+='<path d="M-17 0 Q-20 -18 0 -20 Q20 -18 17 0 L13 34 L-13 34 Z" fill="'+col+'"/>';
  g+='<rect x="-10" y="34" width="7" height="20" rx="3" fill="#5B5368"/><rect x="3" y="34" width="7" height="20" rx="3" fill="#5B5368"/>';
  g+='<circle cx="0" cy="-42" r="18" fill="'+skin+'"/>';
  g+=X.woman?'<path d="M-19 -44 Q-18 -64 0 -63 Q18 -64 19 -44 Q10 -56 -4 -54 Q-12 -52 -19 -44 Z" fill="'+hair+'"/>':'<path d="M-18 -46 Q-17 -64 0 -63 Q17 -64 18 -46 Q8 -55 0 -53 Q-9 -55 -18 -46 Z" fill="'+hair+'"/>';
  g+='<circle cx="-6" cy="-41" r="2.2" fill="#3A2E2E"/><circle cx="6" cy="-41" r="2.2" fill="#3A2E2E"/><path d="M-5 -33 Q0 -29 5 -33" stroke="#C0606E" stroke-width="2" fill="none" stroke-linecap="round"/>';
  g+='<circle cx="-11" cy="-35" r="3" fill="#FFB3C1" opacity=".6"/><circle cx="11" cy="-35" r="3" fill="#FFB3C1" opacity=".6"/>';
  return g+'</g>'; }
function island(cx,cy,w,top){ return '<g><path d="M'+(cx-w/2)+' '+cy+' Q'+cx+' '+(cy+w*.36)+' '+(cx+w/2)+' '+cy+' Z" fill="#B98A5E"/><path d="M'+(cx-w/2+6)+' '+(cy+10)+' Q'+cx+' '+(cy+w*.27)+' '+(cx+w/2-6)+' '+(cy+10)+'" fill="none" stroke="#9A6E46" stroke-width="3"/><ellipse cx="'+cx+'" cy="'+cy+'" rx="'+(w/2)+'" ry="14" fill="'+top+'"/></g>'; }
var SKY={ tomo:['#BFE6FF','#FFF4D6'], koi:['#FFC7D9','#FFE9C9'], oya:['#D6F3D2','#FFF7DA'] };
function pageSVG(A,B,rel,an,S){ var sk=SKY[rel], cA=GO_COL[A.F.me], cB=GO_COL[B.F.me];
  var lines=[]; S.lines.forEach(function(p){ wrap(p,25).forEach(function(l,i){ lines.push({ t:l, gap:i===0 }); }); }); var lh=33, fs=22, gaps=S.lines.length-1;
  var H=600+lines.length*lh+gaps*8+150;
  var s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+W+' '+H+'" width="'+W+'" height="'+H+'" class="as-svg" role="img" aria-label="'+E(A.nm+'と'+B.nm+'の物語')+'" font-family="\'Hiragino Maru Gothic ProN\',\'Hiragino Sans\',\'Noto Sans JP\',\'Yu Gothic\',sans-serif">';
  s+='<defs><linearGradient id="asSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+sk[0]+'"/><stop offset="1" stop-color="'+sk[1]+'"/></linearGradient><linearGradient id="asBr" x1="0" x2="1"><stop offset="0" stop-color="'+cA+'"/><stop offset="1" stop-color="'+cB+'"/></linearGradient></defs>';
  s+='<rect width="'+W+'" height="'+H+'" rx="28" fill="#FFFDF8"/><rect x="14" y="14" width="'+(W-28)+'" height="'+(H-28)+'" rx="22" fill="none" stroke="#F5C6D4" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/>';
  // 絵
  s+='<rect x="34" y="34" width="'+(W-68)+'" height="420" rx="20" fill="url(#asSky)"/>';
  var r=rng(hash(A.P.seed+'*'+B.P.seed)); for(var i=0;i<14;i++){ var x=60+r()*(W-120), y=50+r()*120; s+='<path d="M'+x+' '+(y-6)+' L'+(x+2)+' '+(y-2)+' L'+(x+6)+' '+y+' L'+(x+2)+' '+(y+2)+' L'+x+' '+(y+6)+' L'+(x-2)+' '+(y+2)+' L'+(x-6)+' '+y+' L'+(x-2)+' '+(y-2)+' Z" fill="#FFF" opacity="'+(.5+r()*.5).toFixed(2)+'"/>'; }
  s+='<ellipse cx="150" cy="120" rx="60" ry="22" fill="#FFF" opacity=".85"/><ellipse cx="190" cy="108" rx="44" ry="22" fill="#FFF" opacity=".85"/><ellipse cx="560" cy="96" rx="56" ry="20" fill="#FFF" opacity=".8"/>';
  // 虹の橋
  s+='<path d="M175 330 Q360 150 545 330" fill="none" stroke="url(#asBr)" stroke-width="16" stroke-linecap="round" opacity=".85"/><path d="M175 330 Q360 168 545 330" fill="none" stroke="#FFF" stroke-width="4" stroke-linecap="round" opacity=".7"/>';
  // まん中のしるし
  var mid=rel==='koi'?'<path d="M360 226 C340 200 306 214 318 244 C326 262 350 274 360 286 C370 274 394 262 402 244 C414 214 380 200 360 226 Z" fill="#FF7FA0"/>':rel==='oya'?'<g><path d="M326 262 L360 230 L394 262 Z" fill="#FF8FA8"/><rect x="334" y="262" width="52" height="34" fill="#FFF3D6"/><rect x="354" y="274" width="12" height="22" fill="#B98A5E"/></g>':'<path d="M360 212 L369 234 L392 235 L374 251 L380 274 L360 261 L340 274 L346 251 L328 235 L351 234 Z" fill="#FFD166" stroke="#FFF" stroke-width="4" stroke-linejoin="round"/>';
  s+=mid;
  s+=island(170,346,210,'#9ED7A4')+island(550,346,210,'#9ED7A4');
  // 人（親子は子どもを小さく）
  var sA=1.25, sB=1.25; if(rel==='oya'){ if(S.par===A) sB=.85; else sA=.85; }
  s+=person(170,346-54*sA,sA,A,false,cA)+person(550,346-54*sB,sB,B,true,cB);
  // 島の下の名前
  var lab=function(X,cx){ return '<text x="'+cx+'" y="418" text-anchor="middle" font-size="26" font-weight="700" fill="#4A3B47">'+E(X.nm)+'</text><text x="'+cx+'" y="444" text-anchor="middle" font-size="17" fill="#7A6872">'+E((X.cn?X.cn+'・':'')+X.F.sun)+'</text>'; };
  s+=lab(A,170)+lab(B,550);
  // 題
  s+='<text x="'+(W/2)+'" y="510" text-anchor="middle" font-size="22" fill="#E5607E" font-weight="700">もしも、ふたりが出会ったら</text>';
  s+='<text x="'+(W/2)+'" y="552" text-anchor="middle" font-size="34" fill="#4A3B47" font-weight="800">'+E(S.title)+'</text>';
  // 本文
  var y=600;
  lines.forEach(function(l,i){ if(l.gap&&i>0) y+=8; s+='<text x="62" y="'+y+'" font-size="'+fs+'" fill="#4A3B47">'+E(l.t)+'</text>'; y+=lh; });
  // 相性のしるし3つ
  var ky=y+10; S.keys.forEach(function(k,i){ var x=58+i*206; s+='<rect x="'+x+'" y="'+ky+'" width="192" height="58" rx="29" fill="#FFF0F4" stroke="#F5C6D4" stroke-width="2"/><text x="'+(x+96)+'" y="'+(ky+24)+'" text-anchor="middle" font-size="15" fill="#B0607A">'+E(k[0])+'</text><text x="'+(x+96)+'" y="'+(ky+47)+'" text-anchor="middle" font-size="'+(k[1].length>8?15:k[1].length>6?17:19)+'" font-weight="700" fill="#4A3B47">'+E(k[1])+'</text>'; });
  s+='<text x="'+(W/2)+'" y="'+(H-38)+'" text-anchor="middle" font-size="15" fill="#9A8A92">LIFE BOOK ・ ふたりの人生の相性（占いの読みです）</text>';
  return s+'</svg>'; }

// ---- 相性のわけ（くわしく） ----
function whyHTML(A,B,an){ var it=[];
  it.push(['🌟 星座（西洋占星術）',A.nm+'は'+A.F.sun+'（'+A.F.sunEl+'）、'+B.nm+'は'+B.F.sun+'（'+B.F.sunEl+'）。'+{same:'同じ「'+A.F.sunEl+'」のエレメントどうしは、気持ちの温度が近い組み合わせです。',help:'「火と風」「地と水」は、おたがいを生かし合う組み合わせです。',spark:'ちがうエレメントどうしは、ぶつかりながら学び合う組み合わせです。'}[an.w]]);
  it.push(['🌙 月星座',A.nm+'の月は'+A.F.moon+'、'+B.nm+'の月は'+B.F.moon+'。月は、心の奥の気持ちを表します。'+(A.F.moonEl===B.F.moonEl?'ふたりの月は同じエレメント。家でくつろぐ時の感じ方が似ています。':'')]);
  it.push(['🌿 四柱推命（五行）',A.nm+'の日主は'+A.F.dayMaster+'（'+A.F.me+'）、'+B.nm+'の日主は'+B.F.dayMaster+'（'+B.F.me+'）。'+{same:'同じ五行は「比和（ひわ）」。似た者どうしです。',give:A.F.me+'は'+B.F.me+'を生む「相生（そうしょう）」。'+A.nm+'が'+B.nm+'を育てます。',get:B.F.me+'は'+A.F.me+'を生む「相生（そうしょう）」。'+B.nm+'が'+A.nm+'を育てます。',ctl:A.F.me+'は'+B.F.me+'を剋す「相剋（そうこく）」。鍛え合う関係です。',ctld:B.F.me+'は'+A.F.me+'を剋す「相剋（そうこく）」。鍛え合う関係です。',none:''}[an.g]+(an.k?' さらに日主どうしが「干合」で、強く引き合います。':'')]);
  if(A.hmName&&B.hmName) it.push(['🧭 九星気学',A.nm+'は'+A.hmName+'、'+B.nm+'は'+B.hmName+'。'+{same:'同じ気どうしで、安心できる関係です。',give:'気が助け合う関係です。',get:'気が助け合う関係です。',ctl:'ちがう気から学び合う関係です。',ctld:'ちがう気から学び合う関係です。',none:''}[an.q]]);
  if(A.lp&&B.lp) it.push(['🔢 数秘術',A.nm+'の運命数は'+A.lp+'、'+B.nm+'は'+B.lp+'。'+(an.lp?'同じ数どうしは、人生のテーマが似ています。':'')]);
  it.push(['🌊 運の波',an.ov?an.ov.s+'年から'+an.ov.e+'年ごろ、ふたりの大運（10年ごとの運の流れ）が同時に良くなります。':'ふたりの運の波が、同時に高まる時期は見つかりませんでした。交代で支え合う関係です。']);
  return '<div class="as-why">'+it.map(function(x){ return '<p><b>'+E(x[0])+'</b><br>'+E(x[1])+'</p>'; }).join('')+'<p class="as-note">占いの読みです。ふたりの本当の関係を決めるものではありません。友だちの Channel の「これから」は書いていません。</p></div>'; }

// ---- 画面 ----
var CSS='#asDlg{position:fixed;inset:0;z-index:9000;background:rgba(60,40,55,.45);overflow-y:auto;-webkit-overflow-scrolling:touch;font-family:"Hiragino Sans","Noto Sans JP","Yu Gothic",sans-serif}'+
'#asDlg .as-box{background:#FFF8FA;max-width:560px;margin:0 auto;min-height:100%;padding:14px 14px 40px;box-sizing:border-box}'+
'#asDlg h2{font-size:20px;margin:6px 0 4px;color:#4A3B47;text-align:center}#asDlg .as-sub{font-size:14px;color:#7A6872;text-align:center;margin:0 0 12px;line-height:1.6}'+
'#asDlg .as-back{border:0;border-radius:999px;background:#ff6f9a;color:#fff;font-weight:700;font-size:15px;padding:9px 18px;min-height:42px;cursor:pointer}'+
'#asDlg .as-list{display:grid;gap:10px}#asDlg .as-fr{display:flex;align-items:center;gap:10px;width:100%;text-align:left;border:2px solid #F5C6D4;background:#fff;border-radius:16px;padding:10px 12px;min-height:58px;cursor:pointer;font-size:16px;color:#4A3B47}'+
'#asDlg .as-fr b{font-size:17px}#asDlg .as-fr small{display:block;color:#8A7A82;font-size:13px;margin-top:2px}#asDlg .as-fr .as-dot{width:34px;height:34px;border-radius:50%;flex:none}'+
'#asDlg .as-tabs{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:0 0 12px}#asDlg .as-tab{border:2px solid #ff6f9a;background:#fff;color:#E5507E;border-radius:999px;font-weight:700;font-size:15px;min-height:44px;cursor:pointer}#asDlg .as-tab.on{background:#ff6f9a;color:#fff}'+
'#asDlg .as-page svg{width:100%;height:auto;display:block;border-radius:18px;box-shadow:0 4px 18px rgba(200,120,150,.25)}'+
'#asDlg .as-acts{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:14px 0}#asDlg .as-acts button{min-height:46px;border-radius:999px;font-weight:700;font-size:15px;cursor:pointer}'+
'#asDlg .as-share{background:#fff;border:2px solid #5EC4EC;color:#1F86B3}#asDlg .as-whyb{background:#ff6f9a;border:0;color:#fff}'+
'#asDlg .as-why{background:#fff;border-radius:16px;padding:6px 16px;font-size:15px;line-height:1.75;color:#4A3B47}#asDlg .as-why .as-note{font-size:13px;color:#8A7A82}'+
'#asDlg .as-none{background:#fff;border-radius:16px;padding:16px;text-align:center;font-size:15px;line-height:1.8}#asDlg .as-inv{border:0;border-radius:999px;background:#ff6f9a;color:#fff;font-weight:700;font-size:16px;min-height:46px;padding:0 22px;cursor:pointer;margin-top:8px}'+
'@media(min-width:900px){#asDlg .as-box{max-width:620px;margin:24px auto;border-radius:24px;min-height:0}}';
function friends(){ var out=[]; try{ var L=(typeof fbFriends==='function'?fbFriends():store.get(KEY_FRIEND,[]))||[]; for(var i=0;i<L.length&&out.length<60;i++){ var f=L[i]; try{ var P=makeBirth(f.s,{ country:f.c||null, force:f.f||null }); out.push({ f:f, X:info(P) }); }catch(e){} } }catch(e){} return out; }
var me=null, list=null, sel=null, rel='tomo';
function dlg(){ var d=document.getElementById('asDlg'); if(!d){ var st=document.createElement('style'); st.textContent=CSS; document.head.appendChild(st); d=document.createElement('div'); d.id='asDlg'; d.setAttribute('role','dialog'); d.setAttribute('aria-modal','true'); document.body.appendChild(d); d.addEventListener('click',onClick); } return d; }
function close(){ var d=document.getElementById('asDlg'); if(d) d.remove(); document.documentElement.style.overflow=''; }
function showList(){ var d=dlg(); var h='<div class="as-box"><button type="button" class="as-back" data-as="back">← 戻る</button><h2>💞 ふたりの人生の相性</h2><p class="as-sub">'+E(me.nm)+'と、友だちの Channel を並べて、<br>ふたりの物語を1ページの絵本にします。</p>';
  if(!list.length) h+='<div class="as-none">まだ友だちがいません。<br>友だちに紹介してつながると、<br>その人の Channel との物語が読めます。<br><button type="button" class="as-inv" data-as="invite">🎁 友だちに紹介する</button></div>';
  else h+='<div class="as-list">'+list.map(function(o,i){ return '<button type="button" class="as-fr" data-as-i="'+i+'"><span class="as-dot" style="background:'+GO_COL[o.X.F.me]+'"></span><span><b>'+E(o.X.nm)+'</b><small>'+E((o.f.by||'友だち')+'さんの Channel ・ '+(o.X.cn||'')+' ・ '+o.X.F.sun)+'</small></span></button>'; }).join('')+'</div>';
  d.innerHTML=h+'</div>'; d.scrollTop=0; }
function showPage(){ var d=dlg(), B=sel.X, an=analyze(me,B), S=story(me,B,rel,an);
  var h='<div class="as-box"><button type="button" class="as-back" data-as="list">← 戻る</button><h2>'+E(me.nm)+' と '+E(B.nm)+'</h2><p class="as-sub">ふたりは、どんな関係で出会う？</p>';
  h+='<div class="as-tabs">'+Object.keys(REL).map(function(k){ return '<button type="button" class="as-tab'+(k===rel?' on':'')+'" data-as-rel="'+k+'">'+REL[k][0]+'</button>'; }).join('')+'</div>';
  h+='<div class="as-page">'+pageSVG(me,B,rel,an,S)+'</div>';
  h+='<div class="as-acts"><button type="button" class="as-share lbfs" data-as="share">🩵 友だちにシェア</button><button type="button" class="as-whyb" data-as="why">📖 相性のわけを読む</button></div><div id="asWhy" hidden>'+whyHTML(me,B,an)+'</div>';
  d.innerHTML=h+'</div>'; }
function onClick(e){ var t=e.target.closest('button'); if(!t) return; var a=t.getAttribute('data-as');
  if(a==='back') return close(); if(a==='list'){ showList(); return; }
  if(a==='invite'){ close(); try{ openFriend(); }catch(_){} return; }
  if(a==='why'){ var w=document.getElementById('asWhy'); if(w){ w.hidden=!w.hidden; t.textContent=w.hidden?'📖 相性のわけを読む':'📖 相性のわけをとじる'; if(!w.hidden) w.scrollIntoView({ behavior:'smooth', block:'start' }); } return; }
  if(a==='share'){ var svg=document.querySelector('#asDlg .as-page svg'); if(svg&&window.lbShare2) window.lbShare2.open(svg); return; }
  if(t.hasAttribute('data-as-rel')){ rel=t.getAttribute('data-as-rel'); var sc=document.getElementById('asDlg').scrollTop; showPage(); document.getElementById('asDlg').scrollTop=sc; return; }
  if(t.hasAttribute('data-as-i')){ sel=list[+t.getAttribute('data-as-i')]; rel='tomo'; showPage(); document.getElementById('asDlg').scrollTop=0; return; } }
function open(P){ me=info(P); list=friends(); document.documentElement.style.overflow='hidden'; showList(); }
window.LBAISHO={ open:open, analyze:analyze, story:story, info:info };
})();
