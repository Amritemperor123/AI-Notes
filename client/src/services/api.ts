import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const api = axios.create({
  baseURL: API_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

type AuthPayload = {
  name?: string;
  email: string;
  password: string;
};

type NotePayload = {
  title?: string;
  content?: string;
  tags?: string[];
  category?: string;
  is_archived?: number;
  [key: string]: unknown;
};

type NoteQueryParams = Record<string, string | number | boolean>;

type Identifier = string;

export const authService = {
  signup: (data: AuthPayload) => api.post('/auth/signup', data),
  login: (data: AuthPayload) => api.post('/auth/login', data),
};

export const noteService = {
  getNotes: (params?: NoteQueryParams) => api.get('/notes', { params }),
  createNote: (data: NotePayload) => api.post('/notes', data),
  updateNote: (id: Identifier, data: NotePayload) => api.patch(`/notes/${id}`, data),
  deleteNote: (id: Identifier) => api.patch(`/notes/${id}`, { is_archived: 1 }),
  generateAI: (id: Identifier) => api.post(`/notes/${id}/generate`),
  toggleShare: (id: Identifier) => api.post(`/notes/${id}/share`),
  getSharedNote: (shareId: Identifier) => api.get(`/shared/${shareId}`),
};

export const insightService = {
  getInsights: () => api.get('/insights'),
};

export default api;
