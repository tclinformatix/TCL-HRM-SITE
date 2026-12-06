'use client';

import React from 'react';
import { Row, Col, ListGroup } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';
import { AppModal, AppBadge, IconifyIcon, formatDateText } from '@/core';
import { signatoryLayerApi } from '../utils/signatoryLayerApi';

export default function ViewLayerModal({ show, onHide, layer }) {
  const needsDetailFetch = Boolean(
    show && layer?.id && layer?.can_override === undefined
  );

  const { data: fetchedDetail, isLoading } = useQuery({
    queryKey: ['erp-signatory-layer', 'view-detail', layer?.id],
    queryFn: () => signatoryLayerApi.getById(layer.id),
    enabled: needsDetailFetch,
  });

  const activeLayer = fetchedDetail || layer;
  const signatories = Array.isArray(activeLayer?.signatories) ? activeLayer.signatories : [];

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title={
        activeLayer
          ? `Layer ${activeLayer.layer_number ?? '—'} — ${activeLayer.name || 'Signatory Layer'}`
          : 'Signatory Layer Details'
      }
      size="md"
      showSubmit={false}
      cancelLabel="Close"
      loading={isLoading && !activeLayer}
    >
      {activeLayer && (
        <>
          <Row className="g-3 mb-3 pb-3 border-bottom">
            <Col xs={6}>
              <div className="text-muted fs-12 mb-1">Engine</div>
              <div className="fw-semibold fs-13 text-dark">
                {activeLayer.engine_name || '—'}
              </div>
            </Col>
            <Col xs={6}>
              <div className="text-muted fs-12 mb-1">Layer Sequence</div>
              <AppBadge variant="primary" size="sm" pill>
                Layer {activeLayer.layer_number ?? '—'}
              </AppBadge>
            </Col>
            <Col xs={6}>
              <div className="text-muted fs-12 mb-1">Layer Override</div>
              <AppBadge variant={activeLayer.can_override ? 'success' : 'secondary'} size="sm">
                {activeLayer.can_override ? 'Allowed' : 'Disabled'}
              </AppBadge>
            </Col>
            <Col xs={6}>
              <div className="text-muted fs-12 mb-1">Created</div>
              <div className="fs-13 font-monospace text-muted">
                {formatDateText(activeLayer.created_at, '—')}
              </div>
            </Col>
          </Row>

          <div>
            <div className="d-flex align-items-center justify-content-between mb-2">
              <span className="fw-semibold fs-13 text-dark d-flex align-items-center gap-1">
                <IconifyIcon icon="solar:users-group-rounded-broken" className="text-primary fs-16" />
                Assigned Signatories
              </span>
              <AppBadge variant="info" size="sm" pill>
                {signatories.length} {signatories.length === 1 ? 'Approver' : 'Approvers'}
              </AppBadge>
            </div>

            {signatories.length === 0 ? (
              <div className="text-muted fs-13 fst-italic py-2">
                No signatories assigned to this layer.
              </div>
            ) : (
              <ListGroup variant="flush" className="border rounded">
                {signatories.map((sig, idx) => (
                  <ListGroup.Item
                    key={sig.employee_id || sig.id || idx}
                    className="d-flex align-items-center justify-content-between py-2 px-3"
                  >
                    <span className="fw-medium fs-13 text-dark">
                      {sig.employee_full_name || sig.employee_id}
                    </span>
                    {sig.employee_id && (
                      <AppBadge variant="secondary" size="sm" className="font-monospace">
                        {sig.employee_id}
                      </AppBadge>
                    )}
                  </ListGroup.Item>
                ))}
              </ListGroup>
            )}
          </div>
        </>
      )}
    </AppModal>
  );
}
