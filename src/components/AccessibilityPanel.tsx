import { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Volume2,
  Square,
  RotateCcw,
  X,
  Eye,
  Type as TypeIcon,
  Sparkles,
  BookOpen,
} from 'lucide-react';
import {
  DEFAULT_A11Y_PREFS,
  type AccessibilityPrefs,
  type TextSizeOption,
} from '../utils/accessibility';
import { APPLE_SHEET_SPRING, APPLE_SPRING } from '../utils/appleMotion';

interface AccessibilityPanelProps {
  isOpen: boolean;
  prefs: AccessibilityPrefs;
  isSpeaking: boolean;
  speechSupported: boolean;
  onUpdatePrefs: (next: AccessibilityPrefs) => void;
  onReadAloud: () => void;
  onStopSpeaking: () => void;
  onClose: () => void;
}

interface AppleSwitchRowProps {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  icon: React.ReactNode;
  onToggle: (checked: boolean) => void;
}

function AppleSwitchRow({
  id,
  label,
  description,
  checked,
  icon,
  onToggle,
}: AppleSwitchRowProps) {
  return (
    <div className="glass-inset rounded-2xl p-3.5 sm:p-4 flex items-center justify-between gap-4">
      <div className="flex items-start gap-3 min-w-0">
        <span
          className="hc-icon-box mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#DFC085]/15 text-[#DFC085] border border-[#DFC085]/25 hc-text-reset"
          aria-hidden="true"
        >
          {icon}
        </span>
        <div className="min-w-0">
          <label
            htmlFor={id}
            className="block text-base font-bold text-[#F6F3EC] hc-text-reset cursor-pointer"
          >
            {label}
          </label>
          <p className="text-sm text-[#C8CCD6] hc-text-reset leading-snug">{description}</p>
        </div>
      </div>

      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onToggle(!checked)}
        className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full p-1 transition-colors cursor-pointer focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#DFC085] ${
          checked
            ? 'bg-[#D8B776]'
            : 'bg-white/20 border border-white/15'
        }`}
      >
        <span className="sr-only">{label}</span>
        <motion.span
          layout
          transition={APPLE_SPRING}
          className={`hc-switch-thumb inline-block h-6 w-6 rounded-full shadow-sm ${
            checked ? 'translate-x-6 bg-[#0B0E14]' : 'translate-x-0 bg-[#F6F3EC]'
          }`}
        />
      </button>
    </div>
  );
}

const TEXT_SIZE_OPTIONS: Array<{ value: TextSizeOption; label: string }> = [
  { value: 'normal', label: 'Normal' },
  { value: 'large', label: 'Large' },
  { value: 'xl', label: 'Extra Large' },
];

export function AccessibilityPanel({
  isOpen,
  prefs,
  isSpeaking,
  speechSupported,
  onUpdatePrefs,
  onReadAloud,
  onStopSpeaking,
  onClose,
}: AccessibilityPanelProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence initial={false}>
      {isOpen && (
        <motion.section
          id="a11y-drawer"
          role="region"
          aria-label="Accessibility controls"
          initial={{ opacity: 0, y: -12, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10, scale: 0.985 }}
          transition={APPLE_SHEET_SPRING}
          className="glass-surface rounded-[24px] p-5 sm:p-6 space-y-5"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#F6F3EC] hc-text-reset">
                Accessibility Controls
              </h2>
              <p className="text-base text-[#C8CCD6] hc-text-reset mt-0.5">
                Adjust text size, contrast, spacing, motion, or listen aloud. Saved on this
                device only.
              </p>
            </div>
            <motion.button
              ref={closeButtonRef}
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={onClose}
              aria-label="Close accessibility controls"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl glass-button px-3 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#DFC085] cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </motion.button>
          </div>

          {/* Text Size Segmented Control */}
          <div className="glass-inset rounded-2xl p-3.5 sm:p-4 space-y-2.5">
            <div className="flex items-center gap-2.5">
              <TypeIcon
                className="w-5 h-5 text-[#DFC085] hc-text-reset shrink-0"
                aria-hidden="true"
              />
              <span className="text-base font-bold text-[#F6F3EC] hc-text-reset">
                Text Size
              </span>
            </div>
            <div
              role="group"
              aria-label="Text size options"
              className="hc-segmented-group grid grid-cols-3 gap-1.5 rounded-xl bg-black/45 backdrop-blur-md p-1 border border-white/10"
            >
              {TEXT_SIZE_OPTIONS.map((opt) => {
                const isSelected = prefs.textSize === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => onUpdatePrefs({ ...prefs, textSize: opt.value })}
                    className={`hc-segmented-btn relative min-h-[44px] rounded-lg px-3 py-2 text-sm sm:text-base font-bold transition-colors cursor-pointer focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#DFC085] ${
                      isSelected
                        ? 'text-[#0B0E14]'
                        : 'text-[#C8CCD6] hover:text-[#F6F3EC]'
                    }`}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="a11yTextSizePill"
                        transition={APPLE_SPRING}
                        className="hc-segmented-pill absolute inset-0 rounded-lg bg-[#DFC085] shadow-[0_2px_10px_rgba(223,192,133,0.35)]"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10 whitespace-nowrap">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Toggle Switches Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <AppleSwitchRow
              id="a11y-high-contrast"
              label="High Contrast Mode"
              description="Solid white cards and pure black text for maximum daylight legibility."
              checked={prefs.highContrast}
              icon={<Eye className="w-5 h-5" />}
              onToggle={(checked) => onUpdatePrefs({ ...prefs, highContrast: checked })}
            />

            <AppleSwitchRow
              id="a11y-dyslexia-spacing"
              label="Dyslexia-Friendly Spacing"
              description="Wider letter spacing, word gaps, and taller line spacing."
              checked={prefs.dyslexiaSpacing}
              icon={<BookOpen className="w-5 h-5" />}
              onToggle={(checked) => onUpdatePrefs({ ...prefs, dyslexiaSpacing: checked })}
            />

            <AppleSwitchRow
              id="a11y-reduce-motion"
              label="Reduce Motion"
              description="Turn off spring animations and movement effects."
              checked={prefs.reduceMotion}
              icon={<Sparkles className="w-5 h-5" />}
              onToggle={(checked) => onUpdatePrefs({ ...prefs, reduceMotion: checked })}
            />

            <AppleSwitchRow
              id="a11y-auto-read"
              label="Auto-Read Verdict Aloud"
              description="Speak the MRP result out loud automatically after checking photos."
              checked={prefs.autoReadVerdict}
              icon={<Volume2 className="w-5 h-5" />}
              onToggle={(checked) => onUpdatePrefs({ ...prefs, autoReadVerdict: checked })}
            />
          </div>

          {/* Audio Readout & Reset Footer */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap gap-2.5">
              {speechSupported ? (
                isSpeaking ? (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={onStopSpeaking}
                    className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl glass-dark-btn px-4 py-2.5 text-base font-bold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#DFC085] cursor-pointer"
                  >
                    <Square className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
                    Stop Reading Aloud
                  </motion.button>
                ) : (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={onReadAloud}
                    className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl glass-primary-btn px-4 py-2.5 text-base font-bold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#DFC085] cursor-pointer"
                  >
                    <Volume2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                    Read Page &amp; Verdict Aloud
                  </motion.button>
                )
              ) : (
                <p className="text-sm font-medium text-[#C8CCD6] hc-text-reset self-center">
                  Voice readout is not supported in this browser, but screen readers are fully
                  supported.
                </p>
              )}
            </div>

            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => {
                onStopSpeaking();
                onUpdatePrefs({ ...DEFAULT_A11Y_PREFS });
              }}
              className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl glass-button px-4 py-2.5 text-base font-bold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#DFC085] cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
              Reset Accessibility
            </motion.button>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
