import React from 'react';
import { Sparkles } from 'lucide-react';
import type { AssistantProposalSummary } from '../../types/proposals';
import { ChangeComparison } from './ChangeComparison';
import { ProposalActionButtons } from './ProposalActionButtons';
import { ProposalWarnings } from './ProposalWarnings';

interface ItineraryChangeProposalProps {
  proposal: AssistantProposalSummary;
  applying: boolean;
  onApply: (proposalId: string) => void;
  onDiscard: (proposalId: string) => void;
  onAskAnother: () => void;
}

export const ItineraryChangeProposal: React.FC<
  ItineraryChangeProposalProps
> = ({ proposal, applying, onApply, onDiscard, onAskAnother }) => {
  return (
    <div className="mt-3 rounded-2xl border border-[#8B9B78]/60 bg-white p-4 shadow-xs space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#5C6B4B]">
          <Sparkles className="h-3.5 w-3.5" />
          Proposed Update
        </span>
        <span className="rounded-full bg-[#F0EEE8] px-2.5 py-0.5 text-[10px] font-medium capitalize text-[#20231F]">
          {proposal.status}
        </span>
      </div>

      <ChangeComparison changes={proposal.changes} />

      {proposal.travelTimeDifferenceNote && (
        <p className="text-[11px] text-[#777A72]">
          {proposal.travelTimeDifferenceNote}
        </p>
      )}

      <ProposalWarnings warnings={proposal.warnings} />

      <ProposalActionButtons
        status={proposal.status}
        applying={applying}
        onApply={() => onApply(proposal.proposalId)}
        onDiscard={() => onDiscard(proposal.proposalId)}
        onAskAnother={onAskAnother}
      />
    </div>
  );
};
