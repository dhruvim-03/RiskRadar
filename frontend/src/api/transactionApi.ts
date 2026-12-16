import axiosClient from './axiosClient';
import { Transaction, TransactionPageResponse, ShapFeature } from '../types';

export interface TransactionFilterParams {
  riskTier?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
  page?: number;
  size?: number;
}

export const transactionApi = {
  getTransactions: async (params: TransactionFilterParams = {}, timeoutMs?: number): Promise<TransactionPageResponse> => {
    const res = await axiosClient.get<TransactionPageResponse>('/transactions', { params, timeout: timeoutMs });
    return res.data;
  },

  getTransactionDetail: async (id: number, timeoutMs?: number): Promise<Transaction> => {
    const res = await axiosClient.get<Transaction>(`/transactions/${id}`, { timeout: timeoutMs });
    return res.data;
  },

  getTransactionExplanation: async (id: number, timeoutMs?: number): Promise<{ shapTopFeatures: ShapFeature[] }> => {
    const res = await axiosClient.get<{ shapTopFeatures: ShapFeature[] }>(`/transactions/${id}/explanation`, { timeout: timeoutMs });
    return res.data;
  },

  submitTransaction: async (data: Partial<Transaction>, timeoutMs?: number): Promise<Transaction> => {
    const res = await axiosClient.post<Transaction>('/transactions', data, { timeout: timeoutMs });
    return res.data;
  },

  updateFeedback: async (id: number, isConfirmedFraud: boolean, timeoutMs?: number): Promise<any> => {
    const res = await axiosClient.patch(`/transactions/${id}/feedback`, { isConfirmedFraud }, { timeout: timeoutMs });
    return res.data;
  },
};
