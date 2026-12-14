import React from 'react';

export const TypingIndicator: React.FC = () => {
  return (
    <div className="inline-flex items-center gap-1.5 rounded-full bg-[#F0EEE8] px-3 py-1.5 text-xs text-[#777A72]">
      <span className="h-1.5 w-1.5 rounded-full bg-[#8B9B78] animate-bounce" />
      <span
        className="h-1.5 w-1.5 rounded-full bg-[#8B9B78] animate-bounce"
        style={{ animationDelay: '150ms' }}
      />
      <span
        className="h-1.5 w-1.5 rounded-full bg-[#8B9B78] animate-bounce"
        style={{ animationDelay: '300ms' }}
      />
      <span className="ml-1">VEYRA AI is thinking...</span>
    </div>
  );
};
