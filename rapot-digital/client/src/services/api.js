import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:4000/api',
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
  timeout: 15000,
});

// Tambahkan token login secara otomatis untuk API yang membutuhkan autentikasi.
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('rapot_token');

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Sesi kedaluwarsa atau token tidak valid: bersihkan penyimpanan lalu kembali ke halaman login.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    const inactive = status === 403 && String(error.response?.data?.message || '').includes('dinonaktifkan');
    if ((status === 401 && !url.includes('/auth/login')) || inactive) {
      localStorage.removeItem('rapot_token');
      localStorage.removeItem('rapot_user');
      if (window.location.pathname !== '/login') {
        window.location.assign('/login');
      }
    }
    return Promise.reject(error);
  }
);

export default api;
