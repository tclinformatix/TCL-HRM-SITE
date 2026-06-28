'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { Card, CardBody, Col, Row, Table, Badge, Spinner, Form } from 'react-bootstrap'
import Button from '@/components/AppButton'
import ModelHistoryButton from '@/components/ModelHistoryButton'
import BackButton from '@/components/BackButton'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageTitle from '@/components/PageTitle'
import PageAccessGuard from '@/components/PageAccessGuard'
import LoadingComponent from '@/components/LoadingComponent'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import SignatoryCard from '@/components/signatory/SignatoryCard'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { useModal } from '@/hooks/useModalView'
import { useBulkPagePermissions } from '@/hooks/usePermissions'
import { showToast } from '@/utils/toast'
import { raisedRequisitionApi } from '../utils/raisedRequisitionApi'
import CreateRfqModal from '@/app/(admin)/procurement-management/request-for-quotation/components/CreateRfqModal'

const DetailCodeLink = ({ href, children, title, className = '' }) => {
  if (!href) {
    return <span className={`text-dark fw-semibold font-monospace ${className}`}>{children || '—'}</span>
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`text-primary fw-semibold cursor-pointer font-monospace fs-14 text-decoration-none ${className}`}
      title={title}
    >
      {children || '—'}
    </a>
  )
}

