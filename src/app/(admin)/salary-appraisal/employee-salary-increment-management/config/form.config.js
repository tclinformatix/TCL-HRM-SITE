import { z } from 'zod';

/**
 * Zod validation schema for creating an Employee Salary Increment record
 * Mode B (Lean Schema): Used by CreateSalaryIncrementModal
 */
export const createSalaryIncrementSchema = z.object({
  company: z.union([z.string(), z.number()]).optional(),
  employee: z
    .union([z.string().min(1, 'Employee is required.'), z.number()])
    .pipe(z.coerce.string().min(1, 'Employee is required.')),
  increment_percentage: z
    .union([
      z.string().min(1, 'Increment percentage is required.'),
      z.number(),
    ])
    .pipe(
      z.coerce
        .number({ invalid_type_error: 'Increment percentage must be a valid number.' })
        .gt(0, 'Increment percentage must be greater than 0%.')
        .max(500, 'Increment percentage cannot exceed 500%.')
    ),
  final_designation: z.coerce
    .number({ invalid_type_error: 'Proposed designation is required.' })
    .min(1, 'Proposed designation is required.'),
  final_salary_structure: z.coerce
    .number({ invalid_type_error: 'Proposed salary structure is required.' })
    .min(1, 'Proposed salary structure is required.'),
  final_working_location: z.coerce
    .number({ invalid_type_error: 'Proposed working location is required.' })
    .min(1, 'Proposed working location is required.'),
  final_department: z.coerce
    .number({ invalid_type_error: 'Proposed department is required.' })
    .min(1, 'Proposed department is required.'),
  effective_from: z.string().min(1, 'Effective date is required.'),
  effective_to: z.string().optional().or(z.literal('')),
  remarks: z.string().optional().or(z.literal('')),
  final_amount: z.union([z.string(), z.number()]).optional().or(z.literal('')),
});

/**
 * Zod validation schema for editing an existing Salary Increment record
 * Mode B (Lean Schema): Used by EditSalaryIncrementModal
 */
export const editSalaryIncrementSchema = createSalaryIncrementSchema
  .omit({ employee: true })
  .extend({
    employee: z.union([z.string(), z.number()]).optional(),
  });

export default createSalaryIncrementSchema;
