<template>
  <div class="app-theme">
    <div class="container">
      <div class="topbar">
        <span class="brand-label">ENGLISH PHONETIC</span>
        <button @click="toggleApiConfig" class="icon-btn" title="API 配置">
          <Icon :icon="icons.cog" width="16" />
        </button>
      </div>

      <!-- API 配置浮层 -->
      <div v-show="showApiConfig" class="config-modal">
        <div class="config-overlay" @click="toggleApiConfig"></div>
        <div class="config-panel">
          <div class="config-header">
            <h2>
              <Icon :icon="icons.cog" width="18" /> API 配置
            </h2>
            <button @click="toggleApiConfig" class="icon-btn" title="关闭">
              <Icon :icon="icons.close" width="18" />
            </button>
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
              <input v-model="currentPresetConfig.endpoint" type="text" class="input mono"
                placeholder="https://api.example.com/v1/chat/completions" />
              <span class="input-tip">支持 OpenAI 兼容格式的接口</span>
            </div>
            <div class="form-group">
              <label>API Key</label>
              <input v-model="currentPresetConfig.apiKey" type="text" class="input mono" placeholder="sk-..." />
            </div>
            <div class="form-group">
              <label>模型名称</label>
              <input v-model="currentPresetConfig.model" type="text" class="input mono" placeholder="gpt-3.5-turbo" />
            </div>
            <button @click="saveApiConfig" class="btn btn-primary">保存配置</button>
            <span v-if="configSaved" class="save-tip">✓ 已保存</span>
            <span v-if="configError" class="input-error">{{ configError }}</span>
          </div>
        </div>
      </div>

      <!-- 输入区域 -->
      <div class="input-section">
        <input v-model="word" @keyup.enter="generate" @input="validateInput" class="input input-lg"
          placeholder="输入英文单词，例如 apple、wonderful..." maxlength="50" />
        <div class="status-row">
          <span v-if="isGenerating" class="status-badge badge-loading">
            <Icon :icon="icons.refresh" width="12" /> 生成中
          </span>
          <span v-else-if="!isApiConfigured" class="status-badge badge-error">
            <Icon :icon="icons.alert" width="12" /> 请先配置 API
          </span>
          <span v-else-if="word.trim()" class="status-badge badge-ready">就绪</span>
          <span v-else class="status-badge badge-idle">输入单词开始</span>
          <span v-if="inputError" class="input-error-inline">{{ inputError }}</span>
        </div>
      </div>

      <!-- 结果卡片 -->
      <div v-if="result" class="result-card">
        <div class="section-label">谐音记忆方案</div>
        <div class="result-word-row">
          <span class="result-word">{{ result.word }}</span>
          <span class="result-phonetic">{{ result.phonetic }}</span>
          <button @click="speakWord" class="icon-btn icon-btn-sm" :disabled="!supportsAudio" title="播放发音">
            <Icon :icon="icons.volumeHigh" width="16" />
          </button>
        </div>
        <div class="result-body">
          <div class="kv-row">
            <span class="kv-label">释义</span>
            <span class="kv-value">{{ result.meaning }}</span>
          </div>
          <div class="kv-row">
            <span class="kv-label">谐音</span>
            <div class="kv-value phonetic-value">
              <span class="pinyin-text">{{ result.phoneticMnemonic }}</span>
              <button @click="copyPhonetic(result.phoneticMnemonic)" class="icon-btn icon-btn-xs"
                :title="copiedPhonetic ? '已复制' : '复制'">
                <Icon :icon="copiedPhonetic ? icons.check : icons.contentCopy" width="14" />
              </button>
            </div>
          </div>
          <div class="kv-row">
            <span class="kv-label">发音</span>
            <span class="kv-value">{{ result.pronunciation }}</span>
          </div>
          <div v-if="result.example" class="kv-row">
            <span class="kv-label">例句</span>
            <span class="kv-value">{{ result.example }}</span>
          </div>
        </div>
        <div class="action-bar">
          <button @click="copyResult" class="btn" :class="{ 'btn-copied': copiedAll }">
            <Icon :icon="copiedAll ? icons.check : icons.contentCopy" width="14" />
            {{ copiedAll ? '已复制' : '复制全部' }}
          </button>
          <button @click="exportResult" class="btn">
            <Icon :icon="icons.save" width="14" /> 导出
          </button>
          <button @click="clearResult" class="btn">
            <Icon :icon="icons.delete" width="14" /> 清空
          </button>
        </div>
      </div>

      <!-- 错误提示 -->
      <div v-if="error" class="error-banner">
        <Icon :icon="icons.error" width="14" /> {{ error }}
      </div>

      <!-- 历史记录 -->
      <div v-if="history.length > 0" class="history-section">
        <div class="section-header">
          <span class="section-label">历史记录</span>
          <button @click="clearHistory" class="link-btn">
            <Icon :icon="icons.deleteSweep" width="14" /> 清空
          </button>
        </div>
        <div class="history-list">
          <div v-for="(item, index) in history" :key="index" class="history-item" @click="loadFromHistory(item)">
            <span class="history-word">{{ item.word }}</span>
            <span class="history-meaning">{{ item.meaning }}</span>
            <button @click.stop="removeFromHistory(index)" class="icon-btn icon-btn-xs" title="删除">
              <Icon :icon="icons.close" width="12" />
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch, nextTick, onUnmounted } from 'vue';
import { COMMON_ICONS } from '@/config/icons';
const icons = COMMON_ICONS;
const word = ref(''); const result = ref(null); const error = ref(''); const history = ref([]);
const copiedPhonetic = ref(false); const copiedAll = ref(false); const isGenerating = ref(false);
const isFromUtools = ref(false); const supportsAudio = ref(true);
let debounceTimer = null; const inputError = ref('');
const showApiConfig = ref(false); const selectedPreset = ref('');
const configSaved = ref(false); const configError = ref(''); let isLoadingConfig = false;
const presets = ref({
  openai: { endpoint: 'https://api.openai.com/v1/chat/completions', apiKey: '', model: 'gpt-3.5-turbo' },
  qwen: { endpoint: 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions', apiKey: '', model: 'qwen-turbo' },
  deepseek: { endpoint: 'https://api.deepseek.com/v1/chat/completions', apiKey: '', model: 'deepseek-chat' },
  zhipu: { endpoint: 'https://open.bigmodel.cn/api/paas/v4/chat/completions', apiKey: '', model: 'glm-4-flash' },
  kimi: { endpoint: 'https://api.moonshot.cn/v1/chat/completions', apiKey: '', model: 'moonshot-v1-8k' }
});
const currentPresetConfig = computed(() => {
  if (!selectedPreset.value) return { endpoint: '', apiKey: '', model: '' };
  return presets.value[selectedPreset.value] || { endpoint: '', apiKey: '', model: '' };
});
const props = defineProps({ enterAction: { type: Object, default: () => ({}) } });
const isApiConfigured = computed(() => currentPresetConfig.value.endpoint && currentPresetConfig.value.apiKey);
function toggleApiConfig() { showApiConfig.value = !showApiConfig.value; }
function applyPreset() {
  if (isLoadingConfig) return;
  if (!selectedPreset.value) { configError.value = '请选择一个预设，自定义功能暂不可用'; setTimeout(() => { configError.value = ''; }, 2000); }
}
function saveApiConfig() {
  try {
    configError.value = '';
    if (!selectedPreset.value) { configError.value = '请先选择一个预设'; setTimeout(() => { configError.value = ''; }, 2000); return; }
    const plainPresets = JSON.parse(JSON.stringify(presets.value));
    window.utools.db.put({ _id: 'english_phonetic_api_config', data: plainPresets });
    window.utools.db.put({ _id: 'english_phonetic_selected_preset', data: selectedPreset.value });
    configSaved.value = true; setTimeout(() => { configSaved.value = false; }, 2000);
  } catch (e) { console.error('saveApiConfig - 保存失败:', e); configError.value = '保存配置失败'; }
}
function loadApiConfig() {
  if (isLoadingConfig) return;
  try {
    isLoadingConfig = true;
    const savedPresets = window.utools.db.get('english_phonetic_api_config');
    if (savedPresets && savedPresets.data) {
      if (savedPresets.data.preset && !savedPresets.data.openai) {
        const oldPreset = savedPresets.data.preset;
        if (oldPreset && presets.value[oldPreset]) {
          presets.value[oldPreset].endpoint = savedPresets.data.endpoint || presets.value[oldPreset].endpoint;
          presets.value[oldPreset].apiKey = savedPresets.data.apiKey || '';
          presets.value[oldPreset].model = savedPresets.data.model || presets.value[oldPreset].model;
        }
        window.utools.db.remove('english_phonetic_api_config');
      } else {
        Object.keys(savedPresets.data).forEach((key) => {
          if (presets.value[key]) {
            presets.value[key].endpoint = savedPresets.data[key].endpoint || presets.value[key].endpoint;
            presets.value[key].apiKey = savedPresets.data[key].apiKey || '';
            presets.value[key].model = savedPresets.data[key].model || presets.value[key].model;
          }
        });
      }
    }
    const savedPreset = window.utools.db.get('english_phonetic_selected_preset');
    if (savedPreset && savedPreset.data) selectedPreset.value = savedPreset.data;
    else if (!selectedPreset.value) selectedPreset.value = 'qwen';
    setTimeout(() => { isLoadingConfig = false; }, 100);
  } catch (e) { console.error('loadApiConfig - 加载失败:', e); isLoadingConfig = false; }
}
function validateInput(event) {
  const value = event.target.value;
  if (value.length > 50) { inputError.value = '单词长度不能超过50个字符'; word.value = value.slice(0, 50); return; }
  const validPattern = /^[a-zA-Z\u4e00-\u9fa5\s-]*$/;
  if (!validPattern.test(value)) { inputError.value = '只允许输入中文、英文字母、空格和连字符'; word.value = value.replace(/[^a-zA-Z\u4e00-\u9fa5\s-]/g, ''); return; }
  inputError.value = '';
}
function getPrompt(w) {
  return `你是一个英语学习专家。请为英文单词"${w}"提供以下信息,用JSON格式返回:\n{"word":"英文单词","phonetic":"IPA国际音标","meaning":"中文释义","phoneticMnemonic":"中文谐音(带拼音标注)","pronunciation":"发音描述","example":"中文例句"}\n要求:1.标准IPA音标 2.英式自然发音+拼音标注 3.发音描述简洁 4.常见有趣中文例句 5.返回有效JSON`;
}
async function generate() {
  try {
    error.value = ''; const w = word.value.trim();
    if (!w) { error.value = ''; result.value = null; return; }
    if (w.length > 50) { error.value = '单词长度不能超过50个字符'; return; }
    if (!/^[a-zA-Z\u4e00-\u9fa5\s-]+$/.test(w)) { error.value = '只允许输入中文、英文字母、空格和连字符'; return; }
    if (!isApiConfigured.value) { error.value = '请先配置 API'; return; }
    const cacheKey = `english_phonetic_word_${w.toLowerCase()}`;
    const cached = window.utools.db.get(cacheKey);
    if (cached && cached.data) { result.value = cached.data; return; }
    isGenerating.value = true; error.value = '';
    const response = await fetch(currentPresetConfig.value.endpoint, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${currentPresetConfig.value.apiKey}` },
      body: JSON.stringify({ model: currentPresetConfig.value.model, messages: [{ role: 'user', content: getPrompt(w) }], temperature: 0.3 })
    });
    if (!response.ok) throw new Error(`API 请求失败: ${response.status} ${response.statusText}`);
    const data = await response.json(); let resultText = (data.choices?.[0]?.message?.content || '').trim();
    if (resultText.startsWith('```')) resultText = resultText.replace(/```json\n?/g, '').replace(/```\n?/g, '');
    const parsed = JSON.parse(resultText);
    result.value = { word: parsed.word || w, phonetic: parsed.phonetic || '', meaning: parsed.meaning || '', phoneticMnemonic: parsed.phoneticMnemonic || '', pronunciation: parsed.pronunciation || '', example: parsed.example || '' };
    window.utools.db.put({ _id: cacheKey, data: JSON.parse(JSON.stringify(result.value)), timestamp: Date.now() });
    addToHistory({ word: result.value.word, phonetic: result.value.phonetic, meaning: result.value.meaning, phoneticMnemonic: result.value.phoneticMnemonic, pronunciation: result.value.pronunciation, example: result.value.example });
  } catch (e) { error.value = 'AI 生成失败：' + (e.message || '未知错误'); } finally { isGenerating.value = false; }
}
async function copyPhonetic(text) { try { await navigator.clipboard.writeText(text); copiedPhonetic.value = true; setTimeout(() => { copiedPhonetic.value = false; }, 2000); } catch { error.value = '复制失败'; } }
async function copyResult() {
  if (!result.value) return;
  try { await navigator.clipboard.writeText(`单词：${result.value.word}\n音标：${result.value.phonetic}\n释义：${result.value.meaning}\n谐音：${result.value.phoneticMnemonic}\n发音：${result.value.pronunciation}`); copiedAll.value = true; setTimeout(() => { copiedAll.value = false; }, 2000); } catch { error.value = '复制失败'; }
}
function exportResult() {
  if (!result.value) return;
  try {
    const content = `英语谐音助手 - 学习记录\n\n单词：${result.value.word}\n音标：${result.value.phonetic}\n释义：${result.value.meaning}\n谐音：${result.value.phoneticMnemonic}\n发音：${result.value.pronunciation}\n\n生成时间: ${new Date().toLocaleString('zh-CN')}`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' }); const url = URL.createObjectURL(blob);
    const link = document.createElement('a'); link.href = url; link.download = `${result.value.word}_${Date.now()}.txt`;
    document.body.appendChild(link); link.click(); document.body.removeChild(link); URL.revokeObjectURL(url);
  } catch (e) { error.value = '导出失败：' + e.message; }
}
function clearResult() { result.value = null; word.value = ''; error.value = ''; }
function addToHistory(item) { if (!history.value.some(h => h.word === item.word)) { history.value.unshift(item); if (history.value.length > 20) history.value.pop(); saveHistory(); } }
function loadFromHistory(item) { word.value = item.word; result.value = { word: item.word, phonetic: item.phonetic, meaning: item.meaning, phoneticMnemonic: item.phoneticMnemonic || '', pronunciation: item.pronunciation || '', example: item.example || '' }; }
function removeFromHistory(index) { history.value.splice(index, 1); saveHistory(); }
function clearHistory() { if (confirm('确定要清空所有历史记录吗？')) { history.value = []; saveHistory(); } }
function saveHistory() { try { window.utools.db.put({ _id: 'english_phonetic_history', data: history.value }); } catch (e) { console.error('保存历史失败:', e); } }
function loadHistory() { try { const s = window.utools.db.get('english_phonetic_history'); if (s && s.data) history.value = s.data; } catch (e) { console.error('加载历史失败:', e); } }
function speakWord() {
  if (!result.value?.word) return;
  const u = new SpeechSynthesisUtterance(result.value.word); u.lang = 'en-US'; u.rate = 0.9;
  try { window.speechSynthesis.cancel(); window.speechSynthesis.speak(u); } catch { supportsAudio.value = false; }
}
watch(word, (v) => {
  if (isFromUtools.value) { isFromUtools.value = false; if (debounceTimer) clearTimeout(debounceTimer); setTimeout(() => { if (isApiConfigured.value && v.trim()) generate(); }, 100); return; }
  if (debounceTimer) clearTimeout(debounceTimer);
  if (!v.trim()) { result.value = null; error.value = ''; return; }
  debounceTimer = setTimeout(() => { if (isApiConfigured.value && v.trim()) generate(); }, 1500);
});
onMounted(() => { loadApiConfig(); loadHistory(); });
onUnmounted(() => { if (debounceTimer) clearTimeout(debounceTimer); });
watch(() => props.enterAction, (action) => {
  if (!action?.payload) return; loadApiConfig(); let text = '';
  if (action.type === 'over') { text = typeof action.payload === 'string' ? action.payload : action.payload.text || ''; }
  else { text = typeof action.payload === 'string' ? action.payload : action.payload.text || ''; }
  if (text.trim()) { isFromUtools.value = true; nextTick(() => { word.value = text.trim(); }); }
}, { immediate: true, deep: true });
</script>

<style lang="scss" scoped>
/* === 布局 === */
.app-theme {
  background: var(--b3-theme-background);
  color: var(--b3-theme-on-background);
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans', Helvetica, Arial, sans-serif;
  min-height: 100vh;
  padding: $spacing-lg;
}

.container {
  max-width: 640px;
  margin: 0 auto;
}

/* === 大写标签 === */
.section-label {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--b3-theme-on-surface);
  margin-bottom: $spacing-sm;
}

/* === 顶栏 === */
.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: $spacing-lg;
  border-bottom: 1px solid var(--b3-border-color);
  margin-bottom: $spacing-lg;
}

