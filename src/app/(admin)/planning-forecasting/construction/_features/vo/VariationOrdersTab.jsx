'use client'

import { useCallback, useEffect, useState } from 'react'
import { Badge, Button, Card, CardBody, Col, Form, Modal, Row, Spinner, Table } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import { formatAmount } from '@/utils/numberFormatter'
import StatusBadge from '@/components/planning/StatusBadge'
import EntityLink from '@/components/planning/EntityLink'
import ApprovalSummary from '@/components/planning/ApprovalSummary'
import { variationOrderApi, contractApi, lookupApi, VO_TYPES, VO_LINE_ACTIONS } from '../../utils/constructionApi'
import LookupSelect from '../../components/LookupSelect'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import useModulePermissions from '@/hooks/useModulePermissions'

const n = (v) => Number(v) || 0

const VariationOrdersTab = ({ companyId }) => {
  const { loading: permissionsLoading, can } = useModulePermissions('construction-vouchers')
  const [apiError, setApiError] = useState(null)
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [selectedId, setSelectedId] = useState(null)
  const [detail, setDetail] = useState(null)
  const [acting, setActing] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)
  const createModal = useModal()
  const lineModal = useModal()

  const load = useCallback(async (keepId) => {
    setLoading(true)
    try { const d = await variationOrderApi.list({ company_id: companyId }); const list = d?.results || []; setRows(list); setSelectedId(keepId || (list[0]?.id ?? null)) }
    catch (err) {
      showToast(err.message, 'danger')
      setApiError(err.message || 'Failed to load variation orders.')
    } finally { setLoading(false) }
  }, [companyId])
  const loadDetail = useCallback(async (id) => { if (!id) { setDetail(null); return } try { const d = await variationOrderApi.get(id); setDetail(d?.data || d) } catch (err) { showToast(err.message, 'danger') } }, [])
  useEffect(() => { load() }, [load])
  useEffect(() => { loadDetail(selectedId) }, [selectedId, loadDetail])
  const act = async (fn, msg) => { setActing(true); try { await fn(); showToast(msg, 'success'); await load(selectedId); await loadDetail(selectedId); setRefreshKey((k) => k + 1) } catch (err) { showToast(err.message || 'Action failed.', 'danger') } finally { setActing(false) } }

  const isDraft = detail?.status === 'draft'

  if (!can.view && !permissionsLoading) {
    return <AccessDeniedView tabName="Variations" />
  }

  return (
    <ModuleStateGuard
      apiError={apiError}
      setApiError={setApiError}
      initLoading={permissionsLoading}
      subName="Planning & Forecasting"
      title="Variations"
      message="Checking permissions…"
    >
      <Row>
        <Col lg={4}>
          <div className="d-flex align-items-center justify-content-between mb-2"><h6 className="mb-0 fw-semibold">Variation Orders</h6>{can.create && <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={createModal.show}>New VO</AppButton>}</div>
          {loading ? <div className="text-center py-4 text-muted"><Spinner animation="border" size="sm" /></div> : rows.length === 0 ? <InfoAlert variant="info" className="mb-0">No variation orders yet.</InfoAlert> : (
            <div className="d-flex flex-column gap-1" style={{ maxHeight: 540, overflow: 'auto' }}>
              {rows.map((r) => (
                <Card key={r.id} className={`border ${selectedId === r.id ? 'border-primary' : ''}`} role="button" onClick={() => setSelectedId(r.id)}><CardBody className="p-2 px-3">
                  <div className="d-flex justify-content-between align-items-center"><span className="fw-semibold fs-13">{r.vo_no}</span><StatusBadge value={r.status} status_display={r.status_display} /></div>
                  <div className="small text-truncate">{r.title}</div>
                  <div className="small"><span className={n(r.contract_value_impact) < 0 ? 'text-danger' : 'text-success'}>{formatAmount(r.contract_value_impact || 0)}</span> · {r.time_impact_days ?? 0}d</div>
                </CardBody></Card>
              ))}
            </div>
          )}
        </Col>
        <Col lg={8}>
          {!detail ? <InfoAlert variant="info" className="mb-0">Select a variation order.</InfoAlert> : (
            <>
              <Card className="border mb-3"><CardBody>
                <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
                  <div><div className="d-flex align-items-center gap-2"><h6 className="mb-0 fw-semibold">{detail.vo_no} · {detail.title}</h6><StatusBadge value={detail.status} status_display={detail.status_display} /></div>
                    <div className="text-muted small">{detail.contract_no} · {detail.vo_type_display || detail.vo_type}{detail.scope_change_request && <> · <EntityLink type="cr" id={detail.scope_change_request} projectCode={detail.project} label="scope CR" /></>}</div></div>
                  <div className="d-flex gap-1">
                    {isDraft && can.create && <AppButton variant="soft-warning" size="sm" icon="solar:plain-broken" loading={acting} onClick={() => act(() => variationOrderApi.submit(detail.id), 'Submitted for approval.')}>Submit</AppButton>}
                    {isDraft && can.delete && <AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" loading={acting} onClick={() => act(async () => { await variationOrderApi.remove(detail.id); setSelectedId(null) }, 'VO deleted.')}>Delete</AppButton>}
                  </div>
                </div>
                <Row>
                  <Col md={3} xs={6} className="mb-2"><div className="text-muted text-uppercase fw-semibold" style={{ fontSize: '0.6rem' }}>Value Impact</div><div className={`fw-bold ${n(detail.contract_value_impact) < 0 ? 'text-danger' : 'text-success'}`}>{formatAmount(detail.contract_value_impact || 0)}</div></Col>
                  <Col md={3} xs={6} className="mb-2"><div className="text-muted text-uppercase fw-semibold" style={{ fontSize: '0.6rem' }}>Time Impact</div><div className="fw-bold">{detail.time_impact_days ?? 0} days</div></Col>
                  <Col md={3} xs={6} className="mb-2"><div className="text-muted text-uppercase fw-semibold" style={{ fontSize: '0.6rem' }}>Revised Value</div><div className="fw-bold">{detail.revised_contract_value != null ? formatAmount(detail.revised_contract_value) : '—'}</div></Col>
                  <Col md={3} xs={6} className="mb-2"><div className="text-muted text-uppercase fw-semibold" style={{ fontSize: '0.6rem' }}>Decided</div><div>{detail.decided_at ? formatDate(detail.decided_at) : '—'}</div></Col>
                </Row>
                {detail.description && <div className="small text-muted">{detail.description}</div>}
                <div className="mt-2"><ApprovalSummary modelName="VariationOrder" objectId={detail.id} status={detail.status} refreshKey={refreshKey} /></div>
              </CardBody></Card>

              <Card className="border"><CardBody>
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <h6 className="mb-0 fw-semibold d-flex align-items-center gap-2"><IconifyIcon icon="solar:list-broken" className="text-primary" />VO Lines</h6>
                  {isDraft && can.update && <AppButton variant="soft-primary" size="sm" icon="solar:add-circle-broken" onClick={lineModal.show}>Add Line</AppButton>}
                </div>
                {(detail.lines || []).length === 0 ? <span className="text-muted small">No lines.</span> : (
                  <Table responsive bordered hover className="align-middle mb-0"><thead className="bg-light-subtle"><tr className="text-muted" style={{ fontSize: '0.76rem' }}><th>Action</th><th>BOQ</th><th>Qty</th><th>Rate</th><th>Amount</th><th>Applied</th>{isDraft && <th />}</tr></thead>
                    <tbody>{detail.lines.map((l) => (
                      <tr key={l.id}><td className="text-capitalize small">{l.action_display || l.action}</td><td className="small">{l.boq_code || l.boq_line || (l.new_item_payload ? 'new item' : '—')}</td><td>{l.quantity ?? '—'}</td><td className="small">{l.rate != null ? formatAmount(l.rate) : '—'}</td><td>{l.amount != null ? formatAmount(l.amount) : '—'}</td><td>{l.applied ? <Badge bg="success">Yes</Badge> : '—'}</td>
                        {isDraft && <td className="text-end"><AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" onClick={() => act(() => variationOrderApi.deleteLine(detail.id, l.id), 'Line removed.')} /></td>}</tr>
                    ))}</tbody>
                  </Table>
                )}
              </CardBody></Card>
            </>
          )}
        </Col>
        <CreateVoModal show={createModal.open} onHide={createModal.hide} companyId={companyId} onSaved={(id) => load(id)} />
        <VoLineModal show={lineModal.open} onHide={lineModal.hide} voId={detail?.id} project={detail?.project} onSaved={() => loadDetail(selectedId)} />
      </Row>
    </ModuleStateGuard>
  )
}

const CreateVoModal = ({ show, onHide, companyId, onSaved }) => {
  const [contracts, setContracts] = useState([])
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => { if (show) { setForm({ vo_type: 'addition' }); contractApi.list({ company_id: companyId, status: 'active' }).then((d) => setContracts(d?.results || [])).catch(() => {}) } }, [show, companyId])
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const submit = async (e) => {
    e.preventDefault()
    if (!form.contract || !form.title) { showToast('Contract and title are required.', 'warning'); return }
    setSubmitting(true)
    try {
      const c = contracts.find((x) => String(x.id) === String(form.contract))
      const created = await variationOrderApi.create({ contract: form.contract, project: c?.project_code || null, title: form.title, description: form.description || '', justification: form.justification || '', vo_type: form.vo_type, contract_value_impact: form.contract_value_impact ? Number(form.contract_value_impact) : 0, time_impact_days: form.time_impact_days ? Number(form.time_impact_days) : 0, scope_change_request: form.scope_change_request || null })
      showToast('Variation order created.', 'success'); onSaved((created?.data || created)?.id); onHide()
    } catch (err) { showToast(err.message || 'Failed to create VO.', 'danger') } finally { setSubmitting(false) }
  }
  const contractOptions = contracts.map((c) => ({ value: String(c.id), label: `${c.contract_no} — ${c.title}` }))
  return (
    <Modal show={show} onHide={onHide} centered size="lg" backdrop="static">
      <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">New Variation Order</Modal.Title></Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={6}><Form.Label>Contract <span className="text-danger">*</span></Form.Label><UniversalSearchableDropdown options={contractOptions} value={form.contract || ''} onChange={(e) => set('contract', e.target.value)} placeholder="Select contract" showIcon={false} /></Col>
            <Col md={6}><Form.Label>Title <span className="text-danger">*</span></Form.Label><Form.Control value={form.title || ''} onChange={(e) => set('title', e.target.value)} /></Col>
            <Col md={4}><Form.Label>VO Type</Form.Label><Form.Select value={form.vo_type} onChange={(e) => set('vo_type', e.target.value)}>{VO_TYPES.map((t) => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}</Form.Select></Col>
            <Col md={4}><Form.Label>Value Impact (signed)</Form.Label><Form.Control type="number" step="0.001" value={form.contract_value_impact || ''} onChange={(e) => set('contract_value_impact', e.target.value)} placeholder="e.g. 500000 or -200000" /></Col>
            <Col md={4}><Form.Label>Time Impact (days)</Form.Label><Form.Control type="number" value={form.time_impact_days || ''} onChange={(e) => set('time_impact_days', e.target.value)} /></Col>
            <Col md={12}><Form.Label>Scope Change Request</Form.Label><Form.Control value={form.scope_change_request || ''} onChange={(e) => set('scope_change_request', e.target.value)} placeholder="scope CR id (optional)" /></Col>
            <Col md={12}><Form.Label>Description</Form.Label><Form.Control as="textarea" rows={2} value={form.description || ''} onChange={(e) => set('description', e.target.value)} /></Col>
            <Col md={12}><Form.Label>Justification</Form.Label><Form.Control as="textarea" rows={2} value={form.justification || ''} onChange={(e) => set('justification', e.target.value)} /></Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2"><Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button><Button variant="primary" type="submit" disabled={submitting}>{submitting ? 'Saving…' : 'Create VO'}</Button></Modal.Footer>
      </Form>
    </Modal>
  )
}

const VoLineModal = ({ show, onHide, voId, project, onSaved }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => { if (show) setForm({ action: 'add' }) }, [show])
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const submit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const payload = { action: form.action, boq_line: form.boq_line || null, quantity: form.quantity ? Number(form.quantity) : null, rate: form.rate ? Number(form.rate) : null, amount: form.amount ? Number(form.amount) : null }
      if (form.action === 'new_item' && form.new_item_code) payload.new_item_payload = { code: form.new_item_code, description: form.new_item_desc || '' }
      await variationOrderApi.addLine(voId, payload)
      showToast('Line added.', 'success'); onSaved(); onHide()
    } catch (err) { showToast(err.message || 'Failed to add line.', 'danger') } finally { setSubmitting(false) }
  }
  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">Add VO Line</Modal.Title></Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={6}><Form.Label>Action</Form.Label><Form.Select value={form.action} onChange={(e) => set('action', e.target.value)}>{VO_LINE_ACTIONS.map((a) => <option key={a} value={a}>{a.replace(/_/g, ' ')}</option>)}</Form.Select></Col>
            {form.action !== 'new_item' && <Col md={6}><LookupSelect label="BOQ Line" fetcher={project ? () => lookupApi.boqLines(project) : null} fetchKey={`boq-${project}-${show}`} value={form.boq_line} onChange={(v) => set('boq_line', v)} placeholder="Select BOQ line" disabledHint="Open VO to load BOQ" /></Col>}
            {form.action === 'new_item' && <><Col md={6}><Form.Label>New Item Code</Form.Label><Form.Control value={form.new_item_code || ''} onChange={(e) => set('new_item_code', e.target.value)} /></Col><Col md={12}><Form.Label>New Item Description</Form.Label><Form.Control value={form.new_item_desc || ''} onChange={(e) => set('new_item_desc', e.target.value)} /></Col></>}
            <Col md={4}><Form.Label>Quantity</Form.Label><Form.Control type="number" step="0.001" value={form.quantity || ''} onChange={(e) => set('quantity', e.target.value)} /></Col>
            <Col md={4}><Form.Label>Rate</Form.Label><Form.Control type="number" step="0.001" value={form.rate || ''} onChange={(e) => set('rate', e.target.value)} /></Col>
            <Col md={4}><Form.Label>Amount</Form.Label><Form.Control type="number" step="0.001" value={form.amount || ''} onChange={(e) => set('amount', e.target.value)} /></Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2"><Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button><Button variant="primary" type="submit" disabled={submitting}>{submitting ? 'Saving…' : 'Add Line'}</Button></Modal.Footer>
      </Form>
    </Modal>
  )
}

export default VariationOrdersTab
