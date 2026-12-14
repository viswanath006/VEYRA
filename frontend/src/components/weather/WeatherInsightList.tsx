import React from 'react';
import { CloudSun, Info } from 'lucide-react';
import type { WeatherActivityInsight } from '../../types/weather';

interface WeatherInsightListProps {
  insights: WeatherActivityInsight[];
}

export const WeatherInsightList: React.FC<WeatherInsightListProps> = ({
  insights,
}) => {
  if (!insights || insights.length === 0) return null;

  return (
    <div className="rounded-2xl border border-[#E8E6DF] bg-white p-5 shadow-xs space-y-3">
      <div className="flex items-center gap-2">
        <CloudSun className="h-4.5 w-4.5 text-[#8B9B78]" />
        <h3 className="font-serif text-lg font-semibold text-[#20231F]">
          Day-Wise Weather Insights
        </h3>
      </div>

      <div className="space-y-2.5">
        {insights.map((ins) => (
          <div
            key={ins.dayNumber}
            className="rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] p-3.5 text-xs space-y-1.5"
          >
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[#20231F]">
                Day {ins.dayNumber} ({ins.date})
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                  ins.forecastAvailable
                    ? 'bg-[#EBF0E5] text-[#5C6B4B]'
                    : 'bg-[#F0EEE8] text-[#777A72]'
                }`}
              >
                {ins.forecastAvailable ? 'Forecast covered' : 'Outside horizon'}
              </span>
            </div>

            <p className="text-[#20231F]">{ins.summary}</p>

            {ins.conflicts.map((c, idx) => (
              <p key={idx} className="text-amber-800 font-medium">
                • {c}
              </p>
            ))}

            {ins.recommendations.map((r, idx) => (
              <p key={idx} className="flex items-start gap-1 text-[#777A72]">
                <Info className="mt-0.5 h-3 w-3 shrink-0 text-[#8B9B78]" />
                <span>{r}</span>
              </p>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};
