import { HISTORICAL_WORKER_RECORDS } from '../data/samples';
import {
  AgreementTerms,
  CheckInEntry,
  DiscrepancyItem,
  FinancialSummary,
  LedgerEntry,
  MonthlyTrendPoint,
  SealedEvidence,
} from '../types';
import { computeSha256Hex } from './crypto';
import { StoredAgreementRecord } from './db';

export function formatRupees(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function buildLedgerPayloadForHash(
  entry: Omit<LedgerEntry, 'prevHash' | 'entryHash'>,
  prevHash: string
) {
  return {
    id: entry.id,
    agreementId: entry.agreementId,
    monthKey: entry.monthKey,
    dateLabel: entry.dateLabel,
    createdAt: entry.createdAt,
    category: entry.category,
    paymentMode: entry.paymentMode,
    amount: entry.amount,
    daysWorked: entry.daysWorked ?? null,
    dailyRate: entry.dailyRate ?? null,
    txReference: entry.txReference,
    note: entry.note,
    enteredBy: entry.enteredBy,
    workerConfirmed: entry.workerConfirmed,
    workerConfirmedAt: entry.workerConfirmedAt ?? null,
    employerConfirmed: entry.employerConfirmed,
    employerConfirmedAt: entry.employerConfirmedAt ?? null,
    disputed: Boolean(entry.disputed),
    disputeNote: entry.disputeNote ?? null,
    workerReportedAmount: entry.workerReportedAmount ?? null,
    prevHash,
  };
}

export async function recomputeLedgerChain(
  entries: Omit<LedgerEntry, 'prevHash' | 'entryHash'>[],
  genesisHash: string
): Promise<LedgerEntry[]> {
  let prev = genesisHash || 'ZUBAAN-GENESIS-HASH';
  const chained: LedgerEntry[] = [];

  for (const item of entries) {
    const payload = buildLedgerPayloadForHash(item, prev);
    const entryHash = await computeSha256Hex(payload);
    chained.push({
      ...item,
      prevHash: prev,
      entryHash,
    });
    prev = entryHash;
  }

  return chained;
}

export async function verifyLedgerChain(
  entries: LedgerEntry[],
  genesisHash: string
): Promise<{ valid: boolean; brokenIndex: number | null }> {
  let expectedPrev = genesisHash || 'ZUBAAN-GENESIS-HASH';

  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    if (entry.prevHash !== expectedPrev) {
      return { valid: false, brokenIndex: i };
    }
    const recomputed = await computeSha256Hex(
      buildLedgerPayloadForHash(entry, expectedPrev)
    );
    if (entry.entryHash !== recomputed) {
      return { valid: false, brokenIndex: i };
    }
    expectedPrev = entry.entryHash;
  }

  return { valid: true, brokenIndex: null };
}

export function isLedgerEntryConfirmed(entry: LedgerEntry): boolean {
  return Boolean(entry.workerConfirmed && entry.employerConfirmed && !entry.disputed);
}

export function computeFinancialSummary(
  terms: AgreementTerms,
  checkIns: CheckInEntry[],
  ledger: LedgerEntry[]
): FinancialSummary {
  const dailyRate = terms.dailyRate ?? 0;
  const agreedDays = terms.days ?? 0;
  const totalAgreed = terms.totalExpectedPay ?? dailyRate * agreedDays;

  // Count confirmed daily work check-ins or mutually confirmed wage ledger days
  const workCheckInDays = checkIns.filter(
    (c) => c.type === 'work' && c.confirmed
  ).length;
  const confirmedLedgerDays = ledger
    .filter((l) => l.category === 'wage_earned' && isLedgerEntryConfirmed(l))
    .reduce((sum, l) => sum + (l.daysWorked || 0), 0);

  const confirmedDaysWorked = Math.max(workCheckInDays, confirmedLedgerDays);

  // Sum mutually confirmed wage entries if explicitly logged; otherwise dailyRate * confirmedDaysWorked
  const confirmedWageEntriesAmount = ledger
    .filter((l) => l.category === 'wage_earned' && isLedgerEntryConfirmed(l))
    .reduce((sum, l) => sum + l.amount, 0);

  const totalEarned =
    confirmedWageEntriesAmount > 0 && confirmedLedgerDays >= workCheckInDays
      ? confirmedWageEntriesAmount
      : confirmedDaysWorked * dailyRate;

  let advancePaid = 0;
  let cashPaid = 0;
  let upiPaid = 0;
  let deductions = 0;
  let pendingCashConfirmation = 0;
  let pendingUpiConfirmation = 0;
  let pendingTotalConfirmation = 0;

  for (const item of ledger) {
    if (item.category === 'wage_earned') continue;

    if (isLedgerEntryConfirmed(item)) {
      if (item.category === 'advance') advancePaid += item.amount;
      else if (item.category === 'cash_payment') cashPaid += item.amount;
      else if (item.category === 'upi_payment') upiPaid += item.amount;
      else if (item.category === 'deduction') deductions += item.amount;
    } else if (!item.disputed) {
      pendingTotalConfirmation += item.amount;
      if (item.category === 'cash_payment') pendingCashConfirmation += item.amount;
      if (item.category === 'upi_payment') pendingUpiConfirmation += item.amount;
    }
  }

  // Fallback if user tracked check-in payments without ledger items
  if (ledger.length === 0) {
    const checkInPaid = checkIns
      .filter((c) => c.type === 'payment' && c.confirmed)
      .reduce((sum, c) => sum + (c.amount || 0), 0);
    cashPaid = checkInPaid;
  }

  const totalSettled = advancePaid + cashPaid + upiPaid + deductions;
  const remainingBalance = Math.max(0, totalEarned - totalSettled);

  return {
    totalAgreed,
    confirmedDaysWorked,
    dailyRate,
    totalEarned,
    advancePaid,
    cashPaid,
    upiPaid,
    deductions,
    totalSettled,
    pendingCashConfirmation,
    pendingUpiConfirmation,
    pendingTotalConfirmation,
    remainingBalance,
  };
}

