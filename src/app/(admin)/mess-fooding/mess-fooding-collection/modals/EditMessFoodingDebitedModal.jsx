'use client'

import React, { useState, useEffect } from 'react'
import { Col, Form, Row } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'

const EditMessFoodingDebitedModal = ({
  show,
  onHide,
  onSubmit,
  record = null,
  submitting = false,
}) => {
  const [formData, setFormData] = useState({
    date: '',
    amount: '',
  })
  const [validated, setValidated] = useState(false)

  const employeeInfo = record?.employee_information || {}
  const headerInfo = record?.mess_fooding_header_information || {}

  useEffect(() => {
    if (show && record) {
      setFormData({
        date: record.date || '',
        amount: record.amount ? String(record.amount) : '',
      })
      setValidated(false)
    }
  }, [show, record])

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    setValidated(true)

    if (!formData.date || !formData.amount || Number(formData.amount) <= 0) {
      return
    }

    onSubmit({
      date: formData.date,
      amount: String(formData.amount),
    })
  }

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Edit Debited Record"
      icon="solar:pen-2-broken"
      size="lg"
      submitText="Update Record"
      submitting={submitting}
      onSubmit={handleSubmit}
    >
      <Form noValidate validated={validated} onSubmit={handleSubmit}>
        {/* Read-only Context Summary */}
        <div className="bg-light p-3 rounded mb-3 border">
          <Row className="g-2 text-muted fs-13">
            <Col sm={6}>
              <span className="fw-semibold text-body">Employee:</span>{' '}
              {employeeInfo.employee_full_name || record?.employee_name || '—'}
              {employeeInfo.employee_id && ` (${employeeInfo.employee_id})`}
            </Col>
            <Col sm={6}>
              <span className="fw-semibold text-body">Location:</span>{' '}
              {headerInfo.mess_fooding_location || '—'}
            </Col>
            <Col sm={6}>
              <span className="fw-semibold text-body">Pay Period:</span>{' '}
              {headerInfo.pay_period_name || record?.pay_period_name || '—'}
            </Col>
            <Col sm={6}>
              <span className="fw-semibold text-body">Header Status:</span>{' '}
              {headerInfo.status || '—'}
            </Col>
          </Row>
        </div>

        <Row className="g-3">
          {/* Date */}
          <Col md={6}>
            <UniversalDatePicker
              label="Date"
              required
              value={formData.date}
              onChange={(e) => handleChange('date', e.target.value)}
            />
          </Col>

          {/* Amount */}
          <Col md={6}>
            <Form.Group>
              <Form.Label className="fs-13 fw-bold text-dark">
                Amount <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                type="number"
                step="0.01"
                min="0.01"
                required
                placeholder="0.00"
                value={formData.amount}
                onChange={(e) => handleChange('amount', e.target.value)}
                isInvalid={validated && (!formData.amount || Number(formData.amount) <= 0)}
              />
              <Form.Control.Feedback type="invalid">
                Please enter a valid amount greater than 0.
              </Form.Control.Feedback>
            </Form.Group>
          </Col>
        </Row>
      </Form>
    </AppModal>
  )
}

export default EditMessFoodingDebitedModal
