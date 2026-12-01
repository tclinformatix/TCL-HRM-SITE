import { z } from 'zod';
import { messFoodingManagementApi } from '../utils/messFoodingManagementApi';

const requiredPositiveId = (label) =>
  z.preprocess(
    (val) => {
      if (val === '' || val === null || val === undefined) return undefined;
      if (typeof val === 'number') return Number.isFinite(val) ? val : NaN;
      if (typeof val === 'string') {
        const trimmed = val.trim();
        if (!trimmed) return undefined;
        return Number(trimmed);
      }
      return NaN;
    },
    z
      .number({ error: `${label} is required.` })
      .refine((n) => Number.isFinite(n) && n >= 1, `${label} is required.`)
  );

export const messFoodingHeaderSchema = z.object({
  company: requiredPositiveId('Company'),
  mess_fooding: requiredPositiveId('Mess fooding location'),
  pay_period: requiredPositiveId('Pay period'),
});

export const editMessFoodingHeaderSchema = messFoodingHeaderSchema;

export const messFoodingHeaderFormConfig = {
  modelName: 'Mess Fooding Header',
  schema: messFoodingHeaderSchema,
  editSchema: editMessFoodingHeaderSchema,
  utilsApi: messFoodingManagementApi.getUtils,
  defaultValues: {
    company: '',
    mess_fooding: '',
    pay_period: '',
  },
  initialValues: (record) => ({
    company:
      record?.pay_period_information?.company ??
      record?.company ??
      '',
    mess_fooding:
      record?.mess_fooding_information?.pk ??
      record?.mess_fooding_information?.id ??
      record?.mess_fooding ??
      '',
    pay_period:
      record?.pay_period_information?.id ??
      record?.pay_period ??
      '',
  }),
  transformSubmit: (data) => ({
    mess_fooding: data.mess_fooding,
    pay_period: data.pay_period,
  }),
  fields: [
    {
      name: 'company',
      label: 'Company',
      type: 'company',
      required: true,
      editDisabled: true,
      resetOnChange: ['mess_fooding', 'pay_period'],
      col: 12,
    },
    {
      name: 'mess_fooding',
      label: 'Mess Fooding Location',
      type: 'dropdown',
      registryType: 'mess_fooding',
      dependsOn: 'company',
      required: true,
      col: 12,
    },
    {
      name: 'pay_period',
      label: 'Pay Period',
      type: 'dropdown',
      registryType: 'pay_period',
      dependsOn: 'company',
      required: true,
      col: 12,
    },
  ],
};

export default messFoodingHeaderFormConfig;
