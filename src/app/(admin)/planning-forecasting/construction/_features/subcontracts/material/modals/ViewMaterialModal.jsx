'use client';

import { useEffect, useMemo } from 'react';
import { Col, Row, Spinner } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';
import {
  AppModal, showToast,
  formatDate,
  formatAmount,
  formatMoney,
} from '@/core';
import { DetailsCard, DetailsField } from '@/core';
import { materialToScApi } from '../../../../utils/constructionApi';

export default function ViewMaterialModal({ show, onHide, materialId }) {
  const {
    data: detail = null,
    isFetching: loading,
    error: queryError,
  } = useQuery({
    queryKey: ['pf-sc-material-detail', materialId],
    queryFn: async () => {
      const res = await materialToScApi.get(materialId);
      return res?.data || res;
    },
    enabled: Boolean(show && materialId),
    retry: false,
  });

  const apiError = queryError && (queryError.status === 404 || queryError.status === 500) ? queryError : null;

  useEffect(() => {
    if (queryError && queryError.status !== 404 && queryError.status !== 500) {
      showToast(queryError.message || 'Failed to load material issue details.', 'danger');
    }
  }, [queryError]);

  const extraDetails = useMemo(() => {
    if (!detail) {
      return { packageLabel: '', workOrderLabel: '', subcontractorLabel: '' };
    }
    const pLabel = detail.package
      ? `${detail.package.title || ''} (${detail.package.package_no || ''})`
      : '—';
    const woLabel = detail.work_order
      ? (detail.work_order.wo_no || detail.work_order.id || '—')
      : '—';
    let scLabel = '—';
    if (detail.subcontractor) {
      const name = detail.subcontractor.supplier_name || detail.subcontractor.name || '';
      const code = detail.subcontractor.vendor_code || '';
      scLabel = name && code ? `${name} (${code})` : (name || code || '—');
    }
    return {
      packageLabel: pLabel,
      workOrderLabel: woLabel,
      subcontractorLabel: scLabel,
    };
  }, [detail]);

  const title = detail
    ? `Material Issue — ${detail.item_ref || detail.material_issue_ref || `#${detail.id}`}`
    : 'Material Issue Details';

  return (
    <AppModal
      show={show}
      onHide={onHide}
      size="lg"
      title={title}
      showSubmit={false}
      cancelLabel="Close"
      scrollable
    >
      {loading ? (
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
              <DetailsField
                label="Material Issue Ref"
                value={detail.material_issue_ref || '—'}
                fontMonospace
              />
              <DetailsField label="Package" value={extraDetails.packageLabel} />
              <DetailsField
                label="Work Order"
                value={extraDetails.workOrderLabel}
                fontMonospace
              />
              <DetailsField label="Subcontractor" value={extraDetails.subcontractorLabel} />
              <DetailsField
                label="Issue Date"
                value={detail.issue_date ? formatDate(detail.issue_date) : '—'}
              />
              <DetailsField
                label="Created At"
                value={detail.created_at ? formatDate(detail.created_at) : '—'}
              />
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
                value={detail.recovered_value != null ? formatMoney(detail.recovered_value) : '—'}
                fontMonospace
                className="text-success"
              />
              <DetailsField
                label="Outstanding Recovery"
                value={
                  detail.outstanding_recovery != null
                    ? formatMoney(detail.outstanding_recovery)
                    : '—'
                }
                fontMonospace
                className="fw-semibold text-warning"
              />
            </DetailsCard>
          </Col>
        </Row>
      ) : null}
    </AppModal>
  );
}
