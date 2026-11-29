'use client'

import useUtilsOptions from '@/hooks/useUtilsOptions'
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
const lazyGrnUtils = (params) =>
  import('@/app/(admin)/inventory-management/manage-meterials-received/utils/grnApi')
    .then(({ grnApi }) => grnApi.getUtils(params))

const GoodsReceiptAction = ({ companyId, onClose, onDone }) => {
  const [submitting, setSubmitting] = useState(false)

  // Paginated, server-searchable pickers (grn/utils `warehouse` / `currency`)
  const warehouseField = useUtilsOptions(lazyGrnUtils, 'warehouse', {
    params: { company_id: companyId },
    enabled: !!companyId,
    labelKey: (w) => `${w.code || ''} - ${w.name || ''}`,
  })
  const currencyField = useUtilsOptions(lazyGrnUtils, 'currency', {
    params: { company_id: companyId },
    enabled: !!companyId,
    labelKey: (c) => `${c.code} - ${c.name}`,
    searchParam: 'currency_search',
  })
  const warehouseOptions = warehouseField.options
  const currencyOptions = currencyField.options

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
      warehouseDropdown={warehouseField.dropdownProps}
      currencyOptions={currencyOptions}
      currencyDropdown={currencyField.dropdownProps}
      submitting={submitting}
    />
  )
}

export default GoodsReceiptAction
