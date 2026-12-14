import React, { useState } from 'react';
import { ArrowLeft, PanelLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AssistantPanel } from '../components/assistant/AssistantPanel';
import { ConversationSidebar } from '../components/assistant/ConversationSidebar';
import { useAssistant } from '../hooks/useAssistant';
import type { GeneratedItinerary, TripBriefRequest } from '../types/itinerary';

const DRAFT_KEY = 'veyra_itinerary_preview_draft';

interface PreviewDraft {
  itinerary: GeneratedItinerary;
  tripBrief: TripBriefRequest;
}

function loadActiveDraft(): PreviewDraft | null {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    return raw ? (JSON.parse(raw) as PreviewDraft) : null;
  } catch {
    return null;
  }
}

export const AssistantPage: React.FC = () => {
  const [draft, setDraft] = useState<PreviewDraft | null>(() =>
    loadActiveDraft()
  );
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const handleItineraryUpdated = (updated: GeneratedItinerary) => {
    if (!draft) return;
    const next = { ...draft, itinerary: updated };
    setDraft(next);
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage limits
    }
  };

  const assistant = useAssistant(
    draft?.itinerary || null,
    draft?.tripBrief || null,
    handleItineraryUpdated
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileSidebarOpen((p) => !p)}
            aria-label="Toggle conversations sidebar"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E6DF] bg-white px-3 py-1.5 text-xs font-medium text-[#20231F] lg:hidden cursor-pointer"
          >
            <PanelLeft className="h-3.5 w-3.5 text-[#8B9B78]" />
            History
          </button>

          {draft?.itinerary && (
            <Link
              to="/itinerary/preview"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#777A72] hover:text-[#20231F]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Return to Itinerary Preview
            </Link>
          )}
        </div>
      </div>

      <div className="grid h-[calc(100vh-12rem)] min-h-[540px] grid-cols-1 overflow-hidden rounded-2xl border border-[#E8E6DF] bg-white shadow-xs lg:grid-cols-12">
        <div
          className={`lg:col-span-3 lg:block ${
            mobileSidebarOpen ? 'block h-64 lg:h-auto' : 'hidden'
          }`}
        >
          <ConversationSidebar
            conversations={assistant.conversations}
            activeId={assistant.activeConversationId}
            onSelect={(id) => {
              assistant.setActiveConversationId(id);
              setMobileSidebarOpen(false);
            }}
            onNewChat={() => {
              assistant.startNewConversation();
              setMobileSidebarOpen(false);
            }}
            onDelete={assistant.removeConversation}
          />
        </div>

        <div className="lg:col-span-9 h-full overflow-hidden">
          <AssistantPanel
            activeItinerary={draft?.itinerary || null}
            tripBrief={draft?.tripBrief || null}
            onItineraryUpdated={handleItineraryUpdated}
            assistantHook={assistant}
          />
        </div>
      </div>
    </div>
  );
};
