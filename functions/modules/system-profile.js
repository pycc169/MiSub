/**
 * 常驻订阅组 Nodes
 *
 * 语义：
 *   - 固定 customId/linkId = nodes，永远存在，列表排第一
 *   - 内容动态等于「全部启用的手动节点」，不存节点 ID 列表
 *   - 完全锁定：名称、ID、规则、算子、前缀、开关、公开、订阅/子组引用一律不可改
 */

export const SYSTEM_NODES_PROFILE_ID = 'nodes';
export const SYSTEM_NODES_PROFILE_CUSTOM_ID = 'nodes';
export const SYSTEM_NODES_PROFILE_NAME = 'Nodes';

const MANUAL_NODE_PROTOCOL_REGEX =
    /^(ss|ssr|vmess|vless|trojan|hysteria|hysteria2|hy|hy2|tuic|anytls|socks5|socks|snell|naive\+https|naive\+quic|naive\+http|wireguard|mierus):\/\//i;

const normalizeAlias = (value) =>
    String(value ?? '')
        .trim()
        .toLowerCase();

/** 与前端 isManualNodeEntry 保持同一套判定：协议节点或带 userinfo 的 http(s) 代理 */
export function isManualNodeRecord(item) {
    if (!item || typeof item.url !== 'string') return false;
    const trimmedUrl = item.url.trim();
    if (!trimmedUrl) return false;

    if (!/^https?:\/\//i.test(trimmedUrl)) {
        return MANUAL_NODE_PROTOCOL_REGEX.test(trimmedUrl);
    }

    if (item.isManualNode === true) {
        try {
            return Boolean(new URL(trimmedUrl).hostname);
        } catch {
            return false;
        }
    }

    try {
        const parsed = new URL(trimmedUrl);
        return Boolean(parsed.username && parsed.password && parsed.hostname && parsed.port);
    } catch {
        return false;
    }
}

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

/** 强制恢复锁定字段，只保留主键、创建时间、更新时间、下载计数 */
export function normalizeSystemNodesProfile(profile) {
    const base = createSystemNodesProfile();
    const id = String(profile?.id || base.id);
    const normalized = { ...base, id };
    if (profile?.createdAt) normalized.createdAt = profile.createdAt;
    if (profile?.updatedAt) normalized.updatedAt = profile.updatedAt;
    normalized.downloadCount = Number(profile?.downloadCount) || 0;
    return normalized;
}

function isLockedShape(profile, normalized) {
    const scalarKeys = [
        'id',
        'customId',
        'linkId',
        'name',
        'enabled',
        'isPublic',
        'description',
        'transformConfigMode',
        'transformConfig',
        'ruleLevel',
        'expiresAt',
    ];
    for (const key of scalarKeys) {
        if (profile?.[key] !== normalized[key]) return false;
    }
    if (profile?.isSystem !== true || profile?.systemKey !== 'nodes') return false;
    for (const key of ['subscriptions', 'manualNodes', 'subProfiles', 'operators']) {
        if (!Array.isArray(profile?.[key]) || profile[key].length !== 0) return false;
    }
    if (JSON.stringify(profile?.prefixSettings) !== JSON.stringify(normalized.prefixSettings)) {
        return false;
    }
    if (JSON.stringify(profile?.subconverter) !== JSON.stringify(normalized.subconverter)) {
        return false;
    }
    return true;
}

/**
 * 保证列表中存在且仅存在一个 Nodes 常驻组，并把它放到第一位。
 * 返回新数组，不修改入参。
 */
export function ensureSystemNodesProfile(profiles) {
    const list = (Array.isArray(profiles) ? profiles : []).filter(Boolean);
    const index = list.findIndex(isSystemNodesProfile);
    let changed = false;
    let systemProfile;

    if (index === -1) {
        systemProfile = createSystemNodesProfile();
        changed = true;
    } else {
        const raw = list[index];
        systemProfile = normalizeSystemNodesProfile(raw);
        if (!isLockedShape(raw, systemProfile)) changed = true;
        list.splice(index, 1);
        if (index !== 0) changed = true;
    }

    return { profiles: [systemProfile, ...list], changed };
}
