'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { Card, CardBody, Col, Row, Badge, Spinner, Form, Table, Modal } from 'react-bootstrap'
import Button from '@/components/AppButton'
import BackButton from '@/components/BackButton'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageTitle from '@/components/PageTitle'
import PageAccessGuard from '@/components/PageAccessGuard'
import LoadingComponent from '@/components/LoadingComponent'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import { useModal } from '@/hooks/useModalView'
import { usePagePermissions } from '@/hooks/usePermissions'
import { showToast } from '@/utils/toast'
import { comparativeStatementApi } from '../utils/comparativeStatementApi'
import HistoryViewModal from '@/components/modals/HistoryViewModal'

const ComparativeStatementDetailsPage = () => {
  const { id } = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const companyId = searchParams.get('company_id') || ''

  const { loading: permissionsLoading, hasPermission } = usePagePermissions(
    'comparative-statement',
    ['view', 'create', 'update', 'audit-view', 'audit-view-model', 'submit', 'resubmit', 're-draft']
  )

  const can = useMemo(
    () => ({
      view: hasPermission('view'),
      update: hasPermission('update'),
      auditView: hasPermission('audit-view'),
      auditViewModel: hasPermission('audit-view-model'),
      submit: hasPermission('submit'),
      resubmit: hasPermission('resubmit'),
      reDraft: hasPermission('re-draft'),
    }),
    [hasPermission]
  )

  // State Management
  const [record, setRecord] = useState(null)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // Modals state
  const historyModal = useModal()
  const recordHistory = useModal()
  const submitModal = useModal()
  const reDraftModal = useModal()
  const resubmitModal = useModal()

  // Award Modals state
  const awardAllModal = useModal()
  const awardLineModal = useModal()

  // Award Form States
  const [awardAllSupplierId, setAwardAllSupplierId] = useState('')
  const [awardAllNotes, setAwardAllNotes] = useState('')

  const [activeAwardLine, setActiveAwardLine] = useState(null)
  const [awardLineNotes, setAwardLineNotes] = useState('')

  // Fetch details
  const fetchDetails = useCallback(
    async (showPageLoader = true) => {
      if (!id) return
      if (showPageLoader) {
        setLoading(true)
      }
      try {
        const res = await comparativeStatementApi.getDetails(id)
        const data = res?.data || res
        setRecord(data)
      } catch (err) {
        showToast(err.message || 'Failed to load Comparative Statement details.', 'danger')
      } finally {
        if (showPageLoader) {
          setLoading(false)
        }
      }
    },
    [id]
  )

  useEffect(() => {
    fetchDetails()
  }, [fetchDetails])

  // Submit action handler
  const handleSubmitConfirm = useCallback(async () => {
    setActionLoading(true)
    try {
      const res = await comparativeStatementApi.submit(id)
      showToast(res?.message || 'Comparative Statement submitted successfully.', 'success')
      submitModal.hide()
      fetchDetails(false)
    } catch (err) {
      showToast(err.message || 'Failed to submit Comparative Statement.', 'danger')
    } finally {
      setActionLoading(false)
    }
  }, [id, submitModal, fetchDetails])

  // Re-draft action handler
  const handleReDraftConfirm = useCallback(async () => {
    setActionLoading(true)
    try {
      const res = await comparativeStatementApi.reDraft(id)
      showToast(res?.message || 'Comparative Statement reverted to draft successfully.', 'success')
      reDraftModal.hide()
      fetchDetails(false)
    } catch (err) {
      showToast(err.message || 'Failed to revert Comparative Statement to draft.', 'danger')
    } finally {
      setActionLoading(false)
    }
  }, [id, reDraftModal, fetchDetails])

  // Resubmit action handler
  const handleResubmitConfirm = useCallback(async () => {
    setActionLoading(true)
    try {
      const res = await comparativeStatementApi.resubmit(id)
      showToast(res?.message || 'Comparative Statement resubmitted successfully.', 'success')
      resubmitModal.hide()
      fetchDetails(false)
    } catch (err) {
      showToast(err.message || 'Failed to resubmit Comparative Statement.', 'danger')
    } finally {
      setActionLoading(false)
    }
  }, [id, resubmitModal, fetchDetails])

  // Award All Lines to Supplier handler
  const handleAwardAllSubmit = async (e) => {
    e.preventDefault()
    if (!awardAllSupplierId) {
      showToast('Please select a supplier quotation.', 'danger')
      return
    }

    setSubmitting(true)
    try {
      const payload = {
        supplier_quotation_id: awardAllSupplierId,
        award_notes: awardAllNotes || '',
      }
      const res = await comparativeStatementApi.awardAllToSupplier(id, payload)
      showToast(res?.message || 'All lines awarded successfully.', 'success')
      awardAllModal.hide()
      setAwardAllSupplierId('')
      setAwardAllNotes('')
      fetchDetails(false)
    } catch (err) {
      showToast(err.message || 'Failed to award all lines.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Award Line Item handler
  const handleAwardLineSubmit = async (e) => {
    e.preventDefault()
    if (!activeAwardLine) return

    setSubmitting(true)
    try {
      const payload = {
        rfq_line_item_id: activeAwardLine.rfq_line_item_id,
        supplier_quotation_line_id: activeAwardLine.supplier_quotation_line_id,
        award_notes: awardLineNotes || '',
      }
      const res = await comparativeStatementApi.awardLine(id, payload)
      showToast(res?.message || 'Line item awarded successfully.', 'success')
      awardLineModal.hide()
      setActiveAwardLine(null)
      setAwardLineNotes('')
      fetchDetails(false)
    } catch (err) {
      showToast(err.message || 'Failed to award line item.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const getStatusBadge = (statusValue) => {
    const text = record?.status_display || statusValue || '—'
    let bgVariant = 'secondary'

    if (statusValue === 'SUBMITTED' || statusValue === 'APPROVED') bgVariant = 'success'
    else if (statusValue === 'CANCELLED') bgVariant = 'danger'
    else if (statusValue === 'PENDING') bgVariant = 'warning'
    else if (statusValue === 'VIEWED') bgVariant = 'info'
    else if (statusValue === 'DRAFT') bgVariant = 'secondary'

    return (
      <Badge bg={bgVariant} className="fw-semibold">
        {text}
      </Badge>
    )
  }

  const renderCurrentAward = (award) => {
    if (!award) return null
    if (typeof award === 'string') return award
    if (typeof award === 'object') {
      return (
        award.supplier_name ||
        award.quotation_no ||
        award.supplier_quotation_no ||
        JSON.stringify(award)
      )
    }
    return String(award)
  }

  const renderPriceInfo = (row, quotationId, quotation) => {
    const priceInfo = row.supplier_prices?.[quotationId]
    if (!priceInfo) return <span className="text-muted">—</span>

    let unit = '0'
    let total = '0'
    let quoteLineId = null

    if (typeof priceInfo === 'object') {
      unit = priceInfo.unit_price || priceInfo.rate || priceInfo.price || '0'
      total = priceInfo.total_price || priceInfo.total || '0'
      quoteLineId = priceInfo.supplier_quotation_line_id || priceInfo.id || priceInfo.quotation_line_id
    } else {
      unit = priceInfo
      total = String(Number(priceInfo) * Number(row.quantity || 0))
    }

    const formattedUnit = Number(unit).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 3,
    })
    const formattedTotal = Number(total).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 3,
    })

    const isAwardedToThis =
      row.current_award &&
      (String(row.current_award.supplier_quotation_id) === String(quotationId) ||
        String(row.current_award.supplier_id) === String(quotation.supplier_id))

    return (
      <div className="d-flex flex-column align-items-start gap-1 p-1">
        <span className="fw-semibold text-dark fs-13">Unit: {formattedUnit}</span>
        <small className="text-muted">Total: {formattedTotal}</small>
        {record?.comparison_status === 'DRAFT' && can.update && (
          <Button
            variant={isAwardedToThis ? 'success' : 'outline-primary'}
            size="xs"
            className="mt-1 py-0 px-2 fw-medium fs-10 d-inline-flex align-items-center gap-1"
            onClick={() => {
              setActiveAwardLine({
                rfq_line_item_id: row.rfq_line_item_id,
                supplier_quotation_line_id: quoteLineId,
                item_name: row.item_name,
                supplier_name: quotation.supplier_name,
                quotation_no: quotation.quotation_no,
              })
              setAwardLineNotes('')
              awardLineModal.show()
            }}
          >
            <IconifyIcon icon="solar:check-circle-broken" className="fs-12" />
            {isAwardedToThis ? 'Awarded' : 'Award Line'}
          </Button>
        )}
      </div>
    )
  }

  // Options for Award All Supplier Dropdown
  const awardAllOptions = useMemo(() => {
    if (!record?.compared_quotations_info) return []
    return record.compared_quotations_info.map((q) => ({
      value: String(q.id),
      label: `${q.supplier_name} (${q.quotation_no})`,
    }))
  }, [record])

  if (permissionsLoading || loading) {
    return (
      <LoadingComponent
        subName="Procurement Management"
        title="Comparative Statement Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading Details...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="comparative-statement" requiredAction="view">
      <>
        {/* Title area */}
        <PageTitle subName="Procurement" title="Comparative Statement Details" />

        {/* Toolbar Header Row */}
        <Row className="mb-3">
          <Col xl={12}>
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
              <div className="d-flex align-items-center gap-3 flex-nowrap">
                <BackButton
                  onClick={() => {
                    router.push(
                      `/procurement-management/comparative-statement?company_id=${companyId}`
                    )
                  }}
                />
                <div>
                  <h5 className="mb-0 font-monospace">{record?.comparison_no || 'CS'}</h5>
                  <div className="mt-1">{getStatusBadge(record?.comparison_status)}</div>
                </div>
              </div>

              <div className="d-flex flex-nowrap align-items-center justify-content-end gap-2">
                {record?.can_submit && can.submit && (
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
                {record?.can_re_draft && can.reDraft && (
                  <Button
                    variant="warning"
                    size="sm"
                    className="d-inline-flex align-items-center text-nowrap"
                    onClick={reDraftModal.show}
                  >
                    <IconifyIcon icon="solar:restart-broken" className="me-1" />
                    Re-Draft
                  </Button>
                )}
                {record?.can_re_submit && can.resubmit && (
                  <Button
                    variant="success"
                    size="sm"
                    className="d-inline-flex align-items-center text-nowrap"
                    onClick={resubmitModal.show}
                  >
                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                    Resubmit
                  </Button>
                )}
                {can.auditView && (
                  <>
                    <Button
                      variant="secondary"
                      size="sm"
                      className="d-inline-flex align-items-center text-nowrap"
                      onClick={historyModal.show}
                    >
                      <IconifyIcon icon="solar:history-broken" className="me-1" />
                      Model History
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      className="d-inline-flex align-items-center text-nowrap"
                      onClick={recordHistory.show}
                    >
                      <IconifyIcon icon="solar:history-broken" className="me-1" />
                      History
                    </Button>
                  </>
                )}
              </div>
            </div>
          </Col>
        </Row>

        {record && (
          <Row className="gy-4">
            {/* Left Column: Overview Details */}
            <Col lg={7} md={12}>
              <Card className="border shadow-none h-100">
                <CardBody className="p-4">
                  <h5 className="card-title text-dark mb-4 fw-semibold d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:info-circle-broken" className="text-primary fs-20" />
                    CS Overview
                  </h5>

                  <Row className="gy-3">
                    <Col sm={6}>
                      <span className="text-muted d-block small">CS Number</span>
                      <span className="fw-semibold font-monospace text-dark fs-14">
                        {record.comparison_no || '—'}
                      </span>
                    </Col>

                    <Col sm={6}>
                      <span className="text-muted d-block small">RFQ Number</span>
                      <span className="fw-semibold font-monospace text-dark fs-14">
                        {record.rfq_no || '—'}
                      </span>
                    </Col>

                    <Col sm={4}>
                      <span className="text-muted d-block small">Compared Quotations</span>
                      <span className="text-dark fw-semibold">{record.compared_quotations_count ?? 0}</span>
                    </Col>

                    <Col sm={4}>
                      <span className="text-muted d-block small">Awards Count</span>
                      <span className="text-dark fw-semibold">{record.awards_count ?? 0}</span>
                    </Col>

                    <Col sm={4}>
                      <span className="text-muted d-block small">Unawarded Count</span>
                      <span className="text-dark fw-semibold">{record.unawarded_count ?? 0}</span>
                    </Col>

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

                    {record.last_updated_at && (
                      <Col sm={6}>
                        <span className="text-muted d-block small">Last Updated At</span>
                        <span className="text-dark fw-medium">
                          {new Date(record.last_updated_at).toLocaleString('en-GB')}
                        </span>
                      </Col>
                    )}

                    {record.rejection_reason && (
                      <Col xs={12}>
                        <span className="text-muted d-block small text-danger fw-semibold">
                          Rejection Reason
                        </span>
                        <span className="text-danger fw-medium">{record.rejection_reason}</span>
                      </Col>
                    )}

                    <Col xs={12}>
                      <span className="text-muted d-block small">Recommendation Notes</span>
                      <span className="text-dark fw-medium" style={{ whiteSpace: 'pre-wrap' }}>
                        {record.recommendation_notes || '—'}
                      </span>
                    </Col>
                  </Row>
                </CardBody>
              </Card>
            </Col>

            {/* Right Column: Quotations Summary & Bulk Award */}
            <Col lg={5} md={12}>
              <Card className="border shadow-none h-100">
                <CardBody className="p-4 d-flex flex-column justify-content-between">
                  <div>
                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <h5 className="card-title text-dark mb-0 fw-semibold d-flex align-items-center gap-2">
                        <IconifyIcon icon="solar:users-group-two-rounded-broken" className="text-primary fs-20" />
                        Compared Quotations Summary
                      </h5>
                    </div>

                    <div className="table-responsive">
                      <Table hover bordered size="sm" className="mb-0">
                        <thead className="bg-light">
                          <tr>
                            <th className="fs-12">Supplier</th>
                            <th className="fs-12">Quotation No</th>
                            <th className="fs-12 text-end">Grand Total</th>
                          </tr>
                        </thead>
                        <tbody>
                          {record.compared_quotations_info?.length > 0 ? (
                            record.compared_quotations_info.map((q) => (
                              <tr key={q.id}>
                                <td className="fs-12 fw-medium text-dark">{q.supplier_name}</td>
                                <td className="fs-12 font-monospace text-muted">{q.quotation_no}</td>
                                <td className="fs-12 fw-semibold text-dark text-end">
                                  {Number(q.grand_total).toLocaleString('en-US', {
                                    minimumFractionDigits: 2,
                                  })}
                                </td>
                              </tr>
                            ))
                          ) : (
                            <tr>
                              <td colSpan={3} className="text-center py-3 text-muted">
                                No quotations compared.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </Table>
                    </div>
                  </div>

                  {record?.comparison_status === 'DRAFT' && can.update && (
                    <div className="mt-3 pt-3 border-top d-flex justify-content-end">
                      <Button
                        variant="primary"
                        size="sm"
                        className="d-inline-flex align-items-center gap-1"
                        onClick={awardAllModal.show}
                        disabled={!record.compared_quotations_info?.length}
                      >
                        <IconifyIcon icon="solar:cup-first-broken" className="fs-16" />
                        Award All Items to Supplier
                      </Button>
                    </div>
                  )}
                </CardBody>
              </Card>
            </Col>

            {/* Bottom Row: The Comparison Grid */}
            <Col xs={12}>
              <Card className="border shadow-none">
                <CardBody className="p-4">
                  <h5 className="card-title text-dark mb-4 fw-semibold d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:list-arrow-down-broken" className="text-primary fs-20" />
                    Comparison Grid
                  </h5>

                  <div className="table-responsive">
                    <Table bordered hover className="align-middle mb-0">
                      <thead className="bg-light-subtle">
                        <tr>
                          <th style={{ width: '60px' }} className="text-center">
                            L.No
                          </th>
                          <th style={{ minWidth: '180px' }}>Item Name</th>
                          <th style={{ width: '100px' }} className="text-end">
                            Quantity
                          </th>
                          {record.compared_quotations_info?.map((q) => (
                            <th key={q.id} style={{ minWidth: '200px' }}>
                              <div className="d-flex flex-column">
                                <span className="text-dark fw-semibold fs-12">{q.supplier_name}</span>
                                <small className="text-muted font-monospace fs-10">{q.quotation_no}</small>
                              </div>
                            </th>
                          ))}
                          <th style={{ minWidth: '150px' }}>Current Award</th>
                        </tr>
                      </thead>
                      <tbody>
                        {record.comparison_grid?.length > 0 ? (
                          record.comparison_grid.map((row) => (
                            <tr key={row.rfq_line_item_id}>
                              <td className="text-center fw-semibold text-muted">{row.line_no}</td>
                              <td>
                                <span className="fw-medium text-dark">{row.item_name}</span>
                              </td>
                              <td className="text-end fw-semibold text-dark">
                                {Number(row.quantity).toLocaleString('en-US', {
                                  minimumFractionDigits: 0,
                                  maximumFractionDigits: 3,
                                })}
                              </td>
                              {record.compared_quotations_info?.map((q) => (
                                <td key={q.id}>{renderPriceInfo(row, q.id, q)}</td>
                              ))}
                              <td>
                                {row.current_award ? (
                                  <Badge bg="success-subtle" className="text-success border border-success-subtle py-1.5 px-2 fs-12 text-wrap">
                                    <IconifyIcon icon="solar:cup-first-broken" className="me-1 align-middle" />
                                    <span className="align-middle">
                                      {renderCurrentAward(row.current_award)}
                                    </span>
                                  </Badge>
                                ) : (
                                  <Badge bg="warning-subtle" className="text-warning border border-warning-subtle py-1.5 px-2 fs-12">
                                    Unawarded
                                  </Badge>
                                )}
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td
                              colSpan={4 + (record.compared_quotations_info?.length || 0)}
                              className="text-center py-4 text-muted"
                            >
                              No comparison items found.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </Table>
                  </div>
                </CardBody>
              </Card>
            </Col>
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
          message="Are you sure you want to submit this Comparative Statement? This lifecycle change cannot be reverted directly by the submitter."
          submitting={actionLoading}
        />

        {/* Re-Draft Confirm Modal */}
        <ActionConfirmModal
          show={reDraftModal.open}
          onHide={reDraftModal.hide}
          onConfirm={handleReDraftConfirm}
          actionName="Re-Draft"
          variant="warning"
          icon="solar:restart-broken"
          message="Are you sure you want to revert this Comparative Statement back to Draft? Any currently locked actions will be editable."
          submitting={actionLoading}
        />

        {/* Resubmit Confirm Modal */}
        <ActionConfirmModal
          show={resubmitModal.open}
          onHide={resubmitModal.hide}
          onConfirm={handleResubmitConfirm}
          actionName="Resubmit"
          variant="success"
          icon="solar:check-circle-broken"
          message="Are you sure you want to resubmit this Comparative Statement?"
          submitting={actionLoading}
        />

        {/* Model History Modal */}
        <HistoryViewModal
          show={historyModal.open}
          fetchData={() =>
            comparativeStatementApi.getModelHistory
              ? comparativeStatementApi.getModelHistory()
              : Promise.resolve([])
          }
          onHide={historyModal.hide}
          modelName="Comparative Statement Model History"
        />

        {/* Record History Modal */}
        <RecordHistoryModal
          show={recordHistory.open}
          fetchData={() =>
            comparativeStatementApi.getHistory
              ? comparativeStatementApi.getHistory(id)
              : Promise.resolve([])
          }
          onHide={recordHistory.hide}
          modelName="Comparative Statement"
        />

        {/* Award All Lines to Supplier Modal */}
        <Modal show={awardAllModal.open} onHide={awardAllModal.hide} centered backdrop="static">
          <Modal.Header closeButton>
            <Modal.Title className="fs-16 fw-semibold text-primary d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:cup-first-broken" />
              Award All Items to Supplier
            </Modal.Title>
          </Modal.Header>
          <Form onSubmit={handleAwardAllSubmit}>
            <Modal.Body>
              <Row className="g-3">
                <Col md={12}>
                  <UniversalSearchableDropdown
                    options={awardAllOptions}
                    value={awardAllSupplierId}
                    onChange={(e) => setAwardAllSupplierId(e.target.value)}
                    label="Select Supplier Quotation"
                    placeholder="Select Supplier Quotation..."
                    showIcon={false}
                    required
                  />
                </Col>

                <Col md={12}>
                  <Form.Group>
                    <Form.Label className="fw-semibold">Award Notes</Form.Label>
                    <Form.Control
                      as="textarea"
                      rows={3}
                      placeholder="Enter award reasons/notes..."
                      value={awardAllNotes}
                      onChange={(e) => setAwardAllNotes(e.target.value)}
                    />
                  </Form.Group>
                </Col>
              </Row>
            </Modal.Body>
            <Modal.Footer>
              <Button variant="outline-secondary" size="sm" onClick={awardAllModal.hide} disabled={submitting}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" type="submit" disabled={submitting || !awardAllSupplierId}>
                {submitting ? <Spinner size="sm" className="me-1" /> : null}
                Award All Items
              </Button>
            </Modal.Footer>
          </Form>
        </Modal>

        {/* Award Line Item Modal */}
        <Modal show={awardLineModal.open} onHide={awardLineModal.hide} centered backdrop="static">
          <Modal.Header closeButton>
            <Modal.Title className="fs-16 fw-semibold text-primary d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:cup-first-broken" />
              Award Line Item
            </Modal.Title>
          </Modal.Header>
          <Form onSubmit={handleAwardLineSubmit}>
            <Modal.Body>
              {activeAwardLine && (
                <Row className="g-3">
                  <Col md={12}>
                    <span className="text-muted d-block small">Line Item Name</span>
                    <span className="text-dark fw-semibold fs-14">{activeAwardLine.item_name}</span>
                  </Col>

                  <Col md={12}>
                    <span className="text-muted d-block small">Award To Supplier</span>
                    <span className="text-dark fw-semibold fs-14">
                      {activeAwardLine.supplier_name}
                    </span>
                    <small className="text-muted d-block font-monospace fs-11 mt-0.5">
                      Quote: {activeAwardLine.quotation_no}
                    </small>
                  </Col>

                  <Col md={12}>
                    <Form.Group>
                      <Form.Label className="fw-semibold">Award Notes</Form.Label>
                      <Form.Control
                        as="textarea"
                        rows={3}
                        placeholder="Enter award notes..."
                        value={awardLineNotes}
                        onChange={(e) => setAwardLineNotes(e.target.value)}
                      />
                    </Form.Group>
                  </Col>
                </Row>
              )}
            </Modal.Body>
            <Modal.Footer>
              <Button variant="outline-secondary" size="sm" onClick={awardLineModal.hide} disabled={submitting}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" type="submit" disabled={submitting}>
                {submitting ? <Spinner size="sm" className="me-1" /> : null}
                Award Line
              </Button>
            </Modal.Footer>
          </Form>
        </Modal>
      </>
    </PageAccessGuard>
  )
}

export default ComparativeStatementDetailsPage
