import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

type RetryableRequest = {
  _retry?: boolean;
  headers?: Record<string, any>;
  url?: string;
} & Record<string, any>;

let isRefreshingToken = false;
let refreshSubscribers: Array<(token: string | null) => void> = [];

const subscribeTokenRefresh = (callback: (token: string | null) => void) => {
  refreshSubscribers.push(callback);
};

const notifyTokenRefreshed = (token: string | null) => {
  refreshSubscribers.forEach((callback) => callback(token));
  refreshSubscribers = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = (error?.config || {}) as RetryableRequest;
    const status = error?.response?.status;
    const requestUrl = String(originalRequest.url || '');
    const isAuthEndpoint =
      requestUrl.includes('/auth/login/') ||
      requestUrl.includes('/auth/register/') ||
      requestUrl.includes('/auth/refresh/') ||
      requestUrl.includes('/auth/send-otp/');

    if (status !== 401 || originalRequest._retry || isAuthEndpoint) {
      return Promise.reject(error);
    }

    const refreshToken = localStorage.getItem('refresh_token');
    if (!refreshToken) {
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      localStorage.removeItem('user');
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    if (isRefreshingToken) {
      return new Promise((resolve, reject) => {
        subscribeTokenRefresh((token) => {
          if (!token) {
            reject(error);
            return;
          }
          originalRequest.headers = originalRequest.headers || {};
          originalRequest.headers.Authorization = `Bearer ${token}`;
          resolve(api(originalRequest));
        });
      });
    }

    isRefreshingToken = true;

    try {
      const refreshResponse = await axios.post(`${API_URL}/auth/refresh/`, { refresh: refreshToken });
      const newAccess = refreshResponse.data?.access;
      const newRefresh = refreshResponse.data?.refresh || refreshToken;
      if (!newAccess) {
        throw new Error('Missing access token in refresh response.');
      }

      localStorage.setItem('access_token', newAccess);
      localStorage.setItem('refresh_token', newRefresh);
      notifyTokenRefreshed(newAccess);

      originalRequest.headers = originalRequest.headers || {};
      originalRequest.headers.Authorization = `Bearer ${newAccess}`;
      return api(originalRequest);
    } catch (refreshError) {
      notifyTokenRefreshed(null);
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      localStorage.removeItem('user');
      if (window.location.pathname !== '/login') {
        window.location.assign('/login');
      }
      return Promise.reject(refreshError);
    } finally {
      isRefreshingToken = false;
    }
  }
);

export const authAPI = {
  login: (data: { email: string; password: string }) =>
    api.post('/auth/login/', data),
  updateProfile: (data: any) => api.patch('/auth/users/update_profile/', data),
  changePassword: (data: { old_password: string; new_password: string; new_password2: string }) =>
    api.post('/auth/users/change_password/', data),
  sendRegistrationOtp: (email: string) => api.post('/auth/send-otp/', { email }),
  register: (data: any) => api.post('/auth/register/', data),
  refreshToken: (refresh: string) =>
    api.post('/auth/refresh/', { refresh }),
  me: () => api.get('/auth/users/me/'),
};

export const courseAPI = {
  list: (params?: Record<string, any>) => api.get('/courses/', { params }),
  get: (id: number) => api.get(`/courses/${id}/`),
  enroll: (id: number) => api.post(`/courses/${id}/enroll/`),
  rate: (id: number, rating: number) => api.post(`/courses/${id}/rate/`, { rating }),
  create: (data: any) =>
    api.post('/courses/', data, data instanceof FormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined),
  update: (id: number, data: any) =>
    api.patch(`/courses/${id}/`, data, data instanceof FormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined),
  remove: (id: number) => api.delete(`/courses/${id}/`),
  createModule: (data: any) => api.post('/modules/', data),
  updateModule: (id: number, data: any) => api.patch(`/modules/${id}/`, data),
  deleteModule: (id: number) => api.delete(`/modules/${id}/`),
  reorderModules: (items: Array<{ id: number; order: number }>) => api.post('/modules/reorder/', { items }),
  createChapter: (data: any) =>
    api.post('/chapters/', data, data instanceof FormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined),
  updateChapter: (id: number, data: any) =>
    api.patch(`/chapters/${id}/`, data, data instanceof FormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined),
  deleteChapter: (id: number) => api.delete(`/chapters/${id}/`),
  reorderChapters: (items: Array<{ id: number; order: number }>) => api.post('/chapters/reorder/', { items }),
  completeChapter: (id: number) => api.post(`/chapters/${id}/complete/`),
  updateChapterProgress: (id: number, data: { last_position_seconds: number }) =>
    api.post(`/chapters/${id}/progress/`, data),
  generateQuizFromTranscript: (data: { transcript: string; count?: number }) =>
    api.post('/chapters/generate-quiz/', data),
};

export const categoryAPI = {
  list: (params?: Record<string, any>) => api.get('/categories/', { params }),
};

export const announcementAPI = {
  list: () => api.get('/announcements/'),
  get: (id: number) => api.get(`/announcements/${id}/`),
};

export const analyticsAPI = {
  getInstructorAnalytics: () => api.get('/analytics/instructor/'),
  getCourseAnalytics: (courseId: number) => api.get(`/analytics/course/${courseId}/`),
  getStudentDashboard: () => api.get('/analytics/dashboard/student/'),
  getInstructorDashboard: () => api.get('/analytics/dashboard/instructor/'),
};

export default api;
