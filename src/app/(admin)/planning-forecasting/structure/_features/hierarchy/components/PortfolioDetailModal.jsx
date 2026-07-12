'use client'

import { useEffect, useState } from 'react'
import { Modal, Spinner, Row, Col } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import StatusBadge from '@/components/planning/StatusBadge'
import formatDate from '@/utils/formatDate'
import { portfolioApi } from '../../../utils/structureApi'
import { showToast } from '@/utils/toast'
import AppButton from '@/components/ui/AppButton'

const PortfolioDetailModal = ({ show, onHide, portfolioId }) => {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!show || !portfolioId) return

    const fetchDetails = async () => {
      setLoading(true)
      try {
        const res = await portfolioApi.get(portfolioId)
        setData(res?.data || res)
      } catch (err) {
        showToast(err.message || 'Failed to fetch portfolio details.', 'danger')
        onHide()
      } finally {
        setLoading(false)
      }
    }

    fetchDetails()
  }, [show, portfolioId, onHide])

  return (
    <Modal show={show} onHide={onHide} centered size="lg" backdrop="static" className="animate__animated animate__fadeIn">
      <Modal.Header closeButton className="border-0 pb-0">
        <Modal.Title className="fs-18 fw-semibold text-primary d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:folder-with-files-broken" className="fs-22" />
          Portfolio Details
        </Modal.Title>
      </Modal.Header>
      <Modal.Body className="pt-2">
        {loading ? (
          <div className="text-center py-5 text-muted">
            <Spinner animation="border" size="sm" className="me-2" />
            Loading portfolio details…
          </div>
        ) : data ? (
          <div className="px-1">
            <div className="d-flex align-items-center justify-content-between mb-4 pb-3 border-bottom flex-wrap gap-2">
              <div>
                <h4 className="mb-1 text-dark fw-bold">{data.name}</h4>
                <div className="d-flex align-items-center gap-2 text-muted small">
                  <span className="font-monospace bg-light px-2 py-0.5 rounded fw-semibold">{data.code}</span>
                  <span>•</span>
                  <span>{data.company_name}</span>
                </div>
              </div>
              <div className="d-flex align-items-center gap-2">
                <StatusBadge value={data.status} status_display={data.status_display} />
              </div>
            </div>

            <Row className="g-3">
              <Col md={6}>
                <div className="p-3 bg-light rounded border border-light-subtle h-100">
                  <div className="text-muted small fw-semibold text-uppercase mb-2 d-flex align-items-center gap-1">
                    <IconifyIcon icon="solar:user-broken" className="text-primary" />
                    Ownership
                  </div>
                  <div>
                    <div className="fw-medium text-dark">{data.owner_name || '—'}</div>
                    <div className="text-muted small">ID: {data.owner || '—'}</div>
                  </div>
                </div>
              </Col>

              <Col md={6}>
                <div className="p-3 bg-light rounded border border-light-subtle h-100">
                  <div className="text-muted small fw-semibold text-uppercase mb-2 d-flex align-items-center gap-1">
                    <IconifyIcon icon="solar:calendar-broken" className="text-primary" />
                    Timeline
                  </div>
                  <div className="d-flex align-items-center gap-3">
                    <div>
                      <div className="text-muted xs-text">Start Date</div>
                      <div className="fw-medium text-dark">{data.start_date ? formatDate(data.start_date) : '—'}</div>
                    </div>
                    <div className="text-muted align-self-end mb-1">→</div>
                    <div>
                      <div className="text-muted xs-text">End Date</div>
                      <div className="fw-medium text-dark">{data.end_date ? formatDate(data.end_date) : '—'}</div>
                    </div>
                  </div>
                </div>
              </Col>

              <Col md={12}>
                <div className="p-3 bg-light rounded border border-light-subtle">
                  <div className="text-muted small fw-semibold text-uppercase mb-2 d-flex align-items-center gap-1">
                    <IconifyIcon icon="solar:align-left-broken" className="text-primary" />
                    Description
                  </div>
                  <p className="text-dark mb-0 whitespace-pre-wrap small leading-relaxed">
                    {data.description || 'No description provided.'}
                  </p>
                </div>
              </Col>

              <Col md={6}>
                <div className="p-3 bg-light rounded border border-light-subtle h-100">
                  <div className="text-muted small fw-semibold text-uppercase mb-1 d-flex align-items-center gap-1">
                    <IconifyIcon icon="solar:widget-broken" className="text-primary" />
                    Structure
                  </div>
                  <div className="d-flex align-items-baseline gap-1">
                    <span className="fs-22 fw-bold text-dark">{data.program_count}</span>
                    <span className="text-muted small">program{data.program_count !== 1 ? 's' : ''} attached</span>
                  </div>
                </div>
              </Col>

              <Col md={6}>
                <div className="p-3 bg-light rounded border border-light-subtle h-100">
                  <div className="text-muted small fw-semibold text-uppercase mb-2 d-flex align-items-center gap-1">
                    <IconifyIcon icon="solar:clock-circle-broken" className="text-primary" />
                    Audit Logs
                  </div>
                  <div className="xs-text text-muted">
                    <div className="mb-1">Created: {data.created_at ? formatDate(data.created_at) : '—'}</div>
                    <div>Updated: {data.updated_at ? formatDate(data.updated_at) : '—'}</div>
                  </div>
                </div>
              </Col>
            </Row>
          </div>
        ) : (
          <div className="text-center py-5 text-muted">Failed to load details.</div>
        )}
      </Modal.Body>
      <Modal.Footer className="border-0">
        <AppButton variant="secondary" onClick={onHide}>Close</AppButton>
      </Modal.Footer>
    </Modal>
  )
}

export default PortfolioDetailModal
