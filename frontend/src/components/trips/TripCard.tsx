import React from 'react';
import {
  Archive,
  ArrowUpRight,
  Calendar,
  Copy,
  MapPin,
  RotateCcw,
  Trash2,
  Users,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { TripSummary } from '../../types/trips';
import { TripStatusBadge } from './TripStatusBadge';

interface TripCardProps {
  trip: TripSummary;
  onDuplicate: (id: string) => void;
  onArchive: (id: string) => void;
  onRestore: (id: string) => void;
  onRequestDelete: (trip: TripSummary) => void;
}

export const TripCard: React.FC<TripCardProps> = ({
  trip,
  onDuplicate,
  onArchive,
  onRestore,
  onRequestDelete,
}) => {
  const navigate = useNavigate();

  return (
    <article className="flex flex-col rounded-2xl border border-[#E8E6DF] bg-white p-5 shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between gap-2">
        <TripStatusBadge status={trip.status} />
        <span className="text-[11px] text-[#777A72]">
          v{trip.itinerary_version}
        </span>
      </div>

      <h3 className="mt-3 font-serif text-xl font-semibold text-[#20231F] line-clamp-1">
        {trip.title}
      </h3>

      <p className="mt-1.5 flex items-center gap-1.5 text-xs text-[#777A72]">
        <MapPin className="h-3.5 w-3.5 text-[#8B9B78]" />
        <span>
          {trip.destination_display_name || `Place ID: ${trip.destination_place_id.slice(0, 12)}...`}
        </span>
      </p>

      <div className="mt-4 flex flex-wrap gap-4 text-xs text-[#777A72]">
        <span className="inline-flex items-center gap-1">
          <Calendar className="h-3.5 w-3.5 text-[#8B9B78]" />
          {trip.departure_date} &rarr; {trip.return_date} ({trip.duration_days}d)
        </span>
        <span className="inline-flex items-center gap-1">
          <Users className="h-3.5 w-3.5 text-[#8B9B78]" />
          {trip.traveller_count}
        </span>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-[#E8E6DF] pt-4">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onDuplicate(trip.id)}
            title="Duplicate trip"
            aria-label={`Duplicate ${trip.title}`}
            className="rounded-full p-1.5 text-[#777A72] hover:bg-[#F0EEE8] hover:text-[#20231F] cursor-pointer"
          >
            <Copy className="h-3.5 w-3.5" />
          </button>
          {trip.status === 'archived' ? (
            <button
              type="button"
              onClick={() => onRestore(trip.id)}
              title="Restore trip"
              aria-label={`Restore ${trip.title}`}
              className="rounded-full p-1.5 text-[#777A72] hover:bg-[#EBF0E5] hover:text-[#5C6B4B] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onArchive(trip.id)}
              title="Archive trip"
              aria-label={`Archive ${trip.title}`}
              className="rounded-full p-1.5 text-[#777A72] hover:bg-[#F0EEE8] hover:text-[#20231F] cursor-pointer"
            >
              <Archive className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onRequestDelete(trip)}
            title="Delete trip"
            aria-label={`Delete ${trip.title}`}
            className="rounded-full p-1.5 text-[#777A72] hover:bg-red-50 hover:text-red-600 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => navigate(`/my-trips/${trip.id}`)}
          className="inline-flex items-center gap-1 text-sm font-medium text-[#20231F] hover:text-[#8B9B78] cursor-pointer"
        >
          Open Trip
          <ArrowUpRight className="h-4 w-4" />
        </button>
      </div>
    </article>
  );
};
