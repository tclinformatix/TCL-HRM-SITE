import { z } from 'zod';
import { ceilTo3Decimals } from '@/utils/numberFormatter';

const optStr = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .optional()
  .transform((v) => (v == null ? '' : String(v).trim()));

const reqStr = (msg) =>
  z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((v) => (v == null ? '' : String(v).trim()))
    .refine((v) => v.length > 0, msg);

export const VO_TYPE_OPTIONS = [
  { value: 'addition', label: 'Addition' },
  { value: 'omission', label: 'Omission' },
  { value: 'rate_change', label: 'Rate Change' },
  { value: 'extra_item', label: 'Extra Item' },
];

export const VO_TYPE_LABELS = {
  addition: 'Addition',
  omission: 'Omission',
  rate_change: 'Rate Change',
  extra_item: 'Extra Item',
};

export const VO_LINE_ACTION_OPTIONS = [
  { value: 'add', label: 'Add Quantity' },
  { value: 'omit', label: 'Omit Quantity' },
  { value: 'rate_change', label: 'Rate Change' },
  { value: 'new_item', label: 'New Item' },
];

export const VO_LINE_ACTION_LABELS = {
  add: 'Add Quantity',
  omit: 'Omit Quantity',
  rate_change: 'Rate Change',
  new_item: 'New Item',
};

export const voEditSchema = z.object({
  title: reqStr('Title is required.'),
  vo_type: reqStr('VO type is required.'),
  contract_value_impact: optStr,
  time_impact_days: optStr,
  scope_change_request: optStr,
  description: optStr,
  justification: optStr,
});

export const voLineSchema = z
  .object({
    action: reqStr('Action is required.'),
    boq_line: optStr,
    new_item_code: optStr,
    new_item_desc: optStr,
    quantity: optStr,
    rate: optStr,
    amount: optStr,
  })
  .superRefine((vals, ctx) => {
    if (vals.action !== 'new_item' && !vals.boq_line) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['boq_line'],
        message: 'Please select a BOQ Line.',
      });
    }
    if (vals.action === 'new_item' && !vals.new_item_code) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['new_item_code'],
        message: 'Please enter a New Item Code.',
      });
    }
  });

export const buildVoUpdatePayload = (vals, contractId) => ({
  contract: contractId,
  title: vals.title,
  vo_type: vals.vo_type,
  contract_value_impact: vals.contract_value_impact
    ? ceilTo3Decimals(vals.contract_value_impact).toFixed(3)
    : '0.000',
  time_impact_days: vals.time_impact_days ? Number(vals.time_impact_days) : 0,
  scope_change_request: vals.scope_change_request || null,
  description: vals.description || '',
  justification: vals.justification || '',
});

export const buildVoLinePayload = (vals) => ({
  action: vals.action,
  boq_line: vals.action !== 'new_item' ? vals.boq_line : null,
  quantity: vals.quantity ? ceilTo3Decimals(vals.quantity).toFixed(3) : '0.000',
  rate: vals.rate ? ceilTo3Decimals(vals.rate).toFixed(3) : '0.000',
  amount: vals.amount ? ceilTo3Decimals(vals.amount).toFixed(3) : '0.000',
  new_item_payload:
    vals.action === 'new_item'
      ? {
          code: vals.new_item_code,
          description: vals.new_item_desc || '',
        }
      : null,
});
