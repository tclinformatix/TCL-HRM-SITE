'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { Card, CardBody, Col, Row, Table, Badge, Spinner, Form, Alert } from 'react-bootstrap'
import Button from '@/components/AppButton'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageTitle from '@/components/PageTitle'
import PageAccessGuard from '@/components/PageAccessGuard'
import LoadingComponent from '@/components/LoadingComponent'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import SignatoryCard from '@/components/signatory/SignatoryCard'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { useModal } from '@/hooks/useModalView'
import { usePagePermissions } from '@/hooks/usePermissions'
import { showToast } from '@/utils/toast'
import { purchaseOrderApi } from '../utils/purchaseOrderApi'

const PurchaseOrderDetailsPage = () => {
  const { id } = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const companyId = searchParams.get('company_id') || ''

  // Permissions setup
  const {
    loading: permissionsLoading,
    hasPermission,
  } = usePagePermissions('purchase-order', ['view', 'create', 'update', 'audit-view', 'submit', 'cancel'])

  const can = useMemo(
    () => ({
      view: hasPermission('view'),
      update: hasPermission('update'),
      auditView: hasPermission('audit-view'),
      submit: hasPermission('submit'),
      cancel: hasPermission('cancel'),
    }),
    [hasPermission]
  )

  // State Management
  const [record, setRecord] = useState(null)
  const [loading, setLoading] = useState(true)
  const [editMode, setEditMode] = useState(false)
  const [remarks, setRemarks] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [actionLoading, setActionLoading] = useState(false)
  const [actionError, setActionError] = useState('')

  // Modals state
  const historyModal = useModal()
  const submitModal = useModal()
  const cancelModal = useModal()

  // Fetch details
  const fetchDetails = useCallback(async () => {
    if (!id) return
    setLoading(true)
    try {
      const res = await purchaseOrderApi.getDetails(id)
      const data = res?.data || res
      setRecord(data)
      setRemarks(data?.remarks || '')
    } catch (err) {
      showToast(err.message || 'Failed to load purchase order details.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    fetchDetails()
  }, [fetchDetails])

  // Save changes handler for remarks
  const handleSaveRemarksInline = useCallback(async () => {
    setSubmitting(true)
    setActionError('')
    try {
      const res = await purchaseOrderApi.update(id, { remarks })
      const updated = res?.data || res
      setRecord(updated)
      setEditMode(false)
      showToast('Remarks updated successfully.', 'success')
    } catch (err) {
      setActionError(err.message || 'Failed to update remarks.')
    } finally {
      setSubmitting(false)
    }
  }, [id, remarks])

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
      setActionError(err.message || 'Failed to submit Purchase Order.')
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
      setActionError(err.message || 'Failed to cancel Purchase Order.')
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
  const isEditable = record?.status === 'DRAFT'
  const canEdit = can.update && isEditable
  const canSubmit = record?.can_submit && can.submit
  const canCancel = record?.can_cancel && can.cancel

  const items = useMemo(() => {
    if (!record) return []
    return record.line_items || []
  }, [record])

  if (permissionsLoading || loading) {
    return (
      <LoadingComponent
        subName="Procurement Management"
        title="Purchase Order Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading Details...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="purchase-order" requiredAction="view">
      <>
        {/* Title area */}
        <PageTitle subName="Procurement" title="Purchase Order Details" />

        {/* Toolbar Header Row */}
        <Row className="mb-3">
          <Col xl={12}>
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
              <div className="d-flex align-items-center gap-3 flex-nowrap">
                <Button
                  variant="outline-secondary"
                  size="sm"
                  onClick={() => {
                    router.push(`/procurement-management/purchase-order?company_id=${companyId}`)
                  }}
                  className="d-inline-flex align-items-center text-nowrap"
                >
                  <IconifyIcon icon="solar:arrow-left-broken" className="me-1" />
                  Back
                </Button>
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
                    {canEdit && (
                      <Button
                        variant="warning"
                        size="sm"
                        className="d-inline-flex align-items-center text-nowrap"
                        onClick={() => {
                          setRemarks(record?.remarks || '')
                          setActionError('')
                          setEditMode(true)
                        }}
                      >
                        <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                        Edit Remarks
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
                  </>
                )}

                {editMode && (
                  <>
                    <Button
                      variant="light"
                      size="sm"
                      onClick={() => {
                        setEditMode(false)
                        setRemarks(record?.remarks || '')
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
                      onClick={handleSaveRemarksInline}
                      disabled={submitting}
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

        {actionError && (
          <Row className="mb-3">
            <Col xs={12}>
              <Alert variant="danger" dismissible onClose={() => setActionError('')}>
                {actionError}
              </Alert>
            </Col>
          </Row>
        )}

        {record && (
          <Row className="gy-4">
            {/* Info Cards */}
            <Col lg={8}>
              <Card className="border shadow-none h-100">
                <CardBody className="p-4">
                  <h5 className="card-title text-dark mb-4 fw-semibold d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:info-circle-broken" className="text-primary fs-20" />
                    Overview
                  </h5>

                  <Row className="gy-3">
                    <Col sm={6}>
                      <span className="text-muted d-block small">PO Number</span>
                      <span className="fw-semibold font-monospace">{record.po_no || '—'}</span>
                    </Col>

                    <Col sm={6}>
                      <span className="text-muted d-block small">Creation Mode</span>
                      <span className="text-dark fw-medium text-capitalize">
                        {record.po_creation_type ? record.po_creation_type.replace(/_/g, ' ') : '—'}
                      </span>
                    </Col>

                    <Col sm={6}>
                      <span className="text-muted d-block small">Supplier</span>
                      <span className="text-dark fw-medium">{record.supplier_name || '—'}</span>
                    </Col>

                    <Col sm={6}>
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
                        <span className="text-dark fw-medium">{record.requisition_no || '—'}</span>
                      )}
                    </Col>

                    <Col sm={6}>
                      <span className="text-muted d-block small">Purchaser</span>
                      <span className="text-dark fw-medium">{record.purchaser_name || '—'}</span>
                    </Col>

                    <Col sm={6}>
                      <span className="text-muted d-block small">Expected Delivery Date</span>
                      <span className="text-dark fw-medium">
                        {record.expected_delivery_date
                          ? new Date(record.expected_delivery_date).toLocaleDateString('en-GB')
                          : '—'}
                      </span>
                    </Col>

                    <Col sm={6}>
                      <span className="text-muted d-block small">Delivery Contact Person</span>
                      <span className="text-dark fw-medium">
                        {record.delivery_contact_person_name || '—'}
                        {record.delivery_contact_person_contact_no && (
                          <small className="text-muted ms-1">({record.delivery_contact_person_contact_no})</small>
                        )}
                      </span>
                    </Col>

                    <Col sm={6}>
                      <span className="text-muted d-block small">Created By</span>
                      <span className="text-dark fw-medium">
                        {record.created_by_name || '—'}
                        {record.created_by && <small className="text-muted ms-1">({record.created_by})</small>}
                      </span>
                    </Col>

                    <Col sm={6}>
                      <span className="text-muted d-block small">Created At</span>
                      <span className="text-dark fw-medium">
                        {record.created_at
                          ? new Date(record.created_at).toLocaleString('en-GB')
                          : '—'}
                      </span>
                    </Col>

                    <Col sm={6}>
                      <span className="text-muted d-block small">Exchange Rate</span>
                      <span className="text-dark fw-medium">{record.exchange_rate || '1.000000'}</span>
                    </Col>

                    <Col xs={12}>
                      <span className="text-muted d-block small mb-1">Delivery Address</span>
                      <p className="text-dark fw-medium bg-light p-3 rounded mb-0 mt-1 border text-break">
                        {record.delivery_address || <span className="text-muted italic">No delivery address provided.</span>}
                      </p>
                    </Col>

                    <Col xs={12}>
                      <span className="text-muted d-block small mb-1">Remarks</span>
                      {editMode ? (
                        <Form.Control
                          as="textarea"
                          rows={4}
                          value={remarks}
                          onChange={(e) => setRemarks(e.target.value)}
                          placeholder="Enter remarks here..."
                        />
                      ) : (
                        <p className="text-dark fw-medium bg-light p-3 rounded mb-0 mt-1 border text-break">
                          {record.remarks || <span className="text-muted italic">No remarks provided.</span>}
                        </p>
                      )}
                    </Col>
                  </Row>
                </CardBody>
              </Card>
            </Col>

            {/* Signatories panel */}
            <Col lg={4}>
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

            {/* Terms & Conditions Card */}
            <Col xs={12}>
              <Card className="border shadow-none">
                <CardBody className="p-4">
                  <h5 className="card-title text-dark mb-3 fw-semibold d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:document-text-broken" className="text-primary fs-20" />
                    Terms & Conditions
                  </h5>
                  <div className="bg-light p-3 rounded border text-break font-monospace fs-13" style={{ whiteSpace: 'pre-wrap' }}>
                    {record.terms_and_conditions_text || 'No terms & conditions specified.'}
                  </div>
                </CardBody>
              </Card>
            </Col>

            {/* Line Items Card */}
            <Col xs={12}>
              <Card className="border shadow-none">
                <CardBody className="p-4">
                  <h5 className="card-title text-dark mb-4 fw-semibold d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:checklist-minimalistic-broken" className="text-primary fs-20" />
                    Purchase Line Items
                    <Badge bg="light" text="dark" className="border ms-1">
                      {items.length}
                    </Badge>
                  </h5>

                  <div className="table-responsive">
                    <Table className="table-sm table-bordered table-hover mb-0 align-middle fs-13">
                      <thead className="table-light">
                        <tr>
                          <th style={{ width: 50 }} className="text-center">#</th>
                          <th>Item Name</th>
                          <th>SKU / Code</th>
                          <th className="text-end" style={{ width: 100 }}>Ordered Qty</th>
                          <th className="text-end" style={{ width: 110 }}>Unit Price</th>
                          <th className="text-end" style={{ width: 90 }}>VAT %</th>
                          <th className="text-end" style={{ width: 110 }}>VAT Amount</th>
                          <th className="text-end" style={{ width: 90 }}>AIT %</th>
                          <th className="text-end" style={{ width: 110 }}>AIT Amount</th>
                          <th className="text-end" style={{ width: 100 }}>Discount</th>
                          <th className="text-end" style={{ width: 120 }}>Line Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {items.length === 0 ? (
                          <tr>
                            <td colSpan={11} className="text-center py-5 text-muted">
                              <IconifyIcon icon="solar:box-broken" className="fs-32 d-block mx-auto mb-2 opacity-50" />
                              No line items for this purchase order.
                            </td>
                          </tr>
                        ) : (
                          items.map((item, index) => {
                            const itemName = item.item_name || '—'
                            const itemSku = item.item_sku || '—'
                            const qty = item.ordered_quantity ?? 0
                            const unitSymbol = item.unit_symbol || ''
                            const rate = item.unit_price ?? 0
                            const vatPercent = item.value_added_tax_percentage ?? 0
                            const vatAmount = item.value_added_tax_amount ?? 0
                            const aitPercent = item.advance_income_tax_percentage ?? 0
                            const aitAmount = item.advance_income_tax_amount ?? 0
                            const discount = item.discount_amount ?? 0
                            const lineTotal = item.line_total ?? 0

                            return (
                              <tr key={item.id || index}>
                                <td className="text-center text-muted">{index + 1}</td>
                                <td className="fw-medium text-dark">
                                  <div>{itemName}</div>
                                  {item.description && (
                                    <div className="text-muted small mt-1" style={{ fontSize: '11px' }}>
                                      {item.description}
                                    </div>
                                  )}
                                </td>
                                <td className="font-monospace text-muted">{itemSku}</td>
                                <td className="text-end fw-semibold text-dark">
                                  {qty} {unitSymbol && <span className="text-muted small fw-normal">({unitSymbol})</span>}
                                </td>
                                <td className="text-end text-muted">{formatCurrency(rate)}</td>
                                <td className="text-end text-muted">{Number(vatPercent).toFixed(1)}%</td>
                                <td className="text-end text-muted">{formatCurrency(vatAmount)}</td>
                                <td className="text-end text-muted">{Number(aitPercent).toFixed(1)}%</td>
                                <td className="text-end text-muted">{formatCurrency(aitAmount)}</td>
                                <td className="text-end text-muted">{formatCurrency(discount)}</td>
                                <td className="text-end fw-semibold text-dark">{formatCurrency(lineTotal)}</td>
                              </tr>
                            )
                          })
                        )}
                        {/* Financial Summaries inside table */}
                        {items.length > 0 && (
                          <>
                            <tr>
                              <td colSpan={10} className="text-end fw-semibold align-middle bg-light-subtle py-2">Subtotal:</td>
                              <td className="text-end fw-semibold align-middle bg-light-subtle pr-2">{formatCurrency(record.subtotal)}</td>
                            </tr>
                            <tr>
                              <td colSpan={10} className="text-end fw-semibold align-middle bg-light-subtle py-2">Total VAT:</td>
                              <td className="text-end fw-semibold align-middle bg-light-subtle pr-2 text-danger">+{formatCurrency(record.value_added_tax_amount)}</td>
                            </tr>
                            <tr>
                              <td colSpan={10} className="text-end fw-semibold align-middle bg-light-subtle py-2">Total AIT:</td>
                              <td className="text-end fw-semibold align-middle bg-light-subtle pr-2 text-danger">+{formatCurrency(record.advance_income_tax_amount)}</td>
                            </tr>
                            <tr>
                              <td colSpan={10} className="text-end fw-semibold align-middle bg-light-subtle py-2">Total Discount:</td>
                              <td className="text-end fw-semibold align-middle bg-light-subtle pr-2 text-success">-{formatCurrency(record.discount_amount)}</td>
                            </tr>
                            {Number(record.others_additional_particulars_amount) > 0 && (
                              <tr>
                                <td colSpan={10} className="text-end fw-semibold align-middle bg-light-subtle py-2">
                                  Others ({record.others_additional_particulars || 'Additional Charges'}):
                                </td>
                                <td className="text-end fw-semibold align-middle bg-light-subtle pr-2 text-danger">
                                  +{formatCurrency(record.others_additional_particulars_amount)}
                                </td>
                              </tr>
                            )}
                            <tr>
                              <td colSpan={10} className="text-end fw-bold align-middle bg-light-subtle py-2 fs-14">Grand Total:</td>
                              <td className="text-end fw-bold align-middle bg-light-subtle text-primary pr-2 fs-14">
                                {record.purchase_currency_code || 'BDT'} {formatCurrency(record.grand_total)}
                              </td>
                            </tr>
                          </>
                        )}
                      </tbody>
                    </Table>
                  </div>
                </CardBody>
              </Card>
            </Col>
          </Row>
        )}

        {/* Modals */}
        <RecordHistoryModal
          show={historyModal.open}
          fetchData={() => purchaseOrderApi.getStatusHistory(id)}
          onHide={historyModal.hide}
          modelName="Purchase Order"
        />

        <ActionConfirmModal
          show={submitModal.open}
          onHide={submitModal.hide}
          actionName="Submit"
          variant="success"
          message="Are you sure you want to submit this purchase order for approval?"
          onConfirm={handleSubmitConfirm}
          submitting={actionLoading}
          error={actionError}
        />

        <ActionConfirmModal
          show={cancelModal.open}
          onHide={cancelModal.hide}
          actionName="Cancel"
          variant="danger"
          message="Are you sure you want to cancel this purchase order?"
          onConfirm={handleCancelConfirm}
          submitting={actionLoading}
          error={actionError}
        />

        <style jsx global>{`
          .requisition-no-link:hover {
            text-decoration: underline !important;
          }
        `}</style>
      </>
    </PageAccessGuard>
  )
}

export default PurchaseOrderDetailsPage
