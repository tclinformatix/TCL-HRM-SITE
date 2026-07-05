'use client'

import { useEffect, useState } from 'react'
import { Button, Form, Modal, Spinner } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { schedulesApi } from '../utils/schedulesApi'
import { templateApi } from '../../../../../structure/utils/structureApi'

const InstantiateTemplateModal = ({ show, onHide, scheduleId, companyId, onSuccess }) => {
  const [templates, setTemplates] = useState([])
  const [tpl, setTpl] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!show) return
    setTpl('')
    templateApi.list(companyId)
      .then((d) => setTemplates((d?.results || []).map((t) => ({ value: String(t.id), label: t.name }))))
      .catch(() => {})
  }, [show, companyId])

  const submit = async (e) => {
    e.preventDefault()
    if (!tpl) return showToast('Select a template.', 'danger')
    setSubmitting(true)
    try {
      await schedulesApi.instantiateTemplate(scheduleId, tpl)
      showToast('Template instantiated into the WBS.', 'success')
      onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to instantiate template.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">Instantiate Template</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <UniversalSearchableDropdown
            options={templates}
            value={tpl}
            label="Template"
            onChange={(e) => setTpl(e.target.value)}
            placeholder="Select template"
            required
            showIcon={false}
          />
          <Form.Text muted>
            Materialises the template item tree into this schedule (calendar-aware dates).
          </Form.Text>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting ? (
              <>
                <Spinner size="sm" className="me-2" />Working…
              </>
            ) : 'Instantiate'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default InstantiateTemplateModal
