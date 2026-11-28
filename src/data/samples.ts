import { LanguageCode, LanguageOption, SampleScenario } from '../types';

export const LANGUAGES: Record<LanguageCode, LanguageOption> = {
  hi: {
    code: 'hi',
    name: 'Hindi',
    nativeName: 'हिन्दी',
    bcp47: 'hi-IN',
    greeting: 'नमस्ते। ज़ुबान आपकी बात याद रखेगा।',
    haanWord: 'Haan',
    nahiWord: 'Nahi',
    haanAliases: ['haan', 'han', 'ha', 'yes', 'ok', 'theek', 'thik', 'sahi', 'हाँ', 'हां'],
    nahiAliases: ['nahi', 'nahin', 'na', 'no', 'galat', 'नहीं', 'ना'],
  },
  ta: {
    code: 'ta',
    name: 'Tamil',
    nativeName: 'தமிழ்',
    bcp47: 'ta-IN',
    greeting: 'வணக்கம். ஜுபான் உங்கள் ஒப்பந்தத்தை பதிவு செய்யும்.',
    haanWord: 'Aamaam',
    nahiWord: 'Illai',
    haanAliases: ['aama', 'aamaam', 'ama', 'haan', 'yes', 'sari', 'ஆமாம்', 'ஆம்'],
    nahiAliases: ['illai', 'illa', 'nahi', 'no', 'vendam', 'இல்லை'],
  },
  te: {
    code: 'te',
    name: 'Telugu',
    nativeName: 'తెలుగు',
    bcp47: 'te-IN',
    greeting: 'నమస్కారం. జుబాన్ మీ మాటను భద్రపరుస్తుంది.',
    haanWord: 'Avunu',
    nahiWord: 'Kaadu',
    haanAliases: ['avunu', 'avnu', 'haan', 'yes', 'sare', 'అవును'],
    nahiAliases: ['kaadu', 'ledu', 'nahi', 'no', 'కాదు', 'లేదు'],
  },
  bn: {
    code: 'bn',
    name: 'Bengali',
    nativeName: 'বাংলা',
    bcp47: 'bn-IN',
    greeting: 'নমস্কার. জুবান আপনার কথা হিসাব রাখবে.',
    haanWord: 'Hyan',
    nahiWord: 'Na',
    haanAliases: ['hyan', 'ha', 'haan', 'yes', 'thik', 'হ্যাঁ'],
    nahiAliases: ['na', 'nahi', 'no', 'না'],
  },
  en: {
    code: 'en',
    name: 'English',
    nativeName: 'English',
    bcp47: 'en-IN',
    greeting: 'Hello. Zubaan will record your spoken agreement clearly.',
    haanWord: 'Yes (Haan)',
    nahiWord: 'No (Nahi)',
    haanAliases: ['yes', 'haan', 'yeah', 'yep', 'agree', 'ok', 'confirm'],
    nahiAliases: ['no', 'nahi', 'nope', 'disagree', 'cancel'],
  },
};

export const LANGUAGE_LIST: LanguageOption[] = [
  LANGUAGES.hi,
  LANGUAGES.ta,
  LANGUAGES.te,
  LANGUAGES.bn,
  LANGUAGES.en,
];

export const SAMPLE_HINDI_DEAL =
  'Kal se das din, chhe sau roz, do hazaar advance, har Shanivar paisa.';

