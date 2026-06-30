'use client'

import { useEffect, useState } from 'react'
import { Modal, Form, Row, Col, Button, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { programApi } from '../utils/structureApi'

const STATUS_OPTIONS = [
  { value: 'draft', label: 'Draft' },
  { value: 'active', label: 'Active' },
  { value: 'on_hold', label: 'On Hold' },
  { value: 'closed', label: 'Closed' },
  { value: 'archived', label: 'Archived' },
]

/**
 * Create / Edit Program. Pass `record` to edit. `portfolioOptions` lets the user place the program
 * under a portfolio (optional). `defaultPortfolio` pre-selects when adding from a portfolio node.
 */
const CreateProgramModal = ({ show, onHide, companyId, record = null, portfolioOptions = [], defaultPortfolio = '', onSuccess = () => {} }) => {
  const isEdit = Boolean(record)
  const [name, setName] = useState('')
  const [portfolio, setPortfolio] = useState('')
  const [status, setStatus] = useState('draft')
  const [strategicIntent, setStrategicIntent] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!show) return
    setName(record?.name || '')
    setPortfolio(record?.portfolio ? String(record.portfolio) : (defaultPortfolio ? String(defaultPortfolio) : ''))
    setStatus(record?.status || 'draft')
    setStrategicIntent(record?.strategic_intent || '')
  }, [show, record, defaultPortfolio])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!name.trim()) return showToast('Name is required.', 'danger')
    setSubmitting(true)
    try {
      const body = { name: name.trim(), portfolio: portfolio || null, status, strategic_intent: strategicIntent }
      let res
      if (isEdit) res = await programApi.update(record.id, body)
      else res = await programApi.create({ company: companyId, ...body })
      showToast(`Program ${isEdit ? 'updated' : 'created'}.`, 'success')
      onSuccess(res?.data || res)
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to save program.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-18 fw-semibold text-primary d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:folder-broken" />
          {isEdit ? 'Edit Program' : 'Create Program'}
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body>
          <div className="mb-3">
            <Form.Label>Name <span className="text-danger">*</span></Form.Label>
            <Form.Control value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Bridges 2026" autoFocus />
          </div>
          <Row className="g-3">
            <Col md={6}>
              <UniversalSearchableDropdown options={portfolioOptions} value={portfolio} label="Portfolio" onChange={(e) => setPortfolio(e.target.value)} placeholder="Unassigned" showIcon={false} />
            </Col>
            <Col md={6}>
              <UniversalSearchableDropdown options={STATUS_OPTIONS} value={status} label="Status" onChange={(e) => setStatus(e.target.value)} showIcon={false} hidePlaceholderOption />
            </Col>
          </Row>
          <div className="mt-3">
            <Form.Label>Strategic Intent</Form.Label>
            <Form.Control as="textarea" rows={2} value={strategicIntent} onChange={(e) => setStrategicIntent(e.target.value)} />
          </div>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting ? (<><Spinner size="sm" className="me-2" />Saving…</>) : isEdit ? 'Save Changes' : 'Create Program'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default CreateProgramModal
