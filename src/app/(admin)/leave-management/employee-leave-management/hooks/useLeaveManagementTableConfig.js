import { useMemo } from 'react';
import {
  defineColumn,
  makeBadgeColumn,
  makeDateColumn,
  makeEmployeeColumn,
  makeQuantityColumn,
  makeStatusColumn,
} from '@/core';

export function buildLeaveManagementColumns({ basePath, companyId } = {}) {
  return [
    makeEmployeeColumn({
      basePath,
      companyId,
    }),
    makeBadgeColumn({
      key: 'leave_policy',
      label: 'Leave Type',
      align: 'start',
      variant: 'primary',
      size: 'md',
      getValue: (row) => row?.leave_policy?.leave_type || row?.leave_policy_name || 'Leave',
    }),
    makeDateColumn({
      key: 'duration',
      label: 'Leave Period',
      tone: 'emphasis',
      getValue: (row) => row?.leave_start_date,
      endKey: 'leave_end_date',
    }),
    makeQuantityColumn({
      key: 'leave_days',
      label: 'Days',
      align: 'center',
      decimals: 0,
      asBadge: true,
      badgeVariant: 'secondary',
      badgeSize: 'md',
      unit: (days) => (days === 1 ? 'Day' : 'Days'),
      getValue: (row, val) => val ?? 0,
    }),
    defineColumn({
      key: 'working_location',
      label: 'Location',
      getValue: (row) => row?.employee?.employee_working_location,
      render: (val) => <span className="text-muted fs-12">{val || '—'}</span>,
    }),
    makeDateColumn({
      key: 'created_at',
      label: 'Applied On',
      tone: 'default',
      byKey: 'created_by.employee_full_name',
    }),
    makeStatusColumn(),
  ];
}

export function useLeaveManagementTableConfig({ basePath, companyId } = {}) {
  const columns = useMemo(
    () => buildLeaveManagementColumns({ basePath, companyId }),
    [basePath, companyId]
  );
  return { columns };
}

export default useLeaveManagementTableConfig;
