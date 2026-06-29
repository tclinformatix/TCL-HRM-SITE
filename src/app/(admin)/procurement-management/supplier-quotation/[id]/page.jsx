'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { Col, Row, Form, Spinner } from 'react-bootstrap'
import Button from '@/components/AppButton'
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
import DetailsPageHeader from '@/components/DetailsPageHeader'
import DetailsCard, { DetailsField } from '@/components/DetailsCard'

import { supplierQuotationApi } from '../utils/supplierQuotationApi'
import { useSupplierQuotationDetailTableConfig } from '../hooks/useSupplierQuotationDetailTableConfig'
import AddSupplierQuotationLineItemModal from '../components/AddSupplierQuotationLineItemModal'

const DetailCodeLink = ({ href, children, title }) => {
  if (!href) {
    return <span className="text-dark fw-semibold font-monospace">{children || '—'}</span>
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-primary fw-semibold cursor-pointer font-monospace fs-14 text-decoration-none"
      title={title}
    >
      {children || '—'}
    </a>
  )
}

const SupplierQuotationDetailsPage = () => {
  const { id } = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const companyId = searchParams.get('company_id') || ''

  // Permissions setup
  const { permissions: bulkPermissions, loading: permissionsLoading } = useBulkPagePermissions(
    {
      'supplier-quotation': ['view', 'audit-view', 'audit-view-model', 'submit', 'cancel', 'update'],
      'supplier-quotation-line-items': ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
    },
    companyId,
  )

  const can = useMemo(
    () => ({
      view: bulkPermissions['supplier-quotation']?.['view'] || false,
      update: bulkPermissions['supplier-quotation']?.['update'] || false,
      auditView: bulkPermissions['supplier-quotation']?.['audit-view'] || false,
      auditViewModel: bulkPermissions['supplier-quotation']?.['audit-view-model'] || false,
      submit: bulkPermissions['supplier-quotation']?.['submit'] || false,
      cancel: bulkPermissions['supplier-quotation']?.['cancel'] || false,
    }),
    [bulkPermissions],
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
    [bulkPermissions],
  )

  // State Management
  const [record, setRecord] = useState(null)
  const [loading, setLoading] = useState(true)
  const [availableRfqLineItems, setAvailableRfqLineItems] = useState([])
  const [editMode, setEditMode] = useState(false)
  const [editVatPercentage, setEditVatPercentage] = useState('')
  const [editAitPercentage, setEditAitPercentage] = useState('')
  const [editDiscountAmount, setEditDiscountAmount] = useState('')

  // Modal loaders
  const [submitting, setSubmitting] = useState(false)
  const [actionLoading, setActionLoading] = useState(false)

  // Actions Confirm modals
  const submitModal = useModal()
  const cancelModal = useModal()

  // History modals
  const historyModal = useModal()
  const lineItemHistoryModal = useModal()
  const lineItemModelHistoryModal = useModal()
  const addLineItemModal = useModal()
  const deleteLineItemModal = useModal()
  const editConfirmModal = useModal()

  const [historyLineItemId, setHistoryLineItemId] = useState(null)
  const [editingLineId, setEditingLineId] = useState(null)
  const [lineItemToDeleteId, setLineItemToDeleteId] = useState(null)

  // Inline line item inputs state
  const [editLineUnitPrice, setEditLineUnitPrice] = useState('')
  const [editLineNotes, setEditLineNotes] = useState('')
  const [editLineDiscountAmount, setEditLineDiscountAmount] = useState('')
  const [editLineVatPercentage, setEditLineVatPercentage] = useState('')
  const [editLineAitPercentage, setEditLineAitPercentage] = useState('')

  // Fetch Available RFQ Line Items for Supplier Quotation Dropdown
  const fetchAvailableRfqLineItems = useCallback(
    async (rfqId) => {
      if (!rfqId || !companyId || !id) return
      try {
        const res = await supplierQuotationApi.getLineItemUtils({
          company_id: companyId,
          rfq_id: rfqId,
          supplier_quotation_id: id,
        })
        const items = Array.isArray(res) ? res : res?.rfq_lines || []
        setAvailableRfqLineItems(items)
      } catch (err) {
        console.error('Failed to load RFQ line items:', err)
      }
    },
    [companyId, id],
  )

  // Fetch Supplier Quotation details
  const fetchDetails = useCallback(
    async (showPageLoader = true) => {
      if (!id) return
      if (showPageLoader) {
        setLoading(true)
      }
      try {
        const res = await supplierQuotationApi.getDetails(id)
        const data = res?.data || res
        setRecord(data)
        if (data?.rfq) {
          fetchAvailableRfqLineItems(data.rfq)
        }
      } catch (err) {
        showToast(err.message || 'Failed to load supplier quotation details.', 'danger')
      } finally {
        if (showPageLoader) {
          setLoading(false)
        }
      }
    },
    [id, fetchAvailableRfqLineItems],
  )

  useEffect(() => {
    fetchDetails()
  }, [fetchDetails])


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

  // Quotation-level editing actions
  const handleStartEditQuotation = () => {
    setEditVatPercentage(String(record?.value_added_tax_percentage || '0'))
    setEditAitPercentage(String(record?.advance_income_tax_percentage || '0'))
    setEditDiscountAmount(String(record?.discount_amount || '0'))
    setEditMode(true)
  }

  const handleCancelEditQuotation = () => {
    setEditMode(false)
  }

  const handleSaveQuotationChanges = async () => {
    if (Number(editVatPercentage) < 0 || Number(editVatPercentage) > 100) {
      showToast('VAT percentage must be between 0 and 100.', 'danger')
      return
    }
    if (Number(editAitPercentage) < 0 || Number(editAitPercentage) > 100) {
      showToast('AIT percentage must be between 0 and 100.', 'danger')
      return
    }
    if (Number(editDiscountAmount) < 0) {
      showToast('Discount amount must be zero or positive.', 'danger')
      return
    }

    setSubmitting(true)
    try {
      const payload = {
        vat_percentage: Number(editVatPercentage).toFixed(3),
        ait_percentage: Number(editAitPercentage).toFixed(3),
        discount: Number(editDiscountAmount).toFixed(3),
      }
      await supplierQuotationApi.update(id, payload)
      showToast('Supplier quotation updated successfully.', 'success')
      setEditMode(false)
      fetchDetails(false)
    } catch (err) {
      showToast(err.message || 'Failed to update supplier quotation.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Inline editing actions
  const handleStartEditLine = (item) => {
    setEditingLineId(item.id)
    setEditLineUnitPrice(String(item.unit_price || ''))
    setEditLineNotes(item.notes || '')
    setEditLineDiscountAmount(String(item.discount_amount || ''))
    setEditLineVatPercentage(String(item.value_added_tax_percentage || ''))
    setEditLineAitPercentage(String(item.advance_income_tax_percentage || ''))
  }

  const handleCancelEditLine = () => {
    setEditingLineId(null)
    setEditLineUnitPrice('')
    setEditLineNotes('')
    setEditLineDiscountAmount('')
    setEditLineVatPercentage('')
    setEditLineAitPercentage('')
  }

  const handleSaveLine = async (lineId) => {
    if (!editLineUnitPrice || Number(editLineUnitPrice) < 0) {
      showToast('Unit price must be zero or positive.', 'danger')
      return
    }
    if (Number(editLineVatPercentage) < 0 || Number(editLineVatPercentage) > 100) {
      showToast('VAT percentage must be between 0 and 100.', 'danger')
      return
    }
    if (Number(editLineAitPercentage) < 0 || Number(editLineAitPercentage) > 100) {
      showToast('AIT percentage must be between 0 and 100.', 'danger')
      return
    }
    if (Number(editLineDiscountAmount) < 0) {
      showToast('Discount amount must be zero or positive.', 'danger')
      return
    }
    setSubmitting(true)
    try {
      const payload = {
        unit_price: Number(editLineUnitPrice).toFixed(3),
        notes: editLineNotes.trim() || '',
        discount_amount: Number(editLineDiscountAmount).toFixed(3),
        value_added_tax_percentage: Number(editLineVatPercentage).toFixed(3),
        advance_income_tax_percentage: Number(editLineAitPercentage).toFixed(3),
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

  const handleDeleteLine = (lineId) => {
    setLineItemToDeleteId(lineId)
    deleteLineItemModal.show()
  }

  const handleDeleteLineConfirm = useCallback(async () => {
    if (!lineItemToDeleteId) return
    setActionLoading(true)
    try {
      await supplierQuotationApi.deleteLineItem(lineItemToDeleteId)
      deleteLineItemModal.hide()
      setLineItemToDeleteId(null)
      showToast('Line item deleted successfully.', 'success')
      fetchDetails(false)
    } catch (err) {
      showToast(err.message || 'Failed to delete line item.', 'danger')
    } finally {
      setActionLoading(false)
    }
  }, [lineItemToDeleteId, deleteLineItemModal, fetchDetails])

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
  const isViewed = record?.quotation_status === 'VIEWED'
  const canEditLineItem = lineItemCan.update && (isPending || isViewed)
  const canDeleteLineItem = lineItemCan.delete && (isPending || isViewed)
  const canSubmit = record?.can_submit && can.submit
  const canCancel = record?.can_cancel && can.cancel
  const canUpdateQuotation = can.update && (isPending || isViewed)
  const rfqId = typeof record?.rfq === 'object' ? record?.rfq?.id || record?.rfq?.value : record?.rfq

  const items = useMemo(() => {
    if (!record) return []
    return record.line_items || []
  }, [record])

  const { columns, actions: tableActions } = useSupplierQuotationDetailTableConfig({
    editingLineId,
    editLineUnitPrice,
    setEditLineUnitPrice,
    editLineNotes,
    setEditLineNotes,
    editLineDiscountAmount,
    setEditLineDiscountAmount,
    editLineVatPercentage,
    setEditLineVatPercentage,
    editLineAitPercentage,
    setEditLineAitPercentage,
    submitting,
    canEdit: canEditLineItem,
    canDelete: canDeleteLineItem,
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
        <PageTitle title="Supplier Quotation Details" />

        <DetailsPageHeader
          title={
            <div className="d-flex align-items-center gap-2">
              <span className="font-monospace">{record?.quotation_no || 'Supplier Quotation'}</span>
              {getStatusBadge(record?.quotation_status)}
            </div>
          }
          subTitle={record?.supplier_name ? `Supplier: ${record.supplier_name}` : ''}
          onBack={() => {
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
          isEditing={editMode}
          setIsEditing={setEditMode}
          canUpdate={canUpdateQuotation}
          editLabel="Edit Quotation"
          submitting={submitting}
          onSubmitEdit={editConfirmModal.show}
          onCancelEdit={handleCancelEditQuotation}
          canHistory={can.auditView}
          historyFetchData={() => supplierQuotationApi.getHistory(id)}
          historyModelName={`Supplier Quotation: ${record?.quotation_no || ''}`}
          extraActions={
            <>
              {canSubmit && (
                <Button variant="success" size="sm" className="d-inline-flex align-items-center text-nowrap gap-1" onClick={submitModal.show}>
                  <IconifyIcon icon="solar:check-circle-broken" className="fs-16" />
                  <span>Submit</span>
                </Button>
              )}
              {canCancel && (
                <Button variant="soft-danger" size="sm" className="d-inline-flex align-items-center text-nowrap gap-1" onClick={cancelModal.show}>
                  <IconifyIcon icon="solar:close-circle-broken" className="fs-16" />
                  <span>Cancel</span>
                </Button>
              )}
            </>
          }
        />

        {record && (
          <Row className="gy-3">
            {/* Overview Card */}
            <Col xs={12}>
              <DetailsCard
                title="Overview"
                isEditing={editMode}
                editContent={
                  <Row className="gy-3">
                    {/* Fixed Metadata */}
                    <Col xl={3} lg={4} sm={6}>
                      <Form.Group>
                        <Form.Label className="fw-semibold text-muted small">Quotation Number</Form.Label>
                        <Form.Control type="text" value={record.quotation_no || ''} disabled />
                      </Form.Group>
                    </Col>

                    <Col xl={3} lg={4} sm={6}>
                      <Form.Group>
                        <Form.Label className="fw-semibold text-muted small">RFQ Number</Form.Label>
                        <Form.Control type="text" value={record.rfq_no || ''} disabled />
                      </Form.Group>
                    </Col>

                    <Col xl={3} lg={4} sm={6}>
                      <Form.Group>
                        <Form.Label className="fw-semibold text-muted small">Supplier</Form.Label>
                        <Form.Control type="text" value={record.supplier_name || ''} disabled />
                      </Form.Group>
                    </Col>

                    {record.quotation_currency_code && (
                      <Col xl={3} lg={4} sm={6}>
                        <Form.Group>
                          <Form.Label className="fw-semibold text-muted small">Currency</Form.Label>
                          <Form.Control type="text" value={record.quotation_currency_code} disabled />
                        </Form.Group>
                      </Col>
                    )}

                    {record.quotation_date && (
                      <Col xl={3} lg={4} sm={6}>
                        <Form.Group>
                          <Form.Label className="fw-semibold text-muted small">Quotation Date</Form.Label>
                          <Form.Control type="text" value={new Date(record.quotation_date).toLocaleDateString('en-GB')} disabled />
                        </Form.Group>
                      </Col>
                    )}

                    {record.validity_date && (
                      <Col xl={3} lg={4} sm={6}>
                        <Form.Group>
                          <Form.Label className="fw-semibold text-muted small">Validity Date</Form.Label>
                          <Form.Control type="text" value={new Date(record.validity_date).toLocaleDateString('en-GB')} disabled />
                        </Form.Group>
                      </Col>
                    )}

                    {record.proposed_delivery_date && (
                      <Col xl={3} lg={4} sm={6}>
                        <Form.Group>
                          <Form.Label className="fw-semibold text-muted small">Proposed Delivery Date</Form.Label>
                          <Form.Control type="text" value={new Date(record.proposed_delivery_date).toLocaleDateString('en-GB')} disabled />
                        </Form.Group>
                      </Col>
                    )}

                    {record.delivery_terms && (
                      <Col xl={3} lg={4} sm={6}>
                        <Form.Group>
                          <Form.Label className="fw-semibold text-muted small">Delivery Terms</Form.Label>
                          <Form.Control type="text" value={record.delivery_terms} disabled />
                        </Form.Group>
                      </Col>
                    )}

                    {record.payment_terms && (
                      <Col xl={3} lg={4} sm={6}>
                        <Form.Group>
                          <Form.Label className="fw-semibold text-muted small">Payment Terms</Form.Label>
                          <Form.Control type="text" value={record.payment_terms} disabled />
                        </Form.Group>
                      </Col>
                    )}

                    <Col xl={3} lg={4} sm={6}>
                      <Form.Group>
                        <Form.Label className="fw-semibold text-muted small">Created By</Form.Label>
                        <Form.Control type="text" value={`${record.created_by_name || '—'} (${record.created_by || '—'})`} disabled />
                      </Form.Group>
                    </Col>

                    <Col xl={3} lg={4} sm={6}>
                      <Form.Group>
                        <Form.Label className="fw-semibold text-muted small">Created At</Form.Label>
                        <Form.Control type="text" value={record.created_at ? new Date(record.created_at).toLocaleString('en-GB') : '—'} disabled />
                      </Form.Group>
                    </Col>

                    {record.submitted_by && (
                      <>
                        <Col xl={3} lg={4} sm={6}>
                          <Form.Group>
                            <Form.Label className="fw-semibold text-muted small">Submitted By</Form.Label>
                            <Form.Control type="text" value={`${record.submitted_by_name || '—'} (${record.submitted_by || '—'})`} disabled />
                          </Form.Group>
                        </Col>

                        <Col xl={3} lg={4} sm={6}>
                          <Form.Group>
                            <Form.Label className="fw-semibold text-muted small">Submitted At</Form.Label>
                            <Form.Control type="text" value={record.submitted_at ? new Date(record.submitted_at).toLocaleString('en-GB') : '—'} disabled />
                          </Form.Group>
                        </Col>
                      </>
                    )}

                    {/* Separator */}
                    <Col xs={12}>
                      <hr className="my-2" />
                      <h6 className="text-primary fw-semibold mb-0">Updatable Details</h6>
                    </Col>

                    <Col xl={3} lg={4} sm={6}>
                      <Form.Group>
                        <Form.Label className="fw-semibold small">VAT %</Form.Label>
                        <Form.Control
                          type="number"
                          step="0.001"
                          value={editVatPercentage}
                          onChange={(e) => setEditVatPercentage(e.target.value)}
                          placeholder="0.000"
                          disabled={submitting}
                        />
                      </Form.Group>
                    </Col>

                    <Col xl={3} lg={4} sm={6}>
                      <Form.Group>
                        <Form.Label className="fw-semibold small">AIT %</Form.Label>
                        <Form.Control
                          type="number"
                          step="0.001"
                          value={editAitPercentage}
                          onChange={(e) => setEditAitPercentage(e.target.value)}
                          placeholder="0.000"
                          disabled={submitting}
                        />
                      </Form.Group>
                    </Col>

                    <Col xl={3} lg={4} sm={6}>
                      <Form.Group>
                        <Form.Label className="fw-semibold small">Discount Amount</Form.Label>
                        <Form.Control
                          type="number"
                          step="0.001"
                          value={editDiscountAmount}
                          onChange={(e) => setEditDiscountAmount(e.target.value)}
                          placeholder="0.000"
                          disabled={submitting}
                        />
                      </Form.Group>
                    </Col>

                    {record.notes && (
                      <Col xs={12}>
                        <Form.Group>
                          <Form.Label className="fw-semibold text-muted small">Notes</Form.Label>
                          <Form.Control as="textarea" rows={2} value={record.notes} disabled />
                        </Form.Group>
                      </Col>
                    )}
                  </Row>
                }
              >
                <DetailsField label="Quotation Number" value={record.quotation_no} fontMonospace />
                <DetailsField label="RFQ Number">
                  <DetailCodeLink
                    href={rfqId ? `/procurement-management/request-for-quotation/${rfqId}` : ''}
                    title="Click to view RFQ Details"
                  >
                    {record.rfq_no || '—'}
                  </DetailCodeLink>
                </DetailsField>
                <DetailsField label="Supplier">
                  <span className="text-dark fw-medium">
                    {record.supplier_name || '—'}
                    {record.supplier_code && <span className="text-muted small ms-1 font-monospace">({record.supplier_code})</span>}
                  </span>
                </DetailsField>
                {record.quotation_currency_code && (
                  <DetailsField label="Currency">
                    <span className="text-dark fw-medium">
                      {record.quotation_currency_code}
                      {record.exchange_rate && <span className="text-muted small ms-1 font-monospace">(Rate: {record.exchange_rate})</span>}
                    </span>
                  </DetailsField>
                )}
                {record.quotation_date && (
                  <DetailsField label="Quotation Date" value={new Date(record.quotation_date).toLocaleDateString('en-GB')} fontMonospace />
                )}
                {record.validity_date && (
                  <DetailsField label="Validity Date" value={new Date(record.validity_date).toLocaleDateString('en-GB')} fontMonospace />
                )}
                {record.proposed_delivery_date && (
                  <DetailsField label="Proposed Delivery Date" value={new Date(record.proposed_delivery_date).toLocaleDateString('en-GB')} fontMonospace />
                )}
                {record.delivery_terms && (
                  <DetailsField label="Delivery Terms" value={record.delivery_terms} />
                )}
                {record.payment_terms && (
                  <DetailsField label="Payment Terms" value={record.payment_terms} />
                )}
                <DetailsField label="Created By">
                  <span className="text-dark fw-medium">
                    {record.created_by_name || '—'} <span className="text-muted small font-monospace">({record.created_by || '—'})</span>
                  </span>
                </DetailsField>
                <DetailsField label="Created At" value={record.created_at ? new Date(record.created_at).toLocaleString('en-GB') : '—'} fontMonospace />
                {record.submitted_by && (
                  <>
                    <DetailsField label="Submitted By">
                      <span className="text-dark fw-medium">
                        {record.submitted_by_name || '—'} <span className="text-muted small font-monospace">({record.submitted_by || '—'})</span>
                      </span>
                    </DetailsField>
                    <DetailsField label="Submitted At" value={record.submitted_at ? new Date(record.submitted_at).toLocaleString('en-GB') : '—'} fontMonospace />
                  </>
                )}
                <DetailsField label="VAT %" value={`${Number(record.value_added_tax_percentage || 0).toFixed(2)}%`} fontMonospace />
                <DetailsField label="AIT %" value={`${Number(record.advance_income_tax_percentage || 0).toFixed(2)}%`} fontMonospace />
                <DetailsField label="Discount Amount" value={Number(record.discount_amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} fontMonospace />
                {record.notes && (
                  <DetailsField label="Notes" xl={12} lg={12} sm={12} value={record.notes} />
                )}
              </DetailsCard>
            </Col>



            {/* Line Items Card */}
            {lineItemCan.view && (
              <Col xs={12}>
                <Card className="border shadow-none">
                  <CardBody className="p-3">
                    <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
                      <h5 className="card-title text-dark mb-0 fw-semibold d-flex align-items-center gap-2">
                        <IconifyIcon icon="solar:list-arrow-down-broken" className="text-primary fs-20" />
                        Line Items ({items.length})
                      </h5>
                      <div className="d-flex gap-2">
                        {lineItemCan.create && (isPending || isViewed) && (
                          <Button
                            variant="primary"
                            size="sm"
                            className="d-inline-flex align-items-center text-nowrap"
                            onClick={addLineItemModal.show}>
                            <IconifyIcon icon="solar:plus-circle-broken" className="me-1" />
                            Add Line Item
                          </Button>
                        )}
                        <ModelHistoryButton
                          show={lineItemCan.auditViewModel}
                          size="sm"
                          className="d-inline-flex align-items-center text-nowrap"
                          onClick={lineItemModelHistoryModal.show}
                        />
                      </div>
                    </div>
                    <TableView
                      data={items}
                      columns={columns}
                      actions={tableActions}
                      showSerial={false}
                      bordered={true}
                      emptyText="No line items found for this supplier quotation."
                      footerCells={items.length > 0 ? [
                        {
                          content: <span className="fw-bold text-dark">Total</span>,
                          colSpan: 5,
                          align: 'end',
                          className: 'pe-3',
                        },
                        {
                          content: (
                            <span className="fw-bold text-dark font-monospace">
                              {Number(record.subtotal || 0).toLocaleString('en-US', {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}
                            </span>
                          ),
                          align: 'end',
                        },
                        { content: '', align: 'end' },
                        {
                          content: (
                            <span className="fw-semibold text-muted font-monospace">
                              {Number(record.value_added_tax_amount || 0).toLocaleString('en-US', {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}
                            </span>
                          ),
                          align: 'end',
                        },
                        { content: '', align: 'end' },
                        {
                          content: (
                            <span className="fw-semibold text-muted font-monospace">
                              {Number(record.advance_income_tax_amount || 0).toLocaleString('en-US', {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}
                            </span>
                          ),
                          align: 'end',
                        },
                        {
                          content: (
                            <span className="fw-semibold text-muted font-monospace">
                              {Number(record.discount_amount || 0).toLocaleString('en-US', {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}
                            </span>
                          ),
                          align: 'end',
                        },
                        {
                          content: (
                            <span className="fw-bold text-primary font-monospace">
                              {Number(record.grand_total || 0).toLocaleString('en-US', {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}
                            </span>
                          ),
                          align: 'end',
                        },
                        { content: '', colSpan: 2 },
                      ] : null}
                    />
                  </CardBody>
                </Card>
              </Col>
            )}
          </Row>
        )}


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

        <ActionConfirmModal
          show={editConfirmModal.open}
          onHide={editConfirmModal.hide}
          actionName="Save Changes"
          variant="primary"
          icon="solar:diskette-broken"
          message="Are you sure you want to save the changes made to the Supplier Quotation details?"
          onConfirm={async () => {
            editConfirmModal.hide()
            await handleSaveQuotationChanges()
          }}
          submitting={submitting}
        />

        {/* Delete Line Item Confirm Modal */}
        <ActionConfirmModal
          show={deleteLineItemModal.open}
          onHide={() => {
            deleteLineItemModal.hide()
            setLineItemToDeleteId(null)
          }}
          onConfirm={handleDeleteLineConfirm}
          actionName="Delete Line Item"
          variant="danger"
          icon="solar:trash-bin-minimalistic-broken"
          message="Are you sure you want to delete this line item? This action cannot be undone."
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

        {/* Add Line Item Modal */}
        <AddSupplierQuotationLineItemModal
          show={addLineItemModal.open}
          onHide={addLineItemModal.hide}
          availableRfqLineItems={availableRfqLineItems}
          onSubmit={handleCreateLineItem}
          submitting={submitting}
        />
      </>
    </PageAccessGuard>
  )
}

export default SupplierQuotationDetailsPage
