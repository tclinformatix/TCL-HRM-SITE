'use client'

import React, { useCallback, useEffect, useState } from 'react'
import { Modal, Row, Col, Spinner } from 'react-bootstrap'
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard'
import StatusBadge from '@/components/ui/StatusBadge'
import ModalFooter from '@/components/ui/ModalFooter'
import { workOrderApi } from '../../../../utils/constructionApi'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import { formatAmount } from '@/utils/numberFormatter'
import useModulePermissions from '@/hooks/useModulePermissions'

export default function ViewWorkOrderModal({ show, onHide, workOrderId }) {
  const { loading: permissionsLoading } = useModulePermissions('subcontract-work-orders')

  const [detail, setDetail] = useState(null)
  const [loading, setLoading] = useState(true)
  const [apiError, setApiError] = useState(null)

  const loadDetail = useCallback(async (showLoading = true) => {
    if (!workOrderId) return
    if (showLoading === true) {
      setLoading(true)
    }
    setApiError(null)
    try {
      const res = await workOrderApi.get(workOrderId)
      const data = res?.data || res
      setDetail(data)
    } catch (err) {
      if (err.status === 404 || err.status === 500) {
        setApiError(err)
      } else {
        showToast(err.message || 'Failed to load work order details.', 'danger')
      }
    } finally {
      if (showLoading === true) {
        setLoading(false)
      }
    }
  }, [workOrderId])

  useEffect(() => {
    if (show && workOrderId) {
      loadDetail(true)
    } else {
      setDetail(null)
    }
  }, [show, workOrderId]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Modal show={show} onHide={onHide} size="lg" centered scrollable className="view-modal">
      <Modal.Header closeButton className="border-bottom-0 pb-0">
        <Modal.Title className="w-100">
          <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
            <div>
              <span className="fs-5 fw-semibold text-dark">
                {detail ? `Work Order — ${detail.wo_no || '#' + detail.id}` : 'Work Order Details'}
              </span>
              {detail && (
                <div className="d-flex align-items-center gap-2 mt-1 fs-13">
                  <StatusBadge value={detail.status} status_display={detail.status_display} />
                  {detail.project && (
                    <span className="text-muted font-monospace">{detail.project}</span>
                  )}
                </div>
              )}
            </div>
          </div>
        </Modal.Title>
      </Modal.Header>

      <Modal.Body className="pt-3">
        {loading || permissionsLoading ? (
          <div className="d-flex justify-content-center align-items-center py-5">
            <Spinner animation="border" variant="primary" role="status" className="me-2" />
            <span>Loading Details...</span>
          </div>
        ) : apiError ? (
          <div className="text-center py-5 text-danger">
            <h5>Failed to load details</h5>
            <p className="text-muted mb-0">{apiError.message || 'An error occurred.'}</p>
          </div>
        ) : detail ? (
          <Row className="gy-3 gx-3">
            <Col xs={12}>
              <DetailsCard title="Specifications" collapsible={false}>
                <DetailsField label="Work Order Number" value={detail.wo_no} fontMonospace />
                <DetailsField label="Project Code" value={detail.project_code || detail.project} fontMonospace />
                <DetailsField label="Issued To Type" value={detail.issued_to_type === 'own_team' ? 'Own Team' : 'Subcontractor'} />
                {detail.issued_to_type === 'own_team' ? (
                  <DetailsField
                    label="Team"
                    value={
                      detail.team?.code
                        ? `${detail.team.name} (${detail.team.code})`
                        : detail.team?.name || detail.team || '—'
                    }
                  />
                ) : (
                  <DetailsField
                    label="Subcontractor"
                    value={
                      detail.subcontractor?.code
                        ? `${detail.subcontractor.supplier_name} (${detail.subcontractor.code})`
                        : detail.subcontractor?.supplier_name || detail.subcontractor || '—'
                    }
                  />
                )}
                <DetailsField
                  label="Value"
                  value={detail.value != null ? `${formatAmount(detail.value)}` : '—'}
                  fontMonospace
                  className="fw-semibold text-primary"
                />
                <DetailsField label="Start Date" value={detail.start_date ? formatDate(detail.start_date) : '—'} />
                <DetailsField label="Due Date" value={detail.due_date ? formatDate(detail.due_date) : '—'} />
                <DetailsField
                  label="Linked Package"
                  value={
                    detail.package_detail
                      ? `${detail.package_detail.title} (${detail.package_detail.package_no})`
                      : detail.package || '—'
                  }
                />
                <DetailsField
                  label="Linked Task"
                  value={
                    detail.schedule_task_detail
                      ? `${detail.schedule_task_detail.wbs_code} - ${detail.schedule_task_detail.task_name}`
                      : detail.schedule_task || '—'
                  }
                />
                {detail.scope_description && (
                  <Col xs={12} className="mt-2">
                    <div className="text-muted fs-12 mb-1">Scope Description</div>
                    <div className="p-2 bg-light rounded text-secondary fs-13" style={{ whiteSpace: 'pre-wrap' }}>
                      {detail.scope_description}
                    </div>
                  </Col>
                )}
              </DetailsCard>
            </Col>
          </Row>
        ) : null}
      </Modal.Body>

      <ModalFooter
        onCancel={onHide}
        cancelLabel="Close"
        showSubmit={false}
      />
    </Modal>
  )
}
