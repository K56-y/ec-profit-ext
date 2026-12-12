import { describe, expect, it } from 'vitest';
import { cleanTitle, parsePrice } from '../src/lib/parsePrice';

describe('parsePrice', () => {
  it.each([
    ['¥12,800', 12800],
    ['￥12,800', 12800],
    ['¥ 1,980', 1980],
    ['12,800円', 12800],
    ['12800円', 12800],
    ['１２，８００円', 12800],
    ['￥１，９８０（税込）', 1980],
    ['現在 3,300円（税 0 円）', 3300],
    ['送料込み ¥4,500', 4500],
    ['¥1,000 - ¥2,000', 1000],
    ['  980 ', 980],
    ['1234567', 1234567],
    ['¥1,980.00', 1980],
  ])('%s → %i', (input, expected) => {
    expect(parsePrice(input)).toBe(expected);
  });

  it('prefers ¥/円-anchored numbers over other numbers', () => {
    expect(parsePrice('残り2点 ¥3,980')).toBe(3980);
    expect(parsePrice('3個セット 2,500円')).toBe(2500);
  });

  it.each([null, undefined, '', '   ', '価格未定', 'SOLD'])('returns null for %s', (input) => {
    expect(parsePrice(input as string | null | undefined)).toBeNull();
  });
});

describe('cleanTitle', () => {
  it('removes 【】 decorations and noise words', () => {
    expect(cleanTitle('【美品】【送料無料】Nintendo Switch 有機ELモデル ホワイト 即購入OK')).toBe(
      'Nintendo Switch 有機ELモデル ホワイト',
    );
  });

  it('removes noisy bracket tags but keeps meaningful ones', () => {
    expect(cleanTitle('[新品未使用] AirPods Pro (第2世代) (送料込み)')).toBe('AirPods Pro (第2世代)');
  });

  it('strips symbols, emoji and full-width spacing', () => {
    expect(cleanTitle('★☆限定☆★　ポケモンカード　✨ 151 BOX 🔥')).toBe('限定 ポケモンカード 151 BOX');
  });

  it('normalizes full-width alphanumerics', () => {
    expect(cleanTitle('ＳＯＮＹ　ＷＨ－１０００ＸＭ５')).toBe('SONY WH-1000XM5');
  });

  it('strips site affixes', () => {
    expect(cleanTitle('Amazon.co.jp: Anker PowerCore 10000 : 家電＆カメラ')).toBe('Anker PowerCore 10000');
    expect(cleanTitle('ニンテンドースイッチ by メルカリ')).toBe('ニンテンドースイッチ');
    expect(cleanTitle('ゲームボーイ - Yahoo!オークション')).toBe('ゲームボーイ');
  });

  it('truncates long titles at a word boundary', () => {
    const long = 'Apple iPhone 15 Pro Max 256GB ナチュラルチタニウム SIMフリー 本体 箱付き 付属品完備 バッテリー100%';
    const out = cleanTitle(long, { maxLength: 40 });
    expect(out.length).toBeLessThanOrEqual(40);
    expect(long.startsWith(out)).toBe(true);
    expect(out.endsWith(' ')).toBe(false);
  });

  it('handles empty input', () => {
    expect(cleanTitle('')).toBe('');
    expect(cleanTitle(null)).toBe('');
    expect(cleanTitle('【美品】')).toBe('');
  });
});
