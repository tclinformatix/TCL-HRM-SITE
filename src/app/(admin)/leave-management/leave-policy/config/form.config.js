import { z } from 'zod';

/**
 * Base field definitions for Leave Policy.
 */
const baseLeavePolicyFields = {
  company: z.coerce.number().min(1, 'Company is required.'),
  leave_type: z.string().trim().min(1, 'Leave type is required.'),
  leave_days_per_year: z.coerce.number().min(0, 'Leave days per year must be 0 or more.').default(0),
  max_carry_forward_days: z.coerce.number().min(0, 'Max carry forward days must be 0 or more.').default(0),
  is_paid: z.boolean().default(true),
  is_active: z.boolean().default(true),
  include_holidays: z.boolean().default(false),
  allow_document_upload: z.boolean().default(false),
  allow_previous_date: z.boolean().default(false),
  terms_and_conditions: z.string().optional().default(''),

  // Mutual exclusivity flags
  is_special_leave: z.boolean().default(false),
  include_earned_leave: z.boolean().default(false),

  // Earned Leave Configuration (put literal '' and null BEFORE z.coerce.number so blank inputs are not coerced to 0)
  employee_eligibilty: z.union([z.literal(''), z.null(), z.coerce.number().min(0, 'Eligibility months must be 0 or more.')]).optional(),
  encashment_requests_per_year: z.union([z.literal(''), z.null(), z.coerce.number().min(0, 'Max requests per year must be 0 or more.')]).optional(),
  number_of_days: z.union([z.literal(''), z.null(), z.coerce.number().min(1, 'Working days must be at least 1.')]).optional(),
  leave_earned_for_number_of_days: z.union([z.literal(''), z.null(), z.coerce.number().min(1, 'Leave earned days must be at least 1.')]).optional(),
  encashment_policy: z
    .union([
      z.literal(''),
      z.null(),
      z.coerce
        .number({ invalid_type_error: 'Encashment policy must be a number between 0 and 100.' })
        .min(0, 'Encashment policy must be at least 0%.')
        .max(100, 'Encashment policy cannot exceed 100%.'),
    ])
    .optional(),
  max_earned_leave_balance: z
    .union([
      z.literal(''),
      z.null(),
      z.coerce.number().min(1, 'Max earned leave balance must be greater than 0 if specified.'),
    ])
    .optional(),

  // Approval Workflow Signatories
  is_line_manager_first_signatory: z.boolean().default(false),
  skip_line_manager_if_in_signatory: z.boolean().default(false),
  is_department_lead_first_signatory: z.boolean().default(false),
  skip_department_lead_if_in_signatory: z.boolean().default(false),
};

const baseLeavePolicyObject = z.object(baseLeavePolicyFields);

const mutualExclusivityRefine = (data) => !(data.include_earned_leave && data.is_special_leave);

/**
 * Zod validation schema for Leave Policy creation.
 */
export const leavePolicySchema = baseLeavePolicyObject.refine(
  mutualExclusivityRefine,
  {
    message: 'Cannot enable both Earned Leave and Special Leave together.',
    path: ['include_earned_leave'],
  }
);

/**
 * Zod validation schema for Leave Policy editing.
 */
export const editLeavePolicySchema = baseLeavePolicyObject
  .extend({
    company: z.coerce.number().optional(),
  })
  .refine(
    mutualExclusivityRefine,
    {
      message: 'Cannot enable both Earned Leave and Special Leave together.',
      path: ['include_earned_leave'],
    }
  );

export const leavePolicyFormConfig = {
  schema: leavePolicySchema,
  editSchema: editLeavePolicySchema,
};

export default leavePolicyFormConfig;
