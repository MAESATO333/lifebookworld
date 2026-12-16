"""もしも診断（moshimo/）用の軽いデータを data/lbdata-*.js の WSTAT から作る。
使い方: python3 tools/moshimo_data.py  → moshimo/ms-data.js"""
import re, json, glob
src = sorted(glob.glob('data/lbdata-*.js'))[-1]
s = open(src, encoding='utf-8').read()
m = re.search(r'const WSTAT=JSON.parse\("(.*?)"\);', s, re.S)
w = json.loads(json.loads('"' + m.group(1) + '"'))
K = ['lexm', 'lexf', 'tfr', 'mar', 'schm', 'schf', 'ag', 'ind', 'svc', 'urb', 'cell', 'net']
out = {}
for cid, c in w.items():
    o = {'n': c['n'], 'c': c.get('city') or [], 'i': c.get('inc', ''), 'r': c.get('r6', '')}
    for k in K:
        v = c.get(k)
        if v: o[k] = [round(x) if k in ('ag', 'ind', 'svc', 'urb', 'cell', 'net') else round(x, 1) for x in v]
    out[cid] = o
js = ('/* もしも診断のデータ（' + src + ' の WSTAT から tools/moshimo_data.py で作成。1950〜2035年、5年ごと）\n'
      '   出典：Gapminder／国連・世界銀行・各国政府統計をもとに編集（LIFE BOOK 本体と同じ） */\n'
      'window.MS_W=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
open('moshimo/ms-data.js', 'w', encoding='utf-8').write(js)
print(len(out), len(js.encode()))
