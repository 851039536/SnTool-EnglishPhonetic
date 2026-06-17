/**
 * API 调用服务
 *
 * 封装 OpenAI 兼容端点的 HTTP 请求逻辑：
 * - 统一错误处理（401/402/429/500/503）
 * - JSON 响应解析（自动剥离 markdown 代码块）
 * - DeepSeek thinking 模式控制
 * - response_format 强制 JSON 输出
 */

/** 缓存有效期：7 天 */
export const CACHE_TTL = 7 * 24 * 60 * 60 * 1000;

/**
 * 将 HTTP 状态码映射为用户友好的错误信息
 * @param {Response} response
 * @returns {Error}
 */
function mapHttpError(response) {
  const { status, statusText } = response;
  const messages = {
    401: 'API Key 无效或已过期，请检查配置',
    402: 'API 余额不足，请充值',
    403: 'API 访问被拒绝，请检查 Key 权限',
    429: '请求过于频繁，请稍后重试',
    500: '服务端内部错误，请稍后重试',
    502: '网关错误，请稍后重试',
    503: '服务过载或维护中，请稍后重试',
    504: '请求超时，请稍后重试'
  };
  return new Error(messages[status] || `请求失败: ${status} ${statusText}`);
}

/**
 * 从模型返回文本中提取 JSON 字符串
 * - 自动剥离 ```json ... ``` 代码块包裹
 * @param {string} text
 * @returns {string}
 */
function extractJson(text) {
  let json = text.trim();
  if (json.startsWith('```')) {
    json = json.replace(/```json\n?/g, '').replace(/```\n?/g, '');
  }
  return json.trim();
}

/**
 * 判断当前模型是否为 DeepSeek（需要特殊处理 thinking 参数）
 * @param {string} endpoint
 * @returns {boolean}
 */
function isDeepSeekModel(endpoint) {
  return endpoint.includes('api.deepseek.com');
}

/**
 * 调用 OpenAI 兼容 API 并返回解析后的 JSON 对象
 *
 * @param {Object} config - API 配置
 * @param {string} config.endpoint - 完整的 API 端点 URL
 * @param {string} config.apiKey - API Key
 * @param {string} config.model - 模型标识符
 * @param {string} prompt - 用户消息内容
 * @param {Object} [options] - 可选参数
 * @param {number} [options.temperature=0.3] - 温度（越低越确定）
 * @param {number} [options.maxTokens=2048] - 最大输出 token 数
 * @param {boolean} [options.jsonMode=true] - 是否强制 JSON 输出
 * @returns {Promise<Object>} 解析后的 JSON 结果
 */
export async function callAI(config, prompt, options = {}) {
  const {
    temperature = 0.3,
    maxTokens = 2048,
    jsonMode = true
  } = options;

  const body = {
    model: config.model,
    messages: [{ role: 'user', content: prompt }],
    temperature,
    max_tokens: maxTokens
  };

  // 强制 JSON 输出格式
  if (jsonMode) {
    body.response_format = { type: 'json_object' };
  }

  // DeepSeek: 关闭思考模式以节省 token（简单任务无需 CoT）
  if (isDeepSeekModel(config.endpoint)) {
    body.thinking = { type: 'disabled' };
  }

  const response = await fetch(config.endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.apiKey}`
    },
    body: JSON.stringify(body)
  });

  if (!response.ok) {
    throw mapHttpError(response);
  }

  const data = await response.json();
  const resultText = data.choices?.[0]?.message?.content || '';

  if (!resultText) {
    throw new Error('API 返回内容为空');
  }

  // 解析 JSON 响应
  try {
    return JSON.parse(extractJson(resultText));
  } catch {
    throw new Error('AI 返回格式异常，请重试');
  }
}
