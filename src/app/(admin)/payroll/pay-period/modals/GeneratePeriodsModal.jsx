'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import React, { useState, useEffect } from 'react'
import { Row, Col, Form } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import CompanyFilter from '@/components/ui/CompanyFilter'

const GeneratePeriodsModal = ({
  show,
  onHide,
  onSubmit,
  companies = [],
  companyId = '',
  submitting = false,
}) => {
  const [formData, setFormData] = useState({
    company_id: '',
    start_date: '',
    periods_count: 12,
  })

  useEffect(() => {
    if (show) {
      setFormData({
        company_id: companyId || '',
        start_date: '',
        periods_count: 12,
      })
    }
  }, [show, companyId])

  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleSubmit = (e) => {
    if (e?.preventDefault) e.preventDefault()

    onSubmit({
      company_id: Number(formData.company_id),
      start_date: formData.start_date,
      periods_count: Number(formData.periods_count),
    })
  }

  const isFormValid =
    formData.company_id &&
    formData.start_date &&
    formData.periods_count > 0

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Generate Pay Periods"
      size="md"
      onSubmit={handleSubmit}
      submitLabel="Generate"
      submitting={submitting}
      submitDisabled={!isFormValid || submitting}>
      <Row className="g-3">
        {companies.length > 0 && (
          <Col md={12}>
            <CompanyFilter
              options={companies}
              value={formData.company_id}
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
              Start Date <span className="text-danger">*</span>
            </Form.Label>
            <UniversalDatePicker
              type="date"
              value={formData.start_date}
              onChange={(e) => handleChange('start_date', e.target.value)}
              required
            />
            <Form.Text className="text-muted">
              Pay periods will be generated sequentially starting from this date.
            </Form.Text>
          </Form.Group>
        </Col>

        <Col md={12}>
          <Form.Group>
            <Form.Label>
              Periods Count <span className="text-danger">*</span>
            </Form.Label>
            <Form.Control
              type="number"
              min="1"
              max="60"
              value={formData.periods_count}
              onChange={(e) => handleChange('periods_count', e.target.value)}
              required
            />
            <Form.Text className="text-muted">
              Number of monthly periods to generate (e.g. 12 for a year).
            </Form.Text>
          </Form.Group>
        </Col>
      </Row>
    </AppModal>
  )
}

export default GeneratePeriodsModal
