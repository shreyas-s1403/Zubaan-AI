export type LanguageCode = 'hi' | 'ta' | 'te' | 'bn' | 'en';

export type StepId =
  | 'language'
  | 'deal'
  | 'terms'
  | 'readback'
  | 'verify'
  | 'seal'
  | 'checkin'
  | 'dispute'
  | 'finance'
  | 'helper'
  | 'keypad';

export type PartyRole = 'worker' | 'employer';

export interface LanguageOption {
  code: LanguageCode;
  name: string;
  nativeName: string;
  bcp47: string;
  greeting: string;
  haanWord: string;
  nahiWord: string;
  haanAliases: string[];
  nahiAliases: string[];
}

export interface AgreementTerms {
  workType: string;
  place: string;
  dailyRate: number | null;
  days: number | null;
  advance: number | null;
  payday: string;
  timings?: string;
  totalExpectedPay: number | null;
}

export interface TranscriptEntry {
  id: string;
  speaker: PartyRole;
  speakerName: string;
  language: LanguageCode;
  text: string;
  timestamp: string;
}

export interface ReadBackState {
  workerConfirmed: boolean | null; // true = Haan, false = Nahi, null = pending
  employerConfirmed: boolean | null;
  voidReason: string | null;
}

export interface VerificationState {
  code: string;
  workerCodeMatched: boolean;
  employerCodeMatched: boolean;
  differentVoiceDemo: boolean;
  voiceMismatchBlocked: boolean;
}

export type AssuranceLevel = 'Basic' | 'Verified' | 'Strong';

export interface DocumentCheck {
  fileName: string | null;
  previewUrl: string | null;
  documentName: string;
  spokenName: string;
  matched: boolean;
}

export interface CheckInEntry {
  id: string;
  type: 'work' | 'payment';
  dateLabel: string;
  prompt: string;
  confirmed: boolean;
  amount?: number;
}

export interface SealedEvidence {
  agreementId: string;
  timestamp: string;
  sha256Hash: string;
  assurance: AssuranceLevel;
  documentCheck: DocumentCheck | null;
}

export type LedgerEntryCategory =
  | 'wage_earned'
  | 'cash_payment'
  | 'upi_payment'
  | 'advance'
  | 'deduction';

export type LedgerPaymentMode = 'wage' | 'cash' | 'upi' | 'advance' | 'deduction';

export interface LedgerEntry {
  id: string;
  agreementId: string;
  monthKey: string; // YYYY-MM
  dateLabel: string;
  createdAt: string;
  category: LedgerEntryCategory;
  paymentMode: LedgerPaymentMode;
  amount: number;
  daysWorked?: number;
  dailyRate?: number;
  txReference: string;
  note: string;
  enteredBy: PartyRole;
  workerConfirmed: boolean;
  workerConfirmedAt?: string;
  employerConfirmed: boolean;
  employerConfirmedAt?: string;
  disputed?: boolean;
  disputeNote?: string;
  workerReportedAmount?: number;
  prevHash: string;
  entryHash: string;
}

export interface FinancialSummary {
  totalAgreed: number;
  confirmedDaysWorked: number;
  dailyRate: number;
  totalEarned: number;
  advancePaid: number;
  cashPaid: number;
  upiPaid: number;
  deductions: number;
  totalSettled: number;
  pendingCashConfirmation: number;
  pendingUpiConfirmation: number;
  pendingTotalConfirmation: number;
  remainingBalance: number;
}

export interface DiscrepancyItem {
  id: string;
  severity: 'alert' | 'warning' | 'info';
  title: string;
  explanation: string;
  expectedAmount: number;
  recordedAmount: number;
  differenceAmount: number;
  notifyParties: boolean;
  entryId?: string;
}

export interface MonthlyTrendPoint {
  monthKey: string;
  label: string;
  earned: number;
  cash: number;
  upi: number;
  advance: number;
  outstanding: number;
  daysWorked: number;
}

export interface ConsentShareRecord {
  id: string;
  agreementId: string;
  recipientLabel: string;
  purpose: string;
  consentedBy: string;
  consentedAt: string;
  revoked: boolean;
  maskedShareCode: string;
}

export interface HistoricalWorkerRecord {
  agreementId: string;
  monthKey: string;
  monthLabel: string;
  workerName: string;
  employerName: string;
  workType: string;
  place: string;
  dailyRate: number;
  daysAgreed: number;
  daysWorked: number;
  advance: number;
  cashPaid: number;
  upiPaid: number;
  deductions: number;
  assurance: AssuranceLevel;
  verifiedStatus: 'Sealed' | 'Confirmed';
  sha256Hash: string;
}

export interface SampleScenario {
  id: string;
  title: string;
  subtitle: string;
  dealCode: string;
  workerName: string;
  employerName: string;
  workerLang: LanguageCode;
  employerLang: LanguageCode;
  sampleDealHindi: string;
  sampleDealNote: string;
  defaultTerms: AgreementTerms;
  initialCheckIns: CheckInEntry[];
  initialLedger: Omit<LedgerEntry, 'prevHash' | 'entryHash'>[];
}
