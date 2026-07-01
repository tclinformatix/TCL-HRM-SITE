'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge, Card, CardBody, Col, Form, Modal, Row, Table } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import PageTitle from '@/components/ui/PageTitle'
import InfoAlert from '@/components/ui/InfoAlert'
import AppButton from '@/components/ui/AppButton'
import CardTabs from '@/components/ui/CardTabs'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField, DetailsFormField } from '@/components/details/DetailsCard'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { useModal } from '@/hooks/useModalView'
import useTabState from '@/hooks/useTabState'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import StatusBadge from '@/components/planning/StatusBadge'
import useModulePermissions from '@/hooks/useModulePermissions'
import useModuleUtils from '@/hooks/useModuleUtils'
import useOpt from '@/hooks/useOpt'
import { ceilTo3Decimals, formatCeil3Decimals } from '@/utils/numberFormatter'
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

  const { loading: permissionsLoading, can } = useModulePermissions('resource-planning')

  const [activeTab, setActiveTab] = useTabState('tab', 'skills')
  const [resource, setResource] = useState(null)
  const [loading, setLoading] = useState(true)
  const [apiError, setApiError] = useState(null)
  const [skills, setSkills] = useState([])
  const [rates, setRates] = useState([])
  const [skillOptions, setSkillOptions] = useState([])

  // Edit states
  const [isEditing, setIsEditing] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    resource_type: 'machine',
    status: 'active',
    capacity_per_day: '',
    is_consumable: false,
  })

  // availability
  const [availFrom, setAvailFrom] = useState(isoOffset(0))
  const [availTo, setAvailTo] = useState(isoOffset(13))
  const [availability, setAvailability] = useState(null)
  const [availLoading, setAvailLoading] = useState(false)

  const skillModal = useModal()
  const rateModal = useModal()

  const loadResource = useCallback(async () => {
    setLoading(true)
    setApiError(null)
    try {
      const d = await resourceApi.get(resourceId)
      const res = d?.data || d
      setResource(res)
      setFormData({
        name: res.name || '',
        code: res.code || '',
        resource_type: res.resource_type || 'machine',
        status: res.status || 'active',
        capacity_per_day: res.capacity_per_day !== null && res.capacity_per_day !== undefined
          ? ceilTo3Decimals(res.capacity_per_day).toFixed(3)
          : '',
        is_consumable: res.is_consumable ?? false,
      })
    }
    catch (err) {
      if (err.status === 404 || err.status === 500) {
        setApiError(err)
      } else {
        showToast(err.message || 'Failed to load resource.', 'danger')
      }
    } finally {
      setLoading(false)
    }
  }, [resourceId])

  const loadSkills = useCallback(async () => { try { const d = await resourceApi.skills(resourceId); setSkills(d?.data || d || []) } catch { /* */ } }, [resourceId])
  const loadRates = useCallback(async () => { try { const d = await resourceApi.rates(resourceId); setRates(d?.data || d || []) } catch { /* */ } }, [resourceId])

  useEffect(() => { loadResource(); loadSkills(); loadRates() }, [loadResource, loadSkills, loadRates])

  const companyId = resource?.company || searchParams.get('company_id') || ''

  useEffect(() => {
    if (companyId) {
      skillApi.list(companyId)
        .then((d) => setSkillOptions((d?.results || []).map((s) => ({ value: String(s.id), label: s.name }))))
        .catch(() => {})
    }
  }, [companyId])

  // Fetch Lookups (Utils) using useModuleUtils
  const {
    resource_type = {},
    status: statusMap = {},
  } = useModuleUtils(
    resourceApi.utils,
    {
      resource_type: { default: {}, deps: [companyId] },
      status: { default: {}, deps: [companyId] },
    },
    {
      companyId,
      setSelectedCompany: () => {},
      urlKey: 'company_id',
      skipMount: true,
    }
  )

  const resourceTypeOptions = useOpt(resource_type)
  const statusOptions = useOpt(statusMap)

  const loadAvailability = useCallback(async () => {
    setAvailLoading(true)
    try { const d = await resourceApi.availability(resourceId, availFrom, availTo); setAvailability(d?.data || d) }
    catch (err) { showToast(err.message || 'Failed to load availability.', 'danger') } finally { setAvailLoading(false) }
  }, [resourceId, availFrom, availTo])

  const refreshAvailability = async () => { try { await resourceApi.refreshAvailability(resourceId); showToast('Availability refreshed.', 'success'); loadAvailability() } catch (err) { showToast(err.message, 'danger') } }

  const removeSkill = async (rs) => { try { await resourceApi.removeSkill(resourceId, rs.id); showToast('Skill removed.', 'success'); loadSkills() } catch (err) { showToast(err.message, 'danger') } }
  const removeRate = async (r) => { try { await resourceApi.deleteRate(resourceId, r.id); showToast('Rate removed.', 'success'); loadRates() } catch (err) { showToast(err.message, 'danger') } }

  const handleFormChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleCancelEdit = () => {
    if (resource) {
      setFormData({
        name: resource.name || '',
        code: resource.code || '',
        resource_type: resource.resource_type || 'machine',
        status: resource.status || 'active',
        capacity_per_day: resource.capacity_per_day !== null && resource.capacity_per_day !== undefined
          ? ceilTo3Decimals(resource.capacity_per_day).toFixed(3)
          : '',
        is_consumable: resource.is_consumable ?? false,
      })
    }
    setIsEditing(false)
  }

  const handleSubmitEdit = async (e) => {
    if (e && typeof e.preventDefault === 'function') {
      e.preventDefault()
    }
    if (!formData.name?.trim()) {
      showToast('Name is required.', 'warning')
      return
    }

    setSubmitting(true)
    try {
      const body = {
        resource_type: formData.resource_type,
        name: formData.name.trim(),
        code: formData.code || undefined,
        status: formData.status,
        capacity_per_day: formData.capacity_per_day === '' ? null : ceilTo3Decimals(formData.capacity_per_day),
        is_consumable: !!formData.is_consumable,
      }
      await resourceApi.update(resourceId, body)
      showToast('Resource updated successfully.', 'success')
      setIsEditing(false)
      await loadResource()
    } catch (err) {
      showToast(err.message || 'Failed to update resource.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteSuccess = () => {
    router.push(`/planning-forecasting/resources${companyId ? `?company_id=${companyId}` : ''}`)
  }

  const handleBack = () => {
    router.push(`/planning-forecasting/resources${companyId ? `?company_id=${companyId}` : ''}`)
  }

  const availRows = useMemo(() => {
    if (!availability) return []
    if (Array.isArray(availability)) return availability
    if (Array.isArray(availability.days)) return availability.days
    if (availability.availability && typeof availability.availability === 'object') return Object.entries(availability.availability).map(([date, v]) => ({ date, hours: Array.isArray(v) ? v[0] : v }))
    if (typeof availability === 'object') return Object.entries(availability).filter(([k]) => /\d{4}-\d{2}-\d{2}/.test(k)).map(([date, v]) => ({ date, hours: Array.isArray(v) ? v[0] : v }))
    return []
  }, [availability])

  return (
    <PageAccessGuard featureName="resource-planning" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || loading}
        subName="Planning & Forecasting"
        title="Resource Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading Resource...'}
      >
        <PageTitle title={isEditing ? 'Edit Resource' : `Resource · ${resource?.name || ''}`} />

        <DetailsPageHeader
          record={resource}
          can={can}
          api={resourceApi}
          modelName="Resource"
          onBack={handleBack}
          isEditing={isEditing}
          setIsEditing={setIsEditing}
          submitting={submitting}
          onSubmitEdit={handleSubmitEdit}
          onCancelEdit={handleCancelEdit}
          onDeleteSuccess={handleDeleteSuccess}
          onDelete={async () => await resourceApi.remove(resourceId)}
          historyFetchData={() => resourceApi.history(resourceId)}
        />

        <DetailsCard
          title="Resource Specifications"
          isEditing={isEditing}
          editContent={
            <Form onSubmit={handleSubmitEdit}>
              <Row className="g-3">
                <DetailsFormField
                  label="Resource Name"
                  required
                  type="text"
                  value={formData.name}
                  onChange={(e) => handleFormChange('name', e.target.value)}
                />
                <DetailsFormField
                  label="Code"
                  type="text"
                  value={formData.code}
                  onChange={(e) => handleFormChange('code', e.target.value)}
                />
                <DetailsFormField label="Resource Type" required>
                  <UniversalSearchableDropdown
                    options={resourceTypeOptions}
                    value={formData.resource_type}
                    onChange={(e) => handleFormChange('resource_type', e.target.value)}
                    showIcon={false}
                    hidePlaceholderOption
                  />
                </DetailsFormField>
                <DetailsFormField label="Status" required>
                  <UniversalSearchableDropdown
                    options={statusOptions}
                    value={formData.status}
                    onChange={(e) => handleFormChange('status', e.target.value)}
                    showIcon={false}
                    hidePlaceholderOption
                  />
                </DetailsFormField>
                <DetailsFormField
                  label="Capacity / day (hrs)"
                  type="number"
                  step="0.001"
                  value={formData.capacity_per_day}
                  onChange={(e) => handleFormChange('capacity_per_day', e.target.value)}
                />
                <DetailsFormField label="Consumable" xl={3} lg={4} sm={6} className="d-flex align-items-end mt-4">
                  <Form.Group>
                    <Form.Check
                      type="switch"
                      id="res-consumable-switch"
                      label="Consumable"
                      checked={!!formData.is_consumable}
                      onChange={(e) => handleFormChange('is_consumable', e.target.checked)}
                    />
                  </Form.Group>
                </DetailsFormField>
              </Row>
            </Form>
          }
        >
          <DetailsField label="Resource Name" value={resource?.name} />
          <DetailsField label="Resource Type" value={resource?.resource_type} className="text-capitalize" />
          <DetailsField label="Resource Code" value={resource?.code} fontMonospace />
          <DetailsField label="Status" xl={3} lg={4} sm={6}>
            <StatusBadge value={resource?.status} />
          </DetailsField>
          <DetailsField label="Capacity / day" value={resource?.capacity_per_day != null ? `${ceilTo3Decimals(resource.capacity_per_day).toFixed(3)} h/day` : '—'} fontMonospace />
          <DetailsField label="Employee" value={resource?.employee_name} />
          <DetailsField label="Consumable" value={resource?.is_consumable ? 'Yes' : 'No'} />
        </DetailsCard>

        {!isEditing && (
          <Card className="border mt-3">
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
                      <thead className="bg-light-subtle">
                        <tr className="text-muted" style={{ fontSize: '0.78rem' }}>
                          <th>Type</th>
                          <th className="text-end">Hourly</th>
                          <th className="text-end">Daily</th>
                          <th>Basis</th>
                          <th>Currency</th>
                          <th>Effective</th>
                          {can.update && <th className="text-end">Actions</th>}
                        </tr>
                      </thead>
                      <tbody>
                        {rates.map((r) => (
                          <tr key={r.id}>
                            <td className="text-capitalize">{(r.rate_type || '').replace('_', ' ')}</td>
                            <td className="text-end">{r.hourly_rate != null ? formatCeil3Decimals(r.hourly_rate) : '—'}</td>
                            <td className="text-end">{r.daily_rate != null ? formatCeil3Decimals(r.daily_rate) : '—'}</td>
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
                  {availLoading ? <div className="text-muted small"><span className="spinner-border spinner-border-sm me-2" role="status" />Loading…</div> : availRows.length === 0 ? (
                    <InfoAlert variant="info" className="mb-0">No availability data. Load a date range, or refresh from the calendar/HRM source.</InfoAlert>
                  ) : (
                    <Table responsive bordered hover className="align-middle mb-0">
                      <thead className="bg-light-subtle">
                        <tr className="text-muted" style={{ fontSize: '0.78rem' }}>
                          <th>Date</th>
                          <th className="text-end">Available Hours</th>
                          <th>Reason</th>
                        </tr>
                      </thead>
                      <tbody>
                        {availRows.map((a, i) => (
                          <tr key={a.date || i}>
                            <td className="font-monospace small">{a.date ? formatDate(a.date) : '—'}</td>
                            <td className="text-end">{a.hours != null ? formatCeil3Decimals(a.hours) : (a.available_hours != null ? formatCeil3Decimals(a.available_hours) : '—')}</td>
                            <td className="text-muted small">{a.reason || a.note || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  )}
                </>
              )}
            </CardBody>
          </Card>
        )}

        <AddSkillModal show={skillModal.open} onHide={skillModal.hide} resourceId={resourceId} skillOptions={skillOptions} onSuccess={loadSkills} />
        <AddRateModal show={rateModal.open} onHide={rateModal.hide} resourceId={resourceId} onSuccess={loadRates} />
      </ModuleStateGuard>
    </PageAccessGuard>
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
        <Modal.Footer className="bg-light py-2">
          <AppButton variant="light" onClick={onHide} disabled={submitting}>Cancel</AppButton>
          <AppButton variant="primary" type="submit" loading={submitting}>Add</AppButton>
        </Modal.Footer>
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
      await resourceApi.addRate(resourceId, {
        rate_type: form.rate_type,
        currency: form.currency || 'BDT',
        hourly_rate: form.hourly_rate === '' ? null : ceilTo3Decimals(form.hourly_rate),
        daily_rate: form.daily_rate === '' ? null : ceilTo3Decimals(form.daily_rate),
        cost_basis: form.cost_basis,
        effective_from: form.effective_from || null,
        effective_to: form.effective_to || null
      })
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
            <Col md={4}>
              <Form.Label>Hourly Rate</Form.Label>
              <Form.Control
                type="number"
                step="0.001"
                value={form.hourly_rate}
                onChange={(e) => set('hourly_rate', e.target.value)}
              />
            </Col>
            <Col md={4}>
              <Form.Label>Daily Rate</Form.Label>
              <Form.Control
                type="number"
                step="0.001"
                value={form.daily_rate}
                onChange={(e) => set('daily_rate', e.target.value)}
              />
            </Col>
            <Col md={4}><Form.Label>Currency</Form.Label><Form.Control value={form.currency} onChange={(e) => set('currency', e.target.value)} /></Col>
            <Col md={6}><Form.Label>Effective From</Form.Label><Form.Control type="date" value={form.effective_from} onChange={(e) => set('effective_from', e.target.value)} /></Col>
            <Col md={6}><Form.Label>Effective To</Form.Label><Form.Control type="date" value={form.effective_to} onChange={(e) => set('effective_to', e.target.value)} /></Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <AppButton variant="light" onClick={onHide} disabled={submitting}>Cancel</AppButton>
          <AppButton variant="primary" type="submit" loading={submitting}>Add</AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default ResourceDetailPage
