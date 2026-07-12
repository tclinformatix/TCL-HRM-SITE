'use client'

import { useEffect, useState } from 'react'
import { Modal, Form, Row, Col, Button, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { strategicGoalApi } from '../../../utils/structureApi'

const GOAL_STATUS = [
  { value: 'draft', label: 'Draft' },
  { value: 'active', label: 'Active' },
  { value: 'achieved', label: 'Achieved' },
  { value: 'on_hold', label: 'On Hold' },
  { value: 'cancelled', label: 'Cancelled' },
]

const GoalsModal = ({ show, onHide, companyId, record = null, portfolioOptions = [], onSuccess = () => {} }) => {
  const isEdit = Boolean(record)
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!show) return
    setForm({
      title: record?.title || '',
      target_metric: record?.target_metric || '',
      target_value: record?.target_value ?? '',
      unit: record?.unit || '',
      target_date: record?.target_date || '',
      status: record?.status || 'draft',
      portfolio: record?.portfolio ? String(record.portfolio) : '',
    })
  }, [show, record])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.title?.trim()) return showToast('Title is required.', 'danger')
    setSubmitting(true)
    try {
      const body = {
        title: form.title.trim(),
        target_metric: form.target_metric || null,
        target_value: form.target_value === '' ? null : Number(form.target_value),
        unit: form.unit || null,
        target_date: form.target_date || null,
        status: form.status,
        portfolio: form.portfolio || null,
      }
      const res = isEdit ? await strategicGoalApi.update(record.id, body) : await strategicGoalApi.create({ company: companyId, ...body })
      showToast(`Strategic Goal ${isEdit ? 'updated' : 'created'}.`, 'success')
      onSuccess(res?.data || res)
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to save strategic goal.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-18 fw-semibold text-primary d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:target-broken" />
          {isEdit ? 'Edit Strategic Goal' : 'Create Strategic Goal'}
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body>
          <div className="mb-3">
            <Form.Label>Title <span className="text-danger">*</span></Form.Label>
            <Form.Control value={form.title || ''} onChange={(e) => set('title', e.target.value)} autoFocus />
          </div>
          <Row className="g-3">
            <Col md={6}><Form.Label>Target Metric</Form.Label><Form.Control value={form.target_metric || ''} onChange={(e) => set('target_metric', e.target.value)} /></Col>
            <Col md={3}><Form.Label>Target Value</Form.Label><Form.Control type="number" value={form.target_value || ''} onChange={(e) => set('target_value', e.target.value)} /></Col>
            <Col md={3}><Form.Label>Unit</Form.Label><Form.Control value={form.unit || ''} onChange={(e) => set('unit', e.target.value)} /></Col>
            <Col md={4}><Form.Label>Target Date</Form.Label><Form.Control type="date" value={form.target_date || ''} onChange={(e) => set('target_date', e.target.value)} /></Col>
            <Col md={4}><UniversalSearchableDropdown options={GOAL_STATUS} value={form.status || 'draft'} label="Status" onChange={(e) => set('status', e.target.value)} showIcon={false} hidePlaceholderOption /></Col>
            <Col md={4}><UniversalSearchableDropdown options={portfolioOptions} value={form.portfolio || ''} label="Portfolio" onChange={(e) => set('portfolio', e.target.value)} placeholder="Optional" showIcon={false} /></Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting ? (<><Spinner size="sm" className="me-2" />Saving…</>) : isEdit ? 'Save Changes' : 'Create Strategic Goal'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default GoalsModal
