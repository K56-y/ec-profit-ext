import { canonicalHref, firstPrice, firstText, jsonLdProduct, metaContent, type Extractor } from './common';

const ITEM_RE = /^\/(?:[a-z]{2}\/)?item\/(m\w+)/i;
const SHOP_RE = /^\/(?:[a-z]{2}\/)?shops\/product\/(\w+)/i;

const TITLE_SELECTORS = [
  '[data-testid="name"] h1',
  '[data-testid="name"]',
  '#item-info h1',
  'mer-heading[title-label]',
  'main h1',
  'h1',
];

const PRICE_SELECTORS = [
  '[data-testid="price"]',
  '#item-info [data-testid="price"]',
  'mer-price',
  '[class*="Price"] [class*="number"]',
  'meta[name="product:price:amount"]',
  'meta[property="product:price:amount"]',
];

export const mercariExtractor: Extractor = {
  site: 'mercari',
  matchesHost: (url) => url.hostname === 'jp.mercari.com',
  isProductPage: (url) => ITEM_RE.test(url.pathname) || SHOP_RE.test(url.pathname),
  extract(doc, url) {
    const ld = jsonLdProduct(doc);
    const heading = doc.querySelector('mer-heading[title-label]')?.getAttribute('title-label') ?? '';
    const title =
      firstText(doc, TITLE_SELECTORS) ||
      heading ||
      ld?.name ||
      metaContent(doc, ['og:title']).replace(/\s*(by|-|\|)\s*メルカリ.*$/, '');

    const merPrice = doc.querySelector('mer-price')?.getAttribute('value');
    const price =
      firstPrice(doc, PRICE_SELECTORS) ??
      (merPrice ? Number(merPrice) || null : null) ??
      ld?.price ??
      null;

    const item = url.pathname.match(ITEM_RE);
    const shop = url.pathname.match(SHOP_RE);
    const canonical = item
      ? `https://jp.mercari.com/item/${item[1]}`
      : shop
        ? `https://jp.mercari.com/shops/product/${shop[1]}`
        : canonicalHref(doc) || url.origin + url.pathname;

    return { site: 'mercari', title, price, url: canonical };
  },
};
