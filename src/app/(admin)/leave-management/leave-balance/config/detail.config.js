import React from 'react';
import { StatusBadge, formatDateText } from '@/core';
import { LEAVE_BALANCE_CONFIG } from './module.config';

/**
 * Single source of truth for Details Actions.
 */
export const LEAVE_BALANCE_DETAILS_ACTIONS = LEAVE_BALANCE_CONFIG.detailsActions;

/**
 * Detail view configuration for Leave Balance.
 * Governs header KPIs, details actions, and information sections.
 */
export const leaveBalanceDetailConfig = {
  guideId: 'leave-balance/detail',
  title: (record) => {
    const emp = record?.employee;
    const empName =
      emp?.employee_full_name ||
      emp?.name ||
      (emp?.employee_id ? `Employee (${emp.employee_id})` : 'Leave Balance');
    const policyName = record?.leave_policy?.leave_type || 'Leave Policy';
    return record?.year ? `${empName} — ${policyName} (${record.year})` : `${empName} — ${policyName}`;
  },
  subtitle: (record) => record?.employee?.employee_department || '',
  actions: LEAVE_BALANCE_DETAILS_ACTIONS,

  stats: [
    {
      label: 'Entitlement',
      icon: 'solar:calendar-broken',
      value: (record) =>
        record?.leave_policy?.include_earned_leave
          ? `${record.earned_days ?? 0} Days (Earned)`
          : `${record?.leave_policy?.leave_days_per_year ?? 0} Days`,
      variant: 'primary',
    },
    {
      label: 'Carried Over',
      icon: 'solar:restart-broken',
      value: (record) => `${record?.carry_forward_balance ?? 0} Days`,
      variant: 'info',
    },
    {
      label: 'Used Days',
      icon: 'solar:calendar-cross-broken',
      value: (record) => `${record?.total_used_days ?? 0} Days`,
      variant: 'danger',
    },
    {
      label: 'Available Balance',
      icon: 'solar:check-circle-broken',
      value: (record) => `${record?.available_balance ?? 0} Days`,
      variant: 'success',
    },
  ],

  sections: [
    {
      title: 'Employee & Policy Overview',
      guideAnchor: 'leave-balance/detail.overview',
      icon: 'solar:user-broken',
      fields: [
        {
          label: 'Employee Name',
          key: 'employee.employee_full_name',
          value: (record) => record?.employee?.employee_full_name || record?.employee?.name || '—',
          col: 3,
        },
        {
          label: 'Employee ID',
          key: 'employee.employee_id',
          col: 3,
        },
        {
          label: 'Designation',
          key: 'employee.employee_designation',
          col: 3,
        },
        {
          label: 'Department',
          key: 'employee.employee_department',
          col: 3,
        },
        {
          label: 'Leave Policy',
          key: 'leave_policy.leave_type',
          col: 3,
        },
        {
          label: 'Policy Status',
          key: 'leave_policy.is_active',
          render: (val) => (val === null || val === undefined ? '—' : <StatusBadge value={val} />),
          col: 3,
        },
        {
          label: 'Year',
          key: 'year',
          render: (val) => (
            <span className="badge bg-body-tertiary text-body border fw-medium px-2 py-1 font-monospace fs-12">
              {val}
            </span>
          ),
          col: 3,
        },
        {
          label: 'Carry Forward',
          key: 'leave_policy.max_carry_forward_percentage',
          value: (record) => {
            const pct = record?.leave_policy?.max_carry_forward_percentage;
            if (pct !== undefined && pct !== null) return `${pct}% of unused days`;
            const days = record?.leave_policy?.max_carry_forward_days;
            if (days !== undefined && days !== null) return `${days} days`;
            return '—';
          },
          col: 3,
        },
      ],
    },
    {
      title: 'Leave Balance Metrics',
      guideAnchor: 'leave-balance/detail.metrics',
      icon: 'solar:calculator-minimalistic-broken',
      fields: [
        {
          label: 'Annual Allocation',
          key: 'annual_entitlement',
          value: (record) =>
            record?.leave_policy?.include_earned_leave
              ? `${record.earned_days ?? 0} Days (Earned)`
              : `${record?.leave_policy?.leave_days_per_year ?? 0} Days`,
          render: (val) => (
            <span className="font-monospace fs-13 fw-semibold text-primary">
              {val}
            </span>
          ),
          col: 3,
        },
        {
          label: 'Carried Over From Previous Year',
          key: 'carry_forward_balance',
          render: (val) => (
            <span className="font-monospace fs-13 fw-medium text-info">
              {val ?? 0} Days
            </span>
          ),
          col: 3,
        },
        {
          label: 'Total Used Days',
          key: 'total_used_days',
          render: (val) => (
            <span className="font-monospace fs-13 fw-semibold text-danger">
              {val ?? 0} Days
            </span>
          ),
          col: 3,
        },
        {
          label: 'Available Balance',
          key: 'available_balance',
          render: (val) => (
            <span className="badge bg-success bg-opacity-10 text-success border border-success border-opacity-25 px-2.5 py-1.5 fw-bold fs-13">
              {val ?? 0} Days
            </span>
          ),
          col: 3,
        },
        {
          label: 'Created At',
          key: 'created_at',
          render: (val) => formatDateText(val),
          col: 3,
        },
        {
          label: 'Last Updated At',
          key: 'updated_at',
          render: (val) => formatDateText(val),
          col: 3,
        },
      ],
    },
  ],
};

export default leaveBalanceDetailConfig;
