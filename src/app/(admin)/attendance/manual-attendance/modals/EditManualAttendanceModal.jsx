'use client'

import React, { useState, useEffect } from 'react'
import { Row, Col, Form } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { manualAttendanceApi } from '../utils/manualAttendanceApi'

const statusOptions = [
  { value: 'present', label: 'Present' },
  { value: 'absent', label: 'Absent' },
  { value: 'late', label: 'Late' },
  { value: 'half day', label: 'Half Day' },
  { value: 'on leave', label: 'On Leave' },
  { value: 'exchanged leave', label: 'Exchanged Leave' },
  { value: 'holiday', label: 'Holiday' },
]

const EditManualAttendanceModal = ({
  show,
  onHide,
  onSubmit,
  record = null,
  companyId = '',
  submitting = false,
}) => {
  const [formData, setFormData] = useState({
    status: 'present',
    check_in_time: '',
    check_out_time: '',
    check_in_location: '',
    check_out_location: '',
    manually_attendance_notes: '',
    leave_id: '',
    notes: '', // Audit note / Reason for edit
  })

  const [leaveTypes, setLeaveTypes] = useState([])

  useEffect(() => {
    if (show && record) {
      // Set form state based on selected record.
      // Parse check in/out time to HH:MM format if they contain seconds.
      const parseTime = (timeStr) => {
        if (!timeStr) return ''
        const parts = timeStr.split(':')
        if (parts.length >= 2) {
          return `${parts[0]}:${parts[1]}`
        }
        return timeStr
      }

      setFormData({
        status: record.status || 'present',
        check_in_time: parseTime(record.check_in_time),
        check_out_time: parseTime(record.check_out_time),
        check_in_location: record.check_in_location || '',
        check_out_location: record.check_out_location || '',
        manually_attendance_notes: record.manually_attendance_notes || '',
        leave_id: record.original_leave_id || record.leave_id || '',
        notes: '',
      })
    }
  }, [show, record])

  useEffect(() => {
    if (show && companyId && (formData.status === 'on leave' || record?.status === 'on leave')) {
      manualAttendanceApi
        .getUtils({ company_id: companyId, leave: 'true' })
        .then((res) => {
          setLeaveTypes(
            (res?.leave?.results || []).map((policy) => ({
              value: policy.id,
              label: policy.leave_type || '',
            }))
          )
        })
        .catch((err) => console.error('Error loading leave types:', err))
    }
  }, [show, companyId, formData.status, record?.status])

  const handleStatusChange = (status) => {
    setFormData((prev) => {
      const updates = { status }
      if (['absent', 'holiday', 'on leave'].includes(status)) {
        updates.check_in_time = ''
        updates.check_out_time = ''
        updates.check_in_location = ''
        updates.check_out_location = ''
      } else {
        // If transitioning back to a state that requires time, restore defaults from record or standard time.
        const origTimeRequired = !['absent', 'holiday', 'on leave'].includes(record.status)
        updates.check_in_time = prev.check_in_time || (origTimeRequired ? record.check_in_time : '09:00')
        updates.check_out_time = prev.check_out_time || (origTimeRequired ? record.check_out_time : '18:00')
        updates.check_in_location = prev.check_in_location || record.check_in_location || 'Manual Entry'
        updates.check_out_location = prev.check_out_location || record.check_out_location || 'Manual Entry'
      }
      if (status !== 'on leave') {
        updates.leave_id = ''
      }
      return { ...prev, ...updates }
    })
  }

  const formatTimeForAPI = (timeStr) => {
    if (!timeStr) return null
    if (timeStr.split(':').length === 2) {
      return `${timeStr}:00`
    }
    return timeStr
  }

  const handleSubmit = (e) => {
    if (e?.preventDefault) e.preventDefault()
    if (!record) return

    const payload = {
      employee_id: record.employee_id,
      date: record.date || record.selectedDate, // Ensure we pass the record date correctly
      status: formData.status,
      check_in_time: formatTimeForAPI(formData.check_in_time),
      check_out_time: formatTimeForAPI(formData.check_out_time),
      check_in_location: formData.check_in_location || null,
      check_out_location: formData.check_out_location || null,
      manually_attendance_notes: formData.manually_attendance_notes || null,
      notes: formData.notes || null,
    }

    const originalStatus = record.status
    const originalLeaveId = record.original_leave_id || record.leave_id

    if (originalStatus === 'on leave' && formData.status !== 'on leave') {
      payload.old_leave_id = originalLeaveId ? Number(originalLeaveId) : null
    } else if (originalStatus !== 'on leave' && formData.status === 'on leave') {
      payload.new_leave_id = formData.leave_id ? Number(formData.leave_id) : null
    } else if (originalStatus === 'on leave' && formData.status === 'on leave') {
      payload.old_leave_id = originalLeaveId ? Number(originalLeaveId) : null
      payload.new_leave_id = formData.leave_id ? Number(formData.leave_id) : null
    }

    onSubmit(payload)
  }

  const isTimeFieldsRequired = !['absent', 'holiday', 'on leave'].includes(formData.status)
  const submitDisabled =
    (formData.status === 'on leave' && !formData.leave_id) ||
    (isTimeFieldsRequired && (!formData.check_in_time || !formData.check_out_time))

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Edit Manual Attendance"
      size="lg"
      onSubmit={handleSubmit}
      submitLabel="Save Changes"
      submitting={submitting}
      submitDisabled={submitDisabled}
    >
      {record && (
        <Row className="g-3">
          <Col md={6}>
            <Form.Group>
              <Form.Label>Employee</Form.Label>
              <Form.Control
                type="text"
                value={`${record.employee_id} - ${record.employee_name}`}
                disabled
              />
            </Form.Group>
          </Col>

          <Col md={6}>
            <Form.Group>
              <Form.Label>Date</Form.Label>
              <Form.Control type="date" value={record.date || record.selectedDate} disabled />
            </Form.Group>
          </Col>

          <Col md={6}>
            <Form.Group>
              <Form.Label>Status <span className="text-danger">*</span></Form.Label>
              <UniversalSearchableDropdown
                options={statusOptions}
                value={formData.status}
                onChange={(e) => handleStatusChange(e.target.value)}
                placeholder="Select Status"
                showIcon={false}
                name="status"
              />
            </Form.Group>
          </Col>

          {formData.status === 'on leave' && (
            <Col md={6}>
              <Form.Group>
                <Form.Label>Leave Type <span className="text-danger">*</span></Form.Label>
                <UniversalSearchableDropdown
                  options={leaveTypes}
                  value={formData.leave_id}
                  onChange={(e) => setFormData((prev) => ({ ...prev, leave_id: e.target.value }))}
                  placeholder="Select Leave Type"
                  showIcon={false}
                  name="leave_id"
                />
              </Form.Group>
            </Col>
          )}

          {isTimeFieldsRequired && (
            <>
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Check In Time <span className="text-danger">*</span></Form.Label>
                  <Form.Control
                    type="time"
                    value={formData.check_in_time}
                    onChange={(e) => setFormData((prev) => ({ ...prev, check_in_time: e.target.value }))}
                    required
                  />
                </Form.Group>
              </Col>

              <Col md={6}>
                <Form.Group>
                  <Form.Label>Check Out Time <span className="text-danger">*</span></Form.Label>
                  <Form.Control
                    type="time"
                    value={formData.check_out_time}
                    onChange={(e) => setFormData((prev) => ({ ...prev, check_out_time: e.target.value }))}
                    required
                  />
                </Form.Group>
              </Col>

              <Col md={6}>
                <Form.Group>
                  <Form.Label>Check In Location</Form.Label>
                  <Form.Control
                    type="text"
                    value={formData.check_in_location}
                    onChange={(e) => setFormData((prev) => ({ ...prev, check_in_location: e.target.value }))}
                    placeholder="e.g. Manual Entry"
                  />
                </Form.Group>
              </Col>

              <Col md={6}>
                <Form.Group>
                  <Form.Label>Check Out Location</Form.Label>
                  <Form.Control
                    type="text"
                    value={formData.check_out_location}
                    onChange={(e) => setFormData((prev) => ({ ...prev, check_out_location: e.target.value }))}
                    placeholder="e.g. Manual Entry"
                  />
                </Form.Group>
              </Col>
            </>
          )}

          <Col md={12}>
            <Form.Group>
              <Form.Label>Remarks</Form.Label>
              <Form.Control
                as="textarea"
                rows={2}
                value={formData.manually_attendance_notes}
                onChange={(e) => setFormData((prev) => ({ ...prev, manually_attendance_notes: e.target.value }))}
                placeholder="Enter remarks..."
              />
            </Form.Group>
          </Col>

          <Col md={12}>
            <Form.Group>
              <Form.Label>Reason for Edit (Audit Log)</Form.Label>
              <Form.Control
                as="textarea"
                rows={2}
                value={formData.notes}
                onChange={(e) => setFormData((prev) => ({ ...prev, notes: e.target.value }))}
                placeholder="Why are you editing this record? (Optional)"
              />
            </Form.Group>
          </Col>
        </Row>
      )}
    </AppModal>
  )
}

export default EditManualAttendanceModal
