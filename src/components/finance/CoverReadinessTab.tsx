import { AlertTriangle, ShieldAlert, SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';
import { DEFAULT_SCHEME_CONSTANTS } from '../../data/fintechConstants';
import { LanguageCode, SchemeConstants } from '../../types';
import { formatRupees } from '../../utils/finance';
import { AnimatedCheckmark } from '../AnimatedCheckmark';
import { SpeakButton } from '../SpeakButton';

interface CoverReadinessTabProps {
  workerName: string;
  workerLang: LanguageCode;
  hasMarkedChecked: boolean;
  onMarkCoverChecked: () => void;
}

const COPY = {
  en: {
    heading: 'Cover & Bank Account Readiness',
    subtitle:
      'Check basic readiness for PMSBY (accident cover) and PMJJBY (life cover) based on age, bank account presence, and estimated balance.',
    ageLabel: 'Worker Age (years)',
    hasBankLabel: 'Does the worker have a bank account?',
    yesBank: 'Yes, has bank account',
    noBank: 'No bank account',
    balanceLabel: 'Estimated Bank Balance (₹)',
    cycleNote:
      'Enrolment typically runs June to May (annual cycle).',
    autoDebitWarn:
      'Both schemes require auto-debit consent from a bank account with enough balance on the debit date.',
    noAccountWarn:
      'Warning: No bank account recorded. Auto-debit for PMSBY/PMJJBY requires an active bank account.',
    lowBalanceWarn:
      'Warning: Estimated balance is below the annual premium needed on the auto-debit date.',
    disclaimer:
      'Information only. Not insurance advice. Zubaan does not sell insurance.',
  },
  ta: {
    heading: 'காப்பீடு & வங்கிக் கணக்கு தயார்நிலை',
    subtitle:
      'வயது, வங்கிக் கணக்கு மற்றும் மதிப்பிடப்பட்ட இருப்பின் அடிப்படையில் PMSBY மற்றும் PMJJBY தகவல் தயார்நிலையைப் பார்க்கவும்.',
    ageLabel: 'தொழிலாளர் வயது',
    hasBankLabel: 'தொழிலாளருக்கு வங்கிக் கணக்கு உள்ளதா?',
    yesBank: 'ஆம், வங்கிக் கணக்கு உள்ளது',
    noBank: 'வங்கிக் கணக்கு இல்லை',
    balanceLabel: 'மதிப்பிடப்பட்ட வங்கி இருப்பு (₹)',
    cycleNote: 'சேர்க்கை காலம் பொதுவாக ஜூன் முதல் மே வரை (June to May).',
    autoDebitWarn:
      'இரண்டு திட்டங்களுக்கும் வங்கிக் கணக்கிலிருந்து auto-debit சம்மதமும் போதுமான இருப்பும் தேவை.',
    noAccountWarn:
      'எச்சரிக்கை: வங்கிக் கணக்கு இல்லை. PMSBY / PMJJBY திட்டங்களுக்கு வங்கிக் கணக்கு அவசியம்.',
    lowBalanceWarn:
      'எச்சரிக்கை: மதிப்பிடப்பட்ட இருப்பு வருடாந்திர தொகையை விடக் குறைவாக உள்ளது.',
    disclaimer:
      'Information only. Not insurance advice. Zubaan does not sell insurance. (தகவலுக்கு மட்டுமே; காப்பீட்டு ஆலோசனை அல்ல.)',
  },
  hi: {
    heading: 'बीमा और बैंक खाता तैयारी जांच',
    subtitle:
      'उम्र, बैंक खाते और अनुमानित बैलेंस के आधार पर PMSBY और PMJJBY की बुनियादी जानकारी देखें।',
    ageLabel: 'मज़दूर की उम्र (वर्ष)',
    hasBankLabel: 'क्या मज़दूर के पास बैंक खाता है?',
    yesBank: 'हाँ, बैंक खाता है',
    noBank: 'बैंक खाता नहीं है',
    balanceLabel: 'अनुमानित बैंक बैलेंस (₹)',
    cycleNote: 'नामांकन आमतौर पर जून से मई (June to May) चलता है।',
    autoDebitWarn:
      'दोनों योजनाओं के लिए डेबिट तारीख पर पर्याप्त बैलेंस वाले बैंक खाते से auto-debit सहमति जरूरी है।',
    noAccountWarn:
      'चेतावनी: बैंक खाता नहीं है। PMSBY/PMJJBY के लिए सक्रिय बैंक खाता आवश्यक है।',
    lowBalanceWarn:
      'चेतावनी: अनुमानित बैलेंस वार्षिक प्रीमियम से कम है।',
    disclaimer:
      'Information only. Not insurance advice. Zubaan does not sell insurance. (केवल जानकारी के लिए; ज़ुबान बीमा नहीं बेचता।)',
  },
};

export function CoverReadinessTab({
  workerName,
  workerLang,
  hasMarkedChecked,
  onMarkCoverChecked,
}: CoverReadinessTabProps) {
  const C =
    workerLang === 'ta' ? COPY.ta : workerLang === 'hi' ? COPY.hi : COPY.en;

  const [age, setAge] = useState<number>(32);
  const [hasBankAccount, setHasBankAccount] = useState<boolean>(true);
  const [estimatedBalance, setEstimatedBalance] = useState<number>(500);
  const [constants, setConstants] = useState<SchemeConstants>(
    DEFAULT_SCHEME_CONSTANTS
  );
  const [showEditConstants, setShowEditConstants] = useState(false);

  const pmsbyAgeOk =
    age >= constants.pmsby.minAge && age <= constants.pmsby.maxAge;
  const pmsbyBalanceOk =
    hasBankAccount && estimatedBalance >= constants.pmsby.annualPremium;

  const pmjjbyAgeOk =
    age >= constants.pmjjby.minAge && age <= constants.pmjjby.maxAge;
  const pmjjbyBalanceOk =
    hasBankAccount && estimatedBalance >= constants.pmjjby.annualPremium;

  const belowAnyPremium =
    estimatedBalance < constants.pmsby.annualPremium ||
    estimatedBalance < constants.pmjjby.annualPremium;

  const spokenSummary =
    workerLang === 'ta'
      ? `${workerName} காப்பீடு தயார்நிலை. வயது ${age}. PMSBY ஆண்டு ₹${constants.pmsby.annualPremium}, PMJJBY ஆண்டு ₹${constants.pmjjby.annualPremium}. தகவலுக்கு மட்டுமே.`
      : workerLang === 'hi'
      ? `${workerName} बीमा तैयारी। उम्र ${age}। PMSBY ${constants.pmsby.annualPremium} रुपये प्रति वर्ष, PMJJBY ${constants.pmjjby.annualPremium} रुपये प्रति वर्ष। केवल जानकारी के लिए।`
      : `Cover readiness for ${workerName}, age ${age}. PMSBY is ${constants.pmsby.annualPremium} rupees a year for ages ${constants.pmsby.minAge} to ${constants.pmsby.maxAge}. PMJJBY is ${constants.pmjjby.annualPremium} rupees a year for ages ${constants.pmjjby.minAge} to ${constants.pmjjby.maxAge}. Information only.`;

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-stone-200 bg-white p-5 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="max-w-2xl space-y-1">
            <h2 className="text-xl font-extrabold text-stone-900">
              {C.heading}
            </h2>
            <p className="text-xs sm:text-sm text-stone-600">{C.subtitle}</p>
          </div>
          <SpeakButton
            text={spokenSummary}
            lang={workerLang}
            variant="primary"
            ariaLabel="Read cover readiness information aloud"
          />
        </div>

        {/* Worker Inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label
              htmlFor="cover-age"
              className="block text-xs font-bold text-stone-700 mb-1"
            >
              {C.ageLabel}
            </label>
            <input
              id="cover-age"
              type="number"
              min={1}
              max={100}
              value={age}
              onChange={(e) => {
                setAge(Number(e.target.value) || 0);
                onMarkCoverChecked();
              }}
              className="w-full min-h-[48px] rounded-xl border border-stone-300 px-3.5 text-base font-extrabold text-stone-900 tabular-nums"
            />
          </div>

          <div>
            <div className="text-xs font-bold text-stone-700 mb-1">
              {C.hasBankLabel}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setHasBankAccount(true);
                  onMarkCoverChecked();
                }}
                className={`min-h-[48px] px-2 rounded-xl border text-xs font-extrabold transition-colors ${
                  hasBankAccount
                    ? 'border-emerald-700 bg-emerald-700 text-white'
                    : 'border-stone-200 bg-[#FAF8F4] text-stone-800'
                }`}
              >
                {C.yesBank}
              </button>
              <button
                type="button"
                onClick={() => {
                  setHasBankAccount(false);
                  onMarkCoverChecked();
                }}
                className={`min-h-[48px] px-2 rounded-xl border text-xs font-extrabold transition-colors ${
                  !hasBankAccount
                    ? 'border-red-700 bg-red-700 text-white'
                    : 'border-stone-200 bg-[#FAF8F4] text-stone-800'
                }`}
              >
                {C.noBank}
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="cover-balance"
              className="block text-xs font-bold text-stone-700 mb-1"
            >
              {C.balanceLabel}
            </label>
            <input
              id="cover-balance"
              type="number"
              min={0}
              value={estimatedBalance}
              onChange={(e) => {
                setEstimatedBalance(Math.max(0, Number(e.target.value) || 0));
                onMarkCoverChecked();
              }}
              className="w-full min-h-[48px] rounded-xl border border-stone-300 px-3.5 text-base font-extrabold text-stone-900 tabular-nums"
            />
          </div>
        </div>

        {/* Auto-Debit & Balance / Account Warnings */}
        <div className="space-y-2">
          <div className="rounded-2xl border border-stone-200 bg-[#FAF8F4] px-4 py-3 text-xs font-semibold text-stone-800 flex items-start gap-2.5">
            <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <div>{C.autoDebitWarn}</div>
              <div className="text-stone-600 mt-0.5">{C.cycleNote}</div>
            </div>
          </div>

          {!hasBankAccount && (
            <div className="rounded-2xl border border-red-300 bg-red-50 px-4 py-3 text-xs font-extrabold text-red-900 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{C.noAccountWarn}</span>
            </div>
          )}

          {hasBankAccount && belowAnyPremium && (
            <div className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-extrabold text-amber-950 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-700" />
              <span>
                {C.lowBalanceWarn} (Estimated: {formatRupees(estimatedBalance)})
              </span>
            </div>
          )}
        </div>

        {/* PMSBY & PMJJBY Readout Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* PMSBY */}
          <div className="rounded-2xl border border-stone-200 bg-[#FAF8F4] p-4 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-sm font-extrabold text-stone-900">
                  {constants.pmsby.name}
                </div>
                <div className="text-xs text-stone-600">
                  {constants.pmsby.description}
                </div>
              </div>
              {pmsbyAgeOk && pmsbyBalanceOk && (
                <AnimatedCheckmark size={16} tone="emerald" />
              )}
            </div>

            <div className="text-xs space-y-1 text-stone-800 tabular-nums">
              <div>
                Annual premium: <strong>Rs {constants.pmsby.annualPremium} a year</strong>
              </div>
              <div>
                Eligible age range:{' '}
                <strong>
                  {constants.pmsby.minAge} to {constants.pmsby.maxAge} years
                </strong>{' '}
                ({pmsbyAgeOk ? 'Age matches' : 'Outside age band'})
              </div>
              <div>
                Balance readiness:{' '}
                <strong
                  className={
                    pmsbyBalanceOk ? 'text-emerald-800' : 'text-red-700'
                  }
                >
                  {pmsbyBalanceOk
                    ? 'Account & balance ready for auto-debit'
                    : !hasBankAccount
                    ? 'Needs bank account'
                    : `Needs at least ₹${constants.pmsby.annualPremium}`}
                </strong>
              </div>
            </div>
            <div className="text-[11px] font-semibold text-stone-500">
              {constants.checkedLabel}
            </div>
          </div>

          {/* PMJJBY */}
          <div className="rounded-2xl border border-stone-200 bg-[#FAF8F4] p-4 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-sm font-extrabold text-stone-900">
                  {constants.pmjjby.name}
                </div>
                <div className="text-xs text-stone-600">
                  {constants.pmjjby.description}
                </div>
              </div>
              {pmjjbyAgeOk && pmjjbyBalanceOk && (
                <AnimatedCheckmark size={16} tone="emerald" />
              )}
            </div>

            <div className="text-xs space-y-1 text-stone-800 tabular-nums">
              <div>
                Annual premium: <strong>Rs {constants.pmjjby.annualPremium} a year</strong>
              </div>
              <div>
                Eligible age range:{' '}
                <strong>
                  {constants.pmjjby.minAge} to {constants.pmjjby.maxAge} years
                </strong>{' '}
                ({pmjjbyAgeOk ? 'Age matches' : 'Outside age band'})
              </div>
              <div>
                Balance readiness:{' '}
                <strong
                  className={
                    pmjjbyBalanceOk ? 'text-emerald-800' : 'text-red-700'
                  }
                >
                  {pmjjbyBalanceOk
                    ? 'Account & balance ready for auto-debit'
                    : !hasBankAccount
                    ? 'Needs bank account'
                    : `Needs at least ₹${constants.pmjjby.annualPremium}`}
                </strong>
              </div>
            </div>
            <div className="text-[11px] font-semibold text-stone-500">
              {constants.checkedLabel}
            </div>
          </div>
        </div>

        {/* Editable Constants Panel */}
        <div className="border-t border-stone-200 pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowEditConstants((v) => !v)}
              className="min-h-[40px] px-3 rounded-xl border border-stone-200 bg-white text-xs font-bold text-stone-700 flex items-center gap-1.5"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>
                Edit scheme constants ({constants.checkedLabel})
              </span>
            </button>

            <button
              type="button"
              onClick={onMarkCoverChecked}
              className={`min-h-[40px] px-4 rounded-xl text-xs font-extrabold flex items-center gap-1.5 ${
                hasMarkedChecked
                  ? 'bg-emerald-700 text-white'
                  : 'bg-stone-900 text-white hover:bg-stone-800'
              }`}
            >
              {hasMarkedChecked && <AnimatedCheckmark size={14} tone="white" />}
              <span>
                {hasMarkedChecked
                  ? 'Readiness Checked for Room'
                  : 'Save Readiness Check'}
              </span>
            </button>
          </div>

          {showEditConstants && (
            <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-3 rounded-2xl border border-stone-200 bg-[#FAF8F4] p-4 text-xs">
              <div>
                <label className="block font-bold text-stone-600 mb-1">
                  PMSBY Premium (₹)
                </label>
                <input
                  type="number"
                  value={constants.pmsby.annualPremium}
                  onChange={(e) =>
                    setConstants((c) => ({
                      ...c,
                      pmsby: {
                        ...c.pmsby,
                        annualPremium: Number(e.target.value) || 0,
                      },
                    }))
                  }
                  className="w-full min-h-[40px] rounded-lg border border-stone-300 bg-white px-2.5 font-bold tabular-nums"
                />
              </div>
              <div>
                <label className="block font-bold text-stone-600 mb-1">
                  PMSBY Age Max
                </label>
                <input
                  type="number"
                  value={constants.pmsby.maxAge}
                  onChange={(e) =>
                    setConstants((c) => ({
                      ...c,
                      pmsby: {
                        ...c.pmsby,
                        maxAge: Number(e.target.value) || 70,
                      },
                    }))
                  }
                  className="w-full min-h-[40px] rounded-lg border border-stone-300 bg-white px-2.5 font-bold tabular-nums"
                />
              </div>
              <div>
                <label className="block font-bold text-stone-600 mb-1">
                  PMJJBY Premium (₹)
                </label>
                <input
                  type="number"
                  value={constants.pmjjby.annualPremium}
                  onChange={(e) =>
                    setConstants((c) => ({
                      ...c,
                      pmjjby: {
                        ...c.pmjjby,
                        annualPremium: Number(e.target.value) || 0,
                      },
                    }))
                  }
                  className="w-full min-h-[40px] rounded-lg border border-stone-300 bg-white px-2.5 font-bold tabular-nums"
                />
              </div>
              <div>
                <label className="block font-bold text-stone-600 mb-1">
                  PMJJBY Age Max
                </label>
                <input
                  type="number"
                  value={constants.pmjjby.maxAge}
                  onChange={(e) =>
                    setConstants((c) => ({
                      ...c,
                      pmjjby: {
                        ...c.pmjjby,
                        maxAge: Number(e.target.value) || 50,
                      },
                    }))
                  }
                  className="w-full min-h-[40px] rounded-lg border border-stone-300 bg-white px-2.5 font-bold tabular-nums"
                />
              </div>
              <div className="col-span-2">
                <label className="block font-bold text-stone-600 mb-1">
                  Reference Label
                </label>
                <input
                  type="text"
                  value={constants.checkedLabel}
                  onChange={(e) =>
                    setConstants((c) => ({ ...c, checkedLabel: e.target.value }))
                  }
                  className="w-full min-h-[40px] rounded-lg border border-stone-300 bg-white px-2.5 font-bold"
                />
              </div>
            </div>
          )}
        </div>

        <p className="rounded-2xl border border-stone-200 bg-[#FAF8F4] px-4 py-3 text-xs font-extrabold text-stone-800">
          {C.disclaimer}
        </p>
      </section>
    </div>
  );
}
