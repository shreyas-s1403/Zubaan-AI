import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { RotateCcw, Scale, Phone, Wallet } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckInStep } from './components/CheckInStep';
import { DealStep } from './components/DealStep';
import { DisputeStep } from './components/DisputeStep';
import { FinanceHub } from './components/FinanceHub';
import { GeminiLivePanel, LiveDealUpdate } from './components/GeminiLivePanel';
import { HelperView } from './components/HelperView';
import { KeypadMode } from './components/KeypadMode';
import { LanguageStep } from './components/LanguageStep';
import { PreLaunchLanguageGate } from './components/PreLaunchLanguageGate';
import { ProgressHeader } from './components/ProgressHeader';
import { ReadBackStep } from './components/ReadBackStep';
import { SealStep } from './components/SealStep';
import { SpeakButton } from './components/SpeakButton';
import { TermsStep } from './components/TermsStep';
import { VerifyStep } from './components/VerifyStep';
import { VoiceNavigator } from './components/VoiceNavigator';
import { UI_COPY } from './data/i18n';
import { LANGUAGES, SAMPLE_SCENARIOS, STEP_VOICE_GUIDES } from './data/samples';
import {
  AgreementTerms,
  AssuranceLevel,
  CheckInEntry,
  ConsentShareRecord,
  DocumentCheck,
  LanguageCode,
  LedgerEntry,
  LedgerEntryCategory,
  PartyRole,
  ReadBackState,
  SampleScenario,
  SealedEvidence,
  StepId,
  TranscriptEntry,
  VerificationState,
} from './types';
import { computeSha256Hex } from './utils/crypto';
import {
  StoredAgreementRecord,
  deleteAgreementFromDb,
  getAllAgreementsFromDb,
  saveAgreementToDb,
} from './utils/db';
import {
  computeFinancialSummary,
  formatRupees,
  recomputeLedgerChain,
} from './utils/finance';
import { extractTermsFromTranscript, getFirstMissingField } from './utils/parser';
import { speakText, stopSpeaking } from './utils/speech';

const EMPTY_TERMS: AgreementTerms = {
  workType: '',
  place: '',
  dailyRate: null,
  days: null,
  advance: null,
  payday: '',
  timings: '',
  totalExpectedPay: null,
};

