import { DETAILS_ACTIONS, formatDateText, StatusBadge } from '@/core';
import { EMPLOYEE_LEAVE_MANAGEMENT_CONFIG } from './module.config';

export const EMPLOYEE_LEAVE_MANAGEMENT_DETAILS_ACTIONS =
  EMPLOYEE_LEAVE_MANAGEMENT_CONFIG.detailsActions;

export const leaveManagementDetailConfig = {
  guideId: 'employee-leave-management/detail',
  title: (record) => record?.leave_policy?.leave_type || 'Leave Request',
  subtitle: (record) => {
    if (!record?.leave_start_date) return '';
    const days = record?.leave_days ?? 0;
    return `Period: ${formatDateText(record.leave_start_date)} to ${formatDateText(record.leave_end_date)} (${days} ${days === 1 ? 'Day' : 'Days'})`;
  },
  status: (record) => record?.status,
  actions: EMPLOYEE_LEAVE_MANAGEMENT_DETAILS_ACTIONS.map((act) =>
    act === DETAILS_ACTIONS.EDIT
      ? { key: DETAILS_ACTIONS.EDIT, recordKey: 'can_update' }
      : act
  ),

  stats: [
    {
      label: 'Employee',
      icon: 'solar:user-broken',
      value: (record) => record?.employee?.employee_full_name,
      variant: 'primary',
    },
    {
      label: 'Leave Type',
      icon: 'solar:tag-broken',
      value: (record) => record?.leave_policy?.leave_type,
      variant: 'info',
    },
    {
      label: 'Duration',
      icon: 'solar:calendar-date-broken',
      value: (record) => `${record?.leave_days ?? 0} ${record?.leave_days === 1 ? 'Day' : 'Days'}`,
      variant: 'warning',
    },
    {
      label: 'Status',
      icon: 'solar:check-circle-broken',
      render: (record) => <StatusBadge value={record?.status} />,
    },
  ],

  sections: [
    {
      title: 'Employee Details',
      icon: 'solar:user-id-broken',
      guideAnchor: 'employee-leave-management/detail.employee',
      fields: [
        { label: 'Employee ID', key: 'employee.employee_id', fontMonospace: true },
        { label: 'Name', key: 'employee.employee_full_name' },
        { label: 'Designation', key: 'employee.employee_designation' },
        { label: 'Department', key: 'employee.employee_department' },
        { label: 'Location', key: 'employee.employee_working_location' },
      ],
    },
    {
      title: 'Leave Details',
      icon: 'solar:calendar-broken',
      guideAnchor: 'employee-leave-management/detail.leave',
      fields: [
        { label: 'Leave Type', key: 'leave_policy.leave_type' },
        {
          label: 'Total Days',
          key: 'leave_days',
          render: (val) => `${val ?? 0} ${val === 1 ? 'Day' : 'Days'}`,
        },
        { label: 'Leave From', key: 'leave_start_date', render: (val) => formatDateText(val) },
        { label: 'Leave To', key: 'leave_end_date', render: (val) => formatDateText(val) },
        { label: 'Applied On', key: 'created_at', render: (val) => formatDateText(val) },
        { label: 'Reason', key: 'leave_reason', type: 'textBlock', col: 12 },
      ],
    },
  ],
};

export default leaveManagementDetailConfig;
