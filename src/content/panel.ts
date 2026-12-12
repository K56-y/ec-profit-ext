/** Floating research panel rendered inside a Shadow DOM (bottom-right, collapsible). */
import type { ProductInfo } from '../extractors';
import { cleanTitle, parsePrice } from '../lib/parsePrice';
import {
  calculateProfit,
  FEE_PRESETS,
  findFeePreset,
  findShippingPreset,
  formatPercent,
  formatYen,
  profitTone,
  resolveFeeRate,
  resolveShipping,
  SHIPPING_PRESETS,
  type SiteId,
} from '../lib/profit';
import { buildSearchLinks } from '../lib/searchUrls';
import { newItemId, type Settings, type Store } from '../lib/storage';
import { SITE_LABELS, type ResearchItem } from '../lib/types';
import css from './panel.css?inline';

export const HOST_ID = 'ec-profit-research-helper-host';

export type ExtractState = 'loading' | 'ok' | 'partial';

const TEMPLATE = /* html */ `
<div class="root">
  <button class="pill" part="pill" data-ref="pill" type="button" title="パネルを開く" hidden>
    <span class="dot"></span><span data-ref="pillText">利益リサーチ</span>
  </button>
  <section class="panel" data-ref="panel" aria-label="利益リサーチ">
    <header class="header">
      <span class="brand">利益リサーチ</span>
      <span class="badge" data-ref="site"></span>
      <span class="spacer"></span>
      <button class="icon-btn" data-ref="refresh" type="button" title="ページから再取得" aria-label="再取得">↻</button>
      <button class="icon-btn" data-ref="collapse" type="button" title="最小化" aria-label="最小化">–</button>
    </header>
    <div class="body">
      <div class="notice" data-ref="notice" hidden></div>
      <label>商品名（編集可）
        <input data-ref="title" type="text" autocomplete="off" />
      </label>
      <div class="row">
        <label>販売価格（円）
          <input data-ref="sell" type="text" inputmode="numeric" autocomplete="off" placeholder="0" />
        </label>
        <label>仕入れ値（円）
          <input data-ref="cost" type="text" inputmode="numeric" autocomplete="off" placeholder="0" />
        </label>
      </div>
      <div class="row">
        <label>手数料
          <select data-ref="fee"></select>
        </label>
        <label class="custom" data-ref="feeCustomWrap">手数料率（%）
          <input data-ref="feeCustom" type="text" inputmode="decimal" autocomplete="off" />
        </label>
      </div>
      <div class="row">
        <label>送料
          <select data-ref="ship"></select>
        </label>
        <label class="custom" data-ref="shipCustomWrap">送料（円）
          <input data-ref="shipCustom" type="text" inputmode="numeric" autocomplete="off" />
        </label>
      </div>
      <div class="row">
        <label>梱包費（円）
          <input data-ref="pack" type="text" inputmode="numeric" autocomplete="off" placeholder="0" />
        </label>
        <span></span>
      </div>
      <div class="results" aria-live="polite">
        <div class="metric"><span class="k">純利益</span><span class="v" data-ref="profit">—</span></div>
        <div class="metric"><span class="k">利益率</span><span class="v" data-ref="margin">—</span></div>
        <div class="metric"><span class="k">ROI</span><span class="v" data-ref="roi">—</span></div>
        <div class="fee-line" data-ref="feeLine"></div>
      </div>
      <div class="section-title">相場を横断検索</div>
      <div class="links" data-ref="links"></div>
      <label>メモ
        <textarea data-ref="memo" rows="2"></textarea>
      </label>
      <button class="btn" data-ref="save" type="button">リサーチリストに保存</button>
      <div class="status" data-ref="status" role="status"></div>
    </div>
  </section>
</div>`;

type Refs = {
  pill: HTMLButtonElement;
  pillText: HTMLSpanElement;
  panel: HTMLElement;
  site: HTMLSpanElement;
  refresh: HTMLButtonElement;
  collapse: HTMLButtonElement;
  notice: HTMLDivElement;
  title: HTMLInputElement;
  sell: HTMLInputElement;
  cost: HTMLInputElement;
  fee: HTMLSelectElement;
  feeCustomWrap: HTMLLabelElement;
  feeCustom: HTMLInputElement;
  ship: HTMLSelectElement;
  shipCustomWrap: HTMLLabelElement;
  shipCustom: HTMLInputElement;
  pack: HTMLInputElement;
  profit: HTMLSpanElement;
  margin: HTMLSpanElement;
  roi: HTMLSpanElement;
  feeLine: HTMLDivElement;
  links: HTMLDivElement;
  memo: HTMLTextAreaElement;
  save: HTMLButtonElement;
  status: HTMLDivElement;
};

