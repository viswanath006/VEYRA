import React from 'react';
import { AlertTriangle, X } from 'lucide-react';
import type { TripSummary } from '../../types/trips';
import { Button } from '../common/Button';

interface TripDeleteDialogProps {
  trip: TripSummary | null;
  deleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const TripDeleteDialog: React.FC<TripDeleteDialogProps> = ({
  trip,
  deleting,
  onCancel,
  onConfirm,
}) => {
  if (!trip) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#20231F]/45 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-md rounded-2xl border border-[#E8E6DF] bg-white p-6 shadow-xl space-y-4">
        <button
          type="button"
          onClick={onCancel}
          aria-label="Close delete dialog"
          className="absolute right-4 top-4 rounded-full p-1.5 text-[#777A72] hover:bg-[#F0EEE8] cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-red-50 text-red-600">
          <AlertTriangle className="h-5 w-5" />
        </div>

        <h3 className="font-serif text-xl font-semibold text-[#20231F]">
          Delete &ldquo;{trip.title}&rdquo;?
        </h3>
        <p className="text-xs leading-relaxed text-[#777A72]">
          This permanently removes the saved trip, its itinerary selections,
          expenses, packing checklist, notes, and share links.
        </p>

        <div className="flex justify-end gap-2.5 pt-2">
          <Button type="button" variant="outline" size="sm" onClick={onCancel}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={deleting}
            onClick={onConfirm}
            className="bg-red-600 hover:bg-red-700 text-white"
          >
            {deleting ? 'Deleting...' : 'Delete Permanently'}
          </Button>
        </div>
      </div>
    </div>
  );
};
