import { AnimatePresence, motion } from 'motion/react';
import { PhoneCall, PhoneOff, Search, Volume2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { localizePromptSpeech } from '../data/i18n';
import { LANGUAGES, SAMPLE_SCENARIOS, buildReadBackScript } from '../data/samples';
import {
  AgreementTerms,
  CheckInEntry,
  FinancialSummary,
  LanguageCode,
  LedgerEntry,
} from '../types';
import { StoredAgreementRecord } from '../utils/db';
import { computeFinancialSummary, formatRupees } from '../utils/finance';
import { playSoftTone, speakText, stopSpeaking } from '../utils/speech';
import { AnimatedCheckmark } from './AnimatedCheckmark';
import { SpeakButton } from './SpeakButton';

interface KeypadModeProps {
  agreementId: string;
  verificationCode: string;
  workerName: string;
  workerLang: LanguageCode;
  terms: AgreementTerms;
  checkIns: CheckInEntry[];
  ledger: LedgerEntry[];
  savedAgreements: StoredAgreementRecord[];
  onConfirmPendingEntry?: (entryId: string) => void;
}

type IvrLang = 'ta' | 'en' | 'hi';
type CallStage =
  | 'idle'
  | 'lang_menu'
  | 'deal_code'
  | 'summary_menu'
  | 'agreed'
  | 'declined';

interface ResolvedDealData {
  code: string;
  agreementId: string;
  workerName: string;
  employerName: string;
  terms: AgreementTerms;
  summary: FinancialSummary;
  pendingEntry: LedgerEntry | null;
}

const IVR_PROMPTS: Record<
  IvrLang,
  {
    langLabel: string;
    welcome: string;
    askDealCode: string;
    notFound: string;
    menuInstruction: (d: ResolvedDealData) => string;
    confirmedMsg: (d: ResolvedDealData) => string;
    declinedMsg: string;
    legendSpeech: string;
  }
> = {
  ta: {
    langLabel: 'தமிழ் (Tamil)',
    welcome:
      'ஜுபான் கட்டணமில்லா IVR சிமுலேஷனுக்கு நல்வரவு. தமிழுக்கு 1, ஆங்கிலத்திற்கு 2, இந்திக்கு 3 அழுத்தவும்.',
    askDealCode:
      'உங்கள் 4 இலக்க ஒப்பந்த எண்ணை அழுத்தி ஹாஷ் (#) அழுத்தவும், அல்லது நேரடியாக # அழுத்தவும்.',
    notFound:
      'எண் கிடைக்கவில்லை. தற்போதைய ஒப்பந்த விவரத்தைத் திறக்க # அழுத்தவும்.',
    menuInstruction: (d) =>
      `ஒப்பந்த எண் ${d.code}. ${d.workerName}. ${d.terms.workType}. சம்பாதித்தது ${d.summary.totalEarned} ரூபாய், பெற்றது ${d.summary.totalSettled} ரூபாய், மீதி ${d.summary.remainingBalance} ரூபாய். ${
        d.pendingEntry
          ? `${d.pendingEntry.amount} ரூபாய் நிலுவை கட்டண சம்மதம் காத்திருக்கிறது. `
          : ''
      }சம்மதிக்க 1 அழுத்தவும். மறுக்க 2 அழுத்தவும். கணக்கு கேட்க 3 அழுத்தவும். மீண்டும் கேட்க 9 அழுத்தவும். மொழி மாற்ற 0 அழுத்தவும்.`,
    confirmedMsg: (d) =>
      d.pendingEntry
        ? `நன்றி ${d.workerName}. ${d.pendingEntry.amount} ரூபாய் கட்டணம் கீபேட் வழியாக உறுதி செய்யப்பட்டது.`
        : `நன்றி ${d.workerName}. கீபேட் வழியாக ஆமாம் பதிவு செய்யப்பட்டது.`,
    declinedMsg: 'இல்லை என பதிவு செய்யப்பட்டது. சரிபார்ப்புக்கு அனுப்பப்பட்டது.',
    legendSpeech:
      'சம்மதிக்க 1 அழுத்தவும். மறுக்க 2 அழுத்தவும். வருமானமும் மீதித் தொகையும் கேட்க 3 அழுத்தவும். மீண்டும் கேட்க 9 அழுத்தவும். மொழி மாற்ற 0 அழுத்தவும்.',
  },
  en: {
    langLabel: 'English',
    welcome:
      'Welcome to Zubaan Toll-Free IVR Simulation. Press 1 for Tamil, Press 2 for English, Press 3 for Hindi.',
    askDealCode:
      'Enter your 4-digit Deal Code on the keypad and press Hash, or press Hash to open your active deal.',
    notFound:
      'Deal code not found. Loading your active agreement summary. Please press Hash or try 4821.',
    menuInstruction: (d) =>
      `Deal ${d.code} found for ${d.workerName}. ${d.terms.workType}. Earned ${d.summary.totalEarned} rupees for ${d.summary.confirmedDaysWorked} days. Paid ${d.summary.totalSettled} rupees. Remaining balance ${d.summary.remainingBalance} rupees. ${
        d.pendingEntry
          ? `Pending payment ${d.pendingEntry.amount} rupees awaits confirmation.`
          : ''
      } Press 1 for Haan to confirm. Press 2 for Nahi. Press 3 to hear earnings again. Press 9 to repeat. Press 0 for language menu.`,
    confirmedMsg: (d) =>
      d.pendingEntry
        ? `Thank you ${d.workerName}. Pending ${d.pendingEntry.amount} rupees payment confirmed via keypad.`
        : `Thank you ${d.workerName}. Haan recorded on phone keypad.`,
    declinedMsg: 'Nahi recorded on keypad. Entry flagged for review.',
    legendSpeech:
      'Press 1 to confirm payment or agreement. Press 2 to flag discrepancy. Press 3 to hear earnings and balance summary. Press 9 to repeat menu. Press 0 for language menu.',
  },
  hi: {
    langLabel: 'हिन्दी (Hindi)',
    welcome:
      'ज़ुबान टोल-फ्री आईवीआर सिमुलेशन में आपका स्वागत है। तमिल के लिए 1, अंग्रेज़ी के लिए 2, हिन्दी के लिए 3 दबाएं।',
    askDealCode:
      'अपना 4 अंकों का डील कोड दबाएं और हैश (#) दबाएं, या चालू डील सुनने के लिए # दबाएं।',
    notFound:
      'डील कोड नहीं मिला। चालू डील या 4821 सुनने के लिए हैश (#) दबाएं।',
    menuInstruction: (d) =>
      `डील कोड ${d.code}, ${d.workerName}। ${d.terms.workType}। ${d.summary.confirmedDaysWorked} दिन की कमाई ${d.summary.totalEarned} रुपये, कुल मिला ${d.summary.totalSettled} रुपये, बाकी पैसा ${d.summary.remainingBalance} रुपये। ${
        d.pendingEntry
          ? `${d.pendingEntry.amount} रुपये का भुगतान पुष्टि के लिए बाकी है। `
          : ''
      }हाँ के लिए 1 दबाएं। नहीं के लिए 2 दबाएं। कमाई सुनने के लिए 3 दबाएं। दोहराने के लिए 9 दबाएं। भाषा बदलने के लिए 0 दबाएं।`,
    confirmedMsg: (d) =>
      d.pendingEntry
        ? `धन्यवाद ${d.workerName}। ${d.pendingEntry.amount} रुपये का भुगतान कीपैड से पक्का हो गया।`
        : `धन्यवाद ${d.workerName}। कीपैड से हाँ दर्ज हो गया है।`,
    declinedMsg: 'नहीं दर्ज हुआ। यह एंट्री जांच के लिए भेजी गई है।',
    legendSpeech:
      'पुष्टि के लिए 1 दबाएं। गड़बड़ी बताने के लिए 2 दबाएं। कमाई और बाकी पैसा सुनने के लिए 3 दबाएं। दोहराने के लिए 9 और भाषा बदलने के लिए 0 दबाएं।',
  },
};

export function KeypadMode({
  agreementId,
  verificationCode,
  workerName,
  workerLang,
  terms,
  checkIns,
  ledger,
  savedAgreements,
  onConfirmPendingEntry,
}: KeypadModeProps) {
  const defaultIvrLang: IvrLang =
    workerLang === 'hi' ? 'hi' : workerLang === 'en' ? 'en' : 'ta';

  const [ivrLang, setIvrLang] = useState<IvrLang>(defaultIvrLang);
  const [stage, setStage] = useState<CallStage>('idle');
  const [lastKey, setLastKey] = useState<string | null>(null);
  const [dialedCode, setDialedCode] = useState('');
  const [activeDealCode, setActiveDealCode] = useState('4821');
  const [lookupError, setLookupError] = useState<string | null>(null);

  const activeDealSuffix = agreementId.split('-').pop() || verificationCode || '4821';

  const resolvedDeal: ResolvedDealData = useMemo(() => {
    const cleanCode = activeDealCode.trim();

    // 1. Match active deal (either active suffix, verificationCode, or '4821' if active matches construction demo)
    if (
      !cleanCode ||
      cleanCode === activeDealSuffix ||
      cleanCode === verificationCode
    ) {
      const summary = computeFinancialSummary(terms, checkIns, ledger);
      const pendingEntry =
        ledger.find((l) => !l.workerConfirmed && !l.disputed) || null;
      return {
        code: activeDealSuffix,
        agreementId,
        workerName,
        employerName: 'Active Contractor',
        terms,
        summary,
        pendingEntry,
      };
    }

    // 2. Match saved IndexedDB records
    const saved = savedAgreements.find(
      (r) =>
        r.agreementId.endsWith(cleanCode) || r.verification.code === cleanCode
    );
    if (saved) {
      const savedLedger = saved.ledger || [];
      return {
        code: cleanCode,
        agreementId: saved.agreementId,
        workerName: saved.workerName,
        employerName: saved.employerName,
        terms: saved.terms,
        summary: computeFinancialSummary(saved.terms, saved.checkIns, savedLedger),
        pendingEntry:
          savedLedger.find((l) => !l.workerConfirmed && !l.disputed) || null,
      };
    }

    // 3. Match preloaded scenario by dealCode (e.g. 4821, 6104, 3095)
    const sc =
      SAMPLE_SCENARIOS.find((s) => s.dealCode === cleanCode) ||
      SAMPLE_SCENARIOS[0];
    const pseudoLedger = sc.initialLedger.map((l) => ({
      ...l,
      prevHash: '',
      entryHash: '',
    }));
    return {
      code: sc.dealCode,
      agreementId: `ZBN-2026-${sc.dealCode}`,
      workerName: sc.workerName,
      employerName: sc.employerName,
      terms: sc.defaultTerms,
      summary: computeFinancialSummary(
        sc.defaultTerms,
        sc.initialCheckIns,
        pseudoLedger
      ),
      pendingEntry: null,
    };
  }, [
    activeDealCode,
    activeDealSuffix,
    agreementId,
    checkIns,
    ledger,
    savedAgreements,
    terms,
    verificationCode,
    workerName,
  ]);

  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  const speakCurrentMenu = useCallback(
    (targetStage: CallStage, langToUse: IvrLang, deal: ResolvedDealData) => {
      const prompts = IVR_PROMPTS[langToUse];
      if (targetStage === 'lang_menu') {
        speakText(prompts.welcome, langToUse);
      } else if (targetStage === 'deal_code') {
        speakText(prompts.askDealCode, langToUse);
      } else if (targetStage === 'summary_menu') {
        speakText(prompts.menuInstruction(deal), langToUse);
      }
    },
    []
  );

  const startCall = () => {
    playSoftTone(660, 140);
    setLookupError(null);
    setDialedCode('');
    setStage('lang_menu');
    speakText(IVR_PROMPTS[ivrLang].welcome, ivrLang);
  };

  const endCall = () => {
    stopSpeaking();
    playSoftTone(330, 150);
    setStage('idle');
    setDialedCode('');
  };

  const lookupDealByCode = useCallback(
    (codeToLookup: string) => {
      const clean = codeToLookup.trim();
      const known =
        !clean ||
        clean === activeDealSuffix ||
        clean === verificationCode ||
        SAMPLE_SCENARIOS.some((s) => s.dealCode === clean) ||
        savedAgreements.some(
          (r) => r.agreementId.endsWith(clean) || r.verification.code === clean
        );

      if (!known) {
        setLookupError(
          `Code "${clean}" not found — try ${activeDealSuffix}, 4821, 6104, or 3095.`
        );
        speakText(IVR_PROMPTS[ivrLang].notFound, ivrLang);
        return;
      }

      setLookupError(null);
      setActiveDealCode(clean || activeDealSuffix);
      setStage('summary_menu');
      setDialedCode('');

      // Speak retrieved deal summary in active IVR language
      const nextPrompt = IVR_PROMPTS[ivrLang].menuInstruction(resolvedDeal);
      speakText(nextPrompt, ivrLang);
    },
    [
      activeDealSuffix,
      ivrLang,
      resolvedDeal,
      savedAgreements,
      verificationCode,
    ]
  );

  const handlePress = useCallback(
    (key: string) => {
      setLastKey(key);
      playSoftTone(key === '1' ? 780 : key === '2' ? 390 : 580, 110);

      if (stage === 'idle') {
        if (key === '1' || key === '2' || key === '3') {
          startCall();
        }
        return;
      }

      if (stage === 'lang_menu') {
        if (key === '1') {
          setIvrLang('ta');
          setStage('deal_code');
          speakText(IVR_PROMPTS.ta.askDealCode, 'ta');
        } else if (key === '2') {
          setIvrLang('en');
          setStage('deal_code');
          speakText(IVR_PROMPTS.en.askDealCode, 'en');
        } else if (key === '3') {
          setIvrLang('hi');
          setStage('deal_code');
          speakText(IVR_PROMPTS.hi.askDealCode, 'hi');
        } else if (key === '9') {
          speakText(IVR_PROMPTS[ivrLang].welcome, ivrLang);
        }
        return;
      }

      if (stage === 'deal_code') {
        if (key === '#') {
          lookupDealByCode(dialedCode);
        } else if (key === '*') {
          setDialedCode((prev) => prev.slice(0, -1));
        } else if (/^\d$/.test(key) && dialedCode.length < 4) {
          const next = dialedCode + key;
          setDialedCode(next);
          if (next.length === 4) {
            lookupDealByCode(next);
          }
        }
        return;
      }

      if (stage === 'summary_menu' || stage === 'agreed' || stage === 'declined') {
        if (key === '0') {
          setStage('lang_menu');
          speakText(IVR_PROMPTS[ivrLang].welcome, ivrLang);
        } else if (key === '1') {
          if (resolvedDeal.pendingEntry && onConfirmPendingEntry) {
            onConfirmPendingEntry(resolvedDeal.pendingEntry.id);
          }
          setStage('agreed');
          speakText(IVR_PROMPTS[ivrLang].confirmedMsg(resolvedDeal), ivrLang);
        } else if (key === '2') {
          setStage('declined');
          speakText(IVR_PROMPTS[ivrLang].declinedMsg, ivrLang);
        } else if (key === '3') {
          setStage('summary_menu');
          const script = buildReadBackScript(ivrLang, resolvedDeal.terms);
          const earnedPart =
            ivrLang === 'ta'
              ? `சம்பாதித்தது ${resolvedDeal.summary.totalEarned} ரூபாய், பெற்றது ${resolvedDeal.summary.totalSettled} ரூபாய், மீதி ${resolvedDeal.summary.remainingBalance} ரூபாய்.`
              : ivrLang === 'hi'
              ? `कुल कमाई ${resolvedDeal.summary.totalEarned} रुपये, मिला ${resolvedDeal.summary.totalSettled} रुपये, बाकी पैसा ${resolvedDeal.summary.remainingBalance} रुपये।`
              : `Earned ${resolvedDeal.summary.totalEarned} rupees. Paid ${resolvedDeal.summary.totalSettled} rupees. Balance due ${resolvedDeal.summary.remainingBalance} rupees.`;
          speakText(`${script} ${earnedPart}`, ivrLang);
        } else if (key === '9') {
          setStage('summary_menu');
          speakCurrentMenu('summary_menu', ivrLang, resolvedDeal);
        } else if (key === '*') {
          setStage('deal_code');
          setDialedCode('');
          speakText(IVR_PROMPTS[ivrLang].askDealCode, ivrLang);
        }
      }
    },
    [
      dialedCode,
      ivrLang,
      lookupDealByCode,
      onConfirmPendingEntry,
      resolvedDeal,
      speakCurrentMenu,
      stage,
    ]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (/^[0-9*#]$/.test(e.key)) {
        handlePress(e.key);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handlePress]);

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];
  const quickCodes = Array.from(
    new Set([activeDealSuffix, '4821', '6104', '3095'])
  );

  return (
    <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
      {/* IVR Accessibility Guide & Controls */}
      <div className="space-y-4">
        <div className="rounded-2xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-extrabold text-amber-950">
          IVR Simulation · Toll-Free 1800-000-ZUBAAN (Placeholder until telephony provider integration)
        </div>

        <div className="flex items-center justify-between gap-3">
          <h1 className="text-2xl font-extrabold text-stone-900">
            Feature-Phone Toll-Free IVR Mode
          </h1>
          <SpeakButton
            text={localizePromptSpeech(ivrLang, 'ivr_intro')}
            lang={ivrLang}
            variant="primary"
            ariaLabel="Read IVR instructions aloud"
          />
        </div>

        <p className="text-sm text-stone-700 leading-relaxed">
          Workers on ₹1,500 keypad phones call Zubaan toll-free, select <strong>தமிழ் (Tamil)</strong>, <strong>English</strong>, or <strong>हिन्दी (Hindi)</strong>, enter a 4-digit Deal Code to hear their wage summary, and confirm payments using keypad digits.
        </p>

        {/* Direct Voice Menu Language Switcher */}
        <div className="rounded-3xl border border-stone-200 bg-white p-4 space-y-2.5">
          <div className="text-xs font-bold text-stone-500">
            Voice Menu Language (or press 1 / 2 / 3 during call)
          </div>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { code: 'ta', label: '1 · தமிழ்' },
                { code: 'en', label: '2 · English' },
                { code: 'hi', label: '3 · हिन्दी' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => {
                  setIvrLang(opt.code);
                  if (stage !== 'idle') {
                    speakCurrentMenu(stage, opt.code, resolvedDeal);
                  } else {
                    speakText(IVR_PROMPTS[opt.code].welcome, opt.code);
                  }
                }}
                className={`min-h-[44px] rounded-xl border text-xs font-extrabold transition-colors ${
                  ivrLang === opt.code
                    ? 'border-stone-900 bg-stone-900 text-white'
                    : 'border-stone-200 bg-[#FAF8F4] text-stone-800 hover:border-stone-400'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Deal Code Quick Retrieval */}
        <div className="rounded-3xl border border-stone-200 bg-white p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-stone-500 flex items-center gap-1.5">
              <Search className="w-3.5 h-3.5" />
              <span>Retrieve Agreement &amp; Earnings by Deal Code</span>
            </span>
            <SpeakButton
              text={IVR_PROMPTS[ivrLang].menuInstruction(resolvedDeal)}
              lang={ivrLang}
              variant="pill"
              ariaLabel="Read loaded deal summary aloud"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {quickCodes.map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => {
                  setLookupError(null);
                  setActiveDealCode(code);
                  setStage('summary_menu');
                  setDialedCode('');
                  const sc = SAMPLE_SCENARIOS.find((s) => s.dealCode === code);
                  const title = sc ? sc.title : 'Active Deal';
                  const quickMsg =
                    ivrLang === 'ta'
                      ? `ஒப்பந்த எண் ${code}, ${title} திறக்கப்பட்டது. முழு விவரம் கேட்க 3 அல்லது உறுதிப்படுத்த 1 அழுத்தவும்.`
                      : ivrLang === 'hi'
                      ? `डील कोड ${code}, ${title} खुल गया। पूरा हिसाब सुनने के लिए 3 या पुष्टि के लिए 1 दबाएं।`
                      : `Opening deal code ${code}, ${title}. Press 3 to hear full earnings, or 1 to confirm.`;
                  speakText(quickMsg, ivrLang);
                }}
                className={`min-h-[40px] px-3 rounded-xl font-mono-tabular text-xs font-extrabold border transition-colors ${
                  activeDealCode === code
                    ? 'border-amber-600 bg-amber-100 text-amber-950'
                    : 'border-stone-200 bg-[#FAF8F4] text-stone-800 hover:border-amber-400'
                }`}
              >
                #{code}
              </button>
            ))}
          </div>

          {lookupError && (
            <div className="text-xs font-bold text-red-700">{lookupError}</div>
          )}

          <div className="rounded-2xl bg-[#FAF8F4] border border-stone-200 p-3 text-xs space-y-1">
            <div className="font-extrabold text-stone-900">
              Loaded Deal #{resolvedDeal.code} · {resolvedDeal.workerName}
            </div>
            <div className="text-stone-700 tabular-nums">
              Earned: <strong>{formatRupees(resolvedDeal.summary.totalEarned)}</strong> · Paid:{' '}
              <strong>{formatRupees(resolvedDeal.summary.totalSettled)}</strong> · Remaining:{' '}
              <strong className="text-amber-900">
                {formatRupees(resolvedDeal.summary.remainingBalance)}
              </strong>
            </div>
          </div>
        </div>

        {/* Keypad Legend */}
        <div className="rounded-3xl border border-stone-200 bg-white p-4 space-y-2 text-xs">
          <div className="flex items-center justify-between gap-2 pb-1 border-b border-stone-100">
            <span className="font-bold text-stone-500">Keypad Guide (DTMF)</span>
            <SpeakButton
              text={IVR_PROMPTS[ivrLang].legendSpeech}
              lang={ivrLang}
              variant="pill"
              ariaLabel="Read keypad guide aloud"
            />
          </div>
          <div className="flex justify-between py-1 border-b border-stone-100">
            <span className="font-mono-tabular font-extrabold text-emerald-800">
              Press 1
            </span>
            <span className="font-bold text-stone-900">
              Haan / Confirm Payment or Agreement
            </span>
          </div>
          <div className="flex justify-between py-1 border-b border-stone-100">
            <span className="font-mono-tabular font-extrabold text-red-700">
              Press 2
            </span>
            <span className="font-bold text-stone-900">
              Nahi / Flag Discrepancy
            </span>
          </div>
          <div className="flex justify-between py-1 border-b border-stone-100">
            <span className="font-mono-tabular font-extrabold text-sky-800">
              Press 3
            </span>
            <span className="font-bold text-stone-900">
              Hear Earnings &amp; Balance Summary
            </span>
          </div>
          <div className="flex justify-between py-1 border-b border-stone-100">
            <span className="font-mono-tabular font-extrabold text-amber-800">
              Press 9
            </span>
            <span className="font-bold text-stone-900">Repeat Voice Menu</span>
          </div>
          <div className="flex justify-between py-1">
            <span className="font-mono-tabular font-extrabold text-stone-700">
              Press 0 / *
            </span>
            <span className="font-bold text-stone-900">
              0: Language Menu · *: Enter New Deal Code
            </span>
          </div>
        </div>
      </div>

      {/* Physical Feature-Phone Handset Mockup */}
      <div className="mx-auto w-full max-w-[330px] rounded-[2.5rem] bg-stone-900 p-5 text-white border-4 border-stone-700 space-y-4">
        {/* LCD Screen */}
        <div className="rounded-2xl bg-[#D9E5D6] text-stone-900 p-4 min-h-[196px] flex flex-col justify-between border-2 border-stone-800">
          <div className="flex items-center justify-between text-[11px] font-bold text-stone-700">
            <span>1800-ZUBAAN (SIM)</span>
            <span>
              {ivrLang === 'ta'
                ? 'தமிழ்'
                : ivrLang === 'hi'
                ? 'हिन्दी'
                : LANGUAGES[ivrLang].name}
            </span>
          </div>

          <div className="my-2">
            <AnimatePresence mode="wait">
              <motion.div
                key={stage}
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                transition={{ duration: 0.16 }}
              >
                {stage === 'idle' && (
                  <div className="text-center space-y-1.5">
                    <div className="text-base font-extrabold">Toll-Free IVR Ready</div>
                    <div className="text-xs text-stone-700">
                      Press green Call button to begin simulated IVR call
                    </div>
                  </div>
                )}

                {stage === 'lang_menu' && (
                  <div className="space-y-1 text-xs font-bold">
                    <div className="flex items-center gap-1.5 text-emerald-900 font-extrabold">
                      <Volume2 className="w-4 h-4" />
                      <span>Select Voice Language</span>
                    </div>
                    <div>1: தமிழ் (Tamil)</div>
                    <div>2: English</div>
                    <div>3: हिन्दी (Hindi)</div>
                  </div>
                )}

                {stage === 'deal_code' && (
                  <div className="text-center space-y-1.5">
                    <div className="text-xs font-extrabold text-stone-700">
                      Enter 4-Digit Deal Code + #
                    </div>
                    <div className="font-mono-tabular text-2xl font-extrabold tracking-widest bg-white/60 rounded-lg py-1">
                      {dialedCode.padEnd(4, '_')}
                    </div>
                    <div className="text-[11px] text-stone-700">
                      Press # for active #{activeDealSuffix}
                    </div>
                  </div>
                )}

                {stage === 'summary_menu' && (
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-900">
                      <Volume2 className="w-4 h-4" />
                      <span>
                        Deal #{resolvedDeal.code} · {resolvedDeal.workerName}
                      </span>
                    </div>
                    <div className="text-xs font-bold leading-snug tabular-nums">
                      Earned {formatRupees(resolvedDeal.summary.totalEarned)} · Paid{' '}
                      {formatRupees(resolvedDeal.summary.totalSettled)}
                    </div>
                    <div className="text-xs font-extrabold text-stone-950 tabular-nums">
                      Balance Due: {formatRupees(resolvedDeal.summary.remainingBalance)}
                    </div>
                    {resolvedDeal.pendingEntry && (
                      <div className="text-[11px] font-bold text-amber-900">
                        Pending: {formatRupees(resolvedDeal.pendingEntry.amount)} (Press 1)
                      </div>
                    )}
                  </div>
                )}

                {stage === 'agreed' && (
                  <div className="text-center space-y-1.5">
                    <div className="flex items-center justify-center gap-2 text-lg font-extrabold text-emerald-900">
                      <AnimatedCheckmark size={18} tone="emerald" />
                      <span>1 = HAAN SAVED</span>
                    </div>
                    <div className="text-xs font-semibold">
                      Confirmation recorded for #{resolvedDeal.code}
                    </div>
                  </div>
                )}

                {stage === 'declined' && (
                  <div className="text-center space-y-1">
                    <div className="text-lg font-extrabold text-red-800">
                      2 = NAHI FLAGGED
                    </div>
                    <div className="text-xs font-semibold">
                      Marked for review on #{resolvedDeal.code}
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="flex items-center justify-between text-[10px] font-mono-tabular font-bold border-t border-stone-400/50 pt-1.5">
            <span>1:Haan</span>
            <span>2:Nahi</span>
            <span>3:Balance</span>
            <span>0:Lang</span>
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
                ? 'Haan/TA'
                : k === '2'
                ? 'Nahi/EN'
                : k === '3'
                ? 'Bal/HI'
                : k === '9'
                ? 'Repeat'
                : k === '0'
                ? 'Lang'
                : k === '#'
                ? 'Lookup'
                : k === '*'
                ? 'Code'
                : '';
            const highlight =
              k === '1'
                ? 'bg-emerald-800 border-emerald-500'
                : k === '2'
                ? 'bg-red-800 border-red-500'
                : k === '3'
                ? 'bg-sky-800 border-sky-500'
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