function num(input: HTMLInputElement): number {
  return parsePrice(input.value) ?? 0;
}

function decimal(input: HTMLInputElement): number {
  const n = Number(input.value.normalize('NFKC').replace(/[%\s,]/g, ''));
  return Number.isFinite(n) ? n : 0;
}

export interface PanelOptions {
  site: SiteId;
  store: Store;
  settings: Settings;
  onRefresh: () => void;
}

export class ResearchPanel {
  readonly host: HTMLElement;
  private readonly r: Refs;
  private readonly opts: PanelOptions;
  private product: ProductInfo | null = null;
  private sellEdited = false;
  private titleEdited = false;
  private statusTimer: number | undefined;

  constructor(opts: PanelOptions) {
    this.opts = opts;
    this.host = document.createElement('div');
    this.host.id = HOST_ID;
    // Host element styles: fixed in the corner, above everything, immune to page layout.
    this.host.style.cssText =
      'all:initial;position:fixed;right:16px;bottom:16px;z-index:2147483647;display:block;';

    const shadow = this.host.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = css;
    const tpl = document.createElement('template');
    tpl.innerHTML = TEMPLATE; // static markup only — page data is always set via textContent / value
    shadow.append(style, tpl.content.cloneNode(true));

    const refs = {} as Record<string, Element>;
    shadow.querySelectorAll('[data-ref]').forEach((el) => {
      refs[(el as HTMLElement).dataset.ref!] = el;
    });
    this.r = refs as unknown as Refs;

    this.buildSelects();
    this.applySettings(opts.settings);
    this.r.site.textContent = SITE_LABELS[opts.site];
    this.bind();
    this.setCollapsed(opts.settings.panelCollapsed, false);
    this.recalc();
  }

  mount(): void {
    if (!this.host.isConnected) document.documentElement.appendChild(this.host);
  }

  destroy(): void {
    this.host.remove();
  }

  setVisible(visible: boolean): void {
    this.host.style.display = visible ? 'block' : 'none';
  }

  /** Apply freshly extracted product info. A different URL resets per-item inputs. */
  setProduct(info: ProductInfo, state: ExtractState): void {
    const isNewItem = !this.product || this.product.url !== info.url;
    if (isNewItem) {
      this.sellEdited = false;
      this.titleEdited = false;
      this.r.cost.value = '';
      this.r.memo.value = '';
      this.setStatus('');
    }
    this.product = info;
    if (!this.titleEdited) this.r.title.value = info.title;
    if (!this.sellEdited) this.r.sell.value = info.price !== null ? String(info.price) : '';

    if (state === 'loading') {
      this.showNotice('商品情報を読み込み中…');
    } else if (!info.title || info.price === null) {
      const missing = [!info.title && '商品名', info.price === null && '価格'].filter(Boolean).join('・');
      this.showNotice(`${missing}を自動取得できませんでした。手動で入力してください。`);
    } else {
      this.showNotice('');
    }
    this.recalc();
  }

  private buildSelects(): void {
    const opt = (label: string, value: string) => {
      const o = document.createElement('option');
      o.textContent = label;
      o.value = value;
      return o;
    };
    for (const p of FEE_PRESETS) this.r.fee.append(opt(p.label, p.id));
    for (const p of SHIPPING_PRESETS) this.r.ship.append(opt(p.label, p.id));
  }

  private applySettings(s: Settings): void {
    this.r.fee.value = findFeePreset(s.feePresetBySite[this.opts.site]).id;
    this.r.feeCustom.value = String(s.customFeePercent);
    this.r.ship.value = findShippingPreset(s.shippingPresetId).id;
    this.r.shipCustom.value = s.customShipping ? String(s.customShipping) : '';
    this.r.pack.value = s.packaging ? String(s.packaging) : '';
  }

  private bind(): void {
    const { r } = this;
    const recalc = () => this.recalc();
    r.sell.addEventListener('input', () => {
      this.sellEdited = true;
      recalc();
    });
    r.title.addEventListener('input', () => {
      this.titleEdited = true;
      recalc();
    });
    for (const el of [r.cost, r.feeCustom, r.shipCustom, r.pack]) el.addEventListener('input', recalc);
    for (const el of [r.fee, r.ship]) el.addEventListener('change', recalc);

    r.collapse.addEventListener('click', () => this.setCollapsed(true, true));
    r.pill.addEventListener('click', () => this.setCollapsed(false, true));
    r.refresh.addEventListener('click', () => {
      this.sellEdited = false;
      this.titleEdited = false;
      this.opts.onRefresh();
    });
    r.save.addEventListener('click', () => void this.save());

    // Keep page keyboard shortcuts (e.g. Amazon / Mercari hotkeys) from firing while typing.
    for (const type of ['keydown', 'keyup', 'keypress'] as const) {
      r.panel.addEventListener(type, (e) => e.stopPropagation());
    }
  }

