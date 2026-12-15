import { AgreementTerms } from '../types';

const WORD_NUMBERS: Record<string, number> = {
  ek: 1,
  one: 1,
  do: 2,
  two: 2,
  teen: 3,
  three: 3,
  char: 4,
  chaar: 4,
  four: 4,
  panch: 5,
  paanch: 5,
  five: 5,
  chhe: 6,
  che: 6,
  chhah: 6,
  six: 6,
  saat: 7,
  sat: 7,
  seven: 7,
  aath: 8,
  ath: 8,
  eight: 8,
  nau: 9,
  nine: 9,
  das: 10,
  dus: 10,
  ten: 10,
  gyarah: 11,
  barah: 12,
  pandrah: 15,
  fifteen: 15,
  bees: 20,
  bis: 20,
  twenty: 20,
  pachees: 25,
  tees: 30,
  tis: 30,
  thirty: 30,
  pachas: 50,
  fifty: 50,
  // Tamil number words (Unicode & transliterated)
  'ஒரு': 1,
  'ஒன்று': 1,
  onru: 1,
  'இரண்டு': 2,
  irandu: 2,
  'ஐந்து': 5,
  aindhu: 5,
  'பத்து': 10,
  paththu: 10,
  'பதினைந்து': 15,
  'இருபது': 20,
  iruvathu: 20,
  iruvadhu: 20,
  'முப்பது': 30,
  muppathu: 30,
  'நானூறு': 400,
  naanooru: 400,
  'ஐந்நூறு': 500,
  ainnooru: 500,
  'ஆறுநூறு': 600,
  aarunooru: 600,
  'எழுநூறு': 700,
  'எண்ணூறு': 800,
  ennooru: 800,
  'ஆயிரம்': 1000,
  aayiram: 1000,
  'இரண்டாயிரம்': 2000,
  irandayiram: 2000,
  'மூவாயிரம்': 3000,
};

function parsePhraseNumber(phrase: string): number | null {
  const clean = phrase.toLowerCase().replace(/[,₹.]/g, '').trim();
  const digitMatch = clean.match(/\b(\d{1,6})\b/);
  if (digitMatch) return parseInt(digitMatch[1], 10);

  const tokens = clean.split(/\s+/);
  let total = 0;
  let current = 0;
  let matched = false;

  for (const t of tokens) {
    if (WORD_NUMBERS[t] !== undefined) {
      current += WORD_NUMBERS[t];
      matched = true;
    } else if (t === 'sau' || t === 'so' || t === 'hundred' || t === 'நூறு') {
      current = (current || 1) * 100;
      matched = true;
    } else if (t === 'hazaar' || t === 'hazar' || t === 'thousand' || t === 'ஆயிரம்') {
      current = (current || 1) * 1000;
      total += current;
      current = 0;
      matched = true;
    }
  }
  total += current;
  return matched && total > 0 ? total : null;
}

