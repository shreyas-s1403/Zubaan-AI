import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileText,
  FileUp,
  Phone,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { useState } from 'react';
import { DEFAULT_SCHEME_CONSTANTS } from '../../data/fintechConstants';
import { LanguageCode, SchemeConstants } from '../../types';
import { formatRupees } from '../../utils/finance';
import {
  buildSchemeApplicationPdfBlob,
  triggerPdfDownload,
} from '../../utils/pdfExport';
import { AnimatedCheckmark } from '../AnimatedCheckmark';
import { SpeakButton } from '../SpeakButton';

interface CoverReadinessTabProps {
  agreementId?: string;
  workerName: string;
  workerLang: LanguageCode;
  hasMarkedChecked: boolean;
  onMarkCoverChecked: () => void;
  onOpenIvrSimulation?: () => void;
}

type SchemeSelection = 'pmsby' | 'pmjjby' | 'both';
type DeliveryChannel = 'office' | 'phone';

interface RequiredDocItem {
  id: string;
  schemes: SchemeSelection[];
  title: Record<'en' | 'ta' | 'hi', string>;
  hint: Record<'en' | 'ta' | 'hi', string>;
}

const REQUIRED_DOCS: RequiredDocItem[] = [
  {
    id: 'aadhaar_id',
    schemes: ['pmsby', 'pmjjby', 'both'],
    title: {
      en: 'Aadhaar Card / Government Photo ID',
      ta: 'ஆதார் அட்டை / அரசு அடையாள அட்டை',
      hi: 'आधार कार्ड / सरकारी पहचान पत्र',
    },
    hint: {
      en: 'For identity, age verification, and e-KYC at Bank or CSC',
      ta: 'அடையாளம் மற்றும் வயது சரிபார்ப்புக்கு (வங்கி / CSC)',
      hi: 'पहचान और उम्र सत्यापन के लिए (बैंक / CSC)',
    },
  },
  {
    id: 'bank_passbook',
    schemes: ['pmsby', 'pmjjby', 'both'],
    title: {
      en: 'Savings / Jan Dhan Bank Passbook Front Page',
      ta: 'வங்கி / ஜன் தன் கணக்கு பாஸ்புக் முதல் பக்கம்',
      hi: 'बचत / जन धन बैंक पासबुक का पहला पन्ना',
    },
    hint: {
      en: 'Required by bank for annual auto-debit (never share PIN or OTP)',
      ta: 'வருடாந்திர auto-debit க்காக (PIN அல்லது OTP பகிர வேண்டாம்)',
      hi: 'वार्षिक auto-debit के लिए (पिन या ओटीपी कभी न दें)',
    },
  },
  {
    id: 'nominee_id',
    schemes: ['pmsby', 'pmjjby', 'both'],
    title: {
      en: 'Nominee Details (Spouse / Parent / Child ID)',
      ta: 'வாரிசுதாரர் விவரம் (மனைவி / பெற்றோர் / பிள்ளை)',
      hi: 'नॉमिनी विवरण (जीवनसाथी / माता-पिता / संतान)',
    },
    hint: {
      en: 'Mandatory so claim money reaches family without court delay',
      ta: 'இழப்பீட்டுத் தொகை குடும்பத்திற்கு விரைவாகச் சேர அவசியம்',
      hi: 'क्लेम की राशि परिवार को आसानी से मिलने के लिए जरूरी',
    },
  },
  {
    id: 'zubaan_wage_proof',
    schemes: ['pmjjby', 'both'],
    title: {
      en: 'Age & Informal Work Proof (Zubaan SHA-256 Record)',
      ta: 'வயது & வேலை ஆதாரம் (ஜுபான் SHA-256 பதிவு)',
      hi: 'उम्र और कार्य प्रमाण (ज़ुबान SHA-256 रिकॉर्ड)',
    },
    hint: {
      en: 'Supports PMJJBY age 18–50 eligibility & CSC/Welfare Desk onboarding',
      ta: 'PMJJBY 18–50 வயது மற்றும் நல வாரியப் பதிவுக்கு உதவும்',
      hi: 'PMJJBY 18–50 उम्र और कल्याण केंद्र नामांकन में सहायक',
    },
  },
];

