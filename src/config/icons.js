/**
 * 图标注册 - Iconify 图标集中管理
 * 来源：@mdi/js（按需导入 SVG path，tree-shakeable）
 * 浏览可用图标：https://icon-sets.iconify.design/mdi/
 */
import {
  mdiWeatherSunny,
  mdiWeatherNight,
  mdiCogOutline,
  mdiChartBar,
  mdiPencilOutline,
  mdiVolumeHigh,
  mdiContentCopy,
  mdiCheck,
  mdiContentSaveOutline,
  mdiDeleteOutline,
  mdiDeleteSweepOutline,
  mdiClose,
  mdiRefresh,
  mdiAlertOutline,
  mdiAlertCircleOutline,
  mdiBookOpenOutline,
  mdiNoteTextOutline,
  mdiArrowRight
} from '@mdi/js';

/** 通用图标集合 */
export const COMMON_ICONS = {
  sun: mdiWeatherSunny,
  moon: mdiWeatherNight,
  cog: mdiCogOutline,
  chart: mdiChartBar,
  pencil: mdiPencilOutline,
  volumeHigh: mdiVolumeHigh,
  contentCopy: mdiContentCopy,
  check: mdiCheck,
  save: mdiContentSaveOutline,
  delete: mdiDeleteOutline,
  deleteSweep: mdiDeleteSweepOutline,
  close: mdiClose,
  refresh: mdiRefresh,
  alert: mdiAlertOutline,
  error: mdiAlertCircleOutline,
  book: mdiBookOpenOutline,
  note: mdiNoteTextOutline,
  arrowRight: mdiArrowRight
};
