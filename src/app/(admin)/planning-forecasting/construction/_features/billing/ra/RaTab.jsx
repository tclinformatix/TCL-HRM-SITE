'use client'

import { useCallback, useEffect, useState } from 'react'
import { Card, CardBody, Col, Row, Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import { formatAmount } from '@/utils/numberFormatter'
import StatusBadge from '@/components/planning/StatusBadge'
import ApprovalSummary from '@/components/planning/ApprovalSummary'
import GLPreviewPanel from '@/components/planning/GLPreviewPanel'
import { raBillApi } from '../../../utils/constructionApi'
import { Amount } from '../ipc/IpcTab'
import CreateRaModal from './modals/CreateRaModal'
import PayRaModal from './modals/PayRaModal'
import useModulePermissions from '@/hooks/useModulePermissions'
import AccessDeniedView from '@/components/guards/AccessDeniedView'

const n = (v) => Number(v) || 0

const raGlLines = (ra) => [
  {
 account: 'WIP (Work in Progress)',
debit: n(ra.gross_work_value) + n(ra.escalation_amount),
description: 'Gross + escalation' 
},
  n(ra.vat_amount) ? {
 account: 'VAT Input',
debit: n(ra.vat_amount) 
} : null,
  {
 account: 'Accounts Payable',
credit: n(ra.net_payable_amount),
description: 'Net payable' 
},
  n(ra.retention_amount) ? {
 account: 'Retention Payable',
credit: n(ra.retention_amount) 
} : null,
  n(ra.advance_recovery_amount) ? {
 account: 'Advance Recovery',
credit: n(ra.advance_recovery_amount) 
} : null,
  n(ra.material_recovery_amount) ? {
 account: 'Material Recovery',
credit: n(ra.material_recovery_amount) 
} : null,
  n(ra.ait_amount) ? {
 account: 'AIT Payable',
credit: n(ra.ait_amount) 
} : null,
].filter(Boolean)

const RaTab = ({ companyId }) => {
  const { loading: permissionsLoading, can } = useModulePermissions('billing-ra')
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [selectedId, setSelectedId] = useState(null)
  const [detail, setDetail] = useState(null)
  const [acting, setActing] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)
  const createModal = useModal()
  const payModal = useModal()

  const load = useCallback(async (keepId) => {
    setLoading(true)
    try {
      const d = await raBillApi.list({ company_id: companyId })
      const list = d?.results || []
      setRows(list)
      setSelectedId(keepId || (list[0]?.id ?? null))
    } catch (err) {
      showToast(err.message, 'danger')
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
      const d = await raBillApi.get(id)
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

  if (permissionsLoading) {
    return (
      <div className="text-center py-5">
        <Spinner animation="border" variant="primary" />
        <p className="text-muted mt-2">Checking permissions...</p>
      </div>
    )
  }

  if (!can.view) {
    return <AccessDeniedView tabName="Subcontractor RA" />
  }

  return (
    <Row>
      <Col lg={4}>
        <div className="d-flex align-items-center justify-content-between mb-2">
          <h6 className="mb-0 fw-semibold">RA Bills</h6>
          {can.create && (
            <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={createModal.show}>
              New RA
            </AppButton>
          )}
        </div>
        {loading ? (
          <div className="text-center py-4 text-muted">
            <Spinner animation="border" size="sm" />
          </div>
        ) : rows.length === 0 ? (
          <InfoAlert variant="info" className="mb-0">No RA bills yet.</InfoAlert>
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
                    <span className="fw-semibold fs-13">{r.ra_no}</span>
                    <StatusBadge value={r.status} status_display={r.status_display} />
                  </div>
                  <div className="small">
                    {r.package_no} · {formatAmount(r.net_payable_amount || 0)}
                  </div>
                </CardBody>
              </Card>
            ))}
          </div>
        )}
      </Col>
      <Col lg={8}>
        {!detail ? (
          <InfoAlert variant="info" className="mb-0">Select an RA bill.</InfoAlert>
        ) : (
          <>
            <Card className="border mb-3">
              <CardBody>
                <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
                  <div>
                    <div className="d-flex align-items-center gap-2">
                      <h6 className="mb-0 fw-semibold">{detail.ra_no}</h6>
                      <StatusBadge value={detail.status} status_display={detail.status_display} />
                    </div>
                    <div className="text-muted small">{detail.package_no}</div>
                  </div>
                  <div className="d-flex gap-1">
                    {detail.status === 'draft' && can.certify && (
                      <AppButton variant="soft-warning" size="sm" icon="solar:plain-broken" loading={acting} onClick={() => act(() => raBillApi.submit(detail.id), 'Submitted for certification.')}>
                        Submit
                      </AppButton>
                    )}
                    {detail.status === 'posted_to_ap' && !detail.payment && can.post && (
                      <AppButton variant="soft-success" size="sm" icon="solar:hand-money-broken" onClick={payModal.show}>
                        Pay
                      </AppButton>
                    )}
                    {detail.status === 'draft' && can.delete && (
                      <AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" loading={acting} onClick={() => act(async () => { await raBillApi.remove(detail.id); setSelectedId(null) }, 'RA bill deleted.')}>
                        Delete
                      </AppButton>
                    )}
                  </div>
                </div>
                <Row>
                  <Amount label="Gross Work" value={detail.gross_work_value} />
                  <Amount label="Escalation" value={detail.escalation_amount} sign="+" />
                  <Amount label="Material Recovery" value={detail.material_recovery_amount} sign="−" />
                  <Amount label="Retention" value={detail.retention_amount} sign="−" />
                  <Amount label="Advance Recovery" value={detail.advance_recovery_amount} sign="−" />
                  <Amount label="AIT" value={detail.ait_amount} sign="−" />
                  <Amount label="VAT" value={detail.vat_amount} sign="+" />
                  <Amount label="Net Payable" value={detail.net_payable_amount} bold />
                </Row>
                <div className="mt-2">
                  <ApprovalSummary modelName="SubcontractorRABill" objectId={detail.id} status={detail.status} refreshKey={refreshKey} />
                </div>
                {(detail.journal_doc_no || detail.payment_no) && (
                  <div className="d-flex gap-3 mt-2 small">
                    {detail.journal_doc_no && (
                      <span className="text-muted">
                        Journal: <span className="fw-medium">{detail.journal_doc_no}</span>
                      </span>
                    )}
                    {detail.payment_no && (
                      <span className="text-muted">
                        Payment: <span className="fw-medium">{detail.payment_no}</span>
                      </span>
                    )}
                  </div>
                )}
              </CardBody>
            </Card>
            {detail.status === 'draft' && (
              <GLPreviewPanel lines={raGlLines(detail)} title="GL Preview — on certification" note="Posts Dr WIP / Cr AP when the signatory approves." />
            )}
          </>
        )}
      </Col>
      <CreateRaModal show={createModal.open} onHide={createModal.hide} companyId={companyId} onSaved={(id) => load(id)} />
      <PayRaModal show={payModal.open} onHide={payModal.hide} companyId={companyId} ra={detail} onSaved={() => { load(selectedId); loadDetail(selectedId) }} />
    </Row>
  )
}

export default RaTab
