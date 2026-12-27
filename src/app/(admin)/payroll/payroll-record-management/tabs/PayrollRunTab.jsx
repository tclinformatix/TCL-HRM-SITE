'use client';

import React, { useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { useUrlFilter } from '@/core';
import RunList from '../components/RunList';
import RunRecords from '../components/RunRecords';

/** The list of runs, then one run's records in its place (`?payroll_run_id=`). */
export default function PayrollRunTab({ companyId, can, navigateTab }) {
  const patchUrl = useUrlFilter();
  const runId = useSearchParams()?.get('payroll_run_id') || '';

  // Pushed, so the browser's Back button returns to the list.
  const openRun = useCallback(
    (run) => patchUrl({ payroll_run_id: String(run.id) }, ['search', 'page'], { push: true }),
    [patchUrl]
  );
  const closeRun = useCallback(
    () =>
      patchUrl({}, [
        'payroll_run_id',
        'location_id',
        'department_id',
        'payment_status',
        'flag',
        'change_limit',
        'search',
        'page',
      ]),
    [patchUrl]
  );
  const viewHistory = useCallback(
    (employeeId) => navigateTab('employee', { params: { employee_id: employeeId } }),
    [navigateTab]
  );

  return runId ? (
    <RunRecords
      key={`${companyId}-${runId}`}
      companyId={companyId}
      runId={runId}
      can={can}
      onBack={closeRun}
      onViewHistory={viewHistory}
    />
  ) : (
    <RunList companyId={companyId} onOpen={openRun} />
  );
}
