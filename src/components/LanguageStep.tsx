import {
  AlertTriangle,
  ArrowRight,
  Award,
  Database,
  FlaskConical,
  GitBranch,
  HardHat,
  History,
  Landmark,
  Link2,
  Scale,
  Search,
  ShieldCheck,
  ShieldPlus,
  Sparkles,
  Trash2,
  TrendingUp,
  UserCheck,
  Users,
  Volume2,
} from 'lucide-react';
import { useState } from 'react';
import { UI_COPY, localizePromptSpeech } from '../data/i18n';
import { LANGUAGE_LIST, LANGUAGES, SAMPLE_SCENARIOS } from '../data/samples';
import { LanguageCode, SampleScenario, StepId } from '../types';
import { StoredAgreementRecord } from '../utils/db';
import { evaluatePartyRoleGuardrails } from '../utils/guardrails';
import { speakText } from '../utils/speech';
import { ClientVectorSearchResult, searchVectorDb } from '../utils/vectorSearch';
import type { FinanceTabId } from './FinanceHub';
import type { ActiveUserRole } from './PreLaunchLanguageGate';
import { SpeakButton } from './SpeakButton';

interface LanguageStepProps {
  roomId: string;
  activeRole: ActiveUserRole;
  workerName: string;
  employerName: string;
  workerLang: LanguageCode;
  employerLang: LanguageCode;
  savedAgreements: StoredAgreementRecord[];
  activeAgreementId: string;
  onChangeActiveRole: (role: ActiveUserRole) => void;
  onChangeWorkerLang: (lang: LanguageCode) => void;
  onChangeEmployerLang: (lang: LanguageCode) => void;
  onChangeNames: (worker: string, employer: string) => void;
  onLoadScenario: (scenario: SampleScenario) => void;
  onLoadExtendedPaydayDemo: () => void;
  onOpenFinanceTab: (tab: FinanceTabId) => void;
  onNavigateStep: (step: StepId) => void;
  onLoadSaved: (record: StoredAgreementRecord) => void;
  onDeleteSaved: (agreementId: string) => void;
  onNext: () => void;
}

const HOME_HUB_LABELS = {
  en: {
    heading: 'Finance Layer, Evidence Lab & Dispute Tools',
    subheading: 'Direct mobile-first shortcuts to every finance and evidence screen.',
    demoCardTitle: 'Load Demo: Payday Dispute (₹3,800 due vs ₹2,600) + Mock-Bank + 90d Cert + Drift',
    demoCardDesc:
      'Loads ₹800/day × 6 days − ₹1,000 advance, catches per_day vs per_month drift, opens Payday ₹3,800 UPI & 90-day certificate.',
    links: [
      { id: 'payday', title: 'Payday & Mock-Bank', icon: Landmark },
      { id: 'certificate', title: 'Welfare Certificate', icon: Award },
      { id: 'cover', title: 'Insurance (PMSBY/PMJJBY)', icon: ShieldPlus },
      { id: 'lender', title: 'Loans: Share Lender', icon: Link2 },
      { id: 'ecosystem', title: '7-Step Worker Path', icon: GitBranch },
      { id: 'lab', title: 'Translation Check (/lab)', icon: FlaskConical },
      { id: 'impact', title: 'Live Work & Cost Report', icon: TrendingUp },
      { id: 'dispute', title: 'Dispute & Replay (/dispute)', icon: Scale },
    ],
  },
  ta: {
    heading: 'நிதி அடுக்கு, மொழிபெயர்ப்பு சோதனை & புகார் கருவிகள்',
    subheading: 'அனைத்து புதிய நிதி மற்றும் ஆதாரத் திரைகளுக்கான நேரடி இணைப்புகள்.',
    demoCardTitle: 'Load Demo: சம்பளத் தகராறு (₹3,800 vs ₹2,600) + வங்கி + 90-நாள் சான்றிதழ் + Drift',
    demoCardDesc:
      'நாள் ₹800 × 6 − ₹1,000 முன்பணம் (₹3,800), per_day vs per_month பிழை மற்றும் ₹3,800 UPI டெமோவை ஏற்றவும்.',
    links: [
      { id: 'payday', title: 'சம்பள நாள் & வங்கி', icon: Landmark },
      { id: 'certificate', title: 'நல வாரிய சான்றிதழ்', icon: Award },
      { id: 'cover', title: 'காப்பீடு (PMSBY/PMJJBY)', icon: ShieldPlus },
      { id: 'lender', title: 'கடன் சான்று (Loans)', icon: Link2 },
      { id: 'ecosystem', title: '7-படி நலப் பயணம்', icon: GitBranch },
      { id: 'lab', title: 'மொழிபெயர்ப்பு சோதனை (/lab)', icon: FlaskConical },
      { id: 'impact', title: 'நேரடி வேலை & செலவு', icon: TrendingUp },
      { id: 'dispute', title: 'புகார் & மீள்ஒலி (/dispute)', icon: Scale },
    ],
  },
  hi: {
    heading: 'फाइनेंस लेयर, ड्रिफ्ट लैब और विवाद उपकरण',
    subheading: 'सभी नए वित्तीय और प्रमाण स्क्रीन के लिए सीधे मोबाइल-फर्स्ट लिंक।',
    demoCardTitle: 'Load Demo: पे-डे विवाद (₹3,800 बनाम ₹2,600) + बैंक + 90-दिन प्रमाणपत्र',
    demoCardDesc:
      '₹800/दिन × 6 दिन − ₹1,000 एडवांस (₹3,800 देय), per_day बनाम per_month जांच और ₹3,800 UPI डेमो लोड करें।',
    links: [
      { id: 'payday', title: 'पे-डे और सिम्युलेटेड बैंक', icon: Landmark },
      { id: 'certificate', title: 'कल्याण प्रमाणपत्र', icon: Award },
      { id: 'cover', title: 'बीमा (PMSBY/PMJJBY)', icon: ShieldPlus },
      { id: 'lender', title: 'ऋण प्रमाण (Loans)', icon: Link2 },
      { id: 'ecosystem', title: '7-कदम लाभ यात्रा', icon: GitBranch },
      { id: 'lab', title: 'अनुवाद जांच (/lab)', icon: FlaskConical },
      { id: 'impact', title: 'लाइव काम और खर्च', icon: TrendingUp },
      { id: 'dispute', title: 'विवाद और रीप्ले (/dispute)', icon: Scale },
    ],
  },
};

