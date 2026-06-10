'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { Card, CardBody, Col, Row, Badge } from 'react-bootstrap'
import Button from '@/components/AppButton'
import BackButton from '@/components/BackButton'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageTitle from '@/components/PageTitle'
import PageAccessGuard from '@/components/PageAccessGuard'
import LoadingComponent from '@/components/LoadingComponent'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import TableView from '@/components/TableView'
import { useModal } from '@/hooks/useModalView'
import { useBulkPagePermissions } from '@/hooks/usePermissions'
import { showToast } from '@/utils/toast'

import { supplierQuotationApi } from '../utils/supplierQuotationApi'
import { rfqApi } from '../../request-for-quotation/utils/rfqApi'
import { useSupplierQuotationDetailTableConfig } from '../hooks/useSupplierQuotationDetailTableConfig'
import CreateQuotationLineItemModal from '../components/CreateQuotationLineItemModal'

const SupplierQuotationDetailsPage = () => {
  const { id } = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const companyId = searchParams.get('company_id') || ''

  // Permissions setup
  const {
    permissions: bulkPermissions,
    loading: permissionsLoading,
  } = useBulkPagePermissions({
    'supplier-quotation': ['view', 'audit-view', 'audit-view-model', 'submit', 'cancel'],
    'supplier-quotation-line-items': ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  })

  const can = useMemo(
    () => ({
      view: bulkPermissions['supplier-quotation']?.['view'] || false,
      update: bulkPermissions['supplier-quotation']?.['view'] || false, // Inline updates of line items
      auditView: bulkPermissions['supplier-quotation']?.['audit-view'] || false,
      auditViewModel: bulkPermissions['supplier-quotation']?.['audit-view-model'] || false,
      submit: bulkPermissions['supplier-quotation']?.['submit'] || false,
      cancel: bulkPermissions['supplier-quotation']?.['cancel'] || false,
    }),
    [bulkPermissions]
  )

  const lineItemCan = useMemo(
    () => ({
      view: bulkPermissions['supplier-quotation-line-items']?.['view'] || false,
      create: bulkPermissions['supplier-quotation-line-items']?.['create'] || false,
      update: bulkPermissions['supplier-quotation-line-items']?.['update'] || false,
      delete: bulkPermissions['supplier-quotation-line-items']?.['delete'] || false,
      auditView: bulkPermissions['supplier-quotation-line-items']?.['audit-view'] || false,
      auditViewModel: bulkPermissions['supplier-quotation-line-items']?.['audit-view-model'] || false,
    }),
    [bulkPermissions]
  )

  // State Management
  const [record, setRecord] = useState(null)
  const [loading, setLoading] = useState(true)
  const [rfqLineItems, setRfqLineItems] = useState([])

  // Modal loaders
  const [submitting, setSubmitting] = useState(false)
  const [actionLoading, setActionLoading] = useState(false)

  // Actions Confirm modals
  const markViewedModal = useModal()
  const submitModal = useModal()
  const cancelModal = useModal()

  // History modals
  const historyModal = useModal()
  const lineItemHistoryModal = useModal()
  const lineItemModelHistoryModal = useModal()
  const addLineItemModal = useModal()

  const [historyLineItemId, setHistoryLineItemId] = useState(null)
  const [editingLineId, setEditingLineId] = useState(null)

  // Inline line item inputs state
  const [editLineUnitPrice, setEditLineUnitPrice] = useState('')
  const [editLineVatPercentage, setEditLineVatPercentage] = useState('')
  const [editLineAitPercentage, setEditLineAitPercentage] = useState('')
  const [editLineDiscount, setEditLineDiscount] = useState('')
  const [editLineNotes, setEditLineNotes] = useState('')

  // Fetch RFQ Line Items
  const fetchRfqLineItems = useCallback(async (rfqId) => {
    if (!rfqId) return
    try {
      const res = await rfqApi.getDetails(rfqId)
      const rfqData = res?.data || res
      setRfqLineItems(rfqData?.line_items || [])
    } catch (err) {
      console.error('Failed to load RFQ line items:', err)
    }
  }, [])

  // Fetch Supplier Quotation details
  const fetchDetails = useCallback(async (showPageLoader = true) => {
    if (!id) return
    if (showPageLoader) {
      setLoading(true)
    }
    try {
      const res = await supplierQuotationApi.getDetails(id)
      const data = res?.data || res
      setRecord(data)
      if (data?.rfq) {
        fetchRfqLineItems(data.rfq)
      }
    } catch (err) {
      showToast(err.message || 'Failed to load supplier quotation details.', 'danger')
    } finally {
      if (showPageLoader) {
        setLoading(false)
      }
    }
  }, [id, fetchRfqLineItems])

  useEffect(() => {
    fetchDetails()
  }, [fetchDetails])

  // Mark as Viewed action handler
  const handleMarkViewedConfirm = useCallback(async () => {
    setActionLoading(true)
    try {
      await supplierQuotationApi.markAsViewed(id)
      markViewedModal.hide()
      showToast('Supplier quotation marked as viewed.', 'success')
      fetchDetails(false)
    } catch (err) {
      showToast(err.message || 'Failed to mark as viewed.', 'danger')
    } finally {
      setActionLoading(false)
    }
  }, [id, markViewedModal, fetchDetails])

  // Submit action handler
  const handleSubmitConfirm = useCallback(async () => {
    setActionLoading(true)
    try {
      await supplierQuotationApi.submit(id)
      submitModal.hide()
      showToast('Supplier quotation submitted successfully.', 'success')
      fetchDetails(false)
    } catch (err) {
      showToast(err.message || 'Failed to submit supplier quotation.', 'danger')
    } finally {
      setActionLoading(false)
    }
  }, [id, submitModal, fetchDetails])

  // Cancel action handler
  const handleCancelConfirm = useCallback(async () => {
    setActionLoading(true)
    try {
      await supplierQuotationApi.cancel(id)
      cancelModal.hide()
      showToast('Supplier quotation cancelled successfully.', 'success')
      fetchDetails(false)
    } catch (err) {
      showToast(err.message || 'Failed to cancel supplier quotation.', 'danger')
    } finally {
      setActionLoading(false)
    }
  }, [id, cancelModal, fetchDetails])

  // Inline editing actions
  const handleStartEditLine = (item) => {
    setEditingLineId(item.id)
    setEditLineUnitPrice(String(item.unit_price || ''))
    setEditLineVatPercentage(String(item.value_added_tax_percentage || '0'))
    setEditLineAitPercentage(String(item.advance_income_tax_percentage || '0'))
    setEditLineDiscount(String(item.discount_amount || '0'))
    setEditLineNotes(item.notes || '')
  }

  const handleCancelEditLine = () => {
    setEditingLineId(null)
    setEditLineUnitPrice('')
    setEditLineVatPercentage('')
    setEditLineAitPercentage('')
    setEditLineDiscount('')
    setEditLineNotes('')
  }

  const handleSaveLine = async (lineId) => {
    if (!editLineUnitPrice || Number(editLineUnitPrice) < 0) {
      showToast('Unit price must be zero or positive.', 'danger')
      return
    }
    setSubmitting(true)
    try {
      const payload = {
        unit_price: Number(editLineUnitPrice).toFixed(3),
        value_added_tax_percentage: Number(editLineVatPercentage || 0).toFixed(2),
        advance_income_tax_percentage: Number(editLineAitPercentage || 0).toFixed(2),
        discount_amount: Number(editLineDiscount || 0).toFixed(3),
        notes: editLineNotes.trim() || '',
      }
      await supplierQuotationApi.updateLineItem(lineId, payload)
      showToast('Line item updated successfully.', 'success')
      setEditingLineId(null)
      fetchDetails(false)
    } catch (err) {
      showToast(err.message || 'Failed to update line item.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteLine = async (lineId) => {
    if (!confirm('Are you sure you want to delete this line item?')) return
    setSubmitting(true)
    try {
      await supplierQuotationApi.deleteLineItem(lineId)
      showToast('Line item deleted successfully.', 'success')
      fetchDetails(false)
    } catch (err) {
      showToast(err.message || 'Failed to delete line item.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Create new line item
  const handleCreateLineItem = async (payload) => {
    setSubmitting(true)
    try {
      const fullPayload = {
        ...payload,
        supplier_quotation_id: id,
      }
      await supplierQuotationApi.createLineItem(fullPayload)
      showToast('Line item added successfully.', 'success')
      addLineItemModal.hide()
      fetchDetails(false)
    } catch (err) {
      showToast(err.message || 'Failed to add line item.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const getStatusBadge = (statusValue) => {
    const text = record?.status_display || statusValue || '—'
    let bgVariant = 'secondary'

    if (statusValue === 'PENDING') bgVariant = 'warning'
    else if (statusValue === 'VIEWED') bgVariant = 'info'
    else if (statusValue === 'SUBMITTED') bgVariant = 'success'
    else if (statusValue === 'CANCELLED') bgVariant = 'danger'

    return (
      <Badge bg={bgVariant} className="fw-semibold">
        {text}
      </Badge>
    )
  }

  // Derived variables
  const isPending = record?.quotation_status === 'PENDING'
  const canEdit = lineItemCan.update && isPending
  const canDelete = lineItemCan.delete && isPending

  const items = useMemo(() => {
    if (!record) return []
    return record.line_items || []
  }, [record])

  const quotedRfqLineItemIds = useMemo(() => {
    return items.map((item) => String(item.rfq_line_item))
  }, [items])

  const { columns, actions: tableActions } = useSupplierQuotationDetailTableConfig({
    editingLineId,
    editLineUnitPrice,
    setEditLineUnitPrice,
    editLineVatPercentage,
    setEditLineVatPercentage,
    editLineAitPercentage,
    setEditLineAitPercentage,
    editLineDiscount,
    setEditLineDiscount,
    editLineNotes,
    setEditLineNotes,
    submitting,
    canEdit,
    canDelete,
    can: lineItemCan,
    handleSaveLine,
    handleCancelEditLine,
    handleStartEditLine,
    handleDeleteLine,
    setHistoryLineItemId,
    lineItemHistoryModal,
  })

  if (permissionsLoading || loading) {
    return (
      <LoadingComponent
        subName="Procurement Management"
        title="Supplier Quotation Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading Details...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="supplier-quotation" requiredAction="view">
      <>
        {/* Title area */}
        <PageTitle subName="Procurement" title="Supplier Quotation Details" />

        {/* Toolbar Header Row */}
        <Row className="mb-3">
          <Col xl={12}>
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
              <div className="d-flex align-items-center gap-3 flex-nowrap">
                <BackButton
                  onClick={() => {
                    const fromPage = searchParams.get('from')
                    const sourceId = searchParams.get('source_id')
                    if (fromPage === 'po' && sourceId) {
                      router.push(`/procurement-management/purchase-order/${sourceId}?company_id=${companyId}`)
                    } else if (fromPage === 'rfq' && sourceId) {
                      router.push(`/procurement-management/request-for-quotation/${sourceId}?company_id=${companyId}`)
                    } else {
                      router.push(`/procurement-management/supplier-quotation?company_id=${companyId}`)
                    }
                  }}
                />
                <div>
                  <h5 className="mb-0 font-monospace">
                    {record?.quotation_no || 'Supplier Quotation'}
                  </h5>
                  <div className="mt-1">{getStatusBadge(record?.quotation_status)}</div>
                </div>
              </div>

              <div className="d-flex flex-nowrap align-items-center justify-content-end gap-2">
                {record?.can_mark_viewed && (
                  <Button
                    variant="soft-info"
                    size="sm"
                    className="d-inline-flex align-items-center text-nowrap"
                    onClick={markViewedModal.show}
                  >
                    <IconifyIcon icon="solar:eye-broken" className="me-1" />
                    Mark as Viewed
                  </Button>
                )}
                {record?.can_submit && (
                  <Button
                    variant="soft-success"
                    size="sm"
                    className="d-inline-flex align-items-center text-nowrap"
                    onClick={submitModal.show}
                  >
                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                    Submit
                  </Button>
                )}
                {record?.can_cancel && (
                  <Button
                    variant="soft-danger"
                    size="sm"
                    className="d-inline-flex align-items-center text-nowrap"
                    onClick={cancelModal.show}
                  >
                    <IconifyIcon icon="solar:close-circle-broken" className="me-1" />
                    Cancel
                  </Button>
                )}
                {can.auditView && (
                  <Button
                    variant="secondary"
                    size="sm"
                    className="d-inline-flex align-items-center text-nowrap"
                    onClick={historyModal.show}
                  >
                    <IconifyIcon icon="solar:history-broken" className="me-1" />
                    History
                  </Button>
                )}
              </div>
            </div>
          </Col>
        </Row>

        {record && (
          <Row className="gy-4">
            {/* Overview Card */}
            <Col xl={8} lg={7} xs={12}>
              <Card className="border shadow-none h-100">
                <CardBody className="p-4">
                  <h5 className="card-title text-dark mb-4 fw-semibold d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:info-circle-broken" className="text-primary fs-20" />
                    Overview
                  </h5>

                  <Row className="gy-3">
                    <Col sm={6}>
                      <span className="text-muted d-block small">Quotation Number</span>
                      <span className="fw-semibold font-monospace">{record.quotation_no || '—'}</span>
                    </Col>

                    <Col sm={6}>
                      <span className="text-muted d-block small">RFQ Number</span>
                      <span className="text-dark fw-semibold font-monospace">{record.rfq_no || '—'}</span>
                    </Col>

                    <Col sm={6}>
                      <span className="text-muted d-block small">Supplier</span>
                      <span className="text-dark fw-medium">
                        {record.supplier_name || '—'}
                        {record.supplier_code && <span className="text-muted small ms-1">({record.supplier_code})</span>}
                      </span>
                    </Col>

                    {record.quotation_currency_code && (
                      <Col sm={6}>
                        <span className="text-muted d-block small">Currency</span>
                        <span className="text-dark fw-medium">
                          {record.quotation_currency_code}
                          {record.exchange_rate && <span className="text-muted small ms-1">(Rate: {record.exchange_rate})</span>}
                        </span>
                      </Col>
                    )}

                    {record.quotation_date && (
                      <Col sm={4}>
                        <span className="text-muted d-block small">Quotation Date</span>
                        <span className="text-dark fw-medium">
                          {new Date(record.quotation_date).toLocaleDateString('en-GB')}
                        </span>
                      </Col>
                    )}

                    {record.validity_date && (
                      <Col sm={4}>
                        <span className="text-muted d-block small">Validity Date</span>
                        <span className="text-dark fw-medium">
                          {new Date(record.validity_date).toLocaleDateString('en-GB')}
                        </span>
                      </Col>
                    )}

                    {record.proposed_delivery_date && (
                      <Col sm={4}>
                        <span className="text-muted d-block small">Proposed Delivery Date</span>
                        <span className="text-dark fw-medium">
                          {new Date(record.proposed_delivery_date).toLocaleDateString('en-GB')}
                        </span>
                      </Col>
                    )}

                    {record.delivery_terms && (
                      <Col sm={6}>
                        <span className="text-muted d-block small">Delivery Terms</span>
                        <span className="text-dark fw-medium">{record.delivery_terms}</span>
                      </Col>
                    )}

                    {record.payment_terms && (
                      <Col sm={6}>
                        <span className="text-muted d-block small">Payment Terms</span>
                        <span className="text-dark fw-medium">{record.payment_terms}</span>
                      </Col>
                    )}

                    <Col sm={6}>
                      <span className="text-muted d-block small">Created By</span>
                      <span className="text-dark fw-medium">
                        {record.created_by_name || '—'} ({record.created_by || '—'})
                      </span>
                    </Col>

                    <Col sm={6}>
                      <span className="text-muted d-block small">Created At</span>
                      <span className="text-dark fw-medium">
                        {record.created_at ? new Date(record.created_at).toLocaleString('en-GB') : '—'}
                      </span>
                    </Col>

                    {record.submitted_by && (
                      <>
                        <Col sm={6}>
                          <span className="text-muted d-block small">Submitted By</span>
                          <span className="text-dark fw-medium">
                            {record.submitted_by_name || '—'} ({record.submitted_by || '—'})
                          </span>
                        </Col>

                        <Col sm={6}>
                          <span className="text-muted d-block small">Submitted At</span>
                          <span className="text-dark fw-medium">
                            {record.submitted_at ? new Date(record.submitted_at).toLocaleString('en-GB') : '—'}
                          </span>
                        </Col>
                      </>
                    )}

                    {record.notes && (
                      <Col xs={12}>
                        <span className="text-muted d-block small">Notes</span>
                        <span className="text-dark fw-medium">{record.notes}</span>
                      </Col>
                    )}
                  </Row>
                </CardBody>
              </Card>
            </Col>

            {/* Financial Summary Card */}
            <Col xl={4} lg={5} xs={12}>
              <Card className="border shadow-none h-100">
                <CardBody className="p-4 d-flex flex-column justify-content-between">
                  <div>
                    <h5 className="card-title text-dark mb-4 fw-semibold d-flex align-items-center gap-2">
                      <IconifyIcon icon="solar:banknote-broken" className="text-primary fs-20" />
                      Summary
                    </h5>

                    <div className="d-flex flex-column gap-3 mb-4">
                      <div className="d-flex justify-content-between align-items-center">
                        <span className="text-muted small">Subtotal</span>
                        <span className="text-dark fw-semibold">
                          {Number(record.subtotal || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 3 })}
                        </span>
                      </div>

                      <div className="d-flex justify-content-between align-items-center">
                        <span className="text-muted small">VAT Amount ({Number(record.value_added_tax_percentage || 0).toFixed(2)}%)</span>
                        <span className="text-dark fw-semibold">
                          + {Number(record.value_added_tax_amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 3 })}
                        </span>
                      </div>

                      <div className="d-flex justify-content-between align-items-center">
                        <span className="text-muted small">AIT Amount ({Number(record.advance_income_tax_percentage || 0).toFixed(2)}%)</span>
                        <span className="text-dark fw-semibold">
                          + {Number(record.advance_income_tax_amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 3 })}
                        </span>
                      </div>

                      <div className="d-flex justify-content-between align-items-center border-bottom pb-2">
                        <span className="text-muted small">Discount Amount</span>
                        <span className="text-danger fw-semibold">
                          - {Number(record.discount_amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 3 })}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-light p-3 rounded d-flex justify-content-between align-items-center">
                    <span className="text-dark fw-bold">Grand Total</span>
                    <span className="text-primary fw-bold fs-18">
                      {Number(record.grand_total || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 3 })}
                    </span>
                  </div>
                </CardBody>
              </Card>
            </Col>

            {/* Line Items Card */}
            <Col xs={12}>
              <Card className="border shadow-none">
                <CardBody className="p-4">
                  <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
                    <h5 className="card-title text-dark mb-0 fw-semibold d-flex align-items-center gap-2">
                      <IconifyIcon icon="solar:list-arrow-down-broken" className="text-primary fs-20" />
                      Line Items ({items.length})
                    </h5>
                    <div className="d-flex gap-2">
                      {lineItemCan.create && isPending && (
                        <Button
                          variant="soft-primary"
                          size="sm"
                          className="d-inline-flex align-items-center text-nowrap"
                          onClick={addLineItemModal.show}
                          disabled={rfqLineItems.length > 0 && rfqLineItems.length === items.length}
                        >
                          <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                          Add Line Item
                        </Button>
                      )}
                      {lineItemCan.auditViewModel && (
                        <Button
                          variant="soft-secondary"
                          size="sm"
                          className="d-inline-flex align-items-center text-nowrap"
                          onClick={lineItemModelHistoryModal.show}
                        >
                          <IconifyIcon icon="solar:history-broken" className="me-1" />
                          Model History
                        </Button>
                      )}
                    </div>
                  </div>
                  <TableView
                    data={items}
                    columns={columns}
                    actions={tableActions}
                    showSerial={false}
                    bordered={true}
                    emptyText="No line items found for this supplier quotation."
                  />
                </CardBody>
              </Card>
            </Col>
          </Row>
        )}

        {/* Mark Viewed Confirm Modal */}
        <ActionConfirmModal
          show={markViewedModal.open}
          onHide={markViewedModal.hide}
          onConfirm={handleMarkViewedConfirm}
          actionName="Mark Viewed"
          variant="info"
          icon="solar:eye-broken"
          message="Are you sure you want to mark this quotation as Viewed? This updates the status to Viewed."
          submitting={actionLoading}
        />

        {/* Submit Confirm Modal */}
        <ActionConfirmModal
          show={submitModal.open}
          onHide={submitModal.hide}
          onConfirm={handleSubmitConfirm}
          actionName="Submit"
          variant="success"
          icon="solar:check-circle-broken"
          message="Are you sure you want to submit this supplier quotation? Once submitted, the quotation details and line items will be locked."
          submitting={actionLoading}
        />

        {/* Cancel Confirm Modal */}
        <ActionConfirmModal
          show={cancelModal.open}
          onHide={cancelModal.hide}
          onConfirm={handleCancelConfirm}
          actionName="Cancel"
          variant="danger"
          icon="solar:close-circle-broken"
          message="Are you sure you want to cancel this supplier quotation? This action cannot be undone."
          submitting={actionLoading}
        />

        {/* History Modal */}
        <RecordHistoryModal
          show={historyModal.open}
          fetchData={() => supplierQuotationApi.getHistory(id)}
          onHide={historyModal.hide}
          modelName="Supplier Quotation Audit Logs"
        />

        {/* Line Item History Modal */}
        <RecordHistoryModal
          show={lineItemHistoryModal.open && !!historyLineItemId}
          fetchData={() => supplierQuotationApi.getLineItemHistory(historyLineItemId)}
          onHide={() => {
            lineItemHistoryModal.hide()
            setHistoryLineItemId(null)
          }}
          modelName="Quotation Line Item Audit Logs"
        />

        {/* Line Item Model History Modal */}
        <RecordHistoryModal
          show={lineItemModelHistoryModal.open}
          fetchData={() => supplierQuotationApi.getLineItemModelHistory()}
          onHide={lineItemModelHistoryModal.hide}
          modelName="Supplier Quotation Line Item Model Audit Logs"
        />

        {/* Create Line Item Modal */}
        <CreateQuotationLineItemModal
          show={addLineItemModal.open}
          onHide={addLineItemModal.hide}
          onSave={handleCreateLineItem}
          rfqLineItems={rfqLineItems}
          quotedRfqLineItemIds={quotedRfqLineItemIds}
          submitting={submitting}
        />
      </>
    </PageAccessGuard>
  )
}

export default SupplierQuotationDetailsPage
