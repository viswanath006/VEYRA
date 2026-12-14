import { protectedApiClient } from './api';
import { isSupabaseConfigured, supabase } from './supabase';
import type { ApiResponse } from '../types';
import type { AssistantChatResponse } from '../types/assistant';
import type { GeneratedItinerary, TripBriefRequest } from '../types/itinerary';
import type {
  ApplyProposalResponse,
  AssistantProposalSummary,
} from '../types/proposals';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

export interface StreamCallbacks {
  onMessageStarted?: (data: { message_id: string }) => void;
  onTextDelta?: (delta: string) => void;
  onToolStarted?: (label: string) => void;
  onToolCompleted?: () => void;
  onProposalCreated?: (proposal: AssistantProposalSummary) => void;
  onMessageCompleted?: (response: AssistantChatResponse) => void;
  onError?: (message: string) => void;
}

export const assistantService = {
  async streamMessage(
    conversationId: string,
    payload: {
      content: string;
      activeItinerary?: GeneratedItinerary | null;
      tripBrief?: TripBriefRequest | null;
    },
    callbacks: StreamCallbacks,
    signal?: AbortSignal
  ): Promise<void> {
    let token = '';
    if (isSupabaseConfigured && supabase) {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      token = session?.access_token || '';
    }

    const response = await fetch(
      `${API_BASE_URL}/assistant/conversations/${encodeURIComponent(
        conversationId
      )}/messages/stream`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
        signal,
      }
    );

    if (!response.ok || !response.body) {
      let msg = `Unable to reach VEYRA AI (HTTP ${response.status}).`;
      try {
        const errJson = (await response.json()) as {
          message?: string;
          detail?: string;
        };
        msg = errJson.message || errJson.detail || msg;
      } catch {
        // Ignore parse error
      }
      callbacks.onError?.(msg);
      return;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const blocks = buffer.split('\n\n');
      buffer = blocks.pop() || '';

      for (const block of blocks) {
        const lines = block.split('\n');
        let eventType = 'message';
        let dataLine = '';

        for (const line of lines) {
          if (line.startsWith('event:')) {
            eventType = line.slice(6).trim();
          } else if (line.startsWith('data:')) {
            dataLine += line.slice(5).trim();
          }
        }

        if (!dataLine) continue;
        try {
          const parsed = JSON.parse(dataLine);
          if (eventType === 'message_started') {
            callbacks.onMessageStarted?.(parsed);
          } else if (eventType === 'assistant_text_delta') {
            callbacks.onTextDelta?.(parsed.delta || '');
          } else if (eventType === 'tool_started') {
            callbacks.onToolStarted?.(parsed.label || 'Checking travel data');
          } else if (eventType === 'tool_completed') {
            callbacks.onToolCompleted?.();
          } else if (eventType === 'proposal_created' && parsed.proposal) {
            callbacks.onProposalCreated?.(parsed.proposal);
          } else if (eventType === 'message_completed') {
            callbacks.onMessageCompleted?.(parsed);
          } else if (eventType === 'error') {
            callbacks.onError?.(parsed.message || 'Streaming error occurred.');
          }
        } catch {
          // Ignore malformed chunk
        }
      }
    }
  },

  async applyProposal(
    proposalId: string,
    activeItinerary: GeneratedItinerary,
    tripBrief: TripBriefRequest
  ): Promise<ApplyProposalResponse> {
    const resp = await protectedApiClient.post<ApiResponse<ApplyProposalResponse>>(
      `/assistant/proposals/${encodeURIComponent(proposalId)}/apply`,
      { activeItinerary, tripBrief }
    );
    return resp.data.data;
  },

  async discardProposal(proposalId: string): Promise<AssistantProposalSummary> {
    const resp = await protectedApiClient.post<
      ApiResponse<AssistantProposalSummary>
    >(`/assistant/proposals/${encodeURIComponent(proposalId)}/discard`);
    return resp.data.data;
  },
};
