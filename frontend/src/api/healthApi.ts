import axios from 'axios';

export interface HealthResponse {
  status: 'UP' | 'DOWN' | string;
  database?: string;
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
  if (!error.response) return true;
  if (error.code === 'ECONNABORTED' || error.code === 'ERR_NETWORK') return true;
  const status = error.response.status;
  return status === 502 || status === 503 || status === 504;
}
