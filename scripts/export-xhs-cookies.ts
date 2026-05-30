import fs from 'fs/promises';
import path from 'path';
import { createInterface } from 'readline/promises';
import { stdin as input, stdout as output } from 'process';
import puppeteer from 'puppeteer';

const projectRoot = process.cwd();
const profileDir = path.join(projectRoot, '.local', 'xiaohongshu-profile');
const secretsDir = path.join(projectRoot, 'secrets');
const cookiesPath = path.join(secretsDir, 'xiaohongshu-cookies.json');

await fs.mkdir(profileDir, { recursive: true });
await fs.mkdir(secretsDir, { recursive: true });

const browser = await puppeteer.launch({
  headless: false,
  userDataDir: profileDir,
  args: ['--no-sandbox', '--disable-setuid-sandbox'],
});

try {
  const [page] = await browser.pages();
  await page.goto('https://www.xiaohongshu.com/', {
    waitUntil: 'domcontentloaded',
    timeout: 30_000,
  });

  const readline = createInterface({ input, output });
  await readline.question(
    '请在打开的浏览器中完成小红书登录。确认首页已显示登录状态后，回到终端按回车导出 cookie...',
  );
  readline.close();

  const cookies = await browser.cookies();
  if (cookies.length === 0) {
    throw new Error('没有读取到 cookie，请确认浏览器已完成登录');
  }

  await fs.writeFile(cookiesPath, `${JSON.stringify(cookies, null, 2)}\n`, {
    mode: 0o600,
  });
  console.log(`已导出 ${cookies.length} 条 cookie：${cookiesPath}`);
} finally {
  await browser.close();
}
