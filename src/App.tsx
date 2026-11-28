import { RotateCcw, Scale, Phone } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { CheckInStep } from './components/CheckInStep';
import { DealStep } from './components/DealStep';
import { DisputeStep } from './components/DisputeStep';
import { GeminiLivePanel, LiveDealUpdate } from './components/GeminiLivePanel';
import { HelperView } from './components/HelperView';
import { KeypadMode } from './components/KeypadMode';
import { LanguageStep } from './components/LanguageStep';
import { ProgressHeader } from './components/ProgressHeader';
import { ReadBackStep } from './components/ReadBackStep';
import { SealStep } from './components/SealStep';
import { SpeakButton } from './components/SpeakButton';
import { TermsStep } from './components/TermsStep';
import { VerifyStep } from './components/VerifyStep';
import { VoiceNavigator } from './components/VoiceNavigator';
import { LANGUAGES, SAMPLE_SCENARIOS, STEP_VOICE_GUIDES } from './data/samples';
import {
  AgreementTerms,
  AssuranceLevel,
  CheckInEntry,
  DocumentCheck,
  LanguageCode,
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
  const [caseNotes, setCaseNotes] = useState<string>(
    'Worker came to the legal-aid desk reporting unpaid balance after 6 days of site work. Employer acknowledged attendance verbally.'
  );
  const [savedAgreements, setSavedAgreements] = useState<StoredAgreementRecord[]>([]);
  const [dbHydrated, setDbHydrated] = useState(false);
  const [autoVoice, setAutoVoice] = useState(true);
  const [showTour, setShowTour] = useState(true);
  const [showLiveVoice, setShowLiveVoice] = useState(true);
  const [liveVoiceActive, setLiveVoiceActive] = useState(false);
  const [liveDealStarted, setLiveDealStarted] = useState(false);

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
    setCaseNotes(rec.caseNotes || '');
    setShowTour(false);
    setCurrentStep(rec.currentStep || (rec.sealed ? 'seal' : 'verify'));
  }, []);

  // Load saved agreements from IndexedDB on startup
  useEffect(() => {
    let active = true;
    getAllAgreementsFromDb().then((records) => {
      if (!active) return;
      setSavedAgreements(records);
      if (records.length > 0) {
        applySavedRecord(records[0]);
      }
      setDbHydrated(true);
    });
    return () => {
      active = false;
    };
  }, [applySavedRecord]);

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
    caseNotes,
  ]);

  const handleDeleteSaved = async (idToDelete: string) => {
    await deleteAgreementFromDb(idToDelete);
    setSavedAgreements((prev) =>
      prev.filter((item) => item.agreementId !== idToDelete)
    );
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
    setAgreementId(makeAgreementId());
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
      spokenName: scenario.workerName,
      matched: false,
    });
    setSealed(null);
    setCheckIns([...scenario.initialCheckIns]);
    setCaseNotes(
      'Worker came to the legal-aid desk reporting unpaid balance after 6 days of site work. Employer acknowledged attendance verbally.'
    );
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

  const stepHeading: Record<StepId, { title: string; subtitle: string }> = {
    language: {
      title: '1. Choose Languages',
      subtitle: 'Worker and Employer each tap their language and hear a greeting.',
    },
    deal: {
      title: '2. Speak the Deal',
      subtitle: 'Tap a microphone button to speak, or use the Hindi sample.',
    },
    terms: {
      title: '3. Check Terms',
      subtitle: 'Review the icons below and answer any short spoken question.',
    },
    readback: {
      title: '4. Read-Back & Haan',
      subtitle: 'Both listen in their own language and say Haan or Nahi.',
    },
    verify: {
      title: '5. Voice Code Check',
      subtitle: 'Both speak the 4-digit code aloud before sealing.',
    },
    seal: {
      title: '6. Sealed Evidence Card',
      subtitle: 'SHA-256 fingerprint computed in your browser.',
    },
    checkin: {
      title: '7. Daily & Weekly Check-In',
      subtitle: 'Tap Haan or Nahi for work days and payments.',
    },
    dispute: {
      title: '8. Dispute & Settlement',
      subtitle: 'Replay agreed terms, compare timeline, settle or get free help.',
    },
    helper: {
      title: 'Legal-Aid Helper View',
      subtitle: 'Review evidence, dictate notes, and draft a complaint letter.',
    },
    keypad: {
      title: 'Button-Phone Keypad Mode',
      subtitle: 'Plain-phone DTMF voice flow simulator.',
    },
  };

  const showSidebar = currentStep !== 'keypad' && currentStep !== 'helper';

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F4] text-[#1A1D21]">
      <ProgressHeader
        currentStep={currentStep}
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
            {showTour && (
              <VoiceNavigator
                selectedLang={workerLang}
                onSelectLang={(lang) => setWorkerLang(lang)}
                onJumpToStep={(step) => navigateTo(step)}
                onClose={() => setShowTour(false)}
              />
            )}

            {currentStep !== 'helper' && currentStep !== 'keypad' && (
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
                  label="Listen"
                  ariaLabel="Listen to this screen instructions"
                />
              </div>
            )}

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
              />
            )}

            {currentStep === 'checkin' && (
              <CheckInStep
                workerName={workerName}
                workerLang={workerLang}
                terms={terms}
                checkIns={checkIns}
                onAddCheckIn={(entry) =>
                  setCheckIns((prev) => [...prev, entry])
                }
                onGoToDispute={() => navigateTo('dispute')}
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
                onGoToHelper={() => navigateTo('helper')}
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
                caseNotes={caseNotes}
                onChangeCaseNotes={setCaseNotes}
              />
            )}

            {currentStep === 'keypad' && (
              <KeypadMode
                workerName={workerName}
                workerLang={workerLang}
                terms={terms}
              />
            )}

            {/* Mobile-accessible mode & reset links */}
            {showSidebar && (
              <div className="lg:hidden pt-4 border-t border-stone-200 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => navigateTo('helper')}
                  className="min-h-[56px] rounded-2xl border border-stone-300 bg-white text-stone-900 font-bold text-sm flex items-center justify-center gap-2"
                >
                  <Scale className="w-4 h-4" />
                  <span>Helper View</span>
                </button>
                <button
                  type="button"
                  onClick={resetFreshDeal}
                  className="min-h-[56px] rounded-2xl border border-stone-300 bg-white text-stone-900 font-bold text-sm flex items-center justify-center gap-2"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Fresh Deal</span>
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
                </div>

                <div className="space-y-2 border-t border-stone-100 pt-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-stone-500">Worker</span>
                    <span className="font-bold text-stone-900">
                      {workerName} · {LANGUAGES[workerLang].nativeName}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-500">Employer</span>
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
                    Load Prebuilt Scenario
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
                    <span>Start Fresh Blank Deal</span>
                  </button>
                </div>

                {savedAgreements.length > 0 && (
                  <div className="border-t border-stone-100 pt-3 space-y-2">
                    <div className="text-xs font-bold text-emerald-800">
                      Saved in Browser (IndexedDB)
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

                <div className="border-t border-stone-100 pt-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => navigateTo('helper')}
                    className="min-h-[48px] rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-900 text-xs font-bold flex items-center justify-center gap-1.5"
                  >
                    <Scale className="w-4 h-4" />
                    <span>Helper View</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateTo('keypad')}
                    className="min-h-[48px] rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-900 text-xs font-bold flex items-center justify-center gap-1.5"
                  >
                    <Phone className="w-4 h-4" />
                    <span>Keypad Mode</span>
                  </button>
                </div>

                <p className="text-[11px] text-stone-500 leading-relaxed border-t border-stone-100 pt-3">
                  Prototype honesty: Voice matching, document matching, and telephony are simulated in this browser app. Confirmed agreements are saved locally in IndexedDB with no backend.
                </p>
              </div>
            </aside>
          )}
        </div>
      </main>
    </div>
  );
}
