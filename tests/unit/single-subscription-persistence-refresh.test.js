import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockState = vi.hoisted(() => ({
    sub: null,
    settings: null,
    rows: new Map(),
    fetchCalls: 0,
}));

vi.mock('../../functions/storage-adapter.js', () => ({
    StorageFactory: {
        async getStorageType() {
            return 'd1';
        },
        createAdapter() {
            return {
                async getSubscriptionById(id) {
                    return mockState.sub && mockState.sub.id === id ? mockState.sub : null;
                },
                async get(key) {
                    return key === 'worker_settings_v1' ? mockState.settings : null;
                },
            };
        },
        createNodeStore() {
            return {
                async getSnapshot(id) {
                    return mockState.rows.get(id) || null;
                },
                async putSnapshot(snapshot) {
                    mockState.rows.set(snapshot.subscriptionId, {
                        subscription_id: snapshot.subscriptionId,
                        config_fingerprint: snapshot.configFingerprint,
                        state: snapshot.state,
                        nodes_json: JSON.stringify(snapshot.nodes),
                        node_count: snapshot.nodeCount,
                        user_info_json: snapshot.userInfoJson,
                        last_success_at: snapshot.lastSuccessAt,
                        last_attempt_at: snapshot.lastAttemptAt,
                        last_error: snapshot.lastError,
                    });
                    return true;
                },
                async markSnapshotFailure() {
                    return true;
                },
                async listSnapshotsFor(ids) {
                    return ids.map((id) => mockState.rows.get(id)).filter(Boolean);
                },
            };
        },
    },
    SettingsCache: {
        async get() {
            return mockState.settings;
        },
        clear() {},
    },
    ensureD1Schema: async () => {},
}));

describe('单订阅预览：持久化快照指纹变化自动重拉', () => {
    beforeEach(() => {
        mockState.rows = new Map();
        mockState.fetchCalls = 0;
        mockState.sub = {
            id: 'sub-1',
            name: 'Airport',
            url: 'https://example.com/sub',
            enabled: true,
            exclude: '',
        };
        mockState.settings = { storageType: 'd1', enableNodePersistence: true };
        globalThis.fetch = vi.fn(async () => {
            mockState.fetchCalls += 1;
            return new Response('trojan://p@a.example:443#HK\ntrojan://p@b.example:443#US', {
                status: 200,
            });
        });
    });

    it('改 exclude 后预览按新规则重拉，而不是返回旧快照', async () => {
        const env = { MISUB_DB: {} };
        const { handleSingleSubscriptionMode } =
            await import('../../functions/modules/subscription/single-subscription.js');

        const first = await handleSingleSubscriptionMode(
            new Request('https://example.com/api/subscription_nodes'),
            env,
            'sub-1',
            'MiSub-Node-Preview/1.0'
        );
        expect(first.totalCount).toBe(2);
        expect(mockState.fetchCalls).toBe(1);

        // 配置没变：继续读快照，不重复拉取
        const cached = await handleSingleSubscriptionMode(
            new Request('https://example.com/api/subscription_nodes'),
            env,
            'sub-1',
            'MiSub-Node-Preview/1.0'
        );
        expect(cached.totalCount).toBe(2);
        expect(mockState.fetchCalls).toBe(1);

        // 改了 exclude（排除 US）→ 指纹变化 → 自动重拉并按新规则过滤
        mockState.sub = { ...mockState.sub, exclude: 'US' };
        const refreshed = await handleSingleSubscriptionMode(
            new Request('https://example.com/api/subscription_nodes'),
            env,
            'sub-1',
            'MiSub-Node-Preview/1.0'
        );
        expect(mockState.fetchCalls).toBe(2);
        expect(refreshed.totalCount).toBe(1);
        expect(refreshed.nodes[0].name).toContain('HK');
    });
});
