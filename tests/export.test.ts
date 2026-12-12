import { describe, expect, it } from 'vitest';
import {
  csvBytes,
  csvFileName,
  escapeCsvField,
  escapeTsvField,
  EXPORT_COLUMNS,
  formatDateTime,
  toCsv,
  toTsv,
  UTF8_BOM,
} from '../src/lib/export';
import type { ResearchItem } from '../src/lib/types';

const item = (over: Partial<ResearchItem> = {}): ResearchItem => ({
  id: '1',
  title: 'Nintendo Switch 有機EL',
  site: 'mercari',
  sellPrice: 32000,
  costPrice: 25000,
  shipping: 750,
  packaging: 100,
  feeRate: 0.1,
  fee: 3200,
  profit: 2950,
  margin: 9.2,
  roi: 11.4,
  url: 'https://jp.mercari.com/item/m123',
  memo: '',
  savedAt: '2026-12-12T06:30:00.000Z',
  ...over,
});

describe('toCsv', () => {
  it('starts with a UTF-8 BOM', () => {
    const csv = toCsv([item()]);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv.startsWith(UTF8_BOM)).toBe(true);
  });

  it('encodes to bytes starting with EF BB BF', () => {
    const bytes = csvBytes([item()]);
    expect(Array.from(bytes.slice(0, 3))).toEqual([0xef, 0xbb, 0xbf]);
    // Japanese survives the round trip
    expect(new TextDecoder().decode(bytes)).toContain('有機EL');
  });

  it('writes a Japanese header and CRLF rows', () => {
    const csv = toCsv([item(), item({ id: '2', site: 'yahoo' })]);
    const lines = csv.slice(1).split('\r\n');
    expect(lines[0]).toBe(EXPORT_COLUMNS.map((c) => c.header).join(','));
    expect(lines[0].startsWith('保存日時,サイト,商品名,販売価格,仕入れ値')).toBe(true);
    expect(lines).toHaveLength(4); // header + 2 rows + trailing empty
    expect(lines[3]).toBe('');
    expect(lines[1]).toContain(',メルカリ,');
    expect(lines[2]).toContain(',ヤフオク,');
    expect(lines[1]).toContain(',32000,25000,10,3200,750,100,2950,9.2,11.4,https://jp.mercari.com/item/m123,');
  });

  it('quotes fields containing commas, quotes and newlines', () => {
    const csv = toCsv([item({ title: 'A, "B"', memo: 'line1\nline2' })]);
    expect(csv).toContain('"A, ""B"""');
    expect(csv).toContain('"line1\nline2"');
  });

  it('writes empty cells for null margin / ROI', () => {
    const csv = toCsv([item({ margin: null, roi: null })]);
    expect(csv).toContain(',2950,,,https://');
  });

  it('header-only CSV for an empty list', () => {
    expect(toCsv([])).toBe(UTF8_BOM + EXPORT_COLUMNS.map((c) => c.header).join(',') + '\r\n');
  });
});

describe('toTsv', () => {
  it('has no BOM and uses tabs', () => {
    const tsv = toTsv([item()]);
    expect(tsv.charCodeAt(0)).not.toBe(0xfeff);
    const [header, row] = tsv.split('\n');
    expect(header.split('\t')).toHaveLength(EXPORT_COLUMNS.length);
    expect(row.split('\t')).toHaveLength(EXPORT_COLUMNS.length);
    expect(row.split('\t')[2]).toBe('Nintendo Switch 有機EL');
  });

  it('flattens tabs and newlines inside fields so rows stay intact', () => {
    const tsv = toTsv([item({ title: 'a\tb', memo: 'x\r\ny' })]);
    const rows = tsv.split('\n');
    expect(rows).toHaveLength(2);
    expect(rows[1].split('\t')).toHaveLength(EXPORT_COLUMNS.length);
    expect(rows[1]).toContain('a b');
    expect(rows[1]).toContain('x y');
  });
});

describe('field escaping', () => {
  it('guards against spreadsheet formula injection in text', () => {
    expect(escapeCsvField('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
    expect(escapeTsvField('+1')).toBe("'+1");
    expect(escapeTsvField('@cmd')).toBe("'@cmd");
  });

  it('does not alter negative numbers', () => {
    expect(escapeCsvField(-510)).toBe('-510');
    expect(escapeTsvField(-510)).toBe('-510');
  });

  it('renders null / non-finite as empty', () => {
    expect(escapeCsvField(null)).toBe('');
    expect(escapeCsvField(Number.NaN)).toBe('');
  });
});

describe('helpers', () => {
  it('formats dates in local time', () => {
    const d = new Date(2026, 11, 12, 9, 5);
    expect(formatDateTime(d.toISOString())).toBe('2026/12/12 09:05');
    expect(formatDateTime('not-a-date')).toBe('not-a-date');
  });

  it('builds a timestamped file name', () => {
    expect(csvFileName(new Date(2026, 0, 2, 3, 4))).toBe('research-list-20260102-0304.csv');
  });
});
