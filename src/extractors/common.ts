/** Shared DOM helpers for site extractors: fallback selector chains, meta tags, JSON-LD. */
import { parsePrice } from '../lib/parsePrice';
import type { SiteId } from '../lib/profit';

export interface ProductInfo {
  site: SiteId;
  /** Raw (uncleaned) product title, '' if not found. */
  title: string;
  /** JPY price, null if not found. */
  price: number | null;
  /** Canonical product URL. */
  url: string;
}

export interface Extractor {
  site: SiteId;
  /** Hostname / path check: is this a page this extractor handles at all? */
  matchesHost(url: URL): boolean;
  /** Is this URL a single product page (vs. search, top page…)? */
  isProductPage(url: URL): boolean;
  extract(doc: Document, url: URL): ProductInfo;
}

function clean(s: string | null | undefined): string {
  return (s ?? '').replace(/[\s　]+/g, ' ').trim();
}

/** First non-empty textContent among selectors (in priority order). */
export function firstText(root: ParentNode, selectors: readonly string[]): string {
  for (const sel of selectors) {
    let el: Element | null = null;
    try {
      el = root.querySelector(sel);
    } catch {
      continue; // invalid selector in this browser — skip
    }
    const t = clean(el?.textContent);
    if (t) return t;
  }
  return '';
}

/** First parseable price among selectors (textContent, then `content` / `value` attrs). */
export function firstPrice(root: ParentNode, selectors: readonly string[]): number | null {
  for (const sel of selectors) {
    let els: Element[] = [];
    try {
      els = Array.from(root.querySelectorAll(sel));
    } catch {
      continue;
    }
    for (const el of els) {
      const candidates = [el.textContent, el.getAttribute('content'), el.getAttribute('value')];
      for (const c of candidates) {
        const p = parsePrice(c);
        if (p !== null && p > 0) return p;
      }
    }
  }
  return null;
}

export function metaContent(doc: Document, names: readonly string[]): string {
  for (const n of names) {
    const el = doc.querySelector(`meta[property="${n}"], meta[name="${n}"], meta[itemprop="${n}"]`);
    const v = clean(el?.getAttribute('content'));
    if (v) return v;
  }
  return '';
}

export function canonicalHref(doc: Document): string {
  return doc.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href ?? '';
}

interface JsonLdProduct {
  name?: string;
  price?: number | null;
}

/** Reads the first schema.org Product in JSON-LD (handles arrays and @graph). */
export function jsonLdProduct(doc: Document): JsonLdProduct | null {
  const scripts = doc.querySelectorAll('script[type="application/ld+json"]');
  for (const s of Array.from(scripts)) {
    let data: unknown;
    try {
      data = JSON.parse(s.textContent ?? '');
    } catch {
      continue;
    }
    const found = findProduct(data);
    if (found) return found;
  }
  return null;
}

function findProduct(node: unknown): JsonLdProduct | null {
  if (!node || typeof node !== 'object') return null;
  if (Array.isArray(node)) {
    for (const n of node) {
      const f = findProduct(n);
      if (f) return f;
    }
    return null;
  }
  const obj = node as Record<string, unknown>;
  const type = obj['@type'];
  const isProduct = type === 'Product' || (Array.isArray(type) && type.includes('Product'));
  if (isProduct) {
    const offers = Array.isArray(obj.offers) ? obj.offers[0] : obj.offers;
    const o = (offers ?? {}) as Record<string, unknown>;
    const rawPrice = o.price ?? o.lowPrice;
    return {
      name: typeof obj.name === 'string' ? clean(obj.name) : undefined,
      price: rawPrice != null ? parsePrice(String(rawPrice)) : null,
    };
  }
  if (obj['@graph']) return findProduct(obj['@graph']);
  return null;
}
