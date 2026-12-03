'use client';

import React from 'react';
import { Alert, Col, Row } from 'react-bootstrap';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { AppButton, formatCurrency } from '@/core';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import TableView from '@/components/table/TableView';
import useEmployeeAdvanceHistoryTableConfig from '../hooks/useEmployeeAdvanceHistoryTableConfig';
import { SALARY_ADVANCE_MANAGEMENT_CONFIG } from '../config/module.config';
import { salaryAdvanceApi } from '../utils/salaryAdvanceApi';

const HistoryTile = ({ label, value, variant = 'body-emphasis', icon }) => (
  <div className="rounded-3 p-3 border h-100 bg-body-tertiary">
    <div className="d-flex align-items-center justify-content-between gap-2">
      <span
        className="text-muted fs-11 fw-semibold text-uppercase"
        style={{ letterSpacing: '0.05em' }}
      >
        {label}
      </span>
      {icon && <IconifyIcon icon={icon} className={`text-${variant} fs-18`} />}
    </div>
    <h4 className={`mb-0 mt-1 fw-bold font-monospace fs-18 text-${variant}`}>{value}</h4>
  </div>
);

/**
 * EmployeeAdvanceHistoryTab — every other salary advance this employee holds.
 *
 * Works both autonomously inside CrudDetailsPage (querying employee-statistics)
 * and with explicit props (`advances`, `summary`, `loading`) inside MyAdvancesPage.
 */
const EmployeeAdvanceHistoryTab = ({
  record = null,
  advances: propAdvances,
  summary: propSummary,
  companyId: propCompanyId = null,
  loading: propLoading = false,
  title = 'Employee Advance History',
  caption = 'Excludes the advance shown above',
  emptyMessage = 'This is the employee’s only salary advance on record.',
  onRowClick,
  getRowUrl,
}) => {
  const router = useRouter();
  const requestId = record?.id;
  const companyId = propCompanyId || record?.company_id || record?.company || null;

  const {
    data: employeeStats,
    isLoading: queryLoading,
    isError: queryIsError,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: [SALARY_ADVANCE_MANAGEMENT_CONFIG.queryKey, 'employee-stats', requestId],
    queryFn: () => salaryAdvanceApi.getEmployeeStatistics(requestId),
    enabled: Boolean(requestId && !propAdvances),
  });

  const loading = propLoading || (queryLoading && !propAdvances);
  const advances = propAdvances || employeeStats?.other_advances || [];
  const summary = propSummary || employeeStats?.summary;

  const { columns, resolveAdvanceUrl } = useEmployeeAdvanceHistoryTableConfig({
    companyId,
    getRowUrl,
  });

  if (loading) {
    return (
      <div className="text-center py-5 text-muted">
        <div className="spinner-border spinner-border-sm me-2" /> Loading advance history…
      </div>
    );
  }

  if (!propAdvances && queryIsError) {
    return (
      <Alert variant="danger" className="d-flex align-items-center justify-content-between mb-0">
        <div className="d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:danger-triangle-broken" className="fs-18 flex-shrink-0" />
          <span>{queryError?.message || 'Failed to load employee advance history.'}</span>
        </div>
        <AppButton variant="outline-danger" size="sm" icon="solar:refresh-broken" onClick={refetch}>
          Retry
        </AppButton>
      </Alert>
    );
  }

  const handleRowClick = (rowRecord, e) => {
    if (onRowClick) {
      onRowClick(rowRecord.id, rowRecord, e);
    } else {
      router.push(resolveAdvanceUrl(rowRecord));
    }
  };

  return (
    <>
      <Row className="g-3 mb-3">
        <Col md={3}>
          <HistoryTile
            label="Advances Taken"
            value={summary?.advance_count ?? 0}
            icon="solar:documents-broken"
          />
        </Col>
        <Col md={3}>
          <HistoryTile
            label="Lifetime Drawn"
            value={formatCurrency(summary?.total_taken)}
            icon="solar:card-send-broken"
          />
        </Col>
        <Col md={3}>
          <HistoryTile
            label="Lifetime Recovered"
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
            data={advances}
            columns={columns}
            loading={false}
            showSerial={true}
            emptyText={emptyMessage}
            onRowClick={handleRowClick}
            getRowUrl={resolveAdvanceUrl}
            bordered={false}
            striped={false}
          />
        </div>
      </div>
    </>
  );
};

export default EmployeeAdvanceHistoryTab;
