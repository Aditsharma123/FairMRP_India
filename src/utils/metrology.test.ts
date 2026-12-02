import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateOverchargeSummary,
  evaluateLegalMetrologyViolations,
  buildNchComplaintDraft,
  validatePhotoSubmission,
  formatINR,
} from './metrology';

test('calculateOverchargeSummary computes exact rupee difference and percentage', () => {
  const math = calculateOverchargeSummary(20, 35, 0);
  assert.equal(math.mrp, 20);
  assert.equal(math.billedAmount, 35);
  assert.equal(math.overchargeAmount, 15);
  assert.equal(math.overchargePercent, 75);
  assert.equal(math.isOvercharged, true);
});

test('calculateOverchargeSummary handles compliant price and discounts without negative overcharge', () => {
  const exact = calculateOverchargeSummary(40, 40, 0);
  assert.equal(exact.overchargeAmount, 0);
  assert.equal(exact.isOvercharged, false);

  const discounted = calculateOverchargeSummary(100, 85, 0);
  assert.equal(discounted.overchargeAmount, 0);
  assert.equal(discounted.isOvercharged, false);
});

test('calculateOverchargeSummary handles missing values safely', () => {
  const missing = calculateOverchargeSummary(null, 50, 10);
  assert.equal(missing.mrp, null);
  assert.equal(missing.overchargeAmount, 0);
  assert.equal(missing.isOvercharged, false);
  assert.equal(formatINR(missing.mrp), 'Not readable');
});

test('evaluateLegalMetrologyViolations catches overcharge, cooling fee, and tampered sticker', () => {
  const math = calculateOverchargeSummary(40, 50, 10);
  const violations = evaluateLegalMetrologyViolations({
    math,
    stickerTampered: true,
    tamperingNotes: 'Black marker scratched over original ₹40 MRP.',
    extraFeeLabel: 'Cooling Charge',
  });

  assert.equal(violations.length, 3);
  assert.deepEqual(
    violations.map((v) => v.code),
    ['MRP_OVERCHARGE', 'COOLING_FEE', 'TAMPERED_STICKER'],
  );
});

test('buildNchComplaintDraft includes exact INR math and excludes personal info placeholders', () => {
  const math = calculateOverchargeSummary(20, 35, 0);
  const violations = evaluateLegalMetrologyViolations({
    math,
    stickerTampered: false,
  });

  const draft = buildNchComplaintDraft({
    itemName: '1L Packaged Drinking Water',
    shopName: 'Highway Refreshments',
    shopLocation: 'NH-48 Toll Plaza',
    billDate: '02 Dec 2026',
    purchaseContext: 'highway_stall',
    math,
    extraFeeLabel: '',
    stickerTampered: false,
    tamperingNotes: '',
    violations,
  });

  assert.match(draft, /Printed MRP: ₹20/);
  assert.match(draft, /Amount Charged on Bill: ₹35/);
  assert.match(draft, /Extra Amount Overcharged: ₹15/);
  assert.match(draft, /Rule 18\(2\)/);
  assert.doesNotMatch(draft, /Aadhaar|Phone:|Email:/i);
});

test('validatePhotoSubmission enforces both photos unless single-photo checkbox is enabled', () => {
  assert.equal(
    validatePhotoSubmission({
      mrpImage: null,
      billImage: null,
      singlePhotoShowsBoth: false,
    }).valid,
    false,
  );
  assert.equal(
    validatePhotoSubmission({
      mrpImage: 'data:image/png;base64,abc',
      billImage: null,
      singlePhotoShowsBoth: false,
    }).valid,
    false,
  );
  assert.equal(
    validatePhotoSubmission({
      mrpImage: 'data:image/png;base64,abc',
      billImage: null,
      singlePhotoShowsBoth: true,
    }).valid,
    true,
  );
  assert.equal(
    validatePhotoSubmission({
      mrpImage: 'data:image/png;base64,abc',
      billImage: 'data:image/png;base64,def',
      singlePhotoShowsBoth: false,
    }).valid,
    true,
  );
});
