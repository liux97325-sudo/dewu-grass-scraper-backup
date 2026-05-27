import type { SearchRequest, SearchResponse, TaskStatus, ProductItem } from '../../shared/types';

const API_BASE = '/api/search';

export async function fetchDemoData(): Promise<ProductItem[]> {
  const response = await fetch(`${API_BASE}/demo`);
  const data = await response.json();
  if (data.success) {
    return data.data;
  }
  throw new Error(data.error || '获取演示数据失败');
}

export async function createSearchTask(request: SearchRequest): Promise<SearchResponse> {
  const response = await fetch(`${API_BASE}/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  });
  const data = await response.json();
  if (data.success) {
    return data;
  }
  throw new Error(data.error || '创建任务失败');
}

export async function fetchTaskStatus(taskId: string): Promise<TaskStatus> {
  const response = await fetch(`${API_BASE}/task/${taskId}`);
  const data = await response.json();
  if (data.success) {
    return data.data;
  }
  throw new Error(data.error || '获取任务状态失败');
}

export async function fetchTaskResults(taskId: string, sortBy: string = 'compositeScore'): Promise<ProductItem[]> {
  const response = await fetch(`${API_BASE}/results?taskId=${taskId}&sortBy=${sortBy}`);
  const data = await response.json();
  if (data.success) {
    return data.data;
  }
  throw new Error(data.error || '获取结果失败');
}
