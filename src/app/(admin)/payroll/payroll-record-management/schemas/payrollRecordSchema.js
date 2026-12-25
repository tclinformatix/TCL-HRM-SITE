import { z } from 'zod';

const nonNegativeNumber = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .transform((v) => (v === null || v === undefined ? '' : String(v).trim()))
  .refine((v) => v === '' || (Number.isFinite(Number(v)) && Number(v) >= 0), {
    message: 'Must be a valid non-negative number.',
  });

export const exportPayrollSchema = z.object({
  exportType: z.enum(['summary', 'statement']),
  exportFormat: z.enum(['pdf', 'excel']),
});

export const payrollRecordEditSchema = z.object({
  base_salary: nonNegativeNumber,
  total_allowances: nonNegativeNumber,
  total_overtime: nonNegativeNumber,
  total_bonuses: nonNegativeNumber,
  total_deductions: nonNegativeNumber,
  tax_deductions: nonNegativeNumber,
  loan_deductions: nonNegativeNumber,
  advance_deductions: nonNegativeNumber,
  total_working_days: nonNegativeNumber,
  days_worked: nonNegativeNumber,
  days_absent: nonNegativeNumber,
  days_on_leave: nonNegativeNumber,
  overtime_hours: nonNegativeNumber,
  remarks: z.string().optional().default(''),
});

const toNum = (val) => {
  if (val === '' || val === null || val === undefined) return 0;
  const trimmed = typeof val === 'string' ? val.trim() : val;
  if (trimmed === '') return 0;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : 0;
};

export function computeRecordTotals(values = {}) {
  const grossSalary =
    toNum(values.base_salary) +
    toNum(values.total_allowances) +
    toNum(values.total_overtime) +
    toNum(values.total_bonuses);
  const netSalary = grossSalary - toNum(values.total_deductions);
  return { gross_salary: grossSalary, net_salary: netSalary };
}

export function toPayrollRecordUpdatePayload(values = {}) {
  return {
    ...values,
    ...computeRecordTotals(values),
  };
}
