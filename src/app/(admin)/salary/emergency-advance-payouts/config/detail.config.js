import Link from 'next/link';
import { StatusBadge, formatCurrency, formatDate } from '@/core';
import { EMERGENCY_ADVANCE_PAYOUT_CONFIG } from './module.config';
import { STATUS_VARIANT } from '../utils/emergencyMeta';

const actorName = (info) => info?.employee_full_name || '—';

export const buildEmergencyAdvancePayoutDetailsSections = (details = {}) => {
  const employee = details?.employee_details || {};
  const resolution = details?.resolution || {};
  const payroll = resolution?.payroll;
  const advance = resolution?.advance;

  return [
    {
      title: 'Request Overview',
      titleIcon: 'solar:hand-money-broken',
      fields: [
        {
          label: 'Employee Name',
          value: employee?.employee_full_name || details?.employee_name || '—',
        },
        {
          label: 'Employee ID',
          value: details?.employee_id || employee?.employee_id || '—',
          type: 'code',
        },
        {
          label: 'Designation',
          value: employee?.designation || '—',
        },
        {
          label: 'Department',
          value: employee?.department || '—',
        },
        {
          label: 'Pay Period',
          value: details?.pay_period_name || '—',
        },
        {
          label: 'Amount Needed',
          value: details?.amount,
          type: 'currency',
        },
        {
          label: 'Payable When Recorded',
          value: details?.suggested_amount,
          type: 'currency',
        },
        {
          label: 'Status',
          value: details?.status_display || details?.status,
          type: 'status',
          statusVariant: STATUS_VARIANT[details?.status],
        },
        {
          label: 'Reason',
          value: details?.reason || '—',
          type: 'textBlock',
          xl: 6,
          lg: 6,
          md: 12,
        },
        {
          label: 'Remarks',
          value: details?.remarks || '—',
          type: 'textBlock',
          xl: 6,
          lg: 6,
          md: 12,
        },
      ],
    },
    {
      title: 'Payroll for the Period',
      titleIcon: 'solar:calendar-mark-broken',
      fields: [
        {
          label: 'Payroll Run',
          value: payroll?.run?.run_name || 'No payroll run yet',
        },
        {
          label: 'Payroll Status',
          value: payroll?.status_display || payroll?.status || '—',
          render: () =>
            payroll ? (
              <StatusBadge
                value={payroll?.status === 'NO_RUN' ? 'not_calculated' : payroll?.status}
                status_display={payroll?.status_display}
              />
            ) : (
              '—'
            ),
        },
        {
          label: 'Payment Status',
          value: payroll?.payment_status,
          render: () =>
            payroll?.payment_status ? <StatusBadge value={payroll.payment_status} /> : '—',
        },
        {
          label: 'Net Salary',
          value: payroll?.net_salary != null ? formatCurrency(payroll.net_salary) : null,
          type: 'code',
        },
        {
          label: 'Left to Pay',
          value: payroll?.outstanding != null ? formatCurrency(payroll.outstanding) : null,
          type: 'code',
        },
        ...(advance
          ? [
              {
                label: 'Linked Salary Advance',
                value: advance?.id,
                render: () => (
                  <span className="d-inline-flex align-items-center gap-2 flex-wrap">
                    <Link href={`/salary/salary-advance-management/${advance.id}`}>
                      Advance #{advance.id}
                    </Link>
                    <StatusBadge value={advance.status} status_display={advance.status_display} />
                  </span>
                ),
              },
            ]
          : []),
      ],
    },
    {
      title: 'Record & Audit Trail',
      titleIcon: 'solar:document-text-broken',
      fields: [
        {
          label: 'Recorded By',
          value: actorName(details?.created_by_info),
        },
        {
          label: 'Recorded At',
          value: details?.created_at,
          type: 'date',
        },
        {
          label: 'Resolved By',
          value: actorName(details?.resolved_by_info),
        },
        {
          label: 'Resolved At',
          value: details?.resolved_at,
          type: 'date',
        },
        {
          label: 'Disbursement Date',
          value: details?.disbursement_date,
          render: () => (
            <span className="text-body-emphasis fs-13 fw-semibold">
              {formatDate(details?.disbursement_date, '')}
            </span>
          ),
        },
      ],
    },
  ];
};

export const EMERGENCY_ADVANCE_PAYOUT_DETAIL_CONFIG = {
  guideId: 'emergency-advance-payout/detail',
  actions: EMERGENCY_ADVANCE_PAYOUT_CONFIG.detailsActions,

  title: (record) => record?.employee_name || 'Emergency Request',

  subtitle: (record) =>
    [
      record?.id ? `#${record.id}` : null,
      record?.employee_id,
      record?.pay_period_name,
    ]
      .filter(Boolean)
      .join(' • ') || 'Emergency Request Details',

  status: (record) => record?.status_display || record?.status,

  sections: (record) => buildEmergencyAdvancePayoutDetailsSections(record),
};

export default EMERGENCY_ADVANCE_PAYOUT_DETAIL_CONFIG;
