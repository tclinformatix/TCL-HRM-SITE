'use client'

import { useEffect, useState } from 'react'
import { Modal, Form, Button, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { programApi } from '../../../utils/structureApi'

/**
 * Attach a company project to a program. Rejects projects already in another program with the
 * backend's clear message ("Project is already attached to this program." / one-program rule).
 */
const AttachProjectModal = ({ show, onHide, program, projectOptions = [], onSuccess = () => {} }) => {
  const [projectCode, setProjectCode] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show) setProjectCode('')
  }, [show])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!projectCode) return showToast('Select a project.', 'danger')
    setSubmitting(true)
    try {
      await programApi.attachProject(program.id, projectCode)
      showToast('Project attached.', 'success')
      onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to attach project.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-18 fw-semibold text-primary d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:link-broken" />
          Attach Project {program?.name ? `to ${program.name}` : ''}
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body>
          <UniversalSearchableDropdown
            options={projectOptions}
            value={projectCode}
            label="Project"
            onChange={(e) => setProjectCode(e.target.value)}
            placeholder="Select a project"
            required
            showIcon={false}
          />
          <Form.Text muted>A project can belong to at most one program.</Form.Text>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting ? (<><Spinner size="sm" className="me-2" />Attaching…</>) : 'Attach Project'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default AttachProjectModal
