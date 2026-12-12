/** Cross-platform market search URL builders. Pure logic. */

export type SearchTargetId = 'mercari_sold' | 'yahoo_closed' | 'amazon' | 'rakuten' | 'google_shopping';

export interface SearchLink {
  id: SearchTargetId;
  label: string;
  url: string;
}

const enc = (q: string) => encodeURIComponent(q);

/** メルカリ 売り切れ（相場）検索 */
export function mercariSoldUrl(q: string): string {
  return `https://jp.mercari.com/search?keyword=${enc(q)}&status=sold_out`;
}

/** ヤフオク 落札相場（過去120日の落札済み検索） */
export function yahooClosedUrl(q: string): string {
  return `https://auctions.yahoo.co.jp/closedsearch/closedsearch?p=${enc(q)}`;
}

/** オークファン 検索（代替の落札相場ソース） */
export function aucfanUrl(q: string): string {
  return `https://aucfan.com/search1/q-${enc(q)}/`;
}

/** Amazon.co.jp 検索 */
export function amazonSearchUrl(q: string): string {
  return `https://www.amazon.co.jp/s?k=${enc(q)}`;
}

/** 楽天市場 検索 */
export function rakutenSearchUrl(q: string): string {
  return `https://search.rakuten.co.jp/search/mall/${enc(q)}/`;
}

/** Google ショッピング 検索 */
export function googleShoppingUrl(q: string): string {
  return `https://www.google.com/search?tbm=shop&hl=ja&gl=jp&q=${enc(q)}`;
}

/** Build all one-click search links for a (cleaned) query. Empty query → empty list. */
export function buildSearchLinks(query: string): SearchLink[] {
  const q = query.replace(/\s+/g, ' ').trim();
  if (!q) return [];
  return [
    { id: 'mercari_sold', label: 'メルカリ売り切れ相場', url: mercariSoldUrl(q) },
    { id: 'yahoo_closed', label: 'ヤフオク落札相場', url: yahooClosedUrl(q) },
    { id: 'amazon', label: 'Amazon', url: amazonSearchUrl(q) },
    { id: 'rakuten', label: '楽天市場', url: rakutenSearchUrl(q) },
    { id: 'google_shopping', label: 'Googleショッピング', url: googleShoppingUrl(q) },
  ];
}