const VECTOR_QUICK_QUERIES = [
  { label: 'PMSBY ₹20 insurance', query: 'PMSBY accidental insurance 20 rupees bank' },
  { label: '90-day Welfare Cert', query: 'Tamil Nadu construction board 90 days certificate' },
  { label: 'Per day vs per month rule', query: 'per day vs per month translation drift' },
  { label: 'Loan consent link', query: 'lender share verification PDF token' },
  { label: 'Zero PIN/OTP Guardrail', query: 'bank PIN UPI OTP security guardrail' },
];

export function LanguageStep({
  roomId,
  activeRole,
  workerName,
  employerName,
  workerLang,
  employerLang,
  savedAgreements,
  activeAgreementId,
  onChangeActiveRole,
  onChangeWorkerLang,
  onChangeEmployerLang,
  onChangeNames,
  onLoadScenario,
  onLoadExtendedPaydayDemo,
  onOpenFinanceTab,
  onNavigateStep,
  onLoadSaved,
  onDeleteSaved,
  onNext,
}: LanguageStepProps) {
  const [speakingCard, setSpeakingCard] = useState<string | null>(null);
  const [vectorQuery, setVectorQuery] = useState('');
  const [vectorResult, setVectorResult] = useState<ClientVectorSearchResult | null>(null);
  const [searchingVector, setSearchingVector] = useState(false);
  const copy = UI_COPY[workerLang] || UI_COPY.ta;
  const hubLabels =
    workerLang === 'ta'
      ? HOME_HUB_LABELS.ta
      : workerLang === 'hi'
      ? HOME_HUB_LABELS.hi
      : HOME_HUB_LABELS.en;

  const roleIssues = evaluatePartyRoleGuardrails(workerName, employerName);
  const hasRoleBlocker = roleIssues.some((i) => i.severity === 'block');

  const roleSummarySpeech =
    workerLang === 'ta'
      ? `இந்த ஒப்பந்தத்தில் ${workerName || 'தொழிலாளர்'} என்பவர் வேலை செய்து கூலி பெறுபவர் (தொழிலாளர்). ${employerName || 'ஒப்பந்ததாரர்'} என்பவர் வேலை கொடுத்து சம்பளம் வழங்குபவர் (ஒப்பந்ததாரர்).`
      : workerLang === 'hi'
      ? `इस समझौते में ${workerName || 'मज़दूर'} काम करते हैं और मजदूरी पाते हैं। ${employerName || 'ठेकेदार'} काम देते हैं और पैसा चुकाते हैं।`
      : `In this record, ${workerName || 'the Worker'} is the Worker who does the job and receives wages. ${employerName || 'the Employer'} is the Employer or Contractor who hires and pays wages.`;

  const runVectorSearch = async (queryText: string) => {
    const trimmed = queryText.trim();
    if (!trimmed) return;
    setVectorQuery(trimmed);
    setSearchingVector(true);
    const res = await searchVectorDb({
      query: trimmed,
      roomId,
      topK: 4,
    });
    setVectorResult(res);
    setSearchingVector(false);
  };

  const playGreeting = (role: 'worker' | 'employer', code: LanguageCode) => {
    const key = `${role}-${code}`;
    setSpeakingCard(key);
    speakText(LANGUAGES[code].greeting, code, {
      onEnd: () => setSpeakingCard((prev) => (prev === key ? null : prev)),
    });
  };

  return (
    <div className="space-y-6">
      {/* Module 1: Explicit Worker vs Employer Clarity & Role Guardrail */}
      <section className="rounded-2xl border-2 border-stone-900 bg-white p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-800">
              <ShieldCheck className="w-4 h-4 text-emerald-700" />
              <span>
                {workerLang === 'ta'
                  ? 'முதல் படி: யார் தொழிலாளர், யார் ஒப்பந்ததாரர்?'
                  : workerLang === 'hi'
                  ? 'पहला कदम: मज़दूर कौन है और ठेकेदार कौन है?'
                  : 'First Step Clarity: Who is the Worker & Who is the Employer?'}
              </span>
            </div>
            <h2 className="text-lg font-extrabold text-stone-900 mt-0.5">
              {workerLang === 'ta'
                ? 'இரு தரப்பு பொறுப்புகள் தெளிவான பதிவு'
                : workerLang === 'hi'
                ? 'दोनों पक्षों की भूमिका साफ़ समझें'
                : 'Clear Two-Party Roles Before Recording'}
            </h2>
          </div>
          <SpeakButton
            text={roleSummarySpeech}
            lang={workerLang}
            variant="pill"
            ariaLabel="Read Worker and Employer roles aloud"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <div className="rounded-xl border-2 border-amber-400 bg-amber-50/75 p-4 flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-600 text-white flex items-center justify-center shrink-0">
              <HardHat className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-extrabold text-amber-900">
                {workerLang === 'ta'
                  ? 'படி 1 · முதலில் தொழிலாளர் (Employee · Start Here)'
                  : workerLang === 'hi'
                  ? 'कदम 1 · पहले मज़दूर (Employee · Start Here)'
                  : 'Step 1 · Start with Employee / Worker'}
              </div>
              <div className="text-base font-extrabold text-stone-900 truncate mt-0.5">
                {workerName || '—'}
              </div>
              <p className="text-xs text-stone-700 mt-0.5">
                {workerLang === 'ta'
                  ? 'வேலை செய்து தினக்கூலி பெறுபவர்; கடன் & நல வாரிய சான்றிதழுக்கு இந்தப் பதிவு உதவும்.'
                  : workerLang === 'hi'
                  ? 'काम कर मजदूरी लेते हैं; कल्याण कार्ड व ऋण प्रमाण इन्हीं के नाम बनता है।'
                  : 'Performs work, confirms attendance & paydays, and owns welfare/loan proof.'}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-sky-300 bg-sky-50/75 p-4 flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-stone-900 text-white flex items-center justify-center shrink-0">
              <UserCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-extrabold text-sky-900">
                {workerLang === 'ta'
                  ? 'படி 2 · அடுத்து ஒப்பந்ததாரர் (Employer · Next)'
                  : workerLang === 'hi'
                  ? 'कदम 2 · फिर ठेकेदार / मालिक (Employer · Next)'
                  : 'Step 2 · Then Employer / Contractor'}
              </div>
              <div className="text-base font-extrabold text-stone-900 truncate mt-0.5">
                {employerName || '—'}
              </div>
              <p className="text-xs text-stone-700 mt-0.5">
                {workerLang === 'ta'
                  ? 'வேலை வழங்குபவர்; ஒப்பந்த விதி, முன்பணம் மற்றும் சம்பளத்தை உறுதிப்படுத்துபவர்.'
                  : workerLang === 'hi'
                  ? 'काम व ठेका देते हैं; शर्तों, एडवांस और भुगतान की पुष्टि करते हैं।'
                  : 'Hires for the job, agrees on daily rate & payday, and confirms cash/UPI payouts.'}
              </p>
            </div>
          </div>
        </div>

        {/* Active Holder Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-stone-100">
          <span className="text-xs font-bold text-stone-600">
            {workerLang === 'ta'
              ? 'வரிசை: 1. முதலில் தொழிலாளர் -> 2. பிறகு ஒப்பந்ததாரர்'
              : workerLang === 'hi'
              ? 'क्रम: 1. पहले मज़दूर -> 2. फिर ठेकेदार'
              : 'Sequence: 1. Start with Employee -> 2. Then Employer:'}
          </span>
          <div className="flex flex-wrap gap-2">
            {(['worker', 'employer', 'both'] as const).map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => onChangeActiveRole(role)}
                className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-bold border flex items-center gap-1.5 transition-colors ${
                  activeRole === role
                    ? 'bg-stone-900 text-white border-stone-900'
                    : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                }`}
              >
                {role === 'worker' && <HardHat className="w-3.5 h-3.5" />}
                {role === 'employer' && <UserCheck className="w-3.5 h-3.5" />}
                {role === 'both' && <Users className="w-3.5 h-3.5" />}
                <span>
                  {role === 'worker'
                    ? `${workerName || 'Worker'} (Worker)`
                    : role === 'employer'
                    ? `${employerName || 'Employer'} (Employer)`
                    : 'Both Together'}
                </span>
              </button>
            ))}
          </div>
        </div>

        {roleIssues.length > 0 && (
          <div className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-900 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              {roleIssues.map((issue) => (
                <div key={issue.id}>
                  <span className="font-extrabold">{issue.title}: </span>
                  <span>{issue.detail}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Fast Vector DB Semantic Search (Schemes, Rules & Room Agreements) */}
      <section className="rounded-2xl border border-stone-200/90 bg-white p-5 sm:p-6 shadow-[0_1px_3px_rgba(0,0,0,0.03)] space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Database className="w-5 h-5 text-amber-700 shrink-0" />
            <div>
              <h2 className="text-base font-extrabold text-stone-900">
                Fast Vector Search (Schemes, Deals &amp; Rules)
              </h2>
              <p className="text-xs text-stone-600">
                Sub-millisecond cosine vector lookup across PMSBY/PMJJBY schemes, welfare rules, guardrails &amp; room deals.
              </p>
            </div>
          </div>
          {vectorResult && (
            <span className="font-mono-tabular text-[11px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg">
              {vectorResult.tookMs} ms · {vectorResult.engine} · {vectorResult.totalIndexed} docs
            </span>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runVectorSearch(vectorQuery);
          }}
          className="flex flex-col sm:flex-row gap-2"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={vectorQuery}
              onChange={(e) => setVectorQuery(e.target.value)}
              placeholder="Search e.g. '₹20 insurance claim', '90 days certificate', 'masonry OMR'..."
              className="w-full min-h-[46px] rounded-xl border border-stone-300 pl-10 pr-3 text-sm font-medium text-stone-900 focus:outline-2 focus:outline-amber-600"
            />
          </div>
          <button
            type="submit"
            disabled={searchingVector || !vectorQuery.trim()}
            className="min-h-[46px] px-5 rounded-xl bg-stone-900 hover:bg-stone-800 disabled:bg-stone-300 text-white text-sm font-bold shrink-0"
          >
            {searchingVector ? 'Searching...' : 'Vector Search'}
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          {VECTOR_QUICK_QUERIES.map((q) => (
            <button
              key={q.label}
              type="button"
              onClick={() => runVectorSearch(q.query)}
              className="min-h-[34px] px-3 py-1 rounded-lg border border-stone-200 bg-[#FAF8F4] hover:border-amber-500 text-xs font-bold text-stone-800 transition-colors"
            >
              {q.label}
            </button>
          ))}
        </div>

        {(vectorResult?.blocked || vectorResult?.error) && (
          <div
            role="alert"
            className="rounded-xl border-2 border-red-500 bg-red-50 px-3.5 py-2.5 text-xs font-bold text-red-950 flex items-start gap-2"
          >
            <AlertTriangle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
            <span>
              {vectorResult.error ||
                'Blocked by safety guardrail: offensive or threatening language is not allowed.'}
            </span>
          </div>
        )}

        {vectorResult && vectorResult.hits.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            {vectorResult.hits.map((hit) => {
              const routeVal =
                (hit.metadata?.route as string | undefined) ||
                (hit.metadata?.tab as string | undefined) ||
                (hit.metadata?.step as string | undefined);
              const isStepRoute =
                routeVal === 'lab' ||
                routeVal === 'keypad' ||
                routeVal === 'impact' ||
                routeVal === 'dispute';
              return (
                <div
                  key={hit.id}
                  className="rounded-xl border border-stone-200 bg-[#FAF8F4] p-3 flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-stone-900 truncate">
                        {hit.title}
                      </span>
                      <span className="font-mono-tabular text-[11px] font-bold text-amber-800 shrink-0">
                        {Math.round(hit.score * 100)}% match
                      </span>
                    </div>
                    <p className="text-xs text-stone-600 mt-1 line-clamp-2">
                      {hit.snippet}
                    </p>
                  </div>
                  {routeVal && (
                    <button
                      type="button"
                      onClick={() => {
                        if (isStepRoute) {
                          onNavigateStep(routeVal as StepId);
                        } else {
                          onOpenFinanceTab(routeVal as FinanceTabId);
                        }
                      }}
                      className="self-start text-[11px] font-extrabold text-amber-800 hover:underline flex items-center gap-1"
                    >
                      <span>Open Screen</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Direct Finance, Evidence & Tool Links on Home Screen */}
      <section className="rounded-2xl border border-stone-200/90 bg-white p-5 sm:p-6 shadow-[0_1px_3px_rgba(0,0,0,0.03)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-stone-900">
              {hubLabels.heading}
            </h2>
            <p className="text-xs text-stone-600 mt-0.5">{hubLabels.subheading}</p>
          </div>
          <SpeakButton
            text={`${hubLabels.heading}. ${hubLabels.subheading}`}
            lang={workerLang}
            variant="pill"
            ariaLabel="Read finance and evidence links aloud"
          />
        </div>

        {/* Highlighted Extended Demo Action */}
        <button
          type="button"
          onClick={onLoadExtendedPaydayDemo}
          className="w-full rounded-xl border border-amber-400/90 bg-amber-50/90 hover:bg-amber-100/90 px-4 py-3.5 text-left flex items-center justify-between gap-4 transition-colors"
        >
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-2 text-sm font-extrabold text-stone-900">
              <Sparkles className="w-4 h-4 text-amber-700 shrink-0" />
              <span className="truncate">{hubLabels.demoCardTitle}</span>
            </div>
            <p className="text-xs text-stone-700 line-clamp-1">{hubLabels.demoCardDesc}</p>
          </div>
          <ArrowRight className="w-4 h-4 text-amber-800 shrink-0" />
        </button>

        {/* Quick Access Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {hubLabels.links.map((item) => {
            const Icon = item.icon;
            const handleClick = () => {
              if (item.id === 'lab' || item.id === 'impact' || item.id === 'dispute') {
                onNavigateStep(item.id);
              } else {
                onOpenFinanceTab(item.id as FinanceTabId);
              }
            };
            return (
              <button
                key={item.id}
                type="button"
                onClick={handleClick}
                className="min-h-[48px] rounded-xl border border-stone-200 bg-[#FAF8F4] hover:border-stone-400 hover:bg-stone-100/80 px-3 py-2 text-left flex items-center gap-2 transition-colors"
              >
                <Icon className="w-4 h-4 text-amber-800 shrink-0" />
                <span className="text-xs font-bold text-stone-900 truncate">
                  {item.title}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Locally Saved Agreements (IndexedDB) */}
      {savedAgreements.length > 0 && (
        <section className="rounded-2xl border border-emerald-300 bg-emerald-50/50 p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <History className="w-5 h-5 text-emerald-800" />
              <h2 className="text-base font-extrabold text-stone-900">
                {copy.savedOnDevice} ({savedAgreements.length})
              </h2>
            </div>
            <SpeakButton
              text={localizePromptSpeech(
                workerLang,
                'saved_intro',
                savedAgreements.length
              )}
              lang={workerLang}
              variant="pill"
              ariaLabel="Read saved agreements aloud"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {savedAgreements.map((rec) => {
              const isCurrent = rec.agreementId === activeAgreementId;
              const spokenSummary =
                rec.workerLang === 'ta'
                  ? `${rec.workerName} மற்றும் ${rec.employerName} ஒப்பந்தம். ${rec.terms.workType || 'வேலை'}, மொத்தம் ${rec.terms.totalExpectedPay ?? 0} ரூபாய்.`
                  : `Saved agreement between ${rec.workerName} and ${rec.employerName}. ${rec.terms.workType || 'Work'}, total ${rec.terms.totalExpectedPay ?? 0} rupees. Status ${rec.status}.`;
              return (
                <div
                  key={rec.agreementId}
                  className={`rounded-2xl border bg-white p-3 flex items-center justify-between gap-2 ${
                    isCurrent ? 'border-emerald-600' : 'border-stone-200'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onLoadSaved(rec)}
                    className="flex-1 min-h-[56px] text-left pr-2"
                  >
                    <div className="text-sm font-extrabold text-stone-900 truncate">
                      {rec.workerName} &amp; {rec.employerName}
                    </div>
                    <div className="text-xs text-stone-600 truncate">
                      {rec.terms.workType || 'Work'} · ₹
                      {(rec.terms.totalExpectedPay ?? 0).toLocaleString('en-IN')}{' '}
                      · {rec.status === 'sealed' ? 'Sealed' : 'Confirmed'}
                    </div>
                    <div className="font-mono-tabular text-[11px] text-stone-500 mt-0.5">
                      {rec.agreementId}
                    </div>
                  </button>
                  <SpeakButton
                    text={spokenSummary}
                    lang={rec.workerLang}
                    ariaLabel={`Hear saved agreement ${rec.agreementId}`}
                  />
                  <button
                    type="button"
                    aria-label={`Delete saved agreement ${rec.agreementId}`}
                    onClick={() => onDeleteSaved(rec.agreementId)}
                    className="min-w-[48px] min-h-[56px] rounded-xl text-stone-400 hover:text-red-700 hover:bg-red-50 flex items-center justify-center shrink-0"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Ready-to-run Sample Scenarios */}
      <section className="rounded-2xl border border-stone-200/90 bg-white p-5 sm:p-6 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
          <h2 className="text-base font-bold text-stone-900">
            {copy.demoScenariosHeading}
          </h2>
          <SpeakButton
            text={localizePromptSpeech(workerLang, 'demo_intro')}
            lang={workerLang}
            variant="pill"
            ariaLabel="Read demo scenarios aloud"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {SAMPLE_SCENARIOS.map((sc) => (
            <div
              key={sc.id}
              className="min-h-[64px] rounded-xl border border-stone-200 bg-[#FAF8F4] p-2.5 flex items-center justify-between gap-2"
            >
              <button
                type="button"
                onClick={() => onLoadScenario(sc)}
                className="flex-1 min-h-[52px] text-left px-2 py-1 rounded-lg hover:bg-amber-50/80 transition-colors flex items-center justify-between gap-2 min-w-0"
              >
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-bold text-stone-900 truncate">{sc.title}</div>
                  <div className="text-[11px] sm:text-xs text-stone-600 mt-0.5 line-clamp-2">{sc.subtitle}</div>
                </div>
                <ArrowRight className="w-4 h-4 text-amber-700 shrink-0" />
              </button>
              <SpeakButton
                text={sc.workerLang === 'ta' ? sc.sampleDealHindi : `${sc.title}. ${sc.sampleDealNote}`}
                lang={sc.workerLang}
                ariaLabel={`Listen to ${sc.title} description`}
              />
            </div>
          ))}
        </div>
      </section>

      {/* Worker & Employer Language Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Worker Language */}
        <section className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.03)] space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-900 flex items-center justify-center shrink-0">
                <HardHat className="w-6 h-6" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-stone-900">
                  {copy.workerLabel}
                </h2>
                <input
                  type="text"
                  aria-label="Worker name"
                  value={workerName}
                  onChange={(e) => onChangeNames(e.target.value, employerName)}
                  placeholder="Worker name"
                  className="text-sm font-semibold text-stone-700 bg-stone-100 rounded-lg px-2.5 py-1 mt-0.5 w-36 focus:outline-2 focus:outline-amber-600"
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-amber-800">
                {LANGUAGES[workerLang].nativeName}
              </span>
              <SpeakButton
                text={LANGUAGES[workerLang].greeting}
                lang={workerLang}
                ariaLabel="Hear worker language greeting"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {LANGUAGE_LIST.map((lang) => {
              const selected = workerLang === lang.code;
              const isSpeaking = speakingCard === `worker-${lang.code}`;
              return (
                <div
                  key={lang.code}
                  className={`min-h-[64px] rounded-2xl border-2 flex items-center justify-between overflow-hidden transition-colors ${
                    selected
                      ? 'border-amber-600 bg-amber-50'
                      : 'border-stone-200 bg-white hover:border-stone-300'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onChangeWorkerLang(lang.code);
                      playGreeting('worker', lang.code);
                    }}
                    className="flex-1 min-h-[60px] px-4 py-2 text-left flex flex-col justify-center"
                  >
                    <span className="text-lg font-extrabold text-stone-900 leading-tight">
                      {lang.nativeName}
                    </span>
                    <span className="text-xs font-medium text-stone-500">
                      {lang.name}
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-label={`Hear ${lang.name} greeting for Worker`}
                    onClick={() => playGreeting('worker', lang.code)}
                    className={`min-w-[56px] min-h-[60px] flex items-center justify-center border-l transition-colors ${
                      isSpeaking
                        ? 'bg-amber-600 text-white border-amber-600'
                        : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                    }`}
                  >
                    <Volume2 className="w-6 h-6" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Employer Language */}
        <section className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.03)] space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-sky-100 text-sky-900 flex items-center justify-center shrink-0">
                <UserCheck className="w-6 h-6" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-stone-900">
                  {copy.employerLabel}
                </h2>
                <input
                  type="text"
                  aria-label="Employer name"
                  value={employerName}
                  onChange={(e) => onChangeNames(workerName, e.target.value)}
                  placeholder="Employer name"
                  className="text-sm font-semibold text-stone-700 bg-stone-100 rounded-lg px-2.5 py-1 mt-0.5 w-36 focus:outline-2 focus:outline-amber-600"
                />
              </div>
            </div>
            <span className="text-sm font-bold text-sky-900">
              {LANGUAGES[employerLang].nativeName}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {LANGUAGE_LIST.map((lang) => {
              const selected = employerLang === lang.code;
              const isSpeaking = speakingCard === `employer-${lang.code}`;
              return (
                <div
                  key={lang.code}
                  className={`min-h-[64px] rounded-2xl border-2 flex items-center justify-between overflow-hidden transition-colors ${
                    selected
                      ? 'border-stone-900 bg-stone-100'
                      : 'border-stone-200 bg-white hover:border-stone-300'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onChangeEmployerLang(lang.code);
                      playGreeting('employer', lang.code);
                    }}
                    className="flex-1 min-h-[60px] px-4 py-2 text-left flex flex-col justify-center"
                  >
                    <span className="text-lg font-extrabold text-stone-900 leading-tight">
                      {lang.nativeName}
                    </span>
                    <span className="text-xs font-medium text-stone-500">
                      {lang.name}
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-label={`Hear ${lang.name} greeting for Employer`}
                    onClick={() => playGreeting('employer', lang.code)}
                    className={`min-w-[56px] min-h-[60px] flex items-center justify-center border-l transition-colors ${
                      isSpeaking
                        ? 'bg-stone-900 text-white border-stone-900'
                        : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                    }`}
                  >
                    <Volume2 className="w-6 h-6" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Primary Next CTA */}
      <button
        type="button"
        disabled={hasRoleBlocker}
        onClick={onNext}
        className="w-full min-h-[60px] rounded-2xl bg-stone-900 hover:bg-stone-800 disabled:bg-stone-300 disabled:text-stone-500 text-white text-lg font-extrabold flex items-center justify-center gap-3 transition-colors"
      >
        <span>
          {hasRoleBlocker
            ? 'Enter distinct Worker & Employer names above first'
            : copy.startSpokenDeal}
        </span>
        <ArrowRight className="w-6 h-6" />
      </button>
    </div>
  );
}