export const SAMPLE_SCENARIOS: SampleScenario[] = [
  {
    id: 'naka-construction',
    title: 'Labour Naka Masonry',
    subtitle: 'Hindi worker · Tamil contractor',
    workerName: 'Ramesh',
    employerName: 'Murugan',
    workerLang: 'hi',
    employerLang: 'ta',
    sampleDealHindi: SAMPLE_HINDI_DEAL,
    sampleDealNote: 'Construction site near Silk Board Naka, 10 days masonry at ₹600/day.',
    defaultTerms: {
      workType: 'Masonry / Brick work',
      place: 'Silk Board Naka',
      dailyRate: 600,
      days: 10,
      advance: 2000,
      payday: 'Every Saturday',
      totalExpectedPay: 6000,
    },
    initialCheckIns: [
      { id: 'c1', type: 'work', dateLabel: 'Day 1', prompt: 'Did Ramesh work on Day 1?', confirmed: true },
      { id: 'c2', type: 'work', dateLabel: 'Day 2', prompt: 'Did Ramesh work on Day 2?', confirmed: true },
      { id: 'c3', type: 'work', dateLabel: 'Day 3', prompt: 'Did Ramesh work on Day 3?', confirmed: true },
      { id: 'c4', type: 'work', dateLabel: 'Day 4', prompt: 'Did Ramesh work on Day 4?', confirmed: true },
      { id: 'c5', type: 'work', dateLabel: 'Day 5', prompt: 'Did Ramesh work on Day 5?', confirmed: true },
      { id: 'c6', type: 'work', dateLabel: 'Day 6', prompt: 'Did Ramesh work on Day 6?', confirmed: true },
      { id: 'c7', type: 'payment', dateLabel: 'Advance', prompt: 'Was ₹2,000 advance paid?', confirmed: true, amount: 2000 },
    ],
  },
  {
    id: 'domestic-monthly',
    title: 'Domestic Helper',
    subtitle: 'Bengali worker · English employer',
    workerName: 'Sunita',
    employerName: 'Meera',
    workerLang: 'bn',
    employerLang: 'en',
    sampleDealHindi: 'Tees din ghar ka kaam, chaar sau roz, teen hazaar advance, har mahine ki pehli tareekh paisa.',
    sampleDealNote: 'Cooking and cleaning in Indiranagar, 30 days at ₹400/day, ₹3,000 advance.',
    defaultTerms: {
      workType: 'Cooking & Cleaning',
      place: 'Indiranagar',
      dailyRate: 400,
      days: 30,
      advance: 3000,
      payday: '1st of every month',
      totalExpectedPay: 12000,
    },
    initialCheckIns: [
      { id: 'd1', type: 'work', dateLabel: 'Week 1', prompt: 'Did Sunita work all 6 days in Week 1?', confirmed: true },
      { id: 'd2', type: 'work', dateLabel: 'Week 2', prompt: 'Did Sunita work all 6 days in Week 2?', confirmed: true },
      { id: 'd3', type: 'payment', dateLabel: 'Advance', prompt: 'Was ₹3,000 advance paid?', confirmed: true, amount: 3000 },
    ],
  },
];

export interface TermQuestionMap {
  workType: string;
  place: string;
  dailyRate: string;
  days: string;
  advance: string;
  payday: string;
}

export const MISSING_QUESTIONS: Record<LanguageCode, TermQuestionMap> = {
  hi: {
    workType: 'काम क्या करना है?',
    place: 'काम किस जगह पर है?',
    dailyRate: 'एक दिन का कितना पैसा है?',
    days: 'कितने दिन का काम है?',
    advance: 'एडवांस कितना मिलेगा?',
    payday: 'पैसा किस दिन मिलेगा?',
  },
  ta: {
    workType: 'என்ன வேலை செய்ய வேண்டும்?',
    place: 'வேலை எந்த இடத்தில்?',
    dailyRate: 'ஒரு நாள் சம்பளம் எவ்வளவு?',
    days: 'எத்தனை நாள் வேலை?',
    advance: 'முன்பணம் எவ்வளவு?',
    payday: 'பணம் எந்த நாள் கிடைக்கும்?',
  },
  te: {
    workType: 'ఏం పని చేయాలి?',
    place: 'పని ఎక్కడ ఉంది?',
    dailyRate: 'రోజుకు ఎంత డబ్బు?',
    days: 'ఎన్ని రోజులు పని?',
    advance: 'అడ్వాన్స్ ఎంత ఇస్తారు?',
    payday: 'డబ్బు ఎప్పుడు ఇస్తారు?',
  },
  bn: {
    workType: 'কী কাজ করতে হবে?',
    place: 'কাজ কোথায় হবে?',
    dailyRate: 'এক দিনের মজুরি কত?',
    days: 'কত দিনের কাজ?',
    advance: 'অ্যাডভান্স কত দেবে?',
    payday: 'টাকা কোন দিন দেবে?',
  },
  en: {
    workType: 'What type of work is this?',
    place: 'Where is the workplace?',
    dailyRate: 'What is the daily pay rate?',
    days: 'How many days of work?',
    advance: 'How much advance is paid?',
    payday: 'Which day will payment happen?',
  },
};

