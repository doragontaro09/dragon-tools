# 🐉 Dragon Tools

ゲーム・仕事・生活で使える便利ツールサイト。  
広告収益（AdSense + アフィリエイト）で月10万円を目指す静的サイトプロジェクト。

---

## 📁 ディレクトリ構成

```
dragon-tools/
├─ index.html                       # トップページ
├─ 404.html                         # 404ページ
├─ sitemap.xml                      # サイトマップ
├─ robots.txt                       # クローラー設定
├─ ads.txt                          # AdSense認証ファイル
├─ games/index.html                 # ゲームカテゴリ
├─ excel-tools/index.html           # Excelツールカテゴリ
├─ supermarket/index.html           # スーパー業務カテゴリ
├─ life/index.html                  # 生活カテゴリ
├─ ai/index.html                    # AIカテゴリ
├─ tools/
│  ├─ gross-profit-calculator/      # 粗利率計算ツール
│  ├─ age-calculator/               # 年齢計算ツール
│  └─ pop-generator/                # 青果POPジェネレーター
├─ articles/
│  └─ adsense-review-checklist/     # AdSense審査記事
├─ rankings/
│  └─ sfc-rpg-ranking/              # SFC RPGランキング
├─ about/                           # サイト情報
├─ privacy/                         # プライバシーポリシー
├─ contact/                         # お問い合わせ
├─ assets/
│  ├─ css/
│  │  ├─ variables.css              # デザイントークン
│  │  ├─ reset.css                  # リセット
│  │  ├─ base.css                   # 基本スタイル
│  │  ├─ layout.css                 # ヘッダー・フッター・レイアウト
│  │  ├─ components.css             # カード・広告枠・フィルター等
│  │  └─ pages.css                  # ページ固有スタイル
│  └─ js/
│     ├─ app.js                     # メインユーティリティ
│     ├─ analytics.js               # GA4イベント定義
│     ├─ ads.js                     # AdSense管理
│     ├─ search.js                  # 内部検索
│     ├─ favorites.js               # お気に入り・所持状態管理
│     └─ tool-modules/
│        ├─ gross-profit.js         # 粗利計算ロジック
│        ├─ age.js                  # 年齢計算ロジック
│        └─ pop-generator.js        # POP生成ロジック
└─ data/
   ├─ site.json                     # サイト共通設定
   ├─ categories.json               # カテゴリ定義
   ├─ tools/index.json              # ツール一覧
   ├─ articles/index.json           # 記事一覧
   ├─ rankings/sfc-rpg-ranking.json # ランキングデータ
   └─ games/sfc.json                # SFCゲームデータ
```

---

## 🚀 デプロイ手順

### 1. GitHubリポジトリ作成

```bash
git init
git add .
git commit -m "feat: initial Dragon Tools setup"
git remote add origin https://github.com/YOUR_USERNAME/dragon-tools.git
git push -u origin main
```

### 2. Cloudflare Pages設定

