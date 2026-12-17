import { create } from 'zustand';
import api from '../api/axios';

const storedToken = localStorage.getItem('token');
const storedUser = localStorage.getItem('user');

const useAuthStore = create((set) => ({
  user: storedToken && storedUser ? JSON.parse(storedUser) : null,
  token: storedToken,
  loading: false,

  login: async (credentials) => {
    set({ loading: true });
    try {
      const response = await api.post('/auth/login', credentials);
      const { user, token } = response.data;
      localStorage.setItem('user', JSON.stringify(user));
      localStorage.setItem('token', token);
      set({ user, token, loading: false });
      return { success: true };
    } catch (error) {
      set({ loading: false });
      return { 
        success: false, 
        message: error.response?.data?.message || 'Login failed' 
      };
    }
  },

  logout: async () => {
    try {
      await api.post('/auth/logout');
    } catch (error) {
      console.error('Logout error', error);
    } finally {
      localStorage.removeItem('user');
      localStorage.removeItem('token');
      set({ user: null, token: null });
    }
  },

  checkAuth: async () => {
    if (!localStorage.getItem('token')) {
      localStorage.removeItem('user');
      set({ user: null, token: null });
      return;
    }
    try {
      const response = await api.get('/auth/me');
      if (response.data?.id && response.data?.role) {
        localStorage.setItem('user', JSON.stringify(response.data));
        set({ user: response.data });
      }
    } catch (error) {
      if (error.response?.status === 401 || error.response?.status === 403) {
        localStorage.removeItem('user');
        localStorage.removeItem('token');
        set({ user: null, token: null });
      }
    }
  }
}));

export default useAuthStore;
