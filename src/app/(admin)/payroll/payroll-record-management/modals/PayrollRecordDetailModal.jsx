'use client';

import React from 'react';
import { Badge, Card, CardBody, CardHeader, Col, Row, Spinner } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';
import { AppModal, formatDateText } from '@/core';
import { formatCurrency } from '@/utils/numberFormatter';
import { payrollRecordApi } from '../utils/payrollRecordApi';

const formatBdt = (amount) => `৳${formatCurrency(amount || 0)}`;

export default function PayrollRecordDetailModal({ show, onHide, recordId }) {
  const {
    data: record = null,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['payroll-record-management', 'detail', recordId],
    queryFn: () => payrollRecordApi.getRecordDetail(recordId),
    enabled: Boolean(show && recordId),
    staleTime: 30 * 1000,
  });

  const taxAmount =
    typeof record?.tax_deductions === 'object' && record?.tax_deductions !== null
      ? record.tax_deductions.MonthlyTax
      : record?.tax_deductions;

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Payroll Record Details"
      size="xl"
      showSubmit={false}
      cancelLabel="Close"
    >
      {isLoading ? (
        <div className="d-flex justify-content-center align-items-center py-5">
          <Spinner animation="border" variant="primary" className="me-2" />
          <span className="text-muted">Loading record details...</span>
        </div>
      ) : error ? (
        <div className="text-center py-4 text-danger">
          {error.message || 'Failed to load payroll record details.'}
        </div>
      ) : record ? (
        <Row className="g-3">
          <Col md={6}>
            <Card className="border h-100">
              <CardHeader>
                <h6 className="mb-0">Employee Information</h6>
              </CardHeader>
              <CardBody>
                <div className="mb-2">
                  <strong>Name:</strong> {record.employee_name || '—'}
                </div>
                <div className="mb-2">
                  <strong>Employee ID:</strong>{' '}
                  <span className="font-monospace">{record.employee_id_display || '—'}</span>
                </div>
                <div className="mb-2">
                  <strong>Payroll Run:</strong> {record.payroll_run_details?.run_name || 'N/A'}
                </div>
                <div>
                  <strong>Company:</strong> {record.payroll_run_details?.company_name || 'N/A'}
                </div>
              </CardBody>
            </Card>
          </Col>

          <Col md={6}>
            <Card className="border h-100">
              <CardHeader>
                <h6 className="mb-0">Salary Components</h6>
              </CardHeader>
              <CardBody>
                <div className="mb-2 d-flex justify-content-between">
                  <span>Base Salary:</span>
                  <span className="fw-medium font-monospace">{formatBdt(record.base_salary)}</span>
                </div>
                <div className="mb-2 d-flex justify-content-between">
                  <span>Allowances:</span>
                  <span className="fw-medium text-success font-monospace">
                    {formatBdt(record.total_allowances)}
                  </span>
                </div>
                <div className="mb-2 d-flex justify-content-between">
                  <span>Overtime Amount:</span>
                  <span className="fw-medium text-info font-monospace">
                    {formatBdt(record.total_overtime)}
                  </span>
                </div>
                <div className="mb-2 d-flex justify-content-between">
                  <span>Bonuses:</span>
                  <span className="fw-medium text-warning font-monospace">
                    {formatBdt(record.total_bonuses)}
                  </span>
                </div>
                <hr />
                <div className="d-flex justify-content-between">
                  <span className="fw-bold">Gross Salary:</span>
                  <span className="fw-bold text-success font-monospace">
                    {formatBdt(record.gross_salary)}
                  </span>
                </div>
              </CardBody>
            </Card>
          </Col>

          <Col md={6}>
            <Card className="border h-100">
              <CardHeader>
                <h6 className="mb-0">Deductions</h6>
              </CardHeader>
              <CardBody>
                <div className="mb-2 d-flex justify-content-between">
                  <span>Tax Deductions:</span>
                  <span className="fw-medium text-danger font-monospace">
                    {formatBdt(taxAmount)}
                  </span>
                </div>
                <div className="mb-2 d-flex justify-content-between">
                  <span>Loan Deductions:</span>
                  <span className="fw-medium text-danger font-monospace">
                    {formatBdt(record.loan_deductions)}
                  </span>
                </div>
                <div className="mb-2 d-flex justify-content-between">
                  <span>Advance Deductions:</span>
                  <span className="fw-medium text-danger font-monospace">
                    {formatBdt(record.advance_deductions)}
                  </span>
                </div>
                <hr />
                <div className="d-flex justify-content-between">
                  <span className="fw-bold">Total Deductions:</span>
                  <span className="fw-bold text-danger font-monospace">
                    {formatBdt(record.total_deductions)}
                  </span>
                </div>
              </CardBody>
            </Card>
          </Col>

          <Col md={6}>
            <Card className="border h-100">
              <CardHeader>
                <h6 className="mb-0">Attendance &amp; Payment</h6>
              </CardHeader>
              <CardBody>
                <div className="mb-2 d-flex justify-content-between">
                  <span>Working Days:</span>
                  <span>
                    {record.days_worked}/{record.total_working_days}
                  </span>
                </div>
                <div className="mb-2 d-flex justify-content-between">
                  <span>Days Absent:</span>
                  <span className="text-warning">{record.days_absent}</span>
                </div>
                <div className="mb-2 d-flex justify-content-between">
                  <span>Days on Leave:</span>
                  <span className="text-info">{record.days_on_leave}</span>
                </div>
                <div className="mb-2 d-flex justify-content-between">
                  <span>Overtime Hours:</span>
                  <span className="text-warning">
                    {parseFloat(record.overtime_hours || 0).toFixed(1)}h
                  </span>
                </div>
                <hr />
                <div className="mb-2 d-flex justify-content-between">
                  <span className="fw-bold">Net Wages:</span>
                  <span className="fw-bold text-primary fs-5 font-monospace">
                    {formatBdt(record.net_salary)}
                  </span>
                </div>
                <div className="mb-2 d-flex justify-content-between">
                  <span>Payment Status:</span>
                  <Badge bg={record.is_paid ? 'success' : 'warning'}>
                    {record.is_paid ? 'Paid' : 'Pending'}
                  </Badge>
                </div>
                {record.payment_date && (
                  <div className="d-flex justify-content-between">
                    <span>Payment Date:</span>
                    <span className="font-monospace">{formatDateText(record.payment_date)}</span>
                  </div>
                )}
              </CardBody>
            </Card>
          </Col>

          {record.remarks && (
            <Col md={12}>
              <Card className="border">
                <CardHeader>
                  <h6 className="mb-0">Remarks</h6>
                </CardHeader>
                <CardBody>
                  <p className="mb-0">{record.remarks}</p>
                </CardBody>
              </Card>
            </Col>
          )}
        </Row>
      ) : (
        <div className="text-center py-4 text-muted">No record details found.</div>
      )}
    </AppModal>
  );
}
