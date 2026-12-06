import { z } from 'zod';
import { ceilTo3Decimals } from '@/utils/numberFormatter';

const positiveNumberField = (label) =>
  z.preprocess(
    (val) => (val === '' || val === null || val === undefined ? NaN : Number(val)),
    z
      .number({ invalid_type_error: `${label} must be a valid number` })
      .refine((n) => Number.isFinite(n) && n > 0, `${label} must be greater than 0`)
  );

const nonNegativeNumberField = (label) =>
  z.preprocess(
    (val) => (val === '' || val === null || val === undefined ? NaN : Number(val)),
    z
      .number({ invalid_type_error: `${label} must be a valid number` })
      .refine((n) => Number.isFinite(n) && n >= 0, `${label} cannot be negative`)
  );

const requiredPositiveIntId = (label) =>
  z.preprocess(
    (val) => {
      if (val && typeof val === 'object') {
        return String(val.pk ?? val.id ?? '');
      }
      return val === null || val === undefined ? '' : String(val).trim();
    },
    z
      .string()
      .min(1, `${label} is required`)
      .refine((v) => {
        const num = Number(v);
        return Number.isInteger(num) && num > 0;
      }, `${label} must be a valid selection`)
  );

export const boqItemSchema = z.object({
  project_code: z.string().trim().min(1, 'Project is required'),
  boq_header: requiredPositiveIntId('BOQ Header'),
  work_type: z.preprocess(
    (val) => (val === null || val === undefined ? '' : String(val).trim()),
    z.string().min(1, 'Work Type is required')
  ),
  work_breakdown: requiredPositiveIntId('Work Breakdown'),
  item_name: z
    .string()
    .trim()
    .min(1, 'Item Name is required')
    .max(255, 'Item Name must not exceed 255 characters'),
  unit: z.preprocess(
    (val) => (val === null || val === undefined ? '' : String(val).trim()),
    z.string().min(1, 'Unit is required')
  ),
  quantity: positiveNumberField('Quantity'),
  rate: nonNegativeNumberField('Rate'),
  description: z.string().trim().min(1, 'Description is required'),
  reference_to_client_BOQ: z.string().trim().optional().or(z.literal('')),
});

export const BOQ_ITEM_DEFAULT_VALUES = {
  project_code: '',
  boq_header: '',
  work_type: '',
  work_breakdown: '',
  item_name: '',
  unit: '',
  quantity: '',
  rate: '',
  description: '',
  reference_to_client_BOQ: '',
};

export function normalizeBoqItemPayload(values) {
  const quantity = ceilTo3Decimals(Number(values.quantity) || 0);
  const rate = ceilTo3Decimals(Number(values.rate) || 0);
  const estimated_cost = ceilTo3Decimals(quantity * rate);

  const payload = {
    boq_header: Number(values.boq_header),
    work_breakdown: Number(values.work_breakdown),
    item_name: String(values.item_name || '').trim(),
    description: String(values.description || '').trim(),
    unit: String(values.unit || '').trim(),
    quantity,
    rate,
    estimated_cost,
  };

  const ref = String(values.reference_to_client_BOQ || '').trim();
  if (ref) {
    payload.reference_to_client_BOQ = ref;
  }

  return payload;
}
