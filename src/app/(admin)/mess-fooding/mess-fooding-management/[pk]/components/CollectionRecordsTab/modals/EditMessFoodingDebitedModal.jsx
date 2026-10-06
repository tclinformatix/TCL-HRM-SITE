import React, { useState, useEffect } from 'react'
import { Col, Form, Row } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import { showToast } from '@/utils/toast'

const EditMessFoodingDebitedModal = ({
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

  const employeeInfo = record?.employee_information || {}
  const headerInfo = record?.mess_fooding_header_information || {}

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

  const effectivePayPeriod = payPeriod || record?.pay_period_information || record?.pay_period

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

    if (effectivePayPeriod?.start_date && formData.date < effectivePayPeriod.start_date) {
      showToast(`Date cannot be before ${effectivePayPeriod.start_date}.`, 'warning')
      return
    }

    if (effectivePayPeriod?.end_date && formData.date > effectivePayPeriod.end_date) {
      showToast(`Date cannot be after ${effectivePayPeriod.end_date}.`, 'warning')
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
