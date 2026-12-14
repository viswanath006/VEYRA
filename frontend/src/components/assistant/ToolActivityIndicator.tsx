import React from 'react';
import { Loader2 } from 'lucide-react';

interface ToolActivityIndicatorProps {
  label: string | null;
}

export const ToolActivityIndicator: React.FC<ToolActivityIndicatorProps> = ({
  label,
}) => {
  if (!label) return null;

  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-[#8B9B78]/40 bg-[#EBF0E5]/65 px-3.5 py-1.5 text-xs font-medium text-[#5C6B4B]">
      <Loader2 className="h-3.5 w-3.5 animate-spin" />
      <span>{label}...</span>
    </div>
  );
};
