'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import dynamic from 'next/dynamic'
import { revalidateDashboard } from '@/hooks/useDashboardQuery'
import { showToast } from '@/utils/toast'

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
const CreateGrnModal = dynamic(
  () => import('@/app/(admin)/inventory-management/manage-meterials-received/modals/CreateGrnModal'),
  { ssr: false })
const VendorBillModal = dynamic(
  () => import('@/app/(admin)/procurement-management/vendor-bill/modals/VendorBillModal'),
  { ssr: false })
const PaymentModal = dynamic(
  () => import('@/app/(admin)/accounting/payment-management/modals/PaymentModal'),
  { ssr: false })

const refreshProcurement = () => revalidateDashboard('/api/analytics/procurement/')

const asArray = (value) => (Array.isArray(value) ? value : [])

/** The GRN list page loads warehouses and currencies and owns the create call; so does this. */
const GoodsReceipt = ({ companyId, onClose }) => {
  const [options, setOptions] = useState({ warehouses: [], currencies: [] })
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let live = true
    import('@/app/(admin)/inventory-management/manage-meterials-received/utils/grnApi')
      .then(({ grnApi }) => grnApi.getUtils(companyId))
      .then((utils) => {
        if (!live) return
        setOptions({ warehouses: asArray(utils?.warehouse), currencies: asArray(utils?.currency) })
      })
      .catch((err) => showToast(err.message || 'Failed to load receipt options.', 'danger'))
    return () => { live = false }
  }, [companyId])

  const warehouseOptions = useMemo(
    () => options.warehouses.map((w) => ({ value: w.id, label: `${w.code || ''} - ${w.name || ''}` })),
    [options.warehouses])
  const currencyOptions = useMemo(
    () => options.currencies.map((c) => ({ value: c.id, label: `${c.code} - ${c.name}` })),
    [options.currencies])

  const onSubmit = async (data) => {
    setSubmitting(true)
    try {
      const { grnApi } = await import('@/app/(admin)/inventory-management/manage-meterials-received/utils/grnApi')
      await grnApi.create(data)
      showToast('Materials Received record created successfully.', 'success')
      refreshProcurement()
      onClose()
    } catch (err) {
      showToast(err.message || 'Failed to create Materials Received record.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <CreateGrnModal
      show
      onHide={onClose}
      onSubmit={onSubmit}
      companyId={companyId}
      warehouseOptions={warehouseOptions}
      currencyOptions={currencyOptions}
      submitting={submitting}
    />
  )
}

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
      return <GoodsReceipt companyId={companyId} onClose={onClose} />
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
