import { z } from 'zod';
import { DEFAULT_ACTION_TYPE } from '../utils/actionTypes';

const baseSalaryAppraisalSchema = z.object({
  company: z.union([z.string(), z.number()]).optional(),
  employee: z
    .union([z.string().min(1, 'Employee is required.'), z.number()])
    .pipe(z.coerce.string().min(1, 'Employee is required.')),
  action_type: z.string().optional().default(DEFAULT_ACTION_TYPE),
  appraisal_type: z.string().optional().default('increment'),
  change_by: z.union([z.string(), z.number()]).optional(),
  final_salary: z.union([z.string(), z.number()]).optional().or(z.literal('')),
  final_designation: z.coerce
    .number({ invalid_type_error: 'Final designation is required.' })
    .min(1, 'Final designation is required.'),
  final_salary_structure: z.coerce
    .number({ invalid_type_error: 'Final salary structure is required.' })
    .min(1, 'Final salary structure is required.'),
  final_working_location: z.coerce
    .number({ invalid_type_error: 'Final working location is required.' })
    .min(1, 'Final working location is required.'),
  final_department: z.coerce
    .number({ invalid_type_error: 'Final department is required.' })
    .min(1, 'Final department is required.'),
  effective_from: z.string().min(1, 'Effective date is required.'),
  effective_to: z.string().optional().or(z.literal('')).nullable(),
  exclude: z.boolean().optional().default(false),
  final_amount: z.union([z.string(), z.number()]).optional().or(z.literal('')),
});

const validateSalaryChange = (data, ctx) => {
  const hasFinalSalary =
    data.final_salary !== undefined &&
    data.final_salary !== null &&
    String(data.final_salary).trim() !== '';

  if (hasFinalSalary) {
    const num = Number(data.final_salary);
    if (!Number.isFinite(num) || num < 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['final_salary'],
        message: 'Enter a valid final salary.',
      });
    }
    return;
  }

  // Backward-compatible percentage validation when final_salary is not supplied
  if (
    data.change_by === undefined ||
    data.change_by === null ||
    String(data.change_by).trim() === ''
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['change_by'],
      message: 'Change percentage is required.',
    });
    return;
  }

  const pct = Number(data.change_by);
  if (!Number.isFinite(pct)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['change_by'],
      message: 'Change percentage must be a valid number.',
    });
  } else if (pct <= 0) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['change_by'],
      message: 'Change percentage must be greater than 0%.',
    });
  } else if (pct > 500) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['change_by'],
      message: 'Change percentage cannot exceed 500%.',
    });
  }
};

/**
 * Zod validation schema for creating an Employee Promotion / Salary Appraisal
 * Mode B (Lean Schema): Used by CreateSalaryAppraisalModal
 */
export const createSalaryAppraisalSchema =
  baseSalaryAppraisalSchema.superRefine(validateSalaryChange);

/**
 * Zod validation schema for editing an existing Promotion / Salary Appraisal
 * Mode B (Lean Schema): Used by EditSalaryAppraisalModal
 */
export const editSalaryAppraisalSchema = baseSalaryAppraisalSchema
  .omit({ employee: true })
  .extend({
    employee: z.union([z.string(), z.number()]).optional(),
  })
  .superRefine(validateSalaryChange);

export default createSalaryAppraisalSchema;