export const VOID_EXPLANATIONS: Record<LanguageCode, string> = {
  hi: 'एक व्यक्ति ने हाँ नहीं कहा, इसलिए यह समझौता रद्द किया गया है।',
  ta: 'ஒருவர் சம்மதம் தரவில்லை, அதனால் இந்த ஒப்பந்தம் ரத்து செய்யப்பட்டது.',
  te: 'ఒకరు అవును అని చెప్పలేదు, అందుకే ఈ ఒప్పందం రద్దు చేయబడింది.',
  bn: 'একজন রাজি হননি, তাই এই চুক্তি বাতিল করা হয়েছে।',
  en: 'One person did not agree, so this record is marked Void and not sealed.',
};

export function buildReadBackScript(
  lang: LanguageCode,
  terms: {
    workType: string;
    place: string;
    dailyRate: number | null;
    days: number | null;
    advance: number | null;
    payday: string;
    timings?: string;
    totalExpectedPay: number | null;
  }
): string {
  const work = terms.workType || 'Work';
  const place = terms.place || 'workplace';
  const rate = terms.dailyRate ?? 0;
  const days = terms.days ?? 0;
  const adv = terms.advance ?? 0;
  const payday = terms.payday || 'agreed payday';
  const timingsNote = terms.timings ? ` (${terms.timings})` : '';
  const total = terms.totalExpectedPay ?? rate * days;

  switch (lang) {
    case 'hi':
      return `${work}, जगह ${place}${timingsNote}। ${days} दिन का काम, ${rate} रुपये रोज़, कुल ${total} रुपये। ${adv} रुपये एडवांस, और पैसा ${payday}। क्या आप सहमत हैं? हाँ या नहीं बोलें।`;
    case 'ta':
      return `${place} இடத்தில் ${work}${timingsNote}. ${days} நாள் வேலை, நாள் ஒன்றுக்கு ${rate} ரூபாய், மொத்தம் ${total} ரூபாய். முன்பணம் ${adv} ரூபாய், சம்பளம் ${payday}. நீங்கள் சம்மதிக்கிறீர்களா? ஆமாம் அல்லது இல்லை சொல்லுங்கள்.`;
    case 'te':
      return `${place} లో ${work}${timingsNote}. ${days} రోజులు పని, రోజుకు ${rate} రూపాయలు, మొత్తం ${total} రూపాయలు. అడ్వాన్స్ ${adv} రూపాయలు, డబ్బు ${payday}. మీరు ఒప్పుకుంటున్నారా? అవును లేదా కాదు చెప్పండి.`;
    case 'bn':
      return `${place} এ ${work}${timingsNote}। ${days} দিনের কাজ, দিনে ${rate} টাকা, মোট ${total} টাকা। অ্যাডভান্স ${adv} টাকা, টাকা ${payday}। আপনি কি রাজি? হ্যাঁ বা না বলুন।`;
    case 'en':
    default:
      return `${work} at ${place}${timingsNote}. ${days} days at ${rate} rupees per day, total ${total} rupees. ${adv} rupees advance, paid ${payday}. Do you agree? Say Yes or No.`;
  }
}

export const STEP_VOICE_GUIDES: Record<
  LanguageCode,
  Record<
    | 'language'
    | 'deal'
    | 'terms'
    | 'readback'
    | 'verify'
    | 'seal'
    | 'checkin'
    | 'dispute'
    | 'helper'
    | 'keypad',
    string
  >
