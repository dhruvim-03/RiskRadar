import axios from 'axios';
import { apiEvents, AUTH_NOTICE_STORAGE_KEY } from '../lib/apiEvents';
import { isColdStartOrNetworkError } from './healthApi';

const baseURL = import.meta.env.VITE_API_BASE_URL || '/api';
const configuredTimeout = Number(import.meta.env.VITE_API_TIMEOUT_MS);
const timeout = Number.isFinite(configuredTimeout) && configuredTimeout > 0 ? configuredTimeout : 15000;

const axiosClient = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
  timeout,
});

// Request interceptor: Attach JWT bearer token
axiosClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: Global 401, 403, and cold-start/network handling
axiosClient.interceptors.response.use(
  (response) => {
    apiEvents.emit('awake', undefined);
    return response;
  },
  (error) => {
    const status: number | undefined = error?.response?.status;
    const requestUrl: string | undefined = error?.config?.url;
    const currentPath = window.location.pathname;
    const isAuthPage = currentPath === '/login' || currentPath === '/register';

    if (status === 401) {
      if (!isAuthPage) {
        const message = 'Your session has expired. Please sign in again.';
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        try {
          sessionStorage.setItem(AUTH_NOTICE_STORAGE_KEY, message);
        } catch {
          // Ignore storage access errors
        }
        apiEvents.emit('unauthorized', { message });
        window.location.assign('/login?reason=session-expired');
      }
      return Promise.reject(error);
    }

    if (status === 403) {
      const message =
        error?.response?.data?.message ||
        'You do not have permission to access this resource or perform this action.';
      apiEvents.emit('forbidden', { message, url: requestUrl });
      return Promise.reject(error);
    }

    if (isColdStartOrNetworkError(error)) {
      apiEvents.emit('waking', {
        url: requestUrl,
        message: 'Server is waking up on free-tier hosting. This can take up to 2–3 minutes.',
      });
    }

    return Promise.reject(error);
  }
);

export default axiosClient;
