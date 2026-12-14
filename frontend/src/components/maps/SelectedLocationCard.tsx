import React from 'react';
import { CheckCircle2, MapPin, X } from 'lucide-react';
import type { SelectedLocation } from '../../types/maps';

interface SelectedLocationCardProps {
  label: string;
  location: SelectedLocation;
  onClear: () => void;
}

export const SelectedLocationCard: React.FC<SelectedLocationCardProps> = ({
  label,
  location,
  onClear,
}) => {
  return (
    <div className="flex items-start justify-between gap-3 rounded-xl border border-[#8B9B78]/50 bg-[#EBF0E5]/45 px-3.5 py-2.5">
      <div className="flex items-start gap-2.5 min-w-0">
        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#5C6B4B]" />
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5C6B4B]">
              {label} Verified
            </span>
            <CheckCircle2 className="h-3.5 w-3.5 text-[#5C6B4B]" />
          </div>
          <p className="truncate text-sm font-medium text-[#20231F]">
            {location.name}
          </p>
          <p className="truncate text-xs text-[#777A72]">
            {location.formattedAddress}
          </p>
          <p className="mt-0.5 text-[11px] text-[#777A72]">
            {location.latitude.toFixed(4)}, {location.longitude.toFixed(4)}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onClear}
        aria-label={`Clear selected ${label}`}
        className="rounded-full p-1 text-[#777A72] hover:bg-white hover:text-[#20231F] transition-colors cursor-pointer"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
};
