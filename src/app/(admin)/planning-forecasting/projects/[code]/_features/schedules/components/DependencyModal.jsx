'use client'

import { useEffect, useState } from 'react'
import { Button, Col, Form, Modal, Row, Spinner } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { dependencyApi } from '../utils/schedulesApi'

const DependencyModal = ({ show, onHide, taskOptions, depTypeOptions, onSuccess }) => {
  const [pred, setPred] = useState('')
  const [succ, setSucc] = useState('')
  const [type, setType] = useState('FS')
  const [lag, setLag] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show) {
      setPred('')
      setSucc('')
      setType('FS')
      setLag('')
    }
  }, [show])

  const submit = async (e) => {
    e.preventDefault()
    if (!pred || !succ) return showToast('Pick predecessor and successor.', 'danger')
    if (pred === succ) return showToast('A task cannot depend on itself.', 'danger')
    setSubmitting(true)
    try {
      await dependencyApi.create({
        predecessor: pred,
        successor: succ,
        dependency_type: type,
        lag_days: lag === '' ? 0 : Number(lag),
      })
      showToast('Dependency added.', 'success')
      onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to add dependency.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">Add Dependency</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <div className="mb-3">
            <UniversalSearchableDropdown
              options={taskOptions}
              value={pred}
              label="Predecessor"
              onChange={(e) => setPred(e.target.value)}
              placeholder="Select task"
              required
              showIcon={false}
            />
          </div>
          <Row className="g-3">
            <Col md={6}>
              <UniversalSearchableDropdown
                options={depTypeOptions}
                value={type}
                label="Type"
                onChange={(e) => setType(e.target.value)}
                showIcon={false}
                hidePlaceholderOption
              />
            </Col>
            <Col md={6}>
              <Form.Label>Lag (days)</Form.Label>
              <Form.Control type="number" value={lag} onChange={(e) => setLag(e.target.value)} />
            </Col>
          </Row>
          <div className="mt-3">
            <UniversalSearchableDropdown
              options={taskOptions}
              value={succ}
              label="Successor"
              onChange={(e) => setSucc(e.target.value)}
              placeholder="Select task"
              required
              showIcon={false}
            />
          </div>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting ? (
              <>
                <Spinner size="sm" className="me-2" />Adding…
              </>
            ) : 'Add Dependency'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default DependencyModal
