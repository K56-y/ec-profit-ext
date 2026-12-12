import { firstPrice, firstText, jsonLdProduct, metaContent, type Extractor } from './common';

const ASIN_RE = /\/(?:dp|gp\/product|gp\/aw\/d|exec\/obidos\/ASIN)\/([A-Z0-9]{10})(?:[/?]|$)/i;

const TITLE_SELECTORS = ['#productTitle', '#title', '#btAsinTitle', 'h1#title span', 'h1'];

const PRICE_SELECTORS = [
  '#corePrice_feature_div .a-price .a-offscreen',
  '#corePriceDisplay_desktop_feature_div .a-price .a-offscreen',
  '#corePriceDisplay_desktop_feature_div .a-price-whole',
  '#apex_desktop .a-price .a-offscreen',
  '#price_inside_buybox',
  '#newBuyBoxPrice',
  '#priceblock_dealprice',
  '#priceblock_ourprice',
  '#priceblock_saleprice',
  '#kindle-price',
  '#tp_price_block_total_price_ww .a-offscreen',
  '.a-price .a-offscreen',
];

function asinFrom(url: URL, doc: Document): string | null {
  const m = url.pathname.match(ASIN_RE);
  if (m) return m[1].toUpperCase();
  const input = doc.querySelector<HTMLInputElement>('input#ASIN, input[name="ASIN"]');
  return input?.value ? input.value.toUpperCase() : null;
}

export const amazonExtractor: Extractor = {
  site: 'amazon',
  matchesHost: (url) => url.hostname === 'www.amazon.co.jp',
  isProductPage: (url) => ASIN_RE.test(url.pathname),
  extract(doc, url) {
    const ld = jsonLdProduct(doc);
    const title =
      firstText(doc, TITLE_SELECTORS) ||
      ld?.name ||
      metaContent(doc, ['og:title', 'title']).replace(/^Amazon\.co\.jp\s*[:：|]\s*/i, '');
    const price = firstPrice(doc, PRICE_SELECTORS) ?? ld?.price ?? null;

    const asin = asinFrom(url, doc);
    const canonical = asin ? `https://www.amazon.co.jp/dp/${asin}` : url.origin + url.pathname;

    return { site: 'amazon', title, price, url: canonical };
  },
};
