import { z } from 'zod';

export const messFoodingHeaderSchema = z.object({
  company: z.coerce
    .number({ required_error: 'Company is required.', invalid_type_error: 'Company is required.' })
    .min(1, 'Company is required.'),
  mess_fooding: z.coerce
    .number({
      required_error: 'Mess fooding location is required.',
      invalid_type_error: 'Mess fooding location is required.',
    })
    .min(1, 'Mess fooding location is required.'),
  pay_period: z.coerce
    .number({
      required_error: 'Pay period is required.',
      invalid_type_error: 'Pay period is required.',
    })
    .min(1, 'Pay period is required.'),
});

export const editMessFoodingHeaderSchema = messFoodingHeaderSchema;

export const messFoodingHeaderFormConfig = {
  schema: messFoodingHeaderSchema,
  sections: [
    {
      title: 'Header Information',
      columns: 1,
      fields: [
        { name: 'company', label: 'Company', type: 'company', required: true, col: 12 },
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
    },
  ],
};

export default messFoodingHeaderFormConfig;
