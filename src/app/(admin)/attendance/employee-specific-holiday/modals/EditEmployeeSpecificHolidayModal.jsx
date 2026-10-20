'use client'

import React, { useState, useEffect } from 'react'
import { Row, Col, Form } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import { guideAnchor } from '@/guidance/anchor'

const EditEmployeeSpecificHolidayModal = ({
  show,
  onHide,
  onSubmit,
  record,
  dayChoices = [],
  submitting = false,
}) => {
  const [formData, setFormData] = useState({
    employee: '',
    holiday_days: []
  })
  const [formErrors, setFormErrors] = useState({})

  useEffect(() => {
    if (show && record) {
      setFormData({
        employee: record.employee || '',
        holiday_days: Array.isArray(record.holiday_days) ? record.holiday_days : []
      })
      setFormErrors({})
    }
  }, [show, record])

  const handleDayToggle = (day) => {
    setFormData(prev => {
      const currentDays = prev.holiday_days || []
      const newDays = currentDays.includes(day)
        ? currentDays.filter(d => d !== day)
        : [...currentDays, day]
      return { ...prev, holiday_days: newDays }
    })
    if (formErrors.holiday_days) {
      setFormErrors(prev => ({ ...prev, holiday_days: '' }))
    }
  }

  const validateForm = () => {
    const errors = {}
    if (!formData.holiday_days || formData.holiday_days.length === 0) {
      errors.holiday_days = 'At least one holiday day must be selected'
    }
    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmit = (e) => {
    if (e?.preventDefault) e.preventDefault()
    if (!validateForm()) return
    onSubmit(formData)
  }

  return (
    <AppModal
      guideId="holiday.employee.edit"
      show={show}
      onHide={onHide}
      title="Edit Employee Specific Holiday"
      size="lg"
      onSubmit={handleSubmit}
      submitLabel="Update Holiday"
      submitting={submitting}
    >
      <Row className="g-3">
        <Col md={12} {...guideAnchor('holiday.employee.edit.field.employee')}>
          <Form.Group>
            <Form.Label>Employee</Form.Label>
            <Form.Control
              type="text"
              value={record ? `${record.employee_details?.employee_name || ''} (ID: ${record.employee || ''})` : ''}
              disabled
            />
          </Form.Group>
        </Col>

        <Col md={12} {...guideAnchor('holiday.employee.edit.field.holiday_days')}>
          <Form.Group>
            <Form.Label>Holiday Days <span className="text-danger">*</span></Form.Label>
            {formErrors.holiday_days && (
              <div className="text-danger mb-2 fs-12">{formErrors.holiday_days}</div>
            )}
            <Row>
              {dayChoices.map(day => (
                <Col key={day.value} xs={6} md={3} className="mb-2">
                  <Form.Check
                    type="checkbox"
                    id={`edit-day-${day.value}`}
                    checked={formData.holiday_days.includes(day.value)}
                    onChange={() => handleDayToggle(day.value)}
                    label={day.label}
                  />
                </Col>
              ))}
            </Row>
          </Form.Group>
        </Col>
      </Row>
    </AppModal>
  )
}

export default EditEmployeeSpecificHolidayModal
