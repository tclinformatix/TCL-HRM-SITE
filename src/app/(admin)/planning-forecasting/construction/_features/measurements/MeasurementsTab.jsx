'use client'

import { useCallback, useEffect, useState } from 'react'
import { Button, Col, Form, Modal, Row, Spinner, Table } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import { formatAmount } from '@/utils/numberFormatter'
import KpiStat from '@/components/planning/KpiStat'
import StatusBadge from '@/components/planning/StatusBadge'
import EntityLink from '@/components/planning/EntityLink'
import { measurementApi, lookupApi } from '../../utils/constructionApi'
import LookupSelect from '../../components/LookupSelect'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import useModulePermissions from '@/hooks/useModulePermissions'

const MeasurementsTab = ({ companyId, projectOptions }) => {
  const { loading: permissionsLoading, can } = useModulePermissions('construction-measurement')
  const [apiError, setApiError] = useState(null)
  const [project, setProject] = useState('')
  const [rows, setRows] = useState([])
  const [progress, setProgress] = useState(null)
  const [loading, setLoading] = useState(false)
  const createModal = useModal()

  const load = useCallback(async () => {
    if (!project) { setRows([]); setProgress(null); return }
    setLoading(true)
    try {
      const [m, p] = await Promise.all([
        measurementApi.list({ company_id: companyId, project_code: project, project }),
        measurementApi.physicalProgress(project).catch(() => null),
      ])
      setRows(m?.results || [])
      setProgress(p?.data || p)
    } catch (err) {
      showToast(err.message || 'Failed to load measurements.', 'danger')
      setApiError(err.message || 'Failed to load measurements.')
    } finally {
      setLoading(false)
    }
  }, [companyId, project])

  useEffect(() => { load() }, [load])

  const verify = async (m) => {
    try { await measurementApi.verify(m.id); showToast('Measurement verified — physical % pushed to schedule.', 'success'); load() }
    catch (err) { showToast(err.message || 'Verify failed.', 'danger') }
  }
  const remove = async (m) => {
    try { await measurementApi.remove(m.id); showToast('Measurement deleted.', 'success'); load() }
    catch (err) { showToast(err.message || 'Delete failed.', 'danger') }
  }

  const overall = progress?.overall_progress_pct ?? progress?.overall_pct ?? progress?.physical_progress_pct

  if (!can.view && !permissionsLoading) {
    return <AccessDeniedView tabName="Measurement" />
  }

  return (
    <ModuleStateGuard
      apiError={apiError}
      setApiError={setApiError}
      initLoading={permissionsLoading}
      subName="Planning & Forecasting"
      title="Measurement"
      message="Checking permissions…"
    >
      <Row className="g-2 align-items-end mb-3">
        <Col xs={12} sm={6} md={4}>
          <Form.Label className="mb-1 small">Project <span className="text-danger">*</span></Form.Label>
          <UniversalSearchableDropdown options={projectOptions} value={project} onChange={(e) => setProject(e.target.value)} placeholder="Select project" showIcon={false} />
        </Col>
        {project && can.create && <Col xs="auto"><AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={createModal.show}>Record Measurement</AppButton></Col>}
      </Row>

      {!project ? <InfoAlert variant="info" className="mb-0">Select a project to view work measurements.</InfoAlert> : (
        <>
          {progress && (
            <Row className="g-2 mb-3">
              <Col xs={6} md={3}><KpiStat label="Physical %" value={overall != null ? `${Number(overall).toFixed(1)}%` : '—'} icon="solar:ruler-broken" variant="primary" /></Col>
              <Col xs={6} md={3}><KpiStat label="Measured Value" value={progress.measured_value != null ? formatAmount(progress.measured_value) : '—'} icon="solar:wallet-money-broken" variant="info" /></Col>
              <Col xs={6} md={3}><KpiStat label="BOQ Lines" value={progress.line_count ?? progress.total_lines ?? '—'} icon="solar:list-broken" variant="secondary" /></Col>
              <Col xs={6} md={3}><KpiStat label="Verified" value={rows.filter((r) => r.status === 'verified' || r.status === 'billed').length} icon="solar:check-circle-broken" variant="success" /></Col>
            </Row>
          )}
          {loading ? <div className="text-center py-4 text-muted"><Spinner animation="border" size="sm" /></div>
            : rows.length === 0 ? <InfoAlert variant="info" className="mb-0">No measurements recorded.</InfoAlert>
            : (
              <Table responsive bordered hover className="align-middle mb-0">
                <thead className="bg-light-subtle"><tr className="text-muted" style={{ fontSize: '0.76rem' }}><th>WM No</th><th>BOQ Line</th><th>Current Qty</th><th>Cumulative</th><th>Rate</th><th>Value</th><th>Status</th><th className="text-end">Actions</th></tr></thead>
                <tbody>
                  {rows.map((m) => (
                    <tr key={m.id}>
                      <td className="font-monospace small">{m.measurement_no}</td>
                      <td className="small">{m.boq_code || m.boq_line || '—'}{m.schedule_task && <> · <EntityLink type="task" id={m.schedule_task} projectCode={project} label="task" /></>}</td>
                      <td>{m.current_qty ?? '—'}</td>
                      <td>{m.cumulative_qty ?? '—'}</td>
                      <td className="small">{m.rate_snapshot != null ? formatAmount(m.rate_snapshot) : '—'}</td>
                      <td>{m.measured_value != null ? formatAmount(m.measured_value) : '—'}</td>
                      <td><StatusBadge value={m.status} status_display={m.status_display} /></td>
                      <td className="text-end">
                        <div className="d-flex gap-1 justify-content-end">
                          {m.status === 'draft' && can.update && <AppButton variant="soft-success" size="sm" icon="solar:check-circle-broken" onClick={() => verify(m)} title="Verify" />}
                          {m.status === 'draft' && can.delete && <AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" onClick={() => remove(m)} title="Delete" />}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
        </>
      )}

      <CreateMeasurementModal show={createModal.open} onHide={createModal.hide} project={project} onSaved={load} />
    </ModuleStateGuard>
  )
}

const CreateMeasurementModal = ({ show, onHide, project, onSaved }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => { if (show) setForm({}) }, [show])
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const submit = async (e) => {
    e.preventDefault()
    if (!form.boq_line || !form.current_qty) { showToast('BOQ line and current quantity are required.', 'warning'); return }
    setSubmitting(true)
    try {
      await measurementApi.create({ project, boq_line: form.boq_line, current_qty: Number(form.current_qty), schedule_task: form.schedule_task || null, work_order: form.work_order || null })
      showToast('Measurement recorded.', 'success'); onSaved(); onHide()
    } catch (err) { showToast(err.message || 'Failed to record measurement.', 'danger') } finally { setSubmitting(false) }
  }
  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">Record Work Measurement</Modal.Title></Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <InfoAlert variant="info" className="mb-3"><IconifyIcon icon="solar:info-circle-broken" className="me-1" />Cumulative auto-computes; over-measurement beyond BOQ quantity is blocked (raise a VO to lift the cap).</InfoAlert>
          <Row className="g-3">
            <Col md={12}><LookupSelect label="BOQ Line" required fetcher={project ? () => lookupApi.boqLines(project) : null} fetchKey={`boq-${project}-${show}`} value={form.boq_line} onChange={(v) => set('boq_line', v)} placeholder="Select BOQ line" /></Col>
            <Col md={6}><Form.Label>Current Qty <span className="text-danger">*</span></Form.Label><Form.Control type="number" step="0.001" value={form.current_qty || ''} onChange={(e) => set('current_qty', e.target.value)} /></Col>
            <Col md={6}><Form.Label>Schedule Task</Form.Label><Form.Control value={form.schedule_task || ''} onChange={(e) => set('schedule_task', e.target.value)} placeholder="task id (optional)" /></Col>
            <Col md={6}><Form.Label>Work Order</Form.Label><Form.Control value={form.work_order || ''} onChange={(e) => set('work_order', e.target.value)} placeholder="work order id (optional)" /></Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2"><Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button><Button variant="primary" type="submit" disabled={submitting}>{submitting ? 'Saving…' : 'Record'}</Button></Modal.Footer>
      </Form>
    </Modal>
  )
}

export default MeasurementsTab
