/**
 * 缓存管理服务
 *
 * 基于 uTools Database API 的缓存层，支持 TTL 过期机制。
 * Key 设计：cache_${model}_${inputText}（切换模型后重新请求）
 */

import { CACHE_TTL } from './api';

/**
 * 从缓存读取数据，过期则返回 null
 * @param {string} key - 缓存标识
 * @returns {Object|null}
 */
export function loadFromCache(key) {
  try {
    const cached = window.utools.db.get(key);
    if (!cached || !cached.data || !cached.timestamp) return null;

    if (Date.now() - cached.timestamp > CACHE_TTL) {
      // 过期：尝试清除
      try { window.utools.db.remove(key); } catch { /* ignore */ }
      return null;
    }
    return cached.data;
  } catch (e) {
    console.error('缓存读取失败:', e);
    return null;
  }
}

/**
 * 将数据写入缓存
 * @param {string} key - 缓存标识
 * @param {Object} data - 待缓存数据
 */
export function saveToCache(key, data) {
  try {
    window.utools.db.put({
      _id: key,
      data: JSON.parse(JSON.stringify(data)),
      timestamp: Date.now()
    });
  } catch (e) {
    console.error('缓存写入失败:', e);
  }
}

/**
 * 生成缓存 Key（模型 + 输入，切换模型后不命中旧缓存）
 * @param {string} model - 模型标识符
 * @param {string} input - 用户输入
 * @returns {string}
 */
export function buildCacheKey(model, input) {
  return `english_phonetic_cache_${model}_${input.toLowerCase()}`;
}
