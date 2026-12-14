export interface ConversationRecord {
  id: string;
  user_id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface AssistantMessageRecord {
  id: string;
  conversation_id: string;
  role: 'user' | 'assistant';
  content: string;
  message_status: 'completed' | 'error' | 'cancelled';
  metadata: Record<string, unknown>;
  created_at: string;
}
