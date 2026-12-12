/** Profit calculation + fee / shipping presets. Pure logic, no DOM / chrome APIs. */

export type SiteId = 'mercari' | 'yahoo' | 'amazon';

export interface FeePreset {
  id: string;
  label: string;
  /** Fee rate as a fraction (0.1 = 10%). `null` means the user supplies a custom rate. */
  rate: number | null;
}

export const FEE_PRESETS: readonly FeePreset[] = [
  { id: 'mercari', label: 'メルカリ 10%', rate: 0.1 },
  { id: 'yahoo', label: 'ヤフオク 10%', rate: 0.1 },
  { id: 'yahoo_lyp', label: 'ヤフオク LYPプレミアム 8.8%', rate: 0.088 },
  { id: 'amazon', label: 'Amazon（カスタム）', rate: null },
  { id: 'custom', label: 'カスタム', rate: null },
] as const;

export interface ShippingPreset {
  id: string;
  label: string;
  /** Cost in JPY. `null` means the user supplies a custom amount. */
  cost: number | null;
}

export const SHIPPING_PRESETS: readonly ShippingPreset[] = [
  { id: 'nekopos', label: 'ネコポス 210円', cost: 210 },
  { id: 'yupacket_mini', label: 'ゆうパケットポストmini 180円', cost: 180 },
  { id: 'compact', label: '宅急便コンパクト 520円', cost: 520 },
  { id: 'takkyubin60', label: '宅急便60 750円', cost: 750 },
  { id: 'custom', label: 'カスタム', cost: null },
] as const;

/** Default fee preset for each supported site. */
export const DEFAULT_FEE_PRESET_BY_SITE: Record<SiteId, string> = {
  mercari: 'mercari',
  yahoo: 'yahoo',
  amazon: 'amazon',
};

/** Default custom fee rate (percent) used when a preset has no fixed rate. */
export const DEFAULT_CUSTOM_FEE_PERCENT = 10;

export function findFeePreset(id: string): FeePreset {
  return FEE_PRESETS.find((p) => p.id === id) ?? FEE_PRESETS[FEE_PRESETS.length - 1];
}

export function findShippingPreset(id: string): ShippingPreset {
  return SHIPPING_PRESETS.find((p) => p.id === id) ?? SHIPPING_PRESETS[SHIPPING_PRESETS.length - 1];
}

/** Resolve a fee preset id + custom percent into a fraction. */
export function resolveFeeRate(presetId: string, customPercent: number): number {
  const preset = findFeePreset(presetId);
  if (preset.rate !== null) return preset.rate;
  const pct = toNonNegative(customPercent);
  return Math.min(pct, 100) / 100;
}

/** Resolve a shipping preset id + custom amount into JPY. */
export function resolveShipping(presetId: string, customCost: number): number {
  const preset = findShippingPreset(presetId);
  return preset.cost !== null ? preset.cost : Math.round(toNonNegative(customCost));
}

export interface ProfitInput {
  sellPrice: number;
  costPrice: number;
  /** Fraction, e.g. 0.1 for 10%. */
  feeRate: number;
  shipping: number;
  packaging?: number;
}

export interface ProfitResult {
  /** Platform fee in JPY (rounded down, like Mercari / Yahoo). */
  fee: number;
  /** Net profit (純利益) in JPY. */
  netProfit: number;
  /** Profit margin (利益率) in % of sell price, 1 decimal. `null` if sell price is 0. */
  margin: number | null;
  /** ROI in % of total outlay (cost + shipping + packaging), 1 decimal. `null` if outlay is 0. */
  roi: number | null;
}

function toNonNegative(n: number): number {
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function calculateProfit(input: ProfitInput): ProfitResult {
  const sell = Math.round(toNonNegative(input.sellPrice));
  const cost = Math.round(toNonNegative(input.costPrice));
  const shipping = Math.round(toNonNegative(input.shipping));
  const packaging = Math.round(toNonNegative(input.packaging ?? 0));
  const rate = Math.min(toNonNegative(input.feeRate), 1);

  // Round to avoid float artefacts (e.g. 1000 * 0.088 = 87.99999999999999).
  const fee = Math.floor(Math.round(sell * rate * 1e6) / 1e6);
  const netProfit = sell - fee - shipping - packaging - cost;
  const outlay = cost + shipping + packaging;

  return {
    fee,
    netProfit,
    margin: sell > 0 ? round1((netProfit / sell) * 100) : null,
    roi: outlay > 0 ? round1((netProfit / outlay) * 100) : null,
  };
}

export type ProfitTone = 'positive' | 'negative' | 'neutral';

export function profitTone(value: number | null): ProfitTone {
  if (value === null || value === 0) return 'neutral';
  return value > 0 ? 'positive' : 'negative';
}

export function formatYen(n: number): string {
  return `${n < 0 ? '-' : ''}¥${Math.abs(Math.round(n)).toLocaleString('ja-JP')}`;
}

export function formatPercent(n: number | null): string {
  return n === null ? '—' : `${n.toFixed(1)}%`;
}
