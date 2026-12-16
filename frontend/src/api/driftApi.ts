import axiosClient from './axiosClient';
import { DriftMetric } from '../types';

export const driftApi = {
  getMetrics: async (feature?: string, timeoutMs?: number): Promise<DriftMetric[]> => {
    const params = feature ? { feature } : {};
    const res = await axiosClient.get<DriftMetric[]>('/drift/metrics', { params, timeout: timeoutMs });
    return res.data;
  },

  computeDrift: async (timeoutMs?: number): Promise<DriftMetric[]> => {
    const res = await axiosClient.post<DriftMetric[]>('/drift/compute', undefined, { timeout: timeoutMs });
    return res.data;
  },
};
