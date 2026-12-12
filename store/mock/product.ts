// Mounts the real ResearchPanel (same code as the content script) with an in-memory store.
import { ResearchPanel } from '../../src/content/panel';
import { createStore, DEFAULT_SETTINGS } from '../../src/lib/storage';

const data: Record<string, unknown> = {};
const store = createStore({
  async get(keys) {
    const ks = Array.isArray(keys) ? keys : [keys];
    return Object.fromEntries(ks.filter((k) => k in data).map((k) => [k, data[k]]));
  },
  async set(items) {
    Object.assign(data, items);
  },
});

const panel = new ResearchPanel({
  site: 'mercari',
  store,
  settings: { ...DEFAULT_SETTINGS, shippingPresetId: 'compact' },
  onRefresh() {},
});
panel.host.style.zoom = '1.08';
panel.mount();
panel.setProduct(
  {
    site: 'mercari',
    title: document.querySelector('h1')!.textContent!,
    price: 18800,
    url: 'https://example.com/item/1',
  },
  'ok',
);

const root = panel.host.shadowRoot!;
const set = (ref: string, value: string) => {
  const el = root.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[data-ref="${ref}"]`)!;
  el.value = value;
  el.dispatchEvent(new Event('input'));
};
set('cost', '9800');
set('memo', 'リサイクルショップで仕入れ・箱あり');
