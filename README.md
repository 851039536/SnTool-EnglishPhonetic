# 🎧 英语谐音助手 - uTools 插件

> 使用 AI 生成谐音帮助记忆英文单词发音与含义

## 📖 项目简介

英语谐音助手是一款基于 Vue 3 开发的 uTools 插件，通过 AI 大模型为英文单词生成带拼音标注的中文谐音，帮助用户快速记忆单词发音和含义。

### ✨ 核心特性

  ▪ AI 智能生成标准 IPA 音标和中文谐音
  ▪ 支持带拼音标注的发音记忆（如：system → 西斯腾 xī sī téng）
  ▪ 自动翻译功能，输入后 1.5 秒自动生成结果
  ▪ 支持从 uTools 搜索框直接输入单词
  ▪ 智能缓存机制，重复查询秒级响应
  ▪ 历史记录管理，最多保存 20 条记录
  ▪ 支持结果导出为文本文件

## 🚀 快速开始

### 环境要求

  ▪ Node.js >= 14.0
  ▪ npm >= 6.0
  ▪ uTools 客户端

### 安装依赖

```bash
npm install
```

### 开发模式

```bash
npm run dev
```

开发服务器将在 http://localhost:5173 启动

### 构建生产版本

```bash
npm run build
```

构建完成后，产物将输出到 `dist` 目录

## 📦 uTools 插件安装

### 方式一：开发者模式安装

1. 执行 `npm run build` 构建项目
2. 打开 uTools，进入「偏好设置」→「开发者工具」
3. 点击「插件开发」→「新建插件」
4. 选择项目根目录（包含 plugin.json 的目录）
5. 插件将自动安装并激活

### 方式二：打包安装

1. 构建项目后，将以下文件打包：

    - dist/ 目录下所有文件
    - public/plugin.json
    - public/preload/ 目录
    - public/logo.png（如果有）
2. 在 uTools 开发者工具中选择「打包插件」
3. 生成 .upx 插件包后即可分发安装

## 🔧 使用指南

### 1. 配置 API

首次使用前，需要配置 AI API 接口：

① 点击右上角「⚙️」按钮打开配置面板

② 选择预设平台（或自定义）：
   ▪ OpenAI（gpt-3.5-turbo）
   ▪ 通义千问（qwen-turbo）
   ▪ DeepSeek（deepseek-chat）
   ▪ 智谱 GLM（glm-4-flash）
   ▪ Moonshot Kimi（moonshot-v1-8k）

③ 填入对应的 API Key

④ 点击「保存配置」

### 2. 查询单词

方式一：直接输入
  ▪ 在输入框中输入英文单词
  ▪ 等待 1.5 秒自动生成结果
  ▪ 或按 Enter 键立即生成

方式二：从 uTools 搜索框
  ▪ 在 uTools 中输入关键词：英语谐音 / phonetic
  ▪ 选中文本后，通过「超级面板」→「英语谐音」
  ▪ 自动填充并翻译

### 3. 结果展示

生成结果包含以下内容：

```
单词：system
音标：/ˈsɪstəm/
释义：系统；体系
谐音：西斯腾(xī sī téng)
发音：重音在第一音节，si 发音清晰
```

### 4. 功能操作

  📋 复制谐音    点击谐音旁的「📋」按钮
  📋 复制全部    复制完整的单词信息
  💾 导出        导出为 .txt 文本文件
  🗑️ 清空        清空当前结果
  📚 历史记录    点击历史记录可快速加载

## 🛠️ 技术栈

  框架：Vue 3 (Composition API + script setup)
  构建工具：Vite
  样式：原生 CSS (GitHub Dark 主题)
  AI 接口：支持 OpenAI 兼容格式的所有 LLM
  存储：uTools Database API
  剪贴板：Clipboard API

## 📁 项目结构

```
SnTool-EnglishPhonetic/
├── public/
│   ├── preload/
│   │   ├── services.js         # uTools 预加载脚本
│   │   └── package.json
│   ├── plugin.json              # uTools 插件配置
│   └── logo.png                 # 插件图标
├── src/
│   ├── EnglishPhoneticHelper/
│   │   └── index.vue            # 主功能组件
│   ├── App.vue                  # 根组件
│   ├── main.js                  # 应用入口
│   └── main.css                 # 全局样式
├── index.html                   # HTML 入口
├── vite.config.js               # Vite 配置
├── package.json                 # 项目配置
└── README.md                    # 项目说明
```

