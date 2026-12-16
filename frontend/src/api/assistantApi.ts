import axiosClient from './axiosClient';

export type AssistantRole = 'user' | 'assistant';

export interface AssistantHistoryMessage {
  role: AssistantRole;
  content: string;
}

export interface AssistantTransactionContext {
  riskTier: string;
  fraudProbability: number;
  shapTopFeatures: Array<{ feature: string; value: number; contribution: number }>;
}

export interface AssistantChatContext {
  route: string;
  role: string;
  transaction?: AssistantTransactionContext;
}

export interface AssistantChatRequest {
  message: string;
  history: AssistantHistoryMessage[];
  context: AssistantChatContext;
}

export interface AssistantChatResponse {
  reply: string;
  source: 'llm' | 'fallback';
}

export const assistantApi = {
  chat: async (request: AssistantChatRequest): Promise<AssistantChatResponse> => {
    const response = await axiosClient.post<AssistantChatResponse>('/assistant/chat', request, { timeout: 240_000 });
    return response.data;
  },
};
