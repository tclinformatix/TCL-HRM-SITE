'use client';

import React from 'react';
import { CrudSubTable } from '@/core';
import { useLeavesTakenTableConfig } from '../hooks/useLeavesTakenTableConfig';

export default function LeavesTakenCard({ record }) {
  const leaveRequests = Array.isArray(record?.leave_requests) ? record.leave_requests : [];
  const companyId =
    record?.company_id ||
    record?.company?.id ||
    (typeof record?.company === 'string' || typeof record?.company === 'number'
      ? record.company
      : '');
  const { columns } = useLeavesTakenTableConfig({ companyId });

  const sumDays = (status) =>
    leaveRequests
      .filter((lr) => String(lr?.status || '').toUpperCase() === status)
      .reduce((total, lr) => total + (Number(lr?.days_in_year) || 0), 0);

  const approvedDays = sumDays('APPROVED');
  const pendingDays = sumDays('PENDING');

  return (
    <CrudSubTable
      tableKey="leaves_taken"
      title="Leaves Taken"
      titleIcon="solar:calendar-mark-broken"
      guideId="leave-balance/detail.leaves_taken"
      data={leaveRequests}
      columns={columns}
      showIndex={true}
      searchable={leaveRequests.length > 5}
      searchPlaceholder="Search reason, status, or replacement..."
      searchKeys={['leave_reason', 'status', 'replacement_employee', 'leave_start_date', 'leave_end_date']}
      pagination={leaveRequests.length > 10}
      defaultPageSize={10}
      syncUrl={false}
      colProps={false}
      emptyIcon="solar:calendar-minimalistic-broken"
      emptyText={`No approved or pending leave recorded for this balance in ${record?.year || 'this year'}.`}
      headerActions={
        <div className="d-flex align-items-center gap-3 fs-12">
          <span className="text-success fw-semibold">Approved: {approvedDays} Days</span>
          <span className="text-warning fw-semibold">Pending: {pendingDays} Days</span>
        </div>
      }
    />
  );
}