## 🔌 uTools API 使用

### 数据持久化

使用 uTools 数据库 API 存储配置、历史记录和缓存：

```javascript
// 保存数据
window.utools.db.put({
  _id: 'english_phonetic_api_config',
  data: config
})

// 读取数据
const saved = window.utools.db.get('english_phonetic_api_config')
```

### 获取输入内容

从 uTools 搜索框或超级面板获取文本：

```javascript
// 监听 enterAction
watch(() => props.enterAction, (action) => {
  if (action.type === 'over') {
    const text = action.payload.text
    // 自动填充并翻译
  }
})
```

## ⚙️ 配置说明

### plugin.json 配置

```json
{
  "main": "index.html",
  "preload": "preload/services.js",
  "development": {
    "main": "http://localhost:5173"
  },
  "features": [
    {
      "code": "phonetic",
      "explain": "英语谐音助手",
      "mainHide": true,
      "cmds": ["英语谐音", "英语学习", "谐音", "英文发音", "phonetic"]
    }
  ]
}
```

### vite.config.js 配置

```javascript
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  base: './',
  build: {
    outDir: 'dist',
    assetsDir: 'assets'
  }
})
```

## 🎯 核心功能实现

### 智能缓存机制

```javascript
const wordCache = ref(new Map())

// 查询前先检查缓存
const cached = wordCache.value.get(word.toLowerCase())
if (cached) {
  result.value = cached
  return
}

// 生成结果后存入缓存
wordCache.value.set(word.toLowerCase(), result.value)
saveCache()
```

### 自动翻译防抖

```javascript
let debounceTimer = null

watch(word, (newValue) => {
  if (debounceTimer) {
    clearTimeout(debounceTimer)
  }
  
  // 延迟 1.5 秒后自动翻译
  debounceTimer = setTimeout(() => {
    if (isApiConfigured.value && newValue.trim()) {
      generate()
    }
  }, 1500)
})
```

### AI Prompt 设计

```javascript
function getPrompt(word) {
  return `你是一个英语学习专家。请为英文单词"${word}"提供以下信息,用JSON格式返回:

{
  "word": "英文单词",
  "phonetic": "IPA国际音标,如/ˈsɪstəm/",
  "meaning": "中文释义,简洁准确",
  "phoneticMnemonic": "中文谐音(使用英式自然发音,带拼音标注),如:西斯腾(xī sī téng)",
  "pronunciation": "发音描述(包括重音位置、音节特点)"
}

要求:
1. 音标使用标准IPA国际音标格式
2. 谐音使用英式自然发音,中文谐音要贴近实际英语口语,并附带完整拼音标注
3. 发音描述简洁明了
4. 返回有效的JSON,不要有其他解释`
}
```

## 📝 开发注意事项

1. 数据持久化
    ▪ 所有数据使用 uTools Database API 存储
    ▪ 避免使用 localStorage（uTools 环境可能不支持）
2. API 兼容性
    ▪ 支持所有 OpenAI 兼容格式的接口
    ▪ 使用标准的 chat/completions 端点
3. 性能优化
    ▪ 实现单词缓存，减少重复请求
    ▪ 使用防抖处理自动翻译
    ▪ 历史记录限制 20 条
4. 用户体验
    ▪ 提供实时状态提示
    ▪ 支持快捷键操作（Enter 生成）
    ▪ 复制操作带视觉反馈

## 🐛 常见问题

### Q1：为什么配置保存后重启丢失？

A：确保使用 uTools Database API 存储配置，而不是 localStorage。检查 `window.utools.db.put()` 是否正常调用。

### Q2：自动翻译不生效？

A：检查以下几点：
  ▪ API 是否正确配置
  ▪ 输入是否包含非法字符
  ▪ 网络连接是否正常
  ▪ API Key 是否有效

### Q3：如何调试插件？

A：在 uTools 开发者工具中：
  ▪ 右键插件 → 「检查」打开 DevTools
  ▪ 查看 Console 中的日志输出
  ▪ 使用 `npm run dev` 在浏览器中调试

### Q4：支持哪些 AI 平台？

A：支持所有 OpenAI 兼容格式的平台，包括但不限于：
  ▪ OpenAI GPT
  ▪ 通义千问
  ▪ DeepSeek
  ▪ 智谱 GLM
  ▪ Moonshot Kimi
  ▪ 其他兼容 OpenAI API 的服务