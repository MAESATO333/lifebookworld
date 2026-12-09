const { chromium, devices } = require('playwright');
// 使い方：lifebookworld のフォルダで python3 -m http.server 8765 を動かしてから node tools/test_frpick.js
const BASE=process.env.BASE||'http://localhost:8765/play.html';
const out=process.env.OUT||'/tmp/';
let fails=0; const ok=(c,m)=>{ console.log((c?'○ ':'× ')+m); if(!c) fails++; };
async function code(page){ return await page.evaluate(()=>b64e(JSON.stringify({ id:'tomo1234abcd', by:'さくら', s:123456, c:null, f:null, ch:null, t:Date.now() }))); }
async function ctx(b,dev,init){ const c=await b.newContext(Object.assign({},dev,{ deviceScaleFactor: dev.deviceScaleFactor })); await c.route(/gstatic|googleapis|firebase|cloudflareinsights|recaptcha/,r=>r.abort()); if(init) await c.addInitScript(init); return c; }
(async()=>{ const b=await chromium.launch();
  const iph=devices['iPhone 13'], and=devices['Pixel 7'], pc={ viewport:{width:1280,height:900}, deviceScaleFactor:1, userAgent:'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36' };
  // 1) iPhone Safari・もう使っている人（アイコンあり）→ 先に聞く
  { const c=await ctx(b,iph,()=>{ if(location.protocol==='about:') return; if(!sessionStorage.getItem('x')){ sessionStorage.setItem('x','1'); localStorage.setItem('hitotsu.myname',JSON.stringify('ミカティ')); localStorage.setItem('hitotsu.pwaSet',JSON.stringify(Date.now())); } });
    const p=await c.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
    await p.goto(BASE); await p.waitForTimeout(1500); const cd=await code(p);
    await p.goto('about:blank'); await p.goto(BASE+'#friend='+cd); await p.waitForTimeout(2500);
    ok((await p.evaluate(()=>store.get(KEY_FRIEND,[]).length))===0,'iPhone Safari：聞く前には受け取らない');
    ok((await p.textContent('#frPick')).includes('ミカティ'),'この Safari の呼び名が見える');
    const y0=await p.evaluate(()=>scrollY);
    await p.screenshot({ path:out+'1_iphone_ask.png' });
    await p.click('#frpApp'); await p.waitForTimeout(400);
    ok(await p.isVisible('#frpHow'),'アイコンのボタン：手順とリンクが出る'); ok((await p.inputValue('#frpLink')).includes('friend='),'コピーするリンクに紹介の印がある');
    ok((await p.evaluate(()=>scrollY))===y0,'押しても画面が動かない');
    await p.screenshot({ path:out+'2_iphone_app_steps.png' });
    await p.click('#frpHere'); await p.waitForTimeout(1200);
    ok((await p.evaluate(()=>store.get(KEY_FRIEND,[]).map(f=>f.by).join(',')))==='さくら','「この Safari で受け取る」：受け取る');
    ok((await p.evaluate(()=>localStorage.getItem('lb.frHere')))==='1','次からは聞かない印');
    ok(await p.isVisible('#frDlg'),'受け取ったあと、紹介の窓が出る'); ok((await p.textContent('#frDlg')).includes('iPhone の Safari'),'紹介の窓に「いま開いているのは iPhone の Safari」');
    await p.screenshot({ path:out+'3_iphone_after_here.png' });
    ok(errs.length===0,'iPhone：エラーなし '+errs.join(' | ')); await c.close(); }
  // 2) iPhone Safari・初めての人 → 聞かずにそのまま受け取る
  { const c=await ctx(b,iph); const p=await c.newPage(); await p.goto(BASE); await p.waitForTimeout(1500); const cd=await code(p);
    await p.goto('about:blank'); await p.goto(BASE+'#friend='+cd); await p.waitForTimeout(2500);
    ok(!(await p.isVisible('#frPick')),'iPhone 初めての人：聞かない'); ok((await p.evaluate(()=>store.get(KEY_FRIEND,[]).length))===1,'iPhone 初めての人：そのまま受け取る'); await c.close(); }
  // 3) iPhone ホーム画面のアイコン
  { const c=await ctx(b,iph,()=>{ Object.defineProperty(navigator,'standalone',{ get:()=>true }); if(!sessionStorage.getItem('x')){ sessionStorage.setItem('x','1'); localStorage.setItem('hitotsu.myname',JSON.stringify('佐々木美香')); } });
    const p=await c.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e))); await p.goto(BASE); await p.waitForTimeout(2000);
    await p.evaluate(()=>openFriend()); await p.waitForTimeout(500);
    const t=await p.textContent('#frDlg'); ok(t.includes('ホーム画面のアイコン'),'アイコン：紹介の窓に「いま開いているのは ホーム画面のアイコン」'); ok(await p.isVisible('#frPaste'),'アイコン：「📋 コピーしたリンクを貼りつける」がある');
    ok(!(await p.isVisible('#frPick')),'アイコン：聞く画面は出ない');
    await p.screenshot({ path:out+'4_iphone_icon_dialog.png' }); await p.evaluate(()=>{ const e=document.getElementById('frPaste'); e.scrollIntoView({block:'center'}); }); await p.screenshot({ path:out+'5_iphone_icon_paste.png' });
    // 貼りつけ（読み取りの代わりに、枠に入れて受け取る）
    const cd=await code(p); await p.fill('#frCodeIn',BASE+'#friend='+cd); await p.click('#frGet'); await p.waitForTimeout(800);
    ok((await p.evaluate(()=>store.get(KEY_FRIEND,[]).length))===1,'アイコン：貼りつけて受け取れる'); ok(errs.length===0,'アイコン：エラーなし '+errs.join(' | ')); await c.close(); }
  // 4) Android・PC：今までどおり
  for(const [nm,dev] of [['Android',and],['PC',pc]]){ const c=await ctx(b,dev,()=>{ if(location.protocol==='about:') return; if(!sessionStorage.getItem('x')){ sessionStorage.setItem('x','1'); localStorage.setItem('hitotsu.pwaSet',JSON.stringify(1)); } }); const p=await c.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
    await p.goto(BASE); await p.waitForTimeout(1500); const cd=await code(p); await p.goto('about:blank'); await p.goto(BASE+'#friend='+cd); await p.waitForTimeout(2500);
    ok(!(await p.isVisible('#frPick')),nm+'：聞かない（今までどおり）'); ok((await p.evaluate(()=>store.get(KEY_FRIEND,[]).length))===1,nm+'：そのまま受け取る');
    ok(!(await p.textContent('#frDlg')).includes('いま開いているのは'),nm+'：「いま開いているのは」は出さない');
    await p.screenshot({ path:out+'6_'+nm+'.png' }); ok(errs.length===0,nm+'：エラーなし '+errs.join(' | ')); await c.close(); }
  await b.close(); console.log(fails?('NG '+fails):'ALL OK'); process.exit(fails?1:0); })();
