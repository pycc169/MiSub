/**
 * 前端节点协议常量
 */

export const COMMON_NODE_PROTOCOLS = [
    'ss',
    'ssr',
    'vmess',
    'vless',
    'trojan',
    'hysteria',
    'hysteria2',
    'hy',
    'hy2',
    'tuic',
    'anytls',
    'socks5',
    'socks',
    'snell',
    'naive+https',
    'naive+quic',
    'naive+http',
    'http',
    'https',
    'wireguard',
];

export function createProtocolRegex(protocols, caseInsensitive = true) {
    const escaped = protocols.map((protocol) => protocol.replace('+', '\\+'));
    return new RegExp(`^(${escaped.join('|')}):\\/\\/`, caseInsensitive ? 'i' : '');
}

export const NODE_PROTOCOL_PREFIXES = COMMON_NODE_PROTOCOLS.map((protocol) => `${protocol}://`);
export const NODE_PROTOCOL_REGEX = createProtocolRegex(COMMON_NODE_PROTOCOLS);

/**
 * 订阅筛选 / 算子协议限制 / 去重优先协议等界面可选的协议列表。
 * 与后端解析出的节点 URL scheme 对齐（小写），新增协议解析时请同步维护（#560）。
 */
export const PROTOCOL_FILTER_OPTIONS = [
    'vless',
    'vmess',
    'trojan',
    'ss',
    'ssr',
    'hysteria',
    'hysteria2',
    'hy2',
    'tuic',
    'anytls',
    'socks5',
    'socks',
    'http',
    'https',
    'snell',
    'wireguard',
    'naive+https',
    'naive+quic',
    'mierus',
];

/**
 * 「包含/排除节点」协议预设标签。
 * pattern 为 proto: 规则，可逗号分隔多个别名（如 hysteria2,hy2），与后端 buildRuleSet 一致。
 */
export const SUBSCRIPTION_PROTOCOL_PRESETS = [
    { label: 'SS', pattern: 'proto:ss' },
    { label: 'SSR', pattern: 'proto:ssr' },
    { label: 'VMess', pattern: 'proto:vmess' },
    { label: 'VLESS', pattern: 'proto:vless' },
    { label: 'Trojan', pattern: 'proto:trojan' },
    { label: 'Hysteria', pattern: 'proto:hysteria' },
    { label: 'Hysteria2', pattern: 'proto:hysteria2,hy2' },
    { label: 'TUIC', pattern: 'proto:tuic' },
    { label: 'AnyTLS', pattern: 'proto:anytls' },
    { label: 'SOCKS5', pattern: 'proto:socks5,socks' },
    { label: 'HTTP', pattern: 'proto:http' },
    { label: 'HTTPS', pattern: 'proto:https' },
    { label: 'Snell', pattern: 'proto:snell' },
    { label: 'WireGuard', pattern: 'proto:wireguard' },
    { label: 'Naive', pattern: 'proto:naive+https,naive+http,naive+quic' },
    { label: 'Mieru', pattern: 'proto:mierus' },
];
