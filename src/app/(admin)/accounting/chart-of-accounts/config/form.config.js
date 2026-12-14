import { z } from 'zod';

export const ACCOUNT_TYPE_COLORS = {
  ASSET: 'primary',
  LIABILITY: 'danger',
  EQUITY: 'success',
  REVENUE: 'info',
  EXPENSE: 'warning',
};

export const BALANCE_TYPE_OPTIONS = [
  { value: 'DEBIT', label: 'Debit' },
  { value: 'CREDIT', label: 'Credit' },
];

/**
 * Determines whether COA Entity fields should be rendered for the current modal context.
 * Preserves all single-COA, mother-COA, entity-COA, and child inheritance rules.
 */
export function shouldShowCoaEntityFields({
  mode = 'create',
  isMultiCOA = false,
  account = null,
  parentAccount = null,
  hasMotherCoa = false,
  totalAccountCount = 0,
  prefilledEntityId = '',
} = {}) {
  if (!isMultiCOA) return false;
  if ((mode === 'view' || mode === 'edit') && account?.coa_entity_id) return true;
  if (mode === 'create' && parentAccount) {
    return Boolean(parentAccount.coa_entity_id);
  }
  if (mode === 'edit' && account?.parent && !account?.coa_entity_id) return false;
  if (totalAccountCount === 0) return false;
  if (mode === 'create' && prefilledEntityId === 'MOTHER_COA') return false;
  if (mode === 'create' && prefilledEntityId && prefilledEntityId !== 'MOTHER_COA') return true;
  if (mode === 'create' && !parentAccount && hasMotherCoa && !prefilledEntityId) return true;
  return false;
}

/**
 * Builds the Zod validation schema for creating or editing a Chart of Accounts node.
 */
export function buildAccountFormSchema({
  mode = 'create',
  showEntityFields = false,
  inheritedEntity = false,
} = {}) {
  return z
    .object({
      code: z.string().optional().default(''),
      name: z
        .string()
        .trim()
        .min(1, 'Account name is required')
        .max(255, 'Name must be 255 characters or less'),
      account_type: z.string().trim().min(1, 'Account type is required'),
      normal_balance: z.string().trim().min(1, 'Balance type is required'),
      parent: z.union([z.string(), z.number(), z.null()]).optional().default(''),
      description: z.string().optional().default(''),
      is_active: z.boolean().default(true),
      company: z.string().trim().min(1, 'Company is required'),
      coa_entity_type: z.string().optional().default(''),
      coa_entity_id: z.union([z.string(), z.number()]).optional().default(''),
    })
    .superRefine((values, ctx) => {
      if (mode !== 'create') {
        const trimmedCode = String(values.code || '').trim();
        if (!trimmedCode) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['code'],
            message: 'Account code is required',
          });
        } else if (trimmedCode.length > 20) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['code'],
            message: 'Code must be 20 characters or less',
          });
        }
      }

      if (showEntityFields && mode !== 'view' && !inheritedEntity) {
        if (!String(values.coa_entity_id || '').trim()) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['coa_entity_id'],
            message: 'COA entity ID is required',
          });
        }
      }
    });
}

export function getDefaultAccountValues({
  mode = 'create',
  account = null,
  parentAccount = null,
  companyId = '',
  isMultiCOA = false,
  coaEntityType = '',
  prefilledEntityId = '',
} = {}) {
  if (mode !== 'create' && account) {
    return {
      code: account.code || '',
      name: account.name || '',
      account_type: String(account.account_type || '').toUpperCase(),
      normal_balance: account.normal_balance || 'DEBIT',
      parent: account.parent ?? '',
      description: account.description || '',
      is_active: account.is_active !== undefined ? Boolean(account.is_active) : true,
      company: String(account.company || companyId || ''),
      coa_entity_type: account.coa_entity_type || '',
      coa_entity_id: account.coa_entity_id ? String(account.coa_entity_id) : '',
    };
  }

  let entityType = '';
  let entityId = '';

  if (parentAccount) {
    entityType = parentAccount.coa_entity_type || '';
    entityId = parentAccount.coa_entity_id ? String(parentAccount.coa_entity_id) : '';
  } else if (prefilledEntityId && prefilledEntityId !== 'MOTHER_COA') {
    entityType = coaEntityType || '';
    entityId = String(prefilledEntityId);
  } else if (prefilledEntityId === 'MOTHER_COA') {
    entityType = '';
    entityId = '';
  } else if (isMultiCOA) {
    entityType = coaEntityType || '';
    entityId = '';
  }

  return {
    code: '',
    name: '',
    account_type: parentAccount?.account_type ? String(parentAccount.account_type).toUpperCase() : '',
    normal_balance: parentAccount?.normal_balance || 'DEBIT',
    parent: parentAccount?.id ?? '',
    description: '',
    is_active: true,
    company: String(companyId || ''),
    coa_entity_type: entityType,
    coa_entity_id: entityId,
  };
}

export function normalizeAccountPayload(values, { showEntityFields = false } = {}) {
  const payload = {
    code: String(values.code || '').trim(),
    name: String(values.name || '').trim(),
    account_type: String(values.account_type || '').toUpperCase(),
    normal_balance: values.normal_balance || 'DEBIT',
    parent: values.parent === '' ? '' : values.parent,
    description: values.description || '',
    is_active: Boolean(values.is_active),
    company: values.company,
  };

  if (showEntityFields) {
    payload.coa_entity_type = values.coa_entity_type || '';
    payload.coa_entity_id = values.coa_entity_id || '';
  }

  return payload;
}
