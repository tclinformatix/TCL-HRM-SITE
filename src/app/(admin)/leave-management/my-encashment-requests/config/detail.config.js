import { formatDateText, formatCurrency, StatusBadge } from '@/core';
import { MY_ENCASHMENT_REQUESTS_CONFIG } from './module.config';

// ─── Single Source of Truth for Details Actions ───
export const MY_ENCASHMENT_REQUESTS_DETAILS_ACTIONS = MY_ENCASHMENT_REQUESTS_CONFIG.detailsActions;

export const myEncashmentRequestDetailConfig = {
  guideId: 'employee-encashment/detail',
  statsGuideAnchor: 'employee-encashment/detail.stats',
  title: (record) => `Encashment Request #${record?.id ?? ''}`,
  subtitle: (record) =>
    record?.created_at ? `Requested on: ${formatDateText(record.created_at)}` : '',
  status: (record) => record?.status,
  status_display: (record) => record?.status_display,
  actions: MY_ENCASHMENT_REQUESTS_DETAILS_ACTIONS,

  stats: [
    {
      label: 'Days Requested',
      icon: 'solar:calendar-broken',
      value: (record) =>
        record?.number_of_days_requested !== undefined && record?.number_of_days_requested !== null
          ? `${record.number_of_days_requested} ${Number(record.number_of_days_requested) === 1 ? 'Day' : 'Days'}`
          : '—',
      variant: 'primary',
    },
    {
      label: 'Total Amount',
      icon: 'solar:wallet-money-broken',
      value: (record) => formatCurrency(record?.total_amount_encashed ?? 0),
      variant: 'success',
    },
    {
      label: 'Origin',
      icon: 'solar:user-broken',
      value: (record) => (record?.created_by_hr ? 'HR Initiated' : 'Self Request'),
      variant: 'info',
    },
    {
      label: 'Status',
      icon: 'solar:shield-check-broken',
      render: (record) => (
        <StatusBadge value={record?.status} status_display={record?.status_display} />
      ),
      variant: 'warning',
    },
  ],

  sections: [
    {
      title: 'Request Information',
      guideAnchor: 'employee-encashment/detail.request',
      icon: 'solar:document-text-broken',
      fields: [
        {
          label: 'Request ID',
          key: 'id',
          render: (val) => (val !== undefined && val !== null ? `#${val}` : '—'),
        },
        {
          label: 'Days Requested',
          key: 'number_of_days_requested',
          render: (val) =>
            val !== undefined && val !== null
              ? `${val} ${Number(val) === 1 ? 'Day' : 'Days'}`
              : '—',
        },
        {
          label: 'Total Amount',
          key: 'total_amount_encashed',
          type: 'currency',
        },
        {
          label: 'Origin',
          key: 'created_by_hr',
          render: (val) => (val ? 'HR Initiated' : 'Employee Self-Service'),
        },
        { label: 'Created At', key: 'created_at', type: 'date' },
        { label: 'Last Updated', key: 'updated_at', type: 'date' },
      ],
    },
    {
      title: 'Employee Information',
      guideAnchor: 'employee-encashment/detail.profile',
      icon: 'solar:user-id-broken',
      fields: [
        { label: 'Employee ID', key: 'employee_details.employee_id', fontMonospace: true },
        { label: 'Full Name', key: 'employee_details.employee_full_name' },
        { label: 'Department', key: 'employee_details.employee_department_name' },
        { label: 'Designation', key: 'employee_details.employee_designation_name' },
        { label: 'Employment Status', key: 'employee_details.employee_status' },
      ],
    },
    {
      title: 'Employee Comments',
      guideAnchor: 'employee-encashment/detail.comments',
      icon: 'solar:chat-line-broken',
      fields: [
        {
          label: 'Remarks / Justification',
          key: 'employee_comments',
          type: 'textBlock',
          placeholder: 'No comments or remarks provided.',
          col: 12,
        },
      ],
    },
  ],
};

export default myEncashmentRequestDetailConfig;
