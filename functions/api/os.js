// LIFE BOOK：Cloudflare の小さなサーバー（v178.288「まとめ便」）
// ・お知らせ（os/news）・Over Soul Message（os/board）・みんなの街（os/parade）を、Firestore から1回でまとめて読み、
//   Cloudflare に2分だけ ためておく。たくさんの人が開いても、Firestore を読むのは 場所ごとに2分に1回だけ。
// ・ゲームは Firebase につながるのを待たずに、ここから すぐ読める。ここが止まっても、ゲームは今までどおり Firestore から読む。
// ・読むのは、もともと だれでも読める3つだけ（鍵は使わない。下の apiKey はウェブに公開している値）。
const P = 'https://firestore.googleapis.com/v1/projects/lifebook-dcae9/databases/(default)/documents/os/';
const KEY = 'AIzaSyAIRsa8yqxJAQymZYMShzFxGCjOhidhMTs';
const DOCS = { news: 'news', board: 'board', parade: 'parade' };
const KEEP = 120; // 秒

// Firestore の形（{stringValue:..}）を、ふつうの形に もどす
function val(v) {
  if (!v || typeof v !== 'object') return null;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('timestampValue' in v) return v.timestampValue;
  if ('nullValue' in v) return null;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(val);
  if ('mapValue' in v) return obj(v.mapValue.fields);
  return null;
}
function obj(f) { const o = {}; for (const k in (f || {})) o[k] = val(f[k]); return o; }

async function readDoc(name, base) {
  const r = await fetch((base || P) + name + '?key=' + KEY, { cf: { cacheTtl: 0 } });
  if (r.status === 404) return {};            // まだ無い時は、空
  if (!r.ok) throw new Error('fs ' + name + ' ' + r.status);
  const j = await r.json();
  return obj(j.fields);
}

export async function onRequestGet(ctx) {
  const url = new URL(ctx.request.url);
  const want = (url.searchParams.get('k') || 'news,board').split(',').filter(k => DOCS[k]).sort();
  if (!want.length) return new Response('{}', { status: 400, headers: { 'content-type': 'application/json' } });
  const cacheKey = new Request(url.origin + '/api/os?k=' + want.join(','));
  const cache = caches.default;
  let hit = await cache.match(cacheKey);
  if (hit) return hit;
  let body;
  try {
    const base = ctx.env && ctx.env.LB_FS_BASE; // ためし用（ふだんは使わない）
    const got = await Promise.all(want.map(k => readDoc(DOCS[k], base)));
    body = { at: Date.now() }; want.forEach((k, i) => { body[k] = got[i]; });
  } catch (e) {
    return new Response(JSON.stringify({ err: String(e && e.message || e) }), { status: 502, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
  }
  const res = new Response(JSON.stringify(body), { headers: {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'public, max-age=60, s-maxage=' + KEEP,
  } });
  ctx.waitUntil(cache.put(cacheKey, res.clone()));
  return res;
}
