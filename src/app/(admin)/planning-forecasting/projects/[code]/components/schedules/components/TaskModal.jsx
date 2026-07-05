'use client'

import { useEffect, useState } from 'react'
import { Button, Col, Form, Modal, Row, Spinner } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { taskApi } from '../utils/schedulesApi'

const TaskModal = ({ show, onHide, scheduleId, record, parent, taskOptions, taskTypeOptions, onSuccess }) => {
  const isEdit = Boolean(record)
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!show) return
    setForm({
      task_name: record?.task_name || '',
      task_type: record?.task_type || 'activity',
      parent_task: record?.parent_task ? String(record.parent_task) : parent ? String(parent.id) : '',
      planned_start: record?.planned_start || '',
      planned_duration_days: record?.planned_duration_days ?? '',
      weight: record?.weight ?? '',
      budget_at_completion: record?.budget_at_completion ?? '',
      is_milestone: record?.is_milestone ?? false,
    })
  }, [show, record, parent])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.task_name?.trim()) return showToast('Task name is required.', 'danger')
    setSubmitting(true)
    try {
      const body = {
        task_name: form.task_name.trim(),
        task_type: form.task_type,
        parent_task: form.parent_task || null,
        planned_start: form.planned_start || null,
        planned_duration_days: form.planned_duration_days === '' ? null : Number(form.planned_duration_days),
        weight: form.weight === '' ? null : Number(form.weight),
        budget_at_completion: form.budget_at_completion === '' ? null : Number(form.budget_at_completion),
        is_milestone: form.task_type === 'milestone' ? true : !!form.is_milestone,
      }
      if (isEdit) {
        await taskApi.update(record.id, body)
      } else {
        await taskApi.create({ schedule: scheduleId, ...body })
      }
      showToast(`Task ${isEdit ? 'updated' : 'created'}.`, 'success')
      onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to save task.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const isSummary = form.task_type === 'summary'

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static" size="lg">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">{isEdit ? 'Edit Task' : 'Add Task'}</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={8}>
              <Form.Label>Task Name <span className="text-danger">*</span></Form.Label>
              <Form.Control value={form.task_name || ''} onChange={(e) => set('task_name', e.target.value)} autoFocus />
            </Col>
            <Col md={4}>
              <UniversalSearchableDropdown
                options={taskTypeOptions}
                value={form.task_type}
                label="Type"
                onChange={(e) => set('task_type', e.target.value)}
                showIcon={false}
                hidePlaceholderOption
              />
            </Col>
            <Col md={6}>
              <UniversalSearchableDropdown
                options={taskOptions.filter((o) => o.value !== String(record?.id))}
                value={form.parent_task}
                label="Parent Task"
                onChange={(e) => set('parent_task', e.target.value)}
                placeholder="None (top-level)"
                showIcon={false}
                disabled={!isEdit && Boolean(parent)}
              />
            </Col>
            <Col md={3}>
              <Form.Label>Planned Start</Form.Label>
              <Form.Control type="date" value={form.planned_start || ''} disabled={isSummary} onChange={(e) => set('planned_start', e.target.value)} />
            </Col>
            <Col md={3}>
              <Form.Label>Duration (days)</Form.Label>
              <Form.Control type="number" min="0" value={form.planned_duration_days ?? ''} disabled={isSummary} onChange={(e) => set('planned_duration_days', e.target.value)} />
            </Col>
            <Col md={4}>
              <Form.Label>Weight</Form.Label>
              <Form.Control type="number" value={form.weight ?? ''} onChange={(e) => set('weight', e.target.value)} />
            </Col>
            <Col md={4}>
              <Form.Label>Budget at Completion</Form.Label>
              <Form.Control type="number" value={form.budget_at_completion ?? ''} onChange={(e) => set('budget_at_completion', e.target.value)} />
            </Col>
          </Row>
          {isSummary && <Form.Text className="text-muted mt-2 d-block">Summary tasks roll up dates/progress from their children automatically.</Form.Text>}
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting ? (
              <>
                <Spinner size="sm" className="me-2" />Saving…
              </>
            ) : isEdit ? 'Save' : 'Add'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default TaskModal
