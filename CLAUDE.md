# LIFE BOOK（lifebookworld）作業メモ

- main が本番（GitHub Pages ＋ Cloudflare Pages）。公開はMITSUさんの許可をとってから。
- 版番号は version.json・play.html と index.html の meta・LB_VER（js/lb-01）・`?v=` を同じにする。
- play.html を直す時は `python3 tools/lbsplit.py join` → 直す → `python3 tools/lbsplit.py split`。

## 友だちの紹介リンクと「iPhone のアイコン／Safari」（v178.264、2026-12-09 MITSUさん「友だちと繋がれない・名前が戻る」）

- iPhone では、ホーム画面のアイコンの LIFE BOOK と Safari の LIFE BOOK は保存場所が別＝別の人（呼び名・友だち・人生がちがう）。紹介のリンクは、LINE から押すといつも Safari で開く。
- そのため、iPhone の Safari で、もう人生がある人（またはアイコンを作った人）が紹介のリンクを開いた時は、すぐには受け取らず「どちらの LIFE BOOK で受け取りますか？」を先に出す（play.html の `frPickJs`・`frPickUIJs`）。
  - ［🏠 いつもは ホーム画面のアイコンから使っている］→ リンクをコピーし、アイコンで「友だちに紹介」→［📋 コピーしたリンクを貼りつける］の手順を出す。
  - ［🌐 この Safari で使っている］→ ここで受け取る。次からは聞かない（localStorage `lb.frHere`）。
  - 聞かない人：初めての人（人生もアイコンもない）・マイページにログインしている人・アイコンから開いた人・Android・パソコン・LINE の中のブラウザ。
- 紹介の窓には iPhone の時だけ「いま開いているのは（ホーム画面のアイコン／iPhone の Safari）の LIFE BOOK です」を出す。
- 自動テスト：`tools/test_frpick.js`（iPhone Safari・iPhone 初めて・アイコン・Android・パソコン）。公開前に必ず通す。
