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

## 真实采集配置

复制 `.env.example` 为 `.env` 后按需调整配置：

```bash
cp .env.example .env
```

- 小红书默认启用，使用 Puppeteer 采集公开搜索结果。
- 搜索结果会进入笔记详情，保存完整正文和全部轮播图片。
- 图片优先下载到 `data/scraped-assets`；下载失败时使用浏览器截图兜底。
- 保存后的图片通过 `/scraped-assets` 提供访问，不依赖小红书 CDN 链接长期有效。
- 站点入口需要账号登录。运行 `npm run site-users:create` 前设置 `SITE_ADMIN_PASSWORD` 和 `SITE_USER_PASSWORD`，账号哈希写入 `SITE_USERS_PATH`。
- 小红书浏览器使用持久化用户目录 `XHS_USER_DATA_DIR`，默认保持运行 6 天后重置。
- 如果小红书登录失效，下一次搜索会在前端展示二维码；扫码成功后 cookie 自动写入 `XHS_COOKIES_PATH`。
- 如果小红书返回 `300012` 网络出口风险，可设置静态代理 `XHS_PROXY_SERVER`。
- 短时代理服务使用 `XHS_PROXY_PROVIDER_URL`。小红书浏览器和图片下载统一经过本机转发层，按 `XHS_PROXY_TTL_SECONDS` 自动刷新上游 IP。
- 小红书采集默认启用低频保护：限制单任务结果数、任务启动冷却、滚动间隔、详情间隔和图片保存间隔。不要将其用于高频批量任务。
- 得物已预留 Appium/ADB 配置，手机连接完成前保持 `DEWU_ENABLED=false`。

本地导出小红书 cookie：

```bash
npm run xhs:login
```

命令会打开独立浏览器窗口。完成扫码登录后回到终端按回车，cookie 会写入
`secrets/xiaohongshu-cookies.json`。该目录已加入 `.gitignore`，不要提交或公开发送文件内容。

## 注意事项

- 演示页仍使用模拟数据，搜索页的小红书关键词搜索使用真实公开网页数据
- 得物 Appium/ADB 采集器等待手机完成配置后接入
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

[MIT License](./LICENSE)
