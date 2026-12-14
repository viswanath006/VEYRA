import React from 'react';
import { Maximize2, Minus, Plus } from 'lucide-react';

interface MapControlsProps {
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFitRoute: () => void;
}

export const MapControls: React.FC<MapControlsProps> = ({
  onZoomIn,
  onZoomOut,
  onFitRoute,
}) => {
  return (
    <div className="absolute right-3 top-3 z-10 flex flex-col gap-1.5 rounded-xl border border-[#E8E6DF] bg-white/95 p-1 shadow-sm backdrop-blur-xs">
      <button
        type="button"
        onClick={onZoomIn}
        aria-label="Zoom in"
        title="Zoom in"
        className="flex h-8 w-8 items-center justify-center rounded-lg text-[#20231F] hover:bg-[#F0EEE8] transition-colors cursor-pointer"
      >
        <Plus className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={onZoomOut}
        aria-label="Zoom out"
        title="Zoom out"
        className="flex h-8 w-8 items-center justify-center rounded-lg text-[#20231F] hover:bg-[#F0EEE8] transition-colors cursor-pointer"
      >
        <Minus className="h-4 w-4" />
      </button>
      <div className="my-0.5 h-px bg-[#E8E6DF]" />
      <button
        type="button"
        onClick={onFitRoute}
        aria-label="Fit route to view"
        title="Fit route to view"
        className="flex h-8 w-8 items-center justify-center rounded-lg text-[#5C6B4B] hover:bg-[#EBF0E5] transition-colors cursor-pointer"
      >
        <Maximize2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
};
