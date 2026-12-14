import React from 'react';
import { AlertTriangle } from 'lucide-react';
import type { WeatherAlert } from '../../types/weather';

interface WeatherAlertsBannerProps {
  alerts: WeatherAlert[];
  provider: string;
  retrievedAt: string;
}

export const WeatherAlertsBanner: React.FC<WeatherAlertsBannerProps> = ({
  alerts,
  provider,
  retrievedAt,
}) => {
  if (!alerts || alerts.length === 0) return null;

  return (
    <div className="space-y-2.5">
      {alerts.map((alert, idx) => (
        <div
          key={idx}
          className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <AlertTriangle className="h-4 w-4 text-amber-700" />
              {alert.event}
            </span>
            <span className="text-[10px] text-amber-800">
              {alert.senderName || provider} · Retrieved{' '}
              {new Date(retrievedAt).toLocaleTimeString()}
            </span>
          </div>
          <p className="mt-1.5 leading-relaxed text-amber-900">
            {alert.description}
          </p>
        </div>
      ))}
    </div>
  );
};
