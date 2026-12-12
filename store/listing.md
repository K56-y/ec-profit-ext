# Chrome ウェブストア 申請原稿（v1.0.0）

デベロッパーダッシュボードの各欄にそのままコピー＆ペーストできるようにまとめています。
`[ ]` で囲んだ箇所は提出前に埋めてください。

---

## 0. 提出前チェックリスト

- [ ] `npm test && npm run zip` を実行 → `release/ec-profit-ext-v1.0.0.zip` をアップロード
- [ ] `docs/privacy-policy.html` を公開URL（GitHub Pages 等）にホストする
- [ ] ストア掲載情報に下記のテキストを貼り付け、`store/screenshot-1.png`・`store/screenshot-2.png` をアップロード
- [ ] プロモーション タイル（小）に `store/promo-small-440x280.png` をアップロード
- [ ] 「プライバシーへの取り組み」タブで、単一目的・権限の理由・データ使用を下記のとおり入力
- [ ] 配布：公開 / 全地域（または日本のみ）/ 無料

---

## 1. ストア掲載情報（Store listing）

### 拡張機能名（manifest の `name` から自動入力）

```
フリマ利益計算＆相場リサーチ｜メルカリ・ヤフオク・Amazon対応
```

### 概要（Summary・132文字以内／manifest の `description` から自動入力）

```
メルカリ・ヤフオク・Amazonの商品ページで手数料・送料込みの利益、利益率、ROIを自動計算。売り切れ相場をワンクリックで横断検索し、リサーチ結果はCSV出力。データは端末内のみに保存。
```

### 詳細な説明（Description）

```
メルカリ・ヤフオク・Amazon.co.jp の商品ページを開くだけで、画面右下に「利益計算＆相場リサーチ」パネルが表示されます。
せどり・転売・フリマ出品の価格リサーチや仕入れ判断を、ページを行き来せずにその場で完結できます。

■ こんな方におすすめ
・メルカリやヤフオクで出品・転売をしていて、利益計算を毎回電卓でしている
・仕入れ前に「売り切れ相場」「落札相場」をすばやく確認したい
・Amazon や楽天の価格と比較してから仕入れたい
・リサーチ結果をExcelやGoogleスプレッドシートで管理したい

■ 主な機能
【1】利益・利益率・ROI を自動計算
・商品名と販売価格をページから自動取得（取得できない場合は手入力も可能）
・仕入れ値を入れるだけで、販売手数料・送料・梱包費を差し引いた純利益、利益率、ROI を即表示
・黒字は緑、赤字は赤で色分けして一目で判断
・販売手数料プリセット：メルカリ 10%／ヤフオク 10%／ヤフオク LYPプレミアム 8.8%／Amazon（手数料率を自由入力）／カスタム
・送料プリセット：ネコポス 210円／ゆうパケットポストmini 180円／宅急便コンパクト 520円／宅急便60サイズ 750円／カスタム

【2】相場をワンクリックで横断検索
商品名から【美品】【送料無料】などの装飾を自動で取り除き、以下を新しいタブで検索します。
・メルカリの売り切れ（SOLD）相場
・ヤフオクの落札相場
・Amazon.co.jp
・楽天市場
・Google ショッピング

【3】リサーチリストに保存・CSV出力
・気になった商品をワンクリックで保存（商品名・サイト・販売価格・仕入れ値・送料・利益・利益率・URL・メモ）
・ツールバーのアイコンから保存一覧と合計見込み利益を確認
・CSVダウンロード（Excelで文字化けしないBOM付きUTF-8）
・TSVコピー（Googleスプレッドシートにそのまま貼り付け）
・手数料・送料・梱包費のデフォルト値を設定可能

【4】サイト表示を邪魔しない設計
・パネルは最小化すると利益額だけの小さなボタンになります
・メルカリの画面遷移（商品の切り替え）にも自動で追従します

■ プライバシー・安全性
・外部サーバーへのデータ送信は一切ありません。保存データはお使いのブラウザ内にのみ保存されます
・アクセス解析・トラッキング・広告はありません
・必要な権限は「ストレージ」と、対応3サイト（メルカリ・ヤフオク・Amazon.co.jp）での動作のみです
・アカウント登録・ログイン不要、すぐに使えます

■ 使い方
1. 拡張機能を追加する
2. メルカリ・ヤフオク・Amazon.co.jp の商品ページを開く
3. 右下のパネルに仕入れ値を入力 → 利益を確認
4. 相場ボタンで売り切れ相場・落札相場をチェック
5. 「リサーチリストに保存」→ ツールバーのアイコンからCSV出力

※ 計算結果は入力値に基づく目安です。実際の手数料・送料は各サービスの最新の規約・料金表をご確認ください。
※ 本拡張機能は株式会社メルカリ、LINEヤフー株式会社、Amazon.com, Inc. およびその関連会社とは関係のない独立したツールです。各社名・サービス名は各社の商標または登録商標です。
```

### カテゴリ（Category）

- **第一候補：** 仕事効率化 › ツール（Productivity › Tools）
- 代替案：ライフスタイル › ショッピング（Lifestyle › Shopping）

> 出品者・転売者向けの業務効率化ツールなので「仕事効率化」が審査・検索の両面で自然です。購入者向けの価格比較として打ち出す場合は「ショッピング」。

### 言語（Language）

```
日本語
```

### 画像アセット

