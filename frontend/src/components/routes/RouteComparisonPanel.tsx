import React from 'react';
import { AlertCircle, Bus, Car, Info, Train } from 'lucide-react';
import type {
  ModeComparisonResult,
  NormalizedRoute,
  UserTransportMode,
} from '../../types/maps';
import { RouteOptionCard } from './RouteOptionCard';

interface RouteComparisonPanelProps {
  comparisons: ModeComparisonResult[];
  activeMode: UserTransportMode;
  selectedRouteId: string | null;
  onChangeMode: (mode: UserTransportMode) => void;
  onSelectRoute: (route: NormalizedRoute) => void;
}

const MODE_ICON: Record<UserTransportMode, React.ElementType> = {
  car: Car,
  bus: Bus,
  train: Train,
};

export const RouteComparisonPanel: React.FC<RouteComparisonPanelProps> = ({
  comparisons,
  activeMode,
  selectedRouteId,
  onChangeMode,
  onSelectRoute,
}) => {
  if (comparisons.length === 0) return null;

  const activeResult =
    comparisons.find((c) => c.mode === activeMode) || comparisons[0];

  return (
    <div className="space-y-4">
      {/* Mode Comparison Tabs */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {comparisons.map((item) => {
          const Icon = MODE_ICON[item.mode];
          const isCurrent = item.mode === activeResult.mode;
          const primaryRoute = item.routes[0];

          return (
            <button
              key={item.mode}
              type="button"
              onClick={() => {
                onChangeMode(item.mode);
                if (item.routes[0]) {
                  onSelectRoute(item.routes[0]);
                }
              }}
              className={`flex flex-col rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                isCurrent
                  ? 'border-[#20231F] bg-[#20231F] text-[#FAF9F6] shadow-xs'
                  : 'border-[#E8E6DF] bg-white text-[#20231F] hover:border-[#8B9B78]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-sm font-semibold capitalize">
                  <Icon
                    className={`h-4 w-4 ${
                      isCurrent ? 'text-[#8B9B78]' : 'text-[#8B9B78]'
                    }`}
                  />
                  {item.mode}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                    item.status === 'available'
                      ? isCurrent
                        ? 'bg-[#8B9B78]/25 text-[#EBF0E5]'
                        : 'bg-[#EBF0E5] text-[#5C6B4B]'
                      : isCurrent
                      ? 'bg-white/15 text-amber-200'
                      : 'bg-amber-50 text-amber-800'
                  }`}
                >
                  {item.status === 'available'
                    ? `${item.routes.length} ${
                        item.routes.length === 1 ? 'route' : 'routes'
                      }`
                    : item.status}
                </span>
              </div>

              <p
                className={`mt-2 text-xs ${
                  isCurrent ? 'text-[#FAF9F6]/80' : 'text-[#777A72]'
                }`}
              >
                {item.status === 'available' && primaryRoute
                  ? `${primaryRoute.durationFormatted || 'N/A'} · ${
                      primaryRoute.distanceKilometers ?? 'N/A'
                    } km`
                  : 'Not available for this route'}
              </p>
            </button>
          );
        })}
      </div>

      {/* Schedule Limitation Notice */}
      {activeResult.scheduleNotice && (
        <div className="flex items-start gap-2.5 rounded-xl border border-[#E8E6DF] bg-[#F0EEE8] p-3.5 text-xs text-[#20231F]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#8B9B78]" />
          <span>{activeResult.scheduleNotice}</span>
        </div>
      )}

      {/* Active Mode Routes or Honest Unavailable Message */}
      {activeResult.status === 'available' && activeResult.routes.length > 0 ? (
        <div className="space-y-3">
          {activeResult.routes.map((route, idx) => (
            <RouteOptionCard
              key={route.routeId}
              route={route}
              index={idx}
              isSelected={
                selectedRouteId
                  ? route.routeId === selectedRouteId
                  : idx === 0
              }
              onSelect={onSelectRoute}
            />
          ))}
        </div>
      ) : (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-5 text-sm text-amber-900">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
          <div>
            <p className="font-semibold capitalize">
              {activeResult.mode} routing unavailable
            </p>
            <p className="mt-1 text-xs text-amber-800">
              {activeResult.message ||
                `No ${activeResult.mode} route could be found between these locations.`}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
