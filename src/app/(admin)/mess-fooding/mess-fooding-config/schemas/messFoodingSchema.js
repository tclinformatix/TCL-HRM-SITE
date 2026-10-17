import { z } from 'zod';

export const messFoodingSchema = z.object({
  company: z
    .union([z.string().min(1, 'Company is required'), z.number()])
    .refine((val) => val !== '' && val !== null && val !== undefined, {
      message: 'Company is required',
    }),
  location: z
    .union([z.string().min(1, 'Location is required'), z.number()])
    .refine((val) => val !== '' && val !== null && val !== undefined, {
      message: 'Location is required',
    }),
});

export const editMessFoodingSchema = messFoodingSchema;

export default messFoodingSchema;
