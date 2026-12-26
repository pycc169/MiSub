import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    subscriptionsRef: { value: [] },
    saveData: vi.fn(),
    updateSubscription: vi.fn(),
    showToast: vi.fn(),
    fetchNodeCount: vi.fn(),
    batchUpdateNodes: vi.fn(),
    handleError: vi.fn(),
}));

vi.mock('pinia', () => ({
    storeToRefs: () => ({
        subscriptions: mocks.subscriptionsRef,
    }),
}));

vi.mock('../../src/stores/useDataStore', () => ({
    useDataStore: () => ({
        saveData: mocks.saveData,
        updateSubscription: mocks.updateSubscription,
    }),
}));

vi.mock('../../src/stores/toast.js', () => ({
    useToastStore: () => ({
        showToast: mocks.showToast,
    }),
}));

vi.mock('../../src/lib/api.js', () => ({
    fetchNodeCount: mocks.fetchNodeCount,
    batchUpdateNodes: mocks.batchUpdateNodes,
}));

vi.mock('../../src/utils/errorHandler.js', () => ({
    handleError: mocks.handleError,
}));

describe('useSubscriptions：保存订阅后配置变化自动刷新', () => {
    beforeEach(() => {
        vi.resetModules();
        mocks.saveData.mockReset();
        mocks.updateSubscription.mockReset();
        mocks.showToast.mockReset();
        mocks.fetchNodeCount.mockReset();
        mocks.batchUpdateNodes.mockReset();
        mocks.handleError.mockReset();
        mocks.fetchNodeCount.mockResolvedValue({
            success: true,
            data: { data: { count: 38, userInfo: null } },
        });
        mocks.subscriptionsRef.value = [
            {
                id: 'sub-1',
                name: 'Airport',
                url: 'https://airport.example/sub',
                enabled: true,
                exclude: '',
                nodeCount: 39,
            },
        ];
        mocks.updateSubscription.mockImplementation((id, updated) => {
            const idx = mocks.subscriptionsRef.value.findIndex((s) => s.id === id);
            if (idx !== -1) mocks.subscriptionsRef.value[idx] = { ...updated };
        });
    });

    it('改了 exclude（排除协议）会触发重新拉取节点', async () => {
        const { useSubscriptions } = await import('../../src/composables/useSubscriptions.js');
        const { updateSubscription } = useSubscriptions(vi.fn());

        updateSubscription({
            ...mocks.subscriptionsRef.value[0],
            exclude: 'proto:socks5,socks',
        });
        await Promise.resolve();
        await Promise.resolve();

        expect(mocks.fetchNodeCount).toHaveBeenCalledTimes(1);
    });

    it('只改名字不触发重新拉取', async () => {
        const { useSubscriptions } = await import('../../src/composables/useSubscriptions.js');
        const { updateSubscription } = useSubscriptions(vi.fn());

        updateSubscription({
            ...mocks.subscriptionsRef.value[0],
            name: 'Renamed',
        });
        await Promise.resolve();

        expect(mocks.fetchNodeCount).not.toHaveBeenCalled();
    });
});
