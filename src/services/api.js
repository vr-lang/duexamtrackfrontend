import axios from 'axios';

const DEFAULT_BACKEND_URL = 'https://duexamtrackbackend01.onrender.com';

const rawConfiguredUrl = (import.meta.env.VITE_API_URL || DEFAULT_BACKEND_URL)
  .trim()
  .replace(/\/+$/, '');

export const BACKEND_ORIGIN = rawConfiguredUrl.replace(/\/api$/i, '');
const API_BASE_URL = `${BACKEND_ORIGIN}/api`;

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000
});

api.interceptors.request.use((config) => {
  if (config.url && config.url.startsWith('/admin')) {
    const token = localStorage.getItem('du_admin_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (
      err.response?.status === 401 &&
      err.config?.url?.startsWith('/admin') &&
      !err.config?.url?.includes('/admin/login')
    ) {
      localStorage.removeItem('du_admin_token');
      if (window.location.pathname.startsWith('/admin') && window.location.pathname !== '/admin/login') {
        window.location.href = '/admin/login';
      }
    }
    return Promise.reject(err);
  }
);

const PUBLIC_CACHE_TTL_MS = 60 * 1000;
const MAX_CACHE_ENTRIES = 60;
const responseCache = new Map();
const inFlightRequests = new Map();

function buildCacheKey(url, params) {
  if (!params) return url;
  const entries = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .sort(([a], [b]) => a.localeCompare(b));
  if (entries.length === 0) return url;
  return `${url}?${entries.map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`).join('&')}`;
}

function cachedGet(url, { params, ttlMs = PUBLIC_CACHE_TTL_MS } = {}) {
  const key = buildCacheKey(url, params);
  const now = Date.now();
  const hit = responseCache.get(key);
  if (hit && hit.expiresAt > now) {
    return Promise.resolve(hit.data);
  }

  const existingFlight = inFlightRequests.get(key);
  if (existingFlight) {
    return existingFlight;
  }

  const reqPromise = api
    .get(url, { params })
    .then((res) => {
      if (responseCache.size >= MAX_CACHE_ENTRIES) {
        const oldestKey = responseCache.keys().next().value;
        responseCache.delete(oldestKey);
      }
      responseCache.set(key, { data: res.data, expiresAt: Date.now() + ttlMs });
      return res.data;
    })
    .finally(() => {
      inFlightRequests.delete(key);
    });

  inFlightRequests.set(key, reqPromise);
  return reqPromise;
}

export function clearPublicApiCache() {
  responseCache.clear();
}

export const publicApi = {
  getCourses: () => cachedGet('/courses', { ttlMs: 120 * 1000 }),
  getSessions: () => cachedGet('/sessions', { ttlMs: 120 * 1000 }),
  getDatesheets: (params) => cachedGet('/datesheets', { params, ttlMs: 45 * 1000 }),
  getDatesheetById: (id) => cachedGet(`/datesheets/${id}`, { ttlMs: 60 * 1000 }),
  searchExaminations: (params) => cachedGet('/examinations/search', { params, ttlMs: 45 * 1000 }),
  uploadAdmitCard: (formData, onUploadProgress) =>
    api
      .post('/admit-card/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 180000,
        maxBodyLength: Infinity,
        maxContentLength: Infinity,
        onUploadProgress
      })
      .then((r) => r.data),
  extractAdmitCard: (payload) => api.post('/admit-card/extract', payload).then((r) => r.data),
  matchAdmitCard: (payload) => api.post('/admit-card/match', payload).then((r) => r.data),
  generateTimetablePdf: (payload) =>
    api.post('/timetable/generate', payload, { responseType: 'blob' }).then((r) => r.data)
};

export const adminApi = {
  login: (credentials) => api.post('/admin/login', credentials).then((r) => r.data),
  getProfile: () => api.get('/admin/me').then((r) => r.data),
  getDashboard: () => api.get('/admin/dashboard').then((r) => r.data),

  extractDatesheetPdf: (formData, onUploadProgress) =>
    api
      .post('/admin/datesheets/extract', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 240000,
        maxBodyLength: Infinity,
        maxContentLength: Infinity,
        onUploadProgress
      })
      .then((r) => r.data),
  createDatesheet: (payload) =>
    api
      .post('/admin/datesheets', payload, {
        timeout: 240000,
        maxBodyLength: Infinity,
        maxContentLength: Infinity
      })
      .then((r) => {
        clearPublicApiCache();
        return r.data;
      }),
  getDatesheets: (params) => api.get('/admin/datesheets', { params }).then((r) => r.data),
  getDatesheetById: (id) => api.get(`/admin/datesheets/${id}`).then((r) => r.data),
  updateDatesheet: (id, payload) => {
    const isFormData = payload instanceof FormData;
    return api
      .put(`/admin/datesheets/${id}`, payload, {
        headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : undefined,
        timeout: 240000,
        maxBodyLength: Infinity,
        maxContentLength: Infinity
      })
      .then((r) => {
        clearPublicApiCache();
        return r.data;
      });
  },
  publishDatesheet: (id, status = 'published') =>
    api.post(`/admin/datesheets/${id}/publish`, { status }).then((r) => {
      clearPublicApiCache();
      return r.data;
    }),
  deleteDatesheet: (id) =>
    api.delete(`/admin/datesheets/${id}`).then((r) => {
      clearPublicApiCache();
      return r.data;
    }),

  getCourses: () => api.get('/admin/courses').then((r) => r.data),
  createCourse: (payload) =>
    api.post('/admin/courses', payload).then((r) => {
      clearPublicApiCache();
      return r.data;
    }),
  updateCourse: (id, payload) =>
    api.put(`/admin/courses/${id}`, payload).then((r) => {
      clearPublicApiCache();
      return r.data;
    }),
  deleteCourse: (id) =>
    api.delete(`/admin/courses/${id}`).then((r) => {
      clearPublicApiCache();
      return r.data;
    }),

  getSubjects: (params) => api.get('/admin/subjects', { params }).then((r) => r.data),
  createSubject: (payload) =>
    api.post('/admin/subjects', payload).then((r) => {
      clearPublicApiCache();
      return r.data;
    }),
  updateSubject: (id, payload) =>
    api.put(`/admin/subjects/${id}`, payload).then((r) => {
      clearPublicApiCache();
      return r.data;
    }),
  deleteSubject: (id) =>
    api.delete(`/admin/subjects/${id}`).then((r) => {
      clearPublicApiCache();
      return r.data;
    }),

  getSessions: () => api.get('/admin/sessions').then((r) => r.data),
  createSession: (payload) =>
    api.post('/admin/sessions', payload).then((r) => {
      clearPublicApiCache();
      return r.data;
    }),
  updateSession: (id, payload) =>
    api.put(`/admin/sessions/${id}`, payload).then((r) => {
      clearPublicApiCache();
      return r.data;
    }),
  deleteSession: (id) =>
    api.delete(`/admin/sessions/${id}`).then((r) => {
      clearPublicApiCache();
      return r.data;
    })
};
