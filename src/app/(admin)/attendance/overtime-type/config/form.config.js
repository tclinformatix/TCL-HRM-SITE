import { z } from 'zod';

export const CALCULATION_TYPE_CHOICES = [
  { value: 'HOURLY', label: 'Hourly Rate' },
  { value: 'DAILY', label: 'Daily Rate' },
  { value: 'MULTIPLIER', label: 'Salary Multiplier' },
];

export const CALCULATION_TYPE_META = {
  HOURLY: { label: 'Hourly Rate', variant: 'primary' },
  DAILY: { label: 'Daily Rate', variant: 'info' },
  MULTIPLIER: { label: 'Salary Multiplier', variant: 'warning' },
};

const preprocessNumber = (val) => {
  if (val === '' || val === null || val === undefined) return undefined;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    return trimmed === '' ? undefined : Number(trimmed);
  }
  return typeof val === 'number' ? val : Number(val);
};

/**
 * Mode B Validation Schema — Create / Edit Overtime Type
 */
export const overtimeTypeSchema = z.object({
  company: z.union([z.string(), z.number()]).refine((v) => String(v ?? '').trim() !== '', {
    message: 'Company is required',
  }),
  overtime_name: z
    .string()
    .trim()
    .min(1, 'Overtime name is required')
    .max(150, 'Overtime name cannot exceed 150 characters'),
  calculation_type: z.enum(['HOURLY', 'DAILY', 'MULTIPLIER'], {
    error: 'Calculation type is required',
  }),
  rate_multiplier: z.preprocess(
    preprocessNumber,
    z
      .number({
        error: (issue) =>
          issue.input === undefined
            ? 'Rate multiplier is required'
            : 'Rate multiplier must be a valid number',
      })
      .gt(0, 'Rate multiplier must be greater than 0')
      .max(10, 'Rate multiplier cannot exceed 10')
  ),
  is_active: z.boolean().default(true),
  description: z
    .string()
    .max(500, 'Description cannot exceed 500 characters')
    .optional()
    .default(''),
});

/**
 * Builds the exact backend payload for POST /overtime-type/create/ and PATCH /overtime-type/:id/update/
 */
export function buildOvertimeTypePayload(values) {
  return {
    company: Number(values.company),
    overtime_name: String(values.overtime_name || '').trim(),
    calculation_type: values.calculation_type,
    rate_multiplier: Number(values.rate_multiplier),
    is_active: Boolean(values.is_active),
    description: values.description ?? '',
  };
}
