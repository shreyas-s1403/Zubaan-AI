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
};

function parsePhraseNumber(phrase: string): number | null {
  const clean = phrase.toLowerCase().replace(/[,₹]/g, '').trim();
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
    } else if (t === 'sau' || t === 'so' || t === 'hundred') {
      current = (current || 1) * 100;
      matched = true;
    } else if (t === 'hazaar' || t === 'hazar' || t === 'thousand') {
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
    totalExpectedPay: existing?.totalExpectedPay ?? null,
  };

  // 1. Days
  const daysRegex =
    /((?:\b\d+\b|(?:ek|do|teen|chaar|char|paanch|panch|chhe|saat|aath|nau|das|dus|pandrah|bees|tees|one|two|three|four|five|six|seven|ten|fifteen|twenty|thirty)\s*)+)\s*(?:din|days?|day|naal|rojulu)/i;
  const daysMatch = text.match(daysRegex);
  if (daysMatch) {
    const val = parsePhraseNumber(daysMatch[1]);
    if (val) result.days = val;
  }

  // 2. Daily rate
  const rateRegex =
    /(?:rs\.?|₹)?\s*((?:\b\d+\b|(?:ek|do|teen|chaar|char|paanch|panch|chhe|che|saat|aath|nau|das|bees|tees|pachas)\s+(?:sau|so|hundred)|sau|so)\s*)\s*(?:rupaye|rupees|rs)?\s*(?:roz|per day|daily|rozana|dihadi|a day)/i;
  const rateMatch = text.match(rateRegex);
  if (rateMatch) {
    const val = parsePhraseNumber(rateMatch[1]);
    if (val) result.dailyRate = val;
  } else {
    // Also match "600 daily" or "₹600" if not marked as advance
    const fallbackRate = text.match(/₹\s*(\d{2,4})(?!\s*advance)/i);
    if (fallbackRate && !result.dailyRate) {
      result.dailyRate = parseInt(fallbackRate[1], 10);
    }
  }

  // 3. Advance
  const advRegex =
    /((?:\b\d+\b|(?:ek|do|teen|chaar|char|paanch|panch|chhe|saat|aath|nau|das)\s+(?:hazaar|hazar|sau|so|thousand|hundred)|hazaar|hazar)\s*)\s*(?:rupaye|rupees|rs)?\s*(?:advance|peshgi|munpanam)/i;
  const advMatch = text.match(advRegex);
  if (advMatch) {
    const val = parsePhraseNumber(advMatch[1]);
    if (val !== null) result.advance = val;
  } else {
    const advAfter = text.match(/advance\s*(?:of|:)?\s*₹?\s*(\d{2,6})/i);
    if (advAfter) result.advance = parseInt(advAfter[1], 10);
  }

  // 4. Payday
  if (/shanivar|saturday|sanichar/i.test(text)) result.payday = 'Every Saturday';
  else if (/ravivar|itvar|sunday/i.test(text)) result.payday = 'Every Sunday';
  else if (/somvar|monday/i.test(text)) result.payday = 'Every Monday';
  else if (/shukravar|friday/i.test(text)) result.payday = 'Every Friday';
  else if (/pehli tareekh|1st|first of/i.test(text)) result.payday = '1st of every month';
  else if (/hafta|weekly|week/i.test(text)) result.payday = 'Weekly';
  else if (/mahine|monthly|month/i.test(text)) result.payday = 'Monthly';
  else if (/roz|daily/i.test(text) && /paisa|pay/i.test(text) && !result.payday) {
    result.payday = 'Daily';
  }

  // 5. Work type
  if (/rajmistri|mason|masonry|brick|cement|construction|building|mistri/i.test(text)) {
    result.workType = 'Masonry / Brick work';
  } else if (/paint|rang|putai/i.test(text)) {
    result.workType = 'Painting';
  } else if (/ghar ka kaam|cooking|clean|jhadoo|pocha|domestic|maid/i.test(text)) {
    result.workType = 'Cooking & Cleaning';
  } else if (/plumb|pipe|nal/i.test(text)) {
    result.workType = 'Plumbing';
  } else if (/electric|bijli|wiring/i.test(text)) {
    result.workType = 'Electrical work';
  } else if (/loading|utha|samaan|helper|mazdoor/i.test(text)) {
    result.workType = 'Site Helper / Loading';
  }

  // 6. Place
  const placeRegex = /(?:at|in|near|jagah|site)\s+([a-z0-9\s]{3,28})(?:,|\.|$)/i;
  const placeMatch = rawText.match(placeRegex);
  if (placeMatch && !result.place) {
    const candidate = placeMatch[1].trim();
    if (candidate && !/^\d+$/.test(candidate)) {
      result.place = candidate.replace(/\b\w/g, (c) => c.toUpperCase());
    }
  } else if (/silk board/i.test(text)) {
    result.place = 'Silk Board Naka';
  } else if (/indiranagar/i.test(text)) {
    result.place = 'Indiranagar';
  } else if (/naka/i.test(text) && !result.place) {
    result.place = 'Labour Naka Site';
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
