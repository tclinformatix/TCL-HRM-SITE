import { z } from 'zod';

const requiredId = (label) =>
  z.preprocess(
    (val) => (val === null || val === undefined ? '' : String(val).trim()),
    z.string().min(1, `${label} is required`)
  );

const positiveNumber = (label) =>
  z.preprocess(
    (val) => (val === '' || val === null || val === undefined ? NaN : Number(val)),
    z
      .number({ invalid_type_error: `${label} must be a valid number` })
      .refine((n) => Number.isFinite(n) && n > 0, `${label} must be greater than 0`)
  );

const nonNegativeNumber = (label) =>
  z.preprocess(
    (val) => (val === '' || val === null || val === undefined ? NaN : Number(val)),
    z
      .number({ invalid_type_error: `${label} must be a valid number` })
      .refine((n) => Number.isFinite(n) && n >= 0, `${label} cannot be negative`)
  );

export const budgetItemSchema = z.object({
  item_category: z.preprocess(
    (val) => (val === null || val === undefined ? '' : String(val).trim()),
    z.string().optional()
  ),
  item_sub_category: z.preprocess(
    (val) => (val === null || val === undefined ? '' : String(val).trim()),
    z.string().optional()
  ),
  boq_item: requiredId('Item'),
  boq_item_type: requiredId('Item Type'),
  unit: requiredId('Unit'),
  planned_quantity: positiveNumber('Planned Quantity'),
  planned_rate: nonNegativeNumber('Unit Price'),
});

export const budgetItemAllCreateSchema = budgetItemSchema.extend({
  project_code: z.string().trim().min(1, 'Project is required'),
  boq_header_pk: requiredId('BOQ Header'),
  boq_header_line_item_pk: requiredId('BOQ Item'),
  boq_budgeting_header_id: requiredId('Budget Header'),
  version_id: z.preprocess(
    (val) => (val === null || val === undefined ? '' : String(val).trim()),
    z.string().optional()
  ),
});

export const recordConsumptionSchema = z.object({
  quantity: z.preprocess(
    (val) => (val === '' || val === '-' || val === null || val === undefined ? NaN : Number(val)),
    z
      .number({ invalid_type_error: 'Consumption quantity must be a valid number' })
      .refine((n) => Number.isFinite(n) && n !== 0, 'Consumption quantity must be non-zero')
  ),
  note: z.string().trim().max(500, 'Note must not exceed 500 characters').optional().or(z.literal('')),
});

export const BUDGET_ITEM_DEFAULT_VALUES = {
  item_category: '',
  item_sub_category: '',
  boq_item: '',
  boq_item_type: '',
  unit: '',
  planned_quantity: '',
  planned_rate: '',
};

export const BUDGET_ITEM_ALL_DEFAULT_VALUES = {
  project_code: '',
  boq_header_pk: '',
  boq_header_line_item_pk: '',
  boq_budgeting_header_id: '',
  version_id: '',
  ...BUDGET_ITEM_DEFAULT_VALUES,
};

export function normalizeBudgetItemPayload(values) {
  const planned_quantity = Number(values.planned_quantity) || 0;
  const planned_rate = Number(values.planned_rate) || 0;
  const planned_cost = Number((planned_quantity * planned_rate).toFixed(3));

  return {
    boq_item: String(values.boq_item || '').trim(),
    boq_item_type: String(values.boq_item_type || '').trim(),
    planned_quantity,
    unit: String(values.unit || '').trim(),
    planned_rate,
    planned_cost,
  };
}

export function normalizeConsumptionPayload(values) {
  return {
    quantity: Number(values.quantity),
    note: String(values.note || '').trim(),
  };
}
