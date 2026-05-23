'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { Alert, Col, Row } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageTitle from '@/components/PageTitle'
import PageAccessGuard from '@/components/PageAccessGuard'
import LoadingComponent from '@/components/LoadingComponent'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import { useModal } from '@/hooks/useModalView'
import useTimedState from '@/hooks/useTimedState'
import { usePagePermissions } from '@/hooks/usePermissions'

import RequisitionInfoHeader from './components/RequisitionInfoHeader'
import LineItemsSection from './components/LineItemsSection'
import EditRequisitionModal from './modals/EditRequisitionModal'
import AddEditLineItemModal from './modals/AddEditLineItemModal'
import { detailsApi } from './utils/detailsApi'
import SignatoryCard from '@/components/signatory/SignatoryCard'
import ItemRequisitionHistoryModal from '@/components/ItemRequisitionHistoryModal'

// ── Page Component ─────────────────────────────────────────────────────────
const RequisitionDetailsPage = () => {
  const { id } = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const from = searchParams.get('from')

  const {
    loading: permissionsLoading,
    hasPermission,
    isSuperUser,
  } = usePagePermissions('requisition', ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'approve', 'reject', 'submit'])

  const { loading: listPermLoading, hasPermission: hasListPermission } = usePagePermissions('requisition-list', ['view'])

  const uiPermissions = useMemo(
    () => ({
      canView: hasPermission('view'),
      canCreate: hasPermission('create'),
      canUpdate: hasPermission('update'),
      canDelete: hasPermission('delete'),
      canAuditView: hasPermission('audit-view'),
      canAuditViewModel: hasPermission('audit-view-model'),
      canApprove: hasPermission('approve'),
      canReject: hasPermission('reject'),
      canSubmit: hasPermission('submit'),
      canViewRequisitionList: hasListPermission('view'),
      isSuperUser,
    }),
    [hasPermission, hasListPermission, isSuperUser],
  )

  const [alert, setAlert] = useState({ show: false, message: '', type: '' })

  const showAlert = useCallback((message, type = 'success') => {
    if (type === 'danger') window.scrollTo({ top: 0, behavior: 'smooth' })
    setAlert({ show: true, message, type })
    const t = setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000)
    return () => clearTimeout(t)
  }, [])

  const dismissAlert = useCallback(() => setAlert({ show: false, message: '', type: '' }), [])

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

  // ── Data state ─────────────────────────────────────────────────────────
  const [requisition, setRequisition] = useState(null)
  const [lineItems, setLineItems] = useState([])
  const [lineItemsTotal, setLineItemsTotal] = useState(null)
  const [loadingDetail, setLoadingDetail] = useState(true)
  const [loadingItems, setLoadingItems] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [modalError, setModalError] = useTimedState('')
  const [selectedItem, setSelectedItem] = useState(null)
  const [lineItemSearch, setLineItemSearch] = useState('')

  // ── Derived permissions ────────────────────────────────────────────────
  const isDraft = requisition?.requisition_status === 'DRAFT'

  const canEdit = uiPermissions.canUpdate && isDraft
  const canSubmit = uiPermissions.canSubmit && isDraft && lineItems.length > 0
  const canDelete = uiPermissions.canDelete && isDraft

  // ── Fetch helpers ──────────────────────────────────────────────────────
  const fetchRequisition = useCallback(async () => {
    try {
      const data = await detailsApi.getRequisition(id)
      setRequisition(data)
    } catch (err) {
      showAlert(err.message || 'Failed to load requisition.', 'danger')
    }
  }, [id, showAlert])

  const fetchLineItems = useCallback(async () => {
    setLoadingItems(true)
    try {
      const { items, total } = await detailsApi.getLineItems(id)
      setLineItems(items)
      setLineItemsTotal(total)
    } catch (err) {
      showAlert(err.message || 'Failed to load line items.', 'danger')
    } finally {
      setLoadingItems(false)
    }
  }, [id, showAlert])

  const loadDetails = useCallback(async () => {
    if (!id) return
    ;(async () => {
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

  // ── Client-side line item search ───────────────────────────────────────
  const filteredLineItems = useMemo(() => {
    if (!lineItemSearch.trim()) return lineItems
    const q = lineItemSearch.toLowerCase()
    return lineItems.filter(
      (li) => li.item_name?.toLowerCase().includes(q) || li.item_sku?.toLowerCase().includes(q) || li.item_type_display?.toLowerCase().includes(q),
    )
  }, [lineItems, lineItemSearch])

  // ── Action handlers ────────────────────────────────────────────────────
  const handleEditRequisition = useCallback(
    async (payload) => {
      setSubmitting(true)
      setModalError('')
      try {
        const updated = await detailsApi.updateRequisition(id, payload)
        setRequisition(updated)
        editReqModal.hide()
        showAlert('Requisition updated successfully.', 'success')
      } catch (err) {
        setModalError(err.message || 'Failed to update requisition.')
      } finally {
        setSubmitting(false)
      }
    },
    [id, editReqModal, showAlert],
  ) // eslint-disable-line react-hooks/exhaustive-deps

  const handleAddLineItem = useCallback(
    async (payload) => {
      setSubmitting(true)
      setModalError('')
      try {
        await detailsApi.createLineItem({ ...payload, requisition: id })
        addItemModal.hide()
        showAlert('Line item added successfully.', 'success')
        await Promise.all([fetchLineItems(), fetchRequisition()])
      } catch (err) {
        setModalError(err.message || 'Failed to add line item.')
      } finally {
        setSubmitting(false)
      }
    },
    [id, addItemModal, showAlert, fetchLineItems, fetchRequisition],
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
        showAlert('Line item updated successfully.', 'success')
        await Promise.all([fetchLineItems(), fetchRequisition()])
      } catch (err) {
        setModalError(err.message || 'Failed to update line item.')
      } finally {
        setSubmitting(false)
      }
    },
    [selectedItem, editItemModal, showAlert, fetchLineItems, fetchRequisition],
  )

  const handleDeleteLineItemConfirm = useCallback(async () => {
    if (!selectedItem?.id) return
    setSubmitting(true)
    setModalError('')
    try {
      await detailsApi.deleteLineItem(selectedItem.id)
      deleteItemModal.hide()
      setSelectedItem(null)
      showAlert('Line item removed successfully.', 'success')
      await Promise.all([fetchLineItems(), fetchRequisition()])
    } catch (err) {
      setModalError(err.message || 'Failed to delete line item.')
    } finally {
      setSubmitting(false)
    }
  }, [selectedItem, deleteItemModal, showAlert, fetchLineItems, fetchRequisition])

  const handleSubmitRequisition = useCallback(async () => {
    setSubmitting(true)
    setModalError('')
    try {
      await detailsApi.submitRequisition(id)
      submitReqModal.hide()
      showAlert('Requisition submitted for approval.', 'success')
      await fetchRequisition()
    } catch (err) {
      setModalError(err.message || 'Failed to submit requisition.')
    } finally {
      setSubmitting(false)
    }
  }, [id, submitReqModal, showAlert, fetchRequisition])

  const handleDeleteRequisition = useCallback(async () => {
    setSubmitting(true)
    setModalError('')
    try {
      await detailsApi.deleteRequisition(id)
      deleteReqModal.hide()
      showAlert('Requisition deleted.', 'success')
      router.push('/requisition-management/requisition-list')
    } catch (err) {
      setModalError(err.message || 'Failed to delete requisition.')
    } finally {
      setSubmitting(false)
    }
  }, [id, deleteReqModal, showAlert, router])

  // ── Loading gate ───────────────────────────────────────────────────────
  if (permissionsLoading || listPermLoading || loadingDetail) {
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
        <PageTitle subName="Requisition Management" title="Requisition Details" />

        {alert.show && (
          <Row>
            <Col xl={12}>
              <Alert variant={alert.type} dismissible onClose={dismissAlert}>
                {alert.message}
              </Alert>
            </Col>
          </Row>
        )}

        {requisition && (
          <>
            <RequisitionInfoHeader
              requisition={requisition}
              canEdit={canEdit}
              canSubmit={canSubmit}
              canDelete={canDelete}
              canAuditView={uiPermissions.canAuditView}
              onBack={() => {
                if (from === 'approved') {
                  router.push('/requisition-management/approved-requisitions')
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
              onDownloadPdf={() => {
                /* PDF download — to be implemented */
              }}
              onHistory={historyModal.show}
            />

            <LineItemsSection
              lineItems={filteredLineItems}
              lineTotal={lineItemsTotal}
              loading={loadingItems}
              canEdit={canEdit}
              canAuditView={uiPermissions.canAuditView}
              canViewRequisitionList={uiPermissions.canViewRequisitionList}
              searchText={lineItemSearch}
              onSearchChange={setLineItemSearch}
              onClearSearch={() => setLineItemSearch('')}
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
          item_id={selectedItem?.requisition_item}
          project_code={requisition?.project_code}
          item_type={selectedItem?.requisition_item_type}
          project_work_id={selectedItem?.project_work}
          boq_header_line_item_id={selectedItem?.boq_header_line_item_id}
          budgeting_line_item_id={selectedItem?.budgeting_line_item_id}
          status={requisition?.requisition_status}
        />
      </>
    </PageAccessGuard>
  )
}

export default RequisitionDetailsPage