.brand-label {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: var(--b3-theme-on-surface);
}

/* === 按钮 === */
.icon-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border: 1px solid var(--b3-border-color);
  border-radius: $radius-sm;
  background: transparent;
  color: var(--b3-theme-on-surface);
  cursor: pointer;
  transition: all $vp-transition;

  &:hover {
    background: var(--b3-btn-hover-bg);
    color: var(--b3-theme-primary);
    border-color: var(--b3-border-hover);
  }

  &:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
}

.icon-btn-sm {
  width: 28px;
  height: 28px;
}

.icon-btn-xs {
  width: 24px;
  height: 24px;
  border: none;
  border-radius: $radius-sm;
}

.btn {
  display: inline-flex;
  align-items: center;
  gap: $spacing-xs;
  padding: $spacing-xs $spacing-md;
  font-size: 12px;
  border: 1px solid var(--b3-border-color);
  border-radius: $radius-sm;
  background: transparent;
  color: var(--b3-theme-on-surface);
  cursor: pointer;
  transition: all $vp-transition;

  &:hover:not(:disabled) {
    background: var(--b3-btn-hover-bg);
    border-color: var(--b3-border-hover);
  }

  &:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
}

.btn-primary {
  background: var(--b3-theme-primary);
  border-color: var(--b3-theme-primary);
  color: #fff;

  &:hover:not(:disabled) {
    opacity: 0.9;
    background: var(--b3-theme-primary);
  }
}