function makeRandomCode(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

function makeAgreementId(): string {
  return `ZBN-2026-${Math.floor(1000 + Math.random() * 9000)}`;
}

export default function App() {
  const initialScenario = SAMPLE_SCENARIOS[0];

  const [hasEnteredApp, setHasEnteredApp] = useState(false);
  const [currentStep, setCurrentStep] = useState<StepId>('language');
  const [agreementId, setAgreementId] = useState<string>(() => makeAgreementId());
  const [workerName, setWorkerName] = useState(initialScenario.workerName);
  const [employerName, setEmployerName] = useState(initialScenario.employerName);
  const [workerLang, setWorkerLang] = useState<LanguageCode>(
    initialScenario.workerLang
  );
  const [employerLang, setEmployerLang] = useState<LanguageCode>(
    initialScenario.employerLang
  );

  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [terms, setTerms] = useState<AgreementTerms>(
    initialScenario.defaultTerms
  );
  const [readBack, setReadBack] = useState<ReadBackState>({
    workerConfirmed: null,
    employerConfirmed: null,
    voidReason: null,
  });

  const [verification, setVerification] = useState<VerificationState>({
    code: makeRandomCode(),
    workerCodeMatched: false,
    employerCodeMatched: false,
    differentVoiceDemo: false,
    voiceMismatchBlocked: false,
  });

  const [documentCheck, setDocumentCheck] = useState<DocumentCheck>({
    fileName: null,
    previewUrl: null,
    documentName: '',
    spokenName: initialScenario.workerName,
    matched: false,
  });

  const [sealed, setSealed] = useState<SealedEvidence | null>(null);
  const [checkIns, setCheckIns] = useState<CheckInEntry[]>(
    initialScenario.initialCheckIns
  );
  const [ledger, setLedger] = useState<LedgerEntry[]>(() =>
    initialScenario.initialLedger.map((item) => ({
      ...item,
      prevHash: 'ZUBAAN-GENESIS',
      entryHash: `PENDING-${item.id}`,
    }))
  );
  const [consentLogs, setConsentLogs] = useState<ConsentShareRecord[]>([]);
  const [caseNotes, setCaseNotes] = useState<string>(
    'Karthik came to the OMR Sholinganallur legal-aid desk reporting ₹4,000 unpaid balance after 20 verified days of construction masonry work at OMR Sholinganallur, Chennai (₹16,000 earned; ₹2,000 advance + ₹8,000 cash + ₹2,000 UPI paid).'
  );
  const [savedAgreements, setSavedAgreements] = useState<StoredAgreementRecord[]>([]);
  const [dbHydrated, setDbHydrated] = useState(false);
  const [autoVoice, setAutoVoice] = useState(true);
  const [showTour, setShowTour] = useState(true);
  const [showLiveVoice, setShowLiveVoice] = useState(true);
  const [liveVoiceActive, setLiveVoiceActive] = useState(false);
  const [liveDealStarted, setLiveDealStarted] = useState(false);

  const financeSummary = useMemo(
    () => computeFinancialSummary(terms, checkIns, ledger),
    [terms, checkIns, ledger]
  );

  // Ensure initial default ledger gets real SHA-256 chain hashes right after mount
  useEffect(() => {
    let active = true;
    const genesis = sealed?.sha256Hash || `ZUBAAN-DRAFT-${agreementId}`;
    recomputeLedgerChain(initialScenario.initialLedger, genesis).then(
      (chained) => {
        if (!active) return;
        setLedger((prev) =>
          prev.length > 0 && prev[0].entryHash.startsWith('PENDING-')
            ? chained
            : prev
        );
      }
    );
    return () => {
      active = false;
    };
  }, [agreementId, initialScenario.initialLedger, sealed?.sha256Hash]);

  const isVoid =
    readBack.workerConfirmed === false || readBack.employerConfirmed === false;
  const isConfirmed =
    readBack.workerConfirmed === true && readBack.employerConfirmed === true;

  const navigateTo = (
    step: StepId,
    nextTerms?: AgreementTerms,
    suppressAutoGuide?: boolean
  ) => {
    stopSpeaking();
    if (step !== 'language') {
      setShowTour(false);
    }
    setCurrentStep(step);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (autoVoice && !suppressAutoGuide && !liveVoiceActive) {
      const termsToCheck = nextTerms ?? terms;
      const skipForMissingTerms =
        step === 'terms' && Boolean(getFirstMissingField(termsToCheck));
      if (!skipForMissingTerms) {
        const guide = STEP_VOICE_GUIDES[workerLang][step];
        if (guide) {
          speakText(guide, workerLang);
        }
      }
    }
  };

  const applySavedRecord = useCallback((rec: StoredAgreementRecord) => {
    stopSpeaking();
    setAgreementId(rec.agreementId);
    setWorkerName(rec.workerName);
    setEmployerName(rec.employerName);
    setWorkerLang(rec.workerLang);
    setEmployerLang(rec.employerLang);
    setTranscript(rec.transcript);
    setTerms(rec.terms);
    setReadBack(rec.readBack);
    setVerification(rec.verification);
    setDocumentCheck(rec.documentCheck);
    setSealed(rec.sealed);
    setCheckIns(rec.checkIns);
    setLedger(rec.ledger || []);
    setConsentLogs(rec.consentLogs || []);
    setCaseNotes(rec.caseNotes || '');
    setShowTour(false);
    setCurrentStep(rec.currentStep || (rec.sealed ? 'seal' : 'verify'));
  }, []);

  // Load saved agreements from IndexedDB on startup (without bypassing pre-launch gate)
  useEffect(() => {
    let active = true;
    getAllAgreementsFromDb().then((records) => {
      if (!active) return;
      setSavedAgreements(records);
      setDbHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleEnterFromGate = (chosenLang: LanguageCode, targetStep: StepId = 'language') => {
    stopSpeaking();
    setWorkerLang(chosenLang);
    if (chosenLang === 'en' && employerLang === 'en') {
      setEmployerLang('ta');
    }
    setHasEnteredApp(true);
    setCurrentStep(targetStep);
    setShowTour(targetStep === 'language');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (autoVoice && !liveVoiceActive) {
      const guide = STEP_VOICE_GUIDES[chosenLang][targetStep];
      if (guide) {
        speakText(guide, chosenLang);
      }
    }
  };

  // Persist to IndexedDB as soon as an agreement is confirmed (both Haan) or sealed
  useEffect(() => {
    if (!dbHydrated) return;
    if (!isConfirmed && !sealed) return;

    const record: StoredAgreementRecord = {
      agreementId,
      updatedAt: Date.now(),
      status: sealed ? 'sealed' : 'confirmed',
      currentStep: currentStep === 'language' ? (sealed ? 'seal' : 'verify') : currentStep,
      workerName,
      employerName,
      workerLang,
      employerLang,
      transcript,
      terms,
      readBack,
      verification,
      documentCheck,
      sealed,
      checkIns,
      ledger,
      consentLogs,
      caseNotes,
    };

    saveAgreementToDb(record).then((ok) => {
      if (!ok) return;
      setSavedAgreements((prev) => {
        const filtered = prev.filter((item) => item.agreementId !== record.agreementId);
        return [record, ...filtered];
      });
    });
  }, [
    dbHydrated,
    isConfirmed,
    sealed,
    agreementId,
    currentStep,
    workerName,
    employerName,
    workerLang,
    employerLang,
    transcript,
    terms,
    readBack,
    verification,
    documentCheck,
    checkIns,
    ledger,
    consentLogs,
    caseNotes,
  ]);

  const handleDeleteSaved = async (idToDelete: string) => {
    await deleteAgreementFromDb(idToDelete);
    setSavedAgreements((prev) =>
      prev.filter((item) => item.agreementId !== idToDelete)
    );
  };

  const applyLedgerUpdate = useCallback(
    async (
      nextRaw: Omit<LedgerEntry, 'prevHash' | 'entryHash'>[],
      targetAgreementId?: string
    ) => {
      const genesis =
        sealed?.sha256Hash ||
        `ZUBAAN-DRAFT-${targetAgreementId || agreementId}`;
      const chained = await recomputeLedgerChain(nextRaw, genesis);
      setLedger(chained);
    },
    [agreementId, sealed?.sha256Hash]
  );

  const handleAddLedgerEntry = async (params: {
    category: LedgerEntryCategory;
    amount: number;
    daysWorked?: number;
    dailyRate?: number;
    txReference: string;
    note: string;
    enteredBy: PartyRole;
  }) => {
    const nowIso = new Date().toISOString();
    const dateLabel = new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const modeMap: Record<LedgerEntryCategory, LedgerEntry['paymentMode']> = {
      wage_earned: 'wage',
      cash_payment: 'cash',
      upi_payment: 'upi',
      advance: 'advance',
      deduction: 'deduction',
    };

    const newEntry: Omit<LedgerEntry, 'prevHash' | 'entryHash'> = {
      id: `ldg-${Date.now()}`,
      agreementId,
      monthKey: '2026-12',
      dateLabel,
      createdAt: nowIso,
      category: params.category,
      paymentMode: modeMap[params.category],
      amount: params.amount,
      daysWorked: params.daysWorked,
      dailyRate: params.dailyRate,
      txReference: params.txReference,
      note: params.note,
      enteredBy: params.enteredBy,
      workerConfirmed: params.enteredBy === 'worker',
      workerConfirmedAt: params.enteredBy === 'worker' ? nowIso : undefined,
      employerConfirmed: params.enteredBy === 'employer',
      employerConfirmedAt: params.enteredBy === 'employer' ? nowIso : undefined,
    };

    await applyLedgerUpdate([...ledger, newEntry]);
  };

  const handleConfirmLedgerEntry = async (entryId: string, role: PartyRole) => {
    const nowIso = new Date().toISOString();
    const updated = ledger.map((item) => {
      if (item.id !== entryId) return item;
      return {
        ...item,
        workerConfirmed: role === 'worker' ? true : item.workerConfirmed,
        workerConfirmedAt:
          role === 'worker' ? nowIso : item.workerConfirmedAt,
        employerConfirmed: role === 'employer' ? true : item.employerConfirmed,
        employerConfirmedAt:
          role === 'employer' ? nowIso : item.employerConfirmedAt,
        disputed: false,
      };
    });
    await applyLedgerUpdate(updated);
  };

  const handleDisputeLedgerEntry = async (
    entryId: string,
    reportedAmount: number,
    reason: string
  ) => {
    const updated = ledger.map((item) => {
      if (item.id !== entryId) return item;
      return {
        ...item,
        disputed: true,
        workerConfirmed: false,
        workerReportedAmount: reportedAmount,
        disputeNote: `${reason} Contractor logged ${formatRupees(
          item.amount
        )}; worker reported ${formatRupees(reportedAmount)}.`,
      };
    });
    await applyLedgerUpdate(updated);
  };

  const handleSimulateConflict = async () => {
    if (ledger.some((l) => l.disputed)) return;
    const nowIso = new Date().toISOString();
    const conflictEntry: Omit<LedgerEntry, 'prevHash' | 'entryHash'> = {
      id: `ldg-conflict-${Date.now()}`,
      agreementId,
      monthKey: '2026-12',
      dateLabel: 'Today',
      createdAt: nowIso,
      category: 'cash_payment',
      paymentMode: 'cash',
      amount: 4000,
      txReference: `ZBN-CASH-CONF-${String(Date.now()).slice(-4)}`,
      note: 'Final cash settlement (offline cash — not a bank transaction)',
      enteredBy: 'employer',
      workerConfirmed: false,
      employerConfirmed: true,
      employerConfirmedAt: nowIso,
      disputed: true,
      workerReportedAmount: 2500,
      disputeNote: `Contractor logged ₹4,000 cash settlement, while ${workerName} reported receiving ₹2,500 (₹1,500 gap detected).`,
    };
    await applyLedgerUpdate([...ledger, conflictEntry]);
  };

  const handleResolveDisputedEntry = async (
    entryId: string,
    useAmount: number
  ) => {
    const nowIso = new Date().toISOString();
    const updated = ledger.map((item) => {
      if (item.id !== entryId) return item;
      return {
        ...item,
        amount: useAmount,
        disputed: false,
        disputeNote: undefined,
        workerConfirmed: true,
        workerConfirmedAt: nowIso,
        employerConfirmed: true,
        employerConfirmedAt: nowIso,
        note: `${item.note} [Reconciled mutually at ${formatRupees(useAmount)}]`,
      };
    });
    await applyLedgerUpdate(updated);
  };

  const computeAndSeal = useCallback(
    async (docCheckToUse: DocumentCheck) => {
      const timestamp = new Date().toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });

      let assurance: AssuranceLevel = 'Basic';
      if (
        verification.workerCodeMatched &&
        verification.employerCodeMatched &&
        !verification.voiceMismatchBlocked
      ) {
        assurance = docCheckToUse.matched ? 'Strong' : 'Verified';
      } else if (docCheckToUse.matched) {
        assurance = 'Strong';
      }

      const payload = {
        agreementId,
        timestamp,
        parties: {
          worker: { name: workerName, language: workerLang, agreed: true },
          employer: { name: employerName, language: employerLang, agreed: true },
        },
        terms,
        verificationCode: verification.code,
        assurance,
      };

      const sha256Hash = await computeSha256Hex(payload);
      setSealed({
        agreementId,
        timestamp,
        sha256Hash,
        assurance,
        documentCheck: docCheckToUse.fileName ? docCheckToUse : null,
      });
    },
    [
      agreementId,
      employerLang,
      employerName,
      terms,
      verification,
      workerLang,
      workerName,
    ]
  );

  useEffect(() => {
    if (currentStep === 'seal' && !sealed) {
      computeAndSeal(documentCheck);
    }
  }, [currentStep, sealed, computeAndSeal, documentCheck]);

  const loadScenario = (
    scenario: SampleScenario,
    goToStep: StepId = 'deal',
    suppressAutoGuide?: boolean
  ) => {
    stopSpeaking();
    const nextId = `ZBN-2026-${scenario.dealCode}`;
    setAgreementId(nextId);
    setWorkerName(scenario.workerName);
    setEmployerName(scenario.employerName);
    setWorkerLang(scenario.workerLang);
    setEmployerLang(scenario.employerLang);
    setTranscript([
      {
        id: `preset-${Date.now()}`,
        speaker: 'worker',
        speakerName: scenario.workerName,
        language: scenario.workerLang,
        text: scenario.sampleDealHindi,
        timestamp: 'Just now',
      },
    ]);
    setTerms({ ...scenario.defaultTerms });
    setReadBack({
      workerConfirmed: null,
      employerConfirmed: null,
      voidReason: null,
    });
    setVerification({
      code: scenario.dealCode || makeRandomCode(),
      workerCodeMatched: false,
      employerCodeMatched: false,
      differentVoiceDemo: false,
      voiceMismatchBlocked: false,
    });
    setDocumentCheck({
      fileName: null,
      previewUrl: null,
      documentName: '',
      spokenName: scenario.workerName,
      matched: false,
    });
    setSealed(null);
    setCheckIns([...scenario.initialCheckIns]);
    setConsentLogs([]);
    recomputeLedgerChain(
      scenario.initialLedger.map((l) => ({ ...l, agreementId: nextId })),
      `ZUBAAN-DRAFT-${nextId}`
    ).then(setLedger);
    setCaseNotes(scenario.sampleDealNote);
    navigateTo(goToStep, scenario.defaultTerms, suppressAutoGuide);
  };

  const resetFreshDeal = () => {
    stopSpeaking();
    setAgreementId(makeAgreementId());
    setTranscript([]);
    setTerms({ ...EMPTY_TERMS });
    setReadBack({
      workerConfirmed: null,
      employerConfirmed: null,
      voidReason: null,
    });
    setVerification({
      code: makeRandomCode(),
      workerCodeMatched: false,
      employerCodeMatched: false,
      differentVoiceDemo: false,
      voiceMismatchBlocked: false,
    });
    setDocumentCheck({
      fileName: null,
      previewUrl: null,
      documentName: '',
      spokenName: workerName,
      matched: false,
    });
    setSealed(null);
    setCheckIns([]);
    setLedger([]);
    setConsentLogs([]);
    setCaseNotes('');
    navigateTo('language');
  };

  const handleExtractFromTranscript = () => {
    const combined = transcript.map((t) => t.text).join(' ');
    const parsed = extractTermsFromTranscript(combined);
    setTerms(parsed);
    setLiveDealStarted(true);
    navigateTo('terms', parsed);
  };

  const handleLiveUpdateDealTerms = (patch: LiveDealUpdate) => {
    const shouldStartFresh =
      !liveDealStarted && transcript.length === 0 && !sealed && !isConfirmed;
    const base: AgreementTerms = shouldStartFresh ? { ...EMPTY_TERMS } : { ...terms };

    if (patch.workType !== undefined) base.workType = patch.workType;
    if (patch.place !== undefined) base.place = patch.place;
    if (patch.dailyRate !== undefined) base.dailyRate = patch.dailyRate;
    if (patch.days !== undefined) base.days = patch.days;
    if (patch.advance !== undefined) base.advance = patch.advance;
    if (patch.payday !== undefined) base.payday = patch.payday;
    if (patch.timings !== undefined) base.timings = patch.timings;

    if (base.dailyRate && base.days) {
      base.totalExpectedPay = base.dailyRate * base.days;
    }

    setTerms(base);
    setLiveDealStarted(true);
    setSealed(null);
    setReadBack({
      workerConfirmed: null,
      employerConfirmed: null,
      voidReason: null,
    });

    if (patch.spokenSummary) {
      setTranscript((prev) => [
        ...prev,
        {
          id: `live-${Date.now()}`,
          speaker: 'employer',
          speakerName: employerName,
          language: workerLang,
          text: patch.spokenSummary as string,
          timestamp: 'Just now (Live)',
        },
      ]);
    }

    if (patch.openTermsScreen !== false) {
      navigateTo('terms', base, true);
    }
  };

  const copy = UI_COPY[workerLang] || UI_COPY.ta;
  const stepHeading = copy.stepTitles;

  const showSidebar =
    currentStep !== 'keypad' &&
    currentStep !== 'helper' &&
    currentStep !== 'finance';

  const sidebarSpeech =
    workerLang === 'ta'
      ? `தொழிலாளர் ${workerName}, ஒப்பந்ததாரர் ${employerName}. இடம் ${terms.place || 'குறிப்பிடப்படவில்லை'}. தினக்கூலி ${terms.dailyRate || 0} ரூபாய், ${terms.days || 0} நாட்கள், மொத்த எதிர்பார்க்கப்படும் தொகை ${terms.totalExpectedPay || 0} ரூபாய்.`
      : workerLang === 'hi'
      ? `मज़दूर ${workerName}, ठेकेदार ${employerName}। जगह ${terms.place || 'नहीं भरी'}। रोज़ाना मजदूरी ${terms.dailyRate || 0} रुपये, ${terms.days || 0} दिन, कुल अनुमानित राशि ${terms.totalExpectedPay || 0} रुपये।`
      : `Worker ${workerName} and Employer ${employerName}. Site ${terms.place || 'not set'}. Daily rate ${terms.dailyRate || 0} rupees for ${terms.days || 0} days, expected total ${terms.totalExpectedPay || 0} rupees.`;

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence mode="wait">
        {!hasEnteredApp ? (
          <motion.div
            key="pre-launch-gate"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
          >
            <PreLaunchLanguageGate
              initialLang={workerLang}
              onEnterApp={handleEnterFromGate}
            />
          </motion.div>
        ) : (
          <motion.div
            key="main-app-shell"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="min-h-screen flex flex-col bg-[#FAF8F4] text-[#1A1D21]"
          >
        <ProgressHeader
          currentStep={currentStep}
          workerLang={workerLang}
          onNavigate={navigateTo}
          agreementId={agreementId}
          isVoid={isVoid}
          isSealed={Boolean(sealed)}
          autoVoice={autoVoice}
          onToggleAutoVoice={() => {
            if (autoVoice) stopSpeaking();
            setAutoVoice((prev) => !prev);
          }}
          showTour={showTour}
          onToggleTour={() => {
            stopSpeaking();
            setShowTour((prev) => !prev);
          }}
          showLiveVoice={showLiveVoice}
          onToggleLiveVoice={() => setShowLiveVoice((prev) => !prev)}
        />

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6 sm:py-8 space-y-6">
          {showLiveVoice && (
            <GeminiLivePanel
              selectedLang={workerLang}
              onNavigateToScreen={(screen) => navigateTo(screen, undefined, true)}
              onChangeLanguage={(lang) => setWorkerLang(lang)}
              onUseSampleDeal={() =>
                loadScenario(SAMPLE_SCENARIOS[0], 'deal', true)
              }
              onUpdateDealTerms={handleLiveUpdateDealTerms}
              onConnectionChange={setLiveVoiceActive}
              compact
              onClose={() => {
                setLiveVoiceActive(false);
                setShowLiveVoice(false);
              }}
            />
          )}

          <div
            className={
              showSidebar
                ? 'grid grid-cols-1 lg:grid-cols-12 gap-8 items-start'
                : 'w-full'
            }
          >
            {/* Main Step Canvas */}
            <div className={showSidebar ? 'lg:col-span-8 space-y-5' : 'space-y-5'}>
              {currentStep === 'language' && (
                <div className="rounded-2xl border border-stone-200 bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex-1 min-w-[220px]">
                    <div className="text-xs font-extrabold text-amber-800">
                      {copy.positioningTagline}
                    </div>
                    <div className="text-xs text-stone-600">
                      {copy.positioningSubtitle}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <SpeakButton
                      text={`${copy.positioningTagline}. ${copy.positioningSubtitle}`}
                      lang={workerLang}
                      variant="pill"
                      ariaLabel="Read platform summary aloud"
                    />
                    <button
                      type="button"
                      onClick={() => navigateTo('finance')}
                      className="min-h-[44px] px-4 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-extrabold flex items-center gap-2 shrink-0"
                    >
                      <Wallet className="w-4 h-4" />
                      <span>{copy.openWageLedger}</span>
                    </button>
                  </div>
                </div>
              )}

              {showTour && (
                <VoiceNavigator
                  selectedLang={workerLang}
                  onSelectLang={(lang) => setWorkerLang(lang)}
                  onJumpToStep={(step) => navigateTo(step)}
                  onClose={() => setShowTour(false)}
                />
              )}

              {currentStep !== 'helper' &&
                currentStep !== 'keypad' &&
                currentStep !== 'finance' && (
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-stone-900">
                      {stepHeading[currentStep].title}
                    </h1>
                    <p className="text-sm sm:text-base text-stone-600">
                      {stepHeading[currentStep].subtitle}
                    </p>
                  </div>
                  <SpeakButton
                    text={STEP_VOICE_GUIDES[workerLang][currentStep]}
                    lang={workerLang}
                    variant="primary"
                    label={copy.listen}
                    ariaLabel="Listen to this screen instructions"
                  />
                </div>
              )}

              <AnimatePresence mode="wait">
                <motion.div
                  key={currentStep}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                >

            {currentStep === 'language' && (
              <LanguageStep
                workerName={workerName}
                employerName={employerName}
                workerLang={workerLang}
                employerLang={employerLang}
                savedAgreements={savedAgreements}
                activeAgreementId={agreementId}
                onChangeWorkerLang={setWorkerLang}
                onChangeEmployerLang={setEmployerLang}
                onChangeNames={(w, e) => {
                  setWorkerName(w);
                  setEmployerName(e);
                }}
                onLoadScenario={(sc) => loadScenario(sc, 'deal')}
                onLoadSaved={(rec) => applySavedRecord(rec)}
                onDeleteSaved={handleDeleteSaved}
                onNext={() => navigateTo('deal')}
              />
            )}

            {currentStep === 'deal' && (
              <DealStep
                workerName={workerName}
                employerName={employerName}
                workerLang={workerLang}
                employerLang={employerLang}
                transcript={transcript}
                onAddEntry={(entry) => setTranscript((prev) => [...prev, entry])}
                onClearTranscript={() => setTranscript([])}
                onExtractTerms={handleExtractFromTranscript}
              />
            )}

            {currentStep === 'terms' && (
              <TermsStep
                terms={terms}
                workerLang={workerLang}
                onUpdateTerms={setTerms}
                onNext={() => navigateTo('readback')}
                suppressAutoSpeak={liveVoiceActive}
              />
            )}

            {currentStep === 'readback' && (
              <ReadBackStep
                workerName={workerName}
                employerName={employerName}
                workerLang={workerLang}
                employerLang={employerLang}
                terms={terms}
                readBack={readBack}
                onUpdateReadBack={setReadBack}
                onBackToTerms={() => navigateTo('terms')}
                onNext={() => navigateTo('verify')}
              />
            )}

            {currentStep === 'verify' && (
              <VerifyStep
                workerName={workerName}
                employerName={employerName}
                workerLang={workerLang}
                employerLang={employerLang}
                verification={verification}
                onUpdateVerification={setVerification}
                onNext={() => {
                  setSealed(null);
                  navigateTo('seal');
                }}
              />
            )}

            {currentStep === 'seal' && (
              <SealStep
                workerName={workerName}
                employerName={employerName}
                workerLang={workerLang}
                employerLang={employerLang}
                terms={terms}
                sealed={sealed}
                documentCheck={documentCheck}
                onUpdateDocumentCheck={setDocumentCheck}
                onSealNow={(docCheck) => computeAndSeal(docCheck)}
                onGoToCheckIn={() => navigateTo('checkin')}
                onGoToFinance={() => navigateTo('finance')}
              />
            )}

            {currentStep === 'checkin' && (
              <CheckInStep
                workerName={workerName}
                workerLang={workerLang}
                terms={terms}
                checkIns={checkIns}
                settledTotal={financeSummary.totalSettled}
                onAddCheckIn={(entry) =>
                  setCheckIns((prev) => [...prev, entry])
                }
                onGoToDispute={() => navigateTo('dispute')}
                onOpenFinance={() => navigateTo('finance')}
              />
            )}

            {currentStep === 'dispute' && (
              <DisputeStep
                workerName={workerName}
                employerName={employerName}
                workerLang={workerLang}
                employerLang={employerLang}
                terms={terms}
                checkIns={checkIns}
                settledTotal={financeSummary.totalSettled}
                onGoToHelper={() => navigateTo('helper')}
                onOpenFinance={() => navigateTo('finance')}
              />
            )}

            {currentStep === 'finance' && (
              <FinanceHub
                agreementId={agreementId}
                workerName={workerName}
                employerName={employerName}
                workerLang={workerLang}
                terms={terms}
                checkIns={checkIns}
                ledger={ledger}
                sealed={sealed}
                isConfirmed={isConfirmed}
                savedAgreements={savedAgreements}
                consentLogs={consentLogs}
                onAddLedgerEntry={handleAddLedgerEntry}
                onConfirmLedgerEntry={handleConfirmLedgerEntry}
                onDisputeLedgerEntry={handleDisputeLedgerEntry}
                onSimulateConflict={handleSimulateConflict}
                onResolveDisputedEntry={handleResolveDisputedEntry}
                onGrantConsent={(rec) =>
                  setConsentLogs((prev) => [rec, ...prev])
                }
                onRevokeConsent={(id) =>
                  setConsentLogs((prev) =>
                    prev.map((c) => (c.id === id ? { ...c, revoked: true } : c))
                  )
                }
                onLoadConstructionDemo={() =>
                  loadScenario(SAMPLE_SCENARIOS[0], 'finance', true)
                }
                onOpenIvrSimulation={() => navigateTo('keypad')}
                onOpenHelperDesk={() => navigateTo('helper')}
              />
            )}

            {currentStep === 'helper' && (
              <HelperView
                workerName={workerName}
                employerName={employerName}
                workerLang={workerLang}
                employerLang={employerLang}
                terms={terms}
                sealed={sealed}
                checkIns={checkIns}
                financeSummary={financeSummary}
                caseNotes={caseNotes}
                onChangeCaseNotes={setCaseNotes}
              />
            )}

            {currentStep === 'keypad' && (
              <KeypadMode
                agreementId={agreementId}
                verificationCode={verification.code}
                workerName={workerName}
                workerLang={workerLang}
                terms={terms}
                checkIns={checkIns}
                ledger={ledger}
                savedAgreements={savedAgreements}
                onConfirmPendingEntry={(entryId) =>
                  handleConfirmLedgerEntry(entryId, 'worker')
                }
              />
            )}

                </motion.div>
              </AnimatePresence>

              {/* Mobile-accessible mode & reset links */}
              {showSidebar && (
                <div className="lg:hidden pt-4 border-t border-stone-200 grid grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => navigateTo('finance')}
                    className="min-h-[56px] rounded-2xl bg-stone-900 text-white font-bold text-xs flex items-center justify-center gap-1.5 px-2"
                  >
                    <Wallet className="w-4 h-4" />
                    <span>{copy.wageLedgerNav}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateTo('helper')}
                    className="min-h-[56px] rounded-2xl border border-stone-300 bg-white text-stone-900 font-bold text-xs flex items-center justify-center gap-1.5 px-2"
                  >
                    <Scale className="w-4 h-4" />
                    <span>{copy.helperView}</span>
                  </button>
                  <button
                    type="button"
                    onClick={resetFreshDeal}
                    className="min-h-[56px] rounded-2xl border border-stone-300 bg-white text-stone-900 font-bold text-xs flex items-center justify-center gap-1.5 px-2"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>{copy.freshDeal}</span>
                  </button>
                </div>
              )}
            </div>

            {/* Desktop Witness Summary Sidebar */}
            {showSidebar && (
              <aside className="hidden lg:block lg:col-span-4 sticky top-28 space-y-4">
                <div className="rounded-3xl border border-stone-200 bg-white p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tabular text-xs font-bold text-stone-500">
                      {agreementId}
                    </span>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs font-extrabold ${
                          isVoid
                            ? 'text-red-700'
                            : sealed
                            ? 'text-emerald-800'
                            : 'text-amber-800'
                        }`}
                      >
                        {isVoid ? 'Void' : sealed ? 'Sealed' : 'In Progress'}
                      </span>
                      <SpeakButton
                        text={sidebarSpeech}
                        lang={workerLang}
                        variant="pill"
                        ariaLabel="Read deal summary sidebar aloud"
                      />
                    </div>
                  </div>

                  <div className="space-y-2 border-t border-stone-100 pt-3 text-sm">
                    <div className="flex justify-between">
                      <span className="text-stone-500">{copy.workerLabel}</span>
                      <span className="font-bold text-stone-900">
                        {workerName} · {LANGUAGES[workerLang].nativeName}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-500">{copy.employerLabel}</span>
                      <span className="font-bold text-stone-900">
                        {employerName} · {LANGUAGES[employerLang].nativeName}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-stone-500">Place</span>
                      <span className="font-bold text-stone-900 text-right truncate">
                        {terms.place || '—'}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-stone-500">Rate &amp; Days</span>
                      <span className="font-bold text-stone-900 tabular-nums">
                        {terms.dailyRate ? `₹${terms.dailyRate}/day` : '—'}
                        {terms.days ? ` · ${terms.days}d` : ''}
                      </span>
                    </div>
                    {terms.timings && (
                      <div className="flex justify-between gap-2">
                        <span className="text-stone-500">Timings</span>
                        <span className="font-bold text-stone-900 text-right">
                          {terms.timings}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-stone-500">Expected Total</span>
                      <span className="font-extrabold text-stone-900 tabular-nums">
                        {terms.totalExpectedPay
                          ? `₹${terms.totalExpectedPay.toLocaleString('en-IN')}`
                          : '—'}
                      </span>
                    </div>
                  </div>

                  <div className="border-t border-stone-100 pt-3 space-y-2">
                    <div className="text-xs font-bold text-stone-500">
                      {copy.demoScenariosHeading}
                    </div>
                    {SAMPLE_SCENARIOS.map((sc) => (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() => loadScenario(sc, 'deal')}
                        className="w-full min-h-[48px] px-3.5 py-2 rounded-xl border border-stone-200 hover:border-amber-500 bg-[#FAF8F4] text-left transition-colors"
                      >
                        <div className="text-xs font-extrabold text-stone-900">
                          {sc.title}
                        </div>
                        <div className="text-[11px] text-stone-600">
                          {sc.subtitle}
                        </div>
                      </button>
                    ))}

                    <button
                      type="button"
                      onClick={resetFreshDeal}
                      className="w-full min-h-[48px] px-3.5 rounded-xl border border-stone-200 hover:bg-stone-100 text-xs font-bold text-stone-700 flex items-center justify-center gap-2"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{copy.freshDeal}</span>
                    </button>
                  </div>

                  {savedAgreements.length > 0 && (
                    <div className="border-t border-stone-100 pt-3 space-y-2">
                      <div className="text-xs font-bold text-emerald-800">
                        {copy.savedOnDevice}
                      </div>
                      <div className="space-y-1.5 max-h-[160px] overflow-y-auto">
                        {savedAgreements.map((rec) => (
                          <button
                            key={rec.agreementId}
                            type="button"
                            onClick={() => applySavedRecord(rec)}
                            className={`w-full min-h-[44px] px-3 py-2 rounded-xl border text-left transition-colors ${
                              rec.agreementId === agreementId
                                ? 'border-emerald-600 bg-emerald-50'
                                : 'border-stone-200 hover:border-stone-300 bg-white'
                            }`}
                          >
                            <div className="text-xs font-extrabold text-stone-900 truncate">
                              {rec.workerName} &amp; {rec.employerName}
                            </div>
                            <div className="text-[11px] text-stone-600 truncate">
                              {rec.agreementId} · {rec.status === 'sealed' ? 'Sealed' : 'Confirmed'}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="border-t border-stone-100 pt-3 space-y-2">
                    <button
                      type="button"
                      onClick={() => navigateTo('finance')}
                      className="w-full min-h-[48px] px-3.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-extrabold flex items-center justify-between gap-2"
                    >
                      <span className="flex items-center gap-2">
                        <Wallet className="w-4 h-4 text-amber-400" />
                        <span>{copy.wageLedgerNav}</span>
                      </span>
                      <span className="tabular-nums text-amber-400">
                        Due {formatRupees(financeSummary.remainingBalance)}
                      </span>
                    </button>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => navigateTo('helper')}
                        className="min-h-[48px] rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-900 text-xs font-bold flex items-center justify-center gap-1.5"
                      >
                        <Scale className="w-4 h-4" />
                        <span>{copy.helperView}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => navigateTo('keypad')}
                        className="min-h-[48px] rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-900 text-xs font-bold flex items-center justify-center gap-1.5"
                      >
                        <Phone className="w-4 h-4" />
                        <span>{copy.ivrKeypadNav}</span>
                      </button>
                    </div>
                  </div>

                  <p className="text-[11px] text-stone-500 leading-relaxed border-t border-stone-100 pt-3">
                    {copy.positioningTagline}. Voice matching, document matching, and toll-free IVR are simulated locally in this browser app.
                  </p>
                </div>
              </aside>
            )}
          </div>
        </main>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
