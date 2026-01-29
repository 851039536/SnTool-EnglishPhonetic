<template>
  <div class="github-dark" :class="{ 'light-theme': !isDarkMode }">
    <div class="container">
      <header>
        <p>使用 AI 生成谐音帮助记忆单词发音与含义</p>
        <div class="header-buttons">
          <button @click="toggleTheme" class="btn-config" title="切换主题">
            {{ isDarkMode ? '☀️' : '🌙' }}
          </button>
          <button @click="toggleApiConfig" class="btn-config" title="API配置">⚙️</button>
          <button @click="toggleStats" class="btn-config" title="学习统计">📊</button>
        </div>
      </header>

      <!-- 学习统计浮层 -->
      <div v-show="showStats" class="config-modal">
        <div class="config-overlay" @click="toggleStats"></div>
        <div class="config-panel">
          <div class="config-header">
            <h2>📊 学习统计</h2>
            <button @click="toggleStats" class="btn-close">×</button>
          </div>
          <div class="config-content">
            <div class="stats-grid">
              <div class="stat-item">
                <div class="stat-value">{{ stats.totalWords }}</div>
                <div class="stat-label">已学单词</div>
              </div>
              <div class="stat-item">
                <div class="stat-value">{{ stats.totalSearches }}</div>
                <div class="stat-label">查询次数</div>
              </div>
              <div class="stat-item">
                <div class="stat-value">{{ stats.studyDays }}</div>
                <div class="stat-label">学习天数</div>
              </div>
              <div class="stat-item">
                <div class="stat-value">{{ stats.reviewCount }}</div>
                <div class="stat-label">复习次数</div>
              </div>
            </div>
            <div class="stat-details">
              <div class="detail-item">
                <span class="detail-label">学习进度：</span>
                <div class="progress-bar">
                  <div class="progress-fill" :style="{ width: studyProgress + '%' }"></div>
                </div>
                <span class="detail-value">{{ studyProgress }}%</span>
              </div>
              <div class="detail-item">
                <span class="detail-label">最后学习时间：</span>
                <span class="detail-value">{{ lastStudyTime }}</span>
              </div>
              <div class="detail-item">
                <span class="detail-label">平均学习时长：</span>
                <span class="detail-value">{{ stats.avgLearningTime }}</span>
              </div>
            </div>
            <button @click="resetStats" class="btn btn-outline" style="width: 100%; margin-top: 15px">重置统计</button>
          </div>
        </div>
      </div>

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
              <input
                v-model="currentPresetConfig.endpoint"
                type="text"
                class="input"
                placeholder="https://api.example.com/v1/chat/completions"
              />
              <span class="input-tip">支持 OpenAI 兼容格式的接口</span>
            </div>
            <div class="form-group">
              <label>API Key</label>
              <input v-model="currentPresetConfig.apiKey" type="text" class="input" placeholder="sk-..." />
            </div>
            <div class="form-group">
              <label>模型名称</label>
              <input v-model="currentPresetConfig.model" type="text" class="input" placeholder="gpt-3.5-turbo" />
            </div>
            <button @click="saveApiConfig" class="btn btn-primary">保存配置</button>
            <span v-if="configSaved" class="save-tip">✓ 已保存</span>
            <span v-if="configError" class="input-error">{{ configError }}</span>
          </div>
        </div>
      </div>

      <!-- 输入区域 -->
      <div class="card">
        <h2>✍️ 输入英文单词</h2>
        <div class="input-group">
          <div class="form-group">
            <label>英文单词</label>
            <input
              v-model="word"
              @keyup.enter="generate"
              @input="validateInput"
              class="input"
              placeholder="例如：apple、wonderful、beautiful;输入完成后将自动翻译..."
              maxlength="50"
            />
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
        <h3>📝 谐音记忆方案</h3>

        <div class="result-section">
          <div class="result-display">
            <div class="result-header-line">
              <span class="result-word">{{ result.word }}</span>
              <span class="result-phonetic">{{ result.phonetic }}</span>
              <button @click="speakWord" class="btn-speak" :disabled="!supportsAudio" title="播放发音">🔊</button>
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
                <button
                  @click="copyPhonetic(result.phoneticMnemonic)"
                  class="copy-btn"
                  :class="{ copied: copiedPhonetic }"
                >
                  {{ copiedPhonetic ? '✓' : '📋' }}
                </button>
              </div>
            </div>

            <div class="result-item">
              <span class="label">发音：</span>
              <span class="value">{{ result.pronunciation }}</span>
            </div>

            <div v-if="result.example" class="result-item">
              <span class="label">例句：</span>
              <div class="example-content">
                <div class="example-text">{{ result.example }}</div>
              </div>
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
        <div class="history-header">
          <h2>📚 历史记录</h2>
          <button @click="clearHistory" class="btn-clear-history" title="清空历史">🗑️ 清空</button>
        </div>
        <div class="history-list">
          <div v-for="(item, index) in history" :key="index" class="history-item" @click="loadFromHistory(item)">
            <div class="history-word">{{ item.word }}</div>
            <div class="history-meaning">{{ item.meaning }}</div>
            <button @click.stop="removeFromHistory(index)" class="history-delete" title="删除">×</button>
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
const isDarkMode = ref(true); // 深浅主题
const supportsAudio = ref(true); // 是否支持音频播放
let debounceTimer = null;
const inputError = ref('');

