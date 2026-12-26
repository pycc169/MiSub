import { beforeEach, describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { createI18n } from '../../src/i18n/index.js';
import { useDataStore } from '../../src/stores/useDataStore.js';
import { useSubscriptions } from '../../src/composables/useSubscriptions.js';
import { useProfiles } from '../../src/composables/useProfiles.js';
import { isPinnedGroup, isPinnedItem, sortPinnedFirst } from '../../src/utils/pinned-order.js';
import Card from '../../src/components/ui/Card.vue';
import ProfileCard from '../../src/components/profiles/ProfileCard.vue';
import SubscriptionPanel from '../../src/components/subscriptions/SubscriptionPanel.vue';

const makeSub = (id, name, url, extra = {}) => ({
    id,
    name,
    url,
    enabled: true,
    ...extra,
});

describe('置顶排序工具函数', () => {
    it('置顶项排前且保持原相对顺序', () => {
        const list = [
            { id: 'a' },
            { id: 'b', pinned: true },
            { id: 'c' },
            { id: 'd', pinned: true },
        ];
        expect(sortPinnedFirst(list).map((item) => item.id)).toEqual(['b', 'd', 'a', 'c']);
        expect(isPinnedItem({ pinned: false })).toBe(false);
        expect(isPinnedItem(null)).toBe(false);
    });

    it('分组内任一条置顶即视为置顶分组', () => {
        expect(isPinnedGroup([{ id: 'a' }, { id: 'b', pinned: true }])).toBe(true);
        expect(isPinnedGroup([{ id: 'a' }])).toBe(false);
    });
});

describe('机场订阅置顶', () => {
    beforeEach(() => {
        setActivePinia(createPinia());
    });

    it('置顶单条订阅后整组上浮且置顶卡片组内排第一，取消后恢复', () => {
        const dataStore = useDataStore();
        dataStore.subscriptions = [
            makeSub('a1', 'A1', 'https://alpha-airport.com/1'),
            makeSub('a2', 'A2', 'https://alpha-airport.com/2'),
            makeSub('b1', 'B1', 'https://beta-airport.com/1'),
            makeSub('b2', 'B2', 'https://beta-airport.com/2'),
        ];
        const { paginatedSubscriptions, togglePinSubscription } = useSubscriptions(() => {});
        expect(paginatedSubscriptions.value.map((s) => s.id)).toEqual(['a1', 'a2', 'b1', 'b2']);

        togglePinSubscription('b2');
        expect(dataStore.subscriptions.find((s) => s.id === 'b2').pinned).toBe(true);
        expect(paginatedSubscriptions.value.map((s) => s.id)).toEqual(['b2', 'b1', 'a1', 'a2']);

        togglePinSubscription('b2');
        expect(dataStore.subscriptions.find((s) => s.id === 'b2').pinned).toBe(false);
        expect(paginatedSubscriptions.value.map((s) => s.id)).toEqual(['a1', 'a2', 'b1', 'b2']);
    });

    it('置顶后回到第一页', () => {
        const dataStore = useDataStore();
        dataStore.subscriptions = Array.from({ length: 30 }, (_, index) =>
            makeSub(`s${index}`, `S${index}`, `https://host\${index}-airport.com/x`)
        );
        const { subsCurrentPage, togglePinSubscription } = useSubscriptions(() => {});
        subsCurrentPage.value = 2;
        togglePinSubscription('s29');
        expect(subsCurrentPage.value).toBe(1);
    });
});

describe('订阅组置顶', () => {
    beforeEach(() => {
        setActivePinia(createPinia());
    });

    const systemProfile = {
        id: 'nodes',
        customId: 'nodes',
        name: 'Nodes',
        isSystem: true,
        systemKey: 'nodes',
        enabled: true,
    };

    it('Nodes 固定第一，置顶组排其后，取消置顶回普通区', () => {
        const dataStore = useDataStore();
        dataStore.profiles = [
            systemProfile,
            { id: 'p1', name: 'P1', enabled: true },
            { id: 'p2', name: 'P2', enabled: true },
            { id: 'p3', name: 'P3', enabled: true },
        ];
        const { profiles, togglePinProfile } = useProfiles(() => {});

        togglePinProfile('p3');
        expect(profiles.value.map((p) => p.id)).toEqual(['nodes', 'p3', 'p1', 'p2']);

        togglePinProfile('p2');
        expect(profiles.value.map((p) => p.id)).toEqual(['nodes', 'p3', 'p2', 'p1']);

        togglePinProfile('p3');
        expect(profiles.value.map((p) => p.id)).toEqual(['nodes', 'p2', 'p3', 'p1']);
    });

    it('常驻 Nodes 组不可置顶，排序不跨置顶区', () => {
        const dataStore = useDataStore();
        dataStore.profiles = [
            systemProfile,
            { id: 'p1', name: 'P1', pinned: true },
            { id: 'p2', name: 'P2', enabled: true },
            { id: 'p3', name: 'P3', enabled: true },
        ];
        const { profiles, togglePinProfile, reorderProfile } = useProfiles(() => {});

        togglePinProfile('nodes');
        expect(profiles.value[0].pinned).toBeUndefined();

        // 普通区第一项不能上移到置顶区
        reorderProfile('p2', 'up');
        expect(profiles.value.map((p) => p.id)).toEqual(['nodes', 'p1', 'p2', 'p3']);

        // 普通区内部可正常交换
        reorderProfile('p3', 'up');
        expect(profiles.value.map((p) => p.id)).toEqual(['nodes', 'p1', 'p3', 'p2']);

        // 置顶区内部可正常交换，但不能越到 Nodes 前面
        reorderProfile('p1', 'up');
        expect(profiles.value.map((p) => p.id)).toEqual(['nodes', 'p1', 'p3', 'p2']);
    });
});

describe('订阅面板置顶展示', () => {
    const mountPanel = (subscriptions) =>
        mount(SubscriptionPanel, {
            props: {
                subscriptions,
                paginatedSubscriptions: subscriptions,
                currentPage: 1,
                totalPages: 1,
            },
            global: {
                plugins: [createPinia(), createI18n({ initialLocale: 'zh-CN' })],
                stubs: {
                    draggable: true,
                    Card: {
                        props: ['misub'],
                        template: '<div class="stub-card">{{ misub.name }}</div>',
                    },
                    MoreActionsMenu: { template: '<div><slot name="menu" /></div>' },
                    PanelPagination: true,
                    EmptyState: true,
                },
            },
        });

    it('机场分组统一排在最上方（置顶组优先）且默认折叠，置顶单条排在分组之后', async () => {
        const subs = [
            makeSub('a1', 'A1', 'https://alpha-airport.com/1'),
            makeSub('a2', 'A2', 'https://alpha-airport.com/2'),
            makeSub('b1', 'B1', 'https://beta-airport.com/1'),
            makeSub('b2', 'B2', 'https://beta-airport.com/2', { pinned: true }),
            makeSub('c1', 'C1', 'https://gamma-airport.com/1', { pinned: true }),
            makeSub('d1', 'D1', 'https://delta-airport.com/1'),
        ];
        const wrapper = mountPanel(subs);
        await wrapper.vm.$nextTick();

        const cards = wrapper.findAll('.stub-card');
        const names = cards.map((node) => node.text());
        // B 组（置顶）→ A 组 → C1（置顶单条）→ D1（普通单条），组内 B2 置顶在前
        expect(names.slice(0, 6)).toEqual(['B2', 'B1', 'A1', 'A2', 'C1', 'D1']);
        // 置顶单条与普通单条共用一个网格，避免第一行不满就换行
        const c1Grid = cards.find((node) => node.text() === 'C1').element.closest('.grid');
        const d1Grid = cards.find((node) => node.text() === 'D1').element.closest('.grid');
        expect(c1Grid).toBe(d1Grid);
        expect(wrapper.find('[data-testid="airport-group-pinned-badge"]').exists()).toBe(true);
        const toggles = wrapper.findAll('button[aria-expanded]');
        // 含置顶卡片的组也默认折叠
        expect(toggles.every((btn) => btn.attributes('aria-expanded') === 'false')).toBe(true);
    });
});

describe('置顶按钮与徽标', () => {
    beforeEach(() => {
        setActivePinia(createPinia());
    });

    const i18nPlugin = () => createI18n({ initialLocale: 'zh-CN' });

    it('订阅卡片显示置顶徽标，点击图钉触发 toggle-pin，排序模式隐藏按钮', async () => {
        const wrapper = mount(Card, {
            props: {
                misub: {
                    id: 's1',
                    name: '主力',
                    url: 'https://alpha-airport.com/x',
                    enabled: true,
                    pinned: true,
                },
            },
            global: { plugins: [createPinia(), i18nPlugin()] },
        });
        expect(wrapper.find('[data-testid="subscription-pinned-badge"]').exists()).toBe(true);
        await wrapper.find('[data-testid="subscription-pin-toggle"]').trigger('click');
        expect(wrapper.emitted('toggle-pin')).toHaveLength(1);

        await wrapper.setProps({ isSorting: true });
        expect(wrapper.find('[data-testid="subscription-pin-toggle"]').exists()).toBe(false);
    });

    it('订阅组卡片显示置顶徽标，系统 Nodes 组不显示图钉', async () => {
        const wrapper = mount(ProfileCard, {
            props: {
                profile: { id: 'p1', name: 'P1', enabled: true, pinned: true },
            },
            global: { plugins: [createPinia(), i18nPlugin()] },
        });
        expect(wrapper.find('[data-testid="profile-pinned-badge"]').exists()).toBe(true);
        await wrapper.find('[data-testid="profile-pin-toggle"]').trigger('click');
        expect(wrapper.emitted('toggle-pin')).toHaveLength(1);

        const systemWrapper = mount(ProfileCard, {
            props: {
                profile: { id: 'nodes', name: 'Nodes', isSystem: true, systemKey: 'nodes' },
            },
            global: { plugins: [createPinia(), i18nPlugin()] },
        });
        expect(systemWrapper.find('[data-testid="profile-pin-toggle"]').exists()).toBe(false);
    });
});
