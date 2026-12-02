import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_A11Y_PREFS,
  normalizeA11yPrefs,
  getRootFontSizePercent,
  buildSpokenVerdictScript,
  countActiveA11yFeatures,
} from './accessibility';
import type { MetrologyAnalysisResult } from './metrology';

test('normalizeA11yPrefs sanitizes invalid inputs to safe defaults', () => {
  assert.deepEqual(normalizeA11yPrefs(null), DEFAULT_A11Y_PREFS);
  assert.deepEqual(
    normalizeA11yPrefs({ textSize: 'huge', highContrast: 1, reduceMotion: true }),
    {
      textSize: 'normal',
      highContrast: true,
      dyslexiaSpacing: false,
      reduceMotion: true,
      autoReadVerdict: false,
    },
  );
  assert.deepEqual(
    normalizeA11yPrefs({ textSize: 'xl', dyslexiaSpacing: true, autoReadVerdict: true }),
    {
      textSize: 'xl',
      highContrast: false,
      dyslexiaSpacing: true,
      reduceMotion: false,
      autoReadVerdict: true,
    },
  );
});

test('getRootFontSizePercent scales cleanly for normal, large, and xl', () => {
  assert.equal(getRootFontSizePercent('normal'), '100%');
  assert.equal(getRootFontSizePercent('large'), '114%');
  assert.equal(getRootFontSizePercent('xl'), '128%');
});

test('countActiveA11yFeatures counts non-default accessibility toggles accurately', () => {
  assert.equal(countActiveA11yFeatures(DEFAULT_A11Y_PREFS), 0);
  assert.equal(
    countActiveA11yFeatures({
      textSize: 'large',
      highContrast: true,
      dyslexiaSpacing: false,
      reduceMotion: true,
      autoReadVerdict: false,
    }),
    3,
  );
});

test('buildSpokenVerdictScript generates clear plain-English speech with rupee amounts', () => {
  const sampleResult: MetrologyAnalysisResult = {
    verdict: 'VIOLATION',
    headline: 'Illegal Overcharge Found: ₹10 extra',
    summary: 'Shop added an illegal cooling charge.',
    itemName: 'Cola 500ml',
    shopName: 'Kiosk 3',
    shopLocation: 'New Delhi Station',
    billDate: '02-12-2026',
    extraFeeLabel: 'Cooling Charge',
    stickerTampered: false,
    tamperingNotes: '',
    math: {
      mrp: 40,
      billedAmount: 50,
      coolingOrExtraFee: 10,
      overchargeAmount: 10,
      overchargePercent: 25,
      isOvercharged: true,
    },
    violations: [
      {
        code: 'COOLING_FEE',
        title: 'Illegal extra charge: ₹10 (Cooling Charge)',
        plainEnglishRule: 'Cooling fees are illegal.',
        legalReference: 'Rule 18(2)',
      },
    ],
    complaintDraft: '...',
    confidenceNote: '',
  };

  const script = buildSpokenVerdictScript(sampleResult);
  assert.match(script, /Printed MRP is 40 rupees/);
  assert.match(script, /Bill charged you 50 rupees/);
  assert.match(script, /Extra overcharge is 10 rupees/);
  assert.match(script, /AI can make mistakes/);
});