  private setCollapsed(collapsed: boolean, persist: boolean): void {
    this.r.panel.hidden = collapsed;
    this.r.pill.hidden = !collapsed;
    if (persist) void this.opts.store.saveSettings({ panelCollapsed: collapsed }).catch(() => {});
  }

  private current() {
    const { r } = this;
    const feeRate = resolveFeeRate(r.fee.value, decimal(r.feeCustom));
    const shipping = resolveShipping(r.ship.value, num(r.shipCustom));
    const input = {
      sellPrice: num(r.sell),
      costPrice: num(r.cost),
      feeRate,
      shipping,
      packaging: num(r.pack),
    };
    return { input, result: calculateProfit(input) };
  }

  private recalc(): void {
    const { r } = this;
    r.feeCustomWrap.hidden = findFeePreset(r.fee.value).rate !== null;
    r.shipCustomWrap.hidden = findShippingPreset(r.ship.value).cost !== null;

    const { input, result } = this.current();
    const hasPrice = input.sellPrice > 0;

    const paint = (el: HTMLElement, text: string, value: number | null) => {
      el.textContent = hasPrice ? text : '—';
      el.classList.remove('positive', 'negative');
      const tone = hasPrice ? profitTone(value) : 'neutral';
      if (tone !== 'neutral') el.classList.add(tone);
    };
    paint(r.profit, formatYen(result.netProfit), result.netProfit);
    paint(r.margin, formatPercent(result.margin), result.margin);
    paint(r.roi, formatPercent(result.roi), result.roi);
    r.feeLine.textContent = hasPrice
      ? `手数料 ${formatYen(result.fee)}（${Math.round(input.feeRate * 1000) / 10}%）・送料 ${formatYen(input.shipping)}`
      : '販売価格を入力すると利益を計算します';

    r.pillText.textContent = hasPrice ? `利益 ${formatYen(result.netProfit)}` : '利益リサーチ';
    r.pillText.className = hasPrice && profitTone(result.netProfit) !== 'neutral' ? profitTone(result.netProfit) : '';

    this.renderLinks();
  }

  private lastQuery = '';

  private renderLinks(): void {
    const query = cleanTitle(this.r.title.value);
    if (query === this.lastQuery && this.r.links.childElementCount > 0) return;
    this.lastQuery = query;
    const links = buildSearchLinks(query);
    this.r.links.replaceChildren();
    if (links.length === 0) {
      const span = document.createElement('span');
      span.className = 'empty';
      span.textContent = '商品名を入力すると検索リンクを表示します';
      this.r.links.append(span);
      return;
    }
    for (const l of links) {
      const a = document.createElement('a');
      a.href = l.url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = l.label;
      a.title = `「${query}」で検索`;
      this.r.links.append(a);
    }
  }

  private async save(): Promise<void> {
    const { r } = this;
    const { input, result } = this.current();
    const title = r.title.value.trim();
    if (!title && input.sellPrice <= 0) {
      this.setStatus('商品名か販売価格を入力してください', 'err');
      return;
    }
    const item: ResearchItem = {
      id: newItemId(),
      title: title || '(無題)',
      site: this.opts.site,
      sellPrice: input.sellPrice,
      costPrice: input.costPrice,
      shipping: input.shipping,
      packaging: input.packaging,
      feeRate: input.feeRate,
      fee: result.fee,
      profit: result.netProfit,
      margin: result.margin,
      roi: result.roi,
      url: this.product?.url ?? location.href,
      memo: r.memo.value.trim(),
      savedAt: new Date().toISOString(),
    };
    r.save.disabled = true;
    try {
      const res = await this.opts.store.addItem(item);
      if (res.ok) this.setStatus(`保存しました（${res.count}件）`, 'ok');
      else this.setStatus(`無料版の保存上限（${res.limit}件）に達しました`, 'err');
    } catch {
      this.setStatus('保存に失敗しました。ページを再読み込みしてください', 'err');
    } finally {
      r.save.disabled = false;
    }
  }

  private showNotice(text: string): void {
    this.r.notice.textContent = text;
    this.r.notice.hidden = !text;
  }

  private setStatus(text: string, tone: 'ok' | 'err' | '' = ''): void {
    this.r.status.textContent = text;
    this.r.status.className = `status ${tone}`;
    window.clearTimeout(this.statusTimer);
    if (text && tone === 'ok') this.statusTimer = window.setTimeout(() => this.setStatus(''), 3000);
  }
}
