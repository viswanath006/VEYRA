import React, { useState } from 'react';
import { Send, Square } from 'lucide-react';
import { Button } from '../common/Button';

interface ChatInputProps {
  streaming: boolean;
  onSend: (text: string) => void;
  onStop: () => void;
}

export const ChatInput: React.FC<ChatInputProps> = ({
  streaming,
  onSend,
  onStop,
}) => {
  const [text, setText] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = text.trim();
    if (!cleaned || streaming) return;
    onSend(cleaned);
    setText('');
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="border-t border-[#E8E6DF] bg-white p-3 sm:p-4"
    >
      <div className="flex items-end gap-2.5">
        <textarea
          rows={1}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSubmit(e);
            }
          }}
          placeholder="Ask VEYRA AI about your destination or itinerary..."
          maxLength={1500}
          className="flex-1 resize-none rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#20231F] placeholder:text-[#777A72]/70 focus:border-[#8B9B78] focus:bg-white focus:outline-none"
        />

        {streaming ? (
          <Button
            type="button"
            variant="outline"
            onClick={onStop}
            aria-label="Stop generating"
          >
            <Square className="h-3.5 w-3.5 fill-[#20231F]" />
            Stop
          </Button>
        ) : (
          <Button
            type="submit"
            variant="primary"
            disabled={!text.trim()}
            aria-label="Send message"
          >
            <Send className="h-4 w-4" />
            Send
          </Button>
        )}
      </div>
    </form>
  );
};
