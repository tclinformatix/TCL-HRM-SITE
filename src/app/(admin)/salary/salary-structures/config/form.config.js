import { z } from 'zod';

const toTrimmedString = (val) => {
  if (val === null || val === undefined) return '';
  return String(val).trim();
};

const toOptionalString = (val) => {
  if (val === null || val === undefined || val === '') return '';
  return String(val).trim();
};

const optionalAmountField = z
  .union([z.string(), z.number(), z.null()])
  .optional()
  .transform((val) => {
    if (val === undefined || val === null) return null;
    const str = String(val).trim();
    return str === '' ? null : str;
  });

const compensationRefinement = (data, ctx) => {
  if (data.salary_type === 'BASE_SALARY') {
    if (!data.base_salary || Number.isNaN(Number(data.base_salary)) || Number(data.base_salary) <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['base_salary'],
        message: 'Base salary must be a positive amount.',
      });
    }
  } else if (data.salary_type === 'HOURLY' || data.salary_type === 'HOURLY_RATE') {
    if (!data.hourly_rate || Number.isNaN(Number(data.hourly_rate)) || Number(data.hourly_rate) <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['hourly_rate'],
        message: 'Hourly rate must be a positive amount.',
      });
    }
  }
};

/**
 * Zod validation schema for Salary Structure creation.
 */
export const salaryStructureSchema = z
  .object({
    company: z.preprocess(toTrimmedString, z.string().min(1, 'Company selection is required.')),
    structure_name: z.string().trim().min(1, 'Structure name is required.'),
    salary_grade: z.preprocess(toTrimmedString, z.string().min(1, 'Salary grade is required.')),
    salary_type: z.enum(['BASE_SALARY', 'HOURLY', 'HOURLY_RATE']).default('BASE_SALARY'),
    base_salary: optionalAmountField,
    hourly_rate: optionalAmountField,
    allowances: z.array(z.any()).default([]),
    deductions: z.array(z.any()).default([]),
    is_active: z.boolean().default(true),
    description: z.string().trim().optional().or(z.literal('')),
  })
  .superRefine(compensationRefinement);

/**
 * Zod validation schema for Salary Structure updates (edit mode).
 * Company is immutable and optional.
 */
export const editSalaryStructureSchema = z
  .object({
    company: z.preprocess(toOptionalString, z.string().optional()),
    structure_name: z.string().trim().min(1, 'Structure name is required.'),
    salary_grade: z.preprocess(toTrimmedString, z.string().min(1, 'Salary grade is required.')),
    salary_type: z.enum(['BASE_SALARY', 'HOURLY', 'HOURLY_RATE']).default('BASE_SALARY'),
    base_salary: optionalAmountField,
    hourly_rate: optionalAmountField,
    allowances: z.array(z.any()).default([]),
    deductions: z.array(z.any()).default([]),
    is_active: z.boolean().default(true),
    description: z.string().trim().optional().or(z.literal('')),
  })
  .superRefine(compensationRefinement);

/**
 * Lean Form Configuration (Mode B: Custom Modals)
 */
export const salaryStructureFormConfig = {
  schema: salaryStructureSchema,
  editSchema: editSalaryStructureSchema,
};

export default salaryStructureSchema;
