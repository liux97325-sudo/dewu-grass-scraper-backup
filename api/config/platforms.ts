import 'dotenv/config';
import path from 'path';

function booleanFromEnv(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined) return fallback;
  return ['1', 'true', 'yes', 'on'].includes(value.toLowerCase());
}

function numberFromEnv(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export const platformConfig = {
  xiaohongshu: {
    enabled: booleanFromEnv(process.env.XHS_ENABLED, true),
    headless: booleanFromEnv(process.env.XHS_HEADLESS, true),
    executablePath: process.env.PUPPETEER_EXECUTABLE_PATH,
    userDataDir: process.env.XHS_USER_DATA_DIR
      ? path.resolve(process.env.XHS_USER_DATA_DIR)
      : path.resolve('data/xiaohongshu-profile'),
    cookiesPath: process.env.XHS_COOKIES_PATH
      ? path.resolve(process.env.XHS_COOKIES_PATH)
      : undefined,
    proxyServer: process.env.XHS_PROXY_SERVER,
    proxyProviderUrl: process.env.XHS_PROXY_PROVIDER_URL,
    proxyUpstreamScheme: process.env.XHS_PROXY_UPSTREAM_SCHEME || 'http',
    proxyTtlMs: numberFromEnv(process.env.XHS_PROXY_TTL_SECONDS, 30) * 1_000,
    proxyRefreshMarginMs: numberFromEnv(process.env.XHS_PROXY_REFRESH_MARGIN_SECONDS, 5) * 1_000,
    proxyProviderTimeoutMs: numberFromEnv(process.env.XHS_PROXY_PROVIDER_TIMEOUT_MS, 10_000),
    localProxyPort: numberFromEnv(process.env.XHS_LOCAL_PROXY_PORT, 39_001),
    proxyAllowInsecureCertificates: booleanFromEnv(
      process.env.XHS_PROXY_ALLOW_INSECURE_CERTIFICATES,
      false,
    ),
    assetsDir: path.resolve(process.env.SCRAPED_ASSETS_DIR || 'data/scraped-assets'),
    assetsPublicPath: '/scraped-assets',
    timeoutMs: numberFromEnv(process.env.XHS_TIMEOUT_MS, 30_000),
    searchResultsTimeoutMs: numberFromEnv(process.env.XHS_SEARCH_RESULTS_TIMEOUT_MS, 30_000),
    taskCooldownMs: numberFromEnv(process.env.XHS_TASK_COOLDOWN_MS, 90_000),
    scrollDelayMs: numberFromEnv(process.env.XHS_SCROLL_DELAY_MS, 5_000),
    maxScrolls: numberFromEnv(process.env.XHS_MAX_SCROLLS, 3),
    maxResultsPerTask: numberFromEnv(process.env.XHS_MAX_RESULTS_PER_TASK, 8),
    detailPageDelayMs: numberFromEnv(process.env.XHS_DETAIL_PAGE_DELAY_MS, 5_000),
    cardDelayMs: numberFromEnv(process.env.XHS_CARD_DELAY_MS, 7_000),
    imageDelayMs: numberFromEnv(process.env.XHS_IMAGE_DELAY_MS, 1_500),
    sessionResetMs: numberFromEnv(process.env.XHS_SESSION_RESET_DAYS, 6) * 24 * 60 * 60 * 1000,
  },
  dewu: {
    enabled: booleanFromEnv(process.env.DEWU_ENABLED, false),
    appiumServerUrl: process.env.DEWU_APPIUM_SERVER_URL || 'http://127.0.0.1:4723',
    deviceName: process.env.DEWU_DEVICE_NAME,
    platformVersion: process.env.DEWU_PLATFORM_VERSION,
    udid: process.env.DEWU_UDID,
    appPackage: process.env.DEWU_APP_PACKAGE || 'com.shizhuang.duapp',
    appActivity: process.env.DEWU_APP_ACTIVITY,
  },
};

export type PlatformName = keyof typeof platformConfig;
