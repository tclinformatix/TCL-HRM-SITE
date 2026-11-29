'use client'

import React, { useState, useEffect } from 'react'
import { Col, Form, Row } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import CompanyFilter from '@/components/ui/CompanyFilter'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import { showToast } from '@/utils/toast'
import { messFoodingDisbursementApi } from '../utils/messFoodingDisbursementApi'

const getFormattedDate = (date) => {
  const d = new Date(date)
  if (isNaN(d.getTime())) return ''
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const getInitialDisbursementDate = (period) => {
  const todayStr = getFormattedDate(new Date())

  if (period?.start_date && period?.end_date) {
    if (todayStr >= period.start_date && todayStr <= period.end_date) {
      return todayStr
    }
    return period.start_date
  }
  if (period?.start_date && todayStr < period.start_date) {
    return period.start_date
  }
  if (period?.end_date && todayStr > period.end_date) {
    return period.end_date
  }
  return todayStr
}

const isValidDisbursementAmount = (value) => {
  const str = String(value ?? '').trim()
  if (str === '') return false
  const num = Number(str)
  return Number.isFinite(num) && num >= 0
}

const INITIAL_FORM = {
  company: '',
  mess_fooding_header: '',
  date: '',
  amount: '',
}

const CreateMessFoodingDisbursementModal = ({
  show,
  onHide,
  onSubmit,
  companies = [],
  preselectedCompany = '',
  initialHeader = '',
  payPeriod = null,
  initialDate = '',
  submitting = false,
}) => {
  const [formData, setFormData] = useState(INITIAL_FORM)
  const [validated, setValidated] = useState(false)
  const [headers, setHeaders] = useState([])
  const [headersLoading, setHeadersLoading] = useState(false)

  // Find active header from headers list if payPeriod is not directly passed
  const activeHeaderObj = headers.find(
    (h) => String(h.id || h.pk) === String(formData.mess_fooding_header || initialHeader),
  )

  const effectivePayPeriod = payPeriod || (activeHeaderObj?.pay_period_information ? activeHeaderObj.pay_period_information : {
    start_date: activeHeaderObj?.pay_period__start_date || activeHeaderObj?.pay_period_start_date,
    end_date: activeHeaderObj?.pay_period__end_date || activeHeaderObj?.pay_period_end_date,
  })

  // Initialize full form only when modal opens or its initial context changes
  useEffect(() => {
    if (show) {
      const defaultDate = initialDate || getInitialDisbursementDate(payPeriod)
      setFormData({
        company: preselectedCompany ? String(preselectedCompany) : '',
        mess_fooding_header: initialHeader ? String(initialHeader) : '',
        date: defaultDate,
        amount: '',
      })
      setValidated(false)
    }
  }, [show, preselectedCompany, initialHeader, initialDate, payPeriod?.start_date, payPeriod?.end_date])

  // When selecting a header supplies period bounds, align date inside the period without resetting other fields
  useEffect(() => {
    if (!show) return
    const periodStart = effectivePayPeriod?.start_date
    const periodEnd = effectivePayPeriod?.end_date
    if (!periodStart && !periodEnd) return

    setFormData((prev) => {
      const outOfBounds =
        !prev.date ||
        (periodStart && prev.date < periodStart) ||
        (periodEnd && prev.date > periodEnd)
      if (!outOfBounds) return prev
      const boundedDate = getInitialDisbursementDate({
        start_date: periodStart,
        end_date: periodEnd,
      })
      return boundedDate === prev.date ? prev : { ...prev, date: boundedDate }
    })
  }, [show, effectivePayPeriod?.start_date, effectivePayPeriod?.end_date])

  // Load Mess Fooding Headers for selected company
  useEffect(() => {
    let active = true
    const activeCompany = formData.company || preselectedCompany

    if (!show || !activeCompany) {
      setHeaders([])
      return
    }

    const loadHeaders = async () => {
      setHeadersLoading(true)
      try {
        const res = await messFoodingDisbursementApi.getUtils({
          mess_fooding_header: 'true',
          company_id: activeCompany,
        })

        if (active) {
          const rawHeaders = Array.isArray(res?.mess_fooding_header)
            ? res.mess_fooding_header
            : res?.mess_fooding_header?.results || []
          setHeaders(rawHeaders)
        }
      } catch (err) {
        console.error('[CreateMessFoodingDisbursementModal] Error loading headers:', err)
        if (active) {
          setHeaders([])
        }
      } finally {
        if (active) setHeadersLoading(false)
      }
    }

    loadHeaders()
    return () => {
      active = false
    }
  }, [show, formData.company, preselectedCompany])

  const handleChange = (field, value) => {
    setFormData((prev) => {
      const next = { ...prev, [field]: value }
      if (field === 'company') {
        next.mess_fooding_header = ''
      }
      return next
    })
  }

  const headerOptions = headers.map((item) => {
    const loc = item.mess_fooding__location__name || item.mess_fooding_location || ''
    const period = item.pay_period__period_name || item.pay_period_name || ''
    const status = item.status ? ` [${item.status}]` : ''
    const label = loc && period ? `${loc} - ${period}${status}` : loc || period || `Header #${item.id || item.pk}`
    return {
      value: String(item.id || item.pk),
      label,
    }
  })

  const amountValid = isValidDisbursementAmount(formData.amount)

  const handleSubmit = (e) => {
    e.preventDefault()
    setValidated(true)

    if (!formData.company || !formData.mess_fooding_header || !formData.date || !amountValid) {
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
      mess_fooding_header: Number(formData.mess_fooding_header),
      date: formData.date,
      amount: String(formData.amount).trim(),
    })
  }

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Add Mess Fooding Disbursement"
      icon="solar:card-send-broken"
      size="lg"
      submitText="Save Disbursement"
      submitting={submitting}
      onSubmit={handleSubmit}
    >
      <Form noValidate validated={validated} onSubmit={handleSubmit}>
        <Row className="g-3">
          {/* Company Selection */}
          <Col md={12}>
            <CompanyFilter
              label="Company"
              required
              options={companies}
              value={formData.company}
              onChange={(e) => handleChange('company', e.target.value)}
              placeholder="Select Company"
              disabled={Boolean(preselectedCompany)}
            />
            {validated && !formData.company && (
              <div className="text-danger fs-12 mt-1">Company is required.</div>
            )}
          </Col>

          {/* Mess Fooding Header */}
          <Col md={12}>
            <UniversalSearchableDropdown
              label="Mess Fooding Header"
              required
              options={headerOptions}
              value={formData.mess_fooding_header}
              onChange={(e) => handleChange('mess_fooding_header', e.target.value)}
              placeholder={headersLoading ? 'Loading headers...' : 'Select Mess Fooding Header'}
              disabled={Boolean(initialHeader) || headersLoading || !formData.company}
              showIcon={false}
              isClearable={!initialHeader}
            />
            {validated && !formData.mess_fooding_header && (
              <div className="text-danger fs-12 mt-1">Mess Fooding Header is required.</div>
            )}
          </Col>

          {/* Date */}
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
            <Form.Group controlId="disbursementAmount">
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

export default CreateMessFoodingDisbursementModal
