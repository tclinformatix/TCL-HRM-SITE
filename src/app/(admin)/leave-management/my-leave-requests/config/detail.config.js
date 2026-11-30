import { DETAILS_ACTIONS, formatDateText, StatusBadge } from '@/core';
import { MY_LEAVE_REQUESTS_CONFIG } from './module.config';

// ─── Single Source of Truth for Details Actions ───
export const MY_LEAVE_REQUESTS_DETAILS_ACTIONS = MY_LEAVE_REQUESTS_CONFIG.detailsActions;

export const myLeaveRequestDetailConfig = {
  guideId: 'my-leave-requests/detail',
  statsGuideAnchor: 'my-leave-requests/detail.summary',
  title: (record) => record?.leave_policy?.leave_type || `Leave Request #${record?.id}`,
  subtitle: (record) => {
    if (!record?.leave_start_date || !record?.leave_end_date) return '';
    const days = record?.leave_days ?? 0;
    return `Period: ${formatDateText(record.leave_start_date)} to ${formatDateText(record.leave_end_date)} (${days} ${days === 1 ? 'Day' : 'Days'})`;
  },
  status: (record) => record?.status,
  actions: MY_LEAVE_REQUESTS_DETAILS_ACTIONS.map((act) =>
    act === DETAILS_ACTIONS.EDIT
      ? { key: DETAILS_ACTIONS.EDIT, recordKey: 'can_update' }
      : act
  ),

  stats: [
    {
      label: 'Requested Duration',
      icon: 'solar:calendar-broken',
      value: (record) =>
        record?.leave_days !== undefined
          ? `${record.leave_days} ${record.leave_days === 1 ? 'Day' : 'Days'}`
          : '—',
      variant: 'primary',
    },
    {
      label: 'Leave Type',
      icon: 'solar:tag-broken',
      value: (record) => record?.leave_policy?.leave_type,
      variant: 'info',
    },
    {
      label: 'Current Status',
      icon: 'solar:shield-check-broken',
      render: (record) => <StatusBadge value={record?.status} />,
      variant: 'warning',
    },
    {
      label: 'Approval Workflow',
      icon: 'solar:user-check-broken',
      value: (record) =>
        record?.approvals?.length
          ? `${record.approvals.length} Step(s)`
          : record?.status,
      variant: 'success',
    },
  ],

  sections: [
    {
      title: 'Leave Specifications',
      guideAnchor: 'my-leave-requests/detail.specifications',
      icon: 'solar:document-text-broken',
      fields: [
        { label: 'Leave Type', key: 'leave_policy.leave_type' },
        { label: 'Start Date', key: 'leave_start_date', render: (val) => formatDateText(val) },
        { label: 'End Date', key: 'leave_end_date', render: (val) => formatDateText(val) },
        {
          label: 'Total Days',
          key: 'leave_days',
          render: (val) => (val !== undefined && val !== null ? `${val} ${val === 1 ? 'Day' : 'Days'}` : '—'),
        },
        { label: 'Applied On', key: 'created_at', render: (val) => formatDateText(val) },
        {
          label: 'Includes Holidays',
          key: 'leave_policy.include_holidays',
          render: (val) => (val ? 'Yes' : 'No'),
        },
        {
          label: 'Special Leave',
          key: 'leave_policy.is_special_leave',
          render: (val) => (val ? 'Yes' : 'No'),
        },
        { label: 'Created By', key: 'created_by.employee_full_name' },
      ],
    },
    {
      title: 'Reason for Leave',
      guideAnchor: 'my-leave-requests/detail.reason',
      icon: 'solar:chat-round-line-broken',
      fields: [
        { label: 'Statement / Purpose', key: 'leave_reason', type: 'textBlock', col: 12 },
      ],
    },
    {
      title: 'Policy Terms & Guidelines',
      guideAnchor: 'my-leave-requests/detail.terms',
      icon: 'solar:notes-broken',
      hidden: (record) => !record?.leave_policy?.terms_and_conditions,
      fields: [
        { label: 'Terms & Conditions', key: 'leave_policy.terms_and_conditions', type: 'textBlock', col: 12 },
      ],
    },
  ],
};

export default myLeaveRequestDetailConfig;
