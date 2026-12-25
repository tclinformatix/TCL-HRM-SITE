import { z } from 'zod';

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const isValidIsoDate = (val) => {
  if (!ISO_DATE_REGEX.test(val)) return false;
  const [y, m, d] = val.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
};

const parseOptionalNumber = (val) => {
  if (val === '' || val === null || val === undefined) return null;
  const num = Number(val);
  return Number.isFinite(num) ? num : NaN;
};

export const taxBracketSchema = z
  .object({
    company: z
      .union([z.string(), z.number()])
      .transform((v) => String(v ?? '').trim())
      .refine((v) => v !== '' && Number.isFinite(Number(v)) && Number(v) > 0, {
        message: 'Company is required.',
      }),
    gender: z
      .string()
      .trim()
      .min(1, 'Gender is required.'),
    bracket_name: z
      .string()
      .trim()
      .min(1, 'Bracket Name is required.'),
    min_amount: z
      .union([z.string(), z.number()])
      .transform((v) => String(v ?? '').trim())
      .refine((v) => v !== '' && Number.isFinite(Number(v)) && Number(v) >= 0, {
        message: 'Valid Min Amount (≥ 0) is required.',
      }),
    max_amount: z
      .union([z.string(), z.number(), z.null(), z.undefined()])
      .transform((v) => (v === null || v === undefined ? '' : String(v).trim()))
      .refine((v) => v === '' || (Number.isFinite(Number(v)) && Number(v) >= 0), {
        message: 'Max Amount must be a valid non-negative number.',
      }),
    tax_rate: z
      .union([z.string(), z.number()])
      .transform((v) => String(v ?? '').trim())
      .refine(
        (v) => v !== '' && Number.isFinite(Number(v)) && Number(v) >= 0 && Number(v) <= 100,
        {
          message: 'Tax Rate must be between 0 and 100%.',
        }
      ),
    effective_from: z
      .string()
      .trim()
      .min(1, 'Effective From date is required.')
      .refine(isValidIsoDate, {
        message: 'Effective From must be a valid YYYY-MM-DD date.',
      }),
    effective_to: z
      .union([z.string(), z.null(), z.undefined()])
      .transform((v) => (v ? String(v).trim() : ''))
      .refine((v) => v === '' || isValidIsoDate(v), {
        message: 'Effective To must be a valid YYYY-MM-DD date.',
      }),
    is_active: z.boolean().default(true),
  })
  .superRefine((data, ctx) => {
    const minVal = parseOptionalNumber(data.min_amount);
    const maxVal = parseOptionalNumber(data.max_amount);
    if (minVal !== null && maxVal !== null && !Number.isNaN(minVal) && !Number.isNaN(maxVal)) {
      if (minVal > maxVal) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['max_amount'],
          message: 'Max Amount must be greater than or equal to Min Amount.',
        });
      }
    }
    // ISO YYYY-MM-DD strings compare lexicographically without UTC/local drift
    if (
      isValidIsoDate(data.effective_from) &&
      data.effective_to &&
      isValidIsoDate(data.effective_to) &&
      data.effective_from > data.effective_to
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['effective_to'],
        message: 'Effective To must be on or after Effective From.',
      });
    }
  });

export function toTaxBracketPayload(values, record = null) {
  const minVal = Number(values.min_amount);
  const hasMax = values.max_amount !== '' && values.max_amount !== null && values.max_amount !== undefined;
  const maxVal = hasMax ? Number(values.max_amount) : null;
  const rateVal = Number(values.tax_rate);

  return {
    company: Number(values.company || record?.company),
    gender: values.gender || record?.gender,
    bracket_name: String(values.bracket_name || '').trim(),
    min_amount: Number.isFinite(minVal) ? minVal.toFixed(2) : '0.00',
    max_amount: maxVal !== null && Number.isFinite(maxVal) ? maxVal.toFixed(2) : null,
    tax_rate: Number.isFinite(rateVal) ? rateVal.toFixed(2) : '0.00',
    effective_from: values.effective_from || null,
    effective_to: values.effective_to || null,
    is_active: Boolean(values.is_active),
  };
}

export default taxBracketSchema;
