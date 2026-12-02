import type { PurchaseContext } from './metrology';

export interface SampleCase {
  id: string;
  label: string;
  shortDescription: string;
  purchaseContext: PurchaseContext;
  generateImages: () => { mrpImage: string; billImage: string };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function renderWaterBottleMrpLabel(): string {
  const canvas = document.createElement('canvas');
  canvas.width = 720;
  canvas.height = 480;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e0f2fe';
  ctx.fillRect(0, 0, 720, 480);

  ctx.fillStyle = '#ffffff';
  drawRoundedRect(ctx, 48, 44, 624, 392, 20);
  ctx.fill();
  ctx.strokeStyle = '#0284c7';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = '#0369a1';
  ctx.fillRect(48, 44, 624, 84);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('AQUAPURE PACKAGED DRINKING WATER', 76, 98);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('NET QUANTITY: 1 LITRE (1000 ml)', 76, 182);

  ctx.fillStyle = '#334155';
  ctx.font = '22px monospace';
  ctx.fillText('BATCH NO: AP-2411B   PKD: 11/2026', 76, 232);
  ctx.fillText('BEST BEFORE 6 MONTHS FROM MANUFACTURE', 76, 268);

  ctx.fillStyle = '#fef08a';
  drawRoundedRect(ctx, 76, 304, 568, 96, 12);
  ctx.fill();
  ctx.strokeStyle = '#ca8a04';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 38px sans-serif';
  ctx.fillText('M.R.P. ₹ 20.00', 100, 355);
  ctx.font = '22px sans-serif';
  ctx.fillText('(Inclusive of all taxes)', 100, 386);

  return canvas.toDataURL('image/png');
}

function renderHighwayWaterBill(): string {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 560;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(0, 0, 640, 560);

  ctx.fillStyle = '#fffef9';
  ctx.fillRect(70, 32, 500, 496);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.strokeRect(70, 32, 500, 496);

  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'center';
  ctx.font = 'bold 28px monospace';
  ctx.fillText('NH-48 HIGHWAY REFRESHMENTS', 320, 90);
  ctx.font = '20px monospace';
  ctx.fillText('Near Kherki Daula Toll Plaza', 320, 124);
  ctx.fillText('Date: 02-12-2026   Bill #4182', 320, 156);

  ctx.textAlign = 'left';
  ctx.fillText('------------------------------------', 96, 196);
  ctx.font = 'bold 21px monospace';
  ctx.fillText('ITEM', 96, 232);
  ctx.textAlign = 'right';
  ctx.fillText('AMOUNT', 544, 232);

  ctx.textAlign = 'left';
  ctx.font = '20px monospace';
  ctx.fillText('------------------------------------', 96, 260);
  ctx.fillText('AquaPure Water 1L (x1)', 96, 304);
  ctx.textAlign = 'right';
  ctx.fillText('₹35.00', 544, 304);

  ctx.textAlign = 'left';
  ctx.fillText('------------------------------------', 96, 352);

  ctx.font = 'bold 26px monospace';
  ctx.fillText('TOTAL PAID:', 96, 408);
  ctx.textAlign = 'right';
  ctx.fillText('₹35.00', 544, 408);

  ctx.font = '19px monospace';
  ctx.fillStyle = '#475569';
  ctx.textAlign = 'center';
  ctx.fillText('CASH RECEIVED · THANK YOU', 320, 476);

  return canvas.toDataURL('image/png');
}

function renderTamperedColaMrpLabel(): string {
  const canvas = document.createElement('canvas');
  canvas.width = 720;
  canvas.height = 480;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#fee2e2';
  ctx.fillRect(0, 0, 720, 480);

  ctx.fillStyle = '#ffffff';
  drawRoundedRect(ctx, 48, 44, 624, 392, 20);
  ctx.fill();
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(48, 44, 624, 84);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 36px sans-serif';
  ctx.fillText('FIZZUP COLA · 500 ml PET BOTTLE', 76, 98);

  ctx.fillStyle = '#0f172a';
  ctx.font = '22px monospace';
  ctx.fillText('CARBONATED BEVERAGE · PKD 10/2026', 76, 180);

  ctx.fillStyle = '#f8fafc';
  drawRoundedRect(ctx, 76, 230, 568, 146, 12);
  ctx.fill();
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 36px sans-serif';
  ctx.fillText('M.R.P. ₹ 40.00', 100, 294);
  ctx.font = '21px sans-serif';
  ctx.fillText('(Incl. of all taxes)', 100, 336);

  // Tilted pasted white price sticker tampering over part of label
  ctx.save();
  ctx.translate(450, 286);
  ctx.rotate(-0.08);
  ctx.fillStyle = '#fef9c3';
  ctx.fillRect(-95, -42, 190, 84);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.strokeRect(-95, -42, 190, 84);
  ctx.fillStyle = '#b91c1c';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('NEW ₹50', 0, 12);
  ctx.restore();

  return canvas.toDataURL('image/png');
}

function renderRailwayCoolingFeeBill(): string {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 560;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(0, 0, 640, 560);

  ctx.fillStyle = '#fffef9';
  ctx.fillRect(70, 32, 500, 496);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.strokeRect(70, 32, 500, 496);

  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'center';
  ctx.font = 'bold 26px monospace';
  ctx.fillText('PLATFORM 3 EXPRESS KIOSK', 320, 88);
  ctx.font = '20px monospace';
  ctx.fillText('New Delhi Railway Station', 320, 120);
  ctx.fillText('Date: 02-12-2026   Rcpt #903', 320, 152);

  ctx.textAlign = 'left';
  ctx.fillText('------------------------------------', 96, 190);
  ctx.font = 'bold 21px monospace';
  ctx.fillText('ITEM', 96, 224);
  ctx.textAlign = 'right';
  ctx.fillText('AMOUNT', 544, 224);

  ctx.textAlign = 'left';
  ctx.font = '20px monospace';
  ctx.fillText('------------------------------------', 96, 250);
  ctx.fillText('FizzUp Cola 500ml (x1)', 96, 294);
  ctx.textAlign = 'right';
  ctx.fillText('₹40.00', 544, 294);

  ctx.textAlign = 'left';
  ctx.fillText('Cooling / Fridge Charge', 96, 336);
  ctx.textAlign = 'right';
  ctx.fillText('₹10.00', 544, 336);

  ctx.textAlign = 'left';
  ctx.fillText('------------------------------------', 96, 376);

  ctx.font = 'bold 26px monospace';
  ctx.fillText('TOTAL PAID:', 96, 430);
  ctx.textAlign = 'right';
  ctx.fillText('₹50.00', 544, 430);

  ctx.font = '19px monospace';
  ctx.fillStyle = '#475569';
  ctx.textAlign = 'center';
  ctx.fillText('UPI PAID · THANK YOU', 320, 484);

  return canvas.toDataURL('image/png');
}

export const SAMPLE_CASES: SampleCase[] = [
  {
    id: 'highway-water',
    label: 'Sample 1: ₹20 Water billed ₹35',
    shortDescription: 'Highway stall charging above printed MRP',
    purchaseContext: 'highway_stall',
    generateImages: () => ({
      mrpImage: renderWaterBottleMrpLabel(),
      billImage: renderHighwayWaterBill(),
    }),
  },
  {
    id: 'cooling-fee-cola',
    label: 'Sample 2: Cold Drink + ₹10 Cooling Fee',
    shortDescription: 'Railway kiosk with sticker & fridge charge',
    purchaseContext: 'railway_bus_hub',
    generateImages: () => ({
      mrpImage: renderTamperedColaMrpLabel(),
      billImage: renderRailwayCoolingFeeBill(),
    }),
  },
];
