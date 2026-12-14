import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeftRight,
  Calendar,
  Clock,
  Info,
  Navigation,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Button } from '../components/common/Button';
import { ItineraryGenerationLoader } from '../components/itinerary/ItineraryGenerationLoader';
import { LocationSearchField } from '../components/maps/LocationSearchField';
import { TransportModeSelector } from '../components/maps/TransportModeSelector';
import { TravelMap } from '../components/maps/TravelMap';
import { JourneySummaryCard } from '../components/routes/JourneySummaryCard';
import { RouteComparisonPanel } from '../components/routes/RouteComparisonPanel';
import { useAuth } from '../context/AuthContext';
import { itineraryService } from '../services/itineraryService';
import { routesService } from '../services/routesService';
import type { BudgetOption, TravelInterest } from '../types';
import type {
  IndoorOutdoorPreference,
  LocalTransportMode,
  StylePreference,
  TravelPace,
  TripBriefRequest,
} from '../types/itinerary';
import type {
  ModeComparisonResult,
  NormalizedRoute,
  RouteModifiersInput,
  SelectedLocation,
  UserTransportMode,
} from '../types/maps';

const BUDGET_OPTIONS: { value: BudgetOption; desc: string }[] = [
  { value: 'Budget-friendly', desc: 'Smart stays & local transit' },
  { value: 'Moderate', desc: 'Balanced comfort & curation' },
  { value: 'Premium', desc: 'Boutique stays & seamless routes' },
];

const INTEREST_OPTIONS: TravelInterest[] = [
  'Nature',
  'Adventure',
  'Historical places',
  'Food',
  'Shopping',
  'Photography',
  'Relaxation',
];

