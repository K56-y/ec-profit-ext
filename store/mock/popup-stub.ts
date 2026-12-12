// Fake chrome.storage for rendering the real popup outside the extension (screenshots only).
import { SAMPLE_ITEMS } from './sample-items';

const data: Record<string, unknown> = { researchItems: SAMPLE_ITEMS };

(globalThis as unknown as { chrome: unknown }).chrome = {
  runtime: { id: 'screenshot-mock' },
  storage: {
    local: {
      async get(keys: string | string[]) {
        const ks = Array.isArray(keys) ? keys : [keys];
        return Object.fromEntries(ks.filter((k) => k in data).map((k) => [k, data[k]]));
      },
      async set(items: Record<string, unknown>) {
        Object.assign(data, items);
      },
    },
    onChanged: { addListener() {} },
  },
};
