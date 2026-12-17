import axios from 'axios';

export interface HealthResponse {
  status: 'UP' | 'DOWN' | string;
  database?: string;
  mlService?: string;
}

export function getHealthUrl(): string {
  const apiBase = (import.meta.env.VITE_API_BASE_URL || '/api').trim();
  const rootBase = apiBase.replace(/\/api\/?$/i, '').replace(/\/+$/, '');
  if (!rootBase) return '/health';
  return `${rootBase}/health`;
}

export async function checkHealth(timeoutMs = 8000): Promise<HealthResponse> {
  const res = await axios.get<HealthResponse>(getHealthUrl(), {
    timeout: timeoutMs,
    headers: {
      Accept: 'application/json',
    },
  });
  return res.data;
}

export function isColdStartOrNetworkError(error: unknown): boolean {
  if (!axios.isAxiosError(error)) return false;
  if (error.code === 'ERR_CANCELED') return false;
  if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT' || error.code === 'ERR_NETWORK') return true;
  if (!error.response) return Boolean(error.request);
  return [502, 503, 504].includes(error.response.status);
}
