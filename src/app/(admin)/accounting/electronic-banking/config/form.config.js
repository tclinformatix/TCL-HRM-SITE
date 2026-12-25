import { z } from 'zod';
import { eftApi } from '../utils/eftApi';
import EftReleasedPaymentsField from '../components/EftReleasedPaymentsField';

export const eftGenerateSchema = z.object({
  company: z.string().optional().default(''),
  bank_account: z.string().min(1, 'Pick a source bank account'),
  channel: z.string().min(1, 'Pick an EFT channel'),
  file_format: z.string().min(1, 'Pick an output file format'),
  payments: z.array(z.string()).min(1, 'Pick at least one released payment'),
});

export const EFT_GENERATE_FORM_CONFIG = {
  modelName: 'EFT File',
  submitLabel: 'Generate EFT File',
  size: 'lg',
  schema: eftGenerateSchema,
  utilsApi: eftApi.getUtils,
  defaultValues: {
    company: '',
    bank_account: '',
    channel: 'BEFTN',
    file_format: 'BEFTN_CSV',
    payments: [],
  },
  transformSubmit: (values) => ({
    bank_account: values.bank_account,
    channel: values.channel,
    file_format: values.file_format,
    payments: values.payments || [],
  }),
  afterFields: ({ form }) => <EftReleasedPaymentsField form={form} />,
  submitDisabled: (_vals, { form }) => !(form.watch('payments')?.length > 0),
  fields: [
    {
      name: 'company',
      type: 'company',
      col: 12,
      editDisabled: true,
      resetOnChange: ['bank_account', 'payments'],
    },
    {
      name: 'bank_account',
      type: 'dropdown',
      registryType: 'erp_acc_eft_bank_account',
      autoSelectSingle: true,
      required: true,
      col: 4,
    },
    {
      name: 'channel',
      type: 'dropdown',
      registryType: 'erp_acc_eft_channel',
      label: 'Channel',
      placeholder: 'Select Channel',
      required: true,
      col: 4,
    },
    {
      name: 'file_format',
      type: 'dropdown',
      registryType: 'erp_acc_eft_format',
      label: 'Format',
      placeholder: 'Select Format',
      required: true,
      col: 4,
    },
  ],
};
