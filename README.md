# フリマ利益リサーチ（Chrome拡張 / Manifest V3）

メルカリ・ヤフオク・Amazon.co.jp の商品ページ右下に、利益計算＋相場横断検索＋リサーチ保存パネルを表示する完全ローカル動作の拡張機能です。外部サーバー・APIキーは使いません（権限は `storage` のみ）。

## 開発

```bash
npm install
npm test        # Vitest（利益計算・価格パース・URL生成・CSV/TSV・抽出・パネル）
npm run build   # 型チェック → popup / content script ビルド → dist 検証
npm run icons   # public/icons/*.png を再生成（通常は不要）
npm run zip     # ビルド → release/ec-profit-ext-v<version>.zip（ストア提出用）
npm run screenshots  # ヘッドレスChromeで store/*.png（1280×800 等）を再生成
```

## Chrome ウェブストア提出

- 提出用ZIP：`npm run zip` → `release/ec-profit-ext-v1.0.0.zip`（ZIP直下に manifest.json）
- 掲載原稿・審査フォーム回答：[`store/listing.md`](store/listing.md)
- 画像：`store/screenshot-1.png`, `store/screenshot-2.png`（1280×800）, `store/promo-small-440x280.png`
- プライバシーポリシー：[`docs/privacy-policy.html`](docs/privacy-policy.html)→ 公開URL：https://k56-y.github.io/ec-profit-ext/privacy-policy.html

## Chrome への読み込み

1. `npm run build`
2. `chrome://extensions` を開き、右上の「デベロッパーモード」をON
3. 「パッケージ化されていない拡張機能を読み込む」→ このリポジトリの `dist/` フォルダを選択
4. メルカリ等の商品ページを開くと右下にパネルが表示されます。ツールバーのアイコンから保存リスト・CSV/TSV出力・デフォルト設定へ。

## 構成

| パス | 内容 |
| --- | --- |
| `src/lib/profit.ts` | 純利益・利益率・ROI計算、手数料／送料プリセット |
| `src/lib/parsePrice.ts` | 価格文字列パース、商品名クリーンアップ |
| `src/lib/searchUrls.ts` | メルカリ売り切れ／ヤフオク落札相場／Amazon／楽天／Googleショッピング検索URL |
| `src/lib/export.ts` | BOM付きUTF-8 CSV、TSV |
| `src/lib/license.ts` | Pro判定（ExtensionPay 等に差し替え可能）、無料枠上限 `FREE_TIER_ITEM_LIMIT` |
| `src/lib/storage.ts` | `chrome.storage.local` 永続化（テスト用にストレージ抽象化） |
| `src/extractors/` | サイト別の商品情報抽出（複数セレクタ → meta → JSON-LD のフォールバック） |
| `src/content/` | Shadow DOM フローティングパネル、SPA遷移追従 |
| `src/popup/` + `popup.html` | 保存一覧・合計利益・削除・CSV/TSV・デフォルト設定 |

### 計算の定義
- 手数料 = floor(販売価格 × 手数料率)
- 純利益 = 販売価格 − 手数料 − 送料 − 梱包費 − 仕入れ値
- 利益率 = 純利益 ÷ 販売価格
- ROI = 純利益 ÷ (仕入れ値 + 送料 + 梱包費)

### 無料枠を有効にするには
`src/lib/license.ts` の `DEV_FULL_ACCESS` を `false` にすると、保存件数が `FREE_TIER_ITEM_LIMIT` 件に制限されます。課金連携時は `LicenseProvider` を実装して `setLicenseProvider()` を呼びます。
