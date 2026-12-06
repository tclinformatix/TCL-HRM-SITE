'use client';

import { Card, CardBody, CardHeader, Col, Row, Spinner, Table } from 'react-bootstrap';
import { AppBadge, AppModal, IconifyIcon } from '@/core';

export default function ViewLayerModal({ show, onHide, layer = null, loading = false }) {
  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Layer Details"
      size="lg"
      showSubmit={false}
      cancelLabel="Close"
    >
      {loading ? (
        <div className="text-center py-5">
          <Spinner animation="border" variant="primary" />
          <p className="mt-2 text-muted">Loading details…</p>
        </div>
      ) : layer ? (
        <>
          <Row className="mb-3 g-3">
            <Col md={4}>
              <small className="text-muted d-block">Layer Name</small>
              <span className="fw-semibold">{layer.name}</span>
            </Col>
            <Col md={4}>
              <small className="text-muted d-block">Layer Number</small>
              <AppBadge variant="primary" size="sm">
                Layer {layer.layer_number}
              </AppBadge>
            </Col>
            <Col md={4}>
              <small className="text-muted d-block">Project</small>
              <span className="fw-semibold">
                {layer.project_name || layer.project || '—'}
              </span>
            </Col>
          </Row>

          <Card className="border">
            <CardHeader className="bg-light py-2">
              <h6 className="mb-0 d-flex align-items-center gap-2">
                <IconifyIcon icon="solar:users-group-rounded-broken" />
                <span>Signatories</span>
                <AppBadge variant="success" size="sm">
                  {layer.signatories?.length ?? 0}
                </AppBadge>
              </h6>
            </CardHeader>
            <CardBody className="p-0">
              {layer.signatories?.length ? (
                <Table size="sm" className="mb-0" hover>
                  <thead className="bg-light-subtle">
                    <tr>
                      <th>#</th>
                      <th>Employee ID</th>
                      <th>Name</th>
                    </tr>
                  </thead>
                  <tbody>
                    {layer.signatories.map((emp, idx) => (
                      <tr key={emp.employee_id || emp.id || idx}>
                        <td className="text-muted">{idx + 1}</td>
                        <td>
                          <AppBadge variant="info" size="sm" className="font-monospace">
                            {emp.employee_id || '—'}
                          </AppBadge>
                        </td>
                        <td>{emp.employee_full_name || emp.name || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              ) : (
                <p className="text-muted text-center py-3 mb-0">No signatories assigned.</p>
              )}
            </CardBody>
          </Card>

          <div className="mt-3">
            <small className="text-muted">
              <strong>Created:</strong>{' '}
              {layer.created_at ? new Date(layer.created_at).toLocaleString('en-GB') : '—'}
              <br />
              <strong>Updated:</strong>{' '}
              {layer.updated_at ? new Date(layer.updated_at).toLocaleString('en-GB') : '—'}
            </small>
          </div>
        </>
      ) : (
        <p className="text-muted text-center py-3">No data available.</p>
      )}
    </AppModal>
  );
}
