import { describe, expect, it } from 'vitest';
import {
  amazonSearchUrl,
  aucfanUrl,
  buildSearchLinks,
  googleShoppingUrl,
  mercariSoldUrl,
  rakutenSearchUrl,
  yahooClosedUrl,
} from '../src/lib/searchUrls';

const Q = 'Switch 有機EL & ケース';

describe('search URL builders', () => {
  it('Mercari sold-out search', () => {
    const u = new URL(mercariSoldUrl(Q));
    expect(u.origin).toBe('https://jp.mercari.com');
    expect(u.pathname).toBe('/search');
    expect(u.searchParams.get('keyword')).toBe(Q);
    expect(u.searchParams.get('status')).toBe('sold_out');
  });

  it('Yahoo Auctions closed (落札相場) search', () => {
    const u = new URL(yahooClosedUrl(Q));
    expect(u.href.startsWith('https://auctions.yahoo.co.jp/closedsearch/closedsearch?')).toBe(true);
    expect(u.searchParams.get('p')).toBe(Q);
  });

  it('Aucfan search encodes into path', () => {
    expect(aucfanUrl('a b')).toBe('https://aucfan.com/search1/q-a%20b/');
  });

  it('Amazon.co.jp search', () => {
    const u = new URL(amazonSearchUrl(Q));
    expect(u.origin).toBe('https://www.amazon.co.jp');
    expect(u.pathname).toBe('/s');
    expect(u.searchParams.get('k')).toBe(Q);
  });

  it('Rakuten search encodes the query into the path', () => {
    const url = rakutenSearchUrl(Q);
    expect(url).toBe(`https://search.rakuten.co.jp/search/mall/${encodeURIComponent(Q)}/`);
    expect(url).not.toContain('&');
  });

  it('Google Shopping search', () => {
    const u = new URL(googleShoppingUrl(Q));
    expect(u.origin).toBe('https://www.google.com');
    expect(u.searchParams.get('tbm')).toBe('shop');
    expect(u.searchParams.get('q')).toBe(Q);
  });

  it('escapes characters that could break the URL', () => {
    const u = new URL(mercariSoldUrl('a&status=on_sale#x'));
    expect(u.searchParams.get('keyword')).toBe('a&status=on_sale#x');
    expect(u.searchParams.get('status')).toBe('sold_out');
    expect(u.hash).toBe('');
  });
});

describe('buildSearchLinks', () => {
  it('builds all five targets in order', () => {
    const links = buildSearchLinks('  ポケモンカード   151  ');
    expect(links.map((l) => l.id)).toEqual(['mercari_sold', 'yahoo_closed', 'amazon', 'rakuten', 'google_shopping']);
    expect(new URL(links[0].url).searchParams.get('keyword')).toBe('ポケモンカード 151');
    for (const l of links) expect(l.url.startsWith('https://')).toBe(true);
  });

  it('returns nothing for an empty query', () => {
    expect(buildSearchLinks('   ')).toEqual([]);
  });
});
