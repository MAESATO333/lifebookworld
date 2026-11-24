
// LIFE BOOK大学「今日の30秒講義」— 前もって書いた文（AI の費用なし）。20シリーズ × 2つ = 40講義。
// s: どのミニ講座から / t: 題 / b: 本文（2〜3文）/ q: 最後のひとこと / ss: スターシード学部（「LIFE BOOK の中のお話です」を出す）
const UV_LESSONS=[
 {s:'① マーケティング',t:'売りこむより、届ける',b:['マーケティングは、無理に売りこむことではありません。','それを本当に必要としている人に、きちんと届くしくみを作ることです。','「だれに届けたいか」を一人だけ思い浮かべると、言葉が変わります。'],q:'今日、だれの顔を思い浮かべますか？'},
 {s:'① マーケティング',t:'悩みの中に、商品の種がある',b:['人がお金を払うのは、困っていることが軽くなる時です。','身近な人が「面倒だな」と言ったことを、メモしてみましょう。','その一言が、次の商品の種になります。'],q:'最近聞いた「面倒だな」は何でしたか？'},
 {s:'② 戦略構築',t:'やめることを決める',b:['戦略とは、何をするかよりも、何をしないかを決めることです。','力は、配る場所が少ないほど集まります。','今週やめることを一つ決めると、残りが輝きます。'],q:'今週、やめることは何ですか？'},
 {s:'② 戦略構築',t:'小さな場所で一番に',b:['大きな市場で十番目より、小さな市場で一番の方が覚えてもらえます。','「〇〇といえば、あの人」と言われる場所を探しましょう。','狭くても、一番は強いのです。'],q:'あなたが一番になれる小さな場所は？'},
 {s:'③ ブランド構築',t:'ブランドは、約束',b:['ブランドは、ロゴや名前よりも、心に残る「約束」です。','「あの店なら、いつもこうしてくれる」という安心が、ブランドを育てます。','約束は、小さくても毎回守ることが大切です。'],q:'あなたが毎回守れる小さな約束は？'},
 {s:'③ ブランド構築',t:'色と言葉をそろえる',b:['見た目の色や、使う言葉がそろっていると、人はすぐに思い出せます。','いつも同じ色、同じ言い方を選ぶだけで、印象は強くなります。','「らしさ」は、くり返しから生まれます。'],q:'あなたらしい色は何色ですか？'},
 {s:'④ SNS発信',t:'役に立つ、楽しい、心が動く',b:['人が思わず見てしまう投稿には、三つの種類があります。','役に立つもの、楽しいもの、そして心が動くものです。','一つの投稿に、どれか一つが入っていれば十分です。'],q:'次の投稿は、三つのうちどれにしますか？'},
 {s:'④ SNS発信',t:'続けることが、いちばんの力',b:['発信は、上手さより続けることで届くようになります。','完璧な一回より、ふつうの十回の方が人の記憶に残ります。','無理のない回数を決めて、まず一か月続けてみましょう。'],q:'無理なく続けられるのは、週に何回ですか？'},
 {s:'⑤ 売り方（セールス）',t:'まず、聞く',b:['売り上げが伸びる人ほど、話すより聞く時間が長いと言われます。','相手の困りごとを最後まで聞くと、何を伝えればいいかが分かります。','聞くことは、いちばんの思いやりです。'],q:'今日、だれの話を最後まで聞きますか？'},
 {s:'⑤ 売り方（セールス）',t:'「いりません」も大切な答え',b:['断られることは、失敗ではありません。','合わない人に無理に売らないことが、信頼を作ります。','「また必要な時に声をかけてください」で十分です。'],q:'最近、気持ちよく断れたことはありますか？'},
 {s:'⑥ 値段のつけ方',t:'値段は、価値の伝え方',b:['値段は、原価だけで決めるものではありません。','買った人がどれだけ助かるか、うれしいかで決まります。','安くするより、価値をきちんと伝える方が長く続きます。'],q:'あなたの仕事で、いちばん喜ばれる点は？'},
 {s:'⑥ 値段のつけ方',t:'松・竹・梅',b:['値段を三つ並べると、多くの人は真ん中を選ぶ傾向があります。','これは「極端の回避」と呼ばれる、よく知られた心のくせです。','選びやすい並べ方も、お客さんへのやさしさです。'],q:'三つの選択肢を作るとしたら？'},
 {s:'⑦ お金の基本（会計）',t:'売り上げと利益はちがう',b:['売り上げは入ってきたお金、利益は残ったお金です。','売り上げが大きくても、使ったお金が多ければ利益は小さくなります。','「いくら残ったか」を見るくせをつけましょう。'],q:'今月、いくら残りそうですか？'},
 {s:'⑦ お金の基本（会計）',t:'お金の通り道を書く',b:['お金がどこから来て、どこへ行くかを書き出してみましょう。','通り道が見えると、むだな出口に気づけます。','家計も会社も、しくみは同じです。'],q:'いちばん大きな出口はどこですか？'},
 {s:'⑧ 起業のはじめかた',t:'小さく始める',b:['起業は、大きな準備をしてから始める必要はありません。','まず一人のお客さんに、小さく売ってみることが第一歩です。','やってみて分かることは、考えて分かることより多いのです。'],q:'今週、小さく試せることは？'},
 {s:'⑧ 起業のはじめかた',t:'好きと得意と、求められること',b:['続けられる仕事は、好きなこと・得意なこと・求められることが重なる場所にあります。','三つの円を書いて、重なりを探してみましょう。','重なりが小さくても、そこが出発点です。'],q:'三つが重なるのは、どんなことですか？'},
 {s:'⑨ 商品づくり',t:'使う人の一日を想像する',b:['よい商品は、使う人の一日を思い浮かべるところから生まれます。','朝起きてから夜眠るまで、どこで困っているかを探しましょう。','困る瞬間に寄りそうものが、愛される商品です。'],q:'だれの一日を想像しますか？'},
 {s:'⑨ 商品づくり',t:'まず試作、すぐ感想',b:['完成させてから見せるより、早く見せて感想をもらう方が近道です。','未完成でも、使う人の声は宝物です。','直すことを楽しめると、商品はどんどん良くなります。'],q:'だれに最初に見せますか？'},
 {s:'⑩ 伝わる文章',t:'一文を短く',b:['伝わる文章のいちばんのコツは、一文を短くすることです。','一つの文に、伝えることは一つだけ。','読み手が息つぎできる文は、最後まで読まれます。'],q:'今日書く文を、半分の長さにできますか？'},
 {s:'⑩ 伝わる文章',t:'特長より、変化を書く',b:['「この鍋は軽い」より「毎日の料理が楽になる」の方が心に届きます。','人が知りたいのは、使った後の自分の変化です。','特長を一つ書いたら、「だから、どうなる？」と続けましょう。'],q:'あなたの商品で、使う人はどう変わりますか？'},
 {s:'⑪ チームとリーダー',t:'安心して話せる場',b:['よいチームに共通するのは、失敗や意見を安心して話せることだと研究で分かっています。','これは「心理的安全性」と呼ばれます。','リーダーが先に「分からない」と言えると、場が和らぎます。'],q:'今日、だれに「ありがとう」を伝えますか？'},
 {s:'⑪ チームとリーダー',t:'ほめる時は、具体的に',b:['「すごいね」より「資料の図が分かりやすかった」の方が、相手の力になります。','具体的にほめられると、人は何を続ければいいかが分かります。','ほめ言葉は、小さな道しるべです。'],q:'最近、だれのどこが良かったですか？'},
 {s:'⑫ 時間の使い方',t:'いちばん大事なことを朝に',b:['一日の始めに、いちばん大事なことを一つだけ先にやってみましょう。','あとから急ぎの用事が入っても、大事なことは終わっています。','朝の一時間は、夜の三時間に負けない力があります。'],q:'明日の朝、最初にやることは？'},
 {s:'⑫ 時間の使い方',t:'休むのも、予定のうち',b:['休む時間を先にカレンダーに書くと、疲れにくくなります。','休みは、余った時間ではなく、作る時間です。','よく休んだ人ほど、よい仕事をします。'],q:'今週、いつ休みますか？'},
 {s:'⑬ 話し方と交渉',t:'先に、相手の得を考える',b:['交渉は、勝ち負けではありません。','相手にとって何がうれしいかを先に考えると、話は進みやすくなります。','両方が「よかった」と思える答えを探しましょう。'],q:'相手がいちばん大切にしていることは？'},
 {s:'⑬ 話し方と交渉',t:'結論から話す',b:['話す時は、まず結論を一言で伝えましょう。','理由や説明は、そのあとで十分です。','聞く人の頭に、地図を先に渡すイメージです。'],q:'今日の話を、一言にすると？'},
 {s:'⑭ ファンづくり',t:'二回目に来てもらう',b:['新しいお客さんを探すより、来てくれた人にもう一度来てもらう方が、ずっとやさしい道です。','名前を覚える、ありがとうを伝える、それだけで人は戻ってきます。','ファンは、小さな気づかいから生まれます。'],q:'だれに、もう一度会いたいですか？'},
 {s:'⑭ ファンづくり',t:'裏側を見せる',b:['作っている途中や、失敗した話を見せると、人は親しみを感じます。','完成品だけでなく、物語も一緒に届けましょう。','物語を知った人は、応援してくれる人になります。'],q:'あなたの「裏側の物語」は？'},
 {s:'⑮ AIを仕事に使う',t:'AIには、役わりを伝える',b:['AI に頼む時は、「あなたは〇〇の先生です」のように役わりを伝えると、答えが分かりやすくなります。','何のために、だれに向けて使うのかも書きましょう。','頼み方が上手になると、AI は頼もしい相棒になります。'],q:'AI に、どんな役わりを頼みたいですか？'},
 {s:'⑮ AIを仕事に使う',t:'最後に確かめるのは、人',b:['AI の答えは、ときどきまちがえます。','数字や名前、大事な事実は、自分の目で確かめましょう。','AI に下書きを任せて、人が仕上げる。これがいちばん安全です。'],q:'確かめるのを、習慣にできそうですか？'},
 {s:'⑯ データの見方',t:'平均だけを見ない',b:['平均は便利ですが、それだけでは本当の姿が見えないことがあります。','とても大きな数が一つあると、平均はそちらに引っぱられます。','真ん中の値（中央値）も一緒に見るくせをつけましょう。'],q:'最近見た数字、平均だけでしたか？'},
 {s:'⑯ データの見方',t:'グラフの目盛りを見る',b:['同じデータでも、グラフの目盛りの取り方で、大きく見えたり小さく見えたりします。','グラフを見たら、まず縦の目盛りが0から始まっているか確かめましょう。','数字を正しく読む力は、自分を守る力です。'],q:'次にグラフを見たら、目盛りを確かめますか？'},
 {s:'⑰ ヒーリング学科',t:'ゆっくり吐く呼吸',b:['息を吸う時間より、吐く時間を長くすると、体はゆったりしやすくなります。','四つ数えて吸い、六つ数えて吐く。これを三回くり返してみましょう。','LIFE BOOK の光の先生は、これを「月の呼吸」と呼んでいます。'],q:'今、三回だけやってみませんか？',ss:1},
 {s:'⑰ ヒーリング学科',t:'手のひらのぬくもり',b:['疲れた時は、手のひらを胸やおなかにそっと当ててみましょう。','自分のぬくもりを感じるだけで、心が落ち着く人も多いと言われています。','光の先生いわく、「いちばん近くにいるのは、あなた自身」。'],q:'今日、自分にかけたい言葉は？',ss:1},
 {s:'⑱ チャネリング学科',t:'ふと浮かんだことを書く',b:['ふと浮かんだ言葉や映像を、すぐにメモしてみましょう。','意味が分からなくても大丈夫。あとで読み返すと、つながりに気づくことがあります。','LIFE BOOK では、これを「チャネリング日記」と呼んでいます。'],q:'今、ふと浮かんだ言葉は？',ss:1},
 {s:'⑱ チャネリング学科',t:'静かな五分',b:['一日五分、何もしない静かな時間を作ってみましょう。','頭の声が静かになると、心の声が聞こえやすくなる、と光の先生は言います。','スマホを置いて、窓の外を見るだけでも十分です。'],q:'静かな五分、いつ取れそうですか？',ss:1},
 {s:'⑲ 宇宙人コンタクト学科',t:'月はいつも同じ顔',b:['月は、いつも同じ面を地球に向けています。','そのため、地球から月の裏側を直接見ることはできません。','LIFE BOOK大学は、その見えない裏側にある、というお話です。'],q:'見えないところにも、世界は広がっています。',ss:1},
 {s:'⑲ 宇宙人コンタクト学科',t:'あいさつは、心から',b:['LIFE BOOK の宇宙人たちは、言葉より「気持ち」で話すと言われています。','あいさつは、言葉の上手さより、相手を思う心が伝わります。','地球でも、月の裏でも、それは同じです。'],q:'今日、心をこめてあいさつしたい人は？',ss:1},
 {s:'⑳ 星読み',t:'十二星座は、季節の物語',b:['十二星座は、太陽が一年をかけて通る道にある星座たちです。','生まれた季節によって、物語の始まりが少しずつちがいます。','星読みは、自分を知るための一つのものさしです。'],q:'あなたの星座の季節は、いつですか？',ss:1},
 {s:'⑳ 星読み',t:'月の満ち欠け',b:['月は、約29.5日で満ちて欠けてをくり返します。','新月は始まり、満月は実りの時、と昔から言われてきました。','カレンダーに月の形を書きこむと、季節を感じやすくなります。'],q:'今夜の月は、どんな形ですか？',ss:1}
];

