import axios from 'axios';

// Axios instance pointing to the Express backend
const api = axios.create({
  baseURL: 'http://localhost:5000/api'
});

// Automatically attach JWT token from localStorage to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;

