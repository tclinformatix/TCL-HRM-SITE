import { z } from 'zod';

export const payrollSignatorySchema = z.object({
  company: z
    .union([z.string(), z.number()])
    .transform((v) => String(v ?? '').trim())
    .refine((v) => v.length > 0, { message: 'Company is required.' }),
  signatory_layer: z
    .union([z.string(), z.number()])
    .transform((v) => String(v ?? '').trim())
    .refine((v) => v.length > 0 && /^\d+$/.test(v) && Number(v) >= 1, {
      message: 'Signatory layer must be a whole number of 1 or higher.',
    }),
  employee_ids: z
    .array(z.union([z.string(), z.number()]))
    .min(1, 'Please select at least one employee.')
    .refine((arr) => new Set(arr.map(String)).size === arr.length, {
      message: 'Cannot add the same employee multiple times.',
    }),
});

/**
 * Normalize validated RHF values into the backend payload contract:
 * `{ company_id, signatory_layer: number, employee_ids: Array<string|number> }`.
 */
export function toPayrollSignatoryPayload(values, employeeLookup = new Map()) {
  const seen = new Set();
  const employee_ids = [];
  for (const rawId of values.employee_ids || []) {
    const key = String(rawId);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    employee_ids.push(employeeLookup.has(key) ? employeeLookup.get(key) : rawId);
  }

  return {
    company_id: String(values.company),
    signatory_layer: parseInt(String(values.signatory_layer), 10),
    employee_ids,
  };
}
