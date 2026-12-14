import { protectedApiClient } from './api';
import type { ApiResponse } from '../types';
import type {
  AssistantMessageRecord,
  ConversationRecord,
} from '../types/conversation';

export const conversationService = {
  async createConversation(title = 'New Travel Conversation'): Promise<ConversationRecord> {
    const resp = await protectedApiClient.post<ApiResponse<ConversationRecord>>(
      '/assistant/conversations',
      { title }
    );
    return resp.data.data;
  },

  async listConversations(): Promise<ConversationRecord[]> {
    const resp = await protectedApiClient.get<ApiResponse<ConversationRecord[]>>(
      '/assistant/conversations'
    );
    return resp.data.data || [];
  },

  async listMessages(conversationId: string): Promise<AssistantMessageRecord[]> {
    const resp = await protectedApiClient.get<ApiResponse<AssistantMessageRecord[]>>(
      `/assistant/conversations/${encodeURIComponent(conversationId)}/messages`
    );
    return resp.data.data || [];
  },

  async deleteConversation(conversationId: string): Promise<void> {
    await protectedApiClient.delete(
      `/assistant/conversations/${encodeURIComponent(conversationId)}`
    );
  },
};
