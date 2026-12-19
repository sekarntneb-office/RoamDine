import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL + '/api'
});

export const err = (e) =>
  e.response?.data?.message || e.message || 'Something went wrong';

export default api;