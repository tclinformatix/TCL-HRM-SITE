'use client'

import React, { useState, useEffect } from 'react'
import { Row, Col, Spinner } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import { taxBracketApi } from '../utils/taxBracketApi'
import StatusBadge from '@/components/ui/StatusBadge'


const ViewTaxBracketModal = ({ show, onHide, recordId }) => {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [details, setDetails] = useState(null)

  useEffect(() => {
    const fetchDetails = async () => {
      if (!recordId) return
      setLoading(true)
      setError(null)
      try {
        const data = await taxBracketApi.getDetails(recordId)
        setDetails(data)
      } catch (err) {
        console.error('Error fetching tax bracket details:', err)
        setError(err.message || 'Failed to load details.')
      } finally {
        setLoading(false)
      }
    }

    if (show && recordId) {
      fetchDetails()
    } else {
      setDetails(null)
    }
  }, [show, recordId])

  const renderDetailField = (label, value, isMonospace = false) => (
    <div className="pb-3 border-bottom border-light">
      <div className="fs-12 text-muted fw-semibold text-uppercase mb-1">{label}</div>
      <div className={`fs-14 fw-medium text-dark ${isMonospace ? 'font-monospace' : ''}`}>
        {value !== null && value !== undefined && value !== '' ? value : '—'}
      </div>
    </div>
  )

  const formatAmount = (val) => {
    if (val === null || val === undefined || val === '') return '—'
    return Number(val).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  }

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Tax Bracket Details"
      size="lg"
      showSubmit={false}
      cancelLabel="Close">
      {loading ? (
        <div className="d-flex justify-content-center align-items-center py-5">
          <Spinner animation="border" variant="primary" role="status" className="me-2" />
          <span className="text-muted fw-medium">Loading details...</span>
        </div>
      ) : error ? (
        <div className="text-center py-4">
          <div className="text-danger fw-semibold mb-2">Error</div>
          <div className="text-muted">{error}</div>
        </div>
      ) : details ? (
        <Row className="g-3">
          <Col md={6}>
            {renderDetailField('Bracket Name', details.bracket_name)}
          </Col>
          <Col md={6}>
            {renderDetailField(
              'Status',
              <StatusBadge value={details.is_active} />
            )}
          </Col>

          <Col md={6}>
            {renderDetailField('Company Name', details.company_name)}
          </Col>
          <Col md={6}>
            <div className="pb-3 border-bottom border-light">
              <div className="fs-12 text-muted fw-semibold text-uppercase mb-1">Gender</div>
              <div className="fs-14 fw-medium text-dark text-capitalize">
                {details.gender || '—'}
              </div>
            </div>
          </Col>

          <Col md={6}>
            {renderDetailField('Min Amount', formatAmount(details.min_amount), true)}
          </Col>
          <Col md={6}>
            {renderDetailField(
              'Max Amount',
              details.max_amount !== null && details.max_amount !== undefined
                ? formatAmount(details.max_amount)
                : 'Rest of Income (No Limit)',
              true
            )}
          </Col>

          <Col md={6}>
            {renderDetailField(
              'Tax Rate',
              details.tax_rate !== null && details.tax_rate !== undefined ? `${Number(details.tax_rate).toFixed(2)}%` : '—',
              true
            )}
          </Col>
          <Col md={6}>
            {renderDetailField('Effective From', details.effective_from, true)}
          </Col>

          <Col md={6}>
            {renderDetailField('Effective To', details.effective_to, true)}
          </Col>
          <Col md={6}>
            {renderDetailField(
              'Created At',
              details.created_at ? new Date(details.created_at).toLocaleString() : '—',
              true
            )}
          </Col>

          <Col md={6}>
            {renderDetailField(
              'Last Updated At',
              details.updated_at ? new Date(details.updated_at).toLocaleString() : '—',
              true
            )}
          </Col>
        </Row>
      ) : (
        <div className="text-center py-4 text-muted">No details found.</div>
      )}
    </AppModal>
  )
}

export default ViewTaxBracketModal
