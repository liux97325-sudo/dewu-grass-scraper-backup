import { v4 as uuidv4 } from 'uuid';
import type { TaskStatus, ScrapingTask, ProductItem } from '../../shared/types.js';
import type { PlatformName } from '../config/platforms.js';
import { createScraper } from './scrapers/index.js';

interface Task {
  info: ScrapingTask;
  results: ProductItem[];
  error?: string;
}

const tasks = new Map<string, Task>();

export function createTask(
  keyword: string,
  platforms: PlatformName[] = ['xiaohongshu'],
  limit: number = 20,
): TaskStatus {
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
  
  runScraping(taskId, keyword, platforms, limit);
  
  return {
    taskId,
    status: 'pending',
    progress: 0,
    collected: 0
  };
}

async function runScraping(
  taskId: string,
  keyword: string,
  platforms: PlatformName[],
  limit: number,
) {
  const task = tasks.get(taskId);
  if (!task) return;

  task.info.status = 'running';

  try {
    const results = await Promise.allSettled(
      platforms.map(platform =>
        createScraper(platform).scrape({
          keyword,
          limit,
          onProgress: collected => {
            const platformProgress = Math.min(collected / limit, 0.95);
            task.info.progress = Math.max(
              task.info.progress,
              Math.round((platformProgress / platforms.length) * 100),
            );
          },
        }),
      ),
    );

    const collected = results.flatMap(result => result.status === 'fulfilled' ? result.value : []);
    const errors = results.flatMap(result =>
      result.status === 'rejected' ? [String(result.reason?.message || result.reason)] : [],
    );

    task.results = cleanAndDeduplicate(collected);
    if (task.results.length === 0 && errors.length > 0) {
      throw new Error(errors.join('；'));
    }

    task.info.status = 'completed';
    task.info.progress = 100;
    task.info.completedAt = new Date();
  } catch (error) {
    task.info.status = 'error';
    task.error = error instanceof Error ? error.message : '采集失败';
  }
}

export function getTaskStatus(taskId: string): TaskStatus | null {
  const task = tasks.get(taskId);
  if (!task) return null;
  
  return {
    taskId,
    status: task.info.status as TaskStatus['status'],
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
  
  const results = [...task.results];
  
  switch (sortBy) {
    case 'likes':
      results.sort((a, b) => b.likes - a.likes);
      break;
    case 'comments':
      results.sort((a, b) => b.comments - a.comments);
      break;
    case 'views':
      results.sort((a, b) => b.views - a.views);
      break;
    case 'compositeScore':
    default:
      results.sort((a, b) => b.compositeScore - a.compositeScore);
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
