import React from 'react';
import { Check, RefreshCw, X } from 'lucide-react';
import type { ProposalStatus } from '../../types/proposals';
import { Button } from '../common/Button';

interface ProposalActionButtonsProps {
  status: ProposalStatus;
  applying: boolean;
  onApply: () => void;
  onDiscard: () => void;
  onAskAnother: () => void;
}

export const ProposalActionButtons: React.FC<ProposalActionButtonsProps> = ({
  status,
  applying,
  onApply,
  onDiscard,
  onAskAnother,
}) => {
  if (status !== 'pending') {
    return (
      <div className="text-xs font-medium text-[#5C6B4B] capitalize">
        Status: {status}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap gap-2 pt-1">
      <Button
        type="button"
        variant="primary"
        size="sm"
        disabled={applying}
        onClick={onApply}
      >
        <Check className="h-3.5 w-3.5" />
        {applying ? 'Applying...' : 'Apply Changes'}
      </Button>

      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={applying}
        onClick={onDiscard}
      >
        <X className="h-3.5 w-3.5" />
        Discard
      </Button>

      <Button
        type="button"
        variant="ghost"
        size="sm"
        disabled={applying}
        onClick={onAskAnother}
      >
        <RefreshCw className="h-3.5 w-3.5" />
        Ask for Another Suggestion
      </Button>
    </div>
  );
};
