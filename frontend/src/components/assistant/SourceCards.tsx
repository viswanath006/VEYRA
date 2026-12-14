import React from 'react';
import { MapPin, Route } from 'lucide-react';
import type { AssistantSource } from '../../types/assistant';

interface SourceCardsProps {
  sources: AssistantSource[];
}

export const SourceCards: React.FC<SourceCardsProps> = ({ sources }) => {
  if (!sources || sources.length === 0) return null;

  return (
    <div className="mt-3 space-y-1.5">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#777A72]">
        Verified Data Sources
      </p>
      <div className="flex flex-wrap gap-2">
        {sources.map((src, idx) => (
          <div
            key={`${src.title}-${idx}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8E6DF] bg-[#FAF9F6] px-2.5 py-1 text-[11px] text-[#20231F]"
          >
            {src.sourceType === 'route' ? (
              <Route className="h-3 w-3 text-[#8B9B78]" />
            ) : (
              <MapPin className="h-3 w-3 text-[#8B9B78]" />
            )}
            <span className="font-medium">{src.title}</span>
            {src.detail && (
              <span className="text-[#777A72]">· {src.detail}</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
