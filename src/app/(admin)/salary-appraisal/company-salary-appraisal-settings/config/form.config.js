import { z } from 'zod';

/**
 * Maximum valid execution day per month (non-leap year — matches backend calendar.monthrange(2023, month)[1]).
 */
export const MONTH_MAX_DAYS = {
  1: 31,
  2: 28,
  3: 31,
  4: 30,
  5: 31,
  6: 30,
  7: 31,
  8: 31,
  9: 30,
  10: 31,
  11: 30,
  12: 31,
};

export const getMaxDaysForMonth = (month) => {
  const num = Number(month);
  return MONTH_MAX_DAYS[num] || 31;
};

const toNumeric = (val) => {
  if (val === '' || val === null || val === undefined) return undefined;
  if (typeof val === 'string' && val.trim() === '') return undefined;
  const num = Number(val);
  return Number.isFinite(num) ? num : NaN;
};

const validateDayForMonth = (data, ctx) => {
  if (typeof data.month === 'number' && typeof data.date === 'number') {
    const maxDay = getMaxDaysForMonth(data.month);
    if (data.date > maxDay) {
      ctx.addIssue({
        code: 'custom',
        path: ['date'],
        message: `Day of month must be between 1 and ${maxDay} for the selected month.`,
      });
    }
  }
};

const baseSettingsFields = {
  company: z
    .union([z.string(), z.number()])
    .refine(
      (val) => String(val ?? '').trim() !== '',
      'Company is required.'
    ),
  policy: z.preprocess(
    toNumeric,
    z
      .number({ error: 'Appraisal policy percentage is required.' })
      .min(0, 'Policy percentage must be at least 0%.')
      .max(100, 'Policy percentage cannot exceed 100%.')
  ),
  month: z.preprocess(
    toNumeric,
    z
      .number({ error: 'Execution month is required.' })
      .int('Month must be between 1 and 12.')
      .min(1, 'Month must be between 1 and 12.')
      .max(12, 'Month must be between 1 and 12.')
  ),
  date: z.preprocess(
    toNumeric,
    z
      .number({ error: 'Execution day is required.' })
      .int('Day of month must be between 1 and 31.')
      .min(1, 'Day of month must be between 1 and 31.')
      .max(31, 'Day of month must be between 1 and 31.')
  ),
  skip_employees: z.array(z.string()).optional().default([]),
};

/**
 * Zod validation schema for creating a Company Salary Appraisal Setting
 */
export const salaryAppraisalSettingsSchema = z
  .object(baseSettingsFields)
  .superRefine(validateDayForMonth);

/**
 * Zod validation schema for editing a Company Salary Appraisal Setting
 * (Company is immutable on edit)
 */
export const editSalaryAppraisalSettingsSchema = z
  .object({
    ...baseSettingsFields,
    company: z.union([z.string(), z.number()]).optional().or(z.literal('')),
  })
  .superRefine(validateDayForMonth);

export default salaryAppraisalSettingsSchema;
