/**
 * API 配置示例文件
 *
 * 操作步骤：
 * 1. 复制本文件 → 重命名为 api.js
 * 2. 将 apiKey 字段填入你的 API Key
 * 3. api.js 已加入 .gitignore，不会被提交
 *
 * API Key 获取：
 * - DeepSeek: https://platform.deepseek.com/ → API Keys → 创建
 * - 通义千问: https://help.aliyun.com/zh/model-studio/get-api-key
 * - 智谱 GLM: https://open.bigmodel.cn/ → API Keys
 * - Moonshot: https://platform.kimi.com/ → API Key 管理
 */

export const API_CONFIG = {
  endpoint: 'https://api.deepseek.com/chat/completions',
  model: 'deepseek-v4-flash',
  apiKey: 'sk-xxxxxxxxxxxx'          // ← 替换为你的 API Key
};
