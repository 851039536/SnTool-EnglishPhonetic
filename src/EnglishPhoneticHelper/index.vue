<template>
  <div class="github-dark">
    <div class="container">
      <header>
        <h1>🎧 英语谐音助手 v1.3</h1>
        <p>使用 AI 生成谐音帮助记忆单词发音与含义</p>
        <button @click="toggleApiConfig" class="btn-config" title="API配置">
          ⚙️
        </button>
      </header>

      <!-- API 配置浮层 -->
      <div v-show="showApiConfig" class="config-modal">
        <div class="config-overlay" @click="toggleApiConfig"></div>
        <div class="config-panel">
          <div class="config-header">
            <h2>⚙️ API 配置</h2>
            <button @click="toggleApiConfig" class="btn-close">×</button>
          </div>
          <div class="config-content">
            <div class="form-group">
              <label>选择预设</label>
              <select v-model="selectedPreset" @change="applyPreset" class="input">
                <option value="">自定义</option>
                <option value="openai">OpenAI</option>
                <option value="qwen">通义千问</option>
                <option value="deepseek">DeepSeek</option>
                <option value="zhipu">智谱 GLM</option>
                <option value="kimi">Moonshot Kimi</option>
              </select>
            </div>
            <div class="form-group">
              <label>API 端点</label>
              <input v-model="apiConfig.endpoint" type="text" class="input"
                placeholder="https://api.example.com/v1/chat/completions" />
              <span class="input-tip">支持 OpenAI 兼容格式的接口</span>
            </div>
            <div class="form-group">
              <label>API Key</label>
              <input v-model="apiConfig.apiKey" type="password" class="input" placeholder="sk-..." />
            </div>
            <div class="form-group">
              <label>模型名称</label>
              <input v-model="apiConfig.model" type="text" class="input" placeholder="gpt-3.5-turbo" />
            </div>
            <button @click="saveApiConfig" class="btn btn-primary">保存配置</button>
            <span v-if="configSaved" class="save-tip">✓ 已保存</span>
          </div>
        </div>
      </div>

      <!-- 输入区域 -->
      <div class="card">
        <h2>✍️ 输入英文单词</h2>
        <div class="input-group">
          <div class="form-group">
            <label>英文单词</label>
            <input v-model="word" @keyup.enter="generate" @input="validateInput" class="input"
              placeholder="例如：apple、wonderful、beautiful;输入完成后将自动翻译..." maxlength="50" />
            <span v-if="inputError" class="input-error">{{ inputError }}</span>
            <span v-else class="input-tip">支持中英文输入，最多50个字符</span>
          </div>
        </div>
        <div class="status-bar">
          <span v-if="isGenerating" class="status-tip translating">🔄 生成中...</span>
          <span v-else-if="!isApiConfigured" class="status-tip error">⚠️ 请先配置 API</span>
          <span v-else-if="word.trim()" class="status-tip ready">✓ 就绪</span>
          <span v-else class="status-tip">✏️ 请输入英文单词</span>
        </div>
        <!-- 注意：生成按钮已移除，改为自动翻译 -->
      </div>

      <!-- 结果显示区域 -->
      <div v-if="result" class="card result-card">
        <h2>📝 谐音记忆方案</h2>

        <div class="result-section">
          <div class="result-display">
            <div class="result-header-line">
              <span class="result-word">{{ result.word }}</span>
              <span class="result-phonetic">{{ result.phonetic }}</span>
            </div>

            <div class="result-item">
              <span class="label">音标：</span>
              <span class="value">{{ result.phonetic }}</span>
            </div>

            <div class="result-item">
              <span class="label">释义：</span>
              <span class="value">{{ result.meaning }}</span>
            </div>

            <div class="result-item">
              <span class="label">谐音：</span>
              <div class="phonetic-content">
                <div class="pinyin-box">
                  {{ result.phoneticMnemonic }}
                </div>
                <button @click="copyPhonetic(result.phoneticMnemonic)" class="copy-btn"
                  :class="{ copied: copiedPhonetic }">
                  {{ copiedPhonetic ? '✓' : '📋' }}
                </button>
              </div>
            </div>

            <div class="result-item">
              <span class="label">发音：</span>
              <span class="value">{{ result.pronunciation }}</span>
            </div>
          </div>
        </div>

        <div class="button-group">
          <button @click="copyResult" class="btn" :class="{ 'btn-copied': copiedAll }">
            {{ copiedAll ? '✓ 已复制' : '📋 复制全部' }}
          </button>
          <button @click="exportResult" class="btn">💾 导出</button>
          <button @click="clearResult" class="btn btn-outline">🗑️ 清空</button>
        </div>
      </div>

      <!-- 错误提示 -->
      <div v-if="error" class="card error-card">
        <h2>❌ 出错</h2>
        <p>{{ error }}</p>
      </div>

      <!-- 历史记录 -->
      <div v-if="history.length > 0" class="card history-card">
        <h2>📚 历史记录</h2>
        <div class="history-list">
          <div v-for="(item, index) in history" :key="index" class="history-item" @click="loadFromHistory(item)">
            <div class="history-word">{{ item.word }}</div>
            <div class="history-meaning">{{ item.meaning }}</div>
            <button @click.stop="removeFromHistory(index)" class="history-delete" title="删除">
              ×
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch, nextTick, onUnmounted } from 'vue';

