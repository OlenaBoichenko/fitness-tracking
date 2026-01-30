import axios from 'axios';
import type { AxiosError, InternalAxiosRequestConfig } from 'axios';

// Re-export types
export type {
  User,
  Workout,
  WorkoutExercise,
  Exercise,
  ExerciseSet,
  BodyMetric,
  Goal,
  Food,
  MealEntry,
  MealDay,
  DashboardData,
} from './types';

import type {
  User,
  Workout,
  Exercise,
  BodyMetric,
  Goal,
  Food,
  MealEntry,
  MealDay,
  DashboardData,
} from './types';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for token refresh
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      const refreshToken = localStorage.getItem('refreshToken');
      if (refreshToken) {
        try {
          const response = await axios.post(`${API_URL}/auth/refresh`, {
            refreshToken,
          });

          const { accessToken, refreshToken: newRefreshToken } = response.data;
          localStorage.setItem('accessToken', accessToken);
          localStorage.setItem('refreshToken', newRefreshToken);

          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          return api(originalRequest);
        } catch {
          // Refresh failed, logout
          localStorage.removeItem('accessToken');
          localStorage.removeItem('refreshToken');
          window.location.href = '/login';
        }
      }
    }

    return Promise.reject(error);
  }
);

// API functions
export const authApi = {
  register: (data: { email: string; password: string; name: string }) =>
    api.post('/auth/register', data),
  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data),
  refresh: (refreshToken: string) =>
    api.post('/auth/refresh', { refreshToken }),
  logout: (refreshToken?: string) =>
    api.post('/auth/logout', { refreshToken }),
  changePassword: (data: { currentPassword: string; newPassword: string }) =>
    api.post('/auth/change-password', data),
};

export const userApi = {
  getProfile: () => api.get<User>('/user/profile'),
  updateProfile: (data: Partial<User>) => api.put<User>('/user/profile', data),
  exportData: (format: 'json' | 'csv' = 'json') =>
    api.get(`/user/export?format=${format}`, { responseType: 'blob' }),
  deleteAccount: (password: string) =>
    api.delete('/user/account', { data: { password } }),
};

export const workoutApi = {
  list: (params?: { page?: number; limit?: number; type?: string; startDate?: string; endDate?: string }) =>
    api.get<{ workouts: Workout[]; pagination: { page: number; limit: number; total: number; pages: number } }>('/workouts', { params }),
  get: (id: string) => api.get<Workout>(`/workouts/${id}`),
  create: (data: Record<string, unknown>) => api.post<Workout>('/workouts', data),
  update: (id: string, data: Record<string, unknown>) => api.put<Workout>(`/workouts/${id}`, data),
  delete: (id: string) => api.delete(`/workouts/${id}`),
  copy: (id: string, dateTime?: string) =>
    api.post<Workout>(`/workouts/${id}/copy`, { dateTime }),
  getTemplates: () => api.get<Workout[]>('/workouts/templates/list'),
  applyTemplate: (id: string, dateTime?: string) =>
    api.post<Workout>(`/workouts/templates/${id}/apply`, { dateTime }),
};

export const exerciseApi = {
  list: (params?: { search?: string; category?: string; muscleGroup?: string }) =>
    api.get<Exercise[]>('/exercises', { params }),
  get: (id: string) => api.get<Exercise>(`/exercises/${id}`),
  create: (data: Record<string, unknown>) => api.post<Exercise>('/exercises', data),
  update: (id: string, data: Record<string, unknown>) => api.put<Exercise>(`/exercises/${id}`, data),
  delete: (id: string) => api.delete(`/exercises/${id}`),
  getHistory: (id: string, params?: { startDate?: string; endDate?: string }) =>
    api.get(`/exercises/${id}/history`, { params }),
};

export const progressApi = {
  getMetrics: (params?: { startDate?: string; endDate?: string; type?: string }) =>
    api.get<BodyMetric[]>('/progress/metrics', { params }),
  addMetric: (data: Record<string, unknown>) => api.post<BodyMetric>('/progress/metrics', data),
  updateMetric: (id: string, data: Record<string, unknown>) => api.put<BodyMetric>(`/progress/metrics/${id}`, data),
  deleteMetric: (id: string) => api.delete(`/progress/metrics/${id}`),
  getCharts: (params?: { period?: string; metric?: string }) =>
    api.get('/progress/charts', { params }),
  getSummary: () => api.get('/progress/summary'),
};

export const nutritionApi = {
  getDay: (date: string) => api.get<MealDay>(`/nutrition/days/${date}`),
  getSummary: (params?: { startDate?: string; endDate?: string }) =>
    api.get('/nutrition/summary', { params }),
  addEntry: (data: Record<string, unknown>) => api.post<MealEntry>('/nutrition/entries', data),
  updateEntry: (id: string, data: Record<string, unknown>) => api.put<MealEntry>(`/nutrition/entries/${id}`, data),
  deleteEntry: (id: string) => api.delete(`/nutrition/entries/${id}`),
  listFoods: (params?: { search?: string }) => api.get<Food[]>('/nutrition/foods', { params }),
  createFood: (data: Record<string, unknown>) => api.post<Food>('/nutrition/foods', data),
  updateFood: (id: string, data: Record<string, unknown>) => api.put<Food>(`/nutrition/foods/${id}`, data),
  deleteFood: (id: string) => api.delete(`/nutrition/foods/${id}`),
};

export const goalApi = {
  list: (params?: { status?: string; type?: string }) =>
    api.get<Goal[]>('/goals', { params }),
  get: (id: string) => api.get<Goal>(`/goals/${id}`),
  create: (data: Record<string, unknown>) => api.post<Goal>('/goals', data),
  update: (id: string, data: Record<string, unknown>) => api.put<Goal>(`/goals/${id}`, data),
  updateProgress: (id: string, currentValue: number) =>
    api.patch<Goal>(`/goals/${id}/progress`, { currentValue }),
  delete: (id: string) => api.delete(`/goals/${id}`),
  recalculate: () => api.post('/goals/recalculate'),
};

export const dashboardApi = {
  get: () => api.get<DashboardData>('/dashboard'),
  getRecommendations: () => api.get('/dashboard/recommendations'),
};

export const integrationApi = {
  list: () => api.get('/integrations'),
  getProviders: () => api.get('/integrations/providers'),
  connect: (provider: string, data?: Record<string, unknown>) =>
    api.post(`/integrations/${provider}/connect`, data),
  disconnect: (provider: string) => api.delete(`/integrations/${provider}`),
  sync: (provider: string, params?: { startDate?: string; endDate?: string }) =>
    api.post(`/integrations/${provider}/sync`, params),
  getLogs: (provider: string) => api.get(`/integrations/${provider}/logs`),
};
