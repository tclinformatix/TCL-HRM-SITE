'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import { useCallback, useEffect, useState } from 'react'
import { Badge, Button, Card, CardBody, Col, Form, Modal, Row, Spinner, Table } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import CardTabs from '@/components/ui/CardTabs'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import { formatMoney } from '@/utils/numberFormatter'
import KanbanBoard from '@/components/planning/KanbanBoard'
import StatusBadge from '@/components/planning/StatusBadge'
import KpiStat from '@/components/planning/KpiStat'
import DefectCard from '../../projects/[code]/_features/quality/components/DefectCard'
import DefectDetailModal from '../../projects/[code]/_features/quality/components/modals/DefectDetailModal'
import { defectApi, ncrApi, qualityKpiApi } from './qualityApi'

import useModulePermissions from '@/hooks/useModulePermissions'
import AccessDeniedView from '@/components/guards/AccessDeniedView'

const ENTITY_TYPE_OPTIONS = [
  { value: 'deliverable', label: 'Deliverable' },
  { value: 'scopeitem', label: 'Scope Item' },
  { value: 'scheduletask', label: 'Schedule Task' },
  { value: 'milestone', label: 'Milestone' },
  { value: 'inspection', label: 'Inspection' },
]

const DEFECT_COLUMNS = [
  { key: 'open', label: 'Open', variant: 'secondary' },
  { key: 'in_progress', label: 'In Progress', variant: 'primary' },
  { key: 'fixed', label: 'Fixed', variant: 'info' },
  { key: 'verified', label: 'Verified', variant: 'success' },
  { key: 'closed', label: 'Closed', variant: 'dark' },
]
const DEFECT_SEVERITY = ['cosmetic', 'minor', 'major', 'critical', 'blocker'].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) }))
const NCR_SEVERITY = ['low', 'medium', 'high', 'critical'].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) }))
const DISPOSITION = ['use_as_is', 'rework', 'repair', 'scrap', 'reject'].map((v) => ({ value: v, label: v.replace(/_/g, ' ') }))
const sevColor = (s) => (['critical', 'blocker', 'high'].includes(s) ? 'danger' : ['major', 'medium'].includes(s) ? 'warning' : 'secondary')
const SUB_TABS = [
  { eventKey: 'defects', label: 'Defects', icon: 'solar:bug-broken' },
  { eventKey: 'ncrs', label: 'NCR / CAPA', icon: 'solar:clipboard-remove-broken' },
  { eventKey: 'kpis', label: 'KPIs', icon: 'solar:chart-square-broken' },
]
const QualityTab = ({ projectCode, companyId }) => {
  const { loading: permissionsLoading, can } = useModulePermissions('quality-planning', [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
    'audit-view-model',
  ])

  const [activeTab, setActiveTab] = useState('defects')

  if (permissionsLoading) return <div className="text-center py-5 text-muted"><Spinner animation="border" size="sm" className="me-2" />Checking permissions…</div>
  if (!can?.view) return <AccessDeniedView tabName="Quality" />
  if (!companyId) return <InfoAlert variant="info">Open this project from the <strong>Projects</strong> list so the workspace knows its company.</InfoAlert>
  return (
    <Card className="border">
      <CardTabs tabs={SUB_TABS} activeKey={activeTab} onSelect={setActiveTab} />
      <CardBody>
        {activeTab === 'defects' && <DefectsView companyId={companyId} projectCode={projectCode} can={can} />}
        {activeTab === 'ncrs' && <NcrsView companyId={companyId} can={can} />}
        {activeTab === 'kpis' && <KpisView companyId={companyId} projectCode={projectCode} can={can} />}
      </CardBody>
    </Card>
  )
}

