import { describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import Card from '../../src/components/ui/Card.vue';
import { createI18n } from '../../src/i18n/index.js';

vi.mock('../../src/lib/http.js', () => ({
    api: { get: vi.fn(), post: vi.fn() },
}));

vi.mock('../../src/stores/toast.js', () => ({
    useToastStore: () => ({ showToast: vi.fn() }),
}));

function mountCard(misub, locale = 'zh-CN') {
    return mount(Card, {
        props: { misub },
        global: {
            plugins: [createI18n({ initialLocale: locale })],
            stubs: {
                Switch: { template: '<button class="switch-stub"></button>' },
            },
        },
    });
}

const baseSub = {
    id: 'sub_last_update',
    name: '更新时间测试',
    url: 'https://example.com/sub',
    enabled: true,
    nodeCount: 39,
};

describe('订阅卡片最新更新时间', () => {
    it('显示最新更新时间（今天只显示 HH:mm:ss，悬浮显示完整时间）', () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date(2026, 11, 27, 2, 0, 0));
        const iso = new Date(2026, 11, 27, 1, 30, 5).toISOString();
        const wrapper = mountCard({ ...baseSub, lastUpdate: iso });

        const row = wrapper.get('[data-testid="subscription-last-update"]');
        expect(row.text()).toContain('最新更新时间');
        expect(row.text()).toContain('01:30:05');
        expect(row.find('span[title]').attributes('title')).toBe('2026-12-27 01:30:05');
        vi.useRealTimers();
    });

    it('没有更新时间时显示占位', () => {
        const wrapper = mountCard({ ...baseSub });
        const row = wrapper.get('[data-testid="subscription-last-update"]');
        expect(row.text()).toContain('最新更新时间');
        expect(row.text()).toContain('暂无');
    });
});
