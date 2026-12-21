import axios from 'axios';

const api = axios.create({
  baseURL: 'https://roamdine.onrender.com/api'
  // baseURL: 'http://localhost:5000/api'
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const err = (e) =>
  e.response?.data?.message || e.message || 'Something went wrong';

export default api;