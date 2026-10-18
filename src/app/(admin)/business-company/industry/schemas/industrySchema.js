import { z } from 'zod';

export const industrySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Industry name is required.')
    .max(100, 'Industry name cannot exceed 100 characters.'),
  industry_type: z
    .string()
    .trim()
    .min(1, 'Industry type is required.'),
  description: z.string().optional().or(z.literal('')),
});

export const editIndustrySchema = industrySchema;

export default industrySchema;
