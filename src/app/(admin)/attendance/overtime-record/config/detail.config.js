import { formatCurrency, formatDate } from '@/core';
import { OVERTIME_RECORD_CONFIG } from './module.config';

// ─── Single Source of Truth for Details Actions ───
export const OVERTIME_RECORD_DETAILS_ACTIONS = OVERTIME_RECORD_CONFIG.detailsActions;

const hasActionLog = (record) =>
  Boolean(record?.approved_by_name || record?.approved_at || record?.remarks);

export const overtimeRecordDetailConfig = {
  guideId: 'overtime/detail',
  editGuideId: 'overtime.record.form',
  fallbackUrl: OVERTIME_RECORD_CONFIG.detailsFallbackUrl,
  title: (record) =>
    record
      ? `${record.employee_name || 'Overtime Record'} - ${record.overtime_type_name || ''}`.replace(
          /\s+-\s*$/,
          ''
        )
      : 'Overtime Record Details',
  subtitle: (record) =>
    record
      ? `Employee ID: ${record.employee_id_display || record.employee || '—'} | Hours Worked: ${
          record.hours_worked ?? '—'
        } hrs`
      : '',
  status: (record) => record?.status,
  actions: OVERTIME_RECORD_DETAILS_ACTIONS,

  stats: [
    {
      label: 'Overtime Date',
      icon: 'solar:calendar-date-broken',
      value: (record) => formatDate(record?.overtime_date, '—'),
      variant: 'primary',
    },
    {
      label: 'Hours Worked',
      icon: 'solar:clock-circle-broken',
      value: (record) =>
        record?.hours_worked != null && record.hours_worked !== ''
          ? `${record.hours_worked} hrs`
          : '—',
      variant: 'info',
    },
    {
      label: 'Hourly Rate',
      icon: 'solar:wallet-money-broken',
      value: (record) => formatCurrency(record?.hourly_rate),
      variant: 'warning',
    },
    {
      label: 'Total Amount',
      icon: 'solar:dollar-minimalistic-broken',
      value: (record) => formatCurrency(record?.total_amount),
      variant: 'success',
    },
  ],

  sections: [
    {
      title: 'Employee Information',
      icon: 'solar:user-id-broken',
      guideAnchor: 'overtime/detail.employee',
      xl: 6,
      lg: 6,
      md: 6,
      fields: [
        { label: 'Employee Name', key: 'employee_name', xl: 12, lg: 12, md: 12, sm: 12 },
        {
          label: 'Employee ID',
          key: 'employee_id_display',
          value: (record) => record?.employee_id_display || record?.employee,
          fontMonospace: true,
          xl: 6,
          lg: 6,
          md: 12,
          sm: 12,
        },
        {
          label: 'Status',
          key: 'status',
          type: 'status',
          xl: 6,
          lg: 6,
          md: 12,
          sm: 12,
        },
      ],
    },
    {
      title: 'Overtime Details',
      icon: 'solar:clock-square-broken',
      guideAnchor: 'overtime/detail.overtime_details',
      xl: 6,
      lg: 6,
      md: 6,
      fields: [
        { label: 'Overtime Type', key: 'overtime_type_name', xl: 12, lg: 12, md: 12, sm: 12 },
        {
          label: 'Overtime Date',
          key: 'overtime_date',
          render: (val) => formatDate(val, '—'),
          xl: 6,
          lg: 6,
          md: 12,
          sm: 12,
        },
        { label: 'Pay Period', key: 'pay_period_name', xl: 6, lg: 6, md: 12, sm: 12 },
        {
          label: 'Hours Worked',
          key: 'hours_worked',
          fontMonospace: true,
          render: (val) => (val != null && val !== '' ? `${val} hrs` : '—'),
          xl: 6,
          lg: 6,
          md: 12,
          sm: 12,
        },
        {
          label: 'Hourly Rate',
          key: 'hourly_rate',
          type: 'currency',
          xl: 6,
          lg: 6,
          md: 12,
          sm: 12,
        },
        {
          label: 'Total Amount',
          key: 'total_amount',
          type: 'currency',
          className: 'text-success fw-bold fs-15',
          xl: 12,
          lg: 12,
          md: 12,
          sm: 12,
        },
      ],
    },
    {
      title: 'Action & Remarks Log',
      icon: 'solar:document-text-broken',
      guideAnchor: 'overtime/detail.action_log',
      hidden: (record) => !hasActionLog(record),
      fields: [
        {
          label: 'Action Done By',
          key: 'approved_by_name',
          hidden: (record) => !record?.approved_by_name,
          xl: 6,
          lg: 6,
          md: 12,
          sm: 12,
        },
        {
          label: 'Action Done At',
          key: 'approved_at',
          hidden: (record) => !record?.approved_at,
          render: (val) => (val ? formatDate(val, '—', true) : '—'),
          xl: 6,
          lg: 6,
          md: 12,
          sm: 12,
        },
        {
          label: 'Remarks',
          key: 'remarks',
          hidden: (record) => !record?.remarks,
          type: 'textBlock',
          col: 12,
        },
      ],
    },
  ],
};

export default overtimeRecordDetailConfig;
