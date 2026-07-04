'use client'

import { useEffect, useState } from 'react'
import { Modal, Form, Button, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { planningProfileApi } from '../../../utils/planningProfileApi'

/** Align a project to a strategic goal with a contribution weight. */
const AlignGoalModal = ({ show, onHide, projectCode, goalOptions = [], onSaved = () => {} }) => {
  const [goal, setGoal] = useState('')
  const [weight, setWeight] = useState('')
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!show) return
    setGoal('')
    setWeight('')
    setNotes('')
  }, [show])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!goal) {
      showToast('Select a strategic goal.', 'danger')
      return
    }
    setSubmitting(true)
    try {
      const saved = await planningProfileApi.alignGoal(projectCode, {
        strategic_goal: goal,
        contribution_weight: weight === '' ? null : Number(weight),
        notes: notes || '',
      })
      showToast('Goal aligned.', 'success')
      onSaved(saved?.data || saved)
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to align goal.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-18 fw-semibold text-primary d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:target-broken" />
          Align Strategic Goal
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body>
          <div className="mb-3">
            <UniversalSearchableDropdown options={goalOptions} value={goal} label="Strategic Goal" onChange={(e) => setGoal(e.target.value)} placeholder="Select goal" required showIcon={false} />
          </div>
          <div className="mb-3">
            <Form.Label>Contribution Weight</Form.Label>
            <Form.Control type="number" step="any" min="0" value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="e.g. 25" />
            <Form.Text muted>Relative contribution weight to the goal.</Form.Text>
          </div>
          <div className="mb-1">
            <Form.Label>Notes</Form.Label>
            <Form.Control as="textarea" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional notes" />
          </div>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting ? (<><Spinner size="sm" className="me-2" />Aligning…</>) : 'Align Goal'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default AlignGoalModal
