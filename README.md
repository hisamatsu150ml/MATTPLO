# MATTPLO（-マップロ-）

漫画・小説・台本のテキストプロットを書くアプリです。

## 公開（GitHub Pages）
1. Settings → Pages → Source を「Deploy from a branch」にします。
2. Branch を `main` / `(root)` にして Save します。
3. 数分後に `https://hisamatsu150ml.github.io/MATTPLO/` で開けます。

## Googleログイン（Googleドライブ同期）の設定
1. https://console.cloud.google.com/ でプロジェクトを作成します。
2. 「APIとサービス → ライブラリ」で **Google Drive API** を有効にします。
3. 「OAuth同意画面」を設定します。
   - ユーザーの種類：外部
   - スコープ：`.../auth/drive.appdata`、`openid`、`email`、`profile`
   - 公開ステータス：「本番環境」に公開
4. 「認証情報 → 認証情報を作成 → OAuth クライアントID」を開きます。
   - 種類：ウェブアプリケーション
   - 承認済みの JavaScript 生成元：`https://hisamatsu150ml.github.io`
5. 表示されたクライアントIDを `js/config.js` の `window.MATTPLO_CLIENT_ID` に入れます。

## ファイル構成
- `index.html`
- `css/style.css`
- `js/config.js`（GoogleクライアントID）
- `js/app.js`
- `fonts/mppunc.woff2`（三点リーダー・ダッシュ用の小さなフォント）
