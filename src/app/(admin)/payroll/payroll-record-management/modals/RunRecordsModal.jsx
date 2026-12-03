'use client';

import React, { useState } from 'react';
import { Badge, Card, CardBody, Col, Form, Modal, Row, Spinner, Table } from 'react-bootstrap';
import { AppButton, IconifyIcon, PaginationBar, StatusBadge, showToast } from '@/core';
import useServerList from '@/hooks/useServerList';
import PaymentStatusBadge from '@/components/payroll/PaymentStatusBadge';
import PayrollSyncIssuesBanner from '@/components/payroll/PayrollSyncIssuesBanner';
import EmergencyRecordsBanner from '@/components/payroll/EmergencyRecordsBanner';
import { formatCurrency } from '@/utils/numberFormatter';
import { payrollRecordApi } from '../utils/payrollRecordApi';

const formatBdt = (amount) => `৳${formatCurrency(amount || 0)}`;

export default function RunRecordsModal({
  show,
  onHide,
  payrollRun = null,
  canExport = false,
  onOpenExport,
  onViewRecord,
}) {
  const [syncIssues, setSyncIssues] = useState({});

  const recordList = useServerList(payrollRecordApi.records, {
    params: { payroll_run_id: payrollRun?.id },
    pageSize: 50,
    enabled: Boolean(show && payrollRun?.id),
    onError: (err) => showToast(err?.message || 'Failed to fetch payroll records.', 'danger'),
  });

  const records = recordList.rows;
  const totals = recordList.raw?.totals || {};
  const matchedCount = recordList.pagination.totalRecords;
  const runRecordCount = recordList.raw?.run_record_count ?? matchedCount;

  const handleClose = () => {
    recordList.setSearch('');
    onHide();
  };

  const locationsLabel =
    payrollRun?.location_names ||
    payrollRun?.locations?.map((l) => l.name || l.location_name).filter(Boolean).join(', ') ||
    '—';

  return (
    <Modal show={show} onHide={handleClose} size="xl" centered fullscreen>
      <Modal.Header closeButton className="border-bottom">
        <Modal.Title className="d-flex align-items-center">
          <IconifyIcon icon="solar:document-broken" className="me-2" />
          <span>{payrollRun?.run_name} - Payroll Records</span>
        </Modal.Title>
      </Modal.Header>
      <Modal.Body className="p-0">
        {payrollRun && (
          <>
            <div
              className="p-3 border-bottom"
              style={{
                position: 'sticky',
                top: 0,
                zIndex: 100,
                backgroundColor: 'var(--bs-body-bg)',
              }}
            >
              <PayrollSyncIssuesBanner
                payrollRunId={payrollRun.id}
                runStatus={payrollRun.status}
                canRecalculate={Boolean(payrollRun.can_recalculate)}
                onLoaded={setSyncIssues}
                onRecalculated={recordList.reload}
              />
              <EmergencyRecordsBanner
                payrollRunId={payrollRun.id}
                refreshKey={payrollRun.status}
              />

              <div className="bg-body-tertiary p-3 rounded border mb-3">
                <Row className="g-2">
                  <Col md={2}>
                    <small className="text-muted d-block">Company:</small>
                    <div className="fw-medium">{payrollRun.company_name}</div>
                  </Col>
                  <Col md={2}>
                    <small className="text-muted d-block">Pay Period:</small>
                    <div className="fw-medium">{payrollRun.pay_period_name}</div>
                  </Col>
                  <Col md={2}>
                    <small className="text-muted d-block">Locations:</small>
                    <div className="fw-medium">{locationsLabel}</div>
                  </Col>
                  <Col md={2}>
                    <small className="text-muted d-block">Status:</small>
                    <div>
                      <StatusBadge
                        value={payrollRun.status?.toLowerCase()}
                        status_display={payrollRun.status_display}
                      />
                    </div>
                  </Col>
                  <Col md={2}>
                    <small className="text-muted d-block">Employees:</small>
                    <div className="fw-medium">{runRecordCount || 0}</div>
                  </Col>
                  <Col md={2}>
                    <small className="text-muted d-block">Total Net Pay:</small>
                    <div className="fw-medium text-primary font-monospace">
                      {formatBdt(totals.net_salary || 0)}
                    </div>
                  </Col>
                </Row>
              </div>

              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
                <div className="position-relative" style={{ minWidth: '280px' }}>
                  <Form.Control
                    type="text"
                    placeholder="Search name, ID, location, department…"
                    value={recordList.search}
                    onChange={(e) => recordList.setSearch(e.target.value)}
                    size="sm"
                    style={{
                      paddingLeft: '2.5rem',
                      border: '1px solid var(--bs-border-color)',
                      borderRadius: '6px',
                    }}
                  />
                  <IconifyIcon
                    icon="solar:magnifer-broken"
                    className="position-absolute top-50 translate-middle-y text-muted"
                    style={{ left: '0.75rem', fontSize: '16px' }}
                  />
                  {recordList.search && (
                    <AppButton
                      variant="link"
                      size="sm"
                      className="position-absolute top-50 translate-middle-y p-0 text-muted"
                      style={{ right: '0.5rem', fontSize: '14px' }}
                      onClick={() => recordList.setSearch('')}
                      title="Clear search"
                    >
                      <IconifyIcon icon="solar:close-circle-broken" />
                    </AppButton>
                  )}
                </div>

                <div className="d-flex align-items-center gap-2">
                  {recordList.search && (
                    <div className="text-muted small">
                      {matchedCount} of {runRecordCount} employees
                    </div>
                  )}

                  {canExport && !recordList.loading && (
                    <AppButton
                      variant="success"
                      size="sm"
                      icon="solar:download-broken"
                      onClick={() => onOpenExport?.(payrollRun)}
                    >
                      Export Data
                    </AppButton>
                  )}
                </div>
              </div>

              <Row className="g-2">
                <Col xs={6} md={3}>
                  <Card className="border-0 bg-secondary bg-opacity-10">
                    <CardBody className="text-center py-2">
                      <small className="text-muted d-block">Gross Salary</small>
                      <div className="fw-bold text-secondary font-monospace">
                        {formatBdt(totals.base_salary || 0)}
                      </div>
                    </CardBody>
                  </Card>
                </Col>
                <Col xs={6} md={3}>
                  <Card className="border-0 bg-primary bg-opacity-10">
                    <CardBody className="text-center py-2">
                      <small className="text-muted d-block">Gross Pay</small>
                      <div className="fw-bold text-primary font-monospace">
                        {formatBdt(totals.gross_salary || 0)}
                      </div>
                    </CardBody>
                  </Card>
                </Col>
                <Col xs={6} md={3}>
                  <Card className="border-0 bg-danger bg-opacity-10">
                    <CardBody className="text-center py-2">
                      <small className="text-muted d-block">Total Deductions</small>
                      <div className="fw-bold text-danger font-monospace">
                        {formatBdt(totals.total_deductions || 0)}
                      </div>
                    </CardBody>
                  </Card>
                </Col>
                <Col xs={6} md={3}>
                  <Card className="border-0 bg-success bg-opacity-10">
                    <CardBody className="text-center py-2">
                      <small className="text-muted d-block">Net Pay</small>
                      <div className="fw-bold text-success font-monospace">
                        {formatBdt(totals.net_salary || 0)}
                      </div>
                    </CardBody>
                  </Card>
                </Col>
              </Row>
            </div>

            <div
              style={{
                height: 'calc(100vh - 450px)',
                overflowY: 'auto',
                overflowX: 'auto',
              }}
            >
              {recordList.loading ? (
                <div className="text-center py-5">
                  <Spinner animation="border" variant="primary" />
                  <p className="mt-2 text-muted">Loading payroll records...</p>
                </div>
              ) : records.length === 0 ? (
                <div className="text-center py-5">
                  <IconifyIcon icon="solar:document-broken" className="fs-48 text-muted mb-3" />
                  <h5 className="text-muted">No Records Found</h5>
                  <p className="text-muted">
                    {recordList.search
                      ? 'No employees match your search criteria.'
                      : 'No payroll records available.'}
                  </p>
                </div>
              ) : (
                <Table striped hover className="mb-0" style={{ minWidth: '1400px' }}>
                  <thead
                    className="table-light"
                    style={{
                      position: 'sticky',
                      top: 0,
                      zIndex: 10,
                      boxShadow: '0 2px 2px -1px rgba(0, 0, 0, 0.1)',
                    }}
                  >
                    <tr>
                      <th
                        style={{
                          minWidth: '150px',
                          position: 'sticky',
                          left: 0,
                          backgroundColor: 'var(--bs-table-bg)',
                          zIndex: 11,
                        }}
                      >
                        Employee
                      </th>
                      <th style={{ minWidth: '150px' }}>Salary Location</th>
                      <th style={{ minWidth: '120px' }}>Department</th>
                      <th style={{ minWidth: '120px' }}>Designation</th>
                      <th style={{ minWidth: '120px', textAlign: 'right' }}>Gross Salary</th>
                      <th style={{ minWidth: '120px', textAlign: 'right' }}>Gross Pay</th>
                      <th style={{ minWidth: '120px', textAlign: 'right' }}>Deductions</th>
                      <th style={{ minWidth: '120px', textAlign: 'right' }}>Net Wages</th>
                      <th style={{ minWidth: '100px', textAlign: 'center' }}>Days Worked</th>
                      <th style={{ minWidth: '100px', textAlign: 'center' }}>Absent</th>
                      <th style={{ minWidth: '100px', textAlign: 'center' }}>OT Hours</th>
                      <th style={{ minWidth: '100px', textAlign: 'center' }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {records.map((record, index) => (
                      <tr
                        key={record.id}
                        className={onViewRecord ? 'cursor-pointer' : undefined}
                        onClick={onViewRecord ? () => onViewRecord(record.id) : undefined}
                      >
                        <td
                          style={{
                            position: 'sticky',
                            left: 0,
                            backgroundColor:
                              index % 2 === 0
                                ? 'var(--bs-table-striped-bg)'
                                : 'var(--bs-table-bg)',
                            zIndex: 9,
                          }}
                        >
                          <div className="fw-medium">
                            {onViewRecord ? (
                              <button
                                type="button"
                                className="btn btn-link p-0 text-start fw-medium text-body text-decoration-none"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onViewRecord(record.id);
                                }}
                              >
                                {record.employee_name}
                              </button>
                            ) : (
                              record.employee_name
                            )}
                            {syncIssues[record.employee_id_display]?.length > 0 && (
                              <IconifyIcon
                                icon="solar:refresh-circle-bold-duotone"
                                className="text-warning ms-1 align-middle"
                                title={`Out of sync — changed after calculation: ${syncIssues[
                                  record.employee_id_display
                                ]
                                  .map((i) => i.source_label)
                                  .join(', ')}`}
                              />
                            )}
                          </div>
                          <small className="text-muted font-monospace">
                            ID: {record.employee_id_display}
                          </small>
                        </td>
                        <td>{record.employee_payroll_location || '—'}</td>
                        <td>{record.employee_department || '—'}</td>
                        <td>{record.employee_designation || '—'}</td>
                        <td className="text-end font-monospace">{formatBdt(record.base_salary)}</td>
                        <td className="text-end fw-bold text-primary font-monospace">
                          {formatBdt(record.gross_salary)}
                        </td>
                        <td className="text-end text-danger font-monospace">
                          {formatBdt(record.total_deductions)}
                        </td>
                        <td className="text-end fw-bold text-success font-monospace">
                          {formatBdt(record.net_salary)}
                        </td>
                        <td className="text-center">{record.days_worked}</td>
                        <td className="text-center">
                          {record.days_absent > 0 ? (
                            <Badge bg="warning">{record.days_absent}</Badge>
                          ) : (
                            <span className="text-muted">0</span>
                          )}
                        </td>
                        <td className="text-center">
                          <Badge bg={record.overtime_hours > 0 ? 'info' : 'secondary'}>
                            {parseFloat(record.overtime_hours || 0).toFixed(1)}h
                          </Badge>
                        </td>
                        <td className="text-center">
                          <PaymentStatusBadge
                            status={record.payment_status || (record.is_paid ? 'PAID' : 'UNPAID')}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </div>

            {recordList.pagination.totalPage > 1 && (
              <div className="px-3 border-top">
                <PaginationBar
                  compact
                  info={recordList.pagination}
                  onPage={recordList.setPage}
                  pageSize={recordList.pageSize}
                  onPageSizeChange={recordList.setPageSize}
                  pageSizeOptions={[25, 50, 100]}
                />
              </div>
            )}
          </>
        )}
      </Modal.Body>
      <Modal.Footer className="border-top">
        <div className="d-flex justify-content-between align-items-center w-100">
          <div className="text-muted small">
            {matchedCount} employees
            {recordList.search && matchedCount !== runRecordCount && (
              <span className="text-info ms-1">(filtered from {runRecordCount})</span>
            )}
          </div>
          <AppButton variant="secondary" onClick={handleClose}>
            Close
          </AppButton>
        </div>
      </Modal.Footer>
    </Modal>
  );
}