export function detectFinancialDiscrepancies(
  terms: AgreementTerms,
  checkIns: CheckInEntry[],
  ledger: LedgerEntry[]
): DiscrepancyItem[] {
  const summary = computeFinancialSummary(terms, checkIns, ledger);
  const items: DiscrepancyItem[] = [];

  // 1. Conflicting / Disputed entries reported by worker vs contractor
  for (const entry of ledger) {
    if (entry.disputed) {
      const workerAmt = entry.workerReportedAmount ?? 0;
      const diff = Math.abs(entry.amount - workerAmt);
      items.push({
        id: `disc-conflict-${entry.id}`,
        severity: 'alert',
        title: `Amount Conflict on ${entry.dateLabel} (${entry.txReference})`,
        explanation:
          entry.disputeNote ||
          `Contractor logged ${formatRupees(entry.amount)}, whereas worker reported ${formatRupees(workerAmt)}. Both parties notified to review and re-confirm.`,
        expectedAmount: entry.amount,
        recordedAmount: workerAmt,
        differenceAmount: diff,
        notifyParties: true,
        entryId: entry.id,
      });
    } else if (!isLedgerEntryConfirmed(entry)) {
      const waitingFor = !entry.workerConfirmed ? 'Worker' : 'Contractor';
      items.push({
        id: `disc-pending-${entry.id}`,
        severity: 'warning',
        title: `Awaiting ${waitingFor} Confirmation (${entry.txReference})`,
        explanation: `${formatRupees(entry.amount)} (${entry.paymentMode.toUpperCase()}) is excluded from confirmed paid balance until both parties confirm.`,
        expectedAmount: entry.amount,
        recordedAmount: 0,
        differenceAmount: entry.amount,
        notifyParties: true,
        entryId: entry.id,
      });
    }
  }

  // 2. Compare agreed advance vs recorded advance
  const agreedAdvance = terms.advance ?? 0;
  if (summary.advancePaid !== agreedAdvance && (agreedAdvance > 0 || summary.advancePaid > 0)) {
    const diff = summary.advancePaid - agreedAdvance;
    items.push({
      id: 'disc-advance-diff',
      severity: 'warning',
      title: 'Advance Differs from Spoken Agreement',
      explanation: `Agreed advance was ${formatRupees(agreedAdvance)}, while confirmed advance recorded in ledger is ${formatRupees(summary.advancePaid)}.`,
      expectedAmount: agreedAdvance,
      recordedAmount: summary.advancePaid,
      differenceAmount: Math.abs(diff),
      notifyParties: true,
    });
  }

  // 3. Compare worked vs agreed days/wages
  if (summary.totalAgreed > 0 && summary.totalEarned < summary.totalAgreed) {
    const gap = summary.totalAgreed - summary.totalEarned;
    items.push({
      id: 'disc-agreed-vs-earned',
      severity: 'info',
      title: 'Agreed Contract vs. Earned-to-Date Difference',
      explanation: `Agreed contract is ${formatRupees(summary.totalAgreed)} (${terms.days ?? 0} days). Wages earned for ${summary.confirmedDaysWorked} confirmed days equal ${formatRupees(summary.totalEarned)}.`,
      expectedAmount: summary.totalAgreed,
      recordedAmount: summary.totalEarned,
      differenceAmount: gap,
      notifyParties: false,
    });
  }

  // 4. Unpaid / Remaining Wage Balance
  if (summary.remainingBalance > 0) {
    items.push({
      id: 'disc-balance-due',
      severity: 'warning',
      title: `Outstanding Balance Due: ${formatRupees(summary.remainingBalance)}`,
      explanation: `Earned ${formatRupees(summary.totalEarned)} minus confirmed settlements ${formatRupees(summary.totalSettled)} (Advance ${formatRupees(summary.advancePaid)} + Cash ${formatRupees(summary.cashPaid)} + UPI ${formatRupees(summary.upiPaid)}${summary.deductions > 0 ? ` + Deductions ${formatRupees(summary.deductions)}` : ''}) leaves ${formatRupees(summary.remainingBalance)} unpaid.`,
      expectedAmount: summary.totalEarned,
      recordedAmount: summary.totalSettled,
      differenceAmount: summary.remainingBalance,
      notifyParties: true,
    });
  }

  return items;
}

