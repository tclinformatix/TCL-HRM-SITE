'use client'

import QuickActions from '../QuickActions'
import { CREATE_ACTIONS, PAGE_GROUP_ORDER, PAGE_LINKS } from './procurementActions'

/**
 * "New" and "Go to" for the procurement header -- the shared `QuickActions`
 * over the procurement vocabulary (see `procurementActions`).
 *
 * @param {object} grants     `useBulkPagePermissions` result, `{feature: {action: bool}}`
 * @param {function} onAction `(key) => void`, opens `ProcurementActionModals`
 */
const ProcurementQuickActions = ({ grants, loading, onAction, companyId }) => (
  <QuickActions
    createActions={CREATE_ACTIONS}
    pageLinks={PAGE_LINKS}
    groupOrder={PAGE_GROUP_ORDER}
    grants={grants}
    loading={loading}
    onAction={onAction}
    companyId={companyId}
  />
)

export default ProcurementQuickActions
