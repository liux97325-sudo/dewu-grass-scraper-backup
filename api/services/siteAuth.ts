import 'dotenv/config';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type { NextFunction, Request, Response } from 'express';

export type SiteRole = 'admin' | 'user';

interface StoredSiteUser {
  username: string;
  role: SiteRole;
  salt: string;
  passwordHash: string;
}

export interface SiteUser {
  username: string;
  role: SiteRole;
}

interface SessionPayload extends SiteUser {
  expiresAt: number;
}

const COOKIE_NAME = 'grass_scraper_session';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const usersPath = path.resolve(process.env.SITE_USERS_PATH || 'secrets/site-users.json');
const sessionSecret = process.env.SITE_SESSION_SECRET || 'local-development-only-change-me';

function getStoredUsers(): StoredSiteUser[] {
  try {
    return JSON.parse(fs.readFileSync(usersPath, 'utf8')) as StoredSiteUser[];
  } catch {
    return [];
  }
}

function sign(value: string): string {
  return crypto.createHmac('sha256', sessionSecret).update(value).digest('base64url');
}

function createSessionToken(user: SiteUser): string {
  const encoded = Buffer.from(JSON.stringify({
    ...user,
    expiresAt: Date.now() + SESSION_TTL_MS,
  })).toString('base64url');
  return `${encoded}.${sign(encoded)}`;
}

function readCookie(req: Request, name: string): string | undefined {
  const cookies = req.headers.cookie?.split(';') || [];
  for (const cookie of cookies) {
    const [key, ...value] = cookie.trim().split('=');
    if (key === name) return decodeURIComponent(value.join('='));
  }
  return undefined;
}

function parseSessionToken(token?: string): SessionPayload | null {
  if (!token) return null;
  const [encoded, signature] = token.split('.');
  if (!encoded || !signature) return null;
  const expected = sign(encoded);
  if (
    signature.length !== expected.length ||
    !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))
  ) return null;

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    return payload.expiresAt > Date.now() ? payload : null;
  } catch {
    return null;
  }
}

export function authenticateSiteUser(username: string, password: string): SiteUser | null {
  const stored = getStoredUsers().find(user => user.username === username);
  if (!stored) return null;
  const actual = crypto.scryptSync(password, stored.salt, 64).toString('hex');
  if (
    actual.length !== stored.passwordHash.length ||
    !crypto.timingSafeEqual(Buffer.from(actual), Buffer.from(stored.passwordHash))
  ) return null;
  return { username: stored.username, role: stored.role };
}

export function setSiteSessionCookie(res: Response, user: SiteUser): void {
  const secure = process.env.SITE_COOKIE_SECURE === 'true' ? '; Secure' : '';
  res.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=${encodeURIComponent(createSessionToken(user))}; HttpOnly; Path=/; SameSite=Strict; Max-Age=${SESSION_TTL_MS / 1000}${secure}`,
  );
}

export function clearSiteSessionCookie(res: Response): void {
  res.setHeader('Set-Cookie', `${COOKIE_NAME}=; HttpOnly; Path=/; SameSite=Strict; Max-Age=0`);
}

export function getSiteUser(req: Request): SiteUser | null {
  const payload = parseSessionToken(readCookie(req, COOKIE_NAME));
  return payload ? { username: payload.username, role: payload.role } : null;
}

export function requireSiteAuth(req: Request, res: Response, next: NextFunction): void {
  const user = getSiteUser(req);
  if (!user) {
    res.status(401).json({ success: false, error: '请先登录' });
    return;
  }
  res.locals.siteUser = user;
  next();
}
