import { platformConfig } from '../../config/platforms.js';
import type { PlatformScraper } from './types.js';

export class DewuScraper implements PlatformScraper {
  async scrape(): Promise<never> {
    if (!platformConfig.dewu.enabled) {
      throw new Error('得物采集尚未启用：手机连接完成后再设置 DEWU_ENABLED=true');
    }

    throw new Error(
      '得物 Appium/ADB 采集器已预留配置，等待手机完成设置后实现设备端采集流程',
    );
  }
}
