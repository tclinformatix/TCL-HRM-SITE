'use client'

import React, { useState, useEffect } from 'react'
import { Row, Col, Spinner } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import { payPeriodApi } from '../utils/payPeriodApi'
import StatusBadge from '@/components/ui/StatusBadge'
import moment from 'moment'

const ViewPayPeriodModal = ({ show, onHide, recordId }) => {
  const [loading, setLoading] = useState(false)
  const [details, setDetails] = useState(null)

  useEffect(() => {
    if (show && recordId) {
      const loadDetails = async () => {
        setLoading(true)
        try {
          const res = await payPeriodApi.getDetails(recordId)
          setDetails(res)
        } catch (err) {
          console.error('Failed to load pay period details:', err)
        } finally {
          setLoading(false)
        }
      }
      loadDetails()
    } else {
      setDetails(null)
    }
  }, [show, recordId])

  const formatDate = (dateStr) => {
    if (!dateStr) return '—'
    return moment(dateStr).format('MMMM D, YYYY')
  }

  const formatDateTime = (dateTimeStr) => {
    if (!dateTimeStr) return '—'
    return moment(dateTimeStr).format('MMMM D, YYYY, h:mm a')
  }

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Pay Period Details"
      size="md"
      showSubmit={false}
      cancelLabel="Close">
      {loading ? (
        <div className="text-center py-4">
          <Spinner animation="border" variant="primary" size="sm" className="me-2" />
          <span className="text-muted">Loading details…</span>
        </div>
      ) : details ? (
        <div className="p-1">
          {/* Header information */}
          <div className="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom border-light-subtle">
            <div>
              <h5 className="fs-15 fw-bold text-dark mb-0">{details.period_name}</h5>
              <small className="text-muted font-monospace">ID: #{details.id}</small>
            </div>
            <StatusBadge value={details.status} />
          </div>

          <Row className="g-3">
            <Col xs={12}>
              <div className="bg-light bg-opacity-50 p-2 rounded border border-light-subtle">
                <small className="text-muted d-block fs-11 text-uppercase fw-semibold mb-1">Company</small>
                <div className="fw-semibold text-dark fs-13">
                  {details.company_name || '—'} ({details.company_short_name || '—'})
                </div>
              </div>
            </Col>

            <Col xs={6}>
              <small className="text-muted d-block fs-11 text-uppercase fw-semibold mb-1">Start Date</small>
              <div className="text-dark fw-semibold fs-13 font-monospace">{formatDate(details.start_date)}</div>
            </Col>

            <Col xs={6}>
              <small className="text-muted d-block fs-11 text-uppercase fw-semibold mb-1">End Date</small>
              <div className="text-dark fw-semibold fs-13 font-monospace">{formatDate(details.end_date)}</div>
            </Col>

            <Col xs={6}>
              <small className="text-muted d-block fs-11 text-uppercase fw-semibold mb-1">Payment Date</small>
              <div className="text-dark fw-semibold fs-13 font-monospace">{formatDate(details.payment_date)}</div>
            </Col>

            <Col xs={6}>
              <small className="text-muted d-block fs-11 text-uppercase fw-semibold mb-1">Days Count</small>
              <div className="text-dark fw-semibold fs-13">{details.days_count != null ? `${details.days_count} days` : '—'}</div>
            </Col>

            <Col xs={6}>
              <small className="text-muted d-block fs-11 text-uppercase fw-semibold mb-1">Processed Date</small>
              <div className="text-dark fw-semibold fs-13 font-monospace">{formatDate(details.payroll_processed_date)}</div>
            </Col>

            <Col xs={6}>
              <small className="text-muted d-block fs-11 text-uppercase fw-semibold mb-1">Finalized Date</small>
              <div className="text-dark fw-semibold fs-13 font-monospace">{formatDate(details.payroll_finalized_date)}</div>
            </Col>

            <Col xs={6}>
              <small className="text-muted d-block fs-11 text-uppercase fw-semibold mb-1">Created At</small>
              <div className="text-muted fs-12 font-monospace">{formatDateTime(details.created_at)}</div>
            </Col>

            <Col xs={6}>
              <small className="text-muted d-block fs-11 text-uppercase fw-semibold mb-1">Last Updated</small>
              <div className="text-muted fs-12 font-monospace">{formatDateTime(details.updated_at)}</div>
            </Col>
          </Row>
        </div>
      ) : (
        <div className="text-center py-4 text-muted">
          No details found.
        </div>
      )}
    </AppModal>
  )
}

export default ViewPayPeriodModal
