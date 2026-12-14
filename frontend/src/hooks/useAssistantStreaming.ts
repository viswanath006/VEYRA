import { useCallback, useRef, useState } from 'react';
import { assistantService } from '../services/assistantService';
import type { ChatUiMessage } from '../types/assistant';
import type { GeneratedItinerary, TripBriefRequest } from '../types/itinerary';
import type { AssistantProposalSummary } from '../types/proposals';

export function useAssistantStreaming() {
  const [streaming, setStreaming] = useState(false);
  const [toolStatus, setToolStatus] = useState<string | null>(null);
  const [streamError, setStreamError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const stopGenerating = useCallback(() => {
    abortRef.current?.abort();
    setStreaming(false);
    setToolStatus(null);
  }, []);

  const sendStream = useCallback(
    async (
      conversationId: string,
      content: string,
      activeItinerary: GeneratedItinerary | null,
      tripBrief: TripBriefRequest | null,
      setMessages: React.Dispatch<React.SetStateAction<ChatUiMessage[]>>
    ) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setStreaming(true);
      setToolStatus(null);
      setStreamError(null);

      const userMsgId = `local-user-${Date.now()}`;
      const tempAssistantId = `local-ai-${Date.now()}`;

      setMessages((prev) => [
        ...prev,
        { id: userMsgId, role: 'user', content },
        {
          id: tempAssistantId,
          role: 'assistant',
          content: '',
          isStreaming: true,
        },
      ]);

      try {
        await assistantService.streamMessage(
          conversationId,
          { content, activeItinerary, tripBrief },
          {
            onTextDelta: (delta) => {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === tempAssistantId
                    ? { ...m, content: m.content + delta }
                    : m
                )
              );
            },
            onToolStarted: (label) => setToolStatus(label),
            onToolCompleted: () => setToolStatus(null),
            onProposalCreated: (proposal: AssistantProposalSummary) => {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === tempAssistantId ? { ...m, proposal } : m
                )
              );
            },
            onMessageCompleted: (res) => {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === tempAssistantId
                    ? {
                        id: res.message_id,
                        role: 'assistant',
                        content: res.assistant_message,
                        sources: res.sources,
                        recommendations: res.recommendations,
                        proposal: res.proposal,
                        quickReplies: res.quick_replies,
                        isStreaming: false,
                      }
                    : m
                )
              );
            },
            onError: (msg) => {
              setStreamError(msg);
              setMessages((prev) =>
                prev.filter((m) => m.id !== tempAssistantId || m.content.trim().length > 0)
              );
            },
          },
          controller.signal
        );
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === tempAssistantId ? { ...m, isStreaming: false } : m
            )
          );
        } else {
          setStreamError(
            err instanceof Error ? err.message : 'Unable to send message.'
          );
        }
      } finally {
        setStreaming(false);
        setToolStatus(null);
      }
    },
    []
  );

  return {
    streaming,
    toolStatus,
    streamError,
    setStreamError,
    sendStream,
    stopGenerating,
  };
}
