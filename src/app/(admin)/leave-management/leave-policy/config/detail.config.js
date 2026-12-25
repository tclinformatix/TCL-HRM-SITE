import React from 'react';
import { StatusBadge, IconifyIcon } from '@/core';
import { LEAVE_POLICY_CONFIG } from './module.config';

/**
 * Single source of truth for Details Actions.
 */
export const LEAVE_POLICY_DETAILS_ACTIONS = LEAVE_POLICY_CONFIG.detailsActions;

/**
 * Detail view configuration for Leave Policy.
 * Governs the KPI tiles, details actions, and information sections.
 */
export const leavePolicyDetailConfig = {
  guideId: 'leave-policy/detail',
  statsGuideAnchor: 'leave-policy/detail.stats',
  title: (record) => record?.leave_type || 'Leave Policy Details',
  subtitle: (record) => record?.company_name || '',
  status: (record) => (record?.is_active ? 'Active' : 'Inactive'),
  status_display: (record) => (record?.is_active ? 'Active' : 'Inactive'),
  actions: LEAVE_POLICY_DETAILS_ACTIONS,

  stats: [
    {
      label: 'Days / Year',
      icon: 'solar:calendar-broken',
      value: (record) => `${record?.leave_days_per_year ?? 0} days`,
      variant: 'primary',
    },
    {
      label: 'Carry Forward',
      icon: 'solar:calendar-add-broken',
      value: (record) => {
        if (record?.max_carry_forward_percentage !== undefined && record?.max_carry_forward_percentage !== null) {
          return `${record.max_carry_forward_percentage}%`;
        }
        if (record?.max_carry_forward_days !== undefined && record?.max_carry_forward_days !== null) {
          return `${record.max_carry_forward_days} days`;
        }
        return '0%';
      },
      variant: 'info',
    },
    {
      label: 'Compensation',
      icon: 'solar:wallet-money-broken',
      render: (record) => (
        <StatusBadge
          value={record?.is_paid}
          status_display={record?.is_paid ? 'Paid' : 'Unpaid'}
          variant={record?.is_paid ? 'success' : 'secondary'}
        />
      ),
    },
    {
      label: 'Status',
      icon: 'solar:check-circle-broken',
      render: (record) => <StatusBadge value={record?.is_active} />,
    },
  ],

  sections: [
    {
      title: 'General Policy Configuration',
      guideAnchor: 'leave-policy/detail.general',
      icon: 'solar:document-text-broken',
      fields: [
        { label: 'Leave Type Name', key: 'leave_type', col: 3 },
        { label: 'Company', key: 'company_name', col: 3 },
        {
          label: 'Leave Days Per Year',
          key: 'leave_days_per_year',
          col: 3,
          render: (val) => `${val !== null && val !== undefined ? val : 0} days`,
        },
        {
          label: 'Carry Forward',
          key: 'max_carry_forward_percentage',
          col: 3,
          value: (record) => {
            if (record?.max_carry_forward_percentage !== undefined && record?.max_carry_forward_percentage !== null) {
              return `${record.max_carry_forward_percentage}% of unused days`;
            }
            if (record?.max_carry_forward_days !== undefined && record?.max_carry_forward_days !== null) {
              return `${record.max_carry_forward_days} days`;
            }
            return '0% of unused days';
          },
        },
        {
          label: 'Paid Status',
          key: 'is_paid',
          col: 3,
          render: (val) => (
            <StatusBadge
              value={val}
              status_display={val ? 'Paid' : 'Unpaid'}
              variant={val ? 'success' : 'secondary'}
            />
          ),
        },
        {
          label: 'Include Holidays & Weekends',
          key: 'include_holidays',
          col: 3,
          render: (val) => (
            <StatusBadge
              value={val}
              status_display={val ? 'Included' : 'Excluded'}
              variant={val ? 'success' : 'secondary'}
            />
          ),
        },
        {
          label: 'Allow Document Upload',
          key: 'allow_document_upload',
          col: 3,
          render: (val) => (
            <StatusBadge
              value={val}
              status_display={val ? 'Allowed' : 'Not Allowed'}
              variant={val ? 'success' : 'secondary'}
            />
          ),
        },
        {
          label: 'Allow Previous / Backdated Date',
          key: 'allow_previous_date',
          col: 3,
          render: (val) => (
            <StatusBadge
              value={val}
              status_display={val ? 'Allowed' : 'Not Allowed'}
              variant={val ? 'success' : 'secondary'}
            />
          ),
        },
        {
          label: 'Special Leave',
          key: 'is_special_leave',
          col: 3,
          render: (val) => (
            <StatusBadge
              value={val}
              status_display={val ? 'Allowed' : 'Not Allowed'}
              variant={val ? 'warning' : 'secondary'}
            />
          ),
        },
        {
          label: 'Active Policy Status',
          key: 'is_active',
          col: 3,
          render: (val) => <StatusBadge value={val} />,
        },
      ],
    },
    {
      title: 'Terms and Conditions',
      guideAnchor: 'leave-policy/detail.terms',
      icon: 'solar:notes-broken',
      hidden: (record) => !Boolean(record?.terms_and_conditions),
      fields: [
        {
          label: 'Terms and Conditions',
          key: 'terms_and_conditions',
          col: 12,
          render: (val) => (
            <div className="text-body fs-13" style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
              {val}
            </div>
          ),
        },
      ],
    },
    {
      title: 'Earned Leave & Encashment Settings',
      guideAnchor: 'leave-policy/detail.earned',
      icon: 'solar:star-broken',
      hidden: (record) => !Boolean(record?.include_earned_leave),
      fields: [
        {
          label: 'Earned Leave Enabled',
          key: 'include_earned_leave',
          col: 3,
          render: (val) => (
            <StatusBadge
              value={val}
              status_display={val ? 'Enabled' : 'Disabled'}
              variant={val ? 'success' : 'secondary'}
            />
          ),
        },
        {
          label: 'Employee Eligibility',
          key: 'employee_eligibilty',
          col: 3,
          render: (val) => (val !== null && val !== undefined && val !== '' ? `${val} months` : '—'),
        },
        {
          label: 'Max Earned Leave Balance',
          key: 'max_earned_leave_balance',
          col: 3,
          render: (val) => (val !== null && val !== undefined && val !== '' ? `${val} days` : 'No Limit'),
        },
        {
          label: 'Max Encashment Requests / Year',
          key: 'encashment_requests_per_year',
          col: 3,
          render: (val) => (val !== null && val !== undefined && val !== '' ? `${val} requests` : '—'),
        },
        {
          label: 'Encashment Policy',
          key: 'encashment_policy',
          col: 3,
          render: (val) => (val !== null && val !== undefined && val !== '' ? `${val}%` : '—'),
        },
        {
          label: 'Accrual Ratio',
          value: (record) => record,
          col: 12,
          render: (record) => (
            <div className="p-2.5 rounded bg-info bg-opacity-10 border border-info border-opacity-25 d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:info-circle-broken" className="text-info fs-18 flex-shrink-0" />
              <span className="fs-13 text-body">
                <strong>Accrual Ratio: </strong>
                Earns <strong>{record?.leave_earned_for_number_of_days ?? 1} day</strong> of leave for every{' '}
                <strong>{record?.number_of_days ?? 0} working days</strong>.
              </span>
            </div>
          ),
        },
      ],
    },
  ],
};

export default leavePolicyDetailConfig;
