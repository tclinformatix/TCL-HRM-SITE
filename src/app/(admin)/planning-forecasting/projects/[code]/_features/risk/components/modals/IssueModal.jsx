'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import { useEffect, useState } from 'react'
import { Col, Form, Modal, Row } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import ModalFooter from '@/components/ui/ModalFooter'
import useOpt from '@/hooks/useOpt'
import { issueApi } from '../../utils/riskApi'

export default function IssueModal({
  show,
  onHide,
  projectCode,
  record,
  onSuccess,
}) {
  const isEdit = Boolean(record)
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [utilsData, setUtilsData] = useState(null)

  const severityOptions = useOpt(utilsData?.issue_levels)
  const priorityOptions = useOpt(utilsData?.priority)
  const statusOptions = useOpt(utilsData?.status)

  useEffect(() => {
    if (!show) return
    setForm({
      title: record?.title || '',
      description: record?.description || '',
      severity: record?.severity || 'low',
      priority: record?.priority || 'medium',
      status: record?.status || 'open',
      due_date: record?.due_date || '',
    })
  }, [show, record])

  useEffect(() => {
    if (!show) return
    const loadUtils = async () => {
      try {
        const u = await issueApi.utils(projectCode)
        setUtilsData(u)
      } catch (err) {
        console.error('Failed to load issue utils', err)
      }
    }
    loadUtils()
  }, [show, projectCode])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.title?.trim()) return showToast('Title is required.', 'danger')

    setSubmitting(true)
    try {
      const body = {
        title: form.title.trim(),
        description: form.description || '',
        severity: form.severity || 'low',
        priority: form.priority || 'medium',
        status: form.status || 'open',
        due_date: form.due_date || null,
      }
      if (isEdit) {
        await issueApi.update(record.id, body)
      } else {
        await issueApi.create({
          level: 'project',
          project: projectCode,
          ...body,
        })
      }
      showToast(`Issue ${isEdit ? 'updated' : 'created'}.`, 'success')
      onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to save issue.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">
          {isEdit ? 'Edit Issue' : 'New Issue'}
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <div className="mb-3">
            <Form.Label>Title <span className="text-danger">*</span></Form.Label>
            <Form.Control value={form.title || ''} onChange={(e) => set('title', e.target.value)} autoFocus />
          </div>
          <Row className="g-3">
            <Col md={6}>
              <UniversalSearchableDropdown
                options={severityOptions}
                value={form.severity || ''}
                label="Severity"
                onChange={(e) => set('severity', e.target.value)}
                showIcon={false}
                hidePlaceholderOption
              />
            </Col>
            <Col md={6}>
              <UniversalSearchableDropdown
                options={priorityOptions}
                value={form.priority || ''}
                label="Priority"
                onChange={(e) => set('priority', e.target.value)}
                showIcon={false}
                hidePlaceholderOption
              />
            </Col>
            <Col md={6}>
              <UniversalSearchableDropdown
                options={statusOptions}
                value={form.status || ''}
                label="Status"
                onChange={(e) => set('status', e.target.value)}
                showIcon={false}
                hidePlaceholderOption
              />
            </Col>
            <Col md={6}>
              <Form.Label>Due Date</Form.Label>
              <UniversalDatePicker type="date" value={form.due_date || ''} onChange={(e) => set('due_date', e.target.value)} />
            </Col>
            <Col md={12}>
              <Form.Label>Description</Form.Label>
              <Form.Control as="textarea" rows={2} value={form.description || ''} onChange={(e) => set('description', e.target.value)} />
            </Col>
          </Row>
        </Modal.Body>
        <ModalFooter
          onCancel={onHide}
          submitLabel={isEdit ? 'Save' : 'Create'}
          submitting={submitting}
        />
      </Form>
    </Modal>
  )
}


