'use client'

import React, { useState, useEffect } from 'react'
import { Row, Col, Form } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import CompanyFilter from '@/components/ui/CompanyFilter'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import { guideAnchor } from '@/guidance/anchor'

const DAYS_OF_WEEK = [
  { value: 'monday', label: 'Monday' },
  { value: 'tuesday', label: 'Tuesday' },
  { value: 'wednesday', label: 'Wednesday' },
  { value: 'thursday', label: 'Thursday' },
  { value: 'friday', label: 'Friday' },
  { value: 'saturday', label: 'Saturday' },
  { value: 'sunday', label: 'Sunday' }
]

const EditCompanyHolidayModal = ({
  show,
  onHide,
  onSubmit,
  record,
  companies = [],
  locations = [],
  submitting = false,
}) => {
  const [formData, setFormData] = useState({
    company: '',
    location: '',
    name: '',
    date: '',
    end_date: '',
    description: '',
    is_recurring_weekly: false,
    is_recurring_monthly: false,
    is_recurring_yearly: false,
    recurring_weekly: 0,
    recurring_monthly: 0,
    recurring_yearly: 0,
    non_working_days: ''
  })
  const [formErrors, setFormErrors] = useState({})

  useEffect(() => {
    if (show && record) {
      setFormData({
        company: record.company?.id || record.company || '',
        location: record.location?.id || record.location || '',
        name: record.name || '',
        date: record.date || '',
        end_date: record.end_date || '',
        description: record.description || '',
        is_recurring_weekly: record.is_recurring_weekly || false,
        is_recurring_monthly: record.is_recurring_monthly || false,
        is_recurring_yearly: record.is_recurring_yearly || false,
        recurring_weekly: record.recurring_weekly || 0,
        recurring_monthly: record.recurring_monthly || 0,
        recurring_yearly: record.recurring_yearly || 0,
        non_working_days: record.non_working_days || ''
      })
      setFormErrors({})
    }
  }, [show, record])

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target

    if (type === 'checkbox') {
      setFormData(prev => {
        const newData = { ...prev, [name]: checked }

        if (checked && name.startsWith('is_recurring_')) {
          if (name === 'is_recurring_weekly') {
            newData.is_recurring_monthly = false
            newData.is_recurring_yearly = false
          } else if (name === 'is_recurring_monthly') {
            newData.is_recurring_weekly = false
            newData.is_recurring_yearly = false
          } else if (name === 'is_recurring_yearly') {
            newData.is_recurring_weekly = false
            newData.is_recurring_monthly = false
          }
        }
        return newData
      })
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }))
    }

    if (formErrors[name]) {
      setFormErrors(prev => ({ ...prev, [name]: '' }))
    }
  }

  const handleNonWorkingDaysChange = (day) => {
    const currentDays = formData.non_working_days ? formData.non_working_days.split(',') : []
    const dayIndex = currentDays.indexOf(day)

    let newDays
    if (dayIndex > -1) {
      newDays = currentDays.filter(d => d !== day)
    } else {
      newDays = [...currentDays, day]
    }

    setFormData(prev => ({
      ...prev,
      non_working_days: newDays.join(',')
    }))

    if (formErrors.non_working_days) {
      setFormErrors(prev => ({ ...prev, non_working_days: '' }))
    }
  }

  const validateForm = () => {
    const errors = {}

    if (!formData.name.trim()) {
      errors.name = 'Holiday name is required'
    } else if (formData.name.length > 150) {
      errors.name = 'Holiday name cannot exceed 150 characters'
    }

    if (formData.description && formData.description.length > 500) {
      errors.description = 'Description cannot exceed 500 characters'
    }

    const recurringTypes = [
      formData.is_recurring_weekly,
      formData.is_recurring_monthly,
      formData.is_recurring_yearly
    ]
    const selectedRecurringTypes = recurringTypes.filter(Boolean).length

    if (selectedRecurringTypes > 1) {
      errors.recurring = 'Only one recurring type can be selected'
    }

    if (formData.is_recurring_weekly) {
      if (!formData.non_working_days) {
        errors.non_working_days = 'Non-working days are required for weekly recurring holidays'
      }
    } else {
      if (!formData.date) {
        errors.date = 'Date is required'
      }
      if (!formData.end_date) {
        errors.end_date = 'End Date is required'
      }
    }

    if (formData.date && formData.end_date && new Date(formData.end_date) < new Date(formData.date)) {
      errors.end_date = 'End date must be after start date'
    }

    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmit = (e) => {
    if (e?.preventDefault) e.preventDefault()
    if (!validateForm()) return
    const locId = formData.location ? Number(formData.location) : null
    onSubmit({
      location: locId && !isNaN(locId) ? locId : null,
      name: formData.name,
      date: formData.is_recurring_weekly ? null : formData.date,
      end_date: formData.is_recurring_weekly ? null : formData.end_date,
      description: formData.description,
      is_recurring_weekly: formData.is_recurring_weekly,
      is_recurring_monthly: formData.is_recurring_monthly,
      is_recurring_yearly: formData.is_recurring_yearly,
      recurring_weekly: formData.recurring_weekly,
      recurring_monthly: formData.recurring_monthly,
      recurring_yearly: formData.recurring_yearly,
      non_working_days: formData.non_working_days
    })
  }

  return (
    <AppModal
      guideId="holiday.company.edit"
      show={show}
      onHide={onHide}
      title="Edit Company Holiday"
      size="lg"
      onSubmit={handleSubmit}
      submitLabel="Update Holiday"
      submitting={submitting}
    >
      <Row className="g-3">
        <Col md={6} {...guideAnchor('holiday.company.edit.field.company')}>
          <Form.Group>
            <CompanyFilter
              options={companies}
              value={formData.company}
              onChange={handleInputChange}
              name="company"
              disabled
              valueKey="id"
              labelKey={(c) => c.name || c.company_name}
              required
            />
          </Form.Group>
        </Col>
        <Col md={6} {...guideAnchor('holiday.company.edit.field.location')}>
          <Form.Group>
            <Form.Label>Location</Form.Label>
            <UniversalSearchableDropdown
              options={locations}
              value={formData.location}
              onChange={(e) => {
                const val = e?.target ? e.target.value : e
                setFormData(prev => ({ ...prev, location: val }))
                if (formErrors.location) setFormErrors(prev => ({ ...prev, location: '' }))
              }}
              placeholder="All Locations"
              valueKey="id"
              labelKey="name"
              icon="solar:map-point-broken"
            />
          </Form.Group>
        </Col>

        <Col md={12} {...guideAnchor('holiday.company.edit.field.name')}>
          <Form.Group>
            <Form.Label>Holiday Name <span className="text-danger">*</span></Form.Label>
            <Form.Control
              type="text"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              placeholder="Enter holiday name"
              isInvalid={!!formErrors.name}
              maxLength={150}
            />
            <Form.Control.Feedback type="invalid">
              {formErrors.name}
            </Form.Control.Feedback>
          </Form.Group>
        </Col>

        <Col md={12} {...guideAnchor('holiday.company.edit.field.type')}>
          <Form.Label className="d-block mb-2">Holiday Type</Form.Label>
          <div className="d-flex align-items-center gap-4 flex-wrap">
            <Form.Check
              type="checkbox"
              id="edit-is_recurring_weekly"
              name="is_recurring_weekly"
              label="Weekly"
              checked={formData.is_recurring_weekly}
              onChange={handleInputChange}
            />
            <Form.Check
              type="checkbox"
              id="edit-is_recurring_monthly"
              name="is_recurring_monthly"
              label="Monthly"
              checked={formData.is_recurring_monthly}
              onChange={handleInputChange}
            />
            <Form.Check
              type="checkbox"
              id="edit-is_recurring_yearly"
              name="is_recurring_yearly"
              label="Yearly"
              checked={formData.is_recurring_yearly}
              onChange={handleInputChange}
            />
            <span className="text-muted fs-13">
              One-time (Default)
            </span>
          </div>
          {formErrors.recurring && (
            <div className="text-danger mt-1 fs-12">{formErrors.recurring}</div>
          )}
        </Col>

        {formData.is_recurring_weekly ? (
          <Col md={12} {...guideAnchor('holiday.company.edit.field.non_working_days')}>
            <Form.Group>
              <Form.Label className="d-block mb-2">Non-working Days <span className="text-danger">*</span></Form.Label>
              <div className="d-flex flex-wrap gap-2">
                {['saturday', 'sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday'].map((day) => {
                  const isSelected = (formData.non_working_days || '').split(',').includes(day)
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => handleNonWorkingDaysChange(day)}
                      className={`btn btn-sm rounded-pill px-3 py-1 transition-all ${
                        isSelected
                          ? 'btn-primary shadow-sm'
                          : 'btn-outline-secondary'
                      }`}
                    >
                      {day.charAt(0).toUpperCase() + day.slice(1)}
                    </button>
                  )
                })}
              </div>
              {formErrors.non_working_days && (
                <div className="text-danger mt-2 fs-12">{formErrors.non_working_days}</div>
              )}
            </Form.Group>
          </Col>
        ) : (
          <>
            <Col md={6} {...guideAnchor('holiday.company.edit.field.date')}>
              <Form.Group>
                <Form.Label>Start Date <span className="text-danger">*</span></Form.Label>
                <UniversalDatePicker
                  type="date"
                  name="date"
                  value={formData.date}
                  onChange={handleInputChange}
                  isInvalid={!!formErrors.date}
                />
                <Form.Control.Feedback type="invalid">
                  {formErrors.date}
                </Form.Control.Feedback>
              </Form.Group>
            </Col>
            <Col md={6} {...guideAnchor('holiday.company.edit.field.end_date')}>
              <Form.Group>
                <Form.Label>End Date <span className="text-danger">*</span></Form.Label>
                <UniversalDatePicker
                  type="date"
                  name="end_date"
                  value={formData.end_date}
                  onChange={handleInputChange}
                  isInvalid={!!formErrors.end_date}
                />
                <Form.Control.Feedback type="invalid">
                  {formErrors.end_date}
                </Form.Control.Feedback>
              </Form.Group>
            </Col>
          </>
        )}

        <Col md={12} {...guideAnchor('holiday.company.edit.field.description')}>
          <Form.Group>
            <Form.Label>Description</Form.Label>
            <Form.Control
              as="textarea"
              rows={3}
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              placeholder="Enter holiday description"
              isInvalid={!!formErrors.description}
              maxLength={500}
            />
            <Form.Control.Feedback type="invalid">
              {formErrors.description}
            </Form.Control.Feedback>
          </Form.Group>
        </Col>
      </Row>
    </AppModal>
  )
}

export default EditCompanyHolidayModal
