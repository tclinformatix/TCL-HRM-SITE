'use client';

import React, { useEffect, useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import { AppModal, IconifyIcon, formatDate, showToast } from '@/core';
import StatusBadge from '@/components/planning/StatusBadge';
import { businessUnitApi } from '../../../utils/structureApi';

const BusinessUnitDetailModal = ({ show, onHide, buId }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!show || !buId) return;
    let alive = true;
    setLoading(true);
    businessUnitApi
      .get(buId)
      .then((res) => {
        if (alive) setData(res?.data || res);
      })
      .catch((err) => {
        if (!alive) return;
        showToast(err.message || 'Failed to fetch business unit details.', 'danger');
        onHide();
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [show, buId, onHide]);

  return (
    <AppModal
      show={show}
      onHide={onHide}
      size="lg"
      showSubmit={false}
      cancelLabel="Close"
      loading={loading}
      loadingMessage="Loading business unit details…"
      title={
        <span className="d-inline-flex align-items-center gap-2">
          <IconifyIcon icon="solar:buildings-3-broken" className="fs-20" />
          Business Unit Details
        </span>
      }
    >
      {data ? (
        <div className="px-1">
          <div className="d-flex align-items-center justify-content-between mb-4 pb-3 border-bottom flex-wrap gap-2">
            <div>
              <h4 className="mb-1 text-dark fw-bold">{data.name}</h4>
              <div className="d-flex align-items-center gap-2 text-muted small">
                <span className="font-monospace bg-light px-2 py-0.5 rounded fw-semibold">
                  {data.code}
                </span>
                <span>•</span>
                <span>{data.company_name}</span>
              </div>
            </div>
            <StatusBadge
              value={data.is_active ? 'active' : 'inactive'}
              status_display={data.is_active ? 'Active' : 'Inactive'}
            />
          </div>

          <Row className="g-3">
            <Col md={6}>
              <div className="p-3 bg-light rounded border border-light-subtle h-100">
                <div className="text-muted small fw-semibold text-uppercase mb-2 d-flex align-items-center gap-1">
                  <IconifyIcon icon="solar:user-broken" className="text-primary" />
                  Business Unit Head
                </div>
                <div>
                  <div className="fw-medium text-dark">{data.head_name || '—'}</div>
                  {data.head && <div className="text-muted small">ID: {data.head}</div>}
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
                  <div className="mb-1">
                    Created: {data.created_at ? formatDate(data.created_at) : '—'}
                  </div>
                  <div>Updated: {data.updated_at ? formatDate(data.updated_at) : '—'}</div>
                </div>
              </div>
            </Col>
          </Row>
        </div>
      ) : (
        <div className="text-center py-5 text-muted">Failed to load details.</div>
      )}
    </AppModal>
  );
};

export default BusinessUnitDetailModal;
