import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Heart,
  Loader2,
  Mail,
  Map,
  Plus,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../components/common/Button';
import { DestinationCard as DiscoveryPlaceCard } from '../components/discovery/DestinationCard';
import { PlaceDetailModal } from '../components/discovery/PlaceDetailModal';
import { TripCard } from '../components/trips/TripCard';
import { useAuth } from '../context/AuthContext';
import { useSavedPlaces } from '../hooks/useSavedPlaces';
import { useTrips } from '../hooks/useTrips';
import { accountService, healthService } from '../services/api';
import { discoveryService } from '../services/discoveryService';
import type { HealthStatus } from '../types';
import type { BackendMeResponse } from '../types/auth';
import type { Place } from '../types/discovery';

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { savedPlaceIds, isSaved, toggleSavedPlace } = useSavedPlaces();
  const {
    trips: savedTrips,
    duplicateTrip,
    archiveTrip,
    restoreTrip,
    deleteTrip,
  } = useTrips();

  const [savedPlaces, setSavedPlaces] = useState<Place[]>([]);
  const [loadingSaved, setLoadingSaved] = useState(false);
  const [selectedPlace, setSelectedPlace] = useState<Place | null>(null);
  const [apiHealth, setApiHealth] = useState<HealthStatus | null>(null);
  const [verifiedMe, setVerifiedMe] = useState<BackendMeResponse | null>(null);

  useEffect(() => {
    healthService
      .checkHealth()
      .then((res) => setApiHealth(res.data))
      .catch(() => setApiHealth(null));

    accountService
      .getMe()
      .then((res) => setVerifiedMe(res.data))
      .catch(() => setVerifiedMe(null));
  }, []);

  useEffect(() => {
    let active = true;

    async function loadSaved() {
      if (savedPlaceIds.length === 0) {
        setSavedPlaces([]);
        return;
      }

      setLoadingSaved(true);
      const results = await Promise.allSettled(
        savedPlaceIds.slice(0, 6).map((id) => discoveryService.getPlaceDetails(id))
      );

      if (!active) return;
      const resolved = results
        .filter(
          (r): r is PromiseFulfilledResult<Place> =>
            r.status === 'fulfilled' && Boolean(r.value)
        )
        .map((r) => r.value);

      setSavedPlaces(resolved);
      setLoadingSaved(false);
    }

    loadSaved();
    return () => {
      active = false;
    };
  }, [savedPlaceIds]);

  const fullName =
    profile?.full_name?.trim() ||
    (user?.user_metadata?.full_name as string | undefined)?.trim() ||
    user?.email?.split('@')[0] ||
    'Traveller';

  const firstName = fullName.split(/\s+/)[0];
  const emailVerified = Boolean(user?.email_confirmed_at);

  const profileCompletionFields = [
    Boolean(profile?.full_name?.trim()),
    Boolean(user?.email),
    emailVerified,
  ];
  const completionPct = Math.round(
    (profileCompletionFields.filter(Boolean).length /
      profileCompletionFields.length) *
      100
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      {/* Main Home Dashboard Animated Video Hero */}
      <div className="relative overflow-hidden rounded-3xl border border-[#E8E6DF] bg-[#20231F] p-6 text-white shadow-lg sm:p-10">
        <img
          src="https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1920&q=85"
          alt=""
          aria-hidden="true"
          className="animate-veyra-ken-burns absolute inset-0 h-full w-full object-cover opacity-50"
        />
        <video
          autoPlay
          muted
          loop
          playsInline
          poster="https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1920&q=85"
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover opacity-60"
        >
          <source
            src="https://assets.mixkit.co/videos/preview/mixkit-aerial-view-of-a-winding-road-in-the-mountains-42802-large.mp4"
            type="video/mp4"
          />
        </video>
        <div className="absolute inset-0 bg-gradient-to-r from-[#20231F]/85 via-[#20231F]/60 to-[#20231F]/45" />

        <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-medium text-[#C8D5B9] backdrop-blur-xs">
                <Sparkles className="h-3.5 w-3.5" />
                Traveller Workspace
              </span>
              {apiHealth && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs text-[#FAF9F6] backdrop-blur-xs">
                  <span className="h-2 w-2 rounded-full bg-[#C8D5B9]" />
                  {verifiedMe
                    ? 'API & Token Verified'
                    : `API Connected (${apiHealth.phase})`}
                </span>
              )}
            </div>

            <h1 className="mt-3 font-serif text-3xl font-semibold text-white sm:text-4xl">
              Welcome back, {firstName}
            </h1>
            <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-[#FAF9F6]/85">
              <Mail className="h-4 w-4 text-[#C8D5B9]" />
              <span>{user?.email}</span>
              {emailVerified && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#C8D5B9]">
                  · <CheckCircle2 className="h-3.5 w-3.5" /> Verified
                </span>
              )}
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button
              variant="outline"
              className="border-white/30 bg-white/95 text-[#20231F] hover:bg-white"
              onClick={() => navigate('/explore')}
            >
              <Compass className="h-4 w-4 text-[#8B9B78]" />
              Quick Explore
            </Button>
            <Button
              variant="outline"
              className="border-white/30 bg-white/95 text-[#20231F] hover:bg-white"
              onClick={() => navigate('/profile')}
            >
              <UserCheck className="h-4 w-4 text-[#8B9B78]" />
              Manage Profile
            </Button>
            <Button variant="secondary" onClick={() => navigate('/plan')}>
              <Plus className="h-4 w-4" />
              Plan a Trip
            </Button>
          </div>
        </div>
      </div>

      {/* Account & Profile Overview */}
      <section className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E8E6DF] bg-white p-5 shadow-xs">
          <p className="text-xs font-medium uppercase tracking-wider text-[#777A72]">
            Profile Completion
          </p>
          <p className="mt-2 font-serif text-3xl font-semibold text-[#20231F]">
            {completionPct}%
          </p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#F0EEE8]">
            <div
              className="h-full rounded-full bg-[#8B9B78] transition-all"
              style={{ width: `${completionPct}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-[#E8E6DF] bg-white p-5 shadow-xs">
          <p className="text-xs font-medium uppercase tracking-wider text-[#777A72]">
            Saved Trips
          </p>
          <p className="mt-2 font-serif text-3xl font-semibold text-[#20231F]">
            {savedTrips.length}
          </p>
          <Link
            to="/my-trips"
            className="mt-1 inline-block text-xs font-medium text-[#8B9B78] hover:underline"
          >
            Open My Trips &rarr;
          </Link>
        </div>

        <div className="rounded-2xl border border-[#E8E6DF] bg-white p-5 shadow-xs">
          <p className="text-xs font-medium uppercase tracking-wider text-[#777A72]">
            Saved Places
          </p>
          <p className="mt-2 font-serif text-3xl font-semibold text-[#20231F]">
            {savedPlaceIds.length}
          </p>
          <Link
            to="/saved-places"
            className="mt-1 inline-block text-xs font-medium text-[#8B9B78] hover:underline"
          >
            View Saved Places &rarr;
          </Link>
        </div>

        <div className="rounded-2xl border border-[#E8E6DF] bg-white p-5 shadow-xs">
          <p className="text-xs font-medium uppercase tracking-wider text-[#777A72]">
            Account Status
          </p>
          <p className="mt-2 font-serif text-2xl font-semibold text-[#20231F]">
            {emailVerified ? 'Active' : 'Pending'}
          </p>
          <Link
            to="/profile"
            className="mt-1 inline-block text-xs font-medium text-[#8B9B78] hover:underline"
          >
            View account details &rarr;
          </Link>
        </div>
      </section>

      {/* My Trips Section */}
      <section className="mt-12">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-[#20231F]">
              My Trips
            </h2>
            <p className="mt-1 text-xs text-[#777A72]">
              Your saved and upcoming journeys
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={() => navigate('/my-trips')}>
            View All Trips
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>

        {savedTrips.length > 0 ? (
          <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {savedTrips.slice(0, 3).map((t) => (
              <TripCard
                key={t.id}
                trip={t}
                onDuplicate={duplicateTrip}
                onArchive={archiveTrip}
                onRestore={restoreTrip}
                onRequestDelete={(trip) => {
                  if (window.confirm(`Delete "${trip.title}"?`)) {
                    deleteTrip(trip.id);
                  }
                }}
              />
            ))}
          </div>
        ) : (
          <div className="mt-5 flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#E8E6DF] bg-white px-6 py-14 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#EBF0E5] text-[#5C6B4B]">
              <Map className="h-6 w-6" />
            </div>
            <h3 className="mt-4 font-serif text-2xl font-semibold text-[#20231F]">
              Your next adventure starts here.
            </h3>
            <p className="mt-2 max-w-md text-sm text-[#777A72]">
              Generate an itinerary in Plan a Trip and click Save My Trip to
              manage it here.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button variant="primary" onClick={() => navigate('/plan')}>
                <Plus className="h-4 w-4" />
                Plan Your First Trip
              </Button>
              <Button variant="outline" onClick={() => navigate('/explore')}>
                <Compass className="h-4 w-4 text-[#8B9B78]" />
                Explore Destinations
              </Button>
            </div>
          </div>
        )}
      </section>

      {/* Saved Places Section */}
      <section className="mt-14">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Heart className="h-5 w-5 text-[#8B9B78]" />
            <h2 className="font-serif text-2xl font-semibold text-[#20231F]">
              Saved Places
            </h2>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/saved-places')}
          >
            View All
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>

        {loadingSaved ? (
          <div className="mt-5 flex items-center gap-2 text-xs text-[#777A72]">
            <Loader2 className="h-4 w-4 animate-spin text-[#8B9B78]" />
            Refreshing your saved places...
          </div>
        ) : savedPlaces.length > 0 ? (
          <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {savedPlaces.map((place) => (
              <DiscoveryPlaceCard
                key={place.placeId}
                place={place}
                isSaved={isSaved(place.placeId)}
                onToggleSave={toggleSavedPlace}
                onSelect={setSelectedPlace}
              />
            ))}
          </div>
        ) : (
          <div className="mt-5 rounded-2xl border border-dashed border-[#E8E6DF] bg-white p-10 text-center">
            <p className="text-sm text-[#777A72]">
              {savedPlaceIds.length > 0
                ? 'Saved place IDs found. Connect the server-side Google Places service to load live place details.'
                : 'You haven’t saved any places yet. Discover real-world attractions on Explore.'}
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={() => navigate('/explore')}
            >
              Explore Destinations
            </Button>
          </div>
        )}
      </section>

      <PlaceDetailModal
        place={selectedPlace}
        isSaved={selectedPlace ? isSaved(selectedPlace.placeId) : false}
        onToggleSave={toggleSavedPlace}
        onClose={() => setSelectedPlace(null)}
      />
    </div>
  );
};