const COPY = {
  en: {
    heading: 'PM Insurance Scheme Mapping & Guided Application',
    subtitle:
      'Compare PMSBY (accident cover) and PMJJBY (life cover), check bank & balance readiness, attach required documents, and generate a draft application packet PDF for your Bank, CSC, or Labour Office.',
    ageLabel: 'Worker Age (years)',
    hasBankLabel: 'Does the worker have a bank account?',
    yesBank: 'Yes, has bank account',
    noBank: 'No bank account',
    balanceLabel: 'Estimated Bank Balance (₹)',
    cycleNote: 'Enrolment typically runs June to May (annual cycle).',
    autoDebitWarn:
      'Both schemes require auto-debit consent from a bank account with enough balance on the debit date.',
    noAccountWarn:
      'Warning: No bank account recorded. Auto-debit for PMSBY/PMJJBY requires an active bank account.',
    lowBalanceWarn:
      'Warning: Estimated balance is below the annual premium needed on the auto-debit date.',
    walkthroughHeading: 'Guided Walkthrough: Documents -> Draft Application PDF',
    walkthroughSub:
      'Select your scheme, attach or scan the required documents below, and export a pre-filled draft packet to hand in at your Bank Branch, Common Service Centre (CSC), or Welfare Office.',
    schemeSelectLabel: '1. Choose Scheme(s) to Map',
    channelLabel: '2. How will the worker submit / receive this packet?',
    channelOffice: 'Take Printed Draft PDF to Bank / CSC / Govt Welfare Office',
    channelPhone: 'Toll-Free IVR Phone Delivery (Press 3 on Keypad) + Office Backup',
    nomineeLabel: '3. Nominee Name & Relationship',
    docsLabel: '4. Scan / Attach Required Documents (Never share PINs or OTPs)',
    simulateDocsBtn: 'Simulate Scanned Demo Docs',
    generatePdfBtn: 'Generate Draft Application Packet (PDF)',
    ivrShortcutBtn: 'Try Toll-Free IVR "Press 3" Walkthrough',
    packetReadyMsg:
      'Draft application PDF downloaded! Take this packet with your original Aadhaar & Passbook to your Bank Branch, CSC, or Welfare Desk.',
    disclaimer:
      'Information only. Not insurance advice. Zubaan does not sell insurance or file official government applications. Confirm final enrolment and terms with your bank or welfare office.',
  },
  ta: {
    heading: 'பிரதம மந்திரி காப்பீட்டுத் திட்ட வரைபடம் & வழிகாட்டி',
    subtitle:
      'PMSBY (விபத்து காப்பீடு) மற்றும் PMJJBY (ஆயுள் காப்பீடு) தகுதி, வங்கி இருப்பு மற்றும் தேவையான ஆவணங்களைச் சரிபார்த்து வங்கி / CSC / அரசு நல அலுவலகத்திற்கான வரைவு PDF விண்ணப்பத்தை உருவாக்குங்கள்.',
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
    walkthroughHeading: 'படிப்படியான வழிகாட்டி: ஆவணங்கள் -> விண்ணப்ப வரைவு PDF',
    walkthroughSub:
      'திட்டத்தைத் தேர்ந்தெடுத்து, தேவையான ஆவணங்களைப் பதிவேற்றி, வங்கி / CSC / அரசு அலுவலகத்தில் கொடுக்கத் தயாரான வரைவு PDF பெறவும்.',
    schemeSelectLabel: '1. திட்டத்தைத் தேர்வு செய்க',
    channelLabel: '2. விண்ணப்பத்தை எவ்வாறு சமர்ப்பிக்க / பெற விரும்புகிறீர்கள்?',
    channelOffice: 'PDF நகலை வங்கி / CSC / அரசு நல அலுவலகத்தில் நேரடியாகக் கொடுக்க',
    channelPhone: 'கட்டணமில்லா IVR தொலைபேசியில் (Press 3) பெற + அலுவலக நகல்',
    nomineeLabel: '3. வாரிசுதாரர் பெயர் & உறவு',
    docsLabel: '4. தேவையான ஆவணங்களை ஸ்கேன் / இணைக்கவும் (PIN / OTP கேட்கப்படாது)',
    simulateDocsBtn: 'மாதிரி ஸ்கேன் ஆவணங்களை நிரப்பு',
    generatePdfBtn: 'அரசு மாதிரி வரைவு விண்ணப்ப PDF உருவாக்கு',
    ivrShortcutBtn: 'கட்டணமில்லா IVR "Press 3" வழிகாட்டியைப் பார்',
    packetReadyMsg:
      'வரைவு விண்ணப்ப PDF பதிவிறக்கப்பட்டது! அசல் ஆதார் & பாஸ்புக்குடன் வங்கி, CSC அல்லது நல அலுவலகத்தில் சமர்ப்பிக்கவும்.',
    disclaimer:
      'Information only. Not insurance advice. Zubaan does not sell insurance. (தகவல் மற்றும் வரைவுப் படிவத்திற்கு மட்டுமே; காப்பீட்டு ஆலோசனை அல்லது அதிகாரப்பூர்வ அரசு இணையதளம் அல்ல.)',
  },
  hi: {
    heading: 'पीएम बीमा योजना मैपिंग और गाइडेड आवेदन पैकेट',
    subtitle:
      'PMSBY (दुर्घटना बीमा) और PMJJBY (जीवन बीमा) की पात्रता, बैंक बैलेंस और जरूरी दस्तावेज़ जांचकर बैंक / CSC / सरकारी कल्याण कार्यालय के लिए ड्राफ्ट आवेदन PDF बनाएं।',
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
    walkthroughHeading: 'मज़दूर गाइड: दस्तावेज़ स्कैन -> ड्राफ्ट आवेदन PDF',
    walkthroughSub:
      'योजना चुनें, आवश्यक दस्तावेज़ संलग्न करें और बैंक शाखा / CSC / कल्याण कार्यालय में जमा करने के लिए तैयार ड्राफ्ट PDF डाउनलोड करें।',
    schemeSelectLabel: '1. योजना चुनें',
    channelLabel: '2. आवेदन जमा करने / पाने का तरीका चुनें',
    channelOffice: 'ड्राफ्ट PDF लेकर बैंक / CSC / सरकारी कल्याण कार्यालय जाएं',
    channelPhone: 'टोल-फ्री IVR (Press 3) से फ़ोन पर प्राप्त करें + कार्यालय बैकअप',
    nomineeLabel: '3. नॉमिनी का नाम और रिश्ता',
    docsLabel: '4. जरूरी दस्तावेज़ स्कैन / संलग्न करें (पिन या ओटीपी कभी न दें)',
    simulateDocsBtn: 'डेमो स्कैन दस्तावेज़ भरें',
    generatePdfBtn: 'बैंक / सरकारी प्रारूप ड्राफ्ट PDF बनाएं',
    ivrShortcutBtn: 'टोल-फ्री IVR "Press 3" डेमो चलाएं',
    packetReadyMsg:
      'ड्राफ्ट आवेदन PDF डाउनलोड हो गया! इसे मूल आधार और पासबुक के साथ बैंक, CSC या कल्याण केंद्र पर ले जाएं।',
    disclaimer:
      'Information only. Not insurance advice. Zubaan does not sell insurance. (केवल जानकारी और ड्राफ्ट सहायता के लिए; ज़ुबान बीमा नहीं बेचता।)',
  },
};

