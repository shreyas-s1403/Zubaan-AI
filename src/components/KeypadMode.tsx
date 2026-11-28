import { PhoneCall, PhoneOff, Volume2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { LANGUAGES, buildReadBackScript } from '../data/samples';
import { AgreementTerms, LanguageCode } from '../types';
import { playSoftTone, speakText, stopSpeaking } from '../utils/speech';
import { SpeakButton } from './SpeakButton';

interface KeypadModeProps {
  workerName: string;
  workerLang: LanguageCode;
  terms: AgreementTerms;
}

type CallStage = 'idle' | 'readback' | 'agreed' | 'declined';

export function KeypadMode({
  workerName,
  workerLang,
  terms,
}: KeypadModeProps) {
  const [stage, setStage] = useState<CallStage>('idle');
  const [lastKey, setLastKey] = useState<string | null>(null);

  const script = buildReadBackScript(workerLang, terms);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (stage !== 'readback') return;
      if (e.key === '1') handlePress('1');
      if (e.key === '2') handlePress('2');
      if (e.key === '9') handlePress('9');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  const startCall = () => {
    playSoftTone(660, 140);
    setStage('readback');
    setLastKey(null);
    speakText(
      `${script} Press 1 for Haan. Press 2 for Nahi. Press 9 to repeat.`,
      workerLang
    );
  };

  const endCall = () => {
    stopSpeaking();
    playSoftTone(330, 150);
    setStage('idle');
  };

  const handlePress = (key: string) => {
    setLastKey(key);
    playSoftTone(key === '1' ? 780 : key === '2' ? 390 : 580, 110);

    if (stage !== 'readback') return;

    if (key === '1') {
      setStage('agreed');
      speakText(
        `Thank you ${workerName}. Haan recorded on phone keypad.`,
        workerLang
      );
    } else if (key === '2') {
      setStage('declined');
      speakText(
        `Nahi recorded. Agreement cancelled.`,
        workerLang
      );
    } else if (key === '9') {
      speakText(
        `${script} Press 1 for Haan. Press 2 for Nahi. Press 9 to repeat.`,
        workerLang
      );
    }
  };

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];

  return (
    <div className="max-w-3xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
      {/* Explanation & Legend */}
      <div className="space-y-4">
        <div className="text-xs font-bold text-amber-800">
          Simulated Telephony · Plain-Phone Version
        </div>
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-2xl font-extrabold text-stone-900">
            Button-Phone Keypad Mode
          </h1>
          <SpeakButton
            text="Button phone mode. Press the green Call button. Press 1 for Haan, Press 2 for Nahi, Press 9 to repeat."
            lang={workerLang}
            variant="primary"
            ariaLabel="Read keypad instructions aloud"
          />
        </div>
        <p className="text-sm text-stone-700 leading-relaxed">
          Workers without a smartphone call Zubaan from any ₹1,500 keypad phone and confirm using simple DTMF keys.
        </p>

        <div className="rounded-3xl border border-stone-200 bg-white p-4 space-y-3">
          <div className="flex items-center justify-between py-2 border-b border-stone-100">
            <span className="font-mono-tabular text-lg font-extrabold text-emerald-800">
              Press 1
            </span>
            <span className="text-sm font-bold text-stone-900">
              Haan (Agree)
            </span>
          </div>
          <div className="flex items-center justify-between py-2 border-b border-stone-100">
            <span className="font-mono-tabular text-lg font-extrabold text-red-700">
              Press 2
            </span>
            <span className="text-sm font-bold text-stone-900">
              Nahi (Disagree / Void)
            </span>
          </div>
          <div className="flex items-center justify-between py-2">
            <span className="font-mono-tabular text-lg font-extrabold text-amber-800">
              Press 9
            </span>
            <span className="text-sm font-bold text-stone-900">
              Repeat Read-Back
            </span>
          </div>
        </div>

        <div className="text-xs font-semibold text-stone-500">
          Telephony call audio and DTMF tones are simulated in this browser prototype.
        </div>
      </div>

      {/* Physical Feature-Phone Handset Mockup */}
      <div className="mx-auto w-full max-w-[320px] rounded-[2.5rem] bg-stone-900 p-5 text-white border-4 border-stone-700 space-y-4">
        {/* LCD Screen */}
        <div className="rounded-2xl bg-[#D9E5D6] text-stone-900 p-4 min-h-[168px] flex flex-col justify-between border-2 border-stone-800">
          <div className="flex items-center justify-between text-[11px] font-bold text-stone-700">
            <span>ZUBAAN VOICE CALL</span>
            <span>{LANGUAGES[workerLang].name}</span>
          </div>

          <div className="my-2">
            {stage === 'idle' && (
              <div className="text-center space-y-1">
                <div className="text-base font-extrabold">Ready to Call</div>
                <div className="text-xs text-stone-700">
                  Press green Call button below
                </div>
              </div>
            )}

            {stage === 'readback' && (
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-900">
                  <Volume2 className="w-4 h-4" />
                  <span>Playing Terms...</span>
                </div>
                <div className="text-xs font-bold leading-snug line-clamp-3">
                  {terms.workType || 'Work'} · ₹{terms.dailyRate || 0}/day ·{' '}
                  {terms.days || 0} days
                </div>
              </div>
            )}

            {stage === 'agreed' && (
              <div className="text-center space-y-1">
                <div className="text-lg font-extrabold text-emerald-900">
                  1 = HAAN SAVED
                </div>
                <div className="text-xs font-semibold">
                  Confirmation recorded
                </div>
              </div>
            )}

            {stage === 'declined' && (
              <div className="text-center space-y-1">
                <div className="text-lg font-extrabold text-red-800">
                  2 = NAHI (VOID)
                </div>
                <div className="text-xs font-semibold">
                  Agreement cancelled
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between text-[11px] font-mono-tabular font-bold border-t border-stone-400/50 pt-1.5">
            <span>1:Haan</span>
            <span>2:Nahi</span>
            <span>9:Repeat</span>
          </div>
        </div>

        {/* Call / End Row */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={startCall}
            className="min-h-[56px] rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-sm flex items-center justify-center gap-2"
          >
            <PhoneCall className="w-5 h-5" />
            <span>Call</span>
          </button>
          <button
            type="button"
            onClick={endCall}
            className="min-h-[56px] rounded-2xl bg-red-600 hover:bg-red-500 text-white font-extrabold text-sm flex items-center justify-center gap-2"
          >
            <PhoneOff className="w-5 h-5" />
            <span>End</span>
          </button>
        </div>

        {/* 3x4 Tactile Keypad */}
        <div className="grid grid-cols-3 gap-2.5">
          {keys.map((k) => {
            const sub =
              k === '1'
                ? 'Haan'
                : k === '2'
                ? 'Nahi'
                : k === '9'
                ? 'Repeat'
                : '';
            const highlight =
              k === '1'
                ? 'bg-emerald-800 border-emerald-500'
                : k === '2'
                ? 'bg-red-800 border-red-500'
                : k === '9'
                ? 'bg-amber-700 border-amber-400'
                : 'bg-stone-800 border-stone-600';

            return (
              <button
                key={k}
                type="button"
                onClick={() => handlePress(k)}
                className={`min-h-[56px] rounded-xl border ${highlight} hover:brightness-110 active:scale-95 flex flex-col items-center justify-center transition-transform ${
                  lastKey === k ? 'ring-2 ring-white' : ''
                }`}
              >
                <span className="font-mono-tabular text-lg font-extrabold leading-none">
                  {k}
                </span>
                {sub && (
                  <span className="text-[10px] font-bold opacity-90 mt-0.5">
                    {sub}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
