import { z } from 'zod';
import {
  toOptionalNumber,
  zNonNegativeNumber,
  zOptionalNumber,
  zRequiredNumber,
} from '@/core';

/**
 * Optional numeric field preserving blank string `''` and coercing null to `''`
 * so untouched form inputs are never coerced to 0.
 */
const zBlankableNumber = ({
  invalidMessage = 'Must be a valid number.',
  min,
  minMessage,
  max,
  maxMessage,
} = {}) =>
  z
    .preprocess(
      (val) => {
        if (val === '' || val === null) return '';
        if (val === undefined) return undefined;
        return toOptionalNumber(val);
      },
      z.any()
    )
    .superRefine((val, ctx) => {
      if (val === '' || val === undefined) return;
      if (typeof val !== 'number' || !Number.isFinite(val)) {
        ctx.addIssue({ code: 'custom', message: invalidMessage });
        return;
      }
      if (min !== undefined && val < min) {
        ctx.addIssue({ code: 'custom', message: minMessage || `Must be at least ${min}.` });
      }
      if (max !== undefined && val > max) {
        ctx.addIssue({ code: 'custom', message: maxMessage || `Must be at most ${max}.` });
      }
    });

/**
 * Base field definitions for Leave Policy.
 */
const baseLeavePolicyFields = {
  company: zRequiredNumber({
    invalidMessage: 'Company is required.',
    min: 1,
    minMessage: 'Company is required.',
  }),
  leave_type: z.string().trim().min(1, 'Leave type is required.'),
  leave_days_per_year: zNonNegativeNumber(
    'Leave days per year must be a valid number.',
    'Leave days per year must be 0 or more.'
  ).default(0),
  max_carry_forward_percentage: zRequiredNumber({
    invalidMessage: 'Carry forward must be a percentage between 0 and 100.',
    min: 0,
    minMessage: 'Carry forward must be a percentage between 0 and 100.',
    max: 100,
    maxMessage: 'Carry forward must be a percentage between 0 and 100.',
  }).default(0),
  is_paid: z.boolean().default(true),
  is_active: z.boolean().default(true),
  include_holidays: z.boolean().default(false),
  allow_document_upload: z.boolean().default(false),
  allow_previous_date: z.boolean().default(false),
  terms_and_conditions: z.string().optional().default(''),

  // Mutual exclusivity flags
  is_special_leave: z.boolean().default(false),
  include_earned_leave: z.boolean().default(false),

  // Earned Leave Configuration (preserve blank strings instead of coercing to 0)
  employee_eligibilty: zBlankableNumber({
    invalidMessage: 'Eligibility months must be a valid number.',
    min: 0,
    minMessage: 'Eligibility months must be 0 or more.',
  }),
  encashment_requests_per_year: zBlankableNumber({
    invalidMessage: 'Max requests per year must be a valid number.',
    min: 0,
    minMessage: 'Max requests per year must be 0 or more.',
  }),
  number_of_days: zBlankableNumber({
    invalidMessage: 'Working days must be a valid number.',
    min: 1,
    minMessage: 'Working days must be at least 1.',
  }),
  leave_earned_for_number_of_days: zBlankableNumber({
    invalidMessage: 'Leave earned days must be a valid number.',
    min: 1,
    minMessage: 'Leave earned days must be at least 1.',
  }),
  encashment_policy: zBlankableNumber({
    invalidMessage: 'Encashment policy must be a number between 0 and 100.',
    min: 0,
    minMessage: 'Encashment policy must be at least 0%.',
    max: 100,
    maxMessage: 'Encashment policy cannot exceed 100%.',
  }),
  max_earned_leave_balance: zBlankableNumber({
    invalidMessage: 'Max earned leave balance must be a valid number.',
    min: 1,
    minMessage: 'Max earned leave balance must be greater than 0 if specified.',
  }),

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
    company: zOptionalNumber({ invalidMessage: 'Company must be a valid ID.' }),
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
