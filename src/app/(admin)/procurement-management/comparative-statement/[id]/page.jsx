'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { Card, CardBody, Col, Row, Spinner, Form, Modal } from 'react-bootstrap'
import Button from '@/components/AppButton'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageTitle from '@/components/PageTitle'
import PageAccessGuard from '@/components/PageAccessGuard'
import LoadingComponent from '@/components/LoadingComponent'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import ComparisonGridTable from '../components/ComparisonGridTable'
import { useModal } from '@/hooks/useModalView'
import { usePagePermissions } from '@/hooks/usePermissions'
import { showToast } from '@/utils/toast'
import { comparativeStatementApi } from '../utils/comparativeStatementApi'
import SignatoryCard from '@/components/signatory/SignatoryCard'
import ComparativeStatementInfoHeader from '../components/ComparativeStatementInfoHeader'

const ComparativeStatementDetailsPage = () => {
  const { id } = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const companyId = searchParams.get('company_id') || ''

  const { loading: permissionsLoading, hasPermission } = usePagePermissions('comparative-statement', [
    'view',
    'create',
    'update',
    'audit-view',
    'audit-view-model',
    'submit',
    'resubmit',
    're-draft',
    'export',
  ])

  const can = useMemo(
    () => ({
      view: hasPermission('view'),
      update: hasPermission('update'),
      auditView: hasPermission('audit-view'),
      auditViewModel: hasPermission('audit-view-model'),
      submit: hasPermission('submit'),
      resubmit: hasPermission('resubmit'),
      reDraft: hasPermission('re-draft'),
      export: hasPermission('export'),
    }),
    [hasPermission],
  )

  // State Management
  const [record, setRecord] = useState(null)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [exportingPdf, setExportingPdf] = useState(false)
  const [showSummary, setShowSummary] = useState(false)

  // Modals state
  const recordHistory = useModal()
  const submitModal = useModal()
  const reDraftModal = useModal()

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
    [id],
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

  // Export Comparative Statement to PDF handler
  const handleExportPdf = useCallback(async () => {
    setExportingPdf(true)
    try {
      const blob = await comparativeStatementApi.exportPdf(id)
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `Comparative_Statement_${record?.comparison_no || id}.pdf`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
      showToast('Comparative Statement exported to PDF successfully.', 'success')
    } catch (err) {
      showToast(err.message || 'Failed to export Comparative Statement to PDF.', 'danger')
    } finally {
      setExportingPdf(false)
    }
  }, [id, record])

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

        {record && (
          <>
            <ComparativeStatementInfoHeader
              record={record}
              can={can}
              onBack={() => {
                router.push(`/procurement-management/comparative-statement?company_id=${companyId}`)
              }}
              onSubmit={submitModal.show}
              onReDraft={reDraftModal.show}
              onHistory={recordHistory.show}
              onExportPdf={handleExportPdf}
              exportingPdf={exportingPdf}
            />

            <Row className="gy-3">
              {/* Separate Row: Compared Quotations Stat Cards */}
              {record.compared_quotations_info?.length > 0 && (
                <Col xs={12} className="mt-3">
                  <div className={`d-flex justify-content-between align-items-center ${showSummary ? 'mb-3' : 'mb-2'}`}>
                    {showSummary ? (
                      <h5 className="card-title text-dark mb-0 fw-semibold d-flex align-items-center gap-2">
                        <IconifyIcon icon="solar:users-group-two-rounded-broken" className="text-primary fs-20" />
                        Compared Quotations Summary
                      </h5>
                    ) : (
                      <span />
                    )}
                    <button
                      type="button"
                      onClick={() => setShowSummary(!showSummary)}
                      className="btn btn-link text-decoration-none text-muted p-0 d-flex align-items-center gap-1 hover-primary transition-all fs-13 shadow-none border-0"
                      aria-expanded={showSummary}>
                      <IconifyIcon icon={showSummary ? 'solar:eye-closed-broken' : 'solar:eye-broken'} className="fs-16" />
                      {showSummary ? 'Hide Summary' : 'Show Summary'}
                    </button>
                  </div>
                  {showSummary && (
                    <Row className="g-3">
                      {record.compared_quotations_info.map((q, idx) => {
                        const colSize = record.compared_quotations_info.length === 1 ? 12 : record.compared_quotations_info.length === 2 ? 6 : 4
                        const colors = ['primary', 'success', 'info', 'purple']
                        const variant = colors[idx % colors.length]
                        return (
                          <Col key={q.id} xs={12} sm={6} lg={colSize}>
                            <Card
                              className="shadow-sm h-100 bg-white rounded-3"
                              style={{ border: '1px solid var(--bs-border-color)', borderLeft: `4px solid var(--bs-${variant})` }}>
                              <CardBody className="p-3 d-flex justify-content-between align-items-center">
                                <div className="flex-grow-1 min-w-0 me-2">
                                  <span className="text-muted fs-11 text-uppercase fw-semibold d-block text-truncate mb-1" title={q.supplier_name}>
                                    {q.supplier_name}
                                  </span>
                                  <h3 className="fw-bold text-dark mb-1 fs-22">
                                    {Number(q.grand_total).toLocaleString('en-US', {
                                      minimumFractionDigits: 2,
                                      maximumFractionDigits: 2,
                                    })}
                                  </h3>

                                </div>
                                <div
                                  className={`avatar-md bg-${variant}-subtle text-${variant} rounded-3 d-flex align-items-center justify-content-center`}
                                  style={{ width: '42px', height: '42px', minWidth: '42px' }}>
                                  <IconifyIcon icon="solar:bill-list-bold-duotone" className="fs-22" />
                                </div>
                              </CardBody>
                            </Card>
                          </Col>
                        )
                      })}
                    </Row>
                  )}
                </Col>
              )}

              {/* Bottom Row: The Comparison Grid */}
              <Col xs={12} className="mt-3">
                <Card className="border shadow-none">
                  <CardBody className="p-3">
                    <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
                      <h5 className="card-title text-dark mb-0 fw-semibold d-flex align-items-center gap-2">
                        <IconifyIcon icon="solar:list-arrow-down-broken" className="text-primary fs-20" />
                        Comparison Grid
                      </h5>
                      <div className="d-flex align-items-center gap-3 flex-wrap">
                        {record?.comparison_status === 'DRAFT' && can.update && (
                          <Button
                            variant="primary"
                            size="sm"
                            className="d-inline-flex align-items-center gap-1 shadow-none"
                            onClick={awardAllModal.show}
                            disabled={!record.compared_quotations_info?.length}>
                            <IconifyIcon icon="solar:cup-first-broken" className="fs-16" />
                            Award All Items
                          </Button>
                        )}
                      </div>
                    </div>

                    <ComparisonGridTable
                      record={record}
                      can={can}
                      setActiveAwardLine={setActiveAwardLine}
                      setAwardLineNotes={setAwardLineNotes}
                      awardLineModal={awardLineModal}
                    />
                  </CardBody>
                </Card>
              </Col>

              {record.signatory_details && Object.keys(record.signatory_details).length > 0 && (
                <Col xs={12} className="mt-4">
                  <SignatoryCard
                    signatory_details={record.signatory_details ?? {}}
                    signatory_history={record.signatory_history ?? {}}
                    objectId={record.id}
                    modelName="comparativestatement"
                    status={record.comparison_status}
                    uiPermissions={{
                      ...can,
                      canApprove: true,
                      canReject: true,
                      canSubmit: true,
                    }}
                    onActionSuccess={() => fetchDetails(false)}
                  />
                </Col>
              )}
            </Row>
          </>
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

        {/* Record History Modal */}
        <RecordHistoryModal
          show={recordHistory.open}
          fetchData={() => (comparativeStatementApi.getHistory ? comparativeStatementApi.getHistory(id) : Promise.resolve([]))}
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
                    <span className="text-dark fw-semibold fs-14">{activeAwardLine.supplier_name}</span>
                    <small className="text-muted d-block font-monospace fs-11 mt-0.5">Quote: {activeAwardLine.quotation_no}</small>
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
