// LIFE BOOK お知らせ通知の「送る係」（GitHub Actions が15分ごとに動かす）。
// 費用：GitHub Actions（公開リポジトリは無料）＋ Firestore の少しの読み書き（無料の枠の中）。
// ルール：夜（その人の時間で21〜8時）は送らず朝にまとめる／1日3回まで／えらんだ項目だけ。
import admin from 'firebase-admin';
import webpush from 'web-push';

const SA = process.env.FIREBASE_SA;
if (!SA) { console.log('FIREBASE_SA がありません（GitHub の Secrets に入れてください）'); process.exit(0); }
admin.initializeApp(process.env.FIRESTORE_EMULATOR_HOST ? { projectId: 'lifebook-dcae9' } : { credential: admin.credential.cert(JSON.parse(SA)) });
const db = admin.firestore();
const FV = admin.firestore.FieldValue;
const NOW = Number(process.env.PN_NOW || Date.now());
const MAX_DAY = 3, NIGHT_FROM = 21, NIGHT_TO = 8;
const MILE = new Set([1, 3, 7, 10, 13, 16, 20, 30, 40, 50, 60, 70, 80, 90, 100]);

function local(tz, t = NOW) {
  try {
    const f = new Intl.DateTimeFormat('en-CA', { timeZone: tz || 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' });
    const o = Object.fromEntries(f.formatToParts(new Date(t)).map(x => [x.type, x.value]));
    return { day: `${o.year}${o.month}${o.day}`, hour: +o.hour };
  } catch (e) { return local('Asia/Tokyo', t); }
}
const night = tz => { const h = local(tz).hour; return h >= NIGHT_FROM || h < NIGHT_TO; };
const nm = (x, d) => String(x || d).slice(0, 20);

// ---- 鍵（はじめての時だけ作る。秘密の鍵はだれも読めない場所、公開の鍵は os/vapid） ----
async function keys() {
  const ref = db.doc('pushsys/vapid'); const s = await ref.get();
  if (s.exists) return s.data();
  const k = webpush.generateVAPIDKeys(); await ref.set({ pub: k.publicKey, prv: k.privateKey, at: NOW });
  await db.doc('os/vapid').set({ k: k.publicKey });
  console.log('鍵を作りました'); return { pub: k.publicKey, prv: k.privateKey };
}

const upd = new Map(); // 端末ごとの書きかえ（最後にまとめて書く）
const U = (id, o) => upd.set(id, Object.assign(upd.get(id) || {}, o));
let sent = 0, held = 0, gone = 0, skipped = 0;

async function push(doc, d, body, tag) {
  if (process.env.PN_LOG) console.log('→', doc.id, JSON.stringify(body));
  try {
    await webpush.sendNotification({ endpoint: d.sub.e, keys: { p256dh: d.sub.p, auth: d.sub.a } }, JSON.stringify({ title: 'LIFE BOOK', body, tag, url: 'play.html' }), { TTL: 86400, urgency: 'normal' });
    sent++; return true;
  } catch (e) {
    if (e.statusCode === 404 || e.statusCode === 410) { gone++; upd.set(doc.id, '__del'); return false; }
    console.log('送れませんでした', e.statusCode || e.message); return false;
  }
}
// 1件のお知らせを「いま送る／朝までためる／今日はもう送らない」に分ける
async function deliver(doc, d, body, tag) {
  if (!d.sub || !d.sub.e || upd.get(doc.id) === '__del') return 'skip';
  const cur = Object.assign({}, d, upd.get(doc.id) || {});
  if (night(d.tz)) { const q = (cur.hq || []).concat([body]).slice(-5); U(doc.id, { hold: true, hq: q }); held++; return 'held'; }
  const day = local(d.tz).day; const cnt = cur.cday === day ? (cur.cnt || 0) : 0;
  if (cnt >= MAX_DAY) { skipped++; return 'skip'; }
  if (await push(doc, d, body, tag)) { U(doc.id, { cday: day, cnt: cnt + 1, ls: NOW }); return 'sent'; }
  return 'fail';
}

// ---- 1) 友だちから届いたもの（pushq：届けた本物の記録の場所だけが書いてある） ----
const PQ = /^ids\/([A-Za-z0-9]{4,40})\/(flower|gift|hku|inbox)\/([A-Za-z0-9_-]{1,80})$/;
async function queue() {
  const qs = await db.collection('pushq').orderBy('t').limit(300).get();
  const subsBy = new Map();
  for (const q of qs.docs) {
    const p = String(q.get('p') || ''); const m = p.match(PQ);
    await q.ref.delete();
    if (!m) continue;
    const [, to, kind] = m; const src = await db.doc(p).get(); if (!src.exists) continue;
    const x = src.data(); const by = nm(x.by, '友だち');
    if (!subsBy.has(to)) subsBy.set(to, (await db.collection('pn').where('id', '==', to).get()).docs);
    for (const doc of subsBy.get(to)) {
      const d = doc.data(); const on = d.on || {};
      if (kind === 'flower' && on.fl) await deliver(doc, d, `💐 ${by}さんから、お花が届きました`, 'fl');
      if ((kind === 'gift' || kind === 'hku') && on.gf) await deliver(doc, d, `🎁 ${by}さんから、${nm(x.pn || d.pnm, 'ペット')}にプレゼントが届きました`, 'gf');
      if (kind === 'inbox' && on.nf) {
        const cur = Object.assign({}, d, upd.get(doc.id) || {}); const frs = cur.frs || [];
        if (frs.includes(String(x.from))) continue;
        U(doc.id, { frs: frs.concat([String(x.from)]).slice(-50) });
        await deliver(doc, d, `🎉 ${by}さんと、つながりました`, 'nf');
      }
    }
  }
  return qs.size;
}

// ---- 2) 毎日のお知らせ（えらんだ時間に、誕生日・日記・見ていないとき をまとめて1つ） ----
async function daily(st) {
  const hourKey = Math.floor(NOW / 3600e3);
  const last = st.hk || hourKey - 1; let n = 0;
  for (let h = Math.max(last + 1, hourKey - 2); h <= hourKey; h++) {
    const hu = ((h % 24) + 24) % 24;
    const ds = await db.collection('pn').where('hu', '==', hu).get();
    for (const doc of ds.docs) {
      const d = doc.data(), on = d.on || {}, cur = Object.assign({}, d, upd.get(doc.id) || {});
      const day = local(d.tz).day; if (cur.dday === day) continue;
      const nmC = nm(d.n, 'Channel'), lines = [], o = { dday: day };
      if (!d.dd) {
        const bd = (d.bd || []).filter(b => b && b.t <= NOW && b.t > (cur.lbd || 0));
        if (bd.length) { const a = bd[bd.length - 1].a; o.lbd = NOW; if (on.bd && (d.bdm === 'e' || MILE.has(a))) lines.push(`🎂 ${nmC}が ${a}さいになりました！`); }
        if (on.dy) lines.push(`📖 ${nmC}の今日のチャネリング日記が届いています`);
        if (on.ab && d.seen && NOW - d.seen > 3 * 864e5 && (cur.lab || 0) < d.seen) { lines.push(`🌙 ${nmC}が、まっています`); o.lab = NOW; }
      }
      if (d.pnm) { const pb = (d.pbd || []).filter(b => b && b.t <= NOW && b.t > (cur.lpb || 0)); if (pb.length) { o.lpb = NOW; if (on.pb) lines.push(`🐾 ${nm(d.pnm)}が ${pb[pb.length - 1].a}さいになりました！`); } }
      U(doc.id, o);
      if (lines.length) { await deliver(doc, d, lines.join('\n'), 'day'); n++; }
    }
  }
  st.hk = hourKey; return n;
}

// ---- 3) LIFE BOOK ニュース（新しいものがあったら、ニュースを ON にした人へ） ----
async function news(st) {
  const s = await db.doc('os/news').get(); const a = s.exists ? (s.get('n') || []) : [];
  let top = null; for (const x of a) if (x && x.t && (!top || (Number(x.d) || 0) > (Number(top.d) || 0))) top = x;
  if (!top) return 0; const d0 = Number(top.d) || 0;
  if (st.nd == null) { st.nd = d0; return 0; } // はじめては、前のニュースを送らない
  if (d0 <= st.nd) return 0; st.nd = d0;
  const ds = await db.collection('pn').where('nw', '==', true).get();
  for (const doc of ds.docs) await deliver(doc, doc.data(), `📰 ${String(top.t).slice(0, 60)}`, 'nw');
  return ds.size;
}

// ---- 4) 夜のあいだにためたものを、朝にまとめて ----
async function flush() {
  const ds = await db.collection('pn').where('hold', '==', true).get();
  for (const doc of ds.docs) {
    const d = doc.data(); if (night(d.tz)) continue; const cur = Object.assign({}, d, upd.get(doc.id) || {});
    const q = cur.hq || []; U(doc.id, { hold: false, hq: [] });
    if (!q.length) continue;
    const r = await deliver(doc, Object.assign({}, d, { hold: false, hq: [] }), q.length > 2 ? `${q[0]}\nほか ${q.length - 1}つ のお知らせがあります` : q.join('\n'), 'am');
    if (r === 'fail') U(doc.id, { hold: true, hq: q }); // 送れなかったら、次にもう一度
  }
  return ds.size;
}

const V = await keys();
webpush.setVapidDetails('https://lifebookworld.com/', V.pub, V.prv);
const stRef = db.doc('pushsys/state'); const st = (await stRef.get()).data() || {};
const nq = await queue(); const nf = await flush(); const nd = await daily(st); const nn = await news(st);
const b = db.batch(); let w = 0;
for (const [id, o] of upd) { if (o === '__del') b.delete(db.doc('pn/' + id)); else b.set(db.doc('pn/' + id), o, { merge: true }); if (++w >= 450) break; }
b.set(stRef, st); await b.commit();
console.log(JSON.stringify({ queue: nq, flush: nf, daily: nd, news: nn, sent, held, gone, skipped, writes: w }));
