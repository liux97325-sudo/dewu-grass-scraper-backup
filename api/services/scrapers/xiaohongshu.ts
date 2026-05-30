import fs from 'fs/promises';
import path from 'path';
import { type CookieData, type Page } from 'puppeteer';
import { fetch as undiciFetch } from 'undici';
import { v4 as uuidv4 } from 'uuid';
import { platformConfig } from '../../config/platforms.js';
import { xiaohongshuSession } from '../xiaohongshuSession.js';
import { xiaohongshuProxy } from '../xiaohongshuProxy.js';
import type { ProductItem } from '../../../shared/types.js';
import type { PlatformScraper, ScrapeRequest } from './types.js';

interface SearchCard {
  title: string;
  author: string;
  image?: string;
  likes: string;
  url: string;
}

interface NoteDetail {
  title?: string;
  author?: string;
  content?: string;
  images: string[];
  likes?: number;
  comments?: number;
}

const searchErrorScreenshotPath = path.join(
  platformConfig.xiaohongshu.assetsDir,
  'system',
  'xiaohongshu-search-error.png',
);

function wait(milliseconds: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, milliseconds));
}

function getNoteId(url: string): string {
  const match = url.match(/\/(?:explore|search_result)\/([^/?#]+)/);
  return match?.[1] || url;
}

function normalizeText(value?: string): string {
  return value?.replace(/\n{3,}/g, '\n\n').trim() || '';
}

function uniqueStrings(values: Array<string | undefined>): string[] {
  return [...new Set(values.filter((value): value is string => Boolean(value)))];
}

function parseCount(value: string): number {
  const normalized = value.replace(/,/g, '').trim();
  const match = normalized.match(/([\d.]+)\s*(万|w|k)?/i);
  if (!match) return 0;
  const amount = Number(match[1]);
  if (!Number.isFinite(amount)) return 0;
  const unit = match[2]?.toLowerCase();
  if (unit === '万' || unit === 'w') return Math.round(amount * 10_000);
  if (unit === 'k') return Math.round(amount * 1_000);
  return Math.round(amount);
}

async function readCookies(cookiesPath?: string): Promise<CookieData[]> {
  if (!cookiesPath) return [];
  const content = await fs.readFile(cookiesPath, 'utf8');
  const cookies = JSON.parse(content);
  if (!Array.isArray(cookies)) {
    throw new Error('XHS_COOKIES_PATH 必须指向 JSON cookie 数组');
  }
  return cookies;
}

function getImageExtension(contentType: string | null, url: string): string {
  if (contentType?.includes('image/png')) return 'png';
  if (contentType?.includes('image/jpeg')) return 'jpg';
  if (contentType?.includes('image/gif')) return 'gif';
  if (contentType?.includes('image/avif')) return 'avif';
  if (contentType?.includes('image/webp')) return 'webp';
  const extension = new URL(url).pathname.match(/\.(png|jpe?g|gif|avif|webp)$/i)?.[1];
  return extension?.toLowerCase().replace('jpeg', 'jpg') || 'webp';
}

function getPublicAssetUrl(noteId: string, filename: string): string {
  return `${platformConfig.xiaohongshu.assetsPublicPath}/xiaohongshu/${noteId}/${filename}`;
}

async function downloadImage(
  url: string,
  noteDir: string,
  basename: string,
  cookies: CookieData[],
  referer: string,
): Promise<string> {
  const response = await undiciFetch(url, {
    dispatcher: await xiaohongshuProxy.getDispatcher(),
    headers: {
      Cookie: cookies.map(cookie => `${cookie.name}=${cookie.value}`).join('; '),
      Referer: referer,
      'User-Agent':
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 ' +
        '(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    },
  });
  if (!response.ok) throw new Error(`图片下载失败：HTTP ${response.status}`);
  const contentType = response.headers.get('content-type');
  if (!contentType?.startsWith('image/')) throw new Error('图片下载失败：响应不是图片');
  const extension = getImageExtension(contentType, url);
  const filename = `${basename}.${extension}`;
  await fs.writeFile(path.join(noteDir, filename), Buffer.from(await response.arrayBuffer()));
  return filename;
}

async function screenshotImage(
  page: Page,
  url: string,
  noteDir: string,
  basename: string,
): Promise<string> {
  const imagePage = await page.browser().newPage();
  try {
    await imagePage.goto(url, {
      waitUntil: 'domcontentloaded',
      timeout: platformConfig.xiaohongshu.timeoutMs,
    });
    const image = await imagePage.waitForSelector('img');
    if (!image) throw new Error('浏览器未显示图片');
    const filename = `${basename}.png`;
    await image.screenshot({ path: path.join(noteDir, filename) });
    return filename;
  } finally {
    await imagePage.close();
  }
}

async function saveImages(
  page: Page,
  noteId: string,
  imageUrls: string[],
  cookies: CookieData[],
  referer: string,
): Promise<string[]> {
  const noteDir = path.join(
    platformConfig.xiaohongshu.assetsDir,
    'xiaohongshu',
    noteId,
  );
  await fs.rm(noteDir, { recursive: true, force: true });
  await fs.mkdir(noteDir, { recursive: true });

  const savedImages: string[] = [];
  for (const [index, imageUrl] of uniqueStrings(imageUrls).entries()) {
    const basename = String(index + 1).padStart(2, '0');
    try {
      const filename = await downloadImage(imageUrl, noteDir, basename, cookies, referer);
      savedImages.push(getPublicAssetUrl(noteId, filename));
    } catch {
      try {
        const filename = await screenshotImage(page, imageUrl, noteDir, basename);
        savedImages.push(getPublicAssetUrl(noteId, filename));
      } catch {
        // A single unavailable image should not discard the rest of the note.
      }
    }
    await wait(platformConfig.xiaohongshu.imageDelayMs);
  }
  return savedImages;
}

async function extractNoteDetail(page: Page, noteId: string): Promise<NoteDetail> {
  await wait(platformConfig.xiaohongshu.detailPageDelayMs);
  return page.evaluate(currentNoteId => {
    type UnknownRecord = Record<string, unknown>;
    const isRecord = (value: unknown): value is UnknownRecord =>
      typeof value === 'object' && value !== null;
    const readString = (value: unknown): string | undefined =>
      typeof value === 'string' && value.trim() ? value.trim() : undefined;
    const collectImageUrls = (value: unknown): string[] => {
      if (!value) return [];
      if (typeof value === 'string') return /^https?:\/\//.test(value) ? [value] : [];
      if (Array.isArray(value)) return value.flatMap(collectImageUrls);
      if (!isRecord(value)) return [];
      const preferredKeys = [
        'urlDefault', 'urlPre', 'url', 'src', 'traceId', 'infoList', 'imageScene',
      ];
      return preferredKeys.flatMap(key => collectImageUrls(value[key]));
    };

    const candidates: UnknownRecord[] = [];
    const seen = new Set<unknown>();
    const visit = (value: unknown, depth = 0) => {
      if (!isRecord(value) || seen.has(value) || depth > 12) return;
      seen.add(value);
      const id = readString(value.noteId) || readString(value.id);
      if (id === currentNoteId) candidates.push(value);
      for (const nested of Object.values(value)) visit(nested, depth + 1);
    };
    visit((window as unknown as { __INITIAL_STATE__?: unknown }).__INITIAL_STATE__);

    const note = candidates.sort((left, right) => {
      const score = (value: UnknownRecord) =>
        Number(Boolean(value.desc)) * 4 +
        Number(Array.isArray(value.imageList)) * 3 +
        Number(Boolean(value.title)) * 2;
      return score(right) - score(left);
    })[0];

    const title =
      readString(note?.title) ||
      document.querySelector<HTMLElement>('#detail-title, .note-content .title, .note-scroller .title')
        ?.innerText.trim();
    const content =
      readString(note?.desc) ||
      document.querySelector<HTMLElement>('#detail-desc, .note-content .desc, .note-scroller .desc')
        ?.innerText.trim();
    const user = isRecord(note?.user) ? note.user : undefined;
    const interactInfo = isRecord(note?.interactInfo) ? note.interactInfo : undefined;
    const stateImages = collectImageUrls(note?.imageList);
    const domImages = Array.from(
      document.querySelectorAll<HTMLImageElement>(
        '.swiper-slide img, img.note-slider-img, .note-slider-img img, .carousel img, .note-content img',
      ),
    )
      .filter(image => image.naturalWidth >= 200 && image.naturalHeight >= 200)
      .map(image => image.currentSrc || image.src);

    return {
      title,
      author: readString(user?.nickname),
      content,
      images: [...new Set((domImages.length > 0 ? domImages : stateImages)
        .filter(url => /^https?:\/\//.test(url)))],
      likes: Number(interactInfo?.likedCount) || undefined,
      comments: Number(interactInfo?.commentCount) || undefined,
    };
  }, noteId);
}

async function openDetailFromSearch(page: Page, noteId: string): Promise<boolean> {
  const clicked = await page.evaluate(currentNoteId => {
    const anchors = Array.from(
      document.querySelectorAll<HTMLAnchorElement>('a[href*="/explore/"], a[href*="/search_result/"]'),
    );
    const anchor = anchors.find(candidate => {
      const match = candidate.href.match(/\/(?:explore|search_result)\/([^/?#]+)/);
      return (match?.[1] || candidate.href) === currentNoteId;
    });
    const card = anchor?.closest<HTMLElement>('section.note-item') ||
      anchor?.closest<HTMLElement>('.note-item');
    if (!card) return false;
    card.click();
    return true;
  }, noteId);
  if (!clicked) return false;
  await page.waitForSelector('#detail-desc, .note-content .desc');
  return true;
}

async function closeDetail(page: Page): Promise<void> {
  try {
    await page.goBack({ waitUntil: 'domcontentloaded' });
    await page.waitForSelector('a[href*="/explore/"], a[href*="/search_result/"]');
  } catch {
    // The next card will use the currently available list when browser history is unchanged.
  }
}

async function scrapeDetail(
  page: Page,
  card: SearchCard,
  cookies: CookieData[],
): Promise<ProductItem> {
  const noteId = getNoteId(card.url);
  let detail: NoteDetail = { images: [] };
  let openedDetail = false;
  try {
    openedDetail = await openDetailFromSearch(page, noteId);
    if (openedDetail) {
      detail = await extractNoteDetail(page, noteId);
    }
  } catch {
    // Search-card data remains useful when Xiaohongshu blocks an individual detail page.
  }

  const title = normalizeText(detail.title) || card.title;
  const description = normalizeText(detail.content);
  const content = description && !description.startsWith(title)
    ? `${title}\n\n${description}`
    : description || title;
  const likes = detail.likes ?? parseCount(card.likes);
  const comments = detail.comments ?? 0;
  const imageUrls = detail.images.length > 0 ? detail.images : card.image ? [card.image] : [];
  const images = await saveImages(page, noteId, imageUrls, cookies, card.url);
  if (openedDetail) await closeDetail(page);

  return {
    id: uuidv4(),
    title,
    brand: normalizeText(detail.author) || card.author,
    content,
    images,
    views: 0,
    likes,
    comments,
    url: card.url,
    platform: 'xiaohongshu',
    createdAt: new Date(),
    compositeScore: likes * 0.7 + comments * 0.3,
  };
}

async function loadSearchPage(page: Page, searchUrl: string): Promise<void> {
  let lastMessage = '';
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    await page.goto(searchUrl, {
      waitUntil: 'domcontentloaded',
      timeout: platformConfig.xiaohongshu.timeoutMs,
    });

    if (page.url().includes('/website-login/error')) {
      const message = await page.evaluate(() => document.body.innerText.trim());
      if (message.includes('登录') || message.includes('Login')) {
        await xiaohongshuSession.markLoginRequired(page);
      }
      if (message.includes('300012') && attempt < 3) {
        xiaohongshuProxy.rotateUpstream();
        await new Promise(resolve => setTimeout(resolve, attempt * 1_000));
        continue;
      }
      throw new Error(`小红书限制了当前网络出口：${message.replace(/\s+/g, ' ')}`);
    }

    try {
      await page.waitForSelector('a[href*="/explore/"], a[href*="/search_result/"]', {
        timeout: Math.min(
          platformConfig.xiaohongshu.timeoutMs,
          platformConfig.xiaohongshu.searchResultsTimeoutMs,
        ),
      });
      return;
    } catch {
      lastMessage = await page.evaluate(() => document.body.innerText.trim());
      if (lastMessage.includes('登录后查看搜索结果') || lastMessage.includes('手机号登录')) {
        await xiaohongshuSession.markLoginRequired(page);
        throw new Error('小红书要求登录，请重新导出登录 cookie 并配置 XHS_COOKIES_PATH');
      }
      if (lastMessage.includes('300012')) {
        xiaohongshuProxy.rotateUpstream();
      }
      await new Promise(resolve => setTimeout(resolve, attempt * 1_500));
    }
  }

  await fs.mkdir(path.dirname(searchErrorScreenshotPath), { recursive: true });
  await page.screenshot({ path: searchErrorScreenshotPath });
  throw new Error(
    `未读取到小红书公开笔记，请检查网络出口或配置 XHS_COOKIES_PATH：${lastMessage
      .replace(/\s+/g, ' ')
      .slice(0, 240)}`,
  );
}

export class XiaohongshuScraper implements PlatformScraper {
  private static lastTaskStartedAt = 0;

  async scrape({ keyword, limit, onProgress }: ScrapeRequest): Promise<ProductItem[]> {
    if (!platformConfig.xiaohongshu.enabled) {
      throw new Error('小红书采集未启用，请设置 XHS_ENABLED=true');
    }

    return xiaohongshuSession.runExclusive(async page => {
      const cooldownRemaining = Math.max(
        XiaohongshuScraper.lastTaskStartedAt +
          platformConfig.xiaohongshu.taskCooldownMs -
          Date.now(),
        0,
      );
      if (cooldownRemaining > 0) await wait(cooldownRemaining);
      XiaohongshuScraper.lastTaskStartedAt = Date.now();

      page.setDefaultTimeout(platformConfig.xiaohongshu.timeoutMs);
      await page.setViewport({ width: 1440, height: 1200 });

      const cookies = await readCookies(platformConfig.xiaohongshu.cookiesPath);
      if (cookies.length > 0) await page.setCookie(...cookies);

      const searchUrl =
        `https://www.xiaohongshu.com/search_result?keyword=${encodeURIComponent(keyword)}` +
        '&source=web_search_result_notes';
      await loadSearchPage(page, searchUrl);

      let cards: SearchCard[] = [];
      for (let index = 0; index <= platformConfig.xiaohongshu.maxScrolls; index += 1) {
        cards = await page.evaluate(() => {
          const anchors = Array.from(
            document.querySelectorAll<HTMLAnchorElement>(
              'a[href*="/explore/"], a[href*="/search_result/"]',
            ),
          );
          const unique = new Map<string, SearchCard>();

          for (const anchor of anchors) {
            const url = new URL(anchor.href, window.location.origin).href;
            const noteId = url.match(/\/(?:explore|search_result)\/([^/?#]+)/)?.[1] || url;
            const card =
              anchor.closest<HTMLElement>('section.note-item') ||
              anchor.closest<HTMLElement>('.note-item') ||
              anchor.parentElement?.parentElement ||
              anchor;
            const image = card.querySelector<HTMLImageElement>('img');
            const title =
              card.querySelector<HTMLElement>('.title span, .title, [class*="title"]')?.innerText ||
              image?.alt ||
              anchor.getAttribute('title') ||
              '';
            const author =
              card.querySelector<HTMLElement>('.author .name, .name, [class*="author"]')?.innerText ||
              '';
            const likes =
              card.querySelector<HTMLElement>('.like-wrapper .count, [class*="like"] .count')?.innerText ||
              '0';
            const candidate = {
              title: title.trim(),
              author: author.trim(),
              image: image?.currentSrc || image?.src,
              likes: likes.trim(),
              url,
            };
            const previous = unique.get(noteId);
            const hasDetailToken = url.includes('/search_result/') && url.includes('xsec_token');
            if (candidate.title && (!previous || hasDetailToken)) unique.set(noteId, candidate);
          }
          return [...unique.values()];
        });

        if (cards.length >= limit) break;
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
        await wait(platformConfig.xiaohongshu.scrollDelayMs);
      }

      if (cards.length === 0) {
        throw new Error('未读取到小红书公开笔记，页面可能要求登录，请配置 XHS_COOKIES_PATH');
      }

      const results: ProductItem[] = [];
      for (const [index, card] of cards.slice(0, limit).entries()) {
        results.push(await scrapeDetail(page, card, cookies));
        onProgress?.(results.length);
        if (index < Math.min(cards.length, limit) - 1) {
          await wait(platformConfig.xiaohongshu.cardDelayMs);
        }
      }
      return results;
    });
  }
}
