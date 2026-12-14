import React from 'react';
import { Compass, User } from 'lucide-react';
import type { ChatUiMessage } from '../../types/assistant';
import { ItineraryChangeProposal } from './ItineraryChangeProposal';
import { PlaceRecommendationCard } from './PlaceRecommendationCard';
import { SourceCards } from './SourceCards';

interface ChatMessageProps {
  message: ChatUiMessage;
  applyingProposalId: string | null;
  onApplyProposal: (proposalId: string) => void;
  onDiscardProposal: (proposalId: string) => void;
  onQuickReply: (text: string) => void;
}

export const ChatMessage: React.FC<ChatMessageProps> = ({
  message,
  applyingProposalId,
  onApplyProposal,
  onDiscardProposal,
  onQuickReply,
}) => {
  const isUser = message.role === 'user';

  return (
    <div
      className={`flex items-start gap-3 ${
        isUser ? 'flex-row-reverse' : 'flex-row'
      }`}
    >
      <span
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
          isUser
            ? 'bg-[#8B9B78] text-white'
            : 'bg-[#20231F] text-[#8B9B78]'
        }`}
      >
        {isUser ? (
          <User className="h-4 w-4" />
        ) : (
          <Compass className="h-4 w-4" />
        )}
      </span>

      <div
        className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
          isUser
            ? 'bg-[#20231F] text-[#FAF9F6]'
            : 'border border-[#E8E6DF] bg-white text-[#20231F] shadow-xs'
        }`}
      >
        <div className="whitespace-pre-wrap">
          {message.content || (message.isStreaming ? '...' : '')}
        </div>

        {!isUser && message.recommendations && (
          <PlaceRecommendationCard recommendations={message.recommendations} />
        )}

        {!isUser && message.proposal && (
          <ItineraryChangeProposal
            proposal={message.proposal}
            applying={applyingProposalId === message.proposal.proposalId}
            onApply={onApplyProposal}
            onDiscard={onDiscardProposal}
            onAskAnother={() => onQuickReply('Please suggest another option.')}
          />
        )}

        {!isUser && message.sources && <SourceCards sources={message.sources} />}

        {!isUser &&
          !message.isStreaming &&
          message.quickReplies &&
          message.quickReplies.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[#E8E6DF] pt-2.5">
              {message.quickReplies.map((qr) => (
                <button
                  key={qr}
                  type="button"
                  onClick={() => onQuickReply(qr)}
                  className="rounded-full border border-[#E8E6DF] bg-[#FAF9F6] px-3 py-1 text-[11px] font-medium text-[#20231F] hover:border-[#8B9B78] transition-colors cursor-pointer"
                >
                  {qr}
                </button>
              ))}
            </div>
          )}
      </div>
    </div>
  );
};
