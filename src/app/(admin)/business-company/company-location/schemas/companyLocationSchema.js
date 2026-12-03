import { z } from 'zod';

const emailSchema = z
  .string()
  .trim()
  .optional()
  .or(z.literal(''))
  .refine((val) => !val || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val), {
    message: 'Please enter a valid email address.',
  });

const phoneSchema = z
  .string()
  .trim()
  .optional()
  .or(z.literal(''))
  .refine((val) => !val || /^[+0-9\s\-().]{6,25}$/.test(val), {
    message: 'Please enter a valid phone number format (e.g. +880 1700-000000).',
  });

export const companyLocationSchema = z.object({
  company: z
    .union([z.string(), z.number()])
    .transform((val) => String(val ?? '').trim())
    .refine((val) => val.length > 0, {
      message: 'Affiliated Company selection is required.',
    }),
  name: z
    .string()
    .trim()
    .min(1, 'Location Name is required.')
    .max(200, 'Location Name cannot exceed 200 characters.'),
  short_name: z.string().optional().or(z.literal('')),
  location_type: z
    .string()
    .trim()
    .min(1, 'Location Type is required.'),
  location_id_prefix: z
    .union([z.string(), z.number()])
    .transform((val) => String(val ?? '').trim())
    .refine((val) => val !== '', {
      message: 'Location ID Prefix is required.',
    })
    .refine((val) => {
      const n = Number(val);
      return Number.isInteger(n) && n >= 1;
    }, {
      message: 'Location ID Prefix must be a positive integer (e.g., 1, 2, 101).',
    }),
  opening_date: z.string().optional().or(z.literal('')),
  is_active: z.boolean().default(true),
  country: z.string().trim().min(1, 'Country is required.'),
  city: z.string().trim().min(1, 'City is required.'),
  address_line1: z.string().trim().min(1, 'Address Line 1 is required.'),
  address_line2: z.string().optional().or(z.literal('')),
  state_province: z.string().optional().or(z.literal('')),
  postal_code: z.string().optional().or(z.literal('')),
  phone: phoneSchema,
  email: emailSchema,
});

export const editCompanyLocationSchema = companyLocationSchema;

export function buildCompanyLocationPayload(values) {
  const companyNum = Number(values.company);
  return {
    company: Number.isFinite(companyNum) && companyNum > 0 ? companyNum : values.company,
    name: values.name.trim(),
    short_name: values.short_name?.trim() || '',
    location_type: values.location_type,
    location_id_prefix:
      values.location_id_prefix !== '' && values.location_id_prefix !== null
        ? Number(values.location_id_prefix)
        : null,
    opening_date: values.opening_date || null,
    is_active: Boolean(values.is_active),
    country: values.country || '',
    city: values.city.trim(),
    address_line1: values.address_line1.trim(),
    address_line2: values.address_line2?.trim() || '',
    state_province: values.state_province?.trim() || '',
    postal_code: values.postal_code?.trim() || '',
    phone: values.phone?.trim() || '',
    email: values.email?.trim() || '',
  };
}

export default companyLocationSchema;
