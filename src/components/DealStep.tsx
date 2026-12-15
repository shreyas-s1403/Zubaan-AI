import {
  AlertTriangle,
  ArrowRight,
  HardHat,
  Mic,
  MicOff,
  ShieldAlert,
  Sparkles,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { UI_COPY } from '../data/i18n';
import { LANGUAGES, SAMPLE_HINDI_DEAL, SAMPLE_TAMIL_DEAL } from '../data/samples';
import { LanguageCode, PartyRole, TranscriptEntry } from '../types';
import {
  RoleMismatchResult,
  checkSpeakerRoleMismatch,
  checkTextSafetyGuardrail,
  sanitizeAndCheckPii,
} from '../utils/guardrails';
import {
  RecognitionHandle,
  isSpeechRecognitionSupported,
  speakText,
  startSpeechRecognition,
} from '../utils/speech';
import { ActiveUserRole } from './PreLaunchLanguageGate';
import { SpeakButton } from './SpeakButton';

interface DealStepProps {
  activeRole?: ActiveUserRole;
  workerName: string;
  employerName: string;
  workerLang: LanguageCode;
  employerLang: LanguageCode;
  transcript: TranscriptEntry[];
  onChangeActiveRole?: (role: ActiveUserRole) => void;
  onAddEntry: (entry: TranscriptEntry) => void;
  onClearTranscript: () => void;
  onExtractTerms: () => void;
}

interface PendingRoleMismatch {
  text: string;
  speaker: PartyRole;
  lang: LanguageCode;
  result: RoleMismatchResult;
  source: 'mic' | 'typed';
}

export function DealStep({
  activeRole = 'both',
  workerName,
  employerName,
  workerLang,
  employerLang,
  transcript,
  onChangeActiveRole,
  onAddEntry,
  onClearTranscript,
  onExtractTerms,
}: DealStepProps) {
  const copy = UI_COPY[workerLang] || UI_COPY.en;
  const [activeMic, setActiveMic] = useState<PartyRole | null>(null);
  const [interimText, setInterimText] = useState('');
  const [micNotice, setMicNotice] = useState<string | null>(null);
  const [privacyWarnings, setPrivacyWarnings] = useState<string[]>([]);
  const [safetyBlockMsg, setSafetyBlockMsg] = useState<string | null>(null);
  const [roleMismatchWarning, setRoleMismatchWarning] =
    useState<PendingRoleMismatch | null>(null);
  const [typedSpeaker, setTypedSpeaker] = useState<PartyRole>(
    activeRole === 'employer' ? 'employer' : 'worker'
  );
  const [typedValue, setTypedValue] = useState('');
  const recRef = useRef<RecognitionHandle | null>(null);

  const hasWorkerLine = transcript.some((t) => t.speaker === 'worker');
  const hasEmployerLine = transcript.some((t) => t.speaker === 'employer');

  useEffect(() => {
    if (!hasWorkerLine) {
      setTypedSpeaker('worker');
    } else if (!hasEmployerLine) {
      setTypedSpeaker('employer');
    }
  }, [hasWorkerLine, hasEmployerLine]);

  const micAvailable = isSpeechRecognitionSupported();

  const commitEntry = (
    rawText: string,
    speaker: PartyRole,
    idPrefix: string
  ) => {
    const check = sanitizeAndCheckPii(rawText);
    if (check.triggered) {
      setPrivacyWarnings(check.warnings);
    } else if (idPrefix === 'typed') {
      setPrivacyWarnings([]);
    }
    const lang = speaker === 'worker' ? workerLang : employerLang;
    const speakerName = speaker === 'worker' ? workerName : employerName;
    onAddEntry({
      id: `${idPrefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      speaker,
      speakerName,
      language: lang,
      text: check.cleanText,
      timestamp: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
    });
    if (speaker === 'worker' && !hasEmployerLine) {
      setTypedSpeaker('employer');
      if (activeRole === 'worker') {
        onChangeActiveRole?.('employer');
      }
    }
    if (idPrefix === 'typed') {
      setTypedValue('');
    }
  };

  const toggleMic = (role: PartyRole) => {
    if (activeMic === role) {
      recRef.current?.stop();
      setActiveMic(null);
      setInterimText('');
      return;
    }

    if (activeMic) {
      recRef.current?.stop();
    }

    setMicNotice(null);
    setInterimText('');
    setActiveMic(role);

    const lang = role === 'worker' ? workerLang : employerLang;

    recRef.current = startSpeechRecognition(lang, {
      onInterim: (t) => setInterimText(t),
      onFinal: (finalText) => {
        const safety = checkTextSafetyGuardrail(finalText);
        if (!safety.safe) {
          setSafetyBlockMsg(
            safety.reason ||
              'Blocked by safety guardrail: offensive or threatening language is not permitted.'
          );
          setRoleMismatchWarning(null);
          setInterimText('');
          return;
        }
        setSafetyBlockMsg(null);
        const roleCheck = checkSpeakerRoleMismatch(finalText, role);
        if (roleCheck.mismatch) {
          setRoleMismatchWarning({
            text: finalText,
            speaker: role,
            lang,
            result: roleCheck,
            source: 'mic',
          });
          setInterimText('');
          return;
        }
        setRoleMismatchWarning(null);
        commitEntry(finalText, role, 'mic');
        setInterimText('');
      },
      onError: (msg) => {
        setMicNotice(msg);
        setActiveMic(null);
      },
      onEnd: () => {
        setActiveMic(null);
        setInterimText('');
      },
    });
  };

  const handleUseSampleDeal = (sampleLang: 'ta' | 'hi') => {
    setMicNotice(null);
    setRoleMismatchWarning(null);
    const sampleText = sampleLang === 'ta' ? SAMPLE_TAMIL_DEAL : SAMPLE_HINDI_DEAL;
    onAddEntry({
      id: `sample-${Date.now()}`,
      speaker: 'worker',
      speakerName: workerName,
      language: sampleLang,
      text: sampleText,
      timestamp: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
    });
    speakText(sampleText, sampleLang);
  };

  const handleAddTyped = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = typedValue.trim();
    if (!cleaned) return;
    const safety = checkTextSafetyGuardrail(cleaned);
    if (!safety.safe) {
      setSafetyBlockMsg(
        safety.reason ||
          'Blocked by safety guardrail: offensive or threatening language is not permitted.'
      );
      setRoleMismatchWarning(null);
      return;
    }
    setSafetyBlockMsg(null);
    const roleCheck = checkSpeakerRoleMismatch(cleaned, typedSpeaker);
    if (roleCheck.mismatch) {
      setRoleMismatchWarning({
        text: cleaned,
        speaker: typedSpeaker,
        lang: typedSpeaker === 'worker' ? workerLang : employerLang,
        result: roleCheck,
        source: 'typed',
      });
      return;
    }
    setRoleMismatchWarning(null);
    commitEntry(cleaned, typedSpeaker, 'typed');
  };

  return (
    <div className="space-y-6">
      {safetyBlockMsg && (
        <div
          role="alert"
          className="rounded-2xl border-2 border-red-600 bg-red-50 px-4 py-3 text-xs text-red-950 flex items-start justify-between gap-3"
        >
          <div className="flex items-start gap-2">
            <ShieldAlert className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <div className="font-extrabold text-sm text-red-900">
                Offensive / Threatening Content Guardrail Triggered
              </div>
              <div className="font-semibold">{safetyBlockMsg}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSafetyBlockMsg(null)}
            className="text-xs font-bold text-red-900 underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {roleMismatchWarning && (
        <div
          role="alert"
          className="rounded-2xl border-2 border-amber-600 bg-amber-50 px-4 py-3.5 text-xs text-amber-950 space-y-3"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="font-extrabold text-sm text-amber-950">
                  Check the Role — Speaker Guardrail Flagged
                </div>
                <div className="font-semibold text-amber-900">
                  {roleMismatchWarning.result.detail}
                </div>
                <div className="text-xs italic text-stone-700">
                  &ldquo;{roleMismatchWarning.text}&rdquo;
                </div>
              </div>
            </div>
            <SpeakButton
              text={
                roleMismatchWarning.result.detail ||
                'Check the role. The statement matches the other party.'
              }
              lang={workerLang}
              ariaLabel="Hear role check warning"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {roleMismatchWarning.result.suggestedRole && (
              <button
                type="button"
                onClick={() => {
                  const nextRole = roleMismatchWarning.result.suggestedRole!;
                  if (activeRole !== 'both') {
                    onChangeActiveRole?.(nextRole);
                  }
                  setTypedSpeaker(nextRole);
                  commitEntry(
                    roleMismatchWarning.text,
                    nextRole,
                    roleMismatchWarning.source
                  );
                  setRoleMismatchWarning(null);
                }}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-amber-700 hover:bg-amber-800 text-white font-extrabold text-xs transition-colors"
              >
                Switch to{' '}
                {roleMismatchWarning.result.suggestedRole === 'employer'
                  ? `Employer (${employerName})`
                  : `Worker (${workerName})`}{' '}
                &amp; Add Line
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                commitEntry(
                  roleMismatchWarning.text,
                  roleMismatchWarning.speaker,
                  roleMismatchWarning.source
                );
                setRoleMismatchWarning(null);
              }}
              className="min-h-[40px] px-3 py-2 rounded-xl border border-amber-400 bg-white hover:bg-amber-100 text-amber-950 font-bold text-xs transition-colors"
            >
              Keep as{' '}
              {roleMismatchWarning.speaker === 'worker'
                ? `Worker (${workerName})`
                : `Employer (${employerName})`}{' '}
              Anyway
            </button>
            <button
              type="button"
              onClick={() => setRoleMismatchWarning(null)}
              className="text-xs font-bold text-amber-900 underline ml-auto"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {privacyWarnings.length > 0 && (
        <div className="rounded-2xl border border-amber-400 bg-amber-50 px-4 py-3 text-xs text-amber-950 flex items-start justify-between gap-3">
          <div className="flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-800 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <div className="font-extrabold">Privacy & Secret Guardrail Triggered</div>
              {privacyWarnings.map((w, idx) => (
                <div key={idx}>{w}</div>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setPrivacyWarnings([])}
            className="text-xs font-bold text-amber-900 underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Guided Sequence: Employee First, Then Employer */}
      <div className="rounded-2xl border border-stone-200 bg-white p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`px-2.5 py-1 rounded-lg font-extrabold border ${
              !hasWorkerLine
                ? 'bg-amber-600 text-white border-amber-600'
                : 'bg-emerald-50 text-emerald-900 border-emerald-300'
            }`}
          >
            1. Employee ({workerName}){hasWorkerLine ? ' ✓' : ' — Start here'}
          </span>
          <ArrowRight className="w-3.5 h-3.5 text-stone-400" />
          <span
            className={`px-2.5 py-1 rounded-lg font-extrabold border ${
              hasWorkerLine && !hasEmployerLine
                ? 'bg-stone-900 text-white border-stone-900'
                : hasEmployerLine
                ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                : 'bg-stone-100 text-stone-600 border-stone-200'
            }`}
          >
            2. Employer ({employerName})
            {hasEmployerLine
              ? ' ✓'
              : hasWorkerLine
              ? ' — Your turn now'
              : ' — Next'}
          </span>
        </div>
        <span className="text-stone-600 font-semibold">
          {!hasWorkerLine
            ? 'Start with the Employee speaking or typing first.'
            : !hasEmployerLine
            ? `Employee recorded — now continue with Employer (${employerName}).`
            : 'Both parties recorded.'}
        </span>
      </div>

      {/* Large Mic Controls for Each Person */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => toggleMic('worker')}
          className={`min-h-[128px] rounded-3xl border-2 p-5 flex flex-col items-center justify-center gap-3 transition-all ${
            activeMic === 'worker'
              ? 'border-red-600 bg-red-600 text-white'
              : !hasWorkerLine
              ? 'border-amber-600 bg-amber-50 hover:bg-amber-100 text-stone-900 ring-2 ring-amber-400/50'
              : 'border-amber-600 bg-amber-50 hover:bg-amber-100 text-stone-900'
          }`}
        >
          <div
            className={`w-16 h-16 rounded-full flex items-center justify-center ${
              activeMic === 'worker'
                ? 'bg-white text-red-600'
                : 'bg-amber-600 text-white'
            }`}
          >
            {activeMic === 'worker' ? (
              <MicOff className="w-8 h-8" />
            ) : (
              <Mic className="w-8 h-8" />
            )}
          </div>
          <div className="text-center">
            <div className="text-[11px] font-bold opacity-85">
              {workerLang === 'ta'
                ? 'படி 1 · முதலில் தொழிலாளர் · கூலி பெறுபவர்'
                : workerLang === 'hi'
                ? 'कदम 1 · पहले मज़दूर · मजदूरी पाने वाला'
                : 'Step 1 · Start with Employee / Worker'}
            </div>
            <div className="text-lg font-extrabold flex items-center justify-center gap-2 mt-0.5">
              <HardHat className="w-5 h-5" aria-hidden="true" />
              <span>{workerName}</span>
            </div>
            <div className="text-xs font-semibold opacity-80">
              {activeMic === 'worker'
                ? 'Listening... Tap to stop'
                : `Tap to speak (${LANGUAGES[workerLang].nativeName})`}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => toggleMic('employer')}
          className={`min-h-[128px] rounded-3xl border-2 p-5 flex flex-col items-center justify-center gap-3 transition-all ${
            activeMic === 'employer'
              ? 'border-red-600 bg-red-600 text-white'
              : hasWorkerLine && !hasEmployerLine
              ? 'border-stone-900 bg-stone-50 hover:bg-stone-100 text-stone-900 ring-2 ring-stone-900/20'
              : 'border-stone-800 bg-white hover:bg-stone-100 text-stone-900'
          }`}
        >
          <div
            className={`w-16 h-16 rounded-full flex items-center justify-center ${
              activeMic === 'employer'
                ? 'bg-white text-red-600'
                : 'bg-stone-900 text-white'
            }`}
          >
            {activeMic === 'employer' ? (
              <MicOff className="w-8 h-8" />
            ) : (
              <Mic className="w-8 h-8" />
            )}
          </div>
          <div className="text-center">
            <div className="text-[11px] font-bold opacity-85">
              {workerLang === 'ta'
                ? 'படி 2 · அடுத்து ஒப்பந்ததாரர் · கூலி கொடுப்பவர்'
                : workerLang === 'hi'
                ? 'कदम 2 · फिर ठेकेदार · मजदूरी देने वाला'
                : 'Step 2 · Then Employer / Contractor'}
            </div>
            <div className="text-lg font-extrabold flex items-center justify-center gap-2 mt-0.5">
              <UserCheck className="w-5 h-5" aria-hidden="true" />
              <span>{employerName}</span>
            </div>
            <div className="text-xs font-semibold opacity-80">
              {activeMic === 'employer'
                ? 'Listening... Tap to stop'
                : `Tap to speak (${LANGUAGES[employerLang].nativeName})`}
            </div>
          </div>
        </button>
      </div>

      {/* Prominent Tamil OMR Primary Sample Deal + Hindi Fallback */}
      <div className="rounded-3xl border border-amber-300 bg-amber-50 p-4 space-y-3">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <SpeakButton
              text={SAMPLE_TAMIL_DEAL}
              lang="ta"
              ariaLabel="Hear Tamil OMR sample deal"
            />
            <div>
              <div className="text-xs font-bold text-amber-900">
                தமிழ் OMR சென்னை மாதிரி · No microphone needed
              </div>
              <div className="text-sm font-semibold text-stone-800 mt-0.5">
                &ldquo;{SAMPLE_TAMIL_DEAL}&rdquo;
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleUseSampleDeal('ta')}
              className="min-h-[52px] px-4 py-2.5 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white font-extrabold text-sm flex items-center gap-2 shrink-0 transition-colors"
            >
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>Use Tamil OMR Deal</span>
            </button>
            <button
              type="button"
              onClick={() => handleUseSampleDeal('hi')}
              className="min-h-[52px] px-3.5 py-2.5 rounded-2xl border border-amber-400 bg-white hover:bg-amber-100 text-amber-950 font-bold text-xs shrink-0 transition-colors"
            >
              Hindi Sample
            </button>
          </div>
        </div>
      </div>

      {micNotice && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-950 flex items-center justify-between gap-2">
          <span>{micNotice}</span>
          <SpeakButton text={micNotice} lang={workerLang} />
        </div>
      )}

      {!micAvailable && !micNotice && (
        <div className="rounded-2xl border border-stone-200 bg-stone-100 px-4 py-3 text-xs font-medium text-stone-700 flex items-center justify-between gap-2">
          <span>
            Speech recognition is not active in this browser tab. Use &ldquo;Use Tamil OMR Deal&rdquo; or type below.
          </span>
          <SpeakButton
            text={
              workerLang === 'ta'
                ? 'மைக் செயல்படவில்லை. தமிழ் OMR மாதிரி பொத்தானை அழுத்தவும் அல்லது கீழே தட்டச்சு செய்யவும்.'
                : 'Speech recognition is not active here. Press Use sample deal or type below.'
            }
            lang={workerLang}
          />
        </div>
      )}

      {/* Live Transcript */}
      <section className="rounded-3xl border border-stone-200 bg-white p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-extrabold text-stone-900">
            Live Transcript
          </h2>
          <div className="flex items-center gap-2">
            {transcript.length > 0 && (
              <>
                <SpeakButton
                  text={transcript.map((t) => `${t.speakerName}: ${t.text}`).join('. ')}
                  lang={workerLang}
                  variant="pill"
                  label={copy.readAll}
                  ariaLabel="Read full transcript aloud"
                />
                <button
                  type="button"
                  onClick={onClearTranscript}
                  className="min-h-[44px] px-3 rounded-xl text-xs font-bold text-stone-600 hover:bg-stone-100 flex items-center gap-1.5"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Clear</span>
                </button>
              </>
            )}
          </div>
        </div>

        <div className="min-h-[110px] space-y-2.5">
          {transcript.length === 0 && !interimText ? (
            <div className="text-sm text-stone-500 py-6 text-center">
              Tap a microphone button above, or press &ldquo;Use Tamil OMR Deal&rdquo;.
            </div>
          ) : (
            <AnimatePresence initial={false}>
              {transcript.map((entry) => {
                const entryMismatch = checkSpeakerRoleMismatch(
                  entry.text,
                  entry.speaker
                );
                return (
                  <motion.div
                    key={entry.id}
                    layout
                    initial={{ opacity: 0, x: -16, y: 6 }}
                    animate={{ opacity: 1, x: 0, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                    className={`rounded-2xl p-3.5 border flex items-start justify-between gap-3 ${
                      entryMismatch.mismatch
                        ? 'bg-amber-50 border-amber-500'
                        : entry.speaker === 'worker'
                        ? 'bg-amber-50/70 border-amber-200'
                        : 'bg-stone-50 border-stone-200'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-stone-600 mb-1">
                        <span>
                          {entry.speakerName} · {LANGUAGES[entry.language].name} ·{' '}
                          {entry.timestamp}
                        </span>
                        {entryMismatch.mismatch && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-amber-200 px-2 py-0.5 text-[11px] font-extrabold text-amber-950">
                            <AlertTriangle className="w-3 h-3" />
                            Check the role (sounds like{' '}
                            {entryMismatch.suggestedRole === 'employer'
                              ? 'Employer'
                              : 'Worker'}
                            )
                          </span>
                        )}
                      </div>
                      <div className="text-base font-semibold text-stone-900">
                        {entry.text}
                      </div>
                    </div>
                    <SpeakButton
                      text={entry.text}
                      lang={entry.language}
                      ariaLabel={`Hear ${entry.speakerName} transcript line`}
                    />
                  </motion.div>
                );
              })}
            </AnimatePresence>
          )}

          {interimText && (
            <div className="rounded-2xl p-3.5 border border-dashed border-amber-400 bg-amber-50/40 text-sm italic text-stone-700">
              Listening: {interimText}
            </div>
          )}
        </div>

        {/* Typed Fallback */}
        <form
          onSubmit={handleAddTyped}
          className="pt-3 border-t border-stone-100 flex flex-col sm:flex-row gap-2.5"
        >
          <div className="flex rounded-xl bg-stone-100 p-1 shrink-0">
            <button
              type="button"
              onClick={() => setTypedSpeaker('worker')}
              className={`min-h-[48px] px-3 rounded-lg text-xs font-bold transition-colors ${
                typedSpeaker === 'worker'
                  ? 'bg-white text-stone-900 shadow-sm'
                  : 'text-stone-600'
              }`}
            >
              {workerName}
            </button>
            <button
              type="button"
              onClick={() => setTypedSpeaker('employer')}
              className={`min-h-[48px] px-3 rounded-lg text-xs font-bold transition-colors ${
                typedSpeaker === 'employer'
                  ? 'bg-white text-stone-900 shadow-sm'
                  : 'text-stone-600'
              }`}
            >
              {employerName}
            </button>
          </div>
          <input
            type="text"
            value={typedValue}
            onChange={(e) => setTypedValue(e.target.value)}
            placeholder="Typed fallback: e.g. Masonry at Silk Board, 600 roz, 10 din..."
            className="flex-1 min-h-[56px] rounded-2xl border border-stone-300 px-4 text-sm font-medium text-stone-900 focus:outline-2 focus:outline-amber-600"
          />
          <button
            type="submit"
            className="min-h-[56px] px-5 rounded-2xl bg-stone-200 hover:bg-stone-300 text-stone-900 font-bold text-sm shrink-0"
          >
            Add Line
          </button>
        </form>
      </section>

      {/* Extract Terms CTA */}
      <button
        type="button"
        disabled={transcript.length === 0}
        onClick={onExtractTerms}
        className="w-full min-h-[60px] rounded-2xl bg-stone-900 hover:bg-stone-800 disabled:bg-stone-300 disabled:text-stone-500 text-white text-lg font-extrabold flex items-center justify-center gap-3 transition-colors"
      >
        <span>Turn Speech into Terms</span>
        <ArrowRight className="w-6 h-6" />
      </button>
    </div>
  );
}
