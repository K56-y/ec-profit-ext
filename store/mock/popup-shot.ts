// Renders the "CSV preview" sheet from the same rows the real CSV export would produce.
import { csvFileName, EXPORT_COLUMNS } from '../../src/lib/export';
import { formatPercent, formatYen } from '../../src/lib/profit';
import { SITE_LABELS } from '../../src/lib/types';
import { SAMPLE_ITEMS } from './sample-items';

document.getElementById('csvName')!.textContent = csvFileName(new Date(2026, 11, 12, 15, 30));

const table = document.getElementById('sheet') as HTMLTableElement;
const head = table.insertRow();
const cols = ['サイト', '商品名', '販売価格', '純利益', '利益率(%)'];
// Sanity: these are real export column headers.
for (const c of cols) if (!EXPORT_COLUMNS.some((e) => e.header === c)) throw new Error(`unknown column ${c}`);

for (const label of ['', 'A', 'B', 'C', 'D', 'E']) {
  const th = document.createElement('th');
  th.textContent = label;
  head.append(th);
}
const addRow = (n: string, cells: [string, string][]) => {
  const tr = table.insertRow();
  const no = tr.insertCell();
  no.className = 'rowno';
  no.textContent = n;
  for (const [text, cls] of cells) {
    const td = tr.insertCell();
    td.textContent = text;
    td.className = cls;
  }
};
addRow('1', cols.map((c) => [c, ''] as [string, string]));
SAMPLE_ITEMS.slice(0, 5).forEach((it, i) =>
  addRow(String(i + 2), [
    [SITE_LABELS[it.site], ''],
    [it.title, 't'],
    [formatYen(it.sellPrice).replace('¥', ''), 'num'],
    [String(it.profit), 'num pos'],
    [formatPercent(it.margin).replace('%', ''), 'num'],
  ]),
);