const showApiConfig = ref(false);
const showStats = ref(false);
const selectedPreset = ref('');
const configSaved = ref(false);
const configError = ref(''); // 配置相关的错误提示
let isLoadingConfig = false; // 标记是否正在加载配置，防止触发 applyPreset

// API 预设配置（每个预设包含 endpoint, apiKey, model）
const presets = ref({
  openai: {
    endpoint: 'https://api.openai.com/v1/chat/completions',
    apiKey: '',
    model: 'gpt-3.5-turbo'
  },
  qwen: {
    endpoint: 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions',
    apiKey: '',
    model: 'qwen-turbo'
  },
  deepseek: {
    endpoint: 'https://api.deepseek.com/v1/chat/completions',
    apiKey: '',
    model: 'deepseek-chat'
  },
  zhipu: {
    endpoint: 'https://open.bigmodel.cn/api/paas/v4/chat/completions',
    apiKey: '',
    model: 'glm-4-flash'
  },
  kimi: {
    endpoint: 'https://api.moonshot.cn/v1/chat/completions',
    apiKey: '',
    model: 'moonshot-v1-8k'
  }
});

// 学习统计数据
const stats = ref({
  totalWords: 0, // 已学单词数
  totalSearches: 0, // 查询总次数
  studyDays: 0, // 学习天数
  reviewCount: 0, // 复习次数
  lastStudyTime: '', // 最后学习时间
  avgLearningTime: '0分钟', // 平均学习时长
  learningRecords: [] // 学习记录：{word, time, count}
});

// 计算学习进度
const studyProgress = computed(() => {
  if (stats.value.totalWords === 0) return 0;
  return Math.min(100, Math.round((stats.value.totalWords / 100) * 100));
});

// 最后学习时间
const lastStudyTime = computed(() => {
  if (!stats.value.lastStudyTime) return '无';
  const date = new Date(stats.value.lastStudyTime);
  const now = new Date();
  const diff = now - date;
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return '刚刚';
  if (minutes < 60) return minutes + '分钟前';
  if (hours < 24) return hours + '小时前';
  return days + '天前';
});

// 计算属性 - 获取当前选中预设的配置
const currentPresetConfig = computed(() => {
  if (!selectedPreset.value) {
    return { endpoint: '', apiKey: '', model: '' };
  }
  return presets.value[selectedPreset.value] || { endpoint: '', apiKey: '', model: '' };
});

