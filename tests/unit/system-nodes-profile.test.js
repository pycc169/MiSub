import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
    createSystemNodesProfile,
    ensureSystemNodesProfile,
    isManualNodeRecord,
    isSystemNodesProfile,
    normalizeSystemNodesProfile,
} from '../../functions/modules/system-profile.js';
import { validateProfileAliases } from '../../functions/modules/profile-alias.js';
import { getEnabledManualNodes } from '../../src/utils/system-profile.js';

const createAdapter = vi.fn();
const getStorageType = vi.fn();

vi.mock('../../functions/storage-adapter.js', () => ({
    StorageFactory: {
        createAdapter: (...args) => createAdapter(...args),
        getStorageType: (...args) => getStorageType(...args),
    },
}));

describe('system Nodes profile helpers', () => {
    it('inserts a locked default profile at the first position', () => {
        const { profiles, changed } = ensureSystemNodesProfile([
            { id: 'p1', name: 'Home', customId: 'home' },
        ]);
        expect(changed).toBe(true);
        expect(profiles).toHaveLength(2);
        expect(profiles[0]).toMatchObject({
            id: 'nodes',
            customId: 'nodes',
            linkId: 'nodes',
            name: 'Nodes',
            enabled: true,
            isPublic: false,
            subscriptions: [],
            manualNodes: [],
            subProfiles: [],
            operators: [],
            isSystem: true,
            systemKey: 'nodes',
        });
        expect(isSystemNodesProfile(profiles[0])).toBe(true);
        expect(profiles[1].id).toBe('p1');
    });

    it('adopts an existing profile using nodes id and resets locked fields', () => {
        const { profiles, changed } = ensureSystemNodesProfile([
            { id: 'p1', name: 'Home', customId: 'home' },
            {
                id: 'old-id',
                customId: 'Nodes',
                linkId: 'old-link',
                name: 'My Nodes',
                enabled: false,
                isPublic: true,
                subscriptions: ['sub-1'],
                manualNodes: ['node-1'],
                subProfiles: ['p1'],
                operators: [{ type: 'rename' }],
                createdAt: '2026-01-01T00:00:00.000Z',
                downloadCount: 7,
            },
        ]);
        expect(changed).toBe(true);
        expect(profiles[0]).toMatchObject({
            id: 'old-id',
            customId: 'nodes',
            linkId: 'nodes',
            name: 'Nodes',
            enabled: true,
            isPublic: false,
            subscriptions: [],
            manualNodes: [],
            subProfiles: [],
            operators: [],
            createdAt: '2026-01-01T00:00:00.000Z',
            downloadCount: 7,
        });
    });

    it('reports no change when the stored system profile is already locked', () => {
        const stored = { ...createSystemNodesProfile(), createdAt: '2026-01-01T00:00:00.000Z' };
        const { profiles, changed } = ensureSystemNodesProfile([stored]);
        expect(changed).toBe(false);
        expect(profiles[0].id).toBe('nodes');
    });

    it('keeps same-profile customId === linkId allowed but blocks another profile using nodes', () => {
        const system = normalizeSystemNodesProfile({ id: 'old-id', customId: 'nodes' });
        expect(validateProfileAliases([system]).ok).toBe(true);
        const conflict = validateProfileAliases([system, { id: 'p2', customId: 'nodes' }]);
        expect(conflict.ok).toBe(false);
        expect(conflict.code).toBe('profile_alias_conflict');
    });
});

describe('manual node detection for system Nodes', () => {
    it('accepts protocol nodes and HTTP proxy manual nodes only', () => {
        expect(isManualNodeRecord({ url: 'trojan://pass@example.com:443#a' })).toBe(true);
        expect(isManualNodeRecord({ url: 'ss://YWVz@example.com:8388#b' })).toBe(true);
        expect(
            isManualNodeRecord({
                url: 'http://user:pass@192.0.2.10:8080/#office',
                isManualNode: true,
            })
        ).toBe(true);
        expect(isManualNodeRecord({ url: 'http://user:pass@192.0.2.10:8080/#office' })).toBe(true);
        expect(isManualNodeRecord({ url: 'https://example.com/subscription' })).toBe(false);
        expect(isManualNodeRecord({ url: 'not-a-url' })).toBe(false);
    });

    it('frontend helper only counts enabled manual nodes', () => {
        const nodes = getEnabledManualNodes([
            { id: '1', enabled: true, url: 'trojan://pass@example.com:443#a' },
            { id: '2', enabled: false, url: 'trojan://pass@example.com:443#b' },
            { id: '3', enabled: true, url: 'https://example.com/sub' },
            {
                id: '4',
                enabled: true,
                url: 'http://user:pass@192.0.2.10:8080/#office',
                isManualNode: true,
            },
        ]);
        expect(nodes.map((item) => item.id)).toEqual(['1', '4']);
    });
});

describe('handleProfileMode for the system Nodes profile', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        getStorageType.mockResolvedValue('d1');
    });

    it('dynamically outputs every enabled manual node and ignores stored lists', async () => {
        createAdapter.mockReturnValue({
            getProfileById: vi.fn().mockResolvedValue({
                id: 'nodes',
                customId: 'nodes',
                name: 'Tampered',
                enabled: false,
                isPublic: true,
                subscriptions: ['remote-1'],
                manualNodes: ['disabled-1'],
                operators: [{ type: 'rename', enabled: true, params: {} }],
            }),
            getAllSubscriptions: vi.fn().mockResolvedValue([
                { id: 'remote-1', enabled: true, url: 'https://example.com/sub', name: 'Remote' },
                {
                    id: 'node-1',
                    enabled: true,
                    url: 'trojan://pass@example.com:443#Node%201',
                    name: 'Node 1',
                },
                {
                    id: 'disabled-1',
                    enabled: false,
                    url: 'trojan://pass@example.com:443#Disabled',
                    name: 'Disabled',
                },
                {
                    id: 'node-http',
                    enabled: true,
                    url: 'http://user:pass@192.0.2.10:8080/#Office',
                    name: 'Office',
                    isManualNode: true,
                },
            ]),
            get: vi.fn().mockResolvedValue({ defaultOperators: [] }),
        });

        const { handleProfileMode } =
            await import('../../functions/modules/subscription/profile-handler.js');
        const result = await handleProfileMode(
            new Request('https://example.com/api/subscription_nodes'),
            {},
            'nodes',
            'MiSub-Test/1.0',
            true,
            false
        );

        expect(result.success).toBe(true);
        expect(result.nodes.map((node) => node.id || node.name)).toHaveLength(2);
        expect(result.nodes.some((node) => node.name.includes('Disabled'))).toBe(false);
        expect(result.nodes.some((node) => node.name.includes('Node 1'))).toBe(true);
        expect(result.nodes.some((node) => node.name.includes('Office'))).toBe(true);
    });
});