| 欄 | ファイル | サイズ |
| --- | --- | --- |
| ストアアイコン | `public/icons/icon128.png` | 128×128 |
| スクリーンショット 1 | `store/screenshot-1.png`（商品ページ上の利益計算パネル） | 1280×800 |
| スクリーンショット 2 | `store/screenshot-2.png`（保存一覧＆CSV出力） | 1280×800 |
| プロモーション タイル（小） | `store/promo-small-440x280.png` | 440×280 |

### 追加フィールド

- 公式URL：`[任意：サポートページやGitHubのURL]`
- サポートURL：`[任意：お問い合わせフォーム／GitHub Issues のURL]`

---

## 2. プライバシーへの取り組み（Privacy practices）

### 単一目的の説明（Single purpose description）

**日本語**

```
メルカリ・ヤフオク・Amazon.co.jp の商品ページで、表示中の商品の販売手数料・送料を差し引いた利益・利益率・ROI を計算し、同じ商品の相場検索とリサーチ結果の保存・CSV出力を行う、フリマ／EC出品者向けの利益リサーチツールです。
```

**English**

```
A profit research tool for flea-market and e-commerce sellers: on Mercari, Yahoo! Auctions and Amazon.co.jp product pages, it calculates the net profit, margin and ROI of the product being viewed (after platform fees and shipping), opens market-price searches for that product, and lets the user save research results and export them as CSV/TSV.
```

### 権限が必要な理由（Permission justification）

#### `storage`

**日本語**

```
ユーザーが「リサーチリストに保存」を押した商品（商品名・サイト・販売価格・仕入れ値・送料・利益・URL・メモ）と、手数料・送料などのデフォルト設定を、chrome.storage.local（ユーザーのブラウザ内）に保存するために使用します。保存したデータはポップアップでの一覧表示・削除・CSV/TSV出力にのみ使われ、外部へ送信されることはありません。
```

**English**

```
Used to save, in chrome.storage.local (inside the user's browser), the items the user explicitly saves to their research list (title, site, sell price, cost, shipping, profit, URL, note) and their default fee/shipping settings. This data is used only to list, delete and export (CSV/TSV) items in the popup, and is never sent anywhere.
```

#### ホスト権限／コンテンツスクリプト（Host permission justification）

対象：`https://jp.mercari.com/*`、`https://page.auctions.yahoo.co.jp/*`、`https://auctions.yahoo.co.jp/jp/auction/*`、`https://www.amazon.co.jp/*`

**日本語**

```
本拡張機能の単一目的である「表示中の商品の利益計算」を行うため、対応する3サイト（メルカリ、ヤフオク、Amazon.co.jp）にのみコンテンツスクリプトを挿入します。商品ページに表示されている商品名と価格をページから読み取って利益計算パネルに自動入力し、パネル（Shadow DOM 内の小さなウィジェット）を画面右下に表示するために必要です。メルカリはページ遷移を伴わずに商品が切り替わる（SPA）ため、商品ページ以外のURLも含めた jp.mercari.com 全体を対象にしていますが、パネルは商品ページでのみ表示します。読み取った情報は外部に送信せず、<all_urls> などの広範な権限は要求していません。
```

**English**

```
Content scripts are injected only on the three supported sites (Mercari, Yahoo! Auctions, Amazon.co.jp) to fulfil the extension's single purpose: calculating profit for the product being viewed. The script reads the product title and price shown on the product page to auto-fill the profit calculator, and renders the calculator panel (a small widget inside a Shadow DOM) in the bottom-right corner. Mercari is a single-page app that switches products without full page loads, so the match covers all of jp.mercari.com, but the panel is only shown on product pages. Nothing read from the page is transmitted anywhere, and no broad permissions such as <all_urls> are requested.
```

### リモートコードの使用（Remote code）

```
いいえ、リモートコードは使用していません。（No, I am not using remote code.）
```

すべての JavaScript は拡張機能パッケージに同梱されています。外部スクリプトの読み込み、`eval`、外部 Wasm の利用はありません。

### データ使用（Data usage）

**収集するユーザーデータ：** すべての項目にチェックを入れない（何も収集しない）

> Chrome ウェブストアの定義では、「収集」とはデータを端末の外へ送信することです。本拡張機能は商品ページの内容（商品名・価格）を読み取りますが、ブラウザ内での計算と `chrome.storage.local` への保存にのみ使い、外部へは一切送信しないため、収集には該当しません。

**開示事項（3つすべてにチェック）：**

- [x] 承認されている以外の用途で第三者にユーザーデータを販売、転送しません
- [x] 拡張機能の単一目的と関係のない目的でユーザーデータを使用、転送しません
- [x] 信用度の判断や融資目的でユーザーデータを使用、転送しません

### プライバシー ポリシー URL

```
[docs/privacy-policy.html を公開したURL（例：https://<your-account>.github.io/<repo>/privacy-policy.html）]
```

---

## 3. 審査担当者向けメモ（任意：Test instructions 欄）

```
No account or login is required. To test:
1. Open any product page, e.g. https://www.amazon.co.jp/dp/<any ASIN>, https://jp.mercari.com/item/<any item id>, or https://page.auctions.yahoo.co.jp/jp/auction/<any auction id>.
2. A panel appears at the bottom-right. Enter a cost price to see net profit / margin / ROI.
3. Click any market-search button to open a search in a new tab.
4. Click "リサーチリストに保存" (Save), then click the toolbar icon to view the list and download CSV.
The extension makes no network requests of its own.
```
