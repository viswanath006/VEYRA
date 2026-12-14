import React from 'react';
import { AlertTriangle } from 'lucide-react';

interface ProposalWarningsProps {
  warnings: string[];
}

export const ProposalWarnings: React.FC<ProposalWarningsProps> = ({
  warnings,
}) => {
  if (!warnings || warnings.length === 0) return null;

  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-[11px] text-amber-900">
      <div className="flex items-center gap-1.5 font-semibold">
        <AlertTriangle className="h-3.5 w-3.5 text-amber-700" />
        Validation Warnings
      </div>
      <ul className="mt-1 list-disc pl-4 space-y-0.5">
        {warnings.map((w, i) => (
          <li key={i}>{w}</li>
        ))}
      </ul>
    </div>
  );
};
