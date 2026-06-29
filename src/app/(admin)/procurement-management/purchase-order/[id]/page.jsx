'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { Card, CardBody, Col, Row, Badge, Spinner, Form } from 'react-bootstrap'
import dynamic from 'next/dynamic'
import 'react-quill/dist/quill.snow.css'
import Button from '@/components/AppButton'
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
import DetailsPageHeader from '@/components/DetailsPageHeader'
import DetailsCard, { DetailsField } from '@/components/DetailsCard'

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
  const editConfirmModal = useModal()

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
      await purchaseOrderApi.update(id, payload)
      setEditMode(false)
      showToast('Purchase Order updated successfully.', 'success')
      await fetchDetails(false)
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
    fetchDetails,
  ])

  // Submit action handler
  const handleSubmitConfirm = useCallback(async () => {
    setActionLoading(true)
    setActionError('')
    try {
      await purchaseOrderApi.submit(id)
      submitModal.hide()
      showToast('Purchase Order submitted successfully.', 'success')
      await fetchDetails(false)
    } catch (err) {
      const msg = err.message || 'Failed to submit Purchase Order.'
      setActionError(msg)
      showToast(msg, 'danger')
    } finally {
      setActionLoading(false)
    }
  }, [id, submitModal, fetchDetails])

  // Cancel action handler
  const handleCancelConfirm = useCallback(async () => {
    setActionLoading(true)
    setActionError('')
    try {
      await purchaseOrderApi.cancel(id)
      cancelModal.hide()
      showToast('Purchase Order cancelled successfully.', 'success')
      await fetchDetails(false)
    } catch (err) {
      const msg = err.message || 'Failed to cancel Purchase Order.'
      setActionError(msg)
      showToast(msg, 'danger')
    } finally {
      setActionLoading(false)
    }
  }, [id, cancelModal, fetchDetails])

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

        <DetailsPageHeader
          title={
            <div className="d-flex align-items-center gap-2">
              <span className="font-monospace">{record?.po_no || 'Purchase Order'}</span>
              {getStatusBadge(record?.status)}
            </div>
          }
          subTitle={record?.supplier_name ? `Supplier: ${record.supplier_name}` : ''}
          onBack={() => {
            router.push(`/procurement-management/purchase-order?company_id=${companyId}`)
          }}
          isEditing={editMode}
          setIsEditing={setEditMode}
          canUpdate={canEdit}
          editLabel="Edit details"
          submitting={submitting}
          onSubmitEdit={editConfirmModal.show}
          onCancelEdit={() => {
            setEditMode(false)
            setActionError('')
          }}
          canHistory={can.auditView}
          historyFetchData={() => purchaseOrderApi.getPoHistory(id)}
          historyModelName={`Purchase Order: ${record?.po_no || ''}`}
          extraActions={
            <>
              {canRaiseRfq && record?.can_raise_for_rfq && (
                <Button
                  variant="primary"
                  size="sm"
                  className="d-inline-flex align-items-center text-nowrap gap-1"
                  onClick={raiseRfqModal.show}
                >
                  <IconifyIcon icon="solar:document-add-broken" className="fs-16" />
                  <span>Raise RFQ</span>
                </Button>
              )}
              {canSubmit && (
                <Button
                  variant="success"
                  size="sm"
                  className="d-inline-flex align-items-center text-nowrap gap-1"
                  onClick={submitModal.show}
                >
                  <IconifyIcon icon="solar:check-circle-broken" className="fs-16" />
                  <span>Submit</span>
                </Button>
              )}
              {canResubmit && (
                <Button
                  variant="success"
                  size="sm"
                  className="d-inline-flex align-items-center text-nowrap gap-1"
                  onClick={submitModal.show}
                >
                  <IconifyIcon icon="solar:check-circle-broken" className="fs-16" />
                  <span>Resubmit</span>
                </Button>
              )}
              {canCancel && (
                <Button
                  variant="danger"
                  size="sm"
                  className="d-inline-flex align-items-center text-nowrap gap-1"
                  onClick={cancelModal.show}
                >
                  <IconifyIcon icon="solar:close-circle-broken" className="fs-16" />
                  <span>Cancel</span>
                </Button>
              )}
              {can.auditView && (
                <Button
                  variant="info"
                  size="sm"
                  className="d-inline-flex align-items-center text-nowrap gap-1"
                  onClick={statusHistoryModal.show}
                >
                  <IconifyIcon icon="solar:document-bold-duotone" className="fs-16" />
                  <span>Status History</span>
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
                }
              >
                <DetailsField label="PO Number" value={record.po_no} fontMonospace />
                <DetailsField label="Supplier" value={record.supplier_name} />
                <DetailsField label="Source Requisition">
                  {record.requisition_id ? (
                    <a
                      href={`/requisition-management/requisition-details/${record.requisition_detail?.requisition_id}?from=raised`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="requisition-no-link text-primary fw-semibold cursor-pointer font-monospace fs-14 text-decoration-none"
                      title="Click to view Requisition Details"
                    >
                      {record.requisition_detail?.requisition_no || '—'}
                    </a>
                  ) : (
                    <span className="text-dark fw-semibold font-monospace">{record.requisition_no || '—'}</span>
                  )}
                </DetailsField>
                <DetailsField label="Purchaser" value={record.purchaser_name} />
                <DetailsField
                  label="Expected Delivery Date"
                  value={record.expected_delivery_date ? new Date(record.expected_delivery_date).toLocaleDateString('en-GB') : '—'}
                  fontMonospace
                />
                <DetailsField label="Delivery Contact Person">
                  <span className="text-dark fw-medium">
                    {record.delivery_contact_person_name || '—'}
                    {record.delivery_contact_person_contact_no && (
                      <small className="text-muted ms-1 font-monospace">({record.delivery_contact_person_contact_no})</small>
                    )}
                  </span>
                </DetailsField>
                <DetailsField label="Created By">
                  <span className="text-dark fw-medium">
                    {record.created_by_name || '—'}
                    {record.created_by && <small className="text-muted ms-1 font-monospace">({record.created_by})</small>}
                  </span>
                </DetailsField>
                <DetailsField
                  label="Created At"
                  value={record.created_at ? new Date(record.created_at).toLocaleString('en-GB') : '—'}
                  fontMonospace
                />
                <DetailsField label="Exchange Rate" value={record.exchange_rate || '1.000000'} fontMonospace />
                <DetailsField label="Purchase Currency" value={record.purchase_currency_code} />
                <DetailsField label="Exchange Currency" value={record.exchange_currency_code} />
                <DetailsField
                  label="VAT %"
                  value={record.value_added_tax_percentage ? `${Number(record.value_added_tax_percentage).toFixed(3)}%` : '0.000%'}
                  fontMonospace
                />
                <DetailsField
                  label="AIT %"
                  value={record.advance_income_tax_percentage ? `${Number(record.advance_income_tax_percentage).toFixed(3)}%` : '0.000%'}
                  fontMonospace
                />
                <DetailsField
                  label="Discount Amount"
                  value={record.discount_amount ? formatCurrency(record.discount_amount) : '0.00'}
                  fontMonospace
                />
                <DetailsField
                  label={`Others (${record.others_additional_particulars || 'Additional Charges'})`}
                  value={record.others_additional_particulars_amount ? formatCurrency(record.others_additional_particulars_amount) : '0.00'}
                  fontMonospace
                />
                <DetailsField label="Delivery Address" xl={12} lg={12} sm={12}>
                  <p className="text-dark fw-medium bg-light p-3 rounded mb-0 border text-break">
                    {record.delivery_address || <span className="text-muted italic">No delivery address provided.</span>}
                  </p>
                </DetailsField>
                <DetailsField label="Remarks" xl={12} lg={12} sm={12}>
                  <p className="text-dark fw-medium bg-light p-3 rounded mb-0 border text-break" style={{ whiteSpace: 'pre-wrap' }}>
                    {record.remarks || <span className="text-muted italic">No remarks provided.</span>}
                  </p>
                </DetailsField>
              </DetailsCard>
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

        <ActionConfirmModal
          show={editConfirmModal.open}
          onHide={editConfirmModal.hide}
          actionName="Save Changes"
          variant="primary"
          icon="solar:diskette-broken"
          message="Are you sure you want to save the changes made to the Purchase Order details?"
          onConfirm={async () => {
            editConfirmModal.hide()
            await handleSaveAllChanges()
          }}
          submitting={submitting}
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
