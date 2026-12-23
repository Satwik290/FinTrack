import axios from 'axios';

const api = axios.create({
  // Use the environment variable if it exists, otherwise fallback to localhost for dev
  baseURL: process.env.NEXT_PUBLIC_API_URL 
    ? `${process.env.NEXT_PUBLIC_API_URL}/api` 
    : 'http://localhost:3001/api',
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('fintrack_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    // A wrong password is a 401 too; reloading there would wipe the error message.
    if (err.response?.status === 401 && err.config?.url !== '/auth/login' && typeof window !== 'undefined') {
      localStorage.removeItem('fintrack_token');
      window.location.href = '/auth';
    }
    return Promise.reject(err);
  }
);

export default api;