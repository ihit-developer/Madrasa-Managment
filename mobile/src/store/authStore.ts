import { create } from 'zustand';
import { api, setSessionExpiredHandler } from '@/services/api';
import { queryClient } from '@/services/queryClient';
import { AuthResponse, AuthUser } from '@/types/auth';
import { tokenStorage } from '@/utils/tokenStorage';

interface AuthState {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isInitializing: boolean;
  sessionExpired: boolean;
  login: (identifier: string, password: string) => Promise<AuthUser>;
  logout: () => Promise<void>;
  restoreSession: () => Promise<void>;
  clearSessionExpired: () => void;
  setUser: (user: AuthUser) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isInitializing: true,
  sessionExpired: false,

  login: async (identifier, password) => {
    queryClient.clear();
    const response = await api.post<AuthResponse>('/auth/login', { identifier, password });
    const { user, accessToken, refreshToken } = response.data;
    await tokenStorage.setTokens(accessToken, refreshToken);
    set({ user, isAuthenticated: true, sessionExpired: false });
    return user;
  },

  logout: async () => {
    try {
      const refreshToken = await tokenStorage.getRefreshToken();
      await api.post('/auth/logout', { refreshToken: refreshToken ?? undefined });
    } catch {
      // Clear local session even if backend logout fails
    } finally {
      queryClient.clear();
      await tokenStorage.clearTokens();
      set({ user: null, isAuthenticated: false, sessionExpired: false });
    }
  },

  restoreSession: async () => {
    try {
      const accessToken = await tokenStorage.getAccessToken();
      if (!accessToken) {
        set({ user: null, isAuthenticated: false, isInitializing: false });
        return;
      }
      const response = await api.get<{ success: boolean; data: { user: AuthUser } }>('/auth/me');
      set({ user: response.data.user, isAuthenticated: true, isInitializing: false });
    } catch {
      await tokenStorage.clearTokens();
      set({ user: null, isAuthenticated: false, isInitializing: false });
    }
  },

  clearSessionExpired: () => set({ sessionExpired: false }),
  setUser: (user) => set({ user }),
}));

setSessionExpiredHandler(() => {
  useAuthStore.setState({ user: null, isAuthenticated: false, sessionExpired: true });
});
