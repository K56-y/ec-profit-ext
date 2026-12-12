// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { amazonExtractor } from '../src/extractors/amazon';
import { extractorFor } from '../src/extractors';
import { mercariExtractor } from '../src/extractors/mercari';
import { yahooExtractor } from '../src/extractors/yahoo';

function doc(html: string): Document {
  const d = document.implementation.createHTMLDocument('t');
  d.documentElement.innerHTML = html;
  return d;
}

describe('extractorFor', () => {
  it('routes by hostname', () => {
    expect(extractorFor(new URL('https://jp.mercari.com/item/m1'))?.site).toBe('mercari');
    expect(extractorFor(new URL('https://page.auctions.yahoo.co.jp/jp/auction/x1'))?.site).toBe('yahoo');
    expect(extractorFor(new URL('https://auctions.yahoo.co.jp/jp/auction/x1'))?.site).toBe('yahoo');
    expect(extractorFor(new URL('https://www.amazon.co.jp/dp/B0ABCDEFGH'))?.site).toBe('amazon');
    expect(extractorFor(new URL('https://example.com/'))).toBeNull();
  });
});

describe('mercari', () => {
  const url = new URL('https://jp.mercari.com/item/m12345678901?source=x');

  it('detects product pages', () => {
    expect(mercariExtractor.isProductPage(url)).toBe(true);
    expect(mercariExtractor.isProductPage(new URL('https://jp.mercari.com/search?keyword=a'))).toBe(false);
    expect(mercariExtractor.isProductPage(new URL('https://jp.mercari.com/shops/product/abcDEF123'))).toBe(true);
  });

  it('extracts from primary selectors', () => {
    const d = doc(`<body><div data-testid="name"><h1>【美品】Switch</h1></div>
      <div data-testid="price"><span>¥</span><span>12,800</span></div></body>`);
    expect(mercariExtractor.extract(d, url)).toEqual({
      site: 'mercari',
      title: '【美品】Switch',
      price: 12800,
      url: 'https://jp.mercari.com/item/m12345678901',
    });
  });

  it('falls back to meta / og tags', () => {
    const d = doc(`<head><meta property="og:title" content="カメラ by メルカリ">
      <meta name="product:price:amount" content="4500"></head><body></body>`);
    const info = mercariExtractor.extract(d, url);
    expect(info.title).toBe('カメラ');
    expect(info.price).toBe(4500);
  });

  it('returns empty title / null price when nothing matches (manual-edit fallback)', () => {
    const info = mercariExtractor.extract(doc('<body></body>'), url);
    expect(info.title).toBe('');
    expect(info.price).toBeNull();
  });
});

describe('yahoo', () => {
  const url = new URL('https://page.auctions.yahoo.co.jp/jp/auction/x123456789');

  it('extracts title / current price and builds canonical URL', () => {
    const d = doc(`<body><h1 class="ProductTitle__text">ゲームボーイ 本体</h1>
      <dl class="Price Price--current"><dd class="Price__value">3,300円<span>（税 0 円）</span></dd></dl></body>`);
    expect(yahooExtractor.extract(d, url)).toEqual({
      site: 'yahoo',
      title: 'ゲームボーイ 本体',
      price: 3300,
      url: 'https://auctions.yahoo.co.jp/jp/auction/x123456789',
    });
  });

  it('falls back to JSON-LD', () => {
    const d = doc(`<head><script type="application/ld+json">
      {"@context":"https://schema.org","@type":"Product","name":"レトロゲーム","offers":{"@type":"Offer","price":"5800"}}
      </script></head><body></body>`);
    const info = yahooExtractor.extract(d, url);
    expect(info.title).toBe('レトロゲーム');
    expect(info.price).toBe(5800);
  });
});

describe('amazon', () => {
  const url = new URL('https://www.amazon.co.jp/Anker-PowerCore/dp/B0ABCDEFGH/ref=sr_1_1?keywords=x');

  it('detects product pages', () => {
    expect(amazonExtractor.isProductPage(url)).toBe(true);
    expect(amazonExtractor.isProductPage(new URL('https://www.amazon.co.jp/gp/product/B0ABCDEFGH'))).toBe(true);
    expect(amazonExtractor.isProductPage(new URL('https://www.amazon.co.jp/s?k=a'))).toBe(false);
  });

  it('extracts title / price and canonicalizes to /dp/ASIN', () => {
    const d = doc(`<body><span id="productTitle">  Anker PowerCore 10000  </span>
      <div id="corePrice_feature_div"><span class="a-price"><span class="a-offscreen">￥2,990</span></span></div></body>`);
    expect(amazonExtractor.extract(d, url)).toEqual({
      site: 'amazon',
      title: 'Anker PowerCore 10000',
      price: 2990,
      url: 'https://www.amazon.co.jp/dp/B0ABCDEFGH',
    });
  });

  it('falls back to later price selectors', () => {
    const d = doc(`<body><span id="productTitle">本</span><span id="kindle-price">￥1,100</span></body>`);
    expect(amazonExtractor.extract(d, url).price).toBe(1100);
  });
});
