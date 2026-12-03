import { z } from 'zod';

const positiveAmountField = z
  .union([z.string(), z.number()])
  .transform((v) => String(v ?? '').trim())
  .refine((v) => v !== '' && Number.isFinite(Number(v)) && Number(v) > 0, {
    message: 'Valid positive Tax Amount (> 0) is required.',
  });

export const manualTaxCreateSchema = z.object({
  company: z
    .union([z.string(), z.number()])
    .transform((v) => String(v ?? '').trim())
    .refine((v) => v !== '' && Number.isFinite(Number(v)) && Number(v) > 0, {
      message: 'Company is required.',
    }),
  employee: z
    .union([z.string(), z.number()])
    .transform((v) => String(v ?? '').trim())
    .refine((v) => v.length > 0, {
      message: 'Employee is required.',
    }),
  amount: positiveAmountField,
});

export const manualTaxEditSchema = z.object({
  company: z.union([z.string(), z.number()]).optional(),
  employee: z.union([z.string(), z.number()]).optional(),
  amount: positiveAmountField,
});

export function toManualTaxPayload(values, mode = 'create') {
  const amount = Number(values.amount);
  if (mode === 'edit') {
    return { amount };
  }
  return {
    company: Number(values.company),
    employee: String(values.employee || '').trim(),
    amount,
  };
}

export default manualTaxCreateSchema;
