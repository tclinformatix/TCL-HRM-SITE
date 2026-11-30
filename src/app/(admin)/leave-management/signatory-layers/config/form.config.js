import { z } from 'zod';

const optionalDepartmentField = z
  .union([z.literal(''), z.null(), z.coerce.number().min(1)])
  .optional();

/**
 * Validation schema for Creating a Single Signatory Layer
 */
export const signatoryLayerSchema = z.object({
  company: z.coerce.number().min(1, 'Company is required.'),
  company_leave_policy: z.coerce.number().min(1, 'Leave policy is required.'),
  signatory_location: z.coerce.number().min(1, 'Signatory location is required.'),
  signatory_department: optionalDepartmentField,
  signatories: z
    .array(z.union([z.string(), z.number()]))
    .min(1, 'At least one signatory is required.'),
});

/**
 * Validation schema for Editing an existing Signatory Layer
 */
export const editSignatoryLayerSchema = z.object({
  signatory_department: optionalDepartmentField,
  signatories: z
    .array(z.union([z.string(), z.number()]))
    .min(1, 'At least one signatory is required.'),
});

/**
 * Validation schema for Bulk Creating Signatory Layers
 */
export const bulkCreateSignatoryLayersSchema = z.object({
  company: z.coerce.number().min(1, 'Company is required.'),
  signatory_location: z.coerce.number().min(1, 'Signatory location is required.'),
  signatory_department: optionalDepartmentField,
  leave_policies: z
    .array(z.coerce.number())
    .min(1, 'At least one leave policy must be selected.'),
  layers: z
    .array(
      z.object({
        signatories: z
          .array(z.union([z.string(), z.number()]))
          .min(1, 'Layer must have at least one signatory.'),
      })
    )
    .min(1, 'At least one layer is required.'),
});

export default signatoryLayerSchema;
