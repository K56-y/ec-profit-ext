import { amazonExtractor } from './amazon';
import type { Extractor } from './common';
import { mercariExtractor } from './mercari';
import { yahooExtractor } from './yahoo';

export type { Extractor, ProductInfo } from './common';

export const EXTRACTORS: readonly Extractor[] = [mercariExtractor, yahooExtractor, amazonExtractor];

export function extractorFor(url: URL): Extractor | null {
  return EXTRACTORS.find((e) => e.matchesHost(url)) ?? null;
}
