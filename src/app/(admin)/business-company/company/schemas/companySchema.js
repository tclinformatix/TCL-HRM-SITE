import { z } from 'zod';

const optionalEmailSchema = z
  .string()
  .trim()
  .optional()
  .or(z.literal(''))
  .refine((val) => !val || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val), {
    message: 'Please enter a valid email address.',
  });

const optionalWebsiteSchema = z
  .string()
  .trim()
  .optional()
  .or(z.literal(''))
  .refine((val) => {
    if (!val) return true;
    try {
      const normalized =
        val.startsWith('http://') || val.startsWith('https://') ? val : `https://${val}`;
      const parsed = new URL(normalized);
      return Boolean(
        parsed.hostname &&
          parsed.hostname.includes('.') &&
          !parsed.hostname.startsWith('.') &&
          !parsed.hostname.endsWith('.')
      );
    } catch {
      return false;
    }
  }, { message: 'Please enter a valid website URL.' });

export const companySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Company Name is required.')
    .max(200, 'Company Name cannot exceed 200 characters.'),
  legal_name: z.string().optional().or(z.literal('')),
  trading_name: z.string().optional().or(z.literal('')),
  short_name: z.string().optional().or(z.literal('')),
  employee_id_prefix: z.string().optional().or(z.literal('')),
  company_type: z
    .string()
    .trim()
    .min(1, 'Company Type is required.'),
  registration_number: z.string().optional().or(z.literal('')),
  tax_id: z.string().optional().or(z.literal('')),
  company_group: z
    .union([z.string(), z.number(), z.null()])
    .optional()
    .transform((v) => (v === null || v === undefined ? '' : String(v))),
  is_parent_company: z.boolean().default(false),
  status: z.string().default('ACTIVE'),
  founded_date: z.string().optional().or(z.literal('')),
  industries: z.array(z.union([z.number(), z.string()])).default([]),

  email: optionalEmailSchema,
  phone: z.string().optional().or(z.literal('')),
  website: optionalWebsiteSchema,
  address_line1: z.string().optional().or(z.literal('')),
  address_line2: z.string().optional().or(z.literal('')),
  country: z.string().optional().or(z.literal('')),
  city: z.string().optional().or(z.literal('')),
  state_province: z.string().optional().or(z.literal('')),
  postal_code: z.string().optional().or(z.literal('')),

  tag_line: z.string().optional().or(z.literal('')),
  description: z.string().optional().or(z.literal('')),
  mission_statement: z.string().optional().or(z.literal('')),
  vision_statement: z.string().optional().or(z.literal('')),

  logo: z.any().optional(),
  big_logo: z.any().optional(),
  small_logo: z.any().optional(),
  monochrome_logo: z.any().optional(),
  favicon: z.any().optional(),
});

export const editCompanySchema = companySchema;

export function buildCompanyPayload(values) {
  return {
    ...values,
    name: values.name.trim(),
    legal_name: values.legal_name?.trim() || '',
    trading_name: values.trading_name?.trim() || '',
    short_name: values.short_name?.trim() || '',
    employee_id_prefix: values.employee_id_prefix?.trim() || '',
    registration_number: values.registration_number?.trim() || '',
    tax_id: values.tax_id?.trim() || '',
    company_group: values.company_group || '',
    is_parent_company: Boolean(values.is_parent_company),
    industries: Array.isArray(values.industries)
      ? values.industries.map((id) => Number(id) || id).filter(Boolean)
      : [],
    email: values.email?.trim() || '',
    phone: values.phone?.trim() || '',
    website: values.website?.trim() || '',
    address_line1: values.address_line1?.trim() || '',
    address_line2: values.address_line2?.trim() || '',
    city: values.city?.trim() || '',
    state_province: values.state_province?.trim() || '',
    postal_code: values.postal_code?.trim() || '',
    tag_line: values.tag_line?.trim() || '',
    description: values.description?.trim() || '',
    mission_statement: values.mission_statement?.trim() || '',
    vision_statement: values.vision_statement?.trim() || '',
  };
}

export default companySchema;
