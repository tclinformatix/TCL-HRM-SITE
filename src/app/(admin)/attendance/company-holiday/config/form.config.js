import { z } from 'zod';
import { toOptionalNumber } from '@/core';

const zeroDefaultNumber = () =>
  z
    .preprocess(
      (val) => (val === '' || val === null || val === undefined ? 0 : toOptionalNumber(val)),
      z.number({ error: 'Must be a valid number.' })
    )
    .optional()
    .default(0);

export const DAYS_OF_WEEK = [
  { value: 'saturday', label: 'Saturday' },
  { value: 'sunday', label: 'Sunday' },
  { value: 'monday', label: 'Monday' },
  { value: 'tuesday', label: 'Tuesday' },
  { value: 'wednesday', label: 'Wednesday' },
  { value: 'thursday', label: 'Thursday' },
  { value: 'friday', label: 'Friday' },
];

export function resolveHolidayTypeMeta(record) {
  if (record?.is_recurring_weekly) {
    return { label: 'Weekly', variant: 'primary' };
  }
  if (record?.is_recurring_monthly) {
    return { label: 'Monthly', variant: 'info' };
  }
  if (record?.is_recurring_yearly) {
    return { label: 'Yearly', variant: 'success' };
  }
  return { label: 'One-time', variant: 'secondary' };
}

export function formatWeekdayCsv(csv) {
  if (!csv || typeof csv !== 'string') return '';
  return csv
    .split(',')
    .map((day) => day.trim())
    .filter(Boolean)
    .map((day) => day.charAt(0).toUpperCase() + day.slice(1))
    .join(', ');
}

const baseFields = {
  location: z.union([z.string(), z.number(), z.null()]).optional().default(''),
  name: z
    .string()
    .trim()
    .min(1, 'Holiday name is required')
    .max(150, 'Holiday name cannot exceed 150 characters'),
  date: z.string().optional().default(''),
  end_date: z.string().optional().default(''),
  description: z
    .string()
    .max(500, 'Description cannot exceed 500 characters')
    .optional()
    .default(''),
  is_recurring_weekly: z.boolean().default(false),
  is_recurring_monthly: z.boolean().default(false),
  is_recurring_yearly: z.boolean().default(false),
  recurring_weekly: zeroDefaultNumber(),
  recurring_monthly: zeroDefaultNumber(),
  recurring_yearly: zeroDefaultNumber(),
  non_working_days: z.string().optional().default(''),
};

const applyRecurrenceRules = (data, ctx) => {
  const selectedRecurring = [
    data.is_recurring_weekly,
    data.is_recurring_monthly,
    data.is_recurring_yearly,
  ].filter(Boolean).length;

  if (selectedRecurring > 1) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['is_recurring_weekly'],
      message: 'Only one recurring type can be selected',
    });
  }

  if (data.is_recurring_weekly) {
    if (!String(data.non_working_days || '').trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['non_working_days'],
        message: 'Non-working days are required for weekly recurring holidays',
      });
    }
  } else {
    if (!String(data.date || '').trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['date'],
        message: 'Date is required',
      });
    }
    if (!String(data.end_date || '').trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['end_date'],
        message: 'End Date is required',
      });
    }
    if (data.date && data.end_date && new Date(data.end_date) < new Date(data.date)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['end_date'],
        message: 'End date must be after start date',
      });
    }
  }
};

/**
 * Mode B Validation Schema — Create Company Holiday
 */
export const createCompanyHolidaySchema = z
  .object({
    company: z.union([z.string(), z.number()]).refine((v) => String(v ?? '').trim() !== '', {
      message: 'Company is required',
    }),
    ...baseFields,
  })
  .superRefine(applyRecurrenceRules);

/**
 * Mode B Validation Schema — Edit Company Holiday (company immutable)
 */
export const editCompanyHolidaySchema = z
  .object({
    company: z.union([z.string(), z.number()]).optional().default(''),
    ...baseFields,
  })
  .superRefine(applyRecurrenceRules);

const parseOptionalLocationId = (val) => {
  if (val === undefined || val === null || val === '') return null;
  const num = Number(val);
  return Number.isNaN(num) ? null : num;
};

/**
 * Builds the exact backend payload for POST /company-holiday/create/
 */
export function buildCompanyHolidayCreatePayload(values) {
  return {
    company: Number(values.company),
    location: parseOptionalLocationId(values.location),
    name: String(values.name || '').trim(),
    date: values.is_recurring_weekly ? '' : values.date || '',
    end_date: values.is_recurring_weekly ? '' : values.end_date || '',
    description: values.description ?? '',
    is_recurring_weekly: Boolean(values.is_recurring_weekly),
    is_recurring_monthly: Boolean(values.is_recurring_monthly),
    is_recurring_yearly: Boolean(values.is_recurring_yearly),
    recurring_weekly: Number(values.recurring_weekly || 0),
    recurring_monthly: Number(values.recurring_monthly || 0),
    recurring_yearly: Number(values.recurring_yearly || 0),
    non_working_days: values.is_recurring_weekly ? values.non_working_days || '' : '',
  };
}

/**
 * Builds the exact backend payload for PATCH /company-holiday/:id/update/
 */
export function buildCompanyHolidayUpdatePayload(values) {
  return {
    location: parseOptionalLocationId(values.location),
    name: String(values.name || '').trim(),
    date: values.is_recurring_weekly ? null : values.date || null,
    end_date: values.is_recurring_weekly ? null : values.end_date || null,
    description: values.description ?? '',
    is_recurring_weekly: Boolean(values.is_recurring_weekly),
    is_recurring_monthly: Boolean(values.is_recurring_monthly),
    is_recurring_yearly: Boolean(values.is_recurring_yearly),
    recurring_weekly: Number(values.recurring_weekly || 0),
    recurring_monthly: Number(values.recurring_monthly || 0),
    recurring_yearly: Number(values.recurring_yearly || 0),
    non_working_days: values.is_recurring_weekly ? values.non_working_days || '' : '',
  };
}
