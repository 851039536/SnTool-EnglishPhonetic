<div align="center">
  <div>
    <img src="./public/logo.png" alt="SnTool-EnglishPhonetic" width="80" height="80">
  </div>

  <h1 style="margin-top: 10px;">SnTool-EnglishPhonetic</h1>

  <h3>AI 驱动的英文单词中文谐音助记符生成器</h3>

  <div align="center">
    <a href="https://gitee.com/kaiouyang-sn/sn-tool-english-phonetic/graphs/commit-activity"><img alt="GitHub commit activity" src="https://img.shields.io/badge/commit-active-brightgreen"/></a>
    <a href="https://github.com/anthropics/claude-code"><img alt="Built with Claude Code" src="https://img.shields.io/badge/built%20with-Claude%20Code-1a1a1a"/></a>
    <a href="#"><img alt="Vue 3" src="https://img.shields.io/badge/Vue-3.5+-42b883"/></a>
    <a href="#"><img alt="uTools" src="https://img.shields.io/badge/uTools-plugin-6366f1"/></a>
  </div>

  <p>
    <a href="#why-sntool-englishphonetic">Why SnTool?</a>
    ◆ <a href="#quick-start">Quick Start</a>
    ◆ <a href="#installation">Installation</a>
    ◆ <a href="#architecture">Architecture</a>
    ◆ <a href="#api-configuration">API Configuration</a>
  </p>
</div>

---

---

## Why SnTool-EnglishPhonetic?

SnTool-EnglishPhonetic 是一个功能强大的 uTools 插件，通过 AI 技术为英文单词生成中文谐音助记符，帮助用户快速记忆单词的发音和含义。

- **🤖 AI 驱动** - 使用 OpenAI 兼容 API 智能生成个性化谐音助记符
- **🔌 无缝集成** - 原生 uTools 插件，支持搜索框和超级面板快速调用
- **💾 智能缓存** - 结果自动缓存和历史记录，提高查询效率
- **📊 学习追踪** - 内置学习统计功能，记录学习进度和复习次数
- **🎨 主题切换** - 支持深色（GitHub Dark）和浅色两种主题
- **⚙️ 灵活配置** - 支持多种 API 预设，可自定义端点、密钥和模型

---

## Quick Start

```bash
# 1. 克隆仓库并安装依赖
git clone https://gitee.com/kaiouyang-sn/sn-tool-english-phonetic.git
cd SnTool-EnglishPhonetic
npm install

# 2. 构建生产版本
npm run build

# 3. 在 uTools 中安装
# 偏好设置 → 开发者工具 → 插件开发 → 新建插件 → 选择项目根目录
```

