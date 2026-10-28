import { formatDateText, formatCurrency, StatusBadge } from '@/core';
import { HR_ENCASHMENT_CONFIG } from './module.config';

// ─── Single Source of Truth for Details Actions ───
export const HR_ENCASHMENT_DETAILS_ACTIONS = HR_ENCASHMENT_CONFIG.detailsActions;

export const hrEncashmentDetailConfig = {
  title: (record) => `Encashment Request #${record?.id}`,
  subtitle: (record) => {
    const emp = record?.employee_details;
    const name = emp?.employee_full_name || emp?.name || '';
    const id = emp?.employee_id ? ` (${emp.employee_id})` : '';
    const date = record?.created_at ? ` • Requested: ${formatDateText(record.created_at)}` : '';
    return name ? `Employee: ${name}${id}${date}` : date ? date.slice(3).trim() : '';
  },
  status: (record) => record?.status_display || record?.status,
  actions: HR_ENCASHMENT_DETAILS_ACTIONS,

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
      value: (record) => (record?.created_by_hr ? 'HR Initiated' : 'Employee Self-Service'),
      variant: 'info',
    },
    {
      label: 'Status',
      icon: 'solar:shield-check-broken',
      render: (record) => <StatusBadge value={record?.status_display || record?.status} />,
      variant: 'warning',
    },
  ],

  sections: [
    {
      title: 'Request Information',
      icon: 'solar:document-text-broken',
      columns: 3,
      fields: [
        { label: 'Request ID', key: 'id', render: (val) => `#${val}` },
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
          render: (val) => formatCurrency(val ?? 0),
        },
        {
          label: 'Origin',
          key: 'created_by_hr',
          render: (val) => (val ? 'HR Initiated' : 'Employee Self-Service'),
        },
        { label: 'Created At', key: 'created_at', render: (val) => formatDateText(val) },
        { label: 'Last Updated', key: 'updated_at', render: (val) => formatDateText(val) },
      ],
    },
    {
      title: 'Employee Information',
      icon: 'solar:user-id-broken',
      columns: 3,
      fields: [
        { label: 'Employee ID', key: 'employee_details.employee_id' },
        { label: 'Full Name', key: 'employee_details.employee_full_name' },
        { label: 'Department', key: 'employee_details.employee_department_name' },
        { label: 'Designation', key: 'employee_details.employee_designation_name' },
        { label: 'Employment Status', key: 'employee_details.employee_status' },
      ],
    },
    {
      title: 'Remarks & Comments',
      icon: 'solar:chat-line-broken',
      columns: 1,
      fields: [
        {
          label: 'Comments / Notes',
          key: 'employee_comments',
          col: 12,
        },
      ],
    },
  ],
};

export default hrEncashmentDetailConfig;
