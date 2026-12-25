'use client'

import React, { useEffect, useMemo } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useForm, useWatch } from 'react-hook-form'
import { useQuery } from '@tanstack/react-query'
import { z } from 'zod'
import {
  CrudModal,
  RHFDatePicker,
  RHFDropdown,
  RHFSearchableDropdown,
  RHFTextInput,
  formatDateText,
  showToast,
  todayDhaka,
  zodResolver,
} from '@/core'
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

const buildDisbursementSchema = (requiresHeaderSelection) =>
  z.object({
    company: requiresHeaderSelection
      ? z.string().min(1, 'Company is required.')
      : z.string().optional().default(''),
    mess_fooding_header: requiresHeaderSelection
      ? z.string().min(1, 'Mess Fooding Header is required.')
      : z.string().optional().default(''),
    date: z.string().min(1, 'Date is required.'),
    amount: z
      .union([z.number(), z.string()])
      .refine((v) => isValidDisbursementAmount(v), {
        message: 'Please enter a valid disbursement amount.',
      }),
  })

const HeaderContextSummary = ({ company, location, period, windowText, status, showStatus }) => (
  <Col md={12}>
    <div className="p-3 bg-body-tertiary rounded border">
      <Row className="g-2 fs-13">
        <Col sm={6} md={3}>
          <span className="text-muted d-block fs-11 text-uppercase fw-semibold">Company</span>
          <span className="fw-semibold text-body">{company}</span>
        </Col>
        <Col sm={6} md={3}>
          <span className="text-muted d-block fs-11 text-uppercase fw-semibold">Location</span>
          <span className="fw-semibold text-body">{location}</span>
        </Col>
        <Col sm={6} md={3}>
          <span className="text-muted d-block fs-11 text-uppercase fw-semibold">Pay Period</span>
          <span className="fw-semibold text-body">{period}</span>
        </Col>
        <Col sm={6} md={3}>
          <span className="text-muted d-block fs-11 text-uppercase fw-semibold">
            {showStatus ? 'Header Status' : 'Allowed Dates'}
          </span>
          <span className={`fw-semibold text-body ${showStatus ? '' : 'font-monospace fs-12'}`}>
            {showStatus ? status : windowText}
          </span>
        </Col>
      </Row>
    </div>
  </Col>
)

/**
 * Create or edit a mess fooding disbursement entry.
 *
 * Edit mode activates whenever `record` is provided (`CrudTabTable` passes `record` to
 * `EditModal` and omits it for `CreateModal`), sharing the context header, pay-period
 * date bounds, and amount validation across both lifecycles.
 */