export function buildMonthlyTrends(
  workerName: string,
  activeSummary: FinancialSummary,
  savedAgreements: StoredAgreementRecord[],
  activeAgreementId: string
): MonthlyTrendPoint[] {
  const byMonth = new Map<string, MonthlyTrendPoint>();

  const labelForMonth = (monthKey: string): string => {
    const [yr, mo] = monthKey.split('-').map(Number);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return months[(mo || 1) - 1] ? `${months[(mo || 1) - 1]} ${yr}` : monthKey;
  };

  // Seed historical records for the worker (e.g. Ramesh) so trends show multi-month continuity
  const normalizedWorker = workerName.trim().toLowerCase();
  for (const hist of HISTORICAL_WORKER_RECORDS) {
    if (
      normalizedWorker &&
      hist.workerName.toLowerCase() !== normalizedWorker &&
      normalizedWorker !== 'ramesh' &&
      normalizedWorker !== 'karthik'
    ) {
      continue;
    }
    const earned = hist.daysWorked * hist.dailyRate;
    const paid = hist.advance + hist.cashPaid + hist.upiPaid + hist.deductions;
    byMonth.set(hist.monthKey, {
      monthKey: hist.monthKey,
      label: hist.monthLabel,
      earned,
      cash: hist.cashPaid,
      upi: hist.upiPaid,
      advance: hist.advance,
      outstanding: Math.max(0, earned - paid),
      daysWorked: hist.daysWorked,
    });
  }

  // Merge saved IndexedDB records (excluding active which is summed directly)
  for (const rec of savedAgreements) {
    if (rec.agreementId === activeAgreementId) continue;
    const recSummary = computeFinancialSummary(
      rec.terms,
      rec.checkIns,
      rec.ledger || []
    );
    const mk = '2026-12';
    const existing = byMonth.get(mk) || {
      monthKey: mk,
      label: labelForMonth(mk),
      earned: 0,
      cash: 0,
      upi: 0,
      advance: 0,
      outstanding: 0,
      daysWorked: 0,
    };
    existing.earned += recSummary.totalEarned;
    existing.cash += recSummary.cashPaid;
    existing.upi += recSummary.upiPaid;
    existing.advance += recSummary.advancePaid;
    existing.outstanding += recSummary.remainingBalance;
    existing.daysWorked += recSummary.confirmedDaysWorked;
    byMonth.set(mk, existing);
  }

  // Merge active month ('2026-12')
  const activeKey = '2026-12';
  const cur = byMonth.get(activeKey) || {
    monthKey: activeKey,
    label: labelForMonth(activeKey),
    earned: 0,
    cash: 0,
    upi: 0,
    advance: 0,
    outstanding: 0,
    daysWorked: 0,
  };
  cur.earned += activeSummary.totalEarned;
  cur.cash += activeSummary.cashPaid;
  cur.upi += activeSummary.upiPaid;
  cur.advance += activeSummary.advancePaid;
  cur.outstanding += activeSummary.remainingBalance;
  cur.daysWorked += activeSummary.confirmedDaysWorked;
  byMonth.set(activeKey, cur);

  return Array.from(byMonth.values()).sort((a, b) =>
    a.monthKey.localeCompare(b.monthKey)
  );
}

export function countVerifiedAgreements(
  sealed: SealedEvidence | null,
  isConfirmed: boolean,
  savedAgreements: StoredAgreementRecord[],
  activeAgreementId: string
): number {
  const uniqueIds = new Set<string>();
  for (const hist of HISTORICAL_WORKER_RECORDS) {
    uniqueIds.add(hist.agreementId);
  }
  for (const rec of savedAgreements) {
    if (rec.status === 'sealed' || rec.status === 'confirmed') {
      uniqueIds.add(rec.agreementId);
    }
  }
  if (sealed || isConfirmed) {
    uniqueIds.add(activeAgreementId);
  }
  return uniqueIds.size;
}

export function containsForbiddenSensitiveTerms(text: string): boolean {
  return /\b(pin|upi\s*pin|mpin|atm\s*pin|otp|cvv|password)\b/i.test(text);
}
