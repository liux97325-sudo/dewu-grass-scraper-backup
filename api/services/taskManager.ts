import { v4 as uuidv4 } from 'uuid';
import type { TaskStatus, ScrapingTask, ProductItem } from '../../shared/types.js';
import { generateDemoData } from './demoData.js';

interface Task {
  info: ScrapingTask;
  results: ProductItem[];
  error?: string;
}

const tasks = new Map<string, Task>();

export function createTask(keyword?: string, platforms: string[] = ['xiaohongshu', 'dewu']): TaskStatus {
  const taskId = uuidv4();
  
  const task: Task = {
    info: {
      id: taskId,
      keyword,
      platforms,
      status: 'pending',
      progress: 0,
      createdAt: new Date()
    },
    results: []
  };
  
  tasks.set(taskId, task);
  
  // 模拟异步采集
  simulateScraping(taskId, keyword);
  
  return {
    taskId,
    status: 'pending',
    progress: 0,
    collected: 0
  };
}

function simulateScraping(taskId: string, keyword?: string) {
  const task = tasks.get(taskId);
  if (!task) return;
  
  task.info.status = 'running';
  
  let progress = 0;
  const interval = setInterval(() => {
    progress += Math.random() * 15;
    if (progress >= 100) {
      progress = 100;
      clearInterval(interval);
      
      // 生成结果
      task.results = generateDemoData(keyword, 20);
      task.info.status = 'completed';
      task.info.progress = 100;
      task.info.completedAt = new Date();
    } else {
      task.info.progress = progress;
      // 随机添加一些数据
      if (Math.random() > 0.5 && task.results.length < 15) {
        const newItems = generateDemoData(keyword, 2);
        task.results.push(...newItems);
      }
    }
  }, 300);
}

export function getTaskStatus(taskId: string): TaskStatus | null {
  const task = tasks.get(taskId);
  if (!task) return null;
  
  return {
    taskId,
    status: task.info.status as any,
    progress: task.info.progress,
    collected: task.results.length,
    results: task.results,
    error: task.error
  };
}

export function getAllTasks(): ScrapingTask[] {
  return Array.from(tasks.values()).map(t => t.info);
}

export function getTaskResults(taskId: string, sortBy: string = 'compositeScore'): ProductItem[] {
  const task = tasks.get(taskId);
  if (!task) return [];
  
  let results = [...task.results];
  
  switch (sortBy) {
    case 'likes':
      results.sort((a, b) => a.likes - b.likes);
      break;
    case 'comments':
      results.sort((a, b) => a.comments - b.comments);
      break;
    case 'views':
      results.sort((a, b) => a.views - b.views);
      break;
    case 'compositeScore':
    default:
      results.sort((a, b) => a.compositeScore - b.compositeScore);
      break;
  }
  
  return results;
}

export function cleanAndDeduplicate(items: ProductItem[]): ProductItem[] {
  const seen = new Set<string>();
  return items.filter(item => {
    const key = `${item.title}-${item.platform}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