interface FormErrors {
  origin?: string;
  destination?: string;
  departureDate?: string;
  returnDate?: string;
  travellers?: string;
  interests?: string;
}

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const PlanTripPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const [origin, setOrigin] = useState<SelectedLocation | null>(null);
  const [destination, setDestination] = useState<SelectedLocation | null>(null);

  const [departureDate, setDepartureDate] = useState(
    searchParams.get('departureDate') || getTodayDateString()
  );
  const [returnDate, setReturnDate] = useState('');
  const [departureTime, setDepartureTime] = useState('09:00');
  const [travellers, setTravellers] = useState(
    Number(searchParams.get('travellers')) || 2
  );
  const [selectedMode, setSelectedMode] = useState<UserTransportMode>('car');
  const [compareAll, setCompareAll] = useState(true);
  const [routeModifiers, setRouteModifiers] = useState<RouteModifiersInput>({
    avoidTolls: false,
    avoidHighways: false,
  });

  // Phase 5 Itinerary Preferences
  const [localTransport, setLocalTransport] =
    useState<LocalTransportMode>('mixed');
  const [travelPace, setTravelPace] = useState<TravelPace>('balanced');
  const [sightseeingStartTime, setSightseeingStartTime] = useState('09:00');
  const [sightseeingEndTime, setSightseeingEndTime] = useState('20:00');
  const [foodPreferences, setFoodPreferences] = useState('');
  const [indoorOutdoorPreference, setIndoorOutdoorPreference] =
    useState<IndoorOutdoorPreference>('balanced');
  const [familyOrAdventure, setFamilyOrAdventure] =
    useState<StylePreference>('balanced');

  const [budgetPreference, setBudgetPreference] =
    useState<BudgetOption>('Moderate');
  const [interests, setInterests] = useState<TravelInterest[]>([
    'Nature',
    'Food',
  ]);

  const [errors, setErrors] = useState<FormErrors>({});
  const [calculating, setCalculating] = useState(false);
  const [generatingAi, setGeneratingAi] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [comparisons, setComparisons] = useState<ModeComparisonResult[]>([]);
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const lastQueryKeyRef = useRef<string>('');

  const handleSwapLocations = () => {
    setOrigin(destination);
    setDestination(origin);
    setErrors((prev) => ({
      ...prev,
      origin: undefined,
      destination: undefined,
    }));
  };

  const toggleInterest = (interest: TravelInterest) => {
    setInterests((prev) =>
      prev.includes(interest)
        ? prev.filter((i) => i !== interest)
        : [...prev, interest]
    );
    if (errors.interests) {
      setErrors((prev) => ({ ...prev, interests: undefined }));
    }
  };

  const validate = (): boolean => {
    const next: FormErrors = {};
    const today = getTodayDateString();

    if (!origin) {
      next.origin =
        'Please search and select a verified starting location from the suggestions.';
    }
    if (!destination) {
      next.destination =
        'Please search and select a verified destination from the suggestions.';
    }
    if (origin && destination && origin.placeId === destination.placeId) {
      next.destination = 'Destination must be different from your starting location.';
    }
    if (!departureDate) {
      next.departureDate = 'Please select a departure date.';
    } else if (departureDate < today) {
      next.departureDate = 'Departure date cannot be in the past.';
    }
    if (!returnDate) {
      next.returnDate = 'Please select a return date.';
    } else if (departureDate && returnDate < departureDate) {
      next.returnDate = 'Return date must be on or after departure date.';
    }
    if (!travellers || travellers < 1) {
      next.travellers = 'At least 1 traveller is required.';
    }
    if (interests.length === 0) {
      next.interests = 'Select at least one travel interest.';
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleCalculateJourney = async (e: React.FormEvent) => {
    e.preventDefault();
    if (calculating) return;

    if (!validate() || !origin || !destination) {
      toast.error('Please review the highlighted fields.');
      return;
    }

    // Build timezone-aware ISO 8601 timestamp from local date + time
    const localDateTime = new Date(`${departureDate}T${departureTime || '09:00'}:00`);
    const now = new Date();
    const effectiveDeparture =
      localDateTime < now
        ? new Date(now.getTime() + 5 * 60 * 1000).toISOString()
        : localDateTime.toISOString();

    const requestedModes: UserTransportMode[] = compareAll
      ? ['car', 'bus', 'train']
      : [selectedMode];

    const queryKey = JSON.stringify({
      o: origin.placeId,
      d: destination.placeId,
      m: requestedModes,
      t: effectiveDeparture.slice(0, 16),
      mod: routeModifiers,
    });

    if (queryKey === lastQueryKeyRef.current && comparisons.length > 0) {
      toast('Showing already calculated routes for this selection.', {
        icon: '🗺️',
      });
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setCalculating(true);
    setRouteError(null);

    try {
      const results = await routesService.compareModes(
        {
          origin,
          destination,
          requestedModes,
          departureTime: effectiveDeparture,
          routeModifiers,
        },
        controller.signal
      );

      setComparisons(results);
      lastQueryKeyRef.current = queryKey;

      const preferred =
        results.find((r) => r.mode === selectedMode && r.routes.length > 0) ||
        results.find((r) => r.routes.length > 0);

      if (preferred && preferred.routes[0]) {
        setSelectedMode(preferred.mode);
        setSelectedRouteId(preferred.routes[0].routeId);
        toast.success('Journey routes calculated.');
      } else {
        setSelectedRouteId(null);
        toast('No routes were available for the selected options.', {
          icon: '⚠️',
        });
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'CanceledError') return;
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to calculate routes right now.';
      setRouteError(msg);
      toast.error(msg);
    } finally {
      setCalculating(false);
    }
  };

  const activeModeResult = useMemo(
    () => comparisons.find((c) => c.mode === selectedMode) || comparisons[0],
    [comparisons, selectedMode]
  );

  const activeRoutes = activeModeResult?.routes || [];
  const selectedRoute: NormalizedRoute | null = useMemo(
    () =>
      activeRoutes.find((r) => r.routeId === selectedRouteId) ||
      activeRoutes[0] ||
      null,
    [activeRoutes, selectedRouteId]
  );

  const handleGenerateItinerary = async () => {
    if (generatingAi) return;
    if (!validate() || !origin || !destination) {
      toast.error('Please review the highlighted fields.');
      return;
    }

    if (!isAuthenticated) {
      toast('Please sign in to generate your personalized AI itinerary.', {
        icon: '🔐',
      });
      navigate('/login', { state: { from: { pathname: '/plan' } } });
      return;
    }

    const tripBrief: TripBriefRequest = {
      origin,
      destination,
      departureDate,
      returnDate,
      travellers,
      intercityTransport: selectedMode,
      localTransport,
      budgetPreference,
      interests,
      travelPace,
      sightseeingStartTime,
      sightseeingEndTime,
      foodPreferences: foodPreferences.trim() || undefined,
      indoorOutdoorPreference,
      familyOrAdventure,
      mustIncludePlaceIds: [],
      excludePlaceIds: [],
      intercityDepartureTime: departureDate
        ? new Date(`${departureDate}T${departureTime || '09:00'}:00`).toISOString()
        : undefined,
      intercityDurationSeconds: selectedRoute?.durationSeconds ?? undefined,
    };

    setGeneratingAi(true);
    try {
      const itinerary = await itineraryService.generate(tripBrief);
      toast.success('AI itinerary generated.');
      navigate('/itinerary/preview', {
        state: { itinerary, tripBrief },
      });
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : 'Unable to generate itinerary right now.'
      );
    } finally {
      setGeneratingAi(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      {/* Header */}
      <div className="max-w-2xl">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#E8E6DF] bg-white px-3.5 py-1 text-xs font-medium text-[#5C6B4B]">
          <Sparkles className="h-3.5 w-3.5 text-[#8B9B78]" />
          Smart Transportation &amp; Interactive Maps
        </div>
        <h1 className="mt-3 font-serif text-4xl font-semibold text-[#20231F] sm:text-5xl">
          Plan a Trip
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#777A72] sm:text-base">
          Select verified locations, compare driving and public transit routes,
          and inspect your journey on an interactive map.
        </p>
      </div>

      {/* Form Card */}
      <form
        onSubmit={handleCalculateJourney}
        noValidate
        className="mt-8 rounded-2xl border border-[#E8E6DF] bg-white p-6 shadow-xs sm:p-8 space-y-8"
      >
        {/* 1. Locations */}
        <div>
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-serif text-xl font-semibold text-[#20231F]">
              1. Locations
            </h2>
            <button
              type="button"
              onClick={handleSwapLocations}
              aria-label="Swap origin and destination"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E6DF] bg-[#FAF9F6] px-3 py-1.5 text-xs font-medium text-[#20231F] hover:border-[#8B9B78] transition-colors cursor-pointer"
            >
              <ArrowLeftRight className="h-3.5 w-3.5 text-[#8B9B78]" />
              Swap
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2">
            <LocationSearchField
              id="plan-origin"
              label="Starting Location"
              placeholder="Search city, airport, or railway station..."
              kind="origin"
              value={origin}
              initialQuery={searchParams.get('origin') || ''}
              error={errors.origin}
              onChange={(loc) => {
                setOrigin(loc);
                if (errors.origin) setErrors({ ...errors, origin: undefined });
              }}
            />

            <LocationSearchField
              id="plan-destination"
              label="Destination"
              placeholder="Search city, airport, or railway station..."
              kind="destination"
              value={destination}
              initialQuery={searchParams.get('destination') || ''}
              error={errors.destination}
              onChange={(loc) => {
                setDestination(loc);
                if (errors.destination) {
                  setErrors({ ...errors, destination: undefined });
                }
              }}
            />
          </div>
        </div>

        {/* 2. Dates, Time & Travellers */}
        <div className="border-t border-[#E8E6DF] pt-7">
          <h2 className="font-serif text-xl font-semibold text-[#20231F]">
            2. Dates, Departure Time &amp; Travellers
          </h2>

          <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                htmlFor="plan-departure"
                className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[#20231F]"
              >
                <Calendar className="h-3.5 w-3.5 text-[#8B9B78]" />
                Departure Date
              </label>
              <input
                id="plan-departure"
                type="date"
                min={getTodayDateString()}
                value={departureDate}
                onChange={(e) => {
                  setDepartureDate(e.target.value);
                  setErrors({ ...errors, departureDate: undefined });
                }}
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#20231F] bg-[#FAF9F6] focus:bg-white focus:outline-none ${
                  errors.departureDate
                    ? 'border-red-400 focus:border-red-500'
                    : 'border-[#E8E6DF] focus:border-[#8B9B78]'
                }`}
              />
              {errors.departureDate && (
                <p className="mt-1 text-xs text-red-600">{errors.departureDate}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="plan-return"
                className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[#20231F]"
              >
                <Calendar className="h-3.5 w-3.5 text-[#8B9B78]" />
                Return Date
              </label>
              <input
                id="plan-return"
                type="date"
                min={departureDate || getTodayDateString()}
                value={returnDate}
                onChange={(e) => {
                  setReturnDate(e.target.value);
                  setErrors({ ...errors, returnDate: undefined });
                }}
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#20231F] bg-[#FAF9F6] focus:bg-white focus:outline-none ${
                  errors.returnDate
                    ? 'border-red-400 focus:border-red-500'
                    : 'border-[#E8E6DF] focus:border-[#8B9B78]'
                }`}
              />
              {errors.returnDate && (
                <p className="mt-1 text-xs text-red-600">{errors.returnDate}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="plan-departure-time"
                className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[#20231F]"
              >
                <Clock className="h-3.5 w-3.5 text-[#8B9B78]" />
                Preferred Departure Time
              </label>
              <input
                id="plan-departure-time"
                type="time"
                value={departureTime}
                onChange={(e) => setDepartureTime(e.target.value)}
                className="w-full rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#20231F] focus:border-[#8B9B78] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="plan-travellers"
                className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[#20231F]"
              >
                <Users className="h-3.5 w-3.5 text-[#8B9B78]" />
                Travellers
              </label>
              <input
                id="plan-travellers"
                type="number"
                min={1}
                max={20}
                value={travellers}
                onChange={(e) => {
                  setTravellers(Number(e.target.value));
                  setErrors({ ...errors, travellers: undefined });
                }}
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#20231F] bg-[#FAF9F6] focus:bg-white focus:outline-none ${
                  errors.travellers
                    ? 'border-red-400 focus:border-red-500'
                    : 'border-[#E8E6DF] focus:border-[#8B9B78]'
                }`}
              />
              {errors.travellers && (
                <p className="mt-1 text-xs text-red-600">{errors.travellers}</p>
              )}
            </div>
          </div>
        </div>

        {/* 3. Transportation Mode */}
        <div className="border-t border-[#E8E6DF] pt-7 space-y-5">
          <h2 className="font-serif text-xl font-semibold text-[#20231F]">
            3. Transportation &amp; Route Preferences
          </h2>

          <TransportModeSelector
            selectedMode={selectedMode}
            compareAll={compareAll}
            onSelectMode={setSelectedMode}
            onToggleCompareAll={setCompareAll}
          />

          <div className="flex flex-wrap gap-5 text-xs text-[#777A72]">
            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={Boolean(routeModifiers.avoidTolls)}
                onChange={(e) =>
                  setRouteModifiers((prev) => ({
                    ...prev,
                    avoidTolls: e.target.checked,
                  }))
                }
                className="h-4 w-4 rounded border-[#E8E6DF] accent-[#8B9B78]"
              />
              Avoid tolls (Car)
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={Boolean(routeModifiers.avoidHighways)}
                onChange={(e) =>
                  setRouteModifiers((prev) => ({
                    ...prev,
                    avoidHighways: e.target.checked,
                  }))
                }
                className="h-4 w-4 rounded border-[#E8E6DF] accent-[#8B9B78]"
              />
              Avoid highways (Car)
            </label>
          </div>
        </div>

        {/* 4. Local Pace & Scheduling Preferences (Phase 5) */}
        <div className="border-t border-[#E8E6DF] pt-7 space-y-5">
          <h2 className="font-serif text-xl font-semibold text-[#20231F]">
            4. Local Pace &amp; Scheduling Preferences
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                htmlFor="plan-pace"
                className="mb-1.5 block text-xs font-medium text-[#20231F]"
              >
                Travel Pace
              </label>
              <select
                id="plan-pace"
                value={travelPace}
                onChange={(e) => setTravelPace(e.target.value as TravelPace)}
                className="w-full rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#20231F] focus:border-[#8B9B78] focus:bg-white focus:outline-none"
              >
                <option value="relaxed">Relaxed (2–3 stops/day)</option>
                <option value="balanced">Balanced (3–4 stops/day)</option>
                <option value="packed">Packed (4–5 stops/day)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="plan-local-transport"
                className="mb-1.5 block text-xs font-medium text-[#20231F]"
              >
                Local Transport (In-City)
              </label>
              <select
                id="plan-local-transport"
                value={localTransport}
                onChange={(e) =>
                  setLocalTransport(e.target.value as LocalTransportMode)
                }
                className="w-full rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#20231F] focus:border-[#8B9B78] focus:bg-white focus:outline-none"
              >
                <option value="mixed">Mixed (Walk + Transit/Cab)</option>
                <option value="walking">Walking</option>
                <option value="public_transit">Public Transit</option>
                <option value="car_taxi">Car or Taxi</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="plan-sightseeing-start"
                className="mb-1.5 block text-xs font-medium text-[#20231F]"
              >
                Sightseeing Start
              </label>
              <input
                id="plan-sightseeing-start"
                type="time"
                value={sightseeingStartTime}
                onChange={(e) => setSightseeingStartTime(e.target.value)}
                className="w-full rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#20231F] focus:border-[#8B9B78] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="plan-sightseeing-end"
                className="mb-1.5 block text-xs font-medium text-[#20231F]"
              >
                Sightseeing End
              </label>
              <input
                id="plan-sightseeing-end"
                type="time"
                value={sightseeingEndTime}
                onChange={(e) => setSightseeingEndTime(e.target.value)}
                className="w-full rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#20231F] focus:border-[#8B9B78] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="plan-food-pref"
                className="mb-1.5 block text-xs font-medium text-[#20231F]"
              >
                Food Preferences (optional)
              </label>
              <input
                id="plan-food-pref"
                type="text"
                value={foodPreferences}
                onChange={(e) => setFoodPreferences(e.target.value)}
                placeholder="e.g. Vegetarian, local street food"
                className="w-full rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#20231F] focus:border-[#8B9B78] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="plan-indoor-outdoor"
                className="mb-1.5 block text-xs font-medium text-[#20231F]"
              >
                Indoor / Outdoor
              </label>
              <select
                id="plan-indoor-outdoor"
                value={indoorOutdoorPreference}
                onChange={(e) =>
                  setIndoorOutdoorPreference(
                    e.target.value as IndoorOutdoorPreference
                  )
                }
                className="w-full rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#20231F] focus:border-[#8B9B78] focus:bg-white focus:outline-none"
              >
                <option value="balanced">Balanced Mix</option>
                <option value="outdoor">Prefer Outdoor</option>
                <option value="indoor">Prefer Indoor</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="plan-style"
                className="mb-1.5 block text-xs font-medium text-[#20231F]"
              >
                Trip Style
              </label>
              <select
                id="plan-style"
                value={familyOrAdventure}
                onChange={(e) =>
                  setFamilyOrAdventure(e.target.value as StylePreference)
                }
                className="w-full rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#20231F] focus:border-[#8B9B78] focus:bg-white focus:outline-none"
              >
                <option value="balanced">Balanced</option>
                <option value="family">Family-friendly</option>
                <option value="adventure">Adventure-oriented</option>
              </select>
            </div>
          </div>
        </div>

        {/* 5. Budget & Travel Interests (Preserved from Phase 1) */}
        <div className="border-t border-[#E8E6DF] pt-7 space-y-6">
          <h2 className="font-serif text-xl font-semibold text-[#20231F]">
            5. Budget &amp; Travel Interests
          </h2>

          <div>
            <p className="flex items-center gap-1.5 text-xs font-medium text-[#777A72]">
              <Wallet className="h-3.5 w-3.5 text-[#8B9B78]" />
              Budget Preference
            </p>
            <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {BUDGET_OPTIONS.map((option) => {
                const selected = budgetPreference === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setBudgetPreference(option.value)}
                    className={`rounded-xl border p-4 text-left transition-all cursor-pointer ${
                      selected
                        ? 'border-[#8B9B78] bg-[#EBF0E5]'
                        : 'border-[#E8E6DF] bg-[#FAF9F6] hover:border-[#8B9B78]/60'
                    }`}
                  >
                    <p className="text-sm font-semibold text-[#20231F]">
                      {option.value}
                    </p>
                    <p className="mt-1 text-xs text-[#777A72]">{option.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-[#777A72]">
              Travel Interests
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2.5">
              {INTEREST_OPTIONS.map((interest) => {
                const selected = interests.includes(interest);
                return (
                  <button
                    key={interest}
                    type="button"
                    onClick={() => toggleInterest(interest)}
                    className={`rounded-full px-4 py-2 text-xs font-medium transition-all cursor-pointer ${
                      selected
                        ? 'bg-[#20231F] text-[#FAF9F6]'
                        : 'border border-[#E8E6DF] bg-[#FAF9F6] text-[#777A72] hover:border-[#8B9B78] hover:text-[#20231F]'
                    }`}
                  >
                    {interest}
                  </button>
                );
              })}
            </div>
            {errors.interests && (
              <p className="mt-2 text-xs text-red-600">{errors.interests}</p>
            )}
          </div>
        </div>

        {/* Submit */}
        <div className="border-t border-[#E8E6DF] pt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 text-xs text-[#777A72] max-w-md">
            <Info className="h-4 w-4 shrink-0 text-[#8B9B78] mt-0.5" />
            <span>
              Calculate intercity routes for free as a guest, or sign in to
              generate your personalized AI day-wise itinerary.
            </span>
          </div>

          <div className="flex flex-wrap gap-3 shrink-0">
            <Button
              type="submit"
              variant="outline"
              size="lg"
              disabled={calculating || generatingAi}
            >
              <Navigation className="h-4 w-4 text-[#8B9B78]" />
              {calculating ? 'Calculating...' : 'Calculate My Journey'}
            </Button>

            <Button
              type="button"
              variant="primary"
              size="lg"
              disabled={generatingAi || calculating}
              onClick={handleGenerateItinerary}
            >
              <Sparkles className="h-4 w-4 text-[#C8D5B9]" />
              {generatingAi ? 'Generating Itinerary...' : 'Generate AI Itinerary'}
            </Button>
          </div>
        </div>
      </form>

      {generatingAi && (
        <div className="mt-10">
          <ItineraryGenerationLoader />
        </div>
      )}

      {/* Loading Skeleton */}
      {calculating && (
        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-6 space-y-4">
            <div className="h-24 animate-pulse rounded-2xl bg-[#F0EEE8]" />
            <div className="h-40 animate-pulse rounded-2xl bg-[#F0EEE8]" />
          </div>
          <div className="lg:col-span-6 h-[380px] animate-pulse rounded-2xl bg-[#F0EEE8]" />
        </div>
      )}

      {/* API Error Banner */}
      {!calculating && routeError && (
        <div className="mt-8 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/75 p-5 text-sm text-amber-900">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
          <div>
            <p className="font-semibold">Unable to calculate routes</p>
            <p className="mt-1 text-xs text-amber-800">{routeError}</p>
          </div>
        </div>
      )}

      {/* Results: Comparison + Interactive Map */}
      {!calculating && comparisons.length > 0 && origin && destination && (
        <section className="mt-10 space-y-6" aria-label="Route results and map">
          {selectedRoute && (
            <JourneySummaryCard
              origin={origin}
              destination={destination}
              route={selectedRoute}
            />
          )}

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-6">
              <RouteComparisonPanel
                comparisons={comparisons}
                activeMode={selectedMode}
                selectedRouteId={selectedRoute?.routeId || null}
                onChangeMode={(mode) => {
                  setSelectedMode(mode);
                  const found = comparisons.find((c) => c.mode === mode);
                  setSelectedRouteId(found?.routes[0]?.routeId || null);
                }}
                onSelectRoute={(route) => setSelectedRouteId(route.routeId)}
              />
            </div>

            <div className="lg:col-span-6 lg:sticky lg:top-24">
              <TravelMap
                origin={origin}
                destination={destination}
                routes={activeRoutes}
                selectedRouteId={selectedRoute?.routeId || null}
              />
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
