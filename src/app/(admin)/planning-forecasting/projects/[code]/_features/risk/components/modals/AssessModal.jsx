'use client'

import { useEffect, useState } from 'react'
import { Button, Col, Form, Modal, Row, Spinner, Badge } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { riskApi } from '../../utils/riskApi'

const scoreVariant = (s) => (s >= 15 ? 'danger' : s >= 8 ? 'warning' : s > 0 ? 'success' : 'secondary')

export default function AssessModal({
  show,
  onHide,
  risk,
  onSuccess,
  probabilityLevelOptions,
  impactLevelOptions,
}) {
  const [p, setP] = useState('3')
  const [i, setI] = useState('3')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show && risk) {
      setP(String(risk.probability_level || 3))
      setI(String(risk.impact_level || 3))
    }
  }, [show, risk])

  const submit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await riskApi.assess(risk.id, { probability_level: Number(p), impact_level: Number(i) })
      showToast('Risk assessed.', 'success')
      onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to assess.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">Assess Risk</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={6}>
              <UniversalSearchableDropdown
                options={probabilityLevelOptions}
                value={p}
                label="Probability"
                onChange={(e) => setP(e.target.value)}
                showIcon={false}
                hidePlaceholderOption
              />
            </Col>
            <Col md={6}>
              <UniversalSearchableDropdown
                options={impactLevelOptions}
                value={i}
                label="Impact"
                onChange={(e) => setI(e.target.value)}
                showIcon={false}
                hidePlaceholderOption
              />
            </Col>
          </Row>
          <div className="mt-2 text-muted small">
            Score: <Badge bg={scoreVariant(Number(p) * Number(i))}>{Number(p) * Number(i)}</Badge>
          </div>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting ? <><Spinner size="sm" className="me-2" />Saving…</> : 'Assess'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}