// ── Defects (Kanban) ──
const DefectsView = ({ companyId, projectCode, can }) => {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const modal = useModal()
  const detailModal = useModal()
  const [selectedDefect, setSelectedDefect] = useState(null)
  const [viewDefectId, setViewDefectId] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const d = await defectApi.list(companyId, { project: projectCode })
      setRows(d?.results || [])
    } catch (err) {
      showToast(err.message, 'danger')
    } finally {
      setLoading(false)
    }
  }, [companyId, projectCode])

  useEffect(() => {
    load()
  }, [load])

  const move = async (defect, toStatus) => {
    const originalRows = [...rows]
    setRows((prev) =>
      prev.map((item) => (item.id === defect.id ? { ...item, status: toStatus } : item))
    )
    try {
      await defectApi.transition(defect.id, toStatus)
      showToast(`Moved to ${toStatus.replace(/_/g, ' ')}.`, 'success')
    } catch (err) {
      showToast(err.message || 'Transition not allowed.', 'danger')
      setRows(originalRows)
    }
  }

  const remove = async (d) => {
    try {
      await defectApi.remove(d.id)
      showToast('Defect deleted.', 'success')
      load()
    } catch (err) {
      showToast(err.message, 'danger')
    }
  }

  return (
    <>
      <div className="d-flex justify-content-end mb-2">
        {can.create && (
          <AppButton
            variant="primary"
            size="sm"
            icon="solar:add-circle-broken"
            onClick={() => {
              setSelectedDefect(null)
              modal.show()
            }}
          >
            New Defect
          </AppButton>
        )}
      </div>
      {loading ? (
        <div className="text-center py-4 text-muted">
          <Spinner animation="border" size="sm" />
        </div>
      ) : rows.length === 0 ? (
        <InfoAlert variant="info" className="mb-0">
          No defects. Failed inspections also auto-raise defects.
        </InfoAlert>
      ) : (
        <KanbanBoard
          columns={DEFECT_COLUMNS}
          items={rows}
          getColumn={(d) => d.status}
          onMove={can.update ? move : undefined}
          renderCard={(d) => (
            <DefectCard
              defect={d}
              can={can}
              onView={() => {
                setViewDefectId(d.id)
                detailModal.show()
              }}
              onEdit={() => {
                setSelectedDefect(d)
                modal.show()
              }}
              onDelete={() => remove(d)}
            />
          )}
        />
      )}
      <DefectModal
        show={modal.open}
        onHide={() => {
          modal.hide()
          setSelectedDefect(null)
        }}
        companyId={companyId}
        onSuccess={load}
        defect={selectedDefect}
      />
      <DefectDetailModal
        show={detailModal.open}
        onHide={() => {
          detailModal.hide()
          setViewDefectId(null)
        }}
        defectId={viewDefectId}
        projectCode={projectCode}
      />
    </>
  )
}

const DefectModal = ({ show, onHide, companyId, onSuccess, defect = null }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show) {
      if (defect) {
        setForm({
          title: defect.title || '',
          description: defect.description || '',
          severity: defect.severity || 'minor',
          defect_type: defect.defect_type || '',
          found_in: defect.found_in || '',
          due_date: defect.due_date || '',
          entity_type: defect.entity_type || '',
          entity_id: defect.entity_id || '',
        })
      } else {
        setForm({
          title: '',
          description: '',
          severity: 'minor',
          defect_type: '',
          found_in: '',
          due_date: '',
          entity_type: '',
          entity_id: '',
        })
      }
    }
  }, [show, defect])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.title?.trim()) return showToast('Title is required.', 'danger')

    setSubmitting(true)
    try {
      const payload = {
        company_id: companyId,
        title: form.title.trim(),
        description: form.description || '',
        severity: form.severity || 'minor',
        defect_type: form.defect_type || null,
        found_in: form.found_in || null,
        due_date: form.due_date || null,
        entity_id: form.entity_id ? Number(form.entity_id) : null,
      }

      if (form.entity_type) {
        payload.entity_type = form.entity_type
      }

      if (defect) {
        await defectApi.update(defect.id, payload)
        showToast('Defect updated.', 'success')
      } else {
        await defectApi.create(payload)
        showToast('Defect created.', 'success')
      }

      onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to save defect.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static" size="lg">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">
          {defect ? 'Edit Defect' : 'New Defect'}
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={8}>
              <Form.Label>Title <span className="text-danger">*</span></Form.Label>
              <Form.Control
                value={form.title || ''}
                onChange={(e) => set('title', e.target.value)}
                autoFocus
              />
            </Col>
            <Col md={4}>
              <UniversalSearchableDropdown
                options={DEFECT_SEVERITY}
                value={form.severity || ''}
                label="Severity"
                onChange={(e) => set('severity', e.target.value)}
                showIcon={false}
                hidePlaceholderOption
              />
            </Col>
            <Col md={6}>
              <Form.Label>Defect Type</Form.Label>
              <Form.Control
                value={form.defect_type || ''}
                onChange={(e) => set('defect_type', e.target.value)}
                placeholder="e.g. workmanship"
              />
            </Col>
            <Col md={6}>
              <Form.Label>Due Date</Form.Label>
              <UniversalDatePicker
                type="date"
                value={form.due_date || ''}
                onChange={(e) => set('due_date', e.target.value)}
              />
            </Col>
            <Col md={6}>
              <UniversalSearchableDropdown
                options={ENTITY_TYPE_OPTIONS}
                value={form.entity_type || ''}
                label="Entity Type"
                onChange={(e) => set('entity_type', e.target.value)}
                placeholder="Select Entity Type"
                showIcon={false}
              />
            </Col>
            <Col md={6}>
              <Form.Label>Entity ID</Form.Label>
              <Form.Control
                type="number"
                value={form.entity_id || ''}
                onChange={(e) => set('entity_id', e.target.value)}
                placeholder="e.g. 123"
              />
            </Col>
            <Col md={12}>
              <Form.Label>Description</Form.Label>
              <Form.Control
                as="textarea"
                rows={2}
                value={form.description || ''}
                onChange={(e) => set('description', e.target.value)}
              />
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting ? (
              <>
                <Spinner size="sm" className="me-2" />
                Saving…
              </>
            ) : defect ? (
              'Save Changes'
            ) : (
              'Create'
            )}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

