import axiosClient from './axiosClient';
import { DashboardSummary } from '../types';

export const dashboardApi = {
  getSummary: async (timeoutMs?: number): Promise<DashboardSummary> => {
    const res = await axiosClient.get<DashboardSummary>('/dashboard/summary', { timeout: timeoutMs });
    return res.data;
  },
};
