// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { HOST_ID, ResearchPanel } from '../src/content/panel';
import { createStore, DEFAULT_SETTINGS, type StorageAreaLike } from '../src/lib/storage';

function memoryStore() {
  const data: Record<string, unknown> = {};
  const area: StorageAreaLike = {
    async get(keys) {
      const ks = Array.isArray(keys) ? keys : [keys];
      return Object.fromEntries(ks.filter((k) => k in data).map((k) => [k, structuredClone(data[k])]));
    },
    async set(items) {
      Object.assign(data, structuredClone(items));
    },
  };
  return createStore(area);
}

function setup() {
  document.getElementById(HOST_ID)?.remove();
  const store = memoryStore();
  const panel = new ResearchPanel({ site: 'mercari', store, settings: DEFAULT_SETTINGS, onRefresh: () => {} });
  panel.mount();
  const root = panel.host.shadowRoot!;
  const q = <T extends Element>(ref: string) => root.querySelector(`[data-ref="${ref}"]`) as T;
  return { panel, store, root, q };
}

const product = { site: 'mercari' as const, title: '【美品】Nintendo Switch 有機EL', price: 30000, url: 'https://jp.mercari.com/item/m1' };

describe('ResearchPanel', () => {
  it('renders inside an open shadow root with its own styles', () => {
    const { panel, root } = setup();
    expect(document.getElementById(HOST_ID)).toBe(panel.host);
    expect(root.mode).toBe('open');
    expect(root.querySelector('style')?.textContent).toContain(':host');
  });

  it('auto-fills and calculates profit with Mercari defaults', () => {
    const { panel, q } = setup();
    panel.setProduct(product, 'ok');
    expect(q<HTMLInputElement>('sell').value).toBe('30000');
    q<HTMLInputElement>('cost').value = '20000';
    q<HTMLInputElement>('cost').dispatchEvent(new Event('input'));
    // 30000 - 3000 fee - 210 nekopos - 20000 = 6790
    expect(q('profit').textContent).toBe('¥6,790');
    expect(q('profit').classList.contains('positive')).toBe(true);
    expect(q('margin').textContent).toBe('22.6%');
    expect(q<HTMLDivElement>('notice').hidden).toBe(true);
  });

  it('builds five search links from the cleaned title', () => {
    const { panel, q } = setup();
    panel.setProduct(product, 'ok');
    const links = Array.from(q('links').querySelectorAll('a'));
    expect(links).toHaveLength(5);
    expect(new URL(links[0].href).searchParams.get('keyword')).toBe('Nintendo Switch 有機EL');
    expect(links.every((a) => a.target === '_blank' && a.rel.includes('noopener'))).toBe(true);
  });

  it('shows a manual-entry notice when extraction fails', () => {
    const { panel, q } = setup();
    panel.setProduct({ ...product, price: null }, 'partial');
    expect(q<HTMLDivElement>('notice').hidden).toBe(false);
    expect(q('notice').textContent).toContain('価格');
    expect(q('profit').textContent).toBe('—');
  });

  it('keeps a manually edited price until the item changes', () => {
    const { panel, q } = setup();
    panel.setProduct(product, 'ok');
    const sell = q<HTMLInputElement>('sell');
    sell.value = '28000';
    sell.dispatchEvent(new Event('input'));
    panel.setProduct(product, 'ok'); // same item re-extracted
    expect(sell.value).toBe('28000');
    panel.setProduct({ ...product, url: 'https://jp.mercari.com/item/m2', price: 5000 }, 'ok');
    expect(sell.value).toBe('5000');
  });

  it('shows the custom inputs only for custom presets', () => {
    const { panel, q } = setup();
    panel.setProduct(product, 'ok');
    expect(q<HTMLElement>('feeCustomWrap').hidden).toBe(true);
    const fee = q<HTMLSelectElement>('fee');
    fee.value = 'amazon';
    fee.dispatchEvent(new Event('change'));
    expect(q<HTMLElement>('feeCustomWrap').hidden).toBe(false);
  });

  it('saves the current item to the research list', async () => {
    const { panel, q, store } = setup();
    panel.setProduct(product, 'ok');
    q<HTMLTextAreaElement>('memo').value = '箱あり';
    q<HTMLButtonElement>('save').click();
    await new Promise((r) => setTimeout(r, 0));
    const items = await store.getItems();
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ site: 'mercari', sellPrice: 30000, fee: 3000, shipping: 210, memo: '箱あり', url: product.url });
    expect(q('status').textContent).toContain('保存しました');
  });

  it('collapses to a pill and expands again', () => {
    const { panel, q } = setup();
    panel.setProduct(product, 'ok');
    q<HTMLButtonElement>('collapse').click();
    expect(q<HTMLElement>('panel').hidden).toBe(true);
    expect(q<HTMLElement>('pill').hidden).toBe(false);
    expect(q('pillText').textContent).toContain('¥');
    q<HTMLButtonElement>('pill').click();
    expect(q<HTMLElement>('panel').hidden).toBe(false);
  });
});
