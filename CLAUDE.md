# CLAUDE.md

本文件为 Claude Code (claude.ai/code) 在此代码库中工作时提供指导。

## 项目概述

SnTool-EnglishPhonetic 是一个 uTools 插件，使用 AI 为英文单词生成中文谐音助记符，帮助用户记忆发音和含义。基于 Vue 3 + Vite 构建。

## 常用命令

### 开发

```bash
npm run dev      # 启动开发服务器 http://localhost:5173
npm run build    # 构建生产版本（输出到 dist/）
```

### uTools 开发

1. 先运行 `npm run build`
2. 在 uTools 中：偏好设置 → 开发者工具 → 插件开发 → 新建插件
3. 选择项目根目录（包含 plugin.json）

## 架构说明

### 入口文件

- index.html - HTML 入口
- src/main.js - Vue 应用初始化
- src/App.vue - 根组件，通过 `window.utools.onPluginEnter()` 处理 uTools 插件路由
- public/preload/services.js - uTools 预加载脚本，将 Node.js 能力注入渲染进程

### 组件结构

- src/EnglishPhoneticHelper/index.vue - 主功能组件，包含所有 UI 和业务逻辑（900+ 行单文件组件）

### uTools 集成

插件使用 uTools 基于功能的路由系统：

- plugin.json 定义功能代码（如 "phonetic"）
- App.vue 根据 `action.code` 路由到对应组件
- 来自 uTools 搜索框或超级面板的输入通过 `enterAction` prop 传递
- 数据持久化使用 uTools Database API（`window.utools.db.put/get`），而非 localStorage

### 数据流

1. 用户输入文本 → 手动输入或来自 uTools 搜索/超级面板
2. 输入触发 1.5 秒防抖自动翻译（来自 uTools 则立即执行）
3. 通过 OpenAI 兼容端点调用 AI API（使用 src/services/api.js 服务）
4. 结果缓存在 uTools 数据库（通过 src/services/cache.js，支持 TTL 过期）

## uTools API

本项目中使用的 uTools API 参考文档：[utools-api-types.md](src/utools-api-types.md)

官方文档：https://www.u.tools/docs/developer/api.html

## 关键技术细节

数据持久化 - 所有存储数据使用 uTools Database API，使用特定 ID：

- `english_phonetic_history` - 查询历史（最多 20 条）
- `english_phonetic_cache_${model}_${word}` - 单词结果缓存（含 TTL，7 天过期）

API 配置 - 通过本地配置文件管理（无 UI）：

- `src/config/api.js` - 本地配置（已 .gitignore）
- `src/config/api.example.js` - 模板文件（提交到 Git）
- 用户复制 `api.example.js` → `api.js`，填入 endpoint / model / apiKey

自动翻译 - 监听 `word` ref，1.5 秒防抖，对来自 uTools 的输入做特殊处理（立即执行）

输入验证 - 仅允许中文字符、英文字母、空格、连字符；最多 50 个字符

主题支持 - 固定亮色主题（.app-theme 类）

## 重要约束

1. 使用 uTools Database API 进行持久化 - `window.utools.db.put()` / `window.utools.db.get()`，而非 localStorage
2. OpenAI 兼容 API 格式 - 使用 `/chat/completions` 端点和标准响应结构
3. 单文件组件 - 主功能是 900+ 行的单个 .vue 文件（可能需要重构）
4. 无测试框架 - 目前没有测试配置

## 强制规则

### UI 规范：Codex 风格

所有新增 feature 的 UI 必须遵循 Codex 风格，使用全局设计 Token，禁止硬编码。

#### 核心 Token（`src/_variables.scss`）

| Token | 值 |
|---|---|
| 圆角 | `$vp-radius`（6px）、`$radius-sm`（4px）、`$radius-md`（8px）、`$radius-lg`（12px）、`$radius-full`（胶囊） |
| 间距 | `$spacing-xs`（4px）、`$spacing-sm`（8px）、`$spacing-md`（12px）、`$spacing-lg`（16px） |
| 等宽字体 | `$vp-mono` |
| 动画 | `$vp-transition`（0.12s） |

#### 核心模式

| 模式 | 规则 |
|---|---|
| 卡片 | `border: 1px solid var(--b3-border-color)`，禁用阴影 |
| 卡片 hover | `border-color: var(--b3-theme-primary)` |
| 大写标签 | `font-size: 10px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase` |
| 等宽字段 | 路径/版本号/日期/密码使用 `$vp-mono` |
| focus 发光 | `box-shadow: 0 0 0 2px var(--b3-theme-primary-lightest)` |
| 按钮 | 主按钮实底 `var(--b3-theme-primary)` / 次按钮描边 ghost |
| 动画 | 统一 0.12s 过渡 |

### 图标规范

- **禁止**使用 emoji 表情作为图标
- 所有图标必须从 `src/config/icons.ts` 导入已注册的 Iconify 图标
- 图标来源：`@mdi/js`（按需导入 SVG path，tree-shakeable）
- 新增图标步骤：在 `icons.ts` 中从 `@mdi/js` 导入对应 path → 注册到 `COMMON_ICONS` 或 `FEATURE_ICONS` → 组件中引用
- 浏览可用图标：<https://icon-sets.iconify.design/mdi/>
- 图标渲染：通过全局注册的 `<Icon>` 组件，`:icon` 属性传入 icon data 对象