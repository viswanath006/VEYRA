import React, { useEffect, useState } from 'react';
import { Calendar, Clock, Compass, MapPin, Users } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { tripSharingService } from '../services/tripSharingService';
import type { SharedTripPublicResponse } from '../types/trips';

export const SharedTripPage: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<SharedTripPublicResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      setError('Invalid share link.');
      setLoading(false);
      return;
    }

    tripSharingService
      .viewSharedTrip(token)
      .then(setData)
      .catch((err) =>
        setError(
          err instanceof Error
            ? err.message
            : 'This share link is invalid, expired, or has been revoked.'
        )
      )
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 space-y-4">
        <div className="h-32 animate-pulse rounded-2xl bg-[#F0EEE8]" />
        <div className="h-64 animate-pulse rounded-2xl bg-[#F0EEE8]" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#F0EEE8] text-[#8B9B78]">
          <Compass className="h-6 w-6" />
        </div>
        <h1 className="mt-4 font-serif text-3xl font-semibold text-[#20231F]">
          Shared trip unavailable
        </h1>
        <p className="mt-2 text-sm text-[#777A72]">{error}</p>
        <Link
          to="/"
          className="mt-6 inline-block text-sm font-medium text-[#20231F] underline decoration-[#8B9B78] underline-offset-4"
        >
          Explore VEYRA
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="rounded-3xl border border-[#E8E6DF] bg-white p-6 sm:p-8 shadow-xs">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EBF0E5] px-3 py-1 text-xs font-medium text-[#5C6B4B]">
          Shared Read-Only Itinerary
        </span>
        <h1 className="mt-3 font-serif text-3xl font-semibold text-[#20231F] sm:text-4xl">
          {data.title}
        </h1>
        <div className="mt-3 flex flex-wrap gap-5 text-xs text-[#777A72]">
          {data.destination_display_name && (
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-[#8B9B78]" />
              {data.destination_display_name}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-[#8B9B78]" />
            {data.departure_date} &rarr; {data.return_date} ({data.duration_days} days)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5 text-[#8B9B78]" />
            {data.traveller_count} travellers
          </span>
        </div>
        {data.budget_target && (
          <p className="mt-3 text-xs text-[#20231F]">
            Budget Target:{' '}
            <strong>
              {Number(data.budget_target).toLocaleString()}{' '}
              {data.budget_currency}
            </strong>
          </p>
        )}
      </div>

      {data.days.length > 0 && (
        <div className="space-y-4">
          {data.days.map((day) => (
            <div
              key={day.id}
              className="rounded-2xl border border-[#E8E6DF] bg-white p-5 shadow-xs space-y-3"
            >
              <h2 className="font-serif text-xl font-semibold text-[#20231F]">
                Day {day.day_number} ({day.trip_date}) — {day.theme || day.title}
              </h2>
              <div className="space-y-2">
                {day.activities.map((act, idx) => (
                  <div
                    key={act.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-4 py-2.5 text-xs"
                  >
                    <span className="font-medium text-[#20231F]">
                      {idx + 1}.{' '}
                      {act.place?.name ||
                        act.user_title ||
                        `Place ID: ${act.place_id}`}
                    </span>
                    {act.user_selected_time_start && act.user_selected_time_end && (
                      <span className="inline-flex items-center gap-1 text-[#777A72]">
                        <Clock className="h-3.5 w-3.5 text-[#8B9B78]" />
                        {act.user_selected_time_start} – {act.user_selected_time_end}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {data.notes.length > 0 && (
        <div className="rounded-2xl border border-[#E8E6DF] bg-white p-6 space-y-3">
          <h2 className="font-serif text-xl font-semibold text-[#20231F]">
            Shared Notes
          </h2>
          {data.notes.map((n) => (
            <div key={n.id} className="text-xs">
              <p className="font-semibold text-[#20231F]">{n.title}</p>
              <p className="text-[#777A72]">{n.content}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
