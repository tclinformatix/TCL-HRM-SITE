import { z } from 'zod';

const toNumeric = (val) => {
  if (val === '' || val === null || val === undefined) return undefined;
  if (typeof val === 'string' && val.trim() === '') return undefined;
  const num = Number(val);
  return Number.isFinite(num) ? num : NaN;
};

const requiredIdField = (message) =>
  z.preprocess(
    toNumeric,
    z.number({ error: message }).min(1, message)
  );

/**
 * Zod validation schema for approving an Automated Salary Appraisal
 * with custom progression adjustments.
 */
export const approveSalaryAppraisalSchema = z.object({
  change_by: z.preprocess(
    toNumeric,
    z
      .number({
        error: (issue) =>
          issue.input === undefined
            ? 'Adjustment percentage is required.'
            : 'Adjustment percentage must be a valid number.',
      })
      .min(0, 'Adjustment percentage cannot be negative.')
      .refine((val) => Number(val.toFixed(2)) > 0, 'Adjustment percentage must be greater than 0%.')
      .max(500, 'Adjustment percentage cannot exceed 500%.')
  ),
  final_designation: requiredIdField('Final designation is required.'),
  final_salary_structure: requiredIdField('Final salary structure is required.'),
  final_working_location: requiredIdField('Final working location is required.'),
  final_department: requiredIdField('Final department is required.'),
});

export default approveSalaryAppraisalSchema;
