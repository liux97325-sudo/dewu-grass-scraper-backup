import type { ProductItem } from '../../../shared/types.js';

export interface ScrapeRequest {
  keyword: string;
  limit: number;
  onProgress?: (collected: number) => void;
}

export interface PlatformScraper {
  scrape(request: ScrapeRequest): Promise<ProductItem[]>;
}
