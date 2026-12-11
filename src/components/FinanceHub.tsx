import {
  AlertTriangle,
  BarChart3,
  BookOpenCheck,
  FileSpreadsheet,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { UI_COPY } from '../data/i18n';
import {
  AgreementTerms,
  CheckInEntry,
  ConsentShareRecord,
  LanguageCode,
  LedgerEntry,
  LedgerEntryCategory,
  PartyRole,
  SealedEvidence,
} from '../types';
import { StoredAgreementRecord } from '../utils/db';
import {
  buildMonthlyTrends,
  computeFinancialSummary,
  countVerifiedAgreements,
  detectFinancialDiscrepancies,
} from '../utils/finance';
import { SpeakButton } from './SpeakButton';
import { DiscrepancyTab } from './finance/DiscrepancyTab';
import { FinancialDashboardTab } from './finance/FinancialDashboardTab';
import { FinancialHistoryTab } from './finance/FinancialHistoryTab';
import { WageLedgerTab } from './finance/WageLedgerTab';

export type FinanceTabId = 'dashboard' | 'ledger' | 'discrepancy' | 'history';

interface FinanceHubProps {
  agreementId: string;
  workerName: string;
  employerName: string;
  workerLang: LanguageCode;
  terms: AgreementTerms;
  checkIns: CheckInEntry[];
  ledger: LedgerEntry[];
  sealed: SealedEvidence | null;
  isConfirmed: boolean;
  savedAgreements: StoredAgreementRecord[];
  consentLogs: ConsentShareRecord[];
  onAddLedgerEntry: (params: {
    category: LedgerEntryCategory;
    amount: number;
    daysWorked?: number;
    dailyRate?: number;
    txReference: string;
    note: string;
    enteredBy: PartyRole;
  }) => void;
  onConfirmLedgerEntry: (entryId: string, role: PartyRole) => void;
  onDisputeLedgerEntry: (
    entryId: string,
    reportedAmount: number,
    reason: string
  ) => void;
  onSimulateConflict: () => void;
  onResolveDisputedEntry: (entryId: string, useAmount: number) => void;
  onGrantConsent: (record: ConsentShareRecord) => void;
  onRevokeConsent: (id: string) => void;
  onLoadConstructionDemo: () => void;
  onOpenIvrSimulation: () => void;
  onOpenHelperDesk: () => void;
}

export function FinanceHub({
  agreementId,
  workerName,
  employerName,
  workerLang,
  terms,
  checkIns,
  ledger,
  sealed,
  isConfirmed,
  savedAgreements,
  consentLogs,
  onAddLedgerEntry,
  onConfirmLedgerEntry,
  onDisputeLedgerEntry,
  onSimulateConflict,
  onResolveDisputedEntry,
  onGrantConsent,
  onRevokeConsent,
  onLoadConstructionDemo,
  onOpenIvrSimulation,
  onOpenHelperDesk,
}: FinanceHubProps) {
  const [activeTab, setActiveTab] = useState<FinanceTabId>('dashboard');
  const copy = UI_COPY[workerLang] || UI_COPY.en;

  const summary = useMemo(
    () => computeFinancialSummary(terms, checkIns, ledger),
    [terms, checkIns, ledger]
  );

  const discrepancies = useMemo(
    () => detectFinancialDiscrepancies(terms, checkIns, ledger),
    [terms, checkIns, ledger]
  );

  const trends = useMemo(
    () =>
      buildMonthlyTrends(
        workerName,
        summary,
        savedAgreements,
        agreementId
      ),
    [workerName, summary, savedAgreements, agreementId]
  );

  const verifiedCount = useMemo(
    () =>
      countVerifiedAgreements(
        sealed,
        isConfirmed,
        savedAgreements,
        agreementId
      ),
    [sealed, isConfirmed, savedAgreements, agreementId]
  );

  const alertDiscrepancies = discrepancies.filter((d) => d.severity === 'alert');
  const sealedHash =
    sealed?.sha256Hash || `ZUBAAN-DRAFT-${agreementId}`;

  const hubOverviewSpeech =
    workerLang === 'ta'
      ? `${workerName} டிஜிட்டல் கூலி கணக்கு. மொத்த சம்பாத்தியம் ${summary.totalEarned} ரூபாய், உறுதிப்படுத்தப்பட்ட தொகை ${summary.totalSettled} ரூபாய், மீதி வரவேண்டிய தொகை ${summary.remainingBalance} ரூபாய்.`
      : workerLang === 'hi'
      ? `${workerName} का डिजिटल मजदूरी खाता। कुल कमाई ${summary.totalEarned} रुपये, कुल भुगतान ${summary.totalSettled} रुपये, बाकी बकाया ${summary.remainingBalance} रुपये।`
      : `Zubaan digital wage ledger for ${workerName}. Total earned ${summary.totalEarned} rupees, confirmed paid ${summary.totalSettled} rupees, remaining balance ${summary.remainingBalance} rupees.`;

  const conflictSpeech =
    workerLang === 'ta'
      ? `${alertDiscrepancies.length} பண முரண்பாடு கண்டறியப்பட்டுள்ளது. ${workerName} மற்றும் ${employerName} இருவருக்கும் அறிவிக்கப்பட்டுள்ளது.`
      : `${alertDiscrepancies.length} payment conflict detected! Both ${workerName} and ${employerName} are notified.`;

  return (
    <div className="space-y-6">
      {/* FinTech Positioning Header */}
      <section className="rounded-3xl border-2 border-stone-900 bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <div className="text-xs font-extrabold text-amber-800">
              {copy.positioningTagline}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-stone-900">
              {copy.finTech.hubTitle}
            </h1>
            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
              {copy.finTech.hubSubtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenIvrSimulation}
              className="min-h-[48px] px-4 rounded-xl border border-stone-300 bg-[#FAF8F4] hover:bg-stone-100 text-stone-900 text-xs font-extrabold flex items-center gap-2"
            >
              <Phone className="w-4 h-4 text-amber-700" />
              <span>{copy.ivrKeypadNav}</span>
            </button>
            <SpeakButton
              text={hubOverviewSpeech}
              lang={workerLang}
              variant="primary"
              ariaLabel="Read Finance Hub overview aloud"
            />
          </div>
        </div>

        {/* Shared Conflict Alert if any entry conflicts */}
        {alertDiscrepancies.length > 0 && (
          <div className="rounded-2xl border border-red-400 bg-red-50 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-red-900">
            <span className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>
                {alertDiscrepancies.length} payment conflict detected! Both{' '}
                {workerName} and {employerName} are notified.
              </span>
            </span>
            <div className="flex items-center gap-2">
              <SpeakButton
                text={conflictSpeech}
                lang={workerLang}
                ariaLabel="Read conflict alert aloud"
              />
              <button
                type="button"
                onClick={() => setActiveTab('discrepancy')}
                className="underline font-extrabold"
              >
                Inspect Conflict
              </button>
            </div>
          </div>
        )}

        {/* 4-Tab Segmented Switcher */}
        <div
          role="tablist"
          aria-label="Financial module tabs"
          className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1"
        >
          {(
            [
              {
                id: 'dashboard',
                label: copy.finTech.tabDashboard,
                icon: BarChart3,
              },
              {
                id: 'ledger',
                label: copy.finTech.tabLedger,
                icon: BookOpenCheck,
              },
              {
                id: 'discrepancy',
                label: `${copy.finTech.tabDiscrepancy} (${discrepancies.length})`,
                icon: AlertTriangle,
              },
              {
                id: 'history',
                label: copy.finTech.tabHistory,
                icon: FileSpreadsheet,
              },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[48px] px-3 rounded-2xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-stone-900 text-white'
                    : 'bg-[#FAF8F4] text-stone-700 border border-stone-200 hover:bg-stone-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Smooth Animated Tab Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        >
          {activeTab === 'dashboard' && (
            <FinancialDashboardTab
              workerName={workerName}
              employerName={employerName}
              workerLang={workerLang}
              terms={terms}
              summary={summary}
              verifiedCount={verifiedCount}
              trends={trends}
              conflictCount={discrepancies.length}
              onOpenTab={setActiveTab}
              onLoadConstructionDemo={onLoadConstructionDemo}
            />
          )}

          {activeTab === 'ledger' && (
            <WageLedgerTab
              agreementId={agreementId}
              workerName={workerName}
              employerName={employerName}
              workerLang={workerLang}
              sealedHash={sealedHash}
              ledger={ledger}
              summary={summary}
              onAddLedgerEntry={onAddLedgerEntry}
              onConfirmEntry={onConfirmLedgerEntry}
              onDisputeEntry={onDisputeLedgerEntry}
            />
          )}

          {activeTab === 'discrepancy' && (
            <DiscrepancyTab
              workerName={workerName}
              employerName={employerName}
              workerLang={workerLang}
              summary={summary}
              discrepancies={discrepancies}
              onSimulateConflict={onSimulateConflict}
              onResolveDisputedEntry={onResolveDisputedEntry}
              onOpenHelper={onOpenHelperDesk}
            />
          )}

          {activeTab === 'history' && (
            <FinancialHistoryTab
              agreementId={agreementId}
              workerName={workerName}
              employerName={employerName}
              workerLang={workerLang}
              terms={terms}
              summary={summary}
              ledger={ledger}
              sealed={sealed}
              isConfirmed={isConfirmed}
              savedAgreements={savedAgreements}
              consentLogs={consentLogs}
              onGrantConsent={onGrantConsent}
              onRevokeConsent={onRevokeConsent}
            />
          )}
        </motion.div>
      </AnimatePresence>

      {/* Trust & Security Footer Guarantee */}
      <footer className="rounded-2xl border border-stone-200 bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-600">
        <span className="flex items-center gap-2 font-semibold text-stone-800">
          <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>
            SHA-256 tamper-evident local records · Both-party timestamps ·
            Explicit consent for sharing
          </span>
        </span>
        <span>
          Recordkeeping infrastructure only — not legal validity, banking, or
          lending.
        </span>
      </footer>
    </div>
  );
}
