import { z } from 'zod';

export const companyDepartmentSchema = z.object({
  company: z
    .union([z.string(), z.number()])
    .transform((val) => String(val ?? '').trim())
    .refine((val) => val.length > 0, {
      message: 'Company selection is required.',
    }),
  name: z
    .string()
    .trim()
    .min(2, 'Department Name must be at least 2 characters.')
    .max(100, 'Department Name cannot exceed 100 characters.'),
  department_id_prefix: z
    .union([z.string(), z.number()])
    .transform((val) => String(val ?? '').trim())
    .refine((val) => val !== '', {
      message: 'Department ID Prefix is required.',
    })
    .refine((val) => /^\d+$/.test(val), {
      message: 'Prefix must be a non-negative integer (e.g. 0 or 101).',
    }),
  location: z
    .union([z.string(), z.number(), z.null()])
    .optional()
    .transform((v) => (v === null || v === undefined ? '' : String(v))),
  parent_department: z
    .union([z.string(), z.number(), z.null()])
    .optional()
    .transform((v) => (v === null || v === undefined ? '' : String(v))),
  department_type: z
    .array(z.union([z.number(), z.string()]))
    .min(1, 'At least one Department Type is required.'),
  description: z.string().optional().or(z.literal('')),
});

export const editCompanyDepartmentSchema = companyDepartmentSchema;

export function buildCompanyDepartmentPayload(values) {
  const companyNum = Number(values.company);
  return {
    company: Number.isFinite(companyNum) && companyNum > 0 ? companyNum : values.company,
    name: values.name.trim(),
    department_id_prefix: Number(values.department_id_prefix) || 0,
    location: values.location ? Number(values.location) : null,
    parent_department: values.parent_department ? Number(values.parent_department) : null,
    department_type: Array.isArray(values.department_type)
      ? values.department_type.map(Number).filter((n) => !Number.isNaN(n))
      : [],
    description: values.description?.trim() || '',
  };
}

export default companyDepartmentSchema;
