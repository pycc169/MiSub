/**
 * 卡片置顶相关的纯函数，机场订阅与订阅组共用。
 * 约定：对象上 pinned === true 视为置顶，缺省或 false 视为未置顶（兼容旧数据）。
 */

export const isPinnedItem = (item) => item?.pinned === true;

/** 置顶项排前，其余保持原顺序（稳定排序，不修改入参）。 */
export function sortPinnedFirst(items) {
    const list = Array.isArray(items) ? items.filter(Boolean) : [];
    const pinned = list.filter(isPinnedItem);
    if (pinned.length === 0) return list.slice();
    return [...pinned, ...list.filter((item) => !isPinnedItem(item))];
}

/** 机场分组内任一条订阅置顶，则整个分组上浮。 */
export const isPinnedGroup = (items) => (Array.isArray(items) ? items : []).some(isPinnedItem);
