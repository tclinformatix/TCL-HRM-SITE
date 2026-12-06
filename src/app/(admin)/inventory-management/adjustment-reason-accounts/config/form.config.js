import { z } from 'zod';

const requiredAccount = z
  .union([z.string(), z.number()])
  .transform((v) => String(v ?? '').trim())
  .refine((v) => v.length > 0, { message: 'GL account is required.' });

export const reasonAccountSchema = z.object({
  gl_account_id: requiredAccount,
  is_active: z.boolean().default(true),
});

export function getDefaultReasonAccountValues(row = null) {
  const acct = row?.gl_account?.id ?? row?.gl_account ?? '';
  return {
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

  const compNum = Number(companyId);
  return {
    company_id:
      Number.isFinite(compNum) && String(companyId).trim() !== '' ? compNum : companyId,
    reason_code: row?.reason_code,
    gl_account_id: resolvedGl,
    is_active: Boolean(values?.is_active ?? true),
  };
}
