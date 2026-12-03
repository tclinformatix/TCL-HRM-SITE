import { z } from 'zod';

const optionalOwnershipSchema = z
  .union([z.string(), z.number(), z.null()])
  .optional()
  .transform((val) => (val === '' || val === null || val === undefined ? null : Number(val)))
  .refine((val) => val === null || (!Number.isNaN(val) && val >= 0 && val <= 100), {
    message: 'Ownership percentage must be between 0.00% and 100.00%.',
  });

const baseFields = {
  relationship_type: z.string().trim().min(1, 'Relationship Type is required.'),
  ownership_percentage: optionalOwnershipSchema,
  start_date: z.string().optional().nullable().or(z.literal('')),
  end_date: z.string().optional().nullable().or(z.literal('')),
  description: z.string().optional().or(z.literal('')),
};

export const companyRelationshipSchema = z
  .object({
    from_company: z
      .union([z.string(), z.number()])
      .transform((v) => String(v ?? '').trim())
      .refine((v) => v.length > 0, { message: 'Source Company is required.' }),
    to_company: z
      .union([z.string(), z.number()])
      .transform((v) => String(v ?? '').trim())
      .refine((v) => v.length > 0, { message: 'Target Company is required.' }),
    ...baseFields,
  })
  .superRefine((data, ctx) => {
    if (data.from_company && data.to_company && String(data.from_company) === String(data.to_company)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['to_company'],
        message: 'A company cannot establish a relationship with itself.',
      });
    }
    if (data.start_date && data.end_date && data.start_date > data.end_date) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['end_date'],
        message: 'End Date cannot be earlier than Start Date.',
      });
    }
  });

export const editCompanyRelationshipSchema = z
  .object(baseFields)
  .superRefine((data, ctx) => {
    if (data.start_date && data.end_date && data.start_date > data.end_date) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['end_date'],
        message: 'End Date cannot be earlier than Start Date.',
      });
    }
  });

export function buildRelationshipPayload(values, { isEdit = false } = {}) {
  const base = {
    relationship_type: values.relationship_type,
    ownership_percentage:
      values.ownership_percentage !== '' &&
      values.ownership_percentage !== null &&
      values.ownership_percentage !== undefined
        ? Number(values.ownership_percentage)
        : null,
    start_date: values.start_date || null,
    end_date: values.end_date || null,
    description: values.description?.trim() || '',
  };

  if (isEdit) {
    return base;
  }

  return {
    from_company: values.from_company,
    to_company: values.to_company,
    ...base,
  };
}

export default companyRelationshipSchema;