// ── NCRs ──
const NcrsView = ({ companyId, can }) => {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [selected, setSelected] = useState(null)
  const createModal = useModal()
  const dispoModal = useModal()
  const load = useCallback(async () => { setLoading(true); try { const d = await ncrApi.list(companyId); setRows(d?.results || []) } catch (err) { showToast(err.message, 'danger') } finally { setLoading(false) } }, [companyId])
  useEffect(() => { load() }, [load])
  const act = async (fn, msg) => { try { await fn(); showToast(msg, 'success'); load() } catch (err) { showToast(err.message || 'Action failed.', 'danger') } }
  return (
    <>
      <div className="d-flex justify-content-end mb-2">{can.create && <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={createModal.show}>New NCR</AppButton>}</div>
      {loading ? <div className="text-center py-4 text-muted"><Spinner animation="border" size="sm" /></div> : rows.length === 0 ? <InfoAlert variant="info" className="mb-0">No non-conformance reports.</InfoAlert> : (
        <Table responsive bordered hover className="align-middle mb-0"><thead className="bg-light-subtle"><tr className="text-muted" style={{ fontSize: '0.78rem' }}><th>Ref</th><th>Severity</th><th>Disposition</th><th>Status</th><th>CoNC</th><th className="text-end">Actions</th></tr></thead><tbody>
        {rows.map((n) => (<tr key={n.id}><td className="font-monospace small">{n.ncr_ref}</td><td><Badge bg={sevColor(n.severity)} className="text-capitalize">{n.severity}</Badge></td><td className="text-capitalize">{(n.disposition || '').replace(/_/g, ' ') || '—'}</td><td><StatusBadge value={n.status} /></td><td>{n.cost_of_nonconformance != null ? formatMoney(n.cost_of_nonconformance) : '—'}</td><td className="text-end text-nowrap">{can.update && n.status !== 'closed' && <AppButton variant="soft-info" size="sm" icon="solar:clipboard-check-broken" title="Disposition" onClick={() => { setSelected(n); dispoModal.show() }} />}{can.update && n.status !== 'closed' && <AppButton variant="soft-success" size="sm" icon="solar:check-circle-broken" title="Close" className="ms-1" onClick={() => act(() => ncrApi.close(n.id), 'NCR closed.')} />}</td></tr>))}
        </tbody></Table>
      )}
      <NcrModal show={createModal.open} onHide={createModal.hide} companyId={companyId} onSuccess={load} />
      <DispositionModal show={dispoModal.open} onHide={dispoModal.hide} ncr={selected} onSuccess={load} />
    </>
  )
}

const NcrModal = ({ show, onHide, companyId, onSuccess }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => { if (show) setForm({ severity: 'medium', description: '', nonconformity_detail: '' }) }, [show])
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const submit = async (e) => {
    e.preventDefault()
    if (!form.description?.trim()) return showToast('Description is required.', 'danger')
    setSubmitting(true)
    try { await ncrApi.create({ company_id: companyId, severity: form.severity, description: form.description.trim(), nonconformity_detail: form.nonconformity_detail }); showToast('NCR raised.', 'success'); onSuccess(); onHide() }
    catch (err) { showToast(err.message || 'Failed to raise NCR.', 'danger') } finally { setSubmitting(false) }
  }
  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">New NCR</Modal.Title></Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <div className="mb-3"><UniversalSearchableDropdown options={NCR_SEVERITY} value={form.severity ?? ''} label="Severity" onChange={(e) => set('severity', e.target.value)} showIcon={false} hidePlaceholderOption /></div>
          <div className="mb-3"><Form.Label>Description <span className="text-danger">*</span></Form.Label><Form.Control as="textarea" rows={2} value={form.description ?? ''} onChange={(e) => set('description', e.target.value)} autoFocus /></div>
          <div><Form.Label>Non-conformity detail</Form.Label><Form.Control as="textarea" rows={2} value={form.nonconformity_detail ?? ''} onChange={(e) => set('nonconformity_detail', e.target.value)} /></div>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2"><Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button><Button variant="primary" type="submit" disabled={submitting}>{submitting ? (<><Spinner size="sm" className="me-2" />Saving…</>) : 'Raise'}</Button></Modal.Footer>
      </Form>
    </Modal>
  )
}

