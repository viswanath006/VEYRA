import React from 'react';
import { AlertTriangle, Info } from 'lucide-react';

interface ItineraryWarningsProps {
  warnings: string[];
  errors?: string[];
}

export const ItineraryWarnings: React.FC<ItineraryWarningsProps> = ({
  warnings,
  errors = [],
}) => {
  if (warnings.length === 0 && errors.length === 0) return null;

  return (
    <div className="space-y-3">
      {errors.length > 0 && (
        <div className="rounded-2xl border border-red-200 bg-red-50/70 p-5 text-xs text-red-900">
          <div className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="h-4 w-4 text-red-600" />
            Schedule Conflicts Detected
          </div>
          <ul className="mt-2 space-y-1 list-disc pl-5">
            {errors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {warnings.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/65 p-5 text-xs text-amber-900">
          <div className="flex items-center gap-2 font-semibold">
            <Info className="h-4 w-4 text-amber-700" />
            Verification Notes &amp; Advisories
          </div>
          <ul className="mt-2 space-y-1 list-disc pl-5">
            {warnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