.btn-copied {
  background: var(--b3-theme-success-bg) !important;
  border-color: var(--b3-theme-success-border) !important;
  color: #fff !important;
}

.link-btn {
  display: inline-flex;
  align-items: center;
  gap: $spacing-xs;
  padding: 0;
  font-size: 11px;
  border: none;
  background: transparent;
  color: var(--b3-theme-on-surface);
  cursor: pointer;
  transition: color $vp-transition;

  &:hover {
    color: var(--b3-theme-error);
  }
}

/* === 输入区 === */
.input-section {
  margin-bottom: $spacing-lg;
}

.input {
  width: 100%;
  padding: $spacing-sm $spacing-md;
  background: var(--b3-input-bg);
  border: 1px solid var(--b3-border-color);
  border-radius: $vp-radius;
  color: var(--b3-theme-on-background);
  font-size: 14px;
  box-sizing: border-box;
  transition: all $vp-transition;

  &:focus {
    outline: none;
    border-color: var(--b3-theme-primary);
    box-shadow: 0 0 0 2px var(--b3-theme-primary-lightest);
  }

  &.mono {
    font-family: $vp-mono;
    font-size: 13px;
  }
}

.input-lg {
  padding: $spacing-md $spacing-lg;
  font-size: 18px;
}

.status-row {
  display: flex;
  align-items: center;
  gap: $spacing-sm;
  margin-top: $spacing-sm;
  min-height: 24px;
}

