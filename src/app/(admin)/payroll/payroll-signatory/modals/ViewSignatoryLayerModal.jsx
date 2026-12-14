'use client';

import React from 'react';
import { Badge, Col, Row } from 'react-bootstrap';
import { AppModal, formatDateText } from '@/core';

export default function ViewSignatoryLayerModal({ show, onHide, layer = null }) {
  const details = Array.isArray(layer?.signatory_details) ? layer.signatory_details : [];

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="View Signatory Layer"
      size="lg"
      showSubmit={false}
      cancelLabel="Close"
    >
      {layer && (
        <div className="p-1">
          <Row className="g-3 mb-3">
            <Col md={6}>
              <small className="text-muted d-block">Company</small>
              <div className="fw-medium">{layer.company_name || '—'}</div>
            </Col>
            <Col md={6}>
              <small className="text-muted d-block">Signatory Layer</small>
              <div>
                <Badge bg="primary">Layer {layer.signatory_layer}</Badge>
              </div>
            </Col>
          </Row>

          <Row className="g-3 mb-3">
            <Col xs={12}>
              <small className="text-muted d-block mb-1">
                Signatories ({layer.signatory_count ?? details.length})
              </small>
              {details.length > 0 ? (
                <div className="d-flex flex-wrap gap-2">
                  {details.map((emp, idx) => (
                    <Badge key={emp.employee_id || idx} bg="info" className="p-2 text-start">
                      <div className="fw-medium">{emp.name}</div>
                      <small className="d-block opacity-75">ID: {emp.employee_id}</small>
                    </Badge>
                  ))}
                </div>
              ) : (
                <small className="text-muted">No employees assigned</small>
              )}
            </Col>
          </Row>

          <Row>
            <Col xs={12}>
              <small className="text-muted d-block">Created At</small>
              <div>{layer.created_at ? formatDateText(layer.created_at) : '—'}</div>
            </Col>
          </Row>
        </div>
      )}
    </AppModal>
  );
}