const word = ref('');
const result = ref(null);
const error = ref('');
const history = ref([]);
const copiedPhonetic = ref(false);
const copiedAll = ref(false);
const isGenerating = ref(false);
const isFromUtools = ref(false);
let debounceTimer = null;
const wordCache = ref(new Map()); // 单词缓存，key: 单词, value: 结果对象
const inputError = ref(''); // 输入验证错误提示

const showApiConfig = ref(false);
const selectedPreset = ref('');
const apiConfig = ref({
  endpoint: '',
  apiKey: '',
  model: 'gpt-3.5-turbo'
});
const configSaved = ref(false);

// API 预设配置
const presets = {
  openai: {
    endpoint: 'https://api.openai.com/v1/chat/completions',
    model: 'gpt-3.5-turbo'
  },
  qwen: {
    endpoint: 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions',
    model: 'qwen-turbo'
  },
  deepseek: {
    endpoint: 'https://api.deepseek.com/v1/chat/completions',
    model: 'deepseek-chat'
  },
  zhipu: {
    endpoint: 'https://open.bigmodel.cn/api/paas/v4/chat/completions',
    model: 'glm-4-flash'
  },
  kimi: {
    endpoint: 'https://api.moonshot.cn/v1/chat/completions',
    model: 'moonshot-v1-8k'
  }
};

// 接收来自 App.vue 的 enterAction prop
const props = defineProps({
  enterAction: {
    type: Object,
    default: () => ({})
  }
});

// 计算属性
const isApiConfigured = computed(() => {
  return apiConfig.value.endpoint && apiConfig.value.apiKey;
});

// 切换 API 配置面板
function toggleApiConfig() {
  showApiConfig.value = !showApiConfig.value;
}

// 应用预设
function applyPreset() {
  if (selectedPreset.value && presets[selectedPreset.value]) {
    const preset = presets[selectedPreset.value];
    apiConfig.value.endpoint = preset.endpoint;
    apiConfig.value.model = preset.model;
  }
}

// 保存 API 配置
function saveApiConfig() {
  try {
    const config = {
      ...apiConfig.value,
      preset: selectedPreset.value
    };
    // 使用 uTools 数据库存储
    window.utools.db.put({
      _id: 'english_phonetic_api_config',
      data: config
    });
    configSaved.value = true;
    setTimeout(() => {
      configSaved.value = false;
    }, 2000);
  } catch (e) {
    error.value = '保存配置失败';
  }
}

// 加载 API 配置
function loadApiConfig() {
  try {
    // 从 uTools 数据库读取
    const saved = window.utools.db.get('english_phonetic_api_config');
    if (saved && saved.data) {
      const config = saved.data;
      apiConfig.value = {
        endpoint: config.endpoint || '',
        apiKey: config.apiKey || '',
        model: config.model || 'gpt-3.5-turbo'
      };
      selectedPreset.value = config.preset || '';
    }
  } catch (e) {
    console.error('加载配置失败', e);
  }
}

