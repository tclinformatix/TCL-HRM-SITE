import { z } from 'zod';

const DATE_ONLY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

const parseLocalCalendarDate = (value) => {
  if (typeof value !== 'string') return null;
  const match = DATE_ONLY_REGEX.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
};

const validateInvestmentDates = (data, ctx) => {
  // 1. Future date check (consistent local calendar-date semantics)
  if (data.investment_date) {
    const invDate = parseLocalCalendarDate(data.investment_date);
    if (!invDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['investment_date'],
        message: 'Enter a valid investment date.',
      });
    } else {
      const now = new Date();
      const todayEnd = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
        23,
        59,
        59,
        999
      );
      if (invDate > todayEnd) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['investment_date'],
          message: 'Investment date cannot be in the future.',
        });
      }

      // 2. Fiscal year alignment check (same local calendar basis)
      if (data.fiscal_year) {
        const invYear = invDate.getFullYear();
        const fYear = parseInt(data.fiscal_year, 10);
        if (!isNaN(fYear) && invYear !== fYear && invYear !== fYear + 1) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['investment_date'],
            message: `Investment date must fall in fiscal year ${fYear} or ${fYear + 1}.`,
          });
        }
      }
    }
  }

  // 3. Maturity date must be after investment date
  if (data.maturity_date && data.investment_date) {
    if (data.maturity_date <= data.investment_date) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['maturity_date'],
        message: 'Maturity date must be after investment date.',
      });
    }
  }

  // 4. File size check (max 10MB)
  if (
    typeof File !== 'undefined' &&
    data.investment_document instanceof File &&
    data.investment_document.size > 10 * 1024 * 1024
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['investment_document'],
      message: 'Document file size must be less than 10MB.',
    });
  }
};

/**
 * Zod validation schema for Creating an Employee Investment (Mode B: Lean Schema-Only)
 */
export const employeeInvestmentSchema = z
  .object({
    employee: z.coerce.string().min(1, 'Employee selection is required.'),
    fiscal_year: z.coerce.string().min(1, 'Fiscal year is required.'),
    investment_type: z.string().min(1, 'Investment type is required.'),
    investment_amount: z.coerce
      .number({ invalid_type_error: 'Investment amount must be a number.' })
      .positive('Investment amount must be greater than 0.')
      .max(99999999.99, 'Investment amount cannot exceed 99,999,999.99.'),
    investment_date: z.string().min(1, 'Investment date is required.'),
    maturity_date: z.string().optional().or(z.literal('')),
    investment_description: z.string().optional().or(z.literal('')),
    investment_document: z.any().optional().nullable(),
  })
  .superRefine(validateInvestmentDates);

/**
 * Zod validation schema for Editing an Existing Employee Investment
 * (Employee is fixed / read-only on edit)
 */
export const editEmployeeInvestmentSchema = z
  .object({
    employee: z.coerce.string().optional().or(z.literal('')),
    fiscal_year: z.coerce.string().min(1, 'Fiscal year is required.'),
    investment_type: z.string().min(1, 'Investment type is required.'),
    investment_amount: z.coerce
      .number({ invalid_type_error: 'Investment amount must be a number.' })
      .positive('Investment amount must be greater than 0.')
      .max(99999999.99, 'Investment amount cannot exceed 99,999,999.99.'),
    investment_date: z.string().min(1, 'Investment date is required.'),
    maturity_date: z.string().optional().or(z.literal('')),
    investment_description: z.string().optional().or(z.literal('')),
    investment_document: z.any().optional().nullable(),
  })
  .superRefine(validateInvestmentDates);

export default employeeInvestmentSchema;
