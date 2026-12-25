import { z } from 'zod';

/**
 * Dynamic validation for Payroll Approval action modal:
 * - Comment is REQUIRED on reject OR on any highest-layer override.
 * - Comment is optional on standard pending approval (defaults to 'Approved' on submit).
 */
export function buildPayrollApprovalSchema({ action, isOverride = false } = {}) {
  const mustProvideComment = action === 'reject' || Boolean(isOverride);
  const label = isOverride
    ? 'Override reason'
    : action === 'reject'
      ? 'Rejection reason'
      : 'Comments';

  return z.object({
    comment: mustProvideComment
      ? z.string().trim().min(1, `${label} is required.`)
      : z.string().trim().optional().default(''),
  });
}
