import { z } from 'zod';
import { toOptionalNumber, zRequiredId, zRequiredNumber } from '@/core';

const companyField = zRequiredNumber({
  invalidMessage: 'Company is required.',
  min: 1,
  minMessage: 'Company is required.',
});

const leavePolicyField = zRequiredNumber({
  invalidMessage: 'Leave policy is required.',
  min: 1,
  minMessage: 'Leave policy is required.',
});

const signatoryLocationField = zRequiredNumber({
  invalidMessage: 'Signatory location is required.',
  min: 1,
  minMessage: 'Signatory location is required.',
});

const optionalDepartmentField = z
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
    if (typeof val !== 'number' || !Number.isFinite(val) || val < 1) {
      ctx.addIssue({ code: 'custom', message: 'Department must be a valid ID.' });
    }
  });

const signatoriesField = z
  .array(zRequiredId('Each signatory must be valid.'))
  .min(1, 'At least one signatory is required.');

/**
 * Validation schema for Creating a Single Signatory Layer
 */
export const signatoryLayerSchema = z.object({
  company: companyField,
  company_leave_policy: leavePolicyField,
  signatory_location: signatoryLocationField,
  signatory_department: optionalDepartmentField,
  signatories: signatoriesField,
});

/**
 * Validation schema for Editing an existing Signatory Layer
 */
export const editSignatoryLayerSchema = z.object({
  signatory_department: optionalDepartmentField,
  signatories: signatoriesField,
});

/**
 * Validation schema for Bulk Creating Signatory Layers
 */
export const bulkCreateSignatoryLayersSchema = z.object({
  company: companyField,
  signatory_location: signatoryLocationField,
  signatory_department: optionalDepartmentField,
  leave_policies: z
    .array(leavePolicyField)
    .min(1, 'At least one leave policy must be selected.'),
  layers: z
    .array(
      z.object({
        signatories: z
          .array(zRequiredId('Each signatory must be valid.'))
          .min(1, 'Layer must have at least one signatory.'),
      })
    )
    .min(1, 'At least one layer is required.'),
});

export default signatoryLayerSchema;
