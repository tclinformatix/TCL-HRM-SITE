'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { GlobalDropdown, StatusBadge, useUrlFilter } from '@/core';
import EmptySubject from '../components/EmptySubject';
import ForecastCard from '../components/ForecastCard';
import RecordsView from '../components/RecordsView';
import SubjectBar from '../components/SubjectBar';
import { REPORT, payrollRecordApi } from '../utils/payrollRecordApi';
import { PAYMENT_STATUS_OPTIONS } from '../utils/recordFormat';

const FIELDS = [
  { key: 'date_from', label: 'From', date: true },
  { key: 'date_to', label: 'To', date: true },
  {
    key: 'payment_status',
    label: 'Payment Status',
    placeholder: 'Any payment status',
    options: PAYMENT_STATUS_OPTIONS,
  },
];

const renderEmployee = (data) => {
  const employee = data?.subject?.employee;
  if (!employee) return null;
  return (
    <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
      <h5 className="mb-0">{employee.name}</h5>
      <span className="text-muted font-monospace">{employee.employee_id}</span>
      {employee.status && <StatusBadge value={employee.status.toLowerCase()} />}
      <span className="text-muted fs-13">
        {[employee.department, employee.designation].filter(Boolean).join(' • ')}
      </span>
    </div>
  );
};

/** One employee's payroll, period by period, with this period's estimate kept apart. */
export default function EmployeeHistoryTab({ companyId, can }) {
  const patchUrl = useUrlFilter();
  const employeeId = useSearchParams()?.get('employee_id') || '';

  // Someone reached by link may be far down the list; the server puts them on its first page.
  const [linkedId] = useState(employeeId);
  const pickerParams = useMemo(() => ({ selected_employee: linkedId }), [linkedId]);

  const getReport = useCallback(
    ({ date_from, date_to }) => ({
      slug: REPORT.EMPLOYEE,
      name: 'Payroll history',
      filters: { employee_id: employeeId, date_from, date_to },
    }),
    [employeeId]
  );

  return (
    <>
      <SubjectBar>
        <GlobalDropdown
          type="employee"
          utilsApi={payrollRecordApi.getUtils}
          companyId={companyId}
          extraParams={pickerParams}
          label="Employee"
          placeholder="Search by name or ID..."
          value={employeeId}
          onChange={(value) => patchUrl({ employee_id: String(value || '') }, ['search', 'page'])}
        />
      </SubjectBar>

      {employeeId ? (
        <>
          <ForecastCard
            key={`forecast-${companyId}-${employeeId}`}
            companyId={companyId}
            employeeId={employeeId}
          />
          <RecordsView
            key={`${companyId}-${employeeId}`}
            mode="employee"
            companyId={companyId}
            can={can}
            subject={{ employee_id: employeeId }}
            fields={FIELDS}
            getReport={getReport}
            renderHeader={renderEmployee}
          />
        </>
      ) : (
        <EmptySubject
          icon="solar:user-id-broken"
          title="Choose an employee"
          message="Their payroll history appears here, one row for each pay period."
        />
      )}
    </>
  );
}
