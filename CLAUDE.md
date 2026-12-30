# MATTPLO（-マップロ-）開発の引継ぎメモ

漫画・小説・台本のテキストプロットを書く、1ページで動くWebアプリです。サーバーはありません。
- 公開先：GitHub Pages `https://hisamatsu150ml.github.io/MATTPLO/`（main / root）
- プレビュー：claude.ai アーティファクト slug `52ee6319-3d08-4381-b470-d454d21bd0ab`（https://claude.ai/artifact/BExi5ugULqL7DXZpabHpEW）

## 開発ルール（オーナーの指示・厳守）
- 挨拶・前置き・励まし・まとめの解説は不要です。解説は箇条書きで最小限（3行以内）にします。
- 開発中はアーティファクト（プレビュー）だけで進めます。「GitHub用に書き出して」と言われるまで、GitHubには反映しません。
- GitHub書き出しの指示が出たら、解説なしでファイル名とコードブロックだけを出します（このスレッドでは直接 push する運用になりました）。
- 書き出し後の微調整では、変更したファイル・箇所だけを出します。
- 不明点があれば、推測で長文を書かず、先に短く質問します。
- 見た目の変更は、スクショで確認してから報告します。案出しは画像で数案を出し、オーナーが選ぶまで反映しません。

## ファイル構成（このリポジトリが正本）
- `index.html`：外枠。OGP・アイコン・manifest のメタ情報があります。
- `css/style.css`：全スタイル。テーマは `:root[data-c=...]` で切り替えます。
- `js/app.js`：アプリ本体。描画・保存・書き出し・Google同期をすべて含みます。
- `js/config.js`：`window.MATTPLO_CLIENT_ID`（Google OAuth クライアントID。設定済みです）
- `fonts/mppunc.woff2`：…‥―—─ 用の小さなフォントです（丸ゴシックで中央に揃えるため）。
- `img/`：アイコン（開いた本の絵）と `ogp.png`（SNS表示用、1200×630）
- `privacy.html` / `terms.html`：プライバシーポリシーと利用規約。Google の同意画面からリンクしています。
- `tools/build_preview.py`：分割ファイルからアーティファクト用の1ファイルHTMLを作ります。
- デザイン素材（PDF見本、テーマ案、宣伝画像など）は `/mnt/project-files/mattplo/design/` にあります。

### GitHubに上げるとき
- `index.html` の `css/style.css?v=...`・`js/config.js?v=...`・`js/app.js?v=...` の版番号を毎回上げます（ブラウザのキャッシュ対策）。
- `UPDATE` の日付と内容を更新します。

### プレビュー（アーティファクト）の更新手順
1. `python3 tools/build_preview.py` を実行すると、`/mnt/project-files/mattplo/index.html` を生成します。
   - クライアントIDは null になり、Google同期はプレビューでは無効になります。
2. `publish_files` で `[{"as":"index.html","path":"/mnt/project-files/mattplo/index.html"}]` を、slug と最新の base_version を指定して公開します。
- 文字 U+FFFD がファイルに入ると、公開が拒否されます。必要なときは `String.fromCharCode(0xFFFD)` を使います。
- `downloads` capability 宣言済み。保存は `DLS.save`、無いときは blob にフォールバックします。

## データ構造
- localStorage のキー：`mattplo-v1`（本体 D）、`-theme`、`-cut`、`-gd`（同期状態）、`-gbub`（未ログインのお知らせ。'never' か時刻）、`-bk`、`-bksnooze`、`-since`
- `D = {works:[...], profile:{name,pdfFont,pdfCols,ne:{novel:{enc,dir,size},script:{...}}}, del:{id:time}}`
- work：`{id,title,label,genres,free,color,pat,unit,mode:'manga'|'novel'|'script',nv:{vert,font:'M'|'G'|'R'},sv:{vert,font},ent,eps:[...],upd,sample?}`
- episode：`{id,sub,kaki,ara,done,dp,dc,nv:string,sc:[{k:'h'|'a'|'d'|'b',n,t,c}],pages:[{t,c,s,pid,sp}]}`
- `norm()` が欠けた項目を埋めます。`sample` 付きの作品は同期しません。