export function CoverReadinessTab({
  agreementId,
  workerName,
  workerLang,
  hasMarkedChecked,
  onMarkCoverChecked,
  onOpenIvrSimulation,
}: CoverReadinessTabProps) {
  const C =
    workerLang === 'ta' ? COPY.ta : workerLang === 'hi' ? COPY.hi : COPY.en;
  const langBucket: 'en' | 'ta' | 'hi' =
    workerLang === 'ta' ? 'ta' : workerLang === 'hi' ? 'hi' : 'en';

  const [age, setAge] = useState<number>(32);
  const [hasBankAccount, setHasBankAccount] = useState<boolean>(true);
  const [estimatedBalance, setEstimatedBalance] = useState<number>(500);
  const [constants, setConstants] = useState<SchemeConstants>(
    DEFAULT_SCHEME_CONSTANTS
  );
  const [showEditConstants, setShowEditConstants] = useState(false);

  // Scheme mapping & guided application state
  const [selectedScheme, setSelectedScheme] = useState<SchemeSelection>('both');
  const [submissionChannel, setSubmissionChannel] =
    useState<DeliveryChannel>('office');
  const [nomineeName, setNomineeName] = useState<string>('Lakshmi');
  const [nomineeRelation, setNomineeRelation] = useState<string>('Spouse');
  const [attachedDocs, setAttachedDocs] = useState<Record<string, string>>({});
  const [packetGenerated, setPacketGenerated] = useState(false);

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

  const filteredDocs = REQUIRED_DOCS.filter((d) =>
    d.schemes.includes(selectedScheme)
  );
  const attachedCount = filteredDocs.filter(
    (d) => Boolean(attachedDocs[d.id])
  ).length;

  const handleAttachDoc = (docId: string, file: File | undefined) => {
    if (!file) return;
    setAttachedDocs((prev) => ({ ...prev, [docId]: file.name }));
    onMarkCoverChecked();
  };

  const handleSimulateAllDocs = () => {
    setAttachedDocs({
      aadhaar_id: `${workerName.toLowerCase() || 'worker'}-aadhaar-scan.jpg`,
      bank_passbook: 'savings-passbook-front.jpg',
      nominee_id: `${nomineeName.toLowerCase() || 'nominee'}-id-scan.jpg`,
      zubaan_wage_proof: `${agreementId || 'ZBN-2026'}-sha256-record.pdf`,
    });
    onMarkCoverChecked();
  };

  const handleDownloadSchemePdf = () => {
    const blob = buildSchemeApplicationPdfBlob({
      workerName,
      age,
      hasBankAccount,
      estimatedBalance,
      selectedScheme,
      nomineeName,
      nomineeRelation,
      submissionChannel,
      documents: filteredDocs.map((d) => ({
        label: d.title.en,
        attachedFileName: attachedDocs[d.id] || null,
      })),
      agreementId,
    });
    const safeName = (workerName || 'worker')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');
    triggerPdfDownload(
      blob,
      `Zubaan-${selectedScheme.toUpperCase()}-Draft-Application-${safeName}.pdf`
    );
    setPacketGenerated(true);
    onMarkCoverChecked();
  };

  const spokenSummary =
    workerLang === 'ta'
      ? `${workerName} காப்பீடு வழிகாட்டி. PMSBY ஆண்டு ₹${constants.pmsby.annualPremium} விபத்து காப்பீடு, PMJJBY ஆண்டு ₹${constants.pmjjby.annualPremium} ஆயுள் காப்பீடு. ஆதார், வங்கி பாஸ்புக் மற்றும் வாரிசு பெயர் இணைத்து வங்கி அல்லது அரசு அலுவலக வரைவு PDF பெறலாம்.`
      : workerLang === 'hi'
      ? `${workerName} पीएम बीमा गाइड। PMSBY ${constants.pmsby.annualPremium} रुपये दुर्घटना बीमा और PMJJBY ${constants.pmjjby.annualPremium} रुपये जीवन बीमा। आधार, पासबुक और नॉमिनी जोड़कर ड्राफ्ट आवेदन PDF बनाएं।`
      : `PM insurance mapping for ${workerName}, age ${age}. PMSBY is ${constants.pmsby.annualPremium} rupees per year accident cover for ages ${constants.pmsby.minAge} to ${constants.pmsby.maxAge}. PMJJBY is ${constants.pmjjby.annualPremium} rupees per year life cover for ages ${constants.pmjjby.minAge} to ${constants.pmjjby.maxAge}. Attach Aadhaar, Bank Passbook, and Nominee details to export a draft application PDF.`;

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
          <div className="flex flex-wrap items-center gap-2">
            {onOpenIvrSimulation && (
              <button
                type="button"
                onClick={onOpenIvrSimulation}
                className="min-h-[44px] px-3.5 rounded-xl border border-amber-400 bg-amber-50 hover:bg-amber-100 text-amber-950 text-xs font-extrabold flex items-center gap-1.5"
              >
                <Phone className="w-4 h-4" />
                <span>{C.ivrShortcutBtn}</span>
              </button>
            )}
            <SpeakButton
              text={spokenSummary}
              lang={workerLang}
              variant="primary"
              ariaLabel="Read cover readiness information aloud"
            />
          </div>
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

        {/* PMSBY & PMJJBY Scheme Mapping Readout Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* PMSBY */}
          <div className="rounded-2xl border border-stone-200 bg-[#FAF8F4] p-4 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-sm font-extrabold text-stone-900">
                  {constants.pmsby.name}
                </div>
                <div className="text-xs text-stone-600">
                  {constants.pmsby.description} · Up to ₹2,00,000 cover
                </div>
              </div>
              {pmsbyAgeOk && pmsbyBalanceOk && (
                <AnimatedCheckmark size={16} tone="emerald" />
              )}
            </div>

            <div className="text-xs space-y-1 text-stone-800 tabular-nums">
              <div>
                Annual premium:{' '}
                <strong>Rs {constants.pmsby.annualPremium} a year</strong>
              </div>
              <div>
                Eligible age range:{' '}
                <strong>
                  {constants.pmsby.minAge} to {constants.pmsby.maxAge} years
                </strong>{' '}
                ({pmsbyAgeOk ? 'Age matches' : 'Outside age band'})
              </div>
              <div>
                Required docs:{' '}
                <strong>Aadhaar/ID, Bank Passbook, Nominee Name</strong>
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
                  {constants.pmjjby.description} · ₹2,00,000 life cover
                </div>
              </div>
              {pmjjbyAgeOk && pmjjbyBalanceOk && (
                <AnimatedCheckmark size={16} tone="emerald" />
              )}
            </div>

            <div className="text-xs space-y-1 text-stone-800 tabular-nums">
              <div>
                Annual premium:{' '}
                <strong>Rs {constants.pmjjby.annualPremium} a year</strong>
              </div>
              <div>
                Eligible age range:{' '}
                <strong>
                  {constants.pmjjby.minAge} to {constants.pmjjby.maxAge} years
                </strong>{' '}
                ({pmjjbyAgeOk ? 'Age matches' : 'Outside age band'})
              </div>
              <div>
                Required docs:{' '}
                <strong>Aadhaar/ID, Bank Passbook, Nominee, Age/Work Proof</strong>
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

        {/* Guided Application Walkthrough & Document Scan -> Draft PDF */}
        <div className="border-t border-stone-200 pt-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-extrabold text-stone-900">
                {C.walkthroughHeading}
              </h3>
              <p className="text-xs text-stone-600 mt-0.5">
                {C.walkthroughSub}
              </p>
            </div>
            <button
              type="button"
              onClick={handleSimulateAllDocs}
              className="min-h-[40px] px-3.5 rounded-xl border border-amber-400 bg-amber-50 hover:bg-amber-100 text-amber-950 text-xs font-extrabold flex items-center gap-1.5 shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{C.simulateDocsBtn}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Step 1: Scheme Selection */}
            <div className="space-y-2">
              <div className="text-xs font-bold text-stone-700">
                {C.schemeSelectLabel}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'pmsby', label: 'PMSBY (₹20/yr)' },
                    { id: 'pmjjby', label: 'PMJJBY (₹436/yr)' },
                    { id: 'both', label: 'Both Schemes' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSelectedScheme(opt.id)}
                    className={`min-h-[44px] px-2.5 rounded-xl border text-xs font-extrabold transition-colors ${
                      selectedScheme === opt.id
                        ? 'border-stone-900 bg-stone-900 text-white'
                        : 'border-stone-200 bg-[#FAF8F4] text-stone-800 hover:border-stone-400'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Step 2: Submission / Delivery Channel */}
            <div className="space-y-2">
              <div className="text-xs font-bold text-stone-700">
                {C.channelLabel}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSubmissionChannel('office')}
                  className={`min-h-[44px] px-3 py-2 rounded-xl border text-left text-xs font-bold transition-colors ${
                    submissionChannel === 'office'
                      ? 'border-emerald-700 bg-emerald-50 text-emerald-950'
                      : 'border-stone-200 bg-[#FAF8F4] text-stone-800'
                  }`}
                >
                  {C.channelOffice}
                </button>
                <button
                  type="button"
                  onClick={() => setSubmissionChannel('phone')}
                  className={`min-h-[44px] px-3 py-2 rounded-xl border text-left text-xs font-bold transition-colors ${
                    submissionChannel === 'phone'
                      ? 'border-emerald-700 bg-emerald-50 text-emerald-950'
                      : 'border-stone-200 bg-[#FAF8F4] text-stone-800'
                  }`}
                >
                  {C.channelPhone}
                </button>
              </div>
            </div>
          </div>

          {/* Step 3: Nominee Details */}
          <div className="space-y-1.5">
            <div className="text-xs font-bold text-stone-700">
              {C.nomineeLabel}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                aria-label="Nominee Name"
                value={nomineeName}
                onChange={(e) => setNomineeName(e.target.value)}
                placeholder="Nominee Full Name"
                className="min-h-[46px] rounded-xl border border-stone-300 px-3.5 text-sm font-bold text-stone-900"
              />
              <input
                type="text"
                aria-label="Nominee Relationship"
                value={nomineeRelation}
                onChange={(e) => setNomineeRelation(e.target.value)}
                placeholder="Relationship (e.g. Spouse, Mother)"
                className="min-h-[46px] rounded-xl border border-stone-300 px-3.5 text-sm font-bold text-stone-900"
              />
            </div>
          </div>

          {/* Step 4: Document Scan / Upload Checklist */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-stone-700">
                {C.docsLabel}
              </span>
              <span className="text-xs font-extrabold tabular-nums text-emerald-800">
                {attachedCount} / {filteredDocs.length} attached
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filteredDocs.map((doc) => {
                const fileName = attachedDocs[doc.id];
                return (
                  <div
                    key={doc.id}
                    className={`rounded-2xl border p-3.5 flex items-center justify-between gap-3 transition-colors ${
                      fileName
                        ? 'border-emerald-300 bg-emerald-50/50'
                        : 'border-stone-200 bg-[#FAF8F4]'
                    }`}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-1.5 text-xs font-extrabold text-stone-900">
                        {fileName ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                        ) : (
                          <FileText className="w-4 h-4 text-stone-500 shrink-0" />
                        )}
                        <span className="truncate">{doc.title[langBucket]}</span>
                      </div>
                      <div className="text-[11px] text-stone-600 line-clamp-1">
                        {fileName ? `Attached: ${fileName}` : doc.hint[langBucket]}
                      </div>
                    </div>

                    <label className="min-h-[40px] px-3 rounded-xl border border-stone-300 bg-white hover:border-amber-600 text-xs font-extrabold text-stone-900 flex items-center gap-1.5 cursor-pointer shrink-0">
                      <FileUp className="w-3.5 h-3.5 text-amber-800" />
                      <span>{fileName ? 'Replace' : 'Scan'}</span>
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        onChange={(e) =>
                          handleAttachDoc(doc.id, e.target.files?.[0])
                        }
                        className="sr-only"
                      />
                    </label>
                  </div>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={handleDownloadSchemePdf}
            className="w-full min-h-[54px] rounded-2xl bg-stone-900 hover:bg-stone-800 text-white font-extrabold text-sm flex items-center justify-center gap-2.5 transition-colors px-4"
          >
            <Download className="w-5 h-5" />
            <span>{C.generatePdfBtn}</span>
          </button>

          {packetGenerated && (
            <div className="rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 flex items-center justify-between gap-3 text-xs font-bold text-emerald-950">
              <div className="flex items-center gap-2">
                <AnimatedCheckmark size={16} tone="emerald" />
                <span>{C.packetReadyMsg}</span>
              </div>
              <SpeakButton
                text={C.packetReadyMsg}
                lang={workerLang}
                ariaLabel="Read packet download confirmation aloud"
              />
            </div>
          )}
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
              <span>Edit scheme constants ({constants.checkedLabel})</span>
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
