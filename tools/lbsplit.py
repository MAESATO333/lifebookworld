#!/usr/bin/env python3
# LIFE BOOK：play.html の大きなプログラムを、名前に中身の番号が入った別ファイル（js/lb-NN-<hash>.js）に分ける（v178.177 速さ）。
#  ・スマホは js/lb-*.js を端末に保存して使う（sw.js が cache-first）。中身が変わると名前も変わるので、新しい版はすぐ届く。
#  ・別ファイルにすると、ブラウザがプログラムの「下ごしらえ」（コードキャッシュ）を覚えるので、2回目から開くのが速い。
# 使い方（lifebookworld のクローンの中で）:
#   python3 tools/lbsplit.py join    … 分けたプログラムを play.html に戻す（今までの patch.py は、この状態の play.html を直す）
#   python3 tools/lbsplit.py split   … 公開の前に、もう一度分ける（何度やっても同じ結果）
#   python3 tools/lbsplit.py check   … 分かれているか・ファイルがそろっているかを見る
# 分け忘れても、play.html はそのまま動きます（遅いだけ）。戻し忘れて patch すると、文字が見つからず patch が止まります。
import os, re, sys, hashlib, glob
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PLAY = os.path.join(ROOT, 'play.html'); JS = os.path.join(ROOT, 'js')
MIN = 15000  # これより大きい <script>（src なし）だけ分ける
TAG = re.compile(r'<script src="js/(lb-(\d\d)-[0-9a-f]{10}\.js)" charset="utf-8" data-lbsplit="\2"></script>')
def rd(p): return open(p, encoding='utf-8', newline='').read()
def wr(p, s): open(p, 'w', encoding='utf-8', newline='').write(s)
def join():
    s = rd(PLAY); n = 0
    def rep(m):
        nonlocal n; n += 1
        return '<script>' + rd(os.path.join(JS, m.group(1))) + '</script>'
    s = TAG.sub(rep, s); wr(PLAY, s); print('join:', n, 'files → play.html')
def split():
    join()
    s = rd(PLAY); out = []; pos = 0; n = 0; keep = set()
    for m in re.finditer(r'<script>(.*?)</script>', s, re.S):
        body = m.group(1)
        if len(body.encode('utf-8')) < MIN: continue
        n += 1; h = hashlib.sha1(body.encode('utf-8')).hexdigest()[:10]
        name = 'lb-%02d-%s.js' % (n, h); keep.add(name)
        os.makedirs(JS, exist_ok=True); wr(os.path.join(JS, name), body)
        out.append(s[pos:m.start()]); out.append('<script src="js/%s" charset="utf-8" data-lbsplit="%02d"></script>' % (name, n)); pos = m.end()
    out.append(s[pos:]); wr(PLAY, ''.join(out))
    for f in glob.glob(os.path.join(JS, 'lb-[0-9][0-9]-*.js')):
        if os.path.basename(f) not in keep: os.remove(f)
    print('split:', n, 'files', sorted(keep))
def check():
    s = rd(PLAY); names = [m.group(1) for m in TAG.finditer(s)]
    miss = [x for x in names if not os.path.exists(os.path.join(JS, x))]
    big = [len(b) for b in re.findall(r'<script>(.*?)</script>', s, re.S) if len(b.encode('utf-8')) >= MIN]
    print('split files:', len(names), 'missing:', miss, 'big inline left:', len(big), 'play.html KB:', len(s.encode('utf-8')) // 1024)
    return not miss
if __name__ == '__main__':
    c = sys.argv[1] if len(sys.argv) > 1 else 'check'
    {'join': join, 'split': split, 'check': check}[c]()