// 验证输入
function validateInput(event) {
  const value = event.target.value;

  // 检查长度
  if (value.length > 50) {
    inputError.value = '单词长度不能超过50个字符';
    word.value = value.slice(0, 50);
    return;
  }

  // 检查特殊字符（只允许中文、英文字母、空格、连字符）
  const validPattern = /^[a-zA-Z\u4e00-\u9fa5\s-]*$/;
  if (!validPattern.test(value)) {
    inputError.value = '只允许输入中文、英文字母、空格和连字符';
    // 移除非法字符
    word.value = value.replace(/[^a-zA-Z\u4e00-\u9fa5\s-]/g, '');
    return;
  }

  // 验证通过
  inputError.value = '';
}

// 获取 AI 提示词
function getPrompt(w) {
  return `你是一个英语学习专家。请为英文单词"${w}"提供以下信息,用JSON格式返回:

{
  "word": "英文单词",
  "phonetic": "IPA国际音标,如/ˈsɪstəm/",
  "meaning": "中文释义,简洁准确",
  "phoneticMnemonic": "中文谐音(使用英式自然发音,带拼音标注),如:西斯腾(xī sī téng)",
  "pronunciation": "发音描述(包括重音位置、音节特点)"
}

要求:
1. 音标使用标准IPA国际音标格式
2. 谐音使用英式自然发音,中文谐音要贴近实际英语口语,并附带完整拼音标注(如:xī sī téng)
3. 发音描述简洁明了,避免使用引号
4. 返回有效的JSON,不要有其他解释`;
}

// 通过 AI 生成
async function generate() {
  try {
    error.value = '';
    const w = word.value.trim();

    if (!w) {
      error.value = '';
      result.value = null;
      return;
    }

    // 验证单词格式
    if (w.length > 50) {
      error.value = '单词长度不能超过50个字符';
      return;
    }

    const validPattern = /^[a-zA-Z\u4e00-\u9fa5\s-]+$/;
    if (!validPattern.test(w)) {
      error.value = '只允许输入中文、英文字母、空格和连字符';
      return;
    }

    if (!isApiConfigured.value) {
      error.value = '请先配置 API';
      return;
    }

    // 检查缓存
    const cached = wordCache.value.get(w.toLowerCase());
    if (cached) {
      result.value = cached;
      return;
    }

    isGenerating.value = true;
    error.value = '';

    const response = await fetch(apiConfig.value.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiConfig.value.apiKey}`
      },
      body: JSON.stringify({
        model: apiConfig.value.model,
        messages: [
          {
            role: 'user',
            content: getPrompt(w)
          }
        ],
        temperature: 0.3
      })
    });

    if (!response.ok) {
      throw new Error(`API 请求失败: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    const resultText = data.choices?.[0]?.message?.content || '';

    // 解析 JSON 结果
    let jsonText = resultText.trim();
    if (jsonText.startsWith('```')) {
      jsonText = jsonText.replace(/```json\n?/g, '').replace(/```\n?/g, '');
    }

    const parsed = JSON.parse(jsonText);

    result.value = {
      word: parsed.word || w,
      phonetic: parsed.phonetic || '',
      meaning: parsed.meaning || '',
      phoneticMnemonic: parsed.phoneticMnemonic || '',
      pronunciation: parsed.pronunciation || ''
    };

    // 存入缓存
    wordCache.value.set(w.toLowerCase(), result.value);
    saveCache();

    // 添加到历史记录
    addToHistory({
      word: result.value.word,
      phonetic: result.value.phonetic,
      meaning: result.value.meaning,
      phoneticMnemonic: result.value.phoneticMnemonic,
      pronunciation: result.value.pronunciation
    });

  } catch (e) {
    error.value = 'AI 生成失败：' + (e.message || '未知错误');
  } finally {
    isGenerating.value = false;
  }
}

// 复制谐音
async function copyPhonetic(text) {
  try {
    await navigator.clipboard.writeText(text);
    copiedPhonetic.value = true;
    setTimeout(() => {
      copiedPhonetic.value = false;
    }, 2000);
  } catch (err) {
    error.value = '复制失败';
  }
}

