// LIFE BOOK：ホーム画面アプリ用（v178.174 速さ）。
// ・ゲーム本体（ページ・version.json・プログラム）は、いつもネットで新しい版を確かめる（新しい版は、すぐ反映）。つながらない時だけ、前に読んだものを出す。
// ・絵（webp・png・svg・jpg）と、名前に中身の番号が入ったデータ（data/lbdata-*.js）・プログラム（js/lb-NN-*.js）は、端末に保存したものをすぐ出す。絵は裏でネットに確かめて、変わっていたら次から新しい絵。
const C='lifebook-v3';
self.addEventListener('install',e=>{ self.skipWaiting(); });
self.addEventListener('activate',e=>{ e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())); });
const IMG=/\.(webp|png|svg|jpe?g|gif|ico)$/i, FIXED=/\/(data\/lbdata-[0-9a-f]+|js\/lb-\d\d-[0-9a-f]{10})\.js$/; // v178.179：分けたプログラム js/lb-NN-<番号>.js も（中身が変わると名前も変わる）
function put(r,res){ if(res&&res.ok&&res.type==='basic'){ const cp=res.clone(); caches.open(C).then(c=>c.put(r,cp)).catch(()=>{}); } return res; }
self.addEventListener('fetch',e=>{ const r=e.request; if(r.method!=='GET') return; const u=new URL(r.url); if(u.origin!==location.origin) return;
  if(FIXED.test(u.pathname)){ // 中身が変わる時は名前も変わるので、保存したものをそのまま使う
    e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>put(r,res)))); return; }
  if(IMG.test(u.pathname)&&!u.search){ // 絵：保存した絵をすぐ出して、裏で新しくする
    e.respondWith(caches.open(C).then(c=>c.match(r).then(m=>{ const net=fetch(r,{cache:'no-cache'}).then(res=>put(r,res)).catch(()=>m); if(m){ e.waitUntil(net.catch(()=>{})); return m; } return net; }))); return; }
  // ページ・version.json・プログラム：いつもネットで確かめる（前と同じ）
  e.respondWith(fetch(r,{cache:'no-cache'}).then(res=>put(r,res)).catch(()=>caches.match(r,{ignoreSearch:true}))); });
