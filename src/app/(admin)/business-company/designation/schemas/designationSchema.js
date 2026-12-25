import { z } from 'zod';

export const designationSchema = z.object({
  company: z
    .union([z.string(), z.number()])
    .transform((val) => String(val ?? '').trim())
    .refine((val) => val.length > 0, {
      message: 'Company is required.',
    }),
  title: z
    .string()
    .trim()
    .min(2, 'Designation Title must be at least 2 characters.')
    .max(100, 'Designation Title cannot exceed 100 characters.'),
  designation_weight: z
    .union([z.string(), z.number()])
    .transform((val) => (val === '' || val === null || val === undefined ? 0 : Number(val)))
    .refine((val) => !Number.isNaN(val) && val >= 0, {
      message: 'Designation weight must be a non-negative number.',
    }),
  is_management: z.boolean().default(false),
  is_executive: z.boolean().default(false),
  description: z.string().optional().or(z.literal('')),
});

export const editDesignationSchema = designationSchema;

export function buildDesignationPayload(values, { isEdit = false } = {}) {
  const companyNum = Number(values.company);
  const base = {
    title: values.title.trim(),
    designation_weight: Number(values.designation_weight) || 0,
    is_management: Boolean(values.is_management),
    is_executive: Boolean(values.is_executive),
    description: values.description?.trim() || '',
  };

  if (!isEdit && values.company) {
    return {
      company: Number.isFinite(companyNum) && companyNum > 0 ? companyNum : values.company,
      ...base,
    };
  }

  return base;
}

export default designationSchema;
