/**
 * chrome.storage.local persistence for research items + settings.
 * Written against a minimal `StorageAreaLike` so it can be unit-tested with an in-memory fake.
 */
import { canSaveMore, getLicenseStatus, itemLimit } from './license';
import { DEFAULT_CUSTOM_FEE_PERCENT, DEFAULT_FEE_PRESET_BY_SITE, type SiteId } from './profit';
import type { ResearchItem } from './types';

export interface StorageAreaLike {
  get(keys: string | string[]): Promise<Record<string, unknown>>;
  set(items: Record<string, unknown>): Promise<void>;
}

export interface Settings {
  feePresetBySite: Record<SiteId, string>;
  /** Percent, used by presets without a fixed rate (Amazon / カスタム). */
  customFeePercent: number;
  shippingPresetId: string;
  customShipping: number;
  packaging: number;
  panelCollapsed: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  feePresetBySite: { ...DEFAULT_FEE_PRESET_BY_SITE },
  customFeePercent: DEFAULT_CUSTOM_FEE_PERCENT,
  shippingPresetId: 'nekopos',
  customShipping: 0,
  packaging: 0,
  panelCollapsed: false,
};

export const ITEMS_KEY = 'researchItems';
export const SETTINGS_KEY = 'settings';

export type SaveResult = { ok: true; count: number } | { ok: false; reason: 'limit'; limit: number };

export function mergeSettings(raw: unknown): Settings {
  const s = (raw && typeof raw === 'object' ? raw : {}) as Partial<Settings>;
  return {
    ...DEFAULT_SETTINGS,
    ...s,
    feePresetBySite: { ...DEFAULT_SETTINGS.feePresetBySite, ...(s.feePresetBySite ?? {}) },
  };
}

export function createStore(area: StorageAreaLike) {
  async function getItems(): Promise<ResearchItem[]> {
    const res = await area.get(ITEMS_KEY);
    const v = res[ITEMS_KEY];
    return Array.isArray(v) ? (v as ResearchItem[]) : [];
  }

  async function setItems(items: ResearchItem[]): Promise<void> {
    await area.set({ [ITEMS_KEY]: items });
  }

  return {
    getItems,

    /** Newest first. Respects the license item limit. */
    async addItem(item: ResearchItem): Promise<SaveResult> {
      const items = await getItems();
      const status = await getLicenseStatus();
      if (!canSaveMore(items.length, status)) {
        return { ok: false, reason: 'limit', limit: itemLimit(status) };
      }
      const next = [item, ...items];
      await setItems(next);
      return { ok: true, count: next.length };
    },

    async deleteItem(id: string): Promise<ResearchItem[]> {
      const next = (await getItems()).filter((i) => i.id !== id);
      await setItems(next);
      return next;
    },

    async clearItems(): Promise<void> {
      await setItems([]);
    },

    async getSettings(): Promise<Settings> {
      const res = await area.get(SETTINGS_KEY);
      return mergeSettings(res[SETTINGS_KEY]);
    },

    async saveSettings(patch: Partial<Settings>): Promise<Settings> {
      const current = mergeSettings((await area.get(SETTINGS_KEY))[SETTINGS_KEY]);
      const next = mergeSettings({ ...current, ...patch });
      await area.set({ [SETTINGS_KEY]: next });
      return next;
    },
  };
}

export type Store = ReturnType<typeof createStore>;

/** Store backed by chrome.storage.local (only call inside the extension). */
export function chromeStore(): Store {
  return createStore(chrome.storage.local as unknown as StorageAreaLike);
}

export function newItemId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Sum of expected profit across items. */
export function totalProfit(items: readonly ResearchItem[]): number {
  return items.reduce((sum, i) => sum + (Number.isFinite(i.profit) ? i.profit : 0), 0);
}
