import type {
  SearchRequest,
  SearchResponse,
  TaskStatus,
  ProductItem,
  SiteUser,
  XiaohongshuSessionStatus,
} from '../../shared/types';

const API_BASE = '/api/search';
const AUTH_BASE = '/api/auth';

async function readJson<T>(response: Response, fallback: string): Promise<T> {
  const data = await response.json();
  if (response.ok && data.success) return data.data ?? data;
  throw new Error(data.error || fallback);
}

export async function login(username: string, password: string): Promise<SiteUser> {
  const response = await fetch(`${AUTH_BASE}/login`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  return readJson(response, '登录失败');
}

export async function logout(): Promise<void> {
  const response = await fetch(`${AUTH_BASE}/logout`, {
    method: 'POST',
    credentials: 'include',
  });
  await readJson(response, '退出登录失败');
}

export async function fetchCurrentUser(): Promise<SiteUser | null> {
  const response = await fetch(`${AUTH_BASE}/me`, { credentials: 'include' });
  if (response.status === 401) return null;
  return readJson(response, '获取登录状态失败');
}

export async function fetchDemoData(): Promise<ProductItem[]> {
  const response = await fetch(`${API_BASE}/demo`, { credentials: 'include' });
  return readJson(response, '获取演示数据失败');
}

export async function createSearchTask(request: SearchRequest): Promise<SearchResponse> {
  const response = await fetch(`${API_BASE}/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify(request),
  });
  return readJson(response, '创建任务失败');
}

export async function fetchTaskStatus(taskId: string): Promise<TaskStatus> {
  const response = await fetch(`${API_BASE}/task/${taskId}`, { credentials: 'include' });
  return readJson(response, '获取任务状态失败');
}

export async function fetchTaskResults(taskId: string, sortBy: string = 'compositeScore'): Promise<ProductItem[]> {
  const response = await fetch(`${API_BASE}/results?taskId=${taskId}&sortBy=${sortBy}`, {
    credentials: 'include',
  });
  return readJson(response, '获取结果失败');
}

export async function fetchXiaohongshuSession(refresh = false): Promise<XiaohongshuSessionStatus> {
  const query = refresh ? '?refresh=true' : '';
  const response = await fetch(`${API_BASE}/xiaohongshu/session${query}`, {
    credentials: 'include',
  });
  return readJson(response, '获取小红书登录状态失败');
}
