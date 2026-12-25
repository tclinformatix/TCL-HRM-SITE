import { z } from 'zod';
import {
  toRequiredNumber,
  zNonNegativeNumber,
  zRequiredId,
  zRequiredNumber,
} from '@/core';

const companyIdField = zRequiredNumber({
  invalidMessage: 'Company is required.',
  min: 1,
  minMessage: 'Company is required.',
});

const yearField = z.preprocess(
  toRequiredNumber,
  z
    .number({ error: 'Valid year is required.' })
    .int('Year must be a whole number.')
    .min(1900, 'Valid year is required.')
);

const sharedBalanceFields = {
  total_used_days: zNonNegativeNumber(
    'Total used days must be a valid number.',
    'Total used days must be 0 or more.'
  ).default(0),
  carry_forward_balance: zNonNegativeNumber(
    'Carry forward balance must be a valid number.',
    'Carry forward balance must be 0 or more.'
  ).default(0),
};

/**
 * Validation schema for Creating a Leave Balance
 */
export const leaveBalanceSchema = z.object({
  company: companyIdField,
  employee: zRequiredId('Employee is required.'),
  leave_policy: zRequiredNumber({
    invalidMessage: 'Leave policy is required.',
    min: 1,
    minMessage: 'Leave policy is required.',
  }),
  year: yearField,
  ...sharedBalanceFields,
});

/**
 * Validation schema for Editing an existing Leave Balance
 */
export const editLeaveBalanceSchema = z.object(sharedBalanceFields);

/**
 * Validation schema for Bulk Carry Forward of Leave Balances
 */
export const bulkCarryForwardSchema = z.object({
  company_id: companyIdField,
  year: yearField,
});

export default leaveBalanceSchema;
