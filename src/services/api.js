import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001';

/**
 * Centralized Axios instance configured for JSON Server.
 */
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (!error.response) {
      error.message =
        'Cannot connect to API server (http://localhost:3001). Please run "npm run server".';
    }
    return Promise.reject(error);
  }
);

export { API_BASE_URL };
export default api;
