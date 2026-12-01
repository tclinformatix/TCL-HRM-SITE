import { z } from 'zod';

const toRequiredId = (val) => {
  if (val === '' || val === null || val === undefined) return '';
  return String(val).trim();
};

const toRequiredNumber = (val) => {
  if (val === '' || val === null || val === undefined) return undefined;
  if (typeof val === 'number') return Number.isFinite(val) ? val : val;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (trimmed === '') return undefined;
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : trimmed;
  }
  return val;
};

const salaryRangeRefinement = (data, ctx) => {
  if (data.min_salary !== undefined && data.max_salary !== undefined) {
    if (Number(data.max_salary) < Number(data.min_salary)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['max_salary'],
        message: 'Maximum salary cannot be less than minimum salary.',
      });
    }
  }
};

const minSalaryField = z.preprocess(
  toRequiredNumber,
  z
    .number({ error: 'Minimum salary must be a valid number.' })
    .min(0, 'Minimum salary cannot be negative.')
);

const maxSalaryField = z.preprocess(
  toRequiredNumber,
  z
    .number({ error: 'Maximum salary must be a valid number.' })
    .min(0, 'Maximum salary cannot be negative.')
);

export const salaryGradeSchema = z
  .object({
    company: z.preprocess(toRequiredId, z.string().min(1, 'Company selection is required.')),
    grade_name: z
      .string()
      .trim()
      .min(1, 'Grade name is required.')
      .max(100, 'Grade name cannot exceed 100 characters.'),
    min_salary: minSalaryField,
    max_salary: maxSalaryField,
    description: z.string().optional().or(z.literal('')),
    is_active: z.boolean().default(true),
  })
  .superRefine(salaryRangeRefinement);

export const editSalaryGradeSchema = z
  .object({
    company: z.union([z.number(), z.string()]).optional().or(z.literal('')),
    grade_name: z
      .string()
      .trim()
      .min(1, 'Grade name is required.')
      .max(100, 'Grade name cannot exceed 100 characters.'),
    min_salary: minSalaryField,
    max_salary: maxSalaryField,
    description: z.string().optional().or(z.literal('')),
    is_active: z.boolean().default(true),
  })
  .superRefine(salaryRangeRefinement);

export default salaryGradeSchema;