const MessFoodingDisbursementModal = ({
  show,
  onHide,
  onSubmit,
  record = null,
  parentRecord = null,
  headerRecord = null,
  companies = [],
  preselectedCompany = '',
  initialHeader = '',
  payPeriod = null,
  initialDate = '',
  submitting = false,
}) => {
  const isEdit = Boolean(record)
  const activeHeaderRecord = parentRecord || headerRecord || null
  const headerInfo = record?.mess_fooding_header_information || {}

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

  const schema = useMemo(
    () => buildDisbursementSchema(!isEdit && !isLockedToHeader),
    [isEdit, isLockedToHeader],
  )

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      company: '',
      mess_fooding_header: '',
      date: '',
      amount: '',
    },
  })

  const { reset, setValue, getValues, control } = form
  const watchedCompany = useWatch({ control, name: 'company' })
  const watchedHeader = useWatch({ control, name: 'mess_fooding_header' })
  const activeCompany = watchedCompany || resolvedCompany

  // Load Mess Fooding Headers only when opened standalone in create mode
  const { data: headers = [], isLoading: headersLoading } = useQuery({
    queryKey: ['mess-fooding-disbursement-headers', activeCompany],
    queryFn: async () => {
      const res = await messFoodingDisbursementApi.getUtils({
        mess_fooding_header: 'true',
        company_id: activeCompany,
      })
      return Array.isArray(res?.mess_fooding_header)
        ? res.mess_fooding_header
        : res?.mess_fooding_header?.results || []
    },
    enabled: Boolean(show && !isEdit && activeCompany && !isLockedToHeader),
  })

  const activeHeaderObj = headers.find(
    (h) => String(h.id || h.pk) === String(watchedHeader || resolvedHeaderId),
  )

  const effectivePayPeriod =
    resolvedPayPeriodProp ||
    record?.pay_period_information ||
    record?.pay_period ||
    (activeHeaderObj?.pay_period_information
      ? activeHeaderObj.pay_period_information
      : activeHeaderObj
        ? {
            start_date: activeHeaderObj?.pay_period__start_date || activeHeaderObj?.pay_period_start_date,
            end_date: activeHeaderObj?.pay_period__end_date || activeHeaderObj?.pay_period_end_date,
          }
        : null)

  useEffect(() => {
    if (!show) return
    if (isEdit) {
      reset({
        company: resolvedCompany,
        mess_fooding_header: resolvedHeaderId,
        date: record.date || '',
        amount:
          record.amount !== null && record.amount !== undefined && record.amount !== ''
            ? String(record.amount)
            : '',
      })
    } else {
      const defaultDate = initialDate || getInitialDisbursementDate(resolvedPayPeriodProp)
      reset({
        company: resolvedCompany,
        mess_fooding_header: resolvedHeaderId,
        date: defaultDate,
        amount: '',
      })
    }
  }, [
    show,
    isEdit,
    record,
    resolvedCompany,
    resolvedHeaderId,
    initialDate,
    resolvedPayPeriodProp?.start_date,
    resolvedPayPeriodProp?.end_date,
    reset,
    resolvedPayPeriodProp,
  ])

  // Align date inside period bounds when selecting a header in standalone create mode
  useEffect(() => {
    if (!show || isEdit) return
    const periodStart = effectivePayPeriod?.start_date
    const periodEnd = effectivePayPeriod?.end_date
    if (!periodStart && !periodEnd) return

    const currentDate = getValues('date')
    const outOfBounds =
      !currentDate ||
      (periodStart && currentDate < periodStart) ||
      (periodEnd && currentDate > periodEnd)
    if (!outOfBounds) return

    const boundedDate = getInitialDisbursementDate({
      start_date: periodStart,
      end_date: periodEnd,
    })
    if (boundedDate && boundedDate !== currentDate) {
      setValue('date', boundedDate)
    }
  }, [show, isEdit, effectivePayPeriod?.start_date, effectivePayPeriod?.end_date, getValues, setValue])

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

  const handleFormSubmit = (values) => {
    const activeHeader = values.mess_fooding_header || resolvedHeaderId
    const amountStr = String(values.amount ?? '').trim()

    if (!isEdit && (!activeCompany || !activeHeader)) return

    if (effectivePayPeriod?.start_date && values.date < effectivePayPeriod.start_date) {
      showToast(
        `Disbursement date cannot be before ${formatDateText(effectivePayPeriod.start_date)}.`,
        'warning',
      )
      return
    }

    if (effectivePayPeriod?.end_date && values.date > effectivePayPeriod.end_date) {
      showToast(
        `Disbursement date cannot be after ${formatDateText(effectivePayPeriod.end_date)}.`,
        'warning',
      )
      return
    }

    onSubmit(
      isEdit
        ? { date: values.date, amount: amountStr }
        : {
            mess_fooding_header: Number(activeHeader),
            date: values.date,
            amount: amountStr,
          },
    )
  }

  const summaryCompany =
    activeHeaderRecord?.pay_period_information?.company_name ||
    activeHeaderRecord?.mess_fooding_information?.company_name ||
    headerInfo.mess_fooding_company ||
    record?.mess_fooding_company ||
    record?.company_name ||
    '—'
  const summaryLocation =
    activeHeaderRecord?.mess_fooding_information?.location_name ||
    activeHeaderRecord?.mess_fooding_location ||
    headerInfo.mess_fooding_location ||
    record?.mess_fooding_location ||
    record?.location_name ||
    '—'
  const summaryPeriod =
    activeHeaderRecord?.pay_period_information?.period_name ||
    payPeriod?.period_name ||
    activeHeaderRecord?.pay_period_name ||
    headerInfo.pay_period_name ||
    record?.pay_period_name ||
    '—'
  const summaryWindow =
    effectivePayPeriod?.start_date && effectivePayPeriod?.end_date
      ? `${formatDateText(effectivePayPeriod.start_date)} – ${formatDateText(effectivePayPeriod.end_date)}`
      : '—'
  const headerStatus =
    activeHeaderRecord?.status ||
    headerInfo.status ||
    record?.header_status ||
    '—'

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Mess Fooding Disbursement' : 'Add Mess Fooding Disbursement'}
      size="lg"
      form={form}
      submitLabel={isEdit ? 'Update Disbursement' : 'Save Disbursement'}
      submitIcon="solar:check-circle-broken"
      submitting={submitting}
      onSubmit={handleFormSubmit}
    >
      <div>
        <Row className="g-3">
          {isEdit || isLockedToHeader ? (
            <HeaderContextSummary
              company={summaryCompany}
              location={summaryLocation}
              period={summaryPeriod}
              windowText={summaryWindow}
              status={headerStatus}
              showStatus={isEdit}
            />
          ) : (
            <>
              <Col md={12}>
                <RHFDropdown
                  name="company"
                  type="company"
                  label="Company"
                  required
                  isClearable={false}
                  options={companies}
                  placeholder="Select Company"
                  disabled={Boolean(resolvedCompany)}
                  onValueChange={() => setValue('mess_fooding_header', '')}
                />
              </Col>

              <Col md={12}>
                <RHFSearchableDropdown
                  name="mess_fooding_header"
                  label="Mess Fooding Header"
                  required
                  options={headerOptions}
                  placeholder={headersLoading ? 'Loading headers...' : 'Select Mess Fooding Header'}
                  disabled={Boolean(initialHeader) || headersLoading || !watchedCompany}
                  showIcon={false}
                  isClearable={!initialHeader}
                />
              </Col>
            </>
          )}

          <Col md={6}>
            <RHFDatePicker
              name="date"
              label="Disbursement Date"
              required
              min={effectivePayPeriod?.start_date || ''}
              max={effectivePayPeriod?.end_date || ''}
            />
          </Col>

          <Col md={6}>
            <RHFTextInput
              name="amount"
              label="Amount (৳)"
              type="number"
              step="0.01"
              min="0"
              placeholder="0.00"
              required
            />
          </Col>
        </Row>
      </div>
    </CrudModal>
  )
}

export default MessFoodingDisbursementModal
