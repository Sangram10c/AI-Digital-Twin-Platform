/**
 * Auth Store Unit Tests
 *
 * Tests the Zustand auth store actions directly without rendering components.
 * No backend required — all state is in-memory.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useAuthStore } from '@/store/auth.store';
import { UserRole } from '@/types/user.types';
import type { User } from '@/types/user.types';
import type { AuthTokens } from '@/types/auth.types';

// Mock workspace store to prevent cross-store side effects
vi.mock('@/store/workspace.store', () => ({
  useWorkspaceStore: {
    getState: () => ({
      setCurrentWorkspace: vi.fn(),
      setWorkspaces: vi.fn(),
    }),
  },
}));

const mockUser: User = {
  id: 'user-1',
  email: 'test@example.com',
  firstName: 'Test',
  lastName: 'User',
  displayName: 'Test User',
  role: UserRole.USER,
  status: 'ACTIVE',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const mockTokens: AuthTokens = {
  accessToken: 'mock-access-token',
  refreshToken: 'mock-refresh-token',
};

describe('Auth Store', () => {
  beforeEach(() => {
    // Reset store to initial state
    useAuthStore.setState({
      user: null,
      tokens: null,
      isAuthenticated: false,
      isLoading: true,
    });
  });

  describe('login()', () => {
    it('sets user and tokens on login', () => {
      useAuthStore.getState().login(mockUser, mockTokens);

      const state = useAuthStore.getState();
      expect(state.user).toEqual(mockUser);
      expect(state.tokens).toEqual(mockTokens);
      expect(state.isAuthenticated).toBe(true);
      expect(state.isLoading).toBe(false);
    });
  });

  describe('logout()', () => {
    it('clears user and tokens on logout', () => {
      // First login
      useAuthStore.getState().login(mockUser, mockTokens);
      expect(useAuthStore.getState().isAuthenticated).toBe(true);

      // Then logout
      useAuthStore.getState().logout();

      const state = useAuthStore.getState();
      expect(state.user).toBeNull();
      expect(state.tokens).toBeNull();
      expect(state.isAuthenticated).toBe(false);
    });
  });

  describe('setUser()', () => {
    it('updates the user and marks authenticated', () => {
      useAuthStore.getState().setUser(mockUser);

      const state = useAuthStore.getState();
      expect(state.user).toEqual(mockUser);
      expect(state.isAuthenticated).toBe(true);
      expect(state.isLoading).toBe(false);
    });
  });

  describe('setLoading()', () => {
    it('updates loading state', () => {
      useAuthStore.getState().setLoading(false);
      expect(useAuthStore.getState().isLoading).toBe(false);

      useAuthStore.getState().setLoading(true);
      expect(useAuthStore.getState().isLoading).toBe(true);
    });
  });

  describe('initial state', () => {
    it('starts with no user and not authenticated', () => {
      const state = useAuthStore.getState();
      expect(state.user).toBeNull();
      expect(state.isAuthenticated).toBe(false);
      expect(state.tokens).toBeNull();
    });
  });
});
