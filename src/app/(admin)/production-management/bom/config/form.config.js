import { z } from 'zod';
import { mainCostShare } from '@/components/production/productionHelpers';

export const EMPTY_BOM = {
  company: '',
  name: '',
  item: '',
  output_quantity: '1',
  output_uom: '',
  routing: '',
  is_default: true,
  valid_from: '',
  remarks: '',
};

export const EMPTY_BOM_COMPONENT = {
  item: '',
  item_label: '',
  quantity: '',
  uom: '',
  scrap_percent: '0',
  issue_method: 'MANUAL',
  operation_sequence: '',
  notes: '',
};

export const EMPTY_BOM_OUTPUT = {
  item: '',
  item_label: '',
  output_type: 'BY_PRODUCT',
  quantity: '',
  uom: '',
  cost_share_percent: '0',
  recovery_unit_value: '0',
};

export const bomLineToRow = (line) => ({
  ...line,
  item: line.item ? String(line.item) : '',
  item_label: `${line.item_name} (${line.item_sku})`,
  uom: line.uom ? String(line.uom) : '',
  ...Object.fromEntries(
    ['quantity', 'scrap_percent', 'cost_share_percent', 'recovery_unit_value']
      .filter((k) => k in line)
      .map((k) => [k, String(line[k])])
  ),
  operation_sequence:
    line.operation_sequence == null ? '' : String(line.operation_sequence),
});

export const bomSchema = z
  .object({
    company: z
      .union([z.string(), z.number(), z.null(), z.undefined()])
      .optional()
      .transform((v) => (v == null ? '' : String(v))),
    name: z
      .union([z.string(), z.null(), z.undefined()])
      .transform((v) => String(v ?? '').trim())
      .refine((v) => v.length > 0, 'Name the BOM.'),
    item: z
      .union([z.string(), z.number(), z.null(), z.undefined()])
      .transform((v) => String(v ?? '').trim())
      .refine((v) => v.length > 0, 'Choose the item this BOM makes.'),
    output_quantity: z
      .union([z.string(), z.number(), z.null(), z.undefined()])
      .transform((v) => String(v ?? '').trim())
      .refine((v) => Number(v) > 0, 'The output quantity must be above zero.'),
    output_uom: z
      .union([z.string(), z.number(), z.null(), z.undefined()])
      .optional()
      .transform((v) => (v == null ? '' : String(v))),
    routing: z
      .union([z.string(), z.number(), z.null(), z.undefined()])
      .optional()
      .transform((v) => (v == null ? '' : String(v))),
    is_default: z.boolean().default(true),
    valid_from: z
      .union([z.string(), z.null(), z.undefined()])
      .transform((v) => String(v ?? '').trim())
      .refine((v) => v.length > 0, 'Valid From date is required.'),
    remarks: z
      .union([z.string(), z.null(), z.undefined()])
      .optional()
      .transform((v) => (v == null ? '' : String(v))),
    components: z.array(z.any()).default([]),
    outputs: z.array(z.any()).default([]),
  })
  .superRefine((vals, ctx) => {
    const rows = (vals.components || []).filter((c) => c?.item);
    if (rows.some((c) => !(Number(c.quantity) > 0))) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['components'],
        message: 'Every component needs a quantity above zero.',
      });
    }
    const outs = (vals.outputs || []).filter((o) => o?.item);
    if (outs.some((o) => !(Number(o.quantity) > 0))) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['outputs'],
        message: 'Every co-/by-product needs a quantity above zero.',
      });
    }
    if (mainCostShare(outs) <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['outputs'],
        message:
          'Co-product cost shares must leave part of the cost for the main product.',
      });
    }
  });

export const BOM_SCHEMA = bomSchema;

export const buildBomPayload = (vals, { companyId, fixed = false }) => {
  const rows = (vals.components || []).filter((c) => c?.item);
  const outs = (vals.outputs || []).filter((o) => o?.item);
  const payload = {
    company: companyId,
    name: vals.name,
    output_quantity: vals.output_quantity,
    output_uom: vals.output_uom || undefined,
    routing: vals.routing || null,
    is_default: vals.is_default,
    valid_from: vals.valid_from,
    remarks: vals.remarks,
    components: rows.map(
      ({
        item,
        quantity,
        uom,
        scrap_percent,
        issue_method,
        operation_sequence,
        notes,
      }) => ({
        item,
        quantity,
        uom: uom || undefined,
        scrap_percent: scrap_percent || 0,
        issue_method,
        operation_sequence:
          operation_sequence === '' || operation_sequence == null
            ? null
            : Number(operation_sequence),
        notes: notes || '',
      })
    ),
    outputs: outs.map(
      ({
        item,
        output_type,
        quantity,
        uom,
        cost_share_percent,
        recovery_unit_value,
      }) => ({
        item,
        output_type,
        quantity,
        uom: uom || undefined,
        cost_share_percent: cost_share_percent || 0,
        recovery_unit_value: recovery_unit_value || 0,
      })
    ),
  };
  if (!fixed) payload.item = vals.item;
  return payload;
};