// 复制完整结果
async function copyResult() {
  if (!result.value) return;
  try {
    const text = `单词：${result.value.word}

音标：${result.value.phonetic}

释义：${result.value.meaning}

谐音：${result.value.phoneticMnemonic}

发音：${result.value.pronunciation}`;

    await navigator.clipboard.writeText(text);
    copiedAll.value = true;
    setTimeout(() => {
      copiedAll.value = false;
    }, 2000);
  } catch (err) {
    error.value = '复制失败';
  }
}

// 导出结果
function exportResult() {
  if (!result.value) return;
  try {
    const content = `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🎧 英语谐音助手 - 学习记录
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

单词：${result.value.word}

音标：${result.value.phonetic}

释义：${result.value.meaning}

谐音：${result.value.phoneticMnemonic}

发音：${result.value.pronunciation}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
生成时间: ${new Date().toLocaleString('zh-CN')}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`;

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${result.value.word}_${Date.now()}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  } catch (e) {
    error.value = '导出失败：' + e.message;
  }
}

// 清空结果
function clearResult() {
  result.value = null;
  word.value = '';
  error.value = '';
}

// 添加到历史记录
function addToHistory(item) {
  const exists = history.value.some(h => h.word === item.word);
  if (!exists) {
    history.value.unshift(item);
    if (history.value.length > 20) {
      history.value.pop();
    }
    saveHistory();
  }
}

// 从历史记录加载
function loadFromHistory(item) {
  word.value = item.word;
  // 从历史记录直接恢复结果
  result.value = {
    word: item.word,
    phonetic: item.phonetic,
    meaning: item.meaning,
    phoneticMnemonic: item.phoneticMnemonic || '',
    pronunciation: item.pronunciation || ''
  };
}

// 从历史记录删除
function removeFromHistory(index) {
  history.value.splice(index, 1);
  saveHistory();
}

// 保存历史记录到本地存储
function saveHistory() {
  try {
    // 使用 uTools 数据库存储
    window.utools.db.put({
      _id: 'english_phonetic_history',
      data: history.value
    });
  } catch (e) {
    console.error('保存历史记录失败:', e);
  }
}

// 从本地存储加载历史记录
function loadHistory() {
  try {
    // 从 uTools 数据库读取
    const saved = window.utools.db.get('english_phonetic_history');
    if (saved && saved.data) {
      history.value = saved.data;
    }
  } catch (e) {
    console.error('加载历史记录失败:', e);
  }
}

// 保存缓存到本地存储
function saveCache() {
  try {
    const cacheArray = Array.from(wordCache.value.entries());
    window.utools.db.put({
      _id: 'english_phonetic_cache',
      data: cacheArray
    });
  } catch (e) {
    console.error('保存缓存失败:', e);
  }
}

// 从本地存储加载缓存
function loadCache() {
  try {
    const saved = window.utools.db.get('english_phonetic_cache');
    if (saved && saved.data && Array.isArray(saved.data)) {
      wordCache.value = new Map(saved.data);
    }
  } catch (e) {
    console.error('加载缓存失败:', e);
  }
}

// 监听单词输入变化，自动翻译
watch(word, (newValue) => {
  // 如果是来自 uTools 的输入，立即翻译
  if (isFromUtools.value) {
    isFromUtools.value = false; // 重置标记

    // 清除之前的定时器
    if (debounceTimer) {
      clearTimeout(debounceTimer);
    }

    // 短暂延迟后立即翻译，确保 API 配置已加载
    setTimeout(() => {
      if (isApiConfigured.value && newValue.trim()) {
        generate();
      }
    }, 100);
    return;
  }

  // 清除之前的定时器
  if (debounceTimer) {
    clearTimeout(debounceTimer);
  }

  // 如果输入为空，清空结果
  if (!newValue.trim()) {
    result.value = null;
    error.value = '';
    return;
  }

  // 延迟1.5秒后自动翻译（手动输入的情况）
  debounceTimer = setTimeout(() => {
    if (isApiConfigured.value && newValue.trim()) {
      generate();
    }
  }, 1500);
});

