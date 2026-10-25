import { z } from 'zod';

/**
 * Zod validation schema for creating an Employee Salary Appraisal
 * Mode B (Lean Schema): Used by CreateSalaryAppraisalModal
 */
export const createSalaryAppraisalSchema = z.object({
  company: z.union([z.string(), z.number()]).optional(),
  employee: z
    .union([z.string().min(1, 'Employee is required.'), z.number()])
    .pipe(z.coerce.string().min(1, 'Employee is required.')),
  appraisal_type: z
    .string()
    .min(1, 'Appraisal type is required.')
    .default('increment'),
  change_by: z
    .union([z.string().min(1, 'Change percentage is required.'), z.number()])
    .pipe(
      z.coerce
        .number({ invalid_type_error: 'Change percentage must be a valid number.' })
        .gt(0, 'Change percentage must be greater than 0%.')
        .max(500, 'Change percentage cannot exceed 500%.')
    ),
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

/**
 * Zod validation schema for editing an existing Salary Appraisal
 * Mode B (Lean Schema): Used by EditSalaryAppraisalModal
 */
export const editSalaryAppraisalSchema = createSalaryAppraisalSchema
  .omit({ employee: true })
  .extend({
    employee: z.union([z.string(), z.number()]).optional(),
  });

export default createSalaryAppraisalSchema;
