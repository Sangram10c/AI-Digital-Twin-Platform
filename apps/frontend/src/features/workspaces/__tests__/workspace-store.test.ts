/**
 * Workspace Store Unit Tests
 *
 * Tests Zustand workspace store actions and selectors.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { useWorkspaceStore } from '@/store/workspace.store';
import { WorkspaceStatus } from '@/types/workspace.types';
import type { Workspace } from '@/types/workspace.types';

const mockWorkspaceA: Workspace = {
  id: 'ws-1',
  name: 'Alpha Corp',
  slug: 'alpha-corp',
  description: 'First workspace',
  ownerId: 'user-1',
  status: WorkspaceStatus.ACTIVE,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const mockWorkspaceB: Workspace = {
  id: 'ws-2',
  name: 'Beta Inc',
  slug: 'beta-inc',
  description: 'Second workspace',
  ownerId: 'user-2',
  status: WorkspaceStatus.ACTIVE,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

describe('Workspace Store', () => {
  beforeEach(() => {
    useWorkspaceStore.setState({
      currentWorkspace: null,
      workspaces: [],
      isLoading: false,
    });
  });

  describe('setWorkspaces()', () => {
    it('refreshes a persisted workspace role and clears removed memberships', () => {
      const store = useWorkspaceStore.getState();
      store.setCurrentWorkspace(mockWorkspaceA);
      store.setWorkspaces([{ ...mockWorkspaceA, role: 'OWNER' }]);
      expect(store.resolveActiveWorkspace()?.role).toBe('OWNER');
      store.setWorkspaces([{ ...mockWorkspaceA, role: 'MEMBER' }]);
      expect(useWorkspaceStore.getState().currentWorkspace?.role).toBe('MEMBER');
      store.setWorkspaces([mockWorkspaceB]);
      expect(useWorkspaceStore.getState().currentWorkspace).toBeNull();
    });

    it('stores the workspaces list', () => {
      useWorkspaceStore.getState().setWorkspaces([mockWorkspaceA, mockWorkspaceB]);
      expect(useWorkspaceStore.getState().workspaces).toHaveLength(2);
    });
  });

  describe('setCurrentWorkspace()', () => {
    it('sets the current workspace', () => {
      useWorkspaceStore.getState().setCurrentWorkspace(mockWorkspaceA);
      expect(useWorkspaceStore.getState().currentWorkspace?.id).toBe('ws-1');
    });

    it('can clear the current workspace', () => {
      useWorkspaceStore.getState().setCurrentWorkspace(mockWorkspaceA);
      useWorkspaceStore.getState().setCurrentWorkspace(null);
      expect(useWorkspaceStore.getState().currentWorkspace).toBeNull();
    });
  });

  describe('resolveActiveWorkspace()', () => {
    it('returns null when no workspaces exist', () => {
      const result = useWorkspaceStore.getState().resolveActiveWorkspace();
      expect(result).toBeNull();
    });

    it('returns the first workspace when none is current', () => {
      useWorkspaceStore.getState().setWorkspaces([mockWorkspaceA, mockWorkspaceB]);
      const result = useWorkspaceStore.getState().resolveActiveWorkspace();
      expect(result?.id).toBe('ws-1');
    });

    it('resolves by slug when slug is provided', () => {
      useWorkspaceStore.getState().setWorkspaces([mockWorkspaceA, mockWorkspaceB]);
      const result = useWorkspaceStore.getState().resolveActiveWorkspace('beta-inc');
      expect(result?.id).toBe('ws-2');
    });

    it('returns the current workspace when it exists in the list', () => {
      useWorkspaceStore.getState().setWorkspaces([mockWorkspaceA, mockWorkspaceB]);
      useWorkspaceStore.getState().setCurrentWorkspace(mockWorkspaceB);
      const result = useWorkspaceStore.getState().resolveActiveWorkspace();
      expect(result?.id).toBe('ws-2');
    });
  });

  describe('setLoading()', () => {
    it('updates loading state', () => {
      useWorkspaceStore.getState().setLoading(true);
      expect(useWorkspaceStore.getState().isLoading).toBe(true);
      useWorkspaceStore.getState().setLoading(false);
      expect(useWorkspaceStore.getState().isLoading).toBe(false);
    });
  });
});
