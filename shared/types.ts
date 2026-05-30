export interface ProductItem {
  id: string;
  title: string;
  brand: string;
  content: string;
  images: string[];
  views: number;
  likes: number;
  comments: number;
  url: string;
  platform: 'dewu' | 'xiaohongshu';
  createdAt: Date;
  compositeScore: number;
}

export interface SearchRequest {
  keyword?: string;
  image?: string;
  platforms?: ('dewu' | 'xiaohongshu')[];
  limit?: number;
  credentials?: {
    dewu?: { username: string; password: string };
    xiaohongshu?: { username: string; password: string };
  };
}

export interface SearchResponse {
  success: boolean;
  taskId: string;
  message: string;
}

export interface TaskStatus {
  taskId: string;
  status: 'pending' | 'running' | 'completed' | 'error';
  progress: number;
  collected: number;
  results?: ProductItem[];
  error?: string;
}

export interface SiteUser {
  username: string;
  role: 'admin' | 'user';
}

export interface XiaohongshuSessionStatus {
  browserActive: boolean;
  loginRequired: boolean;
  qrCodeUrl?: string;
  browserStartedAt?: string;
  resetAt?: string;
  lastCheckedAt?: string;
}

export interface ScrapingTask {
  id: string;
  keyword?: string;
  imagePath?: string;
  platforms: string[];
  status: string;
  progress: number;
  createdAt: Date;
  completedAt?: Date;
}
