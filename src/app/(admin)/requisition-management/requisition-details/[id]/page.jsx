'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { Col, Form, Modal } from 'react-bootstrap'
import AppButton from '@/components/AppButton'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageTitle from '@/components/PageTitle'
import PageAccessGuard from '@/components/PageAccessGuard'
import LoadingComponent from '@/components/LoadingComponent'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import { useModal } from '@/hooks/useModalView'
import useTimedState from '@/hooks/useTimedState'
import { useBulkPagePermissions } from '@/hooks/usePermissions'
import { showToast } from '@/utils/toast'
import { formatAmount } from '@/utils/numberFormatter'

import RequisitionInfoHeader from './components/RequisitionInfoHeader'
import LineItemsSection from './components/LineItemsSection'
import EditRequisitionModal from './modals/EditRequisitionModal'
import AddEditLineItemModal from './modals/AddEditLineItemModal'
import { detailsApi } from './utils/detailsApi'
import SignatoryCard from '@/components/signatory/SignatoryCard'
import ItemRequisitionHistoryModal from './modals/ItemRequisitionHistoryModal'
import { raisedRequisitionApi } from '../../../procurement-management/raised-requisitions-for-purchase/utils/raisedRequisitionApi'
import RaiseLineItemsForPoModal from './modals/RaiseLineItemsForPoModal'

