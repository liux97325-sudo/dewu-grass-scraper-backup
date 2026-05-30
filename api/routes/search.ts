import express, { type Request, type Response } from 'express';
import { createTask, getTaskStatus, getTaskResults } from '../services/taskManager.js';
import { getDemoData } from '../services/demoData.js';
import { platformConfig, type PlatformName } from '../config/platforms.js';
import { requireSiteAuth } from '../services/siteAuth.js';
import { xiaohongshuSession } from '../services/xiaohongshuSession.js';
import type { SearchRequest } from '../../shared/types.js';

const router = express.Router();
router.use(requireSiteAuth);

router.post('/', (req: Request, res: Response) => {
  try {
    const { keyword, image, platforms = ['xiaohongshu'], limit = 20 }: SearchRequest = req.body;
    
    if (!keyword && !image) {
      return res.status(400).json({
        success: false,
        error: '请提供关键词或图片'
      });
    }
    
    if (!keyword) {
      return res.status(400).json({
        success: false,
        error: '真实采集暂时仅支持关键词搜索'
      });
    }

    const supportedPlatforms = new Set<PlatformName>(['xiaohongshu', 'dewu']);
    if (!platforms.length || platforms.some(platform => !supportedPlatforms.has(platform))) {
      return res.status(400).json({
        success: false,
        error: '请选择有效平台'
      });
    }

    const maxResults = platforms.includes('xiaohongshu')
      ? platformConfig.xiaohongshu.maxResultsPerTask
      : 100;
    const normalizedLimit = Math.min(Math.max(Number(limit) || maxResults, 1), maxResults);
    const taskStatus = createTask(keyword, platforms, normalizedLimit);
    
    res.json({
      success: true,
      taskId: taskStatus.taskId,
      message: '采集任务已启动'
    });
  } catch {
    res.status(500).json({
      success: false,
      error: '创建任务失败'
    });
  }
});

router.get('/platforms', (_req: Request, res: Response) => {
  res.json({
    success: true,
    data: {
      xiaohongshu: {
        enabled: platformConfig.xiaohongshu.enabled,
        mode: 'Puppeteer 公开网页采集'
      },
      dewu: {
        enabled: platformConfig.dewu.enabled,
        mode: 'Appium/ADB 手机采集（等待手机配置）'
      }
    }
  });
});

router.get('/xiaohongshu/session', async (req: Request, res: Response) => {
  try {
    const refresh = req.query.refresh === 'true';
    res.json({ success: true, data: await xiaohongshuSession.getStatus(refresh) });
  } catch {
    res.status(500).json({ success: false, error: '获取小红书登录状态失败' });
  }
});

router.get('/task/:taskId', (req: Request, res: Response) => {
  try {
    const { taskId } = req.params;
    const taskStatus = getTaskStatus(taskId);
    
    if (!taskStatus) {
      return res.status(404).json({
        success: false,
        error: '任务不存在'
      });
    }
    
    res.json({
      success: true,
      data: taskStatus
    });
  } catch {
    res.status(500).json({
      success: false,
      error: '获取任务状态失败'
    });
  }
});

router.get('/results', (req: Request, res: Response) => {
  try {
    const { taskId, sortBy = 'compositeScore' } = req.query;
    
    if (!taskId) {
      return res.status(400).json({
        success: false,
        error: '请提供任务ID'
      });
    }
    
    const results = getTaskResults(taskId as string, sortBy as string);
    
    res.json({
      success: true,
      data: results
    });
  } catch {
    res.status(500).json({
      success: false,
      error: '获取结果失败'
    });
  }
});

router.get('/demo', (req: Request, res: Response) => {
  try {
    const data = getDemoData();
    res.json({
      success: true,
      data
    });
  } catch {
    res.status(500).json({
      success: false,
      error: '获取演示数据失败'
    });
  }
});

export default router;
