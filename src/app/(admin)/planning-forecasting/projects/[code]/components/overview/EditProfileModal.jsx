'use client'

import { useEffect, useState } from 'react'
import { Modal, Form, Row, Col, Button, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { planningProfileApi } from '../../../utils/planningProfileApi'

const PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'critical', label: 'Critical' },
]
const HEALTH_OPTIONS = [
  { value: 'green', label: 'Green — On Track' },
  { value: 'amber', label: 'Amber — At Risk' },
  { value: 'red', label: 'Red — Off Track' },
]

/**
 * Set Planning Profile (upsert). First save creates the profile, later saves update it.
 * Program/Category/Business Unit selectors are populated from company-scoped options when available.
 */
const EditProfileModal = ({
  show,
  onHide,
  projectCode,
  profile = null,
  programOptions = [],
  categoryOptions = [],
  businessUnitOptions = [],
  priorityOptions = [],
  healthOptions = [],
  onSaved = () => {},
}) => {
  const [priority, setPriority] = useState('')
  const [health, setHealth] = useState('')
  const [program, setProgram] = useState('')
  const [category, setCategory] = useState('')
  const [businessUnit, setBusinessUnit] = useState('')
  const [plannedStart, setPlannedStart] = useState('')
  const [plannedEnd, setPlannedEnd] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const activePriorityOptions = priorityOptions.length > 0 ? priorityOptions : PRIORITY_OPTIONS
  const activeHealthOptions = healthOptions.length > 0 ? healthOptions : HEALTH_OPTIONS

  useEffect(() => {
    if (!show) return
    setPriority(profile?.priority || '')
    setHealth(profile?.health || '')
    setProgram(profile?.program ? String(profile.program) : '')
    setCategory(profile?.category ? String(profile.category) : '')
    setBusinessUnit(profile?.business_unit ? String(profile.business_unit) : '')
    setPlannedStart(profile?.planned_start || '')
    setPlannedEnd(profile?.planned_end || '')
  }, [show, profile])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (plannedStart && plannedEnd && plannedEnd < plannedStart) {
      showToast('Planned end cannot be before planned start.', 'danger')
      return
    }
    setSubmitting(true)
    try {
      const body = {
        priority: priority || null,
        health: health || null,
        program: program || null,
        category: category || null,
        business_unit: businessUnit || null,
        planned_start: plannedStart || null,
        planned_end: plannedEnd || null,
      }
      const saved = await planningProfileApi.setProfile(projectCode, body)
      showToast('Planning profile saved.', 'success')
      onSaved(saved?.data || saved)
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to save profile.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered size="lg" backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-18 fw-semibold text-primary d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:settings-broken" />
          Set Planning Profile
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={6}>
              <UniversalSearchableDropdown options={activePriorityOptions} value={priority} label="Priority" onChange={(e) => setPriority(e.target.value)} placeholder="Select priority" showIcon={false} />
            </Col>
            <Col md={6}>
              <UniversalSearchableDropdown options={activeHealthOptions} value={health} label="Health (RAG)" onChange={(e) => setHealth(e.target.value)} placeholder="Select health" showIcon={false} />
            </Col>
            <Col md={6}>
              <UniversalSearchableDropdown options={programOptions} value={program} label="Program" onChange={(e) => setProgram(e.target.value)} placeholder="Select program" showIcon={false} />
            </Col>
            <Col md={6}>
              <UniversalSearchableDropdown options={categoryOptions} value={category} label="Category" onChange={(e) => setCategory(e.target.value)} placeholder="Select category" showIcon={false} />
            </Col>
            <Col md={6}>
              <UniversalSearchableDropdown options={businessUnitOptions} value={businessUnit} label="Business Unit" onChange={(e) => setBusinessUnit(e.target.value)} placeholder="Select business unit" showIcon={false} />
            </Col>
            <Col md={3}>
              <Form.Label>Planned Start</Form.Label>
              <Form.Control type="date" value={plannedStart} onChange={(e) => setPlannedStart(e.target.value)} />
            </Col>
            <Col md={3}>
              <Form.Label>Planned End</Form.Label>
              <Form.Control type="date" value={plannedEnd} onChange={(e) => setPlannedEnd(e.target.value)} />
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting ? (<><Spinner size="sm" className="me-2" />Saving…</>) : 'Save Profile'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default EditProfileModal
