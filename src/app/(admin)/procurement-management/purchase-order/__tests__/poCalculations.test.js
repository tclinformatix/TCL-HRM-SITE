import { describe, it, expect } from 'vitest';
import {
  ADJUSTMENT_ADD,
  ADJUSTMENT_DEDUCT,
  adjustmentTotals,
  computeApiLine,
  computeLine,
  computePoTotals,
  formatPct,
  grandTotalFrom,
  isInItemCost,
  rateMix,
  round3,
  sameRate,
  sumLines,
} from '../utils/poCalculations';

describe('poCalculations (PR 4B Decimal HALF_UP invariants)', () => {
  it('rounds HALF_UP using exact BigInt thousandths even on float half-ties', () => {
    expect(round3(10.0005)).toBe(10.001);
    expect(round3(10.0004)).toBe(10);

    // Documented large-number tie: 26,720,781.97 × 15% = 4,008,117.2955 -> HALF_UP .296
    const line = computeLine({
      qty: 1,
      unitPrice: '26720781.970',
      vatPct: '15.000',
      aitPct: '0.000',
      discount: '0.000',
    });
    expect(line.vat).toBe(4008117.296);
    expect(line.total).toBe(30728899.266);
  });

  it('computes line gross, discount, taxable, VAT(+), AIT(-), and line total accurately', () => {
    const res = computeLine({
      qty: 4,
      unitPrice: 250,
      vatPct: 15,
      aitPct: 5,
      discount: 100,
    });
    // gross=1000, disc=100 -> taxable=900 -> vat=135, ait=45 -> total = 900 + 135 - 45 = 990
    expect(res).toEqual({
      gross: 1000,
      taxable: 900,
      vatPct: 15,
      aitPct: 5,
      vat: 135,
      ait: 45,
      discount: 100,
      total: 990,
    });

    expect(
      computeApiLine({
        ordered_quantity: '2.000',
        unit_price: '500.000',
        value_added_tax_percentage: '10.000',
        advance_income_tax_percentage: '2.000',
        discount_amount: '50.000',
      }).total
    ).toBe(1026);
  });

  it('aggregates lines, in_item_cost adjustments, and grand total cleanly', () => {
    const l1 = computeLine({ qty: 2, unitPrice: 100, vatPct: 15, aitPct: 5, discount: 0 });
    const l2 = computeLine({ qty: 1, unitPrice: 300, vatPct: 7.5, aitPct: 0, discount: 50 });
    const summed = sumLines([l1, l2]);
    // l1: 200 + 30 - 10 = 220; l2: 250 + 18.75 = 268.75 -> total = 488.75
    expect(summed.total).toBe(488.75);

    const adjustments = [
      { direction: ADJUSTMENT_ADD, amount: 40, in_item_cost: true },
      { direction: ADJUSTMENT_ADD, amount: 15, in_item_cost: false },
      { direction: ADJUSTMENT_DEDUCT, amount: 20 }, // undefined defaults to in_item_cost: true
    ];
    expect(isInItemCost({ in_item_cost: undefined })).toBe(true);
    expect(isInItemCost({ in_item_cost: false })).toBe(false);

    expect(adjustmentTotals(adjustments)).toEqual({
      added: 55,
      deducted: 20,
      net: 35,
    });
    expect(adjustmentTotals(adjustments, true)).toEqual({
      added: 40,
      deducted: 20,
      net: 20,
    });
    expect(adjustmentTotals(adjustments, false)).toEqual({
      added: 15,
      deducted: 0,
      net: 15,
    });

    expect(grandTotalFrom(488.75, adjustments)).toBe(523.75);

    const po = computePoTotals([l1, l2], { adjustments });
    expect(po.linesTotal).toBe(488.75);
    expect(po.grandTotal).toBe(523.75);
    expect(po.effectiveVatPct).toBeCloseTo((48.75 / 450) * 100, 5);
    expect(po.effectiveAitPct).toBeCloseTo((10 / 450) * 100, 5);
  });

  it('builds rateMix, compares rates at 3 dp, and trims trailing zeros with formatPct', () => {
    expect(sameRate('15.000', 15)).toBe(true);
    expect(sameRate('7.500', '7.5')).toBe(true);
    expect(sameRate('7.500', '7.501')).toBe(false);

    expect(formatPct('15.000')).toBe('15%');
    expect(formatPct('7.500')).toBe('7.5%');
    expect(formatPct('2.125')).toBe('2.125%');

    expect(
      rateMix(
        [
          { value_added_tax_percentage: '15.000' },
          { value_added_tax_percentage: '7.500' },
          { value_added_tax_percentage: '15' },
        ],
        'value_added_tax_percentage'
      )
    ).toEqual([
      { rate: 15, count: 2 },
      { rate: 7.5, count: 1 },
    ]);
  });
});
