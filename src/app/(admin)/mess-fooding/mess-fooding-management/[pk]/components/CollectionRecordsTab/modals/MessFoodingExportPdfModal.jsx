'use client'

import React, { useState, useEffect } from 'react'
import { Col, Form, Row } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { showToast } from '@/utils/toast'
import { messFoodingDebitedApi } from '../utils/messFoodingCollectionApi'

const MessFoodingExportPdfModal = ({
  show,
  onHide,
  company,
  payPeriodOptions = [],
  defaultPayPeriod = '',
  defaultHeader = '',
  lockSelection = false,
  onExportSuccess,
}) => {
  const [payPeriodId, setPayPeriodId] = useState('')
  const [headerId, setHeaderId] = useState('')
  const [headerOptions, setHeaderOptions] = useState([])
  const [headersLoading, setHeadersLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [validated, setValidated] = useState(false)

  // Initialize form when modal opens
  useEffect(() => {
    if (show) {
      setPayPeriodId(defaultPayPeriod ? String(defaultPayPeriod) : '')
      setHeaderId(defaultHeader ? String(defaultHeader) : '')
      setValidated(false)
      setSubmitting(false)
    } else {
      setHeaderOptions([])
    }
  }, [show, defaultPayPeriod, defaultHeader])

  // Fetch headers whenever company or payPeriodId changes
  useEffect(() => {
    if (!show || !company || !payPeriodId) {
      setHeaderOptions([])
      setHeaderId('')
      return
    }

    let active = true
    const fetchHeaders = async () => {
      setHeadersLoading(true)
      try {
        const res = await messFoodingDebitedApi.getUtils({
          company_id: company,
          pay_period_id: payPeriodId,
          mess_fooding_header: 'true',
        })
        if (active) {
          const raw = Array.isArray(res?.mess_fooding_header)
            ? res.mess_fooding_header
            : res?.mess_fooding_header?.results || []

          const opts = raw.map((item) => {
            const loc = item.mess_fooding__location__name || item.mess_fooding_location || ''
            const period = item.pay_period__period_name || item.pay_period_name || ''
            const status = item.status ? ` [${item.status}]` : ''
            const label = loc && period ? `${loc} - ${period}${status}` : loc || period || `Header #${item.id || item.pk}`
            return {
              value: String(item.id || item.pk),
              label,
            }
          })
          setHeaderOptions(opts)

          // Auto-select header if defaultHeader exists in fetched options or only 1 option
          if (defaultHeader && opts.some((o) => o.value === String(defaultHeader))) {
            setHeaderId(String(defaultHeader))
          } else if (opts.length === 1) {
            setHeaderId(opts[0].value)
          }
        }
      } catch (err) {
        console.error('[MessFoodingExportPdfModal] Failed to load headers:', err)
      } finally {
        if (active) setHeadersLoading(false)
      }
    }

    fetchHeaders()
    return () => {
      active = false
    }
  }, [show, company, payPeriodId, defaultHeader])

  const handlePayPeriodChange = (val) => {
    const value = val?.target?.value !== undefined ? val.target.value : val
    setPayPeriodId(value ? String(value) : '')
    setHeaderId('')
  }

  const handleHeaderChange = (val) => {
    const value = val?.target?.value !== undefined ? val.target.value : val
    setHeaderId(value ? String(value) : '')
  }

  const handleSubmit = async (e) => {
    if (e && typeof e.preventDefault === 'function') {
      e.preventDefault()
    }
    setValidated(true)

    if (!payPeriodId) {
      showToast('Please select a Pay Period.', 'warning')
      return
    }

    setSubmitting(true)
    try {
      const params = {
        company_id: company || undefined,
        pay_period_id: payPeriodId,
      }
      if (headerId) {
        params.mess_fooding_header_id = headerId
      }

      const { blob, filename } = await messFoodingDebitedApi.exportPdf(params)
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename || 'mess_fooding_debited.pdf'
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)

      showToast('PDF exported successfully.', 'success')
      if (onExportSuccess) onExportSuccess()
      onHide()
    } catch (err) {
      console.error('[MessFoodingExportPdfModal] Export error:', err)
      showToast(err.message || 'Failed to export PDF.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Export Mess Fooding PDF"
      size="md"
      onSubmit={handleSubmit}
      submitLabel={submitting ? 'Exporting...' : 'Export PDF'}
      submitIcon="solar:file-text-broken"
      submitVariant="danger"
      submitting={submitting}
      submitDisabled={!payPeriodId || submitting}
      cancelLabel="Cancel"
    >
      <Form onSubmit={handleSubmit} noValidate>
        {/* Info Box */}
        <div className="p-3 mb-3 border border-light-subtle rounded-3 bg-light-subtle d-flex align-items-start gap-2">
          <IconifyIcon icon="solar:info-circle-broken" className="text-primary fs-18 mt-1 flex-shrink-0" />
          <div className="fs-12 text-muted">
            Select the <strong>Pay Period</strong> and <strong>Mess Fooding Header</strong> to export the debited collection report in PDF format.
          </div>
        </div>

        <Row className="g-3">
          {/* Pay Period Selection */}
          <Col xs={12}>
            <UniversalSearchableDropdown
              label="Pay Period"
              required
              options={payPeriodOptions}
              value={payPeriodId}
              onChange={handlePayPeriodChange}
              placeholder="Select Pay Period..."
              disabled={lockSelection || !company || submitting}
              showIcon={false}
              isClearable={false}
              isInvalid={validated && !payPeriodId}
              feedbackText="Pay Period is required."
            />
          </Col>

          {/* Mess Fooding Header Selection */}
          <Col xs={12}>
            <UniversalSearchableDropdown
              label="Mess Fooding Header"
              options={headerOptions}
              value={headerId}
              onChange={handleHeaderChange}
              placeholder={
                !payPeriodId
                  ? 'Select Pay Period first...'
                  : headersLoading
                    ? 'Loading headers...'
                    : 'Select Mess Fooding Header (optional or specific)...'
              }
              disabled={lockSelection || !company || !payPeriodId || headersLoading || submitting}
              showIcon={false}
              isClearable={!lockSelection}
            />
            {payPeriodId && !headersLoading && headerOptions.length === 0 && (
              <small className="text-muted mt-1 d-block">
                No headers found for the selected pay period.
              </small>
            )}
          </Col>
        </Row>
      </Form>
    </AppModal>
  )
}

export default MessFoodingExportPdfModal
