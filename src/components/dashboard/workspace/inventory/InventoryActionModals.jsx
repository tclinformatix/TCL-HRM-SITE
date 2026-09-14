'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import dynamic from 'next/dynamic'
import { useRouter } from 'next/navigation'
import { revalidateDashboard } from '@/hooks/useDashboardQuery'
import { showToast } from '@/utils/toast'
import GoodsReceiptAction from '../actions/GoodsReceiptAction'

/**
 * The inventory modules' own create modals, opened from the dashboard.
 *
 * Nothing here is a second form -- the twin of `ProcurementActionModals`. Each
 * entry mounts the modal its list page mounts, with the same props, so
 * validation, lookups and the create call are the module's. What this adds is
 * the dashboard's side of the round trip: afterwards, revalidate the inventory
 * widgets so the count the reader just cleared goes down without a reload.
 *
 * Most of these modals navigate to the new document themselves on success and
 * call `onHide` either way, so the revalidate runs on hide -- a background
 * refetch the server answers from a cache the save has already retired.
 *
 * Loaded with `next/dynamic` and mounted only while open: eight forms the
 * reader may never use cost nothing until one is asked for.
 */

const CreateFreeFormModal = dynamic(
  () => import('@/app/(admin)/inventory-management/material-issue/components/MaterialIssueCreateModal')
    .then((module) => module.CreateFreeFormModal),
  { ssr: false })
const CreateFromRequisitionModal = dynamic(
  () => import('@/app/(admin)/inventory-management/material-issue/components/MaterialIssueCreateModal')
    .then((module) => module.CreateFromRequisitionModal),
  { ssr: false })
const CreateFromGrnModal = dynamic(
  () => import('@/app/(admin)/inventory-management/material-issue/components/CreateFromGrnModal'),
  { ssr: false })
const StockTransferCreateModal = dynamic(
  () => import('@/app/(admin)/inventory-management/stock-transfer/components/StockTransferCreateModal'),
  { ssr: false })
const StockAdjustmentCreateModal = dynamic(
  () => import('@/app/(admin)/inventory-management/stock-adjustment/components/StockAdjustmentCreateModal'),
  { ssr: false })
const PhysicalCountCreateModal = dynamic(
  () => import('@/app/(admin)/inventory-management/stock-adjustment/components/PhysicalCountCreateModal'),
  { ssr: false })
const CreateQcModal = dynamic(
  () => import('@/app/(admin)/inventory-management/qc-inspection/modals/CreateQcModal'),
  { ssr: false })

const refreshInventory = () => {
  revalidateDashboard('/api/analytics/inventory/')
  revalidateDashboard('/api/analytics/approvals/')
}

const asArray = (value) => (Array.isArray(value) ? value : [])

/** The QC tab loads receipt options and owns the create call; so does this. */
const QualityInspection = ({ companyId, onClose }) => {
  const router = useRouter()
  const [grns, setGrns] = useState([])
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let live = true
    import('@/app/(admin)/inventory-management/qc-inspection/utils/qcApi')
      .then(({ qcApi }) => qcApi.getUtils(companyId))
      .then((utils) => { if (live) setGrns(asArray(utils?.grn)) })
      .catch((err) => showToast(err.message || 'Failed to load options.', 'danger'))
    return () => { live = false }
  }, [companyId])

  const grnOptions = useMemo(() => grns.map((g) => ({
    value: g.id,
    label: g.grn_no ? `${g.grn_no} (Challan: ${g.challan_no || 'N/A'})` : 'N/A',
  })), [grns])

  const onSubmit = async (grnId) => {
    setSubmitting(true)
    try {
      const { qcApi } = await import('@/app/(admin)/inventory-management/qc-inspection/utils/qcApi')
      const res = await qcApi.create(grnId)
      const qc = res?.data || res
      showToast('QC Inspection record created successfully.', 'success')
      refreshInventory()
      onClose()
      if (qc?.id) router.push(`/inventory-management/qc-inspection/${qc.id}?company=${companyId}`)
    } catch (err) {
      showToast(err.message || 'Failed to create QC Inspection record.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <CreateQcModal show onHide={onClose} onSubmit={onSubmit} grnOptions={grnOptions}
                   submitting={submitting} />
  )
}

/**
 * @param {object|null} action   `{key}` -- a `CREATE_ACTIONS` key
 * @param {string} companyId     ERP company UUID
 * @param {function} onClose
 */
const InventoryActionModals = ({ action, companyId, onClose }) => {
  const router = useRouter()
  const closeAndRefresh = useCallback(() => { refreshInventory(); onClose() }, [onClose])

  if (!action || !companyId) return null

  const shared = { show: true, companyId, onHide: closeAndRefresh }

  switch (action.key) {
    case 'create_grn':
      return (
        <GoodsReceiptAction companyId={companyId} onClose={onClose}
                            onDone={() => { refreshInventory(); revalidateDashboard('/api/analytics/procurement/') }} />
      )
    case 'create_issue':
      return <CreateFreeFormModal {...shared} />
    case 'create_issue_requisition':
      return <CreateFromRequisitionModal {...shared} />
    case 'create_issue_grn':
      return <CreateFromGrnModal {...shared} />
    case 'create_transfer':
      return <StockTransferCreateModal {...shared} />
    case 'create_adjustment':
      return <StockAdjustmentCreateModal {...shared} />
    case 'create_count':
      return (
        <PhysicalCountCreateModal
          {...shared}
          onSubmitSuccess={(id) => {
            refreshInventory()
            if (id) router.push(`/inventory-management/physical-count/${id}?company=${companyId}`)
          }}
        />
      )
    case 'create_qc':
      return <QualityInspection companyId={companyId} onClose={onClose} />
    default:
      return null
  }
}

export default InventoryActionModals
