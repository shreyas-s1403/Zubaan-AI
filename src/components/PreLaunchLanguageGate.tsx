import { ArrowRight, Globe, Wallet } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import { UI_COPY } from '../data/i18n';
import { LANGUAGE_LIST } from '../data/samples';
import { LanguageCode, StepId } from '../types';
import { speakText, stopSpeaking } from '../utils/speech';
import { AnimatedCheckmark } from './AnimatedCheckmark';
import { SpeakButton } from './SpeakButton';

interface PreLaunchLanguageGateProps {
  initialLang: LanguageCode;
  onEnterApp: (lang: LanguageCode, targetStep?: StepId) => void;
}

export function PreLaunchLanguageGate({
  initialLang,
  onEnterApp,
}: PreLaunchLanguageGateProps) {
  const [selectedLang, setSelectedLang] = useState<LanguageCode>(initialLang);
  const copy = UI_COPY[selectedLang] || UI_COPY.ta;

  const handleSelectLanguage = (code: LanguageCode, greeting: string) => {
    setSelectedLang(code);
    stopSpeaking();
    speakText(greeting, code);
  };

  const fullWelcomeSpeech = `${copy.preLaunch.heading}. ${copy.preLaunch.subheading}`;

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#1A1D21] flex flex-col justify-between px-4 py-6 sm:px-8 lg:px-12 sm:py-10">
      {/* Minimal Top Brand Strip */}
      <div className="max-w-5xl w-full mx-auto flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 text-stone-900">
          <Globe className="w-5 h-5 text-amber-700 shrink-0" aria-hidden="true" />
          <span className="text-lg sm:text-xl font-extrabold tracking-tight">
            {copy.preLaunch.eyebrow}
          </span>
        </div>

        <SpeakButton
          text={fullWelcomeSpeech}
          lang={selectedLang}
          variant="primary"
          label={copy.listen}
          ariaLabel="Listen to language selection instructions"
        />
      </div>

      {/* Center Language Picker */}
      <motion.main
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        className="max-w-5xl w-full mx-auto my-8 space-y-8"
      >
        <div className="space-y-3 max-w-3xl">
          <p className="text-xs font-semibold text-amber-800">
            {copy.positioningTagline}
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-stone-900 text-balance leading-tight">
            {copy.preLaunch.heading}
          </h1>
          <p className="text-base text-stone-600 leading-relaxed">
            {copy.preLaunch.subheading}
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-stone-200/80 text-xs">
            <div>
              <div className="font-extrabold text-stone-900">
                {selectedLang === 'ta' ? 'குரல் + SHA-256' : selectedLang === 'hi' ? 'आवाज़ + SHA-256' : 'Voice + SHA-256'}
              </div>
              <div className="text-stone-600 mt-0.5">
                {selectedLang === 'ta' ? 'பேச்சு ஒப்பந்த பதிவு' : selectedLang === 'hi' ? 'बोलकर पक्का समझौता' : 'Spoken work records'}
              </div>
            </div>
            <div>
              <div className="font-extrabold text-stone-900">
                {selectedLang === 'ta' ? 'கூலி & ரொக்க கணக்கு' : selectedLang === 'hi' ? 'मजदूरी और नकद' : 'Cash & UPI Ledger'}
              </div>
              <div className="text-stone-600 mt-0.5">
                {selectedLang === 'ta' ? 'இரு தரப்பு சம்மதம்' : selectedLang === 'hi' ? 'दोनों पक्षों की पुष्टि' : 'Mutual payday trail'}
              </div>
            </div>
            <div>
              <div className="font-extrabold text-stone-900">
                {selectedLang === 'ta' ? 'கடன் & PDF சான்று' : selectedLang === 'hi' ? 'ऋण व PDF प्रमाण' : 'Loan & PDF Proof'}
              </div>
              <div className="text-stone-600 mt-0.5">
                {selectedLang === 'ta' ? 'சம்மதத்துடன் பகிர்வு' : selectedLang === 'hi' ? 'सहमति से ऋणदाता लिंक' : 'Consent lender links'}
              </div>
            </div>
            <div>
              <div className="font-extrabold text-stone-900">
                {selectedLang === 'ta' ? 'நல வாரியம் & காப்பீடு' : selectedLang === 'hi' ? 'कल्याण व बीमा जांच' : 'Welfare & Cover'}
              </div>
              <div className="text-stone-600 mt-0.5">
                {selectedLang === 'ta' ? 'சான்றிதழ், PMSBY/PMJJBY' : selectedLang === 'hi' ? 'प्रमाणपत्र, PMSBY/PMJJBY' : 'Certs & PMSBY/PMJJBY'}
              </div>
            </div>
          </div>
        </div>

        <div
          role="radiogroup"
          aria-label="Choose application language"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          {LANGUAGE_LIST.map((lang) => {
            const isSelected = selectedLang === lang.code;
            return (
              <div
                key={lang.code}
                className={`rounded-2xl border transition-all flex items-stretch justify-between gap-2 p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] ${
                  isSelected
                    ? 'border-stone-900 bg-white ring-2 ring-amber-500/25 shadow-sm'
                    : 'border-stone-200/90 bg-white hover:border-stone-400'
                }`}
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => handleSelectLanguage(lang.code, lang.greeting)}
                  className="flex-1 min-h-[56px] text-left focus-visible:outline-2 focus-visible:outline-amber-600 rounded-xl pr-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xl font-extrabold text-stone-900">
                      {lang.nativeName}
                    </span>
                    {isSelected && <AnimatedCheckmark size={18} tone="emerald" />}
                  </div>
                  <div className="mt-1 text-xs font-semibold text-stone-500">
                    {lang.name} ·{' '}
                    {lang.haanWord === lang.haanNativeWord
                      ? `${lang.haanWord} / ${lang.nahiWord}`
                      : `${lang.haanWord} (${lang.haanNativeWord}) / ${lang.nahiWord} (${lang.nahiNativeWord})`}
                  </div>
                  <div className="mt-2 text-xs text-stone-600 leading-relaxed line-clamp-2">
                    {lang.greeting}
                  </div>
                </button>

                <div className="flex items-start pt-0.5 shrink-0">
                  <SpeakButton
                    text={lang.greeting}
                    lang={lang.code}
                    ariaLabel={`Hear greeting in ${lang.name}`}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Enter Application Actions */}
        <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              onEnterApp(selectedLang, 'language');
            }}
            className="min-h-[52px] px-7 py-3 rounded-xl bg-stone-900 hover:bg-stone-800 active:scale-[0.99] text-white font-extrabold text-sm sm:text-base flex items-center justify-center gap-2.5 transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-600"
          >
            <span>{copy.preLaunch.enterApp}</span>
            <ArrowRight className="w-5 h-5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              onEnterApp(selectedLang, 'finance');
            }}
            className="min-h-[52px] px-6 py-3 rounded-xl border border-stone-300 bg-white hover:border-amber-600 text-stone-900 font-bold text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-600"
          >
            <Wallet className="w-4 h-4 text-amber-700" aria-hidden="true" />
            <span>{copy.preLaunch.enterLedger}</span>
          </button>
        </div>
      </motion.main>

      {/* Quiet Footer */}
      <footer className="max-w-5xl w-full mx-auto pt-4 border-t border-stone-200 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500">
        <span>{copy.preLaunch.footerNote}</span>
        <span>{copy.preLaunch.listenAllHint}</span>
      </footer>
    </div>
  );
}
