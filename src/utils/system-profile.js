import { isManualNodeEntry } from '../composables/manual-nodes/filters.js';

/**
 * 常驻订阅组 Nodes（前端侧常量与兜底逻辑）
 * 与 functions/modules/system-profile.js 保持一致。
 */

export const SYSTEM_NODES_PROFILE_ID = 'nodes';
export const SYSTEM_NODES_PROFILE_CUSTOM_ID = 'nodes';
export const SYSTEM_NODES_PROFILE_NAME = 'Nodes';

const normalizeAlias = (value) =>
    String(value ?? '')
        .trim()
        .toLowerCase();

export function isSystemNodesProfile(profile) {
    if (!profile) return false;
    if (profile.systemKey === 'nodes') return true;
    if (profile.id === SYSTEM_NODES_PROFILE_ID) return true;
    return (
        normalizeAlias(profile.customId) === SYSTEM_NODES_PROFILE_CUSTOM_ID ||
        normalizeAlias(profile.linkId) === SYSTEM_NODES_PROFILE_CUSTOM_ID
    );
}

export function createSystemNodesProfile() {
    return {
        id: SYSTEM_NODES_PROFILE_ID,
        linkId: SYSTEM_NODES_PROFILE_CUSTOM_ID,
        customId: SYSTEM_NODES_PROFILE_CUSTOM_ID,
        name: SYSTEM_NODES_PROFILE_NAME,
        enabled: true,
        isPublic: false,
        description: '',
        subscriptions: [],
        manualNodes: [],
        subProfiles: [],
        transformConfigMode: 'global',
        transformConfig: '',
        ruleLevel: '',
        expiresAt: '',
        operators: [],
        prefixSettings: {
            enableManualNodes: null,
            enableSubscriptions: null,
            manualNodePrefix: '',
            prependGroupName: null,
        },
        subconverter: {
            engineMode: '',
            backend: '',
            options: {
                udp: null,
                emoji: null,
                scv: null,
                sort: null,
                tfo: null,
                list: null,
            },
        },
        isSystem: true,
        systemKey: 'nodes',
    };
}

export function normalizeSystemNodesProfile(profile) {
    const base = createSystemNodesProfile();
    const normalized = { ...base, id: String(profile?.id || base.id) };
    if (profile?.createdAt) normalized.createdAt = profile.createdAt;
    if (profile?.updatedAt) normalized.updatedAt = profile.updatedAt;
    normalized.downloadCount = Number(profile?.downloadCount) || 0;
    return normalized;
}

export function ensureSystemNodesProfile(profiles) {
    const list = (Array.isArray(profiles) ? profiles : []).filter(Boolean);
    const index = list.findIndex(isSystemNodesProfile);
    let systemProfile;
    if (index === -1) {
        systemProfile = createSystemNodesProfile();
    } else {
        systemProfile = normalizeSystemNodesProfile(list[index]);
        list.splice(index, 1);
    }
    return [systemProfile, ...list];
}

/** 当前全部启用中的手动节点（含 http/https 代理节点） */
export function getEnabledManualNodes(subscriptions) {
    return (subscriptions || []).filter((item) => item && item.enabled && isManualNodeEntry(item));
}
