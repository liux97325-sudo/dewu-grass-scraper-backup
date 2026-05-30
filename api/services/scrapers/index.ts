import type { PlatformName } from '../../config/platforms.js';
import { DewuScraper } from './dewu.js';
import type { PlatformScraper } from './types.js';
import { XiaohongshuScraper } from './xiaohongshu.js';

export function createScraper(platform: PlatformName): PlatformScraper {
  switch (platform) {
    case 'xiaohongshu':
      return new XiaohongshuScraper();
    case 'dewu':
      return new DewuScraper();
  }
}
