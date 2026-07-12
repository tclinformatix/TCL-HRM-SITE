'use client'

import { useEffect, useState } from 'react'
import { Modal, Form } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import ModalFooter from '@/components/ui/ModalFooter'
import { showToast } from '@/utils/toast'
import { programApi } from '../../../utils/structureApi'

import useModuleUtils from '@/hooks/useModuleUtils'

/**
 * Attach a company project to a program. Rejects projects already in another program with the
 * backend's clear message ("Project is already attached to this program." / one-program rule).
 */
const AttachProjectModal = ({ show, onHide, program, companyId, onSuccess = () => {} }) => {
  const [projectCode, setProjectCode] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const {
    fetchProjects,
  } = useModuleUtils(
    programApi.utils,
    {
      projects: {
        default: {},
        deps: [show, companyId],
        paginated: true,
      },
    },
    {
 skipMount: true,
companyId,
useParamsObject: true 
}
  )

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
            fetchOptions={fetchProjects}
            value={projectCode}
            label="Project"
            onChange={(e) => setProjectCode(e.target.value)}
            placeholder="Select a project"
            required
            showIcon={false}
            valueKey="project_code"
            labelKey="{project_name} ({project_code})"
          />
          <Form.Text muted>A project can belong to at most one program.</Form.Text>
        </Modal.Body>
        <ModalFooter
          onCancel={onHide}
          cancelVariant="light"
          submitLabel="Attach Project"
          submitting={submitting}
        />
      </Form>
    </Modal>
  )
}

export default AttachProjectModal
