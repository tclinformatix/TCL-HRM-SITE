'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge, Button, Card, CardBody, Col, Form, Modal, Row, Spinner, Table } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import InfoAlert from '@/components/ui/InfoAlert'
import AppButton from '@/components/ui/AppButton'
import CardTabs from '@/components/ui/CardTabs'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { useModal } from '@/hooks/useModalView'
import useTabState from '@/hooks/useTabState'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import StatusBadge from '@/components/planning/StatusBadge'
import { resourceApi, skillApi } from '../utils/resourceApi'

const PROFICIENCY = [
  { value: 'beginner', label: 'Beginner' }, { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' }, { value: 'expert', label: 'Expert' },
]
const RATE_TYPES = [
  { value: 'standard', label: 'Standard' }, { value: 'overtime', label: 'Overtime' }, { value: 'weekend', label: 'Weekend' },
  { value: 'holiday', label: 'Holiday' }, { value: 'shift_night', label: 'Night Shift' },
]
const COST_BASIS = [
  { value: 'hourly', label: 'Hourly' }, { value: 'daily', label: 'Daily' }, { value: 'per_unit', label: 'Per Unit' }, { value: 'fixed', label: 'Fixed' },
]
const SUB_TABS = [
  { eventKey: 'skills', label: 'Skills', icon: 'solar:medal-star-broken' },
  { eventKey: 'rates', label: 'Rates', icon: 'solar:money-bag-broken' },
  { eventKey: 'availability', label: 'Availability', icon: 'solar:calendar-broken' },
]
const isoOffset = (days) => { const d = new Date(); d.setDate(d.getDate() + days); return d.toISOString().slice(0, 10) }

const ResourceDetailPage = () => {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const resourceId = params.id
  const companyId = searchParams.get('company_id') || ''
  const can = { update: true, delete: true } // TEMP (design review)

  const [activeTab, setActiveTab] = useTabState('tab', 'skills')
  const [resource, setResource] = useState(null)
  const [loading, setLoading] = useState(true)
  const [skills, setSkills] = useState([])
  const [rates, setRates] = useState([])
  const [skillOptions, setSkillOptions] = useState([])

  // availability
  const [availFrom, setAvailFrom] = useState(isoOffset(0))
  const [availTo, setAvailTo] = useState(isoOffset(13))
  const [availability, setAvailability] = useState(null)
  const [availLoading, setAvailLoading] = useState(false)

  const skillModal = useModal()
  const rateModal = useModal()

  const loadResource = useCallback(async () => {
    setLoading(true)
    try { const d = await resourceApi.get(resourceId); setResource(d?.data || d) }
    catch (err) { showToast(err.message || 'Failed to load resource.', 'danger') } finally { setLoading(false) }
  }, [resourceId])
  const loadSkills = useCallback(async () => { try { const d = await resourceApi.skills(resourceId); setSkills(d?.data || d || []) } catch { /* */ } }, [resourceId])
  const loadRates = useCallback(async () => { try { const d = await resourceApi.rates(resourceId); setRates(d?.data || d || []) } catch { /* */ } }, [resourceId])

  useEffect(() => { loadResource(); loadSkills(); loadRates() }, [loadResource, loadSkills, loadRates])
  useEffect(() => { if (companyId) skillApi.list(companyId).then((d) => setSkillOptions((d?.results || []).map((s) => ({ value: String(s.id), label: s.name })))).catch(() => {}) }, [companyId])

  const loadAvailability = useCallback(async () => {
    setAvailLoading(true)
    try { const d = await resourceApi.availability(resourceId, availFrom, availTo); setAvailability(d?.data || d) }
    catch (err) { showToast(err.message || 'Failed to load availability.', 'danger') } finally { setAvailLoading(false) }
  }, [resourceId, availFrom, availTo])
  const refreshAvailability = async () => { try { await resourceApi.refreshAvailability(resourceId); showToast('Availability refreshed.', 'success'); loadAvailability() } catch (err) { showToast(err.message, 'danger') } }

  const removeSkill = async (rs) => { try { await resourceApi.removeSkill(resourceId, rs.id); showToast('Skill removed.', 'success'); loadSkills() } catch (err) { showToast(err.message, 'danger') } }
  const removeRate = async (r) => { try { await resourceApi.deleteRate(resourceId, r.id); showToast('Rate removed.', 'success'); loadRates() } catch (err) { showToast(err.message, 'danger') } }

  const availRows = useMemo(() => {
    if (!availability) return []
    if (Array.isArray(availability)) return availability
    if (Array.isArray(availability.days)) return availability.days
    if (availability.availability && typeof availability.availability === 'object') return Object.entries(availability.availability).map(([date, v]) => ({ date, hours: Array.isArray(v) ? v[0] : v }))
    if (typeof availability === 'object') return Object.entries(availability).filter(([k]) => /\d{4}-\d{2}-\d{2}/.test(k)).map(([date, v]) => ({ date, hours: Array.isArray(v) ? v[0] : v }))
    return []
  }, [availability])

  if (loading) return <LoadingComponent message="Loading resource…" />
  if (!resource) return <InfoAlert variant="danger">Resource not found.</InfoAlert>

  return (
    <>
      <PageTitle title={`Resource · ${resource.name}`} />
      <Card className="border mb-3">
        <CardBody className="py-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div>
            <div className="d-flex align-items-center gap-2">
              <h5 className="mb-0 fw-semibold">{resource.name}</h5>
              <Badge bg="light" className="text-dark border text-capitalize">{resource.resource_type}</Badge>
              <StatusBadge value={resource.status} />
            </div>
            <div className="text-muted small">
              {resource.code && <span className="font-monospace me-2">{resource.code}</span>}
              {resource.employee_name && <span>· {resource.employee_name}</span>}
              {resource.capacity_per_day != null && <span> · {resource.capacity_per_day} h/day</span>}
            </div>
          </div>
          <AppButton variant="soft-secondary" size="sm" icon="solar:alt-arrow-left-broken" onClick={() => router.push(`/planning-forecasting/resources${companyId ? `?company_id=${companyId}` : ''}`)}>Back</AppButton>
        </CardBody>
      </Card>

      <Card className="border">
        <CardTabs tabs={SUB_TABS} activeKey={activeTab} onSelect={(k) => { setActiveTab(k); if (k === 'availability' && !availability) loadAvailability() }} />
        <CardBody>
          {activeTab === 'skills' && (
            <>
              <div className="d-flex justify-content-end mb-2">{can.update && <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={skillModal.show}>Add Skill</AppButton>}</div>
              {skills.length === 0 ? <span className="text-muted small">No skills mapped.</span> : (
                <Table responsive bordered hover className="align-middle mb-0">
                  <thead className="bg-light-subtle"><tr className="text-muted" style={{ fontSize: '0.78rem' }}><th>Skill</th><th>Category</th><th>Proficiency</th><th>Certified</th>{can.update && <th className="text-end">Actions</th>}</tr></thead>
                  <tbody>
                    {skills.map((s) => (
                      <tr key={s.id}>
                        <td className="fw-medium">{s.skill_name}</td>
                        <td>{s.skill_category || '—'}</td>
                        <td><Badge bg="info" className="text-capitalize">{s.proficiency}</Badge>{s.proficiency_score != null && <span className="text-muted small ms-1">({s.proficiency_score})</span>}</td>
                        <td>{s.certified ? <Badge bg="success">Yes{s.certified_until ? ` · ${formatDate(s.certified_until)}` : ''}</Badge> : '—'}</td>
                        {can.update && <td className="text-end"><AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" onClick={() => removeSkill(s)} /></td>}
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </>
          )}

          {activeTab === 'rates' && (
            <>
              <div className="d-flex justify-content-end mb-2">{can.update && <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={rateModal.show}>Add Rate</AppButton>}</div>
              {rates.length === 0 ? <span className="text-muted small">No rates defined.</span> : (
                <Table responsive bordered hover className="align-middle mb-0">
                  <thead className="bg-light-subtle"><tr className="text-muted" style={{ fontSize: '0.78rem' }}><th>Type</th><th>Hourly</th><th>Daily</th><th>Basis</th><th>Currency</th><th>Effective</th>{can.update && <th className="text-end">Actions</th>}</tr></thead>
                  <tbody>
                    {rates.map((r) => (
                      <tr key={r.id}>
                        <td className="text-capitalize">{(r.rate_type || '').replace('_', ' ')}</td>
                        <td>{r.hourly_rate ?? '—'}</td>
                        <td>{r.daily_rate ?? '—'}</td>
                        <td className="text-capitalize">{r.cost_basis || '—'}</td>
                        <td>{r.currency || '—'}</td>
                        <td className="small">{r.effective_from ? formatDate(r.effective_from) : '—'}{r.effective_to ? ` → ${formatDate(r.effective_to)}` : ''}</td>
                        {can.update && <td className="text-end"><AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" onClick={() => removeRate(r)} /></td>}
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </>
          )}

          {activeTab === 'availability' && (
            <>
              <Row className="g-2 align-items-end mb-3">
                <Col xs={6} sm={3} md={2}><Form.Label className="mb-1 small">From</Form.Label><Form.Control size="sm" type="date" value={availFrom} onChange={(e) => setAvailFrom(e.target.value)} /></Col>
                <Col xs={6} sm={3} md={2}><Form.Label className="mb-1 small">To</Form.Label><Form.Control size="sm" type="date" value={availTo} onChange={(e) => setAvailTo(e.target.value)} /></Col>
                <Col xs="auto"><AppButton variant="soft-primary" size="sm" icon="solar:play-broken" loading={availLoading} onClick={loadAvailability}>Load</AppButton></Col>
                <Col xs="auto">{can.update && <AppButton variant="soft-secondary" size="sm" icon="solar:refresh-broken" onClick={refreshAvailability}>Refresh from source</AppButton>}</Col>
              </Row>
              {availLoading ? <div className="text-muted small"><Spinner size="sm" animation="border" className="me-2" />Loading…</div> : availRows.length === 0 ? (
                <InfoAlert variant="info" className="mb-0">No availability data. Load a date range, or refresh from the calendar/HRM source.</InfoAlert>
              ) : (
                <Table responsive bordered hover className="align-middle mb-0">
                  <thead className="bg-light-subtle"><tr className="text-muted" style={{ fontSize: '0.78rem' }}><th>Date</th><th>Available Hours</th><th>Reason</th></tr></thead>
                  <tbody>
                    {availRows.map((a, i) => (
                      <tr key={a.date || i}><td className="font-monospace small">{a.date ? formatDate(a.date) : '—'}</td><td>{a.hours ?? a.available_hours ?? '—'}</td><td className="text-muted small">{a.reason || a.note || '—'}</td></tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </>
          )}
        </CardBody>
      </Card>

      <AddSkillModal show={skillModal.open} onHide={skillModal.hide} resourceId={resourceId} skillOptions={skillOptions} onSuccess={loadSkills} />
      <AddRateModal show={rateModal.open} onHide={rateModal.hide} resourceId={resourceId} onSuccess={loadRates} />
    </>
  )
}

const AddSkillModal = ({ show, onHide, resourceId, skillOptions, onSuccess }) => {
  const [skill, setSkill] = useState('')
  const [proficiency, setProficiency] = useState('intermediate')
  const [certified, setCertified] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => { if (show) { setSkill(''); setProficiency('intermediate'); setCertified(false) } }, [show])
  const submit = async (e) => {
    e.preventDefault()
    if (!skill) return showToast('Select a skill.', 'danger')
    setSubmitting(true)
    try { await resourceApi.addSkill(resourceId, { skill, proficiency, certified }); showToast('Skill added.', 'success'); onSuccess(); onHide() }
    catch (err) { showToast(err.message || 'Failed to add skill.', 'danger') } finally { setSubmitting(false) }
  }
  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">Add Skill</Modal.Title></Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <div className="mb-3"><UniversalSearchableDropdown options={skillOptions} value={skill} label="Skill" onChange={(e) => setSkill(e.target.value)} placeholder="Select skill" required showIcon={false} /></div>
          <div className="mb-3"><UniversalSearchableDropdown options={PROFICIENCY} value={proficiency} label="Proficiency" onChange={(e) => setProficiency(e.target.value)} showIcon={false} hidePlaceholderOption /></div>
          <Form.Check type="switch" id="sk-cert" label="Certified" checked={certified} onChange={(e) => setCertified(e.target.checked)} />
        </Modal.Body>
        <Modal.Footer className="bg-light py-2"><Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button><Button variant="primary" type="submit" disabled={submitting}>{submitting ? (<><Spinner size="sm" className="me-2" />Adding…</>) : 'Add'}</Button></Modal.Footer>
      </Form>
    </Modal>
  )
}

const AddRateModal = ({ show, onHide, resourceId, onSuccess }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => { if (show) setForm({ rate_type: 'standard', currency: 'BDT', hourly_rate: '', daily_rate: '', cost_basis: 'hourly', effective_from: '', effective_to: '' }) }, [show])
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const submit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await resourceApi.addRate(resourceId, { rate_type: form.rate_type, currency: form.currency || 'BDT', hourly_rate: form.hourly_rate === '' ? null : Number(form.hourly_rate), daily_rate: form.daily_rate === '' ? null : Number(form.daily_rate), cost_basis: form.cost_basis, effective_from: form.effective_from || null, effective_to: form.effective_to || null })
      showToast('Rate added.', 'success'); onSuccess(); onHide()
    } catch (err) { showToast(err.message || 'Failed to add rate.', 'danger') } finally { setSubmitting(false) }
  }
  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">Add Rate</Modal.Title></Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={6}><UniversalSearchableDropdown options={RATE_TYPES} value={form.rate_type} label="Rate Type" onChange={(e) => set('rate_type', e.target.value)} showIcon={false} hidePlaceholderOption /></Col>
            <Col md={6}><UniversalSearchableDropdown options={COST_BASIS} value={form.cost_basis} label="Cost Basis" onChange={(e) => set('cost_basis', e.target.value)} showIcon={false} hidePlaceholderOption /></Col>
            <Col md={4}><Form.Label>Hourly Rate</Form.Label><Form.Control type="number" value={form.hourly_rate} onChange={(e) => set('hourly_rate', e.target.value)} /></Col>
            <Col md={4}><Form.Label>Daily Rate</Form.Label><Form.Control type="number" value={form.daily_rate} onChange={(e) => set('daily_rate', e.target.value)} /></Col>
            <Col md={4}><Form.Label>Currency</Form.Label><Form.Control value={form.currency} onChange={(e) => set('currency', e.target.value)} /></Col>
            <Col md={6}><Form.Label>Effective From</Form.Label><Form.Control type="date" value={form.effective_from} onChange={(e) => set('effective_from', e.target.value)} /></Col>
            <Col md={6}><Form.Label>Effective To</Form.Label><Form.Control type="date" value={form.effective_to} onChange={(e) => set('effective_to', e.target.value)} /></Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2"><Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button><Button variant="primary" type="submit" disabled={submitting}>{submitting ? (<><Spinner size="sm" className="me-2" />Adding…</>) : 'Add'}</Button></Modal.Footer>
      </Form>
    </Modal>
  )
}

export default ResourceDetailPage
