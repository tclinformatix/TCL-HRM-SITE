'use client';

import React, { useCallback, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { Spinner } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';
import { GlobalDropdown, useUrlFilter } from '@/core';
import EmptySubject from '../components/EmptySubject';
import RecordsView from '../components/RecordsView';
import SubjectBar from '../components/SubjectBar';
import { PAYROLL_RECORD_MANAGEMENT_CONFIG } from '../config/module.config';
import { REPORT, payrollRecordApi } from '../utils/payrollRecordApi';
import { PAYMENT_STATUS_OPTIONS } from '../utils/recordFormat';

/** Everyone paid in one pay period, across its runs. Opens on the newest period with records. */
export default function PayPeriodTab({ companyId, can, navigateTab }) {
  const patchUrl = useUrlFilter();
  const chosenId = useSearchParams()?.get('pay_period_id') || '';

  const latest = useQuery({
    queryKey: [PAYROLL_RECORD_MANAGEMENT_CONFIG.queryKey, 'latest-period', companyId],
    queryFn: () => payrollRecordApi.getUtils({ pay_period: 'true', company_id: companyId }),
    enabled: Boolean(companyId && !chosenId),
    staleTime: 60 * 1000,
  });
  const periodId = chosenId || String(latest.data?.payperiods?.results?.[0]?.id || '');

  const fields = useMemo(
    () => [
      {
        key: 'payroll_run_id',
        type: 'payroll_run',
        label: 'Payroll Run',
        placeholder: 'All runs in this period',
        params: { pay_period_id: periodId },
      },
      { key: 'location_id', type: 'location', label: 'Location', placeholder: 'All locations' },
      { key: 'department_id', type: 'department', label: 'Department', placeholder: 'All departments' },
      {
        key: 'payment_status',
        label: 'Payment Status',
        placeholder: 'Any payment status',
        options: PAYMENT_STATUS_OPTIONS,
      },
    ],
    [periodId]
  );

  // The period report covers every run in it, so one run is downloaded as its own register.
  const getReport = useCallback(
    ({ payroll_run_id, location_id, department_id }) =>
      payroll_run_id
        ? {
            slug: REPORT.RUN,
            name: 'Payroll register',
            filters: { payroll_run_id, location_id, department_id },
          }
        : {
            slug: REPORT.PERIOD,
            name: 'Pay period summary',
            filters: { pay_period_id: periodId, location_id, department_id },
          },
    [periodId]
  );

  const viewHistory = useCallback(
    (employeeId) => navigateTab('employee', { params: { employee_id: employeeId } }),
    [navigateTab]
  );

  return (
    <>
      <SubjectBar>
        <GlobalDropdown
          type="pay_period"
          utilsApi={payrollRecordApi.getUtils}
          companyId={companyId}
          value={periodId}
          isClearable={false}
          onChange={(value) =>
            patchUrl({ pay_period_id: String(value || '') }, ['payroll_run_id', 'search', 'page'])
          }
        />
      </SubjectBar>

      {periodId ? (
        <RecordsView
          key={`${companyId}-${periodId}`}
          mode="period"
          companyId={companyId}
          can={can}
          subject={{ pay_period_id: periodId }}
          fields={fields}
          getReport={getReport}
          onViewHistory={viewHistory}
        />
      ) : latest.isLoading ? (
        <div className="text-center py-5">
          <Spinner animation="border" variant="primary" role="status" aria-label="Loading" />
        </div>
      ) : (
        <EmptySubject
          icon="solar:calendar-mark-broken"
          title={latest.error ? 'Pay periods could not be loaded' : 'No payroll records yet'}
          message={
            latest.error?.message ||
            'Records appear here once payroll is calculated for a location you can see.'
          }
        />
      )}
    </>
  );
}
