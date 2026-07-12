'use client'

import { useEffect, useState } from 'react'
import { Modal, Form, Row, Col, Button, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { calendarApi } from '../utils/calendarApi'

const TYPE_OPTIONS = [
  {
 value: 'standard',
label: 'Standard' 
},
  {
 value: 'shift',
label: 'Shift' 
},
  {
 value: 'project',
label: 'Project' 
},
]

/** Create / Edit Calendar. Setting is_default demotes any other default for the company. */
const CreateCalendarModal = ({ show, onHide, companyId, record = null, onSuccess = () => {} }) => {
  const isEdit = Boolean(record)
  const [name, setName] = useState('')
  const [calendarType, setCalendarType] = useState('standard')
  const [timezone, setTimezone] = useState('Asia/Dhaka')
  const [isDefault, setIsDefault] = useState(false)
  const [description, setDescription] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!show) return
    setName(record?.name || '')
    setCalendarType(record?.calendar_type || 'standard')
    setTimezone(record?.timezone || 'Asia/Dhaka')
    setIsDefault(record?.is_default ?? false)
    setDescription(record?.description || '')
  }, [show, record])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!name.trim()) return showToast('Name is required.', 'danger')
    setSubmitting(true)
    try {
      const body = {
 name: name.trim(),
calendar_type: calendarType,
timezone: timezone || 'Asia/Dhaka',
is_default: !!isDefault,
description 
}
      const res = isEdit ? await calendarApi.update(record.id, body) : await calendarApi.create({
 company: companyId,
...body 
})
      showToast(`Calendar ${isEdit ? 'updated' : 'created'}.`, 'success')
      onSuccess(res?.data || res)
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to save calendar.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-18 fw-semibold text-primary d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:calendar-broken" />
          {isEdit ? 'Edit Calendar' : 'Create Calendar'}
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body>
          <div className="mb-3">
            <Form.Label>Name <span className="text-danger">*</span></Form.Label>
            <Form.Control value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Site 6-day" autoFocus />
          </div>
          <Row className="g-3">
            <Col md={6}>
              <UniversalSearchableDropdown options={TYPE_OPTIONS} value={calendarType} label="Type" onChange={(e) => setCalendarType(e.target.value)} showIcon={false} hidePlaceholderOption />
            </Col>
            <Col md={6}>
              <Form.Label>Timezone</Form.Label>
              <Form.Control value={timezone} onChange={(e) => setTimezone(e.target.value)} placeholder="Asia/Dhaka" />
            </Col>
          </Row>
          <div className="mt-3">
            <Form.Check type="switch" id="cal-default" label="Set as company default (demotes the current default)" checked={isDefault} onChange={(e) => setIsDefault(e.target.checked)} />
          </div>
          <div className="mt-3">
            <Form.Label>Description</Form.Label>
            <Form.Control as="textarea" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting ? (<><Spinner size="sm" className="me-2" />Saving…</>) : isEdit ? 'Save Changes' : 'Create Calendar'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default CreateCalendarModal
