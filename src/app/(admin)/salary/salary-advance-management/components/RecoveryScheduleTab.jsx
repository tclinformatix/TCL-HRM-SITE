'use client';

import React, { useMemo } from 'react';
import { Alert, Col, ProgressBar, Row } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';
import { AppButton, formatCurrency } from '@/core';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import TableView from '@/components/table/TableView';
import useRecoveryScheduleTableConfig from '../hooks/useRecoveryScheduleTableConfig';
import { SALARY_ADVANCE_MANAGEMENT_CONFIG } from '../config/module.config';
import { salaryAdvanceApi } from '../utils/salaryAdvanceApi';
import { isSinglePeriod, recoveryPlanLabel } from '@/components/payroll/advance/recoveryPlan';

const SummaryTile = ({ label, value, variant = 'body-emphasis', sub }) => (
  <div className="rounded-3 p-3 border h-100 bg-body-tertiary">
    <span
      className="text-muted mb-1 fs-11 fw-semibold text-uppercase d-block"
      style={{ letterSpacing: '0.05em' }}
    >
      {label}
    </span>
    <h4 className={`mb-0 fw-bold font-monospace fs-18 text-${variant}`}>{value}</h4>
    {sub && <small className="text-muted d-block mt-1">{sub}</small>}
  </div>
);

/**
 * RecoveryScheduleTab — the full recovery schedule for one salary advance:
 * every pay period from the first recovery through to the final installment.
 *
 * Works both autonomously inside CrudDetailsPage (querying employee-statistics)
 * and with explicit props (`advance`, `breakdown`, `loading`) inside MyAdvancesPage.
 */
const RecoveryScheduleTab = ({
  record = null,
  advance: propAdvance,
  breakdown: propBreakdown,
  loading: propLoading = false,
  companyId: propCompanyId = null,
}) => {
  const activeRecord = propAdvance || record;
  const requestId = activeRecord?.id;
  const companyId = propCompanyId || activeRecord?.company_id || activeRecord?.company || null;

  const {
    data: employeeStats,
    isLoading: queryLoading,
    isError: queryIsError,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: [SALARY_ADVANCE_MANAGEMENT_CONFIG.queryKey, 'employee-stats', requestId],
    queryFn: () => salaryAdvanceApi.getEmployeeStatistics(requestId),
    enabled: Boolean(requestId && !propBreakdown),
  });

  const loading = propLoading || (queryLoading && !propBreakdown);
  const advance = propAdvance || employeeStats?.current_advance || activeRecord;
  const breakdown = propBreakdown || employeeStats?.current_advance?.period_breakdown || [];

  const taken = parseFloat(advance?.advance_amount) || 0;
  const recovered = parseFloat(advance?.total_recovered) || 0;
  const remaining = parseFloat(advance?.remaining_balance) || 0;
  const progress = taken > 0 ? (recovered / taken) * 100 : 0;

  const totals = useMemo(() => {
    const rows = breakdown || [];
    return {
      collected: rows.reduce((sum, row) => sum + (parseFloat(row.collected) || 0), 0),
      due: rows.reduce((sum, row) => sum + (parseFloat(row.due) || 0), 0),
      periods: rows.length,
      settled: rows.filter((row) => row.status === 'past').length,
    };
  }, [breakdown]);

  const { columns, footerCells } = useRecoveryScheduleTableConfig({
    companyId,
    totals,
  });

  if (loading) {
    return (
      <div className="text-center py-5 text-muted">
        <div className="spinner-border spinner-border-sm me-2" /> Loading the recovery schedule…
      </div>
    );
  }

  if (!propBreakdown && queryIsError) {
    return (
      <Alert variant="danger" className="d-flex align-items-center justify-content-between mb-0">
        <div className="d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:danger-triangle-broken" className="fs-18 flex-shrink-0" />
          <span>{queryError?.message || 'Failed to load recovery schedule.'}</span>
        </div>
        <AppButton variant="outline-danger" size="sm" icon="solar:refresh-broken" onClick={refetch}>
          Retry
        </AppButton>
      </Alert>
    );
  }

  return (
    <>
      <Row className="g-3 mb-3">
        <Col md={4}>
          <SummaryTile
            label="Advance Amount"
            value={formatCurrency(taken)}
            sub={isSinglePeriod(advance) ? 'repaid from one salary' : recoveryPlanLabel(advance)}
          />
        </Col>
        <Col md={4}>
          <SummaryTile
            label="Total Recovered"
            value={formatCurrency(recovered)}
            variant="success"
            sub={`${totals.settled} of ${totals.periods} periods settled`}
          />
        </Col>
        <Col md={4}>
          <SummaryTile
            label="Remaining Balance"
            value={formatCurrency(remaining)}
            variant={remaining > 0 ? 'danger' : 'success'}
            sub={
              remaining <= 0
                ? 'Fully recovered'
                : isSinglePeriod(advance)
                  ? `in full from ${advance?.recovery_period_name || advance?.recovery_start_period_name || 'its period'}`
                  : `${formatCurrency(advance?.installment_amount)} per period`
            }
          />
        </Col>
      </Row>

      <div className="mb-3">
        <div className="d-flex justify-content-between mb-1 fs-13">
          <span className="text-muted">Recovery progress</span>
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
          <h5 className="mb-0 fw-bold fs-14">Recovery Breakdown</h5>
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
            emptyText="No recovery schedule yet — it appears once the advance is approved and a recovery start period is set."
            footerCells={footerCells}
            bordered={false}
            striped={false}
          />
        </div>
      </div>
    </>
  );
};

export default RecoveryScheduleTab;
