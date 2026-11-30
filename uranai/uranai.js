// ===== 🔮 Channelの占い（v178.227、MITSUさん 2026-11-30「channelの占いという場所を作って、各5〜20ページくらい」・全部無料） =====
// ・Life Home の「🔮 Channelの占い」を押した時だけ読みこむ（ゲーム本体は重くならない）。
// ・文章は端末の中で作る（サーバーの読み書きなし・AIなし → 費用0円）。
// ・星・命式・名前の響きは、ゲームの中で人生に効いているもの（fortunePlan / P.oto）と同じ。読むだけで、人生は変わらない。
// ・「今年」は、物語の中の今の年で変わる。「占いと、実際の人生」は、今の年齢までの出来事だけを使う（先のことは見せない）。
(function(){
'use strict';
var U = window.LBURN = window.LBURN || {};
var esc2 = function(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); };
U.esc = esc2;
// 名前：日本語・中国語・ローマ字はそのまま。ほかの文字（インド・タイ・アラビアなど）は、読めるようにカタカナで
U.nm = function(P){ var g=String(P.given||''); if(/^[\u3040-\u30ff\u3400-\u9fffA-Za-z\u00c0-\u024f\s・ー'\-\.]+$/.test(g)) return esc2(g); var k=(P.oto&&P.oto.kana)||''; return esc2(k||g); };
// 人ごとに決まる、くり返しても同じ選び方（乱数は使わない）
function hh(s){ var h=2166136261; s=String(s); for(var i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); } return h>>>0; }
U.pick = function(P,k,arr){ return arr[hh(P.seed+'|urn|'+k)%arr.length]; };
U.hh = hh;

// --- 星の位置（JPL のおおよその軌道要素。1800〜2050年で、星座がわかるくらいの正しさ） ---
var EL = {
  me:[0.38709927,0.20563593,252.25032350,77.45779628,149472.67411175,0.16047689],
  ve:[0.72333566,0.00677672,181.97909950,131.60246718,58517.81538729,0.00268329],
  ea:[1.00000261,0.01671123,100.46457166,102.93768193,35999.37244981,0.32327364],
  ma:[1.52371034,0.09339410,-4.55343205,-23.94362959,19140.30268499,0.44441088],
  ju:[5.20288700,0.04838624,34.39644051,14.72847983,3034.74612775,0.21252668],
  sa:[9.53667594,0.05386179,49.95424423,92.59887831,1222.49362201,-0.41897216]
};
function helio(k,T){ var e=EL[k], a=e[0], ec=e[1], L=e[2]+e[4]*T, w=e[3]+e[5]*T; var M=((L-w)%360+360)%360*Math.PI/180;
  var E=M; for(var i=0;i<8;i++) E=E-(E-ec*Math.sin(E)-M)/(1-ec*Math.cos(E));
  var x=a*(Math.cos(E)-ec), y=a*Math.sqrt(1-ec*ec)*Math.sin(E); var wr=w*Math.PI/180;
  return [x*Math.cos(wr)-y*Math.sin(wr), x*Math.sin(wr)+y*Math.cos(wr)]; }
// 地球から見た、その星の黄経（0〜360度）
U.lonOf = function(k,y,m,d,hour){ var J=jdn(y,m,d)+((hour||12)-12)/24; var T=(J-2451545)/36525; var p=helio(k,T), g=helio('ea',T);
  var l=Math.atan2(p[1]-g[1],p[0]-g[0])*180/Math.PI; return (l%360+360)%360; };
U.signOf = function(k,y,m,d,hour){ return Math.floor(U.lonOf(k,y,m,d,hour)/30); };

// --- この人の星と命式をまとめる ---
U.chart = function(P){ if(P._urn) return P._urn; var F=fortunePlan(P);
  var si=SIGNS.indexOf(F.sun), mi=SIGNS.indexOf(F.moon), ai=SIGNS.indexOf(F.asc);
  var pl={ me:U.signOf('me',P.year,P.month,P.day,P.hour), ve:U.signOf('ve',P.year,P.month,P.day,P.hour), ma:U.signOf('ma',P.year,P.month,P.day,P.hour),
    ju:U.signOf('ju',P.year,P.month,P.day,P.hour), sa:U.signOf('sa',P.year,P.month,P.day,P.hour) };
  // 水星・金星は、太陽から大きくは離れない（計算のずれで離れすぎた時は、太陽の星座の近くに寄せる）
  ['me','ve'].forEach(function(k){ var lim=k==='me'?1:2; var dd=((pl[k]-si)%12+12)%12; if(dd>lim&&dd<12-lim) pl[k]=si; });
  var C={ F:F, si:si, mi:mi, ai:ai, pl:pl };
  // 4つの元素の数（太陽・月・上昇宮・水星・金星・火星・木星・土星）
  var cnt={火:0,地:0,風:0,水:0}; [si,mi,ai,pl.me,pl.ve,pl.ma,pl.ju,pl.sa].forEach(function(i){ cnt[SIGN_EL[i]]++; }); C.elc=cnt;
  P._urn=C; return C; };

// 物語の中の「いま」（年と月）
U.now = function(P,c){ try{ var sn=storyNow(P,c.ageF!=null?c.ageF:c.age); return { y:sn.y, m:sn.m||6, age:c.age }; }catch(e){ return { y:P.year+(c.age|0), m:6, age:c.age|0 }; } };
// その年の干支
U.yearGZ = function(y){ var i=((y-4)%60+60)%60; return { s:i%10, b:i%12 }; };
// 通変星（日主から見た、もうひとつの干の関係）
var TSUHEN=['比肩','劫財','食神','傷官','偏財','正財','偏官','正官','偏印','印綬'];
U.TSUHEN=TSUHEN;
U.tsuhen = function(dayS,oS){ var GOx=['木','火','土','金','水']; var a=GOx.indexOf(STEM_GOGYO[dayS]), b=GOx.indexOf(STEM_GOGYO[oS]); var same=(dayS%2)===(oS%2);
  var rel=((b-a)%5+5)%5; // 0=同じ 1=生じる 2=剋す 3=剋される 4=生じられる
  return TSUHEN[rel*2+(same?0:1)]; };
U.stemIdx = function(ch){ return STEMS.indexOf(ch); };
U.branchIdx = function(ch){ return BRANCHES.indexOf(ch); };

// --- 本の形：ページ = { t:見出し, h:中身のHTML } ---
U.books = []; // { id, ic, name, make(P,L,c) → [pages] }
U.addBook = function(b){ U.books.push(b); };
})();
// ===== ⭐ 星座占い（5ページ） =====
(function(){
var U=window.LBURN, e=U.esc;
var GL=['♈','♉','♊','♋','♌','♍','♎','♏','♐','♑','♒','♓'];
var PERIOD=['3月21日〜4月19日','4月20日〜5月20日','5月21日〜6月21日','6月22日〜7月22日','7月23日〜8月22日','8月23日〜9月22日','9月23日〜10月23日','10月24日〜11月22日','11月23日〜12月21日','12月22日〜1月19日','1月20日〜2月18日','2月19日〜3月20日'];
U.GL=GL;
var SUN=[
 ['いちばん最初の星座。思い立ったら、もう走り出しています。','迷うより、まず動いてみる人です。うまくいかなくても、すぐに立ち上がって、また次へ向かいます。まっすぐな気持ちは、まわりの人の背中も押します。'],
 ['ゆっくり、じっくり、自分のペースで進む星座です。','おいしいもの、心地よい音、やわらかな手ざわり。五感で感じる幸せを、だれよりも大切にします。一度決めたことは、時間がかかっても、最後までやりとげます。'],
 ['好奇心がいっぱいで、話すのも聞くのも大好きな星座です。','「なんで？」「どうして？」が口ぐせ。いろいろなことを少しずつ知っていくのが楽しい人です。言葉で人と人をつなぐ、橋のような役目を持っています。'],
 ['あたたかい心で、身近な人をつつみこむ星座です。','家族や仲間を守ることに、大きな力を出します。人の気持ちの小さな変化に気づき、そっと寄りそいます。「おかえり」と言える場所をつくる人です。'],
 ['太陽に守られた、明るく堂々とした星座です。','その場にいるだけで、まわりがぱっと明るくなります。自分らしく輝くことが、人を元気づけることを知っています。ほめられると、もっとがんばれる人です。'],
 ['ていねいで、細かいところまでよく気がつく星座です。','人の役に立つことに、静かな喜びを感じます。だれも気づかないところを整え、みんなが過ごしやすい場をつくります。まじめで、心のやさしい働き者です。'],
 ['人と人との間に、ちょうどよい調和をつくる星座です。','美しいもの、きれいな言葉、気持ちのよいやりとりを大切にします。どちらの言い分もよく聞いて、みんなが笑える答えを探せる人です。'],
 ['深く、まっすぐに、ひとつのことを見つめる星座です。','好きになったものには、心のすべてをかたむけます。表には出さなくても、内側には大きな情熱があります。一度信じた人を、ずっと大切にします。'],
 ['自由と冒険を愛する、旅人の星座です。','遠くの景色、知らない文化、新しい考え方に、心がおどります。明るく前向きで、困った時も「なんとかなるさ」と笑える強さがあります。'],
 ['高い山を、一歩ずつ登っていく星座です。','目標を決めたら、こつこつ努力を積み重ねます。責任感が強く、まわりから頼りにされます。年を重ねるほど、味わい深く輝いていく人です。'],
 ['ほかの人とはちがう、自分だけの考えを大切にする星座です。','「ふつうはこう」にしばられず、新しい形を思いつきます。だれとでも同じ目の高さで話せる、心の広い人です。未来のことを考えるのが好きです。'],
 ['やさしく、感じる力のとても豊かな星座です。','人の悲しみも喜びも、自分のことのように感じます。音楽や絵や物語の世界に、深く入っていけます。夢見る力で、まわりの人の心をいやします。']
];
var LIKE=[
 ['かけっこや競争','新しい遊び','「いちばん！」になること','冒険の物語'],
 ['おいしいごはん','花や緑','お気に入りの毛布','のんびりした午後'],
 ['おしゃべり','本や雑誌','新しいことば','いろんな友だち'],
 ['家族のごはん','思い出の写真','手作りのもの','やさしい歌'],
 ['人前で何かをすること','明るい色の服','ほめてもらうこと','お祭りやパーティ'],
 ['きれいに片づいた部屋','こまかい作業','人の役に立つこと','健やかな毎日の習慣'],
 ['きれいな景色','おしゃれ','友だちとの楽しい時間','音楽や絵'],
 ['ひみつの場所','なぞ解き','夢中になれる趣味','信じられる人との深い話'],
 ['旅行','広い空の下','外国のこと','知らないことを学ぶこと'],
 ['目標を決めること','伝統のあるもの','長く使える道具','山や古い町並み'],
 ['新しい発明','宇宙や科学','仲間とのつながり','人とちがうアイデア'],
 ['海や水辺','音楽','物語や映画','動物や小さな命']
];
var TALENT=['はじめの一歩をふみ出す力','あきらめずに続ける力','ことばで伝える力','人の心を感じとる力','人を元気にする力','すみずみまで整える力','人と人をつなぐ力','ひとつのことを深める力','遠くまで夢を広げる力','目標まで登りきる力','新しい形を思いつく力','人の痛みに寄りそう力'];
var COMPAT_EL={
 火:'同じ火の星座（牡羊座・獅子座・射手座）とは、いっしょにいるだけで元気が出ます。風の星座（双子座・天秤座・水瓶座）は、火をもっと大きく燃やしてくれる、いい相棒です。',
 地:'同じ地の星座（牡牛座・乙女座・山羊座）とは、安心して長くつきあえます。水の星座（蟹座・蠍座・魚座）は、乾いた大地をうるおすように、心をやわらかくしてくれます。',
 風:'同じ風の星座（双子座・天秤座・水瓶座）とは、話がつきません。火の星座（牡羊座・獅子座・射手座）は、風に勢いをくれる、楽しい仲間です。',
 水:'同じ水の星座（蟹座・蠍座・魚座）とは、ことばがなくても気持ちが通じます。地の星座（牡牛座・乙女座・山羊座）は、水をしっかり受け止めてくれる、たのもしい存在です。'
};
var COMPAT_TIP=[
 '急ぎすぎた時は、相手の歩く速さに合わせてみると、もっと仲よくなれます。',
 '変化をこわがらずに、相手の新しい提案にものってみると、世界が広がります。',
 '話すのと同じくらい、相手の話をゆっくり聞くと、心の距離がちぢまります。',
 '心配な気持ちは、ことばにして伝えると、相手もほっとします。',
 '相手を主役にしてあげる時間をつくると、きずなが深まります。',
 '相手の小さな失敗を、笑ってゆるしてあげると、もっとあたたかい関係になります。',
 '時には自分の本当の気持ちを、はっきり伝えてみると、相手も安心します。',
 '心の中を少しだけ見せてあげると、相手はとてもうれしく感じます。',
 '自由を大切にしながら、約束もひとつ守ると、信頼が大きく育ちます。',
 'がんばりすぎない姿を見せると、相手はもっと近くに感じてくれます。',
 'みんなの中のひとりではなく、特別なひとりとして相手を見ると、心が通います。',
 '相手に合わせすぎず、自分の「いや」も大切にすると、よい関係が長く続きます。'
];
var LUCKY=[
 ['赤','1','広い公園','スニーカー','火曜日'],['緑','6','花屋さん','やわらかいクッション','金曜日'],['黄色','5','本屋さん','ノート','水曜日'],
 ['銀色','2','台所','写真たて','月曜日'],['金色','1','ステージ','ブローチ','日曜日'],['ネイビー','5','整った机','手帳','水曜日'],
 ['ピンク','6','美術館','鏡','金曜日'],['深い赤','8','静かな図書館','鍵','火曜日'],['紫','3','空港や駅','地図','木曜日'],
 ['こげ茶','8','山の道','時計','土曜日'],['空色','4','星の見える丘','新しい道具','土曜日'],['海の青','7','海辺','音楽プレーヤー','木曜日']
];
// 今年（木星がめぐる場所）。太陽の星座から数えて何番目か
var YEAR_H=[
 '自分自身が、ぐんと大きく育つ年。新しい自分に出会えます。やってみたかったことに、手をのばすのにぴったりです。',
 '身のまわりの「ゆたかさ」がふえる年。好きなもの、大切なものが、自然と集まってきます。',
 'ことばと学びの年。近くの人との会話から、うれしい知らせやヒントが届きます。',
 '家と家族の年。帰る場所が、もっとあたたかくなります。家の中に、笑い声がふえます。',
 '楽しむことの年。遊び、趣味、好きなことに夢中になるほど、毎日が輝きます。',
 '毎日をととのえる年。小さな習慣を大切にすると、心も体も軽くなります。',
 '出会いの年。大切な人との関係が深まったり、新しい仲間ができたりします。',
 '深いつながりの年。人から受けとるもの、受けつぐものに、恵まれます。',
 '遠くへ広がる年。旅や学びを通して、見える世界が大きく変わります。',
 '目標に近づく年。がんばってきたことが、まわりに認められます。',
 '仲間と夢の年。同じ思いを持つ人と出会い、未来の楽しみがふえます。',
 '心を休める年。ひとりの静かな時間が、次の大きな一歩の準備になります。'
];
U.YEAR_H=YEAR_H;
U.addBook({ id:'seiza', ic:'⭐', name:'星座占い', make:function(P,L,c){
  var C=U.chart(P), si=C.si, nm=U.nm(P), el=SIGN_EL[si];
  var pages=[];
  pages.push({ t:'あなたの星座', h:'<div class="urn-big">'+GL[si]+'</div><p class="urn-c"><b class="urn-sign">'+e(SIGNS[si])+'</b><br><small>'+PERIOD[si]+'生まれ・'+el+'の星座</small></p>'
    +'<p>'+nm+'は、'+P.month+'月'+P.day+'日に生まれた<b>'+e(SIGNS[si])+'</b>。'+SUN[si][0]+'</p><p>'+SUN[si][1]+'</p>' });
  pages.push({ t:'好きなこと・得意なこと', h:'<p>'+e(SIGNS[si])+'の'+nm+'が、心をひかれやすいもの。</p><ul class="urn-ul">'+LIKE[si].map(function(x){ return '<li>'+x+'</li>'; }).join('')+'</ul>'
    +'<p class="urn-box">いちばんの宝物は、<b>'+TALENT[si]+'</b>。この力は、人生のいろいろな場面で、'+nm+'を助けてくれます。</p>' });
  var same=SIGNS.filter(function(s,i){ return i!==si&&SIGN_EL[i]===el; }), pair={火:'風',地:'水',風:'火',水:'地'}[el];
  var good=SIGNS.filter(function(s,i){ return SIGN_EL[i]===pair; });
  pages.push({ t:'人との相性', h:'<p>'+COMPAT_EL[el]+'</p><p class="urn-tags"><span>💗 '+same.concat(good).map(e).join('</span><span>💗 ')+'</span></p>'
    +'<p class="urn-box">'+nm+'へのひとこと：'+COMPAT_TIP[si]+'</p>' });
  var Lk=LUCKY[si];
  pages.push({ t:'ラッキーなもの', h:'<table class="urn-tb"><tr><th>色</th><td>'+Lk[0]+'</td></tr><tr><th>数字</th><td>'+Lk[1]+'</td></tr><tr><th>場所</th><td>'+Lk[2]+'</td></tr><tr><th>もちもの</th><td>'+Lk[3]+'</td></tr><tr><th>曜日</th><td>'+Lk[4]+'</td></tr></table>'
    +'<p>'+nm+'が元気のない日は、'+Lk[0]+'のものを身につけたり、'+Lk[2]+'へ行ってみたりすると、気持ちが明るくなりやすいと言われています。</p>' });
  var N=U.now(P,c), ju=U.signOf('ju',N.y,N.m,15,12), h=((ju-si)%12+12)%12;
  pages.push({ t:'今年の'+nm, h:'<p class="urn-c"><small>物語の中の '+N.y+'年</small></p><p>いま、幸運の星・木星は<b>'+e(SIGNS[ju])+'</b>にいます。'+e(SIGNS[si])+'から数えて'+(h+1)+'番目の場所です。</p><p class="urn-box">'+YEAR_H[h]+'</p>'
    +'<p class="urn-note">木星は、約12年で星座をひとめぐりします。年がかわると、ここも変わります。</p>' });
  return pages; } });
})();
// ===== 🪐 西洋占星術（13ページ） =====
(function(){
var U=window.LBURN, e=U.esc;
var SUN=[
 '自分の力で道を切りひらくこと。「やってみたい！」の気持ちに正直に生きるほど、人生がいきいきします。',
 '自分にとって本当に価値のあるものを、ゆっくり育てること。あせらず積み重ねたものが、一生の財産になります。',
 '知ること、伝えること。たくさんの人や考えにふれるほど、心が軽やかに広がります。',
 '大切な人を守り、育てること。安心できる居場所をつくることが、そのまま生きる力になります。',
 '自分らしく輝くこと。心から楽しんでいる姿そのものが、まわりへの贈りものになります。',
 '毎日をていねいに生きること。小さな「ありがとう」を集めるほど、心が満たされます。',
 '人とのあいだに美しい調和をつくること。だれかといっしょに歩くことで、自分のよさにも気づきます。',
 '本当に大切なものを、深く知ること。変わることをおそれずに進むたびに、生まれ変わるように強くなります。',
 '広い世界を知り、自分の答えを見つけること。旅も学びも、心の地図をどんどん大きくします。',
 '目標をかかげて、それを形にすること。時間をかけて登った山の上で、いちばんの景色に出会います。',
 '自分らしい自由と、みんなの未来を大切にすること。人とちがう考えが、新しい道をつくります。',
 '目に見えないつながりを感じること。やさしさと想像する力が、まわりの人の心をいやします。'
];
var MOON=[
 '思いきり体を動かした後に、心がすっきりします。がまんしすぎると、もやもやがたまりやすいほうです。',
 'おいしいものを食べて、ふかふかの布団で眠ると、心が元気になります。変わらない毎日が安心のもとです。',
 'だれかと話すと、気持ちが整います。新しい本や知らない話が、心のごはんになります。',
 '家族や身近な人とすごす時間に、いちばんほっとします。「おかえり」のひとことが宝物です。',
 'だれかに気づいてもらえた時、心がぽかぽかします。好きなことに夢中になる時間も大切です。',
 '部屋がきれいに片づいていると、心も落ち着きます。だれかの役に立てた日は、ぐっすり眠れます。',
 'きれいなものにふれたり、仲のよい人と笑ったりすると、心が安らぎます。争いごとは少し苦手です。',
 '信じられる人と、本音で話せた時に、心から安心します。ひとりで考える時間も必要です。',
 '外へ出かけたり、遠くの景色をながめたりすると、気持ちが晴れます。しばられるのは苦手です。',
 'やるべきことを終えた後に、ほっとします。少しずつでも前に進んでいると、心が安定します。',
 '自分らしくいられる場所で、心が自由になります。ひとりの時間と、仲間との時間の両方が必要です。',
 '音楽や物語の世界にひたると、心がいやされます。人の気持ちを感じやすいので、休む時間を大切に。'
];
var ASC=[
 '元気で、はきはきした人。初めて会った人には「行動が早い人だな」と見られやすいです。',
 'おっとりして、やさしそうな人。そばにいると、なんだか安心すると言われます。',
 '話しやすくて、明るい人。表情がくるくる変わり、若々しく見られます。',
 'あたたかくて、面倒見のよさそうな人。初めて会った人も、つい心をひらきます。',
 '華やかで、目立つ人。その場にいるだけで、空気がぱっと明るくなります。',
 'きちんとしていて、まじめそうな人。信頼できる人だと思われやすいです。',
 '感じがよく、上品な人。人当たりがやわらかく、だれとでもすぐなじみます。',
 'ふしぎな魅力のある人。静かでも、どこか目がはなせない存在感があります。',
 '自由で、のびのびした人。ほがらかで、話すと楽しい人だと思われます。',
 '落ち着いていて、しっかりした人。年齢よりも大人っぽく見られることがあります。',
 '個性的で、さっぱりした人。だれに対しても同じ態度で接する、ふしぎな人です。',
 'やわらかくて、ふんわりした人。守ってあげたくなる、やさしい雰囲気があります。'
];
var MERC=[
 '思ったことを、すぐに口に出すタイプ。考えるのも決めるのも速く、話がまっすぐです。',
 'じっくり考えてから話すタイプ。一度覚えたことは、ずっと忘れません。',
 '頭の回転が速く、話題が豊富。いくつものことを同時に考えられます。',
 '気持ちのこもった話し方をします。思い出をよく覚えていて、話に心がこもります。',
 '話すと、まわりが楽しくなる人。自分の考えを、堂々と伝えられます。',
 'ことばえらびが、ていねいで正確。こまかい所まで、よく見て考えます。',
 '相手の気持ちを考えながら話す人。やわらかいことばで、上手に伝えます。',
 'ものごとの奥にあるものを、見ぬく力があります。短いことばに重みがあります。',
 '大きな考えを語るのが好き。ことばに前向きな力があり、人をはげまします。',
 '筋道を立てて考える人。言ったことは守る、という信頼があります。',
 'ひらめきが鋭く、人と同じ考え方をしません。新しいアイデアがどんどんわきます。',
 '想像する力が豊かで、絵や音で考えるタイプ。ことばにならない気持ちも感じとります。'
];
var VEN=[
 '好きになったら、まっすぐ伝えるタイプ。いっしょに何かに挑戦できる人にひかれます。',
 'ゆっくり育つ愛を大切にします。おいしいごはんや、心地よい時間を分かち合うのが幸せ。',
 '話していて楽しい人が好き。軽やかなやりとりの中で、気持ちが近づきます。',
 '家族のように大切にし合える関係を求めます。手料理や手紙に、愛がこもります。',
 '特別な人として大切にされたい、そして相手もそうしたい。愛情表現が豊かです。',
 '相手のために、さりげなく尽くす愛し方。小さな気づかいに、心がこもっています。',
 'おたがいを尊重し合える、美しい関係が理想。センスのよいものが好きです。',
 '深く、一途に愛します。心から信じた相手とは、たましいでつながるような関係に。',
 '自由を認め合える人が好き。いっしょに出かけたり、学んだりすると気持ちが深まります。',
 '長く続く信頼を大切にします。ことばより、行動で愛を示すタイプです。',
 '友だちのような関係から始まる愛が多め。相手の個性をまるごと好きになります。',
 'やさしさと思いやりにあふれた愛し方。相手の夢を、自分の夢のように応援します。'
];
var MARS=[
 '思い立ったら一直線。短い時間でぐっと集中して、一気にやりとげます。',
 'ゆっくりでも、決してあきらめないがんばり方。最後に勝つのは、ねばり強さです。',
 'いろいろなことに同時に取り組むのが得意。ことばと頭を使ってたたかいます。',
 '大切な人のためなら、思いがけない力が出ます。守るものがあると強くなります。',
 'みんなの前で、堂々と力を出せます。目標が大きいほど、燃えるタイプです。',
 '計画を立てて、こつこつ進めるがんばり方。ていねいな仕事ぶりが光ります。',
 'みんなと協力しながら進めるのが得意。相手の気持ちも考えて動きます。',
 '一度決めたら、とことんやりぬきます。かくれた情熱が、大きな力になります。',
 '目標が遠いほど、わくわくして走り出します。前向きな行動力が持ち味です。',
 '長い時間をかけて、確実に結果を出すがんばり方。たよりになる人です。',
 '自分のやり方で、新しい道を切りひらきます。決まりきった方法は苦手です。',
 '気持ちがのった時に、大きな力を発揮します。だれかのためのがんばりは特に強いです。'
];
var JUP=[
 '自分から動くことで、チャンスがやってきます。最初に手をあげる勇気が幸運のたね。',
 '好きなことを長く続けると、ゆたかさにつながります。五感を大切にすると運がひらけます。',
 '人との会話や情報の中に、幸運がかくれています。学ぶことが、そのまま運を広げます。',
 '家族や身近な人を大切にするほど、幸運がめぐってきます。',
 '心から楽しんでいる時に、いちばん運がよくなります。遊び心を忘れずに。',
 '人の役に立つことを積み重ねると、思いがけない恵みが返ってきます。',
 '人とのご縁が、いちばんの幸運。出会いを大切にすると、道がひらけます。',
 'ひとつのことを深めると、大きな実りがあります。人から受けつぐものにも恵まれます。',
 '旅や学びが、幸運の入り口。遠くへ行くほど、運も大きく広がります。',
 'まじめな努力が、しっかり形になります。時間をかけるほど、幸運も大きくなります。',
 '仲間とのつながりから、幸運がやってきます。新しいことに飛びこむのが吉。',
 'やさしさと想像する力が、幸運を呼びます。直感を信じてみると、よい方へ進みます。'
];
var SAT=[
 '人生の宿題は「待つこと」。あせらずに力をためた時、本当の強さが育ちます。',
 '人生の宿題は「変化を受け入れること」。手ばなす勇気が、新しいゆたかさを連れてきます。',
 '人生の宿題は「ひとつを深めること」。広く知るだけでなく、じっくり学ぶと自信になります。',
 '人生の宿題は「自分の気持ちを大切にすること」。人を守るのと同じように、自分も守ってあげて。',
 '人生の宿題は「ありのままの自分を認めること」。ほめられなくても、あなたは輝いています。',
 '人生の宿題は「完ぺきでなくていいと知ること」。少しの失敗が、心をやわらかくします。',
 '人生の宿題は「自分の考えを伝えること」。合わせるだけでなく、ちがいを話し合う力が育ちます。',
 '人生の宿題は「信じてゆだねること」。心をひらくほど、深いきずなが生まれます。',
 '人生の宿題は「ひとつの約束を守りぬくこと」。自由の中に、たしかな軸が育ちます。',
 '人生の宿題は「がんばりすぎないこと」。人にたよれる強さが、人生を楽にします。',
 '人生の宿題は「人と心でつながること」。自分らしさと、みんなの輪の両方を大切に。',
 '人生の宿題は「自分と人との境目を知ること」。やさしさに線を引くことも、愛のひとつです。'
];
var EL_MANY={ 火:'情熱と行動力があふれています。思い立ったらすぐ動ける人です。', 地:'しっかり者で、現実的。形あるものを着実に積み上げる人です。', 風:'頭の回転が速く、人づきあいが上手。ことばと知恵の人です。', 水:'気持ちを感じとる力が豊か。人の心に深く寄りそえる人です。' };
var EL_FEW={ 火:'火が少ないので、たまには思いきって「えいっ」と動いてみると、新しい自分に会えます。', 地:'地が少ないので、毎日の小さな習慣を決めておくと、心が安定します。', 風:'風が少ないので、気持ちをことばにする練習をすると、人との距離がちぢまります。', 水:'水が少ないので、音楽や物語にふれて心をうるおすと、やさしさがもっと育ちます。' };
var SM={
 '火火':'外も内も情熱でいっぱい。まっすぐで、うそのない人です。','火地':'熱い心を、しっかり形にできる人。夢を現実にする力があります。','火風':'元気とアイデアがあふれる人。まわりを巻きこんで進みます。','火水':'外は元気でも、心の中はとても繊細。やさしさをかくし持つ人です。',
 '地火':'落ち着いて見えても、心の中には熱い思い。ここぞという時に大きく動きます。','地地':'どっしりとした安定感の人。まわりから深く信頼されます。','地風':'現実的なのに、考えはやわらか。人とのつながりを上手に生かします。','地水':'まじめで、心のあたたかい人。身近な人を静かに支えます。',
 '風火':'軽やかなのに、心は熱い。好きなことには全力投球です。','風地':'人づきあいが上手で、心はしっかり者。安心してたよられる人です。','風風':'自由な発想の人。いろんな人と、いろんな話を楽しみます。','風水':'明るく話していても、心は深く感じとっています。思いやりの人です。',
 '水火':'やさしく見えて、心の中には強い情熱。大切なもののために燃えます。','水地':'感じる力と、しっかりした心をあわせ持つ人。人をいやす力があります。','水風':'人の気持ちを感じとり、それをことばにできる人。聞き上手で話し上手です。','水水':'感じる力がとても深い人。人の喜びも悲しみも、自分のことのように受けとめます。'
};
var SAT_TR=[
 '自分自身を見つめ直す時期。あせらず、一歩ずつ。','お金や持ちものを見直す時期。本当に必要なものがわかります。','学び直しの時期。ことばや知識を、しっかり身につけられます。',
 '家や家族の土台を固める時期。足もとを大切に。','好きなことを、本気で続ける力が育つ時期。','毎日の習慣を整える時期。体と心を大事に。',
 '人との関係を、まじめに考える時期。約束が大切になります。','人とのつながりを深める時期。心をひらく勇気を。','考え方の土台が育つ時期。学びが自信になります。',
 '社会の中での役わりが、しっかりしてくる時期。','仲間や夢を見直す時期。本当に大切な人がわかります。','静かに心を休め、次の準備をする時期。'
];
function wheelSVG(C){ var R=132, cx=140, cy=140, s='';
  for(var i=0;i<12;i++){ var a0=(180-i*30)*Math.PI/180, a1=(180-(i+1)*30)*Math.PI/180; var col=['#ffd6d6','#e3f2d4','#fff1c4','#d6eaff'][['火','地','風','水'].indexOf(SIGN_EL[i])];
    s+='<path d="M'+cx+','+cy+' L'+(cx+R*Math.cos(a0)).toFixed(1)+','+(cy-R*Math.sin(a0)).toFixed(1)+' A'+R+','+R+' 0 0 0 '+(cx+R*Math.cos(a1)).toFixed(1)+','+(cy-R*Math.sin(a1)).toFixed(1)+' Z" fill="'+col+'" stroke="#fff" stroke-width="2"/>';
    var am=(180-i*30-15)*Math.PI/180; s+='<text x="'+(cx+(R-16)*Math.cos(am)).toFixed(1)+'" y="'+(cy-(R-16)*Math.sin(am)+5).toFixed(1)+'" text-anchor="middle" font-size="14" fill="#8a6070">'+U.GL[i]+'</text>'; }
  s+='<circle cx="'+cx+'" cy="'+cy+'" r="'+(R-30)+'" fill="#fff" stroke="#ffc2d1"/>';
  var pts=[['☉',C.si,'#e8a400'],['☽',C.mi,'#7a86c8'],['ASC',C.ai,'#ff6f9a'],['☿',C.pl.me,'#6a9'],['♀',C.pl.ve,'#e07aa5'],['♂',C.pl.ma,'#d05050'],['♃',C.pl.ju,'#b07a30'],['♄',C.pl.sa,'#666']];
  var used={}; pts.forEach(function(p){ var k=p[1]; used[k]=(used[k]||0)+1; var n=used[k]-1; var am=(180-k*30-9-n*10)*Math.PI/180, rr=R-34-16-(n%2)*20;
    s+='<text x="'+(cx+rr*Math.cos(am)).toFixed(1)+'" y="'+(cy-rr*Math.sin(am)+5).toFixed(1)+'" text-anchor="middle" font-size="'+(p[0]==='ASC'?12:19)+'" font-weight="700" fill="'+p[2]+'">'+p[0]+'</text>'; });
  return '<svg class="urn-wheel" viewBox="0 0 280 280" role="img" aria-label="生まれた時の星の地図">'+s+'</svg>'; }
function pg(name,sign,txt,lead){ return '<p class="urn-c"><b class="urn-sign">'+U.GL[sign]+' '+e(SIGNS[sign])+'</b></p>'+(lead?'<p class="urn-lead">'+lead+'</p>':'')+'<p>'+txt+'</p>'; }
U.addBook({ id:'seiyo', ic:'🪐', name:'西洋占星術', make:function(P,L,c){
  var C=U.chart(P), nm=U.nm(P), pages=[];
  pages.push({ t:'生まれた時の星の地図', h:wheelSVG(C)+'<p>'+nm+'が生まれた'+P.year+'年'+P.month+'月'+P.day+'日、空の星はこんな場所にありました。西洋占星術では、太陽・月・星たちが、それぞれちがう「心の役わり」を持つと考えます。</p>'
    +'<p class="urn-legend">☉太陽 ☽月 ASC上昇宮 ☿水星 ♀金星 ♂火星 ♃木星 ♄土星</p>' });
  pages.push({ t:'☉ 太陽：生き方のテーマ', h:pg('太陽',C.si,SUN[C.si],'太陽は、'+nm+'の「外に向かう顔」と、人生で大切にしたいことを表します。') });
  pages.push({ t:'☽ 月：心が安らぐとき', h:pg('月',C.mi,MOON[C.mi],'月は、'+nm+'の「心の内側」。ほっとする時、素の自分を表します。') });
  pages.push({ t:'ASC 上昇宮：第一印象', h:pg('上昇宮',C.ai,ASC[C.ai],'上昇宮は、生まれた時刻に東の空にのぼっていた星座。人から見た'+nm+'の印象です。') });
  pages.push({ t:'☿ 水星：考え方・話し方', h:pg('水星',C.pl.me,MERC[C.pl.me],'水星は、ことばと考える力の星です。') });
  pages.push({ t:'♀ 金星：好きなもの・愛し方', h:pg('金星',C.pl.ve,VEN[C.pl.ve],'金星は、愛と美しさ、楽しみの星です。') });
  pages.push({ t:'♂ 火星：がんばり方', h:pg('火星',C.pl.ma,MARS[C.pl.ma],'火星は、やる気と行動力の星です。') });
  pages.push({ t:'♃ 木星：幸運のたね', h:pg('木星',C.pl.ju,JUP[C.pl.ju],'木星は、幸運と広がりの星。約12年で空をひとめぐりします。') });
  pages.push({ t:'♄ 土星：人生の宿題', h:pg('土星',C.pl.sa,SAT[C.pl.sa],'土星は、時間をかけて育つ力の星。約29年で空をひとめぐりします。') });
  var ec=C.elc, ks=['火','地','風','水'], mx=ks.slice().sort(function(a,b){ return ec[b]-ec[a]; }), few=mx[3];
  pages.push({ t:'4つの元素のバランス', h:'<p>8つの星が、火・地・風・水のどこにいるかを数えました。</p><div class="urn-bars">'+ks.map(function(k){ return '<div class="urn-bar"><span>'+{火:'🔥 火',地:'🌱 地',風:'🍃 風',水:'💧 水'}[k]+'</span><i style="width:'+(ec[k]/8*100)+'%"></i><b>'+ec[k]+'</b></div>'; }).join('')+'</div>'
    +'<p class="urn-box">いちばん多いのは<b>'+mx[0]+'</b>。'+EL_MANY[mx[0]]+'</p>'+(ec[few]<=1?'<p>'+EL_FEW[few]+'</p>':'') });
  pages.push({ t:'太陽と月の組み合わせ', h:'<p>太陽（外の顔）は<b>'+e(SIGNS[C.si])+'</b>で'+SIGN_EL[C.si]+'、月（心の内側）は<b>'+e(SIGNS[C.mi])+'</b>で'+SIGN_EL[C.mi]+'。</p><p class="urn-box">'+SM[SIGN_EL[C.si]+SIGN_EL[C.mi]]+'</p><p>外から見える'+nm+'と、心の中の'+nm+'。両方を知ると、もっと'+nm+'のことがわかります。</p>' });
  var age=c.age|0, ev=[]; for(var a=12;a<=84;a+=12) ev.push([a,'♃ 木星が戻ってくる年','新しい広がりと、うれしい出会いの時。']);
  ev.push([29,'♄ 土星が戻ってくる年','生き方を見つめ直し、大人として一歩進む時。']); ev.push([58,'♄ 2回目の土星の年','これまでをふり返り、本当に大切なものを選び直す時。']); ev.sort(function(x,y){ return x[0]-y[0]; });
  pages.push({ t:'人生の節目', h:'<p>星がひとめぐりして、生まれた時と同じ場所に戻ってくる年は、人生の節目と言われます。</p><ul class="urn-tl">'+ev.map(function(x){ return '<li class="'+(x[0]<age?'past':x[0]===age?'now':'')+'"><b>'+x[0]+'歳</b> '+x[1]+'<br><small>'+x[2]+(x[0]<age?'（もう過ぎました）':x[0]===age?'（いま！）':'')+'</small></li>'; }).join('')+'</ul>' });
  var N=U.now(P,c), ju=U.signOf('ju',N.y,N.m,15,12), sa=U.signOf('sa',N.y,N.m,15,12), hj=((ju-C.ai)%12+12)%12, hs=((sa-C.ai)%12+12)%12;
  pages.push({ t:'いまの星の流れ', h:'<p class="urn-c"><small>物語の中の '+N.y+'年'+N.m+'月</small></p><p>♃ 木星は<b>'+e(SIGNS[ju])+'</b>に。'+U.YEAR_H[hj]+'</p><p>♄ 土星は<b>'+e(SIGNS[sa])+'</b>に。'+SAT_TR[hs]+'</p><p class="urn-note">星は少しずつ動くので、また読みに来ると、ここが変わっています。</p>' });
  return pages; } });
})();
// ===== 🀄 四柱推命（17ページ） =====
(function(){
var U=window.LBURN, e=U.esc;
var ST=[
 ['大きな木','空に向かってまっすぐ伸びる、大きな木。','まっすぐで、うそがつけない人です。一度決めた方向へ、少しずつでも伸びつづけます。木かげに人が集まるように、まわりから自然とたよられます。'],
 ['草花','風にゆれても折れない、やわらかな草花。','やさしく、しなやかな人です。どんな場所にも根をはって、きれいな花を咲かせます。人と協力するのがとても上手です。'],
 ['太陽','空いっぱいに光をそそぐ、太陽。','明るくて、まっすぐな人です。だれにでも分けへだてなく光をあたえ、まわりを元気にします。かくしごとが苦手な、正直者です。'],
 ['ともしび','暗い夜をやさしく照らす、ろうそくの灯り。','おだやかで、心のあたたかい人です。近くにいる人の心を、静かに照らします。内側には、消えない情熱を持っています。'],
 ['山','どっしりとかまえる、大きな山。','落ち着いていて、ゆるがない人です。いろいろな人を受け入れ、守ることができます。信頼される、たのもしい存在です。'],
 ['田畑','たねを育て、実りをもたらす田畑。','面倒見がよく、人を育てるのが上手な人です。こつこつと手をかけたものが、やがて豊かに実ります。'],
 ['はがね','きたえられて強くなる、はがね。','意志が強く、筋を通す人です。正しいと思うことのためには、がんばりぬきます。きたえられるほど、強く美しくなります。'],
 ['宝石','みがかれて輝く、小さな宝石。','感性がするどく、美しいものを大切にする人です。ていねいにみがかれるほど、ほかにない輝きを放ちます。'],
 ['大きな海','どこまでも広がる、大きな海。','心が広く、自由な人です。いろいろなものを受け入れ、知恵に変えていきます。動きつづけることで、力がわきます。'],
 ['雨つゆ','大地をうるおす、やさしい雨。','静かで、思いやりのある人です。目立たなくても、まわりの人の心をそっとうるおします。感じる力が、とても豊かです。']
];
var GG={
 木:'木の性質は「伸びる力」。新しいことを始め、成長していく力です。春の若葉のように、前向きで、まっすぐです。',
 火:'火の性質は「照らす力」。明るさと情熱で、まわりをあたためます。夏の太陽のように、元気で華やかです。',
 土:'土の性質は「受け止める力」。どっしりと構え、ものごとをまとめます。季節の変わり目のように、つなぐ役わりを持ちます。',
 金:'金の性質は「ととのえる力」。けじめをつけ、筋を通します。秋の澄んだ空気のように、すっきりとした強さがあります。',
 水:'水の性質は「めぐる力」。やわらかく形を変え、知恵を生みます。冬の静けさのように、深く考える力があります。'
};
var GG_MANY={ 木:'木が多いので、やりたいことがたくさん。成長しようとする力がとても強い命式です。', 火:'火が多いので、明るく情熱的。人を引きつける華やかさがあります。', 土:'土が多いので、安定感があり、たよられる命式です。', 金:'金が多いので、意志が強く、決断力があります。', 水:'水が多いので、知恵が深く、柔軟に考えられる命式です。' };
var GG_NONE={ 木:'木がないので、新しいことを始める時は、だれかといっしょだと心強いでしょう。', 火:'火がないので、楽しいことや明るい場所に、自分から近づくと元気が出ます。', 土:'土がないので、毎日のリズムを決めておくと、心が落ち着きます。', 金:'金がないので、「ここまで」と区切りをつける練習をすると、楽になります。', 水:'水がないので、ゆっくり休む時間や、ひとりで考える時間を大切に。' };
var GOOD={
 木:['緑','東','春','植物を育てる・散歩・新しいことを始める'],
 火:['赤やオレンジ','南','夏','人前で話す・明るい場所へ出かける・好きなことを表現する'],
 土:['黄色や茶色','まんなか','季節の変わり目','家を整える・地元を大切にする・人の話を聞く'],
 金:['白や金色','西','秋','ものを整理する・目標を決める・音楽を聞く'],
 水:['黒や青','北','冬','学ぶ・水辺へ行く・ゆっくり眠る']
};
var TS={
 比肩:['自分らしさの星','自分の考えをしっかり持ち、自分の力で進む人。仲間と肩を並べて歩くのが好きです。'],
 劫財:['仲間とつかむ星','負けずぎらいで、仲間とともに大きなことをやりとげる人。人を巻きこむ力があります。'],
 食神:['楽しむ星','おおらかで、楽しむことが上手な人。おいしいものや、好きなことが、人生の力になります。'],
 傷官:['感性の星','感受性がするどく、才能を表現する人。人が気づかないことに気づけます。'],
 偏財:['人とめぐる星','人づきあいが広く、気前のよい人。人とのご縁が、豊かさを運んできます。'],
 正財:['まじめに積む星','誠実で、こつこつ積み上げる人。暮らしを大切に、着実に豊かさを育てます。'],
 偏官:['行動の星','勇気があり、困っている人を放っておけない人。いざという時にたよりになります。'],
 正官:['信頼の星','礼儀正しく、きちんとした人。決まりを守り、まわりから信頼されます。'],
 偏印:['ひらめきの星','ユニークな発想を持つ人。ひとつの場所にとどまらず、自由に学びます。'],
 印綬:['学びの星','知ることが大好きな人。学んだことを、人のために生かせます。']
};
var DY={
 比肩:'自分の足で立つ10年。自分らしさがはっきりして、仲間との関係が深まります。',
 劫財:'仲間と力を合わせる10年。にぎやかで、いろいろな人とかかわります。',
 食神:'楽しみが広がる10年。好きなことや、おいしい時間に恵まれます。',
 傷官:'才能が表に出る10年。感じたことを形にしたくなる時期です。',
 偏財:'出会いが広がる10年。人とのご縁から、思いがけない豊かさが生まれます。',
 正財:'暮らしが安定する10年。こつこつ積み上げたものが、形になります。',
 偏官:'挑戦の10年。勇気を出して動くほど、大きく成長します。',
 正官:'責任をまかされる10年。まわりからの信頼が、自信につながります。',
 偏印:'新しい学びの10年。今までとちがう世界に、心がひかれます。',
 印綬:'学びと支えの10年。人から教わり、守られる中で、心が育ちます。'
};
var RY={
 比肩:'今年は、自分の力をためす年。自分で決めて動くと、手ごたえがあります。',
 劫財:'今年は、仲間の年。だれかといっしょにやると、うまくいきやすいです。',
 食神:'今年は、楽しむ年。好きなことをするほど、運が明るくなります。',
 傷官:'今年は、感性の年。気づいたことを、ことばや形にしてみると吉。',
 偏財:'今年は、ご縁の年。人との出会いが、うれしい流れを運んできます。',
 正財:'今年は、コツコツの年。毎日の積み重ねが、しっかり実ります。',
 偏官:'今年は、勇気の年。少しこわくても、一歩ふみ出すと道がひらけます。',
 正官:'今年は、信頼の年。まじめな姿が、まわりに認められます。',
 偏印:'今年は、ひらめきの年。いつもとちがうことに、ヒントがあります。',
 印綬:'今年は、学びの年。本や人から教わることが、心の栄養になります。'
};
var BY=[
 'ねずみの年の生まれ。小さなチャンスも見のがさない、かしこさを受けついでいます。','うしの年の生まれ。ゆっくりでも、確実に進むねばり強さを受けついでいます。','とらの年の生まれ。勇気と行動力を、生まれ持っています。',
 'うさぎの年の生まれ。やさしさと、人の和をつくる力を受けついでいます。','たつの年の生まれ。大きな夢をえがく力を、生まれ持っています。','へびの年の生まれ。深く考え、ものごとを見ぬく力を受けついでいます。',
 'うまの年の生まれ。明るさと、自由に走る力を生まれ持っています。','ひつじの年の生まれ。おだやかで、人を思いやる心を受けついでいます。','さるの年の生まれ。器用で、工夫する力を生まれ持っています。',
 'とりの年の生まれ。ていねいで、美しいものを見る目を受けついでいます。','いぬの年の生まれ。まじめで、大切な人を守る心を受けついでいます。','いのししの年の生まれ。まっすぐ進む情熱を、生まれ持っています。'
];
var BD=[
 '心の奥は、とても繊細でかしこい人。大切な人とは、こまやかな気づかいで結ばれます。','心の奥は、がまん強く、誠実な人。大切な人と、ゆっくり信頼を育てます。','心の奥は、勇ましく正義感の強い人。大切な人を、全力で守ります。',
 '心の奥は、平和を愛するやさしい人。大切な人とは、おだやかな時間を分かち合います。','心の奥は、夢の大きな人。大切な人と、いっしょに大きな未来をえがきます。','心の奥は、情が深く、一途な人。大切な人を、とことん大事にします。',
 '心の奥は、明るく情熱的な人。大切な人と、楽しいことをいっぱい分かち合います。','心の奥は、思いやりにあふれた人。大切な人のために、静かに尽くします。','心の奥は、遊び心のある人。大切な人を、笑わせるのが大好きです。',
 '心の奥は、こだわりのある美しい人。大切な人との時間を、ていねいに過ごします。','心の奥は、とても誠実な人。一度結ばれたきずなを、ずっと守ります。','心の奥は、純粋でまっすぐな人。大切な人に、まっすぐ気持ちを伝えます。'
];
var KUU={
 '戌亥':'戌亥の天中殺は、心の世界が豊かな人。目に見えないものを大切にすると、運がひらけます。',
 '申酉':'申酉の天中殺は、行動的で、いそがしく動く人。ひと息つく時間を大切に。',
 '午未':'午未の天中殺は、自分の力で道をつくる人。家族の手をかりずに、自立する強さがあります。',
 '辰巳':'辰巳の天中殺は、ふしぎな運を持つ人。ふつうとちがう道で、才能が花開きます。',
 '寅卯':'寅卯の天中殺は、自分らしく生きる人。人に合わせすぎない時に、力が出ます。',
 '子丑':'子丑の天中殺は、自分で何かをはじめる人。若いころの努力が、あとで大きく実ります。'
};
function ts(F,s){ return U.tsuhen(U.stemIdx(F.dayMaster),U.stemIdx(s)); }
U.addBook({ id:'shichu', ic:'🀄', name:'四柱推命', make:function(P,L,c){
  var F=fortunePlan(P), nm=U.nm(P), pages=[], ds=U.stemIdx(F.dayMaster), age=c.age|0;
  var cols=['年柱','月柱','日柱','時柱'], tsl=F.pillars.map(function(p,i){ return i===2?'（自分）':ts(F,p[0]); });
  pages.push({ t:'命式（4つの柱）', h:'<p>四柱推命は、生まれた年・月・日・時を、それぞれ2つの文字（干と支）で表します。この8つの文字が「命式」です。</p>'
    +'<table class="urn-ms"><tr>'+cols.map(function(x){ return '<th>'+x+'</th>'; }).join('')+'</tr><tr>'+F.pillars.map(function(p){ return '<td class="big">'+p[0]+'</td>'; }).join('')+'</tr><tr>'+F.pillars.map(function(p){ return '<td class="big">'+p[1]+'</td>'; }).join('')+'</tr>'
    +'<tr>'+F.pillars.map(function(p){ return '<td><small>'+STEM_READ[U.stemIdx(p[0])]+'</small></td>'; }).join('')+'</tr><tr>'+tsl.map(function(x){ return '<td><small>'+x+'</small></td>'; }).join('')+'</tr></table>'
    +'<p>いちばん大切なのは、日柱の上の文字「<b>'+F.dayMaster+'</b>」。これが'+nm+'自身を表します。</p>' });
  pages.push({ t:'日主：'+nm+'を表す自然', h:'<div class="urn-big">'+F.dayMaster+'</div><p class="urn-c"><b>'+ST[ds][0]+'</b>（'+STEM_READ[ds]+'）</p><p>'+ST[ds][1]+'</p><p>'+ST[ds][2]+'</p>' });
  pages.push({ t:'日主の五行：'+F.me, h:'<p>'+nm+'の日主は、五行（木・火・土・金・水）のうち<b>'+F.me+'</b>です。</p><p class="urn-box">'+GG[F.me]+'</p><p>五行は、木は火を生み、火は土を生み、土は金を生み、金は水を生み、水は木を生む、というように、めぐりながら助け合っています。</p>' });
  var mx=Object.keys(F.cnt).sort(function(a,b){ return F.cnt[b]-F.cnt[a]; }), none=Object.keys(F.cnt).filter(function(k){ return !F.cnt[k]; });
  pages.push({ t:'五行のバランス', h:'<p>命式の8つの文字を、五行で数えました。</p><div class="urn-bars">'+['木','火','土','金','水'].map(function(k){ return '<div class="urn-bar g-'+k+'"><span>'+k+'</span><i style="width:'+(F.cnt[k]/8*100)+'%"></i><b>'+F.cnt[k]+'</b></div>'; }).join('')+'</div>'
    +'<p class="urn-box">'+GG_MANY[mx[0]]+'</p>'+(none.length?'<p>'+none.map(function(k){ return GG_NONE[k]; }).join('</p><p>')+'</p>':'<p>5つの五行が、ぜんぶそろっています。バランスのよい命式です。</p>') });
  pages.push({ t:F.strong?'身強：自分で切りひらく人':'身弱：人と力を合わせる人', h:F.strong
    ?'<p>'+nm+'の命式は、日主を助ける気が多い「<b>身強</b>」です。</p><p class="urn-box">自分の力で道を切りひらいていくタイプ。人にまかせるより、自分でやりたい気持ちが強めです。力があふれているので、それを人のために使うと、もっと輝きます。</p>'
    :'<p>'+nm+'の命式は、日主がやさしく控えめな「<b>身弱</b>」です。</p><p class="urn-box">人の助けや学びを、上手に力に変えていくタイプ。ひとりでがんばるより、信じられる人といっしょに進むと、大きなことができます。人の気持ちによく気づける、やさしさがあります。</p>' });
  pages.push({ t:'喜神：'+nm+'を助ける気', h:'<p>命式のバランスをととのえてくれる五行を「喜神」といいます。'+nm+'の喜神は<b>'+F.good.join('・')+'</b>です。</p>'
    +F.good.map(function(k){ var g=GOOD[k]; return '<div class="urn-box"><b>'+k+'</b>：色は'+g[0]+'、方角は'+g[1]+'、季節は'+g[2]+'。<br>'+g[3]+'と、運がととのいやすいとされます。</div>'; }).join('') });
  var mt=ts(F,F.pillars[1][0]);
  pages.push({ t:'月柱の星：社会での顔', h:'<p>月柱の上の文字「'+F.pillars[1][0]+'」は、'+nm+'から見ると<b>'+mt+'</b>。社会の中での'+nm+'を表す、大切な星です。</p><p class="urn-c"><b class="urn-sign">'+mt+'：'+TS[mt][0]+'</b></p><p class="urn-box">'+TS[mt][1]+'</p>' });
  var yt=ts(F,F.pillars[0][0]), ht=ts(F,F.pillars[3][0]);
  pages.push({ t:'年柱と時柱の星', h:'<p><b>年柱の星：'+yt+'</b>（子どものころ・家から受けつぐもの）<br>'+TS[yt][1]+'</p><p><b>時柱の星：'+ht+'</b>（人生の後半・未来へ残すもの）<br>'+TS[ht][1]+'</p><p class="urn-note">年柱は人生の前半、時柱は人生の後半に、強く表れると言われます。</p>' });
  var yb=U.branchIdx(F.pillars[0][1]), db=U.branchIdx(F.pillars[2][1]);
  pages.push({ t:'生まれ年の動物', h:'<div class="urn-big">'+F.pillars[0][1]+'</div><p class="urn-c"><b>'+BRANCH_ANIMAL[yb]+'</b></p><p>'+BY[yb]+'</p><p class="urn-note">四柱推命では、年は立春（2月4日ごろ）で切りかわります。</p>' });
  pages.push({ t:'心の奥と、大切な人', h:'<p>日柱の下の文字「<b>'+F.pillars[2][1]+'</b>」は、'+nm+'の心のいちばん奥と、いちばん近くにいる大切な人との関係を表します。</p><p class="urn-box">'+BD[db]+'</p>' });
  var N=U.now(P,c), ky=[]; for(var y=N.y-12;y<=N.y+24;y++){ var b=((y-4)%12+12)%12; if(F.kuuB.indexOf(b)>=0){ var a=y-P.year; if(a>=0) ky.push([y,a]); } }
  var kk=F.kuu.join('');
  pages.push({ t:'天中殺（空亡）', h:'<p>'+nm+'の天中殺は「<b>'+kk+'</b>」。12年のうち2年、空のめぐりがひと休みする年があります。</p><p class="urn-box">'+(KUU[kk]||'')+'</p>'
    +'<p>天中殺の年は、新しく大きなことを始めるより、今あるものを大切にすると、おだやかに過ごせると言われます。</p><ul class="urn-tl">'+ky.slice(0,6).map(function(x){ return '<li class="'+(x[0]<N.y?'past':x[0]===N.y?'now':'')+'"><b>'+x[0]+'年</b>（'+x[1]+'歳）'+(x[0]===N.y?' いま！':'')+'</li>'; }).join('')+'</ul>' });
  var cur=F.dayun.filter(function(d){ return age>=d.from&&age<=d.to; })[0], mk=function(q){ return q>=.3?'☀ 追い風':q<=-.3?'☁ 向かい風':'🌤 おだやか'; };
  pages.push({ t:'大運：10年ごとのめぐり', h:'<p>四柱推命では、人生を10年ごとの「大運」に分けて読みます。'+nm+'の大運は、'+F.start+'歳から、'+(F.fwd?'順に（順行）':'さかのぼるように（逆行）')+'めぐります。</p><table class="urn-tb urn-dy"><tr><th>年齢</th><th>大運</th><th>めぐり</th></tr>'
    +(F.start>0?'<tr class="'+(age<F.start?'now':'past')+'"><td>0〜'+(F.start-1)+'歳</td><td>—</td><td>生まれた命式のまま</td></tr>':'')
    +F.dayun.map(function(d){ return '<tr class="'+(d===cur?'now':d.to<age?'past':'')+'"><td>'+d.from+'〜'+d.to+'歳</td><td>'+d.stem+d.branch+'</td><td>'+mk(d.q)+'</td></tr>'; }).join('')+'</table>' });
  var past=F.dayun.filter(function(d){ return d.to<age; }).slice(-2);
  pages.push({ t:'大運：これまでの10年', h:past.length?past.map(function(d){ var t=ts(F,d.stem); return '<div class="urn-box"><b>'+d.from+'〜'+d.to+'歳（'+d.stem+d.branch+'・'+t+'）</b><br>'+DY[t]+'</div>'; }).join('')+'<p>'+nm+'がこの時期に何を感じていたかは、最後の「占いと、実際の人生」で、本当の出来事とくらべています。</p>'
    :'<p>'+nm+'の大運は、まだ始まったばかり（または、これから）です。</p><p class="urn-box">'+(age<F.start?F.start+'歳までは、生まれた時の命式そのままの力で育ちます。家族や身近な人から受けとるものが、とても大きい時期です。':'最初の大運の中で、ぐんぐん育っています。')+'</p>' });
  pages.push({ t:'大運：いまの10年', h:cur?(function(){ var t=ts(F,cur.stem); return '<p class="urn-c"><b class="urn-sign">'+cur.from+'〜'+cur.to+'歳　'+cur.stem+cur.branch+'</b><br><small>'+mk(cur.q)+'・'+t+'</small></p><p class="urn-box">'+DY[t]+'</p><p>'+(cur.q>=.3?'喜神の気がめぐってくる、のびのびと進める10年です。思いきってやってみたことが、形になりやすい時期です。':cur.q<=-.3?'少し向かい風の10年。あせらず、足もとを固めると、次の10年で大きく実ります。人の助けを素直に受けとると楽になります。':'大きな波の少ない、おだやかな10年。毎日の積み重ねが、そのまま力になります。')+'</p>'; })()
    :'<p>いまは、最初の大運が始まる前（'+F.start+'歳まで）です。</p><p class="urn-box">生まれ持った命式の力で、まっすぐ育つ時期。'+ST[ds][0]+'のように、ゆっくり根をはっています。</p>' });
  var next=F.dayun.filter(function(d){ return d.from>age; }).slice(0,2);
  pages.push({ t:'大運：これからの10年', h:next.map(function(d){ var t=ts(F,d.stem); return '<div class="urn-box"><b>'+d.from+'〜'+d.to+'歳（'+d.stem+d.branch+'・'+mk(d.q)+'）</b><br>'+DY[t]+'</div>'; }).join('')+'<p class="urn-note">占いは「こうなりやすい」という流れです。'+nm+'がどんな気持ちで、だれとすごすかで、人生は変わっていきます。</p>' });
  var gz=U.yearGZ(N.y), rt=U.tsuhen(ds,gz.s), ye=STEM_GOGYO[gz.s], kuuY=F.kuuB.indexOf(gz.b)>=0;
  pages.push({ t:'今年の運', h:'<p class="urn-c"><small>物語の中の '+N.y+'年</small><br><b class="urn-sign">'+STEMS[gz.s]+BRANCHES[gz.b]+'の年</b></p><p class="urn-box">'+RY[rt]+'</p>'
    +'<p>'+(F.good.indexOf(ye)>=0?'今年の気（'+ye+'）は、'+nm+'の喜神。いつもより、追い風を感じやすい年です。':F.bad.indexOf(ye)>=0?'今年の気（'+ye+'）は、'+nm+'には少し強め。むりをせず、休む日をつくると、うまくいきます。':'今年の気（'+ye+'）は、'+nm+'にとって、おだやかな気です。')+'</p>'
    +(kuuY?'<p>今年は<b>天中殺の年</b>。新しく大きく始めるより、今あるものを育てる年に。</p>':'')+'<p class="urn-note">年がかわると、ここも変わります。</p>' });
  pages.push({ t:'まとめ', h:'<ul class="urn-ul"><li>'+nm+'は、<b>'+ST[ds][0]+'</b>のような人。</li><li>五行は<b>'+mx[0]+'</b>がいちばん多く、喜神は<b>'+F.good.join('・')+'</b>。</li><li>社会での顔は<b>'+mt+'（'+TS[mt][0]+'）</b>。</li><li>'+(F.strong?'自分で切りひらく身強':'人と力を合わせる身弱')+'の命式。</li></ul><p>この命式は、ゲームの中で'+nm+'の性格と、年ごとのめぐりに、本当に組みこまれています。</p>' });
  return pages; } });
})();
// ===== 🎵 音霊（5〜10ページ） =====
(function(){
var U=window.LBURN, e=U.esc;
U.addBook({ id:'oto', ic:'🎵', name:'音霊', make:function(P,L,c){
  var nm=U.nm(P), O=P.oto; if(!O||!O.sounds){ try{ O=analyzeName(P.oto&&P.oto.kana||''); }catch(_){ O=null; } }
  var pages=[]; if(!O||!O.sounds||!O.sounds.length){ return [{ t:'音霊', h:'<p>'+nm+'の名前の音を、まだ読みとれませんでした。</p>' }]; }
  var S=O.sounds, kana=e(toHira(O.kana||''));
  pages.push({ t:'名前の音のちから', h:'<div class="urn-big urn-kana">'+kana+'</div><p>音霊（おとだま）は、ことばの一つひとつの音に、それぞれの働きがあるという考え方です。</p><p>'+nm+'という名前は、<b>'+S.length+'つの音</b>でできています。毎日だれかに名前を呼ばれるたびに、その音の働きが'+nm+'に届いている、と考えます。</p>' });
  var many=S.length>7; var groups=[]; if(many){ for(var i=0;i<S.length;i+=2) groups.push(S.slice(i,i+2)); } else S.forEach(function(s){ groups.push([s]); });
  groups.forEach(function(g,gi){ pages.push({ t:g.map(function(s){ return '「'+s.ch+'」'; }).join('')+'の音', h:g.map(function(s){ var first=S.indexOf(s)===0;
      return '<div class="urn-oto"><div class="urn-big">'+e(s.ch)+'</div><p class="urn-c"><b class="urn-sign">'+e(s.k)+'</b><br><small>'+e(s.rowName)+'・'+e(s.nature)+(s.mod?'・'+e(s.mod):'')+'</small></p>'
        +(first?'<p class="urn-lead">名前の最初の音は、いちばん強く働くと言われます。</p>':'')
        +'<p>'+e(s.gist)+'。</p><div class="urn-box"><b>🌸 よい働き</b><ul class="urn-ul">'+s.o.map(function(x){ return '<li><b>'+e(x[0])+'</b><br><small>'+e(x[1])+'</small></li>'; }).join('')+'</ul></div>'
        +'<div class="urn-box urn-box2"><b>🍃 気をつけたいこと</b><ul class="urn-ul">'+s.u.map(function(x){ return '<li><b>'+e(x[0])+'</b><br><small>'+e(x[1])+'</small></li>'; }).join('')+'</ul></div>'
        +(s.mod==='濁音'||s.mod==='半濁音'?'<p class="urn-note">にごる音（'+e(s.mod)+'）は、もとの音の働きを、より強くすると考えます。</p>':'')+'</div>'; }).join('') }); });
  var R=O.dominant&&OTODAMA_ROWS[O.dominant];
  if(R) pages.push({ t:'いちばん強い響き：'+e(R.name), h:'<p>'+nm+'の名前の中で、いちばん強く響いているのは<b>'+e(R.name)+'</b>（'+e(R.nature)+'）の音です。</p><div class="urn-box"><b>🌸 表に出ると</b><br>'+e(R.omote)+'。</div><div class="urn-box urn-box2"><b>🍃 裏に出ると</b><br>'+e(R.ura)+'。</div><p>裏の働きが出そうな時は、表の働きを思い出すと、心がもとに戻りやすいと言われます。</p>' });
  pages.push({ t:'名前ぜんたいの響き', h:'<p class="urn-c urn-keys">'+S.map(function(s){ return '<span><b>'+e(s.ch)+'</b><small>'+e(s.k)+'</small></span>'; }).join('')+'</p><p>'+nm+'の名前には、「'+S.map(function(s){ return e(s.k); }).join('」「')+'」の働きが、順番にならんでいます。</p>'
    +'<p class="urn-box">'+nm+'の名前をつけた人は、意味だけでなく、きっとこの響きにも、願いをこめたのでしょう。</p>' });
  pages.push({ t:'名前を呼ぶということ', h:'<p>音霊の考え方では、名前を呼ぶことは、その人の「よい働き」を呼び出すことでもあります。</p><p class="urn-box">Higher Self のあなたが、心の中で「'+nm+'」と呼ぶたびに、'+nm+'のよい響きが目をさまします。</p><p>今日の日記を読んだら、名前を呼んで「愛だね！」を押してあげてください。</p>' });
  return pages; } });
})();
// ===== 本のようにめくる画面（スマホ1画面＝1ページ。閉じるボタンは「← 戻る」だけ） =====
(function(){
var U=window.LBURN, e=U.esc;
var CSS='#urnDlg{position:fixed;inset:0;z-index:2147483000;background:linear-gradient(180deg,#fff4f8,#f3f0ff);display:flex;flex-direction:column;color:#4a3a44;font-size:16px;line-height:1.75;-webkit-text-size-adjust:100%}'
+'#urnDlg *{box-sizing:border-box}'
+'.urn-hd{display:flex;align-items:center;gap:10px;padding:10px 14px;padding-top:max(10px,env(safe-area-inset-top));background:#fff;border-bottom:1px solid #ffd3e0;flex:0 0 auto}'
+'.urn-back{border:0;border-radius:999px;background:#ff6f9a;color:#fff;font-weight:700;font-size:15px;padding:10px 16px;min-height:44px;cursor:pointer;flex:0 0 auto}'
+'.urn-ttl{font-weight:700;font-size:16px;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
+'.urn-tabs{display:flex;gap:6px;overflow-x:auto;padding:8px 12px;background:#fff;border-bottom:1px solid #f3e3ea;flex:0 0 auto;scrollbar-width:none}.urn-tabs::-webkit-scrollbar{display:none}'
+'.urn-tab{flex:0 0 auto;border:1.5px solid #ffc2d1;background:#fff;color:#c2416b;border-radius:999px;padding:6px 12px;font-size:14px;font-weight:700;min-height:38px;cursor:pointer}.urn-tab.on{background:#ff6f9a;border-color:#ff6f9a;color:#fff}'
+'.urn-main{flex:1 1 auto;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:16px 16px 24px}'
+'.urn-page{max-width:560px;margin:0 auto;background:#fff;border-radius:18px;box-shadow:0 2px 12px rgba(200,100,140,.12);padding:18px 18px 22px;min-width:0}'
+'.urn-page h2{font-size:19px;margin:0 0 12px;color:#c2416b;line-height:1.45}'
+'.urn-page p{margin:10px 0}.urn-c{text-align:center}.urn-big{font-size:56px;text-align:center;line-height:1.2;margin:6px 0;color:#7a5a8c}.urn-kana{font-size:40px;letter-spacing:.15em;word-break:break-all}'
+'.urn-sign{font-size:18px;color:#7a5a8c}.urn-lead{color:#8a6f7c;font-size:15px}.urn-note{font-size:13px;color:#9a8790}'
+'.urn-box{background:#fff6f9;border:1.5px solid #ffd3e0;border-radius:14px;padding:12px 14px;margin:12px 0}.urn-box2{background:#f4f8f2;border-color:#d6e8cc}'
+'.urn-ul{margin:6px 0;padding-left:1.2em}.urn-ul li{margin:4px 0}'
+'.urn-tags{display:flex;flex-wrap:wrap;gap:6px}.urn-tags span{background:#fff0f5;border-radius:999px;padding:4px 10px;font-size:14px}'
+'.urn-tb{width:100%;border-collapse:collapse;margin:10px 0;font-size:15px}.urn-tb th,.urn-tb td{border-bottom:1px solid #f3e3ea;padding:8px 6px;text-align:left;vertical-align:top}.urn-tb th{color:#c2416b;white-space:nowrap;font-weight:700}'
+'.urn-cmp{table-layout:fixed}.urn-cmp th,.urn-cmp td{white-space:normal;word-break:break-all;font-size:14px;padding:8px 3px}.urn-dy td{font-size:14px}.urn-dy tr.now td,.urn-tl li.now{background:#fff0c8;font-weight:700}.urn-dy tr.past td,.urn-tl li.past{color:#a89aa1}'
+'.urn-ms{width:100%;border-collapse:separate;border-spacing:4px;text-align:center;margin:10px 0}.urn-ms th{font-size:13px;color:#9a8790;font-weight:700}.urn-ms td{background:#fff6f9;border-radius:8px;padding:4px 2px}.urn-ms td.big{font-size:28px;color:#7a5a8c;font-weight:700}'
+'.urn-bars{margin:10px 0}.urn-bar{display:flex;align-items:center;gap:8px;margin:6px 0}.urn-bar span{width:64px;flex:0 0 auto;font-weight:700;font-size:15px}.urn-bar i{display:block;height:14px;border-radius:7px;background:#ff9fbd;min-width:4px}.urn-bar b{font-size:14px}'
+'.urn-tl{list-style:none;padding:0;margin:10px 0}.urn-tl li{padding:8px 10px;border-radius:10px;margin:4px 0;background:#faf6f8}'
+'.urn-wheel{display:block;width:100%;max-width:300px;margin:0 auto}.urn-legend{font-size:13px;color:#8a6f7c;text-align:center}'
+'.urn-keys{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}.urn-keys span{display:flex;flex-direction:column;align-items:center;background:#fff6f9;border-radius:12px;padding:6px 10px;min-width:48px}.urn-keys b{font-size:24px;color:#7a5a8c}.urn-keys small{font-size:13px}'
+'.urn-sgrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;max-width:330px;margin:10px auto}.urn-sm{background:#fff6f9;border:1.5px solid #ffd3e0;border-radius:12px;padding:8px 4px;text-align:center;display:flex;flex-direction:column}.urn-sm small{font-size:11px;color:#9a8790}.urn-sm b{font-size:15px;color:#7a5a8c}.urn-sm-c{background:#ffe3ec;border-color:#ff9fbd}'+'.urn-oto+.urn-oto{border-top:2px dashed #ffd3e0;margin-top:18px;padding-top:10px}'
+'.urn-ft{display:flex;align-items:center;gap:10px;padding:10px 14px;padding-bottom:max(10px,env(safe-area-inset-bottom));background:#fff;border-top:1px solid #ffd3e0;flex:0 0 auto}'
+'.urn-nav{border:0;border-radius:999px;background:#ff6f9a;color:#fff;font-weight:700;font-size:16px;padding:10px 18px;min-height:46px;cursor:pointer;flex:0 0 auto}.urn-nav:disabled{background:#f1d5df;color:#fff;cursor:default}'
+'.urn-prog{flex:1;min-width:0;text-align:center;font-size:13px;color:#9a8790}.urn-prog i{display:block;height:6px;border-radius:3px;background:#f6e3ea;margin-top:4px;overflow:hidden}.urn-prog i b{display:block;height:100%;background:#ff9fbd;border-radius:3px}'
+'.urn-menu{max-width:560px;margin:0 auto}.urn-intro{text-align:center;margin:4px 0 14px;color:#6a5860}.urn-card{display:flex;align-items:center;gap:12px;width:100%;text-align:left;border:0;background:#fff;border-radius:16px;box-shadow:0 2px 10px rgba(200,100,140,.12);padding:14px 16px;margin:10px 0;cursor:pointer;font:inherit;color:inherit;min-height:64px}'
+'.urn-card .urn-ci{font-size:32px;flex:0 0 auto}.urn-card .urn-cn{font-weight:700;font-size:17px;color:#c2416b}.urn-card small{display:block;color:#9a8790;font-size:13px}.urn-card .urn-cg{margin-left:auto;color:#ff6f9a;font-weight:700;flex:0 0 auto}'
+'.urn-free{display:inline-block;background:#e9f7e4;color:#3d7a2c;border-radius:999px;padding:2px 10px;font-size:13px;font-weight:700}'
+'@media (min-width:700px){.urn-page{padding:24px 28px}.urn-page h2{font-size:21px}}';
var SUB={ seiza:'性格・好きなこと・相性・ラッキー・今年', seiyo:'太陽・月・上昇宮・5つの星・いまの流れ', shichu:'命式・日主・五行・大運・今年の運', oto:'名前の一音ずつの働き', suhi:'ライフパス数・使命と仕事・今年の数', kyusei:'本命星・月命星・相性・9年の運', sanmei:'人体星図・中心星・人生のエネルギー', jissai:'占いどおり？ それとも…' };
var st=null; // { P,L,c, book, page, cache }
function key(){ return 'hitotsu.urn.'+(st&&st.P?st.P.seed:''); }
function save(){ try{ localStorage.setItem(key(),JSON.stringify({ b:st.book, p:st.page })); }catch(_){} }
function pagesOf(id){ if(!st.cache[id]){ var b=U.books.filter(function(x){ return x.id===id; })[0]; var ps=[]; try{ ps=b.make(st.P,st.L,st.c)||[]; }catch(err){ console.warn(err); ps=[{ t:b.name, h:'<p>うまく読みこめませんでした。もう一度ひらいてください。</p>' }]; } st.cache[id]=ps; } return st.cache[id]; }
function counts(){ return U.books.map(function(b){ return pagesOf(b.id).length; }); }
function render(){ var d=document.getElementById('urnDlg'); if(!d) return; var nm=U.nm(st.P);
  if(!st.book){ var n=counts();
    d.innerHTML='<div class="urn-hd"><button type="button" class="urn-back" data-urn="close">← 戻る</button><div class="urn-ttl">🔮 '+nm+'の占い</div></div>'
      +'<div class="urn-main"><div class="urn-menu"><p class="urn-intro">'+nm+'が生まれた日の星・命式・名前の響きから読んだ、'+nm+'だけの占いの本です。<br><span class="urn-free">すべて無料</span></p>'
      +U.books.map(function(b,i){ return '<button type="button" class="urn-card" data-urn-book="'+b.id+'"><span class="urn-ci">'+b.ic+'</span><span><span class="urn-cn">'+e(b.name)+'</span><small>'+SUB[b.id]+'・'+n[i]+'ページ</small></span><span class="urn-cg">読む ›</span></button>'; }).join('')
      +'<p class="urn-note" style="text-align:center">占いは、生まれた時の星や暦から読む、昔から伝わる見方です。'+nm+'の性格と人生のめぐりには、ゲームの中でこの占いが組みこまれています。</p></div></div>';
    return; }
  var ps=pagesOf(st.book), i=Math.max(0,Math.min(st.page,ps.length-1)); st.page=i; var p=ps[i];
  d.innerHTML='<div class="urn-hd"><button type="button" class="urn-back" data-urn="menu">← 戻る</button><div class="urn-ttl">🔮 '+nm+'の占い</div></div>'
    +'<div class="urn-tabs">'+U.books.map(function(b){ return '<button type="button" class="urn-tab'+(b.id===st.book?' on':'')+'" data-urn-book="'+b.id+'">'+b.ic+' '+e(b.name)+'</button>'; }).join('')+'</div>'
    +'<div class="urn-main"><article class="urn-page"><h2>'+p.t+'</h2>'+p.h+'</article></div>'
    +'<div class="urn-ft"><button type="button" class="urn-nav" data-urn="prev"'+(i===0?' disabled':'')+'>‹ まえ</button><div class="urn-prog">'+(i+1)+'ページめ<i><b style="width:'+((i+1)/ps.length*100)+'%"></b></i></div><button type="button" class="urn-nav" data-urn="next">'+(i===ps.length-1?'次の本 ›':'つぎ ›')+'</button></div>';
  var tb=d.querySelector('.urn-tab.on'); if(tb&&tb.scrollIntoView) try{ tb.scrollIntoView({ block:'nearest', inline:'center' }); }catch(_){}
  var m=d.querySelector('.urn-main'); if(m) m.scrollTop=0; }
function go(dir){ var ps=pagesOf(st.book); var n=st.page+dir;
  if(n<0) return; if(n>=ps.length){ var ix=U.books.map(function(b){ return b.id; }).indexOf(st.book); var nb=U.books[(ix+1)%U.books.length]; st.book=nb.id; st.page=0; }
  else st.page=n; save(); render(); }
function close(){ var d=document.getElementById('urnDlg'); if(d) d.remove(); document.documentElement.style.overflow=st&&st.ov||''; st=null; }
U.open=function(P,L,c){ if(!P||!L) return; if(!document.getElementById('urnCss')){ var s=document.createElement('style'); s.id='urnCss'; s.textContent=CSS; document.head.appendChild(s); }
  close(); st={ P:P, L:L, c:c||{ age:0 }, book:null, page:0, cache:{}, ov:document.documentElement.style.overflow };
  var d=document.createElement('div'); d.id='urnDlg'; d.setAttribute('role','dialog'); d.setAttribute('aria-label','Channelの占い'); document.body.appendChild(d); document.documentElement.style.overflow='hidden';
  d.addEventListener('click',function(ev){ var t=ev.target.closest('[data-urn],[data-urn-book]'); if(!t) return; ev.preventDefault();
    if(t.dataset.urnBook){ var last=null; try{ last=JSON.parse(localStorage.getItem(key())||'null'); }catch(_){} st.page=(!st.book&&last&&last.b===t.dataset.urnBook)?(last.p|0):0; st.book=t.dataset.urnBook; save(); render(); return; }
    var a=t.dataset.urn; if(a==='close') close(); else if(a==='menu'){ st.book=null; render(); } else if(a==='prev') go(-1); else if(a==='next') go(1); });
  // スワイプで、まえ・つぎ（横に大きく動かした時だけ）
  var sx=0, sy=0, on=false; d.addEventListener('touchstart',function(ev){ if(!st||!st.book) return; var t=ev.touches[0]; sx=t.clientX; sy=t.clientY; on=!ev.target.closest('.urn-tabs'); },{ passive:true });
  d.addEventListener('touchend',function(ev){ if(!on||!st||!st.book) return; on=false; var t=ev.changedTouches[0], dx=t.clientX-sx, dy=t.clientY-sy; if(Math.abs(dx)>70&&Math.abs(dx)>Math.abs(dy)*1.6) go(dx<0?1:-1); },{ passive:true });
  document.addEventListener('keydown',function kd(ev){ if(!st){ document.removeEventListener('keydown',kd); return; } if(ev.key==='Escape'){ if(st.book){ st.book=null; render(); } else close(); } else if(st.book&&ev.key==='ArrowRight') go(1); else if(st.book&&ev.key==='ArrowLeft') go(-1); });
  render(); };
U.close=close;
})();
// ===== 🔢 数秘術（7ページ）。生年月日の数字を足して、1けた（11・22・33はそのまま）にする =====
(function(){
var U=window.LBURN, e=U.esc;
function red(n,keep){ while(n>9&&!(keep&&(n===11||n===22||n===33))){ n=String(n).split('').reduce(function(a,b){ return a+(+b); },0); } return n; }
function dsum(s){ return String(s).split('').reduce(function(a,b){ return a+(+b||0); },0); }
U.suhiLP=function(P){ return red(dsum(''+P.year+P.month+P.day),true); };
var LP={
 1:['はじまりの数','自分の力で道を切りひらく、リーダーの数です。新しいことを始めるのが得意で、迷うより先に動きます。','人の先頭に立ち、新しいものを生み出すこと。','会社をおこす人、チームのまとめ役、新しい商品やサービスを考える仕事'],
 2:['つなぐ数','人と人のあいだに立って、やさしく調和をつくる数です。相手の気持ちに、だれよりも早く気づきます。','人を支え、ささえ合う関係をつくること。','相談にのる仕事、チームを支える仕事、保育や看護、通訳や調整役'],
 3:['よろこびの数','明るく、表現する力にあふれた数です。そこにいるだけで、場が楽しくなります。','楽しさや感動を、人に届けること。','話す・書く・歌う・描く仕事、イベントや広告、子どもとかかわる仕事'],
 4:['土台の数','まじめで、こつこつ積み上げる数です。決めたことを守り、たしかな形にします。','人が安心できる、しっかりした仕組みをつくること。','ものづくり、建てる仕事、お金や数字をあつかう仕事、事務や管理'],
 5:['自由の数','好奇心いっぱいで、変化を楽しむ数です。新しい場所や人に出会うほど、輝きます。','世界を広げ、新しい風を運ぶこと。','旅や外国にかかわる仕事、営業、メディア、いろいろな場所を動く仕事'],
 6:['愛の数','家族や仲間を大切にし、人を育てる数です。責任感が強く、たよりにされます。','人を守り、育て、ととのえること。','教える仕事、料理や暮らしの仕事、地域や家族を支える仕事、美しいものをつくる仕事'],
 7:['探究の数','ものごとを深く考え、本当のことを知りたい数です。ひとりの時間に、すばらしい答えを見つけます。','知恵を深め、人に伝えること。','研究、専門の技術、学ぶことを教える仕事、ことばや本にかかわる仕事'],
 8:['実りの数','大きな目標をかなえる、力強い数です。人やお金を動かして、ものごとを形にします。','力を使って、たくさんの人の役に立つこと。','経営、お金や不動産の仕事、組織をまとめる仕事、大きなプロジェクト'],
 9:['しあげの数','心が広く、だれにでもやさしい数です。人の痛みがわかり、手をさしのべます。','人のため、世界のために、思いやりを広げること。','人を助ける仕事、国や文化をこえる仕事、芸術、ボランティアや福祉'],
 11:['ひらめきの数','直感がするどく、目に見えないものを感じとる、特別な数です。人の心に光をともします。','気づきやインスピレーションを、人に伝えること。','人の心にかかわる仕事、表現する仕事、教える仕事、人をはげます仕事'],
 22:['夢をかたちにする数','大きな夢と、それを現実にする力をあわせ持つ、特別な数です。','たくさんの人のための、大きなものをつくること。','大きな組織や仕組みをつくる仕事、社会を変える仕事、建てる仕事'],
 33:['大きな愛の数','見返りを求めない、大きなやさしさを持つ、とても特別な数です。','まわりの人を、まるごとつつみ、いやすこと。','人をいやす仕事、育てる仕事、芸術、人と人をつなぐ仕事']
};
var W={ 1:'始める力',2:'協力する力',3:'表現する力',4:'積み上げる力',5:'変化を楽しむ力',6:'愛し育てる力',7:'深く考える力',8:'形にする力',9:'思いやる力',11:'ひらめく力',22:'夢を形にする力',33:'大きな愛の力' };
var PY={
 1:'9年のめぐりの、はじまりの年。新しいことを始めるのにぴったりです。',2:'種に水をやる年。人との協力や、待つことが大切です。',3:'花がひらく年。楽しいこと、表現することが運を呼びます。',
 4:'土台を固める年。こつこつ取り組んだことが、しっかり残ります。',5:'変化の年。引っこしや新しい出会いなど、動きが多くなります。',6:'愛と責任の年。家族や身近な人との時間が大切になります。',
 7:'立ち止まって考える年。学びや、ひとりの時間が実りをくれます。',8:'実りの年。がんばってきたことが、形になって返ってきます。',9:'しあげの年。いらないものを手ばなして、次の9年の準備をします。'
};
U.addBook({ id:'suhi', ic:'🔢', name:'数秘術', make:function(P,L,c){
  var nm=U.nm(P), pages=[], d=''+P.year+P.month+P.day, s1=dsum(d), lp=U.suhiLP(P), T=LP[lp], bd=red(P.day,true), age=c.age|0;
  pages.push({ t:'数秘術とは', h:'<p>数秘術は、生まれた日の数字に、その人の性質と人生のテーマがあらわれると考える占いです。</p><div class="urn-box urn-c">'+P.year+'年'+P.month+'月'+P.day+'日<br><small>'+d.split('').join(' + ')+' = '+s1+(s1!==lp?' → '+lp:'')+'</small></div><p>'+nm+'の数字は<b>「'+lp+'」</b>です。</p>' });
  pages.push({ t:'ライフパス数 '+lp+'：'+T[0], h:'<div class="urn-big">'+lp+'</div><p class="urn-c"><b class="urn-sign">'+T[0]+'</b></p><p>'+T[1]+'</p><p class="urn-box">'+nm+'の宝物は、<b>'+W[lp]+'</b>です。</p>' });
  pages.push({ t:'使命と、向いている仕事', h:'<p>'+lp+'の人の使命は、</p><p class="urn-box">'+T[2]+'</p><p>向いていると言われる仕事：</p><p class="urn-tags">'+T[3].split('、').map(function(x){ return '<span>💼 '+x+'</span>'; }).join('')+'</p>' });
  pages.push({ t:'誕生日数 '+bd, h:'<p>生まれた日（'+P.day+'日）の数字は、'+nm+'が生まれつき持っている「得意なこと」を表します。</p><div class="urn-big">'+bd+'</div><p class="urn-box">'+nm+'は、<b>'+W[bd]+'</b>を、生まれた時から持っています。</p>' });
  var lp1=lp>9?red(lp):lp, e1=36-lp1, mo=red(P.month), dy=red(P.day), yr=red(dsum(''+P.year));
  var pk=[red(mo+dy,true),red(dy+yr,true)]; pk.push(red(pk[0]+pk[1],true)); pk.push(red(mo+yr,true));
  var rng=[[0,e1],[e1+1,e1+9],[e1+10,e1+18],[e1+19,null]];
  pages.push({ t:'人生の4つの山', h:'<p>数秘術では、人生を4つの「山（ピナクル）」に分けて、その時期のテーマを読みます。</p><ul class="urn-tl">'+pk.map(function(n,i){ var r=rng[i], now=age>=r[0]&&(r[1]==null||age<=r[1]); return '<li class="'+(now?'now':(r[1]!=null&&r[1]<age)?'past':'')+'"><b>'+r[0]+'歳〜'+(r[1]==null?'':r[1]+'歳')+'</b>　山の数「'+n+'」'+(now?' いま！':'')+'<br><small>'+W[n]+'を育てる時期</small></li>'; }).join('')+'</ul>' });
  var N=U.now(P,c), py=red(mo+dy+red(dsum(''+N.y)));
  pages.push({ t:'今年の数（個人年）', h:'<p class="urn-c"><small>物語の中の '+N.y+'年</small></p><div class="urn-big">'+py+'</div><p class="urn-box">'+PY[py]+'</p><ul class="urn-tl">'+[1,2,3].map(function(k){ var p2=red(mo+dy+red(dsum(''+(N.y+k)))); return '<li><b>'+(N.y+k)+'年</b> 「'+p2+'」 <small>'+PY[p2].split('。')[0]+'。</small></li>'; }).join('')+'</ul>' });
  pages.push({ t:'まとめ', h:'<ul class="urn-ul"><li>ライフパス数は<b>'+lp+'（'+T[0]+'）</b>。</li><li>使命は、'+T[2]+'</li><li>誕生日数は<b>'+bd+'</b>。'+W[bd]+'の人。</li><li>今年は「'+py+'」の年。</li></ul>'+(P.seed>=F3_SEED?'<p>この数字は、'+nm+'の性格と人生の出来事に、本当に組みこまれています。</p>':'') });
  return pages; } });
})();
// ===== ⭐ 九星気学（7ページ） =====
(function(){
var U=window.LBURN, e=U.esc;
var ST={
 1:['水','冬の夜の、静かな水','やわらかく、どんな形にもなじむ人。人の話をよく聞き、深く考えます。苦労をしても、しなやかに乗りこえる強さがあります。'],
 2:['土','たねを育てる、大地','まじめで、面倒見のよい人。こつこつ努力して、人を支えることに喜びを感じます。あとから大きく実る、大器晩成タイプです。'],
 3:['木','春の雷と、芽吹き','明るく、元気いっぱいの人。思い立ったらすぐ行動し、新しいことを始めるのが得意です。ことばに勢いがあります。'],
 4:['木','そよ風','人当たりがやわらかく、だれとでも仲よくなれる人。人と人とをつなぐ、ご縁の星です。'],
 5:['土','すべての真ん中','九つの星の中心にある、力強い星。人をまとめ、大きなことを動かす力があります。面倒見がよく、たよられます。'],
 6:['金','天と空','正義感が強く、志の高い人。リーダーとして、まわりを引っぱります。完ぺきを目指す、がんばり屋さんです。'],
 7:['金','実りの秋の、沢','明るく社交的で、話し上手な人。楽しいことやおいしいものが大好きで、人を楽しませるのが得意です。'],
 8:['土','どっしりした山','ねばり強く、こつこつ積み上げる人。変化の中で、ここぞという時に力を発揮します。家族を大切にします。'],
 9:['火','太陽と、炎','華やかで、感性のするどい人。美しいものが好きで、直感でものごとを見ぬきます。人の目をひく魅力があります。']
};
var MS={1:'心の中は、静かで思慮深い',2:'心の中は、やさしく、つくすタイプ',3:'心の中は、すなおで、せっかち',4:'心の中は、人に合わせるやさしさがある',5:'心の中は、負けずぎらいで、芯が強い',6:'心の中は、プライドが高く、まっすぐ',7:'心の中は、さびしがりやで、楽しいことが好き',8:'心の中は、こだわりが強く、がまん強い',9:'心の中は、感じやすく、熱い'};
var PAL={
 1:['北','冬の時期','静かに力をためる年。むりに動くより、学びや準備に向いています。'],
 2:['南西','土台づくり','毎日をこつこつ積み重ねる年。家族や身近な人との時間が実を結びます。'],
 3:['東','芽吹き','新しいことを始めるのに、ぴったりの年。出会いや、うれしい知らせがあります。'],
 4:['南東','ご縁','人とのご縁がつながる年。話がまとまり、遠くからよい知らせも届きます。'],
 5:['中央','変化のとき','九年に一度、星の真ん中に入る年。身のまわりが大きく動きます。自分の真ん中を大切に。'],
 6:['北西','活躍','いそがしく活躍する年。責任ある役わりを、まかされます。'],
 7:['西','実り','楽しいことや、おいしいものに恵まれる年。人との会話から、喜びが生まれます。'],
 8:['北東','曲がり角','生活の流れが変わる年。これまでを見直して、新しく積み直すのに向いています。'],
 9:['南','頂上','九年のめぐりの、てっぺんの年。注目され、がんばってきたことに光が当たります。']
};
var GOOD={ 水:['金','木'], 木:['水','火'], 火:['木','土'], 土:['火','金'], 金:['土','水'] };
U.addBook({ id:'kyusei', ic:'🌟', name:'九星気学', make:function(P,L,c){
  var nm=U.nm(P), pages=[], h=f3Honmei(P.year,P.month,P.day), ms=f3MonthStar(h,P.month,P.day), el=F3_STAR_EL[h], S=ST[h];
  pages.push({ t:'九星気学とは', h:'<p>九星気学は、生まれた年と月の「九つの星」から、その人の性質と、年ごとの運のめぐりを読む占いです。</p><p>星は、一白水星から九紫火星まで。毎年ひとつずつ、星の場所が変わっていきます。</p><p class="urn-box">'+nm+'の本命星（生まれ年の星）は、<b>'+F3_STAR[h]+'</b>です。<br><small>※ 年は立春（2月4日ごろ）で切りかわります。</small></p>' });
  pages.push({ t:'本命星：'+F3_STAR[h], h:'<div class="urn-big">'+'〇一二三四五六七八九'.charAt(h)+'</div><p class="urn-c"><b class="urn-sign">'+F3_STAR[h]+'</b><br><small>'+S[1]+'</small></p><p>'+S[2]+'</p>' });
  pages.push({ t:'月命星：心の中の星', h:'<p>生まれ月の星（月命星）は、'+nm+'の心の中や、子どものころの性質を表します。</p><p class="urn-c"><b class="urn-sign">'+F3_STAR[ms]+'</b></p><p class="urn-box">'+MS[ms]+'人です。外から見える'+F3_STAR[h]+'の顔と、心の中の'+F3_STAR[ms]+'。両方で'+nm+'ができています。</p>' });
  var g=GOOD[el], good=[]; for(var i=1;i<=9;i++){ if(g.indexOf(F3_STAR_EL[i])>=0||(F3_STAR_EL[i]===el&&i!==h)) good.push(F3_STAR[i]); }
  pages.push({ t:'相性のよい星', h:'<p>'+F3_STAR[h]+'は、五行の「'+el+'」の星。'+el+'を助ける星や、'+el+'が助ける星とは、自然となかよくなれると言われます。</p><p class="urn-tags">'+good.map(function(x){ return '<span>💗 '+x+'</span>'; }).join('')+'</p>' });
  var N=U.now(P,c), pal=f3Palace(h,N.y), T=PAL[pal];
  pages.push({ t:'今年の運', h:'<p class="urn-c"><small>物語の中の '+N.y+'年（'+F3_STAR[f3StarOfYear(N.y)]+'の年）</small></p><p>今年、'+F3_STAR[h]+'は<b>'+T[0]+'</b>の場所にいます。</p><p class="urn-c"><b class="urn-sign">「'+T[1]+'」の年</b></p><p class="urn-box">'+T[2]+'</p>' });
  var rows=''; for(var k=0;k<9;k++){ var y=N.y+k, p2=f3Palace(h,y), t2=PAL[p2]; rows+='<li class="'+(k===0?'now':'')+'"><b>'+y+'年</b>（'+(y-P.year)+'歳）「'+t2[1]+'」</li>'; }
  pages.push({ t:'これからの9年', h:'<p>九星気学の運は、9年でひとめぐりします。</p><ul class="urn-tl">'+rows+'</ul>' });
  pages.push({ t:'まとめ', h:'<ul class="urn-ul"><li>本命星は<b>'+F3_STAR[h]+'</b>（'+S[1]+'）。</li><li>月命星は<b>'+F3_STAR[ms]+'</b>。'+MS[ms]+'。</li><li>今年は「'+T[1]+'」の年。</li></ul>'+(P.seed>=F3_SEED?'<p>この星の運のめぐりは、'+nm+'の人生の出来事に、本当に組みこまれています。</p>':'') });
  return pages; } });
})();
// ===== 🌌 算命学（7ページ）。四柱推命と同じ暦から、「人体星図」と「十二大従星」で読む =====
(function(){
var U=window.LBURN, e=U.esc;
var SHU=[
 ['自分を守る星','マイペースで、ゆずれない芯を持つ人。自分のやり方をつらぬく、がまん強さがあります。'],
 ['仲間の星','だれとでも仲よくなれる、社交の人。人の輪をつくり、みんなで力を合わせます。'],
 ['楽しむ星','おおらかで、のんびりした人。自然体で、まわりをほっとさせます。'],
 ['感性の星','感受性がするどく、さびしがりや。自分だけの表現で、人の心を動かします。'],
 ['愛を広げる星','気前がよく、人の世話を焼く人。人に好かれ、人を引きつけます。'],
 ['家庭の星','まじめで、こつこつ積み上げる人。家や身近な人を、大切に守ります。'],
 ['行動の星','まっすぐで、すぐ動く人。正義感が強く、だれかのために全力でがんばります。'],
 ['誇りの星','礼儀正しく、責任感の強い人。まわりからの信頼を、何より大切にします。'],
 ['冒険と知恵の星','自由で、人とちがう考えを持つ人。旅や学びで、どんどん世界を広げます。'],
 ['学びの星','知ることが好きで、伝統を大切にする人。人に教えるのが上手です。']
];
var POS={ c:['真ん中','本当の自分'], n:['上（北）','目上の人・親とのかかわり'], s:['下（南）','年下の人・子どもや未来へのかかわり'], e:['右（東）','友だち・仕事の仲間とのかかわり'], w:['左（西）','家族・いちばん大切な人とのかかわり'] };
var JU=[
 ['天貴星','子どものような、すなおさと気品','まわりから大切にされ、まじめに育つエネルギー。'],['天恍星','あこがれと、夢見る心','好奇心のまま、外の世界へ飛び出すエネルギー。'],
 ['天南星','若者の、まっすぐな勢い','負けずぎらいで、はっきりものを言うエネルギー。'],['天禄星','大人の、落ち着いた力','まわりをよく見て、しっかり判断するエネルギー。'],
 ['天将星','いちばん大きな力','人を引っぱり、大きなことを動かす、最強のエネルギー。'],['天堂星','おだやかな年長者','人の気持ちを受け止め、見守るエネルギー。'],
 ['天胡星','やさしい夢の世界','感性が豊かで、想像する力にあふれたエネルギー。'],['天極星','すみきった心','ひとつのことを、深く見つめるエネルギー。'],
 ['天庫星','守り、残す力','大切なものを守り、受けつぐエネルギー。'],['天馳星','すばやい動き','あちこちを動きまわる、スピードのエネルギー。'],
 ['天報星','いろいろな可能性','いくつもの才能と、変化を楽しむエネルギー。'],['天印星','赤ちゃんのような愛らしさ','人に愛され、かわいがられるエネルギー。']
];
var JN=[3,10,11,10,12,8,4,2,5,1,3,7]; // 十二大従星のエネルギーの大きさ（目安）
function box(k,i){ var x=SHU[i]; return '<div class="urn-sm urn-sm-'+k+'"><small>'+POS[k][0]+'</small><b>'+F3_SHU[i]+'</b></div>'; }
U.addBook({ id:'sanmei', ic:'🌌', name:'算命学', make:function(P,L,c){
  var nm=U.nm(P), X=f3Of(P), s=X.san, j=X.juni, pages=[], age=c.age|0;
  pages.push({ t:'算命学とは', h:'<p>算命学は、中国で生まれた占いです。四柱推命と同じ暦（干支）を使いますが、読み方がちがいます。</p><p>人の体の形に星をならべた「<b>人体星図</b>」で、心の性質と、人とのかかわり方を読みます。さらに「<b>十二大従星</b>」で、人生の時期ごとのエネルギーを読みます。</p>' });
  pages.push({ t:'人体星図', h:'<div class="urn-sgrid">'+'<span></span>'+box('n',s.n)+'<span></span>'+box('w',s.w)+box('c',s.c)+box('e',s.e)+'<span></span>'+box('s',s.s)+'<span></span></div><p>5つの星は、'+nm+'の心の5つの面を表します。真ん中の星が、いちばん大切な「本当の自分」です。</p>' });
  pages.push({ t:'中心星：'+F3_SHU[s.c], h:'<p class="urn-c"><b class="urn-sign">'+F3_SHU[s.c]+'</b><br><small>'+SHU[s.c][0]+'</small></p><p class="urn-box">'+SHU[s.c][1]+'</p><p>どんな時も、'+nm+'の心の真ん中には、この星があります。</p>' });
  pages.push({ t:'人とのかかわり方（左右）', h:['e','w'].map(function(k){ return '<div class="urn-box"><b>'+POS[k][1]+'：'+F3_SHU[s[k]]+'</b><br>'+SHU[s[k]][1]+'</div>'; }).join('') });
  pages.push({ t:'人とのかかわり方（上下）', h:['n','s'].map(function(k){ return '<div class="urn-box"><b>'+POS[k][1]+'：'+F3_SHU[s[k]]+'</b><br>'+SHU[s[k]][1]+'</div>'; }).join('') });
  var st=[['子どものころ（〜30歳ごろ）',0,30],['大人のころ（30〜60歳ごろ）',1,60],['年を重ねてから（60歳〜）',2,999]], tot=JN[j[0]]+JN[j[1]]+JN[j[2]];
  pages.push({ t:'十二大従星：人生のエネルギー', h:'<p>人生を3つの時期に分けて、それぞれのエネルギーを読みます。</p><ul class="urn-tl">'+st.map(function(x,i){ var J=JU[j[x[1]]], now=age<x[2]&&(i===0||age>=st[i-1][2]); return '<li class="'+(now?'now':'')+'"><b>'+x[0]+'</b>'+(now?' いま！':'')+'<br>'+J[0]+'（'+J[1]+'）<br><small>'+J[2]+'</small></li>'; }).join('')+'</ul><p class="urn-note">3つのエネルギーの合計は '+tot+'（目安は3〜36）。'+(tot>=25?'エネルギーの大きい人です。':tot<=12?'おだやかで、しなやかなエネルギーの人です。':'ちょうどよいバランスのエネルギーです。')+'</p>' });
  pages.push({ t:'まとめ', h:'<ul class="urn-ul"><li>中心星は<b>'+F3_SHU[s.c]+'</b>（'+SHU[s.c][0]+'）。</li><li>友だち・仲間とは<b>'+F3_SHU[s.e]+'</b>、家族・大切な人とは<b>'+F3_SHU[s.w]+'</b>のかかわり方。</li><li>いまのエネルギーは<b>'+JU[j[age<30?0:age<60?1:2]][0]+'</b>。</li></ul>'+(P.seed>=F3_SEED?'<p>この星は、'+nm+'の性格と、人とのかかわり方に、本当に組みこまれています。</p>':'') });
  return pages; } });
})();
// ===== 📜 前世レポート「第8章 占いと、一生の照らし合わせ」（v178.232、MITSUさん 2026-11-30「今のチャネルの占いよりも、最も深掘りした価値の高い死後のレポートに」） =====
// 一生を終えたからこそ書けること：占いの予言と、実際の一生を、年代ごと・運の波の年ごとに照らし合わせる。端末の中で作る（AIなし・0円）。
(function(){
var U=window.LBURN, e=U.esc;
var TH={
 hiraku:['切りひらく','自分の力で、新しい道を切りひらくこと'],
 tsunagu:['つなぐ','人と人をつなぎ、ともに歩くこと'],
 sodateru:['育てる','人や命を、愛して育てること'],
 hyogen:['表現する','感じたことを形にして、人の心を動かすこと'],
 fukameru:['深める','ひとつのことを深く知り、知恵にすること'],
 mamoru:['守る','大切なものを守り、たしかな土台を築くこと']
};
var V_LP={1:'hiraku',2:'tsunagu',3:'hyogen',4:'mamoru',5:'hiraku',6:'sodateru',7:'fukameru',8:'hiraku',9:'sodateru',11:'hyogen',22:'mamoru',33:'sodateru'};
var V_EL={火:'hiraku',地:'mamoru',風:'tsunagu',水:'sodateru'};
var V_GO={木:'sodateru',火:'hyogen',土:'mamoru',金:'hiraku',水:'fukameru'};
var V_SHU=['mamoru','tsunagu','hyogen','hyogen','tsunagu','mamoru','hiraku','mamoru','fukameru','fukameru'];
var TH_LIFE={
 hiraku:'人生のいくつもの場面で、自分から一歩をふみ出しました。',
 tsunagu:'たくさんの人と出会い、人と人のあいだに立ちました。',
 sodateru:'だれかを守り、育てることに、心をそそぎました。',
 hyogen:'感じたことを、ことばや行動で表そうとしました。',
 fukameru:'ものごとの奥にあるものを、静かに見つめつづけました。',
 mamoru:'大切なものを守るために、こつこつと積み重ねました。'
};
function avgH(L,a,b){ var v=(L.years||[]).filter(function(y){ return y.age>=a&&y.age<=b&&typeof y.h==='number'; }).map(function(y){ return y.h; }); return v.length?Math.round(v.reduce(function(x,y){ return x+y; },0)/v.length):null; }
function bigEv(L,a,b,sign){ var best=null; (L.years||[]).forEach(function(y){ if(y.age<a||y.age>b) return; (y.events||[]).forEach(function(ev){ if(!ev.text||ev.kind==='birth'||/^\d+歳。/.test(ev.text)) return; var d=ev.d||0; if(sign>0&&d<=0) return; if(sign<0&&d>=0) return; var w=Math.abs(d)+(ev.big?4:0); if(!best||w>best.w) best={ age:y.age, t:ev.text, d:d, w:w }; }); }); return best; }
function short(t){ t=String(t||'').split('。')[0]+'。'; return t.length>54?t.slice(0,53)+'…':t; }
function mark(ok){ return ok===true?'<span class="urp-ok">⭕ 占いどおり</span>':ok===false?'<span class="urp-ng">🔀 ちがった</span>':'<span class="urp-mid">△ 半分</span>'; }
var RCSS='.urn-rep .urp-h{font-size:17px;color:#c2416b;margin:22px 0 8px;line-height:1.5}.urp-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}.urp-cards div{background:#fff6f9;border:1.5px solid #ffd3e0;border-radius:12px;padding:8px 10px;font-size:14px;line-height:1.55;min-width:0}.urp-cards small{display:block;color:#9a8790;font-size:12px}'
+'.urp-theme{text-align:center;background:linear-gradient(135deg,#fff0f6,#f1ecff);border-radius:16px;padding:16px 12px;margin:8px 0}.urp-theme b{display:block;font-size:26px;color:#7a5a8c;margin:4px 0}.urp-theme span{display:block;font-size:15px}.urp-theme small{display:block;color:#9a8790;font-size:13px;margin-top:4px}'
+'.urp-tb{width:100%;border-collapse:collapse;table-layout:fixed;font-size:14px;margin:6px 0}.urp-tb th,.urp-tb td{border-bottom:1px solid #f3e3ea;padding:7px 4px;text-align:left;vertical-align:top;word-break:break-all}.urp-tb th{color:#c2416b}.urp-tb tr.urp-ev td{border-bottom:1px dashed #f3e3ea;padding-top:0;color:#7a6a72}'
+'.urp-ok{color:#2f8a4a;font-weight:700;font-size:13px}.urp-ng{color:#b0567a;font-weight:700;font-size:13px}.urp-mid{color:#9a8790;font-weight:700;font-size:13px}.urp-sum{text-align:center;font-size:15px;background:#fff6f9;border-radius:12px;padding:8px}'
+'.urp-wave{background:#faf6f8;border-radius:12px;padding:10px 12px;margin:8px 0}.urp-wave p{margin:2px 0}.urp-list{margin:6px 0;padding-left:1.1em;font-size:14px;line-height:1.6}.urp-list li{margin:3px 0}'
+'.urp-letter{background:#fffaf0;border:1.5px solid #f3dfb0;border-radius:16px;padding:14px 16px;line-height:1.9}.urn-rep .urn-rep-open{display:block;margin:16px auto 0;border:0;border-radius:999px;background:#ff6f9a;color:#fff;font-weight:700;font-size:16px;padding:11px 20px;min-height:46px;cursor:pointer;width:100%;max-width:360px}';
U.reportCSS=function(){ if(document.getElementById('urpCss')) return; var st=document.createElement('style'); st.id='urpCss'; st.textContent=RCSS; document.head.appendChild(st); };
U.report=function(P,L){ U.reportCSS();
  var nm=U.nm(P), D=L.deathAge|0, F=fortunePlan(P), C=U.chart(P), X=(typeof f3Of==='function')?f3Of(P):null, all=avgH(L,0,D)||50;
  var out='';
  // --- 1. 生まれた時の約束（8つの占いの要点） ---
  var lp=X?X.lp:null, hm=X?X.honmei:null, sc=X?X.san.c:null, oto=P.oto&&P.oto.dominant&&OTODAMA_ROWS[P.oto.dominant];
  var cards=[
   ['⭐ 星座','<b>'+e(SIGNS[C.si])+'</b>（'+SIGN_EL[C.si]+'の星座）'],
   ['🪐 西洋占星術','太陽 '+e(SIGNS[C.si])+'・月 '+e(SIGNS[C.mi])+'・上昇宮 '+e(SIGNS[C.ai])],
   ['🀄 四柱推命','日主 <b>'+F.dayMaster+'</b>（'+F.me+'）・'+(F.strong?'身強':'身弱')+'・喜神 '+F.good.join('')],
   X?['🌌 算命学','中心星 <b>'+F3_SHU[sc]+'</b>・'+F3_JUNI[X.juni[0]]+'→'+F3_JUNI[X.juni[1]]+'→'+F3_JUNI[X.juni[2]]]:null,
   X?['🔢 数秘術','ライフパス数 <b>'+lp+'</b>']:null,
   X?['🌟 九星気学','本命星 <b>'+F3_STAR[hm]+'</b>']:null,
   oto?['🎵 音霊','いちばん強い響き <b>'+e(oto.name)+'</b>（'+e(oto.nature)+'）']:null
  ].filter(Boolean);
  out+='<h3 class="urp-h">一　生まれた時に、星が示していたもの</h3><div class="urp-cards">'+cards.map(function(c){ return '<div><small>'+c[0]+'</small><span>'+c[1]+'</span></div>'; }).join('')+'</div>';
  // --- 2. 魂のテーマ ---
  var vote={}; function v(k,w){ if(k) vote[k]=(vote[k]||0)+w; }
  v(V_EL[SIGN_EL[C.si]],2); v(V_EL[SIGN_EL[C.mi]],1); v(V_GO[F.me],2); if(X){ v(V_LP[lp],2); v(V_SHU[sc],2); v(V_GO[F3_STAR_EL[hm]],1); }
  var ks=Object.keys(vote).sort(function(a,b){ return vote[b]-vote[a]||a.localeCompare(b); }), t1=TH[ks[0]], t2=ks[1]?TH[ks[1]]:null;
  var shine=[]; (L.years||[]).forEach(function(y){ (y.events||[]).forEach(function(ev){ if(ev.big&&(ev.d||0)>=4&&ev.kind!=='birth'&&ev.text) shine.push({ age:y.age, t:ev.text, d:ev.d }); }); }); shine.sort(function(a,b){ return b.d-a.d; }); shine=shine.slice(0,3).sort(function(a,b){ return a.age-b.age; });
  out+='<h3 class="urp-h">二　この人生の、魂のテーマ</h3><div class="urp-theme"><small>いくつもの占いが、同じ方向を指していました</small><b>「'+t1[0]+'」</b><span>'+t1[1]+'</span>'+(t2?'<small>もうひとつのテーマ：「'+t2[0]+'」</small>':'')+'</div>'
    +'<div class="prose"><p>'+nm+'は、'+TH_LIFE[ks[0]]+'</p>'+(shine.length?'<p>このテーマがいちばん輝いたと読めるのは、次の場面です。</p><ul class="urp-list">'+shine.map(function(s){ return '<li><span class="muted">'+s.age+'歳</span> '+e(short(s.t))+'</li>'; }).join('')+'</ul>':'')+'</div>';
  // --- 3. 年代ごとの照らし合わせ ---
  var rows='', okN=0, allN=0;
  for(var a=0;a<=D;a+=10){ var b=Math.min(a+9,D); if(b-a<2&&a>0) break; var mid=Math.min(a+5,b), du=F.dayun.filter(function(d){ return mid>=d.from&&mid<=d.to; })[0];
    var q=du?du.q:0, h=avgH(L,a,b), ok=h==null?null:(q>=.3?h>=55:q<=-.3?h<=50:(h>45&&h<65)?true:null); if(ok!=null){ allN++; if(ok) okN++; }
    var jn=X?F3_JUNI[X.juni[a<30?0:a<60?1:2]]:'', bev=bigEv(L,a,b,0);
    rows+='<tr><td><b>'+a+'〜'+b+'歳</b></td><td>'+(du?du.stem+du.branch+'<br>':'')+(q>=.3?'☀ 追い風':q<=-.3?'☁ 向かい風':'🌤 おだやか')+(jn?'<br><small>'+jn+'</small>':'')+'</td><td>'+(h==null?'—':h)+'<br>'+mark(ok)+'</td></tr>'
      +(bev?'<tr class="urp-ev"><td></td><td colspan="2"><small>'+bev.age+'歳　'+e(short(bev.t))+'</small></td></tr>':''); }
  out+='<h3 class="urp-h">三　年代ごとの照らし合わせ</h3><div class="prose"><p>10年ごとに、四柱推命の大運（運のめぐり）と、'+nm+'の実際の心の満たされ度（0〜100、一生の平均は'+all+'）をならべました。</p></div><table class="urp-tb"><tr><th>年代</th><th>占い</th><th>実際</th></tr>'+rows+'</table>'
    +(allN?'<p class="urp-sum">'+allN+'つの年代のうち、<b>'+okN+'つ</b>が占いどおりでした。</p>':'');
  // --- 4. 運の波の年に、実際に起きたこと ---
  var waves=[]; function wave(title,note,ages,good){ ages=ages.filter(function(x){ return x>=0&&x<D; }); if(!ages.length) return; var hs=ages.map(function(x){ return avgH(L,x,x); }).filter(function(x){ return x!=null; }); var hv=hs.length?Math.round(hs.reduce(function(p,q){ return p+q; },0)/hs.length):null;
    var ok=hv==null?null:good?hv>=all:hv<=all; var ex=ages.slice(0,3).map(function(x){ var bv=bigEv(L,x,x,good?1:-1)||bigEv(L,x,x,0); return bv?'<li><span class="muted">'+x+'歳</span> '+e(short(bv.t))+'</li>':''; }).join('');
    waves.push('<div class="urp-wave"><p><b>'+title+'</b>　'+mark(ok)+'</p><p class="tiny muted">'+note+'　その年の満たされ度の平均 '+(hv==null?'—':hv)+'（一生の平均 '+all+'）</p>'+(ex?'<ul class="urp-list">'+ex+'</ul>':'')+'</div>'); }
  var kuu=[]; for(var y=13;y<D;y++){ if(F.kuuB.indexOf(((P.year+y-4)%12+12)%12)>=0) kuu.push(y); }
  var jup=[]; for(var j=12;j<D;j+=12) jup.push(j);
  wave('♃ 木星が戻る年','幸運と広がりの年とされます。',jup,true);
  wave('♄ 土星が戻る年（29・58歳）','生き方を問い直す、試練の年とされます。',[29,58],false);
  wave('🀄 天中殺の年','空のめぐりがひと休みする年とされます。',kuu,false);
  if(X){ var top=[], mid9=[]; for(var k=10;k<D;k++){ var pl=f3Palace(hm,P.year+k); if(pl===9) top.push(k); if(pl===5) mid9.push(k); }
    wave('🌟 九星の「頂上」の年','注目され、光が当たる年とされます。',top,true);
    wave('🌟 九星の「中宮」の年','身のまわりが大きく動く年とされます。',mid9,false);
    var py1=[]; for(var m2=18;m2<D;m2++){ if(f3Red(f3Red(P.month)+f3Red(P.day)+f3Red(f3Dsum(''+(P.year+m2))))===1) py1.push(m2); }
    wave('🔢 数秘術の「はじまりの年」','9年ごとにめぐる、新しいことを始める年とされます。',py1,true); }
  out+='<h3 class="urp-h">四　運の波の年に、実際に起きたこと</h3>'+waves.join('');
  // --- 5. 星の性格と、本当の性格 ---
  var KN={ O:'好奇心', C:'まじめさ', E:'明るさ', A:'やさしさ', N:'繊細さ' }, w=SIGN_B5[C.si]||{}, B=P.big5||{};
  var keys=Object.keys(w).sort(function(a,b){ return Math.abs(w[b])-Math.abs(w[a]); }).slice(0,3);
  out+='<h3 class="urp-h">五　星の性格と、本当の性格</h3><table class="urp-tb"><tr><th></th><th>占い</th><th>'+nm+'</th></tr>'+keys.map(function(k){ var want=w[k]>0, val=Math.round(B[k]||50), ok=want?val>=55:val<=45, md=val>45&&val<55; return '<tr><td><b>'+KN[k]+'</b></td><td>'+(want?'強め':'ひかえめ')+'</td><td>'+(val>=55?'強め':val<=45?'ひかえめ':'ふつう')+'<br>'+mark(ok?true:md?null:false)+'</td></tr>'; }).join('')+'</table>';
  // --- 6. 占いを超えたもの：経験から生まれた思いと、自分で選んだ道 ---
  var bel=Object.values(L.beliefs||{}).filter(function(b){ return b&&b.age!=null&&(b.text||b.core)&&b.s>.12; }).sort(function(a,b){ return a.age-b.age; });
  var neg=bel.filter(function(b){ return BELIEFS[b.id]&&BELIEFS[b.id].kind==='neg'; }), pos=bel.filter(function(b){ return BELIEFS[b.id]&&BELIEFS[b.id].kind==='pos'; });
  var ch=(L.choices||[]).filter(function(c){ return c&&c.age!=null&&c.label&&c.label!=='選ばなかった'; });
  var ol=L.otoLog||[], om=ol.filter(function(o){ return o.side==='表'; }).length, ou=ol.length-om;
  out+='<h3 class="urp-h">六　占いを超えたもの</h3><div class="prose"><p>星は人生の土台をつくります。けれど'+nm+'の一生は、経験から生まれた思い（観念）と感情、そして自分で選んだ道によって、星の地図から少しずつはみ出していきました。</p></div>'
    +(neg.length?'<div class="urp-wave"><p><b>星の光に、ふたをした思い</b></p><ul class="urp-list">'+neg.slice(0,3).map(function(b){ return '<li><span class="muted">'+b.age+'歳</span> 「'+e(b.text||b.core)+'」</li>'; }).join('')+'</ul></div>':'')
    +(pos.length?'<div class="urp-wave"><p><b>星の光を、さらに強めた思い</b></p><ul class="urp-list">'+pos.slice(0,3).map(function(b){ return '<li><span class="muted">'+b.age+'歳</span> 「'+e(b.text||b.core)+'」</li>'; }).join('')+'</ul></div>':'')
    +(ch.length?'<div class="urp-wave"><p><b>自分で選んだ道</b></p><ul class="urp-list">'+ch.slice(0,4).map(function(c){ return '<li><span class="muted">'+c.age+'歳</span> 「'+e(c.label)+'」を選んだ'+(c.heard?'（Higher Self の光が届いた）':'')+(c.against?'<br><small>── 星の性格とは、ちがう方を選んだ瞬間でした。</small>':'')+'</li>'; }).join('')+'</ul></div>':'')
    +(ol.length?'<p class="tiny">名前の響きは、一生で'+ol.length+'回、行動に表れました。表の働きが'+om+'回、裏の働きが'+ou+'回。'+(om>=ou?'よい響きのほうが、多く表れた人生でした。':'つらい時期に、裏の響きが出やすい人生でした。')+'</p>':'');
  // --- 7. 最後に ---
  var rate=allN?Math.round(okN/allN*100):null;
  out+='<h3 class="urp-h">七　星から、'+nm+'へ</h3><div class="urp-letter"><p>'+nm+'は、「'+t1[0]+'」をテーマに生まれてきました。</p><p>'+(rate==null?'星の地図をたどるには、短い人生でした。それでも、生まれた日の星は、たしかに'+nm+'を見守っていました。':rate>=70?'一生のほとんどを、星の示した流れにそって歩きました。追い風の時はのびのびと、向かい風の時は足もとを固めて。':rate>=40?'星の示した流れにそいながらも、ところどころで、自分の思いと選択によって、ちがう道を歩きました。':'星の示した流れとは、ちがう道を多く歩いた人生でした。経験から生まれた思いと、自分で選んだ道が、星よりも強く'+nm+'を形づくりました。')+'</p><p>'+(neg.length?'もし、「'+e(neg[0].text||neg[0].core)+'」という思いを手ばなせていたら、星の光は、もっとまっすぐに表に出ていたかもしれません。':'星の光を、まっすぐに生きた人生でした。')+'</p><p>次の人生でも、星はまた、新しい地図をくれるはずです。</p></div>';
  return out; };
})();
// ===== 🌈 占いと、実際の人生（MITSUさんの考え：占いが性格と人生を形づくり、経験から生まれた思い・感情で、ずれていく） =====
// 今の年齢より前の出来事だけを使う（先のことは見せない）
(function(){
var U=window.LBURN, e=U.esc;
var KN={ O:'好奇心', C:'まじめさ', E:'明るさ・人なつっこさ', A:'やさしさ', N:'繊細さ' };
function lv(v){ return v>=65?'とても強い':v>=55?'強め':v>45?'ふつうくらい':v>35?'ひかえめ':'とてもひかえめ'; }
U.addBook({ id:'jissai', ic:'🌈', name:'占いと、実際の人生', make:function(P,L,c){
  var C=U.chart(P), F=C.F, nm=U.nm(P), age=c.age|0, pages=[], si=C.si, w=SIGN_B5[si]||{}, B=P.big5||{};
  var keys=Object.keys(w).sort(function(a,b){ return Math.abs(w[b])-Math.abs(w[a]); }).slice(0,3);
  var same=0, rows=keys.map(function(k){ var want=w[k]>0, v=Math.round(B[k]||50), ok=want?v>=55:v<=45, mid=v>45&&v<55; if(ok) same++; else if(mid) same+=.5;
    return '<tr><th>'+KN[k]+'</th><td>'+(want?'強め':'ひかえめ')+'</td><td>'+lv(v)+'</td><td>'+(ok?'⭕ 占いどおり':mid?'△ 半分くらい':'🔀 ちがった')+'</td></tr>'; }).join('');
  pages.push({ t:'星の性格と、本当の性格', h:'<p>'+e(SIGNS[si])+'の占いで言われる性格と、'+nm+'の本当の性格をくらべました。</p><table class="urn-tb urn-cmp"><tr><th></th><th>占い</th><th>'+nm+'</th><th></th></tr>'+rows+'</table>'
    +'<p class="urn-box">'+(same===keys.length?nm+'は、星の性格を、まっすぐに受けついでいます。':same===0?nm+'は、星の性格とは、ずいぶんちがう心を持っています。生まれた家や、育った場所、親から受けついだものが、強く働いたのかもしれません。':nm+'は、星の性格を土台にしながら、'+nm+'だけの心を持っています。')+'</p>' });
  var bel=[]; try{ bel=Object.values(L.beliefs||{}).filter(function(b){ return b&&b.age!=null&&b.age<age&&(b.core||b.text); }).sort(function(a,b){ return a.age-b.age; }); }catch(_){}
  var neg=bel.filter(function(b){ return typeof BELIEFS!=='undefined'&&BELIEFS[b.id]&&BELIEFS[b.id].kind==='neg'; }), pos=bel.filter(function(b){ return neg.indexOf(b)<0; });
  var show=neg.slice(0,2).concat(pos.slice(0,1));
  pages.push({ t:'経験から生まれた思い', h:'<p>占いの性格は、人生の土台です。そこに、毎日の出来事から生まれた「思い（観念）」が重なって、気持ちや選び方が変わっていきます。</p>'
    +(show.length?'<ul class="urn-tl">'+show.map(function(b){ return '<li><b>'+b.age+'歳</b> 「'+e(b.core||b.text)+'」</li>'; }).join('')+'</ul><p class="urn-box">'+(neg.length?'「'+e(neg[0].core||neg[0].text)+'」という思いは、'+e(SIGNS[si])+'らしい心に、そっとふたをすることがあります。でも、思いは変えることができます。気づいたその時から、星のよさは、また表に出てきます。':nm+'の思いは、星の性格を、さらに伸ばす方向に育っています。')+'</p>'
      :'<p class="urn-box">'+nm+'の心には、まだ強く残る思いは生まれていません。これからの出来事で、ここが書きたされていきます。</p>') });
  var ys=(L.years||[]).filter(function(y){ return y.age<age; });
  var past=F.dayun.filter(function(d){ return d.from<age; }), drows=past.map(function(d){ var v=ys.filter(function(y){ return y.age>=d.from&&y.age<=d.to; }).map(function(y){ return y.h; }).filter(function(h){ return typeof h==='number'; });
    if(v.length<3) return ''; var avg=Math.round(v.reduce(function(a,b){ return a+b; },0)/v.length); var mk=d.q>=.3?'☀ 追い風':d.q<=-.3?'☁ 向かい風':'🌤 おだやか';
    var real=avg>=60?'満たされていた':avg<=45?'つらいことも多かった':'ふつうの毎日';
    var ok=(d.q>=.3&&avg>=55)||(d.q<=-.3&&avg<=50)||(d.q>-.3&&d.q<.3&&avg>45&&avg<65);
    return '<tr><td>'+d.from+'〜'+Math.min(d.to,age-1)+'歳</td><td>'+mk+'</td><td>'+real+'</td><td>'+(ok?'⭕':'🔀')+'</td></tr>'; }).join('');
  var kuuNeg=0, allNeg=0, kuuN=0; ys.forEach(function(y){ if(y.age<13) return; var k=F.kuuB.indexOf(((P.year+y.age-4)%12+12)%12)>=0; if(k) kuuN++; (y.events||[]).forEach(function(ev){ if((ev.d||0)<=-4){ allNeg++; if(k) kuuNeg++; } }); });
  pages.push({ t:'星のめぐりと、実際の毎日', h:drows?'<p>大運（10年ごとのめぐり）の占いと、'+nm+'の実際の心の満たされ方をくらべました。</p><table class="urn-tb urn-cmp"><tr><th>年齢</th><th>占い</th><th>実際</th><th></th></tr>'+drows+'</table>'
      +(kuuN&&allNeg?'<p>天中殺の年は、これまで'+kuuN+'回。つらい出来事の'+Math.round(kuuNeg/allNeg*100)+'%が、その年に重なっていました。</p>':'')
      +'<p class="urn-box">⭕は占いどおり、🔀は占いとちがった時期です。🔀の時期には、'+nm+'自身の思いや、まわりの人とのつながりが、星のめぐりより強く働いていました。</p>'
    :'<p class="urn-box">'+nm+'の人生は、まだ始まったばかり。最初の大運が終わるころ、ここに「占い」と「実際」のくらべが出てきます。</p><p>これからの'+nm+'が、星のとおりに進むのか、自分だけの道を見つけるのか。Higher Self のあなたが、そばで見守ってください。</p>' });
  return pages; } });
})();