> **Prerequisites**:
>
> - [Node.js](https://nodejs.org/) (推荐 v18+)
> - [uTools](https://www.u.tools/) 应用程序
> - OpenAI 兼容的 API Key（支持多个服务商）

---

## Installation

本节提供详细的安装和配置说明。快速设置请参考上方的 [Quick Start](#quick-start)。

### 开发环境搭建

```bash
# 克隆仓库
git clone https://gitee.com/kaiouyang-sn/sn-tool-english-phonetic.git
cd SnTool-EnglishPhonetic

# 安装依赖
npm install

# 启动开发服务器（可选）
npm run dev
# 访问 http://localhost:5173
```

### uTools 插件安装

1. **构建生产版本**

   ```bash
   npm run build
   ```

   构建产物将输出到 `dist/` 目录。

2. **在 uTools 中安装**
   - 打开 uTools
   - 进入 `偏好设置` → `开发者工具` → `插件开发`
   - 点击 `新建插件`
   - 选择项目根目录（包含 `plugin.json` 的目录）

3. **配置 API**
   - 首次使用需要配置 OpenAI 兼容的 API
   - 点击插件右上角的 `⚙️` 按钮进入配置界面
   - 选择预设或手动配置端点、API Key 和模型名称

### API 配置

插件支持多个 OpenAI 兼容的 AI 服务商：

**预设选项**：

| 服务商            | 推荐模型              |
| ----------------- | --------------------- |
| **OpenAI**        | gpt-3.5-turbo, gpt-4  |
| **DeepSeek**      | deepseek-chat         |
| **通义千问**      | qwen-turbo, qwen-plus |
| **智谱 GLM**      | glm-3-turbo           |
| **Moonshot Kimi** | moonshot-v1-8k        |

**自定义配置**：

你也可以使用任何兼容 OpenAI API 格式的服务：

- 填写自定义端点（如 `https://your-api.com/v1/chat/completions`）
- 输入对应的 API Key
- 指定模型名称

---

## Architecture

### 系统概览

```
┌─────────────────────────────────────────────────────────┐
│                     用户输入层                           │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐ │
│  │   手动输入   │  │  uTools搜索  │  │  超级面板    │ │
│  └──────────────┘  └──────────────┘  └──────────────┘ │
└──────────────────────┬──────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────┐
│              Vue 3 应用层 (App.vue)                      │
│         • uTools 插件路由 (action.code)                  │
│         • 组件渲染与状态管理                             │
└──────────────────────┬──────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────┐
│      主功能组件 (EnglishPhoneticHelper/index.vue)        │
│  • 输入验证与防抖 (1.5s)                                  │
│  • API 调用与响应处理                                    │
│  • 缓存管理 (uTools Database)                            │
│  • UI 渲染与主题切换                                     │
└────────────┬──────────────┬──────────────┬──────────────┘
             │              │              │
     ┌───────┘        ┌─────┴─────┐   ┌───▼────┐
     ▼                ▼           ▼   ▼        ▼
┌─────────┐    ┌──────────┐  ┌─────────┐ ┌─────────┐
│ API配置 │    │ 历史记录 │  │ 学习统计 │ │ 主题切换 │
│  管理   │    │ (20条)   │  │ 追踪    │ │ (深/浅) │
└─────────┘    └──────────┘  └─────────┘ └─────────┘
```

### 数据流

```
用户输入 → [防抖 1.5s] → AI API 调用 → 结果处理 → [缓存] → [历史记录] → [统计更新]
                ↑
        uTools 输入立即执行
```

### 数据持久化

所有数据使用 uTools Database API 持久化存储：

| 数据 ID                       | 用途                                     |
| ----------------------------- | ---------------------------------------- |
| `english_phonetic_api_config` | API 配置（端点、密钥、模型）             |
| `english_phonetic_history`    | 查询历史（最多 20 条）                   |
| `english_phonetic_cache`      | 单词结果缓存（Map 结构）                 |
| `english_phonetic_stats`      | 学习统计（单词数、查询次数、学习天数等） |

### 关键技术栈

- **前端框架**: Vue 3.5+ (Composition API)
- **构建工具**: Vite 6.0+
- **样式方案**: UnoCSS (原子化 CSS)
- **平台**: uTools 插件系统
- **类型支持**: utools-api-types

### 设计决策

- **单文件组件**: 主功能集中在 900+ 行的单个 .vue 文件中（未来可能重构）
- **uTools 路由**: 使用 `action.code` 进行功能路由
- **防抖优化**: 手动输入 1.5 秒防抖，uTools 输入立即执行
- **输入验证**: 仅允许中英文字符、空格、连字符，最多 50 个字符

---

## API Configuration Details

### 支持的 API 格式

插件使用标准的 OpenAI API 格式：

**端点**: `https://api.example.com/v1/chat/completions`

**请求格式**:

```json
{
  "model": "your-model-name",
  "messages": [
    {
      "role": "system",
      "content": "You are a helpful assistant..."
    },
    {
      "role": "user",
      "content": "Generate Chinese phonetic mnemonic for..."
    }
  ]
}
```

**响应格式**:

```json
{
  "choices": [
    {
      "message": {
        "content": "生成的谐音助记符..."
      }
    }
  ]
}
```

### 配置预设详解

#### OpenAI

- **端点**: `https://api.openai.com/v1/chat/completions`
- **推荐模型**: `gpt-3.5-turbo`, `gpt-4`
- **获取 API Key**: https://platform.openai.com/api-keys

#### DeepSeek

- **端点**: `https://api.deepseek.com/v1/chat/completions`
- **推荐模型**: `deepseek-chat`
- **获取 API Key**: https://platform.deepseek.com/

#### 通义千问

- **端点**: `https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions`
- **推荐模型**: `qwen-turbo`, `qwen-plus`
- **获取 API Key**: https://dashscope.console.aliyun.com/

#### 智谱 GLM

- **端点**: `https://open.bigmodel.cn/api/paas/v4/chat/completions`
- **推荐模型**: `glm-3-turbo`
- **获取 API Key**: https://open.bigmodel.cn/

#### Moonshot Kimi

- **端点**: `https://api.moonshot.cn/v1/chat/completions`
- **推荐模型**: `moonshot-v1-8k`
- **获取 API Key**: https://platform.moonshot.cn/

---

## Development

### 项目结构

```
SnTool-EnglishPhonetic/
├── public/
│   ├── logo.png           # 插件图标
│   └── preload/
│       └── services.js    # uTools 预加载脚本
├── src/
│   ├── EnglishPhoneticHelper/
│   │   └── index.vue      # 主功能组件
│   ├── App.vue            # 根组件（路由处理）
│   ├── main.js            # Vue 应用入口
│   ├── style.css          # 全局样式
│   └── utools-api-types.md # uTools API 参考文档
├── index.html             # HTML 入口
├── plugin.json            # uTools 插件配置
├── vite.config.js         # Vite 配置
├── package.json           # 项目依赖
└── CLAUDE.md              # Claude Code 工作指导
```

### 常用命令

```bash
# 开发
npm run dev      # 启动开发服务器 http://localhost:5173
npm run build    # 构建生产版本（输出到 dist/）

# uTools 开发流程
# 1. npm run build
# 2. 在 uTools 中：偏好设置 → 开发者工具 → 插件开发 → 新建插件
# 3. 选择项目根目录（包含 plugin.json）
```

### 调试技巧

- **开发调试**: 使用 `npm run dev` 启动开发服务器
- **uTools 调试**: 在 uTools 插件开发界面中按 F12 打开开发者工具
- **日志查看**: 使用 `console.log()` 在开发者工具中查看日志
- **数据查看**: uTools 数据库内容可在开发者工具的 Application 标签查看

---

## Contributing

欢迎贡献！请随时提交 Pull Request。

### 贡献指南

```bash
# 1. Fork 仓库到你的账号
# 2. 克隆你的 Fork
git clone https://gitee.com/YOUR_USERNAME/sn-tool-english-phonetic.git
cd SnTool-EnglishPhonetic

# 3. 安装依赖并开发
npm install
npm run dev

# 4. 创建功能分支
git checkout -b feature/your-feature-name

# 5. 提交更改
git add .
git commit -m "feat: 描述你的功能"

# 6. 推送到你的 Fork 并创建 Pull Request
git push origin feature/your-feature-name
```

### 贡献领域

- **功能开发**: 添加新功能和特性
- **Bug 修复**: 修复问题并提高稳定性
- **文档改进**: 完善指南、示例和教程
- **性能优化**: 优化代码和提高效率
- **UI/UX 改进**: 改善用户界面和体验

---

## License

本项目采用 **MIT License** 开源协议 - 详见 [LICENSE](LICENSE) 文件。

---

## Acknowledgments

### 设计理念

> **"让英文学习更简单、更有趣"**

通过 AI 技术结合中文谐音助记法，帮助用户突破英语发音的难关，让学习过程更加高效和有趣。

---

<div align="center">
  <p>
    <strong>Built with ❤️ by kaiouyang</strong><br>
    <sub>AI-powered English learning assistant for uTools</sub>
  </p>
  <p>
    <a href="https://gitee.com/kaiouyang-sn/sn-tool-english-phonetic">Gitee Repository</a> ·
    <a href="https://www.u.tools/">uTools Website</a>
  </p>
</div>
