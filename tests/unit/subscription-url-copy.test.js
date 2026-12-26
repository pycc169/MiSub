import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';

const mocks = vi.hoisted(() => ({
    copyTextToClipboard: vi.fn(),
    showToast: vi.fn(),
    apiGet: vi.fn(),
    apiPost: vi.fn(),
}));

vi.mock('../../src/lib/http.js', () => ({
    api: { get: mocks.apiGet, post: mocks.apiPost },
}));

vi.mock('../../src/stores/toast.js', () => ({
    useToastStore: () => ({ showToast: mocks.showToast }),
}));

vi.mock('../../src/utils/clipboard.js', () => ({
    copyTextToClipboard: mocks.copyTextToClipboard,
}));

import Card from '../../src/components/ui/Card.vue';
import { createI18n } from '../../src/i18n/index.js';

function mountCard(misub) {
    return mount(Card, {
        props: { misub },
        global: {
            plugins: [createI18n({ initialLocale: 'zh-CN' })],
            stubs: {
                Switch: { template: '<button class="switch-stub"></button>' },
            },
        },
    });
}

describe('订阅卡片点击复制订阅地址', () => {
    beforeEach(() => {
        mocks.copyTextToClipboard.mockReset();
        mocks.showToast.mockReset();
    });

    it('点击地址输入框会复制订阅链接并提示成功', async () => {
        mocks.copyTextToClipboard.mockResolvedValue(true);
        const url = 'https://airport.example/api/v1/client/subscribe?token=abc';
        const wrapper = mountCard({
            id: 'sub_copy',
            name: '复制测试',
            url,
            enabled: true,
            nodeCount: 1,
        });

        await wrapper.get('[data-testid="subscription-url-input"]').trigger('click');
        await Promise.resolve();

        expect(mocks.copyTextToClipboard).toHaveBeenCalledWith(url);
        expect(mocks.showToast).toHaveBeenCalledWith('已复制到剪贴板', 'success');
    });

    it('复制失败时提示失败', async () => {
        mocks.copyTextToClipboard.mockResolvedValue(false);
        const wrapper = mountCard({
            id: 'sub_copy_fail',
            name: '复制失败测试',
            url: 'https://airport.example/sub',
            enabled: true,
            nodeCount: 1,
        });

        await wrapper.get('[data-testid="subscription-url-input"]').trigger('click');
        await Promise.resolve();

        expect(mocks.showToast).toHaveBeenCalledWith('复制失败', 'error');
    });
});