1. [Cloudflare Dashboard](https://dash.cloudflare.com) にログイン
2. **Workers & Pages** → **Create** → **Pages** → **Connect to Git**
3. GitHubリポジトリを選択
4. ビルド設定:
   - Framework preset: `None`
   - Build command: （空欄）
   - Build output directory: `/` （ルート）
5. **Save and Deploy**

### 3. カスタムドメイン設定（任意）

Cloudflare Pages のダッシュボードから **Custom domains** → ドメインを追加。  
Apex ドメインは Cloudflare の nameserver 設定が必要です。

### 4. GitHub Actions 自動デプロイ設定

`.github/workflows/deploy.yml` が含まれています。  
GitHub の **Settings > Secrets** に以下を追加：
- `CLOUDFLARE_API_TOKEN`: Cloudflare API トークン
- `CLOUDFLARE_ACCOUNT_ID`: Cloudflare アカウントID

---

## 📊 Google Analytics 4 設定手順

### 1. GA4タグを各ページのheadに追加

```html
<!-- GA4 計測タグ (G-XXXXXXXXXX を自分のIDに変更) -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-XXXXXXXXXX"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'G-XXXXXXXXXX');
</script>
```

### 2. カスタムイベントの確認

以下のイベントが `analytics.js` で定義済みです：

| イベント名 | 発火タイミング |
|---|---|
| `tool_submit` | ツールの計算ボタン押下 |
| `tool_result_view` | 計算結果表示 |
| `ranking_click` | ランキングカードクリック |
| `related_tool_click` | 関連ツールクリック |
| `affiliate_click` | アフィリエイトリンククリック |
| `favorite_toggle` | お気に入り・所持状態切替 |
| `checklist_export` | CSVエクスポート |
| `search_internal` | 内部検索実行 |

### 3. Search Console 設定

1. [Google Search Console](https://search.google.com/search-console) にアクセス
2. **URLプレフィックス**でドメインを登録
3. `sitemap.xml` を送信: **サイトマップ** → `https://your-domain.com/sitemap.xml`

---

## 💰 AdSense 実装手順

### 1. AdSenseに申請

1. [Google AdSense](https://www.google.com/adsense/) にアクセス
2. サイトURLを登録して申請
3. 審査前チェックリスト: `/articles/adsense-review-checklist/` を参照

### 2. パブリッシャーIDを設定

`assets/js/ads.js` を開き、以下を書き換える：

```javascript
// 変更前
publisherId: 'ca-pub-XXXXXXXXXX',

// 変更後 (自分のIDに変更)
publisherId: 'ca-pub-1234567890123456',
```

### 3. ads.txt を更新

`ads.txt` のコメントを外して実際のIDを記入：

```
google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0
```

### 4. Auto Ads スクリプトをheadに追加

各HTMLページのhead内の以下コメントを有効化：

```html
<!-- 変更前 (コメントアウト) -->
<!-- <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-XXXXXXXXXX" crossorigin="anonymous"></script> -->

<!-- 変更後 (コメント解除 + IDを書き換え) -->
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1234567890123456" crossorigin="anonymous"></script>
```

### 5. 広告スロットIDを設定

`ads.js` の slots オブジェクトに各広告ユニットのスロットIDを設定：

```javascript
slots: {
  topBanner:      '1234567890',
  midContent:     '0987654321',
  bottomBanner:   '1357924680',
  sidebarDesktop: '2468013579',
},
```

---

## ➕ ツールの追加方法

### 1. data/tools/index.json にエントリを追加

```json
{
  "slug": "new-tool-name",
  "category": "excel-tools",
  "title": "新しいツール",
  "excerpt": "ツールの説明文",
  "tags": ["タグ1", "タグ2"],
  "updatedAt": "2026-07-01",
  "relatedArticles": []
}
```

### 2. tools/new-tool-name/index.html を作成

既存のツールページ（例: `tools/gross-profit-calculator/index.html`）をコピーして編集。

### 3. sitemap.xml にURLを追加

```xml
<url>
  <loc>https://example.com/tools/new-tool-name/</loc>
  <lastmod>2026-07-01</lastmod>
  <changefreq>monthly</changefreq>
  <priority>0.8</priority>
</url>
```

---

## ✅ セルフテスト項目

### 表示確認
- [ ] モバイル（375px）でレイアウト崩れなし
- [ ] タブレット（768px）で2カラム表示
- [ ] デスクトップ（1024px+）でサイドバー表示

### 機能確認
- [ ] ハンバーガーメニューの開閉
- [ ] 検索オーバーレイの開閉（ヘッダーの虫眼鏡アイコン）
- [ ] 粗利計算ツール: 売価/原価入力 → 計算結果表示
- [ ] 年齢計算ツール: 生年月日入力 → 各結果表示
- [ ] POP生成ツール: 商品情報入力 → プレビュー更新

### SEO確認
- [ ] 各ページのtitle, description が固有か
- [ ] JSON-LD 構造化データが出力されているか（ブラウザ開発者ツールで確認）
- [ ] パンくずが正しく表示されているか

### GA4確認
- [ ] ブラウザコンソールで `dataLayer` に `tool_submit` イベントが入っているか

### AdSense確認
- [ ] 広告プレースホルダーが正しい位置に表示されているか
- [ ] ボタン直下に広告がないか（誤クリック防止）

### エラーハンドリング
- [ ] JSONファイルを削除した状態でもページがクラッシュしないか
- [ ] 存在しないURLで404ページが表示されるか

---

## 📅 今後の拡張候補

### 第二次納品（予定）
- SFCチェッカー本体（全1447タイトル）
- PS1チェッカー
- 記事: スーファミコンプリートガイド
- ゲームデータ検索・フィルタ強化

### 第三次納品以降
- Cloudflare Pages Functions によるフォーム送信
- アフィリエイトリンク自動挿入
- PWA対応（オフライン利用）
- より多くのExcel・生活計算ツール追加

---

## 📝 コミットメッセージ規約

```
feat: 新機能追加
fix: バグ修正
refactor: リファクタリング
style: CSS・デザイン変更
docs: ドキュメント更新
chore: ビルド・設定変更
```

---

*Dragon Tools — Built with ❤️ using HTML/CSS/Vanilla JS*
