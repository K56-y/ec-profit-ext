import type { SiteId } from './profit';

export type { SiteId };

/** A saved research entry (persisted in chrome.storage.local). */
export interface ResearchItem {
  id: string;
  title: string;
  site: SiteId;
  sellPrice: number;
  costPrice: number;
  shipping: number;
  packaging: number;
  /** Fraction, e.g. 0.1 */
  feeRate: number;
  fee: number;
  profit: number;
  margin: number | null;
  roi: number | null;
  url: string;
  memo: string;
  /** ISO 8601 timestamp */
  savedAt: string;
}

export const SITE_LABELS: Record<SiteId, string> = {
  mercari: 'メルカリ',
  yahoo: 'ヤフオク',
  amazon: 'Amazon',
};
