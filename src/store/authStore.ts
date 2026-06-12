import { create } from 'zustand';
import type { User, LoginRequest } from '../../shared/types';
import { authApi, setToken, removeToken, getToken } from '../lib/api';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (credentials: LoginRequest) => Promise<boolean>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<boolean>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,
  error: null,

  login: async (credentials: LoginRequest) => {
    try {
      set({ isLoading: true, error: null });
      const response = await authApi.login(credentials);
      
      if (response.success && response.data) {
        setToken(response.data.token);
        set({ 
          user: response.data.user, 
          isAuthenticated: true, 
          isLoading: false 
        });
        return true;
      } else {
        set({ 
          error: response.error || '登录失败', 
          isLoading: false 
        });
        return false;
      }
    } catch (err: any) {
      set({ 
        error: err.message || '登录失败，请稍后重试', 
        isLoading: false 
      });
      return false;
    }
  },

  logout: async () => {
    try {
      await authApi.logout();
    } finally {
      removeToken();
      set({ 
        user: null, 
        isAuthenticated: false, 
        isLoading: false,
        error: null 
      });
    }
  },

  checkAuth: async () => {
    const token = getToken();
    if (!token) {
      set({ isLoading: false, isAuthenticated: false, user: null });
      return false;
    }

    try {
      set({ isLoading: true });
      const response = await authApi.getCurrentUser();
      
      if (response.success && response.data) {
        set({ 
          user: response.data, 
          isAuthenticated: true, 
          isLoading: false 
        });
        return true;
      } else {
        removeToken();
        set({ 
          isLoading: false, 
          isAuthenticated: false, 
          user: null 
        });
        return false;
      }
    } catch (err) {
      removeToken();
      set({ 
        isLoading: false, 
        isAuthenticated: false, 
        user: null 
      });
      return false;
    }
  },

  clearError: () => {
    set({ error: null });
  },
}));
