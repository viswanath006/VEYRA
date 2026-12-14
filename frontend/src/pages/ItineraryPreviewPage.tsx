import React, { useEffect, useState } from 'react';
import { ArrowLeft, Compass, Map as MapIcon, MessageSquare, Sliders, Wallet } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { AssistantPanel } from '../components/assistant/AssistantPanel';
import { BudgetOverview } from '../components/budget/BudgetOverview';
import { Button } from '../components/common/Button';
import { PackingChecklist } from '../components/packing/PackingChecklist';
import { SaveTripButton } from '../components/trips/SaveTripButton';
import { WeatherAlertsBanner } from '../components/weather/WeatherAlertsBanner';
import { WeatherInsightList } from '../components/weather/WeatherInsightList';
import { WeatherOverviewCard } from '../components/weather/WeatherOverviewCard';
import { budgetService } from '../services/budgetService';
import { packingService } from '../services/packingService';
import { weatherService } from '../services/weatherService';
import type { BudgetEstimateResponse } from '../types/budget';
import type { PackingItem, WeatherForecastResponse } from '../types/weather';
import { ItineraryDayTabs } from '../components/itinerary/ItineraryDayTabs';
import { ItineraryGenerationLoader } from '../components/itinerary/ItineraryGenerationLoader';
import { ItineraryMap } from '../components/itinerary/ItineraryMap';
import { ItineraryOverview } from '../components/itinerary/ItineraryOverview';
import { ItineraryRecommendations } from '../components/itinerary/ItineraryRecommendations';
import { ItineraryTimeline } from '../components/itinerary/ItineraryTimeline';
import { ItineraryWarnings } from '../components/itinerary/ItineraryWarnings';
import { itineraryService } from '../services/itineraryService';
import type {
  GeneratedItinerary,
  TravelPace,
  TripBriefRequest,
} from '../types/itinerary';

const DRAFT_KEY = 'veyra_itinerary_preview_draft';

interface PreviewState {
  itinerary: GeneratedItinerary;
  tripBrief: TripBriefRequest;
}

function loadInitialDraft(state: unknown): PreviewState | null {
  const s = state as PreviewState | null;
  if (s?.itinerary && s?.tripBrief) {
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(s));
    } catch {
      // Ignore storage limits
    }
    return s;
  }
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    return raw ? (JSON.parse(raw) as PreviewState) : null;
  } catch {
    return null;
  }
}

