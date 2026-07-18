'use client'

import { useCallback, useEffect, useState } from 'react'
import { Card, CardBody, Col, Row, Spinner, Table } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import StatusBadge from '@/components/planning/StatusBadge'
import ApprovalSummary from '@/components/planning/ApprovalSummary'
import GLPreviewPanel from '@/components/planning/GLPreviewPanel'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import { formatAmount } from '@/utils/numberFormatter'
import { wipApi } from '../../../utils/wipApi'
import CreateReliefModal from './modals/CreateReliefModal'

const n = (v) => Number(v) || 0

const ReliefTab = ({ project, projectOptions, companyId, can }) => {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [acting, setActing] = useState(false)
  const [selectedId, setSelectedId] = useState(null)
  const [detail, setDetail] = useState(null)
  const [refreshKey, setRefreshKey] = useState(0)
  const createModal = useModal()

  const load = useCallback(async (keepId) => {
    setLoading(true)
    try {
      const d = await wipApi.reliefs({ project_code: project })
      const list = d?.results || []
      setRows(list)
      setSelectedId(keepId || (list[0]?.id ?? null))
    } catch (err) {
      showToast(err.message, 'danger')
    } finally {
      setLoading(false)
    }
  }, [project])

  const loadDetail = useCallback(async (id) => {
    if (!id) {
      setDetail(null)
      return
    }
    try {
      const d = await wipApi.getRelief(id)
      setDetail(d?.data || d)
    } catch (err) {
      showToast(err.message, 'danger')
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    loadDetail(selectedId)
  }, [selectedId, loadDetail])

  const act = async (fn, msg) => {
    setActing(true)
    try {
      await fn()
      showToast(msg, 'success')
      await load(selectedId)
      await loadDetail(selectedId)
      setRefreshKey((k) => k + 1)
    } catch (err) {
      showToast(err.message || 'Action failed.', 'danger')
    } finally {
      setActing(false)
    }
  }

  return (
    <Row>
      <Col lg={4}>
        <div className="d-flex align-items-center justify-content-between mb-2">
          <h6 className="mb-0 fw-semibold">Relief Documents</h6>
          {can.create && (
            <AppButton
              variant="primary"
              size="sm"
              icon="solar:add-circle-broken"
              onClick={createModal.show}
            >
              New
            </AppButton>
          )}
        </div>
        {loading ? (
          <div className="text-center py-4 text-muted">
            <Spinner animation="border" size="sm" />
          </div>
        ) : rows.length === 0 ? (
          <InfoAlert variant="info" className="mb-0">
            No relief documents yet.
          </InfoAlert>
        ) : (
          <div
            className="d-flex flex-column gap-1"
            style={{
              maxHeight: 520,
              overflow: 'auto',
            }}
          >
            {rows.map((r) => (
              <Card
                key={r.id}
                className={`border ${selectedId === r.id ? 'border-primary' : ''}`}
                role="button"
                onClick={() => setSelectedId(r.id)}
              >
                <CardBody className="p-2 px-3">
                  <div className="d-flex justify-content-between align-items-center">
                    <span className="fw-semibold fs-13">{r.relief_no}</span>
                    <StatusBadge value={r.status} status_display={r.status_display} />
                  </div>
                  <div className="small">
                    {r.project_code} · {formatAmount(r.total_amount_base || 0)}
                  </div>
                </CardBody>
              </Card>
            ))}
          </div>
        )}
      </Col>
      <Col lg={8}>
        {!detail ? (
          <InfoAlert variant="info" className="mb-0">
            Select a relief document.
          </InfoAlert>
        ) : (
          <>
            <Card className="border mb-3">
              <CardBody>
                <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
                  <div>
                    <div className="d-flex align-items-center gap-2">
                      <h6 className="mb-0 fw-semibold">{detail.relief_no}</h6>
                      <StatusBadge value={detail.status} status_display={detail.status_display} />
                    </div>
                    <div className="text-muted small">
                      {detail.project_code} · {detail.trigger_display || detail.trigger} ·{' '}
                      {detail.relief_date ? formatDate(detail.relief_date) : '—'}
                    </div>
                  </div>
                  <div className="d-flex gap-1">
                    {detail.status === 'draft' && can.create && (
                      <AppButton
                        variant="soft-warning"
                        size="sm"
                        icon="solar:plain-broken"
                        loading={acting}
                        onClick={() =>
                          act(() => wipApi.submitRelief(detail.id), 'Submitted for approval.')
                        }
                      >
                        Submit
                      </AppButton>
                    )}
                    {detail.status === 'approved' && can.post && (
                      <AppButton
                        variant="soft-warning"
                        size="sm"
                        icon="solar:undo-left-broken"
                        loading={acting}
                        onClick={() =>
                          act(() => wipApi.reverseRelief(detail.id), 'Relief reversed (mirror entry).')
                        }
                      >
                        Reverse
                      </AppButton>
                    )}
                    {detail.status === 'draft' && can.delete && (
                      <AppButton
                        variant="soft-danger"
                        size="sm"
                        icon="solar:trash-bin-trash-broken"
                        loading={acting}
                        onClick={() =>
                          act(async () => {
                            await wipApi.removeRelief(detail.id)
                            setSelectedId(null)
                          }, 'Relief deleted.')
                        }
                      >
                        Delete
                      </AppButton>
                    )}
                  </div>
                </div>
                <div className="fw-bold fs-18 text-primary-emphasis mb-1">
                  {formatAmount(detail.total_amount_base || 0)}
                </div>
                {detail.narration && <div className="small text-muted">{detail.narration}</div>}
                {detail.journal_doc_no && (
                  <div className="small text-muted mt-1">
                    Journal: <span className="fw-medium">{detail.journal_doc_no}</span>
                  </div>
                )}
                <div className="mt-2">
                  <ApprovalSummary
                    modelName="WIPReliefDocument"
                    objectId={detail.id}
                    status={detail.status}
                    refreshKey={refreshKey}
                  />
                </div>
              </CardBody>
            </Card>
            {detail.status === 'draft' && (
              <GLPreviewPanel
                lines={[
                  {
                    account: 'COGS',
                    debit: n(detail.total_amount_base),
                    description: 'Cost of goods sold',
                  },
                  {
                    account: 'WIP (Work in Progress)',
                    credit: n(detail.total_amount_base),
                  },
                ]}
                title="GL Preview — on approval"
                note="Posts Dr COGS / Cr WIP when the signatory approves."
              />
            )}
            {(detail.lines || []).length > 0 && (
              <Card className="border">
                <CardBody>
                  <h6 className="fw-semibold mb-2">Relief Lines</h6>
                  <Table responsive bordered hover className="align-middle mb-0">
                    <thead className="bg-light-subtle">
                      <tr className="text-muted" style={{ fontSize: '0.76rem' }}>
                        <th>Cost Center</th>
                        <th>Category</th>
                        <th>Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {detail.lines.map((l) => (
                        <tr key={l.id}>
                          <td className="small">{l.cost_center_name || '—'}</td>
                          <td className="small">{l.item_category_name || '—'}</td>
                          <td>{formatAmount(l.amount_base || 0)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </CardBody>
              </Card>
            )}
          </>
        )}
      </Col>
      <CreateReliefModal
        show={createModal.open}
        onHide={createModal.hide}
        project={project}
        projectOptions={projectOptions}
        companyId={companyId}
        onSaved={(id) => load(id)}
      />
    </Row>
  )
}

export default ReliefTab
