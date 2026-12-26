import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import RuleSection from '../../src/components/modals/SubscriptionEditModal/RuleSection.vue';
import {
    PROTOCOL_FILTER_OPTIONS,
    SUBSCRIPTION_PROTOCOL_PRESETS,
} from '../../src/constants/nodeProtocols.js';
import { buildRuleSet } from '../../functions/modules/utils/node-cleaner.js';

// 后端解析器支持的全部节点 URL scheme（与 node-parser.js NODE_PROTOCOL_REGEX 对齐）
const PARSER_PROTOCOLS = [
    'ss',
    'ssr',
    'vmess',
    'vless',
    'trojan',
    'hysteria',
    'hysteria2',
    'hy2',
    'tuic',
    'snell',
    'naive+https',
    'naive+quic',
    'socks5',
    'socks',
    'http',
    'https',
    'anytls',
    'wireguard',
    'mierus',
];

describe('协议筛选选项（#560）', () => {
    it('算子/去重协议选项覆盖解析器支持的全部协议', () => {
        for (const protocol of PARSER_PROTOCOLS) {
            expect(PROTOCOL_FILTER_OPTIONS).toContain(protocol);
        }
    });

    it('包含/排除节点的协议预设覆盖解析器支持的全部协议', () => {
        const covered = new Set();
        for (const preset of SUBSCRIPTION_PROTOCOL_PRESETS) {
            expect(preset.pattern.startsWith('proto:')).toBe(true);
            const rules = buildRuleSet(preset.pattern);
            for (const protocol of rules.protocols) covered.add(protocol);
        }
        for (const protocol of PARSER_PROTOCOLS) {
            expect(covered.has(protocol)).toBe(true);
        }
    });

    it('编辑订阅的包含/排除节点界面能选到 socks5/tuic/anytls/http 等协议', () => {
        const wrapper = mount(RuleSection, {
            props: {
                editingSubscription: { exclude: '' },
                isRuleExpanded: true,
                ruleMode: 'exclude',
                presetProtocols: SUBSCRIPTION_PROTOCOL_PRESETS,
                excludeRuleState: { tagClass: '', tag: '', errors: [], errorsText: '' },
                toggleTag: () => {},
                isSelected: () => false,
                addCustomKeyword: () => {},
                removeRule: () => {},
                switchToAdvanced: () => {},
                switchToVisual: () => {},
            },
        });
        const labels = wrapper.findAll('button').map((btn) => btn.text());
        for (const label of ['SOCKS5', 'TUIC', 'AnyTLS', 'HTTP', 'HTTPS', 'Hysteria2']) {
            expect(labels).toContain(label);
        }
    });
});