export const ItineraryPreviewPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const [draft, setDraft] = useState<PreviewState | null>(() =>
    loadInitialDraft(location.state)
  );
  const [activeDayNumber, setActiveDayNumber] = useState<number>(
    draft?.itinerary.days[0]?.dayNumber || 1
  );
  const [selectedActivityId, setSelectedActivityId] = useState<string | null>(
    null
  );
  const [revising, setRevising] = useState(false);
  const [showMobileMap, setShowMobileMap] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);

  const [weatherForecast, setWeatherForecast] =
    useState<WeatherForecastResponse | null>(null);
  const [packingItems, setPackingItems] = useState<PackingItem[]>([]);
  const [budgetPreview, setBudgetPreview] =
    useState<BudgetEstimateResponse | null>(null);

  useEffect(() => {
    if (!draft?.tripBrief || !draft?.itinerary) return;
    let active = true;

    const { destination } = draft.tripBrief;
    weatherService
      .getForecast(destination.latitude, destination.longitude, draft.itinerary)
      .then((fc) => {
        if (active) setWeatherForecast(fc);
        return packingService.generate({
          durationDays: draft.itinerary.durationDays,
          transportMode: draft.itinerary.intercityTransport,
          interests: draft.tripBrief.interests,
          weatherSummary: fc,
          itinerary: draft.itinerary,
        });
      })
      .catch(() =>
        packingService.generate({
          durationDays: draft.itinerary.durationDays,
          transportMode: draft.itinerary.intercityTransport,
          interests: draft.tripBrief.interests,
          itinerary: draft.itinerary,
        })
      )
      .then((pack) => {
        if (active && pack) setPackingItems(pack.items);
      })
      .catch(() => {});

    budgetService
      .estimate({
        currency: 'INR',
        travellers: draft.itinerary.travellers,
        durationDays: draft.itinerary.durationDays,
        intercityMode: draft.itinerary.intercityTransport,
      })
      .then((est) => {
        if (active) setBudgetPreview(est);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [draft?.itinerary.itineraryId]);

  const [paceEdit, setPaceEdit] = useState<TravelPace>(
    draft?.tripBrief.travelPace || 'balanced'
  );
  const [startTimeEdit, setStartTimeEdit] = useState(
    draft?.tripBrief.sightseeingStartTime || '09:00'
  );
  const [endTimeEdit, setEndTimeEdit] = useState(
    draft?.tripBrief.sightseeingEndTime || '20:00'
  );

  if (!draft) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#EBF0E5] text-[#5C6B4B]">
          <Compass className="h-6 w-6" />
        </div>
        <h1 className="mt-4 font-serif text-3xl font-semibold text-[#20231F]">
          No itinerary preview active
        </h1>
        <p className="mt-2 text-sm text-[#777A72]">
          Start on Plan a Trip to select your destination, dates, and
          preferences, then generate your AI-powered schedule.
        </p>
        <Button
          variant="primary"
          className="mt-6"
          onClick={() => navigate('/plan')}
        >
          Go to Plan a Trip
        </Button>
      </div>
    );
  }

  const { itinerary, tripBrief } = draft;
  const activeDay =
    itinerary.days.find((d) => d.dayNumber === activeDayNumber) ||
    itinerary.days[0];

  const updateDraft = (nextItinerary: GeneratedItinerary, nextBrief: TripBriefRequest) => {
    const nextState = { itinerary: nextItinerary, tripBrief: nextBrief };
    setDraft(nextState);
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(nextState));
    } catch {
      // Ignore storage limits
    }
  };

  const handleRegenerateAll = async () => {
    setRevising(true);
    try {
      const updatedBrief: TripBriefRequest = {
        ...tripBrief,
        travelPace: paceEdit,
        sightseeingStartTime: startTimeEdit,
        sightseeingEndTime: endTimeEdit,
      };
      const next = await itineraryService.revise({
        existingItinerary: itinerary,
        tripBrief: updatedBrief,
        scope: 'full',
      });
      updateDraft(next, updatedBrief);
      toast.success('Full itinerary regenerated.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to regenerate.');
    } finally {
      setRevising(false);
    }
  };

  const handleRegenerateDay = async (dayNumber: number) => {
    setRevising(true);
    try {
      const next = await itineraryService.revise({
        existingItinerary: itinerary,
        tripBrief,
        scope: 'day',
        targetDayNumber: dayNumber,
      });
      updateDraft(next, tripBrief);
      toast.success(`Day ${dayNumber} regenerated.`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Unable to regenerate day.'
      );
    } finally {
      setRevising(false);
    }
  };

  const handleRemoveActivity = async (placeId: string) => {
    if (!activeDay) return;
    setRevising(true);
    try {
      const next = await itineraryService.revise({
        existingItinerary: itinerary,
        tripBrief,
        scope: 'activity_remove',
        targetDayNumber: activeDay.dayNumber,
        removePlaceId: placeId,
      });
      updateDraft(next, tripBrief);
      toast.success('Activity removed and day schedule recalculated.');
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Unable to remove activity.'
      );
    } finally {
      setRevising(false);
    }
  };

  const handleApplyPreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    await handleRegenerateAll();
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/plan"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#777A72] hover:text-[#20231F]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Plan a Trip
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <SaveTripButton itinerary={itinerary} tripBrief={tripBrief} />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => navigate('/budget')}
          >
            <Wallet className="h-4 w-4 text-[#8B9B78]" />
            Budget &amp; Expenses
          </Button>
          <Button
            type="button"
            variant={assistantOpen ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setAssistantOpen((prev) => !prev)}
          >
            <MessageSquare className="h-4 w-4 text-[#8B9B78]" />
            {assistantOpen ? 'Hide VEYRA AI' : 'Ask VEYRA AI'}
          </Button>
        </div>
      </div>

      {revising ? (
        <ItineraryGenerationLoader />
      ) : (
        <>
          <ItineraryOverview
            itinerary={itinerary}
            revising={revising}
            onRegenerateAll={handleRegenerateAll}
          />

          {/* Quick Schedule Controls */}
          <form
            onSubmit={handleApplyPreferences}
            className="rounded-2xl border border-[#E8E6DF] bg-white p-4 sm:p-5 shadow-xs flex flex-wrap items-end gap-4"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-[#20231F] mr-2 self-center">
              <Sliders className="h-4 w-4 text-[#8B9B78]" />
              Adjust Pace &amp; Hours:
            </div>

            <div>
              <label
                htmlFor="preview-pace"
                className="mb-1 block text-[11px] text-[#777A72]"
              >
                Travel Pace
              </label>
              <select
                id="preview-pace"
                value={paceEdit}
                onChange={(e) => setPaceEdit(e.target.value as TravelPace)}
                className="rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3 py-2 text-xs text-[#20231F] focus:border-[#8B9B78] focus:outline-none"
              >
                <option value="relaxed">Relaxed</option>
                <option value="balanced">Balanced</option>
                <option value="packed">Packed</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="preview-start"
                className="mb-1 block text-[11px] text-[#777A72]"
              >
                Start Time
              </label>
              <input
                id="preview-start"
                type="time"
                value={startTimeEdit}
                onChange={(e) => setStartTimeEdit(e.target.value)}
                className="rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3 py-2 text-xs text-[#20231F] focus:border-[#8B9B78] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="preview-end"
                className="mb-1 block text-[11px] text-[#777A72]"
              >
                End Time
              </label>
              <input
                id="preview-end"
                type="time"
                value={endTimeEdit}
                onChange={(e) => setEndTimeEdit(e.target.value)}
                className="rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3 py-2 text-xs text-[#20231F] focus:border-[#8B9B78] focus:outline-none"
              />
            </div>

            <Button type="submit" variant="secondary" size="sm">
              Recalculate Itinerary
            </Button>

            <button
              type="button"
              onClick={() => setShowMobileMap((prev) => !prev)}
              className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-[#E8E6DF] bg-[#FAF9F6] px-3.5 py-2 text-xs font-medium text-[#20231F] lg:hidden cursor-pointer"
            >
              <MapIcon className="h-3.5 w-3.5 text-[#8B9B78]" />
              {showMobileMap ? 'Hide Map' : 'Show Day Map'}
            </button>
          </form>

          {/* Day Tabs */}
          <ItineraryDayTabs
            days={itinerary.days}
            activeDayNumber={activeDay.dayNumber}
            onSelectDay={(num) => {
              setActiveDayNumber(num);
              setSelectedActivityId(null);
            }}
          />

          {/* Main Timeline + Day Map */}
          {activeDay && (
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-7">
                <ItineraryTimeline
                  day={activeDay}
                  selectedActivityId={selectedActivityId}
                  revising={revising}
                  onSelectActivity={setSelectedActivityId}
                  onRemoveActivity={handleRemoveActivity}
                  onRegenerateDay={handleRegenerateDay}
                />
              </div>

              <div
                className={`lg:col-span-5 lg:sticky lg:top-24 ${
                  showMobileMap ? 'block' : 'hidden lg:block'
                }`}
              >
                <ItineraryMap
                  day={activeDay}
                  selectedActivityId={selectedActivityId}
                />
              </div>
            </div>
          )}

          {/* Recommendations & Warnings */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <ItineraryRecommendations
              recommendations={itinerary.recommendations}
            />
            <ItineraryWarnings
              warnings={itinerary.validation.warnings}
              errors={itinerary.validation.errors}
            />
          </div>

          {/* Phase 7: Weather Intelligence, Budget Overview & Smart Packing */}
          {weatherForecast && (
            <div className="space-y-4">
              <WeatherAlertsBanner
                alerts={weatherForecast.alerts}
                provider={weatherForecast.provider}
                retrievedAt={weatherForecast.retrievedAt}
              />
              <WeatherOverviewCard forecast={weatherForecast} />
              <WeatherInsightList insights={weatherForecast.dayInsights} />
            </div>
          )}

          {budgetPreview && <BudgetOverview estimate={budgetPreview} />}

          {packingItems.length > 0 && (
            <PackingChecklist items={packingItems} onChange={setPackingItems} />
          )}

          <p className="text-center text-[11px] text-[#777A72]">
            This itinerary is a temporary AI-assisted planning preview and does
            not represent confirmed bookings or ticket reservations.
          </p>
        </>
      )}

      {/* Collapsible VEYRA AI Side Panel (Desktop) / Full-screen Drawer (Mobile) */}
      {assistantOpen && (
        <div className="fixed inset-y-0 right-0 z-50 w-full max-w-md border-l border-[#E8E6DF] bg-[#FAF9F6] p-3 shadow-2xl">
          <AssistantPanel
            activeItinerary={itinerary}
            tripBrief={tripBrief}
            onItineraryUpdated={(updated) => updateDraft(updated, tripBrief)}
            onClose={() => setAssistantOpen(false)}
          />
        </div>
      )}
    </div>
  );
};
