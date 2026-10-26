import { z } from 'zod';

/**
 * Zod validation schema for Salary Structure creation.
 */
export const salaryStructureSchema = z
  .object({
    company: z.coerce.string().min(1, 'Company selection is required.'),
    structure_name: z.string().trim().min(1, 'Structure name is required.'),
    salary_grade: z.coerce.string().min(1, 'Salary grade is required.'),
    salary_type: z.enum(['BASE_SALARY', 'HOURLY', 'HOURLY_RATE']).default('BASE_SALARY'),
    base_salary: z
      .union([z.string(), z.number(), z.null()])
      .optional()
      .transform((val) => (val !== undefined && val !== null && val !== '' ? String(val) : null)),
    hourly_rate: z
      .union([z.string(), z.number(), z.null()])
      .optional()
      .transform((val) => (val !== undefined && val !== null && val !== '' ? String(val) : null)),
    allowances: z.array(z.any()).default([]),
    deductions: z.array(z.any()).default([]),
    is_active: z.boolean().default(true),
    description: z.string().trim().optional().or(z.literal('')),
  })
  .superRefine((data, ctx) => {
    if (data.salary_type === 'BASE_SALARY') {
      if (!data.base_salary || isNaN(Number(data.base_salary)) || Number(data.base_salary) <= 0) {
        ctx.addIssue({
          path: ['base_salary'],
          message: 'Base salary must be a positive amount.',
        });
      }
    } else if (data.salary_type === 'HOURLY' || data.salary_type === 'HOURLY_RATE') {
      if (!data.hourly_rate || isNaN(Number(data.hourly_rate)) || Number(data.hourly_rate) <= 0) {
        ctx.addIssue({
          path: ['hourly_rate'],
          message: 'Hourly rate must be a positive amount.',
        });
      }
    }
  });

/**
 * Zod validation schema for Salary Structure updates (edit mode).
 * Company is immutable and optional.
 */
export const editSalaryStructureSchema = z
  .object({
    company: z.coerce.string().optional().or(z.literal('')),
    structure_name: z.string().trim().min(1, 'Structure name is required.'),
    salary_grade: z.coerce.string().min(1, 'Salary grade is required.'),
    salary_type: z.enum(['BASE_SALARY', 'HOURLY', 'HOURLY_RATE']).default('BASE_SALARY'),
    base_salary: z
      .union([z.string(), z.number(), z.null()])
      .optional()
      .transform((val) => (val !== undefined && val !== null && val !== '' ? String(val) : null)),
    hourly_rate: z
      .union([z.string(), z.number(), z.null()])
      .optional()
      .transform((val) => (val !== undefined && val !== null && val !== '' ? String(val) : null)),
    allowances: z.array(z.any()).default([]),
    deductions: z.array(z.any()).default([]),
    is_active: z.boolean().default(true),
    description: z.string().trim().optional().or(z.literal('')),
  })
  .superRefine((data, ctx) => {
    if (data.salary_type === 'BASE_SALARY') {
      if (!data.base_salary || isNaN(Number(data.base_salary)) || Number(data.base_salary) <= 0) {
        ctx.addIssue({
          path: ['base_salary'],
          message: 'Base salary must be a positive amount.',
        });
      }
    } else if (data.salary_type === 'HOURLY' || data.salary_type === 'HOURLY_RATE') {
      if (!data.hourly_rate || isNaN(Number(data.hourly_rate)) || Number(data.hourly_rate) <= 0) {
        ctx.addIssue({
          path: ['hourly_rate'],
          message: 'Hourly rate must be a positive amount.',
        });
      }
    }
  });

/**
 * Lean Form Configuration (Mode B: Custom Modals)
 */
export const salaryStructureFormConfig = {
  schema: salaryStructureSchema,
  editSchema: editSalaryStructureSchema,
};

export default salaryStructureSchema;
