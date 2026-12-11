import {
  Briefcase,
  CheckCircle2,
  FileText,
  Globe,
  Mic,
  Phone,
  Radio,
  Scale,
  ShieldCheck,
  Volume2,
  Wallet,
} from 'lucide-react';
import { UI_COPY } from '../data/i18n';
import { LanguageCode, StepId } from '../types';

export interface FlowStepMeta {
  id: StepId;
  label: string;
  shortLabel: string;
  icon: typeof Globe;
}

export const MAIN_STEPS: FlowStepMeta[] = [
  { id: 'language', label: 'Language', shortLabel: 'Lang', icon: Globe },
  { id: 'deal', label: 'Speak Deal', shortLabel: 'Speak', icon: Mic },
  { id: 'terms', label: 'Terms', shortLabel: 'Terms', icon: FileText },
  { id: 'readback', label: 'Read-Back', shortLabel: 'Listen', icon: Volume2 },
  { id: 'verify', label: 'Verify', shortLabel: 'Code', icon: ShieldCheck },
  { id: 'seal', label: 'Seal', shortLabel: 'Seal', icon: CheckCircle2 },
  { id: 'checkin', label: 'Check-In', shortLabel: 'Track', icon: Briefcase },
  { id: 'dispute', label: 'Dispute', shortLabel: 'Help', icon: Scale },
];

interface ProgressHeaderProps {
  currentStep: StepId;
  workerLang: LanguageCode;
  onNavigate: (step: StepId) => void;
  agreementId: string;
  isVoid: boolean;
  isSealed: boolean;
  autoVoice: boolean;
  onToggleAutoVoice: () => void;
  showTour: boolean;
  onToggleTour: () => void;
  showLiveVoice: boolean;
  onToggleLiveVoice: () => void;
}

