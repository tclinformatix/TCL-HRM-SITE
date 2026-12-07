import { z } from 'zod';
import { AppBadge } from '@/core';
import { reasonAccountApi } from '../utils/reasonAccountApi';

const requiredAccount = z
  .union([z.string(), z.number()])
  .transform((v) => String(v ?? '').trim())
  .refine((v) => v.length > 0, { message: 'GL account is required.' });

export const reasonAccountSchema = z.object({
  company: z.string().optional().default(''),
  gl_account_id: requiredAccount,
  is_active: z.boolean().default(true),
});

export function getDefaultReasonAccountValues(row = null) {
  const acct = row?.gl_account?.id ?? row?.gl_account ?? '';
  return {
    company: String(row?.company?.id ?? row?.company ?? ''),
    gl_account_id: acct ? String(acct) : '',
    is_active: row?.id ? Boolean(row.is_active) : true,
  };
}

export function normalizeReasonAccountPayload(values, { row = null, companyId = '' } = {}) {
  const glNum = Number(values?.gl_account_id);
  const resolvedGl =
    Number.isFinite(glNum) && String(values?.gl_account_id).trim() !== ''
      ? glNum
      : values?.gl_account_id;

  if (row?.id) {
    return {
      gl_account_id: resolvedGl,
      is_active: Boolean(values?.is_active ?? true),
    };
  }

  const rawComp = companyId || values?.company || '';
  const compNum = Number(rawComp);
  return {
    company_id:
      Number.isFinite(compNum) && String(rawComp).trim() !== '' ? compNum : rawComp,
    reason_code: row?.reason_code,
    gl_account_id: resolvedGl,
    is_active: Boolean(values?.is_active ?? true),
  };
}

export const REASON_ACCOUNT_FORM_CONFIG = {
  modelName: 'Reason Account Mapping',
  size: 'md',
  schema: reasonAccountSchema,
  utilsApi: reasonAccountApi.getUtils,
  beforeFields: ({ record }) =>
    record?.reason_code_display ? (
      <div className="mb-3 d-flex align-items-center gap-2">
        <span className="text-muted fs-12 fw-semibold">Reason:</span>
        <AppBadge variant="primary" size="sm">
          {record.reason_code_display}
        </AppBadge>
      </div>
    ) : null,
  defaultValues: getDefaultReasonAccountValues(null),
  initialValues: (record) => getDefaultReasonAccountValues(record),
  transformSubmit: (values, { record }) =>
    normalizeReasonAccountPayload(values, {
      row: record,
      companyId: values?.company || '',
    }),
  fields: [
    {
      name: 'company',
      type: 'company',
      col: 12,
      editDisabled: true,
    },
    {
      name: 'gl_account_id',
      type: 'dropdown',
      registryType: 'erp_inv_reason_account',
      label: 'Gain / Loss Account',
      placeholder: 'Select GL Account…',
      required: true,
      col: 12,
      helperText:
        'Adjustments carrying this reason will post their gain/loss leg here instead of the item category adjustment account.',
      initialOption: (record) => {
        const acct = record?.gl_account?.id ?? record?.gl_account;
        if (!acct) return undefined;
        return {
          value: String(acct),
          label: record?.gl_account_code
            ? `${record.gl_account_code} — ${record.gl_account_name || ''}`
            : record?.gl_account_name || String(acct),
        };
      },
    },
    {
      name: 'is_active',
      type: 'switch',
      label: 'Active',
      description: 'Switch off to fall back to the item category account without deleting the mapping.',
      col: 12,
    },
  ],
};
