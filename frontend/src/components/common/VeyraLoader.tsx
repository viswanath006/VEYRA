import React from 'react';
import { Compass } from 'lucide-react';

interface VeyraLoaderProps {
  message?: string;
  submessage?: string;
  fullScreen?: boolean;
}

export const VeyraLoader: React.FC<VeyraLoaderProps> = ({
  message = 'Loading VEYRA...',
  submessage = 'Preparing routes, places, and personalized plans',
  fullScreen = false,
}) => {
  return (
    <div
      className={`flex flex-col items-center justify-center px-4 text-center ${
        fullScreen ? 'min-h-[75vh]' : 'min-h-[50vh] py-16'
      }`}
      role="status"
      aria-live="polite"
    >
      <div className="relative flex h-20 w-20 items-center justify-center">
        {/* Outer rotating orbital ring */}
        <span className="absolute inset-0 animate-spin rounded-full border-2 border-[#E8E6DF] border-t-[#8B9B78] border-r-[#8B9B78]" />
        {/* Inner counter-rotating subtle ring */}
        <span
          className="absolute inset-2.5 animate-spin rounded-full border border-dashed border-[#8B9B78]/60"
          style={{ animationDirection: 'reverse', animationDuration: '4s' }}
        />
        {/* Center compass emblem */}
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#20231F] text-[#FAF9F6] shadow-md">
          <Compass className="h-5 w-5 animate-pulse text-[#C8D5B9]" />
        </span>
      </div>

      <p className="mt-5 font-serif text-lg font-semibold tracking-tight text-[#20231F]">
        {message}
      </p>
      <p className="mt-1 text-xs text-[#777A72]">{submessage}</p>

      {/* Clear-cut buffering progress bar */}
      <div className="mt-4 h-1.5 w-48 overflow-hidden rounded-full bg-[#E8E6DF]">
        <div className="h-full w-1/2 animate-veyra-shimmer rounded-full bg-[#8B9B78]" />
      </div>
    </div>
  );
};
