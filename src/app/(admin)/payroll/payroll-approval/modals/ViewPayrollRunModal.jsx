'use client';

import React from 'react';
import { Alert, Badge, Card, CardBody, CardHeader, Col, Row, Spinner } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';
import { AppModal, IconifyIcon, formatCurrency, formatDateText } from '@/core';
import {
  getApprovalStatusVariant,
  payrollApprovalApi,
} from '../utils/payrollApprovalApi';
import ApprovalLayerStatusTable from '../components/ApprovalLayerStatusTable';

export default function ViewPayrollRunModal({ show, onHide, payrollRunId = null }) {
  const { data: payrollRunData = null, isLoading: loadingRun } = useQuery({
    queryKey: ['payroll-approval', 'run', payrollRunId],
    queryFn: () => payrollApprovalApi.getPayrollRun(payrollRunId),
    enabled: Boolean(show && payrollRunId),
    staleTime: 30 * 1000,
  });

  const { data: layerStatuses = [], isLoading: loadingStatuses } = useQuery({
    queryKey: ['payroll-approval', 'statuses', payrollRunId],
    queryFn: () => payrollApprovalApi.getApprovalStatuses(payrollRunId),
    enabled: Boolean(show && payrollRunId),
    staleTime: 30 * 1000,
  });

  const locationsLabel =
    payrollRunData?.location_names ||
    payrollRunData?.locations
      ?.map((l) => l.name || l.location_name)
      .filter(Boolean)
      .join(', ');

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Payroll Run View (Read Only)"
      size="xl"
      showSubmit={false}
      cancelLabel="Close"
    >
      {loadingRun || loadingStatuses ? (
        <div className="text-center py-4">
          <Spinner animation="border" size="sm" variant="primary" />
          <span className="ms-2 small text-muted">Loading payroll run data...</span>
        </div>
      ) : payrollRunData ? (
        <div>
          <Alert variant="info" className="mb-3 py-2 small">
            <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
            This is a read-only view of the payroll run. You cannot make changes to payroll data
            from here.
          </Alert>

          <Card className="mb-3 border">
            <CardHeader className="py-2">
              <h6 className="mb-0">Payroll Run Summary</h6>
            </CardHeader>
            <CardBody className="small">
              <Row className="g-2">
                <Col md={6}>
                  <div>
                    <strong>Run Name:</strong> {payrollRunData.run_name}
                  </div>
                  <div>
                    <strong>Company:</strong> {payrollRunData.company_name}
                  </div>
                  <div>
                    <strong>Pay Period:</strong> {payrollRunData.pay_period_name}
                  </div>
                  <div>
                    <strong>Total Employees:</strong> {payrollRunData.total_employees}
                  </div>
                </Col>
                <Col md={6}>
                  <div>
                    <strong>Status:</strong>{' '}
                    <Badge bg={getApprovalStatusVariant(payrollRunData.status)}>
                      {payrollRunData.status}
                    </Badge>
                  </div>
                  <div>
                    <strong>Total Gross Pay:</strong>{' '}
                    {formatCurrency(payrollRunData.total_gross_pay || 0)}
                  </div>
                  <div>
                    <strong>Total Deductions:</strong>{' '}
                    {formatCurrency(payrollRunData.total_deductions || 0)}
                  </div>
                  <div>
                    <strong>Total Net Pay:</strong>{' '}
                    {formatCurrency(payrollRunData.total_net_pay || 0)}
                  </div>
                </Col>
              </Row>
              {payrollRunData.notes && (
                <div className="mt-3">
                  <strong>Notes:</strong>
                  <p className="bg-body-tertiary p-2 rounded mt-1 mb-0">{payrollRunData.notes}</p>
                </div>
              )}
            </CardBody>
          </Card>

          {layerStatuses.length > 0 && (
            <Card className="mb-3 border">
              <CardHeader className="py-2">
                <h6 className="mb-0">Approval Status</h6>
              </CardHeader>
              <CardBody>
                <ApprovalLayerStatusTable items={layerStatuses} />
              </CardBody>
            </Card>
          )}

          {locationsLabel && (
            <Card className="mb-3 border">
              <CardHeader className="py-2">
                <h6 className="mb-0">Locations Covered</h6>
              </CardHeader>
              <CardBody className="small">{locationsLabel}</CardBody>
            </Card>
          )}

          <Card className="border">
            <CardHeader className="py-2">
              <h6 className="mb-0">Processing Timeline</h6>
            </CardHeader>
            <CardBody className="small">
              {payrollRunData.created_at && (
                <div>
                  <strong>Created:</strong> {formatDateText(payrollRunData.created_at)}
                </div>
              )}
              {payrollRunData.calculation_started_at && (
                <div>
                  <strong>Calculation Started:</strong>{' '}
                  {formatDateText(payrollRunData.calculation_started_at)}
                </div>
              )}
              {payrollRunData.calculation_completed_at && (
                <div>
                  <strong>Calculation Completed:</strong>{' '}
                  {formatDateText(payrollRunData.calculation_completed_at)}
                </div>
              )}
              {payrollRunData.finalized_at && (
                <div>
                  <strong>Finalized:</strong> {formatDateText(payrollRunData.finalized_at)}
                </div>
              )}
              {payrollRunData.approved_at && (
                <div>
                  <strong>Approved:</strong> {formatDateText(payrollRunData.approved_at)}
                </div>
              )}
            </CardBody>
          </Card>
        </div>
      ) : null}
    </AppModal>
  );
}
