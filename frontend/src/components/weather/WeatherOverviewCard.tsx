import React from 'react';
import { CloudRain, Droplets, Thermometer, Wind } from 'lucide-react';
import type { WeatherForecastResponse } from '../../types/weather';

interface WeatherOverviewCardProps {
  forecast: WeatherForecastResponse;
}

export const WeatherOverviewCard: React.FC<WeatherOverviewCardProps> = ({
  forecast,
}) => {
  const { current, daily } = forecast;

  return (
    <div className="rounded-2xl border border-[#E8E6DF] bg-white p-6 shadow-xs space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-serif text-xl font-semibold text-[#20231F]">
            Destination Weather Intelligence
          </h3>
          <p className="text-[11px] text-[#777A72]">
            Source: {forecast.provider} · Retrieved{' '}
            {new Date(forecast.retrievedAt).toLocaleString()}
          </p>
        </div>
      </div>

      {current && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] p-3">
            <p className="flex items-center gap-1 text-[11px] text-[#777A72]">
              <Thermometer className="h-3.5 w-3.5 text-[#8B9B78]" />
              Current Temp
            </p>
            <p className="mt-1 font-serif text-xl font-semibold text-[#20231F]">
              {current.temperatureC !== null && current.temperatureC !== undefined
                ? `${current.temperatureC.toFixed(1)}°C`
                : 'N/A'}
            </p>
          </div>

          <div className="rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] p-3">
            <p className="flex items-center gap-1 text-[11px] text-[#777A72]">
              <Droplets className="h-3.5 w-3.5 text-[#8B9B78]" />
              Humidity
            </p>
            <p className="mt-1 font-serif text-xl font-semibold text-[#20231F]">
              {current.humidityPercent !== null &&
              current.humidityPercent !== undefined
                ? `${current.humidityPercent}%`
                : 'N/A'}
            </p>
          </div>

          <div className="rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] p-3">
            <p className="flex items-center gap-1 text-[11px] text-[#777A72]">
              <Wind className="h-3.5 w-3.5 text-[#8B9B78]" />
              Wind
            </p>
            <p className="mt-1 font-serif text-xl font-semibold text-[#20231F]">
              {current.windSpeedMps !== null && current.windSpeedMps !== undefined
                ? `${current.windSpeedMps} m/s`
                : 'N/A'}
            </p>
          </div>

          <div className="rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] p-3">
            <p className="flex items-center gap-1 text-[11px] text-[#777A72]">
              <CloudRain className="h-3.5 w-3.5 text-[#8B9B78]" />
              Condition
            </p>
            <p className="mt-1 text-sm font-semibold capitalize text-[#20231F]">
              {current.description || current.condition || 'N/A'}
            </p>
          </div>
        </div>
      )}

      {daily.length > 0 && (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
          {daily.slice(0, 7).map((d) => (
            <div
              key={d.date}
              className="rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] p-3 text-center text-xs"
            >
              <p className="font-medium text-[#20231F]">{d.date.slice(5)}</p>
              <p className="mt-1 text-[11px] capitalize text-[#777A72]">
                {d.condition || '—'}
              </p>
              <p className="mt-1 font-semibold text-[#20231F]">
                {d.tempMinC !== null && d.tempMaxC !== null
                  ? `${Math.round(d.tempMinC!)}° / ${Math.round(d.tempMaxC!)}°`
                  : 'N/A'}
              </p>
              {d.precipitationProbability !== null &&
                d.precipitationProbability !== undefined && (
                  <p className="mt-0.5 text-[10px] text-[#5C6B4B]">
                    Rain {Math.round(d.precipitationProbability * 100)}%
                  </p>
                )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
