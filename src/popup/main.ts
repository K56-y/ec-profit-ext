import { csvFileName, formatDateTime, toCsv, toTsv } from '../lib/export';
import { FREE_TIER_ITEM_LIMIT, getLicenseStatus } from '../lib/license';
import { FEE_PRESETS, formatPercent, formatYen, profitTone, SHIPPING_PRESETS, type SiteId } from '../lib/profit';
import { chromeStore, ITEMS_KEY, totalProfit, type Settings } from '../lib/storage';
import { SITE_LABELS, type ResearchItem } from '../lib/types';
import './popup.css';

const store = chromeStore();
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const rowsEl = $<HTMLTableSectionElement>('rows');
const emptyEl = $<HTMLParagraphElement>('empty');
const countEl = $<HTMLSpanElement>('count');
const totalEl = $<HTMLSpanElement>('total');
const toastEl = $<HTMLDivElement>('toast');
const csvBtn = $<HTMLButtonElement>('csv');
const tsvBtn = $<HTMLButtonElement>('tsv');
const clearBtn = $<HTMLButtonElement>('clear');
const form = $<HTMLFormElement>('settings');

let items: ResearchItem[] = [];
let toastTimer: number | undefined;

function toast(msg: string, isError = false): void {
  toastEl.textContent = msg;
  toastEl.className = `toast${isError ? ' err' : ''}`;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => (toastEl.textContent = ''), 2500);
}

function td(text: string, className = ''): HTMLTableCellElement {
  const cell = document.createElement('td');
  cell.textContent = text;
  if (className) cell.className = className;
  return cell;
}

function safeHref(url: string): string | null {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : null;
  } catch {
    return null;
  }
}

function render(): void {
  rowsEl.replaceChildren();
  for (const item of items) {
    const tr = document.createElement('tr');
    tr.append(td(formatDateTime(item.savedAt)), td(SITE_LABELS[item.site] ?? item.site));

    const titleCell = document.createElement('td');
    titleCell.className = 'title';
    const href = safeHref(item.url);
    const a = document.createElement(href ? 'a' : 'span');
    a.textContent = item.title;
    if (href && a instanceof HTMLAnchorElement) {
      a.href = href;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.title = item.title;
    }
    titleCell.append(a);
    if (item.memo) {
      const memo = document.createElement('div');
      memo.className = 'memo';
      memo.textContent = item.memo;
      titleCell.append(memo);
    }
    tr.append(titleCell);

    const tone = (v: number | null) => {
      const t = profitTone(v);
      return t === 'neutral' ? 'num' : `num ${t}`;
    };
    tr.append(
      td(formatYen(item.sellPrice), 'num'),
      td(formatYen(item.costPrice), 'num'),
      td(formatYen(item.profit), tone(item.profit)),
      td(formatPercent(item.margin), tone(item.margin)),
      td(formatPercent(item.roi), tone(item.roi)),
    );

    const delCell = document.createElement('td');
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'del';
    del.textContent = '×';
    del.title = '削除';
    del.setAttribute('aria-label', `${item.title} を削除`);
    del.addEventListener('click', async () => {
      items = await store.deleteItem(item.id);
      render();
      toast('削除しました');
    });
    delCell.append(del);
    tr.append(delCell);
    rowsEl.append(tr);
  }

  const total = totalProfit(items);
  countEl.textContent = String(items.length);
  totalEl.textContent = formatYen(total);
  totalEl.className = `v ${profitTone(total) === 'neutral' ? '' : profitTone(total)}`;
  emptyEl.hidden = items.length > 0;
  for (const b of [csvBtn, tsvBtn, clearBtn]) b.disabled = items.length === 0;
}

function downloadCsv(): void {
  const blob = new Blob([toCsv(items)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = csvFileName();
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast('CSVをダウンロードしました');
}

async function copyTsv(): Promise<void> {
  const text = toTsv(items);
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.append(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
  toast('TSVをコピーしました。スプレッドシートに貼り付けできます');
}

// ---- settings form ----
function fillSelect(select: HTMLSelectElement, options: readonly { id: string; label: string }[]): void {
  for (const o of options) select.add(new Option(o.label, o.id));
}

const field = <T extends HTMLInputElement | HTMLSelectElement>(name: string) => form.elements.namedItem(name) as T;
const SITES: SiteId[] = ['mercari', 'yahoo', 'amazon'];

function loadSettings(s: Settings): void {
  for (const site of SITES) {
    const sel = field<HTMLSelectElement>(`fee_${site}`);
    if (!sel.options.length) fillSelect(sel, FEE_PRESETS);
    sel.value = s.feePresetBySite[site];
  }
  const ship = field<HTMLSelectElement>('shippingPresetId');
  if (!ship.options.length) fillSelect(ship, SHIPPING_PRESETS);
  ship.value = s.shippingPresetId;
  field<HTMLInputElement>('customFeePercent').value = String(s.customFeePercent);
  field<HTMLInputElement>('customShipping').value = String(s.customShipping);
  field<HTMLInputElement>('packaging').value = String(s.packaging);
}

const nonNeg = (v: string) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const feePresetBySite = Object.fromEntries(
    SITES.map((site) => [site, field<HTMLSelectElement>(`fee_${site}`).value]),
  ) as Record<SiteId, string>;
  const saved = await store.saveSettings({
    feePresetBySite,
    customFeePercent: Math.min(nonNeg(field<HTMLInputElement>('customFeePercent').value), 100),
    shippingPresetId: field<HTMLSelectElement>('shippingPresetId').value,
    customShipping: Math.round(nonNeg(field<HTMLInputElement>('customShipping').value)),
    packaging: Math.round(nonNeg(field<HTMLInputElement>('packaging').value)),
  });
  loadSettings(saved);
  toast('設定を保存しました');
});

// ---- wiring ----
csvBtn.addEventListener('click', downloadCsv);
tsvBtn.addEventListener('click', () => void copyTsv());
clearBtn.addEventListener('click', async () => {
  if (!confirm(`保存済みの ${items.length} 件をすべて削除します。元に戻せません。よろしいですか？`)) return;
  await store.clearItems();
  items = [];
  render();
  toast('すべて削除しました');
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes[ITEMS_KEY]) {
    const v = changes[ITEMS_KEY].newValue;
    items = Array.isArray(v) ? (v as ResearchItem[]) : [];
    render();
  }
});

async function init(): Promise<void> {
  const [loaded, settings, license] = await Promise.all([
    store.getItems(),
    store.getSettings(),
    getLicenseStatus(),
  ]);
  items = loaded;
  render();
  loadSettings(settings);
  $('license').textContent = license.isPro
    ? license.source === 'dev'
      ? '保存件数：無制限'
      : 'Pro'
    : `無料版：${items.length}/${FREE_TIER_ITEM_LIMIT}件`;
}

void init();
