'use client';

import { useCallback, useEffect, useState } from 'react';
import { Col, Row, Spinner } from 'react-bootstrap';
import { AppModal, showToast } from '@/core';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';
import formatDate from '@/utils/formatDate';
import { formatAmount, formatMoney } from '@/utils/numberFormatter';
import { materialToScApi } from '../../../../utils/constructionApi';

export default function ViewMaterialModal({ show, onHide, materialId }) {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState(null);
  const [extraDetails, setExtraDetails] = useState({
    packageLabel: '',
    workOrderLabel: '',
    subcontractorLabel: '',
  });

  const loadDetail = useCallback(async (showLoading = true) => {
    if (!materialId) return;
    if (showLoading === true) {
      setLoading(true);
    }
    setApiError(null);
    try {
      const res = await materialToScApi.get(materialId);
      const data = res?.data || res;
      setDetail(data);

      let pLabel = '—';
      let woLabel = '—';
      let scLabel = '—';

      if (data.package) {
        pLabel = `${data.package.title || ''} (${data.package.package_no || ''})`;
      }

      if (data.work_order) {
        woLabel = data.work_order.wo_no || data.work_order.id || '—';
      }

      if (data.subcontractor) {
        const name = data.subcontractor.supplier_name || data.subcontractor.name || '';
        const code = data.subcontractor.vendor_code || '';
        if (name && code) scLabel = `${name} (${code})`;
        else scLabel = name || code || '—';
      }

      setExtraDetails({
        packageLabel: pLabel,
        workOrderLabel: woLabel,
        subcontractorLabel: scLabel,
      });
    } catch (err) {
      if (err.status === 404 || err.status === 500) {
        setApiError(err);
      } else {
        showToast(err.message || 'Failed to load material issue details.', 'danger');
      }
    } finally {
      if (showLoading === true) {
        setLoading(false);
      }
    }
  }, [materialId]);

  useEffect(() => {
    if (show && materialId) {
      loadDetail(true);
    } else {
      setDetail(null);
      setExtraDetails({
        packageLabel: '',
        workOrderLabel: '',
        subcontractorLabel: '',
      });
    }
  }, [show, materialId, loadDetail]);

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
