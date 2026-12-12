# Project: EC / Flea Market Profit & Research Helper (Chrome Extension MV3)

## Goal
Build a fast, 100% local Chrome Extension (Manifest V3) for Japanese resellers and sellers on Mercari, Yahoo! Auctions, and Amazon.co.jp.
Zero backend servers, zero external API keys, privacy-first, ready for Chrome Web Store submission.

## Tech Stack
- Chrome Extension Manifest V3 (TypeScript)
- Build: Vite (producing a clean loadable `dist/` folder containing `manifest.json`, bundled content script, popup, and icons)
- Testing: Vitest for pure logic (profit calculation, URL builders, CSV/TSV export, price parsing)
- UI Isolation: Content script overlay MUST render inside a **Shadow DOM** (`attachShadow({ mode: 'open' })`) with self-contained styles so host site CSS never breaks the widget and vice versa.

## Core Features (MVP)
1. **Supported Sites (host_permissions / content_scripts)**:
   - Mercari (`https://jp.mercari.com/item/*` and `https://jp.mercari.com/*` for SPA navigation)
   - Yahoo! Auctions (`https://page.auctions.yahoo.co.jp/*`, `https://auctions.yahoo.co.jp/jp/auction/*`)
   - Amazon Japan (`https://www.amazon.co.jp/*`)
2. **Floating Research Panel (Collapsible / Draggable or Corner-docked)**:
   - Auto-extracts product title, current price (JPY), and canonical URL.
   - Handles SPA navigation (e.g., Mercari route changes) via `MutationObserver` / URL polling cleanly without duplicate panels.
   - **Profit Calculator**: Inputs for sell price (auto-filled), cost price (仕入れ値), platform fee rate preset (Mercari 10%, Yahoo Auctions 10% / 8.8%, Amazon custom), shipping preset (ネコポス 210円, ゆうパケットポストmini 180円, 宅急便コンパクト 520円, 宅急便60 750円, カスタム), and optional packaging cost. Live output of **Net Profit (純利益)**, **Profit Margin (利益率 %)**, and **ROI (%)** with color cues (green positive, red negative).
   - **One-Click Cross-Platform Market Search**: Cleaned product title buttons that open new tabs for:
     - メルカリ売り切れ相場 (`status=sold_out`)
     - ヤフオク落札相場（オークファンまたはヤフオク検索）
     - Amazon.co.jp 検索
     - 楽天市場 検索
     - Google ショッピング検索
   - **Save to Research List**: One-click save current item (title, site, sell price, cost, shipping, profit, margin, URL, memo, savedAt) into `chrome.storage.local`.
3. **Extension Popup (Saved Research List & Export)**:
   - Displays saved items table with total expected profit, delete item, clear all.
   - One-click **Download CSV** (UTF-8 with BOM so Excel opens Japanese without mojibake) and **Copy TSV** (for direct paste into Google Sheets).
   - Clean `src/lib/license.ts` module stubbed for future Pro unlock (e.g., ExtensionPay), currently allowing full access in dev with a configurable free-tier item limit constant.

## Chrome Web Store & Engineering Rules
- Minimal permissions: ONLY `storage` permission + specific host matches. Never request `<all_urls>` or unnecessary permissions.
- Separate DOM extraction per site (`src/extractors/mercari.ts`, `yahoo.ts`, `amazon.ts`) with resilient fallback selectors and manual-edit fallback if a selector fails.
- Generate crisp extension icons (`16x16`, `48x48`, `128x128` PNG) into `public/icons/` so Chrome loads the extension with zero warnings.
- ALWAYS run `npm test` and `npm run build` after changes and verify `dist/manifest.json` and all referenced assets exist with zero errors.