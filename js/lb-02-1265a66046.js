
// ===== サーバーで紹介を届ける（Firebase） =====
// 紹介した人・された人の両方の端末に、つながった相手のChannelを届ける。
// しくみ：
//  ・Firebase に匿名でログインする（名前やメールは使わない）。
//  ・自分の myId を ids/{myId} に登録する（この端末のログインと、秘密の合言葉 k を結びつける。だれも読めない）。
//  ・紹介でつながった相手（KEY_FRIEND）ごとに、相手の受け箱 ids/{相手のid}/inbox/{myId} に、
//    自分の「いまのChannel」（s,c,f,ch）と呼び名 by を書く。Channelが変わったら書き直す。
//  ・自分の受け箱 ids/{myId}/inbox を見張り、届いたら receiveFriend() に渡す。初めての相手なら「つながりました」と知らせる。
//  ・友だちの友だち：受け箱に書くとき、自分の友だちの呼び名とidも添える（fr）。受け取った側は「〇〇さんの友だち：△△さん」を候補に出し、
//    「つながる」で相手の ids/{相手}/req/{自分} に申請を書く。相手がOKすると、相手から自分の受け箱に書かれて友だちになる。
//    申請は共通の友だちがいるときだけ書ける（ルールで確かめる）。紹介リンクには招待の印 iv を入れ、印のない人は受け箱に書けない。
// 預かるもの：ランダムな記号（myId）・呼び名・Channelの種。本名・メール・位置は預からない。
// サーバーにつながらないときは何もしない（ゲームはこれまでどおり端末の中だけで動く）。
// Firebase の「ウェブアプリの設定」（公開してよい値。アナリティクスは使わない）
const FB_CONFIG={ apiKey:'AIzaSyAIRsa8yqxJAQymZYMShzFxGCjOhidhMTs', authDomain:'lifebook-dcae9.firebaseapp.com', projectId:'lifebook-dcae9', storageBucket:'lifebook-dcae9.firebasestorage.app', messagingSenderId:'707474989249', appId:'1:707474989249:web:d44ee7d10b4a658fd73440' };
const FB_VER='10.14.1';
const KEY_MYIDK='hitotsu.myidk', KEY_FBREG='hitotsu.fbreg', KEY_FBPUSH='hitotsu.fbpush', KEY_FBIV='hitotsu.fbiv';
const KEY_FOF='hitotsu.fof', KEY_FOFASK='hitotsu.fofAsk', KEY_FOFNO='hitotsu.fofNo', KEY_REQSEEN='hitotsu.reqSeen';
let FB_REQS=[];
let FB=null, _fbBusy=false, _fbAgain=false;
function fbKey(){ let k=store.get(KEY_MYIDK,''); if(!k){ const a=new Uint8Array(16); (window.crypto||{}).getRandomValues?crypto.getRandomValues(a):a.forEach((_,i)=>a[i]=Math.random()*256|0); k=[...a].map(x=>x.toString(16).padStart(2,'0')).join(''); store.set(KEY_MYIDK,k); } return k; }
function fbHeroSig(h,by){ return h?[h.s,h.c||'',h.f||'',h.ch||'',by||''].join('|'):''; }
// 招待の印：合言葉 k から作る（端末を引き継いでも同じになる。k そのものは分からない）
function fbIv(){ return store.get(KEY_FBIV,''); }
async function fbMakeIv(){ try{ const k=fbKey(), want=store.get(KEY_FBIV+'.k',''); if(fbIv()&&want===k.slice(0,6)) return fbIv();
  const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(k+'|lifebook-iv')); const iv=[...new Uint8Array(b)].slice(0,12).map(x=>x.toString(16).padStart(2,'0')).join('');
  store.set(KEY_FBIV,iv); store.set(KEY_FBIV+'.k',k.slice(0,6)); return iv; }catch(e){ return ''; } }
function fbFriends(){ return store.get(KEY_FRIEND,[]).filter(f=>f&&f.id); }
function fbFrList(except){ const out=fbFriends().filter(f=>f.id!==except).slice(0,19).map(f=>({ i:String(f.id), b:String(f.by||'').slice(0,20) }));
  // うちのペットも、友だちに知らせる（ペットのつながりの木に出る）。i が「~pet」の行は、人ではない
  try{ const p=typeof mpGet==='function'&&mpGet(); if(p&&p.breed&&p.name) out.push({ i:'~pet', b:String(p.name).slice(0,20), p:String(p.breed).slice(0,40), k:String(p.kind||''), a:Math.floor(Math.min(mpAge(p),p.life||99)), g:mpGone(p)?1:0, l:typeof pmCounts==='function'?pmCounts(p).l:0, f:typeof pmCounts==='function'?pmCounts(p).f:0, o:typeof pmCounts==='function'?(pmCounts(p).o||0):0, bd:+p.at||0, w:typeof pgFxStr==='function'?pgFxStr(p):'', cl:typeof pgClStr==='function'?pgClStr(p.cl):'', sh:typeof pgShSlots==='function'?pgShSlots(p).sh:'', sk:typeof pgShSlots==='function'?pgShSlots(p).sk:'' }); }catch(e){}
  try{ const R=window.lbVehicles&&lbVehicles.rented(); const r=R&&R[0]; if(r&&r.cat!=='ufo') out.push({ i:'~ride', b:String(r.name||'').slice(0,20), p:String(r.cat+'|'+r.type).slice(0,40), a:+r.col||0 }); }catch(e){}
  while(out.length>20){ let k=-1; for(let j=out.length-1;j>=0;j--) if(String(out[j].i)[0]!=='~'){ k=j; break; } if(k<0) break; out.splice(k,1); } // ルールは20行まで（2026-11-22 乗り物の行を足した）
  return out; }
// つながり具合：FB_ST = 'off'（まだ）/'try'（つなぎ中）/'ok'/'ng'。FB_ERR = うまくいかなかった理由。失敗したら、時間をおいて自動でやり直す
let FB_ST='off', FB_ERR='', _fbTry=0, _fbBusyStart=false, _fbHooks=false;
async function fbStart(){
  if(!FB_CONFIG||FB||_fbBusyStart||!/^https?:$/.test(location.protocol)) return; _fbBusyStart=true; FB_ST='try'; _fbTry++;
  if(!_fbHooks){ _fbHooks=true; window.addEventListener('online',()=>{ if(!FB) fbStart(); }); document.addEventListener('visibilitychange',()=>{ if(!document.hidden&&!FB) fbStart(); }); }
  let step='load';
  try{
    const base='https://www.gstatic.com/firebasejs/'+FB_VER+'/';
    const TO=(p,ms)=>Promise.race([p,new Promise((_,rj)=>setTimeout(()=>rj({ code:'timeout' }),ms))]); // v177.3：どこかで止まったままにならないように
    const [A,U,D,AC]=await TO(Promise.all([import(base+'firebase-app.js'),import(base+'firebase-auth.js'),import(base+'firebase-firestore.js'),import(base+'firebase-app-check.js').catch(()=>null)]),25000);
    // v178.139 App Check（本物の LIFE BOOK からの通信かを reCAPTCHA で確かめる。今は見張るだけ。失敗してもゲームは止めない）
    const LB_APPCHECK_KEY='6LeVYCwuAAAAAAAjpk41W58JkN2YdwKCsOS6svIs';
    const acOn=app=>{ try{ if(AC&&LB_APPCHECK_KEY&&!window.FB_EMU&&!app.__lbac){ app.__lbac=1; AC.initializeAppCheck(app,{ provider:new AC.ReCaptchaEnterpriseProvider(LB_APPCHECK_KEY), isTokenAutoRefreshEnabled:false }); } }catch(_){} return app; };
    // v177.5：Safari などで、ふつうのログイン（端末の保存場所 IndexedDB ＋ ログイン用の小窓）が止まったままになることがある。
    //  その時は、保存場所を localStorage にした「予備のログイン」に切りかえる。一度切りかえた端末は、次から最初から予備を使う。
    const LSK='lb.fbAuthLS'; let useLS=false; try{ useLS=localStorage.getItem(LSK)==='1'; }catch(_){}
    const getApp=n=>(A.getApps&&A.getApps().find(a=>a.name===n))||acOn(A.initializeApp(FB_CONFIG,n));
    const lsAuth=()=>{ const a2=getApp('lifebook-ls'); let au; try{ au=U.initializeAuth(a2,{ persistence:[U.browserLocalPersistence,U.inMemoryPersistence] }); }catch(_){ au=U.getAuth(a2); } return { au, db2:D.getFirestore(a2) }; };
    const signIn=async(au,ms)=>{ try{ if(au.authStateReady) await TO(au.authStateReady(),ms); }catch(_){}
      return au.currentUser?{ user:au.currentUser }:await TO(U.signInAnonymously(au),ms); };
    let auth, db, cred;
    if(window.FB_EMU) useLS=false;
    step='auth';
    if(!useLS){ const app=getApp('lifebook'); auth=U.getAuth(app); db=D.getFirestore(app);
      if(window.FB_EMU){ U.connectAuthEmulator(auth,'http://127.0.0.1:'+FB_EMU.auth,{ disableWarnings:true }); D.connectFirestoreEmulator(db,'127.0.0.1',FB_EMU.fs); }
      try{ cred=await signIn(auth,12000); }catch(e1){ if(window.FB_EMU) throw e1; try{ console.warn('[fbsync] ログインが止まったので、予備のログインにします',e1&&(e1.code||e1.message)); }catch(_){} useLS=true; } }
    if(useLS){ step='auth2'; const r=lsAuth(); auth=r.au; db=r.db2; cred=await signIn(auth,20000); try{ localStorage.setItem(LSK,'1'); }catch(_){} }
    step='auth';
    FB={ U, D, auth, db, uid:cred.user.uid, seenOnce:false };
    step='register'; await TO(fbMakeIv(),20000); await TO(fbRegister(),20000); step='listen'; FB_ST='ok'; FB_ERR=''; fbListen(); fbListenReq(); try{ fbDlgRefresh(); }catch(_){} await fbPush();
    setInterval(()=>fbPush(),60000);
    document.addEventListener('visibilitychange',()=>{ if(!document.hidden) fbPush(); });
  }catch(e){ const code=(e&&(e.code||e.message))||String(e);
    if(step==='listen'&&FB){ try{ console.warn('[fbsync]',code); }catch(_){} }
    else { FB=null; FB_ST='ng'; FB_ERR=step+':'+code; try{ console.warn('[fbsync] サーバーにつながりませんでした',FB_ERR); }catch(_){} setTimeout(()=>{ if(!FB) fbStart(); },Math.min(120000,5000*Math.pow(2,Math.min(5,_fbTry-1)))); } }
  finally{ _fbBusyStart=false; try{ if(typeof fbDlgRefresh==='function') fbDlgRefresh(); }catch(_){} }
}
// 画面に出す、つながり具合のひとこと
function fbStatusHTML(){ if(!/^https?:$/.test(location.protocol)) return '';
  const t=FB_ST==='ok'?'<span class="fbs-ok">● サーバーにつながっています</span>':FB_ST==='ng'?`<span class="fbs-ng">● サーバーにつながっていません</span><button class="linkish" type="button" id="fbRetry">もう一度つなぐ</button><small class="fbs-why">（${esc(fbWhy(FB_ERR))}）</small>`:'<span class="fbs-try">● サーバーにつないでいます…</span>';
  return `<p class="fbs" role="status">${t}</p>`; }
function fbWhy(e){ e=String(e||''); if(/load/.test(e)) return '通信が不安定か、ブラウザが読み込みを止めています'; if(/auth/.test(e)) return 'ログインできませんでした。プライベートモードや、アプリの中のブラウザでは つながらないことがあります'; if(/register.*permission/.test(e)) return 'この端末の合言葉が、ほかの端末と合っていません'; if(/network|unavailable/.test(e)) return '通信が不安定です'; return e.slice(0,60); }
// 自分の myId に、この端末のログインを結びつける（1回だけ）
async function fbRegister(){ const id=myId(), iv=fbIv(), tag=id+'|'+FB.uid+'|'+iv, reg=store.get(KEY_FBREG,'');
  if(reg===tag) return;
  const { doc, setDoc, arrayUnion }=FB.D; const data={ k:fbKey(), uids:arrayUnion(FB.uid) }; if(iv) data.iv=iv;
  await setDoc(doc(FB.db,'ids',id),data,{ merge:true });
  store.set(KEY_FBREG,tag); }
// つながっている相手の受け箱に、自分のChannelを書く（変わったときだけ）
async function fbPush(){ if(!FB) return; if(_fbBusy){ _fbAgain=true; return; } _fbBusy=true;
  try{ const h=myHero(); if(!h) return; const me=myId();
    for(const f of fbFriends()){ if(f.id===me) continue; await fbPushOne(f,h); }
    fbSweep();
  }finally{ _fbBusy=false; if(_fbAgain){ _fbAgain=false; setTimeout(fbPush,500); } } }
// ひとりの相手の受け箱に書く。書けたら true
async function fbPushOne(f,h){ h=h||myHero(); if(!FB||!h||!f||!f.id) return false; const me=myId(), by=store.get(KEY_ME,'')||'';
  // t には「つながった日」（出会いの日の起点）を入れる。ルールを変えずに相手へ届けるため、g ではなく t を使う。
  const g=f.a0||f.got||Date.now(), fr=fbFrList(f.id), sig=fbHeroSig(h,by)+'#'+fr.map(x=>x.i+':'+x.b+(x.p?':'+x.p+':'+x.a+':'+x.g+':'+(x.l||0)+':'+(x.f||0)+':'+(x.o||0)+':'+(x.bd||0)+':'+(x.w||'')+':'+(x.cl||'')+':'+(x.sh||'')+':'+(x.sk||''):'')).join(',')+'#g'+g, done=store.get(KEY_FBPUSH,{});
  if(done[f.id]===sig) return true;
  const data={ from:me, by:String(by).slice(0,20), s:h.s, c:h.c||null, f:h.f||null, ch:h.ch||null, t:g, fr };
  if(f.iv) data.iv=String(f.iv);
  try{ await FB.D.setDoc(FB.D.doc(FB.db,'ids',String(f.id),'inbox',me),data);
    const d2=store.get(KEY_FBPUSH,{}); d2[f.id]=sig; store.set(KEY_FBPUSH,d2); if(typeof frReplyDone==='function') try{ frReplyDone(f.id); }catch(_){} return true;
  }catch(e){ return false; /* 相手がまだサーバーに来ていない等。次の機会にもう一度 */ } }
// サーバーで届けた相手は「〇〇さんに知らせる」の枠から外す
function fbSweep(){ if(typeof frReplies!=='function'||typeof frReplyDone!=='function') return; const done=store.get(KEY_FBPUSH,{}); let n=0;
  for(const x of frReplies()) if(done[x.id]){ frReplyDone(x.id); n++; } if(n&&typeof render==='function'&&!document.getElementById('mtOv')) try{ const d=document.getElementById('frDlg'); if(!d||d.hidden) render(); }catch(_){} }
// サーバーにつながっているか（画面の文を変えたいとき用）
function fbOnline(){ return !!(FB&&FB.uid); }
// v177.7：つながるまで少し待つ（つながったら true）
async function fbWaitOn(ms){ if(fbOnline()) return true; try{ fbStart(); }catch(_){} const t0=Date.now(); while(Date.now()-t0<(ms||10000)){ await new Promise(r=>setTimeout(r,400)); if(fbOnline()) return true; } return false; }
// 自分の受け箱を見張る
let _fbLi={ id:'', u:null }; function fbListen(){ const { collection, onSnapshot }=FB.D; const _me=myId(); if(_fbLi.u&&_fbLi.id===_me) return; /* v178.13x C：もう見張っていたら、2つ目は作らない */ try{ if(_fbLi.u) _fbLi.u(); }catch(_){} _fbLi.id=_me;
  _fbLi.u=onSnapshot(collection(FB.db,'ids',_me,'inbox'),snap=>{
    const fresh=[]; let changed=false;
    const fof=store.get(KEY_FOF,{}); let fofCh=false, asked=store.get(KEY_FOFASK,[]); const accepted=[];
    snap.docChanges().forEach(ch=>{ if(ch.type==='removed') return; const d=ch.doc.data();
      if(typeof d.s!=='number'||!d.from) return;
      const o={ id:String(d.from), by:d.by||'', s:d.s, c:d.c||null, f:d.f||null, ch:d.ch||null, t:d.t||Date.now(), g:(typeof d.t==='number'?d.t:undefined) };
      if(Array.isArray(d.fr)){ const pt=d.fr.find(x=>x&&x.i==='~pet'), rd=d.fr.find(x=>x&&x.i==='~ride'); fof[o.id]={ by:o.by, fr:d.fr.filter(x=>x&&x.i&&String(x.i)[0]!=='~').slice(0,20).map(x=>({ i:String(x.i), b:String(x.b||'').slice(0,20) })) };
        if(pt&&pt.p) fof[o.id].pet={ b:String(pt.b||'').slice(0,20), p:String(pt.p).slice(0,40), k:String(pt.k||''), a:+pt.a||0, g:pt.g?1:0, l:Math.max(0,Math.min(99999,+pt.l||0)), f:Math.max(0,Math.min(99999,+pt.f||0)), o:Math.max(0,Math.min(99999,+pt.o||0)), bd:Math.max(0,+pt.bd||0), w:String(pt.w||'').slice(0,120), cl:String(pt.cl||'').slice(0,12), sh:String(pt.sh||'').slice(0,12), sk:String(pt.sk||'').slice(0,12) }; if(rd&&rd.p) fof[o.id].ride={ n:String(rd.b||'').slice(0,20), p:String(rd.p).slice(0,40), c:Math.max(0,Math.min(9,+rd.a||0)) }; fofCh=true; }
      const old=store.get(KEY_FRIEND,[]).find(x=>x.id===o.id); const _dupN=!old&&frSameName(o); /* v178.138 同じ人の2つ目の番号 */
      if(old&&old.s===o.s&&(old.c||null)===o.c&&(old.by||'')===o.by&&(o.g==null||old.g===o.g)) return; // 変わりなし
      const r=receiveFriend(o); if(r==='self') return; changed=true;
      if(typeof frReplyDone==='function') try{ frReplyDone(o.id); }catch(_){}
      if(r==='ok'){ if(asked.includes(o.id)){ accepted.push(o); asked=asked.filter(x=>x!==o.id); store.set(KEY_FOFASK,asked); } else if(!_dupN&&!frAnnounced(o.id)) fresh.push(Object.assign({},o,{ re:1, sv:1 })); }
    });
    if(fofCh){ store.set(KEY_FOF,fof); fbDlgRefresh(); }
    if(!changed) return;
    try{ _fhCache=null; }catch(_){}
    fbPush(); // 新しい相手に、こちらのChannelも届ける
    accepted.concat(fresh).forEach(x=>frAnnounce(x.id));
    if(accepted.length){ const o=accepted[accepted.length-1]; alertFriend(`${o.by||'友だち'}さんが受けてくれました。${o.by||'友だち'}さんと、つながりました！ 二人の Channel は、人生のどこかで出会います。`); }
    else if(fresh.length){ const o=fresh[fresh.length-1]; afterFriend(o,'ok'); }
    else { try{ if(typeof load==='function'&&typeof st!=='undefined'&&st) load(); if(typeof render==='function') render(); }catch(_){} }
  },e=>{ _fbLi.u=null; try{ console.warn('[fbsync] 受け箱を読めませんでした',e&&e.code||e); }catch(_){} }); }
// v178.138（MITSUさん 2026-11-22「同じ人が、友だちにつながりました、って出ます」）：
// 同じ人が別の端末・ログインで番号が変わると、新しい番号から届いて「つながりました」がもう一度出ていた → 同じ名前の友だちがいれば出さない。1つの番号につき知らせは1回だけ。
function frNm(x){ return String(x||'').replace(/\s+/g,'').replace(/さん$/,'').toLowerCase(); }
function frSameName(o){ const n=frNm(o&&o.by); if(!n) return false; return store.get(KEY_FRIEND,[]).some(f=>f&&f.id!==o.id&&frNm(f.by)===n); }
function frAnnounced(id){ return (store.get('hitotsu.frAnn',[])||[]).includes(id); }
function frAnnounce(id){ const a=store.get('hitotsu.frAnn',[])||[]; if(!a.includes(id)) store.set('hitotsu.frAnn',a.concat([id]).slice(-500)); }
// ===== 友だちの友だち =====
// 届いている申請を見張る
let _fbLr={ id:'', u:null }; function fbListenReq(){ const { collection, onSnapshot }=FB.D; const _me=myId(); if(_fbLr.u&&_fbLr.id===_me) return; try{ if(_fbLr.u) _fbLr.u(); }catch(_){} _fbLr.id=_me;
  _fbLr.u=onSnapshot(collection(FB.db,'ids',_me,'req'),snap=>{
    const fr=new Set(fbFriends().map(f=>f.id)); FB_REQS=[];
    snap.forEach(d=>{ const x=d.data(); if(!x||!x.from||typeof x.s!=='number') return; if(fr.has(String(x.from))){ fbDelReq(String(x.from)); return; } FB_REQS.push(Object.assign({},x,{ from:String(x.from) })); }); try{ if(typeof frqAlMerge==='function') FB_REQS=frqAlMerge(FB_REQS); }catch(_){}
    // v178.26（MITSUさん）：こちらも「つながる」を押していた人から申請が来た＝ふたりとも押した → そのまま、つながる（「申しこみました」も消える）
    const askd=new Set(store.get(KEY_FOFASK,[]).concat(store.get('fof.askq',[]))), both=FB_REQS.filter(x=>askd.has(x.from));
    if(both.length){ FB_REQS=FB_REQS.filter(x=>!askd.has(x.from)); fbMutual(both); }
    const seen=store.get(KEY_REQSEEN,[]), nu=FB_REQS.filter(x=>!seen.includes(x.from+'|'+x.t));
    if(nu.length){ store.set(KEY_REQSEEN,seen.concat(nu.map(x=>x.from+'|'+x.t)).slice(-100)); const x=nu[nu.length-1];
      alertFriend(`${x.by||'だれか'}さん（${fbViaName(x.via)}さんの友だち）から、「つながりたい」と届きました。下で「つながる」を押すと、つながります。`); }
    else fbDlgRefresh();
  },e=>{ _fbLr.u=null; try{ console.warn('[fbsync] 申請を読めませんでした',e&&e.code||e); }catch(_){} }); }
let _fbMu=false;
async function fbMutual(L){ if(_fbMu) return; _fbMu=true; const done=[]; try{ for(const x of L){ let ok=false; const keep=FB_REQS; FB_REQS=FB_REQS.concat([x]); try{ ok=await fbAccept(x.from); }catch(e){} if(!ok) FB_REQS=keep;
      if(ok){ done.push(x); store.set(KEY_FOFASK,store.get(KEY_FOFASK,[]).filter(i=>i!==x.from)); store.set('fof.askq',store.get('fof.askq',[]).filter(i=>i!==x.from)); } } }finally{ _fbMu=false; }
  done.forEach(x=>frAnnounce(x.from)); if(done.length){ const x=done[done.length-1]; try{ alertFriend(`${x.by||'友だち'}さんも「つながる」を押していました。${x.by||'友だち'}さんと、つながりました！`); }catch(_){ try{ fbDlgRefresh(); }catch(__){} } } }
function fbViaName(id){ const f=fbFriends().find(x=>x.id===id); return (f&&f.by)||'友だち'; }
async function fbDelReq(from){ try{ await FB.D.deleteDoc(FB.D.doc(FB.db,'ids',myId(),'req',from)); }catch(e){} }
// 申請の数（ホームのバッジ用）
function fbFofCount(){ return FB_REQS.length; }
// 候補：友だちの友だちのうち、まだつながっていない人
function fbCandidates(){ const me=myId(), fr=fbFriends(), mine=new Set(fr.map(f=>f.id)), no=new Set(store.get(KEY_FOFNO,[])), fof=store.get(KEY_FOF,{}), reqs=new Set(FB_REQS.map(x=>x.from)), out={};
  for(const f of fr){ const e=fof[f.id]; if(!e) continue; for(const x of e.fr){ if(x.i===me||mine.has(x.i)||no.has(x.i)||reqs.has(x.i)) continue;
    const c=out[x.i]||(out[x.i]={ id:x.i, by:x.b, via:[] }); if(!c.by&&x.b) c.by=x.b; c.via.push({ id:f.id, by:f.by||'友だち' }); } }
  // v178.19：同じ人が別の端末・別の番号でも出てくることがある。もう友だちの人と同じ名前の人は出さない／同じ名前は1人にまとめる（MITSUさんOK）
  const nm=x=>String(x||'').replace(/\s+/g,'').replace(/さん$/,'').toLowerCase(); const frN=new Set(fr.map(f=>nm(f.by)).filter(Boolean)); const seenN={};
  const L=[]; for(const c of Object.values(out)){ const n=nm(c.by); if(n&&frN.has(n)) continue; if(n&&seenN[n]){ const a=seenN[n]; c.via.forEach(v=>{ if(!a.via.some(w=>w.id===v.id)) a.via.push(v); }); a.alt=(a.alt||[]).concat([c.id]); continue; } if(n) seenN[n]=c; L.push(c); }
  return L.slice(0,30); }
// 「つながる」を押した：相手に申請を書く
async function fbAsk(id){ if(FB&&FB_REQS.some(r=>r.from===id)){ try{ return await fbAccept(id); }catch(e){ return false; } } const c=fbCandidates().find(x=>x.id===id), h=myHero(); if(!FB||!c||!h) return false; const me=myId();
  for(const v of c.via){ try{ await FB.D.setDoc(FB.D.doc(FB.db,'ids',id,'req',me),{ from:me, by:String(store.get(KEY_ME,'')||'').slice(0,20), via:v.id, s:h.s, c:h.c||null, f:h.f||null, ch:h.ch||null, t:Date.now() });
    const a=store.get(KEY_FOFASK,[]); if(!a.includes(id)) store.set(KEY_FOFASK,a.concat([id]).slice(-50)); return true; }catch(e){ FB_LASTERR=(e&&e.code)||String(e).slice(0,40); try{ console.warn('[fbsync] つながりたいを送れませんでした',e); }catch(_){} } }
  return false; }
let FB_LASTERR='', _fofMsg=null;
// v177.7：つながっていない時に押した「つながる」は、ためておいて、つながったら自動で送る
function fofQueue(id){ const q=store.get('fof.askq',[]); if(!q.includes(id)) store.set('fof.askq',q.concat([id]).slice(-30)); try{ fbStart(); }catch(_){} }
let _fofFl=false;
setInterval(async()=>{ if(_fofFl||!fbOnline()) return; const q=store.get('fof.askq',[]); if(!q.length) return; _fofFl=true;
  try{ for(const id of q){ const asked=store.get(KEY_FOFASK,[]); let ok=asked.includes(id); if(!ok){ try{ ok=await fbAsk(id); }catch(_){ ok=false; } }
      if(ok||/permission/.test(FB_LASTERR)||!fbCandidates().some(x=>x.id===id)){ store.set('fof.askq',store.get('fof.askq',[]).filter(x=>x!==id)); if(ok){ const c=null; try{ if(typeof pgToast==='function') pgToast('「つながりたい」を送りました💌'); }catch(_){} } }
      else break; }
    fbDlgRefresh(); }finally{ _fofFl=false; } },8000);
// 申請に OK した：相手を友だちに入れて、相手の受け箱に書き、申請を消す
async function fbAccept(from){ const x=FB_REQS.find(r=>r.from===from); if(!FB||!x) return false;
  const o={ id:from, by:x.by||'', s:x.s, c:x.c||null, f:x.f||null, ch:x.ch||null, t:x.t||Date.now() };
  const r=receiveFriend(o); if(r==='self') return false; try{ _fhCache=null; }catch(_){}
  const ok=await fbPushOne(fbFriends().find(f=>f.id===from)||o); if(ok){ await fbDelReq(from); FB_REQS=FB_REQS.filter(r=>r.from!==from); fbPush(); }
  return ok; }
async function fbDecline(from){ const n=store.get(KEY_FOFNO,[]); if(!n.includes(from)) store.set(KEY_FOFNO,n.concat([from]).slice(-200)); await fbDelReq(from); FB_REQS=FB_REQS.filter(r=>r.from!==from); fbDlgRefresh(); }
// 紹介の窓に足す欄
// もうつながった「友だちの友だち」（候補から、友だちに移った人）
function fbFofJoined(){ const me=myId(), fr=fbFriends(), mine=new Map(fr.map(f=>[f.id,f])), fof=store.get(KEY_FOF,{}), out={};
  for(const f of fr){ const e=fof[f.id]; if(!e) continue; for(const x of e.fr){ if(x.i===me||!mine.has(x.i)) continue; const c=out[x.i]||(out[x.i]={ id:x.i, by:(mine.get(x.i).by||x.b), via:[] }); c.via.push(f.by||'友だち'); } }
  return Object.values(out).slice(0,30); }
function fbFofHTML(){ const on=fbOnline(); const reqs=on?FB_REQS:[], cands=fbCandidates(), asked=store.get(KEY_FOFASK,[]), can=!!myHero()&&on, joined=fbFofJoined(); if(!fbFriends().length) return '';
  let h='<div class="fof">';
  if(!on) h+='<p class="tiny muted">いま、サーバーにつないでいます。「つながる」を押しておくと、つながった時に自動で申し込みます。</p>';
  if(reqs.length) h+=`<h3 class="fof-h fof-h-in">💌 あなたに「つながりたい」が届いています</h3><p class="tiny muted">「つながる」を押すと、すぐにつながります。</p><ul class="fof-l">${reqs.map(x=>`<li><span class="fof-n"><b>${esc(x.by||'だれか')}さん</b><small>${esc(fbViaName(x.via))}さんの友だち</small></span><span class="fof-b"><button type="button" class="fof-ok" data-acc="${esc(x.from)}">つながる</button><button type="button" class="fof-no" data-dec="${esc(x.from)}">今はしない</button></span></li>${fofRes(x.from)}`).join('')}</ul>`;
  if(cands.length) h+=`<h3 class="fof-h">友だちの友だち</h3><p class="tiny muted">共通の友だちがいる人だけが出ます。「つながる」を押すと、相手に「つながりたい」が届きます。<b>相手がOKを押すと、つながります。</b></p><ul class="fof-l">${cands.map(c=>{ const v=c.via.map(x=>esc(x.by)+'さん').join('、');
      return `<li><span class="fof-n"><small>${v}の友だち</small><b>${esc(c.by||'友だち')}さん</b></span><span class="fof-b">${asked.includes(c.id)?'<span class="fof-wait">申し込みました<small>相手がOKすると、つながります</small></span>':store.get('fof.askq',[]).includes(c.id)?'<span class="fof-wait">申し込み予定<small>サーバーにつながったら、自動で申し込みます</small></span>':`<button type="button" class="fof-ok" data-ask="${esc(c.id)}"${myHero()?'':' disabled'}>つながる</button>`}</span></li>${fofRes(c.id)}`; }).join('')}</ul>${myHero()?'':'<p class="tiny muted">Channel が生まれると、「つながりたい」を送れます。</p>'}`;
  if(!cands.length&&!reqs.length) h+=`<h3 class="fof-h">友だちの友だち</h3><p class="tiny muted">${joined.length?'いまは、新しい「友だちの友だち」はいません。':'いまは、まだ「友だちの友だち」はいません。友だちが、ほかの人ともつながると、ここに出ます。'}</p>`;
  h+='<p class="fof-note">つながっても、メッセージのやり取りは出来ません。</p>';
  // v178.21：いま動いている版がわかるように（小さく）
  if(typeof LB_VER!=='undefined') h+=`<p class="tiny muted" style="text-align:right;margin:6px 0 0;font-size:11px">LIFE BOOK ${esc(LB_VER)}</p>`;
  return h+'</div>'; }
function fofRes(id){ const m=_fofMsg; if(!m||m.id!==id||Date.now()-m.at>120000) return ''; return `<li class="fof-res ${m.ok?'is-ok':'is-ng'}" role="status">${esc(m.t)}</li>`; }
function fofShow(id,t,ok){ _fofMsg={ id, t, ok, at:Date.now() }; fbDlgRefresh(); setTimeout(()=>{ const e=document.querySelector('.fof-res'); if(e) try{ e.scrollIntoView({ block:'nearest', behavior:'smooth' }); }catch(_){} },80); }
function fbDlgRefresh(msg){ const d=document.getElementById('frDlg'); if(!d||d.hidden) return; const m=msg||(($('#frMsg')||{}).textContent||''); try{ openFriend(m); }catch(_){} }
(function(){ if(!document.getElementById('fofCss')){ const st=document.createElement('style'); st.id='fofCss'; st.textContent=`.fof{margin-top:14px;padding-top:12px;border-top:2px dashed #F6C9D4;text-align:left}.fof-h{font-size:15px;margin:8px 0 6px;color:#C2476B}.fof-h-in{background:#FFE3EC;border-radius:12px;padding:8px 10px}.fof-b .fof-wait{display:flex;flex-direction:column;align-items:flex-end;font-size:12.5px;color:#C2476B;font-weight:700;text-align:right}.fof-b .fof-wait small{font-weight:400;color:#8A6B76;font-size:11px}.fof-l li.fof-res{display:block;font-size:13.5px;line-height:1.6;margin:-2px 0 8px;animation:frPop .3s ease-out}.fof-l li.fof-res.is-ok{background:#E9F7EC;color:#2E7D46;border:1.5px solid #A9DDB6}.fof-l li.fof-res.is-ng{background:#FFF0F0;color:#B23B3B;border:1.5px solid #F2B8B8}.fof-l{list-style:none;margin:0;padding:0}.fof-l li{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;margin:6px 0;border-radius:14px;background:#FFF1F5}.fof-n{display:flex;flex-direction:column;min-width:0}.fof-n small{font-size:11px;color:#8a6f78}.fof-b{display:flex;gap:6px;flex-shrink:0}.fof-ok{border:0;border-radius:999px;padding:8px 14px;background:#FF7E9A;color:#fff;font-weight:700;cursor:pointer}.fof-ok:disabled{opacity:.5;cursor:default}.fof-no{border:1.5px solid #F2B8C6;border-radius:999px;padding:7px 10px;background:#fff;color:#a35a70;cursor:pointer}.fof-wait{font-size:12px;color:#8a6f78}.fof-note{font-size:12px;color:#8a6f78;background:#FFF8E6;border-radius:12px;padding:8px 10px;margin:10px 0 0}`; document.head.appendChild(st); } })();
(function(){ const _dh=friendDialogHTML; friendDialogHTML=function(){ let h=_dh.apply(this,arguments); const add=fbFofHTML(); if(!add) return h; const i=h.lastIndexOf('</div>'); h=i<0?h+add:h.slice(0,i)+add+h.slice(i);
  // 目立つボタン：上のほうに置いて、押すと「友だちの友だち」の場所へ
  const n=fbCandidates().length, rq=fbOnline()?FB_REQS.length:0;
  const btn=`<button type="button" class="fof-go" data-fofgo="1"><span class="fof-go-i" aria-hidden="true">👥</span><span class="fof-go-t">友だちの友だち<small>${rq?`「つながりたい」が ${rq}件 届いています`:n?`つながれる人が ${n}人 います`:'共通の友だちがいる人と、つながれます'}</small></span>${rq?`<b class="fof-go-n">${rq}</b>`:n?`<b class="fof-go-n">${n}</b>`:''}</button>`;
  const j=h.indexOf('<div class="frd-name">'); return j<0?h:h.slice(0,j)+btn+h.slice(j); }; })();
document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-fofgo]'); if(!b) return; const t=document.querySelector('#frDlg .fof'); if(t) try{ t.scrollIntoView({ block:'start', behavior:'smooth' }); t.classList.remove('fof-flash'); void t.offsetWidth; t.classList.add('fof-flash'); }catch(_){} });
document.head.insertAdjacentHTML('beforeend',`<style>
.fof-go{ display:flex; align-items:center; gap:10px; width:100%; margin:14px 0 16px; padding:12px 16px; border-radius:18px; border:2px solid #E86A88; background:linear-gradient(135deg,#FF9FB8,#FF7FA0); color:#fff; font:inherit; font-weight:800; font-size:17px; text-align:left; box-shadow:0 4px 0 #D85878; cursor:pointer; }
.fof-go:active{ transform:translateY(2px); box-shadow:0 2px 0 #D85878; } .fof-go:focus-visible{ outline:3px solid #C2476B; outline-offset:2px; }
.fof-go-i{ font-size:26px; } .fof-go-t{ flex:1; display:flex; flex-direction:column; line-height:1.3; } .fof-go-t small{ font-size:12.5px; font-weight:600; opacity:.95; }
.fof-go-n{ min-width:30px; height:30px; padding:0 8px; border-radius:999px; background:#fff; color:#E04A7A; display:flex; align-items:center; justify-content:center; font-size:15px; }
#frDlg .fof > .fof-h:not(.fof-h-in){ display:inline-block; background:#FF8FAA; color:#fff; border-radius:999px; padding:6px 16px; font-size:16px; box-shadow:0 3px 0 #D85878; }
.fof-flash{ animation:fofFlash 1.4s ease; border-radius:14px; } @keyframes fofFlash{ 0%{ background:#FFE3EC; } 100%{ background:transparent; } }
</style>`);
(function(){ const _bf=bindFriend; bindFriend=function(){ const r=_bf.apply(this,arguments); const d=document.getElementById('frDlg'); if(!d||d.hidden) return r;
  d.querySelectorAll('[data-ask]').forEach(b=>{ b.onclick=async()=>{ if(b.disabled) return; b.disabled=true; b.textContent='つないでいます…'; const id=b.dataset.ask; const c=fbCandidates().find(x=>x.id===id); FB_LASTERR=''; let ok=false;
    if(!(await fbWaitOn(8000))){ fofQueue(id); fofShow(id,`いまサーバーにつながるのを待っています。つながったら、自動で${(c&&c.by)||'相手'}さんに「つながりたい」を送ります。このまま閉じても大丈夫です。`,true); return; }
    b.textContent='送っています…'; try{ ok=await fbAsk(id); }catch(e){ FB_LASTERR=(e&&e.code)||''; }
    if(!ok&&!/permission/.test(FB_LASTERR)){ fofQueue(id); fofShow(id,`通信が不安定なので、つながったら自動で${(c&&c.by)||'相手'}さんに「つながりたい」を送ります。`,true); return; }
    fofShow(id, ok?`${(c&&c.by)||'相手'}さんに「つながりたい」を送りました！ ${(c&&c.by)||'相手'}さんがOKを押すと、つながります。つながったら、お知らせします。`:`送れませんでした。通信のよいところで、もう一度押してください。${FB_LASTERR?'（'+FB_LASTERR+'）':''}`, ok); }; });
  d.querySelectorAll('[data-acc]').forEach(b=>{ b.onclick=async()=>{ if(b.disabled) return; b.disabled=true; b.textContent='つないでいます…'; const id=b.dataset.acc; const x=FB_REQS.find(r=>r.from===id); let ok=false; try{ ok=await fbAccept(id); }catch(e){}
    if(ok) fbDlgRefresh(`${(x&&x.by)||'相手'}さんと、つながりました！ 二人の Channel は、人生のどこかで出会います。`); fofShow(id, ok?`${(x&&x.by)||'相手'}さんと、つながりました！`:'うまくつながれませんでした。通信のよいところで、もう一度押してください。', ok);
    if(ok){ setTimeout(()=>{ const m=document.getElementById('frMsg'); if(m) try{ m.scrollIntoView({ block:'center', behavior:'smooth' }); }catch(_){} },120); } }; });
  d.querySelectorAll('[data-dec]').forEach(b=>{ b.onclick=()=>fbDecline(b.dataset.dec); });
  return r; }; })();
// 紹介リンクに招待の印を入れる
(function(){ const _fc=friendCode; friendCode=function(){ const c=_fc.apply(this,arguments); const iv=fbIv(); if(!c||!iv) return c;
  try{ const o=JSON.parse(b64d(c.replace('LIFEFRIEND1.',''))); o.iv=iv; return 'LIFEFRIEND1.'+b64e(JSON.stringify(o)); }catch(e){ return c; } }; })();
fbMakeIv();
// 紹介を受け取ったら（リンク・コード・どちらでも）、すぐ相手に届ける
(function(){ const _af=afterFriend; afterFriend=function(o,r){ const x=_af(o,r); setTimeout(()=>fbPush(),400); return x; }; })();
(function(){ const _rf=receiveFriend; receiveFriend=function(o){ const r=_rf(o); if(r!=='self') setTimeout(()=>fbPush(),50); return r; }; })();
if(document.readyState==='complete') setTimeout(fbStart,800); else window.addEventListener('load',()=>setTimeout(fbStart,800));
// ===== v177.8：前に来た時より、友だち・友だちの友だちが増えていたら、お知らせ =====
// 'fr.seen' に、前に見た人の id をおぼえる。はじめての時は、いまの人をおぼえるだけ（お知らせなし）
let _frNew=null;
function frSeen(){ return store.get('fr.seen',null); }
function frNowIds(){ const fr=fbFriends().map(f=>String(f.id)); let fo=[]; try{ fo=fbCandidates().map(c=>String(c.id)); }catch(_){} return { fr, fo }; }
function frNewCalc(){ const s=frSeen(), n=frNowIds(); if(!s){ store.set('fr.seen',{ fr:n.fr, fo:n.fo }); return { fr:[], fo:[] }; }
  const a=new Set(s.fr||[]), b=new Set((s.fo||[]).concat(s.fr||[]));
  return { fr:fbFriends().filter(f=>!a.has(String(f.id))), fo:(()=>{ try{ return fbCandidates().filter(c=>!b.has(String(c.id))); }catch(_){ return []; } })() }; }
function frMarkSeen(){ const n=frNowIds(), s=frSeen()||{ fr:[], fo:[] }; store.set('fr.seen',{ fr:[...new Set((s.fr||[]).concat(n.fr))].slice(-400), fo:[...new Set((s.fo||[]).concat(n.fo))].slice(-400) }); }
function frNewHTML(){ const x=frNewCalc(); if(!x.fr.length&&!x.fo.length) return '';
  const nm=a=>a.slice(0,4).map(f=>esc(f.by||'友だち')+'さん').join('、')+(a.length>4?' ほか':'');
  return `<div class="frnew" role="status"><b class="frnew-t">🎉 前に来た時から、つながりが 増えました！</b>${x.fr.length?`<p>👥 新しい友だち：${x.fr.length}人（${nm(x.fr)}）</p>`:''}${x.fo.length?`<p>🌱 新しい「友だちの友だち」：${x.fo.length}人（${nm(x.fo)}）</p>`:''}<span class="frnew-b"><button type="button" class="frnew-go" data-frnew="go">見てみる</button><button type="button" class="frnew-x" data-frnew="x">とじる</button></span></div>`; }
function frNewPlace(){ try{ const app=document.getElementById('app'); if(!app||typeof page==='undefined'||page!=='home'||(typeof viewing!=='undefined'&&viewing)) return; if(app.querySelector('.frnew')) return;
  const h=frNewHTML(); if(!h) return; const home=app.querySelector('.home'); if(!home) return; const box=document.createElement('div'); box.innerHTML=h; home.prepend(box.firstElementChild); }catch(e){} }
(function(){ if(typeof render1!=='function') return; const _r=render1; render1=function(){ const r=_r.apply(this,arguments); frNewPlace(); return r; }; })();
setTimeout(frNewPlace,1500); setInterval(frNewPlace,30000);
document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-frnew]'); if(!b) return; const x=frNewCalc(); _frNew={ fr:new Set(x.fr.map(f=>String(f.id))), fo:new Set(x.fo.map(c=>String(c.id))) }; frMarkSeen();
  document.querySelectorAll('.frnew').forEach(el=>el.remove());
  if(b.dataset.frnew==='go'){ try{ openFriend(); setTimeout(()=>{ const t=document.querySelector('#frDlg .fof'); if(t&&x.fo.length) t.scrollIntoView({ block:'start', behavior:'smooth' }); },150); }catch(_){} } });
// 友だちの窓を開いたら「見た」ことにする。開いている間は、新しい人に NEW の印
(function(){ const _of=openFriend; openFriend=function(){ if(!_frNew){ const x=frNewCalc(); if(x.fr.length||x.fo.length){ _frNew={ fr:new Set(x.fr.map(f=>String(f.id))), fo:new Set(x.fo.map(c=>String(c.id))) }; frMarkSeen(); document.querySelectorAll('.frnew').forEach(el=>el.remove()); } }
  const r=_of.apply(this,arguments);
  try{ if(_frNew&&_frNew.fo.size) document.querySelectorAll('#frDlg [data-ask]').forEach(bt=>{ if(_frNew.fo.has(bt.dataset.ask)){ const li=bt.closest('li'); const n=li&&li.querySelector('.fof-n b'); if(n&&!n.querySelector('.frnew-tag')) n.insertAdjacentHTML('beforeend',' <i class="frnew-tag">NEW</i>'); } }); }catch(_){}
  return r; }; })();
document.head.insertAdjacentHTML('beforeend',`<style>
.frnew{ margin:10px 0; padding:12px 14px; border-radius:16px; background:linear-gradient(135deg,#FFF0F5,#FFF8E6); border:2px solid #FFB3C8; color:#5A3A48; }
.frnew-t{ display:block; color:#C2476B; font-size:15px; margin-bottom:4px; } .frnew p{ margin:2px 0; font-size:13.5px; line-height:1.5; }
.frnew-b{ display:flex; gap:8px; margin-top:8px; flex-wrap:wrap; } .frnew-go{ border:0; background:#FF8FAB; color:#fff; font:inherit; font-weight:700; border-radius:999px; padding:7px 16px; cursor:pointer; box-shadow:0 3px 0 #D85878; }
.frnew-x{ border:1px solid #F4C6D4; background:#fff; color:#8A4A60; font:inherit; border-radius:999px; padding:7px 14px; cursor:pointer; }
.frnew-tag{ font-style:normal; font-size:11px; font-weight:800; color:#fff; background:#FF5C8A; border-radius:999px; padding:1px 7px; margin-left:4px; vertical-align:middle; }
</style>`);
// ===== 運営用の数（管理者ページ用） =====
// 遊んだ人の数・生まれた国・寿命・迷う場面での判断を、Firebase の ev に「数えるためだけの記録」として送る。
// 送るもの：種類 t（o=その日にひらいた / b=生まれた / d=一生を終えた / v=迷う場面の判断）、国の記号 c と国名 n、
//          亡くなった年齢 a、場面の記号 q、判断 p（I=贈った .=見守った）、届いたか h、端末の匿名ログイン u、時刻 ts（サーバーの時刻）。
// 名前・呼び名・メールは送らない。サーバーにつながらないときは端末にためておき、つながったときに送る（最大60件）。
const KEY_STATQ='hitotsu.statq', KEY_STATO='hitotsu.stato', KEY_STATD='hitotsu.statd';
function stQ(o){ const q=store.get(KEY_STATQ,[]); q.push(o); store.set(KEY_STATQ,q.slice(-60)); setTimeout(stFlush,300); }
let _stBusy=false;
async function stFlush(){ if(!FB||!FB.uid||_stBusy) return; _stBusy=true;
  try{ const { collection, addDoc, serverTimestamp }=FB.D;
    for(let g=0; g<60; g++){ const q=store.get(KEY_STATQ,[]); if(!q.length) break;
      const o=Object.assign({},q[0],{ u:FB.uid, ts:serverTimestamp() }); delete o.n_try;
      try{ await addDoc(collection(FB.db,'ev'),o); }
      catch(e){ // 送れなかったら残して、次の機会にもう一度（20回だめなら捨てる）
        const q2=store.get(KEY_STATQ,[]); if(q2[0]){ q2[0].n_try=(q2[0].n_try||0)+1; if(q2[0].n_try>=20) q2.shift(); store.set(KEY_STATQ,q2); } break; }
      const q2=store.get(KEY_STATQ,[]); q2.shift(); store.set(KEY_STATQ,q2); }
  }finally{ _stBusy=false; } }
function stDay(){ const d=new Date(Date.now()+9*3600000); return d.toISOString().slice(0,10); }
function stCountry(){ try{ const C=cur&&cur.P&&cur.P.country; return C?{ c:String(C.id||'').slice(0,8), n:String(C.name||'').slice(0,20) }:{}; }catch(_){ return {}; } }
// その日はじめてひらいたとき
function stOpen(){ const d=stDay(); if(store.get(KEY_STATO,'')===d) return; store.set(KEY_STATO,d); stQ({ t:'o' }); }
// 生まれたとき
(function(){ if(typeof born!=='function') return; const _b=born; born=function(){ const r=_b.apply(this,arguments); try{ if(cur&&st) stQ(Object.assign({ t:'b' },stCountry())); }catch(_){} return r; }; })();
// 迷う場面で、贈った／見守った
(function(){ if(typeof commitInsp!=='function') return; const _c=commitInsp; commitInsp=function(letter){ let pd=null; try{ pd=cur&&cur.L&&cur.L.pending; }catch(_){}
  const r=_c.apply(this,arguments);
  try{ if(pd&&(letter==='I'||letter==='.')){ const res=(cur.L.choices||[]).find(c=>c.k===pd.k)||{}; const o={ t:'v', q:String(pd.id||'').slice(0,20), p:letter }; if(letter==='I') o.h=!!res.heard; stQ(o); } }catch(_){}
  return r; }; })();
// 一生を終えたとき（その人生で1回だけ）
function stDeathCheck(){ try{ if(!cur||!st||viewing||isLegacy()) return; const c=clock(); if(!c.dead) return;
  if(store.get(KEY_STATD,null)===st.seed) return; store.set(KEY_STATD,st.seed);
  stQ(Object.assign({ t:'d', a:Math.max(0,Math.min(130,cur.L.deathAge|0)) },stCountry())); }catch(_){} }
(function(){ if(typeof render!=='function') return; const _r=render; render=function(){ const r=_r.apply(this,arguments); stDeathCheck(); return r; }; })();
// サーバーにつながったら送る
(function(){ const t=setInterval(()=>{ if(FB&&FB.uid){ clearInterval(t); stOpen(); stDeathCheck(); stFlush(); setInterval(()=>{ stDeathCheck(); stFlush(); },60000); } },1000); setTimeout(()=>clearInterval(t),120000); })();
// ===== Over Soul Message（運営者から、参加者みんなへのメッセージ） =====
// 管理者ページで書いたメッセージを Firebase の os/board から読み、ホームの「人生のヒント」のすぐ上に出す。
// os/board = { m:[ { i:記号, t:本文, d:書いた時刻(ミリ秒) }, ... ] }（新しい順・最大30件）。読むのは1回ひらくごとに1件だけ。
// サーバーにつながらないときは、前に読んだもの（端末に保存）を出す。何も無ければ欄は出さない。
const KEY_OSM='hitotsu.osm', KEY_OSMSEEN='hitotsu.osmSeen';
let _osmAt=0, _osmOpen=false;
/* v178.132（MITSUさん 2026-11-22 予約）：d が未来のものは、その時刻まで出さない */
function osmList(){ const m=store.get(KEY_OSM,[]), now=Date.now(); return Array.isArray(m)?m.filter(x=>x&&x.t&&!(Number(x.d)>now)).sort((a,b)=>(Number(b.d)||0)-(Number(a.d)||0)):[]; }
function osmDate(ms){ const d=new Date(ms); return isNaN(d)?'':`${d.getFullYear()}年${d.getMonth()+1}月${d.getDate()}日`; }
function osmBody(t){ return esc(t).replace(/\n/g,'<br>'); }
function osmBodyC(b){ const L=b.split('\n'); let sig=''; const last=L[L.length-1]||'';
  if(L.length>1&&last.length<=30&&/より$/.test(last)){ sig=last; L.pop(); while(L.length&&!L[L.length-1]) L.pop(); }
  return `<p class="osm-t">${osmBody(L.join('\n'))}</p>${sig?`<p class="osm-sig">${esc(sig)}</p>`:''}`; }
function osmHTML(){ const m=osmList(); if(!m.length) return ''; const top=m[0], seen=store.get(KEY_OSMSEEN,{}), isNew=!seen[top.i]||Date.now()-seen[top.i]<20*3600000;
  const past=m.slice(1);
  /* v178.130（MITSUさん 2026-11-22「ニュースみたいにスッキリ」）：1行目を見出し、2行目からは「読む」で開く
     v178.131（MITSUさん 2026-11-22）：見出しと文章は真ん中、さいごの「〇〇より」の1行は右はし。行の前後の空白は取る */
  const t=String(top.t).replace(/\r/g,'').split('\n').map(x=>x.replace(/^[\s　]+|[\s　]+$/g,'')).join('\n').trim(), k=t.indexOf('\n'), h=k<0?t:t.slice(0,k).trim(), bd=k<0?'':t.slice(k+1).trim();
  const main=bd?`<details class="osm-x"><summary><span class="osm-h">${esc(h)}</span><span class="osm-more">読む</span></summary>${osmBodyC(bd)}</details>`:osmBodyC(t);
  return `<section class="osm osm-c${isNew?' is-new':''}" aria-label="Over Soul Message"><span class="osm-ic osm-3" aria-hidden="true"><i class="a2">${osmFig('alien-b')}</i><i class="a3">${osmFig('alien-g')}</i><i class="a1">${osmFig('alien')}</i></span><div class="osm-in">
    <small>Over Soul Message${isNew?'<span class="osm-new">NEW</span>':''}<span class="osm-d">${osmDate(top.d)}</span></small>
    ${main}
    ${past.length?`<details class="osm-past"${_osmOpen?' open':''}><summary>これまでのメッセージ（${past.length}）</summary>${past.map(x=>`<div class="osm-p"><span class="osm-d">${osmDate(x.d)}</span><p>${osmBody(x.t)}</p></div>`).join('')}</details>`:''}
  </div></section>`; }
const _osmFigC={};
function osmFig(kind){ if(kind in _osmFigC) return _osmFigC[kind]; let v=''; try{ if(typeof bkScene==='function') v=osmFigSVG(kind); }catch(e){ console.warn('[osm]',e); } return (_osmFigC[kind]=v); }
// ===== Over Soul（ひげの賢者）と 人生のヒント（女神）の小さなブロック絵 =====
function osmFigSVG(kind){ const S=bkScene(); const skin='#F3CFAE';
  const gold='#F4C75A';
  if(/^alien/.test(kind)){ /* v178.132（MITSUさん 2026-11-22「宇宙人の姿がいいな」「3体、色違いで。今の色と、青と、白っぽいグレー」） */
    const AC={ alien:['#A8E6C9','#7FCBA8','#5E8F78'], 'alien-b':['#9CC8F2','#6FA6DE','#4E7CB0'], 'alien-g':['#E4E6EC','#BFC3CF','#8A8F9C'] }[kind]||['#A8E6C9','#7FCBA8','#5E8F78'];
    const sk=AC[0], suit='#D9DEF0', eye='#2A2340';
    S.begin(1);
    S.box(-.1,.15,0,1.4,1.0,.25,bkShade(suit,.9)); // 足もと
    S.box(.05,.25,.2,1.1,.8,1.45,suit); // からだ（銀の服）
    S.box(-.25,.45,.8,.3,.4,.55,sk); S.box(1.15,.45,.8,.3,.4,.55,sk); // うで
    S.box(.3,.2,1.1,.6,.9,.2,'#B9A6F0'); // むねの光
    const h=1.75, hx=-.25, hy=-.2, hz=1.65;
    S.box(hx,hy,hz,h,h,h*.95,sk); // 大きな頭
    S.box(hx+.18,hy+h,hz+.55,.5,.06,.62,eye); S.box(hx+h-.68,hy+h,hz+.55,.5,.06,.62,eye); // 大きな目
    S.box(hx+.3,hy+h+.02,hz+.95,.14,.06,.14,'#FFFFFF'); S.box(hx+h-.56,hy+h+.02,hz+.95,.14,.06,.14,'#FFFFFF'); // 目の光
    S.box(hx+h*.5-.18,hy+h,hz+.25,.36,.06,.08,AC[2]); // 口
    S.box(hx+.35,hy+.75,hz+h*.95,.1,.1,.7,AC[1]); S.box(hx+h-.45,hy+.75,hz+h*.95,.1,.1,.7,AC[1]); // しょっかく
    S.box(hx+.27,hy+.67,hz+h*.95+.7,.26,.26,.26,'#FFE27A'); S.box(hx+h-.53,hy+.67,hz+h*.95+.7,.26,.26,.26,'#FFE27A');
    S.end();
  } else if(kind==='sage'){ const robe='#EFE7D6', hair='#F4F2EE';
    S.begin(1);
    S.box(-.2,.1,0,1.6,1.1,.25,bkShade(robe,.92)); // すそ
    S.box(0,.2,.2,1.2,.9,1.7,robe);
    S.box(-.35,.4,1.0,.35,.5,.6,robe); S.box(1.2,.4,1.0,.35,.5,.6,robe); // そで
    S.box(.15,.2,1.45,.9,.92,.12,gold); // 帯
    const h=1.4, hx=-.1, hy=-.05, hz=1.9;
    S.box(hx-.06,hy-.06,hz+h*.3,h+.12,.3,h*.75,hair); // うしろ髪
    S.box(hx+h-.02,hy-.06,hz+h*.3,.16,h*.6,h*.6,hair); // よこ髪
    S.box(hx,hy,hz,h,h,h,skin,bkFace(hx,hy,hz,h,60));
    S.box(hx-.06,hy-.06,hz+h*.8,h+.12,h+.12,h*.26,hair);
    S.box(hx+.04,hy+h,hz-.5,h-.08,.16,h*.5+.5,'#FFFFFF'); // あごひげ
    S.box(hx+.25,hy+h,hz-.9,h-.5,.16,.4,'#FFFFFF');
    S.box(hx+.45,hy+h,hz-1.15,h-.9,.16,.25,'#FFFFFF');
    S.box(hx+.18,hy+h+.04,hz+h*.4,h-.36,.14,h*.12,'#FFFFFF'); // 口ひげ
    S.end();
  } else { const dress='#FFF4F7', hair='#F2C14E';
    S.begin(1);
    S.box(-.9,-.25,1.1,.9,.2,1.5,'#FFFFFF'); S.box(-1.3,-.25,1.7,.4,.2,.9,'#FFFFFF'); S.box(1.2,-.25,1.1,.9,.2,1.5,'#FFFFFF'); S.box(2.1,-.25,1.7,.4,.2,.9,'#FFFFFF'); // はね
    S.box(-.15,.1,0,1.5,1.1,.3,bkShade(dress,.94));
    S.box(.05,.2,.25,1.1,.9,1.6,dress);
    S.box(-.25,.4,1.05,.3,.5,.55,skin); S.box(1.15,.4,1.05,.3,.5,.55,skin);
    S.box(.15,.2,1.5,.9,.92,.12,'#F8A9BE');
    const h=1.35, hx=-.07, hy=-.05, hz=1.85;
    S.box(hx-.1,hy-.08,hz-.6,h+.2,.4,h*1.15,hair); // 長い髪
    S.box(hx+h-.02,hy-.08,hz-.5,.22,h*.62,h*1.2,hair);
    S.box(hx,hy,hz,h,h,h,skin,bkFace(hx,hy,hz,h,70));
    S.box(hx-.08,hy-.08,hz+h*.78,h+.16,h+.16,h*.3,hair);
    S.box(hx+.05,hy+h,hz+h*.82,h-.1,.1,h*.16,hair); // 前髪
    S.end();
  }
  const c=S.p(.6,.5,3.85), halo=/^alien/.test(kind)?'':`<ellipse cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" rx="15" ry="5" fill="none" stroke="${gold}" stroke-width="3" opacity=".95"/>`;
  const g=S.p(.6,.5,1.9);
  return `<svg class="osm-fig" viewBox="${(g[0]-40).toFixed(0)} ${(c[1]-12).toFixed(0)} 80 92" shape-rendering="crispEdges" aria-hidden="true"><circle cx="${g[0].toFixed(1)}" cy="${(g[1]-6).toFixed(1)}" r="28" fill="url(#osmGl-${kind})"/><defs><radialGradient id="osmGl-${kind}"><stop offset="0" stop-color="#FFF8D6" stop-opacity=".95"/><stop offset="1" stop-color="#FFF8D6" stop-opacity="0"/></radialGradient></defs>${S.render()}${halo}</svg>`; }
// ホームの「人生のヒント」のすぐ上に差しこむ（ホームだけ）
function osmPlace(){ try{ const app=document.getElementById('app'); if(!app) return; const old=app.querySelector('.osm'); if(old) old.remove();
  if(viewing||!st||!cur||page!=='home') return;
  const hic=app.querySelector('.hm-hint-ic'); if(hic&&!hic.querySelector('svg')){ const g=osmFig('goddess'); if(g){ hic.classList.add('osm-figbox'); hic.innerHTML=g; } }
  const html=osmHTML(); if(!html) return;
  const box=document.createElement('div'); box.innerHTML=html; const el=box.firstElementChild;
  const hint=app.querySelector('.hm-hint'), home=app.querySelector('.home'); if(hint) hint.before(el); else if(home) home.prepend(el); else return;
  const d=el.querySelector('.osm-past'); if(d) d.addEventListener('toggle',()=>{ _osmOpen=d.open; }); const x=el.querySelector('.osm-x'); if(x){ if(window._osmXOpen) x.open=true; x.addEventListener('toggle',()=>{ window._osmXOpen=x.open; }); }
  const top=osmList()[0], seen=store.get(KEY_OSMSEEN,{}); if(top&&!seen[top.i]){ seen[top.i]=Date.now(); const ks=Object.keys(seen); if(ks.length>40) delete seen[ks[0]]; store.set(KEY_OSMSEEN,seen); }
}catch(e){ console.warn('[osm]',e); } }
(function(){ if(typeof render1!=='function') return; const _r=render1; render1=function(){ const r=_r.apply(this,arguments); osmPlace(); return r; }; })();
setTimeout(osmPlace,0);
// サーバーから読む（ひらいたとき・20分以上たって画面に戻ったとき）
async function osmFetch(){ if(!FB||!FB.db) return; if(Date.now()-_osmAt<20*60000) return; _osmAt=Date.now();
  try{ const { doc, getDoc }=FB.D; const s=await getDoc(doc(FB.db,'os','board')); const m=s.exists()?(s.data().m||[]):[];
    const clean=(Array.isArray(m)?m:[]).filter(x=>x&&typeof x.t==='string'&&x.t.trim()).slice(0,30).map(x=>({ i:String(x.i||x.d||''), t:String(x.t).slice(0,1000), d:Number(x.d)||0 }));
    const before=JSON.stringify(osmList()); store.set(KEY_OSM,clean); if(before!==JSON.stringify(clean)) osmPlace();
  }catch(e){ _osmAt=Date.now()-15*60000; try{ console.warn('[osm] 読めませんでした',e&&e.code||e); }catch(_){} } }
(function(){ let n=0; const t=setInterval(()=>{ n++; if(FB&&FB.db){ clearInterval(t); osmFetch(); } else if(n>60) clearInterval(t); },1000);
  document.addEventListener('visibilitychange',()=>{ if(!document.hidden) osmFetch(); }); })();
(function(){ const s=document.createElement('style'); s.textContent=`
.osm{ display:flex; gap:12px; align-items:center; margin:18px 0 4px; padding:14px 18px; border-radius:18px; background:linear-gradient(135deg,#F1EAFF,#FFE9F0); border:2px solid #CDB8F5; color:#3A2D55; }
.osm.is-new{ box-shadow:0 0 0 3px rgba(205,184,245,.45),0 0 22px rgba(167,127,234,.5); animation:osmGlow 2.8s ease-in-out infinite; }
@keyframes osmGlow{ 50%{ box-shadow:0 0 0 3px rgba(205,184,245,.25),0 0 8px rgba(167,127,234,.2); } }
@media (prefers-reduced-motion:reduce){ .osm.is-new{ animation:none; } }
.osm + .hm-hint{ margin-top:10px; }
.osm-in{ flex:1; min-width:0; }
.osm small{ display:flex; align-items:center; gap:8px; flex-wrap:wrap; font-size:11px; font-weight:700; color:#8A5CD6; letter-spacing:.08em; }
.osm-ic, .hm-hint-ic.osm-figbox{ flex:none; align-self:center; width:58px; height:66px; background:none; -webkit-mask:none; mask:none; margin:-6px -4px -6px -8px; }
.osm-fig{ display:block; width:100%; height:100%; overflow:visible; animation:osmFloat 3.6s ease-in-out infinite; filter:drop-shadow(0 6px 4px rgba(120,90,180,.18)); }
.hm-hint-ic .osm-fig{ animation-delay:-1.8s; filter:drop-shadow(0 6px 4px rgba(200,140,40,.18)); }
@keyframes osmFloat{ 0%,100%{ transform:translateY(2px); } 50%{ transform:translateY(-4px); } }
@media (prefers-reduced-motion:reduce){ .osm-fig{ animation:none; } }
.osm-new{ font-size:10px; color:#fff; background:#E8667E; border-radius:999px; padding:0 7px; letter-spacing:.06em; }
.osm-d{ margin-left:auto; font-weight:500; color:#9A8DB8; letter-spacing:0; }
.osm-t{ margin:2px 0 0; font-family:var(--serif); font-size:17px; line-height:1.8; overflow-wrap:anywhere; }
.osm-past{ margin-top:8px; border-top:1px dashed #CDB8F5; padding-top:6px; }
.osm-past summary{ cursor:pointer; font-size:12px; color:#8A5CD6; font-weight:700; }
.osm-p{ padding:8px 0; border-bottom:1px dashed #E2D6FA; }
.osm-p:last-child{ border-bottom:0; }
.osm-p .osm-d{ display:block; margin:0; font-size:11px; }
.osm-p p{ margin:2px 0 0; font-family:var(--serif); font-size:15px; line-height:1.75; overflow-wrap:anywhere; }
.osm-c{ padding:10px 14px; } .osm-c .osm-ic{ width:44px; height:50px; }
.osm-c .osm-ic.osm-3{ position:relative; width:64px; height:58px; margin:-4px -2px -4px -8px; } .osm-3 i{ position:absolute; display:block; } .osm-3 .a1{ left:12px; top:8px; width:42px; height:50px; z-index:2; } .osm-3 .a2{ left:-2px; top:0; width:34px; height:40px; } .osm-3 .a3{ left:32px; top:0; width:34px; height:40px; } .osm-3 .a2 .osm-fig{ animation-delay:-1.2s; } .osm-3 .a3 .osm-fig{ animation-delay:-2.4s; }
.osm-x summary{ list-style:none; cursor:pointer; display:flex; flex-direction:column; align-items:center; gap:6px; padding:4px 0; min-height:40px; text-align:center; } .osm-x summary::-webkit-details-marker{ display:none; }
.osm-h{ min-width:0; font-family:var(--serif); font-size:16px; font-weight:700; line-height:1.5; overflow-wrap:anywhere; }
.osm-more{ flex:none; font-size:12px; font-weight:700; color:#fff; background:#A77FEA; border-radius:999px; padding:4px 12px; } .osm-x[open] .osm-more{ display:none; }
.osm-c .osm-t{ text-align:left; } /* v178.134（MITSUさん 2026-11-22「文章は左寄せ、タイトルは真ん中」） */ .osm-x .osm-t{ font-size:15px; line-height:1.8; margin-top:6px; }
.osm-sig{ margin:10px 0 0; text-align:right; font-family:var(--serif); font-size:15px; font-weight:700; }
`; document.head.appendChild(s); })();
// ===== ホーム画面に置く（アプリのように使う / PWA） =====
// 公開版（play.html）だけに入る。いつも同じ入口から入れるように、ホーム画面への追加を案内する。
// iPhone のホーム画面アプリは Safari と保存場所が別なので、追加するときに今の人生をアドレスに付けて、アプリ側で引き継ぐ。
const PWA_STANDALONE=(()=>{ try{ return matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches||navigator.standalone===true; }catch(e){ return false; } })();
const PWA_IOS=/iPhone|iPad|iPod/.test(navigator.userAgent||'')||(/Macintosh/.test(navigator.userAgent||'')&&navigator.maxTouchPoints>1);
let _pwaPrompt=null, _pwaDone=false;
window.addEventListener('beforeinstallprompt',e=>{ e.preventDefault(); _pwaPrompt=e; pwaRefresh(); });
const KEY_PWASET='hitotsu.pwaSet';
function pwaIsSet(){ return PWA_STANDALONE||!!store.get(KEY_PWASET,0); }
try{ if(PWA_STANDALONE) store.set(KEY_PWASET,Date.now()); }catch(e){}
window.addEventListener('appinstalled',()=>{ _pwaPrompt=null; _pwaDone=true; try{ store.set(KEY_PWASET,Date.now()); }catch(e){} pwaRefresh(); });
if('serviceWorker' in navigator && /(github\.io|lifebookworld\.com)$/.test(location.host)) window.addEventListener('load',()=>{ navigator.serviceWorker.register('sw.js').catch(()=>{}); });
// ===== v178.71（MITSUさん 2026-11-19）：アルバムの写真を、SNS にシェアする =====
// 写真（SVG の絵・canvas・画像）を PNG の画像にして、携帯の「共有」の画面（LINE・Instagram・X・Facebook など、その携帯に入っている SNS が並ぶ）に渡す。
// 共有の画面が無い端末（パソコンなど）は、画像を保存できる。ボタンは data-lbshare="（写真をふくむ親の CSS セレクタ）"
var LB_SHARE_PROPS=['fill','fill-opacity','fill-rule','stroke','stroke-width','stroke-opacity','stroke-linecap','stroke-linejoin','stroke-dasharray','stroke-dashoffset','opacity','display','visibility','font-family','font-size','font-weight','font-style','text-anchor','dominant-baseline','letter-spacing','transform','transform-origin','transform-box','mix-blend-mode','clip-path','mask','filter','stop-color','stop-opacity','paint-order'];
function lbShareBlobURL(b){ return new Promise(function(ok,ng){ var r=new FileReader(); r.onload=function(){ ok(r.result); }; r.onerror=ng; r.readAsDataURL(b); }); }
function lbShareLoadImg(src){ return new Promise(function(ok,ng){ var im=new Image(); im.onload=function(){ ok(im); }; im.onerror=function(){ ng(new Error('img')); }; im.src=src; }); }
async function lbShareSvgImg(svg){ var vb=svg.viewBox&&svg.viewBox.baseVal, r=svg.getBoundingClientRect(); var w=(vb&&vb.width)||r.width||360, h=(vb&&vb.height)||r.height||220; if(r.width&&r.height&&!(vb&&vb.width)){ w=r.width; h=r.height; }
  var c=svg.cloneNode(true), A=svg.querySelectorAll('*'), B=c.querySelectorAll('*'); var cp=function(a,b){ try{ var cs=getComputedStyle(a); for(var i=0;i<LB_SHARE_PROPS.length;i++){ var p=LB_SHARE_PROPS[i], v=cs.getPropertyValue(p); if(!v) continue; if((p==='transform'||p==='clip-path'||p==='mask'||p==='filter')&&v==='none') continue; b.style.setProperty(p,v); } b.style.setProperty('animation','none'); b.style.setProperty('transition','none'); }catch(e){} };
  if(A.length===B.length&&A.length<9000){ for(var i=0;i<A.length;i++){ var tn=A[i].tagName; if(/^(defs|style|script|title|desc|metadata|animate|animateTransform|animateMotion|set|stop|linearGradient|radialGradient|clipPath|mask|pattern|filter|symbol)$/i.test(tn)&&!/^stop$/i.test(tn)) continue; cp(A[i],B[i]); } }
  try{ var t=svg.getCurrentTime?svg.getCurrentTime():0; if(t>0) c.querySelectorAll('animate,animateTransform,animateMotion,set').forEach(function(a){ var b0=a.getAttribute('begin'); if(b0&&!/^-?[\d.]+s?$/.test(b0.trim())) return; a.setAttribute('begin',((parseFloat(b0)||0)-t).toFixed(2)+'s'); }); }catch(e){}
  var ims=c.querySelectorAll('image'); for(var j=0;j<ims.length;j++){ var hr=ims[j].getAttribute('href')||ims[j].getAttributeNS('http://www.w3.org/1999/xlink','href'); if(!hr||/^data:/.test(hr)) continue; try{ var bl=await (await fetch(hr)).blob(); var du=await lbShareBlobURL(bl); ims[j].setAttribute('href',du); ims[j].removeAttribute('xlink:href'); }catch(e){} }
  c.setAttribute('xmlns','http://www.w3.org/2000/svg'); c.setAttribute('xmlns:xlink','http://www.w3.org/1999/xlink'); c.setAttribute('width',w); c.setAttribute('height',h); if(!c.getAttribute('viewBox')) c.setAttribute('viewBox','0 0 '+w+' '+h); c.removeAttribute('class'); c.style.cssText='';
  var xml=new XMLSerializer().serializeToString(c); var im=await lbShareLoadImg('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(xml)); return { im:im, w:w, h:h }; }
async function lbShareMake(el){ var src=null, w=0, h=0; var tag=el.tagName.toLowerCase();
  if(tag==='canvas'){ src=el; w=el.width; h=el.height; } else if(tag==='img'){ if(!el.complete||!el.naturalWidth) await lbShareLoadImg(el.src); src=el; w=el.naturalWidth; h=el.naturalHeight; } else { var o=await lbShareSvgImg(el); src=o.im; w=o.w; h=o.h; }
  var W=1200, H=Math.max(1,Math.round(W*h/w)); if(H>2400){ H=2400; W=Math.round(H*w/h); }
  var cv=document.createElement('canvas'); cv.width=W; cv.height=H; var x=cv.getContext('2d'); var bg='#FFFFFF'; try{ for(var e=el.parentElement;e&&e!==document.body;e=e.parentElement){ var b=getComputedStyle(e).backgroundColor; if(b&&b!=='transparent'&&!/rgba\([^)]*,\s*0\)$/.test(b)){ bg=b; break; } } }catch(_){}
  x.fillStyle=bg; x.fillRect(0,0,W,H); var flip=false; try{ flip=!!el.closest('.mbx-flip'); }catch(_){}
  x.save(); if(flip){ x.translate(W,0); x.scale(-1,1); } x.drawImage(src,0,0,W,H); x.restore();
  /* 下に、小さく・うすく「LIFE BOOK」（目立ちすぎないように） */ var fs=Math.max(13,Math.round(W/46)); x.save(); x.font='700 '+fs+'px "Zen Maru Gothic","Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif'; x.textAlign='right'; x.textBaseline='alphabetic'; x.globalAlpha=.55; x.shadowColor='rgba(30,20,40,.55)'; x.shadowBlur=Math.round(fs/3); x.fillStyle='#FFFFFF'; x.fillText('LIFE BOOK',W-Math.round(fs*.8),H-Math.round(fs*.7)); x.restore();
  var blob=await new Promise(function(ok){ cv.toBlob(function(b){ ok(b); },'image/png'); }); if(!blob) throw new Error('blob'); return blob; }
function lbShareClose(){ var d=document.getElementById('lbShare'); if(d){ try{ var u=d.dataset.url; if(u) URL.revokeObjectURL(u); }catch(e){} d.remove(); } }
function lbShareOpen(el){ lbShareClose(); var d=document.createElement('div'); d.id='lbShare'; d.className='lbs'; d.setAttribute('role','dialog'); d.setAttribute('aria-modal','true'); d.setAttribute('aria-label','写真を SNS にシェア');
  d.innerHTML='<div class="lbs-in"><h3 class="lbs-h">📤 写真を SNS にシェア</h3><div class="lbs-pv"><p class="lbs-wait">写真を用意しています…</p></div><div class="lbs-b"></div><p class="lbs-n"></p><button type="button" class="lbs-x">← 戻る</button></div>'; document.body.appendChild(d);
  d.addEventListener('click',function(e){ if(e.target===d||e.target.closest('.lbs-x')) lbShareClose(); });
  lbShareMake(el).then(function(blob){ if(!document.getElementById('lbShare')) return; var dt=new Date(), z=function(n){ return (n<10?'0':'')+n; }; var name='lifebook-'+dt.getFullYear()+z(dt.getMonth()+1)+z(dt.getDate())+'-'+z(dt.getHours())+z(dt.getMinutes())+z(dt.getSeconds())+'.png';
    var file=null; try{ file=new File([blob],name,{ type:'image/png' }); }catch(e){} var url=URL.createObjectURL(blob); d.dataset.url=url; d.querySelector('.lbs-pv').innerHTML='<img alt="シェアする写真" src="'+url+'">';
    var can=false; try{ can=!!(file&&navigator.canShare&&navigator.canShare({ files:[file] })&&navigator.share); }catch(e){} var bx=d.querySelector('.lbs-b'), nt=d.querySelector('.lbs-n');
    // 携帯の「写真」アプリに入れられるのは、携帯の「共有」の画面の「画像を保存」だけ。だから、保存もシェアも、共有の画面を開く
    var sh=function(msg){ return function(){ nt.textContent=msg; try{ navigator.share({ files:[file], title:'LIFE BOOK' }).catch(function(err){ if(err&&err.name!=='AbortError') nt.textContent='うまく開けませんでした。もう一度押してみてね。'; }); }catch(err){ nt.textContent='うまく開けませんでした。もう一度押してみてね。'; } }; };
    if(can){ var b1=document.createElement('button'); b1.type='button'; b1.className='lbs-go'; b1.textContent='📱 携帯の写真に保存'; b1.addEventListener('click',sh('出てきた画面で「画像を保存」を押すと、携帯の写真アプリに入ります。')); bx.appendChild(b1);
      nt.textContent='①「携帯の写真に保存」→ 出てきた画面で「画像を保存」。　② 下の SNS を押すと、その SNS が開くので、保存した写真を選んで投稿してね。'; }
    else { var a=document.createElement('a'); a.className='lbs-sv'; a.href=url; a.download=name; a.textContent='💾 画像を保存'; bx.appendChild(a); nt.textContent='この端末では、画像を保存してから、SNS のアプリで写真を選んで投稿してね。'; }

    // SNS ごとのボタン。どの SNS も、①先に携帯の写真に保存 → ②その SNS のアプリを開いて、保存した写真をえらんで投稿する（Web のページから、SNS のアプリへ直接わたすことは、携帯の決まりでできない）。「○○ を開く」で、そのアプリが開く
    var SNS=[['LINE','app','https://line.me/R/'],['Instagram','app','https://www.instagram.com/'],['X','app','https://x.com/intent/post?text='+encodeURIComponent('LIFE BOOK #LIFEBOOK')],['TikTok','app','https://www.tiktok.com/upload'],['YouTube','app','https://www.youtube.com/'],['note','app','https://note.com/']];
    // v178.77：SNS のボタンは、押すとすぐ、その SNS（ログインしたままのアプリ・ページ）が開く。1回使った SNS はおぼえておいて、次からは「⭐ いつもの SNS」として、いちばん上に出す
    var fav=[]; try{ fav=JSON.parse(localStorage.getItem('lb.sns')||'[]'); if(!Array.isArray(fav)) fav=[]; }catch(e){ fav=[]; }
    var keep=function(n){ try{ fav=[n].concat(fav.filter(function(x){ return x!==n; })).slice(0,6); localStorage.setItem('lb.sns',JSON.stringify(fav)); }catch(e){} };
    var mk=function(title,list,star){ if(!list.length) return; var lb=document.createElement('p'); lb.className='lbs-sl'; lb.textContent=title; bx.appendChild(lb); var gr=document.createElement('div'); gr.className='lbs-sns'; list.forEach(function(q){ var a=document.createElement('a'); a.className='lbs-sb'+(star?' lbs-fv':''); a.href=q[2]; a.target='_blank'; a.rel='noopener'; a.textContent=q[0]; a.addEventListener('click',function(){ keep(q[0]); nt.textContent='「'+q[0]+'」が開きます。保存した写真を選んで投稿してね。（まだなら、先に「携帯の写真に保存」を）'; }); gr.appendChild(a); }); bx.appendChild(gr); };
    var F=fav.map(function(n){ for(var k=0;k<SNS.length;k++) if(SNS[k][0]===n) return SNS[k]; return null; }).filter(Boolean), O=SNS.filter(function(q){ return fav.indexOf(q[0])<0; });
    mk('⭐ いつもの SNS（押すと、すぐ開きます）',F,true); mk(F.length?'📤 ほかの SNS':'📤 SNS にシェア（押すと、その SNS が開きます）',O,false); if(can){ var ot=document.createElement('button'); ot.type='button'; ot.className='lbs-ot'; ot.textContent='ほかのアプリにシェア（携帯の共有の画面を開く）'; ot.addEventListener('click',sh('出てきた画面で、アプリを選んでね。')); bx.appendChild(ot); }
  }).catch(function(err){ try{ console.warn('[share]',err); }catch(_){} var pv=d.querySelector('.lbs-pv'); if(pv) pv.innerHTML='<p class="lbs-wait">この写真は、画像にできませんでした。画面の写真（スクリーンショット）でシェアしてね。</p>'; }); }
document.addEventListener('click',function(e){ var b=e.target.closest&&e.target.closest('[data-lbshare]'); if(!b) return; e.preventDefault(); e.stopPropagation(); var root=null; try{ root=b.closest(b.dataset.lbshare||'li'); }catch(_){} root=root||b.parentElement;
  var el=root&&root.querySelector('.gw-ph svg,.gw-ph canvas,.gw-ph img,.mbx-stage svg,.mbx-stage img,.ph-img svg,figure svg,figure canvas,figure img'); if(!el&&root) el=root.querySelector('svg,canvas,img'); if(!el) return; lbShareOpen(el); },true);
document.addEventListener('keydown',function(e){ if(e.key==='Escape'&&document.getElementById('lbShare')) lbShareClose(); });
try{ document.head.insertAdjacentHTML('beforeend','<style>.lbs{ position:fixed; inset:0; z-index:9600; background:rgba(40,25,40,.6); display:flex; align-items:center; justify-content:center; padding:16px; } .lbs-in{ box-sizing:border-box; width:min(520px,100%); max-height:92vh; overflow:auto; background:#FFFDFE; color:#3A2E38; border-radius:22px; padding:14px 16px 18px; box-shadow:0 10px 30px rgba(0,0,0,.3); text-align:center; } .lbs-h{ margin:4px 0 10px; font-size:18px; color:#C2476B; } .lbs-pv{ border-radius:14px; overflow:hidden; background:#F6EEF2; min-height:80px; display:grid; place-items:center; } .lbs-pv img{ display:block; width:100%; height:auto; -webkit-touch-callout:default; } .lbs-wait{ margin:0; padding:22px 12px; font-size:14px; color:#6F626B; } .lbs-b{ display:grid; gap:10px; margin:12px 0 6px; } .lbs-go,.lbs-sv,.lbs-x{ box-sizing:border-box; display:flex; align-items:center; justify-content:center; width:100%; min-height:46px; padding:0 14px; border-radius:999px; font:inherit; font-size:15px; font-weight:700; text-decoration:none; cursor:pointer; border:2px solid #E86A88; background:#FF8FAA; color:#fff; box-shadow:0 3px 0 #D85878; } .lbs-n{ margin:6px 2px 10px; font-size:12.5px; line-height:1.6; color:#6F626B; min-height:1em; } .lbs-x{ margin-top:4px; } .lbs-ot{ border:0; background:none; padding:2px 0; font:inherit; font-size:12px; color:#8A6A78; text-decoration:underline; cursor:pointer; } .lbs-sl{margin:6px 0 0;font-size:13px;font-weight:700;color:#C2476B;text-align:left}.lbs-sns{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.lbs-fv{background:#E8508E!important;border-color:#C93A76!important;box-shadow:0 3px 0 #B02F66!important}.lbs-sb{display:flex;align-items:center;justify-content:center;text-decoration:none;box-sizing:border-box;width:100%;min-height:42px;padding:0 4px;border-radius:999px;font:inherit;font-size:13px;font-weight:700;cursor:pointer;border:2px solid #E86A88;background:#FF8FAA;color:#fff;box-shadow:0 3px 0 #D85878;white-space:nowrap}.lbs-op{box-sizing:border-box;display:flex;align-items:center;justify-content:center;width:100%;min-height:46px;margin:0 0 10px;padding:0 14px;border-radius:999px;font-size:15px;font-weight:700;text-decoration:none;border:2px solid #E86A88;background:#fff;color:#D9467A;box-shadow:0 3px 0 #FFD6E1} .ph-share{ display:block; margin:6px auto 0; font-size:12.5px; } body .fl-alb li .mp-btn.fl-phbtn{ border:2px solid #E86A88!important; background:#FF8FAA!important; color:#fff!important; box-shadow:0 3px 0 #D85878!important; }</style>'); }catch(e){}

/* 2026-11-19（MITSUさん）：新しい版がアップされたら、開きっぱなしの画面・古い保存（キャッシュ）のままの画面でも、自動で新しい版に読み直す。version.json の v と、このページの CUR がちがえば読み直す（アップのたびに、version.json・play.html・index.html の3つを同じ番号にする） */
(function(){ try{ var CUR=''; try{ var _m=document.querySelector('meta[name="lifebook-version"]'); CUR=_m?_m.content:''; }catch(e){} if(!CUR) return; /* 2026-11-19 固まり直し：番号は meta から（毎回の公開で自動で合う） */ if(!/^https?:$/.test(location.protocol)) return; var busy=false;
  function go(nv){ var k='lb.upd', tried=''; try{ tried=sessionStorage.getItem(k)||''; }catch(e){} if(tried===nv+'|2') return;
    if(tried===nv+'|1'){ try{ sessionStorage.setItem(k,nv+'|2'); }catch(e){} try{ var u=new URL(location.href); u.searchParams.set('v',nv); location.replace(u.toString()); }catch(e){ location.reload(); } return; }
    try{ sessionStorage.setItem(k,nv+'|1'); }catch(e){} var done=function(){ location.reload(); }; try{ fetch(location.href,{cache:'reload'}).then(done,done); }catch(e){ done(); } }
function lbVerNewer(a,b){ /* v178.159：version.json が古いまま（公開で更新し忘れ）でも読み直さない。新しい時だけ */ var x=String(a).match(/\d+/g)||[], y=String(b).match(/\d+/g)||[]; for(var i=0;i<Math.max(x.length,y.length);i++){ var p=+(x[i]||0), q=+(y[i]||0); if(p!==q) return p>q; } return false; }
  function chk(){ try{ var a=document.activeElement; if(busy||document.hidden||(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) return; busy=true; fetch('version.json?_='+Date.now(),{cache:'no-store'}).then(function(r){ return r.ok?r.json():null; }).then(function(j){ busy=false; if(j&&j.v&&j.v!==CUR&&lbVerNewer(j.v,CUR)) go(j.v); }).catch(function(){ busy=false; }); }catch(e){ busy=false; } }
  setTimeout(chk,1200); document.addEventListener('visibilitychange',function(){ if(!document.hidden) chk(); }); window.addEventListener('pageshow',chk); window.addEventListener('focus',chk); }catch(e){} })();
const PWA_MACSAFARI=/Macintosh/.test(navigator.userAgent||'')&&!PWA_IOS&&/Safari\//.test(navigator.userAgent||'')&&!/Chrome|Chromium|CriOS|Edg|OPR|Firefox/.test(navigator.userAgent||'');
const PWA_DEV=PWA_IOS?'ios':/SamsungBrowser/.test(navigator.userAgent||'')?'samsung':/Android/.test(navigator.userAgent||'')?'android':PWA_MACSAFARI?'macsafari':/Chrome|Edg/.test(navigator.userAgent||'')?'chrome':'other';
function pwaRefresh(){ if(typeof page!=='undefined'&&page==='home'&&typeof render==='function'&&document.querySelector('.pwa-note,.hm-hint')) render(); else bindPwa(); }
// 人生のヒントの下の注意書き：いつも同じ自分で入る方法（端末ごと）。一度設定したら（アイコンから開いた／インストールした）、ページのいちばん下へ小さくたたんで移す
function pwaNoteHTML(pos){ if(typeof IN_APP!=='undefined'&&IN_APP) return ''; const set=pwaIsSet(); if(pos==='bottom'?!set:set) return '';
  const rows=[['chrome','パソコンの Chrome','右上の <b>︙</b> →「キャスト、保存、共有」→「<b>インストール</b>」'],
    ['macsafari','Mac の Safari','上のメニューの「ファイル」→「<b>Dockに追加</b>」'],
    ['ios','iPhone・iPad',`共有ボタン <span class="pwa-ic" aria-label="四角から上向きの矢印">${pwaShareSVG()}</span> →「<b>ホーム画面に追加</b>」`],
    ['android','Android の Chrome','右上の <b>︙</b> →「<b>ホーム画面に追加</b>」（または「<b>アプリをインストール</b>」）'],
    ['samsung','Galaxy の Samsung Internet','画面の下の <b>≡</b> →「<b>ページを追加</b>」→「<b>ホーム画面</b>」']];
  const carry=(PWA_DEV==='ios'||PWA_DEV==='macsafari')&&typeof st!=='undefined'&&st;
  const inner=`
    <p class="pwa-nl">検索から入ると、別の人として始まってしまうことがあります。一度だけ、下のやり方で LIFE BOOK のアイコンを作ってください。そのあとは、<b>そのアイコンから入れば、毎回同じ自分</b>です。</p>
    ${_pwaDone?'<p class="pwa-ok">アイコンを作りました。これからは、アイコンから開いてください。</p>':_pwaPrompt?'<button class="pwa-go" type="button" id="pwaGo">アイコンを作る</button>':''}
    <ul class="pwa-rows">${rows.map(([k,n,t])=>`<li${k===PWA_DEV?' class="is-me"':''}><b class="pwa-dn">${n}${k===PWA_DEV?'<span class="pwa-you">いまの端末</span>':''}</b><span>${t}</span></li>`).join('')}</ul>
    ${pos==='bottom'?'':'<button class="pwa-set" type="button" id="pwaSetDone">アイコンを作りました（次から、この案内を畳む）</button>'}
    ${carry?'<p class="pwa-cy">iPhone では、アイコンから初めて開くと、新しい人生から始まります。そのあとは、アイコンから入れば毎回同じ人生です。</p>':''}`;
  if(pos==='bottom') return `<details class="pwa-note pwa-bottom" aria-label="いつも同じ自分で入る方法"><summary class="pwa-nh">※ いつも同じ自分で入るために（設定ずみ）</summary>${inner}</details>`;
  return `<aside class="pwa-note" aria-label="いつも同じ自分で入る方法"><p class="pwa-nh">※ いつも同じ自分で入るために</p>${inner}</aside>`; }
function pwaShareSVG(){ return `<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 8H5v9h10V8h-1.5"/><path d="M10 12V2.5M6.8 5.5 10 2.5l3.2 3"/></svg>`; }
let _pwaHashAt=0;
async function pwaCarryLife(){ return; /* 2026-11-14 MITSUさんの指示で、ホーム画面アイコンへの引き継ぎも外した */ // iPhone：追加するときのアドレスに、今の人生を付けておく（同じ Safari では何も起きない）
  if(!(PWA_IOS||PWA_MACSAFARI)||PWA_STANDALONE||typeof moveData!=='function'||typeof st==='undefined'||!st) return;
  if(Date.now()-_pwaHashAt<60000&&/#pmove=/.test(location.hash)) return;
  try{ const z=await moveZip(JSON.stringify(moveData())); history.replaceState(null,'',location.pathname+location.search+'#pmove='+z); _pwaHashAt=Date.now(); }catch(e){} }
function bindPwa(){ const b=document.getElementById('pwaGo'); if(b) b.onclick=async()=>{ if(!_pwaPrompt) return; _pwaPrompt.prompt(); try{ const r=await _pwaPrompt.userChoice; if(r&&r.outcome==='accepted'){ _pwaDone=true; try{ store.set(KEY_PWASET,Date.now()); }catch(e){} } }catch(e){} _pwaPrompt=null; pwaRefresh(); };
  const sd=document.getElementById('pwaSetDone'); if(sd) sd.onclick=()=>{ try{ store.set(KEY_PWASET,Date.now()); }catch(e){} pwaRefresh(); };
  if(document.querySelector('.pwa-note')) pwaCarryLife(); }
// ホーム画面のアイコンから開いて、まだ人生が無いとき：Safari でコピーした引き継ぎリンクを貼れる欄を出す
function pwaPasteHTML(){ return `<section class="pwa-paste" id="pwaPaste"><h3>Safari で見守っていた人生がありますか？</h3>
  <p class="tiny">Safari の LIFE BOOK で「ほかの端末で続ける」を押し、「リンクをコピー」したものを、ここに貼りつけてください。</p>
  <div class="pwa-prow"><input id="pwaIn" type="text" inputmode="url" autocomplete="off" placeholder="ここに貼りつける" aria-label="引き継ぎリンク"><button class="hm-btn" type="button" id="pwaPasteGo">引き継ぐ</button></div><p class="tiny" id="pwaPMsg" role="status"></p></section>`; }
function pwaAfterRender(){ return; /* 貼りつけ欄は、「ほかの端末で続ける」を外したのでやめた */ if(!PWA_STANDALONE||(typeof st!=='undefined'&&st)||store.get(KEY_ARC,[]).length||document.getElementById('pwaPaste')) return;
  const app=document.getElementById('app'); if(!app) return; app.insertAdjacentHTML('afterbegin',pwaPasteHTML());
  document.getElementById('pwaPasteGo').onclick=()=>{ const v=(document.getElementById('pwaIn').value||'').trim(); const m=v.match(/move=([A-Za-z0-9_\-]+)/);
    if(!m){ document.getElementById('pwaPMsg').textContent='引き継ぎリンクが見つかりませんでした。「リンクをコピー」したものを、そのまま貼りつけてください。'; return; }
    location.hash='move='+m[1]; }; }
if(typeof render==='function'){ const _pwaR=render; render=function(){ const r=_pwaR.apply(this,arguments); try{ pwaAfterRender(); }catch(e){} return r; }; setTimeout(()=>{ try{ pwaAfterRender(); }catch(e){} },0); }
(function(){ const c=document.createElement('style'); c.textContent=`.pwa-note{ margin:8px 0 0; padding:10px 14px; border-radius:14px; border:1.5px dashed #F4B6C8; background:#FFF8FA; font-size:13px; line-height:1.7; }
.pwa-bottom{ margin:18px 0 0; opacity:.92; }
.pwa-bottom summary{ cursor:pointer; list-style:revert; }
.pwa-bottom[open] summary{ margin-bottom:6px; }
.pwa-nh{ margin:0 0 2px; font-weight:700; color:#D6457A; }
.pwa-nl{ margin:0 0 6px; }
.pwa-rows{ list-style:none; margin:0; padding:0; display:grid; gap:4px; }
.pwa-rows li{ display:grid; grid-template-columns:9.5em 1fr; gap:8px; padding:4px 8px; border-radius:10px; }
.pwa-rows li.is-me{ background:#FFE6EE; }
.pwa-dn{ font-weight:700; }
.pwa-you{ display:inline-block; margin-left:6px; padding:0 6px; border-radius:999px; background:#FF8FAA; color:#fff; font-size:10px; vertical-align:1px; }
.pwa-ic{ display:inline-flex; vertical-align:-3px; color:#2F7FE0; }
.pwa-cy{ margin:6px 0 0; font-size:12px; }
.pwa-set{ display:block; margin:8px 0 2px; font:inherit; font-size:13px; font-weight:700; padding:7px 16px; border-radius:999px; border:2px solid #E86A88; background:#fff; color:#D6457A; box-shadow:0 3px 0 #F4B6C6; cursor:pointer; }
.pwa-ok{ margin:0 0 6px; font-weight:700; color:#D6457A; }
.pwa-go{ margin:2px 0 8px; font:inherit; font-size:14px; font-weight:700; padding:8px 18px; border-radius:999px; border:2px solid #E86A88; background:#FF8FAA; color:#fff; box-shadow:0 3px 0 #D85878; cursor:pointer; }
@media (max-width:520px){ .pwa-rows li{ grid-template-columns:1fr; gap:0; } }
.pwa-paste{ margin:12px auto; max-width:640px; padding:14px 16px; border-radius:18px; border:2px dashed #FF8FAB; background:#FFF5F8; }
.pwa-paste h3{ margin:0 0 6px; font-size:16px; }
.pwa-paste .hm-btn{ border:2px solid #E86A88; background:#FF8FAA; color:#fff; box-shadow:0 4px 0 #D85878; font-weight:700; }
.pwa-prow{ display:flex; gap:8px; margin-top:8px; }
.pwa-prow input{ flex:1; min-width:0; font-size:16px; padding:10px 12px; border-radius:12px; border:2px solid #F4C6D4; }`; document.head.appendChild(c); })();
// ===== 流れる島の中に、ペットだけの島もまぜる =====
// ほかの島と同じく「名前 年齢歳」「国・町」を出す。国は流れる島と同じ国・町から選び、種類はその国でふつうに見かける種類だけ。
const HMIP_NAMES={ jp:{ dog:['ポチ','モモ','コタロウ','ハナ','マロン','チョコ','リキ','コムギ','ココ','ソラ'], cat:['タマ','ミケ','キナコ','ミルク','トラ','シロ','クロ','ソラ','モチ','ニコ'], bird:['ピー','キイ','ルリ','チッチ','ハル'], rabbit:['ミミ','ユキ','モカ','ラテ'], fish:['キンちゃん','ヒレ丸','あかね'] },
  w:{ dog:['マックス','ベラ','チャーリー','ルナ','ロッキー','デイジー','ココ','バディ','ローラ','オスカー','レオ','ミロ'], cat:['ルナ','ミア','オリバー','シンバ','ミロ','ネラ','ティガー','ロロ','ズーラ','ペッパー'], bird:['ピコ','キウィ','ソル','ブルー','ピピ'], rabbit:['ココ','スノウ','ハニー','ビスケット'], fish:['ゴールディ','ニモ','バブル'] } };
const HMIP_KIND=[['dog',.46],['cat',.4],['bird',.06],['rabbit',.05],['fish',.03]];
const HMIP_LIFE={ dog:15, cat:18, bird:10, rabbit:9, fish:8 };
function hmipMake(rnd,group){ const L=HMI_L.filter(x=>!x.f); const x=L[Math.floor(rnd()*L.length)];
  let t=rnd(), kind='dog'; for(const [k,w] of (group?[['dog',.4],['cat',.36],['rabbit',.14],['bird',.1]]:HMIP_KIND)){ if((t-=w)<=0){ kind=k; break; } }
  const style=typeof archStyle==='function'?archStyle({ countryId:x.c }):(x.c==='jp'?'jp':'eu');
  const pool=Object.values(PB_ALL).filter(b=>b.kind===kind&&!/_/.test(b.id)&&(()=>{ const h=b.home?b.home.split(' '):[]; return !h.length||h.includes(style); })());
  const pickBr=()=>{ const ws=pool.map(b=>b.w*((b.home||'').split(' ').includes(style)?2:1)); let s=rnd()*ws.reduce((a,b)=>a+b,0), br=pool[0]; for(let i=0;i<pool.length;i++){ if((s-=ws[i])<=0){ br=pool[i]; break; } } return br; }; const br=pickBr();
  if(group){ const n=4+Math.floor(rnd()*3); const brs=[]; for(let i=0;i<n;i++){ const q=pickBr(); brs.push(q&&q.id); } return { group:true, brs, kind, n:x.n, t:x.t, cnt:n }; }
  const N=HMIP_NAMES[x.c==='jp'?'jp':'w'][kind]; const name=N[Math.floor(rnd()*N.length)]; const age=Math.floor(rnd()*HMIP_LIFE[kind]);
  return { br:br&&br.id, name, age, n:x.n, t:x.t, kind }; }
// ペットの島の絵（草の島＋木＋えさの皿。犬には小屋、金魚には池）
function hmipSVG(o){ const b=PB_ALL[o.group?o.brs[0]:o.br]; if(!b) return ''; const S=bkScene(); const h=pbHash(o.br+o.name);
  const grass=['#9ED77E','#A8DC86','#93CF74'][h%3];
  S.box(-.9,-.6,-2.0,1.8,1.2,.5,'#8F6A48'); S.box(-1.35,-1.0,-1.5,2.7,2.0,.55,'#A8794E'); S.box(-1.7,-1.3,-.95,3.4,2.6,.6,'#B98A5A'); S.box(-1.7,-1.3,-.35,3.4,2.6,.35,grass);
  S.begin(4);
  // 木（奥）
  S.box(-1.45,-1.1,0,.18,.18,.75,'#8A5A36'); S.box(-1.7,-1.35,.7,.7,.7,.45,'#6FBF5A'); S.box(-1.55,-1.2,1.1,.4,.4,.25,'#86D06E');
  if(o.kind==='dog'&&!o.group){ S.box(.55,-1.15,0,.9,.75,.55,'#C9774A'); S.box(.5,-1.2,.55,1.0,.85,.18,'#8E3F2E'); S.box(.78,-.42,0,.42,.03,.38,'#4A2A1E'); }
  else if(o.kind==='cat'&&!o.group){ S.box(.7,-1.1,0,.7,.7,.45,'#F2D6A2'); S.box(.75,-1.05,.45,.6,.6,.04,'#E4B8C8'); }
  else if(o.kind==='fish'){ S.box(-.9,-.6,-.02,1.8,1.2,.05,'#7FC8EE'); }
  // えさの皿
  if(o.kind!=='fish'){ S.box(.95,.75,0,.32,.32,.1,'#E86A88'); S.box(1.0,.8,.1,.22,.22,.03,'#C98A4A'); }
  // 花
  [[-1.3,.9,'#FF8FAA'],[1.3,-.2,'#FFD84D'],[-.2,1.0,'#B9A6FF']].forEach(([fx,fy,c])=>{ S.box(fx,fy,0,.12,.12,.12,c); });
  S.end();
  if(o.group){ const pos=[[-1.25,-.35],[.15,-.55],[-.45,.55],[.75,.35],[-1.15,.75],[.55,-1.05]]; o.brs.slice(0,6).map((id,i)=>[id,pos[i]]).sort((u,v)=>(u[1][0]+u[1][1])-(v[1][0]+v[1][1])).forEach(([id,[px,py]])=>{ const q=PB_ALL[id]; if(!q) return; S.begin(5+px+py); pbDraw(S,px,py,q); S.end(); }); }
  else { S.begin(5); pbDraw(S,b.kind==='fish'?-.4:-.45,-.25,b); S.end(); }
  const c0=S.p(0,0,0); const sc=o.kind==='bird'?1.9:2.15;
  return `<svg class="hmi-psvg" viewBox="0 0 320 220" role="img" aria-label="${esc(o.name)}（${esc(b.name)}）の島"><g transform="translate(160 118) scale(${sc}) translate(${(-c0[0]).toFixed(1)} ${(-c0[1]).toFixed(1)})">${S.render()}</g></svg>`; }

const HMIP_GNAME={ dog:'犬たちの島', cat:'猫たちの島', rabbit:'うさぎたちの島', bird:'小鳥たちの島' };
// ===== Life Home のいちばん上：いろんな国の人生の島が、横にゆっくり流れる列 =====
// 紹介サイト（index.html）の「いろんな国の人生が、空に浮かんでいます」と同じ島。絵は play.html と同じ場所の lives/000.webp〜。
// home.js が hmIslandHTML() で置き場所（.hmi-slot）を出し、ここで同じ列の要素をはめこむ。
// 30秒ごとの描き直しでも流れが止まったり最初に戻ったりしないよう、列の要素は1つだけ作って使い回す。
const HMI_L=[{"c":"in","n":"インド","t":"ラクナウ","g":"カヴィタ","a":0},{"c":"in","n":"インド","t":"ジャイプル","g":"ラクシュミ","a":45},{"c":"id","n":"インドネシア","t":"スラバヤ","g":"ワティ","a":14},{"c":"in","n":"インド","t":"ラクナウ","g":"ラヴィ","a":58},{"c":"cn","n":"中国","t":"鄭州","g":"慧","a":17},{"c":"cn","n":"中国","t":"鄭州","g":"涛","a":45},{"c":"cn","n":"中国","t":"合肥","g":"雪","a":17},{"c":"bd","n":"バングラデシュ","t":"ラジシャヒ","g":"ナスリン","a":46},{"c":"pk","n":"パキスタン","t":"ラホール","g":"ラービア","a":20},{"c":"id","n":"インドネシア","t":"マカッサル","g":"アンディ","a":47},{"c":"by","n":"ベラルーシ","t":"ゴメリ","g":"ユリア","a":28},{"c":"mx","n":"メキシコ","t":"モンテレイ","g":"ミゲル","a":0},{"c":"in","n":"インド","t":"コルカタ","g":"プージャ","a":1},{"c":"us","n":"アメリカ","t":"グランドラピッズ","g":"メリッサ","a":75},{"c":"fr","n":"フランス","t":"リヨン","g":"カミーユ","a":27},{"c":"br","n":"ブラジル","t":"レシフェ","g":"ブルーノ","a":68},{"c":"ve","n":"ベネズエラ","t":"カラカス","g":"パウラ","a":21},{"c":"pk","n":"パキスタン","t":"カラチ","g":"ムハンマド","a":1},{"c":"ru","n":"ロシア","t":"モスクワ","g":"ドミトリー","a":29},{"c":"cn","n":"中国","t":"青島","g":"燕","a":75},{"c":"bg","n":"ブルガリア","t":"ヴァルナ","g":"マヤ","a":44},{"c":"pe","n":"ペルー","t":"クスコ","g":"ガブリエラ","a":0},{"c":"in","n":"インド","t":"コルカタ","g":"スニタ","a":31},{"c":"cn","n":"中国","t":"東莞","g":"軍","a":3},{"c":"ng","n":"ナイジェリア","t":"エヌグ","g":"アダエゼ","a":1},{"c":"in","n":"インド","t":"ラクナウ","g":"マノージ","a":43},{"c":"eg","n":"エジプト","t":"ルクソール","g":"ハサン","a":0},{"c":"th","n":"タイ","t":"コンケン","g":"ワンペン","a":11},{"c":"us","n":"アメリカ","t":"アレンタウン","g":"ジェームズ","a":17},{"c":"in","n":"インド","t":"マドゥライ","g":"アミット","a":4},{"c":"ke","n":"ケニア","t":"キスム","g":"ピーター","a":17},{"c":"ma","n":"モロッコ","t":"マラケシュ","g":"ヌール","a":62},{"c":"ng","n":"ナイジェリア","t":"カノ","g":"イブラヒム","a":14},{"c":"ly","n":"リビア","t":"トリポリ","g":"イブラヒム","a":60},{"c":"mw","n":"マラウイ","t":"ブランタイヤ","g":"ムドゥドゥジ","a":18},{"c":"bd","n":"バングラデシュ","t":"ダッカ","g":"ジェスミン","a":58},{"c":"mg","n":"マダガスカル","t":"トアマシナ","g":"ヴォアヒランギ","a":52},{"c":"in","n":"インド","t":"ジャイプル","g":"プリヤ","a":37},{"c":"bd","n":"バングラデシュ","t":"チッタゴン","g":"シャヒーン","a":0},{"c":"pk","n":"パキスタン","t":"カラチ","g":"マルヤム","a":24},{"c":"bd","n":"バングラデシュ","t":"クルナ","g":"プロビル","a":62},{"c":"it","n":"イタリア","t":"パレルモ","g":"ジュゼッペ","a":40},{"c":"eg","n":"エジプト","t":"ルクソール","g":"ライラ","a":38},{"c":"mx","n":"メキシコ","t":"モンテレイ","g":"ホルヘ","a":1},{"c":"cn","n":"中国","t":"東莞","g":"斌","a":6},{"c":"ao","n":"アンゴラ","t":"ベンゲラ","g":"ジョアン","a":31},{"c":"pk","n":"パキスタン","t":"ラホール","g":"ザイン","a":7},{"c":"pl","n":"ポーランド","t":"ワルシャワ","g":"ミハウ","a":42},{"c":"kz","n":"カザフスタン","t":"シムケント","g":"ディナラ","a":37},{"c":"in","n":"インド","t":"ラクナウ","g":"サンジャイ","a":0},{"c":"in","n":"インド","t":"パトナ","g":"ネハ","a":49},{"c":"af","n":"アフガニスタン","t":"ヘラート","g":"シャフィク","a":11},{"c":"ua","n":"ウクライナ","t":"オデーサ","g":"セルゲイ","a":53},{"c":"th","n":"タイ","t":"チェンマイ","g":"スリヤー","a":15},{"c":"bd","n":"バングラデシュ","t":"シレット","g":"アニスル","a":0},{"c":"fr","n":"フランス","t":"パリ","g":"ソフィー","a":65},{"c":"gb","n":"イギリス","t":"マンチェスター","g":"マイケル","a":26},{"c":"ru","n":"ロシア","t":"サンクトペテルブルク","g":"ユリア","a":78},{"c":"gr","n":"ギリシャ","t":"アテネ","g":"パナギオティス","a":30},{"c":"cu","n":"キューバ","t":"ハバナ","g":"カルロス","a":0},{"c":"eg","n":"エジプト","t":"ギザ","g":"カリーム","a":31},{"c":"et","n":"エチオピア","t":"ハワサ","g":"アフメド","a":25},{"c":"cn","n":"中国","t":"合肥","g":"浩","a":73},{"c":"ve","n":"ベネズエラ","t":"カラカス","g":"ソフィア","a":31},{"c":"ng","n":"ナイジェリア","t":"イケジャ","g":"エメカ","a":70},{"c":"cn","n":"中国","t":"合肥","g":"麗","a":0},{"c":"cn","n":"中国","t":"長沙","g":"娟","a":42},{"c":"in","n":"インド","t":"ラクナウ","g":"アンジャリ","a":47},{"c":"pk","n":"パキスタン","t":"ファイサラバード","g":"ナーディア","a":8},{"c":"cn","n":"中国","t":"合肥","g":"強","a":57},{"c":"cn","n":"中国","t":"長沙","g":"婷","a":12},{"c":"tl","n":"東ティモール","t":"ディリ","g":"イザベル","a":14},{"c":"bd","n":"バングラデシュ","t":"シレット","g":"モスタファ","a":12},{"c":"co","n":"コロンビア","t":"ボゴタ","g":"ガブリエラ","a":16},{"c":"sd","n":"スーダン","t":"オムドゥルマン","g":"タリク","a":67},{"c":"cd","n":"コンゴ民主共和国","t":"キサンガニ","g":"ジャン","a":1},{"c":"lk","n":"スリランカ","t":"キャンディ","g":"シャミラ","a":56},{"c":"in","n":"インド","t":"ラクナウ","g":"スレシュ","a":0},{"c":"ke","n":"ケニア","t":"ナクル","g":"オチエン","a":0},{"c":"cn","n":"中国","t":"長沙","g":"静","a":25},{"c":"pk","n":"パキスタン","t":"ラホール","g":"ヒナ","a":66},{"c":"cn","n":"中国","t":"合肥","g":"勇","a":60},{"c":"cn","n":"中国","t":"長沙","g":"霞","a":1},{"c":"za","n":"南アフリカ","t":"ケープタウン","g":"タンディ","a":81},{"c":"pl","n":"ポーランド","t":"ヴロツワフ","g":"クシシュトフ","a":35},{"c":"id","n":"インドネシア","t":"スラバヤ","g":"シティ","a":88},{"c":"pe","n":"ペルー","t":"リマ","g":"フアン","a":1},{"c":"id","n":"インドネシア","t":"メダン","g":"アグス","a":0},{"c":"ru","n":"ロシア","t":"カザン","g":"アレクセイ","a":53},{"c":"us","n":"アメリカ","t":"セーラム","g":"ジョシュア","a":49},{"c":"in","n":"インド","t":"マドゥライ","g":"ラフル","a":9},{"c":"id","n":"インドネシア","t":"ジョグジャカルタ","g":"インダ","a":14},{"c":"cn","n":"中国","t":"長沙","g":"芳","a":58},{"c":"bd","n":"バングラデシュ","t":"クルナ","g":"タニア","a":52},{"c":"sl","n":"シエラレオネ","t":"フリータウン","g":"ジョセフ","a":10},{"c":"br","n":"ブラジル","t":"サルヴァドール","g":"ジョアン","a":2},{"c":"tz","n":"タンザニア","t":"ドドマ","g":"アキニ","a":1},{"c":"al","n":"アルバニア","t":"シュコダル","g":"エルヴィス","a":51},{"c":"in","n":"インド","t":"ラクナウ","g":"アルジュン","a":2},{"c":"af","n":"アフガニスタン","t":"ヘラート","g":"ハディージャ","a":1},{"c":"us","n":"アメリカ","t":"セーラム","g":"アシュリー","a":39},{"c":"np","n":"ネパール","t":"ラリトプル","g":"サントシュ","a":73},{"c":"fr","n":"フランス","t":"リヨン","g":"トマ","a":79},{"c":"in","n":"インド","t":"ラクナウ","g":"ヴィクラム","a":35},{"c":"ar","n":"アルゼンチン","t":"ロサリオ","g":"マティアス","a":1},{"c":"cd","n":"コンゴ民主共和国","t":"ムブジマイ","g":"グレース","a":36},{"c":"ao","n":"アンゴラ","t":"ルアンダ","g":"ルーカス","a":7},{"c":"ba","n":"ボスニア・ヘルツェゴビナ","t":"トゥズラ","g":"イヴァン","a":52},{"c":"in","n":"インド","t":"ラクナウ","g":"ラジェシュ","a":0},{"c":"in","n":"インド","t":"ラクナウ","g":"アニル","a":10},{"c":"tr","n":"トルコ","t":"ブルサ","g":"メルヴェ","a":17},{"c":"cn","n":"中国","t":"鄭州","g":"敏","a":64},{"c":"mm","n":"ミャンマー","t":"ネピドー","g":"スー・スー","a":20},{"c":"tr","n":"トルコ","t":"イスタンブール","g":"エリフ","a":59},{"c":"ng","n":"ナイジェリア","t":"ポートハーコート","g":"ザイナブ","a":13},{"c":"us","n":"アメリカ","t":"メイコン","g":"サラ","a":22},{"c":"eg","n":"エジプト","t":"ルクソール","g":"ヌール","a":55},{"c":"id","n":"インドネシア","t":"スラバヤ","g":"デディ","a":0},{"c":"ru","n":"ロシア","t":"カザン","g":"イリーナ","a":22},{"c":"bd","n":"バングラデシュ","t":"シレット","g":"カリム","a":35},{"c":"bd","n":"バングラデシュ","t":"チッタゴン","g":"スルタナ","a":25},{"c":"br","n":"ブラジル","t":"カンピーナス","g":"フェルナンダ","a":78},{"c":"vn","n":"ベトナム","t":"ホーチミン市","g":"ホアン・ロン","a":33},{"c":"in","n":"インド","t":"ラクナウ","g":"アシャ","a":0},{"c":"np","n":"ネパール","t":"ラリトプル","g":"ラクシュミ","a":49},{"c":"ua","n":"ウクライナ","t":"ドニプロ","g":"タチアナ","a":12},{"c":"tj","n":"タジキスタン","t":"ホジェンド","g":"アルマン","a":41},{"c":"cn","n":"中国","t":"東莞","g":"明","a":19},{"c":"bd","n":"バングラデシュ","t":"ダッカ","g":"ハビブル","a":48},{"c":"br","n":"ブラジル","t":"サルヴァドール","g":"ガブリエル","a":23},{"c":"tz","n":"タンザニア","t":"アルーシャ","g":"アグネス","a":43},{"c":"us","n":"アメリカ","t":"デイトン","g":"ジェニファー","a":30},{"c":"pe","n":"ペルー","t":"クスコ","g":"ダニエラ","a":33},{"c":"pk","n":"パキスタン","t":"ラホール","g":"アリー","a":86},{"c":"eg","n":"エジプト","t":"カイロ","g":"ザイナブ","a":0},{"c":"au","n":"オーストラリア","t":"ブリスベン","g":"ダニエル","a":41},{"c":"vn","n":"ベトナム","t":"ハノイ","g":"ドゥック・ミン","a":0},{"c":"gb","n":"イギリス","t":"リバプール","g":"ジョン","a":6},{"c":"mz","n":"モザンビーク","t":"ベイラ","g":"カタリーナ","a":1},{"c":"mx","n":"メキシコ","t":"オアハカ","g":"ルイス","a":0},{"c":"es","n":"スペイン","t":"バレンシア","g":"ホセ","a":13},{"c":"kr","n":"韓国","t":"仁川","g":"ハウン","a":12},{"c":"ru","n":"ロシア","t":"サンクトペテルブルク","g":"スヴェトラーナ","a":15},{"c":"pk","n":"パキスタン","t":"ペシャワール","g":"ビラール","a":44},{"c":"es","n":"スペイン","t":"バルセロナ","g":"ミゲル","a":25},{"c":"in","n":"インド","t":"パトナ","g":"ディーパ","a":0},{"c":"kz","n":"カザフスタン","t":"アルマトイ","g":"ジャスル","a":74},{"c":"ht","n":"ハイチ","t":"カパイシャン","g":"ジュリアン","a":1},{"c":"mx","n":"メキシコ","t":"オアハカ","g":"ハビエル","a":42},{"c":"ie","n":"アイルランド","t":"コーク","g":"マシュー","a":1},{"c":"my","n":"マレーシア","t":"ジョホールバル","g":"プリヤ","a":2},{"c":"id","n":"インドネシア","t":"マカッサル","g":"ジョコ","a":43},{"c":"tw","n":"台湾","t":"台南","g":"麗","a":10},{"c":"us","n":"アメリカ","t":"デイトン","g":"マシュー","a":37},{"c":"mx","n":"メキシコ","t":"オアハカ","g":"ホセ","a":36},{"c":"ge","n":"ジョージア","t":"トビリシ","g":"ケティ","a":15},{"c":"it","n":"イタリア","t":"ナポリ","g":"フランチェスカ","a":47},{"c":"vn","n":"ベトナム","t":"カントー","g":"ヴァン・フン","a":18},{"c":"eg","n":"エジプト","t":"カイロ","g":"ルブナ","a":20},{"c":"ve","n":"ベネズエラ","t":"マラカイボ","g":"ホセ","a":58},{"c":"us","n":"アメリカ","t":"エルパソ","g":"アマンダ","a":78},{"c":"ru","n":"ロシア","t":"サンクトペテルブルク","g":"ウラジーミル","a":32},{"c":"gb","n":"イギリス","t":"マンチェスター","g":"トーマス","a":91},{"c":"ph","n":"フィリピン","t":"イロイロ","g":"ノライダ","a":33},{"c":"br","n":"ブラジル","t":"ベロオリゾンテ","g":"ラリッサ","a":3},{"c":"gh","n":"ガーナ","t":"アクラ","g":"サミュエル","a":0},{"c":"gb","n":"イギリス","t":"グラスゴー","g":"ジェシカ","a":60},{"c":"dz","n":"アルジェリア","t":"アルジェ","g":"アイシャ","a":9},{"c":"id","n":"インドネシア","t":"ジョグジャカルタ","g":"ヌル","a":57},{"c":"in","n":"インド","t":"プネー","g":"ミーラ","a":18},{"c":"mw","n":"マラウイ","t":"リロングウェ","g":"ノムサ","a":64},{"c":"kp","n":"北朝鮮","t":"咸興","g":"ヨンヒ","a":57},{"c":"tn","n":"チュニジア","t":"チュニス","g":"ハーリド","a":0},{"c":"ye","n":"イエメン","t":"アデン","g":"ユーセフ","a":1},{"c":"ng","n":"ナイジェリア","t":"ポートハーコート","g":"ビソラ","a":0},{"c":"sy","n":"シリア","t":"アレッポ","g":"ルブナ","a":47},{"c":"tl","n":"東ティモール","t":"バウカウ","g":"アントニオ","a":0},{"c":"eg","n":"エジプト","t":"ルクソール","g":"マリアム","a":42},{"c":"id","n":"インドネシア","t":"バンドン","g":"ファジャル","a":5},{"c":"fi","n":"フィンランド","t":"トゥルク","g":"マグヌス","a":43},{"c":"cu","n":"キューバ","t":"カマグエイ","g":"セバスティアン","a":51},{"c":"tr","n":"トルコ","t":"ブルサ","g":"アリ","a":10},{"c":"tr","n":"トルコ","t":"アンカラ","g":"ビュシュラ","a":19},{"c":"nl","n":"オランダ","t":"ハーグ","g":"ルーカス","a":46},{"c":"cn","n":"中国","t":"東莞","g":"傑","a":64},{"c":"ma","n":"モロッコ","t":"フェズ","g":"ルブナ","a":20},{"c":"ir","n":"イラン","t":"タブリーズ","g":"シリン","a":74},{"c":"bd","n":"バングラデシュ","t":"シレット","g":"スミット","a":22},{"c":"in","n":"インド","t":"コルカタ","g":"ルクサナ","a":0},{"c":"ht","n":"ハイチ","t":"カパイシャン","g":"ジャン","a":37},{"c":"ci","n":"コートジボワール","t":"ヤムスクロ","g":"グレース","a":23},{"c":"tw","n":"台湾","t":"台南","g":"娟","a":2},{"c":"td","n":"チャド","t":"ムンドゥ","g":"アイサトゥ","a":1},{"c":"ml","n":"マリ","t":"モプティ","g":"モディボ","a":0},{"c":"ao","n":"アンゴラ","t":"ウアンボ","g":"マヌエル","a":34},{"c":"ir","n":"イラン","t":"マシュハド","g":"メヘディ","a":66},{"c":"kr","n":"韓国","t":"大田","g":"テヨン","a":21},{"c":"et","n":"エチオピア","t":"メケレ","g":"ケベデ","a":39},{"c":"id","n":"インドネシア","t":"マカッサル","g":"プトゥリ","a":68},{"c":"al","n":"アルバニア","t":"ティラナ","g":"ドリアン","a":0},{"c":"kr","n":"韓国","t":"釜山","g":"サンウ","a":60},{"c":"vn","n":"ベトナム","t":"ホーチミン市","g":"タイン・ホア","a":22},{"c":"ru","n":"ロシア","t":"モスクワ","g":"アンナ","a":59},{"c":"fr","n":"フランス","t":"リール","g":"クロエ","a":42},{"c":"ng","n":"ナイジェリア","t":"ポートハーコート","g":"ハウワ","a":1},{"c":"ke","n":"ケニア","t":"モンバサ","g":"メアリー","a":0},{"c":"af","n":"アフガニスタン","t":"カブール","g":"ハミド","a":36},{"c":"pk","n":"パキスタン","t":"ファイサラバード","g":"イムラン","a":34},{"c":"ua","n":"ウクライナ","t":"ドニプロ","g":"アンナ","a":39},{"c":"jp","n":"日本","t":"北海道旭川市","g":"さくら","a":22},{"c":"cn","n":"中国","t":"合肥","g":"磊","a":18},{"c":"lk","n":"スリランカ","t":"ネゴンボ","g":"チャミラ","a":24},{"c":"ru","n":"ロシア","t":"サンクトペテルブルク","g":"ミハイル","a":49},{"c":"th","n":"タイ","t":"コンケン","g":"アーティット","a":31},{"c":"de","n":"ドイツ","t":"ニュルンベルク","g":"レーナ","a":79},{"c":"br","n":"ブラジル","t":"レシフェ","g":"パウロ","a":57},{"c":"us","n":"アメリカ","t":"アレンタウン","g":"ジェシカ","a":42},{"c":"kh","n":"カンボジア","t":"プノンペン","g":"サムナン","a":62},{"c":"cm","n":"カメルーン","t":"ヤウンデ","g":"クリスティーヌ","a":0},{"c":"mm","n":"ミャンマー","t":"バゴー","g":"テイン・トゥン","a":0},{"c":"ve","n":"ベネズエラ","t":"バレンシア","g":"アンドレス","a":41},{"c":"ph","n":"フィリピン","t":"バギオ","g":"ロウェナ","a":3},{"c":"et","n":"エチオピア","t":"ハワサ","g":"モハメド","a":1},{"c":"za","n":"南アフリカ","t":"ケープタウン","g":"ツェポ","a":6},{"c":"th","n":"タイ","t":"コンケン","g":"ソムチャイ","a":0},{"c":"pk","n":"パキスタン","t":"カラチ","g":"アフメド","a":37},{"c":"us","n":"アメリカ","t":"デイトン","g":"ケヴィン","a":53},{"c":"ru","n":"ロシア","t":"カザン","g":"ナタリア","a":28},{"c":"sn","n":"セネガル","t":"トゥーバ","g":"モディボ","a":2},{"c":"ci","n":"コートジボワール","t":"アビジャン","g":"ウスマン","a":20},{"c":"bo","n":"ボリビア","t":"サンタクルス","g":"カルロス","a":2},{"c":"es","n":"スペイン","t":"マドリード","g":"アントニオ","a":41},{"c":"us","n":"アメリカ","t":"エルパソ","g":"ミシェル","a":73},{"c":"id","n":"インドネシア","t":"メダン","g":"リズキ","a":0},{"c":"kr","n":"韓国","t":"釜山","g":"ウンジ","a":4},{"c":"et","n":"エチオピア","t":"バハルダール","g":"ゲタチュウ","a":23},{"c":"ye","n":"イエメン","t":"タイズ","g":"ライラ","a":0},{"c":"ru","n":"ロシア","t":"モスクワ","g":"セルゲイ","a":7},{"c":"co","n":"コロンビア","t":"バランキージャ","g":"カルロス","a":45},{"c":"ma","n":"モロッコ","t":"マラケシュ","g":"ハディージャ","a":11},{"c":"ua","n":"ウクライナ","t":"オデーサ","g":"ナタリア","a":21},{"c":"mx","n":"メキシコ","t":"モンテレイ","g":"ソフィア","a":55},{"c":"us","n":"アメリカ","t":"メイコン","g":"デイヴィッド","a":45},{"c":"mm","n":"ミャンマー","t":"マンダレー","g":"ミョー・ミン","a":16},{"c":"gh","n":"ガーナ","t":"クマシ","g":"エスター","a":59},{"c":"jp","n":"日本","t":"久留米市","g":"香織","a":60},{"c":"cd","n":"コンゴ民主共和国","t":"キサンガニ","g":"クリスティーヌ","a":1},{"c":"ug","n":"ウガンダ","t":"グル","g":"デヴィッド","a":37},{"c":"jp","n":"日本","t":"大阪府堺市","g":"修","a":0},{"c":"sl","n":"シエラレオネ","t":"ボー","g":"アブバカル","a":26},{"c":"sd","n":"スーダン","t":"ハルツーム","g":"マフムード","a":0},{"c":"mw","n":"マラウイ","t":"ブランタイヤ","g":"ブレッシング","a":23},{"c":"ph","n":"フィリピン","t":"マニラ首都圏ケソン市","g":"リザ","a":9},{"c":"id","n":"インドネシア","t":"メダン","g":"エコ","a":58},{"c":"mx","n":"メキシコ","t":"メリダ","g":"カルロス","a":13},{"c":"et","n":"エチオピア","t":"ハワサ","g":"ハナ","a":2},{"c":"za","n":"南アフリカ","t":"プレトリア","g":"ピーター","a":13},{"c":"ru","n":"ロシア","t":"モスクワ","g":"アンドレイ","a":21},{"c":"il","n":"イスラエル","t":"テルアビブ","g":"アヴラハム","a":32},{"c":"mm","n":"ミャンマー","t":"ネピドー","g":"モー・モー","a":58},{"c":"es","n":"スペイン","t":"セビリア","g":"パウラ","a":78},{"c":"bf","n":"ブルキナファソ","t":"ワガドゥグー","g":"ファトゥマタ","a":0},{"c":"tz","n":"タンザニア","t":"ムワンザ","g":"グレース","a":43},{"c":"mx","n":"メキシコ","t":"グアダラハラ","g":"ダニエラ","a":84},{"c":"ir","n":"イラン","t":"マシュハド","g":"ファテメ","a":41},{"c":"id","n":"インドネシア","t":"マカッサル","g":"ブディ","a":2},{"c":"sy","n":"シリア","t":"ホムス","g":"アリ","a":33},{"c":"ao","n":"アンゴラ","t":"ベンゲラ","g":"ベアトリス","a":6},{"c":"iq","n":"イラク","t":"バグダッド","g":"ファーティマ","a":41},{"c":"et","n":"エチオピア","t":"バハルダール","g":"アベベ","a":0},{"c":"cd","n":"コンゴ民主共和国","t":"キンシャサ","g":"ジョゼフ","a":53},{"c":"pk","n":"パキスタン","t":"ファイサラバード","g":"ファイサル","a":9},{"c":"mx","n":"メキシコ","t":"プエブラ","g":"マリア","a":64},{"c":"sa","n":"サウジアラビア","t":"リヤド","g":"ヤスミン","a":20},{"c":"id","n":"インドネシア","t":"メダン","g":"スリ","a":53},{"c":"vn","n":"ベトナム","t":"ハイフォン","g":"クアン・フイ","a":21},{"c":"bd","n":"バングラデシュ","t":"シレット","g":"プリヤンカ","a":57},{"c":"ne","n":"ニジェール","t":"マラディ","g":"アミナタ","a":20},{"c":"it","n":"イタリア","t":"ミラノ","g":"マッテオ","a":35},{"c":"pg","n":"パプアニューギニア","t":"ポートモレスビー","g":"セミシ","a":32},{"c":"ae","n":"アラブ首長国連邦","t":"シャルジャ","g":"アイシャ","a":58},{"c":"tz","n":"タンザニア","t":"ムワンザ","g":"ジェーン","a":43},{"c":"ye","n":"イエメン","t":"アデン","g":"イブラヒム","a":6},{"c":"pg","n":"パプアニューギニア","t":"ポートモレスビー","g":"サロメ","a":49},{"c":"jp","n":"日本","t":"石巻市","g":"浩二","a":46},{"c":"np","n":"ネパール","t":"ラリトプル","g":"カマラ","a":18},{"c":"jp","n":"日本","t":"大阪府堺市","g":"悠斗","a":22},{"c":"mu","n":"モーリシャス","t":"ポートルイス","g":"ダニエル","a":21},{"c":"kp","n":"北朝鮮","t":"開城","g":"ソンオク","a":58},{"c":"nl","n":"オランダ","t":"ユトレヒト","g":"ティム","a":31},{"c":"br","n":"ブラジル","t":"サルヴァドール","g":"マルコス","a":14},{"c":"ng","n":"ナイジェリア","t":"ポートハーコート","g":"チネドゥ","a":71},{"c":"et","n":"エチオピア","t":"ハワサ","g":"ソロモン","a":25},{"c":"sd","n":"スーダン","t":"ハルツーム","g":"ルブナ","a":41},{"c":"it","n":"イタリア","t":"トリノ","g":"マルコ","a":75},{"c":"gh","n":"ガーナ","t":"クマシ","g":"ジョセフ","a":40},{"c":"nl","n":"オランダ","t":"ロッテルダム","g":"フェリックス","a":7},{"c":"pk","n":"パキスタン","t":"カラチ","g":"ターリク","a":12},{"c":"sl","n":"シエラレオネ","t":"フリータウン","g":"アマ","a":44},{"c":"mm","n":"ミャンマー","t":"マンダレー","g":"ニー・ニー","a":21},{"c":"jp","n":"日本","t":"広島","g":"良法","a":13,"f":1},{"c":"jp","n":"日本","t":"広島","g":"涼","a":6,"f":1},{"c":"jp","n":"日本","t":"埼玉","g":"みどり","a":17,"f":1},{"c":"jp","n":"日本","t":"東京","g":"みやこ","a":9,"f":1},{"c":"jp","n":"日本","t":"滋賀","g":"有花","a":3,"f":1},{"c":"jp","n":"日本","t":"滋賀","g":"有希","a":3,"f":1},{"c":"jp","n":"日本","t":"宮古島","g":"ゆきい","a":49,"f":1},{"c":"jp","n":"日本","t":"東京","g":"麻美","a":16,"f":1},{"c":"us","n":"米国","t":"NY","g":"健太郎","a":41,"f":1},{"c":"jp","n":"日本","t":"広島","g":"奈津子","a":21,"f":1},{"c":"jp","n":"日本","t":"東京","g":"ゆい","a":23,"f":1},{"c":"jp","n":"日本","t":"宮城","g":"霜子","a":25,"f":1},{"c":"jp","n":"日本","t":"伊勢","g":"巧真","a":9,"f":1},{"c":"jp","n":"日本","t":"東京","g":"由美子","a":36,"f":1},{"c":"jp","n":"日本","t":"広島","g":"京子","a":31,"f":1},{"c":"jp","n":"日本","t":"東京","g":"志津","a":27,"f":1},{"c":"jp","n":"日本","t":"東京","g":"智美","a":13,"f":1},{"c":"jp","n":"日本","t":"和歌山","g":"美保","a":38,"f":1},{"c":"jp","n":"日本","t":"宮古島","g":"ミツ","a":17,"f":1},{"c":"jp","n":"日本","t":"宮古島","g":"豊","a":49,"f":1},{"c":"jp","n":"日本","t":"神奈川","g":"祥子","a":32,"f":1},{"c":"jp","n":"日本","t":"千葉","g":"とも","a":23,"f":1},{"c":"jp","n":"日本","t":"東京","g":"直子","a":23,"f":1},{"c":"jp","n":"日本","t":"神楽坂","g":"玲子","a":23,"f":1},{"c":"jp","n":"日本","t":"京都","g":"真里子","a":33,"f":1},{"c":"jp","n":"日本","t":"愛知","g":"弘美","a":37,"f":1},{"c":"jp","n":"日本","t":"滋賀","g":"義之","a":33,"f":1},{"c":"jp","n":"日本","t":"東京","g":"千明","a":17,"f":1},{"c":"jp","n":"日本","t":"大分","g":"昌世","a":36,"f":1},{"c":"jp","n":"日本","t":"東京","g":"靖子","a":17,"f":1},{"c":"jp","n":"日本","t":"山形","g":"ちとせ","a":35,"f":1},{"c":"jp","n":"日本","t":"宮城","g":"幸子","a":9,"f":1},{"c":"jp","n":"日本","t":"静岡","g":"明美","a":32,"f":1},{"c":"jp","n":"日本","t":"東京","g":"俊樹","a":40,"f":1},{"c":"gb","n":"イギリス","t":"London","g":"友江","a":"７","f":1},{"c":"jp","n":"日本","t":"愛知","g":"hp.miharu","a":20,"f":1},{"c":"jp","n":"日本","t":"東京","g":"晶子","a":33,"f":1},{"c":"jp","n":"日本","t":"東京","g":"克彦","a":25,"f":1},{"c":"jp","n":"日本","t":"東京","g":"美香","a":18,"f":1},{"c":"jp","n":"日本","t":"宮古島","g":"ヒーロー","a":21,"f":1},{"c":"jp","n":"日本","t":"宮古島","g":"剛","a":29,"f":1},{"c":"jp","n":"日本","t":"東京","g":"前田悟","a":49,"f":1},{"c":"jp","n":"日本","t":"宮古島","g":"恵美子","a":13,"f":1},{"c":"jp","n":"日本","t":"沖縄","g":"匡","a":10,"f":1},{"c":"jp","n":"日本","t":"愛知","g":"紗代","a":24,"f":1},{"c":"jp","n":"日本","t":"東京","g":"静","a":31,"f":1},{"c":"jp","n":"日本","t":"千葉","g":"恵子","a":37,"f":1}];
let _hmiEl=null;
function hmIslandHTML(){ return '<div class="hmi-slot"></div>'; }
const HMI_MUFO='<svg viewBox="0 0 320 220" aria-hidden="true"><g class="hmi-mu hmi-mu1"><g transform="translate(70 34) scale(1.5)"><polygon class="hmi-beam" points="-5,4 5,4 11,26 -11,26" fill="#FFF6B0" opacity=".3"/><g><ellipse cx="0" cy="2" rx="13" ry="4.2" fill="#C9D2DD"/><ellipse cx="0" cy="1" rx="13" ry="3" fill="#E8ECF7"/><path d="M-6,0 A6,6 0 0 1 6,0 Z" fill="#9FE6F7"/><circle class="hmi-ufo-l" style="animation-delay:0.0s" cx="-9" cy="3" r="1.3" fill="#FFE27A"/><circle class="hmi-ufo-l" style="animation-delay:0.2s" cx="-3" cy="3" r="1.3" fill="#F7A8E0"/><circle class="hmi-ufo-l" style="animation-delay:0.4s" cx="3" cy="3" r="1.3" fill="#7CF2E8"/><circle class="hmi-ufo-l" style="animation-delay:0.6000000000000001s" cx="9" cy="3" r="1.3" fill="#FFE27A"/></g></g></g><g class="hmi-mu hmi-mu2"><g transform="translate(250 22) scale(1.1)"><g><ellipse cx="0" cy="2" rx="13" ry="4.2" fill="#C9D2DD"/><ellipse cx="0" cy="1" rx="13" ry="3" fill="#FFE3F2"/><path d="M-6,0 A6,6 0 0 1 6,0 Z" fill="#9FE6F7"/><circle class="hmi-ufo-l" style="animation-delay:0.0s" cx="-9" cy="3" r="1.3" fill="#7CF2E8"/><circle class="hmi-ufo-l" style="animation-delay:0.2s" cx="-3" cy="3" r="1.3" fill="#FFE27A"/><circle class="hmi-ufo-l" style="animation-delay:0.4s" cx="3" cy="3" r="1.3" fill="#F7A8E0"/><circle class="hmi-ufo-l" style="animation-delay:0.6000000000000001s" cx="9" cy="3" r="1.3" fill="#7CF2E8"/></g></g></g><g class="hmi-mu hmi-mu3"><g transform="translate(180 12) scale(.8)"><g><ellipse cx="0" cy="2" rx="13" ry="4.2" fill="#C9D2DD"/><ellipse cx="0" cy="1" rx="13" ry="3" fill="#E3FFF0"/><path d="M-6,0 A6,6 0 0 1 6,0 Z" fill="#9FE6F7"/><circle class="hmi-ufo-l" style="animation-delay:0.0s" cx="-9" cy="3" r="1.3" fill="#F7A8E0"/><circle class="hmi-ufo-l" style="animation-delay:0.2s" cx="-3" cy="3" r="1.3" fill="#7CF2E8"/><circle class="hmi-ufo-l" style="animation-delay:0.4s" cx="3" cy="3" r="1.3" fill="#FFE27A"/><circle class="hmi-ufo-l" style="animation-delay:0.6000000000000001s" cx="9" cy="3" r="1.3" fill="#F7A8E0"/></g></g></g></svg>';
function hmiBuild(){
  const wrap=document.createElement('section'); wrap.className='hmi'; wrap.setAttribute('aria-label','いろんな国の人生');
  wrap.innerHTML='<p class="hmi-title">いろんな国の人生が、空に浮かんでいます</p><div class="hmi-view"><div class="hmi-track"></div></div>';
  const track=wrap.querySelector('.hmi-track');
  const mix=a=>{ for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
  // v157: 342人ぜんいんを1周ずつ、かたよりなく流す（同じ国が続かないように並べ、1周したら並べなおす。リロードしても続きから）
  const deal=()=>{ const by={}; mix(HMI_L.map((x,i)=>i)).forEach(i=>{ (by[HMI_L[i].c]=by[HMI_L[i].c]||[]).push(i); }); const out=[]; let last=null;
    while(out.length<HMI_L.length){ const ks=Object.keys(by).filter(c=>by[c].length); const ok=ks.filter(c=>c!==last); const pool=ok.length?ok:ks; let tot=0; pool.forEach(c=>tot+=by[c].length); let r=Math.random()*tot, c=pool[0]; for(const q of pool){ r-=by[q].length; if(r<0){ c=q; break; } } out.push(by[c].pop()); last=c; } return out; };
  let deck=null, dp=0; try{ const sv=JSON.parse(localStorage.getItem('hmiDeck')||'null'); if(sv&&sv.n===HMI_L.length&&Array.isArray(sv.d)&&sv.d.length===HMI_L.length){ deck=sv.d; dp=sv.p|0; } }catch(e){}
  if(!deck){ deck=deal(); dp=0; }
  const save=()=>{ try{ localStorage.setItem('hmiDeck',JSON.stringify({n:HMI_L.length,d:deck,p:dp})); }catch(e){} };
  let next=0;
  const pick=()=>{ let k; if(next%24===13){ next++; return -2; } if(typeof hmipMake==='function'&&next%4===3){ next++; return -1; } if(dp>=deck.length){ deck=deal(); dp=0; } k=deck[dp++]; save(); next++; return k; };
  const fill=fig=>{ const k=pick(), img=fig.querySelector('img'), pv=fig.querySelector('.hmi-pet');
    if(k===-2){ try{ const o=hmiAlien(Math.random); pv.innerHTML=o.svg; pv.hidden=false; img.hidden=true; img.removeAttribute('src'); fig.querySelector('b').textContent=o.kind==='under'?'地底人 3人':'宇宙人 3人'; fig.querySelector('span').textContent=o.star; fig.classList.add('hmi-is-pet'); return; }catch(e){} }
    if(k<0){ try{ const o=hmipMake(Math.random,false); pv.innerHTML=hmipSVG(o); pv.hidden=false; img.hidden=true; img.removeAttribute('src'); fig.querySelector('b').textContent=o.group?HMIP_GNAME[o.kind]+' '+o.cnt+'匹':o.name+' '+o.age+'歳'; fig.querySelector('span').textContent=o.n+(o.t?'・'+o.t:''); fig.classList.add('hmi-is-pet'); return; }catch(e){} }
    if(pv){ pv.hidden=true; pv.innerHTML=''; } img.hidden=false; fig.classList.remove('hmi-is-pet'); const kk=k<0?0:k, x=HMI_L[kk];
    img.src='lives/'+('00'+kk).slice(-3)+'.webp'; img.alt=x.n+'で暮らす'+x.g+'、'+x.a+'歳';
    fig.querySelector('b').textContent=x.g+' '+x.a+'歳'; fig.querySelector('span').textContent=x.n+(x.t?'・'+x.t:'');
    // v158: ミツさんの島には、UFOが飛んでいる
    let mu=fig.querySelector('.hmi-mufo'); if(x.g==='ミツ'&&x.t==='宮古島'){ if(!mu){ mu=document.createElement('div'); mu.className='hmi-mufo'; mu.innerHTML=HMI_MUFO; fig.insertBefore(mu,fig.querySelector('figcaption')); } } else if(mu) mu.remove(); };
  const make=()=>{ const f=document.createElement('figure'); f.className='hmi-isle';
    f.innerHTML='<img decoding="async" width="320" height="220" alt=""><div class="hmi-pet" hidden></div><figcaption><b></b><span></span></figcaption>';
    f.querySelector('img').addEventListener('error',()=>{ wrap.classList.add('hmi-off'); }); fill(f); return f; };
  const need=Math.ceil((window.innerWidth||1200)/120)+3; for(let n=0;n<need;n++) track.appendChild(make());
  // 「動きを減らす」設定でも、ゆっくり流れ続ける（紹介サイトと同じ）
  const reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let x=0, last=0; const speed=reduce?20:32;
  // 軽くする：見えている時だけ動かす。島の幅は毎フレーム測らず、覚えておく（携帯で重くならないように）
  /* v178.220 速さ：動きはスマホの絵の部品（GPU）にまかせる（形と速さは前と同じ）。島1つ分 進んだら、先頭の島をうしろへ回して次へ */
  let vis=true, anim=null, fw=0;
  const hmiRun=()=>{ try{ if(anim&&anim.play&&anim.playState==='paused'){ if(vis&&!document.hidden) anim.play(); return; } if(anim||!vis||document.hidden) return; const first=track.firstElementChild; if(!first) return;
      if(!fw) fw=first.offsetWidth; if(!fw){ setTimeout(hmiRun,700); return; }
      if(-x>=fw){ x+=fw; track.appendChild(first); fill(first); fw=0; track.style.transform='translate3d('+x.toFixed(2)+'px,0,0)'; hmiRun(); return; }
      const to=-fw, dur=Math.max(50,(x-to)/speed*1000);
      if(!track.animate){ /* 古いブラウザ：前と同じ毎コマの動き */ let last=0; const step=t=>{ const dt=last?Math.min(.1,(t-last)/1000):0; last=t; if(vis&&!document.hidden){ x-=speed*dt; if(-x>=fw){ x+=fw; track.appendChild(track.firstElementChild); fill(track.lastElementChild); fw=track.firstElementChild?track.firstElementChild.offsetWidth:0; } track.style.transform='translate3d('+x.toFixed(2)+'px,0,0)'; } requestAnimationFrame(step); }; anim={}; requestAnimationFrame(step); return; }
      const a=track.animate([{ transform:'translate3d('+x.toFixed(2)+'px,0,0)' },{ transform:'translate3d('+to+'px,0,0)' }],{ duration:dur, easing:'linear', fill:'forwards' }); anim=a;
      a.onfinish=()=>{ if(anim!==a) return; x=0; track.appendChild(first); fill(first); fw=0; track.style.transform='translate3d(0px,0,0)'; anim=null; try{ a.cancel(); }catch(_){} hmiRun(); };
    }catch(e){ anim=null; } };
  const hmiHold=()=>{ try{ if(anim&&anim.pause&&anim.playState==='running') anim.pause(); }catch(e){} };
  try{ new IntersectionObserver(es=>{ vis=es[es.length-1].isIntersecting; if(vis) hmiRun(); else hmiHold(); }).observe(wrap); }catch(e){}
  document.addEventListener('visibilitychange',()=>{ if(document.hidden) hmiHold(); else hmiRun(); });
  setTimeout(hmiRun,0);
  return wrap;
}
function hmiPlace(){ try{ const app=document.getElementById('app'); if(!app) return;
  let slot=app.querySelector('.hmi-slot');
  // home.js に口がまだ無い版でも、ホームのいちばん上に出す
  if(!slot&&typeof page!=='undefined'&&page==='home'&&!viewing){ const home=app.querySelector('.home'); if(home){ slot=document.createElement('div'); slot.className='hmi-slot'; home.prepend(slot); } }
  if(!slot) return;
  if(!_hmiEl) _hmiEl=hmiBuild();
  slot.appendChild(_hmiEl);
}catch(e){ console.warn('[hmi]',e); } }
(function(){ if(typeof render1!=='function') return; const _r=render1; render1=function(){ const r=_r.apply(this,arguments); hmiPlace(); return r; }; })();
setTimeout(hmiPlace,0);
(function(){ const s=document.createElement('style'); s.textContent=`
.hmi{ margin:14px -6px 2px; padding:12px 0 4px; border-radius:22px; background:linear-gradient(180deg,#BFE3F7,#E3F3FC); overflow:hidden; }
.hmi.hmi-off{ display:none; }
.hmi-title{ margin:0 0 4px; padding-inline:14px; text-align:center; font-family:var(--round,inherit); font-weight:700; font-size:clamp(13px,3.6vw,16px); letter-spacing:.08em; color:#22304D; }
.hmi-view{ overflow:hidden; }
.hmi-track{ display:flex; width:max-content; will-change:transform; }
.hmi-isle{ margin:0; flex:none; width:clamp(120px,30vw,190px); text-align:center; position:relative; } .hmi-mufo{ position:absolute; left:0; top:0; width:100%; aspect-ratio:320/220; pointer-events:none; } .hmi-mufo svg{ width:100%; height:100%; overflow:visible; } @keyframes hmiMu1{ 0%,100%{ transform:translate(0,0) } 30%{ transform:translate(40px,-6px) } 60%{ transform:translate(14px,8px) } } @keyframes hmiMu2{ 0%,100%{ transform:translate(0,0) } 40%{ transform:translate(-50px,10px) } 70%{ transform:translate(-20px,-4px) } } @keyframes hmiMu3{ 0%,100%{ transform:translate(0,0) } 50%{ transform:translate(30px,6px) } } .hmi-mu1{ animation:hmiMu1 6s ease-in-out infinite; } .hmi-mu2{ animation:hmiMu2 8s ease-in-out infinite; } .hmi-mu3{ animation:hmiMu3 5s ease-in-out infinite; } @keyframes hmiBeam{ 0%,100%{ opacity:.12 } 50%{ opacity:.45 } } .hmi-beam{ animation:hmiBeam 2.4s ease-in-out infinite; } @keyframes hmiUfoL{ 0%,100%{ opacity:1 } 50%{ opacity:.3 } } .hmi-ufo-l{ animation:hmiUfoL 1s steps(2) infinite; }
.hmi-pet svg{ display:block; width:100%; height:auto; aspect-ratio:320/220; animation:hmiFloat 5s ease-in-out infinite; } .hmi-isle img[hidden],.hmi-pet[hidden]{ display:none; }
.hmi-isle img{ display:block; width:100%; height:auto; aspect-ratio:320/220; animation:hmiFloat 5s ease-in-out infinite; }
.hmi-isle:nth-child(3n+1) img{ animation-delay:-1.6s; } .hmi-isle:nth-child(3n+2) img{ animation-delay:-3.1s; }
@keyframes hmiFloat{ 0%,100%{ transform:translateY(0); } 50%{ transform:translateY(-7px); } }
.hmi-isle figcaption{ display:inline-grid; justify-items:center; max-width:94%; margin-top:-18px; position:relative; padding:3px 10px 2px; border-radius:12px; background:#fff; box-shadow:0 3px 0 #D3E3F1; font-size:10.5px; line-height:1.45; color:#22304D; }
.hmi-isle figcaption b,.hmi-isle figcaption span{ display:block; max-width:100%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.hmi-isle figcaption b{ font-size:12px; font-weight:700; }
.hmi-isle figcaption span{ color:#5D6B85; }
.hmi + .osm, .hmi-slot + .osm, .hmi-slot + .hm-hint{ margin-top:12px; }
`; document.head.appendChild(s); })();

// v154: 宇宙人だけの島（3人）。星の名前は、このゲームの中だけの名前
// v157: 宇宙人の島は3種類（プレアデス星団・シリウス・地底人）。ときどきだけ流れてくる
let _hmiAk=Math.floor(Math.random()*3);
function hmiAlien(rnd){ const kind=['pleiades','sirius','under'][(_hmiAk++)%3]; const S=bkScene(); const pick=a=>a[Math.floor(rnd()*a.length)];
  const T={ pleiades:{ top:'#E9E6FB', s1:'#9C8CF2', s2:'#B7AAF5', s3:'#CFC6FA', cols:['#BFE4FF','#E8ECFF','#C9D8FF'], ant:'#FFE27A', label:'プレアデス星団　440光年　天の川銀河　牡牛座方向', ufo:'#E8ECF7' },
    sirius:{ top:'#BFEAF2', s1:'#3E7FA8', s2:'#5BA6D8', s3:'#7CC8F2', cols:['#6FC8F2','#7DDBC8','#9FB4F2'], ant:'#9FE6F7', label:'シリウス', ufo:'#CFE6F7' },
    under:{ top:'#8C7A6A', s1:'#4E4038', s2:'#6A5848', s3:'#7E6A58', cols:['#C9C2B8','#B9A88E','#A8B3A0'], ant:'#F2A65A', label:'地底の世界', ufo:null } }[kind];
  S.box(-.9,-.6,-2.0,1.8,1.2,.5,T.s1); S.box(-1.35,-1.0,-1.5,2.7,2.0,.55,T.s2); S.box(-1.7,-1.3,-.95,3.4,2.6,.6,T.s3); S.box(-1.7,-1.3,-.35,3.4,2.6,.35,T.top);
  if(kind==='pleiades'){ // 光のクリスタルの塔が7本（7つの星にちなんで）
    [[-1.6,-1.25,1.9],[-1.15,-1.25,1.3],[-.7,-1.25,2.2],[-.25,-1.25,1.5],[.25,-1.25,2.5],[.75,-1.25,1.6],[1.25,-1.25,1.1]].forEach(([x,y,h],i)=>{ S.begin(x+y-1); S.box(x,y,0,.32,.32,h,i%2?'#DCE4FF':'#C9D8FF'); S.box(x+.06,y+.06,h,.2,.2,.3,'#FFFFFF'); S.box(x+.11,y+.11,h+.3,.1,.1,.18,'#FFE27A'); S.end(); });
    S.begin(-.5); S.box(-1.2,-.85,0,2.6,.25,.12,'#FFFFFF'); S.end();
    const st=S.p(-.3,-1.2,3.6); S.deco(998,`<g class="hmi-sky">${[[0,0],[7,-3],[13,1],[5,5],[-6,3],[19,-2],[10,8]].map(([x,y],i)=>`<path class="hmi-tw" style="animation-delay:${i*.3}s" d="M${(st[0]+x).toFixed(1)},${(st[1]+y-2.4).toFixed(1)} l.8,1.6 1.6,.8 -1.6,.8 -.8,1.6 -.8,-1.6 -1.6,-.8 1.6,-.8z" fill="#FFF6C8"/>`).join('')}</g>`); }
  if(kind==='sirius'){ // 青いピラミッドと、水の広場、白い塔
    S.begin(-3); for(let k=0;k<5;k++) S.box(-1.65+k*.13,-1.28+k*.13,k*.32,1.3-k*.26,1.3-k*.26,.32,k%2?'#5BA6D8':'#7CC8F2'); S.box(-1.06,-.69,1.6,.12,.12,.25,'#FFFFFF'); S.end();
    S.begin(-1.2); S.box(.3,-1.28,0,.45,.45,2.1,'#F2F8FC'); S.box(.22,-1.36,2.1,.6,.6,.12,'#9FE6F7'); S.box(.42,-1.16,2.22,.2,.2,.45,'#FFFFFF'); S.end();
    S.begin(-.6); S.box(.95,-1.2,0,.75,.8,.12,'#4FA3C8'); S.box(1.02,-1.13,.12,.6,.65,.02,'#9FE6F7'); S.box(1.25,-.9,.14,.12,.12,.4,'#BFEFFF'); S.end();
    const st=S.p(-1.3,-1.3,3.5); S.deco(998,`<g class="hmi-sky"><path class="hmi-tw" d="M${st[0].toFixed(1)},${(st[1]-6).toFixed(1)} l1.6,4.4 4.4,1.6 -4.4,1.6 -1.6,4.4 -1.6,-4.4 -4.4,-1.6 4.4,-1.6z" fill="#FFFFFF"/><circle cx="${st[0].toFixed(1)}" cy="${st[1].toFixed(1)}" r="5" fill="#BFE4FF" opacity=".5"/></g>`); }
  if(kind==='under'){ // 洞くつのアーチ・光るきのこ・オレンジの結晶・ランタン
    S.begin(-3.5); S.box(-1.7,-1.3,0,.5,.6,1.5,'#5E5048'); S.box(.2,-1.3,0,.5,.6,1.5,'#5E5048'); S.box(-1.7,-1.3,1.5,2.4,.6,.5,'#6A5A50'); S.box(-1.2,-1.28,0,1.4,.02,1.5,'#2B2320'); S.end();
    S.begin(-1); S.box(.95,-1.25,0,.25,.25,.9,'#F2A65A'); S.box(1.25,-1.15,0,.2,.2,.6,'#F7C46A'); S.box(1.45,-1.25,0,.18,.18,.45,'#F2A65A'); S.end();
    [[-1.5,.9],[1.3,.8],[1.45,-.2],[-.6,1.05]].forEach(([x,y],i)=>{ S.begin(x+y+2); S.box(x+.08,y+.08,0,.1,.1,.3,'#E8DCC8'); S.box(x-.05,y-.05,.3,.36,.36,.14,i%2?'#7CF2E8':'#B79CF2'); S.end(); });
    S.begin(-.2); S.box(-.6,-.8,0,.06,.06,1.1,'#3A3A3A'); S.box(-.68,-.88,1.1,.22,.22,.22,'#FFE27A'); S.box(.75,-.6,0,.06,.06,1.1,'#3A3A3A'); S.box(.67,-.68,1.1,.22,.22,.22,'#FFE27A'); S.end(); }
  // 宇宙人3人
  const xs=[[-1.35,.65],[-.25,.4],[.85,.25]];
  xs.forEach(([x,y],i)=>{ const c=T.cols[i%3]; const big=kind==='under'; S.begin(x+y+4);
    S.box(x,y,0,.14,.14,.3,bkShade(c,.85)); S.box(x+.26,y,0,.14,.14,.3,bkShade(c,.85));
    S.box(x-.02,y-.02,.3,.44,.36,.4,kind==='pleiades'?'#FFFFFF':c);
    S.box(x-.1,y-.08,.7,.6,.5,.48,c,p=>{ const e1=p(x+.08,y+.42,1.0), e2=p(x+.34,y+.42,1.0); const w=big?4.6:3.6, h=big?5.4:4.4; return `<rect x="${e1[0].toFixed(1)}" y="${e1[1].toFixed(1)}" width="${w}" height="${h}" rx="1.2" fill="#1E1A2E"/><rect x="${e2[0].toFixed(1)}" y="${e2[1].toFixed(1)}" width="${w}" height="${h}" rx="1.2" fill="#1E1A2E"/><rect x="${(e1[0]+.8).toFixed(1)}" y="${(e1[1]+.6).toFixed(1)}" width="1.2" height="1.2" fill="#FFFFFF"/><rect x="${(e2[0]+.8).toFixed(1)}" y="${(e2[1]+.6).toFixed(1)}" width="1.2" height="1.2" fill="#FFFFFF"/>`; });
    if(kind==='under'){ S.box(x-.12,y-.1,1.18,.64,.54,.08,'#8C6A4A'); S.box(x+.18,y+.1,1.26,.1,.1,.1,'#FFE27A'); }
    else { S.box(x+.04,y+.1,1.18,.05,.05,.25,'#555'); S.box(x+.36,y+.1,1.18,.05,.05,.25,'#555'); S.box(x,y+.06,1.42,.12,.12,.12,T.ant); S.box(x+.32,y+.06,1.42,.12,.12,.12,T.ant); }
    S.end(); });
  // UFO（地底人は、なし）
  if(T.ufo){ const u=S.p(1.3,-.9,2.5); const ux=u[0].toFixed(1), uy=u[1].toFixed(1);
    S.deco(999,`<g class="hmi-ufo" style="animation-duration:${(5+Math.floor(rnd()*4))}s"><g transform="translate(${ux} ${uy})"><polygon class="hmi-beam" points="-5,4 5,4 12,30 -12,30" fill="#FFF6B0" opacity=".35"/><ellipse cx="0" cy="2" rx="13" ry="4.2" fill="#C9D2DD"/><ellipse cx="0" cy="1" rx="13" ry="3" fill="${T.ufo}"/><path d="M-6,0 A6,6 0 0 1 6,0 Z" fill="#9FE6F7"/>${[-9,-3,3,9].map((x,i)=>`<circle class="hmi-ufo-l" style="animation-delay:${i*.2}s" cx="${x}" cy="3" r="1.3" fill="${['#FFE27A','#F7A8E0','#7CF2E8','#FFE27A'][i]}"/>`).join('')}</g></g>`); }
  if(!document.getElementById('hmiUfoCss')) document.head.insertAdjacentHTML('beforeend',`<style id="hmiUfoCss">@keyframes hmiUfo{ 0%,100%{ transform:translate(-14px,0) } 25%{ transform:translate(0,-4px) } 50%{ transform:translate(14px,0) } 75%{ transform:translate(0,3px) } } .hmi-ufo{ animation:hmiUfo 6s ease-in-out infinite; } @keyframes hmiBeam{ 0%,100%{ opacity:.12 } 50%{ opacity:.45 } } .hmi-beam{ animation:hmiBeam 2.4s ease-in-out infinite; } @keyframes hmiUfoL{ 0%,100%{ opacity:1 } 50%{ opacity:.3 } } .hmi-ufo-l{ animation:hmiUfoL 1s steps(2) infinite; } @keyframes hmiTw{ 0%,100%{ opacity:1 } 50%{ opacity:.35 } } .hmi-tw{ animation:hmiTw 1.8s ease-in-out infinite; }</style>`);
  const c0=S.p(0,0,0), sc=1.8; const svg=`<svg class="hmi-psvg" viewBox="0 0 320 220" role="img" aria-label="${T.label}の宇宙人が3人いる島"><g transform="translate(160 142) scale(${sc}) translate(${(-c0[0]).toFixed(1)} ${(-c0[1]).toFixed(1)})">${S.render()}</g></svg>`;
  return { svg, star:T.label, kind }; }
// v162: 友だちのペットに「可愛い！」や「ごはんプレゼント🎁」を贈る（Firebase：ids/{相手}/gift/{自分_日付_種類}）
const PG_FOOD={ dog:'🦴 ほね型クッキー', cat:'🐟 おさかな', rabbit:'🥕 にんじん', bird:'🌾 小鳥のたね', fish:'🍤 金魚のえさ', goldfish:'🍤 金魚のえさ', hamster:'🌻 ひまわりの種', turtle:'🥬 葉っぱ', ferret:'🍗 ささみ', hedgehog:'🍓 いちご' };
function pgFood(k){ return PG_FOOD[k]||'🍎 おやつ'; }
// v178.84（MITSUさん 2026-11-19）：プレゼントを7つふやす。中身は動物の種類に合わせる（金魚にボールやシャンプーは贈らない など）
const PG_KINDS=[['love','💗','可愛い！'],['food','🎁','ごはん'],['toy','🧸','おもちゃ'],['snack','🍪','おやつ'],['wear','🎀','おしゃれ'],['bed','🛏️','ベッド'],['flower','💐','お花'],['bath','🪮','おていれ'],['cake','🎂','ケーキ']];
const PG_KSET=PG_KINDS.map(x=>x[0]);
const PG_ITEMS={
 toy:{ dog:['🎾 ボール','🪢 かみかみロープ','🥏 フリスビー'], cat:['🪶 ねこじゃらし','🐭 ねずみのおもちゃ','🧶 毛糸玉'], bird:['🔔 すずのおもちゃ','🪜 小さなはしご','🪞 小さなかがみ'], rabbit:['🪵 かじり木','📦 くぐれるトンネル'], fish:['🌿 水草のトンネル','🏺 くぐれるつぼ'], hamster:['🎡 回し車','📦 くぐれるトンネル'], kangaroo:['⚽ 大きなボール'], panda:['🛞 タイヤのブランコ','⚽ 大きなボール'], polarbear:['🛢️ 水に浮かぶ たる','⚽ 大きなボール'], goat:['🪵 のぼれる台','⚽ ボール'], sheep:['⚽ やわらかいボール'], lion:['🔴 大きなボール','🪵 かじれる丸太'], cheetah:['🪢 ひものおもちゃ','🔴 大きなボール'], giraffe:['🌿 葉っぱのパズル箱'], elephant:['🔴 大きなボール','🛞 大きなタイヤ'], eagle:['🪵 新しいとまり木'], hawk:['🪵 新しいとまり木'], whale:['⚽ 浮かぶ大きなボール'], dino:['🪵 大きな丸太','🔴 大きなボール'] },
 snack:{ dog:['🥩 ジャーキー','🍠 ふかしたさつまいも'], cat:['🐟 にぼし','🐟 かつおぶし'], bird:['🌾 あわの穂'], rabbit:['🍎 りんご ひとかけ','🌿 パセリ'], fish:['🐛 アカムシ'], hamster:['🎃 かぼちゃの種','🥦 ブロッコリー'], kangaroo:['🥕 にんじん','🍠 さつまいも'], panda:['🍎 りんご','🎋 たけのこ'], polarbear:['🐟 おさかな'], goat:['🍃 やわらかい葉っぱ','🥕 にんじん'], sheep:['🍎 りんご','🥕 にんじん'], lion:['🍖 骨付き肉'], cheetah:['🍗 とり肉'], giraffe:['🥬 レタス','🥕 にんじん'], elephant:['🍌 バナナ','🍉 すいか'], eagle:['🐟 おさかな'], hawk:['🍗 とり肉'], whale:['🐟 小魚'], dino:['🌿 シダの葉'], dinoM:['🍖 大きなお肉'] },
 wear:{ dog:['🎀 リボン','🧣 バンダナ','👒 小さな帽子','🔔 首輪'], cat:['🎀 リボン','🔔 すずの首輪','🧣 バンダナ'], bird:['🌸 とまり木の飾り'], rabbit:['🎀 リボン','🧣 小さなバンダナ'], fish:['🏯 水槽の飾り','🐚 飾りの貝殻'], hamster:['🎀 小さなリボン'], kangaroo:['🎀 リボン','🧣 バンダナ'], panda:['🎀 リボン','🌼 花のかんむり'], polarbear:['🎀 リボン','🌼 花のかんむり'], goat:['🔔 カウベル','🎀 リボン'], sheep:['🔔 カウベル','🎀 リボン'], lion:['🌼 花のかんむり'], cheetah:['🎀 リボン'], giraffe:['🧣 長いマフラー'], elephant:['👒 大きな帽子','🎀 リボン'], eagle:['🌸 とまり木の飾り'], hawk:['🌸 とまり木の飾り'], whale:['🐚 飾りの貝殻'], dino:['🎀 大きなリボン','🌼 花のかんむり'] },
 bed:{ dog:['🛏️ ふかふかベッド','🧺 クッションのかご'], cat:['🛏️ ドーム型ベッド','🛏️ ねこ用ハンモック'], bird:['🪺 ふかふかの巣'], rabbit:['🌾 牧草のおうち'], fish:['🪨 かくれ家の石'], hamster:['🏠 わらの巣箱'], kangaroo:['🌾 わらのベッド'], panda:['🛏️ 木の上のベッド'], polarbear:['🧊 ひんやりマット'], goat:['🌾 ふかふかのわら'], sheep:['🌾 ふかふかのわら'], lion:['🪵 日なたの台'], cheetah:['🪵 日なたの台'], giraffe:['🏖️ やわらかい砂の寝床'], elephant:['🏖️ 砂のまくら'], eagle:['🪺 大きな巣'], hawk:['🪺 大きな巣'], whale:['🌊 しずかな入り江'], dino:['🌿 シダのベッド'] },
 flower:{ all:['💐 小さな花束','🍀 四つ葉のクローバー','🌻 ひまわり','🌹 バラ'] },
 bath:{ dog:['🫧 シャンプー','🪮 ブラッシング'], cat:['🪮 ブラッシング'], bird:['💦 水あび'], rabbit:['🪮 ブラッシング'], fish:['🫧 水槽のおそうじ'], hamster:['🏖️ 砂浴び'], kangaroo:['🪮 ブラッシング'], panda:['🪮 ブラッシング'], polarbear:['🏊 プール'], goat:['🪮 ブラッシング'], sheep:['🪮 ブラッシング'], lion:['🪮 ブラッシング'], cheetah:['🪮 ブラッシング'], giraffe:['🪮 ブラッシング'], elephant:['💦 水あび','🟤 どろあび'], eagle:['💦 水あび'], hawk:['💦 水あび'], whale:['🫧 あわのシャワー'], dino:['🟤 どろあび'] },
 cake:{ dog:['🎂 わんちゃん用ケーキ'], cat:['🎂 おさかなのケーキ'], bird:['🎂 たねのケーキ'], rabbit:['🎂 牧草とにんじんのケーキ'], fish:['🎂 えさのケーキ'], hamster:['🎂 たねのケーキ'], kangaroo:['🎂 野菜のケーキ'], panda:['🎂 竹と氷のケーキ'], polarbear:['🎂 おさかなの氷ケーキ'], goat:['🎂 野菜のケーキ'], sheep:['🎂 野菜のケーキ'], lion:['🎂 お肉のケーキ'], cheetah:['🎂 お肉のケーキ'], giraffe:['🎂 葉っぱのケーキ'], elephant:['🎂 くだもののケーキ'], eagle:['🎂 おさかなのケーキ'], hawk:['🎂 お肉のケーキ'], whale:['🎂 小魚のケーキ'], dino:['🎂 シダのケーキ'], dinoM:['🎂 お肉のケーキ'] } };
function pgKindOf(pet){ let k=String(pet&&pet.k||''); if(k==='goldfish') k='fish'; try{ const b=PB_ALL[pet.p]; if(b&&b.kind) k=b.kind; if(k==='dino'&&b&&b.meat) k='dinoM'; }catch(e){} return k; }
function pgItems(k,pet){ const T=PG_ITEMS[k]; if(!T) return []; const sk=pgKindOf(pet); return T.all||T[sk]||T[sk==='dinoM'?'dino':sk]||T.dog; }
function pgItem(k,pet){ const L=pgItems(k,pet); return L.length?L[Math.floor(Math.random()*L.length)]:''; }
function pgIco(k){ const x=PG_KINDS.find(y=>y[0]===k); return x?x[1]:'🎁'; }
function pgName(k){ const x=PG_KINDS.find(y=>y[0]===k); return x?x[2]:'プレゼント'; }
// ペットのお誕生日（ペットは約1か月＝30日で1歳）。迎えた日から30日ごとの日。bd＝迎えた時刻（友だちから届く）
function pgBday(pet){ const at=+(pet&&pet.bd)||0; if(!at) return false; const a=new Date(at); a.setHours(0,0,0,0); const n=new Date(); n.setHours(0,0,0,0); const d=Math.round((n-a)/864e5); return d>0&&d%30===0; }
function pgPetOf(oid){ try{ const e=store.get('hitotsu.fof',{})[oid]; return e&&e.pet||null; }catch(e){ return null; } }
function pgDay(){ const d=new Date(); return d.getFullYear()+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0'); }
function pgOn(){ return typeof fbOnline==='function'&&fbOnline()&&typeof FB!=='undefined'&&FB&&FB.D; }
function pgSent(oid,k){ return !!(store.get('pg.sent',{})[oid+'|'+k+'|'+pgDay()]); }
// v178.261：1匹のペットに贈れるのは 1日2つまで（MITSUさん「多すぎると大変だから」）。贈った・贈る予定・おくっている途中を数える
const PG_MAX=2; const _pgInF={};
function pgCnt(oid){ const d='|'+pgDay(), p=String(oid)+'|', seen={}; let n=0; [store.get('pg.sent',{}),store.get('pg.queue',{}),_pgInF].forEach(o=>Object.keys(o||{}).forEach(x=>{ if(x.startsWith(p)&&x.endsWith(d)&&!seen[x]){ seen[x]=1; n++; } })); return n; }
function pgFull(oid){ return pgCnt(oid)>=PG_MAX; }
function pgLimTxt(oid){ const n=pgCnt(oid); return n>=PG_MAX?`🎁 今日は${PG_MAX}つ贈りました。また明日ね`:`🎁 プレゼントは 1日${PG_MAX}つまで（あと${PG_MAX-n}つ）`; }
function pgLimSet(oid){ try{ const full=pgFull(oid), p=String(oid)+'|'; document.querySelectorAll('[data-pg]').forEach(b=>{ if(!b.dataset.pg.startsWith(p)||b.dataset.pgBusy) return; const k=b.dataset.pg.slice(p.length); const st=pgSent(oid,k)?'sent':pgQueued(oid,k)?'q':''; b.textContent=pgLabel(k,st); b.disabled=!!st||full; }); document.querySelectorAll('[data-pg-lim]').forEach(n=>{ if(n.dataset.pgLim===String(oid)){ n.textContent=pgLimTxt(oid); n.classList.toggle('full',full); } }); }catch(_){} }
// v177.5：つながっていない時に押した分は「贈る予定」にためて、つながったら自動で贈る（エラーを何度も出さない）
function pgQ(){ const q=store.get('pg.queue',{}), d=pgDay(), out={}; Object.keys(q).forEach(x=>{ if(x.endsWith('|'+d)) out[x]=q[x]; }); return out; }
function pgQueued(oid,k){ return !!pgQ()[oid+'|'+k+'|'+pgDay()]; }
function pgLabel(k,st){ return st==='sent'?pgIco(k)+' 贈りました':st==='q'?'⏳ 贈る予定':pgIco(k)+' '+pgName(k); }
function pgBtns(p){ if(!p||p.g||!p.oid) return ''; const st=k=>pgSent(p.oid,k)?'sent':pgQueued(p.oid,k)?'q':''; const pet=pgPetOf(p.oid)||p, bd=pgBday(pet);
  // v178.84：9つを小さなボタンにして、横にスクロールして選べる（スマホで1列）。ケーキはお誕生日の日だけ
  const ks=PG_KSET.filter(k=>k!=='cake'||bd); if(bd){ ks.splice(ks.indexOf('cake'),1); ks.unshift('cake'); } const full=pgFull(p.oid);
  return `${bd?`<small class="pg-bd">🎉 今日は${esc(pet.b||'このペット')}のお誕生日！ ケーキも贈れます</small>`:''}<small class="pg-lim${full?' full':''}" data-pg-lim="${esc(p.oid)}">${pgLimTxt(p.oid)}</small><span class="pg-btns" data-pg-row="1">${ks.map(k=>{ const S=st(k); return `<button type="button" class="pg-b pg-${k}" data-pg="${esc(p.oid)}|${k}" ${S||full?'disabled':''}>${pgLabel(k,S)}</button>`; }).join('')}</span><small class="pg-sc">👉 よこにスクロールすると、ほかのプレゼントもあります</small>`; }
function pgNote(btn,t){ try{ const w=btn&&btn.closest('.pg-btns'); if(!w) return; let n=w.parentNode.querySelector('.pg-note'); if(!n){ n=document.createElement('small'); n.className='pg-note'; w.insertAdjacentElement('afterend',n); } n.textContent=t; }catch(_){} }
function pgBtnSet(oid,k,st){ try{ document.querySelectorAll('[data-pg]').forEach(b=>{ if(b.dataset.pg===oid+'|'+k){ delete b.dataset.pgBusy; b.textContent=pgLabel(k,st); b.disabled=!!st; } }); }catch(_){} pgLimSet(oid); }
function pgEnqueue(oid,k,btn){ const q=pgQ(); q[oid+'|'+k+'|'+pgDay()]=(k==='love'&&pgMsgOf(oid))||1; store.set('pg.queue',q); pgBtnSet(oid,k,'q');
  pgNote(btn,'いまはサーバーにつながるのを待っています。つながったら、自動で贈ります。');
  const now=Date.now(); if(!window._pgQT||now-window._pgQT>60000){ window._pgQT=now; pgToast('つながったら、自動で贈ります⏳'); }
  try{ if(typeof fbStart==='function') fbStart(); }catch(_){} }
// v177.6：ペットの画面で、「可愛い！」にそえる ひとこと（えらぶだけ。自由に書くことはできない）
const PG_MSGS=['いつも元気をありがとう','今日もかわいいね','また公園で会おうね','いっしょに走ろうね','ゆっくり休んでね','だいすきだよ','なかよくしてね','すてきな毛並みだね','がんばってるね','おなかいっぱい食べてね'];
const _pgMsg={};
function pgMsgOf(oid){ return _pgMsg[oid]||''; }
function pgMsgHTML(oid){ return `<div class="pg-msgs" data-pgm-box="${esc(oid)}"><small class="pg-mh">💗 可愛い！に そえる ひとこと（えらんでから「💗 可愛い！」を押すと、いっしょに届きます。えらばなくても大丈夫）</small><span class="pg-mrow">${PG_MSGS.map((m,i)=>`<button type="button" class="pg-m" data-pgm="${esc(oid)}|${i}">${esc(m)}</button>`).join('')}</span></div>`; }
document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-pgm]'); if(!b) return; e.preventDefault(); e.stopPropagation(); const [oid,i]=b.dataset.pgm.split('|'); const m=PG_MSGS[+i]||''; _pgMsg[oid]=_pgMsg[oid]===m?'':m;
  const box=b.closest('.pg-msgs'); if(box) box.querySelectorAll('.pg-m').forEach(x=>x.classList.toggle('on',x===b&&!!_pgMsg[oid])); },true);
// 実際に書く。うまくいけば true。通信の問題なら 'retry'
async function pgWrite(oid,k,msg){ const fof=store.get('hitotsu.fof',{}), e=fof[oid], pet=e&&e.pet; if(!pet) return 'retry';
  if(!PG_KSET.includes(k)) return 'perm'; if(k==='cake'&&!pgBday(pet)) return 'perm';
  const me=myId(), by=String(store.get(KEY_ME,'')||'').slice(0,20), f=(k==='food'?pgFood(pet.k):k==='love'?String(msg||''):pgItem(k,pet)).slice(0,20), id=me+'_'+pgDay()+'_'+k;
  try{ await Promise.race([FB.D.setDoc(FB.D.doc(FB.db,'ids',String(oid),'gift',id),{ from:me, by, k, f, pn:String(pet.b||'').slice(0,20), t:Date.now() }), new Promise((_,rj)=>setTimeout(()=>rj({ code:'timeout' }),15000))]);
    const s=store.get('pg.sent',{}); s[oid+'|'+k+'|'+pgDay()]=k==='love'?1:f; const keep={}; Object.keys(s).filter(x=>x.endsWith(pgDay())).forEach(x=>keep[x]=s[x]||1); store.set('pg.sent',keep);
    const q=pgQ(); delete q[oid+'|'+k+'|'+pgDay()]; store.set('pg.queue',q);
    pgBtnSet(oid,k,'sent'); pgToast(k!=='love'?`${pet.b}に、${f}を贈りました！`:f?`${pet.b}に「可愛い！」と「${f}」を贈りました💗`:`${pet.b}に「可愛い！」を贈りました💗`); return true;
  }catch(err){ const code=String(err&&(err.code||err.message)||err||''); try{ console.warn('[petgift]',code); }catch(_){}
    if(code.includes('permission')){ const q=pgQ(); delete q[oid+'|'+k+'|'+pgDay()]; store.set('pg.queue',q); pgBtnSet(oid,k,''); return 'perm'; }
    return 'retry'; } }
async function pgSend(oid,k,btn){ const fof=store.get('hitotsu.fof',{}), e=fof[oid], pet=e&&e.pet; if(!pet){ pgNote(btn,'このペットの情報がまだ届いていません。少しあとで、もう一度押してください。'); return; }
  if(pgSent(oid,k)||pgQueued(oid,k)) return;
  if(pgFull(oid)){ pgLimSet(oid); pgNote(btn,`このペットには、今日はもう${PG_MAX}つ贈りました。また明日ね。`); pgToast(`プレゼントは 1日${PG_MAX}つまでです。また明日ね🎁`); return; }
  if(!pgOn()){ pgEnqueue(oid,k,btn); return; }
  const fk=oid+'|'+k+'|'+pgDay(); _pgInF[fk]=1;
  if(btn){ btn.dataset.pgBusy='1'; btn.disabled=true; btn.textContent='おくっています…'; } pgLimSet(oid);
  let r; try{ r=await pgWrite(oid,k,k==='love'?pgMsgOf(oid):''); }finally{ delete _pgInF[fk]; if(btn) delete btn.dataset.pgBusy; }
  pgLimSet(oid);
  if(r===true){ pgNote(btn,''); return; }
  if(r==='perm'){ pgNote(btn,'まだ贈れません（サーバーの許可がありません）。'); pgToast('まだ贈れません。'); return; }
  pgEnqueue(oid,k,btn); }
// ためた分を、つながっている時に順に贈る
let _pgFl=false;
async function pgFlush(){ if(_pgFl||!pgOn()) return; const keys=Object.keys(pgQ()); if(!keys.length) return; _pgFl=true;
  try{ for(const x of keys){ const [oid,k]=x.split('|'); if(pgSent(oid,k)){ const q=pgQ(); delete q[x]; store.set('pg.queue',q); continue; } const v=pgQ()[x]; const r=await pgWrite(oid,k,typeof v==='string'?v:''); if(r==='retry') break; } }finally{ _pgFl=false; } }
setInterval(pgFlush,8000);
document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-pg]'); if(!b) return; e.preventDefault(); e.stopPropagation(); const [oid,k]=b.dataset.pg.split('|'); pgSend(oid,k,b); },true);
function pgToast(t){ let d=document.getElementById('pgToast'); if(!d){ d=document.createElement('div'); d.id='pgToast'; d.className='pg-toast'; d.setAttribute('role','status'); document.body.appendChild(d); } d.textContent=t; d.classList.add('on'); clearTimeout(d._t); d._t=setTimeout(()=>d.classList.remove('on'),4200); }
// 届いたものを受けとる
let _pgL=false; const _pgLs={};
// v178.120：番号ごとに見張る（id なし＝自分の番号。前の番号 alias も見張れる）
function pgListen(lid){ const me0=myId(), id=lid||me0, al=id!==me0; if(!al&&_pgL) return; if(_pgLs[id]||!pgOn()) return; if(LBBK.wait('pg'+id)) return; _pgLs[id]=1; if(!al) _pgL=true; const { collection, onSnapshot, deleteDoc }=FB.D;
  onSnapshot(collection(FB.db,'ids',id,'gift'),snap=>{ LBBK.ok('pg'+id); const got=[];
    snap.forEach(d=>{ const x=d.data()||{}; if(!PG_KSET.includes(x.k)) return; got.push({ id:(al?id+'/':'')+d.id, did:d.id, by:String(x.by||'友だち').slice(0,20), k:x.k, f:String(x.f||'').slice(0,20), t:+x.t||Date.now(), rt:Date.now() }); });
    if(!got.length) return; const p=typeof mpGet==='function'&&mpGet(); if(!p) return; /* v178.12：ペットがまだいない時は、受け取らずに置いておく */ const seen=store.get('pg.seen',[]);
    const nu=got.filter(g=>!seen.includes(g.id)); if(nu.length){ store.set('pg.seen',seen.concat(nu.map(g=>g.id)).slice(-300));
      if(p){ if(typeof pmCounts==='function'){ const c0=pmCounts(p); p.gotL=c0.l; p.gotF=c0.f; p.gotO=c0.o||0; } p.gifts=(Array.isArray(p.gifts)?p.gifts:[]).concat(nu).slice(-60); nu.forEach(g=>{ if(g.k==='food') p.gotF=(p.gotF||0)+1; else if(g.k==='love') p.gotL=(p.gotL||0)+1; else p.gotO=(p.gotO||0)+1; }); nu.forEach(g=>{ p.love=(p.love||0)+(g.k==='love'?1:g.k==='cake'?3:2); if(typeof mpLog==='function') mpLog(p,g.k!=='love'?`${g.by}さんから、${g.f||pgName(g.k)}のプレゼントが届いた。`:g.f?`${g.by}さんから「可愛い！」と「${g.f}」が届いた。`:`${g.by}さんから「可愛い！」が届いた。`,'gift'); }); mpSet(p); }
      try{ pgFxPop(p,nu); }catch(_){}
      const g=nu[nu.length-1], nm=p?p.name:'うちのペット'; pgToast(nu.length>1?`${nm}に、${nu.length}つのプレゼントが届きました🎁`:g.k!=='love'?`${g.by}さんから、${nm}に${g.f||pgName(g.k)}が届きました${pgIco(g.k)}`:g.f?`${g.by}さんから、${nm}に「可愛い！」と「${g.f}」が届きました💗`:`${g.by}さんから、${nm}に「可愛い！」が届きました💗`);
      try{ const dl=document.getElementById('mpDlg'); if(dl&&!dl.hidden&&typeof mpOpen==='function') mpOpen(); else if(typeof render==='function'&&typeof page!=='undefined'&&page==='home') render(); }catch(_){} }
      try{ if(p&&typeof fbPush==='function') setTimeout(()=>fbPush(),300); }catch(_){} /* v178.12：増えた数を、すぐ友だちに知らせる */
    got.forEach(g=>{ try{ deleteDoc(FB.D.doc(FB.db,'ids',id,'gift',g.did||g.id)); }catch(_){} });
  },e=>{ delete _pgLs[id]; if(!al) _pgL=false; LBBK.ng('pg'+id); /* v178.12：読めなかった時は、あとでもう一度 */ try{ console.warn('[petgift] 届いたプレゼントを読めませんでした',e&&e.code||e); }catch(_){} }); }
// v178.12：サーバーにつながるのがおそい時（4分より後）でも、届いたものを受けとれるように。ずっと見張る（つながったら1回だけ始める）
setInterval(()=>{ try{ pgListen(); }catch(_){} },3000); setTimeout(()=>{ try{ pgListen(); }catch(_){} },1500);
// ペットのつながりの木：贈るボタン
if(typeof gsPetTreeHTML==='function'){ const G=gsPetTreeHTML; gsPetTreeHTML=function(fr){ const h=G.apply(this,arguments); try{ const n=gsFrPets(fr).filter(p=>!p.g).length; if(!n||!h) return h;
    return h.replace(/<\/div>\s*$/,'')+`<button type="button" class="pg-open" data-gspz="0">🎁 友だちのペットに プレゼントを贈る</button>${(typeof pgAdmOn==='function'&&pgAdmOn())?'<button type="button" class="pg-open pg-admopen" data-pgfr="1">✅ 友だちのペット 全員に贈る</button>':''}</div>`; }catch(e){ return h; } }; }
// うちのペットのページ：届いたプレゼント
if(typeof mpPageHTML==='function'){ const MP=mpPageHTML; mpPageHTML=function(){ let h=MP.apply(this,arguments); try{ const p=mpGet(); const g=(p&&Array.isArray(p.gifts)?p.gifts:[]).slice(-12).reverse(); if(!g.length) return h;
    const vt=pgViewedT(), C=typeof pmCounts==='function'?pmCounts(p):{l:0,f:0,o:0}, nn=pgNewCount(p);
    const box=`<h4 class="mp-h4">💌 届いたプレゼント</h4><p class="pg-sum">これまでに <b>💗 可愛い！ ${C.l}</b>・<b>🎁 ごはん ${C.f}</b>${C.o?`・<b>🧸 そのほか ${C.o}</b>`:''}${nn?`<span class="pg-nb">🆕 新しく ${nn}件</span>`:''}</p><ul class="pg-got">${g.map(x=>`<li${(x.rt||x.t)>vt?' class="pg-new"':''}>${x.k!=='love'?`<b>${esc(x.f||pgIco(x.k)+' '+pgName(x.k))}</b>`:'<b>💗 可愛い！</b>'+(x.f?` <q>${esc(x.f)}</q>`:'')}<span>${esc(x.by)}さんから・${pgWhen(x.t)}</span></li>`).join('')}</ul>`;
    const i=h.indexOf('<h4 class="mp-h4">📷'); return i>=0?h.slice(0,i)+box+h.slice(i):h+box; }catch(e){ return h; } }; }
try{ document.head.insertAdjacentHTML('beforeend',`<style>
.pg-btns{ display:flex; gap:6px; flex-wrap:nowrap; overflow-x:auto; -webkit-overflow-scrolling:touch; scroll-snap-type:x proximity; margin-top:6px; padding:2px 24px 6px 0; scrollbar-width:thin; -webkit-mask-image:linear-gradient(90deg,#000 85%,transparent); mask-image:linear-gradient(90deg,#000 85%,transparent); } .pg-btns .pg-b{ flex:0 0 auto; scroll-snap-align:start; white-space:nowrap; min-height:36px; } .pg-sc{ display:block; font-size:11px; color:#A08A94; margin-top:1px; } .pg-lim{ display:block; margin-top:6px; font-size:12px; font-weight:700; color:#C2476B; } .pg-lim.full{ color:#8A7A82; } .pg-lim.full ~ .pg-sc{ display:none; } .pg-bd{ display:block; margin-top:6px; font-size:13px; font-weight:700; color:#C2476B; } .pg-b.pg-cake{ background:#FFD6E4; } .pr-gift .pg-mh{ display:block; line-height:1.5; margin:2px 0 4px; } .pg-mrow{ display:flex; gap:5px; flex-wrap:nowrap; overflow-x:auto; -webkit-overflow-scrolling:touch; padding:1px 24px 4px 0; flex-basis:100%; -webkit-mask-image:linear-gradient(90deg,#000 85%,transparent); mask-image:linear-gradient(90deg,#000 85%,transparent); } .pg-mrow .pg-m{ flex:0 0 auto; white-space:nowrap; min-height:32px; } .pg-b.pg-food{ background:#FFF1D6; color:#B86A1E; } .pg-b.pg-toy,.pg-b.pg-snack,.pg-b.pg-wear,.pg-b.pg-bed,.pg-b.pg-flower,.pg-b.pg-bath{ background:#F3ECFF; color:#6B4FA0; } .pg-b{ border:0; background:#FFE3EC; color:#C2476B; border-radius:999px; padding:7px 12px; font-weight:700; font-size:13px; cursor:pointer; } .pg-b.pg-f{ background:#FFF1D6; color:#B86A1E; } .pg-b:disabled{ opacity:.55; cursor:default; }
.pg-msgs{ display:flex; flex-wrap:wrap; gap:5px; margin:6px 0 2px; } .pg-mh{ flex-basis:100%; font-size:12px; color:#8A7A84; } .pg-m{ border:1px solid #F4C6D4; background:#fff; color:#8A4A60; border-radius:999px; padding:4px 10px; font-size:12px; cursor:pointer; } .pg-m.on{ background:#FF8FAB; border-color:#FF8FAB; color:#fff; font-weight:700; }
.pg-got q{ color:#8A4A60; font-size:13px; }
.pg-open{ display:block; margin:10px auto 0; border:0; background:#FF8FAB; color:#fff; border-radius:999px; padding:9px 16px; font-weight:700; font-size:13px; cursor:pointer; }
.pg-got{ list-style:none; margin:0 0 12px; padding:0; display:grid; gap:6px; } .pg-got li{ background:#FFF6F9; border-radius:10px; padding:8px 12px; display:flex; flex-wrap:wrap; gap:4px 10px; align-items:baseline; } .pg-got span{ font-size:12px; color:#8A7A84; }
.pg-note{ display:block; margin-top:4px; font-size:12px; color:#C2476B; line-height:1.4; white-space:normal!important; } .pg-note:empty{ display:none; } .pg-toast{ position:fixed; left:50%; bottom:24px; transform:translate(-50%,40px); opacity:0; z-index:120; background:#C2476B; color:#fff; padding:12px 18px; border-radius:14px; font-weight:700; box-shadow:0 6px 24px rgba(0,0,0,.2); transition:.3s; max-width:calc(100% - 32px); text-align:center; pointer-events:none; z-index:9800; } .pg-toast.on{ opacity:1; transform:translate(-50%,0); }
</style>`); }catch(e){}

// v178.85（MITSUさん「送った後の変化はすぐ作って！」）：プレゼントを贈った後の見た目の変化
// 何日のあいだ見えるか（届いた日から）。おしゃれ＝身につける、おもちゃ＝いっしょに遊ぶ、ベッド・お花＝おうちに置く、おていれ＝キラキラ、ケーキ＝お誕生日のお祝い
const PG_FXD={ wear:3, toy:3, bed:7, flower:5, bath:1, snack:1, cake:1 };
function pgEmo(f){ return String(f||'').split(' ')[0]||''; }
function pgYmd(t){ const d=new Date(t); return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate(); }
function pgFxMine(p){ const o={}; if(!p||!Array.isArray(p.gifts)) return o; const now=Date.now();
  p.gifts.forEach(g=>{ const D=PG_FXD[g&&g.k]; if(!D) return; const t=g.rt||g.t||0; if(g.k==='wear'&&p.wearOff&&t<=p.wearOff) return; const a=new Date(t); a.setHours(0,0,0,0); const until=a.getTime()+D*864e5; if(now>=until) return;
    if(!o[g.k]||o[g.k].t<t) o[g.k]={ e:pgEmo(g.f)||pgIco(g.k), f:String(g.f||'').replace(/^\S+\s*/,'')||pgName(g.k), by:g.by, t, until }; }); return o; }
// 友だちに知らせる形："wear=🎀@20261122|toy=🎾@20261121"（@ のあとは、見える最後の日）
function pgFxStr(p){ const o=pgFxMine(p); return Object.keys(o).map(k=>`${k}=${o[k].e}@${pgYmd(o[k].until-1)}`).join('|').slice(0,120); }
function pgFxParse(w){ const o={}, td=pgYmd(Date.now()); String(w||'').split('|').forEach(x=>{ const m=/^(\w+)=([^@|]{1,8})@(\d{8})$/.exec(x); if(m&&PG_FXD[m[1]]&&+m[3]>=td) o[m[1]]={ e:m[2] }; }); return o; }
function pgFxOf(pp){ try{ if(pp.mine) return pgFxMine(mpGet()); if(pp.oid){ const e=pgPetOf(pp.oid); return e?pgFxParse(e.w):{}; } }catch(e){} return {}; }
function pgFxNone(fx){ return !fx||!Object.keys(fx).length; }
// 公園を走るペット：おしゃれは頭の上、おもちゃは前をころがる、おていれはキラキラ、お誕生日は名前に🎂
function pgFxRun(fx){ let h=''; if(fx.toy) h+=`<i class="pgx pgx-t" aria-hidden="true">${esc(fx.toy.e)}</i>`; if(fx.bath) h+=`<i class="pgx pgx-b" aria-hidden="true">✨</i>`; return h; }
if(typeof prOne==='function'){ const P1=prOne; prOne=function(pp){ let h=P1.apply(this,arguments); try{ const fx=pgFxOf(pp); if(pgFxNone(fx)) return h; const x=pgFxRun(fx); if(x) h=h.replace('<span class="pr-sh"',x+'<span class="pr-sh"'); if(fx.cake) h=h.replace('<span class="pr-n">','<span class="pr-n">🎂 '); }catch(e){} return h; }; }
// 大きな絵（200×150）：ベッド・お花・おもちゃ・おやつ・おしゃれ・キラキラ・ケーキをのせる
function pgFxSVG(svg,fx){ if(!svg||pgFxNone(fx)) return svg; const T=(x,y,z,e,c)=>`<text x="${x}" y="${y}" font-size="${z}" text-anchor="middle"${c?` class="${c}"`:''}>${esc(e)}</text>`; let o='';
  if(fx.bed) o+=T(40,140,30,fx.bed.e); if(fx.flower) o+=T(178,44,24,fx.flower.e); if(fx.cake) o+=T(24,44,24,'🎂'); if(fx.toy) o+=T(160,140,22,fx.toy.e,'pgx-tb'); if(fx.snack) o+=T(132,146,16,fx.snack.e);
   if(fx.bath) o+=T(64,58,16,'✨','pgx-tw')+T(140,48,13,'✨','pgx-tw pgx-tw2')+T(120,92,11,'✨','pgx-tw');
  const j=svg.lastIndexOf('</svg>'); return j<0?svg:svg.slice(0,j)+`<g class="pgx-g">${o}</g>`+svg.slice(j); }
if(typeof mpArt==='function'){ const MA2=mpArt; mpArt=function(pp,k,pose,t){ const r=MA2.apply(this,arguments); try{ if(t) return r; return pgFxSVG(r,pgFxMine(pp)); }catch(e){ return r; } }; }
if(typeof prOpen==='function'){ const PO=prOpen; prOpen=function(pp){ const r=PO.apply(this,arguments); try{ const fx=pgFxOf(pp); if(!pgFxNone(fx)){ const sv=document.querySelector('#gsZoom svg.pr-big'); if(sv){ let src=sv.outerHTML; try{ const a=pp.mine?ppAct(pp.k,ppNow(mpGet())):pgPoseFx(pp.k,fx); if(a) src=petPortraitSVG(pp.id,'',a).replace(/<svg class="pet-art"/,'<svg class="pr-big"'); }catch(_){} sv.outerHTML=pgFxSVG(src,fx); pgWearLater(); } } }catch(e){} return r; }; }
// v178.85つづき（MITSUさん「受け取った時に大きい画面で、リボンが見えたり、ベッドに寝ているのが見えたり」）：プレゼントに合わせた姿勢
const PG_TOYPR=[['ボール','ball'],['フリスビー','frisbee'],['ロープ','rope'],['ひも','rope'],['ねこじゃらし','feather'],['ねずみ','mouse'],['毛糸','yarn'],['すず','bell'],['かがみ','mirror'],['はしご','swing'],['とまり木','swing'],['水草','plant'],['つぼ','shell'],['タイヤ','ball'],['たる','ball'],['丸太','stick'],['トンネル','']];
function pgPoseFor(kind,k,f){ try{ const A=PP_ACTS[kind]||[]; if(!A.length) return null; const one=L=>L.length?L[Math.floor(Date.now()/(10*60e3))%L.length]:null;
  if(k==='bed') return one(A.filter(a=>a.b==='sleep'&&(a.pr==='cushion'||a.pr==='blanket')))||one(A.filter(a=>a.b==='sleep'&&!a.pr));
  if(k==='toy'){ const m=PG_TOYPR.find(x=>String(f||'').includes(x[0])); const pr=m&&m[1]; return (pr&&one(A.filter(a=>a.pr===pr&&a.b!=='eat')))||one(A.filter(a=>a.b==='play'&&a.pr==='ball'))||one(A.filter(a=>a.b==='play'&&!a.pr)); }
  if(k==='snack') return one(A.filter(a=>a.b==='eat'&&a.pr==='treat'))||one(A.filter(a=>a.b==='eat'&&a.pr!=='water'));
  if(k==='flower') return one(A.filter(a=>a.pr==='flower'&&a.b!=='eat'));
  return one(A.filter(a=>['stand','sit','perch','swim','sing'].includes(a.b)&&!a.pr&&!a.mk)); }catch(e){ return null; } }
// いまの姿勢（うちのペット）：ベッドがあれば、寝る時はベッドで。おもちゃ・おやつ・お花も、ときどき
if(typeof ppNow==='function'){ const PN=ppNow; ppNow=function(p){ const r=PN.apply(this,arguments); try{ if(!p||(typeof mpGone==='function'&&mpGone(p))) return r; const fx=pgFxMine(p); if(pgFxNone(fx)) return r;
  if(p.la&&Date.now()-p.la.t<8*60e3) return r; const cur=ppAct(p.kind,r), h=ppH(p.name+'|pg|'+Math.floor(Date.now()/(15*60e3)))%100;
  if(fx.bed&&cur&&(cur.b==='sleep'||cur.b==='lie')){ const a=pgPoseFor(p.kind,'bed'); if(a) return a.id; }
  if(fx.toy&&h<40){ const a=pgPoseFor(p.kind,'toy',fx.toy.f); if(a) return a.id; }
  if(fx.snack&&h>=40&&h<55){ const a=pgPoseFor(p.kind,'snack'); if(a) return a.id; }
  if(fx.flower&&h>=55&&h<65){ const a=pgPoseFor(p.kind,'flower'); if(a) return a.id; }
  }catch(e){} return r; }; }
// 友だちのペットの大きな絵：プレゼントに合わせた姿勢（10分ごとに入れかわる）
function pgPoseFx(kind,fx){ const K=['bed','toy','snack','flower'].filter(k=>fx[k]); if(!K.length) return null; const k=K[Math.floor(Date.now()/(10*60e3))%K.length]; return pgPoseFor(kind,k,fx[k]&&(fx[k].f||'')); }
// リボンなどを、ペットの頭（いちばん高いところ）にのせる。絵を出したあとに1回だけ測る
function pgWearFix(root){ try{ (root||document).querySelectorAll('text.pgx-wb:not([data-fx])').forEach(t=>{ t.setAttribute('data-fx','1'); const sv=t.ownerSVGElement; if(!sv) return; const R=sv.getBoundingClientRect(); if(!R.width) return; const vb=sv.viewBox.baseVal, k=vb.width/R.width;
    let top=1e9; const P=[...sv.querySelectorAll(':scope > g polygon')]; if(!P.length) return; const B=P.map(x=>x.getBoundingClientRect()); B.forEach(b=>{ if(b.width>0&&b.top<top) top=b.top; }); const H=B.filter(b=>b.width>0&&b.top<top+R.height*.12); if(!H.length) return;
    const cx=Math.max(...H.map(b=>b.left+b.width/2))-R.width*.02; top=Math.min(...H.filter(b=>b.left+b.width/2>cx-R.width*.06).map(b=>b.top)); t.setAttribute('x',((cx-R.left)*k+vb.x).toFixed(1)); t.setAttribute('y',((top-R.top)*k+vb.y+8).toFixed(1)); }); }catch(e){} }
function pgWearLater(){ setTimeout(()=>{ pgWearFix(document); },60); }
// v178.87（MITSUさん「帽子が、ペットが動いても移動していない。きちんと身につけて」）：おしゃれは、頭のブロックの上にかく（頭といっしょに動く）
let _pgWear='';
function lbSeaHat(){ try{ return window.lbSeason&&lbSeason.hat()||''; }catch(e){ return ''; } }
function pgWithWear(e,fn){ const o=_pgWear; _pgWear=e||''; try{ return fn(); }finally{ _pgWear=o; } }
function pgWearOf(pp){ try{ const fx=pgFxOf(pp); return fx.wear&&fx.wear.e||''; }catch(e){ return ''; } }
if(typeof pbDraw==='function'){ const PDW=pbDraw; pbDraw=function(S,x,y,b,pose){ const em=_pgWear; if(!em||!b||b.kind==='fish'||b.kind==='whale') return PDW.apply(this,arguments);
  const rec=[]; const F={ p:S.p, begin(){}, end(){}, deco(){}, box(...a){ rec.push(a); } }; try{ PDW.call(this,F,x,y,b,pose); }catch(e){ return PDW.apply(this,arguments); }
  if(rec.length<2) return PDW.apply(this,arguments); const v=rec.map(a=>a[3]*a[4]*a[5]); const ti=v.indexOf(Math.max(...v)); let hi=-1, hv=-1; v.forEach((q,i)=>{ if(i!==ti&&q>hv){ hv=q; hi=i; } }); if(hi<0) return PDW.apply(this,arguments);
  const B=S.box; let n=0; S.box=function(...a){ if(n++===hi){ const [hx,hy,hz,hw,hd,hh]=a; const ex=a[7]; const sz=Math.max(6,Math.min(13,(hw+hd)*10)); a=a.slice(0,7); a[7]=pp=>{ const q=pp(hx+hw/2,hy+hd/2,hz+hh); return (ex?ex(pp):'')+(em.charAt(0)==='§'&&window.lbSeason?lbSeason.hatSVG(q[0],q[1]-sz*.08,sz):`<text x="${q[0].toFixed(1)}" y="${(q[1]-sz*.08).toFixed(1)}" font-size="${sz.toFixed(1)}" text-anchor="middle">${esc(em)}</text>`); }; } return B.apply(S,a); };
  try{ return PDW.apply(this,arguments); }finally{ S.box=B; } }; }
if(typeof mpArt==='function'){ const MAW=mpArt; mpArt=function(pp,k,pose,t){ const e=t?'':(pp&&!(typeof mpGone==='function'&&mpGone(pp))?((pgFxMine(pp).wear||{}).e||lbSeaHat()):''); return pgWithWear(e,()=>MAW.apply(this,arguments)); }; }
if(typeof prOne==='function'){ const P6=prOne; prOne=function(pp){ return pgWithWear(pgWearOf(pp)||lbSeaHat(),()=>P6.apply(this,arguments)); }; }
if(typeof prOpen==='function'){ const PO6=prOpen; prOpen=function(pp){ return pgWithWear(pgWearOf(pp)||lbSeaHat(),()=>PO6.apply(this,arguments)); }; }
document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-pgwo]'); if(!b) return; e.preventDefault(); e.stopPropagation(); try{ const p=mpGet(); if(!p) return; const w=pgFxMine(p).wear; p.wearOff=Date.now(); if(w&&typeof mpLog==='function') mpLog(p,`${w.f}をはずした。`,'cl'); mpSet(p); if(typeof fbPush==='function') setTimeout(()=>fbPush(),300); pgToast('はずしました'); mpOpen(); }catch(_){} },true);
try{ document.head.insertAdjacentHTML('beforeend','<style>.pg-off{ margin-left:6px; border:1.5px solid #A67CE0; background:#fff; color:#6B4FA0; border-radius:999px; padding:2px 10px; font:inherit; font-size:12px; font-weight:700; min-height:28px; cursor:pointer; }</style>'); }catch(e){}
// 届いた時：大きな画面で見せる
const PG_FXLINE={ wear:'{f}をつけてみました', toy:'{f}で遊んでいます', bed:'{f}で、すやすや眠っています', flower:'{f}を、お部屋に飾りました', bath:'{f}で、ピカピカになりました', snack:'{f}を、もらいました', cake:'{f}で、お誕生日のお祝いです' };
function pgFxPop(p,nu){ try{ if(!p||document.visibilityState!=='visible') return; const ids=new Set((nu||[]).map(x=>x.id)), old=(p.gifts||[]).filter(x=>!ids.has(x.id)); const g=(nu||[]).filter(x=>PG_FXD[x.k]&&!old.some(o=>o.k===x.k&&o.f===x.f)).slice(-1)[0]; if(!g) return;
  const f=String(g.f||'').replace(/^\S+\s*/,'')||pgName(g.k), e=pgEmo(g.f)||pgIco(g.k), nm=esc(p.name||'うちのペット'); const a=pgPoseFor(p.kind,g.k,g.f);
  let art=''; try{ art=mpArt(p,(typeof mpStage==='function'?mpStage(p)[1]:1),a?a.id:undefined); }catch(_){}
  const D=PG_FXD[g.k], line=PG_FXLINE[g.k].replace('{f}',esc(f));
  gsZoomOpen(`<h3 class="gsz-h">🎁 ${nm}に、${esc(e)} ${esc(f)}が届きました！</h3><div class="pg-pop">${art}</div><p class="pg-pop-t"><b>${esc(g.by||'友だち')}さん</b>から。${nm}は、${line}${D>1?`<br><small>（${D}日間、公園や絵でも見られます）</small>`:''}</p><button type="button" class="pg-pop-b" data-pgpop="1">${nm}のページを見る</button>`); pgWearLater(); }catch(e){} }
document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-pgpop]'); if(!b) return; e.preventDefault(); try{ gsZoomClose(); mpOpen(); }catch(_){} });
try{ document.head.insertAdjacentHTML('beforeend','<style>.pg-pop{ max-width:340px; margin:0 auto; } .pg-pop svg{ width:100%; height:auto; display:block; border-radius:16px; } .pg-pop-t{ text-align:center; font-size:15px; line-height:1.7; margin:10px 0; } .pg-pop-t small{ color:#8A7A84; } .pg-pop-b{ display:block; margin:6px auto 0; border:0; background:#FF8FAB; color:#fff; border-radius:999px; padding:10px 18px; font:inherit; font-weight:700; font-size:15px; cursor:pointer; min-height:44px; }</style>'); }catch(e){}
// v178.87（MITSUさん）：飼い主だけが、うちのペットに服を着せる。形10×色12×模様8＝960通り。写真にも残る
const PG_CLS=[['tshirt','Tシャツ'],['tank','タンクトップ'],['sweater','セーター'],['hoodie','パーカー'],['onepiece','ワンピース'],['rain','レインコート'],['vest','ベスト'],['cape','マント'],['haramaki','はらまき'],['happi','はっぴ']];
const PG_CLC=[['ピンク','#FF8FAB'],['赤','#E8505B'],['オレンジ','#FF9F43'],['黄色','#FFD93D'],['黄緑','#9BDE7E'],['緑','#3FA36B'],['水色','#7FD3F7'],['青','#3E7BD6'],['むらさき','#A67CE0'],['白','#FFFFFF'],['黒','#3A3540'],['ベージュ','#E8D2B0']];
const PG_CLM=[['無地',''],['ボーダー','─'],['たてじま','│'],['水玉','●'],['チェック','＃'],['ハート','♥'],['星','★'],['お花','✿']];
let _pgCl=null;
function pgClOk(kind){ return kind!=='fish'&&kind!=='whale'&&kind!=='goldfish'; }
function pgClName(cl){ if(!cl) return ''; const m=PG_CLM[cl.m]||PG_CLM[0]; return `${(PG_CLC[cl.c]||PG_CLC[0])[0]}${cl.m?'の'+m[0]:''}の${(PG_CLS[cl.s]||PG_CLS[0])[1]}`; }
function pgClStr(cl){ return cl?`${cl.s}.${cl.c}.${cl.m}`:''; }
function pgClParse(v){ const m=/^(\d+)\.(\d+)\.(\d+)$/.exec(String(v||'')); if(!m) return null; const o={ s:+m[1], c:+m[2], m:+m[3] }; return PG_CLS[o.s]&&PG_CLC[o.c]&&PG_CLM[o.m]?o:null; }
function pgClOf(pp){ try{ if(pp.mine){ const me=mpGet(); return me&&me.cl||null; } if(pp.oid){ const e=pgPetOf(pp.oid); return e?pgClParse(e.cl):null; } }catch(e){} return null; }
function pgWithCl(cl,fn){ const o=_pgCl; _pgCl=cl||null; try{ return fn(); }finally{ _pgCl=o; } }
// 模様：見えている3つの面（上・左・右）にかく
function pgClPat(bx,m,col){ const M=PG_CLM[m]; if(!M||!m) return null; const [x,y,z,w,d,h]=bx; const light=/^#(FFF|FFD|E8D|9BD|7FD)/i.test(col); const pc=light?'#E8507A':'#FFFFFF';
  const F=[(u,v)=>[x+u*w,y+d,z+v*h],(u,v)=>[x+w,y+u*d,z+v*h],(u,v)=>[x+u*w,y+v*d,z+h]];
  return p=>{ let o=''; const P=(f,u,v)=>{ const q=p(...F[f](u,v)); return q[0].toFixed(1)+','+q[1].toFixed(1); };
    F.forEach((_,f)=>{ const L=(u0,v0,u1,v1,sw)=>`<polyline points="${P(f,u0,v0)} ${P(f,u1,v1)}" stroke="${pc}" stroke-width="${sw||1.1}" opacity=".85" fill="none"/>`;
      if(m===1) [.3,.62].forEach(v=>{ o+=L(0,v,1,v,1.6); });
      else if(m===2) [.2,.4,.6,.8].forEach(u=>{ o+=L(u,0,u,1); });
      else if(m===4){ [.33,.66].forEach(v=>{ o+=L(0,v,1,v,.8); }); [.25,.5,.75].forEach(u=>{ o+=L(u,0,u,1,.8); }); }
      else { const G=[[.25,.3],[.7,.35],[.45,.72],[.85,.8],[.15,.8]]; G.forEach(([u,v])=>{ const q=p(...F[f](u,v)); if(m===3) o+=`<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="1.1" fill="${pc}"/>`; else o+=`<text x="${q[0].toFixed(1)}" y="${(q[1]+1.2).toFixed(1)}" font-size="3.2" text-anchor="middle" fill="${m===5?(light?'#E8507A':'#FFE3EC'):pc}">${M[1]}</text>`; }); } });
    return o; }; }
// 服のブロック：からだ（いちばん大きいブロック）を少し大きくつつむ。前（頭のほう）を見て、形ごとに長さ・高さを変える
function pgClBoxes(T,H,cl){ const [x,y,z,w,d,h]=T, LX=w>=d, tc=LX?x+w/2:y+d/2, hc=H?(LX?H[0]+H[3]/2:H[1]+H[4]/2):tc-1, f=hc>=tc?1:-1; const col=(PG_CLC[cl.c]||PG_CLC[0])[1], dk=bkShade(col,.8);
  const mk=(a,b,z0,z1,pad,c,pat)=>{ const s0=f>0?a:1-b, s1=f>0?b:1-a; let bx,by,bw,bd; if(LX){ bx=x+s0*w-pad*.3; bw=(s1-s0)*w+pad*.6; by=y-pad; bd=d+2*pad; } else { by=y+s0*d-pad*.3; bd=(s1-s0)*d+pad*.6; bx=x-pad; bw=w+2*pad; } const B=[bx,by,z+z0*h,bw,bd,(z1-z0)*h]; return B.concat([c||col, pat===false?null:pgClPat(B,cl.m,c||col)]); };
  const hood=()=>{ const s0=f>0?.86:0, s1=f>0?1:.14; return LX?[x+s0*w,y+d*.2,z+h*1.0,(s1-s0)*w,d*.6,h*.22,col,null]:[x+w*.2,y+s0*d,z+h*1.0,w*.6,(s1-s0)*d,h*.22,col,null]; };
  const e=.035; switch(PG_CLS[cl.s]&&PG_CLS[cl.s][0]){
    case 'tank': return [mk(.35,.96,.42,1.0,e)];
    case 'sweater': return [mk(.1,1.0,.12,1.0,e+.01),mk(.9,1.03,.75,1.06,e+.03,dk,false)];
    case 'hoodie': return [mk(.15,1.0,.18,1.0,e),hood()];
    case 'onepiece': return [mk(.05,1.0,.32,1.0,e),mk(.0,.75,-.1,.42,e+.06)];
    case 'rain': return [mk(0,1.03,.08,1.0,e+.01),hood()];
    case 'vest': return [mk(.42,.86,.3,1.0,e)];
    case 'cape': return [mk(0,.92,.82,1.04,e+.07),mk(.88,1.03,.7,1.05,e+.03,dk,false)];
    case 'haramaki': return [mk(.35,.7,-.02,1.0,e)];
    case 'happi': return [mk(.2,1.0,.2,1.0,e),mk(.92,1.02,.2,1.0,e+.01,'#FFFFFF',false)];
    default: return [mk(.3,1.0,.25,1.0,e)]; } }
if(typeof pbDraw==='function'){ const PD=pbDraw; pbDraw=function(S,x,y,b,pose){ const cl=_pgCl; if(!cl||!b||!pgClOk(b.kind)) return PD.apply(this,arguments);
  const rec=[]; const F={ p:S.p, begin(){}, end(){}, deco(){}, box(...a){ rec.push(a); } }; try{ PD.call(this,F,x,y,b,pose); }catch(e){ return PD.apply(this,arguments); }
  if(!rec.length) return PD.apply(this,arguments); const v=rec.map(a=>a[3]*a[4]*a[5]); const ti=v.indexOf(Math.max(...v)); let hi=-1, hv=-1; v.forEach((q,i)=>{ if(i!==ti&&q>hv){ hv=q; hi=i; } });
  let boxes=[]; try{ boxes=pgClBoxes(rec[ti],hi>=0?rec[hi]:null,cl); }catch(e){}
  const B=S.box; let n=0; S.box=function(...a){ const r=B.apply(S,a); if(n++===ti) boxes.forEach(bb=>B.apply(S,bb)); return r; }; try{ return PD.apply(this,arguments); }finally{ S.box=B; } }; }
// うちのペットの絵（いまの姿・家・公園）と、写真（とった時の服）
if(typeof mpArt==='function'){ const MA3=mpArt; mpArt=function(pp,k,pose,t){ let cl=pp&&pp.cl||null; if(t){ const x=(pp.photos||[]).find(y=>y.t===t); cl=x&&x.cl?pgClParse(x.cl):null; } return pgWithCl(cl,()=>MA3.apply(this,arguments)); }; }
if(typeof prOne==='function'){ const P5=prOne; prOne=function(pp){ return pgWithCl(pgClOf(pp),()=>P5.apply(this,arguments)); }; }
if(typeof prOpen==='function'){ const PO5=prOpen; prOpen=function(pp){ return pgWithCl(pgClOf(pp),()=>PO5.apply(this,arguments)); }; }
if(typeof mpPhoto==='function'){ const PH5=mpPhoto; mpPhoto=function(){ const r=PH5.apply(this,arguments); try{ const p=mpGet(); const x=p&&p.photos&&p.photos[p.photos.length-1]; if(x&&p.cl&&!('cl' in x)&&Date.now()-x.t<5000){ x.cl=pgClStr(p.cl); x.c=String(x.c||'')+'・'+pgClName(p.cl)+'を着て'; mpSet(p); try{ mpOpen(); }catch(_){} } }catch(e){} return r; }; }
// 服をえらぶ画面
let _pgClD=null;
function pgClPreview(){ const p=mpGet(); if(!p) return ''; let a=null; try{ a=(PP_ACTS[p.kind]||[]).find(x=>(x.b==='stand'||x.b==='perch')&&!x.pr&&!x.mk); }catch(e){} return pgWithCl(_pgClD,()=>{ try{ return mpArt(Object.assign({},p,{ cl:_pgClD }),(typeof mpStage==='function'?mpStage(p)[1]:1),a?a.id:undefined).replace('viewBox="0 0 200 150"','viewBox="35 25 130 98"'); }catch(e){ return ''; } }); }
function pgClRow(k,L,cur){ return `<div class="pg-clr" role="group">${L.map((x,i)=>k==='c'?`<button type="button" class="pg-clc${cur===i?' on':''}" data-pgcl="c|${i}" style="background:${x[1]}" aria-label="${x[0]}" title="${x[0]}"></button>`:`<button type="button" class="pg-clk${cur===i?' on':''}" data-pgcl="${k}|${i}">${k==='m'&&x[1]?x[1]+' ':''}${x[k==='s'?1:0]}</button>`).join('')}</div>`; }
function pgClHTML(){ const p=mpGet(); const D=_pgClD; return `<h3 class="gsz-h">👕 ${esc(p.name)}の服</h3><p class="pg-clh">飼い主だけが着せられます。形・色・模様を組み合わせて、960通り。</p>
  <div class="pg-clpv" id="pgClPv">${pgClPreview()}</div><p class="pg-cln" id="pgClN">${D?esc(pgClName(D)):'服を着ていません'}</p>
  <p class="pg-cll">形</p>${pgClRow('s',PG_CLS,D?D.s:-1)}<p class="pg-cll">色</p>${pgClRow('c',PG_CLC,D?D.c:-1)}<p class="pg-cll">模様</p>${pgClRow('m',PG_CLM,D?D.m:-1)}
  <div class="pg-clbt"><button type="button" class="pg-clx" data-pgcla="rand">🎲 おまかせ</button><button type="button" class="pg-clx" data-pgcla="off">脱がせる</button><button type="button" class="pg-clx pg-clgo" data-pgcla="wear">👕 着せる</button><button type="button" class="pg-clx" data-pgcla="photo">📷 着せて写真をとる</button><button type="button" class="pg-clx" data-pgcla="save">💾 画像を保存</button></div>`; }
function pgClOpen(){ const p=mpGet(); if(!p) return; if(!pgClOk(p.kind)){ gsZoomOpen(`<h3 class="gsz-h">👕 服</h3><p>${esc(p.name)}は水の中で暮らすので、服は着られません。</p>`); return; } _pgClD=p.cl?Object.assign({},p.cl):{ s:0, c:0, m:0 }; gsZoomOpen(pgClHTML()); }
function pgClRef(){ const v=document.getElementById('pgClPv'); if(v) v.innerHTML=pgClPreview(); const n=document.getElementById('pgClN'); if(n) n.textContent=_pgClD?pgClName(_pgClD):'服を着ていません';
  document.querySelectorAll('[data-pgcl]').forEach(b=>{ const [k,i]=b.dataset.pgcl.split('|'); b.classList.toggle('on',!!_pgClD&&_pgClD[k]===+i); }); }
function pgClSave(cl){ const p=mpGet(); if(!p) return; const was=p.cl; if(cl){ p.cl={ s:cl.s, c:cl.c, m:cl.m }; if(typeof mpLog==='function'&&pgClStr(was)!==pgClStr(cl)) mpLog(p,`${pgClName(cl)}を着た。`,'cl'); } else delete p.cl; mpSet(p); try{ if(typeof fbPush==='function') setTimeout(()=>fbPush(),300); }catch(e){} }
async function pgClPng(){ try{ const sv=document.querySelector('#pgClPv svg'); if(!sv) return; const xml=new XMLSerializer().serializeToString(sv); const W=800, H=600; const img=new Image(); const url='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(xml.includes('xmlns=')?xml:xml.replace('<svg','<svg xmlns="http://www.w3.org/2000/svg"'));
  await new Promise((ok,ng)=>{ img.onload=ok; img.onerror=ng; img.src=url; }); const c=document.createElement('canvas'); c.width=W; c.height=H; const g=c.getContext('2d'); g.fillStyle='#fff'; g.fillRect(0,0,W,H); g.drawImage(img,0,0,W,H);
  const blob=await new Promise(r=>c.toBlob(r,'image/png')); const p=mpGet(); const nm=`${(p&&p.name)||'pet'}-${pgYmd(Date.now())}.png`; const file=new File([blob],nm,{ type:'image/png' });
  if(navigator.canShare&&navigator.canShare({ files:[file] })){ try{ await navigator.share({ files:[file], title:'LIFE BOOK' }); return; }catch(e){ if(e&&e.name==='AbortError') return; } }
  const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=nm; document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); },1500); }catch(e){ try{ pgToast('画像を作れませんでした'); }catch(_){} } }
document.addEventListener('click',e=>{ const t=e.target.closest&&e.target.closest('[data-pgcl],[data-pgcla],[data-pgclo]'); if(!t) return; e.preventDefault(); e.stopPropagation();
  if(t.dataset.pgclo){ pgClOpen(); return; }
  if(t.dataset.pgcl){ const [k,i]=t.dataset.pgcl.split('|'); _pgClD=Object.assign({ s:0, c:0, m:0 },_pgClD||{}); _pgClD[k]=+i; pgClRef(); return; }
  const a=t.dataset.pgcla;
  if(a==='rand'){ _pgClD={ s:Math.floor(Math.random()*PG_CLS.length), c:Math.floor(Math.random()*12), m:Math.floor(Math.random()*8) }; pgClRef(); }
  else if(a==='off'){ _pgClD=null; pgClSave(null); pgClRef(); pgToast('服を脱がせました'); }
  else if(a==='wear'){ if(!_pgClD) return; pgClSave(_pgClD); pgToast(`${pgClName(_pgClD)}を着せました👕`); gsZoomClose(); try{ mpOpen(); }catch(_){} }
  else if(a==='photo'){ if(_pgClD) pgClSave(_pgClD); gsZoomClose(); try{ mpPhoto(); }catch(_){} }
  else if(a==='save'){ pgClPng(); } },true);
try{ document.head.insertAdjacentHTML('beforeend',`<style>
.pg-clh{ font-size:12px; color:#8A7A84; margin:0 0 6px; } .pg-clpv{ max-width:300px; margin:0 auto; } .pg-clpv svg{ width:100%; height:auto; display:block; border-radius:14px; }
.pg-cln{ text-align:center; font-weight:700; color:#C2476B; margin:6px 0 4px; font-size:15px; } .pg-cll{ margin:6px 0 2px; font-size:12px; font-weight:700; color:#6A4A58; }
.pg-clr{ display:flex; gap:6px; overflow-x:auto; -webkit-overflow-scrolling:touch; padding:2px 20px 6px 2px; -webkit-mask-image:linear-gradient(90deg,#000 88%,transparent); mask-image:linear-gradient(90deg,#000 88%,transparent); }
.pg-clk{ flex:0 0 auto; border:1.5px solid #F4B6C8; background:#fff; color:#6A4A58; border-radius:999px; padding:5px 11px; font:inherit; font-size:13px; min-height:34px; white-space:nowrap; cursor:pointer; } .pg-clk.on{ background:#FF8FAB; border-color:#FF8FAB; color:#fff; font-weight:700; }
.pg-clc{ flex:0 0 auto; width:34px; height:34px; border-radius:50%; border:2px solid #E8D8DF; cursor:pointer; } .pg-clc.on{ box-shadow:0 0 0 3px #fff,0 0 0 5px #E86A88; }
.pg-clbt{ display:grid; grid-template-columns:1fr 1fr; gap:6px; margin-top:10px; } .pg-clx{ border:1.5px solid #E86A88; background:#fff; color:#C2476B; border-radius:999px; padding:7px 8px; font:inherit; font-size:13px; font-weight:700; min-height:40px; cursor:pointer; } .pg-clgo{ background:#FF8FAB; color:#fff; }
.pg-hctl .pg-clb{ grid-column:1/-1; background:#F3ECFF; border-color:#A67CE0; color:#6B4FA0; }
</style>`); }catch(e){}

// v178.90（MITSUさん 2026-11-19）：Higher Self が撮った写真を、ぜんぶ1つのアルバムで見る（ペット・ペットの家・街ブラ・乗り物・Gateway の写真と動く写真・お花の部屋）
// 写真はそれぞれ今までの場所に保存したまま（消えない・動かない）。ここでは集めて、新しい順にならべるだけ。絵は画面に見えた時だけ描く（固まらないように）。
function pgHousePhoto(p,x){ try{ const q=Object.assign({},p,{ gifts:(p.gifts||[]).slice(0,x.g==null?999:x.g), cl:x.cl&&typeof pgClParse==='function'?pgClParse(x.cl):null }); return pgHouseSVG(q,{ hr:x.hr, fx:x.fx||{}, fl:x.fl||1 }); }catch(e){ return ''; } }
function hsAlbDay(d){ const m=/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/.exec(String(d||'')); return m?new Date(+m[1],m[2]-1,+m[3],12).getTime():0; }
function hsAlbDate(t){ if(!t) return ''; const d=new Date(t); return `${d.getFullYear()}.${d.getMonth()+1}.${d.getDate()}`; }
function hsAlbItems(){ const L=[];
  try{ const p=typeof mpGet==='function'?mpGet():null; if(p&&Array.isArray(p.photos)) p.photos.forEach(x=>L.push({ ty:x.h?'house':'pet', t:+x.t||0, x, p })); }catch(e){}
  try{ if(window.lbMb) window.lbMb.list().forEach(m=>L.push({ ty:'machi', t:hsAlbDay(m.a.d), x:m.a, m })); }catch(e){}
  try{ if(typeof window.lbRvAlb==='function') window.lbRvAlb().forEach(x=>L.push({ ty:'ride', t:+x.at||hsAlbDay(x.d), x })); }catch(e){}
  try{ if(typeof gwAlbum==='function') gwAlbum().forEach(r=>L.push({ ty:'gw', t:+r.t>1e12?+r.t:0, x:r })); }catch(e){}
  try{ (store.get(KEY_FLALB,[])||[]).forEach(ph=>L.push({ ty:'fl', t:+ph.t||0, x:ph })); }catch(e){}
  return L.sort((a,b)=>b.t-a.t); }
const HSA_TY={ pet:'🐾 ペット', house:'🏠 ペットの家', machi:'🏙️ 街ブラ', ride:'🚲 乗り物', gw:'🌊 Gateway', fl:'💐 お花' };
const HSA_F=[['all','全部'],['pet','🐾 ペット'],['machi','🏙️ 街ブラ'],['ride','🚲 乗り物'],['gw','🌊 Gateway'],['fl','💐 お花']];
let _hsaF='all', _hsaN=24, _hsaL=[], _hsaIO=null;
function hsAlbArt(it){ try{ const x=it.x;
  if(it.ty==='pet') return mpArt(it.p,x.k,undefined,x.t);
  if(it.ty==='house') return pgHousePhoto(it.p,x);
  if(it.ty==='machi') return window.lbMb.art(it.m);
  if(it.ty==='ride') return window.lbRvPhoto(x).svg;
  if(it.ty==='gw') return gwPhHTML('a:'+x.t);
  if(it.ty==='fl') return flPhotoSVG(x); }catch(e){} return '<p class="tiny muted">写真を描けませんでした</p>'; }
function hsAlbCap(it){ const x=it.x; let c='';
  try{ if(it.ty==='pet'||it.ty==='house') c=String(x.c||'').replace(/^\d+年\d+月\d+日・?/,'');
    else if(it.ty==='machi') c=window.lbMb.pl(it.m);
    else if(it.ty==='ride') c=(window.lbRvPhoto(x).n||'')+(x.place?' 📍'+x.place:'');
    else if(it.ty==='gw') c=x.m?'🎬 動く写真':'';
    else if(it.ty==='fl') c=typeof flPhCap==='function'?flPhCap(x):''; }catch(e){}
  return `<b>${HSA_TY[it.ty]}</b>${it.t?` <small>${hsAlbDate(it.t)}</small>`:''}${c?`<br>${esc(String(c).slice(0,60))}`:''}`; }
function hsAlbList(){ return _hsaF==='all'?_hsaL:_hsaL.filter(it=>it.ty===_hsaF||(_hsaF==='pet'&&it.ty==='house')||(it.ty===_hsaF+'g')); }
function hsAlbHTML(){ const A=hsAlbList(), show=A.slice(0,_hsaN);
  const cnt={}; _hsaL.forEach(it=>{ const k=it.ty==='house'?'pet':it.ty==='treeg'?'tree':it.ty==='parkg'?'park':it.ty==='flg'?'fl':it.ty==='gwg'?'gw':it.ty; cnt[k]=(cnt[k]||0)+1; });
  const chips=HSA_F.filter(f=>f[0]==='all'||cnt[f[0]]).map(f=>`<button type="button" class="mp-w${_hsaF===f[0]?' on':''}" data-hsaf="${f[0]}">${f[1]} ${f[0]==='all'?_hsaL.length:cnt[f[0]]}</button>`).join('');
  return `<h3 class="gsz-h">📒 アルバム</h3><p class="tiny muted">撮った写真・動く写真・友だちから届いた写真は、全部 この1つのアルバムに入ります。新しい順です。写真を押すと大きく見られます。</p>
  <div class="hsa-f">${chips}</div>${A.length?`<div class="hsa-g">${show.map((it,i)=>`<button type="button" class="hsa-c" data-hsai="${_hsaL.indexOf(it)}"><span class="hsa-a"></span><span class="hsa-t">${hsAlbCap(it)}</span></button>`).join('')}</div>${A.length>_hsaN?`<div class="np-row"><button type="button" class="mp-btn" data-hsamore="1">もっと見る（あと${A.length-_hsaN}枚）</button></div>`:''}`
  :'<p class="tiny muted">まだ写真がありません。ペットの「📷 写真をとる」「📒 アルバムに保存」、街ブラの「📸 写真をとる」などで撮ると、ここに集まります。</p>'}`; }
function hsAlbFill(){ const d=document.getElementById('gsZoom'); if(!d) return; const cs=[...d.querySelectorAll('.hsa-c:not(.hsa-done)')]; if(!cs.length) return;
  const draw=el=>{ if(el.classList.contains('hsa-done')) return; el.classList.add('hsa-done'); const it=_hsaL[+el.dataset.hsai]; if(!it) return; const a=el.querySelector('.hsa-a'); a.innerHTML=hsAlbArt(it);
    try{ if((it.ty==='gw'||it.ty==='gwg')&&typeof gwFill==='function') gwFill(a); if(it.ty==='machi') window.lbMb.freeze(a,it.x.t); a.querySelectorAll('svg').forEach(v=>{ try{ if(it.ty!=='gw') v.pauseAnimations&&v.pauseAnimations(); }catch(_){} }); }catch(_){} };
  if(_hsaIO){ try{ _hsaIO.disconnect(); }catch(_){} _hsaIO=null; }
  if('IntersectionObserver' in window){ _hsaIO=new IntersectionObserver(es=>es.forEach(e=>{ if(e.isIntersecting){ draw(e.target); _hsaIO&&_hsaIO.unobserve(e.target); } }),{ root:null, rootMargin:'200px' }); cs.forEach(c=>_hsaIO.observe(c)); }
  else cs.slice(0,12).forEach(draw); }
function hsAlbOpen(keep){ if(!keep){ _hsaF='all'; _hsaN=24; } _hsaL=hsAlbItems(); if(typeof gsZoomOpen!=='function') return; gsZoomOpen(`<div class="hsa">${hsAlbHTML()}</div>`); const d=document.getElementById('gsZoom'); if(d) d.classList.add('hsa-on'); setTimeout(hsAlbFill,30); }
function hsAlbBig(i){ const it=_hsaL[i]; if(!it) return; const L=hsAlbList(), k=L.indexOf(it);
  gsZoomOpen(`<div class="hsa hsa-big"><div class="hsa-ba">${hsAlbArt(it)}</div><p class="hsa-bc">${hsAlbCap(it)}</p><div class="pa-nav"><button type="button" class="pa-b" data-hsab="${k>0?_hsaL.indexOf(L[k-1]):-1}" ${k<=0?'disabled':''}>← まえ</button><span>${k+1} / ${L.length}</span><button type="button" class="pa-b" data-hsab="${k<L.length-1?_hsaL.indexOf(L[k+1]):-1}" ${k>=L.length-1?'disabled':''}>次 →</button></div><div class="np-row"><button type="button" class="mp-btn" data-hsaback="1">📒 アルバムに戻る</button></div></div>`);
  try{ const d=document.getElementById('gsZoom'); if((it.ty==='gw'||it.ty==='gwg')&&typeof gwFill==='function') gwFill(d); }catch(_){} }
// ペットの家を、そのまま写真に（いまの時刻・プレゼント・おしゃれ・服で）
function hsAlbSaveHouse(){ const p=mpGet(); if(!p||(typeof mpGone==='function'&&mpGone(p))) return; const t=new Date(); const fx={}; try{ const f=pgFxMine(p); Object.keys(f).forEach(k=>{ fx[k]={ e:f[k].e, f:f[k].f, by:f[k].by, t:f[k].t, until:f[k].until }; }); }catch(e){}
  const st=typeof mpStage==='function'?mpStage(p):['',1]; p.photos=p.photos||[];
  p.photos.push({ t:Date.now(), k:st[1], h:1, g:(p.gifts||[]).length, fl:typeof pgFloors==='function'?pgFloors():1, hr:t.getHours(), fx, cl:p.cl?`${p.cl.s}.${p.cl.c}.${p.cl.m}`:'', c:`${t.getFullYear()}年${t.getMonth()+1}月${t.getDate()}日・${p.name}の家で` });
  if(p.photos.length>60) p.photos=p.photos.slice(-60); try{ mpLog(p,'家の写真をとって、アルバムに保存した。','photo'); }catch(e){} mpSet(p); try{ pgToast('📒 アルバムに保存しました'); }catch(e){} mpOpen(); }
document.addEventListener('click',e=>{ const t=e.target.closest&&e.target.closest('[data-hsaf],[data-hsai],[data-hsamore],[data-hsab],[data-hsaback],[data-hsaopen],[data-hsasave]'); if(!t) return; e.preventDefault(); e.stopPropagation();
  if(t.dataset.hsasave){ hsAlbSaveHouse(); return; }
  if(t.dataset.hsaopen){ hsAlbOpen(); return; }
  if(t.dataset.hsaf){ _hsaF=t.dataset.hsaf; _hsaN=24; hsAlbOpen(true); return; }
  if(t.dataset.hsamore){ _hsaN+=24; const sy=(document.querySelector('#gsZoom .gsz-in')||{}).scrollTop||0; hsAlbOpen(true); try{ document.querySelector('#gsZoom .gsz-in').scrollTop=sy; }catch(_){} return; }
  if(t.dataset.hsaback){ hsAlbOpen(true); return; }
  if(t.dataset.hsab!=null){ const i=+t.dataset.hsab; if(i>=0) hsAlbBig(i); return; }
  if(t.dataset.hsai!=null){ hsAlbBig(+t.dataset.hsai); return; } },true);
try{ document.head.insertAdjacentHTML('beforeend',`<style>
.hsa-f{ display:flex; gap:5px; overflow-x:auto; -webkit-overflow-scrolling:touch; padding-bottom:4px; margin:6px 0 8px; } .hsa-f .mp-w{ flex:0 0 auto; font-size:12px; padding:4px 10px; min-height:32px; white-space:nowrap; }
.hsa-g{ display:grid; grid-template-columns:repeat(auto-fill,minmax(140px,1fr)); gap:10px; }
.hsa-c{ display:block; text-align:left; background:#fff; border:0; padding:6px 6px 8px; border-radius:8px; box-shadow:0 2px 8px rgba(0,0,0,.12); cursor:pointer; font:inherit; color:inherit; }
.hsa-a{ display:block; min-height:90px; background:#F7F2F5; border-radius:4px; overflow:hidden; } .hsa-a svg,.hsa-a img{ display:block; width:100%; height:auto; }
.hsa-a .gw-ph{ aspect-ratio:720/250; } .hsa-t{ display:block; font-size:11px; line-height:1.5; color:#6A5A64; margin-top:4px; } .hsa-t b{ color:#B23A64; }
.hsa-ba svg,.hsa-ba img{ display:block; width:100%; height:auto; } .hsa-bc{ font-size:13px; margin:6px 0; } .hsa-lnk{ display:block; margin:0 0 8px; font-size:13px; }
.mp-ph .pg-hs{ width:100%; height:auto; display:block; }
</style>`); }catch(e){}

// v178.169 管理人だけ：友だちのペット全員に、ごはん か 可愛い！ を まとめて贈る（1匹1件。きょう贈った子はとばす）
function pgAdmOn(){ try{ return typeof lbBulkOn==='function'&&lbBulkOn(); }catch(_){ return false; } }
function pgAdmSrc(){ const a=(window._pgFrL||[]).slice(); try{ gsFrPets(_gsFr).forEach(p=>{ if(p&&p.oid&&!p.g) a.push({ oid:p.oid, n:p.b, hs:p.owner }); }); }catch(_){} return a; }
function pgAdmPets(L){ const seen=new Set(); return (L||[]).filter(x=>x&&x.oid&&pgPetOf(x.oid)&&!seen.has(x.oid)&&seen.add(x.oid)); }
function pgAdmHTML(L){ if(!pgAdmOn()) return ''; const n=pgAdmPets(pgAdmSrc()).length; if(!n) return '';
  return `<div class="pg-adm"><p class="pg-adm-h">✅ 友だちのペット 全員（${n}匹）に まとめて贈る<small>今日 もう贈った子・すでに${PG_MAX}つ贈った子には 贈りません</small></p><p class="pg-adm-q">何を贈りますか？（押すと、全員に贈ります）</p><div class="pg-adm-b" data-pgadm9="1">${PG_KSET.map(k=>{ const c=k==='cake'?pgAdmPets(pgAdmSrc()).filter(x=>pgBday(pgPetOf(x.oid))).length:-1; return `<button type="button" class="mp-btn" data-pgadm="${k}"${c===0?' disabled title="今日お誕生日の子がいません"':''}>${pgIco(k)} ${pgName(k)}</button>`; }).join('')}</div><small class="pg-adm-s">🎂 ケーキは、今日お誕生日の子（${pgAdmPets(pgAdmSrc()).filter(x=>pgBday(pgPetOf(x.oid))).length}匹）にだけ届きます</small><p class="pg-adm-n" role="status"></p></div>${admLogHTML(PG_KSET.filter(k=>k!=='flower').concat('pflower'))}`; }
let _pgAdmBusy=false;
async function pgAdmAll(k,box){ if(_pgAdmBusy||!pgAdmOn()) return; const say=t=>{ const n=box&&box.querySelector('.pg-adm-n'); if(n) n.textContent=t; };
  if(!pgOn()){ say('いまサーバーに つながっていません。少しまってから、もう一度押してね。'); return; }
  const L=pgAdmPets(pgAdmSrc()).filter(x=>!pgSent(x.oid,k)&&!pgFull(x.oid)&&(k!=='cake'||pgBday(pgPetOf(x.oid)))); if(!L.length){ say(k==='cake'?'今日お誕生日で、まだケーキを贈れる子は いません。':`今日は もう全員に ${pgName(k)}を贈ったか、${PG_MAX}つ贈りました。また明日ね。`); return; }
  _pgAdmBusy=true; box.querySelectorAll('[data-pgadm]').forEach(b=>b.disabled=true); let ok=0, ng=0, done=0; const okN=[], ngL=[];
  try{ for(let i=0;i<L.length;i+=10){ await Promise.all(L.slice(i,i+10).map(async x=>{ let r; try{ r=await pgWrite(x.oid,k,''); }catch(_){ r='retry'; } const nm=`${x.n}（${x.hs||'友だち'}さん）`; if(r===true){ ok++; okN.push(nm); } else { ng++; ngL.push({ n:nm, w:r==='perm'?admWhy('perm'):'通信がうまくいきませんでした（もう一度押すと、のこりの子に贈れます）' }); } done++; say(`おくっています… ${done}/${L.length}匹`); })); } }
  finally{ _pgAdmBusy=false; box.querySelectorAll('[data-pgadm]').forEach(b=>b.disabled=false); }
  admLogAdd({ t:Date.now(), day:pgDay(), k:k==='flower'?'pflower':k, ok:okN, ng:ngL }); try{ const lg=box.parentNode.querySelector('.adm-log'), h=admLogHTML(PG_KSET.filter(k=>k!=='flower').concat('pflower')); if(lg) lg.outerHTML=h; else box.insertAdjacentHTML('afterend',h); }catch(_){}
  const t=`💌 ${ok}匹に ${pgIco(k)} ${pgName(k)}を贈りました`+(ng?`（${ng}匹には 届きませんでした。もう一度押すと、のこりの子に贈れます）`:''); say(t); pgToast(t); }
document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-pgadm]'); if(!b) return; e.preventDefault(); e.stopPropagation(); pgAdmAll(b.dataset.pgadm,b.closest('.pg-adm')); },true);
// v178.92（MITSUさん 2026-11-19）：うちのペットの家から「🎁 友だちにプレゼント」→ 友だちのペットをえらぶ → そのペットの画面（プレゼントのボタンがある）
function pgFrPick(){ let L=[]; try{ const seen=new Set(); L=(prPets()||[]).filter(x=>x&&x.oid&&!x.mine&&!seen.has(x.oid+'|'+x.n)&&seen.add(x.oid+'|'+x.n)); }catch(e){} window._pgFrL=L;
  gsZoomOpen(`<h3 class="gsz-h">🎁 友だちのペットにプレゼント</h3>${pgAdmHTML(L)}${L.length?`<p class="tiny muted">どの子に贈りますか？</p><div class="pg-frl">${L.map((x,i)=>{ let a=''; try{ a=prPetSVG(x.id,prPose(x),'pg-frp'); }catch(e){} return `<button type="button" class="pg-frc" data-pgfri="${i}">${a}<b>${esc(x.n)}</b><small>${esc(x.hs||'友だち')}さんのペット</small></button>`; }).join('')}</div>`:'<p>まだ、ペットを飼っている友だちがいません。友だちがペットを迎えると、ここから贈れます。</p>'}`); }
document.addEventListener('click',e=>{ const t=e.target.closest&&e.target.closest('[data-pgfr],[data-pgfri]'); if(!t) return; e.preventDefault(); e.stopPropagation();
  if(t.dataset.pgfr){ pgFrPick(); return; } const x=(window._pgFrL||[])[+t.dataset.pgfri]; if(x&&typeof prOpen==='function') prOpen(x); },true);
try{ document.head.insertAdjacentHTML('beforeend',`<style>
/* v178.92：家の下のボタンを、ぜんぶ同じ形・同じ大きさに（スマホ2列・パソコン3列） */
.pg-hctl .mp-who,.pg-hctl .mp-acts{ display:grid !important; grid-template-columns:repeat(2,minmax(0,1fr)); gap:6px; overflow:visible; flex-wrap:nowrap; margin:0; padding:0; }
.pg-hctl .mp-who{ margin:0 0 6px; }
@media (min-width:641px){ .pg-hctl .mp-who,.pg-hctl .mp-acts{ grid-template-columns:repeat(3,minmax(0,1fr)); } }
.pg-hctl .mp-w,.pg-hctl .mp-a{ width:100%; height:38px; min-height:38px; margin:0; padding:0 8px; box-sizing:border-box; border-radius:19px; border-width:1.5px; font-size:13px; line-height:1; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; display:flex; align-items:center; justify-content:center; flex:none; }
.pg-hctl .pg-clb{ grid-column:auto; }
.pg-house{ position:relative; } .pg-back{ position:absolute; top:8px; right:8px; z-index:3; height:34px; padding:0 14px; border-radius:17px; border:1.5px solid #E86A92; background:#fff; color:#B23A64; font:inherit; font-size:13px; font-weight:700; cursor:pointer; box-shadow:0 2px 6px rgba(0,0,0,.15); }
.adm-log{ margin:10px 0; padding:10px; border-radius:12px; background:#FFF9E8; border:1px solid #F2D58A; color:#6A4A58; font-size:13px; } .adm-log-h{ margin:0 0 6px; font-weight:700; } .adm-log-h small{ display:block; font-weight:400; font-size:12px; color:#8A7A84; } .adm-lr{ background:#fff; border:1px solid #F2D58A; border-radius:10px; padding:6px 8px; margin:0 0 6px; } .adm-lr summary{ cursor:pointer; line-height:1.6; } .adm-ng{ color:#C0392B; } .adm-lng{ margin:6px 0; color:#C0392B; line-height:1.6; } .adm-lok{ margin:6px 0 0; line-height:1.6; color:#6A4A58; } .adm-lr .mp-btn{ margin:4px 0; }
.pg-adm{ margin:0 0 10px; padding:10px; border-radius:12px; background:#FFF9E8; border:1px solid #F2D58A; } .pg-adm-h{ margin:0 0 8px; font-weight:700; color:#6A4A58; } .pg-adm-h small{ display:block; font-weight:400; font-size:12px; color:#8A7A84; } .pg-adm-b{ display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:6px; } .pg-adm-b .mp-btn{ padding:0 4px; font-size:13px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; } .pg-adm-b .mp-btn[disabled]{ opacity:.45; } .pg-adm-q{ margin:0 0 6px; font-size:13px; color:#6A4A58; } .pg-adm-s{ display:block; margin-top:4px; font-size:11px; color:#8A7A84; } .pg-admopen{ background:#FFF9E8 !important; border-color:#F2D58A !important; color:#8A5A00 !important; } .gsz-h+.pg-admopen{ display:block; margin:0 auto 10px; } .pg-adm-b .mp-btn{ width:100%; margin:0; } .pg-adm-n{ margin:6px 0 0; font-size:13px; color:#B23A64; min-height:1em; }
.pg-frl{ display:grid; grid-template-columns:repeat(auto-fill,minmax(130px,1fr)); gap:8px; }
.pg-frc{ display:flex; flex-direction:column; align-items:center; gap:2px; background:#fff; border:1.5px solid #F2B8C9; border-radius:14px; padding:6px 6px 8px; cursor:pointer; font:inherit; color:inherit; }
.pg-frc .pg-frp{ width:100%; height:auto; } .pg-frc b{ font-size:13px; color:#B23A64; } .pg-frc small{ font-size:11px; color:#8A7A84; }
</style>`); }catch(e){}


// v178.102（MITSUさん 2026-11-19）：公園の写真。押した時に公園にいるペットたち（服・帽子もそのまま）を写す。📒 アルバムに入り、友だちの Higher Self にも送れる
// 写真は小さなメモ（種類・名前・服・帽子・場所）。送る時は集合写真と同じ通り道（photo）に 'PK1:' をつけて送る（1000文字まで・ルールの変更なし）
const PK_ALB='pk.album', PK_GOT='pk.got', PK_SEEN='pk.seen';
function pkClean(v,n){ return String(v||'').replace(/[~^]/g,'').slice(0,n); }
function pkEncode(D){ const head=[D.t,D.W,D.H].join('^'); const L=D.list.map(q=>[pkClean(q.id,40),pkClean(q.n,8),q.m?1:0,pkClean(q.cl,10),pkClean(q.w,6),q.x,q.y].join('^'));
  let d=head+'~'+L.join('~'); while(d.length>990&&L.length>1){ L.pop(); d=head+'~'+L.join('~'); } return d; }
function pkDecode(d){ try{ const a=String(d||'').split('~'); const h=a[0].split('^'); const list=a.slice(1).map(x=>{ const q=x.split('^'); return PB_ALL[q[0]]?{ id:q[0], n:q[1]||'', m:q[2]==='1', cl:q[3]||'', w:q[4]||'', x:+q[5]||0, y:+q[6]||0 }:null; }).filter(Boolean);
  return { t:+h[0]||0, W:Math.max(200,+h[1]||390), H:Math.max(80,+h[2]||150), list }; }catch(e){ return null; } }
function pkPetArt(q){ const b=PB_ALL[q.id]; if(!b) return ''; const quad=b.kind==='dog'||b.kind==='cat'; const pose=quad?{ b:'walk', st:1.6, an:'x' }:prPose({ k:b.kind, s:q.id+q.n });
  const cl=typeof pgClParse==='function'?pgClParse(q.cl):null; const go=()=>prPetSVG(q.id,pose,'pr-art');
  try{ return (typeof pgWithCl==='function'?pgWithCl:(c,f)=>f())(cl,()=>(typeof pgWithWear==='function'?pgWithWear:(e,f)=>f())(q.w,go)); }catch(e){ return ''; } }
function pkHTML(d){ const D=typeof d==='string'?pkDecode(d):d; if(!D) return ''; let bg=''; try{ bg=prParkSVG().replace('class="pr-bg"','class="pk-bg"'); }catch(e){}
  const pw=(80/D.W*100).toFixed(2);
  return `<div class="pk-ph" style="aspect-ratio:${D.W}/${D.H}">${bg}${D.list.map(q=>`<span class="pk-p" style="left:${(q.x/10).toFixed(1)}%;bottom:${(q.y/10).toFixed(1)}%;width:${pw}%"><span class="pr-n pk-n">${q.m?'🏠 ':''}${esc(q.n)}</span><span class="pr-hop pk-hop">${pkPetArt(q)}</span></span>`).join('')}</div>`; }
function pkFitAll(){ try{ document.querySelectorAll('.pk-ph').forEach(r=>prFit(r)); if(typeof pgWearLater==='function') pgWearLater(); }catch(e){} }
function pkLater(){ setTimeout(pkFitAll,40); setTimeout(pkFitAll,400); }
function pkAlbum(){ const a=store.get(PK_ALB,[]); return Array.isArray(a)?a:[]; }
function pkSnap(){ const run=document.querySelector('.pr-run'); if(!run) return; const R=run.getBoundingClientRect(); if(!(R.width>0)) return; const list=[];
  run.querySelectorAll('.pr-p').forEach(b=>{ const p=_prL[+b.dataset.pr]; const hop=b.querySelector('.pr-hop'); if(!p||!hop) return; const r=hop.getBoundingClientRect(); if(r.right<R.left+12||r.left>R.right-12) return;
    let cl='', w=''; try{ cl=pgClStr(pgClOf(p)); }catch(e){} try{ w=pgWearOf(p); }catch(e){}
    list.push({ id:p.id, n:p.n, m:!!p.mine, cl, w, x:Math.round((r.left-R.left)/R.width*1000), y:Math.max(0,Math.round((R.bottom-r.bottom)/R.height*1000)) }); });
  // うちのペットは、いつも写す（いま画面の外にいる時は、左のほうに入れる）
  const me=_prL.find(p=>p.mine); if(me&&!list.some(q=>q.m)){ let cl='', w=''; try{ cl=pgClStr(pgClOf(me)); }catch(e){} try{ w=pgWearOf(me); }catch(e){} list.push({ id:me.id, n:me.n, m:true, cl, w, x:Math.round(16/R.width*1000), y:Math.round(14/R.height*1000) }); }
  if(!list.length){ _prL.filter(p=>!/fish|goldfish|whale/.test(p.k)).slice(0,4).forEach((p,i)=>list.push({ id:p.id, n:p.n, m:!!p.mine, cl:'', w:'', x:60+i*220, y:i%2?60:180 })); }
  if(!list.length) return; list.sort((a,b)=>b.y-a.y);
  const t=Date.now(), d=pkEncode({ t, W:Math.round(R.width), H:Math.round(R.height), list }); const A=pkAlbum(); A.unshift({ t, d, n:list.length }); store.set(PK_ALB,A.slice(0,30));
  try{ let f=document.querySelector('.mbx-flash'); if(!f){ f=document.createElement('div'); f.className='mbx-flash'; document.body.appendChild(f); } f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); setTimeout(()=>f.classList.remove('on'),600); }catch(_){}
  pkSendOpen(t,'📒 アルバムに保存しました'); }
let _pkTo=null;
function pkSendOpen(t,msg){ const r=pkAlbum().find(x=>x.t===+t); if(!r) return; const fr=typeof flFriends==='function'?flFriends():[];
  gsZoomOpen(`<h3 class="gsz-h">📷 公園の写真</h3>${msg?`<p class="pt-msg">${esc(msg)}</p>`:''}<div class="gsz-art pk-art">${pkHTML(r.d)}</div>
  <h4 class="pt-h">💌 友だちの Higher Self に送る</h4>${fr.length?`<div class="gw-tos pt-tos">${fr.map(f=>`<button type="button" class="mp-w${f.id===_pkTo?' on':''}" data-pkto="${esc(f.id)}">${esc(f.by||'友だち')}さん</button>`).join('')}</div><div class="np-row"><button type="button" class="mp-btn" data-pkgo="${r.t}">💌 この写真を送る</button></div><p class="tiny muted">1人の友だちに送れる写真は、1日${typeof FL_PH_DAYMAX!=='undefined'?FL_PH_DAYMAX:10}枚までです（ほかの写真と合わせて）。</p>`:'<p class="tiny muted">友だちとつながると、送れるようになります。</p>'}
  <div class="np-row">${typeof hsAlbOpen==='function'?'<button type="button" class="linkish" data-hsaopen="1">📒 アルバムを見る</button>':''}</div>`); pkLater(); }
async function pkSend(t){ const r=pkAlbum().find(x=>x.t===+t); if(!r) return; const fr=(typeof flFriends==='function'?flFriends():[]).find(f=>f.id===_pkTo); if(!fr) return pkSendOpen(t,'だれに送るか、選んでください。');
  const p='PK1:'+r.d; if(p.length>1000) return pkSendOpen(t,'この写真は大きすぎて、送れませんでした。');
  const b=document.querySelector('[data-pkgo]'); if(b){ b.disabled=true; b.textContent='おくっています…'; }
  if(!(typeof flOn==='function'&&flOn())&&!(typeof fbWaitOn==='function'&&await fbWaitOn(15000))) return pkSendOpen(t,'いまサーバーにつながるのを待っています。少しあとで、もう一度押してください。');
  const sent=store.get('fl.phSent',{}), key=fr.id+'|'+flDay(), n=(sent[key]||0)+1; if(n>FL_PH_DAYMAX) return pkSendOpen(t,`${fr.by||'友だち'}さんには、今日はもう${FL_PH_DAYMAX}枚送りました。また明日ね。`);
  const me=myId(), by=String(store.get(KEY_ME,'')||'').slice(0,20), id=me+'_'+flDay()+'_'+n;
  try{ await Promise.race([FB.D.setDoc(FB.D.doc(FB.db,'ids',String(fr.id),'photo',id),{ from:me, by, p, m:'', t:Date.now() }),new Promise((_,ng)=>setTimeout(()=>ng(new Error('timeout')),15000))]);
    const keep={}; Object.keys(sent).filter(x=>x.endsWith(flDay())).forEach(x=>keep[x]=sent[x]); keep[key]=n; store.set('fl.phSent',keep);
    pkSendOpen(t,`${fr.by||'友だち'}さんに、公園の写真を送りました💌`); }
  catch(err){ pkSendOpen(t,String(err&&err.code||'').includes('permission')?'まだ写真は送れません（サーバーの準備中です）。':'うまく送れませんでした。少しあとで、もう一度試してね。'); } }
function pkRecv(docId,x){ try{ const seen=store.get(PK_SEEN,[]); if(!seen.includes(docId)){ const d=String(x.p).slice(4); const D=pkDecode(d); if(D&&D.list.length){ store.set(PK_SEEN,seen.concat([docId]).slice(-300)); store.set(PK_GOT,(store.get(PK_GOT,[])||[]).concat([{ id:docId, d, fromBy:String(x.by||'友だち').slice(0,20), t:+x.t||Date.now() }]).slice(-40));
      try{ if(typeof pgToast==='function') pgToast(`${String(x.by||'友だち').slice(0,20)}さんから、公園の写真が届きました💌（📒 アルバムで見られます）`); }catch(_){} } } }catch(e){}
  try{ FB.D.deleteDoc(FB.D.doc(FB.db,'ids',myId(),'photo',docId)); }catch(_){} }
document.addEventListener('click',e=>{ const a=e.target.closest&&e.target.closest('[data-pksnap],[data-pkto],[data-pkgo]'); if(!a) return; e.preventDefault(); e.stopPropagation();
  if(a.dataset.pksnap) pkSnap();
  else if(a.dataset.pkto){ _pkTo=a.dataset.pkto; document.querySelectorAll('[data-pkto]').forEach(x=>x.classList.toggle('on',x===a)); }
  else if(a.dataset.pkgo) pkSend(a.dataset.pkgo); },true);
// 📒 アルバムにも入れる（自分の公園の写真・届いた公園の写真）
if(typeof hsAlbItems==='function'){ const HI=hsAlbItems; hsAlbItems=function(){ const L=HI.apply(this,arguments); try{ pkAlbum().forEach(r=>L.push({ ty:'park', t:r.t, x:r })); (store.get(PK_GOT,[])||[]).forEach(r=>L.push({ ty:'parkg', t:r.t, x:r })); }catch(e){} return L.sort((a,b)=>b.t-a.t); }; }
if(typeof hsAlbArt==='function'){ const HA=hsAlbArt; hsAlbArt=function(it){ if(it&&(it.ty==='park'||it.ty==='parkg')){ pkLater(); return pkHTML(it.x.d)||'<p class="tiny muted">写真を描けませんでした</p>'; } return HA.apply(this,arguments); }; }
if(typeof hsAlbCap==='function'){ const HC=hsAlbCap; hsAlbCap=function(it){ if(it&&(it.ty==='park'||it.ty==='parkg')){ const D=pkDecode(it.x.d); return `<b>🏞️ 公園</b> <small>${hsAlbDate(it.t)}</small><br>${it.ty==='parkg'?`💌 ${esc(it.x.fromBy)}さんから・`:''}${D?`${D.list.length}匹`:''}${it.ty==='park'?'<br>💌 押すと、友だちに送れます':''}`; } return HC.apply(this,arguments); }; }
if(typeof hsAlbBig==='function'){ const HB=hsAlbBig; hsAlbBig=function(i){ const it=_hsaL[i]; if(it&&it.ty==='park') return pkSendOpen(it.x.t,''); const r=HB.apply(this,arguments); pkLater(); return r; }; }
try{ HSA_TY.park='🏞️ 公園'; HSA_TY.parkg='🏞️ 公園'; HSA_F.splice(2,0,['park','🏞️ 公園']); }catch(e){}
if(typeof hsAlbList==='function'){ const HL=hsAlbList; hsAlbList=function(){ if(_hsaF==='park') return _hsaL.filter(it=>it.ty==='park'||it.ty==='parkg'); return HL.apply(this,arguments); }; }
try{ document.head.insertAdjacentHTML('beforeend',`<style>
.pk-snapb{ position:absolute; right:8px; bottom:6px; z-index:6; height:30px; padding:0 12px; border-radius:15px; border:1.5px solid #E86A92; background:rgba(255,255,255,.94); color:#B23A64; font:inherit; font-size:12.5px; font-weight:700; cursor:pointer; box-shadow:0 1px 4px rgba(0,0,0,.12); }
.pk-ph{ container-type:inline-size; position:relative; width:100%; overflow:hidden; border-radius:12px; background:#EAF7FF; }
.pk-ph .pk-bg{ position:absolute; left:0; bottom:0; width:100%; height:100%; }
.pk-p{ position:absolute; display:flex; flex-direction:column; align-items:center; }
.pk-ph .pk-hop{ animation:none!important; width:100%; }
.pk-ph .pr-art{ width:100%; height:auto; aspect-ratio:200/106; }
.pk-ph .pk-n{ font-size:max(5px,2.6cqw); padding:0 1.4cqw; white-space:nowrap; margin-bottom:1px; }
@media (min-width:641px){ body .pg-hctl .mp-who,body .pg-hctl .mp-acts{ grid-template-columns:repeat(auto-fill,minmax(122px,1fr))!important; gap:7px!important; } body .pg-hctl .mp-w,body .pg-hctl .mp-a,body .pg-hctl .mp-acts button{ height:36px!important; min-height:36px!important; border-radius:18px!important; font-size:13.5px!important; padding:0 8px!important; letter-spacing:0!important; } }
</style>`); }catch(e){}
// v178.96（MITSUさん 2026-11-19）：ペットのつながりの木の「集合写真」。とると 📒 アルバムに入り、友だちの Higher Self にも送れる
// 写真は小さなメモ（うちのペットと、友だちのペットの種類・名前）。送る時は お花・Gateway の写真と同じ場所（photo）に 'PT1:' をつけて送る（1000文字まで・ルールの変更なし）
const PT_ALB='pt.album', PT_GOT='pt.got', PT_SEEN='pt.seen';
function ptClean(v,n){ return String(v||'').replace(/[~^]/g,'').slice(0,n); }
function ptEncode(me,list,t){ const head=[t,ptClean(me.breed,40),ptClean(me.name,10),me.g?1:0].join('^'); const L=list.map(p=>[ptClean(p.p,40),ptClean(p.b,8),p.g?1:0].join('^'));
  let d=head+'~'+L.join('~'); while(d.length>990&&L.length){ L.pop(); d=head+'~'+L.join('~'); } return d; }
function ptDecode(d){ try{ const a=String(d||'').split('~'); const h=a[0].split('^'); const me={ breed:h[1], name:h[2], g:h[3]==='1' }; if(!PB_ALL[me.breed]) return null;
  const list=a.slice(1).map((x,i)=>{ const q=x.split('^'); return PB_ALL[q[0]]?{ p:q[0], k:PB_ALL[q[0]].kind, b:q[1]||'', g:q[2]==='1', oid:'pt'+i }:null; }).filter(Boolean); return { t:+h[0]||0, me, list }; }catch(e){ return null; } }
// 写真の絵：その時のうちのペットを幹に。ポーズは撮った時刻で決まる（あとで見ても同じ）
function ptSVG(d){ const D=typeof d==='string'?ptDecode(d):d; if(!D) return ''; const MG=mpGet, GN=typeof mpGone==='function'?mpGone:null, DN=Date.now, GL=typeof _gpList!=='undefined'?_gpList:null;
  try{ mpGet=()=>({ name:D.me.name, breed:D.me.breed, kind:(PB_ALL[D.me.breed]||{}).kind, gifts:[], photos:[] }); if(GN) mpGone=()=>!!D.me.g; if(D.t) Date.now=()=>D.t; let v=gsPetSVG(D.list,false); v=v.replace('<svg ','<svg class="pt-svg" '); return v; }
  catch(e){ return ''; } finally{ mpGet=MG; if(GN) mpGone=GN; Date.now=DN; try{ if(GL) _gpList=GL; }catch(_){} } }
function ptAlbum(){ const a=store.get(PT_ALB,[]); return Array.isArray(a)?a:[]; }
function ptSnap(i){ const me=typeof mpGet==='function'?mpGet():null; if(!me||!PB_ALL[me.breed]) return; const list=(gsChunks(gsFrPets(typeof _gsFr!=='undefined'?_gsFr:store.get(KEY_FRIEND,[])),GS_PPER)[+i||0])||[]; if(!list.length) return;
  const t=Date.now(), d=ptEncode({ breed:me.breed, name:me.name, g:typeof mpGone==='function'&&mpGone(me) },list,t); const A=ptAlbum(); A.unshift({ t, d, n:list.length }); store.set(PT_ALB,A.slice(0,30));
  try{ let f=document.querySelector('.mbx-flash'); if(!f){ f=document.createElement('div'); f.className='mbx-flash'; document.body.appendChild(f); } f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); setTimeout(()=>f.classList.remove('on'),600); }catch(_){}
  ptSendOpen(t,'📒 アルバムに保存しました'); }
let _ptTo=null;
function ptSendOpen(t,msg){ const r=ptAlbum().find(x=>x.t===+t); if(!r) return; const fr=typeof flFriends==='function'?flFriends():[];
  gsZoomOpen(`<h3 class="gsz-h">📷 ペットの木の集合写真</h3>${msg?`<p class="pt-msg">${esc(msg)}</p>`:''}<div class="gsz-art pt-art">${ptSVG(r.d)}</div>
  <h4 class="pt-h">💌 友だちの Higher Self に送る</h4>${fr.length?`<div class="gw-tos pt-tos">${fr.map(f=>`<button type="button" class="mp-w${f.id===_ptTo?' on':''}" data-ptto="${esc(f.id)}">${esc(f.by||'友だち')}さん</button>`).join('')}</div><div class="np-row"><button type="button" class="mp-btn" data-ptgo="${r.t}">💌 この写真を送る</button></div><p class="tiny muted">1人の友だちに送れる写真は、1日${typeof FL_PH_DAYMAX!=='undefined'?FL_PH_DAYMAX:10}枚までです（お花・Gateway の写真と合わせて）。</p>`:'<p class="tiny muted">友だちとつながると、送れるようになります。</p>'}
  <div class="np-row">${typeof hsAlbOpen==='function'?'<button type="button" class="linkish" data-hsaopen="1">📒 アルバムを見る</button>':''}</div>`); }
async function ptSend(t){ const r=ptAlbum().find(x=>x.t===+t); if(!r) return; const fr=(typeof flFriends==='function'?flFriends():[]).find(f=>f.id===_ptTo); if(!fr) return ptSendOpen(t,'だれに送るか、選んでください。');
  const p='PT1:'+r.d; if(p.length>1000) return ptSendOpen(t,'この写真は大きすぎて、送れませんでした。');
  const b=document.querySelector('[data-ptgo]'); if(b){ b.disabled=true; b.textContent='おくっています…'; }
  if(!(typeof flOn==='function'&&flOn())&&!(typeof fbWaitOn==='function'&&await fbWaitOn(15000))) return ptSendOpen(t,'いまサーバーにつながるのを待っています。少しあとで、もう一度押してください。');
  const sent=store.get('fl.phSent',{}), key=fr.id+'|'+flDay(), n=(sent[key]||0)+1; if(n>FL_PH_DAYMAX) return ptSendOpen(t,`${fr.by||'友だち'}さんには、今日はもう${FL_PH_DAYMAX}枚送りました。また明日ね。`);
  const me=myId(), by=String(store.get(KEY_ME,'')||'').slice(0,20), id=me+'_'+flDay()+'_'+n;
  try{ await Promise.race([FB.D.setDoc(FB.D.doc(FB.db,'ids',String(fr.id),'photo',id),{ from:me, by, p, m:'', t:Date.now() }),new Promise((_,ng)=>setTimeout(()=>ng(new Error('timeout')),15000))]);
    const keep={}; Object.keys(sent).filter(x=>x.endsWith(flDay())).forEach(x=>keep[x]=sent[x]); keep[key]=n; store.set('fl.phSent',keep);
    ptSendOpen(t,`${fr.by||'友だち'}さんに、集合写真を送りました💌`); }
  catch(err){ ptSendOpen(t,String(err&&err.code||'').includes('permission')?'まだ写真は送れません（サーバーの準備中です）。':'うまく送れませんでした。少しあとで、もう一度試してね。'); } }
function ptRecv(docId,x){ try{ const seen=store.get(PT_SEEN,[]); if(!seen.includes(docId)){ const d=String(x.p).slice(4); if(ptDecode(d)){ store.set(PT_SEEN,seen.concat([docId]).slice(-300)); store.set(PT_GOT,(store.get(PT_GOT,[])||[]).concat([{ id:docId, d, fromBy:String(x.by||'友だち').slice(0,20), t:+x.t||Date.now() }]).slice(-40));
      try{ if(typeof pgToast==='function') pgToast(`${String(x.by||'友だち').slice(0,20)}さんから、ペットの木の集合写真が届きました💌（📒 アルバムで見られます）`); }catch(_){} } } }catch(e){}
  try{ FB.D.deleteDoc(FB.D.doc(FB.db,'ids',myId(),'photo',docId)); }catch(_){} }
document.addEventListener('click',e=>{ const a=e.target.closest&&e.target.closest('[data-ptsnap],[data-ptto],[data-ptgo],[data-ptsend]'); if(!a) return; e.preventDefault(); e.stopPropagation();
  if(a.dataset.ptsnap!=null) ptSnap(a.dataset.ptsnap);
  else if(a.dataset.ptto){ _ptTo=a.dataset.ptto; document.querySelectorAll('[data-ptto]').forEach(x=>x.classList.toggle('on',x===a)); }
  else if(a.dataset.ptgo) ptSend(a.dataset.ptgo); else if(a.dataset.ptsend) ptSendOpen(a.dataset.ptsend); },true);
// 📒 アルバムにも入れる（自分の集合写真・届いた集合写真）
if(typeof hsAlbItems==='function'){ const HI=hsAlbItems; hsAlbItems=function(){ const L=HI.apply(this,arguments); try{ ptAlbum().forEach(r=>L.push({ ty:'tree', t:r.t, x:r })); (store.get(PT_GOT,[])||[]).forEach(r=>L.push({ ty:'treeg', t:r.t, x:r })); }catch(e){} return L.sort((a,b)=>b.t-a.t); }; }
if(typeof hsAlbArt==='function'){ const HA=hsAlbArt; hsAlbArt=function(it){ if(it&&(it.ty==='tree'||it.ty==='treeg')) return ptSVG(it.x.d)||'<p class="tiny muted">写真を描けませんでした</p>'; return HA.apply(this,arguments); }; }
if(typeof hsAlbCap==='function'){ const HC=hsAlbCap; hsAlbCap=function(it){ if(it&&(it.ty==='tree'||it.ty==='treeg')){ const D=ptDecode(it.x.d); return `<b>🌳 ペットの木</b> <small>${hsAlbDate(it.t)}</small><br>${it.ty==='treeg'?`💌 ${esc(it.x.fromBy)}さんから・`:''}${D?`${esc(D.me.name)}と ${D.list.length}匹`:''}${it.ty==='tree'?'<br>💌 押すと、友だちに送れます':''}`; } return HC.apply(this,arguments); }; }
if(typeof hsAlbBig==='function'){ const HB=hsAlbBig; hsAlbBig=function(i){ const it=_hsaL[i]; if(it&&it.ty==='tree') return ptSendOpen(it.x.t,''); return HB.apply(this,arguments); }; }
try{ HSA_TY.tree='🌳 ペットの木'; HSA_TY.treeg='🌳 ペットの木'; HSA_F.splice(2,0,['tree','🌳 ペットの木']); }catch(e){}
if(typeof hsAlbList==='function'){ const HL=hsAlbList; hsAlbList=function(){ if(_hsaF==='tree') return _hsaL.filter(it=>it.ty==='tree'||it.ty==='treeg'); return HL.apply(this,arguments); }; }
try{ document.head.insertAdjacentHTML('beforeend',`<style>
.pt-snapb{ margin-left:8px; height:28px; padding:0 10px; border-radius:14px; border:1.5px solid #E86A92; background:#fff; color:#B23A64; font:inherit; font-size:12px; font-weight:700; cursor:pointer; vertical-align:middle; }
.pt-row{ margin:4px 0 8px; } .pt-art svg,.hsa-a .pt-svg,.hsa-ba .pt-svg{ display:block; width:100%; height:auto; background:linear-gradient(#EAF6FF,#FFF6F9); border-radius:10px; }
.pt-msg{ background:#FFF0F5; border-radius:10px; padding:6px 10px; color:#B23A64; font-weight:700; font-size:14px; } .pt-h{ margin:12px 0 6px; font-size:15px; color:#B23A64; }
.pt-tos{ display:flex; flex-wrap:wrap; gap:6px; } .pt-sl{ font-size:11px; }
</style>`); }catch(e){}

// v178.95（MITSUさん 2026-11-19）：ペットのつながりの木の友だちのペットがふえると、家が大きくなる
// 31匹以上→2階建て、60匹→3階、90匹→4階、101匹以上→5階建てのビル。最上階は「○○不動産」のオフィス
function pgFrPetN(){ try{ return gsFrPets(typeof flFriends==='function'?flFriends():store.get(KEY_FRIEND,[])).length; }catch(e){ return 0; } }
var PG_CASTLE_ON=false; /* お城（300匹から）は作ってあるが、MITSUさん「今は公開しないで」（2026-11-19）。true で出る */
function pgFloorsOf(n){ return PG_CASTLE_ON&&n>=300?6:n>100?5:n>=90?4:n>=60?3:n>30?2:1; }
function pgFloors(){ return pgFloorsOf(pgFrPetN()); }
function pgAgencyName(p){ return `${String(p&&p.name||'うちのペット')}不動産`; }
const PG_FLW=[['#EEF6FF','#BFE3FF'],['#F2FBEF','#C9EBC0'],['#FFF6E6','#FFD8B0'],['#F6F0FF','#E3D7FF'],['#FFF0F5','#FFD3E0']];
function pgFloorRoom(y,f,V,p,office,nTen){ const H=70, c=PG_FLW[(f+(V.pid||'').length)%PG_FLW.length]; let g=`<rect x="30" y="${y}" width="300" height="${H}" fill="${V.wall[0]}" stroke="${V.wall[1]}" stroke-width="3"/><rect x="44" y="${y+8}" width="272" height="${H-16}" fill="${c[0]}"/><rect x="44" y="${y+H-14}" width="272" height="6" fill="${c[1]}"/>`;
  if(office){ g+=`<rect x="56" y="${y+12}" width="150" height="22" rx="5" fill="#B23A64"/><text x="131" y="${y+28}" font-size="12.5" font-weight="700" text-anchor="middle" fill="#fff">🏢 ${esc(pgAgencyName(p))}</text>`
      +`<rect x="70" y="${y+42}" width="70" height="12" rx="2" fill="#C98B6B"/><text x="92" y="${y+42}" font-size="13" text-anchor="middle">💻</text><text x="124" y="${y+42}" font-size="12" text-anchor="middle">📒</text>`
      +`<rect x="222" y="${y+12}" width="80" height="40" rx="4" fill="#fff" stroke="#E8A0B8" stroke-width="2"/><text x="262" y="${y+28}" font-size="10" text-anchor="middle" fill="#B23A64">🏠 かしている家</text><text x="262" y="${y+45}" font-size="13" font-weight="700" text-anchor="middle" fill="#6A4A58">${nTen||0}軒</text>`
      +`<text x="176" y="${y+54}" font-size="16" text-anchor="middle">🪴</text>`; return g; }
  [70,130,190,250].forEach((x,i)=>{ const lit=(f*7+i*3)%4!==0; g+=`<rect x="${x}" y="${y+14}" width="38" height="30" rx="3" fill="${lit?'#FFF3B0':'#BFE3FF'}" stroke="#fff" stroke-width="3"/><line x1="${x+19}" y1="${y+14}" x2="${x+19}" y2="${y+44}" stroke="#fff" stroke-width="2"/>`; });
  const deco=['🪴','🧸','📚','🛋️','🎨','🌙','⭐','🪀']; g+=`<text x="${56+((f*53)%240)}" y="${y+H-16}" font-size="13">${deco[f%deco.length]}</text>`;
  return g+`<text x="300" y="${y+12}" font-size="9" fill="#8A7A84" text-anchor="end">${f+1}F</text>`; }
function pgFloorWrap(svg,p,O){ try{ if(p&&p._rt!=null) return svg; const F0=O&&O.fl?O.fl:(O?1:pgFloors()), castle=F0>=6, F=Math.min(5,F0); if(F<=1) return svg; const D=70*(F-1), V=pgHouseV(p);
  const a=svg.indexOf('>')+1, i=svg.indexOf('<rect x="30" y="92"'), z=svg.lastIndexOf('</svg>'); if(a<=0||i<0||z<0) return svg;
  let pre=svg.slice(a,i), room=svg.slice(i,z); const open=svg.slice(0,a).replace('viewBox="0 0 360 300"',`viewBox="0 0 360 ${300+D}"`);
  pre=pre.replace('<rect width="360" height="300" rx="18"',`<rect width="360" height="${300+D}" rx="18"`).replace(/<rect y="272" width="360" height="28"/,`<rect y="${272+D}" width="360" height="28"`);
  let badge=''; room=room.replace(/<rect x="10" y="10" width="\d+" height="22" rx="11"[^>]*\/><text x="18" y="25"[^>]*>[^<]*<\/text>/,m=>{ badge=m; return ''; });
  const office=F>=5, nTen=office&&typeof rtTenants==='function'?rtTenants().length:0; let fl='';
  for(let k=F-1;k>=1;k--){ const y=92+(F-1-k)*70; fl+=pgFloorRoom(y,k,V,p,office&&k===F-1,nTen); }
  if(castle){ pre=pre.replace(V.roof,pgCastleRoof()).replace(/🏠 ([^<]*)の家<\/text>/,(m,n)=>`🏰 ${n}城</text>`); }
  else if(F>=5) pre=pre.replace(/🏠 ([^<]*)の家<\/text>/,(m,n)=>`🏢 ${n}ビル</text>`);
  if(castle) return open+pre+fl+`<g transform="translate(0 ${D})">${room}</g>`+pgCastleTowers(D)+badge+`<text x="300" y="${92+D+12}" font-size="9" fill="#8A7A84" text-anchor="end">1F</text></svg>`;
  return open+pre+fl+`<g transform="translate(0 ${D})">${room}</g>`+badge+`<text x="300" y="${92+D+12}" font-size="9" fill="#8A7A84" text-anchor="end">1F</text></svg>`; }catch(e){ return svg; } }

// v178.96（MITSUさん 2026-11-19）：友だちのペットが300匹から、住む家はお城
function pgCastleRoof(){ let r=`<rect x="22" y="50" width="316" height="44" fill="#B8B4C8"/><rect x="34" y="60" width="292" height="34" fill="#D3D0E0"/>`; for(let x=22;x<330;x+=28) r+=`<rect x="${x}" y="38" width="16" height="14" fill="#B8B4C8"/>`;
  return r+`<line x1="180" y1="38" x2="180" y2="8" stroke="#6A5A7A" stroke-width="2"/><path d="M180 8 l22 6 l-22 6z" fill="#E86A92"/><rect x="164" y="64" width="32" height="30" rx="16" fill="#7B5CC9" opacity=".25"/>`; }
function pgCastleTowers(D){ const T=(x)=>{ const w=34, top=64, bot=272+D; let g=`<rect x="${x}" y="${top}" width="${w}" height="${bot-top}" fill="#C9C5D8" stroke="#9A96AE" stroke-width="2"/>`;
    for(let y=top+40;y<bot-20;y+=56) g+=`<rect x="${x+11}" y="${y}" width="12" height="18" rx="6" fill="#FFF3B0" stroke="#fff" stroke-width="2"/>`;
    return g+`<polygon points="${x-4},${top} ${x+w/2},${top-34} ${x+w+4},${top}" fill="#7B5CC9"/><line x1="${x+w/2}" y1="${top-34}" x2="${x+w/2}" y2="${top-52}" stroke="#6A5A7A" stroke-width="2"/><path d="M${x+w/2} ${top-52} l16 5 l-16 5z" fill="#FFB86B"/>`; };
  return T(0)+T(326); }
// v178.86（MITSUさん）：ペットだけの家。中が見える大きな部屋に、もらったプレゼント・おもちゃを飾る。うちのペットのページの一番上に出す
function pgHouseItems(p){ const by={}; (Array.isArray(p&&p.gifts)?p.gifts:[]).forEach(g=>{ if(!g||!g.k) return; (by[g.k]=by[g.k]||[]); const f=String(g.f||''); if(g.k==='love'||g.k==='food'){ by[g.k].push(g); return; } if(!by[g.k].some(x=>x.f===f)) by[g.k].push({ f, e:pgEmo(f)||pgIco(g.k), n:f.replace(/^\S+\s*/,''), by:g.by }); }); return by; }
// v178.90（MITSUさん 2026-11-19「全員が違うように」）：ペットごとに、家の屋根・かべ紙・床・ラグ・窓・カーテンが少しずつちがう（迎えた時刻と種類から決まる。毎回同じ）
function pgHouseV(p){ if(p&&p._rt!=null&&typeof rtV==='function'){ const v=rtV(p._rt); if(v) return v; } let h=2166136261; const key=String(p&&p.at||'')+'|'+String(p&&p.breed||'')+'|'+String(p&&(p.at?'':p.name)||''); for(let i=0;i<key.length;i++){ h^=key.charCodeAt(i); h=Math.imul(h,16777619); }
  let r=h>>>0; const R=n=>{ r=Math.imul(r^(r>>>15),2246822507)>>>0; r=(r+0x9E3779B9)>>>0; return (r>>>8)%n; }, P=a=>a[R(a.length)];
  const rc=P([['#FF8FAB','#FFB8CB'],['#7FB6FF','#B5D6FF'],['#8ED1A0','#BDE8C8'],['#FFB86B','#FFD6A6'],['#B79CFF','#D7C8FF'],['#FF7F7F','#FFB3B3'],['#6FCFCB','#A9E7E4'],['#E3A86B','#F2CFA3']]);
  const rs=R(4), ch=R(3);
  let roof=ch===0?'':`<rect x="${ch===1?262:76}" y="${rs===1?32:20}" width="22" height="40" fill="#C98B6B"/><rect x="${ch===1?258:72}" y="${rs===1?28:16}" width="30" height="8" rx="2" fill="#A86F52"/>`;
  roof+=rs===0?`<polygon points="12,94 180,14 348,94" fill="${rc[0]}"/><polygon points="34,94 180,28 326,94" fill="${rc[1]}"/>`
    :rs===1?`<polygon points="8,94 180,40 352,94" fill="${rc[0]}"/><polygon points="30,94 180,52 330,94" fill="${rc[1]}"/>`
    :rs===2?`<path d="M12 94 Q180 -12 348 94Z" fill="${rc[0]}"/><path d="M34 94 Q180 10 326 94Z" fill="${rc[1]}"/>`
    :`<rect x="14" y="46" width="332" height="50" rx="12" fill="${rc[0]}"/><rect x="30" y="56" width="300" height="38" rx="9" fill="${rc[1]}"/>${[60,120,180,240,300].map(x=>`<circle cx="${x}" cy="50" r="4" fill="${rc[1]}"/>`).join('')}`;
  const wall=P([['#FFF1E2','#E8C4A0','#FFF9F3','#F6DFC8'],['#EEF6FF','#B9CFE8','#F7FBFF','#DCE8F5'],['#F2FBEF','#BCD9B1','#FAFFF7','#E0EED9'],['#FFF0F5','#E8B4C8','#FFF8FB','#F6DCE6'],['#F6F0FF','#C9B8E8','#FBF8FF','#E6DCF6'],['#FFFBE6','#E8D89A','#FFFDF2','#F4EBC4']]);
  const [a,b]=P([['#FFD3E0','#E3D7FF'],['#BFE3FF','#FFE3A3'],['#C9EBC0','#FFD3E0'],['#FFD8B0','#C8E6FF'],['#E3D7FF','#FFF0A8'],['#FFC9C9','#C9F0E8'],['#F9D9A8','#D3ECC4']]);
  const pt=R(8), pid='pgWp'+(h>>>0).toString(36), W=(w,hh,x)=>`<pattern id="${pid}" width="${w}" height="${hh}" patternUnits="userSpaceOnUse">${x}</pattern>`;
  const pat=pt===0?W(16,16,`<circle cx="4" cy="4" r="1.6" fill="${a}"/><circle cx="12" cy="12" r="1.6" fill="${b}"/>`)
    :pt===1?W(14,14,`<rect width="6" height="14" fill="${a}" opacity=".7"/>`)
    :pt===2?W(20,20,`<rect width="10" height="10" fill="${a}" opacity=".55"/><rect x="10" y="10" width="10" height="10" fill="${b}" opacity=".55"/>`)
    :pt===3?W(22,22,`<text x="2" y="10" font-size="9" fill="${a}">♥</text><text x="13" y="21" font-size="9" fill="${b}">♥</text>`)
    :pt===4?W(24,24,`<text x="3" y="11" font-size="9" fill="${a}">★</text><text x="15" y="23" font-size="8" fill="${b}">★</text>`)
    :pt===5?W(18,18,`<polygon points="9,2 15,9 9,16 3,9" fill="${a}" opacity=".6"/>`)
    :pt===6?W(24,12,`<path d="M0 8 Q6 2 12 8 T24 8" fill="none" stroke="${a}" stroke-width="2"/>`)
    :W(24,24,`<text x="2" y="11" font-size="10" fill="${a}">✿</text><text x="14" y="23" font-size="9" fill="${b}">✿</text>`);
  const fl=P([['#E8C696','#D6AE7A'],['#D9B48A','#B88A5A'],['#F1E0C0','#D8C19A'],['#CFE3EA','#A9C6D2'],['#E9D3E8','#CDAFCB'],['#D7E6C4','#B4CC98'],['#F3D9C6','#D9B49A']]), ft=R(3);
  let floor=[230,244,260].map(y=>`<line x1="${(52-(y-218)*19/58).toFixed(0)}" y1="${y}" x2="${(308+(y-218)*19/58).toFixed(0)}" y2="${y}" stroke="${fl[1]}" stroke-width="1"/>`).join('');
  if(ft===1) floor+=[1,2,3,4,5,6,7].map(i=>`<line x1="${52+i*32}" y1="218" x2="${(33+i*36.75).toFixed(0)}" y2="276" stroke="${fl[1]}" stroke-width="1"/>`).join('');
  if(ft===2) floor=`<polygon points="70,224 290,224 304,270 56,270" fill="${fl[1]}" opacity=".35"/>`;
  const rg=P(['#FFD3E0','#CDE7FF','#D7F2C8','#FFE6B3','#E6DAFF','#FFD0C2']), rt=R(3);
  const rug=rt===0?`<ellipse cx="180" cy="256" rx="78" ry="13" fill="${rg}" opacity=".9"/>`:rt===1?`<rect x="104" y="244" width="152" height="24" rx="8" fill="${rg}" opacity=".9"/><rect x="112" y="248" width="136" height="16" rx="6" fill="none" stroke="#fff" stroke-width="1.5" stroke-dasharray="4 3"/>`:`<ellipse cx="180" cy="256" rx="82" ry="14" fill="${rg}" opacity=".9"/><ellipse cx="180" cy="256" rx="56" ry="9" fill="#fff" opacity=".45"/>`;
  return { pid, roof, wall, pat, fl:fl[0], floor, rug, wrx:P([4,12,26]), wf:P(['#fff','#FFE7A8','#D8F0FF','#FFD6E4']), cur:P(['#FF9FB9','#9FD0FF','#B9E6A0','#FFC98A','#CDB6FF','#FFB3B3']) }; }
function pgHouseSVG(p,O){ const T=(x,y,z,e,t)=>`<text x="${x}" y="${y}" font-size="${z}" text-anchor="middle">${t?`<title>${esc(t)}</title>`:''}${esc(e)}</text>`;
  const I=pgHouseItems(p), fx=O&&O.fx?O.fx:pgFxMine(p), hr=O&&O.hr!=null?O.hr:new Date().getHours(), night=hr<6||hr>=19, eve=hr>=17&&hr<19;
  const sky=night?['#1E2A55','#3B4A80']:eve?['#FFB38A','#FFD9B8']:['#8FD3FF','#DDF3FF']; const V=pgHouseV(p);
  let o=`<svg class="pg-hs" viewBox="0 0 360 300" role="img" aria-label="${esc(p.name)}の家"><defs><linearGradient id="pgSky${night?'n':eve?'e':'d'}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient>${V.pat}</defs>
  <rect width="360" height="300" rx="18" fill="${night?'#2A3566':'#EAF6FF'}"/><rect y="272" width="360" height="28" fill="${night?'#3E6A4A':'#BFE3A6'}"/>
  ${V.roof}
  <text x="180" y="78" font-size="15" font-weight="700" text-anchor="middle" fill="#B23A64">🏠 ${esc(p.name)}の家</text>
  <rect x="30" y="92" width="300" height="186" fill="${V.wall[0]}" stroke="${V.wall[1]}" stroke-width="3"/>
  <rect x="52" y="106" width="256" height="112" fill="${V.wall[2]}"/><rect x="52" y="106" width="256" height="112" fill="url(#${V.pid})"/>
  <polygon points="33,94 52,106 52,218 33,276" fill="${V.wall[3]}"/><polygon points="327,94 308,106 308,218 327,276" fill="${V.wall[3]}"/>
  <polygon points="52,218 308,218 327,276 33,276" fill="${V.fl}"/>${V.floor}
  ${V.rug}
  <rect x="214" y="114" width="78" height="52" rx="${V.wrx}" fill="url(#pgSky${night?'n':eve?'e':'d'})" stroke="${V.wf}" stroke-width="4"/>${night?'<circle cx="270" cy="130" r="7" fill="#FFF3B0"/><circle cx="236" cy="126" r="1.4" fill="#fff"/><circle cx="252" cy="148" r="1.2" fill="#fff"/>':'<circle cx="272" cy="128" r="8" fill="#FFE680"/>'}<line x1="253" y1="114" x2="253" y2="166" stroke="#fff" stroke-width="3"/><path d="M212 112 q10 30 -2 56 h12 q-6 -28 0 -56z" fill="${V.cur}"/><path d="M294 112 q-10 30 2 56 h-12 q6 -28 0 -56z" fill="${V.cur}"/>
  <rect x="58" y="178" width="96" height="5" rx="2" fill="#C98B6B"/><rect x="164" y="178" width="40" height="5" rx="2" fill="#C98B6B"/>`;
  // おしゃれ：かべのフック
  (I.wear||[]).slice(0,5).forEach((x,i)=>{ const X=68+i*20; o+=`<circle cx="${X}" cy="118" r="2.4" fill="#C98B6B"/>`+T(X,138,15,x.e,`${x.n}（${x.by}さんから）`); });
  // たな：お花・おやつ・おていれ
  const shelf=[].concat((I.flower||[]).slice(0,3),(I.snack||[]).slice(0,2),(I.bath||[]).slice(0,2)).slice(0,6); shelf.forEach((x,i)=>{ o+=T(i<4?68+i*25:176+(i-4)*18,176,i<4?17:14,x.e,`${x.n}（${x.by}さんから）`); });
  // ケーキ：お誕生日の写真立て
  if(I.cake&&I.cake.length) o+=`<rect x="166" y="112" width="34" height="38" rx="3" fill="#fff" stroke="#E8A0B8" stroke-width="2"/>`+T(183,138,18,'🎂','お誕生日のケーキ')+(I.cake.length>1?`<text x="183" y="162" font-size="10" text-anchor="middle" fill="#B23A64">×${I.cake.length}</text>`:'');
  // 可愛い！のお手紙ボード
  const nl=(I.love||[]).length; if(nl) o+=`<rect x="220" y="176" width="70" height="34" rx="4" fill="#F2D3A8" stroke="#C98B6B" stroke-width="2"/><text x="255" y="198" font-size="13" text-anchor="middle" fill="#8A4A20">💌 ×${nl}<title>とどいた「可愛い！」</title></text>`;
  // ベッド・おもちゃ（床）
  if(I.bed&&I.bed.length) o+=T(82,262,40,I.bed[0].e,`${I.bed[0].n}（${I.bed[0].by}さんから）`)+(I.bed[1]?T(290,268,28,I.bed[1].e,I.bed[1].n):'');
  const TP=[[128,272,18],[256,272,18],[300,248,16],[148,236,15],[214,234,15],[66,232,15]]; (I.toy||[]).slice(0,6).forEach((x,i)=>{ const q=TP[i]; o+=T(q[0],q[1],q[2],x.e,`${x.n}（${x.by}さんから）`); });
  if((I.food||[]).length) o+=T(234,266,16,'🥣','ごはんのお皿');
  // ペット（いまの姿勢）
  let pet=''; try{ const a=ppAct(p.kind,ppNow(p)); pet=pgWithWear(fx.wear&&fx.wear.e,()=>pgWithCl(p.cl,()=>prPetSVG(p.breed,a,'pg-hp'))); }catch(e){}
  const k=p.kind; if(k==='fish') o+=`<rect x="122" y="190" width="116" height="64" rx="6" fill="#BFE7FF" opacity=".85" stroke="#fff" stroke-width="3"/><rect x="132" y="254" width="96" height="10" fill="#C98B6B"/>`; else if(k==='whale') o+=`<ellipse cx="180" cy="250" rx="96" ry="20" fill="#9AD8FF" stroke="#fff" stroke-width="3"/>`; else if(k==='bird'||k==='eagle'||k==='hawk') o+=`<line x1="150" y1="236" x2="210" y2="236" stroke="#8A5A3A" stroke-width="4"/><line x1="180" y1="236" x2="180" y2="268" stroke="#8A5A3A" stroke-width="4"/>`;
  if(pet){ const box=k==='fish'?[132,186,96,62]:k==='whale'?[100,190,160,70]:[96,168,168,92]; const sc=(box[2]/200).toFixed(3); pet=pet.replace(/^<svg[^>]*>/,`<g transform="translate(${box[0]} ${box[1]+(box[3]-106*sc)/2}) scale(${sc})">`).replace(/<\/svg>$/,'</g>'); o+=pet; }
  if(fx.bath) o+=`<text x="128" y="196" font-size="13" class="pgx-tw">✨</text><text x="236" y="186" font-size="11" class="pgx-tw pgx-tw2">✨</text>`;
  if(fx.cake) o+=T(250,250,22,'🎂','今日はお誕生日');
  const C=typeof pmCounts==='function'?pmCounts(p):{l:0,f:0,o:0}; o+=`<rect x="10" y="10" width="${C.o?132:96}" height="22" rx="11" fill="#fff" opacity=".9"/><text x="18" y="25" font-size="12" fill="#B23A64">💗${C.l} ${PM_FOODI&&PM_FOODI[k]||'🍎'}${C.f}${C.o?` 🎁${C.o}`:''}</text>`;
  if(!Object.keys(I).length) o+=`<text x="180" y="208" font-size="11" text-anchor="middle" fill="#8A7A84">プレゼントが届くと、ここに飾られます</text>`;
  return typeof pgFloorWrap==='function'?pgFloorWrap(o+'</svg>',p,O):o+'</svg>'; }
// うちのペットのページ：一番上を大きな家に。その下に、だれがお世話するか・お世話のボタンを小さくまとめる
if(typeof mpPageHTML==='function'){ const MP3=mpPageHTML; mpPageHTML=function(){ let h=MP3.apply(this,arguments); try{ const p=mpGet(); if(!p||(typeof mpGone==='function'&&mpGone(p))) return h;
  const a=h.indexOf('<div class="mp-top">'); if(a<0) return h; const s0=h.indexOf('<svg',a); if(s0<0) return h; let dep=0, i=s0, e0=-1; const re=/<svg\b|<\/svg>/g; re.lastIndex=s0; let m; while((m=re.exec(h))){ dep+=m[0]==='</svg>'?-1:1; if(!dep){ e0=m.index+6; break; } } if(e0<0) return h;
  let rest=h.slice(e0); const ac=rest.indexOf('<div class="mp-acts">'); let ctl='';
  if(ac>=0){ const ae=rest.indexOf('</div>',ac)+6; const w0=rest.indexOf('<p class="tiny muted">あなた（Higher Self）'); const st=w0>=0&&w0<ac?w0:ac; ctl=rest.slice(st,ae).replace('さんぽに行ってあげて','さんぽ').replace('なでてあげて','なでる').replace('ごはんをあげて','ごはん').replace('あそんであげて','遊ぶ').replace('写真をとる','写真').replace(/>(お父さん|お母さん|お兄さん|お姉さん|弟|妹)の/g,(m,c)=>'>'+({'お父さん':'父','お母さん':'母','お兄さん':'兄','お姉さん':'姉','弟':'弟','妹':'妹'})[c]+' '); ctl=ctl.replace(/<\/div>$/,`<button type="button" class="mp-a pg-hsv" data-hsasave="1">📒 保存</button><button type="button" class="mp-a pg-hsv" data-hsaopen="1">📖 アルバム</button><button type="button" class="mp-a pg-gfb" data-pgfr="1">🎁 プレゼント</button></div>`); if(pgClOk(p.kind)) ctl=ctl.replace(/<\/div>$/,`<button type="button" class="mp-a pg-clb" data-pgclo="1">👕 着せ替え</button>${typeof pgShOk==='function'&&pgShOk(p.kind)?'<button type="button" class="mp-a pg-clb" data-pgsho="1">👟 靴・くつ下</button>':''}</div>`); rest=rest.slice(0,st)+rest.slice(ae); }
  /* v178.192：ごはんの選択はボタンのすぐ下に（下の方に出て見えなかった） */ { const fa=rest.indexOf('<div class="mp-food">'); if(fa>=0&&ctl){ const fe=rest.indexOf('</div>',fa)+6; ctl=ctl+rest.slice(fa,fe); rest=rest.slice(0,fa)+rest.slice(fe); } }
  return h.slice(0,a)+`<div class="pg-house">${pgHouseSVG(p)}<button type="button" class="pg-back" data-mp="close">← 戻る</button></div>${ctl?`<div class="pg-hctl">${ctl}</div>`:''}<div class="mp-top pg-ht">`+rest; }catch(e){ return h; } }; }
// 公園で、うちのペットを押した時も、まず家へ

// v178.95（MITSUさん 2026-11-19）：101匹をこえると「○○不動産」。友だちの Higher Self が「部屋をかりたい」→ 飼い主が「貸す」で成立。1匹に一戸建て1軒
// 申しこみ・返事は、写真と同じ通り道（photo）に 'RT1:'＋JSON で送る（ルールの変更なし）。名簿などは、それぞれの端末に保存
const RT_REQ='rt.req', RT_TEN='rt.ten', RT_HOME='rt.home', RT_SENT='rt.sent', RT_SEEN='rt.seen';
// 貸す家の種類（今までの家と、ガラッとちがう雰囲気）
const RT_HT=[
 { n:'ログハウス', e:'🪵', bg:['#DFF2D8','#7FB069'], roof:['#7A4A2A','#A0673F'], rs:0, wall:['#E7C9A0','#8A5A3A','#F2DDBC','#D9B48A'], pat:['l','#C99A68'], fl:['#B98352','#8A5A3A'], ft:0, rug:'#D7F2C8', cur:'#9FD08A', out:['🌲','🌲'] },
 { n:'海辺のコテージ', e:'🌊', bg:['#CFEFFF','#F3DFA8'], roof:['#3A8FD6','#7FC0F0'], rs:1, wall:['#FFFFFF','#9CC9E8','#F7FBFF','#DCEBF7'], pat:['s','#BFE3FF'], fl:['#F1E0C0','#D8C19A'], ft:0, rug:'#BFE3FF', cur:'#9FD0FF', out:['🌊','🐚'] },
 { n:'森のツリーハウス', e:'🌳', bg:['#CFEFC6','#6FA85A'], roof:['#3E8E41','#7CC36E'], rs:2, wall:['#D9B48A','#8A5A3A','#EBD2AE','#C99A68'], pat:['f','#9FD08A'], fl:['#A9784A','#7A4A2A'], ft:0, rug:'#FFE6B3', cur:'#B9E6A0', out:['🍃','🐿️'] },
 { n:'雪のかまくら', e:'⛄', bg:['#E6F2FF','#FFFFFF'], roof:['#F4F8FF','#DDEBFA'], rs:2, wall:['#F4F8FF','#B8CDE6','#FFFFFF','#E3EDF8'], pat:['d','#CFE3FA'], fl:['#DDEBFA','#B8CDE6'], ft:1, rug:'#FFD0C2', cur:'#CDE7FF', out:['⛄','❄️'] },
 { n:'和風の家', e:'🎋', bg:['#E9F3E1','#9CC27E'], roof:['#4A4A55','#6E6E7A'], rs:1, wall:['#FFF8EA','#8A6A4A','#FFFDF5','#EADCC4'], pat:['g','#D8C8A8'], fl:['#C9D79A','#9FB06A'], ft:1, rug:'#E9D3A8', cur:'#E8D8B8', out:['🎋','🏮'] },
 { n:'お城', e:'🏰', bg:['#E8E4FF','#A6C98A'], roof:['#7B5CC9','#A88BE8'], rs:3, wall:['#E4E4EC','#9A9AAE','#F2F2F7','#CFCFDB'], pat:['c','#D3D3E0'], fl:['#B9B0D6','#8F86B3'], ft:1, rug:'#C9302C', cur:'#B79CFF', out:['🚩','🌹'] },
 { n:'南国の家', e:'🌴', bg:['#BFF0FF','#F7E2A6'], roof:['#E6B85C','#F2D58F'], rs:1, wall:['#FFF3C4','#E0A84A','#FFF9E0','#F7E1A0'], pat:['h','#FFC98A'], fl:['#E8C696','#C9A06A'], ft:0, rug:'#FF9FB9', cur:'#FFB86B', out:['🌴','🌺'] },
 { n:'星空のドーム', e:'🌌', bg:['#1E2A55','#3B4A80'], roof:['#3B2E7A','#5B4AA8'], rs:2, wall:['#2E3A6E','#7B8BD0','#25305E','#3A4785'], pat:['t','#FFE680'], fl:['#46508A','#2E3A6E'], ft:1, rug:'#7B5CC9', cur:'#5B4AA8', out:['🌙','✨'] },
 { n:'お菓子の家', e:'🍭', bg:['#FFE9F2','#FFD3E0'], roof:['#7A4A2A','#A0673F'], rs:3, wall:['#FFD3E0','#C96A8A','#FFE9F2','#F7BFD2'], pat:['h','#FF8FAB'], fl:['#C98B6B','#A0673F'], ft:1, rug:'#FFF0A8', cur:'#FF9FB9', out:['🍭','🍬'] },
 { n:'灯台の家', e:'🗼', bg:['#CFEFFF','#7FC0F0'], roof:['#D93A3A','#F07070'], rs:0, wall:['#FFFFFF','#D93A3A','#FFF6F6','#F7DADA'], pat:['s','#F7C4C4'], fl:['#E3D7C4','#C9B79A'], ft:0, rug:'#BFE3FF', cur:'#FF7F7F', out:['⚓','🐬'] } ];
function rtV(ht){ const T=RT_HT[ht]; if(!T) return null; const pid='pgRt'+ht, a=T.pat[1], W=(w,h,x)=>`<pattern id="${pid}" width="${w}" height="${h}" patternUnits="userSpaceOnUse">${x}</pattern>`;
  const pat=T.pat[0]==='l'?W(20,12,`<rect width="20" height="2" y="10" fill="${a}"/>`):T.pat[0]==='s'?W(14,14,`<rect width="6" height="14" fill="${a}" opacity=".8"/>`):T.pat[0]==='f'?W(24,24,`<text x="2" y="12" font-size="10" fill="${a}">✿</text>`)
    :T.pat[0]==='d'?W(16,16,`<circle cx="5" cy="5" r="2" fill="${a}"/>`):T.pat[0]==='g'?W(22,22,`<rect x="0" y="0" width="22" height="22" fill="none" stroke="${a}" stroke-width="1.6"/>`):T.pat[0]==='c'?W(24,14,`<rect width="24" height="14" fill="none" stroke="${a}" stroke-width="1.5"/><line x1="12" y1="0" x2="12" y2="7" stroke="${a}" stroke-width="1.5"/>`)
    :T.pat[0]==='h'?W(22,22,`<text x="2" y="11" font-size="9" fill="${a}">♥</text><text x="13" y="21" font-size="8" fill="${a}">♥</text>`):W(24,24,`<text x="3" y="11" font-size="9" fill="${a}">★</text><text x="15" y="22" font-size="7" fill="${a}">✦</text>`);
  const rc=T.roof, rs=T.rs; let roof=rs===0?`<polygon points="12,94 180,14 348,94" fill="${rc[0]}"/><polygon points="34,94 180,28 326,94" fill="${rc[1]}"/>`:rs===1?`<polygon points="8,94 180,40 352,94" fill="${rc[0]}"/><polygon points="30,94 180,52 330,94" fill="${rc[1]}"/>`:rs===2?`<path d="M12 94 Q180 -12 348 94Z" fill="${rc[0]}"/><path d="M34 94 Q180 10 326 94Z" fill="${rc[1]}"/>`:`<rect x="14" y="46" width="332" height="50" rx="4" fill="${rc[0]}"/>${[20,64,108,152,196,240,284].map(x=>`<rect x="${x}" y="34" width="22" height="14" fill="${rc[0]}"/>`).join('')}<rect x="30" y="56" width="300" height="38" rx="4" fill="${rc[1]}"/>`;
  roof=`<text x="40" y="92" font-size="26">${T.out[0]}</text><text x="300" y="92" font-size="22">${T.out[1]}</text>`+roof;
  const fl=T.fl; let floor=[230,244,260].map(y=>`<line x1="${(52-(y-218)*19/58).toFixed(0)}" y1="${y}" x2="${(308+(y-218)*19/58).toFixed(0)}" y2="${y}" stroke="${fl[1]}" stroke-width="1"/>`).join(''); if(T.ft===1) floor+=[1,2,3,4,5,6,7].map(i=>`<line x1="${52+i*32}" y1="218" x2="${(33+i*36.75).toFixed(0)}" y2="276" stroke="${fl[1]}" stroke-width="1"/>`).join('');
  return { pid, roof, wall:T.wall, pat, fl:fl[0], floor, rug:`<ellipse cx="180" cy="256" rx="80" ry="14" fill="${T.rug}" opacity=".9"/>`, wrx:rs===2?26:6, wf:'#fff', cur:T.cur, bg:T.bg }; }
function rtGet(k,d){ try{ const v=store.get(k,d); return v==null?d:v; }catch(e){ return d; } }
function rtTenants(){ const a=rtGet(RT_TEN,[]); return Array.isArray(a)?a:[]; }
function rtReqs(){ const a=rtGet(RT_REQ,[]); return Array.isArray(a)?a:[]; }
function rtHome(){ const h=rtGet(RT_HOME,null); return h&&RT_HT[h.ht]?h:null; }
function rtIsAgency(){ try{ return pgFloors()>=5; }catch(e){ return false; } }
function rtFrAgency(oid){ try{ const e=pgPetOf(oid); const m=/(?:^|\|)re=(\d)@/.exec(String(e&&e.w||'')); return m&&+m[1]>=5; }catch(e){ return false; } }
function rtFrName(oid){ const f=(typeof flFriends==='function'?flFriends():[]).find(x=>x.id===oid); return f&&f.by||'友だち'; }
// 友だちに、うちが不動産かどうか知らせる（~pet 行の w の先頭に re=階数）
if(typeof pgFxStr==='function'){ const PF=pgFxStr; pgFxStr=function(p){ let r=PF.apply(this,arguments); try{ const f=pgFloors(); if(f>1) r=(`re=${f}@99991231`+(r?'|'+r:'')).slice(0,120); }catch(e){} return r; }; }
async function rtSend(toId,obj){ const fr=(typeof flFriends==='function'?flFriends():[]).find(f=>f.id===toId); if(!fr) return 'nofr';
  const p='RT1:'+JSON.stringify(obj); if(p.length>1000) return 'big';
  if(!(typeof flOn==='function'&&flOn())&&!(typeof fbWaitOn==='function'&&await fbWaitOn(15000))) return 'off';
  const sent=store.get('fl.phSent',{}), key=fr.id+'|'+flDay(), n=(sent[key]||0)+1; if(n>FL_PH_DAYMAX) return 'max';
  const me=myId(), by=String(store.get(KEY_ME,'')||'').slice(0,20), id=me+'_'+flDay()+'_'+n;
  try{ await Promise.race([FB.D.setDoc(FB.D.doc(FB.db,'ids',String(fr.id),'photo',id),{ from:me, by, p, m:'', t:Date.now() }),new Promise((_,ng)=>setTimeout(()=>ng(new Error('timeout')),15000))]);
    const keep={}; Object.keys(sent).filter(x=>x.endsWith(flDay())).forEach(x=>keep[x]=sent[x]); keep[key]=n; store.set('fl.phSent',keep); return 'ok'; }
  catch(err){ return String(err&&err.code||'').includes('permission')?'perm':'err'; } }
function rtErr(r,who){ return r==='max'?`${who}さんには、今日はもう${FL_PH_DAYMAX}回送りました。また明日ね。`:r==='off'?'いまサーバーにつながるのを待っています。少しあとで、もう一度押してください。':r==='nofr'?'友だちとして、つながっていません。':'うまく送れませんでした。少しあとで、もう一度試してね。'; }
function rtToast(t){ try{ pgToast(t); }catch(e){} }
// 受けとる
function rtRecv(docId,x){ try{ const seen=rtGet(RT_SEEN,[]); if(!seen.includes(docId)){ store.set(RT_SEEN,seen.concat([docId]).slice(-300)); const o=JSON.parse(String(x.p).slice(4))||{}; const from=String(x.from||''), by=String(x.by||'友だち').slice(0,20);
    if(o.k==='req'&&from){ const R=rtReqs().filter(r=>r.from!==from); R.push({ from, by, b:String(o.b||'').slice(0,12), p:String(o.p||''), t:+x.t||Date.now() }); store.set(RT_REQ,R.slice(-50)); rtToast(`🏠 ${by}さんのペット「${String(o.b||'').slice(0,12)}」から、部屋をかりたい申し込みが届きました`); }
    else if(o.k==='ok'&&from&&RT_HT[o.ht]){ store.set(RT_HOME,{ from, by, ag:String(o.ag||'').slice(0,20), ht:+o.ht, t:Date.now() }); const S=rtGet(RT_SENT,{}); delete S[from]; store.set(RT_SENT,S); rtToast(`🎉 ${String(o.ag||'')}で、${RT_HT[o.ht].n}をかりられました！`); }
    else if(o.k==='no'&&from){ const S=rtGet(RT_SENT,{}); delete S[from]; store.set(RT_SENT,S); rtToast(`${String(o.ag||by+'さんの不動産')}は、いま部屋がいっぱいでした。またね。`); }
    else if(o.k==='bye'&&from){ const T=rtTenants().filter(t=>t.from!==from); store.set(RT_TEN,T); rtToast(`🏠 ${by}さんのペットが、元の家に戻りました`); }
    try{ const d=document.getElementById('mpDlg'); if(typeof mpOpen==='function'&&document.querySelector('.pg-house')) mpOpen(); }catch(_){} } }catch(e){}
  try{ FB.D.deleteDoc(FB.D.doc(FB.db,'ids',myId(),'photo',docId)); }catch(_){} }
// 自分の家：借りているなら、その家を見せる
if(typeof pgHouseSVG==='function'){ const HS=pgHouseSVG; pgHouseSVG=function(p,O){ const h=rtHome(); if(!O&&h&&p&&!p._rt&&p===p){ try{ let v=HS.call(this,Object.assign({},p,{ _rt:h.ht }),O); const T=RT_HT[h.ht];
    v=v.replace(/fill="#(EAF6FF|2A3566)"\/>/,`fill="${T.bg[0]}"/>`).replace(/<rect y="272" width="360" height="28" fill="#[0-9A-Fa-f]{6}"\/>/,`<rect y="272" width="360" height="28" fill="${T.bg[1]}"/>`).replace(/🏠 ([^<]*)の家<\/text>/,(m,n)=>`${T.e} ${n}の${T.n}</text>`).replace('y="78" font-size="15" font-weight="700" text-anchor="middle" fill="#B23A64"','y="78" font-size="15" font-weight="700" text-anchor="middle" fill="#B23A64" stroke="#fff" stroke-width="3.5" paint-order="stroke"'); return v; }catch(e){} } return HS.apply(this,arguments); }; }
// 貸す家の種類を自動でえらぶ（ほかの借りているペットと、なるべくちがう家）
function rtPickHT(from){ const used=new Set(rtTenants().map(t=>t.ht)); let h=0; for(const c of String(from)) h=(h*31+c.charCodeAt(0))>>>0; for(let i=0;i<RT_HT.length;i++){ const k=(h+i)%RT_HT.length; if(!used.has(k)) return k; } return h%RT_HT.length; }
async function rtAccept(from,yes){ const R=rtReqs(), r=R.find(x=>x.from===from); if(!r) return; const p=mpGet(); const ag=pgAgencyName(p);
  if(yes){ const ht=rtPickHT(from); const res=await rtSend(from,{ k:'ok', ht, ag }); if(res!=='ok'){ rtToast(rtErr(res,r.by)); return; } const T=rtTenants().filter(t=>t.from!==from); T.push({ from, by:r.by, b:r.b, p:r.p, ht, t:Date.now() }); store.set(RT_TEN,T.slice(-100)); rtToast(`🏠 ${r.b}に、${RT_HT[ht].n}を貸しました`); }
  else { const res=await rtSend(from,{ k:'no', ag }); if(res!=='ok'&&res!=='nofr'){ rtToast(rtErr(res,r.by)); return; } rtToast('おことわりしました'); }
  store.set(RT_REQ,rtReqs().filter(x=>x.from!==from)); mpOpen(); }
async function rtAsk(oid){ const me=mpGet(); if(!me||!me.name) return rtToast('うちのペットを迎えると、申し込めます'); if(rtHome()) return rtToast('もう家をかりています。元の家に戻ってから申し込んでね');
  const res=await rtSend(oid,{ k:'req', b:String(me.name).slice(0,12), p:me.breed }); if(res!=='ok') return rtToast(rtErr(res,rtFrName(oid))); const S=rtGet(RT_SENT,{}); S[oid]=Date.now(); store.set(RT_SENT,S);
  rtToast(`🏠 申し込みました。${rtFrName(oid)}さんが「貸す」を押すと、引っこせます`); const b=document.querySelector('[data-rtask]'); if(b){ b.disabled=true; b.textContent='🏠 申し込み中です'; } }
async function rtLeave(){ const h=rtHome(); if(!h) return; store.set(RT_HOME,null); try{ await rtSend(h.from,{ k:'bye' }); }catch(e){} rtToast('🏠 元の家に戻りました'); mpOpen(); }
// 友だちのペットの画面：不動産なら「部屋をかりたい」
if(typeof prOpen==='function'){ const POR=prOpen; prOpen=function(pp){ const r=POR.apply(this,arguments); try{ if(pp&&pp.oid&&!pp.mine&&rtFrAgency(pp.oid)){ const z=document.querySelector('#gsZoom .gsz-in'); const ag=`${pp.n}不動産`, h=rtHome(), sent=rtGet(RT_SENT,{})[pp.oid];
    if(z) (z.querySelector('.gsz-back')||z.lastElementChild).insertAdjacentHTML('beforebegin',`<div class="rt-box"><b>🏢 ${esc(ag)}</b><p class="tiny muted">${esc(pp.n)}は、ペット専門の不動産をしています。一戸建てのペットハウスを、1匹に1軒 貸してくれます。</p>${h&&h.from===pp.oid?`<p>🏠 いま、ここで「${esc(RT_HT[h.ht].n)}」をかりています</p>`:`<button type="button" class="mp-btn" data-rtask="${esc(pp.oid)}" ${sent||h?'disabled':''}>${sent?'🏠 申し込み中です':h?'🏠 ほかで家をかりています':'🏠 部屋をかりたい'}</button>`}</div>`); } }catch(e){} return r; }; }
// うちのペットの家のページ：不動産のオフィス（申しこみ・名簿）／借りている家
function rtPageHTML(p){ let h=''; const home=rtHome();
  if(home) h+=`<div class="rt-box"><b>${RT_HT[home.ht].e} ${esc(home.ag||'')}から、「${esc(RT_HT[home.ht].n)}」をかりています</b><p class="tiny muted">${esc(home.by)}さんのペットの不動産です。${new Date(home.t).getMonth()+1}月${new Date(home.t).getDate()}日から。</p><button type="button" class="linkish" data-rtleave="1">🏠 元の家に戻る</button></div>`;
  const n=pgFrPetN(), F=pgFloorsOf(n);
  if(F>=5){ const R=rtReqs(), T=rtTenants();
    h+=`<div class="rt-box"><b>🏢 ${esc(pgAgencyName(p))}</b><p class="tiny muted">${F>=6?'お城の最上階で':'5階建てのビルの最上階で'}、ペット専門の不動産をしています。${PG_CASTLE_ON&&F<6?'友だちのペットが300匹になると、お城に住みます。':''}友だちの Higher Self から申し込みが届くと、ここに出ます。</p>`
     +(R.length?`<p class="rt-h">📮 部屋をかりたい申し込み（${R.length}件）</p><ul class="rt-l">${R.map(r=>`<li><b>${esc(r.b)}</b>（${esc(r.by)}さんのペット${PB_ALL[r.p]?'・'+esc(PB_ALL[r.p].name):''}）<span class="rt-bs"><button type="button" class="mp-btn" data-rtyes="${esc(r.from)}">🏠 貸す</button><button type="button" class="linkish" data-rtno="${esc(r.from)}">断る</button></span></li>`).join('')}</ul>`:'')
     +`<p class="rt-h">🏠 貸している名簿（${T.length}軒）</p>${T.length?`<table class="rt-t"><tr><th>ペット</th><th>飼い主</th><th>家</th><th>貸した日</th></tr>${T.slice().reverse().map(t=>{ const d=new Date(t.t); return `<tr><td>${esc(t.b)}</td><td>${esc(t.by)}さん</td><td>${RT_HT[t.ht]?RT_HT[t.ht].e+' '+esc(RT_HT[t.ht].n):''}</td><td>${d.getFullYear()}.${d.getMonth()+1}.${d.getDate()}</td></tr>`; }).join('')}</table>`:'<p class="tiny muted">まだ貸している家はありません。</p>'}</div>`; }
  else if(n>0&&!home) h+=`<p class="rt-hint">🏠 ${F}階建て（友だちのペット ${n}匹）。${F===1?'31匹をこえると2階建てに。':''}101匹をこえると、${esc(pgAgencyName(p))}を始めます。${PG_CASTLE_ON?'300匹からは、お城に住みます。':''}</p>`;
  return h; }
if(typeof mpPageHTML==='function'){ const MPR=mpPageHTML; mpPageHTML=function(){ let h=MPR.apply(this,arguments); try{ const p=mpGet(); if(!p||!p.name||(typeof mpGone==='function'&&mpGone(p))) return h; const x=rtPageHTML(p); if(!x) return h; const i=h.indexOf('<div class="pg-hctl">'); if(i>=0){ const j=h.indexOf('<div class="mp-top pg-ht">',i); if(j>0) return h.slice(0,j)+x+h.slice(j); } }catch(e){} return h; }; }
document.addEventListener('click',e=>{ const t=e.target.closest&&e.target.closest('[data-rtask],[data-rtyes],[data-rtno],[data-rtleave]'); if(!t) return; e.preventDefault(); e.stopPropagation(); if(t.disabled) return;
  if(t.dataset.rtask){ t.disabled=true; rtAsk(t.dataset.rtask); } else if(t.dataset.rtyes){ t.disabled=true; rtAccept(t.dataset.rtyes,true); } else if(t.dataset.rtno){ rtAccept(t.dataset.rtno,false); } else if(t.dataset.rtleave) rtLeave(); },true);
try{ document.head.insertAdjacentHTML('beforeend',`<style>
.rt-box{ background:#FFF6F9; border:1.5px solid #F2B8C9; border-radius:14px; padding:10px 12px; margin:8px 0 10px; } .rt-box>b{ color:#B23A64; font-size:15px; }
.rt-h{ margin:10px 0 4px; font-weight:700; color:#6A4A58; font-size:14px; } .rt-l{ list-style:none; margin:0; padding:0; } .rt-l li{ display:flex; flex-wrap:wrap; align-items:center; gap:6px; padding:6px 0; border-bottom:1px dashed #F2B8C9; font-size:13px; }
.rt-bs{ margin-left:auto; display:flex; gap:8px; align-items:center; } .rt-bs .mp-btn{ min-height:34px; padding:4px 14px; font-size:13px; }
.rt-t{ width:100%; border-collapse:collapse; font-size:12px; } .rt-t th,.rt-t td{ border-bottom:1px solid #F2D3DE; padding:5px 4px; text-align:left; } .rt-t th{ color:#B23A64; font-size:11px; }
.rt-hint{ font-size:12px; color:#8A7A84; margin:4px 2px 8px; }
</style>`); }catch(e){}
if(typeof prOpen==='function'){ const PO3=prOpen; prOpen=function(pp){ if(pp&&pp.mine&&typeof mpOpen==='function'){ try{ mpOpen(); return; }catch(e){} } return PO3.apply(this,arguments); }; }
try{ document.head.insertAdjacentHTML('beforeend',`<style>
.pg-house{ margin:-4px 0 0; } .pg-house svg{ width:100%; height:auto; display:block; border-radius:18px; }
.pg-hctl{ background:#FFF6F9; border-radius:14px; padding:8px 10px 10px; margin:8px 0 10px; }
.pg-hctl .tiny{ font-size:11px; line-height:1.45; margin:0 0 5px; }
.pg-hctl .mp-who{ flex-wrap:nowrap; overflow-x:auto; -webkit-overflow-scrolling:touch; gap:5px; margin:0 0 6px; padding-bottom:3px; }
.pg-hctl .mp-w{ flex:0 0 auto; font-size:12px; padding:4px 10px; min-height:30px; white-space:nowrap; }
@media (min-width:641px){ .pg-hctl .mp-who{ flex-wrap:wrap; overflow:visible; } }
.pg-hctl .mp-acts{ display:flex; flex-wrap:wrap; gap:6px; margin:0; }
.pg-hctl .mp-a{ flex:0 0 auto; width:auto; font-size:13px; padding:5px 12px; min-height:36px; border-width:1.5px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.mp-top.pg-ht{ display:block; } .pg-ht .mp-h{ font-size:20px; margin:2px 0 0; } .pg-ht .mp-rn-b{ font-size:12px; } .pg-ht .mp-sub{ font-size:13px; margin:2px 0; } .pg-ht .mp-big{ font-size:14px; margin:4px 0; } .pg-ht .mp-big b{ font-size:20px; } .pg-ht .mp-now{ font-size:12px; }
</style>`); }catch(e){}
// うちのペットのページ：いま、どんな様子か（文で）
function pgFxNowHTML(p){ const o=pgFxMine(p); if(pgFxNone(o)) return ''; const nm=esc(p.name||'うちのペット'); const L=[];
  const left=x=>{ const d=Math.ceil((x.until-Date.now())/864e5); return d>1?`（あと${d}日）`:'（今日まで）'; };
  if(o.cake) L.push(`${esc(o.cake.e)} ${esc(o.cake.by||'友だち')}さんの${esc(o.cake.f)}で、お誕生日のお祝い中`);
  if(o.wear) L.push(`${esc(o.wear.e)} ${esc(o.wear.f)}をつけています${left(o.wear)} <button type="button" class="pg-off" data-pgwo="1">はずす</button>`);
  if(o.toy) L.push(`${esc(o.toy.e)} ${esc(o.toy.f)}で遊んでいます${left(o.toy)}`);
  if(o.bed) L.push(`${esc(o.bed.e)} ${esc(o.bed.f)}で、お昼寝しています${left(o.bed)}`);
  if(o.flower) L.push(`${esc(o.flower.e)} ${esc(o.flower.f)}を、お部屋に飾っています${left(o.flower)}`);
  if(o.bath) L.push(`✨ ${esc(o.bath.f)}で、ピカピカになりました${left(o.bath)}`);
  if(o.snack) L.push(`${esc(o.snack.e)} ${esc(o.snack.f)}を、もらいました${left(o.snack)}`);
  return `<div class="pg-now"><b>🎁 いまの${nm}</b><ul>${L.map(x=>`<li>${x}</li>`).join('')}</ul></div>`; }
if(typeof mpOpen==='function'){ const MO2=mpOpen; mpOpen=function(){ const r=MO2.apply(this,arguments); pgWearLater(); return r; }; }
if(typeof render1==='function'){ const R2=render1; render1=function(){ const r=R2.apply(this,arguments); try{ if(document.querySelector('text.pgx-wb:not([data-fx])')) pgWearLater(); }catch(e){} return r; }; }
if(typeof mpPageHTML==='function'){ const MP2=mpPageHTML; mpPageHTML=function(){ let h=MP2.apply(this,arguments); try{ const p=mpGet(); const x=pgFxNowHTML(p); if(!x) return h; const i=h.indexOf('<h4 class="mp-h4">💌'); return i>=0?h.slice(0,i)+x+h.slice(i):h; }catch(e){ return h; } }; }
try{ document.head.insertAdjacentHTML('beforeend',`<style>
.pr-hop .pgx{ position:absolute; font-style:normal; line-height:1; pointer-events:none; z-index:2; }
.pr-hop .pgx-w{ left:26%; top:10px; font-size:15px; }
.pr-hop .pgx-t{ left:4%; bottom:0; font-size:15px; animation:pgxRoll .9s ease-in-out infinite; }
.pr-hop .pgx-b{ right:14%; top:4px; font-size:13px; animation:pgxTw 1.4s ease-in-out infinite; }
@keyframes pgxRoll{ 0%,100%{ transform:translateY(0) rotate(0) } 50%{ transform:translateY(-7px) rotate(-180deg) } }
@keyframes pgxTw{ 0%,100%{ opacity:.25; transform:scale(.8) } 50%{ opacity:1; transform:scale(1.1) } }
.pgx-tw{ animation:pgxTw 1.6s ease-in-out infinite; transform-box:fill-box; transform-origin:center; } .pgx-tw2{ animation-delay:.6s; }
.pgx-tb{ animation:pgxRoll 1.4s ease-in-out infinite; transform-box:fill-box; transform-origin:center; }
.pg-now{ background:#F3ECFF; border-radius:12px; padding:8px 12px; margin:6px 0 10px; } .pg-now b{ color:#6B4FA0; font-size:14px; } .pg-now ul{ margin:4px 0 0; padding-left:1.1em; font-size:14px; line-height:1.7; }
</style>`); }catch(e){}
// v178.26（MITSUさん）：届いたプレゼントが、何件来たか すぐわかるように。Life Home の「うちのペット」の上と、ペットのページに数を出す
// はじめての時は、この1日に届いた分を「新しい」に数える
try{ if(store.get('pg.viewedT',null)==null) store.set('pg.viewedT',Date.now()-864e5); }catch(e){}
// v178.27（MITSUさん）：日にちの横に時間も（例：11月18日 14:05）
function pgWhen(t){ const d=new Date(+t||Date.now()); return `${d.getMonth()+1}月${d.getDate()}日 ${d.getHours()}:${String(d.getMinutes()).padStart(2,'0')}`; }
function pgViewedT(){ return +store.get('pg.viewedT',0)||0; }
function pgNewCount(p){ p=p||(typeof mpGet==='function'?mpGet():null); if(!p||!Array.isArray(p.gifts)) return 0; const vt=pgViewedT(); return p.gifts.filter(x=>(x.rt||x.t||0)>vt).length; }
if(typeof mpOpen==='function'){ const O=mpOpen; mpOpen=function(view){ const r=O.apply(this,arguments); try{ if(!view&&pgNewCount()){ setTimeout(()=>{ store.set('pg.viewedT',Date.now()); try{ if(typeof page!=='undefined'&&page==='home'){ document.querySelectorAll('.pg-hmb,.pg-newl').forEach(e=>e.remove()); } }catch(_){} try{ mqBadgeSync(); }catch(_){} },1500); } }catch(e){} return r; }; }
if(typeof mpTileHTML==='function'){ const T=mpTileHTML; mpTileHTML=function(){ const h=T.apply(this,arguments); try{ const n=pgNewCount(); if(!n) return h;
  return `<button type="button" class="pg-hmb" data-pgnew="1">🎁 プレゼントが <b>${n}件</b> 届いています</button>`+pgNewListHTML()+h; }catch(e){ return h; } }; }
// v178.56（MITSUさん 2026-11-19）：届いたプレゼントを、ペットのスペースに文章で出す（だれから・何が）。新しい順に5件まで
function pgNewListHTML(){ try{ const p=typeof mpGet==='function'?mpGet():null; if(!p||!Array.isArray(p.gifts)) return ''; const vt=pgViewedT(); const L=p.gifts.filter(x=>(x.rt||x.t||0)>vt).reverse(); if(!L.length) return '';
  const nm=esc(p.name||'うちのペット');
  return `<ul class="pg-newl">${L.slice(0,5).map(x=>`<li>${x.k==='food'?`🎁 <b>${esc(x.by)}さん</b>から、${nm}に ごはん${x.f?`「${esc(x.f)}」`:''}が届きました`:x.k!=='love'?`${pgIco(x.k)} <b>${esc(x.by)}さん</b>から、${nm}に ${pgName(x.k)}${x.f?`「${esc(x.f)}」`:''}が届きました`:`💗 <b>${esc(x.by)}さん</b>から、${nm}に「可愛い！」${x.f?`と「${esc(x.f)}」`:''}が届きました`}<small>${pgWhen(x.t)}</small></li>`).join('')}${L.length>5?`<li class="pg-more">ほかに ${L.length-5}件</li>`:''}</ul>`; }catch(e){ return ''; } }
document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-pgnew]'); if(!b) return; e.preventDefault(); try{ mpOpen(); }catch(_){} });
try{ document.head.insertAdjacentHTML('beforeend','<style>.pg-hmb{ display:block; width:100%; margin:0 0 8px; padding:9px 12px; border:0; border-radius:14px; background:linear-gradient(135deg,#FF8FAB,#E86A88); color:#fff; font:inherit; font-size:15px; font-weight:700; text-align:left; cursor:pointer; box-shadow:0 2px 8px rgba(232,106,136,.35); } .pg-hmb b{ font-size:18px; } .pg-sum{ margin:2px 0 8px; font-size:14px; line-height:1.8; } .pg-nb{ display:inline-block; margin-left:8px; padding:1px 10px; border-radius:999px; background:#E86A88; color:#fff; font-weight:700; font-size:13px; } .pg-got li.pg-new{ background:#FFF0F5; box-shadow:inset 3px 0 0 #E86A88; }</style>'); }catch(e){}
// v170: お花を贈る・受け取る（Firebase：ids/{相手}/flower/{自分_日付_1〜3}）
function flOn(){ return typeof fbOnline==='function'&&fbOnline()&&typeof FB!=='undefined'&&FB&&FB.D; }
function flDay(){ const d=new Date(); return d.getFullYear()+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0'); }
async function flSend(to,pk,occ,h,bg){ const say=m=>{ _flMsg=m; if(bg){ try{ if(typeof pgToast==='function') pgToast(m); }catch(_){} } else flOpen(); }; if(!to&&flFriends().length){ _flMsg='だれに贈るか、Higher Self名を選んでね。'; flOpen(); return; } const fr=flFriends().find(f=>f.id===to); if(!fr){ _flMsg='贈る友だちが、まだいません。'; flOpen(); return; }
  if(!pk.items.length){ _flMsg='お花を選んでね。'; flOpen(); return; }
  if(!h||h.some(x=>!x)){ _flMsg='俳句を3行とも書いてね。'; flOpen(); return; }
  if(!flOn()){ if(bg) return 'wait'; const btn0=document.querySelector('[data-fl-send]'); if(btn0){ btn0.disabled=true; btn0.textContent='つないでいます…'; }
    if(!(await fbWaitOn(12000))){ flQueue({ to, pk, occ, h }); say(`いまサーバーにつながるのを待っています。つながったら、自動で${fr.by||'友だち'}さんにお花と俳句を贈ります💐 このまま閉じても大丈夫です。`); return; } }
  const sent=store.get('fl.sent',{}), key=fr.id+'|'+flDay(), n=(sent[key]||0)+1; if(n>3){ say(`${fr.by||'友だち'}さんには、今日はもう3回贈りました。また明日ね。`); return bg?'done':undefined; }
  const me=myId(), by=String(store.get(KEY_ME,'')||'').slice(0,20), id=me+'_'+flDay()+'_'+n; const b=flCode(pk.items,pk.items.length===1&&pk.ves==='one'?'one':pk.ves,pk.wr).slice(0,200);
  const btn=bg?null:document.querySelector('[data-fl-send]'); if(btn){ btn.disabled=true; btn.textContent='おくっています…'; }
  try{ await Promise.race([FB.D.setDoc(FB.D.doc(FB.db,'ids',String(fr.id),'flower',id),{ from:me, by, b, o:String(occ||'').slice(0,20), h:h.map(x=>String(x).slice(0,16)).join('／').slice(0,60), t:Date.now() }),new Promise((_,rj)=>setTimeout(()=>rj({ code:'timeout' }),15000))]);
    const keep={}; Object.keys(sent).filter(x=>x.endsWith(flDay())).forEach(x=>keep[x]=sent[x]); keep[key]=n; store.set('fl.sent',keep);
    try{ flBkAdd(pk.items,pk.items.length===1&&pk.ves==='one'?'one':pk.ves,true,pk.wr); }catch(_){}
    say(`${fr.by||'友だち'}さんに、お花と俳句を贈りました💐`); return 'done'; }
  catch(err){ const code=String(err&&err.code||err&&err.message||''); try{ console.warn('[flgift]',code); }catch(_){}
    if(code.includes('permission')){ say('まだ贈れません（サーバーの準備中です）。'); return 'done'; }
    if(bg) return 'wait'; flQueue({ to, pk, occ, h }); say(`通信が不安定なので、つながったら自動で${fr.by||'友だち'}さんにお花と俳句を贈ります💐`); return; } }
// v177.7：送れなかったお花は、ためておいて、つながったら自動で贈る
function flQueue(x){ const q=store.get('fl.queue',[]); q.push(Object.assign({ at:Date.now() },x)); store.set('fl.queue',q.slice(-10)); try{ if(typeof fbStart==='function') fbStart(); }catch(_){} }
let _flQF=false;
setInterval(async()=>{ if(_flQF||!flOn()) return; const q=store.get('fl.queue',[]); if(!q.length) return; _flQF=true;
  try{ const x=q[0]; const r=await flSend(x.to,x.pk,x.occ,x.h,true); if(r==='done'||Date.now()-(x.at||0)>3*864e5){ store.set('fl.queue',store.get('fl.queue',[]).slice(1)); } }catch(_){ } finally{ _flQF=false; } },8000);
let _flL=false;
function flListen(){ if(_flL||!flOn()||LBBK.wait('fl')) return; _flL=true; const { collection, onSnapshot, deleteDoc }=FB.D;
  onSnapshot(collection(FB.db,'ids',myId(),'flower'),snap=>{ LBBK.ok('fl'); const got=[]; snap.forEach(d=>{ const x=d.data()||{}; if(typeof x.b!=='string') return; got.push({ id:d.id, by:String(x.by||'友だち').slice(0,20), b:String(x.b).slice(0,80), o:String(x.o||'').slice(0,20), h:String(x.h||'').slice(0,60), t:+x.t||Date.now() }); });
    if(!got.length) return; const seen=store.get('fl.seenIds',[]); const nu=got.filter(g=>!seen.includes(g.id));
    if(nu.length){ store.set('fl.seenIds',seen.concat(nu.map(g=>g.id)).slice(-300)); const c=flGotCount(); nu.forEach(x=>{ if(flIsOne(x)) c.o++; else c.b++; }); store.set('fl.gotN',c); const L=store.get(KEY_FLGOT,[]).concat(nu).slice(-60); store.set(KEY_FLGOT,L); try{ flGotLogAdd(nu); }catch(_){}
      try{ if(typeof pgToast==='function') pgToast(nu.length>1?`お花が${nu.length}つ届きました💐`:`${nu[0].by}さんから、お花と俳句が届きました💐`); }catch(_){}
      try{ const dl=document.getElementById('flDlg'); if(dl&&!dl.hidden) flOpen(); else flRefreshTile(); }catch(_){} try{ if(typeof lbnRefresh==='function') lbnRefresh(); }catch(_){} }
    got.forEach(g=>{ try{ deleteDoc(FB.D.doc(FB.db,'ids',myId(),'flower',g.id)); }catch(_){} }); },()=>{ _flL=false; LBBK.ng('fl'); }); }
setInterval(flListen,4000); setTimeout(flListen,1500);
// v171.6: 部屋に飾ったお花の写真を、友だちに送る（Firebase：ids/{相手}/photo/{自分_日付_1〜3}）
function flPhBigCode(ph){ if(!ph.bg||!ph.bg.length) return ''; const seen=new Set(), a=[]; ph.bg.forEach(v=>v.items.forEach(x=>{ const k=x.f+'.'+x.c; if(!seen.has(k)){ seen.add(k); a.push(k); } })); return a.slice(0,40).join(',')+'|big'+Math.min(40,ph.bg.length); }
function flPhCode(ph){ const bg=flPhBigCode(ph); const head=[flCode(ph.items||[],ph.ves||'vase')]; if(bg) head.push(bg); return head.concat((ph.sh||[]).slice(0,FL_SHELF_MAX).map(v=>flCode(v.items,v.ves))).join('~').slice(0,1500); }
function flPhDecode(p){ const a=String(p||'').split('~'); const m=flDecode(a[0]); let bg=[]; const rest=a.slice(1).filter(x=>{ const mm=/\|big(\d{1,2})$/.exec(x); if(!mm) return true; const its=x.split('|')[0].split(',').map(y=>{ const [f,c]=y.split('.'); return { f:+f, c:c||'' }; }).filter(y=>FL[y.f]&&FL[y.f].c.includes(y.c)); const n=Math.max(1,Math.min(40,+mm[1]||1)); if(its.length) bg=Array.from({ length:n },(_,i)=>({ items:its.filter((_,j)=>j%n===i).concat(i>=its.length?[its[i%its.length]]:[]) })); return false; });
  return { items:m.items, ves:m.ves, sh:rest.slice(0,FL_SHELF_MAX).map(flDecode).filter(v=>v.items.length), bg }; }
async function flPhSendMany(ids,ph,msg){ ids=[...new Set(ids)].slice(0,5); if(!ids.length) return; if(!flOn()){ const b0=document.querySelector('[data-fl-phgo]'); if(b0){ b0.disabled=true; b0.textContent='つないでいます…'; } if(!(await fbWaitOn(15000))){ _flMsg='いまサーバーにつながるのを待っています。少しあとで、もう一度押してください。'; flOpen(); return; } }
  const btn=document.querySelector('[data-fl-phgo]'); if(btn){ btn.disabled=true; btn.textContent='おくっています…'; }
  const ok=[], ng=[]; for(const to of ids){ const r=await flPhSend(to,ph,msg,1); const fr=flFriends().find(f=>f.id===to); (r===true?ok:ng).push((fr&&fr.by||'友だち')+'さん'+(typeof r==='string'?r:'')); }
  _flMsg=(ok.length?`${ok.join('・')}に、お礼の俳句と写真を送りました💌`:'')+(ng.length?(ok.length?'　':'')+`送れなかった人：${ng.join('・')}`:''); if(ok.length){ _flPhSend=-1; _flPhMsg=''; _flPhH=null; _flPhTos=null; } flOpen(); }
async function flPhSend(to,ph,msg,many){ const fr=flFriends().find(f=>f.id===to); if(!fr){ if(many) return '（見つかりません）'; _flMsg='だれに送るか、Higher Self名を選んでね。'; flOpen(); return; }
  if(!flOn()&&!(await fbWaitOn(15000))){ if(many) return '（サーバーにつながっていません）'; _flMsg='いまサーバーにつながるのを待っています。少しあとで、もう一度押してください。'; flOpen(); return; }
  const sent=store.get('fl.phSent',{}), key=fr.id+'|'+flDay(), n=(sent[key]||0)+1; if(n>FL_PH_DAYMAX){ if(many) return `（今日はもう${FL_PH_DAYMAX}枚送りました）`; _flMsg=`${fr.by||'友だち'}さんには、今日はもう${FL_PH_DAYMAX}枚送りました。また明日ね。`; flOpen(); return; }
  const me=myId(), by=String(store.get(KEY_ME,'')||'').slice(0,20), id=me+'_'+flDay()+'_'+n;
  if(!many){ const btn=document.querySelector('[data-fl-phgo]'); if(btn){ btn.disabled=true; btn.textContent='おくっています…'; } }
  try{ await FB.D.setDoc(FB.D.doc(FB.db,'ids',String(fr.id),'photo',id),{ from:me, by, p:flPhCode(ph), m:String(msg||'').slice(0,30), t:Date.now() });
    const keep={}; Object.keys(sent).filter(x=>x.endsWith(flDay())).forEach(x=>keep[x]=sent[x]); keep[key]=n; store.set('fl.phSent',keep);
    if(many) return true; _flMsg=`${fr.by||'友だち'}さんに、お礼の俳句と写真を送りました💌`; _flPhSend=-1; _flPhMsg=''; _flPhH=null; }
  catch(err){ _flMsg=String(err&&err.code||'').includes('permission')?'まだ写真は送れません（サーバーの準備中です）。':'うまく送れませんでした。少しあとで、もう一度試してね。'; }
  flOpen(); }
let _flPL=false;
function flPhListen(){ if(_flPL||!flOn()||LBBK.wait('flp')) return; _flPL=true; const { collection, onSnapshot, deleteDoc }=FB.D;
  onSnapshot(collection(FB.db,'ids',myId(),'photo'),snap=>{ LBBK.ok('flp'); const got=[]; snap.forEach(d=>{ const x=d.data()||{}; if(typeof x.p!=='string') return; if(x.p.startsWith('RT1:')){ if(typeof rtRecv==='function') rtRecv(d.id,x); return; } if(x.p.startsWith('PK1:')){ if(typeof pkRecv==='function') pkRecv(d.id,x); return; } if(x.p.startsWith('PT1:')){ if(typeof ptRecv==='function') ptRecv(d.id,x); return; } if(x.p.startsWith('GW1:')){ if(typeof gwRecv==='function') gwRecv(d.id,x); return; } got.push(Object.assign(flPhDecode(x.p),{ id:d.id, fromBy:String(x.by||'友だち').slice(0,20), m:String(x.m||'').slice(0,30), t:+x.t||Date.now(), rt:Date.now() })); });
    if(!got.length) return; const seen=store.get('fl.phSeen',[]); const nu=got.filter(g=>!seen.includes(g.id)&&(g.items.length||g.sh.length||g.bg.length));
    if(nu.length){ store.set('fl.phSeen',seen.concat(nu.map(g=>g.id)).slice(-300)); store.set(KEY_FLPHGOT,store.get(KEY_FLPHGOT,[]).concat(nu).slice(-60));
      try{ if(typeof pgToast==='function') pgToast(`${nu[0].fromBy}さんから、お花の写真が届きました💌（📒 アルバムで見られます）`); }catch(_){}
      try{ const dl=document.getElementById('flDlg'); if(dl&&!dl.hidden) flOpen(); else flRefreshTile(); }catch(_){} try{ if(typeof lbnRefresh==='function') lbnRefresh(); }catch(_){} }
    got.forEach(g=>{ try{ deleteDoc(FB.D.doc(FB.db,'ids',myId(),'photo',g.id)); }catch(_){} }); },()=>{ _flPL=false; LBBK.ng('flp'); }); }
setInterval(flPhListen,4000); setTimeout(flPhListen,1800);
// ===== マイページ：ログインすると、どの端末でも同じ1つの人生（2026-11-18 MITSUさんOK） =====
// しくみ：
//  ・ログインは Google か、メールアドレス＋パスワード（どちらも Firebase の無料の範囲）。ログインは自由（しなくても今までどおり）。
//  ・この端末の匿名ログインに Google／メールを「結びつける」ので、最初の端末は今の記号（uid）のまま。2台目からはその人の uid に入る。
//  ・記録（localStorage のうち、ゲームの記録だけ）をまとめて縮め、Firestore の users/{uid} に置く（1MB ごとに分ける）。
//  ・変わったときだけ、少しまとめて送る（5分に1回まで＋画面を閉じるとき）。開いたとき・戻ってきたときに、ほかの端末の分を受けとる。
//  ・受けとった記録は sessionStorage に置いて読み直し、acct-in.js（<head>）がゲームより先に入れる（あとからだと、ゲームの保存で上書きされるため）。
//  ・両方で変わっていたとき：今の人生は「先へ進んでいるほう」、本棚と友だちは合わせる、ほかはこの端末のほう。
//  ・初めてのログインで、この端末とマイページに別の人生があるときは、聞かずに「長く見守ってきたほう」に必ず揃える。もう一方は「保管してある人生」に残す（消さない）。
//  ・ログインしていない端末で、初めて「生まれる」を押したときは、ほかの端末で見守っていないか先にたずねる（別の人生が生まれないように）。
const AC_UID='ac.uid', AC_REV='ac.rev', AC_BASE='ac.base', AC_AT='ac.at', AC_CHUNK=900000;
let _acGmailAsk='', _acTab='life', _acReloading=false, _acBusy=false, _acStarted=false, _acPullAt=0, _acLastErr='', _acKeeps=null, _acState='';
function acSkip(k){ return /^(firebase:|ac\.|lb\.|gw\.seen|mbx\.lastStrip$|hmiDeck$|hitotsu\.(fbreg|fbpush|pwaSet|dev|mvNo|news$|sky\.|nw\.|nwjp\.|stat|space\.))/.test(k); }
function acLocal(){ const m={}; try{ for(let i=0;i<localStorage.length;i++){ const k=localStorage.key(i); if(k&&!acSkip(k)){ const v=localStorage.getItem(k); if(v!=null) m[k]=v; } } }catch(e){} return m; }
function acHash(s){ let h=0x811c9dc5; for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,0x01000193); } return (h>>>0).toString(36)+'.'+s.length; }
function acHashes(m){ const o={}; for(const k in m) o[k]=acHash(m[k]); return o; }
function acGet(k,d){ try{ const v=localStorage.getItem(k); return v==null?d:JSON.parse(v); }catch(e){ return d; } }
function acSet(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} }
function acUser(){ return (typeof FB!=='undefined'&&FB&&FB.auth&&FB.auth.currentUser)||null; }
function acIn(){ const u=acUser(); return !!(u&&!u.isAnonymous); }
function acDev(){ const ua=navigator.userAgent||''; return /iPhone/.test(ua)?'iPhone':/iPad/.test(ua)?'iPad':/Android/.test(ua)?'Android':/Macintosh/.test(ua)?'Mac':/Windows/.test(ua)?'Windows':'ブラウザ'; }
// 記録から、その人生の名前を出す（確認の画面・保管してある人生の一覧に使う）
function acLifeName(m){ try{ const s=m&&m['hitotsu.current']?JSON.parse(m['hitotsu.current']):null; if(s&&s.seed!=null){ const P=makeBirth(s.seed,{ country:s.country||null, force:s.force||null }); return P.full+'（'+P.country.name+'）'; } }catch(e){}
  try{ const a=m&&m['hitotsu.archive']?JSON.parse(m['hitotsu.archive']):[]; if(a&&a.length) return '本棚の人生 '+a.length+'つ'; }catch(e){} return ''; }
function acHasLife(m){ if(!m) return false; if(m['hitotsu.current']&&m['hitotsu.current']!=='null') return true; try{ const a=JSON.parse(m['hitotsu.archive']||'[]'); return !!(a&&a.length); }catch(e){ return false; } }
// ---- サーバーとのやりとり（記録は縮めて、1MB ごとに分けて置く） ----
async function acPack(m){ return (typeof moveZip==='function')?await moveZip(JSON.stringify(m)):'j'+JSON.stringify(m); }
async function acUnpack(z){ if(z[0]==='j') return JSON.parse(z.slice(1)); return JSON.parse(await moveUnzip(z)); }
async function acWriteBlob(path,m,extra){ const { doc, writeBatch }=FB.D; const z=await acPack(m); const n=Math.max(1,Math.ceil(z.length/AC_CHUNK));
  const b=writeBatch(FB.db); for(let i=0;i<n;i++) b.set(doc(FB.db,...path,'c',String(i)),{ z:z.slice(i*AC_CHUNK,(i+1)*AC_CHUNK) });
  b.set(doc(FB.db,...path),Object.assign({ n, at:Date.now(), nm:acLifeName(m).slice(0,60), dev:acDev() },extra||{})); await b.commit(); }
async function acReadHead(path){ const { doc, getDoc }=FB.D; const s=await getDoc(doc(FB.db,...path)); return s.exists()?s.data():null; }
async function acReadBlob(path,head){ const { doc, getDoc }=FB.D; const parts=await Promise.all(Array.from({ length:head.n||1 },(_,i)=>getDoc(doc(FB.db,...path,'c',String(i)))));
  return acUnpack(parts.map(p=>p.exists()?p.data().z:'').join('')); }
function acPath(){ return ['users',acUser().uid]; }
async function acPush(m){ const rev=Date.now().toString(36)+Math.random().toString(36).slice(2,6); await acWriteBlob(acPath(),m,{ rev }); acSet(AC_REV,rev); acSet(AC_BASE,acHashes(m)); acSet(AC_AT,Date.now()); acSet(AC_UID,acUser().uid); return rev; }
// 受けとった記録を、ゲームより先に入れるため、読み直す
function acStageReload(R,local,meta){ try{ R=acKeepAlias(R,local); }catch(e){} const set={}, del=[]; for(const k in R) if(local[k]!==R[k]) set[k]=R[k]; for(const k in local) if(!(k in R)) del.push(k);
  if(!Object.keys(set).length&&!del.length){ for(const k in meta) try{ localStorage.setItem(k,meta[k]); }catch(e){} return false; }
  const n=+(sessionStorage.getItem('ac.reloads')||0), t=+(sessionStorage.getItem('ac.reloadT')||0);
  if(Date.now()-t<60000&&n>=3){ _acLastErr='読み直しが続いたので、いったん止めました'; return false; } // 念のため：読み直しがくり返されないように
  try{ sessionStorage.setItem('ac.reloads',String(Date.now()-t<60000?n+1:1)); if(Date.now()-t>=60000) sessionStorage.setItem('ac.reloadT',String(Date.now()));
    sessionStorage.setItem('ac.stage',JSON.stringify({ v:1, set, del, meta })); }catch(e){ _acLastErr='この端末の保存場所がいっぱいです'; return false; }
  _acReloading=true; acToast('ほかの端末の記録を読み込んでいます…'); setTimeout(()=>location.reload(),300); return true; }
function acMeta(rev,R){ return { [AC_REV]:JSON.stringify(rev), [AC_BASE]:JSON.stringify(acHashes(R)), [AC_AT]:JSON.stringify(Date.now()), [AC_UID]:JSON.stringify(acUser().uid) }; }
// 両方で変わったときの合わせ方
function acPickLife(a,b){ let A=null,B=null; try{ A=JSON.parse(a); B=JSON.parse(b); }catch(e){ return a; } if(!A) return b; if(!B) return a;
  if(A.seed===B.seed) return ((B.choice||'').length>(A.choice||'').length)?b:a; // 同じ人生なら、先へ進んでいるほう
  return ((B.birthTime||0)>(A.birthTime||0))?b:a; } // 別の人生なら、あとから生まれたほう（前の人生は本棚に入っている）
function acUnion(a,b,key){ try{ const A=JSON.parse(a)||[], B=JSON.parse(b)||[]; if(!Array.isArray(A)||!Array.isArray(B)) return a; const seen=new Set(A.map(key)); const out=A.concat(B.filter(x=>!seen.has(key(x))));
  return JSON.stringify(out); }catch(e){ return a; } }
// v178 光（hitotsu.hikari）は、通帳明細をもとに合わせる（丸ごと上書きすると、もう一方の端末で入った光が消えるため）
function acMergeHk(a,b){ let A,C; try{ A=JSON.parse(a); C=JSON.parse(b); }catch(e){ return a; } if(!A||typeof A!=='object') return b; if(!C||typeof C!=='object') return a;
  if(!Array.isArray(C.log)||!C.log.length) return a; if(!Array.isArray(A.log)){ if(Array.isArray(C.log)) return b; return a; }
  const key=e=>e[0]+'|'+e[1]+'|'+e[2]+'|'+e[3], dayOf=t=>Math.floor((t-new Date(t).getTimezoneOffset()*6e4)/864e5);
  const have=new Set(A.log.map(key)), claimed=new Set(A.log.filter(e=>e[2]==='day').map(e=>dayOf(e[0])));
  const R=JSON.parse(a); R.lots=Array.isArray(R.lots)?R.lots:[]; let changed=false;
  const spend=n=>{ R.lots.sort((x,y)=>x[0]-y[0]); let r=n; for(const l of R.lots){ if(!r) break; const t=Math.min(l[1],r); l[1]-=t; r-=t; } R.lots=R.lots.filter(l=>l[1]>0); };
  C.log.filter(e=>Array.isArray(e)&&!have.has(key(e))).sort((x,y)=>x[0]-y[0]).forEach(e=>{ const k=e[2], n=e[1]|0;
    if(k==='forest') return; // 森へ行く分は、それぞれの端末で 日にちが来たら 自然に行く
    if(k==='day'){ const d=dayOf(e[0]); if(claimed.has(d)) return; claimed.add(d); }
    if(n>0) R.lots.push([dayOf(e[0]),n]); else if(n<0){ spend(-n); if(k==='give') R.given=(R.given|0)-n; }
    R.log.push(e.slice()); changed=true; });
  if(changed){ R.log.sort((x,y)=>x[0]-y[0]); if(R.log.length>300) R.log=R.log.slice(-300);
    let bal=R.lots.reduce((s,l)=>s+(l[1]|0),0); for(let i=R.log.length-1;i>=0;i--){ R.log[i][4]=bal; bal-=R.log[i][1]|0; } }
  const U=(x,y,n)=>{ const o=(Array.isArray(x)?x:[]).slice(); (Array.isArray(y)?y:[]).forEach(v=>{ if(!o.includes(v)) o.push(v); }); return n?o.slice(-n):o; };
  R.seen=U(A.seen,C.seen,200); R.useen=U(A.useen,C.useen,300); R.own=U(A.own,C.own);
  const M=(x,y)=>{ const o=Object.assign({},y||{}); for(const k in (x||{})) o[k]=Math.max(o[k]|0,x[k]|0); return o; };
  R.sent=M(A.sent,C.sent); R.usent=M(A.usent,C.usent); R.ulog=Object.assign({},C.ulog||{},A.ulog||{});
  R.claim=Math.max(A.claim|0,C.claim|0); R.forest=Math.max(A.forest|0,C.forest|0); R.spent=Math.max(A.spent|0,C.spent|0); if(!R.old&&C.old) R.old=C.old;
  if(Array.isArray(C.got)){ const g=(Array.isArray(A.got)?A.got:[]).slice(); const gk=new Set(g.map(x=>x.by+'|'+x.a+'|'+x.m)); C.got.forEach(x=>{ if(!gk.has(x.by+'|'+x.a+'|'+x.m)) g.push(x); }); R.got=g.slice(-20); }
  return JSON.stringify(R); }
function acMergeKey(k,L,C){ if(k==='hitotsu.current') return acPickLife(L,C);
  if(k==='hitotsu.archive'){ try{ const u=JSON.parse(acUnion(L,C,x=>x.seed+':'+(x.at||0))); u.sort((x,y)=>(y.at||0)-(x.at||0)); return JSON.stringify(u.slice(0,30)); }catch(e){ return L; } }
  if(k==='hitotsu.friends') return acUnion(L,C,x=>x&&x.id);
  if(k==='hitotsu.alias') return acUnion(L,C,x=>x&&x.i);
  if(k==='hitotsu.hikari') return acMergeHk(L,C);
  return L; }
// 3つを見くらべて合わせる（B＝前に合わせたときの印、L＝この端末、C＝マイページ）
function acMerge(L,C,B){ const R={}; const keys=new Set([...Object.keys(L),...Object.keys(C),...Object.keys(B||{})]);
  keys.forEach(k=>{ const l=L[k], c=C[k], hl=l==null?'':acHash(l), hc=c==null?'':acHash(c), hb=(B&&B[k])||'';
    let r; if(hl===hc) r=l; else if(hl===hb) r=c; else if(hc===hb) r=l; else if(l==null) r=c; else if(c==null) r=l; else r=acMergeKey(k,l,c);
    if(r!=null) R[k]=r; }); return R; }
function acSame(a,b){ const ka=Object.keys(a), kb=Object.keys(b); if(ka.length!==kb.length) return false; for(const k of ka) if(a[k]!==b[k]) return false; return true; }
// ふだんの同期：開いたとき・戻ってきたとき・1分ごと・閉じるとき
async function acSync(why){ if(!acIn()||_acBusy||_acReloading) return; _acBusy=true;
  try{ const uid=acUser().uid; if(acGet(AC_UID,'')!==uid){ await acFirst(); return; }
    const L=acLocal(), B=acGet(AC_BASE,{}), rev=acGet(AC_REV,''); const pull=why!=='tick'&&why!=='hide';
    const H=acHashes(L); let dirty=Object.keys(H).length!==Object.keys(B).length; if(!dirty) for(const k in H) if(H[k]!==B[k]){ dirty=true; break; }
    if(!dirty&&!pull) return; // 変わっていないときは、サーバーに聞かない（無料の範囲を大切に）
    const head=await acReadHead(acPath()); _acPullAt=Date.now();
    if(head&&head.rev&&head.rev!==rev){ // ほかの端末が送った分がある → 合わせる（上書きして消さない）
      const C=await acReadBlob(acPath(),head); const R=acMerge(L,C,B);
      let nrev=head.rev; if(!acSame(R,C)) nrev=await acPush(R); else { acSet(AC_REV,nrev); acSet(AC_BASE,acHashes(R)); acSet(AC_AT,Date.now()); }
      acStageReload(R,L,acMeta(nrev,R)); }
    else if(dirty||!head) await acPush(L);
    _acLastErr=''; }
  catch(e){ _acLastErr=String(e&&(e.code||e.message)||e).slice(0,80); try{ console.warn('[account]',e); }catch(_){} }
  finally{ _acBusy=false; acDlgRefresh(); } }
// 初めてログインしたとき
async function acFirst(){ const L=acLocal(); const head=await acReadHead(acPath());
  if(!head){ await acPush(L); acToast('この端末の記録を、マイページに入れました'); return; }
  const C=await acReadBlob(acPath(),head);
  const sameMe=L['hitotsu.myid']&&L['hitotsu.myid']===C['hitotsu.myid'];
  if(!acHasLife(L)||!acHasLife(C)||sameMe){ // この端末がまだ・マイページがまだ・同じ人 → 合わせる
    const R=acHasLife(L)?acMerge(L,C,sameMe?{}:acHashes(C)):C; const nrev=acSame(R,C)?head.rev:await acPush(R);
    if(acSame(R,C)){ acSet(AC_REV,nrev); acSet(AC_BASE,acHashes(R)); acSet(AC_AT,Date.now()); acSet(AC_UID,acUser().uid); }
    if(!acStageReload(R,L,acMeta(nrev,R))) acToast('マイページとつながりました'); return; }
  // 別の人生どうし → 聞かずに、必ず1つに揃える（MITSUさん「必ず同じ人生にするように」2026-11-18）。
  //  揃える先は「長く見守ってきたほう」（本棚の冊数 → 生まれた日が早いほう）。もう一方は消さずに「保管してある人生」へ。
  const useC=acOlder(C,L);
  if(useC){ await acKeep(L); try{ sessionStorage.setItem('ac.notice',JSON.stringify([acLifeName(C),acLifeName(L)])); }catch(e){} if(!acStageReload(C,L,acMeta(head.rev,C))) acNotice(acLifeName(C),acLifeName(L)); }
  else { await acKeep(C); await acPush(L); acNotice(acLifeName(L),acLifeName(C)); } }
function acScore(m){ let a=0, b=Infinity; try{ a=(JSON.parse(m['hitotsu.archive']||'[]')||[]).length; }catch(e){} try{ const s=JSON.parse(m['hitotsu.current']||'null'); if(s&&s.birthTime) b=s.birthTime; }catch(e){} return { a, b }; }
function acOneZz(m){ try{ const o=JSON.parse(m['hitotsu.one']||'null'), s=JSON.parse(m['hitotsu.current']||'null'); return !!(o&&o.at&&s&&String(s.seed)===String(o.seed)); }catch(e){ return false; } } /*v178.189*/
function acOlder(C,L){ const zc=acOneZz(C), zl=acOneZz(L); if(zc!==zl) return zl; const c=acScore(C), l=acScore(L); if(c.a!==l.a) return c.a>l.a; return c.b<=l.b; } // 同じなら、マイページのほう
function acNotice(nw,nx){ const d=acDlg(); nw=nw||'見守ってきた人生'; nx=nx||'もう一方の人生';
  d.innerHTML=`<div class="frd-in ac-in"><h2>同じ人生に 揃えました</h2>
  <p class="frd-lead">これからは、どの端末でも <b>${esc(nw)}</b> の人生を見守ります。</p>
  <p class="tiny muted">この端末にあった別の人生（${esc(nx)}）は、消さずにマイページの「保管してある人生」に入れました。</p>
  <div class="frd-btns"><button class="frd-b frd-pink" id="acOk" type="button" style="grid-column:1/-1">OK</button></div></div>`;
  d.hidden=false; document.body.classList.add('frd-on'); $('#acOk').onclick=acOpen; }
// 保管してある人生（選ばなかったほう）：5つまで
async function acKeep(m){ const { collection, getDocs, deleteDoc, doc }=FB.D; const id='k'+Date.now().toString(36); await acWriteBlob([...acPath(),'keep',id],m);
  try{ const s=await getDocs(collection(FB.db,...acPath(),'keep')); const a=s.docs.map(x=>({ id:x.id, ...x.data() })).sort((x,y)=>(y.at||0)-(x.at||0));
    for(const k of a.slice(5)){ for(let i=0;i<(k.n||1);i++) await deleteDoc(doc(FB.db,...acPath(),'keep',k.id,'c',String(i))); await deleteDoc(doc(FB.db,...acPath(),'keep',k.id)); } }catch(e){}
  _acKeeps=null; }
async function acKeepList(){ const { collection, getDocs }=FB.D; const s=await getDocs(collection(FB.db,...acPath(),'keep')); return s.docs.map(x=>({ id:x.id, ...x.data() })).sort((x,y)=>(y.at||0)-(x.at||0)); }
async function acRestore(id){ const { doc, deleteDoc }=FB.D; const path=[...acPath(),'keep',id]; const head=await acReadHead(path); if(!head) return;
  const K=await acReadBlob(path,head), L=acLocal(); await acKeep(L);
  for(let i=0;i<(head.n||1);i++) await deleteDoc(doc(FB.db,...path,'c',String(i))); await deleteDoc(doc(FB.db,...path));
  const rev=await acPush(K); acStageReload(K,L,acMeta(rev,K)); }
// ---- ログイン ----
function acErr(e){ const c=String(e&&e.code||''); if(/argument-error|missing-password|missing-email/.test(c)) return 'メールアドレスとパスワードを、もう一度入れてください。'; if(/popup-closed|cancelled-popup/.test(c)) return 'ログインの画面が閉じられました。';
  if(/popup-blocked/.test(c)) return 'ログインの小さな画面が開けませんでした。もう一度押してください。';
  if(/email-already-in-use|credential-already-in-use/.test(c)) return 'このメールアドレスは、もう登録されています。「ログインする」を押してください。';
  if(/invalid-email/.test(c)) return 'メールアドレスの形が正しくありません。';
  if(/weak-password/.test(c)) return 'パスワードは6文字以上にしてください。';
  if(/wrong-password|invalid-credential|user-not-found|invalid-login/.test(c)) return 'メールアドレスかパスワードが ちがいます。';
  if(/too-many-requests/.test(c)) return '何回も試したため、少し待ってから もう一度どうぞ。';
  if(/operation-not-allowed|configuration-not-found/.test(c)) return 'いま準備中です。少し待ってから もう一度どうぞ。';
  if(/network/.test(c)) return '通信が不安定です。もう一度どうぞ。'; return 'うまくいきませんでした（'+c.replace('auth/','')+'）'; }
async function acAfterLogin(){ try{ sessionStorage.setItem('ac.reopen','1'); }catch(e){} acMsg('マイページとつないでいます…'); try{ store.set('hitotsu.fbreg',''); }catch(e){} let _u0=''; if(typeof FB!=='undefined'&&FB){ _u0=FB.uid; FB.uid=acUser().uid; }
  try{ if(typeof FB!=='undefined'&&FB&&_u0!==FB.uid) await fbRelink(); }catch(e){}
  await acSync('login'); if(_acReloading) return; try{ sessionStorage.removeItem('ac.reopen'); }catch(e){} acDlgRefresh();
  // 「つないでいます…」が残らないように、終わったら結果を出す
  acMsg(_acLastErr?'うまくつながりませんでした。「保存する」を押してください。':acHasLife(acLocal())?'ログインしました。この人生はマイページに保存されています。':'ログインしました。ほかの端末で見守っている人生は、その端末でも同じ方法でログインすると、ここに出てきます。'); }
function acGoogle(){ const U=FB.U, u=acUser(), pv=new U.GoogleAuthProvider(); pv.setCustomParameters({ prompt:'select_account' });
  // 小窓はタップのすぐあとに開かないと止められるので、待たずに呼ぶ
  const p=(u&&u.isAnonymous)?U.linkWithPopup(u,pv,U.browserPopupRedirectResolver).catch(e=>{ if(/credential-already-in-use/.test(e&&e.code||'')){ const c=U.GoogleAuthProvider.credentialFromError(e); if(c) return U.signInWithCredential(FB.auth,c); } throw e; }):U.signInWithPopup(FB.auth,pv,U.browserPopupRedirectResolver);
  p.then(acAfterLogin).catch(e=>acMsg(acErr(e))); }
async function acEmail(mode){ const U=FB.U, em=($('#acEm').value||'').trim(), pw=$('#acPw').value||''; if(!em||!pw){ acMsg('メールアドレスとパスワードを入れてください。'); return; }
  // Gmail の人は、Googleでログインのほうが まちがいが少ない（打ちまちがいで別のアカウントができないように）
  if(mode==='new'&&/@(gmail|googlemail)\.com$/i.test(em)&&_acGmailAsk!==em){ _acGmailAsk=em; acMsg('Gmail のアドレスですね。ほかの端末で「Googleでログイン」を使っているなら、ここでも上の「Googleでログイン」を押してください。このまま登録するときは、もう一度「初めて登録する」を押してください（アドレスに打ちまちがいがないか確認してね）。'); return; }
  acMsg(mode==='new'?'登録しています…':'ログインしています…');
  try{ const u=acUser();
    if(mode==='new'){ const c=U.EmailAuthProvider.credential(em,pw); if(u&&u.isAnonymous) await U.linkWithCredential(u,c); else await U.createUserWithEmailAndPassword(FB.auth,em,pw); }
    else await U.signInWithEmailAndPassword(FB.auth,em,pw);
    await acAfterLogin(); }catch(e){ const c=String(e&&e.code||'');
    // Gmail のアドレスでうまくいかないときは、Googleで登録されていることが多い
    if(mode!=='new'&&/@(gmail|googlemail)\.com$/i.test(em)&&/wrong-password|invalid-credential|user-not-found|invalid-login|argument-error|account-exists/.test(c)){ acMsg('このアドレスは、Googleでログインしたアドレスかもしれません。上の「Googleでログイン」を押してください。'); return; }
    acMsg(acErr(e)); } }
async function acReset(){ const em=($('#acEm').value||'').trim(); if(!em){ acMsg('上の欄にメールアドレスを入れてから、もう一度押してください。'); return; }
  try{ await FB.U.sendPasswordResetEmail(FB.auth,em); acMsg('パスワードを決め直すメールを送りました。メールを開いてください。'); }catch(e){ acMsg(acErr(e)); } }
async function acLogout(){ if(!confirmInline()) return; await acSync('hide'); try{ await FB.U.signOut(FB.auth); }catch(e){}
  ['ac.uid','ac.rev','ac.base','ac.at'].forEach(k=>{ try{ localStorage.removeItem(k); }catch(e){} }); try{ store.set('hitotsu.fbreg',''); }catch(e){} location.reload(); }
let _acLogoutAsk=0; function confirmInline(){ if(Date.now()-_acLogoutAsk<6000) return true; _acLogoutAsk=Date.now(); acMsg('もう一度「ログアウト」を押すと、ログアウトします。この端末の記録は消えません。'); return false; }
// ---- 画面 ----
function acDlg(){ let d=document.getElementById('acDlg'); if(!d){ d=document.createElement('div'); d.id='acDlg'; d.className='frd'; d.hidden=true; d.setAttribute('role','dialog'); d.setAttribute('aria-modal','true'); d.setAttribute('aria-label','マイページ'); document.body.appendChild(d);
    d.addEventListener('click',e=>{ if(e.target===d&&!d.querySelector('#acOk')) acClose(); }); document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&!d.hidden&&!d.querySelector('#acOk')) acClose(); }); } return d; }
function acClose(){ const d=document.getElementById('acDlg'); if(d) d.hidden=true; document.body.classList.remove('frd-on'); }
function acMsg(t){ const m=document.getElementById('acMsg'); if(m) m.textContent=t; }
function acAgo(t){ if(!t) return ''; const s=Math.round((Date.now()-t)/1000); return s<60?'さっき':s<3600?Math.floor(s/60)+'分前':s<86400?Math.floor(s/3600)+'時間前':Math.floor(s/86400)+'日前'; }
function acHowHTML(){ return `<div class="ac-how"><p class="ac-how-t">🔰 ログインすると、人生はどうなるの？</p>
  <ol><li><b>初めての端末</b>で「初めて登録する」（またはGoogle）→ この端末で見守っている人生が、そのままマイページに入ります。</li>
  <li><b>2台目からの端末</b>で、同じ方法でログイン → マイページの人生が出てきます。<b>前と同じ人生の続き</b>です。</li>
  <li>その端末にも別の人生があったときは、<b>長く見守ってきた人生</b>に必ず揃います。もう一方は消えずに「保管してある人生」に残ります。</li></ol>
  <p class="tiny muted">新しい端末では、「生まれる」を押す前にログインするのがおすすめです。</p></div>`; }
function acHTML(){ const srv=typeof fbStatusHTML==='function'?fbStatusHTML():'';
  if(typeof FB==='undefined'||!FB) return `<h2>👤 マイページ</h2><p class="frd-lead">ログインすると、スマホでもパソコンでも、同じ1つの人生を見守れます。</p>${srv}<p class="tiny muted">サーバーにつながると、ログインできます。</p>${acHowHTML()}`;
  if(!acIn()) return `<h2>👤 マイページ</h2>
  <p class="frd-lead">ログインすると、スマホでもパソコンでも、<b>同じ1つの人生</b>を見守れます。ほかの端末で見守っている人は、そちらと同じ方法でログインしてください。</p>${acHowHTML()}
  <button class="frd-b ac-g" id="acG" type="button"><svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg><span>Googleでログイン</span></button>
  <p class="ac-or"><span>または メールアドレスで</span></p>
  <label class="ac-l">メールアドレス<input id="acEm" type="email" autocomplete="email" inputmode="email" maxlength="120"></label>
  <label class="ac-l">パスワード（6文字以上）<input id="acPw" type="password" autocomplete="current-password" maxlength="64"></label>
  <div class="frd-btns"><button class="frd-b frd-pink" id="acLogin" type="button">ログインする</button><button class="frd-b frd-sky" id="acNew" type="button">初めて登録する</button></div>
  <p class="tiny"><button class="linkish" id="acForgot" type="button">パスワードを忘れたとき</button></p>
  <p class="frd-msg" id="acMsg" role="status">${esc(_acLastErr)}</p>
  <p class="tiny muted">ログインしなくても、今までどおり遊べます。預かるのは、ゲームの記録とログイン用のメールアドレスだけです。</p>`;
  const u=acUser(), how=(u.providerData||[]).some(p=>p.providerId==='google.com')?'Google':'メール';
  const P=typeof cur!=='undefined'&&cur&&cur.P?cur.P:null; const arc=(store.get(KEY_ARC,[])||[]).length; const at=acGet(AC_AT,0);
  let frN=0; try{ frN=(store.get(KEY_FRIEND,[])||[]).filter(f=>f&&f.id&&f.id!==myId()).length; }catch(e){}
  const T=[['life','🌱','人生'],['album','📷','アルバム'],['pet','🐾','ペット'],['shelf','📚','本棚'],['friends','👥',`友だち<i class="ac-tn">${frN}人</i>`]];
  const tabs=`<div class="ac-tabs" role="tablist">${T.map(t=>`<button type="button" role="tab" class="ac-tab${_acTab===t[0]?' on':''}" aria-selected="${_acTab===t[0]}" data-actab="${t[0]}"><span aria-hidden="true">${t[1]}</span>${t[2]}</button>`).join('')}</div>`;
  let pane=''; try{ pane=_acTab==='album'?acAlbumPane():_acTab==='pet'?acPetPane():_acTab==='shelf'?acShelfPane():_acTab==='friends'?acFriendsPane():''; }catch(e){ pane='<p class="tiny muted">うまく表示できませんでした。</p>'; }
  return `<h2>👤 マイページ</h2>${tabs}${_acTab==='life'?`  <div class="ac-card"><p><small>ログイン中（${how}）</small><br><b>${esc(u.email||'')}</b></p>
  ${P?`<div class="ac-life"><small>マイページに保存されている人生</small><b class="ac-name">${esc(P.full)}</b><span>${esc(P.country.name)}${(()=>{ try{ const a=clock().age; return a!=null?' ・ '+Math.floor(a)+'歳':''; }catch(e){ return ''; } })()}</span>${typeof chnIdNum==='function'?`<span class="ac-cid">Channel 番号 <b>${esc(String(chnIdNum(P)))}</b></span>`:''}${P.year?`<span class="ac-sub2">${esc(String(P.year))}年${esc(String(P.month))}月${esc(String(P.day))}日 生まれ${P.city?` ・ ${esc(P.city)}`:''}</span>`:''}<small class="ac-same">この名前と番号が、ほかの端末でも同じなら、同じ人生です。</small></div>`:`<div class="ac-life ac-none"><b>まだ、この端末にも マイページにも 人生が入っていません。</b><small>いつも見守っている端末（Macなど）で、同じ方法でログインしてください。その人生が、ここにも出てきます。</small></div>`}
  <p><small>思い出のLIFE BOOK</small><br><b>${arc}</b> 冊</p></div>
  <p class="ac-sync">${_acBusy?'☁️ 記録を合わせています…':_acLastErr?`⚠️ ${esc(_acLastErr)}`:`☁️ 記録はマイページに保存されています${at?`（${acAgo(at)}）`:''}`}</p>
  <p class="tiny muted">ほかの端末でも、同じ方法でログインすると、この人生の続きを見守れます。</p>
  <div id="acKeeps"></div>
  <div class="frd-btns"><button class="frd-b frd-sky" id="acNow" type="button">保存する</button><button class="frd-b" id="acOut" type="button">ログアウト</button></div>
  <p class="frd-msg" id="acMsg" role="status"></p>`:pane+'<p class="frd-msg" id="acMsg" role="status"></p><button class="frd-b ac-backb" type="button" data-achome="1">← マイページへ戻る</button>'}`; }
async function acKeepsFill(){ const box=document.getElementById('acKeeps'); if(!box||!acIn()) return;
  try{ if(!_acKeeps) _acKeeps=await acKeepList(); }catch(e){ return; } if(!_acKeeps.length){ box.innerHTML=''; return; }
  box.innerHTML=`<h3 class="ac-h3">保管してある人生</h3>`+_acKeeps.map(k=>`<div class="ac-keep"><span>${esc(k.nm||'人生')}<small>${esc(k.dev||'')}・${acAgo(k.at)}に保管しました</small></span><button class="frd-b" type="button" data-ackeep="${esc(k.id)}">この人生に戻す</button></div>`).join('')+`<p class="tiny muted">戻すと、全ての端末でその人生に入れ替わり、いまの人生がここに保管されます。</p>`;
  box.querySelectorAll('[data-ackeep]').forEach(b=>b.onclick=async()=>{ if(b.dataset.sure!=='1'){ b.dataset.sure='1'; b.textContent='もう一度押すと、戻します'; return; } b.disabled=true; acMsg('もどしています…'); try{ await acRestore(b.dataset.ackeep); }catch(e){ acMsg(acErr(e)); } }); }

// ---- マイページの欄（アルバム・ペット・本棚・友だち）：開いた欄だけ作る（軽くするため） ----
function acRow(ic,name,n,unit,act,thumbs){ return `<div class="ac-row"><span class="ac-ic" aria-hidden="true">${ic}</span><span class="ac-rn">${name}<small>${n}${unit}</small></span>${act?`<button class="frd-b frd-pink ac-go" type="button" data-acgo="${act}">見る</button>`:''}</div>${thumbs||''}`; }
function acAlbumPane(){ let h=typeof hsAlbOpen==='function'?'<button class="frd-b frd-pink ac-wide" type="button" data-acgo="hsalb">📒 アルバム（全部の写真）</button>':'';
  try{ if(cur&&typeof albumPhotos==='function'){ const n=albumPhotos(cur.P,cur.L,Math.floor(clock().age),30).length; h+=acRow('📖','人生のアルバム',n,'枚','life'); } }catch(e){}
  try{ if(typeof eaCollected==='function'){ const ids=eaCollected(); const th=ids.length?`<div class="ac-th">${ids.slice(-8).reverse().map(id=>`<img src="ea-photo/${encodeURIComponent(id)}.webp" alt="" loading="lazy" decoding="async">`).join('')}</div>`:''; h+=acRow('🌏','地球の名所の絵はがき',ids.length,'枚','earth',th); } }catch(e){}

  // Higher Self の旅は、まだ行けないので、ここには載せない（2026-11-18 MITSUさん）
  return `<p class="tiny muted">撮った写真・動く写真・届いた写真は、全部「📒 アルバム」に入っています。下は、Channel の人生の思い出と、集めた絵はがきです。</p>${h}`; }
function acPetPane(){ const p=typeof mpGet==='function'?mpGet():null;
  if(!p||!p.name) return `<p class="ac-empty">まだ「うちのペット」がいません。</p><button class="frd-b frd-pink ac-wide" type="button" data-acgo="pet">🐾 ペットのページを開く</button>`;
  const k=(typeof MP_KIND!=='undefined'&&MP_KIND.find(x=>x[0]===p.kind))||null; const br=(typeof PB_ALL!=='undefined'&&PB_ALL[p.breed]&&PB_ALL[p.breed].name)||'';
  const age=typeof mpAge==='function'?Math.floor(Math.min(mpAge(p),p.life||99)):null; const hum=typeof mpHuman==='function'?mpHuman(p):null; const gone=typeof mpGone==='function'&&mpGone(p);
  let cnt=null; try{ cnt=typeof pmCounts==='function'?pmCounts(p):null; }catch(e){}
  return `<div class="ac-life"><span class="ac-pe" aria-hidden="true">${k?k[2]:'🐾'}</span><b class="ac-name">${esc(p.name)}</b><span>${esc(br||(k?k[1]:''))}</span>${age!=null?`<span>${gone?'旅立ちました':age+'歳'}${hum&&!gone?`（人間でいうと ${hum}歳）`:''}</span>`:''}
  ${cnt?`<span class="ac-sub2">友だちから 💗可愛い！ ${cnt.l||0} ・ 🎁ごはん ${cnt.f||0}</span>`:''}</div>
  <button class="frd-b frd-pink ac-wide" type="button" data-acgo="pet">🏠 ${esc(p.name)}の部屋を見る</button>`; }
function acShelfPane(){ const arc=store.get(KEY_ARC,[])||[]; if(!arc.length) return '<p class="ac-empty">まだ、思い出のLIFE BOOK はありません。人生を見守り終えると、ここに並びます。</p>';
  return `<p class="tiny muted">見守り終えた人生です。押すと、その人生のレポートが読めます。</p><div class="ac-list">${arc.map((a,i)=>{ let nm='人生', cn=''; try{ const P=makeBirth(a.seed,{ country:a.country||null, force:a.force||null }); nm=P.full; cn=P.country.name+(P.deathAge!=null?` ・ ${P.deathAge}歳まで`:''); }catch(e){}
    return `<button type="button" class="ac-li" data-acarc="${i}"><b>📕 ${esc(nm)}</b><small>${esc(cn)}</small></button>`; }).join('')}</div>`; }
function acFriendsPane(){ const L=(store.get(KEY_FRIEND,[])||[]).filter(f=>f&&f.id&&f.id!==myId());
  const btn=`<button class="frd-b frd-pink ac-wide" type="button" data-acgo="invite">💗 友だちに紹介する</button>`;
  if(!L.length) return `<p class="ac-empty">まだ、つながっている友だちはいません。</p>${btn}`;
  return `<p class="ac-cnt">👥 つながっている友だち <b>${L.length}</b>人</p><div class="ac-list">${L.map(f=>{ let ch=''; try{ if(f.s!=null){ const P=makeBirth(f.s,{ country:f.c||null, force:f.f||null }); ch=`Channel：${P.full}（${P.country.name}）`; } }catch(e){}
    return `<div class="ac-li"><b>👤 ${esc(f.by||'なまえなし')}さん</b><small>${esc(ch)}</small></div>`; }).join('')}</div>${btn}`; }
function acBindPanes(d){ d.querySelectorAll('[data-actab]').forEach(b=>b.onclick=()=>{ _acTab=b.dataset.actab; acOpen(); });
  d.querySelectorAll('[data-acgo]').forEach(b=>b.onclick=()=>{ const g=b.dataset.acgo; acClose(); setTimeout(()=>acFromStart(g),0);
    try{ if(g==='life'){ if(typeof goLife==='function') goLife(); } else if(g==='earth') eaOpenDialog(); else if(g==='machi') machiBuraOpen(); else if(g==='ride') ridesOpen(); else if(g==='hs') hsTripOpen(); else if(g==='pet') mpOpen(); else if(g==='hsalb') hsAlbOpen(); else if(g==='invite'){ const o=document.querySelector('.fr-open'); if(o) o.click(); } }catch(e){ console.warn(e); } });
  d.querySelectorAll('[data-acarc]').forEach(b=>b.onclick=()=>{ const a=(store.get(KEY_ARC,[])||[])[+b.dataset.acarc]; if(!a) return; acClose(); viewing={ seed:a.seed, country:a.country, force:a.force||null, choice:a.choice, bs:a.bs||null }; render(); window.scrollTo(0,0); acFromStart('arc'); }); }
// v178.60（MITSUさん 2026-11-19）：携帯を横にしている間は、上のボタンをかくす。ロゴの右の「☰ ボタンを出す」で出し入れ（横にするたび、かくれた状態から）
(function(){ try{ const h=document.querySelector('.masthead'), logo=h&&h.querySelector('.lb-logo'); if(!logo) return; const b=document.createElement('button'); b.type='button'; b.className='lb-landbtn';
  const set=on=>{ document.body.classList.toggle('lb-land-show',!!on); b.textContent=on?(document.documentElement.classList.contains('lb-land')?'✕ ボタンをかくす':'▲ ボタンをかくす'):'☰ ボタンを出す'; if(typeof lbbDot==='function') lbbDot(); b.setAttribute('aria-expanded',on?'true':'false'); };
  b.addEventListener('click',()=>set(!document.body.classList.contains('lb-land-show'))); logo.after(b); set(false);
  window.addEventListener('lb-land-change',()=>set(false)); (function(){ try{ var de=document.documentElement; var chk=function(){ var sw=Math.min(screen.width||9999,screen.height||9999); var touch=(navigator.maxTouchPoints||0)>0||('ontouchstart' in window); var land=false; if(touch&&sw<=540){ /* v178.177 速さ：パソコンでは画面の大きさを測らない（同じ結果） */ try{ if(typeof window.orientation==='number') land=Math.abs(window.orientation)===90; else if(screen.orientation&&screen.orientation.type) land=/landscape/.test(screen.orientation.type); else land=window.innerWidth>window.innerHeight; }catch(e){ land=window.innerWidth>window.innerHeight; } if(!land&&typeof window.orientation!=='number'&&!(screen.orientation&&screen.orientation.type)&&window.innerWidth>window.innerHeight*1.25) land=true; } var on=!!(touch&&sw<=540&&land); if(de.classList.contains('lb-land')!==on){ de.classList.toggle('lb-land',on); try{ window.dispatchEvent(new Event('lb-land-change')); }catch(e){} } }; chk(); window.addEventListener('resize',chk); window.addEventListener('orientationchange',function(){ chk(); setTimeout(chk,200); setTimeout(chk,600); }); try{ if(screen.orientation&&screen.orientation.addEventListener) screen.orientation.addEventListener('change',chk); }catch(e){} document.addEventListener('visibilitychange',chk); }catch(e){} })(); }catch(e){ try{ console.warn('[landbtn]',e); }catch(_){} } })();
// v178.111（MITSUさん 2026-11-19）：ボタンをかくしている間、ボタンに新しいお知らせ（🎁・💐・数）があれば、「☰ ボタンを出す」に 🎁 を出す
function lbbDot(){ try{ const b=document.querySelector('.lb-landbtn'); if(!b) return; const h=!document.body.classList.contains('lb-land-show'); const m=document.querySelector('.masthead'); const any=h&&m&&!!m.querySelector('.mast-r .mq-n,.mast-q .mq-n,.mast-r .fof-top-n:not([hidden]):not(:empty)'); let d=b.querySelector('.lbb-dot'); if(any&&!d){ d=document.createElement('i'); d.className='lbb-dot'; d.setAttribute('aria-hidden','true'); d.textContent='🎁'; b.appendChild(d); } else if(!any&&d) d.remove(); }catch(e){} }
setInterval(lbbDot,1500); setTimeout(lbbDot,900);
// ---- 上のボタン2段目：下のほうにある遊びを、すぐ開けるように（携帯は下に長いので）（2026-11-18 MITSUさん） ----
document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-mq]'); if(!b) return; e.preventDefault(); const q=b.dataset.mq;
  try{ if(q==='channel'){ albumOpen=true; goLife(); setTimeout(()=>{ const al=document.querySelector('.album')||document.querySelector('.album-btn'); if(al) al.scrollIntoView({ block:'start' }); },80); } else if(q==='pet') mpOpen(); else if(q==='flower') flOpen(flNewN()?'got':flPhNewN()?'album':undefined); else if(q==='ride') ridesOpen(); else if(q==='earth') eaOpenDialog(); else if(q==='album'){ if(typeof window.hsAlbGo==='function') window.hsAlbGo('all'); }
    else if(q==='tree'){ /* v178.60（MITSUさん 2026-11-19）：上の「日記」ボタンは「友だちの木」に。Life Home の友だちの木のところへ飛ぶ */ if(page!=='home'||viewing){ viewing=null; page='home'; render(); } const go=()=>{ const d=document.querySelector('.hm-friends .gs-tree')||document.querySelector('.hm-friends'); if(d) (d.closest('.hm-friends')||d).scrollIntoView({ block:'start' }); }; /* v178.62：友だちの木の大きな絵（1本目の木）を、そのまま開く。木が無いときは、友だちの木のところへ飛ぶだけ */ const op=()=>{ go(); const z=document.querySelector('.hm-friends [data-gsz]'); const d=document.getElementById('gsZoom'); if(z&&!(d&&!d.hidden)) z.click(); }; setTimeout(op,140); setTimeout(go,600); }
    else if(q==='diary'){ if(page!=='home'||viewing){ viewing=null; page='home'; render(); } setTimeout(()=>{ const d=document.querySelector('.hm-daily-top')||document.querySelector('.hm-daily'); if(d) d.scrollIntoView({ block:'start' }); },120); } }catch(err){ console.warn(err); } });
setInterval(()=>{ try{ const q=document.getElementById('mastQ'); if(q){ const on=!!(typeof cur!=='undefined'&&cur&&cur.P); if(q.hidden===on) q.hidden=!on; } }catch(e){} },700);
// v178.56（MITSUさん 2026-11-19）：いちばん上の「ペット」「お花」のボタンに、届いたプレゼントの数を出す（🎁＋数）。見たら消える
function mqBadgeSync(){ try{ const set=(q,n,what)=>{ const b=document.querySelector('#mastQ [data-mq="'+q+'"]'); if(!b) return; let i=b.querySelector('.mq-n');
    if(!n){ if(i) i.remove(); b.removeAttribute('aria-label'); return; } if(!i){ i=document.createElement('i'); i.className='mq-n'; i.setAttribute('aria-hidden','true'); b.appendChild(i); }
    const t=typeof n==='string'?n:'🎁'+(n>99?'99+':n); if(i.textContent!==t) i.textContent=t; b.setAttribute('aria-label',what+'（'+(typeof n==='string'?'お花や写真':'プレゼント')+'が 届いています）'); };
  set('pet',typeof pgNewCount==='function'?pgNewCount():0,'ペット');
  const fl=typeof flNewN==='function'?flNewN():0, ph=typeof flPhNewN==='function'?flPhNewN():0, c=x=>x>99?'99+':x; /* v178.58：お花は 💐＋数、写真は 📷＋数 */
  set('flower',(fl?'💐'+c(fl):'')+(ph?'📷'+c(ph):''),'お花と写真'); }catch(e){} }
setInterval(mqBadgeSync,1500); setTimeout(mqBadgeSync,800);
try{ document.head.insertAdjacentHTML('beforeend','<style>.masthead .mast-q .fr-top{ position:relative; } .mq-n{ position:absolute; top:-8px; right:-4px; z-index:2; min-width:18px; height:18px; box-sizing:border-box; padding:0 5px; border-radius:999px; background:#fff; color:#D9467A; border:1.5px solid #E86A88; font-style:normal; font-size:11px; font-weight:700; line-height:15px; white-space:nowrap; box-shadow:0 1px 4px rgba(0,0,0,.25); animation:mqPop 1.6s ease-in-out infinite; } @keyframes mqPop{ 0%,100%{ transform:scale(1); } 50%{ transform:scale(1.12); } } @media (prefers-reduced-motion:reduce){ .mq-n{ animation:none; } }'
  +'.pg-newl,.fl-newl{ list-style:none; margin:0 0 10px; padding:0; display:grid; gap:6px; } .pg-newl li,.fl-newl li{ background:#FFF0F5; color:#3A2A33; border-radius:10px; padding:8px 12px; font-size:14px; line-height:1.6; box-shadow:inset 3px 0 0 #E86A88; } .pg-newl li b,.fl-newl li b{ color:#C2476B; } .pg-newl small,.fl-newl small{ display:block; font-size:12px; color:#8A7A84; } .pg-newl li.pg-more,.fl-newl li.pg-more{ background:none; box-shadow:none; padding:0 4px; font-size:12px; color:#8A7A84; } .fl-hmb{ margin-bottom:8px; }</style>'); }catch(e){}
// ---- マイページから開いたページ：「とじる」ではなく「← マイページへ戻る」。押すと（閉じると）マイページのトップへ戻る（2026-11-18 MITSUさん） ----
let _acFrom=null, _acFromT=0; const AC_BACK='← マイページへ戻る', AC_OV='#mpDlg:not([hidden]),#eaOv,.mbx,.rvx,.rvx-modal,.mbx-modal,#frDlg:not([hidden])';
function acFromStop(){ _acFrom=null; clearInterval(_acFromT); document.querySelectorAll('#acFab,.ac-backin').forEach(x=>x.remove()); }
function acBackHome(){ acFromStop(); _acTab='life'; acOpen(); }
// v178.55（MITSUさん 2026-11-19）：マイページのメインページからは、迷わないように必ず Life Home のいちばん上へ戻る（まだ生まれていないときは、元の画面へ）
function acHasHome(){ try{ return typeof st!=='undefined'&&!!st&&typeof cur!=='undefined'&&!!cur; }catch(e){ return false; } }
function acLeaveLabel(){ return acHasHome()?'🏠 Life Home に戻る':'← 戻る'; }
function acLeave(){ acClose(); if(!acHasHome()) return; try{ if(page==='home'&&!viewing) window.scrollTo(0,0); else goHome(); }catch(e){} }
function acCloseOv(){ try{ document.querySelectorAll('.mbx-modal,.rvx-modal,#eaOv').forEach(x=>x.remove()); ['.mbx-close','.rvx-close'].forEach(q=>{ const b=document.querySelector(q); if(b) b.click(); });
    const m=document.getElementById('mpDlg'); if(m&&!m.hidden) mpClose(); const f=document.getElementById('frDlg'); if(f&&!f.hidden) closeFriend(); }catch(e){ console.warn(e); } }
function acFromStart(g){ acFromStop(); const pg=(g==='life'||g==='arc'); _acFrom={ g, pg, seen:false, t:Date.now(), page:page };
  if(pg){ const f=document.createElement('button'); f.id='acFab'; f.type='button'; f.className='ac-fab'; f.textContent=AC_BACK; f.onclick=()=>{ if(g==='arc'){ viewing=null; try{ render(); }catch(e){} window.scrollTo(0,0); } acBackHome(); }; document.body.appendChild(f); }
  _acFromT=setInterval(acFromTick,250); acFromTick(); }
function acFromTick(){ const s=_acFrom; if(!s) return;
  if(s.pg){ if(s.g==='arc'?!viewing:(page!=='life'||!!viewing)) acFromStop(); return; }
  if(document.querySelector(AC_OV)){ s.seen=true;
    document.querySelectorAll('.mbx-close,.rvx-close,#eaX,#mpDlg [data-mp="close"]').forEach(b=>{ if(b.textContent!==AC_BACK) b.textContent=AC_BACK; });
    const box=s.g==='hs'&&!document.querySelector('.mbx,.rvx')?document.querySelector('.rvx-modal .rvx-mbox'):s.g==='invite'?document.querySelector('#frDlg:not([hidden]) .frd-in'):s.g==='pet'&&!document.querySelector('#mpDlg [data-mp="close"]')?document.querySelector('#mpDlg:not([hidden]) .mp-box'):null;
    if(box&&!box.querySelector('.ac-backin')){ const b=document.createElement('button'); b.type='button'; b.className='ac-backin'; b.textContent=AC_BACK; b.onclick=e=>{ e.stopPropagation(); acCloseOv(); }; box.appendChild(b); }
    return; }
  if(s.seen){ const same=page===s.page; acFromStop(); if(same){ _acTab='life'; acOpen(); } return; }
  if(Date.now()-s.t>2500) acFromStop(); }
function acOpen(){ const d=acDlg(); if(_acFrom) acFromStop(); const sub=acIn()&&_acTab!=='life';
  d.innerHTML=`<div class="frd-in ac-in">${sub?'<button class="frd-x ac-backx" type="button" data-achome="1">← 戻る</button>':'<button class="frd-x ac-backx" type="button" aria-label="'+acLeaveLabel()+'">← 戻る</button>'}${acHTML()}${sub?'':'<button class="frd-b frd-pink ac-wide ac-leave" type="button" data-acleave="1">'+acLeaveLabel()+'</button>'}</div>`; d.hidden=false; document.body.classList.add('frd-on');
  d.querySelector('.frd-x').onclick=sub?acBackHome:acLeave; d.querySelectorAll('[data-achome]').forEach(b=>b.onclick=acBackHome); d.querySelectorAll('[data-acleave]').forEach(b=>b.onclick=acLeave); const on=(id,f)=>{ const b=document.getElementById(id); if(b) b.onclick=f; };
  on('acG',acGoogle); on('acLogin',()=>acEmail('in')); on('acNew',()=>acEmail('new')); on('acForgot',acReset); on('acOut',acLogout);
  on('acNow',async()=>{ acMsg('保存しています…'); await acSync('now'); acMsg(_acLastErr?'うまく保存できませんでした。もう一度押してください。':'保存完了しました！'); if(!_acLastErr) setTimeout(()=>{ const m=document.getElementById('acMsg'); if(m&&/保存完了/.test(m.textContent)) m.textContent=''; },2500); });
  const r=document.getElementById('fbRetry'); if(r) r.onclick=()=>{ if(typeof fbStart==='function') fbStart(); setTimeout(acOpen,1500); };
  acBindPanes(d); acKeepsFill(); }
function acDlgRefresh(){ const d=document.getElementById('acDlg'); if(d&&!d.hidden&&!d.querySelector('#acOk')&&!d.querySelector('#acEm:focus,#acPw:focus')){ const m=(document.getElementById('acMsg')||{}).textContent||''; acOpen(); if(m&&!/…$/.test(m)) acMsg(m); } acBtnSync(); }
function acToast(t){ let e=document.getElementById('acToast'); if(!e){ e=document.createElement('div'); e.id='acToast'; e.className='ac-toast'; e.setAttribute('role','status'); document.body.appendChild(e); } e.textContent=t; e.hidden=false; clearTimeout(acToast._t); acToast._t=setTimeout(()=>{ e.hidden=true; },4000); }
// 上の帯のボタン
function acBtnSync(){ try{ const ia=document.querySelector('.inapp'); if(ia) ia.style.display=acIn()?'none':''; }catch(e){} const r=document.querySelector('.mast-r'); if(!r) return; let b=document.getElementById('acTop');
  if(!b){ b=document.createElement('button'); b.id='acTop'; b.type='button'; b.className='fr-top ac-top'; b.onclick=acOpen; r.appendChild(b); }
  const t=acIn()?'<span aria-hidden="true">👤</span><span class="mb-l">マイ<wbr>ページ</span><i class="ac-dot" aria-hidden="true"></i>':'<span aria-hidden="true">👤</span><span class="mb-l">マイ<wbr>ページ</span>'; if(b.innerHTML!==t) b.innerHTML=t; }
// まだ生まれていない画面で：ほかの端末で見守っている人へのひとこと
function acIntroNote(){ try{ if(acIn()||(typeof st!=='undefined'&&st)||(typeof viewing!=='undefined'&&viewing)) return; const app=document.getElementById('app'); if(!app||app.querySelector('.ac-note')) return;
  const n=document.createElement('div'); n.className='ac-note'; n.setAttribute('role','note');
  n.innerHTML='<p>ほかの端末で、もう人生を見守っていますか？<br><b>👤 マイページ</b>からログインすると、同じ人生の続きが見られます。</p><button class="frd-b frd-pink" type="button">マイページを開く</button>';
  n.querySelector('button').onclick=acOpen; const hr=app.querySelector('.hsr'); if(hr) hr.after(n); else app.prepend(n); }catch(e){} }
// ログインしていない端末で、初めて「生まれる」を押したとき：ほかの端末で見守っていないか先にたずねる
function acBornGuard(e){ const b=e.target&&e.target.closest&&e.target.closest('#bornBtn,#bornBtn2'); if(!b||b.disabled) return;
  if(acIn()||acHasLife(acLocal())||acGet('ac.bornOK',0)||!/^https?:$/.test(location.protocol)) return;
  e.preventDefault(); e.stopImmediatePropagation(); const d=acDlg();
  d.innerHTML=`<div class="frd-in ac-in"><button class="frd-x" type="button" aria-label="戻る">← 戻る</button><h2>ほかの端末で、もう見守っていますか？</h2>
  <p class="frd-lead">スマホやパソコンで、もう人生を見守っている人は、ここで生まれずに <b>👤 マイページ</b>からログインしてください。同じ人生の続きが見られます。</p>
  <button class="frd-b frd-pink ac-big" id="acBgIn" type="button" style="text-align:center">はい、ログインする</button>
  <button class="frd-b ac-big ac-sub" id="acBgNew" type="button" style="text-align:center">いいえ、初めてです（生まれる）</button></div>`;
  d.hidden=false; document.body.classList.add('frd-on'); d.querySelector('.frd-x').onclick=acClose;
  $('#acBgIn').onclick=acOpen; $('#acBgNew').onclick=()=>{ acSet('ac.bornOK',1); acClose(); b.click(); }; }
function acStart(){ if(_acStarted) return; _acStarted=true; acBtnSync(); document.addEventListener('click',acBornGuard,true);
  try{ const n=sessionStorage.getItem('ac.notice'); if(n){ sessionStorage.removeItem('ac.notice'); const a=JSON.parse(n); setTimeout(()=>acNotice(a[0],a[1]),400); } }catch(e){}
  try{ const r0=render; window.render=render=function(){ const x=r0.apply(this,arguments); acIntroNote(); return x; }; }catch(e){}
  acIntroNote();
  const wait=setInterval(()=>{ if(typeof FB!=='undefined'&&FB&&FB.auth){ clearInterval(wait); acBtnSync(); acIntroNote(); try{ if(sessionStorage.getItem('ac.reopen')){ sessionStorage.removeItem('ac.reopen'); if(!sessionStorage.getItem('ac.notice')&&!(document.getElementById('acOk'))) setTimeout(acOpen,300); } }catch(e){} if(acIn()) acSync('open');
      try{ FB.auth.onAuthStateChanged(()=>{ acBtnSync(); try{ if(typeof window.hkBarSync==='function') window.hkBarSync(true); }catch(e){} }); }catch(e){} } },700);
  setInterval(()=>{ if(acIn()&&!document.hidden) acSync('tick'); },300000); // 5分ごと（＋閉じるとき・戻ったとき）
  document.addEventListener('visibilitychange',()=>{ if(!acIn()) return; if(document.hidden) acSync('hide'); else if(Date.now()-_acPullAt>20000) acSync('back'); }); }
(function(){ const css=`.ac-top{ position:relative; } .ac-top::before{ display:none; } .ac-dot{ position:absolute; top:3px; right:5px; width:7px; height:7px; border-radius:50%; background:#5BD18B; box-shadow:0 0 0 2px #fff; }
.ac-in h2{ margin:0 0 8px; font-size:19px; } .ac-in .frd-b{ width:100%; } .ac-g{ background:#fff; border:2px solid #E3D3DA; font-size:15px; padding:13px 10px; margin:6px 0 4px; }
.ac-or{ display:flex; align-items:center; gap:8px; color:#8A7A84; font-size:12px; margin:12px 0 6px; } .ac-or::before,.ac-or::after{ content:""; flex:1; height:1px; background:#F0D5DE; }
.ac-l{ display:block; font-size:13px; font-weight:600; margin:8px 0; } .ac-l input{ display:block; width:100%; box-sizing:border-box; margin-top:4px; font:inherit; font-size:16px; padding:11px 12px; border-radius:12px; border:2px solid #F3C6D4; background:#fff; color:#3A2A33; }
.ac-l input:focus{ outline:3px solid #8EC3E6; outline-offset:1px; } .frd-pink,.ac-in .frd-pink{ background:#FF8FAB; color:#fff; } .ac-card{ background:#fff; border:2px solid #FFD6E1; border-radius:16px; padding:4px 14px; margin:6px 0 10px; } .ac-card p{ margin:10px 0; line-height:1.55; } .ac-card small{ color:#8A7A84; }
.ac-how{ background:#FFF6FA; border:2px solid #FFD6E1; border-radius:16px; padding:10px 12px; margin:8px 0 10px; } .ac-how-t{ margin:0 0 4px; font-weight:700; font-size:14px; } .ac-how ol{ margin:0; padding-left:1.3em; font-size:13px; line-height:1.6; } .ac-how li{ margin:4px 0; } .ac-how .tiny{ margin:6px 0 0; }
.ac-in .frd-b{ background:#fff; color:#3A2A33; } .ac-in .frd-sky{ background:#D7EEFF; color:#13324A; } .ac-in .frd-pink{ background:#FF8FAB; color:#fff; } #acOut{ background:#fff; border:2px solid #FFB3C8; color:#D9467A; } .ac-in .frd-msg{ color:#2E7D5B; }
.ac-life{ display:flex; flex-direction:column; gap:3px; background:#FFF6FA; border:2px solid #FFC2D0; border-radius:14px; padding:12px; margin:10px 0; text-align:center; } .ac-life small{ color:#8A7A84; font-size:12px; } .ac-name{ font-size:20px; color:#3A2A33; } .ac-life span{ font-size:14px; color:#3A2A33; } .ac-cid{ margin-top:4px; } .ac-cid b{ font-size:22px; letter-spacing:2px; color:#D9467A; } .ac-same{ margin-top:4px; } .ac-none b{ font-size:14px; line-height:1.6; }
.ac-tabs{ display:flex; gap:4px; margin:4px -4px 10px; overflow-x:auto; scrollbar-width:none; } .ac-tabs::-webkit-scrollbar{ display:none; }
.ac-tab{ flex:1 0 auto; display:flex; flex-direction:column; align-items:center; gap:1px; min-width:58px; padding:7px 4px; border-radius:12px; border:2px solid #FFD6E1; background:#fff; color:#8A5A6E; font:inherit; font-size:12px; font-weight:700; cursor:pointer; } .ac-tab span{ font-size:18px; line-height:1.1; } .ac-tab.on{ background:#FF8FAB; border-color:#FF8FAB; color:#fff; }
.ac-row{ display:flex; align-items:center; gap:10px; padding:10px 4px; border-bottom:1px dashed #F3C6D4; } .ac-ic{ font-size:24px; width:32px; text-align:center; } .ac-rn{ flex:1; font-size:14px; font-weight:700; color:#3A2A33; line-height:1.4; } .ac-rn small{ display:block; font-weight:400; color:#8A7A84; font-size:12px; } .ac-in .ac-go{ width:auto; padding:9px 14px; font-size:13px; }
.ac-th{ display:flex; gap:6px; overflow-x:auto; padding:2px 0 10px 42px; } .ac-th img{ width:64px; height:44px; object-fit:cover; border-radius:8px; border:2px solid #fff; box-shadow:0 1px 4px rgba(0,0,0,.15); flex:0 0 auto; background:#F4E8EE; }
.ac-pe{ font-size:40px; line-height:1; } .ac-sub2{ font-size:12px!important; color:#8A7A84!important; } .ac-in .ac-wide{ margin:10px 0 4px; } .ac-empty{ text-align:center; font-size:14px; color:#6A5A64; margin:18px 0 8px; line-height:1.6; }
.ac-list{ display:flex; flex-direction:column; gap:6px; max-height:46vh; overflow-y:auto; margin:6px 0; } .ac-li{ display:block; text-align:left; width:100%; font:inherit; padding:10px 12px; border-radius:12px; border:2px solid #FFE0E8; background:#fff; color:#3A2A33; } button.ac-li{ cursor:pointer; } .ac-li b{ font-size:14px; } .ac-li small{ display:block; color:#8A7A84; font-size:12px; margin-top:2px; }
.ac-sync{ font-size:13px; margin:6px 0; } .ac-h3{ font-size:15px; margin:14px 0 6px; } .ac-keep{ display:flex; align-items:center; gap:8px; border:2px dashed #F3C6D4; border-radius:14px; padding:8px 10px; margin:6px 0; } .ac-keep span{ flex:1; font-size:14px; line-height:1.4; } .ac-keep small{ display:block; color:#8A7A84; font-size:11px; } .ac-keep .frd-b{ width:auto; font-size:12px; padding:8px 10px; }
.ac-big{ display:block; text-align:left; font-size:14px; padding:14px; margin:8px 0; line-height:1.5; } .ac-big b{ font-size:16px; } .ac-big small{ display:block; font-weight:400; font-size:12px; opacity:.85; } .ac-sub{ background:#fff; border:2px solid #FFB3C8; }
.ac-note{ margin:12px auto; max-width:560px; background:#FFF6FA; border:2px solid #FFC2D0; border-radius:18px; padding:12px 14px; text-align:center; } .ac-note p{ margin:0 0 10px; font-size:14px; line-height:1.6; } .ac-note .frd-b{ display:inline-flex; padding:10px 18px; }
.ac-toast{ position:fixed; left:50%; bottom:calc(18px + env(safe-area-inset-bottom)); transform:translateX(-50%); z-index:70; background:#D9467A; color:#fff; font-size:14px; padding:10px 16px; border-radius:999px; box-shadow:0 6px 20px rgba(0,0,0,.2); max-width:calc(100vw - 32px); }
.ac-cnt{ margin:4px 0 8px; text-align:center; font-size:15px; font-weight:700; color:#3A2A33; background:#FFF6FA; border:2px solid #FFC2D0; border-radius:14px; padding:9px 10px; } .ac-cnt b{ font-size:24px; color:#D9467A; margin:0 3px; }
.ac-tn{ font-style:normal; font-size:11px; line-height:1.2; background:#FFE3EC; color:#D9467A; border-radius:999px; padding:0 7px; margin-top:1px; } .ac-tab.on .ac-tn{ background:#fff; }
.frd-x.ac-backx{ width:auto; height:34px; padding:0 13px; border-radius:999px; font:inherit; font-size:13px; font-weight:700; background:#FF8FAB; border-color:#FF8FAB; color:#fff; white-space:nowrap; } .ac-in:has(.ac-backx) h2{ padding-right:84px; }
.ac-in .ac-leave{ display:block; width:100%; margin:14px 0 2px; font-size:16px; padding:13px 10px; }
.ac-in .ac-backb{ margin:12px 0 2px; border:2px solid #FFB3C8; color:#D9467A; font-weight:700; }
.ac-backin{ display:block; width:100%; box-sizing:border-box; margin:14px 0 2px; padding:12px 10px; border-radius:14px; border:2px solid #FFB3C8; background:#fff; color:#D9467A; font:inherit; font-size:15px; font-weight:700; cursor:pointer; }
.ac-fab{ position:fixed; left:12px; bottom:calc(14px + env(safe-area-inset-bottom,0px)); z-index:55; padding:11px 16px; border-radius:999px; border:2px solid #fff; background:#FF8FAB; color:#fff; font:inherit; font-size:14px; font-weight:700; cursor:pointer; box-shadow:0 4px 14px rgba(217,70,122,.35); }
@media (max-width:520px){ .ac-in{ padding:14px 14px 16px; } }
/* ほかのページのボタンも、基本は同じ大きさ・形・色にそろえる（2026-11-18 MITSUさん）。ふつう＝ピンク、ひかえめ＝白地にピンクの字、小さい＝.small/.rv-sm */
body .btn,body .mp-btn,body .rv-btn,body .mbx-pbtn,body .hm-btn,body .mt-close,body .pa-b,body .frd-b{ box-sizing:border-box; min-height:44px; padding:9px 18px; font-family:var(--sans); font-size:14px; font-weight:700; line-height:1.3; letter-spacing:0; border-radius:999px; cursor:pointer; }
body .btn,body .mp-btn,body .rv-btn,body .mbx-pbtn,body .hm-btn{ border:2px solid #E86A88; background:#FF8FAA; color:#fff; box-shadow:0 3px 0 #D85878; }
body .btn.ghost,body .hm-btn.ghost,body .rv-btn.rv-sub,body .mbx-pbtn.mbx-sub2,body .mt-close,body .pa-b,body .mp-btn.fl-b2{ border:2px solid #FFB3C8!important; background:#fff!important; color:#D9467A!important; box-shadow:0 3px 0 #FFD6E1!important; }
body .btn.small,body .rv-btn.rv-sm{ min-height:36px; padding:6px 13px; font-size:13px; }
body .btn:disabled,body .mp-btn:disabled,body .rv-btn:disabled,body .mbx-pbtn:disabled,body .hm-btn:disabled{ opacity:.5; cursor:default; }
/* v178.68（MITSUさん 2026-11-19）：左上の動くロゴ（島）が下すぎたので、上へ。島のまん中を「LIFE BOOK」の文字の列の高さに合わせる */
.masthead .lb-isle{ position:relative; top:-16px; }
/* v178.81（MITSUさん 2026-11-19）：Gateway の出会いのハート（かわいいので）を、「出会った！」の画面と、友だちのカードの案内にも */
.lb-heart{ display:inline-block; width:26px; height:auto; vertical-align:-3px; margin:0 8px; animation:lbHeartBeat 1.6s ease-in-out infinite; } .lb-heart-ap{ display:block; width:30px; margin:0 auto 2px; } .lb-heart-l{ width:22px; margin:0 8px 0 0; vertical-align:-2px; } .lb-heart-s{ width:16px; margin:0 5px 0 0; vertical-align:-1px; } /* v178.83：友だちに紹介する（カード・窓の見出し）、うちのペットの「愛情」にも */
@keyframes lbHeartBeat{ 0%,100%{ transform:scale(1) } 15%{ transform:scale(1.18) } 30%{ transform:scale(1) } 45%{ transform:scale(1.12) } } @media (prefers-reduced-motion:reduce){ .lb-heart{ animation:none; } }
/* v178.61（MITSUさん 2026-11-19）：携帯が「暗い画面（ダークモード）」のとき、白やピンクの明るい枠の中の文字が薄くなって読めなかったのを直す。明るい枠の中は、いつも濃い色の文字にする */
.gsz-in,.pa-in,.frn,.frn-born,.ac-note,.rvx,.mt-card,.frd-in,.mp-box,.friend-card,.pc-w,.mt-appeal,.hm-bubble{ --ink:#3A2E38; --muted:#6F626B; --line:#E3D5DB; --surface:#FFF8FA; --bg:#FFFDFE; --accent:#34507F; --accent-soft:#DCE3EF; --ember:#9A5B33; --ember-soft:#F1E3D8; --alt:#8A93A4; }
.gsz-in,.pa-in,.frn,.frn-born,.ac-note,.rvx{ color:#3A2E38; }
/* v178.60（MITSUさん 2026-11-19）：携帯を横にしている間は、上のピンクのボタンを全部かくす（街の風景などを広く見て楽しむため）。ロゴの右の「☰ ボタンを出す」で出せて、出したときは12個とも同じ大きさ・同じ形（6個×2段）。縦にもどすと、いつもの並び。パソコン・タブレットはそのまま */
.lb-landbtn{ display:none; }
/* 携帯を横にしているかどうかは、画面の大きさではなく、携帯そのもの（さわれる画面・短い辺が540px以下・横向き）で見分けて、html に lb-land を付ける（メディアクエリだと、効かない携帯があった） */
 html.lb-land .masthead{ position:static!important; padding-block:8px 6px!important; row-gap:8px!important; }
 html.lb-land .masthead .mast-r,html.lb-land .masthead .mast-q{ display:none!important; }
 html.lb-land .lb-landbtn{ display:inline-flex; align-items:center; justify-content:center; box-sizing:border-box; margin-left:auto; height:40px; padding:0 16px; border-radius:999px; border:2px solid #E86A88; background:#FF8FAA; color:#fff; box-shadow:0 3px 0 #D85878; font:inherit; font-size:13px; font-weight:700; line-height:1; white-space:nowrap; cursor:pointer; }
 html.lb-land body.lb-land-show .masthead .mast-r,html.lb-land body.lb-land-show .masthead .mast-q:not([hidden]){ display:grid!important; grid-auto-flow:row!important; grid-template-columns:repeat(6,minmax(0,1fr))!important; grid-auto-columns:auto!important; gap:8px!important; width:100%; margin:0!important; }
 html.lb-land body.lb-land-show .masthead .mastnav{ display:contents!important; }
 html.lb-land body.lb-land-show .masthead .meta{ display:none!important; }
 html.lb-land body.lb-land-show .masthead .mastnav .nav-b,html.lb-land body.lb-land-show .masthead .fr-top{ box-sizing:border-box; display:flex!important; flex-direction:row!important; align-items:center; justify-content:center; gap:4px; width:100%!important; min-width:0; height:40px!important; min-height:0!important; margin:0!important; padding:0 4px!important; font-size:12px!important; line-height:1!important; border-radius:999px!important; white-space:nowrap; overflow:hidden; }
 html.lb-land body.lb-land-show .masthead .fr-top .mb-l{ font-size:12px!important; line-height:1!important; }

/* v178.59（MITSUさん 2026-11-19）：Life Home の「お花」「街ブラ」のカードに並ぶボタンは、全部ピンク・全部同じ大きさにそろえる（白いボタンは無し）。もどすときは、この5行を消す */
body .fl-tile .fl-tile-b,body .mbx-tile .mbx-tf{ display:grid; grid-template-columns:repeat(auto-fill,minmax(170px,1fr)); gap:10px 8px; align-items:center; }
@media (max-width:640px){ body .fl-tile .fl-tile-b,body .mbx-tile .mbx-tf{ grid-template-columns:repeat(2,minmax(0,1fr)); } }
body .gs-pet-w .pg-open{ box-sizing:border-box; width:100%; max-width:340px; min-height:44px; } @media (max-width:640px){ body .gs-pet-w .pc-open{ display:none!important; } } /* v178.60：携帯では、Life Home の「💬 おしゃべりを読む」の入口ボタンは出さない（木の中では読める）。パソコン版はそのまま */ body .fl-tile .fl-tile-b + .fl-tile-b{ margin-top:10px; } body .fl-tile .fl-tile-b .linkish{ grid-column:1/-1; justify-self:start; }
body .fl-tile .fl-tile-b .mp-btn,body .mbx-tile .mbx-tf .mbx-pbtn{ box-sizing:border-box; display:flex; align-items:center; justify-content:center; width:100%; height:46px; min-height:46px; margin:0; padding:0 6px; font-size:clamp(11.5px,3.3vw,14px); line-height:1.2; text-align:center; white-space:normal; border:2px solid #E86A88!important; background:#FF8FAA!important; color:#fff!important; box-shadow:0 3px 0 #D85878!important; }
/* ホームの2つの枠：幅・高さをそろえる */
.hmi,.mbx-strip{ box-sizing:border-box; display:flex; flex-direction:column; justify-content:center; margin:14px -6px 2px!important; }
.masthead .mb-top::before{ display:none!important; } .hm-daily-top,.hm-daily,.album,.album-btn,.hm-friends{ scroll-margin-top:12px; } @media (min-width:821px){ .hm-daily-top,.hm-daily,.album,.album-btn,.hm-friends{ scroll-margin-top:150px; } }
.masthead{ flex-wrap:wrap; } .masthead .meta:empty{ display:none; } .masthead .mast-r{ justify-content:flex-start!important; } .masthead .mast-q{ display:flex; flex-wrap:wrap; justify-content:flex-start; gap:8px; width:100%; } .masthead .mast-q[hidden]{ display:none!important; }
@media (max-width:640px){ .masthead .mast-q{ display:grid; grid-auto-flow:column; grid-auto-columns:minmax(0,1fr); gap:5px; margin-top:-6px; } }
/* ロゴの下に「人生のヒントが、ここにある」 */
.lb-col{ display:inline-flex; flex-direction:column; align-items:flex-start; gap:5px; } .lb-sub{ font-family:var(--serif); font-size:12px; letter-spacing:.1em; color:var(--muted); line-height:1.2; white-space:nowrap; }
@media (max-width:640px){ .masthead .lb-col{ align-items:center; gap:6px; } .masthead .lb-sub{ font-size:13px; letter-spacing:.12em; } }
body .frd-b{ padding:9px 10px; }
/* 上に並ぶボタン：どのページでも、大きさ・形をそろえる（2026-11-18 MITSUさん） */
.masthead .mast-r{ flex-wrap:wrap; justify-content:flex-end; gap:8px!important; } .masthead .mastnav{ gap:8px!important; flex-wrap:wrap; } .masthead .meta{ white-space:nowrap; }
.masthead .mastnav .nav-b,.masthead .fr-top{ box-sizing:border-box; display:inline-flex; align-items:center; justify-content:center; gap:6px; height:40px; min-width:0; margin:0!important; padding:0 14px!important; font-size:13px!important; font-weight:700; line-height:1; border-width:2px; border-radius:999px; white-space:nowrap; }
.masthead .mastnav .nav-b{ box-shadow:0 3px 0 var(--line); } .masthead .fr-top{ box-shadow:0 3px 0 #D85878!important; } .masthead .mastnav .nav-b .ic{ transform:none!important; flex:none; }
/* 色もそろえる：ぜんぶピンク。いま開いているページだけ白地にピンクの字 */
.masthead .mastnav .nav-b,.masthead .fr-top{ background:#FF8FAA; border-color:#E86A88; color:#fff; box-shadow:0 3px 0 #D85878!important; }
.masthead .mastnav .nav-b.on{ background:#FF8FAA; color:#fff; border-color:#fff; }
@media (max-width:640px){ .masthead{ justify-content:center; row-gap:12px!important; padding-block:16px 12px; } .masthead .lb-logo{ width:100%; justify-content:center; gap:10px; }
  .masthead .lb-isle{ width:58px; height:66px; } .masthead .lb-word{ gap:3px; } .masthead .lb-t{ width:30px; height:32px; font-size:19px; border-radius:7px; } .masthead .lb-gap{ width:8px; }
  .masthead .mast-r{ display:grid!important; grid-auto-flow:column; grid-auto-columns:minmax(0,1fr); gap:5px!important; width:100%; } .masthead .mastnav{ display:contents!important; } .masthead .mast-r .meta{ display:none; }
  .masthead .mastnav .nav-b,.masthead .fr-top{ flex-direction:column; width:100%; height:56px; padding:0 1px!important; font-size:10px!important; line-height:1.15; gap:3px; letter-spacing:0; position:relative; border-radius:14px; border-width:1.5px; white-space:normal; word-break:keep-all; text-align:center; box-shadow:0 2px 0 #D85878!important; }
  .masthead .fr-top::before{ width:15px; height:13px; flex:none; } .masthead .mastnav .nav-b .ic{ width:15px; height:15px; flex:none; } .masthead .fr-top>span[aria-hidden]{ font-size:15px; line-height:1; }
  .masthead .fof-top-n{ position:absolute; top:-7px; right:-3px; min-width:16px; height:16px; padding:0 4px; font-size:10px; box-sizing:border-box; border:1.5px solid #FF8FAA; } .masthead .ac-dot{ top:-3px; right:-2px; } }
/* v178.87（MITSUさん 2026-11-19）：パソコンの画面では、上の2段のピンクのボタンを、全部同じ形・同じ幅にして、縦の列もそろえる。もどすときは、この3行を消す */
@media (min-width:641px){ html:not(.lb-land) .masthead .mast-r,html:not(.lb-land) .masthead .mast-q:not([hidden]){ display:grid!important; grid-template-columns:repeat(6,minmax(0,136px)); grid-auto-flow:row; gap:8px!important; width:100%; justify-content:start!important; margin-top:0; } html:not(.lb-land) .masthead .mastnav{ display:contents!important; } html:not(.lb-land) .masthead .mast-r .meta:not(:empty){ order:9; grid-column:1/-1; }
  html:not(.lb-land) .masthead .mastnav .nav-b,html:not(.lb-land) .masthead .fr-top{ width:100%; padding:0 6px!important; border-radius:999px; border-width:2px; position:relative; } }
/* v178.87（MITSUさん 2026-11-19）：パソコンの画面では、ペットのつながりの木の「💬 おしゃべりを読む」「🎁 プレゼントを贈る」を1列に、同じ形・同じ大きさで、小さめに。もどすときは、この2行を消す */
@media (min-width:641px){ body .gs-pet-w .pc-open,body .gs-pet-w .pc-open + .pg-open{ display:inline-flex; align-items:center; justify-content:center; box-sizing:border-box; vertical-align:top; width:calc(50% - 5px); max-width:none; min-height:0; height:36px; margin:12px 0 0; padding:0 8px; font-size:12px; line-height:1.2; white-space:nowrap; border-radius:999px; }
  body .gs-pet-w .pc-open + .pg-open{ margin-left:10px; } }
@media (min-width:641px) and (max-width:899px){ html:not(.lb-land) .masthead .mastnav .nav-b,html:not(.lb-land) .masthead .fr-top{ font-size:11.5px!important; gap:3px; padding:0 3px!important; white-space:nowrap; letter-spacing:-.04em; } html:not(.lb-land) .masthead .fr-top .mb-l{ white-space:nowrap; } html:not(.lb-land) .masthead .mast-r,html:not(.lb-land) .masthead .mast-q:not([hidden]){ gap:6px!important; } }
/* v178.111（MITSUさん 2026-11-19）：パソコンの画面でも、上の2段のピンクのボタンは、ふだんはかくす。ロゴの右の「☰ ボタンを出す」で出し入れ。もどすときは、この3行を消す */
@media (min-width:641px){ html:not(.lb-land) body:not(.lb-land-show) .masthead .mast-r,html:not(.lb-land) body:not(.lb-land-show) .masthead .mast-q{ display:none!important; } html:not(.lb-land) .masthead .lb-logo{ flex:1 1 auto; } html:not(.lb-land) body:not(.lb-land-show) .masthead{ row-gap:8px!important; }
  html:not(.lb-land) .lb-landbtn{ display:inline-flex; align-items:center; justify-content:center; gap:6px; box-sizing:border-box; position:relative; margin-left:auto; align-self:center; height:40px; padding:0 18px; border-radius:999px; border:2px solid #E86A88; background:#FF8FAA; color:#fff; box-shadow:0 3px 0 #D85878; font:inherit; font-size:13px; font-weight:700; line-height:1; white-space:nowrap; cursor:pointer; } html:not(.lb-land) .lb-landbtn .lbb-dot{ position:absolute; top:-6px; right:-4px; min-width:18px; height:18px; box-sizing:border-box; padding:0 5px; border-radius:999px; background:#fff; color:#D9467A; border:1.5px solid #E86A88; font-size:11px; line-height:15px; } }
@media (max-width:350px){ .masthead .lb-t{ width:24px; height:26px; font-size:15px; } .masthead .lb-isle{ width:44px; height:50px; flex:none; } .masthead .mastnav .nav-b,.masthead .fr-top{ font-size:8.5px!important; } .masthead .mast-r{ gap:3px!important; } }`;
  const s=document.createElement('style'); s.textContent=css; document.head.appendChild(s);
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',acStart); else acStart(); })();

try{ document.head.insertAdjacentHTML('beforeend',`<style>
/* v178.101（MITSUさん 2026-11-19）：家の下のボタンを半分の大きさに。スマホ4列・パソコン7列 */
.pg-hctl .mp-who,.pg-hctl .mp-acts{ grid-template-columns:repeat(auto-fill,minmax(70px,1fr)) !important; gap:5px !important; }
.pg-hctl .mp-w,.pg-hctl .mp-a{ height:26px !important; min-height:26px !important; padding:0 4px !important; border-radius:13px !important; font-size:11.5px !important; border-width:1.2px !important; }
.pg-hctl .mp-w{ font-size:10.5px !important; letter-spacing:-.02em; } .pg-hctl .mp-a{ font-size:10.5px !important; letter-spacing:-.02em; }
.pg-hctl .tiny{ font-size:10.5px; }
</style>`); }catch(e){}
