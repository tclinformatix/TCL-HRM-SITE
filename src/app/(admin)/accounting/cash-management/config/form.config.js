import { z } from 'zod';
import { cashApi } from '../utils/cashApi';

export const restrictCashSchema = z.object({
  company: z.string().optional().default(''),
  bank_account: z.string().min(1, 'Select a bank account'),
  amount: z.coerce
    .number({ invalid_type_error: 'Amount must be a number' })
    .positive('Amount must be greater than zero'),
  release_date: z.string().optional().default(''),
  reason: z.string().optional().default(''),
});

export const CASH_FORM_CONFIG = {
  modelName: 'Cash Restriction',
  size: 'md',
  schema: restrictCashSchema,
  utilsApi: cashApi.getUtils,
  defaultValues: {
    company: '',
    bank_account: '',
    amount: '',
    release_date: '',
    reason: '',
  },
  transformSubmit: (values) => ({
    bank_account: values.bank_account,
    amount: Number(values.amount),
    release_date: values.release_date || null,
    reason: values.reason || '',
  }),
  fields: [
    {
      name: 'company',
      type: 'company',
      col: 12,
      editDisabled: true,
      resetOnChange: ['bank_account'],
    },
    {
      name: 'bank_account',
      type: 'dropdown',
      registryType: 'erp_acc_cash_bank_account',
      required: true,
      col: 12,
    },
    {
      name: 'amount',
      type: 'number',
      label: 'Amount',
      placeholder: '0.00',
      step: '0.01',
      min: '0.01',
      required: true,
      col: 6,
    },
    {
      name: 'release_date',
      type: 'date',
      label: 'Release Date',
      col: 6,
    },
    {
      name: 'reason',
      type: 'textarea',
      label: 'Reason',
      rows: 3,
      placeholder: 'Why is this cash restricted?',
      col: 12,
    },
  ],
};
