import { z } from 'zod';

export const EMPTY_TRUE_UP = {
  company: '',
  period: '',
  remarks: '',
};

export const trueUpSchema = z.object({
  company: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .optional()
    .transform((v) => (v == null ? '' : String(v).trim())),
  period: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((v) => String(v ?? '').trim())
    .refine((v) => v.length > 0, 'Choose the period.'),
  remarks: z
    .union([z.string(), z.null(), z.undefined()])
    .optional()
    .transform((v) => (v == null ? '' : String(v))),
});

export default trueUpSchema;
