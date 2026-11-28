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

export interface SampleScenario {
  id: string;
  title: string;
  subtitle: string;
  workerName: string;
  employerName: string;
  workerLang: LanguageCode;
  employerLang: LanguageCode;
  sampleDealHindi: string;
  sampleDealNote: string;
  defaultTerms: AgreementTerms;
  initialCheckIns: CheckInEntry[];
}