const DispositionModal = ({ show, onHide, ncr, onSuccess }) => {
  const [disposition, setDisposition] = useState('rework')
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => { if (show) setDisposition('rework') }, [show])
  const submit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try { await ncrApi.submitDisposition(ncr.id, { disposition }); showToast('Disposition submitted.', 'success'); onSuccess(); onHide() }
    catch (err) { showToast(err.message || 'Failed to submit disposition.', 'danger') } finally { setSubmitting(false) }
  }
  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">Submit Disposition · {ncr?.ncr_ref}</Modal.Title></Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body><UniversalSearchableDropdown options={DISPOSITION} value={disposition} label="Disposition" onChange={(e) => setDisposition(e.target.value)} showIcon={false} hidePlaceholderOption /></Modal.Body>
        <Modal.Footer className="bg-light py-2"><Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button><Button variant="primary" type="submit" disabled={submitting}>{submitting ? (<><Spinner size="sm" className="me-2" />Saving…</>) : 'Submit'}</Button></Modal.Footer>
      </Form>
    </Modal>
  )
}

// ── KPIs ──
const KpisView = ({ companyId, projectCode, can }) => {
  const [kpis, setKpis] = useState(null)
  const [conc, setConc] = useState(null)
  const [loading, setLoading] = useState(false)
  const [computing, setComputing] = useState(false)
  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [k, c] = await Promise.all([
        qualityKpiApi.fetch(companyId, projectCode).then((d) => d?.data || d).catch(() => null),
        qualityKpiApi.costOfNonconformance(companyId, projectCode).then((d) => d?.data || d).catch(() => null),
      ])
      setKpis(k); setConc(c)
    } catch (err) { showToast(err.message, 'danger') } finally { setLoading(false) }
  }, [companyId, projectCode])
  useEffect(() => { load() }, [load])
  const compute = async () => { setComputing(true); try { await qualityKpiApi.compute({ company_id: companyId, project: projectCode }); showToast('KPIs computed.', 'success'); load() } catch (err) { showToast(err.message || 'Compute failed.', 'danger') } finally { setComputing(false) } }

  const rows = Array.isArray(kpis) ? kpis : Array.isArray(kpis?.results) ? kpis.results : Array.isArray(kpis?.kpis) ? kpis.kpis : []
  const concTotal = conc?.total ?? conc?.total_cost ?? conc?.cost_of_nonconformance

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <span className="text-muted small">Quality KPIs (defect density, first-pass yield, cost of non-conformance).</span>
        {can.update && <AppButton variant="soft-primary" size="sm" icon="solar:refresh-broken" loading={computing} onClick={compute}>Compute</AppButton>}
      </div>
      {loading ? <div className="text-center py-4 text-muted"><Spinner animation="border" size="sm" /></div> : (
        <>
          {concTotal != null && (
            <Row className="g-3 mb-3"><Col md={4}><KpiStat label="Cost of Non-conformance" value={formatMoney(concTotal)} icon="solar:bill-cross-broken" variant="danger" /></Col></Row>
          )}
          {rows.length === 0 ? <InfoAlert variant="info" className="mb-0">No KPIs yet. Click Compute to generate the current snapshot.</InfoAlert> : (
            <Table responsive bordered hover className="align-middle mb-0"><thead className="bg-light-subtle"><tr className="text-muted" style={{ fontSize: '0.78rem' }}><th>KPI</th><th className="text-end">Value</th><th>As of</th></tr></thead><tbody>
              {rows.map((k, i) => (<tr key={k.id || i}><td className="fw-medium text-capitalize">{(k.kpi_type || k.name || k.metric || 'KPI').replace(/_/g, ' ')}</td><td className="text-end">{k.value ?? k.kpi_value ?? '—'}{k.unit ? ` ${k.unit}` : ''}</td><td className="small">{k.as_of_date || k.computed_at ? formatDate(k.as_of_date || k.computed_at) : '—'}</td></tr>))}
            </tbody></Table>
          )}
        </>
      )}
    </>
  )
}

export default QualityTab
