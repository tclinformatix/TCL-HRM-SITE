'use client'

import { useCallback, useEffect, useState } from 'react'
import { Card, CardBody, Col, Row, Spinner, Table } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import { formatAmount } from '@/utils/numberFormatter'
import StatusBadge from '@/components/planning/StatusBadge'
import ApprovalSummary from '@/components/planning/ApprovalSummary'
import GLPreviewPanel from '@/components/planning/GLPreviewPanel'
import { ipcApi } from '../../../utils/constructionApi'
import CreateIpcModal from './modals/CreateIpcModal'
import PostReceiptModal from './modals/PostReceiptModal'

const n = (v) => Number(v) || 0

const ipcGlLines = (ipc) => [
  {
 account: 'Accounts Receivable',
debit: n(ipc.net_certified_amount),
description: 'Net certified' 
},
  n(ipc.retention_amount) ? {
 account: 'Retention Receivable',
debit: n(ipc.retention_amount) 
} : null,
  n(ipc.advance_recovery_amount) ? {
 account: 'Advance Recovery',
debit: n(ipc.advance_recovery_amount) 
} : null,
  n(ipc.tax_amount) ? {
 account: 'Withholding Tax (AIT) Receivable',
debit: n(ipc.tax_amount) 
} : null,
  {
 account: 'Contract Revenue',
credit: n(ipc.gross_work_value) + n(ipc.escalation_amount),
description: 'Gross + escalation' 
},
  n(ipc.vat_amount) ? {
 account: 'VAT Output',
credit: n(ipc.vat_amount) 
} : null,
].filter(Boolean)

export const Amount = ({ label, value, sign, bold }) => (
  <Col md={3} xs={6} className="mb-2">
    <div className="text-muted text-uppercase fw-semibold" style={{ fontSize: '0.6rem' }}>{label}</div>
    <div className={bold ? 'fw-bold text-primary-emphasis' : ''}>{sign && value ? sign : ''}{value != null ? formatAmount(value) : '—'}</div>
  </Col>
)

