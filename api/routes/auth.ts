import { Router, type Request, type Response } from 'express';
import {
  authenticateSiteUser,
  clearSiteSessionCookie,
  getSiteUser,
  requireSiteAuth,
  setSiteSessionCookie,
} from '../services/siteAuth.js';

const router = Router();

router.post('/login', (req: Request, res: Response) => {
  const username = String(req.body?.username || '').trim();
  const password = String(req.body?.password || '');
  const user = authenticateSiteUser(username, password);
  if (!user) {
    return res.status(401).json({ success: false, error: '用户名或密码错误' });
  }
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