export function ProgressHeader({
  currentStep,
  workerLang,
  onNavigate,
  isVoid,
  autoVoice,
  onToggleAutoVoice,
  showTour,
  onToggleTour,
  showLiveVoice,
  onToggleLiveVoice,
}: ProgressHeaderProps) {
  const copy = UI_COPY[workerLang] || UI_COPY.ta;
  const activeIdx = MAIN_STEPS.findIndex((s) => s.id === currentStep);
  const progressPct =
    activeIdx >= 0 ? Math.round(((activeIdx + 1) / MAIN_STEPS.length) * 100) : 100;

  return (
    <header className="sticky top-0 z-30 bg-[#FAF8F4]/95 backdrop-blur-md border-b border-stone-200">
      <div className="max-w-6xl mx-auto px-3 sm:px-4 py-2.5 flex items-center justify-between gap-2 sm:gap-3">
        {/* Zone 1: Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('language')}
          className="text-lg sm:text-xl font-extrabold tracking-tight text-stone-900 whitespace-nowrap shrink-0 min-h-[44px] flex items-center focus-visible:outline-2 focus-visible:outline-amber-600"
        >
          Zubaan
        </button>

        {/* Zone 2: Concise single-line mode links */}
        <nav className="hidden md:flex items-center gap-5 text-sm font-semibold text-stone-600">
          <button
            type="button"
            onClick={() => onNavigate('language')}
            className={`whitespace-nowrap shrink-0 py-1 hover:text-stone-900 transition-colors ${
              currentStep !== 'keypad' &&
              currentStep !== 'helper' &&
              currentStep !== 'finance'
                ? 'text-stone-950 underline decoration-amber-600 decoration-2 underline-offset-4'
                : ''
            }`}
          >
            {copy.agreementFlowNav}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('finance')}
            className={`whitespace-nowrap shrink-0 py-1 hover:text-stone-900 transition-colors flex items-center gap-1.5 ${
              currentStep === 'finance'
                ? 'text-amber-800 underline decoration-amber-600 decoration-2 underline-offset-4'
                : ''
            }`}
          >
            <Wallet className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{copy.wageLedgerNav}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('helper')}
            className={`whitespace-nowrap shrink-0 py-1 hover:text-stone-900 transition-colors ${
              currentStep === 'helper'
                ? 'text-stone-950 underline decoration-amber-600 decoration-2 underline-offset-4'
                : ''
            }`}
          >
            {copy.helperView}
          </button>
          <button
            type="button"
            onClick={onToggleTour}
            className={`whitespace-nowrap shrink-0 py-1 hover:text-stone-900 transition-colors ${
              showTour
                ? 'text-amber-800 underline decoration-amber-600 decoration-2 underline-offset-4'
                : ''
            }`}
          >
            {copy.voiceTourNav}
          </button>
          <button
            type="button"
            onClick={onToggleLiveVoice}
            className={`whitespace-nowrap shrink-0 py-1 hover:text-stone-900 transition-colors flex items-center gap-1 ${
              showLiveVoice
                ? 'text-amber-800 underline decoration-amber-600 decoration-2 underline-offset-4'
                : ''
            }`}
          >
            <Radio className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Live AI</span>
          </button>
        </nav>

        {/* Zone 3: Voice & Keypad actions */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('finance')}
            className={`md:hidden min-h-[44px] px-2 rounded-xl text-xs font-bold flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
              currentStep === 'finance'
                ? 'bg-amber-600 text-white'
                : 'bg-amber-50 text-amber-950 border border-amber-300'
            }`}
          >
            <Wallet className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{copy.wageLedgerNav}</span>
          </button>
          <button
            type="button"
            onClick={onToggleLiveVoice}
            aria-pressed={showLiveVoice}
            className={`md:hidden min-h-[44px] px-2 rounded-xl text-xs font-bold flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
              showLiveVoice
                ? 'bg-stone-900 text-amber-400'
                : 'bg-stone-100 text-stone-800 border border-stone-300'
            }`}
          >
            <Radio className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Live</span>
          </button>
          <button
            type="button"
            onClick={onToggleTour}
            className={`md:hidden min-h-[44px] px-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
              showTour
                ? 'bg-amber-600 text-white'
                : 'bg-amber-100 text-amber-950 border border-amber-300'
            }`}
          >
            Tour
          </button>
          <button
            type="button"
            onClick={onToggleAutoVoice}
            aria-pressed={autoVoice}
            className={`min-h-[44px] px-2.5 sm:px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
              autoVoice
                ? 'bg-amber-100 text-amber-950 border border-amber-300'
                : 'bg-stone-100 text-stone-600 border border-stone-200'
            }`}
          >
            <Volume2 className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">
              {autoVoice ? 'Voice On' : 'Voice Off'}
            </span>
          </button>
          <button
            type="button"
            onClick={() =>
              onNavigate(currentStep === 'keypad' ? 'language' : 'keypad')
            }
            className={`min-h-[44px] px-2.5 sm:px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 sm:gap-2 whitespace-nowrap shrink-0 transition-colors ${
              currentStep === 'keypad'
                ? 'bg-amber-600 text-white'
                : 'bg-stone-900 text-white hover:bg-stone-800'
            }`}
          >
            <Phone className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">
              {currentStep === 'keypad' ? 'App View' : copy.ivrKeypadNav}
            </span>
            <span className="sm:hidden">
              {currentStep === 'keypad' ? 'App' : 'IVR'}
            </span>
          </button>
        </div>
      </div>

      {/* Compact step progress bar */}
      {currentStep !== 'keypad' &&
        currentStep !== 'helper' &&
        currentStep !== 'finance' && (
        <div className="max-w-6xl mx-auto px-4 pb-2">
          <div className="h-1.5 w-full bg-stone-200 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                isVoid ? 'bg-red-600' : 'bg-amber-600'
              }`}
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="flex items-center justify-between gap-1 mt-1.5 overflow-x-auto no-scrollbar">
            {MAIN_STEPS.map((step, index) => {
              const Icon = step.icon;
              const isCurrent = step.id === currentStep;
              const isDone = activeIdx > index;
              const localizedLabel =
                copy.navSteps[step.id as keyof typeof copy.navSteps] ||
                step.shortLabel;
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => onNavigate(step.id)}
                  className={`min-h-[36px] px-2 py-1 rounded-lg flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    isCurrent
                      ? 'bg-amber-100 text-amber-950'
                      : isDone
                      ? 'text-emerald-800 hover:bg-stone-100'
                      : 'text-stone-500 hover:bg-stone-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{localizedLabel}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
}
