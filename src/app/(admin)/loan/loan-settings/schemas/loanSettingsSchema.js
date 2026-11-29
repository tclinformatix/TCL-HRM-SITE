import { z } from 'zod';

/**
 * Validation schema for per-company Loan Settings general configuration.
 */
export const loanSettingsSchema = z.object({
  enforce_default_template: z.boolean().default(false),
  enable_interest: z.boolean().default(false),
});

export default loanSettingsSchema;
