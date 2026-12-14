import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { conversationService } from '../services/conversationService';
import type { ChatUiMessage } from '../types/assistant';
import type { ConversationRecord } from '../types/conversation';
import type { AssistantProposalSummary } from '../types/proposals';

export function useConversation(initialTitle = 'New Travel Conversation') {
  const [conversations, setConversations] = useState<ConversationRecord[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<
    string | null
  >(null);
  const [messages, setMessages] = useState<ChatUiMessage[]>([]);
  const [loadingConversations, setLoadingConversations] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);

  const loadConversations = useCallback(async () => {
    setLoadingConversations(true);
    try {
      const list = await conversationService.listConversations();
      setConversations(list);
      if (!activeConversationId && list.length > 0) {
        setActiveConversationId(list[0].id);
      }
    } catch {
      // Handled silently if backend/DB not yet configured
    } finally {
      setLoadingConversations(false);
    }
  }, [activeConversationId]);

  useEffect(() => {
    loadConversations();
  }, []);

  const loadMessages = useCallback(async (conversationId: string) => {
    setLoadingMessages(true);
    try {
      const rows = await conversationService.listMessages(conversationId);
      const mapped: ChatUiMessage[] = rows.map((r) => {
        const meta = (r.metadata || {}) as Record<string, unknown>;
        return {
          id: r.id,
          role: r.role,
          content: r.content,
          sources: Array.isArray(meta.sources) ? meta.sources : undefined,
          recommendations: Array.isArray(meta.recommendations)
            ? meta.recommendations
            : undefined,
          proposal:
            (meta.proposal as AssistantProposalSummary | null | undefined) ||
            null,
          quickReplies: Array.isArray(meta.quick_replies)
            ? (meta.quick_replies as string[])
            : undefined,
        };
      });
      setMessages(mapped);
    } catch {
      setMessages([]);
    } finally {
      setLoadingMessages(false);
    }
  }, []);

  useEffect(() => {
    if (activeConversationId) {
      loadMessages(activeConversationId);
    } else {
      setMessages([]);
    }
  }, [activeConversationId, loadMessages]);

  const startNewConversation = useCallback(
    async (title = initialTitle): Promise<string | null> => {
      try {
        const created = await conversationService.createConversation(title);
        setConversations((prev) => [created, ...prev]);
        setActiveConversationId(created.id);
        setMessages([]);
        return created.id;
      } catch (err) {
        toast.error(
          err instanceof Error
            ? err.message
            : 'Unable to start conversation.'
        );
        return null;
      }
    },
    [initialTitle]
  );

  const removeConversation = useCallback(
    async (conversationId: string) => {
      try {
        await conversationService.deleteConversation(conversationId);
        setConversations((prev) => prev.filter((c) => c.id !== conversationId));
        if (activeConversationId === conversationId) {
          setActiveConversationId(null);
          setMessages([]);
        }
        toast.success('Conversation deleted.');
      } catch {
        toast.error('Unable to delete conversation.');
      }
    },
    [activeConversationId]
  );

  return {
    conversations,
    activeConversationId,
    setActiveConversationId,
    messages,
    setMessages,
    loadingConversations,
    loadingMessages,
    startNewConversation,
    removeConversation,
    reloadConversations: loadConversations,
  };
}
