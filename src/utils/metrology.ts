export type PurchaseContext =
  | 'retail_shop'
  | 'highway_stall'
  | 'railway_bus_hub'
  | 'airport_mall'
  | 'cinema_event';

export type VerdictCode =
  | 'VIOLATION'
  | 'COMPLIANT'
  | 'UNCLEAR';

export interface OverchargeMath {
  mrp: number | null;
  billedAmount: number | null;
  coolingOrExtraFee: number;
  overchargeAmount: number;
  overchargePercent: number;
  isOvercharged: boolean;
}

export interface ViolationDetail {
  code: 'MRP_OVERCHARGE' | 'COOLING_FEE' | 'TAMPERED_STICKER' | 'UNCLEAR_EVIDENCE';
  title: string;
  plainEnglishRule: string;
  legalReference: string;
}

export interface MetrologyAnalysisResult {
  verdict: VerdictCode;
  headline: string;
  summary: string;
  itemName: string;
  shopName: string;
  shopLocation: string;
  billDate: string;
  extraFeeLabel: string;
  stickerTampered: boolean;
  tamperingNotes: string;
  math: OverchargeMath;
  violations: ViolationDetail[];
  complaintDraft: string;
  confidenceNote: string;
}

export const PURCHASE_CONTEXT_LABELS: Record<PurchaseContext, string> = {
  retail_shop: 'Local Retail Shop / Kirana',
  highway_stall: 'Highway Dhaba / Fuel Station',
  railway_bus_hub: 'Railway Station / Bus Stand',
  airport_mall: 'Airport / Shopping Mall',
  cinema_event: 'Cinema Hall / Event Venue',
};

