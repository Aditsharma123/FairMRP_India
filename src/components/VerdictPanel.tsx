import { motion } from 'motion/react';
import { AlertTriangle, CheckCircle2, HelpCircle, Volume2, Square } from 'lucide-react';
import { formatINR, type MetrologyAnalysisResult } from '../utils/metrology';
import { APPLE_SPRING } from '../utils/appleMotion';

interface VerdictPanelProps {
  result: MetrologyAnalysisResult;
  isSpeaking: boolean;
  speechSupported: boolean;
  onReadVerdict: () => void;
  onStopSpeaking: () => void;
}

export function VerdictPanel({
  result,
  isSpeaking,
  speechSupported,
  onReadVerdict,
  onStopSpeaking,
}: VerdictPanelProps) {
  const isViolation = result.verdict === 'VIOLATION';
  const isCompliant = result.verdict === 'COMPLIANT';

  const bannerStyles = isViolation
    ? 'border-red-400/35 bg-[#2A1216]/85 text-red-50'
    : isCompliant
      ? 'border-emerald-400/35 bg-[#10261D]/85 text-emerald-50'
      : 'border-amber-400/35 bg-[#291F10]/85 text-amber-50';

  const statusLabel = isViolation
    ? 'Legal Metrology Violation Detected'
    : isCompliant
      ? 'Fair Price Check Passed'
      : 'Needs Manual Verification';

  return (
    <motion.section
      aria-labelledby="verdict-heading"
      initial={{ opacity: 0, y: 14, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={APPLE_SPRING}
      className="glass-surface rounded-[24px] p-5 sm:p-6 space-y-5"
    >
      <div className={`hc-surface-box rounded-[18px] border backdrop-blur-md p-4 sm:p-5 ${bannerStyles}`}>
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            {isViolation ? (
              <AlertTriangle className="w-7 h-7 text-red-300 shrink-0 mt-0.5" aria-hidden="true" />
            ) : isCompliant ? (
              <CheckCircle2
                className="w-7 h-7 text-emerald-300 shrink-0 mt-0.5"
                aria-hidden="true"
              />
            ) : (
              <HelpCircle className="w-7 h-7 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <div>
              <p className="text-sm font-bold tracking-tight hc-text-reset">{statusLabel}</p>
              <h2
                id="verdict-heading"
                className="text-2xl sm:text-3xl font-extrabold mt-0.5 leading-tight hc-text-reset"
              >
                {result.headline}
              </h2>
            </div>
          </div>

          {speechSupported && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={isSpeaking ? onStopSpeaking : onReadVerdict}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl glass-button px-3.5 py-2 text-sm font-bold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#DFC085] cursor-pointer shrink-0 whitespace-nowrap"
            >
              {isSpeaking ? (
                <>
                  <Square className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
                  Stop Reading
                </>
              ) : (
                <>
                  <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  Read Aloud
                </>
              )}
            </motion.button>
          )}
        </div>
      </div>

      {/* Price breakdown grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...APPLE_SPRING, delay: 0.04 }}
          className="rounded-[16px] glass-inset p-4"
        >
          <p className="text-sm font-semibold text-[#C8CCD6] hc-text-reset">Printed MRP</p>
          <p className="font-mono-num text-2xl sm:text-3xl font-bold text-[#F6F3EC] hc-text-reset mt-1">
            {formatINR(result.math.mrp)}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...APPLE_SPRING, delay: 0.08 }}
          className="rounded-[16px] glass-inset p-4"
        >
          <p className="text-sm font-semibold text-[#C8CCD6] hc-text-reset">Bill Charged You</p>
          <p className="font-mono-num text-2xl sm:text-3xl font-bold text-[#F6F3EC] hc-text-reset mt-1">
            {formatINR(result.math.billedAmount)}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...APPLE_SPRING, delay: 0.12 }}
          className={`rounded-[16px] border p-4 ${
            result.math.isOvercharged
              ? 'hc-surface-box border-red-400/35 bg-[#2A1216]/80'
              : 'glass-inset border-transparent'
          }`}
        >
          <p
            className={`text-sm font-semibold hc-text-reset ${
              result.math.isOvercharged ? 'text-red-200' : 'text-[#C8CCD6]'
            }`}
          >
            Extra Overcharge
          </p>
          <p
            className={`font-mono-num text-2xl sm:text-3xl font-bold mt-1 hc-text-reset ${
              result.math.isOvercharged ? 'text-red-200' : 'text-[#F6F3EC]'
            }`}
          >
            {result.math.mrp !== null && result.math.billedAmount !== null
              ? formatINR(result.math.overchargeAmount)
              : 'Unclear'}
          </p>
          {result.math.isOvercharged && (
            <p className="text-sm font-semibold text-red-300 hc-text-reset mt-0.5">
              {result.math.overchargePercent}% above MRP
            </p>
          )}
        </motion.div>
      </div>

      {/* Plain-English explanation */}
      <div className="space-y-3">
        <h3 className="text-lg font-bold text-[#F6F3EC] hc-text-reset">
          What we found in plain English
        </h3>
        <p className="text-base sm:text-lg text-[#E5E2DA] hc-text-reset leading-relaxed">
          {result.summary}
        </p>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 pt-3 border-t border-white/12 text-base">
          <div>
            <dt className="text-sm font-semibold text-[#C8CCD6] hc-text-reset">Product</dt>
            <dd className="font-semibold text-[#F6F3EC] hc-text-reset">
              {result.itemName || 'Not shown'}
            </dd>
          </div>
          <div>
            <dt className="text-sm font-semibold text-[#C8CCD6] hc-text-reset">Shop / Seller</dt>
            <dd className="font-semibold text-[#F6F3EC] hc-text-reset">
              {result.shopName || 'Not clearly shown on bill'}
            </dd>
          </div>
          <div>
            <dt className="text-sm font-semibold text-[#C8CCD6] hc-text-reset">Place / Hub</dt>
            <dd className="font-semibold text-[#F6F3EC] hc-text-reset">
              {result.shopLocation || 'Not shown on bill'}
            </dd>
          </div>
          <div>
            <dt className="text-sm font-semibold text-[#C8CCD6] hc-text-reset">Bill Date</dt>
            <dd className="font-semibold text-[#F6F3EC] hc-text-reset">
              {result.billDate || 'Not shown on bill'}
            </dd>
          </div>
        </dl>
      </div>

      {/* Legal Metrology Rule Breakdown */}
      {result.violations.length > 0 && (
        <div className="space-y-3 pt-3 border-t border-white/12">
          <h3 className="text-lg font-bold text-[#F6F3EC] hc-text-reset">Indian Rules Broken</h3>
          <ul className="space-y-3">
            {result.violations.map((v) => (
              <li key={v.code} className="rounded-[16px] glass-inset p-4 space-y-1">
                <p className="text-base font-bold text-[#DFC085] hc-text-reset">{v.title}</p>
                <p className="text-base text-[#E5E2DA] hc-text-reset">{v.plainEnglishRule}</p>
                <p className="text-sm font-medium text-[#C8CCD6] hc-text-reset pt-1">
                  {v.legalReference}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {result.confidenceNote && (
        <div className="hc-surface-box rounded-[16px] border border-amber-400/35 bg-[#291F10]/85 p-4 text-base text-amber-100 hc-text-reset">
          <span className="font-bold">Photo clarity note: </span>
          {result.confidenceNote}
        </div>
      )}
    </motion.section>
  );
}
