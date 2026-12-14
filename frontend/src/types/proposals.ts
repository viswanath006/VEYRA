import type { GeneratedItinerary } from './itinerary';

export type ProposalStatus =
  | 'pending'
  | 'applied'
  | 'discarded'
  | 'expired'
  | 'rejected';

export interface ProposalChangeItem {
  dayNumber: number;
  timeSlot?: string | null;
  currentLabel?: string | null;
  suggestedLabel: string;
  reason: string;
}

export interface AssistantProposalSummary {
  proposalId: string;
  proposalType: string;
  status: ProposalStatus;
  itineraryVersionHash: string;
  expiresAt: string;
  summary: string;
  changes: ProposalChangeItem[];
  warnings: string[];
  travelTimeDifferenceNote?: string | null;
}

export interface ApplyProposalResponse {
  proposal: AssistantProposalSummary;
  updatedItinerary: GeneratedItinerary;
}
