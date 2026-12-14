import React, { useState } from 'react';
import {
  AlertCircle,
  LayoutGrid,
  Map as MapIcon,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
} from 'lucide-react';
import { Button } from '../components/common/Button';
import { DestinationCard } from '../components/discovery/DestinationCard';
import { DestinationFilters } from '../components/discovery/DestinationFilters';
import { DestinationGrid } from '../components/discovery/DestinationGrid';
import { DiscoveryMap } from '../components/discovery/DiscoveryMap';
import { PlaceDetailModal } from '../components/discovery/PlaceDetailModal';
import { LocationSearchField } from '../components/maps/LocationSearchField';
import { useDiscovery } from '../hooks/useDiscovery';
import { useSavedPlaces } from '../hooks/useSavedPlaces';
import type { DiscoveryCategoryId, Place } from '../types/discovery';

export const ExplorePage: React.FC = () => {
  const {
    selectedDestination,
    setSelectedDestination,
    generalQuery,
    setGeneralQuery,
    filters,
    setFilters,
    filteredPlaces,
    localFinds,
    nextPageToken,
    hasSearched,
    loading,
    loadingMore,
    error,
    runSearch,
    resetAll,
  } = useDiscovery();

  const { isSaved, toggleSavedPlace } = useSavedPlaces();

  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [selectedPlace, setSelectedPlace] = useState<Place | null>(null);
  const [highlightedPlaceId, setHighlightedPlaceId] = useState<string | null>(
    null
  );

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runSearch();
  };

  const handleCategoryChange = (cat: DiscoveryCategoryId) => {
    setFilters((prev) => ({ ...prev, category: cat }));
    if (selectedDestination || generalQuery.trim()) {
      runSearch({ category: cat });
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      {/* Top Section */}
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#8B9B78]">
            Real-World Destination Discovery
          </p>
          <h1 className="mt-2 font-serif text-4xl font-semibold text-[#20231F] sm:text-5xl">
            Find Your Next Adventure.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#777A72] sm:text-base">
            Discover extraordinary places, local experiences and destinations
            worth exploring.
          </p>
        </div>

        {/* View Switcher */}
        <div className="inline-flex rounded-full border border-[#E8E6DF] bg-white p-1 self-start">
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition-colors cursor-pointer ${
              viewMode === 'list'
                ? 'bg-[#20231F] text-[#FAF9F6]'
                : 'text-[#777A72] hover:text-[#20231F]'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            List View
          </button>
          <button
            type="button"
            onClick={() => setViewMode('map')}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition-colors cursor-pointer ${
              viewMode === 'map'
                ? 'bg-[#20231F] text-[#FAF9F6]'
                : 'text-[#777A72] hover:text-[#20231F]'
            }`}
          >
            <MapIcon className="h-3.5 w-3.5" />
            Map View
          </button>
        </div>
      </div>

      {/* Search & Filters Card */}
      <form
        onSubmit={handleSearchSubmit}
        className="mt-8 rounded-2xl border border-[#E8E6DF] bg-white p-5 sm:p-6 shadow-xs space-y-5"
      >
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-5">
            <LocationSearchField
              id="explore-destination"
              label="Destination City or Region"
              placeholder="Search city or region (e.g. Hyderabad, Goa, Munnar)..."
              kind="destination"
              value={selectedDestination}
              onChange={(loc) => {
                setSelectedDestination(loc);
                if (loc) {
                  runSearch({ destination: loc });
                }
              }}
            />
          </div>

          <div className="lg:col-span-5">
            <label
              htmlFor="explore-query"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[#20231F]"
            >
              <Search className="h-3.5 w-3.5 text-[#8B9B78]" />
              General Place Search (optional)
            </label>
            <input
              id="explore-query"
              name="query"
              type="text"
              value={generalQuery}
              onChange={(e) => setGeneralQuery(e.target.value)}
              placeholder="e.g. waterfalls near Araku Valley, cafes near Charminar..."
              className="w-full rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#20231F] placeholder:text-[#777A72]/65 focus:border-[#8B9B78] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="lg:col-span-2 flex gap-2">
            <Button
              type="submit"
              variant="primary"
              disabled={loading}
              className="w-full py-2.5"
            >
              <Search className="h-4 w-4" />
              Search
            </Button>
          </div>
        </div>

        <DestinationFilters
          filters={filters}
          hasDestinationCoords={Boolean(selectedDestination)}
          onSelectCategory={handleCategoryChange}
          onChangeFilters={setFilters}
        />

        {(hasSearched || generalQuery || filters.category !== 'all') && (
          <div className="flex items-center justify-between border-t border-[#E8E6DF] pt-3 text-xs text-[#777A72]">
            <span>
              Showing{' '}
              <strong className="text-[#20231F]">{filteredPlaces.length}</strong>{' '}
              {filteredPlaces.length === 1 ? 'place' : 'places'}
            </span>
            <button
              type="button"
              onClick={resetAll}
              className="inline-flex items-center gap-1.5 font-medium text-[#20231F] hover:text-[#8B9B78] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset filters
            </button>
          </div>
        )}
      </form>

      {/* Error State with Retry */}
      {error && (
        <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50/75 p-5 text-sm text-amber-900 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <div>
              <p className="font-semibold">Discovery search issue</p>
              <p className="mt-0.5 text-xs text-amber-800">{error}</p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => runSearch()}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </Button>
        </div>
      )}

      {/* Results Area: List or Map */}
      <div className="mt-8">
        {viewMode === 'map' ? (
          <DiscoveryMap
            destination={selectedDestination}
            places={filteredPlaces}
            highlightedPlaceId={highlightedPlaceId}
            onSelectPlaceDetails={setSelectedPlace}
            onHighlightPlace={setHighlightedPlaceId}
          />
        ) : (
          <DestinationGrid
            places={filteredPlaces}
            loading={loading}
            hasSearched={hasSearched}
            highlightedPlaceId={highlightedPlaceId}
            isSaved={isSaved}
            onToggleSave={toggleSavedPlace}
            onSelectPlace={setSelectedPlace}
            onHoverPlace={setHighlightedPlaceId}
            onReset={resetAll}
          />
        )}
      </div>

      {/* Pagination / Load More */}
      {nextPageToken && !loading && (
        <div className="mt-8 flex justify-center">
          <Button
            type="button"
            variant="outline"
            disabled={loadingMore}
            onClick={() =>
              runSearch({ pageToken: nextPageToken, append: true })
            }
          >
            {loadingMore ? 'Loading more places...' : 'Load More Places'}
          </Button>
        </div>
      )}

      {/* Local Finds Section */}
      {localFinds.length > 0 && !loading && (
        <section className="mt-14 border-t border-[#E8E6DF] pt-12">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[#8B9B78]" />
            <h2 className="font-serif text-2xl font-semibold text-[#20231F]">
              Local Finds
            </h2>
          </div>
          <p className="mt-1 text-xs text-[#777A72]">
            Nearby parks, cafes, markets, and cultural spots surfaced from your
            current search.
          </p>

          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
            {localFinds.map((place) => (
              <DestinationCard
                key={place.placeId}
                place={place}
                isSaved={isSaved(place.placeId)}
                onToggleSave={toggleSavedPlace}
                onSelect={setSelectedPlace}
              />
            ))}
          </div>
        </section>
      )}

      <PlaceDetailModal
        place={selectedPlace}
        isSaved={selectedPlace ? isSaved(selectedPlace.placeId) : false}
        onToggleSave={toggleSavedPlace}
        onClose={() => setSelectedPlace(null)}
      />
    </div>
  );
};
