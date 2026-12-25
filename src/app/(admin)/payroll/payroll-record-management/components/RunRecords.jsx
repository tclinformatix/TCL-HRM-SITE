'use client';

import React, { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AppButton, StatusBadge, formatDateText } from '@/core';
import EmergencyRecordsBanner from '@/components/payroll/EmergencyRecordsBanner';
import PayrollSyncIssuesBanner from '@/components/payroll/PayrollSyncIssuesBanner';
import usePayrollDisbursementPermissions from '@/hooks/usePayrollDisbursementPermissions';
import { REPORT } from '../utils/payrollRecordApi';
import { canDisburse, disburseLink } from '../utils/disburse';
import { PAYMENT_STATUS_OPTIONS } from '../utils/recordFormat';
import RecordsView from './RecordsView';
import SubjectBar from './SubjectBar';

const FIELDS = [
  { key: 'location_id', type: 'location', label: 'Location', placeholder: 'All locations' },
  { key: 'department_id', type: 'department', label: 'Department', placeholder: 'All departments' },
  {
    key: 'payment_status',
    label: 'Payment Status',
    placeholder: 'Any payment status',
    options: PAYMENT_STATUS_OPTIONS,
  },
];

/** One run's records, with the warnings its approver would want to see. */
export default function RunRecords({ companyId, runId, can, onBack, onViewHistory }) {
  const router = useRouter();
  const { can: disbursement } = usePayrollDisbursementPermissions();
  const [syncIssues, setSyncIssues] = useState(null);

  const getReport = useCallback(
    ({ location_id, department_id }) => ({
      slug: REPORT.RUN,
      name: 'Payroll register',
      filters: { payroll_run_id: runId, location_id, department_id },
    }),
    [runId]
  );

  const renderHeader = (data) => {
    const run = data?.subject?.run;
    return (
      <>
        <SubjectBar
          aside={
            canDisburse(run, disbursement.markAsPay) ? (
              <AppButton
                variant="primary"
                size="sm"
                icon="solar:card-send-broken"
                onClick={() => router.push(disburseLink(run))}
              >
                Disburse
              </AppButton>
            ) : null
          }
        >
          <AppButton
            variant="link"
            size="sm"
            className="p-0 mb-1"
            icon="solar:arrow-left-broken"
            onClick={onBack}
          >
            All payroll runs
          </AppButton>
          {run && (
            <>
              <div className="d-flex flex-wrap align-items-center gap-2">
                <h5 className="mb-0">{run.run_name}</h5>
                <StatusBadge value={run.status.toLowerCase()} status_display={run.status_display} />
              </div>
              <div className="text-muted fs-13">
                {run.pay_period.period_name} ({formatDateText(run.pay_period.start_date)} to{' '}
                {formatDateText(run.pay_period.end_date)})
              </div>
            </>
          )}
        </SubjectBar>
        {run && (
          <>
            <PayrollSyncIssuesBanner
              payrollRunId={run.id}
              runStatus={run.status}
              onLoaded={setSyncIssues}
            />
            <EmergencyRecordsBanner payrollRunId={run.id} refreshKey={run.status} />
          </>
        )}
      </>
    );
  };

  return (
    <RecordsView
      mode="run"
      companyId={companyId}
      can={can}
      subject={{ payroll_run_id: runId }}
      fields={FIELDS}
      getReport={getReport}
      renderHeader={renderHeader}
      syncIssues={syncIssues}
      onViewHistory={onViewHistory}
    />
  );
}
