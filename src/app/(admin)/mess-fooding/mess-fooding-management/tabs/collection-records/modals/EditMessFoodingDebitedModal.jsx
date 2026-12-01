'use client'

import React, { useState, useEffect } from 'react'
import { Col, Form, Row } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import { showToast } from '@/utils/toast'
import { formatDateText } from '@/core'

const EditMessFoodingDebitedModal = ({
  show,
  onHide,
  onSubmit,
  record = null,
  parentRecord = null,
  headerRecord = null,
  payPeriod = null,
  submitting = false,
}) => {
  const [formData, setFormData] = useState({
    date: '',
    amount: '',
  })
  const [validated, setValidated] = useState(false)

  const activeHeader = parentRecord || headerRecord || null
  const employeeInfo = record?.employee_information || {}
  const headerInfo = record?.mess_fooding_header_information || {}

  const locationName =
    activeHeader?.mess_fooding_information?.location_name ||
    headerInfo.mess_fooding_location ||
    record?.mess_fooding_location ||
    record?.location_name ||
    '—'

  const payPeriodName =
    activeHeader?.pay_period_information?.period_name ||
    payPeriod?.period_name ||
    headerInfo.pay_period_name ||
    record?.pay_period_name ||
    '—'

  const headerStatus =
    activeHeader?.status ||
    headerInfo.status ||
    record?.header_status ||
    '—'

  const effectivePayPeriod =
    payPeriod ||
    activeHeader?.pay_period_information ||
    record?.pay_period_information ||
    record?.pay_period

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

  const parsedAmount = Number(formData.amount)
  const amountValid = formData.amount !== '' && Number.isFinite(parsedAmount) && parsedAmount > 0

  const handleSubmit = (e) => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault()
    setValidated(true)

    if (!formData.date || !amountValid) {
      return
    }

    if (effectivePayPeriod?.start_date && formData.date < effectivePayPeriod.start_date) {
      showToast(`Date cannot be before ${formatDateText(effectivePayPeriod.start_date)}.`, 'warning')
      return
    }

    if (effectivePayPeriod?.end_date && formData.date > effectivePayPeriod.end_date) {
      showToast(`Date cannot be after ${formatDateText(effectivePayPeriod.end_date)}.`, 'warning')
      return
    }

    onSubmit({
      date: formData.date,
      amount: String(formData.amount).trim(),
    })
  }

  const employeeIdText = employeeInfo.employee_id || record?.employee_id_display

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Edit Collection Record"
      size="lg"
      submitLabel="Update Record"
      submitIcon="solar:check-circle-broken"
      submitting={submitting}
      onSubmit={handleSubmit}
    >
      <div>
        {/* Read-only Context Summary */}
        <div className="bg-body-tertiary p-3 rounded mb-3 border">
          <Row className="g-2 text-muted fs-13">
            <Col sm={6}>
              <span className="fw-semibold text-body">Employee:</span>{' '}
              {employeeInfo.employee_full_name || record?.employee_name || '—'}
              {employeeIdText && ` (${employeeIdText})`}
            </Col>
            <Col sm={6}>
              <span className="fw-semibold text-body">Location:</span>{' '}
              {locationName}
            </Col>
            <Col sm={6}>
              <span className="fw-semibold text-body">Pay Period:</span>{' '}
              {payPeriodName}
            </Col>
            <Col sm={6}>
              <span className="fw-semibold text-body">Header Status:</span>{' '}
              {headerStatus}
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
            <Form.Group controlId="editCollectionAmount">
              <Form.Label className="fs-13 fw-semibold text-body-emphasis">
                Amount (৳) <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                type="number"
                step="0.01"
                min="0.01"
                required
                placeholder="0.00"
                value={formData.amount}
                onChange={(e) => handleChange('amount', e.target.value)}
                isInvalid={validated && !amountValid}
              />
              <Form.Control.Feedback type="invalid">
                Please enter a valid amount greater than 0.
              </Form.Control.Feedback>
            </Form.Group>
          </Col>
        </Row>
      </div>
    </AppModal>
  )
}

export default EditMessFoodingDebitedModal
