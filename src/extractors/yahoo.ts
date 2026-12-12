import { canonicalHref, firstPrice, firstText, jsonLdProduct, metaContent, type Extractor } from './common';

const AUCTION_RE = /\/jp\/auction\/([a-z]?\d+)/i;

const TITLE_SELECTORS = [
  'h1.ProductTitle__text',
  '.ProductTitle__text',
  '[class*="ProductTitle"] h1',
  '#itemTitle h1',
  'main h1',
  'h1',
];

const PRICE_SELECTORS = [
  '.Price--current .Price__value',
  '.Price__value',
  '[class*="Price__value"]',
  '[class*="CurrentPrice"]',
  '[class*="Price--current"]',
  '.Price--buynow .Price__value',
  'meta[itemprop="price"]',
  'meta[property="product:price:amount"]',
];

export const yahooExtractor: Extractor = {
  site: 'yahoo',
  matchesHost: (url) => url.hostname === 'page.auctions.yahoo.co.jp' || url.hostname === 'auctions.yahoo.co.jp',
  isProductPage: (url) => AUCTION_RE.test(url.pathname),
  extract(doc, url) {
    const ld = jsonLdProduct(doc);
    const title =
      firstText(doc, TITLE_SELECTORS) ||
      ld?.name ||
      metaContent(doc, ['og:title']).replace(/\s*[-|]\s*(Yahoo!\s*オークション|ヤフオク).*$/i, '');
    const price = firstPrice(doc, PRICE_SELECTORS) ?? ld?.price ?? null;

    const id = url.pathname.match(AUCTION_RE)?.[1];
    const canonical = id
      ? `https://auctions.yahoo.co.jp/jp/auction/${id}`
      : canonicalHref(doc) || url.origin + url.pathname;

    return { site: 'yahoo', title, price, url: canonical };
  },
};
