'use client'

import React, { useState, useEffect } from 'react'
import { Row, Col, Form } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { employeeSpecificHolidayApi } from '../utils/employeeSpecificHolidayApi'
import { guideAnchor } from '@/guidance/anchor'

const getEmployeeName = (emp) => {
  if (!emp) return ''
  return [
    emp.employee_first_name,
    emp.employee_middle_name,
    emp.employee_last_name
  ].filter(Boolean).join(' ')
}

const CreateEmployeeSpecificHolidayModal = ({
  show,
  onHide,
  onSubmit,
  companyId = '',
  dayChoices = [],
  submitting = false,
}) => {
  const [formData, setFormData] = useState({
    employee: '',
    holiday_days: []
  })
  const [formErrors, setFormErrors] = useState({})

  useEffect(() => {
    if (show) {
      setFormData({
        employee: '',
        holiday_days: []
      })
      setFormErrors({})
    }
  }, [show])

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
    if (!formData.employee) errors.employee = 'Employee is required'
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
      guideId="holiday.employee.create"
      show={show}
      onHide={onHide}
      title="Add Employee Specific Holiday"
      size="lg"
      onSubmit={handleSubmit}
      submitLabel="Add Holiday"
      submitting={submitting}
    >
      <Row className="g-3">
        <Col md={12} {...guideAnchor('holiday.employee.create.field.employee')}>
          <Form.Group>
            <Form.Label>Employee <span className="text-danger">*</span></Form.Label>
            <UniversalSearchableDropdown
              fetchOptions={async (search, page) => {
                const res = await employeeSpecificHolidayApi.getUtils({
                  company_id: companyId,
                  employee: 'true',
                  employee_search: search,
                  employees_page: page,
                })
                return {
                  results: res.employees?.results || [],
                  next: res.employees?.next || null
                }
              }}
              value={formData.employee}
              onChange={(e) => {
                const val = e?.target ? e.target.value : e
                setFormData(prev => ({ ...prev, employee: val }))
                if (formErrors.employee) setFormErrors(prev => ({ ...prev, employee: '' }))
              }}
              placeholder="Select Employee"
              valueKey="employee_id"
              labelKey={(emp) => {
                if (!emp) return ''
                const name = getEmployeeName(emp)
                const dept = emp.employee_department__name || ''
                const desig = emp.employee_designation__title || ''
                const details = [dept, desig].filter(Boolean).join(' - ')
                return `${name} (ID: ${emp.employee_id})${details ? ` | ${details}` : ''}`
              }}
              isInvalid={!!formErrors.employee}
              icon="solar:user-broken"
            />
            {formErrors.employee && (
              <div className="text-danger mt-1 fs-12">{formErrors.employee}</div>
            )}
          </Form.Group>
        </Col>

        <Col md={12} {...guideAnchor('holiday.employee.create.field.holiday_days')}>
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
                    id={`add-day-${day.value}`}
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

export default CreateEmployeeSpecificHolidayModal
