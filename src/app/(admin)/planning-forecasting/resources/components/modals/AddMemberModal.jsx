'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import { useState, useEffect } from 'react'
import { Modal, Form, Row, Col } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { teamApi } from '../../utils/resourceApi'

export default function AddMemberModal({
  show,
  onHide,
  detail,
  resourceOptions,
  onSuccess,
}) {
  const [form, setForm] = useState({
    resource: '',
    role_in_team: '',
    allocation_default: '100',
    active_from: '',
    active_to: '',
  })
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show) {
      setForm({
        resource: '',
        role_in_team: '',
        allocation_default: '100',
        active_from: '',
        active_to: '',
      })
    }
  }, [show])

  if (!detail) return null

  const submit = async (e) => {
    e.preventDefault()
    if (!form.resource) return showToast('Select a resource.', 'danger')
    setSubmitting(true)
    try {
      const payload = {
        resource: form.resource,
        role_in_team: form.role_in_team || null,
        allocation_default: Number(form.allocation_default || 100),
        active_from: form.active_from || null,
        active_to: form.active_to || null,
      }
      await teamApi.addMember(detail.id, payload)
      showToast('Member added.', 'success')
      onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to add member.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      show={show}
      onHide={onHide}
      centered
      backdrop="static"
      size="md"
    >
      <Modal.Header className="d-flex justify-content-between align-items-center">
        <Modal.Title className="fs-16 fw-semibold text-primary d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:user-plus-broken" />
          Add Member · {detail.name}
        </Modal.Title>
        <AppButton
          variant="soft-secondary"
          size="sm"
          icon="solar:close-circle-broken"
          onClick={onHide}
          title="Close"
        />
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body className="p-3">
          <Row className="g-3">
            <Col md={12}>
              <Form.Label className="fs-12 text-muted mb-1">Resource <span className="text-danger">*</span></Form.Label>
              <UniversalSearchableDropdown
                options={resourceOptions}
                value={form.resource ?? ''}
                onChange={(e) => setForm(prev => ({ ...prev, resource: e.target.value }))}
                placeholder="Select resource..."
                showIcon={false}
                compact
              />
            </Col>
            <Col md={12}>
              <Form.Label className="fs-12 text-muted mb-1">Role in Team</Form.Label>
              <Form.Control
                value={form.role_in_team ?? ''}
                onChange={(e) => setForm(prev => ({ ...prev, role_in_team: e.target.value }))}
                placeholder="e.g. Site Engineer"
              />
            </Col>
            <Col md={4}>
              <Form.Label className="fs-12 text-muted mb-1">Allocation (%) <span className="text-danger">*</span></Form.Label>
              <Form.Control
                type="number"
                min="0"
                max="100"
                step="1"
                value={form.allocation_default ?? ''}
                onChange={(e) => setForm(prev => ({ ...prev, allocation_default: e.target.value }))}
              />
            </Col>
            <Col md={4}>
              <Form.Label className="fs-12 text-muted mb-1">Active From</Form.Label>
              <UniversalDatePicker
                type="date"
                value={form.active_from ?? ''}
                onChange={(e) => setForm(prev => ({ ...prev, active_from: e.target.value }))}
              />
            </Col>
            <Col md={4}>
              <Form.Label className="fs-12 text-muted mb-1">Active To</Form.Label>
              <UniversalDatePicker
                type="date"
                value={form.active_to ?? ''}
                onChange={(e) => setForm(prev => ({ ...prev, active_to: e.target.value }))}
              />
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <AppButton
            variant="light"
            onClick={onHide}
            disabled={submitting}
          >
            Cancel
          </AppButton>
          <AppButton
            variant="primary"
            type="submit"
            loading={submitting}
            disabled={!form.resource || !form.allocation_default}
          >
            Add Member
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}
