import React from 'react';
import { Globe, Tag } from 'lucide-react';
import type { Place } from '../../types/discovery';

interface PlaceInformationProps {
  place: Place;
}

const PRICE_LABELS: Record<string, string> = {
  PRICE_LEVEL_FREE: 'Free',
  PRICE_LEVEL_INEXPENSIVE: 'Inexpensive ($)',
  PRICE_LEVEL_MODERATE: 'Moderate ($$)',
  PRICE_LEVEL_EXPENSIVE: 'Expensive ($$$)',
  PRICE_LEVEL_VERY_EXPENSIVE: 'Very Expensive ($$$$)',
};

export const PlaceInformation: React.FC<PlaceInformationProps> = ({ place }) => {
  const priceLabel = place.priceLevel ? PRICE_LABELS[place.priceLevel] : null;

  return (
    <div className="space-y-4">
      {place.editorialSummary ? (
        <div className="rounded-xl border border-[#E8E6DF] bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#777A72]">
            Official Overview
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-[#20231F]">
            {place.editorialSummary}
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-[#E8E6DF] bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#777A72]">
            Overview
          </p>
          <p className="mt-1.5 text-xs text-[#777A72]">
            {place.primaryTypeDisplayName
              ? `Categorized by Google Places as ${place.primaryTypeDisplayName}.`
              : 'Detailed editorial description is unavailable for this place.'}
          </p>
        </div>
      )}

      <div className="flex flex-wrap gap-3 text-xs">
        {priceLabel && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E6DF] bg-[#FAF9F6] px-3 py-1.5 text-[#20231F]">
            <Tag className="h-3.5 w-3.5 text-[#8B9B78]" />
            Price Level: <strong>{priceLabel}</strong>
          </span>
        )}

        {place.websiteUri && (
          <a
            href={place.websiteUri}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E6DF] bg-[#FAF9F6] px-3 py-1.5 text-[#20231F] hover:border-[#8B9B78] transition-colors"
          >
            <Globe className="h-3.5 w-3.5 text-[#8B9B78]" />
            Official Website
          </a>
        )}
      </div>
    </div>
  );
};
