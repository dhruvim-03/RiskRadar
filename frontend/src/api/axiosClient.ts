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

function storedJwtHasExpired(): boolean {
  const token = localStorage.getItem('token');
  if (!token) return false;

  try {
    const payload = token.split('.')[1];
    if (!payload) return false;
    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
    const decoded = atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '='));
    const claims = JSON.parse(decoded) as { exp?: unknown };
    return typeof claims.exp === 'number' && claims.exp * 1000 <= Date.now();
  } catch {
    return false;
  }
}

function redirectToLoginForExpiredSession(): void {
  const message = 'Your session expired. Please log in again.';
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  try {
    sessionStorage.setItem(AUTH_NOTICE_STORAGE_KEY, message);
  } catch {
    // Login also reads the redirect reason if session storage is unavailable.
  }
  apiEvents.emit('unauthorized', { message });
  window.location.assign('/login?reason=session-expired');
}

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

// Response interceptor: Global auth and network handling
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
      const hasStoredSession = Boolean(localStorage.getItem('token'));
      if (!isAuthPage || hasStoredSession) {
        redirectToLoginForExpiredSession();
      }
      return Promise.reject(error);
    }

    if (status === 403) {
      if (storedJwtHasExpired()) {
        redirectToLoginForExpiredSession();
        return Promise.reject(error);
      }

      const message = "You don't have access";
      if (error?.response) {
        const data = error.response.data;
        error.response.data = data && typeof data === 'object'
          ? { ...data, message }
          : { message };
      }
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
