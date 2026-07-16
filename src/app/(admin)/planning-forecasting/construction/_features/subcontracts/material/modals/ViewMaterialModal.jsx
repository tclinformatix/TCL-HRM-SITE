'use client'

import React, { useCallback, useEffect, useState } from 'react'
import { Modal, Row, Col, Spinner } from 'react-bootstrap'
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard'
import ModalFooter from '@/components/ui/ModalFooter'
import { materialToScApi, subcontractPackageApi, workOrderApi, lookupApi } from '../../../../utils/constructionApi'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import { formatAmount } from '@/utils/numberFormatter'
import useModulePermissions from '@/hooks/useModulePermissions'

export default function ViewMaterialModal({ show, onHide, materialId }) {
  const { loading: permissionsLoading } = useModulePermissions('construction-subcontracts')

  const [detail, setDetail] = useState(null)
  const [loading, setLoading] = useState(true)
  const [apiError, setApiError] = useState(null)
  const [extraDetails, setExtraDetails] = useState({
    packageLabel: '',
    workOrderLabel: '',
    subcontractorLabel: '',
  })

  const loadDetail = useCallback(async (showLoading = true) => {
    if (!materialId) return
    if (showLoading === true) {
      setLoading(true)
    }
    setApiError(null)
    try {
      const res = await materialToScApi.get(materialId)
      const data = res?.data || res
      setDetail(data)

      // Fetch extra descriptive labels asynchronously
      let pLabel = data.package || '—'
      let woLabel = data.work_order || '—'
      let scLabel = data.subcontractor || '—'

      try {
        if (data.package) {
          const pkg = await subcontractPackageApi.get(data.package)
          if (pkg) pLabel = `${pkg.title} (${pkg.package_no})`
        }
      } catch {}

      try {
        if (data.work_order) {
          const wo = await workOrderApi.get(data.work_order)
          if (wo) woLabel = wo.wo_no || wo.id
        }
      } catch {}

      try {
        if (data.subcontractor && data.company) {
          const scRes = await lookupApi.subcontractors(data.company)
          const list = scRes?.results || scRes || []
          const match = list.find((x) => String(x.id) === String(data.subcontractor))
          if (match) {
            scLabel = match.label || match.vendor_name || match.name || scLabel
          }
        }
      } catch {}

      setExtraDetails({
        packageLabel: pLabel,
        workOrderLabel: woLabel,
        subcontractorLabel: scLabel,
      })
    } catch (err) {
      if (err.status === 404 || err.status === 500) {
        setApiError(err)
      } else {
        showToast(err.message || 'Failed to load material issue details.', 'danger')
      }
    } finally {
      if (showLoading === true) {
        setLoading(false)
      }
    }
  }, [materialId])

  useEffect(() => {
    if (show && materialId) {
      loadDetail(true)
    } else {
      setDetail(null)
      setExtraDetails({
        packageLabel: '',
        workOrderLabel: '',
        subcontractorLabel: '',
      })
    }
  }, [show, materialId]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Modal show={show} onHide={onHide} size="lg" centered scrollable className="view-modal">
      <Modal.Header closeButton className="border-bottom-0 pb-0">
        <Modal.Title className="w-100">
          <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
            <div>
              <span className="fs-5 fw-semibold text-dark">
                {detail ? `Material Issue — ${detail.item_ref || detail.material_issue_ref || '#' + detail.id}` : 'Material Issue Details'}
              </span>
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
                <DetailsField label="Item Reference" value={detail.item_ref || '—'} />
                <DetailsField label="Material Issue Ref" value={detail.material_issue_ref || '—'} fontMonospace />
                <DetailsField label="Package" value={extraDetails.packageLabel} />
                <DetailsField label="Work Order" value={extraDetails.workOrderLabel} fontMonospace />
                <DetailsField label="Subcontractor" value={extraDetails.subcontractorLabel} />
                <DetailsField label="Issue Date" value={detail.issue_date ? formatDate(detail.issue_date) : '—'} />
                <DetailsField label="Created At" value={detail.created_at ? formatDate(detail.created_at) : '—'} />
              </DetailsCard>
            </Col>
            <Col xs={12}>
              <DetailsCard title="Recovery Details" collapsible={false}>
                <DetailsField
                  label="Issued Quantity"
                  value={detail.issued_qty != null ? Number(detail.issued_qty).toFixed(3) : '—'}
                  fontMonospace
                />
                <DetailsField
                  label="Issue Value"
                  value={detail.issue_value != null ? formatAmount(detail.issue_value) : '—'}
                  fontMonospace
                  className="fw-semibold text-primary"
                />
                <DetailsField
                  label="Recovered Value"
                  value={detail.recovered_value != null ? formatAmount(detail.recovered_value) : '—'}
                  fontMonospace
                  className="text-success"
                />
                <DetailsField
                  label="Outstanding Recovery"
                  value={detail.outstanding_recovery != null ? formatAmount(detail.outstanding_recovery) : '—'}
                  fontMonospace
                  className="fw-semibold text-warning"
                />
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
