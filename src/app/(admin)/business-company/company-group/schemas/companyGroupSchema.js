import { z } from 'zod';

const websiteValidator = z
  .string()
  .optional()
  .or(z.literal(''))
  .refine(
    (val) => {
      if (!val || val.trim() === '') return true;
      try {
        const formatted =
          val.startsWith('http://') || val.startsWith('https://') ? val : `https://${val}`;
        const parsed = new URL(formatted);
        return Boolean(
          parsed.hostname &&
          parsed.hostname.includes('.') &&
          !parsed.hostname.startsWith('.') &&
          !parsed.hostname.endsWith('.')
        );
      } catch {
        return false;
      }
    },
    { message: 'Please enter a valid website URL.' }
  );

export const companyGroupSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Company group name is required.')
    .max(100, 'Company group name cannot exceed 100 characters.'),
  website: websiteValidator,
  founded_date: z.string().optional().or(z.literal('')),
  headquarters_country: z.string().optional().or(z.literal('')),
  headquarters_city: z.string().optional().or(z.literal('')),
  description: z.string().optional().or(z.literal('')),
  logo: z.any().optional(),
  big_logo: z.any().optional(),
  small_logo: z.any().optional(),
  favicon: z.any().optional(),
});

export const editCompanyGroupSchema = companyGroupSchema;

export default companyGroupSchema;
