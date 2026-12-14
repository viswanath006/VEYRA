import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  MessageSquare,
  Plus,
  Share2,
  Trash2,
  Users,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Button } from '../components/common/Button';
import { AttachmentUploader } from '../components/documents/AttachmentUploader';
import { ExportTripButton } from '../components/export/ExportTripButton';
import { TripNotesEditor } from '../components/notes/TripNotesEditor';
import { ShareTripDialog } from '../components/sharing/ShareTripDialog';
import { TripStatusBadge } from '../components/trips/TripStatusBadge';
import { TripVersionHistory } from '../components/trips/TripVersionHistory';
import { useSavedTrip } from '../hooks/useSavedTrip';
import { useTripExpenses } from '../hooks/useTripExpenses';
import { useTripNotes } from '../hooks/useTripNotes';
import { useTripPacking } from '../hooks/useTripPacking';
import { tripsService } from '../services/tripsService';

type SavedTripTab = 'overview' | 'itinerary' | 'budget' | 'packing' | 'notes';

export const SavedTripPage: React.FC = () => {
  const { tripId } = useParams<{ tripId: string }>();
  const navigate = useNavigate();
  const { data, setData, loading, error } = useSavedTrip(tripId);

  const [activeTab, setActiveTab] = useState<SavedTripTab>('overview');
  const [shareOpen, setShareOpen] = useState(false);

  const expensesHook = useTripExpenses(tripId || '', data?.expenses || []);
  const packingHook = useTripPacking(tripId || '', data?.packing_items || []);
  const notesHook = useTripNotes(
    tripId || '',
    data?.notes || [],
    data?.attachments || []
  );

  useEffect(() => {
    if (!data) return;
    expensesHook.setExpenses(data.expenses);
    packingHook.setItems(data.packing_items);
    notesHook.setNotes(data.notes);
    notesHook.setAttachments(data.attachments);
  }, [data]);

  // Expense form state
  const [expTitle, setExpTitle] = useState('');
  const [expCategory, setExpCategory] = useState('Food');
  const [expAmount, setExpAmount] = useState('');
  const [expDate, setExpDate] = useState(new Date().toISOString().slice(0, 10));
  const expPayer = 'Me';

  // Packing form state
  const [packItemName, setPackItemName] = useState('');
  const [packCat, setPackCat] = useState('Travel Essentials');

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 space-y-4">
        <div className="h-32 animate-pulse rounded-2xl bg-[#F0EEE8]" />
        <div className="h-64 animate-pulse rounded-2xl bg-[#F0EEE8]" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="font-serif text-3xl font-semibold text-[#20231F]">
          Trip unavailable
        </h1>
        <p className="mt-2 text-sm text-[#777A72]">
          {error || 'We could not find this saved trip.'}
        </p>
        <Button
          variant="primary"
          className="mt-6"
          onClick={() => navigate('/my-trips')}
        >
          Back to My Trips
        </Button>
      </div>
    );
  }

  const { trip, destination_place, days, versions } = data;
  const totalSpent = expensesHook.expenses.reduce(
    (sum, e) => sum + Number(e.amount),
    0
  );
  const packedCount = packingHook.items.filter((i) => i.is_packed).length;

  const handleRenameTrip = async () => {
    const nextTitle = window.prompt('Enter new trip title:', trip.title);
    if (!nextTitle || !nextTitle.trim()) return;
    try {
      const updated = await tripsService.updateTrip(trip.id, {
        title: nextTitle.trim(),
      });
      setData({ ...data, trip: updated });
      toast.success('Trip title updated.');
    } catch {
      toast.error('Unable to update trip.');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14 space-y-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#E8E6DF] pb-6 lg:flex-row lg:items-end">
        <div>
          <Link
            to="/my-trips"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#777A72] hover:text-[#20231F]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to My Trips
          </Link>

          <div className="mt-3 flex flex-wrap items-center gap-2.5">
            <TripStatusBadge status={trip.status} />
            <span className="rounded-full bg-[#F0EEE8] px-2.5 py-0.5 text-[11px] font-medium text-[#20231F]">
              Version {trip.itinerary_version}
            </span>
          </div>

          <h1 className="mt-2 font-serif text-3xl font-semibold text-[#20231F] sm:text-4xl">
            {trip.title}
          </h1>

          <div className="mt-2 flex flex-wrap gap-4 text-xs text-[#777A72]">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-[#8B9B78]" />
              {destination_place?.name || trip.destination_place_id}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-[#8B9B78]" />
              {trip.departure_date} &rarr; {trip.return_date} ({trip.duration_days} days)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-[#8B9B78]" />
              {trip.traveller_count} travellers
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={handleRenameTrip}>
            Edit Title
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate('/assistant')}
          >
            <MessageSquare className="h-4 w-4 text-[#8B9B78]" />
            Open AI Assistant
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShareOpen(true)}
          >
            <Share2 className="h-4 w-4 text-[#8B9B78]" />
            Share
          </Button>
          <ExportTripButton tripId={trip.id} />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {(
          [
            ['overview', 'Overview'],
            ['itinerary', `Itinerary (${days.length}d)`],
            ['budget', `Budget & Expenses (${expensesHook.expenses.length})`],
            ['packing', `Packing (${packedCount}/${packingHook.items.length})`],
            ['notes', `Notes & Documents (${notesHook.notes.length})`],
          ] as [SavedTripTab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`shrink-0 rounded-full px-4 py-2 text-xs font-medium transition-colors cursor-pointer ${
              activeTab === id
                ? 'bg-[#20231F] text-[#FAF9F6]'
                : 'border border-[#E8E6DF] bg-white text-[#777A72] hover:border-[#8B9B78] hover:text-[#20231F]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-[#E8E6DF] bg-white p-5">
              <p className="text-[11px] uppercase tracking-wider text-[#777A72]">
                Transport
              </p>
              <p className="mt-1 font-serif text-xl font-semibold capitalize text-[#20231F]">
                {trip.intercity_transport} · {trip.local_transport.replace(/_/g, ' ')}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E8E6DF] bg-white p-5">
              <p className="text-[11px] uppercase tracking-wider text-[#777A72]">
                Travel Pace
              </p>
              <p className="mt-1 font-serif text-xl font-semibold capitalize text-[#20231F]">
                {trip.travel_pace}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E8E6DF] bg-white p-5">
              <p className="text-[11px] uppercase tracking-wider text-[#777A72]">
                Recorded Spending
              </p>
              <p className="mt-1 font-serif text-xl font-semibold text-[#20231F]">
                {totalSpent.toLocaleString()} {trip.budget_currency}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E8E6DF] bg-white p-5">
              <p className="text-[11px] uppercase tracking-wider text-[#777A72]">
                Packing Progress
              </p>
              <p className="mt-1 font-serif text-xl font-semibold text-[#20231F]">
                {packedCount} / {packingHook.items.length} packed
              </p>
            </div>
          </div>

          <TripVersionHistory versions={versions} />
        </div>
      )}

      {activeTab === 'itinerary' && (
        <div className="space-y-4">
          {days.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#E8E6DF] bg-white p-10 text-center text-sm text-[#777A72]">
              No itinerary days saved yet.
            </div>
          ) : (
            days.map((day) => (
              <div
                key={day.id}
                className="rounded-2xl border border-[#E8E6DF] bg-white p-5 shadow-xs space-y-3"
              >
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#8B9B78]">
                    Day {day.day_number} · {day.trip_date}
                  </span>
                  <h3 className="mt-1 font-serif text-xl font-semibold text-[#20231F]">
                    {day.theme || day.title}
                  </h3>
                </div>

                <div className="space-y-2">
                  {day.activities.map((act, idx) => (
                    <div
                      key={act.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-4 py-3 text-xs"
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#20231F] text-[11px] font-semibold text-[#FAF9F6]">
                          {idx + 1}
                        </span>
                        <div>
                          <p className="font-semibold text-[#20231F]">
                            {act.place?.name ||
                              act.user_title ||
                              `Place ID: ${act.place_id}`}
                          </p>
                          {act.place?.formattedAddress ? (
                            <p className="text-[#777A72]">
                              {act.place.formattedAddress}
                            </p>
                          ) : act.provider_status === 'unavailable' ? (
                            <p className="text-amber-800">
                              Live place details unavailable right now (ID:{' '}
                              {act.place_id})
                            </p>
                          ) : null}
                        </div>
                      </div>

                      {(act.user_selected_time_start ||
                        act.preferred_time_window) && (
                        <span className="inline-flex items-center gap-1 font-medium text-[#20231F]">
                          <Clock className="h-3.5 w-3.5 text-[#8B9B78]" />
                          {act.user_selected_time_start &&
                          act.user_selected_time_end
                            ? `${act.user_selected_time_start} – ${act.user_selected_time_end}`
                            : act.preferred_time_window}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'budget' && (
        <div className="space-y-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!expTitle.trim() || !expAmount) return;
              await expensesHook.addExpense({
                title: expTitle.trim(),
                category: expCategory,
                amount: Number(expAmount),
                currency: trip.budget_currency,
                expense_date: expDate,
                payer_label: expPayer.trim() || 'Me',
              });
              setExpTitle('');
              setExpAmount('');
            }}
            className="rounded-2xl border border-[#E8E6DF] bg-white p-5 shadow-xs grid grid-cols-1 gap-3 sm:grid-cols-5"
          >
            <input
              type="text"
              required
              value={expTitle}
              onChange={(e) => setExpTitle(e.target.value)}
              placeholder="Expense title"
              className="rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3 py-2 text-xs"
            />
            <select
              value={expCategory}
              onChange={(e) => setExpCategory(e.target.value)}
              className="rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3 py-2 text-xs"
            >
              {['Transport', 'Accommodation', 'Food', 'Sightseeing', 'Shopping', 'Other'].map(
                (c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                )
              )}
            </select>
            <input
              type="number"
              min="0"
              step="0.01"
              required
              value={expAmount}
              onChange={(e) => setExpAmount(e.target.value)}
              placeholder={`Amount (${trip.budget_currency})`}
              className="rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3 py-2 text-xs"
            />
            <input
              type="date"
              required
              value={expDate}
              onChange={(e) => setExpDate(e.target.value)}
              className="rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3 py-2 text-xs"
            />
            <Button type="submit" variant="primary" size="sm">
              <Plus className="h-3.5 w-3.5" />
              Add Expense
            </Button>
          </form>

          <div className="rounded-2xl border border-[#E8E6DF] bg-white divide-y divide-[#E8E6DF]">
            {expensesHook.expenses.length === 0 ? (
              <p className="p-6 text-center text-xs text-[#777A72]">
                No expenses recorded for this trip yet.
              </p>
            ) : (
              expensesHook.expenses.map((exp) => (
                <div
                  key={exp.id}
                  className="flex items-center justify-between gap-3 px-4 py-3 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[#20231F]">{exp.title}</p>
                    <p className="text-[#777A72]">
                      {exp.category} · {exp.expense_date} · {exp.payer_label}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <strong>
                      {Number(exp.amount).toLocaleString()} {exp.currency}
                    </strong>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Delete expense "${exp.title}"?`)) {
                          expensesHook.deleteExpense(exp.id);
                        }
                      }}
                      className="rounded-full p-1 text-[#777A72] hover:bg-red-50 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {activeTab === 'packing' && (
        <div className="space-y-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!packItemName.trim()) return;
              await packingHook.addItem(packCat, packItemName.trim());
              setPackItemName('');
            }}
            className="flex flex-wrap gap-2 rounded-2xl border border-[#E8E6DF] bg-white p-4 shadow-xs"
          >
            <input
              type="text"
              required
              value={packItemName}
              onChange={(e) => setPackItemName(e.target.value)}
              placeholder="Add packing item..."
              className="flex-1 min-w-[200px] rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3 py-2 text-xs"
            />
            <select
              value={packCat}
              onChange={(e) => setPackCat(e.target.value)}
              className="rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3 py-2 text-xs"
            >
              {['Clothing', 'Travel Essentials', 'Activity-Specific', 'Weather-Specific'].map(
                (c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                )
              )}
            </select>
            <Button type="submit" variant="primary" size="sm">
              <Plus className="h-3.5 w-3.5" />
              Add Item
            </Button>
          </form>

          <div className="rounded-2xl border border-[#E8E6DF] bg-white divide-y divide-[#E8E6DF]">
            {packingHook.items.length === 0 ? (
              <p className="p-6 text-center text-xs text-[#777A72]">
                No packing items saved yet.
              </p>
            ) : (
              packingHook.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 px-4 py-3 text-xs"
                >
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={item.is_packed}
                      onChange={() =>
                        packingHook.toggleItem(item.id, !item.is_packed)
                      }
                      className="h-4 w-4 accent-[#8B9B78]"
                    />
                    <span
                      className={
                        item.is_packed
                          ? 'line-through text-[#777A72]'
                          : 'font-medium text-[#20231F]'
                      }
                    >
                      {item.item_name}
                    </span>
                    <span className="text-[11px] text-[#777A72]">
                      ({item.category})
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={() => packingHook.removeItem(item.id)}
                    className="rounded-full p-1 text-[#777A72] hover:bg-red-50 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {activeTab === 'notes' && (
        <div className="space-y-6">
          <TripNotesEditor
            notes={notesHook.notes}
            onAdd={notesHook.addNote}
            onDelete={notesHook.deleteNote}
          />
          <AttachmentUploader
            tripId={trip.id}
            attachments={notesHook.attachments}
            onUpload={notesHook.uploadAttachment}
            onDelete={notesHook.deleteAttachment}
          />
        </div>
      )}

      <ShareTripDialog
        tripId={trip.id}
        isOpen={shareOpen}
        onClose={() => setShareOpen(false)}
      />
    </div>
  );
};
