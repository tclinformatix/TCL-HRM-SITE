import React, { useState, useEffect, useCallback } from 'react'
import { Modal, Row, Col, Card, CardBody, Badge, Button, Spinner, Table } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import StatusBadge from '@/components/planning/StatusBadge'
import ApprovalSummary from '@/components/planning/ApprovalSummary'
import { contractApi, contractMilestoneApi } from '../../../utils/constructionApi'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import { formatAmount } from '@/utils/numberFormatter'
import { useModal } from '@/hooks/useModalView'
import MilestoneModal from './MilestoneModal'

const Info = ({ label, children }) => (
  <Col md={4} className="mb-2">
    <div className="text-muted text-uppercase fw-semibold" style={{ fontSize: '0.62rem' }}>{label}</div>
    <div>{children ?? '—'}</div>
  </Col>
)

const ContractDetailModal = ({ show, onHide, contractId, can, staticUtils, onSaved }) => {
  const [detail, setDetail] = useState(null)
  const [loading, setLoading] = useState(false)
  const [acting, setActing] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)
  const msModal = useModal()

  const loadDetail = useCallback(async () => {
    if (!contractId) return
    setLoading(true)
    try {
      const d = await contractApi.get(contractId)
      setDetail(d?.data || d)
    } catch (err) {
      showToast(err.message || 'Failed to load contract.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [contractId])

  useEffect(() => {
    if (show && contractId) {
      loadDetail()
    }
  }, [show, contractId, loadDetail, refreshKey])

  const act = async (fn, msg) => {
    setActing(true)
    try {
      await fn()
      showToast(msg, 'success')
      loadDetail()
      setRefreshKey((k) => k + 1)
      if (onSaved) onSaved()
    } catch (err) {
      showToast(err.message || 'Action failed.', 'danger')
    } finally {
      setActing(false)
    }
  }

  const isDraft = detail?.status === 'draft'

  return (
    <Modal show={show} onHide={onHide} centered size="lg" backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">Contract Details</Modal.Title>
      </Modal.Header>
      <Modal.Body style={{ maxHeight: '75vh', overflowY: 'auto' }}>
        {loading ? (
          <div className="text-center py-5"><Spinner animation="border" size="sm" /></div>
        ) : !detail ? (
          <InfoAlert variant="info" className="mb-0">Failed to load contract details.</InfoAlert>
        ) : (
          <>
            <Card className="border mb-3">
              <CardBody>
                <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
                  <div>
                    <div className="d-flex align-items-center gap-2">
                      <h6 className="mb-0 fw-semibold">{detail.contract_no} · {detail.title}</h6>
                      <StatusBadge value={detail.status} status_display={staticUtils.status[detail.status] || detail.status_display} />
                    </div>
                    <div className="text-muted small">
                      {detail.client_name} {detail.project_code && <>· {detail.project_code}</>}
                    </div>
                  </div>
                  <div className="d-flex gap-1">
                    {isDraft && can.create && (
                      <AppButton variant="soft-warning" size="sm" icon="solar:plain-broken" loading={acting} onClick={() => act(() => contractApi.submit(detail.id), 'Submitted for approval.')}>
                        Submit
                      </AppButton>
                    )}
                    {isDraft && can.delete && (
                      <AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" loading={acting} onClick={() => act(async () => { await contractApi.remove(detail.id); onHide(); }, 'Contract deleted.')}>
                        Delete
                      </AppButton>
                    )}
                  </div>
                </div>
                <Row className="g-3">
                  <Info label="Type">{staticUtils.contract_typer_choice[detail.contract_type] || detail.contract_type_display || detail.contract_type}</Info>
                  <Info label="Contract Value">{formatAmount(detail.contract_value || 0)} {detail.currency_code}</Info>
                  <Info label="Original Value">{detail.original_value != null ? formatAmount(detail.original_value) : '—'}</Info>
                  <Info label="Retention %">{detail.retention_pct ?? '—'}{detail.retention_cap_pct != null && ` (cap ${detail.retention_cap_pct}%)`}</Info>
                  <Info label="Advance %">{detail.mobilization_advance_pct ?? '—'}{detail.advance_recovery_pct != null && ` (rec ${detail.advance_recovery_pct}%)`}</Info>
                  <Info label="Escalation">{detail.has_escalation ? <Badge bg="info">Yes</Badge> : 'No'}</Info>
                  <Info label="Window">{detail.start_date ? `${formatDate(detail.start_date)} → ${detail.completion_date ? formatDate(detail.completion_date) : '—'}` : '—'}</Info>
                  <Info label="DLP (days)">{detail.defect_liability_days ?? '—'}</Info>
                  <Info label="Approved">{detail.approved_at ? formatDate(detail.approved_at) : '—'}</Info>
                </Row>
                <div className="mt-2">
                  <ApprovalSummary modelName="Contract" objectId={detail.id} status={detail.status} refreshKey={refreshKey} />
                </div>
              </CardBody>
            </Card>

            <Card className="border">
              <CardBody>
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <h6 className="mb-0 fw-semibold d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:flag-broken" className="text-primary" />Contract Milestones
                  </h6>
                  {can.update && <AppButton variant="soft-primary" size="sm" icon="solar:add-circle-broken" onClick={msModal.show}>Add</AppButton>}
                </div>
                {(detail.milestones || []).length === 0 ? (
                  <span className="text-muted small">No milestones.</span>
                ) : (
                  <Table responsive bordered hover className="align-middle mb-0">
                    <thead className="bg-light-subtle">
                      <tr className="text-muted" style={{ fontSize: '0.76rem' }}>
                        <th>Name</th>
                        <th>Value</th>
                        <th>Trigger</th>
                        <th>Target %</th>
                        <th>Target Date</th>
                        <th>Status</th>
                        {can.update && <th />}
                      </tr>
                    </thead>
                    <tbody>
                      {detail.milestones.map((m) => (
                        <tr key={m.id}>
                          <td className="fw-medium">{m.name}{m.milestone && ` · ${detail.project_code}`}</td>
                          <td>{formatAmount(m.milestone_value || 0)}</td>
                          <td className="text-capitalize small">{m.trigger_display || m.trigger}</td>
                          <td>{m.target_pct != null ? `${m.target_pct}%` : '—'}</td>
                          <td className="small">{m.target_date ? formatDate(m.target_date) : '—'}</td>
                          <td><StatusBadge value={m.status} status_display={m.status_display} /></td>
                          {can.update && (
                            <td className="text-end">
                              <AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" onClick={() => act(() => contractMilestoneApi.remove(m.id), 'Milestone removed.')} />
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                )}
              </CardBody>
            </Card>
          </>
        )}
      </Modal.Body>
      <Modal.Footer className="bg-light py-2">
        <Button variant="light" onClick={onHide}>Close</Button>
      </Modal.Footer>
      <MilestoneModal show={msModal.open} onHide={msModal.hide} contractId={detail?.id} onSaved={loadDetail} />
    </Modal>
  )
}

export default ContractDetailModal
