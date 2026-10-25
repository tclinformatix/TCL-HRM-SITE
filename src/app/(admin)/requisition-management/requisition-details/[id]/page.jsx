'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { Col, Form, Modal, Row, Badge } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import PageTitle from '@/components/ui/PageTitle'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import LoadingComponent from '@/components/ui/LoadingComponent'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { useModal } from '@/hooks/useModalView'
import useTimedState from '@/hooks/useTimedState'
import useModulePermissions from '@/hooks/useModulePermissions'
import { showToast } from '@/utils/toast'
import { formatAmount } from '@/utils/numberFormatter'

import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard'
import { STATUS_COLORS, PRIORITY_COLORS, fmtDate, fmt } from '../../requisition-list/utils/helper'

import LineItemsSection from './components/LineItemsSection'
import EditRequisitionModal from './modals/EditRequisitionModal'
import AddEditLineItemModal from './modals/AddEditLineItemModal'
import { detailsApi } from './utils/detailsApi'
import MaterialIssueConsumptionPanel from '@/components/views/MaterialIssueConsumptionPanel'
import RequisitionStockTransferPanel from '@/components/views/RequisitionStockTransferPanel'
import RequisitionPurchaseOrderPanel from '@/components/views/RequisitionPurchaseOrderPanel'
import { FULFILMENT_STATUS_COLORS, humanizeStatus } from '@/components/views/fulfilmentStatus'
import SignatoryApprovalButton from '@/components/signatory/SignatoryApprovalButton'
import ItemRequisitionHistoryModal from './modals/ItemRequisitionHistoryModal'
import { raisedRequisitionApi } from '../../../procurement-management/raised-requisitions-for-purchase/utils/raisedRequisitionApi'
import RaiseLineItemsForPoModal from './modals/RaiseLineItemsForPoModal'
import AdjustQuantitiesModal from './modals/AdjustQuantitiesModal'
import QuantityAdjustmentHistoryModal from './modals/QuantityAdjustmentHistoryModal'

