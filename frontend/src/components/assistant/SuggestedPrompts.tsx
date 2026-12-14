import React from 'react';
import { Sparkles } from 'lucide-react';

const DEFAULT_SUGGESTIONS = [
  'Suggest nearby attractions',
  'Make my itinerary more relaxed',
  'Find hidden places',
  'Replace an activity',
  'Reduce unnecessary travel',
  "Explain tomorrow's schedule",
];

interface SuggestedPromptsProps {
  prompts?: string[];
  onSelect: (prompt: string) => void;
}

export const SuggestedPrompts: React.FC<SuggestedPromptsProps> = ({
  prompts = DEFAULT_SUGGESTIONS,
  onSelect,
}) => {
  return (
    <div className="flex flex-wrap gap-2">
      {prompts.map((prompt) => (
        <button
          key={prompt}
          type="button"
          onClick={() => onSelect(prompt)}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E6DF] bg-white px-3.5 py-1.5 text-xs font-medium text-[#20231F] hover:border-[#8B9B78] hover:bg-[#FAF9F6] transition-colors cursor-pointer"
        >
          <Sparkles className="h-3 w-3 text-[#8B9B78]" />
          {prompt}
        </button>
      ))}
    </div>
  );
};
