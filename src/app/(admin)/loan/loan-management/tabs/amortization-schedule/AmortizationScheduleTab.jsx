'use client';

import React, { useMemo } from 'react';
import { Alert, Col, Row } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import TableView from '@/components/table/TableView';
import { AppButton, formatCurrency } from '@/core';
import useAmortizationScheduleTableConfig from './config/table.config';
import { loanApi } from '../../utils/loanApi';

const AmortizationStat = ({ label, value, sub, variant = 'primary' }) => (
  <div className="rounded-3 p-3 border h-100" style={{ background: 'var(--bs-tertiary-bg)' }}>
    <span className="text-muted mb-1 fs-11 fw-semibold text-uppercase d-block" style={{ letterSpacing: '0.05em' }}>
      {label}
    </span>
    <h4 className={`mb-0 fw-bold font-monospace fs-18 text-${variant}`}>{value}</h4>
    {sub && <small className="text-muted d-block mt-1">{sub}</small>}
  </div>
);

export default function AmortizationScheduleTab({
  record = null,
  data: propData = null,
  loading: propLoading = false,
  error: propError = null,
  onRetry: propOnRetry = null,
}) {
  const requestId = record?.id;

  // Autonomously query schedule if not provided as a prop
  const {
    data: scheduleData,
    isLoading: queryLoading,
    isError: queryIsError,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ['loan-amortization-schedule', requestId],
    queryFn: () => loanApi.getInstallmentSchedule(requestId),
    enabled: Boolean(requestId && !propData),
  });

  const loading = propLoading || (queryLoading && !propData);
  const effectiveError = propError || (!propData && queryIsError ? queryError : null);
  const data = propData || scheduleData;
  const rows = data?.schedule || [];

  const totals = useMemo(() => {
    return {
      principal: rows.reduce((acc, row) => acc + (parseFloat(row.principal_component) || 0), 0),
      interest: rows.reduce((acc, row) => acc + (parseFloat(row.interest_component) || 0), 0),
      total_payable: rows.reduce((acc, row) => acc + (parseFloat(row.total_amount) || 0), 0),
    };
  }, [rows]);

  const { columns, footerCells } = useAmortizationScheduleTableConfig({
    totals,
  });

  if (loading) {
    return (
      <div className="text-center py-5 text-muted">
        <div className="spinner-border spinner-border-sm me-2" /> Loading amortization schedule…
      </div>
    );
  }

  if (effectiveError) {
    return (
      <Alert variant="danger" className="d-flex align-items-center justify-content-between mb-0">
        <div className="d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:danger-triangle-broken" className="fs-18 flex-shrink-0" />
          <span>{effectiveError?.message || 'Failed to load amortization schedule.'}</span>
        </div>
        <AppButton
          variant="outline-danger"
          size="sm"
          icon="solar:restart-broken"
          onClick={() => (propOnRetry ? propOnRetry() : refetch())}
        >
          Retry
        </AppButton>
      </Alert>
    );
  }

  if (!rows || rows.length === 0) {
    return (
      <div className="text-center py-5 text-muted">
        <IconifyIcon icon="solar:chart-2-broken" className="fs-32 text-muted mb-2 d-block mx-auto" />
        <h6 className="fw-semibold">No Amortization Schedule Generated</h6>
        <p className="fs-13 text-muted mb-0">
          This loan does not have an actuarial amortization schedule on record.
        </p>
      </div>
    );
  }

  return (
    <>
      <Row className="g-3 mb-3">
        <Col md={4}>
          <AmortizationStat
            label="Total Principal"
            value={formatCurrency(totals.principal)}
            variant="primary"
            sub={`${rows.length} scheduled installments`}
          />
        </Col>
        <Col md={4}>
          <AmortizationStat
            label="Total Interest"
            value={formatCurrency(totals.interest)}
            variant="warning"
            sub="Accrued interest across tenure"
          />
        </Col>
        <Col md={4}>
          <AmortizationStat
            label="Total Payable"
            value={formatCurrency(totals.total_payable)}
            variant="success"
            sub="Principal + total interest"
          />
        </Col>
      </Row>

      <div className="border rounded overflow-hidden">
        <div className="d-flex align-items-center gap-2 px-3 py-2 border-bottom">
          <IconifyIcon icon="solar:chart-2-broken" className="fs-18 text-primary" />
          <h5 className="mb-0 fw-bold fs-14">Amortization Schedule</h5>
          <span className="text-muted fs-12 ms-auto">
            {rows.length} Installments · {formatCurrency(totals.total_payable)} Total
          </span>
        </div>

        <div className="table-responsive">
          <TableView
            data={rows}
            columns={columns}
            loading={false}
            showSerial={false}
            emptyText="No amortization entries found."
            footerCells={footerCells}
            bordered={false}
            striped={false}
          />
        </div>
      </div>
    </>
  );
}
