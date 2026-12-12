/** Price string parsing + product title cleanup. Pure logic. */

/** NFKC folds full-width digits / ￥ / ， into ASCII equivalents. */
function normalize(s: string): string {
  return s.normalize('NFKC');
}

function toInt(raw: string): number | null {
  const digits = raw.replace(/[,\s]/g, '');
  if (!/^\d+(\.\d+)?$/.test(digits)) return null;
  const n = Math.round(Number(digits));
  return Number.isFinite(n) ? n : null;
}

const NUM = String.raw`(\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?`;

/**
 * Parse a JPY price out of free text such as "¥12,800", "12,800円", "￥ 1,980（税込）",
 * "１２，８００円" or "現在 3,300円（税 0 円）". Returns `null` when no price is found.
 * Prefers numbers adjacent to ¥ / 円 over bare numbers.
 */
export function parsePrice(input: string | null | undefined): number | null {
  if (input == null) return null;
  const s = normalize(String(input));
  if (!s.trim()) return null;

  const patterns = [
    new RegExp(String.raw`[¥\\]\s*${NUM}`), // ¥12,800 (also "\" which some JP fonts render as ¥)
    new RegExp(String.raw`${NUM}\s*円`), // 12,800円
    new RegExp(String.raw`(?:^|[^\d.])${NUM}`), // bare number
  ];
  for (const re of patterns) {
    const m = s.match(re);
    if (m) {
      const n = toInt(m[1]);
      if (n !== null) return n;
    }
  }
  return null;
}

/** Words that add no search value (condition / shipping / sales-pitch noise). */
const NOISE_WORDS = [
  '新品未使用品',
  '新品未使用',
  '未使用に近い',
  '未使用品',
  '未開封品',
  '未開封',
  '新品',
  '超美品',
  '極美品',
  '美品',
  '送料無料',
  '送料込み',
  '送料込',
  '匿名配送',
  '即購入OK',
  '即購入可',
  '即購入歓迎',
  '即決',
  '値下げ中',
  '値下げ',
  '最終値下げ',
  '大幅値下げ',
  '早い者勝ち',
  '限定価格',
  'お値下げ',
  '24時間以内発送',
  '24時間以内',
  '即日発送',
  'セール',
  '人気',
  '希少',
  'レア',
  '数量限定',
  'まとめ売り',
];

const NOISE_RE = new RegExp(NOISE_WORDS.map(escapeRe).join('|'), 'g');

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Site suffixes / prefixes that appear in document titles and og:title. */
const SITE_AFFIXES: RegExp[] = [
  /^Amazon\.co\.jp\s*[:：|]\s*/i,
  /\s*[:：|]\s*Amazon\.co\.jp.*$/i,
  /\s*[-|]\s*メルカリ.*$/,
  /\s+by\s+メルカリ$/,
  /\s*[-|]\s*Yahoo!\s*オークション.*$/i,
  /\s*[-|]\s*ヤフオク!?.*$/,
];

export interface CleanTitleOptions {
  /** Max length of the result (default 60). Truncates at a word boundary when possible. */
  maxLength?: number;
}

/**
 * Lightly clean a product title for use as a search query:
 * removes 【…】 / ≪…≫ decorations, noisy bracketed tags ([美品] (送料無料) …), sales-pitch
 * words, symbols/emoji, site suffixes, and collapses whitespace.
 */
export function cleanTitle(input: string | null | undefined, opts: CleanTitleOptions = {}): string {
  if (!input) return '';
  const maxLength = opts.maxLength ?? 60;
  let s = normalize(String(input));

  // Amazon document titles: "Amazon.co.jp: 商品名 : カテゴリ" — drop the trailing category too.
  if (/^Amazon\.co\.jp\s*[:：|]/i.test(s)) s = s.replace(/\s+[:：]\s+[^:：]*$/, '');
  for (const re of SITE_AFFIXES) s = s.replace(re, '');

  // Decorative brackets: always removed with their contents.
  s = s.replace(/【[^】]*】/g, ' ');
  s = s.replace(/[≪《〔][^≫》〕]*[≫》〕]/g, ' ');
  // Ordinary brackets: removed only if they contain a noise word (keep e.g. "(PS5)").
  s = s.replace(/[[(（「]([^\])）」]*)[\])）」]/g, (whole, inner: string) => {
    NOISE_RE.lastIndex = 0;
    return NOISE_RE.test(inner) ? ' ' : whole;
  });

  s = s.replace(NOISE_RE, ' ');
  // Symbols & emoji commonly used as decoration.
  s = s.replace(/[★☆◆◇■□●○◎♪♫♡♥❤✨✿※!！?？~〜…・*＊#＃]+/g, ' ');
  s = s.replace(/\p{Extended_Pictographic}/gu, ' ');
  s = s.replace(/[\s　]+/g, ' ').trim();
  // Dangling separators left behind.
  s = s.replace(/^[\s/|:,、。-]+|[\s/|:,、。-]+$/g, '').trim();

  if (s.length > maxLength) {
    const cut = s.slice(0, maxLength);
    const lastSpace = cut.lastIndexOf(' ');
    s = (lastSpace >= maxLength * 0.5 ? cut.slice(0, lastSpace) : cut).trim();
  }
  return s;
}
