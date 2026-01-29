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
- **index.html** - HTML 入口
- **src/main.js** - Vue 应用初始化
- **src/App.vue** - 根组件，通过 `window.utools.onPluginEnter()` 处理 uTools 插件路由
- **public/preload/services.js** - uTools 预加载脚本，将 Node.js 能力注入渲染进程

### 组件结构
- **src/EnglishPhoneticHelper/index.vue** - 主功能组件，包含所有 UI 和业务逻辑（900+ 行单文件组件）

### uTools 集成
插件使用 uTools 基于功能的路由系统：
- **plugin.json** 定义功能代码（如 "phonetic"）
- **App.vue** 根据 `action.code` 路由到对应组件
- 来自 uTools 搜索框或超级面板的输入通过 `enterAction` prop 传递
- 数据持久化使用 **uTools Database API**（`window.utools.db.put/get`），而非 localStorage

### 数据流
1. 用户输入文本 → 手动输入或来自 uTools 搜索/超级面板
2. 输入触发 1.5 秒防抖自动翻译（来自 uTools 则立即执行）
3. 通过 OpenAI 兼容端点调用 AI API
4. 结果缓存在 Map 中，持久化到 uTools 数据库，添加到历史记录（最多 20 条）
5. 更新学习统计

## uTools API

本项目中使用的 uTools API 参考文档：[utools-api-types.md](src/utools-api-types.md)

官方文档：https://www.u.tools/docs/developer/api.html

## 关键技术细节

**数据持久化** - 所有存储数据使用 uTools Database API，使用特定 ID：
- `english_phonetic_api_config` - API 配置
- `english_phonetic_history` - 查询历史（最多 20 条）
- `english_phonetic_cache` - 单词结果缓存（Map 转为数组）
- `english_phonetic_stats` - 学习统计

**API 配置** - 支持带预设的 OpenAI 兼容端点：
- OpenAI、DeepSeek、通义千问、智谱 GLM、Moonshot Kimi
- 用户可自定义端点、API Key、模型名称

**自动翻译** - 监听 `word` ref，1.5 秒防抖，对来自 uTools 的输入做特殊处理（立即执行）

**输入验证** - 仅允许中文字符、英文字母、空格、连字符；最多 50 个字符

**主题支持** - 深色（GitHub Dark）和浅色主题，存储在 localStorage 中（非 uTools 数据库）

## 重要约束

1. **使用 uTools Database API** 进行持久化 - `window.utools.db.put()` / `window.utools.db.get()`，而非 localStorage
2. **OpenAI 兼容 API 格式** - 使用 `/chat/completions` 端点和标准响应结构
3. **单文件组件** - 主功能是 900+ 行的单个 .vue 文件（可能需要重构）
4. **无测试框架** - 目前没有测试配置
