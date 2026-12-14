import React, { useMemo, useState } from 'react';
import { Compass, Plus, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/common/Button';
import { TripCard } from '../components/trips/TripCard';
import { TripDeleteDialog } from '../components/trips/TripDeleteDialog';
import { useTrips } from '../hooks/useTrips';
import type { TripStatus, TripSummary } from '../types/trips';

type FilterTab = 'all' | 'upcoming' | TripStatus;

const TABS: { id: FilterTab; label: string }[] = [
  { id: 'all', label: 'All Trips' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'ongoing', label: 'Ongoing' },
  { id: 'completed', label: 'Completed' },
  { id: 'draft', label: 'Drafts' },
  { id: 'archived', label: 'Archived' },
];

export const MyTripsPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    trips,
    loading,
    error,
    duplicateTrip,
    archiveTrip,
    restoreTrip,
    deleteTrip,
  } = useTrips();

  const [tab, setTab] = useState<FilterTab>('all');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'updated' | 'departure'>('updated');
  const [tripToDelete, setTripToDelete] = useState<TripSummary | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = trips.filter((t) => {
      if (tab === 'upcoming' && t.status !== 'planned') return false;
      if (
        tab !== 'all' &&
        tab !== 'upcoming' &&
        t.status !== tab
      ) {
        return false;
      }
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        (t.destination_display_name || '').toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'departure') {
        return a.departure_date.localeCompare(b.departure_date);
      }
      return b.updated_at.localeCompare(a.updated_at);
    });
  }, [trips, tab, search, sortBy]);

  const handleConfirmDelete = async () => {
    if (!tripToDelete) return;
    setDeleting(true);
    try {
      await deleteTrip(tripToDelete.id);
      setTripToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16 space-y-8">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E8E6DF] pb-8 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#8B9B78]">
            Personal Travel Management
          </p>
          <h1 className="mt-2 font-serif text-4xl font-semibold text-[#20231F]">
            My Trips
          </h1>
          <p className="mt-2 text-sm text-[#777A72]">
            Manage your saved itineraries, expenses, packing checklists, and
            travel notes.
          </p>
        </div>

        <Button variant="primary" onClick={() => navigate('/plan')}>
          <Plus className="h-4 w-4" />
          Create New Trip
        </Button>
      </div>

      {/* Tabs & Search */}
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-full px-4 py-2 text-xs font-medium transition-colors cursor-pointer ${
                tab === item.id
                  ? 'bg-[#20231F] text-[#FAF9F6]'
                  : 'border border-[#E8E6DF] bg-white text-[#777A72] hover:border-[#8B9B78] hover:text-[#20231F]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#777A72]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search trips by title or destination..."
              className="w-full rounded-xl border border-[#E8E6DF] bg-white py-2.5 pl-10 pr-4 text-sm text-[#20231F] focus:border-[#8B9B78] focus:outline-none"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value as 'updated' | 'departure')
            }
            className="rounded-xl border border-[#E8E6DF] bg-white px-3.5 py-2.5 text-xs text-[#20231F] focus:border-[#8B9B78] focus:outline-none"
          >
            <option value="updated">Sort: Recently Updated</option>
            <option value="departure">Sort: Departure Date</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-56 animate-pulse rounded-2xl border border-[#E8E6DF] bg-[#F0EEE8]"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#E8E6DF] bg-white px-6 py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#EBF0E5] text-[#5C6B4B]">
            <Compass className="h-6 w-6" />
          </div>
          <h2 className="mt-4 font-serif text-2xl font-semibold text-[#20231F]">
            Your next adventure starts here.
          </h2>
          <p className="mt-2 max-w-md text-sm text-[#777A72]">
            Plan an itinerary and save it to manage your days, expenses, packing
            checklist, and travel notes in one place.
          </p>
          <Button
            variant="primary"
            className="mt-6"
            onClick={() => navigate('/plan')}
          >
            <Plus className="h-4 w-4" />
            Plan Your First Trip
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((t) => (
            <TripCard
              key={t.id}
              trip={t}
              onDuplicate={duplicateTrip}
              onArchive={archiveTrip}
              onRestore={restoreTrip}
              onRequestDelete={setTripToDelete}
            />
          ))}
        </div>
      )}

      <TripDeleteDialog
        trip={tripToDelete}
        deleting={deleting}
        onCancel={() => setTripToDelete(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
};
