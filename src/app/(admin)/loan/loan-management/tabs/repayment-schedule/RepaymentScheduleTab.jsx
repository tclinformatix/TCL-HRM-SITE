'use client';

import React, { useMemo } from 'react';
import { Alert, Col, ProgressBar, Row } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import TableView from '@/components/table/TableView';
import { AppButton, formatCurrency } from '@/core';
import useRepaymentScheduleTableConfig from './config/table.config';
import { loanApi } from '../../utils/loanApi';

const SummaryTile = ({ label, value, variant = 'dark', sub }) => (
  <div className="rounded-3 p-3 border h-100" style={{ background: 'var(--bs-tertiary-bg)' }}>
    <span className="text-muted mb-1 fs-11 fw-semibold text-uppercase d-block" style={{ letterSpacing: '0.05em' }}>
      {label}
    </span>
    <h4 className={`mb-0 fw-bold font-monospace fs-18 text-${variant}`}>{value}</h4>
    {sub && <small className="text-muted d-block mt-1">{sub}</small>}
  </div>
);

export default function RepaymentScheduleTab({
  record = null,
  loan: propLoan,
  breakdown: propBreakdown,
  loading: propLoading = false,
  companyId: propCompanyId = null,
}) {
  const activeRecord = propLoan || record;
  const requestId = activeRecord?.id;
  const companyId = propCompanyId || activeRecord?.company_id || activeRecord?.company;

  // Autonomously query statistics if breakdown was not passed as a prop
  const {
    data: employeeStats,
    isLoading: queryLoading,
    isError: queryIsError,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ['loan-employee-stats', requestId],
    queryFn: () => loanApi.getEmployeeStatistics(requestId),
    enabled: Boolean(requestId && !propBreakdown),
  });

  const loading = propLoading || (queryLoading && !propBreakdown);
  const loan = activeRecord;
  const breakdown = propBreakdown || employeeStats?.current_loan?.period_breakdown || [];

  const taken = parseFloat(loan?.loan_amount) || 0;
  const paid = parseFloat(loan?.total_paid) || 0;
  const remaining = parseFloat(loan?.remaining_balance) || 0;
  const progress = taken > 0 ? (paid / taken) * 100 : 0;

  const totals = useMemo(() => {
    const rows = breakdown || [];
    return {
      collected: rows.reduce((sum, row) => sum + (parseFloat(row.collected) || 0), 0),
      due: rows.reduce((sum, row) => sum + (parseFloat(row.due) || 0), 0),
      periods: rows.length,
      settled: rows.filter((row) => row.status === 'past').length,
    };
  }, [breakdown]);

  const { columns, footerCells } = useRepaymentScheduleTableConfig({
    companyId,
    totals,
  });

  if (loading) {
    return (
      <div className="text-center py-5 text-muted">
        <div className="spinner-border spinner-border-sm me-2" /> Loading the repayment schedule…
      </div>
    );
  }

  if (!propBreakdown && queryIsError) {
    return (
      <Alert variant="danger" className="d-flex align-items-center justify-content-between mb-0">
        <div className="d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:danger-triangle-broken" className="fs-18 flex-shrink-0" />
          <span>{queryError?.message || 'Failed to load the repayment schedule.'}</span>
        </div>
        <AppButton
          variant="outline-danger"
          size="sm"
          icon="solar:restart-broken"
          onClick={() => refetch()}
        >
          Retry
        </AppButton>
      </Alert>
    );
  }

  return (
    <>
      <Row className="g-3 mb-3">
        <Col md={4}>
          <SummaryTile label="Loan Amount" value={formatCurrency(taken)} sub={`${loan?.total_installments || 0} installments`} />
        </Col>
        <Col md={4}>
          <SummaryTile
            label="Total Recovered"
            value={formatCurrency(paid)}
            variant="success"
            sub={`${totals.settled} of ${totals.periods} periods settled`}
          />
        </Col>
        <Col md={4}>
          <SummaryTile
            label="Remaining Balance"
            value={formatCurrency(remaining)}
            variant={remaining > 0 ? 'danger' : 'success'}
            sub={remaining > 0 ? `${formatCurrency(loan?.installment_amount)} per period` : 'Fully repaid'}
          />
        </Col>
      </Row>

      <div className="mb-3">
        <div className="d-flex justify-content-between mb-1 fs-13">
          <span className="text-muted">Repayment progress</span>
          <span className="fw-bold">{progress.toFixed(1)}%</span>
        </div>
        <ProgressBar
          now={progress}
          style={{ height: '8px' }}
          variant={remaining <= 0 ? 'success' : 'info'}
        />
      </div>

      <div className="border rounded overflow-hidden">
        <div className="d-flex align-items-center gap-2 px-3 py-2 border-bottom">
          <IconifyIcon icon="solar:calendar-broken" className="fs-18 text-primary" />
          <h5 className="mb-0 fw-bold fs-14">Repayment Breakdown</h5>
          <span className="text-muted fs-12 ms-auto">
            Collected {formatCurrency(totals.collected)} · Scheduled {formatCurrency(totals.due)}
          </span>
        </div>

        <div className="table-responsive">
          <TableView
            data={breakdown}
            columns={columns}
            loading={false}
            showSerial={true}
            emptyText="No repayment schedule yet — it appears once the loan is approved and a repayment start date is set."
            footerCells={footerCells}
            bordered={false}
            striped={false}
          />
        </div>
      </div>
    </>
  );
}
