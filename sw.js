// LIFE BOOK：ホーム画面アプリ用。いつも新しい版をネットから読み（ブラウザの一時保存も毎回サーバーに確かめる）、つながらないときだけ前に読んだものを出す。
const C='lifebook-v2';
self.addEventListener('install',e=>{ self.skipWaiting(); });
self.addEventListener('activate',e=>{ e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())); });
self.addEventListener('fetch',e=>{ const r=e.request; if(r.method!=='GET'||new URL(r.url).origin!==location.origin) return;
  e.respondWith(fetch(r,{cache:'no-cache'}).then(res=>{ if(res&&res.ok){ const cp=res.clone(); caches.open(C).then(c=>c.put(r,cp)); } return res; }).catch(()=>caches.match(r,{ignoreSearch:true}))); });
// v178.159 お知らせ通知：送る係から届いたお知らせを出す。押すと LIFE BOOK を開く
self.addEventListener('push',e=>{ let d={}; try{ d=e.data?e.data.json():{}; }catch(_){ d={ body:e.data?e.data.text():'' }; }
  e.waitUntil(self.registration.showNotification(d.title||'LIFE BOOK',{ body:d.body||'', icon:'icon-192.png', badge:'icon-192.png', tag:d.tag||'lb', data:{ url:d.url||'play.html' } })); });
self.addEventListener('notificationclick',e=>{ e.notification.close(); const u=new URL((e.notification.data&&e.notification.data.url)||'play.html',self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type:'window', includeUncontrolled:true }).then(cs=>{ for(const c of cs){ if(c.url.indexOf('play.html')>=0&&'focus' in c) return c.focus(); } return self.clients.openWindow(u); })); });
