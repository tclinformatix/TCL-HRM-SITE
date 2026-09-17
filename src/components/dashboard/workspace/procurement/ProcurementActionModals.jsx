'use client'

import { useCallback, useEffect, useState } from 'react'
import dynamic from 'next/dynamic'
import { revalidateDashboard } from '@/hooks/useDashboardQuery'
import { showToast } from '@/utils/toast'
import GoodsReceiptAction from '../actions/GoodsReceiptAction'

/**
 * The procurement module's own create modals, opened from the dashboard.
 *
 * Nothing here is a second form. Each entry mounts the modal its list page
 * mounts, with the same props, so validation, lookups and the create call are
 * the module's. What this adds is only the dashboard's side of the round trip:
 * load whatever the modal expects its parent to have loaded, and afterwards
 * revalidate the procurement widgets so the count the reader just cleared goes
 * down without a reload. The server's cache entry is already gone -- the save
 * bumped the procurement domain -- so a background revalidate is enough.
 *
 * Loaded with `next/dynamic` and mounted only while open: six large forms the
 * reader may never use cost nothing until one is asked for.
 */

const CreatePurchaseOrderModal = dynamic(
  () => import('@/app/(admin)/procurement-management/purchase-order/components/CreatePurchaseOrderModal'),
  { ssr: false })
const CreateRfqModal = dynamic(
  () => import('@/app/(admin)/procurement-management/request-for-quotation/components/CreateRfqModal'),
  { ssr: false })
const CreateComparativeStatementModal = dynamic(
  () => import('@/app/(admin)/procurement-management/comparative-statement/components/CreateComparativeStatementModal'),
  { ssr: false })
const VendorBillModal = dynamic(
  () => import('@/app/(admin)/procurement-management/vendor-bill/modals/VendorBillModal'),
  { ssr: false })
const PaymentModal = dynamic(
  () => import('@/app/(admin)/accounting/payment-management/modals/PaymentModal'),
  { ssr: false })

const refreshProcurement = () => revalidateDashboard('/api/analytics/procurement/')

const asArray = (value) => (Array.isArray(value) ? value : [])

/** The vendor bill page hands its modal the company's suppliers; so does this. */
const SupplierBill = ({ companyId, onClose }) => {
  const [suppliers, setSuppliers] = useState([])

  useEffect(() => {
    let live = true
    import('@/app/(admin)/procurement-management/vendor-bill/utils/vendorBillApi')
      .then(({ vendorBillApi }) => vendorBillApi.lookups.suppliers(companyId))
      .then((response) => {
        if (live) setSuppliers(asArray(response?.results ?? response?.data ?? response))
      })
      .catch((err) => showToast(err.message || 'Failed to load suppliers.', 'danger'))
    return () => { live = false }
  }, [companyId])

  return (
    <VendorBillModal
      show
      companyId={companyId}
      suppliers={suppliers}
      onHide={onClose}
      onSaved={() => { refreshProcurement(); onClose() }}
      showAlert={showToast}
    />
  )
}

/**
 * @param {object|null} action   `{key, ...seed}` -- `key` is a `CREATE_ACTIONS` key
 * @param {string} companyId     ERP company UUID
 * @param {function} onClose
 */
const ProcurementActionModals = ({ action, companyId, onClose }) => {
  const done = useCallback(() => { refreshProcurement(); onClose() }, [onClose])

  if (!action || !companyId) return null

  switch (action.key) {
    case 'create_po':
      return (
        <CreatePurchaseOrderModal
          show
          companyId={companyId}
          onHide={onClose}
          onSuccess={done}
          initialCreationType={action.creationType || ''}
        />
      )
    case 'create_rfq':
      return <CreateRfqModal show companyId={companyId} onHide={onClose} onSuccess={done} />
    case 'create_cs':
      return <CreateComparativeStatementModal show companyId={companyId} onHide={onClose} onSuccess={done} />
    case 'create_grn':
      return <GoodsReceiptAction companyId={companyId} onClose={onClose} onDone={refreshProcurement} />
    case 'create_bill':
      return <SupplierBill companyId={companyId} onClose={onClose} />
    case 'create_payment':
      return (
        <PaymentModal
          show
          companyId={companyId}
          onHide={onClose}
          onSaved={() => { showToast('Payment created.', 'success'); done() }}
        />
      )
    default:
      return null
  }
}

export default ProcurementActionModals
