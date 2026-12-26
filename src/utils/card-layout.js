import { readRawPreference } from './local-preference.js';

/** 每页数量可选项；-1 表示全部 */
export const CARD_PAGE_SIZE_OPTIONS = [12, 20, 24, 48, 96, -1];
/** 每行卡片数量可选项 */
export const CARD_COLUMN_OPTIONS = [1, 2, 3, 4];

export function normalizePageSize(value, fallback = 20) {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) return fallback;
    if (parsed === -1) return -1;
    const intValue = Math.floor(parsed);
    return intValue >= 1 && intValue <= 500 ? intValue : fallback;
}

export function normalizeColumns(value, fallback = 3) {
    const parsed = Number(value);
    return CARD_COLUMN_OPTIONS.includes(parsed) ? parsed : fallback;
}

export function readPageSizePreference(key, fallback = 20) {
    return normalizePageSize(readRawPreference(key), fallback);
}

export function readColumnsPreference(key, fallback = 3) {
    return normalizeColumns(readRawPreference(key), fallback);
}

/** 订阅 / 订阅组卡片网格（Tailwind 类名需静态写全，避免 JIT 丢失） */
export function getCardGridClass(columns) {
    const count = normalizeColumns(columns);
    const classes = {
        1: 'grid-cols-1',
        2: 'grid-cols-1 sm:grid-cols-2',
        3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
        4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4',
    };
    return classes[count];
}

/** 手动节点卡片网格；仪表盘 compact 模式最多 2 列，避免侧栏过挤 */
export function getManualCardGridClass(columns, compact = false) {
    const normalized = normalizeColumns(columns);
    if (compact) {
        return normalized === 1 ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-2';
    }
    const classes = {
        1: 'grid-cols-1',
        2: 'grid-cols-1 md:grid-cols-2',
        3: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3',
        4: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4',
    };
    return classes[normalized];
}
