'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import React, { useState, useEffect } from 'react'
import { Row, Col, Form, Spinner } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { overtimeRecordApi } from '../utils/overtimeRecordApi'

import { todayDhaka } from '@/utils/dhakaDate'
import { guideAnchor } from '@/guidance/anchor'
const getEmployeeName = (emp) => {
  if (!emp) return ''
  return [
    emp.employee_first_name,
    emp.employee_middle_name,
    emp.employee_last_name
  ].filter(Boolean).join(' ')
}

const CreateEditOvertimeRecordModal = ({
  show,
  onHide,
  onSubmit,
  record = null,
  companyId = '',
  submitting = false,
}) => {
  const isEdit = !!record

  const [formData, setFormData] = useState({
    employee: '',
    overtime_type: '',
    pay_period: '',
    overtime_date: '',
    hours_worked: '',
    hourly_rate: '',
  })
  const [formErrors, setFormErrors] = useState({})
  
  const [overtimeTypes, setOvertimeTypes] = useState([])
  const [payPeriods, setPayPeriods] = useState([])
  const [dropdownLoading, setDropdownLoading] = useState(false)

  // Load Overtime Types & Pay Periods when companyId is selected and modal is open
  useEffect(() => {
    if (show && companyId) {
      const loadOptions = async () => {
        setDropdownLoading(true)
        try {
          const res = await overtimeRecordApi.getUtils({
            company_id: companyId,
            overtime_type: 'true',
            pay_period: 'true',
          })
          setOvertimeTypes(res.overtime_type?.results || [])
          setPayPeriods(res.payperiods?.results || [])
        } catch (e) {
          console.error('Failed to load overtime utils:', e)
        } finally {
          setDropdownLoading(false)
        }
      }
      loadOptions()
    }
  }, [show, companyId])

  useEffect(() => {
    if (show) {
      if (isEdit && record) {
        setFormData({
          employee: record.employee || '',
          overtime_type: String(record.overtime_type || ''),
          pay_period: String(record.pay_period || ''),
          overtime_date: record.overtime_date || '',
          hours_worked: String(record.hours_worked || ''),
          hourly_rate: String(record.hourly_rate || ''),
        })
      } else {
        setFormData({
          employee: '',
          overtime_type: '',
          pay_period: '',
          overtime_date: todayDhaka(),
          hours_worked: '',
          hourly_rate: '',
        })
      }
      setFormErrors({})
    }
  }, [show, record, isEdit])

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))

    if (formErrors[name]) {
      setFormErrors(prev => ({ ...prev, [name]: '' }))
    }
  }

  const validateForm = () => {
    const errors = {}

    if (!isEdit && !formData.employee) {
      errors.employee = 'Employee is required'
    }
    if (!formData.overtime_type) {
      errors.overtime_type = 'Overtime type is required'
    }
    if (!formData.pay_period) {
      errors.pay_period = 'Pay period is required'
    }
    if (!formData.overtime_date) {
      errors.overtime_date = 'Overtime date is required'
    }

    const hours = parseFloat(formData.hours_worked)
    if (isNaN(hours) || hours <= 0 || hours > 24) {
      errors.hours_worked = 'Hours worked must be between 0 and 24'
    }

    const rate = parseFloat(formData.hourly_rate)
    if (isNaN(rate) || rate < 0) {
      errors.hourly_rate = 'Hourly rate cannot be negative'
    }

    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmit = (e) => {
    if (e && typeof e.preventDefault === 'function') {
      e.preventDefault()
    }
    if (!validateForm()) return

    const payload = {
      ...formData,
      overtime_type: Number(formData.overtime_type),
      pay_period: Number(formData.pay_period),
      hours_worked: parseFloat(formData.hours_worked),
      hourly_rate: parseFloat(formData.hourly_rate),
    }

    onSubmit(payload)
  }

  return (
    <AppModal
      guideId="overtime.record.form"
      show={show}
      onHide={onHide}
      onSubmit={handleSubmit}
      title={isEdit ? 'Edit Overtime Record' : 'Add Overtime Record'}
      size="md"
      submitting={submitting}
      submitLabel={isEdit ? 'Save Changes' : 'Create'}
    >
      {dropdownLoading ? (
        <div className="text-center py-4">
          <Spinner animation="border" variant="primary" />
          <p className="text-muted mt-2">Loading form options...</p>
        </div>
      ) : (
        <Row className="g-3">
          <Col xs={12} {...guideAnchor('overtime.record.form.field.employee')}>
            <Form.Group>
              <Form.Label className="fs-13 text-dark fw-medium">Employee <span className="text-danger">*</span></Form.Label>
              {isEdit ? (
                <Form.Control
                  type="text"
                  value={record ? `${record.employee_name || ''} (ID: ${record.employee || ''})` : ''}
                  disabled
                />
              ) : (
                <>
                  <UniversalSearchableDropdown
                    fetchOptions={async (search, page) => {
                      const res = await overtimeRecordApi.getUtils({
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
                    showIcon={false}
                  />
                  {formErrors.employee && (
                    <div className="text-danger mt-1 fs-12">{formErrors.employee}</div>
                  )}
                </>
              )}
            </Form.Group>
          </Col>

          <Col xs={12} {...guideAnchor('overtime.record.form.field.overtime_type')}>
            <Form.Group>
              <Form.Label className="fs-13 text-dark fw-medium">Overtime Type <span className="text-danger">*</span></Form.Label>
              <UniversalSearchableDropdown
                options={overtimeTypes}
                value={formData.overtime_type}
                onChange={(e) => {
                  const val = e?.target ? e.target.value : e
                  setFormData(prev => ({ ...prev, overtime_type: val }))
                  if (formErrors.overtime_type) setFormErrors(prev => ({ ...prev, overtime_type: '' }))
                }}
                placeholder="Select Overtime Type"
                valueKey="id"
                labelKey={(o) => o ? o.overtime_name : ''}
                isInvalid={!!formErrors.overtime_type}
                showIcon={false}
              />
              {formErrors.overtime_type && (
                <div className="text-danger mt-1 fs-12">{formErrors.overtime_type}</div>
              )}
            </Form.Group>
          </Col>

          <Col xs={12} {...guideAnchor('overtime.record.form.field.pay_period')}>
            <Form.Group>
              <Form.Label className="fs-13 text-dark fw-medium">Pay Period <span className="text-danger">*</span></Form.Label>
              <UniversalSearchableDropdown
                options={payPeriods}
                value={formData.pay_period}
                onChange={(e) => {
                  const val = e?.target ? e.target.value : e
                  setFormData(prev => {
                    const match = payPeriods.find(p => String(p.id) === String(val))
                    return {
                      ...prev,
                      pay_period: val,
                      overtime_date: match && match.start_date ? match.start_date : todayDhaka()
                    }
                  })
                  if (formErrors.pay_period) setFormErrors(prev => ({ ...prev, pay_period: '' }))
                  if (formErrors.overtime_date) setFormErrors(prev => ({ ...prev, overtime_date: '' }))
                }}
                placeholder="Select Pay Period"
                valueKey="id"
                labelKey={(p) => p ? `${p.period_name} (${p.start_date} to ${p.end_date})` : ''}
                isInvalid={!!formErrors.pay_period}
                showIcon={false}
              />
              {formErrors.pay_period && (
                <div className="text-danger mt-1 fs-12">{formErrors.pay_period}</div>
              )}
            </Form.Group>
          </Col>

          <Col xs={12} {...guideAnchor('overtime.record.form.field.overtime_date')}>
            <Form.Group controlId="overtime_date">
              <Form.Label className="fs-13 text-dark fw-medium">Overtime Date <span className="text-danger">*</span></Form.Label>
              <UniversalDatePicker
                type="date"
                name="overtime_date"
                value={formData.overtime_date}
                onChange={handleInputChange}
                isInvalid={!!formErrors.overtime_date}
              />
              <Form.Control.Feedback type="invalid">{formErrors.overtime_date}</Form.Control.Feedback>
            </Form.Group>
          </Col>

          <Col xs={12} md={6} {...guideAnchor('overtime.record.form.field.hours_worked')}>
            <Form.Group controlId="hours_worked">
              <Form.Label className="fs-13 text-dark fw-medium">Hours Worked <span className="text-danger">*</span></Form.Label>
              <Form.Control
                type="number"
                step="0.01"
                name="hours_worked"
                value={formData.hours_worked}
                onChange={handleInputChange}
                isInvalid={!!formErrors.hours_worked}
                placeholder="e.g. 2.50"
              />
              <Form.Control.Feedback type="invalid">{formErrors.hours_worked}</Form.Control.Feedback>
            </Form.Group>
          </Col>

          <Col xs={12} md={6} {...guideAnchor('overtime.record.form.field.hourly_rate')}>
            <Form.Group controlId="hourly_rate">
              <Form.Label className="fs-13 text-dark fw-medium">Hourly Rate <span className="text-danger">*</span></Form.Label>
              <Form.Control
                type="number"
                step="0.01"
                name="hourly_rate"
                value={formData.hourly_rate}
                onChange={handleInputChange}
                isInvalid={!!formErrors.hourly_rate}
                placeholder="e.g. 200.00"
              />
              <Form.Control.Feedback type="invalid">{formErrors.hourly_rate}</Form.Control.Feedback>
            </Form.Group>
          </Col>
        </Row>
      )}
    </AppModal>
  )
}

export default CreateEditOvertimeRecordModal