// 接收来自 App.vue 的 enterAction prop
const props = defineProps({
  enterAction: {
    type: Object,
    default: () => ({})
  }
});

// 计算属性
const isApiConfigured = computed(() => {
  return currentPresetConfig.value.endpoint && currentPresetConfig.value.apiKey;
});

// 切换主题
function toggleTheme() {
  isDarkMode.value = !isDarkMode.value;
  localStorage.setItem('english_phonetic_theme', isDarkMode.value ? 'dark' : 'light');
}

// 切换 API 配置面板
function toggleApiConfig() {
  showApiConfig.value = !showApiConfig.value;
}

// 切换学习统计面板
function toggleStats() {
  showStats.value = !showStats.value;
  if (showStats.value) {
    calculateStats();
  }
}

// 应用预设
function applyPreset() {
  // 如果正在加载配置，不应用预设，避免覆盖已保存的配置
  if (isLoadingConfig) {
    console.log('applyPreset - 加载配置中，跳过');
    return;
  }
  console.log('applyPreset - 切换预设:', selectedPreset.value);
  // 如果切换到"自定义"，提示用户
  if (!selectedPreset.value) {
    configError.value = '请选择一个预设，自定义功能暂不可用';
    setTimeout(() => {
      configError.value = '';
    }, 2000);
    return;
  }
  // 预设切换后，配置会自动通过 currentPresetConfig 计算属性切换
  // 不需要重新加载配置
}

// 保存 API 配置
function saveApiConfig() {
  try {
    // 清空之前的错误提示
    configError.value = '';

    // 如果没有选中预设，提示用户先选择预设
    if (!selectedPreset.value) {
      configError.value = '请先选择一个预设';
      setTimeout(() => {
        configError.value = '';
      }, 2000);
      return;
    }

    console.log('saveApiConfig - 保存配置前 presets.value:', JSON.stringify(presets.value));
    console.log('saveApiConfig - 当前预设配置:', {
      preset: selectedPreset.value,
      endpoint: presets.value[selectedPreset.value].endpoint,
      apiKey: presets.value[selectedPreset.value].apiKey,
      model: presets.value[selectedPreset.value].model
    });

    // 将 Vue 响应式对象转换为普通对象
    const plainPresets = JSON.parse(JSON.stringify(presets.value));

    // 保存所有预设的配置
    window.utools.db.put({
      _id: 'english_phonetic_api_config',
      data: plainPresets
    });
    // 同时保存当前选中的预设
    window.utools.db.put({
      _id: 'english_phonetic_selected_preset',
      data: selectedPreset.value
    });

    // 立即验证保存是否成功
    setTimeout(() => {
      const verify = window.utools.db.get('english_phonetic_api_config');
      console.log('saveApiConfig - 验证保存结果:', verify);
    }, 100);

    configSaved.value = true;
    setTimeout(() => {
      configSaved.value = false;
    }, 2000);
  } catch (e) {
    console.error('saveApiConfig - 保存失败:', e);
    configError.value = '保存配置失败';
  }
}

