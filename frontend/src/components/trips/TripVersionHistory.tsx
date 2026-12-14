import React from 'react';
import { History } from 'lucide-react';
import type { TripVersionRecord } from '../../types/trips';

export const TripVersionHistory: React.FC<{ versions: TripVersionRecord[] }> = ({
  versions,
}) => {
  if (versions.length === 0) return null;

  return (
    <div className="rounded-2xl border border-[#E8E6DF] bg-white p-5 shadow-xs space-y-3">
      <div className="flex items-center gap-2">
        <History className="h-4 w-4 text-[#8B9B78]" />
        <h3 className="font-serif text-lg font-semibold text-[#20231F]">
          Revision History
        </h3>
      </div>

      <div className="space-y-2 text-xs">
        {versions.map((v) => (
          <div
            key={v.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3.5 py-2.5"
          >
            <div>
              <span className="font-semibold text-[#20231F]">
                v{v.version_number} · {v.version_label}
              </span>
              {v.change_summary && (
                <p className="text-[#777A72]">{v.change_summary}</p>
              )}
            </div>
            <span className="text-[11px] text-[#777A72]">
              {new Date(v.created_at).toLocaleString()}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
