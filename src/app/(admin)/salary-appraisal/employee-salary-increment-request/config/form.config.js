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
 * Zod validation schema for creating a Salary Increment Request
 */
export const salaryIncrementRequestSchema = z
  .object({
    increment_percentage: z.preprocess(
      toNumeric,
      z
        .number({
          error: (issue) =>
            issue.input === undefined
              ? 'Increment percentage is required.'
              : 'Increment percentage must be a valid number.',
        })
        .refine((val) => Number(val.toFixed(2)) > 0, 'Increment percentage must be greater than 0%.')
        .max(500, 'Increment percentage cannot exceed 500%.')
    ),
    final_designation: requiredIdField('Proposed designation is required.'),
    final_salary_structure: requiredIdField('Proposed salary structure is required.'),
    final_working_location: requiredIdField('Proposed working location is required.'),
    final_department: requiredIdField('Proposed department is required.'),
    effective_from: z.string().min(1, 'Effective date is required.'),
    effective_to: z.string().optional().or(z.literal('')).nullable(),
    remarks: z.string().optional().or(z.literal('')),
    final_amount: z.union([z.string(), z.number()]).optional().or(z.literal('')),
  })
  .superRefine((data, ctx) => {
    if (data.effective_from && data.effective_to && data.effective_to < data.effective_from) {
      ctx.addIssue({
        code: 'custom',
        path: ['effective_to'],
        message: 'Effective end date cannot be before effective start date.',
      });
    }
  });

/**
 * Zod validation schema for editing a draft Salary Increment Request
 */
export const editSalaryIncrementRequestSchema = salaryIncrementRequestSchema;

export default salaryIncrementRequestSchema;

