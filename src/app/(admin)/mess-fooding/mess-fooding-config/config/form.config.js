import { z } from 'zod';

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

export const messFoodingSchema = z.object({
  company: requiredPositiveId('Company'),
  location: requiredPositiveId('Location'),
});

export const editMessFoodingSchema = messFoodingSchema;

export default messFoodingSchema;
