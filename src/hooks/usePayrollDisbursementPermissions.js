'use client'

import { useMemo } from 'react'
import { useBulkPagePermissions } from './usePermissions'

/** The Payroll Disbursement page's own feature — the sidebar key in `menu-items.js`. */
export const DISBURSEMENT_FEATURE = 'payroll-disbursement'

/**
 * Either grants reading and paying. Run management is where paying lived before the
 * Disbursement page existed, and the server accepts it too, so nobody who could pay a run
 * loses the ability. Holding and releasing a salary belong to the new feature alone.
 */
export const DISBURSEMENT_FEATURES = [DISBURSEMENT_FEATURE, 'payroll-run-management']

// Module-level so `useBulkPagePermissions` sees one stable config and checks it once.
const CONFIG = {
  [DISBURSEMENT_FEATURE]: ['view', 'mark-as-pay', 'hold', 'release-hold'],
  'payroll-run-management': ['view', 'mark-as-pay', 'create'],
  // Raising a bank advice keeps the gate it always had on the server.
  'bank-advice': ['create'],
}

/**
 * What the current user may do with salary disbursement, across both features.
 *
 * Returns `{ loading, can: { view, markAsPay, hold, releaseHold, generateAdvice } }`, the same shape
 * `useModulePermissions` returns, so pages gate on `can.markAsPay` as they always have.
 */
export function usePayrollDisbursementPermissions() {
  const { loading, hasPermission } = useBulkPagePermissions(CONFIG)

  const can = useMemo(() => {
    const either = (action) => DISBURSEMENT_FEATURES.some((f) => hasPermission(f, action))
    return {
      view: either('view'),
      markAsPay: either('mark-as-pay'),
      hold: hasPermission(DISBURSEMENT_FEATURE, 'hold'),
      releaseHold: hasPermission(DISBURSEMENT_FEATURE, 'release-hold'),
      generateAdvice: hasPermission('bank-advice', 'create')
        || hasPermission('payroll-run-management', 'create'),
    }
  }, [hasPermission])

  return { loading, can }
}

export default usePayrollDisbursementPermissions
