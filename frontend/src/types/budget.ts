export type CostSourceType =
  | 'verified_provider_quote'
  | 'user_entered'
  | 'calculated_estimate'
  | 'unknown';

export type BudgetCategory =
  | 'intercity_transport'
  | 'local_transport'
  | 'accommodation'
  | 'food'
  | 'attractions'
  | 'miscellaneous';

export interface CostRecord {
  amount: string | number | null;
  currency: string;
  category: BudgetCategory;
  label: string;
  source_type: CostSourceType;
  provider?: string | null;
  quoted_at?: string | null;
  estimate_method?: string | null;
  assumptions: string[];
  verification_status: 'verified' | 'user_provided' | 'estimated' | 'unverified';
}

export interface CarFuelInput {
  fuelType: string;
  distanceKm: number;
  roundTrip: boolean;
  extraLocalKm: number;
  vehicleMileageKmPerLitre: number;
  fuelPricePerLitre?: number | null;
  tollsTotal?: number | null;
}

export interface AccommodationInput {
  hotelName?: string;
  nights: number;
  rooms: number;
  guests: number;
  nightlyPrice?: number | null;
  taxesAndFees?: number | null;
  sourceType: 'verified_provider_quote' | 'user_entered';
}

export interface BudgetEstimateRequest {
  currency: string;
  targetBudget?: number | null;
  travellers: number;
  durationDays: number;
  intercityMode: 'car' | 'bus' | 'train' | 'flight';
  intercityFareTotal?: number | null;
  intercityFareSource?: 'verified_provider_quote' | 'user_entered';
  carFuel?: CarFuelInput | null;
  localTransportTotal?: number | null;
  accommodation?: AccommodationInput | null;
  dailyFoodPerPerson?: number | null;
  attractionsTotal?: number | null;
  miscellaneousTotal?: number | null;
}

export interface BudgetEstimateResponse {
  currency: string;
  targetBudget?: string | number | null;
  totalKnownEstimate: string | number;
  perPersonEstimate: string | number;
  dailyAverageEstimate: string | number;
  remainingBudget?: string | number | null;
  isOverBudget: boolean;
  isBudgetComplete: boolean;
  unknownCategories: BudgetCategory[];
  records: CostRecord[];
  warnings: string[];
}

export interface BudgetRecommendation {
  title: string;
  category: BudgetCategory;
  explanation: string;
  estimatedSavings?: string | number | null;
  currency: string;
  isVerifiedSaving: boolean;
}

export interface BudgetOptimizeResponse {
  currency: string;
  highestCostCategory?: BudgetCategory | null;
  recommendations: BudgetRecommendation[];
}

export type ExpenseCategory =
  | 'Transport'
  | 'Accommodation'
  | 'Food'
  | 'Sightseeing'
  | 'Shopping'
  | 'Other';

export interface ExpenseItem {
  id: string;
  title: string;
  category: ExpenseCategory;
  amount: string | number;
  currency: string;
  expenseDate: string;
  payer: string;
  notes?: string | null;
  createdAt: string;
}

export interface SplitParticipantInput {
  name: string;
  paidAmount: number;
  customPercentage?: number;
  customFixedAmount?: number;
}

export interface ExpenseSplitRequest {
  totalAmount: number;
  currency: string;
  splitMethod: 'equal' | 'percentage' | 'fixed';
  participants: SplitParticipantInput[];
}

export interface ParticipantBalance {
  name: string;
  paidAmount: string | number;
  shareAmount: string | number;
  netBalance: string | number;
}

export interface SettlementInstruction {
  fromPerson: string;
  toPerson: string;
  amount: string | number;
  currency: string;
}

export interface ExpenseSplitResponse {
  currency: string;
  totalAmount: string | number;
  splitMethod: string;
  balances: ParticipantBalance[];
  settlements: SettlementInstruction[];
}
