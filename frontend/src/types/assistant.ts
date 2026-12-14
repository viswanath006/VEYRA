import type { AssistantProposalSummary } from './proposals';

export interface AssistantSource {
  sourceType: 'place' | 'route' | 'itinerary';
  placeId?: string | null;
  routeReference?: string | null;
  title: string;
  detail?: string | null;
  retrievedAt: string;
}

export interface AssistantPlaceRecommendation {
  placeId: string;
  name: string;
  category?: string | null;
  formattedAddress?: string | null;
  rating?: number | null;
  reason?: string | null;
}

export interface AssistantChatResponse {
  message_id: string;
  conversation_id: string;
  assistant_message: string;
  intent: string;
  sources: AssistantSource[];
  recommendations: AssistantPlaceRecommendation[];
  proposal: AssistantProposalSummary | null;
  quick_replies: string[];
  completed: boolean;
}

export interface ChatUiMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: AssistantSource[];
  recommendations?: AssistantPlaceRecommendation[];
  proposal?: AssistantProposalSummary | null;
  quickReplies?: string[];
  isStreaming?: boolean;
}
