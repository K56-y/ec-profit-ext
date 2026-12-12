import { afterEach, describe, expect, it } from 'vitest';
import {
  canSaveMore,
  createDefaultProvider,
  FREE_TIER_ITEM_LIMIT,
  getLicenseStatus,
  itemLimit,
  resetLicenseProvider,
  setLicenseProvider,
} from '../src/lib/license';
import { createStore, DEFAULT_SETTINGS, mergeSettings, totalProfit, type StorageAreaLike } from '../src/lib/storage';
import type { ResearchItem } from '../src/lib/types';

function memoryArea(): StorageAreaLike & { data: Record<string, unknown> } {
  const data: Record<string, unknown> = {};
  return {
    data,
    async get(keys) {
      const ks = Array.isArray(keys) ? keys : [keys];
      return Object.fromEntries(ks.filter((k) => k in data).map((k) => [k, structuredClone(data[k])]));
    },
    async set(items) {
      Object.assign(data, structuredClone(items));
    },
  };
}

const mk = (id: string, profit = 100): ResearchItem => ({
  id,
  title: `item ${id}`,
  site: 'mercari',
  sellPrice: 1000,
  costPrice: 500,
  shipping: 210,
  packaging: 0,
  feeRate: 0.1,
  fee: 100,
  profit,
  margin: 19,
  roi: 27,
  url: `https://jp.mercari.com/item/m${id}`,
  memo: '',
  savedAt: new Date().toISOString(),
});

afterEach(() => resetLicenseProvider());

describe('license', () => {
  it('grants full access by default in dev', async () => {
    const s = await getLicenseStatus();
    expect(s).toEqual({ isPro: true, source: 'dev' });
    expect(itemLimit(s)).toBe(Number.POSITIVE_INFINITY);
    expect(canSaveMore(10_000, s)).toBe(true);
  });

  it('limits free users to FREE_TIER_ITEM_LIMIT', async () => {
    setLicenseProvider(createDefaultProvider(false));
    const s = await getLicenseStatus();
    expect(s.isPro).toBe(false);
    expect(canSaveMore(FREE_TIER_ITEM_LIMIT - 1, s)).toBe(true);
    expect(canSaveMore(FREE_TIER_ITEM_LIMIT, s)).toBe(false);
  });

  it('accepts a custom provider (e.g. ExtensionPay) and survives provider failure', async () => {
    setLicenseProvider({ getStatus: async () => ({ isPro: true, source: 'paid' }) });
    expect(await getLicenseStatus()).toEqual({ isPro: true, source: 'paid' });
    setLicenseProvider({ getStatus: async () => Promise.reject(new Error('offline')) });
    expect(await getLicenseStatus()).toEqual({ isPro: false, source: 'free' });
  });
});

describe('storage', () => {
  it('adds newest-first, deletes and clears', async () => {
    const store = createStore(memoryArea());
    expect(await store.getItems()).toEqual([]);
    await store.addItem(mk('a'));
    const res = await store.addItem(mk('b'));
    expect(res).toEqual({ ok: true, count: 2 });
    expect((await store.getItems()).map((i) => i.id)).toEqual(['b', 'a']);
    expect((await store.deleteItem('b')).map((i) => i.id)).toEqual(['a']);
    await store.clearItems();
    expect(await store.getItems()).toEqual([]);
  });

  it('refuses to save past the free-tier limit', async () => {
    setLicenseProvider(createDefaultProvider(false));
    const area = memoryArea();
    area.data.researchItems = Array.from({ length: FREE_TIER_ITEM_LIMIT }, (_, i) => mk(String(i)));
    const store = createStore(area);
    expect(await store.addItem(mk('x'))).toEqual({ ok: false, reason: 'limit', limit: FREE_TIER_ITEM_LIMIT });
  });

  it('merges settings with defaults and persists patches', async () => {
    const store = createStore(memoryArea());
    expect(await store.getSettings()).toEqual(DEFAULT_SETTINGS);
    const s = await store.saveSettings({ feePresetBySite: { yahoo: 'yahoo_lyp' } as never, packaging: 50 });
    expect(s.feePresetBySite).toEqual({ mercari: 'mercari', yahoo: 'yahoo_lyp', amazon: 'amazon' });
    expect((await store.getSettings()).packaging).toBe(50);
    expect(mergeSettings('garbage')).toEqual(DEFAULT_SETTINGS);
  });

  it('sums total profit', () => {
    expect(totalProfit([mk('a', 1000), mk('b', -300), mk('c', Number.NaN)])).toBe(700);
  });
});
