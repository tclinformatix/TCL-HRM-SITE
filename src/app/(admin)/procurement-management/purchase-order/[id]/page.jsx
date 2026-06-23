'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { Card, CardBody, Col, Row, Badge, Spinner, Form } from 'react-bootstrap'
import dynamic from 'next/dynamic'
import 'react-quill/dist/quill.snow.css'
import Button from '@/components/AppButton'
import ModelHistoryButton from '@/components/ModelHistoryButton'
import BackButton from '@/components/BackButton'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageTitle from '@/components/PageTitle'
import PageAccessGuard from '@/components/PageAccessGuard'
import LoadingComponent from '@/components/LoadingComponent'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import SignatoryCard from '@/components/signatory/SignatoryCard'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import { useModal } from '@/hooks/useModalView'
import PurchaseOrderLineItemsSection from '../components/PurchaseOrderLineItemsSection'
import PurchaseOrderStatusHistoryModal from '../components/PurchaseOrderStatusHistoryModal'
import { usePurchaseOrderOverviewForm } from '../hooks/usePurchaseOrderOverviewForm'
import { useBulkPagePermissions } from '@/hooks/usePermissions'
import { showToast } from '@/utils/toast'
import { purchaseOrderApi } from '../utils/purchaseOrderApi'
import CreateRfqModal from '@/app/(admin)/procurement-management/request-for-quotation/components/CreateRfqModal'

const ReactQuill = dynamic(() => import('react-quill'), { ssr: false })

const quillModules = {
  toolbar: [
    [{ header: [1, 2, false] }],
    ['bold', 'italic', 'underline', 'strike', 'blockquote'],
    [{ list: 'ordered' }, { list: 'bullet' }],
    ['link', 'clean'],
  ],
}

