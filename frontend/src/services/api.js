// frontend/src/services/api.js
import axios from 'axios';

const API = axios.create({
  baseURL: 'http://localhost:8000/api',
  timeout: 30000,
});

// Intercepteur pour ajouter le token
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Intercepteur pour gérer les erreurs
API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// ============================================
// API Auth
// ============================================

export const register = (data) => API.post('/users/register/', data);
export const login = (data) => API.post('/users/login/', data);
export const logout = (refresh) => API.post('/users/logout/', { refresh });
export const getMe = () => API.get('/users/me/');
export const getQuota = () => API.get('/users/quota/');

// ============================================
// API Files
// ============================================

export const uploadFile = (file) => {
  const formData = new FormData();
  formData.append('file', file);
  return API.post('/files/upload/', formData);
};

export const listFiles = () => API.get('/files/list/');
export const downloadFile = (fileId) => API.get(`/files/download/${fileId}/`, { responseType: 'blob' });
export const deleteFile = (fileId) => API.delete(`/files/delete/${fileId}/`);

// ============================================
// ✅ NOUVEAU : API Partage (RSA)
// ============================================

// Partager un fichier avec un autre utilisateur
export const shareFile = (fileId, data) => API.post(`/files/${fileId}/share/`, data);

// Liste des fichiers partagés avec moi
export const listSharedFiles = () => API.get('/files/shared/');

// Télécharger un fichier partagé
export const downloadSharedFile = (shareId) => API.get(`/files/shared/${shareId}/download/`, { responseType: 'blob' });

// Révoquer un partage (si tu es le propriétaire)
export const unshareFile = (shareId) => API.delete(`/files/shared/${shareId}/`);

export default API;