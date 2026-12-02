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

export const publicApi = {
  getCourses: () => api.get('/courses').then((r) => r.data),
  getSessions: () => api.get('/sessions').then((r) => r.data),
  getDatesheets: (params) => api.get('/datesheets', { params }).then((r) => r.data),
  getDatesheetById: (id) => api.get(`/datesheets/${id}`).then((r) => r.data),
  searchExaminations: (params) => api.get('/examinations/search', { params }).then((r) => r.data),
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
      .then((r) => r.data),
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
      .then((r) => r.data);
  },
  publishDatesheet: (id, status = 'published') =>
    api.post(`/admin/datesheets/${id}/publish`, { status }).then((r) => r.data),
  deleteDatesheet: (id) => api.delete(`/admin/datesheets/${id}`).then((r) => r.data),

  getCourses: () => api.get('/admin/courses').then((r) => r.data),
  createCourse: (payload) => api.post('/admin/courses', payload).then((r) => r.data),
  updateCourse: (id, payload) => api.put(`/admin/courses/${id}`, payload).then((r) => r.data),
  deleteCourse: (id) => api.delete(`/admin/courses/${id}`).then((r) => r.data),

  getSubjects: (params) => api.get('/admin/subjects', { params }).then((r) => r.data),
  createSubject: (payload) => api.post('/admin/subjects', payload).then((r) => r.data),
  updateSubject: (id, payload) => api.put(`/admin/subjects/${id}`, payload).then((r) => r.data),
  deleteSubject: (id) => api.delete(`/admin/subjects/${id}`).then((r) => r.data),

  getSessions: () => api.get('/admin/sessions').then((r) => r.data),
  createSession: (payload) => api.post('/admin/sessions', payload).then((r) => r.data),
  updateSession: (id, payload) => api.put(`/admin/sessions/${id}`, payload).then((r) => r.data),
  deleteSession: (id) => api.delete(`/admin/sessions/${id}`).then((r) => r.data)
};
