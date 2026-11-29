'use client'

import React, { useState, useEffect } from 'react'
import { Col, Form, Row } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import { showToast } from '@/utils/toast'

const EditMessFoodingDisbursementModal = ({
  show,
  onHide,
  onSubmit,
  record = null,
  headerRecord = null,
  payPeriod = null,
  submitting = false,
}) => {
  const [formData, setFormData] = useState({
    date: '',
    amount: '',
  })
  const [validated, setValidated] = useState(false)

  const headerInfo = record?.mess_fooding_header_information || {}

  const companyName =
    headerRecord?.pay_period_information?.company_name ||
    headerRecord?.mess_fooding_information?.company_name ||
    headerInfo.mess_fooding_company ||
    record?.company_name ||
    '—'

  const locationName =
    headerRecord?.mess_fooding_information?.location_name ||
    headerInfo.mess_fooding_location ||
    record?.mess_fooding_location ||
    record?.location_name ||
    '—'

  const payPeriodName =
    headerRecord?.pay_period_information?.period_name ||
    payPeriod?.period_name ||
    headerInfo.pay_period_name ||
    record?.pay_period_name ||
    '—'

  const headerStatus =
    headerRecord?.status ||
    headerInfo.status ||
    record?.header_status ||
    '—'

  useEffect(() => {
    if (show && record) {
      setFormData({
        date: record.date || '',
        amount:
          record.amount !== null && record.amount !== undefined && record.amount !== ''
            ? String(record.amount)
            : '',
      })
      setValidated(false)
    }
  }, [show, record])

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const effectivePayPeriod = payPeriod || record?.pay_period_information || record?.pay_period
  const amountStr = String(formData.amount ?? '').trim()
  const parsedAmount = Number(amountStr)
  const amountValid = amountStr !== '' && Number.isFinite(parsedAmount) && parsedAmount >= 0

  const handleSubmit = (e) => {
    e.preventDefault()
    setValidated(true)

    if (!formData.date || !amountValid) {
      return
    }

    if (effectivePayPeriod?.start_date && formData.date < effectivePayPeriod.start_date) {
      showToast(`Disbursement date cannot be before ${effectivePayPeriod.start_date}.`, 'warning')
      return
    }

    if (effectivePayPeriod?.end_date && formData.date > effectivePayPeriod.end_date) {
      showToast(`Disbursement date cannot be after ${effectivePayPeriod.end_date}.`, 'warning')
      return
    }

    onSubmit({
      date: formData.date,
      amount: amountStr,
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
                    {companyName}
                  </span>
                </div>
                <div>
                  <span className="text-muted d-block fs-11 text-uppercase fw-semibold">Location</span>
                  <span className="fw-semibold text-body">
                    {locationName}
                  </span>
                </div>
                <div>
                  <span className="text-muted d-block fs-11 text-uppercase fw-semibold">Pay Period</span>
                  <span className="fw-semibold text-body">
                    {payPeriodName}
                  </span>
                </div>
                <div>
                  <span className="text-muted d-block fs-11 text-uppercase fw-semibold">Header Status</span>
                  <span className="fw-semibold text-body">
                    {headerStatus}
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
              min={effectivePayPeriod?.start_date || ''}
              max={effectivePayPeriod?.end_date || ''}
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
                isInvalid={validated && !amountValid}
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
