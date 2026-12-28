import { z } from 'zod';
import { documentField } from '@/components/salary-appraisal/supportingDocument';
import { DEFAULT_ACTION_TYPE } from '../utils/actionTypes';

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

const requiredStringField = (message) =>
  z.preprocess(
    (val) => (val === null || val === undefined ? '' : String(val).trim()),
    z.string().min(1, message)
  );

const baseFields = {
  company: z.union([z.string(), z.number()]).optional(),
  employee: requiredStringField('Employee is required.'),
  action_type: z.string().optional().default(DEFAULT_ACTION_TYPE),
  appraisal_type: z.string().optional().default('increment'),
  change_by: z.union([z.string(), z.number()]).optional(),
  final_salary: z.union([z.string(), z.number()]).optional().or(z.literal('')),
  final_designation: requiredIdField('Final designation is required.'),
  final_salary_structure: requiredIdField('Final salary structure is required.'),
  final_working_location: requiredIdField('Final working location is required.'),
  final_department: requiredIdField('Final department is required.'),
  effective_from: z.string().min(1, 'Effective date is required.'),
  effective_to: z.string().optional().or(z.literal('')).nullable(),
  exclude: z.boolean().optional().default(false),
  document: documentField,
  final_amount: z.union([z.string(), z.number()]).optional().or(z.literal('')),
};

const validateSalaryAndDates = (data, ctx) => {
  if (data.effective_from && data.effective_to && data.effective_to < data.effective_from) {
    ctx.addIssue({
      code: 'custom',
      path: ['effective_to'],
      message: 'Effective end date cannot be before effective start date.',
    });
  }

  const hasFinalSalary =
    data.final_salary !== undefined &&
    data.final_salary !== null &&
    String(data.final_salary).trim() !== '';

  if (hasFinalSalary) {
    const num = Number(data.final_salary);
    if (!Number.isFinite(num) || num < 0) {
      ctx.addIssue({
        code: 'custom',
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
      code: 'custom',
      path: ['change_by'],
      message: 'Change percentage is required.',
    });
    return;
  }

  const pct = Number(data.change_by);
  if (!Number.isFinite(pct)) {
    ctx.addIssue({
      code: 'custom',
      path: ['change_by'],
      message: 'Change percentage must be a valid number.',
    });
  } else if (Number(pct.toFixed(2)) <= 0) {
    ctx.addIssue({
      code: 'custom',
      path: ['change_by'],
      message: 'Change percentage must be greater than 0%.',
    });
  } else if (pct > 500) {
    ctx.addIssue({
      code: 'custom',
      path: ['change_by'],
      message: 'Change percentage cannot exceed 500%.',
    });
  }
};

/**
 * Zod validation schema for creating an Employee Promotion / Salary Appraisal
 * Mode B (Lean Schema): Used by CreateSalaryAppraisalModal
 */
export const createSalaryAppraisalSchema = z
  .object(baseFields)
  .superRefine(validateSalaryAndDates);

/**
 * Zod validation schema for editing an existing Promotion / Salary Appraisal
 * Mode B (Lean Schema): Used by EditSalaryAppraisalModal
 */
export const editSalaryAppraisalSchema = z
  .object({
    ...baseFields,
    employee: z.union([z.string(), z.number()]).optional(),
  })
  .superRefine(validateSalaryAndDates);

export default createSalaryAppraisalSchema;