// ── Page Component ─────────────────────────────────────────────────────────
const RequisitionDetailsPage = () => {
  const { id } = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const from = searchParams.get('from')

  const featuresConfig = useMemo(() => ({
    requisition: [
      'view',
      'create',
      'update',
      'delete',
      'audit-view',
      'audit-view-model',
      'approve',
      'reject',
      'submit',
      'export',
      'excel_export',
    ],
    'requisition-list': ['view'],
    'raised-requisitions-for-purchase': ['create'],
  }), [])

  const {
    loading: permissionsLoading,
    hasPermission,
    isSuperUser,
  } = useBulkPagePermissions(featuresConfig)

  const uiPermissions = useMemo(
    () => ({
      canView: hasPermission('requisition', 'view'),
      canCreate: hasPermission('requisition', 'create'),
      canUpdate: hasPermission('requisition', 'update'),
      canDelete: hasPermission('requisition', 'delete'),
      canAuditView: hasPermission('requisition', 'audit-view'),
      canAuditViewModel: hasPermission('requisition', 'audit-view-model'),
      canApprove: hasPermission('requisition', 'approve'),
      canReject: hasPermission('requisition', 'reject'),
      canSubmit: hasPermission('requisition', 'submit'),
      canExport: hasPermission('requisition', 'export'),
      canExportExcel: hasPermission('requisition', 'excel_export'),
      canViewRequisitionList: hasPermission('requisition-list', 'view'),
      canRaisePo: hasPermission('raised-requisitions-for-purchase', 'create'),
      isSuperUser,
    }),
    [hasPermission, isSuperUser],
  )

  // ── Modals ─────────────────────────────────────────────────────────────
  const editReqModal = useModal()
  const addItemModal = useModal()
  const editItemModal = useModal()
  const deleteItemModal = useModal()
  const submitReqModal = useModal()
  const deleteReqModal = useModal()
  const historyModal = useModal()
  const lineItemHistoryModal = useModal()
  const itemRequisitionHistoryModal = useModal()
  const summaryModal = useModal()
  const raiseForPoModal = useModal()

  // ── Data state ─────────────────────────────────────────────────────────
  const [requisition, setRequisition] = useState(null)
  const [lineItems, setLineItems] = useState([])
  const [lineItemsTotal, setLineItemsTotal] = useState(null)
  const [loadingDetail, setLoadingDetail] = useState(true)
  const [loadingItems, setLoadingItems] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [exportingPdf, setExportingPdf] = useState(false)
  const [exportingExcel, setExportingExcel] = useState(false)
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

  // Clear selection when mode changes
  useEffect(() => {
    setSelectedLineIds([])
  }, [selectionMode])

  // ── Derived permissions ────────────────────────────────────────────────
  const isDraft = requisition?.requisition_status === 'DRAFT'

  const canEdit = uiPermissions.canUpdate && isDraft
  const canSubmit = uiPermissions.canSubmit && isDraft && lineItems.length > 0
  const canDelete = uiPermissions.canDelete && isDraft
  const canShowAddToSummary = ['APPROVED', 'SUBMITTED'].includes(requisition?.requisition_status)
  const canShowRaiseForPo = uiPermissions.canRaisePo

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
    async (payload) => {
      setSubmitting(true)
      setModalError('')
      try {
        await detailsApi.createLineItem({ ...payload, requisition: id })
        addItemModal.hide()
        showToast('Line item added successfully.', 'success')
        await Promise.all([fetchLineItems(), fetchRequisition()])
      } catch (err) {
        setModalError(err.message || 'Failed to add line item.')
      } finally {
        setSubmitting(false)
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

  const handleSubmitRequisition = useCallback(async () => {
    setSubmitting(true)
    setModalError('')
    try {
      await detailsApi.submitRequisition(id)
      submitReqModal.hide()
      showToast('Requisition submitted for approval.', 'success')
      await fetchRequisition()
    } catch (err) {
      setModalError(err.message || 'Failed to submit requisition.')
    } finally {
      setSubmitting(false)
    }
  }, [id, submitReqModal, fetchRequisition])

  const handleDeleteRequisition = useCallback(async () => {
    setSubmitting(true)
    setModalError('')
    try {
      await detailsApi.deleteRequisition(id)
      deleteReqModal.hide()
      showToast('Requisition deleted.', 'success')
      router.push('/requisition-management/requisition-list')
    } catch (err) {
      setModalError(err.message || 'Failed to delete requisition.')
    } finally {
      setSubmitting(false)
    }
  }, [id, deleteReqModal, router])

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

  // ── Export Handlers ───────────────────────────────────────────────────
  const handleExportPdf = useCallback(async () => {
    setExportingPdf(true)
    try {
      const blob = await detailsApi.exportPdf(id)
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `Requisition_${requisition?.requisition_no || id}.pdf`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
      showToast('Requisition PDF exported successfully.', 'success')
    } catch (err) {
      showToast(err.message || 'Failed to export PDF.', 'danger')
    } finally {
      setExportingPdf(false)
    }
  }, [id, requisition])

  const handleExportExcel = useCallback(async () => {
    setExportingExcel(true)
    try {
      const blob = await detailsApi.exportExcel(id)
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `Requisition_${requisition?.requisition_no || id}.xlsx`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
      showToast('Requisition Excel exported successfully.', 'success')
    } catch (err) {
      showToast(err.message || 'Failed to export Excel.', 'danger')
    } finally {
      setExportingExcel(false)
    }
  }, [id, requisition])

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
    <PageAccessGuard featureName="requisition" requiredAction="view">
      <>
        <PageTitle title="Requisition Details" />

        {requisition && (
          <>
            <RequisitionInfoHeader
              requisition={requisition}
              canEdit={canEdit}
              canSubmit={canSubmit}
              canDelete={canDelete}
              canAuditView={uiPermissions.canAuditView}
              canExportPdf={uiPermissions.canExport}
              canExportExcel={uiPermissions.canExportExcel}
              onExportPdf={handleExportPdf}
              onExportExcel={handleExportExcel}
              exportingPdf={exportingPdf}
              exportingExcel={exportingExcel}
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
              onEdit={editReqModal.show}
              onSubmit={submitReqModal.show}
              onDelete={() => {
                setModalError('')
                deleteReqModal.show()
              }}
              onHistory={historyModal.show}
            />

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
            />

            {/* Signatories full row */}

            <Col xs={12}>
              <SignatoryCard
                signatory_details={requisition.signatory_details ?? {}}
                signatory_history={requisition.signatory_history ?? {}}
                objectId={requisition.id}
                modelName="requisition"
                status={requisition.requisition_status}
                uiPermissions={{ ...uiPermissions }}
                onActionSuccess={loadDetails}
              />
            </Col>
          </>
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
          }}
          onSave={handleAddLineItem}
          mode="add"
          requisition={requisition}
          submitting={submitting}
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

        {/* ── Submit Requisition ───────────────────────────────────────── */}
        {submitReqModal.open && (
          <ActionConfirmModal
            show={submitReqModal.open}
            onHide={() => {
              submitReqModal.hide()
              setModalError('')
            }}
            onConfirm={handleSubmitRequisition}
            actionName="Submit"
            icon="solar:check-circle-broken"
            variant="success"
            message={`Submit requisition "${requisition?.requisition_no || '—'}" for approval? This action cannot be undone.`}
            itemName={requisition?.requisition_no || '—'}
            submitting={submitting}
            error={modalError}
          />
        )}

        {/* ── Delete Requisition ───────────────────────────────────────── */}
        <DeleteConfirmModal
          show={deleteReqModal.open}
          title="Delete Requisition"
          message="Are you sure you want to permanently delete this requisition and all its line items?"
          itemName={requisition?.requisition_no || '—'}
          submitting={submitting}
          error={modalError}
          onHide={() => {
            deleteReqModal.hide()
            setModalError('')
          }}
          onConfirm={handleDeleteRequisition}
        />

        {/* ── Requisition History ─────────────────────────────────────── */}
        <RecordHistoryModal show={historyModal.open} modelName="Requisition" fetchData={() => detailsApi.getHistory(id)} onHide={historyModal.hide} />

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
