import { z } from 'zod';
import { zNonNegativeNumber, zRequiredId } from '@/core';

const bonusAmountField = zNonNegativeNumber(
  'Bonus amount must be a valid number.',
  'Bonus amount cannot be negative.'
);

/**
 * Zod validation schema for creating a bonus record.
 */
export const bonusRecordSchema = z.object({
  company: zRequiredId('Company selection is required.'),
  employee: z.string().trim().min(1, 'Employee is required.'),
  bonus_type: zRequiredId('Bonus type is required.'),
  pay_period: zRequiredId('Pay period is required.'),
  bonus_amount: bonusAmountField,
  bonus_date: z.string().trim().min(1, 'Bonus date is required.'),
  remarks: z.string().optional().or(z.literal('')),
});

/**
 * Zod validation schema for editing an existing bonus record.
 * Employee is immutable once created.
 */
export const editBonusRecordSchema = z.object({
  bonus_type: zRequiredId('Bonus type is required.'),
  pay_period: zRequiredId('Pay period is required.'),
  bonus_amount: bonusAmountField,
  bonus_date: z.string().trim().min(1, 'Bonus date is required.'),
  remarks: z.string().optional().or(z.literal('')),
});

export default bonusRecordSchema;