export function extractTermsFromTranscript(
  rawText: string,
  existing?: Partial<AgreementTerms>
): AgreementTerms {
  const text = rawText.toLowerCase();
  const result: AgreementTerms = {
    workType: existing?.workType || '',
    place: existing?.place || '',
    dailyRate: existing?.dailyRate ?? null,
    days: existing?.days ?? null,
    advance: existing?.advance ?? null,
    payday: existing?.payday || '',
    timings: existing?.timings || '',
    totalExpectedPay: existing?.totalExpectedPay ?? null,
  };

  const timingMatch = rawText.match(
    /\b(\d{1,2}(?::\d{2})?\s*(?:am|pm)\s*(?:-|to|–)\s*\d{1,2}(?::\d{2})?\s*(?:am|pm)(?:\s*\([^)]+\))?)/i
  );
  if (timingMatch) {
    result.timings = timingMatch[1].trim();
  }

  // 1. Days
  const daysRegex =
    /((?:\b\d+\b|(?:ek|do|teen|chaar|char|paanch|panch|chhe|saat|aath|nau|das|dus|pandrah|bees|tees|one|two|three|four|five|six|seven|ten|fifteen|twenty|thirty|ஒரு|பத்து|பதினைந்து|இருபது|முப்பது|paththu|iruvathu|iruvadhu)\s*)+)\s*(?:din|days?|day|naal|நாள்|நாட்கள்|rojulu)/i;
  const daysMatch = text.match(daysRegex);
  if (daysMatch) {
    const val = parsePhraseNumber(daysMatch[1]);
    if (val) result.days = val;
  }

  // 2. Daily rate
  const rateRegex =
    /(?:rs\.?|₹|தினம்|நாள் ஒன்றுக்கு)?\s*((?:\b\d+\b|\b(?:ek|do|teen|chaar|char|paanch|panch|chhe|che|saat|aath|nau|das|bees|tees|pachas)\s+(?:sau|so|hundred)\b|\b(?:sau|so)\b|நானூறு|ஐந்நூறு|ஆறுநூறு|எழுநூறு|எண்ணூறு|\b(?:ennooru|aarunooru|naanooru)\b)\s*)\s*(?:rupaye|rupees|rs|ரூபாய்)?\s*(?:roz|per day|daily|rozana|dihadi|a day|தினம்|சம்பளம்)?/i;
  const rateMatch = text.match(rateRegex);
  if (rateMatch && (/roz|per day|daily|rozana|dihadi|a day|தினம்|எண்ணூறு|ஆறுநூறு|நானூறு|ஐந்நூறு/i.test(rateMatch[0]) || /தினம்/i.test(text))) {
    const val = parsePhraseNumber(rateMatch[1]);
    if (val) result.dailyRate = val;
  }
  if (!result.dailyRate) {
    const tamilRate = text.match(/(?:தினம்|நாள் ஒன்றுக்கு)\s*([^\s,]+)\s*(?:ரூபாய்|rs|₹)?/i);
    if (tamilRate) {
      const val = parsePhraseNumber(tamilRate[1]);
      if (val) result.dailyRate = val;
    }
  }
  if (!result.dailyRate) {
    // Also match "600 daily" or "₹600" if not marked as advance
    const fallbackRate = text.match(/₹\s*(\d{2,4})(?!\s*(?:advance|முன்பணம்))/i);
    if (fallbackRate) {
      result.dailyRate = parseInt(fallbackRate[1], 10);
    }
  }

  // 3. Advance
  const advRegex =
    /((?:\b\d+\b|(?:ek|do|teen|chaar|char|paanch|panch|chhe|saat|aath|nau|das)\s+(?:hazaar|hazar|sau|so|thousand|hundred)|hazaar|hazar|ஆயிரம்|இரண்டாயிரம்|மூவாயிரம்|irandayiram)\s*)\s*(?:rupaye|rupees|rs|ரூபாய்)?\s*(?:advance|peshgi|munpanam|முன்பணம்)/i;
  const advMatch = text.match(advRegex);
  if (advMatch) {
    const val = parsePhraseNumber(advMatch[1]);
    if (val !== null) result.advance = val;
  } else {
    const advAfter = text.match(/(?:advance|முன்பணம்)\s*(?:of|:)?\s*₹?\s*(\d{2,6}|இரண்டாயிரம்|ஆயிரம்|மூவாயிரம்)/i);
    if (advAfter) {
      const parsed = parsePhraseNumber(advAfter[1]);
      if (parsed !== null) result.advance = parsed;
    }
  }

  // 4. Payday
  if (/shanivar|saturday|sanichar|சனிக்கிழமை|சனி/i.test(text)) result.payday = 'Every Saturday';
  else if (/ravivar|itvar|sunday|ஞாயிறு/i.test(text)) result.payday = 'Every Sunday';
  else if (/somvar|monday|திங்கள்/i.test(text)) result.payday = 'Every Monday';
  else if (/shukravar|friday|வெள்ளி/i.test(text)) result.payday = 'Every Friday';
  else if (/pehli tareekh|1st|first of|முதல் தேதி/i.test(text)) result.payday = '1st of every month';
  else if (/hafta|weekly|week|வாரம்/i.test(text)) result.payday = 'Weekly';
  else if (/mahine|monthly|month|மாதம்/i.test(text)) result.payday = 'Monthly';
  else if (/roz|daily/i.test(text) && /paisa|pay/i.test(text) && !result.payday) {
    result.payday = 'Daily';
  }

  // 5. Work type
  if (/rajmistri|mason|masonry|brick|cement|construction|building|mistri|மேஸ்திரி|கட்டுமான/i.test(text)) {
    result.workType = 'Construction Masonry';
  } else if (/paint|rang|putai|பெயிண்ட்/i.test(text)) {
    result.workType = 'Painting';
  } else if (/ghar ka kaam|cooking|clean|jhadoo|pocha|domestic|maid|வீட்டு வேலை|சமையல்/i.test(text)) {
    result.workType = 'Cooking & Cleaning';
  } else if (/plumb|pipe|nal|பிளம்பிங்/i.test(text)) {
    result.workType = 'Plumbing';
  } else if (/electric|bijli|wiring|எலக்ட்ரிக்கல்/i.test(text)) {
    result.workType = 'Electrical work';
  } else if (/loading|utha|samaan|helper|mazdoor|உதவியாளர்/i.test(text)) {
    result.workType = 'Site Helper / Loading';
  }

  // 6. Place
  if (/சோழிங்கநல்லூர்|sholinganallur|ஓ\.எம்\.ஆர்|omr/i.test(text)) {
    result.place = 'OMR Sholinganallur, Chennai';
  } else if (/taramani|தரமணி/i.test(text)) {
    result.place = 'OMR Taramani, Chennai';
  } else if (/perungudi|பெருங்குடி/i.test(text)) {
    result.place = 'OMR Perungudi, Chennai';
  } else if (/silk board/i.test(text)) {
    result.place = 'Silk Board Naka';
  } else if (/indiranagar/i.test(text)) {
    result.place = 'Indiranagar';
  } else {
    const placeRegex = /(?:at|in|near|jagah|site)\s+([a-z0-9\s]{3,28})(?:,|\.|$)/i;
    const placeMatch = rawText.match(placeRegex);
    if (placeMatch && !result.place) {
      const candidate = placeMatch[1].trim();
      if (candidate && !/^\d+$/.test(candidate)) {
        result.place = candidate.replace(/\b\w/g, (c) => c.toUpperCase());
      }
    } else if (/naka/i.test(text) && !result.place) {
      result.place = 'Labour Naka Site';
    }
  }

  // 7. Total expected pay
  if (result.dailyRate && result.days) {
    result.totalExpectedPay = result.dailyRate * result.days;
  }

  return result;
}

export function getFirstMissingField(
  terms: AgreementTerms
): keyof Pick<AgreementTerms, 'workType' | 'place' | 'dailyRate' | 'days' | 'advance' | 'payday'> | null {
  if (!terms.workType.trim()) return 'workType';
  if (!terms.place.trim()) return 'place';
  if (!terms.dailyRate || terms.dailyRate <= 0) return 'dailyRate';
  if (!terms.days || terms.days <= 0) return 'days';
  if (terms.advance === null || terms.advance < 0) return 'advance';
  if (!terms.payday.trim()) return 'payday';
  return null;
}
