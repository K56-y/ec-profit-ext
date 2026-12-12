import { describe, expect, it } from 'vitest';
import {
  calculateProfit,
  FEE_PRESETS,
  findFeePreset,
  findShippingPreset,
  formatPercent,
  formatYen,
  profitTone,
  resolveFeeRate,
  resolveShipping,
  SHIPPING_PRESETS,
} from '../src/lib/profit';

describe('presets', () => {
  it('defines the required fee presets', () => {
    const rates = Object.fromEntries(FEE_PRESETS.map((p) => [p.id, p.rate]));
    expect(rates).toMatchObject({ mercari: 0.1, yahoo: 0.1, yahoo_lyp: 0.088, amazon: null, custom: null });
  });

  it('defines the required shipping presets', () => {
    const costs = Object.fromEntries(SHIPPING_PRESETS.map((p) => [p.id, p.cost]));
    expect(costs).toEqual({ nekopos: 210, yupacket_mini: 180, compact: 520, takkyubin60: 750, custom: null });
  });

  it('falls back to custom for unknown ids', () => {
    expect(findFeePreset('nope').id).toBe('custom');
    expect(findShippingPreset('nope').id).toBe('custom');
  });

  it('resolves fee rate from preset or custom percent', () => {
    expect(resolveFeeRate('mercari', 99)).toBe(0.1);
    expect(resolveFeeRate('yahoo_lyp', 0)).toBe(0.088);
    expect(resolveFeeRate('amazon', 15)).toBe(0.15);
    expect(resolveFeeRate('custom', -5)).toBe(0);
    expect(resolveFeeRate('custom', 250)).toBe(1);
    expect(resolveFeeRate('custom', Number.NaN)).toBe(0);
  });

  it('resolves shipping from preset or custom amount', () => {
    expect(resolveShipping('nekopos', 999)).toBe(210);
    expect(resolveShipping('custom', 380.4)).toBe(380);
    expect(resolveShipping('custom', -1)).toBe(0);
  });
});

describe('calculateProfit', () => {
  it('computes Mercari profit, margin and ROI', () => {
    // 10,000 sell, 10% fee → 1,000; ship 210; pack 50; cost 6,000
    const r = calculateProfit({ sellPrice: 10000, costPrice: 6000, feeRate: 0.1, shipping: 210, packaging: 50 });
    expect(r.fee).toBe(1000);
    expect(r.netProfit).toBe(10000 - 1000 - 210 - 50 - 6000); // 2,740
    expect(r.margin).toBe(27.4);
    expect(r.roi).toBe(43.8); // 2740 / 6260 = 43.77%
  });

  it('rounds the fee down like Mercari / Yahoo', () => {
    expect(calculateProfit({ sellPrice: 999, costPrice: 0, feeRate: 0.1, shipping: 0 }).fee).toBe(99);
    expect(calculateProfit({ sellPrice: 1234, costPrice: 0, feeRate: 0.088, shipping: 0 }).fee).toBe(108);
  });

  it('avoids floating point under-counting (1000 × 8.8% = 88)', () => {
    expect(calculateProfit({ sellPrice: 1000, costPrice: 0, feeRate: 0.088, shipping: 0 }).fee).toBe(88);
  });

  it('returns negative profit for a losing deal', () => {
    const r = calculateProfit({ sellPrice: 1000, costPrice: 1200, feeRate: 0.1, shipping: 210 });
    expect(r.netProfit).toBe(-510);
    expect(r.margin).toBe(-51);
    expect(profitTone(r.netProfit)).toBe('negative');
  });

  it('returns null margin when sell price is 0 and null ROI when outlay is 0', () => {
    const r = calculateProfit({ sellPrice: 0, costPrice: 0, feeRate: 0.1, shipping: 0 });
    expect(r.margin).toBeNull();
    expect(r.roi).toBeNull();
    expect(r.netProfit).toBe(0);
  });

  it('treats NaN / negative inputs as 0 and defaults packaging', () => {
    const r = calculateProfit({ sellPrice: 5000, costPrice: Number.NaN, feeRate: 0.1, shipping: -100 });
    expect(r.netProfit).toBe(4500);
    expect(r.roi).toBeNull();
  });
});

describe('formatting', () => {
  it('formats yen with sign and separators', () => {
    expect(formatYen(12800)).toBe('¥12,800');
    expect(formatYen(-510)).toBe('-¥510');
    expect(formatYen(0)).toBe('¥0');
  });

  it('formats percent', () => {
    expect(formatPercent(27.4)).toBe('27.4%');
    expect(formatPercent(null)).toBe('—');
  });

  it('maps tone', () => {
    expect(profitTone(1)).toBe('positive');
    expect(profitTone(0)).toBe('neutral');
    expect(profitTone(null)).toBe('neutral');
  });
});
