<template>
  <div class="app-theme">
    <div class="container">
      <header>
        <div class="header-buttons">
          <button @click="toggleApiConfig" class="btn-config" title="API配置">
            <Icon :icon="icons.cog" width="18" />
          </button>
          <button @click="toggleStats" class="btn-config" title="学习统计">
            <Icon :icon="icons.chart" width="18" />
          </button>
        </div>
      </header>
      <!-- 学习统计浮层 -->
      <div v-show="showStats" class="config-modal">
        <div class="config-overlay" @click="toggleStats"></div>
        <div class="config-panel">
          <div class="config-header">
            <h2>
              <Icon :icon="icons.chart" width="20" /> 学习统计
            </h2>
            <button @click="toggleStats" class="btn-close">
              <Icon :icon="icons.close" width="20" />
            </button>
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
              <div class="detail-item"><span class="detail-label">学习进度：</span>
                <div class="progress-bar">
                  <div class="progress-fill" :style="{ width: studyProgress + '%' }"></div>
                </div><span class="detail-value">{{ studyProgress }}%</span>
              </div>
              <div class="detail-item"><span class="detail-label">最后学习时间：</span><span class="detail-value">{{
                lastStudyTime }}</span></div>
              <div class="detail-item"><span class="detail-label">平均学习时长：</span><span class="detail-value">{{
                stats.avgLearningTime }}</span></div>
            </div>
            <button @click="resetStats" class="btn btn-outline" style="width:100%;margin-top:15px">重置统计</button>
          </div>
        </div>
      </div>
      <!-- API 配置浮层 -->
      <div v-show="showApiConfig" class="config-modal">
        <div class="config-overlay" @click="toggleApiConfig"></div>
        <div class="config-panel">
          <div class="config-header">
            <h2>
              <Icon :icon="icons.cog" width="20" /> API 配置
            </h2>
            <button @click="toggleApiConfig" class="btn-close">
              <Icon :icon="icons.close" width="20" />
            </button>
          </div>
          <div class="config-content">
            <div class="form-group"><label>选择预设</label>
              <select v-model="selectedPreset" @change="applyPreset" class="input">
                <option value="">自定义</option>
                <option value="openai">OpenAI</option>
                <option value="qwen">通义千问</option>
                <option value="deepseek">DeepSeek</option>
                <option value="zhipu">智谱 GLM</option>
                <option value="kimi">Moonshot Kimi</option>
              </select>
            </div>
            <div class="form-group"><label>API 端点</label><input v-model="currentPresetConfig.endpoint" type="text"
                class="input" placeholder="https://api.example.com/v1/chat/completions" /><span class="input-tip">支持
                OpenAI 兼容格式的接口</span></div>
            <div class="form-group"><label>API Key</label><input v-model="currentPresetConfig.apiKey" type="text"
                class="input" placeholder="sk-..." /></div>
            <div class="form-group"><label>模型名称</label><input v-model="currentPresetConfig.model" type="text"
                class="input" placeholder="gpt-3.5-turbo" /></div>
            <button @click="saveApiConfig" class="btn btn-primary">保存配置</button>
            <span v-if="configSaved" class="save-tip">✓ 已保存</span>
            <span v-if="configError" class="input-error">{{ configError }}</span>
          </div>
        </div>
      </div>
      <!-- 输入区域 -->
      <div class="card">
        <div class="input-group">
          <div class="form-group">
            <label>
              <Icon :icon="icons.pencil" width="16" /> 输入英文单词
            </label>
            <input v-model="word" @keyup.enter="generate" @input="validateInput" class="input"
              placeholder="例如：apple、wonderful、beautiful;输入完成后将自动翻译..." maxlength="50" />
            <span v-if="inputError" class="input-error">{{ inputError }}</span>
            <span v-else class="input-tip">支持中英文输入，最多50个字符</span>
          </div>
        </div>
        <div class="status-bar">
          <span v-if="isGenerating" class="status-tip translating">
            <Icon :icon="icons.refresh" width="14" /> 生成中...
          </span>
          <span v-else-if="!isApiConfigured" class="status-tip error">
            <Icon :icon="icons.alert" width="14" /> 请先配置 API
          </span>
          <span v-else-if="word.trim()" class="status-tip ready">✓ 就绪</span>
          <span v-else class="status-tip">
            <Icon :icon="icons.pencil" width="14" /> 请输入英文单词
          </span>
        </div>
      </div>
      <!-- 结果显示区域 -->
      <div v-if="result" class="card result-card">
        <h3>
          <Icon :icon="icons.note" width="20" /> 谐音记忆方案
        </h3>
        <div class="result-section">
          <div class="result-display">
            <div class="result-header-line">
              <span class="result-word">{{ result.word }}</span>
              <span class="result-phonetic">{{ result.phonetic }}</span>
              <button @click="speakWord" class="btn-speak" :disabled="!supportsAudio" title="播放发音">
                <Icon :icon="icons.volumeHigh" width="16" />
              </button>
            </div>
            <div class="result-item"><span class="label">音标：</span><span class="value">{{ result.phonetic }}</span>
            </div>
            <div class="result-item"><span class="label">释义：</span><span class="value">{{ result.meaning }}</span></div>
            <div class="result-item">
              <span class="label">谐音：</span>
              <div class="phonetic-content">
                <div class="pinyin-box">{{ result.phoneticMnemonic }}</div>
                <button @click="copyPhonetic(result.phoneticMnemonic)" class="copy-btn"
                  :class="{ copied: copiedPhonetic }">
                  <Icon :icon="copiedPhonetic ? icons.check : icons.contentCopy" width="14" />
                </button>
              </div>
            </div>
            <div class="result-item"><span class="label">发音：</span><span class="value">{{ result.pronunciation }}</span>
            </div>
            <div v-if="result.example" class="result-item"><span class="label">例句：</span>
              <div class="example-content">
                <div class="example-text">{{ result.example }}</div>
              </div>
            </div>
          </div>
        </div>
        <div class="button-group">
          <button @click="copyResult" class="btn" :class="{ 'btn-copied': copiedAll }">
            <Icon :icon="copiedAll ? icons.check : icons.contentCopy" width="14" />{{ copiedAll ? ' 已复制' : ' 复制全部' }}
          </button>
          <button @click="exportResult" class="btn">
            <Icon :icon="icons.save" width="14" /> 导出
          </button>
          <button @click="clearResult" class="btn btn-outline">
            <Icon :icon="icons.delete" width="14" /> 清空
          </button>
        </div>
      </div>
      <!-- 错误提示 -->
      <div v-if="error" class="card error-card">
        <h2>
          <Icon :icon="icons.error" width="20" /> 出错
        </h2>
        <p>{{ error }}</p>
      </div>
      <!-- 历史记录 -->
      <div v-if="history.length > 0" class="card history-card">
        <div class="history-header">
          <h3>
            <Icon :icon="icons.book" width="20" /> 历史记录
          </h3>
          <button @click="clearHistory" class="btn-clear-history" title="清空历史">
            <Icon :icon="icons.deleteSweep" width="14" /> 清空
          </button>
        </div>
        <div class="history-list">
          <div v-for="(item, index) in history" :key="index" class="history-item" @click="loadFromHistory(item)">
            <div class="history-word">{{ item.word }}</div>
            <div class="history-meaning">{{ item.meaning }}</div>
            <button @click.stop="removeFromHistory(index)" class="history-delete" title="删除">
              <Icon :icon="icons.close" width="14" />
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
const showApiConfig = ref(false); const showStats = ref(false); const selectedPreset = ref('');
const configSaved = ref(false); const configError = ref(''); let isLoadingConfig = false;
const presets = ref({
  openai: { endpoint: 'https://api.openai.com/v1/chat/completions', apiKey: '', model: 'gpt-3.5-turbo' },
  qwen: { endpoint: 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions', apiKey: '', model: 'qwen-turbo' },
  deepseek: { endpoint: 'https://api.deepseek.com/v1/chat/completions', apiKey: '', model: 'deepseek-chat' },
  zhipu: { endpoint: 'https://open.bigmodel.cn/api/paas/v4/chat/completions', apiKey: '', model: 'glm-4-flash' },
  kimi: { endpoint: 'https://api.moonshot.cn/v1/chat/completions', apiKey: '', model: 'moonshot-v1-8k' }
});
const stats = ref({ totalWords: 0, totalSearches: 0, studyDays: 0, reviewCount: 0, lastStudyTime: '', avgLearningTime: '0分钟', learningRecords: [] });
const studyProgress = computed(() => stats.value.totalWords === 0 ? 0 : Math.min(100, Math.round((stats.value.totalWords / 100) * 100)));
const lastStudyTime = computed(() => {
  if (!stats.value.lastStudyTime) return '无';
  const diff = Date.now() - new Date(stats.value.lastStudyTime).getTime();
  const m = Math.floor(diff / 60000), h = Math.floor(diff / 3600000), d = Math.floor(diff / 86400000);
  if (m < 1) return '刚刚'; if (m < 60) return m + '分钟前'; if (h < 24) return h + '小时前'; return d + '天前';
});
const currentPresetConfig = computed(() => {
  if (!selectedPreset.value) return { endpoint: '', apiKey: '', model: '' };
  return presets.value[selectedPreset.value] || { endpoint: '', apiKey: '', model: '' };
});
const props = defineProps({ enterAction: { type: Object, default: () => ({}) } });
const isApiConfigured = computed(() => currentPresetConfig.value.endpoint && currentPresetConfig.value.apiKey);
function toggleApiConfig() { showApiConfig.value = !showApiConfig.value; }
function toggleStats() { showStats.value = !showStats.value; if (showStats.value) calculateStats(); }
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
    updateStats(result.value.word);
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
function loadFromHistory(item) { word.value = item.word; result.value = { word: item.word, phonetic: item.phonetic, meaning: item.meaning, phoneticMnemonic: item.phoneticMnemonic || '', pronunciation: item.pronunciation || '', example: item.example || '' }; updateStats(item.word); }
function removeFromHistory(index) { history.value.splice(index, 1); saveHistory(); }
function clearHistory() { if (confirm('确定要清空所有历史记录吗？')) { history.value = []; saveHistory(); } }
function saveHistory() { try { window.utools.db.put({ _id: 'english_phonetic_history', data: history.value }); } catch (e) { console.error('保存历史失败:', e); } }
function loadHistory() { try { const s = window.utools.db.get('english_phonetic_history'); if (s && s.data) history.value = s.data; } catch (e) { console.error('加载历史失败:', e); } }
function speakWord() {
  if (!result.value?.word) return;
  const u = new SpeechSynthesisUtterance(result.value.word); u.lang = 'en-US'; u.rate = 0.9;
  try { window.speechSynthesis.cancel(); window.speechSynthesis.speak(u); } catch { supportsAudio.value = false; }
}
function updateStats(w) {
  try {
    const r = stats.value.learningRecords.find(x => x.word === w);
    if (r) { r.count += 1; stats.value.reviewCount += 1; } else { stats.value.learningRecords.push({ word: w, time: new Date().toISOString(), count: 1 }); stats.value.totalWords = stats.value.learningRecords.length; }
    stats.value.lastStudyTime = new Date().toISOString(); stats.value.totalSearches += 1;
    const today = new Date().toDateString(), last = stats.value.lastStudyTime ? new Date(stats.value.lastStudyTime).toDateString() : '';
    if (today !== last) stats.value.studyDays += 1;
    if (stats.value.totalSearches > 0) { const a = Math.round(stats.value.totalSearches / Math.max(stats.value.studyDays, 1) / 4); stats.value.avgLearningTime = a < 1 ? '1分钟' : a < 60 ? a + '分钟' : Math.round(a / 60) + '小时'; }
    saveStats();
  } catch (e) { console.error('更新统计失败:', e); }
}
function calculateStats() { stats.value.totalWords = stats.value.learningRecords.length; }
function resetStats() { if (confirm('确定要重置所有统计数据吗？')) { stats.value = { totalWords: 0, totalSearches: 0, studyDays: 0, reviewCount: 0, lastStudyTime: '', avgLearningTime: '0分钟', learningRecords: [] }; saveStats(); showStats.value = false; } }
function saveStats() { try { window.utools.db.put({ _id: 'english_phonetic_stats', data: stats.value }); } catch (e) { console.error('保存统计失败:', e); } }
function loadStats() { try { const s = window.utools.db.get('english_phonetic_stats'); if (s && s.data) stats.value = s.data; } catch (e) { console.error('加载统计失败:', e); } }
watch(word, (v) => {
  if (isFromUtools.value) { isFromUtools.value = false; if (debounceTimer) clearTimeout(debounceTimer); setTimeout(() => { if (isApiConfigured.value && v.trim()) generate(); }, 100); return; }
  if (debounceTimer) clearTimeout(debounceTimer);
  if (!v.trim()) { result.value = null; error.value = ''; return; }
  debounceTimer = setTimeout(() => { if (isApiConfigured.value && v.trim()) generate(); }, 1500);
});
onMounted(() => { loadApiConfig(); loadHistory(); loadStats(); });
onUnmounted(() => { if (debounceTimer) clearTimeout(debounceTimer); });
watch(() => props.enterAction, (action) => {
  if (!action?.payload) return; loadApiConfig(); let text = '';
  if (action.type === 'over') { text = typeof action.payload === 'string' ? action.payload : action.payload.text || ''; }
  else { text = typeof action.payload === 'string' ? action.payload : action.payload.text || ''; }
  if (text.trim()) { isFromUtools.value = true; nextTick(() => { word.value = text.trim(); }); }
}, { immediate: true, deep: true });
</script>

<style lang="scss" scoped>
.app-theme {
  background-color: var(--b3-theme-background);
  color: var(--b3-theme-on-background);
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans', Helvetica, Arial, sans-serif;
  min-height: 100vh;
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

header p {
  color: var(--b3-theme-on-surface);
  font-size: 16px;
  margin: 0;
}

.header-buttons {
  position: absolute;
  top: 0;
  right: 0;
  display: flex;
  gap: $spacing-sm;
  align-items: center;
  width: 100%;
  justify-content: flex-end;
}

.btn-config {
  padding: 0 $spacing-md;
  font-size: 18px;
  border-radius: $vp-radius;
  border: 1px solid var(--b3-border-color);
  background: var(--b3-theme-surface-variant);
  color: var(--b3-theme-on-surface-variant);
  cursor: pointer;
  transition: all $vp-transition;
  display: flex;
  align-items: center;
  justify-content: center;

  &:hover {
    background: var(--b3-btn-hover-bg);
    color: var(--b3-theme-primary);
  }
}

.stats-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 15px;
  margin-bottom: 20px;
}

.stat-item {
  text-align: center;
  padding: 15px;
  background: var(--b3-theme-background);
  border: 1px solid var(--b3-border-color);
  border-radius: $vp-radius;
  transition: all $vp-transition;

  &:hover {
    border-color: var(--b3-border-hover);
    background: var(--b3-stat-hover-bg);
  }
}

.stat-value {
  font-size: 28px;
  font-weight: bold;
  color: var(--b3-theme-primary);
  margin-bottom: $spacing-xs;
}

.stat-label {
  font-size: 12px;
  color: var(--b3-theme-on-surface);
}

.stat-details {
  border-top: 1px solid var(--b3-border-color);
  padding-top: 15px;
  margin-top: 15px;
}

.detail-item {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
  font-size: 13px;
}

.detail-label {
  color: var(--b3-theme-on-surface);
  min-width: 100px;
  flex-shrink: 0;
}

.detail-value {
  color: var(--b3-theme-primary);
  flex: 1;
}

.progress-bar {
  flex: 1;
  height: 6px;
  background: var(--b3-border-color);
  border-radius: 3px;
  overflow: hidden;
  margin: 0 10px;
}

.progress-fill {
  height: 100%;
  background: var(--b3-gradient-progress);
  border-radius: 3px;
  transition: width $vp-transition;
}

.example-content {
  flex: 1;
}

.example-text {
  color: var(--b3-theme-on-background);
  line-height: 1.6;
  word-break: break-word;
}

.card {
  background: var(--b3-theme-surface);
  border: 1px solid var(--b3-border-color);
  border-radius: $vp-radius;
  padding: $spacing-xs;
  margin-bottom: $spacing-xs;

  h2 {
    margin-top: 0;
    font-size: 20px;
    color: var(--b3-theme-on-background);
    margin-bottom: 15px;
  }

  h3 {
    margin-top: 0;
    margin-bottom: $spacing-md;
    display: flex;
    align-items: center;
    gap: $spacing-sm;
    color: var(--b3-theme-on-background);
  }
}

.form-group {
  margin-bottom: 11px;

  label {
    display: flex;
    align-items: center;
    gap: $spacing-xs;
    margin-bottom: $spacing-xs;
    color: var(--b3-theme-on-surface);
    font-size: 14px;
    font-weight: 500;
  }
}

.input {
  width: 100%;
  padding: 10px $spacing-md;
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
}

.input-group {
  margin-bottom: 14px;
}

.btn {
  padding: 0 10px;
  font-size: 14px;
  border-radius: $vp-radius;
  border: 1px solid var(--b3-border-color);
  background: var(--b3-theme-surface-variant);
  color: var(--b3-theme-on-background);
  cursor: pointer;
  transition: all $vp-transition;
  display: inline-flex;
  align-items: center;
  gap: $spacing-xs;

  &:hover:not(:disabled) {
    background: var(--b3-btn-hover-bg);
    border-color: var(--b3-border-hover);
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
}

.btn-primary {
  background: var(--b3-theme-primary);
  border-color: var(--b3-theme-primary);
  color: #fff;

  &:hover:not(:disabled) {
    opacity: 0.9;
  }
}

.btn-outline {
  background: transparent;
  border-color: var(--b3-border-color);
}

.btn-copied {
  background: var(--b3-theme-success-bg) !important;
  border-color: var(--b3-theme-success-border) !important;
  color: var(--b3-theme-success-text) !important;
}

.button-group {
  display: flex;
  gap: $spacing-sm;
  margin-top: 10px;
}

.btn-speak {
  padding: 0 10px;
  font-size: 14px;
  border: 1px solid var(--b3-border-color);
  background: var(--b3-theme-surface-variant);
  border-radius: $radius-sm;
  color: var(--b3-theme-on-surface);
  cursor: pointer;
  transition: all $vp-transition;
  flex-shrink: 0;
  display: flex;
  align-items: center;

  &:hover:not(:disabled) {
    background: var(--b3-btn-hover-bg);
    border-color: var(--b3-border-hover);
    color: var(--b3-theme-primary);
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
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
  background: var(--b3-overlay-bg);
  backdrop-filter: blur(4px);
}

.config-panel {
  position: relative;
  background: var(--b3-theme-surface);
  border: 1px solid var(--b3-border-color);
  border-radius: $radius-md;
  width: 90%;
  max-width: 500px;
  max-height: 80vh;
  overflow-y: auto;
}

.config-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: $spacing-lg 20px;
  border-bottom: 1px solid var(--b3-border-color);
  position: sticky;
  top: 0;
  background: var(--b3-theme-surface);
  z-index: 1;

  h2 {
    margin: 0;
    font-size: 18px;
    color: var(--b3-theme-on-background);
    display: flex;
    align-items: center;
    gap: $spacing-sm;
  }
}

.btn-close {
  padding: $spacing-xs 10px;
  font-size: 24px;
  line-height: 1;
  border: none;
  background: transparent;
  color: var(--b3-theme-on-surface);
  cursor: pointer;
  transition: color $vp-transition;
  display: flex;
  align-items: center;

  &:hover {
    color: var(--b3-theme-on-background);
  }
}

.config-content {
  padding: 20px;
}

.input-tip {
  display: block;
  margin-top: $spacing-xs;
  color: var(--b3-theme-on-surface);
  font-size: 12px;
}

.input-error {
  display: block;
  margin-top: $spacing-xs;
  color: var(--b3-theme-error);
  font-size: 12px;
}

.save-tip {
  margin-left: 10px;
  color: var(--b3-theme-on-surface);
  font-size: 13px;
}

.status-bar {
  margin-top: -$spacing-sm;
  padding: $spacing-sm 0;
  font-size: 13px;
}

.status-tip {
  color: var(--b3-theme-on-surface);
  display: inline-flex;
  align-items: center;
  gap: $spacing-xs;

  &.translating {
    color: var(--b3-theme-primary);
  }

  &.error {
    color: var(--b3-theme-error);
  }

  &.ready {
    color: var(--b3-theme-success);
  }
}

.result-card {
  background: var(--b3-gradient-result);
  border: 1px solid var(--b3-border-color);
}

.result-section {
  margin-bottom: 10px;
}

.result-display {
  display: flex;
  flex-direction: column;
  gap: $spacing-xs;
}

.result-header-line {
  display: flex;
  align-items: baseline;
  gap: $spacing-md;
  padding-bottom: $spacing-xs;
  border-bottom: 2px solid var(--b3-border-color);
}

.result-word {
  font-size: 22px;
  font-weight: bold;
  color: var(--b3-theme-primary);
}

.result-phonetic {
  font-size: 16px;
  color: var(--b3-theme-on-surface);
  font-weight: normal;
  font-style: italic;
}

.result-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: $spacing-xs;
  background: var(--b3-theme-background);
  border-radius: $radius-sm;
}

.label {
  min-width: 50px;
  color: var(--b3-theme-primary-light);
  font-weight: 600;
  flex-shrink: 0;
}

.value {
  color: var(--b3-theme-on-background);
  flex: 1;
  word-break: break-word;
}

.phonetic-content {
  display: flex;
  align-items: center;
  gap: $spacing-sm;
  flex: 1;
}

.pinyin-box {
  background: var(--b3-theme-background);
  border: 1px solid var(--b3-border-color);
  border-radius: $radius-sm;
  padding: $spacing-sm $spacing-md;
  color: var(--b3-theme-primary);
  font-weight: 600;
  flex: 1;
  font-size: 15px;
}

.copy-btn {
  padding: $spacing-xs 10px;
  font-size: 12px;
  border: 1px solid var(--b3-border-color);
  background: var(--b3-copy-btn-bg);
  border-radius: $radius-sm;
  color: var(--b3-theme-on-surface);
  cursor: pointer;
  transition: all $vp-transition;
  flex-shrink: 0;
  display: flex;
  align-items: center;

  &:hover {
    background: var(--b3-btn-hover-bg);
    border-color: var(--b3-border-hover);
    color: var(--b3-theme-primary);
  }

  &.copied {
    background: var(--b3-theme-success-bg);
    border-color: var(--b3-theme-success-border);
    color: var(--b3-theme-success-text);
  }
}

.error-card {
  background: var(--b3-theme-error-bg);
  border-color: var(--b3-theme-error-border);

  h2 {
    color: var(--b3-theme-error);
    display: flex;
    align-items: center;
    gap: $spacing-sm;
  }

  p {
    color: var(--b3-theme-on-background);
    margin: 0;
  }
}

.history-card {
  background: var(--b3-theme-surface);
}

.history-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;

  h3 {
    margin: 0;
  }
}

