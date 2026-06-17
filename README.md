# SnTool-EnglishPhonetic

uTools 插件 — 使用 AI 为英文单词生成中文谐音助记符，帮助记忆发音和含义。

## 功能

- 输入英文单词，AI 自动生成 IPA 音标、中文释义、谐音记忆（带拼音标注）、发音描述和例句
- 1.5 秒防抖自动翻译，来自 uTools 搜索框的输入立即执行
- 结果缓存（7 天 TTL），避免重复请求
- 查询历史（最多 20 条），支持点击回溯和单条删除
- 单词发音（Web Speech API）、一键复制、导出文本

## 技术栈

| 类别 | 技术 |
|------|------|
| 框架 | Vue 3 + Vite |
| 样式 | SCSS + CSS 自定义属性（`--b3-*` 命名空间） |
| 图标 | @iconify/vue + @mdi/js（tree-shakeable） |
| AI | OpenAI 兼容端点（DeepSeek / 通义千问 / 智谱 GLM / Moonshot） |
| 持久化 | uTools Database API |

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 配置 API

复制配置模板并填入你的 API Key：

```bash
cp src/config/api.example.js src/config/api.js
```

编辑 `src/config/api.js`：

```js
export const API_CONFIG = {
  endpoint: 'https://api.deepseek.com/chat/completions',
  model: 'deepseek-v4-flash',
  apiKey: 'sk-your-api-key-here'
};
```

> `api.js` 已加入 `.gitignore`，不会提交到仓库。

**支持的 API 提供商：**

| 提供商 | 端点 | 默认模型 |
|--------|------|----------|
| DeepSeek | `api.deepseek.com/chat/completions` | `deepseek-v4-flash` |
| 通义千问 | `dashscope.aliyuncs.com/compatible-mode/v1/chat/completions` | `qwen-plus` |
| 智谱 GLM | `open.bigmodel.cn/api/paas/v4/chat/completions` | `glm-4-flash-250414` |
| Moonshot | `api.moonshot.cn/v1/chat/completions` | `kimi-k2.6` |

API Key 获取：
- DeepSeek → [platform.deepseek.com](https://platform.deepseek.com/)
- 通义千问 → [阿里云百炼](https://help.aliyun.com/zh/model-studio/get-api-key)
- 智谱 GLM → [open.bigmodel.cn](https://open.bigmodel.cn/)
- Moonshot → [platform.kimi.com](https://platform.kimi.com/)

### 3. 开发与构建

```bash
npm run dev      # 开发服务器 http://localhost:5173
npm run build    # 生产构建 → dist/
```

### 4. 安装到 uTools

1. 运行 `npm run build`
2. 打开 uTools → 偏好设置 → 开发者工具 → 插件开发 → 新建插件
3. 选择项目根目录（包含 `plugin.json`）

**触发方式：** 在 uTools 搜索框输入 `英语谐音`、`英语学习`、`谐音`、`英文发音` 或 `phonetic`，也可选中单词后通过超级面板触发。

## 项目结构

```
src/
├── config/
│   ├── api.example.js    # API 配置模板（提交到 Git）
│   ├── api.js            # 本地 API 配置（.gitignore）
│   └── icons.js          # Iconify 图标集中注册
├── services/
│   ├── api.js            # API 调用服务（错误处理、JSON 解析、thinking 模式）
│   └── cache.js          # 缓存管理（TTL 过期、Key 生成）
├── EnglishPhoneticHelper/
│   └── index.vue         # 主功能组件（UI + 业务逻辑）
├── _variables.scss       # 设计 Token（圆角、间距、字体、动画）
├── theme.scss            # CSS 自定义属性（主题变量）
├── App.vue               # 根组件（uTools 路由）
└── main.js               # Vue 应用初始化
```

## API 调用特性

- **JSON 模式**：`response_format: { type: 'json_object' }` 强制结构化输出
- **Thinking 控制**：DeepSeek 模型自动关闭思考模式（`thinking: { type: 'disabled' }`），节省 token
- **错误映射**：401/402/403/429/500/502/503/504 状态码自动映射为用户友好提示
- **响应解析**：自动剥离 ` ```json ``` ` markdown 代码块包裹
- **缓存策略**：Key 格式 `cache_${model}_${word}`，切换模型后不命中旧缓存

## 许可证

MIT