> = {
  hi: {
    language: 'पहले अपनी भाषा चुनें। वर्कर और मालिक अपनी भाषा पर टैप करें।',
    deal: 'अपना काम और पैसा बोलने के लिए बड़ा माइक बटन दबाएं, या सैंपल डील चुनें।',
    terms: 'किसी भी आइकन पर टैप करके उसकी जानकारी सुनें या बदलें।',
    readback: 'अपनी भाषा में समझौता सुनें और हाँ या नहीं दबाएं।',
    verify: 'स्क्रीन पर दिख रहा 4 नंबर का कोड ज़ोर से बोलें।',
    seal: 'यह आपके समझौते का पक्का सबूत कार्ड है। सुनने के लिए स्पीकर दबाएं।',
    checkin: 'आज काम हुआ या पैसा मिला? हाँ या नहीं पर टैप करें।',
    dispute: 'अगर पैसा नहीं मिला तो लाल बटन दबाएं।',
    helper: 'यह मदद डेस्क है। यहाँ नोट और शिकायत पत्र सुन सकते हैं।',
    keypad: 'बटन फोन पर 1 दबाकर हाँ और 2 दबाकर नहीं बोलें।',
  },
  ta: {
    language: 'முதலில் உங்கள் மொழியைத் தேர்வு செய்யுங்கள். ஸ்பீக்கர் பட்டனை அழுத்துங்கள்.',
    deal: 'உங்கள் வேலை மற்றும் சம்பளம் பேச மைக் பட்டனை அழுத்துங்கள்.',
    terms: 'ஒரு ஐகானைத் தொட்டு அதைக் கேட்கலாம் அல்லது மாற்றலாம்.',
    readback: 'உங்கள் மொழியில் ஒப்பந்தத்தைக் கேட்டு ஆமாம் அல்லது இல்லை அழுத்துங்கள்.',
    verify: 'திரையில் உள்ள 4 இலக்க எண்ணை சத்தமாகச் சொல்லுங்கள்.',
    seal: 'இது உங்கள் ஒப்பந்த ஆதார அட்டை. கேட்க ஸ்பீக்கரை அழுத்துங்கள்.',
    checkin: 'இன்று வேலை நடந்ததா, பணம் கிடைத்ததா? ஆமாம் அல்லது இல்லை அழுத்துங்கள்.',
    dispute: 'பணம் கிடைக்கவில்லை என்றால் சிவப்பு பட்டனை அழுத்துங்கள்.',
    helper: 'இது உதவி மையம். புகார் கடிதத்தை இங்கே கேட்கலாம்.',
    keypad: 'கீபேட் போனில் 1 அழுத்தினால் ஆமாம், 2 அழுத்தினால் இல்லை.',
  },
  te: {
    language: 'ముందుగా మీ భాషను ఎంచుకోండి. స్పీకర్ బటన్ నొక్కండి.',
    deal: 'మీ పని మరియు డబ్బు గురించి మాట్లాడటానికి మైక్ బటన్ నొక్కండి.',
    terms: 'ఏదైనా ఐకాన్ నొక్కి వివరాలు వినండి లేదా మార్చండి.',
    readback: 'మీ భాషలో ఒప్పందం విని అవును లేదా కాదు నొక్కండి.',
    verify: 'స్క్రీన్ మీద ఉన్న 4 అంకెల కోడ్ గట్టిగా చెప్పండి.',
    seal: 'ఇది మీ ఒప్పందం యొక్క సాక్ష్యం కార్డు. వినడానికి స్పీకర్ నొక్కండి.',
    checkin: 'ఈ రోజు పని జరిగిందా, డబ్బు వచ్చిందా? అవును లేదా కాదు నొక్కండి.',
    dispute: 'డబ్బు రాకపోతే ఎరుపు బటన్ నొక్కండి.',
    helper: 'ఇది సహాయ కేంద్రం. ఇక్కడ కంప్లైంట్ లెటర్ వినవచ్చు.',
    keypad: 'కీప్యాడ్ ఫోన్ లో 1 నొక్కితే అవును, 2 నొక్కితే కాదు.',
  },
  bn: {
    language: 'প্রথমে আপনার ভাষা বেছে নিন। স্পিকার বোতামে চাপ দিন।',
    deal: 'কাজ আর টাকার কথা বলতে বড় মাইক বোতামে চাপ দিন।',
    terms: 'যেকোনো আইকনে চাপ দিয়ে শুনুন বা বদলান।',
    readback: 'আপনার ভাষায় চুক্তি শুনে হ্যাঁ বা না-তে চাপ দিন।',
    verify: 'স্ক্রিনের ৪ সংখ্যার কোড জোরে বলুন।',
    seal: 'এটা আপনার চুক্তির প্রমাণ কার্ড। শুনতে স্পিকারে চাপ দিন।',
    checkin: 'আজ কাজ হয়েছে কি বা টাকা পেয়েছেন কি? হ্যাঁ বা না-তে চাপ দিন।',
    dispute: 'টাকা না পেলে লাল বোতামে চাপ দিন।',
    helper: 'এটা সাহায্য ডেস্ক। এখানে অভিযোগ চিঠি শুনতে পারবেন।',
    keypad: 'কিপ্যাড ফোনে ১ চাপলে হ্যাঁ, ২ চাপলে না।',
  },
  en: {
    language: 'First choose your language. Tap any speaker icon to listen.',
    deal: 'Tap a big microphone button to speak the deal, or use the sample deal.',
    terms: 'Tap any speaker icon to hear each field read aloud.',
    readback: 'Listen to the terms in your language and tap Haan or Nahi.',
    verify: 'Speak the 4-digit code shown on screen aloud.',
    seal: 'This is your sealed evidence card. Tap any speaker to listen.',
    checkin: 'Listen to the daily or weekly question and tap Haan or Nahi.',
    dispute: 'If you were not paid, press the red button to replay your terms.',
    helper: 'Helper desk. Tap speaker buttons to hear case notes or the complaint letter.',
    keypad: 'Button phone simulator. Press 1 for Haan, 2 for Nahi, 9 to repeat.',
  },
};

