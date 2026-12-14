import { useCallback, useState } from 'react';
import toast from 'react-hot-toast';
import { assistantService } from '../services/assistantService';
import type { GeneratedItinerary, TripBriefRequest } from '../types/itinerary';
import { useAssistantStreaming } from './useAssistantStreaming';
import { useConversation } from './useConversation';

export function useAssistant(
  activeItinerary: GeneratedItinerary | null,
  tripBrief: TripBriefRequest | null,
  onItineraryUpdated?: (updated: GeneratedItinerary) => void
) {
  const conversation = useConversation(
    activeItinerary
      ? `${activeItinerary.destinationName} Trip`
      : 'New Travel Conversation'
  );
  const stream = useAssistantStreaming();
  const [applyingProposalId, setApplyingProposalId] = useState<string | null>(
    null
  );

  const sendMessage = useCallback(
    async (text: string) => {
      const cleaned = text.trim();
      if (!cleaned || stream.streaming) return;

      let targetId = conversation.activeConversationId;
      if (!targetId) {
        targetId = await conversation.startNewConversation();
      }
      if (!targetId) return;

      await stream.sendStream(
        targetId,
        cleaned,
        activeItinerary,
        tripBrief,
        conversation.setMessages
      );
    },
    [
      conversation.activeConversationId,
      conversation.startNewConversation,
      conversation.setMessages,
      stream,
      activeItinerary,
      tripBrief,
    ]
  );

  const applyProposal = useCallback(
    async (proposalId: string) => {
      if (!activeItinerary || !tripBrief) {
        toast.error('An active itinerary is required to apply this proposal.');
        return;
      }

      setApplyingProposalId(proposalId);
      try {
        const res = await assistantService.applyProposal(
          proposalId,
          activeItinerary,
          tripBrief
        );
        onItineraryUpdated?.(res.updatedItinerary);
        conversation.setMessages((prev) =>
          prev.map((m) =>
            m.proposal?.proposalId === proposalId
              ? { ...m, proposal: res.proposal }
              : m
          )
        );
        toast.success('Itinerary updated with approved changes.');
      } catch (err) {
        toast.error(
          err instanceof Error ? err.message : 'Unable to apply proposal.'
        );
      } finally {
        setApplyingProposalId(null);
      }
    },
    [activeItinerary, tripBrief, onItineraryUpdated, conversation.setMessages]
  );

  const discardProposal = useCallback(
    async (proposalId: string) => {
      try {
        const updated = await assistantService.discardProposal(proposalId);
        conversation.setMessages((prev) =>
          prev.map((m) =>
            m.proposal?.proposalId === proposalId
              ? { ...m, proposal: updated }
              : m
          )
        );
        toast('Proposal discarded.');
      } catch (err) {
        toast.error(
          err instanceof Error ? err.message : 'Unable to discard proposal.'
        );
      }
    },
    [conversation.setMessages]
  );

  return {
    ...conversation,
    ...stream,
    applyingProposalId,
    sendMessage,
    applyProposal,
    discardProposal,
  };
}
