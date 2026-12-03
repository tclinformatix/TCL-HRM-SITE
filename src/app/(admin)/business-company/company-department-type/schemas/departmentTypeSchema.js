import { z } from 'zod';

export const departmentTypeSchema = z.object({
  company: z
    .union([z.string(), z.number()])
    .transform((val) => String(val ?? '').trim())
    .refine((val) => val.length > 0, {
      message: 'Affiliated Company selection is required.',
    }),
  department_type: z
    .string()
    .trim()
    .min(2, 'Department Type name must be at least 2 characters.')
    .max(100, 'Department Type name cannot exceed 100 characters.'),
  description: z.string().optional().or(z.literal('')),
});

export const editDepartmentTypeSchema = departmentTypeSchema;

export function buildDepartmentTypePayload(values) {
  const companyNum = Number(values.company);
  return {
    company: Number.isFinite(companyNum) && companyNum > 0 ? companyNum : values.company,
    department_type: values.department_type.trim(),
    description: values.description?.trim() || '',
  };
}

export default departmentTypeSchema;
