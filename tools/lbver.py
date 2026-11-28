#!/usr/bin/env python3
# LIFE BOOK：公開のたびに「版の番号」を、全部の場所でいっしょに上げる（v178.208、MITSUさん 2026-11-28
# 「毎回、公式ラインから入る方向けにも、修正は、その時から同期して下さい！」）。
#  公式LINE などから初めて来た人の端末は、ホーム画面アプリ（sw.js）の仕組みがまだ入っていないので、
#  サーバーの「10分間は前に読んだものを使ってよい」に従って、古い版を見てしまうことがある。
#  そこで、ページ・プログラム・version.json・小さなプログラム（季節・宇宙人・Gateway の動く街）の番号を
#  全部そろえて変える → 名前が変わるので、どの端末でも、その時から新しい版になる。
# 使い方（lifebookworld のクローンの中で、patch がすんだあと・commit の前に）:
#   python3 tools/lbver.py next        … 今の番号の最後を1つ上げる（v178.210 → v178.211）
#   python3 tools/lbver.py v178.212    … 番号を指定する
#   python3 tools/lbver.py check       … 番号がそろっているかを見るだけ
import os, re, sys, json, subprocess
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = lambda *a: os.path.join(ROOT, *a)
def rd(p): return open(p, encoding='utf-8', newline='').read()
def wr(p, s): open(p, 'w', encoding='utf-8', newline='').write(s)
META = re.compile(r'(<meta name="lifebook-version" content=")(v[\d.]+)(">)')
# 名前が変わらない小さなプログラム：?v= に版の番号を入れる
SUB = re.compile(r'(<script src="(?:alien/alien|season/season|parade/gwmovie)\.js)(?:\?v=[^"]*)?(")')
def cur():
    return META.search(rd(P('play.html'))).group(2)
def nums():
    out = {'version.json': json.loads(rd(P('version.json'))).get('v')}
    for f in ('play.html', 'index.html'):
        s = rd(P(f)); m = META.search(s); out[f + ' meta'] = m.group(2) if m else None
        for t in re.finditer(r'<script src="(?:alien|season|parade)/(alien|season|gwmovie)\.js(?:\?v=([^"]*))?"', s):
            out[f + ' ' + t.group(1) + '.js'] = t.group(2)
    lb = ''.join(rd(os.path.join(P('js'), f)) for f in sorted(os.listdir(P('js'))) if f.startswith('lb-01-')) or rd(P('play.html'))
    m = re.search(r"var LB_VER='(v[\d.]+)'", lb); out['LB_VER'] = m.group(1) if m else None
    return out
def check():
    n = nums(); vals = set(n.values())
    for k, v in n.items(): print('  %-28s %s' % (k, v))
    ok = len(vals) == 1 and None not in vals
    print('OK：全部そろっています' if ok else 'ちがう番号があります'); return ok
def setv(v):
    sp = [sys.executable, P('tools', 'lbsplit.py')]
    subprocess.check_call(sp + ['join'])
    for f in ('play.html', 'index.html'):
        s = rd(P(f)); s, k = META.subn(r'\g<1>' + v + r'\g<3>', s)
        if not k: sys.exit(f + '：<meta name="lifebook-version"> がありません')
        s = SUB.sub(r'\g<1>?v=' + v + r'\g<2>', s)
        if f == 'play.html':
            s, k = re.subn(r"var LB_VER='v[\d.]+'", "var LB_VER='" + v + "'", s)
            if k != 1: sys.exit("play.html：var LB_VER がありません")
        wr(P(f), s)
    wr(P('version.json'), json.dumps({'v': v}))
    subprocess.check_call(sp + ['split']); subprocess.check_call(sp + ['check'])
    return check()
if __name__ == '__main__':
    a = sys.argv[1] if len(sys.argv) > 1 else 'check'
    if a == 'check': sys.exit(0 if check() else 1)
    if a == 'next':
        x = cur().split('.'); x[-1] = str(int(x[-1]) + 1); a = '.'.join(x)
    if not re.fullmatch(r'v\d+(\.\d+)*', a): sys.exit('番号は v178.208 の形で')
    print('番号を', cur(), '→', a); sys.exit(0 if setv(a) else 1)
