'use client'

import { useEffect, useState } from 'react'
import { Modal, Form, Row, Col, Button, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { businessUnitApi, categoryApi, strategicGoalApi } from '../utils/structureApi'

const GOAL_STATUS = [
  { value: 'draft', label: 'Draft' },
  { value: 'active', label: 'Active' },
  { value: 'achieved', label: 'Achieved' },
  { value: 'on_hold', label: 'On Hold' },
  { value: 'cancelled', label: 'Cancelled' },
]

const CONFIG = {
  'business-unit': { api: businessUnitApi, title: 'Business Unit', icon: 'solar:buildings-3-broken' },
  category: { api: categoryApi, title: 'Category', icon: 'solar:widget-broken' },
  'strategic-goal': { api: strategicGoalApi, title: 'Strategic Goal', icon: 'solar:target-broken' },
}

/**
 * Generic create/edit modal for the company-scoped reference data: Business Units, Categories
 * (self-tree via parent_category) and Strategic Goals. `kind` selects fields + the API client.
 */
const ReferenceModal = ({ show, onHide, kind, companyId, record = null, categoryOptions = [], portfolioOptions = [], onSuccess = () => {} }) => {
  const cfg = CONFIG[kind]
  const isEdit = Boolean(record)
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!show) return
    setForm({
      name: record?.name || '',
      title: record?.title || '',
      code: record?.code || '',
      is_active: record?.is_active ?? true,
      parent_category: record?.parent_category ? String(record.parent_category) : '',
      description: record?.description || '',
      target_metric: record?.target_metric || '',
      target_value: record?.target_value ?? '',
      unit: record?.unit || '',
      target_date: record?.target_date || '',
      status: record?.status || 'draft',
      portfolio: record?.portfolio ? String(record.portfolio) : '',
    })
  }, [show, record])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const buildBody = () => {
    if (kind === 'business-unit') return { name: form.name.trim(), code: form.code || null, is_active: !!form.is_active }
    if (kind === 'category') return { name: form.name.trim(), code: form.code || null, parent_category: form.parent_category || null, description: form.description }
    return {
      title: form.title.trim(),
      target_metric: form.target_metric || null,
      target_value: form.target_value === '' ? null : Number(form.target_value),
      unit: form.unit || null,
      target_date: form.target_date || null,
      status: form.status,
      portfolio: form.portfolio || null,
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const requiredName = kind === 'strategic-goal' ? form.title : form.name
    if (!requiredName?.trim()) return showToast(`${kind === 'strategic-goal' ? 'Title' : 'Name'} is required.`, 'danger')
    setSubmitting(true)
    try {
      const body = buildBody()
      const res = isEdit ? await cfg.api.update(record.id, body) : await cfg.api.create({ company: companyId, ...body })
      showToast(`${cfg.title} ${isEdit ? 'updated' : 'created'}.`, 'success')
      onSuccess(res?.data || res)
      onHide()
    } catch (err) {
      showToast(err.message || `Failed to save ${cfg.title.toLowerCase()}.`, 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-18 fw-semibold text-primary d-flex align-items-center gap-2">
          <IconifyIcon icon={cfg.icon} />
          {isEdit ? `Edit ${cfg.title}` : `Create ${cfg.title}`}
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body>
          {kind === 'strategic-goal' ? (
            <>
              <div className="mb-3">
                <Form.Label>Title <span className="text-danger">*</span></Form.Label>
                <Form.Control value={form.title} onChange={(e) => set('title', e.target.value)} autoFocus />
              </div>
              <Row className="g-3">
                <Col md={6}><Form.Label>Target Metric</Form.Label><Form.Control value={form.target_metric} onChange={(e) => set('target_metric', e.target.value)} /></Col>
                <Col md={3}><Form.Label>Target Value</Form.Label><Form.Control type="number" value={form.target_value} onChange={(e) => set('target_value', e.target.value)} /></Col>
                <Col md={3}><Form.Label>Unit</Form.Label><Form.Control value={form.unit} onChange={(e) => set('unit', e.target.value)} /></Col>
                <Col md={4}><Form.Label>Target Date</Form.Label><Form.Control type="date" value={form.target_date} onChange={(e) => set('target_date', e.target.value)} /></Col>
                <Col md={4}><UniversalSearchableDropdown options={GOAL_STATUS} value={form.status} label="Status" onChange={(e) => set('status', e.target.value)} showIcon={false} hidePlaceholderOption /></Col>
                <Col md={4}><UniversalSearchableDropdown options={portfolioOptions} value={form.portfolio} label="Portfolio" onChange={(e) => set('portfolio', e.target.value)} placeholder="Optional" showIcon={false} /></Col>
              </Row>
            </>
          ) : (
            <>
              <div className="mb-3">
                <Form.Label>Name <span className="text-danger">*</span></Form.Label>
                <Form.Control value={form.name} onChange={(e) => set('name', e.target.value)} autoFocus />
              </div>
              <Row className="g-3">
                <Col md={6}><Form.Label>Code</Form.Label><Form.Control value={form.code} onChange={(e) => set('code', e.target.value)} placeholder="Optional" /></Col>
                {kind === 'category' && (
                  <Col md={6}>
                    <UniversalSearchableDropdown options={categoryOptions} value={form.parent_category} label="Parent Category" onChange={(e) => set('parent_category', e.target.value)} placeholder="None (top-level)" showIcon={false} />
                  </Col>
                )}
                {kind === 'business-unit' && (
                  <Col md={6} className="d-flex align-items-end">
                    <Form.Check type="switch" id="bu-active" label="Active" checked={!!form.is_active} onChange={(e) => set('is_active', e.target.checked)} />
                  </Col>
                )}
              </Row>
              {kind === 'category' && (
                <div className="mt-3"><Form.Label>Description</Form.Label><Form.Control as="textarea" rows={2} value={form.description} onChange={(e) => set('description', e.target.value)} /></div>
              )}
            </>
          )}
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting ? (<><Spinner size="sm" className="me-2" />Saving…</>) : isEdit ? 'Save Changes' : `Create ${cfg.title}`}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default ReferenceModal