## 主な仕様
- 漫画：Enterを2回押すとページを区切り、ノンブルを自動でふります。ほかに、見開き、ピック（★）率、話ごとの小計（5話・6話・自由入力）、Enter区切りの ON/OFF があります。
- かきおろし・あらすじの話は、番号を飛ばします（`unn(e)`）。
- 小計の区切り：5話・6話・自由（`w.unit`）、巻ごと（`w.vm`＋`w.vols`＝各巻の最後の話数、`volSet`）、集計しない（`w.ns`）。
- 作業済み（`e.done`）：小計バー右端の「第〇話～第〇話を作業済みにする」（`doneSet`、全角数字OK）。グレー表紙になり、次の話を自動追加。タップでページ数（`dp`、漫画）・文字数（`dc`、小説・台本）を入れると小計と合計に入ります（`donePg`）。解除もこの画面から。範囲内に中身のある話があれば消さずに、作業済みの空の話を前に差し込んで繰り下げます。
- 作品フォルダで表紙をドラッグ（タッチは長押し400ms）すると `w.eps` の順番を変えます（`FD`/`fdEnd`、元に戻すあり）。話数・書き出しは並び順から毎回計算します。
- 話の分割・結合：漫画は下のバー、小説・台本は文字数の行の右端に「ここから次の話」（`splitEp`）、第2話以降に「前の話と結合」（`mergeEp`）。`epSnap`/`epUndo` で元に戻せます。
- 作品の種類を切り替えると、切り替え先が空の話へ元のモードの本文を自動で取り込みます（`saveSet`、`getT`/`setT`）。
- 作品の複製（`dupWork`、2回押しで実行）：IDを振り直した別作品として本棚に追加します。
- 本棚の検索は種類（`F.mode`）でも絞れ、キーワード「漫画」「小説」「台本」でもヒットします。
- サンプル：漫画・小説版・台本版の3冊×5話（`seed`、`SMPV`）。古い版のサンプルは起動時に置き換えます。
- 使い方「？」：漫画の書く画面 `helpHtml`、小説・台本・本棚 `HELP.novel/script/shelf`、作品フォルダ `fhelpHtml`。図は画像を使わず HTML/CSS（`hsec`/`hfl`/`pill`/`eTile`）で描きます。
- 小説モード：縦書き・横書きと3種類のフォント（M=BIZ UDP明朝、G=Noto Sans JP、R=Zen丸ゴシック）、ルビ（`漢字《かんじ》`。「｜」は使いません。旧データの｜は `rbClean` で外します）があります。自動修正は `lnFix`/`nvFix`/`nvNorm` です。
  - ダッシュと三点リーダーは2つ以上にそろえます。
  - 段落の頭に全角スペースを入れます（かぎかっこの行は除きます）。
  - 縦書きでは、1桁の数字は全角、2桁以上は半角にします。
- 台本モード：柱・ト書き・セリフ・幕間のブロックで書きます（`scParse`/`scAuto`）。「」『』は自動でセリフに分けます。縦書きでも編集できます。
- 書き出し：PDF（印刷ダイアログ経由）とテキスト（UTF-8 / Shift-JIS）です。
  - 縦書きは A4 横、横書きと漫画は A4 縦です。
  - PDF はテーマ色を反映せず、標準色に固定しています（`#print` で変数を固定）。
  - 小説・台本の書き出し設定は全体共通です（アカウント画面と作品フォルダが連動しています）。
- テーマ：シャーロット(pop) / ソフィア(night) / グレイス(mono) / ナタリー(retro) / オリビア(khaki) / ロウゴ(rogo、常に最後)。`THEMES` 配列で管理しています。
- アップデート情報：`UPDATE={date,items}` がページ下部の「Updated on YYYY.MM.DD 🧸」のフキダシに出ます。GitHub に上げるたびに日付と内容を更新します。

## Google同期（Googleドライブの appDataFolder）
- ログインは任意です。未ログインでも全機能を使え、データはその端末にだけ保存されます。
- スコープは `drive.appdata openid email profile` です。ファイルは `w_<id>.json` と `meta.json` で、`appProperties.upd` に更新時刻を入れます。
- `pull()` は新しいものだけを取ってきます。衝突したときは、端末側の版を「（この端末の版）」として複製を残します。削除は `D.del` に記録します。
- `pushNow()` はハッシュが変わった作品だけを送ります。送るタイミングは、入力が止まって30秒後、画面を隠したとき、pagehide のときです。
- 「ログインしたままにする」（`st.keep`）がONなら、アクセストークン（有効1時間）を localStorage の `-tk` に一時保存し、開き直してもGoogleの小窓を出しません。期限が切れていたら、最初のタップで無音で再取得します（`armReauth`、pointerdown のみ）。ログアウトや401のときは `-tk` を消します。
- 状態のお知らせ（`bub()`）：アイコンからフキダシを出し、アイコンに「!」マークを付けます。
  - guest：未ログイン。［Googleでログイン］［ログインせず使う］［バックアップ］を出します。×で閉じると24時間出ません。「ログインせず使う」を選ぶとフキダシは出さず、「!」だけ残します。
  - off：再ログインに失敗した状態です。［再接続する］を出します。
  - err：通信やGoogleの障害です。90秒ごとと、online イベントのときに自動で再試行します。
- Google Cloud 側の状態：プロジェクト作成済み、Drive API 有効、ブランディング設定済み、クライアントID設定済みです。「アプリを公開（本番）」と実機でのログイン確認は、オーナー側で進めています。

## テスト方法（前回のやり方）
- ヘッドレス Chrome を CDP で操作して、スクショ・PDF・動作を確認しました。
  - `route();gdInit();` を `window.__E=x=>eval(x);route();gdInit();` に置き換えると、内部の関数を呼べます。
- 同期は、`google.accounts.oauth2` と `fetch`（googleapis.com）をモックして、sessionStorage を Drive の代わりにして確認しました。
- 構文チェックは `node --check js/app.js` です。
- 見た目の変更は、全6テーマ × 本棚・フォルダ・漫画・小説・台本・アカウントで確認します。

## 未対応・保留
- オーナーの以前の発言「また、小説・台本のモードでの」が途中で切れたままです。続きは未回答です。
