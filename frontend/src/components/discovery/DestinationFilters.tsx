import React from 'react';
import { SlidersHorizontal } from 'lucide-react';
import type {
  DiscoveryCategoryId,
  DiscoveryFilterState,
  DiscoverySortOption,
} from '../../types/discovery';

export const DISCOVERY_CATEGORIES: { id: DiscoveryCategoryId; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'nature', label: 'Nature' },
  { id: 'adventure', label: 'Adventure' },
  { id: 'historical', label: 'Historical' },
  { id: 'beaches', label: 'Beaches' },
  { id: 'food_and_culture', label: 'Food & Culture' },
  { id: 'shopping', label: 'Shopping' },
];

interface DestinationFiltersProps {
  filters: DiscoveryFilterState;
  hasDestinationCoords: boolean;
  onSelectCategory: (cat: DiscoveryCategoryId) => void;
  onChangeFilters: (next: DiscoveryFilterState) => void;
}

export const DestinationFilters: React.FC<DestinationFiltersProps> = ({
  filters,
  hasDestinationCoords,
  onSelectCategory,
  onChangeFilters,
}) => {
  return (
    <div className="space-y-4">
      {/* Category Pills */}
      <div
        className="flex flex-wrap gap-2"
        role="group"
        aria-label="Discovery categories"
      >
        {DISCOVERY_CATEGORIES.map((cat) => {
          const active = filters.category === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(cat.id)}
              className={`rounded-full px-4 py-2 text-xs font-medium transition-all cursor-pointer ${
                active
                  ? 'bg-[#20231F] text-[#FAF9F6] shadow-xs'
                  : 'border border-[#E8E6DF] bg-[#FAF9F6] text-[#777A72] hover:border-[#8B9B78] hover:text-[#20231F]'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Secondary Filters & Sorting */}
      <div className="grid grid-cols-1 gap-3 border-t border-[#E8E6DF] pt-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label
            htmlFor="filter-keyword"
            className="mb-1 flex items-center gap-1 text-[11px] font-medium text-[#777A72]"
          >
            <SlidersHorizontal className="h-3 w-3 text-[#8B9B78]" />
            Filter loaded results
          </label>
          <input
            id="filter-keyword"
            type="text"
            value={filters.keyword}
            onChange={(e) =>
              onChangeFilters({ ...filters, keyword: e.target.value })
            }
            placeholder="Keyword in name or address..."
            className="w-full rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3 py-2 text-xs text-[#20231F] focus:border-[#8B9B78] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="filter-rating"
            className="mb-1 block text-[11px] font-medium text-[#777A72]"
          >
            Minimum Rating
          </label>
          <select
            id="filter-rating"
            value={filters.minRating}
            onChange={(e) =>
              onChangeFilters({
                ...filters,
                minRating: Number(e.target.value),
              })
            }
            className="w-full rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3 py-2 text-xs text-[#20231F] focus:border-[#8B9B78] focus:bg-white focus:outline-none"
          >
            <option value={0}>Any rating</option>
            <option value={3.5}>3.5+ stars</option>
            <option value={4}>4.0+ stars</option>
            <option value={4.5}>4.5+ stars</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-distance"
            className="mb-1 block text-[11px] font-medium text-[#777A72]"
          >
            Max Distance {hasDestinationCoords ? '' : '(select destination)'}
          </label>
          <select
            id="filter-distance"
            disabled={!hasDestinationCoords}
            value={filters.maxDistanceKm ?? ''}
            onChange={(e) =>
              onChangeFilters({
                ...filters,
                maxDistanceKm: e.target.value ? Number(e.target.value) : null,
              })
            }
            className="w-full rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3 py-2 text-xs text-[#20231F] disabled:opacity-50 focus:border-[#8B9B78] focus:bg-white focus:outline-none"
          >
            <option value="">Default (15 km)</option>
            <option value={5}>Within 5 km</option>
            <option value={10}>Within 10 km</option>
            <option value={25}>Within 25 km</option>
            <option value={50}>Within 50 km</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-sort"
            className="mb-1 block text-[11px] font-medium text-[#777A72]"
          >
            Sort Loaded Results
          </label>
          <select
            id="filter-sort"
            value={filters.sortBy}
            onChange={(e) =>
              onChangeFilters({
                ...filters,
                sortBy: e.target.value as DiscoverySortOption,
              })
            }
            className="w-full rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3 py-2 text-xs text-[#20231F] focus:border-[#8B9B78] focus:bg-white focus:outline-none"
          >
            <option value="relevance">Relevance</option>
            <option value="rating">Highest Rated</option>
            <option value="distance" disabled={!hasDestinationCoords}>
              Closest Distance {!hasDestinationCoords ? '(needs destination)' : ''}
            </option>
          </select>
        </div>
      </div>
    </div>
  );
};
