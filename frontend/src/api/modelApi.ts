import axiosClient from './axiosClient';
import { ModelVersion, RetrainResponse } from '../types';

export const modelApi = {
  getVersions: async (timeoutMs?: number): Promise<ModelVersion[]> => {
    const res = await axiosClient.get<ModelVersion[]>('/model/versions', { timeout: timeoutMs });
    return res.data;
  },

  registerVersion: async (data: { version: string; prAuc: number; precision: number; recall: number; artifactPath: string; activate: boolean }, timeoutMs?: number): Promise<ModelVersion> => {
    const res = await axiosClient.post<ModelVersion>('/model/versions/register', data, { timeout: timeoutMs });
    return res.data;
  },

  triggerRetrain: async (timeoutMs?: number): Promise<RetrainResponse> => {
    const res = await axiosClient.post<RetrainResponse>('/model/retrain', undefined, { timeout: timeoutMs });
    return res.data;
  },

  getJobStatus: async (jobId: string, timeoutMs?: number): Promise<{ status: string; error?: string }> => {
    const res = await axiosClient.get(`/model/jobs/${jobId}`, { timeout: timeoutMs });
    return res.data;
  },
};