.status-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px $spacing-sm;
  font-size: 11px;
  border-radius: $radius-full;
  background: var(--b3-badge-bg);
  color: var(--b3-theme-on-surface);
}

.badge-loading {
  background: var(--b3-tag-bg);
  color: var(--b3-theme-primary);
}

.badge-error {
  background: var(--b3-theme-error-bg);
  color: var(--b3-theme-error);
}

.badge-ready {
  background: var(--b3-theme-success-lightest);
  color: var(--b3-theme-success);
}

.badge-idle {
  background: var(--b3-badge-bg);
  color: var(--b3-theme-on-surface);
}

.input-error-inline {
  font-size: 11px;
  color: var(--b3-theme-error);
}

/* === 结果卡片 === */
.result-card {
  background: var(--b3-theme-surface);
  border: 1px solid var(--b3-border-color);
  border-radius: $vp-radius;
  padding: $spacing-lg;
  margin-bottom: $spacing-lg;
  transition: border-color $vp-transition;

  &:hover {
    border-color: var(--b3-border-hover);
  }
}

.result-word-row {
  display: flex;
  align-items: baseline;
  gap: $spacing-sm;
  margin-bottom: $spacing-lg;
}

.result-word {
  font-size: 24px;
  font-weight: 700;
  color: var(--b3-theme-on-background-strong);
}

