# 电商商品种草文案图片自动化采集与对比工具

一个功能强大的电商商品种草内容采集工具，支持从主流种草平台批量采集商品的名称、品牌、文案、图片、浏览量、点赞数、评论数等关键信息。

## 功能特性

- 🔍 **多平台采集**: 支持得物、小红书等主流种草平台
- 📊 **智能排序**: 基于点赞数(70%)和评论数(30%)的综合评分排序
- 🧹 **数据清洗**: 自动去重和清洗采集的数据
- 📱 **Web 界面**: 美观易用的 Web 界面，支持搜索和结果展示
- 💻 **命令行工具**: 强大的 CLI 工具，支持脚本调用
- 📈 **数据可视化**: 雷达图对比、统计图表展示
- 🖼️ **图片搜索**: 支持关键词和图片搜索(演示模式)

## 技术栈

- **前端**: React 18 + TypeScript + Vite + Tailwind CSS + Zustand
- **后端**: Express 4 + TypeScript
- **数据可视化**: Chart.js + react-chartjs-2
- **CLI**: Commander.js
- **UI 组件**: Lucide React 图标库

## 快速开始

### 安装依赖

```bash
npm install
```

### 启动开发服务器

```bash
npm run dev
```

这将同时启动前端开发服务器 (http://localhost:5173) 和后端服务器 (http://localhost:3001)

### 命令行工具使用

生成演示数据：

```bash
npm run cli -- demo
```

搜索采集内容：

```bash
npm run cli -- search -k "运动鞋" -p xiaohongshu,dewu -l 50
```

导出数据到文件：

```bash
npm run cli -- search -k "篮球鞋" -o output.json
```

## 项目结构

```
.
├── api/                    # 后端代码
│   ├── routes/            # API 路由
│   ├── services/          # 业务逻辑服务
│   ├── app.ts             # Express 应用配置
│   └── server.ts          # 服务器入口
├── cli/                   # 命令行工具
│   └── index.ts
├── src/                   # 前端代码
│   ├── components/        # 组件
│   ├── pages/            # 页面
│   ├── services/         # API 服务
│   ├── store/            # 状态管理
│   └── App.tsx           # 应用入口
├── shared/               # 共享类型定义
├── .trae/
│   └── documents/        # 项目文档
└── package.json
```

## 核心功能说明

### 1. 数据采集

- 支持关键词搜索
- 多平台并发采集
- 实时进度显示

### 2. 数据处理

- 智能去重算法
- 综合评分计算: `综合评分 = 点赞数 × 0.7 + 评论数 × 0.3`
- 多维度排序支持

### 3. 结果展示

- 卡片式数据展示
- 详情弹窗查看
- 数据统计和可视化
- 平台标识和品牌信息

## 使用指南

### Web 界面

1. 访问 http://localhost:5173
2. 在演示页面浏览示例数据和功能
3. 点击"开始使用"进入搜索页面
4. 输入关键词，选择平台，点击"开始采集"
5. 查看采集结果和详情

### CLI 命令

```bash
# 帮助信息
npm run cli -- --help

# demo 命令
npm run cli -- demo [options]

# search 命令
npm run cli -- search [options]
  -k, --keyword <keyword>    搜索关键词
  -p, --platforms <platforms>  平台列表，逗号分隔
  -l, --limit <limit>        采集数量限制
  -o, --output <output>      输出文件路径
```

## 开发说明

### 项目架构

- **前端**: 使用 Zustand 进行状态管理，组件化设计
- **后端**: RESTful API 设计，服务层架构
- **数据流程**: 采集 → 清洗 → 存储 → 排序 → 展示

### 核心模块

- `demoData.ts`: 演示数据生成
- `taskManager.ts`: 采集任务管理
- `ProductCard.tsx`: 数据卡片组件
- `ProductModal.tsx`: 详情弹窗组件

## 注意事项

- 当前版本使用模拟数据演示功能
- 实际平台采集需要实现对应的爬虫模块(小红书用 Puppeteer，得物用 Appium/ADB)
- 需要遵守各平台的 robots.txt 和使用条款
- 建议在生产环境添加速率限制和错误重试机制

## 后续规划

- [ ] 实现真实平台数据采集
- [ ] 添加数据持久化存储
- [ ] 支持更多平台
- [ ] 添加数据分析和报告功能
- [ ] 实现图片相似度搜索
- [ ] 添加用户认证和权限管理

## 许可证

MIT License