export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatINR(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return 'Not readable';
  }
  const rounded = roundCurrency(value);
  const hasDecimals = Math.abs(rounded - Math.round(rounded)) > 0.001;
  return `₹${rounded.toLocaleString('en-IN', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
}

export function calculateOverchargeSummary(
  mrpInput: number | null | undefined,
  billedInput: number | null | undefined,
  coolingOrExtraFeeInput: number | null | undefined = 0,
): OverchargeMath {
  const mrp =
    typeof mrpInput === 'number' && Number.isFinite(mrpInput) && mrpInput > 0
      ? roundCurrency(mrpInput)
      : null;
  const billedAmount =
    typeof billedInput === 'number' && Number.isFinite(billedInput) && billedInput >= 0
      ? roundCurrency(billedInput)
      : null;
  const coolingOrExtraFee =
    typeof coolingOrExtraFeeInput === 'number' &&
    Number.isFinite(coolingOrExtraFeeInput) &&
    coolingOrExtraFeeInput > 0
      ? roundCurrency(coolingOrExtraFeeInput)
      : 0;

  if (mrp === null || billedAmount === null) {
    return {
      mrp,
      billedAmount,
      coolingOrExtraFee,
      overchargeAmount: 0,
      overchargePercent: 0,
      isOvercharged: false,
    };
  }

  const rawDiff = roundCurrency(billedAmount - mrp);
  const overchargeAmount = rawDiff > 0 ? rawDiff : 0;
  const overchargePercent =
    overchargeAmount > 0 ? Math.round((overchargeAmount / mrp) * 1000) / 10 : 0;

  return {
    mrp,
    billedAmount,
    coolingOrExtraFee,
    overchargeAmount,
    overchargePercent,
    isOvercharged: overchargeAmount > 0,
  };
}

export function evaluateLegalMetrologyViolations(params: {
  math: OverchargeMath;
  stickerTampered: boolean;
  tamperingNotes?: string;
  extraFeeLabel?: string;
  isUnpackedServedFood?: boolean;
}): ViolationDetail[] {
  const violations: ViolationDetail[] = [];

  if (params.isUnpackedServedFood) {
    return violations;
  }

  if (params.math.isOvercharged) {
    violations.push({
      code: 'MRP_OVERCHARGE',
      title: `Charged ${formatINR(params.math.overchargeAmount)} above printed MRP`,
      plainEnglishRule:
        'Under Indian law, no retail shop, highway stall, railway vendor, or airport counter can charge even ₹1 more than the Maximum Retail Price (MRP) printed on a packaged item. MRP already includes all taxes.',
      legalReference:
        'Rule 18(2) of the Legal Metrology (Packaged Commodities) Rules, 2011',
    });
  }

  if (params.math.coolingOrExtraFee > 0 || (params.extraFeeLabel && params.extraFeeLabel.trim().length > 0 && params.math.isOvercharged)) {
    const feeText =
      params.math.coolingOrExtraFee > 0
        ? `${formatINR(params.math.coolingOrExtraFee)} (${params.extraFeeLabel || 'cooling / chilling charge'})`
        : params.extraFeeLabel || 'extra service / cooling fee';
    violations.push({
      code: 'COOLING_FEE',
      title: `Illegal extra charge: ${feeText}`,
      plainEnglishRule:
        'Shops cannot add a separate "cooling charge", "fridge fee", or "service fee" on top of the printed MRP for packaged cold drinks, water bottles, or dairy items.',
      legalReference:
        'Section 36 of the Legal Metrology Act, 2009 & Rule 18(2), Packaged Commodities Rules, 2011',
    });
  }

  if (params.stickerTampered) {
    violations.push({
      code: 'TAMPERED_STICKER',
      title: 'Possible tampered, overwritten, or double MRP sticker',
      plainEnglishRule:
        params.tamperingNotes?.trim() ||
        'Covering, scratching out, smudging, or pasting a higher price sticker over the original factory-printed MRP is illegal.',
      legalReference:
        'Rule 18(3) & Rule 6 of the Legal Metrology (Packaged Commodities) Rules, 2011',
    });
  }

  return violations;
}

export function buildNchComplaintDraft(params: {
  itemName: string;
  shopName: string;
  shopLocation: string;
  billDate: string;
  purchaseContext: PurchaseContext;
  math: OverchargeMath;
  extraFeeLabel: string;
  stickerTampered: boolean;
  tamperingNotes: string;
  violations: ViolationDetail[];
}): string {
  const contextLabel = PURCHASE_CONTEXT_LABELS[params.purchaseContext];
  const item = params.itemName.trim() || 'Packaged product';
  const shop = params.shopName.trim() || 'Seller (see attached bill photo)';
  const location = params.shopLocation.trim() || contextLabel;
  const dateLine = params.billDate.trim() || 'Date shown on attached bill';

  const issueLines: string[] = [];
  if (params.math.isOvercharged) {
    issueLines.push(
      `- Charged ${formatINR(params.math.billedAmount)} instead of the printed MRP of ${formatINR(params.math.mrp)} (illegal overcharge of ${formatINR(params.math.overchargeAmount)}, or ${params.math.overchargePercent}% extra).`,
    );
  }
  if (params.math.coolingOrExtraFee > 0) {
    issueLines.push(
      `- Added an illegal extra fee of ${formatINR(params.math.coolingOrExtraFee)} (${params.extraFeeLabel || 'cooling / chilling charge'}) above MRP.`,
    );
  }
  if (params.stickerTampered) {
    issueLines.push(
      `- Suspected MRP sticker tampering / altered price label (${params.tamperingNotes.trim() || 'original MRP appears covered or overwritten'}).`,
    );
  }
  if (issueLines.length === 0) {
    issueLines.push(
      '- Possible unfair pricing or unclear MRP disclosure observed on the packaged product and bill.',
    );
  }

  const ruleCitations = Array.from(
    new Set(params.violations.map((v) => v.legalReference)),
  ).join('; ');

  return [
    'Subject: Complaint against illegal MRP overcharging under Legal Metrology Rules',
    '',
    'To the National Consumer Helpline (1915) / Legal Metrology Department,',
    '',
    'I would like to report an overcharging violation on a pre-packaged product:',
    `• Product: ${item}`,
    `• Seller / Shop Name: ${shop}`,
    `• Place / Transit Hub: ${location} (${contextLabel})`,
    `• Purchase Date: ${dateLine}`,
    `• Printed MRP: ${formatINR(params.math.mrp)}`,
    `• Amount Charged on Bill: ${formatINR(params.math.billedAmount)}`,
    `• Extra Amount Overcharged: ${formatINR(params.math.overchargeAmount)}`,
    '',
    'Details of Violation:',
    ...issueLines,
    '',
    ruleCitations
      ? `Applicable Law: ${ruleCitations}.`
      : 'Applicable Law: Legal Metrology Act, 2009 & Packaged Commodities Rules, 2011 (sale above MRP is prohibited).',
    '',
    'Requested Action:',
    '1. Refund of the overcharged amount.',
    '2. Inspection and strict action against the seller to prevent overcharging other shoppers and travelers.',
    '',
    'Evidence Attached: Photos of the product MRP label and the shop bill.',
  ].join('\n');
}

export function validatePhotoSubmission(params: {
  mrpImage: string | null;
  billImage: string | null;
  singlePhotoShowsBoth: boolean;
}): { valid: boolean; message: string } {
  if (params.singlePhotoShowsBoth) {
    if (!params.mrpImage && !params.billImage) {
      return {
        valid: false,
        message: 'Please add at least one clear photo showing both the MRP label and the bill.',
      };
    }
    return { valid: true, message: '' };
  }

  if (!params.mrpImage && !params.billImage) {
    return {
      valid: false,
      message: 'Please add a photo of the product MRP label and a photo of the shop bill.',
    };
  }
  if (!params.mrpImage) {
    return {
      valid: false,
      message:
        'Please add a photo of the product MRP label (or tick the box below if your bill photo already shows both).',
    };
  }
  if (!params.billImage) {
    return {
      valid: false,
      message:
        'Please add a photo of the shop bill (or tick the box below if your MRP photo already shows both).',
    };
  }
  return { valid: true, message: '' };
}