.btn-clear-history {
  padding: 2px $spacing-md;
  font-size: 13px;
  background: transparent;
  border: 1px solid var(--b3-border-color);
  color: var(--b3-theme-on-surface);
  cursor: pointer;
  border-radius: $radius-sm;
  transition: all $vp-transition;
  display: inline-flex;
  align-items: center;
  gap: $spacing-xs;

  &:hover {
    color: var(--b3-theme-error);
    border-color: var(--b3-theme-error);
    background: rgba(248, 81, 73, 0.1);
  }
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: $spacing-sm;
}

.history-item {
  display: flex;
  align-items: center;
  gap: $spacing-md;
  padding: 10px $spacing-md;
  background: var(--b3-theme-background);
  border: 1px solid var(--b3-border-color);
  border-radius: $radius-sm;
  cursor: pointer;
  transition: all $vp-transition;

  &:hover {
    background: var(--b3-theme-surface-variant);
    border-color: var(--b3-border-hover);
  }
}

.history-word {
  font-size: 16px;
  font-weight: 600;
  color: var(--b3-theme-primary-light);
  min-width: 80px;
}

.history-meaning {
  flex: 1;
  color: var(--b3-theme-on-surface);
  font-size: 13px;
}

.history-delete {
  padding: 0 14px;
  background: transparent;
  border: 1px solid var(--b3-border-color);
  color: var(--b3-theme-on-surface);
  cursor: pointer;
  border-radius: 3px;
  transition: all $vp-transition;
  flex-shrink: 0;
  display: flex;
  align-items: center;

  &:hover {
    color: var(--b3-theme-error);
    border-color: var(--b3-theme-error);
  }
}
</style>