export function buildTermSpokenText(
  lang: LanguageCode,
  field: string,
  value: string
): string {
  const labelsByLang: Record<LanguageCode, Record<string, string>> = {
    hi: {
      workType: 'काम',
      place: 'जगह',
      dailyRate: 'रोज़ का पैसा',
      days: 'कुल दिन',
      advance: 'एडवांस',
      payday: 'पैसा मिलने का दिन',
      timings: 'काम का समय',
      totalExpectedPay: 'कुल मिलने वाला पैसा',
    },
    ta: {
      workType: 'வேலை',
      place: 'இடம்',
      dailyRate: 'தினசரி சம்பளம்',
      days: 'மொத்த நாட்கள்',
      advance: 'முன்பணம்',
      payday: 'சம்பள நாள்',
      timings: 'வேலை நேரம்',
      totalExpectedPay: 'மொத்த சம்பளம்',
    },
    te: {
      workType: 'పని',
      place: 'స్థలం',
      dailyRate: 'రోజువారీ డబ్బు',
      days: 'మొత్తం రోజులు',
      advance: 'అడ్వాన్స్',
      payday: 'డబ్బు ఇచ్చే రోజు',
      timings: 'పని సమయం',
      totalExpectedPay: 'మొత్తం డబ్బు',
    },
    bn: {
      workType: 'কাজ',
      place: 'জায়গা',
      dailyRate: 'দৈনিক মজুরি',
      days: 'মোট দিন',
      advance: 'অ্যাডভান্স',
      payday: 'টাকা দেওয়ার দিন',
      timings: 'কাজের সময়',
      totalExpectedPay: 'মোট প্রাপ্য টাকা',
    },
    en: {
      workType: 'Work type',
      place: 'Place',
      dailyRate: 'Daily pay',
      days: 'Days',
      advance: 'Advance',
      payday: 'Payday',
      timings: 'Timings',
      totalExpectedPay: 'Total expected pay',
    },
  };
  const label = labelsByLang[lang]?.[field] || field;
  return `${label}: ${value}`;
}

export interface WalkthroughSlide {
  id: string;
  targetStep: 'deal' | 'readback' | 'seal' | 'checkin' | 'dispute';
  title: Record<LanguageCode, string>;
  summary: Record<LanguageCode, string>;
  spoken: Record<LanguageCode, string>;
}

export const WALKTHROUGH_UI: Record<
  LanguageCode,
  {
    heading: string;
    subtitle: string;
    startTour: string;
    playAll: string;
    stopTour: string;
    next: string;
    prev: string;
    openFeature: string;
    beginApp: string;
  }
