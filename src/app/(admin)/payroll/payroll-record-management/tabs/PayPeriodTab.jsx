'use client';

import React, { useCallback, useMemo } from 'react';
import { GlobalDropdown, useUrlFilter } from '@/core';
import NoPayPeriod from '../components/NoPayPeriod';
import RecordToolbar from '../components/RecordToolbar';
import RecordsView from '../components/RecordsView';
import { usePayPeriod } from '../hooks/usePayPeriod';
import { REPORT, payrollRecordApi } from '../utils/payrollRecordApi';
import { PAYMENT_STATUS_OPTIONS, UNUSUAL_PAY_FIELDS } from '../utils/recordFormat';

/** Everyone paid in one pay period, across its runs. Opens on the newest period with records. */
export default function PayPeriodTab({ companyId, can, navigateTab }) {
  const patchUrl = useUrlFilter();
  const { periodId, loading, error } = usePayPeriod(companyId);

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
      ...UNUSUAL_PAY_FIELDS,
    ],
    [periodId]
  );

  // The period report covers every run in it, so one run is downloaded as its own register.
  const getReport = useCallback(
    (filters) =>
      filters.payroll_run_id
        ? { slug: REPORT.RUN, name: 'Payroll register', filters }
        : {
            slug: REPORT.PERIOD,
            name: 'Pay period summary',
            filters: { ...filters, pay_period_id: periodId },
          },
    [periodId]
  );

  const viewHistory = useCallback(
    (employeeId) => navigateTab('employee', { params: { employee_id: employeeId } }),
    [navigateTab]
  );

  const picker = (
    <GlobalDropdown
      type="pay_period"
      utilsApi={payrollRecordApi.getUtils}
      companyId={companyId}
      label={false}
      value={periodId}
      isClearable={false}
      onChange={(value) =>
        patchUrl({ pay_period_id: String(value || '') }, ['payroll_run_id', 'search', 'page'])
      }
    />
  );

  if (periodId) {
    return (
      <RecordsView
        key={`${companyId}-${periodId}`}
        mode="period"
        companyId={companyId}
        can={can}
        picker={picker}
        pickerLabel="Pay period"
        subject={{ pay_period_id: periodId }}
        fields={fields}
        getReport={getReport}
        onViewHistory={viewHistory}
      />
    );
  }

  return (
    <>
      <RecordToolbar label="Pay period" picker={picker} />
      <NoPayPeriod loading={loading} error={error} />
    </>
  );
}
