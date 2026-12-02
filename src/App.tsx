import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, MotionConfig } from 'motion/react';
import {
  AlertCircle,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Info,
  PersonStanding,
} from 'lucide-react';
import { PhotoUploadCard } from './components/PhotoUploadCard';
import { VerdictPanel } from './components/VerdictPanel';
import { ComplaintDraft } from './components/ComplaintDraft';
import { AccessibilityPanel } from './components/AccessibilityPanel';
import {
  PURCHASE_CONTEXT_LABELS,
  validatePhotoSubmission,
  type MetrologyAnalysisResult,
  type PurchaseContext,
} from './utils/metrology';
import {
  A11Y_STORAGE_KEY,
  DEFAULT_A11Y_PREFS,
  buildSpokenVerdictScript,
  countActiveA11yFeatures,
  getRootFontSizePercent,
  normalizeA11yPrefs,
  type AccessibilityPrefs,
} from './utils/accessibility';
import { APPLE_SPRING } from './utils/appleMotion';
import { SAMPLE_CASES, type SampleCase } from './utils/sampleImages';

export default function App() {
  const [mrpImage, setMrpImage] = useState<string | null>(null);
  const [billImage, setBillImage] = useState<string | null>(null);
  const [singlePhotoShowsBoth, setSinglePhotoShowsBoth] = useState(false);
  const [purchaseContext, setPurchaseContext] = useState<PurchaseContext>('retail_shop');

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<MetrologyAnalysisResult | null>(null);

  const [isA11yOpen, setIsA11yOpen] = useState(false);
  const [a11yPrefs, setA11yPrefs] = useState<AccessibilityPrefs>(() => {
    try {
      const saved = window.localStorage.getItem(A11Y_STORAGE_KEY);
      if (saved) {
        return normalizeA11yPrefs(JSON.parse(saved));
      }
    } catch {
      // Ignore storage read errors
    }
    return { ...DEFAULT_A11Y_PREFS };
  });
  const [isSpeaking, setIsSpeaking] = useState(false);

  const speechSupported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance === 'function';

  const resultsRef = useRef<HTMLDivElement>(null);

  // Sync accessibility preferences onto <html> and localStorage
  useEffect(() => {
    const root = document.documentElement;
    root.style.fontSize = getRootFontSizePercent(a11yPrefs.textSize);
    root.setAttribute('data-high-contrast', a11yPrefs.highContrast ? 'true' : 'false');
    root.setAttribute('data-dyslexia', a11yPrefs.dyslexiaSpacing ? 'true' : 'false');
    root.setAttribute('data-reduce-motion', a11yPrefs.reduceMotion ? 'true' : 'false');

    try {
      window.localStorage.setItem(A11Y_STORAGE_KEY, JSON.stringify(a11yPrefs));
    } catch {
      // Ignore storage write errors
    }
  }, [a11yPrefs]);

  const stopSpeaking = useCallback(() => {
    if (speechSupported) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, [speechSupported]);

  const speakText = useCallback(
    (text: string) => {
      if (!speechSupported) return;
      window.speechSynthesis.cancel();
      const utterance = new window.SpeechSynthesisUtterance(text);
      utterance.lang = 'en-IN';
      utterance.rate = 0.96;
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      setIsSpeaking(true);
      window.speechSynthesis.speak(utterance);
    },
    [speechSupported],
  );

  useEffect(() => {
    return () => {
      if (speechSupported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [speechSupported]);

  function handleReadPageOrVerdict() {
    if (result) {
      speakText(buildSpokenVerdictScript(result));
      return;
    }
    speakText(
      'FairMRP India. Spot illegal MRP overcharges and cooling fees in seconds. Upload or snap a photo of the product MRP label and your shop bill, then choose Check Price and Draft Complaint. Under Indian Legal Metrology rules, no shop can charge above the printed MRP or add cooling fees. Note: AI can make mistakes.',
    );
  }

  function handleReset() {
    stopSpeaking();
    setMrpImage(null);
    setBillImage(null);
    setSinglePhotoShowsBoth(false);
    setPurchaseContext('retail_shop');
    setErrorMessage(null);
    setResult(null);
    setIsAnalyzing(false);
  }

  function handleLoadSample(sample: SampleCase) {
    stopSpeaking();
    const generated = sample.generateImages();
    setMrpImage(generated.mrpImage);
    setBillImage(generated.billImage);
    setSinglePhotoShowsBoth(false);
    setPurchaseContext(sample.purchaseContext);
    setErrorMessage(null);
    setResult(null);
  }

  async function handleAnalyze(event: React.FormEvent) {
    event.preventDefault();
    stopSpeaking();
    setErrorMessage(null);

    const validation = validatePhotoSubmission({
      mrpImage,
      billImage,
      singlePhotoShowsBoth,
    });

    if (!validation.valid) {
      setErrorMessage(validation.message);
      return;
    }

    setIsAnalyzing(true);
    setResult(null);

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mrpImage,
          billImage,
          singlePhotoShowsBoth,
          purchaseContext,
        }),
      });

      const payload = (await response.json()) as
        | MetrologyAnalysisResult
        | { error?: string };

      if (!response.ok || 'error' in payload) {
        const msg =
          'error' in payload && payload.error
            ? payload.error
            : 'Could not check the photos right now. Please try again.';
        setErrorMessage(msg);
        return;
      }

      const analyzed = payload as MetrologyAnalysisResult;
      setResult(analyzed);

      if (a11yPrefs.autoReadVerdict && speechSupported) {
        speakText(buildSpokenVerdictScript(analyzed));
      }

      window.setTimeout(() => {
        resultsRef.current?.scrollIntoView({
          behavior: a11yPrefs.reduceMotion ? 'auto' : 'smooth',
          block: 'start',
        });
      }, 90);
    } catch {
      setErrorMessage(
        'Network error while checking your photos. Please check your internet connection and try again.',
      );
    } finally {
      setIsAnalyzing(false);
    }
  }

  const activeA11yCount = countActiveA11yFeatures(a11yPrefs);

  return (
    <MotionConfig reducedMotion={a11yPrefs.reduceMotion ? 'always' : 'user'}>
      <div className="relative min-h-screen text-[#F6F3EC] hc-text-reset">
        {/* Rolls-Royce Bespoke Studio Lighting Field — Midnight Sapphire, Champagne Bronze & Titanium */}
        <div
          aria-hidden="true"
          className="rr-ambient-stage pointer-events-none fixed inset-0 -z-10 overflow-hidden"
        >
          <div
            className="absolute -top-36 -left-24 h-[580px] w-[580px] rounded-full opacity-70 blur-[110px]"
            style={{
              background:
                'radial-gradient(circle, rgba(30, 58, 110, 0.72) 0%, rgba(17, 29, 58, 0.32) 60%, transparent 100%)',
            }}
          />
          <div
            className="absolute top-6 -right-24 h-[520px] w-[520px] rounded-full opacity-60 blur-[110px]"
            style={{
              background:
                'radial-gradient(circle, rgba(188, 146, 78, 0.36) 0%, rgba(108, 82, 42, 0.16) 60%, transparent 100%)',
            }}
          />
          <div
            className="absolute top-[46%] left-[26%] h-[480px] w-[540px] rounded-full opacity-55 blur-[120px]"
            style={{
              background:
                'radial-gradient(circle, rgba(51, 78, 128, 0.34) 0%, rgba(24, 34, 56, 0.18) 65%, transparent 100%)',
            }}
          />
          <div
            className="absolute -bottom-28 right-[14%] h-[460px] w-[520px] rounded-full opacity-55 blur-[110px]"
            style={{
              background:
                'radial-gradient(circle, rgba(164, 128, 70, 0.28) 0%, rgba(30, 41, 59, 0.22) 65%, transparent 100%)',
            }}
          />
        </div>

        {/* Accessible Skip Link for keyboard & screen reader users */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-[#DFC085] focus:px-4 focus:py-2.5 focus:text-base focus:font-bold focus:text-[#0B0E14] focus:shadow-lg"
        >
          Skip to main content
        </a>

        {/* Apple Liquid Glass Floating Navigation Bar: strictly 3 zones */}
        <header className="sticky top-3 z-40 px-3 sm:px-6 pt-3">
          <div className="max-w-6xl mx-auto glass-topbar rounded-[22px] flex items-center justify-between gap-4 sm:gap-8 px-4 sm:px-5 py-2.5">
            <a
              href="#top"
              className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#F6F3EC] hc-text-reset whitespace-nowrap shrink-0"
            >
              FairMRP India
            </a>

            <nav
              aria-label="Page sections"
              className="hidden md:flex items-center gap-6 text-base font-semibold text-[#C8CCD6] hc-text-reset"
            >
              <a
                href="#upload-panel"
                className="hover:text-[#F6F3EC] hover:underline underline-offset-4 whitespace-nowrap shrink-0 transition-colors"
              >
                Upload Photos
              </a>
              <a
                href="#rules-guide"
                className="hover:text-[#F6F3EC] hover:underline underline-offset-4 whitespace-nowrap shrink-0 transition-colors"
              >
                MRP Rules
              </a>
              <a
                href="#results-panel"
                className="hover:text-[#F6F3EC] hover:underline underline-offset-4 whitespace-nowrap shrink-0 transition-colors"
              >
                Complaint Draft
              </a>
            </nav>

            <motion.button
              type="button"
              whileHover={{ y: -0.5 }}
              whileTap={{ scale: 0.96 }}
              transition={APPLE_SPRING}
              aria-expanded={isA11yOpen}
              aria-controls="a11y-drawer"
              onClick={() => setIsA11yOpen((prev) => !prev)}
              className={`min-h-[44px] inline-flex items-center justify-center gap-2 rounded-[14px] px-4 py-2 text-base font-bold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#DFC085] transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                isA11yOpen || activeA11yCount > 0
                  ? 'glass-primary-btn'
                  : 'glass-button'
              }`}
            >
              <PersonStanding className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>
                Accessibility{activeA11yCount > 0 ? ` (${activeA11yCount})` : ''}
              </span>
            </motion.button>
          </div>
        </header>

        <main
          id="main-content"
          className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-10 space-y-6"
        >
          {/* Expandable Frosted Accessibility Drawer */}
          <AccessibilityPanel
            isOpen={isA11yOpen}
            prefs={a11yPrefs}
            isSpeaking={isSpeaking}
            speechSupported={speechSupported}
            onUpdatePrefs={setA11yPrefs}
            onReadAloud={handleReadPageOrVerdict}
            onStopSpeaking={stopSpeaking}
            onClose={() => setIsA11yOpen(false)}
          />

          {/* Hero Headline Block */}
          <motion.div
            id="top"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={APPLE_SPRING}
            className="flex flex-col md:flex-row md:items-end justify-between gap-4"
          >
            <div className="max-w-3xl space-y-2">
              <h1
                className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#F6F3EC] hc-text-reset leading-tight"
                style={{ textWrap: 'balance' }}
              >
                Spot illegal MRP overcharges and cooling fees in seconds
              </h1>
              <p className="text-base sm:text-lg text-[#D2D6DF] hc-text-reset leading-relaxed">
                Snap or upload the product&apos;s printed MRP label and your shop bill. We
                check Indian Legal Metrology rules, calculate the exact extra charge, and
                write a ready-to-send National Consumer Helpline complaint.
              </p>
              <p className="text-sm sm:text-base font-medium text-[#DFC085] hc-text-reset">
                No personal info collected · Works at retail shops, highways, trains, and
                airports
              </p>
            </div>

            {(mrpImage || billImage || result || errorMessage) && (
              <motion.button
                type="button"
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                whileTap={{ scale: 0.96 }}
                transition={APPLE_SPRING}
                onClick={handleReset}
                className="min-h-[44px] self-start md:self-auto inline-flex items-center justify-center gap-2 rounded-xl glass-button px-4 py-2.5 text-base font-bold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#DFC085] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
                Start Over
              </motion.button>
            )}
          </motion.div>

          {/* Single-Screen 2-Column Workspace */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            {/* Left Column: Photo Inputs & Submit */}
            <form
              id="upload-panel"
              onSubmit={handleAnalyze}
              className="lg:col-span-5 space-y-4"
              noValidate
            >
              <PhotoUploadCard
                stepNumber="Step 1"
                title="Photo of MRP Label"
                hint="Show the printed Maximum Retail Price (MRP) on the bottle, packet, or box."
                imageDataUrl={mrpImage}
                imageAlt="Uploaded photo of product MRP label"
                snapAriaLabel="Snap photo of MRP label"
                uploadAriaLabel="Upload photo of MRP label"
                removeAriaLabel="Remove MRP label photo"
                onImageChange={(img) => {
                  setMrpImage(img);
                  setErrorMessage(null);
                }}
              />

              <PhotoUploadCard
                stepNumber="Step 2"
                title="Photo of Shop Bill"
                hint="Show the receipt, UPI screen, or paper bill showing what you paid."
                imageDataUrl={billImage}
                imageAlt="Uploaded photo of shop bill or receipt"
                snapAriaLabel="Snap photo of shop bill"
                uploadAriaLabel="Upload photo of shop bill"
                removeAriaLabel="Remove shop bill photo"
                onImageChange={(img) => {
                  setBillImage(img);
                  setErrorMessage(null);
                }}
              />

              {/* Single-photo toggle + non-personal shop context */}
              <div className="glass-surface rounded-[24px] p-4 sm:p-5 space-y-4">
                <label className="flex items-start gap-3 min-h-[44px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={singlePhotoShowsBoth}
                    onChange={(e) => {
                      setSinglePhotoShowsBoth(e.target.checked);
                      setErrorMessage(null);
                    }}
                    className="mt-1 h-5 w-5 rounded border-white/30 accent-[#DFC085] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#DFC085] shrink-0"
                  />
                  <span className="text-base font-medium text-[#E5E2DA] hc-text-reset">
                    One photo already shows both the MRP label and the bill
                  </span>
                </label>

                <div>
                  <label
                    htmlFor="purchase-context"
                    className="block text-base font-bold text-[#F6F3EC] hc-text-reset mb-1.5"
                  >
                    Where did you buy this? (Optional)
                  </label>
                  <select
                    id="purchase-context"
                    value={purchaseContext}
                    onChange={(e) => setPurchaseContext(e.target.value as PurchaseContext)}
                    className="w-full min-h-[48px] rounded-xl glass-inset px-3.5 py-2.5 text-base font-medium text-[#F6F3EC] focus:border-[#DFC085] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#DFC085]"
                  >
                    {Object.entries(PURCHASE_CONTEXT_LABELS).map(([value, label]) => (
                      <option key={value} value={value} className="bg-[#121620] text-[#F6F3EC]">
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <AnimatePresence>
                {errorMessage && (
                  <motion.div
                    role="alert"
                    initial={{ opacity: 0, y: -6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.98 }}
                    transition={APPLE_SPRING}
                    className="hc-surface-box rounded-2xl border border-red-400/40 bg-[#2B1216]/90 backdrop-blur-md p-4 flex items-start gap-3 text-red-100 hc-text-reset"
                  >
                    <AlertCircle className="w-6 h-6 text-red-300 shrink-0 mt-0.5" aria-hidden="true" />
                    <p className="text-base font-semibold">{errorMessage}</p>
                  </motion.div>
                )}
              </AnimatePresence>

              <motion.button
                type="submit"
                disabled={isAnalyzing}
                whileHover={isAnalyzing ? undefined : { y: -1 }}
                whileTap={isAnalyzing ? undefined : { scale: 0.98 }}
                transition={APPLE_SPRING}
                className="w-full min-h-[54px] inline-flex items-center justify-center gap-2.5 rounded-2xl glass-primary-btn px-6 py-3.5 text-lg font-extrabold disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#DFC085] transition-all cursor-pointer"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin shrink-0" aria-hidden="true" />
                    Checking MRP Rules...
                  </>
                ) : (
                  'Check Price & Draft Complaint'
                )}
              </motion.button>

              {/* Sample Case Loader for instant trying */}
              <div className="glass-surface rounded-[24px] p-4 sm:p-5 space-y-3">
                <div>
                  <p className="text-base font-bold text-[#F6F3EC] hc-text-reset">
                    No photos handy? Try an example
                  </p>
                  <p className="text-sm text-[#C8CCD6] hc-text-reset">
                    Loads sample MRP &amp; bill images so you can test the check right away.
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-2.5">
                  {SAMPLE_CASES.map((sample) => (
                    <motion.button
                      key={sample.id}
                      type="button"
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.98 }}
                      transition={APPLE_SPRING}
                      onClick={() => handleLoadSample(sample)}
                      className="min-h-[48px] text-left rounded-[16px] glass-button px-4 py-3 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#DFC085] transition-all cursor-pointer"
                    >
                      <span className="block text-base font-bold text-[#F6F3EC] hc-text-reset">
                        {sample.label}
                      </span>
                      <span className="block text-sm text-[#C8CCD6] hc-text-reset">
                        {sample.shortDescription}
                      </span>
                    </motion.button>
                  ))}
                </div>
              </div>
            </form>

            {/* Right Column: Rules Guide / Loading / Results & Complaint */}
            <div id="results-panel" ref={resultsRef} className="lg:col-span-7 space-y-5">
              <AnimatePresence mode="wait">
                {isAnalyzing && (
                  <motion.div
                    key="loading"
                    role="status"
                    aria-live="polite"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={APPLE_SPRING}
                    className="glass-surface rounded-[24px] p-6 sm:p-8 space-y-3"
                  >
                    <div className="flex items-center gap-3">
                      <Loader2
                        className="w-7 h-7 text-[#DFC085] hc-text-reset animate-spin shrink-0"
                        aria-hidden="true"
                      />
                      <h2 className="text-xl font-bold text-[#F6F3EC] hc-text-reset">
                        Checking your photos against Indian MRP rules...
                      </h2>
                    </div>
                    <p className="text-base text-[#C8CCD6] hc-text-reset">
                      Reading the printed MRP, checking the bill total for hidden cooling or
                      service charges, and inspecting for sticker tampering.
                    </p>
                  </motion.div>
                )}

                {!isAnalyzing && result && (
                  <motion.div
                    key="results"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="space-y-5"
                  >
                    <VerdictPanel
                      result={result}
                      isSpeaking={isSpeaking}
                      speechSupported={speechSupported}
                      onReadVerdict={() => speakText(buildSpokenVerdictScript(result))}
                      onStopSpeaking={stopSpeaking}
                    />
                    <ComplaintDraft initialDraft={result.complaintDraft} />
                  </motion.div>
                )}

                {!isAnalyzing && !result && (
                  <motion.section
                    key="guide"
                    id="rules-guide"
                    aria-labelledby="rules-heading"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={APPLE_SPRING}
                    className="glass-surface rounded-[24px] p-5 sm:p-6 space-y-5"
                  >
                    <div className="flex items-start gap-3">
                      <ShieldCheck
                        className="w-7 h-7 text-[#DFC085] hc-text-reset shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <div>
                        <h2
                          id="rules-heading"
                          className="text-xl sm:text-2xl font-extrabold text-[#F6F3EC] hc-text-reset"
                        >
                          Know Your Rights Under Indian MRP Law
                        </h2>
                        <p className="mt-1 text-base text-[#C8CCD6] hc-text-reset">
                          Your verdict, rupee calculation, and National Consumer Helpline
                          complaint will appear right here.
                        </p>
                      </div>
                    </div>

                    <ol className="space-y-3">
                      <li className="rounded-[16px] glass-inset p-4">
                        <p className="text-base font-bold text-[#F6F3EC] hc-text-reset">
                          01. Never pay more than the printed MRP
                        </p>
                        <p className="mt-1 text-base text-[#C8CCD6] hc-text-reset">
                          Shops on highways, railway platforms, bus stands, malls, and airports
                          cannot charge extra over the Maximum Retail Price on packaged items.
                        </p>
                      </li>
                      <li className="rounded-[16px] glass-inset p-4">
                        <p className="text-base font-bold text-[#F6F3EC] hc-text-reset">
                          02. Extra &ldquo;cooling&rdquo; or &ldquo;fridge&rdquo; charges are
                          illegal
                        </p>
                        <p className="mt-1 text-base text-[#C8CCD6] hc-text-reset">
                          Retailers cannot add ₹5 or ₹10 for chilling a water bottle, cold
                          drink, or milk packet. Chilling cost is already covered inside MRP.
                        </p>
                      </li>
                      <li className="rounded-[16px] glass-inset p-4">
                        <p className="text-base font-bold text-[#F6F3EC] hc-text-reset">
                          03. Scratched or double MRP stickers are against the law
                        </p>
                        <p className="mt-1 text-base text-[#C8CCD6] hc-text-reset">
                          Pasting a higher price tag over the factory-printed MRP or blacking
                          it out with a marker violates Legal Metrology Rules.
                        </p>
                      </li>
                    </ol>

                    <div className="rounded-[16px] glass-inset p-4 text-base text-[#E5E2DA] hc-text-reset">
                      <p className="font-bold text-[#F6F3EC] hc-text-reset">
                        National Consumer Helpline (India)
                      </p>
                      <p className="mt-1">
                        Call <span className="font-mono-num font-bold text-[#DFC085] hc-text-reset">1915</span> · WhatsApp{' '}
                        <span className="font-mono-num font-bold text-[#DFC085] hc-text-reset">8800001915</span> · Online at{' '}
                        <a
                          href="https://consumerhelpline.gov.in/"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-[#DFC085] hc-text-reset underline underline-offset-4 hover:text-[#eed6a4]"
                        >
                          consumerhelpline.gov.in
                        </a>
                      </p>
                    </div>
                  </motion.section>
                )}
              </AnimatePresence>

              {/* Mandatory AI accuracy & privacy note */}
              <aside
                aria-label="Important accuracy and privacy notice"
                className="glass-surface rounded-[24px] p-4 sm:p-5 flex items-start gap-3"
              >
                <Info className="w-6 h-6 text-[#DFC085] hc-text-reset shrink-0 mt-0.5" aria-hidden="true" />
                <div className="text-base text-[#C8CCD6] hc-text-reset space-y-1">
                  <p className="font-bold text-[#F6F3EC] hc-text-reset">
                    Note: AI can make mistakes.
                  </p>
                  <p>
                    Blurry photos or crumpled bills can be misread. Always check the printed
                    MRP, bill amount, and shop details yourself before sending a complaint.
                    This tool does not ask for or store your name, phone number, or personal
                    details.
                  </p>
                </div>
              </aside>
            </div>
          </div>
        </main>
      </div>
    </MotionConfig>
  );
}