/* v178.UV LIFE BOOK大学の7つの機能（MITSUさん 2026-11-24「公開しないで、準備だけして作成してみて」）
   ① 🎓 学生証 ② 📖 今日の30秒講義 ③ 🌙 出席スタンプ（10個ごとに光） ④ 💤 Channel の夢の授業（日記に1行）
   ⑤ 👥 同級生名簿（友だちに届けている fr の「~univ」行を使う＝ルール変更なし・読み取り増えない）
   ⑥ 🎪 年に1回の学園祭（期間だけ） ⑦ 📚 大学図書館に「思い出のLIFE BOOK」を寄贈（Firestore ulib・ルール公開まで止めておく）
   記録：localStorage 'hitotsu.univ'（端末の中だけ。ログイン中はマイページ保存にいっしょに入る）。大学を開いた時だけ画面を作る。 */
var UV_KEY='hitotsu.univ';
var UV_LIB_ON=false;            // 図書館のルール（ulib）を Firebase に貼ったら true にする
var UV_REWARD=100;              // 出席スタンプ10個のごほうび（光）
var UV_FES={ m:10, d1:1, d2:7 }; // 学園祭（仮）：10月1日〜7日
var UV_DEPT={ k:['経営学部','📊'], s:['スターシード学部','🌟'] };
function uvGet(){ let s=null; try{ s=JSON.parse(localStorage.getItem(UV_KEY)||'null'); }catch(e){} if(!s||typeof s!=='object') s={}; if(!Array.isArray(s.st)) s.st=[]; if(!Array.isArray(s.don)) s.don=[]; if(!Array.isArray(s.fes)) s.fes=[]; s.rw=s.rw|0; return s; }
function uvPut(s){ try{ localStorage.setItem(UV_KEY,JSON.stringify(s)); }catch(e){} }
function uvIn(){ return !!uvGet().in; }
function uvEsc(t){ return String(t==null?'':t).replace(/[&<>"']/g,c=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c])); }
function uvToday(){ return typeof dayKey==='function'?dayKey():new Date().toISOString().slice(0,10); }
function uvDayN(t){ const d=t?new Date(t):new Date(); return Math.floor((d.getTime()-d.getTimezoneOffset()*6e4)/864e5); }
function uvYmd(t){ const d=new Date(t); return `${d.getFullYear()}年${d.getMonth()+1}月${d.getDate()}日`; }
function uvH(t){ let h=2166136261; t=String(t); for(let i=0;i<t.length;i++){ h^=t.charCodeAt(i); h=Math.imul(h,16777619); } return h>>>0; }
function uvMe(){ try{ return String(store.get(KEY_ME,'')||'').trim(); }catch(e){ return ''; } }
function uvNo(){ let id=''; try{ id=String(myId()); }catch(e){} const s=uvGet(); const y=s.in?new Date(s.in).getFullYear():new Date().getFullYear(); return `LB-${y}-${String(100000+uvH('uv|'+id)%900000)}`; }
// 今日の30秒講義（日付で決まる。みんな同じ日は同じ講義）
function uvLesson(k){ k=k||uvToday(); const L=UV_LESSONS; return L[uvH('uvl|'+k)%L.length]; }
// 学園祭
function uvFesOn(){ try{ if(localStorage.getItem('lb.uvfes')==='1') return true; }catch(e){} const d=new Date(); return d.getMonth()+1===UV_FES.m&&d.getDate()>=UV_FES.d1&&d.getDate()<=UV_FES.d2; }
function uvFesLeft(){ const d=new Date(); d.setHours(0,0,0,0); let n=new Date(d.getFullYear(),UV_FES.m-1,UV_FES.d1); if(n<d) n=new Date(d.getFullYear()+1,UV_FES.m-1,UV_FES.d1); return Math.round((n-d)/864e5); }
const UV_STALLS=[['🐰','月うさぎの わたあめ屋','月うさぎたちが、星の形のわたあめを売っています。ひとつ、ふわっと甘い。'],['🔮','星読みの部屋','星読み学科の学生が、今日の星を読んでくれます。「今週は、うれしい再会の予感」。'],['🎶','Over Soul 合唱団','光の先生たちの合唱。歌声が、ドームの天井まで響きます。'],['🐾','ペット仮装パレード','うちのペットたちが、宇宙服や王冠で大行進。いちばん人気は、ハムスターの宇宙飛行士。'],['🎩','宇宙人の手品ショー','ミント色の宇宙人が、帽子から小さな流れ星を出しました。'],['🔭','天体観測会','月の裏側から見る、満天の星。地球は見えないけれど、星はこんなに近い。']];
// ===== 画面 =====
let _uvTab='';
function uvOpen(){ uvCss(); let m=document.getElementById('uvM'); if(m) m.remove(); m=document.createElement('div'); m.id='uvM'; m.className='uv-ov'; m.setAttribute('role','dialog'); m.setAttribute('aria-modal','true'); m.setAttribute('aria-label','LIFE BOOK大学');
  document.body.appendChild(m); uvRender(); m.addEventListener('click',uvClick); try{ document.documentElement.classList.add('uv-lock'); }catch(_){} const b=m.querySelector('.uv-back'); if(b) b.focus(); }
function uvClose(){ const m=document.getElementById('uvM'); if(m) m.remove(); try{ document.documentElement.classList.remove('uv-lock'); }catch(_){} }
function uvRender(msg){ const m=document.getElementById('uvM'); if(!m) return; const st=m.scrollTop; m.innerHTML=uvHTML(msg); m.scrollTop=st; }
function uvHTML(msg){ const s=uvGet(), inn=!!s.in;
  const hero=`<div class="uv-hero"><img src="${(typeof MB_UNIV!=='undefined'&&MB_UNIV.thumb)||'mb-univ/thumb.webp'}" alt="" width="320" height="220"><div><h2>LIFE BOOK大学</h2><p>🌙 月の裏側キャンパス</p>${uvFesOn()?'<span class="uv-fespill">🎪 学園祭 開催中！</span>':''}</div></div>`;
  const top=`<div class="uv-top"><button type="button" class="uv-back" data-uv="close">← 戻る</button><b>🎓 LIFE BOOK大学</b></div>`;
  const note=msg?`<p class="uv-msg" role="status">${msg}</p>`:'';
  if(!inn) return `${top}<div class="uv-in">${hero}${note}${uvEnrollHTML()}${uvLessonHTML(s,false)}${uvFesHTML(s,false)}</div>`;
  return `${top}<div class="uv-in">${hero}${note}<div class="uv-grid">${uvCardHTML(s)}${uvStampHTML(s)}${uvLessonHTML(s,true)}${uvFesHTML(s,true)}${uvRosterHTML(s)}${uvLibHTML(s)}</div></div>`; }
function uvEnrollHTML(){ const me=uvMe();
  return `<section class="uv-c uv-enroll"><h3>🎓 入学のご案内</h3>
    <p>月の裏側にある LIFE BOOK大学には、Higher Self だけが通えます。教授は Over Soul の光の先生たち。入学すると、学生証・毎日の講義・出席スタンプ・同級生名簿・大学図書館が使えます。</p>
    <p class="uv-sm">入学金も授業料もかかりません（無料）。</p>
    <p class="uv-lbl">学部を選んでください</p>
    <div class="uv-dept"><label><input type="radio" name="uvDept" value="k" checked><span>📊 経営学部<small>お金・仕事・伝え方</small></span></label><label><input type="radio" name="uvDept" value="s"><span>🌟 スターシード学部<small>ヒーリング・チャネリング・宇宙</small></span></label></div>
    ${me?`<p class="uv-sm">学生証の名前：<b>${uvEsc(me)}</b>（Higher Self の名前）</p>`:'<p class="uv-sm">先に Higher Self の名前を登録すると、入学できます。</p>'}
    <button type="button" class="uv-btn uv-big" data-uv="enroll"${me?'':' disabled'}>🎓 入学する（無料）</button></section>`; }
// ① 学生証
function uvCardHTML(s){ const d=UV_DEPT[s.dp]||UV_DEPT.k;
  return `<section class="uv-c uv-cardwrap"><h3>🎓 学生証</h3><div class="uv-card" role="img" aria-label="LIFE BOOK大学の学生証">
    <div class="uv-card-h"><span>LIFE BOOK University</span><small>STUDENT ID</small></div>
    <div class="uv-card-b"><div class="uv-ph" aria-hidden="true">✦</div><dl>
      <dt>氏名</dt><dd><b>${uvEsc(uvMe()||'Higher Self')}</b><small>Higher Self</small></dd>
      <dt>学部</dt><dd>${d[1]} ${d[0]}</dd>
      <dt>学籍番号</dt><dd class="uv-mono">${uvNo()}</dd>
      <dt>入学</dt><dd>${uvYmd(s.in)}</dd></dl></div>
    <div class="uv-card-f">🌙 月の裏側キャンパス　<span>${uvFesDone(s)}出席 ${s.st.length}日</span></div></div>
    <p class="uv-sm">学部は、あとから変えられます。<button type="button" class="uv-link" data-uv="dept">${s.dp==='s'?'📊 経営学部にする':'🌟 スターシード学部にする'}</button></p></section>`; }
function uvFesDone(s){ const y={}; for(const x of s.fes){ const k=String(x).split(':')[0]; y[k]=(y[k]||0)+1; } const n=Object.values(y).filter(v=>v>=UV_STALLS.length).length; return n?'🎪'.repeat(Math.min(n,5))+' ':''; }
// ③ 出席スタンプ
function uvStampHTML(s){ const n=s.st.length, cur=n%10, done=s.st.includes(uvToday()), full=done&&cur===0&&n>0;
  const show=full?10:cur; let g=''; for(let i=0;i<10;i++) g+=`<span class="uv-st${i<show?' on':''}" aria-hidden="true">${i<show?'🌙':i+1}</span>`;
  return `<section class="uv-c"><h3>🌙 出席スタンプ</h3><div class="uv-stg" role="img" aria-label="出席スタンプ ${show}個／10個">${g}</div>
    <p class="uv-sm">10個たまるごとに、宇宙銀行から <b>✨${UV_REWARD}光（ヒカリ）</b>。これまでに ${n}日出席・ごほうび ${s.rw}回。</p>
    ${done?'<p class="uv-ok">✓ 今日は出席しました。また明日！</p>':'<p class="uv-sm">下の「今日の30秒講義」を読んで、出席しましょう。</p>'}</section>`; }
// ② 今日の30秒講義
function uvLessonHTML(s,inn){ const L=uvLesson(), done=s.st.includes(uvToday());
  return `<section class="uv-c uv-lesson"><h3>📖 今日の30秒講義</h3>
    <div class="uv-board"><small>${uvEsc(L.s)} ミニ講座より</small><b>${uvEsc(L.t)}</b></div>
    <div class="uv-teach"><span class="uv-sensei" aria-hidden="true"></span><div>${L.b.map(x=>`<p>${uvEsc(x)}</p>`).join('')}<p class="uv-q">💭 ${uvEsc(L.q)}</p></div></div>
    <p class="uv-sm uv-r">講師：Over Soul の光の先生${L.ss?'<br>※ LIFE BOOK の中のお話です。':''}</p>
    ${inn?(done?'<p class="uv-ok uv-c2">💗 なるほど！ 今日の出席スタンプを押しました。</p>':'<button type="button" class="uv-btn uv-big" data-uv="stamp">💗 なるほど！ 出席する</button>'):'<p class="uv-sm uv-c2">入学すると、読んだあとに出席スタンプが押せます。</p>'}</section>`; }
// ⑥ 学園祭
function uvFesHTML(s,inn){ if(!uvFesOn()) return inn?`<section class="uv-c uv-fesoff"><h3>🎪 学園祭</h3><p class="uv-sm">年に1回、${UV_FES.m}月${UV_FES.d1}日〜${UV_FES.d2}日に開かれます。次の学園祭まで、あと <b>${uvFesLeft()}日</b>。</p></section>`:'';
  const y=new Date().getFullYear(), seen=s.fes.filter(x=>String(x).startsWith(y+':')).map(x=>+String(x).split(':')[1]);
  return `<section class="uv-c uv-fes"><div class="uv-flags" aria-hidden="true"></div><h3>🎪 LIFE BOOK大学 学園祭</h3><p class="uv-sm">${UV_FES.m}月${UV_FES.d1}日〜${UV_FES.d2}日の、年に1回のお祭りです。出しものを押して、全部まわってみましょう（${seen.length}／${UV_STALLS.length}）。</p>
    <div class="uv-stalls">${UV_STALLS.map((x,i)=>`<button type="button" class="uv-stall${seen.includes(i)?' on':''}" data-uv="stall" data-i="${i}"><span aria-hidden="true">${x[0]}</span>${uvEsc(x[1])}${seen.includes(i)?'<small>✓ 見た</small>':''}</button>`).join('')}</div>
    <div id="uvStallOut"></div>${seen.length===UV_STALLS.length?'<p class="uv-ok">🎉 全部まわりました！ 今年の学園祭の記念に、学生証に🎪の印がつきました。</p>':''}</section>`; }
// ⑤ 同級生名簿
function uvMates(){ const out=[]; let fof={}, fr=[]; try{ fof=store.get(KEY_FOF,{})||{}; fr=(typeof fbFriends==='function'?fbFriends():[]); }catch(e){}
  for(const f of fr){ const u=fof[f.id]&&fof[f.id].univ; if(u&&u.d) out.push({ by:String(f.by||'友だち'), dp:u.dp, d:u.d }); }
  return out.sort((a,b)=>a.d-b.d); }
function uvRosterHTML(s){ const L=uvMates(), me={ by:uvMe()||'あなた', dp:s.dp, d:uvDayN(s.in), me:1 }, all=[me].concat(L).sort((a,b)=>a.d-b.d);
  const row=x=>{ const dp=UV_DEPT[x.dp]||UV_DEPT.k; const dt=new Date(x.d*864e5); return `<li${x.me?' class="me"':''}><span class="uv-av" aria-hidden="true">${dp[1]}</span><b>${uvEsc(x.by)}${x.me?'<small>（あなた）</small>':''}</b><span class="uv-sm">${dp[0]}・${dt.getUTCFullYear()}年${dt.getUTCMonth()+1}月${dt.getUTCDate()}日 入学</span></li>`; };
  return `<section class="uv-c"><h3>👥 同級生名簿</h3><p class="uv-sm">つながっている友だちの Higher Self が入学すると、ここに名前が並びます。</p>
    <ul class="uv-roster">${all.map(row).join('')}</ul>${L.length?'':'<p class="uv-sm">まだ同級生はいません。友だちを誘ってみましょう。</p>'}</section>`; }
// ⑦ 大学図書館
let _uvLib=null, _uvLibBusy=false, _uvLibErr='';
function uvLibHTML(s){ let arc=[]; try{ arc=store.get(KEY_ARC,[])||[]; }catch(e){}
  if(!UV_LIB_ON) return `<section class="uv-c uv-lib"><h3>📚 大学図書館</h3><p class="uv-sm">生き終えた人生の「思い出のLIFE BOOK」を寄贈すると、ほかの Higher Self も借りて読めるようになります。</p><p class="uv-ok">🛠 図書館は、ただいま準備中です。</p></section>`;
  if(!_uvLib&&!_uvLibBusy) uvLibLoad();
  const books=(_uvLib||[]).map((b,i)=>`<button type="button" class="uv-book" data-uv="borrow" data-i="${i}" style="--bk:${['#2B3A6B','#6B2B4A','#2B5B4A','#5B4A2B','#4A2B6B'][uvH(b.id)%5]}"><span class="uv-bt">${uvEsc(b.n)}</span><span class="uv-bs">${uvEsc(b.na||'')}・${b.a|0}歳</span><span class="uv-bb">${uvEsc(b.by||'匿名')}さん寄贈</span></button>`).join('');
  const mine=arc.slice(0,12).map((a,i)=>{ const done=s.don.includes(a.seed); return `<li><span>📕 ${uvEsc(a.name)}<small>${uvEsc(a.nation||'')}・${a.age|0}歳</small></span>${done?'<small class="uv-ok">寄贈しました</small>':`<button type="button" class="uv-btn uv-sb" data-uv="donate" data-i="${i}">寄贈する</button>`}</li>`; }).join('');
  return `<section class="uv-c uv-lib"><h3>📚 大学図書館</h3><p class="uv-sm">みんなが寄贈した「思い出のLIFE BOOK」。押すと14日間借りられて、Life Home の本棚に並びます。</p>
    ${_uvLibBusy?'<p class="uv-sm">本を並べています…</p>':_uvLibErr?`<p class="uv-sm">${uvEsc(_uvLibErr)}</p>`:books?`<div class="uv-shelf">${books}</div>`:'<p class="uv-sm">まだ寄贈された本はありません。最初の一冊を寄贈してみませんか？</p>'}
    <details class="uv-don"><summary>📕 私の本を寄贈する</summary>${arc.length?`<label class="uv-sm"><input type="checkbox" id="uvAnon"> 名前を出さない（「匿名」で寄贈）</label><ul class="uv-mine">${mine}</ul><p class="uv-sm">寄贈しても、あなたの本棚からはなくなりません。寄贈した本には、Higher Self の名前が「〇〇さん寄贈」と出ます。</p>`:'<p class="uv-sm">人生を見守り終えると、思い出のLIFE BOOK を寄贈できます。</p>'}</details></section>`; }
// 図書館：新しい順に20冊だけ読む（開いた時だけ）。テストではこの関数を差しかえる
async function uvLibFetch(){ if(!(typeof FB!=='undefined'&&FB&&FB.D)) throw new Error('off'); const { collection, query, orderBy, limit, getDocs }=FB.D; const q=query(collection(FB.db,'ulib'),orderBy('t','desc'),limit(20)); const sn=await getDocs(q); return sn.docs.map(d=>Object.assign({ id:d.id },d.data())); }
async function uvLibSend(id,data){ if(!(typeof FB!=='undefined'&&FB&&FB.D)) throw new Error('off'); await FB.D.setDoc(FB.D.doc(FB.db,'ulib',id),data); }
async function uvLibLoad(){ _uvLibBusy=true; _uvLibErr=''; try{ const L=await uvLibFetch(); _uvLib=(L||[]).filter(b=>b&&typeof b.s==='number'&&b.n).slice(0,20); }catch(e){ _uvLib=[]; _uvLibErr='サーバーにつながっていないため、図書館の本を並べられませんでした。'; } _uvLibBusy=false; uvRender(); }
async function uvDonate(i){ const arc=store.get(KEY_ARC,[])||[]; const a=arc[i]; if(!a) return; const s=uvGet(); if(s.don.includes(a.seed)) return; const me=String(myId()); const anon=!!(document.getElementById('uvAnon')||{}).checked;
  const data={ from:me, by:anon?'匿名':String(uvMe()||'Higher Self').slice(0,20), s:a.seed, c:a.country||null, f:a.force||null, ch:a.choice||null, n:String(a.name||'').slice(0,40), na:String(a.nation||'').slice(0,30), a:Math.max(0,Math.min(130,a.age|0)), t:Date.now() };
  try{ await uvLibSend(me+'_'+a.seed,data); s.don.push(a.seed); uvPut(s); _uvLib=null; uvRender(`📚「${uvEsc(a.name)}」の本を、大学図書館に寄贈しました。ありがとうございます！`); }catch(e){ uvRender('寄贈できませんでした。サーバーにつながってから、もう一度お試しください。'); } }
function uvBorrow(i){ const b=(_uvLib||[])[i]; if(!b) return; const o={ s:b.s, c:b.c||null, f:b.f||null, ch:b.ch||null, n:b.n, na:b.na, a:b.a, by:`${b.by||'匿名'}さん寄贈`, lib:1, due:Date.now()+14*864e5, ab:'', t:Date.now() };
  const r=typeof receiveLoan==='function'?receiveLoan(o):'ng'; if(r==='ng') return; uvClose(); try{ viewing={ seed:o.s, country:o.c, force:o.f, choice:o.ch, loan:0 }; if(r==='already'){ const L=store.get(KEY_LOAN,[]); const k=L.findIndex(x=>x.s===o.s&&x.by===o.by); viewing.loan=k<0?0:k; } render(); window.scrollTo(0,0); }catch(_){} }
// ===== ボタン =====
function uvClick(e){ const m=document.getElementById('uvM'); if(e.target===m) return; const b=e.target.closest('[data-uv]'); if(!b) return; const a=b.dataset.uv, s=uvGet();
  if(a==='close'){ uvClose(); return; }
  if(a==='enroll'){ if(!uvMe()) return; const r=document.querySelector('input[name="uvDept"]:checked'); s.in=Date.now(); s.dp=r&&r.value==='s'?'s':'k'; uvPut(s); uvPushSoon(); uvRender('🎉 ご入学、おめでとうございます！ 学生証ができました。'); return; }
  if(a==='dept'){ s.dp=s.dp==='s'?'k':'s'; uvPut(s); uvPushSoon(); uvRender(); return; }
  if(a==='stamp'){ const k=uvToday(); if(s.st.includes(k)) return; s.st.push(k); if(s.st.length>4000) s.st=s.st.slice(-4000); let msg='🌙 出席スタンプを押しました。'; if(s.st.length%10===0){ if(uvGiveHikari(UV_REWARD)){ s.rw++; msg=`🎉 スタンプが10個たまりました！ 宇宙銀行から ✨${UV_REWARD}光（ヒカリ）が届きました。`; } } uvPut(s); uvRender(msg); return; }
  if(a==='stall'){ const i=+b.dataset.i, x=UV_STALLS[i]; if(!x) return; const tag=new Date().getFullYear()+':'+i; if(!s.fes.includes(tag)){ s.fes.push(tag); s.fes=s.fes.slice(-60); uvPut(s); } uvRender(); const o=document.getElementById('uvStallOut'); if(o){ o.innerHTML=`<div class="uv-stallmsg"><b>${x[0]} ${uvEsc(x[1])}</b><p>${uvEsc(x[2])}</p></div>`; } return; }
  if(a==='donate'){ b.disabled=true; uvDonate(+b.dataset.i); return; }
  if(a==='borrow'){ uvBorrow(+b.dataset.i); return; } }
function uvGiveHikari(a){ try{ if(typeof window.hkAddLight!=='function') return false; return !!window.hkAddLight(a,'univ','LIFE BOOK大学 出席スタンプ10個のごほうび'); }catch(e){ return false; } }
// 入学したことを、友だちへ届ける（次の fbPush で ~univ 行がつく）
function uvPushSoon(){ try{ if(typeof fbPush==='function') setTimeout(()=>fbPush(),300); }catch(_){} }
function uvFrRow(){ const s=uvGet(); if(!s.in) return null; return { i:'~univ', b:(s.dp==='s'?'s':'k')+':'+uvDayN(s.in) }; }
function uvFrParse(fr){ const r=Array.isArray(fr)&&fr.find(x=>x&&x.i==='~univ'); if(!r) return null; const m=String(r.b||'').match(/^([ks]):(\d{4,6})$/); return m?{ dp:m[1], d:+m[2] }:null; }
// ④ Channel の夢の授業：入学していて、Channel が4歳以上なら、だいたい5日に1回、日記の下に夢の話
function uvDreamLine(P,age){ try{ if(!uvIn()||!P||age==null||age<4) return ''; const k=uvToday(); if(uvH('uvd|'+P.seed+'|'+k)%5!==0) return ''; const L=uvLesson(k);
  const kid=['ゆうべ、ゆめの なかで、つきの うらの がっこうに いったよ。ひかってる せんせいが いたの。','ゆめで、ひかりの せんせいに あったよ。「'+L.t+'」って いってた。','ゆめの なかで、だれかと いっしょに ほしを みたよ。あったかかった。'];
  const big=['ゆうべ、不思議な夢を見た。月の裏側にある大学で、光の先生が「'+L.t+'」という話をしていた。','夢の中で、知らないはずの大学の教室にいた。となりの席に、なつかしい誰かが座っていた気がする。','また、あの月の大学の夢。黒板に「'+L.t+'」と書いてあった。目が覚めても、少しだけ覚えている。'];
  const w=age<10?kid:big; return w[uvH('uvdw|'+P.seed+'|'+k)%w.length]; }catch(e){ return ''; } }
function uvDreamHTML(P,age){ const t=uvDreamLine(P,age); if(!t) return ''; return `<div class="lt-dream"><span aria-hidden="true">💤</span><p><small>夢の授業</small>${uvEsc(t)}</p></div>`; }
// CSS は、大学を開いた時だけ入れる
function uvCss(){ if(document.getElementById('uvCss')) return; const s=document.createElement('style'); s.id='uvCss'; s.textContent=UV_CSS; document.head.appendChild(s); }

var UV_CSS="html.uv-lock,html.uv-lock body{overflow:hidden}\n.uv-ov{position:fixed;inset:0;z-index:9000;overflow-y:auto;-webkit-overflow-scrolling:touch;background:linear-gradient(180deg,#141a36 0,#1F2E5C 260px,#F4F1FA 260px);font-family:'Hiragino Maru Gothic ProN','M PLUS Rounded 1c','Noto Sans JP',sans-serif;color:#2a2540}\n.uv-top{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:12px;padding:10px 16px;background:rgba(20,26,54,.94);color:#F7E3A3;border-bottom:1.5px solid #E9C46A}\n.uv-top b{font-size:16px;letter-spacing:.04em}\n.uv-back{background:#ff5fa2;color:#fff;border:0;border-radius:999px;padding:9px 18px;font:inherit;font-weight:800;font-size:15px;cursor:pointer;min-height:42px}\n.uv-in{max-width:960px;margin:0 auto;padding:14px 16px 40px;box-sizing:border-box}\n.uv-hero{display:flex;gap:14px;align-items:center;color:#fff;margin:4px 0 14px}\n.uv-hero img{width:132px;height:auto;border-radius:14px;border:2px solid #E9C46A;flex:none;background:#1B2140}\n.uv-hero h2{margin:0;font-size:22px;color:#F7E3A3;letter-spacing:.06em}\n.uv-hero p{margin:4px 0 0;font-size:14px;color:#E6E9F5}\n.uv-fespill{display:inline-block;margin-top:8px;padding:4px 12px;border-radius:999px;background:#ff5fa2;color:#fff;font-weight:800;font-size:13px}\n.uv-msg{margin:0 0 12px;padding:10px 14px;border-radius:14px;background:#FFF6D6;border:1.5px solid #E9C46A;font-weight:700;font-size:15px;line-height:1.6}\n.uv-grid{display:grid;grid-template-columns:1fr;gap:14px}\n@media (min-width:760px){.uv-grid{grid-template-columns:1fr 1fr}.uv-lesson,.uv-lib,.uv-fes{grid-column:1/-1}.uv-hero img{width:200px}}\n.uv-c{background:#fff;border-radius:18px;padding:16px;box-shadow:0 4px 16px rgba(31,46,92,.12);border:1px solid #E7E2F2;margin:0 0 14px;line-height:1.7;font-size:15px}\n.uv-grid .uv-c{margin:0}\n.uv-ov h2,.uv-ov h3{font-family:inherit}\n.uv-c h3{margin:0 0 10px;font-size:17px;color:#1F2E5C}\n.uv-sm{font-size:13.5px;color:#5c5670;margin:6px 0}\n.uv-c2{text-align:center}.uv-r{text-align:right}\n.uv-lbl{font-weight:800;margin:12px 0 6px}\n.uv-btn{background:#ff5fa2;color:#fff;border:0;border-radius:999px;padding:10px 18px;font:inherit;font-weight:800;font-size:15px;cursor:pointer;min-height:44px;box-shadow:0 3px 0 #d8467f}\n.uv-btn:disabled{opacity:.45;cursor:default}\n.uv-big{display:block;width:100%;max-width:420px;margin:12px auto 0;font-size:16px;min-height:50px}\n.uv-sb{padding:6px 14px;min-height:38px;font-size:14px;flex:none}\n.uv-link{background:none;border:0;color:#d6337a;font:inherit;font-weight:800;text-decoration:underline;cursor:pointer;padding:4px;min-height:36px}\n.uv-ok{color:#2f7a4e;font-weight:800;font-size:14px;margin:8px 0}\n.uv-dept{display:grid;gap:8px}\n.uv-dept label{display:flex;align-items:center;gap:10px;padding:10px 12px;border:2px solid #E7E2F2;border-radius:14px;cursor:pointer;min-height:44px}\n.uv-dept label:has(input:checked){border-color:#ff5fa2;background:#FFF0F7}\n.uv-dept input{width:20px;height:20px;accent-color:#ff5fa2;flex:none}\n.uv-dept span{font-weight:800}.uv-dept small{display:block;font-weight:500;color:#5c5670;font-size:12.5px}\n/* ① 学生証 */\n.uv-card{max-width:400px;margin:0 auto;border-radius:16px;overflow:hidden;background:linear-gradient(135deg,#1F2E5C,#2c3f78);color:#fff;border:2px solid #E9C46A;box-shadow:0 6px 18px rgba(31,46,92,.3)}\n.uv-card-h{display:flex;justify-content:space-between;align-items:baseline;padding:10px 14px;background:rgba(0,0,0,.18);border-bottom:1px solid rgba(233,196,106,.6)}\n.uv-card-h span{font-weight:900;color:#F7E3A3;letter-spacing:.06em;font-size:15px}.uv-card-h small{color:#E9C46A;font-size:11px;letter-spacing:.12em}\n.uv-card-b{display:flex;gap:12px;padding:14px}\n.uv-ph{width:70px;height:88px;flex:none;border-radius:10px;display:grid;place-items:center;font-size:34px;color:#fff;background:radial-gradient(circle at 50% 40%,#fff 0,#F7E3A3 22%,#b9a7ff 55%,#3a4a86 100%);box-shadow:0 0 16px rgba(247,227,163,.6)}\n.uv-card dl{margin:0;display:grid;grid-template-columns:auto 1fr;gap:3px 10px;font-size:13.5px;align-items:baseline}\n.uv-card dt{color:#E9C46A;font-size:11.5px}.uv-card dd{margin:0}.uv-card dd small{margin-left:6px;color:#cfd5ef;font-size:11px}\n.uv-mono{font-family:ui-monospace,Menlo,monospace;letter-spacing:.05em}\n.uv-card-f{display:flex;justify-content:space-between;padding:8px 14px;font-size:12px;background:rgba(0,0,0,.18);color:#F7E3A3}\n/* ③ 出席スタンプ */\n.uv-stg{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;max-width:340px;margin:0 auto}\n.uv-st{aspect-ratio:1;border-radius:50%;display:grid;place-items:center;border:2px dashed #cfc6e6;color:#a89fc4;font-weight:800;font-size:15px}\n.uv-st.on{border:2px solid #E9C46A;background:#1F2E5C;font-size:20px}\n/* ② 講義 */\n.uv-board{background:#23453a;color:#f3f3e8;border:6px solid #8a6a43;border-radius:8px;padding:12px 14px;text-align:center}\n.uv-board small{display:block;color:#cfe3cf;font-size:12px}.uv-board b{display:block;font-size:20px;margin-top:4px;letter-spacing:.04em}\n.uv-teach{display:flex;gap:12px;margin-top:12px;align-items:flex-start}\n.uv-sensei{width:46px;height:46px;flex:none;border-radius:50%;background:radial-gradient(circle,#fff 0,#FFF4C7 30%,#c9b8ff 70%,rgba(201,184,255,0) 72%);box-shadow:0 0 18px #F7E3A3}\n.uv-teach p{margin:0 0 6px}.uv-q{color:#1F2E5C;font-weight:800}\n/* ⑥ 学園祭 */\n.uv-fes{position:relative;background:linear-gradient(180deg,#FFF6FB,#fff)}\n.uv-flags{height:10px;margin:-16px -16px 12px;border-radius:18px 18px 0 0;background:repeating-linear-gradient(90deg,#ff5fa2 0 18px,#E9C46A 18px 36px,#7cc6ff 36px 54px,#9be3b0 54px 72px)}\n.uv-stalls{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}\n@media (min-width:760px){.uv-stalls{grid-template-columns:repeat(3,1fr)}}\n.uv-stall{display:flex;flex-direction:column;align-items:center;gap:2px;padding:10px 6px;border-radius:14px;border:2px solid #F4C5DA;background:#fff;font:inherit;font-weight:800;font-size:13.5px;color:#2a2540;cursor:pointer;min-height:76px}\n.uv-stall span{font-size:26px}.uv-stall small{color:#2f7a4e;font-size:11.5px}.uv-stall.on{background:#FFF0F7;border-color:#ff5fa2}\n.uv-stallmsg{margin-top:10px;padding:12px;border-radius:14px;background:#1F2E5C;color:#fff}.uv-stallmsg p{margin:4px 0 0;font-size:14px}\n/* ⑤ 名簿 */\n.uv-roster{list-style:none;margin:8px 0 0;padding:0}\n.uv-roster li{display:grid;grid-template-columns:36px 1fr;column-gap:10px;padding:8px 4px;border-bottom:1px dashed #E7E2F2;align-items:center}\n.uv-roster li.me{background:#FFF8E3;border-radius:10px}\n.uv-roster .uv-av{grid-row:span 2;width:36px;height:36px;border-radius:50%;display:grid;place-items:center;background:#1F2E5C;font-size:18px}\n.uv-roster b small{font-weight:500;color:#5c5670;font-size:12px}.uv-roster .uv-sm{margin:0}\n/* ⑦ 図書館 */\n.uv-shelf{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:10px;padding:8px 2px 12px}\n.uv-book{position:relative;min-height:150px;border-radius:4px 10px 10px 4px;background:var(--bk);color:#fff;border:0;border-left:8px solid rgba(0,0,0,.25);box-shadow:0 4px 10px rgba(31,46,92,.25);display:flex;flex-direction:column;gap:6px;justify-content:space-between;padding:14px 10px 10px;cursor:pointer;font:inherit;text-align:left}\n.uv-book::before{content:'LIFE BOOK';font-size:9.5px;letter-spacing:.14em;color:#E9C46A}\n.uv-bt{font-weight:800;font-size:15px;line-height:1.35;word-break:break-word}\n.uv-bs,.uv-bb{font-size:11.5px;line-height:1.3;color:#F7E3A3}.uv-bb{color:#fff;opacity:.85}\n.uv-don{margin-top:12px}.uv-don summary{cursor:pointer;font-weight:800;color:#1F2E5C;min-height:40px;display:flex;align-items:center}\n.uv-mine{list-style:none;margin:8px 0;padding:0}\n.uv-mine li{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 0;border-bottom:1px dashed #E7E2F2}\n.uv-mine small{display:block;color:#5c5670;font-size:12px}\n@media (prefers-reduced-motion:no-preference){.uv-st.on{animation:uvPop .4s ease-out}}\n@keyframes uvPop{0%{transform:scale(.6)}100%{transform:scale(1)}}\n";
