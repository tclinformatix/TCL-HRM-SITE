import { describe, expect, it } from 'vitest';
import { runDeductionWaterfall } from '../deductionWaterfall';

// The same cases as HRM's tests/service_payroll/test_deduction_policy_v2.py
// (StagedWaterfallTests): the sheet's live figures must match what the server saves.

describe('deduction waterfall, policy v2', () => {
    it('spends the salary TDS first, then mess, other, loan, advance', () => {
        const r = runDeductionWaterfall({
            gross: 10000,
            regular: [['Provident Fund', 1000], ['Mess Fooding', 2000]],
            tax: 3000,
            loan: [['Personal Loan', 2000]],
            advance: 1000,
        });
        expect(r.net).toBe(1000);
        expect(r.paid.tax).toEqual({ 'Monthly Tax': 3000 });
        expect(r.paid.regular).toEqual({ 'Mess Fooding': 2000, 'Provident Fund': 1000 });
    });

    it('carries every later family whole once the salary runs out mid-TDS', () => {
        const r = runDeductionWaterfall({
            gross: 2000,
            regular: [['Mess Fooding', 2000]],
            tax: 3000,
            loan: [['Personal Loan', 500]],
            advance: 400,
        });
        expect(r.paid.tax['Monthly Tax']).toBe(2000);
        expect(r.carriedOut).toEqual({
            'Outstanding Monthly Tax Deduction From Salary': 1000,
            'Outstanding Mess Fooding': 2000,
            'Outstanding Personal Loan': 500,
            'Outstanding Advance Recovery': 400,
        });
        expect(r.carriedFamilies['Outstanding Mess Fooding']).toBe('MESS');
    });

    it('collects a carried advance before the current one', () => {
        const r = runDeductionWaterfall({
            gross: 5000,
            advance: 4000,
            arrears: { ADVANCE: [['Outstanding Advance Recovery', 3000]] },
        });
        expect(r.collected.ADVANCE).toEqual({ 'Paid Outstanding Advance Recovery': 3000 });
        expect(r.paid.advance['Advance Recovery']).toBe(2000);
        expect(r.carriedOut).toEqual({ 'Outstanding Advance Recovery': 2000 });
        expect(r.net).toBe(0);
    });

    it('latches on a part-paid arrear so the current amount is carried whole', () => {
        const r = runDeductionWaterfall({
            gross: 1000,
            tax: 500,
            regular: [['Mess Fooding', 100]],
            arrears: { TAX: [['Outstanding Monthly Tax Deduction From Salary', 1500]] },
        });
        expect(r.collected.TAX).toEqual({ 'Paid Outstanding Monthly Tax Deduction From Salary': 1000 });
        expect(r.paid.tax).toEqual({});
        expect(r.carriedOut['Outstanding Monthly Tax Deduction From Salary']).toBe(500);
        expect(r.carriedOut['Outstanding Mess Fooding']).toBe(100);
    });

    it('collects no later arrear when a deduction exactly exhausts the salary', () => {
        const r = runDeductionWaterfall({
            gross: 3000,
            tax: 3000,
            arrears: { MESS: [['Outstanding Mess Fooding', 500]] },
        });
        expect(r.collected).toEqual({});
    });
});

describe('deduction waterfall, policy v1', () => {
    it('collects every arrear after the current deductions', () => {
        const r = runDeductionWaterfall({
            gross: 5000,
            version: 1,
            advance: 4000,
            arrears: { ADVANCE: [['Outstanding Advance Recovery', 3000]] },
        });
        expect(r.paid.advance['Advance Recovery']).toBe(4000);
        expect(r.collected.ADVANCE).toEqual({ 'Paid Outstanding Advance Recovery': 1000 });
    });

    it('keeps regular deductions before tax', () => {
        const r = runDeductionWaterfall({
            gross: 1000,
            version: 1,
            regular: [['Mess Fooding', 800]],
            tax: 500,
        });
        expect(r.paid.regular['Mess Fooding']).toBe(800);
        expect(r.paid.tax['Monthly Tax']).toBe(200);
    });
});
