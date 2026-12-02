import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Copy, Check, ExternalLink, PhoneCall } from 'lucide-react';
import { APPLE_SPRING } from '../utils/appleMotion';

interface ComplaintDraftProps {
  initialDraft: string;
}

export function ComplaintDraft({ initialDraft }: ComplaintDraftProps) {
  const [draftText, setDraftText] = useState(initialDraft);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setDraftText(initialDraft);
    setCopied(false);
  }, [initialDraft]);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(draftText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 3000);
    } catch {
      const textarea = document.getElementById('complaint-draft-textarea') as HTMLTextAreaElement | null;
      if (textarea) {
        textarea.select();
        document.execCommand('copy');
        setCopied(true);
        window.setTimeout(() => setCopied(false), 3000);
      }
    }
  }

  return (
    <motion.section
      aria-labelledby="complaint-heading"
      initial={{ opacity: 0, y: 16, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ ...APPLE_SPRING, delay: 0.08 }}
      className="glass-surface rounded-[24px] p-5 sm:p-6 space-y-4"
    >
      <div>
        <h2
          id="complaint-heading"
          className="text-xl sm:text-2xl font-extrabold text-[#F6F3EC] hc-text-reset"
        >
          Ready-to-Send National Consumer Helpline Complaint
        </h2>
        <p className="mt-1 text-base text-[#C8CCD6] hc-text-reset">
          No personal info is included. You can edit any line below before copying.
        </p>
      </div>

      <div>
        <label
          htmlFor="complaint-draft-textarea"
          className="block text-sm font-semibold text-[#C8CCD6] hc-text-reset mb-2"
        >
          Complaint message (editable)
        </label>
        <textarea
          id="complaint-draft-textarea"
          value={draftText}
          onChange={(e) => setDraftText(e.target.value)}
          rows={11}
          className="w-full rounded-[16px] glass-inset p-4 text-base leading-relaxed text-[#F6F3EC] focus:border-[#DFC085] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#DFC085]"
        />
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <motion.button
          type="button"
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.975 }}
          transition={APPLE_SPRING}
          onClick={handleCopy}
          className="min-h-[48px] flex-1 inline-flex items-center justify-center gap-2 rounded-xl glass-primary-btn px-5 py-3 text-base font-bold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#DFC085] transition-all cursor-pointer whitespace-nowrap"
        >
          {copied ? (
            <>
              <Check className="w-5 h-5 shrink-0" aria-hidden="true" />
              Copied to Clipboard
            </>
          ) : (
            <>
              <Copy className="w-5 h-5 shrink-0" aria-hidden="true" />
              Copy Complaint Text
            </>
          )}
        </motion.button>

        <motion.a
          href="https://consumerhelpline.gov.in/"
          target="_blank"
          rel="noopener noreferrer"
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.975 }}
          transition={APPLE_SPRING}
          className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl glass-button px-5 py-3 text-base font-bold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#DFC085] transition-all whitespace-nowrap"
        >
          Open NCH Portal
          <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
        </motion.a>
      </div>

      <div className="rounded-[16px] glass-inset p-4 space-y-2">
        <p className="text-base font-bold text-[#F6F3EC] hc-text-reset flex items-center gap-2">
          <PhoneCall className="w-5 h-5 text-[#DFC085] hc-text-reset shrink-0" aria-hidden="true" />
          How to send this complaint in 1 minute
        </p>
        <ol className="list-decimal list-inside space-y-1.5 text-base text-[#E5E2DA] hc-text-reset">
          <li>
            Call <span className="font-mono-num font-bold text-[#F6F3EC] hc-text-reset">1915</span>{' '}
            (toll-free) or send on WhatsApp to{' '}
            <span className="font-mono-num font-bold text-[#F6F3EC] hc-text-reset">8800001915</span>.
          </li>
          <li>
            Or tap <strong>Open NCH Portal</strong> above and paste the copied text.
          </li>
          <li>Attach your photos of the MRP label and shop bill as proof.</li>
        </ol>
      </div>
    </motion.section>
  );
}