const PurchaseOrderDetailsPage = () => {
  const { id } = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const companyId = searchParams.get('company_id') || ''

  // Permissions setup
  const {
    permissions: bulkPermissions,
    loading: permissionsLoading,
  } = useBulkPagePermissions({
    'purchase-order': ['view', 'create', 'update', 'audit-view', 'submit', 'cancel'],
    'request-for-quotation': ['create'],
    'purchase-order-line-items': ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  }, companyId)

  const canRaiseRfq = useMemo(
    () => bulkPermissions['request-for-quotation']?.['create'] || false,
    [bulkPermissions]
  )

  const can = useMemo(
    () => ({
      view: bulkPermissions['purchase-order']?.['view'] || false,
      update: bulkPermissions['purchase-order']?.['update'] || false,
      auditView: bulkPermissions['purchase-order']?.['audit-view'] || false,
      submit: bulkPermissions['purchase-order']?.['submit'] || false,
      cancel: bulkPermissions['purchase-order']?.['cancel'] || false,
    }),
    [bulkPermissions]
  )

  const lineItemCan = useMemo(
    () => ({
      view: bulkPermissions['purchase-order-line-items']?.['view'] || false,
      create: bulkPermissions['purchase-order-line-items']?.['create'] || false,
      update: bulkPermissions['purchase-order-line-items']?.['update'] || false,
      delete: bulkPermissions['purchase-order-line-items']?.['delete'] || false,
      auditView: bulkPermissions['purchase-order-line-items']?.['audit-view'] || false,
      auditViewModel: bulkPermissions['purchase-order-line-items']?.['audit-view-model'] || false,
    }),
    [bulkPermissions]
  )

  // State Management
  const [record, setRecord] = useState(null)
  const [loading, setLoading] = useState(true)
  const [editMode, setEditMode] = useState(false)

  // Updatable states via custom hook
  const {
    editSupplierId,
    setEditSupplierId,
    editTermsId,
    setEditTermsId,
    editTermsText,
    setEditTermsText,
    editExpectedDeliveryDate,
    setEditExpectedDeliveryDate,
    editDeliveryAddress,
    setEditDeliveryAddress,
    editRemarks,
    setEditRemarks,
    editExchangeRate,
    setEditExchangeRate,
    editPurchaseCurrencyId,
    setEditPurchaseCurrencyId,
    editExchangeCurrencyId,
    setEditExchangeCurrencyId,
    editOthersParticulars,
    setEditOthersParticulars,
    editOthersAmount,
    setEditOthersAmount,
    editVatPercentage,
    setEditVatPercentage,
    editAitPercentage,
    setEditAitPercentage,
    editDiscountAmount,
    setEditDiscountAmount,
    resetForm: resetOverviewForm,
  } = usePurchaseOrderOverviewForm()

  // Options states for dropdowns
  const [supplierOptions, setSupplierOptions] = useState([])
  const [currencyOptions, setCurrencyOptions] = useState([])
  const [termsOptions, setTermsOptions] = useState([])
  const [termsTemplatesList, setTermsTemplatesList] = useState([])

  const [submitting, setSubmitting] = useState(false)
  const [actionLoading, setActionLoading] = useState(false)
  const setActionError = (msg) => {
    if (msg) {
      showToast(msg, 'danger')
    }
  }

  // Modals state
  const historyModal = useModal()
  const statusHistoryModal = useModal()
  const submitModal = useModal()
  const cancelModal = useModal()
  const raiseRfqModal = useModal()

  // Fetch details
  const fetchDetails = useCallback(async (showPageLoader = true) => {
    if (!id) return
    if (showPageLoader) {
      setLoading(true)
    }
    try {
      const res = await purchaseOrderApi.getDetails(id)
      const data = res?.data || res
      setRecord(data)
    } catch (err) {
      showToast(err.message || 'Failed to load purchase order details.', 'danger')
    } finally {
      if (showPageLoader) {
        setLoading(false)
      }
    }
  }, [id])

  const handleRaiseRfqSuccess = useCallback((newRfq) => {
    if (newRfq?.id) {
      router.push(`/procurement-management/request-for-quotation/${newRfq.id}?company_id=${companyId}&from=po&source_id=${id}`)
    } else {
      fetchDetails()
    }
  }, [router, companyId, fetchDetails, id])

  useEffect(() => {
    fetchDetails()
  }, [fetchDetails])

  // Fetch dropdown utility options (suppliers, currencies, templates)
  const activeCompanyId = companyId || record?.company_id || record?.company || ''

  useEffect(() => {
    if (!activeCompanyId) return
    purchaseOrderApi
      .getUtils({ company_id: activeCompanyId })
      .then((data) => {
        // Map suppliers
        const rawSuppliers = data?.suppliers || []
        setSupplierOptions(
          rawSuppliers.map((s) => ({
            value: String(s.id),
            label: s.supplier_name,
          }))
        )

        // Map currencies
        const rawCurrencies = data?.currencies || []
        setCurrencyOptions(
          rawCurrencies.map((c) => ({
            value: String(c.value),
            label: c.code ? `${c.name} (${c.code})` : c.name,
          }))
        )

        // Map terms and conditions
        const rawTerms = data?.terms_and_conditions || []
        setTermsTemplatesList(rawTerms)
        setTermsOptions(
          rawTerms.map((t) => ({
            value: String(t.id),
            label: t.title || t.name,
          }))
        )
      })
      .catch((err) => {
        console.error('Failed to load edit configurations:', err)
      })
  }, [activeCompanyId])



  // Toggle edit mode and load current values
  const handleStartEdit = () => {
    if (!record) return
    resetOverviewForm(record)
    setActionError('')
    setEditMode(true)
  }

  // Handle template selection
  const handleTermsTemplateChange = (e) => {
    const val = e.target.value
    setEditTermsId(val)
    if (val) {
      const template = termsTemplatesList.find((t) => String(t.id) === String(val))
      if (template) {
        setEditTermsText(template.text || '')
      }
    } else {
      setEditTermsText('')
    }
  }

  // Save changes handler
  const handleSaveAllChanges = useCallback(async () => {
    if (!editExpectedDeliveryDate) {
      setActionError('Expected Delivery Date is required.')
      return
    }
    const cleanedTerms = editTermsText.replace(/<[^>]*>/g, '').trim()
    if (!cleanedTerms) {
      setActionError('Terms & Conditions Text is required.')
      return
    }

    setSubmitting(true)
    setActionError('')
    try {
      const payload = {
        supplier_id: editSupplierId || null,
        terms_and_conditions_id: editTermsId ? Number(editTermsId) : null,
        terms_and_conditions_text: editTermsText,
        expected_delivery_date: editExpectedDeliveryDate,
        delivery_address: editDeliveryAddress || null,
        remarks: editRemarks || null,
        exchange_rate: Number(editExchangeRate).toFixed(6),
        purchase_currency_id: Number(editPurchaseCurrencyId),
        exchange_currency_id: Number(editExchangeCurrencyId),
        others_additional_particulars: Number(editOthersAmount) > 0 ? (editOthersParticulars || null) : null,
        others_additional_particulars_amount: Number(editOthersAmount).toFixed(3),
        value_added_tax_percentage: Number(editVatPercentage).toFixed(3),
        advance_income_tax_percentage: Number(editAitPercentage).toFixed(3),
        discount_amount: Number(editDiscountAmount).toFixed(3),
      }
      const res = await purchaseOrderApi.update(id, payload)
      const updated = res?.data || res
      setRecord(updated)
      setEditMode(false)
      showToast('Purchase Order updated successfully.', 'success')
    } catch (err) {
      const msg = err.message || 'Failed to update Purchase Order.'
      setActionError(msg)
      showToast(msg, 'danger')
    } finally {
      setSubmitting(false)
    }
  }, [
    id,
    editSupplierId,
    editTermsId,
    editTermsText,
    editExpectedDeliveryDate,
    editDeliveryAddress,
    editRemarks,
    editExchangeRate,
    editPurchaseCurrencyId,
    editExchangeCurrencyId,
    editOthersParticulars,
    editOthersAmount,
    editVatPercentage,
    editAitPercentage,
    editDiscountAmount,
  ])

  // Submit action handler
  const handleSubmitConfirm = useCallback(async () => {
    setActionLoading(true)
    setActionError('')
    try {
      const res = await purchaseOrderApi.submit(id)
      const updated = res?.data || res
      setRecord(updated)
      submitModal.hide()
      showToast('Purchase Order submitted successfully.', 'success')
    } catch (err) {
      const msg = err.message || 'Failed to submit Purchase Order.'
      setActionError(msg)
      showToast(msg, 'danger')
    } finally {
      setActionLoading(false)
    }
  }, [id, submitModal])

  // Cancel action handler
  const handleCancelConfirm = useCallback(async () => {
    setActionLoading(true)
    setActionError('')
    try {
      const res = await purchaseOrderApi.cancel(id)
      const updated = res?.data || res
      setRecord(updated)
      cancelModal.hide()
      showToast('Purchase Order cancelled successfully.', 'success')
    } catch (err) {
      const msg = err.message || 'Failed to cancel Purchase Order.'
      setActionError(msg)
      showToast(msg, 'danger')
    } finally {
      setActionLoading(false)
    }
  }, [id, cancelModal])

  // Helpers
  const formatCurrency = (value) => {
    if (value == null || isNaN(Number(value))) return '—'
    return Number(value).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  }

  const getStatusBadge = (statusValue) => {
    const text = record?.status_display || statusValue || '—'
    let bgVariant = 'secondary'

    if (statusValue === 'PENDING_APPROVAL') bgVariant = 'warning'
    else if (statusValue === 'APPROVED') bgVariant = 'success'
    else if (statusValue === 'SENT_TO_VENDOR') bgVariant = 'primary'
    else if (['PARTIALLY_RECEIVED', 'PARTIALLY_BILLED'].includes(statusValue)) bgVariant = 'info'
    else if (['FULLY_RECEIVED', 'FULLY_BILLED'].includes(statusValue)) bgVariant = 'success'
    else if (['REJECTED', 'CANCELLED'].includes(statusValue)) bgVariant = 'danger'
    else if (statusValue === 'CLOSED') bgVariant = 'dark'

    return (
      <Badge bg={bgVariant} className="fw-semibold">
        {text}
      </Badge>
    )
  }

  // Derived variables
  const isEditable = record?.status === 'DRAFT' || record?.status === 'REJECTED'
  const canEdit = can.update && isEditable
  const canSubmit = record?.can_submit && can.submit
  const canResubmit = record?.can_resubmit && can.submit
  const canCancel = record?.can_cancel && can.cancel
  const creationMode = record?.po_creation_mode || record?.po_creation_type || '—'
  const hasSignatories = record?.signatory_details && Object.keys(record.signatory_details).length > 0

  const items = useMemo(() => {
    if (!record) return []
    return record.line_items || []
  }, [record])



  if (permissionsLoading || loading) {
    return (
      <LoadingComponent
        subName="Procurement Management"
        title="Purchase Order Details"
        message={
          permissionsLoading
            ? 'Checking Permissions...'
            : 'Loading Details...'
        }
      />
    )
  }

  return (
    <PageAccessGuard featureName="purchase-order" requiredAction="view">
      <>
        {/* Title area */}
        <PageTitle title="Purchase Order Details" />

        {/* Toolbar Header Row */}
        <Row className="mb-3">
          <Col xl={12}>
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
              <div className="d-flex align-items-center gap-3 flex-nowrap">
                <BackButton
                  onClick={() => {
                    router.push(`/procurement-management/purchase-order?company_id=${companyId}`)
                  }}
                />
                <div>
                  <h5 className="mb-0 font-monospace">
                    {record?.po_no || 'Purchase Order'}
                  </h5>
                  <div className="mt-1">{getStatusBadge(record?.status)}</div>
                </div>
              </div>

              <div className="d-flex flex-nowrap align-items-center justify-content-end gap-2">
                {!editMode && (
                  <>
                    {canRaiseRfq && record?.can_raise_for_rfq && (
                      <Button
                        variant="primary"
                        size="sm"
                        className="d-inline-flex align-items-center text-nowrap"
                        onClick={raiseRfqModal.show}
                      >
                        <IconifyIcon icon="solar:document-add-broken" className="me-1" />
                        Raise RFQ
                      </Button>
                    )}
                    {canEdit && (
                      <Button
                        variant="warning"
                        size="sm"
                        className="d-inline-flex align-items-center text-nowrap"
                        onClick={handleStartEdit}
                      >
                        <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                        Edit details
                      </Button>
                    )}
                    {canSubmit && (
                      <Button
                        variant="success"
                        size="sm"
                        className="d-inline-flex align-items-center text-nowrap"
                        onClick={submitModal.show}
                      >
                        <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                        Submit
                      </Button>
                    )}
                    {canResubmit && (
                      <Button
                        variant="success"
                        size="sm"
                        className="d-inline-flex align-items-center text-nowrap"
                        onClick={submitModal.show}
                      >
                        <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                        Resubmit
                      </Button>
                    )}
                    {canCancel && (
                      <Button
                        variant="danger"
                        size="sm"
                        className="d-inline-flex align-items-center text-nowrap"
                        onClick={cancelModal.show}
                      >
                        <IconifyIcon icon="solar:close-circle-broken" className="me-1" />
                        Cancel
                      </Button>
                    )}
                    {can.auditView && (
                      <>
                        <Button
                          variant="info"
                          size="sm"
                          className="d-inline-flex align-items-center text-nowrap"
                          onClick={statusHistoryModal.show}
                        >
                          <IconifyIcon icon="solar:document-bold-duotone" className="me-1" />
                          Status History
                        </Button>
                        <Button
                          variant="soft-secondary"
                          size="sm"
                          className="d-inline-flex align-items-center text-nowrap"
                          onClick={historyModal.show}
                        >
                          <IconifyIcon icon="solar:clipboard-check-broken" className="me-1" />
                          History
                        </Button>
                      </>
                    )}
                  </>
                )}

                {editMode && (
                  <>
                    <Button
                      variant="light"
                      size="sm"
                      onClick={() => {
                        setEditMode(false)
                        setActionError('')
                      }}
                      disabled={submitting}
                    >
                      Cancel
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      className="d-inline-flex align-items-center text-nowrap"
                      onClick={handleSaveAllChanges}
                      disabled={submitting || !editExpectedDeliveryDate || !editTermsText.replace(/<[^>]*>/g, '').trim()}
                    >
                      {submitting ? (
                        <Spinner animation="border" size="sm" className="me-1" />
                      ) : (
                        <IconifyIcon icon="solar:diskette-broken" className="me-1" />
                      )}
                      Save Changes
                    </Button>
                  </>
                )}
              </div>
            </div>
          </Col>
        </Row>



        {record && (
          <Row className="gy-3">
            {/* Info Cards */}
            <Col xs={12}>
              <Card className="border shadow-none h-100">
                <CardBody className="p-3">
                  <h5 className="card-title text-dark mb-4 fw-semibold d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:info-circle-broken" className="text-primary fs-20" />
                    Overview
                  </h5>

                  {editMode ? (
                    <Row className="gy-3">
                      {/* Fixed Metadata */}
                      <Col xl={3} lg={4} sm={6}>
                        <Form.Group>
                          <Form.Label className="fw-semibold text-muted small">PO Number</Form.Label>
                          <Form.Control
                            type="text"
                            value={record.po_no || ''}
                            disabled
                          />
                        </Form.Group>
                      </Col>



                      <Col xl={3} lg={4} sm={6}>
                        <Form.Group>
                          <Form.Label className="fw-semibold text-muted small">Source Requisition</Form.Label>
                          <Form.Control
                            type="text"
                            value={record.requisition_no || '—'}
                            disabled
                          />
                        </Form.Group>
                      </Col>

                      <Col xl={3} lg={4} sm={6}>
                        <Form.Group>
                          <Form.Label className="fw-semibold text-muted small">Purchaser</Form.Label>
                          <Form.Control
                            type="text"
                            value={record.purchaser_name || ''}
                            disabled
                          />
                        </Form.Group>
                      </Col>

                      <Col xl={3} lg={4} sm={6}>
                        <Form.Group>
                          <Form.Label className="fw-semibold text-muted small">Created By</Form.Label>
                          <Form.Control
                            type="text"
                            value={`${record.created_by_name || ''} (${record.created_by || ''})`}
                            disabled
                          />
                        </Form.Group>
                      </Col>

                      <Col xl={3} lg={4} sm={6}>
                        <Form.Group>
                          <Form.Label className="fw-semibold text-muted small">Created At</Form.Label>
                          <Form.Control
                            type="text"
                            value={record.created_at ? new Date(record.created_at).toLocaleString('en-GB') : ''}
                            disabled
                          />
                        </Form.Group>
                      </Col>

                      <Col xl={3} lg={4} sm={6}>
                        <Form.Group>
                          <Form.Label className="fw-semibold text-muted small">Delivery Contact Person</Form.Label>
                          <Form.Control
                            type="text"
                            value={
                              record.delivery_contact_person_name
                                ? `${record.delivery_contact_person_name} (${record.delivery_contact_person_contact_no || ''})`
                                : '—'
                            }
                            disabled
                          />
                        </Form.Group>
                      </Col>

                      {/* Separator */}
                      <Col xs={12}>
                        <hr className="my-2" />
                        <h6 className="text-primary fw-semibold mb-0">Updatable Details</h6>
                      </Col>

                      {/* Updatable Fields */}
                      <Col xl={3} lg={4} sm={6}>
                        <Form.Group>
                          <UniversalSearchableDropdown
                            options={supplierOptions}
                            value={editSupplierId}
                            label="Supplier"
                            onChange={(e) => setEditSupplierId(e.target.value)}
                            placeholder="Select Supplier..."
                            showIcon={false}
                          />
                        </Form.Group>
                      </Col>

                      <Col xl={3} lg={4} sm={6}>
                        <Form.Group>
                          <Form.Label className="fw-semibold small">Expected Delivery Date <span className="text-danger">*</span></Form.Label>
                          <Form.Control
                            type="date"
                            value={editExpectedDeliveryDate}
                            onChange={(e) => setEditExpectedDeliveryDate(e.target.value)}
                            required
                            min={new Date().toISOString().split('T')[0]}
                          />
                        </Form.Group>
                      </Col>

                      <Col xl={3} lg={4} sm={6}>
                        <Form.Group>
                          <UniversalSearchableDropdown
                            options={currencyOptions}
                            value={editPurchaseCurrencyId}
                            label="Purchase Currency"
                            onChange={(e) => setEditPurchaseCurrencyId(e.target.value)}
                            placeholder="Select Currency..."
                            showIcon={false}
                          />
                        </Form.Group>
                      </Col>

                      <Col xl={3} lg={4} sm={6}>
                        <Form.Group>
                          <UniversalSearchableDropdown
                            options={currencyOptions}
                            value={editExchangeCurrencyId}
                            label="Exchange Currency"
                            onChange={(e) => setEditExchangeCurrencyId(e.target.value)}
                            placeholder="Select Currency..."
                            showIcon={false}
                          />
                        </Form.Group>
                      </Col>

                      <Col xl={3} lg={4} sm={6}>
                        <Form.Group>
                          <Form.Label className="fw-semibold small">Exchange Rate</Form.Label>
                          <Form.Control
                            type="number"
                            step="0.000001"
                            value={editExchangeRate}
                            onChange={(e) => setEditExchangeRate(e.target.value)}
                            placeholder="1.000000"
                          />
                        </Form.Group>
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
                          />
                        </Form.Group>
                      </Col>

                      <Col xl={3} lg={4} sm={6}>
                        <Form.Group>
                          <Form.Label className="fw-semibold small">Others Description</Form.Label>
                          <Form.Control
                            type="text"
                            value={editOthersParticulars}
                            onChange={(e) => setEditOthersParticulars(e.target.value)}
                            placeholder="Additional particulars name..."
                          />
                        </Form.Group>
                      </Col>

                      <Col xl={3} lg={4} sm={6}>
                        <Form.Group>
                          <Form.Label className="fw-semibold small">Others Amount</Form.Label>
                          <Form.Control
                            type="number"
                            step="0.001"
                            value={editOthersAmount}
                            onChange={(e) => setEditOthersAmount(e.target.value)}
                            placeholder="0.000"
                          />
                        </Form.Group>
                      </Col>

                      <Col xs={12}>
                        <Form.Group>
                          <Form.Label className="fw-semibold small">Delivery Address</Form.Label>
                          <Form.Control
                            as="textarea"
                            rows={2}
                            value={editDeliveryAddress}
                            onChange={(e) => setEditDeliveryAddress(e.target.value)}
                            placeholder="Enter delivery address..."
                          />
                        </Form.Group>
                      </Col>

                      <Col xs={12}>
                        <Form.Group>
                          <Form.Label className="fw-semibold small">Remarks</Form.Label>
                          <Form.Control
                            as="textarea"
                            rows={3}
                            value={editRemarks}
                            onChange={(e) => setEditRemarks(e.target.value)}
                            placeholder="Enter remarks..."
                          />
                        </Form.Group>
                      </Col>
                    </Row>
                  ) : (
                    <Row className="gy-3">
                      <Col xl={3} lg={4} sm={6}>
                        <span className="text-muted d-block small">PO Number</span>
                        <span className="text-dark fw-semibold font-monospace">{record.po_no || '—'}</span>
                      </Col>

                      <Col xl={3} lg={4} sm={6}>
                        <span className="text-muted d-block small">Supplier</span>
                        <span className="text-dark fw-medium">{record.supplier_name || '—'}</span>
                      </Col>

                      <Col xl={3} lg={4} sm={6}>
                        <span className="text-muted d-block small">Source Requisition</span>
                        {record.requisition_id ? (
                          <span
                            className="requisition-no-link text-primary fw-semibold cursor-pointer font-monospace fs-14"
                            onClick={() =>
                              router.push(
                                `/requisition-management/requisition-details/${record.requisition_id}?from=raised`
                              )
                            }
                            title="Click to view Requisition Details"
                          >
                            {record.requisition_no || '—'}
                          </span>
                        ) : (
                          <span className="text-dark fw-semibold font-monospace">{record.requisition_no || '—'}</span>
                        )}
                      </Col>

                      <Col xl={3} lg={4} sm={6}>
                        <span className="text-muted d-block small">Purchaser</span>
                        <span className="text-dark fw-medium">{record.purchaser_name || '—'}</span>
                      </Col>

                      <Col xl={3} lg={4} sm={6}>
                        <span className="text-muted d-block small">Expected Delivery Date</span>
                        <span className="text-dark fw-medium font-monospace">
                          {record.expected_delivery_date
                            ? new Date(record.expected_delivery_date).toLocaleDateString('en-GB')
                            : '—'}
                        </span>
                      </Col>

                      <Col xl={3} lg={4} sm={6}>
                        <span className="text-muted d-block small">Delivery Contact Person</span>
                        <span className="text-dark fw-medium">
                          {record.delivery_contact_person_name || '—'}
                          {record.delivery_contact_person_contact_no && (
                            <small className="text-muted ms-1 font-monospace">({record.delivery_contact_person_contact_no})</small>
                          )}
                        </span>
                      </Col>

                      <Col xl={3} lg={4} sm={6}>
                        <span className="text-muted d-block small">Created By</span>
                        <span className="text-dark fw-medium">
                          {record.created_by_name || '—'}
                          {record.created_by && <small className="text-muted ms-1 font-monospace">({record.created_by})</small>}
                        </span>
                      </Col>

                      <Col xl={3} lg={4} sm={6}>
                        <span className="text-muted d-block small">Created At</span>
                        <span className="text-dark fw-medium font-monospace">
                          {record.created_at
                            ? new Date(record.created_at).toLocaleString('en-GB')
                            : '—'}
                        </span>
                      </Col>

                      <Col xl={3} lg={4} sm={6}>
                        <span className="text-muted d-block small">Exchange Rate</span>
                        <span className="text-dark fw-semibold font-monospace">{record.exchange_rate || '1.000000'}</span>
                      </Col>

                      <Col xl={3} lg={4} sm={6}>
                        <span className="text-muted d-block small">Purchase Currency</span>
                        <span className="text-dark fw-medium">{record.purchase_currency_code || '—'}</span>
                      </Col>

                      <Col xl={3} lg={4} sm={6}>
                        <span className="text-muted d-block small">Exchange Currency</span>
                        <span className="text-dark fw-medium">{record.exchange_currency_code || '—'}</span>
                      </Col>

                      <Col xl={3} lg={4} sm={6}>
                        <span className="text-muted d-block small">VAT %</span>
                        <span className="text-dark fw-semibold font-monospace">
                          {record.value_added_tax_percentage
                            ? `${Number(record.value_added_tax_percentage).toFixed(3)}%`
                            : '0.000%'}
                        </span>
                      </Col>

                      <Col xl={3} lg={4} sm={6}>
                        <span className="text-muted d-block small">AIT %</span>
                        <span className="text-dark fw-semibold font-monospace">
                          {record.advance_income_tax_percentage
                            ? `${Number(record.advance_income_tax_percentage).toFixed(3)}%`
                            : '0.000%'}
                        </span>
                      </Col>

                      <Col xl={3} lg={4} sm={6}>
                        <span className="text-muted d-block small">Discount Amount</span>
                        <span className="text-dark fw-semibold font-monospace">
                          {record.discount_amount ? formatCurrency(record.discount_amount) : '0.00'}
                        </span>
                      </Col>

                      <Col xl={3} lg={4} sm={6}>
                        <span className="text-muted d-block small">
                          Others ({record.others_additional_particulars || 'Additional Charges'})
                        </span>
                        <span className="text-dark fw-semibold font-monospace">
                          {record.others_additional_particulars_amount
                            ? formatCurrency(record.others_additional_particulars_amount)
                            : '0.00'}
                        </span>
                      </Col>

                      <Col xs={12}>
                        <span className="text-muted d-block small mb-1">Delivery Address</span>
                        <p className="text-dark fw-medium bg-light p-3 rounded mb-0 mt-1 border text-break">
                          {record.delivery_address || <span className="text-muted italic">No delivery address provided.</span>}
                        </p>
                      </Col>

                      <Col xs={12}>
                        <span className="text-muted d-block small mb-1">Remarks</span>
                        <p className="text-dark fw-medium bg-light p-3 rounded mb-0 mt-1 border text-break">
                          {record.remarks || <span className="text-muted italic">No remarks provided.</span>}
                        </p>
                      </Col>
                    </Row>
                  )}
                </CardBody>
              </Card>
            </Col>

            {/* Signatories panel */}


            {/* Terms & Conditions Card */}
            <Col xs={12}>
              <Card className="border shadow-none">
                <CardBody className="p-3">
                  <h5 className="card-title text-dark mb-3 fw-semibold d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:document-text-broken" className="text-primary fs-20" />
                    Terms & Conditions
                  </h5>
                  {editMode ? (
                    <Row className="gy-3">
                      <Col md={6}>
                        <UniversalSearchableDropdown
                          options={termsOptions}
                          value={editTermsId}
                          label="Terms & Conditions Template"
                          onChange={handleTermsTemplateChange}
                          placeholder="Select template..."
                          showIcon={false}
                        />
                      </Col>
                      <Col xs={12}>
                        <Form.Label className="fw-semibold">Terms & Conditions Text <span className="text-danger">*</span></Form.Label>
                        <div className="quill-editor-wrapper bg-white rounded border">
                          <ReactQuill
                            theme="snow"
                            value={editTermsText}
                            onChange={(val) => setEditTermsText(val)}
                            modules={quillModules}
                            placeholder="Enter terms and conditions text..."
                            readOnly={submitting}
                          />
                        </div>
                      </Col>
                    </Row>
                  ) : (
                    <div
                      className="bg-light p-3 rounded border text-break ql-editor font-monospace fs-13"
                      dangerouslySetInnerHTML={{ __html: record.terms_and_conditions_text || 'No terms & conditions specified.' }}
                    />
                  )}
                </CardBody>
              </Card>
            </Col>

            {/* Line Items Card Component */}
            {lineItemCan.view && (
              <PurchaseOrderLineItemsSection
                id={id}
                companyId={activeCompanyId}
                record={record}
                items={items}
                isEditable={isEditable}
                creationMode={creationMode}
                lineItemCan={lineItemCan}
                formatCurrency={formatCurrency}
                fetchDetails={fetchDetails}
              />
            )}
            {hasSignatories && (
              <Col xs={12}>
                <SignatoryCard
                  signatory_details={record.signatory_details ?? {}}
                  signatory_history={record.signatory_history ?? {}}
                  objectId={record.id}
                  modelName="purchaseorder"
                  status={record.status}
                  uiPermissions={{
                    ...can,
                    canApprove: true,
                    canReject: true,
                    canSubmit: true,
                  }}
                  onActionSuccess={fetchDetails}
                />
              </Col>
            )}
          </Row>
        )}

        {/* Modals */}
        <RecordHistoryModal
          show={historyModal.open}
          fetchData={() => purchaseOrderApi.getPoHistory(id)}
          onHide={historyModal.hide}
          modelName="Purchase Order"
        />

        <PurchaseOrderStatusHistoryModal
          show={statusHistoryModal.open}
          onHide={statusHistoryModal.hide}
          poId={id}
          poNo={record?.po_no}
        />

        <ActionConfirmModal
          show={submitModal.open}
          onHide={submitModal.hide}
          actionName={canResubmit && !canSubmit ? "Resubmit" : "Submit"}
          variant="success"
          message={
            canResubmit && !canSubmit
              ? "Are you sure you want to resubmit this purchase order for approval?"
              : "Are you sure you want to submit this purchase order for approval?"
          }
          onConfirm={handleSubmitConfirm}
          submitting={actionLoading}
        />

        <ActionConfirmModal
          show={cancelModal.open}
          onHide={cancelModal.hide}
          actionName="Cancel"
          variant="danger"
          message="Are you sure you want to cancel this purchase order?"
          onConfirm={handleCancelConfirm}
          submitting={actionLoading}
        />

        <CreateRfqModal
          show={raiseRfqModal.open}
          onHide={raiseRfqModal.hide}
          companyId={companyId}
          prefilledPoId={record?.id}
          onSuccess={handleRaiseRfqSuccess}
        />


        <style jsx global>{`
          .quill-editor-wrapper .ql-toolbar {
            border: none;
            border-bottom: 1px solid #dee2e6;
          }
          .quill-editor-wrapper .ql-container {
            border: none;
          }
          .quill-editor-wrapper .ql-editor {
            min-height: 180px;
            max-height: 320px;
            font-size: 13px;
          }
        `}</style>
      </>
    </PageAccessGuard>
  )
}

export default PurchaseOrderDetailsPage
