'use client'

import React, { useState, useEffect } from 'react'
import { Col, Form, Row } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'

const EditMessFoodingDisbursementModal = ({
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

    if (!formData.date || !formData.amount) {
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
      title="Edit Mess Fooding Disbursement"
      icon="solar:pen-2-broken"
      size="lg"
      submitText="Update Disbursement"
      submitting={submitting}
      onSubmit={handleSubmit}
    >
      <Form noValidate validated={validated} onSubmit={handleSubmit}>
        <Row className="g-3">
          {/* Header Context Summary (Read-only) */}
          <Col md={12}>
            <div className="p-3 bg-light rounded border">
              <div className="d-flex flex-wrap gap-4 fs-13">
                <div>
                  <span className="text-muted d-block fs-11 text-uppercase fw-semibold">Company</span>
                  <span className="fw-semibold text-body">
                    {headerInfo.mess_fooding_company || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-muted d-block fs-11 text-uppercase fw-semibold">Location</span>
                  <span className="fw-semibold text-body">
                    {headerInfo.mess_fooding_location || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-muted d-block fs-11 text-uppercase fw-semibold">Pay Period</span>
                  <span className="fw-semibold text-body">
                    {headerInfo.pay_period_name || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-muted d-block fs-11 text-uppercase fw-semibold">Header Status</span>
                  <span className="fw-semibold text-body">
                    {headerInfo.status || '—'}
                  </span>
                </div>
              </div>
            </div>
          </Col>

          {/* Disbursement Date */}
          <Col md={6}>
            <UniversalDatePicker
              label="Disbursement Date"
              required
              value={formData.date}
              onChange={(e) => handleChange('date', e.target.value)}
            />
            {validated && !formData.date && (
              <div className="text-danger fs-12 mt-1">Date is required.</div>
            )}
          </Col>

          {/* Amount */}
          <Col md={6}>
            <Form.Group controlId="editDisbursementAmount">
              <Form.Label className="fs-13 fw-semibold">
                Amount <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={formData.amount}
                onChange={(e) => handleChange('amount', e.target.value)}
                required
              />
              <Form.Control.Feedback type="invalid">
                Please enter a valid disbursement amount.
              </Form.Control.Feedback>
            </Form.Group>
          </Col>
        </Row>
      </Form>
    </AppModal>
  )
}

export default EditMessFoodingDisbursementModal
