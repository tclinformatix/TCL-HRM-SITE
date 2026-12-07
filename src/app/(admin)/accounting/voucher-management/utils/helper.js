import { z } from 'zod';
import { formatAmount } from '@/utils/numberFormatter';
import { unwrapUtilsList } from '../../_shared/accountingApiUtils';

export const STATUS_COLORS = {
  DRAFT: 'secondary',
  RESUBMITTED: 'warning',
  SUBMITTED: 'info',
  POSTED: 'success',
  REVERSED: 'danger',
  ARCHIVED: 'dark',
  Approved: 'success',
  Rejected: 'danger',
  Pending: 'warning',
};

export const statusVariant = (status) =>
  STATUS_COLORS[String(status || '').toUpperCase()] ||
  STATUS_COLORS[status] ||
  'secondary';

export const fmt = (v) => formatAmount(v);

export const toOpt = (arr = [], getValue, getLabel) =>
  unwrapUtilsList(arr).map((i) => ({ value: getValue(i), label: getLabel(i) }));

/** Flatten nested fiscal period API structure → flat array */
export const flattenPeriods = (raw = []) =>
  unwrapUtilsList(raw).flatMap((group) =>
    group && typeof group === 'object' ? Object.values(group).flat().filter(Boolean) : []
  );

/** Parse accounting_condigurations into entity type options or null */
export const parseCOAConfig = (cfg) => {
  if (!cfg || cfg.coa_type === 'Single COA' || !Array.isArray(cfg.entity_types)) return null;
  return toOpt(
    cfg.entity_types,
    (i) => (typeof i === 'string' ? i : i?.value ?? i?.id ?? i?.name ?? i),
    (i) => (typeof i === 'string' ? i : i?.label ?? i?.name ?? String(i?.value ?? i?.id ?? ''))
  );
};

export const voucherLineItemSchema = z
  .object({
    account: z.string().min(1, 'Account is required'),
    cost_center: z.string().min(1, 'Cost center is required'),
    subsidiary_entity: z.string().optional().default(''),
    description: z.string().optional().default(''),
    debit: z.union([z.number(), z.string()]).transform((v) => Number(v || 0)),
    credit: z.union([z.number(), z.string()]).transform((v) => Number(v || 0)),
  })
  .superRefine((line, ctx) => {
    const hasDr = line.debit > 0;
    const hasCr = line.credit > 0;
    if (hasDr === hasCr) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Each line must have either a positive debit or a positive credit',
        path: ['debit'],
      });
    }
  });

export const doubleEntryLinesSchema = z
  .array(voucherLineItemSchema)
  .min(1, 'At least one journal line is required')
  .superRefine((lines, ctx) => {
    const totals = lines.reduce(
      (acc, l) => ({ debit: acc.debit + l.debit, credit: acc.credit + l.credit }),
      { debit: 0, credit: 0 }
    );
    if (totals.debit <= 0 || Math.abs(totals.debit - totals.credit) >= 0.005) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Debits and credits must balance (total debit equals total credit)',
      });
    }
  });

export const reviseVoucherSchema = z.object({
  reason: z.string().trim().min(1, 'Say why you are revising this voucher'),
  lines: doubleEntryLinesSchema,
});