> = {
  hi: {
    heading: 'Zubaan Kaise Kaam Karta Hai',
    subtitle: 'Apni bhasha chunein aur aawaz mein poori jaankari sunein.',
    startTour: 'Aawaz Guide Shuru Karein',
    playAll: 'Sab Ek Saath Sunein',
    stopTour: 'Rokein',
    next: 'Aage',
    prev: 'Peeche',
    openFeature: 'Yeh Dekhein',
    beginApp: 'Samjhauta Shuru Karein',
  },
  ta: {
    heading: 'Zubaan Eppadi Velai Seiyum',
    subtitle: 'Ungal mozhiyai thervu seithu kural vazhiyaga kelungal.',
    startTour: 'Kural Vazhikatti Thodangu',
    playAll: 'Muzhuvathum Kelungal',
    stopTour: 'Niruththu',
    next: 'Aduththu',
    prev: 'Pinnaal',
    openFeature: 'Ithai Paarkka',
    beginApp: 'Oppantham Thodangu',
  },
  te: {
    heading: 'Zubaan Ela Pani Chestundi',
    subtitle: 'Mee bhashanu ennukoni voice guide dwara telusukondi.',
    startTour: 'Voice Guide Modalu Pettandi',
    playAll: 'Anni Okatesari Vinandi',
    stopTour: 'Apandi',
    next: 'Munduku',
    prev: 'Venakki',
    openFeature: 'Idi Choodandi',
    beginApp: 'Oppandam Modalu Pettandi',
  },
  bn: {
    heading: 'Zubaan Kibhabe Kaaj Kore',
    subtitle: 'Aapnar bhasha bechhe niye kothar madhyome shob bujhe nin.',
    startTour: 'Voice Guide Shuru Korun',
    playAll: 'Shob Eksathe Shunun',
    stopTour: 'Thaman',
    next: 'Porer Dhap',
    prev: 'Aager Dhap',
    openFeature: 'Eta Dekhun',
    beginApp: 'Chukti Shuru Korun',
  },
  en: {
    heading: 'How Zubaan Works',
    subtitle: 'Pick your language and listen to a guided tour of every feature.',
    startTour: 'Start Voice Tour',
    playAll: 'Play Full Tour',
    stopTour: 'Stop',
    next: 'Next',
    prev: 'Back',
    openFeature: 'Open Feature',
    beginApp: 'Start Agreement',
  },
};

