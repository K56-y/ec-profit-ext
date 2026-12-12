/** CSV (UTF-8 with BOM, for Excel) and TSV (for Google Sheets paste) export. Pure logic. */
import { SITE_LABELS, type ResearchItem } from './types';

export const UTF8_BOM = '﻿';

interface Column {
  header: string;
  value: (item: ResearchItem) => string | number | null;
}

export const EXPORT_COLUMNS: readonly Column[] = [
  { header: '保存日時', value: (i) => formatDateTime(i.savedAt) },
  { header: 'サイト', value: (i) => SITE_LABELS[i.site] ?? i.site },
  { header: '商品名', value: (i) => i.title },
  { header: '販売価格', value: (i) => i.sellPrice },
  { header: '仕入れ値', value: (i) => i.costPrice },
  { header: '手数料率(%)', value: (i) => Math.round(i.feeRate * 1000) / 10 },
  { header: '手数料', value: (i) => i.fee },
  { header: '送料', value: (i) => i.shipping },
  { header: '梱包費', value: (i) => i.packaging },
  { header: '純利益', value: (i) => i.profit },
  { header: '利益率(%)', value: (i) => i.margin },
  { header: 'ROI(%)', value: (i) => i.roi },
  { header: 'URL', value: (i) => i.url },
  { header: 'メモ', value: (i) => i.memo },
];

/** "2026-12-12T06:30:00.000Z" → "2026/12/12 15:30" in local time. Falls back to the raw string. */
export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}/${p(d.getMonth() + 1)}/${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** Spreadsheet formula-injection guard for text cells (=, +, -, @, tab, CR at start). */
function guardFormula(s: string): string {
  return /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
}

function cellText(v: string | number | null): { text: string; isText: boolean } {
  if (v === null || v === undefined) return { text: '', isText: false };
  if (typeof v === 'number') return { text: Number.isFinite(v) ? String(v) : '', isText: false };
  return { text: v, isText: true };
}

export function escapeCsvField(v: string | number | null): string {
  const { text, isText } = cellText(v);
  const safe = isText ? guardFormula(text) : text;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function escapeTsvField(v: string | number | null): string {
  const { text, isText } = cellText(v);
  // Tabs / newlines would break rows when pasted, so flatten them to spaces.
  const flat = text.replace(/[\t\r\n]+/g, ' ');
  return isText ? guardFormula(flat) : flat;
}

/** CSV with UTF-8 BOM and CRLF line endings so Excel (JP) opens it without mojibake. */
export function toCsv(items: readonly ResearchItem[]): string {
  const rows = [
    EXPORT_COLUMNS.map((c) => escapeCsvField(c.header)).join(','),
    ...items.map((item) => EXPORT_COLUMNS.map((c) => escapeCsvField(c.value(item))).join(',')),
  ];
  return UTF8_BOM + rows.join('\r\n') + '\r\n';
}

/** TSV (no BOM) for pasting directly into Google Sheets / Excel. */
export function toTsv(items: readonly ResearchItem[]): string {
  const rows = [
    EXPORT_COLUMNS.map((c) => escapeTsvField(c.header)).join('\t'),
    ...items.map((item) => EXPORT_COLUMNS.map((c) => escapeTsvField(c.value(item))).join('\t')),
  ];
  return rows.join('\n');
}

/** CSV as raw UTF-8 bytes (starts with EF BB BF). */
export function csvBytes(items: readonly ResearchItem[]): Uint8Array {
  return new TextEncoder().encode(toCsv(items));
}

/** "research-list-20261212-1530.csv" */
export function csvFileName(now: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `research-list-${now.getFullYear()}${p(now.getMonth() + 1)}${p(now.getDate())}-${p(now.getHours())}${p(now.getMinutes())}.csv`;
}
