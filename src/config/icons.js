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

/** 将 @mdi/js 的 SVG path 转为 IconifyIcon 对象 */
function toIcon(path) {
  return { body: `<path d="${path}"/>`, width: 24, height: 24 };
}

/** 通用图标集合 */
export const COMMON_ICONS = {
  sun: toIcon(mdiWeatherSunny),
  moon: toIcon(mdiWeatherNight),
  cog: toIcon(mdiCogOutline),
  chart: toIcon(mdiChartBar),
  pencil: toIcon(mdiPencilOutline),
  volumeHigh: toIcon(mdiVolumeHigh),
  contentCopy: toIcon(mdiContentCopy),
  check: toIcon(mdiCheck),
  save: toIcon(mdiContentSaveOutline),
  delete: toIcon(mdiDeleteOutline),
  deleteSweep: toIcon(mdiDeleteSweepOutline),
  close: toIcon(mdiClose),
  refresh: toIcon(mdiRefresh),
  alert: toIcon(mdiAlertOutline),
  error: toIcon(mdiAlertCircleOutline),
  book: toIcon(mdiBookOpenOutline),
  note: toIcon(mdiNoteTextOutline),
  arrowRight: toIcon(mdiArrowRight)
};
