import { z } from 'zod';

const toRequiredId = (val) => {
  if (val === '' || val === null || val === undefined) return '';
  return String(val).trim();
};

const toRequiredNumber = (val) => {
  if (val === '' || val === null || val === undefined) return undefined;
  if (typeof val === 'number') return val;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (trimmed === '') return undefined;
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : trimmed;
  }
  return val;
};

const bonusAmountField = z.preprocess(
  toRequiredNumber,
  z
    .number({ error: 'Bonus amount must be a valid number.' })
    .min(0, 'Bonus amount cannot be negative.')
);

/**
 * Zod validation schema for creating a bonus record.
 */
export const bonusRecordSchema = z.object({
  company: z.preprocess(toRequiredId, z.string().min(1, 'Company selection is required.')),
  employee: z.string().trim().min(1, 'Employee is required.'),
  bonus_type: z.preprocess(toRequiredId, z.string().min(1, 'Bonus type is required.')),
  pay_period: z.preprocess(toRequiredId, z.string().min(1, 'Pay period is required.')),
  bonus_amount: bonusAmountField,
  bonus_date: z.string().trim().min(1, 'Bonus date is required.'),
  remarks: z.string().optional().or(z.literal('')),
});

/**
 * Zod validation schema for editing an existing bonus record.
 * Employee is immutable once created.
 */
export const editBonusRecordSchema = z.object({
  bonus_type: z.preprocess(toRequiredId, z.string().min(1, 'Bonus type is required.')),
  pay_period: z.preprocess(toRequiredId, z.string().min(1, 'Pay period is required.')),
  bonus_amount: bonusAmountField,
  bonus_date: z.string().trim().min(1, 'Bonus date is required.'),
  remarks: z.string().optional().or(z.literal('')),
});

export default bonusRecordSchema;