onMounted(() => {
  loadApiConfig();
  loadHistory();
  loadCache();
});

onUnmounted(() => {
  // 清理定时器
  if (debounceTimer) {
    clearTimeout(debounceTimer);
  }
});

// 监听 enterAction 变化,处理 uTools 输入
watch(() => props.enterAction, (action) => {
  if (!action || !action.payload) {
    return;
  }

  // 每次进入时重新加载配置,确保数据不丢失
  loadApiConfig();

  let text = '';

  // 处理 over 类型(从搜索框过来的文本)
  if (action.type === 'over') {
    if (typeof action.payload === 'string') {
      text = action.payload;
    } else if (action.payload.text) {
      text = action.payload.text;
    }
  }
  // 处理直接输入的情况
  else if (typeof action.payload === 'string') {
    text = action.payload;
  } else if (action.payload.text) {
    text = action.payload.text;
  }

  // 如果获取到文本,填充并翻译
  if (text.trim()) {
    // 先设置标记
    isFromUtools.value = true;
    // 使用 nextTick 确保在下一个 tick 设置值,这样 watch 能正确触发
    nextTick(() => {
      word.value = text.trim();
    });
  }
}, {
  immediate: true,
  deep: true
});
</script>

<style scoped>
.github-dark {
  background-color: #0d1117;
  color: #c9d1d9;
  min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans', Helvetica, Arial, sans-serif;
  padding: 20px;
}

.container {
  max-width: 700px;
  margin: 0 auto;
}

header {
  text-align: center;
  margin-bottom: 20px;
  position: relative;
}

header h1 {
  font-size: 24px;
  margin-bottom: 8px;
  color: #58a6ff;
}

header p {
  color: #8b949e;
  font-size: 16px;
  margin: 0;
}

.btn-config {
  position: absolute;
  top: 0;
  right: 0;
  padding: 8px 12px;
  font-size: 18px;
  border-radius: 6px;
  border: 1px solid #30363d;
  background: #21262d;
  color: #6b7280;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-config:hover {
  background: #30363d;
  color: #58a6ff;
  transform: rotate(45deg);
}

.card {
  background: #161b22;
  border: 1px solid #30363d;
  border-radius: 6px;
  padding: 15px;
  margin-bottom: 10px;
}

.card h2 {
  margin-top: 0;
  font-size: 20px;
  color: #c9d1d9;
  margin-bottom: 15px;
}

.form-group {
  margin-bottom: 11px;
}

.form-group label {
  display: block;
  margin-bottom: 6px;
  color: #8b949e;
  font-size: 14px;
  font-weight: 500;
}

.input {
  width: 100%;
  padding: 10px 12px;
  background: #0d1117;
  border: 1px solid #30363d;
  border-radius: 6px;
  color: #c9d1d9;
  font-size: 14px;
  box-sizing: border-box;
}

.input:focus {
  outline: none;
  border-color: #58a6ff;
  box-shadow: 0 0 0 2px rgba(88, 166, 255, 0.2);
}

.input-group {
  margin-bottom: 14px;
}

.btn {
  padding: 10px 16px;
  font-size: 14px;
  border-radius: 6px;
  border: 1px solid #30363d;
  background: #21262d;
  color: #c9d1d9;
  cursor: pointer;
  transition: all 0.2s;
}

.btn:hover:not(:disabled) {
  background: #30363d;
  border-color: #58a6ff;
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-primary {
  background: #238636;
  border-color: #2ea043;
  color: white;
}

.btn-primary:hover:not(:disabled) {
  background: #2ea043;
}

.btn-outline {
  background: transparent;
  border-color: #30363d;
}

.btn-copied {
  background: #238636 !important;
  border-color: #2ea043 !important;
  color: #aaffc9 !important;
  animation: copySuccess 0.3s ease;
}

@keyframes copySuccess {
  0% {
    transform: scale(1);
  }

  50% {
    transform: scale(1.05);
  }

  100% {
    transform: scale(1);
  }
}

.button-group {
  display: flex;
  gap: 8px;
  margin-top: 15px;
}

.config-modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
}

