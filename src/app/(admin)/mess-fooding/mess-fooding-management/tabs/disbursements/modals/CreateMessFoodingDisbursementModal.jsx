'use client'

import React, { useState, useEffect, useMemo } from 'react'
import { Col, Form, Row } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import CompanyFilter from '@/components/ui/CompanyFilter'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import { showToast } from '@/utils/toast'
import { todayDhaka, formatDateText } from '@/core'
import { messFoodingDisbursementApi } from '../../../utils/messFoodingDisbursementApi'

const getInitialDisbursementDate = (period) => {
  const todayStr = todayDhaka()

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
  parentRecord = null,
  headerRecord = null,
  companies = [],
  preselectedCompany = '',
  initialHeader = '',
  payPeriod = null,
  initialDate = '',
  submitting = false,
}) => {
  const activeHeaderRecord = parentRecord || headerRecord || null

  const resolvedCompany = useMemo(() => {
    const val =
      preselectedCompany ||
      activeHeaderRecord?.pay_period_information?.company ||
      activeHeaderRecord?.company_id ||
      activeHeaderRecord?.company ||
      ''
    return val ? String(val) : ''
  }, [preselectedCompany, activeHeaderRecord])

  const resolvedHeaderId = useMemo(() => {
    const val = initialHeader || activeHeaderRecord?.pk || activeHeaderRecord?.id || ''
    return val ? String(val) : ''
  }, [initialHeader, activeHeaderRecord])

  const resolvedPayPeriodProp = payPeriod || activeHeaderRecord?.pay_period_information || null
  const isLockedToHeader = Boolean(activeHeaderRecord && resolvedCompany && resolvedHeaderId)

  const [formData, setFormData] = useState(INITIAL_FORM)
  const [validated, setValidated] = useState(false)
  const [headers, setHeaders] = useState([])
  const [headersLoading, setHeadersLoading] = useState(false)

  // Find active header from headers list when standalone
  const activeHeaderObj = headers.find(
    (h) => String(h.id || h.pk) === String(formData.mess_fooding_header || resolvedHeaderId)
  )

  const effectivePayPeriod =
    resolvedPayPeriodProp ||
    (activeHeaderObj?.pay_period_information
      ? activeHeaderObj.pay_period_information
      : {
          start_date: activeHeaderObj?.pay_period__start_date || activeHeaderObj?.pay_period_start_date,
          end_date: activeHeaderObj?.pay_period__end_date || activeHeaderObj?.pay_period_end_date,
        })

  // Initialize form when modal opens
  useEffect(() => {
    if (show) {
      const defaultDate = initialDate || getInitialDisbursementDate(resolvedPayPeriodProp)
      setFormData({
        company: resolvedCompany,
        mess_fooding_header: resolvedHeaderId,
        date: defaultDate,
        amount: '',
      })
      setValidated(false)
    }
  }, [
    show,
    resolvedCompany,
    resolvedHeaderId,
    initialDate,
    resolvedPayPeriodProp?.start_date,
    resolvedPayPeriodProp?.end_date,
  ])

  // Align date inside period bounds when selecting a header in standalone mode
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

  // Load Mess Fooding Headers only when opened standalone (not locked to a parent header)
  useEffect(() => {
    let active = true
    const activeCompany = formData.company || resolvedCompany

    if (!show || !activeCompany || isLockedToHeader) {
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
      } catch {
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
  }, [show, formData.company, resolvedCompany, isLockedToHeader])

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
    const label =
      loc && period ? `${loc} - ${period}${status}` : loc || period || `Header #${item.id || item.pk}`
    return {
      value: String(item.id || item.pk),
      label,
    }
  })

  const amountValid = isValidDisbursementAmount(formData.amount)

  const handleSubmit = (e) => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault()
    setValidated(true)

    const activeCompany = formData.company || resolvedCompany
    const activeHeader = formData.mess_fooding_header || resolvedHeaderId

    if (!activeCompany || !activeHeader || !formData.date || !amountValid) {
      return
    }

    if (effectivePayPeriod?.start_date && formData.date < effectivePayPeriod.start_date) {
      showToast(
        `Disbursement date cannot be before ${formatDateText(effectivePayPeriod.start_date)}.`,
        'warning'
      )
      return
    }

    if (effectivePayPeriod?.end_date && formData.date > effectivePayPeriod.end_date) {
      showToast(
        `Disbursement date cannot be after ${formatDateText(effectivePayPeriod.end_date)}.`,
        'warning'
      )
      return
    }

    onSubmit({
      mess_fooding_header: Number(activeHeader),
      date: formData.date,
      amount: String(formData.amount).trim(),
    })
  }

  const summaryCompany =
    activeHeaderRecord?.pay_period_information?.company_name ||
    activeHeaderRecord?.mess_fooding_information?.company_name ||
    '—'
  const summaryLocation =
    activeHeaderRecord?.mess_fooding_information?.location_name ||
    activeHeaderRecord?.mess_fooding_location ||
    '—'
  const summaryPeriod =
    activeHeaderRecord?.pay_period_information?.period_name ||
    activeHeaderRecord?.pay_period_name ||
    '—'
  const summaryWindow =
    effectivePayPeriod?.start_date && effectivePayPeriod?.end_date
      ? `${formatDateText(effectivePayPeriod.start_date)} – ${formatDateText(effectivePayPeriod.end_date)}`
      : '—'

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Add Mess Fooding Disbursement"
      size="lg"
      submitLabel="Save Disbursement"
      submitIcon="solar:check-circle-broken"
      submitting={submitting}
      onSubmit={handleSubmit}
    >
      <div>
        <Row className="g-3">
          {isLockedToHeader ? (
            <Col md={12}>
              <div className="p-3 bg-body-tertiary rounded border">
                <Row className="g-2 fs-13">
                  <Col sm={6} md={3}>
                    <span className="text-muted d-block fs-11 text-uppercase fw-semibold">Company</span>
                    <span className="fw-semibold text-body">{summaryCompany}</span>
                  </Col>
                  <Col sm={6} md={3}>
                    <span className="text-muted d-block fs-11 text-uppercase fw-semibold">Location</span>
                    <span className="fw-semibold text-body">{summaryLocation}</span>
                  </Col>
                  <Col sm={6} md={3}>
                    <span className="text-muted d-block fs-11 text-uppercase fw-semibold">Pay Period</span>
                    <span className="fw-semibold text-body">{summaryPeriod}</span>
                  </Col>
                  <Col sm={6} md={3}>
                    <span className="text-muted d-block fs-11 text-uppercase fw-semibold">Allowed Dates</span>
                    <span className="fw-semibold text-body font-monospace fs-12">{summaryWindow}</span>
                  </Col>
                </Row>
              </div>
            </Col>
          ) : (
            <>
              <Col md={12}>
                <CompanyFilter
                  label="Company"
                  required
                  options={companies}
                  value={formData.company}
                  onChange={(e) => handleChange('company', e.target.value)}
                  placeholder="Select Company"
                  disabled={Boolean(resolvedCompany)}
                />
                {validated && !formData.company && (
                  <div className="text-danger fs-12 mt-1">Company is required.</div>
                )}
              </Col>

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
            </>
          )}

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
              <Form.Label className="fs-13 fw-semibold text-body-emphasis">
                Amount (৳) <span className="text-danger">*</span>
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
      </div>
    </AppModal>
  )
}

export default CreateMessFoodingDisbursementModal
