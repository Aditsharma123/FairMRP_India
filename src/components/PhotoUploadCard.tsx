import { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Camera, Upload, Trash2, CheckCircle2 } from 'lucide-react';
import { readAndResizeImageFile } from '../utils/imageHelper';
import { APPLE_SPRING } from '../utils/appleMotion';

interface PhotoUploadCardProps {
  stepNumber: string;
  title: string;
  hint: string;
  imageDataUrl: string | null;
  imageAlt: string;
  snapAriaLabel: string;
  uploadAriaLabel: string;
  removeAriaLabel: string;
  onImageChange: (dataUrl: string | null) => void;
}

export function PhotoUploadCard({
  stepNumber,
  title,
  hint,
  imageDataUrl,
  imageAlt,
  snapAriaLabel,
  uploadAriaLabel,
  removeAriaLabel,
  onImageChange,
}: PhotoUploadCardProps) {
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [readingError, setReadingError] = useState<string | null>(null);

  async function handleFileSelected(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setReadingError('Please choose an image file (JPG, PNG, or WebP).');
      return;
    }

    try {
      setReadingError(null);
      const dataUrl = await readAndResizeImageFile(file);
      onImageChange(dataUrl);
    } catch {
      setReadingError('Could not open that photo. Please try another image.');
    }
  }

  return (
    <motion.div
      layout
      transition={APPLE_SPRING}
      className="glass-surface rounded-[24px] p-4 sm:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-[#DFC085] hc-text-reset">{stepNumber}</p>
          <h2 className="text-lg sm:text-xl font-bold text-[#F6F3EC] hc-text-reset leading-snug">
            {title}
          </h2>
          <p className="mt-1 text-base text-[#C8CCD6] hc-text-reset">{hint}</p>
        </div>
        {imageDataUrl && (
          <motion.span
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={APPLE_SPRING}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-300 hc-text-reset shrink-0"
          >
            <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
            Ready
          </motion.span>
        )}
      </div>

      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileSelected}
        className="sr-only"
        aria-label={snapAriaLabel}
      />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelected}
        className="sr-only"
        aria-label={uploadAriaLabel}
      />

      <AnimatePresence mode="wait" initial={false}>
        {imageDataUrl ? (
          <motion.div
            key="preview"
            initial={{ opacity: 0, scale: 0.97, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -4 }}
            transition={APPLE_SPRING}
            className="mt-4 space-y-3"
          >
            <div className="overflow-hidden rounded-[16px] glass-inset p-1.5">
              <img
                src={imageDataUrl}
                alt={imageAlt}
                referrerPolicy="no-referrer"
                className="w-full max-h-44 object-contain mx-auto rounded-[12px]"
              />
            </div>
            <div className="flex flex-wrap gap-2.5">
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[44px] flex-1 inline-flex items-center justify-center gap-2 rounded-xl glass-button px-4 py-2 text-base font-semibold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#DFC085] transition-colors cursor-pointer"
              >
                <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
                Change Photo
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => {
                  setReadingError(null);
                  onImageChange(null);
                }}
                aria-label={removeAriaLabel}
                className="hc-surface-box min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-red-400/35 bg-[#311419]/85 backdrop-blur-md px-4 py-2 text-base font-semibold text-red-100 hover:bg-[#411a20] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-red-400 transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                Remove
              </motion.button>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="actions"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={APPLE_SPRING}
            className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3"
          >
            <motion.button
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.97 }}
              transition={APPLE_SPRING}
              onClick={() => cameraInputRef.current?.click()}
              className="min-h-[48px] inline-flex items-center justify-center gap-2.5 rounded-xl glass-dark-btn px-4 py-3 text-base font-bold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#DFC085] transition-all cursor-pointer"
            >
              <Camera className="w-5 h-5 shrink-0" aria-hidden="true" />
              Snap Photo
            </motion.button>
            <motion.button
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.97 }}
              transition={APPLE_SPRING}
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[48px] inline-flex items-center justify-center gap-2.5 rounded-xl glass-button px-4 py-3 text-base font-semibold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#DFC085] transition-all cursor-pointer"
            >
              <Upload className="w-5 h-5 shrink-0" aria-hidden="true" />
              Upload Photo
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      {readingError && (
        <p role="alert" className="mt-3 text-sm font-semibold text-red-300 hc-text-reset">
          {readingError}
        </p>
      )}
    </motion.div>
  );
}
