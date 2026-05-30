import fs from 'fs/promises';
import path from 'path';
import puppeteer, { type Browser, type CookieData, type Page } from 'puppeteer';
import { platformConfig } from '../config/platforms.js';
import { xiaohongshuProxy, type XiaohongshuProxyStatus } from './xiaohongshuProxy.js';

export interface XiaohongshuSessionStatus {
  browserActive: boolean;
  loginRequired: boolean;
  qrCodeUrl?: string;
  browserStartedAt?: string;
  resetAt?: string;
  lastCheckedAt?: string;
  proxy: XiaohongshuProxyStatus;
}

const loginQrFilename = 'xiaohongshu-login-qr.png';
const loginQrDir = path.join(platformConfig.xiaohongshu.assetsDir, 'system');
const loginQrPath = path.join(loginQrDir, loginQrFilename);
const loginQrUrl = `${platformConfig.xiaohongshu.assetsPublicPath}/system/${loginQrFilename}`;

class XiaohongshuSessionManager {
  private browser?: Browser;
  private page?: Page;
  private browserStartedAt?: Date;
  private loginRequired = false;
  private qrUpdatedAt?: number;
  private lastCheckedAt?: Date;
  private queue: Promise<unknown> = Promise.resolve();

  async initialize(): Promise<void> {
    await this.ensureBrowser();
  }

  async runExclusive<T>(action: (page: Page) => Promise<T>): Promise<T> {
    const previous = this.queue;
    let release: () => void = () => undefined;
    this.queue = new Promise<void>(resolve => {
      release = resolve;
    });
    await previous;
    try {
      const page = await this.ensurePage();
      const result = await action(page);
      await this.persistCookies(page);
      return result;
    } finally {
      release();
    }
  }

  async getStatus(refresh = false): Promise<XiaohongshuSessionStatus> {
    if (refresh) {
      await this.runExclusive(async page => {
        await this.refreshLoginStatus(page);
      });
    } else {
      await this.ensureBrowser();
    }
    return this.snapshot();
  }

  async markLoginRequired(page: Page): Promise<void> {
    this.loginRequired = true;
    this.lastCheckedAt = new Date();
    await this.captureQrCode(page);
  }

  async refreshLoginStatus(page: Page): Promise<void> {
    this.lastCheckedAt = new Date();
    if (!this.loginRequired) return;
    try {
      await page.reload({ waitUntil: 'domcontentloaded', timeout: platformConfig.xiaohongshu.timeoutMs });
    } catch {
      // The next selector inspection still provides the current state.
    }
    const hasLoginPrompt = await page.evaluate(() => {
      const text = document.body.innerText;
      return text.includes('手机号登录') || text.includes('登录后查看搜索结果');
    });
    if (!hasLoginPrompt) {
      this.loginRequired = false;
      this.qrUpdatedAt = undefined;
      await this.persistCookies(page);
      await fs.rm(loginQrPath, { force: true });
      return;
    }
    await this.captureQrCode(page);
  }

  private async ensureBrowser(): Promise<Browser> {
    const expired = this.browserStartedAt &&
      Date.now() - this.browserStartedAt.getTime() >= platformConfig.xiaohongshu.sessionResetMs;
    if (expired) await this.closeBrowser();
    if (this.browser?.connected) return this.browser;

    await fs.mkdir(platformConfig.xiaohongshu.userDataDir, { recursive: true });
    const args = ['--no-sandbox', '--disable-setuid-sandbox'];
    const browserProxyUrl = await xiaohongshuProxy.getBrowserProxyUrl();
    if (browserProxyUrl) args.push(`--proxy-server=${browserProxyUrl}`);
    if (platformConfig.xiaohongshu.proxyAllowInsecureCertificates) {
      args.push('--ignore-certificate-errors');
    }
    this.browser = await puppeteer.launch({
      headless: platformConfig.xiaohongshu.headless,
      executablePath: platformConfig.xiaohongshu.executablePath,
      userDataDir: platformConfig.xiaohongshu.userDataDir,
      args,
    });
    this.browserStartedAt = new Date();
    this.page = undefined;
    return this.browser;
  }

  private async ensurePage(): Promise<Page> {
    const browser = await this.ensureBrowser();
    if (this.page && !this.page.isClosed()) return this.page;
    const pages = await browser.pages();
    this.page = pages[0] || await browser.newPage();
    this.page.setDefaultTimeout(platformConfig.xiaohongshu.timeoutMs);
    await this.page.setViewport({ width: 1440, height: 1200 });
    const cookies = await this.readCookies();
    if (cookies.length > 0) await this.page.setCookie(...cookies);
    return this.page;
  }

  private async readCookies(): Promise<CookieData[]> {
    if (!platformConfig.xiaohongshu.cookiesPath) return [];
    try {
      const cookies = JSON.parse(await fs.readFile(platformConfig.xiaohongshu.cookiesPath, 'utf8'));
      return Array.isArray(cookies) ? cookies : [];
    } catch {
      return [];
    }
  }

  private async persistCookies(page: Page): Promise<void> {
    if (!platformConfig.xiaohongshu.cookiesPath) return;
    const cookies = await page.cookies();
    await fs.mkdir(path.dirname(platformConfig.xiaohongshu.cookiesPath), { recursive: true });
    await fs.writeFile(
      platformConfig.xiaohongshu.cookiesPath,
      `${JSON.stringify(cookies, null, 2)}\n`,
      { mode: 0o600 },
    );
  }

  private async captureQrCode(page: Page): Promise<void> {
    await fs.mkdir(loginQrDir, { recursive: true });
    const selectors = [
      '.login-container .qrcode-img',
      '.login-container img',
      '.qrcode-img',
      'img[src*="qr"]',
      '.login-container canvas',
    ];
    for (const selector of selectors) {
      const qrCode = await page.$(selector);
      if (!qrCode) continue;
      await qrCode.screenshot({ path: loginQrPath });
      this.qrUpdatedAt = Date.now();
      return;
    }
    await page.screenshot({ path: loginQrPath });
    this.qrUpdatedAt = Date.now();
  }

  private snapshot(): XiaohongshuSessionStatus {
    return {
      browserActive: Boolean(this.browser?.connected),
      loginRequired: this.loginRequired,
      qrCodeUrl: this.qrUpdatedAt ? `${loginQrUrl}?v=${this.qrUpdatedAt}` : undefined,
      browserStartedAt: this.browserStartedAt?.toISOString(),
      resetAt: this.browserStartedAt
        ? new Date(this.browserStartedAt.getTime() + platformConfig.xiaohongshu.sessionResetMs).toISOString()
        : undefined,
      lastCheckedAt: this.lastCheckedAt?.toISOString(),
      proxy: xiaohongshuProxy.snapshot(),
    };
  }

  private async closeBrowser(): Promise<void> {
    await this.browser?.close();
    this.browser = undefined;
    this.page = undefined;
    this.browserStartedAt = undefined;
  }
}

export const xiaohongshuSession = new XiaohongshuSessionManager();