.result-phonetic {
  font-size: 14px;
  font-family: $vp-mono;
  color: var(--b3-theme-on-surface);
}

.result-body {
  display: flex;
  flex-direction: column;
  gap: 1px;
  background: var(--b3-border-color);
  border: 1px solid var(--b3-border-color);
  border-radius: $radius-sm;
  overflow: hidden;
  margin-bottom: $spacing-lg;
}

.kv-row {
  display: flex;
  gap: $spacing-md;
  padding: $spacing-sm $spacing-md;
  background: var(--b3-theme-background);

  &:first-child {
    border-radius: $radius-sm $radius-sm 0 0;
  }

  &:last-child {
    border-radius: 0 0 $radius-sm $radius-sm;
  }
}

.kv-label {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--b3-theme-on-surface);
  min-width: 36px;
  padding-top: 2px;
  flex-shrink: 0;
}

.kv-value {
  font-size: 14px;
  color: var(--b3-theme-on-background);
  flex: 1;
  word-break: break-word;
  line-height: 1.5;
}

.phonetic-value {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: $spacing-sm;
}

.pinyin-text {
  font-family: $vp-mono;
  font-size: 14px;
  font-weight: 600;
  color: var(--b3-theme-primary);
}

.action-bar {
  display: flex;
  gap: $spacing-sm;
}

