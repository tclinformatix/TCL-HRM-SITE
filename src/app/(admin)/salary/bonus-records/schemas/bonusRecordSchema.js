import { z } from 'zod';

/**
 * Zod validation schema for creating a bonus record.
 */
export const bonusRecordSchema = z.object({
  company: z
    .union([z.number(), z.string()])
    .refine((val) => val !== '' && val !== null && val !== undefined, {
      message: 'Company selection is required.',
    }),
  employee: z
    .string()
    .trim()
    .min(1, 'Employee is required.'),
  bonus_type: z
    .union([z.number(), z.string()])
    .refine((val) => val !== '' && val !== null && val !== undefined, {
      message: 'Bonus type is required.',
    }),
  pay_period: z
    .union([z.number(), z.string()])
    .refine((val) => val !== '' && val !== null && val !== undefined, {
      message: 'Pay period is required.',
    }),
  bonus_amount: z.preprocess(
    (val) => (val === '' || val === null || val === undefined ? undefined : val),
    z.coerce
      .number({ invalid_type_error: 'Bonus amount must be a valid number.' })
      .min(0, 'Bonus amount cannot be negative.')
  ),
  bonus_date: z
    .string()
    .trim()
    .min(1, 'Bonus date is required.'),
  remarks: z.string().optional().or(z.literal('')),
});

/**
 * Zod validation schema for editing an existing bonus record.
 * Employee is immutable once created.
 */
export const editBonusRecordSchema = z.object({
  bonus_type: z
    .union([z.number(), z.string()])
    .refine((val) => val !== '' && val !== null && val !== undefined, {
      message: 'Bonus type is required.',
    }),
  pay_period: z
    .union([z.number(), z.string()])
    .refine((val) => val !== '' && val !== null && val !== undefined, {
      message: 'Pay period is required.',
    }),
  bonus_amount: z.preprocess(
    (val) => (val === '' || val === null || val === undefined ? undefined : val),
    z.coerce
      .number({ invalid_type_error: 'Bonus amount must be a valid number.' })
      .min(0, 'Bonus amount cannot be negative.')
  ),
  bonus_date: z
    .string()
    .trim()
    .min(1, 'Bonus date is required.'),
  remarks: z.string().optional().or(z.literal('')),
});

export default bonusRecordSchema;
