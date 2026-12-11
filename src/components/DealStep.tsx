import {
  ArrowRight,
  HardHat,
  Mic,
  MicOff,
  Sparkles,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useRef, useState } from 'react';
import { UI_COPY } from '../data/i18n';
import { LANGUAGES, SAMPLE_HINDI_DEAL, SAMPLE_TAMIL_DEAL } from '../data/samples';
import { LanguageCode, PartyRole, TranscriptEntry } from '../types';
import {
  RecognitionHandle,
  isSpeechRecognitionSupported,
  speakText,
  startSpeechRecognition,
} from '../utils/speech';
import { SpeakButton } from './SpeakButton';

interface DealStepProps {
  workerName: string;
  employerName: string;
  workerLang: LanguageCode;
  employerLang: LanguageCode;
  transcript: TranscriptEntry[];
  onAddEntry: (entry: TranscriptEntry) => void;
  onClearTranscript: () => void;
  onExtractTerms: () => void;
}

export function DealStep({
  workerName,
  employerName,
  workerLang,
  employerLang,
  transcript,
  onAddEntry,
  onClearTranscript,
  onExtractTerms,
}: DealStepProps) {
  const copy = UI_COPY[workerLang] || UI_COPY.en;
  const [activeMic, setActiveMic] = useState<PartyRole | null>(null);
  const [interimText, setInterimText] = useState('');
  const [micNotice, setMicNotice] = useState<string | null>(null);
  const [typedSpeaker, setTypedSpeaker] = useState<PartyRole>('worker');
  const [typedValue, setTypedValue] = useState('');
  const recRef = useRef<RecognitionHandle | null>(null);

  const micAvailable = isSpeechRecognitionSupported();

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
    const name = role === 'worker' ? workerName : employerName;

    recRef.current = startSpeechRecognition(lang, {
      onInterim: (t) => setInterimText(t),
      onFinal: (finalText) => {
        onAddEntry({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          speaker: role,
          speakerName: name,
          language: lang,
          text: finalText,
          timestamp: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          }),
        });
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
    onAddEntry({
      id: `typed-${Date.now()}`,
      speaker: typedSpeaker,
      speakerName: typedSpeaker === 'worker' ? workerName : employerName,
      language: typedSpeaker === 'worker' ? workerLang : employerLang,
      text: cleaned,
      timestamp: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
    });
    setTypedValue('');
  };

  return (
    <div className="space-y-6">
      {/* Large Mic Controls for Each Person */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => toggleMic('worker')}
          className={`min-h-[128px] rounded-3xl border-2 p-5 flex flex-col items-center justify-center gap-3 transition-all ${
            activeMic === 'worker'
              ? 'border-red-600 bg-red-600 text-white'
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
            <div className="text-lg font-extrabold flex items-center justify-center gap-2">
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
            <div className="text-lg font-extrabold flex items-center justify-center gap-2">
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
              {transcript.map((entry) => (
                <motion.div
                  key={entry.id}
                  layout
                  initial={{ opacity: 0, x: -16, y: 6 }}
                  animate={{ opacity: 1, x: 0, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className={`rounded-2xl p-3.5 border flex items-start justify-between gap-3 ${
                    entry.speaker === 'worker'
                      ? 'bg-amber-50/70 border-amber-200'
                      : 'bg-stone-50 border-stone-200'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-stone-600 mb-1">
                      {entry.speakerName} · {LANGUAGES[entry.language].name} ·{' '}
                      {entry.timestamp}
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
              ))}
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
