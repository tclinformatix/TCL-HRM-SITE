import { z } from 'zod';

export const employeeIdSettingsSchema = z
  .object({
    company: z
      .union([z.string(), z.number()])
      .transform((val) => String(val ?? '').trim())
      .refine((val) => val.length > 0, {
        message: 'Company selection is required.',
      }),
    use_company_prefix: z.boolean().default(true),
    use_location_prefix: z.boolean().default(true),
    use_department_prefix: z.boolean().default(false),
    id_format: z
      .string()
      .trim()
      .min(1, 'ID Format template is required.'),
    id_length: z.coerce
      .number()
      .int('Numeric length must be a whole number.')
      .min(1, 'Numeric length must be between 1 and 10.')
      .max(10, 'Numeric length cannot exceed 10.'),
    padding_type: z.enum(['0', 'none']).default('0'),
    starting_number: z.coerce
      .number()
      .int('Starting number must be a whole number.')
      .min(1, 'Starting number must be at least 1.'),
    separator: z.string().max(5, 'Separator cannot exceed 5 characters.').optional().or(z.literal('')),
    case_format: z.enum(['upper', 'lower', 'title', 'original']).default('upper'),
    analyze_existing_ids: z.boolean().default(true),
    allow_duplicates: z.boolean().default(false),
    is_active: z.boolean().default(true),
  })
  .superRefine((data, ctx) => {
    const fmt = data.id_format || '';
    if (!fmt.includes('{id_number}')) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['id_format'],
        message: "Format template must contain '{id_number}'.",
      });
    }
    if (fmt.includes('{company_prefix}') && !data.use_company_prefix) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['id_format'],
        message: "Format template uses '{company_prefix}' but 'Use Company Prefix' is disabled.",
      });
    }
    if (fmt.includes('{location_prefix}') && !data.use_location_prefix) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['id_format'],
        message: "Format template uses '{location_prefix}' but 'Use Location Prefix' is disabled.",
      });
    }
    if (fmt.includes('{department_prefix}') && !data.use_department_prefix) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['id_format'],
        message: "Format template uses '{department_prefix}' but 'Use Department Prefix' is disabled.",
      });
    }
  });

export const editEmployeeIdSettingsSchema = employeeIdSettingsSchema;

export function buildEmployeeIdSettingsPayload(values, { isEdit = false } = {}) {
  const companyNum = Number(values.company);
  const base = {
    use_company_prefix: Boolean(values.use_company_prefix),
    use_location_prefix: Boolean(values.use_location_prefix),
    use_department_prefix: Boolean(values.use_department_prefix),
    id_format: values.id_format.trim(),
    id_length: Number(values.id_length),
    padding_type: values.padding_type,
    starting_number: Number(values.starting_number),
    separator: values.separator || '',
    case_format: values.case_format,
    analyze_existing_ids: Boolean(values.analyze_existing_ids),
    allow_duplicates: Boolean(values.allow_duplicates),
    is_active: Boolean(values.is_active),
  };

  if (!isEdit && values.company) {
    return {
      company: Number.isFinite(companyNum) && companyNum > 0 ? companyNum : values.company,
      ...base,
    };
  }

  return base;
}

export default employeeIdSettingsSchema;
