import React from 'react';
import { AlertCircle, X } from 'lucide-react';

interface ChatErrorStateProps {
  message: string | null;
  onDismiss: () => void;
}

export const ChatErrorState: React.FC<ChatErrorStateProps> = ({
  message,
  onDismiss,
}) => {
  if (!message) return null;

  return (
    <div className="mx-4 mt-3 flex items-start justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-xs text-amber-900">
      <div className="flex items-start gap-2">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
        <span>{message}</span>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss error"
        className="rounded-md p-0.5 text-amber-700 hover:bg-amber-100 cursor-pointer"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
};
