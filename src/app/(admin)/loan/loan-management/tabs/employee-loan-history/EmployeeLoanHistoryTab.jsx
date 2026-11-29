'use client';

import React from 'react';
import { Alert, Col, Row } from 'react-bootstrap';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import TableView from '@/components/table/TableView';
import { AppButton, formatCurrency } from '@/core';
import useEmployeeLoanHistoryTableConfig from './config/table.config';
import { loanApi } from '../../utils/loanApi';

const HistoryTile = ({ label, value, variant = 'dark', icon }) => (
  <div className="rounded-3 p-3 border h-100" style={{ background: 'var(--bs-tertiary-bg)' }}>
    <div className="d-flex align-items-center justify-content-between gap-2">
      <span className="text-muted fs-11 fw-semibold text-uppercase" style={{ letterSpacing: '0.05em' }}>
        {label}
      </span>
      {icon && <IconifyIcon icon={icon} className={`text-${variant} fs-18`} />}
    </div>
    <h4 className={`mb-0 mt-1 fw-bold font-monospace fs-18 text-${variant}`}>{value}</h4>
  </div>
);

export default function EmployeeLoanHistoryTab({
  record = null,
  loans: propLoans,
  summary: propSummary,
  companyId: propCompanyId = null,
  loading: propLoading = false,
  title = 'Employee Loan History',
  caption = 'Excludes the loan shown above',
  emptyMessage = 'This is the employee’s only loan on record.',
  onRowClick,
  getRowUrl,
}) {
  const router = useRouter();
  const requestId = record?.id;
  const companyId = propCompanyId || record?.company_id || record?.company;

  // Autonomously query statistics if loans were not passed as a prop
  const {
    data: employeeStats,
    isLoading: queryLoading,
    isError: queryIsError,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ['loan-employee-stats', requestId],
    queryFn: () => loanApi.getEmployeeStatistics(requestId),
    enabled: Boolean(requestId && !propLoans),
  });

  const loading = propLoading || (queryLoading && !propLoans);
  const loans = propLoans || employeeStats?.other_loans || [];
  const summary = propSummary || employeeStats?.summary;

  const { columns, resolveLoanUrl } = useEmployeeLoanHistoryTableConfig({
    companyId,
    getRowUrl,
  });

  if (loading) {
    return (
      <div className="text-center py-5 text-muted">
        <div className="spinner-border spinner-border-sm me-2" /> Loading loan history…
      </div>
    );
  }

  if (!propLoans && queryIsError) {
    return (
      <Alert variant="danger" className="d-flex align-items-center justify-content-between mb-0">
        <div className="d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:danger-triangle-broken" className="fs-18 flex-shrink-0" />
          <span>{queryError?.message || 'Failed to load employee loan history.'}</span>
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

  const handleRowClick = (item, e) => {
    if (onRowClick) {
      onRowClick(item.id, item, e);
    } else {
      router.push(resolveLoanUrl(item));
    }
  };

  return (
    <>
      <Row className="g-3 mb-3">
        <Col md={3}>
          <HistoryTile
            label="Loans Taken"
            value={summary?.loan_count ?? 0}
            icon="solar:documents-broken"
          />
        </Col>
        <Col md={3}>
          <HistoryTile
            label="Lifetime Borrowed"
            value={formatCurrency(summary?.total_taken)}
            icon="solar:card-send-broken"
          />
        </Col>
        <Col md={3}>
          <HistoryTile
            label="Lifetime Repaid"
            value={formatCurrency(summary?.total_recovered)}
            variant="success"
            icon="solar:card-recive-broken"
          />
        </Col>
        <Col md={3}>
          <HistoryTile
            label="Still Outstanding"
            value={formatCurrency(summary?.total_outstanding)}
            variant={parseFloat(summary?.total_outstanding) > 0 ? 'danger' : 'success'}
            icon="solar:wallet-money-broken"
          />
        </Col>
      </Row>

      <div className="border rounded overflow-hidden">
        <div className="d-flex align-items-center gap-2 px-3 py-2 border-bottom">
          <IconifyIcon icon="solar:history-broken" className="fs-18 text-primary" />
          <h5 className="mb-0 fw-bold fs-14">{title}</h5>
          {caption && <span className="text-muted fs-12 ms-auto">{caption}</span>}
        </div>

        <div className="table-responsive">
          <TableView
            data={loans}
            columns={columns}
            loading={false}
            showSerial={true}
            emptyText={emptyMessage}
            onRowClick={handleRowClick}
            getRowUrl={resolveLoanUrl}
            bordered={false}
            striped={false}
          />
        </div>
      </div>
    </>
  );
}
