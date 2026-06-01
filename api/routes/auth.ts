import { Router, type Request, type Response } from 'express';
import {
  authenticateSiteUser,
  clearSiteSessionCookie,
  getSiteUser,
  requireSiteAuth,
  setSiteSessionCookie,
} from '../services/siteAuth.js';
import {
  clearLoginFailures,
  getLoginLock,
  recordLoginFailure,
} from '../services/loginRateLimit.js';

const router = Router();

router.post('/login', (req: Request, res: Response) => {
  const lock = getLoginLock(req.ip);
  if (lock) {
    res.setHeader('Retry-After', lock.retryAfterSeconds);
    return res.status(429).json({ success: false, error: lock.message });
  }

  const username = String(req.body?.username || '').trim();
  const password = String(req.body?.password || '');
  const user = authenticateSiteUser(username, password);
  if (!user) {
    const failure = recordLoginFailure(req.ip);
    if (failure.locked) {
      res.setHeader('Retry-After', failure.retryAfterSeconds);
      return res.status(429).json({ success: false, error: failure.message });
    }
    return res.status(401).json({ success: false, error: '用户名或密码错误' });
  }
  clearLoginFailures(req.ip);
  setSiteSessionCookie(res, user);
  res.json({ success: true, data: user });
});

router.post('/logout', (_req: Request, res: Response) => {
  clearSiteSessionCookie(res);
  res.json({ success: true });
});

router.get('/me', requireSiteAuth, (req: Request, res: Response) => {
  res.json({ success: true, data: getSiteUser(req) });
});

export default router;