/* === 错误提示 === */
.error-banner {
  display: flex;
  align-items: center;
  gap: $spacing-sm;
  padding: $spacing-sm $spacing-md;
  font-size: 13px;
  background: var(--b3-theme-error-bg);
  border: 1px solid var(--b3-theme-error-border);
  border-radius: $vp-radius;
  color: var(--b3-theme-error);
  margin-bottom: $spacing-lg;
}

/* === 历史记录 === */
.history-section {
  margin-bottom: $spacing-lg;
}

.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: $spacing-sm;

  .section-label {
    margin-bottom: 0;
  }
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: 1px;
  background: var(--b3-border-color);
  border: 1px solid var(--b3-border-color);
  border-radius: $radius-sm;
  overflow: hidden;
}

.history-item {
  display: flex;
  align-items: center;
  gap: $spacing-md;
  padding: $spacing-sm $spacing-md;
  background: var(--b3-theme-background);
  cursor: pointer;
  transition: background $vp-transition;

  &:hover {
    background: var(--b3-theme-surface);
  }
}

.history-word {
  font-size: 13px;
  font-weight: 600;
  font-family: $vp-mono;
  color: var(--b3-theme-primary);
  min-width: 80px;
  flex-shrink: 0;
}

.history-meaning {
  flex: 1;
  font-size: 12px;
  color: var(--b3-theme-on-surface);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* === API 配置弹窗 === */
.config-modal {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
}

.config-overlay {
  position: absolute;
  inset: 0;
  background: var(--b3-overlay-bg);
  backdrop-filter: blur(4px);
}

.config-panel {
  position: relative;
  background: var(--b3-theme-background);
  border: 1px solid var(--b3-border-color);
  border-radius: $vp-radius;
  width: 90%;
  max-width: 460px;
  max-height: 80vh;
  overflow-y: auto;
}

.config-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: $spacing-md $spacing-lg;
  border-bottom: 1px solid var(--b3-border-color);

  h2 {
    margin: 0;
    font-size: 14px;
    font-weight: 600;
    display: flex;
    align-items: center;
    gap: $spacing-sm;
    color: var(--b3-theme-on-background);
  }
}

.config-content {
  padding: $spacing-lg;
}

.form-group {
  margin-bottom: $spacing-md;

  label {
    display: block;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--b3-theme-on-surface);
    margin-bottom: $spacing-xs;
  }
}

.input-tip {
  display: block;
  margin-top: $spacing-xs;
  font-size: 11px;
  color: var(--b3-theme-on-surface);
}

.input-error {
  display: block;
  margin-top: $spacing-xs;
  font-size: 11px;
  color: var(--b3-theme-error);
}

.save-tip {
  margin-left: $spacing-sm;
  font-size: 12px;
  color: var(--b3-theme-success);
}
</style>
