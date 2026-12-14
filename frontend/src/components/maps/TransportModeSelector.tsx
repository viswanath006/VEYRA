import React from 'react';
import { Bus, Car, Check, Train } from 'lucide-react';
import type { UserTransportMode } from '../../types/maps';

interface TransportModeSelectorProps {
  selectedMode: UserTransportMode;
  compareAll: boolean;
  onSelectMode: (mode: UserTransportMode) => void;
  onToggleCompareAll: (compare: boolean) => void;
}

const MODES: {
  id: UserTransportMode;
  label: string;
  subtitle: string;
  icon: React.ElementType;
}[] = [
  {
    id: 'car',
    label: 'Car',
    subtitle: 'Traffic-aware driving & alternatives',
    icon: Car,
  },
  {
    id: 'bus',
    label: 'Bus',
    subtitle: 'Public bus & transit connections',
    icon: Bus,
  },
  {
    id: 'train',
    label: 'Train',
    subtitle: 'Rail, metro & station transfers',
    icon: Train,
  },
];

export const TransportModeSelector: React.FC<TransportModeSelectorProps> = ({
  selectedMode,
  compareAll,
  onSelectMode,
  onToggleCompareAll,
}) => {
  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs font-medium text-[#777A72]">
          Primary Transportation Mode
        </p>
        <label className="inline-flex items-center gap-2 text-xs font-medium text-[#20231F] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={compareAll}
            onChange={(e) => onToggleCompareAll(e.target.checked)}
            className="h-4 w-4 rounded border-[#E8E6DF] accent-[#8B9B78]"
          />
          Compare Car, Bus &amp; Train together
        </label>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {MODES.map(({ id, label, subtitle, icon: Icon }) => {
          const active = selectedMode === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectMode(id)}
              aria-pressed={active}
              className={`relative flex items-start gap-3 rounded-xl border p-4 text-left transition-all cursor-pointer ${
                active
                  ? 'border-[#8B9B78] bg-[#EBF0E5]/70 shadow-xs'
                  : 'border-[#E8E6DF] bg-[#FAF9F6] hover:border-[#8B9B78]/60 hover:bg-white'
              }`}
            >
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                  active
                    ? 'bg-[#20231F] text-[#FAF9F6]'
                    : 'bg-white text-[#8B9B78] border border-[#E8E6DF]'
                }`}
              >
                <Icon className="h-4.5 w-4.5" />
              </span>

              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[#20231F]">{label}</p>
                <p className="mt-0.5 text-xs text-[#777A72]">{subtitle}</p>
              </div>

              {active && (
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#8B9B78] text-white">
                  <Check className="h-3 w-3" />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
