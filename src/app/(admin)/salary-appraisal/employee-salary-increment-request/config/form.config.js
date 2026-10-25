import { z } from 'zod';

/**
 * Zod validation schema for creating a Salary Increment Request
 */
export const salaryIncrementRequestSchema = z.object({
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
 * Zod validation schema for editing a draft Salary Increment Request
 */
export const editSalaryIncrementRequestSchema = salaryIncrementRequestSchema;

/**
 * Declarative Form Configuration for Salary Increment Request
 */
export const employeeSalaryIncrementRequestFormConfig = {
  schema: salaryIncrementRequestSchema,
  editSchema: editSalaryIncrementRequestSchema,
  sections: [
    {
      title: 'Increment & Compensation',
      columns: 2,
      fields: [
        {
          name: 'increment_percentage',
          label: 'Increment Percentage',
          type: 'percent',
          required: true,
          col: 6,
        },
        {
          name: 'final_amount',
          label: 'Proposed Final Salary',
          type: 'currency',
          col: 6,
        },
      ],
    },
    {
      title: 'Proposed Assignments',
      columns: 2,
      fields: [
        {
          name: 'final_designation',
          label: 'Proposed Designation',
          type: 'dropdown',
          dropdownType: 'designation',
          required: true,
          col: 6,
        },
        {
          name: 'final_salary_structure',
          label: 'Proposed Salary Structure',
          type: 'dropdown',
          dropdownType: 'salary_structure',
          required: true,
          col: 6,
        },
        {
          name: 'final_working_location',
          label: 'Proposed Working Location',
          type: 'dropdown',
          dropdownType: 'location',
          required: true,
          col: 6,
        },
        {
          name: 'final_department',
          label: 'Proposed Department',
          type: 'dropdown',
          dropdownType: 'department',
          required: true,
          col: 6,
        },
      ],
    },
    {
      title: 'Schedule & Rationale',
      columns: 1,
      fields: [
        {
          name: 'effective_from',
          label: 'Effective Date',
          type: 'date',
          required: true,
          col: 12,
        },
        {
          name: 'remarks',
          label: 'Justification & Remarks',
          type: 'textarea',
          col: 12,
        },
      ],
    },
  ],
};

export default employeeSalaryIncrementRequestFormConfig;
