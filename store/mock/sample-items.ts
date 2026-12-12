// Sample research items for store screenshots (computed with the real profit logic).
import { calculateProfit, FEE_PRESETS, SHIPPING_PRESETS, type SiteId } from '../../src/lib/profit';
import type { ResearchItem } from '../../src/lib/types';

const fee = (id: string) => FEE_PRESETS.find((p) => p.id === id)?.rate ?? 0.1;
const ship = (id: string) => SHIPPING_PRESETS.find((p) => p.id === id)?.cost ?? 0;

const rows: [SiteId, string, number, number, string, string, string, string][] = [
  ['mercari', 'ワイヤレスヘッドホン ノイズキャンセリング ブラック', 18800, 9800, 'mercari', 'compact', 'リサイクルショップ・箱あり', '2026-12-12T06:10:00Z'],
  ['yahoo', 'レトロゲーム機 本体 箱・説明書付き', 12500, 6000, 'yahoo_lyp', 'takkyubin60', '動作確認済み', '2026-12-12T04:42:00Z'],
  ['amazon', 'ステンレス 電気ケトル 1.0L', 4980, 2480, 'amazon', 'takkyubin60', '', '2026-12-11T13:05:00Z'],
  ['mercari', 'トレーディングカード 拡張パック 未開封BOX', 7800, 5400, 'mercari', 'compact', '相場上昇中', '2026-12-11T09:30:00Z'],
  ['mercari', '一眼カメラ用 単焦点レンズ 50mm F1.8', 15800, 9000, 'mercari', 'compact', '', '2026-12-10T11:18:00Z'],
  ['yahoo', 'ヴィンテージ 腕時計 手巻き 稼働品', 9800, 4200, 'yahoo', 'nekopos', '要電池交換チェック', '2026-12-10T02:51:00Z'],
];

export const SAMPLE_ITEMS: ResearchItem[] = rows.map(([site, title, sell, cost, feeId, shipId, memo, savedAt], i) => {
  const feeRate = site === 'amazon' ? 0.1 : fee(feeId);
  const shipping = ship(shipId);
  const r = calculateProfit({ sellPrice: sell, costPrice: cost, feeRate, shipping, packaging: 50 });
  return {
    id: String(i + 1),
    title,
    site,
    sellPrice: sell,
    costPrice: cost,
    shipping,
    packaging: 50,
    feeRate,
    fee: r.fee,
    profit: r.netProfit,
    margin: r.margin,
    roi: r.roi,
    url: `https://example.com/item/${i + 1}`,
    memo,
    savedAt,
  };
});
