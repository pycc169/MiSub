import { describe, expect, it, vi } from 'vitest';
import { handleMisubRequest } from '../../functions/modules/subscription/main-handler.js';

function createEnv(profiles, subscriptions) {
    const store = new Map([
        ['misub_profiles_v1', JSON.stringify(profiles)],
        ['misub_subscriptions_v1', JSON.stringify(subscriptions)],
        ['worker_settings_v1', JSON.stringify({ profileToken: 'profiles' })],
    ]);
    return {
        MISUB_KV: {
            get: vi.fn(async (key) => store.get(key) || null),
            put: vi.fn(async (key, value) => store.set(key, value)),
            delete: vi.fn(async (key) => store.delete(key)),
        },
    };
}

describe('system Nodes profile subscription output', () => {
    it('dynamically outputs all enabled manual nodes and skips remote subscriptions', async () => {
        const env = createEnv(
            [
                {
                    id: 'nodes',
                    customId: 'nodes',
                    linkId: 'nodes',
                    name: 'Tampered',
                    enabled: false,
                    isPublic: true,
                    subscriptions: ['remote-1'],
                    manualNodes: ['disabled-1'],
                    operators: [],
                },
            ],
            [
                { id: 'remote-1', enabled: true, url: 'https://example.com/sub', name: 'Remote' },
                {
                    id: 'enabled-1',
                    enabled: true,
                    name: 'Enabled Node',
                    url: 'trojan://pass@example.com:443#Enabled%20Node',
                },
                {
                    id: 'disabled-1',
                    enabled: false,
                    name: 'Disabled Node',
                    url: 'trojan://pass@example.com:443#Disabled%20Node',
                },
                {
                    id: 'http-1',
                    enabled: true,
                    name: 'Office HTTP',
                    url: 'http://user:pass@192.0.2.10:8080/#Office%20HTTP',
                    isManualNode: true,
                },
            ]
        );
        const request = new Request('https://example.com/profiles/nodes', {
            headers: { 'User-Agent': 'ClashMeta/1.18.0' },
        });

        const res = await handleMisubRequest({ request, env, waitUntil: () => {} });
        expect(res.status).toBe(200);
        const text = await res.text();
        expect(text).toContain('Enabled Node');
        expect(text).toContain('Office HTTP');
        expect(text).not.toContain('Disabled Node');
        expect(text).not.toContain('example.com/sub');
    });
});
