import React, { useRef, useState } from 'react';
import { BookmarkCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { tripsService } from '../../services/tripsService';
import type { GeneratedItinerary, TripBriefRequest } from '../../types/itinerary';
import { Button } from '../common/Button';

interface SaveTripButtonProps {
  itinerary: GeneratedItinerary;
  tripBrief: TripBriefRequest;
  existingTripId?: string;
}

export const SaveTripButton: React.FC<SaveTripButtonProps> = ({
  itinerary,
  tripBrief,
  existingTripId,
}) => {
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const idempotencyKeyRef = useRef<string>(
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`
  );

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const saved = await tripsService.saveItinerary({
        trip_id: existingTripId,
        title: `${itinerary.destinationName} (${itinerary.durationDays}D)`,
        trip_brief: tripBrief,
        itinerary,
        idempotency_key: idempotencyKeyRef.current,
      });
      toast.success('Trip saved to My Trips!');
      navigate(`/my-trips/${saved.trip.id}`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Unable to save trip right now.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Button
      type="button"
      variant="primary"
      size="sm"
      disabled={saving}
      onClick={handleSave}
    >
      <BookmarkCheck className="h-4 w-4 text-[#C8D5B9]" />
      {saving ? 'Saving...' : 'Save My Trip'}
    </Button>
  );
};
