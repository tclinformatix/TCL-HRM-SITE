'use client'

import { useEffect, useState } from 'react'
import { Modal, Spinner, Row, Col, Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import StatusBadge from '@/components/planning/StatusBadge'
import formatDate from '@/utils/formatDate'
import { templateApi } from '../../../utils/structureApi'
import { showToast } from '@/utils/toast'
import AppButton from '@/components/ui/AppButton'

const TemplateDetailModal = ({ show, onHide, templateId }) => {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!show || !templateId) return

    const fetchDetails = async () => {
      setLoading(true)
      try {
        const res = await templateApi.get(templateId)
        setData(res?.data || res)
      } catch (err) {
        showToast(err.message || 'Failed to fetch template details.', 'danger')
        onHide()
      } finally {
        setLoading(false)
      }
    }

    fetchDetails()
  }, [show, templateId, onHide])

  const items = data?.items || data?.template_items || []

  return (
    <Modal show={show} onHide={onHide} centered size="lg" backdrop="static" className="animate__animated animate__fadeIn">
      <Modal.Header closeButton className="border-0 pb-0">
        <Modal.Title className="fs-18 fw-semibold text-primary d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:copy-broken" className="fs-22" />
          Template Details
        </Modal.Title>
      </Modal.Header>
      <Modal.Body className="pt-2">
        {loading ? (
          <div className="text-center py-5 text-muted">
            <Spinner animation="border" size="sm" className="me-2" />
            Loading template details…
          </div>
        ) : data ? (
          <div className="px-1">
            <div className="d-flex align-items-center justify-content-between mb-4 pb-3 border-bottom flex-wrap gap-2">
              <div>
                <h4 className="mb-1 text-dark fw-bold">{data.name}</h4>
                <div className="d-flex align-items-center gap-2 text-muted small">
                  <span className="text-capitalize bg-light px-2 py-0.5 rounded fw-semibold">{data.template_type}</span>
                  <span>•</span>
                  <span>{data.company_name}</span>
                </div>
              </div>
              <div className="d-flex align-items-center gap-2">
                <StatusBadge
                  value={data.is_active ? 'active' : 'inactive'}
                  status_display={data.is_active ? 'Active' : 'Inactive'}
                />
              </div>
            </div>

            <Row className="g-3">
              <Col md={12}>
                <div className="p-3 bg-light rounded border border-light-subtle">
                  <div className="text-muted small fw-semibold text-uppercase mb-1 d-flex align-items-center gap-1">
                    <IconifyIcon icon="solar:document-text-broken" className="text-primary" />
                    Description
                  </div>
                  <div className="text-dark fs-14 fw-normal" style={{ whiteSpace: 'pre-wrap' }}>
                    {data.description || 'No description provided.'}
                  </div>
                </div>
              </Col>

              <Col md={6}>
                <div className="p-3 bg-light rounded border border-light-subtle h-100">
                  <div className="text-muted small fw-semibold text-uppercase mb-2 d-flex align-items-center gap-1">
                    <IconifyIcon icon="solar:widget-broken" className="text-primary" />
                    Category Classification
                  </div>
                  <div>
                    <div className="fw-medium text-dark">{data.category_name || '—'}</div>
                    {data.category && <div className="text-muted small">ID: {data.category}</div>}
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
                    <div className="mb-1">Created By: {data.created_by || '—'}</div>
                    <div className="mb-1">Created: {data.created_at ? formatDate(data.created_at) : '—'}</div>
                    <div>Updated: {data.updated_at ? formatDate(data.updated_at) : '—'}</div>
                  </div>
                </div>
              </Col>

              <Col md={12} className="pt-2">
                <div className="text-muted small fw-semibold text-uppercase mb-2 d-flex align-items-center gap-1">
                  <IconifyIcon icon="solar:checklist-broken" className="text-primary" />
                  Template Items ({items.length})
                </div>
                {items.length === 0 ? (
                  <div className="p-3 border rounded text-center text-muted small bg-light bg-opacity-50">
                    No items in this template yet.
                  </div>
                ) : (
                  <div className="border rounded bg-light bg-opacity-25" style={{
                    maxHeight: '300px',
                    overflowY: 'auto',
                  }}>
                    {items.map((it, idx) => (
                      <div
                        key={it.id || idx}
                        className={`d-flex align-items-center justify-content-between p-2.5 ${
                          idx !== items.length - 1 ? 'border-bottom' : ''
                        }`}
                      >
                        <div className="d-flex align-items-center gap-2 flex-wrap">
                          {it.wbs_code && (
                            <span className="font-monospace text-primary bg-primary bg-opacity-10 px-1.5 py-0.5 rounded small fw-bold">
                              {it.wbs_code}
                            </span>
                          )}
                          <span className="fw-semibold text-dark fs-13">{it.name}</span>
                          <Badge bg="light" className="text-muted border px-2 py-1 text-capitalize">
                            {it.item_type}
                          </Badge>
                        </div>
                        <div className="d-flex align-items-center gap-3 text-muted small">
                          {it.default_duration_days != null && (
                            <span className="d-flex align-items-center gap-0.5">
                              <IconifyIcon icon="solar:clock-circle-broken" className="text-muted" />
                              {it.default_duration_days} days
                            </span>
                          )}
                          {it.default_offset_days != null && (
                            <span className="d-flex align-items-center gap-0.5">
                              <IconifyIcon icon="solar:double-alt-arrow-right-broken" className="text-muted" />
                              {it.default_offset_days} offset
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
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

export default TemplateDetailModal
