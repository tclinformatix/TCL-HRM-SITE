'use client'

import { useEffect, useMemo, useState } from 'react'
import dynamic from 'next/dynamic'
import { showToast } from '@/utils/toast'

const CreateGrnModal = dynamic(
  () => import('@/app/(admin)/inventory-management/manage-meterials-received/modals/CreateGrnModal'),
  { ssr: false })

const asArray = (value) => (Array.isArray(value) ? value : [])

/**
 * The goods-receipt module's own create modal, opened from a dashboard.
 *
 * Shared by the Procurement and Inventory dashboards. The GRN list page loads
 * warehouses and currencies and owns the create call; so does this -- nothing
 * here is a second form. `onDone` is the dashboard's side of the round trip:
 * revalidate whichever widgets the new receipt changes.
 */
const GoodsReceiptAction = ({ companyId, onClose, onDone }) => {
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
      onDone?.()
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

export default GoodsReceiptAction
