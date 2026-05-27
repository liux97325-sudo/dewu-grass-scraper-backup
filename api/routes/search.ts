import express, { type Request, type Response } from 'express';
import { createTask, getTaskStatus, getTaskResults } from '../services/taskManager.js';
import { getDemoData } from '../services/demoData.js';
import type { SearchRequest } from '../../shared/types.js';

const router = express.Router();

router.post('/', (req: Request, res: Response) => {
  try {
    const { keyword, image, platforms, limit, credentials }: SearchRequest = req.body;
    
    if (!keyword && !image) {
      return res.status(400).json({
        success: false,
        error: '请提供关键词或图片'
      });
    }
    
    const taskStatus = createTask(keyword, platforms);
    
    res.json({
      success: true,
      taskId: taskStatus.taskId,
      message: '采集任务已启动'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '创建任务失败'
    });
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
  } catch (error) {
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
  } catch (error) {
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
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '获取演示数据失败'
    });
  }
});

export default router;
