import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';

const outputPath = path.resolve(process.env.SITE_USERS_PATH || 'secrets/site-users.json');
const adminUsername = process.env.SITE_ADMIN_USERNAME || 'admin';
const adminPassword = process.env.SITE_ADMIN_PASSWORD;
const userUsername = process.env.SITE_USER_USERNAME || 'limengjiao';
const userPassword = process.env.SITE_USER_PASSWORD;

if (!adminPassword || !userPassword) {
  throw new Error('请设置 SITE_ADMIN_PASSWORD 和 SITE_USER_PASSWORD');
}

function createUser(username: string, password: string, role: 'admin' | 'user') {
  const salt = crypto.randomBytes(16).toString('hex');
  return {
    username,
    role,
    salt,
    passwordHash: crypto.scryptSync(password, salt, 64).toString('hex'),
  };
}

await fs.mkdir(path.dirname(outputPath), { recursive: true });
await fs.writeFile(
  outputPath,
  `${JSON.stringify([
    createUser(adminUsername, adminPassword, 'admin'),
    createUser(userUsername, userPassword, 'user'),
  ], null, 2)}\n`,
  { mode: 0o600 },
);
console.log(`已写入站点用户配置：${outputPath}`);
