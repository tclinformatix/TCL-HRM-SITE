import { z } from 'zod';
import { EarlyPayoutStatusBadge } from '@/components/payroll/EarlyPayoutAutoClosedNotice';

/**
 * Shared Zod schemas & details builders for Early Payout modules
 * (My Early Payouts & Employee Early Payouts).
 */
export const earlyPayoutEditSchema = z.object({
  reason: z
    .string({ required_error: 'Reason is required.' })
    .trim()
    .min(1, 'Reason is required.'),
  remarks: z.string().optional().or(z.literal('')),
});

export const myEarlyPayoutCreateSchema = z.object({
  company: z.coerce.string().optional().or(z.literal('')),
  payroll_run: z.coerce.string().min(1, 'Payroll run is required.'),
  reason: z
    .string({ required_error: 'Reason is required.' })
    .trim()
    .min(1, 'Reason is required.'),
  remarks: z.string().optional().or(z.literal('')),
});

export const hrEarlyPayoutCreateSchema = z.object({
  company: z.coerce.string().min(1, 'Company is required.'),
  payroll_run: z.coerce.string().min(1, 'Payroll run is required.'),
  employee: z.coerce.string().min(1, 'Employee is required.'),
  reason: z
    .string({ required_error: 'Reason is required.' })
    .trim()
    .min(1, 'Reason is required.'),
  remarks: z.string().optional().or(z.literal('')),
});

export const buildEarlyPayoutDetailsSections = (details = {}) => {
  const employee = details?.employee_details || {};

  return [
    {
      title: 'Request & Employee Overview',
      titleIcon: 'solar:user-id-broken',
      fields: [
        {
          label: 'Employee Name',
          value: employee?.employee_full_name || details?.employee_name || '—',
        },
        {
          label: 'Employee ID',
          value: employee?.employee_id || details?.employee_id || details?.employee || '—',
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
          label: 'Company',
          value: employee?.company_name || details?.company_name || '—',
        },
        {
          label: 'Payroll Run',
          value:
            details?.payroll_run_name ||
            (details?.payroll_run ? `Run #${details.payroll_run}` : '—'),
        },
        {
          label: 'Pay Period',
          value: details?.pay_period_name || '—',
        },
        {
          label: 'Payroll Run Status',
          value: details?.payroll_run_status,
          type: 'status',
        },
        {
          label: 'Payout Amount',
          value: details?.amount,
          type: 'currency',
        },
        {
          label: 'Status',
          value: details?.status_display || details?.status,
          render: () => <EarlyPayoutStatusBadge record={details} value={details?.status} />,
        },
        {
          label: 'Requested At',
          value: details?.created_at,
          type: 'date',
        },
        {
          label: 'Approved By',
          value: details?.approved_by_name || '—',
        },
        {
          label: 'Reason for Early Payout',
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
  ];
};
