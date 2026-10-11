import { z } from 'zod';

/**
 * Zod validation schema for approving an Automated Salary Appraisal
 * with custom progression adjustments.
 */
export const approveSalaryAppraisalSchema = z.object({
  change_by: z
    .union([z.string().min(1, 'Adjustment percentage is required.'), z.number()])
    .pipe(
      z.coerce
        .number({ invalid_type_error: 'Adjustment percentage must be a valid number.' })
        .min(0, 'Adjustment percentage cannot be negative.')
        .max(500, 'Adjustment percentage cannot exceed 500%.')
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
});

export default approveSalaryAppraisalSchema;