const RaisedRequisitionDetailsPage = () => {
  const { id } = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const companyId = searchParams.get('company_id') || ''

  // Permissions setup
  const {
    permissions: bulkPermissions,
    loading: permissionsLoading,
  } = useBulkPagePermissions({
    'raised-requisitions-for-purchase': ['view', 'create', 'update', 'delete', 'audit-view'],
    'request-for-quotation': ['create'],
    'purchase-order': ['create'],
  }, companyId)

  const can = useMemo(
    () => ({
      view: bulkPermissions['raised-requisitions-for-purchase']?.['view'] || false,
      update: bulkPermissions['raised-requisitions-for-purchase']?.['update'] || false,
      delete: bulkPermissions['raised-requisitions-for-purchase']?.['delete'] || false,
      auditView: bulkPermissions['raised-requisitions-for-purchase']?.['audit-view'] || false,
      createPo: bulkPermissions['purchase-order']?.['create'] || false,
    }),
    [bulkPermissions]
  )

  const canRaiseRfq = useMemo(
    () => bulkPermissions['request-for-quotation']?.['create'] || false,
    [bulkPermissions]
  )

  // State Management
  const [record, setRecord] = useState(null)
  const [loading, setLoading] = useState(true)

  const hasSignatories = useMemo(() => {
    const details = record?.signatory_details || {}
    return Object.keys(details).length > 0 && !!details['1']
  }, [record])
  const [editMode, setEditMode] = useState(false)
  const [remarks, setRemarks] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const setModalError = (msg) => { if (msg) showToast(msg, 'danger') }
  const setDeleteError = (msg) => { if (msg) showToast(msg, 'danger') }

  // Modals state
  const deleteModal = useModal()
  const historyModal = useModal()
  const raiseRfqModal = useModal()

  // Fetch details
  const fetchDetails = useCallback(async () => {
    if (!id) return
    setLoading(true)
    try {
      const data = await raisedRequisitionApi.getDetails(id)
      setRecord(data)
      setRemarks(data?.remarks || '')
    } catch (err) {
      showToast(err.message || 'Failed to load details.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [id])

  const handleRaiseRfqSuccess = useCallback((newRfq) => {
    if (newRfq?.id) {
      router.push(`/procurement-management/request-for-quotation/${newRfq.id}?company_id=${companyId}&from=raised&source_id=${id}`)
    } else {
      fetchDetails()
    }
  }, [router, companyId, fetchDetails, id])

  useEffect(() => {
    fetchDetails()
  }, [fetchDetails])

  // Save changes handler
  const handleSaveRemarksInline = useCallback(
    async () => {
      setSubmitting(true)
      setModalError('')
      try {
        const updated = await raisedRequisitionApi.update(id, { remarks })
        setRecord(updated)
        setEditMode(false)
        showToast('Remarks updated successfully.', 'success')
      } catch (err) {
        setModalError(err.message || 'Failed to update remarks.')
      } finally {
        setSubmitting(false)
      }
    },
    [id, remarks]
  )

  // Delete handler
  const handleDeleteConfirm = useCallback(async () => {
    setDeleting(true)
    setDeleteError('')
    try {
      const result = await raisedRequisitionApi.delete(id)
      deleteModal.hide()
      showToast(result?.message || 'Record deleted successfully.', 'success')
      router.push(`/procurement-management/raised-requisitions-for-purchase?company_id=${companyId}`)
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete record.')
    } finally {
      setDeleting(false)
    }
  }, [id, deleteModal, router, companyId])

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
    let variant = 'secondary'
    if (statusValue === 'PENDING') variant = 'warning'
    else if (statusValue === 'RFQ') variant = 'info'
    else if (statusValue === 'PO_CREATED') variant = 'primary'
    else if (statusValue === 'PO_APPROVED') variant = 'success'
    else if (statusValue === 'CANCELLED') variant = 'danger'

    return (
      <Badge bg={variant} className="fw-semibold">
        {text}
      </Badge>
    )
  }

  const getOrderStatusBadge = (statusValue, displayText) => {
    if (!statusValue) return '—'
    let variant = 'secondary'
    if (statusValue.includes('PARTIAL')) variant = 'info'
    else if (statusValue.includes('FULLY') || (statusValue.includes('ORDERED') && statusValue !== 'NOT_ORDERED')) variant = 'success'
    return <Badge bg={variant} className="small fw-semibold">{displayText || statusValue}</Badge>
  }

  const getReceiveStatusBadge = (statusValue, displayText) => {
    if (!statusValue) return '—'
    let variant = 'secondary'
    if (statusValue.includes('PARTIAL')) variant = 'info'
    else if (statusValue.includes('FULLY') || (statusValue.includes('RECEIVED') && statusValue !== 'NOT_RECEIVED')) variant = 'success'
    return <Badge bg={variant} className="small fw-semibold">{displayText || statusValue}</Badge>
  }

  // Derived editable permissions
  const isEditable = record?.status === 'PENDING'
  const canEdit = can.update && isEditable
  const canDelete = can.delete && isEditable
  const requisitionId = record?.requisition_info?.id
  const projectId =
    record?.requisition_info?.project_code ||
    record?.requisition_info?.project_id ||
    record?.project_code ||
    record?.project_id

  const items = useMemo(() => {
    if (!record) return []
    return record.line_items || []
  }, [record])

  const grandTotal = useMemo(() => {
    return items.reduce((acc, item) => {
      const qty = item.requisition_quantity ?? item.quantity ?? 0
      const rate = item.unit_price ?? item.estimated_rate ?? item.rate ?? 0
      const lineTotal = item.line_total ?? item.total_amount ?? item.amount ?? (qty * rate)
      return acc + Number(lineTotal || 0)
    }, 0)
  }, [items])

  if (permissionsLoading || loading) {
    return (
      <LoadingComponent
        subName="Procurement Management"
        title="Raised Requisition Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading Details...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="raised-requisitions-for-purchase" requiredAction="view">
      <>
        {/* Title area */}
        <PageTitle title="Raised Requisition Details" />

        {/* Toolbar Header Row */}
        <Row className="mb-3">
          <Col xl={12}>
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
              <div className="d-flex align-items-center gap-3 flex-nowrap">
                <BackButton
                  onClick={() => {
                    const fromPage = searchParams.get('from')
                    if (fromPage === 'approved-requisitions') {
                      router.push(`/requisition-management/approved-requisitions?company=${companyId}`)
                    } else {
                      router.push(`/procurement-management/raised-requisitions-for-purchase?company_id=${companyId}`)
                    }
                  }}
                />
                <div>
                  <h5 className="mb-0 font-monospace">
                    {record?.requisition_no_display || 'Raised Requisition'}
                  </h5>
                  <div className="mt-1">{getStatusBadge(record?.status)}</div>
                </div>
              </div>

              <div className="d-flex flex-nowrap align-items-center justify-content-end gap-2">
                {!editMode && (
                  <>
                    {canRaiseRfq && record?.can_raise_for_rfq && record?.status === 'PENDING_APPROVAL' && (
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
                    {can.createPo && (
                      <Button
                        variant="success"
                        size="sm"
                        className="d-inline-flex align-items-center text-nowrap"
                        onClick={() => {
                          const reqLabel = record?.requisition_no_display || record?.requisition_no || ''
                          router.push(
                            `/procurement-management/purchase-order?company_id=${companyId}&create=true&mode=from_raised_po&source_id=${id}&source_label=${encodeURIComponent(reqLabel)}`
                          )
                        }}
                      >
                        <IconifyIcon icon="solar:document-add-broken" className="me-1" />
                        Create Purchase Order
                      </Button>
                    )}
                    {canEdit && (
                      <Button
                        variant="warning"
                        size="sm"
                        className="d-inline-flex align-items-center text-nowrap"
                        onClick={() => {
                          setRemarks(record?.remarks || '')
                          setModalError('')
                          setEditMode(true)
                        }}
                      >
                        <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                        Edit
                      </Button>
                    )}
                    {canDelete && (
                      <Button
                        variant="danger"
                        size="sm"
                        className="d-inline-flex align-items-center text-nowrap"
                        onClick={deleteModal.show}
                      >
                        <IconifyIcon icon="solar:trash-bin-minimalistic-broken" className="me-1" />
                        Delete
                      </Button>
                    )}
                    <ModelHistoryButton
                      show={can.auditView}
                      size="sm"
                      className="d-inline-flex align-items-center text-nowrap"
                      onClick={historyModal.show}
                    />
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
                        setModalError('')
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



        {record && (
          <Row className="gy-3">
            {/* Info Cards */}
            <Col lg={12}>
              <Card className="border shadow-none h-100">
                <CardBody className="p-3">
                  <h5 className="card-title text-dark mb-4 fw-semibold d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:info-circle-broken" className="text-primary fs-20" />
                    Overview
                  </h5>

                  <Row className="gy-3">
                    <Col xl={3} lg={4} sm={6}>
                      <span className="text-muted d-block small">Requisition No</span>
                      <DetailCodeLink
                        href={requisitionId ? `/requisition-management/requisition-details/${requisitionId}?from=raised` : ''}
                        title="Click to view Requisition Details"
                        className="requisition-no-link"
                      >
                        {record.requisition_no_display || '—'}
                      </DetailCodeLink>
                    </Col>

                    <Col xl={3} lg={4} sm={6}>
                      <span className="text-muted d-block small">Project Code</span>
                      <DetailCodeLink
                        href={projectId ? `/project-management/project-works/${projectId}` : ''}
                        title="Click to view Project Details"
                      >
                        {record.requisition_info?.project_code || '—'}
                      </DetailCodeLink>
                    </Col>

                    <Col xl={3} lg={4} sm={6}>
                      <span className="text-muted d-block small">Project Name</span>
                      <span className="text-dark fw-medium">{record.requisition_info?.project_name || '—'}</span>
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
                        <p className="text-dark fw-medium bg-light p-3 rounded mb-0 mt-1 border text-break" style={{ whiteSpace: 'pre-wrap' }}>
                          {record.remarks || <span className="text-muted italic">No remarks provided.</span>}
                        </p>
                      )}
                    </Col>
                  </Row>
                </CardBody>
              </Card>
            </Col>



            {/* Line Items Card */}
            <Col xs={12}>
              <Card className="border shadow-none">
                <CardBody className="p-3">
                  <h5 className="card-title text-dark mb-4 fw-semibold d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:checklist-minimalistic-broken" className="text-primary fs-20" />
                    Raised Line Items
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
                          <th className="text-end" style={{ width: 120 }}>Req. Qty</th>
                          <th className="text-end" style={{ width: 130 }}>Est. Rate</th>
                          <th className="text-end" style={{ width: 130 }}>Total Amount</th>
                          <th className="text-center" style={{ width: 150 }}>Order Status</th>
                          <th className="text-center" style={{ width: 150 }}>Receive Status</th>
                          <th>Remarks</th>
                        </tr>
                      </thead>
                      <tbody>
                        {items.length === 0 ? (
                          <tr>
                            <td colSpan={9} className="text-center py-5 text-muted">
                              <IconifyIcon icon="solar:box-broken" className="fs-32 d-block mx-auto mb-2 opacity-50" />
                              No line items raised for this purchase requisition.
                            </td>
                          </tr>
                        ) : (
                          items.map((item, index) => {
                            const itemName = item.item_name || item.requisition_item_name || item.item_info?.item_name || '—'
                            const itemSku = item.item_sku || item.requisition_item_sku || item.item_info?.item_sku || item.item_code || '—'
                            const qty = item.requisition_quantity ?? item.quantity ?? 0
                            const unitSymbol = item.unit_symbol || item.unit_name || ''
                            const rate = item.unit_price ?? item.estimated_rate ?? item.rate ?? 0
                            const lineTotal = item.line_total ?? item.total_amount ?? item.amount ?? (qty * rate)
                            const itemRemarks = item.requisition_remarks || item.remarks || '—'
                            const orderedQty = item.ordered_quantity ?? 0
                            const receivedQty = item.received_quantity ?? 0

                            return (
                              <tr key={item.id || index}>
                                <td className="text-center text-muted">{index + 1}</td>
                                <td className="fw-medium text-dark">
                                  <div>{itemName}</div>
                                  <div className="d-flex flex-wrap gap-1 align-items-center mt-1">
                                    {item.item_type_display && (
                                      <Badge bg="light" text="dark" className="border fw-normal" style={{ fontSize: '9px', padding: '2px 4px' }}>
                                        {item.item_type_display}
                                      </Badge>
                                    )}
                                    {item.specification && (
                                      <span className="text-muted small fw-normal ms-1" style={{ fontSize: '10px' }} title="Specification">
                                        • Spec: {item.specification}
                                      </span>
                                    )}
                                  </div>
                                </td>
                                <td className="font-monospace text-muted">{itemSku}</td>
                                <td className="text-end fw-semibold text-dark">
                                  {qty} {unitSymbol && <span className="text-muted small fw-normal">({unitSymbol})</span>}
                                </td>
                                <td className="text-end text-muted">{formatCurrency(rate)}</td>
                                <td className="text-end fw-semibold text-dark">{formatCurrency(lineTotal)}</td>
                                <td className="text-center">
                                  <span className="fw-semibold text-dark d-block mb-1">{orderedQty}</span>
                                  {getOrderStatusBadge(item.order_status, item.order_status_display)}
                                </td>
                                <td className="text-center">
                                  <span className="fw-semibold text-dark d-block mb-1">{receivedQty}</span>
                                  {getReceiveStatusBadge(item.receive_status, item.receive_status_display)}
                                </td>
                                <td className="text-muted text-wrap" style={{ maxWidth: '200px' }}>{itemRemarks}</td>
                              </tr>
                            )
                          })
                        )}
                      </tbody>
                      {items.length > 0 && (
                        <tfoot>
                          <tr className="table-light align-middle fw-semibold">
                            <td colSpan={5} className="text-end">Grand Total</td>
                            <td className="text-end text-dark font-monospace">{formatCurrency(grandTotal)}</td>
                            <td colSpan={3} />
                          </tr>
                        </tfoot>
                      )}
                    </Table>
                  </div>
                </CardBody>
              </Card>
            </Col>

            {/* Signatories panel */}
            {hasSignatories && (
              <Col xs={12}>
                <SignatoryCard
                  signatory_details={record.signatory_details ?? {}}
                  signatory_history={record.signatory_history ?? {}}
                  objectId={record.id}
                  modelName="requisitionraisedforpo"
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
        <DeleteConfirmModal
          show={deleteModal.open}
          onHide={deleteModal.hide}
          onConfirm={handleDeleteConfirm}
          title="Delete Raised Requisition"
          message="Are you sure you want to permanently delete this raised requisition record?"
          itemName={record?.requisition_no_display}
          submitting={deleting}
          error=""
        />

        <RecordHistoryModal
          show={historyModal.open}
          fetchData={() => raisedRequisitionApi.getStatusHistory(id)}
          onHide={historyModal.hide}
          modelName="Raised Requisition"
        />

        <CreateRfqModal
          show={raiseRfqModal.open}
          onHide={raiseRfqModal.hide}
          companyId={companyId}
          prefilledRequisitionId={record?.id}
          onSuccess={handleRaiseRfqSuccess}
        />
      </>
    </PageAccessGuard>
  )
}

export default RaisedRequisitionDetailsPage
