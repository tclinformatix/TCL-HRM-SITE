import { z } from 'zod';

export const editPayrollRunSchema = z.object({
  run_name: z.string().trim().min(1, 'Run Name is required.'),
  notes: z
    .union([z.string(), z.null(), z.undefined()])
    .transform((v) => (v ? String(v).trim() : '')),
});

export const createPayrollRunSchema = z.object({
  company: z
    .union([z.string(), z.number()])
    .transform((v) => String(v ?? '').trim())
    .refine((v) => v !== '' && Number.isFinite(Number(v)) && Number(v) > 0, {
      message: 'Company is required.',
    }),
  run_name: z.string().trim().min(1, 'Run Name is required.'),
  pay_period: z
    .union([z.string(), z.number()])
    .transform((v) => String(v ?? '').trim())
    .refine((v) => v.length > 0, {
      message: 'Pay Period is required.',
    }),
  location: z
    .array(
      z
        .union([z.string(), z.number()])
        .transform((v) => String(v ?? '').trim())
        .refine((v) => v.length > 0, {
          message: 'Location ID cannot be blank.',
        })
    )
    .min(1, 'Select at least one location.'),
  notes: z.string().optional().default(''),
});

export function toEditPayrollRunPayload(values, initialData = {}) {
  const companyId = initialData?.company_id || initialData?.company;
  const payPeriodId = initialData?.pay_period_id || initialData?.pay_period;
  const rawLocations =
    initialData?.location_ids || initialData?.locations || initialData?.location || [];
  const locationIds = Array.isArray(rawLocations)
    ? rawLocations.map((loc) => (typeof loc === 'object' && loc !== null ? loc.id : loc))
    : [];

  return {
    company: companyId,
    location: locationIds,
    pay_period: payPeriodId,
    run_name: String(values.run_name || '').trim(),
    notes: String(values.notes || '').trim(),
  };
}