const IpcTab = ({ companyId, can }) => {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [selectedId, setSelectedId] = useState(null)
  const [detail, setDetail] = useState(null)
  const [acting, setActing] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)
  const createModal = useModal()
  const receiptModal = useModal()

  const load = useCallback(async (keepId) => {
    setLoading(true)
    try {
      const d = await ipcApi.list({ company_id: companyId })
      const list = d?.results || []
      setRows(list)
      setSelectedId(keepId || (list[0]?.id ?? null))
    } catch (err) {
      showToast(err.message || 'Failed to load IPCs.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [companyId])

  const loadDetail = useCallback(async (id) => {
    if (!id) {
      setDetail(null)
      return
    }
    try {
      const d = await ipcApi.get(id)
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
          <h6 className="mb-0 fw-semibold">IPCs</h6>
          {can.create && (
            <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={createModal.show}>
              New IPC
            </AppButton>
          )}
        </div>
        {loading ? (
          <div className="text-center py-4 text-muted">
            <Spinner animation="border" size="sm" />
          </div>
        ) : rows.length === 0 ? (
          <InfoAlert variant="info" className="mb-0">No IPCs yet.</InfoAlert>
        ) : (
          <div className="d-flex flex-column gap-1" style={{
 maxHeight: 540,
overflow: 'auto' 
}}>
            {rows.map((r) => (
              <Card
                key={r.id}
                className={`border ${selectedId === r.id ? 'border-primary' : ''}`}
                role="button"
                onClick={() => setSelectedId(r.id)}
              >
                <CardBody className="p-2 px-3">
                  <div className="d-flex justify-content-between align-items-center">
                    <span className="fw-semibold fs-13">{r.ipc_no}</span>
                    <StatusBadge value={r.status} status_display={r.status_display} />
                  </div>
                  <div className="small">
                    {r.contract_no} · {formatAmount(r.net_certified_amount || 0)}
                  </div>
                </CardBody>
              </Card>
            ))}
          </div>
        )}
      </Col>
      <Col lg={8}>
        {!detail ? (
          <InfoAlert variant="info" className="mb-0">Select an IPC.</InfoAlert>
        ) : (
          <>
            <Card className="border mb-3">
              <CardBody>
                <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
                  <div>
                    <div className="d-flex align-items-center gap-2">
                      <h6 className="mb-0 fw-semibold">{detail.ipc_no}</h6>
                      <StatusBadge value={detail.status} status_display={detail.status_display} />
                    </div>
                    <div className="text-muted small">
                      {detail.contract_no} · {detail.period_from ? `${formatDate(detail.period_from)} → ${detail.period_to ? formatDate(detail.period_to) : '—'}` : '—'}
                    </div>
                  </div>
                  <div className="d-flex gap-1">
                    {detail.status === 'draft' && can.certify && (
                      <AppButton variant="soft-warning" size="sm" icon="solar:plain-broken" loading={acting} onClick={() => act(() => ipcApi.submit(detail.id), 'Submitted for certification.')}>
                        Submit
                      </AppButton>
                    )}
                    {['certified', 'invoiced'].includes(detail.status) && !detail.client_receipt && can.post && (
                      <AppButton variant="soft-success" size="sm" icon="solar:hand-money-broken" onClick={receiptModal.show}>
                        Post Receipt
                      </AppButton>
                    )}
                    {detail.status === 'draft' && can.delete && (
                      <AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" loading={acting} onClick={() => act(async () => { await ipcApi.remove(detail.id); setSelectedId(null) }, 'IPC deleted.')}>
                        Delete
                      </AppButton>
                    )}
                  </div>
                </div>
                <Row>
                  <Amount label="Gross Work" value={detail.gross_work_value} />
                  <Amount label="Escalation" value={detail.escalation_amount} sign="+" />
                  <Amount label="Retention" value={detail.retention_amount} sign="−" />
                  <Amount label="Advance Recovery" value={detail.advance_recovery_amount} sign="−" />
                  <Amount label="VAT" value={detail.vat_amount} sign="+" />
                  <Amount label="Withholding Tax" value={detail.tax_amount} sign="−" />
                  <Amount label="Net Certified" value={detail.net_certified_amount} bold />
                  <Amount label="Previous Cum." value={detail.previous_cum_value} />
                </Row>
                <div className="mt-2">
                  <ApprovalSummary modelName="InterimPaymentCertificate" objectId={detail.id} status={detail.status} refreshKey={refreshKey} />
                </div>
                {(detail.journal_doc_no || detail.receipt_no) && (
                  <div className="d-flex gap-3 mt-2 small">
                    {detail.journal_doc_no && (
                      <span className="text-muted">
                        Journal: <span className="fw-medium">{detail.journal_doc_no}</span>
                      </span>
                    )}
                    {detail.receipt_no && (
                      <span className="text-muted">
                        Receipt: <span className="fw-medium">{detail.receipt_no}</span> ({detail.receipt_status})
                      </span>
                    )}
                  </div>
                )}
              </CardBody>
            </Card>

            {detail.status === 'draft' && (
              <GLPreviewPanel lines={ipcGlLines(detail)} title="GL Preview — on certification" note="Posts Dr AR / Cr Revenue when the signatory approves." />
            )}

            <Card className="border">
              <CardBody>
                <h6 className="fw-semibold mb-2 d-flex align-items-center gap-2">
                  <IconifyIcon icon="solar:ruler-broken" className="text-primary" />
                  Billed Measurements
                </h6>
                {(detail.billing_measurements || []).length === 0 ? (
                  <span className="text-muted small">None.</span>
                ) : (
                  <Table responsive bordered hover className="align-middle mb-0">
                    <thead className="bg-light-subtle">
                      <tr className="text-muted" style={{ fontSize: '0.76rem' }}>
                        <th>WM No</th>
                        <th>BOQ</th>
                        <th>Billed Qty</th>
                        <th>Billed Value</th>
                      </tr>
                    </thead>
                    <tbody>
                      {detail.billing_measurements.map((b) => (
                        <tr key={b.id}>
                          <td className="font-monospace small">{b.measurement_no}</td>
                          <td className="small">{b.boq_code || '—'}</td>
                          <td>{b.billed_qty}</td>
                          <td>{formatAmount(b.billed_value || 0)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                )}
              </CardBody>
            </Card>
          </>
        )}
      </Col>
      <CreateIpcModal show={createModal.open} onHide={createModal.hide} companyId={companyId} onSaved={(id) => load(id)} />
      <PostReceiptModal show={receiptModal.open} onHide={receiptModal.hide} companyId={companyId} ipc={detail} onSaved={() => { load(selectedId); loadDetail(selectedId) }} />
    </Row>
  )
}

export default IpcTab
