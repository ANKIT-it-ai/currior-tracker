import axios from 'axios';

// Axios instance pointing to the Express backend (same-origin /api on Vercel, localhost:5000 locally)
const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ||
    (import.meta.env.PROD ? '/api' : 'http://localhost:5000/api')
});

// Automatically attach JWT token from sessionStorage (per-tab) to every request
api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;