// ── Page Component ─────────────────────────────────────────────────────────
const RequisitionDetailsPage = () => {
  const { id } = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const from = searchParams.get('from')

  // The requisition page and its endpoints are one feature, `requisition-list` — the menu
  // key. The decorators used to name a second feature, `requisition`, that the menu never
  // declared, so HRM created it under the ERP service root and the two drifted: the list
  // page could only ever be granted View while every mutation checked a feature nobody
  // could find in the matrix.
  //
  // Only the actions a decorator actually declares are asked for here. `approve`, `reject`
  // and `excel_export` were in this list and no decorator anywhere declares them for any
  // requisition feature, so they were permanently ungrantable. Submitting is guarded by
  // `('requisition-list', 'update')` on the server (`submit_requisition`), so it keys off
  // update rather than a `submit` action that does not exist.
  const { loading: reqPermissionsLoading, can: canRequisition } = useModulePermissions('requisition-list', [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
    'audit-view-model',
    'export',
    'submit'
  ])
  const { loading: raisePermissionsLoading, can: canRaise } = useModulePermissions('raised-requisitions-for-purchase', ['create'])

  const permissionsLoading = reqPermissionsLoading || raisePermissionsLoading

  const uiPermissions = useMemo(
    () => ({
      canView: canRequisition?.view,
      canCreate: canRequisition?.create,
      canUpdate: canRequisition?.update,
      canDelete: canRequisition?.delete,
      canAuditView: canRequisition?.auditView,
      canAuditViewModel: canRequisition?.auditViewModel,
      canSubmit: canRequisition?.submit,
      canExport: canRequisition?.export,
      canViewRequisitionList: canRequisition?.view,
      canRaisePo: canRaise?.create,
    }),
    [canRequisition, canRaise],
  )

  // ── Modals ─────────────────────────────────────────────────────────────
  const editReqModal = useModal()
  const addItemModal = useModal()
  const editItemModal = useModal()
  const deleteItemModal = useModal()
  const lineItemHistoryModal = useModal()
  const itemRequisitionHistoryModal = useModal()
  const summaryModal = useModal()
  const raiseForPoModal = useModal()
  const adjustQtyModal = useModal()
  const adjustHistoryModal = useModal()

  // ── Data state ─────────────────────────────────────────────────────────
  const [requisition, setRequisition] = useState(null)
  const [lineItems, setLineItems] = useState([])
  const [lineItemsTotal, setLineItemsTotal] = useState(null)
  const [loadingDetail, setLoadingDetail] = useState(true)
  const [loadingItems, setLoadingItems] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [addItemSubmittingAction, setAddItemSubmittingAction] = useState(null) // 'save' | 'saveAndNew' | null
  const [addItemResetToken, setAddItemResetToken] = useState(0)
  const [modalError, setModalError] = useTimedState('')
  const [summaryError, setSummaryError] = useTimedState('')
  const [selectedItem, setSelectedItem] = useState(null)
  const [lineItemSearch, setLineItemSearch] = useState('')
  const [selectedLineIds, setSelectedLineIds] = useState([])
  const [headerTypeOptions, setHeaderTypeOptions] = useState([])
  const [headerType, setHeaderType] = useState('')
  const [summarySubmitting, setSummarySubmitting] = useState(false)
  const [raisingForPo, setRaisingForPo] = useState(false)
  const [raiseForPoError, setRaiseForPoError] = useTimedState('')
  const [selectionMode, setSelectionMode] = useState(null)
  const [adjustingQty, setAdjustingQty] = useState(false)

  // Clear selection when mode changes
  useEffect(() => {
    setSelectedLineIds([])
  }, [selectionMode])

  // ── Derived permissions ────────────────────────────────────────────────
  const canEdit = Boolean(uiPermissions.canUpdate && requisition?.can_edit)
  const canSubmit = Boolean(uiPermissions.canSubmit && requisition?.can_submit)
  const canDelete = Boolean(uiPermissions.canDelete && requisition?.can_delete)
  const canShowAddToSummary = ['APPROVED', 'SUBMITTED'].includes(requisition?.requisition_status)
  const canShowRaiseForPo = uiPermissions.canRaisePo
  // The server decides: only the signatory whose approval is pending, while SUBMITTED.
  const canAdjustQuantities = Boolean(requisition?.can_adjust_quantities)

  // ── Fetch helpers ──────────────────────────────────────────────────────
  const fetchRequisition = useCallback(async () => {
    try {
      const data = await detailsApi.getRequisition(id)
      setRequisition(data)
    } catch (err) {
      showToast(err.message || 'Failed to load requisition.', 'danger')
    }
  }, [id])

  const fetchLineItems = useCallback(async () => {
    setLoadingItems(true)
    try {
      const { items, total } = await detailsApi.getLineItems(id)
      setLineItems(items)
      setLineItemsTotal(total)
    } catch (err) {
      showToast(err.message || 'Failed to load line items.', 'danger')
    } finally {
      setLoadingItems(false)
    }
  }, [id])

  const loadDetails = useCallback(async () => {
    if (!id) return
      ; (async () => {
        setLoadingDetail(true)
        try {
          await Promise.all([fetchRequisition(), fetchLineItems()])
        } finally {
          setLoadingDetail(false)
        }
      })()
  }, [id, fetchRequisition, fetchLineItems])

  // ── Initial load ───────────────────────────────────────────────────────
  useEffect(() => {
    loadDetails()
  }, [loadDetails]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let active = true
      ; (async () => {
        try {
          const data = await detailsApi.getLineHeaderTypes()
          const headerTypeMap = data?.header_type || {}
          if (active) {
            setHeaderTypeOptions(Object.entries(headerTypeMap).map(([value, label]) => ({ value, label })))
          }
        } catch (err) {
          showToast(err.message || 'Failed to load header types.', 'danger')
        }
      })()
    return () => {
      active = false
    }
  }, [])

  // ── Client-side line item search ───────────────────────────────────────
  const filteredLineItems = useMemo(() => {
    if (!lineItemSearch.trim()) return lineItems
    const q = lineItemSearch.toLowerCase()
    return lineItems.filter((li) => {
      const nameMatch = li.item_name?.toLowerCase().includes(q)
      const skuMatch = li.item_sku?.toLowerCase().includes(q)
      const typeMatch = li.item_type_display?.toLowerCase().includes(q)
      const hasTotal = li.line_total !== null && li.line_total !== undefined && !isNaN(Number(li.line_total))
      const totalRawMatch = hasTotal && String(li.line_total).toLowerCase().includes(q)
      const totalFormattedMatch = hasTotal && formatAmount(li.line_total).toLowerCase().includes(q)
      const remarksMatch = li.requisition_remarks?.toLowerCase().includes(q)
      return nameMatch || skuMatch || typeMatch || totalRawMatch || totalFormattedMatch || remarksMatch
    })
  }, [lineItems, lineItemSearch])

  const selectableLineItemIds = useMemo(() => {
    if (selectionMode === 'summary') {
      return lineItems.filter((li) => li.can_add_to_summary).map((li) => li.id)
    }
    if (selectionMode === 'po') {
      return lineItems.map((li) => li.id)
    }
    return []
  }, [lineItems, selectionMode])

  const visibleSelectableIds = useMemo(() => {
    if (selectionMode === 'summary') {
      return filteredLineItems.filter((li) => li.can_add_to_summary).map((li) => li.id)
    }
    if (selectionMode === 'po') {
      return filteredLineItems.map((li) => li.id)
    }
    return []
  }, [filteredLineItems, selectionMode])

  const allSelected = visibleSelectableIds.length > 0 && visibleSelectableIds.every((id) => selectedLineIds.includes(id))
  const someSelected = visibleSelectableIds.some((id) => selectedLineIds.includes(id))

  useEffect(() => {
    if (selectionMode && !selectableLineItemIds.length) {
      setSelectedLineIds([])
      return
    }
    if (selectionMode) {
      setSelectedLineIds((prev) => prev.filter((id) => selectableLineItemIds.includes(id)))
    }
  }, [selectableLineItemIds, selectionMode])

  // ── Action handlers ────────────────────────────────────────────────────
  const handleEditRequisition = useCallback(
    async (payload) => {
      setSubmitting(true)
      setModalError('')
      try {
        const updated = await detailsApi.updateRequisition(id, payload)
        setRequisition(updated)
        editReqModal.hide()
        showToast('Requisition updated successfully.', 'success')
      } catch (err) {
        setModalError(err.message || 'Failed to update requisition.')
      } finally {
        setSubmitting(false)
      }
    },
    [id, editReqModal],
  ) // eslint-disable-line react-hooks/exhaustive-deps

  const handleAddLineItem = useCallback(
    async (payload, { addNew = false } = {}) => {
      setSubmitting(true)
      setAddItemSubmittingAction(addNew ? 'saveAndNew' : 'save')
      setModalError('')
      try {
        await detailsApi.createLineItem({ ...payload, requisition: id })
        showToast('Line item added successfully.', 'success')
        if (addNew) {
          setAddItemResetToken((t) => t + 1)
        } else {
          addItemModal.hide()
        }
        await Promise.all([fetchLineItems(), fetchRequisition()])
      } catch (err) {
        setModalError(err.message || 'Failed to add line item.')
      } finally {
        setSubmitting(false)
        setAddItemSubmittingAction(null)
      }
    },
    [id, addItemModal, fetchLineItems, fetchRequisition],
  ) // eslint-disable-line react-hooks/exhaustive-deps

  const handleEditLineItem = useCallback(
    async (payload) => {
      if (!selectedItem?.id) return
      setSubmitting(true)
      setModalError('')
      try {
        await detailsApi.updateLineItem(selectedItem.id, payload)
        editItemModal.hide()
        setSelectedItem(null)
        showToast('Line item updated successfully.', 'success')
        await Promise.all([fetchLineItems(), fetchRequisition()])
      } catch (err) {
        setModalError(err.message || 'Failed to update line item.')
      } finally {
        setSubmitting(false)
      }
    },
    [selectedItem, editItemModal, fetchLineItems, fetchRequisition],
  )

  const handleDeleteLineItemConfirm = useCallback(async () => {
    if (!selectedItem?.id) return
    setSubmitting(true)
    setModalError('')
    try {
      await detailsApi.deleteLineItem(selectedItem.id)
      deleteItemModal.hide()
      setSelectedItem(null)
      showToast('Line item removed successfully.', 'success')
      await Promise.all([fetchLineItems(), fetchRequisition()])
    } catch (err) {
      setModalError(err.message || 'Failed to delete line item.')
    } finally {
      setSubmitting(false)
    }
  }, [selectedItem, deleteItemModal, fetchLineItems, fetchRequisition])

  const handleRefreshBudget = useCallback(async () => {
    try {
      await detailsApi.refreshBudgetSnapshot(id)
      await fetchLineItems()
      showToast('Budget figures refreshed.', 'success')
    } catch (err) {
      showToast(err.message || 'Failed to refresh budget figures.', 'danger')
    }
  }, [id, fetchLineItems])

  const handleToggleRow = useCallback((item, checked) => {
    const rowId = item.id
    if (!rowId) return
    setSelectedLineIds((prev) => (checked ? Array.from(new Set([...prev, rowId])) : prev.filter((id) => id !== rowId)))
  }, [])

  const handleToggleAll = useCallback(
    (checked) => {
      setSelectedLineIds((prev) => {
        const isIndeterminate = !allSelected && someSelected
        if (isIndeterminate) {
          return prev.filter((id) => !visibleSelectableIds.includes(id))
        }
        if (checked) {
          return Array.from(new Set([...prev, ...visibleSelectableIds]))
        }
        return prev.filter((id) => !visibleSelectableIds.includes(id))
      })
    },
    [visibleSelectableIds, allSelected, someSelected],
  )

  const selectedLineItems = useMemo(() => lineItems.filter((li) => selectedLineIds.includes(li.id)), [lineItems, selectedLineIds])

  const handleOpenSummary = useCallback(() => {
    if (!selectedLineIds.length) {
      showToast('Select at least one line item to add to summary.', 'warning')
      return
    }
    setSummaryError('')
    summaryModal.show()
  }, [selectedLineIds.length, setSummaryError, summaryModal])

  const handleSubmitSummary = useCallback(async () => {
    if (!selectedLineIds.length) {
      setSummaryError('Select at least one line item to add to summary.')
      return
    }
    if (!headerType) {
      setSummaryError('Header type is required.')
      return
    }
    setSummarySubmitting(true)
    setSummaryError('')
    try {
      await detailsApi.addMultipleToToday({
        requisition_lines: selectedLineIds,
        header_type: headerType,
      })
      showToast("Added to today's summary successfully.", 'success')
      setSelectedLineIds([])
      setHeaderType('')
      summaryModal.hide()
      setSelectionMode(null)
      await fetchLineItems()
    } catch (err) {
      setSummaryError(err?.message || 'Failed to add to summary.')
    } finally {
      setSummarySubmitting(false)
    }
  }, [selectedLineIds, headerType, summaryModal, fetchLineItems, setSummaryError, setSelectionMode])

  const handleOpenRaiseForPo = useCallback(() => {
    if (!selectedLineIds.length) {
      showToast('Select at least one line item to raise for PO.', 'warning')
      return
    }
    setRaiseForPoError('')
    raiseForPoModal.show()
  }, [selectedLineIds.length, setRaiseForPoError, raiseForPoModal])

  const handleRaiseLineItemsForPo = useCallback(
    async (modalPayload) => {
      setRaisingForPo(true)
      setRaiseForPoError('')
      try {
        const payload = {
          requisition_id: id,
          raise_entire: false,
          line_item_ids: selectedLineIds,
          remarks: modalPayload.remarks,
        }
        const result = await raisedRequisitionApi.create(payload)
        raiseForPoModal.hide()
        setSelectionMode(null)
        showToast('Successfully raised requisition line items for Purchase Order.', 'success')

        const company = requisition?.company_id || ''
        if (result?.id) {
          router.push(`/procurement-management/raised-requisitions-for-purchase/${result.id}?company_id=${company}&from=approved-requisitions`)
        } else {
          await fetchRequisition()
          await fetchLineItems()
        }
      } catch (err) {
        setRaiseForPoError(err.message || 'Failed to raise line items for Purchase Order.')
      } finally {
        setRaisingForPo(false)
      }
    },
    [id, selectedLineIds, requisition, router, fetchRequisition, fetchLineItems, raiseForPoModal, setRaiseForPoError],
  )

  const handleAdjustQuantities = useCallback(
    async (payload) => {
      setAdjustingQty(true)
      try {
        const result = await detailsApi.adjustLineQuantities(id, payload)
        adjustQtyModal.hide()
        showToast(result?.message || 'Quantities adjusted.', 'success')
        // Budget warnings: [{ type, line_id, message }]
        ;(result?.warnings || []).forEach((w) => showToast(w?.message || String(w), 'warning'))
        await Promise.all([fetchLineItems(), fetchRequisition()])
      } catch (err) {
        showToast(err.message || 'Failed to adjust quantities.', 'danger')
      } finally {
        setAdjustingQty(false)
      }
    },
    [id, adjustQtyModal, fetchLineItems, fetchRequisition],
  )

  const fetchQuantityAdjustments = useCallback(() => detailsApi.getQuantityAdjustments(id), [id])

  // ── Loading gate ───────────────────────────────────────────────────────
  if (permissionsLoading || loadingDetail) {
    return (
      <LoadingComponent
        subName="Requisition Management"
        title="Requisition Details"
        message={permissionsLoading ? 'Checking permissions…' : 'Loading requisition…'}
      />
    )
  }

  // ── Render ─────────────────────────────────────────────────────────────
  return (
    <PageAccessGuard featureName="requisition-list" requiredAction="view">
      <>
        <PageTitle title="Requisition Details" />

        {requisition && (
          <Row className="gy-3">
            <Col xs={12}>
              <DetailsPageHeader
                record={{
                  ...requisition,
                  status: requisition?.requisition_status,
                  can_submit: canSubmit,
                }}
                can={canRequisition}
                api={detailsApi}
                modelName="Requisition"
                actions={['submit', 'reopen', 'export', 'edit', 'delete', 'history']}
                exportPdfInNewTab
                title={
                  <span className="font-monospace">{requisition?.requisition_no}</span>
                }
                onBack={() => {
                  const issueId = searchParams.get('issueId')
                  const company = searchParams.get('company') || ''
                  if (from === 'approved') {
                    router.push('/requisition-management/approved-requisitions')
                  } else if ((from === 'material-issue' || issueId) && issueId) {
                    router.push(`/inventory-management/material-issue/${issueId}?company=${company}`)
                  } else {
                    router.push('/requisition-management/requisition-list')
                  }
                }}
                isEditing={false}
                setIsEditing={() => editReqModal.show()}
                canUpdate={canEdit}
                canDelete={canDelete}
                onDelete={() => detailsApi.deleteRequisition(id)}
                onDeleteSuccess={() => router.push('/requisition-management/requisition-list')}
                onWorkflowSuccess={loadDetails}
              />
            </Col>

            <Col xs={12}>
              <DetailsCard title="Overview" titleTrailing={
                <span className="d-flex align-items-center gap-3">
                  {/* Derived from the line fulfilment axes — distinct from requisition_status,
                      which stays the approval lifecycle. */}
                  <span className="d-flex align-items-center gap-1">
                    <span className="text-muted fs-12">Fulfilment:</span>
                    <span className={`badge badge-soft-${FULFILMENT_STATUS_COLORS[requisition?.fulfilment_status] ?? 'secondary'} border border-${FULFILMENT_STATUS_COLORS[requisition?.fulfilment_status] ?? 'secondary'} border-opacity-25 px-2 py-0.5 rounded fw-medium`}>
                      {humanizeStatus(requisition?.fulfilment_status, 'Not Started')}
                    </span>
                  </span>
                  <span className="d-flex align-items-center gap-1">
                    <span className="text-muted fs-12">Priority:</span>
                    <span className={`badge badge-soft-${PRIORITY_COLORS[requisition?.priority] ?? 'secondary'} border border-${PRIORITY_COLORS[requisition?.priority] ?? 'secondary'} border-opacity-25 px-2 py-0.5 rounded fw-medium`}>
                      {requisition?.priority_display}
                    </span>
                  </span>
                </span>
              }>
                <DetailsField label="Project">
                  {requisition.project_code ? (
                    <Link
                      href={`/project-management/project/${requisition.project_id || requisition.project || requisition.project_code}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="d-flex flex-column fw-semibold cursor-pointer fs-13 text-body-emphasis text-decoration-none"
                      style={{ whiteSpace: 'normal' }}
                      title="Click to view Project Details"
                    >
                      {requisition.project_name && (
                        <span className="text-body-emphasis fs-13 fw-semibold">
                          {requisition.project_name}
                          {requisition.project_short_name && (
                            <small className="text-muted fw-normal"> ({requisition.project_short_name})</small>
                          )}
                        </span>
                      )}

                      <span className="font-monospace text-primary">{requisition.project_code}</span>
                    </Link>
                  ) : (
                    <span className="text-body-emphasis fs-13 fw-semibold">{requisition.project_name || '—'}</span>
                  )}
                </DetailsField>

                <DetailsField label="Cost Center">
                  {requisition.cost_center_name ? (
                    <span className="text-body-emphasis fs-13 fw-semibold">
                      {requisition.cost_center_name}
                      {requisition.cost_center_short_name && (
                        <small className="d-block text-muted fw-normal">{requisition.cost_center_short_name}</small>
                      )}
                    </span>
                  ) : '—'}
                </DetailsField>

                <DetailsField label="From Store">
                  {requisition.from_store_name ? (
                    <a
                      href={`/inventory-management/warehouse-management/${requisition.from_store}?company=${requisition.company_id || searchParams.get('company') || searchParams.get('company_id') || ''}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="d-flex flex-column fw-semibold cursor-pointer fs-13 text-dark"
                      style={{ whiteSpace: 'normal' }}
                      title="Click to view From Store Details"
                    >
                      {requisition.from_store_name}
                      <span>
                        <span className="font-monospace text-primary">{requisition.from_store_code || '—'}</span>
                        {requisition.from_store_type && (
                          <small className="text-muted fw-normal"> · {requisition.from_store_type}</small>
                        )}
                      </span>
                    </a>
                  ) : <span className="text-muted">Vendor purchase (no store)</span>}
                </DetailsField>

                <DetailsField label="To Store">
                  {requisition.to_store_name ? (
                    <a
                      href={`/inventory-management/warehouse-management/${requisition.to_store}?company=${requisition.company_id || searchParams.get('company') || searchParams.get('company_id') || ''}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="d-flex flex-column fw-semibold cursor-pointer fs-13 text-dark"
                      style={{ whiteSpace: 'normal' }}
                      title="Click to view To Store Details"
                    >
                      {requisition.to_store_name}
                      <span>
                        <span className="font-monospace text-primary">{requisition.to_store_code || '—'}</span>
                        {requisition.to_store_type && (
                          <small className="text-muted fw-normal"> · {requisition.to_store_type}</small>
                        )}
                      </span>
                    </a>
                  ) : '—'}
                </DetailsField>

                <DetailsField label="Description" value={requisition.description} xl={6} lg={6} sm={12} fwSemibold={false} />
                <DetailsField label="Remarks" value={requisition.remarks} xl={6} lg={6} sm={12} fwSemibold={false} />

                <DetailsField label="Requested By" value={`${requisition.requested_by_name}${requisition.requested_by ? ` (${requisition.requested_by})` : ''}`} />
                <DetailsField label="Required By" value={fmtDate(requisition.required_by_date)} fontMonospace />
                <DetailsField label="Expected Delivery" value={fmtDate(requisition.expected_delivery_date)} fontMonospace />

                <DetailsField label="Created By">
                  <span className="text-dark fs-13 fw-semibold">
                    {`${requisition.created_by_name}${requisition.created_by ? ` (${requisition.created_by})` : ''}`}
                    <small className="d-block text-muted fw-normal font-monospace">{fmtDate(requisition.created_at)}</small>
                  </span>
                </DetailsField>

                {(requisition.submitted_by_name || requisition.submitted_by) && (
                  <DetailsField label="Submitted By">
                    <span className="text-dark fs-13 fw-semibold">
                      {`${requisition.submitted_by_name}${requisition.submitted_by ? ` (${requisition.submitted_by})` : ''}`}
                      <small className="d-block text-muted fw-normal font-monospace">{fmtDate(requisition.submitted_at)}</small>
                    </span>
                  </DetailsField>
                )}

                {(requisition.last_updated_by_name || requisition.last_updated_by) && (
                  <DetailsField label="Last Updated By">
                    <span className="text-dark fs-13 fw-semibold">
                      {`${requisition.last_updated_by_name}${requisition.last_updated_by ? ` (${requisition.last_updated_by})` : ''}`}
                      <small className="d-block text-muted fw-normal font-monospace">{fmtDate(requisition.last_updated_at)}</small>
                    </span>
                  </DetailsField>
                )}

                {(requisition.rejection_reason || requisition.rejected_by) && (
                  <>
                    <DetailsField label="Rejected By">
                      <span className="text-danger fs-13 fw-semibold">
                        {`${requisition.rejected_by_name || '—'}${requisition.rejected_by ? ` (${requisition.rejected_by})` : ''}`}
                        <small className="d-block text-muted fw-normal font-monospace">{fmtDate(requisition.rejected_at)}</small>
                      </span>
                    </DetailsField>
                    <DetailsField
                      label="Rejection Reason"
                      value={requisition.rejection_reason || '—'}
                      xl={6}
                      lg={6}
                      sm={12}
                      fwSemibold={false}
                    />
                  </>
                )}

                <Col xs={12}>
                  <hr className="my-2" />
                  <div className="d-flex align-items-center justify-content-between flex-wrap gap-3">
                    <div className="d-flex flex-wrap gap-4 align-items-center fs-13 mt-1">
                      <div>
                        <span className="text-muted me-1 select-none">Total Amount:</span>
                        <span className="fw-semibold text-primary font-monospace">{fmt(requisition.total_amount)}</span>
                      </div>
                      <div>
                        <span className="text-muted me-1 select-none">Items:</span>
                        <Badge bg="light" text="dark" className="border fw-semibold">{requisition.line_item_count ?? 0}</Badge>
                      </div>
                      <div>
                        <span className="text-muted me-1 select-none">Total Quantity:</span>
                        <span className="fw-semibold font-monospace">{requisition.total_quantity ?? 0}</span>
                      </div>
                    </div>

                    <SignatoryApprovalButton
                      signatory_details={requisition.signatory_details ?? {}}
                      signatory_history={requisition.signatory_history ?? {}}
                      objectId={requisition.id}
                      modelName="requisition"
                      status={requisition.requisition_status}
                      uiPermissions={{ ...uiPermissions }}
                      onActionSuccess={loadDetails}
                    />
                  </div>
                </Col>
              </DetailsCard>
            </Col>

            <Col xs={12}>
              <LineItemsSection
                requisition={requisition}
                lineItems={filteredLineItems}
                lineTotal={lineItemsTotal}
                loading={loadingItems}
                canEdit={canEdit}
                canAuditView={uiPermissions.canAuditView}
                canViewRequisitionList={uiPermissions.canViewRequisitionList}
                selectedLineIds={selectedLineIds}
                allSelected={allSelected}
                someSelected={someSelected}
                selectableCount={visibleSelectableIds.length}
                onToggleAll={handleToggleAll}
                onToggleRow={handleToggleRow}
                onOpenSummary={handleOpenSummary}
                onOpenRaiseForPo={handleOpenRaiseForPo}
                searchText={lineItemSearch}
                onSearchChange={setLineItemSearch}
                onClearSearch={() => setLineItemSearch('')}
                selectionMode={selectionMode}
                setSelectionMode={setSelectionMode}
                canShowAddToSummary={canShowAddToSummary}
                canShowRaiseForPo={canShowRaiseForPo}
                onAddItem={() => {
                  setModalError('')
                  setAddItemResetToken(0)
                  addItemModal.show()
                }}
                onEditItem={(item) => {
                  setSelectedItem(item)
                  setModalError('')
                  editItemModal.show()
                }}
                onDeleteItem={(item) => {
                  setSelectedItem(item)
                  setModalError('')
                  deleteItemModal.show()
                }}
                onViewHistory={(item) => {
                  setSelectedItem(item)
                  lineItemHistoryModal.show()
                }}
                onItemHistory={(item) => {
                  setSelectedItem(item)
                  itemRequisitionHistoryModal.show()
                }}
                onRefreshBudget={handleRefreshBudget}
                canRefreshBudget={requisition?.requisition_status === 'DRAFT'}
                canAdjustQuantities={canAdjustQuantities}
                onAdjustQuantities={adjustQtyModal.show}
                adjustmentCount={requisition?.quantity_adjustment_count ?? 0}
                onViewAdjustments={adjustHistoryModal.show}
              />
            </Col>

            {/* Procurement trail — purchase orders raised against this requisition */}
            <Col xs={12}>
              <RequisitionPurchaseOrderPanel
                fetchFn={detailsApi.getPurchaseOrders}
                recordId={requisition?.id}
                companyId={requisition?.company_id || searchParams.get('company') || ''}
              />
            </Col>

            {/* Fulfilment trail — material issues raised against this requisition */}
            <Col xs={12}>
              <MaterialIssueConsumptionPanel
                fetchFn={detailsApi.getMaterialIssues}
                recordId={requisition?.id}
                companyId={requisition?.company_id || searchParams.get('company') || ''}
                title="Material Issues (Fulfilment)"
                emptyText="No material has been issued against this requisition yet."
                showQuantity={false}
              />
            </Col>

            {/* Delivery trail — stock transfers delivering against this requisition */}
            <Col xs={12}>
              <RequisitionStockTransferPanel
                fetchFn={detailsApi.getStockTransfers}
                recordId={requisition?.id}
                companyId={requisition?.company_id || searchParams.get('company') || ''}
              />
            </Col>

          </Row>
        )}

        {/* ── Edit Requisition ────────────────────────────────────────── */}
        <EditRequisitionModal
          show={editReqModal.open}
          onHide={() => {
            editReqModal.hide()
            setModalError('')
          }}
          onSave={handleEditRequisition}
          requisition={requisition}
          submitting={submitting}
          error={modalError}
        />

        {/* ── Add Line Item ────────────────────────────────────────────── */}
        <AddEditLineItemModal
          show={addItemModal.open}
          onHide={() => {
            addItemModal.hide()
            setModalError('')
            setAddItemResetToken(0)
          }}
          onSave={handleAddLineItem}
          mode="add"
          requisition={requisition}
          submitting={submitting}
          submittingAction={addItemSubmittingAction}
          resetToken={addItemResetToken}
          error={modalError}
        />

        {/* ── Edit Line Item ───────────────────────────────────────────── */}
        <AddEditLineItemModal
          show={editItemModal.open}
          onHide={() => {
            editItemModal.hide()
            setSelectedItem(null)
            setModalError('')
          }}
          onSave={handleEditLineItem}
          mode="edit"
          lineItem={selectedItem}
          requisition={requisition}
          submitting={submitting}
          error={modalError}
        />

        {/* ── Delete Line Item ─────────────────────────────────────────── */}
        <DeleteConfirmModal
          show={deleteItemModal.open}
          title="Remove Line Item"
          message="Are you sure you want to remove this line item from the requisition?"
          itemName={selectedItem?.item_name || '—'}
          submitting={submitting}
          error={modalError}
          onHide={() => {
            deleteItemModal.hide()
            setSelectedItem(null)
            setModalError('')
          }}
          onConfirm={handleDeleteLineItemConfirm}
        />

        {/* ── Line Item History ────────────────────────────────────────── */}
        <RecordHistoryModal
          show={lineItemHistoryModal.open}
          modelName={selectedItem ? `Line Item — ${selectedItem.item_name || `Line ${selectedItem.line_no}`}` : 'Line Item'}
          fetchData={() => detailsApi.getLineItemHistory(selectedItem?.id)}
          onHide={() => {
            lineItemHistoryModal.hide()
            setSelectedItem(null)
          }}
        />

        {/* ── Item Requisition History ─────────────────────────────────── */}
        <ItemRequisitionHistoryModal
          show={itemRequisitionHistoryModal.open}
          onHide={() => {
            itemRequisitionHistoryModal.hide()
            setSelectedItem(null)
          }}
          companyId={requisition?.company_id}
          item_id={selectedItem?.requisition_item}
          project_code={requisition?.project_code}
          item_type={selectedItem?.requisition_item_type}
          project_work_id={selectedItem?.project_work}
          boq_header_line_item_id={selectedItem?.boq_header_line_item_id}
          budgeting_line_item_id={selectedItem?.budgeting_line_item_id}
          status={requisition?.requisition_status}
        />

        <Modal
          show={summaryModal.open}
          onHide={() => {
            summaryModal.hide()
            setSummaryError('')
          }}
          size="lg"
          centered>
          <Modal.Header closeButton>
            <Modal.Title>Add to Summary</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            {summaryError && <div className="alert alert-danger py-2 small">{summaryError}</div>}

            <div className="mb-3">
              <div className="fw-medium mb-2">Selected Items</div>
              {selectedLineItems.length ? (
                <ul className="mb-0">
                  {selectedLineItems.map((item) => (
                    <li key={item.id}>
                      <span className="fw-semibold">{item.item_name || `Line ${item.line_no || '—'}`}</span>
                      <span className="text-muted"> — {item.item_type_display || item.project_work_name || '—'}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <small className="text-muted">No line items selected.</small>
              )}
            </div>

            <Form.Group>
              <Form.Label className="fw-medium">Header Type</Form.Label>
              <UniversalSearchableDropdown
                options={headerTypeOptions}
                value={headerType}
                onChange={(e) => setHeaderType(e.target.value)}
                placeholder="Select header type"
                name="header_type"
                icon="solar:clipboard-text-broken"
                isInvalid={!!summaryError && !headerType}
                renderInPortal
                hidePlaceholderOption
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <AppButton
              variant="outline-secondary"
              onClick={() => {
                summaryModal.hide()
                setSummaryError('')
              }}
              disabled={summarySubmitting}>
              Cancel
            </AppButton>
            <AppButton variant="primary" onClick={handleSubmitSummary} disabled={summarySubmitting || !selectedLineIds.length || !headerType}>
              {summarySubmitting ? 'Saving...' : 'Add to Summary'}
            </AppButton>
          </Modal.Footer>
        </Modal>

        <AdjustQuantitiesModal
          show={adjustQtyModal.open}
          onHide={adjustQtyModal.hide}
          lineItems={lineItems}
          onSave={handleAdjustQuantities}
          saving={adjustingQty}
        />

        <QuantityAdjustmentHistoryModal
          show={adjustHistoryModal.open}
          onHide={adjustHistoryModal.hide}
          fetchData={fetchQuantityAdjustments}
        />

        <RaiseLineItemsForPoModal
          show={raiseForPoModal.open}
          onHide={raiseForPoModal.hide}
          onSave={handleRaiseLineItemsForPo}
          requisition={requisition}
          selectedLineCount={selectedLineIds.length}
          submitting={raisingForPo}
          error={raiseForPoError}
        />
      </>
    </PageAccessGuard>
  )
}

export default RequisitionDetailsPage
