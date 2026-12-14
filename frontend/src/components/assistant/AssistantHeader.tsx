import React from 'react';
import { Compass, Plus, Sparkles, X } from 'lucide-react';
import { Button } from '../common/Button';

interface AssistantHeaderProps {
  destinationName?: string;
  hasActiveItinerary: boolean;
  onNewChat: () => void;
  onClose?: () => void;
}

export const AssistantHeader: React.FC<AssistantHeaderProps> = ({
  destinationName,
  hasActiveItinerary,
  onNewChat,
  onClose,
}) => {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-[#E8E6DF] bg-white px-4 py-3.5 sm:px-6">
      <div className="flex items-center gap-3 min-w-0">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#20231F] text-[#8B9B78]">
          <Compass className="h-4.5 w-4.5" />
        </span>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="font-serif text-lg font-semibold text-[#20231F]">
              VEYRA AI
            </h2>
            {hasActiveItinerary && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#EBF0E5] px-2.5 py-0.5 text-[10px] font-medium text-[#5C6B4B]">
                <Sparkles className="h-3 w-3" />
                Itinerary Active
              </span>
            )}
          </div>
          <p className="truncate text-xs text-[#777A72]">
            {destinationName
              ? `Assisting with ${destinationName}`
              : 'Personal Travel Companion'}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Button type="button" variant="outline" size="sm" onClick={onNewChat}>
          <Plus className="h-3.5 w-3.5" />
          New Chat
        </Button>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close assistant panel"
            className="rounded-full p-2 text-[#777A72] hover:bg-[#F0EEE8] hover:text-[#20231F] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
};
