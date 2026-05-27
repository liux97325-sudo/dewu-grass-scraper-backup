# 电商商品种草文案图片自动化采集与对比工具 - 技术架构文档

## 1. Architecture Design
```mermaid
graph TB
    subgraph "Frontend (React + Vite)"
        A[搜索采集页面]
        B[结果展示页面]
        C[演示示例页面]
        D[状态管理 Zustand]
        E[UI组件库 Tailwind]
    end
    
    subgraph "Backend (Express + Node.js)"
        F[API控制器]
        G[采集服务]
        H[数据处理服务]
        I[文件存储服务]
    end
    
    subgraph "Data Layer"
        J[本地文件存储]
        K[Session存储]
    end
    
    subgraph "External Services"
        L[小红书网页自动化 Puppeteer]
        M[得物App自动化 Appium/ADB]
        N[图片处理 Sharp]
    end
    
    A -->|HTTP请求| F
    B -->|HTTP请求| F
    C -->|HTTP请求| F
    F --> G
    F --> H
    F --> I
    G --> L
    G --> M
    H --> J
    I --> J
    G --> N
```

## 2. Technology Description
- 前端：React@18 + TypeScript + TailwindCSS@3 + Vite + Zustand
- 后端：Express@4 + TypeScript
- 自动化工具：Puppeteer（小红书）、Appium/ADB（得物）
- 数据处理：原生Node.js
- 图片处理：Sharp
- 命令行工具：Commander.js
- 数据可视化：Chart.js

## 3. Route Definitions
| Route | Method | Purpose |
|-------|--------|---------|
| /api/search | POST | 关键词/图片搜索采集 |
| /api/results | GET | 获取采集结果 |
| /api/results/:id | GET | 获取单条结果详情 |
| /api/demo | GET | 获取演示数据 |
| /api/login | POST | 平台账号登录 |

## 4. API Definitions

### 4.1 数据类型定义
```typescript
interface ProductItem {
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
  compositeScore: number; // 综合评分 = 0.7*likes + 0.3*comments
}

interface SearchRequest {
  keyword?: string;
  image?: string; // base64
  platforms: ('dewu' | 'xiaohongshu')[];
  limit?: number;
  credentials?: {
    dewu?: { username: string; password: string };
    xiaohongshu?: { username: string; password: string };
  };
}

interface SearchResponse {
  success: boolean;
  taskId: string;
  message: string;
}

interface TaskStatus {
  taskId: string;
  status: 'pending' | 'running' | 'completed' | 'error';
  progress: number;
  collected: number;
  results?: ProductItem[];
  error?: string;
}
```

### 4.2 API 接口
- `POST /api/search`: 发起搜索采集任务
- `GET /api/task/:taskId`: 查询任务状态
- `GET /api/results`: 获取结果列表，支持排序参数
- `GET /api/demo`: 获取演示数据

## 5. Server Architecture Diagram
```mermaid
graph LR
    A[API Controller] --> B[Search Service]
    A --> C[Data Service]
    B --> D[Scraper Factory]
    D --> E[Xiaohongshu Scraper]
    D --> F[Dewu Scraper]
    E --> G[Puppeteer]
    F --> H[Appium/ADB]
    C --> I[Data Cleaner]
    C --> J[Data Sorter]
    I --> K[File Storage]
    J --> K
```

## 6. Data Model
### 6.1 数据结构
```typescript
// 采集任务
interface ScrapingTask {
  id: string;
  keyword?: string;
  imagePath?: string;
  platforms: string[];
  status: string;
  progress: number;
  createdAt: Date;
  completedAt?: Date;
}

// 商品数据
interface ProductData {
  id: string;
  taskId: string;
  title: string;
  brand: string;
  content: string;
  images: string[];
  views: number;
  likes: number;
  comments: number;
  url: string;
  platform: string;
  compositeScore: number;
  scrapedAt: Date;
}
```

### 6.2 文件存储结构
```
data/
├── tasks/
│   └── {taskId}.json
├── products/
│   └── {taskId}/
│       ├── {productId}.json
│       └── images/
│           └── {productId}/
└── demo/
    └── demo-data.json
```

### 6.3 命令行工具
```bash
# 关键词搜索
grass-scraper search --keyword "运动鞋" --platforms dewu,xiaohongshu --limit 50

# 图片搜索
grass-scraper search --image ./shoe.jpg --platforms xiaohongshu

# 导出结果
grass-scraper export --task-id xxx --format csv
```