// 加载 API 配置
function loadApiConfig() {
  // 防止重复调用
  if (isLoadingConfig) {
    return;
  }

  try {
    isLoadingConfig = true; // 开始加载配置

    // 从 uTools 数据库读取所有预设配置
    const savedPresets = window.utools.db.get('english_phonetic_api_config');

    if (savedPresets && savedPresets.data) {
      // 检查数据格式：如果是旧格式（扁平结构），需要迁移
      if (savedPresets.data.preset && !savedPresets.data.openai) {
        console.log('loadApiConfig - 检测到旧格式数据，进行迁移');
        // 旧格式：{ endpoint, apiKey, model, preset }
        // 迁移到新格式
        const oldPreset = savedPresets.data.preset;
        if (oldPreset && presets.value[oldPreset]) {
          presets.value[oldPreset].endpoint = savedPresets.data.endpoint || presets.value[oldPreset].endpoint;
          presets.value[oldPreset].apiKey = savedPresets.data.apiKey || '';
          presets.value[oldPreset].model = savedPresets.data.model || presets.value[oldPreset].model;
          console.log('loadApiConfig - 已迁移旧数据到预设:', oldPreset);
        }
        // 删除旧格式数据
        window.utools.db.remove('english_phonetic_api_config');
      } else {
        // 新格式：{ openai: {...}, qwen: {...}, ... }
        Object.keys(savedPresets.data).forEach((key) => {
          if (presets.value[key]) {
            // 保留原有的结构，只更新值
            presets.value[key].endpoint = savedPresets.data[key].endpoint || presets.value[key].endpoint;
            presets.value[key].apiKey = savedPresets.data[key].apiKey || '';
            presets.value[key].model = savedPresets.data[key].model || presets.value[key].model;
          }
        });
      }
    }

    // 读取当前选中的预设
    const savedPreset = window.utools.db.get('english_phonetic_selected_preset');
    console.log('loadApiConfig - savedPreset:', savedPreset);

    if (savedPreset && savedPreset.data) {
      selectedPreset.value = savedPreset.data;
      console.log('loadApiConfig - 当前预设:', selectedPreset.value);
    } else if (!selectedPreset.value) {
      // 如果没有保存的预设且当前没有选中，默认选中第一个预设
      selectedPreset.value = 'qwen';
      console.log('loadApiConfig - 使用默认预设: qwen');
    }

    console.log('loadApiConfig - 最终配置:', {
      selectedPreset: selectedPreset.value,
      currentConfig: presets.value[selectedPreset.value]
    });

    // 使用 setTimeout 延迟重置标记，确保 DOM 更新和事件处理都已完成
    setTimeout(() => {
      isLoadingConfig = false;
    }, 100);
  } catch (e) {
    console.error('loadApiConfig - 加载失败:', e);
    isLoadingConfig = false;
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
  "pronunciation": "发音描述(包括重音位置、音节特点)",
  "example": "包含这个单词的最常见或有趣的中文例句(1-2句)"
}

要求:
1. 音标使用标准IPA国际音标格式
2. 谐音使用英式自然发音,中文谐音要贴近实际英语口语,并附带完整拼音标注(如:xī sī téng)
3. 发音描述简洁明了,避免使用引号
4. 例句是一个比较常见或有趣的中文例句,使用这个英文单词
5. 返回有效的JSON,不要有其他解释`;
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

    // 检查数据库缓存
    const cacheKey = `english_phonetic_word_${w.toLowerCase()}`;
    const cached = window.utools.db.get(cacheKey);
    if (cached && cached.data) {
      result.value = cached.data;
      return;
    }

    isGenerating.value = true;
    error.value = '';

    const response = await fetch(currentPresetConfig.value.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${currentPresetConfig.value.apiKey}`
      },
      body: JSON.stringify({
        model: currentPresetConfig.value.model,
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
      pronunciation: parsed.pronunciation || '',
      example: parsed.example || '' // 添加例句
    };

    // 存入数据库缓存
    // 将 ref 对象转换为纯对象，避免克隆错误
    const plainResult = JSON.parse(JSON.stringify(result.value));
    window.utools.db.put({
      _id: cacheKey,
      data: plainResult,
      timestamp: Date.now()
    });

    // 更新学习统计
    updateStats(result.value.word);

    // 添加到历史记录
    addToHistory({
      word: result.value.word,
      phonetic: result.value.phonetic,
      meaning: result.value.meaning,
      phoneticMnemonic: result.value.phoneticMnemonic,
      pronunciation: result.value.pronunciation,
      example: result.value.example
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
  const exists = history.value.some((h) => h.word === item.word);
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
    pronunciation: item.pronunciation || '',
    example: item.example || ''
  };
  // 更新统计（复习次数）
  updateStats(item.word);
}

// 从历史记录删除
function removeFromHistory(index) {
  history.value.splice(index, 1);
  saveHistory();
}

// 清空历史记录
function clearHistory() {
  if (confirm('确定要清空所有历史记录吗？此操作无法撤销。')) {
    history.value = [];
    saveHistory();
  }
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

// 音频播放 - 使用 Web Speech API
function speakWord() {
  if (!result.value || !result.value.word) return;

  // 检查浏览器是否支持 SpeechSynthesis API
  const utterance = new SpeechSynthesisUtterance(result.value.word);
  utterance.lang = 'en-US'; // 设置为英文
  utterance.rate = 0.9; // 讲话速度
  utterance.pitch = 1; // 音高

  try {
    window.speechSynthesis.cancel(); // 取消之前的旨读
    window.speechSynthesis.speak(utterance);
  } catch (e) {
    error.value = '音频播放失败';
    supportsAudio.value = false;
  }
}

// 更新学习统计
function updateStats(word) {
  try {
    // 验证 word 是否存在于学习记录中
    const record = stats.value.learningRecords.find((r) => r.word === word);

    if (record) {
      // 已学過此单词，丢増 count（複習次數）
      record.count += 1;
      stats.value.reviewCount += 1;
    } else {
      // 新武单词
      stats.value.learningRecords.push({
        word: word,
        time: new Date().toISOString(),
        count: 1
      });
      stats.value.totalWords = stats.value.learningRecords.length;
    }

    // 更新最后学习时间
    stats.value.lastStudyTime = new Date().toISOString();

    // 想应到查询次数
    stats.value.totalSearches += 1;

    // 計不鑑学习天數
    const today = new Date().toDateString();
    const lastDay = stats.value.lastStudyTime ? new Date(stats.value.lastStudyTime).toDateString() : '';
    if (today !== lastDay) {
      stats.value.studyDays += 1;
    }

    // 計算平均学習時長（粗略估算，更接近为5分钟）
    if (stats.value.totalSearches > 0) {
      const avgTime = Math.round(stats.value.totalSearches / Math.max(stats.value.studyDays, 1) / 4);
      if (avgTime < 1) {
        stats.value.avgLearningTime = '1分钟';
      } else if (avgTime < 60) {
        stats.value.avgLearningTime = avgTime + '分钟';
      } else {
        stats.value.avgLearningTime = Math.round(avgTime / 60) + '小时';
      }
    }

    saveStats();
  } catch (e) {
    console.error('更新统计失败:', e);
  }
}

// 計算统计信息
function calculateStats() {
  try {
    // 一个粗略的計算
    stats.value.totalWords = stats.value.learningRecords.length;
  } catch (e) {
    console.error('計算统计失败:', e);
  }
}

// 重置统计
function resetStats() {
  if (confirm('你確定要重置所有统计数据吗？此操作无法究恢')) {
    stats.value = {
      totalWords: 0,
      totalSearches: 0,
      studyDays: 0,
      reviewCount: 0,
      lastStudyTime: '',
      avgLearningTime: '0分钟',
      learningRecords: []
    };
    saveStats();
    showStats.value = false;
  }
}

// 保存统计数据
function saveStats() {
  try {
    window.utools.db.put({
      _id: 'english_phonetic_stats',
      data: stats.value
    });
  } catch (e) {
    console.error('保存统计失败:', e);
  }
}

// 加载统计数据
function loadStats() {
  try {
    const saved = window.utools.db.get('english_phonetic_stats');
    if (saved && saved.data) {
      stats.value = saved.data;
    }
  } catch (e) {
    console.error('加载统计失败:', e);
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
  loadStats();
  // 加载主题设置
  const theme = localStorage.getItem('english_phonetic_theme');
  if (theme) {
    isDarkMode.value = theme === 'dark';
  }
});

onUnmounted(() => {
  // 清理定时器
  if (debounceTimer) {
    clearTimeout(debounceTimer);
  }
});

// 监听 enterAction 变化,处理 uTools 输入
watch(
  () => props.enterAction,
  (action) => {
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
  },
  {
    immediate: true,
    deep: true
  }
);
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
  padding-top: 50px;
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

/* 深浅主题变量 */
.github-dark.light-theme {
  background-color: #ffffff;
  color: #333333;
}

.github-dark.light-theme header h1 {
  color: #0066cc;
}

.github-dark.light-theme header p {
  color: #666666;
}

.github-dark.light-theme .card {
  background: #f6f8fa;
  border-color: #d0d7de;
}

.github-dark.light-theme .card h2 {
  color: #24292f;
}

.github-dark.light-theme .input {
  background: #ffffff;
  border-color: #d0d7de;
  color: #24292f;
}

.github-dark.light-theme .input:focus {
  border-color: #0066cc;
  box-shadow: 0 0 0 2px rgba(0, 102, 204, 0.2);
}

.github-dark.light-theme .btn {
  background: #f6f8fa;
  border-color: #d0d7de;
  color: #24292f;
}

.github-dark.light-theme .btn:hover:not(:disabled) {
  background: #eaeef2;
  border-color: #0066cc;
}

.github-dark.light-theme .btn-config {
  background: #f6f8fa;
  border-color: #d0d7de;
  color: #666666;
}

.github-dark.light-theme .btn-config:hover {
  background: #eaeef2;
  color: #0066cc;
}

.github-dark.light-theme .config-panel {
  background: #ffffff;
  border-color: #d0d7de;
}

.github-dark.light-theme .config-header {
  background: #f6f8fa;
  border-bottom-color: #d0d7de;
}

.github-dark.light-theme .config-header h2 {
  color: #24292f;
}

.github-dark.light-theme .result-card {
  background: linear-gradient(135deg, #f6f8fa 0%, #ffffff 100%);
  border-color: #d0d7de;
}

.github-dark.light-theme .result-word {
  color: #0066cc;
}

.github-dark.light-theme .result-item {
  background: #f6f8fa;
  border-color: #d0d7de;
}

.github-dark.light-theme .label {
  color: #0066cc;
}

.github-dark.light-theme .value {
  color: #24292f;
}

.github-dark.light-theme .pinyin-box {
  background: #f6f8fa;
  border-color: #d0d7de;
  color: #0066cc;
}

.github-dark.light-theme .history-item {
  background: #f6f8fa;
  border-color: #d0d7de;
}

.github-dark.light-theme .history-item:hover {
  background: #eaeef2;
  border-color: #0066cc;
}

.github-dark.light-theme .status-tip {
  color: #666666;
}

.github-dark.light-theme .error-card {
  background: #ffcccc;
  border-color: #ff6666;
}

.github-dark.light-theme .error-card h2 {
  color: #cc0000;
}

/* 头部按钮组 */
.header-buttons {
  position: absolute;
  top: 0;
  right: 0;
  display: flex;
  gap: 8px;
  align-items: center;
  width: 100%;
  justify-content: flex-end;
  padding-right: 0;
}

.btn-speak {
  padding: 0px 10px;
  font-size: 14px;
  border: 1px solid #30363d;
  background: #21262d;
  border-radius: 4px;
  color: #8b949e;
  cursor: pointer;
  transition: all 0.2s;
  flex-shrink: 0;
}

.github-dark.light-theme .btn-speak {
  background: #f6f8fa;
  border-color: #d0d7de;
  color: #666666;
}

.btn-speak:hover:not(:disabled) {
  background: #30363d;
  border-color: #58a6ff;
  color: #58a6ff;
}

.github-dark.light-theme .btn-speak:hover:not(:disabled) {
  background: #eaeef2;
  border-color: #0066cc;
  color: #0066cc;
}

.btn-speak:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* 统计信息面板 */
.stats-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 15px;
  margin-bottom: 20px;
}

.stat-item {
  text-align: center;
  padding: 15px;
  background: #0d1117;
  border: 1px solid #30363d;
  border-radius: 6px;
  transition: all 0.2s;
}

.github-dark.light-theme .stat-item {
  background: #f6f8fa;
  border-color: #d0d7de;
}

.stat-item:hover {
  border-color: #58a6ff;
  background: #161b22;
}

.github-dark.light-theme .stat-item:hover {
  border-color: #0066cc;
  background: #eaeef2;
}

.stat-value {
  font-size: 28px;
  font-weight: bold;
  color: #58a6ff;
  margin-bottom: 5px;
}

.github-dark.light-theme .stat-value {
  color: #0066cc;
}

.stat-label {
  font-size: 12px;
  color: #8b949e;
}

.github-dark.light-theme .stat-label {
  color: #666666;
}

.stat-details {
  border-top: 1px solid #30363d;
  padding-top: 15px;
  margin-top: 15px;
}

.github-dark.light-theme .stat-details {
  border-top-color: #d0d7de;
}

.detail-item {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
  font-size: 13px;
}

.detail-label {
  color: #8b949e;
  min-width: 100px;
  flex-shrink: 0;
}

.github-dark.light-theme .detail-label {
  color: #666666;
}

.detail-value {
  color: #58a6ff;
  flex: 1;
}

.github-dark.light-theme .detail-value {
  color: #0066cc;
}

.progress-bar {
  flex: 1;
  height: 6px;
  background: #30363d;
  border-radius: 3px;
  overflow: hidden;
  margin: 0 10px;
}

.github-dark.light-theme .progress-bar {
  background: #d0d7de;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #58a6ff, #79c0ff);
  border-radius: 3px;
  transition: width 0.3s ease;
}

.github-dark.light-theme .progress-fill {
  background: linear-gradient(90deg, #0066cc, #0099ff);
}

/* 例句样式 */
.example-content {
  flex: 1;
}

.example-text {
  color: #c9d1d9;
  line-height: 1.6;
  word-break: break-word;
}

.github-dark.light-theme .example-text {
  color: #24292f;
}

.btn-config {
  padding: 0px 12px;
  font-size: 18px;
  border-radius: 6px;
  border: 1px solid #30363d;
  background: #21262d;
  color: #6b7280;
  cursor: pointer;
  transition: all 0.2s;
  position: relative;
  z-index: 10;
}

.btn-config:hover {
  background: #30363d;
  color: #58a6ff;
}

.github-dark.light-theme .btn-config {
  background: #f6f8fa;
  border-color: #d0d7de;
  color: #666666;
}

.github-dark.light-theme .btn-config:hover {
  background: #eaeef2;
  border-color: #0066cc;
  color: #0066cc;
}

.card {
  background: #161b22;
  border: 1px solid #30363d;
  border-radius: 6px;
  padding: 6px;
  margin-bottom: 4px;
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
  margin-bottom: 10px;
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
  padding-bottom: 6px;
  border-bottom: 2px solid #30363d;
}

.result-word {
  font-size: 22px;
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

.history-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
}

.history-header h2 {
  margin: 0;
}

.btn-clear-history {
  padding: 6px 12px;
  font-size: 13px;
  background: transparent;
  border: 1px solid #30363d;
  color: #8b949e;
  cursor: pointer;
  border-radius: 4px;
  transition: all 0.2s;
}

.btn-clear-history:hover {
  color: #f85149;
  border-color: #f85149;
  background: rgba(248, 81, 73, 0.1);
}

.github-dark.light-theme .btn-clear-history {
  border-color: #d0d7de;
  color: #666666;
}

.github-dark.light-theme .btn-clear-history:hover {
  color: #cc0000;
  border-color: #cc0000;
  background: rgba(204, 0, 0, 0.1);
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