export const WALKTHROUGH_SLIDES: WalkthroughSlide[] = [
  {
    id: 'speak',
    targetStep: 'deal',
    title: {
      hi: '1. Baat Bolkar Darj Karein',
      ta: '1. Pesi Pathivu Seiyungal',
      te: '1. Matladi Record Cheyandi',
      bn: '1. Kotha Bole Record Korun',
      en: '1. Speak Your Deal',
    },
    summary: {
      hi: 'Worker aur Employer apni bhasha mein kaam, roz ka paisa, din aur advance bolte hain.',
      ta: 'Velai, sambalam, naatkal matrum munpanam patri ungal mozhiyil pesungal.',
      te: 'Pani, roju dabbu, rojulu mariyu advance gurinchi mee bhashalo cheppandi.',
      bn: 'Kaaj, diner taka, din ar advance aapnar nijer bhashay bolun.',
      en: 'Worker and Employer each speak the work, daily rate, days, and advance in their own language.',
    },
    spoken: {
      hi: 'पहला कदम: बात बोलकर दर्ज करें। लिखने की ज़रूरत नहीं है। वर्कर और मालिक बस अपनी भाषा में माइक दबाकर काम, रोज़ का पैसा और एडवांस बोलते हैं।',
      ta: 'முதல் படி: உங்கள் மொழியில் பேசுங்கள். எழுதத் தேவையில்லை. வேலை, நாள் சம்பளம் மற்றும் முன்பணம் பற்றி மைக்கில் சொல்லுங்கள்.',
      te: 'మొదటి అడుగు: మీ భాషలో మాట్లాడండి. రాయాల్సిన అవసరం లేదు. పని, రోజు డబ్బు మరియు అడ్వాన్స్ మైక్ లో చెప్పండి.',
      bn: 'প্রথম ধাপ: নিজের ভাষায় কথা বলুন। লেখার কোনো প্রয়োজন নেই। মাইক চেপে কাজ, মজুরি আর অ্যাডভান্স বলুন।',
      en: 'Step one: Speak your deal. No typing is needed. Both people press the big mic button and speak in their own language.',
    },
  },
  {
    id: 'readback',
    targetStep: 'readback',
    title: {
      hi: '2. Apni Bhasha Mein Sunein aur Haan Bolein',
      ta: '2. Ungal Mozhiyil Kettu Aamaam Sollungal',
      te: '2. Mee Bhashalo Vini Avunu Cheppandi',
      bn: '2. Nijer Bhashay Shune Hyan Bolun',
      en: '2. Listen & Say Haan',
    },
    summary: {
      hi: 'Zubaan 20 second se kam mein sab shartein dono ko unki bhasha mein sunata hai. Dono ki Haan zaroori hai.',
      ta: 'Zubaan 20 vinaadikkul iruvarukkum avargal mozhiyil padiththu kaattum. Iruvarum Aamaam solla vendum.',
      te: 'Zubaan 20 secondlalo iddariki vaari bhashalo chadivi vinipistundi. Iddaru Avunu cheppali.',
      bn: 'Zubaan 20 second-er kom somoye dujonke tader bhashay shonabe. Dujoner Hyan dorkar.',
      en: 'Zubaan reads all terms back in under 20 seconds in each person’s language. Both must say Haan.',
    },
    spoken: {
      hi: 'दूसरा कदम: ज़ुबान आपके समझौते को आपकी ही भाषा में वापस सुनाता है। अगर दोनों हाँ बोलें तभी आगे बढ़ता है। अगर एक भी नहीं कहे तो रिकॉर्ड तुरंत रद्द हो जाता है।',
      ta: 'இரண்டாம் படி: ஜுபான் உங்கள் மொழியில் ஒப்பந்தத்தைத் திரும்பப் படித்துக் காட்டும். இருவரும் ஆமாம் சொன்னால் மட்டுமே பதிவு ஆகும்.',
      te: 'రెండవ అడుగు: జుబాన్ మీ భాషలో ఒప్పందం మళ్ళీ వినిపిస్తుంది. ఇద్దరూ అవును చెప్తేనే రికార్డు ముందుకు వెళ్తుంది.',
      bn: 'দ্বিতীয় ধাপ: জুবান আপনার ভাষায় সব শর্ত ফিরিয়ে শোনাবে। দুজনেই হ্যাঁ বললে তবেই এগিয়ে যাবে।',
      en: 'Step two: Zubaan reads every term back to each person in their own language in under 20 seconds. Both must say Haan.',
    },
  },
  {
    id: 'seal',
    targetStep: 'seal',
    title: {
      hi: '3. 4-Number Code aur Pakka Saboot Card',
      ta: '3. 4 Ilakka Code matrum Aathara Attai',
      te: '3. 4 Ankela Code mariyu Sakshyam Card',
      bn: '3. 4 Sonkhyar Code o Proman Card',
      en: '3. Code Check & Sealed Evidence Card',
    },
    summary: {
      hi: '4-number code bolne ke baad Zubaan pakka digital saboot card banata hai aur phone mein save rakhta hai.',
      ta: '4 ilakka code sonna piragu aathara attai uruvaagi ungal phone-il semikkappadum.',
      te: '4 ankela code cheppina taruvata sakshyam card tayarai phone lo save avuthundi.',
      bn: '4 sonkhyar code bolar por ekta pakka proman card toiri hoye phone-e save thake.',
      en: 'After speaking a 4-digit code, Zubaan seals an evidence card with a SHA-256 fingerprint saved on your device.',
    },
    spoken: {
      hi: 'तीसरा कदम: दोनों 4 नंबर का कोड बोलते हैं। फिर ज़ुबान एक पक्का सबूत कार्ड बनाता है जो आपके फ़ोन में सुरक्षित सेव रहता है।',
      ta: 'மூன்றாம் படி: இருவரும் 4 இலக்க கோட் சொல்ல வேண்டும். பின்பு உங்கள் ஒப்பந்த ஆதார அட்டை போனில் சேமிக்கப்படும்.',
      te: 'మూడవ అడుగు: ఇద్దరూ 4 అంకెల కోడ్ చెప్తారు. తరువాత మీ సాక్ష్యం కార్డు ఫోన్ లో భద్రంగా సేవ్ అవుతుంది.',
      bn: 'তৃতীয় ধাপ: দুজনে ৪ সংখ্যার কোড বলবেন। তারপর একটি প্রমাণ কার্ড আপনার ফোনে সেভ হয়ে যাবে।',
      en: 'Step three: Both speak a 4-digit code. Zubaan seals an evidence card and saves it locally on your phone.',
    },
  },
  {
    id: 'checkin',
    targetStep: 'checkin',
    title: {
      hi: '4. Rozana Kaam aur Paise Ka Hisab',
      ta: '4. Thinamum Velai matrum Panam Kanakku',
      te: '4. Roju Pani mariyu Dabbu Lekkalu',
      bn: '4. Protidiner Kaaj o Takar Hisab',
      en: '4. Daily & Weekly Check-Ins',
    },
    summary: {
      hi: 'Har din Zubaan bolkar poochta hai: aaj kaam hua? hafta mila? Bas Haan ya Nahi dabayein.',
      ta: 'Thinamum velai nadanthatha, panam kidaithatha ena ketkum. Aamaam allathu Illai azhuthungal.',
      te: 'Prati roju pani jariginda, dabbu vachinda ani adugutundi. Avunu leda Kaadu nokkandi.',
      bn: 'Protidin bolbe aaj kaaj hoyeche ki, taka peyechen ki. Sudhu Hyan ba Na-te chap din.',
      en: 'Simple spoken daily and weekly prompts ask if work happened and wages were paid—just tap Haan or Nahi.',
    },
    spoken: {
      hi: 'चौथा कदम: रोज़ाना और हफ्तेवार हिसाब। ज़ुबान पूछता है कि आज काम हुआ और हफ्ता मिला। आपको बस हरा हाँ या लाल नहीं दबाना है।',
      ta: 'நான்காம் படி: தினமும் வேலை மற்றும் வார சம்பளம் கணக்கு. பச்சை ஆமாம் அல்லது சிவப்பு இல்லை அழுத்துங்கள்.',
      te: 'నాలుగవ అడుగు: ప్రతి రోజు పని మరియు వారం డబ్బు లెక్కలు. పచ్చని అవును లేదా ఎరుపు కాదు నొక్కండి.',
      bn: 'চতুর্থ ধাপ: প্রতিদিনের কাজ আর সপ্তাহের টাকার হিসাব। শুধু সবুজ হ্যাঁ বা লাল না-তে চাপ দিন।',
      en: 'Step four: Daily and weekly check-ins speak simple questions aloud. Just press green Haan or red Nahi.',
    },
  },
  {
    id: 'dispute',
    targetStep: 'dispute',
    title: {
      hi: '5. Paisa Na Mile To Madad aur Legal Desk',
      ta: '5. Panam Kidaikavillai Endraal Uthavi',
      te: '5. Dabbu Rakapothe Sahayam & Legal Desk',
      bn: '5. Taka Na Pele Sahajyo o Legal Desk',
      en: '5. Dispute Help & Keypad Phone Mode',
    },
    summary: {
      hi: 'Paisa rukne par samjhauta wapas sunayein, baki hisab dekhein, ya muft kanooni madad aur complaint letter payein.',
      ta: 'Panam thadai aanal oppanthathai thirumba kettu, meethi kanakku paarthu, ilavasa satta uthavi peralaam.',
      te: 'Dabbu aagipothe oppandam malli vini, migilina lekkalu chusi, uchita nyaya sahayam pondavachu.',
      bn: 'Taka atke gele chukti abar shunun, baki hisab dekhun, ba binamulye aini sahajyo nin.',
      en: 'If unpaid, replay the agreed terms, see the suggested settlement, or open the Legal-Aid Helper Desk or Keypad Mode.',
    },
    spoken: {
      hi: 'पांचवा कदम: अगर पैसा ना मिले तो लाल बटन दबाएं। ज़ुबान पुराना समझौता सुनाकर बाकी पैसा बताता है, और आप मुफ्त कानूनी मदद के लिए शिकायत पत्र बना सकते हैं। बिना स्मार्टफोन के कीपैड फोन मोड भी है।',
      ta: 'ஐந்தாம் படி: பணம் கிடைக்கவில்லை என்றால் சிவப்பு பட்டனை அழுத்துங்கள். மீதி சம்பளம் கணக்கு பார்த்து இலவச சட்ட உதவி பெறலாம்.',
      te: 'ఐదవ అడుగు: డబ్బు రాకపోతే ఎరుపు బటన్ నొక్కండి. మిగిలిన డబ్బు చూసి ఉచిత న్యాయ సహాయం మరియు కంప్లైంట్ లెటర్ పొందవచ్చు.',
      bn: 'পঞ্চম ধাপ: টাকা না পেলে লাল বোতামে চাপ দিন। বাকি হিসাব দেখে বিনামূল্যে আইনি সাহায্য ও অভিযোগ চিঠি পাবেন।',
      en: 'Step five: If you are not paid, press the red button to replay what was agreed, calculate what is owed, or send it to a legal-aid helper. Keypad Mode also works on button phones.',
    },
  },
];


