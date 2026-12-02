import type { MetrologyAnalysisResult } from './metrology';

export type TextSizeOption = 'normal' | 'large' | 'xl';

export interface AccessibilityPrefs {
  textSize: TextSizeOption;
  highContrast: boolean;
  dyslexiaSpacing: boolean;
  reduceMotion: boolean;
  autoReadVerdict: boolean;
}

export const DEFAULT_A11Y_PREFS: AccessibilityPrefs = {
  textSize: 'normal',
  highContrast: false,
  dyslexiaSpacing: false,
  reduceMotion: false,
  autoReadVerdict: false,
};

export const A11Y_STORAGE_KEY = 'fairmrp_a11y_v1';

export function normalizeA11yPrefs(raw: unknown): AccessibilityPrefs {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_A11Y_PREFS };
  }
  const obj = raw as Partial<AccessibilityPrefs>;
  const textSize: TextSizeOption =
    obj.textSize === 'large' || obj.textSize === 'xl' ? obj.textSize : 'normal';

  return {
    textSize,
    highContrast: Boolean(obj.highContrast),
    dyslexiaSpacing: Boolean(obj.dyslexiaSpacing),
    reduceMotion: Boolean(obj.reduceMotion),
    autoReadVerdict: Boolean(obj.autoReadVerdict),
  };
}

export function getRootFontSizePercent(textSize: TextSizeOption): string {
  switch (textSize) {
    case 'large':
      return '114%';
    case 'xl':
      return '128%';
    case 'normal':
    default:
      return '100%';
  }
}

export function formatRupeesForSpeech(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) {
    return 'not readable';
  }
  const rounded = Math.round((amount + Number.EPSILON) * 100) / 100;
  return `${rounded} rupees`;
}

export function buildSpokenVerdictScript(result: MetrologyAnalysisResult): string {
  const parts: string[] = [];

  if (result.verdict === 'VIOLATION') {
    parts.push(`Alert. ${result.headline}.`);
  } else if (result.verdict === 'COMPLIANT') {
    parts.push('Fair price check passed. Price matches printed MRP.');
  } else {
    parts.push('Needs manual verification.');
  }

  parts.push(
    `Printed MRP is ${formatRupeesForSpeech(result.math.mrp)}. Bill charged you ${formatRupeesForSpeech(result.math.billedAmount)}.`,
  );

  if (result.math.isOvercharged) {
    parts.push(
      `Extra overcharge is ${formatRupeesForSpeech(result.math.overchargeAmount)}, which is ${result.math.overchargePercent} percent above MRP.`,
    );
  }

  if (result.summary) {
    parts.push(result.summary);
  }

  if (result.violations.length > 0) {
    parts.push(
      `Rules broken: ${result.violations.map((v) => v.title).join('. ')}.`,
    );
  }

  parts.push('Note: AI can make mistakes. Always verify the printed MRP and bill yourself.');

  return parts.join(' ');
}

export function countActiveA11yFeatures(prefs: AccessibilityPrefs): number {
  let count = 0;
  if (prefs.textSize !== 'normal') count += 1;
  if (prefs.highContrast) count += 1;
  if (prefs.dyslexiaSpacing) count += 1;
  if (prefs.reduceMotion) count += 1;
  if (prefs.autoReadVerdict) count += 1;
  return count;
}
