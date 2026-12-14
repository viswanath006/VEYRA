import React, { useEffect, useRef } from 'react';
import { Compass } from 'lucide-react';
import { useAssistant } from '../../hooks/useAssistant';
import type { GeneratedItinerary, TripBriefRequest } from '../../types/itinerary';
import { AssistantHeader } from './AssistantHeader';
import { ChatErrorState } from './ChatErrorState';
import { ChatInput } from './ChatInput';
import { ChatMessage } from './ChatMessage';
import { SuggestedPrompts } from './SuggestedPrompts';
import { ToolActivityIndicator } from './ToolActivityIndicator';
import { TypingIndicator } from './TypingIndicator';

interface AssistantPanelProps {
  activeItinerary: GeneratedItinerary | null;
  tripBrief: TripBriefRequest | null;
  onItineraryUpdated?: (updated: GeneratedItinerary) => void;
  onClose?: () => void;
  assistantHook?: ReturnType<typeof useAssistant>;
}

export const AssistantPanel: React.FC<AssistantPanelProps> = ({
  activeItinerary,
  tripBrief,
  onItineraryUpdated,
  onClose,
  assistantHook,
}) => {
  const internalHook = useAssistant(
    activeItinerary,
    tripBrief,
    onItineraryUpdated
  );
  const assistant = assistantHook || internalHook;
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [assistant.messages, assistant.toolStatus, assistant.streaming]);

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-[#E8E6DF] bg-[#FAF9F6] shadow-sm">
      <AssistantHeader
        destinationName={activeItinerary?.destinationName}
        hasActiveItinerary={Boolean(activeItinerary)}
        onNewChat={() => assistant.startNewConversation()}
        onClose={onClose}
      />

      <ChatErrorState
        message={assistant.streamError}
        onDismiss={() => assistant.setStreamError(null)}
      />

      <div
        ref={scrollRef}
        className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-6"
      >
        {assistant.messages.length === 0 ? (
          <div className="mx-auto max-w-lg py-8 text-center space-y-5">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#20231F] text-[#8B9B78]">
              <Compass className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-serif text-2xl font-semibold text-[#20231F]">
                Hello! I&apos;m VEYRA AI.
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#777A72]">
                I&apos;m here to make your journey easier. Ask me anything about
                your destination or let&apos;s improve your itinerary together.
              </p>
            </div>
            <div className="pt-2 flex justify-center">
              <SuggestedPrompts onSelect={assistant.sendMessage} />
            </div>
          </div>
        ) : (
          assistant.messages.map((msg) => (
            <ChatMessage
              key={msg.id}
              message={msg}
              applyingProposalId={assistant.applyingProposalId}
              onApplyProposal={assistant.applyProposal}
              onDiscardProposal={assistant.discardProposal}
              onQuickReply={assistant.sendMessage}
            />
          ))
        )}

        {assistant.toolStatus && (
          <div className="flex justify-start">
            <ToolActivityIndicator label={assistant.toolStatus} />
          </div>
        )}

        {assistant.streaming && !assistant.toolStatus && (
          <div className="flex justify-start">
            <TypingIndicator />
          </div>
        )}
      </div>

      <ChatInput
        streaming={assistant.streaming}
        onSend={assistant.sendMessage}
        onStop={assistant.stopGenerating}
      />
    </div>
  );
};
