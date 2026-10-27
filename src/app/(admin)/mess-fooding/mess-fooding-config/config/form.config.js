import { z } from 'zod';

export const messFoodingSchema = z.object({
  company: z.coerce
    .number({ required_error: 'Company is required', invalid_type_error: 'Company is required' })
    .min(1, 'Company is required'),
  location: z.coerce
    .number({ required_error: 'Location is required', invalid_type_error: 'Location is required' })
    .min(1, 'Location is required'),
});

export const editMessFoodingSchema = messFoodingSchema;

export default messFoodingSchema;
