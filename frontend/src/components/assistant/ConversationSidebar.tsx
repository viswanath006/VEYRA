import React from 'react';
import { MessageSquare, Plus, Trash2 } from 'lucide-react';
import type { ConversationRecord } from '../../types/conversation';

interface ConversationSidebarProps {
  conversations: ConversationRecord[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNewChat: () => void;
  onDelete: (id: string) => void;
}

export const ConversationSidebar: React.FC<ConversationSidebarProps> = ({
  conversations,
  activeId,
  onSelect,
  onNewChat,
  onDelete,
}) => {
  return (
    <aside className="flex h-full flex-col border-r border-[#E8E6DF] bg-[#FAF9F6] p-3">
      <button
        type="button"
        onClick={onNewChat}
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#E8E6DF] bg-white px-3 py-2.5 text-xs font-medium text-[#20231F] hover:border-[#8B9B78] transition-colors cursor-pointer"
      >
        <Plus className="h-3.5 w-3.5 text-[#8B9B78]" />
        New Conversation
      </button>

      <p className="mt-4 px-2 text-[10px] font-semibold uppercase tracking-wider text-[#777A72]">
        Recent Conversations
      </p>

      <div className="mt-2 flex-1 space-y-1 overflow-y-auto">
        {conversations.length === 0 ? (
          <p className="px-2 py-4 text-xs text-[#777A72]">
            No past conversations yet.
          </p>
        ) : (
          conversations.map((conv) => {
            const active = conv.id === activeId;
            return (
              <div
                key={conv.id}
                onClick={() => onSelect(conv.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelect(conv.id);
                  }
                }}
                className={`group flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-xs transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#20231F] text-[#FAF9F6]'
                    : 'text-[#20231F] hover:bg-[#F0EEE8]'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <MessageSquare
                    className={`h-3.5 w-3.5 shrink-0 ${
                      active ? 'text-[#8B9B78]' : 'text-[#777A72]'
                    }`}
                  />
                  <span className="truncate font-medium">{conv.title}</span>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(conv.id);
                  }}
                  aria-label={`Delete ${conv.title}`}
                  className={`rounded-md p-1 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer ${
                    active
                      ? 'hover:bg-white/15 text-[#FAF9F6]'
                      : 'hover:bg-red-50 text-red-600'
                  }`}
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
};
