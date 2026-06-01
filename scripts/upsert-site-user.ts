import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';

type SiteRole = 'admin' | 'user';

interface StoredSiteUser {
  username: string;
  role: SiteRole;
  salt: string;
  passwordHash: string;
}

const outputPath = path.resolve(process.env.SITE_USERS_PATH || 'secrets/site-users.json');
const username = process.argv[2]?.trim();
const password = process.env.SITE_USER_PASSWORD;
const role = process.env.SITE_USER_ROLE || 'user';

if (!username) {
  throw new Error('请提供用户名，例如：npm run site-users:upsert -- fangke');
}

if (!password) {
  throw new Error('请设置 SITE_USER_PASSWORD');
}

if (role !== 'admin' && role !== 'user') {
  throw new Error('SITE_USER_ROLE 仅支持 admin 或 user');
}

function createUser(): StoredSiteUser {
  const salt = crypto.randomBytes(16).toString('hex');
  return {
    username,
    role,
    salt,
    passwordHash: crypto.scryptSync(password, salt, 64).toString('hex'),
  };
}

let users: StoredSiteUser[] = [];
try {
  users = JSON.parse(await fs.readFile(outputPath, 'utf8')) as StoredSiteUser[];
} catch (error) {
  const code = (error as NodeJS.ErrnoException).code;
  if (code !== 'ENOENT') throw error;
}

const nextUser = createUser();
const existingIndex = users.findIndex(user => user.username === username);
if (existingIndex === -1) {
  users.push(nextUser);
} else {
  users[existingIndex] = nextUser;
}

await fs.mkdir(path.dirname(outputPath), { recursive: true });
await fs.writeFile(outputPath, `${JSON.stringify(users, null, 2)}\n`, { mode: 0o600 });
console.log(`${existingIndex === -1 ? '已添加' : '已更新'}站点用户：${username}`);
