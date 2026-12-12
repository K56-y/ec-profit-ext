/**
 * Content script entry. Picks the site extractor, mounts a single Shadow-DOM panel, and follows
 * SPA navigation (Mercari etc.) by polling location.href — re-extracting on every product change
 * without ever creating a second panel.
 */
import { extractorFor, type Extractor, type ProductInfo } from '../extractors';
import { chromeStore, DEFAULT_SETTINGS } from '../lib/storage';
import { HOST_ID, ResearchPanel } from './panel';

const GUARD = '__ecProfitResearchHelperLoaded__';
const URL_POLL_MS = 700;
/** Retry schedule while the SPA is still rendering the product (ms after navigation). */
const RETRY_AT_MS = [0, 250, 600, 1000, 1600, 2400, 3500, 5000, 7000];
/** During this window after a route change, data identical to the previous item is treated as stale. */
const STALE_WINDOW_MS = 2500;

const sleep = (ms: number) => new Promise<void>((res) => setTimeout(res, ms));

function contextAlive(): boolean {
  try {
    return Boolean(chrome.runtime?.id);
  } catch {
    return false;
  }
}

function signature(p: ProductInfo | null): string {
  return p ? `${p.title}\u0000${p.price ?? ''}` : '';
}

async function main(ext: Extractor): Promise<void> {
  // Remove any orphaned panel left by a previous (reloaded / updated) extension instance.
  document.getElementById(HOST_ID)?.remove();

  const store = chromeStore();
  const settings = await store.getSettings().catch(() => DEFAULT_SETTINGS);

  let panel: ResearchPanel | null = null;
  let lastUrl = '';
  let runId = 0;
  let lastProduct: ProductInfo | null = null;

  const ensurePanel = (): ResearchPanel => {
    if (!panel) {
      panel = new ResearchPanel({
        site: ext.site,
        store,
        settings,
        onRefresh: () => void extract(false),
      });
    }
    panel.mount();
    return panel;
  };

  async function extract(isNavigation: boolean): Promise<void> {
    const url = new URL(location.href);
    const id = ++runId;
    if (!ext.isProductPage(url)) {
      panel?.setVisible(false);
      return;
    }
    const p = ensurePanel();
    p.setVisible(true);

    const prevSig = isNavigation ? signature(lastProduct) : '';
    const started = Date.now();
    const schedule = isNavigation ? RETRY_AT_MS : [0];

    for (let i = 0; i < schedule.length; i++) {
      const wait = schedule[i] - (Date.now() - started);
      if (wait > 0) await sleep(wait);
      if (id !== runId) return; // a newer navigation took over

      const info = ext.extract(document, url);
      const complete = Boolean(info.title) && info.price !== null;
      const stale = prevSig !== '' && signature(info) === prevSig && Date.now() - started < STALE_WINDOW_MS;
      const last = i === schedule.length - 1;

      if ((complete && !stale) || last) {
        lastProduct = info;
        p.setProduct(info, complete ? 'ok' : 'partial');
        return;
      }
      if (!stale) p.setProduct(info, 'loading');
    }
  }

  const tick = () => {
    if (!contextAlive()) {
      // Extension was reloaded/removed: this script is orphaned — clean up and stop.
      window.clearInterval(timer);
      panel?.destroy();
      return;
    }
    if (location.href !== lastUrl) {
      lastUrl = location.href;
      void extract(true);
    } else if (panel && !panel.host.isConnected && ext.isProductPage(new URL(location.href))) {
      panel.mount(); // SPA re-rendered <html>/<body> and dropped our host
    }
  };

  const timer = window.setInterval(tick, URL_POLL_MS);
  window.addEventListener('popstate', tick);
  tick();
}

(() => {
  const w = window as unknown as Record<string, unknown>;
  if (w[GUARD]) return;
  w[GUARD] = true;
  const ext = extractorFor(new URL(location.href));
  if (ext) void main(ext);
})();
