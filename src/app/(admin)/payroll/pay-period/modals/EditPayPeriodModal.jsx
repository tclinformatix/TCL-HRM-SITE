'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import React, { useState, useEffect } from 'react'
import { Row, Col, Form } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import CompanyFilter from '@/components/ui/CompanyFilter'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'

const EditPayPeriodModal = ({
  show,
  onHide,
  onSubmit,
  record = null,
  companies = [],
  statusOptions = [],
  submitting = false,
}) => {
  const [formData, setFormData] = useState({
    period_name: '',
    start_date: '',
    end_date: '',
    payment_date: '',
    status: '',
  })

  useEffect(() => {
    if (show && record) {
      setFormData({
        period_name: record.period_name || '',
        start_date: record.start_date || '',
        end_date: record.end_date || '',
        payment_date: record.payment_date || '',
        status: record.status || '',
      })
    }
  }, [show, record])

  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleSubmit = (e) => {
    if (e?.preventDefault) e.preventDefault()

    if (formData.start_date && formData.end_date && formData.start_date > formData.end_date) {
      showToast('Start date must be on or before the end date.', 'danger')
      return
    }

    onSubmit(record.id, {
      company: record.company ? Number(record.company) : undefined,
      period_name: formData.period_name.trim(),
      start_date: formData.start_date,
      end_date: formData.end_date,
      payment_date: formData.payment_date,
      status: formData.status,
    })
  }

  const isFormValid =
    formData.period_name.trim() &&
    formData.start_date &&
    formData.end_date &&
    formData.payment_date &&
    formData.status

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Edit Pay Period"
      size="md"
      onSubmit={handleSubmit}
      submitLabel="Save Changes"
      submitting={submitting}
      submitDisabled={!isFormValid || submitting}>
      <Row className="g-3">
        {companies.length > 0 && record?.company && (
          <Col md={12}>
            <CompanyFilter
              options={companies}
              value={record.company}
              onChange={() => {}} // Disabled
              disabled
              valueKey="id"
              labelKey={(c) => c.name || c.company_name}
            />
          </Col>
        )}

        <Col md={12}>
          <Form.Group>
            <Form.Label>
              Period Name <span className="text-danger">*</span>
            </Form.Label>
            <Form.Control
              type="text"
              value={formData.period_name}
              onChange={(e) => handleChange('period_name', e.target.value)}
              placeholder="e.g. January 2026"
              required
            />
          </Form.Group>
        </Col>

        <Col md={6}>
          <Form.Group>
            <Form.Label>
              Start Date <span className="text-danger">*</span>
            </Form.Label>
            <UniversalDatePicker
              type="date"
              value={formData.start_date}
              onChange={(e) => handleChange('start_date', e.target.value)}
              required
            />
          </Form.Group>
        </Col>

        <Col md={6}>
          <Form.Group>
            <Form.Label>
              End Date <span className="text-danger">*</span>
            </Form.Label>
            <UniversalDatePicker
              type="date"
              value={formData.end_date}
              onChange={(e) => handleChange('end_date', e.target.value)}
              required
            />
          </Form.Group>
        </Col>

        <Col md={6}>
          <Form.Group>
            <Form.Label>
              Payment Date <span className="text-danger">*</span>
            </Form.Label>
            <UniversalDatePicker
              type="date"
              value={formData.payment_date}
              onChange={(e) => handleChange('payment_date', e.target.value)}
              required
            />
          </Form.Group>
        </Col>

        <Col md={6}>
          <Form.Group>
            <Form.Label>
              Status <span className="text-danger">*</span>
            </Form.Label>
            <UniversalSearchableDropdown
              options={statusOptions}
              value={formData.status}
              onChange={(e) => handleChange('status', e.target.value)}
              placeholder="Select Status"
              showIcon={false}
              isClearable={false}
              name="status"
            />
          </Form.Group>
        </Col>
      </Row>
    </AppModal>
  )
}

export default EditPayPeriodModal
