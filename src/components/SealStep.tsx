import {
  ArrowRight,
  Award,
  Check,
  Copy,
  FileUp,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import { localizePromptSpeech } from '../data/i18n';
import { LANGUAGES } from '../data/samples';
import {
  AgreementTerms,
  AssuranceLevel,
  DocumentCheck,
  LanguageCode,
  SealedEvidence,
} from '../types';
import { SpeakButton } from './SpeakButton';
import { TermsCardGrid } from './TermsCardGrid';

interface SealStepProps {
  workerName: string;
  employerName: string;
  workerLang: LanguageCode;
  employerLang: LanguageCode;
  terms: AgreementTerms;
  sealed: SealedEvidence | null;
  documentCheck: DocumentCheck;
  onUpdateDocumentCheck: (next: DocumentCheck) => void;
  onSealNow: (docCheck: DocumentCheck) => void;
  onGoToCheckIn: () => void;
  onGoToFinance?: () => void;
}

export function SealStep({
  workerName,
  employerName,
  workerLang,
  employerLang,
  terms,
  sealed,
  documentCheck,
  onUpdateDocumentCheck,
  onSealNow,
  onGoToCheckIn,
  onGoToFinance,
}: SealStepProps) {
  const [copiedHash, setCopiedHash] = useState(false);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const guessedName = documentCheck.documentName || workerName;
    const matched =
      guessedName.trim().toLowerCase() === workerName.trim().toLowerCase() ||
      guessedName.trim().toLowerCase() === employerName.trim().toLowerCase();

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl =
        typeof reader.result === 'string' ? reader.result : null;
      onUpdateDocumentCheck({
        fileName: file.name,
        previewUrl: dataUrl,
        documentName: guessedName,
        spokenName: workerName,
        matched,
      });
    };
    reader.readAsDataURL(file);
  };

  const handleDocNameChange = (nameVal: string) => {
    const matched =
      nameVal.trim().length > 1 &&
      (nameVal.trim().toLowerCase() === workerName.trim().toLowerCase() ||
        nameVal.trim().toLowerCase() === employerName.trim().toLowerCase());

    onUpdateDocumentCheck({
      ...documentCheck,
      documentName: nameVal,
      spokenName: workerName,
      matched,
    });
  };

  const simulateSampleDocument = () => {
    onUpdateDocumentCheck({
      fileName: 'sample-worker-id.png',
      previewUrl: null,
      documentName: workerName,
      spokenName: workerName,
      matched: true,
    });
  };

  const copyHash = async () => {
    if (!sealed?.sha256Hash) return;
    try {
      await navigator.clipboard.writeText(sealed.sha256Hash);
      setCopiedHash(true);
      setTimeout(() => setCopiedHash(false), 1800);
    } catch {
      // ignore clipboard error
    }
  };

  const assuranceDescriptions: Record<AssuranceLevel, string> = {
    Basic: 'Phone and 4-digit code confirmed',
    Verified: 'Phone, code, and voice match (simulated)',
    Strong: 'Phone, code, voice match, and document name match (simulated)',
  };

  return (
    <div className="space-y-6">
      {/* Optional Add Document Step */}
      <section className="rounded-3xl border border-stone-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-stone-900">
              Optional: Add Document for Strong Assurance
            </h2>
            <p className="text-xs text-stone-600 mt-0.5">
              Document name comparison is simulated in this prototype.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {documentCheck.matched && (
              <span className="text-xs font-extrabold text-emerald-800">
                Document name matched
              </span>
            )}
            <SpeakButton
              text={localizePromptSpeech(workerLang, 'seal_doc_optional')}
              lang={workerLang}
              variant="pill"
              ariaLabel="Read add document instructions aloud"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="min-h-[56px] rounded-2xl border-2 border-dashed border-stone-300 hover:border-amber-500 bg-stone-50 px-4 py-3 flex items-center justify-center gap-2 cursor-pointer text-sm font-bold text-stone-800">
            <FileUp className="w-5 h-5 text-amber-700" />
            <span>
              {documentCheck.fileName
                ? documentCheck.fileName
                : 'Upload bill or ID photo'}
            </span>
            <input
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              className="sr-only"
            />
          </label>

          <button
            type="button"
            onClick={simulateSampleDocument}
            className="min-h-[56px] rounded-2xl border border-stone-300 bg-white hover:bg-stone-50 px-4 py-3 text-sm font-bold text-stone-800"
          >
            Simulate ID matching &ldquo;{workerName}&rdquo;
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <input
            type="text"
            value={documentCheck.documentName}
            onChange={(e) => handleDocNameChange(e.target.value)}
            placeholder={`Name on bill or ID (spoken: ${workerName})`}
            className="flex-1 min-h-[52px] rounded-2xl border border-stone-300 px-4 text-sm font-semibold text-stone-900"
          />
          <button
            type="button"
            onClick={() => onSealNow(documentCheck)}
            className="min-h-[56px] px-6 rounded-2xl bg-stone-900 hover:bg-stone-800 text-white font-extrabold text-sm flex items-center justify-center gap-2 shrink-0"
          >
            <Lock className="w-4 h-4" />
            <span>{sealed ? 'Update Seal & Hash' : 'Compute SHA-256 & Seal'}</span>
          </button>
        </div>
      </section>

      {/* Sealed Evidence Card */}
      {sealed && (
        <motion.article
          initial={{ opacity: 0, y: 14, scale: 0.99 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="rounded-3xl border-2 border-stone-900 bg-white overflow-hidden"
        >
          <div className="bg-stone-900 text-white p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs font-medium text-stone-300">
                Agreement ID · {sealed.timestamp}
              </div>
              <div className="font-mono-tabular text-xl font-extrabold text-white mt-0.5">
                {sealed.agreementId}
              </div>
            </div>

            {/* Assurance Level Badge (Basic / Verified / Strong — never a 100% score) */}
            <div className="flex items-center gap-2">
              <div className="rounded-2xl bg-amber-500 text-stone-950 px-4 py-2.5 flex items-center gap-2.5">
                <Award className="w-6 h-6 shrink-0" />
                <div>
                  <div className="text-sm font-extrabold leading-tight">
                    {sealed.assurance} Assurance
                  </div>
                  <div className="text-[11px] font-semibold leading-tight">
                    {assuranceDescriptions[sealed.assurance]}
                  </div>
                </div>
              </div>
              <SpeakButton
                text={
                  workerLang === 'ta'
                    ? `முத்திரையிடப்பட்ட ஆதார அட்டை. ${workerName} மற்றும் ${employerName} ஒப்பந்தம். ${terms.days} நாட்கள், தினம் ${terms.dailyRate} ரூபாய், மொத்தம் ${terms.totalExpectedPay} ரூபாய்.`
                    : `Sealed evidence card. Agreement between ${workerName} and ${employerName}. ${sealed.assurance} assurance. ${terms.workType}, ${terms.days} days at ${terms.dailyRate} rupees per day, total ${terms.totalExpectedPay} rupees.`
                }
                lang={workerLang}
                variant="dark"
                ariaLabel="Read entire sealed evidence card aloud"
              />
            </div>
          </div>

          <div className="p-5 space-y-5">
            {/* Confirmations */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 flex items-center justify-between">
                <div>
                  <div className="text-xs font-medium text-emerald-900">
                    Worker · {LANGUAGES[workerLang].name}
                  </div>
                  <div className="text-base font-extrabold text-stone-900">
                    {workerName}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 text-sm font-extrabold text-emerald-800">
                  <ShieldCheck className="w-5 h-5" />
                  <span>{LANGUAGES[workerLang].haanWord} + Code</span>
                </div>
              </div>

              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 flex items-center justify-between">
                <div>
                  <div className="text-xs font-medium text-emerald-900">
                    Employer · {LANGUAGES[employerLang].name}
                  </div>
                  <div className="text-base font-extrabold text-stone-900">
                    {employerName}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 text-sm font-extrabold text-emerald-800">
                  <ShieldCheck className="w-5 h-5" />
                  <span>{LANGUAGES[employerLang].haanWord} + Code</span>
                </div>
              </div>
            </div>

            {/* Agreed Terms Grid */}
            <TermsCardGrid terms={terms} voiceLang={workerLang} compact />

            {/* Real SHA-256 Digest */}
            <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-stone-700">
                  SHA-256 Record Fingerprint (Web Crypto API)
                </span>
                <button
                  type="button"
                  onClick={copyHash}
                  className="min-h-[40px] px-3 rounded-xl bg-white border border-stone-200 text-xs font-bold text-stone-800 flex items-center gap-1.5 hover:bg-stone-100"
                >
                  {copiedHash ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Hash</span>
                    </>
                  )}
                </button>
              </div>
              <div className="font-mono-tabular text-xs text-stone-800 break-all leading-relaxed">
                {sealed.sha256Hash}
              </div>
            </div>

            {/* Mandatory Honesty Footer */}
            <footer className="pt-3 border-t border-stone-200 flex items-center justify-center gap-3 text-center text-xs font-bold text-stone-600">
              <span>This is evidence of what was agreed. It is not a legal judgement.</span>
              <SpeakButton
                text={localizePromptSpeech(workerLang, 'seal_disclaimer')}
                lang={workerLang}
                ariaLabel="Hear evidence disclaimer aloud"
              />
            </footer>
          </div>
        </motion.article>
      )}

      {sealed && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onGoToCheckIn}
            className="w-full min-h-[60px] rounded-2xl bg-stone-900 hover:bg-stone-800 text-white text-base font-extrabold flex items-center justify-center gap-3 transition-colors px-4"
          >
            <span>Open Daily &amp; Weekly Check-Ins</span>
            <ArrowRight className="w-5 h-5" />
          </button>
          {onGoToFinance && (
            <button
              type="button"
              onClick={onGoToFinance}
              className="w-full min-h-[60px] rounded-2xl border-2 border-amber-600 bg-amber-50 hover:bg-amber-100 text-amber-950 text-base font-extrabold flex items-center justify-center gap-3 transition-colors px-4"
            >
              <span>Open Digital Wage Ledger</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