.config-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(4px);
}

.config-panel {
  position: relative;
  background: #161b22;
  border: 1px solid #30363d;
  border-radius: 8px;
  width: 90%;
  max-width: 500px;
  max-height: 80vh;
  overflow-y: auto;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
}

.config-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid #30363d;
  position: sticky;
  top: 0;
  background: #161b22;
  z-index: 1;
}

.config-header h2 {
  margin: 0;
  font-size: 18px;
  color: #c9d1d9;
}

.btn-close {
  padding: 4px 10px;
  font-size: 24px;
  line-height: 1;
  border: none;
  background: transparent;
  color: #8b949e;
  cursor: pointer;
  transition: color 0.2s;
}

.btn-close:hover {
  color: #c9d1d9;
}

.config-content {
  padding: 20px;
}

.input-tip {
  display: block;
  margin-top: 4px;
  color: #8b949e;
  font-size: 12px;
}

.input-error {
  display: block;
  margin-top: 4px;
  color: #f85149;
  font-size: 12px;
}

.save-tip {
  margin-left: 10px;
  color: #8b949e;
  font-size: 13px;
}

.status-bar {
  margin-top: -8px;
  padding: 8px 0;
  font-size: 13px;
}

.status-tip {
  color: #8b949e;
}

.status-tip.translating {
  color: #58a6ff;
}

.status-tip.error {
  color: #f85149;
}

.status-tip.ready {
  color: #3fb950;
}

.result-card {
  background: linear-gradient(135deg, #161b22 0%, #0d1117 100%);
  border: 1px solid #30363d;
}

.result-section {
  margin-bottom: 15px;
}

.result-display {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.result-header-line {
  display: flex;
  align-items: baseline;
  gap: 12px;
  margin-bottom: 12px;
  padding-bottom: 12px;
  border-bottom: 2px solid #30363d;
}

.result-word {
  font-size: 28px;
  font-weight: bold;
  color: #58a6ff;
  margin: 0;
}

.result-phonetic {
  font-size: 16px;
  color: #8b949e;
  font-weight: normal;
  font-style: italic;
}

.result-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 5px;
  background: #0d1117;
  border-radius: 4px;
}

.label {
  min-width: 50px;
  color: #79c0ff;
  font-weight: 600;
  flex-shrink: 0;
}

.value {
  color: #c9d1d9;
  flex: 1;
  word-break: break-word;
}

.phonetic-content {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
}

.pinyin-box {
  background: #0d1117;
  border: 1px solid #30363d;
  border-radius: 4px;
  padding: 8px 12px;
  color: #79c0ff;
  font-weight: 600;
  flex: 1;
  font-size: 15px;
}

.copy-btn {
  padding: 6px 10px;
  font-size: 12px;
  border: 1px solid #30363d;
  background: #21262d;
  border-radius: 4px;
  color: #8b949e;
  cursor: pointer;
  transition: all 0.2s;
  flex-shrink: 0;
}

.copy-btn:hover {
  background: #30363d;
  border-color: #58a6ff;
  color: #58a6ff;
}

.copy-btn.copied {
  background: #238636;
  border-color: #2ea043;
  color: #aaffc9;
}

.error-card {
  background: #3d1f1a;
  border-color: #8b2c2c;
}

.error-card h2 {
  color: #f85149;
}

.error-card p {
  color: #c9d1d9;
  margin: 0;
}

.history-card {
  background: #161b22;
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.history-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  background: #0d1117;
  border: 1px solid #30363d;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s;
}

.history-item:hover {
  background: #21262d;
  border-color: #58a6ff;
}

.history-word {
  font-size: 16px;
  font-weight: 600;
  color: #79c0ff;
  min-width: 80px;
}

.history-meaning {
  flex: 1;
  color: #8b949e;
  font-size: 13px;
}

.history-delete {
  padding: 4px 8px;
  background: transparent;
  border: 1px solid #30363d;
  color: #8b949e;
  cursor: pointer;
  border-radius: 3px;
  transition: all 0.2s;
  flex-shrink: 0;
}

.history-delete:hover {
  color: #f85149;
  border-color: #f85149;
}
</style>
