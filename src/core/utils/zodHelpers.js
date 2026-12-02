import { z } from 'zod';

/**
 * Coerces dropdown/select ID values (number | string | null | undefined) into a trimmed string.
 */
export const toRequiredId = (val) => {
  if (val === '' || val === null || val === undefined) return '';
  return String(val).trim();
};

/**
 * Coerces form number inputs ('' -> undefined, numeric strings -> Number, invalid strings preserved for Zod type check).
 */
export const toOptionalNumber = (val) => {
  if (val === '' || val === null || val === undefined) return undefined;
  if (typeof val === 'number') return Number.isFinite(val) ? val : undefined;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (trimmed === '') return undefined;
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : trimmed;
  }
  return val;
};

export const toRequiredNumber = toOptionalNumber;

const buildNumberSchema = ({
  invalidMessage = 'Must be a valid number.',
  min,
  minMessage,
  max,
  maxMessage,
} = {}) => {
  let schema = z.number({ error: invalidMessage });
  if (min !== undefined) {
    schema = schema.min(min, minMessage || `Must be at least ${min}.`);
  }
  if (max !== undefined) {
    schema = schema.max(max, maxMessage || `Must be at most ${max}.`);
  }
  return schema;
};

/**
 * Required ID selector field schema compatible with string and numeric RHF dropdown values.
 */
export const zRequiredId = (message = 'This field is required.') =>
  z.preprocess(toRequiredId, z.string().min(1, message));

/**
 * Optional ID selector field schema normalizing nullish values to empty string.
 */
export const zOptionalId = () =>
  z.preprocess(toRequiredId, z.string().optional().or(z.literal('')));

/**
 * Required numeric field schema coerced cleanly from HTML/RHF string inputs.
 */
export const zRequiredNumber = (opts = {}) =>
  z.preprocess(toRequiredNumber, buildNumberSchema(opts));

/**
 * Optional numeric field schema where blank strings resolve cleanly to `undefined`.
 */
export const zOptionalNumber = (opts = {}) =>
  z.preprocess(toOptionalNumber, buildNumberSchema(opts).optional());

/**
 * Required non-negative numeric field (e.g. monetary amounts, rates, quantities).
 */
export const zNonNegativeNumber = (
  invalidMessage = 'Amount must be a valid number.',
  minMessage = 'Amount cannot be negative.'
) => zRequiredNumber({ invalidMessage, min: 0, minMessage });
