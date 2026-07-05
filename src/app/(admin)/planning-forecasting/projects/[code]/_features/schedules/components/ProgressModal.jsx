'use client'

import { useEffect, useState } from 'react'
import { Button, Col, Form, Modal, Row, Spinner } from 'react-bootstrap'
import { showToast } from '@/utils/toast'
import { taskApi } from '../utils/schedulesApi'

const ProgressModal = ({ show, onHide, task, onSuccess }) => {
  const [logDate, setLogDate] = useState('')
  const [pct, setPct] = useState('')
  const [remarks, setRemarks] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show) {
      setLogDate(new Date().toISOString().slice(0, 10))
      setPct(String(task?.progress_percentage ?? ''))
      setRemarks('')
    }
  }, [show, task])

  const submit = async (e) => {
    e.preventDefault()
    if (pct === '') return showToast('Enter a progress %.', 'danger')
    setSubmitting(true)
    try {
      await taskApi.logProgress(task.id, {
        log_date: logDate,
        progress_percentage: Number(pct),
        remarks,
      })
      showToast('Progress logged.', 'success')
      onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to log progress.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">Log Progress · {task?.task_name}</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={6}>
              <Form.Label>Log Date</Form.Label>
              <Form.Control type="date" value={logDate} onChange={(e) => setLogDate(e.target.value)} />
            </Col>
            <Col md={6}>
              <Form.Label>Progress %</Form.Label>
              <Form.Control type="number" min="0" max="100" value={pct} onChange={(e) => setPct(e.target.value)} />
            </Col>
            <Col md={12}>
              <Form.Label>Remarks</Form.Label>
              <Form.Control as="textarea" rows={2} value={remarks} onChange={(e) => setRemarks(e.target.value)} />
            </Col>
          </Row>
          <Form.Text className="text-muted mt-2 d-block">
            ≥100% marks the task completed; &gt;0% marks it in-progress. Rolls up to parents.
          </Form.Text>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting ? (
              <>
                <Spinner size="sm" className="me-2" />Saving…
              </>
            ) : 'Log Progress'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default ProgressModal
